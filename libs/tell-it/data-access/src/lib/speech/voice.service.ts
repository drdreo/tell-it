import { HttpClient } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { firstValueFrom, timeout } from "rxjs";

const WORKER_URL = "https://tts.drdreo.workers.dev";
const LONGEST_WAIT = 15_000;
const VOICE = { languageCode: "en-GB", name: "en-GB-Chirp3-HD-Achernar" };
const AUDIO = { audioEncoding: "LINEAR16", pitch: 0, speakingRate: 1 };

/** Recordings of the AI voice. Every line is paid for, so it is only asked for once */
@Injectable({ providedIn: "root" })
export class Voice {
    private readonly http = inject(HttpClient);
    private readonly requests = new Map<string, Promise<Blob>>();
    private readonly recordings = signal<ReadonlyMap<string, Blob>>(new Map());

    record(line: string): Promise<Blob> {
        let request = this.requests.get(line);
        if (!request) {
            request = this.ask(line);
            this.requests.set(line, request);
            request.then(
                blob => this.recordings.update(all => new Map(all).set(line, blob)),
                () => this.requests.delete(line)
            );
        }
        return request;
    }

    /** null until every line is recorded */
    recordingsOf(lines: readonly string[]): Blob[] | null {
        const recordings = lines.map(line => this.recordings().get(line)).filter(blob => blob !== undefined);
        return lines.length > 0 && recordings.length === lines.length ? recordings : null;
    }

    private async ask(line: string): Promise<Blob> {
        const body = { audioConfig: AUDIO, input: { text: line }, voice: VOICE };
        const answer$ = this.http.post<{ audioContent?: string }>(WORKER_URL, body).pipe(timeout(LONGEST_WAIT));
        const { audioContent } = await firstValueFrom(answer$);
        if (!audioContent) {
            throw new Error("The answer has no audio");
        }
        // LINEAR16 comes with a WAV header
        return new Blob([Uint8Array.from(atob(audioContent), byte => byte.charCodeAt(0))], { type: "audio/wav" });
    }
}
