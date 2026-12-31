import { PlaceKey } from "../stage.types";
import { ForestFile, LoadForest } from "./journey";

const lake = () => import("../forests/lake");

/** Every forest is an own chunk */
const FILES: Record<PlaceKey, () => Promise<ForestFile>> = {
    lake,
    ocean: () => import("../forests/ocean"),
    oldwood: () => import("../forests/oldwood"),
    jungle: () => import("../forests/jungle"),
    mountain: () => import("../forests/mountain"),
    astra: lake
};

export const loadForest: LoadForest = place => FILES[place]();
