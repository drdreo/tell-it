export const styles = `
/* ---------- colours of the five hours ---------- */
[data-scene="oldwood"] {
    --ow-sky: #7a7038;
    --ow-glow1: #cdb45f;
    --ow-glow2: #e6cb76;
    --ow-glow3: #fbe8a4;
    --ow-t1: #9c9550;
    --ow-c1: #5d713f;
    --ow-t2: #5f6f42;
    --ow-c2: #33502f;
    --ow-beech: #45523d;
    --ow-bd: #2f3f33;
    --ow-bl: #5e6749;
    --ow-bh: #18261f;
    --ow-oak: #2b3429;
    --ow-oakd: #1c2620;
    --ow-oakl: #414a34;
    --ow-lf1: #1b3325;
    --ow-lf2: #2b4a2d;
    --ow-g1: #26382a;
    --ow-g2: #3c5030;
    --ow-g3: #4c4a2c;
    --ow-moon: #f4e2a0;
    --ow-hill: #b3a45a;
    --ow-hutw: #7d6f3d;
    --ow-win: #ffe9a8;
    --ow-floor2: #7d8450;
    --ow-dark: #1f2d24;
    --ow-root: #2f3a2c;
    --ow-rootd: #212c24;
    --ow-r3: #4d5038;
    --ow-r4: #7a6c44;
    --ow-p1: #26382a;
    --ow-p2: #33402c;
    --ow-p3: #3f452e;
    --ow-p4: #4f4a30;
    --ow-pl1: #5a5a38;
    --ow-pl2: #6d6038;
    --ow-ro1: #192f22;
    --ow-ro2: #23402a;
    --ow-r5: #6b5f3e;
}
[data-scene="oldwood"][data-time="owl"] {
    --ow-sky: #6d4452;
    --ow-glow1: #a8564f;
    --ow-glow2: #d9785a;
    --ow-glow3: #f0a869;
    --ow-t1: #8d4a50;
    --ow-c1: #553a4c;
    --ow-t2: #573a4b;
    --ow-c2: #352f41;
    --ow-beech: #36384a;
    --ow-bd: #262b3b;
    --ow-bl: #494659;
    --ow-bh: #141a27;
    --ow-oak: #1f2734;
    --ow-oakd: #141b27;
    --ow-oakl: #30344a;
    --ow-lf1: #14202b;
    --ow-lf2: #1e2d38;
    --ow-g1: #1a2832;
    --ow-g2: #24333c;
    --ow-g3: #33343f;
    --ow-moon: #e9a57a;
    --ow-hill: #9a5250;
    --ow-hutw: #5e3a45;
    --ow-win: #ffcf7a;
    --ow-floor2: #6b4250;
    --ow-dark: #121c25;
    --ow-root: #212a36;
    --ow-rootd: #151e29;
    --ow-r3: #4e3a3c;
    --ow-r4: #96583c;
    --ow-p1: #232c35;
    --ow-p2: #33303a;
    --ow-p3: #4a3a3a;
    --ow-p4: #6b4a3a;
    --ow-pl1: #5c4640;
    --ow-pl2: #8a5a40;
    --ow-ro1: #141d28;
    --ow-ro2: #1e2a36;
    --ow-r5: #7a4b3a;
}
[data-scene="oldwood"][data-time="night"] {
    --ow-sky: #17424b;
    --ow-glow1: #1c4c55;
    --ow-glow2: #235b61;
    --ow-glow3: #2f7072;
    --ow-t1: #17424b;
    --ow-c1: #103641;
    --ow-t2: #0f313c;
    --ow-c2: #0b2833;
    --ow-beech: #123039;
    --ow-bd: #0b232c;
    --ow-bl: #1f454d;
    --ow-bh: #051218;
    --ow-oak: #0c222b;
    --ow-oakd: #07171f;
    --ow-oakl: #15343c;
    --ow-lf1: #071820;
    --ow-lf2: #0d2730;
    --ow-g1: #0b222a;
    --ow-g2: #113039;
    --ow-g3: #1b3236;
    --ow-moon: #cfe0cf;
    --ow-hill: #1b4b54;
    --ow-hutw: #0d2a34;
    --ow-win: #ffcb60;
    --ow-floor2: #14404a;
    --ow-dark: #06141b;
    --ow-root: #10262d;
    --ow-rootd: #0a1a21;
    --ow-r3: #5a3827;
    --ow-r4: #c9743a;
    --ow-p1: #1a282b;
    --ow-p2: #392c26;
    --ow-p3: #6a412a;
    --ow-p4: #a5602f;
    --ow-pl1: #5e3e2a;
    --ow-pl2: #b06a34;
    --ow-ro1: #06151c;
    --ow-ro2: #0c2630;
    --ow-r5: #8f5630;
}
[data-scene="oldwood"][data-time="witching"] {
    --ow-sky: #2a2548;
    --ow-glow1: #262244;
    --ow-glow2: #332c55;
    --ow-glow3: #453a69;
    --ow-t1: #231f3e;
    --ow-c1: #1a1732;
    --ow-t2: #17152d;
    --ow-c2: #121126;
    --ow-beech: #1a1a30;
    --ow-bd: #10101f;
    --ow-bl: #2c2944;
    --ow-bh: #06070f;
    --ow-oak: #11121f;
    --ow-oakd: #090a14;
    --ow-oakl: #20203a;
    --ow-lf1: #090b17;
    --ow-lf2: #131428;
    --ow-g1: #0e111d;
    --ow-g2: #171a2b;
    --ow-g3: #222034;
    --ow-moon: #d9c9e0;
    --ow-hill: #241f40;
    --ow-hutw: #0f0e1f;
    --ow-win: #ff9d38;
    --ow-floor2: #1c1935;
    --ow-dark: #06070f;
    --ow-root: #171626;
    --ow-rootd: #0c0c18;
    --ow-r3: #5e2d28;
    --ow-r4: #d0602f;
    --ow-p1: #1b1822;
    --ow-p2: #3b2224;
    --ow-p3: #73352a;
    --ow-p4: #b2522d;
    --ow-pl1: #5c2f2a;
    --ow-pl2: #b85a30;
    --ow-ro1: #090a15;
    --ow-ro2: #15152a;
    --ow-r5: #8a4029;
}
[data-scene="oldwood"][data-time="cock"] {
    --ow-sky: #a8605a;
    --ow-glow1: #e39a72;
    --ow-glow2: #f6bf87;
    --ow-glow3: #ffe6b4;
    --ow-t1: #c98a72;
    --ow-c1: #96605a;
    --ow-t2: #8a6a70;
    --ow-c2: #74555a;
    --ow-beech: #6b6964;
    --ow-bd: #4d5355;
    --ow-bl: #a08c7c;
    --ow-bh: #22303a;
    --ow-oak: #36463f;
    --ow-oakd: #22332f;
    --ow-oakl: #707557;
    --ow-lf1: #243c34;
    --ow-lf2: #5f5c38;
    --ow-g1: #30483a;
    --ow-g2: #4a6044;
    --ow-g3: #8a6a40;
    --ow-moon: #ffe9c4;
    --ow-hill: #d99a7a;
    --ow-hutw: #6b5358;
    --ow-win: #ffd98c;
    --ow-floor2: #a87a74;
    --ow-dark: #1e3231;
    --ow-root: #40504a;
    --ow-rootd: #2b3b35;
    --ow-r3: #86745a;
    --ow-r4: #d8a566;
    --ow-p1: #3c5240;
    --ow-p2: #56603f;
    --ow-p3: #7a7044;
    --ow-p4: #a07a42;
    --ow-pl1: #7a6a48;
    --ow-pl2: #a8824c;
    --ow-ro1: #1e322f;
    --ow-ro2: #33483a;
    --ow-r5: #a98a5e;
}
[data-scene="oldwood"]
    :is(
        .ow-sky,
        .ow-glow1,
        .ow-glow2,
        .ow-glow3,
        .ow-t1,
        .ow-c1,
        .ow-t2,
        .ow-c2,
        .ow-beech,
        .ow-bd,
        .ow-bl,
        .ow-bh,
        .ow-oak,
        .ow-oakd,
        .ow-oakl,
        .ow-lf1,
        .ow-lf2,
        .ow-g1,
        .ow-g2,
        .ow-g3,
        .ow-moon,
        .ow-hill,
        .ow-hutw,
        .ow-win,
        .ow-floor2,
        .ow-dark,
        .ow-root,
        .ow-rootd,
        .ow-r3,
        .ow-r4,
        .ow-p1,
        .ow-p2,
        .ow-p3,
        .ow-p4,
        .ow-pl1,
        .ow-pl2
    ) {
    transition: fill 6s steps(60);
}
[data-scene="oldwood"] .ow-sky {
    fill: var(--ow-sky);
}
[data-scene="oldwood"] .ow-glow1 {
    fill: var(--ow-glow1);
}
[data-scene="oldwood"] .ow-glow2 {
    fill: var(--ow-glow2);
}
[data-scene="oldwood"] .ow-glow3 {
    fill: var(--ow-glow3);
}
[data-scene="oldwood"] .ow-t1 {
    fill: var(--ow-t1);
}
[data-scene="oldwood"] .ow-c1 {
    fill: var(--ow-c1);
}
[data-scene="oldwood"] .ow-t2 {
    fill: var(--ow-t2);
}
[data-scene="oldwood"] .ow-c2 {
    fill: var(--ow-c2);
    transition:
        fill 6s steps(60),
        transform 6s cubic-bezier(0.4, 0, 0.3, 1);
}
[data-scene="oldwood"][data-time="sun"] .ow-c2 {
    transform: translateY(68px);
}
[data-scene="oldwood"] .ow-beech {
    fill: var(--ow-beech);
}
[data-scene="oldwood"] .ow-bd {
    fill: var(--ow-bd);
}
[data-scene="oldwood"] .ow-bl {
    fill: var(--ow-bl);
}
[data-scene="oldwood"] .ow-bh {
    fill: var(--ow-bh);
}
[data-scene="oldwood"] .ow-oak {
    fill: var(--ow-oak);
}
[data-scene="oldwood"] .ow-oakd {
    fill: var(--ow-oakd);
}
[data-scene="oldwood"] .ow-oakl {
    fill: var(--ow-oakl);
}
[data-scene="oldwood"] .ow-lf1 {
    fill: var(--ow-lf1);
}
[data-scene="oldwood"] .ow-lf2 {
    fill: var(--ow-lf2);
}
[data-scene="oldwood"] .ow-g1 {
    fill: var(--ow-g1);
}
[data-scene="oldwood"] .ow-g2 {
    fill: var(--ow-g2);
}
[data-scene="oldwood"] .ow-g3 {
    fill: var(--ow-g3);
}
[data-scene="oldwood"] .ow-moon {
    fill: var(--ow-moon);
}
[data-scene="oldwood"] .ow-hill {
    fill: var(--ow-hill);
}
[data-scene="oldwood"] .ow-hutw {
    fill: var(--ow-hutw);
}
[data-scene="oldwood"] .ow-win {
    fill: var(--ow-win);
}
[data-scene="oldwood"] .ow-floor2 {
    fill: var(--ow-floor2);
}
[data-scene="oldwood"] .ow-dark {
    fill: var(--ow-dark);
}
[data-scene="oldwood"] .ow-root {
    fill: var(--ow-root);
}
[data-scene="oldwood"] .ow-rootd {
    fill: var(--ow-rootd);
}
[data-scene="oldwood"] .ow-r3 {
    fill: var(--ow-r3);
}
[data-scene="oldwood"] .ow-r4 {
    fill: var(--ow-r4);
}
[data-scene="oldwood"] .ow-p1 {
    fill: var(--ow-p1);
}
[data-scene="oldwood"] .ow-p2 {
    fill: var(--ow-p2);
}
[data-scene="oldwood"] .ow-p3 {
    fill: var(--ow-p3);
}
[data-scene="oldwood"] .ow-p4 {
    fill: var(--ow-p4);
}
[data-scene="oldwood"] .ow-pl1 {
    fill: var(--ow-pl1);
}
[data-scene="oldwood"] .ow-pl2 {
    fill: var(--ow-pl2);
}
[data-scene="oldwood"] .ow-rim {
    fill: #f3d98a;
    opacity: 0.75;
    transition:
        fill 6s steps(60),
        opacity 5s;
}
[data-scene="oldwood"][data-time="owl"] .ow-rim {
    fill: #e58a5e;
    opacity: 0.8;
}
[data-scene="oldwood"][data-time="night"] .ow-rim {
    fill: #3a7a7a;
    opacity: 0.5;
}
[data-scene="oldwood"][data-time="witching"] .ow-rim {
    fill: #57497c;
    opacity: 0.55;
}
[data-scene="oldwood"][data-time="cock"] .ow-rim {
    fill: #ffdca4;
    opacity: 0.95;
}
[data-scene="oldwood"] .ow-sun {
    fill: #8b9348;
    opacity: 1;
    transition:
        fill 6s steps(60),
        opacity 4s;
}
[data-scene="oldwood"]:is([data-time="owl"], [data-time="night"], [data-time="witching"]) .ow-sun {
    opacity: 0;
}
[data-scene="oldwood"][data-time="cock"] .ow-sun {
    fill: #b0935a;
    opacity: 0.85;
}
[data-scene="oldwood"] .ow-moon {
    transform-box: fill-box;
    transform-origin: 50% 50%;
    opacity: 0;
    transform: translate(14px, 60px);
    transition:
        transform 8s cubic-bezier(0.3, 0.1, 0.3, 1),
        opacity 4s,
        fill 6s;
}
[data-scene="oldwood"][data-time="night"] .ow-moon {
    opacity: 1;
    transform: translate(26px, 6px);
}
[data-scene="oldwood"][data-time="witching"] .ow-moon {
    opacity: 1;
    transform: translate(-10px, 26px) scale(1.5);
}
[data-scene="oldwood"][data-view="sky"][data-time="night"] .ow-moon {
    transform: translate(-18px, 48px);
}
[data-scene="oldwood"][data-view="sky"][data-time="witching"] .ow-moon {
    transform: translate(-20px, 54px) scale(1.25);
}
[data-scene="oldwood"][data-view="camp"][data-time] .ow-moon {
    opacity: 0;
} /* never behind the words */
/* the camp is small on low screens, so the wood is drawn smaller there too */
[data-scene="oldwood"] .layer > :is(svg, canvas) {
    scale: var(--ow-z, 1);
}
[data-scene="oldwood"] .layer > svg {
    transform-origin: 1000px 0;
}
@media (max-height: 760px) {
    [data-scene="oldwood"] {
        --ow-z: 0.86;
    }
}
@media (max-height: 620px) {
    [data-scene="oldwood"] {
        --ow-z: 0.72;
    }
    [data-scene="oldwood"] .ow-c2 {
        transform: translateY(40px);
    }
    [data-scene="oldwood"][data-time="sun"] .ow-c2 {
        transform: translateY(78px);
    }
}
@media (max-height: 500px) {
    [data-scene="oldwood"] {
        --ow-z: 0.6;
    }
}
/* ---------- the listeners: only eyes in the dark, animals in the morning ---------- */
[data-scene="oldwood"] .ow-o {
    opacity: 0;
    transition: opacity 5s;
}
[data-scene="oldwood"] .ow-e {
    opacity: 0;
    transition: opacity 2.5s;
}
[data-scene="oldwood"] .ow-e path {
    transform-box: fill-box;
    transform-origin: 50% 50%;
}
[data-scene="oldwood"][data-time="cock"] .ow-o {
    opacity: 1;
}
[data-scene="oldwood"][data-time="owl"] .ow-e1,
[data-scene="oldwood"][data-time="night"] :is(.ow-e1, .ow-e2, .ow-e3),
[data-scene="oldwood"][data-time="witching"] .ow-e {
    opacity: 1;
}
[data-scene="oldwood"] .ow-a {
    fill: #ffcf6a;
}
[data-scene="oldwood"] .ow-c {
    fill: #ff9a5a;
}
[data-scene="oldwood"] .ow-g {
    fill: #b9e8b0;
}
[data-scene="oldwood"] .ow-h1 {
    fill: #fff0d6;
}
[data-scene="oldwood"] .ow-h2 {
    fill: #dcb897;
}
[data-scene="oldwood"] .ow-h3 {
    fill: #8a6250;
}
[data-scene="oldwood"] .ow-h4 {
    fill: #3a2a2c;
}
[data-scene="oldwood"] .ow-w1 {
    fill: #7a5240;
}
[data-scene="oldwood"] .ow-w2 {
    fill: #e2bd94;
}
[data-scene="oldwood"] .ow-w3 {
    fill: #2a2024;
}
[data-scene="oldwood"] .ow-b1 {
    fill: #7c7470;
}
[data-scene="oldwood"] .ow-b2 {
    fill: #f6e6cf;
}
[data-scene="oldwood"] .ow-b3 {
    fill: #26282c;
}
[data-scene="oldwood"] .ow-r1 {
    fill: #a87450;
}
[data-scene="oldwood"] .ow-r2 {
    fill: #ecc9a0;
}
/* ---------- light ---------- */
[data-scene="oldwood"] .ow-beam {
    fill: #fbe59a;
    opacity: 0;
    transition: opacity 3s;
}
[data-scene="oldwood"][data-time="sun"] .ow-beam {
    opacity: 0.2;
}
[data-scene="oldwood"][data-time="cock"] .ow-bm0 {
    opacity: 0;
}
[data-scene="oldwood"] .ow-pools {
    transform-origin: 180px 250px;
    transform: scale(calc(0.8 + var(--fire, 1) * 0.18));
    transition: transform 1.5s;
}
[data-scene="oldwood"] .ow-f1 {
    opacity: calc(var(--flick, 1) * 0.5);
}
[data-scene="oldwood"] .ow-f2 {
    opacity: calc(var(--flick, 1) - 1);
}
/* ---------- what comes and goes ---------- */
[data-scene="oldwood"] .ow-shut {
    transform: none;
}
[data-scene="oldwood"] .ow-e path {
    transition: transform 0.09s;
}
[data-scene="oldwood"] .ow-shut path {
    transform: scaleY(0.08);
}
[data-scene="oldwood"] .ow-e.ow-hush {
    opacity: 0;
    transition: opacity 0.5s;
}
[data-scene="oldwood"] .ow-hut {
    opacity: 0;
    transition: opacity 5s 1s;
}
[data-scene="oldwood"]:is([data-time="night"], [data-time="witching"], [data-time="cock"]) .ow-hut {
    opacity: 1;
}
[data-scene="oldwood"] .ow-creep {
    fill: var(--ow-c2);
    opacity: 0;
    transform: translateX(46px);
    transition:
        transform 7s cubic-bezier(0.3, 0, 0.3, 1),
        opacity 3s,
        fill 6s;
}
[data-scene="oldwood"] .ow-cr1 {
    transform: translateX(-52px);
}
[data-scene="oldwood"][data-time="witching"] .ow-creep {
    opacity: 1;
    transform: none;
}
[data-scene="oldwood"] .ow-fg {
    transition: transform 5s cubic-bezier(0.4, 0, 0.2, 1);
    transition-delay: 0.3s;
}
[data-scene="oldwood"] .ow-fg1 {
    transition-delay: 0.7s;
}
[data-scene="oldwood"] .ow-fg2 {
    transition-delay: 1.1s;
}
[data-scene="oldwood"] .ow-fg3 {
    transition-delay: 1.5s;
}
[data-scene="oldwood"][data-time="witching"] .ow-lh .ow-fg {
    transform: translateX(9px) rotate(-3deg);
}
[data-scene="oldwood"][data-time="witching"] .ow-rh .ow-fg {
    transform: translateX(-9px) rotate(3deg);
}
[data-scene="oldwood"][data-time="cock"] .ow-lh .ow-fg {
    transform: rotate(4deg);
}
[data-scene="oldwood"][data-time="cock"] .ow-rh .ow-fg {
    transform: rotate(-4deg);
}
[data-scene="oldwood"] .ow-mcap {
    fill: #b8432e;
}
[data-scene="oldwood"] .ow-mstem {
    fill: #e3cf9f;
}
[data-scene="oldwood"] .ow-mdot {
    fill: #f6e6bd;
}
[data-scene="oldwood"] .ow-mglow {
    fill: #1d4b45;
    opacity: 0;
}
[data-scene="oldwood"] :is(.ow-mcap, .ow-mstem, .ow-mdot, .ow-mglow) {
    transition:
        fill 1.1s,
        opacity 1.1s;
    transition-delay: calc(var(--i) * 0.38s);
}
[data-scene="oldwood"][data-time="owl"] .ow-mcap {
    fill: #86363a;
}
[data-scene="oldwood"][data-time="owl"] .ow-mstem {
    fill: #a07a72;
}
[data-scene="oldwood"][data-time="owl"] .ow-mdot {
    fill: #c79a86;
}
[data-scene="oldwood"][data-time="night"] .ow-mcap {
    fill: #43303a;
}
[data-scene="oldwood"][data-time="night"] .ow-mstem {
    fill: #3f5a5c;
}
[data-scene="oldwood"][data-time="night"] .ow-mdot {
    fill: #5f7f7c;
}
[data-scene="oldwood"][data-time="witching"] .ow-mcap {
    fill: #6fd0a8;
}
[data-scene="oldwood"][data-time="witching"] .ow-mstem {
    fill: #3b8f80;
}
[data-scene="oldwood"][data-time="witching"] .ow-mdot {
    fill: #e2ffe0;
}
[data-scene="oldwood"][data-time="witching"] .ow-mglow {
    opacity: 1;
}
[data-scene="oldwood"] .ow-mush.ow-on .ow-mcap {
    fill: #7fdcb4;
    transition-delay: 0s;
}
[data-scene="oldwood"] .ow-mush.ow-on .ow-mstem {
    fill: #419a8a;
    transition-delay: 0s;
}
[data-scene="oldwood"] .ow-mush.ow-on .ow-mdot {
    fill: #e2ffe0;
    transition-delay: 0s;
}
[data-scene="oldwood"] .ow-mush.ow-on .ow-mglow {
    opacity: 1;
    transition-delay: 0s;
}
[data-scene="oldwood"] .ow-bloom {
    transform: scale(0.2, 0.5);
    opacity: 0;
    transition:
        transform 1.6s cubic-bezier(0.3, 1.5, 0.5, 1),
        opacity 0.6s;
    transition-delay: calc(var(--i) * 0.5s);
}
[data-scene="oldwood"]:is([data-time="sun"], [data-time="cock"]) .ow-bloom {
    transform: none;
    opacity: 1;
}
[data-scene="oldwood"] .ow-petal {
    fill: #d9d6b4;
    transition: fill 3s;
}
[data-scene="oldwood"][data-time="cock"] .ow-petal {
    fill: #fff3e0;
}
[data-scene="oldwood"] .ow-pistil {
    fill: #e6a53c;
}
/* ---------- a gust goes through the crown ---------- */
[data-scene="oldwood"] .ow-crown > div {
    scale: var(--ow-z, 1);
    transform-origin: 1000px 0;
    left: 0;
    top: 0;
    width: 2000px;
    height: 0;
}
[data-scene="oldwood"] .ow-crown svg {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    will-change: transform;
}
[data-scene="oldwood"] .ow-sway {
    animation: ow-gust 13s ease-in-out infinite;
    transform-origin: 960px -330px;
}
[data-scene="oldwood"] .ow-sb {
    animation-delay: -12.2s;
    animation-duration: 11s;
}
[data-scene="oldwood"] .ow-sc {
    transform-origin: 850px -280px;
    animation-delay: -5s;
    animation-duration: 15s;
}
@keyframes ow-gust {
    0%,
    100% {
        rotate: -0.5deg;
    }
    22% {
        rotate: 0.4deg;
    }
    34% {
        rotate: 1.7deg;
    }
    41% {
        rotate: 0.5deg;
    }
    48% {
        rotate: 1.3deg;
    }
    70% {
        rotate: -0.2deg;
    }
}
[data-scene="oldwood"] .ow-fx > div {
    left: 0;
    top: 0;
    width: 0;
    height: 0;
}
[data-scene="oldwood"] .ow-leaf {
    position: absolute;
    left: 0;
    top: 0;
    width: 20px;
    height: 20px;
}
[data-scene="oldwood"] .ow-leaf svg {
    display: block;
}
[data-scene="oldwood"] .ow-leaf {
    fill: #a9873e;
}
[data-scene="oldwood"][data-time="owl"] .ow-leaf {
    fill: #b0664a;
}
[data-scene="oldwood"][data-time="night"] .ow-leaf {
    fill: #3c6a68;
}
[data-scene="oldwood"][data-time="witching"] .ow-leaf {
    fill: #4b4170;
}
[data-scene="oldwood"][data-time="cock"] .ow-leaf {
    fill: #e0a264;
}
/* ---------- near leaves behind the heading ---------- */
[data-scene="oldwood"] .ow-ro1 {
    fill: var(--ow-ro1);
}
[data-scene="oldwood"] .ow-ro2 {
    fill: var(--ow-ro2);
}
[data-scene="oldwood"] .ow-r5 {
    fill: var(--ow-r5);
}
[data-scene="oldwood"] :is(.ow-ro1, .ow-ro2, .ow-r5) {
    transition: fill 6s steps(60);
}
[data-scene="oldwood"] :is(.ow-roof, .ow-side) {
    position: absolute;
    left: 50%;
    top: 0;
    width: 0;
    height: 0;
    pointer-events: none;
    transform: translateY(var(--ow-roof, 80px));
    transition: transform 1.2s cubic-bezier(0.3, 0.9, 0.25, 1);
}
[data-scene="oldwood"] .ow-side {
    left: 0;
    transform: translate(var(--ow-sx, 200vw), var(--ow-sy, 0));
}
[data-scene="oldwood"] :is(.ow-roof, .ow-side) svg {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    animation: ow-hang 9s ease-in-out infinite;
}
@keyframes ow-hang {
    0%,
    100% {
        translate: 0 0;
    }
    30% {
        translate: 3px -2px;
    }
    45% {
        translate: -1px 1px;
    }
    60% {
        translate: 4px -3px;
    }
}
`;
