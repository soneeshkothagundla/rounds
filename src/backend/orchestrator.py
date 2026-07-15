from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from typing import Any

from .boards import get_board
from .config import settings
from .lab import synthesize_test_result
from .llm import LLMClient
from .models import (
    BoardConfig,
    CaseInput,
    EventType,
    Hypothesis,
    SessionEvent,
    SessionRecord,
    Specialist,
)


DISCLAIMER = (
    "Educational simulation only. Not medical advice. Not for clinical decision-making."
)


def case_blob(case: CaseInput) -> str:
    parts = [
        f"Title: {case.title}" if case.title else "",
        f"Chief complaint: {case.chief_complaint}" if case.chief_complaint else "",
        f"History: {case.history}" if case.history else "",
        f"Vitals: {case.vitals}" if case.vitals else "",
        f"Labs: {case.labs}" if case.labs else "",
        f"Imaging: {case.imaging}" if case.imaging else "",
        case.free_text,
    ]
    return "\n".join(p for p in parts if p).strip() or "No case details provided."


class Orchestrator:
    def __init__(self, llm: LLMClient | None = None) -> None:
        self.llm = llm or LLMClient()

    async def run(self, case: CaseInput) -> AsyncIterator[SessionEvent]:
        board = get_board(case.board)
        session = SessionRecord(
            id=str(uuid.uuid4()),
            board=board.id,
            case=case,
            panel=[],
            status="running",
        )

        yield SessionEvent(
            type=EventType.SESSION_START,
            content=f"Opening {board.name}",
            data={
                "session_id": session.id,
                "board": board.id.value,
                "board_name": board.name,
                "disclaimer": DISCLAIMER,
                "objective": board.objective,
            },
        )

        panel = await self._resolve_panel(board, case)
        session.panel = panel
        if board.triage:
            yield SessionEvent(
                type=EventType.TRIAGE,
                content="Triage selected the consulting panel.",
                data={"panel": [p.model_dump() for p in panel]},
            )
        yield SessionEvent(
            type=EventType.PANEL,
            content=", ".join(f"{p.name} ({p.specialty})" for p in panel),
            data={"panel": [p.model_dump() for p in panel]},
        )

        transcript: list[dict[str, str]] = []
        differential: list[Hypothesis] = []
        max_rounds = case.max_rounds or settings.max_rounds
        blob = case_blob(case)

        for turn in range(1, max_rounds + 1):
            for specialist in panel:
                mock = _mock_turn(board, specialist, turn, blob, differential)
                payload = await self.llm.chat_json(
                    system=_system_prompt(board, specialist),
                    user=_user_prompt(board, blob, transcript, differential, turn, max_rounds),
                    mock_payload=mock,
                )
                message = str(payload.get("message") or payload.get("statement") or "").strip()
                if not message:
                    message = mock["message"]

                yield SessionEvent(
                    type=EventType.MESSAGE,
                    turn=turn,
                    speaker_id=specialist.id,
                    speaker_name=specialist.name,
                    content=message,
                    data={"specialty": specialist.specialty, "role": specialist.role},
                )
                transcript.append({"speaker": specialist.name, "specialty": specialist.specialty, "text": message})

                for test in payload.get("tests") or []:
                    test_name = str(test)
                    yield SessionEvent(
                        type=EventType.TEST_ORDER,
                        turn=turn,
                        speaker_id=specialist.id,
                        speaker_name=specialist.name,
                        content=f"Ordered: {test_name}",
                        data={"test": test_name},
                    )
                    result = synthesize_test_result(blob, test_name)
                    yield SessionEvent(
                        type=EventType.TEST_RESULT,
                        turn=turn,
                        content=result["result"],
                        data=result,
                    )
                    transcript.append(
                        {
                            "speaker": "LAB",
                            "specialty": "Laboratory",
                            "text": f"{test_name}: {result['result']}",
                        }
                    )

                differential = _merge_hypotheses(differential, payload.get("hypotheses") or [])
                if differential:
                    yield SessionEvent(
                        type=EventType.DIFFERENTIAL,
                        turn=turn,
                        content="Differential updated",
                        data={"hypotheses": [h.model_dump() for h in differential]},
                    )

        attending = Specialist(
            id="attending",
            name="Attending Moderator",
            role="Attending",
            specialty="Moderation",
            color="#e8e6e0",
        )
        consensus_mock = _mock_consensus(board, differential, blob)
        consensus = await self.llm.chat_json(
            system=_consensus_system(board),
            user=_consensus_user(board, blob, transcript, differential),
            mock_payload=consensus_mock,
        )
        session.consensus = consensus
        yield SessionEvent(
            type=EventType.CONSENSUS,
            speaker_id=attending.id,
            speaker_name=attending.name,
            content=str(consensus.get("summary") or "Consensus reached."),
            data=consensus,
        )
        yield SessionEvent(
            type=EventType.SESSION_END,
            content="Session complete",
            data={"session_id": session.id, "disclaimer": DISCLAIMER},
        )

    async def _resolve_panel(self, board: BoardConfig, case: CaseInput) -> list[Specialist]:
        if not board.triage:
            return list(board.panel)
        mock = {
            "selected_ids": [p.id for p in board.triage_pool[:4]],
            "rationale": "Mock triage selected a balanced panel.",
        }
        payload = await self.llm.chat_json(
            system=(
                "You are a triage physician selecting a consulting panel. "
                "Return JSON: {\"selected_ids\": [..], \"rationale\": \"...\"}. "
                f"Choose 3 to 5 ids from: {[p.id for p in board.triage_pool]}."
            ),
            user=f"Case:\n{case_blob(case)}",
            mock_payload=mock,
        )
        ids = payload.get("selected_ids") or mock["selected_ids"]
        by_id = {p.id: p for p in board.triage_pool}
        panel = [by_id[i] for i in ids if i in by_id]
        if len(panel) < 3:
            panel = board.triage_pool[:4]
        return panel[:5]


