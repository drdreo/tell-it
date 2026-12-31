import { Person } from "../figure.types";
import { cheekFromBehind, earFromBehind, faceFromFront, faceFromSide } from "../parts/face";
import { legFromSide } from "../parts/legs";
import { stoolSeat } from "../parts/seats";
import { part } from "../pen/light";
import { fold, folds, rings } from "../pen/shapes";
import { skin, tone } from "../pen/tones";
import { hipX, hipY } from "../rig";

const CAP = tone("#8a7355");

export const grandfather: Person = {
    upperArm: 17.6,
    forearm: 15.8,
    thigh: 23,
    shin: 21.6,
    sleeve: ["0 7.4 6.8, .4 7.2 6.6, 1 6.2 6", "0 6.2 6, .4 6.4 6, .84 5.4 5.2, 1 4.8 4.8"],
    leg: ["0 9.4 8.8, 1 7 6.8", "0 6.8 6.6, .5 6 6.2, 1 5.4 5.6"],
    skin: skin("#dd9f7e"),
    hair: tone("#e6e0d6", { m: 0.46 }),
    top: tone("#f1e6d2", { m: 0.46 }),
    legs: tone("#7a5340"),
    boot: tone("#4f5a55"),
    sole: tone("#2c2430"),
    sock: tone("#b5504a"),
    cover: tone("#6b4331"),
    wrap: tone("#4f6f8f", { l: 0.14 }),
    seat: stoolSeat,
    cane: true,
    forearmPattern: F => rings(F, 6, [0.86, 0.94], grandfather.top.k, 0.6),
    R: {
        hip: [31, 75],
        near: [-5, -30],
        far: [12.6, -31],
        neck: [6, -36],
        lean: 4,
        nod: -3,
        at: { n0: [56, 63, "hold", 0, 1], f0: [59, 62, "hold", 20, 1] },
        head(): string {
            const h = grandfather.hair;
            return (
                part("-8.4 -16, -10 -9, -8.6 -2, -5 0, -3 -8, -3 -16", h, { light: 2, rim: 0.8 }) +
                faceFromSide({
                    face: "-6 -18, 2 -22, 8 -18.8, 9.8 -14.8, 9.2 -12, 10.4 -8.2, 10 -2.6, 7.4 3, 2 4, -3.4 1, -6.4 -6",
                    nose: "7.4 -11.2, 8.8 -10.2, 11.6 -9.9, 13.6 -7.8, 13 -5, 10 -4.1, 7.2 -5, 7.2 -7.8",
                    wing: [7, -7.8, 8.2, -4.9, 1.1, 0.9],
                    brow: h.l,
                    browWidth: 2.2,
                    blush: 0.42,
                    mouth: [8, -0.4, 2.2],
                    ink: "#33424a"
                }) +
                fold(-0.4, -9.6, -2, -8.6, 0.3, 0.5, grandfather.skin.m) +
                fold(4, -4, 4.4, 1.6, -0.9, 0.5, grandfather.skin.m) +
                part("2.6 -2.4!, 5.4 -5.2, 9 -5.4, 12.4 -4.6, 14 -1.6!, 11 -2, 8.6 -2.4, 5.6 -1.2", h, {
                    light: 5,
                    rim: 0.9,
                    shade: 1
                }) +
                fold(5, -2.6, 9.4, -4.6, -0.4, 0.5, h.m) +
                part("-9.8 -15.4, -11.6 -20.4, -8 -26, 0 -28.4, 8 -26, 11.4 -21.4, 10.6 -17.8, 2 -17.4, -5 -15", CAP, {
                    light: 8,
                    rim: 1.1,
                    shade: 3
                }) +
                part("2 -18.6, 9 -20.4, 15.6 -18.6, 16.4 -16.4, 11 -16, 4 -15.8", CAP, {
                    light: 4,
                    rim: 0.9,
                    shade: 1.4
                }) +
                fold(-9.6, -16.4, 9.6, -19.4, -2, 1.1, CAP.k) +
                fold(1, -28, 6, -20.6, -1, 0.8, CAP.k) +
                fold(-7, -25, -4, -18, 1, 0.8, CAP.k)
            );
        },
        torso(): string {
            const c = grandfather.top;
            return (
                part(
                    "0 -38, -9 -35, -15.6 -27, -17.4 -13, -15.6 0, -11 6.4, 0 8.6, 12 7.6, 19.6 2.4, 22 -6, 20.6 -16, 17.6 -26, 14 -33.6, 9 -38",
                    c,
                    { light: 11, rim: 1.3, shade: 4.4 }
                ) +
                `<path d="${[
                    [6.6, 3],
                    [11.6, 3.6]
                ]
                    .map(([x, q]) => {
                        let d = `M${x} -32`;
                        for (let i = 0; i < 6; i++) {
                            d += `q${i % 2 ? -q : q} 3 ${0.6} 6`;
                        }
                        return d;
                    })
                    .join("")}${[
                    [-10, -24],
                    [-11, -8],
                    [-3, -2],
                    [2, -22]
                ]
                    .map(([x, y]) => `M${x} ${y}l2 1.4l2 -1.4M${x + 0.4} ${y + 3}l1.8 1.3l1.8 -1.3`)
                    .join("")}" fill="none" stroke="${c.k}" stroke-width=".8" stroke-linecap="round"/>` +
                part("-14.6 1.4!, 0 4, 14 3, 20.6 -1!, 19.6 3.4, 12 8.6, 0 9.8, -12 7.6", c, {
                    light: 6,
                    rim: 1,
                    shade: 2
                }) +
                [-9, -5, -1, 3, 7, 11, 15]
                    .map((x, i) =>
                        fold(
                            x,
                            3.4 - (i > 4 ? (i - 4) * 0.8 : 0),
                            x + 0.2,
                            8.4 - (i > 4 ? (i - 4) * 1 : 0),
                            0,
                            0.7,
                            c.k
                        )
                    )
                    .join("") +
                part("-4 -39.6, 3 -37.6, 9.6 -39.4, 12 -35.6, 9 -32.4, 2 -31.6, -5 -34", c, {
                    light: 4,
                    rim: 1,
                    shade: 1.6
                })
            );
        },
        legs: () => [
            legFromSide(grandfather, hipX + 9, hipY, -1, 78, -4),
            legFromSide(grandfather, hipX + 1, hipY + 1, 2, 98)
        ]
    },
    F: {
        idle: [
            [-7, -13, "hold", 10, 0.86],
            [6, -15, "hold", 8, 0.86]
        ],
        hip: [45, 76.6],
        shoulder: [-15, -28.6],
        neck: [0, -36],
        head(): string {
            const h = grandfather.hair;
            return (
                part("-9 -18, -11.4 -13, -10.8 -5, -8 -3, -7 -12", h, { shade: 1.4 }) +
                part("9 -18, 11.4 -13, 10.8 -5, 8 -3, 7 -12", h, { shade: 1.4 }) +
                faceFromFront({
                    face: "-9 -16, -5 -20.6, 0 -21.6, 5 -20.6, 9 -16, 9.8 -10, 9.4 -3, 6.4 2.8, 0 4.8, -6.4 2.8, -9.4 -3, -9.8 -10",
                    brow: h.l,
                    browWidth: 2.4,
                    blush: 0.4,
                    ink: "#33424a",
                    mouth: [0.1, 0, 2.6],
                    nose: "-1.3 -11, 1.3 -11, 3 -7, 3.8 -4.6, 0 -3, -3.8 -4.6, -3 -7"
                }) +
                part("-7.6 -.4!, -6 -3.4, -2.6 -4.4, 0 -3.4, 2.8 -4.4, 6.2 -3.4, 7.8 -.2!, 4 -1, 0 -2, -4 -1", h, {
                    shade: 1,
                    rim: 1
                }) +
                fold(-5.6, -2, -1, -3.4, 0.4, 0.5, h.m) +
                fold(5.6, -2, 1, -3.4, -0.4, 0.5, h.m) +
                part("-10.8 -17, -12.4 -21.6, -9 -26.6, 0 -28.6, 8.6 -26.8, 12.2 -21.6, 10.8 -17, 0 -18.4", CAP, {
                    shade: 4,
                    rim: 1
                }) +
                part("-9.8 -14.8!, -9 -18.6, 0 -20.6, 9 -18.6, 9.8 -14.8!, 5 -16.4, 0 -16.8, -5 -16.4", CAP, {
                    shade: 0,
                    rim: 1.3
                }) +
                fold(-9.6, -18.8, 9.6, -18.8, -2.6, 1.2, CAP.k) +
                fold(0, -28, 0.2, -21, 0.4, 0.8, CAP.m) +
                fold(-6, -26.4, -4.4, -20.4, 0.8, 0.7, CAP.m) +
                fold(6, -26.4, 4.4, -20.4, -0.8, 0.7, CAP.m)
            );
        },
        torso(): string {
            const c = grandfather.top;
            return (
                part(
                    "-6 -36, -13.6 -32, -17 -20, -18.6 -8, -16.6 1.6, 0 4.6, 16.6 1.6, 18.6 -8, 17 -20, 13.6 -32, 6 -36",
                    c,
                    { shade: 3.6, rim: 1.4 }
                ) +
                `<path d="${[
                    [-3.4, -2.4],
                    [-3.4, 2.4],
                    [4.4, 2.4],
                    [4.4, -2.4],
                    [-9.6, 1.6],
                    [10.4, -1.6]
                ]
                    .map(([x, q]) => {
                        let d = `M${x} ${-31}`;
                        for (let i = 0; i < 6; i++) {
                            d += `q${i % 2 ? -q : q} 3 0 5.6`;
                        }
                        return d;
                    })
                    .join("")}" fill="none" stroke="${c.m}" stroke-width=".9" stroke-linecap="round"/>` +
                part("-16.8 -1.4!, 0 1.6, 16.8 -1.4!, 15.6 3.4, 0 6.2, -15.6 3.4", c, { shade: 1.6, rim: 1.1 }) +
                [-12, -8, -4, 0, 4, 8, 12]
                    .map(x => fold(x, 0.8 - Math.abs(x) * 0.14, x, 5 - Math.abs(x) * 0.14, 0, 0.7, c.m))
                    .join("") +
                part("-7.6 -36.6, -3 -34, 3 -34, 7.6 -36.6, 9 -32.6, 5 -29.4, -5 -29.4, -9 -32.6", c, {
                    shade: 1.4,
                    rim: 1
                })
            );
        }
    },
    B: {
        hip: [45, 79.6],
        shoulder: [-15.4, -30.4],
        neck: [0, -38],
        head(): string {
            const h = grandfather.hair;
            return (
                cheekFromBehind(true) +
                part("7.6 -4.4, 10.6 -5, 13.4 -2.4!, 10 -1.8, 7.4 -2.4", h, { light: 3, rim: 0.9 }) +
                part("-9.4 -18, -11 -11, -9 -4, -5 0, 0 1.4, 4.4 0, 6.4 -6, 6.8 -18", h, { light: 5, rim: 1.1 }) +
                folds(
                    [
                        [-6, -4, -5, -15, -0.6],
                        [-1.6, -2, -1, -15, -0.4],
                        [2.8, -3, 2.6, -15, 0.4]
                    ],
                    0.8,
                    h.k
                ) +
                earFromBehind() +
                part("7 -20, 13 -18.6, 14.4 -16.4, 8 -15.6", CAP, { light: 2, rim: 1 }) +
                part("-10.6 -15, -12.2 -20.6, -8.6 -26, 0 -28.4, 8 -26.4, 11.4 -21, 10 -15.6, 0 -13.6", CAP, {
                    light: 7,
                    rim: 1.5,
                    shade: 3
                }) +
                fold(-10.6, -17.6, 10, -18, 2.8, 1.1, CAP.k) +
                fold(0, -28, 0, -16, 0.5, 0.9, CAP.k)
            );
        },
        torso(): string {
            const c = grandfather.top;
            return (
                part(
                    "-6 -38, -14 -34.4, -18 -22, -19.6 -8, -18.4 4, -14 9, 0 11, 14 9, 18.4 4, 19.6 -8, 18 -22, 14 -34.4, 6 -38",
                    c,
                    { light: 8, rim: 1.5, shade: 4 }
                ) +
                `<path d="${[
                    [-3.8, -2.4],
                    [-3.8, 2.4],
                    [3.8, 2.4],
                    [3.8, -2.4],
                    [-10.6, 1.8],
                    [10.6, -1.8]
                ]
                    .map(([x, q]) => {
                        let d = `M${x} ${-32}`;
                        for (let i = 0; i < 6; i++) {
                            d += `q${i % 2 ? -q : q} 3 0 5.6`;
                        }
                        return d;
                    })
                    .join("")}" fill="none" stroke="${c.k}" stroke-width=".9" stroke-linecap="round"/>` +
                part("-18.4 2!, 0 5, 18.4 2!, 15.6 9, 0 12, -15.6 9", c, { light: 4, rim: 0.9, shade: 2 }) +
                [-12, -8, -4, 0, 4, 8, 12]
                    .map(x => fold(x, 5 - Math.abs(x) * 0.16, x, 11 - Math.abs(x) * 0.2, 0, 0.8, c.k))
                    .join("") +
                part("-8.6 -37.6, -6.6 -41, 0 -39.6, 6.6 -41, 8.6 -37.6, 0 -34.4", c, {
                    light: 3,
                    rim: 1.2,
                    shade: 1.4
                })
            );
        }
    }
};
