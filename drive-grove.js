// Grove Street, New York: the corner building from the sitcom, brick townhouses,
// big autumn trees and parked cars.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, guests, picture, rand } from './drive-landmarks.js?v=4';

const PI = Math.PI;

function brickwork(base, spread, mortar, banded = false) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = mortar;
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 32; y++) for (let x = -1; x < 9; x++) {
        const v = rand(x * 17 + y * 59) - 0.5;
        g.fillStyle = `rgb(${base.map((n, i) => Math.round(n + v * spread[i])).join(',')})`;
        g.fillRect((x + (y % 2) / 2) * 60 + 1.5, y * 16 + 1.5, 57, 13);
    }
    if (banded) for (const y of [0, 128, 256, 384]) { // every eighth course is set back
        g.fillStyle = 'rgba(30,20,12,0.5)';
        g.fillRect(0, y, 512, 6);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.07 });
}

// A flat brick face in the plane z = 0 of the current frame, x centered.
function brickFace(k, material, w, y0, y1, x = 0, z = 0) {
    const geo = new THREE.PlaneGeometry(w, y1 - y0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.4, uv.getY(i) * (y1 - y0) / 2.4);
    k.mesh(geo.translate(x, (y0 + y1) / 2, z), material);
}

function sash(k, x, y, w, h, seed, { arched = false, frame = 0x1c3030, trim = 0xc9b48e, lit = 0.5 } = {}) {
    const on = rand(seed * 3.7 + 1) < lit;
    const [glass, color, power] = on ? ['glow', [0xffc27a, 0xffd9a0, 0xffb060][Math.floor(rand(seed) * 3)], 0.55 + rand(seed * 5) * 0.4] : ['pane', 0x2a3644, 1];
    k.at(x, y, 0, 0, () => {
        if (arched) {
            const shape = (r, tall) => {
                const s = new THREE.Shape();
                s.moveTo(-r, 0);
                s.lineTo(r, 0);
                s.lineTo(r, tall - r);
                s.absarc(0, tall - r, r, 0, PI, false);
                return s;
            };
            const layer = (r, tall, z) => new THREE.ExtrudeGeometry(shape(r, tall), { depth: z, bevelEnabled: false, curveSegments: 10 });
            k.add('matte', trim, layer(w / 2 + 0.22, h + 0.22, 0.07));
            k.add('matte', frame, layer(w / 2 + 0.03, h + 0.03, 0.1));
            k.add(glass, color, new THREE.ShapeGeometry(shape(w / 2 - 0.07, h - 0.07), 10).translate(0, 0.05, 0.12), power);
        } else {
            k.box('matte', trim, w + 0.5, 0.26, 0.16, 0, h + 0.02, 0.05);
            k.box('matte', frame, w + 0.06, h, 0.1, 0, 0, 0.05);
            k.box(glass, color, w - 0.12, h - 0.12, 0.05, 0, 0.06, 0.09, null, power);
        }
        k.box('matte', frame, w, 0.08, 0.06, 0, h * 0.5, 0.12);
        if (on && rand(seed * 9) > 0.45) k.box('matte', 0xe8dcc4, w - 0.14, h * 0.22, 0.02, 0, h * 0.72 - (arched ? h * 0.12 : 0), 0.125); // blind
        k.box('matte', trim, w + 0.3, 0.13, 0.28, 0, -0.13, 0.08);
    });
}

function planter(k, x, z, size, seed) {
    k.cyl('matte', [0x9a4a2a, 0x2a2c30][seed % 2], 0.16 * size, 0.22 * size, 0.4 * size, x, 0, z, 12);
    for (let i = 0; i < 9; i++) k.ball('leaf', [0x3a6a34, 0x4a7a3a][i % 2], (0.12 + rand(seed + i) * 0.1) * size, x + (rand(seed * 3 + i) - 0.5) * 0.42 * size, (0.5 + rand(seed * 5 + i) * 0.55) * size, z + (rand(seed * 7 + i) - 0.5) * 0.42 * size, 1, 6);
}

