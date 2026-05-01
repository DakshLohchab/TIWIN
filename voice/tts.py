from __future__ import annotations

from pathlib import Path

import edge_tts


class EdgeTTS:
    def __init__(self, voice: str = "en-US-AriaNeural") -> None:
        self.voice = voice

    async def synthesize(self, text: str, output_path: Path) -> Path:
        communicate = edge_tts.Communicate(text, self.voice)
        await communicate.save(str(output_path))
        return output_path

