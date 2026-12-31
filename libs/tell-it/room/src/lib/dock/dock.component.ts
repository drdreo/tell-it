import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, untracked } from "@angular/core";
import { GameStatus } from "@tell-it/domain";
import { RoomView } from "../room-view.service";
import { FinishDockComponent } from "./finish-dock.component";
import { PlaceDockComponent } from "./place-dock.component";

/** Small questions at the bottom of a screen */
@Component({
    selector: "tell-it-dock",
    template: `
        @switch (question()) {
            @case ("place") {
                <tell-it-place-dock class="dock" />
            }
            @case ("help") {
                <section class="dock">
                    <h2 tabindex="-1">How it works</h2>
                    <ol>
                        <li>Everyone starts a story and passes it on.</li>
                        <li>You see only the last line. Write the next.</li>
                        <li>When all agree, you read the whole stories.</li>
                    </ol>
                    <button type="button" class="btn main" (click)="view.closeDock()"><span>Got it</span></button>
                </section>
            }
            @case ("leave") {
                <section class="dock">
                    <h2 tabindex="-1">Leave the fire?</h2>
                    <div class="pair">
                        <button type="button" class="btn" (click)="view.closeDock()"><span>Stay</span></button>
                        <button type="button" class="btn" (click)="view.session.leave()"><span>Leave</span></button>
                    </div>
                </section>
            }
            @case ("finish") {
                <tell-it-finish-dock class="dock" />
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FinishDockComponent, PlaceDockComponent]
})
export class DockComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    protected readonly view = inject(RoomView);

    protected readonly question = computed(() => {
        const name = this.view.dock();
        if (name && name !== "ask") {
            return name;
        }
        const { status, finishVotes } = this.view.room();
        return status === GameStatus.Started && (name || finishVotes.length) ? "finish" : "";
    });

    constructor() {
        let wasOpen = "";
        effect(() => {
            const name = this.view.dock();
            if (this.question()) {
                // Somebody else may ask while I read something, then the focus stays where it is
                setTimeout(() => this.showQuestion(!!name));
            } else if (wasOpen || this.host.contains(document.activeElement)) {
                untracked(() => this.focusScreen());
            }
            wasOpen = name;
        });
    }

    private showQuestion(hasFocus: boolean): void {
        if (hasFocus) {
            this.host.querySelector("h2")?.focus({ preventScroll: true });
        }
        this.host.querySelector(".dock")?.scrollIntoView({ block: "nearest" });
    }

    private focusScreen(): void {
        this.host.closest(".screen")?.querySelector("h1")?.focus({ preventScroll: true });
    }
}
