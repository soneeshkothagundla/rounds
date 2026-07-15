import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BOARDS } from '../data/boards.js'
import { getDemoSession } from '../lib/session.js'

const INSTALL = {
  curl: 'git clone https://github.com/soneeshkothagundla/rounds.git && cd rounds',
  pip: 'pip install -r requirements.txt && PYTHONPATH=src ROUNDS_USE_MOCK=true python -m backend',
  docker: 'docker compose up --build',
}

const FAQ = [
  {
    q: 'What is Rounds?',
    a: 'An open-source AI hospital. You bring a case; named specialty boards debate it live, order virtual tests, and converge on a ranked plan with full replay.',
  },
  {
    q: 'Is this medical advice?',
    a: 'No. Educational simulation only. Not for clinical decision-making, diagnosis, or treatment.',
  },
  {
    q: 'Do I need an API key?',
    a: 'No for the web demo and mock mode. For live LLM debates, point Rounds at any OpenAI-compatible endpoint — Ollama works free locally.',
  },
  {
    q: 'Is Rounds open source?',
    a: 'Yes. Apache-2.0. Run it on your hardware; cases never need to leave your machine.',
  },
]

const LANDING_BOARDS = BOARDS.filter((b) => b.id !== 'rounds').concat(BOARDS.filter((b) => b.id === 'rounds'))

