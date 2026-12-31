import { computed, effect, inject, Injectable, OnDestroy, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CampfireService, LOOKS } from "@tell-it/campfire";
import {
    deskOf,
    Drafts,
    GameSession,
    Happening,
    hostOf,
    isWriting,
    looksOf,
    lostLine,
    nextReader,
    Player,
    present,
    Profile,
    tabStore
} from "@tell-it/data-access";
import { GameStatus, StoryData } from "@tell-it/domain";
import { Announcer } from "@tell-it/ui";
import { screenOf } from "./screen";

export type DockName = "" | "place" | "help" | "leave" | "ask";

/** What the server does not know: where in the game I am looking */
interface Position {
    room: string;
    status: GameStatus | null;
    /** While writing: at the paper or at the fire */
    isAtPaper: boolean;
    /** 0: the lanterns. Then one page for each story, then the question for another round */
    page: number;
    /** How many lines of the story are open */
    step: number;
    /** The line I already read, see deskKey */
    seen: string;
    /** The line that came too late for the stories */
    lost: string;
}

const START: Position = { room: "", status: null, isAtPaper: true, page: 0, step: 1, seen: "", lost: "" };
const POSITION = "tell-it-position";

/** Everything the screens of a room share */
@Injectable()
export class RoomView implements OnDestroy {
    private readonly drafts = inject(Drafts);
    private readonly profile = inject(Profile);
    private readonly announcer = inject(Announcer);
    private readonly stage = inject(CampfireService);
    readonly session = inject(GameSession);

    private readonly position = signal<Position>(tabStore.read<Position>(POSITION) ?? START);
    private readonly open = signal<DockName>("");
    private readonly folding = signal(false);

    readonly room = this.session.room;
    readonly roomName = computed(() => this.session.seat()?.room ?? "");
    readonly players = computed(() => this.room().players);
    readonly me = computed(() => this.players().find(player => player.id === this.session.myId()));
    readonly host = computed(() => hostOf(this.players()));
    readonly votesNeeded = computed(() => present(this.players()).length);
    readonly desk = computed(() => deskOf(this.session.deskKey(), this.room(), this.drafts.draft()));
    readonly next = computed(() => nextReader(this.players(), this.session.myId()));
    readonly writers = computed(() => this.players().filter(player => !this.isMe(player) && isWriting(player)));

    readonly page = computed(() => this.position().page);
    readonly step = computed(() => this.position().step);
    readonly lost = computed(() => this.position().lost);
    readonly hasSeenLine = computed(() => this.position().seen === this.session.deskKey());
    readonly dock = this.open.asReadonly();
    /** My page is being folded, the plane is not there yet */
    readonly isFolding = this.folding.asReadonly();
    readonly refusal = signal("");
    readonly stories = computed(() => this.room().stories ?? []);
    readonly screen = computed(
        () =>
            screenOf(this.room(), {
                isSeated: !!this.me(),
                page: this.page(),
                deskKey: this.position().isAtPaper && this.desk() !== "empty" ? this.session.deskKey() : ""
            }),
        { equal: (a, b) => a.key === b.key }
    );

    private readonly looks = computed(() => {
        const known = this.players().map(player => {
            const picked = this.isMe(player) && player.look < 0 ? this.profile.look() : null;
            return { ...player, look: picked ?? player.look };
        });
        return looksOf(known, LOOKS.length);
    });

    constructor() {
        this.session.happenings$.pipe(takeUntilDestroyed()).subscribe(happening => this.tell(happening));
        this.session.synced$.pipe(takeUntilDestroyed()).subscribe(() => this.follow(this.room().status));
        this.session.lineRefused$.pipe(takeUntilDestroyed()).subscribe(() => {
            // The line can cross the last vote, then the stories tell about it
            if (this.room().status === GameStatus.Started) {
                this.returnLine();
            }
        });
        if (this.session.phase() === "seated") {
            this.follow(this.room().status);
        } else {
            this.session.resume();
        }
        effect(() => tabStore.write(POSITION, this.position()));
        effect(() => {
            this.screen();
            this.open.set("");
        });
        this.tellAboutConnection();
    }

    ngOnDestroy(): void {
        tabStore.write(POSITION, null);
    }

    isMe(player: { id: string }): boolean {
        return player.id === this.session.myId();
    }

    lookOf(player: Player | undefined): number {
        return (player && this.looks().get(player.id)) ?? 0;
    }

    authorOf(story: StoryData): Player | undefined {
        return this.players().find(player => isAuthor(player, story));
    }

    isMine(story: StoryData): boolean {
        const me = this.me();
        return !!me && isAuthor(me, story);
    }

    goToPaper(): void {
        this.move({ isAtPaper: true });
    }

    goToFire(): void {
        this.move({ isAtPaper: false });
    }

    markSeen(): void {
        this.move({ seen: this.session.deskKey() });
    }

    turnTo(page: number, step = 1): void {
        this.move({ page, step });
    }

    openLines(step: number): void {
        this.move({ step });
    }

    /** A second tap on the same button closes the dock */
    toggleDock(name: DockName): void {
        this.open.update(open => (open === name ? "" : name));
    }

    closeDock(): void {
        this.open.set("");
    }

    /** from: where the page is on the screen, it is folded there */
    passOn(text: string, from: DOMRect): void {
        const next = this.next()?.name;
        if (!this.session.submit(text)) {
            this.returnLine();
            return;
        }
        this.refusal.set("");
        this.folding.set(true);
        this.goToFire();
        this.announcer.say(`Passed to ${next}.`);
        this.stage.foldPage(text, from).finally(() => this.folding.set(false));
    }

    private returnLine(): void {
        this.refusal.set("That did not work. Please try again.");
        this.goToPaper();
    }

    private move(change: Partial<Position>): void {
        this.position.update(position => ({ ...position, ...change }));
    }

    /** A new phase of the game begins at its first screen */
    private follow(status: GameStatus | null): void {
        const room = this.roomName();
        if (status === this.position().status && room === this.position().room) {
            return;
        }
        this.refusal.set("");
        this.position.set({ ...START, room, status, lost: status === GameStatus.Ended ? this.collectLostLine() : "" });
    }

    private collectLostLine(): string {
        return this.drafts
            .takeAll()
            .filter(({ key }) => key.startsWith(`${this.roomName()}|`))
            .map(draft => lostLine(draft, this.room()))
            .filter(line => line)
            .join(" … ");
    }

    private tell(happening: Happening): void {
        switch (happening.kind) {
            case "status":
                this.follow(happening.status);
                break;
            case "satDown":
                this.announcer.say(`${happening.player.name} sat down.`);
                break;
            case "lostConnection":
                this.announcer.say(`${happening.player.name} lost the connection.`);
                break;
            case "storyArrived":
                this.announcer.say("A story is here for you.");
                break;
            case "wantsToRead": {
                const votes = `${this.room().finishVotes.length} of ${this.votesNeeded()}`;
                this.announcer.say(`${happening.player.name} wants to read the stories. ${votes}.`);
                break;
            }
        }
    }

    private tellAboutConnection(): void {
        let wasOnline = this.session.isOnline();
        effect(() => {
            const isOnline = this.session.isOnline();
            if (isOnline !== wasOnline) {
                this.announcer.say(isOnline ? "You are connected again." : "Connection lost. Your line is safe.");
            }
            wasOnline = isOnline;
        });
    }
}

/** Older servers only tell the name */
function isAuthor(player: Player, story: StoryData): boolean {
    return story.authorId === undefined ? player.name === story.author : player.id === story.authorId;
}
