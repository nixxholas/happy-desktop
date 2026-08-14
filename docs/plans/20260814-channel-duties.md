# Duties: standing commitments agents hold, reported into the channels they belong to

## End result

An agent is a persistent participant that holds **duties** — standing, mostly
long-running commitments it is responsible for. Each duty reports into the one
channel whose topic it serves. A channel stays what a channel has always been: a
place about a subject. It does not become a task queue. It gains agents who show
up in it because they have a reason to.

- **An agent holds many duties.** The agent is durable and named, with its own
  standing memory. It is not a session, not a tab, and not a bot invoked per
  message. It persists across every session it ever runs.
- **A duty names one channel.** That is where the duty reports, where people
  discuss it, and where it takes amendment. An agent with duties in four channels
  speaks in four channels, and says only the thing that belongs in each.
- **A duty is long-running by default and never "done".** It wakes, does a cycle,
  writes down what it learned, reports if there is something worth saying, and
  arms the next wake. It stops only when a person retires it.
- **A channel's membership is its agents.** Who is here, which duties they hold
  here, and when each next wakes — readable from the channel header without
  opening anything.
- **The agent is coherent across its duties.** Duties are the agent's specialized
  foci — close to subagents in role, unlike them in lifetime. They keep the agent
  concentrated on one responsibility at a time, and they hand work to each other
  when their focuses converge. One standing agent memory is readable by all of
  them; each duty also keeps its own log so one duty's noise never becomes
  another's context.
- **Reporting is disciplined.** Work cadence and reporting cadence are different
  numbers. A duty that runs every five minutes does not post every five minutes.
  A channel that becomes unreadable has been broken by this feature, not improved.
- **A duty that needs a human stops costing money.** It moves to `blocked`, raises
  one Inbox item, notifies the person, and resumes from the same point when
  answered.

## Why this is the right next feature

The README promises agents that "work independently, collaborate, and hand work to
one another", and "background tasks nobody is watching". The product cannot do any
of it. There is no way to start a run without a human typing, no record of a
commitment, and — most tellingly — **no agent entity at all**. "Agent" today is a
message role, a `ConversationAuthor.kind`, and some UI vocabulary. The thing the
whole product is named after does not exist as an object.

Duties are how it gets one. An identity with nothing to be responsible for is a
profile page; an identity that holds commitments, keeps memory, and answers for
them in the channels it belongs to is a participant. That is the difference
between "agent-first collaboration" as a tagline and as a product.

**The substrate is already built, on both sides, and left dark.** This was
checked against the rig repository rather than assumed, and the result reshaped
this plan: duties need far less new machinery than first proposed.

Rig already has, implemented and durable:

- **`wait` / `wait_until`** — durable tools, persisted in `durable_waits`, timers
  re-armed on restart, a wait that came due while the daemon was down settles
  immediately and replays its result into the interrupted run.
- **`schedule_message`** — an agent sends a message at a chosen time to any Agent
  ID **including its own**, persisted in `scheduled_messages`, delivered by a
  store-level timer loop, synchronized to clients and cancellable by the person.
  Subagents are excluded by design. *This is the self-recurrence primitive.*
  Master plan 10 dictates it; the code implements it.
- **Agent IDs** — a durable, indexed, unguessable `sessions.agent_id`, with
  `agent_me` / `agent_info` / `agent_send` for agent-to-agent contact.
- **Agents that never die** — master plan 7 dictates that any agent, including a
  finished subagent, accepts a follow-up and resumes with full context. "Forever"
  is already the stated intent, not something duties introduce.
- **Goals** as a *feature*: a tool plus a hook that re-prompts at end of turn
  while the goal is still set. That is the "keep going" mechanism, already built.
- **Folders, documents, worklets, subagents, workflows** — all shipped.

Happy already has, and does not use: `ChannelHeader`'s `memberCount`,
`agentCount`, `onMembersClick`, `topic`, and `menuItems`; `Sidebar`'s `"agent"`
row kind; a countdown ring for a session's `wait`; and no way to set a goal it
happily renders.

