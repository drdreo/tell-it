import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { IconComponent, ScreenDirective } from "@tell-it/ui";

/** Somebody with a seat came to the home screen */
@Component({
    selector: "tell-it-rejoin",
    template: `
        <div class="screen home" tellItScreen>
            <div class="head">
                <h1 class="logo" tabindex="-1">Tell<i>It</i></h1>
            </div>
            <div class="campslot" tellItCampSlot="bare" data-fit="bare"></div>
            <div class="form">
                <p class="note">
                    <span
                        >You still have a seat at <b>{{ room() }}</b
                        >.</span
                    >
                </p>
                <button type="button" class="btn main" (click)="goBack.emit()">
                    <span>Back to the fire</span>
                    <tell-it-icon name="go" />
                </button>
                <button type="button" class="btn wide" (click)="leave.emit()"><span>Leave it</span></button>
            </div>
        </div>
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, IconComponent, ScreenDirective]
})
export class RejoinComponent {
    readonly room = input.required<string>();
    readonly goBack = output<void>();
    readonly leave = output<void>();
}
