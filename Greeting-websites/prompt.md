You are a senior front-end engineer and visual designer. Create a complete, high-quality “Happy New Year 2027” greeting website from scratch.

The result should look like a carefully art-directed, premium New Year experience—not a generic template. Aim for a realistic, refined visual style: a cinematic midnight sky, layered depth, warm golden light, elegant typography, subtle atmospheric glow, and celebratory fireworks. The page should feel polished and believable, with restrained effects and strong visual hierarchy rather than an overload of decorations.

## Deliverable

- Create one complete, self-contained `index.html` file.
- Use only standard HTML, CSS, and vanilla JavaScript.
- Put all CSS in a `<style>` tag and all JavaScript in a `<script>` tag.
- Do not use frameworks, libraries, build tools, external fonts, image URLs, APIs, or other dependencies.
- Do not split the project into multiple files.
- Return the complete code in a single code block, with no omitted sections or “add this later” placeholders.
- The page should work by saving the code as `index.html` and opening it in a current desktop or mobile browser.

## Visual direction

Create a cinematic New Year’s Eve scene with a deep navy-to-black night sky, a softly glowing horizon, delicate stars, and a distant city silhouette. Use CSS-drawn shapes and gradients for any scenery; do not rely on external images. Add warm gold and champagne highlights, balanced with cool blue tones. Use glass-like surfaces only sparingly, and make sure text remains readable against the background.

The design should include:

- A clean, full-viewport hero section with generous spacing and a clear focal point.
- A small date or event label above the main heading.
- A large, elegant “Happy New Year” headline, followed by “2027” as a prominent visual element.
- A short, heartfelt greeting that sounds warm and sincere without being overly generic.
- A recipient name that can be customized by editing one clearly identified JavaScript constant or HTML element. Include a helpful code comment explaining exactly how.
- A countdown showing days, hours, minutes, and seconds until January 1, 2028.
- A prominent, keyboard-accessible button labeled “Celebrate” or “Launch the celebration.”
- A subtle footer with a short New Year message.

The overall experience should feel complete and intentional at common screen sizes. Use consistent spacing, a restrained color palette, polished button states, and carefully chosen transitions. Avoid excessive card layouts, emoji-heavy decoration, default browser styling, and visually noisy effects.

## Motion and interaction

- Add a gentle, continuous background animation, such as slowly drifting stars or subtle light movement.
- When the user activates the celebration button, trigger a brief fireworks or confetti display using a `<canvas>` element or lightweight CSS/JavaScript animation.
- Make the celebration effect visually attractive but restrained. It must not obstruct the greeting, make the text difficult to read, or cause excessive CPU usage.
- Prevent animations from accumulating if the button is clicked repeatedly. Clean up temporary animation state and stop any animation loop when it is no longer needed.
- Support the `prefers-reduced-motion: reduce` setting. In reduced-motion mode, minimize or disable continuous and celebratory movement while keeping the button functional and providing a clear visual response.
- Add hover, active, and visible keyboard-focus states for interactive elements. Do not rely on hover alone to communicate functionality.

## Countdown behavior

- Calculate the countdown to January 1, 2028 using the visitor’s local time.
- Update it once per second.
- Display days, hours, minutes, and seconds as clearly labeled values.
- Avoid negative values and invalid or flickering output.
- When the target time has passed, replace the countdown with a concise celebratory message instead of continuing to show zero or negative numbers.
- Keep the countdown readable on narrow screens, including small phones.

## Accessibility and responsive behavior

- Use semantic HTML elements and a logical heading structure.
- Set the document language, page title, and a concise meta description.
- Use sufficient contrast for all text and controls.
- Provide accessible names for buttons and any meaningful canvas content. Treat decorative elements as hidden from assistive technology.
- Keep the page usable with a keyboard and screen reader.
- Do not use color as the only way to communicate information.
- Make the layout responsive for phones, tablets, laptops, and large displays. Prevent horizontal scrolling and ensure the heading, countdown, and button fit comfortably on narrow screens.
- Respect safe-area insets where appropriate.
- Ensure the page remains understandable and usable if JavaScript is disabled. The static greeting should still appear, and the countdown area should show a sensible fallback message.

## Code quality and reliability

- Write clean, organized, readable code with sensible names and brief comments where they clarify intent.
- Use CSS custom properties for the main colors, spacing, and other design values where practical.
- Avoid unnecessary complexity, global variables, unsafe HTML insertion, and duplicated event handlers.
- Add defensive checks for browser features used by the animation. If canvas animation is unavailable, the rest of the page must continue to work normally.
- Keep performance in mind: limit particles, resize the canvas correctly, account for device pixel ratio without creating an excessively large canvas, and remove or stop temporary effects when appropriate.
- Avoid console errors, missing assets, invalid markup, and JavaScript that depends on timing fragile to page load order.
- Make sure the page does not require network access.

## Final validation

Before returning the code, review the complete file and confirm that:

1. It is a single valid HTML document with inline CSS and JavaScript.
2. The greeting displays correctly without external assets.
3. The countdown updates and changes to its completed state after the target date.
4. The celebration button works by mouse, touch, and keyboard.
5. Repeated button activations do not create runaway animations or memory leaks.
6. The layout remains usable at phone, tablet, and desktop widths.
7. Reduced-motion preferences are respected.
8. The page still presents a meaningful static greeting if JavaScript is disabled.

Return only the complete `index.html` code in one code block.
