from __future__ import annotations

import json
import logging
from typing import Protocol

from core.config import Settings
from core.types import Message, ToolCall
from tools.base import ToolSpec

logger = logging.getLogger(__name__)


class LLMClient(Protocol):
    async def complete(self, messages: list[Message], tools: list[ToolSpec]) -> Message:
        ...


class OpenAIChatClient:
    def __init__(self, api_key: str, model: str) -> None:
        from openai import AsyncOpenAI

        self.model = model
        self.client = AsyncOpenAI(api_key=api_key)

    async def complete(self, messages: list[Message], tools: list[ToolSpec]) -> Message:
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[self._message_to_openai(message) for message in messages],
            tools=[self._tool_to_openai(tool) for tool in tools],
            tool_choice="auto",
        )
        choice = response.choices[0].message
        tool_calls = []
        for call in choice.tool_calls or []:
            tool_calls.append(
                ToolCall(
                    id=call.id,
                    name=call.function.name,
                    arguments=_safe_json_loads(call.function.arguments or "{}"),
                )
            )
        return Message(role="assistant", content=choice.content or "", tool_calls=tool_calls)

    @staticmethod
    def _message_to_openai(message: Message) -> dict:
        payload = {"role": message.role, "content": message.content}
        if message.name:
            payload["name"] = message.name
        if message.tool_call_id:
            payload["tool_call_id"] = message.tool_call_id
        if message.tool_calls:
            payload["tool_calls"] = [
                {
                    "id": call.id,
                    "type": "function",
                    "function": {"name": call.name, "arguments": json.dumps(call.arguments)},
                }
                for call in message.tool_calls
            ]
        return payload

    @staticmethod
    def _tool_to_openai(tool: ToolSpec) -> dict:
        return {
            "type": "function",
            "function": {
                "name": tool.name,
                "description": tool.description,
                "parameters": tool.input_schema,
            },
        }


class AnthropicClient:
    def __init__(self, api_key: str, model: str) -> None:
        from anthropic import AsyncAnthropic

        self.model = model
        self.client = AsyncAnthropic(api_key=api_key)

    async def complete(self, messages: list[Message], tools: list[ToolSpec]) -> Message:
        system = ""
        conversational = []
        for message in messages:
            if message.role == "system":
                system = message.content
                continue
            if message.role == "assistant" and message.tool_calls:
                content = []
                if message.content:
                    content.append({"type": "text", "text": message.content})
                content.extend(
                    {
                        "type": "tool_use",
                        "id": call.id,
                        "name": call.name,
                        "input": call.arguments,
                    }
                    for call in message.tool_calls
                )
                conversational.append({"role": "assistant", "content": content})
            elif message.role == "tool":
                conversational.append(
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "tool_result",
                                "tool_use_id": message.tool_call_id,
                                "content": message.content,
                            }
                        ],
                    }
                )
            else:
                conversational.append({"role": message.role, "content": message.content})
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=4096,
            system=system,
            messages=conversational,
            tools=[
                {
                    "name": tool.name,
                    "description": tool.description,
                    "input_schema": tool.input_schema,
                }
                for tool in tools
            ],
        )
        content_parts: list[str] = []
        tool_calls: list[ToolCall] = []
        for part in response.content:
            if part.type == "text":
                content_parts.append(part.text)
            elif part.type == "tool_use":
                tool_calls.append(ToolCall(id=part.id, name=part.name, arguments=dict(part.input)))
        return Message(role="assistant", content="\n".join(content_parts), tool_calls=tool_calls)


def build_llm_client(settings: Settings) -> LLMClient:
    settings.require_api_key()
    if settings.llm_provider == "anthropic":
        assert settings.anthropic_api_key
        logger.info("Using Anthropic model %s", settings.anthropic_model)
        return AnthropicClient(api_key=settings.anthropic_api_key, model=settings.anthropic_model)
    if settings.llm_provider == "openai":
        assert settings.openai_api_key
        logger.info("Using OpenAI model %s", settings.openai_model)
        return OpenAIChatClient(api_key=settings.openai_api_key, model=settings.openai_model)
    if settings.llm_provider == "custom":
        assert settings.custom_llm_api_key
        assert settings.custom_llm_model
        logger.info(
            "Using Custom model %s via %s",
            settings.custom_llm_model,
            settings.custom_llm_endpoint or "default endpoint",
        )
        # Use OpenAIChatClient as a generic wrapper for OpenAI-compatible APIs
        client = OpenAIChatClient(api_key=settings.custom_llm_api_key, model=settings.custom_llm_model)
        if settings.custom_llm_endpoint:
            client.client.base_url = settings.custom_llm_endpoint
        return client
    raise ValueError(f"Unsupported LLM_PROVIDER: {settings.llm_provider}")


def _safe_json_loads(raw: str) -> dict:
    try:
        value = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON tool arguments: {raw}") from exc
    if not isinstance(value, dict):
        raise ValueError("Tool arguments must decode to a JSON object")
    return value
