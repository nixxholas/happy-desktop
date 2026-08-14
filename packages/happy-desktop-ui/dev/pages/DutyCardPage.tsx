import { DutyCard } from "../../src/DutyCard";
import { ComponentPage, Specimen } from "../kit";
import { blockedDetail, dutyDetail, handoffs, NOW } from "./dutyFixtures";

/** The component plan this page documents. The selector and the page header read the same value. */
export const componentNumber = "C-265";

const controls = {
    onAmend: () => undefined,
    onOpenAgent: () => undefined,
    onOpenDuty: () => undefined,
    onOpenLog: () => undefined,
    onPause: () => undefined,
    onResume: () => undefined,
    onRetire: () => undefined,
    onRunNow: () => undefined,
};

export function DutyCardPage() {
    return (
        <ComponentPage
            number={componentNumber}
            summary="One standing commitment in full: its charter, the channel it reports into, the agent that holds it, its cadence and reporting contract, the envelope it runs under, what a cycle may spend, notes exchanged with its sibling duties, whether it is getting anywhere, and who asked for it. The envelope, budget, and health are the reason the card exists. Read-only; controls report intent."
            title="DutyCard"
        >
            <Specimen
                detail="a healthy duty sleeping on an armed wake, having handed one finding to a sibling focus"
                label="Sleeping"
                number="01"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard duty={dutyDetail} now={NOW} {...controls} />
                </div>
            </Specimen>

            <Specimen
                detail="stopped on something only a person can answer: it spends nothing while it waits, and the reason leads the card"
                label="Blocked"
                number="02"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard duty={blockedDetail} now={NOW} {...controls} />
                </div>
            </Specimen>

            <Specimen
                detail="held by a person: the pause control becomes resume, and everything else stays refused until it is running again"
                label="Paused"
                number="03"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard
                        duty={{ ...dutyDetail, status: "paused", wake: undefined }}
                        now={NOW}
                        {...controls}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="two focuses converging: one handoff received, one sent, each naming the sibling and whether it has been picked up"
                label="Handoffs both ways"
                number="04"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard
                        duty={{
                            ...dutyDetail,
                            handoffs: [
                                handoffs[0],
                                {
                                    ...handoffs[1],
                                    fromDutyId: dutyDetail.id,
                                    fromLabel: "Release watch",
                                },
                            ],
                        }}
                        now={NOW}
                        {...controls}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="finished for good: nothing can be run, amended, or retired again, and the log stays readable"
                label="Retired"
                number="05"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard
                        duty={{
                            ...dutyDetail,
                            status: "retired",
                            wake: undefined,
                            handoffs: [],
                        }}
                        now={NOW}
                        {...controls}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="the Rig is unreachable: every field stays readable and every control is disabled with the reason beneath them"
                label="Unavailable"
                number="06"
                stage="app"
            >
                <div style={{ width: "560px" }}>
                    <DutyCard
                        duty={dutyDetail}
                        now={NOW}
                        unavailable="This Rig is offline. The duty keeps running on the machine that owns it."
                        {...controls}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="360px content measure inside the 720×480 minimum desktop window; long charters, scopes, and notes wrap without horizontal overflow"
                label="Minimum desktop measure"
                number="07"
                stage="app"
            >
                <div style={{ width: "360px" }}>
                    <DutyCard duty={dutyDetail} now={NOW} {...controls} />
                </div>
            </Specimen>
        </ComponentPage>
    );
}
