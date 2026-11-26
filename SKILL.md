---
name: learning-hub-builder
description: >-
  Build a single-file, offline, interactive "Lern-Hub" (study hub) for a
  university course from its materials. The output HTML has five views:
  Lernen (study guide, sticky sidebar, glossary tooltips), Quiz (multiple
  choice, true/false, cloze, self-graded short answers, matching, with a
  Prüfungsfokus vs Vollständig mode, a Nur-Fehler drill, an optional
  Altfragen/past-exam filter and a timed Probeklausur exam simulation),
  Karteikarten (real 3-D flip cards with a deadline-aware Lernplan
  spaced-repetition mode), Fortschritt (a persistent preparedness dashboard
  with daily stats, Probeklausur history and backup/restore), and a searchable
  Glossar. Quiz items and cards cross-link to the matching study section via
  an in-place Skript excerpt drawer. Use this whenever the user wants to
  create exam-prep / revision material, an interactive study guide, a learning
  hub, or a course quiz from lecture slides, scripts, textbooks, control
  questions, past exams or student notes.
---

# Learning-Hub Builder

This skill turns a pile of course material into ONE self-contained `.html` file the
student opens in any browser: no server, no internet, progress saved locally.
It works for any subject. Content is written in the language of the source
material, or in the language the student asks for. The interface is built in
German and English and follows the language of the content; the reader can
switch it in the footer (see "The engine", point 2).

## What it produces

A single HTML file (Engine v4; the template carries an `ENGINE_VERSION` constant)
with a top bar that switches five views:

1. **Lernen**: two columns, a sticky left **sidebar** (auto-built from the
   sections, with a per-topic mastery tick under each entry) plus the study
   content (explanatory prose, collapsible accordions, worked examples, tables).
2. **Quiz**: randomized rounds with two **modes**, **Prüfungsfokus** (only
   high-yield `core` items) and **Vollständig** (everything). Five item types:
   multiple choice, true/false, cloze (fill-in), self-graded short answer, and
   **matching** (Zuordnung: assign terms to statements via dropdowns).
   Each item shows its Leitner box, an explanation, and a **"📖 Im Skript"**
   link that opens the source section as an **in-place excerpt drawer** (no
   context switch; see "Cross-links"). A **"Nur Fehler"** chip drills only the
   items last answered wrong. With `exam:true` items present, a **"★ Nur
   Altfragen"** filter and an **"Altfrage"** badge appear (auto-hidden
   otherwise). A **🎓 Probeklausur** button starts a timed exam
   simulation with an answered/unanswered dot navigator (the round score is
   hidden while it runs, and the Nur-Fehler drill filter does not apply to it).
3. **Karteikarten**: real **flip cards** (3-D), shuffle/next/prev,
   **"Gewusst / Nicht gewusst"** self-grading, plus the deadline-aware
   **Lernplan** spaced-repetition mode.
4. **Fortschritt**: *Kern-Bereitschaft* and *Gesamt-Bereitschaft* gauges,
   a daily line ("Heute: N Antworten, P % richtig"), the **Probeklausur
   history** (score trend), per-topic mastery bars, weakest-topics links,
   **backup/restore** (copyable code, plus save/load as file), and a reset
   button that keeps the exam date. Persists via localStorage.
5. **Glossar**: a searchable term list; the tab auto-appears at **≥ 12**
   `GLOSSARY` entries (tooltips work regardless).

The hub reopens on the view the student last used. The browser Back button
switches views and closes the excerpt drawer instead of leaving the page, and
every hub writes a small readiness snapshot (`<COURSE.id>:summary`) that the
optional cross-course Übersicht page reads.

## Cross-links (Skript-Auszug drawer)

