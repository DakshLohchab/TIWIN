from __future__ import annotations

from datetime import datetime
from typing import Iterable

import pyautogui
from pywinauto import Desktop

from .state import OSState, WindowSnapshot


class WindowsAutomation:
    def click(self, x: int, y: int) -> None:
        pyautogui.click(x=x, y=y)

    def type_text(self, text: str, interval: float = 0.0) -> None:
        pyautogui.write(text, interval=interval)

    def hotkey(self, *keys: str) -> None:
        pyautogui.hotkey(*keys)

    def screenshot(self, path: str) -> str:
        image = pyautogui.screenshot()
        image.save(path)
        return path

    def snapshot(self) -> OSState:
        desktop = Desktop(backend="uia")
        windows = list(self._windows(desktop))
        active = None
        try:
            active_window = desktop.get_active()
            active = WindowSnapshot(
                title=active_window.window_text(),
                handle=active_window.handle,
                process_id=active_window.process_id(),
            )
        except Exception:
            active = None
        return OSState(captured_at=datetime.now(), active_window=active, open_windows=windows)

    @staticmethod
    def _windows(desktop: Desktop) -> Iterable[WindowSnapshot]:
        for window in desktop.windows():
            title = window.window_text()
            if title:
                yield WindowSnapshot(
                    title=title,
                    handle=window.handle,
                    process_id=window.process_id(),
                )

