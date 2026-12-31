// Sculpts the organic models (Statue of Liberty, kangaroos) as distance fields,
// meshes them and writes drive-sculptures.bin. Run: node tools/bake-sculptures.mjs
import { writeFileSync } from 'node:fs';

const { min, max, abs, sqrt, sin, cos, atan2, hypot, exp, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

function capsule(x, y, z, a, b, ra, rb = ra) {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
}
function ball(x, y, z, c, r) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    const px = (x - c[0]) / rx, py = (y - c[1]) / ry, pz = (z - c[2]) / rz;
    const k = sqrt(px * px + py * py + pz * pz);
    return (k - 1) * min(rx, ry, rz) * (k < 1 ? 1 : 1);
}
// Cloth folds: sharp valleys, round ridges.
const fold = (v) => 1 - 2 * Math.pow(abs(sin(v)), 0.7);

// Meters. Heel at y = 0, top of head about 34, facing +z. Her right arm is at -x.
function liberty(x, y, z) {
    const th = atan2(x, z);
    const cx = 0.25 * sin(y * 0.11), pz = z - 0.2 * sin(y * 0.16);
    const px = x - cx;

    // Skirt of the stola, flaring at the hem, with long vertical folds.
    const up = clamp(y / 21, 0, 1);
    const rx = mix(4.7, 3.15, Math.pow(up, 0.75)) + 0.5 * exp(-y * 0.55);
    const rz = mix(4.1, 2.45, Math.pow(up, 0.8)) + 0.45 * exp(-y * 0.55);
    const k = hypot(px / rx, pz / rz);
    let skirt = (k - 1) * min(rx, rz);
    const calm = 1 - 0.75 * exp(-Math.pow((x + 1.5) / 1.3, 2)) * step(2.5, 7, y) * step(0, 1.5, z);
    skirt += fold(th * 8.5 + 0.35 * sin(y * 0.28 + th * 2) + 0.03 * y) * 0.33 * calm * (1 - 0.35 * up);
    skirt = smax(skirt, max(-y, y - 23), 0.5);

    // Bent right knee pressing through the cloth.
    let body = smin(skirt, capsule(x, y, z, [-1.3, 19, 0.7], [-1.55, 10.4, 2.7], 1.7, 1.45), 1.6);
    body = smin(body, capsule(x, y, z, [-1.55, 10.4, 2.7], [-1.7, 2.6, 2.4], 1.4, 1.0), 1.5);

    // Torso and shoulders.
    let torso = ball(x, y, z, [0, 23.8, 0], [3.15, 5.2, 2.35]);
    torso = smin(torso, capsule(x, y, z, [-2.5, 27.4, 0], [2.5, 27.3, 0], 1.35), 1.5);
    torso = smin(torso, ball(x, y, z, [-1.25, 25.2, 1.55], 1.25), 0.9);
    torso = smin(torso, ball(x, y, z, [1.25, 25.2, 1.55], 1.25), 0.9);
    torso += fold(x * 1.5 + 0.5 * sin(y * 0.5)) * 0.1 * step(20, 23, y) * step(28.5, 26.5, y);
    body = smin(body, torso, 1.4);

    // The palla: an outer cloak wound from the left shoulder across to the right hip,
    // ending in a slanted hem over the skirt.
    const slant = y - 0.62 * x;
    const wrapR = hypot(px / (rx + 0.42), pz / (rz + 0.42));
    let palla = (wrapR - 1) * min(rx, rz);
    palla += fold(slant * 1.02 + 0.6 * sin(th * 1.5)) * 0.24;
    palla = smax(palla, max(11.6 + 0.9 * sin(th * 3) - slant, slant - 24.4), 0.35);
    body = smin(body, palla, 0.35);
    let sash = capsule(x, y, z, [2.7, 27.7, 0.5], [-2.7, 19.4, 1.9], 1.25, 1.15);
    sash += fold((x * 0.66 - y) * 1.25) * 0.16;
    body = smin(body, sash, 0.6);
    let back = capsule(x, y, z, [2.6, 27.7, -0.7], [-2.2, 18.6, -1.7], 1.3, 1.2);
    body = smin(body, back + fold((x * 0.66 - y) * 1.25) * 0.14, 0.7);

    // Left arm cradling the tablet, with the cloak falling from the forearm.
    let left = capsule(x, y, z, [3.0, 27.0, 0], [4.5, 21.6, 0.2], 1.35, 1.15);
    left = smin(left, capsule(x, y, z, [4.5, 21.6, 0.2], [3.9, 20.5, 3.7], 1.05, 0.62), 0.7);
    left = smin(left, ball(x, y, z, [3.8, 20.55, 4.2], [0.55, 0.5, 0.8]), 0.4);
    let fall = capsule(x, y, z, [4.35, 21, 0.8], [4.0, 11.4, 0.6], 1.15, 0.8);
    fall += fold(z * 2.4 + x * 1.6 + 0.2 * sin(y)) * 0.24;
    left = smin(left, fall, 0.7);
    body = smin(body, left, 0.6);

    // Raised right arm; the sleeve gathers at the shoulder.
    let right = capsule(x, y, z, [-2.8, 27.6, 0], [-4.0, 33.0, 0.1], 1.35, 0.98);
    right = smin(right, capsule(x, y, z, [-4.0, 33.0, 0.1], [-4.55, 38.6, 0.5], 0.98, 0.6), 0.6);
    right = smin(right, ball(x, y, z, [-4.6, 39.2, 0.55], [0.72, 0.8, 0.72]), 0.35);
    let sleeve = capsule(x, y, z, [-2.5, 26.6, 0], [-3.55, 30.4, 0], 1.75, 1.35);
    sleeve += fold((y - 0.7 * x) * 1.7) * 0.17;
    right = smin(right, sleeve, 0.4);
    body = smin(body, right, 0.7);

    // Head.
    let head = ball(x, y, z, [0, 32.35, 0.3], [1.42, 1.95, 1.62]);
    head = smin(head, ball(x, y, z, [0, 31.35, 0.85], [0.98, 1.0, 0.98]), 0.6);
    head = smin(head, ball(x, y, z, [0, 30.62, 1.55], [0.46, 0.36, 0.36]), 0.35);
    head = smax(head, -ball(x, y, z, [-0.56, 32.35, 2.02], [0.42, 0.27, 0.34]), 0.25);
    head = smax(head, -ball(x, y, z, [0.56, 32.35, 2.02], [0.42, 0.27, 0.34]), 0.25);
    head = smin(head, capsule(x, y, z, [-0.85, 32.68, 1.55], [0.85, 32.68, 1.55], 0.2), 0.3);
    head = smin(head, capsule(x, y, z, [0, 32.65, 1.85], [0, 31.78, 2.16], 0.16, 0.25), 0.18);
    head = smin(head, capsule(x, y, z, [-0.32, 31.2, 1.75], [0.32, 31.2, 1.75], 0.15), 0.14);
    head = smin(head, capsule(x, y, z, [0, 27.8, 0], [0, 31, 0.3], 1.35, 1.12), 0.5);
    // Hair, parted and swept back into a knot.
    let hair = ball(x, y, z, [0, 32.75, -0.15], [1.72, 1.85, 1.75]);
    hair = smax(hair, z - 1.15 + 0.28 * abs(x) + 0.5 * step(33.2, 34.4, y) * -1, 0.3);
    hair += fold(abs(x) * 2.6 + y * 1.9 + z * 1.2) * 0.1;
    hair = smin(hair, ball(x, y, z, [0, 31.6, -1.8], [0.85, 0.8, 0.8]), 0.4);
    head = smin(head, hair, 0.12);
    body = smin(body, head, 0.35);

    // Sandaled feet under the hem.
    body = smin(body, ball(x, y, z, [-1.7, 0.35, 4.6], [0.75, 0.55, 1.5]), 0.25);
    body = smin(body, ball(x, y, z, [1.5, 0.3, 4.4], [0.7, 0.5, 1.1]), 0.25);
    return smax(body, -y, 0.05) * 0.75;
}

