/* Hero 3D — Isologo Batia + mockups de servicios
   · El isologo se extruye a partir del contorno del PNG oficial (assets/isologo.json),
     no se redibuja: mismas 3 piezas, mismas proporciones.
   · Alrededor flotan mockups 3D de lo que ofrece Batia, con física propia
     (atracción, colisiones, empuje del cursor), al estilo del hero de lusion.co.
   · Pasar el cursor sobre un objeto muestra el servicio; clic lleva a su solución.
     Clic en el isologo lo "abre" en capas; clic en el fondo cambia la paleta. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const host = document.getElementById('hero3d');
const frame = document.getElementById('heroFrame');
if (host && frame) init().catch((e) => console.warn('hero3d', e));

const C = { white: 0xF4F9FD, horizon: 0x498FD1, admiral: 0x1A4C7A, deep: 0x0F3557, soft: 0xC8DCF0, steel: 0xB9C6D3 };

function mat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 1.1, ...o });
}
function shapeFrom(points) { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
function extrude(shape, depth, bevel = 0.06) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
  g.center(); return g;
}
function lathe(profile, seg = 48) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg); }

/* ---------- Mockups de servicios ---------- */
const MOCKUPS = {
  spray() { // Limpieza
    const g = new THREE.Group(), body = mat(C.white), head = mat(C.horizon);
    const b = new THREE.Mesh(lathe([[0, -1], [.42, -1], [.46, -.9], [.46, .3], [.3, .55], [.2, .6], [0, .6]]), body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, .25, 24), head); neck.position.y = .72;
    const top = new THREE.Mesh(new RoundedBoxGeometry(.75, .32, .32, 3, .1), head); top.position.set(.2, .95, 0);
    const trig = new THREE.Mesh(new RoundedBoxGeometry(.12, .4, .18, 2, .05), head); trig.position.set(.12, .62, 0); trig.rotation.z = -.3;
    g.add(b, neck, top, trig); return { g, r: 1.05, primary: body };
  },
  bucket() { // Limpieza
    const g = new THREE.Group(), m = mat(C.horizon), h = mat(C.steel, { metalness: .6, roughness: .25 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.75, .58, 1.05, 40, 1, false), m);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.75, .06, 12, 48), m); rim.rotation.x = Math.PI / 2; rim.position.y = .52;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.72, .035, 8, 40, Math.PI), h); handle.position.y = .52;
    g.add(b, rim, handle); return { g, r: .95, primary: m };
  },
  gear() { // Mantenimiento
    const s = new THREE.Shape(), teeth = 10, R = .95, r = .74;
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : R;
      const p0 = [Math.cos(a0) * rr, Math.sin(a0) * rr], p1 = [Math.cos(a1) * rr, Math.sin(a1) * rr];
      i ? s.lineTo(...p0) : s.moveTo(...p0); s.lineTo(...p1);
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, .3, 0, Math.PI * 2, true); s.holes.push(hole);
    const m = mat(C.admiral);
    const g = new THREE.Group(); g.add(new THREE.Mesh(extrude(s, .32, .05), m)); return { g, r: 1.0, primary: m };
  },
  wrench() { // Mantenimiento
    const s = new THREE.Shape();
    s.moveTo(-.12, -1.1); s.lineTo(.12, -1.1); s.lineTo(.12, .55);
    s.absarc(0, .82, .36, -Math.PI / 2 + .35, Math.PI * 1.5 - .35, false);
    s.lineTo(-.12, .55); s.closePath();
    const jaw = new THREE.Path(); jaw.moveTo(-.1, .7); jaw.lineTo(.1, .7); jaw.lineTo(.1, 1.3); jaw.lineTo(-.1, 1.3); jaw.closePath(); s.holes.push(jaw);
    const ring = new THREE.Path(); ring.absarc(0, -1.1, .1, 0, Math.PI * 2, true);
    const m = mat(C.steel, { metalness: .7, roughness: .22 });
    const g = new THREE.Group(); g.add(new THREE.Mesh(extrude(s, .14, .04), m));
    const grip = new THREE.Mesh(new RoundedBoxGeometry(.34, .9, .24, 3, .1), mat(C.horizon)); grip.position.y = -.65; g.add(grip);
    return { g, r: 1.15, primary: grip.material };
  },
  shield() { // Seguridad
    const s = new THREE.Shape();
    s.moveTo(0, .95); s.bezierCurveTo(.35, .82, .6, .8, .82, .78); s.bezierCurveTo(.84, .1, .6, -.55, 0, -1);
    s.bezierCurveTo(-.6, -.55, -.84, .1, -.82, .78); s.bezierCurveTo(-.6, .8, -.35, .82, 0, .95);
    const m = mat(C.horizon); const g = new THREE.Group(); g.add(new THREE.Mesh(extrude(s, .3, .08), m));
    const chk = shapeFrom([[-.38, .02], [-.22, .16], [-.06, -.02], [.32, .38], [.46, .24], [-.06, -.3]]);
    const c = new THREE.Mesh(extrude(chk, .08, .03), mat(C.white)); c.position.z = .24; g.add(c);
    return { g, r: 1.0, primary: m };
  },
  camera() { // Seguridad (CCTV)
    const g = new THREE.Group(), m = mat(C.white), d = mat(C.deep);
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, .55, .6, 3, .18), m);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .2, 32), d); lens.rotation.z = Math.PI / 2; lens.position.x = .82;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(.15, 32), mat(C.horizon, { roughness: .05 })); glass.rotation.y = Math.PI / 2; glass.position.x = .93;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .5, 16), d); arm.position.set(-.35, .5, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .08, 24), d); base.position.set(-.35, .76, 0);
    g.add(body, lens, glass, arm, base); return { g, r: 1.0, primary: m };
  },
  cloche() { // Comedores
    const g = new THREE.Group(), m = mat(C.steel, { metalness: .75, roughness: .18 }), p = mat(C.white);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.8, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 16), m); knob.position.y = .86;
    const plate = new THREE.Mesh(lathe([[0, -.06], [1.02, -.06], [1.08, .02], [.95, .02], [0, .0]]), p);
    g.add(dome, knob, plate); return { g, r: 1.05, primary: p };
  },
  plant() { // Jardinería
    const g = new THREE.Group(), pot = mat(C.horizon), leaf = mat(0x7FB2E0);
    g.add(new THREE.Mesh(lathe([[0, -.75], [.42, -.75], [.55, 0], [.6, 0], [.6, .08], [0, .08]]), pot));
    const ls = new THREE.Shape(); ls.moveTo(0, 0); ls.quadraticCurveTo(.32, .45, 0, 1.0); ls.quadraticCurveTo(-.32, .45, 0, 0);
    const lg = extrude(ls, .04, .02); lg.translate(0, .5, 0);
    [[-.5, 0], [.5, 0], [0, .15], [-.2, -.9], [.25, .9]].forEach(([rz, ry], i) => {
      const l = new THREE.Mesh(lg, leaf); l.position.y = .05; l.rotation.set(0, ry * 2.4 + i, rz); l.scale.setScalar(i === 2 ? 1.1 : .85); g.add(l);
    });
    return { g, r: 1.05, primary: pot };
  },
  leaf() { // Jardinería
    const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(.85, -.5, .7, .6, 0, 1); s.bezierCurveTo(-.7, .6, -.85, -.5, 0, -1);
    const m = mat(C.soft); const g = new THREE.Group(); g.add(new THREE.Mesh(extrude(s, .1, .05), m));
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, 1.8, 8), mat(C.white)); vein.position.z = .1; g.add(vein);
    return { g, r: 1.0, primary: m };
  },
  drop() { // Control de plagas / sanitización
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; pts.push([Math.sin(a) * .62 * Math.pow(Math.sin(a / 2), .9), .95 - t * 1.75]); }
    const m = mat(C.horizon, { roughness: .08, clearcoat: 1 });
    const g = new THREE.Group(); g.add(new THREE.Mesh(lathe(pts), m)); return { g, r: .85, primary: m };
  },
  sprayer() { // Fumigación
    const g = new THREE.Group(), m = mat(C.white), d = mat(C.deep), h = mat(C.horizon);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(.45, .8, 8, 24), m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .2, 24), h); cap.position.y = .95;
    const hose = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 8, 32, Math.PI * 1.2), d); hose.position.set(.4, .3, 0); hose.rotation.z = -1;
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.2, 10), d); wand.position.set(.95, .5, 0); wand.rotation.z = .5;
    g.add(tank, cap, hose, wand); return { g, r: 1.05, primary: m };
  },
  box() { // Suministros
    const g = new THREE.Group(), m = mat(C.soft, { clearcoat: .3, roughness: .5 });
    g.add(new THREE.Mesh(new RoundedBoxGeometry(1.4, 1, 1, 3, .08), m));
    const tape = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.03, 1.03), mat(C.horizon)); g.add(tape);
    return { g, r: 1.0, primary: m };
  },
  building() { // Inmuebles / facility
    const g = new THREE.Group(), m = mat(C.white), w = mat(C.horizon, { roughness: .1 });
    g.add(new THREE.Mesh(new RoundedBoxGeometry(.9, 1.9, .9, 3, .08), m));
    for (let y = 0; y < 5; y++) for (let x = 0; x < 2; x++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(.26, .2, .04), w); win.position.set(-.18 + x * .36, -.65 + y * .34, .46); g.add(win);
    }
    return { g, r: 1.1, primary: m };
  },
  solar() { // Energía solar
    const g = new THREE.Group(), cell = mat(C.deep, { roughness: .15, metalness: .3 }), frameM = mat(C.steel, { metalness: .7, roughness: .25 });
    g.add(new THREE.Mesh(new RoundedBoxGeometry(1.9, .08, 1.25, 2, .03), frameM));
    for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(.42, .04, .36), cell); c.position.set(-.69 + x * .46, .05, -.4 + z * .4); g.add(c);
    }
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7, 10), frameM); leg.position.y = -.38; g.add(leg);
    g.rotation.x = .5; const w = new THREE.Group(); w.add(g); return { g: w, r: 1.1, primary: cell };
  },
};

