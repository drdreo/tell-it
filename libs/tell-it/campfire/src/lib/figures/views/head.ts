import { joint } from "../pen/light";
import { person, view } from "../rig";

export const headOnNeck = () => joint("hd", ...person[view].neck, 0, () => person[view].head());
