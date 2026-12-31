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

export const loadForest: LoadForest = place => FILES[place]();
