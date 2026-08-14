# Shipping duties: the step ladder

The intent lives in [`20260814-channel-duties.md`](./20260814-channel-duties.md).
This is the order we build it in, and what each step is allowed to depend on.

## The rule that shapes this ladder

**Every step ships on its own and is worth having even if the next one never
lands.** Nothing here is scaffolding that only pays off at the end.

That is possible because of what the earlier investigation turned up: the pieces
duties are made of already exist and are already reachable. The installed
`rig-connect@0.1.15` exposes `scheduledMessages` on the transcript session,
`cancelScheduledMessage`, `setGoal`, `setGoalStatus`, and a `set_append_system_prompt`
mutation. This app uses **none** of them. So the first four steps are ordinary
client work against shipped APIs, and they add up to a usable recurring agent
before a single durable duty record exists.

The two hard problems — an agent identity that spans duties, and a commitment
that survives a failed delivery — are quarantined behind an explicit gate in the
middle, so they block Part B and nothing else.

---

## Part A — needs nothing from rig

### Step 1 · Scheduled messages become visible and cancellable

An agent can already schedule its own next wake, and today Happy shows no sign of
it. You cannot tell whether a quiet session is finished or coming back.

- **State.** `RigScheduledMessage` in `rigTypes.ts`; project
  `ChatElement.scheduledMessages` onto `RigChatSnapshot` in `rigChatStore`;
  reconcile the `scheduled_message_changed` session event; add a
  `scheduledMessageCancel(id)` action over `connectActions.cancelScheduledMessage`
  with one idempotency key across retries.
- **UI.** A fifth section in `RigActivityPanel`, beside Goal, Tasks, Subagents,
  and Background terminals — it is the same kind of fact and belongs in the same
  reading. Reuse `DutyBadge`'s wake treatment for the countdown. Update its
  blueprint page.
- **App.** Pass the projection through `rigWorkspaceStore`; wire cancel.

*Ships:* you can see that an agent intends to come back, when, and stop it.
*Does not include:* creating a scheduled message from Happy — that is Step 4.
*Done when:* an agent that calls `schedule_message` shows a pending entry with its
due time, cancelling it there removes it, and the message never arrives.

### Step 2 · Goals become editable

Rig's goal is a tool plus an end-of-turn hook that re-prompts while the goal is
set — the "keep going" mechanism duties are built on. Happy renders goals and
cannot set one.

- **Verify first.** `setGoal` and `setGoalStatus` are on `connectRig`; confirm how
  clearing is expressed (`clear_goal` exists as a mutation action) before
  designing the control.
- **State.** `goalSet(objective)`, `goalStatusUpdate(status)`, `goalClear()` on
  `rigChatStore`, each a promise action rejecting with a displayable `UserError`.
- **UI.** The Goal section of `RigActivityPanel` gains editing: set an objective,
  change status across `active | blocked | complete | paused`, clear it.

*Ships:* a person can give a running session a standing objective and it keeps
working toward it.
*Done when:* a goal set from Happy survives a restart, drives the agent's
end-of-turn continuation, and status changes round-trip.

### Step 3 · The app can reach you when you are not looking

This is Electron 43 and nothing in it has ever used `Notification`. A dock badge
and a two-note chime are the entire current surface.

- **Electron main.** A notifications module owning `Notification`, plus IPC from
  the renderer. Clicking one focuses the window and opens the session it came
  from.
- **Suppression.** Do not notify for a session that is on screen in a focused
  window. Notify when the window is unfocused, minimised, or that session is not
  the visible one.
- **Triggers.** An agent question arriving in the Inbox; a run finishing; a tool
  sitting in `awaiting_approval`.
- **Preference.** A notification level in settings, using the existing
  entity-first action shape (`notificationLevelUpdate(value: NotificationLevel)`).

*Ships:* the single largest quality-of-life gain available in the app right now,
with or without duties.
*Done when:* with the window closed, an agent asking a question produces a
clickable OS notification that opens that session, and an on-screen focused
session never produces one.

### Step 4 · The recurring agent

Now combine the three. A session with a goal as its charter, ending each cycle by
scheduling a message to its own Agent ID, with the next wake visible from Step 1
and a notification from Step 3 when it needs you.

- **App.** A "Repeat" affordance on a session: choose an interval, and Happy
  writes the loop instruction — `set_append_system_prompt` is the right seam,
  since the instruction belongs to every turn rather than to one message. Show the
  armed next wake in the session header.
- **Honesty.** Call it a recurring session, not a duty. It has no channel binding,
  no envelope, no budget, and no backstop: if its self-message fails to deliver,
  it stops and nothing says so. Those are exactly what Part B adds.

*Ships:* a genuinely useful forever-agent, with **zero new durable state**.
*Done when:* a person makes a session recurring, quits Happy, and it wakes on
schedule, reports, and re-arms — and the next wake is visible and cancellable.

---

## The gate

Part B does not start until both are answered.

