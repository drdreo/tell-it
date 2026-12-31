import { Forest, Moment } from "../forests/forest.types";
import { Lifetime } from "./lifetime";

/** Milliseconds between two of them */
const SHORTEST_WAIT = 8_000;
const WAIT_RANGE = 7_000;

/** Now and then something happens in the forest that has its own story */
export class Moments {
    private last = "";
    private busyUntil = 0;

    constructor(
        private readonly lifetime: Lifetime,
        /** The forest and its time of day, or nothing while nobody is to be disturbed */
        private readonly scenery: () => { forest: Forest; time: string } | null,
        private readonly world: HTMLElement
    ) {
        this.wait();
    }

    private wait(): void {
        this.lifetime.after(SHORTEST_WAIT + Math.random() * WAIT_RANGE, () => {
            const scenery = this.scenery();
            if (scenery && Date.now() > this.busyUntil) {
                this.happen(scenery.forest, scenery.time);
            }
            this.wait();
        });
    }

    /** Not the same twice in a row */
    private happen(forest: Forest, time: string): void {
        const fits = ([name, { times }]: [string, Moment]) => name !== this.last && (!times || times.includes(time));
        const possible = Object.entries(forest.moments).filter(fits);
        if (possible.length) {
            const [name, moment] = possible[Math.floor(Math.random() * possible.length)];
            this.last = name;
            this.busyUntil = Date.now() + moment.ms;
            moment.run(this.world);
        }
    }
}
