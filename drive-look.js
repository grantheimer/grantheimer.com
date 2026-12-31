// Sky, city moods, streetlights, wet road and the final film pass for the drive.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const NOISE = `
    float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
                   mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) {
        float a = 0.5;
        float s = 0.0;
        for (int i = 0; i < 4; i++) {
            s += a * vnoise(p);
            p = p * 2.03 + 17.1;
            a *= 0.5;
        }
        return s;
    }
`;

// ---------------------------------------------------------------- moods

// Each stop has its own night. Between stops the values blend.
const BASE = { stars: 0.6, milky: 0, cross: 0, clouds: 0.5, snow: 0, wet: 0.8, dawn: 0, moon: 1, fog: 0.0022 };
const MOODS = {
    dallas: { zenith: 0x060a1e, mid: 0x1d1740, horizon: 0x6a2c3a, glow: 0xff7a35 },
    // Austin is "the city of the violet crown".
    austin: { zenith: 0x0a0828, mid: 0x3a1566, horizon: 0x8c2c78, glow: 0xff5a8a, clouds: 0.7 },
    canberra: { zenith: 0x02040f, mid: 0x081434, horizon: 0x1c2c50, glow: 0x9a4a34, stars: 1.5, milky: 1, cross: 1, clouds: 0, wet: 0.35, moon: 0, fog: 0.0014 },
    dallas2: { zenith: 0x050c20, mid: 0x14224e, horizon: 0x4a3862, glow: 0xffa04a, clouds: 0.4 },
    denver: { zenith: 0x030a1e, mid: 0x0c2c58, horizon: 0x2e6090, glow: 0x8ac8ff, snow: 1, clouds: 0.6, stars: 0.9, wet: 0.6, fog: 0.0026 },
    charleston: { zenith: 0x03121c, mid: 0x0a3846, horizon: 0x2c706c, glow: 0xffb488, wet: 0.9, clouds: 0.3, fog: 0.0034 },
    austin2: { zenith: 0x0d0630, mid: 0x4c1870, horizon: 0xb03a6c, glow: 0xff6a4a, clouds: 0.8 },
    newyork: { zenith: 0x050914, mid: 0x142444, horizon: 0x44506e, glow: 0xffb060, wet: 1, clouds: 0.9, stars: 0.25 },
    liberty: { zenith: 0x0c1c44, mid: 0x443e7c, horizon: 0x9c4c6c, glow: 0xff9a5a, wet: 1, clouds: 0.9, stars: 0.3, dawn: 1, moon: 0.4 }
};
const NUMBERS = Object.keys(BASE);
const COLORS = ['zenith', 'mid', 'horizon', 'glow'];

export function createMoods(tOf) {
    const stops = [
        [0, 'dallas'], [tOf.hodges, 'dallas'],
        [tOf['austin-1'], 'austin'], [tOf['ut-1'], 'austin'],
        [tOf.anu - 0.012, 'canberra'], [tOf.anu + 0.008, 'canberra'],
        [tOf['ut-2'], 'austin'], [tOf.amd, 'austin'],
        [tOf['dallas-2'], 'dallas2'], [tOf.allegro, 'dallas2'],
        [tOf.denver - 0.045, 'denver'], [tOf.ghx, 'denver'],
        [tOf.charleston - 0.02, 'charleston'], [tOf.charleston + 0.068, 'charleston'],
        [tOf['austin-2'], 'austin2'], [tOf['austin-out'], 'austin2'],
        [tOf.newyork - 0.06, 'newyork'], [tOf.newyork, 'newyork'],
        [tOf.liberty - 0.008, 'liberty'], [1, 'liberty']
    ].map(([t, name]) => {
        const src = MOODS[name];
        const mood = { ...BASE, ...src };
        for (const key of COLORS) mood[key] = new THREE.Color(src[key]);
        return { t, mood };
    });
    const now = { ...BASE };
    for (const key of COLORS) now[key] = new THREE.Color();

    return function moodAt(t) {
        let i = 0;
        while (i < stops.length - 2 && t > stops[i + 1].t) i++;
        const a = stops[i];
        const b = stops[i + 1];
        const f = THREE.MathUtils.smoothstep(t, a.t, Math.max(b.t, a.t + 1e-6));
        for (const key of COLORS) now[key].lerpColors(a.mood[key], b.mood[key], f);
        for (const key of NUMBERS) now[key] = THREE.MathUtils.lerp(a.mood[key], b.mood[key], f);
        return now;
    };
}

// ---------------------------------------------------------------- sky

export function createSky() {
    const uniforms = {
        uZenith: { value: new THREE.Color() },
        uMid: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uTime: { value: 0 },
        uStars: { value: 1 },
        uMilky: { value: 0 },
        uCross: { value: 0 },
        uClouds: { value: 0 },
        uDawn: { value: 0 },
        uMoon: { value: 1 }
    };
    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(10, 48, 32),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms,
            vertexShader: `
                varying vec3 vDir;
                void main() {
                    vDir = position;
                    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    gl_Position = p.xyww; // always behind everything
                }
            `,
            fragmentShader: `
                varying vec3 vDir;
                uniform vec3 uZenith, uMid, uHorizon, uGlow;
                uniform float uTime, uStars, uMilky, uCross, uClouds, uDawn, uMoon;
                ${NOISE}
                float hash31(vec3 p) {
                    p = fract(p * 0.1031);
                    p += dot(p, p.zyx + 31.32);
                    return fract((p.x + p.y) * p.z);
                }
                float starLayer(vec3 dir, float scale, float rarity) {
                    vec3 q = dir * scale;
                    vec3 id = floor(q);
                    float r = hash31(id);
                    if (r < rarity) return 0.0;
                    vec3 c = vec3(hash31(id + 7.0), hash31(id + 13.0), hash31(id + 29.0)) * 0.5 + 0.25;
                    float d = length(fract(q) - c);
                    float twinkle = 0.75 + 0.25 * sin(uTime * (1.0 + r * 3.0) + r * 900.0);
                    return smoothstep(0.17, 0.0, d) * twinkle * (0.35 + 0.65 * hash31(id + 3.0));
                }
                float point(vec3 dir, vec3 at, float size) {
                    float d = distance(dir, normalize(at));
                    return smoothstep(size, 0.0, d) + 0.18 * smoothstep(size * 5.0, 0.0, d);
                }
                void main() {
                    vec3 dir = normalize(vDir);
                    float h = max(dir.y, 0.0);
                    vec2 az = normalize(dir.xz + 1e-5);

                    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.26, h));
                    col = mix(col, uZenith, smoothstep(0.16, 0.75, h));
                    float drift = 0.65 + 0.35 * sin(az.x * 5.0 + az.y * 3.0);
                    col += uGlow * exp(-h * 15.0) * 0.42 * drift;

                    float ahead = pow(max(-az.y, 0.0), 6.0);
                    col += uDawn * ahead * (vec3(1.0, 0.42, 0.16) * exp(-h * 10.0) * 0.55
                                            + vec3(1.0, 0.8, 0.5) * exp(-h * 40.0) * 0.5);

                    float cover = 0.0;
                    if (uClouds > 0.01 && h > 0.015) {
                        vec2 cp = dir.xz / (h + 0.16);
                        float n = fbm(cp * vec2(0.9, 1.9) + vec2(uTime * 0.012, 0.0));
                        cover = smoothstep(0.46, 0.8, n) * smoothstep(0.015, 0.14, h) * uClouds;
                        vec3 lit = mix(uMid * 0.8, uHorizon * 1.1 + uGlow * 0.2, exp(-h * 5.0));
                        lit += uDawn * ahead * vec3(1.0, 0.36, 0.22) * exp(-h * 3.5) * 0.7;
                        col = mix(col, lit, cover * 0.8);
                    }

                    float clear = (1.0 - cover) * smoothstep(0.02, 0.2, h);
                    float stars = starLayer(dir, 95.0, 0.985) + 0.6 * starLayer(dir, 170.0, 0.98);
                    col += stars * uStars * clear * vec3(0.85, 0.92, 1.0) * 1.5;

                    if (uMilky > 0.01) {
                        float off = dot(dir, normalize(vec3(0.75, 0.5, 0.2)));
                        float band = exp(-off * off * 22.0);
                        vec2 mp = vec2(dot(dir, normalize(vec3(-0.4, 0.8, -0.45))), off) * vec2(4.0, 9.0);
                        float dust = fbm(mp * 1.6 + 4.0);
                        float gas = fbm(mp + 9.0);
                        vec3 milk = mix(vec3(0.26, 0.32, 0.6), vec3(0.85, 0.55, 0.5), gas);
                        col += uMilky * clear * band * milk * smoothstep(0.25, 0.85, gas) * (1.0 - 0.8 * smoothstep(0.45, 0.7, dust)) * 0.9;
                        col += uMilky * clear * band * starLayer(dir, 240.0, 0.93) * 0.8;
                    }
                    if (uCross > 0.01) {
                        float c = point(dir, vec3(-0.27, 0.47, -0.84), 0.0075) + point(dir, vec3(-0.30, 0.29, -0.90), 0.0085)
                                + point(dir, vec3(-0.37, 0.40, -0.84), 0.0075) + point(dir, vec3(-0.21, 0.385, -0.90), 0.0065)
                                + 0.6 * point(dir, vec3(-0.24, 0.335, -0.91), 0.0045);
                        col += c * uCross * vec3(0.8, 0.9, 1.0) * 2.6;
                    }

                    vec3 moonDir = normalize(vec3(0.30, 0.27, -0.91));
                    float md = distance(dir, moonDir);
                    float disc = smoothstep(0.050, 0.0475, md);
                    vec2 mp = (dir - moonDir).xy * 34.0;
                    float maria = 0.62 + 0.38 * smoothstep(0.66, 0.32, fbm(mp + 3.4));
                    float veil = 1.0 - cover * 0.65;
                    col = mix(col, vec3(1.0, 0.93, 0.8) * maria * 1.25, disc * uMoon * veil);
                    col += uMoon * veil * vec3(0.75, 0.72, 0.8) * (0.16 * exp(-md * 15.0) + 0.05 * exp(-md * 4.0));

                    gl_FragColor = vec4(col, 1.0);
                }
            `
        })
    );
    sky.name = 'sky';
    sky.frustumCulled = false;
    sky.renderOrder = 1; // after the scenery, so hidden sky is never shaded
    return sky;
}

export function applySky(sky, mood, time) {
    const u = sky.material.uniforms;
    u.uZenith.value.copy(mood.zenith);
    u.uMid.value.copy(mood.mid);
    u.uHorizon.value.copy(mood.horizon);
    u.uGlow.value.copy(mood.glow);
    u.uTime.value = time;
    u.uStars.value = mood.stars;
    u.uMilky.value = mood.milky;
    u.uCross.value = mood.cross;
    u.uClouds.value = mood.clouds;
    u.uDawn.value = mood.dawn;
    u.uMoon.value = mood.moon;
}

// What shiny things reflect: a dim night dome with long soft light strips.
export function createNightEnvironment(renderer) {
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 v;
            void main() {
                float h = normalize(v).y;
                vec3 c = mix(vec3(0.62, 0.25, 0.3), vec3(0.06, 0.08, 0.24), smoothstep(0.0, 0.4, h));
                c = mix(vec3(0.012, 0.011, 0.016), c, smoothstep(-0.06, 0.03, h));
                gl_FragColor = vec4(c, 1.0);
            }`
    })));
    const strip = (color, power, w, l, x, y, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, l), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
        m.position.set(x, y, z);
        room.add(m);
    };
    strip(0xffc48a, 7, 1.6, 34, -9, 13, 0);
    strip(0x9fc0ff, 5, 1.6, 34, 9, 13, 0);
    strip(0xffe6c8, 4, 14, 1.2, 0, 10, -17);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const texture = pmrem.fromScene(room, 0.02).texture;
    pmrem.dispose();
    return texture;
}

