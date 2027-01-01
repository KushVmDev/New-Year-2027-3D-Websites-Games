/**
 * Happy New Year 2027 - 3D Interactive Three.js Scene
 * Features: Procedurally sculpted 3D "2027", physics fireworks, Web Audio synth, themes.
 */

// ============================================================================
// 1. Web Audio Synthesizer (Zero asset dependency)
// ============================================================================
class SoundController {
  constructor() {
    this.ctx = null;
    this.muted = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.init();
    this.muted = !this.muted;
    return this.muted;
  }

  // Synthesized ascending whistle for rocket trail
  playLaunch() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.8);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.85);
  }

  // Synthesized low-frequency sub pop with sparkling high crackle
  playBurst() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Sub Bass Boom
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);

    oscGain.gain.setValueAtTime(0.35, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    // Crackle noise burst
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(3, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    noise.start(now);
  }
}

// ============================================================================
// 2. Color Palettes & Themes
// ============================================================================
const THEMES = {
  gold: {
    digitColor: 0xffdf78,
    digitEmissive: 0x543d0e,
    particlePalette: [0xffe082, 0xffd54f, 0xffca28, 0xffffff, 0xffa000],
    lanternColor: 0xffca28,
    ambientColor: 0x1a2130,
    pointLight: 0xffe89e
  },
  aurora: {
    digitColor: 0x80ffdb,
    digitEmissive: 0x054a49,
    particlePalette: [0x00f5d4, 0x7b2cbf, 0x00bbf9, 0xf15bb5, 0xffffff],
    lanternColor: 0x00f5d4,
    ambientColor: 0x041f27,
    pointLight: 0x80ffdb
  },
  crimson: {
    digitColor: 0xff6b8b,
    digitEmissive: 0x4a0a1a,
    particlePalette: [0xff0054, 0xff5400, 0xffd166, 0xff70a6, 0xffffff],
    lanternColor: 0xff3366,
    ambientColor: 0x240510,
    pointLight: 0xff6b8b
  }
};

let currentTheme = THEMES.gold;
const sound = new SoundController();

// ============================================================================
// 3. Three.js Scene Setup & Sculpted Numerals
// ============================================================================
const container = document.getElementById('webgl-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x030712, 0.025);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 16);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(currentTheme.ambientColor, 1.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff7e6, 2.0);
dirLight.position.set(8, 12, 10);
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.5);
rimLight.position.set(-8, -6, -8);
scene.add(rimLight);

const centerPointLight = new THREE.PointLight(currentTheme.pointLight, 2.5, 25);
centerPointLight.position.set(0, 0, 4);
scene.add(centerPointLight);

// Build Centerpiece 3D Sculpted Typography ("2027") via Procedural Shapes
function createNumeralShape(char) {
  const shape = new THREE.Shape();
  if (char === '2') {
    shape.moveTo(0, 0);
    shape.lineTo(1.15, 0);
    shape.lineTo(1.15, 0.32);
    shape.lineTo(0.42, 0.32);
    shape.lineTo(0.85, 0.95);
    shape.bezierCurveTo(1.25, 1.35, 1.25, 1.85, 0.75, 2.05);
    shape.bezierCurveTo(0.15, 2.15, -0.05, 1.6, 0.0, 1.45);
    shape.lineTo(0.35, 1.45);
    shape.bezierCurveTo(0.35, 1.65, 0.5, 1.76, 0.7, 1.72);
    shape.bezierCurveTo(0.9, 1.62, 0.9, 1.35, 0.65, 1.05);
    shape.lineTo(0.0, 0.22);
  } else if (char === '0') {
    shape.moveTo(0.6, 0);
    shape.bezierCurveTo(1.25, 0, 1.25, 2.05, 0.6, 2.05);
    shape.bezierCurveTo(-0.05, 2.05, -0.05, 0, 0.6, 0);
    const hole = new THREE.Path();
    hole.moveTo(0.6, 0.38);
    hole.bezierCurveTo(0.88, 0.38, 0.88, 1.67, 0.6, 1.67);
    hole.bezierCurveTo(0.32, 1.67, 0.32, 0.38, 0.6, 0.38);
    shape.holes.push(hole);
  } else if (char === '7') {
    shape.moveTo(0, 1.73);
    shape.lineTo(0, 2.05);
    shape.lineTo(1.15, 2.05);
    shape.lineTo(0.48, 0);
    shape.lineTo(0.12, 0);
    shape.lineTo(0.82, 1.73);
  }
  return shape;
}

