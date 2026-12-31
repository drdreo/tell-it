import { Pair } from "../figure.types";

/** A hand at the head: where the wrist is from the neck, its angle, and how much of the way it has gone (0 to 1) */
export type HandAtHead = [x: number, y: number, angle: number, amount: number];

/** 0 open, 1 looking down, 2 joy, 3 closed */
export type Eyes = 0 | 1 | 2 | 3;
/** 0 smile, 1 calm, 2 laughing, 3 oh */
export type Lips = 0 | 1 | 2 | 3;

/** What one moment asks of the body. Breath, looks, pose and gestures all add to it, then the bones follow */
export interface Moment {
    /** Degrees. The upper body to the fire, the head down */
    lean: number;
    nod: number;
    headX: number;
    headY: number;
    /** Where the eyes look, when it is not where they looked before */
    see: Pair | null;
    eyes: Eyes;
    lips: Lips;
    brow: number;
    /** Swinging of both shins in degrees */
    legs: Pair | null;
    nearAtHead: HandAtHead | null;
    farAtHead: HandAtHead | null;
    /** How far the hands are from where they are drawn */
    nearShift: Pair;
    farShift: Pair;
    nearTurn: number;
    glasses: number;
    hat: number;
    cane: number;
    mug: number;
    /** 1 the whole stick, less when it is pulled back */
    stick: number;
    waveArm: number;
    waveHand: number;
}
