import type { CSSProperties } from "react";
import { DUTY_STATUS_LABELS, type DutyStatus, type DutyWake } from "./duty";
import { WaitRing, waitFinishDateLabel, waitRemainingLabel } from "./WaitRing";

export type DutyBadgeSize = "small" | "medium";

export type DutyBadgeProps = {
    status: DutyStatus;
    /**
     * The duty this marker stands for, when the row does not already name it.
     * Omit inside a card that has already said what the duty is.
     */
    label?: string;
    /**
     * The wake this duty has already armed. Drawn as the share of the interval
     * spent plus what is left of it, so a sleeping duty reads as scheduled
     * rather than as stalled.
     */
    wake?: DutyWake;
    /**
     * Reference "now" from the surface's own clock. This component owns no
     * timer: a second clock here would drift against the one already ticking.
     */
    now: number;
    size?: DutyBadgeSize;
    className?: string;
    "data-testid"?: string;
    style?: CSSProperties;
};

/** The countdown only means something while the duty is waiting on that wake. */
function wakeShown(status: DutyStatus, wake: DutyWake | undefined): wake is DutyWake {
    return wake !== undefined && (status === "sleeping" || status === "active");
}

/**
 * DutyBadge — what a duty is doing right now, in one line: its state, and when
 * it next wakes.
 *
 * It reuses the wait-ring treatment the conversation already uses for an agent
 * sitting inside a scheduled wait, so a sleeping duty and a waiting agent read
 * as the same kind of fact rather than as two inventions. The ring carries no
 * text of its own; the countdown belongs to this row's type.
 *
 * Read-only and stateless: every value flows from the duty projection it is
 * given.
 */
export function DutyBadge(props: DutyBadgeProps) {
    const size = props.size ?? "medium";
    const wake = props.wake;
    const showWake = wakeShown(props.status, wake);
    return (
        <span
            className={["happy2-duty-badge", props.className].filter(Boolean).join(" ")}
            data-happy-desktop-ui="duty-badge"
            data-size={size}
            data-status={props.status}
            data-testid={props["data-testid"]}
            style={props.style}
        >
            <span className="happy2-duty-badge__state" data-happy-desktop-ui="duty-badge-state">
                <span
                    aria-hidden="true"
                    className="happy2-duty-badge__dot"
                    data-happy-desktop-ui="duty-badge-dot"
                />
                {DUTY_STATUS_LABELS[props.status]}
            </span>
            {props.label === undefined ? null : (
                <span className="happy2-duty-badge__label" data-happy-desktop-ui="duty-badge-label">
                    {props.label}
                </span>
            )}
            {showWake ? (
                <span
                    className="happy2-duty-badge__wake"
                    data-happy-desktop-ui="duty-badge-wake"
                    title={`Next cycle ${waitFinishDateLabel(wake.dueAt)}`}
                >
                    <WaitRing
                        finishAt={wake.dueAt}
                        now={props.now}
                        size={size === "small" ? 12 : 14}
                        startedAt={wake.startedAt}
                    />
                    <span
                        className="happy2-duty-badge__countdown"
                        data-happy-desktop-ui="duty-badge-countdown"
                    >
                        {waitRemainingLabel(wake.dueAt - props.now)}
                    </span>
                </span>
            ) : null}
        </span>
    );
}
