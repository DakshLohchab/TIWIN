from voice.vad import EnergyVadGate


def test_energy_vad_rejects_silence() -> None:
    vad = EnergyVadGate(rms_threshold=100)

    assert not vad.is_speech(b"\x00\x00" * 160, 16_000)


def test_energy_vad_accepts_loud_frame() -> None:
    vad = EnergyVadGate(rms_threshold=100)

    assert vad.is_speech(b"\xff\x7f" * 160, 16_000)

