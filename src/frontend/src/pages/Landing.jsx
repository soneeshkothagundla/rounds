import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const BOARDS = [
  {
    id: 'tumor',
    name: 'Open Tumor Board',
    blurb: 'Staging + ranked treatment consensus across med onc, rad onc, surgery, radiology, pathology.',
  },
  {
    id: 'heart',
    name: 'Open Heart Team',
    blurb: 'PCI vs CABG vs medical therapy — guideline-style revascularization debate.',
  },
  {
    id: 'stroke',
    name: 'Open Stroke Board',
    blurb: 'Clocked neurovascular theater for tPA / thrombectomy decisions.',
  },
  {
    id: 'mm',
    name: 'Open M&M',
    blurb: 'Blameless morbidity & mortality — root cause and systems recommendations.',
  },
  {
    id: 'ethics',
    name: 'Open Ethics Consult',
    blurb: 'Goals of care and values framing without pretending clinical certainty.',
  },
  {
    id: 'transplant',
    name: 'Open Transplant Board',
    blurb: 'Listing, contraindications, and allocation framing across transplant disciplines.',
  },
  {
    id: 'rounds',
    name: 'Rounds',
    blurb: 'General diagnostic panel — triage picks specialists for any case.',
  },
]

const INSTALL = {
  pip: 'pip install -r requirements.txt && PYTHONPATH=src python -m backend',
  docker: 'docker compose up --build',
  git: 'git clone https://github.com/soneeshkothagundla/rounds.git && cd rounds',
}

const FAQ = [
  {
    q: 'What is Rounds?',
    a: 'An open-source AI hospital simulation. You bring a case; named specialty boards debate it live, order virtual tests, and converge on a ranked plan with full replay.',
  },
  {
    q: 'Is this medical advice?',
    a: 'No. Educational simulation only. Not for clinical decision-making, diagnosis, or treatment.',
  },
  {
    q: 'What models does it need?',
    a: 'Any OpenAI-compatible endpoint — Ollama locally for free, or OpenAI / OpenRouter / LM Studio. A mock mode and pre-recorded replay work with zero setup.',
  },
  {
    q: 'Is Rounds open source?',
    a: 'Yes. Apache-2.0. Run it on your hardware; your cases never need to leave your machine.',
  },
]

