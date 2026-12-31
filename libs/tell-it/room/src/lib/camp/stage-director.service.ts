import { computed, effect, inject, Injectable, untracked } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CampfireService, PLACE_KEYS, StageView } from "@tell-it/campfire";
import { linesOf } from "@tell-it/data-access";
import { GameStatus } from "@tell-it/domain";
import { Scenery } from "@tell-it/ui";
import { placeOf } from "@tell-it/utils";
import { RoomView } from "../room-view.service";
import { ScreenName } from "../screen";
import { campPicture } from "./camp-picture";
import { slidePaperAway } from "./slide-paper-away";

/** While somebody writes or listens, the fire burns lower */
export const CALM = 0.35;

const VIEWS: Record<ScreenName, StageView> = {
    arriving: "camp",
    lobby: "camp",
    write: "write",
    fire: "camp",
    lanterns: "sky",
    story: "sky",
    again: "camp"
};

/** Shows on the stage what happens in the room */
@Injectable()
export class StageDirector {
    private readonly view = inject(RoomView);
    private readonly stage = inject(CampfireService);
    private readonly scenery = inject(Scenery);
    /** Where the plane of a new story starts */
    private bornAt: string | undefined;

    private readonly screenName = computed(() => this.view.screen().name);

    private readonly isStoryOver = computed(() => {
        const story = this.view.stories()[this.view.page() - 1];
        return !!story && this.view.step() >= linesOf(story).length;
    });

    readonly picture = computed(() => {
        const { finishVotes, restartVotes, lines } = this.view.room();
        return campPicture({
            screen: this.screenName(),
            players: this.view.players(),
            myId: this.view.session.myId(),
            hostId: this.view.host()?.id,
            isMyTurn: this.view.desk() !== "empty",
            finishVotes,
            restartVotes,
            isStoryOver: this.isStoryOver(),
            lines,
            lookOf: player => this.view.lookOf(player),
            seatSide: (index, count) => this.stage.seatSide(index, count)
        });
    });

    readonly place = computed(() => placeOf(this.view.roomName(), this.view.room().place, PLACE_KEYS));

    constructor() {
        this.view.session.happenings$.pipe(takeUntilDestroyed()).subscribe(happening => {
            if (happening.kind === "line") {
                this.bornAt = happening.opening ? happening.giver.id : undefined;
                this.stirFor(happening.giver.id);
            }
        });
        effect(() => this.view.roomName() && this.scenery.visit(this.place()));
        effect(() => {
            this.view.screen();
            untracked(() => this.changeScreen());
        });
        effect(() => this.stage.draw(this.picture()));
        effect(() => this.drawPlanes());
        effect(() => {
            const { status, lines } = this.view.room();
            this.stage.setProgress(lines, status === GameStatus.Ended);
        });
    }

    private changeScreen(): void {
        const name = this.screenName();
        // The old screen is still there: effects run before the page changes
        if (name !== "write") {
            slidePaperAway();
        }
        this.stage.setView(VIEWS[name]);
        this.stage.burn(name === "write" || (name === "story" && !this.isStoryOver()) ? CALM : 1);
    }

    private drawPlanes(): void {
        const isPlaying = this.view.room().status === GameStatus.Started;
        const counts = this.view.players().map(({ id, queuedStories }) => [id, isPlaying ? queuedStories : 0]);
        if (!this.view.isFolding()) {
            this.stage.drawPlanes(Object.fromEntries(counts), this.bornAt);
            this.bornAt = undefined;
        }
    }

    private stirFor(giverId: string): void {
        if (!this.view.isMe({ id: giverId })) {
            // I may have started to write until the plane is in the air
            setTimeout(() => this.screenName() === "fire" && this.stage.stir(7), 700);
        }
    }
}
