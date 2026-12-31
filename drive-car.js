// The car: a low coupe lofted from cross-sections. Forward is +z, up is +y, meters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FRONT = { z: 1.32, x: 0.86, r: 0.335, w: 0.25 };
const REAR = { z: -1.24, x: 0.93, r: 0.365, w: 0.33 };
const TAIL = -2.12;
const NOSE = 2.34;

// z, half width, belt height, deck height at center, fender bulge
const BODY = [
    [-2.12, 1.0, 0.70, 0.80, 0.07],
    [-1.8, 1.07, 0.70, 0.82, 0.12],
    [-1.24, 1.11, 0.70, 0.80, 0.18],
    [-0.55, 1.03, 0.62, 0.78, 0.07],
    [0.15, 0.95, 0.57, 0.74, 0.01],
    [0.75, 0.97, 0.57, 0.68, 0.07],
    [1.32, 1.01, 0.60, 0.59, 0.19],
    [1.85, 0.96, 0.48, 0.50, 0.09],
    [2.2, 0.84, 0.38, 0.41, 0.01],
    [2.34, 0.70, 0.32, 0.35, 0]
];
// z, half width, base height, height above base
const CANOPY = [
    [-1.62, 0.34, 0.74, 0.03],
    [-1.2, 0.48, 0.70, 0.22],
    [-0.7, 0.60, 0.68, 0.38],
    [-0.2, 0.68, 0.66, 0.46],
    [0.2, 0.70, 0.64, 0.45],
    [0.65, 0.68, 0.60, 0.29],
    [1.12, 0.56, 0.54, 0.05]
];

function sample(keys, z) {
    let i = 0;
    while (i < keys.length - 2 && z > keys[i + 1][0]) i++;
    const k = (j) => keys[Math.min(keys.length - 1, Math.max(0, j))];
    const [p0, p1, p2, p3] = [k(i - 1), k(i), k(i + 1), k(i + 2)];
    const span = p2[0] - p1[0];
    const f = Math.min(1, Math.max(0, (z - p1[0]) / span));
    return p1.slice(1).map((a, n) => {
        const b = p2[n + 1];
        const m1 = i === 0 ? (b - a) : (b - p0[n + 1]) / (p2[0] - p0[0]) * span;
        const m2 = i + 2 >= keys.length ? (b - a) : (p3[n + 1] - a) / (p3[0] - p1[0]) * span;
        const f2 = f * f;
        const f3 = f2 * f;
        return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * b + (f3 - f2) * m2;
    });
}

// Ends of the car bow inward toward the corners.
function bow(x, z) {
    return z - Math.sign(z) * 0.15 * x * x * THREE.MathUtils.smoothstep(Math.abs(z), 1.45, 2.2);
}

// s runs -1..1 across the top of the body.
function bodyTop(z, s, lift = 0) {
    const [w, belt, deck, fender] = sample(BODY, z);
    const x = w * s;
    const a = Math.abs(s);
    const crown = deck + fender * Math.exp(-Math.pow((a - 0.78) / 0.2, 2)) - 0.03 * s * s;
    const y = belt + (crown - belt) * Math.pow(Math.max(0, 1 - Math.pow(a, 7)), 1 / 3);
    return [x * (1 + lift * 0.5), y + lift, bow(x, z)];
}

function sideBottom(z) {
    let y = 0.17 + 0.05 * THREE.MathUtils.smoothstep(z, 1.8, 2.34) + 0.12 * THREE.MathUtils.smoothstep(-z, 1.75, 2.12);
    for (const wheel of [FRONT, REAR]) {
        const r = wheel.r + 0.05;
        const d = z - wheel.z;
        if (Math.abs(d) < r) y = Math.max(y, wheel.r + Math.sqrt(r * r - d * d));
    }
    return y;
}

function grid(rows, cols, point) {
    const positions = [];
    const index = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) positions.push(...point(r / rows, c / cols));
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const a = r * (cols + 1) + c;
            const b = a + cols + 1;
            index.push(a, a + 1, b, a + 1, b + 1, b);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
}

