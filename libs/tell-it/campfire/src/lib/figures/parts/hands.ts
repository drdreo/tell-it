import { HandShape } from "../figure.types";
import { joint, part } from "../pen/light";
import { fold, limb } from "../pen/shapes";
import { Tone } from "../pen/tones";

const FINGERS = [
    { y: -3, angle: -15, length: 5.6 },
    { y: -1, angle: -4, length: 6.4 },
    { y: 1.1, angle: 7, length: 5.9 },
    { y: 2.8, angle: 20, length: 4.6 }
];

/** The wrist is the origin, the fingers point along +x, the thumb is on the -y side */
export const HANDS: Record<HandShape, (skin: Tone) => string> = {
    hold: s =>
        part("-1 -2.4, 3 -3.3, 6.4 -3, 8.5 -1.4, 8.8 1.4, 7.6 3.6, 3.6 4, -1 2.5", s, {
            light: 3.5,
            rim: 0.7,
            shade: 1.4
        }) +
        fold(4.8, -1, 8.6, -0.5, -0.3, 0.55, s.k) +
        fold(4.6, 0.9, 8.9, 1, -0.3, 0.55, s.k) +
        fold(4.4, 2.5, 8, 2.7, -0.2, 0.5, s.k) +
        part("1 -2.6, 3.4 -4.6, 6.8 -5, 7.8 -3.9, 6.6 -2.9, 4 -2.2", s, { light: 1.4, rim: 0.6, shade: 0.5 }),
    open: s =>
        part("-1 -2.3, 3.6 -3.6, 5.8 -3.4, 6.4 0, 5.8 3.2, 3.4 3.4, -1 2.2", s, { light: 3.4, rim: 0.6, shade: 1.2 }) +
        FINGERS.map(({ y, angle, length }) =>
            joint("fin", 5.2, y, angle, () =>
                part(limb(length, "0 1.2 1.2, .5 1.15 1.15, 1 .95 .95"), s, { light: 1.1, rim: 0.5, shade: 0.6 })
            )
        ).join("") +
        joint("fin", 1.4, -2.4, -56, () =>
            part(limb(4.6, "0 1.7 1.4, .5 1.3 1.3, 1 1 1"), s, { light: 1.2, rim: 0.5, shade: 0.6 })
        ) +
        fold(2, -1.4, 4.4, 1.6, -1, 0.5, s.k),
    rest: s =>
        part("-1 -2.4, 3.6 -3, 7 -2.2, 10 .2, 10.4 1.9, 8.6 2.6, 4 2.6, -1 2.4", s, {
            light: 3,
            rim: 0.7,
            shade: 1.2
        }) +
        fold(6, -0.6, 10, 1, -0.4, 0.5, s.k) +
        fold(5.4, 0.8, 9.2, 2, -0.3, 0.5, s.k) +
        part("1.4 .4, 4 .6, 6.4 2.6, 6 3.8, 3.6 3, 1 2.2", s, { light: 1, rim: 0.4, shade: 0.4 }),
    pen: s =>
        `<path d="M10.6 5.2L9.2 3.1L4.4 -5.6L5.9 -6.4L10.6 2.4Z" fill="#d9785a"/><path d="M10.9 5.4L9.2 3.1L10.4 2.4Z" fill="#fff2c4"/>` +
        part("-1 -2.4, 3 -3.4, 6.4 -3, 9 -.6, 9.8 1.6, 8.6 2.4, 6.6 1.6, 6.4 3.4, 3.4 4, -1 2.5", s, {
            light: 3,
            rim: 0.7,
            shade: 1.2
        }) +
        fold(4.6, -0.6, 8.4, 1.2, -0.5, 0.5, s.k) +
        fold(4, 1.4, 6.6, 2.8, -0.3, 0.5, s.k)
};
