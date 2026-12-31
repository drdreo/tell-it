import { RoomState } from "@tell-it/data-access";
import { GameStatus } from "@tell-it/domain";

export type ScreenName = "arriving" | "lobby" | "write" | "fire" | "lanterns" | "story" | "again";

export interface Screen {
    name: ScreenName;
    /** A new key is a new screen, also when the name stays: the next line, the next story */
    key: string;
}

interface View {
    isSeated: boolean;
    page: number;
    /** The line on the paper in front of me. Empty: I sit at the fire */
    deskKey: string;
}

export function screenOf(room: RoomState, view: View): Screen {
    if (!view.isSeated || room.status === null) {
        return { name: "arriving", key: "arriving" };
    }
    switch (room.status) {
        case GameStatus.Waiting:
            return { name: "lobby", key: "lobby" };
        case GameStatus.Started:
            return view.deskKey ? { name: "write", key: `write:${view.deskKey}` } : { name: "fire", key: "fire" };
        case GameStatus.Ended:
            return endOf(room, view.page);
    }
}

function endOf({ stories }: RoomState, page: number): Screen {
    if (page === 0) {
        return { name: "lanterns", key: "lanterns" };
    }
    return page <= (stories?.length ?? 0) ? { name: "story", key: `story:${page}` } : { name: "again", key: "again" };
}
