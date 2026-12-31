import { Actor } from "./actor";
import { between, hill, land, soft } from "./easing";
import { Moment } from "./moment";

/** What the poses do. dt: seconds since this person moved last, t: the clock of the people */

export const CHILD = 2;

/** Along the lines, back to the start of the next one, and now and then a look up to think */
export function write(p: Actor, m: Moment, dt: number): void {
    p.cycle += dt;
    const { view, span, cycle } = p;
    const think = hill(cycle, span * 0.62, span * 0.62 + 0.7, span - 0.9, span);
    const line = cycle * 0.62;
    const column = line % 1;
    const sweep = column < 0.86 ? column / 0.86 : 1 - soft((column - 0.86) / 0.14);
    if (cycle > span) {
        p.cycle = 0;
        p.span = between(8, 15);
        p.handAtChin = Math.random() < 0.6;
    }
    movePen(p, m, { cycle, line, column, sweep, think });
    if (view === "B") {
        m.headY += Math.sin(line * 6.28) * 0.3;
    }
    if (think > 0.02) {
        thinkOver(p, m, think);
    } else {
        m.nod += (sweep - 0.5) * (view === "R" ? 1.6 : view === "B" ? 2.2 : -1.6);
    }
}

interface Stroke {
    cycle: number;
    line: number;
    column: number;
    sweep: number;
    think: number;
}

function movePen({ view }: Actor, m: Moment, { cycle, line, column, sweep, think }: Stroke): void {
    const busy = 1 - think;
    const row = Math.floor(line) % 3;
    const lift =
        column < 0.86 ? Math.abs(Math.sin(cycle * 11)) * -1.1 : -1.6 * Math.sin(((column - 0.86) / 0.14) * 3.14);
    const x = (sweep - 0.4) * 5.4;
    const y = row * 1.1 + lift;
    const scribble = Math.sin(cycle * 17) * 0.45;
    if (view === "B") {
        m.nearShift = [-x * 1.3 * busy, (y * 2.4 - 2) * busy + 3 * think];
    } else if (view === "R") {
        m.nearShift = [(x * 0.82 + scribble) * busy, (y - x * 0.22) * busy];
    } else {
        m.nearShift = [(-x + scribble) * busy, y * 0.8 * busy];
    }
    m.nearTurn = Math.sin(cycle * 11) * 3 * busy;
}

function thinkOver({ view, handAtChin }: Actor, m: Moment, think: number): void {
    m.nod += think * (view === "R" ? (handAtChin ? -9 : -17) : view === "F" ? 4 : 8);
    m.headY -= think * (view === "F" ? 2 : view === "B" ? 3 : 0);
    m.see = handAtChin ? [0.3, -0.7] : [-0.2, -0.9];
    if (think > 0.5) {
        m.eyes = 0;
    }
    if (handAtChin && view !== "B") {
        m.nearAtHead = view === "R" ? [6.6, 11.6, -22, think] : [-9, 11, -10, think];
    }
}

/** Cocoa in front, a marshmallow on a stick at the sides */
export function wait(p: Actor, m: Moment, dt: number, t: number, listening: boolean): void {
    p.cycle += dt;
    const { cycle, span } = p;
    if (cycle > span) {
        p.cycle = 0;
        p.span = listening ? between(16, 26) : between(9, 16);
    }
    if (p.view === "F") {
        drink(p, m, cycle, span);
    } else {
        roast(p, m, dt, cycle, span);
        if (p.look === CHILD && p.view === "R" && p.dread > 0.02) {
            holdStickAsSword(p, m, t);
        }
    }
}

function drink(p: Actor, m: Moment, cycle: number, span: number): void {
    const lift = hill(cycle, span - 5, span - 4, span - 2.4, span - 1.3);
    const mug = p.arms[2].n;
    const way = (p.hip[1] + p.neck[1] + 7 - (mug?.wrist[1] ?? 0)) * lift;
    m.nearShift = m.farShift = [0, way];
    m.mug = way;
    if (lift > 0.8) {
        m.eyes = 3;
        m.nod -= 2;
        m.headY -= 0.8;
    }
}

