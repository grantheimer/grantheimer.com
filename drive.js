import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const canvas = document.getElementById('driveCanvas');
const soundBtn = document.getElementById('soundBtn');
const errorEl = document.getElementById('driveError');

window.addEventListener('unhandledrejection', (event) => {
    errorEl.hidden = false;
    errorEl.textContent = event.reason?.message || String(event.reason);
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x07090e);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07090e);
scene.fog = new THREE.FogExp2(0x1a1410, 0.0017);

const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 4000);

const pmrem = new THREE.PMREMGenerator(renderer);
const carEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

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
go(110, 14, 0);
go(90, 8, 0);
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
go(120, -16, 0);
go(80, -6, 0);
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
go(140, 12, 0);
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
    tOf[mark.name] = best;
}

function frameAt(t) {
    const u = Math.min(0.999, Math.max(0.001, t));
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

function makeFacadeSet(style) {
    const c = document.createElement('canvas');
    const e = document.createElement('canvas');
    c.width = e.width = 512;
    c.height = e.height = 1024;
    const g = c.getContext('2d');
    const eg = e.getContext('2d');
    const cool = style === 'cool';
    const masonry = style === 'orange' ? '#a65420' : cool ? '#314556' : '#6a5040';
    const spandrel = style === 'orange' ? '#7a3814' : cool ? '#1c2a38' : '#3d2e26';
    const pier = style === 'orange' ? '#c46a32' : cool ? '#8ea0ae' : '#2a211c';
    g.fillStyle = masonry;
    g.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 4000; i++) {
        g.fillStyle = rand(i * 5) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
        g.fillRect(rand(i * 5 + 1) * 512, rand(i * 5 + 2) * 1024, cool ? 8 : 4, cool ? 2 : 3);
    }
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, 512, 1024);
    const cols = cool ? 7 : 4;
    const rows = cool ? 12 : 7;
    const gapX = cool ? 14 : 36;
    const gapY = cool ? 18 : 48;
    const margin = 22;
    const cellW = (512 - margin * 2 - gapX * (cols - 1)) / cols;
    const cellH = (1024 - margin * 2 - gapY * (rows - 1)) / rows;
    for (let row = 0; row < rows; row++) {
        const y = margin + row * (cellH + gapY);
        g.fillStyle = spandrel;
        g.fillRect(0, y + cellH, 512, gapY);
        const floorDark = rand(row * 19 + 3) > (cool ? 0.86 : 0.72);
        for (let col = 0; col < cols; col++) {
            const x = margin + col * (cellW + gapX);
            const seed = col * 17 + row * 29 + (style === 'orange' ? 4 : 0);
            const on = !floorDark && rand(seed) > (cool ? 0.22 : 0.38);
            const tint = rand(seed + 4);
            g.fillStyle = pier;
            g.fillRect(x - 3, y - 2, cellW + 6, cellH + 4);
            const glass = cool ? (on ? '#1e3040' : '#101820') : (on ? '#3a2a1e' : '#1a120e');
            g.fillStyle = glass;
            g.fillRect(x, y, cellW, cellH);
            const sheen = g.createLinearGradient(x, y, x + cellW, y + cellH);
            sheen.addColorStop(0, 'rgba(180,210,230,0.16)');
            sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
            sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
            g.fillStyle = sheen;
            g.fillRect(x, y, cellW, cellH);
            if (!cool && rand(seed + 8) > 0.62) {
                g.fillStyle = 'rgba(20,12,8,0.35)';
                for (let blind = 3; blind < cellH - 2; blind += 4) g.fillRect(x + 1, y + blind, cellW - 2, 1);
            }
            g.fillStyle = 'rgba(0,0,0,0.45)';
            g.fillRect(x + cellW * 0.48, y, cool ? 2 : 3, cellH);
            let glow = '#000';
            if (on) {
                if (cool) glow = tint > 0.6 ? '#d5e6f4' : tint > 0.25 ? '#7f9cb4' : '#f3efe4';
                else if (tint > 0.8) glow = '#fff1d2';
                else if (tint > 0.4) glow = '#ffb15a';
                else glow = '#c47a3a';
            }
            eg.fillStyle = glow;
            eg.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
        }
    }
    g.fillStyle = pier;
    for (let col = 0; col <= cols; col++) {
        const x = margin + col * (cellW + gapX) - gapX * 0.45;
        g.fillRect(x, 0, cool ? 5 : 12, 1024);
    }
    const map = new THREE.CanvasTexture(c);
    const emissive = new THREE.CanvasTexture(e);
    for (const tex of [map, emissive]) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 8;
    }
    return { map, emissive, style };
}

function useFacade(set, rx, ry) {
    const map = set.map.clone();
    const emissiveMap = set.emissive.clone();
    map.repeat.set(rx, ry);
    emissiveMap.repeat.set(rx, ry);
    const glass = set.style === 'cool';
    return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map,
        emissiveMap,
        emissive: 0xffffff,
        emissiveIntensity: set.style === 'orange' ? 0.55 : glass ? 0.38 : 0.42,
        roughness: glass ? 0.22 : 0.82,
        metalness: glass ? 0.62 : 0.04
    });
}

const warmFacade = makeFacadeSet('warm');
const coolFacade = makeFacadeSet('cool');
const orangeFacade = makeFacadeSet('orange');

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
    const u = Math.min(0.999, Math.max(0.001, t));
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
        const t = i / segments;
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
    const road = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        map: asphalt.map,
        bumpMap: asphalt.bumpMap,
        bumpScale: 0.18,
        roughness: 0.62,
        metalness: 0.05,
        clearcoat: 0.22,
        clearcoatRoughness: 0.5,
        emissive: 0x4a463e,
        emissiveMap: asphalt.map,
        emissiveIntensity: 0.12
    }));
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
        const t = i / segments;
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
    const shoulder = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color: 0x3a342c,
        roughness: 0.94,
        metalness: 0.02
    }));
    shoulder.receiveShadow = true;
    scene.add(shoulder);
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
    return new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: 1.15,
            roughness: 0.3,
            side: THREE.DoubleSide
        })
    );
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
    scene.add(mesh);
}

function addBuilding(t, sideSign, opts) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w, opts.h, opts.d),
        useFacade(opts.cool ? coolFacade : warmFacade, 1, Math.max(1, opts.h / 32))
    );
    shaft.position.y = opts.h / 2;
    const stone = new THREE.MeshStandardMaterial({ color: 0x2c2824, roughness: 0.9, metalness: 0.02 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 1.06, 1.4, opts.d * 1.06), stone);
    plinth.position.y = 0.7;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 1.08, 0.55, opts.d * 1.08), stone);
    cornice.position.y = opts.h + 0.2;
    group.add(shaft, plinth, cornice);
    if (opts.h > 14) {
        const pent = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 0.42, Math.min(2.4, opts.h * 0.06), opts.d * 0.42), stone);
        pent.position.set(opts.w * 0.12, opts.h + 1.5, 0);
        group.add(pent);
    }
    group.position.copy(p).addScaledVector(side, sideSign * opts.offset);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addBlock(t, style) {
    const count = style.count;
    for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const shift = (i - count / 2) * style.step;
        addBuilding(Math.min(0.985, Math.max(0.01, t + shift)), side, {
            w: style.w[0] + rand(t * 20 + i) * style.w[1],
            h: style.h[0] + rand(t * 30 + i) * style.h[1],
            d: style.d[0] + rand(t * 15 + i) * style.d[1],
            offset: style.offset + rand(i + 4) * 3,
            color: style.color,
            glow: style.glow,
            cool: style.cool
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

function fillCity(a, b, every, startPad = 1.1, endPad = 1.1) {
    const t0 = tOf[a];
    const t1 = tOf[b];
    if (!(t1 > t0)) return;
    let i = 0;
    for (let t = t0 + every * startPad; t < t1 - every * endPad; t += every) {
        const n = i + Math.round(t0 * 4000);
        addBuilding(Math.min(0.985, t), i % 2 === 0 ? 1 : -1, {
            w: 9 + rand(n) * 5,
            h: 10 + rand(n + 2) * 16,
            d: 8 + rand(n + 4) * 4,
            offset: 14 + rand(n + 6) * 3.2,
            cool: rand(n + 8) > 0.62
        });
        i++;
    }
}

// Frost Bank Tower: limestone parking base, tapering glass shaft, folded pyramidal crown.
// From the corner the two round logos are the owl's eyes, the shaft corner is the beak,
// and the taller crown peaks to either side are the ears.
function addFrostTower(t, sideSign) {
    const group = new THREE.Group();
    const limestone = new THREE.MeshStandardMaterial({ color: 0xcbb892, roughness: 0.84, metalness: 0.02 });
    const screen = new THREE.MeshStandardMaterial({ color: 0x2c2926, roughness: 0.72 });
    const glass = new THREE.MeshStandardMaterial({
        color: 0x8eb4c4,
        roughness: 0.16,
        metalness: 0.58,
        emissive: 0x123040,
        emissiveIntensity: 0.22
    });
    const crownMat = new THREE.MeshStandardMaterial({
        color: 0xd7f1f8,
        roughness: 0.1,
        metalness: 0.32,
        emissive: 0x9ad4ea,
        emissiveIntensity: 0.62,
        transparent: true,
        opacity: 0.8
    });
    const logoMat = new THREE.MeshStandardMaterial({
        color: 0xf7fbff,
        emissive: 0xf4f8ff,
        emissiveIntensity: 1.35,
        roughness: 0.28
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(9.4, 8.6, 7.4), limestone);
    base.position.y = 4.3;
    group.add(base);
    for (let i = 0; i < 3; i++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.36, 7.5), screen);
        band.position.y = 1.8 + i * 2.4;
        group.add(band);
    }
    const tiers = [
        [7.6, 6.2, 5.2],
        [6.4, 5.6, 4.0],
        [5.4, 5.4, 3.1]
    ];
    let y = 8.6;
    for (const [w, d, h] of tiers) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass);
        box.position.y = y + h / 2;
        group.add(box);
        y += h;
    }
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.16), crownMat);
    beak.position.set(2.65, y - 1.55, -2.65);
    group.add(beak);
    const iris = new THREE.MeshStandardMaterial({ color: 0x163848, emissive: 0x0e3044, emissiveIntensity: 0.35, roughness: 0.4 });
    const eyeY = y - 1.35;
    const addEye = (x, z, rot) => {
        const eye = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), logoMat);
        const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), iris);
        eye.position.set(x, eyeY, z);
        pupil.position.set(x, eyeY, z);
        eye.rotation.y = rot;
        pupil.rotation.y = rot;
        if (Math.abs(rot - Math.PI / 2) < 0.2) pupil.position.x += 0.05;
        else pupil.position.z -= 0.05;
        group.add(eye, pupil);
    };
    addEye(2.72, 0.05, Math.PI / 2);
    addEye(0.05, -2.72, Math.PI);
    const crownSteps = [[3.15, 1.35], [2.35, 1.2], [1.55, 1.15], [0.85, 1.7]];
    let crownY = y;
    for (const [radius, h] of crownSteps) {
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.7, radius, h, 4), crownMat);
        tier.rotation.y = Math.PI / 4;
        tier.position.y = crownY + h / 2;
        group.add(tier);
        crownY += h;
    }
    for (const [cx, cz] of [[1, 1], [-1, -1]]) {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 1.05), crownMat);
        ear.position.set(cx * 1.45, y + 3.5, cz * 1.45);
        ear.rotation.y = Math.atan2(cx, cz);
        group.add(ear);
    }
    const glow = new THREE.PointLight(0xb7e4f4, 4, 14, 2);
    glow.position.y = y + 3;
    group.add(glow);
    placeOnRoad(group, t, sideSign, 12, sideSign > 0 ? Math.PI / 4 : -Math.PI / 4);
}

