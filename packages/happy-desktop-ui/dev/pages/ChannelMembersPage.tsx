import { ChannelMembers } from "../../src/ChannelMembers";
import { ComponentPage, Specimen } from "../kit";
import { members, NOW } from "./dutyFixtures";

/** The component plan this page documents. The selector and the page header read the same value. */
export const componentNumber = "C-264";

export function ChannelMembersPage() {
    return (
        <ComponentPage
            number={componentNumber}
            summary="Who is on duty in one channel, and what they are here to do. An agent is a member because it holds a duty reporting into this channel; its duties elsewhere are deliberately invisible from here. Answers who is responsible for what and when anything next happens, without opening a session. Read-only."
            title="ChannelMembers"
        >
            <Specimen
                detail="three agents, four duties: one sleeping with an armed wake, one working, one queued behind its own siblings, one blocked on a person"
                label="Populated"
                number="01"
                stage="surface"
            >
                <div style={{ width: "420px" }}>
                    <ChannelMembers
                        members={members}
                        now={NOW}
                        onAgentOpen={() => undefined}
                        onDutyOpen={() => undefined}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="one agent holding one duty — the ordinary case a channel starts from"
                label="Single member"
                number="02"
                stage="surface"
            >
                <div style={{ width: "420px" }}>
                    <ChannelMembers
                        members={members.slice(1, 2)}
                        now={NOW}
                        onAgentOpen={() => undefined}
                        onDutyOpen={() => undefined}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="no navigation supplied: the roster stays a full reading and only the affordance goes"
                label="Reading only"
                number="03"
                stage="surface"
            >
                <div style={{ width: "420px" }}>
                    <ChannelMembers members={members.slice(0, 1)} now={NOW} />
                </div>
            </Specimen>

            <Specimen
                detail="the Rig is unreachable: every duty stays visible and readable while its controls are refused with the reason"
                label="Unavailable"
                number="04"
                stage="surface"
            >
                <div style={{ width: "420px" }}>
                    <ChannelMembers
                        members={members}
                        now={NOW}
                        onAgentOpen={() => undefined}
                        onDutyOpen={() => undefined}
                        unavailable="This Rig is offline. Duties keep running on the machine that owns them."
                    />
                </div>
            </Specimen>

            <Specimen
                detail="a channel nobody has taken responsibility for yet"
                label="Empty"
                number="05"
                stage="surface"
            >
                <div style={{ width: "420px" }}>
                    <ChannelMembers members={[]} now={NOW} />
                </div>
            </Specimen>

            <Specimen
                detail="280px measure inside the 720×480 minimum desktop window; charters and meta lines truncate rather than overflow"
                label="Minimum desktop measure"
                number="06"
                stage="surface"
            >
                <div style={{ width: "280px" }}>
                    <ChannelMembers
                        members={members}
                        now={NOW}
                        onAgentOpen={() => undefined}
                        onDutyOpen={() => undefined}
                    />
                </div>
            </Specimen>
        </ComponentPage>
    );
}
