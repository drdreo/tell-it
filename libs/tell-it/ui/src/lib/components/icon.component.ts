import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export type IconName = "go" | "left" | "voice" | "stop" | "close" | "done";

const PATHS: Record<IconName, string> = {
    go: "M4 12h15M13 6l6 6-6 6",
    left: "M20 12H5M11 6l-6 6 6 6",
    voice: "M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
    stop: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
    close: "M6 6l12 12M18 6L6 18",
    done: "M5 12.5l5 5L19 7"
};

@Component({
    selector: "tell-it-icon",
    template: `
        <svg
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            [class.go]="name() === 'go'"
            [attr.fill]="name() === 'stop' ? 'currentColor' : 'none'"
            [attr.stroke-width]="name() === 'go' ? 3 : 2.6">
            <path [attr.d]="paths[name()]" />
        </svg>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IconComponent {
    readonly name = input.required<IconName>();
    protected readonly paths = PATHS;
}