// Block 185: curved west sail following the creek setback, stepped south terraces.
function addSailTower(t, sideSign) {
    const group = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({
        color: 0xd5e4ea,
        roughness: 0.14,
        metalness: 0.62,
        emissive: 0x1a3040,
        emissiveIntensity: 0.2,
        side: THREE.DoubleSide
    });
    const mullion = new THREE.MeshStandardMaterial({ color: 0xe7eef2, metalness: 0.8, roughness: 0.22 });
    const terraceMat = new THREE.MeshStandardMaterial({ color: 0x3e6b48, roughness: 0.86 });
    const segU = 16;
    const segV = 20;
    const height = 34;
    const positions = [];
    const indices = [];
    for (let y = 0; y <= segV; y++) {
        const v = y / segV;
        const halfW = 6.4 * (1 - v * 0.5);
        const inset = v * v * 3.1;
        for (let x = 0; x <= segU; x++) {
            const u = x / segU;
            const bow = Math.sin(u * Math.PI) * (2.35 - v * 0.7);
            const roof = 1 - Math.abs(u - 0.62) * 0.28;
            positions.push((u - 0.5) * 2 * halfW, v * height * roof, -4.6 + inset - bow);
        }
    }
    for (let y = 0; y < segV; y++) {
        for (let x = 0; x < segU; x++) {
            const a = y * (segU + 1) + x;
            indices.push(a, a + 1, a + segU + 1, a + 1, a + segU + 2, a + segU + 1);
        }
    }
    const sailGeo = new THREE.BufferGeometry();
    sailGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    sailGeo.setIndex(indices);
    sailGeo.computeVertexNormals();
    group.add(new THREE.Mesh(sailGeo, glass));
    for (let i = 1; i < 6; i++) {
        const u = i / 6;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, height * (1 - Math.abs(u - 0.62) * 0.28) * 0.92, 0.06), mullion);
        const bow = Math.sin(u * Math.PI) * 1.9;
        rib.position.set((u - 0.5) * 10.2, rib.geometry.parameters.height / 2 + 1.2, -4.2 - bow);
        group.add(rib);
    }
    let ty = 2.4;
    let reach = 5.4;
    const terraceDir = sideSign > 0 ? 1 : -1;
    for (let i = 0; i < 7; i++) {
        const h = 4.15;
        const depth = 6.6 - i * 0.22;
        const body = new THREE.Mesh(new THREE.BoxGeometry(reach, h, depth), glass);
        body.position.set(terraceDir * (i * 0.12), ty + h / 2, -2.6 + i * 0.28);
        const lip = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, depth * 0.92), terraceMat);
        lip.position.set(terraceDir * (reach / 2 + 0.42), ty + h, -2.6 + i * 0.28);
        group.add(body, lip);
        ty += h;
        reach = Math.max(2.1, reach - 0.48);
    }
    placeOnRoad(group, t, sideSign, 12, terraceDir * 0.7);
}

// The Independent: four floor plates, slid and mirrored around a core,
// with the short 9th-floor deck and the long 34th-floor sky-lounge cantilever.
function addJengaTower(t, sideSign) {
    const group = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({
        color: 0xa7c4ce,
        roughness: 0.18,
        metalness: 0.5,
        emissive: 0x102830,
        emissiveIntensity: 0.16
    });
    const edge = new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.58, metalness: 0.04 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x8d8882, roughness: 0.74 });
    const plateW = 6.6;
    const plateD = 4.8;
    const floorH = 0.62;
    const blocks = [
        { x: 2.15, z: 0.55, floors: 12, swap: false },
        { x: -2.15, z: -0.65, floors: 12, swap: false },
        { x: 0.55, z: 2.05, floors: 11, swap: true },
        { x: -0.6, z: -2.0, floors: 12, swap: true }
    ];
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.4, 6.4), edge);
    lobby.position.y = 1.7;
    group.add(lobby);
    let y = 3.4;
    blocks.forEach((block, index) => {
        const w = block.swap ? plateD : plateW;
        const d = block.swap ? plateW : plateD;
        const h = block.floors * floorH;
        const volume = new THREE.Mesh(new THREE.BoxGeometry(w * 0.93, h * 0.97, d * 0.93), glass);
        volume.position.set(block.x, y + h / 2, block.z);
        group.add(volume);
        for (let f = 0; f <= block.floors; f += 2) {
            const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), edge);
            slab.position.set(block.x, y + f * floorH, block.z);
            group.add(slab);
        }
        if (index === 0) {
            const pool = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.14, d + 1.35), edge);
            pool.position.set(block.x, y + 9 * floorH, block.z - 0.65);
            group.add(pool);
        }
        if (index === 2) {
            const lounge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.18, d + 3.1), edge);
            lounge.position.set(block.x, y + 0.15, block.z - 1.55);
            group.add(lounge);
        }
        y += h;
    });
    const crownH = 2.6;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(plateW * 0.7, crownH, plateD * 0.7), glass);
    crown.position.set(-1.55, y + crownH / 2, 1.05);
    const crownEdge = new THREE.Mesh(new THREE.BoxGeometry(plateW * 0.76, 0.09, plateD * 0.76), edge);
    crownEdge.position.set(-1.55, y, 1.05);
    const stories = blocks.reduce((sum, block) => sum + block.floors, 0);
    const core = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.4 + stories * floorH + crownH, 2.3), coreMat);
    core.position.y = (3.4 + stories * floorH + crownH) / 2;
    group.add(crown, crownEdge, core);
    placeOnRoad(group, t, sideSign, 12, 0.25 * sideSign);
}

function addPlace(t, sideSign, label, accent, kind) {
    const spec = kind === 'anu'
        ? { w: 22, h: 18, d: 12, offset: 20, color: 0x31404e, glow: 0.4, cool: true }
        : kind === 'ut' || kind === 'ut2'
            ? { w: 20, h: 20, d: 12, offset: 18, color: 0xc65a12, glow: 0.85, cool: false }
            : kind === 'landmark'
                ? { w: 20, h: 22, d: 12, offset: 18, color: 0x243044, glow: 0.55, cool: true }
                : kind === 'school'
                    ? { w: 16, h: 15, d: 11, offset: 16, color: 0x4a4036, glow: 0.32, cool: false }
                    : kind === 'small'
                        ? { w: 6.2, h: 5.5, d: 5.0, offset: 10.5, cool: false, podiumH: 0.85, signW: 4.2 }
                        : { w: 16, h: 16, d: 11, offset: 16, color: 0x242833, glow: 0.42, cool: true };
    const { p, side, tangent } = frameAt(t);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    const group = new THREE.Group();
    const orangePlace = kind === 'ut' || kind === 'ut2';
    const stone = new THREE.MeshStandardMaterial({
        color: orangePlace ? 0xc4a882 : 0x3a342c,
        roughness: 0.86,
        metalness: 0.03,
        emissive: orangePlace ? 0x4a220c : 0x000000,
        emissiveIntensity: orangePlace ? 0.12 : 0
    });
    const podiumH = spec.podiumH ?? 3.2;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 1.6, podiumH, spec.d + 1.2), stone);
    podium.position.y = podiumH / 2;
    const shaftH = spec.h - podiumH;
    const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, shaftH, spec.d),
        useFacade(
            orangePlace ? orangeFacade : spec.cool ? coolFacade : warmFacade,
            1,
            1
        )
    );
    shaft.position.y = podiumH + shaftH / 2;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 1.2, 0.7, spec.d + 0.8), stone);
    cornice.position.y = spec.h + 0.25;
    const lines = signLines(label);
    const longest = Math.max(...lines.map((line) => line.length));
    const signW = spec.signW ?? (lines.length >= 3 ? 8.6 : longest > 16 ? 8.8 : lines.length === 2 ? 7.8 : 6.4);
    const sign = makeSign(label, signW, accent);
    const road = sideSign > 0 ? 1 : -1;
    sign.userData.road = road;
    sign.userData.half = signW / 2;
    sign.userData.ax = road * (spec.w / 2);
    sign.userData.ay = podiumH + shaftH * 0.62;
    sign.userData.az = -(spec.d / 2) - 0.2;
    sign.position.set(sign.userData.ax + road * (signW / 2 + 0.4), sign.userData.ay, sign.userData.az);
    sign.rotation.y = Math.atan2(road * 0.22, -0.976);
    group.add(podium, shaft, cornice, sign);
    placeSigns.push(sign);
    group.position.copy(p).addScaledVector(side, sideSign * spec.offset);
    group.position.y = p.y;
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addReunion(t, sideSign, tall = false) {
    const { p, side } = frameAt(t);
    const group = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0x8d8882, roughness: 0.82, metalness: 0.04 });
    const shaftH = tall ? 18.2 : 16;
    const shaftY = 1.15 + shaftH / 2;
    const ballY = tall ? 20.4 : 18.2;
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 2.2, 8), concrete);
    podium.position.y = 1.1;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, shaftH, 12), concrete);
    shaft.position.y = shaftY;
    for (let i = 0; i < 6; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, shaftH - 0.6, 0.22), concrete);
        const a = (i / 6) * Math.PI * 2;
        rib.position.set(Math.cos(a) * 1.1, shaftY, Math.sin(a) * 1.1);
        group.add(rib);
    }
    const lit = new THREE.MeshStandardMaterial({ color: 0xfff1d2, emissive: 0xffd7a0, emissiveIntensity: 1.4 });
    const rows = tall ? 12 : 7;
    for (let row = 0; row < rows; row++) {
        const window = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.08), lit);
        window.position.set(0.95, 4.2 + row * ((shaftH - 6) / rows), 0);
        group.add(window);
    }
    const ball = new THREE.Group();
    const radius = 4.3;
    const shellGeo = new THREE.IcosahedronGeometry(radius, 2);
    const glass = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({
        color: 0x163044,
        emissive: 0xffe6bf,
        emissiveIntensity: 0.22,
        metalness: 0.45,
        roughness: 0.16,
        transparent: true,
        opacity: 0.72
    }));
    const lattice = new THREE.Mesh(shellGeo, new THREE.MeshBasicMaterial({
        color: 0xf4f7fb,
        wireframe: true
    }));
    lattice.scale.setScalar(1.012);
    ball.add(glass, lattice);
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0xfff6e4,
        emissive: 0xffe7b8,
        emissiveIntensity: 2.4,
        roughness: 0.25
    });
    const bulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
    for (const [lift, ringR] of [[0, radius * 0.98], [1.85, radius * 0.9], [-1.85, radius * 0.9]]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.11, 8, 48), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = lift;
        ball.add(ring);
        for (let i = 0; i < 28; i++) {
            const bulb = new THREE.Mesh(bulbGeo, ringMat);
            const a = (i / 28) * Math.PI * 2;
            bulb.position.set(Math.cos(a) * ringR, lift, Math.sin(a) * ringR);
            ball.add(bulb);
        }
    }
    ball.position.y = ballY;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.3, 0.9, 12), concrete);
    collar.position.y = ballY - 3.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 6.5, 8), concrete);
    mast.position.y = ballY + 7;
    const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffe8c4, emissive: 0xfff1d4, emissiveIntensity: 2 })
    );
    beacon.position.y = ballY + 10.4;
    const glow = new THREE.PointLight(0xffe2b0, 14, 42, 1.8);
    glow.position.y = ballY;
    group.add(podium, shaft, ball, collar, mast, beacon, glow);
    group.position.copy(p).addScaledVector(side, sideSign * 11);
    group.position.y = p.y;
    scene.add(group);
}

function addCapitol(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const granite = new THREE.MeshStandardMaterial({
        color: 0xc17b6b,
        roughness: 0.58,
        metalness: 0.04,
        emissive: 0x3a221c,
        emissiveIntensity: 0.14
    });
    const group = new THREE.Group();
    const wings = new THREE.Mesh(new THREE.BoxGeometry(38, 7.5, 15), granite);
    wings.position.y = 3.75;
    const center = new THREE.Mesh(new THREE.BoxGeometry(15, 13, 17), granite);
    center.position.y = 6.5;
    for (let i = -4; i <= 4; i++) {
        const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.2, 12), granite);
        column.position.set(i * 1.55, 6.6, 8.6);
        group.add(column);
    }
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.4, 3), granite);
    pediment.rotation.y = Math.PI;
    pediment.scale.z = 0.45;
    pediment.position.set(0, 11.4, 8.2);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 5.2, 28), granite);
    drum.position.y = 15.2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), granite);
    dome.position.y = 17.6;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 2.4, 12), granite);
    lantern.position.y = 22.2;
    const statue = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 1.15, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf3e6cf, emissive: 0xffe2b8, emissiveIntensity: 0.4, metalness: 0.35, roughness: 0.4 })
    );
    statue.position.y = 24.3;
    const glow = new THREE.Mesh(
        new THREE.BoxGeometry(32, 1.6, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xffe0b8, emissive: 0xffb060, emissiveIntensity: 0.7 })
    );
    glow.position.set(0, 4.4, 7.55);
    group.add(wings, center, pediment, drum, dome, lantern, statue, glow);
    group.position.copy(p).addScaledVector(side, sideSign * 34);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI;
    scene.add(group);
}

