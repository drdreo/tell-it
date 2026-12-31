import { TestBed } from "@angular/core/testing";
import { TapGuard } from "./tap-guard.service";

describe("TapGuard", () => {
    const pressed = jest.fn();
    let guard: TapGuard;
    let now = Date.now();
    const tap = (id: string, detail = 1) =>
        document.getElementById(id)?.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));

    beforeEach(() => {
        jest.useFakeTimers();
        // Guards of earlier tests still listen
        jest.setSystemTime((now += 60_000));
        pressed.mockClear();
        document.body.innerHTML = `
            <div id="app"><button id="leave"></button><div class="bar"><button id="go"></button></div></div>`;
        document
            .querySelectorAll("button")
            .forEach(button => button.addEventListener("click", () => pressed(button.id)));
        guard = TestBed.inject(TapGuard);
    });

    afterEach(() => jest.useRealTimers());

    it("ignores the second tap on a new screen, but not the keyboard", () => {
        expect(guard.screenAppeared()).toBe(true);
        expect(guard.screenAppeared()).toBe(false);
        tap("leave");
        expect(pressed).not.toHaveBeenCalled();
        tap("leave", 0);
        expect(pressed).toHaveBeenCalledTimes(1);
        jest.advanceTimersByTime(400);
        tap("leave");
        expect(pressed).toHaveBeenCalledTimes(2);
    });

    it("only guards the bar when just its button is new", () => {
        guard.barAppeared();
        tap("go");
        expect(pressed).not.toHaveBeenCalled();
        tap("leave");
        expect(pressed).toHaveBeenCalledWith("leave");
        jest.advanceTimersByTime(500);
        tap("go");
        expect(pressed).toHaveBeenCalledWith("go");
    });

    it("does not close a new dialog with the second tap", () => {
        document.getElementById("app")?.insertAdjacentHTML("beforeend", `<dialog id="invite"></dialog>`);
        document.getElementById("invite")?.addEventListener("click", () => pressed("invite"));
        guard.dialogAppeared();
        tap("invite");
        expect(pressed).not.toHaveBeenCalled();
        jest.advanceTimersByTime(400);
        tap("invite");
        expect(pressed).toHaveBeenCalledWith("invite");
    });
});
