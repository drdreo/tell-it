import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { CampfireService } from "@tell-it/campfire";
import { Drafts, EMPTY_ROOM, GameSession, Player, RoomState } from "@tell-it/data-access";
import { GameStatus, StoryData } from "@tell-it/domain";
import { Subject } from "rxjs";
import { RoomView } from "./room-view.service";

const player = (id: string): Player => ({
    id,
    name: id,
    disconnected: false,
    afk: false,
    kickVotes: [],
    queuedStories: 0,
    look: 0,
    hasStory: true
});
const story = (...lines: string[]): StoryData => ({
    author: "Ben",
    text: lines.join(". "),
    lines,
    stats: { turns: lines.length, words: 2, avgReadingTime: 1 }
});

describe("RoomView", () => {
    let view: RoomView;
    let drafts: Drafts;
    const submit = jest.fn();
    const room = signal<RoomState>(EMPTY_ROOM);
    const happenings$ = new Subject<object>();
    const lineRefused$ = new Subject<void>();

    function follow(status: GameStatus, stories: StoryData[] | null = null): void {
        room.update(state => ({ ...state, status, stories }));
        happenings$.next({ kind: "status", status });
    }

    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        submit.mockReset();
        room.set({ ...EMPTY_ROOM, status: GameStatus.Waiting, players: [player("me"), player("Ben")] });
        const session: Partial<Record<keyof GameSession, unknown>> = {
            room,
            seat: signal({ room: "LAKE", clientId: "me" }),
            myId: signal("me"),
            phase: signal("seated"),
            isOnline: signal(true),
            deskKey: signal("LAKE|opening"),
            happenings$,
            synced$: new Subject<void>(),
            lineRefused$,
            submit
        };
        TestBed.configureTestingModule({
            providers: [
                RoomView,
                { provide: GameSession, useValue: session },
                { provide: CampfireService, useValue: { foldPage: () => Promise.resolve() } }
            ]
        });
        view = TestBed.inject(RoomView);
        drafts = TestBed.inject(Drafts);
        follow(GameStatus.Started);
    });

    it("shows the line that I did not pass on in time", () => {
        drafts.keep("LAKE|opening", "And then it");
        follow(GameStatus.Ended, [story("Once.")]);
        expect(view.lost()).toBe("And then it");
        expect(drafts.draft()).toBeNull();
    });

    it("does not call a line lost that is in the stories", () => {
        drafts.markSent("LAKE|opening", "Once.");
        follow(GameStatus.Ended, [story("Once.")]);
        expect(view.lost()).toBe("");
    });

    it("shows a line that was sent but never arrived", () => {
        drafts.markSent("LAKE|opening", "Twice.");
        follow(GameStatus.Ended, [story("Once.")]);
        expect(view.lost()).toBe("Twice.");
    });

    it("does not show a line from another room", () => {
        drafts.keep("LAKESIDE|opening", "Somewhere else");
        follow(GameStatus.Ended, [story("Once.")]);
        expect(view.lost()).toBe("");
    });

    it("goes to the fire with a line that is on its way", () => {
        submit.mockReturnValue(true);
        view.passOn("Once.", {} as DOMRect);
        expect(submit).toHaveBeenCalledWith("Once.");
        expect(view.refusal()).toBe("");
        expect(view.screen().name).not.toBe("write");
    });

    it("stays at the paper when the line cannot be sent", () => {
        submit.mockReturnValue(false);
        view.passOn("Once.", {} as DOMRect);
        expect(view.refusal()).toContain("try again");
        expect(view.screen().name).toBe("write");
    });

    it("comes back to the paper when the server refuses the line", () => {
        view.goToFire();
        lineRefused$.next();
        expect(view.refusal()).toContain("try again");
        expect(view.screen().name).toBe("write");
    });

    it("stays with the stories when the refused line crossed the last vote", () => {
        follow(GameStatus.Ended, [story("Once.")]);
        lineRefused$.next();
        expect(view.refusal()).toBe("");
        expect(view.screen().name).not.toBe("write");
    });
});
