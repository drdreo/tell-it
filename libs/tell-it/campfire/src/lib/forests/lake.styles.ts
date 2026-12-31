export const styles = `
/* The mirror lake. Flat cut paper; colours change in steps, like sheets that are exchanged one after the other. */
[data-scene="lake"] .layer[class*="lk-"] > svg {
    overflow: hidden;
}
[data-scene="lake"] :is(#back, #floor, #fore) path {
    transition: color 3.6s steps(7);
}
[data-scene="lake"] #back .lk-sky path {
    transition-duration: 2.4s;
    transition-timing-function: steps(5);
}
[data-scene="lake"] #back :is(.lk-m2, .lk-m3, .lk-shore, .lk-trees) path {
    transition-delay: 0.7s;
}
[data-scene="lake"] #floor path {
    transition-delay: 1.5s;
}
[data-scene="lake"] #fore path {
    transition-delay: 2s;
}
[data-scene="lake"] .lk-starfield {
    --k: 4px;
}
[data-scene="lake"] .lk-stage {
    --k: -2px;
}
[data-scene="lake"] .lk-m1 {
    --k: -6px;
}
[data-scene="lake"] .lk-m2 {
    --k: -10px;
}
[data-scene="lake"] .lk-m3 {
    --k: -15px;
}
[data-scene="lake"] :is(.lk-water, .lk-shore, .lk-island) {
    --k: -20px;
}
[data-scene="lake"] .lk-mist {
    --k: -23px;
}
[data-scene="lake"] .lk-trees {
    --k: -26px;
}
[data-scene="lake"] .lk-front {
    --k: -60px;
}
/* a small phone shows the camp smaller, so the land behind it steps back too */
[data-scene="lake"] #back > .layer > * {
    scale: var(--lk-k, 1);
    transition: scale 1.2s cubic-bezier(0.3, 0.9, 0.25, 1);
}
[data-scene="lake"].jump #back > .layer > * {
    transition: none;
}
[data-scene="lake"] #back > .lk-island > div {
    transform-origin: 1000px 0;
}
/* sky */
[data-scene="lake"] #back .layer > :is(.lk-stars, .lk-way) {
    opacity: 0;
    transition: opacity 2.5s steps(6);
}
[data-scene="lake"] #back .layer > .lk-s1 {
    transition-delay: 1.2s;
}
[data-scene="lake"] #back .layer > .lk-s2 {
    transition-delay: 2.4s;
}
[data-scene="lake"] #back .layer > .lk-way {
    transition-delay: 3s;
}
[data-scene="lake"][data-time="dusk"] #back .layer > .lk-s0 {
    opacity: 0.8;
}
[data-scene="lake"]:is([data-time="night"], [data-time="lights"]) #back .layer > :is(.lk-stars, .lk-way) {
    opacity: 1;
}
[data-scene="lake"]:is([data-time="night"], [data-time="lights"]) .lk-s1 {
    animation: lk-twinkle 3.7s 4s steps(1) infinite;
}
[data-scene="lake"]:is([data-time="night"], [data-time="lights"]) .lk-s2 {
    animation: lk-twinkle 5.3s 5.1s steps(1) infinite;
}
@keyframes lk-twinkle {
    0%,
    100% {
        opacity: 1;
    }
    62% {
        opacity: 0.55;
    }
    70% {
        opacity: 1;
    }
    84% {
        opacity: 0.7;
    }
    90% {
        opacity: 1;
    }
}
[data-scene="lake"] #back .layer > .lk-moon {
    left: 1090px;
    top: -169px;
    transform-origin: -90px 169px;
    transform: translate(70px, 130px);
    transition:
        scale 1.2s,
        transform 6s cubic-bezier(0.3, 0.1, 0.3, 1);
}
[data-scene="lake"][data-time="gold"] #back .layer > .lk-moon {
    transform: translateY(120px);
}
[data-scene="lake"][data-time="dusk"] #back .layer > .lk-moon {
    transform: translateY(var(--lk-m, 0px));
}
[data-scene="lake"] #back .layer > .lk-sun {
    left: 1032px;
    top: -122px;
    transform-origin: -32px 122px;
    transform: translate(70px, 110px);
    transition:
        scale 1.2s,
        transform 6s cubic-bezier(0.4, 0, 0.6, 1);
}
[data-scene="lake"][data-time="gold"] #back .layer > .lk-sun {
    transform: none;
}
[data-scene="lake"] #back .layer > .lk-cloud {
    transform: translateX(var(--go)) scaleX(0.4);
    opacity: 0;
    transition:
        transform 6s cubic-bezier(0.5, 0, 0.3, 1),
        opacity 1.2s 3.6s;
}
[data-scene="lake"] .lk-left {
    --go: -240px;
}
[data-scene="lake"] .lk-right {
    --go: 260px;
}
[data-scene="lake"]:is([data-time="gold"], [data-time="dusk"]) #back .layer > .lk-cloud {
    transform: none;
    opacity: 1;
    transition-delay: 0s;
}
[data-scene="lake"] #back .lk-lamp {
    transition: opacity 0.3s 3s;
}
[data-scene="lake"][data-time="gold"] .lk-lamp {
    opacity: 0;
}
[data-scene="lake"] .lk-day {
    opacity: 0;
    transition: opacity 3s steps(6);
}
[data-scene="lake"][data-time="gold"] .lk-day {
    opacity: 1;
}
/* the island, which is an elk */
[data-scene="lake"] #back .lk-win {
    position: absolute;
    width: 240px;
    height: 200px;
    overflow: hidden;
    transform-origin: 50% 100%;
    transition: transform 2.2s cubic-bezier(0.3, 0, 0.2, 1);
}
[data-scene="lake"] .lk-win svg {
    overflow: visible;
    position: absolute;
    left: 0;
    top: 0;
}
[data-scene="lake"] .lk-body {
    transform: translateY(92px);
    transition: transform 5.4s 0.5s cubic-bezier(0.45, 0, 0.2, 1);
}
[data-scene="lake"] .lk-head {
    transform: translateY(96px);
    transition: transform 6s cubic-bezier(0.5, 0, 0.2, 1);
}
[data-scene="lake"][data-time="lights"] :is(.lk-body, .lk-head) {
    transform: none;
}
[data-scene="lake"][data-time="lights"] .lk-win {
    transform: translateX(var(--lk-dx, 0px)) scale(var(--lk-e, 1));
}
[data-scene="lake"] #back .lk-eyes {
    transform: scaleY(0);
    transform-origin: 0 -127.5px;
    transition: transform 0.5s;
}
[data-scene="lake"][data-time="lights"] #back .lk-eyes {
    transform: none;
    transition-delay: 4.6s;
    animation: lk-blink 6.1s 6s infinite;
}
@keyframes lk-blink {
    0%,
    94%,
    100% {
        transform: none;
    }
    97% {
        transform: scaleY(0.05);
    }
}
[data-scene="lake"] .lk-ears {
    transform-origin: 0 -137px;
}
[data-scene="lake"][data-time="lights"] .lk-ears {
    animation: lk-ear 7.7s 6s infinite;
}
@keyframes lk-ear {
    0%,
    70%,
    78%,
    100% {
        transform: none;
    }
    73% {
        transform: rotate(6deg);
    }
    76% {
        transform: rotate(-3deg);
    }
}
[data-scene="lake"] #back .lk-rim {
    opacity: 0;
    transition: opacity 2s 3s steps(4);
}
[data-scene="lake"][data-time="lights"] #back .lk-rim {
    opacity: 1;
}
[data-scene="lake"] .lk-rock {
    transition:
        transform 3s cubic-bezier(0.6, 0, 0.8, 0.5),
        opacity 0.1s 3s;
}
[data-scene="lake"][data-time="lights"] .lk-rock {
    transform: translateY(44px);
    opacity: 0;
}
/* the clearing */
[data-scene="lake"] :is(.lk-tree, .lk-limb) {
    animation: lk-gust 13s var(--d) ease-in-out infinite;
}
@keyframes lk-gust {
    0%,
    100% {
        transform: none;
    }
    22% {
        transform: rotate(calc(var(--a) * 0.3));
    }
    40% {
        transform: rotate(calc(var(--a) * -0.12));
    }
    52% {
        transform: rotate(var(--a)) skewX(calc(var(--a) * -0.6));
    }
    60% {
        transform: rotate(calc(var(--a) * 0.35));
    }
    67% {
        transform: rotate(calc(var(--a) * 0.85));
    }
    82% {
        transform: rotate(calc(var(--a) * -0.2));
    }
}
[data-scene="lake"] .lk-limb {
    animation-duration: 8.6s;
}
[data-scene="lake"] .lk-canoe {
    transform-origin: 50% 90%;
}
[data-scene="lake"] .lk-pool {
    left: -120px;
    top: 66px;
    transform-origin: 300px 180px;
    transition: scale 1s cubic-bezier(0.3, 1.2, 0.4, 1);
    scale: calc(0.74 + var(--fire, 1) * 0.26);
}
[data-scene="lake"] .lk-p2 {
    scale: calc(0.68 + var(--fire, 1) * 0.32);
}
[data-scene="lake"] .lk-p1 {
    scale: calc(0.6 + var(--fire, 1) * 0.4);
}
[data-scene="lake"] .lk-l2 {
    opacity: calc(var(--flick, 1) - 1);
}
[data-scene="lake"] #fore .lk-fern {
    top: 260px;
    animation: lk-fern 9s ease-in-out infinite alternate;
}
[data-scene="lake"] .lk-fl {
    left: calc(1000px - 50vw - 20px);
    transform-origin: 0 160px;
}
[data-scene="lake"] .lk-fr {
    left: calc(1000px + 50vw - 160px);
    transform-origin: 100% 160px;
}
[data-scene="lake"] #fore .lk-fr {
    animation-delay: -4s;
}
@keyframes lk-fern {
    from {
        transform: rotate(-1.2deg);
    }
    to {
        transform: rotate(1.6deg);
    }
}
@media (min-width: 44rem) {
    [data-scene="lake"] .lk-fern {
        scale: 1.6;
    }
}
@media (max-width: 43.99rem) {
    [data-scene="lake"] :is(#fore .lk-fern, .lk-limb:nth-of-type(even)) {
        animation: none;
    }
}
@media (prefers-reduced-motion: reduce) {
    [data-scene="lake"] :is(#back, #floor, #fore) * {
        animation: none !important;
    }
}
`;
