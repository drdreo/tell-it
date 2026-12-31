import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    model,
    output,
    signal,
    viewChild
} from "@angular/core";
import { CampSlotDirective } from "@tell-it/campfire";
import { Drafts, GameSession } from "@tell-it/data-access";
import { ConnectionNoteComponent, IconComponent, ScreenDirective } from "@tell-it/ui";
import { LookPickerComponent } from "./look-picker.component";

@Component({
    selector: "tell-it-welcome",
    templateUrl: "./welcome.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, IconComponent, LookPickerComponent, ScreenDirective]
})
export class WelcomeComponent {
    private readonly session = inject(GameSession);
    private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>("nameField");

    /** Room of the link. Empty: they came by themselves */
    readonly invitedTo = input("");
    readonly look = model.required<number>();
    readonly name = model.required<string>();
    readonly sitDown = output<void>();
    readonly lightFire = output<void>();
    readonly pickFire = output<void>();

    protected readonly nameError = signal("");
    protected readonly notice = this.session.notice;
    protected readonly isJoining = computed(() => this.session.phase() === "joining");
    protected readonly draft = inject(Drafts).draft;

    protected type(name: string): void {
        this.name.set(name);
        this.nameError.set("");
    }

    protected finish(event: Event): void {
        (event.target as HTMLInputElement).blur();
    }

    protected go(next: { emit(): void }): void {
        if (this.isJoining()) {
            return;
        }
        const name = this.name().trim().replace(/\s+/g, " ");
        if (!name) {
            this.nameError.set("We need a name for you.");
            this.nameField().nativeElement.focus();
            return;
        }
        this.name.set(name);
        next.emit();
    }
}
