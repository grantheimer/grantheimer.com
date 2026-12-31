// Two neighborhood bars: the Katy Trail Ice House in Dallas and the Commodore in
// Charleston. Fronts face +z, meters.
import * as THREE from 'three';
import { Kit, guests, picture, rand } from './drive-landmarks.js?v=3';
import { brickBox, palmetto, plate, redBrick, tanBrick } from './drive-stops.js?v=4';
import { shadeTree } from './drive-hudson.js?v=1';

const PI = Math.PI;
const lerp = THREE.MathUtils.lerp;

function surface(draw, power) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    draw(c.getContext('2d'));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: 0xffd0a0, emissiveMap: map, emissiveIntensity: power, side: THREE.DoubleSide });
}

const corrugated = () => surface((g) => {
    for (let x = 0; x < 512; x += 16) {
        const roll = g.createLinearGradient(x, 0, x + 16, 0);
        roll.addColorStop(0, '#5c5a58');
        roll.addColorStop(0.5, '#a8a49e');
        roll.addColorStop(1, '#5c5a58');
        g.fillStyle = roll;
        g.fillRect(x, 0, 16, 512);
    }
    for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(120,62,30,${rand(i) * 0.3})`;
        g.fillRect(rand(i * 3) * 512, rand(i * 5) * 512, 6 + rand(i * 7) * 14, 20 + rand(i * 9) * 90);
    }
}, 0.14);

const words = (text, w, h, { paper, ink, font, edge }) => picture(w, h, (g) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = h * 0.05;
        g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
    }
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = font;
    const lines = text.split('\n');
    lines.forEach((line, i) => g.fillText(line, w / 2, h * ((i + 0.54) / lines.length), w * 0.9));
}, 0.75);

const beer = (k) => (x, y, z) => {
    k.cyl('glow', 0xe08a18, 0.04, 0.045, 0.12, x, y, z, 6, 0.9);
    k.cyl('patio', 0xfffaf0, 0.047, 0.045, 0.035, x, y + 0.12, z, 6);
};

// A crowd this size is only seen from the road, so these people are built from far fewer
// triangles than the guests at Bar Pisellino. Both face +z.
function crowd(k) {
    const SKIN = [0xf0c4a0, 0xc88a60, 0x8a5434, 0xe0a880, 0x5e3a26];
    const HAIR = [0x1c1410, 0x4a2c18, 0xc89850, 0x8a3c1c, 0x9a948c];
    const TOPS = [0xf2ece0, 0x3a6a98, 0xb03428, 0x4a6a50, 0x1c1c22, 0xd8a03a, 0x7a4a68, 0xc8b8a0];
    const LEGS = [0x22304a, 0x34486a, 0x6a5a48, 0xd8ceb8];
    const pick = (list, n) => list[Math.floor(rand(n) * list.length)];
    const person = (n, seated, holding) => {
        const [skin, hair, top, legs] = [pick(SKIN, n + 1), pick(HAIR, n * 3 + 2), pick(TOPS, n), pick(LEGS, n * 5)];
        const hip = seated ? 0.52 : 0.92;
        const lean = seated ? 0.1 : 0;
        const limb = (color, a, b, r) => k.rod('patio', color, a, b, r, 1, 5);
        k.add('patio', top, new THREE.CapsuleGeometry(0.14, 0.34, 2, 7).scale(1.2, 1, 0.8).rotateX(lean * 1.6).translate(0, hip + 0.25, lean * 0.5));
        const chest = hip + 0.46;
        limb(skin, [0, chest, lean], [0, chest + 0.14, lean], 0.045);
        k.add('patio', skin, new THREE.SphereGeometry(0.1, 8, 6).scale(0.88, 1.18, 0.98).translate(0, chest + 0.24, lean + 0.03));
        k.add('patio', hair, new THREE.SphereGeometry(0.114, 8, 4, 0, PI * 2, 0, PI * 0.55).scale(0.92, 1.15, 1.02).rotateX(-0.42).translate(0, chest + 0.255, lean + 0.015));
        if (rand(n * 7) > 0.5) k.add('patio', hair, new THREE.SphereGeometry(0.11, 7, 5).scale(0.92, 1.5, 0.6).translate(0, chest + 0.16, lean - 0.05));
        for (const s of [-1, 1]) {
            if (seated) {
                limb(legs, [s * 0.09, hip, 0.02], [s * 0.1, 0.5, 0.42], 0.075);
                limb(legs, [s * 0.1, 0.5, 0.42], [s * 0.1, 0.05, 0.36], 0.055);
            } else limb(legs, [s * 0.09, hip, 0], [s * 0.11, 0.03, s * 0.05], 0.07);
            const up = holding && s > 0;
            const elbow = [s * 0.25, chest - (up ? 0.2 : 0.24), lean + (seated || up ? 0.14 : 0)];
            const hand = up ? [0.12, chest + 0.02, lean + 0.28] : seated ? [s * 0.08, 0.8, 0.46] : [s * 0.2, 0.86, 0.08];
            limb(top, [s * 0.17, chest - 0.05, lean], elbow, 0.052);
            limb(skin, elbow, hand, 0.038);
            if (up) beer(k)(hand[0], hand[1], hand[2] + 0.03);
        }
    };
    return {
        sitter: (n, _, pose) => person(n, true, (pose ?? Math.floor(rand(n * 13) * 3)) === 0),
        stander: (n, holding) => person(n, false, holding)
    };
}

// A shaded beer garden off the Katy Trail. Oncoming drivers see it from -x.
export function iceHouse(logo) {
    const k = new Kit(520);
    const { sitter, stander } = crowd(k);
    const pour = beer(k);
    k.box('leaf', 0x8a5c3c, 34, 0.05, 25, 0, -0.02, -11);

    // Fence around the back, tin and cedar.
    const tin = corrugated();
    brickBox(k, tin, 34, 2.7, 0.15, 0, 0, -23.4);
    for (let i = 0; i < 74; i++) k.box('leaf', [0x6a4428, 0x5a3820, 0x7a5030][i % 3], 0.29, 2.2 + rand(i) * 0.08, 0.06, 17, 0, -23 + i * 0.3, [0, PI / 2, 0]);

    // The bar: limestone below, open sides, a standing-seam roof.
    k.at(7.6, 0, -15.6, 0, () => {
        brickBox(k, tanBrick(), 11.6, 1.15, 0.5, 0, 0, 4);
        brickBox(k, tanBrick(), 0.5, 1.15, 8, -5.6, 0, 0);
        brickBox(k, tanBrick(), 0.5, 1.15, 8, 5.6, 0, 0);
        k.box('leaf', 0x4a2e1c, 12, 0.1, 0.85, 0, 1.15, 4);
        for (const x of [-5.5, -1.9, 1.9, 5.5]) for (const z of [-3.8, 3.9]) k.box('leaf', 0x4a2e1c, 0.22, 3.3, 0.22, x, 0, z);
        plate(k, 10.8, 2, 0, 2.2, -1.2, picture(1536, 300, (g) => { // taps, bottles, chalkboards
            const wall = g.createLinearGradient(0, 0, 0, 300);
            wall.addColorStop(0, '#ffcf80');
            wall.addColorStop(1, '#5a2a10');
            g.fillStyle = wall;
            g.fillRect(0, 0, 1536, 300);
            for (let i = 0; i < 6; i++) {
                g.fillStyle = i % 2 ? '#a01418' : '#181410';
                g.fillRect(30 + i * 252, 14, 210, 74);
                g.fillStyle = '#fff0c8';
                for (let j = 0; j < 4; j++) g.fillRect(48 + i * 252, 28 + j * 14, 80 + rand(i * 5 + j) * 90, 5);
            }
            for (const y of [150, 206]) {
                g.fillStyle = '#2a1408';
                g.fillRect(0, y, 1536, 7);
                for (let x = 6; x < 1530; x += 17) {
                    g.fillStyle = ['#d87818', '#3a5a28', '#7a3010', '#f0d890', '#20303a'][Math.floor(rand(x + y) * 5)];
                    g.fillRect(x, y - 36, 10, 36);
                    g.fillRect(x + 3, y - 46, 4, 10);
                }
            }
        }, 1.05));
        const roof = new THREE.CylinderGeometry(3.2, 9.6, 1.9, 4, 1).rotateY(PI / 4).scale(1, 1, 0.72).translate(0, 4.2, 0);
        k.add('leaf', 0x8a9298, roof);
        k.box('leaf', 0x5a2018, 13.2, 0.5, 0.12, 0, 2.95, 4.75);
        plate(k, 5.4, 0.62, 0, 3.22, 4.84, words('Ice Cold Beer', 1024, 118, { paper: '#a81418', ink: '#fff4dc', font: 'italic 900 86px Georgia, serif', edge: '#fff4dc' }));
        plate(k, 3.2, 0.95, -3.2, 0.62, 4.28, words('ICE COLD\nBEER', 640, 190, { paper: '#a81a18', ink: '#fff4dc', font: '900 84px "Rockwell Extra Bold", Rockwell, Georgia, serif', edge: '#e8d8b0' }));
        for (let i = 0; i < 7; i++) {
            const x = -4.8 + i * 1.6;
            k.cyl('metal', 0x2a2624, 0.03, 0.03, 0.72, x, 0, 5.1, 6);
            k.cyl('leaf', 0x6a4026, 0.2, 0.2, 0.06, x, 0.72, 5.1, 12);
            if (i % 3 !== 1) k.at(x, 0.26, 5.1, PI, () => sitter(210 + i, pour, i % 2 ? 1 : 0));
            pour(x + 0.2, 1.25, 4.2);
        }
        k.at(0.8, 0, 2, 0, () => stander(231, false));
        k.at(-2.6, 0, 2.2, 0.4, () => stander(236, false));
    });

    // Tin kitchen at the other side, with the filling-station sign.
    k.at(-10, 0, -20, 0, () => {
        brickBox(k, tin, 9, 3.6, 4.6, 0, 0, 0);
        k.box('leaf', 0x6a6e72, 9.8, 0.14, 6.6, 0, 3.6, 0.7, [0.06, 0, 0]);
        k.box('glow', 0xffb868, 3.6, 1.1, 0.06, -2, 1.1, 2.33, null, 0.95);
        k.box('leaf', 0x4a2e1c, 4, 0.1, 0.5, -2, 1, 2.5);
        k.at(-2.4, 0, 1.75, 0, () => k.box('matte', 0x140c08, 0.5, 0.75, 0.08, 0, 1.12, 0.63));
        plate(k, 2.3, 2.3, 2.5, 2.1, 2.36, picture(512, 512, (g) => {
            g.clearRect(0, 0, 512, 512);
            const ring = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(256, 256, r, 0, PI * 2); g.fill(); };
            ring(252, '#fff8ec');
            ring(236, '#f26a1c');
            g.fillStyle = '#fff8ec';
            g.fillRect(24, 178, 464, 156);
            g.fillStyle = '#16306a';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = '900 178px "Arial Rounded MT Bold", Arial, sans-serif';
            g.fillText('Gulf', 256, 264);
        }, 0.8, true));
    });

    // The green tent.
    k.at(10.6, 0, -4.8, 0, () => {
        for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) k.cyl('metal', 0xb8bcc0, 0.04, 0.04, 2.5, x, 0, z, 6);
        k.add('leaf', 0x1c5a34, new THREE.ConeGeometry(2.95, 1.2, 4, 1, true).rotateY(PI / 4).translate(0, 3.45, 0));
        for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * PI / 2, () => plate(k, 4.16, 0.5, 0, 2.62, 2.08,
            words('Ice Cold Beer\nKATY TRAIL ICE HOUSE', 1024, 124, { paper: '#1c5a34', ink: '#fff8ea', font: '900 50px Georgia, serif' })));
        for (const x of [-0.8, 0.2, 1.1]) k.box('leaf', 0xb82018, 0.8, 0.55, 0.55, x, 0, 0.4);
        k.at(-0.4, 0, -0.5, 0.2, () => stander(244, false));
    });

    // Picnic tables, full.
    const wood = 0xa87a48;
    const tables = [[-11.4, -3.4, 0.12], [-6, -4.6, -0.1], [-0.6, -3, 0.08], [4.8, -4.4, -0.14], [-10, -10.6, 0.1], [-4, -10.2, 0], [-13.4, -15, 0.3], [-3.2, -16.4, -0.1]];
    tables.forEach(([x, z, turn], n) => k.at(x, 0, z, turn, () => {
        for (let i = 0; i < 5; i++) k.box('leaf', wood, 2.7, 0.05, 0.16, 0, 0.72, -0.36 + i * 0.18);
        for (const s of [-1, 1]) {
            for (const d of [-0.1, 0.1]) k.box('leaf', wood, 2.7, 0.05, 0.17, 0, 0.42, s * 0.82 + d);
            for (const e of [-1, 1]) k.rod('leaf', 0x7a5430, [e, 0.72, s * 0.1], [e, 0, s * 0.78], 0.05, 1, 4);
            k.box('leaf', 0x7a5430, 0.08, 0.1, 0.9, s, 0.34, s * 0.4);
            for (let i = 0; i < 3; i++) {
                if (rand(n * 7 + i + s) < 0.2) continue;
                k.at((i - 1) * 0.82, -0.04, s * 0.84, s > 0 ? PI : 0, () => sitter(260 + n * 11 + i * 3 + s, pour));
                pour((i - 1) * 0.8 + 0.18, 0.77, s * 0.22);
            }
        }
        k.cyl('glow', 0xd07c14, 0.08, 0.1, 0.22, 0.1, 0.77, 0, 12, 0.8);
        k.cyl('patio', 0xfffaf0, 0.1, 0.1, 0.04, 0.1, 0.99, 0, 12);
    }));
    [[-8.8, -1.8, 1.2], [-8.1, -1.4, -1.6], [1.9, -7.4, 0.6], [2.6, -6.9, -2], [-7, -7.6, 0.4], [7.6, -1.9, -0.8], [8.3, -2.4, 1]]
        .forEach(([x, z, turn], i) => k.at(x, 0.03, z, turn, () => stander(301 + i * 3, i % 3 === 0)));

    // Live oaks over everything, trunks wrapped in warm lights.
    const oaks = [[-14.2, -7, 1], [-8.4, -7.4, 2], [-2.4, -6.4, 3], [2.2, -9.6, 4], [8, -7.8, 1], [14, -8, 2], [-7, -13.6, 3], [-15, -19, 4], [0.4, -20.4, 1], [14.6, -20, 3], [14.4, -1.8, 4], [-3.6, -0.9, 2]];
    oaks.forEach(([x, z, seed], n) => k.at(x, 0, z, n * 1.3, () => {
        shadeTree(k, seed + 20, [0x4c7030, 0x5a7c34, 0x426428][n % 3], { clear: 3.3, reach: 4.3, leaves: 130, bark: 0x3e3026 });
        for (let i = 0; i < 74; i++) {
            const y = 0.25 + (i / 74) * 3.1;
            const r = 0.3 - y * 0.022;
            k.add('glow', 0xffb850, new THREE.OctahedronGeometry(0.026).translate(Math.cos(i * 0.72) * r + y * 0.036, y, Math.sin(i * 0.72) * r), 3.4);
        }
        k.cyl('leaf', 0x5a3c28, 1, 1, 0.03, 0, 0.03, 0, 18);
    }));
    // Colored bulbs from tree to tree.
    const BULBS = [0xff3420, 0x20d868, 0x3080ff, 0xffa81c, 0xa040ff];
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [6, 3], [0, 7], [6, 8], [11, 2], [11, 0], [11, 4], [10, 4]]) {
        const [p, q] = [oaks[a], oaks[b]];
        const count = Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.75);
        let last = null;
        for (let i = 0; i <= count; i++) {
            const t = i / count;
            const at = [lerp(p[0], q[0], t), 3.55 - Math.sin(t * PI) * 0.5, lerp(p[1], q[1], t)];
            if (last) k.rod('matte', 0x14181a, last, at, 0.01, 1, 3);
            k.ball('glow', BULBS[(i + a) % 5], 0.075, at[0], at[1] - 0.07, at[2], 2.6, 7);
            last = at;
        }
    }

    // Pipe rail along the sidewalk, then the timber arm with the shield and the big fan.
    for (const y of [0.55, 1.05]) k.rod('metal', 0x6a5a50, [-11.8, y, 0.7], [16.8, y, 0.7], 0.045);
    for (let x = -11.8; x < 17; x += 2.6) k.rod('metal', 0x6a5a50, [x, 0, 0.7], [x, 1.05, 0.7], 0.045);
    k.at(-14.4, 0, 0.6, -0.72, () => {
        const beam = 0x6a3a26;
        k.box('leaf', beam, 0.3, 5.6, 0.3, -1.7, 0, 0);
        k.box('leaf', beam, 4.4, 0.3, 0.3, 0.3, 5.3, 0);
        k.rod('leaf', beam, [-1.7, 4.1, 0], [-0.5, 5.3, 0], 0.11, 1, 4);
        for (const x of [-0.2, 1.7]) k.rod('metal', 0x1a1a1c, [x, 5.3, 0], [x, 4.8, 0], 0.025);
        const face = picture(1024, 935, (g) => {
            g.clearRect(0, 0, 1024, 935);
            if (logo) g.drawImage(logo.image, 0, 0, 1024, 935);
            else {
                g.fillStyle = '#a81418';
                g.beginPath();
                g.roundRect(20, 20, 984, 895, 180);
                g.fill();
                g.fillStyle = '#fff';
                g.textAlign = 'center';
                g.font = '900 210px Georgia, serif';
                ['KATY', 'TRAIL', 'Ice House'].forEach((t, i) => g.fillText(t, 512, 320 + i * 220, 860));
            }
        }, 0.95, true);
        for (const s of [0, PI]) k.at(0.75, 0, 0, s, () => plate(k, 3.3, 3, 0, 3.4, 0.05, face));
        for (const s of [-1, 1]) k.box('glow', 0xffe0b0, 0.4, 0.08, 0.16, 0.75, 5.12, s * 0.5, null, 3);
        k.at(-1.7, 4.3, 0.35, 0.5, () => {
            for (const r of [0.75, 0.55, 0.35]) k.add('metal', 0x9aa0a6, new THREE.TorusGeometry(r, 0.018, 5, 28));
            for (let i = 0; i < 12; i++) k.rod('metal', 0x9aa0a6, [0, 0, 0.1], [Math.cos(i * PI / 6) * 0.75, Math.sin(i * PI / 6) * 0.75, 0], 0.008, 1, 3);
            for (let i = 0; i < 4; i++) k.box('metal', 0x5a6066, 0.6, 0.2, 0.02, Math.cos(i * PI / 2) * 0.34, Math.sin(i * PI / 2) * 0.34 - 0.1, -0.05, [0.4, 0, i * PI / 2]);
        });
    });
    return k.build();
}

// ---------------------------------------------------------------- the Commodore

export const discoTime = { value: 0 };

const TURN = /* glsl */`
    uniform float uTime;
    varying vec3 vSpot;
    varying vec3 vNormalW;
    varying vec3 vEye;
    varying vec2 vUv;`;

// The mirror ball: each tile flashes as it swings past a colored lamp.
function mirrorBall(radius) {
    return new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), new THREE.ShaderMaterial({
        uniforms: { uTime: discoTime },
        vertexShader: `${TURN}
            void main() {
                vUv = uv;
                vec4 world = modelMatrix * vec4(position, 1.0);
                vEye = normalize(world.xyz - cameraPosition);
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: `${TURN}
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            void main() {
                vec2 grid = vec2(30.0, 16.0);
                vec2 at = vec2(vUv.x + uTime * 0.07, vUv.y) * grid;
                vec2 tile = floor(at);
                vec2 edge = abs(fract(at) - 0.5);
                float grout = step(max(edge.x, edge.y), 0.44);
                float lon = ((tile.x + 0.5) / grid.x - uTime * 0.07) * 6.28318;
                float lat = (tile.y + 0.5) / grid.y * 3.14159;
                vec3 n = vec3(-cos(lon) * sin(lat), -cos(lat), sin(lon) * sin(lat));
                n = normalize(n + (vec3(hash(tile), hash(tile + 7.0), hash(tile + 13.0)) - 0.5) * 0.22);
                float gleam = 0.5 + 0.5 * sin(hash(tile + 3.0) * 40.0 + uTime * 1.7 + dot(n, vEye) * 9.0);
                vec3 color = mix(vec3(0.10, 0.09, 0.16), vec3(0.5, 0.48, 0.62), gleam * gleam);
                float flash = pow(gleam, 14.0);
                float pick = hash(tile + 21.0);
                vec3 lamp = pick < 0.35 ? vec3(1.0, 0.35, 0.75) : pick < 0.6 ? vec3(0.35, 0.7, 1.0) : pick < 0.8 ? vec3(1.0, 0.75, 0.3) : vec3(1.0);
                gl_FragColor = vec4((color + lamp * flash * 5.0) * mix(0.15, 1.0, grout), 1.0);
            }`
    }));
}

