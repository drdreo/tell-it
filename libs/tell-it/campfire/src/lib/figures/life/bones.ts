import { Pair } from "../figure.types";
import { DEGREE } from "../pen/contour";
import { reach } from "../pen/shapes";
import { Actor, Arm, ArmAngles, ArmSide, Glide } from "./actor";
import { land, nearAngle, soft } from "./easing";
import { Moment } from "./moment";

/** Turns the joints of the drawing so that it does what the moment asks for. Nothing is drawn again */

const twentieth = (v: number) => Math.round(v * 20) / 20;
const fifth = (v: number) => Math.round(v * 5) / 5;
const rotate = (angle: number) => `rotate(${fifth(angle)}deg)`;
const translate = (x: number, y: number) => `translate(${twentieth(x)}px, ${twentieth(y)}px)`;

/** On the way from one pose to the next: what was held goes down first. Returns how far that is, 0 to 1 */
export function putDown(p: Actor, m: Moment, t: number): number {
    const going = p.leaving ? soft((t - p.left) / (p.leaving - p.left)) : 0;
    if (going && p.pose !== 3 && p.pose) {
        m.nearShift = [m.nearShift[0] - going * 2, m.nearShift[1] + going * 7];
        m.farShift = [m.farShift[0] - going * 2, m.farShift[1] + going * 6];
        m.nearTurn += going * 34;
    }
    return going;
}

export function moveBody(p: Actor, m: Moment, look: Pair, air: number, dt: number): void {
    const jump = dt <= 0 || p.glide.lean === undefined;
    const glide = (key: Glide, to: number, speed: number): number => {
        const from = p.glide[key] ?? to;
        return (p.glide[key] = jump ? to : from + (to - from) * (1 - Math.exp(-dt * speed)));
    };
    const nod = glide("nod", m.nod, 6.5);
    const headX = glide("headX", m.headX, 6.5);
    const headY = glide("headY", m.headY, 9);
    const eyeX = glide("eyeX", look[0], 18);
    const eyeY = glide("eyeY", look[1], 18);
    const brow = glide("brow", m.brow, 9);
    const lean = glide("lean", m.lean, 8);
    p.move("up", `${rotate(lean)} scale(1, ${(1 + (air - 0.4) * 0.016).toFixed(3)})`);
    p.move("hd", `${translate(headX, headY)} ${rotate(nod)}`);
    p.move("ir", translate(eyeX * 0.9, eyeY * 0.7));
    p.move("br", translate(0, brow));
}

export function moveArms(p: Actor, m: Moment, dt: number, t: number): void {
    for (const side of ["n", "f"] as const) {
        const arm = p.arms[p.pose][side];
        p.now[side] = arm ? moveArm(p, arm, side, m, dt, t) : null;
    }
}

function moveArm(p: Actor, arm: Arm, side: ArmSide, m: Moment, dt: number, t: number): ArmAngles {
    const mirror = p.view !== "R" && side === "n" ? -1 : 1;
    const lean = (p.glide.lean ?? 0) * mirror;
    const wanted = reachFor(p, arm, side, m, lean, mirror);
    if (p.pose === 3 && m.waveArm && side === (p.view === "R" ? "f" : "n")) {
        wanted.b += m.waveArm;
        wanted.hand += m.waveArm + m.waveHand;
    }
    const since = t - p.since;
    const before = p.before?.[side];
    const angles = before && since < 0.7 && dt > 0 ? comeFrom(before, wanted, since) : wanted;
    const { a, b, hand } = angles;
    for (const [upper, lower, wrist] of arm.joints) {
        p.move(upper, rotate(nearAngle(a - arm.upperAngle)));
        p.move(lower, rotate(nearAngle(b - arm.lowerAngle)));
        p.move(wrist, rotate(nearAngle(hand - lean - a - b - arm.handAngle)));
    }
    return angles;
}