function InstallBlock() {
  const [tab, setTab] = useState('curl')
  const [copied, setCopied] = useState(false)
  const cmd = INSTALL[tab]

  async function copy() {
    try {
      await navigator.clipboard.writeText(cmd)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--bg-elev)] shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      <div className="flex items-center gap-0 border-b border-[var(--line)] text-xs">
        {Object.keys(INSTALL).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2.5 uppercase tracking-[0.14em] ${tab === k ? 'bg-[var(--bg-soft)] text-[var(--accent)]' : 'text-[var(--faint)] hover:text-[var(--muted)]'}`}
          >
            {k}
          </button>
        ))}
        <button type="button" onClick={copy} className="ml-auto px-4 py-2.5 text-[var(--faint)] hover:text-[var(--text)]">
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-[var(--accent)] whitespace-pre-wrap">{cmd}</pre>
    </div>
  )
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-[var(--line)]">
      <button type="button" className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm" onClick={() => setOpen((v) => !v)}>
        <span>{q}</span>
        <span className="text-[var(--faint)]">{open ? '−' : '+'}</span>
      </button>
      {open ? <p className="pb-4 text-sm text-[var(--muted)] leading-relaxed">{a}</p> : null}
    </div>
  )
}

function DebatePreview() {
  const events = useMemo(() => (getDemoSession().events || []).filter((e) => e.type === 'message' || e.type === 'test_result' || e.type === 'consensus'), [])
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIdx((v) => (v + 1) % Math.max(events.length, 1)), 2200)
    return () => clearInterval(id)
  }, [events.length])

  const visible = events.slice(0, idx + 1).slice(-4)

  return (
    <div className="relative overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--bg-elev)]">
      <div className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-2.5 text-[11px] text-[var(--faint)]">
        <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
        <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
        <span className="h-2 w-2 rounded-full bg-[#28c840]" />
        <span className="ml-2 tracking-wider uppercase">Open Tumor Board · live theater</span>
        <span className="ml-auto text-[var(--ok)]">● streaming</span>
      </div>
      <div className="relative min-h-[280px] p-4 space-y-3 grid-fade">
        {visible.map((ev, i) => (
          <div key={`${ev.type}-${i}-${ev.content?.slice(0, 24)}`} className="slide-in border border-[var(--line-soft)] bg-[rgba(9,9,11,0.72)] p-3 backdrop-blur-sm">
            {ev.type === 'message' ? (
              <>
                <div className="mb-1 text-[11px] text-[var(--faint)]">
                  {ev.speaker_name}
                  {ev.data?.specialty ? ` · ${ev.data.specialty}` : ''}
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text)]">{ev.content}</p>
              </>
            ) : null}
            {ev.type === 'test_result' ? <p className="text-[12px] text-[var(--accent)]">✓ {ev.content}</p> : null}
            {ev.type === 'consensus' ? (
              <>
                <div className="mb-1 text-[11px] uppercase tracking-wider text-[var(--accent)]">Consensus</div>
                <p className="text-[13px] leading-relaxed">{ev.content}</p>
              </>
            ) : null}
          </div>
        ))}
        <div className="text-[12px] text-[var(--faint)] cursor-blink">awaiting next specialist</div>
      </div>
    </div>
  )
}

export default function Landing() {
  const year = useMemo(() => new Date().getFullYear(), [])

  return (
    <div className="relative">
      <div className="border-b border-[var(--line)] bg-[rgba(17,17,19,0.8)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3 text-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center border border-[var(--line)] text-[11px] text-[var(--accent)]">R</div>
            <span className="font-medium tracking-wide">Rounds</span>
          </div>
          <nav className="flex items-center gap-5 text-[var(--muted)]">
            <a href="#boards" className="hidden sm:inline hover:text-[var(--text)]">
              Boards
            </a>
            <a href="#faq" className="hidden sm:inline hover:text-[var(--text)]">
              FAQ
            </a>
            <a href="https://github.com/soneeshkothagundla/rounds" target="_blank" rel="noreferrer" className="hover:text-[var(--text)]">
              GitHub
            </a>
            <Link to="/app" className="btn-primary px-3 py-1.5 text-xs uppercase tracking-wider">
              Enter
            </Link>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-5 pb-24 pt-10 fade-up">
        <div className="mb-8 inline-flex items-center gap-2 border border-[var(--line)] bg-[var(--bg-elev)] px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
          <span className="text-[var(--accent)]">New</span>
          <span>Open Transplant Board is live · 7 boards under one roof</span>
        </div>

        <section className="mb-12 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div>
            <h1 className="mb-4 text-4xl font-medium leading-[1.12] tracking-tight sm:text-5xl">
              The open source
              <br />
              AI hospital
            </h1>
            <p className="mb-8 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
              Bring a case. Convene a board. Watch AI specialists debate the differential, order virtual tests, and converge —
              live, local, replayable.
            </p>
            <InstallBlock />
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <Link to="/app?replay=demo" className="btn-primary px-4 py-2.5">
                Watch Tumor Board demo
              </Link>
              <Link to="/app" className="btn-ghost px-4 py-2.5">
                Start rounds
              </Link>
            </div>
            <p className="mt-4 text-[11px] text-[var(--warn)]">Educational use only — not medical advice.</p>
          </div>
          <DebatePreview />
        </section>

        <hr className="mb-14 border-[var(--line)]" />

        <section className="mb-14">
          <h2 className="mb-2 text-lg">What is Rounds?</h2>
          <p className="mb-7 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            Rounds is an open source agent hospital for exploring difficult cases in a debate theater — not another EMR filing
            cabinet.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 text-sm">
            {[
              'Seven named specialty boards with fixed multidisciplinary panels',
              'Live debate theater with virtual labs and imaging',
              'Differential / plan board with shifting probabilities',
              'Replayable sessions as JSON',
              'Any OpenAI-compatible LLM, including local Ollama',
              'Apache-2.0 — your hardware, your data',
            ].map((item) => (
              <li key={item} className="flex gap-3 border border-[var(--line)] bg-[var(--bg-elev)] px-3 py-3">
                <span className="text-[var(--accent)]">[*]</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <hr className="mb-14 border-[var(--line)]" />

        <section id="boards" className="mb-14">
          <h2 className="mb-2 text-lg">Boards</h2>
          <p className="mb-8 text-sm text-[var(--muted)]">One product. Seven surfaces. Same engine.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {LANDING_BOARDS.map((b) => (
              <Link
                key={b.id}
                to={`/app?board=${b.id}`}
                className="group border border-[var(--line)] bg-[var(--bg-elev)] p-4 transition-colors hover:border-[#3f3f46]"
              >
                <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[var(--faint)]">
                  <span className="text-[var(--accent)]">[*]</span>
                  {b.tagline}
                </div>
                <h3 className="mb-2 text-base font-medium group-hover:text-[var(--accent)]">{b.name}</h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">{b.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <hr className="mb-14 border-[var(--line)]" />

        <section className="mb-14">
          <h2 className="mb-6 text-lg">Not another open-source hospital EMR</h2>
          <div className="overflow-x-auto text-sm">
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left text-[var(--faint)]">
                  <th className="border-b border-[var(--line)] py-2 pr-4 font-normal"> </th>
                  <th className="border-b border-[var(--line)] py-2 pr-4 font-normal">Traditional OH / EMR</th>
                  <th className="border-b border-[var(--line)] py-2 font-normal text-[var(--accent)]">Rounds</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Job', 'Store records', 'Reason about cases'],
                  ['Specialty review', 'None', '7 open boards'],
                  ['UI', '2005 desktop', '2026 streaming web'],
                  ['Runs offline', 'Local install', 'Local + any LLM'],
                  ['License', 'Often GPLv3', 'Apache-2.0'],
                ].map(([k, a, b]) => (
                  <tr key={k}>
                    <td className="border-b border-[var(--line)] py-3 pr-4 text-[var(--faint)]">{k}</td>
                    <td className="border-b border-[var(--line)] py-3 pr-4 text-[var(--muted)]">{a}</td>
                    <td className="border-b border-[var(--line)] py-3">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-14 grid gap-4 sm:grid-cols-3 text-sm">
          {[
            ['Fig 1.', '7 boards'],
            ['Fig 2.', 'Any OpenAI-compatible LLM'],
            ['Fig 3.', '100% local sessions'],
          ].map(([fig, label]) => (
            <div key={fig} className="border border-[var(--line)] bg-[var(--bg-elev)] p-4">
              <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-[var(--faint)]">{fig}</div>
              <div>{label}</div>
            </div>
          ))}
        </section>

        <hr className="mb-14 border-[var(--line)]" />

        <section id="faq" className="mb-14">
          <h2 className="mb-4 text-lg">FAQ</h2>
          {FAQ.map((item) => (
            <FaqItem key={item.q} {...item} />
          ))}
        </section>

        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border border-[var(--line)] bg-[var(--bg-elev)] p-5">
          <div>
            <div className="mb-1 text-sm font-medium">Ready to convene?</div>
            <div className="text-xs text-[var(--muted)]">Zero API key required for the Tumor Board demo.</div>
          </div>
          <Link to="/app?replay=demo" className="btn-primary px-4 py-2 text-sm">
            Open the hospital
          </Link>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--faint)]">
          <span>© {year} Rounds · Apache-2.0</span>
          <a href="https://github.com/soneeshkothagundla/rounds" target="_blank" rel="noreferrer" className="hover:text-[var(--text)]">
            github.com/soneeshkothagundla/rounds
          </a>
        </footer>
      </div>
    </div>
  )
}
