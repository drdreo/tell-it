export enum GameStatus {
    Waiting = "waiting",
    Started = "started",
    Ended = "ended"
}

export type StoryStats = {
    avgReadingTime: number;
    words: number;
    turns: number;
};

export type StoryData = {
    /** While playing: only the latest line. In the final stories: all lines joined */
    text: string;
    /** Only in the final stories: every line on its own. Who wrote a line is never sent */
    lines?: string[];
    author: string;
    /** The id of that player right now, because names are not unique. Older servers leave it out */
    authorId?: string;
    stats: StoryStats;
};

export type UserOverview = {
    id: string;
    name: string;
    disconnected: boolean;
    afk: boolean;
    kickVotes: string[];
    queuedStories: number;
    /** Which of the drawn people they picked. -1: they did not pick one */
    look?: number;
    /** They passed on the first line of their own story */
    hasStory?: boolean;
};

export type RoomConfig = {
    spectatorsAllowed: boolean;
    isPublic: boolean;
    minUsers?: number;
    maxUsers?: number;
    afkDelay?: number;
    look?: number;
};
