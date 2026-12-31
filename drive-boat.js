// A two-story party boat on the Hudson: a small crowd in white, glasses up.
// The bow is +z. The side facing the pier is +x.
import * as THREE from 'three';
import { Kit, guests, rand } from './drive-landmarks.js?v=7';

const PI = Math.PI;
const DECK = 1.7;
const UPPER = 4.5;

// Half the beam at z, from the stern at -11 to the bow at 13.
const beam = (z) => 3.1 * Math.min(1, Math.pow(Math.max(0, (13 - z) / 24) * 2.1, 0.62));

function hull(k) {
    const rows = [];
    for (let i = 0; i <= 20; i++) {
        const z = -11 + (i / 20) * 24;
        const b = beam(z);
        const deck = DECK + Math.pow(i / 20, 4) * 0.7;
        rows.push([[-b, deck, z], [-b * 0.78, -0.4, z - (i / 20) * 1.6], [b * 0.78, -0.4, z - (i / 20) * 1.6], [b, deck, z]]);
    }
    const strip = (material, color, pick, power) => {
        const pos = [];
        for (let i = 0; i < 20; i++) {
            const [a, b] = pick(rows[i]);
            const [c, d] = pick(rows[i + 1]);
            pos.push(...a, ...b, ...c, ...b, ...d, ...c);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        k.add(material, color, geo, power);
    };
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const s of [0, 1]) {
        const [top, low] = s ? [3, 2] : [0, 1];
        strip('leaf', 0xf2f2ee, (r) => [r[top], mix(r[top], r[low], 0.62)]);
        strip('leaf', 0x1a2c4c, (r) => [mix(r[top], r[low], 0.62), r[low]]);
    }
    strip('leaf', 0x9a7450, (r) => [r[0], r[3]]);
    k.box('leaf', 0xf2f2ee, 6.1, 2.1, 0.1, 0, -0.4, -11);
}

// Rail posts, a top rail and a mid rail, following the edge of a deck.
function rail(k, points, y) {
    for (let i = 0; i < points.length; i++) {
        const [x, z] = points[i];
        k.cyl('patio', 0xe8e8e4, 0.025, 0.025, 1, x, y, z, 6);
        if (!i) continue;
        const [px, pz] = points[i - 1];
        for (const h of [0.5, 1]) k.rod('patio', 0xe8e8e4, [px, y + h, pz], [x, y + h, z], h === 1 ? 0.035 : 0.018);
    }
}

