import { HandKey, HandPlace, PoseIndex } from "../figure.types";
import { blanket } from "../parts/blanket";
import { legFromSide } from "../parts/legs";
import { WOOD, bookFromSide, stick } from "../parts/things";
import { joint, part } from "../pen/light";
import { wrap } from "../pen/shapes";
import { arm, hipX, hipY, leaning, onlyIn, person, upperBody } from "../rig";
import { headOnNeck } from "./head";

/** Where the wrists go. A person can have an own place (at) or move all of them (lap) */
const HAND_PLACES: Record<HandKey, HandPlace> = {
    n0: [51, 67, "rest", 16, 1],
    n1: [49.4, 53.2, "pen", 12, 1],
    n2: [52, 62, "hold", -13, 1],
    n3: [49, 67, "rest", 12, 1],
    f0: [60, 65, "rest", 24, 1],
    f1: [64, 61, "hold", -30, 1],
    f2: [62, 65, "rest", 20, 1],
    f3: [63, 14, "open", -68, -1]
};
const AWAKE: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];

function handPlace(key: HandKey): HandPlace {
    const own = person.R.at?.[key];
    if (own) {
        return own;
    }
    const [x, y, ...hand] = HAND_PLACES[key];
    const [dx, dy] = person.R.lap || [0, 0];
    return [x + (key === "f3" ? dx * 0.6 : dx), y + dy, ...hand];
}

function bookPlace(): [number, number, number] {
    const [dx, dy] = person.R.lap || [0, 0];
    return person.R.book || [60 + dx, 60 + dy, 0];
}

const cane = () =>
    part("3.4 -2!, 6 -2!, 9.4 40.6!, 7.4 40.8!", WOOD, { light: 1, rim: 0.6, shade: 0.5 }) +
    part("-2 -4.4, 4 -5.6, 9.6 -5, 11 -3, 8 -2.4, 3 -2.4, -1.6 -2", WOOD, { light: 2, rim: 0.7, shade: 1 });

function heldInNearHand(pose: PoseIndex): string {
    if (pose === 2) {
        return stick(48);
    }
    return pose === 0 && person.cane ? cane() : "";
}

function armIn(pose: 0 | 1 | 2 | 3, side: "near" | "far"): string {
    const near = side === "near";
    const [x, y, hand, angle, bend] = handPlace(`${near ? "n" : "f"}${pose}`);
    const to = { shoulder: person.R[side], wrist: [x, y] as [number, number], hand, angle, bend };
    return onlyIn(
        [pose],
        leaning(pose, () => arm(to, near ? { side: "n", under: heldInNearHand(pose) } : {}))
    );
}

const arms = (side: "near" | "far") => AWAKE.map(pose => armIn(pose, side)).join("");

const thumb = () =>
    joint("", 6.5, -1.5, -150, () =>
        part("-1.6 -1.4, 2 -1.6, 4.6 -.8, 4.8 .6, 2 1.4, -1.6 1.4", person.skin, { light: 1.4, rim: 0.5, shade: 0.5 })
    );

export function fromSide(): string {
    const r = person.R;
    const [farLeg, nearLeg] = r.legs?.() ?? [
        legFromSide(person, hipX + 5, hipY - 1, -8, 78),
        legFromSide(person, hipX - 1, hipY, -3, 95)
    ];
    return (
        person.seat.R() +
        upperBody(arms("far")) +
        farLeg +
        upperBody(r.torso() + headOnNeck()) +
        nearLeg +
        onlyIn(
            [1],
            joint("bk", ...bookPlace(), () => bookFromSide(person.cover) + thumb())
        ) +
        upperBody(arms("near") + (r.over ? onlyIn(AWAKE, r.over()) : "")) +
        onlyIn([4], wrap("bl", blanket()))
    );
}
