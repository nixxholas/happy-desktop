import type { CSSProperties } from "react";
import { Avatar } from "../../Avatar";
import { Button } from "../../Button";
import { DutyBadge } from "../../DutyBadge";
import {
    dutyCadenceLabel,
    dutySinceLabel,
    type DutyAgentView,
    type DutyChannelView,
    type DutyHandoffView,
    type DutyView,
} from "../../duty";
import { EmptyState } from "../../EmptyState";
import { Icon } from "../../Icon";
import { SURFACE_HEADER_HEIGHT } from "../../InfoPanel";
import { Toolbar } from "../../Toolbar";

/** One channel this agent belongs to, and the duties that put it there. */
export interface AgentChannelDutiesView {
    channel: DutyChannelView;
    duties: readonly DutyView[];
}

/** The agent itself, beyond what a row needs. */
export interface AgentProfileView extends DutyAgentView {
    /** What it is for, in one line. */
    role: string;
    /** How many of its own duties may run at once. */
    concurrency: number;
    /** How many are running right now. */
    running: number;
    /** Its standing memory, readable by every duty it holds. */
    memoryDocumentTitle?: string;
    /** Tokens spent across every duty it holds. */
    totalTokens?: number;
}

export interface AgentPageProps {
    agent: AgentProfileView;
    /** Every channel it belongs to, with the duties reporting into each. */
    channels: readonly AgentChannelDutiesView[];
    /** Notes its duties have left each other, most recent first. */
    handoffs?: readonly DutyHandoffView[];
    /** Reference "now" from the surface's clock. */
    now: number;
    onDutyOpen?: (dutyId: string) => void;
    onChannelOpen?: (channelId: string) => void;
    /** Opens the agent's standing memory document. */
    onOpenMemory?: () => void;
    /** Holds every duty this agent has at once. */
    onPauseAll?: () => void;
    /** Why nothing here can be acted on — an unreachable Rig, mostly. */
    unavailable?: string;
    className?: string;
    "data-testid"?: string;
    style?: CSSProperties;
}

const TOKENS = new Intl.NumberFormat("en-US");

function dutyTotal(channels: readonly AgentChannelDutiesView[]): number {
    return channels.reduce((total, entry) => total + entry.duties.length, 0);
}

function DutyRow(props: { duty: DutyView; now: number; onOpen?: (dutyId: string) => void }) {
    const { duty } = props;
    const meta: string[] = [dutyCadenceLabel(duty.cadence)];
    if (duty.queuedBehind !== undefined && duty.queuedBehind > 0) {
        meta.push(`queued behind ${duty.queuedBehind}`);
    }
    if (duty.lastReportAt !== undefined) {
        meta.push(`reported ${dutySinceLabel(duty.lastReportAt, props.now)}`);
    }
    const interactive = props.onOpen !== undefined;
    return (
        <li className="happy2-agent-page__duty" data-happy-desktop-ui="agent-page-duty">
            <button
                className="happy2-agent-page__duty-button"
                disabled={!interactive}
                onClick={interactive ? () => props.onOpen?.(duty.id) : undefined}
                type="button"
            >
                <DutyBadge
                    label={duty.charter}
                    now={props.now}
                    size="small"
                    status={duty.status}
                    wake={duty.wake}
                />
                <span className="happy2-agent-page__duty-meta">{meta.join(" · ")}</span>
                {duty.status === "blocked" && duty.blockedReason ? (
                    <span className="happy2-agent-page__duty-blocked">{duty.blockedReason}</span>
                ) : null}
            </button>
        </li>
    );
}

/**
 * AgentPage — one agent, and everything it is responsible for.
 *
 * This is the only surface where an agent's duties are visible as one picture.
 * Each channel sees only the duties that report to it, by design; a person who
 * needs to know what this participant is actually carrying — across every room
 * it belongs to, what its focuses have been handing each other, how much of it
 * runs at once, and what it costs — comes here.
 *
 * That makes it the accountability surface rather than a profile. Read-only and
 * stateless; the callbacks navigate or report intent.
 */
