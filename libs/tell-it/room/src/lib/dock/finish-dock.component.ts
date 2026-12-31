import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { Drafts } from "@tell-it/data-access";
import { IconComponent } from "@tell-it/ui";
import { RoomView } from "../room-view.service";
import { toPaperWords } from "../screens/fire-words";

/** Stop writing and read? Everybody has to agree */
@Component({
    selector: "tell-it-finish-dock",
    template: `
        <h2 tabindex="-1">{{ title() }}</h2>
        <p>
            @if (hasUnsentLine()) {
                <b>Your line is not passed on yet.</b> It would be lost.
            } @else {
                {{ saidYes() ? "Writing goes on until everyone agrees." : "Only when everyone agrees." }}
            }
        </p>
        <div class="pair">
            @if (toPaper()) {
                <button type="button" class="btn main" (click)="view.goToPaper()">
                    <span>{{ toPaper() }}</span>
                    <tell-it-icon name="go" />
                </button>
            }
            @if (canPutOff() && !toPaper()) {
                <button type="button" class="btn" (click)="view.closeDock()"><span>Not yet</span></button>
            }
            <button type="button" class="btn" (click)="vote()">
                <span>{{ saidYes() ? "Take it back" : asker() ? "Yes, let’s read" : "Ask everyone" }}</span>
            </button>
            @if (canPutOff() && toPaper()) {
                <button type="button" class="btn" (click)="view.closeDock()"><span>Not yet</span></button>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent]
})
export class FinishDockComponent {
    protected readonly view = inject(RoomView);
    private readonly draft = inject(Drafts).draft;

    private readonly votes = computed(() => this.view.room().finishVotes);
    protected readonly saidYes = computed(() => this.votes().includes(this.view.session.myId()));
    protected readonly asker = computed(() =>
        this.view.players().find(player => !this.view.isMe(player) && this.votes().includes(player.id))
    );
    /** Nobody asked yet, so the question can go away again */
    protected readonly canPutOff = computed(() => !this.asker() && !this.saidYes());
    protected readonly toPaper = computed(() => toPaperWords(this.view.desk(), this.view.hasSeenLine()));

    protected readonly hasUnsentLine = computed(() => {
        const draft = this.draft();
        return !this.saidYes() && !!draft && !draft.sent && draft.key === this.view.session.deskKey();
    });

    protected readonly title = computed(() => {
        if (this.saidYes()) {
            return `${this.votes().length} of ${this.view.votesNeeded()} want to read`;
        }
        const asker = this.asker();
        return asker ? `${asker.name} wants to read the stories` : "Stop writing and read?";
    });

    protected vote(): void {
        this.view.closeDock();
        this.view.session.voteFinish();
    }
}
