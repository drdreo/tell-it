/** The first lines are written in daylight */
const LINES_BEFORE_DUSK = 3;
const LINES_PER_TIME = 5;

/**
 * Which time of day it is after so many lines of a round. The last one is for reading the stories, writing never gets
 * further than the one before it.
 */
export function timeOfDay(lines: number, over: boolean, times: number): number {
    const last = times - 1;
    if (over) {
        return last;
    }
    if (lines < LINES_BEFORE_DUSK) {
        return 0;
    }
    return Math.max(0, Math.min(last - 1, 1 + Math.floor((lines - LINES_BEFORE_DUSK) / LINES_PER_TIME)));
}
