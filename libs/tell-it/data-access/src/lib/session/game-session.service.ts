import { computed, inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import {
    JoinRoomSuccessData,
    RoomConfig,
    RoomListData,
    WebSocketAction,
    WebSocketMessage,
    WebSocketSuccessEvent
} from "@tell-it/domain";
import { newRoomName } from "@tell-it/utils";
import { Subject } from "rxjs";
import { deliveryOf, deskKey } from "../game/desk";
import { Happening, happeningsBetween } from "../game/happenings";
import { applyMessage, EMPTY_ROOM, estimateLines, RoomState } from "../game/room-state";
import { tabStore } from "./browser-store";
import { Connection } from "./connection.service";
import { Drafts } from "./drafts.service";
import { joinRefused, NOTICES } from "./notices";

export interface Seat {
    room: string;
    clientId: string;
    token?: string;
}

/** away: at no fire. joining and resuming: asked the server for a seat. seated: in the game */
export type SeatPhase = "away" | "joining" | "resuming" | "seated";

interface JoinWish {
    /** null: a new fire */
    room: string | null;
    name: string;
    look: number;
}

const SEAT = "tell-it-seat";
const MEMORY = "tell-it-round";
const ROOM_OPTIONS = {
    spectatorsAllowed: false,
    isPublic: true,
    minUsers: 2,
    maxUsers: 8,
    afkDelay: 30000
} satisfies RoomConfig;
/** Without a token the server needs a moment until it knows that the old connection is gone */
const RESUME_RETRIES = 3;
const RETRY_PAUSE = 1000;
/** The server takes a vote back when it comes twice, and that is not what a double tap means */
const DOUBLE_TAP = 450;

/** My seat and the state of the room. It lives as long as the app, because the first messages of a room come early */
@Injectable({ providedIn: "root" })
export class GameSession {
    private readonly router = inject(Router);
    private readonly connection = inject(Connection);
    private readonly drafts = inject(Drafts);

    readonly isOnline = this.connection.isOpen;
    /** null: the server did not send the list yet */
    readonly rooms = signal<RoomListData | null>(null);
    readonly room = signal<RoomState>(EMPTY_ROOM);
    readonly seat = signal(tabStore.read<Seat>(SEAT));
    readonly phase = signal<SeatPhase>("away");
    /** Why I am back on the home screen */
    readonly notice = signal("");

    readonly myId = computed(() => this.seat()?.clientId ?? "");
    readonly canSend = computed(() => this.isOnline() && this.phase() === "seated");
    readonly deskKey = computed(() => deskKey(this.seat()?.room ?? "", this.room(), this.myId()));

    /** Everything that happens while I watch, not what I missed */
    readonly happenings$ = new Subject<Happening>();
    /** The state is complete after sitting down or coming back */
    readonly synced$ = new Subject<void>();
    /** The server did not take my line */
    readonly lineRefused$ = new Subject<void>();
    /** Not enough people are here to start */
    readonly startRefused$ = new Subject<void>();

    /** Also the rooms that nobody sits in at the moment, they still have their seats */
    private takenNames: string[] = [];
    private lastVote = 0;
    private wish: JoinWish | null = null;
    /** Messages about a room that come before the server tells which seat is mine */
    private held: WebSocketSuccessEvent[] | null = null;
    private isFull = false;
    private wasSentHome = false;
    private retriesLeft = RESUME_RETRIES;

    constructor() {
        this.connection.opened$.subscribe(() => this.greet());
        this.connection.closed$.subscribe(() => this.holdSeat());
        this.connection.replaced$.subscribe(() => this.loseSeat(NOTICES.replaced));
        this.connection.messages$.subscribe(message => this.receive(message));
        this.connection.connect();
    }

    hasSeatAt(room: string): boolean {
        return this.seat()?.room === room;
    }

    /** room null: light a new fire. Waits for the connection if there is none */
    join(room: string | null, name: string, look: number): void {
        this.leaveQuietly();
        this.notice.set("");
        this.wish = { room, name, look };
        this.phase.set("joining");
        this.askForSeat();
    }

    /** Takes my seat again after a reload */
    resume(): void {
        if (this.phase() !== "away" || !this.seat()) {
            return;
        }
        const memory = tabStore.read<Pick<RoomState, "lines" | "place">>(MEMORY);
        this.room.set({ ...EMPTY_ROOM, ...memory });
        this.phase.set("resuming");
        this.drafts.doubt();
        this.askForSeat();
    }

    leave(): void {
        this.leaveQuietly();
        this.drafts.forget();
        this.notice.set("");
        this.router.navigateByUrl("/");
    }

    start(): boolean {
        return this.act({ type: "start" });
    }

    voteFinish(): boolean {
        return this.vote({ type: "vote_finish" });
    }

    voteRestart(): boolean {
        return this.vote({ type: "vote_restart" });
    }

    setPlace(place: string): boolean {
        return this.act({ type: "set_place", data: { place } });
    }

    /** The draft stays until the server has the line, so that it can neither get lost nor be told twice */
    submit(text: string): boolean {
        const key = this.deskKey();
        if (!key || !this.act({ type: "submit_text", data: { text } })) {
            return false;
        }
        this.drafts.markSent(key, text);
        return true;
    }

    private vote(action: WebSocketAction): boolean {
        const now = Date.now();
        if (now - this.lastVote < DOUBLE_TAP) {
            return false;
        }
        this.lastVote = now;
        return this.act(action);
    }

    private act(action: WebSocketAction): boolean {
        if (!this.canSend() || !this.connection.send(action)) {
            return false;
        }
        this.connection.check();
        return true;
    }

    private greet(): void {
        this.connection.send({ type: "get_room_list", data: { gameType: "tellit" } });
        this.askForSeat();
    }

    private askForSeat(): void {
        if (this.phase() === "joining") {
            this.askToJoin();
        } else if (this.phase() === "resuming") {
            this.askToResume();
        }
    }

    private askToJoin(): void {
        const wish = this.wish;
        const isAsked = this.held || this.seat();
        if (!wish || isAsked || (wish.room === null && !this.rooms())) {
            return;
        }
        const roomId = wish.room ?? newRoomName(this.takenNames, Math.random());
        const data = { gameType: "tellit", roomId, playerName: wish.name, useToken: true } as const;
        this.isFull = false;
        if (
            this.connection.send({
                type: "join_room",
                data: { ...data, options: { ...ROOM_OPTIONS, look: wish.look } }
            })
        ) {
            this.held = [];
        }
    }

    private askToResume(): void {
        const seat = this.seat();
        if (!seat || this.held) {
            return;
        }
        const { room: roomId, clientId, token } = seat;
        const claim = token ? { token, takeOver: true } : {};
        if (this.connection.send({ type: "reconnect", data: { roomId, clientId, ...claim } })) {
            this.held = [];
        }
    }

    private receive(message: WebSocketMessage): void {
        if (!message.success) {
            this.receiveError(message);
            return;
        }
        switch (message.type) {
            case "room_list_update":
                this.takenNames = message.data.map(({ roomId }) => roomId);
                this.rooms.set(message.data.filter(({ playerCount }) => playerCount > 0));
                if (this.phase() === "joining") {
                    this.askToJoin();
                }
                break;
            case "join_room_result":
                this.sitDown(message.data);
                break;
            case "reconnect_result":
                this.comeBack(message.data);
                break;
            case "leave_room_result":
                // What came before was about the old room
                this.held &&= [];
                break;
            case "room_closed":
                if (this.phase() === "seated" && this.hasSeatAt(message.data.roomId)) {
                    this.loseSeat(NOTICES.fireOut(message.data.roomId));
                }
                break;
            default:
                this.receiveFromRoom(message);
        }
    }

    private receiveError(message: WebSocketMessage & { success: false }): void {
        switch (message.type) {
            case "join_room_result":
                this.loseSeat(joinRefused(message.error));
                break;
            case "reconnect_result":
                this.refuseSeat();
                break;
            case "submit_text":
                this.drafts.takeBack();
                this.lineRefused$.next();
                break;
            case "start":
                this.startRefused$.next();
                break;
            case "error":
                // It comes before the join_room_result, which reports a success although there is no chair
                this.isFull ||= this.phase() === "joining" && /full/i.test(message.error);
                break;
        }
    }

    private receiveFromRoom(message: WebSocketSuccessEvent): void {
        if (this.held) {
            this.held.push(message);
        } else if (this.phase() === "seated" || this.phase() === "joining") {
            this.apply(message);
        }
    }

    private apply(message: WebSocketSuccessEvent): void {
        const before = this.room();
        const after = applyMessage(before, message, this.myId());
        this.noticeKick(message);
        this.room.set(after);
        this.remember();
        this.settleDraft();
        if (before.status !== null) {
            happeningsBetween(before, after, this.myId()).forEach(happening => this.happenings$.next(happening));
        } else if (after.status !== null) {
            this.finishSync();
        }
    }

    private sitDown({ roomId, clientId, token }: JoinRoomSuccessData): void {
        if (this.phase() !== "joining") {
            return;
        }
        if (this.isFull) {
            this.connection.send({ type: "leave_room" });
            this.loseSeat(NOTICES.full(roomId));
            return;
        }
        this.keepSeat({ room: roomId, clientId, token });
        this.room.set(EMPTY_ROOM);
        this.applyHeld();
        // The state is complete with the answer, also when somebody just started the round
        this.room.update(room => ({ ...room, status: null }));
        this.connection.send({ type: "request_update" });
    }

    private comeBack({ roomId, clientId, token }: JoinRoomSuccessData): void {
        if (this.phase() !== "resuming") {
            return;
        }
        this.keepSeat({ room: roomId, clientId, token: token || this.seat()?.token });
        // These are only told when there are some, and it may be another round by now
        this.room.update(room => ({ ...room, story: null, stories: null, finishVotes: [], restartVotes: [] }));
        this.applyHeld();
        this.finishSync();
    }

    /** All at once, nobody needs to hear about what happened in between */
    private applyHeld(): void {
        const held = this.held ?? [];
        this.held = null;
        this.room.update(room => held.reduce((state, message) => applyMessage(state, message, this.myId()), room));
    }

    private finishSync(): void {
        const newRoom = this.wish && this.seat()?.room;
        this.room.update(room => ({ ...room, lines: estimateLines(room) }));
        this.wish = null;
        this.retriesLeft = RESUME_RETRIES;
        this.wasSentHome = false;
        this.phase.set("seated");
        this.settleDraft();
        this.sendAgain();
        if (newRoom) {
            this.goTo(newRoom);
        }
        this.synced$.next();
    }

    private settleDraft(): void {
        // An ended round still needs it, to find out if the line made it into a story
        if (this.phase() !== "seated" || this.room().status === "ended") {
            return;
        }
        if (this.room().status === "waiting") {
            this.drafts.forgetUnsure();
        }
        const delivery = deliveryOf(this.drafts.draft(), this.deskKey());
        if (delivery === "arrived") {
            this.drafts.clear();
        } else if (delivery === "unsure") {
            this.drafts.setAside();
        }
    }

    /** The connection was lost with my line on its way, and the server still waits for it */
    private sendAgain(): void {
        const draft = this.drafts.draft();
        if (draft && deliveryOf(draft, this.deskKey()) === "waiting") {
            this.connection.send({ type: "submit_text", data: { text: draft.text } });
            this.drafts.markSent(draft.key, draft.text);
        }
    }

    private holdSeat(): void {
        this.held = null;
        if (this.seat() && this.phase() !== "away") {
            this.drafts.doubt();
            this.phase.set("resuming");
        }
    }

    private refuseSeat(): void {
        this.held = null;
        const room = this.seat()?.room;
        if (this.phase() !== "resuming" || !room) {
            return;
        }
        if (!this.seat()?.token && this.retriesLeft-- > 0) {
            setTimeout(() => this.askForSeat(), RETRY_PAUSE);
            return;
        }
        if (this.wasSentHome) {
            this.loseSeat(NOTICES.sentHome(room));
        } else if (this.rooms()?.some(({ roomId }) => roomId === room)) {
            this.loseSeat(NOTICES.seatGone(room), room);
        } else {
            this.loseSeat(NOTICES.fireOut(room));
        }
    }

    /** room: where I can sit down again */
    private loseSeat(notice: string, room?: string): void {
        const wished = this.wish?.room;
        // Another round must not get this line by itself
        this.drafts.takeBack();
        this.forgetSeat();
        this.notice.set(notice);
        this.goTo(room ?? wished ?? "");
    }

    private leaveQuietly(): void {
        if (this.phase() !== "away") {
            this.connection.send({ type: "leave_room" });
        }
        this.forgetSeat();
    }

    private forgetSeat(): void {
        this.wish = null;
        this.held = null;
        this.wasSentHome = false;
        this.retriesLeft = RESUME_RETRIES;
        this.phase.set("away");
        this.keepSeat(null);
        this.room.set(EMPTY_ROOM);
        tabStore.write(MEMORY, null);
    }

    private keepSeat(seat: Seat | null): void {
        this.seat.set(seat);
        tabStore.write(SEAT, seat);
    }

    private remember(): void {
        const { lines, place } = this.room();
        tabStore.write(MEMORY, { lines, place });
    }

    /** The server only tells the name. If it was somebody else with my name, I am still in the next list */
    private noticeKick(message: WebSocketSuccessEvent): void {
        if (message.type === "user_kicked") {
            const me = this.room().players.find(({ id }) => id === this.myId());
            this.wasSentHome = message.data.kickedUser === me?.name;
        } else if (message.type === "users_update") {
            this.wasSentHome &&= !message.data.users.some(({ id }) => id === this.myId());
        }
    }

    /** The same address shows the room or the home screen, depending on my seat */
    private goTo(room: string): void {
        const url = room ? `/room/${encodeURIComponent(room)}` : "/";
        this.router.navigateByUrl(url, { onSameUrlNavigation: "reload" });
    }
}
