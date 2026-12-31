import { Player } from "@tell-it/data-access";
import { campPicture, CampView } from "./camp-picture";

const player = (name: string, more: Partial<Player> = {}): Player => ({
    id: name,
    name,
    disconnected: false,
    afk: false,
    kickVotes: [],
    queuedStories: 0,
    look: 0,
    hasStory: true,
    ...more
});

const view: CampView = {
    screen: "fire",
    players: [player("Ben"), player("Me"), player("Cleo"), player("Dan", { disconnected: true })],
    myId: "Me",
    hostId: "Ben",
    isMyTurn: false,
    finishVotes: [],
    restartVotes: [],
    isStoryOver: false,
    lines: 0,
    lookOf: () => 1,
    seatSide: index => (["B", "R", "F", "L"] as const)[index]
};

const textsOf = (change: Partial<CampView>) =>
    campPicture({ ...view, ...change }).people.map(({ name, pose, text }) => `${name}: ${pose} ${text}`);

describe("campPicture", () => {
    it("puts me first and the others in passing order", () => {
        expect(textsOf({})).toEqual(["Me:  ", "Cleo: wait roasts one", "Dan:  is away", "Ben: wait roasts one"]);
    });

    it("shows who writes, who has a lot to do and who wants to read", () => {
        const players = [
            player("Ben", { queuedStories: 2 }),
            player("Me"),
            player("Cleo", { hasStory: false }),
            player("Dan")
        ];
        expect(textsOf({ players, isMyTurn: true, finishVotes: ["Dan"] })).toEqual([
            "Me:  your turn",
            "Cleo: write is writing",
            "Dan: yes says yes",
            "Ben: write has 2 stories"
        ]);
    });

    it("shows who starts and who wants another round", () => {
        expect(textsOf({ screen: "lobby" })[3]).toBe("Ben: wait starts the round");
        expect(textsOf({ screen: "again", restartVotes: ["Me"] }).slice(0, 2)).toEqual([
            "Me: yes are in",
            "Cleo: wait not yet"
        ]);
    });

    it("feeds the fire with every line, up to a point", () => {
        const fires = [0, 10, 24, 90].map(lines => campPicture({ ...view, lines }).fire);
        expect(fires[0]).toBe(0.5);
        expect(fires[1]).toBeGreaterThan(fires[0]);
        expect(fires[3]).toBe(fires[2]);
        expect(fires[3]).toBeLessThanOrEqual(1.51);
    });

    it("has names only where one looks at the people", () => {
        expect(campPicture(view).tags).toBe(true);
        expect(campPicture({ ...view, screen: "write" }).tags).toBe(false);
    });
});