function addUtTower(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const stone = new THREE.MeshStandardMaterial({
        color: 0xc45c1c,
        roughness: 0.64,
        metalness: 0.02,
        emissive: 0xff4e00,
        emissiveIntensity: 0.4
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: 0.5, emissive: 0x7a2800, emissiveIntensity: 0.4 });
    const group = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 12), stone);
    hall.position.y = 4;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.4, 26, 6.4), stone);
    shaft.position.y = 21;
    for (let row = 0; row < 6; row++) {
        for (const face of [-1, 1]) {
            const window = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.12), dark);
            window.position.set(face * 1.15, 12 + row * 2.6, 3.22);
            const sideWin = window.clone();
            sideWin.rotation.y = Math.PI / 2;
            sideWin.position.set(3.22, 12 + row * 2.6, face * 1.15);
            group.add(window, sideWin);
        }
    }
    const clockFace = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 24),
        new THREE.MeshStandardMaterial({ color: 0xfff6e8, emissive: 0xffe2b0, emissiveIntensity: 0.8, side: THREE.DoubleSide })
    );
    for (const [x, y, z, ry] of [[0, 31.2, 3.25, 0], [0, 31.2, -3.25, Math.PI], [3.25, 31.2, 0, Math.PI / 2], [-3.25, 31.2, 0, -Math.PI / 2]]) {
        const face = clockFace.clone();
        face.position.set(x, y, z);
        face.rotation.y = ry;
        group.add(face);
    }
    for (let i = 0; i < 4; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.2, 10), stone);
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        col.position.set(Math.cos(a) * 2.5, 36.2, Math.sin(a) * 2.5);
        group.add(col);
    }
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 6.8), stone);
    belfry.position.y = 38.5;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.3, 7.4), stone);
    crown.position.y = 39.6;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 5.2), stone);
    cap.position.y = 40.6;
    const glow = new THREE.PointLight(0xff6a00, 40, 55, 1.6);
    glow.position.y = 28;
    group.add(hall, shaft, belfry, crown, cap, glow);
    group.scale.setScalar(0.72);
    group.position.copy(p).addScaledVector(side, sideSign * 30);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addChurch(t, sideSign, scale) {
    const { p, side, tangent } = frameAt(t);
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7, emissive: 0x2a241c, emissiveIntensity: 0.16 });
    const warm = new THREE.MeshStandardMaterial({ color: 0xffe0a8, emissive: 0xffb050, emissiveIntensity: 0.7 });
    const group = new THREE.Group();
    const s = scale;
    const nave = new THREE.Mesh(new THREE.BoxGeometry(14 * s, 7 * s, 22 * s), white);
    nave.position.y = 3.5 * s;
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(8.2 * s, 0.34 * s, 22.6 * s), white);
    roofL.position.set(-3.56 * s, 9.05 * s, 0);
    roofL.rotation.z = 0.52;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(8.2 * s, 0.34 * s, 22.6 * s), white);
    roofR.position.set(3.56 * s, 9.05 * s, 0);
    roofR.rotation.z = -0.52;
    for (let i = -2; i <= 2; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.36 * s, 5.2 * s, 12), white);
        col.position.set(i * 2.1 * s, 2.8 * s, 11.2 * s);
        group.add(col);
    }
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(6.2 * s, 2.2 * s, 3), white);
    pediment.rotation.x = Math.PI / 2;
    pediment.scale.x = 0.35;
    pediment.position.set(0, 7.2 * s, 11.3 * s);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 3.2 * s, 0.2), warm);
    door.position.set(0, 1.7 * s, 11.15 * s);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4 * s, 16 * s, 4.4 * s), white);
    tower.position.set(0, 8 * s, 8 * s);
    const clock = new THREE.Mesh(
        new THREE.CircleGeometry(0.85 * s, 20),
        new THREE.MeshStandardMaterial({ color: 0x1a1c22, emissive: 0xfff6e4, emissiveIntensity: 0.35, side: THREE.DoubleSide })
    );
    clock.position.set(0, 13.5 * s, 10.25 * s);
    const belfry = new THREE.Mesh(new THREE.CylinderGeometry(1.7 * s, 2 * s, 3.2 * s, 8), white);
    belfry.position.set(0, 18.2 * s, 8 * s);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.7 * s, 11 * s, 8), white);
    spire.position.set(0, 25.2 * s, 8 * s);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 1.6 * s, 0.12 * s), white);
    crossV.position.set(0, 31.2 * s, 8 * s);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.12 * s, 0.12 * s), white);
    crossH.position.set(0, 31.5 * s, 8 * s);
    for (let i = -2; i <= 2; i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 2.2 * s, 0.1), warm);
        win.position.set(7.05 * s, 3.4 * s, i * 3.6 * s);
        group.add(win);
    }
    group.add(nave, roofL, roofR, pediment, door, tower, clock, belfry, spire, crossV, crossH);
    group.position.copy(p).addScaledVector(side, sideSign * (13 + 2 * s));
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI;
    scene.add(group);
}

function addGolfCart(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.55, metalness: 0.05 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1f6b45, roughness: 0.6 });
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 2.05), bodyMat);
    body.position.y = 0.48;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 0.7), new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.7 }));
    seat.position.set(0, 0.78, -0.15);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 1.7), roofMat);
    roof.position.y = 1.55;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), bodyMat);
    postL.position.set(-0.52, 1.2, 0.55);
    const postR = postL.clone();
    postR.position.x = 0.52;
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
    for (const [x, z] of [[-0.58, 0.62], [0.58, 0.62], [-0.58, -0.62], [0.58, -0.62]]) {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(x, 0.22, z);
        group.add(wheel);
    }
    group.add(body, seat, roof, postL, postR);
    group.scale.setScalar(1.7);
    group.position.copy(p).addScaledVector(side, sideSign * 7.6);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addPisellino(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const plaster = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.78, emissive: 0x3a2a18, emissiveIntensity: 0.18 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x1c3d32, roughness: 0.55, emissive: 0x0d241c, emissiveIntensity: 0.2 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.7 });
    const group = new THREE.Group();
    const shop = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 7.2, 3), plaster);
    shop.position.y = 3.6;
    shop.rotation.y = -Math.PI / 2;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.8, 0.55, 3), awningMat);
    roof.position.y = 7.45;
    roof.rotation.y = -Math.PI / 2;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.14, 1.8), awningMat);
    awning.position.set(0, 3.55, 7.15);
    awning.rotation.x = 0.22;
    const sign = makeSign('Bar Pisellino', 6.6, '#f7f1e4');
    sign.position.set(0, 5.15, 7.35);
    for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 1.85;
        const z = 9.1 + Math.abs(i - 1.5) * 0.35;
        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 16), wood);
        table.position.set(x, 0.78, z);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.74, 8), wood);
        leg.position.set(x, 0.38, z);
        for (const dx of [-0.55, 0.55]) {
            const chair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), wood);
            chair.position.set(x + dx, 0.5, z + 0.15);
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), wood);
            back.position.set(x + dx, 0.82, z + 0.4);
            group.add(chair, back);
        }
        group.add(table, leg);
    }
    const glow = new THREE.PointLight(0xffc27a, 8, 16, 2);
    glow.position.set(0, 3, 6.5);
    group.add(shop, roof, awning, sign, glow);
    group.position.copy(p).addScaledVector(side, sideSign * 14);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI;
    scene.add(group);
}

function hash3(x, y, z) {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return n - Math.floor(n);
}

function addMountains(t) {
    const { p, side, tangent } = frameAt(t);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    const rock = new THREE.Color(0x9a9084);
    const shade = new THREE.Color(0x2c3338);
    const pine = new THREE.Color(0x24302a);
    const snow = new THREE.Color(0xf7f8f6);
    for (const s of [1, -1]) {
        const geo = new THREE.PlaneGeometry(96, 210, 48, 42);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = [];
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vz = pos.getZ(i);
            const across = (vx + 48) / 96;
            const along = vz * 0.05 + s * 1.7;
            const spine = Math.pow(Math.abs(Math.sin(along)), 0.55);
            const spur = Math.pow(Math.abs(Math.sin(along * 2.35 + 0.8)), 1.35);
            const swell = 0.55 + 0.45 * Math.sin(along * 0.37 + s);
            const along01 = (vz + 105) / 210;
            const endFade = Math.sin(Math.PI * Math.min(1, Math.max(0, along01)));
            let h = (spine * 0.72 + spur * 0.28) * swell * Math.pow(endFade, 0.55);
            h *= Math.sin(Math.PI * Math.min(1, Math.max(0, across)));
            h = Math.pow(h, 1.15);
            const n = hash3(vx * 0.08, s * 4, vz * 0.08);
            h *= 0.86 + n * 0.28;
            const height = h * (s > 0 ? 100 : 124);
            pos.setY(i, height);
            const snowLine = 0.42 + (hash3(vx, 2, vz) - 0.5) * 0.06;
            let color = rock.clone().lerp(shade, n);
            if (h < 0.22) color.lerp(pine, 0.55);
            if (h > snowLine) color.lerp(snow, Math.min(1, (h - snowLine) / 0.22));
            colors.push(color.r, color.g, color.b);
        }
        geo.computeVertexNormals();
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.92,
            metalness: 0
        }));
        mesh.position.copy(p).addScaledVector(side, s * 64).addScaledVector(flat, 20);
        mesh.position.y = p.y - 1;
        mesh.rotation.y = Math.atan2(flat.x, flat.z);
        scene.add(mesh);
    }
}

function facadeMaterial(glass, height) {
    return useFacade(glass ? coolFacade : warmFacade, 1, Math.max(1, height / 48));
}

function addSetbacks(group, mat, ledgeMat, base, height, steps) {
    let y0 = 0;
    steps.forEach(([scale, frac], index) => {
        const h = height * frac;
        const w = base * scale;
        const depth = w * 0.72;
        if (index > 0) {
            const lip = new THREE.Mesh(new THREE.BoxGeometry(w / scale * steps[index - 1][0] * 1.02, 0.55, depth / scale * steps[index - 1][0] * 0.74), ledgeMat);
            lip.position.y = y0;
            group.add(lip);
        }
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), mat);
        box.position.y = y0 + h / 2;
        group.add(box);
        y0 += h;
    });
    return y0;
}

function addNycTower(t, sideSign, offset, height, kind) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const glass = kind === 'glass' || kind === 'onewtc';
    const mat = facadeMaterial(glass, height);
    const ledge = new THREE.MeshStandardMaterial({ color: 0xddd4c6, roughness: 0.55, metalness: 0.12 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xe6edf2, metalness: 0.9, roughness: 0.2 });
    const base = kind === 'slab' ? 11 : kind === 'flatiron' ? 8 : 9;
    if (kind === 'empire') {
        const top = addSetbacks(group, mat, ledge, base, height * 0.78, [[1, 0.42], [0.72, 0.16], [0.5, 0.12], [0.34, 0.1], [0.2, 0.08]]);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.45, height * 0.28, 8), steel);
        mast.position.y = top + height * 0.12;
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, height * 0.08, 6), steel);
        tip.position.y = top + height * 0.28;
        group.add(mast, tip);
    } else if (kind === 'chrysler') {
        const top = addSetbacks(group, mat, ledge, base * 0.9, height * 0.62, [[1, 0.7], [0.78, 0.3]]);
        let y = top;
        [1, 0.72, 0.48, 0.3].forEach((scale) => {
            const h = height * 0.045;
            const drum = new THREE.Mesh(new THREE.CylinderGeometry(base * 0.28 * scale, base * 0.38 * scale, h, 8), steel);
            drum.position.y = y + h / 2;
            group.add(drum);
            y += h;
        });
        for (let i = 0; i < 8; i++) {
            const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.1, 0.16), steel);
            const a = (i / 8) * Math.PI * 2;
            rib.position.set(Math.cos(a) * base * 0.22, top + height * 0.07, Math.sin(a) * base * 0.22);
            group.add(rib);
        }
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.22, height * 0.16, 8), steel);
        spire.position.y = y + height * 0.07;
        group.add(spire);
    } else if (kind === 'onewtc') {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(base * 0.28, base * 0.5, height * 0.82, 8), mat);
        shaft.position.y = height * 0.41;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(base * 1.15, height * 0.08, base * 1.15), ledge);
        podium.position.y = height * 0.04;
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, height * 0.2, 8), steel);
        antenna.position.y = height * 0.9;
        group.add(shaft, podium, antenna);
    } else if (kind === 'flatiron') {
        const wedge = new THREE.Mesh(new THREE.CylinderGeometry(base * 0.55, base * 0.7, height * 0.92, 3), mat);
        wedge.position.y = height * 0.46;
        wedge.rotation.y = Math.PI / 6;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(base * 0.2, base * 0.38, height * 0.06, 3), ledge);
        cap.position.y = height * 0.95;
        cap.rotation.y = Math.PI / 6;
        group.add(wedge, cap);
    } else if (kind === 'woolworth') {
        const top = addSetbacks(group, mat, ledge, base * 0.72, height * 0.75, [[1, 0.55], [0.7, 0.2], [0.45, 0.15]]);
        const point = new THREE.Mesh(new THREE.ConeGeometry(base * 0.22, height * 0.22, 4), ledge);
        point.position.y = top + height * 0.1;
        point.rotation.y = Math.PI / 4;
        group.add(point);
    } else if (kind === 'slab') {
        addSetbacks(group, mat, ledge, base * 1.35, height, [[1, 0.62], [0.82, 0.22], [0.6, 0.16]]);
    } else {
        addSetbacks(group, mat, ledge, base * 0.85, height * 0.9, [[1, 0.5], [0.7, 0.22], [0.46, 0.16], [0.28, 0.12]]);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(base * 0.16, height * 0.1, 8), steel);
        crown.position.y = height * 0.94;
        group.add(crown);
    }
    group.position.copy(p).addScaledVector(side, sideSign * offset);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addBrewery(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const brick = new THREE.MeshStandardMaterial({ color: 0x7a4636, roughness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a211c, roughness: 0.75 });
    const steel = new THREE.MeshPhysicalMaterial({
        color: 0xd5dde4,
        metalness: 0.92,
        roughness: 0.22,
        envMap: carEnv,
        envMapIntensity: 0.45
    });
    const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.8, roughness: 0.32 });
    const warm = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb060, emissiveIntensity: 0.7 });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 9), brick);
    hall.position.y = 3.25;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.35, 9.5), dark);
    roof.position.y = 6.6;
    for (let i = -3; i <= 3; i++) {
        const window = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.12), warm);
        window.position.set(i * 2, 3.6, 4.55);
        group.add(window);
    }
    const dock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 2.4), dark);
    dock.position.set(-4.2, 1.15, 5.4);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 11, 10), brick);
    stack.position.set(6.2, 5.5, -1.5);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 10), dark);
    cap.position.set(6.2, 11.1, -1.5);
    const tanks = [[-10.2, 7.2, 1.6], [-10.2, 5.4, -1.4], [-7.4, 6.2, 0.2]];
    for (const [x, h, z] of tanks) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, h, 16), steel);
        tank.position.set(x, h / 2, z);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel);
        dome.position.set(x, h, z);
        group.add(tank, dome);
    }
    const kettle = new THREE.Mesh(new THREE.SphereGeometry(1.7, 18, 14), copper);
    kettle.position.set(2.4, 2.2, 5.6);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.2, 6), steel);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-4.2, 4.8, 2.2);
    group.add(hall, roof, dock, stack, cap, kettle, pipe);
    group.position.copy(p).addScaledVector(side, sideSign * 18);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

