from __future__ import annotations

import asyncio
import threading
from pathlib import Path

from voice.stt import WhisperSTT


class STTDaemonThread:
    """Detached bridge that lets blocking audio capture feed the async agent safely."""

    def __init__(self, stt: WhisperSTT, loop: asyncio.AbstractEventLoop | None = None) -> None:
        self.stt = stt
        self.loop = loop
        self._thread: threading.Thread | None = None
        self._stop = threading.Event()

    def start_file_queue(self, files: "queue.Queue[Path]") -> None:
        import queue

        loop = self.loop or asyncio.get_running_loop()

        def worker() -> None:
            while not self._stop.is_set():
                try:
                    path = files.get(timeout=0.25)
                except queue.Empty:
                    continue
                future = asyncio.run_coroutine_threadsafe(self.stt.submit_audio_file(path), loop)
                future.result()

        self._thread = threading.Thread(target=worker, name="stt-daemon", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
