import { Injectable, signal } from "@angular/core";
import { Draft } from "../game/desk";
import { deviceStore } from "./browser-store";

const DRAFT = "tell-it-draft";
const UNSURE = "tell-it-unsure";

/** The unfinished line. It survives a reload, a lost connection and a closed browser */
@Injectable({ providedIn: "root" })
export class Drafts {
    private readonly stored = signal(deviceStore.read<Draft>(DRAFT));
    readonly draft = this.stored.asReadonly();
    /** Lines that may not have arrived. The stories tell at the end */
    private unsure = deviceStore.read<Draft[]>(UNSURE) ?? [];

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

    /** The connection is gone, so a line on its way may be lost */
    doubt(): void {
        const draft = this.stored();
        if (draft?.sent) {
            this.set({ ...draft, unsure: true });
        }
    }

    /** Makes room for the next line, but remembers this one */
    setAside(): void {
        const draft = this.stored();
        if (draft) {
            this.setUnsure([...this.unsure, draft]);
        }
        this.clear();
    }

    clear(): void {
        this.set(null);
    }

    /** Everything that was written and may not be in the stories. Forgets it */
    takeAll(): Draft[] {
        const draft = this.stored();
        const all = draft ? [...this.unsure, draft] : this.unsure;
        this.forget();
        return all;
    }

    /** The next round has other stories */
    forgetUnsure(): void {
        if (this.unsure.length) {
            this.setUnsure([]);
        }
    }

    forget(): void {
        this.forgetUnsure();
        this.clear();
    }

    private setUnsure(drafts: Draft[]): void {
        this.unsure = drafts;
        deviceStore.write(UNSURE, drafts.length ? drafts : null);
    }

    private set(draft: Draft | null): void {
        this.stored.set(draft);
        deviceStore.write(DRAFT, draft);
    }
}
