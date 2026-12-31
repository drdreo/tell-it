import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { CampSlotDirective, LANTERN_SIDE } from "@tell-it/campfire";
import { ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { countOf, firstLetter, possessive } from "@tell-it/utils";
import { StageDirector } from "../camp/stage-director.service";
import { RoomView } from "../room-view.service";
import { LanternComponent } from "./lantern.component";

/** More lanterns than this fill the whole width */
const MOST_ON_ONE_SIDE = 8;
const MOST_IN_ONE_COLUMN = 4;

/** The round is over and the stories rise */
@Component({
    selector: "tell-it-lanterns",
    templateUrl: "./lanterns.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, IconComponent, LanternComponent, ScreenDirective]
})
export class LanternsComponent {
    private readonly place = inject(StageDirector).place;
    protected readonly view = inject(RoomView);

    protected readonly amount = computed(() => this.view.stories().length);
    protected readonly title = computed(() => countOf(this.amount(), "story", "stories"));
    protected readonly isOnOneSide = computed(() => this.amount() <= MOST_ON_ONE_SIDE);
    protected readonly hasTwoColumns = computed(() => this.isOnOneSide() && this.amount() > MOST_IN_ONE_COLUMN);
    protected readonly side = computed(() => (this.isOnOneSide() ? LANTERN_SIDE[this.place()] : ""));

    protected readonly lanterns = computed(() =>
        this.view.stories().map(story => ({
            look: this.view.lookOf(this.view.authorOf(story)),
            letter: firstLetter(story.author),
            owner: this.view.isMine(story) ? "Yours" : possessive(story.author)
        }))
    );
}
