import { inject, Injectable, signal } from "@angular/core";
import { Voice } from "./voice.service";
import { joinWavs } from "./wav";

/** Two silent samples. Playing it inside a tap allows the same element to play the lines later */
const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA";

/** How reading aloud ended. unable: neither the AI voice nor the phone could speak */
export type SpeechEnd = "finished" | "stopped" | "unable";

/** Reads a story aloud, line by line */
@Injectable({ providedIn: "root" })
export class Speech {
    private readonly voice = inject(Voice);
    private readonly player = new Audio();
    private run = 0;
    private runWithoutWorker = 0;
    private endLine: (() => void) | undefined;
    private readonly speaking = signal(false);

    readonly isSpeaking = this.speaking.asReadonly();

    /** Call it directly in a tap, or phones stay silent. onLine: this line is spoken now */
    async read(lines: readonly string[], onLine: (index: number) => void): Promise<SpeechEnd> {
        this.stop();
        const run = ++this.run;
        this.speaking.set(true);
        this.unlock();
        for (let i = 0; i < lines.length; i++) {
            const recording = await this.recordingOf(lines[i], run);
            if (run !== this.run) {
                return "stopped";
            }
            if (recording && i + 1 < lines.length) {
                void this.recordingOf(lines[i + 1], run);
            }
            onLine(i);
            const wasSpoken = await this.speak(lines[i], recording, run);
            if (run !== this.run) {
                return "stopped";
            }
            if (!wasSpoken) {
                this.stop();
                return "unable";
            }
        }
        this.stop();
        return "finished";
    }

    stop(): void {
        this.run++;
        if (this.speaking()) {
            // The first use of the phone's voice can block the browser for seconds, even to cancel nothing
            this.phone?.cancel();
        }
        this.speaking.set(false);
        this.player.pause();
        this.endLine?.();
        this.endLine = undefined;
    }

    canSave(lines: readonly string[]): boolean {
        return this.voice.recordingsOf(lines) !== null;
    }

    async save(lines: readonly string[], fileName: string): Promise<boolean> {
        const file = await joinWavs(this.voice.recordingsOf(lines) ?? []);
        if (!file) {
            return false;
        }
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = fileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        return true;
    }

    /** After the first failure the phone reads the rest: two voices in one story would be odd, and every try costs */
    private async recordingOf(line: string, run: number): Promise<Blob | null> {
        if (this.runWithoutWorker === run) {
            return null;
        }
        try {
            return await this.voice.record(line);
        } catch {
            this.giveUpWorker(run);
            return null;
        }
    }

    private giveUpWorker(run: number): void {
        if (run === this.run) {
            this.runWithoutWorker = run;
        }
    }

    private async speak(line: string, recording: Blob | null, run: number): Promise<boolean> {
        const wasPlayed = recording !== null && (await this.play(recording));
        if (!wasPlayed) {
            this.giveUpWorker(run);
        }
        return wasPlayed || (run === this.run && (await this.speakWithPhone(line)));
    }

    private get phone(): SpeechSynthesis | undefined {
        return "speechSynthesis" in window ? window.speechSynthesis : undefined;
    }

    private unlock(): void {
        this.player.src = SILENCE;
        this.player.play().catch(() => undefined);
        this.phone?.speak(new SpeechSynthesisUtterance(""));
    }

    private async play(recording: Blob): Promise<boolean> {
        const url = URL.createObjectURL(recording);
        const ended = new Promise<boolean>(resolve => {
            this.endLine = () => resolve(true);
            this.player.onended = () => resolve(true);
            this.player.onerror = () => resolve(false);
        });
        this.player.src = url;
        try {
            await this.player.play();
            return await ended;
        } catch {
            return false;
        } finally {
            this.player.onended = this.player.onerror = null;
            URL.revokeObjectURL(url);
        }
    }

    private speakWithPhone(line: string): Promise<boolean> {
        const phone = this.phone;
        if (!phone) {
            return Promise.resolve(false);
        }
        return new Promise(resolve => {
            const utterance = new SpeechSynthesisUtterance(line);
            utterance.lang = navigator.language || "en";
            utterance.rate = 0.95;
            utterance.onend = () => resolve(true);
            utterance.onerror = () => resolve(false);
            this.endLine = () => resolve(true);
            phone.cancel();
            phone.speak(utterance);
        });
    }
}
