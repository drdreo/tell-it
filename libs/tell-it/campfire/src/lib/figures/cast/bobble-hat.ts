import { Person } from "../figure.types";
import { cheekFromBehind, faceFromFront, faceFromSide } from "../parts/face";
import { legFromSide } from "../parts/legs";
import { crateSeat } from "../parts/seats";
import { WHITE } from "../parts/things";
import { part } from "../pen/light";
import { buttons, fold, folds, fringe, knits } from "../pen/shapes";
import { skin, tone } from "../pen/tones";
import { hipX, hipY } from "../rig";

/** The outline of the bobble, moved to the side by x */
const bobbleOutline = (x: number) =>
    "-4.8 -32, -6.2 -33.8, -5.6 -35.2!, -6.4 -37, -4.8 -38.4!, -4.4 -40.2, -2.4 -40.4!, -.8 -41.8, .8 -40.6!, 3.4 -40.8, 4 -39!, 6 -37.8, 5.4 -35.8!, 6.4 -34, 4.8 -32, 0 -30"
        .split(",")
        .map(q => {
            const [a, b] = q.trim().split(" ");
            return `${+a + x} ${b}`;
        })
        .join(",");

const KNIT = tone("#ffa3b4");

export const bobbleHat: Person = {
    upperArm: 17.4,
    forearm: 15.6,
    thigh: 24,
    shin: 22,
    sleeve: ["0 6 5.8, .5 5.6 5.4, 1 5 5", "0 5 5, .5 5 5.2, 1 5.4 5.6"],
    leg: ["0 8.6 8, 1 6.2 6", "0 6 6, 1 4.6 4.8"],
    skin: skin("#f4cdb2"),
    hair: tone("#d9a656", { m: 0.42 }),
    top: tone("#7a62a6", { l: 0.16 }),
    legs: tone("#46566f", { l: 0.16 }),
    boot: tone("#7f4a35"),
    sole: tone("#33202a"),
    sock: tone("#ffa3b4"),
    cover: tone("#f0a869"),
    wrap: tone("#e0b27a"),
    seat: crateSeat,
    cuff: F =>
        part(`${F - 3.4} -5.4, ${F} -5.6, ${F + 0.4} 5.6, ${F - 3.4} 5.4`, bobbleHat.top, {
            light: 2,
            rim: 0.8,
            shade: 1.4
        }) + fold(F - 3.6, -5, F - 3.6, 5, -0.6, 1, bobbleHat.top.k),
    R: {
        hip: [33, 75],
        near: [-4.4, -30],
        far: [10.6, -31],
        neck: [5.8, -37],
        lean: -7,
        nod: 5,
        at: { n0: [15, 77, "rest", 128, -1], f0: [56, 66, "rest", 24, 1] },
        head(): string {
            const h = bobbleHat.hair;
            return (
                part("-7 -17, -10.6 -9, -12.6 0, -12 9, -8.4 13.6, -4.4 9, -3 1, -3 -14", h, { light: 4, rim: 1 }) +
                fold(-8.6, -9, -9.6, 10, 1.4, 0.8, h.k) +
                fold(-6, -6, -6.6, 9, 0.8, 0.8, h.k) +
                faceFromSide({
                    ear: false,
                    blush: 0.38,
                    lip: "#b0444c",
                    eyes: [
                        [3.3, -10.4, 2.1],
                        [8.4, -10.6, 1.2]
                    ],
                    ink: "#3f6480",
                    browWidth: 1.2,
                    brow: h.k,
                    nose: "7.4 -11, 8.9 -9.8, 11 -7.8, 10.5 -6.1, 8.7 -5.6, 7.1 -6.5, 7.5 -8.6",
                    wing: [7, -7.6, 7.8, -5.8, 0.6, 0.6]
                }) +
                part("-7 -16, -7.6 -8, -6.4 0, -7.4 6, -5 5, -3 -2, -2.4 -9, 1.6 -14.4!, 4 -17", h, {
                    light: 3,
                    rim: 0.9,
                    shade: 1.6
                }) +
                fold(-5.6, -12, -5.4, 2, 0.8, 0.7, h.k) +
                part(bobbleOutline(-3.4), WHITE, { light: 4, rim: 1.1, shade: 2 }) +
                part("-9.6 -16, -12 -21, -10.4 -27.6, -4.6 -31.8, 2.4 -31.8, 8.4 -28, 11 -22, 10 -18", KNIT, {
                    light: 7,
                    rim: 1.2,
                    shade: 3.4
                }) +
                knits(
                    [
                        [-7, -20, -5, -29.6, 5],
                        [-2, -21, -1.4, -30.4, 5],
                        [3.2, -22, 2, -30.4, 5],
                        [7.6, -22.4, 5, -29, 4]
                    ],
                    KNIT.k
                ) +
                part(
                    "-10.8 -12.4, -3 -15, 5 -17.2, 11.2 -17.4, 12.6 -20.4, 11.4 -23.6, 3 -23.6, -5 -21.6, -11.8 -18.4, -12.8 -15",
                    KNIT,
                    { light: 7, rim: 1.2, shade: 2.4 }
                ) +
                [-9.6, -6.4, -3.2, 0, 3.2, 6.2, 9]
                    .map((x, i) => fold(x, -13.8 - i * 0.6, x + 0.6, -20 - i * 0.5, 0.8, 1, KNIT.k))
                    .join("")
            );
        },
        torso(): string {
            const c = bobbleHat.top;
            return (
                part(
                    "0 -37, -8 -34, -14 -26, -15.4 -13, -15.4 0, -18 8!, -4 10.6, 10 10, 21 6.6!, 17 -2, 17 -14, 17 -26, 14 -33, 9 -37",
                    c,
                    { light: 9, rim: 1.2, shade: 4 }
                ) +
                fold(10, -28, 14.6, 9, -1.8, 1.3, c.k) +
                [
                    [12.6, -20],
                    [13.6, -13],
                    [14.6, -6]
                ]
                    .map(([x, y]) => `<circle cx="${x + 0.8}" cy="${y}" r="1" fill="${c.r}"/>`)
                    .join("") +
                part("-15.4 -7!, 0 -4.6, 17 -7!, 17 -3.8!, 0 -1.2, -15.4 -3.6!", c, {
                    base: "k",
                    light: 5,
                    shade: 0,
                    rim: 0.8
                }) +
                part("4.6 -30, 11 -31, 13.6 -22, 13 -9.4!, 9.8 -8.6!, 6.4 -10!, 6 -20", KNIT, {
                    light: 4,
                    rim: 1,
                    shade: 2
                }) +
                knits(
                    [
                        [8.4, -11, 8.4, -26, 6],
                        [11.2, -11, 11.4, -26, 6]
                    ],
                    KNIT.k
                ) +
                fringe("6.4 -10, 9.8 -8.6, 13 -9.4", 4, KNIT.m, 1.5) +
                part("-9 -38.6, 0 -36.6, 9.6 -39.4, 14.6 -35, 13.4 -28.4, 5 -25, -5 -26.6, -11.4 -31", KNIT, {
                    light: 7,
                    rim: 1.3,
                    shade: 3
                }) +
                fold(-10.6, -33, 13.6, -32.6, 3.6, 1.4, KNIT.k) +
                knits(
                    [
                        [-7, -29.6, 12, -29, 7],
                        [-6, -35, 11, -36, 6]
                    ],
                    KNIT.k
                )
            );
        },
        legs: () => [
            legFromSide(bobbleHat, hipX + 6, hipY - 1, -7, 86),
            legFromSide(bobbleHat, hipX - 1, hipY, 0, 104, 6)
        ]
    },
    F: {
        idle: [
            [2, -3, "rest", 10, 1],
            [-1, -7, "rest", 20, 0.9]
        ],
        lean: -3,
        hip: [45, 76.6],
        shoulder: [-12.8, -28.6],
        neck: [0, -36],
        head(): string {
            const h = bobbleHat.hair;
            return (
                part("-8 -18, -11.4 -9, -13 1, -12 11, -7.6 14, -5 6, 5 6, 8 13, 12.4 10, 12.8 0, 11.2 -9, 8 -18", h, {
                    shade: 3,
                    rim: 1.2
                }) +
                faceFromFront({
                    ear: false,
                    blush: 0.36,
                    lip: "#b0444c",
                    browWidth: 1.2,
                    brow: h.k,
                    ink: "#3f6480",
                    nose: "-.9 -10.4, .9 -10.4, 1.9 -7, 2.2 -5.4, 0 -4.5, -2.2 -5.4, -1.9 -7"
                }) +
                part("-7 -17, -9.6 -10, -10.4 0, -9.4 8, -7.4 7, -7.2 -1, -8.2 -8, -5 -14.6!, -1 -17", h, {
                    shade: 1.6,
                    rim: 0.9
                }) +
                part("6 -17, 9.4 -10, 10.6 0, 10 9, 7.8 7, 7.4 -1, 8.2 -8, 5.6 -14.6!, 1 -17", h, {
                    shade: 1.6,
                    rim: 0.9
                }) +
                fold(-9.6, -6, -10.4, 9, 0.8, 0.8, h.m) +
                fold(9.8, -6, 10.6, 9, -0.8, 0.8, h.m) +
                part(bobbleOutline(0), WHITE, { shade: 2, rim: 0.9 }) +
                part("-10.4 -18, -11.6 -24, -7.8 -30.2, 0 -32.4, 7.8 -30.2, 11.6 -24, 10.4 -18", KNIT, {
                    shade: 4,
                    rim: 0.8
                }) +
                knits(
                    [
                        [-7.4, -22, -5, -29.4, 4],
                        [-2.6, -22.6, -1.8, -31, 5],
                        [2.4, -22.6, 1.8, -31, 5],
                        [7.2, -22, 5, -29.4, 4]
                    ],
                    KNIT.m
                ) +
                part("-11.4 -14, 0 -16.4, 11.4 -14, 12.8 -18, 11.6 -21.6, 0 -23.6, -11.6 -21.6, -12.8 -18", KNIT, {
                    shade: 2.6,
                    rim: 1.3
                }) +
                [-9, -6, -3, 0, 3, 6, 9]
                    .map(x =>
                        fold(
                            x,
                            -15.4 + Math.abs(x) * 0.1,
                            x * 1.02,
                            -22 + Math.abs(x) * 0.08,
                            x < 0 ? 0.6 : -0.6,
                            1,
                            KNIT.m
                        )
                    )
                    .join("")
            );
        },
        torso(): string {
            const c = bobbleHat.top;
            return (
                part(
                    "-6 -36, -12.6 -32, -15.4 -20, -14.6 -8, -17.4 3!, 0 6, 17.4 3!, 14.6 -8, 15.4 -20, 12.6 -32, 6 -36",
                    c,
                    { shade: 3.4, rim: 1.3 }
                ) +
                fold(1.6, -24, 2, 6, 0.8, 1.3, c.m) +
                buttons(
                    [
                        [4.6, -18],
                        [4.6, -4]
                    ],
                    c.r
                ) +
                part("-14.8 -11.6!, 0 -9.6, 14.8 -11.6!, 14.6 -8!, 0 -6, -14.6 -8!", c, {
                    base: "m",
                    shade: 0,
                    rim: 0.8
                }) +
                part("-8.6 -27, -3 -28, -1.6 -16, -2.6 -5!, -6 -4.4!, -9.2 -5.6!, -8 -17", KNIT, {
                    shade: 1.6,
                    rim: 1.1
                }) +
                knits(
                    [
                        [-6.8, -7, -6.4, -24, 7],
                        [-4, -7, -4, -24, 7]
                    ],
                    KNIT.m
                ) +
                fringe("-9.2 -5.4, -6 -4.2, -2.6 -5", 4, KNIT.m, 1.5) +
                part("-10 -38, 0 -34.6, 10 -38, 14 -32, 10.4 -26, 0 -23.4, -10.4 -26, -14 -32", KNIT, {
                    shade: 2.2,
                    rim: 1.4
                }) +
                fold(-12.6, -32, 12.6, -32, 4, 1.4, KNIT.m) +
                knits(
                    [
                        [-10, -29, 10, -29, 7],
                        [-9, -34.4, 9, -34.4, 6]
                    ],
                    KNIT.m
                )
            );
        }
    },
    B: {
        hip: [45, 79.6],
        shoulder: [-13, -30.4],
        neck: [0, -38],
        head(): string {
            const h = bobbleHat.hair;
            return (
                cheekFromBehind(false) +
                part("-9 -17, -11 -8, -11.8 3, -9.6 13, -4 16.4, 2 14.6, 6.4 15.6, 8.6 9, 7.4 0, 6.8 -8, 7.4 -17", h, {
                    light: 6,
                    rim: 1.5,
                    shade: 4
                }) +
                folds(
                    [
                        [-7.6, -10, -7, 13, 1.4],
                        [-3, -10, -2.4, 14, 1],
                        [1.6, -10, 2.4, 13, -0.8],
                        [4.8, -8, 5.6, 11, -0.8]
                    ],
                    0.9,
                    h.k
                ) +
                part(bobbleOutline(0), WHITE, { light: 5, rim: 1.3, shade: 2 }) +
                part("-10.4 -18, -11.8 -24, -7.8 -30.4, 0 -32.6, 7.6 -30.4, 11.2 -24, 10 -18", KNIT, {
                    light: 7,
                    rim: 1.5,
                    shade: 3
                }) +
                knits(
                    [
                        [-7.4, -21.6, -5, -29.4, 4],
                        [-2.6, -22, -1.8, -31, 5],
                        [2.4, -22, 1.8, -31, 5],
                        [7, -21.6, 5, -29.4, 4]
                    ],
                    KNIT.k
                ) +
                part("-11.6 -13.4, 0 -14.4, 10.6 -14.8, 12 -18.4, 11 -21.8, 0 -22.4, -11.6 -21, -12.8 -17.4", KNIT, {
                    light: 4,
                    rim: 1.2,
                    shade: 2
                }) +
                [-9, -6, -3, 0, 3, 6, 8.6].map(x => fold(x, -14.6, x * 1.02, -20.8, 0.6, 1, KNIT.k)).join("")
            );
        },
        torso(): string {
            const c = bobbleHat.top;
            return (
                part(
                    "-6 -38, -13 -34, -16.4 -20, -15.4 -8, -18.6 8!, 0 12, 18.6 8!, 15.4 -8, 16.4 -20, 13 -34, 6 -38",
                    c,
                    { light: 8, rim: 1.5, shade: 4 }
                ) +
                part("-15.8 -10!, 0 -7.4, 15.8 -10!, 15.6 -6!, 0 -3.4, -15.6 -6!", c, {
                    base: "k",
                    light: 3,
                    rim: 0.8,
                    shade: 0
                }) +
                fold(0, -4, 0.4, 11, 0.4, 1.4, c.k) +
                part("-10 -40, 0 -37, 10 -40, 14.6 -34, 10.6 -28, 0 -25.6, -10.6 -28, -14.6 -34", KNIT, {
                    light: 5,
                    rim: 1.5,
                    shade: 2.6
                }) +
                fold(-13, -34, 13, -34, 4, 1.4, KNIT.k) +
                knits([[-10, -31, 10, -31, 7]], KNIT.k)
            );
        }
    }
};