So this feature is mostly the act of naming and connecting things that were each
built for it. A duty is a durable non-subagent agent, given a charter, bound to
one channel, ending each cycle by scheduling a message to its own Agent ID.

## Why here and not in `slopus/happy`

The other Happy client was evaluated as a base for this feature and is the wrong
one, for three reasons that are all structural rather than matters of taste.

**It has no channels.** Duties are defined by the channel they report into. In
`slopus/happy` there is no group, channel, room, or any multi-participant
construct at all: everything is scoped to one account, the only cross-user edge
is a friend relationship, and the per-user feed carries three body variants. Its
own roadmap already records the grouping concept as missing. There is nothing for
a duty to report into, so the feature would begin by inventing the container this
repository already has.

**It cannot see the substrate duties run on.** happy-desktop depends on
`@slopus/rig` and `rig-connect` directly — it ships the daemon. `slopus/happy`
has no rig dependency whatsoever; it reaches rig as one more machine over its
relay through a single `spawn-happy-session` RPC. Scheduled messages, durable
waits, goals, subagents, and documents — everything a duty is assembled from —
are simply not addressable from there.

**Its server is deliberately blind and has no worker.** Session metadata, agent
state, and artifacts are all client-encrypted; the relay cannot read a duty
definition even if one were stored. And nothing on that server runs when no
client is connected: no cron, no queue, no worker tier. Duties would need a
scheduler invented *and* the encryption envelope broken, to reach a place rig
already occupies with a working durable one.

The one thing it genuinely has and this repository does not is **push
notifications** — a production-hardened Expo send path with token lifecycle and
presence suppression. That is a notification transport, not an architecture, and
it is the smallest of this plan's gaps to close elsewhere: this app is Electron
43, which ships an OS `Notification` API that nothing here has used yet.

The two clients are complements, not candidates. If duty alerts should one day
reach a phone, that is a later question about a shared transport between a
local-first app and a relay-based one — not a reason to build the feature where
its central noun does not exist.

## Product constraints

- **Rig owns identity, durability, and execution; Happy renders and expresses
  intent.** The agent record, the duty record, the scheduler, the wake re-arm, and
  the agent tools live in the rig repository, exactly as `master-plans/04-slots.md`
  sequences slots. Happy's process guarantees are too weak to own a forever task:
  no tray, no background window, and the daemon is the only thing that reliably
  outlives the window.
- **No second sync model.** Agents and duties arrive over the existing rig-connect
  streams and global events, reconciled through the difference APIs. Realtime
  events stay delivery hints (`AGENTS.md` → Reactivity, Client state principles).
- **No refresh control.** A duty roster that needs a button to be current is a
  broken screen.
- **One new surface store.** `rigAgentsStore` owns the agent roster and the duties
  those agents hold, in the shape of `rigSlotsStore` (which owns slots and applets
  together because they are one durable feed). Channel-scoped and agent-scoped
  views are **pure projectors**, not stores. No aggregate root, no mirroring into
  `rigWorkspaceStore`.
- **Visuals belong to `happy-desktop-ui`.** Every agent and duty affordance is a
  reusable component with a blueprint page before the app composes it.
- **Availability is per-Rig.** A duty on an unreachable Rig stays visible and reads
  as unavailable; its controls are disabled with a reason
  (`master-plans/05-multirigs.md`).
- **An agent is never anonymous.** Every message, file change, and Inbox item a
  duty produces is attributed to the agent *and* the duty, with the person who
  requested it and the conversation where it was planned reachable in one click.

## The model

**Two things are called "agent", and conflating them was the mistake.** Rig's
`agent_id` is an *address*: a runtime mailbox, one per session, which
`agent_send` and `schedule_message` deliver to. The product's Agent is a
*participant*: a durable identity with a name, standing memory, a roster of
duties, and accountability for them. A participant may hold many addresses, the
way a person has more than one phone number, and trying to make those one object
is what left "an agent with many duties" unrepresentable.

So the Agent is a durable Rig-owned record that owns duties, and **each duty runs
as its own agent session carrying its own `agent_id`**. The roster lives on the
participant; the mailbox lives on the duty.