const SERVICES = [
  { k: 'spray', name: 'Limpieza', href: 'solucion-limpieza.html' },
  { k: 'bucket', name: 'Limpieza', href: 'solucion-limpieza.html' },
  { k: 'gear', name: 'Mantenimiento', href: 'solucion-mantenimiento.html' },
  { k: 'wrench', name: 'Infraestructura', href: 'solucion-mantenimiento.html' },
  { k: 'plant', name: 'Jardinería', href: 'solucion-jardineria.html' },
  { k: 'leaf', name: 'Áreas verdes', href: 'solucion-jardineria.html' },
  { k: 'drop', name: 'Sanitización', href: 'solucion-control-plagas.html' },
  { k: 'sprayer', name: 'Fumigación', href: 'solucion-control-plagas.html' },
  { k: 'solar', name: 'Energía solar', href: 'solucion-energia.html' },
  { k: 'building', name: '+2,300 inmuebles', href: '#cobertura' },
];
if ((document.documentElement.lang || '').startsWith('en')) {
  const EN_NAMES = { 'Limpieza': 'Cleaning', 'Mantenimiento': 'Maintenance', 'Infraestructura': 'Infrastructure', 'Jardinería': 'Landscaping', 'Áreas verdes': 'Green areas', 'Sanitización': 'Sanitization', 'Fumigación': 'Fumigation', 'Energía solar': 'Solar energy', '+2,300 inmuebles': '+2,300 sites' };
  SERVICES.forEach((s) => { s.name = EN_NAMES[s.name] || s.name; });
}