// ---------------------------------------------------------------- streetlights

// heads: Vector3 positions of the lamp heads, in driving order.
export function createLamps(heads, color = new THREE.Color(0xffb468)) {
    const group = new THREE.Group();
    const matrix = new THREE.Matrix4();
    const make = (geometry, options, y, name) => {
        const mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { uColor: { value: color } },
            ...options
        }), heads.length);
        heads.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(p.x, y ?? p.y, p.z)));
        mesh.frustumCulled = false;
        mesh.name = name;
        group.add(mesh);
        return mesh;
    };

    // Multiplies the ground under it, so asphalt grain and paint light up.
    const disc = new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2);
    const pools = make(disc, {
        blending: THREE.CustomBlending,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.OneFactor,
        vertexShader: `
            varying vec2 vP;
            varying float vD;
            void main() {
                vP = position.xz / 8.5;
                vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0);
                vD = -mv.z;
                gl_Position = projectionMatrix * mv;
                gl_Position.z -= 0.0004 * gl_Position.w;
            }`,
        fragmentShader: `
            varying vec2 vP;
            varying float vD;
            uniform vec3 uColor;
            void main() {
                float r = length(vP);
                float a = pow(max(1.0 - r, 0.0), 1.7) * smoothstep(320.0, 160.0, vD);
                gl_FragColor = vec4(uColor * a * 9.0, 1.0);
            }`
    }, 0.06, 'pools');

    const coneGeo = new THREE.ConeGeometry(3.1, 6.1, 28, 1, true).translate(0, -3.05, 0);
    make(coneGeo, {
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `
            varying float vDown;
            varying float vEdge;
            varying float vD;
            void main() {
                vDown = -position.y / 6.1;
                vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0);
                vec3 n = normalize(normalMatrix * normal);
                vEdge = abs(dot(n, normalize(mv.xyz)));
                vD = -mv.z;
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            varying float vDown;
            varying float vEdge;
            varying float vD;
            uniform vec3 uColor;
            void main() {
                float a = pow(clamp(vEdge, 0.0, 1.0), 2.2) * pow(clamp(1.0 - vDown, 0.0, 1.0), 1.5) * 0.2;
                a *= smoothstep(1.5, 9.0, vD) * smoothstep(260.0, 90.0, vD);
                gl_FragColor = vec4(uColor * a, 1.0);
            }`
    }, undefined, 'cones');

    make(new THREE.PlaneGeometry(1, 1), {
        blending: THREE.AdditiveBlending,
        vertexShader: `
            varying vec2 vP;
            varying float vD;
            void main() {
                vP = position.xy * 2.0;
                vec4 mv = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
                vD = -mv.z;
                mv.xy += position.xy * (2.6 + vD * 0.012);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            varying vec2 vP;
            varying float vD;
            uniform vec3 uColor;
            void main() {
                float r = length(vP);
                float core = smoothstep(0.16, 0.0, r) * 3.0;
                float halo = pow(max(1.0 - r, 0.0), 3.0) * 0.55;
                float streak = exp(-abs(vP.y) * 34.0) * pow(max(1.0 - abs(vP.x), 0.0), 2.0) * 0.45;
                float fade = smoothstep(1.0, 6.0, vD) * smoothstep(900.0, 250.0, vD);
                gl_FragColor = vec4(uColor * (core + halo + streak) * fade, 1.0);
            }`
    }, undefined, 'halos');

    return { group, pools };
}

