import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import { figure } from "./figures/figure";
import { LOOKS } from "./looks";

/** One of the drawn people from the front, for picking a look. Fills the button around it with head and shoulders */
@Component({
    selector: "tell-it-figure",
    template: `<span aria-hidden="true" [innerHTML]="drawing()"></span>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FigureComponent {
    readonly look = input.required<number>();
    private readonly sanitizer = inject(DomSanitizer);
    /** The drawings are constants of this library, nothing in them comes from a player */
    protected readonly drawing = computed(() =>
        this.sanitizer.bypassSecurityTrustHtml(figure(this.look() % LOOKS.length))
    );
}
