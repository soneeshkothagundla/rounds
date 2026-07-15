import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

const EMPTY_CASE = {
  title: '',
  chief_complaint: '',
  history: '',
  vitals: '',
  labs: '',
  imaging: '',
  free_text: '',
}

export default function Workbench() {
  const [params] = useSearchParams()
  const [boards, setBoards] = useState([])
  const [board, setBoard] = useState(params.get('board') || 'tumor')
  const [form, setForm] = useState(EMPTY_CASE)
  const [events, setEvents] = useState([])
  const [panel, setPanel] = useState([])
  const [hypotheses, setHypotheses] = useState([])
  const [consensus, setConsensus] = useState(null)
  const [status, setStatus] = useState('idle')
  const [useMock, setUseMock] = useState(true)
  const [error, setError] = useState('')
  const feedRef = useRef(null)
  const esRef = useRef(null)

  useEffect(() => {
    fetch('/api/boards')
      .then((r) => r.json())
      .then(setBoards)
      .catch(() => setBoards([]))
  }, [])

  useEffect(() => {
    const replay = params.get('replay')
    if (replay) {
      void loadReplay(replay)
      return
    }
    void loadSampleForBoard(board)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight
    }
  }, [events])

  async function loadSampleForBoard(boardId) {
    try {
      const list = await fetch('/api/cases').then((r) => r.json())
      const match = list.find((c) => c.board === boardId) || list[0]
      if (!match) return
      const full = await fetch(`/api/cases/${match.id}`).then((r) => r.json())
      setBoard(full.board || boardId)
      setForm({
        title: full.title || '',
        chief_complaint: full.chief_complaint || '',
        history: full.history || '',
        vitals: full.vitals || '',
        labs: full.labs || '',
        imaging: full.imaging || '',
        free_text: full.free_text || '',
      })
    } catch {
      /* ignore */
    }
  }

  async function onBoardChange(next) {
    setBoard(next)
    await loadSampleForBoard(next)
  }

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
    if (ev.type === 'panel' || ev.type === 'triage') {
      if (ev.data?.panel) setPanel(ev.data.panel)
    }
    if (ev.type === 'differential' && ev.data?.hypotheses) {
      setHypotheses(ev.data.hypotheses)
    }
    if (ev.type === 'consensus') {
      setConsensus(ev.data || null)
      if (ev.data?.hypotheses) setHypotheses(ev.data.hypotheses)
    }
  }

  async function loadReplay(id) {
    resetView()
    setStatus('replaying')
    try {
      const data = await fetch(`/api/replays/${id}`).then(async (r) => {
        if (!r.ok) throw new Error('Replay not found')
        return r.json()
      })
      setBoard(data.board || 'tumor')
      if (data.case) {
        setForm({
          title: data.case.title || data.title || '',
          chief_complaint: data.case.chief_complaint || '',
          history: data.case.history || '',
          vitals: data.case.vitals || '',
          labs: data.case.labs || '',
          imaging: data.case.imaging || '',
          free_text: data.case.free_text || '',
        })
      }
      for (const ev of data.events || []) {
        ingestEvent(ev)
        await new Promise((r) => setTimeout(r, 280))
      }
      setStatus('done')
    } catch (e) {
      setError(String(e.message || e))
      setStatus('idle')
    }
  }

  async function startSession() {
    if (esRef.current) {
      esRef.current.close()
      esRef.current = null
    }
    resetView()
    setStatus('starting')
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          use_mock: useMock,
          case: {
            board,
            ...form,
            max_rounds: 2,
          },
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
      setError(String(e.message || e))
      setStatus('idle')
    }
  }

  const boardMeta = useMemo(() => boards.find((b) => b.id === board), [boards, board])

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] px-5 py-3 flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <Link to="/" className="font-medium tracking-wide">
            Rounds
          </Link>
          <span className="text-[var(--muted)] hidden sm:inline">{boardMeta?.name || board}</span>
        </div>
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <button
            type="button"
            className="hover:text-[var(--text)]"
            onClick={() => loadReplay('session-tumor-board-demo')}
          >
            Demo replay
          </button>
          <Link to="/" className="hover:text-[var(--text)]">
            Landing
          </Link>
        </div>
      </header>

      <div className="grid lg:grid-cols-[340px_1fr_300px] gap-0 min-h-[calc(100vh-49px)]">
        <aside className="border-r border-[var(--line)] p-4 space-y-4 overflow-y-auto">
          <label className="block text-xs uppercase tracking-wider text-[var(--muted)]">Board</label>
          <select
            className="w-full bg-[var(--bg-elev)] border border-[var(--line)] px-3 py-2 text-sm"
            value={board}
            onChange={(e) => onBoardChange(e.target.value)}
          >
            {(boards.length ? boards : [{ id: board, name: board }]).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-[var(--muted)] leading-relaxed">{boardMeta?.description}</p>

          {Object.keys(EMPTY_CASE).map((key) => (
            <div key={key}>
              <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1">
                {key.replaceAll('_', ' ')}
              </label>
              <textarea
                rows={key === 'free_text' || key === 'history' ? 3 : 2}
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] px-3 py-2 text-sm resize-y"
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </div>
          ))}

          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <input type="checkbox" checked={useMock} onChange={(e) => setUseMock(e.target.checked)} />
            Use mock LLM (no API key required)
          </label>

          <button
            type="button"
            onClick={startSession}
            disabled={status === 'live' || status === 'starting' || status === 'replaying'}
            className="w-full border border-[var(--accent)] bg-[var(--accent)] text-[#111] py-2 text-sm font-medium disabled:opacity-50"
          >
            {status === 'live' || status === 'starting' ? 'In session…' : 'Convene board'}
          </button>
          {error ? <p className="text-xs text-[var(--warn)]">{error}</p> : null}
          <p className="text-[10px] text-[var(--warn)] leading-relaxed">
            Educational simulation only. Not medical advice.
          </p>
        </aside>

        <main className="flex flex-col min-h-[60vh]">
          <div className="border-b border-[var(--line)] px-4 py-3 flex flex-wrap gap-2">
            {panel.map((p) => (
              <span
                key={p.id}
                className="text-xs border border-[var(--line)] px-2 py-1"
                style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
              >
                {p.name}
              </span>
            ))}
            {!panel.length ? <span className="text-xs text-[var(--muted)]">Panel will appear when the session starts</span> : null}
          </div>
          <div ref={feedRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {events.map((ev, i) => (
              <EventCard key={`${ev.type}-${i}`} event={ev} />
            ))}
            {!events.length ? (
              <div className="text-sm text-[var(--muted)] leading-relaxed max-w-lg">
                Convene a board or load the Tumor Board demo replay. Specialists will stream into this theater.
              </div>
            ) : null}
          </div>
        </main>

        <aside className="border-l border-[var(--line)] p-4 space-y-6 overflow-y-auto">
          <div>
            <h2 className="text-xs uppercase tracking-wider text-[var(--muted)] mb-3">Differential / plan</h2>
            <div className="space-y-3">
              {hypotheses.map((h) => (
                <div key={h.name}>
                  <div className="flex justify-between gap-2 text-xs mb-1">
                    <span>{h.name}</span>
                    <span className="text-[var(--muted)]">{Math.round((h.probability || 0) * 100)}%</span>
                  </div>
                  <div className="h-1.5 bg-[var(--line)]">
                    <div
                      className="prob-bar h-full bg-[var(--accent)]"
                      style={{ width: `${Math.min(100, Math.round((h.probability || 0) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
              {!hypotheses.length ? <p className="text-xs text-[var(--muted)]">Probabilities appear as the debate evolves.</p> : null}
            </div>
          </div>

          {consensus ? (
            <div className="fade-up">
              <h2 className="text-xs uppercase tracking-wider text-[var(--muted)] mb-3">Consensus</h2>
              <p className="text-sm leading-relaxed mb-3">{consensus.summary}</p>
              <ul className="space-y-2 text-xs text-[var(--muted)]">
                {(consensus.recommendations || []).map((r) => (
                  <li key={r} className="flex gap-2">
                    <span className="text-[var(--accent)]">[*]</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              {(consensus.dissent || []).length ? (
                <div className="mt-4">
                  <div className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2">Dissent</div>
                  {consensus.dissent.map((d) => (
                    <p key={d} className="text-xs text-[var(--warn)] leading-relaxed">
                      {d}
                    </p>
                  ))}
                </div>
              ) : null}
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
        <div className="mb-1 flex items-center justify-between gap-3 text-xs text-[var(--muted)]">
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
  if (event.type === 'session_start' || event.type === 'panel' || event.type === 'triage' || event.type === 'session_end') {
    return (
      <div className="fade-up text-xs text-[var(--muted)] tracking-wide uppercase">
        — {event.content}
      </div>
    )
  }
  if (event.type === 'consensus') {
    return (
      <div className="fade-up border border-[var(--accent)] p-3">
        <div className="text-xs uppercase tracking-wider text-[var(--accent)] mb-2">Consensus</div>
        <p className="text-sm leading-relaxed">{event.content}</p>
      </div>
    )
  }
  return null
}
