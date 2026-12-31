import type { Fox } from "./fox";
import { DEGREE, clamp, ease, mix, ramp } from "./numbers";
import { Point } from "./shapes";

/** down: stands. swing: a step of the walk. step: a single step to where it belongs. air: in a leap. free: scratches */
type FootMode = "down" | "swing" | "step" | "air" | "free";

export interface Foot {
    readonly hind: boolean;
    readonly side: 1 | -1;
    /** Its turn in one round of the steps */
    readonly walk: number;
    readonly trot: number;
    /** On the ground, from the middle of the body, and above it */
    x: number;
    z: number;
    height: number;
    angle: number;
    mode: FootMode;
    beat: number;
    /** 0 to 1: how far the step is, and where it began */
    progress: number;
    from: { x: number; z: number; height: number };
    seconds: number;
    /** A step of the walk that began late */
    late: number;
    swing: number;
}

export function newFeet(): Foot[] {
    const foot = (hind: boolean, side: 1 | -1, walk: number, trot: number): Foot => ({
        hind,
        side,
        walk,
        trot,
        x: 0,
        z: 0,
        height: 0,
        angle: 8,
        mode: "down",
        beat: 1,
        progress: 0,
        from: { x: 0, z: 0, height: 0 },
        seconds: 0,
        late: 0,
        swing: 0
    });
    return [foot(true, 1, 0, 0), foot(false, 1, 0.25, 0.5), foot(true, -1, 0.5, 0.5), foot(false, -1, 0.75, 1)];
}

/** What all four feet need to know about this moment */
interface Walk {
    dt: number;
    dx: number;
    dz: number;
    moving: boolean;
    /** Direction on the ground */
    ux: number;
    uz: number;
    stride: number;
    /** Which part of a round a foot stands */
    duty: number;
}

/** A foot on the ground stays where it is until it is its turn to step */
export class FootSteps {
    private busy = 0;

    constructor(private readonly fox: Fox) {}

    standStill(): void {
        for (const foot of this.fox.feet) {
            [foot.x, foot.z] = this.home(foot);
            foot.height = 0;
            foot.angle = this.restAngle(foot);
            foot.mode = "down";
        }
    }

    step(dt: number, dx: number, dz: number): void {
        const { fox } = this;
        const speed = Math.hypot(dx, dz) / dt;
        const moving = speed > 3;
        const walk: Walk = {
            dt,
            dx,
            dz,
            moving,
            ux: moving ? dx / dt / speed : 0,
            uz: moving ? dz / dt / speed : 0,
            stride: mix(mix(20, 40, clamp(speed / 40)), 62, fox.gait),
            duty: mix(0.66, 0.43, fox.gait)
        };
        if (moving) {
            fox.beat += (speed * dt) / walk.stride;
        }
        this.busy = fox.feet.filter(foot => foot.mode === "step").length;
        // The foot that is most out of place goes first
        const order = moving ? fox.feet : fox.feet.slice().sort((a, b) => this.offPlace(b) - this.offPlace(a));
        order.forEach(foot => this.moveFoot(foot, walk));
    }

    private moveFoot(foot: Foot, walk: Walk): void {
        foot.x -= walk.dx;
        foot.z -= walk.dz;
        if (this.fox.leaping) {
            this.tuckUp(foot, walk.dt);
            return;
        }
        if (foot.mode === "air") {
            this.beginStep(foot, 0.16, 0.35);
        }
        if (this.fox.free?.foot === foot) {
            this.moveFree(foot, walk.dt);
            return;
        }
        if (foot.mode === "free") {
            this.beginStep(foot, 0.3);
        }
        const home = this.home(foot);
        this.walkOn(foot, walk, home);
        this.correct(foot, walk, home);
        if (foot.mode === "step") {
            this.stepOn(foot, walk, home);
        }
        this.turnFoot(foot, walk, home);
    }

    /** Where the foot belongs below the body */
    private home(foot: Foot): Point {
        const p = this.fox.now;
        const half = this.fox.length / 2;
        const curled = 1 - 0.45 * clamp(p.bend / 200);
        const along = foot.hind
            ? -half - 2.6 + p.hind - foot.side * 2.6 * p.stag
            : half - 3.6 + p.front - foot.side * 1.7 * p.stag;
        return this.fox.toGround(p.ox + along * curled, foot.side * (foot.hind ? 3 : 2.7) + p.fold * this.fox.face);
    }

    private restAngle(foot: Foot): number {
        return foot.hind ? mix(14, 86, this.fox.now.flat) : mix(9, 78, this.fox.now.tuck);
    }

    private offPlace(foot: Foot): number {
        const [x, z] = this.home(foot);
        return Math.hypot(foot.x - x, foot.z - z);
    }

    private beginStep(foot: Foot, seconds: number, progress = 0): void {
        foot.mode = "step";
        foot.progress = progress;
        foot.seconds = seconds;
        foot.from = { x: foot.x, z: foot.z, height: foot.height };
    }

    /** In the air the legs belong to the body */
    private tuckUp(foot: Foot, dt: number): void {
        const { fall, air, now } = this.fox;
        const along = foot.hind ? mix(-26, -9, fall) : mix(18, 21, fall);
        const [x, z] = this.fox.toGround(now.ox + along, foot.side * 2.7);
        const k = Math.min(1, dt * 16);
        foot.x += (x - foot.x) * k;
        foot.z += (z - foot.z) * k;
        foot.height = Math.max(0, air + (foot.hind ? mix(-2, 9, fall) : mix(9, 2, fall)));
        foot.angle += ((foot.hind ? -40 : mix(-55, 10, fall)) - foot.angle) * k;
        foot.mode = "air";
    }

