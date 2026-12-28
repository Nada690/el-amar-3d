import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  BFLOOR,
  BWALL,
  CAB,
  DOORS,
  FLOORS,
  PAINTS,
  ST_COL,
  TOPS,
  VANITY,
  defaultSel,
} from '../data/property';

RectAreaLightUniformsLib.init();

const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uWarmth: { value: 0.04 },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.05 },
    uVignette: { value: 0.14 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uWarmth;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;
      // Subtle contrast around mid-grey
      c = (c - 0.5) * uContrast + 0.5;
      // Warmth / cool color grade shift
      c.r += uWarmth * 0.08;
      c.g += uWarmth * 0.025;
      c.b -= uWarmth * 0.07;
      // Saturation lift
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSaturation);
      // Gentle cinematic vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette;
      c *= clamp(vig, 0.78, 1.0);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

const mt = (c, o = {}) =>
  new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.88, metalness: 0 }, o));

function bx(parent, w, h, d, m, x, y, z, shadow = true) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(x, y, z);
  if (shadow) {
    g.castShadow = true;
    g.receiveShadow = true;
  }
  if (parent) parent.add(g);
  return g;
}

function rbox(parent, w, h, d, m, x, y, z, radius = 0.04, shadow = true) {
  const rad = Math.min(radius, Math.min(w, h, d) * 0.38);
  const g = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, rad), m);
  g.position.set(x, y, z);
  if (shadow) {
    g.castShadow = true;
    g.receiveShadow = true;
  }
  if (parent) parent.add(g);
  return g;
}

function cyl(parent, rt, rb, h, seg, m, x, y, z, shadow = true) {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  g.position.set(x, y, z);
  if (shadow) {
    g.castShadow = true;
    g.receiveShadow = true;
  }
  if (parent) parent.add(g);
  return g;
}

function gradTex(stops) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

/* ---------- Procedural Canvas Cache (safe across Viewer dispose cycles) ---------- */
const _canvasCache = {};

function getPlasterCanvas() {
  if (_canvasCache.plaster) return _canvasCache.plaster;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = Math.random() < 0.5 ? 245 : 230;
    g.fillStyle = `rgba(${v},${v - 2},${v - 5},${0.06 + Math.random() * 0.08})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  _canvasCache.plaster = c;
  return c;
}

function getWaterCanvas() {
  if (_canvasCache.water) return _canvasCache.water;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5bb9c9';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rx = 12 + Math.random() * 26;
    const ry = 5 + Math.random() * 10;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(22,102,120,0.16)';
    g.beginPath();
    g.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  _canvasCache.water = c;
  return c;
}

function getSandCanvas() {
  if (_canvasCache.sand) return _canvasCache.sand;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfd0ac';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    g.fillStyle = y % 12 === 0 ? 'rgba(255,248,230,0.12)' : 'rgba(155,130,90,0.09)';
    g.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(120,95,60,0.07)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  _canvasCache.sand = c;
  return c;
}

function getLawnCanvas() {
  if (_canvasCache.lawn) return _canvasCache.lawn;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3b9436';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(92,196,74,0.28)' : 'rgba(28,88,28,0.24)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  _canvasCache.lawn = c;
  return c;
}

function getArtCanvas(variant = 0) {
  const key = 'art_' + variant;
  if (_canvasCache[key]) return _canvasCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#f5efe2';
  g.fillRect(0, 0, 128, 160);
  if (variant === 0) {
    g.fillStyle = '#c4a15e';
    g.beginPath();
    g.arc(64, 58, 28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2d6f7a';
    g.fillRect(16, 98, 96, 42);
    g.fillStyle = '#14283d';
    g.fillRect(16, 122, 96, 18);
  } else {
    g.fillStyle = '#8fa99c';
    g.fillRect(18, 22, 92, 62);
    g.fillStyle = '#d9bf86';
    g.beginPath();
    g.arc(82, 95, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d3a57';
    g.fillRect(24, 114, 80, 24);
  }
  _canvasCache[key] = c;
  return c;
}

function getGlowCanvas(inner, mid, outer) {
  const key = `glow_${inner}_${mid}_${outer}`;
  if (_canvasCache[key]) return _canvasCache[key];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.32, mid);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _canvasCache[key] = c;
  return c;
}

function createSkyRig(parent, { radius = 160, sunSize = 9, moonSize = 5.5 } = {}) {
  const group = new THREE.Group();
  parent.add(group);

  const skies = {
    day: gradTex([
      [0, '#74b4dc'],
      [0.45, '#b9d8e8'],
      [0.78, '#ebe6d6'],
      [1, '#f3ead2'],
    ]),
    sunset: gradTex([
      [0, '#2a3c66'],
      [0.34, '#8d576e'],
      [0.64, '#e28858'],
      [0.86, '#f7be78'],
      [1, '#f5d49e'],
    ]),
    night: gradTex([
      [0, '#040814'],
      [0.45, '#0b172e'],
      [0.82, '#142645'],
      [1, '#1c3154'],
    ]),
  };

  // Glowing Sun + soft radial halo
  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(sunSize, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff7dc, fog: false })
  );
  const sunHaloTx = new THREE.CanvasTexture(
    getGlowCanvas('rgba(255,248,215,0.95)', 'rgba(255,210,120,0.42)', 'rgba(255,180,80,0)')
  );
  sunHaloTx.colorSpace = THREE.SRGBColorSpace;
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunHaloTx,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.scale.set(sunSize * 7.5, sunSize * 7.5, 1);
  sunGroup.add(sunCore, sunHalo);
  group.add(sunGroup);

  // Glowing Moon + cool silver halo
  const moonGroup = new THREE.Group();
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(moonSize, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xf4f7ff, fog: false })
  );
  const moonHaloTx = new THREE.CanvasTexture(
    getGlowCanvas('rgba(235,245,255,0.85)', 'rgba(155,195,255,0.3)', 'rgba(90,140,220,0)')
  );
  moonHaloTx.colorSpace = THREE.SRGBColorSpace;
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonHaloTx,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonHalo.scale.set(moonSize * 6.5, moonSize * 6.5, 1);
  moonGroup.add(moonCore, moonHalo);
  moonGroup.visible = false;
  group.add(moonGroup);

  // 360-degree starfield dome for night sky
  const starCount = 380;
  const pos = new Float32Array(starCount * 3);
  const rStar = radius * 1.12;
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.06 + Math.random() * 0.94);
    pos[i * 3] = rStar * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = rStar * Math.cos(phi);
    pos[i * 3 + 2] = rStar * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      color: 0xeef5ff,
      size: Math.max(1.3, radius * 0.011),
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      fog: false,
    })
  );
  stars.visible = false;
  group.add(stars);

  // Soft sunlit coastal clouds drifting in the upper sky
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.72,
    fog: false,
  });
  const clouds = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.22;
    const dist = radius * (0.72 + (i % 3) * 0.14);
    const cy = radius * (0.28 + (i % 4) * 0.08);
    cg.position.set(Math.cos(ang) * dist, cy, Math.sin(ang) * dist);
    cg.lookAt(0, cy, 0);
    const sc = (radius / 160) * (1.0 + (i % 3) * 0.35);
    [
      [0, 0, 0, 9.5, 4.2, 5.2],
      [-7.5, -0.8, 0.5, 6.8, 3.2, 4.4],
      [7.8, -0.6, -0.4, 7.2, 3.4, 4.6],
      [2.2, 2.2, 0.2, 5.8, 3.0, 4.0],
    ].forEach(([px, py, pz, rx, ry, rz]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
      puff.scale.set(rx * sc, ry * sc, rz * sc);
      puff.position.set(px * sc, py * sc, pz * sc);
      cg.add(puff);
    });
    clouds.add(cg);
  }
  group.add(clouds);

  return {
    group,
    sunGroup,
    sunCore,
    sunHalo,
    moonGroup,
    stars,
    clouds,
    cloudMat,
    skies,
    dispose() {
      Object.values(skies).forEach((tx) => tx.dispose());
    },
  };
}

function getWoodCanvas() {
  if (_canvasCache.wood) return _canvasCache.wood;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c49664';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const y = (i / 60) * 256;
    g.strokeStyle = i % 2 ? 'rgba(82,48,20,0.16)' : 'rgba(255,232,195,0.12)';
    g.lineWidth = 1.5 + (i % 3);
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(85, y + Math.sin(i) * 5, 170, y - Math.cos(i) * 5, 256, y);
    g.stroke();
  }
  _canvasCache.wood = c;
  return c;
}

function getFabricCanvas() {
  if (_canvasCache.fabric) return _canvasCache.fabric;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    g.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)';
    g.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    g.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
    g.fillRect(x, 0, 2, 128);
  }
  _canvasCache.fabric = c;
  return c;
}

function getTravertineCanvas() {
  if (_canvasCache.travertine) return _canvasCache.travertine;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e5dccb';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    g.fillStyle = y % 128 === 0 ? 'rgba(255,250,240,0.08)' : 'rgba(130,115,92,0.07)';
    g.fillRect(0, y, 256, 64);
    g.strokeStyle = 'rgba(110,98,80,0.22)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
    const ox = y % 128 === 0 ? 128 : 64;
    g.beginPath();
    g.moveTo(ox, y);
    g.lineTo(ox, y + 64);
    g.stroke();
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(115,100,80,0.06)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 1.5);
  }
  _canvasCache.travertine = c;
  return c;
}

function getRoughnessCanvas(base = 170, spread = 45) {
  const key = `rough_${base}_${spread}`;
  if (_canvasCache[key]) return _canvasCache[key];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = clamp(Math.round(base + (Math.random() - 0.5) * spread * 2), 30, 250);
    g.fillStyle = `rgba(${v},${v},${v},0.32)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 4 + Math.random() * 14);
  }
  _canvasCache[key] = c;
  return c;
}

function getSignCanvas(title, subtitle = '', bg = '#0d2034', accent = '#d8b264') {
  const key = `sign_${title}_${subtitle}_${bg}`;
  if (_canvasCache[key]) return _canvasCache[key];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 144);
  g.strokeStyle = accent;
  g.lineWidth = 5;
  g.strokeRect(8, 8, 496, 128);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff5dc';
  g.font = 'bold 58px Georgia, serif';
  g.fillText(title, 256, subtitle ? 56 : 74);
  if (subtitle) {
    g.fillStyle = accent;
    g.font = '600 24px Cairo, Arial, sans-serif';
    g.fillText(subtitle, 256, 108);
  }
  _canvasCache[key] = c;
  return c;
}

function makeSignMat(M, title, subtitle = '', bg = '#0d2034', accent = '#d8b264') {
  const tx = new THREE.CanvasTexture(getSignCanvas(title, subtitle, bg, accent));
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tx,
    emissive: new THREE.Color(0xffe7b3),
    emissiveMap: tx,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.1,
  });
  M.signMats.push(mat);
  return mat;
}

function makeTex(canvas, rx = 1, ry = 1) {
  const tx = new THREE.CanvasTexture(canvas);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(rx, ry);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

function createMats() {
  const plaster = makeTex(getPlasterCanvas(), 3, 3);
  const woodTx = makeTex(getWoodCanvas(), 2, 2);
  const fabricTx = makeTex(getFabricCanvas(), 6, 6);
  const travTx = makeTex(getTravertineCanvas(), 4, 4);
  const roughSoft = makeTex(getRoughnessCanvas(185, 38), 3, 3);
  const roughWood = makeTex(getRoughnessCanvas(135, 42), 2, 2);
  const roughStone = makeTex(getRoughnessCanvas(165, 48), 4, 4);
  const waterTx = makeTex(getWaterCanvas(), 8, 8);
  const seaTx = makeTex(getWaterCanvas(), 26, 14);
  const sandTx = makeTex(getSandCanvas(), 24, 12);
  const lawnTx = makeTex(getLawnCanvas(), 14, 4);

  return {
    plaster,
    woodTx,
    fabricTx,
    travTx,
    roughSoft,
    roughWood,
    roughStone,
    waterTx,
    seaTx,
    wall: mt(0xf1e9da, { map: plaster, bumpMap: plaster, bumpScale: 0.015, roughnessMap: roughSoft, roughness: 0.92 }),
    wall2: mt(0xe6dcc8, { map: plaster, bumpMap: plaster, bumpScale: 0.015, roughnessMap: roughSoft, roughness: 0.92 }),
    slab: mt(0xfaf6ee, { roughnessMap: roughSoft, roughness: 0.78 }),
    core: mt(0xe6dcc8, { map: plaster, bumpMap: plaster, bumpScale: 0.018, roughnessMap: roughSoft, roughness: 0.92 }),
    wood: mt(0xb68452, { map: woodTx, bumpMap: woodTx, bumpScale: 0.018, roughnessMap: roughWood, roughness: 0.62, metalness: 0.04 }),
    woodD: mt(0x7c5836, { map: woodTx, bumpMap: woodTx, bumpScale: 0.02, roughnessMap: roughWood, roughness: 0.66, metalness: 0.04 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x5c8aa6,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.55,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      reflectivity: 0.85,
      envMapIntensity: 1.25,
    }),
    warmRoom: mt(0xf5e2c4, { emissive: 0xffd7a3, emissiveIntensity: 0.28, roughness: 0.95 }),
    rail: mt(0x9bc0d0, { roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.38, envMapIntensity: 1.3 }),
    frame: mt(0x222c38, { roughness: 0.4, metalness: 0.48 }),
    stone: mt(0xb3ada3, { map: travTx, bumpMap: travTx, bumpScale: 0.025, roughnessMap: roughStone, roughness: 0.88 }),
    stone2: mt(0xd4cbbd, { map: travTx, bumpMap: travTx, bumpScale: 0.022, roughnessMap: roughStone, roughness: 0.86 }),
    darkrail: mt(0x28323e, { roughness: 0.45, metalness: 0.5 }),
    sand: mt(0xffffff, { map: sandTx, bumpMap: sandTx, bumpScale: 0.02, roughness: 0.95 }),
    sand2: mt(0xd4c39b, { map: sandTx, roughness: 0.78 }),
    water: mt(0x7ad4e2, {
      map: waterTx,
      bumpMap: waterTx,
      bumpScale: 0.025,
      roughness: 0.06,
      metalness: 0.14,
      emissive: 0x165e6f,
      emissiveIntensity: 0.28,
      envMapIntensity: 1.55,
    }),
    sea: mt(0x88d4de, {
      map: seaTx,
      bumpMap: seaTx,
      bumpScale: 0.035,
      roughness: 0.09,
      metalness: 0.12,
      emissive: 0x1b6d7c,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.45,
    }),
    lawn: mt(0xffffff, { map: lawnTx, bumpMap: lawnTx, bumpScale: 0.025, roughness: 0.92 }),
    leaf: mt(0x237a27, { roughness: 0.76 }),
    leaf2: mt(0x3ba834, { roughness: 0.74 }),
    flower: mt(0xe5466d, { roughness: 0.72 }),
    trunk: mt(0x6d5034, { map: woodTx, bumpMap: woodTx, bumpScale: 0.03, roughness: 0.92 }),
    pot: mt(0xb87e52, { roughness: 0.8 }),
    dark: mt(0x2a3441, { roughness: 0.55 }),
    white: mt(0xf7f4ed, { roughness: 0.65 }),
    deck: mt(0xc7a378, { map: woodTx, bumpMap: woodTx, bumpScale: 0.02, roughnessMap: roughWood, roughness: 0.7 }),
    chrome: mt(0xdde3ea, { roughness: 0.14, metalness: 0.94, envMapIntensity: 1.5 }),
    brass: mt(0xc9a662, { roughness: 0.24, metalness: 0.86, envMapIntensity: 1.4 }),
    pave: mt(0xe8dfd0, { map: travTx, bumpMap: travTx, bumpScale: 0.02, roughnessMap: roughStone, roughness: 0.86 }),
    asphalt: mt(0x2d333c, { roughness: 0.92 }),
    court: mt(0x1f6e8c, { roughness: 0.82 }),
    lampGlow: mt(0xfff2d2, { emissive: 0xffc978, emissiveIntensity: 0.35, roughness: 0.4 }),
    ledGlow: mt(0xe8d5a8, { emissive: 0xffc45c, emissiveIntensity: 0.08, roughness: 0.35 }),
    signMats: [],
  };
}

function palm(parent, M, x, z, s = 1, lean = 0.09) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  let py = 0;
  let px = 0;
  const segs = 7;
  const h = (7.4 * s) / segs;
  for (let i = 0; i < segs; i++) {
    const r0 = 0.24 * s * (1 - i * 0.06);
    const r1 = 0.19 * s * (1 - i * 0.06);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h * 1.08, 8), M.trunk);
    const tilt = -lean * (i * 0.55);
    c.position.set(px, py + h / 2, 0);
    c.rotation.z = tilt;
    c.castShadow = true;
    g.add(c);
    px += Math.sin(-tilt) * h * 0.9;
    py += Math.cos(-tilt) * h;
  }
  const top = new THREE.Group();
  top.position.set(px, py, 0);
  g.add(top);
  for (let i = 0; i < 12; i++) {
    const piv = new THREE.Group();
    piv.rotation.y = (i / 12) * Math.PI * 2 + (i % 2) * 0.15;
    top.add(piv);
    const frondLen = (3.4 + (i % 3) * 0.4) * s;
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, frondLen * 0.58, 4), i % 2 ? M.leaf : M.leaf2);
    f1.scale.set(1.15, 1, 0.14);
    f1.position.set(frondLen * 0.28, 0.32 * s, 0);
    f1.rotation.z = -1.25;
    f1.castShadow = true;
    piv.add(f1);

    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.32 * s, frondLen * 0.52, 4), i % 2 ? M.leaf2 : M.leaf);
    f2.scale.set(1.0, 1, 0.12);
    f2.position.set(frondLen * 0.65, -0.18 * s, 0);
    f2.rotation.z = -2.05;
    f2.castShadow = true;
    piv.add(f2);
  }
  parent.add(g);
  return g;
}

function bush(parent, M, x, z, s = 1, withFlowers = false) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  [
    [0, 0.42 * s, 0, 0.72 * s],
    [-0.38 * s, 0.34 * s, 0.25 * s, 0.52 * s],
    [0.36 * s, 0.32 * s, -0.22 * s, 0.5 * s],
  ].forEach(([bx0, by0, bz0, r], idx) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), idx % 2 ? M.leaf2 : M.leaf);
    m.scale.set(1.18, 0.78, 1.15);
    m.position.set(bx0, by0, bz0);
    m.castShadow = true;
    grp.add(m);
  });
  if (withFlowers) {
    for (let i = 0; i < 4; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 6, 5), M.flower);
      fl.position.set((i - 1.5) * 0.25 * s, (0.55 + (i % 2) * 0.12) * s, ((i % 2) - 0.5) * 0.35 * s);
      grp.add(fl);
    }
  }
  parent.add(grp);
}

