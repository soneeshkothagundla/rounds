# LinkedIn publicity kit — Rounds

## Existing OpenMed posts (compiled)

Use these as the landscape / conversation context when posting. Summaries from public LinkedIn / HF content around OpenMed (Maziyar Panahi).

| Date (approx) | Topic | URL | One-line |
|---------------|-------|-----|----------|
| 2026-07-13 | 750+ ONNX on-device medical models | https://www.linkedin.com/posts/maziyarpanahi_today-openmed-releases-750-medical-ai-activity-7482343484012699649-bOn7 | OpenMed ships ONNX exports so clinical NER/PII models run on CPU, Android, and browser — data never leaves the device. |
| 2026-06-23 | 650+ MLX models on iPhone | https://www.linkedin.com/posts/maziyarpanahi_650-clinical-ai-models-now-run-on-your-iphone-activity-7475097768534130688-_IW7 | Largest open on-device medical MLX collection; privacy/residency framed as the point, not just speed. |
| 2026-06-22 | 7.6M downloads + community | https://www.linkedin.com/posts/maziyarpanahi_7600000-downloads-100000-more-every-activity-7474732995808169984-Uy5D | Milestone post: downloads, GitHub trending, invite to contribute. |
| 2026-01 | Six months / year-in-review (HF blog) | https://huggingface.co/blog/MaziyarPanahi/openmed-year-in-review-2025 | Launch history, model counts, roadmap for medical LLMs. |
| — | OpenMed site | https://openmed.life/ | Local-first clinical NER + PHI de-id product page. |
| — | OpenMed GitHub | https://github.com/maziyarpanahi/openmed | Toolkit repo. |
| — | Creator profile | https://www.linkedin.com/in/maziyarpanahi/ | Maziyar Panahi. |
| — | Company page | https://www.linkedin.com/company/openmed-ai | OpenMed AI. |

Related EMR baseline (different category — records, not reasoning):

| Project | URL | Note |
|---------|-----|------|
| Open Hospital (Informatici Senza Frontiere) | https://www.open-hospital.org/ | GPLv3 EMR/HIS for developing-country facilities; patient/visit/pharmacy management. |

---

## Draft 1 — Launch post

I built an AI hospital.

It's called **Rounds** — open source, Apache-2.0, runs on your machine.

You bring a case. A board of AI physicians convenes. They debate the differential out loud, order virtual tests, fight over the plan, and leave a ranked consensus you can replay step by step.

Not another chatbot with a medical system prompt.
Not another EMR that only stores charts.

Seven boards under one roof:
• Open Tumor Board
• Open Heart Team
• Open Stroke Board
• Open M&M
• Open Ethics Consult
• Open Transplant Board
• Rounds (general diagnostic)

Educational simulation only — not medical advice.

Repo: https://github.com/soneeshkothagundla/rounds

If you work in health AI, clinical education, or open source: clone it, run the Tumor Board demo with zero API key, tell me what breaks.

#HealthAI #OpenSource #MultiAgent #AIinHealthcare

---

## Draft 2 — Boards / Tumor Board showcase

Open-source hospital software can file a patient.
It cannot convene a tumor board.

**Rounds** ships the first open specialty boards I could find in this shape:

[*] Open Tumor Board — staging + treatment consensus
[*] Open Heart Team — PCI vs CABG vs medical therapy
[*] Open Stroke Board — clocked tPA / thrombectomy debate
[*] Open M&M — blameless root cause
[*] Open Ethics Consult — goals of care without fake certainty
[*] Open Transplant Board — list / defer / decline with contraindications

Same engine. Different panels. Live streaming debate theater. Replayable JSON sessions. Any OpenAI-compatible LLM (Ollama works).

This is for education and demos — not clinical use.

https://github.com/soneeshkothagundla/rounds

#TumorBoard #HeartTeam #ClinicalAI #OpenSource

---

## Draft 3 — Positioning vs EMR / Open Hospital

Hot take:

Most “open hospital” software is a filing cabinet.
Patient demographics. Visits. Pharmacy stock. Vaccination logs.

Useful. Necessary. Still a filing cabinet.

**Rounds** is a different category: the first open-source system where AI physicians *reason about a case* in public — arguing, ordering tests, preserving dissent, producing a ranked plan.

Built like 2026 (streaming web UI, local LLMs, Apache-2.0), not 2005 desktop Java.

If your clinic can store records but can’t staff a multidisciplinary board, that’s exactly the gap this is meant to explore — as a simulation, not a doctor.

https://github.com/soneeshkothagundla/rounds

Educational only. Not medical advice.

#DigitalHealth #OpenSource #AIagents
