// Grown and built, not placed by hand.
//
// growTree() grows a tree by SPACE COLONIZATION (Runions et al.): a cloud of
// attraction points fills the crown, the branches grow towards the points
// nearest them, a step at a time, and a point is used up once a branch
// reaches it. The thickness comes from the pipe model (a branch is as thick as
// the branches it carries), and the whole tree is drawn with two instanced
// meshes: every branch segment is one tapered cylinder, every bunch of leaves
// (or sakura blossom) one crossed card. The leaves let light through: lit from
// behind, they glow.
//
// cityGrammar() builds a block of Cairo flats with a SHAPE GRAMMAR (a split
// grammar, the way CGA does it): a lot becomes a building, the building's
// faces become facades, a facade splits into a ground floor, floors and a
// parapet, a floor repeats into bays, and a bay becomes a window — with a
// balcony, an AC unit or shutters — and so on, down to the terminals. Each
// kind of terminal goes into one instanced mesh, so a whole city ring is a
// couple of dozen draw calls. The rules are in GRAMMAR below.
//
// pbrFromHeight() paints a height field on a canvas and turns it into a
// colour map, a normal map (a Sobel filter over the heights) and a roughness
// map, for the bark and the plaster.

import * as THREE from 'three';

// a small seeded random number generator, so the same seed grows the same tree
export function rng(seed = 1) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────────────────────────────────── PBR maps from a height field

export function pbrFromHeight(drawHeight, { size = 256, colors = ['#7a5a40', '#a8845e'], normalStrength = 2.5, roughness = [0.7, 0.95], repeat = [1, 1], seed = 7 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  drawHeight(g, size, rng(seed));
  const h = g.getImageData(0, 0, size, size).data;
  const H = (x, y) => h[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  const lo = new THREE.Color(colors[0]), hi = new THREE.Color(colors[colors.length - 1]);
  const mk = () => { const k = document.createElement('canvas'); k.width = k.height = size; return k; };
  const cm = mk(), nm = mk(), rm = mk();
  const ci = cm.getContext('2d').createImageData(size, size), ni = nm.getContext('2d').createImageData(size, size), ri = rm.getContext('2d').createImageData(size, size);
  const col = new THREE.Color();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, v = H(x, y);
    // Sobel: how the height slopes, left–right and up–down
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    let nx = -dx * normalStrength, ny = dy * normalStrength, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    ni.data[i] = (nx * 0.5 + 0.5) * 255; ni.data[i + 1] = (ny * 0.5 + 0.5) * 255; ni.data[i + 2] = (nz * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
    col.copy(lo).lerp(hi, v);
    ci.data[i] = col.r * 255; ci.data[i + 1] = col.g * 255; ci.data[i + 2] = col.b * 255; ci.data[i + 3] = 255;
    const r = roughness[1] - (roughness[1] - roughness[0]) * v; // the raised bits are a little smoother
    ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = r * 255; ri.data[i + 3] = 255;
  }
  cm.getContext('2d').putImageData(ci, 0, 0); nm.getContext('2d').putImageData(ni, 0, 0); rm.getContext('2d').putImageData(ri, 0, 0);
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
    return t;
  };
  return { map: tex(cm, true), normalMap: tex(nm, false), roughnessMap: tex(rm, false) };
}

// ───────────────────────────────────────── leaves that let the light through

// Lit from behind, a leaf (or a petal) glows: a share of the light on its far
// side comes through, tinted by its colour. And a soft wrap, so the crown isn't
// black where the light grazes it.
export function translucent(material, { transmit = 0.55, wrap = 0.35 } = {}) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uTransmit = { value: transmit };
    shader.uniforms.uWrap = { value: wrap };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTransmit;\nuniform float uWrap;');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'vec3 irradiance = dotNL * directLight.color;',
        `float dotNLraw = dot( geometryNormal, directLight.direction );
	vec3 irradiance = saturate( ( dotNLraw + uWrap ) / ( 1.0 + uWrap ) ) * directLight.color;
	reflectedLight.directDiffuse += max( - dotNLraw, 0.0 ) * uTransmit * directLight.color * material.diffuseColor;`
      )
    );
  };
  material.customProgramCacheKey = () => 'translucent-' + transmit + '-' + wrap;
  return material;
}

// ───────────────────────────────────────── trees, by space colonization

