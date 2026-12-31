import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    output,
    signal,
    viewChild
} from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { GameSession } from "@tell-it/data-access";
import { ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { cleanRoomName, countOf } from "@tell-it/utils";
import { FlameComponent } from "./flame.component";

@Component({
    selector: "tell-it-fire-list",
    templateUrl: "./fire-list.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, FlameComponent, IconComponent, ScreenDirective]
})
export class FireListComponent {
    private readonly session = inject(GameSession);
    private readonly roomField = viewChild.required<ElementRef<HTMLInputElement>>("roomField");

    readonly sitDown = output<string>();
    readonly back = output<void>();

    protected readonly roomError = signal("");
    protected readonly notice = this.session.notice;
    protected readonly isJoining = computed(() => this.session.phase() === "joining");
    protected readonly isListKnown = computed(() => this.session.rooms() !== null);
    /** Those one can still start with come first */
    protected readonly fires = computed(() =>
        [...(this.session.rooms() ?? [])]
            .sort((a, b) => Number(a.started) - Number(b.started) || a.roomId.localeCompare(b.roomId))
            .map(({ roomId, playerCount, started }) => ({
                name: roomId,
                about: `${countOf(playerCount, "person", "people")}, ${started ? "already writing" : "about to start"}`
            }))
    );

    protected pick(room: string): void {
        if (!this.isJoining()) {
            this.sitDown.emit(room);
        }
    }

    protected submit(event: Event, typed: string): void {
        event.preventDefault();
        const room = cleanRoomName(typed);
        if (!room) {
            this.roomError.set(this.fires().length ? "Pick a fire or type its name." : "Type the name of the fire.");
            this.roomField().nativeElement.focus();
            return;
        }
        this.pick(room);
    }
}
