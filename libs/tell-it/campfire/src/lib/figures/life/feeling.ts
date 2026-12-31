import { Pair, View } from "../figure.types";
import { Actor } from "./actor";
import { between, hill, soft } from "./easing";
import { GESTURES } from "./gestures";
import { Eyes, Lips, Moment } from "./moment";
import { CHILD } from "./posing";

/** What goes on in them, whatever they do with their hands */

const GRANDMOTHER = 0;

/** Lean, nod and the way of the head sideways and down for listen, write, wait, yes, away. campfire.css has the same numbers for the still picture */
const BODY: Record<View, [number, number, number, number][]> = {
    R: [
        [0, 0, 0, 0],
        [7, 13, 0, 0],
        [2, 0, 0, 0],
        [-3, -7, 0, 0],
        [9, 20, 2, 3]
    ],
    F: [
        [0, 3, 0, 0],
        [0, -3, 0, 2.4],
        [0, 3, 0, 0],
        [0, -5, 0, 0],
        [0, 9, 0, 6]
    ],
    B: [
        [0, 1, 0, 0],
        [-3, -9, -2, 4.5],
        [0, 1, 0, 0],
        [0, -5, 0, 0],
        [0, 9, 0, 5]
    ]
};
const EYES: Eyes[] = [0, 1, 0, 2, 3];
const LIPS: Lips[] = [0, 1, 0, 2, 1];

export function beginMoment(p: Actor): Moment {
    const [lean, nod, headX, headY] = BODY[p.view][p.pose];
    const listens = p.pose === 0;
    return {
        lean: lean + (listens ? p.restLean : 0),
        nod: nod + (listens && p.view === "R" ? p.restNod : 0),
        headX,
        headY,
        see: null,
        eyes: EYES[p.pose],
        lips: LIPS[p.pose],
        brow: 0,
        legs: null,
        nearAtHead: null,
        farAtHead: null,
        nearShift: [0, 0],
        farShift: [0, 0],
        nearTurn: 0,
        glasses: 0,
        hat: 0,
        cane: 0,
        mug: 0,
        stick: 1,
        waveArm: 0,
        waveHand: 0
    };
}

/** In is quicker than out */
function breathAt(u: number): number {
    const t = ((u % 1) + 1) % 1;
    return t < 0.4 ? soft(t / 0.4) : 1 - soft((t - 0.4) / 0.6);
}

/** Returns how full the lungs are, 0 to 1 */
export function breathe(p: Actor, m: Moment, t: number, afraid: boolean): number {
    const slow = p.pose === 4 ? 1.7 : 1 - (afraid ? 0.22 : 0);
    const u = t / (4.1 * p.pace * slow) + p.phase;
    const air = breathAt(u);
    const headAir = breathAt(u - 0.1);
    m.lean += (air - 0.5) * (p.view === "R" ? 1.1 : 0.3);
    m.nod += (0.5 - headAir) * 1.5;
    m.headY -= headAir * 0.35;
    return air;
}

/** The way to somebody, as this drawing sees it: x to the front, y down */
function wayTo(p: Actor, other: Actor): Pair {
    const from = p.sitter.seat;
    const to = other.sitter.seat;
    const dx = (to.x - from.x) * (from.side === "L" ? -1 : 1);
    const dy = to.y - from.y;
    const l = Math.hypot(dx, dy) || 1;
    if (p.view === "R") {
        return [(dx / l) * 0.5 - 0.25, (dy / l) * 0.55];
    }
    return [(dx / l) * 0.8, p.view === "F" ? 0.25 : (dy / l) * 0.3];
}

/** At somebody, or into the fire */
export function glance(p: Actor, everybody: Actor[], t: number): void {
    if (t <= p.nextGlance) {
        return;
    }
    const other = p.glanceAt || (Math.random() < 0.5 ? everybody[Math.floor(Math.random() * everybody.length)] : null);
    p.glanceAt = null;
    if (other && other !== p) {
        p.see = wayTo(p, other);
        p.nextGlance = t + between(1.4, 3.2);
    } else {
        p.see = p.view === "R" ? [0.15, 0.1] : [0, 0.3];
        p.nextGlance = t + between(3, 8);
    }
    p.lively = Math.max(p.lively, t + 0.6);
}

/** To the story: eyes on who reads, a nod, now and then an oh */
export function listen(p: Actor, m: Moment, reader: Actor | undefined, dt: number, t: number): void {
    if (reader && t > p.nextGlance - 1.5) {
        p.see = wayTo(p, reader);
    }
    m.lean += p.heed * (p.view === "R" ? 3.6 : 0);
    m.nod += p.heed * 1.5 * Math.max(0, Math.sin(t * 0.5 + p.phase)) * Math.sin(t * 5);
    if (dt > 0 && t - p.amazedAt > 6 && Math.random() < dt / 12) {
        p.amazedAt = t;
        p.lively = t + 1.8;
    }
}

function mayGesture(p: Actor): boolean {
    const isChild = p.look === CHILD;
    return (p.pose === 0 && !(p.dread > 0.5 && isChild)) || (p.pose === 2 && isChild && p.dread < 0.5);
}