// Specks of light sweeping over a flat surface. With a room, they cross the back wall.
function specks(w, h, room) {
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
        uniforms: { uTime: discoTime, uSize: { value: new THREE.Vector2(w, h) } },
        transparent: !room,
        depthWrite: room,
        blending: room ? THREE.NormalBlending : THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */`
            uniform float uTime;
            uniform vec2 uSize;
            varying vec2 vUv;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            void main() {
                vec2 p = (vUv - 0.5) * uSize;
                vec3 color = ${room ? 'mix(vec3(0.42, 0.05, 0.20), vec3(0.10, 0.02, 0.16), vUv.y)' : 'vec3(0.0)'};
                float fade = ${room ? '1.0' : '1.0 - smoothstep(0.35, 1.0, length((vUv - 0.5) * 2.0))'};
                vec2 q = p * ${room ? '3.6' : '1.5'} + vec2(uTime * 0.55, 0.0);
                q.y += sin(q.x * 0.4) * 0.3;
                vec2 cell = floor(q);
                vec2 off = fract(q) - 0.5 - (vec2(hash(cell), hash(cell + 5.0)) - 0.5) * 0.5;
                float dot1 = smoothstep(0.17, 0.06, length(off * vec2(1.0, 1.5)));
                float twinkle = 0.5 + 0.5 * sin(uTime * 2.2 + hash(cell + 9.0) * 6.28);
                float k = hash(cell + 2.0);
                vec3 lamp = k < 0.4 ? vec3(1.0, 0.45, 0.8) : k < 0.7 ? vec3(0.45, 0.75, 1.0) : vec3(1.0, 0.85, 0.5);
                color += lamp * dot1 * twinkle * fade * ${room ? '1.5' : '0.4'};
                gl_FragColor = vec4(color, 1.0);
            }`
    }));
}

