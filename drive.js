import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
    applySky, createFinish, createLamps, createMoods, createNightEnvironment, createReflection, createSky, createSnow
} from './drive-look.js?v=4';
import { buildCar } from './drive-car.js?v=2';
import * as LM from './drive-landmarks.js?v=4';
import { frontRange, rockies, uluru } from './drive-terrain.js?v=5';
import * as Stops from './drive-stops.js?v=5';
import { commodore, discoTime, iceHouse } from './drive-locals.js?v=2';
import { hudsonWalk, jerseyShore } from './drive-hudson.js?v=2';
import * as Grove from './drive-grove.js?v=2';
import { partyBoat } from './drive-boat.js?v=2';
import { stories } from './drive-stories.js?v=2';

const canvas = document.getElementById('driveCanvas');
const soundBtn = document.getElementById('soundBtn');
const captionEl = document.getElementById('caption');
const captionText = captionEl.querySelector('span');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // done in the finish pass
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x07090e);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07090e);
scene.fog = new THREE.FogExp2(0x1a1410, 0.0017);

const camera = new THREE.PerspectiveCamera(52, 1, 0.5, 4000);

const carEnv = createNightEnvironment(renderer);
scene.environment = carEnv;
scene.environmentIntensity = 0.34;
const reflection = createReflection();

const pts = [];
const marks = [];
let x = 0;
let y = 0;
let z = 30;
pts.push(new THREE.Vector3(0, 0, 80));

function go(dz, dx = 0, dy = 0, name) {
    z -= dz;
    x += dx;
    y += dy;
    const p = new THREE.Vector3(x, y, z);
    pts.push(p);
    if (name) marks.push({ name, p: p.clone() });
}

go(36, 0, 0, 'dallas-1');
go(38, 1, 0, 'smu');
go(38, -1, 0, 'council');
go(38, 0, 0, 'hodges');
go(62, 12, 0);
go(52, 10, 0);
go(36, 0, 0, 'austin-1');
go(120, 0, 0, 'ut-1');
go(28, 0, 0);
go(20, 9, 0);
go(18, 11, 0);
go(18, 3, 0, 'anu');
go(18, -7, 0);
go(20, -12, 0);
go(18, -8, 0);
go(28, 0, 0, 'ut-2');
go(38, 1, 0, 'org');
go(38, -1, 0, 'amd');
go(62, -12, 0);
go(52, -10, 0);
go(36, 0, 0, 'dallas-2');
go(44, 0, 0, 'allegro');
go(120, 8, 0);
go(70, 4, 0);
go(36, 0, 0, 'denver');
go(40, -2, 0, 'startup');
go(40, 2, 0, 'ghx');
go(130, -10, 0);
go(70, -4, 0);
go(36, 0, 0, 'charleston');
go(180, 12, 0);
go(80, 6, 0);
go(36, 0, 0, 'austin-2');
go(84, 2, 0, 'austin-owl');
go(52, -1, 0, 'cake');
go(72, 1, 0, 'austin-sail');
go(52, 1, 0, 'imo');
go(88, -2, 0, 'austin-jenga');
go(36, 0, 0, 'austin-out');
go(150, -8, 0);
go(80, -4, 0);
go(40, 0, 0, 'newyork');
go(130, 0, 0, 'liberty');
go(28, 0, 0);

const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
// The default 200 samples over 2.7km makes the car's speed visibly uneven.
curve.arcLengthDivisions = 3000;
const curveLength = curve.getLength();
// Positions along the route (every t below) count in steps of UNIT meters, not in
// fractions of the route, so changing one stretch leaves offsets elsewhere alone.
const UNIT = 2707;
const T_END = curveLength / UNIT;
const tOf = {};

for (const mark of marks) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i <= 1200; i++) {
        const t = i / 1200;
        const d = curve.getPointAt(t).distanceToSquared(mark.p);
        if (d < bestD) {
            bestD = d;
            best = t;
        }
    }
    tOf[mark.name] = best * T_END;
}

function lerpT(a, b, f) {
    return tOf[a] + (tOf[b] - tOf[a]) * f;
}

function frameAt(t) {
    const u = Math.min(0.999, Math.max(0.001, t / T_END));
    const p = curve.getPointAt(u);
    p.y = Math.max(0, p.y);
    const tangent = curve.getTangentAt(u);
    if (tangent.lengthSq() < 1e-8) tangent.set(0, 0, -1);
    tangent.normalize();
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    const side = new THREE.Vector3(-flat.z, 0, flat.x);
    return { p, tangent, side };
}

function rand(n) {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
}


function makeAsphalt() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 1024;
    const g = c.getContext('2d');
    g.fillStyle = '#23262c';
    g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 22000; i++) {
        const v = 28 + Math.floor(rand(i * 3) * 36);
        g.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
        g.fillRect(rand(i * 3 + 1) * 256, rand(i * 3 + 2) * 1024, rand(i) > 0.85 ? 3 : 1, 1);
    }
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, 0, 34, 1024);
    g.fillRect(222, 0, 34, 1024);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(78, 0, 26, 1024);
    g.fillRect(152, 0, 26, 1024);
    g.fillStyle = '#f3ecdf';
    g.fillRect(36, 0, 3, 1024);
    g.fillRect(217, 0, 3, 1024);
    g.fillStyle = '#fff8ea';
    for (let y = 18; y < 1024; y += 92) g.fillRect(124, y, 8, 40);
    const bump = document.createElement('canvas');
    bump.width = 256;
    bump.height = 256;
    const bg = bump.getContext('2d');
    const pixels = bg.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const n = 100 + Math.floor(rand(i + 9) * 50);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = n;
        pixels.data[i + 3] = 255;
    }
    bg.putImageData(pixels, 0, 0);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bumpMap = new THREE.CanvasTexture(bump);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
}

const asphalt = makeAsphalt();

function groundFrame(t) {
    const u = Math.min(0.999, Math.max(0.001, t / T_END));
    const p = curve.getPointAt(u);
    p.y = Math.max(0, p.y);
    const tangent = curve.getTangentAt(u);
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-8) tangent.set(0, 0, -1);
    tangent.normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x);
    return { p, side };
}

function roadEnds(t) {
    return tOf.liberty && t > tOf.liberty - 0.0035;
}

function buildRoad() {
    const segments = 1400;
    const width = 10;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let last = -1;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments * T_END;
        if (roadEnds(t)) {
            last = -1;
            continue;
        }
        const { p, side } = groundFrame(t);
        const left = p.clone().addScaledVector(side, width / 2);
        const right = p.clone().addScaledVector(side, -width / 2);
        const base = positions.length / 3;
        positions.push(left.x, left.y + 0.02, left.z, right.x, right.y + 0.02, right.z);
        normals.push(0, 1, 0, 0, 1, 0);
        const v = t * 520;
        uvs.push(0, v, 1, v);
        if (last >= 0) indices.push(last, base, last + 1, last + 1, base, base + 1);
        last = base;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const road = new THREE.Mesh(geo, reflection.wet(new THREE.MeshStandardMaterial({
        map: asphalt.map,
        bumpMap: asphalt.bumpMap,
        bumpScale: 0.3,
        roughness: 0.6,
        metalness: 0,
        envMapIntensity: 0.4,
        emissive: 0x4a463e,
        emissiveMap: asphalt.map,
        emissiveIntensity: 0.05
    }), 1));
    road.name = 'ground';
    road.receiveShadow = true;
    scene.add(road);
    buildShoulders();
}

function buildShoulders() {
    const segments = 1400;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let last = -1;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments * T_END;
        if (roadEnds(t)) {
            last = -1;
            continue;
        }
        const { p, side } = groundFrame(t);
        const base = positions.length / 3;
        for (const edge of [1, -1]) {
            const inner = p.clone().addScaledVector(side, edge * 5.05);
            const outer = p.clone().addScaledVector(side, edge * 8.4);
            positions.push(inner.x, inner.y + 0.012, inner.z, outer.x, outer.y - 0.01, outer.z);
            normals.push(0, 1, 0, 0, 1, 0);
            uvs.push(0, t * 280, 1, t * 280);
        }
        if (last >= 0) {
            indices.push(last, last + 1, base, last + 1, base + 1, base);
            indices.push(last + 2, base + 2, last + 3, last + 3, base + 2, base + 3);
        }
        last = base;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const shoulder = new THREE.Mesh(geo, reflection.wet(new THREE.MeshStandardMaterial({
        color: 0x4a443c,
        roughness: 0.9,
        metalness: 0
    }), 0.55));
    shoulder.name = 'ground';
    shoulder.receiveShadow = true;
    scene.add(shoulder);
}

// The land beside the road, out to where the view ends: sidewalk and lawn in the
// cities, red earth in Australia, snow in the Rockies. The marsh brings its own.
function buildVerge() {
    const LAND = { // [sidewalk, what lies behind it]
        texas: [0x6e6860, 0x3c4630], open: [0x58603c, 0x4c5634], outback: [0x9c5230, 0x94482a], snow: [0xb4c0d4, 0xc6d2e6],
        charleston: [0x8c6a58, 0x42583a], austin: [0x726c70, 0x4c4a52], newyork: [0x6c6a68, 0x565452]
    };
    const stops = [
        [0, 'texas'], [tOf.hodges + 0.004, 'texas'], [tOf.hodges + 0.012, 'open'], [tOf['austin-1'] - 0.014, 'open'],
        [tOf['austin-1'] - 0.008, 'texas'], [tOf['ut-1'] + 0.008, 'texas'], [tOf.anu - 0.012, 'outback'], [tOf['ut-2'] - 0.01, 'outback'],
        [tOf['ut-2'], 'texas'], [tOf.amd + 0.004, 'texas'], [tOf.amd + 0.01, 'open'], [tOf['dallas-2'] - 0.014, 'open'],
        [tOf['dallas-2'] - 0.008, 'texas'], [tOf.allegro + 0.006, 'texas'], [tOf.allegro + 0.022, 'snow'], [tOf.ghx + 0.04, 'snow'],
        [tOf.charleston - 0.03, 'charleston'], [PITT + 0.05, 'charleston'], [tOf['austin-2'] - 0.016, 'austin'], [tOf['austin-out'], 'austin'],
        [tOf['austin-out'] + 0.014, 'newyork'], [T_END, 'newyork']
    ].map(([t, name]) => ({ t, tones: LAND[name].map((c) => new THREE.Color(c)) }));
    const across = [8.4, 13.4, 13.5, 24, 40, 70];
    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const tone = new THREE.Color();
    let last = -1;
    let k = 0;
    for (let t = 0; t <= T_END; t += 4 / UNIT) {
        if (roadEnds(t) || (t > PITT - 0.001 && t < PITT + (PITT_LENGTH + 2) / UNIT)) {
            last = -1;
            continue;
        }
        while (k < stops.length - 2 && t > stops[k + 1].t) k++;
        const [a, b] = [stops[k], stops[k + 1]];
        const mix = THREE.MathUtils.smoothstep(t, a.t, b.t);
        const { p, side } = groundFrame(t);
        const base = positions.length / 3;
        for (const edge of [1, -1]) across.forEach((d, i) => {
            const at = p.clone().addScaledVector(side, edge * d);
            positions.push(at.x, p.y - 0.018 - (i === 5 ? 0.05 : 0), at.z);
            normals.push(0, 1, 0);
            uvs.push(d / 5, t * UNIT / 5);
            const j = i < 2 ? 0 : 1;
            tone.lerpColors(a.tones[j], b.tones[j], mix);
            colors.push(tone.r, tone.g, tone.b);
        });
        if (last >= 0) for (let i = 0; i < 5; i++) {
            const [r0, r1, l0, l1] = [i, i + 1, i + 6, i + 7];
            indices.push(last + r0, last + r1, base + r0, last + r1, base + r1, base + r0);
            indices.push(last + l0, base + l0, last + l1, last + l1, base + l0, base + l1);
        }
        last = base;
    }
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#d8d8d8';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
        g.fillStyle = rand(i) > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.2)';
        g.fillRect(rand(i * 3.1) * 256, rand(i * 5.3) * 256, 1 + rand(i * 7) * 3, 1 + rand(i * 9) * 3);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const verge = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95 }));
    verge.name = 'ground';
    verge.receiveShadow = true;
    scene.add(verge);
}