**Gate 1 · The identity fork.** Rig's Agent ID lives on the session row: one per
session, minted with it. An agent spanning several duty sessions is not
representable. Either duties are each their own agent and "the agent" is a
grouping with a shared memory document, or `happy-agent-base` gets adopted — it
designs real agent records but has no concrete storage adapter and is not wired
into the daemon. The `rigAgentsStore` shape follows this answer, so it cannot be
designed first.

**Gate 2 · A rig master plan.** Rig forbids design documents outside
`master-plans/`, and those are dictated by the user. Step 5 cannot begin as an
inferred design.

---

## Part B — needs rig

### Step 5 · rig: the duty record and the re-arm backstop

Not a scheduler — master plan 10's `schedule_message` stays the clock. The new
parts are the record (charter, channel binding, cadence, reporting contract,
envelope, budget, status, health, provenance, log document, serving Agent ID) and
the behavior a commitment needs that a message does not: **a missed cycle is
noticed and re-armed.** Plus per-agent concurrency and fairness, handoff intake,
joint cycles, budget and watchdog enforcement, the agent tools, and `rig-connect`
exposure in the shape worklets already use.

*Done when:* three duties on different cadences survive a restart, wake through
the existing primitive within their agent's concurrency, re-arm a cycle whose
self-message failed to deliver, pass a handoff, and run a joint cycle billed to
both.

### Step 6 · happy-desktop-state: `rigAgentsStore`

One Rig-global store in the shape of `rigSlotsStore`, owning agents and their
duties because they are one durable feed. Entity-first actions, one idempotency
key per retried mutation, identity preserved by value equality. Two pure
projectors — channel-scoped and agent-scoped — and no mirroring into
`rigWorkspaceStore`.

*Done when:* a full agent-and-duty lifecycle reconciles against the fake rig in
`happy-desktop-state/testing`, and an unreachable Rig yields disabled actions
with a reason rather than a throw.

### Step 7 · Wire the components to real data

`DutyBadge`, `ChannelMembers`, `DutyCard`, and `AgentPage` already exist with
blueprint pages (C-263 – C-266) and have never seen a real duty. This step is
composition only: `ChannelHeader` finally uses `agentCount` and `onMembersClick`,
the roster opens as a group tab, `Sidebar`'s dormant `"agent"` row kind becomes
the agent roster, and duty reports render as their own conversation entry.

*Done when:* a channel's membership and each duty's next wake are readable from
the header, and any agent's whole roster is readable from one page.

### Step 8 · Creating a duty from a conversation

Promote a plan into a standing duty: capture the charter from the discussion,
propose a cadence and reporting contract, choose the channel, assign to an
existing agent or create the one it implies, record the planning session as
provenance. An agent may propose; a person confirms. Only a person grants the
envelope.

*Done when:* "make this a duty" yields a running duty held by a named agent,
reporting into a chosen channel, and a second duty for that agent joins its
existing schedule rather than starting a parallel life.

### Step 9 · Unattended safety

The step that decides whether duties are usable or terrifying. Blocked rather than
stalled, with one Inbox item and a Step 3 notification. Per-cycle token and
wall-clock caps with visible spend. A no-progress watchdog. A noise watchdog that
throttles a duty posting past its reporting contract. Kill switches at duty,
agent, and Rig scope.

*Done when:* a duty needing a decision reaches the person on a closed window, and
a duty going wrong stops itself before the person notices.

---

## Sizing and dependencies

| Step | Touches | Depends on | Rough size |
| --- | --- | --- | --- |
| 1 Scheduled messages | state, ui, app | — | small |
| 2 Goals editable | state, ui, app | — | small |
| 3 Notifications | electron, state, ui | — | medium |
| 4 Recurring agent | app, ui | 1, 2, 3 | small |
| 5 rig duty record | rig repo | Gates 1 + 2 | large |
| 6 `rigAgentsStore` | state | 5, Gate 1 | medium |
| 7 Wire components | app | 6 | medium |
| 8 Creation flow | state, ui, app | 6, 7 | medium |
| 9 Unattended safety | rig, electron, state, ui | 5, 3 | large |

## How each step is verified

Build it and run it. `pnpm check` for the workspace, the blueprint for anything
visual, and the real app for anything behavioral — a duty that only works in a
fixture has not been proven. Tests are written only when asked for; when they are,
state-boundary races go against the fake server in `happy-desktop-state/testing`
and visual contracts follow `DESIGN.md`.

Steps 1, 2, and 4 are client-only diffs limited to `happy-desktop-app`,
`happy-desktop-state`, and `happy-desktop-ui`, so formatting plus a typecheck of
the touched packages is proportionate. Steps 3, 5, and 9 cross into the desktop
shell and the daemon and carry their own checks.

## Deliberately not in this ladder

- **A second scheduler.** Master plan 10 owns scheduling; duties consume it.
- **Cross-agent coordination.** Duties of *different* agents coordinate through
  the daemon's existing agent-to-agent messaging, outside this feature.
- **Mobile reach.** Duty alerts on a phone are a question about bridging a
  local-first app and a relay-based one, and are not part of shipping duties.
- **Tool approval from Happy.** `permission_review` stays display-only here; Step
  9 contains the consequence rather than fixing the cause.
