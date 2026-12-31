import { Person } from "../figure.types";
import { cheekFromBehind, faceFromFront, faceFromSide } from "../parts/face";
import { legFromSide } from "../parts/legs";
import { rugSeat } from "../parts/seats";
import { part, plain } from "../pen/light";
import { curlyEdge, fold, fringe, rings, swirl } from "../pen/shapes";
import { skin, tone } from "../pen/tones";
import { hipX, hipY } from "../rig";

const SCARF = tone("#f0a869");

export const curlyHair: Person = {
    upperArm: 17.5,
    forearm: 15.6,
    thigh: 24,
    shin: 22.5,
    sleeve: [
        "0 7 6.4, .3 7.4 6.6, .34 6.8 6.2, .66 7 6.4, .7 6.4 5.8, 1 6.2 5.8",
        "0 6.2 5.8, .3 6.6 6, .36 6 5.4, .7 6 5.6, .76 5.2 4.8, .98 4.8 4.6"
    ],
    leg: ["0 8.6 8, .3 8.4 7.8, 1 6 5.8", "0 5.8 5.8, .35 5.4 6.2, 1 4 4.2"],
    skin: skin("#e0a67c"),
    hair: tone("#623a28", { l: 0.16, r: 0.55 }),
    top: tone("#69aefc", { l: 0.08 }),
    legs: tone("#6d4a72", { l: 0.16 }),
    boot: tone("#c9b28e"),
    sole: tone("#5a3a34"),
    sock: tone("#f0a869"),
    cover: tone("#d9785a"),
    wrap: tone("#3f8a86", { l: 0.14 }),
    seat: rugSeat,
    upperArmPattern: A => rings(A, 7.4, [0.32, 0.68], curlyHair.top.k),
    forearmPattern: F => rings(F, 6.6, [0.33, 0.73], curlyHair.top.k),
    R: {
        hip: [33, 75],
        near: [-4.6, -30],
        far: [11.4, -31],
        neck: [5.6, -37],
        lean: 13,
        nod: -9,
        at: { n0: [50.4, 51.4, "hold", -84, 1], f0: [58, 66, "rest", 24, 1] },
        head(): string {
            const h = curlyHair.hair;
            return (
                part(curlyEdge("-12 3, -17 -4, -18 -13, -14.6 -22, -8 -28, 0 -30, 5 -20, -2 -8, -5 2", 1.8, 2.6), h, {
                    light: 0,
                    rim: 0
                }) +
                faceFromSide({
                    eyes: [
                        [3.2, -10.6, 2.1],
                        [8.5, -10.8, 1.2]
                    ],
                    nose: "7.2 -12.6, 9.2 -11.4, 10.6 -9, 11.2 -6.2, 9.8 -5, 7.6 -5.2, 6.7 -6.3, 7.3 -9",
                    wing: [6.6, -7.4, 7.5, -5.4, 0.8, 0.7],
                    lip: "#a03c3e",
                    mouth: [7, -2.2, 2.6],
                    blush: 0.24,
                    browWidth: 1.5,
                    brow: "#3a2018",
                    ink: "#3a2216"
                }) +
                plain("-4.6 -5.6, -3.4 -5, -3.6 -2, -4.8 -1.2, -5.8 -3", SCARF.l) +
                part(
                    curlyEdge(
                        "-7 1, -9.6 -4, -11 -14, -8 -24, 0 -29.6, 8 -27.6, 12 -22, 10.6 -17, 6 -18.4, 2 -16.4, -1.4 -13, -4 -11.6, -5 -5",
                        1.8,
                        2.6
                    ),
                    h,
                    { light: 9, rim: 1.2, shade: 3 }
                ) +
                swirl(
                    [
                        [-9, -16, 1],
                        [-5, -22, 1],
                        [1, -25, 1.1],
                        [-14, -9, 1],
                        [-13, -17, 1],
                        [5, -21.6, 1],
                        [-8, -8, 0.9],
                        [-3.6, -16, 1]
                    ],
                    h.k
                ) +
                swirl(
                    [
                        [6, -25.6, 1],
                        [9, -20, 0.8]
                    ],
                    h.r
                )
            );
        },
        torso(): string {
            const c = curlyHair.top;
            return (
                part(
                    "0 -38, -8 -35, -14 -28, -15.8 -21, -15 -19, -16.8 -12, -15.8 -9.4, -16.6 -2, -14 5, -4 9, 9 8, 15.8 2, 17.6 -6, 16.8 -9, 18 -16, 17 -19, 17.4 -26, 14.6 -33, 9 -38",
                    c,
                    { light: 9, rim: 1.2, shade: 4 }
                ) +
                fold(-15.6, -19.6, 17.2, -19.4, 3, 1.1, c.k) +
                fold(-16.2, -9.8, 17.4, -9, 3, 1.1, c.k) +
                fold(-15, 1, 16, 2, 2.4, 1.1, c.k) +
                fold(11.6, -34, 12.8, 7, -1.6, 1.2, c.k) +
                part("4 -30, 10 -31, 13.6 -20, 14 -12!, 10.6 -10.6!, 7.6 -12!, 6 -22", SCARF, {
                    light: 4,
                    rim: 1,
                    shade: 1.6
                }) +
                fringe("7.6 -12, 10.6 -10.6, 14 -12", 3, SCARF.m, 1.4) +
                part("-6 -39.6, 2 -38, 9.6 -40, 13 -36.6, 11 -31.4, 3 -29.4, -5 -31.6, -8.6 -35.6", SCARF, {
                    light: 5,
                    rim: 1.1,
                    shade: 2
                }) +
                fold(-7, -35.6, 11.6, -35.6, 3, 1, SCARF.k) +
                fold(-3, -32, 10, -33, 1.6, 0.8, SCARF.k)
            );
        },
        legs: () => [
            legFromSide(curlyHair, hipX + 6, hipY - 1, 2, 60, -14),
            legFromSide(curlyHair, hipX - 1, hipY, -4, 97)
        ]
    },
    F: {
        idle: [
            [-5, -7, "hold", 4, 0.84],
            [5.6, -31, "hold", -84, 0.9]
        ],
        lean: 3,
        hip: [45, 76.6],
        shoulder: [-13, -28.6],
        neck: [0, -36],
        head(): string {
            const h = curlyHair.hair;
            return (
                part(
                    curlyEdge(
                        "-9 6, -16 0, -18.6 -10, -15.6 -21, -8 -28.4, 1 -30.6, 10 -28, 17 -20.6, 18.8 -10, 15.6 0, 9 6, 0 2",
                        1.8,
                        2.7
                    ),
                    h,
                    { base: "m", shade: 0, rim: 1 }
                ) +
                swirl(
                    [
                        [-15, -6, 1],
                        [-14, -14, 1],
                        [12, -6, 1],
                        [13, -14, 1],
                        [-12.6, 1, 1],
                        [11, 1, 1]
                    ],
                    h.k
                ) +
                faceFromFront({
                    lip: "#a03c3e",
                    mouth: [0.2, -1.2, 2.9],
                    blush: 0.22,
                    browWidth: 1.6,
                    brow: "#3a2018",
                    ink: "#3a2216",
                    ear: false
                }) +
                plain("-9.6 -5, -8.4 -4.4, -8.6 -1.4, -9.8 -.6, -10.8 -2.4", SCARF.l) +
                plain("9.6 -5, 8.4 -4.4, 8.6 -1.4, 9.8 -.6, 10.8 -2.4", SCARF.l) +
                part(
                    curlyEdge(
                        "-10.8 -7, -12 -15, -8 -23, -1 -26.6, 7 -25, 11.6 -18, 11 -7, 8.6 -13.6, 4 -17.4, -2 -16.6, -7 -14",
                        1.6,
                        2.5
                    ),
                    h,
                    { shade: 3.4, rim: 0.9 }
                ) +
                swirl(
                    [
                        [-8, -17, 1],
                        [-3, -21, 1],
                        [3, -20.4, 1],
                        [7, -16.6, 0.9],
                        [-1, -25, 1]
                    ],
                    h.m
                )
            );
        },
        torso(): string {
            const c = curlyHair.top;
            return (
                part(
                    "-6 -36, -12.6 -32.6, -15 -26, -16.4 -20, -15.6 -18.4, -17 -11, -16 -9, -16.4 -2, -13 3, 0 5, 13 3, 16.4 -2, 16 -9, 17 -11, 15.6 -18.4, 16.4 -20, 15 -26, 12.6 -32.6, 6 -36",
                    c,
                    { shade: 3.4, rim: 1.3 }
                ) +
                [-18.6, -9, -0.4].map(y => fold(-16, y, 16, y, 1.8, 1.1, c.m)).join("") +
                fold(0.6, -30, 0.6, 5, 0.4, 1.3, c.m) +
                part("2.4 -29, 7.6 -29.6, 9.4 -18, 9 -11!, 5.6 -10!, 2.6 -11.2!, 3 -20", SCARF, {
                    shade: 1.4,
                    rim: 1
                }) +
                fringe("2.6 -11, 5.6 -9.8, 9 -10.8", 3, SCARF.m, 1.4) +
                part("-8.6 -37, -3 -34.6, 3 -34.6, 8.6 -37, 11.4 -33, 9 -28.6, 0 -26.4, -9 -28.6, -11.4 -33", SCARF, {
                    shade: 1.6,
                    rim: 1.2
                }) +
                fold(-9.6, -32.6, 9.8, -32.4, 2.6, 1, SCARF.m) +
                fold(-5, -28.8, 9, -30.6, 0.8, 0.8, SCARF.m)
            );
        }
    },
    B: {
        hip: [45, 79.6],
        shoulder: [-13.6, -30.4],
        neck: [0, -38],
        head(): string {
            const h = curlyHair.hair;
            return (
                cheekFromBehind(false) +
                part(
                    curlyEdge(
                        "-8 6, -15.6 1, -18.6 -9, -16 -20.6, -8.6 -28.4, .6 -30.8, 9 -28.4, 14.4 -21.6, 15 -14, 10.6 -9, 9.4 -2, 6 5, -1 8",
                        1.9,
                        2.7
                    ),
                    h,
                    { light: 6, rim: 1.5, shade: 4 }
                ) +
                swirl(
                    [
                        [-13, -6, 1],
                        [-12, -15, 1],
                        [-7, -22, 1.1],
                        [-1, -26, 1],
                        [4, -20, 1.1],
                        [-6, -12, 1.1],
                        [0, -15, 1],
                        [5, -10, 1],
                        [-8, -2, 1],
                        [-1, -5, 1],
                        [3, 0, 1],
                        [9, -17, 1]
                    ],
                    h.k
                ) +
                plain("9.4 -5.4, 10.6 -4.8, 10.4 -2, 9.2 -1.2, 8.4 -3", SCARF.l)
            );
        },
        torso(): string {
            const c = curlyHair.top;
            return (
                part(
                    "-6 -38, -13 -34.6, -16 -28, -17.4 -21, -16.6 -19.4, -18.2 -11.6, -17.2 -9.6, -18 -1, -15 8, 0 10, 15 8, 18 -1, 17.2 -9.6, 18.2 -11.6, 16.6 -19.4, 17.4 -21, 16 -28, 13 -34.6, 6 -38",
                    c,
                    { light: 8, rim: 1.5, shade: 4 }
                ) +
                [-20, -10, 0].map(y => fold(-17, y, 17, y, 2.4, 1.3, c.k)).join("") +
                part("-9 -38.6, 0 -36, 9 -38.6, 11.6 -34, 8 -30.4, 0 -28.6, -8 -30.4, -11.6 -34", SCARF, {
                    light: 4,
                    rim: 1.3,
                    shade: 2
                }) +
                fold(-9.6, -34, 9.8, -34, 3, 1, SCARF.k)
            );
        }
    }
};
