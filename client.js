window.__ModuleLoader__.load({
  id: 'dsh-session-status',
  factory(require) {
    const { createElement: h, Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } = require('react')
    const { createPortal } = require('react-dom')
    const section = 'conversation.session.panel.section'
    const sidebarFooter = 'sidebar.footer.action'
    const workspaceHeader = '[data-sidebar-workspace-header]'
    const workspaceList = '[data-sidebar-list-area]'
    const namespace = 'sessionStatusPanel'
    const pageSize = 5
    const kinds = ['running', 'pending', 'unread', 'fail', 'idle']
    const icons = {
      running: 'M2 8h3l2-4 2 8 2-4h3',
      pending: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM8 4.5V8l2.1 1.3',
      unread: 'M2 5h12v8H2zM2 5l6 4 6-4',
      fail: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM8 4.5v4m0 2.5h.01',
      idle: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM6.5 6v4m3-4v4',
      chevron: 'm4.5 6.5 3.5 3.5 3.5-3.5',
      folderClosed: 'M2 5.2c0-.66.54-1.2 1.2-1.2h2.6l1.2 1.5h4.8c.66 0 1.2.54 1.2 1.2v4.1c0 .66-.54 1.2-1.2 1.2H3.2A1.2 1.2 0 0 1 2 10.8V5.2Z',
      folderOpen: 'M2 6.2v-1c0-.66.54-1.2 1.2-1.2h2.6l1.2 1.5h4.6c.6 0 1.1.44 1.18 1.03M2 6.2h10.85c.73 0 1.26.7 1.08 1.4l-.75 3.1a1.2 1.2 0 0 1-1.17.9H3.2A1.2 1.2 0 0 1 2 10.4V6.2Z',
      arrow: 'm6 4.5 3.5 3.5-3.5 3.5',
    }
    const messages = {
      en: {
        title: 'Status', all: 'All', running: 'Running', pending: 'Pending',
        sidebar: 'Session status', backToWorkspaces: 'Back to workspace list',
        unread: 'Unread', fail: 'Failed', idle: 'Idle', filter: 'Filter by status',
        loading: 'Loading sessions…', empty: 'No sessions in this view.',
        more: 'Show more sessions', less: 'Show fewer sessions', ungrouped: 'Ungrouped',
        showMore: 'Show {count} more sessions',
        sinceTitle: 'Running for {time}', atLeastTitle: 'Running for at least {time}',
        atLeast: '≥ {time}', lastTitle: 'Last message {time} ago',
        elapsedSeconds: '{seconds}s', elapsedMinutes: '{minutes}m {seconds}s',
        elapsedHours: '{hours}h {minutes}m', elapsedDays: '{days}d {hours}h',
        agoNow: 'now', agoMinutes: '{minutes}m ago', agoHours: '{hours}h ago', agoDays: '{days}d ago',
      },
      zh: {
        title: 'Status', all: '全部', running: '进行中', pending: '待处理',
        sidebar: '会话状态', backToWorkspaces: '返回工作区列表',
        unread: '未读', fail: '失败', idle: '空闲', filter: '按状态筛选',
        loading: '正在加载会话…', empty: '此视图暂无会话。',
        more: '显示更多会话', less: '收起会话列表', ungrouped: '未分组',
        showMore: '显示另外 {count} 个会话',
        sinceTitle: '已运行 {time}', atLeastTitle: '已运行至少 {time}',
        atLeast: '≥ {time}', lastTitle: '上次发言 {time}前',
        elapsedSeconds: '{seconds}秒', elapsedMinutes: '{minutes}分{seconds}秒',
        elapsedHours: '{hours}小时{minutes}分', elapsedDays: '{days}天{hours}小时',
        agoNow: '刚刚', agoMinutes: '{minutes}分前', agoHours: '{hours}小时前', agoDays: '{days}天前',
      },
    }

    const styles = `
      .dss {
        color: var(--dsw-alias-label-primary);
        display: grid;
        gap: 8px;
        min-width: 0;
      }
      .dss [data-kind="running"] { --dss-tone: #3080ff; }
      .dss [data-kind="pending"] { --dss-tone: #f59e0b; }
      .dss [data-kind="unread"] { --dss-tone: #00b785; }
      .dss [data-kind="fail"] { --dss-tone: #ed505d; }
      .dss [data-kind="idle"] { --dss-tone: #8390a4; }
      .dss [data-kind="all"], .dss-sidebar-toggle[data-kind="all"] { --dss-tone: #7960ed; }
      .dss {
        --dss-wash: 8%;
        --dss-hover: 13%;
        --dss-selected: 19%;
        --dss-edge: 38%;
      }
      [data-ds-dark-theme] .dss {
        --dss-wash: 14%;
        --dss-hover: 20%;
        --dss-selected: 26%;
        --dss-edge: 54%;
      }
      .dss button { font: inherit; cursor: pointer; }
      .dss button:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dss-filters {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }
      .dss .dss-filter {
        display: grid;
        grid-template-columns: 12px minmax(0, 1fr) auto;
        align-items: center;
        gap: 2px;
        min-width: 0;
        min-height: 30px;
        padding: 3px 4px;
        border: 1px solid color-mix(in srgb, var(--dss-tone) var(--dss-edge), transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--dss-tone) var(--dss-wash), transparent);
        color: inherit;
        text-align: start;
        font-size: 11px;
        line-height: 1.2;
      }
      .dss .dss-filter:hover {
        border-color: var(--dss-tone);
        background: color-mix(in srgb, var(--dss-tone) var(--dss-hover), transparent);
      }
      .dss .dss-filter[aria-pressed="true"] {
        border-color: var(--dss-tone);
        background: color-mix(in srgb, var(--dss-tone) var(--dss-selected), transparent);
        box-shadow: inset 2px 0 var(--dss-tone);
        font-weight: 600;
      }
      .dss-filter svg { width: 12px; height: 12px; }
      .dss-filter svg, .dss-row-icon {
        color: color-mix(in srgb, var(--dss-tone) 62%, var(--dsw-alias-label-primary));
        flex: none;
      }
      .dss-filter-label, .dss-title {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .dss-title { line-height: 20px; }
      .dss-row-text {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-width: 0;
      }
      .dss-model {
        min-width: 0;
        overflow: hidden;
        color: var(--dsw-alias-label-tertiary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dss-count {
        padding: 1px 2px;
        border-radius: 5px;
        background: color-mix(in srgb, currentColor 6%, transparent);
        font-variant-numeric: tabular-nums;
        font-weight: 600;
      }
      .dss-time {
        flex: none;
        margin-inline-start: auto;
        padding-inline-start: 4px;
        color: var(--dsw-alias-label-tertiary);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        line-height: 20px;
        white-space: nowrap;
      }
      .dss-time[data-kind="running"] {
        color: color-mix(in srgb, var(--dss-tone) 68%, var(--dsw-alias-label-secondary));
      }
      .dss-panel .dss-filter-picker {
        justify-self: start;
        max-inline-size: calc(100% - 12px);
        margin-inline: 6px;
      }
      .dss-panel .dss-filter-trigger {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 26px;
        max-inline-size: 100%;
        padding: 2px 6px;
        border: 1px solid color-mix(in srgb, var(--dss-tone) var(--dss-edge), transparent);
        border-radius: var(--dsw-radius-sm);
        background: color-mix(in srgb, var(--dss-tone) var(--dss-wash), transparent);
        color: inherit;
        font-size: 12px;
      }
      .dss-filter-trigger > .dss-filter-label,
      .dss-filter-popup .dss-filter[aria-pressed="true"] > .dss-filter-label {
        font-weight: 700;
      }
      .dss-panel .dss-filter-trigger:hover,
      .dss-filter-picker:has(> .dss-filter-popup:popover-open) > .dss-filter-trigger {
        border-color: var(--dss-tone);
        background: color-mix(in srgb, var(--dss-tone) var(--dss-hover), transparent);
      }
      .dss-filter-chevron {
        display: inline-flex;
        color: var(--dsw-alias-label-secondary);
      }
      .dss-filter-picker:has(> .dss-filter-popup:popover-open) .dss-filter-chevron {
        transform: rotate(180deg);
      }
      .dss-filter-popup {
        --dss-popup-width: min(224px, calc(100vw - 16px));
        box-sizing: border-box;
        inline-size: var(--dss-popup-width);
        max-block-size: calc(100dvh - 16px);
        overflow: auto;
        padding: 8px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: var(--dsw-radius-lg);
        background: var(--dsw-alias-bg-layer-1);
        color: inherit;
        box-shadow: var(--dsw-elevation-panel);
        pointer-events: none;
      }
      .dss-filter-popup:popover-open { pointer-events: auto; }
      @supports (top: anchor(bottom)) {
        .dss-filter-trigger { anchor-name: var(--dss-filter-anchor); }
        .dss-filter-popup {
          inset: auto;
          margin: 0;
          position-anchor: var(--dss-filter-anchor);
          inset-block-start: calc(anchor(end) + 4px);
          inset-inline-start: clamp(8px, anchor(start), calc(100% - var(--dss-popup-width) - 8px));
          position-try-fallbacks: flip-block, --dss-filter-center;
          position-visibility: anchors-visible;
        }
        @position-try --dss-filter-center {
          inset-block: 8px;
          margin-block: auto;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .dss-filter-chevron { transition: transform 150ms ease-out; }
        .dss-filter-popup {
          opacity: 0;
          transform: scale(.98);
          transform-origin: 12px 0;
          transition: opacity 100ms ease-in, transform 100ms ease-in,
            display 100ms allow-discrete, overlay 100ms allow-discrete;
        }
        .dss-filter-popup:popover-open {
          opacity: 1;
          transform: none;
          transition-duration: 150ms;
          transition-timing-function: cubic-bezier(.2, .75, .25, 1);
        }
        @starting-style {
          .dss-filter-popup:popover-open { opacity: 0; transform: scale(.98); }
        }
      }
      .dss-filter-popup .dss-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
      .dss .dss-filter-popup .dss-filter {
        gap: 5px;
        min-height: 32px;
        padding: 3px 6px;
        font-size: 12px;
      }
      .dss .dss-filter-popup .dss-filter:focus-visible {
        outline-offset: -2px;
      }
      .dss-list { list-style: none; padding: 0; margin: 0; min-width: 0; }
      .dss-list li { min-width: 0; }
      .dss .dss-more {
        justify-self: start;
        border: 0;
        background: transparent;
        padding: 3px 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .dss-more:hover { text-decoration: underline; }
      .dss-message {
        margin: 2px 4px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      button.dss-sidebar-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 0;
        border-radius: var(--dsw-radius-sm);
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      button.dss-sidebar-toggle:hover {
        background: var(--dsw-alias-interactive-bg-hover);
      }
      button.dss-sidebar-toggle[aria-expanded="true"] {
        background: color-mix(in srgb, var(--dss-tone) 16%, transparent);
        color: color-mix(in srgb, var(--dss-tone) 80%, var(--dsw-alias-label-primary));
      }
      button.dss-sidebar-toggle:focus-visible {
        outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: -2px;
      }
      ${workspaceHeader}:has(> .dss-sidebar-toggle) > span:first-child {
        min-width: 0;
        flex-shrink: 1;
        text-overflow: ellipsis;
      }
      ${workspaceHeader}:has(input[tabindex="0"]) > .dss-sidebar-toggle,
      ${workspaceHeader}:has(input[tabindex="0"]) ~ ${workspaceList} > .dss-sidebar,
      ${workspaceHeader}:not(:has(input[tabindex="0"])) ~ ${workspaceList}:has(> .dss-sidebar) > :not(.dss-sidebar) {
        display: none;
      }
      .dss-sidebar {
        padding: 4px var(--dsh-sidebar-inline-padding, 8px) 16px;
        box-sizing: border-box;
      }
      .dss .dss-sidebar-row {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-height: 32px;
        padding: 3px 6px;
        border: 0;
        border-radius: var(--dsw-radius-md);
        background: transparent;
        color: inherit;
        text-align: start;
      }
      .dss-sidebar-row:hover {
        background: color-mix(in srgb, var(--dss-tone) 13%, transparent);
      }
      .dss .dss-sidebar-row:focus-visible { outline-offset: -2px; }
      .dss-groups { display: grid; gap: 10px; }
      .dss .dss-group-head {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-height: 32px;
        padding: 0 6px;
        border: 0;
        border-radius: var(--dsw-radius-md);
        background: transparent;
        color: var(--dsw-alias-label-primary);
        text-align: start;
      }
      .dss .dss-group-head:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .dss-group-icon, .dss-group-arrow {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 20px;
        color: var(--dsw-alias-label-secondary);
      }
      .dss-group-arrow { display: none; color: var(--dsw-alias-label-tertiary); }
      .dss-group-arrow svg { transform: rotate(90deg); transition: transform 150ms ease; }
      .dss-group-head[aria-expanded="false"] .dss-group-icon { display: none; }
      .dss-group-head[aria-expanded="false"] .dss-group-arrow { display: inline-flex; }
      .dss-group-head[aria-expanded="false"] .dss-group-arrow svg { transform: none; }
      @media (hover: hover) {
        .dss-group-head:hover .dss-group-icon { display: none; }
        .dss-group-head:hover .dss-group-arrow { display: inline-flex; }
      }
      .dss-group-title {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .dss-group-count {
        flex: none;
        padding: 0 4px;
        border-radius: 5px;
        background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        font-weight: 600;
      }
      .dss-sidebar .dss-row-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 20px;
      }
      .dss .dss-sidebar-row:has(.dss-model) {
        align-items: flex-start;
        padding-block: 4px;
      }
      .dss-sidebar .dss-model {
        font-size: 11px;
        line-height: 15px;
      }
      .dss-group .dss-list { padding-block: 2px; }
      .dss-group .dss-more { margin-inline-start: 26px; }
      .dss-group-body {
        display: grid;
        grid-template-rows: 0fr;
        opacity: 0;
      }
      .dss-group-body[data-open="true"] { grid-template-rows: 1fr; opacity: 1; }
      .dss-group-body > .dss-group-inner { overflow: hidden; min-height: 0; }
      @media (prefers-reduced-motion: no-preference) {
        .dss { --dss-ease: cubic-bezier(.2, .75, .25, 1); }
        .dss .dss-filter,
        .dss .dss-group-head,
        .dss .dss-sidebar-row,
        .dss .dss-more,
        .dss-sidebar-toggle {
          transition: background-color 120ms ease, border-color 120ms ease,
            box-shadow 120ms ease, color 120ms ease, transform 120ms ease;
        }
        .dss .dss-filter:active, .dss .dss-sidebar-row:active { transform: scale(.985); }
        .dss-group-body {
          transition: grid-template-rows 180ms var(--dss-ease), opacity 120ms ease;
        }
        .dss-sidebar, .dss-panel { animation: dss-enter 180ms var(--dss-ease) both; }
        .dss-sidebar .dss-list li { animation: dss-row 140ms var(--dss-ease) both; }
      }
      @keyframes dss-enter {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: none; }
      }
      @keyframes dss-row {
        from { opacity: 0; transform: translateY(2px); }
        to { opacity: 1; transform: none; }
      }
    `

    function Icon({ kind, size = 16 }) {
      const path = icons[kind] ?? 'M2 3.5h12M2 8h12M2 12.5h12'
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: path }))
    }

    function summarize(catalog, statuses, archivedIds, clock = runClock, names) {
      const archived = new Set(archivedIds)
      const counts = { all: 0, running: 0, pending: 0, unread: 0, fail: 0, idle: 0 }
      const rows = []
      const runIds = new Set()
      for (const id of catalog.ids) {
        const row = catalog.byId[id]
        if (row.blank || archived.has(id) || row.origin === 'subagent' || row.origin === 'side') continue
        const status = statuses.get(id)
        const children = catalog.projectionsBySession[id]?.values.subagentCatalog
        const childRuns = (children ?? []).filter(
          child => statuses.get(child.id)?.running ?? catalog.byId[child.id]?.running,
        )
        const selfRunning = status?.running ?? row.running
        const running = selfRunning || childRuns.length > 0
        const timing = running
          ? preferRunStart(clock.since(id, childRuns), loggedStartOf(id, childRuns, selfRunning))
          : NO_RUN
        const kind = status?.pendingInteraction ? 'pending'
          : running ? 'running'
          : status?.completionFailed ? 'fail'
          : status?.completionUnread ? 'unread'
          : 'idle'
        const model = kind === 'running'
          ? runningModelName(catalog, id, childRuns, selfRunning, names)
          : undefined
        rows.push({
          id, kind, title: row.displayTitle, updatedAt: row.updatedAt,
          since: timing.since, atLeast: timing.atLeast,
          ...(model === undefined ? {} : { model }),
        })
        counts[kind] += 1
        // Only a running row shows a run time, and a parent row runs when a
        // child does, so both agents' starts are worth reading from their logs.
        if (kind === 'running') {
          runIds.add(id)
          for (const child of childRuns) runIds.add(child.id)
        }
      }
      counts.all = rows.length
      rows.sort((a, b) => b.updatedAt - a.updatedAt)
      return { rows, counts, runIds: [...runIds] }
    }

    /**
     * Split matching rows into one section per Workspace, in the workspace
     * list's own order. Membership comes from the Workspace snapshot, so a
     * session belongs to the section DSH groups it under; sessions outside
     * every workspace trail in a final ungrouped section. Inside a section
     * pinned rows lead, then the rest by latest activity, matching the
     * workspace browser's default order.
     */
    function groupRows(rows, workspaces, pinnedIds) {
      const pinned = new Set(pinnedIds)
      const known = new Set(rows.map(row => row.id))
      const ordered = [...rows].sort((a, b) => (b.updatedAt - a.updatedAt) || (a.id < b.id ? -1 : 1))
      const leading = list => [...list.filter(row => pinned.has(row.id)), ...list.filter(row => !pinned.has(row.id))]
      const placed = new Set()
      const groups = []
      for (const workspace of workspaces) {
        const members = new Set()
        for (const id of workspace.sessionIds) {
          if (placed.has(id) || !known.has(id)) continue
          placed.add(id)
          members.add(id)
        }
        if (members.size === 0) continue
        groups.push({
          key: workspace.workspaceId,
          label: workspace.title === '' ? workspace.path : workspace.title,
          rows: leading(ordered.filter(row => members.has(row.id))),
        })
      }
      const loose = ordered.filter(row => !placed.has(row.id))
      if (loose.length > 0) groups.push({ key: '', label: '', rows: leading(loose) })
      return groups
    }

    /**
     * The status snapshot carries a run boolean only, so this clock knows a
     * start just when it watched the run begin (summarize prefers an open
     * turn's logged start on top of it). Runs already going when the view first
     * subscribed keep that moment as a lower bound and are labelled as such
     * instead of inventing a start.
     */
    const NO_RUN = { since: undefined, atLeast: false }

    function createRunClock() {
      const starts = new Map()
      const watched = new Map()
      const known = list => list.filter(start => typeof start === 'number')
      let primed = false
      return {
        reconcile(statuses, now = Date.now()) {
          const running = new Set()
          for (const [id, status] of statuses) if (status?.running === true) running.add(id)
          if (!primed && statuses.size > 0) {
            primed = true
            for (const id of running) watched.set(id, now)
          }
          for (const id of running) if (!starts.has(id) && !watched.has(id)) starts.set(id, now)
          for (const id of [...starts.keys()]) if (!running.has(id)) starts.delete(id)
          for (const id of [...watched.keys()]) if (!running.has(id)) watched.delete(id)
        },
        // A row runs when its own agent or a direct subagent does, so the
        // earliest known start of the agent and its running children wins.
        since(id, childRuns) {
          const found = known([starts.get(id), ...childRuns.map(child => starts.get(child.id))])
          if (found.length > 0) return { since: Math.min(...found), atLeast: false }
          const bounds = known([watched.get(id), ...childRuns.map(child => watched.get(child.id))])
          if (bounds.length > 0) return { since: Math.min(...bounds), atLeast: true }
          return NO_RUN
        },
      }
    }

    const runClock = createRunClock()

    // A Session's log holds the moment its open turn began, and the newest
    // history page carries that event, so a running Session's start can be read
    // back instead of guessed — the same value the chat's own run counter shows.
    const loggedStarts = new Map()
    const loggedListeners = new Set()
    const loggedInFlight = new Set()
    const loggedReadAt = new Map()
    let remoteSession
    // Ask for a page wide enough to cross a Turn start: a message-aligned page of
    // one message stops before the turn/start event that precedes it, and
    // turnWindow's minimums may not exceed maxMessages.
    const pageRequest = () => ({
      maxMessages: 500,
      turnWindow: { minMessages: 50, minTurns: 2 },
    })
    // A read is reused for a while, so toggling a view does not re-read, but a
    // view opened later does, because a Turn may have turned over unwatched.
    const readFreshMs = 15_000
    // One retry covers a read that raced the Host becoming ready.
    const retryDelay = 5_000

    function notifyLogged() {
      for (const listener of [...loggedListeners]) listener()
    }

    // The open turn is a start with no later end; a start followed by an end
    // belongs to a turn that already finished.
    function openTurnStart(records) {
      let start
      for (const record of records ?? []) {
        const event = record?.event
        if (event?.type === 'turn/start') start = event.time
        else if (event?.type === 'turn/end') start = undefined
      }
      return start
    }

    function loggedStartOf(id, childRuns, selfRunning) {
      // A row's own logged start only counts while its own agent runs; a parent
      // running through a subagent must not inherit its own finished turn's start.
      const found = [
        ...(selfRunning ? [loggedStarts.get(id)] : []),
        ...childRuns.map(child => loggedStarts.get(child.id)),
      ]
        .filter(time => typeof time === 'number')
      return found.length > 0 ? Math.min(...found) : undefined
    }

    // A watched start is newer evidence than a logged one, so it wins; a logged
    // start beats the mount-time lower bound it replaces.
    function preferRunStart(timing, logged) {
      if (logged === undefined) return timing
      if (timing.atLeast || timing.since === undefined || logged > timing.since) {
        return { since: logged, atLeast: false }
      }
      return timing
    }

    // Read each running Session's open turn start once and reuse it while it is
    // fresh; a read that learned something re-renders the views, a failed one is
    // left unrecorded so the retry can ask again.
    function refreshLoggedStarts(ids, session = remoteSession) {
      if (typeof session?.page !== 'function') return
      const wanted = new Set(ids)
      for (const id of [...loggedStarts.keys()]) if (!wanted.has(id)) loggedStarts.delete(id)
      for (const id of [...loggedReadAt.keys()]) if (!wanted.has(id)) loggedReadAt.delete(id)
      const now = Date.now()
      for (const id of wanted) {
        if (loggedInFlight.has(id)) continue
        const readAt = loggedReadAt.get(id)
        if (readAt !== undefined && now - readAt < readFreshMs) continue
        loggedInFlight.add(id)
        const request = { address: { kind: 'session', sessionId: id }, ...pageRequest() }
        let learned = false
        Promise.resolve()
          .then(() => session.page(request, new AbortController().signal))
          .then(result => {
            if (result?.ok !== true) return
            loggedReadAt.set(id, Date.now())
            const start = openTurnStart(result.value?.records)
            if (start === undefined || loggedStarts.get(id) === start) return
            loggedStarts.set(id, start)
            learned = true
          })
          .catch(() => {})
          .finally(() => {
            loggedInFlight.delete(id)
            if (learned) notifyLogged()
          })
      }
    }

    function elapsedParts(ms) {
      const total = Math.max(0, Math.floor(ms / 1000))
      const totalMinutes = Math.floor(total / 60)
      const totalHours = Math.floor(totalMinutes / 60)
      return {
        days: Math.floor(totalHours / 24),
        hours: totalHours % 24,
        minutes: totalMinutes % 60,
        seconds: total % 60,
      }
    }

    function formatElapsed(ms, t) {
      const { days, hours, minutes, seconds } = elapsedParts(ms)
      if (days > 0) return t('elapsedDays', { days, hours })
      if (hours > 0) return t('elapsedHours', { hours, minutes })
      if (minutes > 0) return t('elapsedMinutes', { minutes, seconds })
      return t('elapsedSeconds', { seconds })
    }

    function formatAgo(ms, t) {
      const { days, hours, minutes } = elapsedParts(ms)
      if (days > 0) return t('agoDays', { days })
      if (hours > 0) return t('agoHours', { hours })
      if (minutes > 0) return t('agoMinutes', { minutes })
      return t('agoNow')
    }

    function rowLabel(row, now, t) {
      const base = `${row.title}${row.model ? ` · ${row.model}` : ''} · ${t(row.kind)}`
      // A run whose start nobody watched shows only what is certain: it has been
      // going at least as long as this view has been watching it.
      if (row.kind === 'running') {
        if (row.since === undefined) return { title: base, time: undefined }
        const time = formatElapsed(now - row.since, t)
        if (row.atLeast) return { title: `${base} · ${t('atLeastTitle', { time })}`, time: { text: t('atLeast', { time }) } }
        return { title: `${base} · ${t('sinceTitle', { time })}`, time: { text: time } }
      }
      if (row.kind === 'idle') return { title: base, time: undefined }
      const time = formatAgo(now - row.updatedAt, t)
      return { title: `${base} · ${t('lastTitle', { time })}`, time: { text: time } }
    }

    // DSH's session summaries carry the durable model-selection projection:
    // lastUsed is the model the active step runs with, while next is a switch
    // waiting for the following request. The model catalog supplies the same
    // display names as the composer; the raw model id is a read-only fallback.
    const modelListeners = new Set()
    let modelNames = new Map()
    let modelRemote
    let modelRequest = 0
    let modelLoading = false
    let modelRefreshQueued = false

    function modelSelectionOf(catalog, id) {
      const projection = catalog?.projectionsBySession?.[id]?.values?.modelSelection
        ?? catalog?.byId?.[id]?.projectionValues?.modelSelection
      if (projection === null || typeof projection !== 'object') return undefined
      const selection = projection.lastUsed ?? projection.next
      if (selection === null || typeof selection !== 'object') return undefined
      if (typeof selection.provider !== 'string' || typeof selection.model !== 'string' || selection.model === '') return undefined
      return selection
    }

    function modelNameMap(catalogValue) {
      const names = new Map()
      for (const group of catalogValue?.groups ?? []) {
        if (typeof group?.id !== 'string') continue
        for (const model of group.models ?? []) {
          if (typeof model?.id !== 'string' || typeof model?.name !== 'string' || model.name === '') continue
          names.set(JSON.stringify([group.id, model.id]), model.name)
        }
      }
      return names
    }

    function runningModelName(catalog, id, childRuns, selfRunning, names) {
      // A row's own agent leads when it is running; a direct subagent supplies
      // the model when the row runs only through that child, or while the
      // parent's own projection has not landed yet.
      const agents = selfRunning ? [id, ...childRuns.map(child => child.id)] : childRuns.map(child => child.id)
      for (const agentId of agents) {
        const selection = modelSelectionOf(catalog, agentId)
        if (selection === undefined) continue
        return names?.get(JSON.stringify([selection.provider, selection.model])) ?? selection.model
      }
      return undefined
    }

    function notifyModels() {
      for (const listener of [...modelListeners]) listener()
    }

    function refreshModelNames(remote = modelRemote) {
      if (typeof remote?.models?.catalog !== 'function') return
      if (modelLoading) {
        modelRefreshQueued = true
        return
      }
      modelLoading = true
      const request = ++modelRequest
      Promise.resolve()
        .then(() => remote.models.catalog())
        .then(result => {
          if (request !== modelRequest || result?.ok !== true) return
          modelNames = modelNameMap(result.value)
          notifyModels()
        })
        .catch(() => {})
        .finally(() => {
          if (request !== modelRequest) return
          modelLoading = false
          if (modelRefreshQueued) {
            modelRefreshQueued = false
            refreshModelNames(modelRemote)
          }
        })
    }

    function useStatusSummary({ useSessions, useSessionStatus, useWorkspaces }) {
      const catalog = useSessions(snapshot => snapshot)
      const statuses = useSessionStatus(snapshot => snapshot)
      const workspaces = useWorkspaces(snapshot => snapshot)
      const archived = workspaces.archivedSessionIds
      const [loggedRevision, setLoggedRevision] = useState(0)
      const [names, setNames] = useState(modelNames)
      const summary = useMemo(() => {
        const now = Date.now()
        runClock.reconcile(statuses, now)
        return summarize(catalog, statuses, archived, runClock, names)
      }, [catalog, statuses, archived, loggedRevision, names])
      const runningKey = summary.runIds
        .slice()
        .sort()
        .join(',')
      useEffect(() => {
        const listener = () => setLoggedRevision(value => value + 1)
        loggedListeners.add(listener)
        return () => { loggedListeners.delete(listener) }
      }, [])
      useEffect(() => {
        const listener = () => setNames(modelNames)
        modelListeners.add(listener)
        // Cover a catalog that landed between this render and the subscription.
        setNames(current => current === modelNames ? current : modelNames)
        return () => { modelListeners.delete(listener) }
      }, [])
      // Ask the Host for the running Sessions' open turn starts. The answer is
      // cached, so only a Session that just started running, or one whose page
      // failed to load, is asked again.
      useEffect(() => {
        const ids = runningKey === '' ? [] : runningKey.split(',')
        if (runningKey !== '' && modelNames.size === 0 && !modelLoading) refreshModelNames()
        refreshLoggedStarts(ids)
        const timer = setTimeout(() => refreshLoggedStarts(ids), retryDelay)
        const modelTimer = setTimeout(() => {
          if (modelNames.size === 0 && !modelLoading) refreshModelNames()
        }, retryDelay)
        return () => { clearTimeout(timer); clearTimeout(modelTimer) }
      }, [runningKey])
      return {
        ...summary,
        workspaces: workspaces.items,
        pinned: workspaces.pinnedSessionIds,
        loading: catalog.phase === 'pending',
      }
    }

    // Running rows need the clock for their elapsed time and the other
    // timed rows for their "ago" label, once per second; idle views stay still.
    function useNow(active) {
      const [now, setNow] = useState(() => Date.now())
      useEffect(() => {
        if (!active) return undefined
        setNow(Date.now())
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
      }, [active])
      return now
    }

    function StatusFilters({ counts, filter, onSelect, t }) {
      return h('div', { className: 'dss-filters', role: 'group', 'aria-label': t('filter') },
        [...kinds, 'all'].map(kind => h('button', {
          key: kind, type: 'button', className: 'dss-filter',
          'data-kind': kind, 'aria-pressed': filter === kind,
          onClick: () => onSelect(kind),
        }, h(Icon, { kind }), h('span', { className: 'dss-filter-label' }, t(kind)),
        h('span', { className: 'dss-count' }, counts[kind]))))
    }

    function StatusFilterPicker({ counts, filter, onSelect, t }) {
      const id = useId()
      const trigger = useRef(null)
      const popup = useRef(null)
      const close = () => {
        if (popup.current?.matches(':popover-open')) popup.current.hidePopover()
        trigger.current?.focus({ preventScroll: true })
      }

      return h('div', {
        className: 'dss-filter-picker',
        style: { '--dss-filter-anchor': `--dss-filter-${id.replace(/[^a-z0-9-]/gi, '')}` },
        onKeyDown: event => {
          if (event.key !== 'Escape' || event.nativeEvent.isComposing || !popup.current.matches(':popover-open')) return
          event.preventDefault()
          close()
        },
        onBlur: event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && popup.current.matches(':popover-open')) {
            popup.current.hidePopover()
          }
        },
      },
      h('button', {
        ref: trigger, type: 'button', className: 'dss-filter-trigger', popoverTarget: id, 'data-kind': filter,
        'aria-label': `${t(filter)} (${counts[filter]}) · ${t('filter')}`,
      },
      h('span', { className: 'dss-row-icon' }, h(Icon, { kind: filter, size: 13 })),
      h('span', { className: 'dss-filter-label' }, t(filter)),
      h('span', { className: 'dss-count' }, counts[filter]),
      h('span', { className: 'dss-filter-chevron' }, h(Icon, { kind: 'chevron', size: 12 }))),
      h('div', { id, ref: popup, popover: 'auto', className: 'dss-filter-popup' },
        h(StatusFilters, {
          counts, filter, t,
          onSelect: kind => {
            if (kind !== filter) onSelect(kind)
            close()
          },
        })))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.session', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => {
          remoteSession = ctx.remote?.session
          return () => { remoteSession = undefined }
        }, 'session-status: host session remote')
        ctx.effect(() => ctx.locale.register(namespace, messages), 'session-status: translations')
        ctx.inject(['remote.models'], scope => {
          scope.effect(() => {
            modelRemote = scope.remote
            refreshModelNames(scope.remote)
            const events = [
              'llm/adapters-updated', 'llm/models-updated', 'settings/document-updated',
              'credentials/record-updated', 'credentials/reference-updated',
            ]
            let disposers = []
            try {
              disposers = events.map(event => scope.remote.$on(event, () => refreshModelNames(scope.remote)))
            } catch {}
            const stopReset = scope.on?.('connection/reset', () => refreshModelNames(scope.remote))
            return () => {
              modelRemote = undefined
              modelRequest += 1
              modelLoading = false
              modelRefreshQueued = false
              for (const stop of disposers) if (typeof stop === 'function') stop()
              if (typeof stopReset === 'function') stopReset()
            }
          }, 'session-status: model names')
        })
        const t = ctx.locale.bind(namespace)

        function StatusSection({ sessionId, dismissOverlay, ...hooks }) {
          const { counts, rows, loading } = useStatusSummary(hooks)
          const [filter, setFilter] = useState('running')
          const [limit, setLimit] = useState(pageSize)
          const matches = filter === 'all' ? rows : rows.filter(row => row.kind === filter)
          const now = useNow(rows.some(row => row.kind !== 'idle'))

          return h('div', { className: 'dss dss-panel' },
            h('style', null, styles),
            h(StatusFilterPicker, { counts, filter, t, onSelect: kind => { setFilter(kind); setLimit(pageSize) } }),
            loading || matches.length === 0
              ? h('p', { className: 'dss-message', role: 'status' },
                t(loading ? 'loading' : 'empty'))
              : h('ul', { className: 'dss-list' }, matches.slice(0, limit).map(row => {
                const label = rowLabel(row, now, t)
                return h('li', { key: row.id, 'data-session-panel-row': '', 'data-kind': row.kind },
                  h('button', {
                    type: 'button', 'data-row-part': 'body', title: label.title,
                    'aria-label': label.title,
                    'aria-current': row.id === sessionId ? 'true' : undefined,
                    onClick: () => { ctx.uiWorkspace.openSession(row.id); dismissOverlay() },
                  },
                  h('span', { className: 'dss-row-icon', 'data-row-part': 'icon' }, h(Icon, { kind: row.kind })),
                  h('span', { className: 'dss-row-text', 'data-row-part': 'lines' },
                    h('span', { className: 'dss-title', 'data-row-part': 'content' }, row.title),
                    row.model && h('span', { className: 'dss-model', 'data-row-part': 'detail' }, row.model)),
                  label.time && h('span', {
                    className: 'dss-time', 'data-kind': row.kind,
                  }, label.time.text)))
              })),
            matches.length > pageSize && h('button', {
              className: 'dss-more', type: 'button',
              onClick: () => setLimit(limit < matches.length ? limit + pageSize : pageSize),
            }, t(limit < matches.length ? 'more' : 'less')))
        }

        // Folded sections and fully listed groups outlive one open/close of the
        // status view; they reset on the next page load like the other plugin state.
        const foldedGroups = new Set()
        const fullGroups = new Set()
        const groupPageSize = 5

        function SidebarStatus({ id, ...hooks }) {
          const { counts, rows, workspaces, pinned, loading } = useStatusSummary(hooks)
          const [filter, setFilter] = useState('all')
          const [, setVersion] = useState(0)
          const sections = useMemo(
            () => groupRows(filter === 'all' ? rows : rows.filter(row => row.kind === filter), workspaces, pinned),
            [rows, filter, workspaces, pinned],
          )
          const now = useNow(rows.some(row => row.kind !== 'idle'))

          const renderRow = row => {
            const label = rowLabel(row, now, t)
            return h('li', { key: row.id },
              h('button', {
                type: 'button', className: 'dss-sidebar-row', 'data-kind': row.kind,
                title: label.title,
                'aria-label': label.title,
                onClick: () => ctx.uiWorkspace.openSession(row.id),
              },
              h('span', { className: 'dss-row-icon' }, h(Icon, { kind: row.kind, size: 14 })),
              h('span', { className: 'dss-row-text' },
                h('span', { className: 'dss-title' }, row.title),
                row.model && h('span', { className: 'dss-model' }, row.model)),
              label.time && h('span', { className: 'dss-time', 'data-kind': row.kind }, label.time.text)))
          }

          const renderSection = section => {
            const label = section.key === '' ? t('ungrouped') : section.label
            const bodyId = `${id}-${section.key === '' ? 'ungrouped' : section.key}`
            const open = !foldedGroups.has(section.key)
            const listed = fullGroups.has(section.key)
              ? section.rows.length
              : Math.min(section.rows.length, groupPageSize)
            const toggle = () => {
              if (open) foldedGroups.add(section.key)
              else foldedGroups.delete(section.key)
              setVersion(version => version + 1)
            }
            const showAll = () => {
              if (listed < section.rows.length) fullGroups.add(section.key)
              else fullGroups.delete(section.key)
              setVersion(version => version + 1)
            }
            return h('div', { key: section.key, className: 'dss-group', role: 'group', 'aria-label': label },
              h('button', {
                type: 'button', className: 'dss-group-head', title: label,
                'aria-expanded': open, 'aria-controls': bodyId,
                onClick: toggle,
              },
              h('span', { className: 'dss-group-icon', 'aria-hidden': true },
                h(Icon, { kind: open ? 'folderOpen' : 'folderClosed', size: 15 })),
              h('span', { className: 'dss-group-arrow', 'aria-hidden': true }, h(Icon, { kind: 'arrow', size: 12 })),
              h('span', { className: 'dss-group-title' }, label),
              h('span', { className: 'dss-group-count' }, section.rows.length)),
              h('div', { className: 'dss-group-body', 'data-open': open ? 'true' : 'false' },
                h('div', {
                  className: 'dss-group-inner', id: bodyId,
                  inert: !open,
                },
                h('ul', { className: 'dss-list' },
                  section.rows.slice(0, listed).map(renderRow)),
                section.rows.length > groupPageSize && h('button', {
                  className: 'dss-more', type: 'button', onClick: showAll,
                }, t(listed < section.rows.length ? 'showMore' : 'less', { count: section.rows.length - listed })))))
          }

          return h('section', { className: 'dss dss-sidebar', id, 'aria-label': t('sidebar') },
            h(StatusFilters, { counts, filter, t, onSelect: setFilter }),
            h('div', { className: 'dss-groups' },
              loading || sections.length === 0
                ? h('p', { className: 'dss-message', role: 'status' }, t(loading ? 'loading' : 'empty'))
                : sections.map(renderSection)))
        }

        function WorkspaceStatusToolbar(hooks) {
          const id = useId()
          const anchor = useRef(null)
          const [targets, setTargets] = useState(null)
          const [open, setOpen] = useState(false)
          useLayoutEffect(() => {
            const sidebar = anchor.current?.closest('[data-slot="sidebar"]')
            if (!sidebar) return
            // The workspace browser documents these markers for integrations.
            let targets = null
            const locate = () => {
              if (targets && sidebar.contains(targets.header) && sidebar.contains(targets.list)) return
              const header = sidebar.querySelector(workspaceHeader)
              const list = sidebar.querySelector(workspaceList)
              const next = header && list && header.parentElement === list.parentElement ? { header, list } : null
              if (next === targets) return
              targets = next
              setTargets(next)
            }
            locate()
            const observer = new MutationObserver(locate)
            observer.observe(sidebar, { childList: true, subtree: true })
            return () => observer.disconnect()
          }, [])

          const label = t(open ? 'backToWorkspaces' : 'sidebar')
          return h(Fragment, null,
            h('span', { ref: anchor, hidden: true }),
            targets && h('style', null, styles),
            targets && createPortal(h('button', {
              type: 'button', className: 'dss-sidebar-toggle', 'data-kind': 'all',
              'aria-label': label, title: label,
              'aria-expanded': open, 'aria-controls': open ? id : undefined,
              onClick: () => {
                if (!open) targets.list.scrollTop = 0
                setOpen(!open)
              },
            }, h('svg', {
              width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
              strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
            }, h('path', { d: 'M2 4h12L9.5 9v3.5l-3 1V9L2 4Z' }))), targets.header),
            targets && open && createPortal(h(SidebarStatus, { ...hooks, id }), targets.list))
        }

        ctx.slots.inject(sidebarFooter, () => ctx.slots.register({
          name: sidebarFooter, id: 'dsh-session-status', locale: namespace,
        }, ({ wide, ...hooks }) => wide ? h(WorkspaceStatusToolbar, hooks) : null))
        ctx.slots.inject(section, () => ctx.slots.register({
          name: section, id: 'dsh-session-status', order: 210,
          label: () => t('title'), locale: namespace,
        }, StatusSection))
      },
    }
  },
})
