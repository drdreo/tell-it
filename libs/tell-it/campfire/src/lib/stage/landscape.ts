import { Forest, ForestKit } from "../forests/forest.types";
import { PlaceKey } from "../stage.types";
import { timeOfDay } from "./day";
import { ForestFile } from "./journey";
import { Lifetime } from "./lifetime";
import { isStill } from "./motion";

/** The clock of a forest starts here, so that a still picture is not the very first one */
const FIRST_PICTURE = 3;
/** How long a sudden change of the time of day keeps the slow transitions off */
const JUMP = 60;

const EERIE = "witching";

export interface Ground {
    world: HTMLElement;
    back: HTMLElement;
    floor: HTMLElement;
    fore: HTMLElement;
}

/** The forest that is shown, and the time of day in it */
export class Landscape {
    forest: Forest | null = null;

    private readonly styles = document.createElement("style");
    private time = 0;
    private lines = 0;
    private isOver = false;
    private t = FIRST_PICTURE;

    constructor(
        private readonly ground: Ground,
        private readonly kit: ForestKit,
        private readonly lifetime: Lifetime,
        /** There are other layers now */
        private readonly onChange: (layers: HTMLElement[]) => void
    ) {
        ground.world.prepend(this.styles);
    }

    show(place: PlaceKey, file: ForestFile): void {
        this.forest?.leave?.();
        this.ground.world.dataset["scene"] = place;
        this.styles.textContent = file.styles;
        this.build(file.createForest(this.kit));
    }

    /** The same forest with new drawings */
    rebuild(): void {
        if (this.forest) {
            this.forest.leave?.();
            this.build(this.forest);
        }
    }

    private build(forest: Forest): void {
        const { world, back, floor, fore } = this.ground;
        this.forest = forest;
        back.innerHTML = forest.back();
        floor.innerHTML = forest.floor();
        fore.innerHTML = forest.fore?.() ?? "";
        forest.enter?.(world);
        this.setTime(this.wantedTime(forest), true);
        this.onChange(Array.from(world.querySelectorAll<HTMLElement>(".layer")));
    }

    /** The day moves on with the lines of the round */
    setProgress(lines: number, over: boolean): void {
        this.lines = lines;
        this.isOver = over;
        if (this.forest) {
            const time = this.wantedTime(this.forest);
            if (time !== this.time) {
                this.setTime(time, false);
            }
        }
    }

    get timeKey(): string {
        return this.forest?.times[this.time].key ?? "";
    }

    get isEerie(): boolean {
        return this.ground.world.dataset["mood"] === EERIE;
    }

    step(dt: number): void {
        this.t += dt;
        this.forest?.frame?.(dt, this.t);
    }

    standStill(): void {
        this.forest?.frame?.(0, FIRST_PICTURE);
    }

    /** The present picture once more */
    repaint(): void {
        this.forest?.frame?.(0, isStill() ? FIRST_PICTURE : this.t);
    }

    private wantedTime(forest: Forest): number {
        return timeOfDay(this.lines, this.isOver, forest.times.length);
    }

    private setTime(time: number, jump: boolean): void {
        const { forest } = this;
        const { world } = this.ground;
        if (!forest) {
            return;
        }
        const count = forest.times.length;
        this.time = time;
        world.classList.toggle("timejump", jump);
        world.dataset["time"] = forest.times[time].key;
        world.dataset["mood"] = count > 2 && time === count - 2 ? EERIE : "calm";
        forest.time?.(time, jump);
        if (isStill()) {
            this.standStill();
        }
        if (jump) {
            this.lifetime.after(JUMP, () => world.classList.remove("timejump"));
        }
    }

    leave(): void {
        this.forest?.leave?.();
        this.forest = null;
    }
}