let palmettoBarkTex = null;
function palmettoBark() {
    if (palmettoBarkTex) return palmettoBarkTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#6d5646';
    g.fillRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 26) {
        const ox = (Math.floor(y / 26) % 2) * 16;
        for (let x = -20; x < 150; x += 32) {
            const px = x + ox;
            g.beginPath();
            g.moveTo(px, y);
            g.lineTo(px + 16, y + 13);
            g.lineTo(px, y + 26);
            g.lineTo(px - 16, y + 13);
            g.closePath();
            g.fillStyle = rand(y * 3 + x) > 0.45 ? '#7c624e' : '#4a3428';
            g.fill();
            g.strokeStyle = '#241810';
            g.lineWidth = 2;
            g.stroke();
        }
    }
    palmettoBarkTex = new THREE.CanvasTexture(c);
    palmettoBarkTex.colorSpace = THREE.SRGBColorSpace;
    palmettoBarkTex.wrapS = THREE.RepeatWrapping;
    palmettoBarkTex.wrapT = THREE.RepeatWrapping;
    palmettoBarkTex.repeat.set(1, 3);
    return palmettoBarkTex;
}

function addPalmetto(t, sideSign, scale) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ map: palmettoBark(), color: 0xffffff, roughness: 0.92 });
    const trunkH = 6.4 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.4 * scale, trunkH, 8), bark);
    trunk.position.y = trunkH / 2;
    trunk.rotation.z = (rand(t * 40) - 0.5) * 0.08;
    const crownshaft = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 10, 8), bark);
    crownshaft.scale.y = 0.72;
    crownshaft.position.y = trunkH * 0.96;
    group.add(trunk, crownshaft);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x314828, roughness: 0.7 });
    function addFrond(yaw, pitch, length, color) {
        const frond = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.05 * scale, length * 0.62, 5), stemMat);
        stem.position.y = length * 0.28;
        stem.rotation.x = 0.35;
        frond.add(stem);
        const leafMat = new THREE.MeshStandardMaterial({ color, roughness: 0.58, side: THREE.DoubleSide });
        for (let i = -5; i <= 5; i++) {
            const len = length * (1.05 - Math.abs(i) * 0.07);
            const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.22 * scale, len), leafMat);
            const spread = i * 0.16;
            leaf.position.set(Math.sin(spread) * length * 0.22, length * 0.62, Math.cos(spread) * 0.02);
            leaf.rotation.z = spread;
            leaf.rotation.x = -0.85 - Math.abs(i) * 0.04;
            frond.add(leaf);
        }
        frond.rotation.x = pitch;
        frond.rotation.y = yaw;
        frond.position.y = trunkH;
        group.add(frond);
    }
    for (let i = 0; i < 8; i++) {
        const yaw = (i / 8) * Math.PI * 2 + 0.2;
        const pitch = 0.7 + (i % 3) * 0.12;
        const green = i % 4 === 0 ? 0x6d8f3c : i % 2 === 0 ? 0x2c6a34 : 0x1c4e2a;
        addFrond(yaw, pitch, 3.4 * scale, green);
    }
    for (let i = 0; i < 6; i++) {
        addFrond((i / 6) * Math.PI * 2, 1.55, 2.4 * scale, 0x6b4a2a);
    }
    const offset = 9.5 + rand(t * 17) * 2.5;
    group.position.copy(p).addScaledVector(side, sideSign * offset);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addPalmettoRow(start, step, count) {
    for (let i = 0; i < count; i++) {
        const t = Math.min(0.985, Math.max(0.02, start + i * step));
        addPalmetto(t, i % 2 === 0 ? 1 : -1, 0.85 + rand(i * 9 + start * 40) * 0.55);
    }
}

function addWayside(t, sideSign, kind) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const brick = new THREE.MeshStandardMaterial({ color: kind === 'house' ? 0x8a7564 : 0x6e4638, roughness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241c18, roughness: 0.8 });
    const warm = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb060, emissiveIntensity: 0.55 });
    const road = sideSign > 0 ? 1 : -1;
    if (kind === 'warehouse') {
        const hall = new THREE.Mesh(new THREE.BoxGeometry(13, 5.2, 7.5), brick);
        hall.position.y = 2.6;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.28, 7.8), dark);
        roof.position.y = 5.3;
        const dock = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.1, 1.1), dark);
        dock.position.set(road * 2.2, 1.05, 4.1);
        group.add(hall, roof, dock);
        for (let i = -2; i <= 2; i++) {
            const window = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.1), warm);
            window.position.set(road * 6.55, 3.2, i * 1.3);
            group.add(window);
        }
    } else if (kind === 'house') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.1, 4.4), brick);
        body.position.y = 1.55;
        const roofL = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 4.8), dark);
        roofL.position.set(-1.35, 3.55, 0);
        roofL.rotation.z = 0.55;
        const roofR = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 4.8), dark);
        roofR.position.set(1.35, 3.55, 0);
        roofR.rotation.z = -0.55;
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.08), dark);
        door.position.set(road * 2.25, 0.85, 0.7);
        group.add(body, roofL, roofR, door);
        for (const z of [-1.1, 0.9]) {
            const window = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.7), warm);
            window.position.set(road * 2.25, 2, z);
            group.add(window);
        }
    } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 5.5), brick);
        body.position.y = 1.7;
        const awning = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.08, 1.6), dark);
        awning.position.set(road * 0.4, 3.15, 0);
        group.add(body, awning);
        for (let i = -2; i <= 2; i++) {
            const window = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.08), warm);
            window.position.set(i * 1.6, 1.8, 2.8);
            group.add(window);
        }
    }
    const offset = 15 + rand(t * 23) * 4;
    group.position.copy(p).addScaledVector(side, sideSign * offset);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function fillShoulders(a, b, every, startPad = 0.7, endPad = 0.4) {
    const t0 = tOf[a];
    const t1 = tOf[b];
    const kinds = ['warehouse', 'house', 'store', 'warehouse'];
    let i = 0;
    for (let t = t0 + every * startPad; t < t1 - every * endPad; t += every) {
        addWayside(t, i % 2 === 0 ? 1 : -1, kinds[i % kinds.length]);
        i++;
    }
}

function addChryslerHero(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const stone = facadeMaterial(false, 90);
    const steel = new THREE.MeshStandardMaterial({
        color: 0xe7edf2,
        metalness: 0.94,
        roughness: 0.16,
        emissive: 0x9aa8b6,
        emissiveIntensity: 0.28
    });
    const height = 128;
    const top = addSetbacks(group, stone, steel, 9, height * 0.58, [[1, 0.62], [0.78, 0.22], [0.58, 0.16]]);
    let y = top;
    for (let tier = 0; tier < 6; tier++) {
        const s = 1 - tier * 0.13;
        const archR = 3.6 * s;
        for (let a = 0; a < 4; a++) {
            const arch = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.11, 6, 14, Math.PI), steel);
            arch.rotation.y = a * Math.PI / 2;
            const ang = a * Math.PI / 2;
            arch.position.set(Math.sin(ang) * 0.8 * s, y, Math.cos(ang) * 0.8 * s);
            group.add(arch);
            const rib = new THREE.Mesh(new THREE.BoxGeometry(0.1, archR * 1.7, 0.1), steel);
            rib.position.set(Math.sin(ang) * (0.8 * s + archR * 0.15), y + archR * 0.7, Math.cos(ang) * (0.8 * s + archR * 0.15));
            group.add(rib);
        }
        if (tier === 0) {
            for (let c = 0; c < 4; c++) {
                const eagle = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 4), steel);
                const ang = c * Math.PI / 2 + Math.PI / 4;
                eagle.position.set(Math.sin(ang) * 3.1, y + 0.4, Math.cos(ang) * 3.1);
                eagle.rotation.z = Math.sin(ang) * 0.8;
                eagle.rotation.x = -Math.cos(ang) * 0.8;
                group.add(eagle);
            }
        }
        y += 3.4 * s + 1.2;
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 22, 8), steel);
    spire.position.y = y + 10;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 10, 6), steel);
    needle.position.y = y + 24;
    group.add(spire, needle);
    group.position.copy(p).addScaledVector(side, sideSign * 26);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z);
    scene.add(group);
}

function addFreedomTower(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const glass = facadeMaterial(true, 160);
    const steel = new THREE.MeshStandardMaterial({ color: 0xd5dee8, metalness: 0.9, roughness: 0.2 });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 16), glass);
    podium.position.y = 5;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7.4, 118, 8), glass);
    shaft.position.y = 69;
    for (let i = 0; i < 8; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 112, 0.55), steel);
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const r = 5.6;
        fin.position.set(Math.cos(a) * r, 68, Math.sin(a) * r);
        fin.lookAt(fin.position.x * 2, 68, fin.position.z * 2);
        group.add(fin);
    }
    const crown = new THREE.Mesh(new THREE.BoxGeometry(7.2, 8, 7.2), glass);
    crown.position.y = 132;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(8, 1.1, 8), steel);
    parapet.position.y = 128.2;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.38, 36, 8), steel);
    mast.position.y = 154;
    const band = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), steel);
    band.position.y = 142;
    const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 2 })
    );
    beacon.position.y = 172.5;
    group.add(podium, shaft, crown, parapet, mast, band, beacon);
    group.position.copy(p).addScaledVector(side, sideSign * 24);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI / 8;
    scene.add(group);
}

