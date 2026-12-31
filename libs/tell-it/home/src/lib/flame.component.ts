import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
    selector: "tell-it-flame",
    template: `
        <svg viewBox="0 0 44 54" aria-hidden="true">
            <path
                d="M22 52 C8 52 4 40 8 30 C11 23 16 20 15 11 C22 16 24 21 23 26 C27 20 27 10 23 2 C35 10 42 26 39 38 C37 47 31 52 22 52Z"
                fill="#f46d2b" />
            <path
                d="M22 52 C14 52 12 44 15 38 C17 33 21 31 21 26 C28 32 32 38 30 45 C29 50 26 52 22 52Z"
                fill="#ffcb60" />
        </svg>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FlameComponent {}
