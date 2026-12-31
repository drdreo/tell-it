import type { Fox } from "./fox";
import { Foot } from "./fox-feet";
import { CIRCLE, DEGREE, DEPTH, clamp, mix, ramp } from "./numbers";
import { Point, Slice, jointBetween, round } from "./shapes";

/** A point in space, seen from the middle of the fox: forward on the screen, up, towards us */
type Space = [x: number, y: number, z: number];
/** A place in the body and the direction it faces */
interface Spine {
    at: Space;
    yaw: number;
}

export interface Leg {
    foot: Foot;
    /** Shoulder or hip, elbow or knee, wrist or heel, paw */
    top: Point;
    knee: Point;
    heel: Point;
    paw: Point;
    z: number;
}

/** Where everything is right now, on the screen */
export interface Bones {
    spine: Slice[];
    neck: Slice[];
    head: Point;
    /** 0 looks right, 180 left */
    headYaw: number;
    tail: Slice[];
    /** The tail lies in front of the body */
    tailInFront: boolean;
    legs: Leg[];
    face: number;
}

const SPINE_SLICES = 22;
const TAIL_PIECE = 5.5;
const TAIL_RADIUS = [2.4, 3.5, 4.7, 5.7, 6, 5.3, 3.7, 0.7];

const toScreen = ([x, y, z]: Space): Point => [x, z * DEPTH - y];

/** One picture of the fox. Finds the bones of a moment, from the hip to the head and the feet */
export function bonesOf(fox: Fox): Bones {
    const along = spineOf(fox);
    const { neck, head, headYaw } = neckOf(fox, along(1));
    const tail = tailOf(fox, along(-0.1));
    const depth = tail.slice(3).reduce((sum, piece) => sum + piece.z, 0) / 5;
    return {
        spine: bodyOf(fox, along),
        neck,
        head,
        headYaw,
        tail: tail.map(piece => piece.slice),
        tailInFront: depth > 3,
        legs: fox.feet.map(foot => legOf(fox, foot, along(foot.hind ? 0.05 : 0.93))),
        face: fox.face
    };
}

/** 0 to 1 while it walks, 0 when it trots */
const walking = (fox: Fox) => clamp(fox.speed / 25) * (1 - fox.gait);
const trotting = (fox: Fox) => clamp(fox.speed / 25) * fox.gait;
const twice = (fox: Fox, late: number) => Math.cos(CIRCLE * 2 * (fox.beat - late));

/** The line of the back: 0 hip, 1 shoulder. It can be bent to a ring for sleeping */
function spineOf(fox: Fox): (t: number) => Spine {
    const p = fox.now;
    const hip = p.hip + walking(fox) * 0.8 * twice(fox, 0.33) - trotting(fox) * 1.5 * twice(fox, 0.21) + fox.air;
    const shoulder = p.sh + walking(fox) * 0.9 * twice(fox, 0.08) - trotting(fox) * 1.3 * twice(fox, 0.17) + fox.air;
    const length = fox.length;
    const bend = p.bend * fox.face;
    const [middleX, middleZ] = fox.toGround(p.ox, 0);
    const start = fox.yaw * DEGREE;
    const b = bend * DEGREE;
    return t => {
        const u = t - 0.5;
        const end = start + b * u;
        const straight = Math.abs(b) < 0.02;
        const x = straight ? Math.cos(start) * u : (Math.sin(end) - Math.sin(start)) / b;
        const z = straight ? Math.sin(start) * u : (Math.cos(start) - Math.cos(end)) / b;
        const arch = t > 0 && t < 1 ? p.arch * 4 * t * (1 - t) : 0;
        return {
            at: [middleX + x * length, mix(hip, shoulder, t) + arch, middleZ + z * length],
            yaw: fox.yaw + bend * u
        };
    };
}

/** How thick the body is, from the rump to the chest */
function thickness(t: number): number {
    if (t < 0.12) {
        return mix(4.6, 7, ramp(-0.24, 0.12, t));
    }
    if (t < 0.45) {
        return mix(7, 5.9, ramp(0.12, 0.45, t));
    }
    return mix(5.9, 7.7, ramp(0.45, 0.86, t)) * (t > 1 ? 1 - (t - 1) * 1.7 : 1);
}

const fluffOf = (fox: Fox) => 1 + fox.now.fluff * 0.09;

