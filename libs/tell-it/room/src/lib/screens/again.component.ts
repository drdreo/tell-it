import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { NamesComponent } from "../camp/names.component";
import { DockComponent } from "../dock/dock.component";
import { RoomView } from "../room-view.service";

/** After the last story */
@Component({
    selector: "tell-it-again",
    template: `
        <div class="screen" tellItScreen>
            <tell-it-connection-note />
            <div class="head">
                <h1 tabindex="-1">
                    {{ isIn() ? votes().length + " of " + view.votesNeeded() + " want another" : "One more round?" }}
                </h1>
                @if (!isIn()) {
                    <p>When everyone is in, it starts again.</p>
                }
            </div>
            <div class="campslot" tellItCampSlot="all" data-fit="all"></div>
            <tell-it-names />
            <div class="bar">
                @if (isIn()) {
                    <button type="button" class="btn wide" (click)="view.session.voteRestart()">
                        <span>Not me after all</span>
                    </button>
                } @else {
                    <button type="button" class="btn main" (click)="view.session.voteRestart()">
                        <span>I’m in</span>
                        <tell-it-icon name="go" />
                    </button>
                }
            </div>
            <tell-it-dock class="contents" />
            @if (!view.dock()) {
                <div class="nav">
                    @if (view.stories().length) {
                        <button type="button" class="btn" (click)="view.turnTo(0)"><span>Read again</span></button>
                    }
                    <button type="button" class="btn" (click)="view.toggleDock('leave')"><span>Leave</span></button>
                </div>
            }
        </div>
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, DockComponent, IconComponent, NamesComponent, ScreenDirective]
})
export class AgainComponent {
    protected readonly view = inject(RoomView);
    protected readonly votes = computed(() => this.view.room().restartVotes);
    protected readonly isIn = computed(() => this.votes().includes(this.view.session.myId()));
}
