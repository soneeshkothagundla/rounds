import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BOARDS } from '../data/boards.js'
import { fetchBoards, getDemoSession, replayDemo, runClientMockSession } from '../lib/session.js'

const EMPTY_CASE = {
  title: '',
  chief_complaint: '',
  history: '',
  vitals: '',
  labs: '',
  imaging: '',
  free_text: '',
}

const SAMPLE_CASES = {
  rounds: {
    title: 'Fever of unclear source',
    chief_complaint: '5 days of fever, dry cough, and progressive dyspnea',
    history: '62M with hypertension and type 2 diabetes.',
    vitals: 'T 38.9°C, HR 112, BP 98/62, RR 24, SpO2 91% RA',
    labs: 'WBC 15.2, Cr 1.4',
    imaging: 'CXR: right lower lobe infiltrate vs atelectasis',
    free_text: 'ED presentation. Concern for pneumonia vs PE vs occult sepsis.',
  },
  tumor: {
    title: 'Right upper lobe mass',
    chief_complaint: 'Hemoptysis and 8 kg unintentional weight loss',
    history: '68F, 40 pack-year smoking history. ECOG 1.',
    vitals: 'Stable',
    labs: 'Mild anemia',
    imaging: 'CT: 3.4 cm RUL spiculated mass with hilar node',
    free_text: 'Presenting to tumor board for staging and treatment planning.',
  },
  heart: {
    title: 'Severe three-vessel disease',
    chief_complaint: 'Progressive angina on exertion for 6 weeks',
    history: '71M with diabetes, CKD stage 3, prior MI.',
    vitals: 'HR 72, BP 136/78',
    labs: 'Cr 1.7, HbA1c 8.1%',
    imaging: 'Angio: LAD 90%, LCx 80%, RCA 75%. Echo LVEF 45%.',
    free_text: 'Heart Team consult for PCI vs CABG vs OMT.',
  },
  stroke: {
    title: 'Acute left MCA syndrome',
    chief_complaint: 'Sudden right-sided weakness and aphasia 47 minutes ago',
    history: '59F with AFib, off anticoagulation. NIHSS 14.',
    vitals: 'BP 168/94',
    labs: 'Glucose 118, INR 1.1',
    imaging: 'CT: no hemorrhage, ASPECTS 9. CTA pending.',
    free_text: 'Stroke alert. Clock running.',
  },
  mm: {
    title: 'Missed early sepsis',
    chief_complaint: 'Retrospective review after overnight deterioration',
    history: '54M admitted for presumed viral illness. Antibiotics delayed 9h.',
    vitals: 'Overnight nadir BP 82/50',
    labs: 'Lactate later 4.6; cultures grew E. coli',
    imaging: 'CXR later infiltrate',
    free_text: 'M&M focus: systems and cognitive failures.',
  },
  ethics: {
    title: 'Goals of care conflict',
    chief_complaint: 'Family conflict over continuing ICU interventions',
    history: '84F advanced dementia, recurrent aspiration, on BiPAP. Two daughters disagree.',
    vitals: 'On BiPAP, SpO2 93%',
    labs: 'Albumin low',
    imaging: 'CXR: multifocal opacities',
    free_text: 'Ethics consult for values and next conversation.',
  },
  transplant: {
    title: 'Liver transplant listing evaluation',
    chief_complaint: 'Decompensated cirrhosis referred for transplant evaluation',
    history: '52M NASH cirrhosis, ascites, prior SBP, MELD-Na 24.',
    vitals: 'HR 88, BP 102/64',
    labs: 'Tbili 4.2, INR 1.8, Cr 1.3, Na 132',
    imaging: 'MRI: cirrhotic liver, 2.1 cm LI-RADS 5 lesion',
    free_text: 'List / defer / decline with psychosocial considerations.',
  },
}

