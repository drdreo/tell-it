import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { PLACE_KEYS, PLACE_NAMES } from "@tell-it/campfire";
import { IconComponent } from "@tell-it/ui";
import { StageDirector } from "../camp/stage-director.service";
import { RoomView } from "../room-view.service";

@Component({
    selector: "tell-it-place-dock",
    template: `
        <h2 tabindex="-1">Where are we?</h2>
        <div class="places" role="group" aria-label="Places">
            @for (key of keys; track key) {
                <button
                    type="button"
                    class="btn"
                    [attr.aria-pressed]="key === place()"
                    (click)="view.session.setPlace(key)">
                    <span>{{ names[key] }}</span>
                </button>
            }
        </div>
        <div class="pair">
            <button type="button" class="btn" (click)="surprise()"><span>Surprise us</span></button>
            <button type="button" class="btn main" (click)="view.closeDock()">
                <span>Stay here</span>
                <tell-it-icon name="go" />
            </button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent]
})
export class PlaceDockComponent {
    protected readonly view = inject(RoomView);
    protected readonly place = inject(StageDirector).place;
    protected readonly keys = PLACE_KEYS;
    protected readonly names = PLACE_NAMES;

    protected surprise(): void {
        const others = PLACE_KEYS.filter(key => key !== this.place());
        this.view.session.setPlace(others[Math.floor(Math.random() * others.length)]);
    }
}
