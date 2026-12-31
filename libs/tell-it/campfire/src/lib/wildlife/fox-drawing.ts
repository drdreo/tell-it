import type { Fox } from "./fox";
import { Bones, Leg, bonesOf } from "./fox-bones";
import { drawHead } from "./fox-head";
import { CREAM, FAR_FUR, FAR_SOOT, FUR, FoxPaint, SOOT } from "./fox-paint";
import { DEGREE, DEPTH, clamp, mix } from "./numbers";
import { Point, ShapePoint, Slice, bone, chain, polygon, round, shape, smooth } from "./shapes";

/** Tufts of the tail: at which slice, on which side, how large */
const TUFTS: [slice: number, side: 1 | -1, size: number][] = [
    [11, 1, 1],
    [15, 1, 1.2],
    [19, 1, 1.1],
    [17, -1, 0.9],
    [22, -1, 1]
];
/** The ragged edge where the white tip of the tail begins: along and across the tail */
const TAIL_TIP: Point[] = [
    [1, -9],
    [2.6, -5],
    [-1.4, -3.4],
    [1.6, -1],
    [-2.2, 0.8],
    [1.4, 2.6],
    [-1, 4.4],
    [2, 9],
    [26, 12],
    [26, -12]
];
const TAIL_TIP_SLICE = 19;

/** Returns the bones that were drawn */
export function drawFox(paint: FoxPaint, fox: Fox): Bones {
    const bones = bonesOf(fox);
    const curled = fox.now.bend;
    const tail = smooth(bones.tail);
    const legs = bones.legs.slice().sort((a, b) => a.z - b.z);
    const isNear = ({ foot }: Leg) =>
        foot.hind ? foot.side * bones.face > 0.3 : foot.side * bones.face > 0 || Math.abs(bones.face) < 0.8;
    const scratches = ({ foot }: Leg) => foot.mode === "free";

    drawShadow(paint, fox, bones);
    drawTail(paint, tail);
    if (curled < 70) {
        legs.filter(leg => !isNear(leg)).forEach(leg => drawLeg(paint, fox, leg, true));
    }
    const body = chain(bones.neck, chain(bones.spine));
    paint.tone(body, FUR, 6, { shade: 17 });
    legs.filter(leg => isNear(leg) && !scratches(leg)).forEach(leg => drawLeg(paint, fox, leg, false));
    if (curled < 90) {
        drawBib(paint, fox, bones, body);
    }
    drawHead(paint, fox, bones);
    legs.filter(scratches).forEach(leg => drawLeg(paint, fox, leg, false));
    if (bones.tailInFront) {
        drawTail(paint, tail.slice(5), 5);
    }
    return bones;
}

/** A flat shape, thrown away from the fire. It gets smaller below a leap */
function drawShadow(paint: FoxPaint, fox: Fox, { legs, spine }: Bones): void {
    const xs = [...legs.map(leg => leg.paw[0]), spine[0].x, spine[spine.length - 1].x];
    const left = Math.min(...xs) - 4;
    const right = Math.max(...xs) + 5;
    const top = Math.min(-2.6, ...legs.map(leg => leg.foot.z * DEPTH - 1.4));
    const away = -paint.light.x * 5;
    const small = 1 - clamp(fox.air / 40) * 0.5;
    const middle = (left + right) / 2;
    const contour: ShapePoint[] = [
        [left, 0.2],
        [mix(left, right, 0.3) + away, top],
        [mix(left, right, 0.72) + away, top + 0.5],
        [right, -0.2],
        [mix(left, right, 0.8), 1.9],
        [mix(left, right, 0.3), 2.2]
    ];
    paint.fill(
        shape(contour, (x, y) => [middle + (x - middle) * small, y]),
        "rgba(6, 22, 30, .42)"
    );
}

/** first: number of the first slice, when only the end of the tail is drawn */
function drawTail(paint: FoxPaint, slices: Slice[], first = 0): void {
    const direction = (i: number): Point => {
        const a = slices[i - 1];
        const b = slices[i + 1];
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        return [(b.x - a.x) / l, (b.y - a.y) / l];
    };
    const tail = chain(slices);
    for (const [slice, side, size] of TUFTS) {
        addTuft(tail, slices[slice - first], direction(slice - first), side, size);
    }
    paint.tone(tail, FUR, 4.4);

    const start = slices[TAIL_TIP_SLICE - first];
    const [dx, dy] = direction(TAIL_TIP_SLICE - first);
    const tip = polygon(TAIL_TIP.map(([a, s]) => [start.x + dx * a - dy * s, start.y + dy * a + dx * s]));
    paint.inside(tail, () => paint.inside(tip, () => paint.tone(tail, CREAM, 3.6)));
}

