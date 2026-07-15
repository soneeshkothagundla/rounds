from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class BoardId(str, Enum):
    ROUNDS = "rounds"
    TUMOR = "tumor"
    HEART = "heart"
    STROKE = "stroke"
    MM = "mm"
    ETHICS = "ethics"
    TRANSPLANT = "transplant"


class CaseInput(BaseModel):
    board: BoardId = BoardId.ROUNDS
    title: str = ""
    chief_complaint: str = ""
    history: str = ""
    vitals: str = ""
    labs: str = ""
    imaging: str = ""
    free_text: str = ""
    max_rounds: int | None = None


class Specialist(BaseModel):
    id: str
    name: str
    role: str
    specialty: str
    color: str = "#8b9bb4"


class BoardConfig(BaseModel):
    id: BoardId
    name: str
    tagline: str
    description: str
    output_label: str
    panel: list[Specialist]
    triage: bool = False
    triage_pool: list[Specialist] = Field(default_factory=list)
    objective: str
    sample_case_id: str | None = None


class Hypothesis(BaseModel):
    name: str
    probability: float
    rationale: str = ""


class EventType(str, Enum):
    SESSION_START = "session_start"
    PANEL = "panel"
    TRIAGE = "triage"
    MESSAGE = "message"
    TEST_ORDER = "test_order"
    TEST_RESULT = "test_result"
    DIFFERENTIAL = "differential"
    CONSENSUS = "consensus"
    SESSION_END = "session_end"
    ERROR = "error"


class SessionEvent(BaseModel):
    type: EventType
    turn: int = 0
    speaker_id: str | None = None
    speaker_name: str | None = None
    content: str = ""
    data: dict[str, Any] = Field(default_factory=dict)


class SessionRecord(BaseModel):
    id: str
    board: BoardId
    case: CaseInput
    panel: list[Specialist]
    events: list[SessionEvent] = Field(default_factory=list)
    consensus: dict[str, Any] | None = None
    status: str = "pending"


class StartSessionRequest(BaseModel):
    case: CaseInput
    use_mock: bool | None = None


class StartSessionResponse(BaseModel):
    session_id: str
    board: BoardId
    panel: list[Specialist]


class BoardSummary(BaseModel):
    id: BoardId
    name: str
    tagline: str
    description: str
    output_label: str
    panel_size: int
    triage: bool
    sample_case_id: str | None = None