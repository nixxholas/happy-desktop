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

The hard problems were an agent identity spanning duties — now decided — and a
commitment that survives a failed delivery. Both sit behind an explicit gate in
the middle, so they block Part B and nothing else.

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
  no envelope, no budget, and no backstop. Those are exactly what Part B adds.

**Self-recurrence is sound on today's daemon**, which is why this step works at
all: the delivery loop loads the *sender* before delivering, so a duty scheduling
its own next wake has its target loaded by construction, even after a restart.
That guarantee is specific to self-addressing — it is exactly what does *not* hold
for a sibling, and why Step 5 has to fix address lookup before handoffs exist.

*Ships:* a genuinely useful forever-agent, with **zero new durable state**.
*Done when:* a person makes a session recurring, quits Happy, and it wakes on
schedule, reports, and re-arms — and the next wake is visible and cancellable.

---

## The gate

Part B does not start until both are answered.

**Gate 1 · The identity fork — CLOSED.** The Agent is a durable Rig-owned
*participant* record that owns duties, and each duty runs as its own agent session
carrying its own `agent_id` as its address. Rig's `agent_id` is a mailbox, not an
identity; a participant holds several the way a person has several phone numbers.

Adopting `happy-agent-base` was the alternative — it designs real runtime agent
records and master plan 20 says it exists to replace the current agent core, so it
is where rig is going. But it has no storage adapter, is not wired into the
daemon, and master plan 21 forbids feature work from changing it. Gating duties on
that migration means duties never ship, and the participant record loses nothing
by not being a runtime construct: it still holds the name, role, standing memory,
concurrency, and envelope defaults. When `happy-agent-base` lands, the participant
either collapses onto real runtime agents or keeps being the grouping above them.

`rigAgentsStore` can now be designed. Step 6 is unblocked.

**Gate 2 · A rig master plan.** Rig forbids design documents outside
`master-plans/`, and those are dictated by the user. Step 5 cannot begin as an
inferred design.

---

## Part B — needs rig

### Step 5 · rig: the duty record and the re-arm backstop

Not a scheduler — master plan 10's `schedule_message` stays the clock. Two
records (the participant, and the duty with its address, charter, channel
binding, cadence, reporting contract, envelope, budget, status, health,
provenance, and log document), plus per-agent concurrency and fairness, handoff
intake, budget and watchdog enforcement, the agent tools, and `rig-connect`
exposure in the shape worklets already use.

Three fixes to existing delivery behavior belong here, because they are the
difference between a message and a commitment. Each was verified in the daemon:

- **Rehydrate on address lookup.** `agent_send` and scheduled delivery resolve a
  target by scanning a `WeakRef` cache of loaded sessions, with no rehydration, so
  a sleeping sibling is unreachable and reports "No available agent has that agent
  ID." A DB-backed `findByAgentId` that loads on demand already exists and is used
  by the plugin HTTP API; the agent-addressing path should use it too. Without
  this, handoffs only work by luck.
- **Undelivered must not be terminal.** The scanner reads only `pending` and
  pruning ignores `undelivered`, so a failed delivery is never reconsidered and
  the row sits dead forever. A duty needs the missed cycle noticed and re-armed.
- **Harden the delivery loop.** It has no `try`/`finally`, so any unexpected error
  leaves the scheduling timer disarmed until something unrelated re-arms it, and
  non-database errors are swallowed without a trace. Note this is *hardening*: an
  earlier draft called it a live stall via a missing sender, and that was checked
  and is wrong — nothing deletes a session row, and `scheduled_messages` cascades
  from `sessions`, so that path is unreachable. No reproducible trigger was found,
  so per rig's own rule this waits for a failing test rather than a speculative
  patch.

Joint cycles are **not** in this step — see the plan; handoffs and ambient memory
cover convergence, and nothing yet proves a case needing more.

*Done when:* three duties on different cadences survive a restart, wake through
the existing primitive within their agent's concurrency, re-arm a cycle whose
self-message failed to deliver, and pass a handoff to a sibling that was asleep.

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
| 5 rig duty record | rig repo | Gate 2 | large |
| 6 `rigAgentsStore` | state | 5 | medium |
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
