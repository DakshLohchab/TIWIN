from __future__ import annotations

import asyncio
import logging
import re
import uuid
from collections.abc import AsyncIterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from core.approval import ApprovalPolicy, ApprovalProvider, ConsoleApprovalProvider, RiskLevel
from core.audit import AuditLogger, NullAuditLogger
from core.redaction import redact_secrets
from core.safety import ShellSafetyPolicy
from tools.base import Tool, ToolSpec

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ShellEvent:
    line: str
    is_done: bool = False


class PersistentPowerShell:
    def __init__(
        self,
        cwd: Path,
        default_timeout: float = 120.0,
        safety_policy: ShellSafetyPolicy | None = None,
        max_output_chars: int = 32_000,
        approval_policy: ApprovalPolicy | None = None,
        approval_provider: ApprovalProvider | None = None,
        audit: AuditLogger | NullAuditLogger | None = None,
    ) -> None:
        self.cwd = cwd
        self.default_timeout = default_timeout
        self.safety_policy = safety_policy or ShellSafetyPolicy()
        self.max_output_chars = max_output_chars
        self.approval_policy = approval_policy or ApprovalPolicy()
        self.approval_provider = approval_provider or ConsoleApprovalProvider()
        self.audit = audit or NullAuditLogger()
        self.process: asyncio.subprocess.Process | None = None
        self._lock = asyncio.Lock()

    async def start(self) -> None:
        if self.process and self.process.returncode is None:
            return
        self.process = await asyncio.create_subprocess_exec(
            "powershell.exe",
            "-NoLogo",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            "-",
            cwd=str(self.cwd),
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        logger.info("Started persistent PowerShell session in %s", self.cwd)

    async def run(
        self,
        command: str,
        timeout: float | None = None,
        interrupt_patterns: list[str] | None = None,
        max_duration: float | None = None,
    ) -> str:
        lines = []
        async for event in self.run_stream(command, timeout, interrupt_patterns, max_duration):
            lines.append(event.line)
        output = "\n".join(lines).strip()
        if len(output) > self.max_output_chars:
            output = output[: self.max_output_chars] + f"\n<truncated {len(output) - self.max_output_chars} chars>"
        logger.info("PowerShell command finished with %d output chars", len(output))
        return output

    async def run_stream(
        self,
        command: str,
        timeout: float | None = None,
        interrupt_patterns: list[str] | None = None,
        max_duration: float | None = None,
    ) -> AsyncIterator[ShellEvent]:
        self.safety_policy.validate(command)
        risk = self.safety_policy.risk_level(command)
        await self._enforce_approval(command, risk)
        if self.approval_policy.dry_run:
            self.audit.write(
                "shell.dry_run",
                "PowerShellTool",
                {"command": command, "risk": risk.value},
            )
            yield ShellEvent(line=f"<dry-run PowerShellTool risk={risk.value}: {redact_secrets(command)}>", is_done=True)
            return
        await self.start()
        assert self.process and self.process.stdin and self.process.stdout
        marker = f"__AGENT_DONE_{uuid.uuid4().hex}__"
        effective_timeout = timeout or self.default_timeout
        deadline = asyncio.get_running_loop().time() + max_duration if max_duration else None
        compiled_interrupts = [re.compile(pattern) for pattern in interrupt_patterns or []]
        wrapped = (
            "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n"
            "$ErrorActionPreference='Continue'\n"
            f"{command}\n"
            f"Write-Output '{marker} $LASTEXITCODE'\n"
        )
        async with self._lock:
            logger.info("PowerShell command start: %s", command)
            self.audit.write(
                "shell.start",
                "PowerShellTool",
                {"command": command, "risk": risk.value},
            )
            self.process.stdin.write(wrapped.encode("utf-8"))
            await self.process.stdin.drain()
            lines: list[str] = []
            try:
                while True:
                    if deadline and asyncio.get_running_loop().time() >= deadline:
                        await self.interrupt()
                        raise TimeoutError(
                            f"PowerShell command exceeded max duration of {max_duration}s"
                        )
                    raw = await asyncio.wait_for(
                        self.process.stdout.readline(),
                        timeout=effective_timeout,
                    )
                    if not raw:
                        break
                    line = raw.decode("utf-8", errors="replace").rstrip()
                    lines.append(line)
                    if any(pattern.search(line) for pattern in compiled_interrupts):
                        await self.interrupt()
                        raise RuntimeError(f"PowerShell command interrupted by pattern match: {line}")
                    if line.startswith(marker):
                        yield ShellEvent(line=line, is_done=True)
                        break
                    yield ShellEvent(line=line)
            except asyncio.TimeoutError as exc:
                await self.restart()
                raise TimeoutError(f"PowerShell command timed out after {effective_timeout}s") from exc

    async def restart(self) -> None:
        await self.stop()
        await self.start()

    async def stop(self) -> None:
        if not self.process:
            return
        if self.process.returncode is None:
            self.process.kill()
            await self.process.wait()
        self.process = None

    async def interrupt(self) -> None:
        if not self.process or self.process.returncode is not None:
            return
        self.process.send_signal(2)

    async def _enforce_approval(self, command: str, risk: RiskLevel) -> None:
        if self.approval_policy.auto_approve:
            return
        if risk == RiskLevel.HIGH and self.approval_policy.require_high_risk:
            approved = await self.approval_provider.approve("PowerShellTool", risk, redact_secrets(command))
            if not approved:
                self.audit.write(
                    "shell.denied",
                    "PowerShellTool",
                    {"command": command, "risk": risk.value},
                )
                raise PermissionError("High-risk shell command denied by approval policy")


class PowerShellTool(Tool):
    name = "PowerShellTool"
    description = "Execute commands in a persistent Windows PowerShell session."

    def __init__(self, shell: PersistentPowerShell, max_output_chars: int = 32_000) -> None:
        self.shell = shell
        self.max_output_chars = max_output_chars

    def schema(self) -> ToolSpec:
        return ToolSpec(
            name=self.name,
            description=self.description,
            input_schema={
                "type": "object",
                "properties": {
                    "command": {"type": "string"},
                    "timeout": {"type": "number", "default": 120},
                    "interrupt_patterns": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "Regex patterns that interrupt the command if seen in stdout.",
                    },
                    "max_duration": {
                        "type": "number",
                        "description": "Hard wall-clock limit in seconds, even if output keeps streaming.",
                    },
                },
                "required": ["command"],
            },
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        output = await self.shell.run(
            str(arguments["command"]),
            float(arguments.get("timeout", 120)),
            list(arguments.get("interrupt_patterns", [])),
            float(arguments["max_duration"]) if "max_duration" in arguments else None,
        )
        return self.limit_output(output)
