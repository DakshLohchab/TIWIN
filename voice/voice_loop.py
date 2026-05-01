from __future__ import annotations

from core.agentic_loop import AgenticLoop
from voice.stt import WhisperSTT
from voice.tts import EdgeTTS


class VoiceLoop:
    def __init__(self, stt: WhisperSTT, tts: EdgeTTS, agent: AgenticLoop) -> None:
        self.stt = stt
        self.tts = tts
        self.agent = agent

    async def run(self) -> None:
        async for transcript in self.stt.listen():
            if not self.stt.has_wake_word(transcript):
                continue
            command = transcript.lower().replace(self.stt.wake_word, "", 1).strip()
            if command:
                asyncio_task = self.agent.handle_user_message(command)
                await asyncio_task
