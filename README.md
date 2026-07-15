# Rounds

**The open source AI hospital.**

Bring a case. Convene a board. Watch AI specialists debate the differential, order virtual tests, and converge on a ranked plan — live, local, and replayable.

> **Educational simulation only. Not medical advice. Not for clinical decision-making.**

## Boards

One product. Seven surfaces.

| Board | What it does |
|-------|----------------|
| **Rounds** | General diagnostic rounds — triage picks the panel |
| **Open Tumor Board** | Staging + ranked treatment options |
| **Open Heart Team** | PCI vs CABG vs medical therapy |
| **Open Stroke Board** | Clocked tPA / thrombectomy debate |
| **Open M&M** | Blameless root-cause after adverse outcomes |
| **Open Ethics Consult** | Goals of care without pretending certainty |
| **Open Transplant Board** | Listing, contraindications, allocation framing |

## Why this exists

Traditional open-source hospital software (e.g. [Open Hospital](https://www.open-hospital.org/)) stores patient records, pharmacy stock, and visits. It cannot reason about a case.

| | Traditional OH / EMR | Rounds |
|--|----------------------|--------|
| Job | Store records | Reason about cases |
| Specialty review | None | 7 open boards |
| UI | 2005-era desktop | 2026 streaming web |
| License | Often GPLv3 | Apache-2.0 |

## Quick start

```bash
git clone https://github.com/soneeshkothagundla/rounds.git
cd rounds
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cd src/frontend && npm install && npm run build && cd ../..
set ROUNDS_USE_MOCK=true
set PYTHONPATH=src
python -m backend
```

Open http://127.0.0.1:8787 — landing page + app. Mock mode needs no API key. Click **Watch Tumor Board demo** for a zero-setup replay.

### Live LLM (optional)

Point at any OpenAI-compatible endpoint (Ollama default):

```bash
set ROUNDS_USE_MOCK=false
set ROUNDS_LLM_BASE_URL=http://127.0.0.1:11434/v1
set ROUNDS_LLM_API_KEY=ollama
set ROUNDS_LLM_MODEL=llama3.2
```

### Docker

```bash
docker compose up --build
```

## Dev

```bash
# API
set PYTHONPATH=src
set ROUNDS_USE_MOCK=true
python -m backend

# Frontend (proxies /api → :8787)
cd src/frontend && npm run dev
```

```bash
# Tests
set PYTHONPATH=src
pytest -q
```

## License

Apache-2.0. See [LICENSE](LICENSE).