function addNycSkyline(t) {
    addChryslerHero(Math.max(0.02, t - 0.016), 1);
    addFreedomTower(Math.max(0.02, t - 0.006), -1);
    const kinds = ['deco', 'glass', 'slab', 'woolworth', 'flatiron', 'empire', 'deco', 'glass'];
    let n = 0;
    for (const side of [1, -1]) {
        for (let row = 0; row < 3; row++) {
            const count = 13;
            for (let i = 0; i < count; i++) {
                const shift = -0.078 + (i / (count - 1)) * 0.1 + row * 0.003;
                const offset = 40 + row * 16 + rand(n * 1.7 + 3) * 7;
                const height = (row === 2 ? 42 : 58) + rand(n * 4.1 + 1) * (row === 0 ? 80 : 48);
                addNycTower(
                    Math.min(tOf.liberty - 0.03, Math.max(0.02, t + shift)),
                    side,
                    offset,
                    height,
                    kinds[n % kinds.length]
                );
                n++;
            }
        }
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
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02
    });
    const leaf = gumLeafMap();
    gumLeafMat = new THREE.MeshStandardMaterial({
        map: leaf,
        color: 0xffffff,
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

function makeKangaroo(grazing, seed) {
    const roo = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0xb3a898, roughness: 0.88, metalness: 0.02, emissive: 0x2a261f, emissiveIntensity: 0.18 });
    const belly = new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.9, emissive: 0x2a261f, emissiveIntensity: 0.12 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2c2824, roughness: 0.7 });
    const body = new THREE.Group();
    for (const x of [-0.15, 0.15]) {
        const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 8), fur);
        foot.rotation.x = Math.PI / 2.15;
        foot.position.set(x, 0.06, 0.16);
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.42, 4, 8), fur);
        shin.position.set(x, 0.32, -0.02);
        shin.rotation.x = 0.35;
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), fur);
        thigh.scale.set(0.85, 1.25, 1.05);
        thigh.position.set(x, 0.62, -0.08);
        body.add(foot, shin, thigh);
    }
    const hips = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), fur);
    hips.scale.set(1.05, 0.9, 1.15);
    hips.position.set(0, 0.78, -0.06);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 5, 10), fur);
    torso.position.set(0, 1.12, 0.02);
    torso.rotation.x = grazing ? 0.95 : 0.08;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), belly);
    chest.scale.set(0.9, 1.1, 0.7);
    chest.position.set(0, 1.05, 0.12);
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), fur);
    neck.position.set(0, grazing ? 1.18 : 1.42, grazing ? 0.28 : 0.08);
    neck.rotation.x = grazing ? 1.05 : 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), fur);
    head.scale.set(0.82, 0.78, 1.2);
    head.position.set(0, grazing ? 1.05 : 1.6, grazing ? 0.48 : 0.18);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), belly);
    muzzle.scale.set(0.75, 0.65, 1.55);
    muzzle.position.set(0, grazing ? 0.99 : 1.55, grazing ? 0.62 : 0.32);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), dark);
    nose.position.set(0, grazing ? 0.99 : 1.53, grazing ? 0.66 : 0.36);
    body.add(hips, torso, chest, neck, head, muzzle, nose);
    for (const x of [-0.07, 0.07]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), fur);
        ear.scale.set(0.4, 2.7, 0.3);
        ear.position.set(x * 1.15, grazing ? 1.22 : 1.86, grazing ? 0.42 : 0.12);
        ear.rotation.z = x < 0 ? 0.28 : -0.28;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), dark);
        eye.position.set(x * 0.7, grazing ? 1.08 : 1.6, grazing ? 0.52 : 0.24);
        body.add(ear, eye);
    }
    for (const x of [-0.14, 0.14]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.22, 3, 6), fur);
        arm.position.set(x, grazing ? 0.92 : 1.08, grazing ? 0.22 : 0.16);
        arm.rotation.x = grazing ? 0.9 : 0.45;
        body.add(arm);
    }
    const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.7, -0.22),
        new THREE.Vector3(0.02, 0.42, -0.62),
        new THREE.Vector3(-0.02, 0.16, -1.05),
        new THREE.Vector3(0, 0.07, -1.38)
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.075, 8, false), fur);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), fur);
    tailTip.position.set(0, 0.07, -1.4);
    body.add(tail, tailTip);
    roo.add(body);
    roo.scale.setScalar(1.45);
    roo.rotation.y = seed;
    roo.traverse((obj) => {
        if (obj.isMesh) obj.castShadow = true;
    });
    return roo;
}

function addKangarooMob(t) {
    const spots = [
        [t - 0.014, 1, 8.8, false, 1],
        [t - 0.006, 1, 10.4, true, 1],
        [t + 0.004, -1, 8.9, false, -1],
        [t + 0.012, 1, 9.3, false, 1],
        [t + 0.02, -1, 10.6, true, -1]
    ];
    for (const [at, sideSign, offset, grazing, face] of spots) {
        const { p, side, tangent } = frameAt(Math.max(0.02, Math.min(0.98, at)));
        const roo = makeKangaroo(grazing, 0);
        const flat = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
        roo.position.copy(p).addScaledVector(side, sideSign * offset);
        roo.position.y = 0;
        roo.rotation.y = Math.atan2(flat.x, flat.z) + face * Math.PI / 2;
        scene.add(roo);
    }
}

function uluruTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#8a341c';
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2400; i++) {
        const warm = rand(i * 5) > 0.55;
        g.fillStyle = warm ? 'rgba(196,92,48,0.28)' : 'rgba(62,18,10,0.32)';
        g.fillRect(rand(i * 5 + 1) * 512, rand(i * 5 + 2) * 256, 3 + rand(i) * 8, 1 + rand(i + 3) * 3);
    }
    for (let x = 6; x < 512; x += 7) {
        g.strokeStyle = rand(x) > 0.5 ? 'rgba(48,12,8,0.35)' : 'rgba(168,70,36,0.22)';
        g.lineWidth = 1 + rand(x + 2) * 1.6;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 3, 80, x - 4, 160, x + 1, 256);
        g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
}

function makeUluru() {
    const lengthSeg = 56;
    const ring = 24;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= lengthSeg; i++) {
        const u = i / lengthSeg;
        const x = (u - 0.5) * 168;
        const end = Math.sin(Math.PI * Math.pow(u, 0.92));
        const crest = (30 + 4 * Math.sin(u * Math.PI) + 3.5 * Math.sin(u * Math.PI * 2.1 + 0.6) + (u < 0.28 ? (0.28 - u) * 18 : 0)) * Math.pow(Math.max(0.08, end), 0.42);
        const halfW = (28 + 4 * Math.sin(u * Math.PI * 1.4)) * Math.pow(Math.max(0.12, end), 0.62);
        for (let j = 0; j <= ring; j++) {
            const v = j / ring;
            const angle = Math.PI * v;
            const flute = Math.sin(u * 52 + v * 2.4) * 0.85 + Math.sin(u * 19) * 0.4;
            const wall = Math.pow(Math.sin(angle), 0.62);
            const y = wall * crest;
            const z = Math.cos(angle) * (halfW + flute) * (0.82 + 0.18 * Math.sin(angle));
            positions.push(x, Math.max(0, y), z);
            uvs.push(u, v);
        }
    }
    for (let i = 0; i < lengthSeg; i++) {
        for (let j = 0; j < ring; j++) {
            const a = i * (ring + 1) + j;
            const b = a + ring + 1;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const map = uluruTexture();
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.02,
        emissive: 0x4a180c,
        emissiveMap: map,
        emissiveIntensity: 0.28,
        side: THREE.DoubleSide
    }));
}

