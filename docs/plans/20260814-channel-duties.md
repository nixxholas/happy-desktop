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

The substrate is already there and unused. The daemon carries a durable
`SessionGoal` (`active | blocked | complete | paused`) that Happy renders but
cannot set. It carries a session `wait { startedAt, dueAt }` that Happy already
draws as a countdown ring — a real wake-at-a-time primitive. Sessions are durable
server objects that survive app quit. Rig documents are getting a normalized
Markdown projection agents can read. `ChannelHeader` has shipped `memberCount`,
`agentCount`, `onMembersClick`, `topic`, and `menuItems` props that nothing uses.
`Sidebar` has shipped a row kind `"agent"` that nothing produces. This feature is
largely the act of connecting things that were each built for it and left dark.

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

```
Agent (RigAgentId)                        ← durable identity, the new first-class object
  name, avatar, role            what it is for, in one line
  homeRig                       the Rig whose daemon runs it
  memoryDocument RigDocumentId  standing memory, readable by all of its duties
  defaults                      envelope + model/effort its duties inherit
  concurrency                   how many of its duties may run at once
  duties: Duty[]

Duty (RigDutyId)
  owner    RigAgentId           the agent responsible for it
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
belongs to a sibling → report if warranted → arm the next wake. The daemon's
duty record is the backstop: a wake missed because the machine slept or the daemon
restarted is re-armed on next start rather than trusting an in-flight timer.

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
  genuinely have to work the same problem together, the agent runs them as one
  cycle in one session with each charter in scope. Afterwards **each duty reports
  separately into its own channel, saying only that channel's share**. The work is
  joint; the reporting never is. A joint cycle counts against every participating
  duty's budget and occupies their concurrency slots.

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

### Phase 0 — Rig: agents and duties (rig repository)

Durable agent records and duty records; create/update/retire/pause/resume API;
`agents_changed` / `duties_changed` global events plus per-duty deltas on the
connect stream; a scheduler that arms, fires, re-arms across daemon restarts and
enforces per-agent concurrency and fairness; handoff intake, bounded early wake,
and joint-cycle execution; agent tools for a duty's session to read its charter,
its agent's memory and its intake, write both documents, hand off to a sibling,
report, and arm its own next wake.

Duties resemble the daemon's existing subagents in role and differ in lifetime: a
subagent is an ephemeral child of one run, a duty is durable and independently
scheduled. Phase 0 should reuse the subagent execution machinery where it fits and
must not model a duty as one. Nothing in Happy is built until this answers.

*Done when:* an agent with three duties on different cadences survives a daemon
restart, fires each on time without exceeding its concurrency, delivers a handoff
between two of them, runs a joint cycle billed to both, and exposes every status
transition on the stream.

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

1. **Phase 0 is in another repository.** Nothing in Happy can be built first. The
   only Happy-side work that can start before rig lands is the `happy-desktop-ui`
   component set against blueprint fixtures.
2. **There is no agent entity today.** This feature introduces one, and it will
   want to absorb things currently expressed as session attributes and as
   `ConversationAuthor.kind`. Keeping that boundary clean — the agent is an
   identity, the session is a desk — is the main design risk in Phase 1.
3. **Tool approvals are display-only in Happy.** `permission_review` renders; there
   is no allow/deny call in the client. Until either the client implements one or a
   duty's envelope pre-authorizes its work, every duty depends on `permissionMode`
   and `SECURITY.md` to avoid stalling on its first tool call. Phase 4's `blocked`
   state is the honest containment of this, not a fix.
4. **No OS notification surface at all** — dock badge plus a two-note chime. A
   forever task that cannot reach a person when it is stuck is a worse product than
   no forever task, so the notification work is not optional polish.
5. **Context growth is the real enemy of "forever".** Two documents are the answer,
   and they only work if every cycle writes them. A duty treating its transcript as
   memory dies at the context window; the Phase 0 tools must make writing the log
   the natural way to end a cycle.
6. **Channel noise is the second enemy.** An agent with eight duties can drown the
   places it belongs to. The reporting contract and the noise watchdog are part of
   the feature, not a later concern.
7. **Crossing duties is where the runaway costs live.** Handoffs and joint cycles
   are the feature's best property and its sharpest edge: two duties that wake each
   other are a perpetual motion machine with a billing address. The caps, the
   cadence floor on early wakes, and the no-progress rule for handoff-only cycles
   are load-bearing, and Phase 0 must be able to show a bounded loop under test.
8. **Cost.** A duty on a five-minute cadence is a standing subscription to the
   model provider, and an agent multiplies that by its roster. Budgets, visible
   per-agent spend, and a cadence floor ship with it.
