import { Person } from "../figure.types";
import { cheekFromBehind, earFromBehind, faceFromFront, faceFromSide } from "../parts/face";
import { legFromSide } from "../parts/legs";
import { logSeat } from "../parts/seats";
import { part } from "../pen/light";
import { fold, folds } from "../pen/shapes";
import { skin, tone } from "../pen/tones";
import { hipX, hipY } from "../rig";

const TEE = tone("#dd5a45");

export const child: Person = {
    upperArm: 13,
    forearm: 11.5,
    thigh: 16,
    shin: 12,
    handSize: 0.82,
    blanketWidth: 0.86,
    sleeve: ["0 6.4 6, .5 6.4 6, 1 6 5.8", "0 6 5.8, .5 6.2 6, 1.02 6.6 6.4"],
    leg: ["0 6.4 6, 1 4.8 4.8", "0 4.8 4.6, 1 4.2 4.2"],
    skin: skin("#f0bd98"),
    hair: tone("#b5532a"),
    top: tone("#f7c548", { m: 0.4 }),
    legs: tone("#56688f", { l: 0.12 }),
    boot: tone("#3f8f7a"),
    sole: tone("#f1e6d2"),
    sock: tone("#3f8f7a"),
    cover: tone("#69aefc", { l: 0.1 }),
    wrap: tone("#7a5a8f", { l: 0.14 }),
    seat: logSeat,
    cuff: F =>
        part(`${F - 3} -6.8, ${F + 1.4} -7, ${F + 1.8} 0, ${F + 1.2} 6.8, ${F - 3} 6.6, ${F - 2.4} 0`, child.top, {
            light: 2.4,
            rim: 1,
            shade: 1.6
        }) + fold(F - 3, -6, F - 3, 6, -0.8, 1, child.top.k),
    R: {
        hip: [33, 77],
        near: [-4, -18],
        far: [10, -19],
        neck: [4.4, -24],
        lap: [-10, 3.4],
        at: {
            n1: [41.6, 62.6, "pen", 14, 1],
            f1: [54.6, 69, "hold", -30, 1],
            f3: [54, 28, "open", -66, -1],
            n0: [28, 77.6, "rest", 78, -1],
            f0: [52, 71, "rest", 26, 1]
        },
        book: [51.4, 68.6, 4],
        lean: 3,
        nod: -8,
        head(): string {
            const h = child.hair;
            return (
                part("-9 -2, -10.6 -10, -8 -18, 0 -18, -3 -4, -6 0", h, { light: 0 }) +
                faceFromSide({
                    face: "-6.4 -17, 2 -21, 8.4 -18, 9.8 -13.6, 9.2 -11, 10.4 -7.4, 9.4 -2.6, 6 1.6, 2 2, -3.4 -.6, -6.8 -6",
                    nose: "8.2 -8.4, 9.8 -8.8, 11.2 -7.6, 10.8 -6, 9 -5.3, 7.6 -6.4",
                    wing: [7.6, -7.4, 8.4, -5.6, 0.6, 0.6],
                    eyes: [
                        [3, -9.8, 2.2],
                        [8.5, -10, 1.3]
                    ],
                    ink: "#2f4a3c",
                    blush: 0.34,
                    freckles: true,
                    mouth: [7, -2.4, 2.6],
                    browWidth: 1.2
                }) +
                part(
                    "-8.4 -1!, -11.8 -8, -11.6 -16, -8.6 -21!, -9.4 -24.6!, -4.8 -24, -2.6 -28.6!, .6 -25, 5.6 -26.4!, 6.4 -22.8, 11 -21!, 9.6 -17.6, 11 -13.6!, 7 -15.6, 5.6 -13!, 2.6 -16.2, .4 -12.4!, -2.4 -15, -4 -10.6!, -5.4 -11, -6 -6, -6.6 -2!",
                    h,
                    { light: 7, rim: 1.1 }
                ) +
                fold(-8, -18, 1, -23, 2, 0.8, h.k) +
                fold(-8.6, -9, -3, -17, -1.4, 0.8, h.k) +
                fold(1, -17, 5.4, -22, -1, 0.8, h.k)
            );
        },
        torso(): string {
            const c = child.top;
            return (
                part(
                    "-1 -26, -8.4 -22, -13.6 -12, -16.4 1, -15 8.4!, 0 10.4, 14 9.8, 22 6.6!, 19.6 -3, 14.6 -15, 10.4 -23",
                    c,
                    { light: 10, rim: 1.2, shade: 4 }
                ) +
                fold(9.4, -22, 15.4, 9.4, -2.4, 1.2, c.k) +
                [
                    [12.2, -13],
                    [14, -6],
                    [15.4, 1]
                ]
                    .map(([x, y]) => `<path d="M${x - 2.6} ${y}l5.4 -1l.3 1.5l-5.4 1z" fill="${TEE.m}"/>`)
                    .join("") +
                part("-15.6 1.4!, -4 3.8, 8 3.4, 20.6 .2!, 21.4 3!, 8 6.6, -4 7, -16 4.8!", child.sole, {
                    light: 9,
                    rim: 0,
                    shade: 3
                }) +
                part(
                    "-3 -30, -9.4 -26.6, -13.6 -19.6, -9 -13.6, -2 -15, 5 -18, 12 -20.4, 13 -24.4, 9.6 -25.6, 3 -23.4, -2 -24.6",
                    c,
                    { light: 7, rim: 1.1, shade: 2.6 }
                ) +
                fold(-9.4, -20, 9, -22, 3, 1.2, c.k)
            );
        },
        legs: () => [
            legFromSide(child, hipX + 8, hipY + 1, 2, 74, -8),
            legFromSide(child, hipX + 3, hipY + 2, 5, 88, 4)
        ]
    },
    ground: 100.4,
    F: {
        idle: [
            [-8, 2, "rest", 62, 0.92],
            [7, 2, "rest", 62, 0.92]
        ],
        lean: -2,
        hip: [45, 80],
        shoulder: [-10, -17.4],
        neck: [0, -24],
        holdShift: 8,
        armLength: 0.96,
        kneeSpread: 12,
        kneeDrop: 3,
        head(): string {
            const h = child.hair;
            return (
                part("-10 -4, -11.4 -13, -7 -20, 7 -20, 11.4 -13, 10 -4", h, { base: "m", shade: 0, rim: 0 }) +
                faceFromFront({
                    face: "-9 -14, -5 -19, 0 -20, 5 -19, 9 -14, 9.8 -8.4, 8.4 -2, 4.8 2, 0 3.2, -4.8 2, -8.4 -2, -9.8 -8.4",
                    eyes: [
                        [-4.2, -9, 2.2],
                        [4.2, -9, 2.2]
                    ],
                    ink: "#2f4a3c",
                    blush: 0.32,
                    freckles: true,
                    nose: "-.8 -9, .8 -9, 2 -6.6, 2.2 -5, 0 -4, -2.2 -5, -2 -6.6",
                    browWidth: 1.1,
                    mouth: [0.2, -0.8, 3]
                }) +
                part(
                    "-10.4 -5!, -12.4 -12, -10.8 -19.4!, -11 -22.8!, -6.4 -22.6, -4 -26.8!, -.6 -24, 4 -27.4!, 5.4 -23.4, 10.4 -22.8!, 9.8 -19, 12.6 -14!, 10.6 -5!, 9.2 -11, 7.6 -14.8!, 5 -13!, 3 -16.6, .4 -12.6!, -2 -16.4, -5 -12.6!, -6.4 -15.4, -8.8 -10",
                    h,
                    { shade: 3, rim: 0.9 }
                ) +
                fold(-8, -14, -2.6, -22.6, -1.6, 0.8, h.m) +
                fold(1, -15, 5, -23, -1, 0.8, h.m) +
                fold(6.4, -15, 8.6, -20.6, -0.8, 0.8, h.m)
            );
        },
        torso(): string {
            const c = child.top;
            return (
                part("-5 -26, -11 -21.6, -14.6 -9, -17 3!, 0 6.4, 17 3!, 14.6 -9, 11 -21.6, 5 -26", c, {
                    shade: 3.4,
                    rim: 1.4
                }) +
                fold(0, -16, 0.4, 6, 0.5, 1.2, c.m) +
                [-11, -5, 1].map(y => `<path d="M-2.8 ${y}l5.6 -.3l0 1.5l-5.6 .2z" fill="${TEE.l}"/>`).join("") +
                part("-16.2 -2.4!, 0 .2, 16.2 -2.4!, 16.8 .4!, 0 3.2, -16.8 .4!", child.sole, { shade: 1.6, rim: 0 }) +
                part(
                    "-8.6 -27, -13 -21.4, -10 -16.6, -4 -15, 0 -13.6!, 4 -15, 10 -16.6, 13 -21.4, 8.6 -27, 5 -22, 0 -20.4, -5 -22",
                    c,
                    { shade: 2.4, rim: 1.1 }
                )
            );
        }
    },
    B: {
        hip: [45, 82],
        shoulder: [-10, -18.4],
        neck: [0, -26],
        head(): string {
            const h = child.hair;
            return (
                cheekFromBehind(true) +
                part(
                    "-9.4 -1!, -11.6 -9, -10.4 -17.6!, -11.4 -21!, -6.8 -21.6, -5.2 -26!, -1.6 -23.4, 2.4 -27.4!, 4.6 -22.8, 9.4 -22.4!, 8.4 -18, 9.6 -13.6!, 7 -11, 6.4 -5!, 4.6 -3, 3.6 1.6!, 1 -.4, -1.6 2!, -4 -.4, -6.6 1.4!, -7.4 -2",
                    h,
                    { light: 7, rim: 1.3 }
                ) +
                folds(
                    [
                        [-6, -3, -3, -19, -1.6],
                        [-1, -2, 0, -20, -0.8],
                        [3.4, -4, 3, -19, 0.8]
                    ],
                    0.8,
                    h.k
                ) +
                earFromBehind()
            );
        },
        torso(): string {
            const c = child.top;
            return (
                part("-6 -27, -12 -22, -15.4 -9, -18.4 6!, 0 11, 18.4 6!, 15.4 -9, 12 -22, 6 -27", c, {
                    light: 8,
                    rim: 1.5,
                    shade: 4
                }) +
                part("-17.2 0!, 0 4.4, 17.2 0!, 17.8 3!, 0 7.4, -17.8 3!", child.sole, { light: 6, rim: 0, shade: 1 }) +
                part(
                    "-9.4 -28, -14.4 -22, -12.4 -14, -6 -9.4, 0 -7, 6 -9.4, 12.4 -14, 14.4 -22, 9.4 -28, 4 -22.6, 0 -21.6, -4 -22.6",
                    c,
                    { light: 5, rim: 1.4, shade: 3 }
                ) +
                fold(-9.6, -20, 9.6, -20, 5, 1.4, c.k) +
                fold(0, -14, 0, -7.4, 0.3, 0.9, c.k)
            );
        }
    }
};
