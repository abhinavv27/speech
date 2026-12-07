from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.app.services.audio_session import audio_session
from backend.app.services.ai import AgeBand, DostLanguage, DostMode, answer_chat, configured_model, is_configured, simplify_document
from backend.app.services.documents import parse_document


@asynccontextmanager
async def lifespan(_app: FastAPI):
    audio_session.bind_loop(asyncio.get_running_loop())
    yield
    audio_session.stop()


app = FastAPI(
    title="Aster Local Speech Service",
    version="0.2.0",
    description="Cross-platform loopback capture and local speech recognition where supported by the host audio backend.",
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
    language: Literal["auto", "en", "hi", "bn", "ta", "te", "mr"] = "auto"
    device_id: str | None = Field(default=None, max_length=512)
    model: Literal["base", "small", "medium"] = "small"


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2500)


class DostRequest(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)
    mode: DostMode = "teacher"
    age_band: AgeBand = "adult"
    language: DostLanguage = "en"


class SimplifyRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    age_band: AgeBand = "adult"
    language: DostLanguage = "en"


class PhraseSpeakRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


@app.get("/api/health")
def health() -> dict[str, str | bool]:
    return {"service": "aster-local-speech", "ready": True, "session_active": audio_session.active}


@app.get("/api/features")
def features() -> dict[str, object]:
    return {"dost_configured": is_configured(), "gemini_model": configured_model()}


@app.post("/api/dost/chat")
def dost_chat(request: DostRequest) -> dict[str, str]:
    try:
        answer = answer_chat(
            message=request.message,
            history=[turn.model_dump() for turn in request.history],
            mode=request.mode,
            age_band=request.age_band,
            language=request.language,
        )
    except HTTPException:
        raise
    return {"answer": answer}


@app.post("/api/dost/simplify")
def dost_simplify(request: SimplifyRequest) -> dict[str, str]:
    return {"text": simplify_document(text=request.text, age_band=request.age_band, language=request.language)}


@app.post("/api/documents/parse")
async def document_parse(file: UploadFile = File(...)) -> dict[str, object]:
    filename = file.filename or "document"
    if not filename.lower().endswith((".pdf", ".pptx")):
        raise HTTPException(status_code=415, detail="Choose a PDF or PPTX file.")
    contents = await file.read(25 * 1024 * 1024 + 1)
    if len(contents) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Files must be 25 MB or smaller.")
    try:
        blocks, warnings = parse_document(filename, contents)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(status_code=422, detail="This document could not be read. Check that it is a valid PDF or PPTX.") from error
    return {"filename": filename, "blocks": blocks, "warnings": warnings}


@app.post("/api/speech/phrase")
def speech_phrase(request: PhraseSpeakRequest) -> dict[str, str]:
    # Native Windows speech is kept local and returns plain text for the client
    # to speak through an explicitly selected virtual audio cable.
    return {"text": request.text.strip()}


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
        raise HTTPException(status_code=503, detail=f"Could not enumerate loopback audio devices on this system: {error}") from error


@app.post("/api/session/start", status_code=202)
def start_session(request: StartSessionRequest) -> dict[str, str]:
    try:
        audio_session.start(request.language, request.device_id, request.model)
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