const extrudeSettings = {
  depth: 0.35,
  bevelEnabled: true,
  bevelSegments: 5,
  steps: 2,
  bevelSize: 0.07,
  bevelThickness: 0.08
};

const digitMaterial = new THREE.MeshPhysicalMaterial({
  color: currentTheme.digitColor,
  emissive: currentTheme.digitEmissive,
  emissiveIntensity: 0.45,
  metalness: 0.85,
  roughness: 0.25,
  clearcoat: 0.6,
  clearcoatRoughness: 0.2
});

const centerpieceGroup = new THREE.Group();
const digitChars = ['2', '0', '2', '7'];
const digitOffsets = [-3.6, -1.2, 1.2, 3.6];

digitChars.forEach((char, idx) => {
  const shape = createNumeralShape(char);
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();
  const mesh = new THREE.Mesh(geo, digitMaterial);
  mesh.position.x = digitOffsets[idx];
  mesh.scale.set(1.7, 1.7, 1.7);
  centerpieceGroup.add(mesh);
});

// Halo Ring around the centerpiece
const haloGeo = new THREE.TorusGeometry(7.2, 0.035, 16, 100);
const haloMat = new THREE.MeshBasicMaterial({
  color: currentTheme.digitColor,
  transparent: true,
  opacity: 0.35,
  blending: THREE.AdditiveBlending
});
const haloMesh = new THREE.Mesh(haloGeo, haloMat);
haloMesh.rotation.x = Math.PI * 0.42;
centerpieceGroup.add(haloMesh);

scene.add(centerpieceGroup);

// Deep Starfield
const starCount = 1400;
const starGeo = new THREE.BufferGeometry();
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount * 3; i += 3) {
  starPositions[i] = (Math.random() - 0.5) * 80;
  starPositions[i + 1] = (Math.random() - 0.5) * 60;
  starPositions[i + 2] = -15 - Math.random() * 40;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.14,
  transparent: true,
  opacity: 0.75
});
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// Floating Bokeh Lanterns
const lanternCount = 35;
const lanternGeo = new THREE.BufferGeometry();
const lanternPos = new Float32Array(lanternCount * 3);
const lanternSpeeds = [];

for (let i = 0; i < lanternCount; i++) {
  lanternPos[i * 3] = (Math.random() - 0.5) * 24;
  lanternPos[i * 3 + 1] = -10 + Math.random() * 20;
  lanternPos[i * 3 + 2] = -4 - Math.random() * 12;
  lanternSpeeds.push({
    y: 0.008 + Math.random() * 0.015,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: 0.02 + Math.random() * 0.02
  });
}
lanternGeo.setAttribute('position', new THREE.BufferAttribute(lanternPos, 3));
const lanternMat = new THREE.PointsMaterial({
  color: currentTheme.lanternColor,
  size: 0.45,
  transparent: true,
  opacity: 0.45,
  blending: THREE.AdditiveBlending
});
const lanterns = new THREE.Points(lanternGeo, lanternMat);
scene.add(lanterns);

// ============================================================================
// 4. Interactive Physics Fireworks System
// ============================================================================
const activeFireworks = [];
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const PARTICLE_PER_BURST = isMobile ? 65 : 130;