function bodyOf(fox: Fox, along: (t: number) => Spine): Slice[] {
    const breath = 1 + Math.sin(fox.breath) * (fox.poseName === "curl" ? 0.028 : 0.014);
    return Array.from({ length: SPINE_SLICES + 1 }, (_, i) => {
        const t = mix(-0.2, 1.13, i / SPINE_SLICES);
        const { at, yaw } = along(t);
        const r = thickness(t) * fluffOf(fox) * (t > 0.3 ? breath : 1);
        const [x, y] = toScreen(at);
        const sink = t > 1 ? (t - 1) * 5 : t < 0.14 ? (0.14 - t) * (0.14 - t) * 34 : 0;
        const slim = mix(1, 0.74, Math.abs(Math.sin(yaw * DEGREE)) * (1 - clamp(fox.now.bend / 120)));
        return { x, y: y - (6.9 - r) * 0.75 + sink, width: r * slim, height: r };
    });
}

function neckOf(fox: Fox, shoulder: Spine): Pick<Bones, "neck" | "head" | "headYaw"> {
    const p = fox.now;
    const sway = fox.speed < 4 ? Math.sin(fox.time * 0.9) * 0.8 : 0;
    const angle = (p.neck + walking(fox) * 2.2 * twice(fox, 0.2) + sway) * DEGREE;
    const yaw = (shoulder.yaw + p.lean * fox.face) * DEGREE;
    const [x, y, z] = shoulder.at;
    const from: Space = [x, y + 2.2, z];
    const ahead = (way: number): Space => [
        Math.cos(yaw) * Math.cos(angle) * way,
        Math.sin(angle) * way,
        Math.sin(yaw) * Math.cos(angle) * way
    ];
    const reach = ahead(p.reach);
    const to: Space = [from[0] + reach[0], from[1] + reach[1], from[2] + reach[2]];
    const bow: Space = [from[0] + Math.cos(yaw) * 3.2, from[1] + 1.2, from[2] + Math.sin(yaw) * 3.2];

    const neck: Slice[] = [];
    for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const on = (k: 0 | 1 | 2) => (1 - t) * (1 - t) * from[k] + 2 * t * (1 - t) * bow[k] + t * t * to[k];
        neck.push(round(...toScreen([on(0), on(1), on(2)]), mix(7.4, 6.2, t) * fluffOf(fox)));
    }
    const end = ahead(3.5);
    neck.push(round(...toScreen([to[0] + end[0], to[1] + end[1], to[2]]), 5));

    const headYaw = clamp(fox.yaw + p.look * fox.face, 0, 180);
    const head = toScreen([to[0] + Math.cos(headYaw * DEGREE) * 2.2, to[1] + 1, to[2] + 1.5]);
    return { neck, head, headYaw };
}

function tailOf(fox: Fox, root: Spine): { slice: Slice; z: number }[] {
    let [x, y, z] = root.at;
    y += 1.2;
    const pieces = [{ slice: round(...toScreen([x, y, z]), TAIL_RADIUS[0]), z }];
    fox.tail.forEach((piece, i) => {
        const e = piece.e * DEGREE;
        const h = (root.yaw + 180 - piece.h * fox.face) * DEGREE;
        const r = TAIL_RADIUS[i + 1];
        x += Math.cos(e) * Math.cos(h) * TAIL_PIECE;
        y = Math.max(y + Math.sin(e) * TAIL_PIECE, r * 0.82);
        z += Math.cos(e) * Math.sin(h) * TAIL_PIECE;
        pieces.push({ slice: round(...toScreen([x, y, z]), r), z });
    });
    return pieces;
}

function legOf(fox: Fox, foot: Foot, root: Spine): Leg {
    const { hind } = foot;
    const { face } = fox;
    const free = foot.mode === "free";
    const [outX, outZ] = fox.toGround(0, foot.side * (hind ? 3 : 2.7), root.yaw);
    const z = root.at[2] + outZ;
    const top = toScreen([root.at[0] + outX, root.at[1] - (hind ? 1 : 3.4), z]);
    const paw = toScreen([foot.x, foot.height + 1.3, foot.z]);
    const angle = foot.angle * DEGREE;
    const shank = hind ? 9.6 : 5.2;
    const heel: Point = [paw[0] - Math.sin(angle) * shank * face, paw[1] - Math.cos(angle) * shank];
    const side = (hind && !free ? -1 : 1) * (face >= 0 ? 1 : -1);
    const knee = jointBetween(top, heel, hind ? 11.6 : 8.6, hind ? 13 : 13.4, side);
    // Seen from the front the knee does not go to the side, and it stays between hip and ground
    const x = mix((top[0] + heel[0]) / 2, knee[0], clamp(Math.abs(face) * 1.6));
    const lowest = free ? -4 : paw[1] - 1.6;
    const highest = hind && !free ? top[1] - 3 : -99;
    return { foot, top, knee: [x, Math.max(Math.min(knee[1], lowest), highest)], heel, paw, z };
}
