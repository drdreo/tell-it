import { Sitter } from "../figures/life/actor";
import { Life } from "../figures/life/life";
import { ForestKit } from "../forests/forest.types";
import { CampFit, CampPicture, CampfireStage, PlaceKey, SeatSide, StageView } from "../stage.types";
import type { Wildlife } from "../wildlife/wildlife";
import { Camera } from "./camera";
import { Drift } from "./drift";
import { Fire } from "./fire";
import { Journey, LoadForest } from "./journey";
import { Landscape } from "./landscape";
import { Lifetime } from "./lifetime";
import { Moments } from "./moments";
import { isStill, reducedMotion } from "./motion";
import { foldPage } from "./page-folding";
import { People } from "./people";
import { Planes } from "./planes";
import { buildScaffold } from "./scaffold";
import { seatOf } from "./seats";

/** Below this speed of the fire nothing else moves: somebody writes */
const CALM = 0.3;
const LONGEST_STEP = 0.05;
const STIR_BY_HAND = 22;
/** So many sparks at once make the fox look up, most of the time */
const LOUD = 14;
const STARTLES = 0.8;
/** This forest has other animals than the fox */
const WITHOUT_FOX: PlaceKey = "jungle";

type Stories = [counts: Record<string, number>, bornAt?: string];

/** Everything between the screen and the forest, from the moment it is put on the page until it is destroyed */
export class Stage implements CampfireStage {
    private readonly lifetime = new Lifetime();
    private readonly elements = buildScaffold();
    private readonly fire = new Fire(this.elements.fire);
    private readonly camera = new Camera(this.elements.world, this.elements.camp, () => this.onAim());
    private readonly people = new People(this.elements.camp, this.camera, this.lifetime, sitter => this.greet(sitter));
    private readonly planes = new Planes(
        this.elements.camp,
        person => this.people.seat(person),
        this.lifetime,
        person => this.pulse(person)
    );
    private readonly life = new Life({
        resting: () => isStill() || document.hidden || this.speed < CALM,
        still: isStill,
        listening: () => this.view === "sky",
        witching: () => this.landscape.isEerie,
        flick: () => this.fire.flick
    });
    private readonly landscape = new Landscape(this.elements, this.kit(), this.lifetime, layers => {
        this.camera.layers = layers;
        this.camera.aim(true);
    });
    private readonly journey: Journey;
    private wildlife: Wildlife | null = null;

    private view: StageView = "camp";
    /** As somebody asked for it, also while everything stands still */
    private speed = 1;
    private isMoving = false;
    private isRepainting = false;
    private last = 0;
    /** Pages that are being folded. The plane that they become must not lie there before */
    private folding = 0;
    private waitingStories: Stories | null = null;

    constructor(host: HTMLElement, loadForest: LoadForest) {
        const { lifetime, elements } = this;
        this.journey = new Journey(
            loadForest,
            {
                setDark: dark => elements.world.classList.toggle("away", dark),
                show: (place, file) => this.landscape.show(place, file)
            },
            lifetime
        );
        host.append(elements.world);

        new Drift(elements.world, lifetime, () => this.speed >= 1 && !isStill());
        new Moments(lifetime, () => this.quietScenery(), elements.world);
        lifetime.listen(elements.hearth, "click", () => this.stir(STIR_BY_HAND));
        lifetime.listen(window, "resize", () => this.camera.aim(true));
        lifetime.listen(window, "scroll", () => this.followScroll());
        lifetime.listen(document, "visibilitychange", () => this.onVisibility());
        lifetime.listen(reducedMotion(), "change", () => this.onStillness());
        // Name tags have another width with the right letters
        document.fonts?.ready.then(() => !lifetime.isOver && this.camera.aim(true));
        void this.inviteFox();
        this.followScroll();
        this.onVisibility();
    }

    travel(place: PlaceKey): void {
        this.journey.travel(place);
    }

    setView(view: StageView): void {
        this.view = view;
        this.elements.world.dataset["view"] = view;
        this.followScroll();
    }

    setSlot(slot: HTMLElement | null, fit: CampFit): void {
        this.camera.setSlot(slot, fit);
    }

    draw(picture: CampPicture): void {
        this.fire.want = picture.fire;
        this.people.draw(picture);
        this.planes.follow();
        this.life.sync(this.people.sitters());
        if (isStill()) {
            this.fire.settle();
        }
    }

    seatSide(index: number, count: number): SeatSide {
        return seatOf(index, count).side;
    }

    drawPlanes(counts: Record<string, number>, bornAt?: string): void {
        if (this.folding) {
            this.waitingStories = [counts, bornAt ?? this.waitingStories?.[1]];
        } else {
            this.planes.draw(counts, bornAt);
        }
    }