/** The angles with which the hand gets to where the moment wants it, seen from the leaning upper body */
function reachFor(p: Actor, arm: Arm, side: ArmSide, m: Moment, lean: number, mirror: number): ArmAngles {
    const cos = Math.cos(lean * DEGREE);
    const sin = Math.sin(lean * DEGREE);
    const shift = side === "n" ? m.nearShift : m.farShift;
    let x = arm.wrist[0] + shift[0];
    let y = arm.wrist[1] + shift[1];
    let hand = arm.angle + (side === "n" ? m.nearTurn : 0);
    const atHead = side === "n" ? m.nearAtHead : m.farAtHead;
    if (atHead && atHead[3] > 0.001) {
        const [headX, headY, angle, k] = atHead;
        const X = p.neck[0] * mirror + headX;
        const Y = p.neck[1] + headY;
        x += (p.hip[0] + X * cos - Y * sin - x) * k;
        y += (p.hip[1] + X * sin + Y * cos - y) * k;
        hand += nearAngle(angle - hand) * soft(k * 1.15 - 0.15);
    }
    const X = x - p.hip[0];
    const Y = y - p.hip[1];
    const [a, b] = reach(...arm.shoulder, X * cos + Y * sin, Y * cos - X * sin, arm.upper, arm.lower, arm.bend);
    return { a, b, hand };
}

/** From the last pose: first the shoulder, then the elbow, then the hand */
function comeFrom(before: ArmAngles, to: ArmAngles, since: number): ArmAngles {
    return {
        a: before.a + nearAngle(to.a - before.a) * land(since / 0.42),
        b: before.b + (to.b - before.b) * land((since - 0.06) / 0.44),
        hand: before.hand + nearAngle(to.hand - before.hand) * land((since - 0.12) / 0.46)
    };
}

/** Things come from the lap or the ground and go back there. going: how far they are put down */
export function moveThings(p: Actor, m: Moment, going: number, air: number, dt: number, t: number): void {
    const since = t - p.since;
    const low = p.pose === 1 || p.pose === 2 ? going || 1 - land(since / 0.45) : 0;
    if (p.pose === 1) {
        p.move(
            "bk",
            low > 0.001
                ? `translate(${twentieth(-3 * low)}px, ${twentieth(13 * low)}px) rotate(${fifth(16 * low)}deg)`
                : "none"
        );
    }
    if (p.pose === 2 && p.view === "F") {
        moveMug(p, m, low, dt);
    }
    if (p.pose === 2 && p.view !== "F") {
        moveStick(p, m, low);
    }
    if (p.pose === 4) {
        const height = (1 + air * 0.022) * (going ? 1 - 0.7 * going : 0.5 + 0.5 * land(since / 0.4));
        p.move(
            "bl",
            `translate(0px, 104px) scale(${(1 + air * 0.008).toFixed(3)}, ${height.toFixed(3)}) translate(0px, -104px)`
        );
    }
    p.move("gl", translate(0, m.glasses));
    p.move("ht", `translate(0px, -17px) ${rotate(m.hat)} translate(0px, 17px)`);
    p.move("cn", translate(0, m.cane));
}

function moveMug(p: Actor, m: Moment, low: number, dt: number): void {
    p.move("mg", translate(0, m.mug + 12 * low));
    const q = (p.cycle * 0.24) % 1;
    const x = twentieth(Math.sin(q * 6) * 1.2);
    p.move("sm", `translate(${x}px, ${twentieth(3 - q * 7)}px) scale(${(0.7 + q * 0.4).toFixed(2)})`);
    p.steamOpacity(dt > 0 ? (Math.round(8 * Math.sin(q * 3.14)) / 10).toFixed(1) : "0");
}

/** The toasted side goes around with the stick */
function moveStick(p: Actor, m: Moment, low: number): void {
    const width = Math.cos(p.roast);
    const y = twentieth(2.6 * Math.sin(p.roast));
    p.move("st", rotate(58 * low));
    p.move("sf", `scale(${m.stick.toFixed(2)}, 1)`);
    p.move("mm", translate(-48 * (1 - m.stick), 0));
    p.move("ts", width > 0.06 ? `translate(0px, ${y}px) scale(1, ${width.toFixed(1)})` : "scale(0)");
}

export function swingLegs(p: Actor, m: Moment): void {
    if (!m.legs && !p.swinging) {
        return;
    }
    const legs = m.legs ?? [0, 0];
    p.parts["sh"].forEach((shin, k) => {
        shin.style.transform = rotate(legs[k % 2] * (p.view === "R" ? 1 : 0.35));
    });
    p.swinging = !!m.legs;
}

/** Everybody a little closer to the fire when it gets eerie */
export function moveCloser(p: Actor): void {
    const g = p.dread;
    if (g <= 0.01) {
        p.move("fig", "none");
    } else if (p.view === "R") {
        p.move("fig", translate((p.sitter.seat.side === "L" ? -6 : 6) * g, 0));
    } else {
        p.move("fig", translate(0, (p.view === "F" ? 3 : -4) * g));
    }
}
