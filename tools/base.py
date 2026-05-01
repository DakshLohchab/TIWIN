from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from pydantic import BaseModel


class ToolSpec(BaseModel):
    name: str
    description: str
    input_schema: dict[str, Any]


class Tool(ABC):
    name: str
    description: str
    max_output_chars: int = 32_000

    @abstractmethod
    def schema(self) -> ToolSpec:
        raise NotImplementedError

    @abstractmethod
    async def run(self, arguments: dict[str, Any]) -> str:
        raise NotImplementedError

    def limit_output(self, output: str) -> str:
        if len(output) <= self.max_output_chars:
            return output
        omitted = len(output) - self.max_output_chars
        return output[: self.max_output_chars] + f"\n<truncated {omitted} chars>"
