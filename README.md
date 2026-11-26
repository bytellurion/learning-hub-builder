# Learning-Hub Builder

Turn the material of a course into **one HTML file to study from**: a study guide, a quiz, flashcards, a practice
exam and a progress view. The file opens in any browser, works offline and keeps your progress on your own device.

This repository holds the hub engine (a tested template), the instructions that tell an AI model how to fill it,
and a verifier that checks the result. It works with any strong AI model: ChatGPT, Gemini, Grok, Claude and others.

![A study hub: the guide with an interactive chart](docs/img/hub-learn.png)

Try it: download [`examples/break-even-analysis.html`](examples/break-even-analysis.html) and open it.
(German version: [`examples/break-even.html`](examples/break-even.html).)

## What a hub does

| | |
|---|---|
| **Learn** | The course as a guide: explanations, worked examples, tables, collapsible sections, a sidebar that shows what you have mastered. Interactive elements where they help: quick checks, sorting and ordering exercises, flows and timelines, charts that build up step by step, formulas to explore with sliders, labelled images, and playable scenes. Terms show their definition on hover. |
| **Quiz** | Multiple choice, true or false, fill in the gap, open questions you grade yourself, and matching. "Exam focus" asks only what counts most; "Mistakes only" drills what went wrong. Every answer comes with an explanation and a jump to the passage in the guide. |
| **Practice exam** | A timed run in the format of the real exam, with a history of your scores. |
| **Flashcards** | Real flip cards. Set the exam date and the study plan spaces the reviews so that you have seen everything in time. |
| **Progress** | Readiness for the core topics and for everything, mastery per topic, your weakest topics. Backup as a code or a file, to move to another device. |

Also: light and dark theme, phone layout, keyboard shortcuts, printing, an interface in English and German that
follows the language of the content.

<p>
  <img src="docs/img/hub-quiz.png" alt="The quiz with explanations" width="49%">
  <img src="docs/img/hub-flashcards.png" alt="A flashcard, turned over" width="49%">
</p>
<p>
  <img src="docs/img/hub-progress.png" alt="The progress view" width="49%">
  <img src="docs/img/hub-dark.png" alt="The guide in the dark theme" width="49%">
</p>

On a phone:

<p><img src="docs/img/hub-phone.png" alt="Flashcards on a phone" width="260"></p>

One hub is one file: about 220 KB of engine, plus your content. It loads nothing from the internet, needs no server and no
account, and sends nothing anywhere.

## What is in this repository

| Path | What it is |
|---|---|
| `SKILL.md` | The instructions for the agent: how to read the material, plan the sections, write guide, questions, cards and glossary, and check the result. Written as a Claude skill; it is plain Markdown and works as a prompt for other models too. |
| `assets/hub-engine-template.html` | The engine: all styles and scripts of a hub, with marked places for the content. Version 4.21. |
| `assets/modules/` | The interactive elements for the guide (`widgets.js`, `widgets.css`). |
| `assets/scene-instructions.md` | How to write the playable scenes. |
| `assets/verify.mjs` | The verifier. |
| `examples/` | Two small sample hubs made from our own content. |

## Use it

**With any AI model.** The instructions are plain text and self-contained, so any strong model can follow them:
ChatGPT, Gemini, Grok, Claude, Mistral, or a model you run yourself. Use the strongest model you have, in a mode that
accepts file uploads and can return a long file.

1. Start a new chat and attach `SKILL.md`, `assets/hub-engine-template.html` and `assets/scene-instructions.md`.
2. Attach your course material: slides, the script, old exams, your notes on what the lecturer stresses.
3. Ask, for example:

   > Follow SKILL.md exactly. Build a study hub from my course material with the attached template and give me
   > the result as one complete HTML file. The exam is on 14 March; it has multiple-choice and calculation tasks.

4. Save the answer as an `.html` file, open it in a browser, and run the verifier on it (below).

What to expect: the package was developed and tested mostly with Claude. Other strong models follow the same
instructions, but how good a hub gets depends on the model: weaker or smaller ones tend to shorten the guide, drop
parts of the template or invent content. The verifier catches structural mistakes; reading the hub against your
material catches the rest. If a model stops in the middle of the file, ask it to continue from where it stopped.
The template is about 160 KB. A mode that can work with files or run code (an agent, a canvas, a code tool) does
best, because it copies the template and fills it in instead of typing all of it out again.

**In ChatGPT, Gemini or Grok as a reusable helper.** Create a custom GPT, a Gem or a project, add `SKILL.md` and
the two files from `assets/` as its files, and write one line into its instructions: "Follow SKILL.md to build a
study hub from the material the user gives you." Then every new chat only needs the course material.

