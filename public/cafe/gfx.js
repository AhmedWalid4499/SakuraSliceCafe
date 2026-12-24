// The picture, made more like a film. Shared techniques the café's rooms use,
// each one switched on or off by the quality setting (app.js → setQuality):
//
//  · soft shadows that are sharp where things touch and soften further away
//    (percentage-closer soft shadows: a blocker search, then a filter as wide
//    as the penumbra) — patched into three's shadow shader for PCFShadowMap
//  · PBR surfaces: normal and roughness maps worked out from a texture's
//    canvas (a Sobel filter over its brightness), so plaster, wood and stone
//    catch the light properly
//  · refractive water (three's Water2: what's under it bends, the sky and the
//    room reflect off it), with normal maps drawn here, tileable
//  · caustics: the dancing net of light on the floor of a pool
//  · volumetric light: dusty shafts of sun through the windows
//  · translucency: lamp shades, paper lanterns and shoji that glow through
//  · the cinematic finish: a colour grade (lifted blacks, warm highlights,
//    teal shadows), a vignette, a little film grain and lens fringing
//
// Everything here is made from code: no image files to download.

import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water2.js';

const registry = { shafts: [], caustics: [], waters: [], glows: [], shades: [] };
let quality = 'high', daylight = 1, time = 0;
const isHigh = () => quality === 'high' || quality === 'cinematic';

// ───────────────────────────────────────── soft shadows (PCSS)

