from __future__ import annotations

import asyncio
import time
import threading
from concurrent.futures import Future
from functools import lru_cache
from typing import Any

from fastapi import WebSocket


@lru_cache(maxsize=3)
def _load_whisper_model(model_name: str):
    from faster_whisper import WhisperModel

    return WhisperModel(model_name, device="cpu", compute_type="int8")


class AudioSessionManager:
    """Own one local WASAPI loopback session and broadcast its state."""

    def __init__(self) -> None:
        self._loop: asyncio.AbstractEventLoop | None = None
        self._clients: set[WebSocket] = set()
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._worker: threading.Thread | None = None
        self._active = False
        self._language = "auto"
        self._device_id: str | None = None
        self._model_name = "small"
        self._transcript = ""

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    @property
    def active(self) -> bool:
        with self._lock:
            return self._active

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._clients.add(websocket)
        await websocket.send_json({"type": "session", "active": self.active, "transcript": self._transcript})

    def disconnect(self, websocket: WebSocket) -> None:
        self._clients.discard(websocket)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        stale: list[WebSocket] = []
        for client in tuple(self._clients):
            try:
                await client.send_json(payload)
            except Exception:
                stale.append(client)
        for client in stale:
            self._clients.discard(client)

    def emit(self, payload: dict[str, Any]) -> Future[Any] | None:
        if self._loop is None or self._loop.is_closed():
            return None
        return asyncio.run_coroutine_threadsafe(self.broadcast(payload), self._loop)

    def start(self, language: str, device_id: str | None, model_name: str = "small") -> None:
        with self._lock:
            if self._active:
                raise RuntimeError("A system-audio session is already running.")
            self._active = True
            self._language = language
            self._device_id = device_id
            self._model_name = model_name
            self._transcript = ""
            self._stop.clear()
            self._worker = threading.Thread(target=self._capture_and_transcribe, name="aster-audio-session", daemon=True)
            self._worker.start()

    def stop(self) -> None:
        self._stop.set()

    def _capture_and_transcribe(self) -> None:
        try:
            self.emit({"type": "status", "status": "loading_model", "message": "Loading local speech model…"})
            import numpy as np
            import soundcard as sc
            model_name = self._model_name
            model = _load_whisper_model(model_name)
            if self._stop.is_set():
                return
            if self._device_id:
                loopback = sc.get_microphone(id=self._device_id, include_loopback=True)
            else:
                speaker = sc.default_speaker()
                try:
                    loopback = sc.get_microphone(id=str(speaker.id), include_loopback=True)
                except (AttributeError, RuntimeError, ValueError):
                    loopback = sc.get_microphone(id=str(speaker.name), include_loopback=True)

            self.emit({
                "type": "status",
                "status": "capturing",
                "message": "Capturing system audio locally",
                "device": loopback.name,
                "model": model_name,
            })
            language = None if self._language == "auto" else self._language
            # SoundCard warns that single-channel WASAPI capture can be unreliable.
            # Stereo capture is then downmixed for the speech model.
            with loopback.recorder(samplerate=16_000, channels=2) as recorder:
                while not self._stop.is_set():
                    chunk_started = time.perf_counter()
                    audio = recorder.record(numframes=32_000)
                    if audio is None:
                        continue
                    samples = np.asarray(audio, dtype=np.float32)
                    if samples.ndim > 1:
                        samples = samples.mean(axis=1)
                    if samples.size == 0 or float(np.sqrt(np.mean(samples * samples))) < 0.004:
                        continue
                    segments, _info = model.transcribe(
                        samples,
                        language=language,
                        task="transcribe",
                        beam_size=5,
                        vad_filter=True,
                        condition_on_previous_text=False,
                    )
                    segment_list = list(segments)
                    chunk = " ".join(segment.text.strip() for segment in segment_list).strip()
                    if not chunk:
                        continue
                    avg_logprob = sum(segment.avg_logprob for segment in segment_list) / len(segment_list)
                    token_probability_estimate = max(0.0, min(1.0, float(__import__("math").exp(avg_logprob))))
                    self._transcript = f"{self._transcript} {chunk}".strip()
                    latency_ms = round((time.perf_counter() - chunk_started) * 1000)
                    self.emit({"type": "transcript", "text": self._transcript, "delta": chunk, "language": self._language, "detected_language": _info.language, "latency_ms": latency_ms, "token_probability_estimate": token_probability_estimate, "review_recommended": token_probability_estimate < 0.55})
        except Exception as error:
            self.emit({
                "type": "error",
                "message": str(error),
                "hint": "Check platform audio permissions, playback activity, selected loopback device, and local model dependencies.",
            })
        finally:
            with self._lock:
                self._active = False
            self.emit({"type": "status", "status": "stopped", "message": "System audio session ended"})


audio_session = AudioSessionManager()
