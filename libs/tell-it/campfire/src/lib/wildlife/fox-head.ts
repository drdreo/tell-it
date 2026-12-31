import type { Fox } from "./fox";
import { Bones } from "./fox-bones";
import { HEAD, JAW } from "./fox-head-points";
import { CREAM, FAR_FUR, FAR_SOOT, FUR, FoxPaint, SOOT } from "./fox-paint";
import { PoseValues } from "./fox-poses";
import { CIRCLE, DEGREE, clamp, mix, ramp } from "./numbers";
import { Placing, Point, ShapePoint, polygon, shape } from "./shapes";

type HeadShape = Exclude<keyof typeof HEAD, HeadPoint>;
type HeadPoint = "eyeN" | "eyeF";

/** The head as it is turned right now */
class TurnedHead {
    readonly flip: 1 | -1;
    /** 0 from the side, 90 from the front */
    readonly turn: number;
    readonly frontal: number;
    readonly tilt: number;
    private readonly drawing: 0 | 1;
    private readonly between: number;
    private readonly cos: number;
    private readonly sin: number;
    private readonly sink: number;

    constructor(
        readonly pose: PoseValues,
        private readonly at: Point,
        yaw: number
    ) {
        this.flip = yaw > 90 ? -1 : 1;
        this.turn = this.flip > 0 ? yaw : 180 - yaw;
        this.drawing = this.turn >= 45 ? 1 : 0;
        this.between = this.turn / 45 - this.drawing;
        this.frontal = Math.sin(this.turn * DEGREE);
        this.tilt = (-pose.nod * (1 - this.frontal * 0.8) + pose.tilt * (0.35 + 0.65 * this.frontal)) * DEGREE;
        this.cos = Math.cos(this.tilt);
        this.sin = Math.sin(this.tilt);
        this.sink = -pose.nod * this.frontal * 0.05;
    }

    contour(name: HeadShape): ShapePoint[] {
        const a = HEAD[name][this.drawing];
        const b = HEAD[name][this.drawing + 1];
        return a.map(([x, y, sharp], i) => [
            mix(x, b[i][0], this.between),
            mix(y, b[i][1], this.between),
            sharp || b[i][2]
        ]);
    }

    point(name: HeadPoint): Point {
        const a = HEAD[name][this.drawing];
        const b = HEAD[name][this.drawing + 1];
        return [mix(a[0], b[0], this.between), mix(a[1], b[1], this.between)];
    }

    readonly place: Placing = (x, y) => [
        this.at[0] + (x * this.cos - y * this.sin) * this.flip,
        this.at[1] + x * this.sin + y * this.cos
    ];

    /** Muzzle and eyes sink a little when the head nods towards us */
    readonly placeFace: Placing = (x, y) => this.place(x, y + this.sink);
}

export function drawHead(paint: FoxPaint, fox: Fox, bones: Bones): void {
    const p = fox.now;
    const head = new TurnedHead(p, bones.head, bones.headYaw);
    drawEar(paint, head, true);
    if (p.jaw > 1) {
        drawMouth(paint, head);
    }
    const skull = shape(head.contour("skull"), head.place);
    paint.tone(skull, FUR, 4.6);
    paint.inside(skull, () => {
        paint.tone(shape(head.contour("near"), head.place), CREAM, 3.4);
        if (head.turn > 12) {
            paint.tone(shape(head.contour("far"), head.place), CREAM, 3);
        }
    });
    paint.tone(shape(head.contour("muzzle"), head.placeFace), CREAM, 3);
    paint.tone(shape(head.contour("bridge"), head.placeFace), FUR, 3, { noRim: true });
    paint.fill(shape(head.contour("nose"), head.placeFace), "#12202a");
    drawEye(paint, head, "eyeN", mix(0.86, 1, head.frontal));
    drawEye(paint, head, "eyeF", ramp(15, 60, head.turn));
    drawEar(paint, head, false);
}

/** Turns around its root. Laid back it also gets shorter */
function placeEar(head: TurnedHead, root: Point, laidBack: number, far: boolean): Placing {
    const outwards = head.turn > 60 && far ? 1 : -1;
    const angle = laidBack * DEGREE * outwards;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const height = 1 - clamp(laidBack / 90) * 0.35;
    return (x, y) => {
        const X = x - root[0];
        const Y = (y - root[1]) * height;
        return head.place(root[0] + X * cos - Y * sin, root[1] + X * sin + Y * cos);
    };
}

