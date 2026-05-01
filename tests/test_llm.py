from core.llm import OpenAIChatClient
from core.types import Message, ToolCall


def test_openai_message_serializes_tool_calls() -> None:
    message = Message(
        role="assistant",
        content="",
        tool_calls=[ToolCall(id="call_1", name="GlobTool", arguments={"pattern": "**/*.py"})],
    )

    payload = OpenAIChatClient._message_to_openai(message)

    assert payload["tool_calls"][0]["function"]["name"] == "GlobTool"
    assert "**/*.py" in payload["tool_calls"][0]["function"]["arguments"]

