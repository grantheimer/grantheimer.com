// The Rockies above Denver, with night skiing, and Uluru.
import * as THREE from 'three';
import { Kit, rand } from './drive-landmarks.js?v=2';

const PI = Math.PI;
const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

function noise(x, y) {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - ix, y - iy];
    const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
    return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), u), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}

// Sharp crests, each octave strongest on the ridges of the last, like eroded rock.
function ridged(x, y) {
    let sum = 0;
    let amp = 0.5;
    let weight = 1;
    for (let i = 0; i < 6; i++) {
        const r = 1 - Math.abs(noise(x, y) * 2 - 1);
        const v = r * r * weight;
        sum += v * amp;
        weight = Math.min(1, v * 1.7);
        amp *= 0.5;
        [x, y] = [x * 1.62 + y * 1.18 + 3.1, y * 1.62 - x * 1.18 + 7.7];
    }
    return sum;
}

const NOISE_GLSL = `
    float smooth01(float x) { return smoothstep(0.0, 1.0, x); }
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { return vnoise(p) * 0.55 + vnoise(p * 2.3 + 4.1) * 0.29 + vnoise(p * 5.1 + 9.2) * 0.16; }
`;

// Standard lighting, with color worked out per pixel from place and slope.
function surface(material, color, glow) {
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;\nvarying vec3 vLocal;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;\nvFace = normalize(mat3(modelMatrix) * objectNormal);');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;\nvarying vec3 vLocal;\n${NOISE_GLSL}`)
            .replace('#include <map_fragment>', color)
            .replace('#include <emissivemap_fragment>', glow);
    };
    return material;
}

// The Front Range straight ahead, for screens too narrow to show the valley walls.
// drive.js keeps it a fixed way down the road, like the sky, so it is built around
// its own origin: x across the view, +z toward the car. The dip is over the road.
export function frontRange() {
    const [W, D] = [620, 210];
    const height = (x, z) => {
        const rise = smooth(-z, 0, 165);
        const crest = ridged(x * 0.0088 + 4.6, z * 0.011 + 2.3);
        const peaks = Math.exp(-Math.pow((x + 92) / 74, 2)) + 0.86 * Math.exp(-Math.pow((x - 104) / 66, 2)) + 0.34 + 0.3 * smooth(Math.abs(x), 170, 330);
        const ends = 1 - smooth(Math.abs(x), W - 160, W);
        return ends * (rise * (18 + peaks * (62 + 125 * crest)) + smooth(-z, 0, 40) * 9 * noise(x * 0.04, z * 0.04)) - 0.5;
    };
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 512;
    const g = canvas.getContext('2d');
    const at = (x, z) => [(x + W) / (2 * W) * 2048, (1 + z / D) * 512];
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 512);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = g.lineJoin = 'round';
    for (const [top, spread] of [[-92, 30], [104, 26]]) for (const r of [-1, 0, 1]) {
        const run = [];
        for (let i = 0; i <= 40; i++) {
            const t = i / 40;
            run.push(at(top + r * (4 + spread * Math.pow(t, 1.2)) + Math.sin(t * 8 + r * 2 + top) * 5 * t, lerp(-158, -10, t)));
        }
        g.strokeStyle = '#f00';
        g.lineWidth = 10;
        g.beginPath();
        run.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        for (let i = 2; i < run.length; i += 4) {
            const [x, y] = run[i];
            const pool = g.createRadialGradient(x, y, 0, x, y, 17);
            pool.addColorStop(0, 'rgba(0,255,0,1)');
            pool.addColorStop(1, 'rgba(0,255,0,0)');
            g.fillStyle = pool;
            g.fillRect(x - 17, y - 17, 34, 34);
        }
    }
    const geo = new THREE.PlaneGeometry(W * 2, D, 300, 70).rotateX(-PI / 2).translate(0, 0, -D / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    geo.computeVertexNormals();
    const mask = new THREE.CanvasTexture(canvas);
    mask.anisotropy = 8;
    return new THREE.Mesh(geo, surface(
        // Fog would swallow it at this distance; the haze is mixed in below instead.
        new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: 0xffffff, emissiveMap: mask, fog: false }),
        `vec2 run = texture2D(emissiveMap, vEmissiveMapUv).rg;
        float grain = fbm(vLocal.xz * 0.11);
        float fine = fbm(vLocal.xz * 0.42 + vLocal.y * 0.2);
        vec3 rock = mix(vec3(0.06, 0.07, 0.1), vec3(0.2, 0.21, 0.26), fine);
        float snow = smoothstep(0.4, 0.6, vFace.y + (grain - 0.5) * 0.4 + (fine - 0.5) * 0.25 + smooth01(vLocal.y / 130.0) * 0.12);
        vec3 ground = mix(rock, vec3(0.72, 0.82, 0.95) * (0.8 + 0.25 * fine), snow);
        float trees = smoothstep(0.42, 0.55, fbm(vLocal.xz * 0.07 + 7.0)) * (1.0 - smoothstep(38.0, 66.0, vLocal.y + grain * 26.0));
        ground = mix(ground, vec3(0.025, 0.05, 0.06), trees * 0.85);
        ground = mix(ground, vec3(0.9, 0.95, 1.0), smoothstep(0.25, 0.6, run.r));
        diffuseColor.rgb = ground;`,
        `totalEmissiveRadiance = ground * (vec3(0.07, 0.1, 0.17) + run.g * vec3(0.85, 0.95, 1.1) * run.r);
        totalEmissiveRadiance = mix(vec3(0.03, 0.07, 0.13), totalEmissiveRadiance, 0.45 + 0.55 * smooth01(vLocal.y / 55.0));`
    ));
}