function addUluru(t) {
    const { p, tangent, side } = frameAt(t);
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    const rock = makeUluru();
    rock.position.copy(p).addScaledVector(flat, 158).addScaledVector(side, 198);
    rock.position.y = 0;
    rock.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI / 2;
    rock.scale.setScalar(1.4);
    scene.add(rock);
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

function libertyPatina() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#3d7d68';
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 2800; i++) {
        const bright = rand(i * 3) > 0.62;
        g.fillStyle = bright ? 'rgba(196,214,168,0.22)' : 'rgba(18,52,34,0.38)';
        g.fillRect(rand(i * 3 + 1) * 256, rand(i * 3 + 2) * 512, bright ? 10 : 5, 2 + rand(i) * 8);
    }
    for (let x = 8; x < 256; x += 17) {
        g.strokeStyle = 'rgba(12,40,26,0.28)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 6, 160, x - 8, 320, x + 2, 512);
        g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function libertyGranite() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#8d877c';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
        const v = rand(i * 7) > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(40,32,28,0.28)';
        g.fillStyle = v;
        g.fillRect(rand(i * 7 + 1) * 128, rand(i * 7 + 2) * 128, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function libertyTabletTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = '#4e9a68';
    g.fillRect(0, 0, 256, 384);
    g.strokeStyle = '#e7f0d8';
    g.lineWidth = 10;
    g.strokeRect(22, 22, 212, 340);
    g.fillStyle = '#f3f6ea';
    g.textAlign = 'center';
    g.font = '700 40px Georgia, Times, serif';
    g.fillText('JULY IV', 128, 160);
    g.font = '700 32px Georgia, Times, serif';
    g.fillText('MDCCLXXVI', 128, 214);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function libertyRobeGeometry() {
    const profile = [
        [0, 1.95],
        [0.4, 1.82],
        [1.4, 1.62],
        [2.6, 1.48],
        [3.7, 1.46],
        [4.6, 1.44],
        [5.3, 1.52],
        [5.75, 1.42]
    ];
    const pts = profile.map(([y, r]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(pts, 72);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const theta = Math.atan2(x, z);
        const radial = Math.hypot(x, z) || 0.001;
        const hem = 1 - Math.min(1, y / 5.6);
        const folds = Math.cos(theta * 11) * (0.07 + hem * 0.11);
        const deep = Math.cos(theta * 5 + 0.6) * (0.03 + hem * 0.05);
        const cascade = Math.sin(theta * 2.4 + 0.3) * 0.05 * hem;
        const frontRidge = Math.exp(-theta * theta * 1.4) * 0.06 * (0.35 + hem);
        const nr = radial + folds + deep + cascade + frontRidge;
        pos.setX(i, Math.sin(theta) * nr);
        pos.setZ(i, Math.cos(theta) * nr);
    }
    geo.computeVertexNormals();
    return geo;
}

function libertyStarShape(scale) {
    const shape = new THREE.Shape();
    const points = 11;
    for (let i = 0; i < points * 2; i++) {
        const radius = (i % 2 === 0 ? 6.8 : 5.05) * scale;
        const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
}

function libertyStarGeometry() {
    const shape = libertyStarShape(1);
    const hole = new THREE.Path();
    const inner = libertyStarShape(0.72);
    hole.moveTo(inner.getPoints()[0].x, inner.getPoints()[0].y);
    for (const pt of inner.getPoints().slice(1)) hole.lineTo(pt.x, pt.y);
    hole.closePath();
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 1.55,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 1
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0.15, 0);
    return geo;
}

function addLiberty(t) {
    const { p, tangent } = frameAt(t);
    const graniteMap = libertyGranite();
    const stone = new THREE.MeshStandardMaterial({
        color: 0xb7aea2,
        map: graniteMap,
        roughness: 0.94,
        metalness: 0
    });
    const copper = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: libertyPatina(),
        roughness: 0.56,
        metalness: 0.18,
        emissive: 0x14382c,
        emissiveIntensity: 0.28
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241c16, roughness: 0.8 });
    const gold = new THREE.MeshStandardMaterial({
        color: 0xe8b45a,
        emissive: 0xffc46a,
        emissiveIntensity: 0.85,
        metalness: 0.72,
        roughness: 0.28
    });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(libertyStarGeometry(), stone));
    const fortFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.35, 24), stone);
    fortFloor.position.y = 0.9;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.35, 6.4), stone);
    podium.position.y = 1.85;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.7, 5.3), stone);
    plinth.position.y = 2.85;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.15, 5.4, 4.15), stone);
    shaft.position.y = 5.85;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.38, 5.05), stone);
    cornice.position.y = 8.65;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.28, 5.45), stone);
    deck.position.y = 8.96;
    group.add(fortFloor, podium, plinth, shaft, cornice, deck);
    const mortar = new THREE.MeshStandardMaterial({ color: 0x6d665c, roughness: 0.96 });
    for (let i = 0; i < 6; i++) {
        const course = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.055, 4.22), mortar);
        course.position.y = 3.45 + i * 0.82;
        group.add(course);
    }
    for (const x of [-1.85, 1.85]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.1, 4.28), stone);
        pier.position.set(x, 5.85, 0);
        group.add(pier);
    }
    for (let i = 0; i < 16; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), stone);
        const angle = (i / 16) * Math.PI * 2;
        post.position.set(Math.sin(angle) * 2.45, 9.3, Math.cos(angle) * 2.45);
        group.add(post);
    }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.04, 6, 32), stone);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 9.56;
    group.add(rail);
    const doorShape = new THREE.Shape();
    doorShape.moveTo(-0.42, 0);
    doorShape.lineTo(-0.42, 0.95);
    doorShape.absarc(0, 0.95, 0.42, Math.PI, 0, true);
    doorShape.lineTo(0.42, 0);
    doorShape.closePath();
    const door = new THREE.Mesh(new THREE.ShapeGeometry(doorShape), dark);
    door.position.set(0, 3.35, 2.1);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.16), stone);
    jambL.position.set(-0.54, 4.05, 2.12);
    const jambR = jambL.clone();
    jambR.position.x = 0.54;
    const archStone = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.1, 6, 14, Math.PI), stone);
    archStone.position.set(0, 4.3, 2.12);
    group.add(door, jambL, jambR, archStone);
    for (const x of [-1.05, 1.05]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.08), dark);
        slit.position.set(x, 6.55, 2.1);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.12), stone);
        lintel.position.set(x, 7.18, 2.12);
        group.add(slit, lintel);
    }

    const robe = new THREE.Mesh(libertyRobeGeometry(), copper);
    robe.position.y = 9.15;
    group.add(robe);
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 12), copper);
    shoulders.scale.set(2.05, 0.55, 0.95);
    shoulders.position.set(0, 14.85, 0.02);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), copper);
    chest.scale.set(1.2, 0.9, 0.72);
    chest.position.set(0, 14.15, 0.2);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.46, 12), copper);
    neck.position.set(0, 15.4, 0.06);
    group.add(shoulders, chest, neck);

    const head = new THREE.Group();
    head.position.set(0, 16.15, 0.1);
    const face = copper.clone();
    face.emissiveIntensity = 0.42;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 16), face);
    skull.scale.set(0.9, 1.08, 0.94);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), copper);
    jaw.scale.set(0.82, 0.68, 0.88);
    jaw.position.set(0, -0.28, 0.1);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.16), copper);
    brow.position.set(0, 0.14, 0.5);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), copper);
    nose.scale.set(0.7, 1.2, 1.35);
    nose.position.set(0, -0.02, 0.62);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.08), copper);
    lip.position.set(0, -0.28, 0.52);
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), copper);
    chin.position.set(0, -0.44, 0.24);
    for (const x of [-0.17, 0.17]) {
        const lid = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), copper);
        lid.scale.set(1.35, 0.42, 0.7);
        lid.position.set(x * 1.25, 0.05, 0.5);
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dark);
        socket.position.set(x * 1.25, 0.04, 0.55);
        head.add(lid, socket);
    }
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), copper);
    hair.scale.set(1.02, 0.82, 0.78);
    hair.position.set(0, 0.08, -0.1);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.14, 18), copper);
    band.position.y = 0.38;
    head.add(skull, jaw, brow, nose, lip, chin, hair, band);
    for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * 0.72 + (i / 6) * Math.PI * 1.44;
        const ray = new THREE.Group();
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.22), copper);
        slab.position.y = 0.58;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), copper);
        tip.position.y = 1.28;
        const window = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.1), dark);
        window.position.set(0, 0.52, 0.08);
        ray.add(slab, tip, window);
        ray.position.set(Math.sin(angle) * 0.42, 0.42, Math.cos(angle) * 0.28);
        ray.rotation.z = -Math.sin(angle) * 0.55;
        ray.rotation.x = Math.cos(angle) * 0.18;
        head.add(ray);
    }
    group.add(head);

    const mantle = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.75, 14.75, 0.15),
            new THREE.Vector3(0.38, 13.4, 0.78),
            new THREE.Vector3(-0.12, 11.5, 1.05),
            new THREE.Vector3(-0.32, 9.7, 1.15)
        ]), 24, 0.16, 7, false),
        copper
    );
    group.add(mantle);

    const torchArm = new THREE.Group();
    torchArm.position.set(-0.85, 14.85, 0.08);
    torchArm.rotation.z = 0.18;
    torchArm.rotation.x = -0.12;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.15, 5, 10), copper);
    upper.position.y = 0.75;
    const elbow = new THREE.Group();
    elbow.position.y = 1.4;
    elbow.rotation.z = -0.08;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.05, 5, 10), copper);
    forearm.position.y = 0.65;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), copper);
    hand.scale.set(0.85, 1.15, 0.7);
    hand.position.y = 1.28;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), gold);
    handle.position.y = 1.55;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.12, 0.32, 12), gold);
    cup.position.y = 1.86;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold);
    bowl.position.y = 1.98;
    for (const [dx, h, lean] of [[0, 0.85, 0], [-0.12, 0.58, 0.28], [0.13, 0.64, -0.32], [0.03, 0.42, 0.12]]) {
        const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.09, h, 7), gold);
        tongue.position.set(dx, 2.15 + h / 2, 0.02);
        tongue.rotation.z = lean;
        elbow.add(tongue);
    }
    const torchGlow = new THREE.PointLight(0xffc56a, 2.2, 6, 2);
    torchGlow.position.set(0, 2.45, 0.05);
    elbow.add(forearm, hand, handle, cup, bowl, torchGlow);
    torchArm.add(upper, elbow);
    group.add(torchArm);

    const tabletArm = new THREE.Group();
    tabletArm.position.set(0.82, 14.65, 0.12);
    tabletArm.rotation.z = -0.85;
    tabletArm.rotation.x = -0.35;
    const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.85, 4, 8), copper);
    leftUpper.position.y = 0.5;
    const tabletPivot = new THREE.Group();
    tabletPivot.position.y = 1.0;
    tabletPivot.rotation.z = 1.15;
    tabletPivot.rotation.x = 0.35;
    const leftFore = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.7, 4, 8), copper);
    leftFore.position.y = 0.38;
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.1), copper);
    tablet.position.set(0.08, 0.2, 0.42);
    const inscription = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 1.18),
        new THREE.MeshStandardMaterial({
            map: libertyTabletTexture(),
            roughness: 0.55,
            metalness: 0.12,
            emissive: 0x163024,
            emissiveIntensity: 0.35
        })
    );
    inscription.position.set(0.08, 0.2, 0.48);
    tabletPivot.add(leftFore, tablet, inscription);
    tabletArm.add(leftUpper, tabletPivot);
    group.add(tabletArm);

    for (const x of [-0.28, 0.34]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.52), copper);
        foot.position.set(x, 9.22, 0.78);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.07), copper);
        strap.position.set(x, 9.3, 0.68);
        group.add(foot, strap);
    }
    for (let i = 0; i < 5; i++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 10), copper);
        link.position.set(-0.7 + i * 0.18, 9.26, 1.12);
        link.rotation.x = Math.PI / 2;
        link.rotation.z = i * 0.4;
        group.add(link);
    }
    const fill = new THREE.PointLight(0xc5ddd0, 3.4, 26, 2);
    fill.position.set(0, 13.8, 8);
    fill.intensity = 4.2;
    group.add(fill);

    group.scale.setScalar(0.81);
    group.position.copy(p);
    group.position.y = p.y;
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    flat.normalize();
    group.rotation.y = Math.atan2(flat.x, flat.z) + Math.PI;
    const water = new THREE.Mesh(
        new THREE.CircleGeometry(26, 28),
        new THREE.MeshStandardMaterial({
            color: 0x0c242e,
            roughness: 0.42,
            metalness: 0.08,
            envMap: carEnv,
            envMapIntensity: 0.18
        })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(p.x, -0.02, p.z);
    scene.add(group, water);
}

function addLibertyBackdrop(t) {
    const blocks = [
        [0.012, 1, 16, 14, 9],
        [0.014, -1, 15, 12, 8],
        [0.018, 1, 20, 18, 10],
        [0.02, -1, 18, 16, 9],
        [0.024, 1, 14, 11, 8],
        [0.026, -1, 22, 15, 10]
    ];
    for (const [shift, side, offset, h, w] of blocks) {
        addBuilding(Math.min(0.992, t + shift), side, {
            w,
            h,
            d: 8,
            offset,
            cool: shift > 0.02
        });
    }
}

function addStreetlight(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.75, roughness: 0.32 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 6.4, 8), metal);
    pole.position.y = 3.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.05), metal);
    arm.position.set(sideSign * 0.7, 6.35, 0);
    const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.07, 0.22),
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
}

function lightsBetween(a, b, every, endPad = 0) {
    const t0 = tOf[a];
    const t1 = tOf[b] - endPad;
    const count = Math.max(3, Math.round((t1 - t0) / every));
    for (let i = 1; i < count; i++) addStreetlight(t0 + (t1 - t0) * (i / count), i % 2 === 0 ? 1 : -1);
}

function makeFlame() {
    const flame = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
        color: 0xff4d10,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const innerMat = new THREE.MeshBasicMaterial({
        color: 0xfff4c8,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.7, 9), outerMat);
    outer.rotation.x = -Math.PI / 2;
    outer.position.z = -0.85;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.95, 8), innerMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.z = -0.48;
    flame.add(outer, inner);
    flame.userData.outerMat = outerMat;
    flame.visible = false;
    return flame;
}

function buildCar() {
    const car = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
        color: 0x0c0b0a,
        metalness: 0.7,
        roughness: 0.28,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMap: carEnv,
        envMapIntensity: 0.22
    });
    const glass = new THREE.MeshPhysicalMaterial({
        color: 0x05070c,
        metalness: 0,
        roughness: 0.02,
        transparent: true,
        opacity: 0.72,
        envMap: carEnv,
        envMapIntensity: 1
    });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a00, emissiveIntensity: 5 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xfff1cc, emissiveIntensity: 6 });
    const carbon = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.45 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc5ccd4, metalness: 0.92, roughness: 0.18 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.3, 3.55), paint);
    body.position.set(0, 0.4, 0.02);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.05), paint);
    nose.position.set(0, 0.38, 1.82);
    nose.rotation.x = -0.2;
    const noseTip = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.48), paint);
    noseTip.position.set(0, 0.34, 2.28);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 1.2), glass);
    cabin.position.set(0, 0.66, 0.12);
    cabin.rotation.x = -0.16;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.04, 0.85), paint);
    roof.position.set(0, 0.8, 0.02);
    const engineCover = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.15), paint);
    engineCover.position.set(0, 0.58, -0.98);
    const haunchL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 1.55), paint);
    haunchL.position.set(-0.92, 0.48, -0.62);
    const haunchR = haunchL.clone();
    haunchR.position.x = 0.92;
    const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.3), carbon);
    skirtL.position.set(-0.98, 0.22, 0.1);
    const skirtR = skirtL.clone();
    skirtR.position.x = 0.98;
    const intakeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), carbon);
    intakeL.position.set(-0.9, 0.46, 0.32);
    const intakeR = intakeL.clone();
    intakeR.position.x = 0.9;
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.035, 0.36), carbon);
    splitter.position.set(0, 0.2, 2.12);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.04, 0.38), carbon);
    wing.position.set(0, 1.14, -1.82);
    const endL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.38), carbon);
    endL.position.set(-1.06, 1.02, -1.82);
    const endR = endL.clone();
    endR.position.x = 1.06;
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.07), paint);
    strutL.position.set(-0.52, 0.88, -1.78);
    const strutR = strutL.clone();
    strutR.position.x = 0.52;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.04), tailMat);
    tail.position.set(0, 0.54, -1.78);
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.05), lampMat);
    hlL.position.set(-0.48, 0.36, 2.52);
    hlL.rotation.y = 0.18;
    const hlR = hlL.clone();
    hlR.position.x = 0.48;
    hlR.rotation.y = -0.18;
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.32), carbon);
    diffuser.position.set(0, 0.24, -1.92);
    const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), paint);
    mirrorL.position.set(-0.92, 0.7, 0.42);
    const mirrorR = mirrorL.clone();
    mirrorR.position.x = 0.92;
    car.add(body, nose, noseTip, cabin, roof, engineCover, haunchL, haunchR, skirtL, skirtR, intakeL, intakeR, splitter, wing, endL, endR, strutL, strutR, tail, hlL, hlR, diffuser, mirrorL, mirrorR);
    for (const finX of [-0.42, 0, 0.42]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.28), carbon);
        fin.position.set(finX, 0.28, -1.98);
        car.add(fin);
    }

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7, metalness: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe2, metalness: 0.95, roughness: 0.16 });
    const wheels = [];
    const wheelSpots = [
        [-1.08, 0.32, 1.32, 0.32, 0.24],
        [1.08, 0.32, 1.32, 0.32, 0.24],
        [-1.14, 0.34, -1.22, 0.36, 0.32],
        [1.14, 0.34, -1.22, 0.36, 0.32]
    ];
    for (const [wx, wy, wz, radius, width] of wheelSpots) {
        const wheel = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, radius * 0.28, 10, 22), wheelMat);
        tire.rotation.y = Math.PI / 2;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.04, 12), rimMat);
        hub.rotation.z = Math.PI / 2;
        const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.58, 0.016, 6, 20), rimMat);
        lip.rotation.y = Math.PI / 2;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, 0.03, 16), rimMat);
        disc.rotation.z = Math.PI / 2;
        wheel.add(tire, hub, lip, disc);
        for (let s = 0; s < 5; s++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(width * 0.18, radius * 0.5, 0.018), rimMat);
            spoke.position.y = radius * 0.3;
            spoke.rotation.x = (s / 5) * Math.PI * 2;
            wheel.add(spoke);
        }
        wheel.position.set(wx, wy, wz);
        car.add(wheel);
        wheels.push(wheel);
    }

    const flames = [];
    for (const x of [-0.58, -0.32, 0.32, 0.58]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.16, 10), metal);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(x, 0.34, -2.12);
        const flame = makeFlame();
        flame.position.set(x, 0.34, -2.2);
        car.add(tip, flame);
        flames.push(flame);
    }

    const spotL = new THREE.SpotLight(0xfff2d4, 80, 55, 0.48, 0.65, 1.2);
    spotL.position.set(-0.35, 0.48, 2.3);
    const targetL = new THREE.Object3D();
    targetL.position.set(-0.35, 0.1, 28);
    const spotR = spotL.clone();
    spotR.position.x = 0.35;
    const targetR = new THREE.Object3D();
    targetR.position.set(0.35, 0.1, 28);
    car.add(spotL, targetL, spotR, targetR);
    spotL.target = targetL;
    spotR.target = targetR;

    const tailGlow = new THREE.PointLight(0xff2208, 4, 7, 2);
    tailGlow.position.set(0, 0.58, -2.15);
    car.add(tailGlow);

    car.traverse((obj) => {
        if (obj.isMesh) obj.castShadow = true;
    });
    for (const flame of flames) {
        flame.traverse((obj) => {
            if (obj.isMesh) obj.castShadow = false;
        });
    }

    car.userData.wheels = wheels;
    car.userData.flames = flames;
    car.userData.tailGlow = tailGlow;
    scene.add(car);
    return car;
}