// ---------------------------------------------------------------- wet road

export function createReflection() {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const eye = new THREE.PerspectiveCamera();
    const matrix = new THREE.Matrix4();
    const look = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const uniforms = {
        uMirror: { value: target.texture },
        uMirrorMatrix: { value: matrix },
        uWet: { value: 0 }
    };

    function render(renderer, scene, camera, hidden) {
        camera.updateMatrixWorld();
        camera.getWorldDirection(forward);
        eye.position.set(camera.position.x, -camera.position.y, camera.position.z);
        look.set(eye.position.x + forward.x, eye.position.y - forward.y, eye.position.z + forward.z);
        eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        eye.up.y *= -1;
        eye.lookAt(look);
        eye.fov = camera.fov;
        eye.aspect = camera.aspect;
        eye.near = 0.3;
        eye.far = 420;
        eye.view = null;
        // The mirrored view is flipped left to right.
        if (camera.view?.enabled) eye.setViewOffset(camera.view.fullWidth, camera.view.fullHeight, -camera.view.offsetX, camera.view.offsetY, camera.view.width, camera.view.height);
        eye.updateProjectionMatrix();
        eye.updateMatrixWorld();
        matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
        matrix.multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);

        const shown = hidden.filter((o) => o.visible);
        for (const o of shown) o.visible = false;
        const shadows = renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate = false;
        const before = renderer.getRenderTarget();
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, eye);
        renderer.setRenderTarget(before);
        renderer.shadowMap.autoUpdate = shadows;
        for (const o of shown) o.visible = true;
    }

    // Adds rain-slick reflections to a flat ground material.
    function wet(material, amount) {
        material.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, uniforms, { uAmount: { value: amount } });
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', `#include <common>
                    varying vec3 vGround;
                    uniform sampler2D uMirror;
                    uniform mat4 uMirrorMatrix;
                    uniform float uWet;
                    uniform float uAmount;
                    ${NOISE}`)
                .replace('#include <opaque_fragment>', `
                    {
                        vec2 g = vGround.xz;
                        float far = length(cameraPosition - vGround);
                        float puddle = smoothstep(0.42, 0.66, fbm(g * vec2(0.42, 0.16)));
                        vec2 grit = vec2(vnoise(g * 7.0), vnoise(g * 7.0 + 31.0)) - 0.5;
                        float up = clamp(normalize(cameraPosition - vGround).y, 0.0, 1.0);
                        float fresnel = 0.05 + 0.95 * pow(1.0 - up, 4.0);
                        vec4 proj = uMirrorMatrix * vec4(vGround, 1.0);
                        vec2 uv = proj.xy / proj.w;
                        uv += grit * mix(0.02, 0.003, puddle) / (1.0 + far * 0.03);
                        float smear = mix(0.05, 0.008, puddle);
                        float jitter = hash21(gl_FragCoord.xy) - 0.5;
                        vec3 mirror = vec3(0.0);
                        float total = 0.0;
                        for (int i = -3; i <= 3; i++) {
                            float o = (float(i) + jitter) / 3.0;
                            float w = 1.0 - 0.7 * abs(o);
                            mirror += min(texture2D(uMirror, uv + vec2(0.0, o * smear)).rgb, vec3(6.0)) * w;
                            total += w;
                        }
                        mirror /= total;
                        float k = min(uWet * uAmount * fresnel * mix(0.5, 1.0, puddle), 0.82);
                        outgoingLight = outgoingLight * (1.0 - 0.55 * k - 0.3 * puddle * min(uWet * uAmount, 1.0)) + mirror * k;
                    }
                    #include <opaque_fragment>`);
        };
        material.customProgramCacheKey = () => 'wet';
        return material;
    }

    return { render, wet, uniforms, setSize: (w, h) => target.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))) };
}

