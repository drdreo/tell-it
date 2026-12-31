import { TestBed } from "@angular/core/testing";
import { API_URL_TOKEN } from "@tell-it/domain";
import { Connection, pauseBefore } from "./connection.service";
import { FakeSocket } from "./fake-socket";

describe("Connection", () => {
    let connection: Connection;

    beforeEach(() => {
        jest.useFakeTimers();
        FakeSocket.install();
        TestBed.configureTestingModule({ providers: [{ provide: API_URL_TOKEN, useValue: "https://x.io" }] });
        connection = TestBed.inject(Connection);
        connection.connect();
    });

    afterEach(() => jest.useRealTimers());

    it("grows the pauses up to ten seconds", () => {
        expect([1, 2, 3, 4, 5, 6, 20].map(pauseBefore)).toEqual([500, 1000, 2000, 4000, 8000, 10000, 10000]);
    });

    it("keeps trying", () => {
        for (let attempt = 1; attempt <= 12; attempt++) {
            FakeSocket.last.end();
            jest.advanceTimersByTime(pauseBefore(attempt) - 1);
            expect(FakeSocket.all).toHaveLength(attempt);
            jest.advanceTimersByTime(1);
            expect(FakeSocket.all).toHaveLength(attempt + 1);
        }
        FakeSocket.last.open();
        expect(connection.isOpen()).toBe(true);
    });

    it("tries at once when the phone is online again", () => {
        FakeSocket.last.end();
        window.dispatchEvent(new Event("online"));
        expect(FakeSocket.all).toHaveLength(2);
    });

    it("gives up a connection that never opens", () => {
        jest.advanceTimersByTime(10_500);
        expect(FakeSocket.all).toHaveLength(2);
    });

    it("finds out that the connection died in the background", () => {
        FakeSocket.last.open();
        FakeSocket.last.say({ type: "pong", success: true });
        window.dispatchEvent(new Event("online"));
        jest.advanceTimersByTime(4000);
        expect(connection.isOpen()).toBe(false);
    });

    it("trusts servers that do not answer pings", () => {
        FakeSocket.last.open();
        window.dispatchEvent(new Event("online"));
        jest.advanceTimersByTime(60_000);
        expect(connection.isOpen()).toBe(true);
    });

    it("sends nothing without a connection", () => {
        expect(connection.send({ type: "start" })).toBe(false);
        FakeSocket.last.open();
        expect(connection.send({ type: "start" })).toBe(true);
        expect(FakeSocket.last.sent.at(-1)).toEqual({ type: "start" });
    });
});
