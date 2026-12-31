import { FireSituation, fireWords, matesWords, toPaperWords } from "./fire-words";

const quiet: FireSituation = {
    desk: "empty",
    hasSeenLine: false,
    isMyStory: false,
    waiting: 0,
    writers: [],
    away: [],
    friends: 3
};

describe("fireWords", () => {
    it.each<[Partial<FireSituation>, string, string]>([
        [{ desk: "opening" }, "Your story needs a beginning", ""],
        [{ desk: "line", waiting: 1 }, "A story is here for you", "One line. That is all you get."],
        [{ desk: "line", waiting: 1, isMyStory: true }, "Your story came back", "One line. That is all you get."],
        [{ desk: "line", waiting: 2 }, "A story is here for you", "1 more story after this one."],
        [{ desk: "line", waiting: 1, hasSeenLine: true }, "Your line is waiting", ""],
        [{ writers: ["Ben"] }, "Ben is writing", ""],
        [{ writers: ["Ben", "Cleo"] }, "Ben and Cleo are writing", ""],
        [{ writers: ["Ben", "Cleo", "Dan"] }, "Everyone is writing", ""],
        [{ writers: ["Ben"], away: ["Dan"] }, "Ben is writing", "Dan is away. The stories go on."],
        [{ writers: ["Ben"], away: ["Dan", "Eva"] }, "Ben is writing", "Dan and Eva are away. The stories go on."],
        [{ away: ["Dan"] }, "Dan is away", "You can wait, or finish and read."],
        [{}, "A story is on its way", ""]
    ])("%j", (change, title, hint) => {
        expect(fireWords({ ...quiet, ...change })).toEqual({ title, hint });
    });
});

describe("matesWords", () => {
    it("tells who writes at the same time", () => {
        expect(matesWords([])).toBe("Everyone is waiting for you");
        expect(matesWords(["Ben"])).toBe("Ben is writing too");
        expect(matesWords(["Ben", "Cleo"])).toBe("Ben and Cleo are writing too");
        expect(matesWords(["Ben", "Cleo", "Dan"])).toBe("3 friends are writing too");
    });
});

describe("toPaperWords", () => {
    it("names the way back to the paper", () => {
        expect(toPaperWords("empty", true)).toBe("");
        expect(toPaperWords("opening", true)).toBe("Write it");
        expect(toPaperWords("line", false)).toBe("Read the line");
        expect(toPaperWords("line", true)).toBe("Keep writing");
    });
});