// What shows through the windows: brick wall, pendant lamps, an orange couch, regulars.
const coffeeRoom = (seed, couch) => picture(1024, 420, (g) => {
    const wall = g.createLinearGradient(0, 0, 0, 420);
    wall.addColorStop(0, '#6a3418');
    wall.addColorStop(0.55, '#b0683a');
    wall.addColorStop(1, '#4a2410');
    g.fillStyle = wall;
    g.fillRect(0, 0, 1024, 420);
    for (let y = 0; y < 300; y += 15) for (let x = -30; x < 1024; x += 44) {
        g.fillStyle = `rgba(${rand(x + y) > 0.5 ? '255,190,130' : '40,14,4'},0.1)`;
        g.fillRect(x + (y % 30 ? 22 : 0), y, 42, 13);
    }
    for (let i = 0; i < 3; i++) { // framed posters
        g.fillStyle = '#2a1408';
        g.fillRect(90 + i * 330, 84, 118, 92);
        g.fillStyle = ['#d8b070', '#5a8a8a', '#c86a3a'][(i + seed) % 3];
        g.fillRect(98 + i * 330, 92, 102, 76);
    }
    for (let x = 70; x < 1024; x += 175) { // pendant lamps
        const glow = g.createRadialGradient(x, 74, 4, x, 74, 105);
        glow.addColorStop(0, 'rgba(255,236,190,0.95)');
        glow.addColorStop(0.2, 'rgba(255,200,120,0.5)');
        glow.addColorStop(1, 'rgba(255,170,80,0)');
        g.fillStyle = glow;
        g.fillRect(x - 105, 0, 210, 180);
        g.fillStyle = '#1c0e06';
        g.fillRect(x - 1.5, 0, 3, 56);
        g.fillRect(x - 17, 54, 34, 9);
    }
    const person = (x, y, top, hair, skin) => {
        g.fillStyle = top;
        g.beginPath();
        g.ellipse(x, y + 74, 40, 58, 0, 0, PI * 2);
        g.fill();
        g.fillStyle = skin;
        g.beginPath();
        g.ellipse(x, y, 18, 23, 0, 0, PI * 2);
        g.fill();
        g.fillStyle = hair;
        g.beginPath();
        g.ellipse(x, y - 9, 21, 18, 0, PI, 0);
        g.fill();
    };
    if (couch) {
        person(330, 226, '#2a4a6a', '#2a1810', '#e8b890');
        person(436, 232, '#8a2a3a', '#c89850', '#f0c4a0');
        person(560, 226, '#4a6a4a', '#1a100a', '#d8a078');
        g.fillStyle = '#c8581c';
        g.beginPath();
        g.roundRect(230, 292, 430, 92, 26);
        g.fill();
        g.fillStyle = '#e07028';
        for (const x of [262, 390, 518]) {
            g.beginPath();
            g.roundRect(x, 316, 120, 40, 14);
            g.fill();
        }
        g.fillStyle = '#a84414';
        for (const x of [214, 640]) {
            g.beginPath();
            g.roundRect(x, 286, 44, 104, 20);
            g.fill();
        }
        person(800, 250, '#d8c8a8', '#4a2c18', '#e8b890');
    } else {
        for (let i = 0; i < 5; i++) person(110 + i * 195, 238 + (i % 2) * 12, ['#2a4668', '#d8c8a8', '#7a3a4a', '#3a5a3a', '#26262c'][(i + seed) % 5], ['#1c1410', '#c89850', '#4a2c18'][(i + seed) % 3], ['#f0c4a0', '#8a5434', '#e0a880'][i % 3]);
        g.fillStyle = '#5a2a12';
        for (let i = 0; i < 3; i++) g.fillRect(150 + i * 300, 330, 160, 12);
    }
    g.fillStyle = 'rgba(30,12,4,0.65)';
    g.fillRect(0, 392, 1024, 28);
}, 0.95);

const sign = (text, sub) => picture(512, 128, (g) => {
    g.fillStyle = '#0a5a34';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#eef6ee';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.font = '700 82px "Helvetica Neue", Arial, sans-serif';
    g.fillText(text, 34, 68);
    g.font = '700 46px "Helvetica Neue", Arial, sans-serif';
    g.fillText(sub, 40 + (text.length > 5 ? 330 : 270), 52);
}, 0.55);