```
Agent (RigAgentId)                        ← durable participant record, owns duties
  name, avatar, role            what it is for, in one line
  homeRig                       the Rig whose daemon runs it
  memoryDocument RigDocumentId  standing memory, readable by all of its duties
  defaults                      envelope + model/effort its duties inherit
  concurrency                   how many of its duties may run at once
  duties: Duty[]

Duty (RigDutyId)
  owner    RigAgentId           the participant responsible for it
  address  rig agent_id         its own mailbox — how siblings and its own
                                scheduled wakes reach it
  channel  RigGroupId           the ONE channel it reports into
                                (project | worktree | folder: | unsorted:)
  charter                       the commitment, in the requester's words
  cadence                       every <interval> | at <times> | on <event> | agent-chosen
  reporting                     when it is worth saying something (see below)
  envelope                      permissionMode, secret bundles, writable scope
  budget                        max tokens and max wall-clock per cycle
  status                        active | sleeping | working | blocked | paused | retired
  nextWakeAt                    the armed wake; mirrors its session's wait.dueAt
  logDocument RigDocumentId     this duty's own cycle log
  session  RigSessionId         the desk it currently sits at — replaceable
  intake   Handoff[]            notes from sibling duties, read at next cycle
  provenance                    requestedBy profile, plannedIn session, createdAt
  health                        lastCycleAt, lastReportAt, consecutiveNoProgress, lastError

Handoff                         ← how duties of one agent cross
  from, to  RigDutyId           both must belong to the same agent
  note                          what one focus needs the other to know or do
  wake      none | soon         may pull the sibling's next wake forward
  createdAt, readAt

Channel (RigGroupId)            ← unchanged in purpose; gains a membership
  members = the agents holding ≥1 non-retired duty that reports here
```

Four rules make this hold together.

**One duty, one channel.** A duty may not report into two places. An agent that
learns something in channel A which matters to channel B does not cross-post; it
hands the finding to whichever of its duties belongs to B, and *that* duty decides
whether it is worth saying in B, in its own voice. If the agent holds no duty in B
it has no standing to speak there and escalates to the person instead. Duties
cross inside the agent; they never cross inside the channels. This is what keeps
channels about their subject while letting the agent be one mind.

**The session is replaceable; the duty is not.** A cycle ends by writing the duty
log and, when the transcript has grown past its budget, resetting or forking the
session. The new session inherits the charter, the duty log, and the agent's
memory. Continuity is the records — never the transcript. This is what makes
"forever" mean forever rather than "until the context window fills".

**A cycle is a closed loop.** Wake → read the agent memory, this duty's log, its
intake from sibling duties, and what is new in this channel since the last cycle →
do the smallest useful increment → write the log, and hand off anything that
belongs to a sibling → report if warranted → arm the next wake.

Arming the next wake is `schedule_message` addressed to the duty's own Agent ID.
That primitive already exists, is already durable, and already survives a
restart, so duties introduce no scheduler of their own. The duty record is the
*backstop* rather than the clock: rig delivers a scheduled message once and keeps
it on the sender when delivery fails, which is right for a message and fatal for
a commitment. A duty whose self-message went undelivered has silently ceased to
exist, and only a record that knows a cycle was owed can notice and re-arm it.

**Duties of one agent coordinate.** An agent holding eight duties is not eight
independent cron jobs sharing a name. They are the agent's foci: separate so each
can concentrate, connected so the agent stays whole. Three ways they meet — see
below. Scheduling serves that: the daemon runs at most `agent.concurrency` of its
duties at once, queues the rest, and applies fairness so a chatty five-minute duty
cannot starve a daily one. A duty queued behind its siblings is `sleeping`, not
late, and says so.

### How duties cross

Ordered from loosest to tightest coupling. All three are internal to one agent;
none of them puts a duty's words into another duty's channel.

- **Ambient — shared memory.** Every duty reads the agent's standing memory at the
  top of its cycle. Passive, always on, no coordination needed. This alone covers
  most convergence: what one focus learned is simply known by the others.
