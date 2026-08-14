import type { CSSProperties } from "react";
import { Avatar } from "./Avatar";
import { DutyBadge } from "./DutyBadge";
import {
    dutyCadenceLabel,
    dutyCountLabel,
    dutySinceLabel,
    type DutyAgentView,
    type DutyView,
} from "./duty";
import { EmptyState } from "./EmptyState";

/** One agent present in a channel, with the duties that put it there. */
export interface ChannelMemberView {
    agent: DutyAgentView;
    /**
     * Only this agent's duties that report into *this* channel. An agent's
     * other duties belong to their own channels and are never listed here —
     * the agent's own page is the one place its whole roster is visible.
     */
    duties: readonly DutyView[];
}

export type ChannelMembersProps = {
    members: readonly ChannelMemberView[];
    /** Reference "now" from the surface's clock, for countdowns and elapsed text. */
    now: number;
    /** Opens the duty in full. Omit to render the roster as a reading. */
    onDutyOpen?: (dutyId: string) => void;
    /** Opens the agent that holds the duty. */
    onAgentOpen?: (agentId: string) => void;
    /** Why the duties cannot be acted on — an unreachable Rig, normally. */
    unavailable?: string;
    className?: string;
    "data-testid"?: string;
    style?: CSSProperties;
};

function memberDutyCount(members: readonly ChannelMemberView[]): number {
    return members.reduce((total, member) => total + member.duties.length, 0);
}

function agentCountLabel(count: number): string {
    return `${count} ${count === 1 ? "agent" : "agents"}`;
}

function DutyRow(props: {
    duty: DutyView;
    now: number;
    onOpen?: (dutyId: string) => void;
    unavailable?: string;
}) {
    const { duty } = props;
    const meta: string[] = [dutyCadenceLabel(duty.cadence)];
    if (duty.queuedBehind !== undefined && duty.queuedBehind > 0) {
        meta.push(`behind ${dutyCountLabel(duty.queuedBehind)}`);
    }
    if (duty.lastReportAt !== undefined) {
        meta.push(`reported ${dutySinceLabel(duty.lastReportAt, props.now)}`);
    }
    const interactive = props.onOpen !== undefined && props.unavailable === undefined;
    return (
        <li className="happy2-channel-members__duty" data-happy-desktop-ui="channel-members-duty">
            <button
                className="happy2-channel-members__duty-button"
                data-happy-desktop-ui="channel-members-duty-button"
                disabled={!interactive}
                onClick={interactive ? () => props.onOpen?.(duty.id) : undefined}
                title={props.unavailable}
                type="button"
            >
                <DutyBadge
                    label={duty.charter}
                    now={props.now}
                    size="small"
                    status={duty.status}
                    wake={duty.wake}
                />
                <span
                    className="happy2-channel-members__duty-meta"
                    data-happy-desktop-ui="channel-members-duty-meta"
                >
                    {meta.join(" · ")}
                </span>
                {duty.status === "blocked" && duty.blockedReason ? (
                    <span
                        className="happy2-channel-members__duty-blocked"
                        data-happy-desktop-ui="channel-members-duty-blocked"
                    >
                        {duty.blockedReason}
                    </span>
                ) : null}
            </button>
        </li>
    );
}

function MemberRow(props: {
    member: ChannelMemberView;
    now: number;
    onAgentOpen?: (agentId: string) => void;
    onDutyOpen?: (dutyId: string) => void;
    unavailable?: string;
}) {
    const { member } = props;
    const agentInteractive = props.onAgentOpen !== undefined;
    return (
        <li
            className="happy2-channel-members__member"
            data-happy-desktop-ui="channel-members-member"
        >
            <div
                className="happy2-channel-members__identity"
                data-happy-desktop-ui="channel-members-identity"
            >
                <Avatar
                    aria-label={member.agent.name}
                    imageUrl={member.agent.imageUrl}
                    initials={member.agent.initials}
                    size="sm"
                    tone={member.agent.tone}
                    type="agent"
                />
                {agentInteractive ? (
                    <button
                        className="happy2-channel-members__name happy2-channel-members__name--button"
                        data-happy-desktop-ui="channel-members-name"
                        onClick={() => props.onAgentOpen?.(member.agent.id)}
                        type="button"
                    >
                        {member.agent.name}
                    </button>
                ) : (
                    <span
                        className="happy2-channel-members__name"
                        data-happy-desktop-ui="channel-members-name"
                    >
                        {member.agent.name}
                    </span>
                )}
                <span
                    className="happy2-channel-members__member-count"
                    data-happy-desktop-ui="channel-members-member-count"
                >
                    {dutyCountLabel(member.duties.length)}
                </span>
            </div>
            <ul
                className="happy2-channel-members__duties"
                data-happy-desktop-ui="channel-members-duties"
            >
                {member.duties.map((duty) => (
                    <DutyRow
                        duty={duty}
                        key={duty.id}
                        now={props.now}
                        onOpen={props.onDutyOpen}
                        unavailable={props.unavailable}
                    />
                ))}
            </ul>
        </li>
    );
}

/**
 * ChannelMembers — who is on duty in this channel, and what they are here to
 * do.
 *
 * A channel's membership is its agents, and an agent is a member because it
 * holds a duty that reports here. That is the whole rule: nothing appears in
 * this roster that does not owe this channel a report, and an agent's duties in
 * other channels are deliberately invisible from here. It answers "who is
 * responsible for what in this room, and when does anything next happen"
 * without opening a session.
 *
 * Read-only and stateless; the callbacks navigate, they do not mutate.
 */
export function ChannelMembers(props: ChannelMembersProps) {
    const { members } = props;
    const duties = memberDutyCount(members);
    return (
        <section
            className={["happy2-channel-members", props.className].filter(Boolean).join(" ")}
            data-happy-desktop-ui="channel-members"
            data-testid={props["data-testid"]}
            style={props.style}
        >
            {members.length === 0 ? (
                <EmptyState
                    description="An agent joins a channel by taking on a duty that reports here."
                    icon="agents"
                    title="No one is on duty here"
                />
            ) : (
                <>
                    <h3
                        className="happy2-channel-members__heading"
                        data-happy-desktop-ui="channel-members-heading"
                    >
                        <span className="happy2-channel-members__heading-label">On duty here</span>
                        <span
                            className="happy2-channel-members__heading-count"
                            data-happy-desktop-ui="channel-members-heading-count"
                        >
                            {agentCountLabel(members.length)} · {dutyCountLabel(duties)}
                        </span>
                    </h3>
                    {props.unavailable === undefined ? null : (
                        <p
                            className="happy2-channel-members__unavailable"
                            data-happy-desktop-ui="channel-members-unavailable"
                        >
                            {props.unavailable}
                        </p>
                    )}
                    <ul
                        className="happy2-channel-members__list"
                        data-happy-desktop-ui="channel-members-list"
                    >
                        {members.map((member) => (
                            <MemberRow
                                key={member.agent.id}
                                member={member}
                                now={props.now}
                                onAgentOpen={props.onAgentOpen}
                                onDutyOpen={props.onDutyOpen}
                                unavailable={props.unavailable}
                            />
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}
