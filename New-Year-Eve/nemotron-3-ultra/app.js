/**
 * Happy New Year 2027 — Three.js Interactive Celebration
 * ---------------------------------------------------------
 * Features:
 *  - Starfield depth layers
 *  - Volumetric radial glow (shader)
 *  - "2027" centerpiece via canvas texture (no font dependency)
 *  - GPU fireworks (InstancedBufferGeometry + custom shaders)
 *  - Floating bokeh/confetti
 *  - Web Audio synth (noise bursts + sine chirps)
 *  - Theme system (CSS vars + Three.js uniforms sync)
 *  - prefers-reduced-motion, mobile scaling, FPS monitoring
 *  - Proper resize, visibilitychange, dispose()
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================
const CONFIG = {
  // Rendering
  maxPixelRatio: 2,
  targetFPS: 60,
  mobileParticleScale: 0.3,
  lowEndParticleScale: 0.15,

  // Scene
  starCounts: { far: 2000, mid: 1500, near: 1000 },
  bokehCount: 150,
  confettiCount: 200,

  // Fireworks
  maxFireworks: 8,
  particlesPerBurst: { desktop: 4000, mobile: 1200, low: 400 },
  gravity: -9.8,
  drag: 0.985,
  burstSpeed: { min: 18, max: 28 },
  burstSpread: Math.PI * 0.6,

  // Camera
  camDist: 35,
  camMinDist: 20,
  camMaxDist: 60,
  parallaxStrength: 0.015,

  // "2027" Centerpiece
  textSize: 18,
  textDepth: 0.8,
  floatAmplitude: 0.3,
  floatSpeed: 0.7,

  // Countdown
  targetDate: new Date('2027-01-01T00:00:00'), // Local midnight

  // Audio
  masterVolume: 0.35,
};

// ============================================================================
// STATE
// ============================================================================
let state = {
  // Core three.js
  renderer: null,
  scene: null,
  camera: null,
  controls: null,
  clock: new THREE.Clock(),
  animationId: null,

  // Sizing
  width: 0,
  height: 0,
  pixelRatio: 1,

  // Performance
  isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
            (navigator.maxTouchPoints && navigator.maxTouchPoints > 2),
  isLowEnd: false, // determined after first FPS samples
  fps: 60,
  frameCount: 0,
  lastFpsUpdate: 0,
  particleScale: 1,

  // Interaction
  pointer: new THREE.Vector2(),
  pointerTarget: new THREE.Vector2(),
  raycaster: new THREE.Raycaster(),
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,

  // Audio
  audioCtx: null,
  audioUnlocked: false,
  soundEnabled: false,
  masterGain: null,

  // Theme
  currentTheme: 'midnight-gold',
  themes: {
    'midnight-gold': {
      skyTop: new THREE.Color(0x050510),
      skyMid: new THREE.Color(0x0a0a1a),
      skyBot: new THREE.Color(0x151530),
      glowColor: new THREE.Color(0xffd700),
      glowColor2: new THREE.Color(0xff8c00),
      textRim: new THREE.Color(0xffd700),
      textEmissive: new THREE.Color(0xff8c00),
      fireworkPalette: [
        new THREE.Color(0xffd700), new THREE.Color(0xff8c00), new THREE.Color(0xffff00),
        new THREE.Color(0xffcc00), new THREE.Color(0xffee88), new THREE.Color(0xffaa00),
      ],
      bokehColors: [0xffd700, 0xff8c00, 0xffffcc, 0xffee88],
      confettiColors: [0xffd700, 0xff8c00, 0xffff00, 0xffffff, 0xffcc00],
    },
    'neon-aurora': {
      skyTop: new THREE.Color(0x02050a),
      skyMid: new THREE.Color(0x05101a),
      skyBot: new THREE.Color(0x0a2030),
      glowColor: new THREE.Color(0x00ffcc),
      glowColor2: new THREE.Color(0xaa00ff),
      textRim: new THREE.Color(0x00ffcc),
      textEmissive: new THREE.Color(0xaa00ff),
      fireworkPalette: [
        new THREE.Color(0x00ffcc), new THREE.Color(0xaa00ff), new THREE.Color(0x00ffff),
        new THREE.Color(0xff00ff), new THREE.Color(0x00ff88), new THREE.Color(0xcc00ff),
      ],
      bokehColors: [0x00ffcc, 0xaa00ff, 0x00ffff, 0xff00ff],
      confettiColors: [0x00ffcc, 0xaa00ff, 0x00ffff, 0xffffff, 0xff00ff],
    },
    'royal-crimson': {
      skyTop: new THREE.Color(0x0a0205),
      skyMid: new THREE.Color(0x1a050a),
      skyBot: new THREE.Color(0x2a0a15),
      glowColor: new THREE.Color(0xff3366),
      glowColor2: new THREE.Color(0xffcc00),
      textRim: new THREE.Color(0xff3366),
      textEmissive: new THREE.Color(0xffcc00),
      fireworkPalette: [
        new THREE.Color(0xff3366), new THREE.Color(0xffcc00), new THREE.Color(0xff6699),
        new THREE.Color(0xffff33), new THREE.Color(0xff99cc), new THREE.Color(0xff0044),
      ],
      bokehColors: [0xff3366, 0xffcc00, 0xff6699, 0xffff99],
      confettiColors: [0xff3366, 0xffcc00, 0xff6699, 0xffffff, 0xffff33],
    },
  },

  // Scene objects
  stars: { far: null, mid: null, near: null },
  glowQuad: null,
  centerpiece: null,
  centerpieceTexture: null,
  fireworks: [], // active firework objects
  fireworkPool: [], // recycled geometries
  bokeh: null,
  confetti: null,

  // UI
  countdownActive: true,
  countdownEl: null,
  greetingEl: null,
  headlineEl: null,
};

// ============================================================================
// UTILITIES
// ============================================================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function rand(min, max) { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }

// ============================================================================
// INITIALIZATION
// ============================================================================
async function init() {
  // Cache UI elements
  state.countdownEl = $('#countdown');
  state.greetingEl = $('#greeting');
  state.headlineEl = $('#headline');

  // Check WebGL support
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) { showFallback(); return; }

  // Listen for context loss
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); handleContextLost(); }, false);
  canvas.addEventListener('webglcontextrestored', () => handleContextRestored(), false);

  // Setup renderer
  state.renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: !state.isMobile, // disable AA on mobile for perf
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio));
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  state.renderer.toneMappingExposure = 1.0;
  state.renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Insert canvas
  $('#canvas-container').appendChild(state.renderer.domElement);

  // Scene
  state.scene = new THREE.Scene();
  state.scene.background = new THREE.Color(0x050510);

  // Camera
  state.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
  state.camera.position.set(0, 0, CONFIG.camDist);

  // Controls (damped orbit + pointer parallax)
  state.controls = new OrbitControls(state.camera, state.renderer.domElement);
  state.controls.enableDamping = true;
  state.controls.dampingFactor = 0.05;
  state.controls.enablePan = false;
  state.controls.minDistance = CONFIG.camMinDist;
  state.controls.maxDistance = CONFIG.camMaxDist;
  state.controls.minPolarAngle = 0.15;
  state.controls.maxPolarAngle = Math.PI - 0.15;
  state.controls.autoRotate = false;
  state.controls.rotateSpeed = 0.3;

  // Build scene
  createStarfield();
  createRadialGlow();
  await createCenterpiece();
  createBokeh();
  createConfetti();
  initFireworkPool();

  // Audio
  initAudio();

  // Event listeners
  bindEvents();

  // Start loop
  state.lastFpsUpdate = performance.now();
  animate();

  // Show keyboard hint on first tab
  document.addEventListener('keydown', onFirstTab, { once: true });
}

function showFallback() {
  $('#canvas-container').style.display = 'none';
  const fb = $('#fallback');
  fb.hidden = false;
  // Populate fallback greeting & countdown
  $('#fallback-greeting').textContent = state.greetingEl?.textContent || '';
  updateFallbackCountdown();
  setInterval(updateFallbackCountdown, 1000);
}

function updateFallbackCountdown() {
  const diff = getTimeUntilTarget();
  if (diff <= 0) { $('#fallback-countdown').textContent = 'HAPPY NEW YEAR 2027! 🎆'; return; }
  const h = String(Math.floor(diff / 3600)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  $('#fallback-countdown').textContent = `${h}:${m}:${s}`;
}

function handleContextLost() {
  cancelAnimationFrame(state.animationId);
  showFallback();
}

function handleContextRestored() {
  // Reload page for simplicity (could re-init but complex)
  location.reload();
}

// ============================================================================
// STARFIELD (3 depth layers)
// ============================================================================
function createStarfield() {
  const theme = state.themes[state.currentTheme];
  const layers = [
    { count: CONFIG.starCounts.far, size: 0.5, depth: -100, opacity: 0.4, color: 0xffffff },
    { count: CONFIG.starCounts.mid, size: 1.0, depth: -60, opacity: 0.6, color: 0xffffff },
    { count: CONFIG.starCounts.near, size: 1.5, depth: -30, opacity: 0.85, color: 0xfff8e7 },
  ];

  layers.forEach((layer, i) => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(layer.count * 3);
    const sizes = new Float32Array(layer.count);
    const alphas = new Float32Array(layer.count);
    const offsets = new Float32Array(layer.count); // for twinkle

    for (let j = 0; j < layer.count; j++) {
      const r = 50 + Math.random() * 100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[j * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[j * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[j * 3 + 2] = r * Math.cos(phi) + layer.depth;
      sizes[j] = layer.size * (0.5 + Math.random() * 0.5);
      alphas[j] = layer.opacity * (0.3 + Math.random() * 0.7);
      offsets[j] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geometry.setAttribute('offset', new THREE.BufferAttribute(offsets, 1));

    const material = new THREE.PointsMaterial({
      color: layer.color,
      size: 1,
      sizeAttenuation: true,
      transparent: true,
      opacity: 1,
      vertexColors: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Custom shader for twinkling
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uPixelRatio = { value: state.pixelRatio };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          attribute float alpha;
          attribute float offset;
          uniform float uTime;
          uniform float uPixelRatio;
          varying float vAlpha;
          varying float vSize;
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vAlpha = alpha * (0.6 + 0.4 * sin(uTime * 0.5 + offset * 10.0));
          vSize = size;
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying float vAlpha;
          varying float vSize;
        `)
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          float dist = length(gl_PointCoord - 0.5);
          float circle = smoothstep(0.5, 0.0, dist);
          gl_FragColor = vec4(outgoingLight.rgb, circle * vAlpha);
        `);
    };

    const points = new THREE.Points(geometry, material);
    points.renderOrder = i; // far -> near
    state.scene.add(points);
    state.stars[i === 0 ? 'far' : i === 1 ? 'mid' : 'near'] = points;
  });
}

// ============================================================================
// RADIAL GLOW (full-screen quad with shader)
// ============================================================================
function createRadialGlow() {
  const theme = state.themes[state.currentTheme];

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2() },
      uColor1: { value: theme.glowColor },
      uColor2: { value: theme.glowColor2 },
      uIntensity: { value: state.reducedMotion ? 0 : 0.15 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 center = vec2(0.5, 0.35); // slightly above center
        vec2 uv = (gl_FragCoord.xy - center * uResolution) / min(uResolution.x, uResolution.y);
        float dist = length(uv);
        // Radial gradient with subtle animation
        float glow = uIntensity * (1.0 / (dist * 2.5 + 0.3));
        glow *= 0.8 + 0.2 * sin(uTime * 0.3);
        vec3 color = mix(uColor2, uColor1, smoothstep(0.5, 0.0, dist));
        gl_FragColor = vec4(color * glow, glow * 0.5);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });

  const quad = new THREE.Mesh(geometry, material);
  quad.renderOrder = -10; // behind everything
  state.scene.add(quad);
  state.glowQuad = quad;
}

// ============================================================================
// "2027" CENTERPIECE — Canvas Texture on Plane
// ============================================================================
async function createCenterpiece() {
  const theme = state.themes[state.currentTheme];

  // Create offscreen canvas at HiDPI
  const dpr = Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio);
  const canvasSize = 1024 * dpr;
  const canvas = document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext('2d');

  // Scale context for crisp rendering
  ctx.scale(dpr, dpr);
  const baseSize = 1024;

  // Draw "2027" with gradient + glow
  const fontSize = 480;
  ctx.font = `900 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Outer glow
  ctx.shadowColor = theme.glowColor.getStyle();
  ctx.shadowBlur = 60;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // Gradient fill
  const gradient = ctx.createLinearGradient(0, baseSize * 0.3, 0, baseSize * 0.7);
  gradient.addColorStop(0, '#fff8e7');
  gradient.addColorStop(0.3, theme.glowColor.getStyle());
  gradient.addColorStop(0.7, theme.glowColor2.getStyle());
  gradient.addColorStop(1, '#fff0c0');
  ctx.fillStyle = gradient;

  ctx.fillText('2027', baseSize / 2, baseSize / 2);

  // Rim highlight (second pass)
  ctx.shadowBlur = 0;
  ctx.strokeStyle = theme.textRim.getStyle();
  ctx.lineWidth = 4;
  ctx.strokeText('2027', baseSize / 2, baseSize / 2);

  // Create Three.js texture
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  state.centerpieceTexture = texture;

  // Geometry: Plane with slight curve for depth
  const geometry = new THREE.PlaneGeometry(CONFIG.textSize, CONFIG.textSize * 0.55, 20, 10);
  // Bend vertices slightly for subtle 3D feel
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = Math.sin(x * 0.3) * Math.cos(y * 0.3) * CONFIG.textDepth * 0.3;
    pos.setZ(i, z);
  }
  geometry.computeVertexNormals();

  // Material: Physical with emissive rim
  const material = new THREE.MeshPhysicalMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
    metalness: 0.3,
    roughness: 0.4,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    emissive: theme.textEmissive,
    emissiveIntensity: 0.15,
    emissiveMap: texture,
    transmission: 0.05,
    thickness: 0.1,
    ior: 1.5,
  });

  // Custom shader injection for rim lighting
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uRimColor = { value: theme.textRim };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `
        #include <common>
        uniform float uTime;
        uniform vec3 uRimColor;
        varying float vRim;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        // Gentle floating animation
        transformed.y += sin(uTime * 0.7 + position.x * 0.5) * 0.15;
        transformed.x += cos(uTime * 0.5 + position.y * 0.3) * 0.08;
        vNormal = normalMatrix * normal;
        vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
        vWorldPosition = worldPos.xyz;
        // Rim factor
        vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
        vRim = 1.0 - max(dot(vNormal, viewDir), 0.0);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform float uTime;
        uniform vec3 uRimColor;
        varying float vRim;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
      `)
      .replace('vec3 outgoingLight = vec3(0.0);', `
        vec3 outgoingLight = vec3(0.0);
        // Emissive pulse
        float pulse = 0.85 + 0.15 * sin(uTime * 1.2);
      `)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
        // Add rim glow
        float rim = pow(vRim, 3.0) * 0.6 * pulse;
        outgoingLight += uRimColor * rim;
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );
      `);
  };

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 2, -15);
  mesh.rotation.x = -0.1;
  mesh.renderOrder = 10;
  state.scene.add(mesh);
  state.centerpiece = mesh;
}

// ============================================================================
// BOKEH LANTERNS (gentle floating particles)
// ============================================================================
function createBokeh() {
  const theme = state.themes[state.currentTheme];
  const count = Math.round(CONFIG.bokehCount * state.particleScale);

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const amplitudes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 20 + Math.random() * 40;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 5;
    positions[i * 3 + 2] = r * Math.cos(phi) - 10;

    sizes[i] = rand(0.8, 2.5);
    const color = new THREE.Color(theme.bokehColors[randInt(0, theme.bokehColors.length - 1)]);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    speeds[i] = rand(0.15, 0.4);
    phases[i] = Math.random() * Math.PI * 2;
    amplitudes[i] = rand(0.5, 2.0);
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('amplitude', new THREE.BufferAttribute(amplitudes, 1));

  const material = new THREE.PointsMaterial({
    size: 1,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uPixelRatio = { value: state.pixelRatio };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `
        #include <common>
        attribute float speed;
        attribute float phase;
        attribute float amplitude;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vSize;
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float t = uTime * speed + phase;
        transformed.y += sin(t) * amplitude;
        transformed.x += cos(t * 0.7) * amplitude * 0.5;
        transformed.z += sin(t * 1.3) * amplitude * 0.3;
        vAlpha = 0.3 + 0.4 * sin(t * 2.0);
        vSize = size;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        varying float vAlpha;
        varying float vSize;
      `)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
        float dist = length(gl_PointCoord - 0.5);
        float circle = smoothstep(0.5, 0.05, dist);
        gl_FragColor = vec4(outgoingLight.rgb, circle * vAlpha * 0.6);
      `);
  };

  const points = new THREE.Points(geometry, material);
  points.renderOrder = 5;
  state.scene.add(points);
  state.bokeh = points;
}

// ============================================================================
// CONFETTI RIBBONS
// ============================================================================
function createConfetti() {
  const theme = state.themes[state.currentTheme];
  const count = Math.round(CONFIG.confettiCount * state.particleScale);

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const rotations = new Float32Array(count);
  const rotSpeeds = new Float32Array(count);
  const fallSpeeds = new Float32Array(count);
  const sways = new Float32Array(count);
  const swaySpeeds = new Float32Array(count);
  const swayPhases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = rand(-25, 25);
    positions[i * 3 + 1] = rand(15, 45);
    positions[i * 3 + 2] = rand(-25, 25);
    sizes[i] = rand(0.3, 0.8);
    const color = new THREE.Color(theme.confettiColors[randInt(0, theme.confettiColors.length - 1)]);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    rotations[i] = Math.random() * Math.PI * 2;
    rotSpeeds[i] = rand(-0.5, 0.5);
    fallSpeeds[i] = rand(0.02, 0.08);
    sways[i] = rand(0.5, 2.0);
    swaySpeeds[i] = rand(0.3, 0.8);
    swayPhases[i] = Math.random() * Math.PI * 2;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('rotation', new THREE.BufferAttribute(rotations, 1));
  geometry.setAttribute('rotSpeed', new THREE.BufferAttribute(rotSpeeds, 1));
  geometry.setAttribute('fallSpeed', new THREE.BufferAttribute(fallSpeeds, 1));
  geometry.setAttribute('sway', new THREE.BufferAttribute(sways, 1));
  geometry.setAttribute('swaySpeed', new THREE.BufferAttribute(swaySpeeds, 1));
  geometry.setAttribute('swayPhase', new THREE.BufferAttribute(swayPhases, 1));

  const material = new THREE.PointsMaterial({
    size: 1,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexColors: true,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uPixelRatio = { value: state.pixelRatio };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `
        #include <common>
        attribute float rotation;
        attribute float rotSpeed;
        attribute float fallSpeed;
        attribute float sway;
        attribute float swaySpeed;
        attribute float swayPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vRotation;
        varying vec2 vUv;
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float t = uTime;
        // Fall
        transformed.y -= t * fallSpeed * 5.0;
        // Sway
        transformed.x += sin(t * swaySpeed + swayPhase) * sway;
        transformed.z += cos(t * swaySpeed * 1.1 + swayPhase) * sway * 0.5;
        // Rotation
        vRotation = rotation + t * rotSpeed;
        // Reset when below ground
        if (transformed.y < -10.0) {
          transformed.y += 55.0;
          transformed.x = rand(-25.0, 25.0);
          transformed.z = rand(-25.0, 25.0);
        }
        vAlpha = 0.6 + 0.3 * sin(t * 3.0 + swayPhase);
        vSize = size;
        vUv = uv;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        varying float vAlpha;
        varying float vRotation;
        varying vec2 vUv;
        // Rotate UV for confetti orientation
        mat2 rotate2d(float angle) { return mat2(cos(angle), -sin(angle), sin(angle), cos(angle)); }
      `)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
        vec2 centered = vUv - 0.5;
        centered = rotate2d(vRotation) * centered;
        float dist = length(centered * vec2(2.0, 0.5)); // ribbon shape
        float alpha = smoothstep(1.0, 0.0, dist) * vAlpha;
        gl_FragColor = vec4(outgoingLight.rgb, alpha);
      `);
  };

  const points = new THREE.Points(geometry, material);
  points.renderOrder = 6;
  state.scene.add(points);
  state.confetti = points;
}

// ============================================================================
// FIREWORKS SYSTEM (InstancedBufferGeometry)
// ============================================================================
function initFireworkPool() {
  const theme = state.themes[state.currentTheme];
  const maxParticles = CONFIG.particlesPerBurst.desktop * CONFIG.maxFireworks;
  const poolSize = Math.min(maxParticles, 30000); // cap for memory

  // We'll create fireworks on demand, but pre-allocate a geometry pool
  // Each firework gets its own InstancedBufferGeometry for simplicity
  // (could share one big buffer but more complex)
}

function createFirework(targetX, targetY, isFinale = false) {
  if (state.reducedMotion) return;
  if (state.fireworks.length >= CONFIG.maxFireworks && !isFinale) return;

  const theme = state.themes[state.currentTheme];
  const particleCount = Math.round(
    (isFinale ? CONFIG.particlesPerBurst.desktop * 1.5 : CONFIG.particlesPerBurst.desktop) * state.particleScale
  );

  // Launch position (bottom of screen)
  const launchX = (Math.random() - 0.5) * 20;
  const launchZ = -30;
  const launchY = -15;

  // Target position (where explosion happens)
  const targetZ = -15 + (Math.random() - 0.5) * 10;
  const targetHeight = 8 + Math.random() * 12;

  // Velocity to reach target
  const dx = targetX - launchX;
  const dy = targetHeight - launchY;
  const dz = targetZ - launchZ;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const timeToTarget = dist / rand(CONFIG.burstSpeed.min, CONFIG.burstSpeed.max);
  const vx = dx / timeToTarget;
  const vy = dy / timeToTarget + 0.5 * CONFIG.gravity * timeToTarget; // compensate gravity
  const vz = dz / timeToTarget;

  // Pick palette colors for this firework
  const palette = theme.fireworkPalette;
  const colorA = palette[randInt(0, palette.length - 1)];
  const colorB = palette[randInt(0, palette.length - 1)];

  // Geometry
  const geometry = new THREE.InstancedBufferGeometry();
  const baseGeo = new THREE.SphereGeometry(0.05, 4, 4); // tiny quad-like sphere
  geometry.index = baseGeo.index;
  geometry.attributes.position = baseGeo.attributes.position;
  geometry.attributes.normal = baseGeo.attributes.normal;
  geometry.attributes.uv = baseGeo.attributes.uv;

  // Per-instance attributes
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);
  const lifetimes = new Float32Array(particleCount);
  const maxLifetimes = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);
  const colors = new Float32Array(particleCount * 3);
  const delays = new Float32Array(particleCount); // launch delay
  const types = new Float32Array(particleCount); // 0 = rocket, 1 = burst particle

  const now = state.clock.getElapsedTime();

  for (let i = 0; i < particleCount; i++) {
    // All start at launch position
    positions[i * 3] = launchX;
    positions[i * 3 + 1] = launchY;
    positions[i * 3 + 2] = launchZ;

    // First particle is the rocket (index 0)
    if (i === 0) {
      velocities[i * 3] = vx;
      velocities[i * 3 + 1] = vy;
      velocities[i * 3 + 2] = vz;
      lifetimes[i] = 0;
      maxLifetimes[i] = timeToTarget;
      sizes[i] = 0.4;
      colors[i * 3] = colorA.r;
      colors[i * 3 + 1] = colorA.g;
      colors[i * 3 + 2] = colorA.b;
      delays[i] = 0;
      types[i] = 0; // rocket
    } else {
      // Burst particles: initially dormant, will activate at explosion
      velocities[i * 3] = 0;
      velocities[i * 3 + 1] = 0;
      velocities[i * 3 + 2] = 0;
      lifetimes[i] = -rand(0, 0.5); // negative = waiting
      maxLifetimes[i] = rand(1.5, 3.5);
      sizes[i] = rand(0.15, 0.35);
      // Color gradient between colorA and colorB
      const t = Math.random();
      const c = new THREE.Color().lerpColors(colorA, colorB, t);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      delays[i] = timeToTarget + rand(0, 0.1);
      types[i] = 1; // burst
    }
  }

  geometry.setAttribute('instancePosition', new THREE.InstancedBufferAttribute(positions, 3));
  geometry.setAttribute('instanceVelocity', new THREE.InstancedBufferAttribute(velocities, 3));
  geometry.setAttribute('instanceLifetime', new THREE.InstancedBufferAttribute(lifetimes, 1));
  geometry.setAttribute('instanceMaxLifetime', new THREE.InstancedBufferAttribute(maxLifetimes, 1));
  geometry.setAttribute('instanceSize', new THREE.InstancedBufferAttribute(sizes, 1));
  geometry.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(colors, 3));
  geometry.setAttribute('instanceDelay', new THREE.InstancedBufferAttribute(delays, 1));
  geometry.setAttribute('instanceType', new THREE.InstancedBufferAttribute(types, 1));

  // Material with custom shader
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: now },
      uGravity: { value: CONFIG.gravity },
      uDrag: { value: CONFIG.drag },
      uPixelRatio: { value: state.pixelRatio },
      uExplosionTime: { value: timeToTarget },
      uExplosionPos: { value: new THREE.Vector3(targetX, targetHeight, targetZ) },
    },
    vertexShader: fireworkVertexShader(),
    fragmentShader: fireworkFragmentShader(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; // particles can be large
  mesh.renderOrder = 20;
  state.scene.add(mesh);

  // Track firework
  const firework = {
    mesh,
    geometry,
    material,
    particleCount,
    launchTime: now,
    explosionTime: now + timeToTarget,
    targetPos: new THREE.Vector3(targetX, targetHeight, targetZ),
    colorA,
    colorB,
    exploded: false,
    dead: false,
  };
  state.fireworks.push(firework);

  // Play launch sound
  playLaunchSound();

  return firework;
}

// Firework Vertex Shader
function fireworkVertexShader() {
  return `
    #include <common>
    #include <fog_pars_vertex>
    attribute vec3 instancePosition;
    attribute vec3 instanceVelocity;
    attribute float instanceLifetime;
    attribute float instanceMaxLifetime;
    attribute float instanceSize;
    attribute vec3 instanceColor;
    attribute float instanceDelay;
    attribute float instanceType; // 0=rocket, 1=burst
    uniform float uTime;
    uniform float uGravity;
    uniform float uDrag;
    uniform float uPixelRatio;
    uniform float uExplosionTime;
    uniform vec3 uExplosionPos;
    varying float vLife;
    varying vec3 vColor;
    varying float vSize;
    varying float vType;
    varying float vAlpha;
    void main() {
      float age = uTime - instanceDelay;
      float life = clamp(instanceLifetime + age, 0.0, instanceMaxLifetime);
      float maxLife = instanceMaxLifetime;
      vLife = life / maxLife;
      vColor = instanceColor;
      vType = instanceType;
      vec3 pos = instancePosition;
      vec3 vel = instanceVelocity;

      if (instanceType == 0.0) {
        // Rocket: simple ballistic
        if (age > 0.0) {
          vel.y += uGravity * age;
          vel *= uDrag;
          pos += vel * age;
        }
      } else {
        // Burst particle: wait for explosion
        if (age >= uExplosionTime) {
          float burstAge = age - uExplosionTime;
          if (instanceLifetime < 0.0) {
            // Initialize burst velocity on first frame after explosion
            vec3 dir = normalize(pos - uExplosionPos);
            if (length(dir) < 0.001) dir = vec3(0,1,0);
            float speed = mix(8.0, 20.0, fract(sin(dot(pos, vec3(12.9898,78.233,45.164))) * 43758.5453));
            vel = dir * speed + vec3(0, -2.0, 0); // slight downward bias
            pos = uExplosionPos;
          }
          vel.y += uGravity * burstAge;
          vel *= uDrag;
          pos += vel * burstAge;
        }
      }

      vSize = instanceSize * (1.0 - vLife * 0.5);
      vAlpha = (1.0 - vLife) * (instanceType == 0.0 ? 1.0 : 0.8);

      vec3 transformed = position * vSize + pos;
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      gl_PointSize = (300.0 * vSize / -mvPosition.z) * uPixelRatio;
      gl_Position = projectionMatrix * mvPosition;

      #include <fog_vertex>
    }
  `;
}

// Firework Fragment Shader
function fireworkFragmentShader() {
  return `
    #include <common>
    #include <fog_pars_fragment>
    varying float vLife;
    varying vec3 vColor;
    varying float vSize;
    varying float vType;
    varying float vAlpha;
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float dist = length(uv) * 2.0;
      // Soft particle with core
      float core = smoothstep(0.5, 0.0, dist);
      float halo = smoothstep(1.0, 0.5, dist) * 0.3;
      float alpha = (core + halo) * vAlpha;
      // Color shift over life (white hot core)
      vec3 color = mix(vec3(1.0), vColor, vLife);
      color = mix(color, vColor * 0.5, vLife * vLife);
      gl_FragColor = vec4(color, alpha);
      #include <fog_fragment>
    }
  `;
}

function updateFireworks(delta) {
  const now = state.clock.getElapsedTime();
  for (let i = state.fireworks.length - 1; i >= 0; i--) {
    const fw = state.fireworks[i];
    fw.material.uniforms.uTime.value = now;

    // Trigger explosion sound
    if (!fw.exploded && now >= fw.explosionTime) {
      fw.exploded = true;
      playExplosionSound(fw.colorA);
    }

    // Remove dead fireworks
    if (now - fw.launchTime > fw.explosionTime - fw.launchTime + 5) {
      state.scene.remove(fw.mesh);
      fw.geometry.dispose();
      fw.material.dispose();
      state.fireworks.splice(i, 1);
    }
  }
}

// ============================================================================
// AUDIO SYNTH (Web Audio API)
// ============================================================================
function initAudio() {
  try {
    state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    state.masterGain = state.audioCtx.createGain();
    state.masterGain.gain.value = CONFIG.masterVolume;
    state.masterGain.connect(state.audioCtx.destination);
  } catch (e) {
    console.warn('Web Audio not supported:', e);
  }
}

function unlockAudio() {
  if (state.audioUnlocked || !state.audioCtx) return;
  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume().then(() => {
      state.audioUnlocked = true;
      updateSoundButton();
    });
  } else {
    state.audioUnlocked = true;
    updateSoundButton();
  }
}

function playLaunchSound() {
  if (!state.soundEnabled || !state.audioUnlocked || !state.audioCtx) return;
  const t = state.audioCtx.currentTime;
  const osc = state.audioCtx.createOscillator();
  const gain = state.audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(200, t);
  osc.frequency.exponentialRampToValueAtTime(80, t + 0.3);
  gain.gain.setValueAtTime(0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  osc.connect(gain).connect(state.masterGain);
  osc.start(t);
  osc.stop(t + 0.4);
}

function playExplosionSound(color) {
  if (!state.soundEnabled || !state.audioUnlocked || !state.audioCtx) return;
  const t = state.audioCtx.currentTime;
  // Noise burst
  const bufferSize = state.audioCtx.sampleRate * 0.8;
  const buffer = state.audioCtx.createBuffer(1, bufferSize, state.audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
  }
  const noise = state.audioCtx.createBufferSource();
  noise.buffer = buffer;
  const noiseFilter = state.audioCtx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 800;
  noiseFilter.Q.value = 2;
  const noiseGain = state.audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.3, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
  noise.connect(noiseFilter).connect(noiseGain).connect(state.masterGain);
  noise.start(t);

  // Harmonic "sparkle" chirps
  for (let i = 0; i < 6; i++) {
    setTimeout(() => {
      if (!state.soundEnabled) return;
      const st = state.audioCtx.currentTime;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = 'sine';
      const freq = 600 + Math.random() * 1200;
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, st + 0.3);
      gain.gain.setValueAtTime(0.08, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.4);
      osc.connect(gain).connect(state.masterGain);
      osc.start(st);
      osc.stop(st + 0.4);
    }, i * 40);
  }
}

function playFinaleSound() {
  if (!state.soundEnabled || !state.audioUnlocked || !state.audioCtx) return;
  // Rapid sequence of explosions
  for (let i = 0; i < 12; i++) {
    setTimeout(() => playExplosionSound(new THREE.Color(0xffd700)), i * 80);
  }
}

// ============================================================================
// THEME SYSTEM
// ============================================================================
function setTheme(themeName) {
  if (!state.themes[themeName]) return;
  state.currentTheme = themeName;
  document.documentElement.setAttribute('data-theme', themeName);

  // Update Three.js objects
  const theme = state.themes[themeName];

  // Sky colors (background handled by CSS, but we can tint fog/glow)
  state.scene.background = theme.skyTop;

  // Radial glow
  if (state.glowQuad) {
    state.glowQuad.material.uniforms.uColor1.value = theme.glowColor;
    state.glowQuad.material.uniforms.uColor2.value = theme.glowColor2;
  }

  // Centerpiece material uniforms
  if (state.centerpiece) {
    state.centerpiece.material.uniforms.uRimColor.value = theme.textRim;
    state.centerpiece.material.emissive = theme.textEmissive;
    state.centerpiece.material.emissiveMap = state.centerpieceTexture;
    state.centerpiece.material.needsUpdate = true;
  }

  // Recreate bokeh/confetti with new colors (simple approach: recreate)
  recreateParticles();

  // Update UI buttons
  $$('.theme-btn').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.dataset.theme === themeName);
  });
}

function recreateParticles() {
  // Remove old
  if (state.bokeh) { state.scene.remove(state.bokeh); state.bokeh.geometry.dispose(); state.bokeh.material.dispose(); }
  if (state.confetti) { state.scene.remove(state.confetti); state.confetti.geometry.dispose(); state.confetti.material.dispose(); }
  // Create new
  createBokeh();
  createConfetti();
}

// ============================================================================
// COUNTDOWN
// ============================================================================
function getTimeUntilTarget() {
  const now = new Date();
  const target = new Date(CONFIG.targetDate);
  const diff = Math.floor((target - now) / 1000);
  return Math.max(0, diff);
}

function formatCountdown(seconds) {
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function updateCountdown() {
  if (!state.countdownActive) return;
  const diff = getTimeUntilTarget();
  if (state.countdownEl) state.countdownEl.textContent = formatCountdown(diff);
  if (diff === 0 && state.countdownActive) {
    state.countdownActive = false;
    // Trigger celebration
    triggerFinale();
    if (state.headlineEl) state.headlineEl.textContent = 'HAPPY NEW YEAR 2027! 🎆';
  }
}

// ============================================================================
// FINALE / FINALE VOLLEY
// ============================================================================
function triggerFinale() {
  if (state.reducedMotion) return;
  const count = isFinale ? 12 : 8;
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const targetX = rand(-15, 15);
      const targetY = rand(0.3, 0.8); // normalized screen Y
      createFirework(targetX, targetY, true);
    }, i * 120);
  }
  playFinaleSound();
}

// ============================================================================
// EVENT BINDING
// ============================================================================
function bindEvents() {
  // Resize
  window.addEventListener('resize', onResize, { passive: true });

  // Pointer move (parallax + firework targeting)
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });

  // Click/tap to launch firework
  window.addEventListener('click', onClick, { passive: true });

  // Keyboard
  window.addEventListener('keydown', onKeyDown);

  // Visibility change
  document.addEventListener('visibilitychange', onVisibilityChange);

  // UI Controls
  $('#btn-finale').addEventListener('click', () => { unlockAudio(); triggerFinale(); });
  $('#btn-sound').addEventListener('click', toggleSound);
  $$('.theme-btn').forEach(btn => btn.addEventListener('click', () => setTheme(btn.dataset.theme)));
  $('#countdown-toggle').addEventListener('change', (e) => {
    state.countdownActive = e.target.checked;
    if (state.countdownActive) updateCountdown();
  });
  $('#btn-apply-message').addEventListener('click', applyCustomMessage);
  $('#custom-message').addEventListener('keydown', (e) => { if (e.key === 'Enter') applyCustomMessage(); });
  state.greetingEl?.addEventListener('blur', () => { /* custom greeting saved via contenteditable */ });

  // Initial countdown
  updateCountdown();
  setInterval(updateCountdown, 1000);
}

