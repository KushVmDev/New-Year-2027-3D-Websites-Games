Act as a senior web game developer. Build a polished, playable 3D browser game called “Resolution Defender” in a single self-contained HTML file.

## Game concept
It is January 1, 2027. Protect glowing “2027 Resolutions” crystals—Fitness, Savings, and Sleep—from waves of silly distractions, including Doomscrolling, Junk Food, and Snooze Buttons. The tone should be upbeat, humorous, and instantly understandable.

## Technical requirements
- Deliver one complete `index.html` file with all HTML, CSS, and JavaScript embedded.
- Use HTML, CSS, and vanilla JavaScript. You may load Three.js from a CDN; do not require build tools, frameworks, external assets, or separate files.
- Make the game genuinely 3D, using procedural geometry, materials, lighting, and effects rather than a flat 2D scene.
- Target smooth performance at 60 FPS on typical desktop hardware. Keep geometry and effects lightweight, handle window resizing, and scale rendering quality sensibly for different devices.
- The game must run by opening the HTML file in a modern browser. Avoid features that require a server unless absolutely necessary.

## Gameplay
- Create an attractive 3D arena with three clearly visible resolution crystals and an approaching path or lanes for enemy waves.
- Enemies should have distinct, funny visual designs and readable labels. They move toward the crystals and damage them if they get through.
- Let the player defend the crystals with responsive mouse aiming and shooting. Include clear hit feedback and satisfying visual effects, such as flashes, particles, or brief screen effects.
- Give each crystal its own health indicator. If all crystals are destroyed, show a clear game-over state and a restart option.
- Add escalating waves, a visible wave counter, score, and a brief pause between waves. Make the game playable immediately without a long tutorial.
- Include a start screen with a concise explanation of the controls, plus pause/resume and restart controls.
- Provide keyboard alternatives where practical, such as firing with Space and pausing with Escape. Make controls work consistently with mouse and keyboard.

## Visual direction
- Use a festive New Year’s Eve 2027 look: midnight-blue sky, neon colors, crystal glow, tasteful confetti, and celebratory accents.
- Make the three resolutions visually distinct and label them Fitness, Savings, and Sleep.
- Keep the interface legible and responsive on desktop and mobile-sized screens. Include a mute or sound toggle if you add audio; audio must not autoplay before player interaction.
- Use CSS and procedural visuals rather than external images or sound files.

## Code quality and delivery
- Organize the JavaScript into clear, commented sections for scene setup, input, gameplay, UI, and cleanup.
- Avoid placeholder buttons, fake gameplay, and unfinished TODOs. Ensure every visible control works.
- Include basic accessibility support: visible focus states, readable contrast, and text labels for important UI.
- After implementation, review the file for syntax errors and test the main flow: start, aim/fire, enemy movement and damage, wave progression, pause, game over, and restart.
- Return the complete `index.html` in one code block, with no omitted sections or “insert code here” placeholders.```