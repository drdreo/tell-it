import { soft } from "./motion";

type Point = readonly [x: number, y: number];
/** Sheet, left flap, right flap, left keel, right keel */
type Fold = readonly Point[][];

/** When each stage is reached */
const TIMES = [0, 0.34, 0.62, 1];

/**
 * Four stages of the same page, nose up: flat, corners in, sides in, wings out.
 * w and h: half of the page in the units of the drawing, in which the finished plane is 100 high
 */
export function foldsOf(w: number, h: number): Fold[] {
    const corner = -h + h * 0.95;
    const nose: Point = [0, -h * 1.15];
    const top: Point = [0, -h];
    const bottom: Point = [0, h];
    const closed: Point[] = [top, bottom, bottom];
    return [
        [
            [[-w, -h], top, [w, -h], [w, h], bottom, [-w, h]],
            [top, [-w, -h], [-w, -h]],
            [top, [w, -h], [w, -h]],
            closed,
            closed
        ],
        [
            [[-w, corner], top, [w, corner], [w, h], bottom, [-w, h]],
            [top, [-w, corner], [-3, corner]],
            [top, [w, corner], [3, corner]],
            closed,
            closed
        ],
        [
            [[-w * 0.5, h * 0.5], nose, [w * 0.5, h * 0.5], [w * 0.46, h], bottom, [-w * 0.46, h]],
            [nose, [-w * 0.5, h], [-2, h]],
            [nose, [w * 0.5, h], [2, h]],
            [nose, [-3, h], bottom],
            [nose, [3, h], bottom]
        ],
        [
            [
                [-17, 18],
                [0, -50],
                [17, 18],
                [9, 28],
                [0, 44],
                [-9, 28]
            ],
            [
                [0, -50],
                [-36, 38],
                [-9, 27]
            ],
            [
                [0, -50],
                [36, 38],
                [9, 27]
            ],
            [
                [0, -50],
                [-9, 27],
                [-1, 46]
            ],
            [
                [0, -50],
                [9, 27],
                [1, 46]
            ]
        ]
    ];
}

/** The path of every part at this moment, k from 0 to 1 */
export function foldedPaths(folds: Fold[], k: number): string[] {
    const stage = k >= TIMES[2] ? 2 : k >= TIMES[1] ? 1 : 0;
    const part = soft((k - TIMES[stage]) / (TIMES[stage + 1] - TIMES[stage]));
    return folds[stage].map((points, i) => {
        const next = folds[stage + 1][i];
        const moved = points.map(([x, y], n) => {
            const [toX, toY] = next[n];
            return `${(x + (toX - x) * part).toFixed(1)} ${(y + (toY - y) * part).toFixed(1)}`;
        });
        return `M${moved.join("L")}Z`;
    });
}
