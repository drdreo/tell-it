import { GameStatus, StoryData } from "@tell-it/domain";
import { RoomState } from "./room-state";

/** What I wrote and did not pass on yet */
export interface Draft {
    /** For which line it was written, see deskKey */
    key: string;
    text: string;
    /** It is on its way, but the server did not confirm it */
    sent?: boolean;
    /** The connection was lost since it was sent */
    unsure?: boolean;
}

/** opening: I start my own story. line: I continue one. empty: nothing to write */
export type Desk = "opening" | "line" | "empty";

/** Names the line I have to answer. It changes as soon as the server has my answer. Empty: nothing to write */
export function deskKey(room: string, state: RoomState, myId: string): string {
    const me = state.players.find(player => player.id === myId);
    if (!me || state.status !== GameStatus.Started) {
        return "";
    }
    if (!me.hasStory) {
        return `${room}|opening`;
    }
    if (!state.story) {
        return "";
    }
    const { author, text, stats } = state.story;
    return [room, author + namesake(state), stats.turns, text].join("|");
}

/** Tells the stories of players with the same name apart. Ids do not help, they change with every reconnect */
function namesake({ story, players }: RoomState): string {
    const sameName = players.filter(player => player.name === story?.author);
    const place = sameName.findIndex(player => player.id === story?.authorId);
    return place > 0 ? `|${place + 1}` : "";
}

export function deskOf(key: string, state: RoomState, draft: Draft | null): Desk {
    if (!key || (draft?.sent && draft.key === key)) {
        return "empty";
    }
    return state.story ? "line" : "opening";
}

/**
 * arrived: the server has it. waiting: not yet. unsure: I have something else to write now, but the server may also
 * have given my story to somebody else while I was gone
 */
export type Delivery = "nothing" | "waiting" | "arrived" | "unsure";

export function deliveryOf(draft: Draft | null, key: string): Delivery {
    if (!draft?.sent) {
        return "nothing";
    }
    if (draft.key === key) {
        return "waiting";
    }
    return draft.unsure ? "unsure" : "arrived";
}

/** The line that did not make it into the stories. Empty when everything was passed on */
export function lostLine(draft: Draft | null, state: RoomState): string {
    const text = draft?.text.trim() ?? "";
    if (!text) {
        return "";
    }
    const isIn = ({ lines, text: joined }: StoryData) =>
        lines ? lines.some(line => line.trim() === text) : joined.includes(text);
    return draft?.sent && state.stories?.some(isIn) ? "" : text;
}

/** Older servers only send the joined text */
export function linesOf(story: { text: string; lines?: string[] }): string[] {
    return story.lines ?? (story.text ? [story.text] : []);
}

/** The server ends the connection at longer messages */
const MAX_MESSAGE_BYTES = 2048;

export function isTooLong(text: string): boolean {
    const message = JSON.stringify({ type: "submit_text", data: { text } });
    return new TextEncoder().encode(message).length > MAX_MESSAGE_BYTES;
}
