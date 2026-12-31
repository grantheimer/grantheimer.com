// The Hudson at the edge of the West Village, facing west: the river walk, the bike path
// and the West Side Highway run dead straight north (right) and south (left).
// Local axes: x is right, -z is out over the water, the road ends at the origin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, cityBuilding, guests, oneWorldTrade, picture, rand } from './drive-landmarks.js?v=4';

const PI = Math.PI;

// A broad shade tree as raw pieces, so one shape can be planted many times.
const shapes = new Map();
export function shadeTree(k, seed, tone, { clear = 3, reach = 3.2, leaves = 110, bark = 0x3a2c22, card = 1 } = {}) {
    const id = [seed, clear, reach, leaves, card].join();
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
                const s = (0.13 + rand(salt + i * 1.7) * 0.13) * card;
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

const START = 9; // where the cross street meets the drive
const LENGTH = 420;
const FIRST = 21; // meters of railing that harborEdge() already draws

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
    const spot = (s, d) => ({ x: hand * (START + s), z: d, water: PI, away: (hand * PI) / 2 });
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
        for (const shift of [4.5, 9]) if (s < 150) stand(s + shift, 5.6, 0, () => {
            for (let i = 0; i < 4; i++) k.box('leaf', 0x7a5636, 2.1, 0.05, 0.11, 0, 0.46, i * 0.14 - 0.2);
            for (let i = 0; i < 3; i++) k.box('leaf', 0x7a5636, 2.1, 0.11, 0.04, 0, 0.6 + i * 0.15, -0.3);
            for (const e of [-0.9, 0.9]) k.box('metal', iron, 0.07, 0.95, 0.55, e, 0, -0.08);
        });
    }
    const TONES = [0x5e7434, 0x8a8a34, 0xb8862a, 0x6c7a30, 0xc07a28];
    for (const [d, gap, shift] of [[8.2, 8.4, 0], [13.6, 8.4, 4.2], [20, 12, 2]]) {
        for (let s = 17 + shift; s < LENGTH - 2; s += gap) {
            n++;
            const [leaves, card] = s < 70 ? [100, 1] : s < 160 ? [36, 1.7] : [13, 2.8];
            stand(s, d, rand(n) * 6, () => shadeTree(k, 1 + (n % 4), TONES[Math.floor(rand(n * 3) * 5)], { leaves, card }));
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
    for (let i = 0; i < 26; i++) {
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

    // Brick West Village blocks across the highway, taller ones farther off.
    const put = (s, d, seed, w, h, deep, style) => {
        const p = spot(s, d);
        const house = cityBuilding(seed, w, h, deep, { style, city: 'nyc' });
        house.position.set(p.x, 0, p.z);
        house.rotation.y = p.water;
        group.add(house);
    };
    const whitneyLot = (s, pad) => hand > 0 && Math.abs(START + s - WHITNEY) < 24 + pad;
    let b = hand > 0 ? 0 : 40;
    for (let s = 24; s < LENGTH; s += 19) {
        b++;
        const tall = s < 150 ? 15 + rand(b * 3) * 16 : 22 + rand(b * 3) * 24;
        if (!whitneyLot(s, 24)) put(s, 53, b * 7.3 + 900, 15 + rand(b) * 3, tall, 14, ['brick', 'brick', 'deco', 'brick', 'condo'][b % 5]);
    }
    for (let s = 60; s < LENGTH; s += 31) {
        b++;
        if (!whitneyLot(s, 10)) put(s, 82, b * 5.9 + 700, 17 + rand(b) * 6, 34 + rand(b * 5) * 40, 18, ['deco', 'glass', 'brick', 'condo'][b % 4]);
    }

    if (hand > 0) {
        const museum = whitney();
        museum.position.set(WHITNEY, 0, 58);
        museum.rotation.y = PI;
        const park = littleIsland();
        park.position.set(158, 0, -76); // out past the trees, where it shows from the road
        group.add(museum, park);
        // Hudson Yards closes the view uptown.
        for (let i = 0; i < 7; i++) put(LENGTH + 10 + rand(i * 3) * 90, 40 + i * 17, 1300 + i * 7, 24, 95 + rand(i * 5) * 75, 24, i % 3 ? 'glass' : 'deco');
    } else {
        // Downtown: the Freedom Tower above everything, Battery Park City at the water.
        const tower = oneWorldTrade();
        tower.scale.setScalar(1.4);
        tower.position.set(-476, 0, 66);
        tower.rotation.y = 0.35;
        group.add(tower);
        for (let i = 0; i < 9; i++) {
            const s = LENGTH + 5 + rand(i * 3 + 1) * 120;
            const d = 30 + i * 15;
            if (Math.abs(d - 66) > 20 || Math.abs(START + s - 476) > 24) put(s, d, 1400 + i * 9, 22 + rand(i) * 8, 70 + rand(i * 7) * 62, 22, ['glass', 'deco', 'glass', 'condo'][i % 4]);
        }
        for (let i = 0; i < 4; i++) put(LENGTH + 16 + i * 30, 6 - (i % 2) * 14, 1500 + i * 9, 22, 48 + rand(i * 5) * 40, 20, i % 2 ? 'glass' : 'brick');
    }
    return group;
}

const WHITNEY = 152;

// The Whitney: pale steel, stacked and off-center, terraces stepping down one side.
// The front faces +z; the side the drive sees first is +x.
function whitney() {
    const k = new Kit(560);
    const steel = 0xa4b4c0;
    const pale = 0xbccad4;
    k.box('leaf', 0x4a4c50, 46, 0.3, 26, 0, 0, 0);
    k.box('pane', 0x20303c, 38, 5.6, 19, 0, 0.3, 0);
    for (let i = 0; i < 9; i++) k.box('glow', 0xffd09a, 3.5, 4.2, 0.1, -16 + i * 4, 0.8, 9.55, null, 0.85);
    for (let i = 0; i < 4; i++) k.box('glow', 0xffd09a, 0.1, 4.2, 3.6, 19.05, 0.8, -6.4 + i * 4.3, null, 0.85);
    k.box('leaf', steel, 42, 9.5, 24, 0, 5.9, 0);
    k.box('leaf', pale, 36, 8.5, 22, -3, 15.4, -0.5);
    k.prism('leaf', steel, [[-20, 23.9], [11, 23.9], [8, 35], [-17, 37.5]], 19, 0, 0, -10);
    k.box('leaf', pale, 12, 5, 9, -9, 36, -2);
    for (const x of [-13, -6]) k.cyl('leaf', 0x8a98a4, 1, 1, 5, x, 40.5, -2, 12);
    // Panel seams, then the long gallery windows.
    for (let i = 0; i < 14; i++) k.box('leaf', 0x7c8c98, 0.08, 9.5, 0.06, -20 + i * 3.1, 5.9, 12.02);
    for (let i = 0; i < 12; i++) k.box('leaf', 0x90a0ac, 0.08, 8.5, 0.06, -20 + i * 3.1, 15.4, 10.52);
    k.box('glow', 0xffe2ba, 25, 4.6, 0.12, -5, 17.4, 10.56, null, 0.95);
    for (let i = 0; i < 8; i++) k.box('leaf', 0x38444e, 0.16, 4.6, 0.1, -17 + i * 3.4, 17.4, 10.66);
    k.box('glow', 0xffe2ba, 11, 3, 0.12, 8, 8.6, 12.06, null, 0.75);
    k.box('glow', 0xffe2ba, 14, 3.6, 0.12, -6, 27, 9.06, null, 0.8);
    for (const [y, z, w] of [[8.8, -3, 9], [18.2, 0, 11]]) k.box('glow', 0xffe2ba, 0.12, 3, w, y < 10 ? 21.06 : 15.06, y, z, null, 0.8);
    // Terraces with rails, people and an outside stair.
    for (const [x, y, w] of [[18, 15.4, 6], [13, 23.9, 4]]) {
        for (const h of [0.55, 1.1]) for (const z of [-10, 10]) k.rod('metal', 0x5a646c, [x - w / 2, y + h, z], [x + w / 2, y + h, z], 0.05, 1, 4);
        k.rod('metal', 0x5a646c, [x + w / 2, y + 1.1, -10], [x + w / 2, y + 1.1, 10], 0.05, 1, 4);
        k.box('glow', 0xffc890, 0.1, 0.12, 18, x + w / 2 - 0.2, y + 0.05, 0, null, 1.6);
        for (let i = 0; i < 6; i++) k.cyl('leaf', [0x1c1c22, 0xe8e0d0, 0x8a2c28][i % 3], 0.2, 0.16, 1.7, x + (rand(i) - 0.5) * w * 0.6, y, -8 + i * 3.1, 6);
    }
    for (let f = 0; f < 2; f++) k.rod('metal', 0x5a646c, [17, 15.4, f ? 2 : -7], [15, 23.9, f ? -7 : 2], 0.22, 1, 4);
    const name = picture(1024, 160, (g) => {
        g.clearRect(0, 0, 1024, 160);
        g.fillStyle = '#ffffff';
        g.font = '700 150px "Helvetica Neue", Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('WHITNEY', 512, 86, 1000);
    }, 1.6, true);
    k.mesh(new THREE.PlaneGeometry(17, 2.7).translate(-8, 11.4, 12.12), name);
    k.mesh(new THREE.PlaneGeometry(10.5, 1.9).rotateY(PI / 2).translate(21.12, 13.2, 6.2), name);
    return k.build();
}

// Little Island: a rolling park on a cluster of concrete tulips. The shore is at +z.
function littleIsland() {
    const k = new Kit(570);
    const rise = (x, z) => 4.2 + Math.sin(x * 0.11 + 0.6) * 1.5 + Math.cos(z * 0.13 - 0.4) * 1.3 + Math.max(0, (-x - z) * 0.09);
    let n = 0;
    for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) {
        const x = col * 4.7 + (row & 1) * 2.35;
        const z = row * 4.1;
        if (Math.pow(Math.abs(x) / 25, 3) + Math.pow(Math.abs(z) / 21, 3) > 1) continue;
        n++;
        const h = rise(x, z);
        k.add('leaf', [0xe2dccf, 0xbdb5a6, 0xd0c8b9][(n * 7) % 3], new THREE.LatheGeometry([[0.4, -1], [0.42, h - 3.6], [0.8, h - 2.6], [1.7, h - 1.3], [2.3, h - 0.4], [2.35, h + 0.1]].map((p) => new THREE.Vector2(...p)), 9).translate(x, 0, z));
        k.cyl('leaf', [0x4a6a30, 0x587838, 0x6a7a34][n % 3], 2.45, 2.2, 0.5, x, h, z, 9);
        if (n % 3 === 0) k.at(x, h + 0.3, z, n, () => shadeTree(k, 1 + (n % 3), [0x5e7c34, 0xb08a2c, 0x486a2c][n % 3], { clear: 1.4, reach: 2.2, leaves: 26, card: 1.7 }));
        if (n % 4 === 1) k.ball('glow', 0xffd090, 0.2, x + 1, h + 1.6, z + 1, 3.4, 8);
    }
    for (const x of [-15, 14]) {
        const h = rise(x, 17);
        k.box('leaf', 0x9a9288, 4.6, 0.5, 60, x, h / 2 - 0.3, 46, [Math.atan2(h, 60), 0, 0]);
        for (const e of [-2.2, 2.2]) k.rod('glow', 0xffc888, [x + e, h + 0.5, 16], [x + e, 0.9, 76], 0.06, 1.5, 4);
    }
    return k.build();
}

// New Jersey, low and hazy across the river.
export function jerseyShore() {
    const k = new Kit(580);
    k.box('leaf', 0x2a2c3a, 2400, 3, 30, 0, -1, -14);
    for (let i = 0; i < 130; i++) k.ball('glow', i % 5 ? 0xffc890 : 0xff8a50, 0.7, (rand(i) - 0.5) * 2100, 2.6, 2, 1.6, 5);
    return k.build();
}