function onResize() {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  state.pixelRatio = Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio);

  if (state.renderer) {
    state.renderer.setPixelRatio(state.pixelRatio);
    state.renderer.setSize(state.width, state.height);
  }
  if (state.camera) {
    state.camera.aspect = state.width / state.height;
    state.camera.updateProjectionMatrix();
  }
  if (state.glowQuad) {
    state.glowQuad.material.uniforms.uResolution.value.set(state.width, state.height);
  }
  // Update pixel ratio uniforms
  updatePixelRatioUniforms();
}

function updatePixelRatioUniforms() {
  const pr = state.pixelRatio;
  [state.stars.far, state.stars.mid, state.stars.near, state.bokeh, state.confetti].forEach(obj => {
    if (obj?.material?.uniforms?.uPixelRatio) obj.material.uniforms.uPixelRatio.value = pr;
  });
  state.fireworks.forEach(fw => { if (fw.material.uniforms.uPixelRatio) fw.material.uniforms.uPixelRatio.value = pr; });
}

function onPointerMove(e) {
  // Normalized device coordinates for parallax
  state.pointerTarget.x = (e.clientX / state.width) * 2 - 1;
  state.pointerTarget.y = -(e.clientY / state.height) * 2 + 1;
}

function onPointerDown() { unlockAudio(); }

