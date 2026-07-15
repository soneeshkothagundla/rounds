from __future__ import annotations

import pytest

from backend.boards import get_board, list_boards
from backend.lab import synthesize_test_result
from backend.llm import LLMClient
from backend.models import BoardId, CaseInput
from backend.orchestrator import Orchestrator, case_blob


def test_seven_boards_registered():
    boards = list_boards()
    ids = {b.id for b in boards}
    assert BoardId.TRANSPLANT in ids
    assert BoardId.TUMOR in ids
    assert len(boards) == 7


def test_tumor_board_has_fixed_panel():
    board = get_board(BoardId.TUMOR)
    assert board.triage is False
    assert len(board.panel) == 5


@pytest.mark.asyncio
async def test_orchestrator_mock_session_emits_consensus():
    case = CaseInput(
        board=BoardId.TUMOR,
        title="Test mass",
        chief_complaint="Cough",
        free_text="Demo case",
        max_rounds=1,
    )
    orch = Orchestrator(LLMClient(use_mock=True))
    types = []
    async for event in orch.run(case):
        types.append(event.type.value)
    assert "session_start" in types
    assert "panel" in types
    assert "message" in types
    assert "consensus" in types
    assert "session_end" in types


@pytest.mark.asyncio
async def test_rounds_triage_selects_panel():
    case = CaseInput(board=BoardId.ROUNDS, free_text="Fever and cough", max_rounds=1)
    orch = Orchestrator(LLMClient(use_mock=True))
    saw_triage = False
    async for event in orch.run(case):
        if event.type.value == "triage":
            saw_triage = True
            assert len(event.data.get("panel", [])) >= 3
    assert saw_triage


def test_lab_is_deterministic():
    a = synthesize_test_result("case-a", "CBC")
    b = synthesize_test_result("case-a", "CBC")
    assert a["result"] == b["result"]


def test_case_blob():
    case = CaseInput(chief_complaint="pain", history="fall")
    text = case_blob(case)
    assert "pain" in text
    assert "fall" in text