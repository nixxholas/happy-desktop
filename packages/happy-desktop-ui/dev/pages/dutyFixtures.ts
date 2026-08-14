import type {
    AgentChannelDutiesView,
    AgentProfileView,
    ChannelMemberView,
    DutyDetailView,
    DutyHandoffView,
    DutyView,
} from "../../src/index";

/**
 * One fixed clock for every duty page, so countdown rings, elapsed text, and
 * screenshots stay deterministic across the whole plan.
 */
export const NOW = Date.UTC(2026, 7, 14, 11, 0, 0);

const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

export const releaseWatch: DutyView = {
    id: "duty-release-watch",
    charter: "Watch the release branch for failing checks and say what broke.",
    status: "sleeping",
    cadence: { kind: "every", intervalMs: 30 * MINUTE },
    wake: { startedAt: NOW - 19 * MINUTE, dueAt: NOW + 11 * MINUTE },
    lastReportAt: NOW - 4 * HOUR,
};

export const dependencyDuty: DutyView = {
    id: "duty-dependencies",
    charter: "Keep dependencies current and open one upgrade at a time.",
    status: "working",
    cadence: { kind: "event", label: "a published advisory" },
    lastReportAt: NOW - 2 * DAY,
};

export const blockedDuty: DutyView = {
    id: "duty-migrations",
    charter: "Run pending migrations on the staging database every night.",
    status: "blocked",
    blockedReason: "Needs approval to write outside the workspace before it can continue.",
    cadence: { kind: "every", intervalMs: DAY },
    lastReportAt: NOW - 26 * HOUR,
};

export const queuedDuty: DutyView = {
    id: "duty-flaky-tests",
    charter: "Find and quarantine flaky tests, then propose a fix for each.",
    status: "sleeping",
    cadence: { kind: "every", intervalMs: 4 * HOUR },
    wake: { startedAt: NOW - 3 * HOUR, dueAt: NOW + HOUR },
    queuedBehind: 2,
    lastReportAt: NOW - 9 * HOUR,
};

export const pausedDuty: DutyView = {
    id: "duty-docs",
    charter: "Keep the public API reference in step with the exported surface.",
    status: "paused",
    cadence: { kind: "agent" },
    lastReportAt: NOW - 6 * DAY,
};

export const inboxTriage: DutyView = {
    id: "duty-triage",
    charter: "Triage new issues, label them, and summarise anything urgent.",
    status: "active",
    cadence: { kind: "event", label: "a new issue" },
    wake: { startedAt: NOW - 40 * MINUTE, dueAt: NOW + 5 * MINUTE },
    lastReportAt: NOW - 35 * MINUTE,
};

export const handoffs: readonly DutyHandoffView[] = [
    {
        id: "handoff-1",
        fromDutyId: "duty-release-watch",
        fromLabel: "Release watch",
        toDutyId: "duty-flaky-tests",
        toLabel: "Flaky tests",
        note: "The nightly failure on `rig-connect` looks like a flake, not a regression — it passed on retry twice.",
        createdAt: NOW - 55 * MINUTE,
        wakeRequested: true,
    },
    {
        id: "handoff-2",
        fromDutyId: "duty-dependencies",
        fromLabel: "Dependencies",
        toDutyId: "duty-docs",
        toLabel: "API reference",
        note: "The upgrade renamed two exported types; the reference will need both entries changed.",
        createdAt: NOW - 3 * DAY,
        readAt: NOW - 3 * DAY + 20 * MINUTE,
    },
];

export const members: readonly ChannelMemberView[] = [
    {
        agent: { id: "agent-atlas", name: "Atlas", initials: "AT", tone: "ocean" },
        duties: [releaseWatch, queuedDuty],
    },
    {
        agent: { id: "agent-wren", name: "Wren", initials: "WR", tone: "mint" },
        duties: [dependencyDuty],
    },
    {
        agent: { id: "agent-pike", name: "Pike", initials: "PK", tone: "ember" },
        duties: [blockedDuty],
    },
];

export const dutyDetail: DutyDetailView = {
    id: "duty-release-watch",
    charter: "Watch the release branch for failing checks and say what broke.",
    status: "sleeping",
    channel: { id: "proj-happy", name: "happy-desktop" },
    agent: { id: "agent-atlas", name: "Atlas", initials: "AT", tone: "ocean" },
    cadence: { kind: "every", intervalMs: 30 * MINUTE },
    wake: { startedAt: NOW - 19 * MINUTE, dueAt: NOW + 11 * MINUTE },
    reporting: { contract: "When material · heartbeat daily", recentReports: 3 },
    envelope: {
        permissionMode: "Workspace write",
        writableScope: "packages/** and docs/**",
        secrets: ["CI read token"],
    },
    budget: {
        tokensPerCycle: 60_000,
        wallClockMsPerCycle: 10 * MINUTE,
        lastCycleTokens: 21_400,
        totalTokens: 4_812_000,
    },
    health: {
        lastCycleAt: NOW - 19 * MINUTE,
        lastReportAt: NOW - 4 * HOUR,
        consecutiveNoProgress: 0,
    },
    provenance: {
        requestedBy: "Nicholas",
        plannedInLabel: "Release process, 12 Aug",
        createdAt: NOW - 34 * DAY,
    },
    handoffs: [handoffs[0]],
};

export const blockedDetail: DutyDetailView = {
    ...dutyDetail,
    id: "duty-migrations",
    charter: "Run pending migrations on the staging database every night.",
    status: "blocked",
    blockedReason: "Needs approval to write outside the workspace before it can continue.",
    agent: { id: "agent-pike", name: "Pike", initials: "PK", tone: "ember" },
    cadence: { kind: "every", intervalMs: DAY },
    wake: undefined,
    reporting: { contract: "Always · heartbeat weekly", throttled: true },
    envelope: {
        permissionMode: "Read only",
        writableScope: "Nothing outside its own log",
        secrets: [],
    },
    health: {
        lastCycleAt: NOW - 26 * HOUR,
        lastReportAt: NOW - 26 * HOUR,
        consecutiveNoProgress: 3,
        lastError: "Migration 0043 needs a credential the duty was not given.",
    },
    handoffs: [],
};

export const agentProfile: AgentProfileView = {
    id: "agent-atlas",
    name: "Atlas",
    initials: "AT",
    tone: "ocean",
    role: "Keeps the release healthy and its history honest.",
    concurrency: 2,
    running: 1,
    memoryDocumentTitle: "Atlas · standing memory",
    totalTokens: 12_940_000,
};

export const agentChannels: readonly AgentChannelDutiesView[] = [
    {
        channel: { id: "proj-happy", name: "happy-desktop" },
        duties: [releaseWatch, queuedDuty],
    },
    {
        channel: { id: "proj-rig", name: "rig" },
        duties: [dependencyDuty, pausedDuty],
    },
    {
        channel: { id: "folder-ops", name: "Operations" },
        duties: [inboxTriage],
    },
];
