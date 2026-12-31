// Particular places along the way: the Czech Stop, Pon Pon, the Cloak Room, and the
// Charleston marsh with its golf cart. Fronts face +z, meters.
import * as THREE from 'three';
import { Kit, archWindow, guests, picture, portico, rand } from './drive-landmarks.js?v=3';

const PI = Math.PI;
const lerp = THREE.MathUtils.lerp;
const SLAB = '"Cooper Black", "Rockwell Extra Bold", Rockwell, "Bookman Old Style", Georgia, serif';

const bricks = new Map();

function brickMaterial(name, base, spread, mortar) {
    if (bricks.has(name)) return bricks.get(name);
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = mortar;
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 32; y++) for (let x = -1; x < 9; x++) {
        const v = rand(x * 13 + y * 71);
        g.fillStyle = `rgb(${base.map((b, i) => Math.round(b + v * spread[i])).join()})`;
        g.fillRect((x + (y % 2) / 2) * 64 + 2, y * 16 + 2, 60, 12);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    const material = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: 0xffc79a, emissiveMap: map, emissiveIntensity: 0.09 });
    bricks.set(name, material);
    return material;
}
export const redBrick = () => brickMaterial('red', [112, 44, 32], [58, 34, 26], '#8a7a6c');
const darkBrick = () => brickMaterial('dark', [88, 36, 28], [54, 28, 22], '#4a3c34');
export const tanBrick = () => brickMaterial('tan', [186, 172, 144], [44, 42, 38], '#8c8270');

export function brickBox(k, material, w, h, d, x, y, z) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) {
        const [a, b] = size[Math.floor(i / 4)];
        uv.setXY(i, uv.getX(i) * a / 2.4, uv.getY(i) * b / 2.4);
    }
    k.mesh(geo.translate(x, y + h / 2, z), material);
}

// A flat shape in x and y with its texture stretched over its bounds.
function panel(k, points, z, material) {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))));
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - min.x) / (max.x - min.x), (uv.getY(i) - min.y) / (max.y - min.y));
    k.mesh(geo.translate(0, 0, z), material);
}

export const plate = (k, w, h, x, y, z, material) => k.mesh(new THREE.PlaneGeometry(w, h).translate(x, y, z), material);

// Nose toward -z, tail lamps toward +z.
function parkedCar(k, color, suv, x, z, turn = 0) {
    k.at(x, 0, z, turn, () => {
        const slab = (material, tone, points, width, power) => {
            const shape = new THREE.Shape();
            points.forEach(([a, b], i) => shape[i ? 'lineTo' : 'moveTo'](a, b));
            shape.closePath();
            const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 0.16, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 });
            k.add(material, tone, geo.rotateY(-PI / 2).translate((width - 0.16) / 2, 0, 0), power);
        };
        const belt = suv ? 1.08 : 0.94;
        const roof = suv ? 1.66 : 1.4;
        slab('metal', color, [[-2.3, 0.36], [-2.34, 0.7], [-2.1, belt - 0.12], [-1.0, belt], [2.1, belt], [2.3, belt - 0.12], [2.32, 0.5], [2.2, 0.34]], 1.84);
        const tail = suv ? 2.12 : 1.72;
        slab('pane', 0x0c1016, [[-1.05, belt], [-0.3, roof - 0.05], [suv ? 1.95 : 0.95, roof - 0.04], [tail, belt]], 1.6);
        slab('metal', color, [[-0.36, roof - 0.07], [-0.1, roof], [suv ? 1.7 : 0.7, roof], [suv ? 1.98 : 1.02, roof - 0.07]], 1.5);
        for (const s of [-1, 1]) {
            for (const wz of [-1.42, 1.38]) {
                k.add('matte', 0x0c0c0e, new THREE.CylinderGeometry(0.35, 0.35, 0.24, 20).rotateZ(PI / 2).translate(s * 0.83, 0.35, wz));
                k.add('metal', 0xc4c8ce, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 10).rotateZ(PI / 2).translate(s * 0.96, 0.35, wz));
            }
            k.box('glow', 0xd01810, 0.42, 0.13, 0.06, s * 0.64, belt - 0.26, 2.36, null, 0.9);
        }
        k.box('matte', 0xe8e8e4, 0.36, 0.17, 0.03, 0, 0.62, 2.41);
        k.box('matte', 0x14161a, 1.7, 0.16, 0.1, 0, 0.36, 2.34);
    });
}

// Pine boards, optionally with shingles near the peak.
const boards = (w, h, seed) => picture(1024, 512, (g, W, H) => {
    for (let x = 0; x < W; x += W / (w * 3.4)) {
        const v = rand(seed + x);
        g.fillStyle = `rgb(${74 + v * 44},${40 + v * 26},${20 + v * 15})`;
        g.fillRect(x, 0, W / (w * 3.4) - 2, H);
        for (let i = 0; i < 7; i++) {
            g.fillStyle = 'rgba(20,8,2,0.22)';
            g.fillRect(x + rand(x + i) * 14, rand(x * 3 + i) * H, 1.5, 40 + rand(i + x) * 90);
        }
    }
    for (let row = 0; row < 5; row++) for (let i = 0; i < 60; i++) {
        const v = rand(seed + row * 61 + i);
        g.fillStyle = `rgb(${66 + v * 40},${34 + v * 24},${18 + v * 12})`;
        g.fillRect(i * 18 + (row % 2) * 9, row * 26, 16, 24);
    }
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(0, 130, W, 4);
}, 0.34);