function onClick(e) {
  unlockAudio();
  if (state.reducedMotion) return;
  // Don't launch if clicking UI
  if (e.target.closest('.controls, .overlay, .message-input')) return;
  // Convert click to world target
  const rect = state.renderer.domElement.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  // Raycast to a plane at centerpiece depth
  state.raycaster.setFromCamera(new THREE.Vector2(x, y), state.camera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 15);
  const target = new THREE.Vector3();
  state.raycaster.ray.intersectPlane(plane, target);
  createFirework(target.x, target.y);
}

function onKeyDown(e) {
  // Ignore if typing in input
  if (e.target.tagName === 'INPUT' || e.target.isContentEditable) return;

  unlockAudio();
  switch (e.code) {
    case 'Space': e.preventDefault(); triggerFinale(); break;
    case 'KeyM': toggleSound(); break;
    case 'ArrowLeft': cycleTheme(-1); break;
    case 'ArrowRight': cycleTheme(1); break;
  }
}

function cycleTheme(dir) {
  const themes = Object.keys(state.themes);
  const idx = themes.indexOf(state.currentTheme);
  const next = themes[(idx + dir + themes.length) % themes.length];
  setTheme(next);
}

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  updateSoundButton();
  if (state.soundEnabled) unlockAudio();
}

function updateSoundButton() {
  const btn = $('#btn-sound');
  const onIcon = btn.querySelector('.icon-sound-on');
  const offIcon = btn.querySelector('.icon-sound-off');
  btn.setAttribute('aria-pressed', state.soundEnabled);
  if (state.soundEnabled) { onIcon.hidden = false; offIcon.hidden = true; }
  else { onIcon.hidden = true; offIcon.hidden = false; }
}

