# Session status for DeepSeek Harness

In the expanded left sidebar, select the funnel icon at the right end of the **Workspaces** toolbar to open **Session status**. Select it again to return to the workspace list. You can also expand **Status** in the conversation's top-right Session panel.

Both views show live counts across workspaces. The Session panel opens on **Running**. Click the current status to choose another status or **All**. Select a row to open the conversation.

The sidebar groups the matching conversations by workspace, in the workspace list's own order, and inside a group the pinned conversations lead, then the rest by latest activity. Conversations that no workspace accounts for appear last under **Ungrouped**. Click a workspace header to fold its conversations away; a group longer than five rows previews the first five and offers **Show N more sessions**.

Each top-level conversation counts once. Pending interaction takes priority over running, followed by an unread failure, unread, and idle. A running direct subagent contributes to its parent conversation's running status. The catalog excludes archived conversations, blank drafts, and internal subagent and side sessions.

Running rows show how long the run has been going and tick once per second; pending, unread, and failed rows show how long ago the conversation last received a message; idle rows stay bare.

The start of a run comes from the session's own history: the plugin asks the Host for one history page of each running session (wide enough to cross a turn boundary, since a page otherwise stops before `turn/start`) and reads the open turn's start time — the same timestamp the chat's **Deep diving for …** counter shows. That page is read once per session per view and then cached; a new turn is picked up from the run-status transition. That survives a page reload and matches the conversation view. When that read is unavailable, the plugin falls back to the moment it watched the run begin, and a run that was already going at that point is marked **≥ 5m** — a floor rather than a guess at its real start.

## Install

In DSH, go to **Plugins → Add plugin** and select this repository's local directory. Requires DSH Desktop with the session-panel and session-status client packages, starting with 0.3.0-rc.3.
