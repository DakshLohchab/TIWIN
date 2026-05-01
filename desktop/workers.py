from __future__ import annotations

import asyncio

from PySide6.QtCore import QObject, QRunnable, Signal, Slot

from core.approval import ApprovalPolicy
from core.audit import AuditLogger, NullAuditLogger
from core.config import Settings
from desktop.view_models import DesktopBuildOptions
from main import build_agent_from_settings
from product.orchestrator import ProductBuilder


class WorkerSignals(QObject):
    started = Signal(str)
    progress = Signal(str)
    finished = Signal(dict)
    failed = Signal(str)


class ProductBuildWorker(QRunnable):
    def __init__(self, settings: Settings, options: DesktopBuildOptions) -> None:
        super().__init__()
        self.settings = settings
        self.options = options
        self.signals = WorkerSignals()

    @Slot()
    def run(self) -> None:
        try:
            result = asyncio.run(self._run_async())
            self.signals.finished.emit(result)
        except Exception as exc:
            self.signals.failed.emit(f"{type(exc).__name__}: {exc}")

    async def _run_async(self) -> dict:
        self.signals.started.emit("Starting product build")
        audit = (
            AuditLogger(self.settings.workspace / self.settings.audit_log_path)
            if self.settings.audit_log_path
            else NullAuditLogger()
        )
        agent = build_agent_from_settings(self.settings) if self.options.agentic else None
        builder = ProductBuilder(
            self.settings.workspace,
            agent=agent,
            approval_policy=ApprovalPolicy(
                require_high_risk=self.settings.require_approval_for_high_risk,
                auto_approve=self.settings.auto_approve,
                dry_run=self.settings.dry_run,
            ),
            audit=audit,
        )
        self.signals.progress.emit("Planning product and selecting stack")
        report = await builder.build(
            self.options.prompt,
            research=self.options.research,
            run_install=self.options.run_install,
            run_browser=self.options.run_browser,
            deploy_target=self.options.deploy_target,
        )
        self.signals.progress.emit(f"Completed with stage: {report.stage.value}")
        return {
            "stage": report.stage.value,
            "product_name": report.plan.product_name,
            "artifact": str(report.artifact.root) if report.artifact else "",
            "stack": report.stack.name,
            "error": report.error or "",
            "deploy_target": report.deployment_plan.target if report.deployment_plan else "",
        }