- **Handoff — a note to a sibling.** A duty that finds something belonging to
  another focus writes a `Handoff` into that sibling's intake, optionally asking to
  pull its wake forward. The sibling reads it at the top of its next cycle and
  decides for itself what to do and whether its channel needs to hear about it. It
  is asynchronous and non-blocking: neither duty waits on the other.
- **Joint cycle — converging on one concern.** When two or more duties of an agent
  genuinely have to work the same problem together, one leads: it hands the
  sibling the concern, asks it to wake, and waits for its answer before finishing
  its own cycle. Afterwards **each duty reports separately into its own channel,
  saying only that channel's share**. The work is joint; the reporting never is.
  Both cycles are billed to their own budgets and hold their own concurrency
  slots.

  This is the one place the identity decision costs something. Because each duty
  is its own session, there is no single run holding both charters at once — a
  joint cycle is a conversation between two sessions rather than one session with
  two minds. That is weaker, and it is why joint cycles come last: ambient memory
  and handoffs already cover convergence, and nothing yet proves a case that needs
  more.

Every report caused by a handoff or a joint cycle says so and links the sibling
duty. A person reading channel B who sees a duty suddenly care about something new
can always find out which of the agent's other focuses raised it.

Crossing is bounded, because a loop between two duties is a loop that runs forever
and bills for it: handoffs per cycle are capped, a `wake: soon` still respects the
cadence floor, and a handoff cycle that produces only another handoff counts as no
progress for the watchdog.

Crossing is within one agent only. Two duties held by *different* agents coordinate
the way agents already do — the daemon's existing agent-to-agent messaging — and
that stays outside this feature.

### Reporting discipline

The reporting contract is a first-class field, because the failure mode of this
feature is a channel nobody can read.

- **Always report** on: first cycle, `blocked`, budget exceeded, watchdog pause,
  retirement, and any change the duty made outside its own log.
- **Report when material** — the duty judges whether the cycle produced something
  the channel needs. A cycle that found nothing new is silent.
- **Heartbeat** on a slower, explicit interval, so a silent duty is
  distinguishable from a dead one. A heartbeat is a low-weight entry, not a
  message.
- Silence is visible in the channel header (status and next wake) rather than paid
  for in posts.

## How we get there

### Phase 0 — Rig: the duty record (rig repository)

**This phase needs a rig master plan, and only the user writes those.** What
follows is what the happy-desktop side depends on, not a plan for rig.

Scheduling is *not* part of it. Master plan 10 already dictates `wait`,
`wait_until`, and `schedule_message` to any Agent ID including one's own, and the
daemon already implements them durably. Duties must build on that primitive and
must not introduce a second scheduler. What is genuinely missing is smaller:

- **A duty record.** Charter, channel binding, cadence, reporting contract,
  envelope, budget, status, health, provenance, log document, and the Agent ID
  that serves it. Durable, in the daemon's existing libSQL store.
- **Delivery that a commitment can rely on.** A scheduled message is delivered
  once and kept on the sender if it fails; a duty needs the missed cycle noticed
  and re-armed. This is the one piece of new scheduling-adjacent behavior, and it
  exists because a message and a commitment have different failure semantics.
- **Per-agent concurrency and fairness** across the duties one agent holds.
- **Handoff intake, bounded early wake, and joint cycles.**
- **Reporting, budget, and watchdog enforcement** — the parts that keep an
  unattended duty from running away.
- **Agent tools** to read the charter, the agent memory and the intake, write both
  documents, hand off to a sibling, and report.
- **`rig-connect` exposure** so duties are entities the client follows, in the
  shape worklets already use.

Two existing shapes are close and are not it. A **subagent** matches the role but
not the lifetime: it is an ephemeral child of one run, while a duty is durable and
independently scheduled. A **worklet** matches the lifetime and the sleep model
but not the substance: it is TypeScript compute, and a duty is an agent doing
judgment work. Reuse machinery from both; model a duty as neither.