    async foldPage(text: string, from: DOMRect): Promise<void> {
        const me = this.people.myId();
        if (me === undefined) {
            return;
        }
        this.folding++;
        await foldPage(text, from, this.planes.placeOf(me, 0), this.camera, this.lifetime);
        this.folding--;
        if (!this.folding && this.waitingStories && !this.lifetime.isOver) {
            this.planes.draw(...this.waitingStories);
            this.waitingStories = null;
        }
    }

    burn(speed: number): void {
        this.speed = speed;
        this.fire.speed = isStill() ? 0 : speed;
        this.elements.world.classList.toggle("calm", speed < CALM);
        if (this.fire.speed) {
            this.move();
            this.life.wake();
        } else {
            this.paintStillFire();
        }
    }

    stir(sparks = 10): void {
        if (!this.mayMove()) {
            return;
        }
        this.fire.stir(sparks);
        if (sparks > LOUD && Math.random() < STARTLES) {
            this.wildlife?.startle();
        }
    }

    pulse(id: string): void {
        this.people.pulse(id);
    }

    setProgress(lines: number, over: boolean): void {
        this.landscape.setProgress(lines, over);
    }

    destroy(): void {
        this.lifetime.end();
        this.life.stop();
        this.camera.stop();
        this.landscape.leave();
        this.wildlife?.remove();
        this.elements.world.remove();
    }

    private kit(): ForestKit {
        const { world, camp } = this.elements;
        return {
            world,
            camp,
            cam: this.camera,
            fire: this.fire,
            still: isStill,
            people: () => this.others(),
            rebuild: () => this.landscape.rebuild(),
            gust: strength => this.fire.blow(strength)
        };
    }

    private others(): { x: number; y: number; s: number }[] {
        return Array.from(this.people.sitters())
            .filter(sitter => !sitter.me)
            .map(({ seat }) => ({ x: seat.x, y: seat.y, s: seat.scale }));
    }

    private greet(sitter: Sitter): void {
        this.life.greet(sitter);
    }

    private mayMove(): boolean {
        return this.fire.speed > 0 && !document.hidden && !this.lifetime.isOver;
    }

    /** One clock for the fire, the forest and the fox */
    private move(): void {
        if (this.isMoving || !this.mayMove()) {
            return;
        }
        this.isMoving = true;
        this.last = performance.now();
        this.lifetime.animate(now => {
            this.isMoving = this.mayMove();
            if (this.isMoving) {
                this.step(Math.max(0, Math.min(LONGEST_STEP, (now - this.last) / 1000)));
                this.last = now;
            }
            return this.isMoving;
        });
    }

    private step(dt: number): void {
        const { fire } = this;
        fire.paint(dt * fire.speed);
        if (fire.flicker(dt)) {
            this.elements.world.style.setProperty("--flick", String(fire.flick));
        }
        this.landscape.step(dt);
        if (this.elements.world.dataset["scene"] !== WITHOUT_FOX) {
            this.wildlife?.step(dt, fire.speed < 1);
        }
    }

    private paintStillFire(): void {
        if (isStill()) {
            this.fire.settle();
        } else {
            this.fire.paint(0);
        }
    }

    private onAim(): void {
        this.people.keepTagsOnScreen();
        if (this.fire.fitTo(this.camera.s) && !this.isMoving) {
            this.paintStillFire();
        }
        this.repaintStill();
    }

    /** Nothing moves, but the camera or the size of the page did. Waits until the forest noticed it too */
    private repaintStill(): void {
        if (this.isMoving || this.isRepainting) {
            return;
        }
        this.isRepainting = true;
        let pictures = 0;
        this.lifetime.animate(() => {
            this.isRepainting = pictures++ < 1;
            if (!this.isRepainting && !this.isMoving) {
                this.landscape.repaint();
            }
            return this.isRepainting;
        });
    }

    /** The camp is a part of the page, except when the stories are read: then the page scrolls before the sky */
    private followScroll(): void {
        const y = this.view === "sky" ? 0 : -scrollY;
        this.elements.wrap.style.transform = `translateY(${y}px)`;
    }

    private onVisibility(): void {
        this.elements.world.classList.toggle("asleep", document.hidden);
        if (!document.hidden) {
            this.burn(this.speed);
        }
    }

    /** Somebody turned reduced motion on or off */
    private onStillness(): void {
        this.people.drawAgain();
        this.life.sync(this.people.sitters());
        this.burn(this.speed);
        if (isStill()) {
            this.landscape.standStill();
            this.wildlife?.sitStill();
        }
    }

    private quietScenery() {
        const { forest, timeKey } = this.landscape;
        const isBusy = !this.mayMove() || this.view === "write";
        return forest && !isBusy ? { forest, time: timeKey } : null;
    }

    /** The camp is complete without the fox, so it may come later or not at all */
    private async inviteFox(): Promise<void> {
        const file = await import("../wildlife/wildlife").catch(() => null);
        if (!file || this.lifetime.isOver) {
            return;
        }
        this.wildlife = new file.Wildlife(this.elements.camp, this.camera, this.fire);
        if (isStill()) {
            this.wildlife.sitStill();
        }
    }
}
