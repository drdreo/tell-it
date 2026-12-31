import { XY, round } from "../pen/contour";
import { part, plain } from "../pen/light";
import { Line, fold, mirror } from "../pen/shapes";
import { Tone, mix } from "../pen/tones";
import { person } from "../rig";

/** A face from the side: all of it looks into the fire, only the line of the jaw and the neck fall into shade */
export const faceShape = (face: string, neck = "-4.4 -8, -4 3, -1.4 7, 5.4 6, 5 -2") =>
    part(neck, person.skin, { light: 2.6, shade: 0 }) +
    part(face, person.skin, { base: "l", light: 0, shade: 0, rim: 0.9 }) +
    plain("-6.6 -8, -5.6 -3.6, -2.8 -.2, 1.8 2, 5.4 1.7!, 2.2 .9, -1.6 -1.6, -4 -5!", person.skin.m);

export type Eye = [x: number, y: number, halfWidth: number];

const lash = ([x, y, w]: Eye) =>
    `M${round(x - w - 0.2)} ${round(y + 0.5)}Q${round(x - w * 0.3)} ${round(y - 1.9)} ${round(x + w + 0.2)} ${round(y)}Q${round(x - w * 0.1)} ${round(y - 0.9)} ${round(x - w - 0.2)} ${round(y + 0.5)}Z`;
/** The line of a closed eye. h: how far it bends down */
const lidLine = (x: number, y: number, w: number, h: number) =>
    `M${round(x - w)} ${round(y)}Q${round(x)} ${round(y + h * 2)} ${round(x + w)} ${round(y - 0.1)}Q${round(x)} ${round(y + h * 2 - Math.sign(h) * 1.3)} ${round(x - w)} ${round(y)}Z`;

const eyeWhite = ([x, y, w]: Eye) =>
    `<path d="M${round(x - w)} ${round(y + 0.5)}Q${round(x - w * 0.3)} ${round(y - 1.7)} ${round(x + w)} ${round(y)}Q${round(x + w * 0.1)} ${round(y + 1.9)} ${round(x - w)} ${round(y + 0.5)}Z" fill="#fff0d6"/>`;
const iris = ([x, y, w]: Eye, look: XY, ink: string) =>
    `<ellipse class="ir" cx="${round(x + (look[0] * w) / 1.6)}" cy="${round(y + 0.15 + look[1])}" rx="${round(Math.min(1, w * 0.6))}" ry="1.15" fill="${ink}"/>`;
const eyelid = ([x, y, w]: Eye, fill: string) =>
    `<path d="M${round(x - w)} ${round(y + 0.4)}Q${round(x)} ${round(y - 1.9)} ${round(x + w)} ${round(y + 0.2)}Q${round(x)} ${round(y + 1.6)} ${round(x - w)} ${round(y + 0.4)}Z" fill="${fill}"/>`;

/** All eyes in four states: open, looking down, joy, asleep */
export function eyes(list: Eye[], s: Tone, ink: string, look: XY = [0.4, 0.1]): string {
    const lidColor = mix(s.l, s.m, 0.35);
    const line = (d: string) => `<path d="${d}" fill="${ink}"/>`;
    const states: ((eye: Eye) => string)[] = [
        eye => eyeWhite(eye) + iris(eye, look, ink) + line(lash(eye)),
        eye => eyelid(eye, lidColor) + line(lidLine(eye[0], eye[1] + 0.5, eye[2] + 0.2, 0.75)),
        ([x, y, w]) => line(lidLine(x, y + 0.8, w + 0.1, -1.05)),
        ([x, y, w]) => line(lidLine(x, y + 0.3, w + 0.1, 0.8))
    ];
    return states.map((draw, i) => `<g class="e e${i}">${list.map(draw).join("")}</g>`).join("");
}

