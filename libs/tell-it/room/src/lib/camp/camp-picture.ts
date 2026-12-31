import { CampPerson, CampPicture, SeatSide } from "@tell-it/campfire";
import { fromSeatOf, isWriting, Player } from "@tell-it/data-access";
import { firstLetter } from "@tell-it/utils";
import { ScreenName } from "../screen";

/** What somebody does at the fire */
type Act = Pick<CampPerson, "pose" | "text">;

export interface CampView {
    screen: ScreenName;
    players: Player[];
    myId: string;
    hostId: string | undefined;
    /** There is something to write for me */
    isMyTurn: boolean;
    finishVotes: string[];
    restartVotes: string[];
    isStoryOver: boolean;
    lines: number;
    lookOf(player: Player): number;
    seatSide(index: number, count: number): SeatSide;
}

const MOST_LINES = 24;

export function campPicture(view: CampView): CampPicture {
    const people = fromSeatOf(view.players, view.myId);
    return {
        people: people.map((player, seat) => personAt(player, view.seatSide(seat, people.length), view)),
        fire: 0.5 + Math.min(view.lines, MOST_LINES) * 0.042,
        tags: view.screen === "lobby" || view.screen === "fire" || view.screen === "again"
    };
}

function personAt(player: Player, side: SeatSide, view: CampView): CampPerson {
    return {
        id: player.id,
        name: player.name,
        look: view.lookOf(player),
        letter: firstLetter(player.name),
        away: player.disconnected,
        me: player.id === view.myId,
        ...(player.disconnected ? { pose: "", text: "is away" } : actOf(player, side, view))
    };
}

function actOf(player: Player, side: SeatSide, view: CampView): Act {
    const isMe = player.id === view.myId;
    switch (view.screen) {
        case "arriving":
        case "lobby":
            if (isMe) {
                return { pose: "", text: "" };
            }
            return { pose: "wait", text: player.id === view.hostId ? "starts the round" : "is here" };
        case "write":
        case "fire":
            return playing(player, isMe, side, view);
        case "lanterns":
            return { pose: "yes", text: "" };
        case "story":
            return { pose: view.isStoryOver ? "yes" : "wait", text: "" };
        case "again":
            if (view.restartVotes.includes(player.id)) {
                return { pose: "yes", text: isMe ? "are in" : "is in" };
            }
            return { pose: "wait", text: isMe ? "" : "not yet" };
    }
}

function playing(player: Player, isMe: boolean, side: SeatSide, view: CampView): Act {
    if (view.finishVotes.includes(player.id)) {
        return { pose: "yes", text: isMe ? "said yes" : "says yes" };
    }
    if (isMe) {
        return { pose: "", text: view.isMyTurn ? "your turn" : "" };
    }
    if (player.queuedStories > 1) {
        return { pose: "write", text: `has ${player.queuedStories} stories` };
    }
    if (isWriting(player)) {
        return { pose: "write", text: "is writing" };
    }
    return { pose: "wait", text: RESTING[side] };
}

const RESTING: Record<SeatSide, string> = { F: "has cocoa", L: "roasts one", R: "roasts one", B: "" };
