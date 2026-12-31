import { PATH, SPOTS, isFireAhead } from "./clearing";
import type { Fox } from "./fox";
import { PoseKey, PoseName, PoseValues, poseValues } from "./fox-poses";
import { DEGREE, DEPTH, between, clamp, pick } from "./numbers";
import { Point } from "./shapes";

/** Every generator is a small scene. It yields what it waits for: seconds, or until something is true */
type Wait = number | (() => boolean);
type Scene = Generator<Wait, void>;

/** left and right edge of the screen in camp units */
export type VisibleGround = () => [left: number, right: number];

type FoxState = "away" | "up" | "sit" | "lie" | "asleep";
type Way = "walk" | "trot" | "sneak" | "sniff";
type Act = "look" | "sniff" | "sit" | "scratch" | "yawn" | "pounce" | "sleep" | "cross";
type Look = "fire" | "players" | "around" | "sparks";
/** The edge of the screen where it comes and goes */
type Edge = 0 | 1;

const TOP_SPEED: Record<Way, number> = { walk: 33, trot: 112, sneak: 17, sniff: 15 };
const WHEN_UP: Act[] = ["sniff", "sit", "look", "pounce", "cross", "sit"];
const WHEN_DOWN: Act[] = ["sit", "scratch", "yawn", "sleep", "sit"];
const LOOK_KEYS: PoseKey[] = ["look", "nod", "tilt", "earN", "earF", "shine"];
/** Seconds until the fox comes for the first time */
const FIRST_VISIT = 2.5;

/** What the fox does all evening */
export class FoxMind {
    state: FoxState = "away";
    /** Somebody writes or reads: it stays where it is and is quiet */
    calm = false;

    private scene: Scene;
    private seconds = 0;
    private until: (() => boolean) | null = null;
    private edge: Edge = 0;
    private visits = 0;
    /** Seconds since somebody cared about it */
    private idle = 0;
    private taps = 0;
    private lastTap = -99;
    private nextBlink = 3;
    private nextTwitch = 5;

    constructor(
        private readonly fox: Fox,
        private readonly ground: VisibleGround
    ) {
        this.scene = this.life(FIRST_VISIT);
    }

    tick(dt: number): void {
        this.idle += dt;
        this.seconds -= dt;
        for (let i = 0; i < 6 && (this.until ? this.until() : this.seconds <= 0); i++) {
            this.until = null;
            const { value, done } = this.scene.next();
            if (done) {
                this.play(this.life());
                break;
            }
            if (typeof value === "function") {
                this.until = value;
            } else {
                this.seconds = value;
            }
        }
        if (this.state !== "away") {
            this.blinkAndTwitch(dt);
            this.fox.step(dt);
        }
    }

    /** Somebody tapped it */
    poke(): void {
        if (this.state === "away") {
            return;
        }
        if (this.fox.time - this.lastTap > 12) {
            this.taps = 0;
        }
        this.lastTap = this.fox.time;
        this.idle = 0;
        this.play(this.tapped());
    }

    /** A gust in the fire makes it look up */
    startle(): void {
        this.idle = 0;
        const [left, right] = this.ground();
        if (this.state !== "away" && this.fox.x > left + 30 && this.fox.x < right - 30) {
            this.play(this.startled());
        }
    }

    private play(scene: Scene): void {
        this.scene = scene;
        this.seconds = 0;
        this.until = null;
    }

    private blinkAndTwitch(dt: number): void {
        const { goal, pull } = this.fox;
        this.nextBlink -= dt;
        if (this.nextBlink < 0) {
            this.nextBlink = Math.random() < 0.2 ? 0.25 : between(2, 5.5);
            if (goal.lid < 0.3) {
                pull.lid = 26;
            }
        }
        this.nextTwitch -= dt;
        if (this.nextTwitch < 0) {
            this.nextTwitch = between(2, 7);
            pull[pick(["earN", "earF"] as const)] += pick([-260, 320, 320]);
        }
    }

    /* ---------- small things ---------- */

    private pose(name: PoseName, extra: Partial<PoseValues> = {}, quick = 6): void {
        this.fox.pose(name, extra);
        this.fox.quick = quick;
    }

