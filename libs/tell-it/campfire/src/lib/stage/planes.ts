import { Lifetime } from "./lifetime";
import { isStill } from "./motion";
import { planFlight } from "./plane-flight";
import { PlanePose, planPlanes, restingPlace } from "./plane-places";
import { Seat } from "./seats";

/** Seen from above, nose up. Left wing, right wing, the fold between them, and the bright edges that catch the fire */
const PLANE = `<svg viewBox="-20 -26 40 52" aria-hidden="true"><path class="wl" d="M0 -25 L-18 19 L-4.5 13.5Z"/><path class="wr" d="M0 -25 L18 19 L4.5 13.5Z"/><path class="kl" d="M0 -25 L-4.5 13.5 L-.6 23Z"/><path class="kr" d="M0 -25 L4.5 13.5 L.6 23 L-.6 23Z"/><path class="el" d="M0 -25 L-18 19 L-14.6 17.6Z"/><path class="er" d="M0 -25 L18 19 L14.6 17.6Z"/></svg>`;
/** The light comes from here */
const FLAMES = { x: 180, y: 214 };
const BEHIND_FIRE = "22";
const BEFORE_FIRE = "45";

class Plane {
    readonly element = document.createElement("i");
    person?: string;
    index = 0;
    pose: PlanePose | null = null;
    /** Stops the flight that it is on */
    halt: (() => void) | null = null;
    private litWing = "";

    constructor() {
        this.element.className = "plane";
        this.element.innerHTML = PLANE;
    }

    put(pose: PlanePose): void {
        this.pose = pose;
        const { x, y, angle, roll, size } = pose;
        this.element.style.transform =
            `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(1)}deg) ` +
            `scale(${(size * roll).toFixed(3)}, ${size.toFixed(3)})`;
        this.lightWing(pose);
    }

    /** The wing that faces the fire is bright */
    private lightWing({ x, y, angle }: PlanePose): void {
        const turn = (angle * Math.PI) / 180;
        const isRight = Math.cos(turn) * (FLAMES.x - x) + Math.sin(turn) * (FLAMES.y - y) > 0;
        const wing = isRight ? "right" : "left";
        if (this.litWing !== wing) {
            this.litWing = wing;
            this.element.dataset["lit"] = wing;
        }
    }

    land(): void {
        this.halt?.();
        this.halt = null;
        this.element.style.zIndex = "";
        this.element.classList.remove("flying");
    }
}

/** The stories travel as paper planes. None is marked as mine: that would tell who writes on it */
export class Planes {
    private planes: Plane[] = [];

    constructor(
        private readonly camp: HTMLElement,
        private readonly seatOf: (person: string) => Seat | undefined,
        private readonly lifetime: Lifetime,
        private readonly onLand: (person: string) => void
    ) {}

    /** bornAt: where new stories come from. They fly from there */
    draw(counts: Record<string, number>, bornAt?: string): void {
        const { waiting, gone } = planPlanes(this.planes, counts);
        gone.forEach(plane => {
            plane.land();
            plane.element.remove();
        });
        this.planes = waiting.map(({ plane, person, index }) => {
            const here = plane ?? this.create(bornAt);
            this.move(here, person, index);
            return here;
        });
    }

    /** The people sit somewhere else now */
    follow(): void {
        for (const plane of this.planes) {
            if (plane.person !== undefined && !plane.halt && this.seatOf(plane.person)) {
                plane.put(this.placeOf(plane.person, plane.index));
            }
        }
    }

    placeOf(person: string, index: number): PlanePose {
        return restingPlace(this.seatOf(person), index);
    }

    private create(bornAt: string | undefined): Plane {
        const plane = new Plane();
        this.camp.append(plane.element);
        if (bornAt !== undefined) {
            plane.person = bornAt;
            plane.put(this.placeOf(bornAt, 0));
        }
        return plane;
    }

    private move(plane: Plane, person: string, index: number): void {
        const isOnItsWay = plane.halt !== null && plane.person === person;
        const travels = plane.person !== undefined && plane.person !== person;
        plane.person = person;
        plane.index = index;
        if (isOnItsWay) {
            return;
        }
        plane.land();
        if (plane.pose && travels && !isStill()) {
            this.fly(plane, plane.pose, person);
        } else {
            plane.put(this.placeOf(person, index));
        }
    }

    private fly(plane: Plane, from: PlanePose, person: string): void {
        const flight = planFlight(from, this.placeOf(person, plane.index));
        const start = performance.now();
        plane.element.classList.add("flying");
        const halt = this.lifetime.animate(now => {
            const k = Math.min(1, Math.max(0, now - start) / flight.ms);
            if (k === 1) {
                plane.land();
                plane.put(this.placeOf(person, plane.index));
                this.onLand(person);
                return false;
            }
            const { pose, behindFire } = flight.at(k);
            plane.put(pose);
            plane.element.style.zIndex = behindFire ? BEHIND_FIRE : BEFORE_FIRE;
            return true;
        });
        plane.halt = halt;
    }
}
