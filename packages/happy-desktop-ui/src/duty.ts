import type { ToneName } from "./Avatar";

/**
 * The presentation vocabulary for duties — the standing commitments an agent
 * holds, each reporting into the one channel whose topic it serves.
 *
 * These are view types, not the durable record. The Rig daemon owns agents,
 * duties, and their scheduling; `happy-desktop-state` will publish the product
 * projections. Everything here describes only what a surface has to draw, so
 * these components render from fixtures long before that record exists.
 */

/**
 * `active` — armed and eligible, nothing due yet.
 * `working` — a cycle is running now.
 * `sleeping` — waiting for its next wake, or queued behind its own siblings.
 * `blocked` — stopped on something only a person can answer; spending nothing.
 * `paused` — held by a person.
 * `retired` — finished for good. Duties do not end on their own.
 */
export type DutyStatus = "active" | "working" | "sleeping" | "blocked" | "paused" | "retired";

export const DUTY_STATUS_LABELS: Record<DutyStatus, string> = {
    active: "Active",
    working: "Working",
    sleeping: "Sleeping",
    blocked: "Blocked",
    paused: "Paused",
    retired: "Retired",
};

/** How a duty decides when to wake. */
export type DutyCadence =
    | { kind: "every"; intervalMs: number }
    | { kind: "event"; label: string }
    | { kind: "agent" };

/** An armed wake: both ends of the interval, so a ring can show the share spent. */
export interface DutyWake {
    /** Epoch milliseconds the wait began at. */
    startedAt: number;
    /** Epoch milliseconds the next cycle is due at. */
    dueAt: number;
}

/** The agent that holds a duty, as a row needs to draw it. */
export interface DutyAgentView {
    id: string;
    name: string;
    /** Two letters at most; the avatar owns its own cap-band typography. */
    initials: string;
    tone?: ToneName;
    imageUrl?: string;
}

/** One duty as a list or roster renders it. */
export interface DutyView {
    id: string;
    /** The commitment in the requester's words. One sentence, not a title. */
    charter: string;
    status: DutyStatus;
    cadence: DutyCadence;
    /** Present while the duty is waiting for a wake it has already armed. */
    wake?: DutyWake;
    /** Why a blocked duty is blocked, in one line. */
    blockedReason?: string;
    /**
     * How many of the agent's own duties hold the concurrency slots ahead of
     * this one. A queued duty is sleeping, not late, and says so.
     */
    queuedBehind?: number;
    /** Epoch milliseconds of the last time it said something in its channel. */
    lastReportAt?: number;
}

/** The channel a duty reports into. A duty has exactly one. */
export interface DutyChannelView {
    id: string;
    name: string;
}

/** A note one duty left for a sibling duty of the same agent. */
export interface DutyHandoffView {
    id: string;
    /** The sibling that raised it. */
    fromDutyId: string;
    fromLabel: string;
    /** The sibling it was left for. */
    toDutyId: string;
    toLabel: string;
    note: string;
    createdAt: number;
    /** Unread until the receiving duty picks it up at the top of a cycle. */
    readAt?: number;
    /** It asked to pull the receiving duty's wake forward. */
    wakeRequested?: boolean;
}

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** An interval as the shortest phrase that still says it exactly. */
function intervalLabel(intervalMs: number): string {
    if (intervalMs >= DAY_MS && intervalMs % DAY_MS === 0) {
        const days = intervalMs / DAY_MS;
        return days === 1 ? "day" : `${days} days`;
    }
    if (intervalMs >= HOUR_MS && intervalMs % HOUR_MS === 0) {
        const hours = intervalMs / HOUR_MS;
        return hours === 1 ? "hour" : `${hours} hours`;
    }
    const minutes = Math.max(1, Math.round(intervalMs / MINUTE_MS));
    return minutes === 1 ? "minute" : `${minutes} minutes`;
}

/** How a duty's schedule reads in a row: "Every 30 minutes", "On push", "Agent-chosen". */
export function dutyCadenceLabel(cadence: DutyCadence): string {
    if (cadence.kind === "every") return `Every ${intervalLabel(cadence.intervalMs)}`;
    if (cadence.kind === "event") return `On ${cadence.label}`;
    return "Agent-chosen";
}

/**
 * "1 duty" / "4 duties". The word does not take a bare `s`, and a roster header
 * is exactly where that shows.
 */
export function dutyCountLabel(count: number): string {
    return `${count} ${count === 1 ? "duty" : "duties"}`;
}

/** How long ago something happened, at the coarseness a roster can use. */
export function dutySinceLabel(at: number, now: number): string {
    const elapsed = Math.max(0, now - at);
    if (elapsed < MINUTE_MS) return "just now";
    if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`;
    if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
    return `${Math.floor(elapsed / DAY_MS)}d ago`;
}
