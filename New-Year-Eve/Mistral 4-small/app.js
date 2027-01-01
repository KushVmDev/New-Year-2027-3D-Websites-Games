// // Happy New Year 2027 - Three.js Interactive Scene
// Uses CDN-loaded Three.js via import map

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';

// --- Constants ---
const COLORS = {
  gold: 0xffd700,
  neon: 0x00f7ff,
  crimson: 0xff2a6d,
  white: 0xffffff,
  purple: 0x8a2be2,
};

const THEMES = [
  { name: 'Midnight Gold', bg: 0x0a0a1a, accent: COLORS.gold, starColor: 0xaaaaaa },
  { name: 'Neon Aurora', bg: 0x050510, accent: COLORS.neon, starColor: 0x00f7ff },
  { name: 'Royal Crimson', bg: 0x12000a, accent: COLORS.crimson, starColor: 0xff6b9d },
];

let currentThemeIndex = 0;
let scene, camera, renderer, controls;
let textMesh, fireworks = [], stars = [], audioContext, gainNode, oscillator;
let clock = new THREE.Clock();
let isSoundOn = false;
let font;

// --- DOM Elements ---
const greetingEl = document.getElementById('greeting');
const soundToggleBtn = document.getElementById('soundToggle');
const themeSwitcherBtn = document.getElementById('themeSwitcher');
const launchFinaleBtn = document.getElementById('launchFinale');
const customMessageInput = document.getElementById('customMessage');

// --- Initialize ---
init();
animate();

// --- Setup Scene ---
function init() {
  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(THEMES[currentThemeIndex].bg);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 15);

  // Renderer
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('sceneCanvas'), antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;

  // Controls (for debugging, disabled in final)
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI * 0.9;
  controls.minDistance = 5;
  controls.maxDistance = 30;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 10, 7);
  directionalLight.castShadow = true;
  scene.add(directionalLight);

  // Stars (depth layers)
  createStars();

  // Load font and create 2027 text
  loadFont();

  // Audio setup
  setupAudio();

  // UI Events
  soundToggleBtn.addEventListener('click', toggleSound);
  themeSwitcherBtn.addEventListener('click', switchTheme);
  launchFinaleBtn.addEventListener('click', launchFinale);
  customMessageInput.addEventListener('input', updateGreeting);

  // Resize
  window.addEventListener('resize', onWindowResize);

  // Click to launch firework
  renderer.domElement.addEventListener('click', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    launchFirework(x, y);
  });
}

// --- Load Font ---
function loadFont() {
  const loader = new FontLoader();
  loader.load('https://threejs.org/examples/fonts/helvetiker_regular.typeface.json', (fontLoaded) => {
    font = fontLoaded;
    createText();
  }, undefined, (err) => {
    console.error('Font load failed:', err);
    // Fallback: use simple box
    createFallbackText();
  });
}

// --- Create 2027 Text ---
function createText() {
  if (!font) return;

  const textGeometry = new TextGeometry('2027', {
    font: font,
    size: 2.5,
    height: 0.5,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelOffset: 0,
    bevelSegments: 5,
  });

  const textMaterial = new THREE.MeshStandardMaterial({
    color: THEMES[currentThemeIndex].accent,
    emissive: THEMES[currentThemeIndex].accent,
    emissiveIntensity: 0.5,
    metalness: 0.8,
    roughness: 0.3,
  });

  textMesh = new THREE.Mesh(textGeometry, textMaterial);
  textMesh.position.set(0, 0, 0);
  textMesh.castShadow = true;
  scene.add(textMesh);

  // Add subtle floating animation
  textMesh.userData.floatSpeed = 0.002;
  textMesh.userData.floatDir = new THREE.Vector3(0, 1, 0);
}

// Fallback if font fails
function createFallbackText() {
  const geometry = new THREE.BoxGeometry(3, 1, 0.5);
  const material = new THREE.MeshStandardMaterial({
    color: THEMES[currentThemeIndex].accent,
    emissive: THEMES[currentThemeIndex].accent,
    emissiveIntensity: 0.5,
    metalness: 0.8,
    roughness: 0.3,
  });
  textMesh = new THREE.Mesh(geometry, material);
  textMesh.position.set(0, 0, 0);
  scene.add(textMesh);
}

// --- Stars (depth layers) ---
function createStars() {
  const starCount = 300;
  const layers = 3;

  for (let l = 0; l < layers; l++) {
    const count = Math.floor(starCount / layers);
    const distance = 20 + l * 20;
    const size = 0.5 + l * 0.3;

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * distance * 2;
      const y = (Math.random() - 0.5) * distance * 2;
      const z = (Math.random() - 0.5) * distance * 2;

      const starGeometry = new THREE.SphereGeometry(size * 0.1, 8, 8);
      const starMaterial = new THREE.MeshBasicMaterial({
        color: THEMES[currentThemeIndex].starColor,
        transparent: true,
        opacity: 0.8,
      });
      const star = new THREE.Mesh(starGeometry, starMaterial);
      star.position.set(x, y, z);
      scene.add(star);
      stars.push(star);
    }
  }
}

// --- Firework System ---
class Firework {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.particles = [];
    this.age = 0;
    this.maxAge = 120;
    this.exploded = false;
    this.trail = [];
    this.trailLength = 10;