function pergola(parent, M, cx, y, cz, w, d) {
  const hgt = 2.7;
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([a, b]) => bx(parent, 0.12, hgt, 0.12, M.woodD, cx + a * (w / 2 - 0.1), y + hgt / 2, cz + b * (d / 2 - 0.1)));
  bx(parent, w, 0.12, 0.14, M.woodD, cx, y + hgt, cz - d / 2 + 0.1);
  bx(parent, w, 0.12, 0.14, M.woodD, cx, y + hgt, cz + d / 2 - 0.1);
  const n = Math.max(5, Math.round(w / 0.48));
  for (let i = 0; i < n; i++) {
    bx(parent, 0.08, 0.08, d, M.wood, cx - w / 2 + 0.2 + (i * (w - 0.4)) / (n - 1), y + hgt + 0.1, cz);
  }
}

function sunLounger(parent, M, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  bx(g, 0.72, 0.18, 1.9, M.woodD, 0, 0.14, 0);
  bx(g, 0.66, 0.08, 1.35, M.white, 0, 0.27, 0.24);
  const back = bx(g, 0.66, 0.08, 0.58, M.white, 0, 0.42, -0.62);
  back.rotation.x = 0.52;
  parent.add(g);
}

function umbrella(parent, M, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  cyl(g, 0.04, 0.04, 2.4, 8, M.woodD, 0, 1.2, 0);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.65, 8), M.white);
  canopy.position.y = 2.45;
  canopy.castShadow = true;
  g.add(canopy);
  parent.add(g);
}

function terraceSet(parent, M, cx, y, cz, w) {
  // Compact outdoor sofa + coffee table + planter on stepped balconies
  bx(parent, Math.min(1.8, w * 0.34), 0.34, 0.75, M.stone2, cx - w * 0.18, y + 0.27, cz);
  bx(parent, Math.min(1.8, w * 0.34), 0.36, 0.16, M.white, cx - w * 0.18, y + 0.48, cz - 0.28);
  cyl(parent, 0.35, 0.35, 0.32, 10, M.wood, cx + w * 0.08, y + 0.26, cz);
  cyl(parent, 0.24, 0.18, 0.38, 8, M.pot, cx + w * 0.3, y + 0.29, cz - 0.35);
  const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6), M.leaf2);
  shrub.position.set(cx + w * 0.3, y + 0.62, cz - 0.35);
  parent.add(shrub);
}

function gardenTree(parent, M, x, z, s = 1) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  cyl(grp, 0.14 * s, 0.2 * s, 1.9 * s, 7, M.trunk, 0, 0.95 * s, 0);
  [
    [0, 2.5 * s, 0, 1.25 * s],
    [-0.65 * s, 2.2 * s, 0.45 * s, 0.92 * s],
    [0.65 * s, 2.15 * s, -0.4 * s, 0.9 * s],
    [0.1 * s, 3.15 * s, 0.1 * s, 0.85 * s],
  ].forEach(([tx, ty, tz, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), i % 2 ? M.leaf2 : M.leaf);
    m.scale.set(1.12, 0.92, 1.12);
    m.position.set(tx, ty, tz);
    m.castShadow = true;
    grp.add(m);
  });
  parent.add(grp);
}

function gardenLamp(parent, M, x, z) {
  cyl(parent, 0.05, 0.07, 0.9, 6, M.dark, x, 0.45, z, false);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), M.lampGlow);
  bulb.position.set(x, 0.96, z);
  parent.add(bulb);
}

function buildPool(parent, M, cx, cz, w, d, withIsland = false) {
  bx(parent, w + 4.4, 0.12, d + 4.4, M.deck, cx, 0.05, cz, false);
  bx(parent, w + 1.8, 0.2, d + 1.8, M.white, cx, 0.09, cz, false);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), M.water);
  pool.position.set(cx, 0.14, cz);
  parent.add(pool);
  if (withIsland) {
    bx(parent, 5.2, 0.28, 3.6, M.white, cx, 0.26, cz);
    bx(parent, 2.2, 0.42, 0.85, M.stone2, cx - 0.8, 0.5, cz);
    bx(parent, 0.9, 0.42, 0.9, M.wood, cx + 1.3, 0.5, cz);
  }
  const lz = cz + d / 2 + 1.7;
  [-w * 0.34, -w * 0.18, w * 0.18, w * 0.34].forEach((ox) => sunLounger(parent, M, cx + ox, lz, 0));
  umbrella(parent, M, cx - w * 0.26, lz + 0.3);
  umbrella(parent, M, cx + w * 0.26, lz + 0.3);
}

function buildNeighborBlock(parent, M, cx, cz, floorsCount, width, depth, stepped = true) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  const H = 3.2;
  const bd = 2.6;

  for (let f = 0; f < floorsCount; f++) {
    const y0 = f * H;
    const shrink = stepped ? f * 3.4 : 0;
    const w = Math.max(14, width - shrink);
    bx(g, w + 0.3, 0.28, depth + 0.2, M.slab, 0, y0 + H - 0.14, 0);
    bx(g, w, H - 0.28, depth, f % 2 ? M.wall : M.wall2, 0, y0 + (H - 0.28) / 2, 0);

    // Front & back glowing windows
    const cols = Math.max(3, Math.floor(w / 6.5));
    const span = w - 2.4;
    for (let i = 0; i < cols; i++) {
      const gx = -span / 2 + (cols === 1 ? 0 : (i * span) / (cols - 1));
      const gw = Math.min(3.2, span / cols - 0.8);
      bx(g, gw - 0.1, 2.2, 0.04, M.warmRoom, gx, y0 + 1.3, depth / 2 - 0.05, false);
      bx(g, gw, 2.28, 0.06, M.glass, gx, y0 + 1.3, depth / 2 + 0.03);
      bx(g, 0.06, 2.32, 0.12, M.frame, gx, y0 + 1.3, depth / 2 + 0.04, false);
      bx(g, gw - 0.1, 1.9, 0.04, M.warmRoom, gx, y0 + 1.45, -depth / 2 + 0.05, false);
      bx(g, gw, 1.98, 0.06, M.glass, gx, y0 + 1.45, -depth / 2 - 0.03);
    }

    // Balcony slab + glass balustrade + timber handrail + night LED strip
    bx(g, w - 0.8, 0.22, bd, M.slab, 0, y0, depth / 2 + bd / 2);
    bx(g, w - 0.72, 0.09, 0.1, M.ledGlow, 0, y0 - 0.02, depth / 2 + bd + 0.02, false);
    bx(g, w - 1.0, 0.04, bd - 0.2, M.deck, 0, y0 + 0.12, depth / 2 + bd / 2, false);
    bx(g, w - 0.8, 1.0, 0.05, M.rail, 0, y0 + 0.6, depth / 2 + bd - 0.06, false);
    bx(g, w - 0.8, 0.06, 0.1, M.wood, 0, y0 + 1.12, depth / 2 + bd - 0.06, false);
  }

  // Roof parapet, LED crown & pergola
  const yT = floorsCount * H;
  const topW = Math.max(14, width - (stepped ? (floorsCount - 1) * 3.4 : 0));
  bx(g, topW, 0.85, 0.3, M.slab, 0, yT + 0.42, depth / 2 - 0.15);
  bx(g, topW + 0.08, 0.11, 0.12, M.ledGlow, 0, yT + 0.82, depth / 2 + 0.02, false);
  bx(g, topW + 0.08, 0.11, 0.12, M.ledGlow, 0, yT + 0.82, -depth / 2 - 0.02, false);
  bx(g, topW, 0.85, 0.3, M.slab, 0, yT + 0.42, -depth / 2 + 0.15);
  // Vertical architectural LED accents on corners
  bx(g, 0.12, yT, 0.12, M.ledGlow, -topW / 2 + 0.2, yT / 2, depth / 2 + 0.05, false);
  bx(g, 0.12, yT, 0.12, M.ledGlow, topW / 2 - 0.2, yT / 2, depth / 2 + 0.05, false);
  pergola(g, M, 0, yT, 0, Math.min(8, topW * 0.45), Math.min(4.2, depth * 0.45));

  parent.add(g);
}

function buildBeachVilla(parent, M, cx, cz) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);

  // Private garden lawn & travertine patio
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), M.lawn);
  plot.rotation.x = -Math.PI / 2;
  plot.position.set(0, 0.02, 2);
  plot.receiveShadow = true;
  g.add(plot);
  bx(g, 16, 0.16, 11, M.pave, 0, 0.08, 0, false);

  // Ground floor (modern coastal villa facing +Z sea)
  bx(g, 12.6, 3.2, 8.6, M.wall, 0, 1.65, -0.8);
  bx(g, 13.4, 0.28, 9.6, M.slab, 0, 3.35, -0.5);
  bx(g, 13.46, 0.09, 0.1, M.ledGlow, 0, 3.35, 4.32, false);
  // Panoramic sea-facing glass wall + warm interior glow
  bx(g, 9.6, 2.55, 0.06, M.warmRoom, 0, 1.55, 3.46, false);
  bx(g, 9.8, 2.65, 0.08, M.glass, 0, 1.55, 3.55);
  [-3.2, 0, 3.2].forEach((mx) => bx(g, 0.08, 2.7, 0.16, M.frame, mx, 1.55, 3.56, false));
  // Architectural timber louvers on villa wing
  for (let k = 0; k < 5; k++) {
    bx(g, 0.12, 2.8, 0.18, M.wood, -5.8 + k * 0.22, 1.65, 3.58, false);
  }

  // Upper floor (cantilevered suite + sea-view terrace)
  bx(g, 9.8, 3.0, 6.8, M.wall2, 1.1, 4.95, -1.6);
  bx(g, 10.8, 0.26, 8.0, M.slab, 1.1, 6.55, -1.2);
  bx(g, 10.86, 0.09, 0.1, M.ledGlow, 1.1, 6.55, 2.82, false);
  bx(g, 7.6, 2.35, 0.06, M.warmRoom, 1.1, 4.85, 1.76, false);
  bx(g, 7.8, 2.45, 0.08, M.glass, 1.1, 4.85, 1.84);
  bx(g, 12.8, 0.95, 0.05, M.rail, 0, 3.95, 4.15, false);
  bx(g, 12.8, 0.06, 0.1, M.wood, 0, 4.46, 4.15, false);
  pergola(g, M, -3.5, 3.5, 0.2, 4.8, 4.6);

  // Private infinity plunge pool facing the sea
  bx(g, 10.6, 0.18, 4.8, M.deck, 0, 0.09, 7.4, false);
  const vpool = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 3.4), M.water);
  vpool.position.set(0, 0.16, 7.4);
  g.add(vpool);
  sunLounger(g, M, -5.8, 7.4, Math.PI / 2);
  sunLounger(g, M, 5.8, 7.4, -Math.PI / 2);

  // Villa garden hedges & palms
  bush(g, M, -8.5, 4.5, 0.9, true);
  bush(g, M, 8.5, 4.5, 0.9, true);
  bush(g, M, -8.2, -4.5, 0.85, false);
  bush(g, M, 8.2, -4.5, 0.85, false);
  palm(g, M, -9.8, 2.2, 0.82, 0.08);
  palm(g, M, 9.8, 2.2, 0.85, -0.08);
  gardenLamp(g, M, -6.8, 9.2);
  gardenLamp(g, M, 6.8, 9.2);

  parent.add(g);
}

function streetLamp(parent, M, x, z) {
  cyl(parent, 0.08, 0.12, 5.2, 7, M.dark, x, 2.6, z, false);
  bx(parent, 1.1, 0.1, 0.16, M.dark, x, 5.2, z, false);
  bx(parent, 0.9, 0.14, 0.24, M.lampGlow, x, 5.1, z, false);
}

function parkedCar(parent, M, x, z, rotY = 0, col = 0xd9e1e8) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const body = mt(col, { roughness: 0.32, metalness: 0.35 });
  bx(g, 4.1, 0.65, 1.8, body, 0, 0.52, 0);
  bx(g, 2.2, 0.55, 1.56, M.glass, -0.15, 1.05, 0, false);
  [
    [-1.25, -0.88],
    [1.25, -0.88],
    [-1.25, 0.88],
    [1.25, 0.88],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), M.dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    g.add(w);
  });
  bx(g, 0.08, 0.14, 1.4, M.lampGlow, 2.06, 0.58, 0, false);
  parent.add(g);
}

function addDoubleSign(parent, M, title, subtitle, w, h, x, y, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  const sm = makeSignMat(M, title, subtitle);
  bx(grp, w + 0.3, h + 0.25, 0.24, M.brass, 0, 0, 0, false);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm);
  f.position.z = 0.14;
  grp.add(f);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm);
  b.rotation.y = Math.PI;
  b.position.z = -0.14;
  grp.add(b);
  parent.add(grp);
}

function buildRoadAndGate(root, M, kind, nightLights) {
  // Coastal Main Highway at the back of the compound (z = -74)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(380, 14), M.asphalt);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, -74);
  road.receiveShadow = true;
  root.add(road);

  // Curbs & dashed lane markings
  bx(root, 380, 0.16, 0.5, M.stone2, 0, 0.08, -66.8, false);
  bx(root, 380, 0.16, 0.5, M.stone2, 0, 0.08, -81.2, false);
  for (let x = -168; x <= 168; x += 10) {
    bx(root, 4.5, 0.03, 0.25, M.white, x, 0.035, -74, false);
  }
  // Highway street lights & cars
  for (let x = -140; x <= 140; x += 28) {
    streetLamp(root, M, x, -66.2);
    streetLamp(root, M, x + 14, -81.8);
  }
  parkedCar(root, M, -48, -71, 0, 0xf2f4f7);
  parkedCar(root, M, 28, -77, Math.PI, 0x26384d);
  parkedCar(root, M, 84, -71, 0, 0xc9b48d);

  // Compound entrance driveway connecting highway -> gate -> central boulevard
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), M.asphalt);
  drive.rotation.x = -Math.PI / 2;
  drive.position.set(0, 0.025, -58);
  root.add(drive);

  // Compound perimeter wall along z = -61 with glowing pillar lanterns
  bx(root, 128, 2.1, 0.55, M.wall2, -75, 1.05, -61);
  bx(root, 128, 2.1, 0.55, M.wall2, 75, 1.05, -61);
  for (let x = -130; x <= 130; x += 14) {
    if (Math.abs(x) < 13) continue;
    bx(root, 0.9, 2.6, 0.9, M.stone, x, 1.3, -61);
    bx(root, 0.45, 0.26, 0.45, M.lampGlow, x, 2.75, -61, false);
    bush(root, M, x + 4.5, -59.5, 0.9, x % 28 === 0);
  }

  // GRAND MAIN GATE WITH BACKLIT "SHORES" SIGNBOARD (z = -61.5)
  const gate = new THREE.Group();
  gate.position.set(0, 0, -61.5);
  // Twin monumental stone/travertine towers with vertical LED strips
  bx(gate, 3.8, 8.8, 3.6, M.stone, -11.0, 4.4, 0);
  bx(gate, 3.8, 8.8, 3.6, M.stone, 11.0, 4.4, 0);
  [-9.0, 9.0, -12.9, 12.9].forEach((lx) => {
    bx(gate, 0.2, 8.2, 0.2, M.ledGlow, lx, 4.3, -1.82, false);
    bx(gate, 0.2, 8.2, 0.2, M.ledGlow, lx, 4.3, 1.82, false);
  });
  // Sweeping cantilevered canopy + gold fascia + full perimeter night LEDs
  bx(gate, 29.5, 1.6, 5.4, M.wall, 0, 8.4, 0);
  bx(gate, 30.2, 0.36, 5.8, M.brass, 0, 9.3, 0);
  bx(gate, 29.8, 0.2, 0.2, M.ledGlow, 0, 7.62, -2.72, false);
  bx(gate, 29.8, 0.2, 0.2, M.ledGlow, 0, 7.62, 2.72, false);
  bx(gate, 29.8, 0.16, 0.16, M.ledGlow, 0, 9.52, -2.85, false);
  bx(gate, 29.8, 0.16, 0.16, M.ledGlow, 0, 9.52, 2.85, false);

  // Glowing "SHORES" / "BELLA MERA" Compound Name Sign mounted on BOTH sides of the gate
  const gateTitle = kind === 'bella' ? 'BELLA MERA' : 'SHORES';
  addDoubleSign(gate, M, gateTitle, 'EL AMAR · NORTH COAST', 14.2, 3.8, 0, 11.4, 0, 0);

  // Real warm Night PointLights illuminating the gate, towers & entrance road
  [-7.5, 0, 7.5].forEach((gx) => {
    const gl = new THREE.PointLight(0xffcf7d, 0, 40, 1.4);
    gl.position.set(gx, 7.1, 0);
    gate.add(gl);
    if (nightLights) nightLights.push(gl);
  });

  // Central security guardhouse + entry/exit barrier arms
  bx(gate, 2.8, 3.1, 3.8, M.wall2, 0, 1.55, 0);
  bx(gate, 2.9, 1.35, 3.1, M.glass, 0, 2.05, 0, false);
  bx(gate, 2.4, 1.25, 2.7, M.warmRoom, 0, 1.95, 0, false);
  bx(gate, 5.8, 0.12, 0.12, M.flower, -4.8, 1.1, -0.4, false);
  bx(gate, 5.8, 0.12, 0.12, M.flower, 4.8, 1.1, 0.4, false);
  // Entrance palms & welcoming fountain roundabout inside the gate
  palm(gate, M, -15.5, -2.5, 1.18, 0.08);
  palm(gate, M, 15.5, -2.5, 1.18, -0.08);
  cyl(root, 4.8, 5.1, 0.55, 20, M.stone2, 0, 0.28, -50.5);
  cyl(root, 4.0, 4.0, 0.35, 20, M.water, 0, 0.46, -50.5, false);
  cyl(root, 1.1, 1.3, 1.4, 14, M.brass, 0, 0.85, -50.5, false);
  root.add(gate);
}

