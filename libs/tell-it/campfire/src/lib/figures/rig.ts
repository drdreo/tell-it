import { HandShape, Pair, Person, PoseIndex, View } from "./figure.types";
import { HANDS } from "./parts/hands";
import { ContourPoint, DEGREE } from "./pen/contour";
import { joint, mirrored, part, takeLight, turn, turned } from "./pen/light";
import { limb, mirror, reach } from "./pen/shapes";

/** How far the upper body leans in every pose, in degrees */
const LEAN: Record<View, number[]> = { R: [0, 7, 2, -3, 0], F: [0, 0, 0, 0, 0], B: [0, -3, 0, 0, 0] };

/** Who is on the paper right now. The parts of a person look it up here while they are drawn */
export let person: Person;
export let view: View;
export let hipX: number;
export let hipY: number;
let lean = 0;

export function sitDown(who: Person, from: View): void {
    person = who;
    view = from;
    [hipX, hipY] = who[from].hip;
    takeLight(from);
}

/** Shown in these poses only */
export const onlyIn = (poses: PoseIndex[], drawing: string) =>
    `<g class="v ${poses.map(i => "v" + i).join(" ")}">${drawing}</g>`;

/** The upper body turns around the hip */
export function leaning(pose: PoseIndex, draw: () => string): string {
    lean = LEAN[view][pose] + ((pose === 0 && person[view].lean) || 0);
    const drawing = turned(lean, draw);
    lean = 0;
    return drawing;
}

export const upperBody = (drawing: string) =>
    `<g transform="translate(${hipX} ${hipY})"><g class="up">${drawing}</g></g>`;

/** From the figure's sheet into the leaning upper body */
function toUpperBody([x, y]: Pair): Pair {
    const a = -lean * DEGREE;
    const X = x - hipX;
    const Y = y - hipY;
    return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a)];
}

/** Seen from the front and from behind, arms are a little thinner */
const slim = (contour: ContourPoint[]) =>
    contour.map((q, i) => ({ ...q, y: q.y * (i < 2 || i === contour.length - 1 ? 0.84 : 0.9) }));

export interface ArmOptions {
    /** How long the arm looks from here */
    length?: number;
    side?: "n" | "f";
    /** Without the upper arm, because that is drawn elsewhere */
    foreArmOnly?: boolean;
    /** Drawn below the hand: what it holds */
    under?: string;
}

export interface Reach {
    shoulder: Pair;
    /** The wrist on the figure's sheet */
    wrist: Pair;
    hand: HandShape;
    /** Of the hand, on the screen */
    angle: number;
    bend?: number;
}

/** An arm. Its measures stand in data-r, so that it can move later */
export function arm({ shoulder, wrist, hand, angle, bend = 1 }: Reach, options: ArmOptions = {}): string {
    const { length = 1, side = "f", foreArmOnly, under = "" } = options;
    const p = person;
    const [x, y] = shoulder;
    const upper = p.upperArm * length;
    const lower = p.forearm * length;
    const [a, b] = reach(x, y, ...toUpperBody(wrist), upper, lower, bend);
    const measures = [x, y, upper, lower, bend, wrist[0], wrist[1], a, b, angle - turn - a - b, angle];

    const drawHand = () => {
        const drawing = HANDS[hand](p.skin);
        return under + (p.handSize ? `<g transform="scale(${p.handSize})">${drawing}</g>` : drawing);
    };
    const drawForearm = () =>
        joint("ha", lower, 0, angle - turn, drawHand) +
        part(limb(lower, p.sleeve[1]), p.low || p.top, { light: 4, shade: 2.4, on: p.forearmPattern?.(lower) }) +
        (p.cuff?.(lower) ?? "");
    const drawUpperArm = () => {
        const contour = limb(upper, p.sleeve[0]);
        const on = p.upperArmPattern?.(upper);
        return part(view === "R" ? contour : slim(contour), p.top, { light: 4.4, shade: 2.6, on });
    };
    const data = ` data-r="${side} ${measures.map(q => +q.toFixed(2)).join(" ")}"`;
    return joint(
        "ua",
        x,
        y,
        a,
        () => (foreArmOnly ? "" : drawUpperArm()) + joint("fa", upper, 0, b, drawForearm),
        data
    );
}

/** The right side of the picture is drawn as a mirrored left side, the light allows it */
export function mirroredArm(to: Reach, options: ArmOptions = {}): string {
    lean = -lean;
    const wrist: Pair = [2 * hipX - to.wrist[0], to.wrist[1]];
    const drawing = mirrored(() => arm({ ...to, wrist }, { ...options, side: "n" }));
    lean = -lean;
    return mirror(drawing);
}
