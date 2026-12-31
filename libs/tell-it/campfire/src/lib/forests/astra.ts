/* The Window, Sonora. A night in a forest of giant saguaros. */

import { clamp } from "./drawing";
import { CreateForest } from "./forest.types";
import { context, find, isHome, lanterns, screenHead } from "./page";
import { createRunning } from "./running";
export { styles } from "./astra.styles";

/** A drawing that is an image of its own, so that the browser paints it once and not with every movement */
interface Plate {
    body: string;
    /** Milliseconds until it changes to the next time of day */
    delay: number;
    /** It looks the same at all times */
    fixed: boolean;
    /** The time of day it shows */
    key?: string;
    el?: Element;
    /** A copy in the old colours, while it fades out */
    old?: Element | null;
    fade?: Animation | null;
}

/** One command of a path: its letter and its numbers */
type Stroke = [string, ...number[]];

interface Petal {
    a: number;
    w: number;
    len: number;
    w0: number;
    h: number;
    c1: string;
    c2: string;
    lag: number;
}

interface Flower {
    x: number;
    y: number;
    s: number;
    a: number;
    dust: Path2D;
    petals: Petal[];
    /** 0 is a bud, 1 is open */
    open: number;
    /** How far it was open when the time changed */
    was: number;
    /** How far it is open at each time of day */
    levels: number[];
    base: string;
}

/** p: 0 to 1, how much of the story is over */
type Painter = (c: CanvasRenderingContext2D, p: number, t: number) => void;

/** A story that is told now */
interface Tale {
    draw: Painter;
    start: number;
    ms: number;
}

/** Where the little owl sits, and where it goes when the moon gets dark */
interface Roost {
    x: number;
    y: number;
    s: number;
    tx: number;
    ty: number;
}

const TIMES = [
    { key: "gold", name: "Apricot Sun" },
    { key: "lilac", name: "Batflight" },
    { key: "moon", name: "Elf Owl Moon" },
    { key: "hush", name: "The Hush" },
    { key: "flower", name: "Queen of the Night" }
];

const short = (x: number) => Math.round(x * 10) / 10;

const each = (count: number, fn: (i: number) => string) => Array.from({ length: count }, (_, i) => fn(i)).join("");

const fillOf = (c: string) => (c[0] === "#" ? c : `var(--as-${c})`);

const classOf = (k: string) => (k ? ` class="as-${k}"` : "");

const filled = (c: string, d: string, k = "") => `<path${classOf(k)} fill="${fillOf(c)}" d="${d}"/>`;

const group = (s: string, k = "", t = "") => `<g${classOf(k)}${t ? ' transform="' + t + '"' : ""}>${s}</g>`;

const placed = (x: number, y: number, s: string, a = 1, b = a, deg = 0) =>
    group(s, "", `translate(${x} ${y}) rotate(${deg}) scale(${a} ${b})`);

function layer(f: number, par: number, s: string, scaled = "") {
    return `<div class="layer as-plane" data-f="${f}" style="--k:${par}px"><svg width="2000" height="900" aria-hidden="true">${placed(1000, 0, scaled ? group(s, scaled) : s)}</svg></div>`;
}

function fleckPath(x: number, y: number, w: number, h = w) {
    return `M${short(x - w)} ${short(y)}q${short(w * 0.74)} ${short(-h * 1.9)} ${short(2 * w)} 0q${short(-w * 0.86)} ${short(1.59 * h)} ${short(-2 * w)} 0Z`;
}

function sparklePath(x: number, y: number, w: number) {
    return `M${x} ${short(y - w * 1.6)}q.4 ${short(w * 1.44)} ${w} ${short(w * 1.6)}q${-w} .3 ${-w} ${short(1.5 * w)}Q${short(x - 0.2)} ${short(y + 0.2)} ${short(x - w)} ${y}Q${short(x - 0.2)} ${short(y - 0.4)} ${x} ${short(y - w * 1.6)}Z`;
}

const DISC = "M-26 1C-27-13-15-26-1-26C13-27 25-16 26-2C28 13 14 26 1 26C-14 27-26 15-26 1Z";

// Once the last story is told, the shadow under the arch takes its place
// in the Milky Way. The little trail across his back is a second silhouette.
function constellation() {
    const points = [
        [-74, 11],
        [-54, 6],
        [-37, -9],
        [-8, -5],
        [21, -16],
        [33, -15],
        [47, -6],
        [29, 0],
        [22, 14],
        [42, 18],
        [-18, 10],
        [-44, 21],
        [14, -26],
        [-18, -35],
        [-2, -21],
        [-34, -26]
    ];
    let rays = "";
    let links = "";
    for (const strip of [
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        [3, 10, 11, 0],
        [13, 12, 4, 14, 15]
    ]) {
        links += "M" + strip.map(i => points[i].join(" ")).join("L");
    }
    points.forEach(([x, y], i) => {
        rays += sparklePath(x, y, [2.8, 1.8, 3.8, 1.9, 2.2, 3.1][i % 6]);
    });
    return group(
        group(
            filled(
                "#246281",
                "M-51 8L-57 2L-46 1C-35-20-17-10-6-10L10-16Q-24-21-38-33Q-8-32 12-21Q-13-31-23-40Q12-36 24-19Q39-23 51-6L42 0L29 0L24 9L46 20Q23 19 13 13Q-9 10-13 12L-48 24L-38 12L-84 14Z"
            ) +
                filled(
                    "#44999d",
                    "M-76 12L-33 5L-44 3Q-34-10-21-9Q-36-5-26 5L-43 19L-30 9ZM-29-30L4-24L17-17ZM-18-36L8-31L22-20L15-24ZM6-9L20-18L29-18Q12-11 13-6L23-4L17 2Z"
                ),
            "shape"
        ) +
            `<path fill="none" stroke="#8dd2bd" stroke-width=".82" d="${links}"/>` +
            filled("#ffedac", rays, "lights") +
            filled("#fff6de", sparklePath(33, -14, 3.4) + sparklePath(-35, -9, 2.4) + sparklePath(14, -26, 2.5)) +
            filled(
                "#a4efcf",
                "M-105 27L-85 20L-96 25L-64 19L-96 28ZM-75-7L-46-10L-70-5ZM-116 13L-64 4L-100 13Z" +
                    sparklePath(-84, 20, 2) +
                    sparklePath(-100, 9, 1.8) +
                    sparklePath(-62, -11, 2)
            ),
        "lepus"
    );
}

function buttes() {
    return (
        filled(
            "peak",
            `M-1050-100L-780-90L-588-133L-522-122L-439-138L-416-125L-395-136L-373-131L-351-111L-318-96L-255-96L-238-115L-205-119L-160-140L-116-106L-80-113L-40-91L-14-96L10-109L24-105L62-121L79-118L88-126L222-98L306-115L333-139L353-138L372-125L409-136L469-105L510-108L573-131L643-113L685-123L700-111L751-126L896-82L1050-120V200H-1050Z`
        ) +
        filled(
            "far",
            `M-1050-100L-701-94L-654-101L-646-143L-623-144L-616-139L-600-140L-597-116L-591-110L-589-91L-549-69L-492-93L-479-111L-469-111L-465-128L-439-129L-438-115L-428-115L-426-104L-393-86L-336-107L-298-76L-194-104L-145-90L-91-108L-70-91L-53-99L-50-111L-44-110L-43-105L-41-100L-35-96L-14-91L-2-99L2-117L8-118L10-126L25-124L26-106L32-104L34-113L39-113L41-101L65-88L153-104L210-120L221-132L226-158L254-157L267-147L273-139L274-110L307-91L322-98L333-118L336-135L344-136L348-112L392-85L439-104L448-118L452-130L475-131L487-100L511-97L524-73L618-99L682-91L715-117L795-122L810-91L1050-108V210H-1050Z`
        ) +
        filled(
            "peak",
            "M-55-98L-50-110L-50-101L-43-98L-46-99L-45-108L-43-105L-41-100L-34-96L-39-95ZM-2-98L2-117L8-118L10-126L15-125L12-119L11-113L8-113L8-102L4-103ZM294-98L220-118L231-123L228-132L234-132L236-141L226-139L226-158L244-157L242-154L249-136L260-131L256-117Z"
        )
    );
}

// Wind and old water have cut almost through a fin of sandstone.
function arch() {
    return (
        filled(
            "gate",
            `M-346-47L-302-79L-259-92L-250-116L-224-113L-209-105L-176-118L-152-111L-138-119L-136-148L-130-151L-128-174L-113-180L-95-180L-91-174L-77-175C-25-174 5-186 43-193L66-191L87-197L111-195L119-183L117-171L126-157L128-139L145-134L157-106L173-95L223-80L298-50L184-8L13-41L37-78L48-88L53-106L57-111L57-126L61-133Q64-155 42-163C22-170-19-163-46-156Q-74-146-81-120L-83-108L-79-98L-80-88L-64-73L-45-63L-34-45Z`
        ) +
        filled(
            "band",
            `M-207-100L-176-118L-155-112L-148-93L-99-81L-139-86L-164-101L-194-98ZM-138-119L-136-148L-130-151L-128-174L-113-180L-94-180L-91-174L-77-175C-25-174 5-186 43-193L66-191L87-197L111-195L113-192L83-179L65-178L74-172L42-182L11-174Q-8-170-34-168L-56-161L-87-148L-111-143L-106-149L-120-142L-126-131ZM-119-139L-93-141Q-80-141-66-146L-75-135L-82-128L-96-126L-88-129L-111-129L-106-132L-122-132ZM-104-103L-86-115L-81-120L-83-108L-79-98L-80-88L-64-73L-97-89L-112-90L-93-94ZM38-81L53-106L57-111L57-126L61-133L61-142L54-153L84-146L98-136L87-137L77-132L81-122L69-119L65-110L83-116L93-122L81-104L64-99L58-91L88-99L121-114L102-97L77-86L94-84L52-74L44-68L64-69L21-53ZM87-168L117-171L126-157L128-139L109-154L108-163ZM98-128L115-133L121-125L109-125L93-116Z`
        ) +
        filled(
            "ledges",
            `M-132-150L-128-174L-113-180L-95-180L-91-174L-77-175C-25-174 5-186 43-193L66-191L87-197L111-195L82-192L73-187L39-186Q-2-175-23-175L-38-170L-76-166L-100-157L-100-166L-115-166L-110-162ZM-85-150Q-69-151-56-160L-68-144L-80-141L-75-144L-107-139ZM-117-110L-99-114L-81-126L-83-108L-79-98L-94-94L-89-103L-104-102L-95-108ZM58-148L68-141L68-135L77-132L67-127L58-119L57-126L61-133ZM37-77L48-88L53-106L57-111L72-116L69-109L60-105L55-91L71-95L54-86L53-82L65-81L33-69ZM79-152L94-153L110-144L88-150ZM88-93L108-104L116-104Z`
        ) +
        filled(
            "cap",
            `M-128-171L-128-174L-113-180L-95-180L-91-174L-77-175Q-44-174-7-182L-49-172L-77-169L-100-163L-95-172L-106-175ZM0-183L43-193L66-191L87-197L111-195L83-193L70-188L42-190ZM-80-126Q-72-152-42-157L-65-146L-71-138L-75-137ZM-81-120L-83-108L-79-98L-80-88L-84-100L-89-100L-84-112ZM57-111L57-126L61-133L60-142L64-133L60-126L66-126ZM39-79L48-88L53-106L57-111L62-112L56-105L54-96L50-86ZM-92-118L-102-115L-89-120Z`
        ) +
        filled(
            "gate",
            "M-116-172L-113-158L-120-149L-115-158ZM-92-174L-86-160L-91-152L-89-160ZM39-191L31-180L38-182L44-179L39-184L36-184ZM72-136L88-143L86-146L104-149L89-145L91-141Z"
        )
    );
}

function ground() {
    return (
        filled(
            "land",
            "M-1050-43L-666-32Q-455-43-212-36L-224-41Q-165-41-122-30Q-27-12 38-20L98-23Q260-58 332-23L530-38L781-32L1050-40V2000H-1050Z"
        ) +
        filled(
            "sand",
            "M-980 3L-801-18L-567 4Q-299-35-213-18L-286-4Q-151-13-89 2L-116 5Q-39-7 54-3L26-1L116 11L218-6L184-8Q241-25 301-12L485-26L786 10L899-14L937 48L270 61L101 181L-502 83Z"
        )
    );
}

// A palm-sized elf owl in an old woodpecker hole.
function owl() {
    const eye =
        filled("#49303a", "M-6 0Q-6-6 0-6Q6-6 6 0C6 8-7 8-6 0Z") +
        filled("#ffbf43", "M-5 0Q-5-5 0-5Q5-5 5 0C5 7-5 7-5 0Z") +
        filled("#191a29", "M-3.8 0C-4-6 3-5 3 0C3 5-4 5-3.8 0Z") +
        filled("#fffae6", fleckPath(-1.7, -2, 1.4));
    const face =
        filled(
            "#844247",
            "M-16 0Q-17-10-10-14L-11-16L-6-14Q2-17 8-14L13-16L12-12Q20-4 14 6Q11 12 1 13C-6 14-15 10-16 0Z"
        ) +
        filled(
            "#ce7143",
            "M-16-2Q-17-11-10-14L-11-16L-6-14L-4-15L0-10L4-14L8-14L13-16L9-10Q5-6 0-6L-7-10Q-13-10-16-2Z"
        ) +
        filled(
            "#ffdc94",
            "M-14-6Q-10-12-1-6Q3-10 10-10L14-12L12-7L10-6C18 4 9 11 2 10L0 12L-7 9Q-14 8-14 2L-12 3L-15-2L-12-5Z"
        ) +
        filled("#ad5440", "M-13 0Q-13-7-7-7Q-2-7-1-4Q5-11 11-5Q17 5 4 6L0 7L-7 6Q-13 5-13 0Z") +
        filled("#351f30", "M-12 0Q-7 3-2 0Q-7 6-12 0ZM2 0Q7 3 11 0Q7 6 2 0Z") +
        group(placed(-6.8, -1, eye) + placed(6, -1, eye), "eyes") +
        filled("#ffd486", "M-3 3L0 1L2 4L-1 7Z") +
        filled("#8e4734", "M0 2L3 3L-1 7Z") +
        filled("#ffe7ad", "M-14-10Q-10-12-2-7L-1-4L-6-7ZM2-6Q7-10 14-10L5-6L1-4ZM-8-13L-5-12L-6-10ZM2-13L5-13L2-10Z");
    return (
        filled("sage", "M-20 1Q-20-24-3-26Q20-30 20-6Q23 19 3 22Q-24 23-20 1Z") +
        filled("#080f1c", "M-18 1Q-18-22-3-24Q17-27 18-6Q21 17 2 19Q-20 20-18 1Z") +
        group(
            filled("#8f4540", "M-14 15L-15 6L-11-2L11-4L15 10L14 17L4 21L-9 19Z") +
                filled("#f1aa65", "M-10 4L8 4L11 15L8 19L-5 20L-12 14Z") +
                filled("#9e4340", "M-7 11L-3 12L-4 15ZM-2 14L2 13L0 17ZM4 11L7 10L6 15Z") +
                placed(-1, -4, group(face, "head")),
            "owl"
        ) +
        filled("skin", "M-19 10L-11 16Q-2 20 9 15L18 10L18 25L-20 28Z") +
        filled(
            "#dc7842",
            "M-11 20Q-11 12-7 15Q-3 13-4 19L-6 21L-7 17L-8 20L-9 17ZM4 19Q4 14 7 15Q11 11 11 18L9 16L8 20L6 17Z",
            "feet"
        )
    );
}

const panel = (s: string, k = "") => `<svg width="360" height="400" aria-hidden="true"${classOf(k)}>${s}</svg>`;

function fruit(x: number, y: number, s: number, a: number) {
    return placed(
        x,
        y,
        filled("#802d48", "M-5 2C-6-3-15-16-11-25L-7-31L4-30Q13-30 12-19Q13-10 3 2Z") +
            filled("bloom", "M-6-5Q-13-15-11-25L-8-31L5-30Q13-30 11-19Q13-8 3-1L5-15L3-12Q2-21-4-20Z") +
            filled("#ffa053", "M1-30L8-28L12-22L9-15L9-23L3-25ZM-4-17L-2-21L-2-16ZM0-7L1-10L2-6Z") +
            filled("#9d3e42", "M-7-28L-9-35L-4-32L-1-38L2-32L7-35L5-29L9-27L0-27Z") +
            filled("#ffb749", "M-5-29L-9-36L-4-34L-4-38L0-32L6-36L2-30Z"),
        s,
        Math.abs(s),
        a
    );
}

function airLayer() {
    return `<div class="layer as-canyon" data-f=".48" style="--k:1px"><div style="left:1000px"><div class="as-window"><canvas width="576" height="256" class="as-air" style="position:absolute;left:-144px;top:-64px;width:288px;height:128px"></canvas></div></div></div>`;
}

const { sin, cos, PI } = Math;

const easeInOut = (a: number) => clamp(a) ** 2 * (3 - 2 * clamp(a));

function fillEllipse(c: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number, ang = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, ang, 0, PI * 2);
    c.fillStyle = col;
    c.fill();
}

