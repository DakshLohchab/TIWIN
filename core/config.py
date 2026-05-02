from __future__ import annotations

import os
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator


class Settings(BaseModel):
    llm_provider: Literal["openai", "anthropic", "custom"] = "openai"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4.1"
    anthropic_api_key: str | None = None
    anthropic_model: str = "claude-3-7-sonnet-latest"
    custom_llm_provider: str | None = None
    custom_llm_api_key: str | None = None
    custom_llm_model: str | None = None
    custom_llm_endpoint: str | None = None
    workspace: Path = Field(default_factory=Path.cwd)
    max_context_tokens: int = 24_000
    max_iterations: int = 24
    max_tool_output_chars: int = 32_000
    shell_timeout_seconds: float = 120.0
    wake_word: str = "agent"
    log_level: str = "INFO"
    allow_workspace_escape: bool = False
    allow_destructive_shell: bool = False
    dry_run: bool = True
    require_approval_for_high_risk: bool = True
    auto_approve: bool = False
    audit_log_path: Path | None = Path(".agent-artifacts/audit.jsonl")

    @field_validator("workspace")
    @classmethod
    def validate_workspace(cls, value: Path) -> Path:
        resolved = value.expanduser().resolve()
        if not resolved.exists():
            raise ValueError(f"Workspace does not exist: {resolved}")
        if not resolved.is_dir():
            raise ValueError(f"Workspace is not a directory: {resolved}")
        return resolved

    @field_validator("max_context_tokens", "max_iterations", "max_tool_output_chars")
    @classmethod
    def validate_positive_int(cls, value: int) -> int:
        if value <= 0:
            raise ValueError("Value must be positive")
        return value

    @field_validator("shell_timeout_seconds")
    @classmethod
    def validate_positive_float(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("Value must be positive")
        return value

    @classmethod
    def from_env(cls) -> "Settings":
        try:
            return cls(
                llm_provider=os.getenv("LLM_PROVIDER", "openai").lower(),
                openai_api_key=os.getenv("OPENAI_API_KEY"),
                openai_model=os.getenv("OPENAI_MODEL", "gpt-4.1"),
                anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"),
                anthropic_model=os.getenv("ANTHROPIC_MODEL", "claude-3-7-sonnet-latest"),
                custom_llm_provider=os.getenv("CUSTOM_LLM_PROVIDER"),
                custom_llm_api_key=os.getenv("CUSTOM_LLM_API_KEY"),
                custom_llm_model=os.getenv("CUSTOM_LLM_MODEL"),
                custom_llm_endpoint=os.getenv("CUSTOM_LLM_ENDPOINT"),
                workspace=Path(os.getenv("AGENT_WORKSPACE", Path.cwd())),
                max_context_tokens=int(os.getenv("AGENT_MAX_CONTEXT_TOKENS", "24000")),
                max_iterations=int(os.getenv("AGENT_MAX_ITERATIONS", "24")),
                max_tool_output_chars=int(os.getenv("AGENT_MAX_TOOL_OUTPUT_CHARS", "32000")),
                shell_timeout_seconds=float(os.getenv("AGENT_SHELL_TIMEOUT_SECONDS", "120")),
                wake_word=os.getenv("AGENT_WAKE_WORD", "agent"),
                log_level=os.getenv("AGENT_LOG_LEVEL", "INFO").upper(),
                allow_workspace_escape=_env_bool("AGENT_ALLOW_WORKSPACE_ESCAPE", False),
                allow_destructive_shell=_env_bool("AGENT_ALLOW_DESTRUCTIVE_SHELL", False),
                dry_run=_env_bool("AGENT_DRY_RUN", True),
                require_approval_for_high_risk=_env_bool("AGENT_REQUIRE_HIGH_RISK_APPROVAL", True),
                auto_approve=_env_bool("AGENT_AUTO_APPROVE", False),
                audit_log_path=(
                    Path(os.environ["AGENT_AUDIT_LOG"])
                    if os.getenv("AGENT_AUDIT_LOG")
                    else Path(".agent-artifacts/audit.jsonl")
                ),
            )
        except ValidationError:
            raise
        except ValueError as exc:
            raise ValueError(f"Invalid environment configuration: {exc}") from exc

    def require_api_key(self) -> None:
        if self.llm_provider == "openai" and not self.openai_api_key:
            raise ValueError("OPENAI_API_KEY is required when LLM_PROVIDER=openai")
        if self.llm_provider == "anthropic" and not self.anthropic_api_key:
            raise ValueError("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic")
        if self.llm_provider == "custom":
            if not self.custom_llm_api_key:
                raise ValueError("CUSTOM_LLM_API_KEY is required when LLM_PROVIDER=custom")
            if not self.custom_llm_model:
                raise ValueError("CUSTOM_LLM_MODEL is required when LLM_PROVIDER=custom")


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}
