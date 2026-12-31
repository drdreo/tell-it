import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export interface WordRow {
    words: number;
    /** The same seed gives the same shapes */
    seed: number;
}

/** Lines one may not read yet are only shapes of words */
@Component({
    selector: "tell-it-word-bars",
    template: `
        @for (row of rows(); track $index) {
            <div>
                @for (width of widthsOf(row); track $index) {
                    <i [style.width.rem]="width"></i>
                }
            </div>
        }
    `,
    host: { class: "bars", "aria-hidden": "true" },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordBarsComponent {
    readonly rows = input.required<readonly WordRow[]>();

    protected widthsOf({ words, seed }: WordRow): number[] {
        let random = seed * 77 + 13;
        return Array.from({ length: words }, () => {
            random = (random * 1103 + 377) % 9973;
            return 1.5 + (random % 100) / 28;
        });
    }
}
