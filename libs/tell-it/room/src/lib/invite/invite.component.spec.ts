import { signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Player } from "@tell-it/data-access";
import { RoomView } from "../room-view.service";
import { InviteComponent } from "./invite.component";
import { qrCodeOf } from "./qr-code";

const LINK = `${location.origin}/room/LAKE`;

describe("InviteComponent", () => {
    let fixture: ComponentFixture<InviteComponent>;
    const share = jest.fn();
    const writeText = jest.fn();
    const execCommand = jest.fn();
    const closed = jest.fn();
    const players = signal<Partial<Player>[]>([]);
    const page = () => fixture.nativeElement as HTMLElement;
    const dialog = () => page().querySelector("dialog") as HTMLDialogElement;
    const button = (words: string) =>
        [...page().querySelectorAll("button")].find(
            button => button.textContent?.includes(words) || button.getAttribute("aria-label") === words
        );

    async function open(): Promise<void> {
        fixture = TestBed.createComponent(InviteComponent);
        fixture.componentInstance.closed.subscribe(closed);
        await fixture.whenStable();
    }

    async function tap(words: string): Promise<void> {
        button(words)?.click();
        await new Promise(resolve => setTimeout(resolve));
        await fixture.whenStable();
    }

    async function tapAt(target: Element, pressedAt = target): Promise<void> {
        pressedAt.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await fixture.whenStable();
    }

    beforeEach(() => {
        for (const mock of [share, writeText, execCommand, closed]) {
            mock.mockReset();
        }
        players.set([{ id: "1", name: "Mia" }]);
        Object.assign(navigator, { share, clipboard: { writeText } });
        Object.assign(document, { execCommand });
        // jsdom has no dialogs yet
        Object.assign(HTMLDialogElement.prototype, {
            showModal(this: HTMLDialogElement) {
                this.open = true;
            },
            close(this: HTMLDialogElement) {
                if (this.open) {
                    this.open = false;
                    this.dispatchEvent(new Event("close"));
                }
            }
        });
        TestBed.configureTestingModule({
            providers: [{ provide: RoomView, useValue: { roomName: signal("LAKE"), players, lookOf: () => 0 } }]
        });
    });

    afterEach(() => history.replaceState(null, ""));

    it("shows the room, its link and its code", async () => {
        await open();
        expect(dialog().open).toBe(true);
        expect(dialog().querySelector("h2")?.textContent).toBe("Invite friends to LAKE");
        expect(document.activeElement).toBe(dialog().querySelector("h2"));
        expect(dialog().textContent).toContain(LINK);
        await new Promise(resolve => setTimeout(resolve));
        await fixture.whenStable();
        expect(dialog().querySelector("svg[role=img] path")?.getAttribute("d")).toBe(qrCodeOf(LINK).path);
    });

    it("tells when friends sit down", async () => {
        await open();
        expect(dialog().textContent).toContain("Scan it to sit down");
        players.update(friends => [...friends, { id: "2", name: "Ben" }, { id: "3", name: "Zoe", disconnected: true }]);
        await fixture.whenStable();
        expect(dialog().textContent).toContain("2 at the fire");
        expect([...dialog().querySelectorAll(".tok")].map(({ textContent }) => textContent)).toEqual(["M", "B"]);
    });

    it("copies the link and says so, also the second time", async () => {
        await open();
        await tap("Copy link");
        expect(writeText).toHaveBeenCalledWith(LINK);
        const word = button("Copied")?.querySelector("span");
        expect(word).toBeTruthy();
        await tap("Copied");
        expect(writeText).toHaveBeenCalledTimes(2);
        expect(button("Copied")?.querySelector("span")).not.toBe(word);
    });

    it("copies the older way when the browser refuses", async () => {
        writeText.mockRejectedValue(new DOMException("no", "NotAllowedError"));
        execCommand.mockReturnValue(true);
        await open();
        await tap("Copy link");
        expect(button("Copied")).toBeTruthy();
    });

    it("marks the link when nothing can copy", async () => {
        writeText.mockRejectedValue(new DOMException("no", "NotAllowedError"));
        execCommand.mockReturnValue(false);
        await open();
        await tap("Copy link");
        expect(button("Copied")).toBeUndefined();
        expect(dialog().textContent).toContain("Copying is blocked here.");
        expect(getSelection()?.toString()).toBe(LINK);
    });

    it("only offers sharing where the browser can", async () => {
        Reflect.deleteProperty(navigator, "share");
        await open();
        expect(button("Share")).toBeUndefined();
        expect(button("Copy link")).toBeTruthy();
    });

    it("stays open when they close the share sheet", async () => {
        share.mockRejectedValue(new DOMException("closed", "AbortError"));
        await open();
        await tap("Share");
        expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: LINK }));
        expect(dialog().open).toBe(true);
        expect(dialog().textContent).not.toContain("did not work");
    });

    it("tells when sharing does not work", async () => {
        share.mockRejectedValue(new DOMException("no", "NotAllowedError"));
        await open();
        await tap("Share");
        expect(dialog().textContent).toContain("Sharing did not work.");
    });

    it("closes with its button and takes its step out of the history", async () => {
        const back = jest.spyOn(history, "back").mockImplementation();
        await open();
        await tap("Close");
        expect(closed).toHaveBeenCalledTimes(1);
        expect(back).toHaveBeenCalledTimes(1);
        back.mockRestore();
    });

    it("closes with the back button, which already took the step", async () => {
        const back = jest.spyOn(history, "back").mockImplementation();
        await open();
        history.replaceState(null, "");
        window.dispatchEvent(new PopStateEvent("popstate"));
        expect(closed).toHaveBeenCalledTimes(1);
        expect(back).not.toHaveBeenCalled();
        back.mockRestore();
    });

    it("closes with a tap beside the card, but not when marking the link ends there", async () => {
        const back = jest.spyOn(history, "back").mockImplementation();
        await open();
        await new Promise(resolve => setTimeout(resolve, 400));
        const address = dialog().querySelector(".address") as Element;
        await tapAt(address);
        await tapAt(dialog(), address);
        expect(closed).not.toHaveBeenCalled();
        await tapAt(dialog());
        expect(closed).toHaveBeenCalledTimes(1);
        back.mockRestore();
    });
});
