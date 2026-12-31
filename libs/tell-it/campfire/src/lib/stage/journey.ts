import { CreateForest } from "../forests/forest.types";
import { PlaceKey } from "../stage.types";
import { Lifetime } from "./lifetime";
import { isStill } from "./motion";

/** What a file in the folder of the forests gives */
export interface ForestFile {
    createForest: CreateForest;
    styles: string;
}

export type LoadForest = (place: PlaceKey) => Promise<ForestFile>;

/** It gets dark for this long, then the other forest is there. As in the stylesheet */
const DARK = 380;
/** Without a connection it tries again by itself after these times, and as soon as there is one */
const RETRIES = [2_000, 8_000, 30_000];

export interface Sight {
    /** The landscape can be seen, or it is dark */
    setDark(dark: boolean): void;
    show(place: PlaceKey, file: ForestFile): void;
}

/** The way from one forest to the next. Forests are loaded when somebody travels there. The last call wins */
export class Journey {
    private goal: PlaceKey | null = null;
    private present: PlaceKey | null = null;
    private timer = 0;
    private failures = 0;

    constructor(
        private readonly load: LoadForest,
        private readonly sight: Sight,
        private readonly lifetime: Lifetime
    ) {
        lifetime.listen(window, "online", () => this.tryAgain());
    }

    travel(place: PlaceKey): void {
        if (place !== this.goal) {
            this.goal = place;
            this.failures = 0;
            this.setOff(place);
        } else if (this.failures > 0) {
            this.tryAgain();
        }
    }

    private tryAgain(): void {
        if (this.goal && this.failures > 0) {
            this.setOff(this.goal);
        }
    }

    private setOff(place: PlaceKey): void {
        this.lifetime.cancel(this.timer);
        if (this.present) {
            // It may be dark because somebody was about to leave for another forest
            this.sight.setDark(false);
        }
        if (place === this.present) {
            return;
        }
        this.load(place).then(
            file => this.isStillGoal(place) && this.leaveFor(place, file),
            () => this.isStillGoal(place) && this.stay()
        );
    }

    private isStillGoal(place: PlaceKey): boolean {
        return place === this.goal && place !== this.present && !this.lifetime.isOver;
    }

    private leaveFor(place: PlaceKey, file: ForestFile): void {
        const arrive = () => {
            this.present = place;
            this.failures = 0;
            this.sight.show(place, file);
            this.sight.setDark(false);
        };
        this.lifetime.cancel(this.timer);
        if (!this.present || isStill()) {
            arrive();
            return;
        }
        this.sight.setDark(true);
        this.timer = this.lifetime.after(DARK, arrive);
    }

    /** The file did not come. The present forest stays */
    private stay(): void {
        const wait = RETRIES[this.failures++];
        this.lifetime.cancel(this.timer);
        if (wait) {
            this.timer = this.lifetime.after(wait, () => this.tryAgain());
        }
    }
}
