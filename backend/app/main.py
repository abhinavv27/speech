from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.app.services.audio_session import audio_session


@asynccontextmanager
async def lifespan(_app: FastAPI):
    audio_session.bind_loop(asyncio.get_running_loop())
    yield
    audio_session.stop()


app = FastAPI(
    title="Aster Local Speech Service",
    version="0.2.0",
    description="Loopback capture and local speech recognition for the Aster desktop prototype.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class StartSessionRequest(BaseModel):
    language: Literal["auto", "en", "hi"] = "auto"
    device_id: str | None = Field(default=None, max_length=512)


@app.get("/api/health")
def health() -> dict[str, str | bool]:
    return {"service": "aster-local-speech", "ready": True, "session_active": audio_session.active}


@app.get("/api/audio/devices")
def audio_devices() -> dict[str, object]:
    try:
        import soundcard as sc

        default = sc.default_speaker()
        speakers = [
            {"id": str(speaker.id), "name": speaker.name, "is_default": speaker.id == default.id}
            for speaker in sc.all_speakers()
        ]
        return {"default_device_id": str(default.id), "devices": speakers}
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Could not enumerate Windows playback devices: {error}") from error


@app.post("/api/session/start", status_code=202)
def start_session(request: StartSessionRequest) -> dict[str, str]:
    try:
        audio_session.start(request.language, request.device_id)
    except RuntimeError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return {"status": "starting", "message": "Local system-audio capture is starting."}


@app.post("/api/session/stop")
def stop_session() -> dict[str, str]:
    audio_session.stop()
    return {"status": "stopping", "message": "Local system-audio capture is stopping."}


@app.websocket("/ws/session")
async def session_events(websocket: WebSocket) -> None:
    origin = websocket.headers.get("origin")
    allowed_origins = {"http://127.0.0.1:5173", "http://localhost:5173"}
    if origin is not None and origin not in allowed_origins:
        await websocket.close(code=1008, reason="Origin is not allowed")
        return
    await audio_session.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        audio_session.disconnect(websocket)

