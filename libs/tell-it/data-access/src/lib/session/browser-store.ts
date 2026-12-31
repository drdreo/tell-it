/** Storage that never throws. In private windows everything works, but is forgotten with the page */
export class BrowserStore {
    constructor(private readonly storage: () => Storage) {}

    read<Value>(key: string): Value | null {
        try {
            const text = this.storage().getItem(key);
            return text === null ? null : (JSON.parse(text) as Value);
        } catch {
            return null;
        }
    }

    write(key: string, value: unknown): void {
        try {
            if (value === null || value === undefined) {
                this.storage().removeItem(key);
            } else {
                this.storage().setItem(key, JSON.stringify(value));
            }
        } catch {
            // Full or forbidden, see above
        }
    }
}

/** Stays on this phone */
export const deviceStore = new BrowserStore(() => localStorage);
/** Only for this tab, survives a reload */
export const tabStore = new BrowserStore(() => sessionStorage);
