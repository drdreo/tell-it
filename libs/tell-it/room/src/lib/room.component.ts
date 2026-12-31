import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { StageDirector } from "./camp/stage-director.service";
import { RoomView } from "./room-view.service";
import { AgainComponent } from "./screens/again.component";
import { ArrivingComponent } from "./screens/arriving.component";
import { FireComponent } from "./screens/fire.component";
import { LobbyComponent } from "./screens/lobby.component";
import { LanternsComponent } from "./stories/lanterns.component";
import { StoryComponent } from "./stories/story.component";
import { WriteComponent } from "./write/write.component";

@Component({
    selector: "tell-it-room",
    template: `
        @for (screen of [screen()]; track screen.key) {
            @switch (screen.name) {
                @case ("arriving") {
                    <tell-it-arriving />
                }
                @case ("lobby") {
                    <tell-it-lobby />
                }
                @case ("write") {
                    <tell-it-write />
                }
                @case ("fire") {
                    <tell-it-fire />
                }
                @case ("lanterns") {
                    <tell-it-lanterns />
                }
                @case ("story") {
                    <tell-it-story />
                }
                @case ("again") {
                    <tell-it-again />
                }
            }
        }
    `,
    providers: [RoomView, StageDirector],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        AgainComponent,
        ArrivingComponent,
        FireComponent,
        LanternsComponent,
        LobbyComponent,
        StoryComponent,
        WriteComponent
    ]
})
export class RoomComponent {
    protected readonly screen = inject(RoomView).screen;

    constructor() {
        inject(StageDirector);
    }
}