/** Turns it over the fire. From the side one sees how it is pulled back and blown on */
function roast(p: Actor, m: Moment, dt: number, cycle: number, span: number): void {
    const side = p.view === "R";
    p.roast += dt * 0.8;
    const back = side ? hill(cycle, span - 6.4, span - 5.3, span - 2, span - 0.9) : 0;
    const blow =
        hill(cycle, span - 4.6, span - 4.3, span - 3.5, span - 3.2) +
        hill(cycle, span - 3, span - 2.8, span - 2.4, span - 2.2);
    if (side) {
        const [x, y] = p.arms[2].n?.wrist ?? [0, 0];
        const mouthX = p.hip[0] + p.neck[0] + (p.look === CHILD ? 17 : 18);
        const mouthY = p.hip[1] + p.neck[1] + 12;
        m.nearShift = [(mouthX - x) * back, (mouthY - y) * back + Math.sin(cycle * 1.1) * 0.5];
        m.nearTurn = -24 * back + Math.sin(cycle * 0.9) * 1.4;
    } else {
        m.nearShift = [Math.sin(cycle * 0.9) * 0.8, 0];
        m.nearTurn = Math.sin(cycle * 0.8) * 2;
    }
    m.stick = 1 - 0.6 * back;
    if (back > 0.3) {
        m.see = [0.5, 0.1];
        m.nod += back * 4;
    }
    if (blow > 0.4) {
        m.lips = 3;
        m.lean += blow * 1.6;
    }
}

function holdStickAsSword(p: Actor, m: Moment, t: number): void {
    const g = p.dread;
    m.nearShift = [m.nearShift[0] * (1 - g) + 2 * g, m.nearShift[1] * (1 - g) - 8 * g];
    m.nearTurn = m.nearTurn * (1 - g) - 46 * g + Math.sin(t * 21) * 1.1 * g;
    m.stick = 1 - 0.2 * g;
    if (g > 0.5) {
        m.lips = 1;
    }
    m.lean -= 6 * g;
}

/** Waves, then the arm comes down a little and rests */
export function sayYes(p: Actor, m: Moment, dt: number, t: number): void {
    p.cycle += dt;
    const since = t - p.since;
    const w = since - 0.3;
    const { cycle, span } = p;
    const waving = hill(w, 0, 0.2, 1.2, 1.7) + 0.6 * hill(cycle, span - 2, span - 1.7, span - 0.7, span);
    const down = soft((w - 1.5) / 0.8);
    if (cycle > span) {
        p.cycle = 0;
        p.span = between(6, 11);
    }
    m.waveArm = waving * 15 * Math.sin(w * 10.4);
    m.waveHand = waving * 17 * Math.sin(w * 10.4 - 1.1);
    m[p.view === "R" ? "farShift" : "nearShift"] = [-1.6 * down, 4.6 * down * (1 - 0.8 * Math.min(1, waving))];
    m.lean += waving * Math.sin(w * 10.4 + 0.6) * 0.8;
    m.headY -= waving * 0.8;
    if (waving > 0.02) {
        p.lively = t + 0.2;
    }
    if (down > 0.9 && waving < 0.1 && since > 4) {
        m.eyes = 0;
        m.lips = 0;
    }
}

/** The head sinks, jerks up, and sinks again */
export function sleep(p: Actor, m: Moment, dt: number, t: number): void {
    p.cycle += dt;
    const c = p.cycle / p.span;
    const sink = soft(c / 0.86);
    m.nod +=
        (p.view === "R" ? 9 : 5) * (c < 0.87 ? sink : 1 - land((c - 0.87) / 0.05)) - 4 * hill(c, 0.86, 0.885, 0.9, 1);
    m.headY += c < 0.87 ? sink * 1.3 : 0;
    if (c > 0.88 && c < 0.93) {
        m.eyes = 1;
    }
    if (c > 0.8) {
        p.lively = t + 0.3;
    }
    if (c > 1) {
        p.cycle = 0;
        p.span = between(8, 13);
    }
}