*Done when:* an agent holding three duties on different cadences survives a daemon
restart, wakes each on time through the existing scheduling primitive without
exceeding its concurrency, re-arms a cycle whose self-message failed to deliver,
passes a handoff between two of them, runs a joint cycle billed to both, and
exposes every status transition on the stream.

### Phase 1 — Happy state: `rigAgentsStore`

A Rig-global store in the shape of `rigSlotsStore`: subscribe on first consumer,
reconcile durable reads on the change events, preserve entity identity by value
equality. Closed typed snapshot (`RigAgent`, `RigAgentId`, `RigDuty`, `RigDutyId`,
`RigDutyStatus`, `RigDutyCadence`, `RigDutyReporting`), entity-first actions
(`agentCreate`, `agentUpdate`, `dutyCreate`, `dutyPause`, `dutyResume`,
`dutyRetire`, `dutyCharterUpdate`, `dutyCadenceUpdate`, `dutyReassign`,
`dutyRunNow`), each with one idempotency key across retries and a displayable
`UserError`.

Two pure projectors, no extra state: `rigChannelMembersProject(agents, groupId)` →
the agents and duties reporting into a channel, and
`rigAgentDutiesProject(agent)` → one agent's duties grouped by channel, with the
handoffs between them as edges. These mirror `rigSlotEntriesInScope`.
`rigWorkspaceStore` reads the channel projector for the addressed group; it does
not own agent or duty state.

*Done when:* the store reconciles a full agent-and-duty lifecycle against the fake
rig in `happy-desktop-state/testing`, and an offline Rig yields disabled actions
with a reason rather than a thrown error.

### Phase 2 — Happy UI: channels get members, agents get a home

New `happy-desktop-ui` components, each with a blueprint page:

- **`DutyBadge`** — status, charter line, and next-wake countdown, reusing the
  wait-ring treatment from `AgentWorkingStatus` so a sleeping duty reads the same
  as a waiting agent.
- **`ChannelMembers`** — the agents present in a channel and the duties that put
  them there. Opened from the header.
- **`AgentPage`** — one agent in full: role, standing memory, every duty it holds
  grouped by channel, how those duties have been handing work to each other,
  concurrency, health, and spend. The place a person goes to understand a
  participant — and the only place where the agent's foci are visible as one
  picture, since each channel only ever sees its own.
- **`DutyCard`** — one duty in full: charter, channel, cadence, reporting
  contract, envelope, budget, health, provenance, log link, and its controls
  (pause, run now, amend, reassign, retire).
- **`DutyReportEntry`** — a cycle report as a distinct conversation entry carrying
  the duty it came from, what changed, and what happens next. A heartbeat renders
  as its low-weight variant. A report prompted by a sibling duty names that duty,
  so a channel can see why this focus suddenly cared.

Composition in `happy-desktop-app`: `ChannelHeader` finally uses `agentCount` and
`onMembersClick` for real — the header states who is on duty here and when
something next happens; `topic` carries the channel's own subject, unchanged in
meaning. `Sidebar`'s dormant `"agent"` row kind becomes the agent roster, with
per-agent status rolled up from its duties.

*Done when:* a person can read a channel's membership and each duty's next wake
from the header, open any agent and see everything it is responsible for across
channels, and pause or retire a duty without opening its session.

### Phase 3 — Creating a duty, and giving an agent to a channel

The path that matters is not a settings form. A person plans something in a chat,
then promotes that plan into a standing duty: a control captures the charter from
the discussion, proposes a cadence and a reporting contract, asks which channel it
reports into, and either assigns it to an existing agent or creates the agent it
implies. Provenance records the planning session.

An agent may propose a duty for itself; a person confirms it. Only a person grants
the envelope, and only a person creates an agent.

*Done when:* "make this a duty" from a planning conversation yields a running duty
held by a named agent, reporting into a chosen channel, with provenance linking
back to that chat — and a second duty for the same agent slots into its existing
schedule rather than starting a parallel life.

### Phase 4 — Running unattended without being reckless

The phase that decides whether duties are usable or terrifying.

