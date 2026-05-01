from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Protocol


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class ApprovalProvider(Protocol):
    async def approve(self, action: str, risk: RiskLevel, details: str) -> bool:
        ...


@dataclass(frozen=True)
class ApprovalPolicy:
    require_high_risk: bool = True
    auto_approve: bool = False
    dry_run: bool = False


class ConsoleApprovalProvider:
    async def approve(self, action: str, risk: RiskLevel, details: str) -> bool:
        response = input(f"Approve {risk.value} risk action `{action}`? {details} [y/N] ")
        return response.strip().lower() in {"y", "yes"}


class DenyApprovalProvider:
    async def approve(self, action: str, risk: RiskLevel, details: str) -> bool:
        return False

