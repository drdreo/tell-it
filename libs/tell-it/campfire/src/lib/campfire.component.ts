import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from "@angular/core";
import { CampfireService } from "./campfire.service";

/** The landscape behind all screens. There is exactly one, in the app component */
@Component({
    selector: "tell-it-campfire",
    template: "",
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CampfireComponent {
    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef);
        const stage = inject(CampfireService);
        afterNextRender(() => stage.mount(host.nativeElement));
        inject(DestroyRef).onDestroy(() => stage.destroy());
    }
}
