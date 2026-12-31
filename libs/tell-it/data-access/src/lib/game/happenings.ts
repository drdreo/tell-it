import { GameStatus } from "@tell-it/domain";
import { passedLine, Player, RoomState, sameSeat } from "./room-state";

/** What changed between two states, as things one can tell or show */
export type Happening =
    | { kind: "status"; status: GameStatus }
    | { kind: "satDown"; player: Player }
    | { kind: "lostConnection"; player: Player }
    /** giver: who passed the line on. opening: it was the first line of the story */
    | { kind: "line"; giver: Player; receiver: Player; opening: boolean }
    | { kind: "storyArrived" }
    | { kind: "wantsToRead"; player: Player };

export function happeningsBetween(before: RoomState, after: RoomState, myId: string): Happening[] {
    if (after.status !== null && before.status !== after.status) {
        return [{ kind: "status", status: after.status }];
    }
    return [
        ...aboutPlayers(before, after, myId),
        ...(after.status === GameStatus.Started ? aboutTheRound(before, after, myId) : [])
    ];
}

function aboutPlayers(before: RoomState, after: RoomState, myId: string): Happening[] {
    return after.players.flatMap((player, seat): Happening[] => {
        const known = sameSeat(before.players, player, seat);
        if (!known) {
            return player.id === myId ? [] : [{ kind: "satDown", player }];
        }
        return player.disconnected && !known.disconnected ? [{ kind: "lostConnection", player }] : [];
    });
}

function aboutTheRound(before: RoomState, after: RoomState, myId: string): Happening[] {
    const happenings: Happening[] = [];
    const line = passedLine(before.players, after.players);
    if (line) {
        const giver = after.players[line.giver];
        happenings.push({ kind: "line", giver, receiver: after.players[line.receiver], opening: line.opening });
    }
    if (after.story && !before.story) {
        happenings.push({ kind: "storyArrived" });
    }
    const asker = after.players.find(
        ({ id }) => id !== myId && after.finishVotes.includes(id) && !before.finishVotes.includes(id)
    );
    if (asker) {
        happenings.push({ kind: "wantsToRead", player: asker });
    }
    return happenings;
}
