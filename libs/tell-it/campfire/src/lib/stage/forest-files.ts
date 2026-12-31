import { PlaceKey } from "../stage.types";
import { ForestFile, LoadForest } from "./journey";

/** Every forest is an own chunk */
const FILES: Record<PlaceKey, () => Promise<ForestFile>> = {
    lake: () => import("../forests/lake"),
    ocean: () => import("../forests/ocean"),
    oldwood: () => import("../forests/oldwood"),
    jungle: () => import("../forests/jungle"),
    mountain: () => import("../forests/mountain"),
    astra: () => import("../forests/astra")
};

/** Chromium never asks again for a file that failed once, except at another address */
const failed: Partial<Record<PlaceKey, string>> = {};
let tries = 0;

export const loadForest: LoadForest = async place => {
    const address = failed[place];
    try {
        return await (address ? import(`${address}?again=${++tries}`) : FILES[place]());
    } catch (error) {
        failed[place] ??= addressIn(error);
        throw error;
    }
};

/** Browsers tell which file did not come, except Safari. Safari asks again by itself */
function addressIn(error: unknown): string | undefined {
    return /https?:\/\/\S+\.js/.exec(String(error))?.[0];
}
