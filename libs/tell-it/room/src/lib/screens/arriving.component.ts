import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { ConnectionNoteComponent, ScreenDirective } from "@tell-it/ui";
import { RoomView } from "../room-view.service";

/** After a reload, until the server gives me my seat back */
@Component({
    selector: "tell-it-arriving",
    template: `
        <div class="screen" tellItScreen>
            <tell-it-connection-note />
            <div class="head">
                <h1 class="roomname" tabindex="-1">{{ view.roomName() }}</h1>
                <p>Finding your seat…</p>
            </div>
            <div class="campslot" tellItCampSlot="all" data-fit="all"></div>
            <div class="nav">
                <button type="button" class="btn" (click)="view.session.leave()"><span>Leave</span></button>
            </div>
        </div>
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, ScreenDirective]
})
export class ArrivingComponent {
    protected readonly view = inject(RoomView);
}