function buildServicesZone(root, M, nightLights) {
  // 1. GRAND HYPERMARKET (Prominent East flank: x = +102, z = 4 — clearly visible in 360!)
  const hyper = new THREE.Group();
  hyper.position.set(102, 0, 4);
  bx(hyper, 32, 0.14, 24, M.pave, 0, 0.07, 0, false);
  bx(hyper, 24, 6.8, 14, M.wall, 0, 3.4, -2.5);
  bx(hyper, 25.4, 0.5, 15.6, M.slab, 0, 7.0, -2.2);
  bx(hyper, 25.5, 0.18, 0.18, M.ledGlow, 0, 7.0, 5.65, false);
  bx(hyper, 25.5, 0.18, 0.18, M.ledGlow, 0, 7.0, -10.05, false);
  bx(hyper, 25.5, 0.16, 0.16, M.ledGlow, 0, 3.55, 4.65, false);
  // Glowing glass hypermarket facade & entrance canopy
  for (let i = -2; i <= 2; i++) {
    const sx = i * 4.4;
    bx(hyper, 3.7, 2.8, 0.08, M.warmRoom, sx, 1.6, 4.45, false);
    bx(hyper, 3.9, 2.9, 0.1, M.glass, sx, 1.6, 4.55);
    bx(hyper, 3.7, 2.1, 0.08, M.warmRoom, sx, 4.9, 4.45, false);
    bx(hyper, 3.9, 2.2, 0.1, M.glass, sx, 4.9, 4.55);
  }
  bx(hyper, 8.6, 0.3, 3.8, M.brass, 0, 3.35, 6.2);
  bx(hyper, 8.7, 0.14, 0.14, M.ledGlow, 0, 3.2, 8.12, false);
  // Rooftop backlit "HYPERMARKET" signboard facing both sea & road
  addDoubleSign(hyper, M, 'HYPERMARKET', 'هايبر ماركت · 24/7', 13.5, 3.4, 0, 9.1, 4.2, 0);
  // Customer parking & café umbrellas
  parkedCar(hyper, M, -9.5, 9.2, Math.PI / 2, 0xf2f4f7);
  parkedCar(hyper, M, -5.5, 9.2, Math.PI / 2, 0x2b4560);
  parkedCar(hyper, M, 5.5, 9.2, Math.PI / 2, 0xc79f62);
  parkedCar(hyper, M, 9.5, 9.2, Math.PI / 2, 0x8ea0b0);
  const hl = new THREE.PointLight(0xffe0a3, 0, 34, 1.5);
  hl.position.set(0, 6.5, 7.5);
  hyper.add(hl);
  if (nightLights) nightLights.push(hl);
  root.add(hyper);

  // 2. GRAND COMPOUND MOSQUE (Prominent West flank: x = -102, z = 4 — clearly visible in 360!)
  const mosque = new THREE.Group();
  mosque.position.set(-102, 0, 4);
  bx(mosque, 28, 0.14, 26, M.pave, 0, 0.07, 0, false);
  // Main prayer hall with LED crown & arched glowing windows
  bx(mosque, 16, 6.2, 16, M.wall, 0, 3.1, -2);
  bx(mosque, 16.6, 0.35, 16.6, M.slab, 0, 6.3, -2);
  bx(mosque, 16.7, 0.18, 0.18, M.ledGlow, 0, 6.35, 6.35, false);
  bx(mosque, 16.7, 0.18, 0.18, M.ledGlow, 0, 6.35, -10.35, false);
  // Gleaming white dome + gold drum + crescent spire
  cyl(mosque, 5.6, 5.8, 1.1, 20, M.wall2, 0, 6.95, -2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.3, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.white);
  dome.position.set(0, 7.45, -2);
  dome.castShadow = true;
  mosque.add(dome);
  cyl(mosque, 0.12, 0.18, 2.2, 8, M.brass, 0, 13.6, -2, false);
  // Tall illuminated minaret
  cyl(mosque, 1.0, 1.25, 17.5, 12, M.wall2, 9.2, 8.75, -8.5);
  cyl(mosque, 1.45, 1.45, 0.45, 12, M.brass, 9.2, 14.5, -8.5, false);
  bx(mosque, 2.5, 0.22, 2.5, M.ledGlow, 9.2, 14.8, -8.5, false);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.4, 12), M.brass);
  spire.position.set(9.2, 19.2, -8.5);
  mosque.add(spire);
  // Glowing windows on front & sides
  [-4.4, 0, 4.4].forEach((wx) => {
    bx(mosque, 2.2, 3.4, 0.08, M.warmRoom, wx, 2.4, 5.95, false);
    bx(mosque, 2.3, 3.5, 0.1, M.glass, wx, 2.4, 6.05, false);
    bx(mosque, 0.08, 3.4, 2.2, M.warmRoom, 7.95, 2.4, -2 + wx, false);
    bx(mosque, 0.1, 3.5, 2.3, M.glass, 8.05, 2.4, -2 + wx, false);
  });
  // Backlit "MOSQUE" signboard at entrance courtyard
  addDoubleSign(mosque, M, 'MOSQUE', 'مسجد الكومباوند', 9.2, 2.7, 0, 7.6, 6.2, 0);
  // Landscaped courtyard palms
  palm(mosque, M, -10.5, 8.5, 1.0, 0.08);
  palm(mosque, M, 10.5, 8.5, 1.0, -0.08);
  const ml = new THREE.PointLight(0xffe0a3, 0, 34, 1.5);
  ml.position.set(0, 7.5, 6.8);
  mosque.add(ml);
  if (nightLights) nightLights.push(ml);
  root.add(mosque);

  // 3. LUXURY CLUBHOUSE & SPA (Northeast near entrance: x = +80, z = -44)
  const club = new THREE.Group();
  club.position.set(80, 0, -44);
  bx(club, 32, 0.12, 18, M.pave, 0, 0.06, 2, false);
  bx(club, 22, 5.0, 10.5, M.wall2, 0, 2.5, -1.5);
  bx(club, 24.5, 0.4, 12.2, M.slab, 0, 5.15, -1.0);
  bx(club, 24.6, 0.18, 0.18, M.ledGlow, 0, 5.15, 5.15, false);
  bx(club, 18.5, 3.5, 0.08, M.warmRoom, 0, 1.95, 3.7, false);
  bx(club, 19.0, 3.6, 0.1, M.glass, 0, 1.95, 3.8);
  addDoubleSign(club, M, 'CLUBHOUSE', 'كلوب هاوس وسبا', 11.2, 2.8, 0, 7.0, 3.8, 0);
  pergola(club, M, 0, 0.1, 6.8, 16, 5.2);
  const cpool = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 4.4), M.water);
  cpool.position.set(0, 0.18, 9.8);
  club.add(cpool);
  gardenLamp(club, M, -12, 8);
  gardenLamp(club, M, 12, 8);
  root.add(club);

  // 4. PADEL & TENNIS SPORTS COURTS (Northwest near entrance: x = -80, z = -44)
  const sports = new THREE.Group();
  sports.position.set(-80, 0, -44);
  bx(sports, 26, 0.14, 22, M.pave, 0, 0.07, 0, false);
  bx(sports, 22, 0.18, 17, M.court, 0, 0.12, 0, false);
  bx(sports, 19.6, 0.04, 0.14, M.white, 0, 0.22, -7.2, false);
  bx(sports, 19.6, 0.04, 0.14, M.white, 0, 0.22, 7.2, false);
  bx(sports, 0.14, 0.04, 14.6, M.white, -9.8, 0.22, 0, false);
  bx(sports, 0.14, 0.04, 14.6, M.white, 9.8, 0.22, 0, false);
  bx(sports, 0.08, 0.95, 14.6, M.white, 0, 0.65, 0, false);
  bx(sports, 22.2, 3.2, 0.08, M.rail, 0, 1.7, -8.6, false);
  bx(sports, 22.2, 3.2, 0.08, M.rail, 0, 1.7, 8.6, false);
  addDoubleSign(sports, M, 'PADEL CLUB', 'ملاعب بادل وتنس', 9.2, 2.4, 0, 5.2, -9.0, 0);
  [
    [-11.2, -8.8],
    [11.2, -8.8],
    [-11.2, 8.8],
    [11.2, 8.8],
  ].forEach(([fx, fz]) => {
    cyl(sports, 0.1, 0.14, 7.5, 6, M.dark, fx, 3.75, fz, false);
    bx(sports, 1.1, 0.35, 0.3, M.lampGlow, fx, 7.55, fz, false);
  });
  root.add(sports);
}

function buildYacht(parent, M, x, z, rotY = 0, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0.15, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  // Sleek white hull & pointed bow
  bx(g, 11.5, 1.4, 3.4, M.white, 0, 0.55, 0);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.2, 4), M.white);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(0.55, 1, 1.0);
  bow.position.set(7.4, 0.65, 0);
  g.add(bow);
  // Timber aft deck & tinted salon cabin
  bx(g, 3.6, 0.08, 2.9, M.deck, -3.6, 1.28, 0, false);
  bx(g, 6.2, 1.35, 2.6, M.white, 0.8, 1.85, 0);
  bx(g, 5.4, 0.72, 2.66, M.glass, 1.0, 1.9, 0, false);
  bx(g, 4.8, 0.6, 2.4, M.warmRoom, 1.0, 1.85, 0, false);
  // Flybridge & mast
  bx(g, 3.2, 0.75, 2.1, M.white, -0.2, 2.85, 0);
  cyl(g, 0.06, 0.09, 3.2, 6, M.chrome, -0.4, 4.5, 0, false);
  bx(g, 0.25, 0.25, 0.25, M.lampGlow, -0.4, 6.1, 0, false);
  parent.add(g);
  return g;
}

function addCompoundScatter(root, M) {
  // Organic InstancedMesh scatter: grass tufts, garden wildflowers & shoreline pebbles
  const dummy = new THREE.Object3D();

  // 1. Scattered grass tufts across lawns
  const tuftGeo = new THREE.ConeGeometry(0.24, 0.52, 5);
  const tuftMat = mt(0x3a9d35, { roughness: 0.82 });
  const tuftCount = 260;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < tuftCount; i++) {
    const x = (rand() - 0.5) * 210;
    const z = -54 + rand() * 106;
    const s = 0.7 + rand() * 1.1;
    dummy.position.set(x, 0.22 * s, z);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.set(s, s * (0.8 + rand() * 0.6), s);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
  }
  tufts.instanceMatrix.needsUpdate = true;
  root.add(tufts);

  // 2. Scattered wildflowers around gardens & villa lawns
  const flGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const flCount = 130;
  const flowers = new THREE.InstancedMesh(flGeo, M.flower, flCount);
  for (let i = 0; i < flCount; i++) {
    const x = (rand() - 0.5) * 190;
    const z = -22 + rand() * 72;
    const s = 0.65 + rand() * 0.9;
    dummy.position.set(x, 0.16 * s, z);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
  }
  flowers.instanceMatrix.needsUpdate = true;
  root.add(flowers);

  // 3. Scattered coastal pebbles along the sandy beach
  const pebGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const pebCount = 120;
  const pebbles = new THREE.InstancedMesh(pebGeo, M.stone2, pebCount);
  for (let i = 0; i < pebCount; i++) {
    const x = (rand() - 0.5) * 200;
    const z = 57 + rand() * 16;
    const s = 0.5 + rand() * 1.1;
    dummy.position.set(x, 0.05, z);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.scale.set(s * 1.3, s * 0.45, s);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
  }
  pebbles.instanceMatrix.needsUpdate = true;
  root.add(pebbles);
}

function buildBeachPier(root, M) {
  // Wooden beach pier extending from golden shore into the turquoise sea
  const pier = new THREE.Group();
  bx(pier, 4.4, 0.22, 30, M.deck, 0, 0.55, 92);
  bx(pier, 9.5, 0.24, 6.8, M.deck, 0, 0.58, 108);
  for (let z = 78; z <= 108; z += 4.5) {
    cyl(pier, 0.14, 0.16, 1.5, 6, M.woodD, -2.0, 0.2, z, false);
    cyl(pier, 0.14, 0.16, 1.5, 6, M.woodD, 2.0, 0.2, z, false);
    if (z % 9 === 0) {
      gardenLamp(pier, M, -2.0, z);
      gardenLamp(pier, M, 2.0, z);
    }
  }
  pergola(pier, M, 0, 0.7, 108.5, 7.2, 4.4);
  sunLounger(pier, M, -2.4, 108.5, 0);
  sunLounger(pier, M, 2.4, 108.5, 0);
  root.add(pier);
}

function environment(root, M, kind, nightLights, bobbing) {
  // Lush compound green base + golden beachfront sand + turquoise sea
  const lawnBase = new THREE.Mesh(new THREE.PlaneGeometry(380, 148), M.lawn);
  lawnBase.rotation.x = -Math.PI / 2;
  lawnBase.position.set(0, -0.02, -16);
  lawnBase.receiveShadow = true;
  root.add(lawnBase);

  buildRoadAndGate(root, M, kind, nightLights);
  buildServicesZone(root, M, nightLights);
  buildBeachPier(root, M);
  addCompoundScatter(root, M);

  // Luxury white yachts anchored offshore in the Mediterranean sea
  const y1 = buildYacht(root, M, -46, 118, 0.35, 1.05);
  const y2 = buildYacht(root, M, 54, 126, -0.45, 0.95);
  if (bobbing) bobbing.push(y1, y2);

  // Golden beach strip directly in front of the villas
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(420, 28), M.sand);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, -0.015, 64);
  beach.receiveShadow = true;
  root.add(beach);

  const wet = new THREE.Mesh(new THREE.PlaneGeometry(420, 10), M.sand2);
  wet.rotation.x = -Math.PI / 2;
  wet.position.set(0, -0.012, 74);
  root.add(wet);

  // Shoreline wave foam
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(420, 2.6), mt(0xf5fafb, { transparent: true, opacity: 0.72, roughness: 0.5 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(0, -0.008, 79.2);
  root.add(foam);

  // Turquoise Mediterranean sea clearly visible behind the beachfront villas
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(820, 320), M.sea);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.04, 238);
  root.add(sea);

  // Compound stone promenades & pathways
  bx(root, 230, 0.06, 4.2, M.pave, 0, 0.01, 10.5, false);
  bx(root, 230, 0.06, 3.8, M.pave, 0, 0.01, 31.5, false);
  bx(root, 230, 0.06, 3.2, M.pave, 0, 0.01, 55.0, false);
  [-56, 0, 56].forEach((px) => {
    bx(root, 4.0, 0.06, 98, M.pave, px, 0.012, 6, false);
  });

  // Multiple compound buildings (left, right, and rear row)
  if (kind === 'shores') {
    buildNeighborBlock(root, M, -66, -2, 4, 42, 11.5, true);
    buildNeighborBlock(root, M, 66, -2, 4, 42, 11.5, true);
    buildNeighborBlock(root, M, -52, -36, 4, 38, 11, true);
    buildNeighborBlock(root, M, 0, -36, 5, 46, 11.5, true);
    buildNeighborBlock(root, M, 52, -36, 4, 38, 11, true);

    // 3 Resort Swimming Pools across the main promenade
    buildPool(root, M, 0, 20.5, 24, 8.2, true);
    buildPool(root, M, -62, 20.5, 22, 7.4, false);
    buildPool(root, M, 62, 20.5, 22, 7.4, false);

    // Front row of 5 luxury beachfront villas overlooking the sea
    [-82, -41, 0, 41, 82].forEach((vx) => buildBeachVilla(root, M, vx, 41.5));
  } else {
    buildNeighborBlock(root, M, -46, -2.5, 3, 32, 9.5, false);
    buildNeighborBlock(root, M, 46, -2.5, 3, 32, 9.5, false);
    buildNeighborBlock(root, M, -92, -2.5, 3, 30, 9.5, false);
    buildNeighborBlock(root, M, 92, -2.5, 3, 30, 9.5, false);
    buildNeighborBlock(root, M, -44, -32, 3, 32, 9.5, false);
    buildNeighborBlock(root, M, 0, -32, 3, 34, 9.5, false);
    buildNeighborBlock(root, M, 44, -32, 3, 32, 9.5, false);

    // Crystal Lagoon & flanking resort pools
    buildPool(root, M, 0, 20, 34, 7.6, true);
    buildPool(root, M, -52, 20, 22, 7.0, false);
    buildPool(root, M, 52, 20, 22, 7.0, false);

    // Front row of 5 luxury beachfront villas overlooking the sea
    [-76, -38, 0, 38, 76].forEach((vx) => buildBeachVilla(root, M, vx, 41));
  }

  // Beach umbrellas & sun loungers right on the golden sand
  [-64, -44, -22, 0, 22, 44, 64].forEach((bx0) => {
    umbrella(root, M, bx0, 64.5);
    sunLounger(root, M, bx0 - 1.5, 65.2, 0);
    sunLounger(root, M, bx0 + 1.5, 65.2, 0);
  });

  // Lush palm boulevards, leafy coastal trees, flowering shrubs & warm garden bollards
  for (let x = -96; x <= 96; x += 16) {
    palm(root, M, x, 13.2, 0.95 + (Math.abs(x) % 3) * 0.08, x % 32 === 0 ? 0.09 : -0.09);
    palm(root, M, x + 6, 29.2, 0.92, x % 32 === 0 ? -0.08 : 0.08);
    gardenLamp(root, M, x + 3, 12.2);
    gardenLamp(root, M, x - 3, 30.2);
    gardenLamp(root, M, x, 54.0);
  }

  for (let x = -88; x <= 88; x += 18) {
    gardenTree(root, M, x, -18, 1.05 + (Math.abs(x) % 2) * 0.15);
    gardenTree(root, M, x + 8, 34.5, 0.9);
  }

  // Side park groves & flowering garden hedges
  [-36, 36, -98, 98].forEach((gx) => {
    gardenTree(root, M, gx, 6, 1.15);
    gardenTree(root, M, gx, -8, 1.05);
    palm(root, M, gx, 20, 1.08, gx < 0 ? 0.1 : -0.1);
  });

  for (let i = 0; i < 36; i++) {
    const bx0 = -96 + i * 5.5;
    bush(root, M, bx0, 8.2 + (i % 2) * 0.6, 0.8 + (i % 3) * 0.14, i % 2 === 0);
    bush(root, M, bx0 + 1.8, 33.4, 0.78 + (i % 2) * 0.18, i % 3 === 0);
  }
}

