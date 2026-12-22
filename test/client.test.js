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
const { summarize, groupRows } = new Function(`${source.slice(start, end)}; return { summarize, groupRows }`)()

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
