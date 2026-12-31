// The Hudson River walk on both sides of the pier: railing, trees, benches, the bike
// path, the West Side Highway and the buildings behind it.
// Local axes: x is right, -z is out over the water, the road ends at the origin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, cityBuilding, guests, rand } from './drive-landmarks.js?v=3';

const PI = Math.PI;

// A broad shade tree as raw pieces, so one shape can be planted many times.
const shapes = new Map();
export function shadeTree(k, seed, tone, { clear = 3, reach = 3.2, leaves = 110, bark = 0x3a2c22 } = {}) {
    const id = [seed, clear, reach, leaves].join();
    if (!shapes.has(id)) {
        const cards = [];
        const limbs = [];
        const limb = (a, b, r0, r1) => {
            const from = new THREE.Vector3(...a);
            const dir = new THREE.Vector3(...b).sub(from);
            const geo = new THREE.CylinderGeometry(r1, r0, dir.length(), 7).translate(0, dir.length() / 2, 0);
            limbs.push(geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...a));
        };
        const clump = (cx, cy, cz, r, n, salt) => {
            for (let i = 0; i < n; i++) {
                const a = rand(salt + i * 3.1) * PI * 2;
                const v = rand(salt + i * 5.3) * 2 - 1;
                const d = r * Math.cbrt(rand(salt + i * 7.7) * 0.85 + 0.15);
                const s = 0.13 + rand(salt + i * 1.7) * 0.13;
                cards.push(new THREE.PlaneGeometry(s * 1.7, s).rotateX(rand(i * 11 + salt) * 6).rotateY(rand(i * 13 + salt) * 6)
                    .translate(cx + Math.cos(a) * d * Math.sqrt(1 - v * v), cy + v * d * 0.6, cz + Math.sin(a) * d * Math.sqrt(1 - v * v)));
            }
        };
        limb([0, 0, 0], [0.12, clear, 0], 0.26, 0.19);
        for (let i = 0; i < 7; i++) {
            const a = (i / 7) * PI * 2 + rand(seed + i) * 0.7;
            const out = reach * (0.6 + rand(seed + i * 3) * 0.4);
            const fork = [Math.cos(a) * out * 0.45, clear + 1.1 + rand(seed + i * 5) * 0.4, Math.sin(a) * out * 0.45];
            const tip = [Math.cos(a) * out, clear + 2.1 + rand(seed + i * 7) * 1.4, Math.sin(a) * out];
            limb([0.12, clear - 0.1, 0], fork, 0.12, 0.08);
            limb(fork, tip, 0.08, 0.03);
            clump(...tip, reach * 0.5, leaves, seed * 7 + i * 31);
        }
        clump(0, clear + 3.6, 0, reach * 0.6, Math.round(leaves * 1.5), seed * 11);
        shapes.set(id, { limbs: mergeGeometries(limbs), cards: mergeGeometries(cards) });
    }
    const shape = shapes.get(id);
    k.add('leaf', bark, shape.limbs.clone());
    k.add('leaf', tone, shape.cards.clone());
}

