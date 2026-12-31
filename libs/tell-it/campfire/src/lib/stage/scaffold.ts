const LOGS = `<svg class="logs" viewBox="0 0 120 46" aria-hidden="true"><path d="M4 36 Q30 25 62 27 Q100 26 117 35 Q96 45 58 45 Q20 46 4 36Z" fill="#1a1412"/><path d="M14 32 L104 16" stroke="#2b1a14" stroke-width="13" stroke-linecap="round"/><path d="M16 16 L106 32" stroke="#4a2b1d" stroke-width="13" stroke-linecap="round"/><path d="M22 14 L94 27" stroke="#e07b3a" stroke-width="3" stroke-linecap="round"/><circle cx="106" cy="32" r="4.2" fill="#c98a55"/><circle cx="14" cy="32" r="4.2" fill="#a86f43"/></svg>`;

/** The elements of the stage from back to front. Forests find them by their ids */
export interface Scaffold {
    world: HTMLElement;
    back: HTMLElement;
    /** Moves with the page when it scrolls */
    wrap: HTMLElement;
    camp: HTMLElement;
    floor: HTMLElement;
    fire: HTMLCanvasElement;
    hearth: HTMLButtonElement;
    fore: HTMLElement;
}

function box(id: string, ...content: Node[]): HTMLElement {
    const element = document.createElement("div");
    element.id = id;
    element.append(...content);
    return element;
}

export function buildScaffold(): Scaffold {
    const fire = document.createElement("canvas");
    const hearth = document.createElement("button");
    hearth.type = "button";
    hearth.className = "hearth";
    hearth.setAttribute("aria-label", "Stir the fire");
    const hearthBox = document.createElement("div");
    hearthBox.className = "hearthbox";
    hearthBox.innerHTML = LOGS;
    hearthBox.append(fire, hearth);

    const floor = box("floor");
    const camp = box("camp", floor, hearthBox);
    const wrap = box("campwrap", camp);
    const back = box("back");
    const fore = box("fore");
    const world = box("world", back, wrap, fore);
    // Dark until the first forest is there
    world.className = "away";
    world.dataset["view"] = "camp";
    return { world, back, wrap, camp, floor, fire, hearth, fore };
}