function applyCustomMessage() {
  const input = $('#custom-message');
  const msg = input.value.trim();
  if (msg) {
    state.greetingEl.textContent = msg;
    $('#fallback-greeting').textContent = msg;
    input.value = '';
    input.blur();
  }
}

function onVisibilityChange() {
  if (document.hidden) {
    cancelAnimationFrame(state.animationId);
    state.animationId = null;
    if (state.audioCtx?.state === 'running') state.audioCtx.suspend();
  } else {
    if (!state.animationId) animate();
    if (state.audioCtx?.state === 'suspended' && state.soundEnabled) state.audioCtx.resume();
  }
}

function onFirstTab() {
  $('#keyboard-hint').hidden = false;
  setTimeout(() => { $('#keyboard-hint').hidden = true; }, 5000);
}

// ============================================================================
// ANIMATION LOOP
// ============================================================================
function animate() {
  state.animationId = requestAnimationFrame(animate);

  const delta = state.clock.getDelta();
  const elapsed = state.clock.getElapsedTime();

  // FPS monitoring (sampled)
  state.frameCount++;
  if (elapsed - state.lastFpsUpdate >= 1.0) {
    state.fps = state.frameCount / (elapsed - state.lastFpsUpdate);
    state.frameCount = 0;
    state.lastFpsUpdate = elapsed;
    // Dynamic quality scaling
    if (state.fps < 30 && state.particleScale > 0.15) {
      state.particleScale = Math.max(0.15, state.particleScale - 0.1);
      recreateParticles();
      state.isLowEnd = true;
    } else if (state.fps > 55 && state.particleScale < 1 && !state.isMobile) {
      state.particleScale = Math.min(1, state.particleScale + 0.05);
    }
  }

  // Skip heavy animation if reduced motion
  if (!state.reducedMotion) {
    // Pointer parallax (smooth follow)
    state.pointer.x = lerp(state.pointer.x, state.pointerTarget.x, 0.05);
    state.pointer.y = lerp(state.pointer.y, state.pointerTarget.y, 0.05);

    // Camera subtle parallax
    if (state.controls) {
      const targetOffset = new THREE.Vector3(
        state.pointer.x * CONFIG.parallaxStrength * CONFIG.camDist,
        -state.pointer.y * CONFIG.parallaxStrength * CONFIG.camDist * 0.5,
        0
      );
      state.controls.target.lerp(targetOffset, 0.02);
    }

    // Starfield slow rotation
    [state.stars.far, state.stars.mid, state.stars.near].forEach((stars, i) => {
      if (stars) {
        stars.rotation.y += delta * 0.0005 * (i + 1);
        stars.rotation.x += delta * 0.0002 * (i + 1);
        if (stars.material.uniforms?.uTime) stars.material.uniforms.uTime.value = elapsed;
      }
    });

    // Radial glow pulse
    if (state.glowQuad) state.glowQuad.material.uniforms.uTime.value = elapsed;

    // Centerpiece floating
    if (state.centerpiece) {
      state.centerpiece.material.uniforms.uTime.value = elapsed;
      state.centerpiece.rotation.y += delta * 0.02;
    }

    // Bokeh
    if (state.bokeh?.material.uniforms?.uTime) state.bokeh.material.uniforms.uTime.value = elapsed;

    // Confetti
    if (state.confetti?.material.uniforms?.uTime) state.confetti.material.uniforms.uTime.value = elapsed;

    // Fireworks
    updateFireworks(delta);
  }

  // Controls damping
  if (state.controls) state.controls.update();

  // Render
  if (state.renderer && state.scene && state.camera) {
    state.renderer.render(state.scene, state.camera);
  }
}