function barkMaps(color, seed) {
  const base = new THREE.Color(color);
  const dark = base.clone().multiplyScalar(0.7), light = base.clone().lerp(new THREE.Color('#e0d2bc'), 0.35);
  return pbrFromHeight((g, s, r) => {
    // long furrows up the trunk, and little cracks across them
    for (let i = 0; i < 70; i++) {
      const x = r() * s, w = 2 + r() * 6, v = Math.floor(60 + r() * 160);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= s; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 3, y);
      g.lineWidth = w; g.strokeStyle = g.fillStyle; g.stroke();
    }
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(40,40,40,${0.2 + r() * 0.3})`; g.fillRect(r() * s, r() * s, 3 + r() * 8, 1 + r() * 2); }
  }, { size: 128, colors: ['#' + dark.getHexString(), '#' + light.getHexString()], normalStrength: 3, roughness: [0.75, 1], repeat: [1, 3], seed });
}

// Cherry blossom, drawn the way it grows: clusters of five-petalled flowers on
// short stalks, each petal with the little notch at its tip, white at the
// heart shading to pink at the edge, a deep pink eye and a ring of stamens —
// and a few closed buds, darker pink. (256 px, mipmapped: it's seen close up.)
function blossomSprite(seed) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(seed);
  const petal = (x, y, a, len, wid) => {
    // a rounded petal with a notch in its tip
    g.save(); g.translate(x, y); g.rotate(a);
    const grad = g.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, '#fffafb'); grad.addColorStop(0.55, '#fde3ea'); grad.addColorStop(1, '#f5b3c6');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(len * 0.25, -wid, len * 0.85, -wid * 1.05, len, -wid * 0.32);
    g.lineTo(len * 0.86, 0); // the notch
    g.lineTo(len, wid * 0.32);
    g.bezierCurveTo(len * 0.85, wid * 1.05, len * 0.25, wid, 0, 0);
    g.fill();
    g.strokeStyle = 'rgba(214,120,150,0.25)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(len * 0.15, 0); g.lineTo(len * 0.75, 0); g.stroke(); // a faint vein
    g.restore();
  };
  const flower = (x, y, sz, tilt) => {
    const a0 = r() * Math.PI * 2, squash = 1 - tilt * 0.45;
    g.save(); g.translate(x, y); g.scale(1, squash); g.translate(-x, -y);
    for (let k = 0; k < 5; k++) petal(x, y, a0 + k * Math.PI * 2 / 5 + (r() - 0.5) * 0.15, sz, sz * 0.62);
    // the eye: deep pink, then the stamens with their pale yellow tips
    const eye = g.createRadialGradient(x, y, 0, x, y, sz * 0.32);
    eye.addColorStop(0, '#c2456e'); eye.addColorStop(1, 'rgba(232,140,170,0)');
    g.fillStyle = eye; g.beginPath(); g.arc(x, y, sz * 0.32, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 9; k++) {
      const a = r() * Math.PI * 2, l = sz * (0.22 + r() * 0.12);
      g.strokeStyle = 'rgba(200,90,120,0.7)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.fillStyle = '#f3dc9a'; g.beginPath(); g.arc(x + Math.cos(a) * l, y + Math.sin(a) * l, 1.3, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };
  // clusters of three to five flowers on short stalks, with a bud or two
  for (let cl = 0; cl < 9; cl++) {
    const cx = 40 + r() * (S - 80), cy = 40 + r() * (S - 80);
    const n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = 10 + r() * 16;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      g.strokeStyle = '#7a4a3a'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      if (r() < 0.18) { // a bud
        g.fillStyle = '#e46b92'; g.beginPath(); g.ellipse(x, y, 4, 6.5, a, 0, Math.PI * 2); g.fill();
      } else flower(x, y, 11 + r() * 6, r() * 0.6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// a sprite of a few leaves (or blossoms) on a twig, for the crossed cards
function foliageSprite(kind, seed) {
  if (kind === 'blossom') return blossomSprite(seed);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = rng(seed);
  for (let i = 0; i < 22; i++) {
    const x = 14 + r() * 100, y = 14 + r() * 100, a = r() * Math.PI * 2, s = 9 + r() * 9;
    const l = 38 + r() * 28;
    g.fillStyle = `hsl(${95 + r() * 25}, ${35 + r() * 20}%, ${l}%)`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.45, a, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// a bunch of leaves: three cards crossed through each other
function crossedCards() {
  const geos = [0, Math.PI / 3, (2 * Math.PI) / 3].map(a => { const p = new THREE.PlaneGeometry(1, 1); p.rotateY(a); return p; });
  const h = new THREE.PlaneGeometry(1, 1); h.rotateX(-Math.PI / 2); geos.push(h);
  const pos = [], uv = [], nrm = [], idx = [];
  let off = 0;
  for (const p of geos) {
    pos.push(...p.attributes.position.array); uv.push(...p.attributes.uv.array); nrm.push(...p.attributes.normal.array);
    idx.push(...p.index.array.map(i => i + off)); off += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const SHARED = {}; // geometries and sprites every tree can share
function shared(key, make) { return SHARED[key] || (SHARED[key] = make()); }

export function growTree({
  seed = 1, height = 7, crownRadius = 3, crownHeight = 4, shape = 'ellipsoid',
  attractors = 450, influence = 1.6, kill = 0.45, step = 0.3, up = 0.15,
  bark = '#7a6450', leaf = null, leafSize = 0.9, leafDensity = 1.0,
  blossom = false, tipRadius = 0.016, trunkScale = 1.0, leafMaterial = null, maxIterations = 160,
} = {}) {
  const leafGiven = !!leaf;
  if (!leaf) leaf = ['#4f8a3e', '#6a9e48', '#3f7a3a', '#86ae52'];
  const r = rng(seed);
  const t0 = performance.now();
  // ── the attraction points, filling the crown
  const cy = height - crownHeight / 2; // the middle of the crown
  const pts = [];
  while (pts.length < attractors) {
    const x = (r() * 2 - 1), y = (r() * 2 - 1), z = (r() * 2 - 1);
    if (x * x + y * y + z * z > 1) continue;
    if (shape === 'dome' && y < -0.35) continue;
    if (shape === 'sakura') {
      // a broad, soft dome that starts low; the blossom is on the outside of
      // a cherry tree, so the points crowd towards the crown's skin
      if (y < -0.45) continue;
      if (Math.hypot(x, y, z) < 0.55 && r() < 0.75) continue;
      pts.push([x * crownRadius, cy + y * crownHeight * 0.5 - Math.max(0, Math.hypot(x, z) - 0.6) * crownHeight * 0.25, z * crownRadius]); // (and droops a little at the rim)
      continue;
    }
    if (shape === 'umbrella') {
      // a wide, flat-topped spread, most of it up near the top
      if (y < -0.1 || r() > 0.35 + y * 0.9) continue;
      pts.push([x * crownRadius, cy + y * crownHeight * 0.5, z * crownRadius]);
      continue;
    }
    pts.push([x * crownRadius, cy + y * crownHeight / 2, z * crownRadius]);
  }
  const alive = new Uint8Array(pts.length).fill(1);

  // ── the nodes, and a grid to find them quickly
  const P = [], parent = [], kids = [];
  const cell = influence, grid = new Map();
  const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  function add(x, y, z, p) {
    const i = P.length / 3;
    P.push(x, y, z); parent.push(p); kids.push(0);
    if (p >= 0) kids[p]++;
    const k = key(x, y, z);
    let list = grid.get(k); if (!list) grid.set(k, list = []);
    list.push(i);
    return i;
  }
  function nearest(x, y, z, maxD) {
    let best = -1, bd = maxD * maxD;
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const list = grid.get(`${gx + a},${gy + b},${gz + c}`);
      if (!list) continue;
      for (const i of list) {
        const dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  }
  // the trunk: straight up (with a little lean) until the crown is in reach
  let last = add(0, 0, 0, -1);
  const lean = [(r() - 0.5) * 0.08, (r() - 0.5) * 0.08];
  for (let guard = 0; guard < 200; guard++) {
    const x = P[last * 3], y = P[last * 3 + 1], z = P[last * 3 + 2];
    let near = false;
    for (let i = 0; i < pts.length && !near; i++) { const p = pts[i]; if ((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2 < influence * influence) near = true; }
    if (near) break;
    last = add(x + lean[0] * step, y + step, z + lean[1] * step, last);
  }

  // ── grow: each point pulls on its nearest node; each pulled node grows a step
  const pull = new Map();
  for (let it = 0; it < maxIterations; it++) {
    pull.clear();
    let any = false;
    for (let a = 0; a < pts.length; a++) {
      if (!alive[a]) continue;
      const p = pts[a];
      const n = nearest(p[0], p[1], p[2], influence);
      if (n < 0) continue;
      const dx = p[0] - P[n * 3], dy = p[1] - P[n * 3 + 1], dz = p[2] - P[n * 3 + 2];
      const l = Math.hypot(dx, dy, dz) || 1;
      let v = pull.get(n); if (!v) pull.set(n, v = [0, 0, 0, 0]);
      v[0] += dx / l; v[1] += dy / l; v[2] += dz / l; v[3]++;
      any = true;
    }
    if (!any) break;
    for (const [n, v] of pull) {
      let dx = v[0] / v[3], dy = v[1] / v[3] + up, dz = v[2] / v[3];
      dx += (r() - 0.5) * 0.06; dz += (r() - 0.5) * 0.06; // (so two points pulling opposite ways don't stall a branch)
      const l = Math.hypot(dx, dy, dz) || 1;
      const x = P[n * 3] + dx / l * step, y = P[n * 3 + 1] + dy / l * step, z = P[n * 3 + 2] + dz / l * step;
      if (nearest(x, y, z, step * 0.3) >= 0) continue; // already grown there
      add(x, y, z, n);
    }
    // the points a branch has reached are used up
    let left = 0;
    for (let a = 0; a < pts.length; a++) {
      if (!alive[a]) continue;
      const p = pts[a];
      if (nearest(p[0], p[1], p[2], kill) >= 0) alive[a] = 0; else left++;
    }
    if (!left) break;
  }
  const N = P.length / 3;

  // ── thickness: the pipe model, from the tips back to the root
  const acc = new Float32Array(N), rad = new Float32Array(N);
  for (let i = N - 1; i >= 0; i--) {
    rad[i] = acc[i] > 0 ? Math.pow(acc[i], 1 / 2.5) : tipRadius;
    if (parent[i] >= 0) acc[parent[i]] += Math.pow(rad[i], 2.5);
  }
  // (and a trunk that can hold it all up: at least ~2.5% of the height at the foot)
  const foot = Math.max(rad[0], height * 0.025) / (rad[0] || 1);
  for (let i = 0; i < N; i++) rad[i] *= trunkScale * (1 + (foot - 1) * Math.min(1, rad[i] / (rad[0] || 1)));
  const growMs = performance.now() - t0;

  // ── the branches: one instanced tapered cylinder per segment
  const group = new THREE.Group();
  // (straight, not tapered: in the pipe model a branch only thins where it forks,
  // so a cone per segment would put a notch at every joint)
  const segGeo = shared('seg', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 7, 1, false); g.translate(0, 0.5, 0); return g; });
  const maps = barkMaps(bark, seed);
  const barkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap, roughness: 1 });
  const branches = new THREE.InstancedMesh(segGeo, barkMat, N - 1);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (let i = 1; i < N; i++) {
    const p = parent[i];
    a.set(P[p * 3], P[p * 3 + 1], P[p * 3 + 2]); b.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    const d = b.clone().sub(a), len = d.length();
    q.setFromUnitVectors(Y, d.normalize());
    const rr = Math.max(rad[i], 0.006);
    s.set(rr, len * 1.08, rr); // (a touch long, so the joints close)
    m.compose(a, q, s);
    branches.setMatrixAt(k++, m);
  }
  branches.castShadow = true; branches.receiveShadow = true;
  group.add(branches);

  // ── the leaves (or the blossom): a crossed card at every tip, and along the twigs
  const spots = [];
  for (let i = 1; i < N; i++) {
    if (kids[i] === 0) spots.push(i, i);
    else if (rad[i] < tipRadius * trunkScale * 3.2 && r() < 0.45 * leafDensity) spots.push(i);
  }
  const count = Math.floor(spots.length * Math.min(1, leafDensity));
  const cards = shared('cards', crossedCards);
  const sprite = shared(blossom ? 'blossom' : 'leaf', () => foliageSprite(blossom ? 'blossom' : 'leaf', 11));
  const leafMat = leafMaterial || translucent(new THREE.MeshStandardMaterial({ color: '#ffffff', map: sprite, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }), { transmit: blossom ? 0.7 : 0.55, wrap: 0.4 });
  const leaves = new THREE.InstancedMesh(cards, leafMat, count);
  // (blossom keeps its own pinks: the green leaf tints would muddy it)
  const cols = (blossom && !leafGiven ? ['#ffffff', '#fff0f4', '#ffe2ea', '#fbd3df'] : Array.isArray(leaf) ? leaf : [leaf]).map(c => new THREE.Color(c));
  const tint = new THREE.Color();
  const e = new THREE.Euler();
  for (let j = 0; j < count; j++) {
    const i = spots[j];
    a.set(P[i * 3] + (r() - 0.5) * step, P[i * 3 + 1] + (r() - 0.5) * step, P[i * 3 + 2] + (r() - 0.5) * step);
    e.set(r() * 0.6 - 0.3, r() * Math.PI * 2, r() * 0.6 - 0.3); q.setFromEuler(e);
    const sz = leafSize * (0.75 + r() * 0.5);
    s.set(sz, sz, sz);
    m.compose(a, q, s);
    leaves.setMatrixAt(j, m);
    tint.copy(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.85 + r() * 0.3);
    leaves.setColorAt(j, tint);
  }
  leaves.castShadow = true; leaves.receiveShadow = true;
  group.add(leaves);
  return { group, branches, leaves, stats: { nodes: N, segments: N - 1, leaves: count, growMs: Math.round(growMs), footRadius: Math.max(rad[0], 0.006) } };
}

// A cherry tree: grown by space colonisation into a sakura's shape — a short,
// sturdy trunk with a flared foot that splits low into spreading limbs, under a
// broad dome of blossom. `height` is the top of the crown.
export function makeSakura({ seed = 7, height = 4.2, spread = 1, attractors = 520, leafSize } = {}) {
  const t = growTree({
    seed, height, crownRadius: height * 0.62 * spread, crownHeight: height * 0.72, shape: 'sakura',
    attractors, influence: height * 0.36, kill: height * 0.085, step: height * 0.055, up: 0.05,
    blossom: true, bark: '#7a5a4c', leafSize: leafSize || height * 0.2, leafDensity: 1.6, trunkScale: 1.5, tipRadius: 0.012 * height / 4,
  });
  // the flared foot of the trunk, where it meets the ground
  const r0 = t.stats.footRadius || height * 0.05;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(r0 * 1.05, r0 * 1.9, height * 0.12, 10), t.branches.material);
  foot.position.y = height * 0.06; foot.castShadow = foot.receiveShadow = true;
  t.group.add(foot);
  return t;
}

// Sprays of blossom hanging down — through a pergola's slats, over a wall —
// on the same crossed cards as the trees: one instanced mesh. `spots` is a list
// of [x, y, z] (where each spray hangs from).
export function blossomSprays(spots, { seed = 5, size = 0.45 } = {}) {
  const r = rng(seed);
  const sprite = shared('blossom', () => foliageSprite('blossom', 11));
  const mat = translucent(new THREE.MeshStandardMaterial({ color: '#ffffff', map: sprite, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }), { transmit: 0.7, wrap: 0.4 });
  const im = new THREE.InstancedMesh(shared('cards', crossedCards), mat, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const tints = ['#ffffff', '#fff0f4', '#ffe2ea', '#fbd3df'].map(x => new THREE.Color(x));
  spots.forEach(([x, y, z], i) => {
    const sz = size * (0.7 + r() * 0.6);
    p.set(x, y - sz * 0.35, z);
    e.set((r() - 0.5) * 0.5, r() * Math.PI * 2, (r() - 0.5) * 0.5); q.setFromEuler(e);
    s.set(sz, sz * 1.25, sz);
    im.setMatrixAt(i, m.compose(p, q, s));
    im.setColorAt(i, c.copy(tints[Math.floor(r() * tints.length)]));
  });
  im.castShadow = im.receiveShadow = true;
  return im;
}

// ───────────────────────────────────────── Cairo flats, by a shape grammar

// The grammar. Each rule takes a scope (where it is, which way it faces, how
// big) and either splits it into smaller scopes with other rules, or puts
// down terminals (the lower-case names — each is one instanced mesh).
//
//   Lot        → Building
//   Building   → Mass  Facade×4  Roof
//   Facade     → split Y { GroundFloor | Floor × n | Parapet }        (front)
//              → split Y { Floor × (n+1) | Parapet }                  (sides, back)
//   GroundFloor→ split X { Shop | Door | Shop }
//   Shop       → shopfront  awning  sign
//   Floor      → repeat X { Bay ~2.4 m }       (the top floor may be Unfinished)
//   Bay        → Window | BalconyWindow | ACWindow | ShutteredWindow   (weights per building)
//   Window     → frame  pane
//   BalconyWindow → Window  slab  railing×3  [washing]
//   ACWindow   → Window  ac
//   ShutteredWindow → Window  shutter×2
//   Unfinished → column × bays  rebar × bays
//   Roof       → parapet×4  scatter { tank | dish | roomlet }
export const GRAMMAR_TEXT = `Lot → Building → Mass + Facade×4 + Roof; Facade → GroundFloor | Floor* | Parapet; Floor → Bay*; Bay → Window | BalconyWindow | ACWindow | ShutteredWindow; Roof → parapet + tank | dish | roomlet`;

const PALETTE = ['#e6cfa6', '#dcbf92', '#efdcbc', '#d4b58a', '#e9d4b4', '#cfae86', '#e3c7a0', '#d9b99a', '#e8c4b0', '#c9b8a6', '#bfb3a3', '#e6b89a'];
const AWNINGS = ['#d4678a', '#4d7a4d', '#c0763a', '#3f6a8a', '#8a4d6a', '#e2b04a'];
const SHUTTERS = ['#7a5236', '#4f6f5a', '#8a6a4a', '#5f7a8a', '#6b4a3a'];
const WASHING = ['#3f6a8a', '#f4ece0', '#d4678a', '#e8b44a', '#93ab8c', '#ffffff', '#c7605a'];

export function cityGrammar({ seed = 3, lots = null, area = null, floorHeight = 3.1, bay = 2.4, plaster = true, shadows = true } = {}) {
  const r = rng(seed);
  const pick = list => list[Math.floor(r() * list.length)];
  // ── where the buildings stand
  if (!lots) {
    lots = [];
    const { center = [0, 0], radius = 120, inner = 40, count = 40, avoid = () => false } = area || {};
    let tries = 0;
    while (lots.length < count && tries++ < count * 40) {
      const ang = r() * Math.PI * 2, d = inner + Math.sqrt(r()) * (radius - inner);
      const x = center[0] + Math.cos(ang) * d, z = center[1] + Math.sin(ang) * d;
      const w = 9 + r() * 9, dd = 8 + r() * 6;
      if (avoid(x, z)) continue;
      if (lots.some(l => Math.hypot(l.x - x, l.z - z) < (Math.max(l.w, l.d) + Math.max(w, dd)) * 0.55)) continue;
      const floors = 3 + Math.floor(r() * 7);
      lots.push({ x, z, w, d: dd, h: floors * floorHeight + 1.2, ry: Math.atan2(center[0] - x, center[1] - z) });
    }
  }

  // ── terminals collect here: per kind, a list of [matrix, colour, lit]
  const T = {};
  const emit = (kind, pos, quat, scale, color = null, lit = 0) => {
    (T[kind] || (T[kind] = [])).push([new THREE.Matrix4().compose(pos, quat, scale), color, lit]);
  };
  const tmpQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // a scope: an origin (bottom-left of a face, on its surface), its along-axis
  // u, its outward normal n, and a width and height; plus the building it's on
  const at = (sc, x, y, out = 0) => sc.o.clone().addScaledVector(sc.u, x).addScaledVector(UP, y).addScaledVector(sc.n, out);
  const faceQ = sc => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(sc.u, UP, sc.n));

  const RULES = {
    Lot(l) {
      const b = {
        lot: l, color: new THREE.Color(pick(PALETTE)), floors: Math.max(2, Math.round((l.h - 1.2) / floorHeight)),
        // each building has its own taste in windows
        w: { Window: 0.35 + r() * 0.3, BalconyWindow: 0.15 + r() * 0.35, ACWindow: 0.1 + r() * 0.2, ShutteredWindow: r() * 0.3 },
        unfinished: r() < 0.22, shopColor: pick(AWNINGS), shutter: new THREE.Color(pick(SHUTTERS)),
      };
      RULES.Building(b);
    },
    Building(b) {
      const { x, z, w, d, ry } = b.lot;
      const h = b.floors * floorHeight + (b.unfinished ? 0 : 0.0);
      const q = new THREE.Quaternion().setFromAxisAngle(UP, ry);
      emit('mass', V(x, h / 2, z), q, V(w, h, d), b.color);
      // the four faces: front (+z local), back, and the two sides
      const ax = V(1, 0, 0).applyQuaternion(q), az = V(0, 0, 1).applyQuaternion(q);
      const c = V(x, 0, z);
      const faces = [
        { o: c.clone().addScaledVector(az, d / 2).addScaledVector(ax, -w / 2), u: ax.clone(), n: az.clone(), w, front: true },
        { o: c.clone().addScaledVector(az, -d / 2).addScaledVector(ax, w / 2), u: ax.clone().negate(), n: az.clone().negate(), w },
        { o: c.clone().addScaledVector(ax, w / 2).addScaledVector(az, d / 2), u: az.clone().negate(), n: ax.clone(), w: d },
        { o: c.clone().addScaledVector(ax, -w / 2).addScaledVector(az, -d / 2), u: az.clone(), n: ax.clone().negate(), w: d },
      ];
      for (const f of faces) RULES.Facade({ ...f, h, b });
      RULES.Roof({ b, c, q, w, d, h });
    },
    Facade(sc) {
      // split Y: the ground floor (on the street front), the floors, the parapet
      let y = 0;
      const n = sc.b.floors;
      for (let i = 0; i < n; i++) {
        const fl = { ...sc, o: at(sc, 0, y), h: floorHeight, level: i };
        if (i === 0 && sc.front) RULES.GroundFloor(fl);
        else if (i === n - 1 && sc.b.unfinished) RULES.Unfinished(fl);
        else RULES.Floor(fl);
        y += floorHeight;
        // a thin band between floors
        if (i < n - 1) emit('band', at(sc, sc.w / 2, y, 0.05), faceQ(sc), V(sc.w + 0.04, 0.14, 0.12), sc.b.color.clone().multiplyScalar(1.06));
      }
    },
    GroundFloor(sc) {
      // split X: a shop, the street door, a shop
      const door = 1.4, shopW = (sc.w - door) / 2;
      RULES.Shop({ ...sc, w: shopW });
      emit('door', at(sc, shopW + door / 2, 1.1, 0.02), faceQ(sc), V(door * 0.75, 2.2, 0.08), new THREE.Color('#4a3a30'));
      RULES.Shop({ ...sc, o: at(sc, shopW + door, 0), w: shopW });
    },
    Shop(sc) {
      if (sc.w < 1.5) return;
      const lit = r() < 0.8 ? 1 : 0;
      emit('pane', at(sc, sc.w / 2, 1.35, 0.05), faceQ(sc), V(sc.w - 0.5, 2.2, 1), new THREE.Color('#3a4652'), lit * 0.8);
      emit('frame', at(sc, sc.w / 2, 1.35, 0.0), faceQ(sc), V(sc.w - 0.3, 2.4, 0.06), new THREE.Color('#3a3430'));
      // the awning leans out over the pavement
      const q = faceQ(sc).multiply(tmpQ.setFromAxisAngle(V(1, 0, 0), 0.5));
      emit('awning', at(sc, sc.w / 2, 2.75, 0.55), q, V(sc.w - 0.2, 0.05, 1.2), new THREE.Color(sc.b.shopColor));
    },
    Floor(sc) {
      // repeat X: as many bays as fit, ~2.4 m each
      const n = Math.max(1, Math.round(sc.w / bay)), bw = sc.w / n;
      for (let i = 0; i < n; i++) RULES.Bay({ ...sc, o: at(sc, i * bw, 0), w: bw });
    },
    Bay(sc) {
      const wts = sc.b.w, total = Object.values(wts).reduce((s, v) => s + v, 0);
      let x = r() * total;
      for (const [k, v] of Object.entries(wts)) { if ((x -= v) <= 0) return RULES[k](sc); }
      return RULES.Window(sc);
    },
    Window(sc) {
      const ww = Math.min(1.3, sc.w * 0.55), wh = 1.45;
      emit('frame', at(sc, sc.w / 2, 1.55, 0.02), faceQ(sc), V(ww + 0.18, wh + 0.18, 0.08), new THREE.Color('#efe6d6'));
      emit('pane', at(sc, sc.w / 2, 1.55, 0.075), faceQ(sc), V(ww, wh, 1), new THREE.Color('#4a5866'), r() < 0.32 ? 1 : 0);
      return { ww, wh };
    },
    BalconyWindow(sc) {
      const { ww } = RULES.Window(sc);
      const bw = Math.min(sc.w - 0.2, ww + 0.9), deep = 0.85;
      emit('slab', at(sc, sc.w / 2, 0.08, deep / 2), faceQ(sc), V(bw, 0.14, deep), sc.b.color.clone().multiplyScalar(0.95));
      const rail = new THREE.Color('#3a3430');
      emit('railing', at(sc, sc.w / 2, 0.55, deep - 0.03), faceQ(sc), V(bw, 0.85, 0.04), rail);
      emit('railing', at(sc, sc.w / 2 - bw / 2 + 0.02, 0.55, deep / 2), faceQ(sc), V(0.04, 0.85, deep), rail);
      emit('railing', at(sc, sc.w / 2 + bw / 2 - 0.02, 0.55, deep / 2), faceQ(sc), V(0.04, 0.85, deep), rail);
      if (r() < 0.35) for (let k = 0; k < 3; k++) emit('washing', at(sc, sc.w / 2 - bw / 3 + k * bw / 3, 0.95, deep), faceQ(sc), V(0.32, 0.45, 0.02), new THREE.Color(pick(WASHING)));
    },
    ACWindow(sc) {
      RULES.Window(sc);
      const side = r() < 0.5 ? -1 : 1;
      emit('ac', at(sc, sc.w / 2 + side * 0.95, 1.0, 0.22), faceQ(sc), V(0.7, 0.45, 0.4), new THREE.Color('#ece9e2'));
    },
    ShutteredWindow(sc) {
      const { ww, wh } = RULES.Window(sc);
      for (const sd of [-1, 1]) emit('shutter', at(sc, sc.w / 2 + sd * (ww / 2 + 0.3), 1.55, 0.06), faceQ(sc), V(0.5, wh + 0.1, 0.05), sc.b.shutter);
    },
    Unfinished(sc) {
      // the top floor never got finished: bare columns, rebar sticking up
      const n = Math.max(1, Math.round(sc.w / bay));
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * sc.w;
        emit('column', at(sc, x, floorHeight / 2, -0.2), faceQ(sc), V(0.3, floorHeight, 0.3), new THREE.Color('#a8a39a'));
        for (const dx of [-0.08, 0.08]) emit('rebar', at(sc, x + dx, floorHeight + 0.45, -0.2), faceQ(sc), V(0.03, 0.9, 0.03), new THREE.Color('#5a4032'));
      }
    },
    Roof({ b, c, q, w, d, h }) {
      if (b.unfinished) return;
      const ax = V(1, 0, 0).applyQuaternion(q), az = V(0, 0, 1).applyQuaternion(q);
      const pc = b.color.clone().multiplyScalar(1.05);
      emit('parapet', c.clone().addScaledVector(az, d / 2 - 0.1).setY(h + 0.45), q, V(w, 0.9, 0.2), pc);
      emit('parapet', c.clone().addScaledVector(az, -d / 2 + 0.1).setY(h + 0.45), q, V(w, 0.9, 0.2), pc);
      emit('parapet', c.clone().addScaledVector(ax, w / 2 - 0.1).setY(h + 0.45), q, V(0.2, 0.9, d), pc);
      emit('parapet', c.clone().addScaledVector(ax, -w / 2 + 0.1).setY(h + 0.45), q, V(0.2, 0.9, d), pc);
      // scatter on the roof: water tanks, satellite dishes, a little roof room
      const n = 2 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) {
        const p = c.clone().addScaledVector(ax, (r() - 0.5) * (w - 2)).addScaledVector(az, (r() - 0.5) * (d - 2)).setY(h);
        const kind = r();
        if (kind < 0.4) emit('tank', p.setY(h + 0.6), q, V(0.55, 1.2, 0.55), new THREE.Color(r() < 0.5 ? '#3c4a56' : '#d8d2c6'));
        else if (kind < 0.85) emit('dish', p.setY(h + 0.55), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, r() * Math.PI * 2, 0, 'YXZ')), V(0.45, 0.45, 0.45), new THREE.Color('#ece8e0'));
        else emit('roomlet', p.setY(h + 1.2), q, V(2.4, 2.4, 2.2), b.color.clone().multiplyScalar(0.92));
      }
    },
  };
  for (const l of lots) RULES.Lot(l);

  // ── one instanced mesh per terminal
  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    plane: new THREE.PlaneGeometry(1, 1),
    tank: new THREE.CylinderGeometry(1, 1, 1, 10),
    dish: (() => { const g = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.32); g.translate(0, -0.85, 0); return g; })(),
  };
  const plasterMaps = plaster ? pbrFromHeight((g, s, rr) => {
    // rendered plaster: blotches, a few cracks, rain streaks down from the top
    for (let i = 0; i < 260; i++) { const v = 100 + rr() * 80; g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.beginPath(); g.arc(rr() * s, rr() * s, 2 + rr() * 10, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(60,60,60,0.5)'; g.lineWidth = 1; g.beginPath(); let x = rr() * s, y = rr() * s; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rr() - 0.5) * 18; y += rr() * 14; g.lineTo(x, y); } g.stroke(); }
  }, { size: 128, colors: ['#e2dace', '#ffffff'], normalStrength: 0.7, roughness: [0.85, 1], repeat: [3, 4], seed }) : null;

  const KINDS = {
    mass: ['box', () => worldTiled(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, ...(plasterMaps || {}) }))],
    band: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 })],
    parapet: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 })],
    frame: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 })],
    pane: ['plane', () => paneMaterial()],
    door: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })],
    awning: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })],
    slab: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })],
    railing: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.4 })],
    washing: ['plane', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide })],
    ac: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })],
    shutter: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 })],
    column: ['box', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 })],
    rebar: ['tank', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.3 })],
    tank: ['tank', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })],
    dish: ['dish', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, side: THREE.DoubleSide })],
    roomlet: ['box', () => worldTiled(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, ...(plasterMaps || {}) }))],
  };
  // The plaster is laid on in metres, not once per face: each instance's size
  // (from its matrix) scales the face's texture coordinates, so a 20 m wall
  // and a 3 m roof room get the same grain.
  function worldTiled(mat) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 isz = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
          vec2 face = abs( normal.y ) > 0.5 ? isz.xz : ( abs( normal.x ) > 0.5 ? isz.zy : isz.xy );
          vec2 tuv = uv * face / 4.0; // one tile every 4 m
          #ifdef USE_MAP
            vMapUv = ( mapTransform * vec3( tuv, 1.0 ) ).xy;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv = ( normalMapTransform * vec3( tuv, 1.0 ) ).xy;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv = ( roughnessMapTransform * vec3( tuv, 1.0 ) ).xy;
          #endif
        #endif`);
    };
    mat.customProgramCacheKey = () => 'cairo-plaster';
    return mat;
  }
  // window panes: dark glass by day; at night ~a third of them light up warm
  const nightU = { value: 0 };
  function paneMaterial() {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.2, emissive: '#ffc277', emissiveIntensity: 1 });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uNight = nightU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vLit;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vLit * uNight;');
    };
    mat.customProgramCacheKey = () => 'cairo-pane';
    return mat;
  }

  const group = new THREE.Group();
  let instances = 0;
  for (const [kind, list] of Object.entries(T)) {
    const [g, makeMat] = KINDS[kind];
    const im = new THREE.InstancedMesh(geo[g], makeMat(), list.length);
    const lit = kind === 'pane' ? new Float32Array(list.length) : null;
    list.forEach(([mm, col, l], i) => { im.setMatrixAt(i, mm); if (col) im.setColorAt(i, col); if (lit) lit[i] = l; });
    if (lit) im.geometry = geo.plane.clone(), im.geometry.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1));
    // (a far-off city needn't cast: its bounds would pull every instance into the shadow map)
    im.castShadow = shadows && !['pane', 'washing', 'rebar'].includes(kind);
    im.receiveShadow = shadows;
    im.name = 'city-' + kind;
    group.add(im);
    instances += list.length;
  }
  return {
    group,
    setNight(k) { nightU.value = Math.max(0, Math.min(1.5, k)); },
    stats: { buildings: lots.length, instances, drawCalls: group.children.length },
    dispose() {
      group.traverse(o => { if (o.isMesh) { o.material.dispose(); if (o.geometry.attributes.aLit) o.geometry.dispose(); } });
      Object.values(geo).forEach(g => g.dispose());
      if (plasterMaps) Object.values(plasterMaps).forEach(t => t.dispose());
    },
  };
}
