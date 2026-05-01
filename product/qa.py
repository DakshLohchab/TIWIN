from __future__ import annotations

import asyncio
from pathlib import Path

from product.models import QAResult


class QAExecutor:
    def __init__(self, timeout: float = 300.0, max_output_chars: int = 48_000) -> None:
        self.timeout = timeout
        self.max_output_chars = max_output_chars

    async def run(self, cwd: Path, command: str) -> QAResult:
        process = await asyncio.create_subprocess_shell(
            command,
            cwd=str(cwd),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        try:
            stdout, _ = await asyncio.wait_for(process.communicate(), timeout=self.timeout)
        except asyncio.TimeoutError:
            process.kill()
            await process.wait()
            return QAResult(ok=False, command=command, output=f"Timed out after {self.timeout}s")
        output = stdout.decode("utf-8", errors="replace") if stdout else ""
        if len(output) > self.max_output_chars:
            half = self.max_output_chars // 2
            output = f"{output[:half]}\n\n<truncated middle>\n\n{output[-half:]}"
        return QAResult(ok=process.returncode == 0, command=command, output=output)

    async def run_many(self, cwd: Path, commands: list[str]) -> list[QAResult]:
        results = []
        for command in commands:
            result = await self.run(cwd, command)
            results.append(result)
            if not result.ok:
                break
        return results