def _system_prompt(board: BoardConfig, specialist: Specialist) -> str:
    return (
        f"You are {specialist.name}, {specialist.role} ({specialist.specialty}) on {board.name}. "
        f"Board objective: {board.objective}. "
        "Speak in concise clinical prose (2-4 sentences). Challenge others when warranted. "
        "Return JSON with keys: message (string), hypotheses (array of "
        "{name, probability 0-1, rationale}), tests (array of short test names, 0-2 items). "
        f"Educational simulation only. Not medical advice. Focus output on: {board.output_label}."
    )


def _user_prompt(
    board: BoardConfig,
    blob: str,
    transcript: list[dict[str, str]],
    differential: list[Hypothesis],
    turn: int,
    max_rounds: int,
) -> str:
    recent = transcript[-8:]
    diff = [h.model_dump() for h in differential]
    return (
        f"Board: {board.name}\nTurn: {turn}/{max_rounds}\n\nCASE:\n{blob}\n\n"
        f"CURRENT DIFFERENTIAL:\n{diff}\n\nRECENT TRANSCRIPT:\n{recent}\n\n"
        "Respond with your next contribution as JSON."
    )


def _consensus_system(board: BoardConfig) -> str:
    return (
        f"You are the attending moderator for {board.name}. Force convergence. "
        f"Return JSON with: summary (string), recommendations (array of strings), "
        f"hypotheses (array of {{name, probability, rationale}}), dissent (array of strings), "
        f"output_label ({board.output_label!r}). Educational only — not medical advice."
    )


def _consensus_user(
    board: BoardConfig,
    blob: str,
    transcript: list[dict[str, str]],
    differential: list[Hypothesis],
) -> str:
    return (
        f"CASE:\n{blob}\n\nDIFFERENTIAL:\n{[h.model_dump() for h in differential]}\n\n"
        f"TRANSCRIPT:\n{transcript[-20:]}\n\nProduce final consensus JSON for {board.output_label}."
    )