function drawBat(c: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number, phase: number) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(size, size);
    c.beginPath();
    c.moveTo(-1, -1);
    c.lineTo(-1, -2);
    c.lineTo(0, -1);
    c.lineTo(1, -2);
    c.lineTo(1, -1);
    for (const s of [1, -1]) {
        const w = 10 + 2 * sin(phase + s * 0.24);
        const y = 8 * sin(phase + s * 0.21);
        const b = 4 * sin(phase - 1.6);
        c.moveTo(s, -0.5);
        c.quadraticCurveTo(s * 5, b - 3, s * w, y);
        c.quadraticCurveTo(s * (w - 4), y * 0.27, s * 7, b + 2.6);
        c.quadraticCurveTo(s * 4, b + 1, s * 3, b * 0.6 + 3.1);
        c.quadraticCurveTo(s, 1, 0, 3.8);
        c.lineTo(-s, 0);
    }
    c.fillStyle = "#32233d";
    c.fill();
    c.restore();
}

// A second, much colder fire: small tongues of corona lift off the limb
// of the occluded moon and curl back into it, rather than a soft glow.
function drawCorona(c: CanvasRenderingContext2D, t: number, amount: number) {
    c.save();
    c.translate(-13, 1);
    c.globalAlpha = easeInOut((amount - 0.43) / 0.57);
    for (let i = 0; i < 8; i++) {
        const a = t * (1.7 + 0.12 * i) + i * 4.05;
        const rise = Math.max(0, sin(a)) ** 2;
        const u = 4 * sin(a * 0.65) + 2;
        const h = 2 + 5 * rise + sin(2.4 * a);
        c.save();
        c.rotate(0.81 * i + 0.1 * sin(a));
        c.translate(0, -23);
        c.beginPath();
        c.moveTo(-7, 1.9);
        c.quadraticCurveTo(-2, -0.4, u, -h);
        c.quadraticCurveTo(u - 1, -1, 7, 0.96);
        c.lineTo(1, 0.17);
        c.fillStyle = i % 2 ? "#fa5c4c" : "#db434c";
        c.fill();
        c.beginPath();
        c.moveTo(-6, 1.8);
        c.quadraticCurveTo(-2, 1.4, u * 0.8, -h * 0.6);
        c.quadraticCurveTo(u * 0.45, -0.5, 4, 0.5);
        c.fillStyle = "#ff9656";
        c.fill();
        if (rise > 0.5) {
            fillEllipse(c, "#ee6d59", u + 2, -h - 2, rise * 0.55, rise * 1.35, -0.67);
        }
        c.restore();
    }
    c.restore();
}

// Wind runs through the little globemallows from one bank to the other.
function drawMallows(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, side: number) {
    c.save();
    c.translate(x, y);
    c.scale(side * s, s);
    const gust = 0.44 * sin(t * 1.9) + 0.85 * Math.max(0, sin(t * 0.83)) ** 4;
    for (let i = 0; i < 6; i++) {
        const h = 21 + 14 * sin(i * 1.26 + 1.6);
        const a = (i - 2.6) * 6;
        const bend = side * (gust * 8 + 2 * sin(t * 2.47 + i)) * (h / 30);
        const endX = a + bend;
        c.fillStyle = i % 2 ? "#23444b" : "#102933";
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(a * 0.24, -h * 0.67, endX, -h);
        c.quadraticCurveTo(a * 0.41 + 4, -h * 0.47, 3, 1);
        c.fill();
        if (i % 2 === 0) continue;
        fillEllipse(c, "#376364", endX * 0.52 + 3, -h * 0.73, 5, 1.4, -0.79);
        fillEllipse(c, "#b44b37", endX - 1, -h - 2, 3.4, 4, 0.28);
        fillEllipse(c, "#f77c38", endX - 3, -h - 2, 1.95, 3, -0.84);
        fillEllipse(c, "#ffb854", endX, -h - 3, 1.81, 3, 0.54);
    }
    c.restore();
}

const inAndOut = (p: number, a: number, b: number, w = 0.08) => easeInOut((p - a) / w) * easeInOut((b - p) / w);

function moveVisitor(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
    c.canvas.style.display = "block";
    c.canvas.style.transform = `translate(${short(x)}px,${short(y)}px) scale(${size})`;
    c.setTransform(2, 0, 0, 2, 160, 152);
    c.clearRect(-80, -76, 160, 152);
}

// On a sideways phone the words are tucked under the right-hand bough.
function shelter() {
    return group(
        filled(
            "spine",
            `M182-334H1082V35L506 45L316 76L230 37L189-3L203-21L190-16L209-53L186-44L202-75L224-83L217-98L210-92L203-111L184-102L159-136L183-130L167-159Z`
        ) +
            filled(
                "ink",
                `M250-162L260-89L296-62L285-92L344-47L417-65L406-48L487-75L572-58L685-72L812-21L386-3L322 1L335 5L279-6L273-34L246-67L255-24L240-49L218-53L241-59Z`
            ),
        "shelter"
    );
}

/** How many petals, dark and light colour, how far they spread, turned by, width and height */
const PETAL_ROWS: [number, string, string, number, number, number, number][] = [
    [9, "#fe8580", "#ffb074", 108, 4, 1, 1],
    [8, "#ffc586", "#ffebac", 96, 1, 0.87, 0.9],
    [7, "#ffecb4", "#fffce4", 99, -5, 0.84, 0.77]
];

