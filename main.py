from __future__ import annotations

import asyncio
import argparse

from dotenv import load_dotenv

from core.agentic_loop import AgenticLoop
from core.agentic_loop import AgenticLoopConfig
from core.approval import ApprovalPolicy, ConsoleApprovalProvider
from core.audit import AuditLogger, NullAuditLogger
from core.config import Settings
from core.llm import build_llm_client
from core.logging_config import configure_logging
from core.memory import TokenAwareMemory
from core.safety import ShellSafetyPolicy
from tools.ast_edit_tool import ASTEditTool
from tools.edit_tool import EditTool
from tools.glob_tool import GlobTool
from tools.grep_tool import GrepTool
from tools.powershell_tool import PersistentPowerShell, PowerShellTool
from tools.registry import ToolRegistry


def build_settings() -> Settings:
    load_dotenv()
    settings = Settings.from_env()
    configure_logging(settings.log_level)
    return settings


def build_agent() -> AgenticLoop:
    settings = build_settings()
    return build_agent_from_settings(settings)


from tools.gmail_tool import GmailListTool
from integrations.google import GmailIntegration

def build_agent_from_settings(settings: Settings) -> AgenticLoop:
    audit = (
        AuditLogger(settings.workspace / settings.audit_log_path)
        if settings.audit_log_path
        else NullAuditLogger()
    )
    
    # Initialize Gmail integration
    gmail_integration = GmailIntegration()
    
    shell = PersistentPowerShell(
        settings.workspace,
        default_timeout=settings.shell_timeout_seconds,
        safety_policy=ShellSafetyPolicy(allow_destructive=settings.allow_destructive_shell),
        max_output_chars=settings.max_tool_output_chars,
        approval_policy=ApprovalPolicy(
            require_high_risk=settings.require_approval_for_high_risk,
            auto_approve=settings.auto_approve,
            dry_run=settings.dry_run,
        ),
        approval_provider=ConsoleApprovalProvider(),
        audit=audit,
    )
    registry = ToolRegistry.from_tools(
        [
            GlobTool(
                settings.workspace,
                max_output_chars=settings.max_tool_output_chars,
                allow_workspace_escape=settings.allow_workspace_escape,
            ),
            GrepTool(
                settings.workspace,
                max_output_chars=settings.max_tool_output_chars,
                allow_workspace_escape=settings.allow_workspace_escape,
            ),
            EditTool(
                settings.workspace,
                max_output_chars=settings.max_tool_output_chars,
                allow_workspace_escape=settings.allow_workspace_escape,
            ),
            ASTEditTool(
                settings.workspace,
                max_output_chars=settings.max_tool_output_chars,
                allow_workspace_escape=settings.allow_workspace_escape,
            ),
            PowerShellTool(shell, max_output_chars=settings.max_tool_output_chars),
            GmailListTool(gmail_integration),
        ]
    )
    memory = TokenAwareMemory(max_tokens=settings.max_context_tokens)
    memory.set_state("workspace", str(settings.workspace))
    memory.set_state("platform", "Windows 11 local operator mode")
    return AgenticLoop(
        llm=build_llm_client(settings),
        tools=registry,
        memory=memory,
        config=AgenticLoopConfig(max_iterations=settings.max_iterations),
    )


async def async_main() -> None:
    parser = argparse.ArgumentParser(description="Local Win11 autonomous agent")
    subparsers = parser.add_subparsers(dest="command")
    subparsers.add_parser("serve", help="Start the FastAPI backend server")
    build_parser = subparsers.add_parser("build", help="Build an app or website from a prompt")
    build_parser.add_argument("prompt", help="Product prompt")
    build_parser.add_argument("--no-research", action="store_true", help="Skip web research")
    build_parser.add_argument("--install", action="store_true", help="Run npm install and build")
    build_parser.add_argument("--browser", action="store_true", help="Verify via Playwright browser")
    build_parser.add_argument("--agentic", action="store_true", help="Run an LLM agentic implementation pass")
    build_parser.add_argument("--deploy-target", default="vercel", help="Prepare deploy plan target")
    args = parser.parse_args()

    settings = build_settings()
    if args.command == "serve":
        from api.main import run_server

        run_server()
        return

    if args.command == "build":
        from product.orchestrator import ProductBuilder

        audit = (
            AuditLogger(settings.workspace / settings.audit_log_path)
            if settings.audit_log_path
            else NullAuditLogger()
        )
        agent = build_agent_from_settings(settings) if args.agentic else None
        builder = ProductBuilder(
            settings.workspace,
            agent=agent,
            approval_policy=ApprovalPolicy(
                require_high_risk=settings.require_approval_for_high_risk,
                auto_approve=settings.auto_approve,
                dry_run=settings.dry_run,
            ),
            approval_provider=ConsoleApprovalProvider(),
            audit=audit,
        )
        report = await builder.build(
            args.prompt,
            research=not args.no_research,
            run_install=args.install,
            run_browser=args.browser,
            deploy_target=args.deploy_target,
        )
        print(f"stage: {report.stage.value}")
        if report.artifact:
            print(f"artifact: {report.artifact.root}")
        if report.error:
            print(f"error: {report.error}")
        return

    agent = build_agent_from_settings(settings)
    await agent.run_repl()


def cli() -> None:
    # Use a simpler approach to avoid event loop conflicts for synchronous commands
    parser = argparse.ArgumentParser(description="Local Win11 autonomous agent")
    subparsers = parser.add_subparsers(dest="command")
    subparsers.add_parser("serve", help="Start the FastAPI backend server")
    # ... other parsers ...
    
    # We need to re-parse because async_main does it too, but let's just do it here for the special case
    args, _ = parser.parse_known_args()
    if args.command == "serve":
        from api.main import run_server
        run_server()
        return

    asyncio.run(async_main())


if __name__ == "__main__":
    cli()