    private get face(): 1 | -1 {
        return Math.cos(this.fox.yaw * DEGREE) >= 0 ? 1 : -1;
    }

    private get isFireAhead(): boolean {
        return isFireAhead(this.fox.x, this.face);
    }

    /** Outside of the screen */
    private home(edge: Edge): number {
        return this.ground()[edge] + (edge ? 34 : -34);
    }

    /** A nice place on the right or on the left that is on the screen */
    private spot(right: boolean): Point {
        const [left, end] = this.ground();
        const visible = SPOTS.filter(([x]) => x > 180 === right && x > left + 60 && x < end - 60);
        return visible.length ? pick(visible) : SPOTS[right ? 1 : 0];
    }

    /* ---------- moving ---------- */

    private *turn(yaw: number): Scene {
        const { fox } = this;
        if (Math.abs(fox.yaw - yaw) < 60) {
            fox.yawGoal = yaw;
            return;
        }
        const pose = fox.poseName;
        fox.goal.look = 55;
        yield 0.16;
        fox.yawGoal = yaw;
        fox.goal.look = 25;
        yield () => Math.abs(fox.yaw - yaw) < 18;
        fox.goal.look = poseValues(pose).look ?? 0;
        yield 0.12;
    }

    /** Walks there and stops in time. x and y are camp units */
    private *go(x: number, y = PATH, way: Way = "walk"): Scene {
        const { fox } = this;
        const left = x <= fox.x;
        const straight = left ? 180 : 0;
        yield* this.turn(straight);
        this.state = "up";
        this.pose(way, way === "sniff" ? { hip: 28.4, sh: 25, front: 0 } : {});
        fox.yawGoal = straight;
        const start = fox.time;
        const top = TOP_SPEED[way];
        yield () => {
            const ahead = ((x - fox.x) / fox.scale) * (left ? -1 : 1);
            const aside = (y - fox.y) / fox.scale / DEPTH;
            if (ahead < 1.5 || fox.time - start > 25) {
                return true;
            }
            const angle = clamp(Math.atan2(aside, ahead) / DEGREE, -28, 28);
            fox.yawGoal = left ? 180 - angle : angle;
            fox.speedGoal = Math.min(top, Math.sqrt(2 * (top > 60 ? 190 : 90) * ahead) + 4);
            if (ahead < 24 && fox.poseName === "trot") {
                this.pose("walk");
            }
            return false;
        };
        fox.speedGoal = 0;
        this.pose("stand");
        fox.yawGoal = straight;
        yield 0.45;
    }

    private *sit(): Scene {
        if (this.state === "sit") {
            return;
        }
        this.pose("sit", {}, 5);
        this.state = "sit";
        yield 1.5;
    }

    private *stand(): Scene {
        if (this.state === "up") {
            return;
        }
        if (this.state === "asleep" || this.state === "lie") {
            this.pose("lie", {}, 3.6);
            yield 0.9;
        }
        this.pose("stand", {}, 5);
        this.state = "up";
        yield 0.9;
    }

    /* ---------- looking ---------- */

    private *look(at: Look): Scene {
        const { goal } = this.fox;
        switch (at) {
            case "fire":
                goal.look = this.isFireAhead ? 38 : 100;
                goal.nod = -9;
                goal.earN = goal.earF = -5;
                yield 0.7;
                goal.shine = 1;
                yield between(1, 1.6);
                goal.shine = 0;
                yield between(0.6, 1.6);
                return;
            case "players":
                goal.look = 86;
                goal.nod = -5;
                yield between(1.4, 2.4);
                if (Math.random() < 0.55) {
                    goal.tilt = pick([-15, 15]);
                    yield between(1.1, 1.8);
                    goal.tilt = 0;
                    yield 0.5;
                }
                return;
            case "around":
                goal.look = pick([0, 20]);
                goal.nod = -2;
                yield between(0.8, 1.6);
                goal.look = pick([50, 65]);
                yield between(0.8, 1.8);
                return;
            case "sparks":
                goal.look = 30;
                goal.nod = 22;
                yield between(1.2, 2);
                goal.nod = 4;
                goal.look = 48;
                yield 0.8;
        }
    }

