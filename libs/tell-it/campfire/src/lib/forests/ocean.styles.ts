export const styles = `
/* the listening shore. Colours of the drawn parts for every time of day; the sea and the rocks have theirs in ocean.js (PAL) */
[data-scene="ocean"][data-time="gold"] {
    --s1: #1b3b41;
    --s2: #33504f;
    --s3: #62554c;
    --s4: #93574a;
    --s5: #cf7d50;
    --s6: #f0ab62;
    --a0: #1c2d2c;
    --a1: #122020;
    --a2: #2d423a;
    --a3: #e8995a;
    --b3: #22352f;
    --g3: #1a312b;
    --q0: #34433a;
    --q1: #28483a;
    --q2: #4a5847;
    --q3: #1a2c28;
    --q4: #355a3f;
    --k4: #c9b592;
    --k3: #5e6a5a;
    --b0: #2f4742;
    --b1: #263b38;
    --b2: #c98553;
    --r0: #11211f;
    --r1: #22392f;
    --r2: #213731;
    --r3: #2f4a3a;
    --ms: #3a5038;
    --g0: #1e3831;
    --g1: #2b4a3a;
    --g2: #355841;
    --sp: #3f5a39;
    --sq: #b99b52;
    --p3: #24402f;
    --p2: #33492f;
    --p1: #5b5430;
    --k1: #3a5a38;
    --k2: #a37c3e;
    --dw: #8f7560;
    --dw1: #5c4c46;
    --dw2: #f0bd84;
    --bu: #243f38;
    --f0: #2c4f3b;
    --f1: #46704a;
}
[data-scene="ocean"][data-time="fog"] {
    --s1: #14323e;
    --s2: #1f4450;
    --s3: #325a65;
    --s4: #4a6c75;
    --s5: #6a8086;
    --s6: #8c9095;
    --a0: #142a32;
    --a1: #0d2027;
    --a2: #22404a;
    --a3: #55747c;
    --b3: #29444e;
    --g3: #112a33;
    --q0: #26414a;
    --q1: #1e4149;
    --q2: #3a5760;
    --q3: #102730;
    --q4: #285055;
    --k4: #b3b9ab;
    --k3: #4c646a;
    --b0: #35545e;
    --b1: #2c4954;
    --b2: #4d6d76;
    --r0: #10262d;
    --r1: #1a3740;
    --r2: #1b3841;
    --r3: #274852;
    --ms: #2c4c4e;
    --g0: #14303a;
    --g1: #1f414a;
    --g2: #234852;
    --sp: #14303a;
    --p3: #213b3f;
    --p2: #3d4539;
    --p1: #7d5432;
    --k1: #3a5547;
    --k2: #d98f44;
    --dw: #6d7f80;
    --dw1: #455b60;
    --dw2: #a3b0ac;
    --bu: #1b3942;
    --f0: #1f454a;
    --f1: #315c5a;
}
[data-scene="ocean"][data-time="glow"] {
    --s1: #071820;
    --s2: #0a202b;
    --s3: #0d2a37;
    --s4: #123645;
    --s5: #194555;
    --s6: #235562;
    --a0: #0a1b23;
    --a1: #06131a;
    --a2: #143039;
    --a3: #245a62;
    --b3: #081922;
    --g3: #081b23;
    --q0: #142e38;
    --q1: #113038;
    --q2: #234752;
    --q3: #071820;
    --q4: #1a4146;
    --k4: #b9ac8c;
    --k3: #33505a;
    --b0: #0e2731;
    --b1: #0a1f28;
    --b2: #1a424d;
    --r0: #06141b;
    --r1: #0c212a;
    --r2: #0b1f28;
    --r3: #12303a;
    --ms: #14343a;
    --g0: #0a2029;
    --g1: #11303a;
    --g2: #14363f;
    --sp: #0a2029;
    --p3: #1d2f30;
    --p2: #45392b;
    --p1: #8c5128;
    --k1: #40472f;
    --k2: #f0a04a;
    --dw: #35525a;
    --dw1: #1c343c;
    --dw2: #5f8486;
    --bu: #0c252e;
    --f0: #10323a;
    --f1: #1b4648;
}
[data-scene="ocean"][data-time="ebb"] {
    --s1: #060f15;
    --s2: #09191f;
    --s3: #0e262a;
    --s4: #163834;
    --s5: #265143;
    --s6: #45755a;
    --a0: #091519;
    --a1: #050d11;
    --a2: #13282b;
    --a3: #2c4a44;
    --b3: #08171a;
    --g3: #08161a;
    --q0: #142a2c;
    --q1: #102a2a;
    --q2: #24423f;
    --q3: #071316;
    --q4: #1b3a35;
    --k4: #b59c78;
    --k3: #344c48;
    --b0: #0e2224;
    --b1: #0a1a1d;
    --b2: #1c3a38;
    --r0: #050e12;
    --r1: #0b1b1f;
    --r2: #0a191d;
    --r3: #11282b;
    --ms: #152f2e;
    --g0: #0a1b1f;
    --g1: #12292b;
    --g2: #16302f;
    --sp: #0a1b1f;
    --p3: #1f2723;
    --p2: #4a3321;
    --p1: #86451f;
    --k1: #473d24;
    --k2: #f39a42;
    --dw: #2f4743;
    --dw1: #182a2b;
    --dw2: #58776a;
    --bu: #0b1f22;
    --f0: #102b2b;
    --f1: #1c3d37;
}
[data-scene="ocean"][data-time="dawn"] {
    --s1: #1a4154;
    --s2: #265468;
    --s3: #45707f;
    --s4: #7b6777;
    --s5: #d8988d;
    --s6: #86a2ae;
    --a0: #1c3339;
    --a1: #12242a;
    --a2: #305250;
    --a3: #dd9a7b;
    --b3: #264148;
    --g3: #1b3937;
    --q0: #38524f;
    --q1: #2b5548;
    --q2: #55706a;
    --q3: #1a3233;
    --q4: #3d6e52;
    --k4: #dcc6a4;
    --k3: #66807c;
    --b0: #35565c;
    --b1: #2a484f;
    --b2: #8c6b66;
    --r0: #142a30;
    --r1: #234542;
    --r2: #22433f;
    --r3: #35604f;
    --ms: #42644f;
    --g0: #1f3f3d;
    --g1: #315a49;
    --g2: #3f6d50;
    --sp: #1f3f3d;
    --p3: #28483d;
    --p2: #41513a;
    --p1: #75613a;
    --k1: #46694a;
    --k2: #cf9450;
    --dw: #94908a;
    --dw1: #5d6666;
    --dw2: #f0c0a0;
    --bu: #274b46;
    --f0: #2f5e4a;
    --f1: #457850;
}
[data-scene="ocean"] #back path,
[data-scene="ocean"] #back rect,
[data-scene="ocean"] #fore path,
[data-scene="ocean"] #floor path {
    transition:
        fill 6.5s steps(34),
        opacity 5s;
}
[data-scene="ocean"] .oc-s1 {
    fill: var(--s1);
}
[data-scene="ocean"] .oc-s2 {
    fill: var(--s2);
}
[data-scene="ocean"] .oc-s3 {
    fill: var(--s3);
}
[data-scene="ocean"] .oc-s4 {
    fill: var(--s4);
}
[data-scene="ocean"] .oc-s5 {
    fill: var(--s5);
}
[data-scene="ocean"] .oc-s6 {
    fill: var(--s6);
}
[data-scene="ocean"] .oc-a0 {
    fill: var(--a0);
}
[data-scene="ocean"] .oc-a1 {
    fill: var(--a1);
}
[data-scene="ocean"] .oc-a2 {
    fill: var(--a2);
}
[data-scene="ocean"] .oc-a3 {
    fill: var(--a3);
}
[data-scene="ocean"] .oc-b0 {
    fill: var(--b0);
}
[data-scene="ocean"] .oc-b1 {
    fill: var(--b1);
}
[data-scene="ocean"] .oc-b2 {
    fill: var(--b2);
}
[data-scene="ocean"] .oc-r0 {
    fill: var(--r0);
}
[data-scene="ocean"] .oc-r1 {
    fill: var(--r1);
}
[data-scene="ocean"] .oc-r2 {
    fill: var(--r2);
}
[data-scene="ocean"] .oc-r3 {
    fill: var(--r3);
}
[data-scene="ocean"] .oc-ms {
    fill: var(--ms);
}
[data-scene="ocean"] .oc-g0 {
    fill: var(--g0);
}
[data-scene="ocean"] .oc-g1 {
    fill: var(--g1);
}
[data-scene="ocean"] .oc-g2 {
    fill: var(--g2);
}
[data-scene="ocean"] .oc-sp {
    fill: var(--sp);
}
[data-scene="ocean"] .oc-dw {
    fill: var(--dw);
}
[data-scene="ocean"] .oc-dw1 {
    fill: var(--dw1);
}
[data-scene="ocean"] .oc-dw2 {
    fill: var(--dw2);
}
[data-scene="ocean"] .oc-bu {
    fill: var(--bu);
}
[data-scene="ocean"] .oc-f0 {
    fill: var(--f0);
}
[data-scene="ocean"] .oc-f1 {
    fill: var(--f1);
}
[data-scene="ocean"] .oc-w1 {
    fill: #8a4b2c;
    opacity: var(--w, 1);
}
[data-scene="ocean"] .oc-w2 {
    fill: #f39a4a;
    opacity: var(--w, 1);
}
[data-scene="ocean"][data-time="gold"] {
    --w: 0;
}
[data-scene="ocean"][data-time="dawn"] {
    --w: 0.5;
}
[data-scene="ocean"][data-time="fog"] {
    --w: 0.8;
}
[data-scene="ocean"] .oc-stars {
    fill: #dff0e4;
    opacity: 0;
    transition: opacity 6s;
}
[data-scene="ocean"][data-time="glow"] .oc-stars {
    opacity: 1;
}
[data-scene="ocean"][data-time="ebb"] .oc-stars {
    opacity: 0.25;
}
[data-scene="ocean"][data-time="dawn"] .oc-stars {
    opacity: 0.3;
}
[data-scene="ocean"] .oc-cirrus {
    opacity: 0;
    transition: opacity 6s;
}
[data-scene="ocean"][data-time="dawn"] .oc-cirrus {
    opacity: 1;
}
[data-scene="ocean"] .oc-cl {
    fill: #456a7b;
}
[data-scene="ocean"] .oc-cl2 {
    fill: #8c7079;
}
[data-scene="ocean"] .oc-sun {
    left: 864px;
    top: -79px;
    opacity: 0;
    translate: 0 62px;
    transition:
        translate 5.5s cubic-bezier(0.4, 0, 0.7, 1),
        opacity 0.4s 5.2s;
}
[data-scene="ocean"][data-time="gold"] .oc-sun {
    translate: 0 0;
    opacity: 1;
    transition:
        translate 5.5s,
        opacity 0.2s;
}
[data-scene="ocean"] .oc-su {
    fill: #fff0bd;
}
[data-scene="ocean"] .oc-su2 {
    fill: #ffd27f;
}
[data-scene="ocean"] .oc-moon {
    left: 890px;
    top: -132px;
    translate: 10px 100px;
    opacity: 0;
    transition:
        translate 7s,
        opacity 5s;
}
[data-scene="ocean"] .oc-mo {
    fill: #f2efcf;
}
[data-scene="ocean"] .oc-mo2 {
    fill: #c9d2bb;
}
[data-scene="ocean"][data-time="glow"] .oc-moon {
    translate: 0 0;
    opacity: 1;
}
[data-scene="ocean"][data-time="ebb"] .oc-moon {
    translate: -8px 60px;
    opacity: 1;
}
[data-scene="ocean"][data-time="ebb"] .oc-mo {
    fill: #b9593a;
}
[data-scene="ocean"][data-time="ebb"] .oc-mo2 {
    fill: #7d3f34;
}
[data-scene="ocean"] .oc-sunlit {
    opacity: 0;
    transition: opacity 4s;
}
[data-scene="ocean"][data-time="gold"] .oc-sunlit {
    opacity: 1;
}
[data-scene="ocean"] .oc-z {
    left: 0;
    top: 0;
    width: 2000px;
    transform-origin: 1000px 0;
    scale: var(--oc-z, 1);
}
[data-scene="ocean"] .oc-z > :is(svg, canvas, div) {
    position: absolute;
    overflow: visible;
    display: block;
}
[data-scene="ocean"] .oc-hang {
    translate: 0 var(--oc-y, 0px);
    transition: translate 1.6s cubic-bezier(0.3, 0.8, 0.3, 1);
}
[data-scene="ocean"][data-view="sky"] .oc-hang {
    translate: 0 calc(var(--oc-y, 0px) - 190px);
}
[data-scene="ocean"] .oc-b3 {
    fill: var(--b3);
}
[data-scene="ocean"] .oc-g3 {
    fill: var(--g3);
}
[data-scene="ocean"] .oc-h0 {
    fill: #1e3538;
}
[data-scene="ocean"] .oc-h1 {
    fill: #35554f;
}
[data-scene="ocean"] .oc-h2 {
    fill: #050d11;
}
[data-scene="ocean"] .oc-h3 {
    fill: #a85c36;
}
[data-scene="ocean"] .oc-h4 {
    fill: #0f1e22;
}
[data-scene="ocean"] .oc-h5 {
    fill: #2f5a45;
}
[data-scene="ocean"] .oc-hand > svg {
    position: absolute;
    overflow: visible;
    opacity: 0;
    transform-origin: 3px 6px;
}
[data-scene="ocean"] .oc-bough > svg {
    position: absolute;
    overflow: visible;
}
[data-scene="ocean"] .oc-bough {
    width: 1px;
    height: 1px;
    transform-origin: 0 0;
    will-change: transform;
    animation: oc-gust 11s ease-in-out infinite;
    animation-delay: var(--d);
}
[data-scene="ocean"] .oc-tw {
    animation: oc-twinkle 5.3s steps(9) infinite alternate;
}
@keyframes oc-gust {
    0%,
    100% {
        transform: rotate(0deg);
    }
    9% {
        transform: rotate(calc(var(--a) * -1));
    }
    17% {
        transform: rotate(calc(var(--a) * 0.5));
    }
    25% {
        transform: rotate(calc(var(--a) * -0.7));
    }
    34% {
        transform: rotate(calc(var(--a) * 0.2));
    }
    46% {
        transform: rotate(calc(var(--a) * -0.15));
    }
    66% {
        transform: rotate(calc(var(--a) * 0.25));
    }
}
@keyframes oc-twinkle {
    to {
        opacity: 0.15;
    }
}
@media (max-width: 44rem) {
    [data-scene="ocean"] .oc-wide {
        display: none;
    }
}
[data-scene="ocean"] .oc-sq {
    fill: var(--sq, var(--sp));
}
[data-scene="ocean"] .oc-p1 > path {
    fill: var(--p1);
}
[data-scene="ocean"] .oc-p2 > path {
    fill: var(--p2);
}
[data-scene="ocean"] .oc-p3 > path {
    fill: var(--p3);
}
[data-scene="ocean"] .oc-k0 {
    fill: var(--a1);
}
[data-scene="ocean"] .oc-k1 {
    fill: var(--k1);
}
[data-scene="ocean"] .oc-k2 {
    fill: var(--k2);
}
[data-scene="ocean"] .oc-pool {
    transform-origin: 180px 247px;
    transition: scale 0.9s cubic-bezier(0.3, 1.2, 0.4, 1);
    scale: calc(0.78 + var(--fire, 1) * 0.2);
}
[data-scene="ocean"] .oc-p2 {
    scale: calc(0.72 + var(--fire, 1) * 0.24 + var(--flick, 1) * 0.022);
}
[data-scene="ocean"] .oc-p1 {
    scale: calc(0.64 + var(--fire, 1) * 0.28 + var(--flick, 1) * 0.04);
}
[data-scene="ocean"]:not([data-view="sky"]) .oc-high {
    animation: none;
}
[data-scene="ocean"]:not([data-time="glow"]) .oc-tw {
    animation: none;
}
[data-scene="ocean"] .oc-hot {
    opacity: calc(0.62 + var(--flick, 1) * 0.19);
}
[data-scene="ocean"] .oc-q0 {
    fill: var(--q0);
}
[data-scene="ocean"] .oc-q1 {
    fill: var(--q1);
}
[data-scene="ocean"] .oc-q2 {
    fill: var(--q2);
}
[data-scene="ocean"] .oc-q3 {
    fill: var(--q3);
}
[data-scene="ocean"] .oc-q4 {
    fill: var(--q4);
}
[data-scene="ocean"] .oc-k3 {
    fill: var(--k3);
}
[data-scene="ocean"] .oc-k4 {
    fill: var(--k4);
}
`;
