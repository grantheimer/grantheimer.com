// Keeps the drive small enough for a phone's memory. Shapes are stored compactly and
// shared corners once; what the graphics card already holds is dropped from the page.
import * as THREE from 'three';

const half = THREE.DataUtils.toHalfFloat;

// Phones get smaller pictures to save memory: half size for ground, bark and mountains, a
// little more for building fronts (FACADE). Signs and lettering stay full size (SHARP).
const SCALE = window.matchMedia('(pointer: coarse)').matches ? 0.5 : 1;
export const FACADE = SCALE === 1 ? 1 : 0.75;
export const SHARP = 1;

// A canvas and its context, drawn in w by h units whatever its real size.
export function sheet(w, h = w, size = SCALE) {
    const scale = Math.max(w, h) > 300 ? size : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const g = canvas.getContext('2d');
    g.scale(canvas.width / w, canvas.height / h);
    return [canvas, g];
}

// The same for a canvas whose size is only known once it is drawn.
export function fit(canvas) {
    if (SCALE === 1 || Math.max(canvas.width, canvas.height) <= 300) return canvas;
    const small = document.createElement('canvas');
    small.width = Math.round(canvas.width * SCALE);
    small.height = Math.round(canvas.height * SCALE);
    const g = small.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, 0, 0, small.width, small.height);
    canvas.width = canvas.height = 0;
    return small;
}

const v = new THREE.Vector3();
const flip = new THREE.Matrix3();

function packedNormal(array) {
    return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(array, 4), 3, 0, true);
}

function packedColor(array) {
    const data = new THREE.InterleavedBuffer(array, 4);
    data.isFloat16BufferAttribute = true; // tells three.js these are half floats
    const color = new THREE.InterleavedBufferAttribute(data, 3, 0);
    color.half = true;
    return color;
}

// Merge geometries into one. Each item: { geo, matrix, uvMatrix, tint }, all but geo optional.
// Normals take 4 bytes, colors 8 (they can be brighter than 1), texture positions 8 if wanted.
export function pack(items, { uv = false, color = false } = {}) {
    let vertices = 0;
    let corners = 0;
    for (const { geo } of items) {
        vertices += geo.attributes.position.count;
        corners += geo.index ? geo.index.count : geo.attributes.position.count;
    }
    const positions = new Float32Array(vertices * 3);
    const normals = new Int8Array(vertices * 4);
    const colors = color ? new Uint16Array(vertices * 4) : null;
    const uvs = uv ? new Float32Array(vertices * 2) : null;
    const index = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
    let at = 0;
    let next = 0;
    for (const { geo, matrix, uvMatrix, tint } of items) {
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const { position, normal, uv: map, color: paint } = geo.attributes;
        const count = position.count;
        if (matrix) flip.getNormalMatrix(matrix);
        const flat = tint && tint.map(half);
        for (let i = 0; i < count; i++) {
            const n = at + i;
            v.fromBufferAttribute(position, i);
            if (matrix) v.applyMatrix4(matrix);
            positions[n * 3] = v.x;
            positions[n * 3 + 1] = v.y;
            positions[n * 3 + 2] = v.z;
            v.fromBufferAttribute(normal, i);
            if (matrix) v.applyMatrix3(flip);
            v.normalize();
            if (!(v.lengthSq() > 0.5)) v.set(0, 1, 0); // a sliver with no direction would draw invalid pixels
            normals[n * 4] = Math.round(v.x * 127);
            normals[n * 4 + 1] = Math.round(v.y * 127);
            normals[n * 4 + 2] = Math.round(v.z * 127);
            if (uvs && map) {
                v.set(map.getX(i), map.getY(i), 1);
                if (uvMatrix) v.applyMatrix3(uvMatrix);
                uvs[n * 2] = v.x;
                uvs[n * 2 + 1] = v.y;
            }
            if (!colors) continue;
            if (flat) colors.set(flat, n * 4);
            else if (paint?.half) for (let j = 0; j < 3; j++) colors[n * 4 + j] = paint.data.array[i * 4 + j];
            else for (let j = 0; j < 3; j++) colors[n * 4 + j] = half(paint ? paint.getComponent(i, j) : 1);
        }
        const mirrored = matrix && matrix.determinant() < 0;
        const total = geo.index ? geo.index.count : count;
        for (let i = 0; i < total; i++) {
            const from = mirrored ? i - (i % 3) + [1, 0, 2][i % 3] : i;
            index[next + i] = at + (geo.index ? geo.index.array[from] : from);
        }
        at += count;
        next += total;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    out.setAttribute('normal', packedNormal(normals));
    if (colors) out.setAttribute('color', packedColor(colors));
    if (uvs) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    out.setIndex(new THREE.BufferAttribute(index, 1));
    return out;
}

// Thousands of little leaf cards as one shape. Making each one a geometry of its own
// left hundreds of megabytes for the browser to clean up.
export class Leaves {
    constructor() {
        this.position = [];
        this.normal = [];
        this.index = [];
    }

    // A w by h card facing +z, turned around x, then y, then moved.
    add(w, h, rx, ry, x, y, z) {
        const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)];
        const n = this.position.length / 3;
        for (const [a, b] of [[-w / 2, h / 2], [w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]]) {
            this.position.push(a * cy + b * sx * sy + x, b * cx + y, b * sx * cy - a * sy + z);
            this.normal.push(cx * sy, -sx, cx * cy);
        }
        this.index.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
    }

    get empty() {
        return !this.index.length;
    }

    geometry() {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
        geo.setIndex(this.index);
        return geo;
    }
}

function release() {
    this.array = null;
}

// Once a finished shape is on the graphics card the page's own copy can go.
export function releaseShapes(root) {
    root.traverse((o) => {
        const geo = o.geometry;
        if (!geo || o.isInstancedMesh) return;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        for (const attribute of [...Object.values(geo.attributes), geo.index]) {
            if (attribute) (attribute.isInterleavedBufferAttribute ? attribute.data : attribute).onUpload(release);
        }
    });
}

// Send pictures to the graphics card, letting each canvas go before drawing in the next.
export async function sendPictures(textures, renderer, pause) {
    const bySource = new Map();
    for (const texture of textures) {
        if (!bySource.has(texture.source)) bySource.set(texture.source, []);
        bySource.get(texture.source).push(texture);
    }
    let sent = 0;
    for (const [source, users] of bySource) {
        for (const texture of users) renderer.initTexture(texture);
        if (source.data instanceof HTMLCanvasElement) source.data.width = source.data.height = 0;
        if (++sent % 8 === 0) await pause();
    }
}