// path: road points as { along, across } measured from the origin; heading and side are unit vectors.
export function rockies({ origin, heading, side, path }) {
    const group = new THREE.Group();
    const [A0, A1, D0, D1] = [-215, 285, 36, 330];
    const roadAt = (a) => {
        let i = 1;
        while (i < path.length - 1 && path[i].along < a) i++;
        const [p, q] = [path[i - 1], path[i]];
        return lerp(p.across, q.across, THREE.MathUtils.clamp((a - p.along) / (q.along - p.along || 1), 0, 1));
    };
    const place = (s, a, d, y) => {
        // Pulled in toward the road, so the peaks still show on a narrow phone screen.
        const b = roadAt(a) + s * (36 + (d - 36) * 0.58);
        return [origin.x + heading.x * a + side.x * b, y, origin.z + heading.z * a + side.z * b];
    };
    const height = (s, a, d) => {
        const ends = smooth(a, A0, A0 + 110) * (1 - smooth(a, A1 - 110, A1));
        const rise = smooth(d, 38, 215);
        const crest = ridged(a * 0.0105 + s * 13.7, d * 0.0125 + s * 5.3);
        const peaks = 0.6 + 0.4 * Math.sin(a * 0.021 + s * 1.9);
        const back = 1 - 0.45 * smooth(d, 235, 330);
        return ends * back * (rise * (40 + 190 * crest * peaks) + smooth(d, 36, 70) * 7 * noise(a * 0.05, d * 0.05 + s)) - 0.6;
    };
    const kit = new Kit(77);
    const pines = [];
    const nA = 200;
    const nD = 118;

    for (const s of [1, -1]) {
        // Runs start together under the summit and fan out on the way down.
        const summit = s > 0 ? 15 : 140;
        const runs = [-1, 0, 1].map((r) => {
            const points = [];
            for (let i = 0; i <= 60; i++) {
                const t = i / 60;
                points.push([
                    summit + r * (7 + 62 * Math.pow(t, 1.15)) + Math.sin(t * 7.5 + r * 2.1 + s) * 9 * smooth(t, 0, 0.3),
                    lerp(212, 46, t)
                ]);
            }
            return points;
        });
        // Mask in (along, distance): red marks groomed snow, green is lamplight.
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 640;
        const g = canvas.getContext('2d');
        const px = (a) => (a - A0) / (A1 - A0) * 1024;
        const py = (d) => (1 - (d - D0) / (D1 - D0)) * 640;
        g.fillStyle = '#000';
        g.fillRect(0, 0, 1024, 640);
        g.globalCompositeOperation = 'lighter';
        g.lineCap = g.lineJoin = 'round';
        g.filter = 'blur(1.2px)';
        g.strokeStyle = '#f00';
        for (const run of runs) {
            for (let i = 1; i < run.length; i++) {
                g.lineWidth = 17 + 9 * noise(i * 0.3, s * 9);
                g.beginPath();
                g.moveTo(px(run[i - 1][0]), py(run[i - 1][1]));
                g.lineTo(px(run[i][0]), py(run[i][1]));
                g.stroke();
            }
        }
        g.filter = 'none';
        for (const run of runs) for (let i = 3; i < run.length; i += 5) {
            const edge = (i % 2 ? 1 : -1) * 5;
            const [a, d] = [run[i][0] + edge, run[i][1]];
            const [x, y] = [px(a), py(d)];
            const pool = g.createRadialGradient(x, y, 0, x, y, 30);
            pool.addColorStop(0, 'rgba(0,255,0,0.95)');
            pool.addColorStop(0.35, 'rgba(0,255,0,0.42)');
            pool.addColorStop(1, 'rgba(0,255,0,0)');
            g.fillStyle = pool;
            g.fillRect(x - 30, y - 30, 60, 60);
            const [wx, wy, wz] = place(s, a, d, height(s, a, d));
            kit.rod('metal', 0x5a626c, [wx, wy - 1, wz], [wx, wy + 6, wz], 0.09, 1, 5);
            kit.ball('glow', 0xeaf4ff, 0.36, wx, wy + 6.1, wz, 5, 8);
        }
        const groomed = (a, d) => runs.some((run) => {
            const p = run[Math.round(THREE.MathUtils.clamp((212 - d) / 166, 0, 1) * 60)];
            return d < 216 && Math.abs(a - p[0]) < 6.5;
        });

        const position = [];
        const uv = [];
        const index = [];
        for (let i = 0; i <= nA; i++) for (let j = 0; j <= nD; j++) {
            const a = lerp(A0, A1, i / nA);
            const d = lerp(D0, D1, j / nD);
            position.push(...place(s, a, d, height(s, a, d)));
            uv.push(i / nA, j / nD);
        }
        for (let i = 0; i < nA; i++) for (let j = 0; j < nD; j++) {
            const v = i * (nD + 1) + j;
            const w = v + nD + 1;
            index.push(...(s > 0 ? [v, v + 1, w, w, v + 1, w + 1] : [v, w, v + 1, w, w + 1, v + 1]));
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(index);
        geo.computeVertexNormals();
        const mask = new THREE.CanvasTexture(canvas);
        mask.anisotropy = 8;
        group.add(new THREE.Mesh(geo, surface(
            new THREE.MeshStandardMaterial({ roughness: 0.88, emissive: 0xffffff, emissiveMap: mask }),
            `vec2 run = texture2D(emissiveMap, vEmissiveMapUv).rg;
            float grain = fbm(vPlace.xz * 0.21);
            float fine = fbm(vPlace.xz * 0.9 + vPlace.y * 0.4);
            float strata = vnoise(vec2(vPlace.y * 0.55 + grain * 5.0, dot(vPlace.xz, vec2(0.05))));
            vec3 rock = mix(vec3(0.075, 0.08, 0.1), vec3(0.27, 0.26, 0.28), strata * 0.6 + fine * 0.4);
            float lie = vFace.y + (grain - 0.5) * 0.34 + (fine - 0.5) * 0.2;
            float snow = smoothstep(0.42, 0.6, lie + smoothstep(20.0, 120.0, vPlace.y) * 0.16);
            vec3 floorColor = mix(vec3(0.03, 0.05, 0.05), vec3(0.62, 0.7, 0.8), smoothstep(0.35, 0.65, grain));
            vec3 white = vec3(0.78, 0.86, 0.96) * (0.82 + 0.22 * fine);
            vec3 ground = mix(rock, white, snow);
            ground = mix(floorColor, ground, smoothstep(6.0, 34.0, vPlace.y));
            float track = 0.93 + 0.07 * sin(vEmissiveMapUv.x * 5200.0);
            ground = mix(ground, vec3(0.92, 0.95, 1.0) * track, smoothstep(0.25, 0.6, run.r));
            diffuseColor.rgb = ground;`,
            `totalEmissiveRadiance = ground * (vec3(0.035, 0.05, 0.085) + run.g * vec3(0.85, 0.95, 1.1) * mix(0.35, 1.0, run.r));`
        )));

        // Forest, thinning toward the tree line and never on a run.
        for (let i = 0; i < 6200; i++) {
            const a = lerp(A0 + 12, A1 - 12, rand(i * 1.7 + s));
            const d = lerp(42, 225, Math.pow(rand(i * 2.3 + s * 4), 0.8));
            const y = height(s, a, d);
            if (y < 0.5 || y > 62 + rand(i) * 26 || groomed(a, d)) continue;
            if (noise(a * 0.045 + 9, d * 0.045 + s * 3) < 0.36 + smooth(y, 30, 85) * 0.3) continue;
            const slope = Math.abs(height(s, a + 2, d) - y) + Math.abs(height(s, a, d + 2) - y);
            if (slope > 5.2) continue;
            pines.push([...place(s, a, d, y - 0.3), 3.6 + rand(i * 3.1) * 4.6, rand(i * 5.3)]);
        }

        // Chairlift from the base to the summit, between two runs.
        const line = (t) => [lerp(summit + 17, summit + 4, t), lerp(50, 206, t)];
        const cable = [];
        for (let i = 0; i <= 9; i++) {
            const [a, d] = line(i / 9);
            const y = height(s, a, d);
            const top = y + 9;
            const [x, , z] = place(s, a, d, 0);
            kit.rod('metal', 0x8a929c, [x, y - 1, z], [x, top, z], 0.2, 1, 7);
            const [l, r] = [place(s, a - 1.9, d, top), place(s, a + 1.9, d, top)];
            kit.rod('metal', 0x8a929c, l, r, 0.13, 1, 5);
            kit.ball('glow', 0xffc070, 0.2, x, top + 0.4, z, 4, 6);
            cable.push([l, r]);
        }
        for (let i = 0; i < 9; i++) for (const c of [0, 1]) {
            const at = (t) => cable[i][c].map((v, k) => lerp(v, cable[i + 1][c][k], t) - (k === 1 ? Math.sin(t * PI) * 0.8 : 0));
            for (let j = 0; j < 4; j++) kit.rod('metal', 0x3a4048, at(j / 4), at((j + 1) / 4), 0.045, 1, 4);
            for (const t of [0.3, 0.8]) {
                const [x, y, z] = at(t);
                kit.rod('metal', 0x5a626c, [x, y, z], [x, y - 2, z], 0.04, 1, 4);
                kit.box('matte', 0xb03a20, 1.5, 0.16, 0.7, x, y - 2.2, z);
                kit.box('matte', 0xb03a20, 1.5, 0.7, 0.1, x, y - 2.1, z + 0.3);
                if (rand(i * 7 + c + t) > 0.35) for (const e of [-0.35, 0.35]) kit.ball('matte', e > 0 ? 0x2a5a9a : 0xd8a03a, 0.27, x + e, y - 1.6, z, 1, 7);
            }
        }
        // A-frame lodge where the runs come together, and a hut on top.
        const facing = Math.atan2(-side.x * s, -side.z * s);
        for (const [a, d, size] of [[summit + 34, 52, 1], [summit - 9, 210, 0.55]]) {
            const y = height(s, a, d);
            const [x, , z] = place(s, a, d, 0);
            kit.at(x, y, z, facing, () => {
                kit.prism('matte', 0x5a3824, [[-6 * size, -2], [6 * size, -2], [0, 9 * size]], 10 * size, 0, 0, -5 * size);
                for (const e of [-1, 1]) kit.box('matte', 0xe8f0fa, 0.4 * size, 12.6 * size, 11.4 * size, e * 3.1 * size, -2.6, 0, [0, 0, e * 0.57]);
                kit.prism('glow', 0xffb45a, [[-4 * size, 0], [4 * size, 0], [0, 7 * size]], 0.05, 0, 0.1, 5.02 * size, 0, 0.9);
                for (const e of [-0.5, 0, 0.5]) kit.box('matte', 0x3a2418, 0.2, (7 - Math.abs(e) * 6) * size, 0.12, e * 4 * size, 0, 5.1 * size);
                kit.box('matte', 0x3a2418, 7.6 * size, 0.2, 0.14, 0, 2.6 * size, 5.1 * size);
                kit.box('matte', 0x5a3824, 13 * size, 0.3, 4 * size, 0, -0.4, 7 * size);
                for (let i = 0; i < 9; i++) kit.ball('glow', 0xffc070, 0.12, (i - 4) * 1.5 * size, 1.4, 9 * size, 5, 6);
            });
        }
    }
    group.add(kit.build());

    // Two-tier pines with snow on the upper boughs.
    const tiers = [];
    for (const [r, h, y] of [[0.26, 0.5, 0.12], [0.2, 0.45, 0.36], [0.13, 0.36, 0.64]]) tiers.push(new THREE.ConeGeometry(r, h, 6, 1, true).translate(0, y + h / 2, 0).toNonIndexed());
    const count = tiers.reduce((n, t) => n + t.attributes.position.count, 0);
    const pine = new THREE.BufferGeometry();
    for (const name of ['position', 'normal']) {
        const data = new Float32Array(count * 3);
        let o = 0;
        for (const t of tiers) {
            data.set(t.attributes[name].array, o);
            o += t.attributes[name].array.length;
        }
        pine.setAttribute(name, new THREE.BufferAttribute(data, 3));
    }
    const colors = [];
    for (let i = 0; i < count; i++) {
        const y = pine.attributes.position.getY(i);
        const tip = [0.6, 0.79, 0.98].some((v) => Math.abs(y - v) < 0.04);
        colors.push(...(tip ? [0.62, 0.72, 0.84] : [0.022, 0.06, 0.05]));
    }
    pine.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const forest = new THREE.InstancedMesh(pine, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), pines.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    pines.forEach(([x, y, z, size, turn], i) => {
        m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn * 6.3), new THREE.Vector3(size * (0.85 + turn * 0.4), size, size));
        forest.setMatrixAt(i, m);
    });
    group.add(forest);
    return group;
}

