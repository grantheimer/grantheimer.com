// Buildings and landmarks for the drive. Local axes: the front faces +z, y is up, meters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;

export function rand(n) {
    const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
}

function canvasTexture(w, h, draw, repeat = false) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
}

// ---------------------------------------------------------------- facades

// Each style is one tile of 8 bays by 8 floors. bay and floor are in meters.
const STYLES = {
    brick: { bay: 2.1, floor: 3.1, lit: 0.42, glass: 0 },
    deco: { bay: 1.7, floor: 3.0, lit: 0.46, glass: 0 },
    glass: { bay: 1.5, floor: 3.2, lit: 0.5, glass: 1 },
    condo: { bay: 2.8, floor: 3.0, lit: 0.5, glass: 0.4 },
    shop: { bay: 3.2, floor: 4.2, lit: 0.85, glass: 0.3 }
};
const WARM = ['#ffd9a0', '#ffc27a', '#ffb060', '#ffe9c8', '#f7a24e'];
const COOL = ['#e8f0ff', '#cfe0f7', '#fff3dc', '#bcd3ee', '#ffe2b0'];

function drawInterior(g, e, x, y, w, h, seed, style) {
    const warm = style !== 'glass';
    const palette = warm ? WARM : COOL;
    const color = palette[Math.floor(rand(seed + 1) * palette.length)];
    const level = 0.35 + rand(seed + 2) * 0.65;
    // Ceilings are bright, floors fall away: rooms read as rooms, not stickers.
    const light = e.createLinearGradient(0, y, 0, y + h);
    light.addColorStop(0, color);
    light.addColorStop(0.35, color);
    light.addColorStop(1, '#3a2412');
    e.globalAlpha = level;
    e.fillStyle = light;
    e.fillRect(x, y, w, h);
    e.globalAlpha = 1;
    const kind = rand(seed + 3);
    e.fillStyle = 'rgba(20,10,6,0.8)';
    if (kind < 0.3) e.fillRect(x, y, w, h * (0.2 + rand(seed + 4) * 0.45)); // blind
    else if (kind < 0.5) { // curtains
        e.fillRect(x, y, w * 0.2, h);
        e.fillRect(x + w * 0.8, y, w * 0.2, h);
    } else if (kind < 0.62) { // someone at the window
        const px = x + w * (0.3 + rand(seed + 5) * 0.4);
        e.beginPath();
        e.arc(px, y + h * 0.52, w * 0.07, 0, PI * 2);
        e.fill();
        e.fillRect(px - w * 0.11, y + h * 0.6, w * 0.22, h * 0.4);
    } else if (kind < 0.8) { // desks, lamps
        e.fillRect(x + w * 0.1, y + h * 0.72, w * 0.55, h * 0.28);
        e.fillStyle = '#fff6e0';
        e.fillRect(x + w * 0.65, y + h * 0.1, w * 0.12, h * 0.07);
    }
}

