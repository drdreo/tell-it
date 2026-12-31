import { GameStatus, StoryData, UserOverview } from "@tell-it/domain";
import { applyMessage, EMPTY_ROOM, RoomState } from "./game/room-state";

export function user(name: string, more: Partial<UserOverview> = {}): UserOverview {
    const base = { disconnected: false, afk: false, kickVotes: [], queuedStories: 0, look: -1, hasStory: false };
    return { id: name.toLowerCase(), name, ...base, ...more };
}

export function story(author: string, turns: number, text = "A line."): StoryData {
    return { author, text, stats: { turns, words: 2, avgReadingTime: 1 } };
}

/** What the server says, played into a room */
export class TestRoom {
    state: RoomState = EMPTY_ROOM;

    constructor(private readonly myId = "me") {}

    users(...users: UserOverview[]): this {
        this.state = applyMessage(this.state, { type: "users_update", success: true, data: { users } }, this.myId);
        return this;
    }

    status(status: `${GameStatus}`): this {
        const data = { status: status as GameStatus };
        this.state = applyMessage(this.state, { type: "game_status", success: true, data }, this.myId);
        return this;
    }

    story(data: StoryData | null): this {
        this.state = applyMessage(this.state, { type: "story_update", success: true, data }, this.myId);
        return this;
    }

    stories(...stories: StoryData[]): this {
        this.state = applyMessage(this.state, { type: "final_stories", success: true, data: { stories } }, this.myId);
        return this;
    }

    votes(...votes: string[]): this {
        this.state = applyMessage(
            this.state,
            { type: "finish_vote_update", success: true, data: { votes } },
            this.myId
        );
        return this;
    }
}