Every quiz item and card carries a `ref` to its learning section. Clicking
**"Im Skript"** opens that section as a slide-over **drawer** on top of the
current view: the quiz round, scroll position and state stay untouched; Esc or
✕ closes it. Inside the drawer, **"Im Lernen-Tab öffnen"** performs the full
jump; the floating back button is then labeled with the origin view ("Zurück
zum Quiz"). Jumps from the dashboard and sidebar work the same way.

`ref` may target a specific accordion: `ref:'sec-id#N'` (N = 1-based accordion
index within the section). Both the drawer and full jumps then land on exactly
that accordion. Use anchors whenever a section is long and the answer lives in
one specific accordion; the verifier validates anchor ranges.

## The engine (reuse, never rewrite)

`assets/hub-engine-template.html` is a **tested** reference implementation
(currently `ENGINE_VERSION '4.21'`; if a hub's version differs from the
template's, regenerate the hub from the template, never hand-edit its engine).
Copy it and change ONLY these things; keep the `<style>` block, the body chrome
and the entire `<script>` ENGINE byte-for-byte identical:

1. The accent colour and the page `<title>`. Change the accent tokens `--accent`, `--accent-text`, `--accent-soft` in BOTH `:root{…}` (light) and `[data-theme="dark"]{…}` (dark) so contrast stays correct in both themes; leave every other style rule untouched.
2. `const COURSE = { id, lang, title, subtitle, meta:{ course, lecturer, uni, term, author } };`
   **`lang`** is the two-letter code of the language the content is written in
   (`'de'`, `'en'`, `'es'`, …). Set the same code in `<html lang="…">` at the top
   of the file (the widgets read it before the engine starts). German content
   gets the German interface, every other language the English one. Write the
   content in the language of the source material unless the student asks for
   another one; if they do, translate the subject matter, keep proper names
   and established technical terms, and give the original term in brackets
   where the exam will use it. If a student wants the other interface for a
   hub (for example the German interface for an English-taught course whose
   exam is in German), add `ui:'de'` (or `ui:'en'`).
   Keep `title` to the plain course name (<=35 chars; it sits in the app bar,
   which clamps at two lines); put any descriptor ("Motivation & Emotion" etc.)
   into `subtitle`. Do NOT append "Lern-Hub" to the subtitle (redundant chrome; an empty subtitle simply hides the line). The verifier warns on longer titles.
   `id` is the localStorage namespace (unique per course, and **stable across
   regenerations**, see "Progress preservation"). `meta` is optional and renders
   in the footer as "Basiert auf: …" / "Based on: …"; fill it from the actual
   source materials (title slides usually name course, lecturer, university,
   term) and never invent missing parts, just omit them. `meta.author` is the
   person who made the hub; it shows as "Zusammenfassung & Gestaltung: …" /
   "Summary & design: …". Set it to the name the student gives; if none is
   known, leave it out (no author line is shown then).
3. `const ROUND` (quiz round size) and `const SIM = { n, minutes }` for the
   Probeklausur. `n` mirrors the real exam's question count. For `minutes`,
   prefer **`minutes:null`**: the engine then computes the limit from the
   actual item mix and the selected tempo. Two tempo modes (⚡ toggle in the
   quiz bar, remembered per course): **Normal** (20 s mc/tf, 35 s cloze,
   50 s match, 2 min short) and **Blitz** (8 s mc/tf, 15 s cloze, 25 s match,
   1 min short; only doable when everything sits precisely). Set an explicit
   `minutes` only when deliberately mirroring a real exam's full time budget;
   note that a practice run is NOT a 1:1 exam simulation (real exams are longer
   and more exhaustive), so derived timing is almost always the better default.
   An explicit value overrides Normal mode only; Blitz always uses its own
   tight per-type timing.
4. Optional `const UI = { … }`: overrides for single interface strings. It is
   not needed for German or English, which the engine brings along; use it for
   a course-specific wording or to translate strings for another language.
   Every key with its German and English text is listed in the engine's `STR`
   object. `UI.authorLine` replaces the whole author line of the footer.
5. Optional `const MIGRATE = { 'oldId':'newId' }`: carries stored progress
   across reworded items (see "Progress preservation").
6. The **Lernen content** inside `<div class="content" id="learnContent"> … </div>`:
   replace the demo `<section>`s with real ones. Each top-level section MUST be:
   ```html
   <section class="learn" data-sec="UNIQUE_ID">
     <div class="s-head"><span class="num">N</span><h2>Section Title</h2></div>
     … accordions (.acc), examples (.example), tables (.tblwrap > .tbl), tips (.tip) …
   </section>
   ```
   The sidebar, topic dropdowns and all cross-link targets are built
   automatically from these `data-sec` ids and their `<h2>`.
7. The data arrays `const POOL = [ … ]`, `const CARDS = [ … ]` and
   `const GLOSSARY = { … }` (see "Glossary tooltips"; leave `{}` to disable).

## Data formats

Every quiz item and every card carries **`pri`** and **`ref`**:
- `pri`: `'core'` (high-yield, shown in Prüfungsfokus) or `'ext'` (only in Vollständig).
- `ref`: the `data-sec` id of its section, optionally with an accordion anchor
  (`'sec-id'` or `'sec-id#N'`). It is the item's topic AND its jump/drawer target.
- `exam` (optional): set `exam:true` on an item that reproduces a **real past-exam
  question (Altfrage)**, see "Past-exam questions". Plain items omit it.

```js
// QUIZ items (POOL). e (explanation) is REQUIRED for every item, incl. short.
{t:'mc',    q:'…', o:['A','B','C','D'], a:1,           e:'why', pri:'core', ref:'sec-id'} // a = index of correct option
{t:'tf',    q:'statement', a:true,                     e:'why', pri:'core', ref:'sec-id'} // a = boolean (true if statement correct)
{t:'cloze', q:'… ___ …', a:['answer','variant'],       e:'why', pri:'ext',  ref:'sec-id'} // q MUST contain exactly one ___
{t:'short', q:'open question', a:'model answer',       e:'key points to check yourself against', pri:'ext', ref:'sec-id'} // self-graded reveal
{t:'match', q:'instruction (e.g. „Ordne zu")', pairs:[['Term A','statement A'],['Term B','statement B']], e:'why', pri:'core', ref:'sec-id'} // 3–6 pairs; all-correct = mastered
// add exam:true to ANY item above to mark it as a past-exam question (Altfrage)

// FLASHCARDS (CARDS), real flip cards:
{front:'Term / Question', back:'Definition / Answer', pri:'core', ref:'sec-id'}

// GLOSSARY: optional hover tooltips, auto-detected in ALL text.
// key = the term verbatim as it appears in the text (plain unicode, NEVER HTML entities);
// alias = inflected/alternate spellings that should also match;
// ref  = optional section id, shown as a clickable "Im Skript" line in the tooltip.
'ARA': {long:'Aktive Rechnungsabgrenzung', desc:'kurze, verständliche Erklärung', alias:['ARAs'], ref:'sec-id'}
```

Type-specific rules:
- **Cloze answers are plain text, never HTML entities** (`&#8321;` can never match
  typed input; write the literal `x₁`). Provide tolerant variants:
  `['b²','b2','b^2']`, `['x₁','x1']`, `['Wärme','Waerme']`. Matching is case-,
  punctuation- and `%°€$§`-insensitive with `ß`→`ss`, but NOT umlaut-folding;
  cover umlaut spellings via variants. Exactly one `___` per item.
- **MC options**: ≥ 2, no duplicate texts, and never position-dependent wording
  ("all of the above", "beide Antworten"); options are re-shuffled every round.
- **match**: unique terms per item; the engine prevents assigning the same term
  twice and shows x/y feedback, but only all-correct counts as mastered.
- **No duplicate question texts or card fronts** anywhere; item progress is
  keyed by a content hash, duplicates would collide (the verifier blocks this).

## Style policy (dashes)

No em dashes (—) anywhere in hub content, items, explanations, glossary texts or
UI strings, and no **spaced en dashes** (" – ") as clause separators
(Gedankenstriche). Use commas, colons, semicolons or full stops instead.
Unspaced en dashes (–) only where German typography genuinely needs them:
numeric ranges (395–642, 8.–13. Jh.) and score spans. The verifier warns on
both. The lone em-dash glyph as an empty-value placeholder in the UI chrome is
fine.

## Glossary tooltips

`GLOSSARY` powers an optional, toggleable layer of hover tooltips for technical
terms and abbreviations. When enabled (a top-bar button, off by default, state
persisted), glossary terms get a subtle dotted underline; hovering ~1.2 s (or
tapping/clicking) shows a panel with the spelled-out form, a one-line
explanation and, when the entry has a `ref`, a clickable "Im Skript" line that
opens the excerpt drawer. Terms are matched automatically across the hub with
word boundaries and case-sensitivity, so an abbreviation like `AK` will not
match inside another word.

Engine-handled safeguards:
- **Anti-spoiler**: tooltips are suppressed on flashcard fronts, quiz question
  texts, MC options, match statements and cloze inputs, so a tooltip can never
  reveal the answer being tested.
- **No accidental toggling**: clicking a glossed term inside an accordion
  heading, sidebar link or dashboard row shows the tooltip WITHOUT triggering
  the underlying element.
- **First-mention only**: each term is highlighted once per box (per accordion,
  per quiz card, per flashcard face); repeat mentions stay plain. So define as
  many terms as the material needs, richer coverage beats fewer entries.

**Aliases are essential in German.** The matcher is exact and case-sensitive, so
declensions and plurals silently miss: add `alias` arrays for inflected forms
('Xenodochium' → `alias:['Xenodochien']`), capitalized sentence-start variants
of lowercase keys ('competitive dialogue' → `alias:['Competitive dialogue']`),
and common short forms ('Gaußsche Summenformel' → `alias:['Gauß-Formel']`).
Keys and aliases must be plain unicode; HTML entities in keys never match at
runtime (the verifier errors on them).

**What to put in the glossary: the three-part inclusion test.** The glossary
is a just-in-time memory aid for prerequisite knowledge, not a second flashcard
deck. A term earns an entry only if ALL three hold:
1. **Opaque without prior study**: abbreviations/acronyms, Latin/foreign/technical
   terms, named models/theories/laws/effects/key persons.
2. **Appears outside where it is defined**: the value of a tooltip is recalling a
   term from section 3 while reading section 7 or a quiz explanation. A term used
   once, right where the text defines it, gains nothing.
3. **Forgetting it blocks comprehension** of the sentence it appears in.
Heuristic: sweep your own bold/emphasised terms; most pass the test.
**Do NOT** glossary-ize plain everyday words, terms defined inline in the same
sentence, or a section's own headline concept (pure noise).

**One concept, one entry.** Abbreviations are `alias`es of the spelled-out
entry ('Fundamentaler Attributionsfehler' with `alias:['FAF']`), NEVER separate
keys; separate keys drift apart and double-underline the same scope. Same for
name variants ('Katharsis' with `alias:['Katharsis-Hypothese']`).

**Description format, strictly lean.** `desc` is 1-2 sentences, <=220 chars:
first sentence = the operative definition that makes the surrounding sentence
readable in 5 seconds; optional second sentence = the ONE distinction or
mechanism people confuse. The canonical name + source citation go in `long`
('Bystander-Effekt (Latané & Darley, 1970)'), not in `desc`. Study results,
percentages, procedures, condition lists belong in the Lernen section and in
cards, never in tooltips (they also leak answers next to quiz items).

**Always set `ref`** to the section where the term is taught whenever the term
appears in 2+ sections; the tooltip's "Im Skript" jump is most valuable exactly
there. Entries that never occur inline are still useful in the Glossar view;
the verifier flags dead entries, over-long descs, duplicate-abbreviation keys
and missing refs so every deviation is a conscious choice.

**Amount: scale to the content (no fixed cap).** A typical course lands around
**40–70** entries; jargon-rich courses **70–120+**. The **key must appear
verbatim** in the text (or via an alias) to be detected. The Glossar tab
auto-appears at **≥ 12** entries. (Hover delay = the `GLOSS_DELAY` constant.)

Rules:
- **Every** POOL item and card needs a valid `pri` and a `ref` that matches an
  existing `data-sec` id (anchors validated against the section's accordion count).
- **Every item needs a non-empty `e`**, including `short` items, where `e`
  names the key points the student must check their own answer against.
- **Amount: scale to the course content, and be generous (no upper cap).** Create
  enough practice to *actually learn the whole course* in both modes, roughly one
  quiz item per testable fact/relationship and one flashcard per term/concept.
  Practical **floors** (go well above them for content-rich courses):
  **POOL ≥ 70** (broad courses **100–160+**), **CARDS ≥ 55**, **GLOSSARY 40–70**.
  The verifier also warns on a poor **question-type mix** (mc/tf/cloze each
  >=10%, shorts/match expected where the material supports them) and on **thin
  volume for section-rich courses** (>=8 quiz items and >=5 cards per section
  average once a hub has 8+ sections).
  **Every** `data-sec` section should carry **≥ 4–6 POOL items** and **≥ 3 cards**;
  no thin sections (merge a section into a neighbour if it can't support that).
  When in doubt, make more, not fewer; a hub that under-covers the material has
  failed its job.
- **Core/ext split (keep the two modes meaningful):** aim for about **45–55 % `core`**
  and the rest `ext`. The `core` set must on its own be enough to pass; `ext`
  rounds it out to complete mastery. Tune to the exam weighting; the verifier
  warns outside **45–70 %**. Everything feels "core" when extracting: resist.
- **Mirror the exam's question mix** and **use every item type that fits**,
  including **`match`** for natural pairings (term↔definition, concept↔example,
  structure↔function, author↔theory). Skip match only where pairings feel forced.
- `CARDS` can merge a term↔definition glossary with Q→A flashcards.

## Lesson widgets (interactive elements inside Lernen)

Widgets are small interactive elements placed inside a learn section. You write **data only**; the code is the fixed, tested widgets module in `assets/modules/` (`widgets.css`, `widgets.js`). Never write your own script or CSS for them.

```html
<div class="wx" data-wx="TYPE"><script type="application/json">{ …config… }</script></div>
```

A hub that uses widgets carries the module as an add-on: paste `widgets.css` into `<style data-addon="wx-kit">` directly after the engine `</style>`, and `widgets.js` into `<script data-addon="wx-kit">` directly after the engine `</script>`. LearnHub Studio does this automatically and replaces the module with the current version on every update.

| Type | Use it for | Config (required fields first) |
|---|---|---|
| `check` | one quick question after an idea | `{"q","o":[…],"a":index,"e":"why"}` or open: `{"q","a":"model answer"}`; optional `hint` |
| `sort` | assigning statements to categories | `{"title","buckets":[…],"items":[{"t","b":bucketIndex,"e"}]}` |
| `order` | bringing steps or phases into sequence | `{"title","items":[in the correct order],"explain"}` |
| `flow` | a process or chain | `{"title","nodes":[{"t","d","tone"}],"cycle":bool}` |
| `steps` | a step-through explanation or worked example | `{"title","steps":[{"t","html"}]}` |
| `bars` | comparing a few quantities | `{"title","bars":[{"label","v","tone"}],"unit","digits","max","targets":[{"label","v"}]}` |
| `timeline` | events in time | `{"title","events":[{"when","t","d"}]}` |
| `plot` | a formula the learner can explore | `{"title","x":[min,max],"y":[min,max],"xlabel","ylabel","fns":[{"f":"expr in x and params","label"}],"params":{"k":{"label","min","max","step","value"}},"points":[{"x","y","label"}]}` |
| `calc` | a small calculator | `{"title","inputs":{"p":{"label","min","max","step","value","unit"}},"outputs":[{"label","f":"expr","unit","digits"}]}` |
| `hotspot` | labelling parts of an image | `{"title","img" or "svg","spots":[{"x","y","t","d"}],"quiz":bool}` (x, y in percent) |
| `figure` | a schematic chart the source describes or shows: curves, phases, labelled regions | see below |
| `scene` | a bespoke interactive explainer for one key concept (a mechanism, a simulation, a labelled system) | `{"title","html":"self-contained fragment","height":px,"alt":"what it shows","note"}`, see below |

All types accept `title` and `note`. Tones: `accent`, `warn`, `good`, `violet`, `bad`, `gold`, `muted`.

**figure** draws on a 0–100 grid (x to the right, y upwards):

```json
{"title":"Hype Cycle","x":"Zeit","y":"Erwartungen",
 "zones":[{"to":25,"label":"Phase 1"},{"to":100,"label":"Phase 2"}],
 "curves":[{"pts":[[0,3],[18,95],[40,25],[100,66]],"label":"Erwartungen","tone":"accent","dash":false,"step":1}],
 "labels":[{"x":24,"y":96,"t":"Gipfel","sub":"optional second line","anchor":"start","step":2}],
 "lines":[{"x":40,"label":"heute"},{"y":70,"label":"Leistungsgrenze","side":"end"}],
 "dots":[{"x":30,"y":40,"n":1}],
 "steps":["Caption for step 1.","Caption for step 2."],
 "alt":"One-sentence description for screen readers."}
```

`pts` are joined by a smooth curve that never overshoots. With `steps`, the figure becomes a step-through with back, next and play: every element with `"step": n` appears at step n, elements without `step` are always visible. Place labels in free space; a label must not sit on a curve or a divider. A horizontal line carries its label above its left end; with `"side":"end"` the label sits below its right end, which is the right choice when a curve starts at the left end of the line.

**scene** is for the few concepts where seeing the mechanism move does more than any chart: how a cell makes a protein, why a wing lifts, how a market tips. You write the whole scene as one HTML fragment (markup, a `<style>`, a `<script>`); the module runs it in a locked frame.

- Self-contained: no network, no libraries, no fonts, no images except inline SVG or `data:`; no browser storage. Up to 150 kB.
- Colours come from the hub: use `var(--ink)`, `--soft`, `--muted`, `--line`, `--paper`, `--surface-2`, `--accent`, `--good`, `--warn`, `--bad`, `--violet`, `--gold`. Read them with `getComputedStyle` when drawing on a canvas. Never hard-code a light or dark background.
- Works from 320 px width, with touch and keyboard. Controls are real `<button>` and `<input>` elements.
- Must be interactive: at least one control changes what is shown. If it animates on its own, give it play and pause and start paused when `window.REDUCED` is true.
- Label what is shown and state the one idea the learner should take away. Say in `note` when the scene is schematic and not a measurement.
- The lesson text stays complete without the scene. A scene adds understanding; it never carries a fact alone.
- At most three scenes per hub, for the ideas the course turns on.
- Keep a `brief` next to `html` (three to six sentences: what is shown, what the learner can change, which insight follows). LearnHub Studio writes scenes from the brief in a separate step and uses it again when a scene is rewritten. The full rules for writing a scene are in `assets/scene-instructions.md`.
- In the JSON, write every `<` of the fragment as `\u003c` so its tags cannot end the data element. LearnHub Studio's `widgetMarkup` does this.
- A scene cannot be checked for scientific correctness by the verifier. Build it from the course's own explanation, and avoid popular but wrong shortcuts.

### Active reading (default)

Reading without thinking does not stick. Each block that explains a concept ends with one short widget that makes the learner use it:

- About one small `check` per idea-sized accordion. Larger widgets only where the content has that shape: process → `flow` or `order`, categories → `sort`, quantities → `bars`, a formula → `plot`.
- Vary the kind of thinking: predict before the reveal, sort, order, find the error, fill in a missing step of a worked example (`steps`), explain in one sentence and compare with the model answer (open `check`).
- Widgets are ungraded and separate from POOL and CARDS. A `check` must never repeat a POOL question word for word; it asks about the idea just read, in different words.
- Feedback explains why (`e`). Never make content depend on answering.
- Reference sections (formula lists, exam logistics) get none.

### Visual first, without losing information

If the source describes or shows a chart, a curve, a process or a structure, draw it; do not only describe it in a table.

- A described or pictured chart → `figure`, matching the axes, phase names and curve shape of the source. If the source gives two readings of an axis, show both curves.
- Every term the table or text carried must appear in the widget's data or its `note`. Keep the table below the figure as a compact summary when it holds exam wording.
- Figures carry content. No decorative graphics.
- State in `note` when a figure is an idealised sketch or your own example.

## Past-exam questions (Altfragen)

If the materials include **past exam questions** (Altfragen, mock exams, a tutor's
"what came up" notes), treat them as the **highest-signal practice you have**, but
**integrate them into their topic sections; do not isolate them.**

- Build each past question as a normal POOL item (`mc`/`tf`/`cloze`/`short`/`match`)
  inside the **matching `data-sec`**, and add **`exam:true`**.
- The engine then auto-adds a **"★ Nur Altfragen"** toggle in Quiz *and* Karteikarten,
  an **"Altfrage"** badge, and an **"Altfragen X/Y gemeistert"** line in Fortschritt.
  The **Probeklausur draws preferentially from `exam:true` items**. Everything
  auto-hides when a course has no flagged items.
- **Don't** make a separate "Altfragen" section/view; it fractures topic-based
  learning and the spaced-repetition pool.
- **Don't** rely on the past questions alone: exams usually reuse the **topics**,
  not the exact wording. Keep broader topical items around the faithful ones.
- **K-Prim / multiple-true-false** past questions: split each statement into its
  own `tf` item (this mirrors how K-Prim is actually scored) and flag each `exam:true`.

## Probeklausur (exam simulation)

The Quiz bar has a **🎓 Probeklausur** button: a timed run of `SIM.n` questions in
`SIM.minutes` minutes with **feedback withheld until submission**. Selected answers
are only marked neutrally, explanations and Skript links stay hidden, then
everything is revealed and graded at once ("Abgeben", or automatically when time
runs out). Unanswered questions count as wrong; `exam:true` items are preferred,
then `core`. Short-answer items are excluded by default; a **"mit Kurzantworten"**
checkbox includes them with a **guaranteed quota** proportional to their pool
share (so they appear even when Altfragen would otherwise fill every slot);
they are answered mentally or on paper during the timer, the model answer is
revealed and self-graded after submission, and they are not part of the auto
score. Results feed normal progress AND the **Probeklausur history** shown in
Fortschritt (last runs as a score trend). Starting a new round or changing
filters cancels a running simulation. **Set `SIM` to mirror the real exam.**

## Progress preservation (critical when regenerating)

Item progress is keyed by `COURSE.id + hash(q)` for quiz items and
`COURSE.id + hash(front)` for cards (djb2, the engine's `hash()`), so:

- **Keep `COURSE.id` stable** across regenerations; changing it orphans all progress.
- Adding/removing items and changing `o`/`a`/`e`/`pri`/`ref`/`pairs`, `title`,
  `meta`, Lernen content or the glossary is **safe**.
- **Rewording an existing `q` or `front` changes its id.** When you must, add a
  `const MIGRATE = { 'oldId':'newId' }` entry (compute both ids with the engine's
  own `hash()`); the engine moves the stored progress on next load, in both the
  readiness store and the Lernplan store.
- Keep the output **filename/path stable** too; some browsers partition
  `file://` localStorage by path.

## Built-in engine features (automatic, no per-course work)

- **Light/dark mode** toggle; remembered, matches the OS setting on first load, and applied by a tiny head script before first paint (no light flash for dark-mode users). All colours are semantic CSS tokens with a `[data-theme="dark"]` override.
- **Fully responsive / mobile layout**: on narrow screens the top bar reflows (brand + tool buttons on the first row, view tabs full-width beneath), wide tables become horizontally scrollable, the keyboard-shortcut button is hidden (touch), and spacing/type scale down. No horizontal page scroll down to ~360 px. **Touch reliability:** all controls use `touch-action:manipulation` (no 300 ms tap delay), tab targets are ≥44 px, the app-bar sits above content (`z-index:70`), and the otherwise-sticky quiz/cards toolbars are `position:static` on phones so nothing rides up into the view tabs. (This was a real bug once; keep these rules.)
- **Lucide-style icons** as an inline SVG sprite (fully offline, theme-aware).
- **Styled in-hub dialogs** for all confirmations and notices (submit with open questions, reset, backup messages); no native browser popups.
- **Keyboard shortcuts**: `Space` flip · `←/→` prev/next · grading **Frei:** `1` Nochmal / `2` Gewusst, **Lernplan:** `1` Nochmal / `2` Gut / `3` Einfach (key `1` is ALWAYS the negative grade) · `S` shuffle · `N` new round · `Esc` closes drawer/tooltip/help or goes back. Quiz options are keyboard-operable (Tab + Enter/Space).
- **Expand/collapse-all** in the Lernen sidebar; **printing** auto-expands all accordions and restores their state afterwards.
- **Skript-Auszug drawer** for all cross-links (see "Cross-links"), with labeled back button for full jumps; the drawer is a proper dialog (focus moves in and back, background scroll locked, browser Back or Esc closes it).
- **Zusatzthemen toggle** (engine-handled): mark optional/legacy content with `data-set="extra"` on a `<section class="learn">` and `set:'extra'` on its POOL/CARDS items. A toggle button (next to the theme button) shows/hides all such content everywhere (learn, sidebar, topic filters, quiz, cards); it is OFF by default, persisted per course, and **extra items never count toward Prüfungsbereitschaft** (bonus practice). Use for previous-semester or out-of-scope material the user may still want.
- A **Zuordnen mode** in Karteikarten (engine-handled): a two-column term<->description matching trainer auto-built from GLOSSARY (6 random pairs per round, Fehlversuch counter, persisted perfect-round streak). Appears automatically when the glossary has >=6 entries with descriptions; nothing to author.
- **External links (videos etc.) in Lernen content are welcome**: when the course material references videos, Mediathek links or web resources, include them as normal `<a href="..." target="_blank" rel="noopener">` links inside the relevant accordion, labeled in German with what the video shows. The engine treats them like any content link.
- **Milestone rewards** (engine-handled, one-shot, persisted): confetti + notice at 100% Prüfungsrelevant (unlocks the gold theme in the theme cycle) and at 100% Gesamt (unlocks the **Finale** button in Fortschritt: min(10, seen) hardest items at Blitz tempo; >=90% earns a permanent crown). "Finale" is deliberately language-neutral, keep the name in English-language hubs.
- A searchable **Glossar view** (auto-appears at ≥ 12 entries) and the **glossary tooltip layer** with aliases, anti-spoiler and click guards.
- A **Lernplan spaced-repetition mode**: exam date in, review intervals and new-card pacing scale to the days remaining; plan panel with due/new/coverage/forecast. The daily new-card quota is consumed when a card is actually graded, so opening the plan without studying costs nothing.
- **Adaptive quiz**: rounds prioritise unseen, wrong and due items, skip mastered ones until due; only actually answered items of the previous round are de-prioritised. **"Nur Fehler"** chip drills last-wrong items only. Every quiz card shows its learning state ("Neu", "fällig" after a wrong answer, otherwise "Box 1–5").
- **Kern-Bereitschaft** (core mastered) vs **Gesamt-Bereitschaft** (all mastered) gauges; the sidebar shows a subtle mastery tick per topic once that topic has progress (hidden at 0 %).
- **Altfragen filter**: the Quiz chip appears only when POOL has `exam:true` items, the Karteikarten chip only when CARDS has them (no empty filters). **Probeklausur** with history trend, **daily stats line**.
- Persistence via **localStorage** plus **backup**: copyable code AND save/load as a `.json` file; restore validates the course id. Fortschritt shows a one-line backup reminder once substantial progress exists without any export. Text inputs disable autocorrect/autocapitalize (mobile keyboards would mangle technical terms); hover styles are neutralised on touch devices. **Reset** clears progress, Lernplan state, daily stats and sim history but keeps the exam date. The hub reopens on the last-used view.
- Footer: "Basiert auf: <COURSE.meta>" plus the author line ("Zusammenfassung &
  Gestaltung: <meta.author>", left out when no author is given; `UI.authorLine`
  replaces the whole line), the engine version, and the choice of interface
  language (Deutsch / English). The choice is stored in the browser for every hub.
- **Two interface languages**: every text of the interface exists in German and
  English (`STR` in the engine). Fixed labels inside the lesson content are
  content, not interface: write them in the language of the hub (see Workflow).

## Workflow

1. **Read all course material** (slides, script, textbook excerpts, control
   questions, worksheets-with-solutions, quiz screenshots, student "what came up"
   notes). Extract the **exam intel**: question format(s) and the **high-yield
   topics**. Also extract the **course metadata** for `COURSE.meta` (course name,
   lecturer, university, term) from title slides/headers; omit anything not
   stated. Base everything on the sources; do not invent facts.
   **Mandatory figure/scan pass; do NOT rely on text extraction alone.** `pdftotext`
   (and pptx/docx text) only return the *text layer*. Two things slip through and MUST be
   caught before writing content: **(a) image-only / scanned / handwritten pages** and
   **(b) text baked into figures/diagrams/tables** (process flows, models, decision graphs,
   worked-example tables, anatomical plates); the latter is invisible to any density check.
   This pass is **required for every deck, every time**.
   - **Per-page triage (run it, don't eyeball a total):** for each PDF, compute
     **chars-per-page for every page** and list pages under ~120 c/p, e.g.
     `for p in $(seq 1 $N); do c=$(pdftotext -f $p -l $p -layout f.pdf - | tr -d '[:space:]' | wc -c); [ $c -lt 120 ] && echo "p$p ($c)"; done`
     (`pdfimages -list` also flags full-page images). Section dividers/title/logo slides are
     the expected low-text noise; **render and read everything else.**
   - **Also render high-yield figure/table slides even when page density looks fine.**
   - **Read visually:** `pdftoppm -png -r 150 -f P -l P file.pdf out`, then read the PNG with
     the multimodal Read tool (it interprets diagrams, handwriting and non-English text).
     Use `tesseract`/OCR only as a last resort. Fold whatever is genuinely new into the
     content; if a figure only re-illustrates captured text, note it and move on.
2. **Plan the sections**: one `data-sec` per topic, clean ids, coverage floors in mind.
3. **Write the Lernen content**: teach for understanding with explanatory prose,
   worked examples, tables, mnemonics and connections, not bare term=definition
   lists. Tag high-yield blocks `<span class="tag must">Prüfungsrelevant</span>`
   and calculation blocks `<span class="tag calc">Rechnung</span>`. These tags
   and the titles of boxes (`<div class="example"><div class="t">Beispiel</div>`)
   are part of the content: write them in the language of the hub
   ("Exam-relevant", "Calculation", "Example" in an English hub). Follow the
   dash policy. For math, use `<sup>/<sub>` and Unicode (√, ², x₁) consistently
   in BOTH Lernen content and quiz strings (carets only where a cloze blank IS
   the exponent).
4. **Write POOL + CARDS + GLOSSARY** covering ALL material; mirror the exam's
   real mix of item types; give every item a non-empty `e`; set `pri` + `ref`
   (use `#N` anchors for long sections); flag Altfragen `exam:true`; set `SIM`
   to the real exam format; give glossary entries their aliases and `ref`s.
5. **Verify**: `node assets/verify.mjs <hub.html> <template.html>`. Fix every
   ERROR; fix or consciously accept every WARN (see "Verification").
6. Deliver the single HTML file to the course's **`Learning Material/`** folder,
   named `<Course>-Lern-Hub.html`. Keep older files unless told to replace; when
   replacing, follow "Progress preservation". Optionally offer a plain-text
   **Spickzettel** (compact cheat sheet of the core content) as a companion file.

## Verification (run before finishing)

Run the bundled verifier; it encodes every check below and exits non-zero on errors:

```
node assets/verify.mjs <hub.html> <template.html>
```

It checks: tag balance; `node --check` on the script; **byte-identity of the
ENGINE and the `<style>` block against the template** (only `--accent*` lines may
differ); `ENGINE_VERSION` present; **the language** (`COURSE.lang` is a language
code and the `lang` attribute of the page says the same); per-type data rules (mc index/duplicates/
position-dependent options, tf boolean, cloze exactly-one-`___` with non-empty,
entity-free answers, short model answer, match pairs ≥ 2 with unique terms);
non-empty `e` on every item; valid `pri`/`ref` including `#N` anchor ranges;
**duplicate q/front detection** (progress-ID collisions); core share (warns
outside 45–70 %); per-section coverage floors; **glossary audit** (entity-keys
are errors; dead entries and all-caps candidate misses are warnings); and the
**dash policy** (warns on em dashes and on spaced en dashes in content).

If Node is unavailable, do the same checks by hand against "Data formats", plus:
- Strip HTML comments, then check tag balance for `div / section / script /
  style / details / body / html`.
- Extract the real `<script>` (the longest `<script>` block) and confirm the part
  after the `ENGINE (do not edit when reusing)` marker is byte-identical to the
  template.
- **Figure/scan coverage (self-audit):** confirm the per-page density triage was run on
  every source PDF, and that every low-text page and every high-yield figure/table slide
  was rendered and read; its content is either represented in the hub or consciously
  judged decorative. If you cannot say this for a deck, you have not finished step 1.

## Cross-course Übersicht (optional deliverable)

A standalone `Lern-Hub-Übersicht.html` in the courses root folder lists every
hub as a card with links and live Kern/Gesamt rings, read from each hub's
`<COURSE.id>:summary` localStorage snapshot (works where `file://` pages share
one storage origin, e.g. Chrome; elsewhere the cards degrade to plain links).
When delivering a NEW hub, add one entry to its `HUBS` list:
`{ id:'<COURSE.id>', title:'Anzeigename', path:'relativer/Pfad/zum/Hub.html' }`.

## Notes for other LLMs / agents

This skill is self-contained Markdown. The engine in
`assets/hub-engine-template.html` is plain HTML/CSS/vanilla-JS with no external
dependencies; any agent can copy it and inject content + data as described
above. The `ENGINE_VERSION` constant identifies the engine generation; if a
hub's version differs from the template's, regenerate the hub from the current
template rather than editing its engine in place. If you cannot run Node, do the
data-integrity checks by hand against the formats listed under "Data formats".

---

Copyright (c) 2026 Alexander Neben (Tellurion). Licensed under FSL-1.1-MIT, see LICENSE-FSL.md and LICENSING.md: free for any use except a competing product; MIT two years after publication. What you write into a hub while following these instructions is MIT-licensed and belongs to the hub.