function makeFacade(style) {
    const size = 1024;
    const c = document.createElement('canvas');
    const m = document.createElement('canvas');
    c.width = c.height = m.width = m.height = size;
    const g = c.getContext('2d');
    const e = m.getContext('2d');
    e.fillStyle = '#000';
    e.fillRect(0, 0, size, size);
    const bw = size / 8;
    const fh = size / 8;
    const { lit } = STYLES[style];

    if (style === 'glass') {
        g.fillStyle = '#5c6a78';
        g.fillRect(0, 0, size, size);
    } else {
        g.fillStyle = '#cfc6b8';
        g.fillRect(0, 0, size, size);
        if (style === 'brick') {
            for (let y = 0; y < 128; y++) {
                for (let x = 0; x < 34; x++) {
                    const v = 150 + rand(x * 7 + y * 31) * 80;
                    g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.9})`;
                    g.fillRect((x + (y % 2) / 2) * 32 - 32, y * 8, 30.5, 6.8);
                }
            }
        } else {
            for (let i = 0; i < 9000; i++) {
                g.fillStyle = rand(i) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
                g.fillRect(rand(i + 0.3) * size, rand(i + 0.6) * size, 5, 2);
            }
        }
    }

    for (let f = 0; f < 8; f++) {
        const officeFloor = rand(f * 13 + 5);
        for (let b = 0; b < 8; b++) {
            const seed = f * 97 + b * 13 + style.length * 311;
            const X = b * bw;
            const Y = f * fh;
            const chance = style === 'glass' ? (officeFloor > 0.66 ? 0.92 : officeFloor > 0.3 ? 0.4 : 0.08) : lit;
            const on = rand(seed) < chance;
            let [x, y, w, h] = [X + bw * 0.24, Y + fh * 0.2, bw * 0.52, fh * 0.6];
            if (style === 'glass') [x, y, w, h] = [X + 5, Y + 14, bw - 10, fh - 22];
            if (style === 'deco') [x, y, w, h] = [X + bw * 0.22, Y + fh * 0.12, bw * 0.56, fh * 0.62];
            if (style === 'condo') [x, y, w, h] = [X + 8, Y + fh * 0.16, bw - 16, fh * 0.72];
            if (style === 'shop') [x, y, w, h] = [X + 9, Y + fh * 0.2, bw - 18, fh * 0.72];

            if (style === 'deco') { // piers run unbroken, spandrels sit back
                g.fillStyle = 'rgba(40,30,26,0.72)';
                g.fillRect(X + bw * 0.18, Y, bw * 0.64, fh);
                g.fillStyle = 'rgba(200,180,150,0.25)';
                g.fillRect(X + bw * 0.4, Y + fh * 0.8, bw * 0.2, fh * 0.16);
                g.fillStyle = 'rgba(255,255,255,0.14)';
                g.fillRect(X + bw * 0.1, Y, 3, fh);
            }
            if (style === 'brick') {
                g.fillStyle = '#e6dcc8';
                g.fillRect(x - 8, y - 12, w + 16, 11);
                g.fillRect(x - 9, y + h, w + 18, 7);
                g.fillStyle = 'rgba(0,0,0,0.35)';
                g.fillRect(x - 9, y + h + 7, w + 18, 3);
            }
            g.fillStyle = '#0a0e15';
            g.fillRect(x, y, w, h);
            const sheen = g.createLinearGradient(x, y, x + w * 0.6, y + h);
            sheen.addColorStop(0, 'rgba(140,165,205,0.38)');
            sheen.addColorStop(0.6, 'rgba(60,70,100,0.1)');
            sheen.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = sheen;
            g.fillRect(x, y, w, h);
            if (on) drawInterior(g, e, x, y, w, h, seed, style);

            const bar = (bx, by, bbw, bh, color) => {
                g.fillStyle = color;
                g.fillRect(bx, by, bbw, bh);
                e.fillStyle = '#000';
                e.fillRect(bx, by, bbw, bh);
            };
            const frame = style === 'glass' ? '#8b99a8' : style === 'shop' ? '#16130f' : '#2a2622';
            if (style !== 'glass') bar(x, y + h * 0.48, w, 4, frame);
            if (style === 'condo' || style === 'shop') bar(x + w * 0.5 - 2, y, 4, h, frame);
            if (style === 'glass') bar(x + w * 0.5 - 1, y, 2, h, frame);
            if (style === 'condo') { // balcony rail
                g.fillStyle = 'rgba(210,220,230,0.35)';
                g.fillRect(X, Y + fh * 0.62, bw * 0.96, fh * 0.26);
                e.fillStyle = 'rgba(0,0,0,0.35)';
                e.fillRect(X, Y + fh * 0.62, bw * 0.96, fh * 0.26);
                g.fillStyle = '#e4ddd2';
                g.fillRect(X, Y + fh * 0.9, bw, fh * 0.1);
            }
            if (style === 'shop') { // sign band over the window
                const hue = ['#ff7a4a', '#ffd27a', '#7ad0ff', '#ff5a7a', '#c8ffb0'][Math.floor(rand(seed + 9) * 5)];
                if (rand(seed + 8) > 0.45) {
                    e.fillStyle = hue;
                    for (let i = 0; i < 5; i++) e.fillRect(X + bw * (0.2 + i * 0.12), Y + fh * 0.08, bw * 0.07, fh * 0.06);
                }
            }
        }
        if (style === 'glass') {
            g.fillStyle = '#2b343f';
            g.fillRect(0, f * fh, size, 9);
        }
    }
    const make = (canvas) => {
        const t = new THREE.CanvasTexture(canvas);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        return t;
    };
    const glass = STYLES[style].glass;
    return new THREE.MeshStandardMaterial({
        map: make(c),
        emissiveMap: make(m),
        emissive: 0xffffff,
        emissiveIntensity: style === 'shop' ? 0.95 : 0.95,
        roughness: glass === 1 ? 0.4 : 0.8,
        metalness: glass === 1 ? 0.55 : 0,
        vertexColors: true
    });
}

let shared = null;
function materials() {
    if (shared) return shared;
    shared = {
        matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
        metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.92 }),
        pane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.6 }),
        glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
        cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })
    };
    // Under the cafe awnings: everything picks up a little of its own color from the bulbs,
    // which costs far less than real lights.
    shared.patio = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: 0xffb27a, emissiveIntensity: 0.42 });
    shared.patio.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;');
    };
    // Leaves and awnings: seen from both sides, faintly lit by the street.
    shared.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0xffc890, emissiveIntensity: 0.2, side: THREE.DoubleSide });
    shared.leaf.onBeforeCompile = shared.patio.onBeforeCompile;
    shared.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.45 });
    for (const style of Object.keys(STYLES)) shared[style] = makeFacade(style);
    // Curved and slanted glass walls.
    shared.glassy = shared.glass.clone();
    shared.glassy.side = THREE.DoubleSide;
    return shared;
}

// ---------------------------------------------------------------- kit

const tint = new THREE.Color();

// Collects colored pieces and turns them into a handful of meshes.
export class Kit {
    constructor(seed = 1) {
        this.parts = new Map();
        this.extra = [];
        this.seed = seed;
        this.origin = new THREE.Matrix4();
    }

    add(material, color, geo, power = 1) {
        if (geo.index) geo = geo.toNonIndexed();
        const count = geo.attributes.position.count;
        tint.set(color).multiplyScalar(power);
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
        geo.applyMatrix4(this.origin);
        if (!this.parts.has(material)) this.parts.set(material, []);
        this.parts.get(material).push(geo);
        return geo;
    }

    // Everything added inside fn is moved by (x, y, z) and turned by ry.
    at(x, y, z, ry, fn) {
        const saved = this.origin.clone();
        this.origin.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
        fn();
        this.origin.copy(saved);
    }

    // y is the bottom of the box.
    box(material, color, w, h, d, x = 0, y = 0, z = 0, rot = null, power = 1) {
        const geo = new THREE.BoxGeometry(w, h, d);
        if (rot) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
        return this.add(material, color, geo.translate(x, y + h / 2, z), power);
    }

    // y is the bottom of the cylinder.
    cyl(material, color, r0, r1, h, x = 0, y = 0, z = 0, seg = 20, power = 1) {
        return this.add(material, color, new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), power);
    }

    ball(material, color, r, x, y, z, power = 1, seg = 12) {
        return this.add(material, color, new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).translate(x, y, z), power);
    }

    lathe(material, color, profile, x = 0, y = 0, z = 0, seg = 32) {
        return this.add(material, color, new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z));
    }

    rod(material, color, a, b, r, power = 1, seg = 5) {
        const from = new THREE.Vector3(...a);
        const dir = new THREE.Vector3(...b).sub(from);
        const geo = new THREE.CylinderGeometry(r, r, dir.length(), seg);
        geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
        return this.add(material, color, geo.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2), power);
    }

    prism(material, color, points, depth, x, y, z, ry = 0, power = 1) {
        const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
        return this.add(material, color, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateY(ry).translate(x, y, z), power);
    }

    // One flat wall between two ground points, windows snapped to whole bays.
    wall(style, color, x0, z0, x1, z1, y0, y1) {
        const { bay, floor } = STYLES[style];
        const len = Math.hypot(x1 - x0, z1 - z0);
        const bays = Math.max(1, Math.round(len / bay));
        const floors = Math.max(1, Math.round((y1 - y0) / floor));
        const u = Math.floor(rand(this.seed++) * 8) / 8;
        const v = style === 'shop' ? Math.floor(rand(this.seed++) * 8) / 8 : Math.floor(rand(this.seed++) * 8) / 8;
        const nx = -(z1 - z0) / len;
        const nz = (x1 - x0) / len;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute([u, v, u + bays / 8, v, u + bays / 8, v + floors / 8, u, v + floors / 8], 2));
        geo.setIndex([0, 1, 2, 0, 2, 3]);
        return this.add(style, color, geo);
    }

    block(style, color, w, h, d, x = 0, y = 0, z = 0) {
        const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
        this.wall(style, color, a, e, b, e, y, y + h);
        this.wall(style, color, b, c, a, c, y, y + h);
        this.wall(style, color, b, e, b, c, y, y + h);
        this.wall(style, color, a, c, a, e, y, y + h);
        this.box('matte', 0x1c1a1c, w - 0.02, 0.06, d - 0.02, x, y + h - 0.06, z);
    }

    build() {
        const group = new THREE.Group();
        const mats = materials();
        for (const [key, geos] of this.parts) group.add(new THREE.Mesh(mergeGeometries(geos), mats[key]));
        for (const o of this.extra) group.add(o);
        return group;
    }

    mesh(geo, material) {
        this.extra.push(new THREE.Mesh(geo.applyMatrix4(this.origin), material));
    }
}

export function picture(w, h, draw, power = 1, alpha = false) {
    const map = canvasTexture(w, h, draw);
    return new THREE.MeshStandardMaterial({
        map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: power, roughness: 0.7,
        alphaTest: alpha ? 0.5 : 0, transparent: false, side: THREE.DoubleSide
    });
}

// ---------------------------------------------------------------- everyday buildings

const STONES = { brick: [0x8a4a36, 0x9c6248, 0x6e4034, 0xa8876a], deco: [0xc2ad8c, 0xa89a88, 0xb8a27e], glass: [0x9fb4c8, 0x7f95ad, 0xb8c4d0], condo: [0xb8aea2, 0x8f8a88, 0xc4b49c] };

function roofGear(k, seed, w, d, y, city) {
    k.box('matte', 0x35322f, w * 0.36, 1.7, d * 0.36, w * 0.14, y, -d * 0.1);
    k.box('metal', 0x7a7f86, 1.2, 0.9, 1.6, -w * 0.25, y, d * 0.18);
    k.box('metal', 0x6a6f76, 0.9, 0.7, 0.9, -w * 0.1, y, d * 0.28);
    if (city === 'nyc' && rand(seed + 3) > 0.35) { // wooden water tank
        const [x, z] = [-w * 0.2, -d * 0.2];
        for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) k.rod('matte', 0x1c1a18, [x + a, y, z + b], [x + a * 0.8, y + 2, z + b * 0.8], 0.07);
        k.cyl('matte', 0x5a3e2a, 1.15, 1.1, 2.1, x, y + 2, z, 14);
        k.cyl('matte', 0x2e2620, 1.25, 0.05, 0.9, x, y + 4.1, z, 14);
    }
    if (rand(seed + 4) > 0.6) {
        k.rod('metal', 0x8a8f96, [w * 0.2, y + 1.5, 0], [w * 0.2, y + 6.5, 0], 0.05);
        k.ball('glow', 0xff2a1a, 0.13, w * 0.2, y + 6.6, 0, 5, 6);
    }
}

export function cityBuilding(seed, w, h, d, { style = 'brick', city = '' } = {}) {
    const k = new Kit(Math.floor(seed * 1000) + 3);
    const stones = STONES[style];
    const color = stones[Math.floor(rand(seed) * stones.length)];
    const trim = style === 'glass' ? 0x39424c : 0xb8a88e;
    const base = 4.2;
    k.block('shop', 0x8a8078, w, base, d);
    k.box('matte', trim, w + 0.35, 0.35, d + 0.35, 0, base, 0);
    if (style !== 'glass') {
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('matte', trim, 0.6, base, 0.6, x * w / 2, 0, z * d / 2);
        if (rand(seed + 1) > 0.4) { // awnings over the shops
            const cloth = [0x7a1f1f, 0x1f4a3a, 0x1f2f5a, 0x8a5a1a][Math.floor(rand(seed + 2) * 4)];
            for (const x of [-1, 1]) for (let z = -d / 2 + 2; z < d / 2 - 1; z += 3.4) k.box('cloth', cloth, 1.1, 0.06, 2.4, x * (w / 2 + 0.5), 3.0, z, [0, 0, x * -0.4]);
        }
    }
    let y = base + 0.35;
    let [cw, cd] = [w, d];
    const tiers = h > 48 ? [0.55, 0.27, 0.18] : h > 28 ? [0.72, 0.28] : [1];
    tiers.forEach((share, i) => {
        const th = (h - y) * (i === tiers.length - 1 ? 1 : share);
        k.block(style, color, cw, th, cd, 0, y, 0);
        if (style === 'deco' || style === 'brick') { // corner piers catch the light
            for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('matte', color, 0.42, th + 0.5, 0.42, x * cw / 2, y, z * cd / 2);
        }
        y += th;
        const lip = style === 'glass' ? 0.12 : 0.5;
        if (style === 'brick') {
            k.box('matte', trim, cw + 0.4, 0.3, cd + 0.4, 0, y - 0.5, 0);
            for (let x = -cw / 2 + 0.4; x < cw / 2; x += 0.9) for (const z of [-1, 1]) k.box('matte', trim, 0.25, 0.4, 0.3, x, y - 0.15, z * (cd / 2 + 0.25));
        }
        k.box('matte', trim, cw + lip * 2, 0.35, cd + lip * 2, 0, y + 0.1, 0);
        k.box('matte', color, cw + 0.05, 0.9, cd + 0.05, 0, y - 0.1, 0);
        y += 0.7;
        if (i < tiers.length - 1) {
            cw *= 0.76;
            cd *= 0.76;
        }
    });
    if (style === 'deco' && h > 30) {
        k.block(style, color, cw * 0.5, 3, cd * 0.5, 0, y, 0);
        k.cyl('metal', 0xcfd6dc, cw * 0.2, 0.05, h * 0.16, 0, y + 3, 0, 8);
        k.box('glow', 0xffc27a, cw * 0.86, 0.1, cd * 0.86, 0, y + 0.02, 0, null, 1.6);
    } else roofGear(k, seed, cw, cd, y, city);
    if (style === 'glass' && rand(seed + 6) > 0.4) k.box('glow', [0x7ad0ff, 0xff7ac8, 0xfff0d0][Math.floor(rand(seed + 7) * 3)], cw + 0.1, 0.16, cd + 0.1, 0, y - 0.7, 0, null, 2.2);
    return k.build();
}

export function wayside(seed, kind) {
    const k = new Kit(Math.floor(seed * 997));
    if (kind === 'gas') {
        k.box('matte', 0xd8d2c8, 9, 0.5, 6, 0, 4.4, 3);
        k.box('glow', 0xff5a2a, 9.1, 0.14, 6.1, 0, 4.58, 3, null, 2.4);
        k.box('glow', 0xf4f8ff, 7.6, 0.03, 4.6, 0, 4.36, 3, null, 2.6);
        for (const x of [-2.6, 2.6]) {
            k.box('metal', 0xb8bcc2, 0.3, 4.4, 0.3, x, 0, 3);
            k.box('matte', 0xc23a1a, 0.7, 1.7, 0.5, x, 0.15, 1.9);
            k.box('glow', 0xbfe4ff, 0.46, 0.3, 0.52, x, 1.35, 1.9, null, 1.6);
        }
        k.block('shop', 0xb0a89c, 9.6, 4.2, 5, 0, 0, -4);
        k.box('matte', 0x3a3632, 10, 0.3, 5.4, 0, 4.2, -4);
        k.box('metal', 0x8a8f96, 0.2, 8, 0.2, 6.6, 0, 5);
        k.box('glow', 0xff5a2a, 2.2, 1.3, 0.3, 6.6, 7.2, 5, null, 1.7);
        k.box('glow', 0xfff0c8, 2, 0.8, 0.3, 6.6, 6.2, 5, null, 1.3);
    } else { // town water tower
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * PI * 2;
            k.rod('metal', 0x7a8088, [Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(a) * 2, 12, Math.sin(a) * 2], 0.12);
            const b = ((i + 1) / 6) * PI * 2;
            for (const [y, r] of [[4, 2.67], [8, 2.33]]) k.rod('metal', 0x7a8088, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r], 0.05);
        }
        k.cyl('metal', 0x7a8088, 0.3, 0.3, 12, 0, 0, 0, 10);
        k.lathe('matte', 0xb4c0c4, [[0.3, 11.4], [1.8, 12], [2.7, 13.2], [2.8, 14], [2.8, 16], [2.5, 17], [1.4, 18], [0, 18.5]]);
        k.lathe('matte', 0xb4471a, [[2.83, 14.6], [2.84, 15.3]]);
        k.ball('glow', 0xff2a1a, 0.18, 0, 18.8, 0, 5, 8);
    }
    return k.build();
}

// ---------------------------------------------------------------- classical helpers

function column(k, color, r, h, x, y, z) {
    k.box('matte', color, r * 2.7, r * 0.5, r * 2.7, x, y, z);
    k.lathe('matte', color, [[r * 1.25, r * 0.5], [r * 1.02, r * 0.9], [r, h * 0.35], [r * 0.84, h - r * 1.5], [r * 1.2, h - r * 0.6]], x, y, z, 14);
    k.box('matte', color, r * 2.8, r * 0.6, r * 2.8, x, y + h - r * 0.6, z);
}

function pediment(k, color, w, h, depth, x, y, z) {
    k.prism('matte', color, [[-w / 2, 0], [w / 2, 0], [0, h]], depth, x, y, z - depth);
    for (const s of [-1, 1]) {
        const a = Math.atan2(h, w / 2);
        k.box('matte', color, Math.hypot(w / 2, h) + 0.3, 0.28, depth + 0.6, x + s * w / 4, y + h / 2 + 0.02, z - depth / 2 + 0.15, [0, 0, -s * a]);
    }
}

export function portico(k, color, w, h, count, r, x, y, z, deep = 2.4) {
    for (let i = 0; i < count; i++) column(k, color, r, h, x + (i / (count - 1) - 0.5) * (w - r * 3), y, z + deep - r * 1.5);
    k.box('matte', color, w, h * 0.13, deep + 0.4, x, y + h, z + deep / 2);
    k.box('matte', color, w + 0.5, 0.22, deep + 0.9, x, y + h * 1.13, z + deep / 2);
    pediment(k, color, w + 0.3, w * 0.17, deep + 0.4, x, y + h * 1.13 + 0.2, z + deep + 0.2);
    for (let i = 0; i < 4; i++) k.box('matte', color, w + 1 + i * 0.7, y / 4, deep + 0.6 + i * 0.6, x, y - (i + 1) * (y / 4), z + deep / 2 + i * 0.3);
}

export function archWindow(k, w, h, x, y, z, power = 1.2, trimColor = 0xd8cdbb, ry = 0) {
    k.at(x, y, z, ry, () => {
        const shape = (r, tall) => {
            const s = new THREE.Shape();
            s.moveTo(-r, 0);
            s.lineTo(r, 0);
            s.lineTo(r, tall - r);
            s.absarc(0, tall - r, r, 0, PI, false);
            return s;
        };
        k.add('matte', trimColor, new THREE.ExtrudeGeometry(shape(w / 2 + 0.14, h + 0.14), { depth: 0.12, bevelEnabled: false, curveSegments: 10 }));
        k.add('glow', 0xffb866, new THREE.ShapeGeometry(shape(w / 2, h), 10).translate(0, 0, 0.14), power);
        k.box('matte', 0x2a2420, 0.06, h - 0.1, 0.05, 0, 0, 0.15);
        for (let yy = h * 0.3; yy < h; yy += h * 0.3) k.box('matte', 0x2a2420, w, 0.05, 0.05, 0, yy, 0.15);
    });
}

// ---------------------------------------------------------------- Texas

export function reunionTower() {
    const k = new Kit(5);
    const concrete = 0xa8a29a;
    k.cyl('matte', 0x6a655f, 6.4, 5.8, 1.6, 0, 0, 0, 24);
    k.cyl('matte', concrete, 1.05, 1.05, 33, 0, 0, 0, 20);
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + PI / 6;
        const [x, z] = [Math.cos(a) * 2.6, Math.sin(a) * 2.6];
        k.cyl('matte', concrete, 0.72, 0.72, 34, x, 0, z, 16);
        for (let y = 5; y < 32; y += 5.4) k.rod('matte', concrete, [0, y, 0], [x, y, z], 0.16);
        // Glass elevators with lit cabs.
        k.box('glow', 0xffe0b0, 0.5, 0.9, 0.2, x * 1.3, 8 + i * 8, z * 1.3, null, 2);
    }
    // Three round decks inside the ball.
    const ball = 38;
    const R = 5.6;
    for (const [y, r] of [[-2.2, 4.1], [0, 4.7], [2, 4.2]]) {
        k.cyl('matte', 0x4a4540, r, r, 0.35, 0, ball + y - 0.9, 0, 36);
        k.cyl('glow', 0xffb060, r - 0.25, r - 0.25, 1.1, 0, ball + y - 0.5, 0, 36, 0.75);
    }
    // Geodesic struts with a light at every joint.
    const ico = new THREE.IcosahedronGeometry(R, 3);
    const p = ico.attributes.position;
    const joints = new Map();
    const struts = new Set();
    const id = (i) => {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
        if (!joints.has(key)) joints.set(key, [p.getX(i), p.getY(i) + ball, p.getZ(i)]);
        return key;
    };
    for (let i = 0; i < p.count; i += 3) {
        const t = [id(i), id(i + 1), id(i + 2)];
        for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) struts.add([t[a], t[b]].sort().join('|'));
    }
    for (const s of struts) {
        const [a, b] = s.split('|');
        k.rod('metal', 0x9aa4b0, joints.get(a), joints.get(b), 0.035, 1, 3);
    }
    for (const j of joints.values()) k.add('glow', 0xfff2d8, new THREE.OctahedronGeometry(0.11).translate(...j), 5);
    k.rod('metal', 0xb0b6bc, [0, ball + R, 0], [0, ball + R + 6, 0], 0.09);
    k.ball('glow', 0xff2a1a, 0.2, 0, ball + R + 6.1, 0, 5, 8);
    return k.build();
}

// Renaissance Revival in "sunset red" granite.
export function texasCapitol() {
    const k = new Kit(9);
    const red = 0xc88672;
    const pale = 0xd8a090;
    const wing = (x, w, h, d) => {
        k.block('deco', red, w, h, d, x, 1.6, 0);
        k.box('matte', pale, w + 0.6, 1.6, d + 0.6, x, 0, 0);
        k.box('matte', pale, w + 0.7, 0.4, d + 0.7, x, 1.6 + h, 0);
        k.box('matte', red, w, 1, d, x, 2 + h, 0);
        for (let i = 0; i <= Math.round(w / 2.4); i++) k.box('matte', pale, 0.4, h, 0.4, x - w / 2 + i * (w / Math.round(w / 2.4)), 1.6, d / 2 + 0.1);
    };
    wing(-13, 14, 9, 12);
    wing(13, 14, 9, 12);
    wing(-20.5, 6, 11, 15);
    wing(20.5, 6, 11, 15);
    wing(0, 13, 13, 16);
    for (const s of [-1, 1]) pediment(k, pale, 6.4, 1.8, 0.8, s * 20.5, 13.4, 7.9);
    portico(k, pale, 9, 8.6, 6, 0.42, 0, 1.6, 8, 2.4);
    archWindow(k, 3, 5.4, 0, 1.7, 8.1, 1.4, pale);
    // Drum: two rings of columns, then a ribbed dome and lantern.
    let y = 16;
    k.cyl('matte', pale, 6.4, 6.2, 1.4, 0, y, 0, 32);
    y += 1.4;
    for (const [r, h, n] of [[5.3, 5, 20], [4.9, 3, 20]]) {
        k.cyl('matte', red, r - 0.6, r - 0.6, h, 0, y, 0, 32);
        for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2;
            k.cyl('matte', pale, 0.17, 0.15, h, Math.sin(a) * r, y, Math.cos(a) * r, 8);
            const b = a + PI / n;
            archWindow(k, 0.62, h * 0.7, Math.sin(b) * (r - 0.62), y + h * 0.14, Math.cos(b) * (r - 0.62), 1.5, pale, b);
        }
        y += h;
        k.cyl('matte', pale, r + 0.4, r + 0.3, 0.4, 0, y, 0, 32);
        y += 0.4;
    }
    const dome = [];
    for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * PI * 0.46;
        dome.push([Math.cos(a) * 4.6, Math.sin(a) * 5.8]);
    }
    k.lathe('matte', red, dome, 0, y, 0, 40);
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2;
        for (let j = 0; j < 13; j++) {
            const [r0, h0] = dome[j];
            const [r1, h1] = dome[j + 1];
            k.rod('matte', pale, [Math.sin(a) * r0, y + h0, Math.cos(a) * r0], [Math.sin(a) * r1, y + h1, Math.cos(a) * r1], 0.1, 1, 4);
        }
    }
    y += 5.7;
    k.cyl('matte', pale, 1.1, 1.1, 0.4, 0, y, 0, 16);
    k.cyl('glow', 0xffd9a0, 0.6, 0.6, 1.8, 0, y + 0.4, 0, 12, 2.4);
    for (let i = 0; i < 8; i++) k.cyl('matte', pale, 0.09, 0.09, 1.8, Math.sin(i * PI / 4) * 0.85, y + 0.4, Math.cos(i * PI / 4) * 0.85, 6);
    k.lathe('matte', red, [[1.05, 2.2], [0.8, 2.7], [0.2, 3.3], [0.12, 3.6]], 0, y, 0, 16);
    // Goddess of Liberty with her star.
    k.lathe('matte', 0xefe6d6, [[0.34, 3.5], [0.22, 4.5], [0.28, 5.0], [0.1, 5.3], [0.15, 5.5], [0, 5.7]], 0, y, 0, 10);
    k.rod('matte', 0xefe6d6, [0.15, y + 5, 0], [0.4, y + 6, 0], 0.05);
    k.ball('glow', 0xffd27a, 0.13, 0.42, y + 6.1, 0, 4, 6);
    // Floodlit base and oak-lined walk.
    for (let x = -22; x <= 22; x += 4) k.box('glow', 0xffc890, 1.2, 0.08, 0.2, x, 0.02, 9.6, null, 2.4);
    return k.build();
}

// Lit burnt orange, the way it is after a win.
export function utTower() {
    const k = new Kit(21);
    const lime = 0xe0c49c;
    const orange = 0xff6a10;
    k.block('brick', lime, 26, 11, 14, 0, 0, -2);
    k.box('matte', 0xa8502c, 27, 0.5, 15, 0, 11, -2);
    k.prism('matte', 0xa8502c, [[-7.6, 0], [7.6, 0], [0, 2.6]], 27, -13.5, 11.4, -2, PI / 2);
    portico(k, lime, 14, 7.6, 8, 0.4, 0, 1.2, 5, 2);
    for (let i = -3; i <= 3; i++) archWindow(k, 1.2, 4.6, i * 3.3, 2, 5.05, 1.4, lime);
    const [w, h] = [8.4, 38];
    k.box('matte', lime, w, h, w, 0, 11, -2);
    for (const f of [0, 1, 2, 3]) {
        k.at(0, 11, -2, f * PI / 2, () => {
            for (const x of [-3.9, 3.9]) k.box('matte', lime, 0.7, h, 0.4, x, 0, w / 2);
            for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) {
                k.box('matte', 0x3a2c22, 0.55, h - 5, 0.05, x, 2, w / 2 + 0.01);
                for (let y = 2.4; y < h - 4; y += 1.55) {
                    if (rand(f * 77 + x * 13 + y) > 0.35) k.box('glow', 0xffb060, 0.46, 0.95, 0.05, x, y, w / 2 + 0.03, null, 0.9);
                }
            }
            // Gold-rimmed clock on each face.
            k.add('glow', 0xfff0d0, new THREE.CircleGeometry(1.7, 40).translate(0, h + 2.6, w / 2 - 0.28), 1.5);
            k.add('metal', 0xd8a040, new THREE.TorusGeometry(1.75, 0.12, 8, 40).translate(0, h + 2.6, w / 2 - 0.25));
            for (let i = 0; i < 12; i++) k.box('matte', 0x1a120c, 0.09, 0.32, 0.03, Math.sin(i * PI / 6) * 1.42, h + 2.44 + Math.cos(i * PI / 6) * 1.42, w / 2 - 0.25);
            k.box('matte', 0x1a120c, 0.09, 1.2, 0.03, 0, h + 2.6, w / 2 - 0.24);
            k.box('matte', 0x1a120c, 0.8, 0.09, 0.03, 0.4, h + 2.56, w / 2 - 0.24);
            // Floodlights washing the top.
            k.box('glow', orange, w - 0.8, 0.1, 0.1, 0, h - 0.4, w / 2 + 0.4, null, 5);
        });
    }
    let y = 11 + h;
    k.box('matte', lime, w + 1, 0.5, w + 1, 0, y - 0.3, -2);
    k.box('matte', orange, w - 0.6, 5.2, w - 0.6, 0, y, -2);
    k.box('glow', orange, w - 0.9, 0.12, w - 0.9, 0, y + 5.2, -2, null, 3);
    y += 5.3;
    k.box('matte', orange, w - 0.2, 0.5, w - 0.2, 0, y, -2);
    // Belfry: an open temple of columns with light inside.
    k.box('glow', 0xff8a2a, 3.6, 4.4, 3.6, 0, y + 0.5, -2, null, 1.5);
    for (let i = 0; i < 4; i++) k.at(0, y + 0.5, -2, i * PI / 2, () => {
        for (let j = 0; j < 4; j++) k.cyl('matte', orange, 0.24, 0.2, 4.4, -2.7 + j * 1.8, 0, 2.7, 10);
    });
    y += 4.9;
    k.box('matte', orange, 6.8, 0.6, 6.8, 0, y, -2);
    for (let i = 0; i < 6; i++) k.box('matte', orange, 5.8 - i * 0.95, 0.55, 5.8 - i * 0.95, 0, y + 0.6 + i * 0.55, -2);
    k.rod('metal', 0xd8b070, [0, y + 3.8, -2], [0, y + 6.6, -2], 0.07);
    return k.build();
}

// Frost Bank Tower: limestone base, chamfered glass shaft, folded crown. Seen from
// the corner, the round logos are the owl's eyes and the crown peaks are its ears.
export function frostTower() {
    const k = new Kit(33);
    const pane = 0x8fb8cc;
    k.block('shop', 0xb8a88e, 15, 4.2, 15);
    k.block('condo', 0xcbb892, 14.6, 8, 14.6, 0, 4.2, 0);
    k.box('matte', 0xcbb892, 15.2, 0.6, 15.2, 0, 12.2, 0);
    const oct = (r, c) => [[-r + c, r], [r - c, r], [r, r - c], [r, -r + c], [r - c, -r], [-r + c, -r], [-r, -r + c], [-r, r - c]];
    const tier = (r, c, y0, y1) => {
        const pts = oct(r, c);
        pts.forEach(([x, z], i) => {
            const [x1, z1] = pts[(i + 1) % 8];
            k.wall('glass', pane, x, z, x1, z1, y0, y1);
            k.rod('metal', 0xc8d6e0, [x, y0, z], [x, y1, z], 0.08);
        });
        k.box('matte', 0x39424c, r * 2 - 0.3, 0.12, r * 2 - 0.3, 0, y1 - 0.1, 0);
    };
    tier(6.2, 1.4, 12.6, 30);
    tier(5.7, 1.5, 30, 40);
    tier(5.2, 1.6, 40, 47);
    // Crown: four faceted glass petals that fold inward, step above step, lit from within.
    const petal = (y, half, tall, lean, power) => {
        for (let i = 0; i < 4; i++) k.at(0, y, 0, i * PI / 2, () => {
            const geo = new THREE.BufferGeometry();
            const top = half - lean;
            geo.setAttribute('position', new THREE.Float32BufferAttribute([
                -half, 0, half * 0.82, 0, 0, half, 0, tall, top,
                0, 0, half, half, 0, half * 0.82, 0, tall, top,
                -half, 0, half * 0.82, 0, tall, top, -half * 0.7, tall * 0.55, top * 0.8,
                half, 0, half * 0.82, half * 0.7, tall * 0.55, top * 0.8, 0, tall, top
            ], 3));
            geo.computeVertexNormals();
            k.add('glow', 0x9fd4f0, geo, power);
            for (const [a, b] of [[[-half, 0, half * 0.82], [0, tall, top]], [[half, 0, half * 0.82], [0, tall, top]], [[0, 0, half], [0, tall, top]]]) k.rod('metal', 0xe8f4fa, a, b, 0.07);
        });
    };
    petal(47, 5.0, 6.5, 2.0, 0.42);
    petal(50, 3.7, 6.5, 1.7, 0.6);
    petal(53, 2.5, 6.8, 1.6, 0.85);
    k.cyl('glow', 0xd8f0ff, 1.6, 0.4, 10, 0, 47, 0, 8, 0.8);
    // Eyes on the two faces that meet at the corner.
    for (const [i, ry] of [[0, 0], [1, -PI / 2], [2, PI / 2], [3, PI]]) k.at(0, 43.4, 0, ry, () => {
        k.add('glow', 0xffffff, new THREE.RingGeometry(0.9, 1.75, 40).translate(0, 0, 5.3), 2);
        k.add('glow', 0xffffff, new THREE.CircleGeometry(0.42, 24).translate(0, 0, 5.3), 1.6 + i * 0);
        k.add('matte', 0x0c1a24, new THREE.CircleGeometry(0.92, 32).translate(0, 0, 5.27));
    });
    return k.build();
}

// Block 185, the glass sail on Lady Bird Lake.
export function sailTower() {
    const k = new Kit(41);
    const H = 62;
    const cols = 24;
    const rows = 40;
    const at = (u, v) => {
        // The west wall curves back as it rises, like cloth filled with wind.
        const half = 9 - 3.4 * Math.pow(v, 1.6);
        const x = (u - 0.5) * 2 * half + 1.8 * v;
        const z = 5.2 - 6.6 * Math.pow(v, 1.9) - 2.6 * Math.pow(u - 0.5, 2) * 4;
        const top = H * (1 - 0.13 * u);
        return [x, 4.4 + v * top, z];
    };
    const sheet = (flip) => {
        const pos = [];
        const uv = [];
        const index = [];
        for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
            const [x, y, z] = at(c / cols, r / rows);
            pos.push(x, y, flip ? -4.6 - 1.2 * (r / rows) * -1 : z);
            uv.push((c / cols) * 1.5, (r / rows) * 2.5);
        }
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const a = r * (cols + 1) + c;
            const b = a + cols + 1;
            index.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]));
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(index);
        geo.computeVertexNormals();
        k.add('glassy', 0xb4d0e0, geo);
    };
    sheet(false);
    sheet(true);
    // Stepped, planted terraces close the sides.
    for (let r = 0; r < 18; r++) {
        const v = r / 18;
        const v1 = (r + 1) / 18;
        for (const u of [0, 1]) {
            const [x, y, z] = at(u, v);
            const [, y1] = at(u, v1);
            k.wall('glass', 0xb4d0e0, ...(u ? [x, z, x, -4.6 + 1.2 * v] : [x, -4.6 + 1.2 * v, x, z]), y, y1);
            k.box('matte', 0xd8dee2, 0.7, 0.14, Math.max(0.5, z + 4.6), x, y1 - 0.1, (z - 4.6) / 2);
            if (r % 3 === 1) k.box('matte', 0x3e6b48, 0.8, 0.5, Math.max(0.4, z + 3.6), x, y1, (z - 4.6) / 2);
        }
    }
    for (const u of [0, 1]) for (let r = 0; r < rows; r++) k.rod('glow', 0xe8f6ff, at(u, r / rows), at(u, (r + 1) / rows), 0.07, 1.6, 4);
    for (let c = 0; c < cols; c++) k.rod('glow', 0xe8f6ff, at(c / cols, 1), at((c + 1) / cols, 1), 0.07, 2, 4);
    k.block('shop', 0x9aa4ac, 18, 4.3, 10.4, 0, 0, 0);
    return k.build();
}

// The Independent, "the Jenga tower": four blocks slid off each other.
export function jengaTower() {
    const k = new Kit(52);
    k.block('shop', 0xa8a29a, 14, 4.2, 12);
    let y = 5;
    k.box('matte', 0x8d8882, 13, 0.8, 11, 0, 4.2, 0);
    const blocks = [[-1.4, 0.8, 12.5, 10, 7], [1.7, -0.9, 12, 10, 6], [-1.6, 1.2, 11, 9.4, 6], [1.3, -0.6, 9.6, 8.4, 6]];
    for (const [x, z, w, d, floors] of blocks) {
        const h = floors * 2.5;
        k.block('glass', 0xa7c4ce, w - 0.8, h, d - 0.8, x, y, z);
        for (let f = 0; f <= floors; f++) k.box('matte', 0xe6e1d8, w, 0.22, d, x, y + f * 2.5 - 0.11, z);
        for (let i = 0; i < 26; i++) { // balconies scattered over the faces
            const f = Math.floor(rand(i * 3 + x) * floors);
            const s = rand(i + 7) > 0.5 ? 1 : -1;
            const along = (rand(i * 5 + z) - 0.5) * 0.8;
            if (rand(i + 1) > 0.5) k.box('matte', 0xd8d2c8, 1.8, 0.9, 0.9, x + along * w, y + f * 2.5, z + s * (d / 2 + 0.2));
            else k.box('matte', 0xd8d2c8, 0.9, 0.9, 1.8, x + s * (w / 2 + 0.2), y + f * 2.5, z + along * d);
        }
        k.box('glow', 0xfff0d8, w + 0.1, 0.1, d + 0.1, x, y - 0.2, z, null, 2);
        y += h + 1.6;
        k.box('pane', 0x4a5a64, w * 0.6, 1.7, d * 0.6, x * 0.3, y - 1.65, z * 0.3);
    }
    // Crown: open steel frame.
    const [cw, cd] = [8, 7];
    for (let i = 0; i < 4; i++) k.at(0.8, y - 1.6, -0.3, i * PI / 2, () => {
        const w = i % 2 ? cd : cw;
        const d = i % 2 ? cw : cd;
        for (let x = 0; x <= 5; x++) k.rod('metal', 0xd8dee2, [(x / 5 - 0.5) * w, 0, d / 2], [(x / 5 - 0.5) * w, 5.4, d / 2], 0.09);
        for (const yy of [1.8, 3.6, 5.4]) k.rod('metal', 0xd8dee2, [-w / 2, yy, d / 2], [w / 2, yy, d / 2], 0.09);
        k.box('glow', 0x9ad0ff, w * 0.8, 0.1, 0.1, 0, 0.1, d / 2 - 0.4, null, 3);
    });
    return k.build();
}

// ---------------------------------------------------------------- bodies for the named stops

// Dallas Hall, SMU: brick, six-column portico, copper-green dome.
export function dallasHall() {
    const k = new Kit(61);
    k.block('brick', 0x9a4a34, 18, 9, 10, 0, 1.4, 0);
    k.box('matte', 0xd8cdbb, 18.6, 1.4, 10.6);
    k.box('matte', 0xd8cdbb, 18.8, 0.5, 10.8, 0, 10.4, 0);
    k.box('matte', 0xe6dccb, 18, 0.9, 10, 0, 10.9, 0);
    portico(k, 0xe6dccb, 9, 7.4, 6, 0.42, 0, 1.4, 5, 2.4);
    for (const x of [-7.3, -5.4, 5.4, 7.3]) archWindow(k, 1.1, 3.2, x, 2.4, 5.02, 1.3);
    k.cyl('matte', 0xe6dccb, 4, 4, 1.8, 0, 11.6, -0.5, 32);
    for (let i = 0; i < 16; i++) k.cyl('matte', 0xf0e8da, 0.14, 0.14, 1.8, Math.sin(i * PI / 8) * 4.1, 11.6, Math.cos(i * PI / 8) * 4.1 - 0.5, 6);
    k.lathe('matte', 0x6a9a88, [[4.3, 0], [4.1, 0.9], [3.4, 2.1], [2.1, 3], [0.8, 3.4], [0, 3.5]], 0, 13.4, -0.5, 36);
    k.cyl('glow', 0xffe0b0, 0.4, 0.4, 0.9, 0, 16.9, -0.5, 10, 2);
    return k.build();
}

// Dallas City Hall: I. M. Pei's inverted, leaning concrete wedge.
export function cityHall() {
    const k = new Kit(62);
    const c = 0xc4a987;
    const lean = 5;
    const [w, h] = [22, 16];
    for (let i = 0; i < 7; i++) {
        const y = 2.6 + i * 1.95;
        const z = (i / 6) * lean;
        k.box('matte', c, w, 0.75, 9 + z, 0, y, z / 2);
        k.box('pane', 0x26303a, w - 0.4, 1.25, 8.4 + z, 0, y + 0.72, z / 2 - 0.2);
        for (let x = -w / 2 + 0.8; x < w / 2 - 0.6; x += 1.15) {
            if (rand(i * 31 + x * 7) > 0.42) k.box('glow', 0xffd9a0, 1, 0.95, 0.06, x + 0.3, y + 0.85, 4.05 + z, null, 0.6 + rand(x + i) * 0.7);
        }
    }
    k.box('matte', c, w + 0.4, 1.6, 9 + lean + 0.4, 0, h, lean / 2);
    for (const x of [-7.4, 0, 7.4]) k.cyl('matte', c, 1.35, 1.35, h, x, 0, 3.4, 24);
    k.box('pane', 0x26303a, w - 2, 2.6, 7);
    k.box('glow', 0xffc98a, w - 2.4, 1.9, 7.1, 0, 0.3, 0, null, 0.5);
    return k.build();
}

export function officeTower(seed, w, h, d, style, glowColor) {
    const k = new Kit(seed * 7 + 1);
    k.block('shop', 0x9aa0a8, w + 1, 4.2, d + 1);
    k.box('matte', 0x39424c, w + 1.8, 0.35, d + 1.8, 0, 4.2, 0);
    const color = style === 'glass' ? [0x9fb4c8, 0x86a4b8, 0xb0b8d0][seed % 3] : [0xb8a27e, 0xa89a88, 0xc2ad8c][seed % 3];
    k.block(style, color, w, h - 4.6, d, 0, 4.6, 0);
    if (style === 'glass') {
        for (let x = 0; x <= 6; x++) for (const s of [-1, 1]) k.box('metal', 0xb8c4d0, 0.14, h - 4.4, 0.4, (x / 6 - 0.5) * w, 4.6, s * d / 2);
    } else {
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('matte', color, 1, h - 3.6, 1, x * w / 2, 4.6, z * d / 2);
    }
    k.box('matte', 0x39424c, w + 0.3, 0.7, d + 0.3, 0, h, 0);
    k.box('glow', glowColor, w + 0.4, 0.14, d + 0.4, 0, h - 0.1, 0, null, 2.6);
    k.box('metal', 0x6a727a, w * 0.5, 1.8, d * 0.5, 0, h + 0.7, 0);
    return k.build();
}

// Every startup begins here.
export function garage() {
    const k = new Kit(71);
    const clay = 0x7a5a48;
    // The house, with the garage open: a lit room 2.6 m deep, from x = -3.6 to 1.6.
    k.box('matte', clay, 9, 3.6, 4.4, 0, 0, -1.3);
    k.box('matte', clay, 0.9, 3.6, 2.6, -4.05, 0, 2.2);
    k.box('matte', clay, 2.9, 3.6, 2.6, 3.05, 0, 2.2);
    k.box('matte', clay, 5.2, 0.7, 2.6, -1, 2.9, 2.2);
    k.prism('matte', clay, [[-4.5, 0], [4.5, 0], [0, 2.4]], 7, 0, 3.6, -3.5);
    for (const s of [-1, 1]) k.box('matte', 0x2c2624, 5.6, 0.16, 7.8, s * 2.35, 4.75, 0, [0, 0, -s * 0.49]);
    for (const [w, h, x, y] of [[5.5, 0.18, -1, 2.86], [0.16, 2.9, -3.62, 0], [0.16, 2.9, 1.62, 0]]) k.box('matte', 0xd8d2c8, w, h, 0.14, x, y, 3.5);
    k.box('patio', 0xd8d2c8, 5, 0.1, 1.2, -1, 2.74, 2.6); // the door, rolled up
    k.box('patio', 0x8a8278, 5.2, 0.03, 3.2, -1, 0, 2.5);
    const plaster = [[5.2, -1, 0.93, 0], [2.6, -3.58, 2.2, PI / 2], [2.6, 1.58, 2.2, -PI / 2]];
    for (const [w, x, z, ry] of plaster) k.at(x, 0, z, ry, () => k.box('glow', 0xd8a878, w, 2.9, 0.02, 0, 0, 0, null, 0.26));
    k.box('glow', 0xfff0d0, 1.9, 0.05, 0.14, -1, 2.68, 1.7, null, 3);

    // The plan so far.
    k.mesh(new THREE.PlaneGeometry(1.75, 1.05).translate(0.5, 1.95, 0.98), picture(700, 420, (g) => {
        g.fillStyle = '#f6f6f2';
        g.fillRect(0, 0, 700, 420);
        g.strokeStyle = '#9a9a96';
        g.lineWidth = 12;
        g.strokeRect(0, 0, 700, 420);
        g.lineWidth = 7;
        g.strokeStyle = '#2a4a8a';
        g.strokeRect(50, 60, 130, 74);
        g.strokeRect(250, 60, 130, 74);
        g.strokeRect(150, 210, 130, 74);
        g.beginPath();
        g.moveTo(180, 97);
        g.lineTo(250, 97);
        g.moveTo(115, 134);
        g.lineTo(190, 210);
        g.moveTo(315, 134);
        g.lineTo(240, 210);
        g.stroke();
        g.strokeStyle = '#c03a2a';
        g.beginPath();
        g.moveTo(440, 330);
        g.bezierCurveTo(560, 325, 600, 260, 640, 70);
        g.stroke();
        g.strokeStyle = '#2a2a2a';
        g.beginPath();
        g.moveTo(430, 60);
        g.lineTo(430, 345);
        g.lineTo(660, 345);
        g.stroke();
        g.lineWidth = 5;
        for (const y of [330, 360]) {
            g.beginPath();
            g.moveTo(60, y);
            g.lineTo(300 - (y - 330), y + 4);
            g.stroke();
        }
    }, 0.85));
    // Shelf of boxes and a bike leaning on the wall.
    k.box('patio', 0x6a4428, 0.4, 0.05, 1.7, -3.35, 1.75, 2.1);
    for (let i = 0; i < 4; i++) k.box('patio', [0xa87a4a, 0x3a5a7a, 0xb88a58, 0x8a3a2a][i], 0.32, 0.26 + rand(i) * 0.12, 0.34, -3.35, 1.8, 1.5 + i * 0.41);
    for (const z of [1.55, 2.6]) k.add('metal', 0x202024, new THREE.TorusGeometry(0.33, 0.025, 6, 24).rotateY(PI / 2).translate(1.4, 0.35, z));
    for (const [a, b] of [[[0.35, 1.55], [0.75, 1.9]], [[0.75, 1.9], [0.78, 2.45]], [[0.35, 2.6], [0.95, 2.42]], [[0.35, 2.05], [0.78, 2.45]], [[0.35, 2.05], [0.85, 1.85]], [[0.35, 1.55], [0.35, 2.05]]]) k.rod('patio', 0x2a7a6a, [1.4, ...a], [1.4, ...b], 0.022);

    // The founder: laptop in front of him, two big monitors beside it.
    k.at(-0.35, 0.03, 2.35, -0.95, () => {
        k.origin.multiply(new THREE.Matrix4().makeScale(1.32, 1.32, 1.32));
        const { espresso, sitter } = guests(k);
        k.at(0, 0, 0, 0, () => sitter(5, () => {}, 1, { skin: 0xf2c6a4, hair: 0x552c12, top: 0x3a5f8a, legs: 0x22283a, turn: 0.28 }));
        // Office chair
        k.box('patio', 0x202024, 0.46, 0.07, 0.46, 0, 0.42, -0.02);
        k.box('patio', 0x202024, 0.42, 0.5, 0.06, 0, 0.55, -0.26, [-0.12, 0, 0]);
        k.cyl('metal', 0x303036, 0.03, 0.03, 0.36, 0, 0.06, 0, 8);
        for (let i = 0; i < 5; i++) k.rod('metal', 0x303036, [0, 0.09, 0], [Math.cos(i * 1.257) * 0.27, 0.04, Math.sin(i * 1.257) * 0.27], 0.02);
        // Corner desk
        const wood = 0x8a5a34;
        k.box('patio', wood, 1.5, 0.04, 0.66, -0.25, 0.71, 0.68);
        k.box('patio', wood, 0.62, 0.04, 1.3, -0.95, 0.708, 0.1);
        for (const [x, z] of [[0.45, 0.95], [0.45, 0.42], [-1.2, 0.95], [-1.2, -0.5], [-0.7, -0.5]]) k.box('metal', 0x2a2a2e, 0.04, 0.71, 0.04, x, 0, z);
        const editor = (seed) => picture(512, 300, (g) => {
            g.fillStyle = '#101826';
            g.fillRect(0, 0, 512, 300);
            g.fillStyle = '#1c2a40';
            g.fillRect(0, 0, 90, 300);
            for (let i = 0; i < 17; i++) {
                let x = 108 + Math.floor(rand(seed + i) * 3) * 22;
                for (let j = 0; j < 4; j++) {
                    const w = 22 + rand(seed + i * 7 + j) * 70;
                    g.fillStyle = ['#7ad0ff', '#ffb86a', '#a8e6a0', '#e8eef8'][Math.floor(rand(seed + i * 3 + j) * 4)];
                    g.fillRect(x, 14 + i * 17, w, 8);
                    x += w + 10;
                    if (x > 440) break;
                }
            }
        }, 1.25);
        const chart = picture(512, 300, (g) => {
            g.fillStyle = '#f2f6fb';
            g.fillRect(0, 0, 512, 300);
            g.fillStyle = '#2a5a9a';
            g.fillRect(0, 0, 512, 34);
            for (let i = 0; i < 8; i++) {
                g.fillStyle = i % 2 ? '#7ab0e0' : '#4a86c8';
                const h = 24 + i * 15 + rand(i) * 30;
                g.fillRect(40 + i * 36, 270 - h, 24, h);
            }
            g.fillStyle = '#c0ccd8';
            for (let i = 0; i < 7; i++) g.fillRect(360, 66 + i * 30, 120 - rand(i) * 50, 10);
        }, 1);
        const monitor = (x, z, ry, screen) => k.at(x, 0.75, z, ry, () => {
            k.box('patio', 0x18181c, 0.24, 0.015, 0.18);
            k.box('patio', 0x18181c, 0.04, 0.2, 0.03, 0, 0, -0.03);
            k.box('patio', 0x18181c, 0.7, 0.42, 0.03, 0, 0.14, 0);
            k.mesh(new THREE.PlaneGeometry(0.67, 0.385).translate(0, 0.35, 0.018), screen);
        });
        monitor(-0.72, 0.72, Math.atan2(0.72, -0.62), editor(3));
        monitor(-1.02, 0.08, Math.atan2(1, -0.12), chart);
        // Laptop, open toward him.
        k.box('metal', 0xb8bcc2, 0.36, 0.016, 0.25, 0, 0.752, 0.56);
        k.at(0, 0.765, 0.69, PI, () => {
            k.box('metal', 0xb8bcc2, 0.36, 0.24, 0.012, 0, 0, -0.008, [-0.25, 0, 0]);
            k.mesh(new THREE.PlaneGeometry(0.33, 0.21).rotateX(-0.25).translate(0, 0.12, 0.006), editor(9));
        });
        espresso(0.33, 0.752, 0.55);
    });
    archWindow(k, 0.9, 1.4, 3, 1, 3.5, 1);
    return k.build();
}

export function cafe(seed) {
    const k = new Kit(seed + 80);
    k.block('shop', 0xc8b8a8, 6.6, 4.2, 5.4);
    k.block('brick', 0xa8745a, 6.6, 3.1, 5.4, 0, 4.4, 0);
    k.box('matte', 0xe6dccb, 7, 0.3, 5.8, 0, 7.5, 0);
    k.box('matte', 0xe6dccb, 6.9, 0.25, 5.7, 0, 4.2, 0);
    return k.build();
}

// ---------------------------------------------------------------- Denver and Charleston

// Wells Fargo Center, "the cash register".
export function cashRegister() {
    const k = new Kit(90);
    const [w, h, d] = [13, 52, 11];
    k.block('shop', 0x8a7468, w + 2, 4.2, d + 2);
    k.block('glass', 0xa88878, w, h - 4.2, d, 0, 4.2, 0);
    for (const s of [0, 1]) {
        const steps = 14;
        for (let i = 0; i < steps; i++) {
            const a = (i / steps) * PI / 2;
            const a1 = ((i + 1) / steps) * PI / 2;
            const [z0, y0] = [Math.cos(a) * d - d / 2, h + Math.sin(a) * 8];
            const [z1, y1] = [Math.cos(a1) * d - d / 2, h + Math.sin(a1) * 8];
            if (!s) k.box('pane', 0xc8a898, w, Math.hypot(z1 - z0, y1 - y0), 0.2, 0, (y0 + y1) / 2 - Math.hypot(z1 - z0, y1 - y0) / 2, (z0 + z1) / 2, [Math.atan2(z1 - z0, y1 - y0), 0, 0]);
            for (const x of [-w / 2, w / 2]) k.rod('glow', 0xfff0d8, [x, y0, z0], [x, y1, z1], 0.09, 2.4);
        }
    }
    const side = [[-d / 2, 0]];
    for (let i = 0; i <= 14; i++) side.push([Math.cos((i / 14) * PI / 2) * d - d / 2, Math.sin((i / 14) * PI / 2) * 8]);
    for (const x of [-w / 2 + 0.05, w / 2 - 0.25]) k.prism('matte', 0x8a6a5c, side.map(([z, y]) => [-z, y]), 0.2, x, h, 0, PI / 2);
    k.box('matte', 0x8a6a5c, w, 8, 0.3, 0, h, -d / 2);
    return k.build();
}

export function brewery() {
    const k = new Kit(91);
    const brick = 0x9a5440;
    k.block('brick', brick, 18, 7, 10, 0, 0, 0);
    k.box('matte', 0xc8b8a0, 18.4, 0.4, 10.4, 0, 7, 0);
    for (let i = -2; i <= 2; i++) archWindow(k, 2.3, 4.6, i * 3.5, 0.7, 5.02, 1.3);
    // Copper kettles glow behind the glass front.
    k.block('shop', 0x6a5a4a, 8, 5.6, 7, 13, 0, 0.6);
    for (const x of [11.2, 14.6]) {
        k.lathe('metal', 0xd88848, [[1.3, 0.4], [1.45, 1.6], [1.2, 2.5], [0.4, 3.2], [0.28, 5.8]], x, 0, 5.6, 24);
        k.box('glow', 0xffb060, 1.6, 0.08, 0.3, x, 0.1, 7.2, null, 3);
    }
    for (let i = 0; i < 4; i++) {
        const x = -12 - (i % 2) * 3.2;
        const z = i < 2 ? 2 : -1.8;
        k.cyl('metal', 0xd0d8e0, 1.35, 1.35, 8.4, x, 1, z, 24);
        k.lathe('metal', 0xd0d8e0, [[1.35, 0], [1.1, 0.6], [0.4, 1], [0, 1.05]], x, 9.4, z, 24);
        k.lathe('metal', 0xd0d8e0, [[0.2, -1], [1.35, 0]], x, 1, z, 24);
        k.box('metal', 0x8a929a, 0.06, 9, 0.4, x + 1.4, 0.6, z);
    }
    k.cyl('matte', brick, 1.1, 0.85, 17, 6, 0, -3.4, 18);
    k.cyl('matte', 0xc8b8a0, 1.05, 1.05, 0.5, 6, 16.6, -3.4, 18);
    k.mesh(new THREE.PlaneGeometry(15.4, 2).translate(0, 8.75, 4.9), picture(2048, 266, (g) => {
        g.fillStyle = '#140b07';
        g.fillRect(0, 0, 2048, 266);
        g.strokeStyle = '#ffb45a';
        g.lineWidth = 8;
        g.strokeRect(14, 14, 2020, 238);
        g.fillStyle = '#ffc878';
        g.font = '700 172px Rockwell, "Roboto Slab", Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('TEN BARREL BREWING', 1024, 142, 1940);
    }, 1.5));
    // Ten barrels, stacked four, three, two, one.
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) {
        const [x, y] = [-7.4 + (i + row / 2) * 1.12, 0.52 + row * 0.93];
        k.add('patio', 0x9a5c28, new THREE.LatheGeometry([[0, -0.7], [0.42, -0.7], [0.52, -0.3], [0.54, 0], [0.52, 0.3], [0.42, 0.7], [0, 0.7]].map(([r, h]) => new THREE.Vector2(r, h)), 18).rotateX(PI / 2).translate(x, y, 6.6));
        for (const z of [-0.48, 0.48]) k.add('metal', 0x5a5650, new THREE.CylinderGeometry(0.515, 0.515, 0.08, 18, 1, true).rotateX(PI / 2).translate(x, y, 6.6 + z));
        k.add('patio', 0x3a2010, new THREE.RingGeometry(0.3, 0.33, 18).translate(x, y, 7.31));
    }
    for (const x of [-7, -3.5, 0, 3.5, 7]) k.box('metal', 0x3a3632, 0.1, 2.4, 0.1, x, 7.2, 4.8);
    return k.build();
}

// A Charleston steeple church in the manner of St. Michael's and St. Philip's.
export function steepleChurch() {
    const k = new Kit(95);
    const white = 0xf4eee2;
    k.box('matte', white, 11, 7.6, 19, 0, 0.8, -8);
    k.box('matte', 0xb8b0a4, 11.6, 0.8, 19.6, 0, 0, -8);
    k.prism('matte', white, [[-5.7, 0], [5.7, 0], [0, 3.1]], 19, 0, 8.4, -17.5);
    for (const s of [-1, 1]) k.box('matte', 0x4a4a50, 6.7, 0.2, 19.6, s * 2.95, 9.85, -8, [0, 0, -s * 0.5]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) archWindow(k, 1.3, 4.6, s * 5.5, 2, -1.6 - i * 3.5, 1.5, white, s * PI / 2);
    portico(k, white, 10, 7.2, 4, 0.52, 0, 0.8, 1.5, 3);
    archWindow(k, 1.7, 4, 0, 0.8, 1.55, 1.6, white);
    let y = 8;
    k.box('matte', white, 4.6, 7, 4.6, 0, y, -0.6);
    y += 7;
    k.box('matte', white, 5.2, 0.4, 5.2, 0, y, -0.6);
    for (let f = 0; f < 4; f++) k.at(0, 0, -0.6, f * PI / 2, () => {
        k.add('glow', 0xfff4dc, new THREE.CircleGeometry(1, 32).translate(0, y - 1.7, 2.33), 1.5);
        k.box('matte', 0x14120f, 0.08, 0.8, 0.03, 0, y - 1.7, 2.36);
        k.box('matte', 0x14120f, 0.55, 0.08, 0.03, 0.27, y - 1.74, 2.36);
    });
    y += 0.4;
    // Two open octagonal stages, then the spire.
    for (const [r, h] of [[1.95, 4.6], [1.5, 3.6]]) {
        k.cyl('glow', 0xffc27a, r * 0.6, r * 0.6, h, 0, y, -0.6, 8, 0.9);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * PI * 2 + PI / 8;
            k.cyl('matte', white, 0.26, 0.22, h, Math.sin(a) * r, y, Math.cos(a) * r - 0.6, 8);
        }
        k.cyl('matte', white, r + 0.35, r + 0.35, 0.4, 0, y + h, -0.6, 8);
        k.cyl('matte', white, r + 0.2, r + 0.2, 0.35, 0, y, -0.6, 8);
        y += h + 0.4;
    }
    k.cyl('matte', white, 1.45, 0.06, 10, 0, y, -0.6, 8);
    k.ball('metal', 0xe8b850, 0.24, 0, y + 10.1, -0.6);
    k.rod('metal', 0xe8b850, [0, y + 10, -0.6], [0, y + 11.6, -0.6], 0.05);
    for (const x of [-4, 4]) k.box('glow', 0xffd9a0, 0.7, 0.08, 0.3, x, 0.05, 6.4, null, 4);
    return k.build();
}

// Pastel Georgian row houses on East Bay Street. The row runs along x.
export function rainbowRow(count = 6, seed = 1) {
    const k = new Kit(100 + seed);
    // Windows on the end walls, since those are what you see coming.
    for (const s of [-1, 1]) k.at(s * (count * 2.7 - 0.03), 0, 0, s * PI / 2, () => {
        for (let f = 0; f < 3; f++) for (const x of [-2.1, 0.4, 2.6]) {
            const y = 1.1 + f * 2.85;
            k.box('matte', 0xf4eee2, 1.14, 1.9, 0.1, x, y - 0.1, 0.02);
            if (rand(seed * 7 + f * 3 + x) > 0.4) k.box('glow', 0xffbe72, 0.94, 1.7, 0.1, x, y, 0.05, null, 1);
            else k.box('pane', 0x1a2028, 0.94, 1.7, 0.1, x, y, 0.05);
            k.box('matte', 0xf4eee2, 0.05, 1.7, 0.1, x, y, 0.08);
            k.box('matte', 0xf4eee2, 0.94, 0.05, 0.1, x, y + 0.85, 0.08);
            for (const e of [-1, 1]) k.box('matte', 0x20382c, 0.42, 1.7, 0.07, x + e * 0.82, y, 0.04);
        }
    });
    const pastels = [0xf0a8a0, 0xf4d58a, 0x9ed0c4, 0xa8c4e6, 0xf2b8c6, 0xc8dca0, 0xf6c08a, 0xb8b0dc];
    const w = 5.4;
    for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * w;
        const color = pastels[(i + seed * 3) % pastels.length];
        const h = 9 + rand(seed * 9 + i) * 2.2;
        k.box('matte', color, w - 0.06, h, 8, x, 0, 0);
        k.box('matte', 0xf4eee2, w + 0.1, 0.35, 8.4, x, h - 0.2, 0);
        if (rand(seed + i * 3) > 0.5) k.prism('matte', color, [[-w / 2, 0], [-w / 2, 0.8], [-w / 4, 0.9], [-w / 5, 1.9], [w / 5, 1.9], [w / 4, 0.9], [w / 2, 0.8], [w / 2, 0]], 0.3, x, h, 3.7);
        else for (const s of [-1, 1]) k.box('matte', 0x5a4a44, w, 0.16, 5, x, h + 1, s * 2, [s * 0.52, 0, 0]);
        const shutter = [0x20382c, 0x1c2436, 0x3a2420][i % 3];
        for (let f = 0; f < 3; f++) for (const dx of [-1.25, 1.25]) {
            const y = 0.9 + f * 2.95;
            if (f === 0 && dx > 0) continue;
            const wh = f === 2 ? 1.3 : 1.8;
            k.box('matte', 0xf4eee2, 1.14, wh + 0.2, 0.1, x + dx, y - 0.1, 4.02);
            if (rand(seed * 5 + i * 11 + f * 3 + dx) > 0.35) k.box('glow', 0xffbe72, 0.94, wh, 0.1, x + dx, y, 4.05, null, 1.1);
            else k.box('pane', 0x1a2028, 0.94, wh, 0.1, x + dx, y, 4.05);
            k.box('matte', 0xf4eee2, 0.05, wh, 0.1, x + dx, y, 4.08);
            k.box('matte', 0xf4eee2, 0.94, 0.05, 0.1, x + dx, y + wh / 2, 4.08);
            for (const s of [-1, 1]) k.box('matte', shutter, 0.42, wh, 0.07, x + dx + s * 0.82, y, 4.04);
        }
        k.box('matte', 0xf4eee2, 1.4, 2.8, 0.14, x + 1.25, 0, 4.02);
        k.box('matte', shutter, 1.04, 2.3, 0.14, x + 1.25, 0, 4.06);
        k.box('glow', 0xffd9a0, 1.04, 0.32, 0.14, x + 1.25, 2.35, 4.06, null, 1.6);
        k.box('metal', 0x2a2420, 0.16, 0.3, 0.16, x + 0.35, 2.1, 4.25);
        k.ball('glow', 0xffb050, 0.09, x + 0.35, 2.25, 4.25, 6, 8);
        if (i % 2) { // iron balcony
            k.box('metal', 0x1c1a18, 3.8, 0.08, 0.8, x, 3.55, 4.4);
            for (let b = 0; b <= 14; b++) k.box('metal', 0x1c1a18, 0.03, 0.8, 0.03, x - 1.9 + b * 0.27, 3.6, 4.78);
            k.box('metal', 0x1c1a18, 3.8, 0.05, 0.05, x, 4.4, 4.78);
        }
    }
    return k.build();
}

// ---------------------------------------------------------------- New York

export function empireState() {
    const k = new Kit(120);
    const lime = 0xc2b49c;
    const steps = [[17, 14, 13], [14, 12, 9], [11.5, 10, 10], [9.4, 8.2, 58], [7.4, 6.6, 9], [5.4, 4.8, 5]];
    k.block('shop', 0xb0a490, 17.6, 4.2, 14.6);
    let y = 4.2;
    steps.forEach(([w, d, h], i) => {
        k.block('deco', lime, w, h, d, 0, y, 0);
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('matte', lime, 0.9, h + 0.8, 0.9, x * (w / 2 - 0.2), y, z * (d / 2 - 0.2));
        k.box('matte', 0xd8cdb8, w + 0.3, 0.4, d + 0.3, 0, y + h, 0);
        if (i >= 3) { // the lit crown
            k.box('glow', 0xfff2dc, w + 0.5, 0.16, d + 0.5, 0, y + h + 0.42, 0, null, 3.2);
            for (let f = 0; f < 4; f++) k.at(0, y + h, 0, f * PI / 2, () => k.box('glow', 0xffe2b0, (f % 2 ? d : w) * 0.6, 2.2, 0.05, 0, -2.6, (f % 2 ? w : d) / 2 + 0.04, null, 0.55));
        }
        y += h + 0.4;
    });
    k.cyl('metal', 0xc8d0d8, 1.7, 1.4, 8, 0, y, 0, 16);
    for (let i = 0; i < 4; i++) k.at(0, y, 0, i * PI / 2, () => k.prism('metal', 0xd8e0e8, [[0, 0], [1.4, 0], [0.4, 7], [0, 7.6]], 0.3, 1.3, 0, -0.15));
    k.cyl('glow', 0xfff2dc, 1.5, 1.2, 1.2, 0, y + 7.6, 0, 16, 2.6);
    k.lathe('metal', 0xd8e0e8, [[1.4, 8.8], [1, 9.8], [0.35, 10.6], [0.25, 14], [0.12, 20], [0.05, 24]], 0, y, 0, 12);
    k.ball('glow', 0xff2a1a, 0.26, 0, y + 24.2, 0, 6, 8);
    return k.build();
}

export function chrysler() {
    const k = new Kit(121);
    const brick = 0xd0cabc;
    const steel = 0xe4ecf4;
    k.block('shop', 0x6a645c, 17, 4.2, 15);
    k.block('deco', brick, 16, 18, 14, 0, 4.2, 0);
    k.box('matte', 0x5a564e, 16.4, 0.5, 14.4, 0, 22.2, 0);
    k.block('deco', brick, 12.4, 12, 11.4, 0, 22.6, 0);
    k.box('matte', 0x5a564e, 12.8, 0.5, 11.8, 0, 34.6, 0);
    const w = 9.4;
    k.block('deco', brick, w, 46, w, 0, 35, 0);
    let y = 81;
    // Steel eagles at the corners.
    for (let i = 0; i < 4; i++) k.at(0, y, 0, i * PI / 2 + PI / 4, () => {
        k.add('metal', steel, new THREE.ConeGeometry(0.55, 3, 6).rotateX(PI / 2).translate(0, -0.4, w * 0.707 + 1));
        k.box('metal', steel, 2.4, 0.2, 1.1, 0, -0.6, w * 0.707 + 0.2);
    });
    // Seven sunburst arches on each side, narrowing as they climb.
    const arch = (r, tall) => {
        const s = new THREE.Shape();
        s.moveTo(-r, 0);
        s.lineTo(r, 0);
        for (let i = 0; i <= 18; i++) {
            const a = (i / 18) * PI;
            s.lineTo(Math.cos(a) * r, Math.pow(Math.sin(a), 0.8) * tall);
        }
        return s;
    };
    for (let i = 0; i < 7; i++) {
        const r = (w / 2) * (1 - i * 0.118);
        const tall = r * 1.75;
        const base = y + i * 2.35;
        for (let f = 0; f < 2; f++) k.at(0, base, 0, f * PI / 2, () => {
            k.add('metal', i % 2 ? 0xc8d2dc : steel, new THREE.ExtrudeGeometry(arch(r, tall), { depth: r * 2 - 0.05, bevelEnabled: false }).translate(0, 0, -r + 0.025));
        });
        const inner = (w / 2) * (1 - (i + 1) * 0.118);
        for (let f = 0; f < 4; f++) k.at(0, base, 0, f * PI / 2, () => {
            const n = 7 - Math.floor(i / 2);
            for (let j = 0; j < n; j++) { // triangular windows
                const a = PI * (0.14 + 0.72 * (j / (n - 1)));
                const cx = Math.cos(a) * (r + inner) * 0.5;
                const cy = Math.pow(Math.sin(a), 0.8) * tall * 0.86;
                const s = 0.34 * (1 - i * 0.08);
                const tri = new THREE.Shape([new THREE.Vector2(-s, -s), new THREE.Vector2(s, -s), new THREE.Vector2(0, s * 1.5)]);
                k.add('glow', 0xfff0cc, new THREE.ShapeGeometry(tri).rotateZ(a - PI / 2).translate(cx, cy, r + 0.02), 3.4);
            }
        });
        if (i === 6) y = base + tall;
    }
    k.lathe('metal', steel, [[1.4, -2.4], [0.7, 0.5], [0.34, 6], [0.12, 14], [0.02, 22]], 0, y, 0, 8);
    return k.build();
}

// One World Trade Center: a square that twists into a square, eight tall triangles.
export function oneWorldTrade() {
    const k = new Kit(122);
    const [b, H] = [7.6, 112];
    k.block('glass', 0xc4d4e4, b * 2, 13, b * 2);
    const lower = [[-b, b], [b, b], [b, -b], [-b, -b]];
    const upper = [[0, b], [b, 0], [0, -b], [-b, 0]];
    const face = (p) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.map(([x, y, z]) => [(Math.abs(x) + Math.abs(z)) * 0 + (x - z) / 12, y / 25.6]).flat(), 2));
        geo.computeVertexNormals();
        k.add('glassy', 0xc4d8ec, geo);
    };
    for (let i = 0; i < 4; i++) {
        const [a, c] = [lower[i], lower[(i + 1) % 4]];
        const [u, u1] = [upper[i], upper[(i + 1) % 4]];
        const lo = ([x, z]) => [x, 13, z];
        const hi = ([x, z]) => [x, H, z];
        face([lo(a), lo(c), hi(u)]);
        face([lo(c), hi(u1), hi(u)]);
        k.rod('metal', 0xf0f6fc, lo(a), hi(u), 0.14);
        k.rod('metal', 0xf0f6fc, lo(c), hi(u), 0.14);
        k.rod('glow', 0xe8f4ff, hi(u), hi(u1), 0.16, 2.4);
    }
    k.cyl('matte', 0x4a525a, 4.4, 4.4, 2.6, 0, H, 0, 24);
    k.cyl('metal', 0xd8e0e8, 3.6, 3.6, 0.4, 0, H + 3, 0, 24);
    k.lathe('metal', 0xe4ecf4, [[0.9, 2.6], [0.6, 10], [0.4, 22], [0.12, 32]], 0, H, 0, 10);
    for (const yy of [10, 18, 26]) k.cyl('glow', 0xf4faff, 0.8, 0.8, 0.3, 0, H + yy, 0, 10, 3);
    k.ball('glow', 0xff2a1a, 0.4, 0, H + 32.4, 0, 6, 8);
    return k.build();
}

export function flatiron() {
    const k = new Kit(123);
    const c = 0xc4b094;
    const tip = 1.1;
    const L = 26;
    const W = 9;
    const wallRing = (style, y0, y1, out = 0) => {
        const pts = [[-tip - out, out], [tip + out, out], [W + out, -L], [-W - out, -L]];
        pts.forEach(([x, z], i) => {
            const [x1, z1] = pts[(i + 1) % 4];
            k.wall(style, c, x, z, x1, z1, y0, y1);
        });
    };
    const slab = (y, h, out) => k.add('matte', 0xd8c8ac, new THREE.ExtrudeGeometry(new THREE.Shape([[-tip - out, -out], [tip + out, -out], [W + out, L + out], [-W - out, L + out]].map((p) => new THREE.Vector2(...p))), { depth: h, bevelEnabled: false }).rotateX(-PI / 2).scale(1, 1, 1).translate(0, y, 0));
    wallRing('shop', 0, 4.2);
    slab(4.2, 0.5, 0.3);
    wallRing('deco', 4.7, 34);
    slab(12, 0.4, 0.25);
    slab(30, 0.4, 0.25);
    slab(34, 0.7, 1);
    slab(34.7, 1.4, 0.3);
    return k.build();
}

// Builders for people and their drinks, added to the kit wherever it currently points.
export function guests(k) {
    const spritz = (x, y, z) => { // stemmed glass, orange aperitivo, ice, a slice and a straw
        k.cyl('pane', 0xdfe8ee, 0.036, 0.036, 0.006, x, y, z, 10);
        k.cyl('pane', 0xdfe8ee, 0.006, 0.006, 0.08, x, y, z, 5);
        k.lathe('glow', 0xff5a10, [[0.004, 0.075], [0.04, 0.1], [0.052, 0.14], [0.05, 0.19], [0, 0.192]], x, y, z, 12);
        k.box('glow', 0xffc890, 0.025, 0.02, 0.025, x + 0.012, y + 0.185, z, [0.4, 0.6, 0]);
        k.add('glow', 0xffa020, new THREE.CylinderGeometry(0.03, 0.03, 0.007, 12).rotateX(PI / 2).translate(x + 0.045, y + 0.2, z));
        k.rod('patio', 0x201a16, [x - 0.01, y + 0.12, z], [x - 0.045, y + 0.27, z + 0.02], 0.004, 1, 4);
    };
    const espresso = (x, y, z) => {
        k.cyl('patio', 0xfffaf0, 0.045, 0.062, 0.01, x, y, z, 14);
        k.cyl('patio', 0xfffaf0, 0.022, 0.035, 0.05, x, y + 0.01, z, 12);
        k.cyl('patio', 0x4a2410, 0.03, 0.03, 0.003, x, y + 0.057, z, 12);
        k.add('patio', 0xfffaf0, new THREE.TorusGeometry(0.016, 0.004, 5, 10).translate(x + 0.042, y + 0.036, z));
    };
    const limb = (color, from, to, r0, r1) => {
        const A = new THREE.Vector3(...from);
        const dir = new THREE.Vector3(...to).sub(A);
        const geo = new THREE.CylinderGeometry(r1, r0, dir.length(), 10).translate(0, dir.length() / 2, 0);
        geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
        k.add('patio', color, geo.translate(...from));
        k.ball('patio', color, r1, ...to, 1, 9);
    };
    const SKIN = [0xf0c4a0, 0xc88a60, 0x8a5434, 0xe0a880, 0x5e3a26];
    const HAIR = [0x1c1410, 0x4a2c18, 0xc89850, 0x8a3c1c, 0x9a948c];
    const TOPS = [0xf2ece0, 0x2a4668, 0xb03428, 0x4a6a50, 0x1c1c22, 0xd8a03a, 0x7a4a68, 0xc8b8a0];
    const LEGS = [0x22304a, 0x1c1c20, 0x6a5a48, 0xd8ceb8];
    const pick = (list, n) => list[Math.floor(rand(n) * list.length)];
    const headOn = (n, x, y, z, turn, look) => k.at(x, y, z, turn, () => {
        const skin = look?.skin ?? pick(SKIN, n + 1);
        const hair = look?.hair ?? pick(HAIR, n * 3 + 2);
        k.add('patio', skin, new THREE.SphereGeometry(0.1, 16, 12).scale(0.86, 1.18, 0.98));
        k.ball('patio', skin, 0.018, 0, -0.01, 0.1, 1, 6);
        k.add('patio', hair, new THREE.SphereGeometry(0.113, 16, 10, 0, PI * 2, 0, PI * 0.55).scale(0.9, 1.15, 1.02).rotateX(-0.42).translate(0, 0.012, -0.01));
        const cut = look ? 0 : rand(n * 7);
        if (look) { // short sides, a bit of volume on top
            k.add('patio', hair, new THREE.SphereGeometry(0.08, 16, 10).scale(1, 0.55, 1.12).rotateX(0.18).translate(0.008, 0.088, 0.022));
            k.add('patio', hair, new THREE.SphereGeometry(0.1, 14, 10).scale(0.9, 1, 0.72).translate(0, 0.005, -0.035)); // back of the head
            for (const s of [-1, 1]) {
                k.add('patio', skin, new THREE.SphereGeometry(0.02, 8, 6).scale(0.5, 1.2, 0.8).translate(s * 0.088, -0.005, 0.005));
                k.box('patio', hair, 0.034, 0.008, 0.01, s * 0.034, 0.032, 0.093);
            }
        }
        if (cut > 0.55) { // long hair, or a bun
            k.add('patio', hair, new THREE.SphereGeometry(0.11, 12, 10).scale(0.92, 1.5, 0.6).translate(0, -0.08, -0.07));
        } else if (cut > 0.35) k.ball('patio', hair, 0.055, 0, 0.1, -0.1, 1, 10);
        for (const s of [-1, 1]) k.box('patio', 0x1a120e, 0.022, 0.011, 0.01, s * 0.034, 0.012, 0.092);
        if (!look && rand(n * 11) > 0.8) for (const s of [-1, 1]) k.add('patio', 0x0c0c0e, new THREE.TorusGeometry(0.026, 0.005, 5, 12).translate(s * 0.035, 0.016, 0.1));
    });
    // Seated, facing +z toward the table. pose: 0 lifting a glass, 1 elbows in, 2 leaning back.
    const sitter = (n, drink, fixed, look) => {
        const top = look?.top ?? pick(TOPS, n);
        const legs = look?.legs ?? pick(LEGS, n * 5);
        const skin = look?.skin ?? pick(SKIN, n + 1);
        const pose = fixed ?? Math.floor(rand(n * 13) * 3);
        const lean = pose === 2 ? -0.05 : 0.09;
        const y = 0.52;
        const chest = 0.98;
        k.add('patio', top, new THREE.CapsuleGeometry(0.135, 0.34, 5, 14).scale(1.22, 1, 0.8).rotateX(lean * 2).translate(0, y + 0.25, lean * 0.5));
        limb(skin, [0, chest, lean], [0, chest + 0.12, lean * 1.2], 0.045, 0.042);
        headOn(n, 0, chest + 0.24, lean * 1.3 + 0.02, look ? look.turn : (rand(n * 17) - 0.5) * 0.9, look);
        const crossed = rand(n * 19) > 0.5;
        for (const s of [-1, 1]) {
            const over = crossed && s > 0;
            const knee = over ? [-0.04, 0.63, 0.42] : [s * 0.1, 0.5, 0.42];
            const foot = over ? [-0.12, 0.26, 0.58] : [s * 0.1, 0.07, 0.36];
            limb(legs, [s * 0.09, y, 0.02], knee, 0.085, 0.066);
            limb(legs, knee, foot, 0.062, 0.042);
            k.add('patio', 0x1a1412, new THREE.SphereGeometry(0.05, 10, 7).scale(0.85, 0.75, 1.9).translate(foot[0], foot[1] - 0.03, foot[2] + 0.05));
            const shoulder = [s * 0.17, chest - 0.06, lean];
            const raised = pose === 0 && s > 0;
            const elbow = raised ? [s * 0.25, 0.8, 0.22] : pose === 2 ? [s * 0.25, 0.74, 0.03] : [s * 0.23, 0.78, 0.26];
            const hand = raised ? [s * 0.11, 1.03, 0.36] : pose === 2 ? [s * 0.1, 0.66, 0.26] : [s * 0.08, 0.79, 0.46];
            limb(top, shoulder, elbow, 0.056, 0.045);
            limb(rand(n * 23) > 0.5 ? skin : top, elbow, hand, 0.04, 0.03);
            k.ball('patio', skin, 0.038, ...hand, 1, 9);
            if (raised) drink(hand[0], hand[1] + 0.01, hand[2] + 0.035);
        }
        return pose === 0;
    };
    // On their feet, facing +z, sometimes with a glass in hand.
    const stander = (n, holding) => {
        const top = pick(TOPS, n);
        const legs = pick(LEGS, n * 5);
        const skin = pick(SKIN, n + 1);
        const shift = (rand(n * 3) - 0.5) * 0.06;
        for (const s of [-1, 1]) {
            limb(legs, [s * 0.085 + shift, 0.92, 0], [s * 0.11, 0.08, s * 0.05], 0.088, 0.05);
            k.add('patio', 0x1a1412, new THREE.SphereGeometry(0.05, 10, 7).scale(0.85, 0.75, 1.9).translate(s * 0.11, 0.04, s * 0.05 + 0.05));
            const up = holding && s > 0;
            const elbow = up ? [0.25, 1.12, 0.08] : [s * 0.25, 1.1, -0.02];
            const hand = up ? [0.13, 1.2, 0.28] : [s * 0.2, 0.86, 0.08];
            limb(top, [s * 0.18 + shift, 1.37, 0], elbow, 0.056, 0.045);
            limb(rand(n * 23) > 0.5 ? skin : top, elbow, hand, 0.042, 0.032);
            k.ball('patio', skin, 0.038, ...hand, 1, 9);
            if (up) spritz(hand[0], hand[1], hand[2] + 0.03);
        }
        k.add('patio', top, new THREE.CapsuleGeometry(0.14, 0.34, 5, 14).scale(1.2, 1, 0.8).translate(shift, 1.17, 0));
        limb(skin, [shift, 1.4, 0], [shift, 1.52, 0], 0.045, 0.042);
        headOn(n, shift, 1.64, 0.02, (rand(n * 17) - 0.5) * 0.8);
    };
    return { spritz, espresso, limb, headOn, sitter, stander };
}

// Bar Pisellino: the ground-floor corner of a wedge-shaped brick building in the West
// Village. The cut corner with the door faces +z.
export function barPisellino() {
    const k = new Kit(130);
    const [half, L, a] = [1.9, 25, 0.44];
    const top = 17.5;
    const shopH = 4.6;
    const dirX = Math.sin(a);
    const dirZ = -Math.cos(a);
    const stone = 0xb8ae9c;
    const green = 0x0f6a46;
    const black = 0x0c0c0e;
    const brickMap = canvasTexture(512, 512, (g) => {
        g.fillStyle = '#4a3a30';
        g.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 32; y++) for (let x = -1; x < 9; x++) {
            const v = rand(x * 13 + y * 71);
            g.fillStyle = `rgb(${104 + v * 62},${70 + v * 42},${50 + v * 30})`;
            g.fillRect((x + (y % 2) / 2) * 60 + 2, y * 16 + 2, 56, 12);
        }
    }, true);
    const brick = new THREE.MeshStandardMaterial({ map: brickMap, roughness: 0.9 });
    const wall = (x0, z0, x1, z1, y0, y1) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const geo = new THREE.PlaneGeometry(len, y1 - y0);
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 2.4, uv.getY(i) * (y1 - y0) / 2.4);
        geo.rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        k.mesh(geo, brick);
    };
    const [bx, bz] = [half + dirX * L, dirZ * L];
    wall(-half, 0, half, 0, shopH + 0.9, top);
    wall(half, 0, bx, bz, shopH, top);
    wall(-bx, bz, -half, 0, shopH, top);
    wall(bx, bz, -bx, bz, 0, top);
    // Far part of each flank is brick down to the sidewalk.
    const mid = 11;
    wall(half + dirX * mid, dirZ * mid, bx, bz, 0, shopH);
    wall(-bx, bz, -half - dirX * mid, dirZ * mid, 0, shopH);
    k.prism('matte', 0x2a2624, [[-half, 0], [half, 0], [bx, -bz], [-bx, -bz]], 0.1, 0, 0, 0);
    const roof = k.parts.get('matte').pop();
    k.parts.get('matte').push(roof.rotateX(-PI / 2).translate(0, top - 0.3, 0));

    // Tall green sash windows with stone sills; one on the cut corner, bays down each flank.
    const sash = (w, h, panes, seed) => {
        k.box('matte', green, w + 0.3, h + 0.3, 0.16, 0, -0.15, 0.02);
        const lit = rand(seed) > 0.66;
        k.box(lit ? 'glow' : 'pane', lit ? 0xffc88a : 0x5a6a7a, w, h, 0.16, 0, 0, 0.05, null, lit ? 0.42 : 1);
        for (let i = 1; i < panes; i++) k.box('matte', green, 0.14, h, 0.2, (i / panes - 0.5) * w, 0, 0.06);
        for (const f of [0.36, 0.74]) k.box('matte', green, w, 0.11, 0.2, 0, h * f, 0.06);
        k.box('matte', stone, w + 0.7, 0.24, 0.42, 0, -0.4, 0.1);
    };
    const floors = [6.6, 10.4, 14.0];
    floors.forEach((y, f) => {
        k.at(0, y, 0, 0, () => sash(1.7, 2.7, 1, f + 0.3));
        for (const s of [-1, 1]) {
            const ry = s * (PI / 2 - a);
            for (let i = 0; i < 6; i++) {
                const t = 2.5 + i * 3.9;
                k.at(s * (half + dirX * t), y, dirZ * t, ry, () => {
                    sash(2.6, 2.7, 3, f * 11 + i * 3 + s);
                    if (rand(i * 7 + f + s * 3) > 0.68) { // window air conditioner
                        k.box('metal', 0xc8c8c4, 0.75, 0.5, 0.6, 0.7, -0.1, 0.4);
                        k.box('matte', 0x3a3a3a, 0.6, 0.36, 0.02, 0.7, -0.03, 0.71);
                    }
                });
            }
            // Stepped brick piers and stone brackets between bays, notched parapet on top.
            for (let i = 0; i < 7; i++) {
                const t = 0.55 + i * 3.9;
                k.at(s * (half + dirX * t), 0, dirZ * t, ry, () => {
                    k.box('matte', 0x7a5640, 0.62, top - shopH - 0.4, 0.22, 0, shopH + 0.6, 0.06);
                    k.box('matte', stone, 0.7, 0.95, 0.34, 0, y - 0.75, 0.12);
                    if (f === 2) k.box('matte', stone, 0.8, 1.6, 0.5, 0, top - 0.7, 0.02);
                });
            }
        }
    });
    for (const s of [-1, 1]) for (let y = 5.8; y < top; y += 0.34) k.box('matte', y % 0.68 < 0.34 ? 0x8a6248 : 0x6a4836, 0.3, 0.3, 0.3, s * half, y, 0.02);
    k.box('matte', stone, half * 2 + 0.3, 0.26, 0.4, 0, 6.05, 0.1);

    // Fascia: black boards with gilt lettering down each flank, a crowned monogram on the corner.
    const face = '"Futura", "Josefin Sans", "Century Gothic", "Avenir Next", Arial, sans-serif';
    const spaced = (g, text, x, y, gap) => {
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        [...text].forEach((ch, i) => g.fillText(ch, x + (i - (text.length - 1) / 2) * gap, y));
    };
    const fascia = picture(2048, 214, (g, w, h) => {
        g.fillStyle = '#15161a';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#d8a94a';
        g.fillRect(0, 6, w, 5);
        const gold = g.createLinearGradient(0, 40, 0, 180);
        gold.addColorStop(0, '#ffe79a');
        gold.addColorStop(1, '#d99a2e');
        g.fillStyle = gold;
        g.font = `700 138px ${face}`;
        spaced(g, 'BAR PISELLINO', w / 2, 116, 112);
    }, 0.95);
    k.at(0, shopH, 0.1, 0, () => {
        k.mesh(new THREE.PlaneGeometry(half * 2, 1.15).translate(0, 0.6, 0.08), picture(1024, 306, (g) => {
            g.fillStyle = '#0a0a0c';
            g.fillRect(0, 0, 1024, 306);
            g.strokeStyle = '#d8b46a';
            g.lineWidth = 9;
            g.strokeRect(26, 26, 972, 254);
            g.beginPath();
            g.arc(512, 182, 72, 0, PI * 2);
            g.stroke();
            g.fillStyle = '#e8c67a';
            g.font = 'italic 700 112px Georgia, serif';
            g.textAlign = 'center';
            g.fillText('P', 512, 222);
            for (let i = -2; i <= 2; i++) {
                g.beginPath();
                g.arc(512 + i * 22, 62 + Math.abs(i) * 5, 6, 0, PI * 2);
                g.fill();
                g.fillRect(509 + i * 20, 68 + Math.abs(i) * 4, 5, 22);
            }
            g.fillRect(464, 90, 96, 8);
        }, 0.9));
        k.box('glow', 0xffb45a, half * 2 + 0.1, 0.05, 0.05, 0, 1.2, 0.12, null, 4);
        for (const s of [-1, 1]) k.at(s * half, 0, 0, s * (PI / 2 - a), () => {
            k.box('matte', 0x15161a, mid, 1.15, 0.1, s * mid / 2, 0.02, 0.05);
            k.mesh(new THREE.PlaneGeometry(mid, 1.15).translate(s * mid / 2, 0.6, 0.12), fascia);
            k.box('metal', 0x3a3c42, mid, 0.08, 0.3, s * mid / 2, 1.17, 0.1);
            k.box('glow', 0xffb45a, mid, 0.04, 0.05, s * mid / 2, 1.13, 0.2, null, 3);
        });
    });

    // The mahogany back bar: lit shelves of bottles, cups, bartenders in vests.
    const backBar = (seed) => picture(1024, 512, (g) => {
        const wood = g.createLinearGradient(0, 0, 0, 512);
        wood.addColorStop(0, '#5a2410');
        wood.addColorStop(0.5, '#7a3216');
        wood.addColorStop(1, '#30100a');
        g.fillStyle = wood;
        g.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 16; i++) { // candy jars along the cornice
            g.fillStyle = ['#d8a040', '#8ab060', '#c86a4a'][i % 3];
            g.fillRect(40 + i * 61, 26, 18, 26);
            g.fillStyle = '#f0e0c0';
            g.fillRect(43 + i * 61, 19, 12, 7);
        }
        g.fillStyle = '#2a0e06';
        g.fillRect(0, 54, 1024, 9);
        for (let bay = 0; bay < 5; bay++) {
            const x0 = 18 + bay * 201;
            g.fillStyle = bay % 2 ? '#3a1a0c' : '#a84c1c';
            g.fillRect(x0, 74, 184, 236);
            for (let shelf = 0; shelf < 4; shelf++) {
                const y = 126 + shelf * 58;
                const glow = g.createLinearGradient(0, y - 46, 0, y);
                glow.addColorStop(0, 'rgba(255,200,120,0.85)');
                glow.addColorStop(1, 'rgba(255,120,40,0.15)');
                g.fillStyle = glow;
                g.fillRect(x0 + 6, y - 46, 172, 46);
                for (let x = x0 + 10; x < x0 + 172; x += 12) {
                    const v = rand(seed + x * 3 + shelf * 97);
                    if (v < 0.08) continue;
                    if (shelf === 3) { // white cups and pots
                        g.fillStyle = '#fff4e0';
                        g.fillRect(x, y - 14, 9, 14);
                        continue;
                    }
                    g.fillStyle = ['#3a1208', '#ffcf8a', '#24401f', '#e0561e', '#f4e0b8', '#1a1410'][Math.floor(v * 6)];
                    const bh = 18 + v * 13;
                    g.fillRect(x, y - bh, 8, bh);
                    g.fillRect(x + 2.5, y - bh - 7, 3, 8);
                }
                g.fillStyle = '#2a0c05';
                g.fillRect(x0, y, 184, 6);
            }
            g.fillStyle = '#6a2c12';
            g.fillRect(x0 - 12, 66, 10, 312);
        }
        for (const x of [230, 660, 840]) { // bartenders: white shirt, tweed vest
            g.fillStyle = '#f2e6d2';
            g.beginPath();
            g.ellipse(x, 348, 44, 54, 0, 0, PI * 2);
            g.fill();
            g.fillStyle = '#5a4c34';
            g.fillRect(x - 25, 308, 50, 90);
            g.fillStyle = '#c08a62';
            g.beginPath();
            g.arc(x, 274, 21, 0, PI * 2);
            g.fill();
            g.fillStyle = '#17100c';
            g.beginPath();
            g.arc(x, 268, 22, PI, 0);
            g.fill();
        }
        // Marble top, pastry case, paneled front.
        g.fillStyle = '#fbf4e8';
        g.fillRect(0, 372, 1024, 15);
        g.fillStyle = '#ffb050';
        g.fillRect(0, 387, 1024, 40);
        for (let x = 6; x < 1020; x += 21) {
            g.fillStyle = ['#c8701e', '#e89a3a', '#a8501a'][Math.floor(rand(x + seed) * 3)];
            g.beginPath();
            g.ellipse(x + 8, 418, 11, 8, 0, PI, 0);
            g.fill();
        }
        g.fillStyle = '#4a1c0c';
        g.fillRect(0, 427, 1024, 85);
        g.strokeStyle = '#7a3a1c';
        g.lineWidth = 5;
        for (let x = 14; x < 1024; x += 128) g.strokeRect(x, 440, 104, 58);
    }, 0.68);

    // The room behind the corner door: hex tile, tin ceiling, a real bar with pastries.
    const depth = -4.4;
    k.mesh(new THREE.PlaneGeometry(8, 4).translate(0, 2.05, depth), backBar(3));
    k.mesh(new THREE.PlaneGeometry(8, 5.2).rotateX(-PI / 2).translate(0, 0.08, -2), picture(1024, 660, (g) => {
        g.fillStyle = '#e6dac6';
        g.fillRect(0, 0, 1024, 660);
        g.strokeStyle = '#7a5c46';
        g.lineWidth = 7;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) {
            const [cx, cy] = [x * 100 + (y % 2) * 50, y * 90];
            g.beginPath();
            g.moveTo(cx, cy - 78);
            g.lineTo(cx + 46, cy);
            g.lineTo(cx, cy + 78);
            g.lineTo(cx - 46, cy);
            g.closePath();
            g.stroke();
            g.fillStyle = '#7a5c46';
            g.fillRect(cx - 9, cy - 9, 18, 18);
        }
    }, 0.42));
    k.mesh(new THREE.PlaneGeometry(8, 5.2).rotateX(PI / 2).translate(0, 4.3, -2), picture(1024, 660, (g) => {
        g.fillStyle = '#d8c4a4';
        g.fillRect(0, 0, 1024, 660);
        for (let y = 0; y < 660; y += 66) for (let x = 0; x < 1024; x += 66) for (const [inset, color] of [[5, '#a08866'], [16, '#efdcba'], [25, '#a08866']]) {
            g.strokeStyle = color;
            g.lineWidth = 4;
            g.strokeRect(x + inset, y + inset, 66 - inset * 2, 66 - inset * 2);
        }
    }, 0.5));
    k.box('patio', 0x5a2410, 4.6, 0.62, 0.7, 0, 0.08, -3.1);
    k.box('glow', 0xffa040, 4.4, 0.34, 0.6, 0, 0.7, -3.1, null, 0.9);
    for (let i = 0; i < 26; i++) k.ball('patio', i % 3 ? 0xd88430 : 0xa8541c, 0.085, -2.1 + (i % 13) * 0.35, 0.82, -2.78 - Math.floor(i / 13) * 0.16, 1, 7);
    k.box('patio', 0xf6eee0, 4.8, 0.07, 0.86, 0, 1.06, -3.1);

    // Fine gilt lettering on the glass.
    const gilt = picture(512, 640, (g) => {
        g.clearRect(0, 0, 512, 640);
        g.fillStyle = '#f2c868';
        g.strokeStyle = '#f2c868';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `700 54px ${face}`;
        const arc = 'SALATINI AL BANCO';
        [...arc].forEach((ch, i) => {
            const t = (i - (arc.length - 1) / 2) * 0.115;
            g.save();
            g.translate(256 + Math.sin(t) * 260, 340 - Math.cos(t) * 260);
            g.rotate(t);
            g.fillText(ch, 0, 0);
            g.restore();
        });
        for (const [text, y, font] of [
            ['Cocktail', 170, 'italic 700 62px Georgia, serif'], ['VINI e BIRRA', 248, `700 60px ${face}`],
            ['APERITIVI', 324, `700 60px ${face}`], ['Caffè e Dolci', 400, 'italic 700 60px Georgia, serif'],
            ['TUTTO IL GIORNO', 496, `700 42px ${face}`]
        ]) {
            g.font = font;
            g.fillText(text, 256, y);
        }
        g.lineWidth = 6;
        g.strokeRect(48, 458, 416, 74);
    }, 1.3, true);

    const wood = 0x7a3c1a;
    for (const s of [-1, 1]) {
        const ry = s * (PI / 2 - a);
        k.at(s * half, 0, 0, ry, () => {
            k.mesh(new THREE.PlaneGeometry(mid - 0.3, 3.3).translate(s * mid / 2, 2.4, -0.25), backBar(s * 40));
            // Speckled granite base with vents, black posts, brass rail and bench inside.
            k.box('patio', 0xb0a48e, mid, 0.72, 0.34, s * mid / 2, 0, 0);
            for (let i = 0; i < 240; i++) k.box('matte', i % 2 ? 0x5a5044 : 0xe0d6c2, 0.035, 0.03, 0.01, s * rand(i) * mid, 0.04 + rand(i * 3) * 0.62, 0.172);
            k.box('matte', black, mid, 0.1, 0.36, s * mid / 2, 0.72, 0);
            k.box('matte', black, mid, 0.5, 0.3, s * mid / 2, shopH - 0.5, 0);
            for (let i = 0; i <= 5; i++) {
                k.box('matte', black, 0.2, shopH - 0.7, 0.26, s * (i / 5) * mid, 0.7, 0.02);
                if (i === 5) continue;
                const x = s * ((i + 0.5) / 5) * mid;
                k.box('matte', 0x2a2620, 0.8, 0.26, 0.02, x, 0.22, 0.18);
                k.box('metal', 0xe0b050, 1.9, 0.035, 0.035, x, 1.38, -0.1);
                if (i < 3) k.mesh(new THREE.PlaneGeometry(1.45, 1.8).translate(x, 2.35, 0.0), gilt);
            }
        });
        k.box('matte', black, 0.24, 4.2, 0.24, s * half, 0, 0.02);
        k.box('matte', black, 0.18, 4, 0.2, s * 0.98, 0, 0.02);
        k.box('patio', 0xb0a48e, 0.78, 0.72, 0.3, s * 1.44, 0, 0.02);
        // Oak door leaves folded open.
        k.at(s * 0.98, 0, 0.05, s * 0.75 + (s < 0 ? PI : 0), () => {
            k.box('patio', wood, 0.95, 0.85, 0.08, 0.5, 0.05, 0);
            for (const x of [0.06, 0.95]) k.box('patio', wood, 0.13, 3.2, 0.08, x, 0.05, 0);
            for (const y of [1.6, 3.12]) k.box('patio', wood, 0.95, 0.13, 0.08, 0.5, y, 0);
            k.box('metal', 0xe0b050, 0.05, 0.5, 0.14, 0.84, 1.1, 0);
        });
        for (const [x, y, z] of [[1.3, 3.0, -1.6], [0.5, 3.15, -2.5]]) k.ball('glow', 0xff9a38, 0.15, s * x, y, z, 2.2, 10); // amber pendants
    }
    k.box('matte', black, half * 2, 0.6, 0.3, 0, 3.9, 0);
    // Chandelier: scrap-metal coils, crystals and bare bulbs.
    for (let i = 0; i < 10; i++) {
        const b = rand(i * 3) * PI * 2;
        const r = 0.2 + rand(i * 5) * 0.4;
        k.add('metal', 0xb08040, new THREE.TorusGeometry(0.12 + rand(i) * 0.16, 0.014, 5, 16, 5).rotateX(b).rotateY(b * 2).translate(Math.cos(b) * r, 3.2 + (rand(i * 7) - 0.5) * 0.5, -1.4 + Math.sin(b) * r));
        k.ball('glow', 0xffc070, 0.045, Math.cos(b + 1) * r * 1.2, 3.2 + (rand(i * 9) - 0.5) * 0.5, -1.4 + Math.sin(b + 1) * r, 6, 6);
    }

    // Awnings: black canvas, a scalloped valance piped in white, a bulb at every scallop.
    const drawValance = (scallops, gap, font) => (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const line = () => {
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, h - 40);
            for (let i = 0; i < scallops; i++) {
                const s = w / scallops;
                g.bezierCurveTo((i + 0.25) * s, h - 4, (i + 0.75) * s, h - 4, (i + 1) * s, h - 44);
            }
            g.lineTo(w, 0);
        };
        line();
        g.closePath();
        g.fillStyle = '#0b0b0e';
        g.fill();
        line();
        g.strokeStyle = '#f6f2ea';
        g.lineWidth = 10;
        g.stroke();
        g.fillStyle = '#fffaf0';
        g.font = `700 ${font}px ${face}`;
        spaced(g, 'BAR PISELLINO', w / 2, 90, gap);
    };
    const span = 1.32;
    const seg = 40;
    const rim = 5.4;
    const center = -1.5;
    const pos = [];
    const vpos = [];
    const vuv = [];
    const onRim = (t, r, y) => [Math.sin(t) * r, y, center + Math.cos(t) * r];
    for (let i = 0; i < seg; i++) {
        const t0 = (i / seg - 0.5) * 2 * span;
        const t1 = ((i + 1) / seg - 0.5) * 2 * span;
        const [i0, i1] = [onRim(t0, 2.4, 4.75), onRim(t1, 2.4, 4.75)];
        const [o0, o1] = [onRim(t0, rim, 3.85), onRim(t1, rim, 3.85)];
        pos.push(...i0, ...o0, ...o1, ...i0, ...o1, ...i1);
        const [d0, d1] = [onRim(t0, rim, 3.05), onRim(t1, rim, 3.05)];
        vpos.push(...d0, ...d1, ...o1, ...d0, ...o1, ...o0);
        const [u0, u1] = [i / seg, (i + 1) / seg];
        vuv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    }
    const fan = new THREE.BufferGeometry();
    fan.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fan.computeVertexNormals();
    k.add('cloth', 0x121216, fan);
    const valance = new THREE.BufferGeometry();
    valance.setAttribute('position', new THREE.Float32BufferAttribute(vpos, 3));
    valance.setAttribute('uv', new THREE.Float32BufferAttribute(vuv, 2));
    valance.computeVertexNormals();
    k.mesh(valance, picture(4096, 230, drawValance(26, 98, 118), 0.85, true));
    for (let i = 0; i < 26; i++) {
        const [x, y, z] = onRim(((i + 0.5) / 26 - 0.5) * 2 * span, rim - 0.1, 3.02);
        k.ball('glow', 0xff9a3a, 0.055, x, y, z, 5, 6);
    }
    const flankValance = picture(2048, 330, drawValance(12, 112, 142), 0.85, true);
    for (const s of [-1, 1]) k.at(s * half, 0, 0, s * (PI / 2 - a), () => {
        for (const x0 of [2.0, 6.55]) {
            const x = s * (x0 + 2.2);
            const slope = Math.atan2(0.85, 2.3);
            k.box('cloth', 0x121216, 4.4, 0.03, Math.hypot(0.85, 2.3), x, 4.12, 1.25, [slope, 0, 0]);
            k.mesh(new THREE.PlaneGeometry(4.4, 0.71).translate(x, 3.36, 2.4), flankValance);
            k.box('metal', 0x5a5c62, 4.4, 0.05, 0.05, x, 3.7, 2.4);
            for (const e of [-2.1, 2.1]) k.rod('metal', 0x1c1c20, [x + e, 3.4, 0.2], [x + e, 3.7, 2.35], 0.03);
            for (let i = 0; i < 12; i++) k.ball('glow', 0xff9a3a, 0.055, x + ((i + 0.5) / 12 - 0.5) * 4.4, 2.99, 2.33, 5, 6);
        }
    });

    // Folding bistro sets, and the people who fill them.
    const iron = 0x1c1c20;
    const chair = () => {
        for (const x of [-0.19, 0.19]) {
            k.rod('metal', iron, [x, 0, 0.2], [x, 0.9, -0.22], 0.014, 1, 4);
            k.rod('metal', iron, [x, 0, -0.2], [x, 0.47, 0.2], 0.014, 1, 4);
        }
        k.box('patio', iron, 0.42, 0.045, 0.4, 0, 0.44, 0);
        for (const y of [0.66, 0.8]) k.box('patio', iron, 0.42, 0.08, 0.02, 0, y, -0.15 - (y - 0.6) * 0.3);
    };
    const { spritz, espresso, limb, headOn, sitter } = guests(k);
    let guest = 11;
    const set = (x, z, ry, filled = 2) => k.at(x, 0.03, z, ry, () => {
        k.cyl('patio', 0x2c2c32, 0.36, 0.36, 0.025, 0, 0.72, 0, 24);
        for (const s of [-1, 1]) k.rod('metal', iron, [s * 0.24, 0, 0.18], [-s * 0.2, 0.72, -0.14], 0.015, 1, 4);
        k.cyl('glow', 0xffc27a, 0.03, 0.03, 0.06, 0, 0.745, 0.2, 8, 4);
        for (const s of [-1, 1]) k.at(s * 0.68, 0, 0, -s * PI / 2, () => {
            chair();
            if (s > 0 && filled < 2) return;
            guest++;
            const drink = guest % 5 < 3 ? spritz : espresso;
            const lifted = sitter(guest, drink);
            if (!lifted) drink(0.12, 0.747, 0.5);
            if (guest % 4 === 0) espresso(-0.1, 0.747, 0.53);
        });
    });
    for (const s of [-1, 1]) {
        set(s * 2.75, 1.75, s * 0.4);
        k.at(s * half, 0, 0, s * (PI / 2 - a), () => {
            for (let i = 0; i < 4; i++) set(s * (2.7 + i * 2.15), 1.15, 0, i === 2 && s > 0 ? 1 : 2);
            for (let i = 0; i < 3; i++) set(s * (3.7 + i * 2.5), 2.75, 0.25);
            k.box('patio', 0x5a4632, 1.6, 0.6, 0.55, s * 11.8, 0, 1.2);
            for (let i = 0; i < 14; i++) k.ball('patio', 0x34683c, 0.2 + rand(i) * 0.12, s * 11.8 + (rand(i * 3) - 0.5) * 1.4, 0.75 + rand(i * 5) * 0.3, 1.2 + (rand(i * 7) - 0.5) * 0.4, 1, 7);
        });
    }
    // A waiter in white shirt and vest brings the next round.
    k.at(0.75, 0.03, 2.9, 0.5, () => {
        for (const s of [-1, 1]) {
            limb(0x17171c, [s * 0.08, 0.9, 0], [s * 0.1, 0.08, s * 0.08], 0.085, 0.05);
            k.add('patio', 0x120e0c, new THREE.SphereGeometry(0.05, 10, 7).scale(0.85, 0.75, 1.9).translate(s * 0.1, 0.04, s * 0.08 + 0.05));
        }
        k.add('patio', 0xf4ece0, new THREE.CapsuleGeometry(0.145, 0.34, 5, 14).scale(1.2, 1, 0.8).translate(0, 1.18, 0));
        k.add('patio', 0x5a4c34, new THREE.CapsuleGeometry(0.15, 0.24, 5, 14).scale(1.16, 1, 0.82).translate(0, 1.12, 0));
        k.box('patio', 0xf8f4ec, 0.34, 0.5, 0.02, 0, 0.46, 0.13);
        limb(0xc88a60, [0, 1.4, 0], [0, 1.52, 0], 0.045, 0.042);
        headOn(31, 0, 1.64, 0.02, 0.2);
        limb(0xf4ece0, [0.18, 1.36, 0], [0.3, 1.14, 0.1], 0.056, 0.045);
        limb(0xf4ece0, [0.3, 1.14, 0.1], [0.34, 1.36, 0.26], 0.042, 0.032);
        limb(0xf4ece0, [-0.18, 1.36, 0], [-0.25, 1.08, 0], 0.056, 0.045);
        limb(0xf4ece0, [-0.25, 1.08, 0], [-0.2, 0.86, 0.12], 0.042, 0.032);
        k.cyl('metal', 0xd8dce2, 0.2, 0.21, 0.015, 0.34, 1.4, 0.28, 24);
        for (const [x, z] of [[0.26, 0.24], [0.41, 0.22], [0.34, 0.38]]) spritz(x, 1.415, z);
    });
    // Cast-iron bollards joined by chain.
    const posts = [];
    for (let i = 0; i < 6; i++) posts.push([(i - 2.5) * 1.9, 4.75 - Math.abs(i - 2.5) * 0.34]);
    posts.forEach(([x, z], i) => {
        k.lathe('metal', 0x24262c, [[0.17, 0], [0.17, 0.08], [0.11, 0.13], [0.085, 0.6], [0.12, 0.64], [0.12, 0.7], [0.08, 0.74], [0.07, 0.84], [0.11, 0.9], [0.05, 0.94]], x, 0.03, z, 14);
        k.ball('metal', 0x24262c, 0.09, x, 1.03, z, 1, 12);
        if (i === 2 || !posts[i + 1]) return; // the way in
        const [x1, z1] = posts[i + 1];
        const sag = (t) => [x + (x1 - x) * t, 0.8 - Math.sin(t * PI) * 0.3, z + (z1 - z) * t];
        for (let j = 0; j < 10; j++) k.rod('metal', 0x24262c, sag(j / 10), sag((j + 1) / 10), 0.018, 1, 5);
    });

    // The neon next door.
    k.at(-half - dirX * 6.6 - 0.2, 5, dirZ * 6.6, 0, () => {
        k.rod('metal', 0x1c1c20, [0.3, 1.9, 0], [-3.5, 1.9, 0], 0.04);
        k.mesh(new THREE.PlaneGeometry(2.9, 2).translate(-2.0, 0.6, 0), picture(580, 400, (g) => {
            g.clearRect(0, 0, 580, 400);
            g.fillStyle = '#a81a10';
            g.fillRect(30, 130, 520, 230);
            g.beginPath();
            g.arc(290, 130, 105, PI, 0);
            g.fill();
            g.strokeStyle = '#ffd0b8';
            g.lineWidth = 7;
            g.beginPath();
            g.arc(290, 92, 42, 0, PI * 2);
            g.stroke();
            g.fillStyle = '#fff0e4';
            g.textAlign = 'center';
            g.font = '700 50px Arial, sans-serif';
            g.fillText('98', 290, 110);
            g.font = '700 92px Arial, sans-serif';
            g.fillText('WINES', 290, 232);
            g.fillText('LIQUORS', 290, 332);
        }, 1.6, true));
    });
    // Sidewalk slabs.
    k.box('matte', 0x5c5a58, 24, 0.03, 26, 0, 0, -8);
    return k.build();
}

export function streetTree(seed) {
    const k = new Kit(seed);
    k.cyl('matte', 0x3a2c22, 0.16, 0.1, 2.6, 0, 0, 0, 8);
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + rand(seed + i);
        k.rod('matte', 0x3a2c22, [0, 2 + i * 0.12, 0], [Math.cos(a) * 1.2, 3.6 + rand(i + seed) * 0.8, Math.sin(a) * 1.2], 0.05, 1, 4);
    }
    // Clumps of leaf cards make an airy crown.
    const leaves = [];
    for (let i = 0; i < 620; i++) {
        const a = rand(seed + i * 3) * PI * 2;
        const v = rand(seed + i * 5) * 2 - 1;
        const r = 1.75 * Math.cbrt(rand(seed + i * 7) * 0.8 + 0.2);
        const s = 0.09 + rand(seed + i) * 0.09;
        const geo = new THREE.PlaneGeometry(s * 1.7, s).rotateX(rand(i * 11) * 6).rotateY(rand(i * 13) * 6);
        leaves.push(geo.translate(Math.cos(a) * r * Math.sqrt(1 - v * v), 4.1 + v * r * 0.8, Math.sin(a) * r * Math.sqrt(1 - v * v)));
    }
    k.add('cloth', [0x3e5a2c, 0x4a6230, 0x6a5a24][Math.floor(rand(seed) * 3)], mergeGeometries(leaves));
    return k.build();
}

// ---------------------------------------------------------------- Statue of Liberty

export async function loadSculptures(url) {
    const data = await (await fetch(url)).arrayBuffer();
    const models = [];
    let offset = 0;
    while (offset < data.byteLength) {
        const [count, indexCount, scale] = new Float32Array(data, offset, 4);
        offset += 16;
        const p = new Int16Array(data, offset, count * 4);
        offset += count * 8;
        const n = new Int8Array(data, offset, count * 4);
        offset += count * 4;
        const index = new Uint16Array(data, offset, indexCount);
        offset += (indexCount + (indexCount % 2)) * 2;
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        const shade = new Float32Array(count);
        for (let i = 0; i < count; i++) {
            for (let a = 0; a < 3; a++) {
                position[i * 3 + a] = p[i * 4 + a] * scale;
                normal[i * 3 + a] = n[i * 4 + a] / 127;
            }
            shade[i] = n[i * 4 + 3] / 127;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
        geometry.setIndex(new THREE.BufferAttribute(index, 1));
        models.push({ geometry, shade });
    }
    return { liberty: models[0], kangaroo: models[1] };
}

function paintSculpture({ geometry, shade }, dark, light, streaks) {
    const p = geometry.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const a = new THREE.Color(dark);
    const b = new THREE.Color(light);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
        const run = streaks ? 0.86 + 0.14 * Math.sin(p.getX(i) * 5.1 + p.getZ(i) * 4.3 + Math.sin(p.getY(i) * 0.4)) : 1;
        c.lerpColors(a, b, Math.pow(shade[i], 1.4)).multiplyScalar(run);
        colors.set([c.r, c.g, c.b], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
}

export function kangarooGeometry(model) {
    return paintSculpture(model, 0x4a3426, 0xd8ae88, false);
}

const PEDESTAL = 30;

// Fort Wood's star, Richard Morris Hunt's pedestal, and the parts too fine to sculpt.
export function libertyBase() {
    const k = new Kit(150);
    const granite = 0xc4b49a;
    const star = (r0, r1, h, y, color) => {
        const s = new THREE.Shape();
        for (let i = 0; i < 22; i++) {
            const a = (i / 22) * PI * 2 + PI / 11;
            const r = i % 2 ? r0 : r1;
            s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        k.add('matte', color, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y, 0));
    };
    star(29, 21, 1.2, -0.6, 0x6a6458);
    star(27, 19.5, 6, 0.4, 0x9a8c76);
    star(27.4, 19.9, 0.5, 6.4, 0xb4a68c);
    k.cyl('matte', 0x2c4a30, 40, 38, 0.5, 0, -0.4, 0, 48);
    for (let i = 0; i < 22; i++) {
        const a = (i / 22) * PI * 2;
        k.box('glow', 0xffd9a0, 0.8, 0.2, 0.8, Math.cos(a) * 30.5, 0.1, Math.sin(a) * 30.5, null, 4);
    }
    const taper = (w0, w1, h, y, color = granite) => k.add('matte', color, new THREE.CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, h, 4).toNonIndexed().rotateY(PI / 4).translate(0, y + h / 2, 0)).computeVertexNormals();
    for (let i = 0; i < 5; i++) taper(25 - i * 1.6, 24.4 - i * 1.6, 0.8, 6.6 + i * 0.8, i % 2 ? granite : 0xb0a28a);
    taper(17, 16.2, 4, 10.6);
    k.box('matte', 0xd4c6ac, 17, 0.6, 17, 0, 14.4, 0);
    taper(14.6, 13, 13, 15);
    // Each face: rustic courses, a loggia behind four columns, and a row of shields.
    for (let f = 0; f < 4; f++) k.at(0, 0, 0, f * PI / 2, () => {
        for (let i = 0; i < 6; i++) k.box('matte', 0x7a6e5c, 13.6 - i * 0.26, 0.09, 0.1, 0, 15.8 + i * 2, 7.12 - i * 0.13);
        k.box('matte', 0x14100c, 6.4, 6.6, 0.3, 0, 18.4, 6.72);
        k.box('glow', 0xffb868, 6.2, 6.4, 0.05, 0, 18.5, 6.88, null, 0.55);
        for (let i = 0; i < 4; i++) k.box('matte', granite, 0.72, 6.6, 0.8, -2.85 + i * 1.9, 18.4, 7.05);
        k.box('matte', 0xd4c6ac, 7.4, 0.7, 1, 0, 25, 6.95);
        k.box('matte', 0xd4c6ac, 7.4, 0.5, 1.2, 0, 17.9, 7.1);
        for (let i = 0; i < 10; i++) k.add('matte', 0xd4c6ac, new THREE.CylinderGeometry(0.48, 0.48, 0.24, 18).rotateX(PI / 2).translate(-6.6 + i * 1.47, 13, 8.35));
        for (const x of [-6.1, 6.1]) k.box('matte', 0xd4c6ac, 1.4, 12.4, 0.5, x * 0.98, 15.2, 6.78);
    });
    k.box('matte', 0xd4c6ac, 15.4, 0.7, 15.4, 0, 28, 0);
    k.box('matte', granite, 14.6, 0.5, 14.6, 0, 28.7, 0);
    for (let f = 0; f < 4; f++) k.at(0, 29.2, 0, f * PI / 2, () => {
        for (let i = 0; i < 18; i++) k.box('matte', 0xd4c6ac, 0.24, 0.8, 0.24, -7 + i * 0.82, 0, 7.05);
        k.box('matte', 0xd4c6ac, 14.4, 0.24, 0.4, 0, 0.8, 7.05);
        k.box('glow', 0xffe8c4, 9, 0.12, 0.3, 0, 0.05, 6.2, null, 5);
    });
    k.box('matte', granite, 11.4, 0.8, 11.4, 0, 29.2, 0);

    const copper = 0x7fb8a0;
    k.at(0, PEDESTAL, 0, 0, () => {
        // Crown: band, lit windows, seven rays.
        const band = new THREE.CylinderGeometry(2.05, 1.86, 1, 40, 1, true, -PI * 0.62, PI * 1.24).rotateX(-0.16).translate(0, 33.75, 0.1);
        k.add('cloth', copper, band);
        for (let i = 0; i < 13; i++) {
            const t = (i / 12 - 0.5) * 2 * 1.45;
            k.add('glow', 0xffe0a0, new THREE.PlaneGeometry(0.2, 0.36).translate(0, 0, 2.0).rotateY(t).rotateX(-0.16).translate(0, 33.8, 0.12), 3);
        }
        for (let i = 0; i < 7; i++) {
            const t = (i - 3) * 0.44;
            const ray = new THREE.ConeGeometry(0.27, 4.4, 4).translate(0, 2.2 + 1.7, 0).scale(1, 1, 0.5).rotateZ(-t).rotateX(-0.2).translate(0, 33.4, 0.2);
            k.add('matte', copper, ray);
        }
        // Torch: handle, balcony, gilded flame.
        k.lathe('matte', copper, [[0.25, -3.2], [0.36, -1.6], [0.34, -0.4], [0.7, 0.2], [1.25, 0.7], [1.55, 0.9], [1.55, 1.1], [0.9, 1.2], [0.95, 2.1], [1.15, 2.3]], -4.62, 40.6, 0.55, 24);
        for (let i = 0; i < 16; i++) k.rod('matte', copper, [-4.62 + Math.cos(i * PI / 8) * 1.48, 41.7, 0.55 + Math.sin(i * PI / 8) * 1.48], [-4.62 + Math.cos(i * PI / 8) * 1.48, 42.3, 0.55 + Math.sin(i * PI / 8) * 1.48], 0.04, 1, 4);
        k.add('matte', copper, new THREE.TorusGeometry(1.48, 0.06, 6, 32).rotateX(PI / 2).translate(-4.62, 42.3, 0.55));
        const flame = new THREE.LatheGeometry([[0, 0], [0.85, 0.15], [1.15, 0.9], [1.0, 1.9], [0.55, 3.0], [0.18, 3.9], [0, 4.3]].map(([r, h]) => new THREE.Vector2(r, h)), 28);
        const fp = flame.attributes.position;
        for (let i = 0; i < fp.count; i++) {
            const [x, y, z] = [fp.getX(i), fp.getY(i), fp.getZ(i)];
            const twist = y * 0.55;
            const lick = 1 + 0.17 * Math.sin(Math.atan2(z, x) * 5 + y * 2.4);
            fp.setXYZ(i, (x * Math.cos(twist) - z * Math.sin(twist)) * lick + 0.1 * Math.sin(y * 1.6), y, (x * Math.sin(twist) + z * Math.cos(twist)) * lick);
        }
        flame.computeVertexNormals();
        k.add('glow', 0xffa838, flame.translate(-4.62, 42.7, 0.55), 2.6);
    });
    return k.build();
}

export function libertyStatue(model) {
    const geometry = paintSculpture(model, 0x12302a, 0x9ed2ba, true);
    // The tablet in the crook of her left arm, dated in Roman numerals.
    const group = new THREE.Group();
    const copper = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.15, emissive: 0x1c4a3c, emissiveIntensity: 0.3 });
    group.add(new THREE.Mesh(geometry, copper));
    const slab = new THREE.Group();
    const plain = new THREE.MeshStandardMaterial({ color: 0x86c0a8, roughness: 0.62, metalness: 0.15, emissive: 0x1c4a3c, emissiveIntensity: 0.3 });
    slab.add(new THREE.Mesh(new THREE.BoxGeometry(4.1, 7.2, 0.6), plain));
    const map = canvasTexture(256, 448, (g) => {
        g.fillStyle = '#86bfa6';
        g.fillRect(0, 0, 256, 448);
        g.strokeStyle = '#4a8a74';
        g.lineWidth = 8;
        g.strokeRect(14, 14, 228, 420);
        g.fillStyle = '#2c5e4e';
        g.textAlign = 'center';
        g.font = '700 44px Georgia, serif';
        ['JULY', 'IV', 'MDCC', 'LXXVI'].forEach((line, i) => g.fillText(line, 128, 130 + i * 66));
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 7), new THREE.MeshStandardMaterial({ map, roughness: 0.62, emissive: 0x1c4a3c, emissiveIntensity: 0.3 }));
    face.position.z = 0.32;
    slab.add(face);
    slab.position.set(4.75, 23.7, 2.7);
    slab.rotation.set(-0.2, 0.42, -0.16);
    group.add(slab);
    group.position.y = PEDESTAL;
    return group;
}

// Low, far-off city across the harbor. x runs along the shore.
export function farSkyline(seed, count, length) {
    const k = new Kit(seed);
    for (let i = 0; i < count; i++) {
        const w = 14 + rand(seed + i) * 18;
        const h = 14 + Math.pow(rand(seed + i * 3), 2) * 95;
        const x = (i / (count - 1) - 0.5) * length;
        const z = rand(seed + i * 7) * 40;
        k.block(rand(seed + i * 5) > 0.5 ? 'glass' : 'deco', 0x5a6472, w, h, 14, x, -1, z);
        if (h > 70) k.rod('metal', 0x5a6472, [x, h - 2, z], [x, h + 18, z], 0.4);
        if (h > 60) k.ball('glow', 0xff2a1a, 0.7, x, h + 1, z, 5, 6);
    }
    return k.build();
}

export function harborEdge(width) {
    const k = new Kit(170);
    k.box('matte', 0x8a8478, width, 0.9, 0.9, 0, -0.5, 0);
    for (let x = -width / 2; x <= width / 2; x += 2.4) {
        k.box('metal', 0x2a2e34, 0.1, 1.05, 0.1, x, 0.4, 0);
        k.ball('metal', 0x2a2e34, 0.1, x, 1.5, 0, 1, 6);
    }
    for (const y of [0.7, 1.0, 1.35]) k.box('metal', 0x2a2e34, width, 0.05, 0.05, 0, y, 0);
    for (let x = -width / 2 + 6; x < width / 2; x += 9) {
        if (Math.abs(x) < 6) continue;
        for (let i = 0; i < 3; i++) k.box('matte', 0x6a4a30, 2.2, 0.06, 0.14, x, 0.48, 2.2 + i * 0.18);
        k.box('matte', 0x6a4a30, 2.2, 0.4, 0.06, x, 0.65, 2.75);
        for (const s of [-1, 1]) k.box('metal', 0x2a2e34, 0.08, 0.5, 0.5, x + s * 0.9, 0, 2.4);
        k.cyl('metal', 0x2a2e34, 0.08, 0.05, 3.4, x + 4.5, 0, 0.8, 8);
        k.ball('glow', 0xffd9a0, 0.26, x + 4.5, 3.6, 0.8, 3.4, 12);
    }
    return k.build();
}