// The old curled New York lamppost.
function crookLamp(k, x, z, ry, streets) {
    k.at(x, 0, z, ry, () => {
        const iron = 0x16181c;
        k.lathe('metal', iron, [[0.3, 0], [0.3, 0.25], [0.2, 0.4], [0.17, 1], [0.2, 1.08], [0.09, 1.25], [0.065, 5.6]], 0, 0, 0, 14);
        const curl = [];
        for (let i = 0; i <= 20; i++) {
            const a = PI - (i / 20) * PI * 1.35;
            curl.push(new THREE.Vector3(0.62 + Math.cos(a) * 0.62, 5.6 + Math.sin(a) * 0.75, 0));
        }
        k.add('metal', iron, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 26, 0.045, 7));
        k.lathe('metal', iron, [[0.05, 5.42], [0.2, 5.3], [0.27, 5.12], [0.27, 5.06]], 1.12, 0, 0, 16);
        k.ball('glow', 0xffd090, 0.21, 1.12, 5.02, 0, 3.2, 14);
        streets?.forEach(([text, sub, turn], i) => k.at(0, 3.5 + i * 0.36, 0, turn, () => {
            for (const s of [0, PI]) k.at(0, 0, 0, s, () => k.mesh(new THREE.PlaneGeometry(1.25, 0.31).translate(s ? -0.7 : 0.7, 0, 0.025), sign(text, sub)));
        }));
    });
}

