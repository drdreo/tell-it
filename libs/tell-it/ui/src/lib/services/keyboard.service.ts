import { inject, Injectable, signal } from "@angular/core";
import { DOCUMENT } from "@angular/common";

/** Below this height there is only room for the paper */
const TIGHT_HEIGHT = 500;

/** The keyboard of the phone takes half of the screen. Browsers only tell how much is left */
@Injectable({ providedIn: "root" })
export class Keyboard {
    private readonly document = inject(DOCUMENT);
    private readonly tight = signal(false);
    private readonly size = signal(0);

    readonly isTight = this.tight.asReadonly();
    /** Height of what one can see */
    readonly height = this.size.asReadonly();

    constructor() {
        const viewport = window.visualViewport ?? window;
        viewport.addEventListener("resize", () => this.measure());
        this.measure();
    }

    /** How far the visible part is moved down inside the page */
    get offset(): number {
        return window.visualViewport?.offsetTop ?? 0;
    }

    private measure(): void {
        const height = window.visualViewport?.height ?? window.innerHeight;
        this.size.set(height);
        this.tight.set(height < TIGHT_HEIGHT);
        this.document.body.classList.toggle("tight", height < TIGHT_HEIGHT);
    }
}
