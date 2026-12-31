import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Speech } from "./speech.service";

const settle = () => new Promise(resolve => setTimeout(resolve));

describe("Speech", () => {
    const lines = ["One.", "Two.", "Three."];
    let speech: Speech;
    let http: HttpTestingController;
    let player: HTMLAudioElement;
    let spoken: number[];
    const read = () => speech.read(lines, index => spoken.push(index));
    const answer = async (line: string) => {
        http.expectOne(request => request.body.input.text === line).flush({ audioContent: btoa("sound") });
        await settle();
    };
    const endLine = async () => {
        player.onended?.(new Event("ended"));
        await settle();
    };

    beforeEach(() => {
        spoken = [];
        player = { play: () => Promise.resolve(), pause: () => undefined } as unknown as HTMLAudioElement;
        jest.spyOn(window, "Audio").mockImplementation(() => player);
        Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => undefined });
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
        speech = TestBed.inject(Speech);
        http = TestBed.inject(HttpTestingController);
    });

    it("opens a line when it is spoken, loads the next one ahead and never pays twice", async () => {
        const end = read();
        expect(spoken).toEqual([]);
        await answer("One.");
        expect(spoken).toEqual([0]);
        await answer("Two.");
        expect(spoken).toEqual([0]);
        await endLine();
        await answer("Three.");
        await endLine();
        expect(spoken).toEqual([0, 1, 2]);
        expect(speech.canSave(lines)).toBe(true);
        await endLine();
        expect(await end).toBe("finished");
        read();
        await settle();
        http.verify();
        speech.stop();
    });

    it("stops at once", async () => {
        const end = read();
        await answer("One.");
        speech.stop();
        expect(await end).toBe("stopped");
        expect(speech.isSpeaking()).toBe(false);
        expect(spoken).toEqual([0]);
    });

    it("leaves the voice of the phone alone when nothing is read", () => {
        const cancel = jest.fn();
        Object.assign(window, { speechSynthesis: { speak: jest.fn(), cancel } });
        speech.stop();
        expect(cancel).not.toHaveBeenCalled();
        delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    });

    it("says when nothing can speak, and asks again the next time", async () => {
        const end = read();
        http.expectOne(() => true).flush("", { status: 500, statusText: "Broken" });
        expect(await end).toBe("unable");
        read();
        await answer("One.");
        expect(speech.isSpeaking()).toBe(true);
        speech.stop();
    });

    /** A phone that says everything at once */
    function phone(): string[] {
        const said: string[] = [];
        const speak = (utterance: { text: string; onend?: () => void }) => {
            said.push(utterance.text);
            setTimeout(() => utterance.onend?.());
        };
        Object.assign(globalThis, {
            SpeechSynthesisUtterance: class {
                constructor(readonly text: string) {}
            }
        });
        Object.assign(window, { speechSynthesis: { speak, cancel: () => undefined } });
        return said;
    }

    it("does not pay for more when loading ahead fails", async () => {
        const said = phone();
        const end = read();
        await answer("One.");
        http.expectOne(request => request.body.input.text === "Two.").flush("", { status: 500, statusText: "Broken" });
        await settle();
        await endLine();
        expect(await end).toBe("finished");
        expect(said).toEqual(["", "Two.", "Three."]);
        http.verify();
        delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    });

    it("does not pay for more when a recording cannot be played", async () => {
        phone();
        const end = read();
        await answer("One.");
        await answer("Two.");
        player.onerror?.(new Event("error"));
        expect(await end).toBe("finished");
        http.verify();
        delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    });

    it("uses the voice of the phone when the worker fails", async () => {
        const said = phone();
        const end = read();
        http.expectOne(() => true).flush("", { status: 500, statusText: "Broken" });
        expect(await end).toBe("finished");
        expect(said).toEqual(["", ...lines]);
        expect(spoken).toEqual([0, 1, 2]);
        delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    });
});
