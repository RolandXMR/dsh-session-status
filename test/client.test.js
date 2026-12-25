/** Ordering and grouping checks for the sidebar status sections. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// The plugin ships as one browser bundle, so the pure helpers are read out of
// client.js instead of imported: they sit between summarize() and the hook that
// memoizes them.
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const start = source.indexOf('    function summarize(')
const end = source.indexOf('    function useStatusSummary(')
if (start === -1 || end === -1 || end < start) throw new Error('cannot locate the status helpers in client.js')
const {
  summarize, groupRows, createRunClock, elapsedParts, formatElapsed, formatAgo, rowLabel,
  openTurnStart, preferRunStart, refreshLoggedStarts, loggedStarts, loggedReadAt,
  modelNameMap,
} = new Function(
  `${source.slice(start, end)}; return { summarize, groupRows, createRunClock, elapsedParts, formatElapsed, formatAgo, rowLabel, openTurnStart, preferRunStart, refreshLoggedStarts, loggedStarts, loggedReadAt, modelNameMap }`,
)()

const catalog = {
  phase: 'ready',
  ids: ['a1', 'a2', 'a3', 'b1', 'b2', 'loose', 'archived', 'child', 'side', 'draft'],
  byId: {
    a1: { id: 'a1', updatedAt: 100, displayTitle: 'A1' },
    a2: { id: 'a2', updatedAt: 300, displayTitle: 'A2' },
    a3: { id: 'a3', updatedAt: 200, displayTitle: 'A3' },
    b1: { id: 'b1', updatedAt: 500, displayTitle: 'B1' },
    b2: { id: 'b2', updatedAt: 400, displayTitle: 'B2' },
    loose: { id: 'loose', updatedAt: 50, displayTitle: 'Loose' },
    archived: { id: 'archived', updatedAt: 900, displayTitle: 'Archived' },
    child: { id: 'child', updatedAt: 950, displayTitle: 'Child', origin: 'subagent' },
    side: { id: 'side', updatedAt: 960, displayTitle: 'Side', origin: 'side' },
    draft: { id: 'draft', updatedAt: 970, displayTitle: 'Draft', blank: true },
  },
  projectionsBySession: {},
}
const statuses = new Map([
  ['a3', { running: true }],
  ['b2', { pendingInteraction: { kind: 'approval' } }],
  ['loose', { completionFailed: true, completionUnread: true }],
])
const workspaces = [
  { workspaceId: 'ws-a', title: 'Alpha', path: '/alpha', sessionIds: ['a1', 'a2', 'a3', 'archived'] },
  { workspaceId: 'ws-empty', title: 'Empty', path: '/empty', sessionIds: [] },
  { workspaceId: 'ws-b', title: '', path: '/beta', sessionIds: ['b1', 'b2'] },
]

test('summarize keeps one ranked row per top-level session', () => {
  const { rows, counts } = summarize(catalog, statuses, ['archived'])
  assert.deepEqual(rows.map(row => row.id), ['b1', 'b2', 'a2', 'a3', 'a1', 'loose'])
  assert.deepEqual(rows.map(row => row.kind), ['idle', 'pending', 'idle', 'running', 'idle', 'fail'])
  assert.deepEqual(counts, { all: 6, running: 1, pending: 1, unread: 0, fail: 1, idle: 3 })
})

test('groupRows orders sections by workspace and drops empty ones', () => {
  const { rows } = summarize(catalog, statuses, ['archived'])
  const groups = groupRows(rows, workspaces, [])
  assert.deepEqual(groups.map(group => group.key), ['ws-a', 'ws-b', ''])
  assert.deepEqual(groups[0].rows.map(row => row.id), ['a2', 'a3', 'a1'])
  assert.deepEqual(groups[1].rows.map(row => row.id), ['b1', 'b2'])
  assert.deepEqual(groups[2].rows.map(row => row.id), ['loose'])
})

test('groupRows labels a workspace without a title by its path', () => {
  const { rows } = summarize(catalog, statuses, ['archived'])
  const groups = groupRows(rows, workspaces, [])
  assert.equal(groups[0].label, 'Alpha')
  assert.equal(groups[1].label, '/beta')
  assert.equal(groups[2].label, '')
})

test('groupRows leads each section with pinned rows, newest first', () => {
  const { rows } = summarize(catalog, statuses, ['archived'])
  const groups = groupRows(rows, workspaces, ['a1', 'b2'])
  assert.deepEqual(groups[0].rows.map(row => row.id), ['a1', 'a2', 'a3'])
  assert.deepEqual(groups[1].rows.map(row => row.id), ['b2', 'b1'])
})

test('groupRows breaks equal activity by session id', () => {
  const tied = [
    { id: 'z', kind: 'idle', title: 'Z', updatedAt: 700 },
    { id: 'm', kind: 'idle', title: 'M', updatedAt: 700 },
  ]
  assert.deepEqual(groupRows(tied, [], []).map(group => group.rows.map(row => row.id)), [['m', 'z']])
})

test('groupRows falls back to one ungrouped section without workspaces', () => {
  const rows = [{ id: 'x', kind: 'idle', title: 'X', updatedAt: 1 }]
  assert.deepEqual(groupRows(rows, [], []).map(group => group.key), [''])
})

// Elapsed time: the status snapshot only reports a boolean, so the plugin times
// each run itself, and only ever claims a lower bound for a run it did not see
// begin.
const runningCatalog = {
  phase: 'ready',
  ids: ['parent', 'solo', 'stopped', 'old'],
  byId: {
    parent: { id: 'parent', updatedAt: 10, displayTitle: 'Parent' },
    solo: { id: 'solo', updatedAt: 20, displayTitle: 'Solo' },
    stopped: { id: 'stopped', updatedAt: 30, displayTitle: 'Stopped' },
    old: { id: 'old', updatedAt: 40, displayTitle: 'Old', running: true },
  },
  projectionsBySession: {
    parent: { values: { subagentCatalog: [{ id: 'kid' }, { id: 'idle-kid' }] } },
  },
}

test('a start is recorded once for a run the clock watched begin', () => {
  const run = createRunClock()
  run.reconcile(new Map([['other', { running: false }]]), 0)
  run.reconcile(new Map([['solo', { running: true }]]), 1_000)
  run.reconcile(new Map([['solo', { running: true }]]), 5_000)
  assert.deepEqual(run.since('solo', []), { since: 1_000, atLeast: false }, 'a later snapshot keeps the first start')
  run.reconcile(new Map([['solo', { running: false }]]), 6_000)
  assert.deepEqual(run.since('solo', []), { since: undefined, atLeast: false }, 'a finished run is dropped')
})

test('a run already going at first sight keeps a lower bound', () => {
  const run = createRunClock()
  run.reconcile(new Map([['solo', { running: true }]]), 100)
  assert.deepEqual(run.since('solo', []), { since: 100, atLeast: true }, 'the mount time is only a floor')
  run.reconcile(new Map([['solo', { running: false }]]), 200)
  run.reconcile(new Map([['solo', { running: true }]]), 300)
  assert.deepEqual(run.since('solo', []), { since: 300, atLeast: false }, 'the next run is timed exactly')
})

test('summarize dates a running row from the earliest running agent', () => {
  const run = createRunClock()
  run.reconcile(new Map([['parent', { running: false }]]), 0)
  const live = new Map([
    ['parent', { running: false }],
    ['kid', { running: true }],
    ['solo', { running: true }],
  ])
  run.reconcile(live, 900)
  const { rows } = summarize(runningCatalog, live, [], run)
  const row = id => rows.find(candidate => candidate.id === id)
  assert.equal(row('solo').kind, 'running')
  assert.equal(row('solo').since, 900)
  assert.equal(row('solo').atLeast, false)
  assert.equal(row('parent').kind, 'running', 'a running child makes the parent row running')
  assert.equal(row('parent').since, 900, 'the child start stands in for the parent')
  assert.equal(row('stopped').since, undefined)
  const { runIds } = summarize(runningCatalog, live, [], run)
  assert.deepEqual(runIds.sort(), ['kid', 'old', 'parent', 'solo'], 'each running row and its running children have their logs read')
  assert.equal(summarize(runningCatalog, live, [], run).runIds.includes('stopped'), false, 'a row that is not running is not read')
})

test('summarize marks a run it did not watch begin as a lower bound', () => {
  const run = createRunClock()
  const runningOld = new Map([['old', { running: true }]])
  run.reconcile(runningOld, 500)
  const row = summarize(runningCatalog, runningOld, [], run).rows.find(candidate => candidate.id === 'old')
  assert.equal(row.since, 500)
  assert.equal(row.atLeast, true)
})

test('summarize dates a parent running through a subagent by the child, not its own finished turn', () => {
  const run = createRunClock()
  run.reconcile(new Map(), 0)
  const live = new Map([['parent', { running: false }], ['kid', { running: true }]])
  run.reconcile(live, 1_000)
  loggedStarts.clear()
  loggedStarts.set('parent', 100)
  loggedStarts.set('kid', 900)
  try {
    const row = summarize(runningCatalog, live, [], run).rows.find(candidate => candidate.id === 'parent')
    assert.equal(row.kind, 'running')
    assert.equal(row.since, 900, 'the parent\'s own logged start belongs to its finished turn')
    assert.equal(row.atLeast, false)
  } finally {
    loggedStarts.clear()
  }
})

test('elapsed and ago labels pick the largest whole unit', () => {
  assert.deepEqual(elapsedParts(0), { days: 0, hours: 0, minutes: 0, seconds: 0 })
  assert.deepEqual(elapsedParts(125_900), { days: 0, hours: 0, minutes: 2, seconds: 5 })
  assert.deepEqual(elapsedParts(90_061_000), { days: 1, hours: 1, minutes: 1, seconds: 1 })
  const t = (key, vars) => `${key}(${Object.values(vars ?? {}).join(',')})`
  assert.equal(formatElapsed(9_000, t), 'elapsedSeconds(9)')
  assert.equal(formatElapsed(125_000, t), 'elapsedMinutes(2,5)')
  assert.equal(formatElapsed(3_720_000, t), 'elapsedHours(1,2)')
  assert.equal(formatElapsed(90_000_000, t), 'elapsedDays(1,1)')
  assert.equal(formatAgo(20_000, t), 'agoNow()')
  assert.equal(formatAgo(240_000, t), 'agoMinutes(4)')
  assert.equal(formatAgo(7_200_000, t), 'agoHours(2)')
  assert.equal(formatAgo(180_000_000, t), 'agoDays(2)')
})

test('rowLabel times running rows and leaves idle rows bare', () => {
  const t = (key, vars) => (vars ? `${key}(${Object.values(vars).join(',')})` : key)
  const running = rowLabel({ kind: 'running', title: 'R', updatedAt: 0, since: 1_000 }, 6_000, t)
  assert.equal(running.time.text, 'elapsedSeconds(5)')
  assert.equal(running.title, 'R · running · sinceTitle(elapsedSeconds(5))')
  const bound = rowLabel({ kind: 'running', title: 'R', updatedAt: 0, since: 1_000, atLeast: true }, 6_000, t)
  assert.equal(bound.time.text, 'atLeast(elapsedSeconds(5))')
  assert.equal(bound.title, 'R · running · atLeastTitle(elapsedSeconds(5))')
  const unknown = rowLabel({ kind: 'running', title: 'R', updatedAt: 0 }, 6_000, t)
  assert.equal(unknown.time, undefined, 'a run with no known start shows no time')
  const pending = rowLabel({ kind: 'pending', title: 'P', updatedAt: 6_000 - 120_000 }, 6_000, t)
  assert.equal(pending.time.text, 'agoMinutes(2)')
  assert.equal(pending.title, 'P · pending · lastTitle(agoMinutes(2))')
  assert.equal(rowLabel({ kind: 'idle', title: 'I', updatedAt: 0 }, 6_000, t).time, undefined)
})

test('rowLabel includes the running model in the accessible title', () => {
  const t = (key, vars) => (vars ? `${key}(${Object.values(vars).join(',')})` : key)
  const running = rowLabel({
    kind: 'running', title: 'R', model: 'DeepSeek-V4.1 Flash', updatedAt: 0, since: 1_000,
  }, 6_000, t)
  assert.equal(running.title, 'R · DeepSeek-V4.1 Flash · running · sinceTitle(elapsedSeconds(5))')
})

test('modelNameMap indexes provider model routes by their catalog name', () => {
  const names = modelNameMap({ groups: [
    { id: 'deepseek-account', models: [{ id: 'flash', name: 'DeepSeek-V4.1 Flash' }, { id: 'missing-name' }] },
    { id: 'other', models: [{ id: 'leader', name: 'Leader' }] },
  ] })
  assert.equal(names.get(JSON.stringify(['deepseek-account', 'flash'])), 'DeepSeek-V4.1 Flash')
  assert.equal(names.get(JSON.stringify(['other', 'leader'])), 'Leader')
  assert.equal(names.has(JSON.stringify(['deepseek-account', 'missing-name'])), false)
})

test('summarize shows the model in use on running rows and falls back to its id', () => {
  const catalog = {
    phase: 'ready',
    ids: ['live', 'orphan', 'idle'],
    byId: {
      live: {
        id: 'live', updatedAt: 300, displayTitle: 'Live',
        projectionValues: {
          modelSelection: {
            lastUsed: { provider: 'deepseek-account', model: 'flash' },
            next: { provider: 'deepseek-account', model: 'other' },
          },
        },
      },
      orphan: { id: 'orphan', updatedAt: 200, displayTitle: 'Orphan' },
      idle: {
        id: 'idle', updatedAt: 100, displayTitle: 'Idle',
        projectionValues: { modelSelection: { lastUsed: { provider: 'deepseek-account', model: 'flash' }, next: null } },
      },
    },
    projectionsBySession: {},
  }
  const live = new Map([['live', { running: true }], ['idle', {}]])
  const clock = createRunClock()
  clock.reconcile(new Map(), 0)
  clock.reconcile(live, 1_000)
  const names = modelNameMap({ groups: [
    { id: 'deepseek-account', models: [{ id: 'flash', name: 'DeepSeek-V4.1 Flash' }, { id: 'other', name: 'Other' }] },
  ] })
  const row = summarize(catalog, live, [], clock, names).rows.find(candidate => candidate.id === 'live')
  assert.equal(row.model, 'DeepSeek-V4.1 Flash', 'the model of the last request wins over a next-step switch')
  assert.equal(summarize(catalog, live, [], clock).rows.find(candidate => candidate.id === 'live').model, 'flash')
  assert.equal(summarize(catalog, live, [], clock, names).rows.find(candidate => candidate.id === 'orphan').model, undefined)
  assert.equal(summarize(catalog, live, [], clock, names).rows.find(candidate => candidate.id === 'idle').model, undefined)
})

test('summarize takes a running subagent model when the parent runs only through that child', () => {
  const catalog = {
    phase: 'ready',
    ids: ['parent'],
    byId: { parent: { id: 'parent', updatedAt: 100, displayTitle: 'Parent' } },
    projectionsBySession: {
      parent: { values: { subagentCatalog: [{ id: 'child-a' }, { id: 'child-b' }] } },
      'child-a': { values: { modelSelection: { lastUsed: { provider: 'other', model: 'child-a-model' }, next: null } } },
      'child-b': { values: { modelSelection: { lastUsed: { provider: 'other', model: 'child-b-model' }, next: null } } },
    },
  }
  const names = modelNameMap({ groups: [
    { id: 'other', models: [
      { id: 'child-a-model', name: 'Child A Model' },
      { id: 'child-b-model', name: 'Child B Model' },
      { id: 'parent-model', name: 'Parent Model' },
    ] },
  ] })
  const childOnly = new Map([['parent', { running: false }], ['child-a', { running: true }]])
  const clock = createRunClock()
  clock.reconcile(new Map(), 0)
  clock.reconcile(childOnly, 1_000)
  assert.equal(summarize(catalog, childOnly, [], clock, names).rows[0].model, 'Child A Model')

  const parentAlsoRuns = {
    ...catalog,
    projectionsBySession: {
      ...catalog.projectionsBySession,
      parent: {
        values: {
          ...catalog.projectionsBySession.parent.values,
          modelSelection: { lastUsed: { provider: 'other', model: 'parent-model' }, next: null },
        },
      },
    },
  }
  const both = new Map([['parent', { running: true }], ['child-a', { running: true }]])
  assert.equal(summarize(parentAlsoRuns, both, [], clock, names).rows[0].model, 'Parent Model')
})
test('openTurnStart reads the turn that is still open', () => {
  const page = (...events) => events.map(([type, time]) => ({ event: { type, time } }))
  assert.equal(
    openTurnStart(page(['turn/start', 10], ['step/start', 11], ['turn/end', 12], ['turn/start', 20], ['step/start', 21])),
    20,
    'the newest turn has no end yet',
  )
  assert.equal(openTurnStart(page(['turn/start', 10], ['turn/end', 12])), undefined, 'a closed turn is not the running one')
  assert.equal(openTurnStart([]), undefined)
})

test('preferRunStart keeps newer watched evidence over a logged start', () => {
  assert.deepEqual(preferRunStart({ since: 50, atLeast: false }, undefined), { since: 50, atLeast: false })
  assert.deepEqual(preferRunStart({ since: 10, atLeast: true }, 4), { since: 4, atLeast: false }, 'a logged start replaces the mount-time floor')
  assert.deepEqual(preferRunStart({ since: 50, atLeast: false }, 4), { since: 50, atLeast: false }, 'a watched start that began later wins')
  assert.deepEqual(preferRunStart({ since: undefined, atLeast: false }, 4), { since: 4, atLeast: false })
})
const settle = () => new Promise(resolve => setTimeout(resolve, 0))

test('refreshLoggedStarts stores the open turn start of each running session', async () => {
  loggedStarts.set('stale', 1)
  loggedReadAt.clear()
  const asked = []
  const session = {
    async page(request) {
      asked.push(request)
      return { ok: true, value: { records: [{ event: { type: 'turn/start', time: 777 } }] } }
    },
  }
  refreshLoggedStarts(['s1'], session)
  await settle()
  assert.deepEqual(asked.map(request => request.address.sessionId), ['s1'])
  assert.equal(loggedStarts.get('s1'), 777)
  assert.equal(loggedStarts.has('stale'), false, 'sessions that stopped running are dropped')
  assert.equal(loggedReadAt.has('stale'), false, 'a dropped session also drops its read record')
  // A page aligned to one message stops before the turn/start of the turn it
  // lands in, so the request has to be wide enough to cross a Turn start.
  const [request] = asked
  assert.ok(request.turnWindow.minTurns >= 1, 'the page must cross the open Turn start')
  assert.ok(request.turnWindow.minMessages <= request.maxMessages, 'turnWindow cannot ask for more messages than the page holds')
})

test('refreshLoggedStarts reuses a fresh read and re-asks once it goes stale', async () => {
  loggedStarts.clear()
  loggedReadAt.clear()
  let calls = 0
  const session = {
    async page() {
      calls += 1
      return { ok: true, value: { records: [{ event: { type: 'turn/start', time: 900 } }] } }
    },
  }
  refreshLoggedStarts(['s1'], session)
  await settle()
  refreshLoggedStarts(['s1'], session)
  await settle()
  assert.equal(calls, 1, 'a fresh read answers again without asking the Host')
  loggedReadAt.set('s1', Date.now() - 60_000)
  refreshLoggedStarts(['s1'], session)
  await settle()
  assert.equal(calls, 2, 'a stale read asks the Host again, since a Turn may have turned over')
})

test('refreshLoggedStarts leaves a failed read unrecorded so it can be retried', async () => {
  loggedStarts.clear()
  loggedReadAt.clear()
  let calls = 0
  const session = { page: async () => { calls += 1; return { ok: false, error: { code: 'denied' } } } }
  refreshLoggedStarts(['s2'], session)
  await settle()
  refreshLoggedStarts(['s2'], session)
  await settle()
  assert.equal(calls, 2, 'a failure is not remembered as an answer')
  assert.equal(loggedReadAt.has('s2'), false)
})

test('refreshLoggedStarts ignores closed turns', async () => {
  loggedStarts.clear()
  loggedReadAt.clear()
  const closed = { page: async () => ({ ok: true, value: { records: [{ event: { type: 'turn/start', time: 5 } }, { event: { type: 'turn/end', time: 9 } }] } }) }
  refreshLoggedStarts(['s3'], closed)
  await settle()
  assert.equal(loggedStarts.size, 0)
})

test('refreshLoggedStarts recovers when the page call throws synchronously', async () => {
  loggedStarts.clear()
  loggedReadAt.clear()
  let calls = 0
  const throwing = {
    page() {
      calls += 1
      throw new Error('host not ready')
    },
  }
  refreshLoggedStarts(['s4'], throwing)
  await settle()
  refreshLoggedStarts(['s4'], throwing)
  await settle()
  assert.equal(calls, 2, 'a synchronous failure must not leave the session marked in flight')
})
