from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field

from core.types import Message


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


@dataclass
class ContextCompressor:
    max_summary_chars: int = 8_000
    first_lines: int = 500
    last_lines: int = 500

    def compress_message(self, message: Message) -> str:
        if message.role == "tool":
            return self._compress_tool_output(message)
        content = message.content.strip()
        if len(content) <= self.max_summary_chars:
            return f"{message.role}: {content}"
        return (
            f"{message.role}: {content[: self.max_summary_chars // 2]}\n"
            f"\n<compressed middle {len(content) - self.max_summary_chars} chars>\n\n"
            f"{content[-self.max_summary_chars // 2 :]}"
        )

    def _compress_tool_output(self, message: Message) -> str:
        lines = message.content.splitlines()
        if len(lines) <= self.first_lines + self.last_lines:
            body = message.content
        else:
            first = "\n".join(lines[: self.first_lines])
            last = "\n".join(lines[-self.last_lines :])
            body = (
                f"{first}\n"
                f"\n<compressed middle {len(lines) - self.first_lines - self.last_lines} lines>\n\n"
                f"{last}"
            )
        if len(body) > self.max_summary_chars:
            half = self.max_summary_chars // 2
            body = f"{body[:half]}\n\n<compressed middle chars>\n\n{body[-half:]}"
        return f"tool:{message.name or 'unknown'}:{message.tool_call_id or 'no-id'}\n{body}"


@dataclass
class TokenAwareMemory:
    max_tokens: int = 24_000
    preserved_turns: int = 5
    compressor: ContextCompressor = field(default_factory=ContextCompressor)
    system_state: dict[str, str] = field(default_factory=dict)
    directives: deque[str] = field(default_factory=lambda: deque(maxlen=32))
    compressed_history: deque[str] = field(default_factory=lambda: deque(maxlen=64))
    messages: deque[Message] = field(default_factory=deque)

    def add(self, message: Message) -> None:
        self.messages.append(message)
        self._trim()

    def add_directive(self, directive: str) -> None:
        self.directives.append(directive)

    def set_state(self, key: str, value: str) -> None:
        self.system_state[key] = value

    def snapshot(self, system_prompt: str) -> list[Message]:
        state_lines = [f"{key}: {value}" for key, value in sorted(self.system_state.items())]
        directive_lines = list(self.directives)
        prefix = system_prompt
        if state_lines:
            prefix += "\n\nLocal system state:\n" + "\n".join(state_lines)
        if directive_lines:
            prefix += "\n\nStanding user directives:\n" + "\n".join(f"- {d}" for d in directive_lines)
        if self.compressed_history:
            prefix += "\n\nCompressed older context:\n" + "\n\n".join(self.compressed_history)
        return [Message(role="system", content=prefix), *self.messages]

    def _trim(self) -> None:
        while self._token_count() > self.max_tokens and self._evict_one():
            continue

    def _evict_one(self) -> bool:
        protected_start = self._protected_start_index()
        if protected_start <= 0:
            return False
        message = self.messages.popleft()
        self.compressed_history.append(self.compressor.compress_message(message))
        return True

    def _protected_start_index(self) -> int:
        user_seen = 0
        for index in range(len(self.messages) - 1, -1, -1):
            if self.messages[index].role == "user":
                user_seen += 1
                if user_seen >= self.preserved_turns:
                    return index
        return 0

    def _token_count(self) -> int:
        total = 0
        for message in self.messages:
            total += estimate_tokens(message.content)
            for call in message.tool_calls:
                total += estimate_tokens(call.name) + estimate_tokens(str(call.arguments))
        total += sum(estimate_tokens(v) for v in self.system_state.values())
        total += sum(estimate_tokens(d) for d in self.directives)
        total += sum(estimate_tokens(d) for d in self.compressed_history)
        return total
