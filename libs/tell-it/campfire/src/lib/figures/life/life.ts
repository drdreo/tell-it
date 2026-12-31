import { PoseIndex } from "../figure.types";
import { Actor, Sitter } from "./actor";
import { moveArms, moveBody, moveCloser, moveThings, putDown, swingLegs } from "./bones";
import { between, clamp } from "./easing";
import {
    beginMoment,
    blink,
    breathe,
    fear,
    followEyes,
    gesture,
    glance,
    greet,
    laugh,
    listen,
    wonder
} from "./feeling";
import { Moment } from "./moment";
import { sayYes, sleep, wait, write } from "./posing";

/** What the people notice of the world around them */
export interface Surroundings {
    /** Hidden page, reduced motion or somebody writes: nobody moves */
    resting(): boolean;
    /** With reduced motion the drawings stay as they are */
    still(): boolean;
    /** A story is read */
    listening(): boolean;
    /** It is the eerie hour */
    witching(): boolean;
    /** 0, 1 or 2: how bright the fire is right now */
    flick(): number;
}

/** Lets a person arrive in the pose at once */
const LONG_AGO = 9;

/** One clock for everybody. It turns joints, nothing is drawn again */
export class Life {
    private everybody: Actor[] = [];
    private now = 0;
    private last = 0;
    private round = 0;
    private timer = 0;
    private frame = 0;

    constructor(private readonly world: Surroundings) {}

    /** Who is there, and who does what? Copes with new, changed and gone people */
    sync(sitters: Iterable<Sitter>): void {
        if (this.world.still()) {
            return;
        }
        const present = new Set(sitters);
        this.everybody = this.everybody.filter(p => present.has(p.sitter) && p.isShown());
        for (const sitter of present) {
            let actor = this.everybody.find(p => p.sitter === sitter);
            if (!actor) {
                actor = new Actor(sitter, this.now);
                this.everybody.push(actor);
                this.live(actor, 0);
            }
            if (sitter.pose !== actor.goal) {
                this.change(actor, sitter.pose);
            }
        }
        this.wake();
    }

    greet(sitter: Sitter): void {
        const actor = this.everybody.find(p => p.sitter === sitter);
        if (actor && this.now - actor.greetedAt > 1.5) {
            actor.greetedAt = this.now;
            actor.lively = this.now + 2;
            this.wake();
        }
    }

    /** Goes on after a rest */
    wake(): void {
        if (this.timer || this.frame || !this.everybody.length || this.world.resting()) {
            return;
        }
        this.last = performance.now();
        this.next();
    }

    stop(): void {
        clearTimeout(this.timer);
        cancelAnimationFrame(this.frame);
        this.timer = this.frame = 0;
        this.everybody = [];
    }

    /** Quick movements get about 30 pictures a second, writing 15, quiet breathing 10, and never all people in the same picture */
    step(dt: number): void {
        this.now += dt;
        this.round++;
        this.everybody.forEach((p, k) => {
            p.waited += dt;
            const quick = p.lively > this.now || p.gesture || p.leaving || p.since > this.now - 1;
            const every = quick ? 1 : p.pose === 1 ? 2 : 3;
            if ((this.round + k) % every === 0) {
                this.live(p, p.waited);
                p.waited = 0;
            }
        });
    }

    private next(): void {
        this.timer = window.setTimeout(() => {
            this.timer = 0;
            this.frame = requestAnimationFrame(ms => this.beat(ms));
        }, 25);
    }

    private beat(ms: number): void {
        this.frame = 0;
        if (!this.everybody.length || this.world.resting()) {
            return;
        }
        this.next();
        const dt = clamp((ms - this.last) / 1000, 0.001, 0.1);
        this.last = ms;
        this.step(dt);
    }

    private change(p: Actor, goal: PoseIndex): void {
        const now = this.now;
        p.goal = goal;
        p.gesture = null;
        p.lively = now + 1.6;
        if (this.world.resting()) {
            p.pose = goal;
            p.leaving = 0;
            p.since = now - LONG_AGO;
            p.before = null;
            p.glide = {};
            p.see = [0, 0];
            this.live(p, 0);
            return;
        }
        p.left = now;
        p.leaving = now + (p.pose === 4 ? 0.3 : p.pose === 1 || p.pose === 2 ? 0.2 : 0.01);
        if (goal === 3) {
            this.lookAt(p);
        }
    }

    /** Some of those who have time look at who said yes */
    private lookAt(p: Actor): void {
        for (const q of this.everybody) {
            if (q !== p && q.pose !== 1 && q.pose !== 4 && Math.random() < 0.6) {
                q.nextGlance = this.now + between(0.2, 0.7);
                q.glanceAt = p;
            }
        }
    }

    private arrive(p: Actor): void {
        p.leaving = 0;
        p.pose = p.goal;
        p.since = this.now;
        p.before = { ...p.now };
        p.cycle = 0;
        p.span = between(8, 14);
        p.nextGesture = Math.max(p.nextGesture, this.now + 4);
    }

    /** The whole person at this moment. dt 0: at once, without a way */
    private live(p: Actor, dt: number): void {
        const t = this.now;
        const listening = this.world.listening() && (p.pose === 0 || p.pose === 2);
        const afraid = this.world.witching() && p.pose !== 4;
        p.dread += ((afraid ? 1 : 0) - p.dread) * (dt > 0 ? 1 - Math.exp(-dt * 1.1) : 1);
        p.heed += ((listening ? 1 : 0) - p.heed) * (dt > 0 ? 1 - Math.exp(-dt * 1.6) : 1);

        const m = beginMoment(p);
        const air = breathe(p, m, t, afraid);
        if (dt > 0) {
            glance(p, this.everybody, t);
        }
        if (listening) {
            listen(
                p,
                m,
                this.everybody.find(q => q !== p && q.sitter.me),
                dt,
                t
            );
        }
        if (dt > 0) {
            this.act(p, m, dt, listening);
        }
        gesture(p, m, dt, t);
        laugh(p, m, dt, t);
        wonder(p, m, t);
        greet(p, m, t);
        fear(p, m, dt, t);

        const look = followEyes(p, m);
        const going = putDown(p, m, t);
        moveBody(p, m, look, air, dt);
        moveArms(p, m, dt, t);
        moveThings(p, m, going, air, dt, t);
        swingLegs(p, m);
        moveCloser(p);

        const eyes = blink(p, m, dt, t);
        p.mark("p", p.pose);
        p.mark("e", eyes);
        p.mark("m", m.lips);
        p.mark("f", this.world.flick());
        if (p.leaving && t >= p.leaving) {
            this.arrive(p);
        }
    }

    private act(p: Actor, m: Moment, dt: number, listening: boolean): void {
        const t = this.now;
        switch (p.pose) {
            case 1:
                return write(p, m, dt);
            case 2:
                return wait(p, m, dt, t, listening);
            case 3:
                return sayYes(p, m, dt, t);
            case 4:
                return sleep(p, m, dt, t);
        }
    }
}
