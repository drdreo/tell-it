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

/** The player whose first line was just passed on. It is the one before the player who got it, nobody else gave a line */
function openerSeat(state: RoomState, users: readonly UserOverview[]): number {
    if (state.status !== GameStatus.Started) {
        return -1;
    }
    const growth = users.map((user, seat) => queueGrowth(state.players, user, seat));
    const receiver = growth.findIndex(change => change > 0);
    return receiver < 0 || growth.some(change => change < 0) ? -1 : (receiver - 1 + users.length) % users.length;
}

function queueGrowth(players: readonly Player[], user: UserOverview, seat: number): number {
    const before = sameSeat(players, user, seat);
    return before ? user.queuedStories - before.queuedStories : 0;
}

function withUsers(state: RoomState, users: readonly UserOverview[]): RoomState {
    const opener = openerSeat(state, users);
    const players = users.map((user, seat) => {
        const before = sameSeat(state.players, user, seat);
        // Older servers do not tell who has a story
        const hasStory = user.hasStory ?? (seat === opener || before?.hasStory || false);
        return { ...user, look: user.look ?? -1, hasStory };
    });
    const passedOn = sumOf(users, (user, seat) => Math.max(0, queueGrowth(state.players, user, seat)));
    return { ...state, players, lines: state.status === GameStatus.Started ? state.lines + passedOn : state.lines };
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
