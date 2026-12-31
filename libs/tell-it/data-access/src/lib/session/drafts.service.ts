import { Injectable, signal } from "@angular/core";
import { Draft } from "../game/desk";
import { deviceStore } from "./browser-store";

const DRAFT = "tell-it-draft";

/** The unfinished line. It survives a reload, a lost connection and a closed browser */
@Injectable({ providedIn: "root" })
export class Drafts {
    private readonly stored = signal(deviceStore.read<Draft>(DRAFT));
    readonly draft = this.stored.asReadonly();

    keep(key: string, text: string): void {
        this.set(text.trim() ? { key, text } : null);
    }

    markSent(key: string, text: string): void {
        this.set({ key, text, sent: true });
    }

    takeBack(): void {
        const draft = this.stored();
        if (draft) {
            this.set({ key: draft.key, text: draft.text });
        }
    }

    clear(): void {
        this.set(null);
    }

    private set(draft: Draft | null): void {
        this.stored.set(draft);
        deviceStore.write(DRAFT, draft);
    }
}
