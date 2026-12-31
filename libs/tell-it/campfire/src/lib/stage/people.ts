import { figure } from "../figures/figure";
import { PoseIndex } from "../figures/figure.types";
import { Sitter } from "../figures/life/actor";
import { CampPerson, CampPicture, Pose, SeatSide } from "../stage.types";
import { Lifetime } from "./lifetime";
import { isStill } from "./motion";
import { Seat, seatOf } from "./seats";

const POSE_INDEX: Record<Pose, PoseIndex> = { "": 0, write: 1, wait: 2, yes: 3 };
const AWAY: PoseIndex = 4;

/** Who sits above this line has the name tag above the head */
const FAR_SIDE = 180;
/** So many sit close together: the tags show only names, and those at the sides have theirs above the head as well */
const CROWD = 7;
const CROWDED_FAR_SIDE = 230;
/** More people than this have no room for name tags */
export const MOST_TAGS = 8;
/** Name tags are this many letters wide. When the letters are so large that one fills the screen, there are none */
const TAG_WIDTH = 17.5;
const SCREEN_MARGIN = 32;
/** How long somebody who left can still be seen, as in the stylesheet */
const LEAVING = 600;

const PULSE: Keyframe[] = [
    { transform: "none" },
    { transform: "scale(1.08, 1.12)" },
    { transform: "scale(.98, .97)" },
    { transform: "none" }
];

interface Camera {
    readonly x: number;
    readonly s: number;
}

/** Somebody at the fire with the elements that show them */
class Camper implements Sitter {
    readonly element = document.createElement("button");
    pose: PoseIndex = 0;
    me = false;

    private readonly body = document.createElement("span");
    private readonly tag = document.createElement("span");
    private readonly name = document.createElement("b");
    private readonly doing = document.createElement("span");
    private drawn = "";

    constructor(public seat: Seat) {
        this.element.type = "button";
        this.element.className = "person coming";
        this.body.className = "body";
        this.tag.className = "tag";
        this.tag.append(this.name, " ", this.doing);
        this.element.append(this.body, this.tag);
    }

    show(person: CampPerson, seat: Seat, withTag: boolean, isCrowd: boolean): void {
        const { element } = this;
        this.seat = seat;
        this.me = person.me;
        this.pose = person.away ? AWAY : POSE_INDEX[person.pose];
        element.style.zIndex = String(Math.round(seat.y / 10));
        element.style.transform = `translate(${seat.x.toFixed(1)}px, ${seat.y.toFixed(1)}px)`;
        element.style.setProperty("--s", seat.scale.toFixed(3));
        element.classList.toggle("up", seat.y < (isCrowd ? CROWDED_FAR_SIDE : FAR_SIDE));
        element.classList.toggle("far", seat.y < FAR_SIDE && Math.abs(seat.x - 180) < 40);
        element.classList.toggle("away", person.away);
        element.classList.toggle("me", person.me);
        element.tabIndex = withTag ? 0 : -1;
        this.drawBody(person.look, seat.side);
        this.body.firstElementChild?.setAttribute("class", `fig ${person.away ? "away" : person.pose}`);
        this.name.textContent = person.me ? "You" : person.name;
        this.doing.textContent = person.text;
    }

    /** Only when it is another drawing: a new one loses the position of all joints */
    private drawBody(look: number, side: SeatSide): void {
        const wanted = `${look} ${side}`;
        if (this.drawn !== wanted) {
            this.drawn = wanted;
            this.body.innerHTML = figure(look, side);
        }
    }

    forgetDrawing(): void {
        this.drawn = "";
    }

    pulse(): void {
        this.body.animate(PULSE, { duration: 700, easing: "ease-out" });
    }

    tagWidth(): number {
        return this.tag.offsetWidth;
    }

    shiftTag(by: number): void {
        this.tag.style.setProperty("--dx", `${by.toFixed(1)}px`);
    }
}

export class People {
    private readonly campers = new Map<string, Camper>();
    private picture: CampPicture | null = null;

    constructor(
        private readonly camp: HTMLElement,
        private readonly camera: Camera,
        private readonly lifetime: Lifetime,
        private readonly onGreet: (sitter: Sitter) => void
    ) {}

    draw(picture: CampPicture): void {
        this.picture = picture;
        const { people, tags } = picture;
        this.camp.style.setProperty("--fire", picture.fire.toFixed(2));
        const isCrowd = people.length >= CROWD;
        this.camp.classList.toggle("crowd", isCrowd);
        this.camp.classList.toggle("many", people.length > MOST_TAGS || isTextTooLarge());
        this.camp.dataset["tags"] = tags ? "on" : "off";
        this.dismiss(new Set(people.map(person => person.id)));
        people.forEach((person, index) => {
            const seat = seatOf(index, people.length);
            const camper = this.campers.get(person.id) ?? this.welcome(person.id, seat);
            camper.show(person, seat, tags, isCrowd);
        });
        this.keepTagsOnScreen();
    }

    /** New drawings for everybody, in the pose they have now */
    drawAgain(): void {
        this.campers.forEach(camper => camper.forgetDrawing());
        if (this.picture) {
            this.draw(this.picture);
        }
    }

    sitters(): Iterable<Sitter> {
        return this.campers.values();
    }

    seat(id: string): Seat | undefined {
        return this.campers.get(id)?.seat;
    }

    /** The first one, who holds this phone */
    myId(): string | undefined {
        return this.picture?.people.find(person => person.me)?.id;
    }

    pulse(id: string): void {
        if (!isStill()) {
            this.campers.get(id)?.pulse();
        }
    }

    /** Tags stay readable when the camp is small, and never leave the screen */
    keepTagsOnScreen(): void {
        const { x, s } = this.camera;
        const campers = Array.from(this.campers.values());
        const widths = campers.map(camper => camper.tagWidth());
        campers.forEach((camper, i) => {
            const half = (widths[i] * Math.max(1, s)) / 2 + 6;
            const middle = x + camper.seat.x * s;
            const inside = Math.max(half, Math.min(innerWidth - half, middle));
            camper.shiftTag((inside - middle) / s);
        });
    }

    private welcome(id: string, seat: Seat): Camper {
        const camper = new Camper(seat);
        this.campers.set(id, camper);
        this.camp.append(camper.element);
        camper.element.addEventListener("click", () => this.onGreet(camper));
        // The browser must have seen the start of the transition once
        let pictures = 0;
        this.lifetime.animate(() => {
            if (pictures++ < 2) {
                return true;
            }
            camper.element.classList.remove("coming");
            return false;
        });
        return camper;
    }

    private dismiss(present: Set<string>): void {
        for (const [id, camper] of Array.from(this.campers)) {
            if (!present.has(id)) {
                this.campers.delete(id);
                camper.element.classList.add("coming");
                this.lifetime.after(LEAVING, () => camper.element.remove());
            }
        }
    }
}

function isTextTooLarge(): boolean {
    const letter = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return letter * TAG_WIDTH > innerWidth - SCREEN_MARGIN;
}
