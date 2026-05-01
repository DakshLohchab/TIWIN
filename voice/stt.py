from __future__ import annotations

import asyncio
from concurrent.futures import Executor, ThreadPoolExecutor
from collections.abc import AsyncIterator
from dataclasses import dataclass
from pathlib import Path

from voice.vad import EnergyVadGate, VadGate


@dataclass(frozen=True)
class AudioChunk:
    pcm16: bytes
    sample_rate: int = 16_000
    source_path: Path | None = None


class WhisperSTT:
    def __init__(
        self,
        model_size: str = "base.en",
        device: str = "cpu",
        wake_word: str = "agent",
        vad: VadGate | None = None,
        executor: Executor | None = None,
    ) -> None:
        from faster_whisper import WhisperModel

        self.model = WhisperModel(model_size, device=device, compute_type="int8")
        self.wake_word = wake_word.lower()
        self.vad = vad or EnergyVadGate()
        self.executor = executor or ThreadPoolExecutor(max_workers=1, thread_name_prefix="stt")
        self.transcripts: asyncio.Queue[str] = asyncio.Queue()
        self._closed = False

    def transcribe_file(self, path: Path) -> str:
        segments, _ = self.model.transcribe(str(path), vad_filter=True)
        return " ".join(segment.text.strip() for segment in segments).strip()

    async def transcribe_file_async(self, path: Path) -> str:
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self.executor, self.transcribe_file, path)

    async def submit_audio_file(self, path: Path) -> None:
        text = await self.transcribe_file_async(path)
        if text:
            await self.transcripts.put(text)

    async def submit_chunk(self, chunk: AudioChunk) -> bool:
        if not self.vad.is_speech(chunk.pcm16, chunk.sample_rate):
            return False
        if not chunk.source_path:
            raise ValueError("AudioChunk.source_path is required for Whisper transcription")
        await self.submit_audio_file(chunk.source_path)
        return True

    async def listen(self) -> AsyncIterator[str]:
        while not self._closed:
            yield await self.transcripts.get()

    def has_wake_word(self, text: str) -> bool:
        return self.wake_word in text.lower()

    def close(self) -> None:
        self._closed = True
        if isinstance(self.executor, ThreadPoolExecutor):
            self.executor.shutdown(wait=False, cancel_futures=True)
