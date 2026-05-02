from __future__ import annotations

from typing import Any
from tools.base import ToolSpec, Tool
from integrations.google import GmailIntegration

class GmailListTool(Tool):
    """Tool to list messages from Gmail."""
    name = "gmail_list"
    description = "List recent messages from the user's Gmail inbox."
    
    def __init__(self, integration: GmailIntegration):
        self.integration = integration

    def schema(self) -> ToolSpec:
        return ToolSpec(
            name=self.name,
            description=self.description,
            input_schema={
                "type": "object",
                "properties": {
                    "max_results": {"type": "integer", "description": "Maximum number of messages to return.", "default": 10}
                }
            }
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        max_results = arguments.get("max_results", 10)
        messages = self.integration.list_messages(max_results=max_results)
        if isinstance(messages, str):
            return messages
        return f"Found {len(messages)} messages. IDs: " + ", ".join(m['id'] for m in messages)