// For anyone looking out the side window: a second row of buildings behind the
// first in the cities, and trees standing back from the open road.
function fillBackground() {
    // Behind the starting line the road meets a cross street, with Dallas beyond it.
    const { p: gate, side: over } = groundFrame(0);
    const ahead = new THREE.Vector3(over.z, 0, -over.x);
    const yaw = Math.atan2(ahead.x, ahead.z);
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(260, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.8 }));
    cross.position.copy(gate).addScaledVector(ahead, -10).setY(gate.y - 0.012);
    cross.rotation.y = yaw;
    scene.add(cross);
    for (let row = 0; row < 3; row++) for (let i = -4; i <= 4; i++) {
        const seed = 640 + row * 20 + i;
        const block = LM.cityBuilding(seed * 3.1, 13 + rand(seed) * 4, 12 + row * 14 + rand(seed * 3) * (14 + row * 16), 13, { style: ['brick', 'glass', 'deco', 'condo'][Math.floor(rand(seed * 7) * 4)] });
        block.position.copy(gate).addScaledVector(ahead, -29 - row * 26).addScaledVector(over, i * 18.5 + row * 7).setY(0);
        block.rotation.y = yaw;
        scene.add(block);
    }

    const cities = [
        [tOf['dallas-1'] - 0.024, tOf.hodges + 0.004], [tOf['austin-1'] - 0.008, tOf['ut-1'] + 0.008], [tOf['ut-2'] - 0.002, tOf.amd + 0.004],
        [tOf['dallas-2'] - 0.01, tOf.allegro + 0.008], [tOf['austin-2'] - 0.006, tOf['austin-out'] + 0.004]
    ];
    let n = 0;
    for (const [a, b] of cities) for (let t = Math.max(0.004, a); t < b; t += 0.0068) for (const side of [1, -1]) {
        n++;
        const at = t + rand(n) * 0.002;
        if (side > 0 && at > tOf['ut-1'] - 0.002 && at < tOf['ut-2'] + 0.014) continue; // Uluru is out there
        if (clearings.some(([from, to, s]) => s === side && to - from > 0.022 && at > from && at < to)) continue;
        const style = ['brick', 'glass', 'deco', 'condo'][Math.floor(rand(n * 3) * 4)];
        placeOnRoad(LM.cityBuilding(n * 5.3 + 400, 11 + rand(n * 5) * 6, 11 + rand(n * 7) * 24, 11 + rand(n * 9) * 5, { style }), at, side, 45 + rand(n * 11) * 9);
    }
    const country = [
        [tOf.hodges + 0.01, tOf['austin-1'] - 0.012], [tOf.amd + 0.008, tOf['dallas-2'] - 0.012],
        [tOf.charleston + 0.005, PITT - 0.003], [PITT + 0.045, tOf['austin-2'] - 0.014], [tOf['austin-out'] + 0.004, tOf['austin-out'] + 0.02]
    ];
    for (const [a, b] of country) for (let t = a; t < b; t += 0.0026) {
        n++;
        const side = n % 2 ? 1 : -1;
        if (!isClear(t, side)) continue;
        addLandmark(LM.streetTree(n % 11), t + rand(n) * 0.0015, side, 25 + rand(n * 3) * 22, rand(n * 5) * 6, 1.5 + rand(n * 7) * 0.9);
    }
}

function signLines(text) {
    const words = text.split(' ');
    if (words.length <= 1 || text.length <= 16) return [text];
    if (words.length === 3 || words.length === 4) {
        let best = null;
        let bestScore = Infinity;
        const start = words.length === 4 ? 2 : 1;
        const end = words.length === 4 ? 2 : 2;
        for (let split = start; split <= end; split++) {
            const lines = [words.slice(0, split).join(' '), words.slice(split).join(' ')];
            const score = Math.abs(lines[0].length - lines[1].length);
            if (score < bestScore) {
                bestScore = score;
                best = lines;
            }
        }
        return best;
    }
    const lines = [];
    let line = '';
    for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && next.length > 16) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines;
}

// Real logos for the signs. A sign whose logo does not load falls back to lettering.
// Panels are lit off-white unless the brand has a version for dark backgrounds.
const LOGOS = {
    smu: ['smu.svg'], dallas: ['dallas.svg'], hodges: ['hodges.png'], longhorn: ['longhorn.svg', '#0b0907'],
    ut: ['ut.svg'], anu: ['anu.svg'], org: ['org.webp'], amd: ['amd.svg', '#07080a'], ghx: ['ghx.svg'], imo: ['imo.svg'],
    katy: ['katy-trail.png']
};

async function loadLogo([file, panel = '#efe9dc']) {
    const image = new Image();
    image.src = `./logos/${file}`;
    const late = new Promise((_, fail) => setTimeout(() => fail(new Error(`${file} took too long`)), 5000));
    try {
        await Promise.race([image.decode(), late]);
        return { image, panel };
    } catch (err) {
        console.warn('Sign logo missing', err);
        return null;
    }
}

const signCase = new THREE.MeshStandardMaterial({ color: 0x5a606a, metalness: 0.6, roughness: 0.45, emissive: 0x2a2e36, emissiveIntensity: 0.6 });

// Give a flat sign a metal case and the same face, the right way round, on the back.
function solidSign(front) {
    const { width, height } = front.geometry.parameters;
    const depth = 0.3;
    const back = new THREE.Mesh(front.geometry, front.material);
    back.rotation.y = Math.PI;
    back.position.z = -depth - 0.04;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, height + 0.24, depth), signCase);
    body.position.z = -depth / 2 - 0.02;
    front.add(body, back);
    for (const part of [front, back, body]) part.userData.sign = true;
    return front;
}

function makeLogoSign({ image, panel }) {
    const aspect = image.naturalWidth / image.naturalHeight;
    const c = document.createElement('canvas');
    const pad = 60;
    c.width = 1024;
    let w = c.width - pad * 2;
    let h = w / aspect;
    if (h > 720) [w, h] = [720 * aspect, 720];
    c.height = Math.round(h + pad * 2);
    if (aspect < 1.5) c.width = Math.round(w + pad * 2);
    const g = c.getContext('2d');
    g.fillStyle = panel;
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(image, (c.width - w) / 2, pad, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const shape = c.width / c.height;
    const width = Math.min(10.5, Math.sqrt(25 * shape));
    const dark = panel !== '#efe9dc';
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, width / shape),
        new THREE.MeshStandardMaterial({
            map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: dark ? 1.5 : 0.62, roughness: 0.5
        })
    );
    mesh.userData.width = width;
    return solidSign(mesh);
}

