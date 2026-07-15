<div align="center">

# Rounds

**The open source AI hospital.**

Bring a case. Convene a board. Watch AI specialists debate — live, local, replayable.

[![Website](https://img.shields.io/badge/website-rounds-d4af7a?style=flat-square)](https://rounds-ai.vercel.app)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue?style=flat-square)](LICENSE)
[![Boards](https://img.shields.io/badge/boards-7-111113?style=flat-square)](#boards)
[![Python](https://img.shields.io/badge/python-3.11%2B-3776AB?style=flat-square)](requirements.txt)

[Website](https://rounds-ai.vercel.app) · [Live demo](https://rounds-ai.vercel.app/app?replay=demo) · [GitHub](https://github.com/soneeshkothagundla/rounds)

<img src="docs/hero.svg" alt="Rounds debate theater" width="920" />

</div>

> **Educational simulation only. Not medical advice. Not for clinical decision-making.**

---

## See it in action

No install required — open the [Tumor Board demo](https://rounds-ai.vercel.app/app?replay=demo) in your browser.

Or run locally:

```bash
git clone https://github.com/soneeshkothagundla/rounds.git
cd rounds
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export PYTHONPATH=src ROUNDS_USE_MOCK=true          # Windows: set PYTHONPATH=src
python -m backend
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787)

---

## Boards

One product. Seven surfaces. Same engine.

| Board | What it does |
|-------|----------------|
| **Rounds** | General diagnostic rounds — triage picks the panel |
| **Open Tumor Board** | Staging + ranked treatment options |
| **Open Heart Team** | PCI vs CABG vs medical therapy |
| **Open Stroke Board** | Clocked tPA / thrombectomy debate |
| **Open M&M** | Blameless root-cause after adverse outcomes |
| **Open Ethics Consult** | Goals of care without pretending certainty |
| **Open Transplant Board** | Listing, contraindications, allocation framing |

---

## Why Rounds?

Traditional open-source hospital software stores charts. Rounds **reasons about cases**.

| | Traditional OH / EMR | **Rounds** |
|--|:--------------------:|:----------:|
| Job | Store records | Reason about cases |
| Specialty review | ❌ | ✅ 7 open boards |
| Live debate theater | ❌ | ✅ |
| Replayable sessions | ❌ | ✅ |
| Any local LLM | ❌ | ✅ |
| Modern web UI | ❌ | ✅ |
| License | Often GPLv3 | **Apache-2.0** |

- **It thinks, not just records** — AI physicians argue, order virtual tests, preserve dissent.
- **The first open specialty boards** — Tumor Board, Heart Team, Stroke Board, M&M, Ethics, Transplant.
- **Built like 2026** — streaming web UI, mock + Ollama + any OpenAI-compatible endpoint.

---

## Quick start

### Website (zero install)

1. Open https://rounds-ai.vercel.app
2. Click **Watch Tumor Board demo**
3. Or pick any board and hit **Convene board** (client-side mock works fully in-browser)

### Local backend (optional live LLM)

```bash
pip install -r requirements.txt
export PYTHONPATH=src
export ROUNDS_USE_MOCK=false
export ROUNDS_LLM_BASE_URL=http://127.0.0.1:11434/v1
export ROUNDS_LLM_API_KEY=ollama
export ROUNDS_LLM_MODEL=llama3.2
python -m backend
```

### Docker

```bash
docker compose up --build
```

---

## Architecture

```
Case intake → Board panel → Multi-turn debate → Virtual labs → Attending consensus → Replay JSON
```

- **Frontend** — React + Vite + Tailwind (works standalone on Vercel)
- **Backend** — FastAPI + SSE streaming + OpenAI-compatible LLM client
- **Boards** — config-driven panels and objectives (not seven separate apps)

---

## Development

```bash
# API
export PYTHONPATH=src ROUNDS_USE_MOCK=true
python -m backend

# Frontend (proxies /api → :8787)
cd src/frontend && npm install && npm run dev

# Tests
export PYTHONPATH=src && pytest -q
```

---

## Disclaimer

Rounds is an **educational / research simulation**. It does not provide medical advice, diagnosis, or treatment. Do not use it for clinical decision-making.

---

## License

Apache-2.0 — see [LICENSE](LICENSE).