let shadowsInstalled = false;
export function installSoftShadows() {
  if (shadowsInstalled) return;
  shadowsInstalled = true;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const start = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )', chunk.indexOf('float getShadow('));
  const end = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', start);
  if (start < 0 || end < 0) { console.warn('soft shadows: shader chunk changed, keeping the default'); return; }
  const pcss = `
	#if defined( SHADOWMAP_TYPE_PCF )
			shadow = pcssShadow( shadowMap, shadowMapSize, shadowRadius, shadowCoord );
	`;
  const helpers = `
	// Percentage-closer soft shadows: how far is whatever casts the shadow?
	// The further it is from the surface, the softer the edge.
	const vec2 PCSS_DISK[ 16 ] = vec2[]( vec2( -0.942, -0.399 ), vec2( 0.946, -0.769 ), vec2( -0.094, -0.929 ), vec2( 0.345, 0.294 ),
		vec2( -0.916, 0.458 ), vec2( -0.815, -0.879 ), vec2( -0.383, 0.277 ), vec2( 0.975, 0.756 ), vec2( 0.443, -0.975 ), vec2( 0.537, -0.474 ),
		vec2( -0.265, -0.419 ), vec2( 0.792, 0.191 ), vec2( -0.242, 0.997 ), vec2( -0.814, 0.914 ), vec2( 0.200, 0.786 ), vec2( 0.144, -0.141 ) );
	float pcssShadow( sampler2D map, vec2 size, float radius, vec4 c ) {
		vec2 texel = 1.0 / size;
		// (each pixel turns the disk a little: interleaved gradient noise, smooth to the eye)
		float a = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853;
		mat2 rot = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) );
		// 1. the blockers: the average depth of whatever is in front of us
		float search = ( 3.0 + radius * 4.0 ) * texel.x;
		float sum = 0.0, n = 0.0;
		for ( int i = 0; i < 16; i ++ ) {
			float d = unpackRGBAToDepth( texture2D( map, c.xy + rot * PCSS_DISK[ i ] * search ) );
			if ( d < c.z ) { sum += d; n += 1.0; }
		}
		if ( n < 0.5 ) return 1.0;
		float gap = max( c.z - sum / n, 0.0 );
		// 2. a filter as wide as the penumbra
		float w = clamp( 1.0 + gap * radius * 160.0, 1.0, 22.0 ) * texel.x;
		float lit = 0.0;
		for ( int i = 0; i < 16; i ++ ) lit += texture2DCompare( map, c.xy + rot * PCSS_DISK[ i ] * w, c.z );
		return lit / 16.0;
	}
	`;
  let out = chunk.slice(0, start) + pcss + chunk.slice(chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', start));
  // the helper goes just before getShadow (texture2DCompare is defined above it)
  out = out.replace('float getShadow(', helpers + '\n\tfloat getShadow(');
  // the original PCF body between start and end is dropped
  THREE.ShaderChunk.shadowmap_pars_fragment = out;
}

// ───────────────────────────────────────── PBR maps from a canvas

// Brightness of a canvas as a height field (0..1), wrapping at the edges.
function heights(canvas) {
  const w = canvas.width, h = canvas.height;
  const d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  return { H, w, h };
}
function texFrom(canvas, like) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (like) { t.repeat.copy(like.repeat); t.anisotropy = like.anisotropy; }
  return t;
}
// normal + roughness maps for a texture drawn on a canvas
const pbrCache = new WeakMap();
export function pbrMaps(source, { strength = 2.5, rough = [0.55, 0.95], like = null } = {}) {
  if (pbrCache.has(source)) return pbrCache.get(source);
  // worked out at no more than 256 px square: plenty for bumps, and quick
  let canvas = source;
  if (source.width > 256 || source.height > 256 || !source.getContext) {
    canvas = document.createElement('canvas');
    canvas.width = Math.min(256, source.width); canvas.height = Math.min(256, source.height);
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  const out = pbrFromCanvas(canvas, { strength, rough, like });
  pbrCache.set(source, out);
  return out;
}
function pbrFromCanvas(canvas, { strength, rough, like }) {
  const { H, w, h } = heights(canvas);
  const at = (x, y) => H[((y + h) % h) * w + ((x + w) % w)];
  const nc = document.createElement('canvas'); nc.width = w; nc.height = h;
  const rc = document.createElement('canvas'); rc.width = w; rc.height = h;
  const nd = nc.getContext('2d').createImageData(w, h), rd = rc.getContext('2d').createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Sobel
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * strength, ny = -dy * strength, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4;
    nd.data[i] = (nx * 0.5 + 0.5) * 255; nd.data[i + 1] = (-ny * 0.5 + 0.5) * 255; nd.data[i + 2] = (nz * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
    // darker grooves are rougher; the raised bits a touch smoother (worn)
    const r = rough[1] - (rough[1] - rough[0]) * at(x, y);
    rd.data[i] = rd.data[i + 1] = rd.data[i + 2] = r * 255; rd.data[i + 3] = 255;
  }
  nc.getContext('2d').putImageData(nd, 0, 0); rc.getContext('2d').putImageData(rd, 0, 0);
  return { normalMap: texFrom(nc, like), roughnessMap: texFrom(rc, like) };
}

// A tileable height field of overlapping waves, as a normal map for water.
function waterNormalMap(seed = 1, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  let s = seed * 9301 + 49297; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const waves = Array.from({ length: 9 }, () => ({ fx: Math.floor(r() * 6) - 3 || 1, fy: Math.floor(r() * 6) - 3 || 2, a: 0.4 + r(), p: r() * 6.28 }));
  const hgt = (x, y) => waves.reduce((t, w) => t + w.a * Math.sin(((w.fx * x + w.fy * y) / size) * Math.PI * 2 + w.p), 0);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
    let nx = -dx * 0.7, ny = -dy * 0.7, nz = 1; const l = Math.hypot(nx, ny, nz); // (gentle: strong ripples alias in the reflection)
    const i = (y * size + x) * 4;
    img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
let waterMaps = null;

// ───────────────────────────────────────── refractive water

// Water that bends what's under it and reflects what's above (three's Water2),
// in place of `plain` (the simple water mesh, kept for the lower settings).
// `geometry` lies in the XY plane; it's turned to lie flat.
export function refractiveWater(geometry, plain, { color = '#9fe0ff', scale = 3, flow = [0.6, 0.3], speed = 0.03, size = 512 } = {}) {
  if (!waterMaps) waterMaps = [waterNormalMap(1), waterNormalMap(2)];
  const w = new Water(geometry, {
    color, scale, flowDirection: new THREE.Vector2(...flow), flowSpeed: speed, textureWidth: size, textureHeight: size,
    normalMap0: waterMaps[0], normalMap1: waterMaps[1], reflectivity: 0.04, clipBias: 0.002,
  });
  w.rotation.x = -Math.PI / 2;
  // keep the sun's glints on the ripples within a sane range: a pixel a hundred
  // times brighter than white turns into coloured flecks in the bloom and the
  // lens fringing
  // Keep what the water reflects and lets through sane: the sun's disc in the
  // reflected sky can overflow the half-float buffers to infinity, and
  // infinity × 0 is NaN — which bloom and the grade then smear into coloured
  // flecks. So each sample is made finite (NaN → 0) and capped, and so is the result.
  w.material.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'vec4 waterSafe( vec4 c ) { c.rgb = mix( c.rgb, vec3( 0.0 ), vec3( any( isnan( c.rgb ) ) ) ); return vec4( clamp( c.rgb, 0.0, 2.2 ), 1.0 ); }\nvoid main() {')
      .replace('vec4 reflectColor = texture2D( tReflectionMap, vec2( 1.0 - uv.x, uv.y ) );', 'vec4 reflectColor = waterSafe( texture2D( tReflectionMap, vec2( 1.0 - uv.x, uv.y ) ) );')
      .replace('vec4 refractColor = texture2D( tRefractionMap, uv );', 'vec4 refractColor = waterSafe( texture2D( tRefractionMap, uv ) );')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor = waterSafe( gl_FragColor );\n#include <tonemapping_fragment>');
  };
  w.material.customProgramCacheKey = () => 'cafe-water';
  if (plain) { w.position.copy(plain.position); w.position.y += 0.003; w.userData = plain.userData; }
  w.renderOrder = 2;
  registry.waters.push({ w, plain });
  w.visible = isHigh(); if (plain) plain.visible = !w.visible;
  return w;
}