// Uluru: a long, nearly flat-topped inselberg with steep fluted walls. x is its long axis.
export function uluru() {
    const around = 460;
    const up = 64;
    const [L, W, H] = [150, 62, 54];
    const position = [];
    const uv = [];
    const index = [];
    const at = (i, j) => {
        const th = (i / around) * PI * 2;
        const v = j / up;
        const [c, s] = [Math.cos(th), Math.sin(th)];
        const wrap = [Math.cos(th) * 3 + 20, Math.sin(th) * 3 + 20];
        // Rounded, slightly lopsided plan with a few broad buttresses.
        const plan = 1 / Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(s), 2.5), 1 / 2.5);
        const lobe = 1 + 0.13 * (noise(wrap[0], wrap[1]) - 0.5) + 0.05 * Math.sin(th * 5 + 1.2);
        // Steep wall, quick shoulder, long gentle crown.
        const wall = v < 0.62 ? v / 0.62 : 1;
        const inward = v < 0.62 ? 0.17 * Math.pow(wall, 2.6) : 0.17 + 0.83 * Math.pow((v - 0.62) / 0.38, 0.92);
        const lift = v < 0.62 ? 0.86 * Math.sin(wall * PI / 2 * 0.93) / Math.sin(PI / 2 * 0.93) : 0.86 + 0.14 * Math.sin((v - 0.62) / 0.38 * PI / 2);
        // Gullies cut by waterfalls: narrow, irregular, strongest mid-wall and fading over the top.
        const arc = i / around * 74;
        const cut = Math.pow(1 - Math.abs(noise(arc, 3.3) * 2 - 1), 3) * 4.6 + Math.pow(1 - Math.abs(noise(arc * 2.7, 8.1) * 2 - 1), 3) * 1.5;
        const depth = cut * Math.sin(Math.min(1, v / 0.8) * PI * 0.86 + 0.12) * (1 - smooth(v, 0.7, 1));
        const caves = Math.max(0, noise(arc * 1.4 + 50, v * 9) - 0.7) * 11 * (1 - smooth(v, 0.2, 0.42)) * smooth(v, 0.02, 0.1);
        const r = 1 - inward;
        const push = depth + caves;
        const x = c * plan * lobe * (L * r) - c * push;
        const z = s * plan * lobe * (W * r) - s * push;
        const slope = 1 - 0.16 * smooth(x, -30, 150) + 0.05 * Math.sin(x * 0.03 + 1);
        const ribs = v > 0.5 ? (noise(x * 0.22 + z * 0.05, 4) - 0.5) * 2.4 * smooth(v, 0.5, 0.75) : 0;
        return [x, H * lift * slope + ribs - 0.5, z];
    };
    for (let i = 0; i <= around; i++) for (let j = 0; j <= up; j++) {
        position.push(...at(i % around, j));
        uv.push(i / around, j / up);
    }
    for (let i = 0; i < around; i++) for (let j = 0; j < up; j++) {
        const a = i * (up + 1) + j;
        const b = a + up + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, surface(
        new THREE.MeshStandardMaterial({ roughness: 0.93, emissive: 0xffffff }),
        `float wallness = 1.0 - smoothstep(0.35, 0.8, vFace.y);
        float around = atan(vLocal.z / 62.0, vLocal.x / 150.0);
        float bed = vnoise(vec2(vLocal.x * 0.5 + vLocal.y * 0.12, vLocal.z * 0.06));
        float grit = fbm(vec2(vLocal.x + vLocal.z, vLocal.y) * 0.55);
        float streak = smoothstep(0.58, 0.82, vnoise(vec2(around * 62.0, vLocal.y * 0.035))) * wallness;
        float band = vnoise(vec2(vLocal.y * 0.42 + grit * 1.5, around * 5.0));
        vec3 ochre = mix(vec3(0.34, 0.075, 0.03), vec3(0.82, 0.25, 0.085), grit * 0.65 + bed * 0.4);
        ochre = mix(ochre, vec3(0.9, 0.36, 0.14), band * 0.28);
        ochre = mix(ochre, vec3(0.11, 0.03, 0.028), streak * 0.72);
        float pocket = smoothstep(0.7, 0.8, vnoise(vec2(around * 34.0, vLocal.y * 0.3))) * wallness * (1.0 - smoothstep(12.0, 26.0, vLocal.y));
        ochre *= 1.0 - pocket * 0.75;
        diffuseColor.rgb = ochre;`,
        // The last red light, raking along the wall so every gully reads.
        `float rake = max(0.0, dot(normalize(vFace), normalize(vec3(-0.62, 0.28, 0.73))));
        totalEmissiveRadiance = ochre * (vec3(0.13, 0.06, 0.08) + vec3(1.15, 0.46, 0.24) * pow(rake, 1.35) * (0.45 + 0.55 * smoothstep(0.0, 45.0, vLocal.y)));`
    )));

    // Red sand, spinifex and desert oaks around the foot.
    const kit = new Kit(88);
    kit.cyl('matte', 0x6a2412, 178, 174, 0.12, 0, -0.12, 0, 48);
    for (let i = 0; i < 260; i++) {
        const th = rand(i * 1.3) * PI * 2;
        const r = 1.12 + rand(i * 2.7) * 0.6;
        const [x, z] = [Math.cos(th) * 152 * r, Math.sin(th) * 74 * r];
        if (i % 5) kit.add('matte', i % 2 ? 0x6a6030 : 0x4a5028, new THREE.ConeGeometry(0.9 + rand(i), 1.1, 6).translate(x, 0.5, z));
        else {
            const h = 4 + rand(i * 3) * 3.5;
            kit.rod('matte', 0x1c1210, [x, 0, z], [x + 0.3, h, z], 0.14, 1, 5);
            for (let j = 0; j < 4; j++) kit.ball('matte', 0x1e2a1c, 1 + rand(i + j) * 0.7, x + (rand(i * j + 2) - 0.5) * 2.2, h - 0.6 + j * 0.45, z + (rand(i + j * 3) - 0.5) * 2, 1, 6);
        }
    }
    group.add(kit.build());
    return group;
}
