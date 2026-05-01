from __future__ import annotations

from typing import Any

from mcp.stdio_client import MCPStdioClient
from tools.base import Tool, ToolSpec


class MCPTool(Tool):
    def __init__(
        self,
        client: MCPStdioClient,
        remote_name: str,
        public_name: str,
        description: str,
        input_schema: dict[str, Any],
        max_output_chars: int = 32_000,
    ) -> None:
        self.client = client
        self.remote_name = remote_name
        self.name = public_name
        self.description = description
        self.input_schema = input_schema
        self.max_output_chars = max_output_chars

    def schema(self) -> ToolSpec:
        return ToolSpec(
            name=self.name,
            description=self.description,
            input_schema=self.input_schema,
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        result = await self.client.call_tool(self.remote_name, arguments)
        return self.limit_output(_render_mcp_result(result))


async def load_mcp_tools(
    client: MCPStdioClient,
    namespace: str,
    max_output_chars: int = 32_000,
) -> list[MCPTool]:
    await client.initialize()
    tools = []
    for item in await client.list_tools():
        remote_name = str(item["name"])
        public_name = f"{namespace}_{remote_name}".replace("-", "_").replace("/", "_")
        tools.append(
            MCPTool(
                client=client,
                remote_name=remote_name,
                public_name=public_name,
                description=str(item.get("description", "")),
                input_schema=dict(item.get("inputSchema", {"type": "object"})),
                max_output_chars=max_output_chars,
            )
        )
    return tools


def _render_mcp_result(result: dict[str, Any]) -> str:
    content = result.get("content")
    if isinstance(content, list):
        rendered = []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "text":
                rendered.append(str(item.get("text", "")))
            else:
                rendered.append(str(item))
        return "\n".join(rendered)
    return str(result)

