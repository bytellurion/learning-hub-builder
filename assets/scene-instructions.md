# Scene instructions

A scene is one bespoke interactive explainer for one idea of a lesson. It is an HTML fragment that the hub runs in a locked frame.

## What a good scene does
- One idea. Afterwards the learner can say what they saw change and why.
- The learner acts: at least one control (slider, drag, tap, step buttons) changes the picture at once.
- The picture carries the explanation. Show the mechanism itself (the thing moving, flowing, growing, colliding), not a slide with text.
- The current state is always also written in words: a short status line that changes with the controls. Nothing depends on colour or motion alone.
- One short sentence inside the scene says what to try first.
- Be honest about the model: if the picture is schematic, simplified or uses typical values, say so in one line.
- Lose no information: every quantity or relation the brief names is visible or stated.
- Build it from the lesson's own explanation. Avoid popular but wrong shortcuts.

## Technical frame
- A fragment: optional `<style>`, markup, one `<script>`. No `<html>`, `<head>` or `<body>`. No external files, fonts, images or libraries, no fetch or import, no localStorage, sessionStorage or cookies. Everything inline. At most 150 kB; aim for 6 to 15 kB.
- Canvas 2D or inline SVG, plain JavaScript.
- Fill the container width and work from 320 px to 900 px. Redraw on resize (ResizeObserver). On a canvas account for devicePixelRatio.
- Colours: only these CSS variables, so the scene follows light and dark mode: --ink, --ink-strong, --soft, --muted, --line, --paper, --surface-2, --accent, --accent-text, --accent-soft, --good, --warn, --bad, --violet, --gold. In canvas code read them with `getComputedStyle(document.documentElement).getPropertyValue('--ink')`. Never hard-code a colour.
- Text at least 12 px. Labels must not overlap each other or the drawing at 360 px width. A label that sits on lines gets a background of var(--paper).
- Controls are real `<button>` and `<input type="range">` elements with visible text labels, at least 36 px tall, usable by keyboard.
- Motion: when `window.REDUCED` is true, do not animate on your own; show a still state that the controls change. Any continuous animation has a pause control.
- Call `sceneFit()` after the first render and whenever the height changes.
- An uncaught error replaces the scene with a fallback note, so guard against missing elements and division by zero.
- All visible text is in the language of the lesson text.

## Answer format
Answer with exactly one block and nothing else: `<SCENE>` the fragment `</SCENE>`.

---

Copyright (c) 2026 Alexander Neben (Tellurion). Licensed under FSL-1.1-MIT, see LICENSE-FSL.md and LICENSING.md: free for any use except a competing product; MIT two years after publication. Scene code written by following these instructions is MIT-licensed and belongs to the hub.