function buildPlane() {
    const plane = new THREE.Group();
    const skin = new THREE.MeshPhysicalMaterial({
        color: 0x14110f,
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMap: carEnv,
        envMapIntensity: 0.28
    });
    const belly = new THREE.MeshPhysicalMaterial({
        color: 0x2a241e,
        metalness: 0.55,
        roughness: 0.38,
        clearcoat: 0.6,
        clearcoatRoughness: 0.18,
        envMap: carEnv,
        envMapIntensity: 0.16
    });
    const metal = new THREE.MeshStandardMaterial({ color: 0xb7c0c8, metalness: 0.92, roughness: 0.18 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.7, roughness: 0.32 });
    const hot = new THREE.MeshStandardMaterial({ color: 0x2a140c, emissive: 0xff6a2a, emissiveIntensity: 0.7, roughness: 0.4 });
    const glass = new THREE.MeshPhysicalMaterial({
        color: 0x071018,
        metalness: 0.1,
        roughness: 0.04,
        transmission: 0.55,
        thickness: 0.2,
        transparent: true,
        opacity: 0.72,
        envMap: carEnv,
        envMapIntensity: 0.8
    });
    const windowMat = new THREE.MeshStandardMaterial({
        color: 0xc8d4de,
        emissive: 0xfff1d4,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.2
    });
    const profile = [
        [0.01, -4.15],
        [0.14, -3.95],
        [0.34, -3.6],
        [0.52, -3.05],
        [0.64, -2.2],
        [0.72, -1.1],
        [0.76, 0.2],
        [0.75, 1.5],
        [0.66, 2.55],
        [0.48, 3.4],
        [0.26, 4.15],
        [0.08, 4.6],
        [0.0, 4.78]
    ].map(([r, z]) => new THREE.Vector2(r, z));
    const fuseGeo = new THREE.LatheGeometry(profile, 32);
    fuseGeo.rotateX(Math.PI / 2);
    const fuse = new THREE.Mesh(fuseGeo, skin);
    const underside = new THREE.Mesh(fuseGeo, belly);
    underside.scale.y = 0.55;
    underside.position.y = -0.28;
    plane.add(fuse, underside);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.15, -0.78);
    wingShape.lineTo(5.2, -1.55);
    wingShape.lineTo(5.05, -0.38);
    wingShape.lineTo(0.15, 0.78);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.045,
        bevelSegments: 2
    });
    wingGeo.rotateX(Math.PI / 2);
    wingGeo.translate(0, 0.08, 0.15);
    const rightWing = new THREE.Mesh(wingGeo, skin);
    rightWing.rotation.z = 0.07;
    const leftGeo = wingGeo.clone();
    leftGeo.scale(-1, 1, 1);
    leftGeo.computeVertexNormals();
    const leftWing = new THREE.Mesh(leftGeo, skin);
    leftWing.rotation.z = -0.07;
    const flapGeo = new THREE.BoxGeometry(1.7, 0.03, 0.22);
    for (const [wing, side] of [[rightWing, 1], [leftWing, -1]]) {
        const flap = new THREE.Mesh(flapGeo, belly);
        flap.position.set(side * 2.15, -0.02, -0.95);
        flap.rotation.y = side * -0.12;
        const aileron = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.025, 0.18), belly);
        aileron.position.set(side * 3.85, 0.0, -1.22);
        aileron.rotation.y = side * -0.16;
        const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.38), skin);
        winglet.position.set(side * 5.12, 0.38, -0.82);
        winglet.rotation.z = side * -0.22;
        wing.add(flap, aileron, winglet);
        const fairing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), skin);
        fairing.scale.set(1.1, 0.55, 1.8);
        fairing.position.set(side * 0.85, 0.02, 0.2);
        plane.add(fairing);
    }
    plane.add(rightWing, leftWing);

    const finShape = new THREE.Shape();
    finShape.moveTo(-0.15, 0);
    finShape.lineTo(1.35, 0.05);
    finShape.lineTo(0.72, 1.85);
    finShape.lineTo(-0.05, 1.95);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
    finGeo.rotateY(Math.PI / 2);
    finGeo.translate(0, 0.35, -3.15);
    plane.add(new THREE.Mesh(finGeo, skin));
    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.15, 0.42), belly);
    rudder.position.set(0, 1.55, -3.55);
    plane.add(rudder);

    const tailShape = new THREE.Shape();
    tailShape.moveTo(0.1, -0.28);
    tailShape.lineTo(1.85, -0.62);
    tailShape.lineTo(1.75, -0.22);
    tailShape.lineTo(0.1, 0.22);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 1 });
    tailGeo.rotateX(Math.PI / 2);
    tailGeo.translate(0, 2.22, -3.35);
    const rightTail = new THREE.Mesh(tailGeo, skin);
    const leftTailGeo = tailGeo.clone();
    leftTailGeo.scale(-1, 1, 1);
    leftTailGeo.computeVertexNormals();
    const leftTail = new THREE.Mesh(leftTailGeo, skin);
    plane.add(rightTail, leftTail);

    const addEngine = (x) => {
        const engine = new THREE.Group();
        const cowling = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 1.85, 20), darkMetal);
        cowling.rotation.x = Math.PI / 2;
        const lip = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 20), metal);
        lip.position.z = 0.92;
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), new THREE.MeshStandardMaterial({ color: 0x121418, metalness: 0.4, roughness: 0.45 }));
        fan.position.z = 0.84;
        for (let i = 0; i < 8; i++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.02), metal);
            const a = (i / 8) * Math.PI * 2;
            blade.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.86);
            blade.rotation.z = a;
            engine.add(blade);
        }
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.32, 16), metal);
        nozzle.rotation.x = Math.PI / 2;
        nozzle.position.z = -1.02;
        const core = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), hot);
        core.position.z = -1.16;
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.7), skin);
        pylon.position.set(x > 0 ? -0.28 : 0.28, 0.22, 0.1);
        engine.add(cowling, lip, fan, nozzle, core, pylon);
        engine.position.set(x, 0.05, -2.55);
        return engine;
    };
    plane.add(addEngine(-0.95), addEngine(0.95));

    for (let i = 0; i < 9; i++) {
        const z = -1.15 + i * 0.38;
        for (const x of [-0.74, 0.74]) {
            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.2), windowMat);
            pane.position.set(x, 0.16, z);
            plane.add(pane);
        }
    }
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.42), glass);
    windshield.position.set(0, 0.32, 3.55);
    windshield.rotation.x = -0.45;
    const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.36), glass);
    sideGlassL.position.set(-0.32, 0.28, 3.35);
    sideGlassL.rotation.y = 0.4;
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 0.32;
    sideGlassR.rotation.y = -0.4;
    plane.add(windshield, sideGlassL, sideGlassR);

    for (let i = 0; i < 6; i++) {
        const seam = new THREE.Mesh(new THREE.TorusGeometry(0.73 - i * 0.01, 0.008, 4, 28), darkMetal);
        seam.position.set(0, 0, -2.4 + i * 0.85);
        plane.add(seam);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.7, 0.38), belly);
    door.position.set(0.75, -0.05, 1.85);

    const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 2 });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), beaconMat);
    beacon.position.set(0, 0.78, 0.4);
    const tailWhite = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.07, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xfff6ea, emissive: 0xfff4e0, emissiveIntensity: 2.2 })
    );
    tailWhite.position.set(0, 0.42, -4.05);
    const navL = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xff2430, emissive: 0xff1a28, emissiveIntensity: 2.4 })
    );
    navL.position.set(-5.15, 0.42, -0.85);
    const navR = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x39e07a, emissive: 0x1ec86a, emissiveIntensity: 2.4 })
    );
    navR.position.set(5.15, 0.42, -0.85);
    const strobeMat = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, emissive: 0xf7fbff, emissiveIntensity: 0.4 });
    const strobeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), strobeMat);
    strobeL.position.set(-4.7, 0.28, -0.7);
    const strobeR = strobeL.clone();
    strobeR.position.x = 4.7;
    plane.add(door, beacon, tailWhite, navL, navR, strobeL, strobeR);
    plane.userData.beacon = beacon;
    plane.userData.strobes = [strobeL, strobeR];
    plane.visible = false;
    scene.add(plane);
    return plane;
}