const saxophone = () => picture(320, 512, (g) => {
    g.clearRect(0, 0, 320, 512);
    g.lineCap = 'round';
    const at = (p, t) => { // cubic
        const u = 1 - t;
        return [0, 1].map((i) => u ** 3 * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t ** 3 * p[3][i]);
    };
    const taper = (p, r0, r1) => {
        for (let i = 0; i <= 70; i++) {
            g.beginPath();
            g.arc(...at(p, i / 70), r0 + (r1 - r0) * (i / 70), 0, PI * 2);
            g.fill();
        }
    };
    g.fillStyle = '#ffc040';
    taper([[52, 96], [66, 40], [128, 30], [134, 92]], 9, 12); // neck
    taper([[134, 92], [138, 190], [120, 290], [118, 372]], 13, 27); // body
    taper([[118, 372], [116, 474], [226, 476], [232, 372]], 27, 38); // bow
    taper([[232, 372], [236, 320], [244, 290], [262, 252]], 38, 52); // bell
    g.fillStyle = '#7a3c08';
    g.beginPath();
    g.ellipse(270, 226, 50, 17, 0.42, 0, PI * 2);
    g.fill();
    g.fillStyle = '#fff2c8';
    for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(133 - i * 2.6, 142 + i * 36, 9, 0, PI * 2);
        g.fill();
    }
    g.fillStyle = '#fff8e8';
    g.fillRect(34, 88, 34, 20);
}, 1.3, true);

