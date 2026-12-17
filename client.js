window.__ModuleLoader__.load({
  id: 'dsh-session-status',
  factory(require) {
    const { createElement: h, Fragment, useId, useLayoutEffect, useMemo, useRef, useState } = require('react')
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
    }
    const messages = {
      en: {
        title: 'Status', all: 'All', running: 'Running', pending: 'Pending',
        sidebar: 'Session status', backToWorkspaces: 'Back to workspace list',
        unread: 'Unread', fail: 'Failed', idle: 'Idle', filter: 'Filter by status',
        loading: 'Loading sessions…', empty: 'No sessions in this view.',
        more: 'Show more sessions', less: 'Show fewer sessions',
      },
      zh: {
        title: 'Status', all: '全部', running: '进行中', pending: '待处理',
        sidebar: '会话状态', backToWorkspaces: '返回工作区列表',
        unread: '未读', fail: '失败', idle: '空闲', filter: '按状态筛选',
        loading: '正在加载会话…', empty: '此视图暂无会话。',
        more: '显示更多会话', less: '收起会话列表',
      },
    }

    const styles = `
      .dss {
        color: var(--dsw-alias-label-primary);
        display: grid;
        gap: 8px;
        min-width: 0;
      }
      .dss [data-kind="running"] { --dss-tone: #3478e5; }
      .dss [data-kind="pending"] { --dss-tone: #d5a000; }
      .dss [data-kind="unread"] { --dss-tone: #25985e; }
      .dss [data-kind="fail"] { --dss-tone: #e24d56; }
      .dss [data-kind="idle"] { --dss-tone: #687481; }
      .dss [data-kind="all"], .dss-sidebar-toggle[data-kind="all"] { --dss-tone: #008290; }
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
        border: 1px solid color-mix(in srgb, var(--dss-tone) 50%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--dss-tone) 13%, transparent);
        color: inherit;
        text-align: start;
        font-size: 11px;
        line-height: 1.2;
      }
      .dss .dss-filter:hover {
        border-color: var(--dss-tone);
        background: color-mix(in srgb, var(--dss-tone) 20%, transparent);
      }
      .dss .dss-filter[aria-pressed="true"] {
        border-color: var(--dss-tone);
        background: color-mix(in srgb, var(--dss-tone) 23%, transparent);
        box-shadow: inset 0 0 0 1px var(--dss-tone);
        font-weight: 600;
      }
      .dss-filter svg { width: 12px; height: 12px; }
      .dss-filter svg, .dss-row-icon {
        color: color-mix(in srgb, var(--dss-tone) 80%, var(--dsw-alias-label-primary));
        flex: none;
      }
      .dss-filter-label, .dss-title {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .dss-count {
        padding: 1px 2px;
        border-radius: 5px;
        background: color-mix(in srgb, var(--dss-tone) 12%, transparent);
        font-variant-numeric: tabular-nums;
        font-weight: 600;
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
    `

    function Icon({ kind, size = 16 }) {
      const path = icons[kind] ?? 'M2 3.5h12M2 8h12M2 12.5h12'
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: path }))
    }

    function summarize(catalog, statuses, archivedIds) {
      const archived = new Set(archivedIds)
      const counts = { all: 0, running: 0, pending: 0, unread: 0, fail: 0, idle: 0 }
      const rows = []
      for (const id of catalog.ids) {
        const row = catalog.byId[id]
        if (row.blank || archived.has(id) || row.origin === 'subagent' || row.origin === 'side') continue
        const status = statuses.get(id)
        const children = catalog.projectionsBySession[id]?.values.subagentCatalog
        const running = (status?.running ?? row.running) || children?.some(
          child => statuses.get(child.id)?.running ?? catalog.byId[child.id]?.running,
        )
        const kind = status?.pendingInteraction ? 'pending'
          : running ? 'running'
          : status?.completionFailed ? 'fail'
          : status?.completionUnread ? 'unread'
          : 'idle'
        rows.push({ id, kind, title: row.displayTitle, updatedAt: row.updatedAt })
        counts[kind] += 1
      }
      counts.all = rows.length
      rows.sort((a, b) => b.updatedAt - a.updatedAt)
      return { rows, counts }
    }

    function useStatusSummary({ useSessions, useSessionStatus, useWorkspaces }) {
      const catalog = useSessions(snapshot => snapshot)
      const statuses = useSessionStatus(snapshot => snapshot)
      const archived = useWorkspaces(snapshot => snapshot.archivedSessionIds)
      const summary = useMemo(() => summarize(catalog, statuses, archived), [catalog, statuses, archived])
      return { ...summary, loading: catalog.phase === 'pending' }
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

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(namespace, messages), 'session-status: translations')
        const t = ctx.locale.bind(namespace)

        function StatusSection({ sessionId, dismissOverlay, ...hooks }) {
          const { counts, rows, loading } = useStatusSummary(hooks)
          const [filter, setFilter] = useState('all')
          const [limit, setLimit] = useState(pageSize)
          const matches = filter === 'all' ? rows : rows.filter(row => row.kind === filter)

          return h('div', { className: 'dss' },
            h('style', null, styles),
            h(StatusFilters, { counts, filter, t, onSelect: kind => { setFilter(kind); setLimit(pageSize) } }),
            loading || matches.length === 0
              ? h('p', { className: 'dss-message', role: 'status' },
                t(loading ? 'loading' : 'empty'))
              : h('ul', { className: 'dss-list' }, matches.slice(0, limit).map(row =>
                h('li', { key: row.id, 'data-session-panel-row': '', 'data-kind': row.kind },
                  h('button', {
                    type: 'button', 'data-row-part': 'body', title: row.title,
                    'aria-label': `${row.title} · ${t(row.kind)}`,
                    'aria-current': row.id === sessionId ? 'true' : undefined,
                    onClick: () => { ctx.uiWorkspace.openSession(row.id); dismissOverlay() },
                  },
                  h('span', { className: 'dss-row-icon', 'data-row-part': 'icon' }, h(Icon, { kind: row.kind })),
                  h('span', { className: 'dss-title', 'data-row-part': 'content' }, row.title))))),
            matches.length > pageSize && h('button', {
              className: 'dss-more', type: 'button',
              onClick: () => setLimit(limit < matches.length ? limit + pageSize : pageSize),
            }, t(limit < matches.length ? 'more' : 'less')))
        }

        function SidebarStatus({ id, ...hooks }) {
          const { counts, rows, loading } = useStatusSummary(hooks)
          const [filter, setFilter] = useState('all')
          const matches = filter === 'all' ? rows : rows.filter(row => row.kind === filter)

          return h('section', { className: 'dss dss-sidebar', id, 'aria-label': t('sidebar') },
            h(StatusFilters, { counts, filter, t, onSelect: setFilter }),
            h('div', null,
              loading || matches.length === 0
                ? h('p', { className: 'dss-message', role: 'status' }, t(loading ? 'loading' : 'empty'))
                : h('ul', { className: 'dss-list' }, matches.map(row => h('li', { key: row.id },
                  h('button', {
                    type: 'button', className: 'dss-sidebar-row', 'data-kind': row.kind,
                    title: `${row.title} · ${t(row.kind)}`,
                    'aria-label': `${row.title} · ${t(row.kind)}`,
                    onClick: () => ctx.uiWorkspace.openSession(row.id),
                  }, h('span', { className: 'dss-row-icon' }, h(Icon, { kind: row.kind, size: 14 })),
                  h('span', { className: 'dss-title' }, row.title)))))))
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