// Rows run back to front, columns from the car's -x side to its +x side.
function bodyShell() {
    const zs = [];
    for (let i = 0; i <= 200; i++) zs.push(TAIL + (NOSE - TAIL) * (i / 200));
    const top = 44;
    const side = 9;
    const cols = side * 2 + top;
    return grid(zs.length - 1, cols, (r, c) => {
        const z = zs[Math.round(r * (zs.length - 1))];
        const k = Math.round(c * cols);
        const [w, belt] = sample(BODY, z);
        if (k >= side && k <= side + top) return bodyTop(z, Math.sin(((k - side) / top - 0.5) * Math.PI));
        const v = (k < side ? side - k : k - side - top) / side;
        const sign = k < side ? -1 : 1;
        const low = Math.min(sideBottom(z), belt - 0.005);
        const door = THREE.MathUtils.smoothstep(z, -0.95, -0.35) * THREE.MathUtils.smoothstep(-z, -0.95, -0.3);
        const x = w * (1 - 0.05 * v * v) - 0.085 * door * Math.sin(Math.PI * Math.min(1, v * 1.15));
        return [sign * x, belt + (low - belt) * v, bow(x, z)];
    });
}

function patch(surface, z0, z1, s0, s1, lift, rows = 24, cols = 16) {
    return grid(rows, cols, (r, c) => surface(z0 + (z1 - z0) * r, s0 + (s1 - s0) * c, lift));
}

function canopy(z, s, lift = 0) {
    const [w, base, height] = sample(CANOPY, z);
    const a = Math.min(1, Math.abs(s));
    return [w * s * (1 + lift), base + (height + lift) * Math.pow(1 - Math.pow(a, 2.7), 1 / 2.1), z];
}

function box(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    return geo.translate(x, y, z);
}

// A tube that follows the curve of the tail between two x positions.
function tailTube(x0, x1, y, radius, out = 0.02, drop = 0) {
    const points = [];
    for (let i = 0; i <= 24; i++) {
        const x = x0 + (x1 - x0) * (i / 24);
        points.push(new THREE.Vector3(x, y - drop * x * x, bow(x, TAIL) - out));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, radius, 8);
}

function tailPanel() {
    // Dark recessed face that closes the back of the car.
    return grid(10, 32, (r, c) => {
        const s = (c - 0.5) * 2;
        const [x, topY] = bodyTop(TAIL, s * 0.985);
        const y = 0.3 + (topY - 0.012 - 0.3) * r;
        return [-x, y, bow(x, TAIL) + 0.045 * Math.sin(Math.PI * r) + 0.004];
    });
}

function wheelParts(spec) {
    const { r, w } = spec;
    const h = w / 2;
    const tire = new THREE.LatheGeometry([
        [r * 0.7, -h * 0.9], [r * 0.9, -h], [r * 0.985, -h * 0.86], [r, -h * 0.6], [r, -h * 0.3], [r * 0.975, -h * 0.28], [r * 0.975, -h * 0.2], [r, -h * 0.18],
        [r, h * 0.18], [r * 0.975, h * 0.2], [r * 0.975, h * 0.28], [r, h * 0.3], [r, h * 0.6], [r * 0.985, h * 0.86], [r * 0.9, h], [r * 0.7, h * 0.9]
    ].map(([x, y]) => new THREE.Vector2(x, y)), 48).rotateZ(Math.PI / 2);
    const metal = [];
    metal.push(new THREE.LatheGeometry([
        [r * 0.72, -h * 0.95], [r * 0.69, -h * 0.8], [r * 0.64, 0], [r * 0.69, h * 0.8], [r * 0.72, h * 0.95]
    ].map(([x, y]) => new THREE.Vector2(x, y)), 48).rotateZ(Math.PI / 2));
    for (const face of [-1, 1]) {
        metal.push(new THREE.CylinderGeometry(r * 0.15, r * 0.19, 0.04, 20).rotateZ(Math.PI / 2).translate(face * h * 0.62, 0, 0));
        for (let i = 0; i < 10; i++) {
            const spoke = box(0.022, r * 0.6, 0.026, face * h * 0.68, r * 0.4, 0, 0, 0, face * 0.1);
            metal.push(spoke.applyMatrix4(new THREE.Matrix4().makeRotationX((i / 10) * Math.PI * 2 + (i % 2) * 0.14)));
        }
    }
    const disc = new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.03, 32).rotateZ(Math.PI / 2);
    return { tire, metal: join(metal), disc };
}