    private moveFree(foot: Foot, dt: number): void {
        const free = this.fox.free;
        if (!free) {
            return;
        }
        const [x, z, height, angle] = free.at();
        const k = Math.min(1, dt * free.speed);
        foot.x += (x - foot.x) * k;
        foot.z += (z - foot.z) * k;
        foot.height += (height - foot.height) * k;
        foot.angle += (angle - foot.angle) * k;
        foot.mode = "free";
    }

    private walkOn(foot: Foot, walk: Walk, [homeX, homeZ]: Point): void {
        const { duty, moving, stride } = walk;
        const { gait, beat } = this.fox;
        const was = foot.beat;
        const b = (foot.beat = (((beat + mix(foot.walk, foot.trot, gait)) % 1) + 1) % 1);
        const swung = (b - duty) / (1 - duty);
        if (moving && foot.mode === "down" && b >= duty && (was < duty || swung < 0.5)) {
            foot.mode = "swing";
            foot.from = { x: foot.x, z: foot.z, height: 0 };
            foot.late = clamp(swung, 0, 0.6);
        }
        if (foot.mode !== "swing") {
            return;
        }
        if (!moving) {
            this.beginStep(foot, 0.24);
            this.busy++;
        } else if (b < duty) {
            foot.mode = "down";
            foot.height = 0;
        } else {
            const u = clamp((swung - foot.late) / (1 - foot.late));
            const left = (1 - b) * stride + (duty * stride) / 2;
            const w = mix(u, ease(u), 0.75);
            const lift = mix(foot.hind ? 3.4 : 4.4, foot.hind ? 6.5 : 8, gait);
            foot.from.x -= walk.dx;
            foot.from.z -= walk.dz;
            foot.x = mix(foot.from.x, homeX + walk.ux * left, w);
            foot.z = mix(foot.from.z, homeZ + walk.uz * left, w);
            foot.height = lift * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.15);
            foot.swing = u;
        }
    }

    /** A foot that got out of place takes a single step */
    private correct(foot: Foot, walk: Walk, [homeX, homeZ]: Point): void {
        const { fox } = this;
        const lying = fox.now.flat > 0.15;
        const spinning = Math.abs(fox.yawSpeed) > 40;
        if (
            foot.mode === "down" &&
            !walk.moving &&
            Math.hypot(foot.x - homeX, foot.z - homeZ) > 1.3 &&
            this.busy < (spinning || lying ? 2 : 1)
        ) {
            this.beginStep(foot, spinning ? 0.13 : lying ? 0.2 : 0.26);
            this.busy++;
        }
        // When it sets off, a foot can be left behind: then it hurries after the body
        const behind = (homeX - foot.x) * walk.ux + (homeZ - foot.z) * walk.uz;
        if (foot.mode === "down" && walk.moving && behind > (walk.duty * walk.stride) / 2 + 3.5) {
            this.beginStep(foot, mix(0.24, 0.14, fox.gait));
        }
    }

    private stepOn(foot: Foot, walk: Walk, [homeX, homeZ]: Point): void {
        const ahead = walk.moving ? (walk.duty * walk.stride) / 2 : 0;
        const { from } = foot;
        foot.progress = Math.min(1, foot.progress + walk.dt / foot.seconds);
        from.x -= walk.dx;
        from.z -= walk.dz;
        const w = ease(foot.progress);
        const far = clamp(Math.hypot(from.x - homeX, from.z - homeZ) / 5, 0.3, 1);
        foot.x = mix(from.x, homeX + walk.ux * ahead, w);
        foot.z = mix(from.z, homeZ + walk.uz * ahead, w);
        foot.height = from.height * (1 - w) + 2.6 * Math.sin(Math.PI * foot.progress) * far;
        if (foot.progress >= 1) {
            foot.mode = "down";
            foot.height = 0;
        }
    }

    /** The last bone rolls over the toes, folds back in the air and reaches forward before it lands */
    private turnFoot(foot: Foot, walk: Walk, [homeX, homeZ]: Point): void {
        const { fox } = this;
        const run = fox.gait;
        let angle = this.restAngle(foot);
        if (foot.mode === "swing") {
            const u = foot.swing;
            angle = foot.hind
                ? mix(-34 - 14 * run, 30, ramp(0.15, 0.95, u)) - 16 * Math.sin(Math.PI * clamp(u * 1.5))
                : mix(-28 - 60 * ramp(0, 0.32, u) * mix(0.75, 1, run), 14, ramp(0.38, 0.95, u));
        } else if (foot.mode === "step") {
            angle -= 34 * Math.sin(Math.PI * foot.progress) * (1 - fox.now.flat * 0.8);
        } else if (walk.moving) {
            const forward = (foot.x - homeX) * fox.face + (foot.z - homeZ) * Math.sin(fox.yaw * DEGREE);
            angle += forward > 0 ? forward * 0.9 : forward * (foot.hind ? 2.6 : 2.4);
        }
        foot.angle += (angle - foot.angle) * Math.min(1, walk.dt * mix(22, 42, run));
    }
}