function drawEar(paint: FoxPaint, head: TurnedHead, far: boolean): void {
    const [front, tip, back] = head.contour(far ? "earF" : "earN");
    const inside = head.contour(far ? "inF" : "inN");
    const root: Point = [(front[0] + back[0]) / 2, (front[1] + back[1]) / 2];
    const place = placeEar(head, root, far ? head.pose.earF : head.pose.earN, far);
    const inShade = far && head.turn < 60;
    const bulge = 0.7 * (far && head.turn > 60 ? 1 : 0.6);
    const ear = shape(
        [
            front,
            [mix(front[0], tip[0], 0.55) + bulge, mix(front[1], tip[1], 0.5)],
            tip,
            [mix(back[0], tip[0], 0.5) - 0.8, mix(back[1], tip[1], 0.5)],
            back,
            [root[0], root[1] + 3]
        ],
        place
    );
    const darkTip = shape(
        [
            [tip[0] - 7, tip[1] - 3, 1],
            [tip[0] + 7, tip[1] - 3, 1],
            [tip[0] + 5, tip[1] + 5.4, 1],
            [tip[0] + 0.4, tip[1] + 4, 1],
            [tip[0] - 5, tip[1] + 6.4, 1]
        ],
        place
    );
    paint.tone(ear, inShade ? FAR_FUR : FUR, 2.6);
    paint.inside(ear, () => paint.inside(darkTip, () => paint.tone(ear, inShade ? FAR_SOOT : SOOT, 1.8)));
    paint.fill(shape(inside, place), "#4a2730");
    if (head.turn > 25) {
        const [a, b, c] = inside;
        const hair: ShapePoint[] = [
            [a[0], a[1] + 1, 1],
            [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.42), 1],
            [mix(a[0], c[0], 0.55), c[1] + 1, 1]
        ];
        paint.fill(shape(hair, place), CREAM[2]);
    }
}

/** Open: jaw, throat, tongue */
function drawMouth(paint: FoxPaint, head: TurnedHead): void {
    const { frontal, pose } = head;
    const angle = pose.jaw * DEGREE * (1 - frontal * 0.6);
    const hingeX = mix(2.6, 0, frontal);
    const hingeY = 4.4;
    const short = 1 - frontal * 0.72;
    const place: Placing = (x, y) => {
        const X = (x - hingeX) * short;
        const Y = y - hingeY;
        return head.placeFace(
            hingeX + X * Math.cos(angle) - Y * Math.sin(angle),
            hingeY + X * Math.sin(angle) + Y * Math.cos(angle) + frontal * pose.jaw * 0.12
        );
    };
    const throat = polygon([
        head.placeFace(hingeX - 1, hingeY - 1),
        head.placeFace(14 * short - 1, 3),
        place(12.6, 3.8)
    ]);
    const tongue: ShapePoint[] = [
        [3, 3.4],
        [8, 2.6],
        [12.2, 2.2],
        [12.4, 3.8],
        [7, 4.6]
    ];
    paint.fill(throat, "#4a1f28");
    paint.fill(shape(tongue, place), "#d9785a");
    paint.tone(shape(JAW, place), CREAM, 2);
}

function drawEye(paint: FoxPaint, head: TurnedHead, name: HeadPoint, width: number): void {
    if (width < 0.15) {
        return;
    }
    const { context } = paint;
    const { flip, frontal, pose } = head;
    const open = clamp(1 - clamp(pose.lid));
    const outwards = name === "eyeN" ? 1 : -1;
    context.save();
    context.translate(...head.placeFace(...head.point(name)));
    context.rotate((outwards * 7 * frontal + 16 * (1 - frontal)) * DEGREE * flip + head.tilt * flip);
    context.scale(width * flip, 1);
    if (open < 0.22) {
        drawLid(context);
    } else {
        drawOpenEye(context, open, pose.shine, Math.sign(paint.light.x * flip || 1));
    }
    context.restore();
}

function drawLid(context: CanvasRenderingContext2D): void {
    context.beginPath();
    context.moveTo(-2, -0.3);
    context.quadraticCurveTo(0, 1.3, 2, -0.1);
    context.lineWidth = 0.85;
    context.lineCap = "round";
    context.strokeStyle = "#2a1a22";
    context.stroke();
}

/** shine: 1 when the fire is mirrored in it. glint: the side of the light */
function drawOpenEye(context: CanvasRenderingContext2D, open: number, shine: number, glint: number): void {
    const almond = (width: number, height: number) => {
        context.beginPath();
        context.moveTo(-width, 0.25);
        context.quadraticCurveTo(-0.3, -height * 1.7 * open, width, 0.1);
        context.quadraticCurveTo(0.2, height * 1.5, -width, 0.25);
    };
    const dot = (color: string, x: number, y: number, rx: number, ry = rx) => {
        context.fillStyle = color;
        context.beginPath();
        context.ellipse(x, y, rx, ry, 0, 0, CIRCLE);
        context.fill();
    };
    context.fillStyle = "#1a1820";
    almond(2.6, 1.5);
    context.fill();
    almond(2.4, 1.3);
    context.clip();
    dot(shine > 0.5 ? "#fff2c4" : "#ffb347", 0.15, 0.05, 1.3 + shine * 0.35);
    if (shine < 0.6) {
        dot("#1a1820", 0.2, 0, 0.72, 1);
        dot("#fff2c4", 0.2 + 0.5 * glint, -0.5, 0.34);
    }
}
