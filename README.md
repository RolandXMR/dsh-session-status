# Session status for DeepSeek Harness

In the expanded left sidebar, select the funnel icon at the right end of the **Workspaces** toolbar to open **Session status**. Select it again to return to the workspace list. You can also expand **Status** in the conversation's top-right Session panel.

Both views show live counts across workspaces. The Session panel opens on **Running**. Click the current status to choose another status or **All**. Select a row to open the conversation.

The sidebar groups the matching conversations by workspace, in the workspace list's own order, and inside a group the pinned conversations lead, then the rest by latest activity. Conversations that no workspace accounts for appear last under **Ungrouped**. Click a workspace header to fold its conversations away; a group longer than five rows previews the first five and offers **Show N more sessions**.

Each top-level conversation counts once. Pending interaction takes priority over running, followed by an unread failure, unread, and idle. A running direct subagent contributes to its parent conversation's running status. The catalog excludes archived conversations, blank drafts, and internal subagent and side sessions.

Running rows show how long the run has been going and tick once per second; pending, unread, and failed rows show how long ago the conversation last received a message; idle rows stay bare. DSH does not store when a run began, so the plugin times each run from the moment it sees that run start. A run already in progress when the page loads falls back to the last message time, and only while that message is under five minutes old; an older run shows no time until it restarts.

## Install

In DSH, go to **Plugins → Add plugin** and select this repository's local directory. Requires DSH Desktop with the session-panel and session-status client packages, starting with 0.3.0-rc.3.