export default function Workbench() {
  const [params] = useSearchParams()
  const [boards, setBoards] = useState(BOARDS)
  const [board, setBoard] = useState(params.get('board') || 'tumor')
  const [form, setForm] = useState(SAMPLE_CASES.tumor)
  const [events, setEvents] = useState([])
  const [panel, setPanel] = useState([])
  const [hypotheses, setHypotheses] = useState([])
  const [consensus, setConsensus] = useState(null)
  const [status, setStatus] = useState('idle')
  const [useMock, setUseMock] = useState(true)
  const [error, setError] = useState('')
  const [apiOnline, setApiOnline] = useState(false)
  const feedRef = useRef(null)
  const esRef = useRef(null)
  const cancelRef = useRef(false)

  useEffect(() => {
    fetchBoards().then(setBoards)
    fetch('/api/health')
      .then((r) => setApiOnline(r.ok))
      .catch(() => setApiOnline(false))
  }, [])

  useEffect(() => {
    const replay = params.get('replay')
    if (replay) {
      void loadReplay()
      return
    }
    const b = params.get('board') || 'tumor'
    setBoard(b)
    setForm(SAMPLE_CASES[b] || SAMPLE_CASES.tumor)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight
  }, [events])

  function resetView() {
    setEvents([])
    setPanel([])
    setHypotheses([])
    setConsensus(null)
    setError('')
  }

  function ingestEvent(ev) {
    if (!ev || ev.type === 'done') return
    setEvents((prev) => [...prev, ev])
    if ((ev.type === 'panel' || ev.type === 'triage') && ev.data?.panel) setPanel(ev.data.panel)
    if (ev.type === 'differential' && ev.data?.hypotheses) setHypotheses(ev.data.hypotheses)
    if (ev.type === 'consensus') {
      setConsensus(ev.data || null)
      if (ev.data?.hypotheses) setHypotheses(ev.data.hypotheses)
    }
  }

  async function loadReplay() {
    cancelRef.current = false
    resetView()
    setStatus('replaying')
    setBoard('tumor')
    const demo = getDemoSession()
    if (demo.case) {
      setForm({
        title: demo.case.title || '',
        chief_complaint: demo.case.chief_complaint || '',
        history: demo.case.history || '',
        vitals: demo.case.vitals || '',
        labs: demo.case.labs || '',
        imaging: demo.case.imaging || '',
        free_text: demo.case.free_text || '',
      })
    }
    await replayDemo((ev) => {
      if (!cancelRef.current) ingestEvent(ev)
    })
    setStatus('done')
  }

  async function startSession() {
    if (esRef.current) {
      esRef.current.close()
      esRef.current = null
    }
    cancelRef.current = false
    resetView()
    setStatus('starting')

    // Prefer fully client-side mock so Vercel / static hosting works.
    if (useMock || !apiOnline) {
      setStatus('live')
      try {
        await runClientMockSession(board, form, (ev) => {
          if (!cancelRef.current) ingestEvent(ev)
        })
        setStatus('done')
      } catch (e) {
        setError(String(e.message || e))
        setStatus('idle')
      }
      return
    }

    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          use_mock: false,
          case: { board, ...form, max_rounds: 2 },
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setPanel(data.panel || [])
      setStatus('live')
      const es = new EventSource(`/api/sessions/${data.session_id}/stream`)
      esRef.current = es
      es.onmessage = (msg) => {
        const ev = JSON.parse(msg.data)
        if (ev.type === 'done') {
          setStatus('done')
          es.close()
          return
        }
        if (ev.type === 'error') {
          setError(ev.content || 'Session error')
          setStatus('idle')
          es.close()
          return
        }
        ingestEvent(ev)
      }
      es.onerror = () => {
        setStatus((s) => (s === 'live' ? 'done' : s))
        es.close()
      }
    } catch (e) {
      // Fallback to client mock if API fails mid-flight
      setError('')
      setStatus('live')
      await runClientMockSession(board, form, (ev) => ingestEvent(ev))
      setStatus('done')
    }
  }

  function onBoardChange(next) {
    setBoard(next)
    setForm(SAMPLE_CASES[next] || EMPTY_CASE)
  }

  const boardMeta = useMemo(() => boards.find((b) => b.id === board), [boards, board])

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] px-5 py-3 flex items-center justify-between text-sm bg-[rgba(17,17,19,0.85)] backdrop-blur">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 font-medium tracking-wide">
            <span className="flex h-6 w-6 items-center justify-center border border-[var(--line)] text-[10px] text-[var(--accent)]">R</span>
            Rounds
          </Link>
          <span className="text-[var(--faint)] hidden sm:inline">{boardMeta?.name || board}</span>
        </div>
        <div className="flex items-center gap-3 text-[var(--muted)] text-xs">
          <span className={apiOnline ? 'text-[var(--ok)]' : 'text-[var(--faint)]'}>
            {apiOnline ? 'API online' : 'Standalone demo'}
          </span>
          <button type="button" className="hover:text-[var(--text)]" onClick={() => loadReplay()}>
            Demo replay
          </button>
          <Link to="/" className="hover:text-[var(--text)]">
            Landing
          </Link>
        </div>
      </header>

      <div className="grid lg:grid-cols-[320px_1fr_290px] gap-0 min-h-[calc(100vh-49px)]">
        <aside className="border-r border-[var(--line)] p-4 space-y-4 overflow-y-auto bg-[var(--bg-elev)]/40">
          <label className="block text-[11px] uppercase tracking-[0.14em] text-[var(--faint)]">Board</label>
          <select
            className="w-full bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-sm"
            value={board}
            onChange={(e) => onBoardChange(e.target.value)}
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-[var(--muted)] leading-relaxed">{boardMeta?.description || boardMeta?.tagline}</p>

          {Object.keys(EMPTY_CASE).map((key) => (
            <div key={key}>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] mb-1">
                {key.replaceAll('_', ' ')}
              </label>
              <textarea
                rows={key === 'free_text' || key === 'history' ? 3 : 2}
                className="w-full bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-sm resize-y"
                value={form[key] || ''}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </div>
          ))}

          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <input type="checkbox" checked={useMock} onChange={(e) => setUseMock(e.target.checked)} />
            Mock debate (works offline / on Vercel)
          </label>

          <button
            type="button"
            onClick={startSession}
            disabled={status === 'live' || status === 'starting' || status === 'replaying'}
            className="w-full btn-primary py-2.5 text-sm disabled:opacity-50"
          >
            {status === 'live' || status === 'starting' ? 'In session…' : 'Convene board'}
          </button>
          {error ? <p className="text-xs text-[var(--warn)]">{error}</p> : null}
          <p className="text-[10px] text-[var(--warn)] leading-relaxed">Educational simulation only. Not medical advice.</p>
        </aside>

        <main className="flex flex-col min-h-[60vh]">
          <div className="border-b border-[var(--line)] px-4 py-3 flex flex-wrap gap-2">
            {panel.map((p) => (
              <span
                key={p.id}
                className="text-[11px] border border-[var(--line)] bg-[var(--bg-elev)] px-2 py-1"
                style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
              >
                {p.name}
              </span>
            ))}
            {!panel.length ? <span className="text-xs text-[var(--faint)]">Panel appears when the session starts</span> : null}
          </div>
          <div ref={feedRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {events.map((ev, i) => (
              <EventCard key={`${ev.type}-${i}`} event={ev} />
            ))}
            {!events.length ? (
              <div className="text-sm text-[var(--muted)] leading-relaxed max-w-lg">
                Convene a board or load the Tumor Board demo. Specialists stream into this theater.
              </div>
            ) : null}
          </div>
        </main>

        <aside className="border-l border-[var(--line)] p-4 space-y-6 overflow-y-auto bg-[var(--bg-elev)]/30">
          <div>
            <h2 className="text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] mb-3">Differential / plan</h2>
            <div className="space-y-3">
              {hypotheses.map((h) => (
                <div key={h.name}>
                  <div className="flex justify-between gap-2 text-xs mb-1">
                    <span>{h.name}</span>
                    <span className="text-[var(--faint)]">{Math.round((h.probability || 0) * 100)}%</span>
                  </div>
                  <div className="h-1.5 bg-[var(--line)]">
                    <div
                      className="prob-bar h-full bg-[var(--accent)]"
                      style={{ width: `${Math.min(100, Math.round((h.probability || 0) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
              {!hypotheses.length ? <p className="text-xs text-[var(--faint)]">Probabilities appear as the debate evolves.</p> : null}
            </div>
          </div>

          {consensus ? (
            <div className="fade-up">
              <h2 className="text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] mb-3">Consensus</h2>
              <p className="text-sm leading-relaxed mb-3">{consensus.summary}</p>
              <ul className="space-y-2 text-xs text-[var(--muted)]">
                {(consensus.recommendations || []).map((r) => (
                  <li key={r} className="flex gap-2">
                    <span className="text-[var(--accent)]">[*]</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  )
}

function EventCard({ event }) {
  if (event.type === 'message') {
    return (
      <div className="fade-up border border-[var(--line)] bg-[var(--bg-elev)] p-3">
        <div className="mb-1 flex items-center justify-between gap-3 text-[11px] text-[var(--faint)]">
          <span>
            {event.speaker_name}
            {event.data?.specialty ? ` · ${event.data.specialty}` : ''}
          </span>
          <span>turn {event.turn}</span>
        </div>
        <p className="text-sm leading-relaxed">{event.content}</p>
      </div>
    )
  }
  if (event.type === 'test_order' || event.type === 'test_result') {
    return (
      <div className="fade-up text-xs border border-dashed border-[var(--line)] px-3 py-2 text-[var(--accent)]">
        {event.type === 'test_order' ? '⟳ ' : '✓ '}
        {event.content}
      </div>
    )
  }
  if (['session_start', 'panel', 'triage', 'session_end'].includes(event.type)) {
    return <div className="fade-up text-[11px] text-[var(--faint)] tracking-wide uppercase">— {event.content}</div>
  }
  if (event.type === 'consensus') {
    return (
      <div className="fade-up border border-[var(--accent)]/50 bg-[var(--bg-elev)] p-3">
        <div className="text-[11px] uppercase tracking-wider text-[var(--accent)] mb-2">Consensus</div>
        <p className="text-sm leading-relaxed">{event.content}</p>
      </div>
    )
  }
  return null
}