// Bedford and Grove: six stories of tan brick, a maroon cornice, a fire escape, a red
// corner cafe. +z faces the road, +x faces the traffic coming up to it.
export function friendsBuilding() {
    const k = new Kit(190);
    const [W, D] = [20, 9.4];
    const base = 4.5;
    const floor = 3.25;
    const top = base + floor * 5 + 0.7;
    const brick = brickwork([176, 146, 108], [46, 42, 34], '#6e5a42', true);
    const trim = 0xcbb48c;
    const maroon = 0x5a1c22;
    const red = 0xc01c14;
    const cafe = 6.6; // how far the cafe runs along the long side

    k.box('matte', 0x2a2220, W - 0.1, top - 0.1, D - 0.1);
    const sides = [
        { ry: 0, x: 0, z: D / 2, w: W, bays: 6 },
        { ry: PI / 2, x: W / 2, z: 0, w: D, bays: 3 },
        { ry: -PI / 2, x: -W / 2, z: 0, w: D, bays: 3 },
        { ry: PI, x: 0, z: -D / 2, w: W, bays: 6 }
    ];
    sides.forEach(({ ry, x, z, w, bays }, s) => k.at(x, 0, z, ry, () => {
        brickFace(k, brick, w, 0, top);
        if (s === 3) return;
        for (let f = 0; f < 5; f++) {
            const y = base + 0.75 + f * floor;
            const arched = f === 1 || f === 4;
            for (let i = 0; i < bays; i++) {
                const wx = ((i + 0.5) / bays - 0.5) * (w - 0.9);
                sash(k, wx, y, 1.15, arched ? 2.2 : 2.05, 40 * s + f * 7 + i, { arched, trim, lit: 0.55 });
                if (f === 1) { // carved panels between the second and third floors
                    k.box('matte', trim, 0.8, 0.62, 0.08, wx, y - 0.95, 0.03);
                    k.box('matte', 0x8a7450, 0.5, 0.36, 0.05, wx, y - 0.82, 0.08);
                }
                if (rand(s * 31 + f * 5 + i * 3) > 0.84) k.box('metal', 0xc4c4be, 0.7, 0.42, 0.5, wx, y + 0.02, 0.3);
            }
            k.box('matte', trim, w + 0.1, 0.16, 0.14, 0, base + 0.42 + f * floor, 0.04);
        }
        // Deep maroon cornice on brackets.
        k.box('matte', maroon, w + 0.3, 0.55, 0.3, 0, top - 0.6, 0.12);
        k.box('matte', maroon, w + 1.7, 0.3, 1, 0, top + 0.32, 0.4);
        k.box('matte', 0x702830, w + 1.9, 0.12, 1.12, 0, top + 0.6, 0.42);
        for (let i = 0; i < w / 0.72; i++) k.box('matte', 0x702830, 0.22, 0.5, 0.62, (i + 0.5) * 0.72 - w / 2, top - 0.16, 0.42);
    }));

    // The cafe: red wood around a grid of small panes, blue awnings, wrapped round the corner.
    const front = (w, seed, door) => {
        k.box('matte', red, w, base, 0.16, 0, 0, 0.06);
        k.box('matte', 0xd82a1c, w + 0.1, 0.24, 0.32, 0, base - 0.18, 0.12);
        const gw = w - 1.1 - (door ? 1.5 : 0);
        const gx = (w - gw) / 2 - 0.45;
        k.mesh(new THREE.PlaneGeometry(gw, 2.5).translate(gx, 2.05, 0.16), coffeeRoom(seed, !door));
        const cols = Math.round(gw / 0.72);
        for (let i = 0; i <= cols; i++) k.box('matte', red, i % 3 ? 0.055 : 0.13, 2.6, 0.1, gx + (i / cols - 0.5) * gw, 0.75, 0.2);
        for (let i = 0; i <= 4; i++) k.box('matte', red, gw + 0.1, i % 4 ? 0.055 : 0.13, 0.1, gx, 0.75 + i * 0.63, 0.2);
        k.box('matte', 0x9a140e, gw + 0.1, 0.62, 0.1, gx, 0.08, 0.18);
        if (door) {
            const x = -w / 2 + 1.05;
            k.box('matte', 0x14100e, 1.25, 2.9, 0.1, x, 0, 0.16);
            k.box('glow', 0xffb866, 0.82, 1.7, 0.06, x, 0.95, 0.2, null, 0.85);
            k.box('matte', red, 0.06, 1.7, 0.05, x, 0.95, 0.25);
            k.ball('metal', 0xe0b050, 0.05, x + 0.48, 1.15, 0.26);
        }
        // Awning
        const slope = Math.atan2(0.75, 1.5);
        const blue = 0x20389a;
        k.box('leaf', blue, w - 0.7, 0.04, Math.hypot(0.75, 1.5), 0.05, 3.72, 0.92, [slope, 0, 0]);
        k.box('leaf', 0x182c80, w - 0.7, 0.34, 0.03, 0.05, 3.04, 1.66);
        for (let i = 0; i < w * 1.4; i++) k.ball('glow', 0xffb458, 0.045, -w / 2 + 0.6 + i * (w - 1.2) / (w * 1.4 - 1), 3.0, 1.6, 4, 6);
    };
    k.at(W / 2, 0, 0, PI / 2, () => front(D, 5, true));
    k.at(W / 2 - cafe / 2, 0, D / 2, 0, () => front(cafe, 2, false));
    k.box('matte', red, 0.4, base, 0.4, W / 2, 0, D / 2);
    // The rest of the ground floor is stone, with the apartments' door.
    k.at((-cafe) / 2, 0, D / 2, 0, () => {
        const w = W - cafe;
        for (let y = 0; y < 4.2; y += 0.6) k.box('matte', 0xb09a74, w, 0.54, 0.12, 0, y, 0.04);
        for (const x of [-4.6, -2.2, 3.9]) sash(k, x, 1.1, 1.15, 2.3, 300 + x, { arched: true, trim, lit: 0.8 });
        k.box('matte', trim, 2, 3.3, 0.3, 1, 0, 0.1);
        k.box('matte', 0x241612, 1.3, 2.7, 0.2, 1, 0, 0.2);
        k.box('glow', 0xffc27a, 0.9, 1.3, 0.06, 1, 1.2, 0.31, null, 0.9);
        for (const s of [-1, 1]) k.ball('glow', 0xffd090, 0.14, 1 + s * 1.25, 2.5, 0.35, 3);
    });

    // Fire escape down the side that faces you.
    k.at(W / 2, 0, 0, PI / 2, () => {
        const iron = 0x3c181c;
        const [x0, x1] = [-3.9, 1.5];
        const mid = (x0 + x1) / 2;
        const deck = (f) => base + 0.5 + f * floor;
        for (let f = 0; f < 5; f++) {
            const y = deck(f);
            for (let i = 0; i < 6; i++) k.box('patio', iron, x1 - x0, 0.05, 0.09, mid, y, 0.22 + i * 0.2);
            for (const h of [0.45, 0.95]) {
                k.box('patio', iron, x1 - x0, 0.045, 0.045, mid, y + h, 1.28);
                for (const x of [x0, x1]) k.box('patio', iron, 0.045, 0.045, 1.1, x, y + h, 0.74);
            }
            for (let i = 0; i <= 18; i++) k.box('patio', iron, 0.03, 0.95, 0.03, x0 + (i / 18) * (x1 - x0), y, 1.28);
            for (const x of [x0 + 0.3, x1 - 0.3]) k.rod('patio', iron, [x, y, 1.2], [x, y - 0.85, 0.1], 0.03);
            if (f === 4) continue;
            // Stairs switch back from deck to deck.
            const s = f % 2 ? 1 : -1;
            const [a, b] = [mid - s * 1.5, mid + s * 1.5];
            for (const z of [0.62, 1.12]) {
                k.rod('patio', iron, [a, y, z], [b, y + floor, z], 0.035);
                k.rod('patio', iron, [a, y + 0.85, z], [b, y + floor + 0.85, z], 0.02);
            }
            for (let i = 1; i < 12; i++) k.box('patio', iron, 0.24, 0.03, 0.5, a + (b - a) * (i / 12), y + floor * (i / 12), 0.87);
        }
        for (const x of [-3.7, -3.35]) k.rod('patio', iron, [x, deck(0), 1.2], [x, 3.1, 1.2], 0.025);
    });

    // Sidewalk: red chairs, plants, people with coffee, the corner lamppost.
    k.box('matte', 0x5c5a58, W + 12, 0.05, D + 8, 2, -0.01, 1);
    const { espresso, sitter, stander } = guests(k);
    const table = (x, z, ry, n) => k.at(x, 0.04, z, ry, () => {
        k.cyl('patio', 0x7a3c1a, 0.34, 0.34, 0.03, 0, 0.72, 0, 18);
        k.cyl('metal', 0x1c1c20, 0.03, 0.03, 0.72, 0, 0, 0, 8);
        k.cyl('glow', 0xffc27a, 0.03, 0.03, 0.06, 0, 0.75, 0.16, 8, 4);
        for (const s of [-1, 1]) k.at(s * 0.7, 0, 0, -s * PI / 2, () => {
            for (const cx of [-0.18, 0.18]) for (const cz of [-0.18, 0.18]) k.box('patio', red, 0.04, 0.46, 0.04, cx, 0, cz);
            k.box('patio', red, 0.42, 0.05, 0.42, 0, 0.44, 0);
            for (const cx of [-0.18, 0, 0.18]) k.box('patio', red, 0.04, 0.5, 0.03, cx, 0.48, -0.19);
            k.box('patio', red, 0.42, 0.07, 0.03, 0, 0.92, -0.19);
            if (!sitter(n + s, espresso)) espresso(0.1, 0.75, 0.5);
        });
    });
    k.at(W / 2, 0, 0, PI / 2, () => {
        table(-0.4, 2.5, 0.2, 61);
        table(1.9, 2.4, -0.2, 75);
        planter(k, -4.3, 0.9, 1.4, 3);
        planter(k, -2.2, 0.9, 1.1, 6);
        planter(k, 4.3, 1, 1.5, 9);
    });
    k.at(0, 0, D / 2, 0, () => {
        table(7.6, 2.3, 0.1, 83);
        table(5, 2.3, -0.15, 97);
        planter(k, 3.2, 0.9, 1.3, 11);
        for (const x of [-1.3, 0]) planter(k, x - 1.2, 0.8, 1.1, Math.round(20 + x * 3));
        k.at(-4.5, 0.04, 2, 1.2, () => stander(41, false));
        k.at(-5.2, 0.04, 2.3, 1.9, () => stander(52, false));
    });
    crookLamp(k, W / 2 + 2.6, D / 2 + 2.7, 2.4, [['Grove', 'St', -2.4], ['Bedford', 'St', -2.4 + PI / 2]]);
    return k.build();
}