// ---------------------------------------------------------------- snow

export function createSnow(count = 1400) {
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const snow = new THREE.Points(geometry, new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uScale: { value: 900 } },
        vertexShader: `
            uniform float uTime, uAmount, uScale;
            varying float vA;
            void main() {
                vec3 box = vec3(46.0, 18.0, 60.0);
                vec3 p = position * box;
                p.y -= uTime * (1.1 + position.x);
                p.x += sin(uTime * 0.7 + position.z * 40.0) * 0.8;
                p = mod(p - cameraPosition, box) - box * vec3(0.5, 0.35, 0.5) + cameraPosition;
                vec4 mv = viewMatrix * vec4(p, 1.0);
                float d = -mv.z;
                vA = uAmount * smoothstep(1.2, 4.0, d) * smoothstep(30.0, 14.0, d) * step(0.02, p.y);
                gl_PointSize = clamp(uScale * (0.02 + 0.03 * position.y) / max(d, 0.5), 1.0, 14.0);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            varying float vA;
            void main() {
                float r = length(gl_PointCoord - 0.5) * 2.0;
                gl_FragColor = vec4(vec3(0.75, 0.85, 1.0), smoothstep(1.0, 0.2, r) * vA * 0.75);
            }`
    }));
    snow.frustumCulled = false;
    return snow;
}

