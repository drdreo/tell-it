import { PATH, sizeAt } from "./clearing";
import { Foot, FootSteps, newFeet } from "./fox-feet";
import { POSE_KEYS, PoseKey, PoseName, PoseValues, REST, poseValues } from "./fox-poses";
import { CIRCLE, DEGREE, DEPTH, clamp, mix, ramp } from "./numbers";
import { Point } from "./shapes";

/** A fox is about 100 units long from nose to tail */
const TRUNK = 29;
const GRAVITY = 270;
const QUICK_PARTS = new Set<PoseKey>(["lid", "jaw", "earN", "earF", "look", "shine"]);

/** One piece of the tail: its angles and how fast they change. h: sideways */
interface TailPiece {
    e: number;
    ev: number;
    h: number;
    hv: number;
}

/** A foot that scratches instead of standing. at: forward, sideways, height, angle */
export interface FreeFoot {
    foot: Foot;
    speed: number;
    at(): [number, number, number, number];
}

const forPoses = (value: (key: PoseKey) => number) =>
    Object.fromEntries(POSE_KEYS.map(key => [key, value(key)])) as PoseValues;

/**
 * The body of the fox. It has units of its own: 0 is the ground, up is negative on the screen, and everything is a
 * point in space (forward, up, sideways), so that it can turn on the spot.
 */
export class Fox {
    /** Camp units */
    x = 100;
    y = PATH;
    /** 0 looks right, 180 left, 90 at us */
    yaw = 0;
    yawSpeed = 0;
    yawGoal = 0;
    speed = 0;
    speedGoal = 0;
    leaping = false;
    /** In a leap: speed upwards, height, and 0 to 1 how far it comes down */
    rise = 0;
    air = 0;
    fall = 0;
    /** The beat of the steps, one round per 1 */
    beat = 0.6;
    /** 0 walks, 1 trots */
    gait = 0;
    /** Its clock in seconds */
    time = 0;
    free: FreeFoot | null = null;
    /** Where the head was in the last picture */
    head: Point = [0, 0];
    breath = 0;
    /** How fast it changes to another pose */
    quick = 6.5;
    push = 0;

    poseName: PoseName = "stand";
    readonly now = forPoses(key => REST[key]);
    readonly pull = forPoses(() => 0);
    goal: PoseValues = { ...REST };
    readonly feet = newFeet();
    readonly tail: TailPiece[] = Array.from({ length: 7 }, () => ({ e: -30, ev: 0, h: 0, hv: 0 }));

    private readonly steps = new FootSteps(this);

    /** From fox units to camp units */
    get scale(): number {
        return sizeAt(this.y);
    }

    /** 1 looks right, -1 left, 0 at us */
    get face(): number {
        return Math.cos(this.yaw * DEGREE);
    }

    pose(name: PoseName, extra: Partial<PoseValues> = {}): void {
        this.goal = { ...REST, ...poseValues(name), ...extra };
        this.poseName = name;
    }

    /** Takes the pose at once */
    snap(): void {
        for (const key of POSE_KEYS) {
            this.now[key] = this.goal[key];
            this.pull[key] = 0;
        }
        this.steps.standStill();
        for (let i = 0; i < 160; i++) {
            this.swingTail(1 / 60);
        }
    }

    /** From the body (forward, sideways) to the ground */
    toGround(forward: number, sideways: number, yaw = this.yaw): Point {
        const c = Math.cos(yaw * DEGREE);
        const s = Math.sin(yaw * DEGREE);
        return [forward * c - sideways * s, forward * s + sideways * c];
    }

    /** From hip to shoulder, as long as it looks from above */
    get length(): number {
        return TRUNK * Math.cos(Math.asin(clamp((this.now.sh - this.now.hip) / TRUNK, -0.95, 0.95)));
    }

    /** One moment of life */
    step(dt: number): void {
        this.time += dt;
        this.followPose(dt);
        if (this.leaping) {
            this.flyOn(dt);
        }
        this.speedUp(dt);
        this.turnOn(dt);
        const [dx, dz] = this.toGround(this.speed * dt, 0);
        const size = this.scale;
        this.x += dx * size;
        this.y += dz * size * DEPTH;
        this.steps.step(dt, dx, dz);
        this.swingTail(dt);
        const deepAsleep = this.now.lid > 0.8 && this.poseName === "curl";
        this.breath += dt * (deepAsleep ? 1.5 : 2.4 + this.gait * 6);
    }

    private followPose(dt: number): void {
        for (const key of POSE_KEYS) {
            const s = QUICK_PARTS.has(key) ? Math.max(this.quick, 11) : this.quick;
            this.pull[key] += ((this.goal[key] - this.now[key]) * s * s - this.pull[key] * 2 * s) * dt;
            this.now[key] += this.pull[key] * dt;
        }
    }

    private flyOn(dt: number): void {
        this.rise -= GRAVITY * dt;
        this.air += this.rise * dt;
        this.fall = ramp(40, -60, this.rise);
        if (this.air <= 0) {
            this.air = 0;
            this.leaping = false;
            this.speed *= 0.25;
            this.speedGoal = 0;
        }
    }

    private speedUp(dt: number): void {
        const most = this.speedGoal > 60 ? 190 : 85;
        const change = clamp(this.speedGoal - this.speed, -most * 1.3 * dt, most * dt);
        this.speed += change;
        this.push += (change / dt - this.push) * Math.min(1, dt * 7);
        this.gait += ((this.speed > 58 ? 1 : 0) - this.gait) * Math.min(1, dt * 6);
    }

    private turnOn(dt: number): void {
        const k = 6.2;
        this.yawSpeed += ((this.yawGoal - this.yaw) * k * k - this.yawSpeed * 2 * k) * dt;
        this.yaw += this.yawSpeed * dt;
    }

    /** Each piece follows the one before it, later and later */
    private swingTail(dt: number): void {
        const { now, time, beat, gait } = this;
        const moving = this.speed > 4;
        const sway = moving ? Math.sin(beat * CIRCLE) * mix(9, 5, gait) : Math.sin(time * 1.1) * 2.5 * (1 - now.lid);
        const hop = moving ? Math.sin(beat * CIRCLE * 2 + 0.6) * mix(1.5, 4, gait) : Math.sin(time * 0.8) * 1.6;
        let e = now.tail + hop - this.push * 0.12;
        let h = now.tailH + sway - this.yawSpeed * 0.1;
        this.tail.forEach((s, i) => {
            const goalE = i ? e + now.tailC : e;
            const goalH = i ? h + now.tailHC : h;
            const stiff = 240 - i * 22;
            const damp = 19 - i * 1.1;
            s.ev += ((goalE - s.e) * stiff - s.ev * damp) * dt;
            s.e += s.ev * dt;
            s.hv += ((goalH - s.h) * stiff - s.hv * damp) * dt;
            s.h += s.hv * dt;
            e = s.e;
            h = s.h;
        });
    }
}
