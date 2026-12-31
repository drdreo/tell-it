import { PlaceKey } from "../stage.types";
import { ForestFile, LoadForest } from "./journey";

const lake = () => import("../forests/lake");

/** Every forest is an own chunk */
const FILES: Record<PlaceKey, () => Promise<ForestFile>> = {
    lake,
    ocean: lake,
    oldwood: lake,
    jungle: lake,
    mountain: lake,
    astra: lake
};

export const loadForest: LoadForest = place => FILES[place]();
