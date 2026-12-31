import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    output,
    signal,
    viewChild
} from "@angular/core";
import { LOOKS } from "@tell-it/campfire";
import { present } from "@tell-it/data-access";
import { Announcer, IconComponent, TapGuard } from "@tell-it/ui";
import { firstLetter, inviteLink } from "@tell-it/utils";
import { RoomView } from "../room-view.service";
import { QrCode } from "./qr-code";

/** Marks the step in the history that the back button takes to close the invite */
const HISTORY_MARK = "tellItInvite";
const COPIED_FOR = 2500;

/** The way into this room: a code to scan and a link to send */
@Component({
    selector: "tell-it-invite",
    templateUrl: "./invite.component.html",
    host: { class: "contents", "(window:popstate)": "close()" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent]
})
export class InviteComponent {
    private readonly guard = inject(TapGuard);
    protected readonly announcer = inject(Announcer);
    protected readonly view = inject(RoomView);
    readonly closed = output<void>();

    private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");
    private readonly title = viewChild.required<ElementRef<HTMLElement>>("title");
    private readonly address = viewChild.required<ElementRef<HTMLElement>>("address");

    protected readonly origin = location.origin;
    protected readonly link = inviteLink(this.origin, this.view.roomName());
    /** On small phones the link breaks before it */
    protected readonly path = this.link.slice(this.origin.length);
    protected readonly canShare = "share" in navigator;
    protected readonly code = signal<QrCode | null>(null);
    protected readonly hasNoCode = signal(false);
    protected readonly problem = signal<"" | "copy" | "share">("");
    protected readonly copies = signal(0);
    protected readonly isCopied = signal(false);
    /** One sees them sit down while the code is still on the table */
    protected readonly friends = computed(() =>
        present(this.view.players()).map(player => ({
            id: player.id,
            letter: firstLetter(player.name),
            color: LOOKS[this.view.lookOf(player)].color
        }))
    );
    protected readonly MOST_TOKENS = 5;
    /** Marking the link with the mouse can end outside, that is no tap beside the card */
    protected isPressedOutside = false;
    private isStepTaken = false;
    private copiedTimer?: ReturnType<typeof setTimeout>;

    constructor() {
        afterNextRender(() => this.open());
        // The round starts and the whole screen goes away. On the way home the router is already changing the history
        inject(DestroyRef).onDestroy(() => this.view.roomName() && this.takeBackStep());
        import("./qr-code").then(
            ({ qrCodeOf }) => this.code.set(qrCodeOf(this.link)),
            () => this.hasNoCode.set(true)
        );
    }

    protected isOutside(event: Event): boolean {
        return event.target === this.dialog().nativeElement;
    }

    protected close(): void {
        this.dialog().nativeElement.close();
    }

    protected finish(): void {
        this.takeBackStep();
        this.closed.emit();
    }

    protected async copy(): Promise<void> {
        const isCopied = await this.copyLink();
        clearTimeout(this.copiedTimer);
        this.isCopied.set(isCopied);
        this.problem.set(isCopied ? "" : "copy");
        if (isCopied) {
            this.copies.update(count => count + 1);
            this.copiedTimer = setTimeout(() => this.isCopied.set(false), COPIED_FOR);
        }
        this.announcer.say(isCopied ? "Link copied." : "Copying is blocked here. The link is marked, copy it by hand.");
    }

    protected async share(): Promise<void> {
        const text = `Join my fire in TellIt. It is called ${this.view.roomName()}.`;
        try {
            await navigator.share({ title: "TellIt", text, url: this.link });
            this.problem.set("");
        } catch (error) {
            // Closed again, or tapped twice while it is still open
            if (error instanceof DOMException && ["AbortError", "InvalidStateError"].includes(error.name)) {
                return;
            }
            this.problem.set("share");
            this.announcer.say("Sharing did not work. Copy the link.");
        }
    }

    private open(): void {
        this.dialog().nativeElement.showModal();
        this.title().nativeElement.focus();
        this.guard.dialogAppeared();
        // After a reload the step is still there
        if (!hasStep()) {
            // The router keeps its own values in the state
            history.pushState({ ...history.state, [HISTORY_MARK]: true }, "");
        }
    }

    private takeBackStep(): void {
        // Going back takes a moment. Until then the step still looks as if it was there
        if (hasStep() && !this.isStepTaken) {
            this.isStepTaken = true;
            history.back();
        }
    }

    private async copyLink(): Promise<boolean> {
        try {
            await navigator.clipboard.writeText(this.link);
            return true;
        } catch {
            // Older way for browsers inside of other apps. If that fails too, the link stays marked
            getSelection()?.selectAllChildren(this.address().nativeElement);
            return document.execCommand("copy");
        }
    }
}

function hasStep(): boolean {
    return !!history.state?.[HISTORY_MARK];
}
