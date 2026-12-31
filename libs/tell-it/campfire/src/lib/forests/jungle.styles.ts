export const styles = `
/* The Sleeper. Tones: s sky, f far forest, r rock, t the stone giant, m leaves in the middle, n near leaves, b bark, w water, g ground, h and q firelight */
[data-scene="jungle"] [data-pal="heat"] {
    --s0: #2b6a5c;
    --s1: #4f8a6a;
    --s2: #5d8259;
    --s3: #d6bd6c;
    --s4: #f3d58c;
    --f1: #a9b26a;
    --f1b: #bcbf74;
    --f2: #6b9464;
    --f2b: #83a56c;
    --mist: #cfc98c;
    --r1: #1e4a47;
    --r2: #2c5f56;
    --r3: #447864;
    --r4: #86a076;
    --t0: #17332f;
    --t1: #2f544a;
    --t2: #48695a;
    --t3: #64806a;
    --t4: #869a78;
    --t5: #b9bd8a;
    --m0: #12382f;
    --m1: #1f5541;
    --m2: #3c7a4a;
    --m3: #7ba551;
    --n0: #0c2a27;
    --n1: #113832;
    --n2: #18493c;
    --n3: #2c6549;
    --rim: #86a84c;
    --b1: #26433a;
    --b2: #44604a;
    --b3: #7d8a5e;
    --w1: #1b4d4c;
    --w2: #3a7a6a;
    --w3: #a8c49a;
    --g1: #1b352b;
    --g2: #234234;
    --g3: #2f5240;
    --p1: #3d5f4c;
    --lit: 0.38;
    --sun: 0.82;
    --st: 0;
    --wy: 0;
    --ms: 0.8;
    --mi: 0;
}
[data-scene="jungle"] [data-pal="rain"] {
    --s0: #1d4a50;
    --s1: #2a5d61;
    --s2: #3b7173;
    --s3: #528685;
    --s4: #6d9d97;
    --f1: #4a7f7c;
    --f1b: #568b85;
    --f2: #2f6a66;
    --f2b: #3a766f;
    --mist: #86b0a6;
    --r1: #133b40;
    --r2: #1d4b4e;
    --r3: #2d605f;
    --r4: #4d8079;
    --t0: #10282d;
    --t1: #1e4145;
    --t2: #2f5555;
    --t3: #446b66;
    --t4: #5f867b;
    --t5: #8bada0;
    --m0: #0c2f30;
    --m1: #15483f;
    --m2: #256a50;
    --m3: #4c9468;
    --n0: #082226;
    --n1: #0d3032;
    --n2: #13413c;
    --n3: #26604f;
    --rim: #5a9a7c;
    --b1: #18353a;
    --b2: #2b4f4e;
    --b3: #54786e;
    --w1: #143f45;
    --w2: #2c666a;
    --w3: #9cc4bb;
    --g1: #10292c;
    --g2: #163536;
    --g3: #1f4542;
    --p1: #2c5552;
    --lit: 0.72;
    --sun: 0;
    --st: 0;
    --wy: 0;
    --ms: 0.35;
    --mi: 0;
}
[data-scene="jungle"] [data-pal="bloom"] {
    --s0: #0b1e3a;
    --s1: #0f2848;
    --s2: #143456;
    --s3: #1b4666;
    --s4: #295c74;
    --f1: #1c4660;
    --f1b: #235069;
    --f2: #133650;
    --f2b: #18405a;
    --mist: #38697d;
    --r1: #0a2236;
    --r2: #0f2d42;
    --r3: #173d52;
    --r4: #2b5b6c;
    --t0: #0a1a2a;
    --t1: #142f42;
    --t2: #1f4052;
    --t3: #305767;
    --t4: #45707b;
    --t5: #7199a0;
    --m0: #081f2f;
    --m1: #0d3040;
    --m2: #15484d;
    --m3: #2b6a5e;
    --n0: #061725;
    --n1: #082232;
    --n2: #0b303d;
    --n3: #18474f;
    --rim: #2f6a58;
    --b1: #0f273a;
    --b2: #1b3c4d;
    --b3: #385f69;
    --w1: #0b2940;
    --w2: #1a4a62;
    --w3: #8fbcca;
    --g1: #0a1d2b;
    --g2: #0e2735;
    --g3: #133440;
    --p1: #1d4250;
    --lit: 1;
    --sun: 0;
    --st: 1;
    --wy: 0;
    --ms: 0;
    --mi: 0;
}
[data-scene="jungle"] [data-pal="witching"] {
    --s0: #0d0d1a;
    --s1: #151224;
    --s2: #1f1930;
    --s3: #2e223d;
    --s4: #46304b;
    --f1: #251f36;
    --f1b: #2c253d;
    --f2: #161a2a;
    --f2b: #1a1f30;
    --mist: #35584f;
    --r1: #08141b;
    --r2: #0c1c23;
    --r3: #12282d;
    --r4: #22403f;
    --t0: #050c11;
    --t1: #0d1e22;
    --t2: #15292c;
    --t3: #203a3b;
    --t4: #2e4e4a;
    --t5: #4d7365;
    --m0: #071318;
    --m1: #0a1f20;
    --m2: #102f29;
    --m3: #1d4636;
    --n0: #050d11;
    --n1: #071519;
    --n2: #0a2020;
    --n3: #13332d;
    --rim: #1f4c42;
    --b1: #0b181e;
    --b2: #142a2c;
    --b3: #2a4743;
    --w1: #081a20;
    --w2: #123133;
    --w3: #6fb39a;
    --g1: #071317;
    --g2: #0a1a1d;
    --g3: #0f2525;
    --p1: #163230;
    --lit: 1;
    --sun: 0;
    --st: 0;
    --wy: 0;
    --ms: 0.8;
    --mi: 0.75;
}
[data-scene="jungle"] [data-pal="moonbow"] {
    --s0: #1a2458;
    --s1: #223469;
    --s2: #2d4a7c;
    --s3: #3f6a90;
    --s4: #64929c;
    --f1: #38708a;
    --f1b: #427d93;
    --f2: #255a74;
    --f2b: #2e6780;
    --mist: #7fb0b5;
    --r1: #14364f;
    --r2: #1b465e;
    --r3: #295b70;
    --r4: #4b8390;
    --t0: #10283a;
    --t1: #1f4759;
    --t2: #315f6b;
    --t3: #4a7b7f;
    --t4: #6a9a96;
    --t5: #a9cbb9;
    --m0: #0d2f41;
    --m1: #154752;
    --m2: #226660;
    --m3: #4a8e70;
    --n0: #091f31;
    --n1: #0c2b3e;
    --n2: #113c4a;
    --n3: #23595c;
    --rim: #3a7a66;
    --b1: #173a4b;
    --b2: #29555f;
    --b3: #51807b;
    --w1: #134663;
    --w2: #2a6c80;
    --w3: #bfe6dc;
    --g1: #0d2b38;
    --g2: #133846;
    --g3: #1c4a52;
    --p1: #28585c;
    --lit: 1;
    --sun: 0;
    --st: 1;
    --wy: 1;
    --ms: 0;
    --mi: 0;
}
[data-scene="jungle"] .ju-mist {
    fill: var(--mist);
}
[data-scene="jungle"] .ju-ln {
    fill: none;
    stroke-linecap: round;
}
[data-scene="jungle"] .ju-ln.ju-n3 {
    stroke: var(--n3);
    fill: none;
}
[data-scene="jungle"] .ju-ln.ju-t0 {
    stroke: var(--t0);
    fill: none;
}
[data-scene="jungle"] .ju-ln.ju-t1 {
    stroke: var(--t1);
    fill: none;
}
[data-scene="jungle"] .ju-ln.ju-m2 {
    stroke: var(--m2);
    fill: none;
}
/* firelight: always the same warm tones, the place decides how much of them one sees */
[data-scene="jungle"] .ju-lit {
    opacity: var(--lit);
}
[data-scene="jungle"] .ju-l2 {
    opacity: calc(0.35 + var(--flick, 1) * 0.32);
}
[data-scene="jungle"] .ju-h1 {
    fill: #b56a3c;
}
[data-scene="jungle"] .ju-h2 {
    fill: #ffb95e;
}
[data-scene="jungle"] .ju-q1 {
    fill: #4b3a2c;
}
[data-scene="jungle"] .ju-q1b {
    fill: #6a4a31;
}
[data-scene="jungle"] .ju-q2 {
    fill: #7c4a2b;
}
[data-scene="jungle"] .ju-q2b {
    fill: #a5632f;
}
[data-scene="jungle"] .ju-q3 {
    fill: #c47a36;
}
[data-scene="jungle"] .ju-q3b {
    fill: #e0964a;
}
[data-scene="jungle"] .ju-q4 {
    fill: #f7bd68;
}
[data-scene="jungle"] .ju-moon {
    position: absolute;
    left: 1006px;
    top: -178px;
    opacity: 0;
    transform: translateY(112px);
    transition:
        transform 5s ease-in,
        opacity 0s 5s;
}
[data-scene="jungle"] .ju-halo {
    transform: scale(0);
    transition: transform 1.4s;
}
[data-scene="jungle"]:is([data-time="bloom"], [data-time="moonbow"]) .ju-moon {
    opacity: 1;
    transform: none;
    transition:
        transform 6s cubic-bezier(0.3, 0.5, 0.3, 1),
        opacity 0s;
}
[data-scene="jungle"]:is([data-time="bloom"], [data-time="moonbow"]) .ju-halo {
    transform: none;
    transition: transform 3s 3.6s;
}
[data-scene="jungle"] .ju-lune1 {
    fill: #f3ecc9;
}
[data-scene="jungle"] .ju-mooncut {
    fill: #d3d3b4;
}
[data-scene="jungle"] .ju-halo1 {
    fill: #1f5363;
}
[data-scene="jungle"] .ju-halo2 {
    fill: #174558;
}
[data-scene="jungle"] .ju-star {
    fill: #dfeee0;
}
[data-scene="jungle"] .ju-way {
    fill: #1b3f68;
}
[data-scene="jungle"] .ju-way2 {
    fill: #2a5880;
}
[data-scene="jungle"] .ju-stars {
    opacity: var(--st);
}
[data-scene="jungle"] .ju-ways {
    opacity: var(--wy);
}
[data-scene="jungle"] .ju-glow3 {
    fill: #1c5a55;
}
[data-scene="jungle"] .ju-glow2 {
    fill: #7fdcb8;
}
[data-scene="jungle"] .ju-glow1 {
    fill: #e6ffd9;
}
[data-scene="jungle"] .ju-pupil {
    fill: #06222a;
}
[data-scene="jungle"] .ju-headat {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    transform: translate(868px, -52px) rotate(5deg) translate(-100px, -130px) scale(0.96);
}
[data-scene="jungle"] .ju-lid {
    transition: transform 3s ease-in-out;
}
[data-scene="jungle"][data-time="witching"] .ju-lid {
    transform: scaleY(0.22);
    transition-delay: 2.4s;
}
[data-scene="jungle"][data-time="witching"] .ju-e1 {
    transition-delay: 3.8s;
}
[data-scene="jungle"] .ju-iris {
    transition: transform 0.5s ease-in-out;
}
[data-scene="jungle"] .ju-happy {
    opacity: 0;
    transition: opacity 0.8s;
}
[data-scene="jungle"][data-time="moonbow"] .ju-happy {
    opacity: 1;
    transition: opacity 1.6s 2.8s;
}
[data-scene="jungle"] .ju-calmmouth {
    transition: opacity 0.6s;
}
[data-scene="jungle"][data-time="moonbow"] .ju-calmmouth {
    opacity: 0;
    transition: opacity 1.4s 2.8s;
}
[data-scene="jungle"] .ju-em2 {
    fill: #ffc873;
}
[data-scene="jungle"] .ju-eye1 {
    fill: #d9ee8c;
}
[data-scene="jungle"] .ju-eye2 {
    fill: #ffb35c;
}
[data-scene="jungle"] .ju-peek {
    transform: scaleY(0);
    transition: transform 0.5s;
}
[data-scene="jungle"][data-time="witching"] .ju-peek {
    transform: none;
    transition-delay: var(--d);
}
[data-scene="jungle"] .ju-last {
    transform: scaleY(0);
}
[data-scene="jungle"] .ju-fu1 {
    fill: #d8f7c4;
}
[data-scene="jungle"] .ju-fu2 {
    fill: #5fb99a;
}
[data-scene="jungle"] .ju-fu3 {
    fill: #2f7a70;
}
[data-scene="jungle"] .ju-fungi {
    opacity: 0.5;
}
[data-scene="jungle"] .ju-roof {
    position: absolute;
    top: 0;
    left: 50%;
    width: 2000px;
    margin-left: -1000px;
    transition: transform 1.6s cubic-bezier(0.3, 0.8, 0.25, 1);
}
[data-scene="jungle"] :is(.ju-z, .ju-roof, .ju-edge) svg {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    display: block;
}
[data-scene="jungle"]:is(body:has(#name) *) .ju-roof {
    transform: translateY(78px);
}
[data-scene="jungle"][data-view="sky"] .ju-roof {
    transform: translateY(-34px);
}
[data-scene="jungle"][data-view="write"] .ju-roof {
    transform: translateY(-40px);
}
[data-scene="jungle"] .ju-edge {
    position: absolute;
    left: 0;
    top: 58%;
}
[data-scene="jungle"] .ju-r {
    left: auto;
    right: 0;
}
@media (min-width: 44rem) {
    [data-scene="jungle"] .ju-edge {
        top: 50%;
        scale: 1.7;
    }
}
[data-scene="jungle"] .ju-water {
    position: absolute;
    left: 1051px;
    top: -314px;
    width: 140px;
    height: 400px;
}
[data-scene="jungle"] .ju-snake {
    position: absolute;
    left: 790px;
    top: -206px;
    width: 180px;
    height: 300px;
}
[data-scene="jungle"] .ju-cat {
    position: absolute;
    left: 1036px;
    top: -206px;
    width: 230px;
    height: 120px;
}
[data-scene="jungle"] .ju-air {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}
[data-scene="jungle"] .ju-em1 {
    fill: #ff9d38;
}
[data-scene="jungle"] .ju-pe1 {
    fill: #f4efda;
}
[data-scene="jungle"] .ju-pe2 {
    fill: #c9b3dc;
}
[data-scene="jungle"] .ju-pe3 {
    fill: #ffd98a;
}
[data-scene="jungle"] .ju-bud {
    fill: #8fb08a;
}
[data-scene="jungle"] .ju-petals {
    transform: scale(0) rotate(-70deg);
    transition: transform 1.6s cubic-bezier(0.3, 0.8, 0.3, 1.1) var(--d);
}
[data-scene="jungle"]:is([data-time="bloom"], [data-time="moonbow"]) .ju-petals {
    transform: none;
}
[data-scene="jungle"] .ju-band {
    opacity: 0;
    transition: opacity 1.6s var(--d);
}
[data-scene="jungle"][data-time="moonbow"] .ju-band {
    opacity: 1;
}
[data-scene="jungle"] .ju-bow0 {
    fill: #a98fa3;
}
[data-scene="jungle"] .ju-bow1 {
    fill: #c3aa9f;
}
[data-scene="jungle"] .ju-bow2 {
    fill: #c6cdb0;
}
[data-scene="jungle"] .ju-bow3 {
    fill: #86b7b4;
}
[data-scene="jungle"] .ju-bow4 {
    fill: #6c8fb9;
}
[data-scene="jungle"] {
    --z: 1;
}
@media (max-height: 790px) {
    [data-scene="jungle"] {
        --z: 0.92;
    }
}
@media (max-height: 700px) {
    [data-scene="jungle"] {
        --z: 0.84;
    }
}
@media (max-height: 610px) {
    [data-scene="jungle"] {
        --z: 0.75;
    }
}
@media (max-height: 480px) {
    [data-scene="jungle"] {
        --z: 0.68;
    }
}
@media (max-height: 380px) {
    [data-scene="jungle"] {
        --z: 0.54;
    }
}
@media (min-width: 95rem) and (min-height: 850px) {
    [data-scene="jungle"] {
        --z: 1.3;
    }
}
[data-scene="jungle"] .ju-z {
    left: 0;
    top: 0;
    width: 2000px;
    height: 0;
    transform-origin: 1000px 0;
    transform: translateX(calc(var(--px) * var(--k, 0px)));
    scale: var(--z);
    transition: scale 1.4s cubic-bezier(0.3, 0.8, 0.25, 1);
}
[data-scene="jungle"] .ju-z > .ju-mist2 {
    left: 1000px;
    opacity: var(--ms);
}
[data-scene="jungle"] .ju-mirror {
    opacity: var(--mi);
}
[data-scene="jungle"] .ju-sun1 {
    fill: #f1dd97;
}
[data-scene="jungle"] .ju-sun {
    opacity: var(--sun);
}
[data-scene="jungle"] .ju-edge {
    transition: transform 1.4s cubic-bezier(0.3, 0.8, 0.25, 1);
}
[data-scene="jungle"]:is([data-view="sky"], [data-view="write"]) .ju-edge {
    transform: translateY(46vh);
}
@media (max-height: 480px) {
    [data-scene="jungle"] .ju-roof {
        transform: translateY(-26px);
    }
    [data-scene="jungle"] .ju-edge {
        display: none;
    }
}
@media (max-height: 380px) {
    [data-scene="jungle"] .ju-roof {
        transform: translateY(-76px);
    }
}
@media (max-height: 700px) {
    [data-scene="jungle"][data-view="sky"] .ju-petals.ju-hi {
        transform: scale(0);
    }
} /* not behind the heading */
[data-scene="jungle"] .ju-old {
    position: absolute;
    left: 0;
    top: 0;
} /* the copy that fades lies exactly on the new one */
/* ---------- quiet motion ---------- */
[data-scene="jungle"] .ju-sw {
    position: absolute;
    left: 0;
    top: 0;
    width: 1px;
    height: 1px;
    will-change: transform;
    animation: ju-sway var(--t) ease-in-out var(--n) infinite alternate;
}
@keyframes ju-sway {
    0% {
        transform: rotate(calc(var(--a) * -0.7));
    }
    38% {
        transform: rotate(calc(var(--a) * 0.1));
    }
    56% {
        transform: rotate(calc(var(--a) * -0.2));
    }
    100% {
        transform: rotate(var(--a));
    }
}
[data-scene="jungle"] .ju-mist2 {
    animation: ju-creep var(--t) ease-in-out var(--n) infinite alternate;
}
@keyframes ju-creep {
    from {
        transform: translateX(-50px) scale(0.8, 1.3);
    }
    50% {
        transform: translateX(0) scale(1.15, 0.8);
    }
    to {
        transform: translateX(60px) scale(0.9, 1.5);
    }
}
[data-scene="jungle"] .ju-z > .ju-glint {
    position: absolute;
    animation: ju-glint var(--t) ease-in-out infinite alternate;
}
@keyframes ju-glint {
    from {
        transform: scale(0.55, 0.7);
        opacity: 0.25;
    }
    to {
        transform: scale(1.15, 1);
        opacity: 0.9;
    }
}
[data-scene="jungle"] .ju-cup {
    transform-origin: 940px -186px;
}
[data-scene="jungle"] .ju-fill {
    transform-origin: 1012px -154px;
    transform: scale(0);
}
[data-scene="jungle"] .ju-z > .ju-stream {
    left: -9px;
    top: 14px;
    transform-origin: 1042px -148px;
    transform: scaleY(0);
}
[data-scene="jungle"] .ju-drop {
    fill: #bfe3d6;
}
[data-scene="jungle"] .ju-print {
    opacity: 0;
}
[data-scene="jungle"] .ju-wet {
    fill: #1d1a1c;
}
[data-scene="jungle"] .ju-wetlit {
    fill: #8fe0bf;
}
@media (prefers-reduced-motion: reduce) {
    [data-scene="jungle"] * {
        animation: none !important;
    }
}
[data-scene="jungle"][data-time="witching"] .ju-lid[style*="scaleY"] {
    transition: transform 0.16s ease-in !important;
}
[data-scene="jungle"] .ju-lid[style=""] {
    transition: transform 0.3s ease-out;
    transition-delay: 0s !important;
}
/* the first page has more words: the roof hangs lower there, the world stands a little further away */
[data-scene="jungle"]:is(body:has(#name) *) {
    --z: 0.8;
}
@media (max-height: 790px) {
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 0.72;
    }
}
@media (max-height: 700px) {
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 0.62;
    }
}
@media (max-height: 610px) {
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 0.5;
    }
    [data-scene="jungle"]:is(body:has(#name) *) .ju-roof {
        transform: translateY(47px);
    }
}
@media (max-height: 480px) {
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 0.44;
    }
    [data-scene="jungle"]:is(body:has(#name) *) .ju-roof {
        transform: translateY(24px);
    }
}
@media (max-height: 380px) {
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 0.54;
    }
    [data-scene="jungle"]:is(body:has(#name) *) .ju-roof {
        transform: translateY(-76px);
    }
}
@media (min-width: 950px) {
    [data-scene="jungle"],
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 1;
    }
}
@media (min-width: 95rem) and (min-height: 850px) {
    [data-scene="jungle"],
    [data-scene="jungle"]:is(body:has(#name) *) {
        --z: 1.3;
    }
}
@media (max-width: 340px) and (min-height: 481px) {
    [data-scene="jungle"][data-view="camp"]:not(:is(body:has(#name) *)) .ju-roof {
        transform: translateY(16px);
    }
}
`;
