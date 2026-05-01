from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from typing import Callable

from core.llm import LLMClient
from core.memory import TokenAwareMemory
from core.prompts import SYSTEM_PROMPT
from core.types import LoopStatus, Message, ToolResult
from tools.registry import ToolRegistry


OutputSink = Callable[[str], None]
logger = logging.getLogger(__name__)


@dataclass
class AgenticLoopConfig:
    max_iterations: int = 24
    require_tool_use_for_file_changes: bool = True
    stop_commands: frozenset[str] = frozenset({"exit", "quit", "stop"})


class AgenticLoop:
    """Tool-mediated REPL that mirrors the Claude Code style interaction model.

    The model may explain intent in assistant messages, but durable environment changes
    must flow through registered tools. Each iteration records assistant thoughts,
    tool calls, and tool outputs in local token-aware memory.
    """

    def __init__(
        self,
        llm: LLMClient,
        tools: ToolRegistry,
        memory: TokenAwareMemory,
        config: AgenticLoopConfig | None = None,
        output: OutputSink = print,
    ) -> None:
        self.llm = llm
        self.tools = tools
        self.memory = memory
        self.config = config or AgenticLoopConfig()
        self.output = output
        self.status = LoopStatus.IDLE

    async def run_repl(self) -> None:
        self.status = LoopStatus.RUNNING
        self.output("Local Win11 agent ready. Type 'exit' to stop.")
        while self.status == LoopStatus.RUNNING:
            user_input = await asyncio.to_thread(input, "agent> ")
            if user_input.strip().lower() in self.config.stop_commands:
                self.status = LoopStatus.STOPPED
                break
            await self.handle_user_message(user_input)

    async def handle_user_message(self, content: str) -> str:
        logger.info("Handling user message with %d chars", len(content))
        self.memory.add(Message(role="user", content=content))
        final_text = ""
        for iteration in range(1, self.config.max_iterations + 1):
            logger.debug("Agent loop iteration %s", iteration)
            assistant = await self.llm.complete(
                self.memory.snapshot(SYSTEM_PROMPT),
                self.tools.specs(),
            )
            self.memory.add(assistant)
            if assistant.content:
                final_text = assistant.content
                self.output(assistant.content)
            if not assistant.tool_calls:
                logger.info("Agent loop completed after %d iteration(s)", iteration)
                return final_text
            for call in assistant.tool_calls:
                logger.info("Executing tool %s with call id %s", call.name, call.id)
                result = await self._execute_tool_call(call.id, call.name, call.arguments)
                self.memory.add(
                    Message(
                        role="tool",
                        name=result.name,
                        tool_call_id=result.tool_call_id,
                        content=result.output,
                    )
                )
                self.output(f"[{result.name}] {'ok' if result.ok else 'failed'}\n{result.output}")
            self.memory.set_state("last_iteration", str(iteration))
        raise RuntimeError("Agent loop reached max_iterations without completion")

    async def _execute_tool_call(self, call_id: str, name: str, arguments: dict) -> ToolResult:
        try:
            output = await self.tools.execute(name, arguments)
            return ToolResult(tool_call_id=call_id, name=name, ok=True, output=output)
        except Exception as exc:
            logger.exception("Tool call failed: %s", name)
            return ToolResult(
                tool_call_id=call_id,
                name=name,
                ok=False,
                output=f"{type(exc).__name__}: {exc}",
            )