// The shoreline leaves the pier square, then bends out along the river.
const shore = new THREE.CatmullRomCurve3([[9, 0], [30, 0], [50, -6], [66, -24], [82, -58], [104, -104], [138, -172], [182, -262]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const LENGTH = shore.getLength();
const FIRST = 21; // meters of straight railing that harborEdge() already draws

// Distance inland, and the color of the ground out to the next one.
const BANDS = [
    [0.4, 0x98928a], [7, 0x4a5a34], [9.4, 0x8e8880], [12.6, 0x46562f], [14.6, 0x2c2e32], [18.2, 0x3e4e2c],
    [22, 0x26282c], [40, 0x6c6862], [150, 0x6c6862]
];

export function hudsonWalk(hand) {
    const group = new THREE.Group();
    const k = new Kit(500 + hand);
    const { stander } = guests(k);
    // A spot s meters along the shore and d meters inland. face() turns +z toward the river.
    const spot = (s, d) => {
        const u = Math.min(1, s / LENGTH);
        const p = shore.getPointAt(u);
        const t = shore.getTangentAt(u);
        return { x: hand * (p.x - t.z * d), z: p.z + t.x * d, water: Math.atan2(hand * t.z, -t.x), away: Math.atan2(hand * t.x, t.z) };
    };
    const stand = (s, d, turn, fn) => {
        const p = spot(s, d);
        k.at(p.x, 0.03, p.z, p.water + turn, fn);
    };

    // Ground: one ribbon with hard edges between the bands, brighter under each lamp.
    const LAMPS = 15;
    const positions = [];
    const colors = [];
    const indices = [];
    const tone = new THREE.Color();
    for (let b = 0; b < BANDS.length - 1; b++) {
        const start = positions.length / 3;
        const steps = Math.ceil(LENGTH / 3);
        for (let i = 0; i <= steps; i++) {
            const s = (i / steps) * LENGTH;
            const near = Math.cos((s - FIRST - 3) / LAMPS * PI * 2) * 0.5 + 0.5;
            for (const d of [BANDS[b][0], BANDS[b + 1][0]]) {
                const p = spot(s, d);
                positions.push(p.x, 0.03, p.z);
                tone.set(BANDS[b][1]).multiplyScalar(d < 15 ? 0.6 + near * 0.8 : 0.8);
                colors.push(tone.r, tone.g, tone.b);
            }
            if (!i) continue;
            const a = start + i * 2;
            const quad = [a - 2, a - 1, a, a - 1, a + 1, a];
            indices.push(...(hand > 0 ? quad : quad.reverse()));
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const paving = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: 0xffb884, emissiveIntensity: 0.3 });
    paving.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;');
    };
    const land = new THREE.Mesh(geo, paving);
    land.name = 'ground';
    land.receiveShadow = true;
    group.add(land);

    // Sea wall and railing.
    const iron = 0x2a2e34;
    for (let s = FIRST - 4; s < LENGTH; s += 3) {
        const a = spot(s, 0);
        const b = spot(Math.min(LENGTH, s + 3), 0);
        k.rod('matte', 0x8a8478, [a.x, 0, a.z], [b.x, 0, b.z], 0.45, 1, 4);
        for (const y of [0.75, 1.05, 1.4]) k.rod('metal', iron, [a.x, y, a.z], [b.x, y, b.z], 0.03, 1, 4);
        k.rod('metal', iron, [a.x, 0.3, a.z], [a.x, 1.5, a.z], 0.05, 1, 5);
    }
    // Lamps, benches facing the river, two rows of trees.
    let n = 0;
    for (let s = FIRST + 3; s < LENGTH - 4; s += LAMPS) {
        stand(s, 1.4, 0, () => {
            k.cyl('metal', iron, 0.09, 0.05, 4, 0, 0, 0, 8);
            k.ball('glow', 0xffd9a0, 0.28, 0, 4.2, 0, 3.4, 12);
        });
        for (const shift of [4.5, 9]) if (s < 190) stand(s + shift, 5.6, 0, () => {
            for (let i = 0; i < 4; i++) k.box('leaf', 0x7a5636, 2.1, 0.05, 0.11, 0, 0.46, i * 0.14 - 0.2);
            for (let i = 0; i < 3; i++) k.box('leaf', 0x7a5636, 2.1, 0.11, 0.04, 0, 0.6 + i * 0.15, -0.3);
            for (const e of [-0.9, 0.9]) k.box('metal', iron, 0.07, 0.95, 0.55, e, 0, -0.08);
        });
    }
    const TONES = [0x5e7434, 0x8a8a34, 0xb8862a, 0x6c7a30, 0xc07a28];
    for (const [d, gap, shift] of [[8.2, 8.4, 0], [13.6, 8.4, 4.2], [20, 12, 2]]) {
        for (let s = 17 + shift; s < LENGTH - 2; s += gap) {
            n++;
            const far = s > 130;
            stand(s, d, rand(n) * 6, () => shadeTree(k, 1 + (n % 4), TONES[Math.floor(rand(n * 3) * 5)], { leaves: far ? 45 : 100 }));
        }
    }
    // People at the rail, strolling, and running on the path.
    for (const [i, s, d, turn, glass] of [
        [1, 27, 0.7, 0.2, 0], [2, 28, 0.8, -0.5, 1], [3, 37, 3.6, 1.6, 0], [4, 37.8, 4.3, 1.5, 0], [5, 46, 0.7, 0, 0],
        [6, 53, 3, -1.6, 0], [7, 58, 0.7, 0.5, 1], [8, 58.9, 0.8, -0.6, 1], [9, 68, 4, 1.6, 0], [10, 80, 0.7, 0.1, 0], [11, 81, 0.7, -0.3, 0]
    ]) stand(s, d, turn, () => stander(140 + i * 3 + hand, Boolean(glass)));

    // Dashes on the bike path, lanes and traffic on the highway.
    for (let s = 10; s < LENGTH - 3; s += 5) stand(s, 16.4, 0, () => k.box('leaf', 0xd8b040, 1.8, 0.012, 0.1));
    for (let s = 4; s < LENGTH - 3; s += 7) for (const d of [26, 36]) stand(s, d, 0, () => k.box('leaf', 0xd8d8d0, 2.6, 0.012, 0.14));
    for (const d of [30.6, 31.4]) for (let s = 3; s < LENGTH - 6; s += 6) stand(s, d, 0, () => k.box('leaf', 0xc89a30, 6.2, 0.012, 0.12));
    for (let i = 0; i < 16; i++) {
        const lane = i % 4;
        const s = 26 + i * 15 + rand(i * 7 + hand) * 8;
        const way = lane < 2 ? 1 : -1;
        if (s > LENGTH - 5) continue;
        const p = spot(s, [24, 28, 33.6, 38][lane]);
        k.at(p.x, 0.03, p.z, p.away + (way > 0 ? 0 : PI), () => {
            const paint = [0x14161a, 0xd8a81c, 0x8a9098, 0xb8bcc2, 0x24304a][i % 5];
            k.box('paint', paint, 1.8, 0.62, 4.5, 0, 0.32, 0);
            k.box('pane', 0x10141a, 1.55, 0.5, 2.3, 0, 0.94, -0.25);
            k.box('paint', paint, 1.45, 0.06, 1.7, 0, 1.44, -0.25);
            for (const e of [-1, 1]) {
                k.box('glow', 0xfff0d0, 0.36, 0.14, 0.05, e * 0.64, 0.62, 2.26, null, 3);
                k.box('glow', 0xff1c10, 0.4, 0.12, 0.05, e * 0.64, 0.7, -2.26, null, 1.8);
                for (const w of [-1.4, 1.4]) k.add('matte', 0x0c0c0e, new THREE.CylinderGeometry(0.33, 0.33, 0.22, 14).rotateZ(PI / 2).translate(e * 0.82, 0.33, w));
            }
        });
    }
    group.add(k.build());

    // Apartment houses across the highway, towers behind them.
    const put = (s, d, seed, w, h, deep, style) => {
        const p = spot(s, d);
        const house = cityBuilding(seed, w, h, deep, { style, city: 'nyc' });
        house.position.set(p.x, 0, p.z);
        house.rotation.y = p.water;
        group.add(house);
    };
    const STYLES = ['brick', 'condo', 'deco', 'glass', 'brick', 'deco'];
    let b = hand > 0 ? 0 : 30;
    for (let s = 40; s < LENGTH; s += 19) {
        b++;
        put(s, 52, b * 7.3 + 900, 15 + rand(b) * 3, 26 + rand(b * 3) * 34, 14, STYLES[b % 6]);
    }
    for (let s = 52; s < LENGTH; s += 27) {
        b++;
        put(s, 80, b * 5.9 + 700, 17 + rand(b) * 6, 60 + rand(b * 5) * 70, 18, ['glass', 'deco', 'glass', 'condo'][b % 4]);
    }
    return group;
}
