from __future__ import annotations

import logging
from pathlib import Path

from core.agentic_loop import AgenticLoop
from core.approval import ApprovalPolicy, ApprovalProvider, ConsoleApprovalProvider, RiskLevel
from core.audit import AuditLogger, NullAuditLogger
from product.browser_verifier import BrowserVerifier
from product.deployer import DeploymentPlanner
from product.models import ProductBuildReport, ProductStage
from product.planner import ProductPlanner
from product.qa import QAExecutor
from product.researcher import Researcher
from product.scaffolder import ProductScaffolder
from product.stack_selector import StackSelector

logger = logging.getLogger(__name__)


class ProductBuilder:
    def __init__(
        self,
        workspace: Path,
        agent: AgenticLoop | None = None,
        researcher: Researcher | None = None,
        planner: ProductPlanner | None = None,
        stack_selector: StackSelector | None = None,
        scaffolder: ProductScaffolder | None = None,
        qa: QAExecutor | None = None,
        browser: BrowserVerifier | None = None,
        deployer: DeploymentPlanner | None = None,
        approval_policy: ApprovalPolicy | None = None,
        approval_provider: ApprovalProvider | None = None,
        audit: AuditLogger | NullAuditLogger | None = None,
    ) -> None:
        self.workspace = workspace
        self.agent = agent
        self.researcher = researcher or Researcher()
        self.planner = planner or ProductPlanner()
        self.stack_selector = stack_selector or StackSelector()
        self.scaffolder = scaffolder or ProductScaffolder()
        self.qa = qa or QAExecutor()
        self.browser = browser or BrowserVerifier(workspace / ".agent-artifacts" / "screenshots")
        self.deployer = deployer or DeploymentPlanner()
        self.approval_policy = approval_policy or ApprovalPolicy()
        self.approval_provider = approval_provider or ConsoleApprovalProvider()
        self.audit = audit or NullAuditLogger()

    async def build(
        self,
        prompt: str,
        *,
        research: bool = True,
        run_install: bool = False,
        run_browser: bool = False,
        deploy_target: str | None = None,
    ) -> ProductBuildReport:
        findings = await self.researcher.research(prompt) if research else []
        self.audit.write("product.research.complete", "ProductBuilder", {"findings": len(findings)})
        plan = self.planner.plan(prompt, findings)
        stack = self.stack_selector.select(plan)
        self.audit.write(
            "product.plan.created",
            "ProductBuilder",
            {"product_name": plan.product_name, "stack": stack.name},
        )
        report = ProductBuildReport(stage=ProductStage.PLANNED, plan=plan, stack=stack)
        try:
            artifact = self.scaffolder.scaffold(self.workspace, plan, stack)
            report.artifact = artifact
            report.stage = ProductStage.SCAFFOLDED
            self.audit.write(
                "product.scaffold.created",
                "ProductBuilder",
                {"root": str(artifact.root), "files": [str(path) for path in artifact.files]},
            )
            if self.agent:
                await self.agent.handle_user_message(_implementation_prompt(plan.product_name, artifact.root))
                report.stage = ProductStage.IMPLEMENTED
            commands = ["npm install", stack.build_command] if run_install else []
            if commands:
                await self._approve_or_raise("qa.commands", RiskLevel.MEDIUM, ", ".join(commands))
                if self.approval_policy.dry_run:
                    self.audit.write("product.qa.dry_run", "ProductBuilder", {"commands": commands})
                    report.qa_results = []
                    report.stage = ProductStage.QA_PASSED
                else:
                    report.qa_results = await self.qa.run_many(artifact.root, commands)
                    self.audit.write(
                        "product.qa.complete",
                        "ProductBuilder",
                        {"results": [{"command": item.command, "ok": item.ok} for item in report.qa_results]},
                    )
                    if all(item.ok for item in report.qa_results):
                        report.stage = ProductStage.QA_PASSED
                    else:
                        report.stage = ProductStage.FAILED
                        return report
            if run_browser:
                await self._approve_or_raise("browser.verify", RiskLevel.MEDIUM, stack.dev_command)
                if self.approval_policy.dry_run:
                    self.audit.write("product.browser.dry_run", "ProductBuilder", {"command": stack.dev_command})
                    report.stage = ProductStage.BROWSER_VERIFIED
                else:
                    report.browser_result = await self.browser.verify_local_dev_server(
                        artifact.root,
                        stack.dev_command,
                    )
                    self.audit.write(
                        "product.browser.complete",
                        "ProductBuilder",
                        {"ok": report.browser_result.ok, "url": report.browser_result.url},
                    )
                    report.stage = (
                        ProductStage.BROWSER_VERIFIED
                        if report.browser_result.ok
                        else ProductStage.FAILED
                    )
            report.deployment_plan = self.deployer.prepare(stack, deploy_target or "vercel")
            self.audit.write(
                "product.deployment.prepared",
                "ProductBuilder",
                {"target": report.deployment_plan.target, "commands": report.deployment_plan.commands},
            )
            if report.stage != ProductStage.FAILED:
                report.stage = ProductStage.DEPLOYMENT_PREPARED
            return report
        except Exception as exc:
            logger.exception("Product build failed")
            report.stage = ProductStage.FAILED
            report.error = f"{type(exc).__name__}: {exc}"
            return report

    async def _approve_or_raise(self, action: str, risk: RiskLevel, details: str) -> None:
        if self.approval_policy.auto_approve:
            return
        if risk == RiskLevel.HIGH and not self.approval_policy.require_high_risk:
            return
        if risk != RiskLevel.HIGH:
            return
        approved = await self.approval_provider.approve(action, risk, details)
        if not approved:
            raise PermissionError(f"Action denied by approval policy: {action}")


def _implementation_prompt(product_name: str, root: Path) -> str:
    return f"""Continue implementing the generated product app `{product_name}` in `{root}`.

Use GlobTool/GrepTool/ASTEditTool/EditTool/PowerShellTool only. Improve the scaffold toward a production-grade app:
- fill out realistic UI states and workflows,
- keep text inside containers responsive,
- run relevant build/test commands,
- inspect terminal output before declaring success.
"""