/** All mouths: 0 smile, 1 calm, 2 laughing, 3 oh. x, y: the middle, w: half of the width */
export const mouth = (x: number, y: number, w: number, lip: string) =>
    `<path class="mo m0" d="M${round(x - w * 1.1)} ${round(y - 1)}Q${round(x)} ${round(y + 2.5)} ${round(x + w * 1.1)} ${round(y - 1.3)}Q${round(x)} ${round(y + 1)} ${round(x - w * 1.1)} ${round(y - 1)}Z" fill="${lip}"/>` +
    `<path class="mo m1" d="M${round(x - w * 0.7)} ${round(y)}Q${round(x)} ${round(y + 0.7)} ${round(x + w * 0.7)} ${round(y - 0.1)}Q${round(x)} ${round(y - 0.4)} ${round(x - w * 0.7)} ${round(y)}Z" fill="${lip}"/>` +
    `<g class="mo m2"><path d="M${round(x - w)} ${round(y - 1)}Q${round(x)} ${round(y + 0.2)} ${round(x + w)} ${round(y - 1.2)}Q${round(x + w * 0.7)} ${round(y + 3)} ${round(x)} ${round(y + 3)}Q${round(x - w * 0.8)} ${round(y + 2.6)} ${round(x - w)} ${round(y - 1)}Z" fill="#5d2026"/><path d="M${round(x - w * 0.8)} ${round(y - 0.8)}Q${round(x)} ${round(y + 0.3)} ${round(x + w * 0.8)} ${round(y - 1)}Q${round(x)} ${round(y + 1.4)} ${round(x - w * 0.8)} ${round(y - 0.8)}Z" fill="#fff0d6"/></g>` +
    `<path class="mo m3" d="M${round(x - w * 0.4)} ${round(y)}Q${round(x - w * 0.1)} ${round(y - 1.8)} ${round(x + w * 0.4)} ${round(y - 0.2)}Q${round(x + w * 0.3)} ${round(y + 2)} ${round(x - w * 0.1)} ${round(y + 1.7)}Q${round(x - w * 0.5)} ${round(y + 1.4)} ${round(x - w * 0.4)} ${round(y)}Z" fill="#5d2026"/>`;

type FaceOptions = {
    face?: string;
    nose?: string;
    eyes?: Eye[];
    ink?: string;
    /** Of the brows */
    brow?: string;
    browWidth?: number;
    lip?: string;
    mouth?: [x: number, y: number, halfWidth: number];
    /** How red the cheeks are */
    blush?: number;
    freckles?: boolean;
    /** false: hidden below the hair */
    ear?: boolean;
};

