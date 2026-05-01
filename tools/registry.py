from __future__ import annotations

from dataclasses import dataclass
from types import MappingProxyType

from tools.base import Tool, ToolSpec


@dataclass
class ToolRegistry:
    tools: dict[str, Tool]

    @classmethod
    def from_tools(cls, tools: list[Tool]) -> "ToolRegistry":
        names = [tool.name for tool in tools]
        duplicates = sorted({name for name in names if names.count(name) > 1})
        if duplicates:
            raise ValueError(f"Duplicate tools registered: {', '.join(duplicates)}")
        return cls(dict(MappingProxyType({tool.name: tool for tool in tools})))

    def specs(self) -> list[ToolSpec]:
        return [tool.schema() for tool in self.tools.values()]

    async def execute(self, name: str, arguments: dict) -> str:
        if name not in self.tools:
            raise KeyError(f"Unknown tool: {name}")
        return await self.tools[name].run(arguments)
