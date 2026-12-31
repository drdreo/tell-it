import { View } from "../figure.types";
import { XY } from "../pen/contour";
import { PartOptions, part, plain } from "../pen/light";
import { fold, folds, fringe, loops } from "../pen/shapes";
import { tone } from "../pen/tones";
import { BARK, WHITE, WOOD } from "./things";

type Seat = Record<View, () => string>;

export const logSeat: Seat = {
    R: () =>
        part("-6 83, 14 79.4, 34 80, 42 84, 44 93, 40 101, 32 104.4, 6 104.6, -6 101, -9 92", BARK, {
            light: 0,
            rim: 0,
            shade: 3
        }) +
        fold(0, 88, 22, 85.6, -0.6, 1.2, BARK.k) +
        fold(-4, 95, 14, 93.6, 0.6, 1, BARK.k) +
        fold(6, 100, 24, 99, 0.4, 1, BARK.k) +
        part("33 80.4, 39.6 82, 43.6 87.4, 44 95, 40.4 101.6, 34 104.4, 27.6 102, 24.4 95.4, 24.6 88, 28 82.4", WOOD, {
            light: 8,
            rim: 1.3,
            shade: 2.6
        }) +
        fold(38, 86, 38.6, 98, -3, 1, WOOD.m) +
        fold(33, 88, 30, 96, 3, 1, WOOD.k),
    F: () =>
        part("12 84, 26 81, 62 81.6, 74 82.4, 78 92, 74 102, 60 104, 24 104.6, 12 103, 9 93", BARK, {
            shade: 4,
            rim: 1.4
        }) +
        folds(
            [
                [13, 90, 30, 88.6, 1],
                [40, 92, 54, 91, -1],
                [14, 97, 26, 97.6, 1],
                [40, 98, 50, 97.6, -1]
            ],
            1.2,
            BARK.m
        ) +
        part("74 82.4, 78.6 85, 80.4 92.4, 78.4 100, 74 102.4, 71.4 97, 71 88", WOOD, { shade: 1.6, rim: 0.8 }),
    B: () =>
        part("10 83, 26 80.4, 64 80, 78 82, 82 92, 79 102, 62 105, 24 105.4, 10 104, 7 93", BARK, {
            light: 5,
            rim: 1.4,
            shade: 5
        }) +
        folds(
            [
                [12, 90, 27, 91, 1],
                [64, 90, 77, 89, -1],
                [13, 98, 34, 98.6, 1],
                [50, 98, 75, 97, -1]
            ],
            1.2,
            BARK.k
        )
};

export const stumpSeat: Seat = {
    R: () =>
        part(
            "15 81, 45 80.6, 46.4 86, 45.8 95, 49.6 103.4!, 41 102.4, 34 105, 25 102.8, 11.6 104!, 15.4 95, 14.4 86",
            BARK,
            { light: 8, rim: 1.3 }
        ) +
        folds(
            [
                [20, 87, 19, 100, 0.8],
                [27, 87, 27.4, 98, -0.6],
                [34, 87, 34.6, 100, 0.8],
                [40.6, 87, 41.6, 97, -0.6]
            ],
            1.2,
            BARK.k
        ) +
        part("14.4 82, 22 78.6, 38 78.4, 46.4 81.6, 38 85, 22 85.2", WOOD, { light: 5, rim: 0.8, shade: 0 }),
    F: () =>
        part("24 81, 66 81, 67 88, 66 96, 70 103.6!, 58 102.6, 45 105, 32 102.6, 20 103.8!, 24 96, 23 88", BARK, {
            shade: 4,
            rim: 1.4
        }) +
        folds(
            [
                [31, 88, 30, 100, 0.8],
                [41, 90, 41.6, 101, -0.6],
                [52, 90, 51.6, 101, 0.8],
                [60, 88, 61, 99, -0.6]
            ],
            1.2,
            BARK.m
        ),
    B: () =>
        part("24 82, 66 82, 67 89, 66 97, 70 104.6!, 58 103.6, 45 106, 32 103.6, 20 104.8!, 24 97, 23 89", BARK, {
            light: 7,
            rim: 1.5,
            shade: 4
        }) +
        folds(
            [
                [31, 90, 30, 101, 0.8],
                [41, 92, 41.6, 102, -0.6],
                [52, 92, 51.6, 102, 0.8],
                [60, 90, 61, 100, -0.6]
            ],
            1.2,
            BARK.k
        ) +
        part("22.8 83, 32 79.6, 58 79.6, 67.2 83, 58 86.8, 32 86.8", WOOD, { light: 5, rim: 1, shade: 1 })
};

const RUG = tone("#b5504a");

