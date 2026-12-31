import { Tone } from "./pen/tones";

/** How a person is drawn: from the side, from the front, from behind. Left and right share one drawing */
export type View = "R" | "F" | "B";
/** listen, write, wait, yes, away: the index of a pose in every list of this folder */
export type PoseIndex = 0 | 1 | 2 | 3 | 4;
export type Pair = [number, number];
export type HandShape = "hold" | "open" | "rest" | "pen";
/** Wrist on the figure's sheet, kind of hand, its angle, and to which side the elbow bends */
export type HandPlace = [x: number, y: number, shape: HandShape, angle: number, bend: number];
/** Near or far hand and the index of the pose */
export type HandKey = `${"n" | "f"}${0 | 1 | 2 | 3}`;
/** Wrist from the hip, kind of hand, its angle, and how long the arm looks from here */
export type IdleHand = [x: number, y: number, shape: HandShape, angle: number, length?: number];

interface Drawn {
    hip: Pair;
    /** From the hip */
    neck: Pair;
    /** How the person sits while listening, in degrees */
    lean?: number;
    nod?: number;
    head(): string;
    torso(): string;
}

export interface SideView extends Drawn {
    near: Pair;
    far: Pair;
    /** Moves everything that lies on the knees */
    lap?: Pair;
    at?: Partial<Record<HandKey, HandPlace>>;
    book?: [x: number, y: number, angle: number];
    blanketShift?: number;
    over?(): string;
    /** Far leg, near leg */
    legs?(): [string, string];
}

export interface FrontView extends Drawn {
    shoulder: Pair;
    idle?: [IdleHand, IdleHand];
    holdShift?: number;
    armLength?: number;
    kneeSpread?: number;
    kneeDrop?: number;
    over?(): string;
    legs?(): string;
}

export interface BackView extends Drawn {
    shoulder: Pair;
}

/** One of the people. Lengths are in units of the drawing, which is 90 wide and 108 high */
export interface Person {
    upperArm: number;
    forearm: number;
    thigh: number;
    shin: number;
    handSize?: number;
    handShift?: number;
    blanketWidth?: number;
    /** Height of the ground below the feet */
    ground?: number;
    /** Outlines of upper arm and forearm, of thigh and shin: "t up down, ...", t from 0 to 1 */
    sleeve: [string, string];
    leg: [string, string];
    skin: Tone;
    hair: Tone;
    top: Tone;
    /** The forearm, when it is not in the colour of the top */
    low?: Tone;
    legs?: Tone;
    boot: Tone;
    sole: Tone;
    sock: Tone;
    /** Of the notebook */
    cover: Tone;
    /** The blanket */
    wrap: Tone;
    sneakers?: boolean;
    cane?: boolean;
    seat: Record<View, () => string>;
    upperArmPattern?(length: number): string;
    forearmPattern?(length: number): string;
    cuff?(length: number): string;
    R: SideView;
    F: FrontView;
    B: BackView;
}