const placeSigns = [];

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
    ground.receiveShadow = true;
    scene.add(ground);

    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(1800, 48, 24),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                top: { value: new THREE.Color(0x050814) },
                horizon: { value: new THREE.Color(0x2a1810) }
            },
            vertexShader: `
                varying vec3 vPos;
                void main() {
                    vPos = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vPos;
                uniform vec3 top;
                uniform vec3 horizon;
                void main() {
                    vec3 dir = normalize(vPos);
                    float h = dir.y;
                    float f = smoothstep(-0.04, 0.62, h);
                    vec3 col = mix(horizon, top, f);
                    float band = smoothstep(0.22, 0.0, h) * smoothstep(-0.15, 0.04, h);
                    col += vec3(0.16, 0.07, 0.025) * band;
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        })
    );
    const starCount = 380;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const theta = rand(i * 9.1) * Math.PI * 2;
        const y = 0.08 + rand(i * 4.7) * 0.9;
        const ring = Math.sqrt(Math.max(0, 1 - y * y));
        const radius = 1500;
        starPositions[i * 3] = Math.cos(theta) * ring * radius;
        starPositions[i * 3 + 1] = y * radius;
        starPositions[i * 3 + 2] = Math.sin(theta) * ring * radius;
        const tw = 0.72 + rand(i * 2.2) * 0.28;
        starColors[i * 3] = tw;
        starColors[i * 3 + 1] = tw * 0.98;
        starColors[i * 3 + 2] = 0.92 + rand(i * 1.3) * 0.08;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    sky.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
        size: 1.7,
        sizeAttenuation: false,
        vertexColors: true,
        depthWrite: false,
        transparent: true,
        opacity: 0.95
    })));
    const moonDisc = new THREE.Mesh(
        new THREE.SphereGeometry(22, 24, 16),
        new THREE.MeshBasicMaterial({ color: 0xf4f0e4, depthWrite: false })
    );
    moonDisc.position.set(-260, 480, 140);
    sky.add(moonDisc);
    sky.name = 'sky';
    scene.add(sky);
    buildRoad();

    const dallas = { count: 6, step: 0.004, w: [12, 6], h: [8, 16], d: [10, 4], offset: 16, color: 0x2a2420, glow: 0.32, cool: false };
    const austin = { count: 6, step: 0.004, w: [11, 5], h: [16, 36], d: [11, 4], offset: 16, color: 0x161820, glow: 0.5, cool: false };
    const denver = { count: 5, step: 0.004, w: [10, 5], h: [12, 28], d: [10, 4], offset: 17, color: 0x1c2630, glow: 0.4, cool: true };
    const charleston = { count: 5, step: 0.0035, w: [12, 4], h: [6, 8], d: [10, 3], offset: 15, color: 0x2c2622, glow: 0.26, cool: false };
    addBlock(tOf['dallas-1'], dallas);
    addReunion(tOf['dallas-1'], 1, true);
    addBlock(tOf['austin-1'], austin);
    addCapitol(tOf['austin-1'], 1);
    addUtTower(tOf['ut-1'], 1);
    addBlock(tOf['ut-2'], austin);
    addBlock(tOf['dallas-2'], dallas);
    addReunion(Math.max(0.02, tOf['dallas-2'] - 0.02), -1);
    addBlock(tOf.denver, denver);
    addMountains(tOf.denver);
    addBrewery(Math.max(0.02, tOf.denver - 0.032), -1);
    addBlock(tOf.charleston, charleston);
    addChurch(Math.min(0.99, tOf.charleston + 0.01), 1, 1.05);
    addChurch(Math.min(0.99, tOf.charleston + 0.02), -1, 0.82);
    addGolfCart(Math.min(0.99, tOf.charleston + 0.034), 1);
    addPalmettoRow(tOf.charleston - 0.044, 0.0065, 5);
    addPalmettoRow(tOf.charleston + 0.048, 0.0065, 5);
    const { p, side } = frameAt(tOf.charleston);
    const water = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 240),
        new THREE.MeshPhysicalMaterial({
            color: 0x071820,
            roughness: 0.06,
            metalness: 0.25,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
            envMap: carEnv,
            envMapIntensity: 0.55
        })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.copy(p).addScaledVector(side, -42);
    water.position.y = -0.15;
    scene.add(water);
    addBlock(tOf['austin-2'], austin);
    addCapitol(Math.max(0.02, tOf['austin-2'] - 0.02), -1);
    addFrostTower(tOf['austin-owl'], 1);
    addSailTower(tOf['austin-sail'], -1);
    addJengaTower(tOf['austin-jenga'], 1);
    fillCity('austin-2', 'austin-owl', 0.0055, 1.6, 1.5);
    fillCity('austin-owl', 'cake', 0.0055, 1.5, 1.3);
    fillCity('cake', 'austin-sail', 0.0055, 1.3, 1.5);
    fillCity('austin-sail', 'imo', 0.0055, 1.5, 1.3);
    fillCity('imo', 'austin-jenga', 0.0055, 1.3, 1.5);
    fillCity('austin-jenga', 'austin-out', 0.0055, 1.5, 0.8);
    addNycSkyline(tOf.newyork);
    addPisellino(Math.max(0.02, tOf.newyork - 0.05), 1);
    addLiberty(tOf.liberty);
    addLibertyBackdrop(tOf.liberty);

    for (const [label, key] of [['DALLAS', 'dallas-1'], ['AUSTIN', 'austin-1'], ['DALLAS', 'dallas-2'], ['DENVER', 'denver'], ['CHARLESTON', 'charleston'], ['AUSTIN', 'austin-2'], ['NEW YORK', 'newyork']]) {
        addSign(label, tOf[key], 8.4, label.length > 8 ? 12 : 9, '#f4efe6');
    }
    addPlace(Math.min(0.97, tOf.smu + 0.014), -1, 'SMU', '#f2d7b5', 'school');
    addPlace(tOf.council, 1, 'Dallas City Council', '#f4efe4', 'work');
    addPlace(tOf.hodges, -1, 'Hodges Capital Management', '#f7f1e4', 'work');
    addGumCourt(tOf.anu, 1);
    addKangarooMob(tOf.anu);
    addUluru(tOf.anu);
    addPlace(tOf['ut-1'], -1, 'University of Texas at Austin', '#ffb060', 'ut');
    addPlace(tOf.anu, 1, 'The Australian National University', '#d5f6ff', 'anu');
    addPlace(Math.min(0.97, tOf['ut-2'] + 0.02), 1, 'University of Texas at Austin', '#ffb060', 'ut2');
    addPlace(Math.min(0.97, tOf.org + 0.012), -1, 'Owner Resource Group', '#fff7ef', 'work');
    addPlace(tOf.amd, 1, 'AMD', '#d9f6ff', 'work');
    addPlace(tOf.allegro, 1, 'ALLEGRO', '#f7f1e4', 'landmark');
    addPlace(Math.min(0.97, tOf.startup + 0.012), 1, 'STARTUP', '#f7f1e4', 'work');
    addPlace(tOf.ghx, -1, 'GHX', '#c8f5d4', 'work');
    addPlace(tOf.cake, 1, 'CAKE', '#fff7ef', 'small');
    addPlace(tOf.imo, -1, 'IMO HEALTH', '#d9f6ff', 'work');

    fillShoulders('hodges', 'austin-1', 0.012);
    fillShoulders('amd', 'dallas-2', 0.013);
    fillShoulders('allegro', 'denver', 0.014, 0.7, 2.8);
    fillShoulders('ghx', 'charleston', 0.016, 0.7, 3.4);
    fillShoulders('charleston', 'austin-2', 0.015, 6, 0.6);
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
function mergeScenery() {
    const chunk = 250;
    const batches = new Map();
    const center = new THREE.Vector3();
    scene.updateMatrixWorld(true);

    scene.traverse((mesh) => {
        const material = mesh.material;
        if (!mesh.isMesh || mesh.children.length || Array.isArray(material)) return;
        if (material.isShaderMaterial || (material.transparent && !material.alphaTest) || placeSigns.includes(mesh)) return;
        for (let o = mesh; o; o = o.parent) if (o.name === 'sky' || !o.visible) return;
        mesh.geometry.computeBoundingSphere();
        if (mesh.geometry.boundingSphere.radius > chunk) return;

        const maps = Object.keys(material).filter((key) => material[key]?.isTexture && key !== 'envMap');
        for (const key of maps) material[key].updateMatrix();
        const uv = maps.length ? material[maps[0]].matrix : null;
        if (maps.some((key) => !material[key].matrix.equals(uv))) return;

        center.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
        const key = [
            Math.floor(center.z / chunk), mesh.castShadow, mesh.receiveShadow,
            Boolean(mesh.geometry.attributes.color), materialKey(material)
        ].join('|');
        if (!batches.has(key)) batches.set(key, { material, maps, items: [] });
        batches.get(key).items.push({ mesh, uv });
    });

    for (const { material, maps, items } of batches.values()) {
        if (items.length < 2) continue;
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
        for (const { mesh } of items) mesh.removeFromParent();
    }
}

buildWorld();
mergeScenery();
const car = buildCar();
const sky = scene.getObjectByName('sky');
const contact = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
);
contact.rotation.x = -Math.PI / 2;
scene.add(contact);

scene.add(new THREE.AmbientLight(0x6a7a90, 0.22));
scene.add(new THREE.HemisphereLight(0x1a2744, 0x1a100c, 0.38));
const moon = new THREE.DirectionalLight(0xd5e2f8, 1.7);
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
const cityGlow = new THREE.DirectionalLight(0xffb07a, 0.28);
cityGlow.position.set(40, 30, -240);
scene.add(cityGlow);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.16, 0.32, 0.94));

const mobileQuery = window.matchMedia('(max-width: 800px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let quality = 1;
let needsRender = true;

function resize() {
    const pr = quality * Math.min(window.devicePixelRatio || 1, mobileQuery.matches ? 1.5 : 1.75);
    needsRender = true;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);
canvas.addEventListener('webglcontextrestored', () => { needsRender = true; });

function scrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return 0;
    return Math.min(1, Math.max(0, window.scrollY / max));
}

let wheelSpin = 0;
let smoothedSpeed = 0;
let lastT = 0.012;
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

let lean = 0;

function updateCar(t, speed, dt = 0) {
    const { p, tangent } = frameAt(t);
    car.visible = true;
    contact.visible = true;
    contact.position.set(p.x, 0.045, p.z);
    car.position.copy(p);
    const ahead = p.clone().add(tangent);
    car.up.set(0, 1, 0);
    car.lookAt(ahead);
    const bend = frameAt(t + 14 / curveLength).tangent;
    const turn = tangent.z * bend.x - tangent.x * bend.z;
    const wantedLean = reducedMotion.matches ? 0 : THREE.MathUtils.clamp(turn * speed * 0.9, -0.09, 0.09);
    lean += (wantedLean - lean) * (1 - Math.exp(-dt * 5));
    car.rotateZ(lean);
    wheelSpin += (t - lastT) * curveLength / 0.34;
    for (const wheel of car.userData.wheels) wheel.rotation.x = wheelSpin;
    const boost = THREE.MathUtils.smoothstep(speed, 0.62, 0.94);
    const flickerNow = performance.now();
    car.userData.flames.forEach((flame, index) => {
        const flicker = 0.72 + 0.28 * Math.sin(flickerNow * 0.045 + index * 1.9);
        const kick = boost * flicker;
        flame.visible = kick > 0.08;
        flame.scale.set(0.55 + kick * 0.9, 0.55 + kick * 0.9, 0.35 + kick * 2.1);
        flame.userData.outerMat.opacity = 0.35 + kick * 0.6;
    });

    // One always-on light stands in for the flames. Changing how many lights are
    // visible makes three.js recompile every shader, which froze the page.
    car.userData.tailGlow.intensity = 4 + boost * 22;

    const mobile = mobileQuery.matches;
    const back = mobile ? 6.8 : 5.8;
    const lift = mobile ? 2.7 : 2.15;
    // Sit on the line the car just drove, and drop back a little with speed.
    const trail = reducedMotion.matches ? 0 : speed * 1.4;
    const heading = frameAt(t - 3 / curveLength).tangent;
    camTarget.copy(p).addScaledVector(heading, -back - trail);
    camTarget.y += lift;
    lookTarget.copy(p).addScaledVector(tangent, mobile ? 13 : 16);
    lookTarget.y += mobile ? 1.7 : 1.35;
    camera.position.copy(camTarget);
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget);
    camera.rotateZ(lean * 0.4);
    moon.position.set(p.x - 28, p.y + 48, p.z + 16);
    moon.target.position.copy(p);
    moon.target.updateMatrixWorld();
    aimPlaceSigns();
    const baseFov = mobile ? 70 : 52;
    const nextFov = baseFov + speed * 4 + boost * 4;
    if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
    }
}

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

// Lower the resolution when frames run slow. If that does not help (a browser
// capped at 30fps, say), go back up and stop trying.
const pace = { frames: 0, time: 0, before: 0, done: false };

function adaptQuality(frameMs) {
    if (pace.done || frameMs > 250) return;
    pace.frames++;
    pace.time += frameMs;
    if (pace.frames < 40) return;
    const average = pace.time / pace.frames;
    pace.frames = 0;
    pace.time = 0;
    if (pace.before && average > pace.before * 0.92) {
        quality /= 0.8;
        pace.done = true;
        resize();
        return;
    }
    pace.before = 0;
    if (average < 21) return;
    if (quality < 0.6) {
        pace.done = true;
        return;
    }
    pace.before = average;
    quality *= 0.8;
    resize();
}

let driveT = 0.012 + scrollProgress() * 0.97;
let wasMoving = false;
lastT = driveT;

function tick(now) {
    const frameMs = now - lastNow;
    const dt = Math.min(0.05, Math.max(0, frameMs / 1000));
    lastNow = now;

    // Ease toward the scroll position so wheel clicks become continuous motion.
    const target = 0.012 + scrollProgress() * 0.97;
    driveT += (target - driveT) * (reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(target - driveT) < 1e-6) driveT = target;

    const rawSpeed = dt > 0 ? Math.min(1, Math.abs(driveT - lastT) / dt / 0.045) : 0;
    smoothedSpeed += (rawSpeed - smoothedSpeed) * (1 - Math.exp(-dt * (rawSpeed < smoothedSpeed ? 9 : 8)));
    if (rawSpeed === 0 && smoothedSpeed < 0.001) smoothedSpeed = 0;
    updateAudio(smoothedSpeed, false);

    const moving = driveT !== lastT || smoothedSpeed > 0 || Math.abs(lean) > 0.0005;
    if (moving || needsRender) {
        needsRender = false;
        updateCar(driveT, smoothedSpeed, dt);
        sky.position.copy(camera.position);
        try {
            composer.render();
        } catch (err) {
            errorEl.hidden = false;
            errorEl.textContent = err.message || String(err);
            return;
        }
        if (moving && wasMoving) adaptQuality(frameMs);
    }
    wasMoving = moving;
    lastT = driveT;
    requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
