import { Contour, ContourPoint, points } from "../pen/contour";
import { light, part } from "../pen/light";
import { fold, fringe } from "../pen/shapes";
import { hipY, person, view } from "../rig";

/** Height of the drawing below, from the ground to the neck */
const HEIGHT = { R: 69, F: 65, B: 64 };

/** Makes the drawing of the blanket, which was made for the tallest neck, as small as the person */
function fit(contour: Contour): ContourPoint[] {
    const top = hipY + person[view].neck[1];
    const ky = (102 - top) / HEIGHT[view];
    const kx = person.blanketWidth || 0.55 + ky * 0.45;
    const middle = view === "R" ? 34 : 45;
    const shift = (view === "R" && person.R.blanketShift) || 0;
    return points(contour).map(q => ({
        ...q,
        x: middle + shift + (q.x - middle) * kx,
        y: 104 - (104 - q.y) * ky
    }));
}

function crease(x1: number, y1: number, x2: number, y2: number, bend: number, w: number): string {
    const [a, b] = fit([
        { x: x1, y: y1 },
        { x: x2, y: y2 }
    ]);
    return fold(a.x, a.y, b.x, b.y, bend, w, light.base === "l" ? person.wrap.m : person.wrap.k);
}

/** Who is away sleeps in it */
export function blanket(): string {
    const w = person.wrap;
    const c = person.top;
    if (view === "R") {
        return (
            fringe(fit("13 86, 30 88, 45 90, 54 97, 61 98.6, 68 96"), 4, w.k) +
            part(
                fit(
                    "22 42, 14.6 54, 11.6 68, 11.6 86!, 30 88.4, 45 90.4, 54 97.4, 61 99, 68.6 96!, 69.6 84, 67 71, 60 63.6, 56 54, 50 44, 40 38, 30 38"
                ),
                w,
                { light: 11, rim: 1.4, shade: 4.6 }
            ) +
            part(
                fit(
                    "11.7 78!, 30 80.6, 46 82.6, 55 89, 61 90.8, 69.4 87.6!, 69 91.4!, 61 94.6, 54 93, 45 86.4, 30 84.4, 11.6 82!"
                ),
                c,
                { light: 5, rim: 1, shade: 2 }
            ) +
            part(
                fit(
                    "11.7 74.4!, 30 77, 46.6 79, 56 85.2, 61 87, 69.5 84!, 69.5 85.4!, 61 88.6, 55.6 87, 46.4 80.6, 30 78.6, 11.7 76!"
                ),
                c,
                { light: 4, rim: 0, shade: 1 }
            ) +
            crease(30, 50, 62, 68, -3, 1.6) +
            crease(24, 52, 44, 80, -4, 1.5) +
            crease(20, 58, 24, 84, 2, 1.3) +
            crease(44, 50, 66, 74, -2, 1.3) +
            part(fit("19 47, 25 39, 36 35.6, 47 38, 54 45, 52.6 50.6, 45 50, 34 47, 25 50, 19.4 52.6"), w, {
                light: 7,
                rim: 1.3,
                shade: 2.6
            }) +
            crease(24, 46, 48, 45, -2.6, 1.1)
        );
    }
    const back = view === "B";
    return (
        fringe(
            fit(back ? "22 91, 34 94, 45 93, 56 94, 68 91" : "18 93, 30 96, 45 94.6, 60 96.4, 72 93"),
            4,
            back ? w.k : w.m
        ) +
        part(
            fit(
                back
                    ? "36 41, 28 46, 23 58, 21.6 74, 21 91.4!, 34 94.4, 45 93.4, 56 94.4, 69 91.4!, 68.4 74, 67 58, 62 46, 54 41"
                    : "36 43, 28 48, 23 58, 19 74, 17.4 93.4!, 30 96.4, 45 95, 60 96.8, 72.8 93.4!, 71 74, 67 58, 62 48, 54 43"
            ),
            w,
            { light: 9, rim: 1.5, shade: 4.4 }
        ) +
        part(
            fit(
                back
                    ? "21.3 83.6!, 34 86.6, 45 85.6, 56 86.6, 68.7 83.6!, 68.8 87.6!, 56 90.6, 45 89.6, 34 90.6, 21.2 87.6!"
                    : "18.3 84.6!, 30 87.8, 45 86.4, 60 88.2, 71.9 84.6!, 72.3 88.8!, 60 92.2, 45 90.4, 30 91.8, 17.9 88.8!"
            ),
            c,
            { shade: 2, light: 3, rim: 0.9 }
        ) +
        (back
            ? crease(34, 50, 29, 82, 2, 1.5) + crease(43, 52, 42, 82, 1, 1.3) + crease(56, 50, 60, 82, -2, 1.5)
            : crease(36, 50, 27, 84, 2, 1.7) + crease(58, 48, 38, 84, -3, 2) + crease(60, 52, 63, 84, -2, 1.5)) +
        part(fit("27.6 50, 31 42, 38 38.4, 45 39.4, 52 38.4, 59 42, 62.4 50, 54 47.6, 45 49.6, 36 47.6"), w, {
            light: 4,
            shade: 2,
            rim: 1.4
        }) +
        crease(33, 45, 57, 44.6, back ? -2 : 2, 1.1)
    );
}
