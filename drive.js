import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
renderer.toneMappingExposure = 1.12;
renderer.setClearColor(0x07090e);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07090e);
scene.fog = new THREE.FogExp2(0x12100e, 0.0032);

const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1800);

const pmrem = new THREE.PMREMGenerator(renderer);
const carEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 50),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(8, 0, -70),
    new THREE.Vector3(26, 0, -150),
    new THREE.Vector3(12, 0, -260),
    new THREE.Vector3(0, 0, -420),
    new THREE.Vector3(-6, 0, -620),
    new THREE.Vector3(0, 0, -820),
    new THREE.Vector3(0, 0, -980),
    new THREE.Vector3(10, 0, -1120),
    new THREE.Vector3(0, 0, -1260)
], false, 'centripetal', 0.35);

const curveLength = curve.getLength();

function frameAt(t) {
    const u = Math.min(0.999, Math.max(0.001, t));
    const p = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-8) tangent.set(0, 0, -1);
    tangent.normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    return { p, tangent, side };
}

function rand(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
}

function makeWindowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#10141c';
    g.fillRect(0, 0, 128, 256);
    for (let y = 10; y < 250; y += 18) {
        for (let x = 8; x < 120; x += 16) {
            if (rand(x * 13 + y * 7) > 0.42) {
                g.fillStyle = rand(x + y * 3) > 0.75 ? '#ffb15a' : '#d5e4f5';
                g.globalAlpha = 0.4 + rand(x * y) * 0.6;
                g.fillRect(x, y, 8, 11);
                g.globalAlpha = 1;
            }
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

const windows = makeWindowTexture();

function makeRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#101218';
    g.fillRect(0, 0, 128, 512);
    g.fillStyle = '#07080c';
    g.fillRect(0, 0, 18, 512);
    g.fillRect(110, 0, 18, 512);
    g.fillStyle = '#f4efe4';
    g.fillRect(18, 0, 3, 512);
    g.fillRect(107, 0, 3, 512);
    g.fillStyle = '#fff8ea';
    for (let y = 16; y < 512; y += 72) {
        g.fillRect(61, y, 6, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
}

function buildRoad() {
    const segments = 480;
    const width = 10;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const { p, side } = frameAt(t);
        const left = p.clone().addScaledVector(side, width / 2);
        const right = p.clone().addScaledVector(side, -width / 2);
        positions.push(left.x, 0.02, left.z, right.x, 0.02, right.z);
        normals.push(0, 1, 0, 0, 1, 0);
        const v = t * 110;
        uvs.push(0, v, 1, v);
        if (i < segments) {
            const a = i * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const roadTex = makeRoadTexture();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map: roadTex,
        emissiveMap: roadTex,
        emissive: 0xb9b3a6,
        emissiveIntensity: 0.55,
        roughness: 0.72,
        metalness: 0.08,
        side: THREE.DoubleSide
    }));
    scene.add(mesh);
}

function makeSign(text, width, height, accent) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    g.fillStyle = '#080a10';
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = accent;
    g.lineWidth = 12;
    g.strokeRect(16, 16, 992, 224);
    g.fillStyle = accent;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 168;
    g.font = `700 ${size}px Arial Black, Arial, sans-serif`;
    while (g.measureText(text).width > 900 && size > 64) {
        size -= 6;
        g.font = `700 ${size}px Arial Black, Arial, sans-serif`;
    }
    g.fillText(text, 512, 136);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: 2.4,
            roughness: 0.3,
            side: THREE.DoubleSide
        })
    );
    return mesh;
}

function addSign(text, t, sideSign, y, width, accent, offset = 8.6) {
    const { p, tangent, side } = frameAt(t);
    const mesh = makeSign(text, width, width * 0.24, accent);
    const pos = p.clone().addScaledVector(side, sideSign === 0 ? 0 : sideSign * offset);
    pos.y = y;
    mesh.position.copy(pos);
    const face = tangent.clone().negate();
    if (sideSign !== 0) face.addScaledVector(side, -sideSign * 0.45);
    face.normalize();
    mesh.lookAt(pos.clone().add(face));
    scene.add(mesh);
}