// Brick townhouses with stoops, shoulder to shoulder.
export function townhouses(count, seed) {
    const k = new Kit(210 + seed);
    const w = 6.2;
    const bricks = [
        brickwork([150, 66, 44], [44, 26, 20], '#5a3428'), brickwork([128, 56, 42], [36, 22, 18], '#4a2c24'), brickwork([172, 104, 70], [40, 30, 24], '#6a4a38')
    ];
    // The end walls, since those are what you see coming.
    for (const s of [-1, 1]) k.at(s * (count * w / 2 - 0.02), 0, 0, s * PI / 2, () => {
        brickFace(k, bricks[seed % 3], 8.9, 0, 10.9);
        for (let f = 0; f < 3; f++) for (const x of [-2.6, 0.4, 2.8]) sash(k, x, 1.75 + f * 3.05, 1, 1.8, seed * 41 + f * 7 + x, { lit: 0.6 });
        k.box('matte', 0x3a2420, 8.9, 0.4, 0.3, 0, 10.5, 0.1);
        for (let b = 0; b < 90; b++) k.ball('leaf', [0x2c5228, 0x3c6430, 0x54702c][b % 3], 0.15 + rand(b) * 0.15, 4.2 - rand(b * 7) * (2.2 - rand(b * 3) * 1.6), 0.3 + rand(b * 3) * 8, 0.08, 1, 5);
    });
    for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * w;
        const n = seed * 13 + i;
        const h = 10.9 + Math.floor(rand(n) * 2) * 3 + rand(n * 3) * 0.4;
        const brick = bricks[Math.floor(rand(n * 5) * 3)];
        const stone = [0xb89c78, 0x8a5a44, 0xc8b89c][Math.floor(rand(n * 7) * 3)];
        const frame = [0x14181c, 0xe8e0d0, 0x1c2c26][Math.floor(rand(n * 9) * 3)];
        k.box('matte', 0x2c2220, w - 0.05, h, 8.9, x, 0, 0);
        k.at(x, 0, 4.5, 0, () => {
            brickFace(k, brick, w - 0.04, 0, h);
            k.box('matte', stone, w - 0.04, 1.2, 0.1, 0, 0, 0.02);
            for (let f = 0; f * 3 + 4 < h; f++) for (const dx of [-1.9, 0, 1.9]) {
                if (f === 0 && dx > 0) continue;
                sash(k, dx, 1.75 + f * 3.05, 1, f ? 1.8 : 2.15, n * 17 + f * 5 + dx, { frame, trim: stone, lit: 0.6 });
            }
            // Cornice
            const dark = [0x241c1a, 0x3a2420, 0x26302c][n % 3];
            k.box('matte', dark, w, 0.5, 0.3, 0, h - 0.5, 0.12);
            k.box('matte', dark, w + 0.05, 0.18, 0.7, 0, h, 0.25);
            for (let b = 0; b < 7; b++) k.box('matte', dark, 0.16, 0.42, 0.45, (b - 3) * 0.95, h - 0.42, 0.24);
            // Stoop, door, iron rails
            const dx = 1.9;
            for (let s = 0; s < 7; s++) k.box('matte', stone, 1.7, 0.2, 0.32 * (7 - s), dx, s * 0.2, 0.16 * (7 - s));
            k.box('matte', stone, 1.6, 2.95, 0.22, dx, 1.4, 0.06);
            k.box('matte', [0x1c2c40, 0x5a1a16, 0x1c3a28, 0x16140f][Math.floor(rand(n * 11) * 4)], 1.1, 2.15, 0.2, dx, 1.4, 0.12);
            k.box('glow', 0xffcf90, 1.1, 0.34, 0.2, dx, 3.65, 0.12, null, 1.1);
            k.ball('glow', 0xffc070, 0.1, dx - 0.95, 3.3, 0.3, 4, 8);
            for (const s of [-1, 1]) {
                k.rod('metal', 0x18181c, [dx + s * 0.82, 0.95, 2.2], [dx + s * 0.82, 2.35, 0.1], 0.03);
                k.cyl('metal', 0x18181c, 0.05, 0.05, 1, dx + s * 0.82, 0, 2.2, 8);
                for (let b = 1; b < 7; b++) k.box('metal', 0x18181c, 0.025, 0.9, 0.025, dx + s * 0.82, b * 0.2, 2.2 - b * 0.3);
            }
            // Area railing and greenery
            for (let b = 0; b <= 14; b++) k.box('metal', 0x18181c, 0.03, 0.95, 0.03, -3 + b * 0.27, 0, 1.75);
            k.box('metal', 0x18181c, 3.9, 0.045, 0.045, -1.1, 0.88, 1.75);
            for (let b = 0; b < 7; b++) k.ball('leaf', [0x35602f, 0x4a7438][b % 2], 0.24 + rand(n + b) * 0.16, -2.8 + b * 0.55, 0.35 + rand(n * 3 + b) * 0.2, 1.1, 1, 6);
            if (rand(n * 15) > 0.6) for (let b = 0; b < 60; b++) { // ivy
                const v = rand(n + b * 3);
                k.ball('leaf', [0x2c5228, 0x3c6430, 0x54702c][b % 3], 0.14 + rand(b) * 0.14, -2.9 + rand(b * 7) * (1.3 - v), 0.4 + v * (h - 3), 0.08, 1, 5);
            }
        });
    }
    k.box('matte', 0x5c5a58, count * w, 0.05, 6, 0, -0.01, 6.6);
    return k.build();
}

