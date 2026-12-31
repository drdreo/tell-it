import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from "@angular/core";
import { GameSession } from "@tell-it/data-access";

/** Most interruptions are over before anybody could read about them */
const PATIENCE = 700;

@Component({
    selector: "tell-it-connection-note",
    template: `
        @if (isLate()) {
            <div class="note off">
                <span
                    ><b>{{ title() }}</b
                    >&ngsp;<span class="hint">{{ hint() }}</span></span
                >
            </div>
        }
    `,
    host: { "[hidden]": "!isLate()" },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectionNoteComponent {
    readonly title = input("Connection lost.");
    readonly hint = input("Back in a moment, your place is safe.");

    protected readonly isLate = signal(false);

    constructor() {
        const session = inject(GameSession);
        effect(onCleanup => {
            if (session.isOnline()) {
                this.isLate.set(false);
                return;
            }
            const timer = setTimeout(() => this.isLate.set(true), PATIENCE);
            onCleanup(() => clearTimeout(timer));
        });
    }
}
