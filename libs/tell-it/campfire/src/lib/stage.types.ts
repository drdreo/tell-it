/** The forests a room can sit in. The key is what the server stores for the room. */
export const PLACE_KEYS = ["lake", "ocean", "oldwood", "jungle", "mountain", "astra"] as const;
export type PlaceKey = (typeof PLACE_KEYS)[number];

export const PLACE_NAMES: Record<PlaceKey, string> = {
    lake: "Mirror lake",
    ocean: "Ocean shore",
    oldwood: "Old wood",
    jungle: "Jungle",
    mountain: "Maple hill",
    astra: "Cactus grove"
};

/** On which side the lanterns rise, so that the best part of the forest stays free */
export const LANTERN_SIDE: Record<PlaceKey, "left" | "right"> = {
    lake: "left",
    ocean: "left",
    oldwood: "right",
    jungle: "right",
    mountain: "right",
    astra: "left"
};

export type Pose = "" | "write" | "wait" | "yes";

/** Where a person sits, seen from the fire: front (across the fire), left, right or with the back to us */
export type SeatSide = "F" | "L" | "R" | "B";

export interface CampPerson {
    id: string;
    name: string;
    look: number;
    letter: string;
    pose: Pose;
    /** What they do, below the name */
    text: string;
    away: boolean;
    me: boolean;
}

/** camp: everybody at the fire. write: a strip of the friends above the paper. sky: far up, the stories are read */
export type StageView = "camp" | "write" | "sky";

/** Which part of the camp must fit into the free place of the screen */
export type CampFit = "all" | "bare" | "friends" | "low";

export interface CampPicture {
    /** In passing order, me first */
    people: CampPerson[];
    /** .5 to 1.5, grows with the lines written */
    fire: number;
    tags: boolean;
}

/**
 * The landscape, the fire and the people. It stays while the screens change, screens only move the camera.
 * It knows nothing about the rules of the game.
 */
export interface CampfireStage {
    /** Shows another forest. It gets dark for a moment, then one is there. Loads the forest first */
    travel(place: PlaceKey): void;
    setView(view: StageView): void;
    /** The camp fills this element from now on, also when its size changes. null: keep the last position */
    setSlot(slot: HTMLElement | null, fit: CampFit): void;
    draw(picture: CampPicture): void;
    seatSide(index: number, count: number): SeatSide;
    /** One paper plane for every story, next to the person who has it. bornAt: a new plane starts at this person */
    drawPlanes(counts: Record<string, number>, bornAt?: string): void;
    /** Folds the written page into a plane that lands next to me. Done when it has landed */
    foldPage(text: string, from: DOMRect): Promise<void>;
    /** 1 lively, lower is calmer */
    burn(speed: number): void;
    stir(sparks?: number): void;
    pulse(id: string): void;
    /** The day moves on with the lines of the round. over: the last time of day, for reading */
    setProgress(lines: number, over: boolean): void;
}
