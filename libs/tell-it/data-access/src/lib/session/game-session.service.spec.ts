import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { API_URL_TOKEN } from "@tell-it/domain";
import { story, user } from "../testing";
import { Drafts } from "./drafts.service";
import { FakeSocket } from "./fake-socket";
import { GameSession } from "./game-session.service";

const ok = (type: string, data?: unknown) => ({ type, success: true, data });
const users = (...list: ReturnType<typeof user>[]) => ok("users_update", { users: list });
const status = (value: string) => ok("game_status", { status: value });
const failed = (type: string, error: string) => ({ type, success: false, error });
const ben = user("Ben", { hasStory: true });

describe("GameSession", () => {
    let session: GameSession;
    let drafts: Drafts;
    let navigateByUrl: jest.Mock;
    const lastUrl = () => navigateByUrl.mock.lastCall?.[0];

    /** A new page with the same storage */
    function openPage(): void {
        TestBed.resetTestingModule();
        FakeSocket.install();
        navigateByUrl = jest.fn();
        TestBed.configureTestingModule({
            providers: [
                { provide: API_URL_TOKEN, useValue: "http://x" },
                { provide: Router, useValue: { navigateByUrl } }
            ]
        });
        session = TestBed.inject(GameSession);
        drafts = TestBed.inject(Drafts);
        FakeSocket.last.open();
        FakeSocket.last.say(ok("room_list_update", []));
    }

    function sitDown(...more: object[]): void {
        session.join("LAKE", "Me", 2);
        FakeSocket.last.say(users(user("Me", { id: "me1" }), ben), ok("place_update", { place: "ocean" }));
        FakeSocket.last.say(ok("join_room_result", { roomId: "LAKE", clientId: "me1", token: "secret" }));
        FakeSocket.last.say(users(user("Me", { id: "me1" }), ben), ...more);
    }

    function cutConnection(): void {
        FakeSocket.last.end();
        jest.advanceTimersByTime(500);
        FakeSocket.last.open();
    }

    beforeEach(() => {
        jest.useFakeTimers();
        localStorage.clear();
        sessionStorage.clear();
        openPage();
    });

    afterEach(() => jest.useRealTimers());

    it("asks for a seat with the look and keeps the options", () => {
        session.join("LAKE", "Me", 2);
        const [join] = FakeSocket.last.sentOf("join_room");
        expect(join).toMatchObject({ data: { roomId: "LAKE", playerName: "Me", useToken: true } });
        expect(join).toMatchObject({ data: { options: { minUsers: 2, maxUsers: 8, look: 2 } } });
    });

    it("keeps the messages that come before my seat, and shows the room when all is known", () => {
        sitDown();
        expect(lastUrl()).toBeUndefined();
        FakeSocket.last.say(status("waiting"));
        expect(lastUrl()).toBe("/room/LAKE");
        expect(session.room()).toMatchObject({ status: "waiting", place: "ocean" });
        expect(session.canSend()).toBe(true);
    });

    it("lights a new fire only when it knows the names in use", () => {
        openPage();
        FakeSocket.install();
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            providers: [
                { provide: API_URL_TOKEN, useValue: "http://x" },
                { provide: Router, useValue: { navigateByUrl } }
            ]
        });
        session = TestBed.inject(GameSession);
        session.join(null, "Me", 0);
        FakeSocket.last.open();
        expect(FakeSocket.last.sentOf("join_room")).toHaveLength(0);
        FakeSocket.last.say(ok("room_list_update", [{ roomId: "FOXHILL", playerCount: 1, started: false }]));
        expect(FakeSocket.last.sentOf("join_room")).toHaveLength(1);
    });

    it("asks only once, also when the room list changes before the state is complete", () => {
        sitDown();
        FakeSocket.last.say(ok("room_list_update", [{ roomId: "LAKE", playerCount: 2, started: false }]));
        FakeSocket.last.say(status("waiting"));
        expect(FakeSocket.last.sentOf("join_room")).toHaveLength(1);
        expect(session.canSend()).toBe(true);
    });

    it("tells kindly that a room is full and does not stay in it", () => {
        session.join("LAKE", "Me", 2);
        FakeSocket.last.say(failed("error", "Game is full"));
        FakeSocket.last.say(ok("join_room_result", { roomId: "LAKE", clientId: "me1" }));
        expect(session.notice()).toContain("All seats at LAKE are taken");
        expect(session.seat()).toBeNull();
        expect(FakeSocket.last.sentOf("leave_room")).toHaveLength(1);
        expect(lastUrl()).toBe("/room/LAKE");
    });

    it("takes the seat back after a lost connection, although the id changes", () => {
        sitDown(status("waiting"));
        cutConnection();
        expect(session.canSend()).toBe(false);
        expect(FakeSocket.last.sentOf("reconnect")).toEqual([
            { type: "reconnect", data: { roomId: "LAKE", clientId: "me1", token: "secret", takeOver: true } }
        ]);
        FakeSocket.last.say(users(user("Me", { id: "me2" }), ben), status("waiting"));
        expect(session.room().players[0].id).toBe("me1");
        FakeSocket.last.say(ok("reconnect_result", { roomId: "LAKE", clientId: "me2", token: "secret" }));
        expect(session.myId()).toBe("me2");
        expect(session.room().players[0].id).toBe("me2");
        expect(session.canSend()).toBe(true);
    });

    it("waits with the seat of the last visit until somebody wants it", () => {
        sitDown(status("waiting"));
        openPage();
        expect(session.hasSeatAt("LAKE")).toBe(true);
        expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(0);
        session.resume();
        expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(1);
        expect(session.room().place).toBe("ocean");
    });

    describe("a line on its way", () => {
        const back = (...more: object[]) => [...more, ok("reconnect_result", { roomId: "LAKE", clientId: "me1" })];
        const me = (hasStory: boolean) => user("Me", { id: "me1", hasStory });

        beforeEach(() => {
            sitDown(status("waiting"), status("started"));
            expect(session.submit("Once.")).toBe(true);
        });

        it("is kept until the server has it", () => {
            FakeSocket.last.say(users(me(false), user("Ben", { queuedStories: 2 })));
            expect(drafts.draft()).toMatchObject({ text: "Once.", sent: true });
            FakeSocket.last.say(ok("story_update"));
            expect(drafts.draft()).toBeNull();
        });

        it("is sent again when it got lost with the connection", () => {
            cutConnection();
            FakeSocket.last.say(...back(users(me(false), ben), status("started")));
            expect(FakeSocket.last.sentOf("submit_text")).toHaveLength(1);
        });

        it("is not sent twice when only the answer got lost", () => {
            cutConnection();
            FakeSocket.last.say(...back(users(me(true), ben), status("started"), ok("story_update")));
            expect(FakeSocket.last.sentOf("submit_text")).toHaveLength(0);
            expect(drafts.draft()).toBeNull();
        });

        it("comes back when the server refuses it", () => {
            const refused = jest.fn();
            session.lineRefused$.subscribe(refused);
            FakeSocket.last.say(failed("submit_text", "can't wait - no story to continue"));
            expect(refused).toHaveBeenCalled();
            expect(drafts.draft()).toEqual({ key: "LAKE|opening", text: "Once." });
        });

        it("is remembered when my stories moved on while I was away", () => {
            FakeSocket.last.say(ok("story_update", story("Ben", 1)));
            expect(session.submit("Then it rained.")).toBe(true);
            cutConnection();
            FakeSocket.last.say(...back(users(me(true), ben), status("started"), ok("story_update")));
            expect(drafts.draft()).toBeNull();
            expect(drafts.takeAll().map(({ text }) => text)).toEqual(["Then it rained."]);
            expect(drafts.takeAll()).toEqual([]);
        });

        it("does not go into another round when the fire went out", () => {
            cutConnection();
            FakeSocket.last.say(failed("reconnect_result", "user not found"));
            sitDown(status("started"));
            expect(FakeSocket.last.sentOf("submit_text")).toHaveLength(0);
            expect(drafts.draft()).toEqual({ key: "LAKE|opening", text: "Once." });
        });

        it("cannot be sent without a connection", () => {
            FakeSocket.last.end();
            expect(session.submit("Twice.")).toBe(false);
        });
    });

    describe("a lost seat", () => {
        const refuse = () => {
            cutConnection();
            FakeSocket.last.say(failed("reconnect_result", "user not found"));
        };

        beforeEach(() => sitDown(status("waiting")));

        it("is explained when the fire is out", () => {
            refuse();
            expect(session.notice()).toContain("went out");
            expect(lastUrl()).toBe("/");
            expect(session.seat()).toBeNull();
        });

        it("leads back to the room when it is still there", () => {
            FakeSocket.last.say(ok("room_list_update", [{ roomId: "LAKE", playerCount: 2, started: true }]));
            refuse();
            expect(session.notice()).toContain("sit down again");
            expect(lastUrl()).toBe("/room/LAKE");
        });

        it("is explained when the others voted me out", () => {
            FakeSocket.last.say(ok("user_kicked", { kickedUser: "Me" }));
            refuse();
            expect(session.notice()).toContain("voted you out");
        });

        it("is explained when the list without me comes before the end of the connection", () => {
            FakeSocket.last.say(ok("user_kicked", { kickedUser: "Me" }), users(ben));
            refuse();
            expect(session.notice()).toContain("voted you out");
        });

        it("is not taken for a kick when somebody with my name had to go", () => {
            FakeSocket.last.say(ok("user_kicked", { kickedUser: "Me" }), users(user("Me", { id: "me1" }), ben));
            refuse();
            expect(session.notice()).not.toContain("voted you out");
        });

        it("goes to the other window", () => {
            FakeSocket.last.end(4001);
            expect(session.notice()).toContain("another window");
            jest.advanceTimersByTime(500);
            FakeSocket.last.open();
            expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(0);
        });

        it("is explained when the server closes the room", () => {
            FakeSocket.last.say(ok("room_closed", { roomId: "OTHER" }));
            expect(session.phase()).toBe("seated");
            FakeSocket.last.say(ok("room_closed", { roomId: "LAKE" }));
            expect(session.notice()).toContain("went out");
        });
    });

    describe("a seat without a token", () => {
        const refuse = () => FakeSocket.last.say(failed("reconnect_result", "user not found"));

        /** Older servers give none, and need a moment to notice that the old connection is gone */
        beforeEach(() => {
            session.join("LAKE", "Me", 2);
            FakeSocket.last.say(ok("join_room_result", { roomId: "LAKE", clientId: "me1" }));
            FakeSocket.last.say(users(user("Me", { id: "me1" }), ben), status("waiting"));
            cutConnection();
            for (const asked of [1, 2, 3]) {
                expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(asked);
                refuse();
                jest.advanceTimersByTime(999);
                expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(asked);
                jest.advanceTimersByTime(1);
            }
            expect(session.phase()).toBe("resuming");
            expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(4);
        });

        it("is kept when the server knows it again at the last try", () => {
            FakeSocket.last.say(users(user("Me", { id: "me2" }), ben), status("waiting"));
            FakeSocket.last.say(ok("reconnect_result", { roomId: "LAKE", clientId: "me2" }));
            expect(session.myId()).toBe("me2");
            expect(session.canSend()).toBe(true);
        });

        it("is lost after that", () => {
            refuse();
            jest.advanceTimersByTime(5000);
            expect(FakeSocket.last.sentOf("reconnect")).toHaveLength(4);
            expect(session.notice()).toContain("went out");
            expect(session.seat()).toBeNull();
        });
    });

    it("starts with my own story when the others began another round while I was away", () => {
        const me = (hasStory: boolean) => users(user("Me", { id: "me1", hasStory }), ben);
        sitDown(status("started"), me(true), ok("story_update", story("Ben", 1)));
        expect(session.deskKey()).toContain("Ben");
        cutConnection();
        FakeSocket.last.say(me(false), status("started"));
        FakeSocket.last.say(ok("reconnect_result", { roomId: "LAKE", clientId: "me1" }));
        expect(session.room().story).toBeNull();
        expect(session.deskKey()).toBe("LAKE|opening");
    });

    it("sits down also when somebody starts at the same moment", () => {
        session.join("LAKE", "Me", 2);
        FakeSocket.last.say(users(user("Me", { id: "me1" }), ben), status("started"));
        FakeSocket.last.say(ok("join_room_result", { roomId: "LAKE", clientId: "me1", token: "secret" }));
        expect(session.canSend()).toBe(false);
        FakeSocket.last.say(users(user("Me", { id: "me1" }), ben), status("started"));
        expect(session.canSend()).toBe(true);
    });

    it("does not light a new fire where only sleepers sit", () => {
        const all = ["MOONLAKE", "FOXHILL", "OWLWOOD", "STARHILL", "PINEROCK", "MOSSCAVE", "NIGHTOWL"];
        FakeSocket.last.say(
            ok(
                "room_list_update",
                all.map(roomId => ({ roomId, playerCount: 0, started: false }))
            )
        );
        session.join(null, "Me", 0);
        expect(FakeSocket.last.sentOf("join_room")).toMatchObject([{ data: { roomId: "FIREFLY" } }]);
        expect(session.rooms()).toEqual([]);
    });

    it("takes a double tap for one vote", () => {
        sitDown(status("ended"));
        session.voteRestart();
        jest.advanceTimersByTime(200);
        session.voteRestart();
        expect(FakeSocket.last.sentOf("vote_restart")).toHaveLength(1);
        jest.advanceTimersByTime(500);
        session.voteRestart();
        expect(FakeSocket.last.sentOf("vote_restart")).toHaveLength(2);
    });

    it("leaves and forgets the seat and the draft", () => {
        sitDown(status("waiting"), status("started"), users(user("Me", { id: "me1", hasStory: true }), ben));
        FakeSocket.last.say(ok("story_update", story("Ben", 1)));
        drafts.keep(session.deskKey(), "Half a li");
        session.leave();
        expect(FakeSocket.last.sentOf("leave_room")).toHaveLength(1);
        expect(drafts.draft()).toBeNull();
        expect(sessionStorage).toHaveLength(0);
        expect(lastUrl()).toBe("/");
    });
});