export function partyBoat() {
    const k = new Kit(300);
    const { spritz, limb, headOn } = guests(k);
    hull(k);

    // Lower deck: a lit saloon set back from the rail.
    k.box('patio', 0xf4f2ec, 3.5, UPPER - DECK - 0.15, 14, 0, DECK, -2.5);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box('glow', 0xffc274, 0.06, 1.25, 1.5, s * 1.76, DECK + 0.85, -8.5 + i * 2, null, 0.9);
    for (let i = 0; i < 2; i++) k.box('glow', 0xffc274, 1.3, 1.2, 0.06, i * 1.6 - 0.8, DECK + 0.9, 4.52, null, 0.9);
    // Upper deck, and the wheelhouse at its front.
    k.box('patio', 0xf4f2ec, 6, 0.16, 16.5, 0, UPPER - 0.16, -2.7);
    k.box('glow', 0xffb45c, 6.06, 0.05, 16.56, 0, UPPER - 0.2, -2.7, null, 1.3);
    for (const s of [-1, 1]) for (const z of [-10.6, -7, -3.4, 0.2, 3.8]) k.cyl('patio', 0xf4f2ec, 0.05, 0.05, UPPER - DECK - 0.1, s * 2.85, DECK, z, 8);
    k.box('patio', 0xf4f2ec, 3.2, 1, 2.4, 0, UPPER, 3.4);
    k.box('pane', 0x24405a, 3.1, 0.85, 2.3, 0, UPPER + 1, 3.4);
    k.box('patio', 0xf4f2ec, 3.6, 0.14, 2.9, 0, UPPER + 1.85, 3.4);
    k.cyl('patio', 0xf4f2ec, 0.05, 0.03, 2.4, 0, UPPER + 1.95, 3, 8);
    k.ball('glow', 0xfff0d0, 0.13, 0, UPPER + 4.4, 3, 4, 8);

    const side = (s, z0, z1, n, inset) => Array.from({ length: n + 1 }, (_, i) => {
        const z = z0 + ((z1 - z0) * i) / n;
        return [s * (Math.min(beam(z), 3.1) - inset), z];
    });
    for (const s of [-1, 1]) {
        rail(k, side(s, -10.9, 12.6, 18, 0.08), DECK);
        rail(k, Array.from({ length: 12 }, (_, i) => [s * 2.92, -10.8 + i * 1.47]), UPPER);
    }
    rail(k, [-2.92, -1.5, 0, 1.5, 2.92].map((x) => [x, -10.85]), UPPER);

    // String lights over the upper deck, bow to stern.
    const poles = [-10.7, -6, -1.4];
    for (const s of [-1, 1]) {
        for (const z of poles) k.cyl('patio', 0xe8e8e4, 0.035, 0.035, 2.9, s * 2.85, UPPER, z, 6);
        const spans = [...poles, 3.4];
        for (let i = 0; i < 3; i++) for (let b = 0; b < 9; b++) {
            const u = b / 9;
            const z = spans[i] + (spans[i + 1] - spans[i]) * u;
            const x = s * (i === 2 ? 2.85 - u * 1.2 : 2.85);
            k.ball('glow', 0xffc878, 0.06, x, UPPER + 2.85 - Math.sin(u * PI) * 0.45 - (i === 2 ? u * 0.9 : 0), z, 3.5, 6);
        }
    }

    // Arm up, glass high.
    const WHITE = [0xffffff, 0xf8f4ea, 0xf4f6fa];
    const reveler = (n, x, y, z, turn) => k.at(x, y, z, turn, () => {
        const top = rand(n * 31) > 0.86 ? [0x86aed0, 0xe8a0a0, 0x2a4668][n % 3] : WHITE[n % 3];
        const skin = [0xf0c4a0, 0xc88a60, 0x8a5434, 0xe0a880, 0x5e3a26][Math.floor(rand(n + 1) * 5)];
        const legs = rand(n * 5) > 0.3 ? 0xf4f0e6 : [0xc8b490, 0x2a3850][n % 2];
        const dress = rand(n * 7) > 0.55; // goes with the longer hair
        const lift = rand(n * 9) * 0.14;
        if (dress) k.add('patio', top, new THREE.CylinderGeometry(0.15, 0.3, 0.62, 14).translate(0, 0.78, 0));
        for (const s of [-1, 1]) {
            limb(dress ? skin : legs, [s * 0.085, 0.92, 0], [s * 0.11, 0.06, 0], dress ? 0.06 : 0.088, 0.05);
            const up = s > 0;
            const elbow = up ? [0.29, 1.52, 0.14] : [-0.26, 1.12, 0];
            const hand = up ? [0.22, 1.82 + lift, 0.24] : [-0.17, 0.98, 0.2];
            limb(top, [s * 0.18, 1.37, 0], elbow, 0.056, 0.046);
            limb(dress ? skin : top, elbow, hand, 0.042, 0.032);
            k.ball('patio', skin, 0.04, ...hand, 1, 8);
            if (up) spritz(hand[0], hand[1], hand[2] + 0.03);
        }
        k.add('patio', top, new THREE.CapsuleGeometry(0.14, 0.34, 4, 12).scale(1.2, 1, 0.8).translate(0, 1.17, 0));
        limb(skin, [0, 1.4, 0], [0, 1.52, 0], 0.045, 0.042);
        headOn(n, 0, 1.64, 0.02, (rand(n * 17) - 0.5) * 0.7);
    });
    for (let i = 0; i < 13; i++) reveler(11 + i, 2.5 - rand(i * 3) * 0.12, UPPER, -10.2 + i * 0.95 + (rand(i * 7) - 0.5) * 0.4, PI / 2 + (rand(i * 5) - 0.5) * 0.7);
    for (let i = 0; i < 6; i++) reveler(41 + i, 1.4 - rand(i) * 0.5, UPPER, -9.2 + i * 1.9 + rand(i * 3) * 0.5, PI / 2 + (rand(i * 5) - 0.5) * 0.9);
    for (let i = 0; i < 6; i++) reveler(61 + i, 2.42, DECK, -9.6 + i * 2.35 + rand(i * 7) * 0.6, PI / 2 + (rand(i * 5) - 0.5) * 0.6);
    for (let i = 0; i < 4; i++) reveler(81 + i, 1.5 - i * 0.55, DECK + 0.1, 6.4 + i * 1.05, PI / 2 - 0.3 + rand(i) * 0.4);
    return k.build();
}
