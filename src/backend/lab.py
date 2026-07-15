from __future__ import annotations

import hashlib
import random
from typing import Any


# Deterministic synthetic results so debates stay consistent for a given case + test.
_RESULT_BANK: dict[str, list[str]] = {
    "cbc": [
        "WBC 14.2, Hb 11.8, Plt 220 — mild leukocytosis",
        "WBC 6.1, Hb 13.4, Plt 198 — within normal limits",
        "WBC 18.6, Hb 9.9, Plt 95 — leukocytosis with anemia and thrombocytopenia",
    ],
    "bmp": [
        "Na 138, K 4.1, Cr 1.0, Glu 112 — unremarkable",
        "Na 132, K 5.4, Cr 2.1, Glu 168 — AKI with mild hyperkalemia",
        "Na 141, K 3.3, Cr 0.8, Glu 98 — mild hypokalemia",
    ],
    "lactate": [
        "Lactate 1.4 — normal",
        "Lactate 3.8 — elevated, concerning for hypoperfusion",
        "Lactate 6.2 — markedly elevated",
    ],
    "troponin": [
        "hs-Troponin 8 ng/L — below rule-out threshold",
        "hs-Troponin 86 ng/L — elevated",
        "hs-Troponin 420 ng/L — significantly elevated",
    ],
    "ekg": [
        "NSR, no ST elevation, nonspecific T-wave changes",
        "Sinus tach, anterior ST depressions",
        "Atrial fibrillation with RVR, no acute STEMI pattern",
    ],
    "ct": [
        "No acute intracranial hemorrhage; early ischemic changes in left MCA territory",
        "Right upper lobe mass 3.2 cm with mediastinal lymphadenopathy",
        "No PE; bilateral ground-glass opacities",
    ],
    "cta": [
        "CTA head/neck: left M1 occlusion, ASPECTS 8, good collaterals",
        "CTA: no large vessel occlusion",
        "CTA chest: severe three-vessel CAD pattern suggested on calcium scoring correlate",
    ],
    "mri": [
        "DWI restriction left MCA — acute infarct; no bleed",
        "Liver MRI: cirrhotic morphology, 2.1 cm LI-RADS 5 lesion",
        "Brain MRI: no acute infarct; chronic small vessel disease",
    ],
    "biopsy": [
        "Core biopsy: adenocarcinoma, TTF-1+, consistent with lung primary",
        "Biopsy: poorly differentiated carcinoma pending IHC",
        "Biopsy: benign inflammatory tissue — nondiagnostic",
    ],
    "echo": [
        "LVEF 55%, no significant valvular disease",
        "LVEF 35%, moderate MR, RVSP 48",
        "Severe AS, AVA 0.7 cm², mean gradient 48 mmHg, LVEF 60%",
    ],
    "cath": [
        "3VD: proximal LAD 90%, mid LCx 80%, RCA 70%; Syntax intermediate",
        "Culprit proximal LAD 95% — suitable for PCI",
        "Nonobstructive CAD",
    ],
    "cultures": [
        "Blood cultures pending at 24h",
        "Blood cultures: Gram-negative rods — prelim E. coli",
        "Cultures NGTD at 48h",
    ],
    "default": [
        "Result pending — clinically compatible with working hypothesis",
        "Borderline abnormal — does not strongly rule in or out",
        "Markedly abnormal — supports the leading concern",
    ],
}


def synthesize_test_result(case_text: str, test_name: str) -> dict[str, Any]:
    key = _normalize_test(test_name)
    options = _RESULT_BANK.get(key, _RESULT_BANK["default"])
    seed = int(hashlib.sha256(f"{case_text}|{test_name}".encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)
    result = rng.choice(options)
    return {"test": test_name, "result": result, "key": key}


def _normalize_test(name: str) -> str:
    n = name.lower()
    for key in _RESULT_BANK:
        if key != "default" and key in n:
            return key
    if "complete blood" in n or "blood count" in n:
        return "cbc"
    if "metabolic" in n or "chemistry" in n:
        return "bmp"
    if "electrocardi" in n or "ecg" in n:
        return "ekg"
    if "angiogram" in n or "catheter" in n:
        return "cath"
    if "echocardi" in n:
        return "echo"
    if "culture" in n:
        return "cultures"
    if "biopsy" in n or "pathology" in n:
        return "biopsy"
    if "cta" in n:
        return "cta"
    if "ct " in n or n.startswith("ct"):
        return "ct"
    if "mri" in n:
        return "mri"
    return "default"