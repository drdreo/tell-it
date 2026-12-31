import { WebSocketAction } from "@tell-it/domain";

/** Stands in for the WebSocket of the browser in tests */
export class FakeSocket {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 3;
    static all: FakeSocket[] = [];

    static get last(): FakeSocket {
        return FakeSocket.all[FakeSocket.all.length - 1];
    }

    static install(): void {
        FakeSocket.all = [];
        Object.assign(globalThis, { WebSocket: FakeSocket });
    }

    readyState = FakeSocket.CONNECTING;
    readonly sent: WebSocketAction[] = [];
    onopen: (() => void) | null = null;
    onmessage: ((event: { data: string }) => void) | null = null;
    onclose: ((event: { code: number }) => void) | null = null;

    constructor(readonly url: string) {
        FakeSocket.all.push(this);
    }

    send(text: string): void {
        this.sent.push(JSON.parse(text));
    }

    close(): void {
        this.readyState = FakeSocket.CLOSED;
    }

    open(): void {
        this.readyState = FakeSocket.OPEN;
        this.onopen?.();
    }

    end(code = 1006): void {
        this.readyState = FakeSocket.CLOSED;
        this.onclose?.({ code });
    }

    say(...messages: object[]): void {
        this.onmessage?.({ data: JSON.stringify(messages) });
    }

    sentOf(type: WebSocketAction["type"]): WebSocketAction[] {
        return this.sent.filter(action => action.type === type);
    }
}
