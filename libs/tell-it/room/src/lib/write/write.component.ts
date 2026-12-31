import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    signal,
    untracked,
    viewChild
} from "@angular/core";
import { CampfireService, CampSlotDirective } from "@tell-it/campfire";
import { Drafts, isTooLong } from "@tell-it/data-access";
import { Announcer, ConnectionNoteComponent, IconComponent, Keyboard, ScreenDirective } from "@tell-it/ui";
import { listNames } from "@tell-it/utils";
import { CALM } from "../camp/stage-director.service";
import { RoomView } from "../room-view.service";
import { matesWords } from "../screens/fire-words";
import { PaperHeadComponent } from "./paper-head.component";
import { nextStarter, STARTERS } from "./starters";

const LOWEST_BOX = 110;
/** Phones need a moment until the keyboard has its final size */
const KEYBOARD_DELAY = 250;

@Component({
    selector: "tell-it-write",
    templateUrl: "./write.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, IconComponent, PaperHeadComponent, ScreenDirective]
})
export class WriteComponent {
    private readonly drafts = inject(Drafts);
    private readonly keyboard = inject(Keyboard);
    private readonly announcer = inject(Announcer);
    private readonly stage = inject(CampfireService);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>("box");
    protected readonly view = inject(RoomView);

    private readonly key = this.view.session.deskKey();
    private readonly draft = this.drafts.draft();
    protected readonly isOpening = this.view.desk() === "opening";

    protected readonly text = signal(this.draft?.key === this.key ? this.draft.text : "");
    /** Written for another line that somebody else continued in the meantime */
    protected readonly olderText = signal(this.draft && this.draft.key !== this.key ? this.draft.text : "");
    protected readonly error = signal(this.view.refusal());
    protected readonly isEmpty = computed(() => !this.text().trim());
    protected readonly canGetIdea = computed(
        () => this.isOpening && !this.olderText() && (this.isEmpty() || STARTERS.includes(this.text()))
    );
    protected readonly hadIdea = computed(() => STARTERS.includes(this.text()));
    protected readonly mates = computed(() => matesWords(this.view.writers().map(({ name }) => name)));

    protected readonly voteNote = computed(() => {
        const votes = this.view.room().finishVotes;
        if (!votes.length) {
            return null;
        }
        if (votes.includes(this.view.session.myId())) {
            return { text: `${votes.length} of ${this.view.votesNeeded()} want to read.`, button: "Look" };
        }
        const names = this.view
            .players()
            .filter(({ id }) => votes.includes(id))
            .map(({ name }) => name);
        return {
            text: `${listNames(names)} ${names.length > 1 ? "want" : "wants"} to read the stories.`,
            button: "Answer"
        };
    });

    constructor() {
        this.view.markSeen();
        this.view.refusal.set("");
        effect(() => {
            this.keyboard.height();
            untracked(() => this.keepInSight());
        });
        afterNextRender(() => this.grow());
        inject(DestroyRef).onDestroy(() => this.box().nativeElement.blur());
    }

    protected type(text: string): void {
        this.text.set(text);
        this.drafts.keep(this.key, text);
        if (text.trim()) {
            this.error.set("");
        }
        this.grow();
        this.keepInSight();
    }

    protected giveIdea(): void {
        this.put(nextStarter(this.text()));
    }

    protected useOlderText(): void {
        this.put(this.olderText());
        this.olderText.set("");
        const box = this.box().nativeElement;
        box.focus();
        box.setSelectionRange(box.value.length, box.value.length);
    }

    protected startTyping(): void {
        this.stage.burn(0);
        setTimeout(() => this.keepInSight(), KEYBOARD_DELAY);
    }

    /** The box also loses the focus when this screen goes away, but then the next one decides about the fire */
    protected stopTyping(): void {
        if (this.view.screen().name === "write") {
            this.stage.burn(CALM);
        }
    }

    protected send(): void {
        const box = this.box().nativeElement;
        const text = this.text().trim();
        if (!this.view.session.canSend()) {
            this.announcer.say("No connection yet. Your line is safe.");
            return;
        }
        const problem = !text
            ? "Write something first."
            : isTooLong(text)
              ? "That is too long for one line. Make it a little shorter."
              : "";
        this.error.set(problem);
        if (problem) {
            box.focus();
            return;
        }
        this.view.passOn(text, box.getBoundingClientRect());
    }

    private put(text: string): void {
        this.box().nativeElement.value = text;
        this.type(text);
    }

    private grow(): void {
        const box = this.box().nativeElement;
        const highest = Math.max(LOWEST_BOX, window.innerHeight * 0.42);
        box.style.height = "auto";
        box.style.height = `${Math.min(box.scrollHeight + 4, highest)}px`;
    }

    /** The line, the box and the button together. If they do not fit above the keyboard, the button wins */
    private keepInSight(): void {
        if (!this.keyboard.isTight() || document.activeElement !== this.box().nativeElement) {
            return;
        }
        const head = this.host.querySelector(".whoby")?.getBoundingClientRect().top ?? 0;
        const button = this.host.querySelector(".send")?.getBoundingClientRect().bottom ?? 0;
        const top = Math.max(head - 8, button + 8 - this.keyboard.height());
        window.scrollTo(0, window.scrollY + top - this.keyboard.offset);
    }
}
