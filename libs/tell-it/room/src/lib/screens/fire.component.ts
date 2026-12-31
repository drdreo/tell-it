import { ChangeDetectionStrategy, Component, computed, effect, inject } from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { ConnectionNoteComponent, IconComponent, ScreenDirective, TapGuard } from "@tell-it/ui";
import { NamesComponent } from "../camp/names.component";
import { DockComponent } from "../dock/dock.component";
import { RoomView } from "../room-view.service";
import { fireWords, toPaperWords } from "./fire-words";

/** Between two lines */
@Component({
    selector: "tell-it-fire",
    template: `
        <div class="screen" tellItScreen>
            <tell-it-connection-note />
            <div class="head">
                <h1 tabindex="-1">{{ words().title }}</h1>
                @if (words().hint) {
                    <p>{{ words().hint }}</p>
                }
            </div>
            <div class="campslot" tellItCampSlot="all" data-fit="all"></div>
            <tell-it-names />
            @if (toPaper() && !isAsking()) {
                <div class="bar">
                    <button type="button" class="btn main new" (click)="view.goToPaper()">
                        <span>{{ toPaper() }}</span>
                        <tell-it-icon name="go" />
                    </button>
                </div>
            }
            <tell-it-dock class="contents" />
            @if (!view.dock()) {
                <div class="nav">
                    @if (!view.room().finishVotes.length) {
                        <button type="button" class="btn" (click)="view.toggleDock('ask')">
                            <span>Finish and read</span>
                        </button>
                    }
                    <button type="button" class="btn" (click)="view.toggleDock('help')"><span>Rules</span></button>
                    <button type="button" class="btn" (click)="view.toggleDock('leave')"><span>Leave</span></button>
                </div>
            }
        </div>
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, DockComponent, IconComponent, NamesComponent, ScreenDirective]
})
export class FireComponent {
    protected readonly view = inject(RoomView);

    protected readonly toPaper = computed(() => toPaperWords(this.view.desk(), this.view.hasSeenLine()));
    /** The question below has the button then */
    protected readonly isAsking = computed(() => this.view.dock() === "ask" || this.view.room().finishVotes.length > 0);

    protected readonly words = computed(() => {
        const story = this.view.room().story;
        return fireWords({
            desk: this.view.desk(),
            hasSeenLine: this.view.hasSeenLine(),
            isMyStory: !!story && this.view.isMine(story),
            waiting: this.view.me()?.queuedStories ?? 0,
            writers: this.view.writers().map(({ name }) => name),
            away: this.view
                .players()
                .filter(({ disconnected }) => disconnected)
                .map(({ name }) => name),
            friends: this.view.players().length - 1
        });
    });

    constructor() {
        const guard = inject(TapGuard);
        effect(() => {
            if (this.toPaper()) {
                guard.barAppeared();
            }
        });
    }
}
