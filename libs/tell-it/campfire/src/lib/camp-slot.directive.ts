import { Directive, ElementRef, OnDestroy, effect, inject, input } from "@angular/core";
import { CampfireService } from "./campfire.service";
import { CampFit } from "./stage.types";

/** The free place on a screen that the camp fills: `<div class="campslot" tellItCampSlot="all"></div>` */
@Directive({ selector: "[tellItCampSlot]" })
export class CampSlotDirective implements OnDestroy {
    readonly fit = input.required<CampFit>({ alias: "tellItCampSlot" });
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly stage = inject(CampfireService);

    constructor() {
        effect(() => this.stage.setSlot(this.element, this.fit()));
    }

    ngOnDestroy(): void {
        this.stage.setSlot(null, this.fit());
    }
}
