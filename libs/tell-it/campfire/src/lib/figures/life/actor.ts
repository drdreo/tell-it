import { Seat } from "../../stage/seats";
import { Pair, PoseIndex, View } from "../figure.types";
import { between } from "./easing";
import { Gesture } from "./gestures";

/** Somebody at the fire, as the stage knows them */
export interface Sitter {
    element: HTMLElement;
    seat: Seat;
    pose: PoseIndex;
    me: boolean;
}

export type ArmSide = "n" | "f";

/** One drawn arm. The angles are those of the drawing, everything moves relative to them */
export interface Arm {
    shoulder: Pair;
    upper: number;
    lower: number;
    bend: number;
    wrist: Pair;
    upperAngle: number;
    lowerAngle: number;
    handAngle: number;
    /** Of the hand on the screen */
    angle: number;
    /** The drawing repeats an arm for several poses: the keys of upper arm, forearm and hand of each */
    joints: [string, string, string][];
}

/** Angles of upper arm, forearm and hand */
export interface ArmAngles {
    a: number;
    b: number;
    hand: number;
}

type ArmState = Record<ArmSide, ArmAngles | null>;

/** Classes in the drawing of things that move */
const MOVING_PARTS = ["up", "hd", "ir", "br", "bk", "mg", "bl", "st", "sf", "mm", "ts", "sm", "gl", "ht", "cn", "sh"];
const POSES_WITH_ARMS = [0, 1, 2, 3] as const;

/** Values that follow what they should be with a delay */
export type Glide = "nod" | "headX" | "headY" | "eyeX" | "eyeY" | "brow" | "lean";

/** One person who moves: the drawing, its joints and what they are doing. All times are seconds on the clock of the people */
export class Actor {
    readonly drawing: SVGGElement;
    readonly look: number;
    readonly view: View;
    readonly hip: Pair;
    readonly neck: Pair;
    readonly restLean: number;
    readonly restNod: number;
    readonly arms: Partial<Record<ArmSide, Arm>>[] = [{}, {}, {}, {}, {}];
    readonly parts: Record<string, SVGElement[]> = {};
    /** Everybody breathes at an own pace */
    readonly pace: number;
    readonly phase: number;

    pose: PoseIndex;
    /** The pose they are changing to */
    goal: PoseIndex;
    since: number;
    left = 0;
    /** When what they hold is put down and the next pose begins, 0: they are not changing */
    leaving = 0;
    before: ArmState | null = null;
    now: ArmState = { n: null, f: null };

    glide: Partial<Record<Glide, number>> = {};
    see: Pair = [0, 0];
    /** 0 to 1: how afraid, how attentive */
    dread = 0;
    heed = 0;
    laughedAt = -99;
    amazedAt = -99;
    greetedAt = -99;
    lookedBackAt = -99;
    nextBlink: number;
    nextGlance: number;
    nextGesture: number;
    nextLookBack: number;
    glanceAt: Actor | null = null;
    shutUntil = 0;
    /** Angle of the marshmallow around its stick */
    roast: number;
    cycle: number;
    span: number;
    handAtChin = false;
    gesture: { play: Gesture; from: number } | null = null;
    swinging = false;
    /** Quick movements until then: this one gets all pictures */
    lively = 0;
    waited = 0;

    private readonly transforms: Record<string, string> = {};
    private readonly marks: Record<string, string | number> = {};

    constructor(
        readonly sitter: Sitter,
        now: number
    ) {
        const figure = sitter.element.querySelector(".fig") as SVGElement;
        this.drawing = figure.querySelector(".w") as SVGGElement;
        const [look, hipX, hipY, neckX, neckY, lean, nod] = (this.drawing.dataset["b"] ?? "").split(" ").map(Number);
        this.look = look;
        this.hip = [hipX, hipY];
        this.neck = [neckX, neckY];
        this.restLean = lean;
        this.restNod = nod;
        const classes = this.drawing.classList;
        this.view = classes.contains("wR") ? "R" : classes.contains("wF") ? "F" : "B";
        this.pace = 0.86 + ((look * 5) % 8) * 0.045;
        this.phase = look * 1.7;
        this.parts["fig"] = [figure];
        MOVING_PARTS.forEach(name => (this.parts[name] = this.all("." + name)));
        this.all(".ua").forEach((element, k) => this.addArm(element, k));

        this.pose = this.goal = sitter.pose;
        this.since = now - 9;
        this.nextBlink = now + between(0.5, 4);
        this.nextGlance = now + between(1, 6);
        this.nextGesture = now + between(6, 24);
        this.nextLookBack = now + between(2, 8);
        this.roast = between(0, 6);
        this.cycle = between(0, 4);
        this.span = between(9, 14);
    }

    /** The drawing is still the one that is shown */
    isShown(): boolean {
        return this.sitter.element.isConnected && this.sitter.element.contains(this.drawing);
    }

    move(part: string, transform: string): void {
        if (this.transforms[part] === transform) {
            return;
        }
        this.transforms[part] = transform;
        for (const element of this.parts[part]) {
            element.style.transform = transform;
        }
    }

    /** Picks what the drawing shows: p pose, e eyes, m mouth, f light of the fire */
    mark(name: "p" | "e" | "m" | "f", value: number): void {
        if (this.marks[name] !== value) {
            this.marks[name] = value;
            this.drawing.setAttribute("data-" + name, String(value));
        }
    }

    steamOpacity(value: string): void {
        if (this.marks["steam"] !== value) {
            this.marks["steam"] = value;
            this.parts["sm"][0].style.opacity = value;
        }
    }

    private all(selector: string): SVGElement[] {
        return Array.from(this.drawing.querySelectorAll<SVGElement>(selector));
    }

    private addArm(element: SVGElement, k: number): void {
        const [side, ...measures] = (element.dataset["r"] ?? "").split(" ");
        const [x, y, upper, lower, bend, wristX, wristY, a, b, c, angle] = measures.map(Number);
        const joints: [string, string, string] = ["ua" + k, "fa" + k, "ha" + k];
        this.parts[joints[0]] = [element];
        this.parts[joints[1]] = [element.querySelector(".fa") as SVGElement];
        this.parts[joints[2]] = [element.querySelector(".ha") as SVGElement];
        const shownIn = element.closest(".v")?.classList;
        for (const pose of POSES_WITH_ARMS) {
            if (shownIn?.contains("v" + pose)) {
                const arm = (this.arms[pose][side as ArmSide] ??= {
                    shoulder: [x, y],
                    upper,
                    lower,
                    bend,
                    wrist: [wristX, wristY],
                    upperAngle: a,
                    lowerAngle: b,
                    handAngle: c,
                    angle,
                    joints: []
                });
                arm.joints.push(joints);
            }
        }
    }
}
