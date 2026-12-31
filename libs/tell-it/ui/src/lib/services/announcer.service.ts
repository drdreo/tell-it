import { Injectable, signal } from "@angular/core";

/** Tells people who cannot see the screen what happened */
@Injectable({ providedIn: "root" })
export class Announcer {
    private readonly words = signal("");
    readonly text = this.words.asReadonly();

    say(text: string): void {
        // Emptied first, or the same sentence is not read a second time
        this.words.set("");
        setTimeout(() => this.words.set(text), 60);
    }
}
