export interface TimeOfDay {
    key: string;
    name: string;
}

export interface Moment {
    /** How long it takes in milliseconds */
    ms: number;
    /** Keys of the times of day at which it may happen. Without it: always */
    times?: string[];
    run(world: HTMLElement): void;
}

/** What a forest may know about the stage around it */
export interface ForestKit {
    readonly world: HTMLElement;
    readonly camp: HTMLElement;
    /** Position and scale of the camp on the screen. h: where the horizon is */
    readonly cam: { readonly x: number; readonly y: number; readonly s: number; readonly h: number };
    /** The fire: speed is 0 while everything rests, heat and flick tell how strong it is, t is its clock */
    readonly fire: {
        readonly speed: number;
        readonly heat: number;
        readonly want: number;
        readonly t: number;
        readonly flick: number;
    };
    /** Reduced motion: every time of day is a still picture */
    still(): boolean;
    /** Where the others sit, in units of the camp, and how large they are. I am not in it. Without it nobody has a shadow */
    people?(): readonly { readonly x: number; readonly y: number; readonly s: number }[];
    /** Builds this forest again because it needs other drawings, for example after the window got wider */
    rebuild?(): void;
    /** A gust from -1 to 1 bends the flames, then they calm down again */
    gust?(strength: number): void;
}

export interface Forest {
    name: string;
    /** In the order in which an evening goes. The one before the last is the eerie one, the last one is for reading */
    times: TimeOfDay[];
    back(): string;
    floor(): string;
    fore?(): string;
    moments: Record<string, Moment>;
    enter?(world: HTMLElement): void;
    leave?(): void;
    /** jump: without the slow change */
    time?(index: number, jump: boolean): void;
    frame?(dt: number, t: number): void;
}

/** Every file in this folder exports one of these as `createForest` */
export type CreateForest = (kit: ForestKit) => Forest;
