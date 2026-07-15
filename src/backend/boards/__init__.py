from __future__ import annotations

from ..models import BoardConfig, BoardId, Specialist


def _s(sid: str, name: str, role: str, specialty: str, color: str) -> Specialist:
    return Specialist(id=sid, name=name, role=role, specialty=specialty, color=color)


GENERAL_POOL = [
    _s("im", "Dr. Avery Chen", "Attending", "Internal Medicine", "#6b8cae"),
    _s("cards", "Dr. Jordan Hale", "Cardiologist", "Cardiology", "#c45c5c"),
    _s("neuro", "Dr. Sam Okonkwo", "Neurologist", "Neurology", "#7a6bb0"),
    _s("id", "Dr. Priya Nair", "Infectious Disease", "Infectious Disease", "#3d9a7a"),
    _s("pulm", "Dr. Alex Rivera", "Pulmonologist", "Pulmonology", "#4a90a4"),
    _s("endo", "Dr. Morgan Lee", "Endocrinologist", "Endocrinology", "#b08a3e"),
    _s("gi", "Dr. Casey Brooks", "Gastroenterologist", "Gastroenterology", "#8a6a4a"),
    _s("heme", "Dr. Riley Park", "Hematologist-Oncologist", "Hematology-Oncology", "#9a4a6a"),
    _s("psych", "Dr. Quinn Torres", "Psychiatrist", "Psychiatry", "#5a7a8a"),
    _s("em", "Dr. Jamie Fox", "Emergency Physician", "Emergency Medicine", "#c46b3a"),
]

