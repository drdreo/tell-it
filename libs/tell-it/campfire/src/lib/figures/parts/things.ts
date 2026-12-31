import { joint, light, part, plain } from "../pen/light";
import { fold, folds, wrap } from "../pen/shapes";
import { Tone, tone } from "../pen/tones";

export const BARK = tone("#6b4331");
export const WOOD = tone("#c98a55");
export const PAPER = tone("#ffeccb");
const STICK = tone("#7a5238");
export const WHITE = tone("#fff5e3");
export const TIN = tone("#f1e6d2");

/** Forward stick with a marshmallow, along the hand */
export const stick = (len: number) =>
    wrap(
        "st",
        wrap(
            "sf",
            part(`-9 -.6!, ${len * 0.45} -1.5, ${len} -.6!, ${len} .5!, ${len * 0.45} .1, -9 1!`, STICK, {
                light: 0.8,
                rim: 0.5,
                shade: 0
            })
        ) +
            wrap(
                "mm",
                joint(
                    "mq",
                    len,
                    0,
                    0,
                    () =>
                        part("-3 -3.8, 1.5 -4.4, 5.6 -3.6, 6.2 0, 5.6 3.4, 1.4 4, -3 3.4, -3.6 0", WHITE, {
                            light: 4.6,
                            rim: 1.4,
                            shade: 2
                        }) +
                        `<path class="ts" d="M2.6 -3.4Q6.2 -3.4 5.8 .2Q5.4 2.6 2.8 3Q4.2 1.4 3.6 -.2Q4.4 -1.8 2.6 -3.4Z M-1.6 -2.6Q.8 -3.2 1 -.6Q-.8 .8 -1.8 -.4Z" fill="#d98a48"/>`
                )
            )
    );

/** Its band has the colour of the person */
export const mug = (band: Tone, tin = TIN) =>
    part("-6.2 -6.6!, 6.2 -6.8!, 6.1 4, 4.6 6.8, -4.2 6.9, -6 4", tin, { light: 5, rim: 1, shade: 2.4 }) +
    plain("-6.2 -1.4!, 0 -.6, 6.2 -1.6!, 6.1 1.2!, 0 2.2, -6.1 1.4!", light.base === "l" ? band.l : band.m) +
    plain("-6.3 -6.6, 0 -5.2, 6.3 -6.8, 0 -8.2", tin.r) +
    plain("-5.2 -6.6, 0 -5.8, 5.2 -6.8, 0 -7.6", "#5a2f26") +
    `<path class="sm" d="M-1.6 -8.6Q-4.4 -11.4 -1.8 -14Q.6 -16.4 -1.4 -19.4Q3 -16.6 .8 -13.6Q-1.4 -11 .6 -8.6Z" fill="#cdb9a6"/>`;

/** The open notebook as seen from the side, lying on the knees */
export const bookFromSide = (cover: Tone) =>
    part("-13.4 4.4!, 3.6 2.6!, 11.6 -7.6!, -3.4 -5.6!", cover, { light: 2, rim: 0.8, shade: 1 }) +
    part("-12.4 3!, -4 .4, 3.2 1.4!, 10.4 -8.2!, 4.4 -8, -3 -6.8!", PAPER, { base: "l", light: 7, rim: 1, shade: 2 }) +
    fold(-4.4, 1.6, 3.6, -7.6, 0.3, 0.9, PAPER.m) +
    folds(
        [
            [-8.6, 1.4, -4, -4, 0.3],
            [-6.6, 0.9, -2.4, -4.4, 0.3],
            [-1.4, 0.4, 3.4, -6, 0.3]
        ],
        0.5,
        PAPER.m
    );

export const bookFromFront = (cover: Tone, strap: Tone) =>
    part("-11 -8!, -1 -7, 0 -6.4!, 1 -7, 11 -8.4!, 11.6 7!, 1 8.2, 0 8.6!, -1 8.2, -11.4 7.4!", cover, {
        shade: 2.4,
        rim: 1
    }) +
    plain("-10.4 -8.8!, -1 -7.8, 0 -7!, 1 -7.8, 10.4 -9.2!, 10.8 -8.2!, 1 -6.8, 0 -6!, -1 -6.8, -10.8 -7.8!", PAPER.l) +
    fold(0, -6.4, 0, 8.4, 0, 1.2, cover.m) +
    plain("6.4 -7.6!, 8 -7.8!, 8.4 7.4!, 6.8 7.6!", strap.l);
