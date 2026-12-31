import { Person } from "../figure.types";
import { DEGREE } from "../pen/contour";
import { joint, part, turn } from "../pen/light";
import { fold, limb } from "../pen/shapes";

/** Whose legs do not show has no trousers */
const trousers = (p: Person) => p.legs ?? p.top;

const sneaker = (p: Person) =>
    part("-5 -5, 3.6 -5.6, 6.4 -1.4, 11.6 1, 14 3.6, 13.8 6!, -5.6 6!, -6 1", p.boot, { light: 5, rim: 1 }) +
    part("-5.9 4.6!, 4 5, 13.9 4.2!, 14.4 7.6!, -5.6 8!", p.sole, { light: 1.4, rim: 0.6, shade: 1.4 }) +
    part("-4.9 -8!, 3.9 -8.4!, 4.1 -4.4!, -4.9 -4!", p.sock, { light: 2, rim: 0.7, shade: 1.2 }) +
    fold(3, -2.4, 6, -2.8, 0.4, 0.9, p.sole.l) +
    fold(5, -0.4, 8, -1.2, 0.4, 0.9, p.sole.l);

export const boot = (p: Person) =>
    p.sneakers
        ? sneaker(p)
        : part(
              "-5.6 -7, 4.6 -7.4, 5.2 -2.4, 8.6 .2, 13 1.6, 14.8 4.4, 14.4 6.4!, 4 6.4, 3 5.6, 1.6 6.4, -5.4 6.4!, -6.2 1",
              p.boot,
              { light: 5, rim: 1 }
          ) +
          part("-5.7 6!, 1.8 6, 3 5.3, 4.2 6, 14.7 6!, 14.2 8.4!, 4.6 8.3!, 3.6 7.4, 2.4 8.4!, -5.4 8.4!", p.sole, {
              light: 2,
              rim: 0.6,
              shade: 1
          }) +
          part("-6.3 -9!, -.6 -8.6, 5.2 -9.4!, 5.6 -6.4!, -.4 -5.6, -6.2 -6!", p.sock, {
              light: 3,
              rim: 0.8,
              shade: 1.4
          }) +
          fold(3, -3.4, 6, -3.6, 0.4, 0.8, p.sole.l) +
          fold(4.4, -1.2, 7.6, -2, 0.4, 0.8, p.sole.l);

/** A leg from the side: thigh, shin, foot, each at its joint */
export const legFromSide = (p: Person, x: number, y: number, thigh: number, shin: number, foot = 0) =>
    joint(
        "th",
        x,
        y,
        thigh,
        () =>
            part(limb(p.thigh, p.leg[0]), trousers(p), { light: 4.6, shade: 3 }) +
            joint(
                "sh",
                p.thigh,
                0,
                shin - turn,
                () =>
                    part(limb(p.shin, p.leg[1]), trousers(p), { light: 4.6, shade: 2.6 }) +
                    joint("ft", p.shin, 0, foot - turn, () => boot(p))
            )
    );

export const bootFromFront = (p: Person) =>
    part("-4.4 -5.4, 4.4 -5.4, 4.8 -1, 6.6 2.6, 6.8 5.6!, 0 6.2, -6.8 5.6!, -6.6 2.6, -4.8 -1", p.boot, {
        shade: 2,
        rim: 1.3
    }) +
    part("-7 5.2!, 0 5.8, 7 5.2!, 6.8 7.6!, 0 8.2, -6.8 7.6!", p.sole, { shade: 0.6, rim: 0.7 }) +
    fold(-2.4, -2.4, 2.4, -2.6, 0.6, 0.9, p.sole.k) +
    fold(-2.8, -0.2, 2.8, -0.4, 0.6, 0.9, p.sole.k) +
    part("-5.3 -7.8!, 0 -7.2, 5.3 -7.8!, 5.2 -4.8!, 0 -4.2, -5.2 -4.8!", p.sock, { shade: 1.2, rim: 0.8 });

/** A leg that comes towards us: the thigh is short, the knee is in front */
export function legFromFront(p: Person, x: number, y: number, kx: number, ky: number, spread: number): string {
    const ground = p.ground || 103;
    const a = Math.atan2(ky - y, kx - x) / DEGREE;
    const l = Math.hypot(kx - x, ky - y);
    const R = +p.leg[0].split(",")[0].trim().split(/\s+/)[1] * 0.84;
    const t = trousers(p);
    return (
        joint(
            "sh",
            kx,
            ky,
            90 + spread,
            () =>
                joint("ft", ground - 8.2 - ky, 0, -turn + spread * 0.6, () => bootFromFront(p)) +
                part(limb(Math.max(5, ground - 13 - ky), p.leg[1]), t, { shade: 2.4 })
        ) +
        joint(
            "th",
            x,
            y,
            a,
            () =>
                part(limb(l, `0 ${R} ${R}, .5 ${R} ${R}, 1 ${R * 0.9} ${R * 0.9}`), t, { shade: 3.4, rim: 1.5 }) +
                fold(l * 0.2, -R * 0.5, l * 1.1, -R * 0.1, -1, 1, t.m) +
                fold(l * 0.1, R * 0.2, l * 0.9, R * 0.5, 0.8, 0.9, t.m)
        )
    );
}

export const lap = (p: Person) =>
    part("-14 -4, 0 -5, 14 -4, 15 3, 8 8.4, 0 9.4, -8 8.4, -15 3", trousers(p), { base: "m", shade: 0, rim: 0 }) +
    fold(0, 0, 0, 8.6, 0.5, 1.6, trousers(p).k);