    this.createParticles();
  }

  createParticles() {
    const particleCount = 100;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = this.x;
      positions[i * 3 + 1] = this.y;
      positions[i * 3 + 2] = 0;

      colors[i * 3] = this.color.r;
      colors[i * 3 + 1] = this.color.g;
      colors[i * 3 + 2] = this.color.b;

      sizes[i] = 0.1 + Math.random() * 0.2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.Points(geometry, material);
    scene.add(this.mesh);
  }

  update() {
    if (this.exploded) {
      this.age++;
      if (this.age >= this.maxAge) {
        scene.remove(this.mesh);
        return false;
      }

      // Update particle positions with gravity and drag
      const positions = this.mesh.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += (Math.random() - 0.5) * 0.05;
        positions[i + 1] += 0.05; // gravity
        positions[i + 2] += (Math.random() - 0.5) * 0.05;

        // Fade out
        const opacity = 1 - this.age / this.maxAge;
        this.mesh.material.opacity = opacity;
      }
      this.mesh.geometry.attributes.position.needsUpdate = true;
    } else {
      // Explode
      this.explode();
    }
    return true;
  }

  explode() {
    this.exploded = true;
    const positions = this.mesh.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] += (Math.random() - 0.5) * 0.5;
      positions[i + 1] += (Math.random() - 0.5) * 0.5;
      positions[i + 2] += (Math.random() - 0.5) * 0.5;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;

    if (isSoundOn) playSound();
  }
}

// --- Launch Firework from Screen Coords ---
function launchFirework(x, y) {
  // Convert screen to world (approximate)
  const vector = new THREE.Vector3(x, y, 0.5);
  vector.unproject(camera);
  const dir = vector.sub(camera.position).normalize();
  const distance = 10;
  const pos = camera.position.clone().add(dir.multiplyScalar(distance));

  const color = new THREE.Color().setHSL(Math.random(), 0.8, 0.6);
  const firework = new Firework(pos.x, pos.y, color);
  fireworks.push(firework);
}

// --- Launch Finale: Burst of 20 fireworks ---
function launchFinale() {
  for (let i = 0; i < 20; i++) {
    setTimeout(() => {
      const angle = (i / 20) * Math.PI * 2;
      const x = Math.cos(angle) * 5;
      const y = Math.sin(angle) * 5;
      const color = new THREE.Color().setHSL(i / 20, 0.8, 0.6);
      const firework = new Firework(x, y, color);
      fireworks.push(firework);
    }, i * 100);
  }
}

// --- Audio System ---
function setupAudio() {
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    gainNode = audioContext.createGain();
    gainNode.gain.value = 0.3;
    gainNode.connect(audioContext.destination);
  } catch (e) {
    console.warn('Web Audio API not supported:', e);
    isSoundOn = false;
    soundToggleBtn.disabled = true;
  }
}

function playSound() {
  if (!audioContext || !isSoundOn) return;

  oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.connect(gain);
  gain.connect(gainNode);

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(800 + Math.random() * 400, audioContext.currentTime);
  gain.gain.setValueAtTime(0.5, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.5);
}

// --- Theme Switcher ---
function switchTheme() {
  currentThemeIndex = (currentThemeIndex + 1) % THEMES.length;
  const theme = THEMES[currentThemeIndex];

  // Update CSS variables
  document.documentElement.style.setProperty('--bg-color', `#${theme.bg.toString(16).padStart(6, '0')}`);
  document.documentElement.style.setProperty('--accent-gold', `#${COLORS.gold.toString(16)}`);
  document.documentElement.style.setProperty('--accent-neon', `#${COLORS.neon.toString(16)}`);
  document.documentElement.style.setProperty('--accent-crimson', `#${COLORS.crimson.toString(16)}`);
  document.documentElement.style.setProperty('--starColor', `#${theme.starColor.toString(16)}`);

  // Update scene
  scene.background = new THREE.Color(theme.bg);
  if (textMesh) {
    textMesh.material.color.set(theme.accent);
    textMesh.material.emissive.set(theme.accent);
  }

  // Update stars
  stars.forEach(star => {
    star.material.color.set(theme.starColor);
  });
}

// --- Sound Toggle ---
function toggleSound() {
  isSoundOn = !isSoundOn;
  soundToggleBtn.textContent = isSoundOn ? '🔊 Sound' : '🔇 Sound';
}

// --- Update Greeting ---
function updateGreeting() {
  greetingEl.textContent = customMessageInput.value || "Wishing you joy, health, and success in the year ahead.";
}

// --- Resize Handler ---
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- Animation Loop ---
function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();

  // Update text float
  if (textMesh) {
    textMesh.position.y += Math.sin(Date.now() * 0.002) * 0.005;
    textMesh.rotation.y += delta * 0.05;
  }

  // Update stars (parallax)
  stars.forEach((star, i) => {
    const layer = Math.floor(i / (stars.length / 3));
    const speed = 0.001 * (layer + 1);
    star.position.x += (Math.random() - 0.5) * speed;
    star.position.y += (Math.random() - 0.5) * speed;
    if (Math.random() < 0.02) star.position.set(
      (Math.random() - 0.5) * 60,
      (Math.random() - 0.5) * 60,
      (Math.random() - 0.5) * 60
    );
  });

  // Update fireworks
  for (let i = fireworks.length - 1; i >= 0; i--) {
    if (!fireworks[i].update()) {
      fireworks.splice(i, 1);
    }
  }

  // Controls update
  controls.update();

  renderer.render(scene, camera);
}

// --- Cleanup on unload ---
window.addEventListener('beforeunload', () => {
  fireworks.forEach(fw => scene.remove(fw.mesh));
  if (textMesh) scene.remove(textMesh);
  stars.forEach(star => scene.remove(star));
  renderer.dispose();
});
