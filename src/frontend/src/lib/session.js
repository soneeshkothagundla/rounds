import { BOARDS, LAB_RESULTS, SEEDS, TESTS } from '../data/boards.js'
import demoSession from '../data/demoSession.json'

const DISCLAIMER = 'Educational simulation only. Not medical advice. Not for clinical decision-making.'

export function getBoard(id) {
  return BOARDS.find((b) => b.id === id) || BOARDS[0]
}

export async function fetchBoards() {
  try {
    const res = await fetch('/api/boards')
    if (!res.ok) throw new Error('offline')
    return await res.json()
  } catch {
    return BOARDS.map((b) => ({
      id: b.id,
      name: b.name,
      tagline: b.tagline,
      description: b.description,
      output_label: b.output_label,
      panel_size: b.panel.length,
      triage: b.triage,
    }))
  }
}

export function getDemoSession() {
  return demoSession
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

/** Fully client-side mock debate — works on Vercel with no backend. */
export async function runClientMockSession(boardId, caseForm, onEvent) {
  const board = getBoard(boardId)
  const panel = board.panel
  const seeds = SEEDS[boardId] || SEEDS.rounds
  const tests = TESTS[boardId] || []

  onEvent({
    type: 'session_start',
    content: `Opening ${board.name}`,
    data: { board: board.id, board_name: board.name, disclaimer: DISCLAIMER },
  })
  await sleep(200)

  if (board.triage) {
    onEvent({
      type: 'triage',
      content: 'Triage selected the consulting panel.',
      data: { panel },
    })
    await sleep(180)
  }

  onEvent({
    type: 'panel',
    content: panel.map((p) => `${p.name} (${p.specialty})`).join(', '),
    data: { panel },
  })
  await sleep(250)

  let hypotheses = seeds.map(([name, probability]) => ({
    name,
    probability,
    rationale: 'Initial panel framing',
  }))

  for (let turn = 1; turn <= 2; turn += 1) {
    for (let i = 0; i < panel.length; i += 1) {
      const specialist = panel[i]
      const lead = seeds[(turn + i) % seeds.length]
      onEvent({
        type: 'message',
        turn,
        speaker_id: specialist.id,
        speaker_name: specialist.name,
        content: `From a ${specialist.specialty} perspective on turn ${turn}: I am most concerned about ${lead[0]}. We should pressure-test competing explanations against ${caseForm.chief_complaint || caseForm.title || 'the case findings'}.`,
        data: { specialty: specialist.specialty, role: specialist.role },
      })
      await sleep(320)

      if (turn === 1 && tests.length && i % 2 === 0) {
        const test = tests[i % tests.length]
        onEvent({
          type: 'test_order',
          turn,
          speaker_id: specialist.id,
          speaker_name: specialist.name,
          content: `Ordered: ${test}`,
          data: { test },
        })
        await sleep(180)
        onEvent({
          type: 'test_result',
          turn,
          content: LAB_RESULTS[test] || `${test}: result pending — clinically informative`,
          data: { test, result: LAB_RESULTS[test] },
        })
        await sleep(180)
      }

      hypotheses = seeds.map(([name, probability], idx) => ({
        name,
        probability: Math.min(0.92, probability + (idx === (turn + i) % seeds.length ? 0.08 : 0)),
        rationale: `${specialist.specialty} view`,
      }))
      onEvent({
        type: 'differential',
        turn,
        content: 'Differential updated',
        data: { hypotheses },
      })
      await sleep(120)
    }
  }

  const consensus = {
    summary: `${board.name} consensus: leading consideration is ${hypotheses[0].name}. Output focus: ${board.output_label}. ${DISCLAIMER}`,
    recommendations: [
      'Document the multidisciplinary discussion',
      'Complete high-yield pending workup',
      'Reconvene if new data changes the lead diagnosis',
    ],
    hypotheses,
    dissent: ['Minority view: keep broader differential open until definitive testing returns'],
    output_label: board.output_label,
  }

  onEvent({
    type: 'consensus',
    speaker_id: 'attending',
    speaker_name: 'Attending Moderator',
    content: consensus.summary,
    data: consensus,
  })
  await sleep(150)
  onEvent({
    type: 'session_end',
    content: 'Session complete',
    data: { disclaimer: DISCLAIMER },
  })
}

export async function replayDemo(onEvent, { delay = 280 } = {}) {
  const data = getDemoSession()
  for (const ev of data.events || []) {
    onEvent(ev)
    await sleep(delay)
  }
  return data
}
