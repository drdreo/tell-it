import { setupZonelessTestEnv } from "jest-preset-angular/setup-env/zoneless";
import { Blob as NodeBlob } from "node:buffer";
import { TextEncoder } from "node:util";

// jsdom does not have them, or only a part of them
Object.assign(globalThis, { TextEncoder, Blob: NodeBlob });

setupZonelessTestEnv();
