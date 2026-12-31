import { inject, Injectable } from "@angular/core";
import { DOCUMENT } from "@angular/common";

const AFTER_NEW_SCREEN = 350;
const AFTER_NEW_BUTTON = 450;

/** A double tap must not press a button that was not there at the first tap */
@Injectable({ providedIn: "root" })
export class TapGuard {
    private screenUntil = 0;
    private barUntil = 0;
    private screens = 0;

    constructor() {
        inject(DOCUMENT).addEventListener("click", event => this.filter(event), { capture: true });
    }

    /** True for the first screen of the visit */
    screenAppeared(): boolean {
        this.screenUntil = Date.now() + AFTER_NEW_SCREEN;
        return ++this.screens === 1;
    }

    barAppeared(): void {
        this.barUntil = Date.now() + AFTER_NEW_BUTTON;
    }

    private filter(event: MouseEvent): void {
        const isFromKeyboard = event.detail === 0;
        const button = event.target instanceof Element ? event.target.closest("#app button") : null;
        if (!button || isFromKeyboard) {
            return;
        }
        const now = Date.now();
        if (now < this.screenUntil || (now < this.barUntil && button.closest(".bar"))) {
            event.stopPropagation();
            event.preventDefault();
        }
    }
}
