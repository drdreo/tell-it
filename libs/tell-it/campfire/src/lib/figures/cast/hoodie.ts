import { Person } from "../figure.types";
import { faceFromFront, faceFromSide } from "../parts/face";
import { bootFromFront, legFromSide } from "../parts/legs";
import { matSeat } from "../parts/seats";
import { part, plain } from "../pen/light";
import { fold, mirror } from "../pen/shapes";
import { skin, tone } from "../pen/tones";
import { hipX, hipY, upperBody } from "../rig";

const TEE = tone("#fff5e3");
const TROUSERS = tone("#3f4a63", { l: 0.2 });

export const hoodie: Person = {
    upperArm: 18,
    forearm: 16.5,
    thigh: 27,
    shin: 24,
    sleeve: ["0 6.4 6, .5 5.8 5.8, 1 5.4 5.2", "0 5.4 5.4, .5 5 5.2, .84 4.8 4.8, .98 3.9 3.8"],
    leg: ["0 8 8, .5 7 7, 1 5.8 5.8", "0 5.8 5.8, .5 5 5.4, 1 4.6 4.8"],
    skin: skin("#e6b08c"),
    hair: tone("#2f2a3a", { l: 0.16, r: 0.5 }),
    top: tone("#9ccf63", { l: 0.14 }),
    legs: TROUSERS,
    sneakers: true,
    boot: tone("#dd5a45"),
    sole: tone("#fff5e3"),
    sock: tone("#fff5e3"),
    cover: tone("#5a4a8a", { l: 0.12 }),
    wrap: tone("#b0605a"),
    blanketWidth: 1.12,
    seat: {
        R: () => matSeat("2 101, 14 97, 40 96.4, 66 97.4, 84 100.6, 78 105, 50 106.6, 16 106.4"),
        F: () => matSeat("6 100, 24 96, 66 96, 84 100, 80 105, 54 107, 34 107, 10 105"),
        B: () => matSeat("6 99, 24 95, 66 95, 84 99, 80 105, 54 107, 34 107, 10 105")
    },
    R: {
        book: [51, 75.4, 4],
        blanketShift: -8,
        hip: [27, 95],
        near: [-3, -31],
        far: [11, -32],
        neck: [7, -37],
        at: {
            n0: [46, 74, "rest", 26, 1],
            f0: [54, 73, "rest", 40, 1],
            n1: [40, 69, "pen", 14, 1],
            f1: [55.6, 76, "hold", -34, 1],
            n2: [47, 75, "hold", -16, 1],
            f2: [54, 73, "rest", 40, 1],
            n3: [46, 74, "rest", 26, 1],
            f3: [61, 30, "open", -66, -1]
        },
        head(): string {
            const h = hoodie.hair;
            const c = hoodie.top;
            return (
                part("-13 4, -15 -8, -13 -20, -5 -27.6, 4 -28, 9 -23, 4 -10, 0 4", c, { light: 0 }) +
                faceFromSide({
                    face: "-6 -18, 2 -22, 8 -18.8, 9.4 -14.6, 8.8 -12, 9.8 -8.4, 9 -3.4, 5.8 2, 2.4 2, -3 -1, -6.4 -7",
                    nose: "7.6 -10.8, 8.8 -9.6, 11.4 -8.4, 11 -6.6, 8.8 -5.8, 7.1 -6.6, 7.4 -8.4",
                    wing: [7, -7.8, 7.8, -5.9, 0.7, 0.7],
                    ear: false,
                    mouth: [7, -2.4, 2.1],
                    browWidth: 1.5
                }) +
                part(
                    "-5 -4!, -6 -14, -2 -22, 5 -24.6, 10.4 -20.6, 11.4 -13.6!, 8.8 -16.4, 7.4 -11.4!, 5 -15, 1.4 -11!, .6 -14.6, -2.6 -9!, -3.4 -5",
                    h,
                    { light: 7, rim: 1 }
                ) +
                fold(-3, -10, 5, -21, -2, 0.8, h.k) +
                fold(3, -13, 8, -20.6, -1.4, 0.7, h.k) +
                part(
                    "9 -21.4!, 5.4 -27.4, -3 -29.6, -11.4 -25, -15.4 -15, -15 -3, -11 5, -2 8.6, 6 7.4, 9.4 4.4!, 3 3, -2.4 -1.6, -5 -9, -3.6 -17.4, 2 -22",
                    c,
                    { light: 6, rim: 1.4, shade: 3.6 }
                ) +
                fold(-12, -6, -5, -20, -3, 1.1, c.k) +
                fold(-9, 3, 3, 5, 1.6, 1.1, c.k) +
                fold(-13.4, -14, -6, -24, -2, 0.9, c.k)
            );
        },
        torso(): string {
            const c = hoodie.top;
            return (
                part(
                    "-1 -39, -9 -34, -15.6 -23, -17 -9, -14.6 4, -6 8, 8 8, 14 1, 16 -12, 16.6 -25, 14 -34, 9 -39",
                    c,
                    { light: 9, rim: 1.2, shade: 4.4 }
                ) +
                part("-13.4 2!, 13.6 -1!, 13.4 5, 8 9, -6 9, -13.6 7", c, { light: 4, rim: 0.8, shade: 2 }) +
                fold(-14, 2.4, 13, 0.6, 1.4, 1.2, c.k) +
                fold(-12, -18, 2, -8, -2, 1.1, c.k) +
                `<path d="M8 -33q1 5 .4 9l1.2 .1q.6 -5 -.4 -9z M11.8 -33.4q1.2 4 1 7.4l1.2 0q.2 -4 -1 -7.6z" fill="${TEE.l}"/>`
            );
        },
        legs: () => [
            legFromSide(hoodie, hipX + 8, hipY - 2, -39, 43, -6),
            legFromSide(hoodie, hipX + 2, hipY - 1, -41, 58, 0)
        ]
    },
    F: {
        idle: [
            [-15, -6, "rest", 40, 0.84],
            [4, 0, "rest", 60, 0.92]
        ],
        lean: 3,
        hip: [45, 93],
        shoulder: [-12.4, -27.4],
        neck: [0, -35],
        holdShift: 14,
        armLength: 0.84,
        head(): string {
            const h = hoodie.hair;
            const c = hoodie.top;
            return (
                part(
                    "0 -28.6, -8 -27, -14.4 -19, -15.6 -7, -12.6 4, -6 9, 0 10.4, 6 9, 12.6 4, 15.6 -7, 14.4 -19, 8 -27",
                    c,
                    { shade: 4, rim: 1.4 }
                ) +
                plain("0 -24, -7 -22, -10.8 -14, -10.6 -4, -6 3, 0 6, 6 3, 10.6 -4, 10.8 -14, 7 -22", c.k) +
                faceFromFront({
                    face: "-8.4 -16, -4 -21, 0 -21.6, 4 -21, 8.4 -16, 9 -10, 8 -3.4, 4.6 1.6, 0 3, -4.6 1.6, -8 -3.4, -9 -10",
                    ear: false,
                    browWidth: 1.6,
                    mouth: [0.6, -1.4, 2.4],
                    look: [0.2, 0.2]
                }) +
                part(
                    "-9 -8!, -10 -15, -7 -21.6, 0 -24, 7 -21.8, 10 -15, 9.2 -8!, 8 -13, 5.6 -16.4, 3 -13!, .6 -16, -2 -8.6!, -4.2 -12.4, -5.8 -7.6!, -7 -12",
                    h,
                    { shade: 2.4, rim: 0.9 }
                ) +
                fold(-4, -11, 1.4, -21, -1.6, 0.8, h.k) +
                fold(-7, -12, -3, -21, -1.4, 0.7, h.k) +
                fold(3.4, -14.6, 5.4, -21, -0.6, 0.7, h.k) +
                fold(-6.4, 4.6, 6.4, 4.6, 2.4, 1, c.m)
            );
        },
        torso(): string {
            const c = hoodie.top;
            return (
                part("-6 -36, -12.4 -32, -15 -20, -15.6 -4, -15 4, 0 6.4, 15 4, 15.6 -4, 15 -20, 12.4 -32, 6 -36", c, {
                    shade: 3.4,
                    rim: 1.2
                }) +
                part("-9.6 -13!, 9.6 -13!, 12.6 -3!, -12.6 -3!", c, { base: "l", shade: 1.4, rim: 1 }) +
                `<path d="M-3.4 -28q-.8 5 -.2 10l1.3 0q-.5 -5 .2 -10z M3.2 -28q.9 4 .5 8l-1.3 0q.3 -4 -.4 -8z" fill="${TEE.l}"/>`
            );
        },
        legs(): string {
            const leg = (stretch: number) =>
                part(
                    "-5 -4, -16 -1.6, -26 3.6, -30 8, -26 11, -12 10.4, 2 8, 8 3"
                        .split(",")
                        .map(p => p.trim().split(" "))
                        .map(([x, y]) => `${+x * stretch} ${y}`)
                        .join(","),
                    TROUSERS,
                    { shade: 3, rim: 1.4 }
                ) +
                fold(-24, 6, -8, 1.6, -1.6, 1.1, TROUSERS.m) +
                fold(-22, 8, -10, 6.4, -0.8, 1, TROUSERS.m);
            return (
                upperBody(mirror(leg(0.96)) + leg(1)) +
                `<g transform="translate(40 101) rotate(6) scale(.9 .8)">${bootFromFront(hoodie)}</g><g transform="translate(52 101.6) rotate(-10) scale(.9 .8)">${bootFromFront(hoodie)}</g>`
            );
        }
    },
    B: {
        hip: [45, 96],
        shoulder: [-13, -29],
        neck: [0, -37],
        head(): string {
            const c = hoodie.top;
            return (
                part("6 -18, 9.4 -15, 11 -9.6, 10.4 -6, 8 0, 4 2", hoodie.skin, { light: 5, rim: 1.4 }) +
                part("7 -20, 10.8 -15.6, 10.6 -11!, 8 -14", hoodie.hair, { light: 3, rim: 0.9 }) +
                part(
                    "0 -29, -8.4 -27.4, -14.4 -19.6, -15.8 -8, -13 4, -6 9.6, 0 11, 6 9.6, 10.4 5, 9.4 -2, 8.4 -10, 10.4 -18!, 7.4 -25.6",
                    c,
                    { light: 8, rim: 1.6, shade: 4 }
                ) +
                fold(-0.6, -28, 0.6, 9, -1.4, 1.1, c.k) +
                fold(-11.6, 1, 7, 3, 2.6, 1.2, c.k) +
                fold(-13, -8, -7, 5, 1.4, 1, c.k)
            );
        },
        torso(): string {
            const c = hoodie.top;
            return (
                part("-10 -1, -22 1.4, -29.6 6, -27 9.4, -10 9", TROUSERS, { light: 5, rim: 1.4 }) +
                part("10 -1, 22 1.4, 29.6 6, 27 9.4, 10 9", TROUSERS, { light: 5, rim: 1.4 }) +
                part(
                    "-7 -37.6, -13.4 -33, -16.4 -20, -17 -4, -16 7, 0 9.6, 16 7, 17 -4, 16.4 -20, 13.4 -33, 7 -37.6",
                    c,
                    { light: 8, rim: 1.5, shade: 4 }
                ) +
                part("-16.6 2.4!, 0 5, 16.6 2.4!, 16 7.6, 0 10.2, -16 7.6", c, { light: 4, rim: 0.8, shade: 2 }) +
                fold(-13, -20, -8, 0, 1.6, 1.1, c.k) +
                fold(13, -20, 9, -2, -1.6, 1.1, c.k)
            );
        }
    }
};