export function AgentPage(props: AgentPageProps) {
    const { agent, channels, now } = props;
    const handoffs = props.handoffs ?? [];
    const duties = dutyTotal(channels);
    return (
        <section
            className={["happy2-agent-page", props.className].filter(Boolean).join(" ")}
            data-happy-desktop-ui="agent-page"
            data-testid={props["data-testid"]}
            style={props.style}
        >
            {/* The header names the agent and nothing else: the role is a
                sentence, and it belongs beside the avatar where it is read once. */}
            <Toolbar height={SURFACE_HEADER_HEIGHT} title={agent.name} titleLevel={1} />
            {/* The scrollport spans its whole region; every measure belongs to
                the content wrapper inside it. */}
            <div className="happy2-agent-page__scroll" data-happy-desktop-ui="agent-page-scroll">
                <div
                    className="happy2-agent-page__content"
                    data-happy-desktop-ui="agent-page-content"
                >
                    <header
                        className="happy2-agent-page__identity"
                        data-happy-desktop-ui="agent-page-identity"
                    >
                        <Avatar
                            aria-label={agent.name}
                            imageUrl={agent.imageUrl}
                            initials={agent.initials}
                            size="lg"
                            tone={agent.tone}
                            type="agent"
                        />
                        {/* The surface header already names the agent; this block
                            is what it is carrying, not a second title. */}
                        <p className="happy2-agent-page__role">{agent.role}</p>
                        <div
                            className="happy2-agent-page__identity-actions"
                            data-happy-desktop-ui="agent-page-identity-actions"
                        >
                            <Button
                                disabled={props.onOpenMemory === undefined}
                                icon="doc"
                                onClick={() => props.onOpenMemory?.()}
                                size="small"
                                variant="secondary"
                            >
                                {agent.memoryDocumentTitle ?? "Standing memory"}
                            </Button>
                            <Button
                                disabled={
                                    props.unavailable !== undefined ||
                                    props.onPauseAll === undefined
                                }
                                icon="pause"
                                onClick={() => props.onPauseAll?.()}
                                size="small"
                                title={props.unavailable}
                                variant="ghost"
                            >
                                Pause all
                            </Button>
                        </div>
                    </header>

                    <dl
                        className="happy2-agent-page__stats"
                        data-happy-desktop-ui="agent-page-stats"
                    >
                        <div className="happy2-agent-page__stat">
                            <dt>Duties</dt>
                            <dd>{duties}</dd>
                        </div>
                        <div className="happy2-agent-page__stat">
                            <dt>Channels</dt>
                            <dd>{channels.length}</dd>
                        </div>
                        <div className="happy2-agent-page__stat">
                            <dt>Running</dt>
                            <dd>
                                {agent.running} / {agent.concurrency}
                            </dd>
                        </div>
                        {agent.totalTokens === undefined ? null : (
                            <div className="happy2-agent-page__stat">
                                <dt>Spent</dt>
                                <dd>{TOKENS.format(agent.totalTokens)} tokens</dd>
                            </div>
                        )}
                    </dl>

                    {props.unavailable === undefined ? null : (
                        <p
                            className="happy2-agent-page__unavailable"
                            data-happy-desktop-ui="agent-page-unavailable"
                        >
                            {props.unavailable}
                        </p>
                    )}

                    {channels.length === 0 ? (
                        <EmptyState
                            description="An agent takes on a duty to belong somewhere. This one holds none yet."
                            icon="agents"
                            title="No duties yet"
                        />
                    ) : (
                        channels.map((entry) => (
                            <section
                                className="happy2-agent-page__channel"
                                data-happy-desktop-ui="agent-page-channel"
                                key={entry.channel.id}
                            >
                                <h3 className="happy2-agent-page__channel-heading">
                                    <Icon aria-hidden name="hash" size={14} />
                                    {props.onChannelOpen === undefined ? (
                                        <span className="happy2-agent-page__channel-name">
                                            {entry.channel.name}
                                        </span>
                                    ) : (
                                        <button
                                            className="happy2-agent-page__channel-name happy2-agent-page__channel-name--button"
                                            onClick={() => props.onChannelOpen?.(entry.channel.id)}
                                            type="button"
                                        >
                                            {entry.channel.name}
                                        </button>
                                    )}
                                    <span className="happy2-agent-page__channel-count">
                                        {entry.duties.length}
                                    </span>
                                </h3>
                                <ul className="happy2-agent-page__duties">
                                    {entry.duties.map((duty) => (
                                        <DutyRow
                                            duty={duty}
                                            key={duty.id}
                                            now={now}
                                            onOpen={props.onDutyOpen}
                                        />
                                    ))}
                                </ul>
                            </section>
                        ))
                    )}

                    {handoffs.length === 0 ? null : (
                        <section
                            className="happy2-agent-page__handoffs-section"
                            data-happy-desktop-ui="agent-page-handoffs"
                        >
                            <h3 className="happy2-agent-page__channel-heading">
                                <Icon aria-hidden name="link" size={14} />
                                <span className="happy2-agent-page__channel-name">
                                    Between its duties
                                </span>
                                <span className="happy2-agent-page__channel-count">
                                    {handoffs.length}
                                </span>
                            </h3>
                            <ul className="happy2-agent-page__handoffs">
                                {handoffs.map((handoff) => (
                                    <li
                                        className="happy2-agent-page__handoff"
                                        data-happy-desktop-ui="agent-page-handoff"
                                        key={handoff.id}
                                    >
                                        <span className="happy2-agent-page__handoff-lane">
                                            <span className="happy2-agent-page__handoff-end">
                                                {handoff.fromLabel}
                                            </span>
                                            <Icon
                                                aria-label="hands to"
                                                name="arrow-right"
                                                size={12}
                                            />
                                            <span className="happy2-agent-page__handoff-end">
                                                {handoff.toLabel}
                                            </span>
                                        </span>
                                        <span className="happy2-agent-page__handoff-note">
                                            {handoff.note}
                                        </span>
                                        <span className="happy2-agent-page__handoff-meta">
                                            {dutySinceLabel(handoff.createdAt, now)}
                                            {handoff.wakeRequested ? " · asked to wake" : ""}
                                            {handoff.readAt === undefined ? " · unread" : ""}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
        </section>
    );
}