export const createForest: CreateForest = kit => {
    const { world, camp } = kit;
    const still = () => kit.still();
    const running = createRunning();

    let seed = 6427;

    const chance = (m = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * m;

    const between = (l: number, h: number) => short(l + chance(h - l));

    // Keep the intricate cuts in a handful of vector plates. They're made here,
    // not fetched. Only the plates and live details participate in style/layout.
    let plates: Plate[] = [];

    let pendingFrame = 0;

    function addPlate(x: number, y: number, w: number, h: number, body: string, delay = 0) {
        const i =
            plates.push({
                body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`,
                delay,
                fixed: !body.includes("var(")
            }) - 1;
        return `<image class="as-plate" data-as-i="${i}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    }

    function printPlates(jump: boolean) {
        const css = getComputedStyle(world);
        const cache: Record<string, string> = {};
        const key = world.dataset["time"] ?? "";
        const tones: Record<string, string | number> = {
            warm: css.getPropertyValue("--as-light").trim(),
            eclipse: +(key === "hush"),
            night: +(key === "moon"),
            flowers: +(key === "flower"),
            stars: key === "gold" ? 0 : key === "hush" ? 0.23 : 1,
            bud: +(key !== "moon" && key !== "flower")
        };
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
        const start = performance.now();
        const queue: Plate[] = [];
        for (const p of plates) {
            if (p.old) {
                p.fade?.cancel();
                p.old.remove();
                p.old = p.fade = null;
            }
            if (p.key === key || (p.fixed && p.key)) continue;
            queue.push(p);
        }
        // Decode the new cuts over several frames rather than in one spike.
        // Negative delay lets all the fades keep their common starting time.
        function print(p: Plate) {
            const el = p.el;
            if (!el) return;
            if (!jump && p.key) {
                const old = el.cloneNode() as Element;
                p.old = old;
                el.after(old);
                const a = (p.fade = running.animate(old, [{ opacity: 1 }, { opacity: 0 }], {
                    duration: 4650,
                    delay: p.delay + start - performance.now(),
                    fill: "both",
                    easing: "ease-in-out"
                }));
                a.onfinish = () => {
                    old.remove();
                    a.cancel();
                    if (p.old === old) {
                        p.old = p.fade = null;
                    }
                };
            }
            const svg = p.body
                .replace(/class="as-([a-z]+)"/g, (_: string, k: string) => (k in tones ? `opacity="${tones[k]}"` : ""))
                .replace(
                    /var\((--as-[a-z]+)\)/g,
                    (_: string, k: string) => cache[k] || (cache[k] = css.getPropertyValue(k).trim())
                );
            el.setAttribute("href", "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
            p.key = key;
        }
        if (jump) {
            queue.forEach(print);
            return;
        }
        queue.sort((a, b) => a.delay - b.delay);
        const advance = () => {
            pendingFrame = 0;
            const next = queue.shift();
            if (next) {
                print(next);
            }
            if (queue.length) {
                pendingFrame = requestAnimationFrame(advance);
            }
        };
        advance();
    }

    function sky() {
        const stars = (c: string, h: number) =>
            filled(
                c,
                each(182, i => {
                    const x = i < 65 ? between(-265, 265) : between(-1140, 1140);
                    const y = i < 65 ? between(-365, -110) : between(-820, -140);
                    return i % 17 ? fleckPath(x, y, between(0.45, h)) : sparklePath(x, y, between(1.4, 2.7));
                })
            );
        return (
            filled("high", "M-2250-2000H2250V700H-2250Z") +
            addPlate(
                -1040,
                -838,
                2080,
                1118,
                filled("high", "M-1040-839H1040V282H-1040Z") +
                    filled(
                        "silk",
                        "M-1040-315Q-720-275-569-347Q-532-357-481-358L-521-344Q-344-369-215-276L-247-297C-100-247-20-298 114-275S256-251 350-280L318-280C435-300 526-370 625-339S936-302 1040-382V340H-1040Z"
                    ) +
                    filled(
                        "west",
                        "M-2040-228L-830-205Q-655-246-460-216L-490-226Q-376-202-304-228T-172-202Q-100-185-11-210L-48-207Q111-240 231-202L214-211Q300-190 394-215C620-258 703-212 1040-256V320H-1040Z"
                    ) +
                    filled(
                        "low",
                        "M-1030-181Q-690-121-553-176C-399-226-199-126-36-172L-61-163Q-1-174 107-173Q288-172 388-182L354-175Q532-157 656-182T1040-172V300H-1030Z"
                    ) +
                    filled(
                        "ray",
                        "M-1030-122Q-857-146-729-124T-324-112Q-76-138 12-132Q104-110 187-136T558-135L525-130Q733-155 1030-127V300H-1030Z"
                    ) +
                    group(stars("#82bdbd", 1) + stars("#ffecc4", 1.45), "stars") +
                    heavens()
            ) +
            constellation() +
            group(
                group(placed(-31, -139, filled("#fff6bc", DISC), 0.83), "day") +
                    group(
                        placed(
                            11,
                            -142,
                            filled(
                                "#fff4d9",
                                "M12-21C-8-19-13 9 10 14Q16 16 24 11C13 30-12 30-21 11C-31-10-10-33 12-21Z"
                            ),
                            0.6,
                            0.6,
                            -22
                        ),
                        "twilight"
                    ) +
                    group(
                        placed(
                            -22,
                            -139,
                            filled("#fffbd9", DISC) +
                                filled(
                                    "#ebecc9",
                                    "M-23 4Q-23-4-18-8L-11-6Q-8-14-2-9L-3-6L-7-5Q-16 0-5 5Q-9 10-13 9Q-19 9-17 14ZM6 10Q11 3 17 10Q16 18 7 15ZM-4-22L3-21L-1-18L-6-20Z"
                                ),
                            0.89
                        ),
                        "night"
                    ) +
                    group(
                        placed(
                            -13,
                            -138,
                            filled("#ff785d", DISC) + placed(1, -2, group(filled("#14142b", DISC), "umbra"), 0.902),
                            0.9
                        ),
                        "eclipse"
                    ) +
                    group(
                        placed(-1, -133, filled("#fff4b6", "M-21-19C-10-6 10-6 20-20C23 7-25 7-21-19Z"), 1, 1, 16),
                        "flowers"
                    ),
                "orbs"
            )
        );
    }

    function heavens() {
        let milky = "";
        let dust = "";
        let scatter = "";
        for (let i = 0; i < 220; i++) {
            const x = between(-270, 280);
            const y = short(-313 - x * 0.48 + Math.sin(x * 0.013) * 26 + between(-26, 26));
            milky += fleckPath(x, y, between(1, 4), between(1, 3));
            dust +=
                i % 25
                    ? fleckPath(x, short(y + between(-48, 48)), between(0.38, 1.3), between(0.54, 1.6))
                    : sparklePath(x, y, between(1.7, 3.8));
            if (i % 4 === 0) {
                scatter += fleckPath(between(-65, 67), between(-168, -112), between(0.34, 1.22), between(0.58, 1.32));
            }
        }
        const comet =
            filled("#80dcc0", "M-2 2L8-6L53-19L22-6L28-10ZM17-10L27-14L22-11Z") +
            filled("#fff6c1", sparklePath(0, 0, 2.3) + "M3-2L39-14L12-3Z");
        return (
            group(
                placed(
                    6,
                    57,
                    filled(
                        "#205771",
                        "M-456-268L-157-222L-210-242C-133-230-33-269 41-309L6-301Q41-310 158-388L127-378L381-517L279-432L298-436L142-333L167-358Q57-269-21-255L-13-263L-210-194Z"
                    )
                ) +
                    placed(6, 57, filled("#31888e", milky) + filled("#fff9ce", dust)) +
                    filled("#fff9ce", scatter) +
                    placed(-141, -272, comet, 1.8) +
                    placed(-60, -308, comet, 0.78) +
                    placed(100, -238, comet, 1.41) +
                    placed(-45, -140, comet, 0.62) +
                    placed(23, -154, comet, 0.45),
                "flowers"
            ) +
            group(
                filled(
                    "#ffe8b7",
                    scatter + sparklePath(-57, -130, 2.3) + sparklePath(13, -151, 1.8) + sparklePath(39, -142, 2)
                ),
                "night"
            ) +
            group(
                filled(
                    "#d74353",
                    "M-40-136Q-44-142-39-151L-42-144L-36-150ZM-34-157L-37-151L-25-162L-14-167L-18-164L-5-168L-12-162ZM8-149L2-160L11-149L11-152L15-139L12-143L18-133L12-135L15-128ZM-38-132L-30-120L-30-124L-22-116L-10-114L-22-111L-17-114L-30-115L-28-117L-39-126Z"
                ),
                "eclipse"
            )
        );
    }

    function clouds() {
        return group(
            addPlate(
                -544,
                -233,
                1150,
                177,
                filled(
                    "cloud",
                    "M-514-171Q-442-194-396-179L-411-180Q-376-172-340-173L-240-170L-275-163L-439-160ZM-171-134L-127-138Q-107-150-70-142L-33-138L-51-135L-132-130ZM-8-121L7-125Q34-139 64-127L82-130L108-123L117-121ZM179-167Q269-189 295-181L284-181Q322-181 336-174Q377-165 439-168L473-162L269-160ZM399-208L531-219L581-213L557-209Z"
                ) +
                    filled(
                        "cloudlip",
                        "M-148-132L-54-137L-33-138L-48-135L-69-133ZM-75-129L-43-132L-53-129ZM-8-121Q12-124 50-124L77-121ZM221-162L293-165L395-161L354-160ZM-342-162L-240-170L-271-163Z"
                    )
            ),
            "stratus"
        );
    }

    // When the camera tilts up the mesas rise clear of the tree line. A second
    // range of saguaro foothills descends from the rock to the dry river bed.
    function foothills() {
        const save = seed;
        seed = 391;
        const ridges =
            filled(
                "gate",
                `M-393-30L-260-75L-197-89L-114-86L-78-84L-48-63L-34-45L-53-48L-31-39L-45-39L-15-26L-61-24L-16-19L-29-18L9-13L64-41L7-38L32-67L56-91L101-92L229-65L307-27L352-36L392-31L505-50L563-83L627-96L698-60L747-91L767-87L810-123L1040-109V472H-1040V-91L-851-76L-821-59L-762-93L-643-66L-564-37L-469-69L-433-51Z`
            ) +
            filled(
                "band",
                `M-392-36L-281-73L-298-56L-214-67L-235-57L-173-65L-132-59L-101-69L-127-42L-81-49L-53-46L-79-40L-194-32L-185-37L-207-34ZM-102-24L-61-27L-14-26L-61-24L-16-19L-36-16L-69-20ZM13-41L39-72L54-71L36-60L77-66L27-48L82-45L47-42L92-39L54-32L10-28L42-35L7-38ZM123-50L177-57L184-47L217-49L206-44L303-34L246-30L256-24L140-26L158-30L93-31L170-40Z`
            ) +
            filled(
                "ledges",
                "M-104-55L-75-59L-69-65L-42-49L-87-52L-114-47ZM-40-39L-32-37L-25-32L-40-35L-68-34ZM8-38L34-58L30-52L59-55L21-46L44-45L13-41ZM-16-18L-29-18L9-13L35-25L19-13L38-12L0-10Z"
            ) +
            filled("cap", "M-69-62L-60-61L-43-51L-71-57L-54-56ZM13-41L38-72L35-65L45-68L31-58L30-52Z") +
            filled(
                "haze",
                "M-816-20L-484-30L-345-38L-229-22L-255-22Q-198-16-91-15L-117-13L-52-13L-28-10Q-4-10 5-6L-27-4Q42-1 75-12L61-11L119-23L223-19L299-31L356-31L598-23L789-62L816 68H-816Z"
            ) +
            placed(0, 53, thicket(-47, "ridge", 17, 12, 34), 1, 0.8) +
            placed(-30, 109, thicket(-47, "blue", 30, 29, 69), 1, 1.3) +
            filled(
                "middle",
                "M-905 38Q-481 62-341 47L-383 55L-314 56L-281 52L-111 100Q-6 57 149 79L135 75L185 77L274 45L266 55L438 27L960 34V466H-905Z"
            );
        seed = save;
        return ridges;
    }

    // Column and elbow silhouettes. Width, pitch and the number and reach of arms vary with age.
    function saguaro(
        x: number,
        y: number,
        h: number,
        w: number,
        c: string,
        lean = 0,
        arms = 2,
        side = 1,
        detail = false
    ) {
        const u = w * 0.5;
        const W = short(w * 0.78);
        let d = `M${-u} 0Q${short(-u * 1.32)} ${short(-h * 0.37)} ${-u} ${short(-h + u)}C${-u} ${short(-h - u * 0.52)} ${u} ${short(-h - u * 0.38)} ${u} ${short(-h + u)}Q${short(u * 1.2)} ${short(-h * 0.5)} ${short(u * 0.76)} 0Z`;
        const rib = `M${short(-side * w * 0.24)} ${short(-h + w)}q${short(-side * w * 0.05)} ${short(h * 0.58)} ${short(side * w * 0.07)} ${short(h * 0.92)}l${short(-side * w * 0.18)} 0Q${short(-side * u)} ${short(-h * 0.83)} ${short(-side * w * 0.24)} ${short(-h + w)}`;
        for (let i = 0; i < arms; i++) {
            const s = side * (i % 2 ? -1 : 1);
            const a = short(-h * (0.32 + i * 0.118 + chance(0.1)));
            const b = short(a - h * between(0.24, 0.36));
            const z = short(s * w * between(1.14, 1.76));
            const e = short(z + s * W);
            const bend = short(a - w * 0.84);
            d += `M0 ${a}Q${e} ${a} ${e} ${bend}L${e} ${b}q${short(-s * W * 0.55)} ${short(-W)} ${short(-s * W)} 0L${z} ${bend}Q${z} ${short(a - W * 0.8)} 0 ${short(a - W * 0.75)}Z`;
        }
        // isolate the elbows from the column so opposite windings cannot punch holes in it
        const parts = d.split("M").slice(1);
        return placed(
            x,
            y,
            parts.map(k => filled(c, "M" + k)).join("") + (detail ? filled("prick", rib) : ""),
            1,
            1,
            lean
        );
    }

    function thicket(y: number, c: string, step: number, min: number, max: number) {
        let d = `M-1030 ${y}`;
        let forest = "";
        for (let x = -1020; x < 1030; x += between(step * 0.54, step * 1.9)) {
            const j = short(y - 9 * Math.cos(x * 0.018 + step) + between(-4, 3));
            const h = short(between(min, max) * Math.min(1, 0.41 + Math.abs(x) / 142));
            const w = short(h * between(0.061, 0.108));
            d += `L${short(x)} ${j}l3 -4 1 3 4 -2 -1 3`;
            const lean = between(-0.1, 0.1);
            const q = (u: number, b: number) => `${short(x + w * u - b * lean)} ${short(j + b)}`;
            forest += `M${q(-0.4, 6)}L${q(-0.5, -h)}Q${q(0.1, -h - w)} ${q(0.5, -h)}L${q(0.4, 6)}Z`;
            for (const s of [-1, 1]) {
                if (chance() < 0.38) continue;
                const a = -h * between(0.25, 0.55);
                const b = a - h * between(0.14, 0.37);
                const u = s * between(0.98, 1.58);
                const v = u + s * 0.79;
                forest +=
                    s > 0
                        ? `M${q(0, a - w)}Q${q(u, a - w * 0.8)} ${q(u, a - w * 1.5)}L${q(u, b)}Q${q(u + 0.42, b - w)} ${q(v, b)}L${q(v, a - w * 1.3)}Q${q(v, a)} ${q(0, a)}Z`
                        : `M${q(0, a)}Q${q(v, a)} ${q(v, a - w * 1.3)}L${q(v, b)}Q${q(u - 0.46, b - w)} ${q(u, b)}L${q(u, a - w * 1.5)}Q${q(u, a - w * 0.8)} ${q(0, a - w)}Z`;
            }
        }
        return filled(c, d + "L1030 500H-1030Z" + forest);
    }

    function middle() {
        return addPlate(
            -1020,
            -310,
            2040,
            625,
            group(
                filled(
                    "#793956",
                    "M-531-101L-308-95Q-247-106-320-109Q-206-119-159-103T-58-102Q-108-92-149-100T-246-105Q-166-84-30-96L30-86Q150-102 183-132Q212-152 245-151Q188-133 191-125Q262-144 335-125L395-88L466-59L-408-39Z"
                ) +
                    filled(
                        "#a5455a",
                        "M56-93Q108-105 136-118Q177-146 217-153Q164-133 150-118L170-122Q143-108 92-102L116-104ZM-56-94Q-174-62-206-96Q-189-98-125-94L-149-94Q-144-82-56-94Z"
                    ),
                "eclipse",
                "translate(0 26)"
            ) +
                filled(
                    "haze",
                    "M-766-56Q-361-52-303-71Q-242-79-143-81L-161-77Q-31-72 60-84L40-79L326-77L726-46V200H-766Z"
                ) +
                thicket(-65, "ridge", 16, 9, 36) +
                thicket(-44, "blue", 33, 18, 77) +
                thicket(-22, "middle", 45, 39, 103) +
                [
                    [-425, 9, 195, 14, 4, 2],
                    [-267, 17, 252, 18, -5, 3],
                    [-115, -4, 126, 12, 2, 2],
                    [-80, -14, 82, 8, -3, 2],
                    [81, -7, 109, 10, -4, 2],
                    [228, 24, 164, 18, 5, 2],
                    [388, 30, 247, 22, 6, 3],
                    [506, 4, 192, 15, -8, 2]
                ]
                    .map(([x, y, h, w, a, m]) => saguaro(x, y, h, w, "sage", a, m, x > 0 ? 1 : -1, true))
                    .join(""),
            500
        );
    }

    // Paired willow-like leaflets of the mesquite, in clumps along a drooping rachis.
    function spray(x: number, y: number, a: number, s: number, c: string) {
        let d = "M-1 0Q10 19 5 41Q9 20 1 4Z";
        for (let i = 0; i < 8; i++) {
            const b = i * 4;
            const t = short(5.8 * Math.sin(i * 0.26));
            const h = between(6, 14);
            const w = between(5, 15);
            const p = i % 2 ? -1 : 1;
            d += `M${t} ${b + 2}q${short(w * 0.68 * p)} 1 ${short(w * p)} ${h}Q${t} ${short(b + h * 0.79)} ${t} ${b + 2}`;
        }
        return placed(x, y, filled(c, d + "M6 32Q8 40 2 47Q0 41 6 32Z"), s, s, a);
    }

    function roof() {
        let b = "";
        for (let i = -850; i < 860; i += between(8, 29)) {
            const y = short(-237 + Math.sin(i * 0.018) * 10 + (Math.abs(i) > 124 ? 18 : -6));
            b += `M${short(i - 56)} ${y - 45}q27 -18 50 -11q60 -1 56 24q21 13 -7 28l-6 -4q-12 17 -54 8l5 8q-38 -3 -46 -53Z`;
        }
        return (
            filled(
                "spine",
                b +
                    "M-280-255H290L204-220L106-196L66-207L48-203Q10-211-17-205L-31-208L-76-200L-85-205L-153-190L-209-183Z"
            ) +
            placed(
                0,
                -213,
                filled(
                    "spine",
                    "M-1100-530H1100V-38L932-12L761-49L702-76L567-74L413-51L354-37L268-63L216-34L169-14L80-27L0-39L-91-22L-178-36L-261-63L-352-41L-586-92L-702-52L-872-69L-1040-36Z",
                    "ceiling"
                )
            ) +
            filled(
                "skin",
                "M-299-260Q-142-238-83-263Q6-268 52-240L149-243L220-278L315-257L280-213Q232-229 184-189L181-200L118-186L131-199Q99-209 77-196L80-210Q40-203 28-216L33-221Q-28-209-51-224L-94-208L-115-211L-147-187L-156-196L-249-171Z"
            ) +
            filled(
                "ink",
                "M-416-128C-290-143-216-199-180-219Q-140-241-110-259L-160-247L-192-259L-169-240Q-286-177-416-167ZM-213-200C-131-237-97-211-51-236Q-81-213-106-215Q-134-216-220-188ZM241-139Q165-233 64-239L129-239L149-261L143-236L194-213L188-227L214-191Q248-171 251-152Z"
            ) +
            [
                [-199, -224, 26, 1.3],
                [-147, -226, -30, 0.94],
                [-131, -223, 24, 0.88],
                [-114, -222, -10, 0.6],
                [-85, -223, -22, 0.42],
                [-41, -232, 5, 0.47],
                [102, -216, 12, 0.54],
                [112, -216, -22, 0.9],
                [143, -222, 28, 1.3],
                [147, -210, 6, 1.6],
                [167, -216, -24, 1.43],
                [210, -205, 24, 1.6]
            ]
                .map(([x, y, a, s], i) => spray(x, y, a, s, i % 3 ? "spine" : "sage"))
                .join("") +
            filled(
                "ink",
                "M-321-281Q-198-329-107-264L-115-277Q21-251 53-280L97-271L123-281L161-253L219-268L332-285L375-240Q297-252 192-201L191-211L173-202L177-217L152-211L159-223Q125-244 86-214L91-225L69-218Q26-233-19-221L-13-230Q-80-225-92-236L-157-211L-143-225Q-193-227-215-193L-216-210Q-241-206-287-170Z"
            )
        );
    }

    function grass(x: number, y: number, s: number, c: string, a = 0) {
        let d = "";
        for (let i = -5; i < 6; i++) {
            const x0 = short(i * 1.68);
            const v = short(i * between(2, 5));
            const h = between(-32, -13);
            const w = between(1, 5);
            d += `M${x0} 0q${short(v * 0.3)} ${short(h * 0.68)} ${v} ${h}Q${short(x0 + v * 0.39 + w)} ${short(h * 0.47)} ${short(x0 + w)} 1Z`;
        }
        return placed(x, y, filled(c, d), s, s, a);
    }

    function pebbles(x: number, y: number, s: number, c = "cold", lit = "rock", edge = "sage", shade = "ink", a = 0) {
        const h = between(-16, -9);
        const z = between(3, 14);
        const u = between(-16, -6);
        return placed(
            x,
            y,
            filled(shade, "M-49-2L-25-3L-2-9L20-1L9 3L-19 4Z") +
                filled(c, `M-27-1L-21-9L${u} ${h}L${z} ${h + 2}L18-6L21-1L2 2Z`) +
                filled(lit, `M${u} ${h}L${z} ${h + 2}L18-6L21-1L8-2L2-6L-14-7L-21-9Z`) +
                filled(edge, `M${u} ${h}L${z} ${h + 2}L18-6L7-9L-3-8L1-10L-12-10Z`),
            s,
            Math.abs(s) * between(0.67, 1.25),
            a
        );
    }

    function verge() {
        return (
            filled(
                "spine",
                "M-890 38L-754-14L-662-13L-600-31L-538 6L-371-15L-302-34L-254-30L-260-36L-182-11L-111 11L-159 10L-98 19L-229 37L-195 46L-299 123L-806 149ZM103 7L129-12L153-17L192-39L234-20L297-34L335-24L350-46L391-30L566-64L667-16L809-30L841 120L396 132L170 38L215 24Z"
            ) +
            each(38, () => {
                const x = between(155, 740) * (chance() < 0.5 ? 1 : -1);
                return grass(x, between(-31, 11), between(0.4, 1.5), "spine", between(-17, 20));
            }) +
            each(26, () => {
                const x = between(145, 810) * (chance() < 0.5 ? 1 : -1);
                return pebbles(
                    x,
                    between(0, 39),
                    between(0.45, 1.7) * (x > 0 ? -1 : 1),
                    "skin",
                    "sage",
                    "prick",
                    "spine"
                );
            })
        );
    }

    function banks() {
        return (
            filled(
                "ink",
                "M-790 55L-271 63L-308 47L-156 66L-131 74L-209 79L-183 82L-593 140ZM115 60L203 32L845 48L745 119L267 72L185 68Z"
            ) +
            [
                [-204, 47, 1.5],
                [-178, 22, 1.6],
                [-150, 30, 1.1],
                [-139, 48, 0.85],
                [-62, 10, 0.46],
                [127, 15, 0.8],
                [148, 31, 1.5],
                [169, 55, 1.2],
                [207, 45, 2]
            ]
                .map(([x, y, s], i) => grass(x, y, s, i % 2 ? "sage" : "skin", i % 2 ? 7 : -21))
                .join("") +
            [
                [-201, 58, 1.1],
                [-158, 61, 1.45],
                [-121, 55, 0.8],
                [-142, 68, 0.65],
                [-125, 73, 0.34],
                [-110, 23, 0.31],
                [-76, 10, 0.61],
                [185, 42, -1.7],
                [147, 53, -1.42],
                [116, 43, -0.65],
                [129, 59, -0.34],
                [102, 52, -0.22]
            ]
                .map(([x, y, s]) => pebbles(x, y, s, "cold", "#8e4942", "#d57446"))
                .join("") +
            grass(-204, 77, 2, "ink") +
            grass(-168, 77, 1.18, "ink") +
            grass(-159, 77, 0.86, "#833c34", 25) +
            grass(165, 60, 1.52, "ink") +
            grass(189, 68, 1.22, "skin") +
            grass(144, 70, 0.79, "#924b34", -12)
        );
    }

    // The full crown is seen against the star field in the reading view.
    function mesquiteCrown() {
        const bough =
            filled(
                "ink",
                `M-586-379Q-609-441-608-462L-627-506L-652-505L-681-527L-628-516L-633-557L-615-516L-563-499L-590-547L-589-593L-577-551L-550-519L-543-572L-566-614L-532-593L-519-531L-475-576L-469-618L-456-586L-418-603L-466-558L-487-509L-389-529L-349-555L-379-518L-335-508L-398-509Q-533-493-525-420L-538-386Z`
            ) +
            filled(
                "cold",
                "M-568-492L-539-477L-528-458L-541-511L-528-497L-526-520L-519-513L-495-533L-508-503L-486-505L-516-481L-525-436L-534-462Z"
            );
        let fans = "";
        const tufts = [
            [-695, -537, 1.8],
            [-605, -571, 1.34],
            [-555, -609, 1.73],
            [-465, -613, 1.53],
            [-347, -556, 1.66],
            [-767, -244, 1.72],
            [-317, -283, 1.62],
            [-212, -268, 0.97]
        ];
        for (const [x, y, s] of tufts) {
            fans += placed(
                x,
                y,
                filled(
                    "skin",
                    "M-77-5Q-69-23-40-23Q-32-47-17-41L-12-47Q7-56 26-38L24-32Q59-38 62-16L60-11Q83-8 71 8Q55 21 41 18L45 23Q17 35 6 24Q-24 44-50 24Q-81 29-78 12L-83 9Z"
                ) +
                    filled(
                        "spine",
                        "M-72-9L-61-5Q-53-17-44-13Q-40-24-19-24L-12-32L0-29L-1-24Q24-32 33-14Q51-16 60 6L68 5Q64 18 42 17L45 22Q14 32 5 23Q-28 43-52 23Q-78 26-77 9L-81 11Z"
                    ) +
                    filled(
                        "ink",
                        "M-62-4L-53 4Q-24-14-13-5L-9-11Q20-13 22-4Q50-3 49 15L33 13L38 19Q20 24 11 19Q-2 37-30 27L-29 31Q-55 27-48 18Q-69 14-62-4Z"
                    ) +
                    [
                        [-67, 14, 24, 0.76],
                        [-61, 15, -18, 0.84],
                        [-47, 20, 6, 0.63],
                        [-28, 23, 29, 0.48],
                        [4, 20, -16, 0.53],
                        [25, 16, 5, 0.71],
                        [49, 11, -31, 0.8],
                        [50, 15, 12, 0.63]
                    ]
                        .map(([u, v, a, k], i) => spray(u, v, a, k, i % 3 ? "spine" : "skin"))
                        .join(""),
                s,
                s * 0.81,
                between(-20, 17)
            );
        }
        return bough + fans;
    }

    // A clump of organ-pipe cacti on the high bank. The bent older stems
    // reach out around the straighter columns, each struck by a sliver of sky.
    function pipes() {
        const tube = (x: number, y: number, w: number, h: number, lean: number, c: string) =>
            placed(
                x,
                y,
                filled(c, "M-17 1Q-34-72-19-180C-14-219 20-219 21-180Q16-90 24-19L16 17Z") +
                    filled(
                        "spine",
                        "M4 1Q-9-75-3-186Q-2-202 6-202Q0-197 2-172L5-143L7-187Q11-154 9-119Q6-67 16-21Q0-70 2-125L-2-109L7-23Z"
                    ) +
                    filled(
                        "sage",
                        "M-18-8Q-28-76-20-171Q-16-142-20-84ZM-20-168Q-17-214 8-203Q-9-201-10-163L-12-169L-15-139L-16-172L-13-191Z"
                    ) +
                    filled("prick", "M-20-171Q-17-201-1-204Q-12-199-14-186ZM-19-39L-21-66L-22-99L-19-88Z") +
                    needles(-9, -185, 144, -2, "spine"),
                w,
                h,
                lean
            );
        return (
            tube(599, 34, 0.76, 1.31, -13, "skin") +
            tube(588, 18, 1.19, 1.57, -1, "skin") +
            tube(597, 25, 1.29, 1.31, 18, "skin") +
            tube(606, 32, 0.92, 1.87, 8, "ink") +
            tube(583, 39, 0.8, 1.12, -6, "skin") +
            tube(557, 51, 1.18, 0.79, -20, "ink") +
            filled(
                "cold",
                "M544-95L563-27L562-42L577 43L553 39L548-11L552 0L538-72ZM583-171L581-105L589-67L587-19L577-73L583-117Z"
            )
        );
    }

    function margins() {
        return (
            filled(
                "ink",
                `M-1200-746H-912L-839-443L-826-188L-741-234L-749-191L-806-139L-758-157L-811-101L-790-26L-712 44L-625 37L-652 58L-595 75L-498 171L-351 206L-434 213L-369 269H-1200Z M661-742H1200V266H404L460 192L510 149L453 161L561 86L539 81L597 44L638-36L626-98L601-127L555-163L623-137L639-161L606-359L647-342Z`
            ) +
            filled(
                "spine",
                "M-873-391L-855-149L-796 12L-814 6L-753 71L-788 52L-785 72L-865 16L-845 17L-876-104ZM649-145L672-277L657-134L679-26L661-61L688 0L647 55L752 28L744 54L687 65L608 108L604 94L637 34L617 50L657-38ZM799-326L771-407L762-214L716-71L750-93L712-23L764-65L799-226L786-181Z"
            ) +
            grass(-775, 96, 4.1, "spine", 23) +
            grass(-750, 111, 3, "ink", -18) +
            grass(721, 97, 5, "ink") +
            grass(684, 116, 3.8, "spine", 19)
        );
    }

    function uplands() {
        const mesquite =
            filled(
                "ink",
                `M-891 156L-868 65L-731 67L-697 27L-626 26L-573-52L-587-107L-651-127L-691-190L-724-198L-750-229L-740-244L-689-218L-600-166L-578-173L-549-241L-608-462L-533-494L-501-252L-460-163L-423-181L-416-223L-392-244L-404-187L-372-202L-322-210L-287-266L-295-218L-268-229L-226-284L-242-241L-202-228L-234-225L-246-209L-304-190Q-456-150-490-45Q-517 23-418 58L-363 55L-445 79L-304 101L-245 157Z`
            ) +
            filled(
                "spine",
                "M-612 37L-579 8L-545-35L-554-114L-533-96L-534-205L-507-147L-511-178L-482-117L-434-157L-492-78L-530-17L-520 1L-547 34L-607 60L-644 58ZM-473 68Q-516 17-505-25L-512 20L-540 54L-530 49Z"
            ) +
            filled(
                "cold",
                "M-486-146L-524-231L-484-163L-478-149L-463-160L-490-116L-497-145L-503-134L-509-169ZM-522-17Q-513-78-453-134L-429-151Q-478-95-492-35L-493-52L-515-12L-503-21L-486 23L-512-5L-545 35Z"
            ) +
            filled(
                "sage",
                "M-422-146L-393-162L-416-154L-374-182L-304-190L-382-164L-404-147L-394-149L-454-105ZM-518-78L-508-141L-507-109ZM-491-40L-501-31L-491-66L-480-70L-469-88Z"
            ) +
            filled("rock", "M-490-45Q-500 31-418 58L-455 54L-485 33L-506-13L-491 4ZM-501 10L-474 48L-508 29Z") +
            [
                [-289, -176, -32, 0.75],
                [-315, -182, -5, 1.3],
                [-371, -146, 16, 1.15],
                [-394, -147, -13, 1.5],
                [-453, -116, -31, 1.52],
                [-602, -153, -25, 2.1],
                [-616, -158, 31, 1.8],
                [-612, -115, 12, 1.4],
                [-642, -146, -31, 2.2]
            ]
                .map(([x, y, a, s], i) => spray(x, y, a, s, i % 2 ? "skin" : "spine"))
                .join("");
        const save = seed;
        const crown = mesquiteCrown();
        const cacti = pipes();
        const edge = margins();
        seed = save;
        return group(
            saguaro(-726, 45, 338, 29, "skin", -5, 3) +
                saguaro(401, 39, 239, 24, "skin", 4, 3) +
                saguaro(470, 42, 297, 36, "spine", -4, 2) +
                mesquite +
                crown +
                cacti +
                filled(
                    "ink",
                    "M-1030 91L-738 64L-575 53L-487 22L-356 50L-304 86L-213 87L-270 104L-376 117L-492 175L-1030 221ZM1030 78L771 16L597 44L468-20L347 26L298 40L323 54L227 64L355 102L388 126L477 135L584 187L931 215Z"
                ) +
                filled(
                    "cold",
                    "M-705 83L-608 58L-571 60L-608 79L-531 84L-330 66L-387 84L-301 84L-527 134L-575 134L-536 121L-635 128ZM354 86L429 52L526 59L544 47L715 97L702 141L487 128L421 98Z"
                ) +
                each(18, i => {
                    const side = i % 2 ? 1 : -1;
                    return grass(
                        short(side * between(276, 712)),
                        between(19, 95),
                        between(1.24, 2.85),
                        i % 3 ? "spine" : "skin",
                        between(-23, 23)
                    );
                }) +
                each(14, i => {
                    const side = i % 2 ? 1 : -1;
                    return pebbles(
                        short(side * between(290, 657)),
                        between(76, 132),
                        -side * between(0.84, 3.8),
                        "spine",
                        "cold",
                        chance() > 0.77 ? "rock" : "sage"
                    );
                }) +
                grass(-407, 114, 3, "ink") +
                grass(-311, 82, 2, "ink") +
                grass(358, 90, 2.7, "skin") +
                grass(373, 92, 1.6, "ink") +
                grass(442, 123, 3.1, "spine") +
                edge +
                filled("ink", "M213 39L235 24L252 27L261 15L264 24L288 26L300 40Z") +
                grass(269, 41, 1.52, "ink", -18) +
                grass(242, 38, 0.85, "skin", 7) +
                grass(258, 46, 0.71, "spine", -24) +
                pebbles(246, 46, -1.47, "spine", "cold", "#914637") +
                pebbles(219, 50, -0.71, "spine", "skin", "rock"),
            "uplands"
        );
    }

    // Tiny groups of spines following each pleat of the skin.
    function needles(x: number, y: number, len: number, dx: number, c: string, dir = 1) {
        let d = "";
        for (let i = 0; i < len; i += between(8, 19)) {
            const q = short(x + (dx * i) / len + between(-1.3, 1.3));
            d += `M${q} ${short(y + i)}l${short(-dir * 0.6)} 1.6l${short(-dir * 2)} 1.5l${short(dir * 2.7)} -.4l.5 2l.6 -2.7l${short(dir * between(2, 5))} ${between(-3, 1)}l${short(-dir * 4)} .4Z`;
        }
        return filled(c, d);
    }

    function right() {
        return (
            filled(
                "spine",
                `M160-88C140-92 128-106 127-129L122-180Q122-191 132-192C142-193 145-187 145-178L149-146L170-135ZM184-73Q239-69 228-120Q228-130 240-130Q251-130 251-117C267-55 217-39 176-38Z`
            ) +
            filled(
                "sage",
                "M129-108L122-180Q124-196 136-190Q124-187 127-179L132-136L137-112ZM230-118Q225-131 240-130Q233-127 235-113Q239-98 229-87Z"
            ) +
            filled(
                "skin",
                `M148 41C151 0 138-66 141-124Q144-151 141-187C139-220 149-233 171-235C188-236 201-223 201-202L199-133C198-104 204-90 200-37L195 33L204 52Q166 56 148 41Z`
            ) +
            filled(
                "spine",
                `M169 44C169-57 157-115 164-162Q170-204 162-220C172-208 170-199 170-176L175-203C180-176 166-151 171-86Q171-11 177 5L178-51L179-87L185-64Q180-88 185-112C192-146 183-177 191-201Q191-190 193-184L197-209L201-205L199-137C199-104 204-90 200-37L195 33L201 46Z`
            ) +
            filled(
                "sage",
                `M152-156Q148-170 145-181L141-187C139-220 149-233 171-235Q187-235 193-224C171-234 163-216 160-195Q156-172 152-156ZM150 35Q150-7 144-74C141-100 139-119 143-146L146-130L151-160Q145-91 152-71L157-82Q155-63 156-37L161 45Z`
            ) +
            filled(
                "prick",
                "M151-160L145-174Q140-198 144-212L151-226Q154-230 167-233C143-224 146-191 149-183Q148-213 155-216L153-202L160-221Q152-198 151-160ZM146-131L144-97L141-109L143-146L148-164Z"
            ) +
            filled("skyedge", "M141-103Q139-117 143-146L144-145Z") +
            needles(155, -209, 78, -3, "sage", -1) +
            needles(186, -216, 188, -3, "skin", -1) +
            needles(142, -211, 80, 2, "prick", -1) +
            filled(
                "skin",
                `M163-38C117-34 91-50 90-88L85-143C85-154 89-161 98-162Q116-164 116-144L118-101Q117-71 153-73Z`
            ) +
            filled(
                "sage",
                `M152-44Q99-47 96-85L91-122L91-141L88-129L85-143C85-154 89-161 98-162Q111-164 114-153Q103-158 101-142L104-93Q105-53 152-44ZM107-151Q112-129 111-100L108-116Z`
            ) +
            filled("prick", `M90-89L85-143C85-154 89-161 98-162L104-161Q91-155 94-132L95-112L101-81L96-82L100-66Z`) +
            filled("skyedge", "M87-113L90-110L94-84ZM94-76Q96-68 100-65L98-64Z") +
            needles(87, -148, 65, 5, "prick", -1) +
            needles(100, -154, 67, 6, "sage", -1) +
            needles(108, -135, 46, 3, "spine") +
            group(
                filled(
                    "#8d453d",
                    "M148 41C151 0 142-44 143-67L152-59L157-28L154-18L158-19L159 32L171 45Z M155-39Q102-31 93-71L104-56L131-49Z"
                ) + filled("#ea7c3d", "M148 41Q149 1 144-33L147-26L146-39Q155-19 151 14L155 34ZM119-43L111-48L136-40Z"),
                "warm"
            )
        );
    }

    function left() {
        return (
            filled(
                "spine",
                `M-204-43Q-265-66-255-169Q-255-183-243-183Q-224-185-226-157C-235-101-219-83-176-86L-118-93Q-104-95-104-116L-103-122Q-99-131-90-127Q-83-125-85-111Q-88-72-120-71L-170-64Z`
            ) +
            filled(
                "skin",
                `M-205 64Q-197 33-198-58C-201-119-213-187-205-256Q-204-279-185-282C-144-289-147-246-148-228Q-155-145-150-119Q-110-117-114-147L-116-168C-119-194-87-195-88-172L-89-143Q-87-91-147-87L-140 24L-132 63Z`
            ) +
            filled(
                "spine",
                "M-206 61Q-197 33-198-58C-201-119-213-187-205-256L-192-268Q-178-243-188-184L-179-218Q-178-164-185-140L-182-54Q-180-86-173-121L-170-149L-167-58L-175 48L-164 54Z"
            ) +
            filled(
                "sage",
                `M-167 29C-154-84-174-137-166-207L-165-182Q-160-213-158-241L-154-208L-148-228Q-155-145-150-119Q-110-117-114-147L-116-168C-119-194-87-195-88-172L-89-143Q-87-91-147-87L-140 24L-132 63L-153 45L-162-71Z`
            ) +
            filled(
                "skin",
                `M-161-101C-135-112-101-106-105-154Q-109-183-103-182L-99-143Q-102-106-136-101L-123-104ZM-157-203L-159-128L-153-124L-158-138ZM-156-41L-156-83L-152-87L-155-75Z`
            ) +
            filled(
                "prick",
                "M-151-179L-148-228L-151-262L-159-274L-155-275L-148-260L-147-226ZM-148-88Q-95-101-97-147L-95-170Q-99-188-109-182Q-95-194-89-176L-89-143Q-87-91-147-87ZM-150-60L-146-86L-141 11Z"
            ) +
            filled(
                "skyedge",
                "M-150-119Q-139-121-126-124L-137-120ZM-101-187Q-88-186-88-172L-89-143Q-88-102-127-93Q-95-106-92-133L-95-124L-91-150L-92-174ZM-151-138L-151-172L-147-209Z"
            ) +
            needles(-151, -172, 66, 2, "prick") +
            needles(-169, -220, 190, 1, "spine") +
            needles(-90, -172, 54, -2, "prick") +
            needles(-106, -169, 50, 3, "spine") +
            group(
                filled(
                    "#8d453d",
                    "M-162 53L-157 11L-152-53L-149-31L-147-88L-140 24L-132 63ZM-177 49L-169-86L-171 54Z"
                ) + filled("#ea7c3d", "M-145-48L-140 24L-132 63L-145 43L-148-23L-144 2Z"),
                "warm"
            )
        );
    }

    function giants() {
        return (
            group(
                addPlate(
                    -270,
                    -300,
                    204,
                    372,
                    left() + placed(-102, -183, fruit(3, 0, 0.37, 18) + fruit(-5, 3, 0.36, -24)),
                    680
                ) +
                    filled(
                        "#fca34d",
                        "M-143-21L-141 16L-137 31L-139 39L-145 16Z M-146-50L-145-25L-147-33Z M-148-84Q-115-87-103-102L-113-92L-139-86Z",
                        "lick"
                    ),
                "left"
            ) +
            group(
                addPlate(70, -249, 205, 315, right(), 680) +
                    filled(
                        "skyedge",
                        "M142-168L141-187C140-206 141-218 153-229Q141-209 145-193L144-176L146-175Z",
                        "tip"
                    ) +
                    filled("skyedge", "M87-113L85-143Q84-160 98-162L93-157Q87-156 88-141L90-110Z", "rim") +
                    filled(
                        "#fba248",
                        "M145-19Q150 3 147 40L153 44L150 12L152 20L149-17L148-11L144-38ZM137-38L119-41L108-48L111-44L118-40Z",
                        "lick"
                    ) +
                    placed(166, -105, group(owl(), "nest")),
                "right"
            )
        );
    }

    // A broken wash of stones with bits of mica in the sand.
    function patch(x: number, y: number, span: number, c: string, wt = 1) {
        let d = `M${x} ${y}l${short(-span * 0.52)} ${-wt}l${short(span * 1.04)} ${short(wt * 0.25)}l${short(-span * 0.19)} ${short(wt * 0.87)}Z`;
        for (let i = 0; i < 6; i++) {
            d += fleckPath(
                x + between(-span * 0.67, span * 0.7),
                y + between(-5, 5),
                between(0.7, 3.8) * wt,
                between(0.52, 1.58) * wt
            );
        }
        return filled(c, d);
    }

    function wash() {
        return (
            filled(
                "sand",
                "M-121 251L-61 212L-63 203Q64 203 112 171L82 173L114 160L247 148L243 155L218 159L268 164L255 166L502 205L586 339L342 333L301 355L194 344L54 362L76 337L-64 329Z"
            ) +
            filled(
                "land",
                "M-265 231L19 224L-47 218L-57 209L60 201L33 197L57 193L51 190L96 189L72 180L32 182L36 175L-260 182ZM309 174L287 183L313 181L345 190L339 193L541 179L374 166ZM34 312L65 326L112 321L96 330L188 352L255 337L214 336L289 326L232 313L346 316L376 367L109 397L-29 382ZM91 182L135 175L154 178L100 180ZM224 148L283 160L231 156L231 154L199 153Z"
            ) +
            patch(111, 157, 31, "rock") +
            patch(239, 170, 24, "land", 1.22) +
            patch(266, 139, 14, "cold") +
            patch(85, 191, 37, "rock") +
            patch(61, 146, 11, "land") +
            patch(153, 366, 25, "rock", 1.24) +
            patch(311, 203, 19, "rock") +
            each(35, () => {
                const x = between(243, 760);
                const m = chance() < 0.5 ? 1 : -1;
                return patch(
                    short(180 + m * x),
                    between(169, 369),
                    between(6, 87),
                    chance() < 0.5 ? "cold" : "rock",
                    between(0.7, 1.8)
                );
            })
        );
    }

    let sandPen!: CanvasRenderingContext2D;

    let lightRings: Stroke[][] = [];

    let fireHeat = 1;

    let fireFlicker = 1;

    function lightPools() {
        const d0 =
            "M-10 227Q-3 217 50 204L44 202Q73 201 107 181L89 182L124 178L119 174Q150 160 219 166L214 168L243 167L266 175L251 175Q304 189 319 207L348 211L338 217L363 225L351 226Q367 252 321 262L337 263L292 274Q309 281 283 290L305 290L259 308L270 310L218 316L204 312Q165 326 100 311L113 305L79 297L94 296Q56 276 14 279L34 274L-13 257L9 249L-3 244L14 242Z";
        const d1 =
            "M21 229L63 217L54 215L115 195L93 193L167 178L163 182Q209 178 249 187L237 189L272 195Q280 207 307 214L297 213L336 228L328 238L307 244L310 251L270 268L285 269L226 277L246 281L206 292L169 289L163 296L97 278L108 275Q73 262 45 259L51 253L33 250L44 244Z";
        const d2 =
            "M72 235Q68 213 144 205L124 203L171 198L185 202L197 199L224 198L217 203Q268 212 277 224L266 223L287 232L251 241L264 247L210 264L188 262L184 267L131 265L145 259L84 252L99 248L73 244L85 240Z";
        const d3 =
            "M115 231Q135 216 163 212L149 211L192 212L206 218L240 221L231 225L254 232L219 241L235 244L193 251L190 254L145 255L151 249L122 246L125 241L106 236L130 235ZM239 236L271 234L251 237ZM87 231L98 225L117 224L95 228Z";
        lightRings = [d0, d1, d2, d3].map(d =>
            (d.match(/[MLQZ][^MLQZ]*/g) ?? []).map((s): Stroke => [s[0], ...s.slice(1).split(" ").map(Number)])
        );
        return (
            `<div class="as-warm"><div class="as-firelight"></div>` +
            panel(
                patch(127, 221, 17, "#ee9349") +
                    patch(174, 209, 8, "#ffb74d") +
                    patch(239, 251, 13, "#ed9846") +
                    patch(223, 247, 9, "#ffb551") +
                    patch(182, 259, 20, "#bc5d33") +
                    patch(94, 239, 14, "#ad502b") +
                    patch(73, 265, 14, "#743233") +
                    patch(278, 199, 21, "#c1562c") +
                    patch(132, 187, 17, "#c6592c") +
                    patch(99, 212, 15, "#b55d34") +
                    patch(257, 226, 11, "#eb9249") +
                    patch(115, 291, 22, "#854232") +
                    patch(225, 271, 17, "#bd6139") +
                    filled(
                        "#e88c3e",
                        "M237 254L249 252L255 254ZM92 217L122 211L99 218ZM153 249L135 246L149 247ZM207 206L229 207L245 211L220 209Z"
                    ) +
                    filled(
                        "#73322b",
                        "M205 264L209 262L213 264L224 263L232 266L211 265ZM51 230L85 225L64 230ZM138 202L135 203L123 201L96 202Z"
                    )
            ) +
            `</div>`
        );
    }

    // The light shivers across the wash. Each contour responds at a different
    // speed and flexes around the stones instead of just growing in place.
    function drawLightPools(dt: number, t: number) {
        const c = sandPen;
        fireHeat += ((+camp.style.getPropertyValue("--fire") || 1) - fireHeat) * (dt ? Math.min(1, dt * 7) : 1);
        fireFlicker +=
            (+(world.style.getPropertyValue("--flick") || 1) - fireFlicker) * (dt ? Math.min(1, dt * 12) : 1);
        c.setTransform(2, 0, 0, 2, 80, -256);
        c.clearRect(-40, 128, 440, 224);
        for (let i = 0; i < 4; i++) {
            const v = 1 + 0.079 * (fireHeat - 1) + (0.017 + i * 0.009) * (fireFlicker - 1);
            const k = 7 * t + i * 0.72;
            const sx = v + 0.008 * sin(k);
            const sy = v + 0.023 * (fireFlicker - 1) + 0.022 * cos(k + 0.6);
            c.save();
            c.translate(180, 236);
            c.scale(sx, sy);
            c.translate(-180, -236);
            c.beginPath();
            for (const [op, x, y, u, w] of lightRings[i]) {
                if (op === "Z") {
                    c.closePath();
                    continue;
                }
                const a = x + 1.9 * sin(k + 0.041 * y + 0.025 * x);
                const b = y + 1.32 * cos(k * 1.3 - 0.045 * x);
                if (op === "M") {
                    c.moveTo(a, b);
                } else if (op === "L") {
                    c.lineTo(a, b);
                } else {
                    c.quadraticCurveTo(
                        a,
                        b,
                        u + 1.9 * sin(k + 0.041 * w + 0.025 * u),
                        w + 1.32 * cos(k * 1.3 - 0.045 * u)
                    );
                }
            }
            c.fillStyle = ["#6b3937", "#9e4b31", "#d27438", "#ed8d3f"][i];
            c.fill();
            c.restore();
        }
    }

    function fireStones() {
        const near = [
            [121, 236, 0.31],
            [135, 247, 0.47],
            [149, 252, 0.25],
            [171, 255, 0.32],
            [215, 250, -0.43],
            [229, 242, -0.35],
            [230, 235, -0.18],
            [244, 249, -0.15],
            [115, 244, 0.18]
        ];
        return (
            filled(
                "#632b2b",
                "M127 239L100 243L121 243L125 241ZM138 245L102 253L130 251L137 248ZM148 251L123 260L146 256L154 251ZM173 254L168 261L179 261L180 254ZM213 246L235 256L216 254L206 251ZM223 243L262 246L229 241Z"
            ) +
            near.map(([x, y, s]) => pebbles(x, y, s, "#4e2830", "#ad4723", "#ffad45", "#743429")).join("") +
            [
                [104, 186, 0.32],
                [115, 185, 0.13],
                [71, 175, 0.42],
                [96, 160, 0.12],
                [95, 162, 0.15],
                [264, 161, -0.24],
                [254, 164, -0.28],
                [224, 324, -0.53],
                [241, 319, -0.23],
                [103, 304, 0.37],
                [124, 311, 0.22],
                [275, 284, -0.44],
                [297, 292, -0.19]
            ]
                .map(([x, y, s]) => pebbles(x, y, s, "#252137", "#894239", "#d66a36", "#211d2e"))
                .join("")
        );
    }

    // Reserve just the knife edges that face into the light, so that one
    // transparent cel can carry the flicker through all the plants at once.
    let glints = "";

    // A prickly pear pad with warm light catching the turned edge and the glochids.
    function pricklyPear(x: number, y: number, s: number, a: number, col = "sage", rim = "prick", lit = true) {
        let d = "";
        let dots = "";
        let shine = "";
        for (let i = 0; i < 16; i++) {
            const xx = between(-13, 15);
            const yy = between(-45, -8);
            if (Math.hypot(xx, (yy + 28) * 0.65) > 17) continue;
            dots += fleckPath(xx, yy, between(1, 2.1), between(1, 2));
            d += `M${xx} ${yy}l1 -3l.4 2l${between(1, 4)} ${between(-3, 1)}Z`;
        }
        for (let i = -1.85; i < 1.38; i += between(0.24, 0.57)) {
            const px = short(17.2 * Math.cos(i));
            const py = short(-30 + 25 * Math.sin(i));
            shine += `M${px} ${py}l${between(1, 6)} ${between(-5, 1)}l-3 3l2 1Z`;
        }
        const edge = "M-10-49C-7-55-1-56 4-55C22-53 22-25 11-11L5-3Q21-33 10-45L13-40Q7-56-10-49Z";
        const sy = Math.abs(s) * between(0.87, 1.15);
        if (lit && x > 0 && x < 360) {
            glints += placed(
                x,
                y,
                filled("#ffb545", shine + edge) +
                    filled("#fff69e", "M-1-55Q12-55 16-43L12-48L13-46L7-52ZM15-17L17-30L18-26Z"),
                s,
                sy,
                a
            );
        }
        return placed(
            x,
            y,
            filled(col, "M-7 0C-17-10-26-44-8-53C8-62 23-45 18-25C16-12 9-5 4-2L3 3Z") +
                filled(rim, "M-17-31C-20-54 1-63 13-48C21-39 19-25 11-15L13-31L9-25C11-44-4-48-17-31Z") +
                filled("spine", dots) +
                filled(rim, d) +
                filled(lit ? "#b65b32" : rim, edge + shine) +
                (lit
                    ? group(filled("#ff9d38", "M2-55Q18-55 19-32L16-36Q16-51 2-55ZM15-17L17-30L18-26Z" + shine), "warm")
                    : ""),
            s,
            sy,
            a
        );
    }

    // The rosette is built leaf by leaf: long folded blades at back, short recurved ones in front.
    function agave(x: number, y: number, s: number, a: number, lit = true) {
        let leaves = "";
        let litTips = "";
        for (let i = 0; i < 13; i++) {
            const k = i % 2 ? -1 : 1;
            const ang = i < 7 ? [0, -19, 23, -36, 52, -61, 78][i] : short(k * between(8, 101));
            const h = between(0.77, 1.17) * (i < 7 ? 1 : 0.54);
            const f = i % 3;
            const u = short(between(-11, 14));
            const v = short(u * 0.33);
            const l = short(v - 9);
            const b = short(v + 9);
            const full = `M-7 2C-11-25 ${l}-38 ${u}-61Q${v + 2}-48 ${b}-24Q11-11 5 1Z`;
            const fold = `M2 0Q${short(v * 0.64)}-27 ${u}-61Q${v + 2}-48 ${b}-24Q11-11 5 1Z`;
            const edge = `M${u}-61Q${v + 2}-48 ${b}-24L${b - 3}-29L${b}-17Q${short(v * 0.82)}-49 ${u}-61Z`;
            const width = short(between(0.7, 1.2) * h);
            if (lit && [0, 2, 4, 10].includes(i)) {
                litTips += placed(
                    0,
                    0,
                    filled("#ffc457", edge) +
                        filled("#ff8338", `M${u}-61L${short(v + 3)}-42L${b}-24L${short(v + 1)}-34Z`),
                    width,
                    short(h),
                    ang
                );
            }
            leaves += placed(
                0,
                0,
                filled(f ? "skin" : "spine", full) +
                    filled(f === 1 ? "fan" : "sage", fold) +
                    filled("point", edge) +
                    (lit && (i < 6 || i === 10)
                        ? group(
                              filled(i % 3 ? "#e26f32" : "#ae4635", edge) +
                                  filled(
                                      "#fcb655",
                                      `M${u}-61Q${v + 2}-48 ${b}-24L${short(b - 3)}-32Q${v + 2}-44 ${u}-61Z`
                                  ),
                              "warm"
                          )
                        : ""),
                width,
                short(h),
                ang
            );
        }
        if (lit && x > 0 && x < 360) {
            glints += placed(x, y, litTips, s, Math.abs(s), a);
        }
        return placed(x, y, leaves, s, Math.abs(s), a);
    }

    // Night-blooming cereus. The sepals unroll first; ivory petals press
    // out between them. The flower cel only needs paint while they're moving.
    let flowers: Flower[] = [];

    let flowerPen!: CanvasRenderingContext2D;

    let flowersMove = false;

    function flower(x: number, y: number, s: number, a: number, big = false) {
        const dust = new Path2D(
            each(13, () => fleckPath(between(-11, 10), between(-13, -3), between(0.93, 1.64), 1.46))
        );
        const petals: Petal[] = [];
        for (const [m, c1, c2, sweep, offset, w, h] of PETAL_ROWS) {
            for (let i = 0; i < m; i++) {
                const a = (short(-sweep + ((2 * sweep) / (m - 1)) * i + offset) * PI) / 180;
                const len = between(0.78, 1.1);
                petals.push({
                    a,
                    w: between(0.73, 1.19),
                    len,
                    w0: w,
                    h,
                    c1,
                    c2,
                    lag: (9 - m) * 0.096 + 0.064 * sin(i * 3.86)
                });
            }
        }
        const bud =
            filled("#982d4a", "M-4 9C-7 2-17-8-10-18L-9-27L-4-21L-2-32L2-26L6-31L6-20L13-22Q7-13 9-9Q12-2 0 10Z") +
            filled(
                "bloom",
                "M-4 4L-13-13L-9-12L-9-26L-4-16L-2-30L1-17L6-29L6-14L11-20Q8-13 6-3L0 6L2-5L-1-13L-1-3L-6-9Z"
            ) +
            filled("#ffc166", "M-6-15L-9-27L-5-20L-2-31L1-20L5-29L2-17L0-13L-3-20L-3-12Z");
        return {
            x,
            y,
            s,
            a: (a * PI) / 180,
            dust,
            petals,
            open: 0,
            was: 0,
            levels: big ? [0, 0.36, 1, 0, 1] : [0, 0, 0.235, 0, 1],
            base: placed(
                x,
                y,
                filled("prick", "M-4 24L-7 8L-19-3L-9-2L-16-12L-2-3L12-12L8-4L22-11L8 4L4 25Z") + group(bud, "bud"),
                s,
                Math.abs(s),
                a
            )
        };
    }

    function drawFlowers(t: number, force: boolean) {
        let dirty = force;
        flowers.forEach((f, i) => {
            const goal = f.levels[target];
            const amount = easeInOut((t - 0.45 - i * 0.29) / (4.7 + 0.12 * i));
            const next = f.was + (goal - f.was) * amount;
            if (next !== f.open) {
                dirty = true;
            }
            f.open = next;
        });
        if (!dirty) return;
        const c = flowerPen;
        c.setTransform(2, 0, 0, 2, 40, -600);
        c.clearRect(-20, 300, 400, 190);
        for (const f of flowers) {
            c.save();
            c.translate(f.x, f.y);
            c.rotate(f.a);
            c.scale(f.s, Math.abs(f.s));
            if (f.open > 0) {
                for (const petal of f.petals) {
                    const q = clamp((f.open - petal.lag) / (1 - petal.lag));
                    const k = easeInOut(q * 1.26);
                    const width = 0.14 + 0.86 * easeInOut(q * 1.61);
                    if (!q) continue;
                    c.save();
                    c.scale(petal.w0, petal.h);
                    c.rotate(petal.a * (0.035 + k * 0.965 + 0.076 * sin(k * PI)));
                    c.scale(petal.w * width, petal.len * Math.min(1, 0.38 + 1.5 * q) * easeInOut(q * 10));
                    fillPath(c, petal.c1, "M-2 0C-8-6-9-17-7-23Q-6-31-9-36Q7-31 6-16Q6-5 2 0Z");
                    fillPath(c, petal.c2, "M2-2Q-4-8-3-21L-8-35Q4-27 4-16Q4-7 2-2Z");
                    c.restore();
                }
                const k = easeInOut(f.open * 1.5);
                c.save();
                c.scale(k, k);
                fillPath(
                    c,
                    "#ffa537",
                    "M-12-9L-6-8L-5-13L-3-9L0-17L2-8L6-14L6-9L12-12L8-4L17-7L8 1L0 3L-9 0L-15-7L-10-5Z"
                );
                fillPath(c, "#db5433", "M-8-5L-4-3L-3-8L0-3L4-8L4-3L9-5L3 2L-3 1Z");
                c.fillStyle = "#fff7bf";
                c.fill(f.dust);
                c.restore();
            }
            fillPath(c, "#204449", "M-3 15L-9 5L-22 0L-11 0L-17-8L-6-1L-4-6L-1 0L5-3L6 0L17-5L9 2L13 3L4 9L4 15Z");
            fillPath(c, "#ed8234", "M-4 4L-9-2L-4 0L-3-4L0 0L3-2L3 1L10-2L5 2L5 8L1 4Z");
            c.restore();
        }
    }

    function garden() {
        glints = "";
        const brush =
            filled(
                "spine",
                "M-870 303L-345 326L-364 311L-58 275L63 327L47 334L78 347L66 357L108 387L120 386L145 407L194 413L169 407L279 383L354 310L311 318L447 269L910 317V1200H-870Z"
            ) +
            filled(
                "ink",
                "M-820 355Q-432 392-152 361L-179 332L-51 351L-63 338L77 421L139 435L129 448L203 445L219 428L326 414L371 362L356 366L440 343L1060 338V1210H-820Z"
            ) +
            filled(
                "cold",
                "M-40 299L7 304L-19 315L17 311L95 338L76 337L91 346L75 358L19 373L-72 359ZM293 339L355 312L389 328L465 316L477 357L357 419L261 410L282 387L243 388L257 373L284 363L270 363Z"
            ) +
            outskirts() +
            pebbles(36, 332, 1.67, "cold", "rock", "#aa573c", "spine") +
            pebbles(289, 386, -1.7, "cold", "rock", "#9c503a", "spine") +
            pebbles(257, 379, -0.75, "cold", "rock", "#b75d3e", "spine") +
            pebbles(224, 405, -0.64, "cold", "sage", "rock", "spine") +
            pebbles(109, 381, 0.85, "cold", "sage", "rock", "spine") +
            patch(160, 395, 24, "rock") +
            patch(133, 376, 15, "rock") +
            patch(211, 383, 16, "cold") +
            patch(139, 428, 24, "cold") +
            grass(327, 347, 2, "ink", -18) +
            grass(302, 358, 1.26, "#873a35", -10) +
            grass(48, 357, 2.55, "spine", 26) +
            grass(61, 352, 1.15, "#af5039", 18) +
            pricklyPear(26, 378, 1.4, -30) +
            pricklyPear(7, 331, 1.05, 22, "fan", "point") +
            fruit(37, 291, 0.47, 29) +
            fruit(20, 283, 0.63, 0) +
            pricklyPear(11, 389, 1.19, 37, "skin", "fan") +
            pricklyPear(15, 393, 1.41, -18, "skin", "sage", false) +
            agave(335, 395, -1.34, -11) +
            agave(384, 387, -0.92, -43) +
            agave(296, 372, -0.59, -32) +
            pricklyPear(380, 466, -1.78, -31, "skin", "prick") +
            pricklyPear(337, 396, -1.03, -26, "sage", "fan") +
            pricklyPear(372, 443, -1.35, 20, "skin", "sage") +
            pricklyPear(348, 486, -1.42, -56) +
            pricklyPear(288, 462, -1.27, -18, "fan", "prick") +
            fruit(272, 413, -0.64, -32) +
            fruit(283, 401, -0.44, -5) +
            fruit(294, 415, -0.53, 21) +
            grass(48, 437, 2.3, "ink", 21) +
            grass(75, 450, 2.35, "skin", 19) +
            grass(126, 465, 2, "cold", -24) +
            grass(225, 457, 1.5, "skin", -18) +
            agave(22, 457, 1.58, 4) +
            agave(109, 467, 0.78, 11) +
            agave(207, 484, -0.88, 2, false);
        flowers = [
            flower(47, 356, 0.91, 24, true),
            flower(304, 361, -0.5, -36),
            flower(321, 433, 1.1, -13),
            flower(89, 421, 0.67, 33)
        ];
        const sheen = group(
            addPlate(
                -34,
                204,
                440,
                312,
                glints +
                    filled(
                        "#ffcf77",
                        "M113 235L120 233L125 234ZM126 245L132 243L137 243L142 245L135 244ZM208 247L212 245L221 246L216 246ZM222 241L227 239L232 240ZM98 185L102 183L108 184ZM224 318L227 319L231 319L217 322ZM280 283L270 282L278 280ZM104 302L111 299L101 300L97 302Z"
                    )
            ),
            "glint"
        );
        glints = "";
        // The camp can be smaller than half scale on a shallow laptop or on
        // the lantern screen. Finish both cut edges in deep shade, past the fold.
        const apron =
            filled(
                "ink",
                `M-4800 81L-865 89L-757 124L-769 114L-643 137L-678 118L-595 130L-532 158L-580 161L-481 204L-508 209L-408 242L-447 244L-381 272L-427 263L-368 348L-271 356L-285 372L-81 515H526L651 393L640 347L732 279L689 281L787 221L766 213L838 157L805 166L895 119L936 124L1011 76L4800 60V4400H-4800Z`
            ) +
            filled(
                "spine",
                "M-740 145L-651 156L-693 165L-532 205L-592 198L-480 242L-619 220L-593 218L-746 191ZM721 283L841 211L808 241L873 221L869 232L806 266L817 255Z"
            );
        return addPlate(-987, 35, 2360, 1180, brush + flowers.map(f => f.base).join(""), 950) + apron + sheen;
    }

    function outskirts() {
        return group(
            filled(
                "spine",
                "M-960 130L-376 177L-313 168L-192 191L-71 183L-4 204L-59 214L-48 217L-163 242L-104 245L-42 278L-23 303L29 339L-7 390L-200 496L-673 342ZM321 196L443 178L500 180L691 138L969 149L1220 181L1199 445L439 475L320 393L407 326L363 285L507 254L430 235L477 235L395 202Z"
            ) +
                filled(
                    "cold",
                    "M-625 249L-352 216L-276 235L-111 224L-231 253L-168 250L-148 257L-27 279L-61 283L15 311L-24 323L-308 301L-282 291L-459 294ZM409 265L495 248L457 264L561 255L690 217L744 270L677 336L546 354L422 313L389 290L454 283Z"
                ) +
                filled(
                    "ink",
                    "M-857 263L-472 205L-270 247L-234 276L-122 307L-55 301L-13 339L31 354L47 441L257 491L377 375L515 311L485 302L622 255L711 179L1170 209V1260H-850Z"
                ) +
                [
                    [-84, 213, 3.4],
                    [-33, 216, 0.85],
                    [-15, 204, 0.35],
                    [-217, 255, 1.13],
                    [-166, 233, 1.62],
                    [-80, 270, 1.77],
                    [-124, 318, 2.8],
                    [-43, 300, 1.45],
                    [-19, 320, 1.88],
                    [486, 212, -3.93],
                    [401, 203, -1.23],
                    [552, 276, -2],
                    [504, 291, -3.21],
                    [466, 298, -1.36],
                    [403, 314, -2.16],
                    [358, 319, -0.68]
                ]
                    .map(([x, y, s]) => pebbles(x, y, s, "spine", "cold", s > 1 ? "rock" : "sage"))
                    .join("") +
                [
                    [-91, 264, 3],
                    [-208, 205, 3.11],
                    [-166, 205, 2.41],
                    [-54, 218, 2],
                    [-21, 299, 1.8],
                    [-14, 352, 2.63],
                    [-137, 331, 5],
                    [386, 313, 2.2],
                    [447, 201, 2],
                    [379, 212, 1.6],
                    [512, 215, 3],
                    [438, 324, 2.71],
                    [509, 357, 2.5]
                ]
                    .map(([x, y, s], i) => grass(x, y, s, ["sage", "skin", "ink"][i % 3], between(-29, 20)))
                    .join("") +
                pricklyPear(-109, 206, 1.47, -33) +
                pricklyPear(-68, 222, 1.23, 19) +
                fruit(-53, 164, 0.57, 12) +
                pricklyPear(-81, 243, 1.28, 20, "skin", "sage") +
                agave(-115, 236, 1.35, 12) +
                agave(-74, 371, 2, 11) +
                agave(-206, 379, 2.64, -33, false) +
                agave(445, 251, -1.26, -9) +
                pricklyPear(449, 345, -1.64, -33) +
                pricklyPear(458, 310, -1.59, 12, "skin", "prick") +
                fruit(480, 232, -0.76, 1) +
                pricklyPear(521, 318, -1.39, -22) +
                agave(473, 419, -1.96, 12) +
                agave(563, 398, -2.7, 2, false) +
                grass(466, 442, 3.94, "ink") +
                grass(-123, 401, 4.23, "ink"),
            "outskirts"
        );
    }

    function floor() {
        seed = 1492;
        return (
            panel(addPlate(-870, 105, 2060, 300, wash(), 730)) +
            lightPools() +
            panel(addPlate(28, 94, 320, 262, fireStones()) + garden()) +
            `<div class="as-seeds" style="position:absolute;left:0;top:322px;width:360px;height:158px"></div>` +
            panel(
                grass(22, 522, 3.8, "ink") +
                    grass(256, 497, 1.4, "ink", -10) +
                    grass(308, 497, 1.8, "ink", -38) +
                    grass(351, 518, 4.1, "ink")
            )
        );
    }

    function branches() {
        const plumes = (x: number, y: number, k: number) =>
            placed(
                x,
                y,
                group(
                    filled("ink", "M-12-52Q23-21 19 23Q21-28-19-60Z") +
                        spray(8, -21, -17, 0.95, "skin") +
                        spray(13, -6, 16, 0.91, "spine") +
                        spray(18, 9, -12, 0.72, "sage") +
                        spray(17, 14, 9, 0.62, "skin"),
                    "frond"
                ),
                k,
                Math.abs(k)
            );
        return plumes(-209, -167, 1.34) + plumes(212, -158, -1.05);
    }

    let windPen!: CanvasRenderingContext2D;

    let airPen!: CanvasRenderingContext2D;

    let seedPen!: CanvasRenderingContext2D;

    let clock = 3;

    let changeStart = 0;

    const weights = [1, 0, 0, 0, 0];

    let weightsBefore = weights;

    let target = 0;

    const cutPaths = new Map<string, Path2D>();

    function fillPath(c: CanvasRenderingContext2D, col: string, d: string) {
        const cut = cutPaths.get(d) ?? new Path2D(d);
        cutPaths.set(d, cut);
        c.fillStyle = col;
        c.fill(cut);
    }

    function drawStar(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string) {
        if (s < 0.1) return;
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        fillPath(c, col, "M0-1.6Q.1-.1 1 0Q0 .2 0 1.6Q-.1 .1-1 0Q0-.1 0-1.6Z");
        c.restore();
    }

    function drawSkyWindow(t: number) {
        const c = airPen;
        const [day, dusk, night, hush, read] = weights;
        c.setTransform(2, 0, 0, 2, 288, 128);
        c.clearRect(-144, -64, 288, 128);
        if (day < 1) {
            c.globalAlpha = clamp(0.65 * dusk + night + 0.36 * hush + read);
            for (let i = 0; i < 13; i++) {
                drawStar(
                    c,
                    sin(i * 2.7) * 50,
                    -5 + sin(i * 1.78) * 16,
                    0.45 + 1.79 * Math.max(0, sin(t * (1.6 + 0.18 * i) + i * 2.5)) ** 7,
                    "#fff6bb"
                );
            }
        }
        if (hush > 0.43) {
            drawCorona(c, t, hush);
        }
        if (day + hush + read > 0) {
            for (let i = 0; i < 4; i++) {
                const phase = t * (0.16 + 0.03 * i) + i * 1.61;
                const x = sin(phase) * 57;
                const y = i * 7 - 7 + cos(phase) * 4;
                const w = 16 + 9 * sin(2 * phase);
                c.globalAlpha = (0.57 * day + 0.68 * hush + 0.48 * read) * (0.46 + 0.36 * cos(phase * 3));
                c.beginPath();
                c.moveTo(x - w, y);
                c.quadraticCurveTo(x, y - 4, x + w, y - 2);
                c.lineTo(x + w * 0.45, y - 0.4);
                c.quadraticCurveTo(x + 2, y + sin(phase * 4), x - w, y);
                c.fillStyle = hush > 0.5 ? "#ff5362" : "#fff4b1";
                c.fill();
            }
        }
        if (dusk > 0) {
            c.globalAlpha = dusk;
            for (let i = 0; i < 4; i++) {
                const a = t * 0.56 + i * 0.74;
                drawBat(
                    c,
                    cos(a) * (43 + i * 7) - 11,
                    6 * sin(2 * a) - 2 + i * 2 + sin(t * 3 + i) * 3,
                    0.34 + 0.21 * (1 + sin(a)),
                    cos(a) - 0.36,
                    t * (21 - i * 1.1) + i
                );
            }
        }
        if (read > 0) {
            c.globalAlpha = read;
            for (let i = 0; i < 3; i++) {
                const a = (t * 0.24 + i * 0.34) % 1;
                const x = 74 - 148 * a;
                const y = -33 + 57 * a + i * 6;
                const k = sin(a * PI);
                c.globalAlpha = k * read;
                c.beginPath();
                c.moveTo(x, y - 1);
                c.lineTo(x + 34 * k, y - 13 * k);
                c.lineTo(x, y + 0.4);
                c.fillStyle = "#a9e3be";
                c.fill();
                drawStar(c, x, y, 2.1 * k, "#fff7b2");
            }
        }
        c.globalAlpha = 1;
    }

    function drawMoth(
        c: CanvasRenderingContext2D,
        x: number,
        y: number,
        w: number,
        t: number,
        tilt: number,
        col: string
    ) {
        c.save();
        c.translate(x, y);
        c.scale(w, w);
        c.rotate(tilt);
        const a = sin(t);
        const b = sin(t + 0.8);
        for (const s of [-1, 1]) {
            c.save();
            c.scale(s * (0.55 + 0.45 * a), 0.77 + 0.29 * b);
            fillPath(c, col, "M0 0Q5-7 11-6Q12-2 7 0Q8 5 5 6Q1 4 0 0Z");
            fillPath(c, "#df703b", "M1 0L9-5L6-2ZM2 1L7 0L5 2L5 5Z");
            c.restore();
        }
        fillEllipse(c, "#6c3641", 0, 1, 1, 4);
        c.restore();
    }

    function drawCanyon(t: number) {
        const c = windPen;
        const [day, dusk, night, hush, read] = weights;
        c.setTransform(1.5, 0, 0, 1.5, 360, 133.5);
        c.clearRect(-240, -89, 480, 178);
        drawMallows(c, -146, 67, 1.29, t, 1);
        drawMallows(c, -116, 34, 0.76, t - 0.48, 1);
        drawMallows(c, 125, 51, 0.93, t - 1.62, -1);
        drawMallows(c, 164, 68, 1.18, t - 2.03, -1);
        const light = clamp(0.26 * day + 0.75 * dusk + 0.8 * night + 0.04 * hush + read);
        for (let i = 0; i < 16; i++) {
            const x = (i % 2 ? 1 : -1) * (104 + 31 * sin(i * 45 + t * 0.86) + sin(t * 2.3 + i) * 11);
            const y = 14 + 49 * sin(i * 4.3 + t * 0.71) + 6 * cos(i + t * 2);
            c.globalAlpha = light * (0.48 + 0.48 * cos(t * (1.6 + i * 0.031) + i * 1.27));
            fillEllipse(c, "#ffcd68", x, y, i % 3 === 0 ? 2 : 1, 1.26, i - 1);
            if (i % 4 === 0) {
                drawStar(c, x, y, 2.42, "#fff6b8");
            }
        }
        c.globalAlpha = clamp(day + night + read);
        if (c.globalAlpha > 0.05) {
            drawMoth(
                c,
                -118 + 33 * sin(t * 0.71) - 5 * sin(t * 3),
                -10 + cos(t * 1.35) * 24 + sin(5 * t) * 3,
                0.65 + 0.12 * sin(t),
                t * 24,
                sin(t * 2) * 0.7,
                day > 0.4 ? "#ffe87e" : "#ffedb9"
            );
            if (read > 0.01) {
                c.globalAlpha = read;
                drawMoth(c, 96 + 22 * cos(t * 1.15), 5 + 17 * sin(t * 1.7), 0.58, t * 19, 0.6 * cos(t), "#faffe7");
            }
        }
        c.globalAlpha = 1;
    }

    // The stems flex first. The seeds at their tips take a little longer to turn.
    function drawGrass(t: number) {
        const c = seedPen;
        c.setTransform(1.5, 0, 0, 1.5, 0, -483);
        c.clearRect(0, 322, 360, 158);
        for (const [x, y, side] of [
            [61, 454, 1],
            [259, 476, -1]
        ]) {
            const f = t - 0.007 * x;
            const gust = Math.max(0, sin(f * 0.99)) ** 4;
            const k = gust * 14 + 4 * sin(2 * f);
            for (let i = 0; i < 4; i++) {
                const a = side * (8 + i * 12);
                const h = 47 + sin(i + 1) * 16 + side * i * 5;
                const u = x + a + k;
                const v = y - h + sin(2.4 * f + i) * 2 + gust * (i - 1) * 3;
                const turn = side * 0.19 * i + k * 0.024 + 0.21 * sin(2.4 * f - 0.8 * i);
                c.beginPath();
                c.moveTo(x, y);
                c.quadraticCurveTo(x + a * 0.35, y - h * 0.78, u, v);
                c.lineWidth = i === 3 ? 1.6 : 1.04;
                c.strokeStyle = i === 3 ? "#1f4850" : "#653f3c";
                c.stroke();
                c.save();
                c.translate(u, v);
                c.rotate(turn);
                c.scale(side, 0.94);
                fillPath(c, "#994535", "M0 2Q2-9 13-13L17-17L15-12L19-13L12-8L13-6L7-6L6-2L3-3Z");
                fillPath(c, i === 1 ? "#ffc355" : "#e17b39", "M1-2Q4-11 13-13L18-17L14-12L9-9L9-12L6-6L6-8Z");
                c.restore();
            }
        }
        if (weights[4] + weights[2] > 0.01) {
            for (let i = 0; i < 11; i++) {
                const left = i % 2 === 0;
                const k = (t * 0.24 + i * 0.217) % 1;
                c.globalAlpha = clamp(weights[4] + (left ? weights[2] : 0)) * sin(k * PI);
                drawStar(
                    c,
                    (left ? 46 : 327) + 23 * sin(t * 0.71 + i * 6) + 16 * k,
                    (left ? 353 : 433) - k * (left ? 30 : 62),
                    0.65 + 1.4 * sin(PI * k),
                    "#ffdf86"
                );
            }
            c.globalAlpha = 1;
        }
    }

    // A bend in the trail. All transients share the host clock; no new loops or timers.
    let story: Tale | null = null;

    let shadePen!: CanvasRenderingContext2D;

    let roomScale = 1;

    let earX = -40;

    let earY = -104;

    let earScale = 1;

    function tellStory(ms: number, times: string[], draw: Painter) {
        return {
            ms,
            times,
            run() {
                endStory();
                if (!still()) {
                    story = { draw, ms, start: performance.now() };
                }
            }
        };
    }

    function endStory() {
        if (story) {
            shadePen.clearRect(-270, -195, 540, 200);
            shadePen.canvas.style.display = "none";
            visitorPen.canvas.style.display = "none";
            nest.classList.remove("as-away");
        }
        story = null;
    }

    function drawQuail(
        c: CanvasRenderingContext2D,
        x: number,
        y: number,
        scale: number,
        t: number,
        pace: number,
        chick: boolean
    ) {
        const bob = sin(t * 22) * pace;
        const turn = sin(0.7 * t);
        const plum = chick ? "#7b4036" : "#372a36";
        const down = chick ? "#ffc769" : "#e2a76e";
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        fillPath(c, "#141925", "M-27 0L-14-3L26-1L11 2L-15 2Z");
        for (const side of [-1, 1]) {
            const m = side * sin(t * 19) * pace;
            const z = m * 8 + side * 2.7;
            const v = -Math.max(0, side * cos(t * 19)) * 3 * pace;
            c.beginPath();
            c.moveTo(side * 2, -10);
            c.lineTo(z - 2, v - 5);
            c.lineTo(z, v);
            c.lineTo(z + 4, v - 1);
            c.lineWidth = 1.55;
            c.strokeStyle = "#e9873c";
            c.stroke();
        }
        c.translate(0, -14 - Math.abs(bob) * 1.5);
        c.rotate(turn * 0.045);
        fillPath(c, plum, "M-13 1L-24-9L-16-8L-19-12L-7-7C4-12 16-10 15-2C15 6 8 10-1 9Q-11 9-13 1Z");
        fillPath(c, down, "M-11 4Q5 7 11-7L16-3Q16 10 0 9Z");
        fillPath(c, chick ? "#ce763f" : "#69606a", "M-17 1Q-9-11 3-7Q13 1-3 5L-9 4L-6 2Z");
        fillPath(c, "#ffb55e", "M-12 1L-7-3L-2-3L-7 0ZM-4 2L4-2L2 1ZM8 3L12 1L10 4Z");
        c.translate(10 + bob * 2 + pace * 3, -10 + pace * 3);
        c.rotate(0.12 + 0.26 * turn);
        fillPath(c, plum, "M-7 2Q-10-10 1-9Q8-9 8-2Q10 7 2 11Q-6 9-7 2Z");
        fillPath(c, "#ffdb93", "M-7-3Q-3-10 7-6Q-1-6-4-1Q-4 4 3 6L8 3L4 8L0 8Q-4 6-7-3Z");
        fillPath(c, "#dc6832", "M-6-6Q-4-12 3-9L6-7Q0-8-6-6Z");
        fillPath(c, "#ffb040", "M7-2L14 0L7 2Z");
        fillEllipse(c, "#ffecb3", 3, -2, 2, 2);
        fillEllipse(c, "#291e2a", 3.6, -2, 1.3, 1.6);
        if (!chick) {
            c.rotate(0.18 * bob);
            fillPath(c, "#171725", "M-3-7C-4-19 10-25 11-16C11-11 7-12 5-16Q-1-16-1-7Z");
            fillPath(c, "#eb8b46", "M3-18Q9-22 10-16Q8-19 3-18Z");
        }
        c.restore();
    }

    function tellQuails(c: CanvasRenderingContext2D, p: number, t: number) {
        // The last chick has to sprint to catch up.
        for (let i = 0; i < 5; i++) {
            const u = p - 0.009 * i;
            const leader =
                -179 +
                114 * easeInOut(u / 0.224) +
                191 * easeInOut((u - 0.285) / 0.347) +
                215 * easeInOut((u - 0.654) / 0.32);
            const lag = i === 4 ? 21 * inAndOut(u, 0.39, 0.85, 0.138) : 0;
            const x = leader - [0, 36, 64, 90, 116][i] + sin(16 * u + i) * 2 - lag;
            const pace = inAndOut(u, 0, 0.23) + inAndOut(u, 0.28, 0.63) + inAndOut(u, 0.65, 0.99);
            const y = 45 + sin(i * 4) * 4 - 8 * cos(x * 0.02);
            c.globalAlpha = clamp((191 - Math.abs(x)) / 40);
            if (c.globalAlpha > 0.01) {
                drawQuail(c, x, y, i === 0 ? 1.16 : 0.75 - i * 0.036, t + i * 5, pace, i > 0);
            }
        }
        c.globalAlpha = 1;
    }

    function tellWatchers(c: CanvasRenderingContext2D, p: number, t: number) {
        [
            [-117, -22, 1.12, 0],
            [115, -39, 0.85, 0.23],
            [148, 18, 1.3, 0.32],
            [-162, 14, 0.71, 0.18],
            [82, -4, 0.56, 0.41],
            [-86, 18, 0.53, 0.46],
            [165, -66, 0.86, 0.54]
        ].forEach(([x, y, size, delay], i) => {
            const u = p - delay;
            const show = inAndOut(u, 0, 0.98 - delay - 0.032 * (i % 3), 0.066);
            if (!show) return;
            const lid = show * (1 - inAndOut(u, 0.16, 0.212, 0.026)) * (1 - inAndOut(u, 0.51, 0.55, 0.02));
            // Last to wake is the dark hollow the little owl left behind.
            if (i === 6 && target === 3 && roost) {
                c = visitorPen;
                moveVisitor(c, roost.x, roost.y, roost.s);
                x = y = 0;
            }
            c.save();
            c.globalAlpha = show;
            c.translate(x + sin(t * 2 + i) * 3, y * roomScale + (1 - show) * 11 + cos(t * 3 + i));
            c.scale(size, size);
            c.rotate(0.19 * sin(t * 2 + i));
            c.save();
            c.scale(1, show);
            fillPath(
                c,
                "#101421",
                "M-22 8L-19 2L-18 5L-17-10L-9-6Q-1-11 10-7L17-12L16 2L22 7L16 6Q10 10-4 9L-17 11L-13 7Z"
            );
            c.restore();
            for (const side of [-1, 1]) {
                c.save();
                c.translate(8 * side, side * 0.6);
                c.scale(side, 0.02 + lid);
                fillPath(c, "#140f21", "M-7 0Q-5-7 6-7L8-6Q7 6 1 6Q-6 6-7 0Z");
                fillPath(c, i % 3 ? "#ffc94d" : "#ff8841", "M-5-1Q-1-5 6-5Q6 4 0 4Q-4 4-5-1Z");
                const gaze = (Math.sign(-x) * 1.8 + 1.3 * sin(6 * t + i)) * side;
                fillEllipse(c, "#201427", gaze, -0.4, 1.5, 3.8);
                fillEllipse(c, "#fff8cd", gaze + 1.4, -1.7, 0.84, 1.03);
                c.restore();
            }
            c.restore();
        });
    }

    function tellHare(c: CanvasRenderingContext2D, p: number, t: number) {
        const body = "#101628";
        const lip = "#5d354b";
        const rim = "#cc5454";
        const rise = inAndOut(p, 0.18, 0.81, 0.19);
        const start = easeInOut(p / 0.34);
        const end = easeInOut((p - 0.64) / 0.36);
        const turn = inAndOut(p, 0.36, 0.68, 0.08);
        const x = -254 + (254 + earX) * start + (307 - earX) * end;
        const y =
            earY * rise +
            earScale * (-48 * (1 - rise) - 23 * sin(PI * start) - 39 * Math.abs(sin(PI * 2 * end)) + 1.2 * sin(4 * t));
        c.save();
        c.globalAlpha = inAndOut(p, 0.015, 0.97, 0.12);
        c.translate(x, y);
        c.scale(earScale, earScale);
        c.rotate(-0.07 * turn);
        fillPath(
            c,
            body,
            "M-151 112Q-156 62-135 35L-147 37L-131 24Q-104-6-75 7L-79 2Q-54 9-40 30L-30 6L4 8L10 34L14 31Q18 53-3 77L9 123Z"
        );
        fillPath(c, lip, "M-118 13Q-96 0-75 7L-79 2Q-52 10-40 30Q-61 8-88 12L-80 10Z");
        for (let i = 0; i < 2; i++) {
            c.save();
            c.translate(-19 + i * 12, -6);
            c.rotate(
                (-1.34 + 0.16 * i) * (1 - rise) +
                    (-0.98 + 0.43 * i) * rise +
                    0.32 * sin(21 * t) * inAndOut(p, 0.44, 0.55, 0.042) +
                    sin(t * 2.5 + i) * 0.09
            );
            c.scale(0.83, 0.78);
            fillPath(c, body, "M-6 9Q-5-9-12-29Q-17-48-9-63Q-6-71-1-67C7-61 11-42 9-27L5 8Z");
            fillPath(c, lip, "M0-3Q1-22-6-36L-7-53Q4-47 4-30L4-15Z");
            fillPath(c, rim, "M-3-67Q7-62 9-35Q5-57-3-67Z");
            c.restore();
        }
        c.save();
        c.rotate(0.17 * sin(t * 2.2) + 0.32 * (1 - rise));
        fillPath(
            c,
            body,
            "M-36 19L-29 1L-31 2Q-23-20 1-18Q14-16 21-4L34 5L31 11L23 14L18 21L11 19L14 23L-6 24L-7 30L-23 27L-30 32Z"
        );
        fillPath(c, rim, "M-6-17Q10-22 21-4L34 5L32 7L22-1L16-3L19-4Q10-15-6-17Z");
        c.save();
        c.translate(7, -2);
        c.scale(1, 0.03 + turn * (1 - inAndOut(p, 0.518, 0.55, 0.016)));
        fillPath(c, "#ffb557", "M-8-3Q4-8 7 0Q0 8-8-3Z");
        fillEllipse(c, "#31172a", 2, 0, 2.1, 3.1);
        fillEllipse(c, "#fff9cd", 4, -2, 1.2, 1.2);
        c.restore();
        fillPath(c, lip, "M23 7L50 9L25 8L46 13L20 9Z");
        c.restore();
        c.restore();
    }

    function drawHawkmoth(c: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, t: number) {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        c.scale(s, s);
        const wave = 0.61 + 0.37 * sin(t);
        for (const dir of [-1, 1]) {
            c.save();
            c.scale(dir * wave, 1);
            c.rotate(0.22 * cos(t));
            fillPath(
                c,
                "#ffb04a",
                "M1 1L6-9Q17-17 29-19Q33-13 27-9L26-5L18 0Q23 3 21 9Q17 16 11 15Q13 20 20 25Q6 21 3 11Z"
            );
            fillPath(
                c,
                "#fff8be",
                "M2-2Q6-14 28-18L23-14L26-13L17-8L20-8L9-3L12-3L3 1ZM3 3Q13-1 18 2Q17 12 10 13L8 10L8 12Z"
            );
            fillPath(c, "#d15036", "M4 1L18-6L23-6L17-3ZM8 4Q14 1 14 6Q12 11 8 8Z");
            fillEllipse(c, "#452941", 12, 6, 2.2, 2.6, 0.6);
            fillEllipse(c, "#fff9c9", 13, 5, 1, 1);
            c.restore();
        }
        fillPath(c, "#924637", "M-2-3L-9-13L-5-11L0-4L6-12L8-13L2-3L3 3L0 11L-3 4Z");
        fillEllipse(c, "#ffdc62", 0, 1, 2.6, 5);
        c.restore();
    }

    function tellMoths(c: CanvasRenderingContext2D, p: number, t: number) {
        const path = (k: number, i: number) => {
            const phi = 2 * PI * k + i * PI;
            return [
                104 * cos(phi) + 119 * cos(i * PI) * (1 - inAndOut(k, 0, 1, 0.25)),
                11 + 38 * sin(2 * phi + 1.4 * i) + 6 * sin(19 * k + i)
            ];
        };
        for (let i = 0; i < 2; i++) {
            for (let j = 13; j >= 0; j--) {
                const u = p - j * 0.006;
                const [x, y] = path(u, i);
                c.globalAlpha = inAndOut(u, 0.035, 0.94, 0.096) * (1 - j / 14);
                if (!j) {
                    drawHawkmoth(c, x, y, 1 - 0.16 * i, 0.58 * sin(2 * PI * p + i * 3.1), t * 16 + i * 4);
                } else {
                    drawStar(c, x + 3 * sin(j), y + j * cos(j * 3), 2.6 - j * 0.13, "#fff3a4");
                }
            }
        }
        c.globalAlpha = 1;
    }

    function tellTumbleweed(c: CanvasRenderingContext2D, p: number, t: number) {
        const roll = easeInOut(p);
        const x = -206 + 407 * roll + 12 * sin(roll * PI * 4);
        const bounce = Math.abs(sin(roll * PI * 5));
        c.save();
        c.globalAlpha = inAndOut(p, 0.08, 0.92, 0.11);
        c.translate(x, 54 - 8 * cos(p * 7));
        fillEllipse(c, "#161726", 0, 0, 23 - 6 * bounce, 3);
        for (let i = 0; i < 28; i++) {
            const age = (i * 0.27 + t * 0.94) % 1;
            const theta = i + age * 7;
            const dx = (17 + age * 22) * cos(theta) - 45 * age;
            c.globalAlpha = inAndOut(p, 0.08, 0.92, 0.09) * sin(age * PI);
            fillEllipse(
                c,
                i % 2 ? "#d56638" : "#f1ae5a",
                dx,
                Math.min(0, -age * 71 + 5 * sin(theta)),
                1 + 2 * age,
                1.2,
                theta
            );
        }
        c.globalAlpha = inAndOut(p, 0.08, 0.92, 0.11);
        c.translate(0, -21 - bounce * 21);
        c.rotate(17 * roll);
        for (let i = 0; i < 12; i++) {
            c.rotate(1.69 + 0.51 * sin(i * 7));
            c.save();
            c.scale(0.9 + 0.16 * sin(i), 0.87 + 0.28 * cos(i * 3));
            fillPath(
                c,
                i < 5 ? "#753d33" : i % 3 ? "#c16b40" : "#f9a84c",
                "M-12 9Q14 1 11-12L5-16L4-21L7-17L15-12L14-23L19-19L16-19L17-9Q6 8-12 9ZM10 0Q-5-7-11-3L-9-8L-18-14L-7-10Q-3-7 1-7L-4-15Q7-9 10 0Z"
            );
            fillPath(
                c,
                i % 2 ? "#f68f43" : "#a05535",
                "M-18 6Q-23-8-12-17L-8-26L-9-20L-2-22Q14-29 21-4L25 1L22-1L19 5L19-4Q8-27-5-19L-2-16L-7-18L-12-15L-15-9L-13-3L-16-5Z"
            );
            c.restore();
        }
        c.restore();
    }

    // A very small hunter. The wrist leads on the upstroke; a little later
    // the flight feathers follow. She folds the same wings around her on landing.
    let visitorPen!: CanvasRenderingContext2D;

    let nest!: Element;

    let roost: Roost | null = null;

    function drawWing(c: CanvasRenderingContext2D, side: number, phase: number, spread: number) {
        c.save();
        c.translate(side * 8, 1);
        c.scale(side, 1);
        c.rotate((1 - spread) * 1.26 + spread * (0.1 + 0.77 * sin(phase)));
        c.scale(0.37 + 0.63 * spread, 0.88);
        fillPath(c, "#723746", "M-8 9Q-3-7 11-10Q21-14 32-6L36 9L29 19L25 16L22 20L19 17L15 21L11 18L9 20Z");
        fillPath(c, "#c66441", "M-8 7Q5-18 28-8L30-2L18 10L17 5L13 12L12 6L5 12Z");
        fillPath(c, "#ffc177", "M0 0Q11-13 25-8L10-3L11-6ZM17 15L22 7L22 13ZM9 13L12 10L11 16Z");
        c.translate(22, -6);
        c.rotate(spread * (0.64 * sin(phase - 1.42) - 0.16) + 0.53 * (1 - spread));
        fillPath(c, "#583043", "M-4-3Q11-12 40-12L32-6L39-7L30 0L35-1L26 7L31 7L20 14L21 16L10 19L10 22L2 20L-2 16Z");
        fillPath(c, "#aa4e3f", "M-4-3Q10-12 39-12L20-6L25-6L5 4L9 0L-1 7ZM1 9L29-4L21 4L10 8L17 7L5 14L9 13L3 18Z");
        fillPath(c, "#ffb960", "M-3-3L14-9L36-11L21-8L13-5L2-2ZM25-6L32-6L25-3ZM20 5L26 1L25 4ZM10 13L15 9L14 12Z");
        c.restore();
    }

    function tellOwl(c: CanvasRenderingContext2D, p: number, t: number, leaving = false) {
        if (!roost) return;
        const { x, y, s, tx, ty } = roost;
        const depart = easeInOut((p - 0.035) / 0.325);
        const back = leaving ? 0 : easeInOut((p - 0.54) / 0.422);
        const out = depart - back;
        const loop = sin(PI * out);
        const fold = inAndOut(p, 0.014, 0.4, 0.065) + inAndOut(p, 0.523, 0.991, 0.069);
        const settle = leaving ? easeInOut((p - 0.27) / 0.7) : 0;
        let u = x + (-83 - x) * out + 11 * loop;
        let v = y + (2 - y) * out + 25 * loop + 18 * sin(back * PI);
        if (leaving) {
            u += (tx - u) * settle;
            v += (ty - v) * settle - 10 * sin(PI * settle);
        }
        const spread = leaving ? easeInOut(p / 0.105) : fold;
        const phase = t * 20 + sin(t * 3) * 1.5;
        const size = (s + (0.96 - s) * out + 0.19 * loop) * (1 - 0.9 * settle);
        v += spread * (sin(t * 6) * 2 - 2 * cos(phase));
        moveVisitor(c, u, v, size);
        nest.classList.add("as-away");
        c.save();
        c.globalAlpha = leaving ? easeInOut((1 - p) / 0.18) : 1;
        c.rotate(loop * (back > 0.01 ? 0.26 : -0.26) + settle * 0.32);
        if (spread > 0.04) {
            drawWing(c, -1, phase, spread);
            drawWing(c, 1, phase + 0.2, spread);
        }
        if (!leaving) {
            fillEllipse(windPen, "#101826", u, 23, 20 * out, 2.1 * out);
        }
        fillPath(c, "#723746", "M-13 1Q-20 8-11 17L-8 16L-6 21L6 19L8 16L13 17L15 2Z");
        fillPath(c, "#ffa45e", "M-11 1Q-16 17 1 19Q14 17 10 1Z");
        fillPath(c, "#b14635", "M-6 10L-2 12L-5 15ZM-2 15L2 14L1 17ZM4 11L7 9L7 14Z");
        fillPath(c, "#ffc35d", "M-10 20L-9 16L-4 16L-3 19L-6 18L-8 21L-8 18ZM3 20L5 15L9 16L10 20L8 18L7 21L5 18Z");
        c.translate(0.1, -4 + 1.6 * spread);
        c.rotate(-0.05 + 0.15 * sin(t * 3) * out + 0.39 * inAndOut(p, 0.41, 0.53, 0.038));
        fillPath(
            c,
            "#904244",
            "M-16 0Q-16-9-10-13L-11-16L-6-14Q2-17 8-14L13-16L12-12Q20-4 14 6Q10 13 1 13Q-16 12-16 0Z"
        );
        fillPath(c, "#dd773f", "M-15-5L-9-13L-11-16L-3-11L1-15L4-12L11-14L2-6Z");
        fillPath(c, "#ffe19a", "M-14-10Q-9-12 0-7Q8-12 14-10L10-7Q19 3 6 9L1 12L-9 8Q-17 2-11-7Z");
        const blink = 1 - inAndOut(p, 0.446, 0.483, 0.015);
        for (const z of [-1, 1]) {
            c.save();
            c.translate(z * 6.4, -1);
            c.scale(1, 0.07 + 0.93 * blink);
            fillEllipse(c, "#58303a", 0, 0, 6.3, 6.2);
            fillEllipse(c, "#ffbb36", 0, 0, 5.1, 5.3);
            fillEllipse(c, "#1c1b2c", -0.4, 0, 3.8, 4.1);
            fillEllipse(c, "#fff7cd", -1.5, -1.7, 1.43, 1.47);
            c.restore();
        }
        fillPath(c, "#b24a32", "M-3 4L0 1L3 3L0 7Z");
        fillPath(c, "#ffbf57", "M-3 3L-1 1L1 2L0 6Z");
        c.restore();
    }

    const tellOwlLeaves = (c: CanvasRenderingContext2D, p: number, t: number) => tellOwl(c, p, t, true);

    const moments = {
        quail: tellStory(8800, ["gold", "lilac"], tellQuails),
        moths: tellStory(7600, ["flower", "moon", "lilac"], tellMoths),
        tumbleweed: tellStory(5800, ["lilac", "gold"], tellTumbleweed),
        wingbeat: tellStory(8300, ["moon", "lilac"], tellOwl),
        longEars: tellStory(8500, ["hush", "moon"], tellHare),
        watchers: tellStory(7700, ["hush", "moon", "lilac"], tellWatchers)
    };

    let sinceDrawing = 0;

    let owlHead!: SVGElement;

    let lastPose = "";

    let owlEyes!: SVGElement;

    let lastBlink = -1;

    function moveOwl(t: number) {
        const u = (t / 11.38) % 1;
        const a = inAndOut(u, 0.12, 0.34, 0.047);
        const b = inAndOut(u, 0.6, 0.87, 0.065);
        const k = (t / 7.9) % 1;
        const blink = inAndOut(k, 0.28, 0.31, 0.015) + inAndOut(k, 0.67, 0.7, 0.015) + inAndOut(k, 0.73, 0.76, 0.014);
        const pose = `translate(${short(-a)}px,${short(a - 1.6 * b)}px) rotate(${short(-5 + a * 20 - b * 10)}deg)`;
        if (lastPose !== pose) {
            owlHead.style.transform = lastPose = pose;
        }
        if (lastBlink !== blink) {
            owlEyes.style.transform = `scaleY(${1 - 0.97 * blink})`;
            lastBlink = blink;
        }
    }

    function frame(dt: number, t: number) {
        clock = t;
        // Expose the little hand-drawn cycles on twos. The fire, camera and the
        // swept shapes on the compositor keep their independent clocks.
        sinceDrawing += dt;
        if (dt && sinceDrawing < 1 / 30 - 0.001) return;
        sinceDrawing = dt ? Math.min(1 / 30, Math.max(0, sinceDrawing - 1 / 30)) : 0;
        const change = (performance.now() - changeStart) / 1000;
        const p = easeInOut(change / 5.1);
        if (flowersMove || !dt) {
            drawFlowers(change, !dt);
            flowersMove = change < 6.45;
        }
        for (let i = 0; i < 5; i++) {
            weights[i] = weightsBefore[i] * (1 - p) + (i === target ? p : 0);
        }
        drawSkyWindow(t);
        drawCanyon(t);
        moveOwl(t);
        drawGrass(t);
        drawLightPools(dt ? 1 / 30 : 0, t);
        if (story) {
            const p = (performance.now() - story.start) / story.ms;
            if (p >= 1 || still()) {
                endStory();
                return;
            }
            if (story.draw === tellHare) {
                shadePen.canvas.style.display = "block";
                shadePen.setTransform(1.5, 0, 0, 1.5, 405, 292.5);
                shadePen.clearRect(-270, -195, 540, 200);
                tellHare(shadePen, p, t);
            } else if (story.draw === tellOwl || story.draw === tellOwlLeaves) {
                story.draw(visitorPen, p, t);
            } else {
                story.draw(windPen, p, t);
            }
        }
    }

    function back() {
        seed = 6427;
        plates = [];
        return (
            layer(0.48, 1, placed(0, 139, sky()), "window") +
            airLayer() +
            layer(
                0.48,
                2,
                placed(
                    0,
                    139,
                    clouds() +
                        addPlate(
                            -1040,
                            -228,
                            2080,
                            608,
                            buttes() + placed(0, -17.8, foothills() + arch(), 1, 0.88),
                            290
                        )
                ),
                "window"
            ) +
            `<div class="layer as-pass" data-f="1" style="--k:4px"><canvas width="810" height="300" class="as-shade" style="display:none;left:730px;top:-195px;width:540px;height:200px"></canvas></div>` +
            layer(0.48, 3, placed(0, 213, addPlate(-1110, -762, 2220, 684, roof())), "roof") +
            layer(0.75, 5, middle(), "row") +
            layer(
                1,
                7,
                filled("land", "M-1050 68H1050V2000H-1050Z") +
                    group(addPlate(-1044, -130, 2088, 808, ground() + verge(), 720), "rise") +
                    shelter() +
                    giants() +
                    addPlate(-998, -742, 1996, 1008, banks() + uplands(), 720) +
                    branches(),
                ""
            ) +
            `<div class="layer as-brush" data-f="1" style="--k:7px"><canvas width="720" height="267" class="as-wind" style="left:760px;top:-89px;width:480px;height:178px"></canvas><div style="left:1000px"><canvas width="320" height="304" class="as-visitor" style="position:absolute;display:none;left:-80px;top:-76px;width:160px;height:152px"></canvas></div></div>`
        );
    }

    // Reframe the view through the rock when the host re-aims the camera. On small
    // screens the sky opens beside the back player, rather than behind their tag.
    let layerObserver: MutationObserver | null = null;

    /** The canvases of this forest */
    let pens: CanvasRenderingContext2D[] = [];

    /** The stage looks into the camp to find the canvas of the fire. In here it does not see ours */
    const shadowOf = (selector: string) => {
        const host = find(world, selector);
        const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
        shadow.replaceChildren();
        return shadow;
    };

    function redraw() {
        if (still()) {
            time(target, true);
        }
    }

    function enter() {
        const garden = shadowOf(".as-seeds");
        const cel = (x: number, y: number, w: number, h: number, dpr: number, parent = garden) => {
            const el = document.createElement("canvas");
            el.width = w * dpr;
            el.height = h * dpr;
            el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
            parent.append(el);
            return context(el);
        };
        flowerPen = cel(-20, -22, 400, 190, 2);
        seedPen = cel(0, 0, 360, 158, 1.5);
        sandPen = cel(-40, 128, 440, 224, 2, shadowOf(".as-firelight"));
        owlHead = find<SVGElement>(world, ".as-head");
        lastPose = "";
        owlEyes = find<SVGElement>(world, ".as-eyes");
        lastBlink = -1;
        shadePen = context(find<HTMLCanvasElement>(world, ".as-shade"));
        nest = find<SVGElement>(world, ".as-nest");
        visitorPen = context(find<HTMLCanvasElement>(world, ".as-visitor"));
        airPen = context(find<HTMLCanvasElement>(world, ".as-air"));
        windPen = context(find<HTMLCanvasElement>(world, ".as-wind"));
        pens = [flowerPen, seedPen, sandPen, shadePen, visitorPen, airPen, windPen];
        world.querySelectorAll<SVGElement>(".as-plate").forEach(el => {
            plates[Number(el.dataset["asI"])].el = el;
        });
        const planes = Array.from(world.querySelectorAll<HTMLElement>(".as-plane"));
        const far = planes[0];
        const near = planes[planes.length - 1];
        const tr = (el: HTMLElement) => new DOMMatrix(el.style.transform).m42;
        const place = () => {
            const h = tr(near);
            const y = tr(far);
            const mid = tr(planes[3]);
            if (!h) return;
            const sky = world.dataset["view"] === "sky";
            const writing = world.dataset["view"] === "write";
            const side = Math.abs(new DOMMatrix(near.style.transform).m41) > 50;
            const wide = innerWidth >= 524 && !side;
            const stretch = Math.max(1, innerWidth / 1640);
            const heading = screenHead();
            const home = isHome();
            const textEnd = heading ? heading.offsetTop + heading.offsetHeight : 80;
            const top = writing || side ? 0 : Math.min(h - (home ? 14 : 43), Math.max(innerHeight * 0.114, textEnd));
            // Account for the tag's constant screen-space height as well as
            // the part that scales with the back seat. Don't move as names change.
            const zoom = new DOMMatrix(camp.style.transform).m11;
            const room = h - top;
            const clear = room - 28 * zoom - 43 * Math.max(1, zoom);
            const small = !sky && (room < 126 || (!home && clear < 63));
            roomScale = Math.min(1, Math.max(0.46, room / 150));
            const sc = sky
                ? Math.max(wide && innerWidth > 960 ? 0.7 : 0.5, Math.min(1, h / 425))
                : wide
                  ? Math.min(1.1, Math.max(innerWidth >= 1130 ? 0.76 : 0.61, room / 131))
                  : Math.max(home ? 0.36 : 0.48, Math.min(small ? 0.88 : 1.13, room / 150 + (small ? 0.14 : 0)));
            // An odd first row puts a lantern right in the middle of the moon.
            const lamps = sky ? lanterns() : [];
            const odd = lamps.filter(l => l.offsetTop - lamps[0].offsetTop < 36).length % 2;
            let x = sky
                ? odd && h > 200
                    ? 66 / stretch
                    : -12
                : wide
                  ? -135
                  : small
                    ? -Math.min(91, innerWidth * 0.221)
                    : -12;
            let cy = sky
                ? Math.max(y - 141, Math.min(h - 36, Math.max(textEnd + sc * 46, Math.min(196, h * 0.58))))
                : home
                  ? top + room * 0.45
                  : wide
                    ? top + room * 0.431
                    : top +
                      (small
                          ? room * (0.48 - 0.07 * easeInOut((room - 82) / 46))
                          : Math.min(room * 0.311, clear - 24 * sc - 1));
            earX = wide ? -126 : small ? -70 : -38;
            earScale = Math.min(1.02, Math.max(0.46, room / 133));
            earY = Math.max(-112, cy - h - (small || wide ? 2 : 0));
            if (writing) {
                x = -64;
                cy = -19;
            }
            const put = (key: string, t: string) =>
                world.querySelectorAll<SVGElement>(".as-" + key).forEach(el => {
                    el.style.transform = t;
                });
            const move = (x: number, y: number, w: number, b = w) =>
                `translate(${short(x)}px,${short(y)}px) scale(${w.toFixed(3)},${b.toFixed(3)})`;
            for (const l of planes) {
                l.firstElementChild?.firstElementChild?.setAttribute(
                    "transform",
                    `translate(1000 0) scale(${stretch} 1)`
                );
            }
            find(world, ".as-canyon > div").style.scale = `${stretch} 1`;
            // Three lines of title on a narrow phone leave a smaller opening
            // above the lanterns. Tuck the constellation into that opening.
            const rabbit = Math.min(
                textEnd > 130 && innerHeight < 843 ? 0.56 : odd && innerHeight < 780 ? 0.74 : 1.13,
                innerHeight / 800
            );
            const leap = Math.max(innerHeight * 0.205, textEnd + 40 * rabbit + 12);
            put("lepus", move(23 - (x + 12) / sc, (leap - cy) / sc - 139, rabbit));
            put("window", move(x, cy - y, sc));
            find<SVGElement>(world, ".as-roof").style.opacity = sky && cy > textEnd + 172 ? "0" : "1";
            const lowRoof = home || small || wide || sky;
            put(
                "roof",
                lowRoof && !side
                    ? move(0, top - y - (wide ? 5 : 3), wide ? 2.54 : 1.55, 0.51)
                    : move(0, top - y - (small ? 14 : 7), 1)
            );
            put(
                "row",
                move(
                    small && !wide ? x : wide && !sky ? -124 : 0,
                    h - mid + (small ? 13 : 8),
                    small && !wide ? 0.73 : 1,
                    Math.min(1.15, room / 150)
                )
            );
            put("rise", move(0, 0, 1, Math.min(1, room / 145)));
            const scale = Math.min(1.12, Math.max(0.59, h / 270));
            const sx = wide ? 1.13 : Math.min(1, innerWidth / 397);
            put(
                "left",
                move(
                    wide
                        ? Math.max(-190, 190 - innerWidth / 2)
                        : small || innerWidth < 350
                          ? -57
                          : room > 159
                            ? -45
                            : -38,
                    sky && !wide ? Math.max(7, textEnd + 5 + 202 * scale - h) : 7,
                    sx,
                    scale
                )
            );
            find<SVGElement>(world, ".as-rim").style.opacity = String(
                side || writing ? 1 : clamp((h + 9 - 162 * scale - textEnd) / 9)
            );
            find<SVGElement>(world, ".as-tip").style.opacity = String(
                wide || side || writing || (!sky && textEnd > 90 && innerWidth > 350)
                    ? 1
                    : clamp((h + 6 - 229 * scale - textEnd) / 12)
            );
            const rightX = wide ? Math.min(81, innerWidth / 2 - 216) : small && !side ? 8 : 3;
            const perch = home && !side && h < 136 ? -46 : side && home ? 55 : small ? 22 : 0;
            put("right", move(rightX, 5, sx, scale));
            put("nest", move(0, perch, 0.94, Math.min(1.38, (0.94 * sx) / scale)));
            roost = {
                x: stretch * (rightX + 166 * sx),
                y: 5 + (perch - 105) * scale,
                s: 0.94 * sx,
                tx: stretch * (x - 13 * sc),
                ty: cy - h
            };
            if (writing && story) {
                endStory();
                drawCanyon(clock);
            }
        };
        layerObserver = new MutationObserver(place);
        layerObserver.observe(near, { attributes: true, attributeFilter: ["style"] });
        running.listen(matchMedia("(prefers-reduced-motion: reduce)"), "change", redraw);
    }

    function leave() {
        endStory();
        running.stop();
        layerObserver?.disconnect();
        layerObserver = null;
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
        plates = [];
        flowers = [];
        roost = null;
        cutPaths.clear();
        // phones keep the memory of a canvas until its size is zero
        pens.forEach(({ canvas }) => {
            canvas.width = 0;
            canvas.height = 0;
        });
        pens = [];
    }

    function time(i: number, jump: boolean) {
        jump = jump || still();
        printPlates(jump);
        if (story && (jump || story.draw === tellOwlLeaves || story.draw === tellOwl || story.draw === tellWatchers)) {
            endStory();
        }
        if (!jump && i === 3 && target === 2 && world.dataset["view"] === "camp" && roost) {
            endStory();
            story = { draw: tellOwlLeaves, start: performance.now(), ms: 5350 };
        }
        flowers.forEach(f => {
            f.was = f.open;
        });
        flowersMove = true;
        weightsBefore = weights.slice();
        target = i;
        changeStart = performance.now() - (jump ? 7000 : 0);
        frame(0, clock);
    }

    return { name: "Saguaro Window", times: TIMES, back, floor, enter, leave, time, frame, fore: () => "", moments };
};
