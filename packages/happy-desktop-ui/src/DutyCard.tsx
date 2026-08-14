import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { DutyBadge } from "./DutyBadge";
import {
    dutyCadenceLabel,
    dutySinceLabel,
    type DutyAgentView,
    type DutyChannelView,
    type DutyHandoffView,
    type DutyStatus,
    type DutyWake,
    type DutyCadence,
} from "./duty";
import { Icon } from "./Icon";

/** What the duty is allowed to touch while nobody is watching. */
export interface DutyEnvelopeView {
    /** The Rig permission mode its cycles run under. */
    permissionMode: string;
    /** Where it may write, in the reader's terms. */
    writableScope: string;
    /** Secret bundles attached to it, by description. Never values. */
    secrets: readonly string[];
}

/** What one cycle may spend, and what the last one did. */
export interface DutyBudgetView {
    tokensPerCycle: number;
    wallClockMsPerCycle: number;
    /** Tokens the most recent cycle actually used. */
    lastCycleTokens?: number;
    /** Tokens spent across every cycle so far. */
    totalTokens?: number;
}

/** Whether the duty is getting anywhere. */
export interface DutyHealthView {
    lastCycleAt?: number;
    lastReportAt?: number;
    /** Cycles in a row that changed nothing. The watchdog pauses on a run of these. */
    consecutiveNoProgress: number;
    lastError?: string;
}

/** Who asked for the duty, and where it was planned. */
export interface DutyProvenanceView {
    requestedBy: string;
    plannedInLabel: string;
    createdAt: number;
}

/** How much the duty is meant to say, and how much it has been saying. */
export interface DutyReportingView {
    /** The contract in one line, e.g. "When material · heartbeat daily". */
    contract: string;
    /** Reports posted in the trailing window the contract is measured over. */
    recentReports?: number;
    /** The noise watchdog is throttling it. */
    throttled?: boolean;
}

/** One duty, in the detail its own card shows. */
export interface DutyDetailView {
    id: string;
    charter: string;
    status: DutyStatus;
    /** The one channel it reports into. A duty never has two. */
    channel: DutyChannelView;
    agent: DutyAgentView;
    cadence: DutyCadence;
    wake?: DutyWake;
    blockedReason?: string;
    queuedBehind?: number;
    reporting: DutyReportingView;
    envelope: DutyEnvelopeView;
    budget: DutyBudgetView;
    health: DutyHealthView;
    provenance: DutyProvenanceView;
    /** Notes exchanged with the agent's other duties, most recent first. */
    handoffs?: readonly DutyHandoffView[];
}

export type DutyCardProps = {
    duty: DutyDetailView;
    /** Reference "now" from the surface's clock. */
    now: number;
    onPause?: (dutyId: string) => void;
    onResume?: (dutyId: string) => void;
    onRunNow?: (dutyId: string) => void;
    onAmend?: (dutyId: string) => void;
    onRetire?: (dutyId: string) => void;
    /** Opens the duty's own cycle log document. */
    onOpenLog?: (dutyId: string) => void;
    /** Opens the agent that holds it. */
    onOpenAgent?: (agentId: string) => void;
    /** Opens a sibling duty named by a handoff. */
    onOpenDuty?: (dutyId: string) => void;
    /**
     * Why nothing here can be acted on right now — an unreachable Rig, mostly.
     * Every control is disabled and says this; the card stays fully readable.
     */
    unavailable?: string;
    className?: string;
    "data-testid"?: string;
    style?: CSSProperties;
};

const TOKENS = new Intl.NumberFormat("en-US");

