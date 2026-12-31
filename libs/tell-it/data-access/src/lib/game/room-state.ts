import { GameStatus, StoryData, UserOverview, WebSocketSuccessEvent } from "@tell-it/domain";

export type Player = UserOverview & {
    /** -1: they did not pick one */
    look: number;
    /** They passed on the first line of their own story */
    hasStory: boolean;
};

export interface RoomState {
    /** null: the server did not tell yet */
    status: GameStatus | null;
    /** In passing order */
    players: Player[];
    /** The line I have to continue */
    story: StoryData | null;
    finishVotes: string[];
    restartVotes: string[];
    /** null: not told yet */
    stories: StoryData[] | null;
    /** Empty: nobody chose. null: this server does not know places */
    place: string | null;
    /** How many lines were passed on in this round */
    lines: number;
}

export const EMPTY_ROOM: RoomState = {
    status: null,
    players: [],
    story: null,
    finishVotes: [],
    restartVotes: [],
    stories: null,
    place: null,
    lines: 0
};

/** The state after a message of the server */
export function applyMessage(state: RoomState, message: WebSocketSuccessEvent, myId: string): RoomState {
    switch (message.type) {
        case "users_update":
            return withUsers(state, message.data.users);
        case "game_status":
            return withStatus(state, message.data.status);
        case "story_update":
            return withStory(state, message.data?.text ? message.data : null, myId);
        case "finish_vote_update":
            return { ...state, finishVotes: message.data.votes };
        case "restart_vote_update":
            return { ...state, restartVotes: message.data.votes };
        case "final_stories":
            return { ...state, stories: message.data.stories, lines: sumOf(message.data.stories, s => s.stats.turns) };
        case "place_update":
            return { ...state, place: message.data.place };
        default:
            return state;
    }
}

/** Every player gets a new id with every reconnect, but keeps the seat */
export function sameSeat(players: readonly Player[], user: UserOverview, seat: number): Player | undefined {
    const byId = players.find(player => player.id === user.id);
    const bySeat = players[seat];
    return byId ?? (bySeat?.name === user.name ? bySeat : undefined);
}

/** A line that was passed on. Giver and receiver are seats. opening: it was the first line of the story */
export interface PassedLine {
    giver: number;
    receiver: number;
    opening: boolean;
}

/**
 * The line between two lists of players. Stories also move without a new line: those of players who are gone or
 * were voted out go on to somebody else.
 */
export function passedLine(before: readonly Player[], users: readonly UserOverview[]): PassedLine | null {
    const growth = users.map((user, seat) => queueGrowth(before, user, seat));
    const receiver = growth.findIndex(change => change > 0);
    const giver = growth.findIndex(change => change < 0);
    if (receiver < 0 || users.length < before.length || users[giver]?.disconnected) {
        return null;
    }
    return giver < 0
        ? { giver: presentBefore(users, receiver), receiver, opening: true }
        : { giver, receiver, opening: false };
}

/** Stories skip everybody who is gone, so the writer is the last one before the receiver who is here */
function presentBefore(users: readonly UserOverview[], receiver: number): number {
    const seats = users.map((_, steps) => (receiver - 1 - steps + 2 * users.length) % users.length);
    return seats.find(seat => !users[seat].disconnected) ?? seats[0];
}

function queueGrowth(players: readonly Player[], user: UserOverview, seat: number): number {
    const before = sameSeat(players, user, seat);
    return before ? user.queuedStories - before.queuedStories : 0;
}

function withUsers(state: RoomState, users: readonly UserOverview[]): RoomState {
    const line = state.status === GameStatus.Started ? passedLine(state.players, users) : null;
    const opener = line?.opening ? line.giver : -1;
    const players = users.map((user, seat) => {
        const before = sameSeat(state.players, user, seat);
        // Older servers do not tell who has a story
        const hasStory = user.hasStory ?? (seat === opener || before?.hasStory || false);
        return { ...user, look: user.look ?? -1, hasStory };
    });
    return { ...withNewIds(state, users), players, lines: state.lines + (line ? 1 : 0) };
}

/** The stories stay with their author when the id of the author changes */
function withNewIds(state: RoomState, users: readonly UserOverview[]): RoomState {
    const newIds = new Map(users.map((user, seat) => [sameSeat(state.players, user, seat)?.id, user.id]));
    const follow = (story: StoryData): StoryData => {
        const newId = story.authorId && newIds.get(story.authorId);
        return newId && newId !== story.authorId ? { ...story, authorId: newId } : story;
    };
    return { ...state, story: state.story && follow(state.story), stories: state.stories?.map(follow) ?? null };
}

function withStatus(state: RoomState, status: GameStatus): RoomState {
    if (status === state.status) {
        return state;
    }
    if (state.status === null || status === GameStatus.Ended) {
        return { ...state, status };
    }
    return {
        ...state,
        status,
        players: state.players.map(player => ({ ...player, hasStory: false })),
        story: null,
        finishVotes: [],
        restartVotes: [],
        stories: null,
        lines: 0
    };
}

function withStory(state: RoomState, story: StoryData | null, myId: string): RoomState {
    if (state.status !== GameStatus.Started) {
        return { ...state, story };
    }
    // Only players with an own story get this message
    const players = state.players.map(player => (player.id === myId ? { ...player, hasStory: true } : player));
    return { ...state, story, players };
}

/** After a reload nobody tells how many lines there were. All stories grow at about the same speed */
export function estimateLines(state: RoomState): number {
    const owners = state.players.filter(player => player.hasStory).length;
    return Math.max(state.lines, owners, (state.story?.stats.turns ?? 0) * owners);
}

function sumOf<Item>(items: readonly Item[], value: (item: Item, index: number) => number): number {
    return items.reduce((sum, item, index) => sum + value(item, index), 0);
}