// Meters, facing +z.
function kangaroo(x, y, z) {
    const s = abs(x);
    let d = ball(x, y, z, [0, 0.72, -0.12], [0.235, 0.32, 0.29]);
    d = smin(d, capsule(x, y, z, [0, 0.8, 0], [0, 1.2, 0.13], 0.21, 0.125), 0.16);
    d = smin(d, capsule(x, y, z, [0, 1.2, 0.13], [0, 1.45, 0.2], 0.095, 0.07), 0.08);
    d = smin(d, ball(x, y, z, [0, 1.52, 0.24], [0.078, 0.088, 0.11]), 0.04);
    d = smin(d, capsule(x, y, z, [0, 1.5, 0.3], [0, 1.455, 0.43], 0.055, 0.036), 0.04);
    d = smin(d, capsule(s, y, z, [0.045, 1.58, 0.19], [0.1, 1.77, 0.17], 0.034, 0.012), 0.02);
    d = smin(d, capsule(s, y, z, [0.13, 1.14, 0.17], [0.16, 0.94, 0.3], 0.045, 0.034), 0.05);
    d = smin(d, capsule(s, y, z, [0.16, 0.94, 0.3], [0.11, 0.87, 0.46], 0.032, 0.022), 0.03);
    d = smin(d, ball(s, y, z, [0.19, 0.56, -0.02], [0.13, 0.26, 0.24]), 0.09);
    d = smin(d, capsule(s, y, z, [0.2, 0.46, 0.17], [0.19, 0.12, -0.17], 0.075, 0.04), 0.06);
    d = smin(d, capsule(s, y, z, [0.19, 0.07, -0.19], [0.2, 0.045, 0.27], 0.043, 0.034), 0.04);
    d = smin(d, capsule(x, y, z, [0, 0.58, -0.3], [0, 0.2, -0.72], 0.125, 0.075), 0.12);
    d = smin(d, capsule(x, y, z, [0, 0.2, -0.72], [0.05, 0.05, -1.32], 0.075, 0.026), 0.07);
    return d * 0.8;
}