function minutesLabel(ms: number): string {
    const minutes = Math.max(1, Math.round(ms / 60_000));
    return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

function Field(props: { label: string; children: ReactNode; part: string }) {
    return (
        <div className="happy2-duty-card__field" data-happy-desktop-ui={props.part}>
            <span className="happy2-duty-card__field-label">{props.label}</span>
            <span className="happy2-duty-card__field-value">{props.children}</span>
        </div>
    );
}

function Section(props: { children: ReactNode; label: string; part: string }) {
    return (
        <section className="happy2-duty-card__section" data-happy-desktop-ui={props.part}>
            <h4 className="happy2-duty-card__section-heading">{props.label}</h4>
            {props.children}
        </section>
    );
}

function HandoffRow(props: {
    handoff: DutyHandoffView;
    dutyId: string;
    now: number;
    onOpenDuty?: (dutyId: string) => void;
}) {
    const { handoff } = props;
    const incoming = handoff.toDutyId === props.dutyId;
    const siblingId = incoming ? handoff.fromDutyId : handoff.toDutyId;
    const siblingLabel = incoming ? handoff.fromLabel : handoff.toLabel;
    const interactive = props.onOpenDuty !== undefined;
    return (
        <li
            className="happy2-duty-card__handoff"
            data-direction={incoming ? "in" : "out"}
            data-happy-desktop-ui="duty-card-handoff"
        >
            <span
                className="happy2-duty-card__handoff-lane"
                data-happy-desktop-ui="duty-card-handoff-lane"
            >
                <Icon
                    aria-label={incoming ? "Received from" : "Sent to"}
                    name={incoming ? "reply" : "arrow-right"}
                    size={12}
                />
                {interactive ? (
                    <button
                        className="happy2-duty-card__handoff-sibling happy2-duty-card__handoff-sibling--button"
                        onClick={() => props.onOpenDuty?.(siblingId)}
                        type="button"
                    >
                        {siblingLabel}
                    </button>
                ) : (
                    <span className="happy2-duty-card__handoff-sibling">{siblingLabel}</span>
                )}
            </span>
            <span className="happy2-duty-card__handoff-note">{handoff.note}</span>
            <span className="happy2-duty-card__handoff-meta">
                {handoff.wakeRequested ? "asked to wake · " : ""}
                {handoff.readAt === undefined
                    ? "unread"
                    : `read ${dutySinceLabel(handoff.readAt, props.now)}`}
            </span>
        </li>
    );
}

/**
 * DutyCard — one standing commitment, in full.
 *
 * A duty is the thing a person actually governs: it says what the agent is
 * responsible for, which channel hears about it, how often it wakes, what it is
 * allowed to touch while nobody is watching, what a cycle may spend, whether it
 * is getting anywhere, and who asked for it. Those last four are not detail — a
 * commitment that runs forever without a visible envelope, budget, and health is
 * the failure mode this component exists to prevent.
 *
 * Handoffs are shown here because a duty's siblings are part of understanding
 * it: a report the channel did not expect usually came from another of the
 * agent's focuses.
 *
 * Read-only and stateless; every control reports intent to its owner.
 */
export function DutyCard(props: DutyCardProps) {
    const { duty, now } = props;
    const { budget, envelope, health, provenance, reporting } = duty;
    const disabled = props.unavailable !== undefined;
    const retired = duty.status === "retired";
    const paused = duty.status === "paused";
    const handoffs = duty.handoffs ?? [];
    return (
        <article
            className={["happy2-duty-card", props.className].filter(Boolean).join(" ")}
            data-happy-desktop-ui="duty-card"
            data-status={duty.status}
            data-testid={props["data-testid"]}
            style={props.style}
        >
            <header className="happy2-duty-card__header" data-happy-desktop-ui="duty-card-header">
                <DutyBadge now={now} status={duty.status} wake={duty.wake} />
                <p className="happy2-duty-card__charter" data-happy-desktop-ui="duty-card-charter">
                    {duty.charter}
                </p>
                <div
                    className="happy2-duty-card__attribution"
                    data-happy-desktop-ui="duty-card-attribution"
                >
                    <Avatar
                        aria-label={duty.agent.name}
                        imageUrl={duty.agent.imageUrl}
                        initials={duty.agent.initials}
                        size="xs"
                        tone={duty.agent.tone}
                        type="agent"
                    />
                    {props.onOpenAgent === undefined ? (
                        <span className="happy2-duty-card__agent">{duty.agent.name}</span>
                    ) : (
                        <button
                            className="happy2-duty-card__agent happy2-duty-card__agent--button"
                            onClick={() => props.onOpenAgent?.(duty.agent.id)}
                            type="button"
                        >
                            {duty.agent.name}
                        </button>
                    )}
                    <span className="happy2-duty-card__reports-to">
                        reports into <Icon aria-hidden name="hash" size={12} />
                        {duty.channel.name}
                    </span>
                </div>
            </header>

            {duty.status === "blocked" && duty.blockedReason ? (
                <p className="happy2-duty-card__blocked" data-happy-desktop-ui="duty-card-blocked">
                    {duty.blockedReason}
                </p>
            ) : null}

            <Section label="Schedule" part="duty-card-schedule">
                <Field label="Cadence" part="duty-card-cadence">
                    {dutyCadenceLabel(duty.cadence)}
                </Field>
                {duty.queuedBehind !== undefined && duty.queuedBehind > 0 ? (
                    <Field label="Queued" part="duty-card-queued">
                        Behind {duty.queuedBehind} of its agent&rsquo;s own duties
                    </Field>
                ) : null}
                <Field label="Reporting" part="duty-card-reporting">
                    {reporting.contract}
                    {reporting.throttled ? " · throttled for volume" : ""}
                </Field>
            </Section>

            <Section label="Envelope" part="duty-card-envelope">
                <Field label="Access" part="duty-card-permission">
                    {envelope.permissionMode}
                </Field>
                <Field label="Writes" part="duty-card-writable">
                    {envelope.writableScope}
                </Field>
                <Field label="Secrets" part="duty-card-secrets">
                    {envelope.secrets.length === 0 ? "None attached" : envelope.secrets.join(", ")}
                </Field>
            </Section>

            <Section label="Budget" part="duty-card-budget">
                <Field label="Per cycle" part="duty-card-budget-cycle">
                    {TOKENS.format(budget.tokensPerCycle)} tokens ·{" "}
                    {minutesLabel(budget.wallClockMsPerCycle)}
                </Field>
                {budget.lastCycleTokens === undefined ? null : (
                    <Field label="Last cycle" part="duty-card-budget-last">
                        {TOKENS.format(budget.lastCycleTokens)} tokens
                    </Field>
                )}
                {budget.totalTokens === undefined ? null : (
                    <Field label="Total" part="duty-card-budget-total">
                        {TOKENS.format(budget.totalTokens)} tokens
                    </Field>
                )}
            </Section>

            {handoffs.length === 0 ? null : (
                <Section label="Handoffs" part="duty-card-handoffs">
                    <ul className="happy2-duty-card__handoffs">
                        {handoffs.map((handoff) => (
                            <HandoffRow
                                dutyId={duty.id}
                                handoff={handoff}
                                key={handoff.id}
                                now={now}
                                onOpenDuty={props.onOpenDuty}
                            />
                        ))}
                    </ul>
                </Section>
            )}

            <Section label="Health" part="duty-card-health">
                <Field label="Last cycle" part="duty-card-last-cycle">
                    {health.lastCycleAt === undefined
                        ? "Not run yet"
                        : dutySinceLabel(health.lastCycleAt, now)}
                </Field>
                <Field label="Last report" part="duty-card-last-report">
                    {health.lastReportAt === undefined
                        ? "Has not reported yet"
                        : dutySinceLabel(health.lastReportAt, now)}
                </Field>
                {health.consecutiveNoProgress > 0 ? (
                    <Field label="No progress" part="duty-card-no-progress">
                        {health.consecutiveNoProgress} cycles in a row
                    </Field>
                ) : null}
                {health.lastError === undefined ? null : (
                    <Field label="Last error" part="duty-card-error">
                        {health.lastError}
                    </Field>
                )}
            </Section>

            <Section label="Provenance" part="duty-card-provenance">
                <Field label="Requested by" part="duty-card-requested-by">
                    {provenance.requestedBy}
                </Field>
                <Field label="Planned in" part="duty-card-planned-in">
                    {provenance.plannedInLabel}
                </Field>
                <Field label="Standing since" part="duty-card-created">
                    {dutySinceLabel(provenance.createdAt, now)}
                </Field>
            </Section>

            <footer
                className="happy2-duty-card__controls"
                data-happy-desktop-ui="duty-card-controls"
            >
                {retired ? null : paused ? (
                    <Button
                        disabled={disabled || props.onResume === undefined}
                        icon="play"
                        onClick={() => props.onResume?.(duty.id)}
                        size="small"
                        title={props.unavailable}
                        variant="secondary"
                    >
                        Resume
                    </Button>
                ) : (
                    <Button
                        disabled={disabled || props.onPause === undefined}
                        icon="pause"
                        onClick={() => props.onPause?.(duty.id)}
                        size="small"
                        title={props.unavailable}
                        variant="secondary"
                    >
                        Pause
                    </Button>
                )}
                <Button
                    disabled={disabled || retired || props.onRunNow === undefined}
                    icon="zap"
                    onClick={() => props.onRunNow?.(duty.id)}
                    size="small"
                    title={props.unavailable}
                    variant="ghost"
                >
                    Run now
                </Button>
                <Button
                    disabled={disabled || retired || props.onAmend === undefined}
                    icon="edit"
                    onClick={() => props.onAmend?.(duty.id)}
                    size="small"
                    title={props.unavailable}
                    variant="ghost"
                >
                    Amend
                </Button>
                <Button
                    disabled={props.onOpenLog === undefined}
                    icon="doc"
                    onClick={() => props.onOpenLog?.(duty.id)}
                    size="small"
                    variant="ghost"
                >
                    Log
                </Button>
                <Button
                    disabled={disabled || retired || props.onRetire === undefined}
                    icon="archive"
                    onClick={() => props.onRetire?.(duty.id)}
                    size="small"
                    title={props.unavailable}
                    variant="ghost"
                >
                    Retire
                </Button>
            </footer>

            {props.unavailable === undefined ? null : (
                <p
                    className="happy2-duty-card__unavailable"
                    data-happy-desktop-ui="duty-card-unavailable"
                >
                    {props.unavailable}
                </p>
            )}
        </article>
    );
}