// A street tree old enough to reach over the road, turning gold.
export function groveTree(seed) {
    const k = new Kit(seed);
    const bark = 0x2e231c;
    const lean = (rand(seed) - 0.5) * 0.5;
    k.cyl('matte', bark, 0.27, 0.17, 3.3, 0, 0, 0, 9);
    const leaves = [[], [], []];
    const clump = (cx, cy, cz, r, n, id) => {
        for (let i = 0; i < n; i++) {
            const a = rand(id + i * 3.1) * PI * 2;
            const v = rand(id + i * 5.3) * 2 - 1;
            const d = r * Math.cbrt(rand(id + i * 7.7) * 0.85 + 0.15);
            const s = 0.075 + rand(id + i * 1.7) * 0.08;
            const geo = new THREE.PlaneGeometry(s * 1.6, s).rotateX(rand(i * 11 + id) * 6).rotateY(rand(i * 13 + id) * 6);
            leaves[Math.floor(rand(id + i * 9.1) ** 1.6 * 3)].push(geo.translate(cx + Math.cos(a) * d * Math.sqrt(1 - v * v), cy + v * d * 0.62, cz + Math.sin(a) * d * Math.sqrt(1 - v * v)));
        }
    };
    for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + rand(seed + i) * 0.7;
        const reach = 1.7 + rand(seed + i * 3) * 1.3;
        const fork = [Math.cos(a) * reach * 0.45 + lean, 4.7 + rand(seed + i * 5) * 0.5, Math.sin(a) * reach * 0.45];
        const tip = [Math.cos(a) * reach + lean, 6 + rand(seed + i * 7) * 1.7, Math.sin(a) * reach];
        k.rod('matte', bark, [0, 3 + i * 0.07, 0], fork, 0.085, 1, 6);
        k.rod('matte', bark, fork, tip, 0.05, 1, 5);
        clump(...tip, 1.4, 260, seed * 7 + i * 31);
    }
    clump(lean, 7.7, 0, 1.75, 380, seed * 11);
    const tones = [[0xb8862a, 0x8a8a34, 0xc86a22], [0x7a8a34, 0xb09030, 0x5a7430], [0xc89a30, 0xb8702a, 0x8a8a34]][seed % 3];
    leaves.forEach((list, i) => { if (list.length) k.add('leaf', tones[i], mergeGeometries(list)); });
    const fallen = [];
    for (let i = 0; i < 90; i++) {
        const s = 0.1 + rand(i) * 0.08;
        const r = 0.5 + rand(seed + i * 5) * 3;
        const a = rand(seed + i * 3) * 6.3;
        fallen.push(new THREE.PlaneGeometry(s * 1.4, s).rotateX(-PI / 2).rotateY(rand(i * 7) * 6).translate(Math.cos(a) * r, 0.055, Math.sin(a) * r));
    }
    k.add('leaf', tones[0], mergeGeometries(fallen));
    // Iron tree guard
    for (let i = 0; i < 16; i++) {
        const e = [-0.75, -0.25, 0.25, 0.75][i % 4];
        const [gx, gz] = [[e, -0.75], [0.75, e], [-e, 0.75], [-0.75, -e]][i >> 2];
        k.box('metal', 0x18181c, 0.03, 0.5, 0.03, gx, 0, gz);
    }
    for (const s of [-1, 1]) {
        k.box('metal', 0x18181c, 1.5, 0.03, 0.03, 0, 0.42, s * 0.75);
        k.box('metal', 0x18181c, 0.03, 0.03, 1.5, s * 0.75, 0.42, 0);
    }
    return k.build();
}