- **Blocked, not stalled.** A duty that hits a permission review or an
  unanswerable question moves to `blocked`, stops consuming budget, and raises one
  Inbox item. Answering resumes the cycle. The Inbox already carries the needed
  shape (`sessionId + requestId + questions`); duty items gain the agent and duty
  as their location.
- **Reachability.** Happy has a dock badge and a chime and nothing else. A blocked
  duty needs an OS notification, because the entire point is that nobody is
  watching the window.
- **Budget and watchdog.** Per-cycle token and wall-clock caps enforced by the
  daemon; per-agent and per-duty spend visible. Consecutive cycles with no progress
  pause the duty and report why.
- **Noise watchdog.** A duty posting far above its reporting contract is throttled
  and flagged, protecting the channel the same way the budget protects the wallet.
- **Kill switches.** Pause one duty, every duty of one agent, or every duty on a
  Rig — immediately, from Settings.

*Done when:* a duty needing a decision reaches the person on a closed window, and a
duty going wrong stops on its own before the person notices.

## How we know it is done

- An agent exists as a durable named object, holds several duties across several
  channels, and keeps standing memory that survives every session it runs.
- A channel shows its members and their duties, with each duty's status and next
  wake, without opening anything — and the channel's own topic is unchanged in
  meaning.
- A duty created from a planning conversation runs its first cycle unattended,
  reports into its channel, and arms its next wake.
- Quitting Happy, restarting the daemon, and rebooting the machine each leave every
  duty armed; they fire afterwards without a person restarting anything.
- An agent at its concurrency limit queues its remaining duties fairly; a frequent
  duty never starves an infrequent one, and a queued duty says it is queued.
- A duty that finds something belonging to a sibling hands it over; the sibling
  picks it up on its next cycle and decides for itself what its channel hears. Two
  duties that must work one problem run a joint cycle and then report separately,
  each saying only its own channel's share.
- Handoffs are visible on the agent page, named in any report they caused, capped
  per cycle, and unable to form a loop that bills forever — a handoff cycle that
  produces only another handoff counts as no progress.
- A duty whose session was reset or forked continues from its log and its agent's
  memory with no loss of standing context.
- A person replying to a duty report in the channel changes what that duty does
  next, without a new session and without restating the charter.
- A duty never posts into a channel it does not report to; an agent needing to
  raise something elsewhere does so through a duty that belongs there, or
  escalates to the person.
- Reporting stays proportional: a five-minute duty with nothing to say is silent
  but visibly alive, and channel volume tracks the reporting contract.
- A blocked duty raises exactly one Inbox item, notifies the person, consumes no
  budget while waiting, and resumes from the same point when answered.
- A duty exceeding its budget, making no progress, or over-posting pauses or
  throttles itself and says why.
- Pause, resume, retire, reassign, and run-now all work from the channel or the
  agent page; on an unavailable Rig they are disabled with the reason in context
  and everything stays visible.
- No manual refresh exists anywhere in the feature, and no agent or duty state is
  mirrored outside `rigAgentsStore`.

## Known obstacles, stated plainly

1. **Phase 0 is in another repository, and needs a dictated master plan.** Rig
   forbids design documents outside `master-plans/`, and master plans are written
   by the user. The Happy-side work that can proceed meanwhile is the
   `happy-desktop-ui` component set against blueprint fixtures — which is done.

2. ~~**"One agent, many duties" has no home in the daemon."**~~ **Decided:** the
   Agent is a product record that owns duties; each duty is its own agent session
   and carries its own address. See "The model" above.

   The alternative was adopting `happy-agent-base`, which designs real runtime
   agent records — an `AgentSystem` with per-agent isolated persistence and
   `AgentKV`. Master plan 20 says it exists to replace the current agent core, so
   that is where rig is going. But it has no concrete storage adapter, is not
   wired into the daemon, and master plan 21 forbids feature work from changing
   it. Gating duties on a runtime migration would mean duties never ship.

   The decision is not a compromise, because the participant record stays fully
   durable — name, role, standing memory, concurrency, envelope defaults — and
   only declines to be a *runtime* construct. It is also forward-compatible: when
   `happy-agent-base` lands, the participant either collapses onto real runtime
   agents or keeps being the grouping above them. Nothing here is thrown away.

