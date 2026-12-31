import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    Injector,
    signal
} from "@angular/core";
import { CampfireService, CampSlotDirective } from "@tell-it/campfire";
import { linesOf, Speech } from "@tell-it/data-access";
import { Announcer, ConnectionNoteComponent, IconComponent, ScreenDirective, wantsStillness } from "@tell-it/ui";
import { cleanRoomName, possessive } from "@tell-it/utils";
import { CALM } from "../camp/stage-director.service";
import { RoomView } from "../room-view.service";
import { WordBarsComponent, WordRow } from "../write/word-bars.component";

const MOST_BARS = 12;
/** A new line stays clear of the buttons below and the heading above */
const ROOM_BELOW = 112;
const ROOM_ABOVE = 90;

/** One story, opened line by line */
@Component({
    selector: "tell-it-story",
    templateUrl: "./story.component.html",
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampSlotDirective, ConnectionNoteComponent, IconComponent, ScreenDirective, WordBarsComponent]
})
export class StoryComponent {
    private readonly speech = inject(Speech);
    private readonly stage = inject(CampfireService);
    private readonly announcer = inject(Announcer);
    private readonly injector = inject(Injector);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    protected readonly view = inject(RoomView);

    private readonly story = this.view.stories()[this.view.page() - 1];
    protected readonly page = this.view.page();
    protected readonly amount = this.view.stories().length;
    protected readonly lines = linesOf(this.story);
    protected readonly bars = this.lines.map((line, index) => this.barsFor(line, index));
    protected readonly title = this.view.isMine(this.story) ? "Your story" : `${possessive(this.story.author)} story`;

    protected readonly step = this.view.step;
    /** The line that opens right now */
    protected readonly fresh = signal(-1);
    protected readonly isOver = computed(() => this.step() >= this.lines.length);
    protected readonly isSpeaking = this.speech.isSpeaking;
    protected readonly canSave = computed(() => this.isOver() && this.speech.canSave(this.lines));
    protected readonly nextWords = computed(() => {
        if (!this.isOver()) {
            return "And then?";
        }
        return this.page < this.amount ? "Next story" : "That was it";
    });

    constructor() {
        inject(DestroyRef).onDestroy(() => this.speech.stop());
    }

    protected goOn(): void {
        this.speech.stop();
        if (this.isOver()) {
            this.view.turnTo(this.page + 1);
        } else {
            this.openUpTo(this.step() + 1);
        }
    }

    protected goBack(): void {
        this.speech.stop();
        if (this.step() > 1) {
            this.view.openLines(this.step() - 1);
            this.stage.burn(CALM);
            this.showLine(this.step() - 1);
            return;
        }
        const previous = this.view.stories()[this.page - 2];
        this.view.turnTo(this.page - 1, previous ? linesOf(previous).length : 1);
    }

    protected async listen(): Promise<void> {
        if (this.isSpeaking()) {
            this.speech.stop();
            return;
        }
        const end = await this.speech.read(this.lines, index => this.openUpTo(index + 1));
        if (end === "unable") {
            this.announcer.say("This phone has no voice for it.");
        }
    }

    protected async save(): Promise<void> {
        const author = cleanRoomName(this.story.author).toLowerCase() || "story";
        if (!(await this.speech.save(this.lines, `tell-it_${author}.wav`))) {
            this.announcer.say("Saving did not work.");
        }
    }

    private openUpTo(step: number): void {
        this.fresh.set(step - 1);
        this.view.openLines(step);
        this.stage.burn(this.isOver() ? 1 : CALM);
        if (this.isOver()) {
            this.stage.stir(26);
        }
        this.showLine(step - 1);
    }

    private showLine(index: number): void {
        const isEnd = this.isOver() && !this.isSpeaking();
        afterNextRender(
            () => {
                const target = this.host.querySelectorAll(isEnd ? ".fin" : ".page li")[isEnd ? 0 : index];
                scrollIntoSight(target);
            },
            { injector: this.injector }
        );
    }

    private barsFor(line: string, index: number): WordRow[] {
        return [{ words: Math.min(MOST_BARS, line.split(/\s+/).length), seed: index + this.page - 1 }];
    }
}

function scrollIntoSight(target: Element | undefined): void {
    if (!target) {
        return;
    }
    const { top, bottom } = target.getBoundingClientRect();
    const below = bottom + ROOM_BELOW - window.innerHeight;
    const above = top - ROOM_ABOVE;
    const distance = below > 0 ? Math.min(below, above) : Math.min(above, 0);
    window.scrollBy({ top: distance, behavior: wantsStillness() ? "auto" : "smooth" });
}
