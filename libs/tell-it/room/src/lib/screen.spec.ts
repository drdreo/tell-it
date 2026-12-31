import { EMPTY_ROOM, RoomState } from "@tell-it/data-access";
import { GameStatus, StoryData } from "@tell-it/domain";
import { screenOf } from "./screen";

const story: StoryData = { author: "Ben", text: "A.", stats: { turns: 1, words: 1, avgReadingTime: 1 } };
const room = (status: GameStatus | null, more: Partial<RoomState> = {}): RoomState => ({
    ...EMPTY_ROOM,
    status,
    ...more
});
const view = { isSeated: true, page: 0, deskKey: "" };

describe("screenOf", () => {
    it("waits until the state is known and I have a seat", () => {
        expect(screenOf(room(null), view).name).toBe("arriving");
        expect(screenOf(room(GameStatus.Waiting), { ...view, isSeated: false }).name).toBe("arriving");
    });

    it("shows the lobby, then the paper or the fire", () => {
        expect(screenOf(room(GameStatus.Waiting), view).name).toBe("lobby");
        expect(screenOf(room(GameStatus.Started), view).name).toBe("fire");
        expect(screenOf(room(GameStatus.Started), { ...view, deskKey: "a" }).name).toBe("write");
    });

    it("takes a new paper for every line", () => {
        const [first, second] = ["a", "b"].map(deskKey => screenOf(room(GameStatus.Started), { ...view, deskKey }));
        expect(first.key).not.toBe(second.key);
    });

    it("goes from the lanterns through all stories to the next round", () => {
        const ended = room(GameStatus.Ended, { stories: [story, story] });
        const names = [0, 1, 2, 3].map(page => screenOf(ended, { ...view, page }).name);
        expect(names).toEqual(["lanterns", "story", "story", "again"]);
        expect(screenOf(room(GameStatus.Ended), { ...view, page: 1 }).name).toBe("again");
    });
});