function addBuilding(t, sideSign, opts) {
    const { p, tangent, side } = frameAt(t);
    const w = opts.w;
    const h = opts.h;
    const d = opts.d;
    const offset = (opts.offset || 16) * sideSign;
    const tex = windows.clone();
    tex.repeat.set(Math.max(1, w / 10), Math.max(1, h / 14));
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({
        color: opts.color || 0x171b24,
        roughness: 0.82,
        metalness: 0.12,
        map: tex,
        emissive: new THREE.Color(0xfff2e0),
        emissiveMap: tex,
        emissiveIntensity: opts.glow || 0.45
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.copy(p).addScaledVector(side, offset);
    mesh.position.y = h / 2;
    mesh.rotation.y = Math.atan2(tangent.x, tangent.z);
    scene.add(mesh);
    return mesh;
}

function addSteeple(t, sideSign) {
    const { p, side } = frameAt(t);
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0xd9d3c8, roughness: 0.78, emissive: 0x2a241c, emissiveIntensity: 0.18 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), stone);
    tower.position.y = 8;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 4), stone);
    roof.position.y = 19.2;
    roof.rotation.y = Math.PI / 4;
    group.add(tower, roof);
    group.position.copy(p).addScaledVector(side, sideSign * 20);
    scene.add(group);
}

function addCapitol(t, sideSign) {
    const { p, side, tangent } = frameAt(t);
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({
        color: 0xd2c6b4,
        roughness: 0.72,
        emissive: 0x3a2a18,
        emissiveIntensity: 0.22
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 16), stone);
    base.position.y = 3.5;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 4.5, 24), stone);
    drum.position.y = 9.2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), stone);
    dome.position.y = 11.4;
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe2ad, emissive: 0xffc56a, emissiveIntensity: 2.4 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), lampMat);
    lamp.position.y = 15.3;
    group.add(base, drum, dome, lamp);
    group.position.copy(p).addScaledVector(side, sideSign * 24);
    group.rotation.y = Math.atan2(tangent.x, tangent.z);
    scene.add(group);
}

function addStreetlight(t, sideSign) {
    const { p, side } = frameAt(t);
    const mat = new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.7, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 7, 8), mat);
    const pos = p.clone().addScaledVector(side, sideSign * 6.4);
    pole.position.set(pos.x, 3.5, pos.z);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffe6bf, emissive: 0xffc56a, emissiveIntensity: 4 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), headMat);
    head.position.set(pos.x, 7.05, pos.z);
    scene.add(pole, head);
}

function buildCar() {
    const car = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
        color: 0x12141a,
        metalness: 0.86,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMap: carEnv,
        envMapIntensity: 0.45
    });
    const glass = new THREE.MeshPhysicalMaterial({
        color: 0x0c1016,
        metalness: 0,
        roughness: 0.04,
        transmission: 0.55,
        transparent: true,
        opacity: 0.92,
        envMap: carEnv,
        envMapIntensity: 0.6
    });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a00, emissiveIntensity: 4 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xfff1cc, emissiveIntensity: 5 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.45, metalness: 0.7 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.42, 4.35), paint);
    body.position.set(0, 0.5, 0);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 1.15), paint);
    nose.position.set(0, 0.64, -1.55);
    nose.rotation.x = 0.32;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 1.45), glass);
    cabin.position.set(0, 0.84, 0.15);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 1.15), paint);
    deck.position.set(0, 0.74, 1.4);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.05, 0.32), paint);
    wing.position.set(0, 1.08, 2.02);
    const strutGeo = new THREE.BoxGeometry(0.05, 0.28, 0.08);
    const strutL = new THREE.Mesh(strutGeo, paint);
    strutL.position.set(-0.55, 0.92, 1.98);
    const strutR = strutL.clone();
    strutR.position.x = 0.55;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 0.05), tailMat);
    tail.position.set(0, 0.74, 2.18);
    const hlGeo = new THREE.BoxGeometry(0.32, 0.08, 0.05);
    const hlL = new THREE.Mesh(hlGeo, lampMat);
    hlL.position.set(-0.62, 0.52, -2.18);
    const hlR = hlL.clone();
    hlR.position.x = 0.62;
    car.add(body, nose, cabin, deck, wing, strutL, strutR, tail, hlL, hlR);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.72, metalness: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.22 });
    const wheels = [];
    for (const [x, y, z] of [[-0.98, 0.34, -1.35], [0.98, 0.34, -1.35], [-1.0, 0.34, 1.35], [1.0, 0.34, 1.35]]) {
        const wheel = new THREE.Group();
        wheel.add(new THREE.Mesh(wheelGeo, wheelMat));
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 10), rimMat);
        rim.rotation.z = Math.PI / 2;
        wheel.add(rim);
        wheel.position.set(x, y, z);
        car.add(wheel);
        wheels.push(wheel);
    }

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.28), trim);
    diffuser.position.set(0, 0.28, 2.1);
    car.add(diffuser);

    const spotMatTargetOffset = -28;
    const spotL = new THREE.SpotLight(0xfff2d4, 80, 55, 0.48, 0.65, 1.2);
    spotL.position.set(-0.35, 0.58, -2.1);
    const targetL = new THREE.Object3D();
    targetL.position.set(-0.35, 0.15, spotMatTargetOffset);
    const spotR = spotL.clone();
    spotR.position.x = 0.35;
    const targetR = new THREE.Object3D();
    targetR.position.set(0.35, 0.15, spotMatTargetOffset);
    car.add(spotL, targetL, spotR, targetR);
    spotL.target = targetL;
    spotR.target = targetR;

    const tailGlow = new THREE.PointLight(0xff2208, 6, 8, 2);
    tailGlow.position.set(0, 0.74, 2.4);
    car.add(tailGlow);

    car.userData.wheels = wheels;
    scene.add(car);
    return car;
}

