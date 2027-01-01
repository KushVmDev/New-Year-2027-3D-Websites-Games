import * as THREE from 'three';

// ==== Core Three.js setup ====
const canvas = document.getElementById('bg');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();

// Camera with subtle parallax based on mouse/touch
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 2, 12);

// ---------- Starfield ----------
function createStars() {
  const starGeo = new THREE.BufferGeometry();
  const starCount = 1500;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 200;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 200;
    positions[i * 3 + 2] = -Math.random() * 100;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.15 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
}
createStars();

// ---------- 2027 Typography ----------
let numGroup;
function create2027() {
  const loader = new THREE.FontLoader();
  // A minimal font JSON from three.js CDN (Roboto) – no external files needed
  loader.load('https://cdn.jsdelivr.net/npm/three@0.165.0/examples/fonts/helvetiker_regular.typeface.json', font => {
    const geometry = new THREE.TextGeometry('2027', {
      font,
      size: 4,
      height: 1,
      curveSegments: 12,
      bevelEnabled: true,
      bevelThickness: 0.2,
      bevelSize: 0.2,
      bevelOffset: 0,
      bevelSegments: 5
    });
    geometry.center();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x440000,
      emissiveIntensity: 0.4
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    numGroup = new THREE.Group();
    numGroup.add(mesh);
    scene.add(numGroup);
  });
}
create2027();

// Lighting – rim gold glow + ambient
const ambient = new THREE.AmbientLight(0x404040, 0.6);
scene.add(ambient);
const rimLight = new THREE.PointLight(0xffd700, 2, 100);
rimLight.position.set(10, 15, 10);
scene.add(rimLight);

// ---------- Fireworks ----------
const fireworkGroup = new THREE.Group();
scene.add(fireworkGroup);

function launchFirework(targetX, targetY) {
  const particleCount = Math.min(150, Math.max(30, Math.floor(150 * (window.innerWidth / 1920))));
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const color = new THREE.Color().setHSL(Math.random(), 0.9, 0.6);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = 0; // start at launch pad (bottom centre)
    positions[i * 3 + 1] = -5;
    positions[i * 3 + 2] = 0;
    const phi = Math.random() * Math.PI * 2;
    const theta = Math.random() * Math.PI * 0.5;
    const speed = Math.random() * 2 + 2;
    velocities[i * 3] = Math.cos(phi) * Math.sin(theta) * speed;
    velocities[i * 3 + 1] = Math.cos(theta) * speed;
    velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.2,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false
  });
  const particles = new THREE.Points(geometry, mat);
  fireworkGroup.add(particles);
}

// Update fireworks each frame
function updateFireworks(delta) {
  fireworkGroup.children.forEach(p => {
    const pos = p.geometry.attributes.position;
    const vel = p.geometry.attributes.velocity;
    for (let i = 0; i < pos.count; i++) {
      // simple gravity
      vel.array[i * 3 + 1] -= 9.81 * delta * 0.3;
      // drag
      vel.array[i * 3] *= 0.99;
      vel.array[i * 3 + 1] *= 0.99;
      vel.array[i * 3 + 2] *= 0.99;
      // move
      pos.array[i * 3] += vel.array[i * 3] * delta * 5;
      pos.array[i * 3 + 1] += vel.array[i * 3 + 1] * delta * 5;
      pos.array[i * 3 + 2] += vel.array[i * 3 + 2] * delta * 5;
    }
    pos.needsUpdate = true;
  });
  // Remove particles that have fallen too low
  fireworkGroup.children = fireworkGroup.children.filter(p => p.position.y > -10);
}

// ---------- Audio (simple synth) ----------
let audioCtx, gainNode;
function initAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  gainNode = audioCtx.createGain();
  gainNode.gain.value = 0; // start muted
  gainNode.connect(audioCtx.destination);
}
function playPop() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(400, audioCtx.currentTime);
  osc.connect(gainNode);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.04);
}
let soundOn = false;
document.getElementById('soundToggle').addEventListener('click', () => {
  soundOn = !soundOn;
  document.getElementById('soundToggle').textContent = `Sound: ${soundOn ? 'On' : 'Off'}`;
  if (soundOn && !audioCtx) initAudio();
  gainNode.gain.value = soundOn ? 0.3 : 0;
});

// ---------- Interaction ----------
function getPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  return { x, y };
}
canvas.addEventListener('pointerdown', e => {
  const { x, y } = getPointerPos(e);
  launchFirework(x * 10, y * 10);
  if (soundOn) playPop();
});
document.getElementById('launchBtn').addEventListener('click', () => {
  for (let i = 0; i < 5; i++) launchFirework(0, 0);
  if (soundOn) playPop();
});

// ---------- Theme switch ----------
function setTheme(name) {
  document.documentElement.dataset.theme = name;
}
document.getElementById('themeSelect').addEventListener('change', e => {
  setTheme(e.target.value);
});
setTheme('midnight');

// ---------- Countdown (optional) ----------
function updateCountdown() {
  const now = new Date();
  const target = new Date(`${now.getFullYear()}-12-31T23:59:59`);
  const diff = target - now;
  if (diff <= 0) {
    document.getElementById('countdown').textContent = 'Happy New Year!';
    return;
  }
  const hrs = Math.floor(diff / 3.6e6);
  const mins = Math.floor((diff % 3.6e6) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  document.getElementById('countdown').textContent = `${hrs}h ${mins}m ${secs}s`;
}
setInterval(updateCountdown, 1000);
updateCountdown();

// ---------- Custom message input ----------
document.getElementById('msgInput').addEventListener('change', e => {
  document.getElementById('greeting').textContent = e.target.value || 'Wishing you a sparkling start!';
});

// ---------- Resize & animation loop ----------
let prevTime = performance.now();
function animate(time) {
  const delta = (time - prevTime) / 1000;
  prevTime = time;

  // camera parallax based on pointer
  const mouse = { x: (window.innerWidth / 2 - (window.innerWidth / 2)) / 100, y: 0 };
  camera.position.x += (mouse.x - camera.position.x) * 0.05;
  camera.position.y += (mouse.y - camera.position.y) * 0.05;
  camera.lookAt(0, 0, 0);

  // subtle floating for 2027
  if (numGroup) numGroup.rotation.y += delta * 0.2;

  updateFireworks(delta);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Cleanup on unload
window.addEventListener('beforeunload', () => {
  renderer.dispose();
  if (audioCtx) audioCtx.close();
});