/** The movement that only this person makes */
export function gesture(p: Actor, m: Moment, dt: number, t: number): void {
    if (dt > 0 && !p.gesture && t > p.nextGesture && t - p.since > 2) {
        if (mayGesture(p)) {
            p.gesture = { play: GESTURES[p.look], from: t };
        }
        p.nextGesture = t + between(15, 40);
    }
    if (!p.gesture) {
        return;
    }
    const { play, from } = p.gesture;
    const q = t - from;
    p.lively = t + 0.3;
    if (q > play.seconds + 0.3) {
        p.gesture = null;
    } else if (p.view !== "B") {
        play.run(p.view, q, m);
    } else {
        const k = hill(q, 0, 0.7, play.seconds - 1, play.seconds);
        m.nod += k * 6;
        m.lean += k * 2;
    }
}

export function laugh(p: Actor, m: Moment, dt: number, t: number): void {
    const free = p.pose === 0 && !p.gesture && t - p.laughedAt > 18;
    if (dt > 0 && free && Math.random() < dt / 26 && p.dread < 0.3) {
        p.laughedAt = t;
        p.lively = t + 2;
    }
    const ha = hill(t - p.laughedAt, 0, 0.25, 1.3, 1.8);
    if (ha <= 0.02) {
        return;
    }
    if (ha > 0.4) {
        m.eyes = 2;
        m.lips = 2;
    }
    m.nod -= ha * 6;
    m.headY += ha * Math.sin(t * 15) * 0.6;
    m.lean += ha * Math.sin(t * 15 + 1) * 0.5;
}

export function wonder(p: Actor, m: Moment, t: number): void {
    if (hill(t - p.amazedAt, 0, 0.3, 1.2, 1.7) > 0.3) {
        m.lips = 3;
        m.brow = -0.9;
    }
    m.brow -= p.heed * 0.5;
}

/** For the finger that taps them */
export function greet(p: Actor, m: Moment, t: number): void {
    const since = t - p.greetedAt;
    const hi = hill(since, 0, 0.3, 1.1, 1.6);
    if (hi <= 0.02 || p.pose === 4 || p.pose === 3) {
        return;
    }
    m.nod -= hi * 6;
    if (hi > 0.3) {
        m.eyes = 2;
        m.lips = 2;
    }
    if (p.view !== "B" && p.pose === 0) {
        const angle = Math.sin(since * 13) * 20;
        if (p.view === "R") {
            m.farAtHead = [20, -6, -70 + angle, hi];
        } else {
            m.nearAtHead = [-19, -4, -100 + angle, hi];
        }
    }
}

/** The witching hour: closer together, and what was that behind me? Only the grandmother keeps smiling */
export function fear(p: Actor, m: Moment, dt: number, t: number): void {
    const g = p.dread;
    if (g <= 0.02) {
        return;
    }
    m.lean += g * (p.view === "R" ? 2.6 : 0);
    m.headY += g * 1.5;
    m.brow -= g * 0.5;
    if (dt > 0 && t > p.nextLookBack) {
        if (p.look !== GRANDMOTHER && p.pose !== 3) {
            p.lookedBackAt = t;
            p.lively = t + 2.6;
        }
        p.nextLookBack = t + between(5, 13);
    }
    lookBack(p, m, hill(t - p.lookedBackAt, 0, 0.35, 1.4, 2.1));
    if (p.look === GRANDMOTHER && p.pose !== 1) {
        m.lips = 0;
    }
}

function lookBack({ view, look }: Actor, m: Moment, k: number): void {
    if (k <= 0.02) {
        return;
    }
    const side = look % 2 ? 1 : -1;
    m.see = view === "R" ? [-1.5, 0.1] : [side * 1.1, 0];
    m.nod += k * (view === "R" ? -9 : view === "B" ? 13 : side * 6);
    m.headX += k * (view === "R" ? -1.2 : side * 1.4);
    if (k > 0.4) {
        m.eyes = 0;
        if (m.lips !== 3) {
            m.lips = 1;
        }
    }
    m.lean += k * (view === "R" ? 1.5 : 0);
}

/** The head goes a little to where the eyes look. Returns the look */
export function followEyes(p: Actor, m: Moment): Pair {
    const look = m.see || p.see;
    if (m.eyes === 0 && !m.see) {
        const side = p.view === "R";
        m.nod += side ? look[1] * 7 - look[0] * 3 : look[1] * 2 + look[0] * 3;
        m.headX += side ? 0 : look[0] * 1.1;
    }
    return look;
}

export function blink(p: Actor, m: Moment, dt: number, t: number): Eyes {
    if (dt > 0 && t > p.nextBlink) {
        p.shutUntil = t + between(0.1, 0.15);
        p.nextBlink = t + (Math.random() < 0.16 ? 0.34 : between(1.8, 6.2)) * (m.eyes === 1 ? 1.3 : 1);
        p.lively = Math.max(p.lively, t + 0.2);
    }
    return p.shutUntil > t && m.eyes < 2 ? 3 : m.eyes;
}
