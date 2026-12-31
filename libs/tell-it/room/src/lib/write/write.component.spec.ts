import { CUSTOM_ELEMENTS_SCHEMA, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { CampfireService } from "@tell-it/campfire";
import { Drafts, EMPTY_ROOM } from "@tell-it/data-access";
import { RoomView } from "../room-view.service";
import { WriteComponent } from "./write.component";

const KEY = "LAKE|Ben|1|Once.";

describe("WriteComponent", () => {
    let fixture: ComponentFixture<WriteComponent>;
    const canSend = signal(true);
    const passOn = jest.fn();
    const page = () => fixture.nativeElement as HTMLElement;
    const box = () => page().querySelector("textarea") as HTMLTextAreaElement;
    const button = (words: string) =>
        [...page().querySelectorAll("button")].find(({ textContent }) => textContent?.includes(words));

    async function open(): Promise<void> {
        fixture = TestBed.createComponent(WriteComponent);
        await fixture.whenStable();
    }

    async function write(text: string): Promise<void> {
        box().value = text;
        box().dispatchEvent(new Event("input"));
        await fixture.whenStable();
    }

    async function tap(words: string): Promise<void> {
        button(words)?.click();
        await fixture.whenStable();
    }

    beforeEach(() => {
        localStorage.clear();
        passOn.mockReset();
        canSend.set(true);
        const view: Partial<Record<keyof RoomView, unknown>> = {
            session: { deskKey: () => KEY, canSend, myId: () => "me", isOnline: canSend },
            room: signal(EMPTY_ROOM),
            players: signal([]),
            writers: signal([]),
            votesNeeded: signal(2),
            desk: signal("line"),
            next: signal({ name: "Ben" }),
            refusal: signal(""),
            screen: signal({ name: "write" }),
            markSeen: jest.fn(),
            passOn
        };
        TestBed.configureTestingModule({
            providers: [
                { provide: RoomView, useValue: view },
                { provide: CampfireService, useValue: { burn: jest.fn() } }
            ]
        });
        TestBed.overrideComponent(WriteComponent, { set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] } });
    });

    it("passes on what I wrote, without the spaces around it", async () => {
        await open();
        await write("  Then it rained. \n");
        await tap("Pass to Ben");
        expect(passOn).toHaveBeenCalledTimes(1);
        expect(passOn.mock.lastCall?.[0]).toBe("Then it rained.");
    });

    it.each([
        ["an empty line", "  \n", "Write something first."],
        ["a line that the server does not take", "a".repeat(3000), "too long"]
    ])("does not send %s", async (_, text, problem) => {
        await open();
        await write(text);
        await tap("Pass to Ben");
        expect(passOn).not.toHaveBeenCalled();
        expect(page().querySelector("[role=alert]")?.textContent).toContain(problem);
    });

    it("keeps the line while there is no connection", async () => {
        await open();
        await write("Then it rained.");
        canSend.set(false);
        await fixture.whenStable();
        await tap("Waiting for connection");
        expect(passOn).not.toHaveBeenCalled();
        expect(TestBed.inject(Drafts).draft()).toEqual({ key: KEY, text: "Then it rained." });
    });

    it("goes on with my unfinished line", async () => {
        TestBed.inject(Drafts).keep(KEY, "Then it");
        await open();
        expect(box().value).toBe("Then it");
        expect(button("Use it")).toBeUndefined();
    });

    it("offers what I wrote for another line", async () => {
        TestBed.inject(Drafts).keep("LAKE|Ben|3|Twice.", "But the goose");
        await open();
        expect(box().value).toBe("");
        await tap("Use it");
        expect(box().value).toBe("But the goose");
        expect(button("Use it")).toBeUndefined();
        expect(TestBed.inject(Drafts).draft()).toEqual({ key: KEY, text: "But the goose" });
    });
});
