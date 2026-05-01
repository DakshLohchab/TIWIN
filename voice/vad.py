from __future__ import annotations

import audioop
from dataclasses import dataclass
from typing import Protocol


class VadGate(Protocol):
    def is_speech(self, pcm16: bytes, sample_rate: int) -> bool:
        ...


@dataclass
class EnergyVadGate:
    """Small fallback VAD for environments without native VAD packages.

    This is not as accurate as WebRTC or Silero, but it prevents dead-silence Whisper
    calls by rejecting frames below a calibrated RMS floor.
    """

    rms_threshold: int = 500

    def is_speech(self, pcm16: bytes, sample_rate: int) -> bool:
        if not pcm16:
            return False
        return audioop.rms(pcm16, 2) >= self.rms_threshold


class WebRtcVadGate:
    def __init__(self, aggressiveness: int = 2) -> None:
        try:
            import webrtcvad
        except ImportError as exc:
            raise RuntimeError("Install webrtcvad or webrtcvad-wheels to use WebRtcVadGate") from exc
        self._vad = webrtcvad.Vad(aggressiveness)

    def is_speech(self, pcm16: bytes, sample_rate: int) -> bool:
        if sample_rate not in {8000, 16000, 32000, 48000}:
            raise ValueError("WebRTC VAD requires 8k, 16k, 32k, or 48k sample rate")
        return self._vad.is_speech(pcm16, sample_rate)

