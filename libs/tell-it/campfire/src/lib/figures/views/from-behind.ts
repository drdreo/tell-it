import { blanket } from "../parts/blanket";
import { PAPER, stick } from "../parts/things";
import { joint, part } from "../pen/light";
import { fold, wrap } from "../pen/shapes";
import { arm, hipX, hipY, leaning, mirroredArm, onlyIn, person, upperBody } from "../rig";
import { headOnNeck } from "./head";

const PAGES = { base: "l", light: 0, shade: 0 } as const;

const openBook = () =>
    part("-12 -10!, 1 -9, 12 -10!, 12.6 9!, 0 9.4, -12.6 9!", person.cover, PAGES) +
    part("-10.6 -10!, 0 -8.6, 10.6 -10!, 11 7!, 0 8.4, -11 7!", PAPER, { ...PAGES, rim: 1.4 }) +
    [-5, -1.6, 1.8].map(y => fold(-9, y, -1.4, y + 0.6, 0.3, 0.9, PAPER.m)).join("");

export function fromBehind(): string {
    const { shoulder, neck, torso } = person.B;
    const shift = person.handShift || 0;
    /** How much smaller than the tallest person */
    const small = neck[1] + 38;

    const onKnee = arm({ shoulder, wrist: [hipX - 13, hipY - 8], hand: "rest", angle: 40 }, { length: 0.82 });
    const otherOnKnee = mirroredArm(
        { shoulder, wrist: [hipX + 12, hipY - 9], hand: "rest", angle: 40 },
        { length: 0.82 }
    );
    const writing = () =>
        arm({ shoulder, wrist: [hipX - 23, hipY - 2 + small * 0.4], hand: "hold", angle: -48 }, { length: 0.94 }) +
        mirroredArm(
            { shoulder, wrist: [hipX + 11, hipY - 13 + small * 0.5], hand: "rest", angle: 0 },
            { length: 0.98 }
        );
    const roasting = mirroredArm(
        { shoulder, wrist: [hipX + 23, hipY - 24 + small * 0.9], hand: "hold", angle: -96 },
        { under: stick(50) }
    );
    const raised = mirroredArm({ shoulder, wrist: [hipX + 25, 16 + shift], hand: "open", angle: -97 });

    return (
        person.seat.B() +
        upperBody(
            onlyIn([0, 2, 3], onKnee) +
                onlyIn([0], otherOnKnee) +
                onlyIn([1], joint("bk", -24, -17.4 + small * 0.5, -9, openBook) + leaning(1, writing)) +
                onlyIn([2], roasting)
        ) +
        upperBody(torso()) +
        upperBody(headOnNeck() + onlyIn([3], raised)) +
        onlyIn([4], wrap("bl", blanket()))
    );
}
