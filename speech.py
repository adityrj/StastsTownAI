import io
import math
import wave
from functools import lru_cache
from pathlib import Path
from threading import Lock


import numpy as np
from fastapi import HTTPException
from kokoro_onnx import Kokoro

ROOT = Path(__file__).parent / "models"
RATE = 24000
SAMPLES_PER_FRAME = RATE // 24
lock = Lock()


@lru_cache(maxsize=1)
def engine():
    return Kokoro(str(ROOT / "kokoro-v1.0.onnx"), str(ROOT / "voices-v1.0.bin"))


@lru_cache(maxsize=72)
def line(text, voice):
    if not text:
        return b""
    samples, rate = engine().create(text, voice=voice, speed=1.0, lang="en-us")
    if rate != RATE or not len(samples):
        raise ValueError("No speech produced")
    pcm = (np.clip(samples, -1, 1) * 32000).astype("<i2").tobytes()
    return pcm


def narrate(lines, voices, minimums):
    buf = io.BytesIO()
    counts = []
    with lock, wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        for i, (text, minimum) in enumerate(zip(lines, minimums, strict=True)):
            try:
                pcm = line(text.strip(), voices[i])
            except ValueError as exc:
                raise HTTPException(422, f"Scene {i+1} — {exc}") from exc
            # 100ms lead, 350ms breathing room, rounded up to whole frames.
            count = max(minimum, math.ceil((len(pcm)//2 + 10800) / SAMPLES_PER_FRAME))
            counts.append(count)
            wav.writeframes((bytes(4800) + pcm).ljust(count * SAMPLES_PER_FRAME * 2, b"\0"))
    return buf.getvalue(), counts
