import { story, TestRoom, user } from "../testing";
import { estimateLines } from "./room-state";

const oldUser = (name: string, queuedStories = 0) =>
    user(name, { queuedStories, look: undefined, hasStory: undefined });

describe("room state", () => {
    it("counts every line that is passed on in the round", () => {
        const room = new TestRoom().users(user("Me"), user("Ben")).status("waiting").status("started");
        room.users(user("Me", { hasStory: true }), user("Ben", { queuedStories: 1 }));
        room.users(user("Me", { hasStory: true, queuedStories: 1 }), user("Ben", { queuedStories: 1, hasStory: true }));
        room.users(user("Me", { hasStory: true }), user("Ben", { queuedStories: 2, hasStory: true }));
        expect(room.state.lines).toBe(3);
    });

    it("does not take a player who comes back with a new id for a new line", () => {
        const room = new TestRoom().users(user("Me"), user("Ben", { queuedStories: 2 })).status("started");
        room.users(user("Me"), user("Ben", { id: "ben2", queuedStories: 2 }));
        expect(room.state.lines).toBe(0);
    });

    it("keeps stories with their author when the id changes", () => {
        const byBen = { ...story("Ben", 1), authorId: "ben" };
        const room = new TestRoom().users(user("Me"), user("Ben")).status("started").story(byBen).stories(byBen);
        room.users(user("Me"), user("Ben", { id: "ben2" }));
        expect(room.state.story?.authorId).toBe("ben2");
        expect(room.state.stories?.[0].authorId).toBe("ben2");
        room.users(user("Me"));
        expect(room.state.stories?.[0].authorId).toBe("ben2");
        room.stories(story("Ben", 1)).users(user("Me"), user("Newcomer"));
        expect(room.state.stories?.[0].authorId).toBeUndefined();
    });

    it("starts from zero in every round", () => {
        const room = new TestRoom()
            .users(user("Me"), user("Ben"))
            .status("started")
            .story(story("Ben", 1))
            .votes("ben");
        room.stories(story("Me", 4), story("Ben", 3)).status("ended");
        expect(room.state.lines).toBe(7);
        room.status("waiting");
        expect(room.state).toMatchObject({ lines: 0, story: null, finishVotes: [], stories: null });
    });

    it("keeps what came before the first status", () => {
        const room = new TestRoom().users(user("Me", { hasStory: true })).status("started");
        expect(room.state.players[0].hasStory).toBe(true);
    });

    it("finds out who has a story when an older server does not tell", () => {
        const room = new TestRoom()
            .users(oldUser("Me"), oldUser("Ben"), oldUser("Cleo"))
            .status("waiting")
            .status("started");
        room.users(oldUser("Me"), oldUser("Ben"), oldUser("Cleo", 1));
        expect(room.state.players.map(player => player.hasStory)).toEqual([false, true, false]);
        room.story(null);
        expect(room.state.players.map(player => player.hasStory)).toEqual([true, true, false]);
        room.users(oldUser("Me"), { ...oldUser("Ben"), id: "ben2" }, oldUser("Cleo", 1));
        expect(room.state.players[1].hasStory).toBe(true);
        expect(room.state.players[1].look).toBe(-1);
    });

    it("estimates the lines after a reload", () => {
        const owners = [user("Me", { hasStory: true }), user("Ben", { hasStory: true }), user("Cleo")];
        const room = new TestRoom().users(...owners).status("started");
        expect(estimateLines(room.state)).toBe(2);
        room.story(story("Ben", 3));
        expect(estimateLines(room.state)).toBe(6);
        expect(estimateLines({ ...room.state, lines: 9 })).toBe(9);
    });
});