class Firework {
  constructor(startX, startY, startZ, targetX, targetY, targetZ, theme) {
    this.stage = 'rocket';
    this.pos = new THREE.Vector3(startX, startY, startZ);
    this.target = new THREE.Vector3(targetX, targetY, targetZ);
    this.theme = theme;
    this.dead = false;

    // Rocket trajectory calculation
    const dir = new THREE.Vector3().subVectors(this.target, this.pos);
    const dist = dir.length();
    this.speed = 18;
    this.vel = dir.normalize().multiplyScalar(this.speed);
    this.totalTime = dist / this.speed;
    this.elapsed = 0;

    // Rocket trail mesh
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([this.pos.x, this.pos.y, this.pos.z]), 3));
    const rMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.35,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
    this.mesh = new THREE.Points(rGeo, rMat);
    scene.add(this.mesh);

    sound.playLaunch();
  }

  explode() {
    this.stage = 'particles';
    scene.remove(this.mesh);
    this.mesh.geometry.dispose();

    const pCount = PARTICLE_PER_BURST;
    const positions = new Float32Array(pCount * 3);
    const colors = new Float32Array(pCount * 3);
    this.particles = [];

    const palette = this.theme.particlePalette;

    for (let i = 0; i < pCount; i++) {
      positions[i * 3] = this.pos.x;
      positions[i * 3 + 1] = this.pos.y;
      positions[i * 3 + 2] = this.pos.z;

      // Spherical distribution with random velocity
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 3.5 + Math.random() * 5.0;

      this.particles.push({
        vx: speed * Math.sin(phi) * Math.cos(theta),
        vy: speed * Math.sin(phi) * Math.sin(theta),
        vz: speed * Math.cos(phi),
        life: 1.0,
        decay: 0.012 + Math.random() * 0.014
      });

      // Randomized palette color
      const hex = palette[Math.floor(Math.random() * palette.length)];
      const c = new THREE.Color(hex);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.32,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.mesh = new THREE.Points(pGeo, pMat);
    scene.add(this.mesh);

    sound.playBurst();

    // Subtle momentary glow accent on 2027
    centerPointLight.intensity = 5.0;
  }

  update(delta) {
    if (this.dead) return;

    if (this.stage === 'rocket') {
      this.elapsed += delta;
      this.pos.addScaledVector(this.vel, delta);
      const posAttr = this.mesh.geometry.attributes.position;
      posAttr.setXYZ(0, this.pos.x, this.pos.y, this.pos.z);
      posAttr.needsUpdate = true;

      if (this.elapsed >= this.totalTime) {
        this.explode();
      }
    } else if (this.stage === 'particles') {
      const posAttr = this.mesh.geometry.attributes.position;
      let allDead = true;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.life > 0) {
          allDead = false;
          p.life -= p.decay;

          // Gravity and drag
          p.vy -= 4.2 * delta;
          p.vx *= 0.975;
          p.vy *= 0.975;
          p.vz *= 0.975;

          const idx = i * 3;
          posAttr.array[idx] += p.vx * delta;
          posAttr.array[idx + 1] += p.vy * delta;
          posAttr.array[idx + 2] += p.vz * delta;
        }
      }
      posAttr.needsUpdate = true;

      this.mesh.material.opacity -= delta * 0.7;

      if (allDead || this.mesh.material.opacity <= 0.02) {
        this.dispose();
      }
    }
  }

  dispose() {
    this.dead = true;
    if (this.mesh) {
      scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
  }
}

// Helper to launch fireworks from bottom of scene toward 3D position
function launchFirework(targetVec) {
  const startX = (Math.random() - 0.5) * 12;
  const startY = -12;
  const startZ = -2 + (Math.random() - 0.5) * 4;
  activeFireworks.push(new Firework(startX, startY, startZ, targetVec.x, targetVec.y, targetVec.z, currentTheme));
}

// Convert screen pointer coordinates to 3D world space at z = 0
const raycaster = new THREE.Raycaster();
const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const pointer = new THREE.Vector2();

function onPointerLaunch(e) {
  // Ignore clicks inside glass panels/buttons
  if (e.target.closest('.glass-panel')) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const target = new THREE.Vector3();
  raycaster.ray.intersectPlane(planeZ, target);

  if (target) {
    launchFirework(target);
  }
}

window.addEventListener('pointerdown', onPointerLaunch);

// Ambient automatic firework launches
let autoTimer = 0;
function handleAutoFireworks(delta) {
  autoTimer += delta;
  if (autoTimer > 2.2) {
    autoTimer = 0;
    const rndX = (Math.random() - 0.5) * 16;
    const rndY = 1 + Math.random() * 6;
    const rndZ = (Math.random() - 0.5) * 6;
    launchFirework(new THREE.Vector3(rndX, rndY, rndZ));
  }
}

// Grand Finale volley
function launchFinale() {
  for (let i = 0; i < 9; i++) {
    setTimeout(() => {
      const angle = (i / 8) * Math.PI - Math.PI / 2;
      const targetX = Math.sin(angle) * 10 + (Math.random() - 0.5) * 3;
      const targetY = 2 + Math.cos(angle) * 4 + Math.random() * 3;
      launchFirework(new THREE.Vector3(targetX, targetY, (Math.random() - 0.5) * 4));
    }, i * 180);
  }
}

// ============================================================================
// 5. Parallax, Motion Preference & Render Loop
// ============================================================================
const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