const freckles = (list: XY[], fill: string) =>
    list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".45" fill="${fill}"/>`).join("");
const brows = (left: string, right: string) => `<g class="br">${left}${right}</g>`;

/** Ears, eyes, nose, brows and mouth from the side */
export function faceFromSide(o: FaceOptions & { wing?: [...Line, width: number] }): string {
    const s = person.skin;
    const browWidth = o.browWidth || 1.3;
    const browColor = o.brow || person.hair.k;
    return (
        faceShape(
            o.face || "-6 -18, 2 -22, 8 -18.8, 9.4 -14.6, 8.7 -12, 9.6 -8.4, 9.2 -3.4, 6.2 1.4, 2 2, -3 -1, -6.4 -7"
        ) +
        (o.blush ? plain("1.8 -6, 4.6 -7, 6 -5.2, 4.8 -3.4, 2.2 -3.6", mix(s.l, "#dd4a40", o.blush)) : "") +
        (o.freckles
            ? freckles(
                  [
                      [2.6, -6.4],
                      [4.4, -5.6],
                      [3.6, -7.4],
                      [8.2, -6.6]
                  ],
                  s.m
              )
            : "") +
        eyes(
            o.eyes || [
                [3.2, -10.6, 2],
                [8.4, -10.8, 1.15]
            ],
            s,
            o.ink || "#2c1c1c"
        ) +
        part(o.nose || "7 -12.4, 9 -10.2, 11.8 -7.6, 11.2 -5.8, 8.6 -5.6, 6.6 -6.6, 7 -9", s, {
            base: "l",
            light: 2,
            rim: 0.8,
            shade: 0
        }) +
        fold(...(o.wing || ([6.4, -8, 7.2, -5.4, 0.9, 0.8] as const)), s.m) +
        brows(
            fold(0.4, -13.8, 5.6, -14.6, -1, browWidth, browColor),
            fold(7.4, -14.6, 10, -14, -0.6, browWidth * 0.8, browColor)
        ) +
        mouth(...(o.mouth || ([7, -2.4, 2.4] as const)), o.lip || "#8a3238") +
        (o.ear === false
            ? ""
            : part("-6.4 -11, -4.2 -12, -2.6 -10, -3.2 -6.8, -5 -6, -6.6 -8.2", s, {
                  light: 1.8,
                  rim: 0.5,
                  shade: 0.5
              }))
    );
}

export function faceFromFront(o: FaceOptions & { look?: XY }): string {
    const s = person.skin;
    const browWidth = o.browWidth || 1.3;
    const browColor = o.brow || person.hair.m;
    const b = mix(s.l, "#dd4a40", o.blush || 0.2);
    const ear = "10.2 -13.4, 11.6 -13.8, 12.2 -10.6, 10.8 -6.8, 8.8 -6.8";
    return (
        part("-3.8 -2, -4.2 7, 4.2 7, 3.8 -2", s, { base: "m", shade: 0, rim: 0 }) +
        (o.ear === false
            ? ""
            : mirror(part(ear, s, { shade: 0.8, rim: 0.7 })) + part(ear, s, { shade: 0.8, rim: 0.7 })) +
        part(
            o.face ||
                "-8.8 -16, -5 -20.6, 0 -21.6, 5 -20.6, 8.8 -16, 9.4 -10.4, 8.4 -3.6, 5 1.4, 0 3, -5 1.4, -8.4 -3.6, -9.4 -10.4",
            s,
            { shade: 1.6, rim: 1.1 }
        ) +
        (o.blush
            ? plain("-7 -6, -4.8 -7, -3.2 -5.4, -4.2 -3.6, -6.4 -3.8", b) +
              plain("7 -6, 4.8 -7, 3.2 -5.4, 4.2 -3.6, 6.4 -3.8", b)
            : "") +
        (o.freckles
            ? freckles(
                  [
                      [-5.4, -6],
                      [-3.8, -5.4],
                      [-4.4, -7],
                      [5.4, -6],
                      [3.8, -5.4],
                      [4.4, -7]
                  ],
                  s.m
              )
            : "") +
        eyes(
            o.eyes || [
                [-4, -10.4, 2],
                [4.1, -10.4, 2]
            ],
            s,
            o.ink || "#2c1c1c",
            o.look || [0.12, 0.2]
        ) +
        part(o.nose || "-1.1 -11, 1.1 -11, 2.3 -7, 2.7 -5.2, 0 -4.2, -2.7 -5.2, -2.3 -7", s, { shade: 0, rim: 1 }) +
        fold(1.5, -11.4, 2.7, -5, -0.5, 0.9, s.m) +
        brows(
            fold(-6.8, -13.8, -1.9, -14.4, -1, browWidth, browColor),
            fold(2, -14.4, 7, -13.9, -1, browWidth, browColor)
        ) +
        mouth(...(o.mouth || ([0.1, -1.4, 2.8] as const)), o.lip || "#8a3238")
    );
}

/** From behind, turned a little to the right: cheek and ear in the firelight */
export function cheekFromBehind(hasEar: boolean): string {
    const s = person.skin;
    return (
        part("-3.8 -4, -4.2 6, 4.2 6, 3.8 -4", s, { light: 0, rim: 0 }) +
        part("4 -17, 8.4 -16.2, 10 -12.6, 10.8 -9.6, 10 -6.4, 8 -1.6, 4 .6", s, { light: 5, rim: 1.5 }) +
        (hasEar ? "" : fold(8.4, -11.4, 10.4, -11.6, 0.3, 0.8, "#2c1c1c"))
    );
}

export const earFromBehind = () =>
    part("5 -12.4, 7.4 -13.2, 8.6 -10.8, 7.6 -7.6, 5.4 -7.2, 4.4 -9.4", person.skin, {
        light: 2.4,
        rim: 0.9,
        shade: 0.6
    });
