export const styles = `
/* The Window | pigments, far to near */
[data-scene="astra"] {
    --as-high: #394461;
    --as-silk: #714961;
    --as-west: #8b455a;
    --as-low: #ff9759;
    --as-ray: #ffca71;
    --as-cloud: #f67e53;
    --as-cloudlip: #ffd583;
    --as-peak: #d96650;
    --as-far: #aa4850;
    --as-gate: #793745;
    --as-band: #aa4542;
    --as-ledges: #d96242;
    --as-cap: #ffb153;
    --as-haze: #e98856;
    --as-ridge: #79394d;
    --as-blue: #503148;
    --as-middle: #33293c;
    --as-sage: #304a4c;
    --as-prick: #457164;
    --as-skyedge: #ffb653;
    --as-skin: #173039;
    --as-spine: #0e202e;
    --as-ink: #0c1a28;
    --as-land: #2c2938;
    --as-sand: #443341;
    --as-rock: #64424a;
    --as-cold: #2b4046;
    --as-fan: #39605b;
    --as-point: #679581;
    --as-bloom: #f77456;
    --as-light: 0.48;
}
[data-scene="astra"][data-time="lilac"] {
    --as-high: #202044;
    --as-silk: #40336b;
    --as-west: #68417e;
    --as-low: #b975af;
    --as-ray: #ffad98;
    --as-cloud: #b05b83;
    --as-cloudlip: #ff9e7c;
    --as-peak: #bc5978;
    --as-far: #884366;
    --as-gate: #533157;
    --as-band: #703760;
    --as-ledges: #a04a68;
    --as-cap: #ed796f;
    --as-haze: #b96174;
    --as-ridge: #54345c;
    --as-blue: #362a4d;
    --as-middle: #21233e;
    --as-sage: #234250;
    --as-prick: #346575;
    --as-skyedge: #f4856b;
    --as-skin: #132737;
    --as-spine: #101932;
    --as-ink: #091629;
    --as-land: #232439;
    --as-sand: #362c42;
    --as-rock: #54374c;
    --as-cold: #22344b;
    --as-fan: #2a525b;
    --as-point: #588887;
    --as-bloom: #f16975;
    --as-light: 0.82;
}
[data-scene="astra"][data-time="moon"] {
    --as-high: #101731;
    --as-silk: #182e56;
    --as-west: #22538c;
    --as-low: #274f85;
    --as-ray: #77c7d7;
    --as-cloud: #376c99;
    --as-cloudlip: #75bcdb;
    --as-peak: #397298;
    --as-far: #29527b;
    --as-gate: #1e3155;
    --as-band: #294673;
    --as-ledges: #2e6591;
    --as-cap: #72c2cd;
    --as-haze: #46799a;
    --as-ridge: #233d5c;
    --as-blue: #192d4a;
    --as-middle: #112338;
    --as-sage: #183c46;
    --as-prick: #215566;
    --as-skyedge: #61bcc2;
    --as-skin: #0d2431;
    --as-spine: #091829;
    --as-ink: #081522;
    --as-land: #182539;
    --as-sand: #272d40;
    --as-rock: #39394a;
    --as-cold: #192e43;
    --as-fan: #18454c;
    --as-point: #397374;
    --as-bloom: #eb5466;
    --as-light: 0.97;
}
[data-scene="astra"][data-time="hush"] {
    --as-high: #0a1023;
    --as-silk: #191831;
    --as-west: #382341;
    --as-low: #733254;
    --as-ray: #bf5262;
    --as-cloud: #502646;
    --as-cloudlip: #9f4159;
    --as-peak: #62294d;
    --as-far: #482242;
    --as-gate: #201a35;
    --as-band: #362040;
    --as-ledges: #542448;
    --as-cap: #c94259;
    --as-haze: #873857;
    --as-ridge: #331d36;
    --as-blue: #24192f;
    --as-middle: #15172a;
    --as-sage: #20263c;
    --as-prick: #37344c;
    --as-skyedge: #ca535c;
    --as-skin: #141a29;
    --as-spine: #0e1321;
    --as-ink: #080f1c;
    --as-land: #181a2b;
    --as-sand: #241f32;
    --as-rock: #3d293b;
    --as-cold: #201e32;
    --as-fan: #27273c;
    --as-point: #483951;
    --as-bloom: #c03b4a;
    --as-light: 1;
}
[data-scene="astra"][data-time="flower"] {
    --as-high: #11213e;
    --as-silk: #153558;
    --as-west: #166179;
    --as-low: #208392;
    --as-ray: #92dfc1;
    --as-cloud: #258487;
    --as-cloudlip: #88dcb8;
    --as-peak: #409b9a;
    --as-far: #286f83;
    --as-gate: #203b5a;
    --as-band: #29556c;
    --as-ledges: #287887;
    --as-cap: #8be4c1;
    --as-haze: #4d9f9e;
    --as-ridge: #254662;
    --as-blue: #193148;
    --as-middle: #10283c;
    --as-sage: #134853;
    --as-prick: #1f736b;
    --as-skyedge: #86ecc3;
    --as-skin: #0c2d35;
    --as-spine: #0a1c2a;
    --as-ink: #081826;
    --as-land: #1d2739;
    --as-sand: #2d2d3e;
    --as-rock: #424152;
    --as-cold: #1c3948;
    --as-fan: #185357;
    --as-point: #42a385;
    --as-bloom: #ff7777;
    --as-light: 0.93;
}
[data-scene="astra"] .as-day,
[data-scene="astra"] .as-twilight,
[data-scene="astra"] .as-night,
[data-scene="astra"] .as-eclipse,
[data-scene="astra"] .as-flowers {
    opacity: 0;
}
[data-scene="astra"][data-time="gold"] .as-day,
[data-scene="astra"][data-time="lilac"] .as-twilight,
[data-scene="astra"][data-time="moon"] .as-night,
[data-scene="astra"][data-time="hush"] .as-eclipse,
[data-scene="astra"][data-time="flower"] .as-flowers {
    opacity: 1;
}
[data-scene="astra"][data-time="lilac"] .as-stratus {
    transform: translateX(-22px);
}
[data-scene="astra"][data-time="moon"] .as-stratus {
    transform: translateX(42px) translateY(28px);
}
[data-scene="astra"][data-time="hush"] .as-stratus {
    transform: translateX(29px) translateY(14px);
}
[data-scene="astra"][data-time="flower"] .as-stratus {
    transform: translateX(91px) translateY(13px);
}
[data-scene="astra"] .as-warm {
    position: absolute;
    inset: 0;
    opacity: var(--as-light);
    transition: opacity 4s ease;
}
[data-scene="astra"] .as-warm > svg {
    position: absolute;
    overflow: visible;
}
[data-scene="astra"] .as-orbs > g {
    transform: translate(12px, 55px);
    transition:
        transform 2.8s ease-in,
        opacity 1.2s 1.5s;
}
[data-scene="astra"][data-time="gold"] .as-orbs .as-day,
[data-scene="astra"][data-time="lilac"] .as-orbs .as-twilight,
[data-scene="astra"][data-time="moon"] .as-orbs .as-night,
[data-scene="astra"][data-time="flower"] .as-orbs .as-flowers {
    transform: none;
    transition:
        transform 4.25s 1.5s cubic-bezier(0.36, 0.03, 0.26, 1),
        opacity 1.2s 1.6s;
}
[data-scene="astra"] .as-orbs .as-eclipse {
    transform: translate(-9px, 1px);
    transition:
        opacity 2s 0.75s,
        transform 4.1s 1s;
}
[data-scene="astra"][data-time="hush"] .as-orbs .as-eclipse {
    transform: none;
}
[data-scene="astra"][data-time="hush"] .as-orbs .as-night {
    transform: translate(9px, -1px);
    transition:
        transform 4.1s 1s,
        opacity 2s 0.75s;
}
[data-scene="astra"] .as-umbra {
    transform: scale(0.06);
    transition: transform 2.5s ease;
}
[data-scene="astra"][data-time="hush"] .as-umbra {
    transform: scale(1);
    transition: transform 3s 1.6s;
}
[data-scene="astra"] .as-stratus {
    transition: transform 5.85s ease;
}
[data-scene="astra"][data-time="gold"] .as-eyes,
[data-scene="astra"][data-time="flower"] .as-eyes {
    opacity: 0;
}
[data-scene="astra"][data-time="hush"] :is(.as-owl, .as-feet) {
    opacity: 0;
}
[data-scene="astra"] .as-away :is(.as-owl, .as-feet) {
    visibility: hidden;
}
[data-scene="astra"] :is(.as-glint, .as-lick) {
    opacity: calc(var(--as-light) * (0.22 * var(--fire, 1) + 0.23 * var(--flick, 1)));
    will-change: opacity;
}
[data-scene="astra"] .as-shelter {
    display: none;
}
@media (max-height: 31rem) and (orientation: landscape) {
    [data-scene="astra"][data-view="camp"] .as-shelter {
        display: block;
    }
}
[data-scene="astra"] .as-lepus {
    opacity: 0;
    transition: opacity 1.1s;
}
[data-scene="astra"] .as-shape {
    opacity: 0;
    transform: translate(-21px, 5px);
    transition: opacity 0.6s;
}
@media (min-height: 720px) {
    [data-scene="astra"][data-view="sky"][data-time="flower"] .as-lepus {
        opacity: 1;
        transition: opacity 1.9s 0.8s ease;
    }
    [data-scene="astra"][data-view="sky"][data-time="flower"] .as-shape {
        opacity: 1;
        transform: none;
        transition:
            opacity 2s 2.3s,
            transform 2.9s 1.8s ease-out;
    }
    [data-scene="astra"][data-view="sky"][data-time="flower"] .as-lights {
        animation: as-glimmer 6.4s 3.8s ease-in-out infinite;
    }
}
@keyframes as-glimmer {
    0%,
    36%,
    57%,
    100% {
        opacity: 1;
    }
    19% {
        opacity: 0.55;
    }
    48% {
        opacity: 0.77;
    }
}
[data-scene="astra"] .as-plane .as-roof {
    transition:
        transform 1.2s cubic-bezier(0.3, 0.9, 0.25, 1),
        opacity 1.35s;
}
[data-scene="astra"] .as-rim {
    transition: opacity 0.5s;
}
[data-scene="astra"] .as-owl {
    transition:
        opacity 1.8s 1.2s,
        transform 2.1s 0.75s;
}
[data-scene="astra"] :is(.as-feet, .as-eyes) {
    transition: opacity 0.55s 2s;
}
[data-scene="astra"][data-time="hush"] .as-owl {
    transform: translateY(7px) scale(0.5);
}
[data-scene="astra"] .as-frond {
    transform-origin: 0 -51px;
}
@media (min-width: 540px) {
    [data-scene="astra"] .as-frond {
        animation: as-sway 8s ease-in-out infinite;
    }
}
@keyframes as-sway {
    0%,
    64%,
    100% {
        transform: rotate(-2deg);
    }
    18% {
        transform: rotate(5deg);
    }
    25%,
    46% {
        transform: rotate(2deg);
    }
    32% {
        transform: rotate(6deg);
    }
    83% {
        transform: rotate(1deg);
    }
}
[data-scene="astra"] :is(.as-window, .as-roof, .as-left, .as-right, .as-row, .as-rise) {
    transition: transform 1.2s cubic-bezier(0.3, 0.9, 0.25, 1);
}
[data-scene="astra"].jump :is(.as-window, .as-roof, .as-left, .as-right, .as-row) {
    transition: none;
}
`;
