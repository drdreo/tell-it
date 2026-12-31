import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { LOOKS } from "./looks";

/** One of the drawn people, for picking a look */
@Component({
    selector: "tell-it-figure",
    template: `<span aria-hidden="true">{{ word() }}</span>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FigureComponent {
    readonly look = input.required<number>();
    protected readonly word = computed(() => LOOKS[this.look() % LOOKS.length].word);
}