/* ---------- Shores (5 floors, stepped terraces) ---------- */
function buildShores(units, M) {
  const root = new THREE.Group();
  const floors = [];
  const vols = [];
  const H = 3.2;
  const zb = -8;
  const zf = 4;
  const BD = 3.2;
  const cx0 = -3.2;
  const cx1 = 3.2;
  const ext = [
    [-28, 28],
    [-26, 28],
    [-23, 26],
    [-20, 22],
    [-15, 17],
  ];

  for (let f = 0; f < 5; f++) {
    const g = new THREE.Group();
    root.add(g);
    floors.push(g);
    const y0 = f * H;
    const [x0, x1] = ext[f];
    bx(g, x1 - x0 + 0.3, 0.3, zf - zb + 0.2, M.slab, (x0 + x1) / 2, y0 + H - 0.15, (zb + zf) / 2);
    // Warm architectural slab edge trim + Night LED strip
    bx(g, x1 - x0 + 0.34, 0.08, 0.08, M.wood, (x0 + x1) / 2, y0 + H - 0.04, zf + 0.12);
    bx(g, x1 - x0 + 0.36, 0.09, 0.1, M.ledGlow, (x0 + x1) / 2, y0 + H - 0.16, zf + 0.14, false);
    bx(g, x1 - x0 + 0.36, 0.09, 0.1, M.ledGlow, (x0 + x1) / 2, y0 + H - 0.16, zb - 0.14, false);

    const xs = [x0, (x0 + cx0) / 2, cx0, cx1, (cx1 + x1) / 2, x1];
    const ranges = [
      [xs[0], xs[1]],
      [xs[1], xs[2]],
      [xs[3], xs[4]],
      [xs[4], xs[5]],
    ];
    ranges.forEach(([a, b], i) => {
      const w = b - a;
      const cx = (a + b) / 2;
      const n = i + 1;
      const bw = w - 0.5;
      bx(g, w, H - 0.3, zf - zb, i % 2 ? M.wall : M.wall2, cx, y0 + (H - 0.3) / 2, (zb + zf) / 2);

      // Recessed window assemblies with warm interior backing
      const gw = Math.min(2.8, (w - 1.5) / 2);
      [-1, 1].forEach((s) => {
        const gx = cx + s * (gw / 2 + 0.28);
        bx(g, gw - 0.1, 2.24, 0.04, M.warmRoom, gx, y0 + 1.3, zf - 0.06, false);
        bx(g, gw, 2.32, 0.06, M.glass, gx, y0 + 1.3, zf + 0.03);
        bx(g, 0.06, 2.36, 0.14, M.frame, gx, y0 + 1.3, zf + 0.04);
        bx(g, 0.06, 2.36, 0.14, M.frame, gx - gw / 2, y0 + 1.3, zf + 0.04);
        bx(g, 0.06, 2.36, 0.14, M.frame, gx + gw / 2, y0 + 1.3, zf + 0.04);
        bx(g, gw + 0.1, 0.08, 0.14, M.frame, gx, y0 + 2.48, zf + 0.04);
        bx(g, gw + 0.1, 0.08, 0.14, M.frame, gx, y0 + 0.14, zf + 0.04);
        // Back facade windows
        bx(g, gw - 0.1, 1.95, 0.04, M.warmRoom, gx, y0 + 1.5, zb + 0.06, false);
        bx(g, gw, 2.0, 0.06, M.glass, gx, y0 + 1.5, zb - 0.03);
      });

      // Vertical architectural timber louvers
      if ((f + i) % 2 === 0) {
        const lx = a + w * 0.5 + (i % 2 ? 1 : -1) * (w * 0.35);
        for (let k = -2; k <= 2; k++) {
          bx(g, 0.12, 2.6, 0.16, M.wood, lx + k * 0.22, y0 + 1.4, zf + 0.09);
        }
      }

      // Balcony deck, wood soffit, glass balustrade & terrace furniture
      bx(g, bw, 0.24, BD, M.slab, cx, y0 - 0.02, zf + BD / 2);
      bx(g, bw + 0.04, 0.08, 0.08, M.ledGlow, cx, y0 - 0.04, zf + BD + 0.02, false);
      bx(g, bw - 0.2, 0.04, BD - 0.2, M.deck, cx, y0 + 0.11, zf + BD / 2, false);
      bx(g, bw, 1.02, 0.05, M.rail, cx, y0 + 0.62, zf + BD - 0.06);
      bx(g, 0.05, 1.02, BD - 0.1, M.rail, cx - bw / 2, y0 + 0.62, zf + BD / 2);
      bx(g, 0.05, 1.02, BD - 0.1, M.rail, cx + bw / 2, y0 + 0.62, zf + BD / 2);
      bx(g, bw, 0.06, 0.1, M.wood, cx, y0 + 1.15, zf + BD - 0.06);
      bx(g, bw, 0.07, 0.1, M.frame, cx, y0 + 0.11, zf + BD - 0.06);

      terraceSet(g, M, cx, y0, zf + BD * 0.5, bw);

      if (f === 4) pergola(g, M, cx, y0, zf + BD / 2, bw * 0.92, BD * 0.9);
      else if (f < 4 && (f * 3 + i) % 4 === 1) pergola(g, M, cx, y0, zf + BD / 2, bw * 0.8, BD * 0.8);

      const u = units.find((unit) => unit.floor === f + 1 && unit.n === n);
      const vg = new THREE.BoxGeometry(w - 0.14, H - 0.3, zf + BD - zb - 0.1);
      const vm = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ color: 0xc4a15e, transparent: true, opacity: 0, depthWrite: false }));
      vm.position.set(cx, y0 + H / 2 - 0.02, (zb + zf + BD) / 2);
      vm.userData.unit = u;
      g.add(vm);
      const eg = new THREE.LineSegments(new THREE.EdgesGeometry(vg), new THREE.LineBasicMaterial({ color: 0xc4a15e }));
      eg.visible = false;
      vm.add(eg);
      vm.userData.edges = eg;
      vols.push(vm);
    });

    // Central staircase/lobby core
    bx(g, cx1 - cx0 + 0.2, H - 0.28, zf - zb + 0.8, M.core, 0, y0 + (H - 0.28) / 2, (zb + zf) / 2 + 0.4);
    bx(g, 1.1, 2.3, 0.08, M.glass, -1.2, y0 + 1.4, zf + 0.85);
    bx(g, 1.1, 2.3, 0.08, M.glass, 1.2, y0 + 1.4, zf + 0.85);
    bx(g, 0.8, 2.6, 0.14, M.wood, 0, y0 + 1.45, zf + 0.88);
    bx(g, cx1 - cx0 + 0.2, 0.28, zf - zb + 0.8, M.slab, 0, y0 + H - 0.14, (zb + zf) / 2 + 0.4);

    if (f < 4) {
      const nx0 = ext[f + 1][0];
      const nx1 = ext[f + 1][1];
      if (nx0 > x0 + 0.1) {
        const w = nx0 - x0;
        bx(g, w, 1.0, 0.05, M.rail, x0 + w / 2, y0 + H + 0.5, zf - 0.1);
        bx(g, 0.05, 1.0, zf - zb, M.rail, x0 + 0.03, y0 + H + 0.5, (zb + zf) / 2);
        bx(g, w, 0.06, 0.1, M.wood, x0 + w / 2, y0 + H + 1.02, zf - 0.1);
        terraceSet(g, M, x0 + w / 2, y0 + H, (zb + zf) / 2, w * 0.9);
      }
      if (nx1 < x1 - 0.1) {
        const w = x1 - nx1;
        bx(g, w, 1.0, 0.05, M.rail, x1 - w / 2, y0 + H + 0.5, zf - 0.1);
        bx(g, 0.05, 1.0, zf - zb, M.rail, x1 - 0.03, y0 + H + 0.5, (zb + zf) / 2);
        bx(g, w, 0.06, 0.1, M.wood, x1 - w / 2, y0 + H + 1.02, zf - 0.1);
        terraceSet(g, M, x1 - w / 2, y0 + H, (zb + zf) / 2, w * 0.9);
      }
    }
  }

  const top = floors[4];
  const yT = 5 * H;
  const [x0, x1] = ext[4];
  bx(top, x1 - x0, 0.9, 0.3, M.slab, (x0 + x1) / 2, yT + 0.45, zf - 0.15);
  bx(top, x1 - x0, 0.9, 0.3, M.slab, (x0 + x1) / 2, yT + 0.45, zb + 0.15);
  bx(top, 0.3, 0.9, zf - zb, M.slab, x0 + 0.15, yT + 0.45, (zb + zf) / 2);
  bx(top, 0.3, 0.9, zf - zb, M.slab, x1 - 0.15, yT + 0.45, (zb + zf) / 2);
  bx(top, cx1 - cx0 + 0.2, 3.0, zf - zb + 0.8, M.core, 0, yT + 1.5, (zb + zf) / 2 + 0.4);
  pergola(top, M, -10, yT, -2, 6, 4);
  pergola(top, M, 10, yT, -2, 6, 4);
  bx(floors[0], 58, 0.2, zf - zb + 8, mt(0xf0e8d6), 0, 0.0, (zb + zf) / 2 + 3.6, false);

  return { root, floors, vols, H, size: { x: 60, y: 16, z: 20 }, center: new THREE.Vector3(0, 7, 0) };
}

/* ---------- Bella Mera chalet building (3 floors) ---------- */
function buildBella(units, M) {
  const root = new THREE.Group();
  const floors = [];
  const vols = [];
  const H = 3.3;
  const zb = -7;
  const zf = 2;
  const BD = 2.4;
  const x0 = -17;
  const x1 = 17;

  for (let f = 0; f < 3; f++) {
    const g = new THREE.Group();
    root.add(g);
    floors.push(g);
    const y0 = f * H;
    bx(g, x1 - x0 + 0.3, 0.3, zf - zb + 0.2, M.slab, 0, y0 + H - 0.15, (zb + zf) / 2);
    bx(g, x1 - x0 + 0.34, 0.09, 0.1, M.ledGlow, 0, y0 + H - 0.16, zf + 0.14, false);
    bx(g, x1 - x0 + 0.34, 0.09, 0.1, M.ledGlow, 0, y0 + H - 0.16, zb - 0.14, false);
    const xs = [-17, -9.5, -2, 2, 9.5, 17];
    const ranges = [
      [xs[0], xs[1]],
      [xs[1], xs[2]],
      [xs[3], xs[4]],
      [xs[4], xs[5]],
    ];
    ranges.forEach(([a, b], i) => {
      const w = b - a;
      const cx = (a + b) / 2;
      const n = i + 1;
      const bw = w - 0.9;
      bx(g, w, H - 0.3, zf - zb, M.wall, cx, y0 + (H - 0.3) / 2, (zb + zf) / 2);
      [-1, 1].forEach((s) => {
        const gx = cx + s * (w * 0.27);
        bx(g, 1.85, 2.3, 0.04, M.warmRoom, gx, y0 + 1.35, zf - 0.05, false);
        bx(g, 1.95, 2.38, 0.08, M.glass, gx, y0 + 1.35, zf + 0.03);
        bx(g, 0.06, 2.42, 0.14, M.frame, gx, y0 + 1.35, zf + 0.04);
        bx(g, 2.02, 0.07, 0.14, M.frame, gx, y0 + 2.54, zf + 0.04);
        bx(g, 1.95, 2.0, 0.06, M.glass, gx, y0 + 1.45, zb - 0.03);
      });
      bx(g, bw, 0.22, BD, M.slab, cx, y0 - 0.02, zf + BD / 2);
      bx(g, bw + 0.04, 0.08, 0.08, M.ledGlow, cx, y0 - 0.04, zf + BD + 0.02, false);
      bx(g, bw - 0.2, 0.04, BD - 0.2, M.deck, cx, y0 + 0.1, zf + BD / 2, false);
      bx(g, bw, 0.95, 0.05, M.darkrail, cx, y0 + 0.55, zf + BD - 0.05);
      const count = Math.round(bw / 0.35);
      for (let k = 0; k <= count; k++) {
        bx(g, 0.04, 0.95, 0.04, M.darkrail, cx - bw / 2 + (k * bw) / count, y0 + 0.55, zf + BD - 0.05, false);
      }
      bx(g, bw, 0.06, 0.1, M.wood, cx, y0 + 1.06, zf + BD - 0.05);
      bx(g, 0.5, H - 0.3, BD + 0.3, M.wall, a + 0.25, y0 + (H - 0.3) / 2, zf + BD / 2 - 0.15);
      bx(g, 0.5, H - 0.3, BD + 0.3, M.wall, b - 0.25, y0 + (H - 0.3) / 2, zf + BD / 2 - 0.15);
      bx(g, 0.95, H - 0.7, 0.16, M.stone, cx, y0 + (H - 0.3) / 2, zf + 0.08);

      terraceSet(g, M, cx, y0, zf + BD * 0.5, bw);

      const u = units.find((unit) => unit.floor === f + 1 && unit.n === n);
      const vg = new THREE.BoxGeometry(w - 0.14, H - 0.3, zf + BD - zb - 0.1);
      const vm = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ color: 0xc4a15e, transparent: true, opacity: 0, depthWrite: false }));
      vm.position.set(cx, y0 + H / 2 - 0.02, (zb + zf + BD) / 2);
      vm.userData.unit = u;
      g.add(vm);
      const eg = new THREE.LineSegments(new THREE.EdgesGeometry(vg), new THREE.LineBasicMaterial({ color: 0xc4a15e }));
      eg.visible = false;
      vm.add(eg);
      vm.userData.edges = eg;
      vols.push(vm);
    });

    bx(g, 4.4, H - 0.3, zf - zb + 0.6, M.stone, 0, y0 + (H - 0.3) / 2, (zb + zf) / 2 + 0.3);
    bx(g, 1.0, 2.2, 0.08, M.glass, -0.9, y0 + 1.3, zf + 0.62);
    bx(g, 1.0, 2.2, 0.08, M.glass, 0.9, y0 + 1.3, zf + 0.62);
    bx(g, 4.4, 0.3, zf - zb + 0.6, M.slab, 0, y0 + H - 0.15, (zb + zf) / 2 + 0.3);
  }

  const top = floors[2];
  const yT = 3 * H;
  bx(top, x1 - x0, 1.3, 0.35, M.wall, 0, yT + 0.65, zf - 0.18);
  bx(top, x1 - x0, 1.3, 0.35, M.wall, 0, yT + 0.65, zb + 0.18);
  bx(top, 0.35, 1.3, zf - zb, M.wall, x0 + 0.18, yT + 0.65, (zb + zf) / 2);
  bx(top, 0.35, 1.3, zf - zb, M.wall, x1 - 0.18, yT + 0.65, (zb + zf) / 2);
  for (let k = 0; k < 22; k++) bx(top, 0.5, 0.5, 0.06, M.glass, x0 + 1.2 + k * 1.5, yT + 0.8, zf, false);
  bx(top, 4.8, 3.0, zf - zb + 0.6, M.stone, 0, yT + 1.5, (zb + zf) / 2 + 0.3);
  pergola(top, M, -9.5, yT, -2.5, 7, 4);
  pergola(top, M, 9.5, yT, -2.5, 7, 4);
  bx(top, 5.6, 0.2, 2.4, M.slab, 0, 3.4, zf + 1.6);
  bx(floors[0], 36, 0.2, 12, mt(0xf0e8d6), 0, 0.0, -1, false);

  return { root, floors, vols, H, size: { x: 36, y: 11, z: 14 }, center: new THREE.Vector3(0, 5, 0) };
}

/* ---------- generic orbit viewer ---------- */
export class Viewer {
  constructor(el, opt = {}) {
    this.el = el;
    this.dead = false;
    this.hooks = [];
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(opt.fov || 38, 1, 0.1, 900);
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opt.maxDpr || 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = opt.exposure || 1.0;
    if (opt.shadows !== false) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    // Subtle realistic reflections for glass, chrome, marble, and water
    const pmrem = new THREE.PMREMGenerator(r);
    const roomEnv = new RoomEnvironment();
    this._envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this._envRT.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = opt.envIntensity ?? 0.55;
    }
    roomEnv.dispose();
    pmrem.dispose();

    el.appendChild(r.domElement);
    r.domElement.style.touchAction = 'none';
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotate = false;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);

    // Post-processing pipeline: Bloom + Depth of Field (desktop) + Color Grade + OutputPass
    const w0 = el.clientWidth || 300;
    const h0 = el.clientHeight || 300;
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.24, 0.45, 0.94);
    this.composer.addPass(this.bloomPass);
    this.dofEnabled = opt.dof !== false && w0 >= 640;
    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: opt.dofFocus || 28,
      aperture: opt.dofAperture || 0.000014,
      maxblur: 0.0035,
    });
    this.bokehPass.enabled = this.dofEnabled;
    this.composer.addPass(this.bokehPass);
    this.gradePass = new ShaderPass(ColorGradeShader);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(new OutputPass());

    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  setGrade(mode = 'day') {
    if (!this.gradePass || !this.bloomPass) return;
    const u = this.gradePass.uniforms;
    if (mode === 'night') {
      u.uWarmth.value = -0.03;
      u.uSaturation.value = 1.06;
      u.uContrast.value = 1.04;
      u.uVignette.value = 0.16;
      this.bloomPass.strength = 0.26;
      this.bloomPass.threshold = 0.9;
    } else if (mode === 'sunset') {
      u.uWarmth.value = 0.08;
      u.uSaturation.value = 1.06;
      u.uContrast.value = 1.03;
      u.uVignette.value = 0.12;
      this.bloomPass.strength = 0.18;
      this.bloomPass.threshold = 0.94;
    } else {
      u.uWarmth.value = 0.02;
      u.uSaturation.value = 1.03;
      u.uContrast.value = 1.02;
      u.uVignette.value = 0.08;
      this.bloomPass.strength = 0.1;
      this.bloomPass.threshold = 0.98;
    }
  }

  resize() {
    const w = this.el.clientWidth || 300;
    const h = this.el.clientHeight || 300;
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bokehPass) {
      this.bokehPass.enabled = this.dofEnabled && w >= 640;
    }
  }

  fly(pos, target, dur = 900) {
    this.tw = {
      p0: this.camera.position.clone(),
      t0: this.controls.target.clone(),
      p1: new THREE.Vector3(...pos),
      t1: new THREE.Vector3(...target),
      s: performance.now(),
      d: dur,
    };
  }

  loop() {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.el.isConnected) {
      this.dispose();
      return;
    }
    if (this.tw) {
      const k = Math.min(1, (performance.now() - this.tw.s) / this.tw.d);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.camera.position.lerpVectors(this.tw.p0, this.tw.p1, e);
      this.controls.target.lerpVectors(this.tw.t0, this.tw.t1, e);
      if (k >= 1) this.tw = null;
    }
    if (this.controls.enabled) this.controls.update();
    this.hooks.forEach((h) => h());
    if (this.bokehPass?.enabled) {
      const dist = this.controls.enabled
        ? this.camera.position.distanceTo(this.controls.target)
        : 5.5;
      this.bokehPass.uniforms.focus.value = clamp(dist, 2, 180);
    }
    if (this.composer) {
      this.composer.render();
    } else {
      this.r.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.controls.dispose();
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this._envRT) {
      this._envRT.dispose();
      this._envRT = null;
    }
    if (this.scene.background && this.scene.background.isTexture) {
      this.scene.background.dispose();
    }
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    this.r.dispose();
    this.r.domElement.remove();
  }
}

