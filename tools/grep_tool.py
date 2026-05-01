from __future__ import annotations

from pathlib import Path
from typing import Any

from core.safety import WorkspaceGuard
from tools.base import Tool, ToolSpec


class GrepTool(Tool):
    name = "GrepTool"
    description = "Search for string occurrences inside files under the workspace."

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
                    "query": {"type": "string"},
                    "include": {"type": "string", "default": "**/*"},
                    "case_sensitive": {"type": "boolean", "default": False},
                    "limit": {"type": "integer", "default": 200},
                },
                "required": ["query"],
            },
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        query = str(arguments["query"])
        include = str(arguments.get("include", "**/*"))
        case_sensitive = bool(arguments.get("case_sensitive", False))
        limit = int(arguments.get("limit", 200))
        needle = query if case_sensitive else query.lower()
        results: list[str] = []
        for path in self.workspace.glob(include):
            if len(results) >= limit:
                break
            if not path.is_file() or self._skip(path):
                continue
            try:
                lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
            except OSError:
                continue
            for idx, line in enumerate(lines, start=1):
                haystack = line if case_sensitive else line.lower()
                if needle in haystack:
                    rel = path.relative_to(self.workspace)
                    results.append(f"{rel}:{idx}: {line}")
                    if len(results) >= limit:
                        break
        return self.limit_output("\n".join(results) if results else "<no matches>")

    @staticmethod
    def _skip(path: Path) -> bool:
        parts = {part.lower() for part in path.parts}
        return any(part in parts for part in {".git", ".venv", "node_modules", "__pycache__"})