**As a Claude skill.** In Claude Code, copy `SKILL.md` and `assets/` to `~/.claude/skills/learning-hub-builder/`.
For the Claude apps, zip them inside a folder with the skill's name and upload the zip as a skill (Anthropic's guide:
[Use skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)). From the folder that
contains your copy of this repository:

```
zip -r learning-hub-builder.zip learning-hub-builder/SKILL.md learning-hub-builder/assets
```

Then give Claude the course material and ask for a study hub.

**With a coding agent** (Codex, Gemini CLI, Cursor and similar). Point it at this folder and at your material and
tell it to follow `SKILL.md`; an agent can also run the verifier itself and fix what it reports.

**By hand.** Copy the template, replace the two sample sections (`<section class="learn" data-sec="…">`) with
your guide, and fill the block marked `COURSE CONFIG + DATA` in the script:

```js
const COURSE = { id: 'statistics-1', lang: 'en', title: 'Statistics 1', subtitle: '', meta: { course: 'Statistics 1', lecturer: '', uni: '', term: '' } };

const POOL = [   // quiz items; every item explains its answer (e) and points to its section (ref)
  { t: 'mc',    q: 'Which measure is robust against outliers?', o: ['Mean', 'Median', 'Range', 'Variance'], a: 1, e: 'The median only depends on the middle value.', pri: 'core', ref: 'location' },
  { t: 'tf',    q: 'The variance can be negative.', a: false, e: 'It is a mean of squares.', pri: 'core', ref: 'spread' },
  { t: 'cloze', q: 'The square root of the variance is the ___ deviation.', a: ['standard'], e: 'Same unit as the data.', pri: 'ext', ref: 'spread' }
];

const CARDS = [ { front: 'Median', back: 'The value in the middle of the ordered data.', pri: 'core', ref: 'location' } ];

const GLOSSARY = { 'Median': { long: '', desc: 'The value in the middle of the ordered data.', alias: ['medians'], ref: 'location' } };
```

`SKILL.md` describes every field ("Data formats").

## Check a hub

```
node assets/verify.mjs my-hub.html assets/hub-engine-template.html
```

The verifier needs Node.js (tested with version 22). It stops with an error when the engine in the hub differs from
the template by a single byte, when a question has no explanation, when two questions would share their progress,
or when a link points to a section that does not exist. Warnings name what to look at again, such as a topic with
too few questions. There are around sixty rules in all.

## How it holds together

- **The engine is never edited.** A hub is the template plus content and data. This is what makes hubs reliable when
  a model writes them: the model fills in data, and the verifier proves that nothing else changed.
- **Progress survives updates.** Progress is stored under the course id and a fingerprint of each question. Add
  questions, fix answers, rewrite the guide: what you have learned stays. Reword a question and it counts as new
  (the instructions say how to carry its progress over).
- **A newer engine replaces the old one whole.** Each engine has a version. To update a hub, its content is moved
  into the current template.

## Limits

- The quality of a hub is the quality of the material and of the model. Check the content against your course:
  a model can state something wrong with confidence.
- Progress lives in the browser's storage for that file. Clearing the browser data clears it; the backup in the
  progress view protects against that.
- The interface exists in English and German. Content can be in any language.

## License and credits

Everything here is free to use, change and share, and the hubs you build are yours, also to sell.

- **The engine** (the template, the widget modules, the examples), which is everything that ends up inside a hub:
  MIT License, see [`LICENSE`](LICENSE).
- **The recipe and the verifier** (`SKILL.md`, `assets/scene-instructions.md`, `assets/verify.mjs`):
  [FSL-1.1-MIT](LICENSE-FSL.md). Free for any use except offering them, or a tool built from them, as a competing
  commercial hub maker. Each version becomes MIT two years after it is published.

[`LICENSING.md`](LICENSING.md) says in plain words what that allows, with the clause that keeps every hub MIT.

The icons are from [Lucide](https://lucide.dev) (ISC License, see `licenses/lucide.txt`).

The names LearnHub Studio, LoreLeaf and Tellurion are not part of the license.

## LearnHub Studio

Made in Vienna by [Tellurion](https://tellurion.at). The same engine drives
[LearnHub Studio](https://tellurion.at/learnhub-studio/), a desktop app for the Mac that builds hubs from your
material without a chat: drop in the slides, get the hub, edit it and keep your progress. It has a 14-day trial and a
one-time price. Legal notice: [tellurion.at/imprint](https://tellurion.at/imprint/).

## Support

This package is free. If it helps you, you can leave a tip on [Ko-fi](https://ko-fi.com/tellurion) (card, PayPal, Apple Pay)
or use the Sponsor button on this repository. It is never required.