/* ---------- building viewer ---------- */
const CAMS = {
  shores: {
    def: [[82, 42, 108], [0, 6, 16]],
    front: [[0, 20, 124], [0, 7, 12]],
    aerial: [[88, 92, 92], [0, 4, 16]],
    side: [[126, 26, 26], [0, 6, 14]],
    back: [[26, 22, -108], [0, 7, -58]],
  },
  bella: {
    def: [[70, 36, 98], [0, 4, 18]],
    front: [[0, 18, 112], [0, 5, 14]],
    aerial: [[78, 82, 84], [0, 3, 18]],
    side: [[112, 22, 26], [0, 4, 16]],
    back: [[24, 20, -104], [0, 7, -58]],
  },
};

export class BuildingViewer extends Viewer {
  constructor(el, { project, units, onSelect, tip, formatTip, focusId }) {
    super(el, { fov: 36, exposure: 1.06, envIntensity: 0.7 });
    this.project = project;
    this.units = units;
    this.onSelect = onSelect;
    this.tipEl = tip;
    this.formatTip = formatTip;
    this.avail = false;
    this.cut = null;
    this.explode = 0;
    this.sel = null;
    this.hov = null;
    this.focusId = focusId || null;

    const sc = this.scene;
    this.skyRig = createSkyRig(sc, { radius: 290, sunSize: 13, moonSize: 9 });
    sc.fog = new THREE.FogExp2(0xefe9d9, 0.00145);
    this.hemiLight = new THREE.HemisphereLight(0xfff5e6, 0xa89a78, 1.15);
    sc.add(this.hemiLight);

    const sun = (this.sunLight = new THREE.DirectionalLight(0xffe9c8, 2.25));
    sun.position.set(60, 82, 54);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc2 = sun.shadow.camera;
    sc2.left = -120;
    sc2.right = 120;
    sc2.top = 100;
    sc2.bottom = -90;
    sc2.near = 10;
    sc2.far = 320;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 3.5;
    sc.add(sun);

    const mats = (this.mats = createMats());
    this.nightLights = [];
    this.bobbing = [];
    const m = (this.model = project === 'shores' ? buildShores(units, mats) : buildBella(units, mats));
    sc.add(m.root);
    environment(m.root, mats, project, this.nightLights, this.bobbing);
    this.vols = m.vols;
    this.setTimeOfDay('day');

    // Gentle animated water shimmer, drifting clouds & bobbing yachts
    this.hooks.push(() => {
      const tNow = performance.now() * 0.0012;
      mats.waterTx.offset.x = (mats.waterTx.offset.x + 0.00045) % 1;
      mats.waterTx.offset.y = (mats.waterTx.offset.y + 0.00025) % 1;
      mats.seaTx.offset.x = (mats.seaTx.offset.x + 0.0003) % 1;
      if (this.skyRig?.clouds) this.skyRig.clouds.rotation.y += 0.00018;
      this.bobbing.forEach((y, idx) => {
        y.position.y = 0.15 + Math.sin(tNow + idx * 1.8) * 0.12;
        y.rotation.z = Math.sin(tNow * 0.8 + idx) * 0.022;
      });
    });

    const c = this.controls;
    c.maxPolarAngle = Math.PI / 2 - 0.03;
    c.minDistance = 16;
    c.maxDistance = 260;
    c.enablePan = true;
    c.screenSpacePanning = false;
    this.view('def', 0);

    this.ray = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    const cv = this.r.domElement;
    cv.addEventListener('pointermove', (e) => this.onMove(e));
    cv.addEventListener('pointerleave', () => {
      this.setHover(null);
      if (this.tipEl) this.tipEl.style.display = 'none';
    });
    cv.addEventListener('pointerdown', (e) => {
      this.down = { x: e.clientX, y: e.clientY };
    });
    cv.addEventListener('pointerup', (e) => {
      if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) < 5) {
        const u = this.pick(e);
        if (u) this.select(u.id, true);
      }
      this.down = null;
    });

    if (focusId) this.select(focusId, false);
    this.paint();
  }

  view(name, dur = 900) {
    const c = CAMS[this.project][name];
    if (!c) return;
    this.fly(c[0], c[1], dur);
    if (dur === 0) {
      this.tw = null;
      this.camera.position.set(...c[0]);
      this.controls.target.set(...c[1]);
    }
  }

  visVols() {
    return this.vols.filter((v) => v.parent.visible);
  }

  pick(e) {
    const r = this.r.domElement.getBoundingClientRect();
    this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.mouse, this.camera);
    const hit = this.ray.intersectObjects(this.visVols(), false)[0];
    return hit ? hit.object.userData.unit : null;
  }

  onMove(e) {
    if (e.buttons) return;
    const u = this.pick(e);
    this.setHover(u);
    if (this.tipEl) {
      if (u) {
        const r = this.el.getBoundingClientRect();
        this.tipEl.style.display = 'block';
        this.tipEl.style.left = e.clientX - r.left + 'px';
        this.tipEl.style.top = e.clientY - r.top + 'px';
        this.tipEl.textContent = this.formatTip ? this.formatTip(u) : u.id;
      } else {
        this.tipEl.style.display = 'none';
      }
    }
  }

  setHover(u) {
    const id = u ? u.id : null;
    if (id === this.hov) return;
    this.hov = id;
    this.r.domElement.style.cursor = id ? 'pointer' : 'grab';
    this.paint();
  }

  paint() {
    this.vols.forEach((v) => {
      const u = v.userData.unit;
      if (!u) return;
      const mm = v.material;
      let op = 0;
      let col = 0xc4a15e;
      let edge = false;
      const isSel = u.id === this.sel;
      const isHov = u.id === this.hov;
      const isFocus = u.id === this.focusId && !this.sel;
      if (this.avail) {
        col = ST_COL[u.status];
        op = 0.34;
      }
      if (isFocus) {
        col = 0xc4a15e;
        op = 0.5;
        edge = true;
      }
      if (isHov) {
        col = 0xd9bf86;
        op = 0.5;
        edge = true;
      }
      if (isSel) {
        col = 0xc4a15e;
        op = 0.62;
        edge = true;
      }
      mm.color.setHex(col);
      mm.opacity = op;
      v.userData.edges.visible = edge;
    });
  }

  setAvail(b) {
    this.avail = b;
    this.paint();
  }

  setCut(n) {
    this.cut = n;
    this.model.floors.forEach((g, i) => {
      g.visible = n == null || i < n;
    });
    this.paint();
  }

  setExplode(v) {
    this.explode = v;
    this.model.floors.forEach((g, i) => {
      g.position.y = i * v * 2.6;
    });
  }

  select(id, emit) {
    this.sel = id;
    this.paint();
    const u = this.units.find((x) => x.id === id);
    if (u) {
      const v = this.vols.find((x) => x.userData.unit && x.userData.unit.id === id);
      if (v) {
        const p = new THREE.Vector3();
        v.getWorldPosition(p);
        const back = this.project === 'shores' ? 50 : 36;
        this.fly([p.x * 0.9, p.y + 9, p.z + back], [p.x, p.y - 1, p.z - 2], 900);
      }
    }
    if (emit && this.onSelect) this.onSelect(u);
  }

  setTimeOfDay(mode = 'day') {
    this.timeOfDay = mode;
    const rig = this.skyRig;
    const sc = this.scene;
    const mats = this.mats;
    if (!rig) return;

    if (mode === 'night') {
      sc.background = rig.skies.night;
      sc.fog.color.setHex(0x0f1e36);
      if ('density' in sc.fog) sc.fog.density = 0.0019;
      this.setGrade('night');
      this.hemiLight.color.setHex(0x4b6ea8);
      this.hemiLight.groundColor.setHex(0x141b28);
      this.hemiLight.intensity = 0.45;
      this.sunLight.color.setHex(0xa8c8ff);
      this.sunLight.intensity = 0.55;
      this.sunLight.position.set(-55, 65, -45);
      rig.sunGroup.visible = false;
      rig.moonGroup.visible = true;
      rig.moonGroup.position.set(-155, 105, -145);
      rig.stars.visible = true;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0x213554);
        rig.cloudMat.opacity = 0.28;
      }
      mats.warmRoom.emissiveIntensity = 1.85;
      mats.ledGlow.color.setHex(0xfff5d4);
      mats.ledGlow.emissive.setHex(0xffc95e);
      mats.ledGlow.emissiveIntensity = 3.2;
      mats.lampGlow.emissiveIntensity = 2.4;
      mats.signMats.forEach((sm) => {
        sm.emissiveIntensity = 2.4;
      });
      (this.nightLights || []).forEach((lt) => {
        lt.intensity = 6.5;
      });
      mats.water.emissive.setHex(0x1da8bf);
      mats.water.emissiveIntensity = 0.72;
      mats.sea.color.setHex(0x17324a);
      mats.sea.emissive.setHex(0x0a1c2e);
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.24;
    } else if (mode === 'sunset') {
      sc.background = rig.skies.sunset;
      sc.fog.color.setHex(0xd99e77);
      if ('density' in sc.fog) sc.fog.density = 0.0017;
      this.setGrade('sunset');
      this.hemiLight.color.setHex(0xffcca0);
      this.hemiLight.groundColor.setHex(0x635052);
      this.hemiLight.intensity = 0.85;
      this.sunLight.color.setHex(0xff9f55);
      this.sunLight.intensity = 2.1;
      this.sunLight.position.set(-72, 28, -50);
      rig.sunGroup.visible = true;
      rig.sunCore.material.color.setHex(0xffcf88);
      rig.sunGroup.position.set(-190, 42, -135);
      rig.moonGroup.visible = false;
      rig.stars.visible = false;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0xffc391);
        rig.cloudMat.opacity = 0.65;
      }
      mats.warmRoom.emissiveIntensity = 0.9;
      mats.ledGlow.color.setHex(0xffe9ba);
      mats.ledGlow.emissive.setHex(0xffbe55);
      mats.ledGlow.emissiveIntensity = 1.4;
      mats.lampGlow.emissiveIntensity = 1.25;
      mats.signMats.forEach((sm) => {
        sm.emissiveIntensity = 1.25;
      });
      (this.nightLights || []).forEach((lt) => {
        lt.intensity = 2.5;
      });
      mats.water.emissive.setHex(0x18748a);
      mats.water.emissiveIntensity = 0.42;
      mats.sea.color.setHex(0x4f8498);
      mats.sea.emissive.setHex(0x2d4354);
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.45;
    } else {
      sc.background = rig.skies.day;
      sc.fog.color.setHex(0xefe9d9);
      if ('density' in sc.fog) sc.fog.density = 0.00135;
      this.setGrade('day');
      this.hemiLight.color.setHex(0xfff5e6);
      this.hemiLight.groundColor.setHex(0xa89a78);
      this.hemiLight.intensity = 1.15;
      this.sunLight.color.setHex(0xffe9c8);
      this.sunLight.intensity = 2.25;
      this.sunLight.position.set(60, 82, 54);
      rig.sunGroup.visible = true;
      rig.sunCore.material.color.setHex(0xfff7dc);
      rig.sunGroup.position.set(-145, 130, -145);
      rig.moonGroup.visible = false;
      rig.stars.visible = false;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0xffffff);
        rig.cloudMat.opacity = 0.74;
      }
      mats.warmRoom.emissiveIntensity = 0.28;
      mats.ledGlow.color.setHex(0xe8d5a8);
      mats.ledGlow.emissive.setHex(0xffc45c);
      mats.ledGlow.emissiveIntensity = 0.08;
      mats.lampGlow.emissiveIntensity = 0.3;
      mats.signMats.forEach((sm) => {
        sm.emissiveIntensity = 0.35;
      });
      (this.nightLights || []).forEach((lt) => {
        lt.intensity = 0;
      });
      mats.water.emissive.setHex(0x165e6f);
      mats.water.emissiveIntensity = 0.28;
      mats.sea.color.setHex(0x88d4de);
      mats.sea.emissive.setHex(0x1b6d7c);
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.65;
    }
  }

  dispose() {
    this.scene.background = null;
    if (this.skyRig) this.skyRig.dispose();
    super.dispose();
  }
}

/* ============ INTERIOR ============ */
export const LAYOUT = {
  W: 9.7,
  D: 16.45,
  H: 2.85,
  rooms: [
    { id: 'terrace1', x: 0, y: 0, w: 4.3, h: 3.2, type: 'terrace' },
    { id: 'living', x: 0, y: 3.2, w: 4.3, h: 8.75, type: 'living' },
    { id: 'entry', x: 0, y: 11.95, w: 1.6, h: 1.5, type: 'entry' },
    { id: 'bath3', x: 0, y: 13.45, w: 1.6, h: 3.0, type: 'bath' },
    { id: 'kitchen', x: 1.6, y: 11.95, w: 2.7, h: 4.5, type: 'kitchen' },
    { id: 'hall', x: 4.3, y: 0, w: 1.25, h: 16.45, type: 'hall' },
    { id: 'master', x: 5.55, y: 0, w: 4.15, h: 4.6, type: 'bed' },
    { id: 'bath1', x: 5.55, y: 4.6, w: 2.15, h: 2.3, type: 'bath' },
    { id: 'terrace2', x: 7.7, y: 4.6, w: 2.0, h: 2.3, type: 'terrace' },
    { id: 'bed2', x: 5.55, y: 6.9, w: 4.15, h: 4.0, type: 'bed' },
    { id: 'bath2', x: 5.55, y: 10.9, w: 2.15, h: 2.5, type: 'bath' },
    { id: 'closet', x: 7.7, y: 10.9, w: 2.0, h: 2.5, type: 'closet' },
    { id: 'bed3', x: 5.55, y: 13.4, w: 4.15, h: 3.05, type: 'bed' },
  ],
  open: [
    { o: 'v', c: 0, a: 12.2, b: 13.2, k: 'door' },
    { o: 'h', c: 11.95, a: 0.35, b: 1.25, k: 'door' },
    { o: 'h', c: 11.95, a: 2.2, b: 3.4, k: 'door' },
    { o: 'h', c: 13.45, a: 0.4, b: 1.2, k: 'door' },
    { o: 'h', c: 3.2, a: 1.0, b: 3.4, k: 'slide' },
    { o: 'v', c: 4.3, a: 5.0, b: 7.2, k: 'door' },
    { o: 'v', c: 4.3, a: 14.0, b: 15.0, k: 'door' },
    { o: 'v', c: 5.55, a: 0.5, b: 1.4, k: 'door' },
    { o: 'h', c: 4.6, a: 5.8, b: 6.7, k: 'door' },
    { o: 'h', c: 4.6, a: 8.1, b: 9.5, k: 'slide' },
    { o: 'v', c: 5.55, a: 7.3, b: 8.2, k: 'door' },
    { o: 'h', c: 10.9, a: 8.1, b: 9.0, k: 'door' },
    { o: 'v', c: 5.55, a: 11.2, b: 12.0, k: 'door' },
    { o: 'v', c: 5.55, a: 14.2, b: 15.1, k: 'door' },
    { o: 'v', c: 0, a: 4.2, b: 7.2, k: 'win' },
    { o: 'v', c: 0, a: 8.2, b: 10.8, k: 'win' },
    { o: 'v', c: 9.7, a: 0.9, b: 3.6, k: 'win' },
    { o: 'v', c: 9.7, a: 7.4, b: 10.0, k: 'win' },
    { o: 'v', c: 9.7, a: 13.8, b: 16.0, k: 'win' },
    { o: 'h', c: 16.45, a: 6.4, b: 9.0, k: 'win' },
    { o: 'h', c: 16.45, a: 2.2, b: 3.8, k: 'win' },
  ],
  cam: {
    living: [2.15, 4.1, Math.PI],
    master: [7.6, 4.0, 0],
    bed2: [7.6, 10.2, 0],
    bed3: [7.6, 15.9, 0],
    kitchen: [3.65, 12.6, 2.35],
    bath1: [7.3, 6.5, 0.78],
    bath2: [7.3, 13.0, 0.78],
    bath3: [0.85, 14.95, Math.PI],
    terrace1: [2.15, 0.9, Math.PI],
    terrace2: [8.85, 5.15, 1.57],
    entry: [0.8, 12.2, 0],
    hall: [4.92, 15.6, 0],
    closet: [8.7, 11.3, Math.PI],
  },
};