function buildWorld() {
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(4000, 4000),
        new THREE.MeshStandardMaterial({ color: 0x080a0e, roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    scene.add(ground);

    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(1400, 32, 16),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                top: { value: new THREE.Color(0x02040a) },
                horizon: { value: new THREE.Color(0x2a1c12) }
            },
            vertexShader: `
                varying vec3 vWorld;
                void main() {
                    vec4 world = modelMatrix * vec4(position, 1.0);
                    vWorld = world.xyz;
                    gl_Position = projectionMatrix * viewMatrix * world;
                }
            `,
            fragmentShader: `
                varying vec3 vWorld;
                uniform vec3 top;
                uniform vec3 horizon;
                void main() {
                    float h = normalize(vWorld).y;
                    float f = smoothstep(-0.02, 0.45, h);
                    gl_FragColor = vec4(mix(horizon, top, f), 1.0);
                }
            `
        })
    );
    scene.add(sky);

    buildRoad();

    const water = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 220),
        new THREE.MeshPhysicalMaterial({ color: 0x07131a, roughness: 0.18, metalness: 0.85 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(48, -0.08, -10);
    scene.add(water);

    addSteeple(0.07, 1);
    addBuilding(0.045, 1, { w: 14, h: 8, d: 10, offset: 15, color: 0x2a2422, glow: 0.28 });
    addBuilding(0.09, -1, { w: 16, h: 11, d: 12, offset: 16, color: 0x241c1c, glow: 0.32 });
    addBuilding(0.13, 1, { w: 11, h: 7, d: 9, offset: 15, color: 0x322824, glow: 0.25 });
    addBuilding(0.155, -1, { w: 12, h: 9, d: 10, offset: 17, color: 0x2c241f, glow: 0.3 });
    addSign('CHARLESTON', 0.1, 1, 6.2, 10, '#f3efe4', 6);
    addSign('GHX', 0.155, -1, 6.2, 8, '#c8f5d4');

    for (let i = 0; i < 18; i++) {
        const t = 0.24 + i * 0.02;
        addStreetlight(t, i % 2 === 0 ? 1 : -1);
    }

    addCapitol(0.7, 1);
    const towerSpots = [
        [0.66, -1, 18, 42],
        [0.7, -1, 22, 68],
        [0.74, 1, 28, 36],
        [0.78, -1, 18, 54],
        [0.82, 1, 20, 48],
        [0.86, -1, 17, 32],
        [0.9, 1, 19, 60],
        [0.94, -1, 18, 40]
    ];
    for (const [t, side, offset, h] of towerSpots) {
        addBuilding(t, side, {
            w: 12 + rand(t * 10) * 6,
            h,
            d: 12 + rand(t * 20) * 4,
            offset,
            color: 0x141820,
            glow: 0.62
        });
    }
    addSign('AUSTIN', 0.6, 0, 16, 22, '#ffe7c2');
    addSign('CAKE', 0.76, 1, 9, 11, '#fff7ef', 10);
    addSign('IMO HEALTH', 0.84, -1, 10, 16, '#d9f6ff', 11);
}

buildWorld();
const car = buildCar();

scene.add(new THREE.AmbientLight(0x8ea0c0, 0.45));
const moon = new THREE.DirectionalLight(0xc5d4ee, 1.35);
moon.position.set(-120, 160, 80);
scene.add(moon);
const cityGlow = new THREE.DirectionalLight(0xffb07a, 0.55);
cityGlow.position.set(0, 40, -900);
scene.add(cityGlow);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.4, 0.86);
composer.addPass(bloom);

const mobileQuery = window.matchMedia('(max-width: 800px)');