function makeSign(text, width, accent) {
    const lines = signLines(text);
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    const g = signCanvas.getContext('2d');
    const padX = 48;
    let size = 112;
    const widest = () => {
        g.font = `700 ${size}px Arial Black, Arial, sans-serif`;
        return Math.max(...lines.map((line) => g.measureText(line).width));
    };
    while (widest() > signCanvas.width - padX * 2 && size > 40) size -= 2;
    const lineH = Math.round(size * 1.28);
    const padY = Math.round(size * 0.46);
    signCanvas.height = padY * 2 + lineH * lines.length;
    g.fillStyle = '#080a10';
    g.fillRect(0, 0, signCanvas.width, signCanvas.height);
    g.strokeStyle = accent;
    g.lineWidth = 12;
    g.strokeRect(18, 18, signCanvas.width - 36, signCanvas.height - 36);
    g.fillStyle = accent;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${size}px Arial Black, Arial, sans-serif`;
    lines.forEach((line, index) => {
        g.fillText(line, signCanvas.width / 2, padY + lineH * (index + 0.5));
    });
    const tex = new THREE.CanvasTexture(signCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const height = width * (signCanvas.height / signCanvas.width);
    return solidSign(new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: 1.15,
            roughness: 0.3
        })
    ));
}

function addSign(text, t, y, width, accent) {
    const { p, tangent } = frameAt(t);
    const mesh = makeSign(text, width, accent);
    const pos = p.clone();
    pos.y += y;
    mesh.position.copy(pos);
    const face = tangent.clone();
    face.y = 0;
    if (face.lengthSq() < 1e-8) face.set(0, 0, -1);
    face.normalize().negate();
    mesh.lookAt(pos.clone().add(face));
    mesh.userData.t = t;
    scene.add(mesh);
    return mesh;
}

// West, Texas sits halfway, so the Czech Stop comes up on both trips between the cities.
const CZECH = lerpT('hodges', 'austin-1', 0.5);
const CZECH_BACK = lerpT('amd', 'dallas-2', 0.45);
const PITT = tOf.charleston + 0.037;
const PITT_LENGTH = 116;
const COMMODORE = tOf.charleston + 0.0125;

// Stretches kept clear so landmarks can be seen coming: [from, to, side].
// Cities whose sign hangs ahead of the middle of town: by Ten Barrel, by Bar Pisellino.
const cityLimit = { denver: tOf.denver - 0.036, newyork: tOf.newyork - 0.053 };
const clearings = [
    [tOf['dallas-1'] - 0.006, tOf['dallas-1'] + 0.004, 1],
    [CZECH - 0.02, CZECH + 0.012, -1],
    [CZECH_BACK - 0.02, CZECH_BACK + 0.012, 1],
    [tOf['austin-1'] - 0.016, tOf['austin-1'] + 0.02, 1],
    [tOf['ut-1'] - 0.016, tOf['ut-1'] + 0.012, 1],
    [tOf.anu + 0.003, tOf['ut-2'] - 0.003, 1],
    [tOf['dallas-2'] - 0.028, tOf['dallas-2'] - 0.014, -1],
    [tOf.allegro - 0.0095, tOf.allegro + 0.0095, -1],
    [tOf.denver - 0.045, tOf.denver - 0.024, -1],
    [tOf.denver - 0.06, tOf.denver - 0.004, 1],
    [tOf.denver + 0.001, tOf.denver + 0.06, 1],
    [tOf.denver + 0.008, tOf.denver + 0.075, -1],
    [tOf['austin-2'] - 0.034, tOf['austin-2'] + 0.007, -1],
    [tOf['austin-owl'] - 0.012, tOf['austin-owl'] + 0.007, 1],
    [tOf['austin-sail'] - 0.012, tOf['austin-sail'] + 0.007, -1],
    [tOf['austin-jenga'] - 0.012, tOf['austin-jenga'] + 0.007, 1],
    [tOf.newyork - 0.058, tOf.newyork - 0.036, 1],
    [tOf.newyork - 0.05, tOf.newyork - 0.034, -1],
    [tOf.newyork - 0.026, tOf.newyork + 0.03, 1],
    [tOf.newyork - 0.032, tOf.newyork + 0.03, -1]
];

function isClear(t, sideSign) {
    return !clearings.some(([a, b, side]) => side === sideSign && t > a && t < b);
}

// Buildings that belong to a named stop take their lot first.
const lots = [];

function lotFree(t, sideSign, depth) {
    const half = depth / 2 / UNIT;
    return !lots.some((lot) => lot.side === sideSign && Math.abs(lot.t - t) < lot.half + half);
}

function addBuilding(t, sideSign, opts) {
    if (!isClear(t, sideSign) || !lotFree(t, sideSign, opts.d + 1)) return;
    lots.push({ t, side: sideSign, half: opts.d / 2 / UNIT });
    const pick = rand(t * 911);
    const style = opts.cool ? 'glass' : pick < 0.42 ? 'brick' : pick < 0.72 ? 'deco' : 'condo';
    const group = LM.cityBuilding(t * 977, opts.w, opts.h, opts.d, { style, city: opts.city });
    placeOnRoad(group, t, sideSign, opts.offset);
}

// Turn a building's front from square-on to the road (0) toward oncoming traffic (PI / 2).
function faceRoad(sideSign, turn) {
    return sideSign * (Math.PI / 2 + turn);
}

function addLandmark(group, t, sideSign, offset, turn = 0, scale = 1) {
    group.scale.setScalar(scale);
    placeOnRoad(group, t, sideSign, offset, faceRoad(sideSign, turn));
    return group;
}

function addBlock(t, style) {
    const count = style.count;
    for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const shift = (i - count / 2) * style.step;
        addBuilding(Math.max(0.01, t + shift), side, {
            w: style.w[0] + rand(t * 20 + i) * style.w[1],
            h: style.h[0] + rand(t * 30 + i) * style.h[1],
            d: style.d[0] + rand(t * 15 + i) * style.d[1],
            offset: style.offset + rand(i + 4) * 3,
            color: style.color,
            glow: style.glow,
            cool: style.cool || (style.mixed && rand(t * 51 + i) > 0.5)
        });
    }
}

function placeOnRoad(group, t, sideSign, offset, yaw = 0) {
    const { p, side, tangent } = frameAt(t);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.position.copy(p).addScaledVector(side, sideSign * offset);
    group.position.y = p.y;
    group.rotation.y = Math.atan2(flat.x, flat.z) + yaw;
    scene.add(group);
}

function fillCity(a, b, every, startPad = 1.1, endPad = 1.1, city = '') {
    const t0 = typeof a === 'number' ? a : tOf[a];
    const t1 = typeof b === 'number' ? b : tOf[b];
    let i = 0;
    for (let t = t0 + every * startPad; t < t1 - every * endPad; t += every) {
        const n = i + Math.round(t0 * 4000);
        for (const side of city ? [1, -1] : [i % 2 === 0 ? 1 : -1]) {
            addBuilding(t, side, {
                w: 10 + rand(n + side) * 5,
                h: 13 + rand(n + 2 + side) * 20,
                d: 9 + rand(n + 4 + side) * 4,
                offset: 16 + rand(n + 6 + side) * 3,
                cool: rand(n + 8 + side) > (city ? 0.85 : 0.6),
                city
            });
        }
        i++;
    }
}

// Open road: stands of trees, now and then a gas station or a town water tower.
function fillShoulders(a, b, every, startPad = 0.7, endPad = 0.4) {
    const kinds = ['trees', 'gas', 'trees', 'tower', 'trees'];
    let i = Math.round(tOf[a] * 100);
    for (let t = tOf[a] + every * startPad; t < tOf[b] - every * endPad; t += every) {
        const side = i % 2 === 0 ? 1 : -1;
        const kind = kinds[i % kinds.length];
        if (kind === 'trees') {
            for (let j = 0; j < 4; j++) addGrove(t + j * 0.0022, j % 2 ? side : -side, i * 7 + j);
        } else if (isClear(t, side) && lotFree(t, side, 14)) {
            addLandmark(LM.wayside(t * 100, kind), t, side, kind === 'tower' ? 24 : 17, 0.25);
        }
        i++;
    }
}

function addGrove(t, side, seed) {
    if (!isClear(t, side) || !lotFree(t, side, 5)) return;
    addLandmark(LM.streetTree(seed % 11), t, side, 12 + rand(seed) * 9, rand(seed * 3) * 6, 1.3 + rand(seed * 5) * 0.8);
}

function addCzechStop(t, side) {
    addLandmark(Stops.czechStop(), t, side, 27, 0.62);
    for (let i = 0; i < 12; i++) addGrove(t - 0.018 + i * 0.0032, i < 5 && i % 2 ? side : -side, i * 5 + 3);
}

// Pitt Street Bridge, Mount Pleasant: marsh on both sides, the harbor bridge beyond.
function addPittStreet() {
    const sample = (d) => {
        const { p, tangent, side } = frameAt(PITT + d / UNIT);
        return { p, side, flat: new THREE.Vector3(tangent.x, 0, tangent.z).normalize() };
    };
    scene.add(Stops.marsh(sample, PITT_LENGTH, (material, amount) => reflection.wet(material, amount)));
    addLandmark(Stops.golfCart(), PITT + 38 / UNIT, 1, 7.1, -Math.PI / 2 + 0.1, 1.3);
    addPalmettoRow(PITT + 0.003, 0.0062, 7);

    const far = [[Stops.ravenelBridge(), 235, 175, -0.5], [Stops.lighthouse(), 215, -120, 0]];
    const { p, side, flat } = sample(0);
    for (const [object, ahead, across, turn] of far) {
        object.position.copy(p).addScaledVector(flat, ahead).addScaledVector(side, across).setY(0);
        object.rotation.y = Math.atan2(flat.x, flat.z) + turn;
        scene.add(object);
        horizons.push({ object, from: tOf.charleston - 0.06, to: tOf.charleston - 0.02, gone: PITT + 0.05 });
    }
}

const PLACES = {
    school: { w: 16, d: 11, offset: 17, h: 15, turn: 0.75, body: () => LM.dallasHall() },
    cityhall: { w: 16, d: 11, offset: 18, h: 16, turn: 0.55, body: () => LM.cityHall() },
    garage: { w: 9, d: 7, offset: 13, h: 7, turn: 0.45, signW: 4.6, body: () => LM.garage() },
    small: { w: 6.6, d: 5.4, offset: 11.5, h: 7.4, turn: 0.35, signW: 3.6, body: () => LM.cafe(1) },
    ut: { w: 18, d: 12, offset: 18, h: 21, turn: 0, body: (n) => LM.officeTower(n, 18, 21, 12, 'deco', 0xff6a10) },
    anu: { w: 20, d: 12, offset: 20, h: 19, turn: 0, body: (n) => LM.officeTower(n, 20, 19, 12, 'glass', 0x7ad0ff) },
    landmark: { w: 17, d: 12, offset: 17, h: 30, turn: 0, body: (n) => LM.officeTower(n, 17, 30, 12, 'glass', 0xffc27a) },
    bank: { w: 15, d: 11, offset: 16, h: 26, turn: 0, body: (n) => LM.officeTower(n, 15, 26, 11, 'deco', 0xffd9a0) },
    work: { w: 15, d: 11, offset: 16, h: 22, turn: 0, body: (n) => LM.officeTower(n, 15, 22, 11, 'glass', [0x7ad0ff, 0x7affb0, 0xff8a5a][n % 3]) }
};

function addPlace(t, sideSign, label, accent, kind, logo) {
    const spec = PLACES[kind];
    lots.push({ t, side: sideSign, half: (spec.d + 5) / 2 / UNIT });
    const group = new THREE.Group();
    const body = spec.body(label.length);
    body.rotation.y = spec.turn ? faceRoad(sideSign, spec.turn) : 0;
    const lines = signLines(label);
    const longest = Math.max(...lines.map((line) => line.length));
    const art = logos[logo] && makeLogoSign(logos[logo]);
    const signW = art ? art.userData.width : spec.signW ?? (lines.length >= 3 ? 8.6 : longest > 16 ? 8.8 : lines.length === 2 ? 7.8 : 6.4);
    const sign = art || makeSign(label, signW, accent);
    const road = sideSign;
    sign.userData.road = road;
    sign.userData.half = signW / 2;
    sign.userData.ax = road * (spec.w / 2);
    sign.userData.ay = Math.max(5.6, Math.min(12, spec.h * 0.62));
    sign.userData.az = -(spec.d / 2) - 0.2;
    sign.position.set(sign.userData.ax + road * (signW / 2 + 0.4), sign.userData.ay, sign.userData.az);
    group.add(body, sign);
    placeSigns.push(sign);
    placeOnRoad(group, t, sideSign, spec.offset);
    sign.userData.t = t;
    return sign;
}

function addTrees(t0, t1, every, seed) {
    let i = 0;
    for (let t = t0; t < t1; t += every) {
        for (const side of [1, -1]) {
            if (rand(seed + i) > 0.25 && isClear(t, side)) addLandmark(LM.streetTree(seed + (i % 6)), t + rand(i) * 0.001, side, 7.9, rand(i) * 6, 0.95 + rand(i * 3) * 0.4);
            i++;
        }
    }
}

// Grove Street, the last stretch before the harbor.
function addGroveStreet(t) {
    addLandmark(Grove.friendsBuilding(), t + 0.0045, 1, 15.6, 0.16);
    const row = (at, side, count, seed) => addLandmark(Grove.townhouses(count, seed), at, side, 17.2);
    row(t + 0.0165, 1, 6, 1);
    row(t + 0.0165, -1, 8, 2);
    for (let i = 0; i < 9; i++) for (const side of [1, -1]) {
        const at = t - 0.0065 + i * 0.0041 + (side > 0 ? 0 : 0.002);
        if (side > 0 && i > 0 && i < 4) continue; // keep the corner building in view
        addLandmark(Grove.groveTree(i * 5 + side + 3), at, side, 9.3, rand(i) * 6, 0.95 + rand(i * 3 + side) * 0.2);
    }
    addLandmark(Grove.groveTree(77), t + 0.0083, 1, 9.3, 1, 0.8);
    for (let i = 0; i < 14; i++) for (const side of [1, -1]) {
        const at = t - 0.003 + i * 0.0021;
        if (side > 0 && at < t + 0.006) continue; // the cafe's corner
        const { p, side: across } = frameAt(at);
        const spot = p.clone().addScaledVector(across, side * 7.25);
        if (rand(i * 7 + side) < 0.18 || lampHeads.some((l) => Math.hypot(l.x - spot.x, l.z - spot.z) < 4.2)) continue;
        addLandmark(Grove.parkedCar(i * 2 + side + 5), at, side, 7.25, -side * Math.PI / 2 + (rand(i) - 0.5) * 0.03);
    }
}

function addNewYork(t) {
    addLandmark(LM.barPisellino(), t - 0.047, 1, 12.5, 0.72);
    addLandmark(LM.flatiron(), t - 0.041, -1, 15, 0.95);
    addLandmark(LM.empireState(), t - 0.022, -1, 25, 0);
    addLandmark(LM.chrysler(), t - 0.015, 1, 24, 0);
    fillCity(t - 0.078, t + 0.012, 0.0056, 0, 0, 'nyc');
    let n = 0;
    for (const side of [1, -1]) {
        for (let row = 0; row < 3; row++) {
            for (let i = 0; i < 12; i++) {
                const at = t - 0.078 + (i / 11) * 0.092 + row * 0.003;
                const height = (row === 0 ? 38 : 56) + rand(n * 4.1 + 1) * (row === 1 ? 74 : 40);
                const style = ['deco', 'glass', 'brick', 'deco', 'condo', 'glass'][n % 6];
                const group = LM.cityBuilding(n * 3.7 + 1, 12 + rand(n) * 6, height, 11 + rand(n + 5) * 5, { style, city: 'nyc' });
                placeOnRoad(group, at, side, 46 + row * 20 + rand(n * 1.7 + 3) * 6);
                n++;
            }
        }
    }
}

const sculptures = LM.loadSculptures('./drive-sculptures.bin?v=1');

// The road ends at the harbor; she stands across the water.
function addHarbor() {
    const edgeT = tOf.liberty - 0.0035;
    const { p, tangent } = frameAt(edgeT);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    const yaw = Math.atan2(flat.x, flat.z);
    const put = (object, ahead, across, turn = Math.PI) => {
        object.position.copy(p).addScaledVector(flat, ahead);
        object.position.x += -flat.z * across;
        object.position.z += flat.x * across;
        object.position.y = 0;
        object.rotation.y = yaw + turn;
        scene.add(object);
        return object;
    };
    put(LM.harborEdge(60), 0.6, 0);
    for (const hand of [1, -1]) put(hudsonWalk(hand), 0.6, 0).userData.from = tOf.newyork - 0.09;
    const water = new THREE.Mesh(
        new THREE.PlaneGeometry(2600, 1500).rotateX(-Math.PI / 2),
        reflection.wet(new THREE.MeshStandardMaterial({ color: 0x0a1c2a, roughness: 0.95, metalness: 0 }), 2)
    );
    water.name = 'ground';
    put(water, 751, 0).position.y = -0.03;

    const base = put(LM.libertyBase(), 128, 0);
    base.scale.setScalar(0.92);
    const flood = new THREE.PointLight(0xffe8c8, 2600, 90, 1.7);
    put(flood, 92, 12).position.y = 34;
    // A tall screen only sees a narrow strip of river, so the boat sits farther out there.
    const [ahead, across] = innerWidth < innerHeight ? [62, 9.5] : [33, 17];
    put(partyBoat(), ahead, across, Math.PI / 2 + 0.3);
    put(jerseyShore(), 600, 0);
    put(LM.farSkyline(210, 26, 620), 640, -420);
    put(LM.farSkyline(260, 20, 520), 650, 330);
    put(LM.farSkyline(285, 12, 420), 670, 860);

    sculptures.then(({ liberty }) => {
        const statue = put(LM.libertyStatue(liberty), 128, 0);
        statue.scale.setScalar(0.92);
        statue.position.y = 30 * 0.92;
        needsRender = true;
    });
}

function addKangarooMob(t) {
    const spots = [
        [t - 0.014, 1, 8.8, 1.2], [t - 0.0125, 1, 10.6, 0.3], [t - 0.006, 1, 10.4, 2.0], [t + 0.004, -1, 8.9, 0.8],
        [t + 0.0052, -1, 10.8, 2.4], [t + 0.012, 1, 9.3, 0.6], [t + 0.02, -1, 10.6, 1.4]
    ];
    sculptures.then(({ kangaroo }) => {
        const geometry = LM.kangarooGeometry(kangaroo);
        const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0x3a2618, emissiveIntensity: 0.6 });
        spots.forEach(([at, side, offset, turn], i) => {
            const roo = new THREE.Mesh(geometry, fur);
            roo.castShadow = true;
            addLandmark(roo, at, side, offset, turn - 0.8, 1.05 + rand(i) * 0.4);
        });
        needsRender = true;
    });
}

function addMountains(t) {
    const { p, tangent } = frameAt(t);
    const heading = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    const side = new THREE.Vector3(-heading.z, 0, heading.x);
    const path = [];
    for (let at = t - 0.11; at <= t + 0.14; at += 0.004) {
        const q = frameAt(at).p.clone().sub(p);
        path.push({ along: q.dot(heading), across: q.dot(side) });
    }
    horizons.push({ object: scene.add(rockies({ origin: p, heading, side, path })).children.at(-1), from: t - 0.112, to: t - 0.07, gone: t + 0.16 });
    const range = frontRange();
    range.rotation.y = Math.atan2(-heading.x, -heading.z);
    scene.add(range);
    horizons.push({ object: range, from: t - 0.112, to: t - 0.07, gone: t + 0.085, ahead: heading.clone().multiplyScalar(430) });
}

function addPalmettoRow(start, step, count) {
    for (let i = 0; i < count; i++) {
        const seed = i + Math.round(start * 900);
        addLandmark(Stops.palmetto(seed), start + i * step, i % 2 ? -1 : 1, 9.7 + rand(seed) * 1.3, rand(seed * 7) * 6, 0.9 + rand(seed * 5) * 0.35);
    }
}

function paintStar(g, cx, cy, radius, points) {
    g.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const arm = i % 2 === 0 ? radius : radius * 0.42;
        const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(angle) * arm;
        const y = cy + Math.sin(angle) * arm;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
}

function australiaFlag() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#012169';
    g.fillRect(0, 0, 512, 256);
    const s = 128;
    g.fillStyle = '#012169';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(s, s);
    g.moveTo(s, 0);
    g.lineTo(0, s);
    g.stroke();
    g.strokeStyle = '#c8102e';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(s, s);
    g.moveTo(s, 0);
    g.lineTo(0, s);
    g.stroke();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 36;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.stroke();
    g.strokeStyle = '#c8102e';
    g.lineWidth = 18;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.stroke();
    g.fillStyle = '#ffffff';
    paintStar(g, 64, 192, 32, 7);
    paintStar(g, 360, 48, 13, 7);
    paintStar(g, 292, 108, 15, 7);
    paintStar(g, 430, 118, 14, 7);
    paintStar(g, 368, 188, 17, 7);
    paintStar(g, 408, 152, 8, 5);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

let gumBarkTex = null;
let gumLeafTex = null;
let gumLeafGeo = null;
let gumBarkMat = null;
let gumLeafMat = null;
let gumLeafPale = null;

function gumBark() {
    if (gumBarkTex) return gumBarkTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#e7dcc8';
    g.fillRect(0, 0, 256, 512);
    const patches = ['#f4eee4', '#d8c4a8', '#c4a88a', '#b9967c', '#8f7360', '#efe4d4', '#a9846c'];
    for (let i = 0; i < 90; i++) {
        g.globalAlpha = 0.35 + rand(i + 4) * 0.45;
        g.fillStyle = patches[Math.floor(rand(i + 11) * patches.length)];
        g.beginPath();
        g.ellipse(
            rand(i + 1) * 256,
            rand(i + 2) * 512,
            10 + rand(i + 3) * 36,
            28 + rand(i + 5) * 80,
            (rand(i + 6) - 0.5) * 0.5,
            0,
            Math.PI * 2
        );
        g.fill();
    }
    g.globalAlpha = 1;
    for (let x = 2; x < 256; x += 4) {
        g.strokeStyle = rand(x * 1.7) > 0.55 ? 'rgba(92,68,48,0.18)' : 'rgba(255,248,236,0.16)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 6, 140, x - 8, 320, x + 3, 512);
        g.stroke();
    }
    gumBarkTex = new THREE.CanvasTexture(c);
    gumBarkTex.colorSpace = THREE.SRGBColorSpace;
    gumBarkTex.wrapS = THREE.RepeatWrapping;
    gumBarkTex.wrapT = THREE.RepeatWrapping;
    gumBarkTex.anisotropy = 8;
    return gumBarkTex;
}

function gumLeafMap() {
    if (gumLeafTex) return gumLeafTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d');
    const shade = g.createLinearGradient(0, 0, 0, 512);
    shade.addColorStop(0, '#7d9a62');
    shade.addColorStop(0.4, '#4f6b3c');
    shade.addColorStop(1, '#314828');
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(68, 4);
    g.bezierCurveTo(112, 70, 120, 210, 58, 504);
    g.bezierCurveTo(46, 340, 28, 120, 54, 16);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(28, 42, 20, 0.65)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(62, 14);
    g.bezierCurveTo(92, 120, 96, 280, 56, 496);
    g.stroke();
    for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const y = 40 + t * 420;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(70 - t * 8, y);
        g.lineTo(96 - t * 20, y + 18);
        g.moveTo(70 - t * 8, y);
        g.lineTo(42 + t * 6, y + 16);
        g.stroke();
    }
    gumLeafTex = new THREE.CanvasTexture(c);
    gumLeafTex.colorSpace = THREE.SRGBColorSpace;
    gumLeafTex.anisotropy = 8;
    return gumLeafTex;
}

function gumMaterials() {
    if (gumBarkMat) return;
    gumBarkMat = new THREE.MeshStandardMaterial({
        map: gumBark(),
        color: 0x8c867c,
        roughness: 0.78,
        metalness: 0.02
    });
    const leaf = gumLeafMap();
    gumLeafMat = new THREE.MeshStandardMaterial({
        map: leaf,
        color: 0x9aa088,
        transparent: true,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
        roughness: 0.72
    });
    gumLeafPale = gumLeafMat.clone();
    gumLeafPale.color.set(0xc9d2b4);
    gumLeafGeo = new THREE.PlaneGeometry(0.16, 0.42);
}

function makeGum(height, seed) {
    gumMaterials();
    const tree = new THREE.Group();
    const trunkH = height * 0.56;
    const profile = [];
    for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const flare = (1 - t) ** 2;
        const swell = Math.sin(t * 11 + seed) * height * 0.0035;
        const radius = height * (0.018 + flare * 0.02) + swell;
        profile.push(new THREE.Vector2(Math.max(0.035, radius), t * trunkH));
    }
    const trunk = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), gumBarkMat);
    trunk.rotation.z = (rand(seed) - 0.5) * 0.1;
    trunk.rotation.x = (rand(seed + 1) - 0.5) * 0.06;
    tree.add(trunk);
    for (let i = 0; i < 5; i++) {
        const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(height * 0.035, height * 0.22), gumBarkMat);
        const y = trunkH * (0.25 + rand(seed + i) * 0.45);
        const ang = rand(seed + i * 2) * Math.PI * 2;
        const r = height * 0.03;
        ribbon.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        ribbon.rotation.y = ang;
        ribbon.rotation.z = (rand(seed + i * 3) - 0.5) * 0.4;
        tree.add(ribbon);
    }
    for (let b = 0; b < 6; b++) {
        const yaw = (b / 6) * Math.PI * 2 + rand(seed + b) * 0.5;
        const length = height * (0.2 + rand(seed + b * 5) * 0.08);
        const startH = trunkH * (0.58 + rand(seed + b * 7) * 0.34);
        const origin = new THREE.Vector3(Math.sin(trunk.rotation.z) * startH * 0.06, startH, 0);
        const pts = [];
        for (let i = 0; i <= 7; i++) {
            const t = i / 7;
            const out = t * length;
            const rise = Math.sin(t * Math.PI * 0.9) * length * 0.28;
            const droop = t * t * length * 0.18;
            pts.push(new THREE.Vector3(
                origin.x + Math.cos(yaw) * out,
                origin.y + rise - droop,
                origin.z + Math.sin(yaw) * out
            ));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const limb = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 8, Math.max(0.02, height * 0.008), 5, false),
            gumBarkMat
        );
        tree.add(limb);
        for (let n = 0; n < 16; n++) {
            const t = 0.35 + rand(seed + b * 20 + n) * 0.65;
            const p = curve.getPoint(t);
            const leaf = new THREE.Mesh(gumLeafGeo, n % 5 === 0 ? gumLeafPale : gumLeafMat);
            const hang = height * (0.012 + rand(seed + n * 3 + b) * 0.055);
            leaf.position.set(
                p.x + (rand(seed + n + 8) - 0.5) * height * 0.04,
                p.y - hang,
                p.z + (rand(seed + n + 9) - 0.5) * height * 0.04
            );
            leaf.scale.setScalar((height / 8.2) * (0.7 + rand(seed + n) * 0.6));
            leaf.rotation.y = rand(seed + n * 4) * Math.PI * 2;
            leaf.rotation.z = (rand(seed + n * 5) - 0.5) * 0.7;
            leaf.rotation.x = (rand(seed + n * 6) - 0.5) * 0.4;
            tree.add(leaf);
        }
    }
    return tree;
}

function addUluru(t) {
    const { p, tangent, side } = frameAt(t);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    const rock = uluru();
    rock.position.copy(p).addScaledVector(flat, 175).addScaledVector(side, 195);
    rock.position.y = 0;
    rock.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI / 2 + 0.3;
    scene.add(rock);
    horizons.push({ object: rock, from: t - 0.059, to: t - 0.027, gone: t + 0.064 });
}

function addGumCourt(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const lawn = new THREE.Mesh(
        new THREE.CircleGeometry(5.4, 28),
        new THREE.MeshStandardMaterial({ color: 0x6d7a40, roughness: 0.96 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = 0.05;
    group.add(lawn);
    for (const [x, z, height, seed] of [[-1.5, 0.6, 9.2, 2.2], [0.4, -1.7, 7.4, 6.4], [1.1, 1.6, 8.3, 11.1]]) {
        const gum = makeGum(height, seed);
        gum.position.set(x, 0, z);
        gum.rotation.y = seed;
        group.add(gum);
    }
    const steel = new THREE.MeshStandardMaterial({ color: 0xc5ccd2, metalness: 0.72, roughness: 0.28 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 7.4, 8), steel);
    pole.position.set(2.6, 3.7, -0.6);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), steel);
    finial.position.set(2.6, 7.45, -0.6);
    const flagTex = australiaFlag();
    const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.7),
        new THREE.MeshStandardMaterial({
            map: flagTex,
            emissiveMap: flagTex,
            emissive: 0xffffff,
            emissiveIntensity: 0.55,
            roughness: 0.55,
            side: THREE.DoubleSide
        })
    );
    flag.position.set(4.35, 6.35, -0.6);
    group.add(pole, finial, flag);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.position.copy(p).addScaledVector(side, sideSign * 6.2).addScaledVector(flat, -8);
    group.position.y = p.y;
    group.rotation.y = Math.atan2(flat.x, flat.z);
    if (sideSign < 0) group.scale.x = -1;
    scene.add(group);
}

const lampHeads = [];

function addStreetlight(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.75, roughness: 0.32 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 6.4, 8), metal);
    pole.position.y = 3.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.05), metal);
    arm.position.set(sideSign * 0.7, 6.35, 0);
    const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.07, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xfff1d4, emissive: 0xffc56a, emissiveIntensity: 2.2 })
    );
    head.position.set(sideSign * 1.35, 6.28, 0);
    group.add(pole, arm, head);
    const pos = p.clone().addScaledVector(side, sideSign * 6.4);
    group.position.set(pos.x, p.y, pos.z);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
    lampHeads.push(new THREE.Vector3(pos.x, p.y + 6.22, pos.z).addScaledVector(side, -sideSign * 1.35));
}

function lightsBetween(a, b, every, endPad = 0) {
    const t0 = tOf[a];
    const t1 = tOf[b] - endPad;
    const count = Math.max(3, Math.round((t1 - t0) / every));
    for (let i = 1; i < count; i++) addStreetlight(t0 + (t1 - t0) * (i / count), i % 2 === 0 ? 1 : -1);
}

const logos = Object.fromEntries(await Promise.all(Object.entries(LOGOS).map(async ([name, spec]) => [name, await loadLogo(spec)])));
const placeSigns = [];
const storySigns = {}; // the sign that carries each story's plus
// Landscapes too big for the merged scenery. Each rises over the horizon as its city nears and sinks after.
const horizons = [];

function buildWorld() {
    const soil = document.createElement('canvas');
    soil.width = soil.height = 256;
    const sg = soil.getContext('2d');
    sg.fillStyle = '#1a1612';
    sg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
        const v = 18 + Math.floor(rand(i * 4.2) * 28);
        sg.fillStyle = `rgb(${v + 8},${v + 2},${v})`;
        sg.fillRect(rand(i * 4.2 + 1) * 256, rand(i * 4.2 + 2) * 256, rand(i) > 0.8 ? 3 : 1, 1);
    }
    const soilMap = new THREE.CanvasTexture(soil);
    soilMap.colorSpace = THREE.SRGBColorSpace;
    soilMap.wrapS = THREE.RepeatWrapping;
    soilMap.wrapT = THREE.RepeatWrapping;
    soilMap.repeat.set(420, 420);
    soilMap.anisotropy = 4;
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(12000, 12000),
        new THREE.MeshStandardMaterial({ map: soilMap, roughness: 0.96, metalness: 0.0, color: 0x8a7a68 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.name = 'ground';
    ground.receiveShadow = true;
    scene.add(ground);

    scene.add(createSky());
    buildRoad();
    buildVerge();

    const dallas = { count: 6, step: 0.004, w: [12, 6], h: [8, 16], d: [10, 4], offset: 16, color: 0x2a2420, glow: 0.32, mixed: true };
    const austin = { count: 6, step: 0.004, w: [11, 5], h: [16, 36], d: [11, 4], offset: 16, color: 0x161820, glow: 0.5, mixed: true };
    const denver = { count: 5, step: 0.004, w: [10, 5], h: [12, 28], d: [10, 4], offset: 17, color: 0x1c2630, glow: 0.4, cool: true };
    storySigns.smu = addPlace(tOf.smu + 0.014, -1, 'SMU', '#f2d7b5', 'school', 'smu');
    storySigns.council = addPlace(tOf.council, 1, 'Dallas City Council', '#f4efe4', 'cityhall', 'dallas');
    storySigns.hodges = addPlace(tOf.hodges, -1, 'Hodges Capital Management', '#f7f1e4', 'bank', 'hodges');
    storySigns.ut = addPlace(tOf['ut-1'], -1, 'University of Texas at Austin', '#ffb060', 'ut', 'longhorn');
    storySigns.anu = addPlace(tOf.anu, 1, 'The Australian National University', '#d5f6ff', 'anu', 'anu');
    addPlace(tOf['ut-2'] + 0.02, 1, 'University of Texas at Austin', '#ffb060', 'ut', 'ut');
    storySigns.org = addPlace(tOf.org + 0.012, -1, 'Owner Resource Group', '#fff7ef', 'bank', 'org');
    storySigns.amd = addPlace(tOf.amd, 1, 'AMD', '#d9f6ff', 'work', 'amd');
    storySigns.allegro = addPlace(tOf.allegro, 1, 'ALLEGRO', '#f7f1e4', 'landmark');
    storySigns.startup = addPlace(tOf.startup + 0.012, 1, 'STARTUP', '#f7f1e4', 'garage');
    storySigns.ghx = addPlace(tOf.ghx, -1, 'GHX', '#c8f5d4', 'work', 'ghx');
    storySigns.cake = addPlace(tOf.cake, 1, 'CAKE', '#fff7ef', 'small');
    storySigns.imo = addPlace(tOf.imo, -1, 'IMO HEALTH', '#d9f6ff', 'work', 'imo');
    addCzechStop(CZECH, -1);
    addCzechStop(CZECH_BACK, 1);
    addLandmark(Stops.guideSign([['West', '1'], ['Austin', '102']], 'EXIT 353'), tOf.hodges + 0.013, 1, 9.6, 1.35);
    addLandmark(Stops.guideSign([['West', '1'], ['Dallas', '78']], 'EXIT 353'), tOf.amd + 0.012, 1, 9.6, 1.35);
    addBlock(tOf['dallas-1'], dallas);
    addLandmark(LM.reunionTower(), tOf['dallas-1'], 1, 15);
    addBlock(tOf['austin-1'], austin);
    addLandmark(LM.texasCapitol(), tOf['austin-1'] + 0.014, 1, 36, 1.2);
    addLandmark(LM.utTower(), tOf['ut-1'] + 0.004, 1, 27, 0.9);
    addBlock(tOf['ut-2'], austin);
    addBlock(tOf['dallas-2'], dallas);
    addLandmark(LM.reunionTower(), tOf['dallas-2'] - 0.02, -1, 15);
    addLandmark(iceHouse(logos.katy), tOf.allegro, -1, 10.6);
    addBlock(tOf.denver, denver);
    addMountains(tOf.denver);
    addLandmark(LM.brewery(), tOf.denver - 0.032, -1, 18, 0.35);
    addLandmark(LM.cashRegister(), tOf.denver + 0.006, 1, 19, 0.2);
    addLandmark(Stops.ponPon(), tOf.denver - 0.017, 1, 13.5, 0.75);
    for (const [shift, side, seed] of [[-0.003, 1, 1], [-0.003, -1, 2], [-0.017, 1, 3], [-0.017, -1, 4], [0.026, 1, 5]]) {
        addLandmark(LM.rainbowRow(6, seed), tOf.charleston + shift, side, 15.5);
    }
    addLandmark(LM.steepleChurch(), tOf.charleston + 0.013, 1, 16, 0.85);
    addLandmark(LM.steepleChurch(), tOf.charleston + 0.025, -1, 17, 0.7, 0.85);
    addLandmark(commodore(), COMMODORE, -1, 14, 0.3);
    addPalmettoRow(tOf.charleston - 0.044, 0.0065, 5);
    addPittStreet();
    addLandmark(Stops.cloakRoom(), tOf['austin-2'] - 0.002, -1, 16.5, 0.75);
    addBlock(tOf['austin-2'], austin);
    addLandmark(LM.texasCapitol(), tOf['austin-2'] - 0.012, -1, 40, 1.2);
    addLandmark(LM.frostTower(), tOf['austin-owl'], 1, 19, 0.45);
    addLandmark(LM.sailTower(), tOf['austin-sail'], -1, 19, 0.75);
    addLandmark(LM.jengaTower(), tOf['austin-jenga'], 1, 18, 0.25);
    fillCity('austin-2', 'austin-owl', 0.0055, 1.6, 1.5);
    fillCity('austin-owl', 'cake', 0.0055, 1.5, 1.3);
    fillCity('cake', 'austin-sail', 0.0055, 1.3, 1.5);
    fillCity('austin-sail', 'imo', 0.0055, 1.5, 1.3);
    fillCity('imo', 'austin-jenga', 0.0055, 1.3, 1.5);
    fillCity('austin-jenga', 'austin-out', 0.0055, 1.5, 0.8);
    addNewYork(tOf.newyork);
    addHarbor();
    const downtowns = [['smu', 'hodges'], ['austin-1', 'ut-1'], ['ut-2', 'amd'], ['allegro', tOf.allegro + 0.021]];
    for (const [a, b] of downtowns) fillCity(a, b, 0.0048, 0.6, 0.3);
    addTrees(tOf['austin-1'] - 0.01, tOf['ut-1'] + 0.01, 0.0075, 5);
    addTrees(tOf['dallas-1'] - 0.012, tOf.hodges, 0.009, 9);
    addTrees(tOf['austin-2'] + 0.004, tOf['austin-out'], 0.0085, 23);
    addTrees(tOf.newyork - 0.075, tOf.newyork + 0.03, 0.0065, 40);

    for (const [label, key] of [['DALLAS', 'dallas-1'], ['AUSTIN', 'austin-1'], ['DALLAS', 'dallas-2'], ['DENVER', 'denver'], ['CHARLESTON', 'charleston'], ['AUSTIN', 'austin-2'], ['NEW YORK', 'newyork']]) {
        storySigns[key] = addSign(label, cityLimit[key] ?? tOf[key], 8.4, label.length > 8 ? 12 : 9, '#f4efe6');
    }
    addGumCourt(tOf.anu, 1);
    addKangarooMob(tOf.anu);
    addUluru(tOf.anu);

    fillShoulders('allegro', 'denver', 0.014, 0.7, 2.8);
    fillShoulders('ghx', 'charleston', 0.016, 0.7, 3.4);
    fillShoulders('austin-out', 'newyork', 0.016, 0.8, 5.2);
    lightsBetween('hodges', 'austin-1', 0.008);
    lightsBetween('ut-1', 'ut-2', 0.01);
    lightsBetween('amd', 'dallas-2', 0.008);
    lightsBetween('allegro', 'denver', 0.008);
    lightsBetween('ghx', 'charleston', 0.008);
    lightsBetween('charleston', 'austin-2', 0.008);
    lightsBetween('austin-2', 'austin-out', 0.008);
    lightsBetween('austin-out', 'newyork', 0.008);
    lightsBetween('newyork', 'liberty', 0.012, 0.025);
    for (const [a, b] of [['dallas-1', 'hodges'], ['austin-1', 'ut-1'], ['ut-2', 'amd'], ['dallas-2', 'allegro'], ['denver', 'ghx']]) {
        lightsBetween(a, b, 0.008);
    }
    fillBackground();
    addGroveStreet(tOf.newyork); // after the lamps, so nothing parks on one
}

function materialKey(material) {
    const parts = [];
    for (const key of Object.keys(material).sort()) {
        if (key === 'uuid' || key === '_listeners' || key === 'version' || key === 'name') continue;
        const value = material[key];
        if (value && value.isTexture) parts.push(`${key}:${value.source.uuid}:${value.wrapS}:${value.wrapT}:${value.colorSpace}`);
        else if (value && value.isColor) parts.push(`${key}:${value.r},${value.g},${value.b}`);
        else if (value && value.toArray) parts.push(`${key}:${value.toArray()}`);
        else if (typeof value === 'object' && value !== null) parts.push(`${key}:${JSON.stringify(value)}`);
        else parts.push(`${key}:${value}`);
    }
    return parts.join('|');
}

// Scenery never moves, so meshes that share a look are baked into one mesh per
// stretch of road. That is a few hundred draw calls instead of several thousand.
// Detailed places far down a straight road, left out until the car gets there: { object, from }.
const lateScenery = [];

function mergeScenery() {
    const chunk = 250;
    const batches = new Map();
    const center = new THREE.Vector3();
    scene.updateMatrixWorld(true);

    scene.traverse((mesh) => {
        const material = mesh.material;
        if (!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length || Array.isArray(material)) return;
        if (mesh.name === 'ground' || material.isShaderMaterial || (material.transparent && !material.alphaTest) || mesh.userData.sign) return;
        let from = 0;
        for (let o = mesh; o; o = o.parent) from = o.userData.from ?? from;
        for (let o = mesh; o; o = o.parent) if (o.name === 'sky' || !o.visible || horizons.some((h) => h.object === o)) return;
        mesh.geometry.computeBoundingSphere();
        if (mesh.geometry.boundingSphere.radius > chunk) return;

        const maps = Object.keys(material).filter((key) => material[key]?.isTexture && key !== 'envMap');
        for (const key of maps) material[key].updateMatrix();
        const uv = maps.length ? material[maps[0]].matrix : null;
        if (maps.some((key) => !material[key].matrix.equals(uv))) return;

        center.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
        const key = [
            Math.floor(center.z / chunk), mesh.castShadow, mesh.receiveShadow,
            Boolean(mesh.geometry.attributes.color), materialKey(material), from
        ].join('|');
        if (!batches.has(key)) batches.set(key, { material, maps, from, items: [] });
        batches.get(key).items.push({ mesh, uv });
    });

    for (const { material, maps, from, items } of batches.values()) {
        if (items.length < 2) {
            if (from) lateScenery.push({ object: items[0].mesh, from });
            continue;
        }
        const geometries = items.map(({ mesh, uv }) => {
            const geo = mesh.geometry.clone();
            geo.morphAttributes = {};
            geo.clearGroups();
            for (const name of Object.keys(geo.attributes)) {
                if (!['position', 'normal', 'uv', 'color'].includes(name)) geo.deleteAttribute(name);
            }
            const count = geo.attributes.position.count;
            if (!geo.attributes.normal) geo.computeVertexNormals();
            if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
            if (!geo.index) geo.setIndex(Array.from({ length: count }, (_, i) => i));
            if (uv) geo.attributes.uv.applyMatrix3(uv);
            geo.applyMatrix4(mesh.matrixWorld);
            if (mesh.matrixWorld.determinant() < 0) {
                const index = geo.index.array;
                for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
            }
            return geo;
        });
        const merged = mergeGeometries(geometries);
        if (!merged) continue;
        const shared = material.clone();
        shared.onBeforeCompile = material.onBeforeCompile; // clone() leaves this behind
        for (const key of maps) {
            shared[key] = material[key].clone();
            shared[key].offset.set(0, 0);
            shared[key].repeat.set(1, 1);
            shared[key].rotation = 0;
        }
        const batch = new THREE.Mesh(merged, shared);
        batch.castShadow = items[0].mesh.castShadow;
        batch.receiveShadow = items[0].mesh.receiveShadow;
        scene.add(batch);
        if (from) lateScenery.push({ object: batch, from });
        for (const { mesh } of items) mesh.removeFromParent();
    }
}

buildWorld();
mergeScenery();
const car = buildCar(carEnv);
scene.add(car);
const carShadow = car.userData.shadow;
scene.add(carShadow);
const sky = scene.getObjectByName('sky');
const moodAt = createMoods(tOf);
const snow = createSnow();
scene.add(snow);

lampHeads.sort((a, b) => b.z - a.z);
const lamps = createLamps(lampHeads);
scene.add(lamps.group);
// One real light follows the car from lamp to lamp.
const lampLight = new THREE.PointLight(0xffa85a, 0, 20, 1.6);
scene.add(lampLight);

const hiddenInReflection = [lamps.pools, snow, carShadow];
scene.traverse((o) => { if (o.name === 'ground') hiddenInReflection.push(o); });

const hemisphere = new THREE.HemisphereLight(0x1a2744, 0x1a100c, 1.4);
scene.add(hemisphere);
const moon = new THREE.DirectionalLight(0xb9ccf5, 0.9);
moon.position.set(-28, 48, 16);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.near = 8;
moon.shadow.camera.far = 160;
moon.shadow.camera.left = -28;
moon.shadow.camera.right = 28;
moon.shadow.camera.top = 28;
moon.shadow.camera.bottom = -28;
moon.shadow.bias = -0.0006;
moon.shadow.normalBias = 0.035;
scene.add(moon);
scene.add(moon.target);
// Low light from the horizon ahead, in the color of the city.
const cityGlow = new THREE.DirectionalLight(0xffb07a, 0.5);
scene.add(cityGlow);
scene.add(cityGlow.target);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.62, 0.9));
const finish = createFinish();
composer.addPass(finish);

const mobileQuery = window.matchMedia('(max-width: 800px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let quality = 1;
let needsRender = true;
let mirrorOn = true;

function resize() {
    measureCard();
    const pr = quality * Math.min(window.devicePixelRatio || 1, mobileQuery.matches ? 1.5 : 1.75);
    needsRender = true;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    // Edge smoothing is the costliest part of a frame. Dense screens need less of it.
    const samples = quality < 0.7 ? 0 : pr > 1.3 || quality < 1 ? 2 : 4;
    for (const buffer of [composer.renderTarget1, composer.renderTarget2]) {
        if (buffer.samples !== samples) {
            buffer.samples = samples;
            buffer.dispose();
        }
    }
    composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);
    const mirror = pr * (mobileQuery.matches ? 0.4 : 0.5);
    reflection.setSize(window.innerWidth * mirror, window.innerHeight * mirror);
    snow.material.uniforms.uScale.value = window.innerHeight * pr;
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
}

// The card takes the right side of a wide screen and the bottom of a narrow one.
// The view slides over by half of it so the car and the sign stay in the open part.
const cardEl = document.getElementById('story');
const sheetQuery = window.matchMedia('(max-width: 700px) and (orientation: portrait)');
const cardShift = { x: 0, y: 0 };

function measureCard() {
    if (!cardEl.offsetWidth) return;
    cardShift.x = sheetQuery.matches ? 0 : (window.innerWidth - cardEl.offsetLeft) / 2;
    cardShift.y = sheetQuery.matches ? cardEl.offsetHeight / 2 : 0;
}
resize();
window.addEventListener('resize', resize);
canvas.addEventListener('webglcontextrestored', () => { needsRender = true; });

function maxScroll() {
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function scrollY() {
    return Math.min(maxScroll(), Math.max(0, window.scrollY));
}

let wheelSpin = 0;
let smoothedSpeed = 0;
const ROUTE_START = 0.012;
const ROUTE_END = tOf.liberty - 0.008;
let lastT = ROUTE_START;
let lastNow = performance.now();
const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function aimPlaceSigns() {
    const cam = new THREE.Vector3();
    for (const sign of placeSigns) {
        const building = sign.parent;
        building.updateWorldMatrix(true, false);
        cam.copy(camera.position);
        building.worldToLocal(cam);
        const ax = sign.userData.ax;
        const ay = sign.userData.ay;
        const az = sign.userData.az;
        const road = sign.userData.road;
        const half = sign.userData.half;
        const dx = cam.x - ax;
        const dz = cam.z - az;
        const horiz = Math.hypot(dx, dz) || 1;
        let nx = dx / horiz;
        let nz = dz / horiz;
        if (nx * road < 0.35) {
            nx = road * 0.35;
            nz = (dz < 0 ? -1 : 1) * Math.sqrt(1 - nx * nx);
        }
        const clearance = half * Math.abs(nz) + 0.35;
        sign.position.set(ax + road * clearance, ay, az);
        sign.rotation.set(0, Math.atan2(nx, nz), 0);
    }
}

// What the license plate reads along the way.
const plateStops = [
    ['dallas-1', 2009, 'TEXAS'], ['council', 2010, 'TEXAS'], ['ut-1', 2011, 'TEXAS'], ['anu', 2012, 'CANBERRA'],
    ['ut-2', 2012, 'TEXAS'], ['amd', 2013, 'TEXAS'], ['dallas-2', 2014, 'TEXAS'], ['allegro', 2015, 'TEXAS'],
    ['denver', 2016, 'COLORADO'], ['startup', 2017, 'COLORADO'], ['charleston', 2019, 'S. CAROLINA'],
    ['austin-2', 2020, 'TEXAS'], ['cake', 2021, 'TEXAS'], ['imo', 2022, 'TEXAS'], ['austin-out', 2025, 'TEXAS'],
    ['newyork', 2026, 'NEW YORK'], ['liberty', 2027, 'NEW YORK']
].map(([key, year, place]) => ({ t: (cityLimit[key] ?? tOf[key]) - 0.012, year, place }));

function updatePlate(t) {
    let i = 0;
    while (i < plateStops.length - 1 && t >= plateStops[i + 1].t) i++;
    const here = plateStops[i];
    const next = plateStops[i + 1] || here;
    const f = next === here ? 0 : THREE.MathUtils.clamp((t - here.t) / (next.t - here.t), 0, 0.999);
    car.userData.plate.set(here.place, Math.floor(here.year + (next.year - here.year) * f));
}

function updateLook(t, p, tangent, time) {
    // Drawn once behind the loading screen, so the graphics card already has it later.
    const loading = !document.body.classList.contains('ready');
    for (const { object, from } of lateScenery) object.visible = loading || t > from;
    for (const { object, from, to, gone, ahead } of horizons) {
        const up = THREE.MathUtils.smoothstep(t, from, to) * (1 - THREE.MathUtils.smoothstep(t, gone - 0.024, gone));
        object.visible = up > 0.01 && t < gone;
        object.scale.y = Math.max(0.01, up);
        if (ahead) object.position.copy(p).addScaledVector(ahead, 1 + THREE.MathUtils.smoothstep(t, gone - 0.05, gone)).setY(-1);
    }
    const mood = moodAt(t);
    applySky(sky, mood, time);
    scene.fog.color.copy(mood.horizon).multiplyScalar(0.55).lerp(mood.mid, 0.25);
    scene.fog.density = mood.fog;
    hemisphere.color.copy(mood.mid).lerp(mood.horizon, 0.35);
    hemisphere.groundColor.copy(mood.glow).multiplyScalar(0.12);
    cityGlow.color.copy(mood.glow);
    cityGlow.intensity = 0.5 + mood.dawn * 0.5;
    cityGlow.position.set(p.x + 30, 16, p.z - 120);
    cityGlow.target.position.copy(p);
    cityGlow.target.updateMatrixWorld();
    reflection.uniforms.uWet.value = mirrorOn ? mood.wet : 0;
    snow.material.uniforms.uAmount.value = mood.snow;
    snow.material.uniforms.uTime.value = time;
    snow.visible = mood.snow > 0.01;
    finish.uniforms.uTint.value.copy(mood.mid);
    finish.uniforms.uTime.value = time;

    // Nearest lamps: six for reflections on the paint, one that lights the car.
    let first = 0;
    while (first < lampHeads.length && lampHeads[first].z > p.z + 26) first++;
    let nearest = null;
    let best = Infinity;
    car.userData.lamps.forEach((slot, i) => {
        const head = lampHeads[first + i];
        if (!head) {
            slot.set(0, 1e4, 0);
            return;
        }
        slot.copy(head);
        const d = Math.hypot(head.x - p.x, head.z - p.z);
        if (d < best) {
            best = d;
            nearest = head;
        }
    });
    if (nearest) lampLight.position.copy(nearest).setY(nearest.y - 0.3);
    lampLight.intensity = nearest ? 60 * (1 - THREE.MathUtils.smoothstep(best, 4, 10)) : 0;
    updatePlate(t);
}

// One quiet line per stop, there and gone as the building goes by.
const captions = [
    [tOf.smu - 0.007, 'SMU', '2009 \u2013 2010', 'smu'],
    [tOf.council - 0.007, 'Dallas City Council \u00b7 Intern', '2010', 'council'],
    [tOf.hodges - 0.007, 'Hodges Capital Management \u00b7 Intern', '2010', 'hodges'],
    [tOf['ut-1'] - 0.011, 'University of Texas at Austin', '2010 \u2013 2014', 'ut'],
    [tOf.anu - 0.012, 'Australian National University \u00b7 Study abroad', '2012', 'anu'],
    [tOf.org - 0.007, 'Owner Resource Group \u00b7 Intern', '2012 \u2013 2013', 'org'],
    [tOf.amd - 0.006, 'AMD \u00b7 Intern', '2013', 'amd'],
    [tOf.allegro - 0.012, 'Allegro \u00b7 Implementation', '2014 \u2013 2016', 'allegro'],
    [tOf.startup - 0.002, 'Startup attempt \u00b7 Founder', '2016 \u2013 2017', 'startup'],
    [tOf.ghx - 0.005, 'GHX \u00b7 Sales', '2017 \u2013 2021', 'ghx'],
    [tOf.cake - 0.011, 'Cake \u00b7 Business Development', '2021 \u2013 2022', 'cake'],
    [tOf.imo - 0.012, 'IMO Health \u00b7 Sales', '2022 \u2013 present', 'imo']
].map(([t, name, years, key]) => ({ t: t - 0.007, name, years, key }));
let captionShown = null;
let captionSince = 0;

let hinting = false;

function updateCaption(t, now) {
    if (hinting && (stop.story || t > ROUTE_START + 0.004)) {
        hinting = false;
        captionEl.classList.remove('on');
    }
    // It stays while the car lingers, so there is time to tap its plus.
    const near = captions.filter((c) => t > c.t && t < c.t + 0.018);
    const here = stop.story || stop.cruise ? null : near[near.length - 1];
    if (here && here !== captionShown) {
        captionShown = here;
        captionSince = now;
        captionText.textContent = `${here.name}  ${here.years}`;
        captionEl.classList.remove('hint');
        captionEl.classList.add('on', 'more');
    } else if (captionShown && !here && (stop.story || now - captionSince > 1300)) {
        captionEl.classList.remove('on');
        captionShown = null; // may show again on the way back
    }
}

let lean = 0;

function updateCar(t, speed, dt = 0) {
    const { p, tangent, side } = frameAt(t);
    const lane = laneAt(t);
    p.addScaledVector(side, lane);
    car.visible = true;
    car.position.copy(p);
    const steer = laneAt(t + 1 / UNIT) - laneAt(t - 1 / UNIT);
    const ahead = p.clone().add(tangent).addScaledVector(side, steer / 2);
    car.up.set(0, 1, 0);
    car.lookAt(ahead);
    carShadow.position.set(p.x, 0.05, p.z);
    carShadow.quaternion.copy(car.quaternion);
    const bend = frameAt(t + 14 / UNIT).tangent;
    const turn = tangent.z * bend.x - tangent.x * bend.z;
    const wantedLean = reducedMotion.matches ? 0 : THREE.MathUtils.clamp(turn * speed * 0.9, -0.09, 0.09);
    lean += (wantedLean - lean) * (1 - Math.exp(-dt * 5));
    car.rotateZ(lean);
    wheelSpin += (t - lastT) * UNIT / 0.34;
    for (const wheel of car.userData.wheels) wheel.rotation.x = wheelSpin;
    const boost = THREE.MathUtils.smoothstep(speed, 0.62, 0.94);
    const time = performance.now() / 1000;
    car.userData.flames.forEach((flame, index) => {
        const kick = boost * (0.85 + 0.15 * Math.sin(time * 45 + index * 1.9));
        flame.visible = kick > 0.03;
        flame.userData.uniforms.uKick.value = kick;
        flame.userData.uniforms.uTime.value = time + index;
    });
    finish.uniforms.uRush.value = reducedMotion.matches ? 0 : boost;

    // One always-on light stands in for the flames. Changing how many lights are
    // visible makes three.js recompile every shader, which froze the page.
    const blink = stop.gaze > 0.5 && (reducedMotion.matches || stop.clock % 0.9 < 0.45);
    car.userData.hazard.emissiveIntensity = blink ? 5 : 0;
    car.userData.tailGlow.color.setHex(blink ? 0xff7a10 : 0xff2208);
    car.userData.tailGlow.intensity = blink ? 5 : 1.3 + boost * 20;
    updateLook(t, p, tangent, time);

    const mobile = mobileQuery.matches;
    const back = mobile ? 6.8 : 5.8;
    const lift = mobile ? 2.7 : 2.15;
    // Sit on the line the car just drove, and drop back a little with speed.
    const trail = reducedMotion.matches ? 0 : speed * 2.4;
    const heading = frameAt(t - 3 / UNIT).tangent;
    camTarget.copy(p).addScaledVector(heading, -back - trail);
    camTarget.y += lift;
    lookTarget.copy(p).addScaledVector(tangent, mobile ? 13 : 16);
    lookTarget.y += mobile ? 1.7 : 1.35;
    // At the harbor the camera sinks behind the car and looks up at her.
    const finale = THREE.MathUtils.smoothstep(t, ROUTE_END - 0.016, ROUTE_END);
    lookTarget.y += finale * 2.9;
    camTarget.y -= finale * 0.55;
    if (stop.gaze > 0) gazeAtStop(p, tangent, mobile);
    if (look.yaw) {
        // Turn on the spot, like a head, and tip up a little toward the buildings.
        lookTarget.sub(camTarget).applyAxisAngle(UP, look.yaw);
        lookTarget.y += lookTarget.length() * 0.09 * Math.min(1, 1.35 * Math.sin(lookedAway() / 2));
        lookTarget.add(camTarget);
    }
    camera.position.copy(camTarget);
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget);
    camera.rotateZ(lean * 0.4);
    moon.position.set(p.x - 28, p.y + 48, p.z + 16);
    moon.target.position.copy(p);
    moon.target.updateMatrixWorld();
    aimPlaceSigns();
    const baseFov = mobile ? 70 : 52;
    const nextFov = baseFov + speed * 7 + boost * 9 - stop.gaze * (mobile ? 8 : 6) - stop.zoom;
    const shifted = Math.round(cardShift.x * stop.panel) || Math.round(cardShift.y * stop.panel);
    if (shifted) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.setViewOffset(w, h, cardShift.x * stop.panel, cardShift.y * stop.panel, w, h);
    } else if (camera.view?.enabled) {
        camera.clearViewOffset();
    }
    if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
    }
}

// Looking around. Dragging sideways turns the view off the road, and it stays there
// until the car drives on. Left is positive.
const look = { yaw: 0, goal: 0, rate: 0, home: false, pointer: null, x: 0, startX: 0, dragging: false };
const HOME_TURN = 0.9; // radians a second, at most, on the way back to the road

function lookPerPixel() {
    return 1.62 / (Math.min(window.innerWidth, 1000) * 0.72);
}

// All the way around, as many times as anyone likes.
function turnLook(by) {
    look.home = false;
    look.goal += by;
}

// How far the view is from straight ahead, 0 to PI, however many turns it took.
const lookedAway = () => Math.abs(Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw)));

window.addEventListener('pointerdown', (e) => {
    const onScrollbar = e.clientX >= document.documentElement.clientWidth;
    if (look.pointer !== null || !e.isPrimary || e.button || onScrollbar || e.target.closest?.('a, button, #story')) return;
    look.pointer = e.pointerId;
    look.startX = look.x = e.clientX;
});
window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== look.pointer) return;
    if (!look.dragging) {
        if (Math.abs(e.clientX - look.startX) < 6) return;
        look.dragging = true;
        look.x = e.clientX;
        look.goal = look.yaw;
        document.documentElement.classList.add('looking');
    }
    turnLook((e.clientX - look.x) * lookPerPixel());
    look.x = e.clientX;
});
// The browser cancels the pointer when a touch turns out to be a scroll.
for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (e) => {
        if (e.pointerId !== look.pointer) return;
        look.pointer = null;
        look.dragging = false;
        document.documentElement.classList.remove('looking');
    });
}
// Two fingers sideways on a trackpad.
window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5 || e.target.closest?.('#story')) return;
    turnLook(-e.deltaX * lookPerPixel() * 0.8);
}, { passive: true });
window.addEventListener('keydown', (e) => {
    if (stop.story || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft') turnLook(0.28);
    if (e.key === 'ArrowRight') turnLook(-0.28);
    if (e.key === 'Escape') look.home = true;
});

function updateGlance(dt) {
    if (look.home && !look.dragging) { // back the short way
        look.yaw -= Math.round(look.yaw / (2 * Math.PI)) * 2 * Math.PI;
        look.goal = 0;
    }
    const off = look.goal - look.yaw;
    if (!off && !look.rate) return false;
    if (reducedMotion.matches || (Math.abs(off) < 0.0008 && Math.abs(look.rate) < 0.004)) {
        look.yaw = look.goal;
        look.rate = 0;
        return true;
    }
    if (look.home) {
        const wanted = THREE.MathUtils.clamp(off * 2.2, -HOME_TURN, HOME_TURN);
        look.rate += (wanted - look.rate) * (1 - Math.exp(-dt * 6));
    } else {
        // Close behind the finger, then a short glide.
        look.rate = dt > 0 ? off * (1 - Math.exp(-dt * (look.dragging ? 16 : 7))) / dt : 0;
    }
    look.yaw += look.rate * dt;
    return true;
}

// Pulling over. Tapping a plus parks the car on the shoulder ahead of that place,
// turns the camera to its sign and opens the story card. Scrolling drives on.
const SHOULDER = 4.6; // meters right of the lane
const MERGE = 24; // meters of road it takes to pull over or back out
const stop = {
    story: null, // the open story
    cruise: null, // where the car is driving itself: { to, brake }
    velocity: 0, // meters a second, while cruising
    gaze: 0, // 0 camera on the road, 1 camera on the sign
    zoom: 0, // extra degrees, for a stop whose details are small
    yaw: 0, // how far the camera has turned from the road toward the sign
    turning: 0, // radians a second
    rise: 0, // slope of the view up to the sign
    panel: 0, // 0 full view, 1 view moved over for the card
    clock: 0,
    bays: [], // where the car is on the shoulder: { t, length } of road to pull over in
    settled: false, // scrolling has gone quiet since the stop began
    scrolled: 0,
    moved: 0,
    cutting: 0
};
const MAX_TURN = 0.5; // radians a second, so the view never whips around
const MAX_YAW = 0.8;
const TOP_SPEED = 85; // meters a second between stops
const LONG_HAUL = 450; // meters; further than any two neighbors, so skip the drive
const focus = new THREE.Vector3();
const cardParts = Object.fromEntries(['name', 'when', 'text', 'count', 'prev', 'next', 'close'].map((id) => [id, document.getElementById(`story-${id}`)]));

const places = stories.map((story, index) => {
    const sign = storySigns[story.key];
    // Signs beside the road turn to face the camera, so aim at where they turn, not at the sign.
    const at = new THREE.Vector3();
    if (sign.userData.road) {
        const { road, half, ax, ay, az } = sign.userData;
        sign.parent.updateWorldMatrix(true, false);
        sign.parent.localToWorld(at.set(ax + road * (half * 0.7 + 0.35), ay, az));
    } else {
        at.copy(sign.position);
    }
    if (story.key === 'startup') sign.parent.localToWorld(at.set(4.1, 5, -1.5)); // between the open garage and its sign
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'plus';
    button.setAttribute('aria-label', `Pull over: ${story.name}`);
    button.hidden = true;
    const place = { ...story, index, sign, at, t: sign.userData.t, button };
    // Stop short of the sign, and closer when it is a small one.
    place.park = place.t - (sign.geometry.parameters.width < 5 ? 15 : 26) / UNIT;
    button.addEventListener('click', () => pullOver(place));
    document.getElementById('pluses').append(button);
    return place;
});

captionEl.addEventListener('click', () => {
    const place = captionShown && places.find((p) => p.key === captionShown.key);
    if (place) pullOver(place);
});

function laneAt(t) {
    let lane = 0;
    for (const { t: at, length } of stop.bays) {
        // With little road left, pull over only part of the way rather than swerve.
        lane = Math.max(lane, length / MERGE * (1 - THREE.MathUtils.smoothstep(Math.abs(t - at) * UNIT, 0, length)));
    }
    return lane * SHOULDER;
}

function fillCard(place) {
    cardParts.name.textContent = place.name;
    cardParts.when.textContent = [place.role, place.years].filter(Boolean).join(' · ');
    cardParts.text.textContent = place.text;
    cardParts.count.textContent = `${place.index + 1} of ${places.length}`;
    cardParts.prev.disabled = place.index === 0;
    cardParts.next.disabled = place.index === places.length - 1;
    cardEl.scrollTop = 0;
}

function pullOver(place) {
    const first = !stop.story;
    stop.story = place;
    look.home = true;
    stop.settled = false;
    stop.scrolled = 0;
    stop.moved = performance.now();
    fillCard(place);
    cardEl.inert = false;
    cardEl.classList.add('on');
    measureCard();
    if (first) cardEl.focus({ preventScroll: true });

    const { park } = place;
    const now = stop.cruise ? stop.cruise.to : driveT;
    // Two places can share a stretch of curb: stay put and just look the other way.
    const parkedHere = !first && Math.abs(park - now) < 8 / UNIT;
    // Room to brake gently, and the last point from which the sign is still ahead.
    const speed = Math.max(0, stop.velocity);
    const room = Math.max(5, speed * 0.2 + speed * speed / 220);
    const to = Math.max(park, driveT + room / UNIT);
    if (parkedHere) {
        if (reducedMotion.matches) needsRender = true;
    } else if (reducedMotion.matches) {
        cutTo(park, park);
    } else if (to > place.t - 11 / UNIT || to - driveT > LONG_HAUL / UNIT) {
        cutTo(park - 34 / UNIT, park);
    } else {
        clearTimeout(stop.cutting);
        canvas.classList.remove('cut');
        startCruise(to);
        stop.bays = stop.bays.filter((bay) => Math.abs(bay.t - driveT) * UNIT < bay.length);
        stop.bays.push({ t: to, length: Math.min(MERGE, (to - driveT) * UNIT) });
    }
}

function startCruise(to) {
    const distance = Math.max(1, (to - driveT) * UNIT);
    stop.cruise = { to: Math.min(ROUTE_END, to), brake: Math.max(38, stop.velocity ** 2 / (1.7 * distance)) };
}

// Going back, skipping several stops, or tapping too late to stop: fade out and roll in again.
function cutTo(from, park) {
    clearTimeout(stop.cutting);
    stop.cruise = null;
    canvas.classList.add('cut');
    stop.cutting = setTimeout(() => {
        canvas.classList.remove('cut');
        if (!stop.story) return;
        driveT = lastT = target = Math.max(ROUTE_START, from);
        stop.velocity = smoothedSpeed = 0;
        stop.bays = [{ t: park, length: MERGE }];
        stop.gaze = from === park ? 1 : 0;
        stop.yaw = stop.turning = 0;
        if (from === park) syncPage();
        else startCruise(park);
        needsRender = true;
    }, 240);
}

function driveOn(byScrolling) {
    if (!stop.story) return;
    clearTimeout(stop.cutting);
    canvas.classList.remove('cut');
    const hadFocus = cardEl.contains(document.activeElement);
    stop.story = null;
    look.home = true;
    cardEl.classList.remove('on');
    cardEl.inert = true;
    if (hadFocus) document.activeElement.blur();
    stop.settled = false;
    stop.scrolled = 0;
    stop.moved = performance.now();
    if (reducedMotion.matches) {
        stop.cruise = null;
        stop.bays = [];
        target = driveT;
        if (!byScrolling) syncPage();
    } else if (byScrolling) {
        endCruise();
    } else {
        startCruise(driveT + (MERGE + 6) / UNIT);
    }
    needsRender = true;
}

function endCruise() {
    stop.cruise = null;
    stop.velocity = 0;
    target = driveT;
}

// Put the scrollbar where the car is. Nothing on the page moves.
function syncPage() {
    const y = (driveT - ROUTE_START) / ROUTE * maxScroll();
    if (Math.abs(y - scrollY()) > 1.5) window.scrollTo({ top: y, behavior: 'instant' });
    scrolling.y = scrollY();
    scrolling.rate = 0;
    scrolling.gesture = true;
}

// While the car drives itself or is parked, scrolling only asks to drive on. What
// is left of the flick that came before the tap doesn't count.
function watchScroll(now) {
    const y = scrollY();
    const moved = Math.abs(y - scrolling.y);
    scrolling.y = y;
    if (moved) {
        stop.moved = now;
        if (stop.settled) stop.scrolled += moved;
        if (stop.scrolled < (stop.story ? 30 : 4)) return;
        if (stop.story) driveOn(true);
        else endCruise();
    } else if (now - stop.moved > 160) {
        stop.scrolled = 0;
        if (!scrolling.touching) {
            stop.settled = true;
            if (!(stop.cruise && Math.abs(stop.cruise.to - driveT) * UNIT > 2) && !canvas.classList.contains('cut')) syncPage();
        }
    }
}

// How fast the car may go and still take the bends ahead at an easy turn.
function bendLimit(brake) {
    let limit = TOP_SPEED;
    let from = frameAt(driveT).tangent;
    for (let ahead = 0; ahead < 96; ahead += 8) {
        const next = frameAt(driveT + (ahead + 8) / UNIT).tangent;
        const corner = 8 * 0.55 / Math.max(0.001, from.angleTo(next));
        limit = Math.min(limit, Math.sqrt(corner * corner + 2 * brake * ahead));
        from = next;
    }
    return limit;
}

function updateStop(now, dt) {
    if (stop.cruise) {
        // Pull away, hold a steady pace, brake, and roll the last few meters.
        const { to, brake } = stop.cruise;
        const left = Math.max(0, (to - driveT) * UNIT);
        const pace = Math.min(TOP_SPEED, Math.sqrt(2 * brake * left), left * 2, bendLimit(brake));
        stop.velocity += Math.min((pace - stop.velocity) * (1 - Math.exp(-dt * 9)), 42 * dt);
        driveT = Math.min(to, driveT + stop.velocity * dt / UNIT);
        if ((to - driveT) * UNIT < 0.06) {
            driveT = to;
            stop.cruise = null;
            stop.velocity = 0;
            if (!stop.story) syncPage();
        }
        target = driveT;
    } else if (!stop.story) {
        stop.velocity = dt > 0 ? (driveT - lastT) * UNIT / dt : stop.velocity;
        if (stop.bays.length && laneAt(driveT) === 0) stop.bays = [];
    }

    const arriving = stop.story && !canvas.classList.contains('cut') && (!stop.cruise || (stop.cruise.to - driveT) * UNIT < 30);
    const ease = (value, goal, rate) => {
        if (reducedMotion.matches || Math.abs(goal - value) < 0.0015) return goal;
        return value + (goal - value) * (1 - Math.exp(-dt * rate));
    };
    const before = stop.gaze + stop.panel + stop.zoom;
    stop.gaze = ease(stop.gaze, arriving ? 1 : 0, 1.5);
    stop.zoom = ease(stop.zoom, (arriving && stop.story.zoom) || 0, 1.3);
    stop.panel = ease(stop.panel, stop.story ? 1 : 0, 2.2);
    if (stop.gaze > 0) stop.clock += dt;
    else stop.clock = 0;
    const turning = aimCamera(Boolean(arriving), dt);
    return Boolean(stop.cruise) || turning || before !== stop.gaze + stop.panel + stop.zoom;
}

const gazeAt = new THREE.Vector3();
const gazeLook = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// Turn toward the sign, or back to the road, like a slow pan: it eases in and out
// and never goes faster than MAX_TURN, however close the sign is.
function aimCamera(arriving, dt) {
    if (stop.gaze === 0) {
        stop.yaw = stop.turning = 0;
        return false;
    }
    let yaw = 0;
    if (arriving) {
        const { p, tangent, side } = frameAt(driveT);
        p.addScaledVector(side, laneAt(driveT));
        const dx = stop.story.at.x - p.x;
        const dz = stop.story.at.z - p.z;
        yaw = THREE.MathUtils.clamp(Math.atan2(dx, dz) - Math.atan2(tangent.x, tangent.z), -Math.PI * 2, Math.PI * 2);
        yaw = THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -MAX_YAW, MAX_YAW);
        const rise = Math.min(0.24, stop.story.at.y * 0.5 / Math.max(12, Math.hypot(dx, dz)));
        if (reducedMotion.matches || stop.clock <= dt * 1.5) {
            stop.rise = rise;
            focus.copy(stop.story.at);
        }
        stop.rise += (rise - stop.rise) * (1 - Math.exp(-dt * 1.6));
        focus.lerp(stop.story.at, 1 - Math.exp(-dt * 1.8));
    }
    const off = yaw - stop.yaw;
    if (reducedMotion.matches || (Math.abs(off) < 0.0005 && Math.abs(stop.turning) < 0.001)) {
        stop.yaw = yaw;
        stop.turning = 0;
        return false;
    }
    const wanted = THREE.MathUtils.clamp(off * 1.7, -MAX_TURN, MAX_TURN);
    stop.turning += (wanted - stop.turning) * (1 - Math.exp(-dt * 6));
    stop.yaw += stop.turning * dt;
    return true;
}

// Swing the camera round behind the car to take in the sign.
function gazeAtStop(p, tangent, mobile) {
    const drift = reducedMotion.matches ? 0 : Math.sin(stop.clock * 0.22) * 0.05;
    gazeAt.set(tangent.x, 0, tangent.z).normalize().applyAxisAngle(UP, stop.yaw + drift);
    const k = THREE.MathUtils.smootherstep(stop.gaze, 0, 1);
    const height = mobile ? 2.3 : 1.9;
    gazeLook.copy(p).addScaledVector(gazeAt, 26);
    gazeLook.y = p.y + stop.rise * 26;
    camTarget.lerp(gazeAt.multiplyScalar(mobile ? -8.4 : -7.8).add(p).setY(p.y + height), k);
    lookTarget.lerp(gazeLook, k);
}

const screen = new THREE.Vector3();
const signRight = new THREE.Vector3();

function updatePluses(t) {
    finish.uniforms.uDim.value = stop.gaze * (1 - THREE.MathUtils.smoothstep(lookedAway(), 0.05, 0.5));
    if (stop.gaze > 0) {
        const { uFocus, uAspect } = finish.uniforms;
        uAspect.value = camera.aspect;
        screen.copy(focus).project(camera);
        uFocus.value.x = screen.x / 2 + 0.5;
        uFocus.value.y = screen.y / 2 + 0.5;
        screen.copy(car.position).setY(car.position.y + 0.6).project(camera);
        uFocus.value.z = screen.x / 2 + 0.5;
        uFocus.value.w = screen.y / 2 + 0.5;
    }
    const shown = [];
    for (const { sign, button, t: at } of places) {
        const ahead = (at - t) * UNIT;
        let show = !stop.story && !stop.cruise && ahead > 14 && ahead < 95;
        if (show) {
            // On the sign's top right corner, as the driver sees it.
            const { width, height } = sign.geometry.parameters;
            sign.getWorldPosition(screen);
            signRight.setFromMatrixColumn(camera.matrixWorld, 0);
            screen.addScaledVector(signRight, width / 2);
            screen.y += height / 2;
            screen.project(camera);
            show = screen.z < 1 && Math.abs(screen.x) < 1.25 && Math.abs(screen.y) < 1.4;
        }
        const px = THREE.MathUtils.clamp((screen.x / 2 + 0.5) * window.innerWidth, 26, window.innerWidth - 26);
        const py = THREE.MathUtils.clamp((0.5 - screen.y / 2) * window.innerHeight, 90, window.innerHeight - 90);
        // A sign tucked behind a nearer one waits its turn.
        if (shown.some(([x, y]) => Math.hypot(px - x, py - y) < 60)) show = false;
        if (button.hidden === show) button.hidden = !show;
        if (!show) continue;
        shown.push([px, py]);
        button.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    }
}

cardParts.close.addEventListener('click', () => driveOn(false));
cardParts.prev.addEventListener('click', () => pullOver(places[stop.story.index - 1]));
cardParts.next.addEventListener('click', () => pullOver(places[stop.story.index + 1]));
window.addEventListener('keydown', (e) => {
    if (!stop.story || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') driveOn(false);
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const place = step && places[stop.story.index + step];
    if (place) pullOver(place);
});

let audio = null;
let soundOn = true;

function createAudio() {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    filter.Q.value = 0.6;

    const engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 42;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.02;
    engine.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(master);

    const hum = ctx.createOscillator();
    hum.type = 'triangle';
    hum.frequency.value = 21;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.01;
    hum.connect(humGain);
    humGain.connect(master);

    engine.start();
    hum.start();
    return { ctx, master, engine, engineGain, hum, humGain, filter };
}

function updateAudio(speed, flying) {
    if (!audio || !soundOn) return;
    const now = audio.ctx.currentTime;
    const drive = flying ? speed : speed * 0.5;
    const throb = Math.sin(now * (14 + drive * 28)) * (0.6 + drive * 4);
    const base = flying ? 96 : 40;
    audio.engine.frequency.setTargetAtTime(base + drive * 88 + throb, now, 0.05);
    audio.hum.frequency.setTargetAtTime(20 + drive * 30, now, 0.08);
    audio.filter.frequency.setTargetAtTime(130 + drive * 420, now, 0.08);
    audio.engineGain.gain.setTargetAtTime(0.012 + drive * 0.1, now, 0.08);
    audio.humGain.gain.setTargetAtTime(0.006 + drive * 0.035, now, 0.08);
}

async function applySound() {
    if (!audio) audio = createAudio();
    if (soundOn && audio.ctx.state === 'suspended') await audio.ctx.resume();
    const audible = soundOn && audio.ctx.state === 'running';
    const now = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setTargetAtTime(audible ? 0.8 : 0, now, 0.04);
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', soundOn ? 'Mute' : 'Unmute');
    soundBtn.dataset.engine = audio.ctx.state;
    return audible;
}

function listenForSoundGesture() {
    const start = async (event) => {
        if (!soundOn) return;
        if (event.target && event.target.closest && event.target.closest('#soundBtn')) return;
        if (await applySound()) {
            window.removeEventListener('pointerdown', start);
            window.removeEventListener('keydown', start);
            window.removeEventListener('wheel', start);
            window.removeEventListener('touchstart', start);
            window.removeEventListener('scroll', start);
        }
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    window.addEventListener('wheel', start, { passive: true });
    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('scroll', start, { passive: true });
}

listenForSoundGesture();

soundBtn.addEventListener('click', async () => {
    if (!audio || audio.ctx.state !== 'running') {
        soundOn = true;
        await applySound();
        return;
    }
    soundOn = !soundOn;
    await applySound();
});

// Lower the resolution when frames run slow. Frame rates snap to 60 or 30, so one
// step may show no gain; only after two without any (a browser capped at 30fps,
// say) go back up and stop trying.
const pace = { frames: 0, time: 0, start: 0, steps: 0, done: false };

function adaptQuality(frameMs) {
    if (pace.done || frameMs > 250) return;
    pace.frames++;
    pace.time += frameMs;
    if (pace.frames < 40) return;
    const average = pace.time / pace.frames;
    pace.frames = 0;
    pace.time = 0;
    if (average < 21) {
        pace.start = pace.steps = 0;
        return;
    }
    if (pace.steps >= 2 && average > pace.start * 0.92) {
        quality = 1;
        pace.done = true;
        mirrorOn = true;
        resize();
        return;
    }
    if (quality < 0.6) {
        pace.done = true;
        return;
    }
    if (!pace.steps) pace.start = average;
    pace.steps++;
    quality *= 0.8;
    if (quality < 0.7) mirrorOn = false;
    resize();
}

// Build every shader and upload every texture now, so nothing stalls mid-drive.
function warmUp(root) {
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.renderTarget1);
    renderer.compile(root, camera, scene);
    renderer.setRenderTarget(target);
    root.traverse((o) => {
        if (!o.material) return;
        for (const value of Object.values(o.material)) if (value?.isTexture && value.image) renderer.initTexture(value);
    });
}
warmUp(scene);

// Scrolling faster covers more road per flick, not just the same road sooner. That
// lets the car run ahead of the scrollbar, so once scrolling stops the page is
// quietly moved to match; nothing on it moves, since the canvas is fixed.
// Dragging the scrollbar, or a restored position, maps straight to the route.
const ROUTE = ROUTE_END - ROUTE_START;
const scrolling = { gesture: false, touching: false, y: scrollY(), rate: 0, still: 0 };
let target = ROUTE_START + scrolling.y / maxScroll() * ROUTE;
const SCROLL_KEYS = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']);
window.addEventListener('wheel', () => { scrolling.gesture = true; }, { passive: true });
window.addEventListener('keydown', (e) => { if (SCROLL_KEYS.has(e.key)) scrolling.gesture = true; });
window.addEventListener('mousedown', () => { scrolling.gesture = false; });
for (const type of ['touchstart', 'touchend', 'touchcancel']) {
    window.addEventListener(type, (e) => {
        scrolling.gesture = true;
        scrolling.touching = e.touches.length > 0;
        scrolling.still = performance.now();
    }, { passive: true });
}

function readScroll(now, dt) {
    const y = scrollY();
    const moved = y - scrolling.y;
    scrolling.y = y;
    const screens = dt > 0 ? Math.abs(moved) / window.innerHeight / dt : 0;
    if (moved) look.home = true;
    scrolling.rate += (screens - scrolling.rate) * (1 - Math.exp(-dt * 9));
    if (reducedMotion.matches || !scrolling.gesture) {
        if (moved) target = ROUTE_START + y / maxScroll() * ROUTE;
        return;
    }
    if (moved) {
        const gain = 0.85 + 1.25 * THREE.MathUtils.smoothstep(scrolling.rate, 0.7, 4.5);
        target = THREE.MathUtils.clamp(target + moved / maxScroll() * ROUTE * gain, ROUTE_START, ROUTE_END);
        scrolling.still = now;
    } else if (!scrolling.touching && now - scrolling.still > 180) {
        const match = (target - ROUTE_START) / ROUTE * maxScroll();
        if (Math.abs(match - y) > 1.5) {
            window.scrollTo({ top: match, behavior: 'instant' });
            scrolling.y = scrollY();
        }
    }
}

let driveT = target;
let wasMoving = false;
let restingSince = 0;
let skipped = false;
lastT = driveT;

function tick(now) {
    const frameMs = now - lastNow;
    const dt = Math.min(0.05, Math.max(0, frameMs / 1000));
    lastNow = now;

    // Ease toward the scroll position so wheel clicks become continuous motion.
    if (stop.story || stop.cruise) watchScroll(now);
    else readScroll(now, dt);
    if (!stop.story && !stop.cruise) {
        driveT += (target - driveT) * (reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 5.5));
        if (Math.abs(target - driveT) < 1e-6) driveT = target;
    }
    const glancing = updateGlance(dt);
    const turning = updateStop(now, dt) || glancing;

    // 0 parked, 0.3 cruising at 50 m/s, 0.8 at 220, never quite 1.
    const rawSpeed = dt > 0 ? 1 - Math.exp(-Math.abs(driveT - lastT) * UNIT / dt / 135) : 0;
    smoothedSpeed += (rawSpeed - smoothedSpeed) * (1 - Math.exp(-dt * (rawSpeed < smoothedSpeed ? 9 : 8)));
    if (rawSpeed === 0 && smoothedSpeed < 0.001) smoothedSpeed = 0;
    updateAudio(smoothedSpeed, false);

    const moving = turning || driveT !== lastT || smoothedSpeed > 0 || Math.abs(lean) > 0.0005;
    if (moving || !restingSince) restingSince = now;
    // Parked: keep snow, clouds and stars alive at half rate, then rest.
    const nearDisco = Math.abs(driveT - COMMODORE) < 0.02; // the mirror ball never stops
    if (!reducedMotion.matches) discoTime.value += dt;
    const ambient = !moving && !reducedMotion.matches && (now - restingSince < 45000 || nearDisco);
    skipped = ambient && !skipped;
    if (moving || needsRender || (ambient && !skipped)) {
        needsRender = false;
        updateCar(driveT, smoothedSpeed, dt);
        camera.updateMatrixWorld();
        updatePluses(driveT);
        sky.position.copy(camera.position);
        try {
            if (mirrorOn) reflection.render(renderer, scene, camera, hiddenInReflection);
            composer.render();
        } catch (err) {
            console.error(err);
            window.driveFailed();
            return;
        }
        if (moving && wasMoving) adaptQuality(frameMs);
        if (!document.body.classList.contains('ready')) {
            document.body.classList.add('ready');
            if (driveT < ROUTE_START + 0.002) {
                captionText.textContent = `Scroll to drive, ${window.matchMedia('(pointer: coarse)').matches ? 'swipe' : 'drag'} to look\u00a0around`;
                captionEl.classList.add('on', 'hint');
                hinting = true;
            }
        }
    }
    updateCaption(driveT, now);
    wasMoving = moving;
    lastT = driveT;
    requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
