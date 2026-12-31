import { Desk } from "@tell-it/data-access";
import { countOf, listNames } from "@tell-it/utils";

export interface FireSituation {
    desk: Desk;
    hasSeenLine: boolean;
    isMyStory: boolean;
    /** Stories that wait for me, with the one in front of me */
    waiting: number;
    writers: string[];
    /** Who left or lost the connection */
    away: string[];
    friends: number;
}

export interface FireWords {
    title: string;
    hint: string;
}

/** What is going on, for somebody who sits at the fire while the round runs */
export function fireWords(now: FireSituation): FireWords {
    if (now.desk === "opening") {
        return { title: "Your story needs a beginning", hint: "" };
    }
    if (now.desk === "line") {
        return storyHere(now);
    }
    if (now.writers.length > 0) {
        return { title: writingTitle(now), hint: now.away.length ? `${whoIsAway(now.away)}. The stories go on.` : "" };
    }
    if (now.away.length > 0) {
        return { title: whoIsAway(now.away), hint: "You can wait, or finish and read." };
    }
    return { title: "A story is on its way", hint: "" };
}

/** What the button to the paper says. Empty: there is nothing to write */
export function toPaperWords(desk: Desk, hasSeenLine: boolean): string {
    switch (desk) {
        case "opening":
            return "Write it";
        case "line":
            return hasSeenLine ? "Keep writing" : "Read the line";
        case "empty":
            return "";
    }
}

function storyHere(now: FireSituation): FireWords {
    const more = now.waiting - 1;
    const promise = now.hasSeenLine ? "" : "One line. That is all you get.";
    const arrival = now.isMyStory ? "Your story came back" : "A story is here for you";
    return {
        title: now.hasSeenLine ? "Your line is waiting" : arrival,
        hint: more > 0 ? `${countOf(more, "more story", "more stories")} after this one.` : promise
    };
}

function writingTitle({ writers, friends }: FireSituation): string {
    if (writers.length > 2 && writers.length === friends) {
        return "Everyone is writing";
    }
    return `${listNames(writers)} ${writers.length > 1 ? "are" : "is"} writing`;
}

function whoIsAway(away: string[]): string {
    return `${listNames(away)} ${away.length > 1 ? "are" : "is"} away`;
}

/** Above the paper: who writes at the same time */
export function matesWords(writers: string[]): string {
    if (writers.length === 0) {
        return "Everyone is waiting for you";
    }
    if (writers.length > 2) {
        return `${writers.length} friends are writing too`;
    }
    return `${listNames(writers)} ${writers.length > 1 ? "are" : "is"} writing too`;
}