// ---------------------------------------------------------------- final film pass

// One invalid pixel (a division by zero somewhere in the scene) would be smeared over the
// whole screen by the bloom and turn it black, and phones produce them where computers
// don't. The test reads the raw bits because compilers optimize isnan() away.
const CLEAN = `
    bool broken(vec3 c) { return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
    vec3 clean(sampler2D map, vec2 at) {
        vec3 c = texture2D(map, at).rgb;
        if (broken(c)) c = texture2D(map, at + vec2(0.004, 0.002)).rgb; // borrow from next door
        return broken(c) ? vec3(0.0) : clamp(c, 0.0, 1000.0);
    }`;

export function guardBloom(bloom) {
    const material = bloom.materialHighPassFilter;
    const shader = material.fragmentShader
        .replace('void main()', `${CLEAN}\nvoid main()`)
        .replace('texture2D( tDiffuse, vUv )', 'vec4(clean(tDiffuse, vUv), 1.0)');
    if (!shader.includes('vec4(clean(')) throw new Error('The bloom shader changed: guardBloom() needs updating.');
    material.fragmentShader = shader;
    return bloom;
}

export function createFinish() {
    return new ShaderPass(new THREE.ShaderMaterial({
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
        uniforms: {
            tDiffuse: { value: null },
            uRush: { value: 0 },
            uTime: { value: 0 },
            uExposure: { value: 1.25 },
            uDim: { value: 0 },
            uAspect: { value: 1 },
            uFocus: { value: new THREE.Vector4(0.5, 0.5, 0.5, 0.2) },
            uTint: { value: new THREE.Color(0, 0, 0) }
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
            varying vec2 vUv;
            uniform sampler2D tDiffuse;
            uniform float uRush, uTime, uExposure;
            uniform vec3 uTint;
            uniform float uDim, uAspect;
            uniform vec4 uFocus;
            ${CLEAN}
            float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
            vec3 aces(vec3 v) {
                v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
                v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
                return mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * v;
            }
            void main() {
                vec2 c = vUv - vec2(0.5, 0.56);
                float edge = dot(c, c);
                float n = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
                vec3 col;
                if (uRush > 0.01) {
                    // Rush: the edges of the frame smear past while the car stays sharp.
                    float pull = uRush * smoothstep(0.05, 0.42, edge) * 0.14;
                    col = vec3(0.0);
                    for (int i = 0; i < 8; i++) {
                        float k = 1.0 - pull * (float(i) + n) / 8.0;
                        col += clean(tDiffuse, c * k + vec2(0.5, 0.56));
                    }
                    col /= 8.0;
                } else {
                    col = clean(tDiffuse, vUv);
                }
                float fringe = edge * (0.0035 + uRush * 0.008);
                col.r = mix(col.r, clean(tDiffuse, vUv - c * fringe).r, 0.5);
                col.b = mix(col.b, clean(tDiffuse, vUv + c * fringe).b, 0.5);

                col = aces(col * uExposure / 0.6);
                col = clamp(col, 0.0, 1.0);
                // Pulled over: the city dims, except around the sign (xy) and the car (zw).
                vec2 wide = vec2(uAspect, 1.0);
                float lit = max(smoothstep(0.55, 0.12, length((vUv - uFocus.xy) * wide)), smoothstep(0.5, 0.1, length((vUv - uFocus.zw) * wide)));
                col *= 1.0 - uDim * 0.62 * (1.0 - lit);
                float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
                col = mix(vec3(l), col, 1.12);
                col += uTint * (1.0 - l) * (1.0 - l) * 0.05; // the city's color in the shadows
                col *= 1.0 - smoothstep(0.12, 0.62, edge) * 0.5;
                col = mix(col * 12.92, 1.055 * pow(max(col, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
                col += (n - 0.5) * 0.022;
                gl_FragColor = vec4(col, 1.0);
            }`
    }));
}
