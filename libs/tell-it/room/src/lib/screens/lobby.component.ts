import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CampSlotDirective } from "@tell-it/campfire";
import { Announcer, ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { NamesComponent } from "../camp/names.component";
import { DockComponent } from "../dock/dock.component";
import { InviteComponent } from "../invite/invite.component";
import { RoomView } from "../room-view.service";

/** Before the round starts */
@Component({
    selector: "tell-it-lobby",
    templateUrl: "./lobby.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CampSlotDirective,
        ConnectionNoteComponent,
        DockComponent,
        IconComponent,
        InviteComponent,
        NamesComponent,
        ScreenDirective
    ]
})
export class LobbyComponent {
    private readonly announcer = inject(Announcer);
    protected readonly view = inject(RoomView);

    protected readonly isInviting = signal(false);
    protected readonly isTooFew = signal(false);
    protected readonly canChoosePlace = computed(() => this.view.room().place !== null);
    private readonly isHost = computed(() => this.view.host()?.id === this.view.me()?.id);
    protected readonly canStart = computed(() => this.isHost() && this.view.votesNeeded() > 1);

    protected readonly hint = computed(() => {
        const count = this.view.votesNeeded();
        if (count < 2) {
            return "Send the invite. Friends sit down here.";
        }
        return this.isHost()
            ? `${count} at the fire. Start when you like.`
            : `${this.view.host()?.name} starts the round.`;
    });

    constructor() {
        // When somebody comes or goes, the count is more interesting
        effect(() => {
            this.view.votesNeeded();
            this.isTooFew.set(false);
        });
        this.view.session.startRefused$.pipe(takeUntilDestroyed()).subscribe(() => {
            this.isTooFew.set(true);
            this.announcer.say("It takes two to start.");
        });
    }
}
