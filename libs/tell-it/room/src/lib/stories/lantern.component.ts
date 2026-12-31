import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { LOOKS } from "@tell-it/campfire";

@Component({
    selector: "tell-it-lantern",
    template: `
        <svg viewBox="0 0 100 122" aria-hidden="true">
            <path
                d="M50 4 C76 4 90 14 92 34 C94 62 84 88 76 104 C60 111 40 111 24 104 C16 88 6 62 8 34 C10 14 24 4 50 4Z"
                [attr.fill]="colors().color" />
            <path
                d="M50 40 C70 40 78 62 72 105 C58 110 42 110 28 105 C22 62 30 40 50 40Z"
                fill="#ffe3a0"
                opacity=".85" />
            <path
                d="M50 4 C66 4 74 14 75 34 C77 62 70 88 66 107 M50 4 C34 4 26 14 25 34 C23 62 30 88 34 107"
                fill="none"
                [attr.stroke]="colors().shade"
                stroke-width="1.8"
                opacity=".5" />
            <ellipse cx="50" cy="105" rx="26.5" ry="5.5" [attr.fill]="colors().shade" />
            <text
                x="50"
                y="82"
                text-anchor="middle"
                font-size="42"
                font-weight="800"
                fill="#16252c"
                font-family="Bricolage Grotesque, sans-serif">
                {{ letter() }}
            </text>
        </svg>
    `,
    host: { class: "contents" },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LanternComponent {
    readonly look = input.required<number>();
    readonly letter = input.required<string>();
    protected readonly colors = computed(() => LOOKS[this.look() % LOOKS.length]);
}