export const rugSeat: Seat = {
    R: () =>
        logSeat.R() +
        part("2 80.4!, 14 78.4, 27 79.4!, 24.6 88, 25 97!, 14 98.4, 3 97!, 1 88", RUG, {
            light: 5,
            rim: 0.8,
            shade: 2.6
        }) +
        plain("1.6 92!, 14 93.6, 24.8 92!, 24.8 94.4!, 14 96, 2.2 94.4!", WHITE.m) +
        fringe("3 97, 14 98.4, 25 97", 3, RUG.k),
    F: () =>
        logSeat.F() +
        part("22 80.6!, 45 79.6, 68 80.6!, 69 95!, 45 97.4, 21 95!", RUG, { shade: 3, rim: 1.2 }) +
        plain("21.4 89.6!, 45 91.6, 68.7 89.6!, 68.9 92!, 45 94, 21.2 92!", WHITE.l) +
        fringe("21 95, 45 97.4, 69 95", 3, RUG.m),
    B: () =>
        logSeat.B() +
        part("22 79.6!, 45 78.6, 68 79.6!, 69.4 96!, 45 98.4, 20.6 96!", RUG, { light: 4, rim: 1.4, shade: 3 }) +
        plain("21 90.4!, 45 92.6, 69 90.4!, 69.2 93!, 45 95.2, 20.8 93!", WHITE.m) +
        fringe("20.6 96, 45 98.4, 69.4 96", 3, RUG.k)
};

const PLANK = tone("#a9784f");

/** Boards from a to b, each with its upper and lower edge */
const slats = (a: number, b: number, ys: XY[], o: PartOptions) =>
    ys
        .map(([y, z]) =>
            part(
                `${a} ${y}!, ${(a + b) / 2} ${y + 0.5}, ${b} ${y - 0.3}!, ${b + 0.3} ${z}!, ${(a + b) / 2} ${z - 0.4}, ${a - 0.2} ${z + 0.2}!`,
                PLANK,
                o
            )
        )
        .join("");

export const crateSeat: Seat = {
    R: () =>
        part("11 83!, 45 83!, 45 103!, 11 103!", PLANK, { base: "k", light: 0, rim: 0, shade: 0 }) +
        slats(
            9.6,
            46,
            [
                [80.6, 86.6],
                [88.2, 94.6],
                [96.4, 103.6]
            ],
            { light: 8, rim: 1.1, shade: 2.6 }
        ) +
        part("11.6 81!, 15.6 81!, 15.4 103.6!, 11.4 103.6!", PLANK, { light: 0, rim: 0, shade: 1.4 }) +
        part("40.6 80.6!, 45 80.6!, 45.2 103.6!, 40.8 103.6!", PLANK, { light: 5, rim: 1, shade: 0.8 }),
    F: () =>
        part("22 83!, 68 83!, 68 103!, 22 103!", PLANK, { base: "k", rim: 0, shade: 0 }) +
        slats(
            20,
            70,
            [
                [80.6, 86.6],
                [88.2, 94.6],
                [96.4, 103.6]
            ],
            { shade: 2, rim: 1.1 }
        ) +
        [
            [21, 25.4],
            [64.6, 69]
        ]
            .map(([a, b]) => part(`${a} 81!, ${b} 81!, ${b} 103.6!, ${a} 103.6!`, PLANK, { shade: 1.2, rim: 1 }))
            .join(""),
    B: () =>
        part("22 83!, 68 83!, 68 104!, 22 104!", PLANK, { base: "k", light: 0, rim: 0, shade: 0 }) +
        slats(
            20,
            70,
            [
                [80.4, 86.6],
                [88.2, 94.8],
                [96.6, 104.4]
            ],
            { light: 3, rim: 1.2, shade: 2 }
        ) +
        [
            [21, 25.4],
            [64.6, 69]
        ]
            .map(([a, b]) =>
                part(`${a} 80.6!, ${b} 80.6!, ${b} 104.4!, ${a} 104.4!`, PLANK, { light: 2, rim: 1.1, shade: 1 })
            )
            .join("")
};

export const matSeat = (contour: string) =>
    part(contour, tone("#8f4f5a"), { light: 9, rim: 1, shade: 5 }) +
    loops([[14, 101, 74, 101, 1.6, 10]], tone("#f0a869").m, 1);

const stoolFromFront = () =>
    [
        [26, 40],
        [61, 49]
    ]
        .map(([a, b]) =>
            part(`${a} 82!, ${a + 3.4} 82!, ${b + 1.8} 104!, ${b - 1.6} 104!`, WOOD, { shade: 0.8, rim: 0.8 })
        )
        .join("") +
    [
        [38, 22],
        [49, 66]
    ]
        .map(([a, b]) =>
            part(`${a} 84!, ${a + 3.4} 84!, ${b + 1.8} 104.4!, ${b - 1.6} 104.4!`, WOOD, { shade: 0.8, rim: 0.8 })
        )
        .join("") +
    part("22 79.4!, 45 81.6, 68 79.4!, 68.6 84!, 45 87, 21.4 84!", tone("#5f7a5a"), { shade: 1.6, rim: 1 });

export const stoolSeat: Seat = {
    R: () =>
        part("40 83!, 43.4 83.6!, 20.6 104.4!, 17.4 103.6!", WOOD, { light: 1.6, rim: 0.7, shade: 1 }) +
        part("17.6 83.6!, 21 82.8!, 44 103.4!, 40.8 104.4!", WOOD, { light: 1.6, rim: 0.7, shade: 1 }) +
        part("13 79.4!, 30 81.4, 47 79.2!, 47.6 83.4!, 30 86.2, 12.6 83.6!", tone("#5f7a5a"), {
            light: 6,
            rim: 1,
            shade: 2
        }),
    F: stoolFromFront,
    B: stoolFromFront
};