async function init() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 859px)').matches;
  const WATER = 0.7; // intensidad del efecto agua (70 %)

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return; }
  let DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  // Si el sistema le quita la GPU a la página (pasa en iPhone/Android con poca memoria), vuelve la imagen de respaldo
  renderer.domElement.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('hero3d-ready'));
  renderer.domElement.addEventListener('webglcontextrestored', () => document.documentElement.classList.add('hero3d-ready'));

  /* ---------- Escena ---------- */
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  // Fondo en la propia escena (el cristal necesita algo que refractar)
  const bgCanvas = document.createElement('canvas'); bgCanvas.width = 1024; bgCanvas.height = 640;
  const bctx = bgCanvas.getContext('2d');
  const grad = bctx.createRadialGradient(720, 250, 20, 640, 320, 760);
  grad.addColorStop(0, '#1d5a91'); grad.addColorStop(0.38, '#103C63'); grad.addColorStop(1, '#0A2A48');
  bctx.fillStyle = grad; bctx.fillRect(0, 0, 1024, 640);
  const bgTex = new THREE.CanvasTexture(bgCanvas); bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 22);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-6, 8, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc6ef, 1.3); rim.position.set(8, -4, -6); scene.add(rim);

  // Material "cristal tornasol": siempre transmisivo/iridiscente al mínimo para no recompilar al pasar el cursor
  const glassify = (m) => {
    m.transmission = 0.0001; m.iridescence = 0.0001; m.thickness = 1.2; m.ior = 1.45;
    m.iridescenceIOR = 1.6; m.iridescenceThicknessRange = [180, 940];
    m.userData.base = { color: m.color.clone(), rough: m.roughness, metal: m.metalness };
    return m;
  };
  const WHITE = new THREE.Color(0xffffff);
  const applyGlass = (m, h, col) => {
    m.transmission = 0.0001 + h * 0.98;
    m.iridescence = 0.0001 + h;
    m.roughness = THREE.MathUtils.lerp(m.userData.base.rough, 0.03, h);
    m.metalness = THREE.MathUtils.lerp(m.userData.base.metal, 0, h);
    m.color.copy(col || m.userData.base.color).lerp(WHITE, h * 0.85);
  };

  /* ---------- Isologo extruido (contorno del PNG oficial) ---------- */
  const data = await fetch(new URL('../assets/isologo.json', import.meta.url)).then((r) => r.json());
  const logo = new THREE.Group();
  const logoMat = glassify(mat(C.white, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const parts = data.shapes
    .map((sh) => ({ sh, area: Math.abs(THREE.ShapeUtils.area(sh.outer.map(([x, y]) => new THREE.Vector2(x, y)))) }))
    .sort((a, b) => b.area - a.area)
    .map(({ sh }, i) => {
      const s = shapeFrom(sh.outer);
      sh.holes.forEach((h) => { const p = new THREE.Path(); h.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); s.holes.push(p); });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 5, curveSegments: 12 });
      g.translate(0, 0, -0.12);
      const m = new THREE.Mesh(g, logoMat);
      m.userData = { z0: (i - 1) * 0.07, off: 0, vel: 0, spin: 0, spinV: 0 };
      logo.add(m);
      return m;
    });
  scene.add(logo);
  const LOGO_SCALE = mobile ? 1.6 : 3.1;
  const logoR = LOGO_SCALE * 1.02;
  let logoHover = 0;

  /* ---------- Mockups en órbita ---------- */
  const rand = mulberry32(2006);
  const list = mobile ? SERVICES.slice(0, 10) : [...SERVICES, ...SERVICES.slice(0, 4)];
  // Dos órbitas inclinadas alrededor del isologo
  const RINGS = [
    { R: mobile ? 2.7 : 5.0, tilt: 1.18, roll: 0.28, speed: 0.32 },
    { R: mobile ? 3.5 : 5.8, tilt: -1.05, roll: -0.22, speed: -0.22 },
  ].map((r) => ({ ...r, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r.tilt, 0, r.roll)) }));
  const bodies = list.map((svc, i) => {
    const { g, r, primary } = MOCKUPS[svc.k]();
    const mats = []; g.traverse((o) => { if (o.isMesh && !mats.includes(o.material)) mats.push(glassify(o.material)); o.userData.body = i; });
    const s = (mobile ? 0.68 : 0.9) + rand() * 0.25;
    g.scale.setScalar(s); g.userData.s0 = s;
    g.quaternion.setFromEuler(new THREE.Euler(rand() * 6, rand() * 6, rand() * 6));
    scene.add(g);
    const ring = RINGS[i % 2], n = Math.ceil(list.length / 2);
    const ang = (Math.floor(i / 2) / n) * Math.PI * 2 + (i % 2) * 0.4;
    const a0 = rand() * Math.PI * 2, d0 = 18 + rand() * 8;
    return {
      g, svc, primary, mats, ring, ang, r: r * s, m: s * s * s,
      p: new THREE.Vector3(Math.cos(a0) * d0, Math.sin(a0) * d0, (rand() - 0.5) * 6),
      v: new THREE.Vector3(),
      w: new THREE.Vector3((rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2),
      col: primary.color.clone(), target: primary.color.clone(), base: primary.color.clone(), hover: 0,
    };
  });

  const PALETTES = [null, [C.horizon, C.white, C.soft], [C.admiral, C.horizon, C.white]];
  let paletteIndex = 0;
  const shuffle = () => {
    paletteIndex = (paletteIndex + 1) % PALETTES.length;
    bodies.forEach((b, i) => {
      b.target.copy(PALETTES[paletteIndex] ? new THREE.Color(PALETTES[paletteIndex][i % 3]) : b.base);
      const out = b.p.clone().sub(logo.position).normalize().multiplyScalar(9 + Math.random() * 7); out.z += (Math.random() - .5) * 6;
      b.v.add(out); b.w.add(new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(7));
    });
  };
  const burstLogo = () => parts.forEach((m, i) => { m.userData.vel += (i + 1) * 9; m.userData.spinV += (i % 2 ? -1 : 1) * (6 + i * 4); });

  /* ---------- Agua: simulación de ondas (altura) ---------- */
  const simOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
  let simA = new THREE.WebGLRenderTarget(4, 4, simOpts), simB = new THREE.WebGLRenderTarget(4, 4, simOpts);
  const sceneRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const simMat = new THREE.ShaderMaterial({
    uniforms: { uPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(-9, -9) }, uStrength: { value: 0 }, uRadius: { value: 0.03 }, uAspect: { value: 1 } },
    vertexShader: VS,
    fragmentShader: `precision highp float; varying vec2 vUv;
      uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec2 uMouse; uniform float uStrength; uniform float uRadius; uniform float uAspect;
      void main(){
        vec4 c = texture2D(uPrev, vUv);
        float l = texture2D(uPrev, vUv - vec2(uTexel.x, 0.)).r;
        float r = texture2D(uPrev, vUv + vec2(uTexel.x, 0.)).r;
        float d = texture2D(uPrev, vUv - vec2(0., uTexel.y)).r;
        float u = texture2D(uPrev, vUv + vec2(0., uTexel.y)).r;
        float h = (l + r + u + d) * 0.5 - c.g;
        h *= 0.984;
        vec2 dd = vUv - uMouse; dd.x *= uAspect;
        h += uStrength * smoothstep(uRadius, 0., length(dd));
        gl_FragColor = vec4(h, c.r, 0., 1.);
      }`,
  });
  const compMat = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: null }, uHeight: { value: null }, uTexel: { value: new THREE.Vector2() }, uAmount: { value: WATER } },
    vertexShader: VS,
    fragmentShader: `precision highp float; varying vec2 vUv;
      uniform sampler2D uScene; uniform sampler2D uHeight; uniform vec2 uTexel; uniform float uAmount;
      void main(){
        float l = texture2D(uHeight, vUv - vec2(uTexel.x, 0.)).r;
        float r = texture2D(uHeight, vUv + vec2(uTexel.x, 0.)).r;
        float d = texture2D(uHeight, vUv - vec2(0., uTexel.y)).r;
        float u = texture2D(uHeight, vUv + vec2(0., uTexel.y)).r;
        vec2 g = vec2(r - l, u - d);
        vec2 off = g * 0.06 * uAmount;
        vec3 col;
        col.r = texture2D(uScene, vUv + off * 1.25).r;
        col.g = texture2D(uScene, vUv + off).g;
        col.b = texture2D(uScene, vUv + off * 0.75).b;
        vec3 n = normalize(vec3(-g * 6. * uAmount, 1.));
        float spec = pow(max(dot(n, normalize(vec3(-0.35, 0.55, 1.))), 0.), 90.);
        col += vec3(0.85, 0.92, 1.) * spec * 0.55 * uAmount * smoothstep(0.0005, 0.02, length(g));
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    toneMapped: true,
  });
  const simScene = new THREE.Scene(); simScene.add(new THREE.Mesh(quadGeo, simMat));
  const compScene = new THREE.Scene(); compScene.add(new THREE.Mesh(quadGeo, compMat));

  /* ---------- Cursor, hover y clic ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const mouse = new THREE.Vector3(999, 999, 0), mousePrev = new THREE.Vector3(999, 999, 0), mouseVel = new THREE.Vector3();
  const uvMouse = new THREE.Vector2(-9, -9), uvPrev = new THREE.Vector2(-9, -9);
  let mouseActive = false, hovered = -1, hoverLogo = false;
  const pickables = [logo, ...bodies.map((b) => b.g)];
  const pick = () => {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    hovered = -1; hoverLogo = false;
    if (hit) { if (hit.object.userData.body !== undefined) hovered = hit.object.userData.body; else hoverLogo = true; }
    if (hovered >= 0) frame.dataset.cursor = bodies[hovered].svc.name;
    else if (hoverLogo) frame.dataset.cursor = 'Batia';
    else delete frame.dataset.cursor;
    frame.style.cursor = hovered >= 0 || hoverLogo ? 'pointer' : '';
  };
  const setPointer = (e) => {
    const r = host.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    uvMouse.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  };
  frame.addEventListener('pointermove', (e) => {
    setPointer(e); mouseActive = true;
    if (!e.target.closest('a, button')) pick(); else { delete frame.dataset.cursor; hovered = -1; hoverLogo = false; }
  }, { passive: true });
  frame.addEventListener('pointerleave', () => { mouseActive = false; hovered = -1; hoverLogo = false; delete frame.dataset.cursor; uvMouse.set(-9, -9); });
  // Pantallas táctiles: el dedo deja ondas y empuja los objetos; sin toque caen gotas solas
  const touchUI = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let lastTouch = -99, autoDrop = 0;
  if (touchUI) {
    const onTouch = (e) => {
      const t = e.touches[0]; if (!t) return;
      setPointer(t); mouseActive = true; lastTouch = performance.now() / 1000;
    };
    frame.addEventListener('touchstart', onTouch, { passive: true });
    frame.addEventListener('touchmove', onTouch, { passive: true });
    frame.addEventListener('touchend', () => { mouseActive = false; uvMouse.set(-9, -9); }, { passive: true });
  }
  frame.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    setPointer(e); pick();
    if (hovered >= 0) { window.location.href = bodies[hovered].svc.href; return; }
    if (hoverLogo) burstLogo(); else shuffle();
    const hint = document.querySelector('.hero__hint'); if (hint) hint.classList.add('is-used');
  });

  /* ---------- Tamaño ---------- */
  let W = 1, H = 1; const center = new THREE.Vector3();
  const resize = () => {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = W / H; camera.fov = W / H < 1 ? 48 : 32; camera.updateProjectionMatrix();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z, halfW = halfH * camera.aspect;
    center.set(W > 860 ? halfW * 0.42 : 0, W > 860 ? 0.2 : halfH * 0.6, 0);
    sceneRT.setSize(Math.round(W * DPR), Math.round(H * DPR));
    const sw = Math.max(32, Math.round(W / 3)), sh = Math.max(32, Math.round(H / 3));
    simA.setSize(sw, sh); simB.setSize(sw, sh);
    simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh); compMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
    simMat.uniforms.uAspect.value = W / H;
  };
  resize();
  new ResizeObserver(resize).observe(host);
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(host);

  /* ---------- Simulación ---------- */
  const _n = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _rv = new THREE.Vector3(), _t = new THREE.Vector3();
  let time = 0, spin = 0;
  const step = (dt) => {
    time += dt;
    if (mouseActive) { ray.setFromCamera(ndc, camera); ray.ray.intersectPlane(plane, mouse); } else mouse.set(999, 999, 0);
    mouseVel.subVectors(mouse, mousePrev).divideScalar(Math.max(dt, 1e-3)); if (mouseVel.length() > 80) mouseVel.setLength(80);
    mousePrev.copy(mouse);

    // Isologo: gira sobre su eje continuamente (más lento al pasar el cursor) y se vuelve cristal
    logoHover += ((hoverLogo ? 1 : 0) - logoHover) * (1 - Math.exp(-6 * dt));
    spin += dt * (0.55 - logoHover * 0.4);
    const tiltX = mouseActive ? -ndc.y * 0.25 : Math.sin(time * 0.5) * 0.1;
    logo.rotation.set(tiltX, spin, Math.sin(time * 0.35) * 0.05);
    logo.position.set(center.x, center.y + Math.sin(time * 0.9) * 0.15, 0);
    logo.scale.setScalar(LOGO_SCALE * (1 + logoHover * 0.04));
    parts.forEach((m) => {
      const u = m.userData;
      u.vel += (-u.off * 40 - u.vel * 6) * dt; u.off += u.vel * dt;
      u.spinV += (-u.spin * 30 - u.spinV * 5) * dt; u.spin += u.spinV * dt;
      m.position.z = u.z0 + u.off * 0.12; m.rotation.z = u.spin * 0.15;
    });
    applyGlass(logoMat, logoHover);

    for (const b of bodies) {
      // objetivo en su órbita
      b.ang += b.ring.speed * dt;
      _t.set(Math.cos(b.ang) * b.ring.R, 0, Math.sin(b.ang) * b.ring.R).applyQuaternion(b.ring.q).add(logo.position);
      _d.subVectors(_t, b.p);
      b.v.addScaledVector(_d, 3.2 * dt);
      // empuje del cursor
      _n.subVectors(b.p, mouse); _n.z *= 0.5;
      const dist = _n.length(), R = 2.3 + b.r;
      if (dist < R) {
        const f = 1 - dist / R;
        b.v.addScaledVector(_n.normalize(), f * 50 * dt); b.v.addScaledVector(mouseVel, f * 0.05);
        _rv.crossVectors(_n, mouseVel).multiplyScalar(f * 0.01); b.w.add(_rv);
      }
      // choque con el isologo (disco delgado)
      _n.set(b.p.x - logo.position.x, b.p.y - logo.position.y, 0);
      const dl = _n.length(), minL = logoR + b.r * 0.8;
      if (dl < minL && Math.abs(b.p.z) < 1.2 + b.r) {
        _n.divideScalar(dl || 1);
        b.p.addScaledVector(_n, (minL - dl) * 0.4);
        const vn = b.v.dot(_n); if (vn < 0) b.v.addScaledVector(_n, -vn * 1.2);
      }
      b.v.multiplyScalar(Math.exp(-2.4 * dt)); b.w.multiplyScalar(Math.exp(-0.9 * dt));
    }
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        _n.subVectors(b.p, a.p); const d = _n.length(), min = a.r + b.r;
        if (d > 0 && d < min) {
          _n.divideScalar(d); const ov = min - d, tm = a.m + b.m;
          a.p.addScaledVector(_n, -ov * (b.m / tm)); b.p.addScaledVector(_n, ov * (a.m / tm));
          const rel = _d.subVectors(b.v, a.v).dot(_n);
          if (rel < 0) {
            const jimp = -(1.35) * rel / (1 / a.m + 1 / b.m);
            a.v.addScaledVector(_n, -jimp / a.m); b.v.addScaledVector(_n, jimp / b.m);
            _rv.crossVectors(_n, _d.subVectors(b.v, a.v)).multiplyScalar(0.12); a.w.sub(_rv); b.w.add(_rv);
          }
        }
      }
    }
    bodies.forEach((b, i) => {
      b.p.addScaledVector(b.v, dt);
      b.g.position.copy(b.p);
      b.w.addScaledVector(_rv.set(0.15, 0.25, 0), dt); // giro propio lento
      const wl = b.w.length();
      if (wl > 1e-4) { _q.setFromAxisAngle(_rv.copy(b.w).divideScalar(wl), wl * dt); b.g.quaternion.premultiply(_q); }
      b.col.lerp(b.target, 1 - Math.exp(-6 * dt));
      b.hover += ((i === hovered ? 1 : 0) - b.hover) * (1 - Math.exp(-8 * dt));
      b.mats.forEach((m) => applyGlass(m, b.hover, m === b.primary ? b.col : null));
      b.g.scale.setScalar(b.g.userData.s0 * (1 + b.hover * 0.18));
    });
  };

  /* ---------- Render: escena → agua → pantalla ---------- */
  const look = new THREE.Vector2();
  const render = () => {
    const sy = window.scrollY;
    look.x += ((mouseActive ? ndc.x : 0) * 0.6 - look.x) * 0.05;
    look.y += ((mouseActive ? ndc.y : 0) * 0.4 - look.y) * 0.05;
    camera.position.set(look.x, look.y + sy * 0.004, 22);
    camera.lookAt(0, sy * 0.004, 0);

    // ondas: una gota por cuadro mientras el cursor se mueve, proporcional a la velocidad
    const sp = uvPrev.x < -1 || uvMouse.x < -1 ? 0 : uvMouse.distanceTo(uvPrev);
    simMat.uniforms.uMouse.value.copy(uvMouse);
    simMat.uniforms.uStrength.value = Math.min(sp * 6, 0.35) * WATER;
    simMat.uniforms.uRadius.value = mobile ? 0.05 : 0.035;
    uvPrev.copy(uvMouse);
    simMat.uniforms.uPrev.value = simA.texture;
    renderer.setRenderTarget(simB); renderer.render(simScene, quadCam);
    [simA, simB] = [simB, simA];

    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    compMat.uniforms.uScene.value = sceneRT.texture;
    compMat.uniforms.uHeight.value = simA.texture;
    renderer.setRenderTarget(null); renderer.render(compScene, quadCam);
  };

  if (reduced) { for (let k = 0; k < 700; k++) step(1 / 60); render(); document.documentElement.classList.add('hero3d-ready'); return; }

  let last = performance.now(), perfT = 0, perfN = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
    if (!visible || document.hidden) return;
    // Calidad adaptable: si el equipo no sostiene ~40 cuadros/s, baja la resolución en lugar de trabarse
    perfT += dt; perfN++;
    if (perfT > 2.5) {
      const fps = perfN / perfT; perfT = 0; perfN = 0;
      if (fps < 40 && DPR > 1) { DPR = Math.max(1, DPR - 0.5); renderer.setPixelRatio(DPR); resize(); }
    }
    if (touchUI && now / 1000 - lastTouch > 1.5) {
      // gota automática que recorre la superficie del agua
      autoDrop += dt;
      const ax = 0.5 + 0.38 * Math.sin(autoDrop * 0.9), ay = 0.5 + 0.3 * Math.sin(autoDrop * 1.7 + 1.1);
      if (uvMouse.x < -1) uvPrev.set(ax, ay);
      uvMouse.set(ax, ay);
    }
    step(dt / 2); step(dt / 2); render();
  };
  requestAnimationFrame(tick);
  document.documentElement.classList.add('hero3d-ready');
  if (new URLSearchParams(location.search).has('debug3d')) {
    window.__batia3d = {
      advance(n = 120) { for (let k = 0; k < n; k++) step(1 / 60); render(); }, burstLogo, shuffle,
      hover(i) { hovered = i; }, hoverLogo(v) { hoverLogo = v; },
      drop(x, y, s = 0.35) { uvPrev.set(x - 0.05, y); uvMouse.set(x, y); render(); },
    };
  }
}

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
