import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { LOOKS } from "@tell-it/campfire";
import { firstLetter, possessive } from "@tell-it/utils";
import { RoomView } from "../room-view.service";
import { WordBarsComponent, WordRow } from "./word-bars.component";

/** Whose story it is and its last line */
@Component({
    selector: "tell-it-paper-head",
    template: `
        <div class="whoby">
            <span class="tok" aria-hidden="true" [style.background]="color">{{ letter }}</span>
            <div>
                <h1 tabindex="-1">{{ title }}</h1>
                <p>{{ about }}</p>
            </div>
        </div>
        @if (story) {
            <div>
                @if (hiddenRows.length) {
                    <div class="hiddenlines" aria-hidden="true"><tell-it-word-bars [rows]="hiddenRows" /></div>
                }
                <p class="told">{{ story.text }}</p>
            </div>
        }
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [WordBarsComponent]
})
export class PaperHeadComponent {
    private readonly view = inject(RoomView);

    // The paper stays as it is, the next line comes on a new one
    protected readonly story = this.view.room().story;
    private readonly author = this.story ? this.view.authorOf(this.story) : this.view.me();
    private readonly hidden = this.story ? this.story.stats.turns - 1 : 0;

    protected readonly color = LOOKS[this.view.lookOf(this.author)].color;
    protected readonly letter = firstLetter(this.story?.author ?? this.author?.name ?? "");
    protected readonly title = this.titleOf();
    protected readonly about = this.aboutOf();
    protected readonly hiddenRows = this.rowsFor(this.hidden);

    private titleOf(): string {
        if (!this.story) {
            return "Start a story";
        }
        return this.view.isMine(this.story) ? "Your story is back" : `${possessive(this.story.author)} story`;
    }

    private aboutOf(): string {
        if (!this.story) {
            return "The others take it from there.";
        }
        if (this.hidden < 1) {
            return "This is its first line.";
        }
        return `This is the last line. ${this.hidden} before it ${this.hidden === 1 ? "is" : "are"} hidden.`;
    }

    /** Two rows are enough to show that there is more */
    private rowsFor(hidden: number): WordRow[] {
        const rows = [
            { words: 12, seed: hidden },
            { words: 12, seed: hidden + 5 }
        ];
        return hidden > 0 ? rows.slice(hidden > 1 ? 0 : 1) : [];
    }
}