window.addEventListener('pointermove', (e) => {
  if (prefersReducedMotion) return;
  mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2.0;
  mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 1.5;
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsedTime = clock.getElapsedTime();

  // Smooth camera orbit/pointer parallax
  if (!prefersReducedMotion) {
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    camera.position.x = mouse.x * 2.2;
    camera.position.y = -mouse.y * 1.5;
    camera.lookAt(0, 0, 0);
  }

  // Centerpiece gentle floating motion
  centerpieceGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.22;
  centerpieceGroup.rotation.y = Math.sin(elapsedTime * 0.8) * 0.08;
  haloMesh.rotation.z += 0.005;

  // Slowly fade point light back to normal
  centerPointLight.intensity += (2.5 - centerPointLight.intensity) * 0.08;

  // Floating background lanterns
  const posArr = lanterns.geometry.attributes.position.array;
  for (let i = 0; i < lanternCount; i++) {
    lanternPos[i * 3 + 1] += lanternSpeeds[i].y;
    lanternSpeeds[i].sway += lanternSpeeds[i].swaySpeed;
    lanternPos[i * 3] += Math.sin(lanternSpeeds[i].sway) * 0.012;

    if (lanternPos[i * 3 + 1] > 14) {
      lanternPos[i * 3 + 1] = -12;
      lanternPos[i * 3] = (Math.random() - 0.5) * 24;
    }
  }
  lanterns.geometry.attributes.position.needsUpdate = true;

  // Update fireworks
  handleAutoFireworks(delta);
  for (let i = activeFireworks.length - 1; i >= 0; i--) {
    activeFireworks[i].update(delta);
    if (activeFireworks[i].dead) {
      activeFireworks.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

animate();

// Window Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// ============================================================================
// 6. UI Controls & Countdown Logic
// ============================================================================
// Live Countdown to 2027 (with celebration mode fallback)
const targetDate = new Date('January 1, 2027 00:00:00').getTime();
const daysEl = document.getElementById('days');
const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');
const headlineEl = document.getElementById('headline');

function updateCountdown() {
  const now = new Date().getTime();
  const diff = targetDate - now;

  if (diff <= 0) {
    daysEl.textContent = '00';
    hoursEl.textContent = '00';
    minutesEl.textContent = '00';
    secondsEl.textContent = '00';
    headlineEl.textContent = 'HAPPY NEW YEAR 2027!';
    return;
  }

  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);

  daysEl.textContent = String(d).padStart(2, '0');
  hoursEl.textContent = String(h).padStart(2, '0');
  minutesEl.textContent = String(m).padStart(2, '0');
  secondsEl.textContent = String(s).padStart(2, '0');
}
setInterval(updateCountdown, 1000);
updateCountdown();

// Button: Finale
document.getElementById('btn-finale').addEventListener('click', (e) => {
  e.stopPropagation();
  sound.init();
  launchFinale();
});

// Button: Sound Toggle
const soundBtn = document.getElementById('btn-sound');
const soundIcon = document.getElementById('sound-icon');
const soundLabel = document.getElementById('sound-label');

soundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = sound.toggle();
  soundIcon.textContent = muted ? '🔇' : '🔊';
  soundLabel.textContent = muted ? 'Muted' : 'Sound On';
  soundBtn.classList.toggle('primary-btn', !muted);
});

// Theme Switcher
const themeSelect = document.getElementById('theme-select');
themeSelect.addEventListener('change', (e) => {
  const themeName = e.target.value;
  document.body.setAttribute('data-theme', themeName);
  currentTheme = THEMES[themeName];

  // Update 3D materials dynamically
  digitMaterial.color.setHex(currentTheme.digitColor);
  digitMaterial.emissive.setHex(currentTheme.digitEmissive);
  haloMat.color.setHex(currentTheme.digitColor);
  lanternMat.color.setHex(currentTheme.lanternColor);
  ambientLight.color.setHex(currentTheme.ambientColor);
  centerPointLight.color.setHex(currentTheme.pointLight);
});

// Custom Greeting Input
const greetingInput = document.getElementById('custom-greeting');
const subheadingEl = document.getElementById('subheading');
greetingInput.addEventListener('input', (e) => {
  subheadingEl.textContent = e.target.value.trim() || 'May this year sparkle with joy, courage, and endless horizons.';
});

// Remove tap hint upon first user interaction
window.addEventListener('pointerdown', () => {
  const hint = document.getElementById('tap-hint');
  if (hint && hint.style.display !== 'none') {
    hint.style.opacity = '0';
    setTimeout(() => { hint.style.display = 'none'; }, 400);
  }
}, { once: true });