from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class WindowSnapshot:
    title: str
    handle: int | None = None
    process_id: int | None = None


@dataclass
class OSState:
    captured_at: datetime
    active_window: WindowSnapshot | None = None
    open_windows: list[WindowSnapshot] = field(default_factory=list)