// ============================================================================
// CLEANUP / DISPOSE
// ============================================================================
function dispose() {
  cancelAnimationFrame(state.animationId);

  // Remove event listeners
  window.removeEventListener('resize', onResize);
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerdown', onPointerDown);
  window.removeEventListener('click', onClick);
  window.removeEventListener('keydown', onKeyDown);
  document.removeEventListener('visibilitychange', onVisibilityChange);

  // Dispose Three.js objects
  const disposeObj = (obj) => {
    if (!obj) return;
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
    if (obj.texture) obj.texture.dispose();
  };

  // Stars
  Object.values(state.stars).forEach(disposeObj);
  // Glow
  disposeObj(state.glowQuad);
  // Centerpiece
  disposeObj(state.centerpiece);
  if (state.centerpieceTexture) state.centerpieceTexture.dispose();
  // Bokeh & Confetti
  disposeObj(state.bokeh);
  disposeObj(state.confetti);
  // Fireworks
  state.fireworks.forEach(fw => { disposeObj(fw.mesh); });
  state.fireworks = [];

  // Renderer
  if (state.renderer) {
    state.renderer.dispose();
    state.renderer.forceContextLoss();
    state.renderer.domElement.remove();
  }

  // Audio
  if (state.audioCtx) state.audioCtx.close();

  // Clear state
  state = null;
}

// Expose for debugging
window.__NYE2027__ = { state, dispose, setTheme, triggerFinale };

// ============================================================================
// START
// ============================================================================
init().catch(err => {
  console.error('Initialization failed:', err);
  showFallback();
});