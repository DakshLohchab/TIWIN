from __future__ import annotations

from pathlib import Path
from typing import Any

from core.safety import WorkspaceGuard
from tools.base import Tool, ToolSpec


class GlobTool(Tool):
    name = "GlobTool"
    description = "Search directories by glob pattern and return matching paths."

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
                    "pattern": {"type": "string", "description": "Glob pattern, e.g. **/*.py"},
                    "root": {"type": "string", "description": "Optional root relative to workspace"},
                    "limit": {"type": "integer", "default": 200, "minimum": 1, "maximum": 2000},
                },
                "required": ["pattern"],
            },
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        root = self._resolve(arguments.get("root", "."))
        pattern = str(arguments["pattern"])
        limit = int(arguments.get("limit", 200))
        matches = []
        for path in root.glob(pattern):
            if len(matches) >= limit:
                break
            if path.is_file() or path.is_dir():
                matches.append(str(path.relative_to(self.workspace)))
        return self.limit_output("\n".join(matches) if matches else "<no matches>")

    def _resolve(self, candidate: str) -> Path:
        return self.guard.resolve(candidate)
