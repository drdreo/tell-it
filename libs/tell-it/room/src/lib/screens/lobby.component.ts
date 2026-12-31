import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CampSlotDirective } from "@tell-it/campfire";
import { Announcer, ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { inviteLink } from "@tell-it/utils";
import { NamesComponent } from "../camp/names.component";
import { DockComponent } from "../dock/dock.component";
import { RoomView } from "../room-view.service";
import { invite } from "./invite";

/** Before the round starts */
@Component({
    selector: "tell-it-lobby",
    templateUrl: "./lobby.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, DockComponent, IconComponent, NamesComponent, ScreenDirective]
})
export class LobbyComponent {
    private readonly announcer = inject(Announcer);
    protected readonly view = inject(RoomView);

    protected readonly news = signal<"" | "copied" | "readout" | "tooFew">("");
    protected readonly link = computed(() => inviteLink(location.origin, this.view.roomName()));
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
        // It worked when somebody comes, then the count is more interesting
        effect(() => {
            this.view.votesNeeded();
            this.news.set("");
        });
        this.view.session.startRefused$.pipe(takeUntilDestroyed()).subscribe(() => {
            this.news.set("tooFew");
            this.announcer.say("It takes two to start.");
        });
    }

    protected async invite(): Promise<void> {
        const result = await invite(this.view.roomName(), this.link());
        if (result === "copied") {
            this.announcer.say("Copied. Paste it to your friends.");
        } else if (result === "readout") {
            this.announcer.say("Copying did not work. Tell your friends what is on the screen.");
        }
        this.news.set(result);
    }
}