3. **Addressing an agent only works if its session happens to be in memory.**
   This is the sharpest constraint in the whole design. Both `agent_send` and
   scheduled-message delivery resolve a target by scanning a `WeakRef` cache of
   loaded sessions; there is no rehydration on that path. Sessions load lazily
   and are evicted by garbage collection, and the daemon loads almost nothing at
   startup. So after a restart, delivery to an idle peer fails with "No available
   agent has that agent ID."

   Two consequences, opposite in sign:

   - **Self-recurrence already works.** The delivery loop loads the *sender*
     before delivering. When a duty schedules its own next wake, sender and target
     are the same session, so it is loaded by construction. The cycle loop is
     sound on today's code.
   - **Cross-duty handoff does not.** A sibling that is asleep is unreachable.
     The fix is small and already written: a DB-backed `findByAgentId` that
     rehydrates exists and is used by the plugin HTTP API; the agent-addressing
     path needs to use it too.

4. **Failed delivery is terminal.** An undelivered scheduled message is never
   reconsidered — the scanner only reads `pending`, and pruning ignores
   `undelivered`, so the row sits dead forever. A commitment cannot be built on
   that without the re-arm backstop. This one is real and reachable: any delivery
   to an agent that is not currently in memory produces it.

   An earlier draft of this plan also claimed the delivery loop could stall the
   machine's whole scheduling clock, because it throws on a missing sender
   *before* re-arming its timer. **That was checked and is wrong**: no code path
   anywhere deletes a session row, and `scheduled_messages` cascades from
   `sessions` with foreign keys enabled, so a message whose sender is gone cannot
   exist. The throw is unreachable defensive code.

   What survives the correction is narrower and worth knowing for Step 5: the loop
   has no `try`/`finally`, so *any* unexpected error leaves the timer disarmed
   until something unrelated re-arms it, and `rethrowDatabaseFailure` silently
   swallows anything that is not a database failure — so it would fail with no
   trace. No reproducible trigger was found, so it is a hardening opportunity
   rather than a bug, and rig's own rule is that a fix starts with a failing test.

   Related: `assertCanScheduleMessage` is a no-op stub, so nothing constrains who
   may schedule into whom, and there is no model-facing cancel — cancellation is
   client-only.
5. **Tool approvals are display-only in Happy.** `permission_review` renders; there
   is no allow/deny call in the client. Until either the client implements one or a
   duty's envelope pre-authorizes its work, every duty depends on `permissionMode`
   and `SECURITY.md` to avoid stalling on its first tool call. Phase 4's `blocked`
   state is the honest containment of this, not a fix.
6. **No OS notification surface at all** — dock badge plus a two-note chime. A
   forever task that cannot reach a person when it is stuck is a worse product than
   no forever task, so the notification work is not optional polish. It is,
   however, unimplemented rather than hard: this is Electron 43 and nothing in the
   app has used its `Notification` API yet.
7. **Context growth is the real enemy of "forever".** Two documents are the answer,
   and they only work if every cycle writes them. A duty treating its transcript as
   memory dies at the context window; the Phase 0 tools must make writing the log
   the natural way to end a cycle.
8. **Channel noise is the second enemy.** An agent with eight duties can drown the
   places it belongs to. The reporting contract and the noise watchdog are part of
   the feature, not a later concern.
9. **Crossing duties is where the runaway costs live.** Handoffs and joint cycles
   are the feature's best property and its sharpest edge: two duties that wake each
   other are a perpetual motion machine with a billing address. The caps, the
   cadence floor on early wakes, and the no-progress rule for handoff-only cycles
   are load-bearing, and Phase 0 must be able to show a bounded loop under test.
10. **Cost.** A duty on a five-minute cadence is a standing subscription to the
   model provider, and an agent multiplies that by its roster. Budgets, visible
   per-agent spend, and a cadence floor ship with it.
