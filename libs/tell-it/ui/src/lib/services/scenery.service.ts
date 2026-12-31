import { inject, Injectable } from "@angular/core";
import { CampfireService, PLACE_KEYS, PlaceKey } from "@tell-it/campfire";

/** Remembers where we are, so that nobody travels to the same place twice */
@Injectable({ providedIn: "root" })
export class Scenery {
    private readonly stage = inject(CampfireService);
    private current: PlaceKey | null = null;

    visit(place: PlaceKey): void {
        if (place !== this.current) {
            this.current = place;
            this.stage.travel(place);
        }
    }

    /** Anywhere is fine */
    stay(): void {
        this.visit(this.current ?? PLACE_KEYS[0]);
    }
}
