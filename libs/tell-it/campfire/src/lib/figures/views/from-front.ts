import { IdleHand } from "../figure.types";
import { blanket } from "../parts/blanket";
import { lap, legFromFront } from "../parts/legs";
import { TIN, WOOD, bookFromFront, mug } from "../parts/things";
import { points } from "../pen/contour";
import { joint, part } from "../pen/light";
import { wrap } from "../pen/shapes";
import { ArmOptions, arm, hipX, hipY, leaning, mirroredArm, onlyIn, person, upperBody } from "../rig";
import { headOnNeck } from "./head";

const HANDS_ON_KNEES: [IdleHand, IdleHand] = [
    [-18, -5, "rest", 78],
    [13, -5, "rest", 40]
];

function legs(): string {
    const { kneeSpread = 16, kneeDrop = 6 } = person.F;
    const right = legFromFront(person, hipX - 6.6, hipY, hipX - kneeSpread + 2, hipY + kneeDrop - 1.6, -3);
    return (
        legFromFront(person, hipX - 6.6, hipY, hipX - kneeSpread, hipY + kneeDrop, 5) +
        `<g transform="translate(${2 * hipX} 0) scale(-1 1)">${right}</g>`
    );
}

/** The part of the cane below the hands */
const cane = () =>
    wrap(
        "cn",
        part(
            points("43.6 63!, 46 63!, 46.4 103.6!, 44 103.6!").map(p => ({ ...p, x: p.x - hipX, y: p.y - hipY })),
            WOOD,
            { shade: 0.5, rim: 0.6 }
        )
    );

function idleArms(): string {
    const { shoulder, idle = HANDS_ON_KNEES } = person.F;
    const [left, right] = idle.map(([x, y, hand, angle, length = 0.84]) => ({
        to: { shoulder, wrist: [hipX + x, hipY + y] as [number, number], hand, angle },
        length
    }));
    return leaning(
        0,
        () =>
            arm(left.to, { length: left.length }) +
            (person.cane ? cane() : "") +
            mirroredArm(right.to, { length: right.length })
    );
}

export function fromFront(): string {
    const f = person.F;
    const shoulder = f.shoulder;
    const shift = person.handShift || 0;
    const holdY = 65 + shift + (f.holdShift || 0);
    const short: ArmOptions = { length: f.armLength || 0.76 };
    const writingHand = (o: ArmOptions) =>
        upperBody(mirroredArm({ shoulder, wrist: [hipX + 9, holdY - 6.4], hand: "pen", angle: -28 }, o));
    const bookHand = (o: ArmOptions) =>
        upperBody(arm({ shoulder, wrist: [hipX - 17, holdY + 4], hand: "hold", angle: -12 }, o));
    const mugHands = (o: ArmOptions) =>
        upperBody(
            arm({ shoulder, wrist: [hipX - 12.4, holdY], hand: "hold", angle: -8 }, o) +
                mirroredArm({ shoulder, wrist: [hipX + 12.4, holdY - 1], hand: "hold", angle: -8 }, o)
        );
    const raised = mirroredArm({ shoulder, wrist: [hipX + 31, 19 + shift], hand: "open", angle: -84 });
    const onKnee = arm({ shoulder, wrist: [hipX - 18, hipY - 5], hand: "rest", angle: 78 }, { length: 0.84 });
    // What is worn over the arms covers the upper arms, the forearms come out below it
    const over = f.over && upperBody(onlyIn([0, 1, 2, 3], f.over()));
    const front: ArmOptions = over ? { ...short, foreArmOnly: true } : short;

    return (
        person.seat.F() +
        upperBody(onlyIn([3], raised)) +
        upperBody((f.legs ? "" : lap(person)) + f.torso()) +
        (f.legs?.() ?? legs()) +
        upperBody(onlyIn([3], onKnee) + onlyIn([0], idleArms())) +
        (over ? onlyIn([1], writingHand(short) + bookHand(short)) + onlyIn([2], mugHands(short)) + over : "") +
        upperBody(onlyIn([0, 1, 2, 3], headOnNeck())) +
        onlyIn(
            [1],
            writingHand(front) +
                joint("bk", hipX, holdY + 1, -3, () => bookFromFront(person.cover, person.top)) +
                bookHand(front)
        ) +
        onlyIn(
            [2],
            joint("mg", hipX, holdY - 3, 0, () => mug(person.top, person.cane ? person.wrap : TIN)) + mugHands(front)
        ) +
        onlyIn([4], wrap("bl", blanket())) +
        onlyIn([4], upperBody(headOnNeck()))
    );
}