def _merge_hypotheses(existing: list[Hypothesis], incoming: Any) -> list[Hypothesis]:
    by_name: dict[str, Hypothesis] = {h.name.lower(): h for h in existing}
    if not isinstance(incoming, list):
        return existing
    for item in incoming:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        try:
            prob = float(item.get("probability", 0.2))
        except (TypeError, ValueError):
            prob = 0.2
        prob = max(0.0, min(1.0, prob))
        rationale = str(item.get("rationale") or "")
        key = name.lower()
        if key in by_name:
            prev = by_name[key]
            by_name[key] = Hypothesis(
                name=prev.name,
                probability=round((prev.probability + prob) / 2, 3),
                rationale=rationale or prev.rationale,
            )
        else:
            by_name[key] = Hypothesis(name=name, probability=prob, rationale=rationale)
    merged = sorted(by_name.values(), key=lambda h: h.probability, reverse=True)
    return merged[:8]


def _mock_turn(
    board: BoardConfig,
    specialist: Specialist,
    turn: int,
    blob: str,
    differential: list[Hypothesis],
) -> dict[str, Any]:
    seeds = {
        "tumor": [
            ("Non-small cell lung cancer", 0.55),
            ("Small cell lung cancer", 0.2),
            ("Metastasis from extrathoracic primary", 0.15),
        ],
        "heart": [
            ("Severe multivessel CAD", 0.6),
            ("Left main disease", 0.25),
            ("Nonischemic cardiomyopathy", 0.1),
        ],
        "stroke": [
            ("Acute ischemic stroke LVO", 0.7),
            ("Seizure with Todd's paresis", 0.15),
            ("Intracerebral hemorrhage", 0.1),
        ],
        "mm": [
            ("Delayed sepsis recognition", 0.55),
            ("Communication failure at handoff", 0.3),
            ("Inadequate early antibiotics", 0.25),
        ],
        "ethics": [
            ("Unclear goals of care", 0.5),
            ("Surrogate conflict", 0.3),
            ("Decisional incapacity", 0.25),
        ],
        "transplant": [
            ("Appropriate transplant candidate with caveats", 0.45),
            ("Defer for psychosocial optimization", 0.3),
            ("Relative contraindication — active infection risk", 0.2),
        ],
        "rounds": [
            ("Community-acquired pneumonia", 0.4),
            ("Pulmonary embolism", 0.25),
            ("Occult malignancy", 0.15),
        ],
    }
    key = board.id.value
    hyps = seeds.get(key, seeds["rounds"])
    lead = hyps[(turn + hash(specialist.id)) % len(hyps)]
    tests_by_board = {
        "tumor": ["CT chest", "Biopsy"],
        "heart": ["EKG", "Troponin", "Cath"],
        "stroke": ["CTA", "MRI"],
        "mm": ["CBC", "Lactate", "Cultures"],
        "ethics": [],
        "transplant": ["MRI", "BMP"],
        "rounds": ["CBC", "BMP", "CT"],
    }
    tests = []
    if turn == 1 and tests_by_board.get(key):
        # Alternate who orders what
        pool = tests_by_board[key]
        tests = [pool[hash(specialist.id) % len(pool)]]

    message = (
        f"From a {specialist.specialty} perspective on turn {turn}: "
        f"I am most concerned about {lead[0]}. "
        f"{'Prior discussion is noted; ' if differential else ''}"
        f"we should pressure-test competing explanations against the case findings."
    )
    return {
        "message": message,
        "hypotheses": [
            {"name": n, "probability": p + (0.05 if n == lead[0] else 0), "rationale": f"{specialist.specialty} view"}
            for n, p in hyps
        ],
        "tests": tests,
    }


def _mock_consensus(board: BoardConfig, differential: list[Hypothesis], blob: str) -> dict[str, Any]:
    if differential:
        hyps = [h.model_dump() for h in differential]
    else:
        hyps = [{"name": "Working diagnosis pending", "probability": 0.4, "rationale": "Limited data"}]
    return {
        "summary": (
            f"{board.name} consensus: leading consideration is {hyps[0]['name']}. "
            f"Output focus: {board.output_label}. {DISCLAIMER}"
        ),
        "recommendations": [
            "Document the multidisciplinary discussion",
            "Complete high-yield pending workup",
            "Reconvene if new data changes the lead diagnosis",
        ],
        "hypotheses": hyps,
        "dissent": ["Minority view: keep broader differential open until definitive testing returns"],
        "output_label": board.output_label,
        "case_fingerprint": blob[:80],
    }