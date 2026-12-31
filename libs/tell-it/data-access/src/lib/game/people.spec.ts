import { TestRoom, user } from "../testing";
import { fromSeatOf, hostOf, isWriting, looksOf, nextReader, present } from "./people";

const playersOf = (...users: ReturnType<typeof user>[]) => new TestRoom().users(...users).state.players;

describe("people", () => {
    const three = playersOf(user("Anna", { disconnected: true }), user("Ben"), user("Me"));

    it("goes around the fire", () => {
        expect(fromSeatOf(three, "me").map(({ name }) => name)).toEqual(["Me", "Anna", "Ben"]);
    });

    it("passes stories to the next one who is here", () => {
        expect(nextReader(three, "ben")?.name).toBe("Me");
        expect(nextReader(three, "me")?.name).toBe("Ben");
        expect(nextReader(three, "nobody")).toBeUndefined();
        const alone = playersOf(user("Me"), user("Anna", { disconnected: true }), user("Ben", { disconnected: true }));
        expect(nextReader(alone, "me")?.name).toBe("Anna");
        expect(nextReader(playersOf(user("Me")), "me")).toBeUndefined();
    });

    it("counts and asks only people who are here", () => {
        expect(present(three)).toHaveLength(2);
        expect(hostOf(three)?.name).toBe("Ben");
    });

    it("knows who writes", () => {
        const [away, waiting, opening, busy] = playersOf(
            user("A", { disconnected: true }),
            user("B", { hasStory: true }),
            user("C"),
            user("D", { hasStory: true, queuedStories: 2 })
        ).map(isWriting);
        expect([away, waiting, opening, busy]).toEqual([false, false, true, true]);
    });

    it("gives free looks to those who did not pick one, in the order of the seats", () => {
        const looks = looksOf(playersOf(user("A"), user("B", { look: 0 }), user("C"), user("D", { look: 9 })), 8);
        expect([...looks]).toEqual([
            ["b", 0],
            ["d", 1],
            ["a", 2],
            ["c", 3]
        ]);
    });

    it("repeats looks when there are more people than looks", () => {
        const looks = looksOf(playersOf(user("A"), user("B"), user("C")), 2);
        expect([...looks.values()]).toEqual([0, 1, 0]);
    });
});