    private *gaze(times = 1, at: Look[] = ["fire", "players", "around", "sparks"]): Scene {
        const { goal } = this.fox;
        const before = { ...goal };
        for (let i = 0; i < times; i++) {
            yield* this.look(pick(at));
        }
        for (const key of LOOK_KEYS) {
            goal[key] = before[key];
        }
        yield 0.3;
    }

    /* ---------- what it can do ---------- */

    private *sniff(): Scene {
        const { fox } = this;
        this.pose("sniff", {}, 5);
        yield 0.8;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 4; j++) {
                fox.goal.nod = j % 2 ? -40 : -47;
                fox.goal.reach = j % 2 ? 14.6 : 15.8;
                yield 0.13;
            }
            yield between(0.2, 0.5);
            if (i < 2 && Math.random() < 0.6) {
                yield* this.go(fox.x + this.face * 5, fox.y, "sniff");
                this.pose("sniff", {}, 7);
            }
        }
        this.pose("alert");
        yield between(0.5, 1);
        this.pose("stand");
        yield 0.4;
    }

    private *yawn(): Scene {
        const { goal } = this.fox;
        goal.nod = 14;
        goal.lid = 0.5;
        yield 0.22;
        Object.assign(goal, { jaw: 44, lid: 1, earN: 38, earF: 38, nod: 24 });
        yield 0.85;
        goal.jaw = 0;
        goal.nod = -6;
        yield 0.3;
        Object.assign(goal, { lid: 0, earN: 0, earF: 0 });
        yield 0.8;
    }

    /** Behind the ear, with the hind leg on our side */
    private *scratch(): Scene {
        const { fox } = this;
        yield* this.sit();
        this.pose(
            "sit",
            {
                neck: 16,
                reach: 10,
                nod: -22,
                tilt: 30,
                look: 36,
                lean: 24,
                sh: 27.5,
                lid: 0.7,
                earN: 24,
                arch: 3.4,
                tailH: 40
            },
            5
        );
        const foot = fox.feet.find(({ hind, side }) => hind && side === this.face) ?? fox.feet[0];
        const leg = {
            foot,
            speed: 9,
            at: (): [number, number, number, number] => {
                const [x, y] = fox.head;
                const w = leg.speed > 20 ? Math.sin(fox.time * 36) : 0;
                return [x - this.face * (8 - w * 1.2), 6, -y - 3.5 + w * 2.4, 148 + w * 12];
            }
        };
        fox.free = leg;
        yield 0.5;
        leg.speed = 40;
        yield between(1.1, 1.8);
        leg.speed = 14;
        yield 0.35;
        leg.speed = 40;
        yield between(0.5, 0.9);
        fox.free = null;
        this.pose("sit", {}, 5);
        yield 0.8;
        fox.goal.earN = fox.goal.earF = 30;
        yield 0.12;
        fox.goal.earN = fox.goal.earF = 0;
        yield 0.6;
    }

    private *sleep(): Scene {
        const { fox } = this;
        yield* this.sit();
        yield* this.yawn();
        this.pose("lie", {}, 3.8);
        this.state = "lie";
        yield 1.8;
        if (Math.random() < 0.7) {
            yield* this.gaze(1, ["fire", "players"]);
        }
        fox.goal.lid = 0.6;
        yield 1.1;
        this.pose("curl", {}, 2.5);
        this.state = "asleep";
        yield 3;
        for (const end = fox.time + between(16, 34); fox.time < end; ) {
            yield between(2.5, 6);
            yield* this.stirInSleep();
        }
        yield* this.wake();
    }

    /** An ear, and sometimes an eye */
    private *stirInSleep(): Scene {
        const { goal } = this.fox;
        const ear = pick(["earN", "earF"] as const);
        const before = goal[ear];
        goal[ear] = before - 14;
        yield 0.12;
        goal[ear] = before;
        if (Math.random() < 0.25) {
            goal.lid = 0.55;
            yield between(0.8, 1.4);
            goal.lid = 1;
        }
    }

    private *wake(): Scene {
        const { fox } = this;
        if (this.state !== "asleep" && this.state !== "lie") {
            return;
        }
        Object.assign(fox.goal, { earN: -4, earF: -4, lid: 0.3 });
        yield 0.5;
        this.pose("lie", { look: 40 }, 3.4);
        this.state = "lie";
        yield 1.3;
        yield* this.stand();
        this.pose("stretch", {}, 4.2);
        yield 1;
        fox.goal.jaw = 30;
        fox.goal.lid = 1;
        yield 0.7;
        fox.goal.jaw = 0;
        fox.goal.lid = 0;
        yield 0.3;
        this.pose("stand", {}, 4.5);
        yield 0.8;
    }

    /** Hears a mouse, tilts the head, jumps on it nose first */
    private *pounce(): Scene {
        const { fox } = this;
        this.pose("alert", { nod: -16, look: 14, earN: -12, earF: -10 });
        yield 0.7;
        fox.goal.tilt = 14;
        yield 0.55;
        fox.goal.tilt = -12;
        yield 0.6;
        fox.goal.tilt = 0;
        this.pose("sneak", { hip: 21, sh: 21, nod: -14, tail: -8 }, 7);
        yield 0.5;
        fox.goal.hip = 19.5;
        yield 0.18;
        fox.goal.hip = 21;
        yield 0.16;
        yield* this.leap();
        for (let i = 0; i < 5; i++) {
            fox.goal.nod = i % 2 ? -34 : -48;
            yield 0.11;
        }
        yield 0.5;
        this.pose("alert", {}, 5);
        yield 0.9;
        fox.goal.look = 80;
        yield 1.3;
        this.pose("stand");
        yield 0.3;
    }

    private *leap(): Scene {
        const { fox } = this;
        this.pose("trot", { sh: 33, hip: 26, neck: 40, nod: -16, tail: -30 }, 12);
        fox.speedGoal = fox.speed = 52;
        fox.rise = 92;
        fox.leaping = true;
        fox.fall = 0;
        yield () => fox.rise < 10;
        this.pose("sniff", { sh: 21, hip: 35, neck: -40, nod: -40, tail: 10, earN: 30, earF: 30 }, 9);
        yield () => !fox.leaping;
        this.pose("sniff", { sh: 20, hip: 29 }, 9);
        yield 0.35;
    }

    /* ---------- a visit ---------- */

    /** First only the nose and the ears come out */
    private *peek(): Scene {
        const { fox, edge } = this;
        const inwards = edge ? -1 : 1;
        const x = this.ground()[edge] - inwards * 5;
        fox.x = this.home(edge);
        fox.y = PATH;
        fox.yaw = fox.yawGoal = edge ? 180 : 0;
        this.pose("lie");
        fox.snap();
        this.state = "up";
        this.pose("sneak");
        yield 0.6;
        fox.x = x - inwards * 26;
        yield* this.go(x, PATH, "sneak");
        this.pose("sneak", { neck: 62, reach: 13.5, hip: 27, sh: 28, nod: -4 });
        yield 0.7;
        yield* this.look("fire");
        yield* this.look("players");
        if (Math.random() < 0.5) {
            fox.goal.look = 10;
            yield 0.7;
        }
    }

    private *leave(way: Way, edge: Edge): Scene {
        yield* this.stand();
        yield* this.go(this.home(edge) + (edge ? 8 : -8), PATH, way);
        this.edge = edge;
        this.state = "away";
    }

    private *visit(): Scene {
        const { fox } = this;
        yield* this.peek();
        if (Math.random() < 0.12 && this.visits) {
            yield* this.turn(this.edge ? 0 : 180);
            yield* this.leave("trot", this.edge);
            return;
        }
        this.visits++;
        const cameFromRight = this.edge === 1;
        const [x, y] = this.spot(this.visits % 2 ? cameFromRight : !cameFromRight);
        yield* this.go(x, y, Math.abs(x - fox.x) > 120 ? "trot" : "walk");
        yield* this.stay();
    }

    private *stay(): Scene {
        let last: Act | null = null;
        let left = 2 + Math.floor(Math.random() * 4);
        while (left-- > 0 || this.calm) {
            const act = this.nextAct(last);
            last = act;
            if (act === "sniff" || act === "pounce" || act === "cross") {
                yield* this.stand();
            }
            yield* this.perform(act);
            yield between(0.5, 2);
            if (this.state === "sit" && Math.random() < 0.3 && !this.calm) {
                yield* this.stand();
            }
        }
        const way = Math.random() < 0.6 ? "trot" : "walk";
        const edge = Math.random() < 0.5 ? 0 : 1;
        yield* this.leave(way, edge);
    }

    private nextAct(last: Act | null): Act {
        if (this.calm) {
            return pick(["sit", "sleep", "yawn"]);
        }
        const tired: Act[] = this.idle > 25 ? ["sleep", "sleep"] : [];
        const acts = this.state === "up" ? WHEN_UP : [...WHEN_DOWN, ...tired];
        return pick(acts.filter(act => act !== last));
    }

    private *perform(act: Act): Scene {
        switch (act) {
            case "look":
                return yield* this.gaze();
            case "sniff":
                return yield* this.sniff();
            case "sit":
                yield* this.sit();
                return yield* this.gaze(2);
            case "scratch":
                return yield* this.scratch();
            case "yawn":
                yield* this.sit();
                return yield* this.yawn();
            case "pounce":
                return yield* this.pounce();
            case "sleep":
                return yield* this.sleep();
            case "cross":
                return yield* this.go(...this.spot(this.fox.x <= 180), "trot");
        }
    }

    private *life(firstPause?: number): Scene {
        yield firstPause ?? between(7, 16);
        while (true) {
            yield* this.visit();
            yield between(9, 22);
        }
    }

    /* ---------- when somebody is there ---------- */

    private *stop(): Scene {
        const { fox } = this;
        fox.speedGoal = 0;
        fox.free = null;
        if (fox.leaping) {
            yield () => !fox.leaping;
        }
    }

    /** It looks at the player. The second time it has had enough */
    private *tapped(): Scene {
        const { fox, state } = this;
        this.taps++;
        yield* this.stop();
        fox.quick = 9;
        if (state === "asleep") {
            fox.goal.earN = -6;
            yield 0.25;
            fox.goal.lid = 0.25;
            fox.goal.earF = -6;
            yield 0.5;
            this.pose("lie", { look: 86, nod: -4 }, 4.5);
            this.state = "lie";
        } else {
            if (state === "up") {
                this.pose("alert");
            }
            Object.assign(fox.goal, { earN: -10, earF: -10, look: 88, lid: 0, jaw: 0, tilt: 0, nod: -3 });
        }
        yield 0.9;
        fox.goal.shine = 1;
        yield 0.5;
        fox.goal.shine = 0;
        fox.goal.tilt = 16;
        yield 1.1;
        fox.goal.tilt = this.taps > 1 ? 0 : -8;
        yield 0.8;
        fox.goal.tilt = 0;
        if (this.taps > 1) {
            this.taps = 0;
            fox.goal.look = 30;
            fox.goal.earN = 24;
            yield 0.3;
            yield* this.leave("trot", fox.x > 180 ? 1 : 0);
        } else {
            yield 0.6;
            yield* this.stay();
        }
        yield* this.life();
    }

    private *startled(): Scene {
        const { fox } = this;
        yield* this.stop();
        fox.quick = 10;
        if (this.state === "asleep") {
            this.pose("lie", {}, 6);
            this.state = "lie";
        } else if (this.state === "up") {
            this.pose("alert", {}, 10);
        }
        Object.assign(fox.goal, {
            earN: -12,
            earF: -12,
            look: this.isFireAhead ? 34 : 100,
            lid: 0,
            jaw: 0,
            nod: -2
        });
        yield 0.5;
        fox.goal.shine = 1;
        yield 0.9;
        fox.goal.shine = 0;
        yield 0.3;
        if (Math.random() < 0.5) {
            yield* this.leave("trot", fox.x > 180 ? 1 : 0);
        } else {
            yield* this.stay();
        }
        yield* this.life();
    }
}