// Naive surface nets.
function mesh(sdf, lo, hi, cell) {
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1);
    const at = (i, j, k) => i + n[0] * (j + n[1] * k);
    const field = new Float32Array(n[0] * n[1] * n[2]);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
        field[at(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    }
    const ids = new Int32Array(field.length).fill(-1);
    const pos = [];
    const index = [];
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
        let sx = 0, sy = 0, sz = 0, c = 0;
        const v = (a, b, e) => field[at(i + a, j + b, k + e)];
        for (const [a, b] of EDGES) {
            const fa = v(...a), fb = v(...b);
            if ((fa < 0) === (fb < 0)) continue;
            const t = fa / (fa - fb);
            sx += mix(a[0], b[0], t); sy += mix(a[1], b[1], t); sz += mix(a[2], b[2], t); c++;
        }
        if (!c) continue;
        ids[at(i, j, k)] = pos.length / 3;
        pos.push(lo[0] + (i + sx / c) * cell, lo[1] + (j + sy / c) * cell, lo[2] + (k + sz / c) * cell);
    }
    const quad = (a, b, c, d, flip) => (flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d));
    for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
        const f = field[at(i, j, k)] < 0;
        if (f !== field[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !f);
        if (f !== field[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !f);
        if (f !== field[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !f);
    }
    const count = pos.length / 3;
    const normals = new Int8Array(count * 3);
    const shade = new Uint8Array(count);
    const e = cell * 0.7;
    for (let i = 0; i < count; i++) {
        const [x, y, z] = pos.slice(i * 3, i * 3 + 3);
        let nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e);
        const l = hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        normals.set([nx * 127, ny * 127, nz * 127], i * 3);
        let ao = 0;
        for (const h of [2, 4, 8, 16]) ao += clamp(sdf(x + nx * h * cell, y + ny * h * cell, z + nz * h * cell) / (h * cell * 0.75), 0, 1) / 4;
        shade[i] = 255 * ao;
    }
    return { pos, normals, shade, index };
}
const EDGES = [];
for (const a of [0, 1]) for (const b of [0, 1]) EDGES.push([[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]);

// File: per model [vertices, indices, scale, 0] as float32, then int16 positions (xyz + pad),
// int8 normals + uint8 shade, uint16 indices (padded to even).
const chunks = [];
for (const [name, sdf, lo, hi, cell] of [
    ['liberty', liberty, [-7, -0.6, -6], [7.5, 41, 7.5], 0.235],
    ['kangaroo', kangaroo, [-0.5, -0.1, -1.5], [0.5, 1.9, 0.6], 0.034]
]) {
    const m = mesh(sdf, lo, hi, cell);
    const count = m.pos.length / 3;
    const scale = max(...m.pos.map(abs)) / 32767 || 1;
    const p = new Int16Array(count * 4);
    const nn = new Int8Array(count * 4);
    for (let i = 0; i < count; i++) {
        for (let a = 0; a < 3; a++) {
            p[i * 4 + a] = m.pos[i * 3 + a] / scale;
            nn[i * 4 + a] = m.normals[i * 3 + a];
        }
        nn[i * 4 + 3] = m.shade[i] >> 1;
    }
    chunks.push(new Float32Array([count, m.index.length, scale, 0]), p, nn, new Uint16Array(m.index.length % 2 ? [...m.index, 0] : m.index));
    console.log(name, count, 'vertices', m.index.length / 3, 'triangles');
}
writeFileSync(new URL('../drive-sculptures.bin', import.meta.url), Buffer.concat(chunks.map((c) => Buffer.from(c.buffer))));
