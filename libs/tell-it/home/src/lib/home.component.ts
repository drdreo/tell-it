import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from "@angular/core";
import { Router } from "@angular/router";
import { CampfireService, PLACE_KEYS } from "@tell-it/campfire";
import { GameSession, Profile } from "@tell-it/data-access";
import { Scenery } from "@tell-it/ui";
import { findRoomName, placeOf, roomNameFromLink } from "@tell-it/utils";
import { FireListComponent } from "./fire-list.component";
import { homePicture, randomLook } from "./home-picture";
import { RejoinComponent } from "./rejoin.component";
import { WelcomeComponent } from "./welcome.component";

/** Everything before one sits at a fire. Also what a link to a room shows to people without a seat there */
@Component({
    selector: "tell-it-home",
    template: `
        @if (seatElsewhere(); as room) {
            <tell-it-rejoin [room]="room" (goBack)="goBack(room)" (leave)="session.leave()" />
        } @else if (isPicking()) {
            <tell-it-fire-list (sitDown)="join($event)" (back)="isPicking.set(false)" />
        } @else {
            <tell-it-welcome
                [invitedTo]="invitedTo()"
                [look]="look()"
                (lookChange)="pick($event)"
                [(name)]="name"
                (sitDown)="join(invitedTo())"
                (lightFire)="join(null)"
                (pickFire)="isPicking.set(true)" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FireListComponent, RejoinComponent, WelcomeComponent]
})
export class HomeComponent {
    private readonly router = inject(Router);
    private readonly profile = inject(Profile);
    private readonly stage = inject(CampfireService);
    protected readonly session = inject(GameSession);

    /** From the address. The router gives undefined where there is none */
    readonly roomName = input("", { transform: (name?: string) => name ?? "" });

    protected readonly isPicking = signal(false);
    protected readonly name = signal(this.profile.name());
    protected readonly look = signal(this.profile.look() ?? randomLook());
    protected readonly invitedTo = computed(() => roomNameFromLink(this.roomName()));

    /** I came back without going to my room. While I am asking for a seat, the old one does not matter */
    protected readonly seatElsewhere = computed(() => {
        const isAsking = this.session.phase() === "joining";
        return isAsking || this.invitedTo() ? "" : (this.session.seat()?.room ?? "");
    });

    constructor() {
        const scenery = inject(Scenery);
        this.stage.setView("camp");
        this.stage.burn(1);
        this.stage.setProgress(0, false);
        effect(() => {
            const room = this.invitedTo();
            if (room) {
                scenery.visit(placeOf(room, null, PLACE_KEYS));
            } else {
                scenery.stay();
            }
        });
        effect(() => {
            this.stage.draw(homePicture(this.name(), this.look()));
            this.stage.drawPlanes({});
        });
    }

    protected pick(look: number): void {
        this.look.set(look);
        this.profile.pick(look);
        this.stage.pulse("me");
    }

    /** null: a new fire */
    protected join(room: string | null): void {
        this.profile.rename(this.name());
        this.profile.pick(this.look());
        const openRooms = (this.session.rooms() ?? []).map(({ roomId }) => roomId);
        this.session.join(room && findRoomName(room, openRooms), this.name(), this.look());
    }

    protected goBack(room: string): void {
        this.router.navigate(["/room", room]);
    }
}
