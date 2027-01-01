import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

/**
 * CONFIGURATION & THEMES
 */
const THEMES = {
    gold: { bg: 0x050510, text: 0xffd700, accent: 0xffaa00, firework: [0xffd700, 0xffffff, 0xffaa00] },
    aurora: { bg: 0x051010, text: 0x00ffcc, accent: 0x00ffaa, firework: [0x00ffcc, 0x00ff00, 0xaa00ff] },
    crimson: { bg: 0x100505, text: 0xff3333, accent: 0xff0000, firework: [0xff0000, 0xffaa00, 0xffffff] }
};

let currentTheme = THEMES.gold;

/**
 * AUDIO SYNTHESIZER
 * Uses Web Audio API to create "pops" and "whistles" without assets
 */
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = false;
    }

    init() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.enabled = true;
    }

    playPop() {
        if (!this.enabled) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playWhistle() {
        if (!this.enabled) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.5);
        
        gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.5);
    }
}

const sound = new SoundEngine();

/**
 * FIREWORK SYSTEM
 */
class Firework {
    constructor(scene, targetX, targetY, targetZ, colors) {
        this.scene = scene;
        this.done = false;
        
        // Rocket
        const geo = new THREE.SphereGeometry(0.1, 8, 8);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.rocket = new THREE.Mesh(geo, mat);
        this.rocket.position.set(targetX * 2, -10, targetZ * 2);
        this.scene.add(this.rocket);

        this.target = new THREE.Vector3(targetX * 2, targetY * 2, targetZ * 2);
        this.velocity = this.target.clone().sub(this.rocket.position).multiplyScalar(0.02);
        
        this.particles = [];
        this.exploded = false;
        this.colors = colors;
    }

    update() {
        if (!this.exploded) {
            this.rocket.position.add(this.velocity);
            if (this.rocket.position.distanceTo(this.target) < 0.5) {
                this.explode();
            }
        } else {
            this.particles.forEach((p, i) => {
                p.mesh.position.add(p.vel);
                p.vel.y -= 0.005; // Gravity
                p.mesh.material.opacity -= 0.01;
                if (p.mesh.material.opacity <= 0) {
                    this.scene.remove(p.mesh);
                    this.particles.splice(i, 1);
                }
            });
            if (this.particles.length === 0) this.done = true;
        }
    }

    explode() {
        this.exploded = true;
        this.scene.remove(this.rocket);
        sound.playPop();

        const particleCount = window.innerWidth < 600 ? 50 : 120;
        for (let i = 0; i < particleCount; i++) {
            const pGeo = new THREE.SphereGeometry(0.05, 4, 4);
            const pMat = new THREE.MeshBasicMaterial({ 
                color: this.colors[Math.floor(Math.random() * this.colors.length)],
                transparent: true,
                blending: THREE.AdditiveBlending 
            });
            const pMesh = new THREE.Mesh(pGeo, pMat);
            pMesh.position.copy(this.target);
            
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos((Math.random() * 2) - 1);
            const speed = 0.1 + Math.random() * 0.2;
            
            pMesh.userData.vel = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.sin(phi) * Math.sin(theta) * speed,
                Math.cos(phi) * speed
            );
            
            this.particles.push({ mesh: pMesh, vel: pMesh.userData.vel });
            this.scene.add(pMesh);
        }
    }
}

/**
 * MAIN APP
 */
let scene, camera, renderer, yearText, stars;
let fireworks = [];
const mouse = new THREE.Vector2();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(currentTheme.bg);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 12;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(currentTheme.text, 2, 50);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 1500; i++) {
        starPos.push((Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 }));
    scene.add(stars);

    // 3D Text
    const loader = new FontLoader();
    loader.load('https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json', (font) => {
        const textGeo = new TextGeometry('2027', {
            font: font,
            size: 3,
            height: 1,
            curveSegments: 12,
            bevelEnabled: true,
            bevelThickness: 0.1,
            bevelSize: 0.1,
        });
        textGeo.center();
        
        const textMat = new THREE.MeshStandardMaterial({ 
            color: currentTheme.text, 
            metalness: 0.9, 
            roughness: 0.1, 
            emissive: currentTheme.accent, 
            emissiveIntensity: 0.2 
        });
        
        yearText = new THREE.Mesh(textGeo, textMat);
        scene.add(yearText);
    });

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });
    
    window.addEventListener('click', (e) => {
        if (!sound.enabled) sound.init();
        sound.playWhistle();
        fireworks.push(new Firework(scene, mouse.x, mouse.y, 0, currentTheme.firework));
    });

    setupUI();
    animate();
}

function setupUI() {
    document.getElementById('btn-finale').onclick = () => {
        for(let i=0; i<15; i++) {
            setTimeout(() => {
                fireworks.push(new Firework(scene, (Math.random()-0.5)*2, (Math.random()-0.5)*2, 0, currentTheme.firework));
            }, i * 200);
        }
    };

    document.getElementById('btn-sound').onclick = (e) => {
        sound.enabled = !sound.enabled;
        if (!sound.enabled) {
            e.target.innerText = "🔇 Sound Off";
        } else {
            sound.init();
            e.target.innerText = "🔊 Sound On";
        }
    };

    document.getElementById('theme-select').onchange = (e) => {
        currentTheme = THEMES[e.target.value];
        scene.background.set(currentTheme.bg);
        if (yearText) {
            yearText.material.color.set(currentTheme.text);
            yearText.material.emissive.set(currentTheme.accent);
        }
        document.documentElement.style.setProperty('--primary-gold', `#${currentTheme.text.toString(16).padStart(6, '0')}`);
    };

    document.getElementById('custom-msg').oninput = (e) => {
        document.getElementById('greeting').innerText = e.target.value || "Wishing you a year of light, joy, and infinite possibilities!";
    };
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    // Gentle float & parallax
    if (yearText) {
        yearText.position.y = Math.sin(Date.now() * 0.002) * 0.2;
        yearText.rotation.y = mouse.x * 0.1;
        yearText.rotation.x = -mouse.y * 0.1;
    }

    stars.rotation.y += 0.0005;

    // Update fireworks
    fireworks.forEach((fw, i) => {
        fw.update();
        if (fw.done) fireworks.splice(i, 1);
    });

    renderer.render(scene, camera);
}

init();