// Parked at the curb, nose along +z. Lights off.
export function parkedCar(seed) {
    const k = new Kit(seed);
    const suv = rand(seed * 3) > 0.5;
    const paint = [0x7a1c1a, 0x1c2a44, 0x9aa0a6, 0x1a1c20, 0x3a4a3c, 0xc8c8c4, 0x5a2c1c][Math.floor(rand(seed) * 7)];
    const roof = suv ? 1.72 : 1.42;
    const extrude = (points, half, bevel) => {
        const shape = new THREE.Shape();
        shape.moveTo(...points[0]);
        shape.splineThru(points.slice(1).map((p) => new THREE.Vector2(...p)));
        return new THREE.ExtrudeGeometry(shape, { depth: half * 2 - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 24 })
            .translate(0, 0, -half + bevel).rotateY(-PI / 2);
    };
    const tail = suv ? 0.98 : 0.92;
    k.add('paint', paint, extrude([[-2.2, 0.32], [-2.27, 0.6], [-2.2, tail], [-1.5, tail + 0.06], [0, 0.96], [0.95, 0.94], [1.75, 0.82], [2.18, 0.66], [2.24, 0.42], [2.12, 0.28], [0, 0.26], [-2.1, 0.27], [-2.2, 0.32]], 0.9, 0.14));
    const back = suv ? -2.02 : -1.65;
    k.add('pane', 0x10151c, extrude([[back, 0.9], [back + (suv ? 0.12 : 0.6), roof - 0.1], [back + (suv ? 0.5 : 1.1), roof], [-0.1, roof], [0.35, roof - 0.1], [1.12, 0.9], [0, 0.86], [back, 0.9]], 0.77, 0.12));
    k.add('paint', paint, new THREE.BoxGeometry(1.24, 0.05, suv ? 2 : 1).translate(0, roof - 0.005, suv ? -0.75 : -0.35));
    for (const s of [-1, 1]) {
        for (const z of [-1.36, 1.36]) {
            k.add('matte', 0x0c0c0e, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20).rotateZ(PI / 2).translate(s * 0.82, 0.34, z));
            k.add('metal', 0xa8acb2, new THREE.CylinderGeometry(0.21, 0.21, 0.25, 12).rotateZ(PI / 2).translate(s * 0.83, 0.34, z));
        }
        for (const z of [0.32, -0.72]) k.box('paint', paint, 0.03, roof - 0.98, 0.07, s * 0.745, 0.93, z);
        k.box('patio', 0xa01410, 0.36, 0.14, 0.06, s * 0.62, 0.7, -2.24);
        k.box('pane', 0xdfe8ee, 0.36, 0.13, 0.08, s * 0.6, 0.62, 2.12);
        k.box('paint', paint, 0.2, 0.13, 0.14, s * 0.97, 0.95, 0.72);
    }
    k.box('patio', 0xe8dcc0, 0.46, 0.17, 0.03, 0, 0.55, -2.27);
    return k.build();
}
