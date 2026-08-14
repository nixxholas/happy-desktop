import { AgentPage } from "../../src/pages/agent/AgentPage";
import { ComponentPage, FullScreenSpecimen, Specimen } from "../kit";
import { agentChannels, agentProfile, handoffs, NOW } from "./dutyFixtures";

/** The component plan this page documents. The selector and the page header read the same value. */
export const componentNumber = "C-266";

const handlers = {
    onChannelOpen: () => undefined,
    onDutyOpen: () => undefined,
    onOpenMemory: () => undefined,
    onPauseAll: () => undefined,
};

export function AgentBlueprintPage() {
    return (
        <ComponentPage
            number={componentNumber}
            summary="One agent and everything it is responsible for. The only surface where an agent's duties are visible as one picture: each channel sees only what reports to it, so this is where a person learns what a participant is actually carrying across every room, what its focuses have been handing each other, how much runs at once, and what it costs. An accountability surface, not a profile."
            title="AgentPage"
        >
            <FullScreenSpecimen
                detail="the whole surface at the 720×480 Electron minimum: five duties across three channels, one running against a concurrency of two"
                label="Minimum desktop window"
                number="01"
            >
                <AgentPage
                    agent={agentProfile}
                    channels={agentChannels}
                    handoffs={handoffs}
                    now={NOW}
                    {...handlers}
                />
            </FullScreenSpecimen>

            <Specimen
                detail="duties grouped by the channel each answers to, with the handoffs between them beneath"
                label="Populated"
                number="02"
                stage="surface"
            >
                <div style={{ display: "flex", height: "620px", width: "760px" }}>
                    <AgentPage
                        agent={agentProfile}
                        channels={agentChannels}
                        handoffs={handoffs}
                        now={NOW}
                        {...handlers}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="an agent that belongs nowhere yet: it takes on a duty to join a channel"
                label="No duties"
                number="03"
                stage="surface"
            >
                <div style={{ display: "flex", height: "440px", width: "760px" }}>
                    <AgentPage
                        agent={{ ...agentProfile, running: 0, totalTokens: undefined }}
                        channels={[]}
                        now={NOW}
                        {...handlers}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="at its concurrency limit with nothing exchanged between its focuses; every duty stays readable"
                label="At capacity, no handoffs"
                number="04"
                stage="surface"
            >
                <div style={{ display: "flex", height: "560px", width: "760px" }}>
                    <AgentPage
                        agent={{ ...agentProfile, running: 2 }}
                        channels={agentChannels}
                        now={NOW}
                        {...handlers}
                    />
                </div>
            </Specimen>

            <Specimen
                detail="the Rig is unreachable: the roster stays fully readable, holding every duty is refused with the reason, and the memory document is still openable"
                label="Unavailable"
                number="05"
                stage="surface"
            >
                <div style={{ display: "flex", height: "560px", width: "760px" }}>
                    <AgentPage
                        agent={agentProfile}
                        channels={agentChannels}
                        handoffs={handoffs}
                        now={NOW}
                        unavailable="This Rig is offline. Its duties keep running on the machine that owns them."
                        {...handlers}
                    />
                </div>
            </Specimen>
        </ComponentPage>
    );
}
