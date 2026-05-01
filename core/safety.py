from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from core.approval import RiskLevel


DESTRUCTIVE_PATTERNS = [
    re.compile(r"\bRemove-Item\b", re.IGNORECASE),
    re.compile(r"\brm\b", re.IGNORECASE),
    re.compile(r"\brmdir\b", re.IGNORECASE),
    re.compile(r"\bdel\b", re.IGNORECASE),
    re.compile(r"\bformat\b", re.IGNORECASE),
    re.compile(r"\bClear-Content\b", re.IGNORECASE),
    re.compile(r"\bSet-Content\b", re.IGNORECASE),
]


@dataclass(frozen=True)
class WorkspaceGuard:
    root: Path
    allow_escape: bool = False

    def __post_init__(self) -> None:
        object.__setattr__(self, "root", self.root.resolve())

    def resolve(self, candidate: str | Path) -> Path:
        path = (self.root / candidate).resolve()
        if not self.allow_escape and not path.is_relative_to(self.root):
            raise ValueError(f"Path escapes workspace: {candidate}")
        return path


@dataclass(frozen=True)
class ShellSafetyPolicy:
    allow_destructive: bool = False

    def validate(self, command: str) -> None:
        if self.allow_destructive:
            return
        for pattern in DESTRUCTIVE_PATTERNS:
            if pattern.search(command):
                raise ValueError(
                    "Potentially destructive shell command blocked. "
                    "Set AGENT_ALLOW_DESTRUCTIVE_SHELL=true to permit it."
                )

    def risk_level(self, command: str) -> RiskLevel:
        if any(pattern.search(command) for pattern in DESTRUCTIVE_PATTERNS):
            return RiskLevel.HIGH
        if re.search(r"\b(npm\s+install|pip\s+install|npx|curl|irm|iwr|Invoke-WebRequest)\b", command, re.IGNORECASE):
            return RiskLevel.MEDIUM
        return RiskLevel.LOW