// ───────────────────────────────────────── caustics

const causticsShader = {
  uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#bff4ff') }, uStrength: { value: 0.8 }, uScale: { value: 0.9 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uScale; varying vec3 vW;
    // a caustic net: a field warped a few times by moving waves; the light
    // gathers into thin bright lines where the folded wave crosses zero
    // (bounded everywhere — no divisions, so it can never blow up)
    float caustic(vec2 uv, float t) {
      vec2 p = uv * 4.0;
      float v = 0.0;
      for (int n = 0; n < 3; n++) {
        float f = float(n);
        p += vec2(sin(p.y * 1.7 + t * 0.9 + f), cos(p.x * 1.3 - t * 0.7 + f * 1.7)) * 0.6;
        v += abs(sin(p.x + p.y));
      }
      v /= 3.0;
      return pow(1.0 - v, 6.0) * 3.0;
    }
    void main() {
      vec2 uv = vW.xz * uScale * 0.25;
      float k = min(caustic(uv, uTime * 0.5) + 0.6 * caustic(uv * 1.7 + 3.1, uTime * 0.37), 2.5);
      gl_FragColor = vec4(uColor * k * uStrength * 0.5, 1.0);
    }`,
};
// a sheet of caustic light, lying just above a pool floor (w × d, centred —
// or `geometry`, any flat shape in the XY plane)
export function caustics(w, d, { strength = 0.8, color = '#bff4ff', scale = 0.9, geometry = null } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(causticsShader.uniforms), vertexShader: causticsShader.vertexShader, fragmentShader: causticsShader.fragmentShader,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  m.uniforms.uStrength.value = strength; m.uniforms.uColor.value.set(color); m.uniforms.uScale.value = scale;
  m.userData.base = strength;
  const mesh = new THREE.Mesh(geometry || new THREE.PlaneGeometry(w, d), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  mesh.userData.noAO = true;
  registry.caustics.push(mesh);
  mesh.visible = quality !== 'gentle';
  return mesh;
}

// ───────────────────────────────────────── volumetric light shafts

const shaftShader = {
  vertexShader: `attribute vec3 aL; varying vec3 vL; varying vec3 vN; varying vec3 vV;
    void main(){ vL = aL; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform float uTime; uniform float uAmount; uniform vec3 uColor; varying vec3 vL; varying vec3 vN; varying vec3 vV;
    float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main() {
      // vL: x, y across the window (-0.5..0.5), z along the shaft (0 at the glass, 1 at its end)
      // (1 - smoothstep(a, b): smoothstep with its edges reversed is undefined in GLSL)
      float edge = (1.0 - smoothstep(0.25, 0.5, abs(vL.x))) * (1.0 - smoothstep(0.25, 0.5, abs(vL.y)));
      float along = pow(1.0 - clamp(vL.z, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.08, vL.z);
      float dust = 0.65 + 0.35 * noise(vec3(vL.x * 6.0, vL.y * 6.0 - uTime * 0.15, vL.z * 4.0 + uTime * 0.05));
      // each slice fades as you see it edge-on, so the slices never show as lines
      float facing = smoothstep(0.05, 0.45, abs(dot(vN, vV)));
      float a = edge * along * dust * facing * uAmount * 0.22; // (about five slices lie along any look through it)
      gl_FragColor = vec4(uColor * a, 1.0);
    }`,
};
// The light is drawn as a stack of soft slices through the shaft's volume (the
// usual way to draw light beams in real time): twelve across it, from the
// glass to where it lands, and six along it. (Shading only a box's outer faces
// would show nothing: every face lies on an edge where the light fades to 0.)
function shaftGeometry() {
  const L = [], idx = [];
  const quad = (a, b, c, d) => { const o = L.length / 3; L.push(...a, ...b, ...c, ...d); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < 12; i++) { const z = (i + 0.5) / 12; quad([-0.5, -0.5, z], [0.5, -0.5, z], [0.5, 0.5, z], [-0.5, 0.5, z]); }
  for (const x of [-0.3, -0.1, 0.1, 0.3]) quad([x, -0.5, 0], [x, 0.5, 0], [x, 0.5, 1], [x, -0.5, 1]);
  for (const y of [-0.2, 0.2]) quad([-0.5, y, 0], [0.5, y, 0], [0.5, y, 1], [-0.5, y, 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(L.slice(), 3));
  g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A shaft whose corners can be put anywhere (`position`); `aL` keeps each
// corner's place in the shaft — x, y across the window from -0.5 to 0.5, z from
// the glass (0) to where the light lands (1) — for the shader, whatever the shape.
export function shaftMesh({ color = '#ffe2b0', amount = 0.26, managed = false } = {}) {
  const g = shaftGeometry();
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmount: { value: amount }, uColor: { value: new THREE.Color(color) } },
    vertexShader: shaftShader.vertexShader, fragmentShader: shaftShader.fragmentShader,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
  m.userData.base = amount;
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.userData.noAO = true;
  mesh.userData.managed = managed; // (its brightness is set by whoever made it)
  mesh.raycast = () => {}; // (you can't click on light)
  registry.shafts.push(mesh);
  mesh.visible = isHigh() && daylight > 0.05;
  return mesh;
}
// A shaft of light coming in through a window w × h, along `dir` (in the
// window's frame: +z goes into the room), `len` long. Lives in the window's
// group: put it where the glass is.
export function lightShaft(w, h, { dir = new THREE.Vector3(0.35, -0.55, 1), len = 4.5, color, amount } = {}) {
  const mesh = shaftMesh({ color, amount });
  const p = mesh.geometry.attributes.position, d = dir.clone().normalize();
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    p.setXYZ(i, p.getX(i) * w + d.x / d.z * z * len, p.getY(i) * h + d.y / d.z * z * len, z * len);
  }
  p.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  return mesh;
}

// ───────────────────────────────────────── translucency

// A lamp shade, paper lantern or shoji panel that the light shows through: lit
// from inside it glows (warm, brighter at the thin middle), and on the higher
// settings it's a real transmissive material that lets the room behind show.
export function translucent(color, { glow = '#ffcf8a', glowIntensity = 0.9, thickness = 0.15, roughness = 0.55 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness, transmission: isHigh() ? 0.55 : 0, thickness, ior: 1.35,
    attenuationColor: new THREE.Color(glow), attenuationDistance: 0.6,
    emissive: new THREE.Color(glow), emissiveIntensity: glowIntensity, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color(glow),
  });
  m.userData.transmission = 0.55;
  registry.shades.push(m);
  return m;
}

// ───────────────────────────────────────── the cinematic finish

export const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0.32 }, uGrain: { value: 0.035 }, uFringe: { value: 0.0012 }, uGrade: { value: 1 }, uLetterbox: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes;
    uniform float uVignette; uniform float uGrain; uniform float uFringe; uniform float uGrade; uniform float uLetterbox;
    varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      // lens fringing: red and blue a hair apart towards the edges
      vec2 off = c * r2 * uFringe * 5.0;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      // the grade: lifted blacks, a gentle S-curve, teal in the shadows and warmth in the highlights
      vec3 g = col;
      float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
      g = mix(vec3(l), g, 1.08);                                   // a touch more colour
      g = g * 0.94 + 0.03;                                         // lift
      g = g * g * (3.0 - 2.0 * g) * 0.35 + g * 0.65;               // soft S
      g += vec3(-0.012, 0.004, 0.022) * (1.0 - smoothstep(0.0, 0.45, l)); // cool shadows
      g += vec3(0.028, 0.012, -0.02) * smoothstep(0.45, 1.0, l);   // warm highlights
      col = mix(col, g, uGrade);
      // vignette and grain
      col *= 1.0 - uVignette * smoothstep(0.12, 0.75, r2 * 1.9);
      col += (rnd(vUv * uRes) - 0.5) * uGrain;
      // letterbox bars (cinematic setting, when the camera's still)
      float bar = step(abs(c.y), 0.5 - uLetterbox);
      gl_FragColor = vec4(col * bar, 1.0);
    }`,
};

// ───────────────────────────────────────── switching, and time

export function setQuality(q) {
  quality = q;
  for (const { w, plain } of registry.waters) { w.visible = isHigh(); if (plain) plain.visible = !w.visible; }
  for (const m of registry.caustics) m.visible = q !== 'gentle';
  for (const m of registry.shafts) m.visible = isHigh() && daylight > 0.05;
  for (const m of registry.shades) { m.transmission = isHigh() ? m.userData.transmission : 0; m.needsUpdate = true; }
}
// 0 night … 1 full day: the shafts fade with the sun, caustics too (the pool
// lights keep a little going at night)
export function setDaylight(k) {
  daylight = k;
  for (const m of registry.shafts) { if (!m.userData.managed) m.material.uniforms.uAmount.value = m.material.userData.base * k; m.visible = isHigh() && k > 0.05; }
  for (const m of registry.caustics) m.material.uniforms.uStrength.value = m.material.userData.base * (0.35 + 0.65 * k);
  for (const m of registry.shades) m.emissiveIntensity = 0.35 + 0.65 * (1 - k); // lamps glow more after dark
}
export function update(dt) {
  time += dt;
  for (const m of registry.caustics) m.material.uniforms.uTime.value = time;
  for (const m of registry.shafts) m.material.uniforms.uTime.value = time;
}
