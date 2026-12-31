import { story, TestRoom, user } from "../testing";
import { deliveryOf, deskKey, deskOf, isTooLong, linesOf, lostLine } from "./desk";

const started = (hasStory: boolean) => new TestRoom().users(user("Me", { hasStory }), user("Ben")).status("started");
const keyOf = (room: TestRoom) => deskKey("LAKE", room.state, "me");

describe("desk", () => {
    it("is empty outside of a round and for people without a seat", () => {
        expect(keyOf(new TestRoom().users(user("Me")).status("waiting"))).toBe("");
        expect(deskKey("LAKE", started(false).state, "stranger")).toBe("");
    });

    it("starts with my own story, then waits for the stories of the others", () => {
        const room = started(false);
        expect(deskOf(keyOf(room), room.state, null)).toBe("opening");
        room.story(null);
        expect(deskOf(keyOf(room), room.state, null)).toBe("empty");
        room.story(story("Ben", 1));
        expect(deskOf(keyOf(room), room.state, null)).toBe("line");
    });

    it("follows a line until the server has it", () => {
        const room = started(true).story(story("Ben", 1));
        const draft = { key: keyOf(room), text: "Then it rained.", sent: true };
        expect(deskOf(keyOf(room), room.state, draft)).toBe("empty");
        expect(deliveryOf(draft, keyOf(room))).toBe("waiting");
        room.story(story("Ben", 3));
        expect(deliveryOf(draft, keyOf(room))).toBe("arrived");
        expect(deskOf(keyOf(room), room.state, draft)).toBe("line");
        expect(deliveryOf({ ...draft, sent: false }, keyOf(room))).toBe("nothing");
    });

    it("finds the line that came too late", () => {
        const room = started(true).stories({ ...story("Ben", 2), lines: ["One.", "Then it rained."] });
        const draft = { key: "k", text: " Then it rained. " };
        expect(lostLine(draft, room.state)).toBe("Then it rained.");
        expect(lostLine({ ...draft, sent: true }, room.state)).toBe("");
        expect(lostLine({ ...draft, text: "Snow.", sent: true }, room.state)).toBe("Snow.");
        expect(lostLine(null, room.state)).toBe("");
    });

    it("compares whole lines when the server sends them", () => {
        const draft = { key: "k", text: "No", sent: true };
        const room = started(true).stories({ ...story("Ben", 1), text: "Nobody knew.", lines: ["Nobody knew."] });
        expect(lostLine(draft, room.state)).toBe("No");
        expect(lostLine(draft, started(true).stories({ ...story("Ben", 1), text: "One. No" }).state)).toBe("");
    });

    it("tells the same first line of two players with the same name apart", () => {
        const twins = new TestRoom()
            .users(user("Me", { hasStory: true }), user("Sam", { id: "s1" }), user("Sam", { id: "s2" }))
            .status("started");
        const first = keyOf(twins.story({ ...story("Sam", 1), authorId: "s1" }));
        expect(keyOf(twins.story({ ...story("Sam", 1), authorId: "s2" }))).not.toBe(first);
        expect(keyOf(twins.story(story("Sam", 1)))).toBe(first);
    });

    it("does not know if a line arrived when the connection was lost and the story moved", () => {
        const room = started(true).story(story("Ben", 3));
        const draft = { key: "LAKE|Ben|1|A line.", text: "Then it rained.", sent: true, unsure: true };
        expect(deliveryOf(draft, keyOf(room))).toBe("unsure");
        expect(deliveryOf({ ...draft, key: keyOf(room) }, keyOf(room))).toBe("waiting");
    });

    it("shows the joined text when an older server sends no lines", () => {
        expect(linesOf({ text: "One. Two." })).toEqual(["One. Two."]);
        expect(linesOf({ text: "One. Two.", lines: ["One", "Two."] })).toEqual(["One", "Two."]);
    });

    it("knows how much the server takes", () => {
        expect(isTooLong("a".repeat(2000))).toBe(false);
        expect(isTooLong("a".repeat(2048))).toBe(true);
        expect(isTooLong("🦊".repeat(512))).toBe(true);
    });
});
