Build a responsive, interactive Happy New Year Eve 2027 3D website using Three.js (loaded via CDN), structured as separate index.html, styles.css, and app.js files inside a single flat folder (no extra subfolders), served locally with a Python HTTP server script (serve.py).

File Structure (Single Folder, No Subfolders)

index.html — Markup, import map/CDN references, overlay, and control bar.

styles.css — Glassmorphic UI, responsive layout, theme variables, and prefers-reduced-motion rules.

app.js — Three.js scene, sculpted "2027" centerpiece, fireworks system, Web Audio synth, FPS/mobile scaling, resize, and disposal.

serve.py — Minimal Python local server (http.server) to run the folder cleanly without file:// module issues.

Visual & 3D Scene

Full-viewport dark midnight sky canvas with subtle starfield depth, volumetric-style radial glow, and orbit/pointer parallax camera movement.

Centerpiece 3D "2027" typography or sculpted metallic numerals with warm gold/champagne rim lighting, gentle floating motion, and subtle bloom/emissive accents.

Interactive 3D fireworks system: particles burst with gravity, drag, color trails, and additive blending. Clicking or tapping anywhere in the sky launches a new firework from the bottom toward the cursor.

Floating bokeh lanterns or confetti ribbons drifting gently in the background without blocking UI readability.

UI & Controls

Minimal glassmorphic overlay with a "Happy New Year 2027" headline, a short customizable greeting line, and an optional live countdown/celebration toggle.

Compact bottom control bar with: Launch Finale (burst volley), Sound Toggle (synthesized Web Audio API fireworks pops/sparkles, muted by default), Theme Switcher (Midnight Gold, Neon Aurora, Royal Crimson), and Custom Message input.

Respect prefers-reduced-motion and gracefully degrade particle counts on mobile/low-FPS devices.

Code Quality

Cleanly commented, self-contained (aside from CDN Three.js), zero external image/audio asset dependencies, smooth 60 FPS animation loop with proper resize and disposal handling.