function join(parts) {
    return mergeGeometries(parts.map((g) => {
        const flat = g.index ? g.toNonIndexed() : g;
        for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
        return flat;
    }));
}

// Streetlights slide over the paint: each lamp is reflected where it really is.
function reflectLamps(material, uniforms, strength) {
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms, { uLampStrength: { value: strength } });
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nuniform vec3 uLamps[6];\nuniform float uLampStrength;')
            .replace('#include <opaque_fragment>', `
                {
                    vec3 n = inverseTransformDirection(normal, viewMatrix);
                    vec3 r = reflect(normalize(vAt - cameraPosition), n);
                    for (int i = 0; i < 6; i++) {
                        vec3 to = uLamps[i] - vAt;
                        float d2 = dot(to, to);
                        float hit = max(dot(r, to / sqrt(d2)), 0.0);
                        float shine = pow(hit, 420.0) * 5.0 + pow(hit, 40.0) * 0.28;
                        outgoingLight += vec3(1.0, 0.62, 0.32) * shine * uLampStrength / (1.0 + d2 * 0.006);
                    }
                }
                #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => 'lamps';
    return material;
}

function createFlame() {
    const uniforms = { uKick: { value: 0 }, uTime: { value: 0 } };
    const geo = new THREE.CylinderGeometry(0.1, 0.012, 1, 20, 24, true).rotateX(Math.PI / 2).translate(0, 0, -0.5);
    const flame = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms,
        vertexShader: `
            uniform float uTime, uKick;
            varying float vAlong, vEdge;
            void main() {
                vAlong = -position.z;
                vec3 p = position;
                float shake = sin(uTime * 61.0 + vAlong * 19.0) * 0.5 + sin(uTime * 97.0 - vAlong * 31.0) * 0.5;
                p.xy *= 1.0 + 0.45 * sin(vAlong * 3.14159) + shake * 0.1 * vAlong;
                p.z *= 0.5 + 2.1 * uKick;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                vEdge = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz)));
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            uniform float uTime, uKick;
            varying float vAlong, vEdge;
            void main() {
                float diamonds = 0.6 + 0.4 * cos(vAlong * 26.0 - uTime * 9.0);
                vec3 hot = mix(vec3(0.35, 0.6, 1.0) * 3.2, vec3(1.0, 0.36, 0.08) * 2.4, smoothstep(0.0, 0.42, vAlong));
                hot += vec3(1.0, 0.8, 0.6) * 2.2 * diamonds * exp(-vAlong * 4.0);
                float a = pow(clamp(vEdge, 0.0, 1.0), 1.4) * pow(clamp(1.0 - vAlong, 0.0, 1.0), 1.3) * smoothstep(0.02, 0.4, uKick);
                gl_FragColor = vec4(hot * a, 1.0);
            }`
    }));
    flame.frustumCulled = false;
    flame.userData.uniforms = uniforms;
    return flame;
}

function createPlate() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.23).rotateY(Math.PI).translate(0, 0.47, TAIL - 0.035),
        new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.8 })
    );
    let shown = '';
    function set(place, year) {
        const key = `${place}${year}`;
        if (key === shown) return;
        shown = key;
        g.fillStyle = '#efe9dc';
        g.fillRect(0, 0, 512, 256);
        g.strokeStyle = '#1b2440';
        g.lineWidth = 10;
        g.strokeRect(12, 12, 488, 232);
        g.fillStyle = '#b4471a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '700 46px Arial, sans-serif';
        g.fillText(place, 256, 52);
        g.fillStyle = '#1b2440';
        g.font = '700 156px "Arial Narrow", Arial, sans-serif';
        g.fillText(String(year), 256, 156);
        map.needsUpdate = true;
    }
    return { mesh, set, map };
}

export function buildCar(env) {
    const car = new THREE.Group();
    const lamps = { uLamps: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 1e4, 0)) } };
    const paint = reflectLamps(new THREE.MeshPhysicalMaterial({
        color: 0xc8480c, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05,
        envMap: env, envMapIntensity: 1, side: THREE.DoubleSide
    }), lamps, 1);
    const glass = reflectLamps(new THREE.MeshPhysicalMaterial({
        color: 0x05060a, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02,
        envMap: env, envMapIntensity: 1.2, side: THREE.DoubleSide
    }), lamps, 1.1);
    const carbon = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.42, metalness: 0.5, envMap: env, envMapIntensity: 0.6, side: THREE.DoubleSide });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.82, metalness: 0 });
    const alloy = new THREE.MeshStandardMaterial({ color: 0x9a8a78, roughness: 0.24, metalness: 1, envMap: env, envMapIntensity: 1.3 });
    const titanium = new THREE.MeshStandardMaterial({ color: 0x8a93b8, roughness: 0.22, metalness: 1, envMap: env, envMapIntensity: 1.5, side: THREE.DoubleSide });
    const tailLight = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1608, emissiveIntensity: 3.4 });
    const hazard = new THREE.MeshStandardMaterial({ color: 0x1a0a00, emissive: 0xff7a10, emissiveIntensity: 0 });
    const headLight = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xe8f0ff, emissiveIntensity: 7, side: THREE.DoubleSide });

    const parts = new Map();
    const add = (material, ...geos) => {
        if (!parts.has(material)) parts.set(material, []);
        parts.get(material).push(...geos);
    };

    add(paint, bodyShell());
    add(glass, patch(canopy, -1.62, 1.12, -1, 1, 0, 60, 40));
    // Roof skin and the two buttresses that run down to the tail.
    add(paint, patch(canopy, -0.42, 0.24, -0.66, 0.66, 0.008));
    for (const s of [-1, 1]) {
        add(paint, patch(canopy, -1.6, 1.05, s * 0.74, s * 0.93, 0.01, 50, 6));
        // Side intakes ahead of the rear wheels.
        add(carbon, box(0.05, 0.15, 0.36, s * 0.95, 0.5, -0.62, 0, s * -0.2));
        add(carbon, box(0.1, 0.05, 1.75, s * 0.94, 0.17, 0.04));
        add(paint, new THREE.SphereGeometry(0.1, 20, 12).scale(1.05, 0.55, 0.75).translate(s * 0.98, 0.83, 0.62));
        add(carbon, box(0.2, 0.02, 0.05, s * 0.84, 0.77, 0.62, 0, 0, s * 0.4));
        add(headLight, patch(bodyTop, 1.98, 2.06, s * 0.5, s * 0.92, 0.006, 4, 12));
        add(carbon, patch(bodyTop, 1.45, 1.75, s * 0.18, s * 0.42, 0.004, 6, 8));
        add(carbon, patch(bodyTop, -1.5, -0.98, s * 0.72, s * 0.86, 0.005, 10, 6));
    }
    // Louvers over the engine.
    for (let i = 0; i < 6; i++) {
        const z = -0.62 - i * 0.155;
        const [w, base, height] = sample(CANOPY, z);
        add(carbon, box(w * 1.36, 0.016, 0.12, 0, base + height * 0.985 + 0.018, z, 0.12));
    }
    add(carbon, box(1.5, 0.3, 3.9, 0, 0.32, 0.02));
    add(carbon, box(1.72, 0.03, 0.34, 0, 0.17, 2.12), box(1.2, 0.03, 0.2, 0, 0.17, 2.32));
    add(carbon, tailPanel());

    // Tail: one unbroken light bar with a thinner line under it at each side.
    add(tailLight, tailTube(-0.93, 0.93, 0.7, 0.017, 0.012, 0.03));
    for (const s of [-1, 1]) {
        add(tailLight, tailTube(s * 0.44, s * 0.92, 0.625, 0.009, 0.01, 0.02));
        add(tailLight, tailTube(s * 0.52, s * 0.9, 0.575, 0.009, 0.01, 0.02));
    }
    for (const s of [-1, 1]) add(hazard, tailTube(s * 0.6, s * 0.93, 0.662, 0.016, 0.014, 0.025));
    add(carbon, tailTube(-0.96, 0.96, 0.765, 0.03, -0.01, 0.03));
    // Diffuser
    add(carbon, box(1.5, 0.03, 0.55, 0, 0.25, -1.98, 0.3));
    for (let i = -3; i <= 3; i++) if (i) add(carbon, box(0.018, 0.17, 0.5, i * 0.2, 0.23, -2.02));

    // Wing: a real airfoil on two swept struts, with its own light.
    const foil = new THREE.Shape();
    foil.moveTo(-0.19, 0.0);
    foil.bezierCurveTo(-0.08, -0.028, 0.12, -0.03, 0.19, 0.0);
    foil.bezierCurveTo(0.2, 0.02, 0.08, 0.034, -0.19, 0.012);
    const wing = new THREE.ExtrudeGeometry(foil, { depth: 1.96, steps: 24, bevelEnabled: false, curveSegments: 10 })
        .translate(0, 0, -0.98).rotateY(-Math.PI / 2);
    const wp = wing.attributes.position;
    for (let i = 0; i < wp.count; i++) wp.setY(i, wp.getY(i) - 0.07 * Math.pow(wp.getX(i), 4));
    wing.rotateX(0.1).translate(0, 1.13, -1.92);
    wing.computeVertexNormals();
    add(carbon, wing);
    for (const s of [-1, 1]) {
        add(carbon, box(0.02, 0.4, 0.16, s * 0.5, 0.95, -1.84, -0.22));
        add(carbon, box(0.016, 0.17, 0.42, s * 0.985, 1.05, -1.92));
    }
    add(tailLight, box(0.62, 0.009, 0.01, 0, 1.128, -2.112));

    // Exhausts
    const flames = [];
    for (const x of [-0.36, 0.36]) {
        add(titanium, new THREE.CylinderGeometry(0.088, 0.078, 0.26, 32, 1, true).rotateX(-Math.PI / 2).translate(x, 0.4, -2.12));
        add(titanium, new THREE.TorusGeometry(0.088, 0.009, 10, 32).translate(x, 0.4, -2.25));
        const flame = createFlame();
        flame.position.set(x, 0.4, -2.2);
        car.add(flame);
        flames.push(flame);
    }

    for (const [material, geos] of parts) {
        const mesh = new THREE.Mesh(join(geos), material);
        mesh.castShadow = material === paint || material === glass || material === carbon;
        car.add(mesh);
    }

    const wheels = [];
    for (const spec of [FRONT, REAR]) {
        const { tire, metal, disc } = wheelParts(spec);
        for (const s of [-1, 1]) {
            const wheel = new THREE.Group();
            wheel.add(new THREE.Mesh(tire, rubber), new THREE.Mesh(metal, alloy), new THREE.Mesh(disc, titanium));
            wheel.children[0].castShadow = true;
            wheel.position.set(s * spec.x, spec.r, spec.z);
            car.add(wheel);
            wheels.push(wheel);
        }
    }

    const plate = createPlate();
    car.add(plate.mesh);

    for (const x of [-0.6, 0.6]) {
        const spot = new THREE.SpotLight(0xf2f2ff, 150, 80, 0.44, 0.8, 1.25);
        spot.position.set(x, 0.62, 2.2);
        spot.target.position.set(x * 1.4, -0.4, 26);
        car.add(spot, spot.target);
    }
    const tailGlow = new THREE.PointLight(0xff2208, 3, 8, 2);
    tailGlow.position.set(0, 0.55, -2.6);
    car.add(tailGlow);

    // Soft shadow under the car, multiplied into whatever is below.
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 v;
            void main() {
                vec2 q = abs(v) - vec2(0.72, 1.85);
                float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
                gl_FragColor = vec4(0.0, 0.0, 0.0, 0.92 * smoothstep(0.62, -0.3, d));
            }`
    }));

    car.userData = { wheels, flames, tailGlow, tailLight, hazard, plate, lamps: lamps.uLamps.value, shadow };
    return car;
}