function InstallBlock() {
  const [tab, setTab] = useState('pip')
  const [copied, setCopied] = useState(false)
  const cmd = INSTALL[tab]

  async function copy() {
    try {
      await navigator.clipboard.writeText(cmd)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="border border-[var(--line)] bg-[var(--bg-elev)]">
      <div className="flex gap-0 border-b border-[var(--line)] text-xs">
        {Object.keys(INSTALL).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 uppercase tracking-wider ${tab === k ? 'bg-[#1c1b17] text-[var(--accent)]' : 'text-[var(--muted)]'}`}
          >
            {k}
          </button>
        ))}
        <button type="button" onClick={copy} className="ml-auto px-4 py-2 text-[var(--muted)] hover:text-[var(--text)]">
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm text-[var(--accent)] whitespace-pre-wrap">{cmd}</pre>
    </div>
  )
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-[var(--line)]">
      <button type="button" className="flex w-full items-start justify-between gap-4 py-4 text-left" onClick={() => setOpen((v) => !v)}>
        <span>{q}</span>
        <span className="text-[var(--muted)]">{open ? '−' : '+'}</span>
      </button>
      {open ? <p className="pb-4 text-sm text-[var(--muted)] leading-relaxed">{a}</p> : null}
    </div>
  )
}

export default function Landing() {
  const year = useMemo(() => new Date().getFullYear(), [])

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-10 fade-up">
      <header className="mb-16 flex items-center justify-between text-sm">
        <div className="font-medium tracking-wide">Rounds</div>
        <nav className="flex gap-5 text-[var(--muted)]">
          <a href="https://github.com/soneeshkothagundla/rounds" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <Link to="/app" className="text-[var(--text)]">
            Enter
          </Link>
        </nav>
      </header>

      <section className="mb-14">
        <p className="mb-3 text-xs uppercase tracking-[0.2em] text-[var(--muted)]">New</p>
        <h1 className="mb-4 text-3xl leading-tight sm:text-4xl font-medium">The open source AI hospital</h1>
        <p className="mb-8 max-w-xl text-[var(--muted)] leading-relaxed">
          Bring a case. Convene a board. Watch AI specialists debate the differential, order virtual tests, and converge —
          live, local, replayable. Educational use only.
        </p>
        <InstallBlock />
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link to="/app" className="border border-[var(--accent)] bg-[var(--accent)] px-4 py-2 text-[#111] font-medium">
            Start rounds
          </Link>
          <Link to="/app?replay=session-tumor-board-demo" className="border border-[var(--line)] px-4 py-2 text-[var(--muted)] hover:text-[var(--text)]">
            Watch Tumor Board demo
          </Link>
        </div>
      </section>

      <hr className="border-[var(--line)] mb-14" />

      <section className="mb-14">
        <h2 className="mb-2 text-lg">What is Rounds?</h2>
        <p className="mb-6 text-sm text-[var(--muted)] leading-relaxed">
          Rounds is an open source agent hospital that helps you explore difficult cases in a debate theater — not another EMR
          filing cabinet.
        </p>
        <ul className="space-y-3 text-sm">
          {[
            'Named specialty boards with fixed multidisciplinary panels',
            'Live streaming debate with virtual labs and imaging',
            'Differential / plan board with shifting probabilities',
            'Replayable sessions as JSON',
            'Any OpenAI-compatible LLM, including local Ollama',
            'Apache-2.0 — your hardware, your data',
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <span className="text-[var(--accent)]">[*]</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <hr className="border-[var(--line)] mb-14" />

      <section className="mb-14">
        <h2 className="mb-2 text-lg">Boards</h2>
        <p className="mb-8 text-sm text-[var(--muted)]">One product. Seven surfaces. Same engine.</p>
        <div className="space-y-8">
          {BOARDS.map((b) => (
            <div key={b.id}>
              <div className="mb-1 flex items-baseline gap-3">
                <span className="text-[var(--accent)]">[*]</span>
                <h3 className="text-base font-medium">{b.name}</h3>
              </div>
              <p className="pl-7 text-sm text-[var(--muted)] leading-relaxed">{b.blurb}</p>
              <div className="pl-7 mt-2">
                <Link to={`/app?board=${b.id}`} className="text-xs uppercase tracking-wider text-[var(--text)] border-b border-[var(--line)] hover:border-[var(--accent)]">
                  Open {b.name}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <hr className="border-[var(--line)] mb-14" />

      <section className="mb-14">
        <h2 className="mb-6 text-lg">Not another open-source hospital EMR</h2>
        <div className="overflow-x-auto text-sm">
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-[var(--muted)]">
                <th className="border-b border-[var(--line)] py-2 pr-4 font-normal"> </th>
                <th className="border-b border-[var(--line)] py-2 pr-4 font-normal">Traditional OH / EMR</th>
                <th className="border-b border-[var(--line)] py-2 font-normal">Rounds</th>
              </tr>
            </thead>
            <tbody className="text-[var(--text)]">
              {[
                ['Job', 'Store records', 'Reason about cases'],
                ['Specialty review', 'None', '7 open boards'],
                ['UI', '2005 desktop', '2026 streaming web'],
                ['License', 'Often GPLv3', 'Apache-2.0'],
              ].map(([k, a, b]) => (
                <tr key={k}>
                  <td className="border-b border-[var(--line)] py-3 pr-4 text-[var(--muted)]">{k}</td>
                  <td className="border-b border-[var(--line)] py-3 pr-4">{a}</td>
                  <td className="border-b border-[var(--line)] py-3">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <hr className="border-[var(--line)] mb-14" />

      <section className="mb-14 grid gap-8 sm:grid-cols-3 text-sm">
        {[
          ['Fig 1.', '7 boards'],
          ['Fig 2.', 'Any OpenAI-compatible LLM'],
          ['Fig 3.', '100% local sessions'],
        ].map(([fig, label]) => (
          <div key={fig} className="border border-[var(--line)] p-4">
            <div className="text-xs text-[var(--muted)] mb-2">{fig}</div>
            <div>{label}</div>
          </div>
        ))}
      </section>

      <hr className="border-[var(--line)] mb-14" />

      <section className="mb-14">
        <h2 className="mb-4 text-lg">FAQ</h2>
        {FAQ.map((item) => (
          <FaqItem key={item.q} {...item} />
        ))}
      </section>

      <p className="text-xs text-[var(--warn)] mb-8 leading-relaxed">
        Educational use only — not medical advice. Rounds does not diagnose, treat, or replace a licensed clinician.
      </p>

      <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
        <span>© {year} Rounds</span>
        <a href="https://github.com/soneeshkothagundla/rounds" target="_blank" rel="noreferrer">
          github.com/soneeshkothagundla/rounds
        </a>
      </footer>
    </div>
  )
}
