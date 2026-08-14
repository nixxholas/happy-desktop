import { DutyBadge } from "../../src/DutyBadge";
import type { DutyStatus } from "../../src/duty";
import { ComponentPage, Specimen } from "../kit";
import { NOW } from "./dutyFixtures";

/** The component plan this page documents. The selector and the page header read the same value. */
export const componentNumber = "C-263";

const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

const STATUSES: readonly DutyStatus[] = [
    "active",
    "working",
    "sleeping",
    "blocked",
    "paused",
    "retired",
];

const column = {
    alignItems: "flex-start",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
} as const;

export function DutyBadgePage() {
    return (
        <ComponentPage
            number={componentNumber}
            summary="What a duty is doing right now, in one line: its state as a coloured dot and word, the charter it stands for, and the share of its armed wake already spent. Reuses the conversation's wait-ring treatment so a sleeping duty and a waiting agent read as the same kind of fact. Read-only; owns no timer."
            title="DutyBadge"
        >
            <Specimen
                detail="every state a duty can be in, at the default medium size"
                label="States"
                number="01"
                stage="surface"
            >
                <div style={column}>
                    {STATUSES.map((status) => (
                        <DutyBadge key={status} now={NOW} status={status} />
                    ))}
                </div>
            </Specimen>

            <Specimen
                detail="a sleeping duty with its next cycle armed: the ring fills as the interval is spent, and the countdown says what is left"
                label="Armed wake"
                number="02"
                stage="surface"
            >
                <div style={column}>
                    <DutyBadge
                        now={NOW}
                        status="sleeping"
                        wake={{ startedAt: NOW - 25 * MINUTE, dueAt: NOW + 5 * MINUTE }}
                    />
                    <DutyBadge
                        now={NOW}
                        status="sleeping"
                        wake={{ startedAt: NOW - 3 * HOUR, dueAt: NOW + HOUR }}
                    />
                    <DutyBadge
                        now={NOW}
                        status="active"
                        wake={{ startedAt: NOW - 12 * HOUR, dueAt: NOW + 3 * DAY }}
                    />
                    <DutyBadge
                        now={NOW}
                        status="sleeping"
                        wake={{ startedAt: NOW - 59_000, dueAt: NOW + 40_000 }}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="with the charter it stands for; the commitment is the bright part and the clock is not"
                label="Labelled"
                number="03"
                stage="surface"
            >
                <div style={{ ...column, width: "460px" }}>
                    <DutyBadge
                        label="Watch the release branch for failing checks."
                        now={NOW}
                        status="sleeping"
                        wake={{ startedAt: NOW - 19 * MINUTE, dueAt: NOW + 11 * MINUTE }}
                    />
                    <DutyBadge
                        label="Keep dependencies current and open one upgrade at a time."
                        now={NOW}
                        status="working"
                    />
                    <DutyBadge
                        label="Run pending migrations on the staging database every night."
                        now={NOW}
                        status="blocked"
                    />
                </div>
            </Specimen>

            <Specimen
                detail="the small size used inside a roster row, beside the medium default"
                label="Sizes"
                number="04"
                stage="surface"
            >
                <div style={{ ...column, width: "460px" }}>
                    <DutyBadge
                        label="Triage new issues and summarise anything urgent."
                        now={NOW}
                        size="medium"
                        status="sleeping"
                        wake={{ startedAt: NOW - 40 * MINUTE, dueAt: NOW + 5 * MINUTE }}
                    />
                    <DutyBadge
                        label="Triage new issues and summarise anything urgent."
                        now={NOW}
                        size="small"
                        status="sleeping"
                        wake={{ startedAt: NOW - 40 * MINUTE, dueAt: NOW + 5 * MINUTE }}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="a charter longer than its measure truncates at the end of the line while the state and countdown keep their lanes"
                label="Constrained measure"
                number="05"
                stage="surface"
            >
                <div style={{ ...column, width: "280px" }}>
                    <DutyBadge
                        label="Keep the public API reference in step with the exported surface of every package"
                        now={NOW}
                        size="small"
                        status="sleeping"
                        wake={{ startedAt: NOW - 2 * HOUR, dueAt: NOW + 2 * HOUR }}
                    />
                </div>
            </Specimen>
        </ComponentPage>
    );
}