BOARDS: dict[BoardId, BoardConfig] = {
    BoardId.ROUNDS: BoardConfig(
        id=BoardId.ROUNDS,
        name="Rounds",
        tagline="General diagnostic rounds",
        description="Triage selects 3–5 specialists. They debate the differential, order tests, and converge on a ranked diagnosis.",
        output_label="Ranked differential diagnosis",
        panel=[],
        triage=True,
        triage_pool=GENERAL_POOL,
        objective=(
            "Produce a ranked differential diagnosis with recommended workup. "
            "Challenge weak hypotheses. Order only high-yield tests."
        ),
        sample_case_id="fever-unknown",
    ),
    BoardId.TUMOR: BoardConfig(
        id=BoardId.TUMOR,
        name="Open Tumor Board",
        tagline="The first open tumor board",
        description="Multidisciplinary oncology panel debates staging and ranked treatment options.",
        output_label="Staging + ranked treatment plan",
        panel=[
            _s("medonc", "Dr. Nora Voss", "Medical Oncologist", "Medical Oncology", "#9a4a6a"),
            _s("radonc", "Dr. Eliot Crane", "Radiation Oncologist", "Radiation Oncology", "#7a6bb0"),
            _s("surgonc", "Dr. Mira Santos", "Surgical Oncologist", "Surgical Oncology", "#c45c5c"),
            _s("rad", "Dr. Ben Cho", "Radiologist", "Radiology", "#4a90a4"),
            _s("path", "Dr. Lena Ortiz", "Pathologist", "Pathology", "#8a6a4a"),
        ],
        objective=(
            "Confirm working diagnosis and stage. Debate surgery vs systemic therapy vs radiation. "
            "Produce staging summary and ranked treatment options with dissent."
        ),
        sample_case_id="lung-mass",
    ),
    BoardId.HEART: BoardConfig(
        id=BoardId.HEART,
        name="Open Heart Team",
        tagline="Guideline-style revascularization debate",
        description="Interventional cardiology, CT surgery, and imaging debate PCI vs CABG vs medical therapy.",
        output_label="Revascularization / valve plan",
        panel=[
            _s("ic", "Dr. Ava Kim", "Interventional Cardiologist", "Interventional Cardiology", "#c45c5c"),
            _s("cts", "Dr. Marcus Reed", "Cardiothoracic Surgeon", "Cardiothoracic Surgery", "#6b8cae"),
            _s("cimg", "Dr. Sofia Berg", "Cardiac Imager", "Cardiac Imaging", "#4a90a4"),
            _s("hf", "Dr. Theo Grant", "Heart Failure", "Advanced Heart Failure", "#7a6bb0"),
            _s("anes", "Dr. Nina Patel", "Cardiac Anesthesiologist", "Cardiac Anesthesia", "#3d9a7a"),
        ],
        objective=(
            "Weigh PCI vs CABG vs medical therapy (or valve options if relevant). "
            "Cite anatomy, surgical risk, and patient factors. Rank the plan with dissent."
        ),
        sample_case_id="triple-vessel",
    ),
    BoardId.STROKE: BoardConfig(
        id=BoardId.STROKE,
        name="Open Stroke Board",
        tagline="Clocked neurovascular decision theater",
        description="Stroke neurology, neuroradiology, and neurosurgery debate tPA / thrombectomy against the clock.",
        output_label="tPA / thrombectomy decision path",
        panel=[
            _s("strokeneu", "Dr. Hannah Cole", "Stroke Neurologist", "Stroke Neurology", "#7a6bb0"),
            _s("neurorad", "Dr. Omar Farid", "Neuroradiologist", "Neuroradiology", "#4a90a4"),
            _s("nsurg", "Dr. Grace Liu", "Neurosurgeon", "Neurosurgery", "#c45c5c"),
            _s("emstroke", "Dr. Pete Alvarez", "Emergency Physician", "Emergency Medicine", "#c46b3a"),
            _s("icu", "Dr. Kim Nguyen", "Neurocritical Care", "ICU", "#3d9a7a"),
        ],
        objective=(
            "Treat this as time-critical. Debate thrombolysis and/or thrombectomy eligibility, "
            "imaging findings, and contraindications. Produce a clocked decision path."
        ),
        sample_case_id="acute-stroke",
    ),
    BoardId.MM: BoardConfig(
        id=BoardId.MM,
        name="Open M&M",
        tagline="Morbidity & mortality conference",
        description="Retrospective root-cause analysis after an adverse outcome — systems, not blame.",
        output_label="Root-cause analysis + systems recommendations",
        panel=[
            _s("chair", "Dr. Ellen Marsh", "M&M Chair", "Quality & Safety", "#6b8cae"),
            _s("primary", "Dr. Chris Yoon", "Primary Service", "Internal Medicine", "#8a6a4a"),
            _s("pathmm", "Dr. Ruth Adler", "Pathologist", "Pathology", "#9a4a6a"),
            _s("nursing", "RN Dana Wells", "Charge Nurse", "Nursing", "#3d9a7a"),
            _s("risk", "Jordan Blake", "Risk / Safety Officer", "Patient Safety", "#b08a3e"),
        ],
        objective=(
            "Conduct a blameless M&M. Identify what happened, preventable factors, cognitive "
            "and systems failures, and concrete recommendations. No personal attacks."
        ),
        sample_case_id="missed-sepsis",
    ),
    BoardId.ETHICS: BoardConfig(
        id=BoardId.ETHICS,
        name="Open Ethics Consult",
        tagline="Goals of care without pretending certainty",
        description="Ethics, palliative care, and the primary team frame values, options, and next conversations.",
        output_label="Values framing + recommended next conversation",
        panel=[
            _s("ethics", "Dr. Amira Sol", "Ethics Chair", "Clinical Ethics", "#7a6bb0"),
            _s("pall", "Dr. Victor Lang", "Palliative Care", "Palliative Medicine", "#6b8cae"),
            _s("primeth", "Dr. Tess Moreno", "Primary Attending", "Internal Medicine", "#8a6a4a"),
            _s("sw", "Maya Cruz, LCSW", "Social Work", "Social Work", "#3d9a7a"),
            _s("chap", "Rev. Paul Okeke", "Chaplain", "Spiritual Care", "#b08a3e"),
        ],
        objective=(
            "Clarify the ethical question. Surface patient values and surrogate perspectives. "
            "Map options without forcing a medical diagnosis. Recommend the next conversation."
        ),
        sample_case_id="goals-of-care",
    ),
    BoardId.TRANSPLANT: BoardConfig(
        id=BoardId.TRANSPLANT,
        name="Open Transplant Board",
        tagline="Listing, contraindications, allocation framing",
        description="Transplant surgery, medicine, immunology, and psychosocial review debate listing readiness.",
        output_label="Listing recommendation + contraindications",
        panel=[
            _s("txsurg", "Dr. Helen Park", "Transplant Surgeon", "Transplant Surgery", "#c45c5c"),
            _s("txmed", "Dr. Luis Ortega", "Transplant Medicine", "Transplant Hepatology", "#6b8cae"),
            _s("immuno", "Dr. Yuki Sato", "Transplant Immunologist", "Immunology", "#7a6bb0"),
            _s("cards_tx", "Dr. Irene Cho", "Cardiology Liaison", "Cardiology", "#4a90a4"),
            _s("sw_tx", "Asha Rahman, LCSW", "Psychosocial", "Social Work", "#3d9a7a"),
            _s("ethics_tx", "Dr. Neil Abram", "Ethics", "Clinical Ethics", "#b08a3e"),
        ],
        objective=(
            "Evaluate transplant candidacy. Debate absolute vs relative contraindications, "
            "psychosocial readiness, and listing priority framing. Recommend list / defer / decline."
        ),
        sample_case_id="liver-listing",
    ),
}


def list_boards() -> list[BoardConfig]:
    return list(BOARDS.values())


def get_board(board_id: BoardId | str) -> BoardConfig:
    key = BoardId(board_id) if not isinstance(board_id, BoardId) else board_id
    if key not in BOARDS:
        raise KeyError(f"Unknown board: {board_id}")
    return BOARDS[key]