import { ChangeDetectionStrategy, Component, ElementRef, inject, model } from "@angular/core";
import { FigureComponent, LOOKS } from "@tell-it/campfire";
import { LOOKS_TO_PICK } from "./home-picture";

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

@Component({
    selector: "tell-it-look-picker",
    template: `
        @for (option of options; track $index) {
            <button
                type="button"
                role="radio"
                [attr.aria-label]="option.word"
                [attr.aria-checked]="$index === look()"
                [tabIndex]="$index === look() ? 0 : -1"
                (click)="look.set($index)">
                <tell-it-figure [look]="$index" />
            </button>
        }
    `,
    host: {
        class: "picker",
        role: "radiogroup",
        "aria-label": "Pick your look",
        "(keydown)": "step($event)"
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FigureComponent]
})
export class LookPickerComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    readonly look = model.required<number>();
    protected readonly options = LOOKS.slice(0, LOOKS_TO_PICK);

    protected step(event: KeyboardEvent): void {
        const step = STEPS[event.key];
        if (!step) {
            return;
        }
        event.preventDefault();
        const next = (this.look() + step + this.options.length) % this.options.length;
        this.look.set(next);
        this.host.querySelectorAll("button")[next].focus();
    }
}
