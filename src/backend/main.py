from __future__ import annotations

import asyncio
import json
import uuid
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from .boards import get_board, list_boards
from .config import EXAMPLES_DIR, FRONTEND_DIST, SESSIONS_DIR, settings
from .llm import LLMClient
from .models import (
    BoardSummary,
    CaseInput,
    SessionEvent,
    StartSessionRequest,
    StartSessionResponse,
)
from .orchestrator import Orchestrator

app = FastAPI(
    title="Rounds",
    description="The open source AI hospital — educational simulation only, not medical advice.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory event buffers for live SSE consumers
_BUFFERS: dict[str, list[dict[str, Any]]] = {}
_DONE: dict[str, bool] = {}


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "rounds",
        "mock": settings.use_mock,
        "model": settings.llm_model,
        "disclaimer": "Educational simulation only. Not medical advice.",
    }


@app.get("/api/boards", response_model=list[BoardSummary])
async def boards() -> list[BoardSummary]:
    return [
        BoardSummary(
            id=b.id,
            name=b.name,
            tagline=b.tagline,
            description=b.description,
            output_label=b.output_label,
            panel_size=len(b.panel) if not b.triage else 5,
            triage=b.triage,
            sample_case_id=b.sample_case_id,
        )
        for b in list_boards()
    ]


@app.get("/api/boards/{board_id}")
async def board_detail(board_id: str) -> dict[str, Any]:
    try:
        b = get_board(board_id)
    except KeyError as exc:
        raise HTTPException(404, str(exc)) from exc
    return b.model_dump()


@app.get("/api/cases")
async def cases() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for path in sorted(EXAMPLES_DIR.glob("*.json")):
        if path.name.startswith("session-"):
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        out.append({"id": path.stem, **{k: data.get(k) for k in ("board", "title", "chief_complaint")}})
    return out


@app.get("/api/cases/{case_id}")
async def case_detail(case_id: str) -> dict[str, Any]:
    path = EXAMPLES_DIR / f"{case_id}.json"
    if not path.exists():
        raise HTTPException(404, "Case not found")
    return json.loads(path.read_text(encoding="utf-8"))


@app.get("/api/replays")
async def replays() -> list[dict[str, Any]]:
    out = []
    for path in sorted(EXAMPLES_DIR.glob("session-*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        out.append(
            {
                "id": path.stem,
                "board": data.get("board"),
                "title": data.get("title") or path.stem,
                "event_count": len(data.get("events") or []),
            }
        )
    return out


@app.get("/api/replays/{replay_id}")
async def replay_detail(replay_id: str) -> dict[str, Any]:
    path = EXAMPLES_DIR / f"{replay_id}.json"
    if not path.exists():
        # also allow without session- prefix
        path = EXAMPLES_DIR / f"session-{replay_id}.json"
    if not path.exists():
        raise HTTPException(404, "Replay not found")
    return json.loads(path.read_text(encoding="utf-8"))


@app.post("/api/sessions", response_model=StartSessionResponse)
async def start_session(req: StartSessionRequest) -> StartSessionResponse:
    use_mock = settings.use_mock if req.use_mock is None else req.use_mock
    session_id = str(uuid.uuid4())
    _BUFFERS[session_id] = []
    _DONE[session_id] = False
    board = get_board(req.case.board)
    panel = board.panel if not board.triage else board.triage_pool[:4]

    asyncio.create_task(_run_session(session_id, req.case, use_mock))

    return StartSessionResponse(session_id=session_id, board=board.id, panel=panel)


async def _run_session(session_id: str, case: CaseInput, use_mock: bool) -> None:
    orch = Orchestrator(LLMClient(use_mock=use_mock))
    events: list[dict[str, Any]] = []
    try:
        async for event in orch.run(case):
            payload = event.model_dump()
            # stamp session id on start
            if event.type.value == "session_start":
                payload["data"] = {**payload.get("data", {}), "session_id": session_id}
            events.append(payload)
            _BUFFERS[session_id].append(payload)
            await asyncio.sleep(0.05)
        record = {
            "id": session_id,
            "board": case.board.value,
            "case": case.model_dump(),
            "events": events,
        }
        (SESSIONS_DIR / f"{session_id}.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    except Exception as exc:  # noqa: BLE001
        from .models import EventType

        err = SessionEvent(type=EventType.ERROR, content=str(exc)).model_dump()
        _BUFFERS[session_id].append(err)
    finally:
        _DONE[session_id] = True


@app.get("/api/sessions/{session_id}/stream")
async def stream_session(session_id: str) -> StreamingResponse:
    if session_id not in _BUFFERS:
        raise HTTPException(404, "Session not found")

    async def event_gen():
        idx = 0
        while True:
            buf = _BUFFERS.get(session_id, [])
            while idx < len(buf):
                yield f"data: {json.dumps(buf[idx])}\n\n"
                idx += 1
            if _DONE.get(session_id) and idx >= len(buf):
                yield "data: {\"type\": \"done\"}\n\n"
                break
            await asyncio.sleep(0.1)

    return StreamingResponse(event_gen(), media_type="text/event-stream")


@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str) -> dict[str, Any]:
    path = SESSIONS_DIR / f"{session_id}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    if session_id in _BUFFERS:
        return {"id": session_id, "events": _BUFFERS[session_id], "done": _DONE.get(session_id, False)}
    raise HTTPException(404, "Session not found")


def _mount_frontend() -> None:
    if FRONTEND_DIST.exists():
        assets = FRONTEND_DIST / "assets"
        if assets.exists():
            app.mount("/assets", StaticFiles(directory=assets), name="assets")

        @app.get("/")
        async def index() -> FileResponse:
            return FileResponse(FRONTEND_DIST / "index.html")

        @app.get("/{full_path:path}")
        async def spa(full_path: str) -> FileResponse:
            candidate = FRONTEND_DIST / full_path
            if candidate.exists() and candidate.is_file():
                return FileResponse(candidate)
            return FileResponse(FRONTEND_DIST / "index.html")


_mount_frontend()


def main() -> None:
    import uvicorn

    uvicorn.run(
        "backend.main:app",
        host=settings.host,
        port=settings.port,
        reload=False,
    )


if __name__ == "__main__":
    main()