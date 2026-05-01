from __future__ import annotations

from pathlib import Path
from typing import Any

from core.safety import WorkspaceGuard
from tools.base import Tool, ToolSpec


class EditTool(Tool):
    name = "EditTool"
    description = "Modify a file using exact str_replace semantics."

    def __init__(
        self,
        workspace: Path,
        max_output_chars: int = 32_000,
        allow_workspace_escape: bool = False,
    ) -> None:
        self.guard = WorkspaceGuard(workspace, allow_escape=allow_workspace_escape)
        self.workspace = self.guard.root
        self.max_output_chars = max_output_chars

    def schema(self) -> ToolSpec:
        return ToolSpec(
            name=self.name,
            description=self.description,
            input_schema={
                "type": "object",
                "properties": {
                    "path": {"type": "string"},
                    "old_str": {"type": "string"},
                    "new_str": {"type": "string"},
                    "expected_replacements": {"type": "integer", "default": 1},
                },
                "required": ["path", "old_str", "new_str"],
            },
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        path = self._resolve(str(arguments["path"]))
        old_str = str(arguments["old_str"])
        new_str = str(arguments["new_str"])
        expected = int(arguments.get("expected_replacements", 1))
        if not path.exists():
            raise FileNotFoundError(path)
        text = path.read_text(encoding="utf-8")
        count = text.count(old_str)
        if count != expected:
            raise ValueError(f"Expected {expected} replacements but found {count}")
        path.write_text(text.replace(old_str, new_str, expected), encoding="utf-8", newline="")
        return f"Edited {path.relative_to(self.workspace)} ({count} replacement(s))."

    def _resolve(self, candidate: str) -> Path:
        return self.guard.resolve(candidate)
