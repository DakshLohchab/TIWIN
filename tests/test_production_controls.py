import json

import pytest

from core.approval import ApprovalPolicy
from core.audit import AuditLogger
from core.redaction import redact_secrets
from core.safety import ShellSafetyPolicy
from product.orchestrator import ProductBuilder
from tools.powershell_tool import PersistentPowerShell


def test_redacts_common_secret_shapes() -> None:
    text = "OPENAI_API_KEY=sk-abcdefghijklmnopqrstuvwxyz token=ghp_abcdefghijklmnopqrstuvwxyz"

    redacted = redact_secrets(text)

    assert "sk-" not in redacted
    assert "ghp_" not in redacted
    assert "<redacted>" in redacted


def test_audit_logger_redacts_payload(tmp_path) -> None:
    path = tmp_path / "audit.jsonl"
    AuditLogger(path).write("test", "unit", {"command": "token=ghp_abcdefghijklmnopqrstuvwxyz"})

    event = json.loads(path.read_text(encoding="utf-8"))

    assert event["payload"]["command"] == "token=<redacted>"


@pytest.mark.asyncio
async def test_powershell_dry_run_does_not_start_process(tmp_path) -> None:
    shell = PersistentPowerShell(
        tmp_path,
        safety_policy=ShellSafetyPolicy(allow_destructive=True),
        approval_policy=ApprovalPolicy(dry_run=True, auto_approve=True),
    )

    output = await shell.run("Write-Output token=ghp_abcdefghijklmnopqrstuvwxyz")

    assert "<dry-run PowerShellTool" in output
    assert "ghp_" not in output
    assert shell.process is None


@pytest.mark.asyncio
async def test_product_builder_dry_run_skips_qa_execution(tmp_path) -> None:
    builder = ProductBuilder(tmp_path, approval_policy=ApprovalPolicy(dry_run=True, auto_approve=True))

    report = await builder.build("Build a booking website for salons", research=False, run_install=True)

    assert report.artifact is not None
    assert report.qa_results == []
    assert report.stage.value == "deployment_prepared"
