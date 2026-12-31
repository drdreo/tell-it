import { afterNextRender, Directive, ElementRef, inject } from "@angular/core";
import { TapGuard } from "../services/tap-guard.service";

/** A screen starts at its top. Its heading gets the focus, so that screen readers start there as well */
@Directive({ selector: "[tellItScreen]" })
export class ScreenDirective {
    constructor() {
        const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const isFirst = inject(TapGuard).screenAppeared();
        afterNextRender(() => {
            window.scrollTo(0, 0);
            if (!isFirst) {
                element.querySelector("h1")?.focus({ preventScroll: true });
            }
        });
    }
}