function addTuft(tail: Path2D, { x, y, width: r }: Slice, [dx, dy]: Point, side: 1 | -1, size: number): void {
    const at = (along: number, across: number): Point => [
        x + dx * along - dy * side * across,
        y + dy * along + dx * side * across
    ];
    const tip = at(2.6, r + 0.9 * size);
    const inner = at(1.2, r * 0.5);
    tail.moveTo(...at(-2.4, r * 0.86));
    // The order decides whether the tuft adds to the tail or cuts a hole into it
    (side > 0 ? [inner, tip] : [tip, inner]).forEach(point => tail.lineTo(...point));
    tail.closePath();
}

function drawLeg(paint: FoxPaint, fox: Fox, leg: Leg, far: boolean): void {
    const { foot, top, knee, heel, paw } = leg;
    const { hind } = foot;
    const { flat, bare, bend } = fox.now;
    const face = fox.face;
    const free = foot.mode === "free";
    const fur = far ? FAR_FUR : FUR;
    const soot = far ? FAR_SOOT : SOOT;
    const heelRadius = hind ? 1.75 : 1.65;
    const kneeRadius = hind ? (free ? 3.4 : mix(3.5, 4.8, flat)) : 2.8;

    const thigh = new Path2D();
    bone(thigh, ...top, hind ? mix(6.8, 7.6, flat) : 5.2, ...knee, kneeRadius);
    bone(thigh, ...knee, kneeRadius, ...heel, heelRadius);
    const inShade = paint.light.x * face < 0 && hind ? 0.4 : 1;
    paint.tone(thigh, fur, (far ? 2 : 2.4) * inShade, {
        noRim: !far && !free,
        shade: hind ? mix(9, 15, flat) : 6.5
    });
    if (bend > 90) {
        return;
    }

    const toeAngle = -clamp(-foot.angle - 4, 0, 80) * 0.85 * DEGREE;
    const toe: Point = [Math.cos(toeAngle) * face, -Math.sin(toeAngle)];
    const toeEnd: Point = [paw[0] + toe[0] * 2.7, paw[1] + toe[1] * 2.7 + 0.15];
    const shank = new Path2D();
    bone(shank, ...heel, heelRadius, ...paw, 1.45);
    bone(shank, paw[0] - toe[0] * 0.3, paw[1] - toe[1] * 0.3, 1.5, ...toeEnd, 1.2);
    if (hind && bare > 0.4) {
        const toes = new Path2D();
        bone(toes, mix(heel[0], paw[0], 0.55), mix(heel[1], paw[1], 0.55), 1.5, ...paw, 1.45);
        bone(toes, ...paw, 1.5, ...toeEnd, 1.2);
        paint.tone(shank, fur, 1.5, { shade: 9 });
        paint.tone(toes, soot, 1.5);
        return;
    }
    const sockStart = hind ? mix(0.62, 1.05, bare) : 0.3;
    const sock = sockOf([mix(knee[0], heel[0], sockStart), mix(knee[1], heel[1], sockStart)], heel);
    sock.addPath(shank);
    thigh.addPath(shank);
    paint.inside(sock, () => paint.tone(thigh, soot, 1.6, { shade: 2.6 }));
}

/** The dark sock ends in a ragged edge */
function sockOf(start: Point, heel: Point): Path2D {
    const l = Math.hypot(heel[0] - start[0], heel[1] - start[1]) || 1;
    const [ex, ey] = [(heel[0] - start[0]) / l, (heel[1] - start[1]) / l];
    const edge: Point[] = [
        [-2, -6],
        [0.8, -1.5],
        [-1.6, -0.2],
        [1, 1.2],
        [-1, 6],
        [l + 1.8, 6],
        [l + 1.8, -6]
    ];
    return polygon(edge.reverse().map(([a, s]) => [start[0] + ex * a - ey * s, start[1] + ey * a + ex * s]));
}

/** White chest */
function drawBib(paint: FoxPaint, fox: Fox, { neck, spine, face }: Bones, body: Path2D): void {
    const chest = spine[spine.length - 1];
    const ahead = Math.cos((fox.yaw + fox.now.bend * 0.5 * face) * DEGREE);
    const bib = [
        round(chest.x + ahead * 2.8, chest.y + 3.2, 3.6),
        round(mix(chest.x, neck[2].x, 0.5) + ahead * 4.8, mix(chest.y, neck[2].y, 0.4) + 2.4, 4.4),
        round(neck[3].x + ahead * 4.6, neck[3].y + 2.8, 4.4),
        round(neck[5].x + ahead * 3, neck[5].y + 3.4, 4.4)
    ];
    const [{ x, y, width: r }, second] = bib;
    const path = chain(smooth(bib));
    const locks: [across: number, length: number][] = [
        [-0.9, 1.5],
        [-0.1, 2.3],
        [0.7, 1.3]
    ];
    for (const [a, length] of locks) {
        path.moveTo(x + a * r + 1.7, y + r * 0.3);
        path.lineTo(x + a * r * 0.8 + (x - second.x) * 0.2, y + r * 0.75 + length);
        path.lineTo(x + a * r - 1.7, y + r * 0.3);
        path.lineTo(x, y);
        path.closePath();
    }
    paint.inside(body, () => paint.tone(path, CREAM, 4.2));
}
