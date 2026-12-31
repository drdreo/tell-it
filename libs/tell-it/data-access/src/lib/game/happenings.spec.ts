import { story, TestRoom, user } from "../testing";
import { happeningsBetween } from "./happenings";

function after(room: TestRoom, change: (room: TestRoom) => void) {
    const before = room.state;
    change(room);
    return happeningsBetween(before, room.state, "me");
}

describe("happenings", () => {
    it("tells who sat down and who lost the connection", () => {
        const room = new TestRoom().users(user("Me")).status("waiting");
        expect(after(room, r => r.users(user("Me"), user("Ben")))).toMatchObject([
            { kind: "satDown", player: { name: "Ben" } }
        ]);
        expect(after(room, r => r.users(user("Me"), user("Ben", { disconnected: true })))).toMatchObject([
            { kind: "lostConnection", player: { name: "Ben" } }
        ]);
        expect(after(room, r => r.users(user("Me"), user("Ben", { id: "ben2" })))).toEqual([]);
    });

    it("knows where the plane of a new story starts", () => {
        const room = new TestRoom().users(user("Me"), user("Ben"), user("Cleo")).status("started");
        const opening = after(room, r => r.users(user("Me", { queuedStories: 1 }), user("Ben"), user("Cleo")));
        expect(opening).toMatchObject([
            { kind: "line", giver: { name: "Cleo" }, receiver: { name: "Me" }, opening: true }
        ]);
        const next = after(room, r => r.users(user("Me"), user("Ben", { queuedStories: 1 }), user("Cleo")));
        expect(next).toMatchObject([
            { kind: "line", giver: { name: "Me" }, receiver: { name: "Ben" }, opening: false }
        ]);
    });

    it("does not take stories that move for new lines", () => {
        const away = (stories: number) => user("Ben", { disconnected: true, queuedStories: stories });
        const room = new TestRoom()
            .users(user("Me"), user("Ben", { queuedStories: 2 }), user("Cleo"))
            .status("started");
        expect(after(room, r => r.users(user("Me"), away(2), user("Cleo")))).toMatchObject([
            { kind: "lostConnection" }
        ]);
        expect(after(room, r => r.users(user("Me"), away(0), user("Cleo", { queuedStories: 2 })))).toEqual([]);
        const kicked = (r: TestRoom) => r.users(user("Me", { queuedStories: 2 }), away(0));
        expect(after(room, kicked)).toEqual([]);
        expect(room.state.lines).toBe(0);
    });

    it("knows who began a story when others are gone", () => {
        const away = user("Cleo", { disconnected: true });
        const room = new TestRoom().users(user("Me"), user("Ben"), away).status("started");
        expect(after(room, r => r.users(user("Me", { queuedStories: 1 }), user("Ben"), away))).toMatchObject([
            { kind: "line", giver: { name: "Ben" }, receiver: { name: "Me" }, opening: true }
        ]);
        expect(room.state.lines).toBe(1);
    });

    it("tells when a story is here and when somebody wants to read", () => {
        const room = new TestRoom()
            .users(user("Me", { hasStory: true }), user("Ben"))
            .status("started")
            .story(null);
        expect(after(room, r => r.story(story("Ben", 1)))).toEqual([{ kind: "storyArrived" }]);
        expect(after(room, r => r.votes("me"))).toEqual([]);
        expect(after(room, r => r.votes("me", "ben"))).toMatchObject([
            { kind: "wantsToRead", player: { name: "Ben" } }
        ]);
    });

    it("only tells the new status when it changes", () => {
        const room = new TestRoom().users(user("Me")).status("waiting");
        expect(after(room, r => r.status("started"))).toEqual([{ kind: "status", status: "started" }]);
    });
});