const _tc = {};
function tileCanvas(hex, wood) {
  const k = hex + (wood ? 'w' : 't');
  if (_tc[k]) return _tc[k];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = hex;
  g.fillRect(0, 0, 256, 256);

  if (wood) {
    for (let r = 0; r < 5; r++) {
      const y = r * 51.2;
      g.fillStyle = `rgba(${r % 2 ? 48 : 0},${r % 2 ? 24 : 0},0,${0.04 + Math.random() * 0.06})`;
      g.fillRect(0, y, 256, 51.2);
      g.strokeStyle = 'rgba(42,26,12,.38)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
      const jx = ((r * 97) % 196) + 24;
      g.beginPath();
      g.moveTo(jx, y);
      g.lineTo(jx, y + 51.2);
      g.stroke();
      for (let s = 0; s < 10; s++) {
        g.strokeStyle = `rgba(60,35,10,${0.05 + Math.random() * 0.06})`;
        g.beginPath();
        const yy = y + 4 + Math.random() * 44;
        g.moveTo(0, yy);
        g.bezierCurveTo(80, yy + Math.random() * 6 - 3, 170, yy + Math.random() * 6 - 3, 256, yy);
        g.stroke();
      }
    }
  } else {
    // Subtle stone/marble veins + crisp micro-grout
    for (let i = 0; i < 1200; i++) {
      const v = Math.random() < 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${v},${v},${v},${0.02 + Math.random() * 0.025})`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5);
    }
    for (let v = 0; v < 5; v++) {
      g.strokeStyle = 'rgba(130,120,105,0.11)';
      g.lineWidth = 1.2;
      g.beginPath();
      const sy = Math.random() * 256;
      g.moveTo(0, sy);
      g.bezierCurveTo(85, sy + (Math.random() * 40 - 20), 170, sy + (Math.random() * 40 - 20), 256, sy + (Math.random() * 30 - 15));
      g.stroke();
    }
    g.strokeStyle = 'rgba(70,60,48,.18)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);
    g.beginPath();
    g.moveTo(128, 0);
    g.lineTo(128, 256);
    g.moveTo(0, 128);
    g.lineTo(256, 128);
    g.stroke();
  }
  _tc[k] = c;
  return c;
}

function floorTex(hex, wood, w, h) {
  const tx = new THREE.CanvasTexture(tileCanvas(hex, wood));
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(w / 1.2, h / 1.2);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

export class InteriorViewer extends Viewer {
  constructor(el, { layout = LAYOUT, sel, onRoom, getRoomLabel, showMarkers = true } = {}) {
    super(el, { fov: 62, shadows: true, exposure: 0.96, envIntensity: 0.5, maxDpr: 1.5 });
    this.L = layout;
    this.M = createMats();
    this.onRoom = onRoom;
    this.getRoomLabel = getRoomLabel || ((id) => id);
    this.showMarkers = showMarkers;
    this.mode = 'doll';
    this.yaw = 0;
    this.pitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.walkTime = 0;
    this.keys = {};
    this.rm = {};
    this.curRoom = null;
    this.markers = [];
    this.fade = null;

    this.hemiLight = new THREE.HemisphereLight(0xfff8ed, 0xa89878, 0.92);
    this.scene.add(this.hemiLight);

    // Warm Mediterranean sunlight streaming through the west/sea windows
    const sun = (this.sunLight = new THREE.DirectionalLight(0xfff0d4, 1.5));
    sun.position.set(-14, 15, 6);
    sun.target.position.set(5, 0, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -14;
    sc.right = 14;
    sc.top = 14;
    sc.bottom = -14;
    sc.near = 2;
    sc.far = 45;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 3.5;
    this.scene.add(sun);
    this.scene.add(sun.target);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.fl = [];
    this.walls = new THREE.Group();
    this.ceils = new THREE.Group();
    this.trimGrp = new THREE.Group();
    this.extGrp = new THREE.Group();
    this.root.add(this.walls, this.ceils, this.trimGrp, this.extGrp);

    this.roomLights = [];
    this.areaLights = [];
    this.volBeams = [];
    this.skyRig = createSkyRig(this.extGrp, { radius: 145, sunSize: 8.5, moonSize: 5.5 });

    this.build();
    this.buildExterior();
    this.buildVolumetrics();
    this.setTimeOfDay('day');
    this.applySel(sel || defaultSel());
    if (this.showMarkers) this.makeMarkers();

    this.fade = document.createElement('div');
    this.fade.style.cssText = 'position:absolute;inset:0;background:#fbf9f4;opacity:0;pointer-events:none;transition:opacity .25s;z-index:2';
    el.appendChild(this.fade);

    this.controls.target.set(this.L.W / 2, 0, this.L.D / 2);
    this.hooks.push(() => this.frame());
    this.setupInput();
    this.goDoll(true);
  }

  roomAt(x, y) {
    return this.L.rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null;
  }

  buildExterior() {
    const M = this.M;
    const g = this.extGrp;
    // Coastal ground & turquoise sea visible outside windows & terraces
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), M.sand);
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(-10, -4.5, 8);
    g.add(sand);

    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), M.sea);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(-70, -4.45, -45);
    g.add(sea);

    // Resort pool & offshore yacht visible from apartment windows & terraces
    const extPool = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 8), M.water);
    extPool.position.set(-14, -4.35, 6);
    g.add(extPool);
    bx(g, 19, 0.16, 11, M.deck, -14, -4.42, 6, false);
    const yWin = buildYacht(g, M, -42, -26, 0.6, 0.85);
    yWin.position.y = -4.35;

    // Subtle resort palm tops peeking near the windows/terraces
    [
      [-7.5, 4.5, 0.85],
      [-8.5, 11.5, 0.9],
      [15.5, 3.0, 0.85],
      [15.0, 13.0, 0.88],
      [-3.0, -7.5, 0.92],
    ].forEach(([x, z, s], i) => {
      const p = palm(g, M, x, z, s, i % 2 ? 0.08 : -0.08);
      p.position.y = -4.5;
    });

    this.hooks.push(() => {
      M.seaTx.offset.x = (M.seaTx.offset.x + 0.00025) % 1;
      M.waterTx.offset.x = (M.waterTx.offset.x + 0.00035) % 1;
      if (this.skyRig?.clouds) this.skyRig.clouds.rotation.y += 0.00014;
    });
  }

  build() {
    const L = this.L;
    const { W, D, H } = L;
    const TH = 0.1;
    const root = this.root;
    const M = this.M;

    bx(root, W + 0.55, 0.34, D + 0.55, mt(0x243144, { roughness: 0.85 }), W / 2, -0.18, D / 2);

    const skMat = mt(0xf7f4ec, { roughness: 0.65 });
    const curtainMat = mt(0xf7f3ea, {
      map: M.fabricTx,
      bumpMap: M.fabricTx,
      bumpScale: 0.015,
      roughness: 0.92,
      transparent: true,
      opacity: 0.84,
    });
    const woodDoor = mt(0x8e6945, { map: M.woodTx, bumpMap: M.woodTx, bumpScale: 0.015, roughness: 0.48 });
    this.doorMaterial = woodDoor;
    const coveGlow = mt(0xfff1d6, { emissive: 0xffdfab, emissiveIntensity: 0.95 });

    L.rooms.forEach((r) => {
      const rm = (this.rm[r.id] = {
        room: r,
        wallMat: mt(0xf1ecdf, { map: M.plaster, bumpMap: M.plaster, bumpScale: 0.012, roughness: 0.88 }),
        floorMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.04, envMapIntensity: 1.05 }),
        grp: new THREE.Group(),
      });
      root.add(rm.grp);

      const fp = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), rm.floorMat);
      fp.rotation.x = -Math.PI / 2;
      fp.position.set(r.x + r.w / 2, 0.01, r.y + r.h / 2);
      fp.receiveShadow = true;
      fp.userData.room = r.id;
      rm.grp.add(fp);
      this.fl.push(fp);
      rm.floorMesh = fp;

      if (r.type !== 'terrace') {
        const cp = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), mt(0xfaf7f0, { roughness: 0.95 }));
        cp.rotation.x = Math.PI / 2;
        cp.position.set(r.x + r.w / 2, H, r.y + r.h / 2);
        this.ceils.add(cp);

        // Recessed ceiling cove tray in main rooms
        if (['living', 'bed'].includes(r.type)) {
          const inset = 0.65;
          bx(this.ceils, r.w - inset * 2, 0.08, 0.1, coveGlow, r.x + r.w / 2, H - 0.06, r.y + inset, false);
          bx(this.ceils, r.w - inset * 2, 0.08, 0.1, coveGlow, r.x + r.w / 2, H - 0.06, r.y + r.h - inset, false);
          bx(this.ceils, 0.1, 0.08, r.h - inset * 2, coveGlow, r.x + inset, H - 0.06, r.y + r.h / 2, false);
          bx(this.ceils, 0.1, 0.08, r.h - inset * 2, coveGlow, r.x + r.w - inset, H - 0.06, r.y + r.h / 2, false);
        }
      }

      const wg = new THREE.Group();
      wg.userData.room = r.id;
      this.walls.add(wg);
      rm.wg = wg;

      const E = [
        ['h', r.y, r.x, r.x + r.w, 1],
        ['h', r.y + r.h, r.x, r.x + r.w, -1],
        ['v', r.x, r.y, r.y + r.h, 1],
        ['v', r.x + r.w, r.y, r.y + r.h, -1],
      ];

      E.forEach(([o, c, s, e, sg]) => {
        const ops = L.open
          .filter((p) => p.o === o && Math.abs(p.c - c) < 0.06 && p.b > s && p.a < e)
          .map((p) => ({ a: Math.max(s, p.a), b: Math.min(e, p.b), k: p.k }))
          .sort((a, b) => a.a - b.a);

        if (r.type === 'terrace') {
          const mx = o === 'h' ? (s + e) / 2 : c + sg * -0.3;
          const my = o === 'h' ? c + sg * -0.3 : (s + e) / 2;
          const inside = L.rooms.some(
            (q) =>
              q !== r &&
              (o === 'h'
                ? (s + e) / 2 >= q.x && (s + e) / 2 <= q.x + q.w && my >= q.y && my <= q.y + q.h
                : mx >= q.x && mx <= q.x + q.w && (s + e) / 2 >= q.y && (s + e) / 2 <= q.y + q.h)
          );
          if (!inside) this.rail(wg, o, c, s, e, sg);
          return;
        }

        let cur = s;
        const seg = (a, b, y0, y1, m) => {
          if (b - a < 0.01) return;
          this.wallBox(wg, o, c, a, b, y0, y1, sg, TH, m || rm.wallMat);
          // Skirting baseboard on solid floor segments
          if (y0 === 0 && r.type !== 'bath') {
            this.wallBox(this.trimGrp, o, c + sg * 0.015, a, b, 0, 0.09, sg, 0.02, skMat);
          }
        };

        ops.forEach((p) => {
          seg(cur, p.a, 0, H);
          if (p.k === 'win') {
            seg(p.a, p.b, 0, 0.86);
            seg(p.a, p.b, 2.24, H);
            this.glassPane(wg, o, c, p.a, p.b, 0.86, 2.24, sg, TH);
            // Sheer curtains flanking windows
            this.curtain(this.trimGrp, o, c, p.a, p.b, sg, curtainMat);
          } else if (p.k === 'slide') {
            seg(p.a, p.b, 2.3, H);
            this.glassPane(wg, o, c, p.a, p.b, 0.02, 2.3, sg, TH);
            this.curtain(this.trimGrp, o, c, p.a, p.b, sg, curtainMat);
          } else {
            seg(p.a, p.b, 2.15, H);
            // Framed doorway trim + subtle open wooden door leaf
            this.doorTrim(wg, o, c, p.a, p.b, sg, woodDoor, M.brass);
          }
          cur = p.b;
        });
        seg(cur, e, 0, H);
      });
    });

    this.furnish();
    this.lights();
  }

  curtain(g, o, c, a, b, sg, mat) {
    const H = this.L.H - 0.14;
    const off = c + sg * 0.19;
    const rodMat = this.M.frame;
    const mid = (a + b) / 2;
    const span = b - a + 0.3;
    // Sleek dark curtain rod + pleated fabric folds on both sides
    if (o === 'h') {
      bx(g, span, 0.025, 0.025, rodMat, mid, H + 0.04, off, false);
      [-1, 1].forEach((side) => {
        const base = side < 0 ? a + 0.05 : b - 0.27;
        for (let f = 0; f < 3; f++) {
          cyl(g, 0.045, 0.055, H, 7, mat, base + f * 0.09, H / 2, off, false);
        }
      });
    } else {
      bx(g, 0.025, 0.025, span, rodMat, off, H + 0.04, mid, false);
      [-1, 1].forEach((side) => {
        const base = side < 0 ? a + 0.05 : b - 0.27;
        for (let f = 0; f < 3; f++) {
          cyl(g, 0.045, 0.055, H, 7, mat, off, H / 2, base + f * 0.09, false);
        }
      });
    }
  }

  doorTrim(g, o, c, a, b, sg, woodMat, brassMat) {
    const off = c + sg * 0.05;
    if (o === 'h') {
      bx(g, 0.06, 2.15, 0.14, woodMat, a + 0.03, 1.075, off, false);
      bx(g, 0.06, 2.15, 0.14, woodMat, b - 0.03, 1.075, off, false);
      bx(g, b - a, 0.06, 0.14, woodMat, (a + b) / 2, 2.15, off, false);
    } else {
      bx(g, 0.14, 2.15, 0.06, woodMat, off, 1.075, a + 0.03, false);
      bx(g, 0.14, 2.15, 0.06, woodMat, off, 1.075, b - 0.03, false);
      bx(g, 0.14, 0.06, b - a, woodMat, off, 2.15, (a + b) / 2, false);
    }
    // Only render door leaf on one side (sg > 0) so doorways never double-up
    if (sg > 0 && b - a < 1.35) {
      const dw = b - a - 0.08;
      const leaf = new THREE.Group();
      leaf.position.set(o === 'h' ? a + 0.04 : off, 0, o === 'h' ? off : a + 0.04);
      leaf.rotation.y = o === 'h' ? -1.28 : 1.28;
      const mesh = bx(leaf, dw, 2.1, 0.045, woodMat, dw / 2, 1.05, 0, true);
      mesh.castShadow = false;
      bx(leaf, 0.1, 0.03, 0.08, brassMat, dw - 0.1, 1.0, 0, false);
      g.add(leaf);
    }
  }

  wallBox(g, o, c, a, b, y0, y1, sg, TH, m) {
    const len = b - a;
    const h = y1 - y0;
    const cy = (y0 + y1) / 2;
    const mid = (a + b) / 2;
    const off = c + (sg * TH) / 2;
    const w = o === 'h' ? bx(g, len, h, TH, m, mid, cy, off, true) : bx(g, TH, h, len, m, off, cy, mid, true);
    w.castShadow = true;
    w.receiveShadow = true;
    return w;
  }

  glassPane(g, o, c, a, b, y0, y1, sg, TH) {
    const M = this.M;
    const len = b - a;
    const h = y1 - y0;
    const cy = (y0 + y1) / 2;
    const mid = (a + b) / 2;
    const off = c + (sg * TH) / 2;
    const gm = mt(0xe4f5fc, {
      roughness: 0.03,
      metalness: 0.08,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      envMapIntensity: 1.15,
    });
    if (o === 'h') {
      bx(g, len, h, 0.02, gm, mid, cy, off, false);
      bx(g, len + 0.04, 0.05, 0.08, M.frame, mid, y1, off, false);
      bx(g, len + 0.04, 0.05, 0.08, M.frame, mid, y0, off, false);
      bx(g, 0.05, h, 0.08, M.frame, a, cy, off, false);
      bx(g, 0.05, h, 0.08, M.frame, b, cy, off, false);
      bx(g, 0.04, h, 0.06, M.frame, mid, cy, off, false);
    } else {
      bx(g, 0.02, h, len, gm, off, cy, mid, false);
      bx(g, 0.08, 0.05, len + 0.04, M.frame, off, y1, mid, false);
      bx(g, 0.08, 0.05, len + 0.04, M.frame, off, y0, mid, false);
      bx(g, 0.08, h, 0.05, M.frame, off, cy, a, false);
      bx(g, 0.08, h, 0.05, M.frame, off, cy, b, false);
      bx(g, 0.06, h, 0.04, M.frame, off, cy, mid, false);
    }
  }

  rail(g, o, c, s, e, sg) {
    const M = this.M;
    const len = e - s;
    const mid = (s + e) / 2;
    const off = c + sg * 0.04;
    if (o === 'h') {
      bx(g, len, 1.0, 0.04, M.rail, mid, 0.5, off, false);
      bx(g, len, 0.05, 0.08, M.wood, mid, 1.02, off, false);
    } else {
      bx(g, 0.04, 1.0, len, M.rail, off, 0.5, mid, false);
      bx(g, 0.08, 0.05, len, M.wood, off, 1.02, mid, false);
    }
  }

  buildVolumetrics() {
    // Soft volumetric light shafts slanting through the living room west windows & terrace door
    const beamTx = new THREE.CanvasTexture(
      getGlowCanvas('rgba(255,244,214,0.34)', 'rgba(255,228,175,0.12)', 'rgba(255,215,150,0)')
    );
    beamTx.colorSpace = THREE.SRGBColorSpace;
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTx,
      color: 0xfff0cc,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.volBeamMat = beamMat;
    [
      [1.25, 1.4, 5.7, 2.8, 2.6, -0.45, 0],
      [1.25, 1.4, 9.5, 2.4, 2.4, -0.45, 0],
      [2.2, 1.45, 4.35, 2.5, 2.5, 0, 0.42],
    ].forEach(([x, y, z, w, h, rz, rx]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), beamMat);
      m.position.set(x, y, z);
      m.rotation.set(rx, Math.PI / 2 * (rx ? 0 : 1), rz);
      this.trimGrp.add(m);
      this.volBeams.push(m);
    });
  }

  lights() {
    const spots = {
      living: [[2.15, 5.4, 2.8], [2.15, 10.2, 2.5]],
      master: [[7.6, 2.3, 2.4]],
      bed2: [[7.6, 8.9, 2.2]],
      bed3: [[7.6, 14.9, 2.0]],
      kitchen: [[2.95, 14.2, 2.4]],
      bath1: [[6.6, 5.75, 1.9]],
      bath2: [[6.6, 12.1, 1.9]],
      bath3: [[0.8, 14.9, 1.7]],
      hall: [[4.92, 3.2, 1.4], [4.92, 12.2, 1.4]],
      entry: [[0.8, 12.7, 1.5]],
      closet: [[8.7, 12.1, 1.5]],
    };
    const spotBezel = mt(0x28303b, { roughness: 0.4, metalness: 0.6 });
    const spotDisc = mt(0xfff7e6, { emissive: 0xffe2b0, emissiveIntensity: 1.5 });
    Object.values(spots).forEach((arr) =>
      arr.forEach(([x, z, intensity]) => {
        const p = new THREE.PointLight(0xffe6c4, intensity * 0.75, 9, 1.7);
        p.position.set(x, 2.55, z);
        this.root.add(p);
        this.roomLights.push({ light: p, base: intensity * 0.75 });
        // Recessed ceiling spotlight fixture
        cyl(this.ceils, 0.09, 0.09, 0.02, 12, spotBezel, x, this.L.H - 0.015, z, false);
        cyl(this.ceils, 0.062, 0.062, 0.022, 12, spotDisc, x, this.L.H - 0.02, z, false);
      })
    );

    // Soft architectural RectAreaLights (window daylight portals + ceiling softboxes)
    const addArea = (col, intensity, w, h, x, y, z, lx, ly, lz, kind = 'win') => {
      const al = new THREE.RectAreaLight(col, intensity, w, h);
      al.position.set(x, y, z);
      al.lookAt(lx, ly, lz);
      this.root.add(al);
      this.areaLights.push({ light: al, base: intensity, kind });
    };
    // Living room west windows & terrace sliding glass daylight portals
    addArea(0xfff2dc, 1.1, 2.8, 1.3, 0.16, 1.55, 5.7, 3.2, 1.1, 5.7, 'win');
    addArea(0xfff2dc, 0.9, 2.4, 1.3, 0.16, 1.55, 9.5, 3.2, 1.1, 9.5, 'win');
    addArea(0xfff2dc, 1.0, 2.2, 2.1, 2.2, 1.2, 3.35, 2.2, 1.0, 7.5, 'win');
    // Warm ceiling softbox area lights in living, master bedroom & kitchen
    addArea(0xffe5bd, 0.55, 2.2, 1.6, 2.15, 2.78, 5.6, 2.15, 0, 5.6, 'ceil');
    addArea(0xffe5bd, 0.5, 1.8, 1.4, 7.6, 2.78, 1.6, 7.6, 0, 1.6, 'ceil');
    addArea(0xffe8c7, 0.5, 1.4, 1.8, 2.95, 2.78, 14.0, 2.95, 0, 14.0, 'ceil');
  }

  furnish() {
    const M = this.M;
    const g = (this.furn = new THREE.Group());
    this.root.add(g);
    const F = (m, x, z, w, d, y0, h, par) => bx(par || g, w, h, d, m, x, y0 + h / 2, z);
    const RB = (m, x, z, w, d, y0, h, rad = 0.045, par) =>
      rbox(par || g, w, h, d, m, x, y0 + h / 2, z, rad);
    const fab = mt(0xd8cfc0, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.014, roughness: 0.92 });
    const fab2 = mt(0x7c8e9c, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.014, roughness: 0.9 });
    const fabAccent = mt(0xb77d56, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.014, roughness: 0.88 });
    const wood = M.wood;
    const woodD = M.woodD;
    const woodL = mt(0xcfa97b, { map: M.woodTx, bumpMap: M.woodTx, bumpScale: 0.015, roughness: 0.56 });
    const white = M.white;
    const blk = mt(0x23272d, { roughness: 0.42, metalness: 0.25 });
    const gold = M.brass;
    const chrome = M.chrome;
    const navy = mt(0x24456a, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.012, roughness: 0.88 });
    const rug = mt(0xddd4c2, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.022, roughness: 0.98 });
    const rug2 = mt(0xc2cdd0, { map: M.fabricTx, bumpMap: M.fabricTx, bumpScale: 0.022, roughness: 0.98 });
    const pot = M.pot;
    const leaf = M.leaf;
    const mir = mt(0xe5eff3, { roughness: 0.04, metalness: 0.92, envMapIntensity: 1.6 });
    const lampShade = mt(0xfff5e2, { emissive: 0xffd79e, emissiveIntensity: 0.65, roughness: 0.85 });
    const coveGlow = mt(0xfff1d6, { emissive: 0xffdfab, emissiveIntensity: 0.85 });
    const contactMat = new THREE.MeshBasicMaterial({ color: 0x0e1824, transparent: true, opacity: 0.14, depthWrite: false });
    const art0 = mt(0xffffff, { map: makeTex(getArtCanvas(0), 1, 1), roughness: 0.7 });
    const art1 = mt(0xffffff, { map: makeTex(getArtCanvas(1), 1, 1), roughness: 0.7 });

    this.vanMats = {
      bath1: mt(0x7a5a3e, { roughness: 0.55 }),
      bath2: mt(0x7a5a3e, { roughness: 0.55 }),
      bath3: mt(0x7a5a3e, { roughness: 0.55 }),
    };
    this.cabMats = [];
    this.topMats = [];

    const contactShadow = (x, z, w, d) => {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), contactMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.015, z);
      g.add(s);
    };

    const plant = (x, z, s = 1) => {
      cyl(g, 0.16 * s, 0.12 * s, 0.34 * s, 10, pot, x, 0.17 * s, z);
      [
        [0, 0.48 * s, 0, 0.28 * s],
        [-0.12 * s, 0.56 * s, 0.1 * s, 0.2 * s],
        [0.12 * s, 0.54 * s, -0.08 * s, 0.22 * s],
      ].forEach(([ox, oy, oz, r], i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 7), i % 2 ? M.leaf2 : leaf);
        m.position.set(x + ox, oy, z + oz);
        m.scale.set(1, 1.25, 1);
        m.castShadow = true;
        g.add(m);
      });
    };

    const lamp = (x, y, z) => {
      cyl(g, 0.07, 0.09, 0.04, 10, gold, x, y + 0.02, z, false);
      cyl(g, 0.018, 0.02, 0.24, 8, gold, x, y + 0.14, z, false);
      cyl(g, 0.11, 0.15, 0.18, 12, lampShade, x, y + 0.31, z, false);
    };

    const wallArt = (x, y, z, w, h, rotY, artMat) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      bx(grp, w + 0.06, h + 0.06, 0.03, woodD, 0, 0, 0, false);
      bx(grp, w, h, 0.035, artMat, 0, 0, 0.005, false);
      g.add(grp);
    };

    const chair = (x, z, rotY, seatMat = fab2) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.rotation.y = rotY;
      [
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ].forEach(([lx, lz]) => cyl(grp, 0.02, 0.015, 0.43, 6, woodD, lx, 0.215, lz));
      bx(grp, 0.44, 0.06, 0.44, seatMat, 0, 0.45, 0);
      bx(grp, 0.44, 0.42, 0.06, seatMat, 0, 0.68, -0.19);
      g.add(grp);
    };

    const bed = (cx, z0, w, l, linen = white, throwM = gold) => {
      contactShadow(cx, z0 + l / 2, w + 0.28, l + 0.24);
      F(rug, cx, z0 + l * 0.62, w + 1.5, l * 0.85, 0, 0.02);
      F(woodL, cx, z0 + l / 2, w + 0.12, l, 0.08, 0.2);
      [
        [-w / 2, 0.15],
        [w / 2, 0.15],
        [-w / 2, l - 0.15],
        [w / 2, l - 0.15],
      ].forEach(([lx, lz]) => cyl(g, 0.03, 0.02, 0.08, 6, woodD, cx + lx, 0.04, z0 + lz, false));
      RB(linen, cx, z0 + l / 2 + 0.03, w, l - 0.1, 0.28, 0.24, 0.06);
      // Upholstered tufted headboard (beveled)
      RB(fab, cx, z0 + 0.08, w + 0.26, 0.12, 0.18, 1.08, 0.04);
      for (let i = -1; i <= 1; i++) {
        RB(fab, cx + i * (w * 0.3), z0 + 0.14, w * 0.28, 0.04, 0.58, 0.6, 0.02);
      }
      // Layered beveled pillows
      RB(white, cx - w / 4, z0 + 0.38, 0.56, 0.34, 0.52, 0.13, 0.05);
      RB(white, cx + w / 4, z0 + 0.38, 0.56, 0.34, 0.52, 0.13, 0.05);
      RB(throwM, cx - w / 4, z0 + 0.54, 0.38, 0.12, 0.54, 0.22, 0.04);
      RB(throwM, cx + w / 4, z0 + 0.54, 0.38, 0.12, 0.54, 0.22, 0.04);
      // Folded duvet throw
      F(throwM, cx, z0 + l * 0.72, w + 0.04, 0.58, 0.52, 0.05);
      // Nightstands + glowing lamps
      [-1, 1].forEach((s) => {
        const nx = cx + s * (w / 2 + 0.44);
        F(wood, nx, z0 + 0.3, 0.48, 0.4, 0.04, 0.42);
        lamp(nx, 0.46, z0 + 0.3);
      });
    };

    // LIVING ROOM (beveled luxury sofa & cushions)
    F(rug, 2.1, 5.2, 3.0, 2.6, 0, 0.02);
    contactShadow(0.62, 5.2, 1.1, 2.45);
    F(woodD, 0.6, 5.2, 0.92, 2.28, 0.06, 0.06);
    RB(fab, 0.62, 5.2, 0.92, 2.26, 0.12, 0.24, 0.05);
    RB(fab, 0.26, 5.2, 0.24, 2.26, 0.12, 0.72, 0.05);
    RB(fab, 0.62, 4.12, 0.94, 0.16, 0.12, 0.5, 0.04);
    RB(fab, 0.62, 6.28, 0.94, 0.16, 0.12, 0.5, 0.04);
    [-0.68, 0, 0.68].forEach((o) => RB(fab, 0.66, 5.2 + o, 0.74, 0.66, 0.36, 0.11, 0.045));
    RB(gold, 0.48, 4.55, 0.14, 0.4, 0.48, 0.38, 0.04);
    RB(navy, 0.48, 5.2, 0.14, 0.4, 0.48, 0.38, 0.04);
    RB(fabAccent, 0.48, 5.85, 0.14, 0.4, 0.48, 0.38, 0.04);

    // Round marble & brass coffee table with tray & vase
    contactShadow(1.88, 5.2, 1.0, 1.0);
    cyl(g, 0.44, 0.44, 0.03, 20, gold, 1.88, 0.04, 5.2);
    cyl(g, 0.025, 0.025, 0.34, 8, gold, 1.88, 0.21, 5.2);
    cyl(g, 0.48, 0.48, 0.04, 20, white, 1.88, 0.39, 5.2);
    cyl(g, 0.18, 0.18, 0.02, 14, woodD, 1.84, 0.42, 5.15, false);
    cyl(g, 0.05, 0.07, 0.18, 10, gold, 1.96, 0.5, 5.26, false);

    // Sculpted armchairs
    [
      [3.15, 4.15],
      [3.15, 6.25],
    ].forEach(([x, z]) => {
      contactShadow(x, z, 0.85, 0.85);
      F(fab2, x, z, 0.76, 0.76, 0.1, 0.28);
      F(fab2, x + 0.3, z, 0.16, 0.76, 0.38, 0.42);
      F(fab2, x, z - 0.32, 0.74, 0.12, 0.38, 0.22);
      F(fab2, x, z + 0.32, 0.74, 0.12, 0.38, 0.22);
    });
    plant(0.4, 3.6, 1.1);
    plant(3.9, 3.5, 1.25);

    // Lounge sectional + TV media wall + coastal art
    F(rug2, 2.95, 8.75, 2.3, 2.4, 0, 0.02);
    contactShadow(3.68, 8.75, 1.05, 2.65);
    F(fab, 3.7, 8.8, 0.92, 2.58, 0.08, 0.32);
    F(fab, 4.06, 8.8, 0.22, 2.58, 0.38, 0.44);
    F(fab, 2.92, 7.56, 2.0, 0.9, 0.08, 0.32);
    F(fab, 2.92, 7.22, 2.0, 0.22, 0.38, 0.44);
    cyl(g, 0.42, 0.42, 0.04, 18, white, 2.75, 0.36, 8.8);
    cyl(g, 0.16, 0.22, 0.32, 12, blk, 2.75, 0.18, 8.8);

    // Slatted TV wall & console
    F(wood, 0.28, 9.5, 0.42, 2.3, 0.08, 0.56);
    for (let s = -4; s <= 4; s++) {
      F(woodD, 0.12, 9.5 + s * 0.22, 0.04, 0.06, 0.65, 1.85);
    }
    F(blk, 0.18, 9.5, 0.04, 1.35, 0.98, 0.76);
    // Subtle illuminated coastal screen on TV + sculptural brass floor lamp
    F(mt(0x3a6e85, { emissive: 0x26546b, emissiveIntensity: 0.45, roughness: 0.2 }), 0.205, 9.5, 0.01, 1.26, 1.02, 0.68);
    cyl(g, 0.16, 0.18, 0.04, 14, gold, 3.85, 0.02, 7.2, false);
    cyl(g, 0.018, 0.022, 1.65, 8, gold, 3.85, 0.84, 7.2, false);
    cyl(g, 0.16, 0.2, 0.28, 14, lampShade, 3.85, 1.72, 7.2, false);
    plant(0.35, 8.1, 0.95);
    wallArt(4.18, 1.55, 8.8, 0.9, 1.15, -Math.PI / 2, art0);

    // Dining Table + Sculpted Chairs + Pendant Chandelier
    contactShadow(2.15, 10.6, 2.1, 1.15);
    F(white, 2.15, 10.6, 1.95, 0.98, 0.74, 0.05);
    [1.45, 2.85].forEach((px) => cyl(g, 0.12, 0.16, 0.74, 12, woodD, px, 0.37, 10.6));
    [1.55, 2.15, 2.75].forEach((cx) => {
      chair(cx, 9.9, 0, fab2);
      chair(cx, 11.3, Math.PI, fab2);
    });
    chair(0.95, 10.6, Math.PI / 2, fab2);
    chair(3.35, 10.6, -Math.PI / 2, fab2);
    cyl(g, 0.08, 0.11, 0.16, 10, gold, 2.15, 0.87, 10.6, false);
    // Dining linear pendant light
    cyl(this.ceils, 0.015, 0.015, 0.65, 6, blk, 1.7, 2.52, 10.6, false);
    cyl(this.ceils, 0.015, 0.015, 0.65, 6, blk, 2.6, 2.52, 10.6, false);
    bx(this.ceils, 1.3, 0.04, 0.06, gold, 2.15, 2.2, 10.6, false);
    [-0.45, 0, 0.45].forEach((ox) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lampShade);
      bulb.position.set(2.15 + ox, 2.14, 10.6);
      this.ceils.add(bulb);
    });

    // MASTER BEDROOM
    bed(7.6, 0.12, 1.92, 2.2);
    // Upholstered ottoman bench at foot of master bed
    F(fab2, 7.6, 2.62, 1.45, 0.42, 0.22, 0.24);
    [
      [6.98, 2.48],
      [8.22, 2.48],
      [6.98, 2.76],
      [8.22, 2.76],
    ].forEach(([bx0, bz0]) => cyl(g, 0.02, 0.018, 0.22, 6, gold, bx0, 0.11, bz0, false));
    F(wood, 5.95, 3.1, 0.62, 2.6, 0, 2.35);
    for (let d = 0; d < 4; d++) {
      F(gold, 6.27, 2.15 + d * 0.62, 0.02, 0.04, 1.0, 0.45);
    }
    F(fab2, 9.15, 3.05, 0.78, 0.78, 0.08, 0.34);
    F(fab2, 9.42, 3.05, 0.16, 0.78, 0.42, 0.4);
    plant(9.35, 4.2, 1.0);
    wallArt(7.6, 1.65, 0.16, 1.1, 0.85, 0, art1);

    // BEDROOM 2
    bed(7.6, 7.0, 1.62, 2.1, white, navy);
    F(wood, 5.9, 10.2, 0.6, 1.55, 0, 2.25);
    F(wood, 9.3, 9.0, 0.58, 1.35, 0.72, 0.04);
    [
      [9.05, 8.42],
      [9.05, 9.58],
    ].forEach(([x, z]) => F(woodD, x, z, 0.05, 0.05, 0, 0.72));
    chair(8.8, 9.0, Math.PI / 2, fabAccent);
    lamp(9.4, 0.76, 8.55);
    wallArt(7.6, 1.6, 7.04, 0.9, 0.75, 0, art0);

    // BEDROOM 3
    bed(7.6, 13.5, 1.42, 1.92, white, gold);
    F(wood, 6.08, 16.05, 0.6, 0.78, 0, 2.25);
    F(wood, 9.3, 14.9, 0.55, 1.15, 0.72, 0.04);
    chair(8.82, 14.9, Math.PI / 2, fab2);
    plant(9.35, 13.75, 0.85);

    // KITCHEN
    const cab = mt(0xeeeae2, { roughness: 0.42 });
    const top = mt(0xecebe7, { roughness: 0.2, envMapIntensity: 1.1 });
    this.cabMats.push(cab);
    this.topMats.push(top);

    F(cab, 1.95, 14.25, 0.6, 3.8, 0, 0.88);
    F(top, 1.93, 14.25, 0.66, 3.86, 0.88, 0.04);
    // Stainless sink & gooseneck faucet
    F(chrome, 1.95, 14.9, 0.44, 0.54, 0.91, 0.02);
    cyl(g, 0.02, 0.025, 0.24, 8, chrome, 1.75, 1.04, 14.9, false);
    // Induction hob + overhead hood
    F(blk, 1.95, 13.3, 0.48, 0.62, 0.92, 0.02);
    F(chrome, 1.86, 13.3, 0.42, 0.74, 2.05, 0.78);
    // Upper cabinets + warm under-cabinet LED strip
    F(cab, 1.84, 14.35, 0.36, 3.3, 1.55, 0.82);
    F(coveGlow, 1.82, 14.35, 0.04, 3.2, 1.52, 0.025);
    F(cab, 2.9, 15.7, 1.2, 0.6, 0, 0.88);
    F(top, 2.9, 15.7, 1.26, 0.66, 0.88, 0.04);
    // Waterfall island + bar stools + 3 brass pendant lights & espresso machine
    contactShadow(3.15, 13.55, 1.45, 0.9);
    F(cab, 3.15, 13.55, 1.32, 0.74, 0, 0.9);
    F(top, 3.15, 13.55, 1.4, 0.82, 0.9, 0.045);
    F(blk, 1.95, 15.55, 0.28, 0.26, 0.92, 0.32);
    cyl(g, 0.14, 0.09, 0.1, 12, white, 3.15, 0.99, 13.55, false);
    [-0.4, 0, 0.4].forEach((ox) => {
      cyl(this.ceils, 0.01, 0.01, 0.72, 6, blk, 3.15 + ox, 2.49, 13.55, false);
      cyl(this.ceils, 0.07, 0.1, 0.14, 12, gold, 3.15 + ox, 2.1, 13.55, false);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), lampShade);
      b.position.set(3.15 + ox, 2.04, 13.55);
      this.ceils.add(b);
    });
    [2.75, 3.55].forEach((bx0) => {
      cyl(g, 0.02, 0.025, 0.64, 8, blk, bx0, 0.32, 12.98);
      cyl(g, 0.19, 0.19, 0.06, 14, fabAccent, bx0, 0.66, 12.98);
    });
    // Built-in fridge tower
    F(mt(0xd4d8de, { roughness: 0.28, metalness: 0.65 }), 4.0, 16.02, 0.72, 0.7, 0, 2.05);

    // BATHROOMS
    const sink = (vanMat, x, z, ry) => {
      F(vanMat, x, z, 0.94, 0.48, 0.22, 0.62);
      F(white, x, z, 0.56, 0.36, 0.84, 0.08);
      cyl(g, 0.015, 0.02, 0.16, 8, chrome, x, 0.96, z + (ry ? -0.14 : 0.14), false);
      // Backlit LED mirror
      const mz = z + (ry ? -0.23 : 0.23);
      bx(g, 0.76, 0.76, 0.03, coveGlow, x, 1.5, mz, false);
      bx(g, 0.7, 0.7, 0.04, mir, x, 1.5, mz + (ry ? 0.01 : -0.01), false);
    };

    // Bath 1 (Master)
    sink(this.vanMats.bath1, 6.7, 6.6, 0);
    F(white, 5.75, 6.1, 0.38, 0.58, 0.12, 0.3);
    F(white, 5.65, 6.1, 0.18, 0.48, 0.42, 0.38);
    F(mt(0xa9c7c0, { transparent: true, opacity: 0.28, roughness: 0.04, envMapIntensity: 1.5 }), 7.15, 5.55, 0.03, 1.5, 0, 2.1);
    F(mt(0xdcd6ca), 7.42, 5.55, 0.54, 1.44, 0, 0.05);
    cyl(g, 0.12, 0.12, 0.02, 12, chrome, 7.4, 2.1, 5.55, false);

    // Bath 2
    F(white, 7.25, 12.0, 0.8, 1.95, 0.04, 0.5);
    F(mt(0xdce8eb, { roughness: 0.1 }), 7.25, 12.0, 0.64, 1.72, 0.54, 0.02);
    cyl(g, 0.025, 0.025, 0.75, 8, chrome, 7.0, 0.45, 11.02, false);
    sink(this.vanMats.bath2, 6.3, 13.05, 0);
    F(white, 5.75, 12.55, 0.38, 0.58, 0.12, 0.3);
    F(white, 5.65, 12.55, 0.18, 0.48, 0.42, 0.38);

    // Bath 3 (Guest)
    F(white, 0.8, 16.05, 0.38, 0.58, 0.12, 0.3);
    F(white, 0.8, 16.26, 0.38, 0.18, 0.42, 0.38);
    sink(this.vanMats.bath3, 0.35, 14.6, 1);

    // TERRACES
    const lounger = (x, z) => {
      F(woodL, x, z, 0.72, 1.92, 0.06, 0.22);
      F(white, x, z + 0.2, 0.64, 1.35, 0.28, 0.08);
      const bk = bx(g, 0.64, 0.08, 0.55, white, x, 0.42, z - 0.65);
      bk.rotation.x = 0.48;
    };
    lounger(1.2, 1.5);
    lounger(2.5, 1.5);
    cyl(g, 0.26, 0.22, 0.44, 12, wood, 3.3, 0.22, 1.5);
    plant(0.42, 0.5, 1.25);
    plant(3.98, 0.5, 1.25);
    plant(0.42, 2.75, 1.0);
    cyl(g, 0.32, 0.28, 0.46, 14, wood, 8.8, 0.23, 5.75);
    [
      [8.0, 5.75],
      [9.45, 5.75],
    ].forEach(([x, z]) => {
      F(fab2, x, z, 0.52, 0.52, 0.06, 0.38);
    });
    plant(9.45, 4.85, 0.9);

    // ENTRY / HALL / CLOSET
    F(wood, 0.22, 12.7, 0.36, 1.15, 0.1, 0.72);
    F(mir, 0.06, 12.7, 0.03, 0.82, 1.15, 0.95);
    plant(1.35, 12.35, 0.8);
    F(rug2, 4.92, 10.5, 0.82, 5.6, 0, 0.02);
    F(wood, 4.58, 2.2, 0.32, 0.95, 0.08, 0.72);
    wallArt(5.48, 1.6, 9.0, 0.75, 1.05, -Math.PI / 2, art1);
    F(wood, 9.48, 11.7, 0.42, 1.9, 0, 2.1);
    F(wood, 9.48, 11.7, 0.42, 1.7, 0.9, 0.03);
    F(wood, 8.4, 10.95, 0.5, 0.04, 0, 2.05);
  }

  applySel(sel) {
    this.sel = sel;
    Object.entries(this.rm).forEach(([id, rm]) => {
      const s = sel[id];
      const type = rm.room.type;
      if (['living', 'bed'].includes(type) && s) {
        const f = FLOORS.find((o) => o.id === s.floor) || FLOORS[0];
        const p = PAINTS.find((o) => o.id === s.wall) || PAINTS[0];
        this.setFloor(id, f.c, f.wood);
        rm.wallMat.color.set(p.c);
        rm.wallMat.roughness = 0.9;
      } else if (type === 'bath' && s) {
        const f = BFLOOR.find((o) => o.id === s.bfloor) || BFLOOR[0];
        const w = BWALL.find((o) => o.id === s.bwall) || BWALL[0];
        const v = VANITY.find((o) => o.id === s.vanity) || VANITY[0];
        this.setFloor(id, f.c, false);
        rm.wallMat.color.set(w.c);
        rm.wallMat.roughness = 0.3;
        if (this.vanMats[id]) this.vanMats[id].color.set(v.c);
      } else if (type === 'kitchen' && s) {
        const f = FLOORS.find((o) => o.id === s.floor) || FLOORS[0];
        this.setFloor(id, f.c, f.wood);
        rm.wallMat.color.set(0xf1ecdf);
      } else if (type === 'terrace') {
        this.setFloor(id, '#c7a982', true);
      } else if (type === 'closet') {
        this.setFloor(id, '#cfc6b6', false);
      } else {
        this.setFloor(id, '#d6cdbf', false);
        rm.wallMat.color.set(0xf1ecdf);
      }
    });

    if (sel.kitchen) {
      const c = CAB.find((o) => o.id === sel.kitchen.cab) || CAB[0];
      const tp = TOPS.find((o) => o.id === sel.kitchen.top) || TOPS[0];
      this.cabMats.forEach((m) => m.color.set(c.c));
      this.topMats.forEach((m) => m.color.set(tp.c));
    }
    if (sel.living?.door && this.doorMaterial) {
      const door = DOORS.find((o) => o.id === sel.living.door) || DOORS[0];
      this.doorMaterial.color.set(door.c);
    }
  }

  setFloor(id, hex, wood) {
    const rm = this.rm[id];
    const r = rm.room;
    if (rm.floorMat.map) rm.floorMat.map.dispose();
    const tx = floorTex(hex, wood, r.w, r.h);
    rm.floorMat.map = tx;
    rm.floorMat.bumpMap = tx;
    rm.floorMat.bumpScale = wood ? 0.018 : 0.008;
    rm.floorMat.roughnessMap = tx;
    rm.floorMat.roughness = wood ? 0.56 : 0.26;
    rm.floorMat.envMapIntensity = wood ? 0.75 : 1.15;
    rm.floorMat.color.set(0xffffff);
    rm.floorMat.needsUpdate = true;
  }

  makeMarkers() {
    this.L.rooms
      .filter((r) => !['hall', 'closet', 'entry'].includes(r.id))
      .forEach((r) => {
        const d = document.createElement('div');
        d.className = 'mk';
        const b = document.createElement('div');
        b.className = 'b';
        b.textContent = '360°';
        const span = document.createElement('span');
        span.textContent = this.getRoomLabel(r.id);
        d.appendChild(b);
        d.appendChild(span);
        d.onclick = (e) => {
          e.stopPropagation();
          this.goRoom(r.id);
        };
        d.onpointerdown = (e) => e.stopPropagation();
        this.el.appendChild(d);
        this.markers.push({ d, r, span });
      });
  }

  relabel(getRoomLabel) {
    if (getRoomLabel) this.getRoomLabel = getRoomLabel;
    this.markers.forEach((m) => {
      m.span.textContent = this.getRoomLabel(m.r.id);
    });
  }

  frame() {
    if (this.mode === 'doll') {
      const v = new THREE.Vector3();
      const w = this.el.clientWidth;
      const h = this.el.clientHeight;
      this.markers.forEach(({ d, r }) => {
        v.set(r.x + r.w / 2, 0.65, r.y + r.h / 2).project(this.camera);
        const vis = v.z < 1;
        d.style.display = vis ? 'flex' : 'none';
        d.style.left = ((v.x + 1) / 2) * w + 'px';
        d.style.top = ((1 - v.y) / 2) * h + 'px';
      });
    } else {
      const k = this.keys;
      const sp = 0.048;
      const tr = 0.025;
      if (k.ArrowLeft || k.q) this.targetYaw += tr * 1.2;
      if (k.ArrowRight || k.e) this.targetYaw -= tr * 1.2;
      let fw = 0;
      let sd = 0;
      if (k.w || k.ArrowUp) fw = 1;
      if (k.s || k.ArrowDown) fw = -1;
      if (k.a) sd = -1;
      if (k.d) sd = 1;

      if (fw || sd) {
        const p = this.camera.position;
        const fx = -Math.sin(this.yaw);
        const fz = -Math.cos(this.yaw);
        const rx = Math.cos(this.yaw);
        const rz = -Math.sin(this.yaw);
        const len = Math.hypot(fw, sd) || 1;
        const dx = ((fx * fw + rx * sd) / len) * sp;
        const dz = ((fz * fw + rz * sd) / len) * sp;
        // Axis-separated wall sliding so walking feels smooth & natural
        this.tryMove(p.x + dx, p.z);
        this.tryMove(p.x, p.z + dz);
        this.walkTime += 0.14;
      }

      if (this.tw2) {
        const k2 = Math.min(1, (performance.now() - this.tw2.s) / this.tw2.d);
        const e = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
        this.camera.position.lerpVectors(this.tw2.a, this.tw2.b, e);
        if (k2 >= 1) this.tw2 = null;
      } else {
        const bobY = fw || sd ? Math.sin(this.walkTime) * 0.016 : 0;
        this.camera.position.y += (1.6 + bobY - this.camera.position.y) * 0.18;
      }

      this.yaw += (this.targetYaw - this.yaw) * 0.25;
      this.pitch += (this.targetPitch - this.pitch) * 0.25;
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

      const rr = this.roomAt(this.camera.position.x, this.camera.position.z);
      const id = rr ? rr.id : this.curRoom;
      if (id !== this.curRoom) {
        this.curRoom = id;
        if (this.onRoom) this.onRoom(id);
      }
    }
  }

  canStep(px, pz, nx, nz) {
    const pad = 0.16;
    const from = this.roomAt(px, pz);
    const to = this.roomAt(nx, nz);
    if (!to) return false;
    // Keep away from exterior boundary walls
    if (nx < pad || nx > this.L.W - pad || nz < pad || nz > this.L.D - pad) return false;
    if (from && from !== to) {
      const ok = this.L.open.some(
        (o) =>
          o.k !== 'win' &&
          ((o.o === 'h' && pz < o.c !== nz < o.c && nx > o.a + 0.18 && nx < o.b - 0.18) ||
            (o.o === 'v' && px < o.c !== nx < o.c && nz > o.a + 0.18 && nz < o.b - 0.18))
      );
      if (!ok) return false;
    }
    return true;
  }

  tryMove(nx, nz) {
    const p = this.camera.position;
    if (this.canStep(p.x, p.z, nx, nz)) {
      p.x = nx;
      p.z = nz;
    }
  }

  setupInput() {
    const cv = this.r.domElement;
    cv.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'walk') return;
      this.drag = { x: e.clientX, y: e.clientY, yaw: this.targetYaw, pitch: this.targetPitch, mv: false };
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', (e) => {
      if (this.mode !== 'walk' || !this.drag) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      if (Math.hypot(dx, dy) > 4) this.drag.mv = true;
      const k = 0.0042 * (this.camera.fov / 62);
      this.targetYaw = this.drag.yaw + dx * k;
      this.targetPitch = clamp(this.drag.pitch + dy * k, -1.15, 1.15);
    });
    cv.addEventListener('pointerup', (e) => {
      if (this.mode !== 'walk' || !this.drag) return;
      const mv = this.drag.mv;
      this.drag = null;
      cv.style.cursor = 'grab';
      if (!mv) this.teleport(e);
    });
    cv.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'walk') return;
        e.preventDefault();
        this.camera.fov = clamp(this.camera.fov + e.deltaY * 0.03, 38, 84);
        this.camera.updateProjectionMatrix();
      },
      { passive: false }
    );
    this._kd = (e) => {
      if (this.mode !== 'walk' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
      this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
    };
    this._ku = (e) => {
      this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
    };
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
  }

  teleport(e) {
    const r = this.r.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1),
      this.camera
    );
    const h = ray.intersectObjects(this.fl, false)[0];
    if (!h) return;
    const rr = this.roomAt(h.point.x, h.point.z);
    if (!rr) return;
    this.tw2 = { a: this.camera.position.clone(), b: new THREE.Vector3(h.point.x, 1.6, h.point.z), s: performance.now(), d: 650 };
  }

  cut(low) {
    this.walls.children.forEach((w) => {
      w.scale.y = low ? 0.52 : 1;
    });
    this.ceils.visible = !low;
    this.trimGrp.visible = !low;
  }

  goDoll(first) {
    const sw = () => {
      this.mode = 'doll';
      this.cut(true);
      this.extGrp.visible = false;
      this.controls.enabled = true;
      this.camera.fov = 40;
      this.camera.updateProjectionMatrix();
      this.camera.rotation.order = 'XYZ';
      const W = this.L.W;
      const D = this.L.D;
      this.camera.position.set(W / 2 + 14, 22, D + 10);
      this.controls.target.set(W / 2, 0, D / 2);
      this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
      this.controls.minDistance = 8;
      this.controls.maxDistance = 60;
      this.controls.update();
      this.markers.forEach((m) => {
        m.d.style.display = 'flex';
      });
      this.curRoom = null;
      if (this.onRoom) this.onRoom(null);
      this.r.domElement.style.cursor = 'grab';
    };
    if (first) {
      sw();
      return;
    }
    this.fade.style.opacity = 1;
    this._fadeT = setTimeout(() => {
      if (this.dead) return;
      sw();
      this.fade.style.opacity = 0;
    }, 260);
  }

  goRoom(id) {
    const c = this.L.cam[id];
    if (!c) return;
    const sw = () => {
      if (this.mode !== 'walk') {
        this.mode = 'walk';
        this.cut(false);
        this.extGrp.visible = true;
        this.controls.enabled = false;
        this.markers.forEach((m) => {
          m.d.style.display = 'none';
        });
        this.camera.fov = 66;
        this.camera.updateProjectionMatrix();
      }
      this.tw2 = null;
      this.camera.position.set(c[0], 1.6, c[1]);
      this.yaw = c[2];
      this.targetYaw = c[2];
      this.pitch = -0.04;
      this.targetPitch = -0.04;
      this.curRoom = id;
      if (this.onRoom) this.onRoom(id);
      this.r.domElement.style.cursor = 'grab';
    };
    this.fade.style.opacity = 1;
    this._fadeT = setTimeout(() => {
      if (this.dead) return;
      sw();
      this.fade.style.opacity = 0;
    }, 260);
  }

  setTimeOfDay(mode = 'day') {
    this.timeOfDay = mode;
    const rig = this.skyRig;
    const sc = this.scene;
    if (!rig) return;

    if (mode === 'night') {
      sc.background = rig.skies.night;
      this.hemiLight.color.setHex(0x426196);
      this.hemiLight.groundColor.setHex(0x161c2a);
      this.hemiLight.intensity = 0.3;
      this.sunLight.color.setHex(0x9ec0ff);
      this.sunLight.intensity = 0.36;
      this.sunLight.position.set(-16, 12, -8);
      rig.sunGroup.visible = false;
      rig.moonGroup.visible = true;
      rig.moonGroup.position.set(-90, 26, -32);
      rig.stars.visible = true;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0x213554);
        rig.cloudMat.opacity = 0.25;
      }
      this.M.sea.color.setHex(0x132b42);
      this.M.sea.emissive.setHex(0x081726);
      this.M.sand.color.setHex(0x555b69);
      this.roomLights.forEach(({ light, base }) => {
        light.intensity = base * 1.7;
      });
      (this.areaLights || []).forEach(({ light, base, kind }) => {
        if (kind === 'win') {
          light.color.setHex(0x6d98d6);
          light.intensity = base * 0.22;
        } else {
          light.color.setHex(0xffd79e);
          light.intensity = base * 1.65;
        }
      });
      if (this.volBeamMat) {
        this.volBeamMat.color.setHex(0x88b4ff);
        this.volBeamMat.opacity = 0.04;
      }
      this.setGrade('night');
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.22;
    } else if (mode === 'sunset') {
      sc.background = rig.skies.sunset;
      this.hemiLight.color.setHex(0xffc999);
      this.hemiLight.groundColor.setHex(0x5c4a54);
      this.hemiLight.intensity = 0.68;
      this.sunLight.color.setHex(0xffa458);
      this.sunLight.intensity = 1.85;
      this.sunLight.position.set(-18, 7, -4);
      rig.sunGroup.visible = true;
      rig.sunCore.material.color.setHex(0xffcb82);
      rig.sunGroup.position.set(-105, 13, -24);
      rig.moonGroup.visible = false;
      rig.stars.visible = false;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0xffc391);
        rig.cloudMat.opacity = 0.65;
      }
      this.M.sea.color.setHex(0x4f8396);
      this.M.sea.emissive.setHex(0x2a4052);
      this.M.sand.color.setHex(0xdcb898);
      this.roomLights.forEach(({ light, base }) => {
        light.intensity = base * 1.25;
      });
      (this.areaLights || []).forEach(({ light, base, kind }) => {
        if (kind === 'win') {
          light.color.setHex(0xffb56e);
          light.intensity = base * 1.15;
        } else {
          light.color.setHex(0xffe0b2);
          light.intensity = base * 1.25;
        }
      });
      if (this.volBeamMat) {
        this.volBeamMat.color.setHex(0xffb86c);
        this.volBeamMat.opacity = 0.18;
      }
      this.setGrade('sunset');
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.4;
    } else {
      sc.background = rig.skies.day;
      this.hemiLight.color.setHex(0xfff8ed);
      this.hemiLight.groundColor.setHex(0xa89878);
      this.hemiLight.intensity = 0.92;
      this.sunLight.color.setHex(0xfff0d4);
      this.sunLight.intensity = 1.5;
      this.sunLight.position.set(-14, 15, 6);
      rig.sunGroup.visible = true;
      rig.sunCore.material.color.setHex(0xfff7dc);
      rig.sunGroup.position.set(-92, 34, -36);
      rig.moonGroup.visible = false;
      rig.stars.visible = false;
      if (rig.cloudMat) {
        rig.cloudMat.color.setHex(0xffffff);
        rig.cloudMat.opacity = 0.72;
      }
      this.M.sea.color.setHex(0x88d4de);
      this.M.sea.emissive.setHex(0x1b6d7c);
      this.M.sand.color.setHex(0xffffff);
      this.roomLights.forEach(({ light, base }) => {
        light.intensity = base;
      });
      (this.areaLights || []).forEach(({ light, base, kind }) => {
        if (kind === 'win') {
          light.color.setHex(0xfff3de);
          light.intensity = base;
        } else {
          light.color.setHex(0xffe6c2);
          light.intensity = base * 0.85;
        }
      });
      if (this.volBeamMat) {
        this.volBeamMat.color.setHex(0xfff2cf);
        this.volBeamMat.opacity = 0.1;
      }
      this.setGrade('day');
      if ('environmentIntensity' in sc) sc.environmentIntensity = 0.55;
    }
  }

  dispose() {
    clearTimeout(this._fadeT);
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    (this.markers || []).forEach((m) => m.d.remove());
    this.markers = [];
    if (this.fade) this.fade.remove();
    this.scene.background = null;
    if (this.skyRig) this.skyRig.dispose();
    super.dispose();
  }
}