function lettering(text, fill, size, stretch = 1) {
    return picture(1536, 256, (g) => {
        g.clearRect(0, 0, 1536, 256);
        g.font = `900 ${size}px ${SLAB}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.translate(768, 132);
        g.scale(Math.min(stretch, 1440 / g.measureText(text).width), 1.12);
        g.strokeStyle = '#0c0704';
        g.lineWidth = 34;
        g.strokeText(text, 7, 9);
        g.strokeStyle = fill;
        g.lineWidth = 9;
        g.strokeText(text, 0, 0);
        g.fillStyle = fill;
        g.fillText(text, 0, 0);
    }, 1.05, true);
}

function redBand(text, font) {
    return picture(1536, 210, (g) => {
        g.clearRect(0, 0, 1536, 210);
        g.fillStyle = '#120402';
        g.beginPath();
        g.roundRect(4, 4, 1528, 202, 46);
        g.fill();
        g.fillStyle = '#c4140c';
        g.beginPath();
        g.roundRect(20, 16, 1496, 176, 38);
        g.fill();
        g.font = font;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(768, 108);
        g.scale(Math.min(1.3, 1400 / g.measureText(text).width), 1);
        g.strokeStyle = '#3a0400';
        g.lineWidth = 14;
        g.strokeText(text, 3, 4);
        g.fillStyle = '#ffe428';
        g.fillText(text, 0, 0);
    }, 0.95, true);
}

// The Czech Stop and Little Czech Bakery, West, Texas.
export function czechStop() {
    const k = new Kit(301);
    k.box('matte', 0x8a8274, 52, 0.05, 20, -3, -0.02, 6);
    for (let i = 0; i < 9; i++) k.box('matte', 0xf0ece0, 0.12, 0.01, 5.4, -14 + i * 3.5, 0.04, 5.6);

    // Storefront: dark frames, a lit bakery behind, pale brick at the right.
    const deep = -14;
    k.box('matte', 0x3a3028, 35, 5.2, 13.6, 0.5, 0, deep / 2 - 0.5);
    const bakery = picture(2048, 300, (g) => {
        const wall = g.createLinearGradient(0, 0, 0, 300);
        wall.addColorStop(0, '#ffe2a4');
        wall.addColorStop(0.5, '#d89a50');
        wall.addColorStop(1, '#4a2812');
        g.fillStyle = wall;
        g.fillRect(0, 0, 2048, 300);
        for (let i = 0; i < 12; i++) { // menu boards
            g.fillStyle = i % 3 ? '#4a1a10' : '#b01c10';
            g.fillRect(20 + i * 172, 22, 140, 52);
            g.fillStyle = '#ffe9b0';
            for (let j = 0; j < 4; j++) g.fillRect(32 + i * 172, 32 + j * 10, 60 + rand(i + j) * 50, 4);
        }
        for (let shelf = 0; shelf < 3; shelf++) { // kolaches by the tray
            const y = 170 + shelf * 40;
            g.fillStyle = '#fff2d0';
            g.fillRect(0, y, 2048, 5);
            for (let x = 6; x < 2040; x += 21) {
                g.fillStyle = '#c87828';
                g.beginPath();
                g.ellipse(x + 8, y - 7, 10, 8, 0, 0, PI * 2);
                g.fill();
                g.fillStyle = ['#a01828', '#f0b020', '#3a1a40', '#f4e4c0'][Math.floor(rand(x + shelf * 9) * 4)];
                g.beginPath();
                g.ellipse(x + 8, y - 9, 5, 3.4, 0, 0, PI * 2);
                g.fill();
            }
        }
        g.fillStyle = '#1c0e08';
        for (let i = 0; i < 9; i++) {
            const x = 90 + i * 230 + rand(i) * 80;
            g.beginPath();
            g.arc(x, 132, 17, 0, PI * 2);
            g.ellipse(x, 220, 31, 74, 0, 0, PI * 2);
            g.fill();
        }
    }, 0.85);
    plate(k, 24.4, 3.3, -3.6, 1.85, 0.32, bakery);
    for (let i = 0; i <= 14; i++) k.box('matte', 0x0e0c0a, i % 5 ? 0.12 : 0.34, 3.6, 0.24, -15.8 + i * 1.743, 0, 0.42);
    k.box('matte', 0x0e0c0a, 24.6, 0.14, 0.24, -3.6, 2.7, 0.42);
    brickBox(k, tanBrick(), 24.8, 0.6, 0.5, -3.6, 0, 0.4);
    brickBox(k, tanBrick(), 1.2, 3.6, 0.6, -16.5, 0, 0.3);
    brickBox(k, tanBrick(), 1.1, 3.6, 0.6, 9.1, 0, 0.3);
    brickBox(k, tanBrick(), 6.2, 3.6, 0.6, 15, 0, 0.3);
    k.box('glow', 0xffd090, 2.1, 3.1, 0.06, 10.8, 0.3, 0.3, null, 0.75);
    for (const x of [9.72, 10.8, 11.86]) k.box('matte', 0x0e0c0a, 0.12, 3.5, 0.2, x, 0, 0.42);
    // Ramp, steps and white rail.
    k.box('matte', 0x9a9284, 10, 0.5, 2.6, 12, 0, 1.9);
    for (let i = 0; i < 3; i++) k.box('matte', 0xa8a092, 1.6, 0.4 - i * 0.13, 0.5, 17.3, 0, 2.6 + i * 0.45);
    for (let i = 0; i <= 4; i++) k.rod('matte', 0xf4f4f0, [7.4 + i * 2.3, 0.5, 3.1], [7.4 + i * 2.3, 1.5, 3.1], 0.035);
    for (const y of [1.05, 1.5]) k.rod('matte', 0xf4f4f0, [7.4, y, 3.1], [16.6, y, 3.1], 0.035);
    k.rod('matte', 0xf4f4f0, [16.6, 1.5, 3.1], [18, 0.9, 3.7], 0.035);

    // Two board gables, side by side.
    for (const [x0, x1, peak, seed] of [[-17, -1.6, 8.9, 1], [-1.6, 18.4, 10.6, 9]]) {
        const mid = (x0 + x1) / 2;
        const eave = 5.3;
        panel(k, [[x0, 3.4], [x1, 3.4], [x1, eave], [mid, peak], [x0, eave]], 0.92, boards(x1 - x0, peak - 3.4, seed));
        k.prism('matte', 0x3a2214, [[x0, 3.4], [x1, 3.4], [x1, eave], [mid, peak], [x0, eave]], 0.6, 0, 0, 0.3);
        const run = Math.hypot(mid - x0, peak - eave);
        const angle = Math.atan2(peak - eave, mid - x0);
        for (const s of [-1, 1]) {
            k.box('matte', 0x4a2a22, run + 0.5, 0.2, 15.4, mid + s * (x1 - x0) / 4, (eave + peak) / 2 + 0.02, -6.4, [0, 0, -s * angle]);
            k.box('matte', 0x5a3420, run + 0.5, 0.34, 0.14, mid + s * (x1 - x0) / 4, (eave + peak) / 2 - 0.12, 1.36, [0, 0, -s * angle]);
        }
        // Little shuttered windows with flower boxes.
        for (const s of [-1, 1]) {
            const x = mid + s * (x1 - x0) * 0.33;
            k.box('matte', 0xf8f4e8, 1.06, 1.36, 0.1, x, 5.35, 0.94);
            k.box('glow', 0xffd884, 0.84, 1.14, 0.1, x, 5.46, 0.97, null, 0.8);
            k.box('matte', 0xf8f4e8, 0.06, 1.14, 0.1, x, 5.46, 1.0);
            for (const y of [5.8, 6.18]) k.box('matte', 0xf8f4e8, 0.84, 0.05, 0.1, x, y, 1.0);
            k.box('matte', 0x3a2010, 1.2, 0.24, 0.3, x, 5.06, 1.08);
            for (let i = 0; i < 9; i++) k.ball('patio', i % 3 ? 0xd01828 : 0x2a6a2c, 0.09, x - 0.5 + i * 0.125, 5.34 + rand(i) * 0.08, 1.16, 1, 6);
        }
    }
    plate(k, 7.5, 1.26, -9.3, 6.12, 1.24, lettering('CZECH STOP', '#ffee1e', 176, 1.25));
    plate(k, 7.6, 1.04, -9.3, 4.35, 1.12, redBand('DELI \u2022 KOLACHES \u2022 BEER \u2022 WINE', `900 96px ${SLAB}`));
    plate(k, 11.6, 1.94, 8.4, 6.62, 1.24, lettering('LITTLE CZECH BAKERY', '#ffee1e', 158));
    plate(k, 8.6, 1.18, 8.4, 4.75, 1.12, redBand('Delicious Is Our Business', 'italic 700 116px "Brush Script MT", "Snell Roundhand", Georgia, serif'));

    // The Bohemian lion on its red shield.
    plate(k, 1.7, 2.1, -1.6, 5.1, 1.42, picture(256, 316, (g) => {
        g.clearRect(0, 0, 256, 316);
        const shield = (inset, color) => {
            g.fillStyle = color;
            g.beginPath();
            g.moveTo(inset, inset);
            g.lineTo(256 - inset, inset);
            g.lineTo(256 - inset, 190);
            g.quadraticCurveTo(250 - inset, 270, 128, 314 - inset);
            g.quadraticCurveTo(6 + inset, 270, inset, 190);
            g.closePath();
            g.fill();
        };
        shield(2, '#f0c83a');
        shield(16, '#c8161a');
        g.strokeStyle = g.fillStyle = '#fbf6ec';
        g.lineCap = 'round';
        g.lineWidth = 25; // rearing body and hind legs
        g.beginPath();
        g.moveTo(150, 92);
        g.quadraticCurveTo(126, 140, 146, 200);
        g.stroke();
        g.lineWidth = 14;
        for (const line of [[146, 200, 110, 226, 96, 262], [150, 200, 168, 232, 150, 272], [136, 118, 96, 116, 70, 90], [134, 144, 98, 156, 66, 146]]) {
            g.beginPath();
            g.moveTo(line[0], line[1]);
            g.quadraticCurveTo(...line.slice(2));
            g.stroke();
        }
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(158, 196);
        g.bezierCurveTo(226, 210, 176, 130, 206, 100);
        g.stroke();
        g.beginPath();
        g.moveTo(206, 100);
        g.quadraticCurveTo(222, 80, 200, 70);
        g.stroke();
        g.beginPath();
        g.arc(138, 74, 22, 0, PI * 2);
        g.fill();
        g.fillRect(104, 70, 30, 12);
        g.fillStyle = '#f0c83a';
        g.beginPath();
        g.moveTo(112, 54);
        for (const [x, y] of [[108, 32], [124, 44], [138, 28], [152, 44], [168, 32], [164, 54]]) g.lineTo(x, y);
        g.fill();
    }, 0.95, true));

    // Folk figures at the peaks: a man in a feathered hat, a baker with a tray.
    const folk = (baker) => picture(200, 400, (g) => {
        g.clearRect(0, 0, 200, 400);
        const part = (color, x, y, w, h, r = 8) => {
            g.fillStyle = color;
            g.beginPath();
            g.roundRect(x, y, w, h, r);
            g.fill();
        };
        part(baker ? '#c01a20' : '#8a1418', 68, 218, 28, 118);
        part(baker ? '#c01a20' : '#8a1418', 104, 218, 28, 118);
        part('#1a1210', 60, 326, 38, 34);
        part('#1a1210', 102, 326, 38, 34);
        part('#fbf4e6', 62, 120, 76, 110, 18);
        part(baker ? '#c01a20' : '#1c1a1a', 62, 128, 20, 84);
        part(baker ? '#c01a20' : '#1c1a1a', 118, 128, 20, 84);
        part('#fbf4e6', 38, 126, 28, 84, 14);
        part('#fbf4e6', 134, 126, 28, 84, 14);
        if (baker) part('#fbf4e6', 72, 186, 56, 84);
        part('#eab890', 72, 66, 56, 58, 26);
        part('#4a2410', 82, 100, 36, 8, 4);
        if (baker) {
            part('#fbf4e6', 70, 42, 60, 34);
            g.beginPath();
            for (const x of [76, 100, 124]) g.arc(x, 34, 22, 0, PI * 2);
            g.fill();
        } else {
            part('#1c1a1a', 58, 56, 84, 13);
            part('#1c1a1a', 74, 30, 52, 32);
            part('#c01a20', 128, 12, 9, 48);
        }
    }, 0.6, true);
    plate(k, 1.05, 2.1, -9.3, 7.5, 1.18, folk(false));
    plate(k, 1.2, 2.4, 8.4, 8.85, 1.18, folk(true));
    for (const x of [-14, -9.3, -4.6, 3, 8.4, 13.8]) k.box('glow', 0xffd9a0, 0.8, 0.07, 0.24, x, 3.36, 1.3, null, 2.6); // soffit lights

    for (const [color, suv, x] of [[0x1c3468, true, -12.2], [0x5a6068, true, -5.4], [0x44484e, false, 1.6]]) parkedCar(k, color, suv, x, 6.2, 0.06);
    // The gas canopy next door, and a utility pole behind.
    k.box('matte', 0xf0ece4, 8.6, 0.9, 6.4, -23.6, 4.5, 3);
    k.box('glow', 0xd01c14, 8.7, 0.42, 6.5, -23.6, 4.74, 3, null, 1.1);
    k.box('glow', 0xf6faff, 6.8, 0.04, 4.6, -23.6, 4.45, 3, null, 1.7);
    for (const x of [-26, -21.2]) {
        k.box('metal', 0xb8bcc2, 0.3, 4.5, 0.3, x, 0, 3);
        k.box('matte', 0xc42018, 0.7, 1.7, 0.5, x, 0.1, 1.9);
        k.box('glow', 0xbfe4ff, 0.46, 0.3, 0.52, x, 1.3, 1.92, null, 1.4);
    }
    k.cyl('matte', 0x3a2c20, 0.16, 0.13, 13.5, -3.4, 0, -15.5, 8);
    for (const y of [12.2, 11.3]) k.box('matte', 0x3a2c20, 2.6, 0.13, 0.13, -3.4, y, -15.5);
    k.cyl('metal', 0x8a9096, 0.3, 0.3, 1, -2.9, 9.6, -15.4, 12);
    const { stander } = guests(k);
    for (const [n, x, z, turn] of [[41, 10.6, 3.6, 0.4], [44, -2.2, 3.1, 1.9], [52, -1.4, 3.3, -1.3]]) k.at(x, x > 8 ? 0.5 : 0.03, x > 8 ? 2.2 : z, turn, () => stander(n, true));
    return k.build();
}

// Pon Pon, Denver. The sign copies the hand-cut block print.
export function ponPon() {
    const k = new Kit(311);
    const [w, h, d] = [9.4, 5.8, 9];
    brickBox(k, darkBrick(), w, h, d, 0, 0, -d / 2);
    k.box('matte', 0xa8988a, w + 0.4, 0.3, d + 0.4, 0, h, -d / 2);
    for (let i = 0; i < 16; i++) brickBox(k, darkBrick(), 0.3, 0.3, 0.2, -4.5 + i * 0.6, h - 0.36, 0.08);
    // Low red light inside, bottles in the window, a black door.
    plate(k, 4.1, 1.95, 1.9, 1.92, 0.08, picture(1024, 480, (g) => {
        const room = g.createLinearGradient(0, 0, 0, 480);
        room.addColorStop(0, '#5a0c14');
        room.addColorStop(0.55, '#c02a30');
        room.addColorStop(1, '#200408');
        g.fillStyle = room;
        g.fillRect(0, 0, 1024, 480);
        for (let shelf = 0; shelf < 2; shelf++) {
            g.fillStyle = '#ffb070';
            g.fillRect(60, 170 + shelf * 90, 900, 6);
            for (let x = 70; x < 950; x += 19) {
                g.fillStyle = ['#ffcf90', '#2a0a10', '#3a5a30', '#ff7a40'][Math.floor(rand(x + shelf * 7) * 4)];
                g.fillRect(x, 130 + shelf * 90, 10, 40);
                g.fillRect(x + 3, 120 + shelf * 90, 4, 12);
            }
        }
        g.fillStyle = '#12040a';
        for (const x of [150, 330, 390, 640, 860]) {
            g.beginPath();
            g.arc(x, 262, 31, 0, PI * 2);
            g.ellipse(x, 400, 62, 118, 0, 0, PI * 2);
            g.fill();
        }
        for (let i = 0; i < 5; i++) {
            g.fillStyle = '#ffd890';
            g.beginPath();
            g.arc(120 + i * 200, 60, 17, 0, PI * 2);
            g.fill();
        }
    }, 1));
    for (let i = 0; i <= 3; i++) k.box('matte', 0x0c0a0a, 0.12, 2.1, 0.18, -0.15 + i * 1.367, 0.86, 0.1);
    for (const y of [0.84, 2.88]) k.box('matte', 0x0c0a0a, 4.3, 0.14, 0.24, 1.9, y, 0.1);
    k.box('matte', 0x0c0a0a, 1.5, 2.7, 0.16, -2.5, 0, 0.06);
    k.box('glow', 0xff3a44, 0.62, 0.9, 0.05, -2.5, 1.5, 0.16, null, 1.5);
    k.box('metal', 0xd8b060, 0.05, 0.5, 0.1, -2.02, 1, 0.2);
    k.box('matte', 0x1a1616, 2.2, 0.1, 1, -2.5, 2.86, 0.5);
    k.box('glow', 0xffb070, 1.2, 0.05, 0.3, -2.5, 2.8, 0.5, null, 3);

    const print = picture(1024, 1024, (g) => {
        g.scale(1024 / 447, 1024 / 447);
        g.fillStyle = '#e9e1d6';
        g.fillRect(0, 0, 447, 447);
        const cut = (points, seed) => { // black block with a ragged red edge
            for (const [grow, color, salt] of [[2.4, '#e8303c', 0], [0, '#17110f', 50]]) {
                g.fillStyle = color;
                g.beginPath();
                const cx = points.reduce((s, p) => s + p[0], 0) / 4;
                const cy = points.reduce((s, p) => s + p[1], 0) / 4;
                points.forEach(([x0, y0], i) => {
                    const [x1, y1] = points[(i + 1) % 4];
                    for (let j = 0; j < 22; j++) {
                        const t = j / 22;
                        const jag = (rand(seed + salt + i * 23 + j) - 0.5) * 2.6;
                        const x = lerp(x0, x1, t);
                        const y = lerp(y0, y1, t);
                        g.lineTo(x + Math.sign(x - cx) * grow + jag, y + Math.sign(y - cy) * grow + jag);
                    }
                });
                g.closePath();
                g.fill();
            }
        };
        cut([[52, 54], [145, 58], [140, 216], [46, 211]], 1);
        cut([[170, 80], [270, 78], [274, 236], [172, 240]], 2);
        cut([[291, 56], [396, 55], [398, 218], [294, 232]], 3);
        cut([[70, 238], [163, 235], [161, 390], [73, 391]], 4);
        cut([[176, 243], [272, 240], [271, 389], [174, 391]], 5);
        cut([[293, 240], [402, 233], [396, 375], [297, 396]], 6);
        g.strokeStyle = g.fillStyle = '#f8444e';
        g.lineCap = 'butt';
        g.lineJoin = 'round';
        const line = (width, ...p) => {
            g.lineWidth = width;
            g.beginPath();
            p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
            g.stroke();
        };
        const oval = (x, y, rx, ry, color) => {
            g.fillStyle = color;
            g.beginPath();
            g.ellipse(x, y, rx, ry, 0.05, 0, PI * 2);
            g.fill();
        };
        const [red, black] = ['#f8444e', '#17110f'];
        line(18, [70, 66], [66, 208]);
        oval(98, 98, 41, 33, red);
        oval(98, 93, 9, 14, black);
        oval(221, 196, 23, 36, red);
        oval(222, 197, 8, 18, black);
        line(17, [308, 222], [312, 84], [376, 212], [388, 57]);
        line(16, [97, 300], [91, 384]);
        oval(119, 306, 32, 23, red);
        oval(122, 305, 11, 8, black);
        oval(226, 334, 42, 58, red);
        oval(226, 334, 22, 38, black);
        line(17, [322, 384], [322, 302]);
        g.lineWidth = 17;
        g.beginPath();
        g.moveTo(324, 336);
        g.bezierCurveTo(338, 290, 366, 290, 372, 330);
        g.lineTo(380, 374);
        g.stroke();
        for (let i = 0; i < 700; i++) { // dry ink
            g.fillStyle = i % 3 ? 'rgba(233,225,214,0.35)' : 'rgba(20,14,12,0.35)';
            g.fillRect(rand(i) * 447, rand(i * 3) * 447, 1.2, 0.8);
        }
    }, 0.36);
    // Painted on the front, and hung out over the sidewalk.
    k.box('matte', 0x141010, 2.72, 2.72, 0.12, 2.0, 2.98, 0.08);
    plate(k, 2.6, 2.6, 2.0, 4.34, 0.16, print);
    k.rod('metal', 0x1c1a1a, [-4.4, 5.35, 0], [-4.4, 5.35, 2.5], 0.05);
    k.box('matte', 0x141010, 2.1, 2.1, 0.14, -4.4 - 0.0, 3.1, 1.3, [0, 0, 0]);
    plate(k, 2, 2, -4.4, 4.15, 1.38, print);
    for (const x of [1.1, 2.9]) {
        k.rod('metal', 0x1c1a1a, [x, 5.7, 0.05], [x, 5.95, 0.8], 0.03);
        k.box('glow', 0xffe0b0, 0.36, 0.08, 0.2, x, 5.86, 0.8, null, 4);
    }
    // A string of bulbs and a few people out front.
    for (let i = 0; i < 17; i++) {
        const t = i / 16;
        k.ball('glow', 0xffa850, 0.06, lerp(-4.7, 4.7, t), 3.0 - Math.sin(t * PI * 3) ** 2 * 0.25 + 0.2, 1.5, 4, 6);
    }
    for (const x of [-4.7, 4.7]) k.rod('metal', 0x1c1a1a, [x, 0, 1.5], [x, 3.3, 1.5], 0.035);
    const { stander } = guests(k);
    for (const [n, x, z, turn] of [[61, 0.2, 1.5, 1.4], [66, 1.15, 1.6, -1.5], [73, 3.4, 1.4, -0.6], [77, -3.9, 1.1, 0.9]]) k.at(x, 0.03, z, turn, () => stander(n, n % 2 === 1));
    k.box('matte', 0x4c4a48, 13, 0.04, 5, 0, -0.02, 2.4);
    return k.build();
}

// A brick Georgian house on a raised basement. The bar is down the side stair.
export function cloakRoom() {
    const k = new Kit(321);
    const white = 0xf2ecdf;
    const [w, d, base] = [13, 9, 2.4];
    brickBox(k, redBrick(), w, 6.9, d, 0, base, -d / 2);
    k.box('matte', 0x8c8474, w + 0.3, base, d + 0.3, 0, 0, -d / 2);
    k.box('matte', white, w + 0.4, 0.22, d + 0.4, 0, base, -d / 2);
    k.box('matte', white, w + 0.7, 0.4, d + 0.7, 0, base + 6.9, -d / 2);
    for (let x = -6.3; x <= 6.3; x += 0.45) k.box('matte', white, 0.2, 0.22, 0.24, x, base + 6.66, 0.14);
    for (const s of [-1, 1]) {
        for (let y = base + 0.3; y < base + 6.6; y += 0.62) k.box('matte', white, 0.5, 0.36, 0.12, s * (w / 2 - 0.2), y, 0.04);
        // Paired end chimneys.
        brickBox(k, redBrick(), 0.9, 5.4, 1.8, s * (w / 2 - 0.5), base + 6.6, -d / 2);
        k.box('matte', white, 1.1, 0.2, 2, s * (w / 2 - 0.5), base + 12, -d / 2);
    }
    const top = base + 7.3;
    k.prism('matte', 0xa04a38, [[-d / 2, 0], [d / 2, 0], [0, 3.3]], w, -w / 2, top, -d / 2, PI / 2);
    for (const s of [-1, 1]) k.box('matte', 0x34363c, w + 0.5, 0.18, 5.9, 0, top + 1.62, -d / 2 + s * 2.35, [s * 0.633, 0, 0]);
    for (const x of [-3.9, 0, 3.9]) { // dormers
        k.box('matte', white, 1.5, 1.5, 2.4, x, top + 0.55, -2);
        k.prism('matte', white, [[-0.95, 0], [0.95, 0], [0, 0.7]], 2.6, x, top + 2.05, -3.2);
        k.box('glow', 0xffc27a, 0.8, 1.1, 0.06, x, top + 0.75, -0.8, null, 1);
        k.box('matte', white, 0.05, 1.1, 0.1, x, top + 0.75, -0.78);
        k.box('matte', white, 0.8, 0.05, 0.1, x, top + 1.28, -0.78);
    }
    const sash = (x, y, h) => {
        k.box('matte', white, 1.3, h + 0.24, 0.12, x, y - 0.12, 0.02);
        k.box('matte', white, 1.6, 0.26, 0.16, x, y + h + 0.1, 0.04);
        k.box('glow', 0xffbe72, 1.04, h, 0.12, x, y, 0.05, null, rand(x * 3 + y) > 0.25 ? 0.95 : 0.12);
        for (const m of [-0.17, 0.17]) k.box('matte', white, 0.045, h, 0.12, x + m, y, 0.08);
        for (let i = 1; i < 4; i++) k.box('matte', white, 1.04, 0.045, 0.12, x, y + (i / 4) * h, 0.08);
        for (const s of [-1, 1]) k.box('matte', 0x14201c, 0.5, h + 0.06, 0.09, x + s * 0.94, y - 0.03, 0.05);
    };
    for (const x of [-4.9, -2.55, 0, 2.55, 4.9]) sash(x, base + 4.1, 1.7);
    for (const x of [-4.9, -2.55]) sash(x, base + 0.95, 2);
    // Front door under a columned porch, and the steps up.
    archWindow(k, 1.9, 0.95, 0, base + 2.45, 0.06, 1.3, white);
    k.box('matte', white, 2, 2.5, 0.16, 0, base, 0.04);
    k.box('matte', 0x14201c, 1.14, 2.3, 0.18, 0, base, 0.06);
    k.at(0, base, 0, 0, () => {
        portico(k, white, 3.6, 3.2, 2, 0.17, 0, 0.01, 0.1, 1.7);
    });
    k.box('matte', 0xb0a898, 9, base, 2.3, -2, 0, 1.15);
    for (let i = 0; i < 10; i++) k.box('matte', 0xc0b8a8, 2.6, base * (1 - i / 10), 0.34, 0, 0, 2.45 + i * 0.32);
    const iron = 0x14161a;
    const rail = (a, b, n) => {
        k.rod('metal', iron, [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.035);
        for (let i = 0; i <= n; i++) {
            const p = a.map((v, j) => lerp(v, b[j], i / n));
            k.rod('metal', iron, p, [p[0], p[1] + 0.95, p[2]], 0.018, 1, 4);
        }
    };
    for (const s of [-1, 1]) rail([s * 1.3, base, 2.3], [s * 1.3, 0.2, 5.4], 12);
    rail([-6.5, base, 2.3], [-1.3, base, 2.3], 20);

    // Down the side to the bar: steps, a low door, a red lamp.
    for (let i = 0; i < 9; i++) k.box('matte', 0xa8a090, 0.32, base * (1 - (i + 1) / 10), 1.35, 2.66 + i * 0.29, 0, 0.72);
    rail([2.55, base, 1.42], [5.2, 0.1, 1.42], 12);
    k.box('matte', white, 1.34, 2.16, 0.14, 5.75, 0, 0.16);
    k.box('matte', 0x5a1210, 1.08, 2.0, 0.16, 5.75, 0, 0.18);
    k.box('glow', 0xffa060, 0.56, 0.6, 0.05, 5.75, 1.22, 0.29, null, 1.6);
    k.box('glow', 0xff3a20, 1.4, 0.07, 0.12, 5.75, 2.2, 0.3, null, 4);
    k.box('glow', 0xffa860, 1.5, 0.02, 1.3, 5.6, 0.03, 1.0, null, 0.5);
    for (const s of [-1, 1]) k.ball('glow', 0xffb868, 0.13, s * 1.25, base + 2.1, 0.4, 4, 10);
    // The sign: gilt letters, a coat hanger, and an arrow down the stairs.
    k.box('matte', 0x1a1410, 4.3, 2.2, 0.14, 4.1, base + 0.84, 0.1);
    plate(k, 4.14, 2.04, 4.1, base + 1.94, 0.19, picture(1024, 504, (g) => {
        g.fillStyle = '#0c1512';
        g.fillRect(0, 0, 1024, 504);
        g.strokeStyle = '#d8ae58';
        g.lineWidth = 9;
        g.strokeRect(22, 22, 980, 460);
        g.lineWidth = 3;
        g.strokeRect(38, 38, 948, 428);
        g.fillStyle = '#f6cf7c';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '700 146px "Didot", "Bodoni 72", Georgia, serif';
        g.fillText('CLOAK ROOM', 512, 226, 890);
        g.strokeStyle = '#f6cf7c';
        g.lineCap = g.lineJoin = 'round';
        g.lineWidth = 9;
        g.beginPath(); // hanger
        g.arc(512, 74, 15, PI, PI * 2.35);
        g.lineTo(512, 100);
        g.lineTo(428, 138);
        g.lineTo(596, 138);
        g.lineTo(512, 100);
        g.stroke();
        g.strokeStyle = g.fillStyle = '#ff5a3a';
        g.lineWidth = 17;
        g.beginPath(); // arrow, down and to the right
        g.moveTo(330, 346);
        g.lineTo(610, 346);
        g.quadraticCurveTo(700, 346, 712, 412);
        g.stroke();
        g.beginPath();
        g.moveTo(672, 400);
        g.lineTo(756, 392);
        g.lineTo(718, 458);
        g.fill();
        g.font = 'italic 600 50px Georgia, serif';
        g.fillStyle = '#f6cf7c';
        g.fillText('downstairs', 470, 408);
    }, 1.05));
    k.box('glow', 0xffe0a8, 3.2, 0.06, 0.2, 4.1, base + 3.14, 0.42, null, 3.4);
    const { stander } = guests(k);
    k.at(4.2, base * 0.42, 0.72, 1.35, () => stander(83, false));
    k.at(6.9, 0.03, 1.9, -0.9, () => stander(88, true));
    k.at(7.6, 0.03, 2.3, -2.2, () => stander(91, false));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.ball('matte', 0x22402a, 0.5 + rand(i + s) * 0.15, s > 0 ? 7.4 + i * 0.1 : -6 + i * 0.9, 0.45, s > 0 ? -1 - i * 1.1 : 3, 1, 9);
    return k.build();
}

// Green highway guide sign on two posts.
export function guideSign(lines, exit) {
    const k = new Kit(330);
    for (const x of [-1.7, 1.7]) k.box('metal', 0x7a8088, 0.14, 5.4, 0.14, x, 0, -0.1);
    plate(k, 4.6, 2.3, 0, 4.4, 0, picture(1024, 512, (g) => {
        g.fillStyle = '#0a5a34';
        g.fillRect(0, 0, 1024, 512);
        g.strokeStyle = '#f4f8f4';
        g.lineWidth = 12;
        g.beginPath();
        g.roundRect(16, 16, 992, 480, 34);
        g.stroke();
        g.fillStyle = '#f4f8f4';
        g.textBaseline = 'middle';
        g.font = '600 118px "Helvetica Neue", Arial, sans-serif';
        lines.forEach(([name, miles], i) => {
            const y = 256 + (i - (lines.length - 1) / 2) * 138;
            g.textAlign = 'left';
            g.fillText(name, 70, y);
            g.textAlign = 'right';
            g.fillText(miles, 954, y);
        });
    }, 0.5));
    if (exit) plate(k, 2, 0.6, 1.2, 5.88, 0, picture(512, 154, (g) => {
        g.fillStyle = '#0a5a34';
        g.fillRect(0, 0, 512, 154);
        g.strokeStyle = '#f4f8f4';
        g.lineWidth = 9;
        g.strokeRect(8, 8, 496, 138);
        g.fillStyle = '#f4f8f4';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '600 88px "Helvetica Neue", Arial, sans-serif';
        g.fillText(exit, 256, 82);
    }, 0.5));
    return k.build();
}

// ---------------------------------------------------------------- Charleston

// A beach-town cart: rounded cowl, cream seats, surfboard on the roof. Drives toward +z.
export function golfCart() {
    const k = new Kit(341);
    const paint = 0xe9e6dc;
    const cream = 0xb89c74;
    const profile = (material, color, points, width, bevel = 0.05) => {
        const shape = new THREE.Shape();
        shape.moveTo(...points[0]);
        for (const p of points.slice(1)) shape[p.length > 2 ? 'quadraticCurveTo' : 'lineTo'](...p);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 10 });
        k.add(material, color, geo.rotateY(-PI / 2).translate(width / 2 - bevel, 0, 0));
    };
    // Floor, nose, and the body under the seats with wheel arches cut in.
    profile('patio', 0x1c1e22, [[-1.18, 0.26], [1.0, 0.26], [1.0, 0.34], [-1.18, 0.34]], 1.08, 0.03);
    profile('patio', paint, [[0.72, 0.36], [0.76, 0.62], [0.98, 0.68, 1.12, 0.52], [1.3, 0.5], [1.36, 0.62], [1.3, 0.9, 0.96, 1.0], [0.78, 1.04], [0.64, 0.98], [0.62, 0.36]], 1.16);
    profile('patio', paint, [[-1.28, 0.42], [-1.24, 0.66], [-1.12, 0.72], [-0.06, 0.72], [0.02, 0.66], [0.02, 0.36], [-0.38, 0.36], [-0.42, 0.6, -0.72, 0.62], [-1.0, 0.6, -1.06, 0.42]], 1.16);
    k.box('patio', 0x18191c, 1.06, 0.1, 0.2, 0, 0.98, 0.68);
    for (const s of [-1, 1]) {
        k.add('glow', 0xfff0cc, new THREE.SphereGeometry(0.075, 12, 8).scale(1.3, 0.8, 0.5).translate(s * 0.4, 0.72, 1.36), 4);
        k.box('glow', 0xff2414, 0.17, 0.075, 0.03, s * 0.44, 0.6, -1.33, null, 2.6);
        for (const [z, x] of [[1.0, 0.52], [-0.74, 0.52]]) {
            k.add('patio', 0x101012, new THREE.TorusGeometry(0.185, 0.075, 10, 22).rotateY(PI / 2).translate(s * x, 0.26, z));
            k.add('metal', 0xd4d8dc, new THREE.CylinderGeometry(0.14, 0.14, 0.1, 18).rotateZ(PI / 2).translate(s * x, 0.26, z));
            for (let i = 0; i < 5; i++) k.box('matte', 0x202226, 0.012, 0.09, 0.034, s * (x + 0.052), 0.215 + Math.sin(i * PI * 0.4) * 0.085, z + Math.cos(i * PI * 0.4) * 0.085);
        }
        // Canopy struts, grab rails and armrests.
        k.rod('metal', 0x202226, [s * 0.53, 0.98, 0.72], [s * 0.53, 1.86, 0.42], 0.02);
        k.rod('metal', 0x202226, [s * 0.53, 0.7, -0.52], [s * 0.53, 1.86, -0.62], 0.02);
        k.rod('metal', 0x202226, [s * 0.56, 0.96, -0.06], [s * 0.56, 0.96, -0.44], 0.024);
        k.rod('metal', 0x202226, [s * 0.56, 0.74, -0.06], [s * 0.56, 0.96, -0.06], 0.02);
    }
    // Bench seat and backrest.
    const cushion = (y, z, rx, h, len) => k.add('patio', cream, new THREE.CapsuleGeometry(h, len, 5, 12).rotateZ(PI / 2).scale(1, 0.62, 1.5).rotateX(rx).translate(0, y, z));
    cushion(0.79, -0.22, 0, 0.15, 0.74);
    cushion(1.08, -0.5, 1.35, 0.15, 0.74);
    for (const x of [-0.18, 0.18]) k.box('patio', 0x8a7250, 0.012, 0.012, 0.42, x, 0.875, -0.22);
    // Roof with a soft edge, fold-down windshield frame, wheel, mirror.
    profile('patio', 0xf8f4ea, [[-1.28, 1.86], [-1.22, 1.92], [-0.2, 1.97], [0.62, 1.93], [0.74, 1.88], [0.72, 1.85]], 1.26, 0.04);
    for (const y of [1.36, 1.84]) k.rod('metal', 0x202226, [-0.52, y, 0.72 - (y - 0.98) * 0.34], [0.52, y, 0.72 - (y - 0.98) * 0.34], 0.018);
    k.add('patio', 0x16171a, new THREE.TorusGeometry(0.165, 0.017, 8, 24).rotateX(-0.75).translate(0.25, 1.1, 0.42));
    k.rod('metal', 0x202226, [0.25, 0.9, 0.62], [0.25, 1.1, 0.42], 0.02);
    k.box('metal', 0xc8ccd2, 0.24, 0.07, 0.03, 0, 1.76, 0.42);
    // Bag well behind the seat: a footing, a strap bar, and two bags mid-round.
    k.box('patio', 0x18191c, 1.0, 0.07, 0.36, 0, 0.36, -1.44);
    for (const s of [-1, 1]) k.rod('metal', 0x202226, [s * 0.46, 0.68, -1.18], [s * 0.46, 1.02, -1.27], 0.018);
    k.rod('metal', 0x202226, [-0.46, 1.02, -1.27], [0.46, 1.02, -1.27], 0.018);
    golfBag(k, -0.25, 0.43, -1.47, 0x1d3a5c, 0xf2efe6, 3);
    golfBag(k, 0.25, 0.43, -1.47, 0x20242a, 0xb8342a, 8);
    // Scorecard on the wheel, sand bottle by the seat.
    k.box('patio', 0xfaf8f0, 0.13, 0.01, 0.1, 0.25, 1.115, 0.42, [0.75, 0, 0]);
    k.cyl('patio', 0x3a6a3c, 0.05, 0.05, 0.24, 0.6, 0.62, -0.58, 10);
    const { sitter } = guests(k);
    k.at(0.25, 0.32, -0.26, 0, () => sitter(19, () => {}, 1));
    k.at(-0.26, 0.32, -0.26, 0.15, () => sitter(27, () => {}, 2));
    return k.build();
}

// Stand bag with a full set: irons fanned at the front, headcovers on the woods.
function golfBag(k, x, y, z, color, trim, seed) {
    k.at(x, y, z, 0, () => {
        k.origin.multiply(new THREE.Matrix4().makeRotationX(0.13));
        k.cyl('patio', color, 0.125, 0.145, 0.76, 0, 0.03, 0, 16);
        k.cyl('patio', 0x121316, 0.135, 0.13, 0.06, 0, 0, 0, 16);
        k.cyl('patio', trim, 0.15, 0.152, 0.07, 0, 0.73, 0, 16);
        k.cyl('patio', 0x08090a, 0.125, 0.125, 0.01, 0, 0.8, 0, 16);
        k.box('patio', color, 0.2, 0.34, 0.09, 0, 0.1, -0.15);
        k.box('patio', trim, 0.205, 0.014, 0.095, 0, 0.36, -0.15);
        k.box('patio', color, 0.17, 0.17, 0.07, 0, 0.5, -0.155);
        k.box('patio', trim, 0.012, 0.6, 0.02, 0.1, 0.09, -0.13);
        k.add('patio', 0x121316, new THREE.TorusGeometry(0.2, 0.018, 6, 18, PI).rotateZ(-PI / 2).rotateY(0.5).translate(0.1, 0.42, -0.05));
        for (let i = 0; i < 7; i++) {
            const a = (i / 6 - 0.5) * 2.3;
            const [cx, cz] = [Math.sin(a) * 0.1, -0.02 - Math.cos(a) * 0.075];
            const h = 0.92 + rand(seed + i) * 0.09;
            k.rod('metal', 0xc4c8cc, [cx, 0.78, cz], [cx * 1.15, h, cz * 1.1], 0.008, 1, 5);
            k.box('metal', 0xd8dce0, 0.075, 0.05, 0.02, cx * 1.15 + 0.022, h - 0.01, cz * 1.1, [0, a * 0.6, 0.35]);
        }
        [[-0.07, 1.16, trim], [0.02, 1.2, 0x16171a], [0.09, 1.11, color]].forEach(([cx, h, cover]) => {
            k.rod('metal', 0x2a2c30, [cx * 0.8, 0.78, 0.05], [cx, h, 0.06], 0.009, 1, 5);
            k.add('patio', cover, new THREE.SphereGeometry(0.062, 12, 9).scale(0.95, 1.05, 1.3).translate(cx, h, 0.05));
            k.cyl('patio', cover, 0.024, 0.04, 0.13, cx, h - 0.16, 0.055, 10);
            k.cyl('patio', 0xf2efe6, 0.034, 0.038, 0.022, cx, h - 0.09, 0.055, 10);
        });
    });
}

// Sabal palmetto: old leaf boots down the trunk, a round head of arching fan leaves.
export function palmetto(seed) {
    const k = new Kit(seed + 400);
    const h = 6.2 + rand(seed) * 2.6;
    const bend = (rand(seed * 3) - 0.5) * 0.7;
    const lean = (y) => bend * Math.pow(y / h, 2);
    for (let i = 0; i < 9; i++) {
        const [y0, y1] = [i / 9 * h, (i + 1) / 9 * h];
        k.rod('matte', i % 2 ? 0x6a5c4a : 0x7a6a54, [lean(y0), y0, 0], [lean(y1), y1 + 0.03, 0], 0.17 + (i > 6 ? (i - 6) * 0.035 : 0), 1, 9);
    }
    for (let i = 0; i < 34; i++) {
        const a = i * 2.4;
        const y = h * (0.62 + 0.36 * i / 34);
        k.rod('matte', 0x5a4a38, [lean(y) + Math.cos(a) * 0.16, y, Math.sin(a) * 0.16], [lean(y) + Math.cos(a) * 0.4, y + 0.34, Math.sin(a) * 0.4], 0.035, 1, 4);
    }
    const leaves = { green: [], dry: [] };
    const top = new THREE.Vector3(lean(h), h + 0.05, 0);
    const [p, tip, across, down] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, -1, 0)];
    for (let i = 0; i < 34; i++) {
        const a = i * 2.39996;
        const rise = 1.25 - (i / 34) * 2.15; // from straight up to hanging
        const out = new THREE.Vector3(Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise));
        const stem = 0.85 + rand(seed + i) * 0.45;
        const hub = top.clone().addScaledVector(out, stem);
        k.rod('cloth', 0x5a7a34, top.toArray(), hub.toArray(), 0.02, 1, 4);
        across.crossVectors(out, down).normalize();
        const lift = new THREE.Vector3().crossVectors(across, out).normalize();
        const list = i > 30 ? leaves.dry : leaves.green;
        for (let j = 0; j < 17; j++) {
            const f = (j / 16 - 0.5) * 2 * 1.75;
            const dir = out.clone().multiplyScalar(Math.cos(f)).addScaledVector(across, Math.sin(f)).addScaledVector(lift, -0.16 * Math.abs(f));
            const len = (1.15 - Math.abs(f) * 0.24) * (0.9 + rand(i * 17 + j) * 0.2);
            const wide = new THREE.Vector3().crossVectors(dir, lift).normalize().multiplyScalar(0.045);
            p.copy(hub).addScaledVector(dir, len * 0.6);
            tip.copy(hub).addScaledVector(dir, len).addScaledVector(down, 0.2 + len * 0.16);
            const [l, r] = [p.clone().add(wide), p.clone().sub(wide)];
            list.push(...hub.toArray(), ...l.toArray(), ...r.toArray(), ...l.toArray(), ...tip.toArray(), ...r.toArray());
        }
    }
    for (const [name, color] of [['green', 0x5c8a3c], ['dry', 0x8a6c40]]) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(leaves[name], 3));
        geo.computeVertexNormals();
        k.add('cloth', color, geo);
    }
    return k.build();
}

function shrimpBoat(k) {
    const hull = new THREE.BufferGeometry();
    const rows = [];
    for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const z = lerp(-6.5, 7, t);
        const half = 2.1 * Math.min(1, Math.pow((1 - t) * 1.9, 0.6)) * (0.88 + 0.12 * Math.min(1, t * 4));
        const deck = 1.25 + Math.pow(t, 3) * 1.4;
        rows.push([[-half, deck, z], [-half * 0.62, -0.3, z - t * 0.9], [half * 0.62, -0.3, z - t * 0.9], [half, deck, z]]);
    }
    const pos = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) {
        const [a, b] = [rows[i][j], rows[i][(j + 1) % 4]];
        const [c, d] = [rows[i + 1][j], rows[i + 1][(j + 1) % 4]];
        pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hull.computeVertexNormals();
    k.add('cloth', 0xe8ece8, hull);
    for (const s of [-1, 1]) for (let i = 1; i < 14; i++) k.rod('matte', 0x1c4a6a, rows[i][s > 0 ? 3 : 0], rows[i + 1][s > 0 ? 3 : 0], 0.09, 1, 5);
    k.box('matte', 0xf4f2ea, 2.5, 2.1, 3, 0, 1.3, 2.2);
    k.box('glow', 0xffcf88, 2.54, 0.7, 2.6, 0, 2.4, 2.3, null, 1);
    k.box('matte', 0x1c4a6a, 2.9, 0.16, 3.5, 0, 3.4, 2.2);
    k.rod('matte', 0x8a6a48, [0, 1.3, 0], [0, 9.5, -0.4], 0.1);
    for (const s of [-1, 1]) {
        k.rod('matte', 0x8a6a48, [s * 0.3, 2, 0], [s * 5.2, 8.6, -0.8], 0.07);
        k.rod('metal', 0x5a6068, [0, 9.4, -0.4], [s * 5.2, 8.6, -0.8], 0.02, 1, 4);
        k.rod('metal', 0x5a6068, [s * 5.2, 8.6, -0.8], [s * 1.8, 1.4, -5.6], 0.02, 1, 4);
        k.add('cloth', 0x2c5a4c, new THREE.ConeGeometry(0.75, 5.2, 9, 1, true).translate(s * 3.2, 4.2, -2));
    }
    k.ball('glow', 0xfff0d0, 0.17, 0, 9.6, -0.4, 5, 8);
    k.ball('glow', 0xff3020, 0.1, -1.4, 3.7, 3.6, 5, 6);
    k.ball('glow', 0x40ff70, 0.1, 1.4, 3.7, 3.6, 4, 6);
}

// The old Pitt Street causeway: a narrow road with white rails between two marshes.
// sample(d) gives { p, side, flat } at d meters along; wet() makes reflecting water.
export function marsh(sample, length, wet) {
    const group = new THREE.Group();
    const at = (d, across, y = 0) => {
        const { p, side } = sample(d);
        return [p.x + side.x * across, y, p.z + side.z * across];
    };
    const heading = (d) => {
        const { flat } = sample(d);
        return Math.atan2(flat.x, flat.z);
    };
    const ribbon = (from, to, y0, y1, material, pad) => {
        const position = [];
        const normal = [];
        const uv = [];
        const index = [];
        const n = 28;
        for (let i = 0; i <= n; i++) {
            const d = lerp(-pad, length + pad, i / n);
            position.push(...at(d, from, y0), ...at(d, to, y1));
            normal.push(0, 1, 0, 0, 1, 0);
            uv.push(0, i, 1, i);
            if (i < n) {
                const v = i * 2;
                index.push(...(to > from ? [v, v + 1, v + 2, v + 2, v + 1, v + 3] : [v, v + 2, v + 1, v + 1, v + 2, v + 3]));
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(index);
        const mesh = new THREE.Mesh(geo, material);
        mesh.name = 'ground';
        group.add(mesh);
    };
    const water = wet(new THREE.MeshStandardMaterial({ color: 0x0c2c34, roughness: 0.4, metalness: 0.1, emissive: 0x0a3038, emissiveIntensity: 0.3 }), 1.7);
    const bank = new THREE.MeshStandardMaterial({ color: 0x5c5438, roughness: 0.95 });
    for (const s of [-1, 1]) {
        ribbon(s * 11.2, s * 230, -0.035, -0.035, water, 0);
        ribbon(s * 8.3, s * 11.6, 0.0, -0.03, bank, 3);
    }

    const k = new Kit(350);
    // White timber rails.
    for (const s of [-1, 1]) for (let d = 2; d < length; d += 2.6) {
        const [a, b] = [at(d, s * 8.7), at(d + 2.6, s * 8.7)];
        k.rod('patio', 0xe6e2d6, a, [a[0], 1.12, a[2]], 0.085, 1, 6);
        if (d + 2.6 >= length) continue;
        for (const y of [0.55, 0.98]) k.rod('patio', 0xe6e2d6, [a[0], y, a[2]], [b[0], y, b[2]], 0.05, 1, 5);
    }
    // Dock with a tin-roofed pier head and a skiff.
    const dockAt = length * 0.6;
    const [ox, , oz] = at(dockAt, 9.5);
    k.at(ox, 0, oz, heading(dockAt) - PI / 2, () => { // +z runs out over the water
        for (let i = 0; i < 110; i++) k.box('patio', i % 3 ? 0x7a6650 : 0x8c7860, 1.9, 0.07, 0.27, 0, 0.72, i * 0.3);
        for (const s of [-1, 1]) {
            for (let z = 0; z < 33; z += 3) {
                k.cyl('matte', 0x4a3c30, 0.12, 0.12, 2.0, s * 0.95, -0.2, z, 8);
                if (z % 6 === 0) k.ball('glow', 0xffc070, 0.1, s * 0.95, 1.92, z, 4, 8);
            }
            for (const y of [1.2, 1.55]) k.rod('patio', 0x8c7860, [s * 0.95, y, 0], [s * 0.95, y, 32], 0.045, 1, 5);
        }
        k.box('patio', 0x7a6650, 7, 0.09, 6, 0, 0.7, 35.6);
        for (const x of [-3.2, 3.2]) for (const z of [33, 38.2]) k.cyl('patio', 0xe6e2d6, 0.1, 0.1, 3.9, x, -0.2, z, 8);
        k.add('metal', 0x8aa0a0, new THREE.ConeGeometry(5.6, 1.9, 4, 1).rotateY(PI / 4).scale(1, 1, 0.86).translate(0, 4.6, 35.6));
        for (let i = 0; i < 12; i++) k.ball('glow', 0xffb050, 0.07, -3.2 + i * 0.58, 3.45 - Math.sin(i / 11 * PI) * 0.3, 32.9, 5, 6);
        for (const x of [-1.6, 1.4]) k.box('patio', 0xe6e2d6, 1.6, 0.4, 0.5, x, 0.78, 36.8);
        const { sitter, stander } = guests(k);
        k.at(1.4, 0.74, 36.7, PI, () => sitter(97, () => {}, 2));
        k.at(-0.7, 0.78, 33.6, PI + 0.4, () => stander(101, false));
        k.at(-4.6, -0.05, 30, 0.1, () => {
            k.add('patio', 0xe8f0ee, new THREE.SphereGeometry(1, 18, 10, 0, PI * 2, PI / 2, PI / 2).scale(0.8, 0.5, 2.4).translate(0, 0.5, 0));
            for (const z of [-0.9, 0.5]) k.box('patio', 0x8c7860, 1.4, 0.06, 0.34, 0, 0.36, z);
            k.box('matte', 0x1c1e22, 0.3, 0.7, 0.3, 0, 0.3, -2.4);
        });
    });
    // A shrimp boat riding at anchor.
    const [bx, , bz] = at(length * 0.8, -40);
    k.at(bx, 0, bz, heading(length * 0.7) + 2.2, () => shrimpBoat(k));
    // Egrets in the shallows.
    for (const [d, across] of [[length * 0.3, 14], [length * 0.35, -15.5], [length * 0.52, -14.2], [length * 0.86, 15]]) {
        const [x, , z] = at(d, across);
        k.at(x, 0, z, rand(d) * 6, () => {
            for (const s of [-0.05, 0.05]) k.rod('matte', 0x18181a, [s, -0.1, 0], [s, 0.6, 0], 0.014, 1, 4);
            k.add('patio', 0xfcfcf8, new THREE.SphereGeometry(0.2, 12, 8).scale(0.75, 0.85, 1.7).rotateX(-0.35).translate(0, 0.74, 0));
            k.rod('patio', 0xfcfcf8, [0, 0.84, 0.24], [0, 1.1, 0.36], 0.045);
            k.rod('patio', 0xfcfcf8, [0, 1.1, 0.36], [0, 1.36, 0.27], 0.036);
            k.ball('patio', 0xfcfcf8, 0.065, 0, 1.38, 0.3);
            k.rod('patio', 0xf0b030, [0, 1.38, 0.34], [0, 1.35, 0.56], 0.012, 1, 4);
        });
    }
    group.add(k.build());

    // Spartina in winding islands: blades of gold and green.
    const blades = [];
    const normals = [];
    for (let i = 0; i < 8; i++) {
        const a = i * 2.4;
        const [x, z] = [Math.cos(a) * 0.3 * rand(i), Math.sin(a) * 0.3 * rand(i)];
        const [dx, dz] = [Math.cos(a) * 0.05, Math.sin(a) * 0.05];
        const h = 0.75 + rand(i * 3) * 0.55;
        const [lx, lz] = [Math.cos(a + 1) * 0.22, Math.sin(a + 1) * 0.22];
        blades.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz);
        for (let j = 0; j < 3; j++) normals.push(lx, 0.9, lz);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
    tuft.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const spots = [];
    for (let i = 0; i < 15000; i++) {
        const s = i % 2 ? 1 : -1;
        const d = rand(i * 1.31) * length;
        const across = 10.6 + Math.pow(rand(i * 2.17), 1.35) * 120;
        // Creeks meander between the islands.
        const creek = Math.sin(d * 0.07 + s * 2 + Math.sin(across * 0.09) * 1.7) * Math.cos(across * 0.105 + d * 0.028);
        if (across > 11.8 && creek < 0.1 - rand(i) * 0.12) continue;
        if (s > 0 && Math.abs(d - dockAt) < 1.6 + (across > 40 ? 3 : 0) && across < 52) continue;
        spots.push([...at(d, s * across, -0.05), (0.42 + rand(i * 5) * 0.4) * (1 + across * 0.012), rand(i * 7)]);
    }
    const grass = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2c3418, emissiveIntensity: 0.55
    }), spots.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const [gold, green, c] = [new THREE.Color(0xb09a50), new THREE.Color(0x5c7a34), new THREE.Color()];
    spots.forEach(([x, y, z, size, r], i) => {
        m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r * 6.3), new THREE.Vector3(size * 1.9, size, size * 1.9));
        grass.setMatrixAt(i, m);
        grass.setColorAt(i, c.lerpColors(gold, green, rand(i * 3)).multiplyScalar(0.7 + r * 0.5));
    });
    group.add(grass);
    return group;
}

// The Ravenel Bridge: two diamond towers and fans of cable. x runs along the deck.
export function ravenelBridge() {
    const k = new Kit(360);
    const pale = 0xb8c4cc;
    const deck = 17;
    k.box('matte', pale, 300, 1.3, 5, 0, deck, 0);
    for (let x = -148; x <= 148; x += 8) k.ball('glow', 0xffd9a0, 0.38, x, deck + 2.6, 0, 3.2, 6);
    for (let x = -140; x <= 140; x += 28) if (Math.abs(Math.abs(x) - 56) > 8) k.box('matte', pale, 1.6, deck, 3, x, 0, 0);
    for (const tx of [-56, 56]) {
        for (const s of [-1, 1]) {
            k.rod('patio', pale, [tx, 0, s * 3], [tx, deck, s * 7.5], 1.1, 1, 6);
            k.rod('patio', pale, [tx, deck, s * 7.5], [tx, 58, s * 0.8], 1, 1, 6);
        }
        k.cyl('patio', pale, 1.5, 0.9, 13, tx, 56, 0, 8);
        k.ball('glow', 0xff2a1a, 0.6, tx, 69.8, 0, 5, 8);
        k.box('glow', 0xe8f2ff, 1.6, 0.5, 2.4, tx, 69, 0, null, 1.6);
        for (const dir of [-1, 1]) for (let i = 1; i <= 11; i++) k.rod('glow', 0xc8dcec, [tx, 66 - i * 0.9 + 0.5, 0], [tx + dir * i * 4.9, deck + 1.2, 0], 0.09, 0.8, 3);
    }
    return k.build();
}

// Morris Island light, banded and leaning a little.
export function lighthouse() {
    const k = new Kit(370);
    for (let i = 0; i < 8; i++) {
        const [r0, r1] = [lerp(3.4, 1.9, i / 8), lerp(3.4, 1.9, (i + 1) / 8)];
        k.cyl('patio', i % 2 ? 0x5a3428 : 0xb8a894, r0, r1, 4, 0, i * 4, 0, 18);
    }
    k.cyl('matte', 0x2a2422, 2.7, 2.7, 0.4, 0, 32, 0, 18);
    k.cyl('glow', 0xffe2a0, 1.2, 1.2, 2, 0, 32.4, 0, 12, 4);
    k.cyl('matte', 0x2a2422, 1.6, 0.1, 1.6, 0, 34.4, 0, 12);
    k.cyl('matte', 0x5c5438, 13, 11, 0.5, 0, -0.1, 0, 20);
    return k.build();
}