// A leaning old corner house with a jazz bar on the ground floor.
export function commodore() {
    const k = new Kit(540);
    const siding = surface((g) => {
        for (let y = 0; y < 16; y++) {
            const v = 176 + rand(y * 7) * 34;
            g.fillStyle = `rgb(${v},${v * 0.96},${v * 0.86})`;
            g.fillRect(0, y * 32, 512, 32);
            g.fillStyle = 'rgba(30,22,16,0.55)';
            g.fillRect(0, y * 32 + 28, 512, 4);
        }
        for (let i = 0; i < 260; i++) { // peeling paint, water stains
            g.fillStyle = rand(i) > 0.5 ? `rgba(96,78,60,${0.15 + rand(i * 9) * 0.4})` : 'rgba(60,50,40,0.13)';
            g.fillRect(rand(i * 3) * 512, Math.floor(rand(i * 5) * 16) * 32 + rand(i * 7) * 16, 8 + rand(i * 11) * 60, 3 + rand(i * 13) * 10);
        }
    }, 0.13);
    const face = (points, z) => {
        const geo = new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))));
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4);
        k.mesh(geo.translate(0, 0, z), siding);
    };
    const trim = 0x7a2c22;
    const plum = 0x54243c;
    const [W, EAVE, PEAK, DEEP] = [3.8, 6.3, 9.1, 13];

    // Upper floor and gable over a cut-away corner entrance.
    brickBox(k, siding, W * 2, EAVE - 3.2, DEEP, 0, 3.2, -DEEP / 2);
    brickBox(k, siding, W * 2, 3.2, DEEP - 2.6, 0, 0, -DEEP / 2 - 1.3);
    face([[-W, EAVE], [W, EAVE], [0, PEAK]], 0.01);
    face([[-W, EAVE], [W, EAVE], [0, PEAK]], -DEEP);
    const run = Math.hypot(W + 0.5, PEAK - EAVE + 0.34);
    const pitch = Math.atan2(PEAK - EAVE + 0.34, W + 0.5);
    for (const s of [-1, 1]) {
        const at = [s * (W + 0.5) / 2, (EAVE + PEAK) / 2 - 0.1];
        k.box('matte', 0x4a3a34, run, 0.12, DEEP + 0.9, ...at, -DEEP / 2, [0, 0, -s * pitch]);
        k.box('leaf', trim, run, 0.34, 0.12, at[0], at[1] - 0.2, 0.45, [0, 0, -s * pitch]);
    }
    k.box('leaf', trim, W * 2 + 0.7, 0.26, 0.5, 0, EAVE - 0.16, 0.2);
    k.box('leaf', 0xcfc6b4, W * 2 + 0.6, 0.34, 0.6, 0, 3.12, 0.25);
    k.box('leaf', trim, W * 2 + 0.8, 0.1, 0.75, 0, 3.46, 0.3, [0.12, 0, 0]);
    const sash = (x, y, w, h, lit, slump = 0) => {
        k.box('leaf', trim, w + 0.28, h + 0.28, 0.08, x, y - 0.14, 0.03);
        k.box(lit ? 'glow' : 'pane', lit ? 0xffb860 : 0x1a2028, w, h, 0.06, x, y, 0.07, null, lit || 1);
        k.box('leaf', 0xd8d0c0, w, 0.06, 0.05, x, y + h / 2, 0.11);
        k.box('leaf', 0xd8d0c0, 0.05, h, 0.05, x, y, 0.11);
        if (h > 1.2) for (const s of [-1, 1]) k.box('leaf', trim, 0.4, h + 0.1, 0.06, x + s * (w / 2 + 0.36), y - 0.05, 0.08, [0, 0, s > 0 ? slump : 0]);
    };
    sash(-2.35, 4.05, 0.85, 1.6, 0.7);
    sash(0, 4.05, 0.85, 1.6, 0, 0.09); // one shutter has given up
    sash(2.35, 4.05, 0.85, 1.6, 0.4);
    sash(0, 6.95, 0.75, 1.05, 0.35);

    // Ground floor: brick and the big window on the right, the door at the corner.
    const [wx, wy, ww, wh] = [1.72, 0.95, 2.9, 1.85];
    const front = redBrick();
    brickBox(k, front, 5, wy, 0.25, 1.3, 0, -0.12);
    brickBox(k, front, 5, 3.15 - wy - wh, 0.25, 1.3, wy + wh, -0.12);
    brickBox(k, front, wx - ww / 2 + 1.2, wh, 0.25, (wx - ww / 2 - 1.2) / 2, wy, -0.12);
    brickBox(k, front, 3.8 - wx - ww / 2, wh, 0.25, (3.8 + wx + ww / 2) / 2, wy, -0.12);
    brickBox(k, front, 0.25, 3.15, 2.5, -1.1, 0, -1.3);
    for (const s of [-1, 1]) k.box('leaf', plum, 0.1, wh + 0.2, 0.3, wx + s * ww / 2, wy - 0.1, 0);
    for (const y of [wy - 0.1, wy + wh]) k.box('leaf', plum, ww + 0.2, 0.1, 0.34, wx, y, 0);
    k.at(wx, wy + wh / 2, 0, 0, () => {
        const wall = specks(ww, wh, true);
        wall.position.set(wx, wy + wh / 2, -1.9);
        wall.scale.set(1.35, 1.2, 1);
        const ball = mirrorBall(0.52);
        ball.position.set(wx, wy + wh / 2 + 0.2, -0.62);
        k.extra.push(wall, ball);
        k.rod('metal', 0x8a8a90, [0, 0.7, -0.62], [0, 1.1, -0.62], 0.02);
    });
    const { stander } = guests(k);
    for (const [n, x, turn] of [[401, 0.75, 2.2], [407, 2.75, -2.4]]) k.at(x, 0, -1.3, turn, () => stander(n, true));

    k.box('leaf', 0xcfc6b4, 0.2, 3.15, 0.2, -3.65, 0, -0.12); // the lone porch post
    k.box('matte', 0x6a6058, 2.6, 0.14, 2.6, -2.5, 0, -1.3);
    k.box('leaf', plum, 1.15, 2.4, 0.1, -2.3, 0.14, -2.54);
    k.box('glow', 0xff9a50, 0.66, 0.9, 0.05, -2.3, 1.35, -2.47, null, 1);
    k.ball('glow', 0xffc070, 0.13, -2.3, 2.85, -1.3, 4, 10);
    for (const s of [-0.85, 0.85]) k.ball('glow', 0xffb060, 0.09, -2.3 + s, 2.05, -2.45, 4, 8);
    plate(k, 1, 1.6, -0.52, 1.95, 0.06, saxophone());

    // The low annex, with the bar's sign up high.
    brickBox(k, siding, 3.3, 5.2, 9, W + 1.65, 0, -4.7);
    k.box('leaf', 0xb8ada0, 3.2, 3, 0.08, W + 1.65, 0, -0.16);
    k.box('leaf', trim, 3.5, 0.2, 0.5, W + 1.65, 5.15, -0.1);
    k.box('leaf', plum, 1, 2.2, 0.1, W + 1.5, 0.1, -0.08);
    k.box('leaf', 0x3a3028, 3.1, 1.62, 0.12, W + 1.65, 3.28, 0);
    plate(k, 2.94, 1.46, W + 1.65, 4.09, 0.08, picture(1024, 508, (g) => {
        g.fillStyle = '#efe4c8';
        g.fillRect(0, 0, 1024, 508);
        for (let i = 0; i < 50; i++) {
            g.fillStyle = `rgba(110,80,50,${rand(i) * 0.14})`;
            g.fillRect(rand(i * 3) * 1024, 0, 4 + rand(i * 5) * 20, 100 + rand(i * 7) * 400);
        }
        g.fillStyle = '#54142c';
        g.textAlign = 'center';
        g.font = 'italic 700 120px Georgia, serif';
        g.fillText('The', 512, 160);
        g.font = 'italic 900 178px Georgia, serif';
        g.fillText('Commodore', 512, 335, 940);
        g.font = '700 52px Georgia, serif';
        g.fillText('LIVE JAZZ \u2022 COCKTAILS', 512, 440, 860);
    }, 0.85));
    for (const x of [-0.9, 0.9]) {
        k.rod('metal', 0x1c1a1a, [W + 1.65 + x, 5.2, 0], [W + 1.65 + x, 5.4, 0.7], 0.025);
        k.box('glow', 0xffe0b0, 0.34, 0.08, 0.18, W + 1.65 + x, 5.32, 0.7, null, 3.5);
    }

    // Sidewalk, a few people at the door, the mirror ball's light on the ground.
    k.box('matte', 0x6e6862, 13, 0.05, 4.6, 1, -0.02, 2.2);
    for (const [n, x, z, turn] of [[411, -3.1, 0.9, 1.2], [416, -2.3, 1.2, -1.4], [422, 5.2, 1, -0.3]]) k.at(x, 0.03, z, turn, () => stander(n, n === 416));
    const spill = specks(9, 5, false);
    spill.rotation.x = -PI / 2;
    spill.position.set(wx, 0.05, 2.5);
    k.extra.push(spill);
    const group = k.build();
    const palm = palmetto(6);
    palm.position.set(-5.4, 0, 0.6);
    group.add(palm);
    return group;
}