function resize() {
    const pr = Math.min(window.devicePixelRatio || 1, mobileQuery.matches ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

function scrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return 0;
    return Math.min(1, Math.max(0, window.scrollY / max));
}

let wheelSpin = 0;
let smoothedSpeed = 0;
let lastT = 0.02;
let lastNow = performance.now();

const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function updateCar(t, speed) {
    const { p, tangent } = frameAt(t);
    car.position.copy(p);
    car.lookAt(p.clone().add(tangent));
    car.rotateY(Math.PI);
    wheelSpin += (t - lastT) * curveLength / 0.34;
    for (const wheel of car.userData.wheels) {
        wheel.rotation.x = wheelSpin;
    }
    const back = mobileQuery.matches ? 7.6 : 5.8;
    const up = mobileQuery.matches ? 2.55 : 2.15;
    camTarget.copy(p).addScaledVector(tangent, -back);
    camTarget.y += up;
    camera.position.copy(camTarget);
    lookTarget.copy(p).addScaledVector(tangent, mobileQuery.matches ? 14 : 16);
    lookTarget.y += 1.35;
    camera.lookAt(lookTarget);
    const baseFov = mobileQuery.matches ? 60 : 52;
    const nextFov = baseFov + speed * 5;
    if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
    }
}

let audio = null;

function smoothstep(edge0, edge1, x) {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

function createAudio() {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 240;
    engineFilter.Q.value = 0.7;

    const engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 48;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.12;
    engine.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.value = 24;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.08;
    body.connect(bodyGain);
    bodyGain.connect(master);

    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const roadFilter = ctx.createBiquadFilter();
    roadFilter.type = 'bandpass';
    roadFilter.frequency.value = 420;
    roadFilter.Q.value = 0.45;
    const road = ctx.createBufferSource();
    road.buffer = buffer;
    road.loop = true;
    const roadGain = ctx.createGain();
    roadGain.gain.value = 0.06;
    road.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(master);

    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'highpass';
    airFilter.frequency.value = 700;
    const air = ctx.createBufferSource();
    air.buffer = buffer;
    air.loop = true;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.03;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(master);

    engine.start();
    body.start();
    road.start();
    air.start();

    return { ctx, master, engine, body, engineFilter, roadFilter, roadGain, airFilter, airGain };
}

function updateAudio(progress, speed) {
    if (!audio) return;
    const highway = smoothstep(0.16, 0.32, progress) * (1 - smoothstep(0.58, 0.74, progress));
    const downtown = smoothstep(0.6, 0.78, progress);
    const now = audio.ctx.currentTime;
    audio.engine.frequency.setTargetAtTime(46 + speed * 82 + highway * 10, now, 0.06);
    audio.body.frequency.setTargetAtTime(23 + speed * 28 - downtown * 4, now, 0.08);
    audio.engineFilter.frequency.setTargetAtTime(180 + speed * 220 + highway * 180 - downtown * 40, now, 0.1);
    audio.roadGain.gain.setTargetAtTime(0.035 + speed * 0.14 + highway * 0.05, now, 0.08);
    audio.roadFilter.frequency.setTargetAtTime(380 + highway * 420 - downtown * 140, now, 0.15);
    audio.airFilter.frequency.setTargetAtTime(520 + highway * 1600 - downtown * 250, now, 0.2);
    audio.airGain.gain.setTargetAtTime(0.015 + highway * 0.07 + downtown * 0.035 + speed * 0.02, now, 0.15);
}

soundBtn.addEventListener('click', async () => {
    if (!audio) audio = createAudio();
    const turningOn = soundBtn.getAttribute('aria-pressed') !== 'true';
    if (audio.ctx.state === 'suspended') await audio.ctx.resume();
    const now = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setTargetAtTime(turningOn ? 0.85 : 0, now, 0.05);
    soundBtn.setAttribute('aria-pressed', turningOn ? 'true' : 'false');
    soundBtn.textContent = turningOn ? 'Sound on' : 'Sound';
});

function tick(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const progress = scrollProgress();
    const t = 0.02 + progress * 0.9;
    const rawSpeed = dt > 0 ? Math.min(1, Math.abs(t - lastT) / dt / 0.12) : 0;
    smoothedSpeed += (rawSpeed - smoothedSpeed) * 0.12;
    updateCar(t, smoothedSpeed);
    updateAudio(progress, smoothedSpeed);
    lastT = t;
    try {
        composer.render();
    } catch (err) {
        errorEl.hidden = false;
        errorEl.textContent = err.message || String(err);
        return;
    }
    requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
