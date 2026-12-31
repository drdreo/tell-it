import { DestroyRef, inject, Injectable, signal } from "@angular/core";
import { API_URL_TOKEN, WebSocketAction, WebSocketMessage } from "@tell-it/domain";
import { Subject } from "rxjs";

/** The seat continues in another window, so this one must not take it back by itself */
const REPLACED = 4001;
const LONGEST_PAUSE = 10_000;
/** A connection that takes longer to open is given up */
const OPEN_TIMEOUT = 10_000;
const ANSWER_TIMEOUT = 4_000;

export function pauseBefore(attempt: number): number {
    return Math.min(500 * 2 ** (attempt - 1), LONGEST_PAUSE);
}

/** One WebSocket to the game server that comes back for as long as the page is open */
@Injectable({ providedIn: "root" })
export class Connection {
    readonly isOpen = signal(false);
    readonly opened$ = new Subject<void>();
    readonly closed$ = new Subject<void>();
    readonly replaced$ = new Subject<void>();
    readonly messages$ = new Subject<WebSocketMessage>();

    private readonly url = inject(API_URL_TOKEN).replace(/^http/, "ws") + "/ws?game=tellit";
    private socket: WebSocket | null = null;
    private attempts = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private answerTimer: ReturnType<typeof setTimeout> | undefined;
    /** Older servers do not answer, then a missing answer means nothing */
    private answersPings = false;

    constructor() {
        const wake = () => document.visibilityState === "visible" && this.wake();
        document.addEventListener("visibilitychange", wake);
        window.addEventListener("online", wake);
        inject(DestroyRef).onDestroy(() => {
            document.removeEventListener("visibilitychange", wake);
            window.removeEventListener("online", wake);
            this.drop();
        });
    }

    connect(): void {
        this.drop();
        const socket = new WebSocket(this.url);
        this.socket = socket;
        socket.onopen = () => this.opened(socket);
        socket.onmessage = event => this.received(event.data);
        socket.onclose = event => this.closed(event.code);
        this.timer = setTimeout(() => this.closed(), OPEN_TIMEOUT);
    }

    /** False when there is no connection. Nothing is kept for later, the caller knows better what is still true then */
    send(action: WebSocketAction): boolean {
        if (!this.isOpen() || this.socket?.readyState !== WebSocket.OPEN) {
            return false;
        }
        this.socket.send(JSON.stringify(action));
        return true;
    }

    /** Tries again at once, or finds out if the connection survived. Phones close it silently in the background */
    wake(): void {
        if (this.isOpen()) {
            this.check();
        } else if (this.socket?.readyState !== WebSocket.CONNECTING) {
            this.attempts = 0;
            this.connect();
        }
    }

    check(): void {
        clearTimeout(this.answerTimer);
        if (this.send({ type: "ping" }) && this.answersPings) {
            this.answerTimer = setTimeout(() => this.closed(), ANSWER_TIMEOUT);
        }
    }

    private opened(socket: WebSocket): void {
        clearTimeout(this.timer);
        this.attempts = 0;
        this.isOpen.set(true);
        socket.send(JSON.stringify({ type: "ping" } satisfies WebSocketAction));
        this.opened$.next();
    }

    private received(data: string): void {
        clearTimeout(this.answerTimer);
        for (const message of parse(data)) {
            this.answersPings ||= message.type === "pong";
            this.messages$.next(message);
        }
    }

    private closed(code?: number): void {
        this.drop();
        if (code === REPLACED) {
            this.replaced$.next();
        }
        this.closed$.next();
        this.attempts++;
        this.timer = setTimeout(() => this.connect(), pauseBefore(this.attempts));
    }

    private drop(): void {
        clearTimeout(this.timer);
        clearTimeout(this.answerTimer);
        this.isOpen.set(false);
        const socket = this.socket;
        this.socket = null;
        if (socket) {
            socket.onopen = socket.onmessage = socket.onclose = null;
            socket.close();
        }
    }
}

/** The server puts several messages into one packet */
function parse(data: string): WebSocketMessage[] {
    try {
        const parsed: unknown = JSON.parse(data);
        return (Array.isArray(parsed) ? parsed : [parsed]) as WebSocketMessage[];
    } catch {
        return [];
    }
}
