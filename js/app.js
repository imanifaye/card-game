/*
 *  Design School is a Game
 *  A nine-question quiz deals one of six design-student cards (Figma: Mini-Capstone,
 *  "Final Card Iterations"); the results page puts the player's face in the card's
 *  Canvas with getUserMedia.
 *
 *  Each card starts the Canvas on its own WebGPU shader (CARD_EFFECT): All-Nighter →
 *  RGB Split, Pixel Pusher → Pixel, Silent Crit → Engraving, Unsaved File → Glitchy,
 *  Lonely Runt → Blobby, Misaligned Print → Halftone. The player can switch in
 *  Customize. Without WebGPU the plain <video> / snapshot is shown instead.
 */

'use strict';

// ───────── Data ─────────

const CARD_KEYS = Object.keys(CARDS);

// Each answer gives 2 points to one card and 1 to another. The All-Nighter only
// scores from answers about losing sleep or sinking hours into something, so
// it's the hardest card to get. Every card can win: across all 131,072 answer
// combinations it's roughly All-Nighter 5%, each Rare 10%, each Common 22–30%.
const QUESTIONS = [
  {
    title: 'It’s the night before critique. You…',
    options: [
      { label: 'Stay up and finish everything', scores: { 'all-nighter': 2, 'pixel-pusher': 1 } },
      { label: 'Keep polishing one tiny detail', scores: { 'pixel-pusher': 2, 'misaligned-print': 1 } },
      { label: 'Send it to the printer and hope', scores: { 'misaligned-print': 2, 'unsaved-file': 1 } },
      { label: 'Wonder if anyone would notice if yours was missing', scores: { 'lonely-runt': 2, 'silent-crit': 1 } }
    ]
  },
  {
    title: 'In critique, you’re the one who…',
    options: [
      { label: 'Nods and says nothing', scores: { 'silent-crit': 2, 'lonely-runt': 1 } },
      { label: 'Has notes on everyone’s kerning', scores: { 'pixel-pusher': 2, 'misaligned-print': 1 } },
      { label: 'Shows up on two hours of sleep', scores: { 'all-nighter': 2, 'misaligned-print': 1 } },
      { label: 'Is presenting a version from last week', scores: { 'unsaved-file': 2, 'silent-crit': 1 } }
    ]
  },
  {
    title: 'Your desk drawer is full of…',
    options: [
      { label: 'Hard drives full of “final_FINAL_v3” files', scores: { 'unsaved-file': 2, 'lonely-runt': 1 } },
      { label: 'Test prints that came out crooked', scores: { 'misaligned-print': 2, 'pixel-pusher': 1 } },
      { label: 'Empty energy drink cans', scores: { 'all-nighter': 2, 'unsaved-file': 1 } },
      { label: 'Sketches nobody has seen', scores: { 'lonely-runt': 2, 'silent-crit': 1 } }
    ]
  },
  {
    title: 'What part of the design process is your least favorite?',
    options: [
      { label: 'Presenting your work', scores: { 'silent-crit': 2, 'lonely-runt': 1 } },
      { label: 'Brainstorming/sketching', scores: { 'misaligned-print': 2, 'unsaved-file': 1 } },
      { label: 'Revisions', scores: { 'unsaved-file': 2, 'silent-crit': 1 } },
      { label: 'Research', scores: { 'lonely-runt': 2, 'misaligned-print': 1 } }
    ]
  },
  {
    title: 'Pick a typeface:',
    options: [
      { label: 'Something unserious like Comic Sans or Papyrus', scores: { 'lonely-runt': 2, 'misaligned-print': 1 } },
      { label: 'Something classic like Helvetica or Futura', scores: { 'pixel-pusher': 2, 'silent-crit': 1 } },
      { label: 'Something trendy like Poppins or Instrument Serif', scores: { 'misaligned-print': 2, 'unsaved-file': 1 } },
      { label: 'Something dependable like Inter or Roboto', scores: { 'silent-crit': 2, 'unsaved-file': 1 } }
    ]
  },
  {
    title: 'When choosing a typeface, you...',
    options: [
      { label: 'Pick from your font library', scores: { 'silent-crit': 2, 'unsaved-file': 1 } },
      { label: 'Look on Adobe Fonts', scores: { 'misaligned-print': 2, 'silent-crit': 1 } },
      { label: 'Check a niche type foundry', scores: { 'pixel-pusher': 2, 'lonely-runt': 1 } },
      { label: 'Make your own', scores: { 'all-nighter': 2, 'pixel-pusher': 1 } }
    ]
  },
  {
    title: 'What printing process do you like the most?',
    options: [
      { label: 'Digital', scores: { 'unsaved-file': 2, 'silent-crit': 1 } },
      { label: 'Offset', scores: { 'pixel-pusher': 2, 'misaligned-print': 1 } },
      { label: 'Risograph', scores: { 'misaligned-print': 2, 'lonely-runt': 1 } },
      { label: 'Letterpress', scores: { 'lonely-runt': 2, 'all-nighter': 1 } }
    ]
  },
  {
    title: 'A design tool you can’t live without:',
    options: [
      { label: 'Photoshop, Illustrator, or InDesign', scores: { 'unsaved-file': 2, 'pixel-pusher': 1 } },
      { label: 'Figma', scores: { 'pixel-pusher': 2, 'silent-crit': 1 } },
      { label: 'Blender or Cinema 4D', scores: { 'all-nighter': 2, 'unsaved-file': 1 } },
      { label: 'After Effects or Cavalry', scores: { 'unsaved-file': 2, 'all-nighter': 1 } },
      { label: 'Premiere Pro or DaVinci Resolve', scores: { 'unsaved-file': 2, 'all-nighter': 1 } },
      { label: 'Canva or Adobe Express', scores: { 'lonely-runt': 2, 'misaligned-print': 1 } },
      { label: 'Procreate', scores: { 'lonely-runt': 2, 'silent-crit': 1 } },
      { label: 'Affinity', scores: { 'misaligned-print': 2, 'lonely-runt': 1 } }
    ]
  }
];

// shaders.com ESM bundle, pinned. https://shaders.com/docs/components
const SHADERS_URL = 'https://cdn.jsdelivr.net/npm/shaders@4.0.4/dist/js/bundle.js';

// Relative luminance of a '#rrggbb' colour (0 = black, 1 = white)
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

// Canvas shaders. Each card starts with its own shader (CARD_EFFECT);
// the Customize section on the results page lets the player pick any of these.
// `type` is a shaders.com component; `custom` is one of our own renderers.
const EFFECTS = {
  chromatic: {
    type: 'ChromaticAberration',
    label: 'RGB Split',
    props: () => ({ strength: 0.35, angle: 20 })
  },
  engraving: {
    type: 'Engraving',
    label: 'Engraving',
    // Line weight grows with darkness, so the ink must be the darker colour or
    // the portrait reads as a negative. Dark-canvas cards (cream on navy/slate)
    // would put light ink on dark paper, so order the pair by luminance.
    props: (c) => {
      const [ink, paper] = luminance(c.onCanvas) <= luminance(c.canvas) ? [c.onCanvas, c.canvas] : [c.canvas, c.onCanvas];
      return { style: 'crosshatch', frequency: 110, inkColor: ink, paperColor: paper };
    }
  },
  glitch: {
    type: 'Glitch',
    label: 'Glitchy',
    props: () => ({ intensity: 0.8, speed: 1, rgbShift: 8, colorBarIntensity: 0.3 }),
    // Glitch fires in bursts: at intensity 0.8 a full burst is on only ~40% of
    // the time, so a download could land on a clean frame. At 1 the burst is on
    // every frame, so exports switch to it for the captured frame only.
    exportProps: { intensity: 1 }
  },
  blobs: {
    custom: 'blobs',
    label: 'Blobby',
    // A still, lumpy fisheye bulge over the middle of the frame (where the face
    // is), fixed ripples across the whole image, and RGB fringing that grows
    // toward the edges. Nothing animates. Values are 0–100.
    props: () => ({ bulge: 55, radius: 72, waves: 50, waveScale: 45, dispersion: 70, vignette: 30 })
  },
  pixel: {
    label: 'Pixel',
    // Recreates the dither effect on Figma Mini-Capstone node 30:162
    // (algorithm "Threshold", pixelSize 8, levels 8, brightness 103, color)
    // plus its 10% duotone noise. "Threshold" with 8 levels is plain colour
    // quantizing, so it maps to Pixelate → Posterize rather than Dither, whose
    // source-colour mode only has two levels.
    layers: () => [
      { type: 'Pixelate', props: { scale: 110 } },                         // ~8px blocks at card size
      { type: 'BrightnessContrast', props: { brightness: 0.03, contrast: 0 } },
      // Figma's 8 levels; Posterize's scale bands harder, so 16 matches it by eye
      { type: 'Posterize', props: { intensity: 16 } },
      { type: 'FilmGrain', props: { strength: 0.12, bias: 0, animated: false } } // the 10% noise layer
    ]
  },
  halftone: {
    label: 'Halftone',
    // Recreates Figma Mini-Capstone group 30:187: a 4px blur, a round-dot
    // halftone (dotSize 21 on a 1711px image ≈ 80 dots across, rotation 0),
    // 25% mono noise, and a paper-texture layer on top. CMYK style gives the
    // ink-on-paper look (pale highlights, dense dots in shadow); every plate
    // sits at 0° to match Figma's straight dot grid.
    layers: () => [
      { type: 'Blur', props: { intensity: 6 } },
      { type: 'Halftone', props: {
        style: 'cmyk', frequency: 60, paperColor: '#f3efe3', // Figma's paper colour
        cyanAngle: 0, magentaAngle: 0, yellowAngle: 0, blackAngle: 0
      } },
      { type: 'FilmGrain', props: { strength: 0.25, bias: 0, animated: false } },
      { type: 'Paper', props: { roughness: 0.5, grainScale: 1, displacement: 0.15 } }
    ]
  },
  none: {
    label: 'No shader'
  }
};

// The shader each card starts on (keys from EFFECTS)
const CARD_EFFECT = {
  'all-nighter': 'chromatic',      // RGB Split
  'pixel-pusher': 'pixel',
  'silent-crit': 'engraving',
  'unsaved-file': 'glitch',        // Glitchy
  'lonely-runt': 'blobs',          // Blobby
  'misaligned-print': 'halftone'
};
// Order of the choices in the Customize section
const EFFECT_CHOICES = ['chromatic', 'engraving', 'glitch', 'blobs', 'pixel', 'halftone', 'none'];

// One screen per entry in QUESTIONS (q1, q2, …), then the name screen
const QUESTION_STEPS = QUESTIONS.map((_, i) => `q${i + 1}`);
const SCREENS = ['intro', ...QUESTION_STEPS, 'name', 'camera', 'results'];

// ───────── Elements ─────────

const $ = (sel) => document.querySelector(sel);
const card = $('#card');
const cardWrap = $('#cardWrap');
const portrait = $('#portrait');
const video = window.video = $('#video');
const still = window.canvas = $('#still');
const flash = $('#flash');
const cameraBtn = $('#cameraBtn');
const captureBtn = $('#captureBtn');
const captureLabel = $('#captureLabel');
const cameraField = $('#cameraField');
const cameraSelect = $('#cameraSelect');
const uploadInput = $('#upload');
const zoomInput = $('#zoom');
const mirrorInput = $('#mirror');
const statusEl = $('#status');

const state = {
  name: '',
  card: 'all-nighter',
  effect: null, // a key of EFFECTS picked in Customize; null = the card's default
  zoom: '1',
  panX: 0,   // photo offset as a fraction of the Canvas width / height
  panY: 0,
  mirror: true
};

const activeCard = () => CARDS[state.card] || CARDS[CARD_KEYS[0]];
// The shader in use: the player's pick from Customize, else the card's default
const defaultEffectKey = () => CARD_EFFECT[state.card] ?? 'chromatic';
const effectKey = () => state.effect ?? defaultEffectKey();
const activeEffect = () => EFFECTS[effectKey()];

const answers = QUESTIONS.map(() => null);
let stream = null;
let source = 'none';        // 'none' | 'live' | 'still'
let stillFromCamera = false;
let hasStill = false;

// ───────── Screens ─────────

let current = 'intro';

function go(name) {
  current = name;
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.dataset.screen !== name; });
  if (QUIZ_STEPS.includes(name)) updateProgress(QUIZ_STEPS.indexOf(name));
  window.scrollTo({ top: 0 });
  document.querySelector(`[data-screen="${name}"] .screen-title`)?.focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const fwd = e.target.closest('[data-go]');
  if (fwd) go(fwd.dataset.go);
  if (e.target.closest('[data-back]')) go(SCREENS[SCREENS.indexOf(current) - 1]);
});

// ───────── Quiz ─────────

// Progress bar: one segment per question (the quiz questions + the name).
// Segments for questions you've already reached are buttons that jump back
// to that question; your earlier answers stay selected.
const QUIZ_STEPS = [...QUESTION_STEPS, 'name'];
const STEP_TITLES = [...QUESTIONS.map((q) => q.title), 'What’s your name?'];
let furthestStep = 0; // highest question index reached so far

function buildProgress(el, index) {
  el.classList.add('progress');
  el.innerHTML = `
    <span class="num">Question ${index + 1} of ${QUIZ_STEPS.length}</span>
    <ol class="progress-steps" aria-label="Questions"></ol>`;
  const list = el.querySelector('ol');
  QUIZ_STEPS.forEach((step, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'progress-step';
    b.dataset.step = String(i);
    b.setAttribute('aria-label', `Question ${i + 1}: ${STEP_TITLES[i]}`);
    if (i === index) b.setAttribute('aria-current', 'step');
    b.addEventListener('click', () => { if (i !== index && i <= furthestStep) go(step); });
    li.appendChild(b);
    list.appendChild(li);
  });
}

// Fill segments up to the current question; segments you've reached are clickable
function updateProgress(index) {
  furthestStep = Math.max(furthestStep, index);
  document.querySelectorAll('.progress-step').forEach((b) => {
    const i = Number(b.dataset.step);
    const here = b.getAttribute('aria-current') === 'step';
    b.dataset.state = here ? 'current' : i < index ? 'done' : i <= furthestStep ? 'reached' : 'todo';
    b.disabled = here || i > furthestStep;
  });
}

QUESTIONS.forEach((q, qi) => {
  const screen = $(`[data-screen="q${qi + 1}"]`);
  const titleId = `q${qi + 1}Title`;
  screen.setAttribute('aria-labelledby', titleId);
  screen.innerHTML = `
    <div class="quiz-wrap">
      <div class="progress" data-progress="${qi}"></div>
      <h2 id="${titleId}" class="screen-title" tabindex="-1"></h2>
      <div class="options" role="radiogroup" aria-labelledby="${titleId}"></div>
      <div class="quiz-nav"><button type="button" class="btn" data-back>Back</button></div>
    </div>`;
  screen.querySelector('h2').textContent = q.title;
  buildProgress(screen.querySelector('[data-progress]'), qi);

  const group = screen.querySelector('.options');
  const buttons = q.options.map((opt, oi) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'option';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.innerHTML = '<span class="option-dot" aria-hidden="true"></span><span></span>';
    b.lastChild.textContent = opt.label;
    b.addEventListener('click', () => {
      answers[qi] = oi;
      buttons.forEach((x, xi) => x.setAttribute('aria-checked', String(xi === oi)));
      // brief pause so the selection registers before the next question
      setTimeout(() => go(SCREENS[SCREENS.indexOf(`q${qi + 1}`) + 1]), 220);
    });
    group.appendChild(b);
    return b;
  });

  group.addEventListener('keydown', (e) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = buttons.indexOf(document.activeElement);
    buttons[(i + dir + buttons.length) % buttons.length].focus();
  });
});

buildProgress($('[data-screen="name"] .progress'), QUESTIONS.length);

function resetQuiz() {
  answers.fill(null);
  furthestStep = 0;
  document.querySelectorAll('.option').forEach((b) => b.setAttribute('aria-checked', 'false'));
  $('#nameInput').value = '';
  $('#nameHint').textContent = '';
}

// Tally points. A Rare or Legendary card has to be won outright: on a tie the
// more common card wins, then the card that scored in more questions, then
// whichever the critique question (Q2) favoured.
const RARITY_RANK = { legendary: 2, rare: 1, common: 0 };

function scoreQuiz(picks = answers) {
  const tally = Object.fromEntries(CARD_KEYS.map((k) => [k, { points: 0, hits: 0, q2: 0 }]));
  QUESTIONS.forEach((q, qi) => {
    const opt = q.options[picks[qi] ?? 0];
    for (const [key, pts] of Object.entries(opt.scores)) {
      tally[key].points += pts;
      tally[key].hits += 1;
      if (qi === 1) tally[key].q2 = pts;
    }
  });
  return Object.entries(tally).sort(([ka, a], [kb, b]) =>
    b.points - a.points ||
    RARITY_RANK[CARDS[ka].rarity] - RARITY_RANK[CARDS[kb].rarity] ||
    b.hits - a.hits || b.q2 - a.q2)[0][0];
}

function dealCard(name) {
  state.name = name;
  state.card = scoreQuiz();
  const c = activeCard();
  $('#resultTitle').textContent = c.title;
  $('#resultBlurb').textContent = `${c.blurb} ${RARITY_LABEL[c.rarity]}, ${c.stars} ${c.stars === 1 ? 'star' : 'stars'}.`;
  state.effect = null; // every new card starts on its own shader (CARD_EFFECT)
  render();
  renderEffectPicker();
  setFxNote();
  loadShaders().catch(() => {}); // warm the 2.5 MB bundle while the camera prompt is up
}

// ───────── Results loading ─────────
// Before the results, a blank card in the dealt card's colors is dealt in, a pen
// scribbles it in from top left to bottom right (assets/card/scribble.svg), and
// it lifts away. Motion language from the Are.na board: a dealt card that
// overshoots, distinct beats with short holds.
// Skipped without GSAP (offline) or when the visitor prefers reduced motion.

const loadingCard = $('#loadingCard');
const loadingScribble = $('#loadingScribble');
const SCRIBBLE_TIME = 1.6; // seconds to draw the scribble
let loadingTl = null;
let finishLoading = null;

function playLoading() {
  // reduceMotion is declared with the card tilt (const, so it exists by the time this runs)
  if (!window.gsap || reduceMotion.matches) return Promise.resolve();
  const c = activeCard();
  for (const [k, v] of [['bg', c.bg], ['border', c.border], ['shadow', c.shadow], ['title-color', c.titleColor]]) {
    loadingCard.style.setProperty(`--c-${k}`, v);
  }

  go('loading');
  const len = loadingScribble.getTotalLength();

  return new Promise((resolve) => {
    loadingTl?.kill();
    finishLoading = () => { finishLoading = null; resolve(); };
    gsap.set(loadingScribble, { strokeDasharray: len, strokeDashoffset: len });
    loadingTl = gsap.timeline({ onComplete: () => finishLoading?.() })
      // 1. Deal: up from below, overshooting into a slight tilt
      .fromTo(loadingCard,
        { y: 140, rotation: -10, scale: 1, opacity: 0 },
        { y: 0, rotation: -3, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' })
      // 2. Scribble: one quick ease-in-out stroke, top left to bottom right,
      //    while the card rocks a little under the pen
      .to(loadingScribble, { strokeDashoffset: 0, duration: SCRIBBLE_TIME, ease: 'power2.inOut' }, '+=0.12')
      .to(loadingCard, { rotation: 2, duration: SCRIBBLE_TIME, ease: 'sine.inOut' }, '<')
      // 3. Hold, then lift toward the viewer into the results
      .to(loadingCard, { y: -16, scale: 1.06, opacity: 0, duration: 0.35, ease: 'power2.in' }, '+=0.4');
  });
}

$('#skipLoadingBtn').addEventListener('click', () => {
  loadingTl?.kill();
  finishLoading?.();
});

// ───────── Card reveal ─────────
// After the loading card, the results open on the card back. It drops in from
// the top like a landing rocket, humming as it slows, then hums softly while it waits.
// A horizontal swipe or drag turns it with the pointer (a tap, Enter, Space or
// an arrow key flips it too). Once the face is up, the title prints in, the
// card slides to its place on the left, and the heading and settings fill in.
// Without GSAP or with reduced motion, the results open finished, face up.

const resultsScreen = $('[data-screen="results"]');
const cardFlip = $('#cardFlip');
const flipPrompt = $('#flipPrompt');
const cardTitleEl = $('#card .c-title');
$('#cardBackFace').innerHTML = cardBackSvg();

const FLIP_COMMIT = 0.3;   // let go past this much of a half turn and it finishes
const FLICK = 0.6;         // or flick faster than this (px per ms)
let revealTl = null;       // drop-in, then the idle shivers
let flipping = false;      // the face is on its way up; input is done

const isRevealing = () => resultsScreen.classList.contains('is-revealing');

// A steady engine hum on the card: two smooth, out-of-step wobbles per axis
// (no random jumps), at amp px. envelope 'settle' starts at full strength and
// eases off to still; 'swell' rises and falls. Moves the inner flip element so
// it layers over whatever the wrap is doing (like the descent).
const STILL = { x: 0, y: 0, rotation: 0 };
function rumble(duration, amp, { envelope = 'settle' } = {}) {
  const p = { t: 0 };
  const TAU = Math.PI * 2;
  return gsap.to(p, {
    t: 1,
    duration,
    ease: 'none',
    onUpdate: () => {
      const t = p.t;
      const s = t * duration;   // seconds in
      const a = amp * (envelope === 'settle' ? (1 - t) ** 1.6 : Math.sin(t * Math.PI));
      gsap.set(cardFlip, {
        x: a * (0.65 * Math.sin(TAU * 7.3 * s) + 0.35 * Math.sin(TAU * 11.1 * s + 1.7)),
        y: a * 0.5 * (0.6 * Math.sin(TAU * 9.4 * s + 0.6) + 0.4 * Math.sin(TAU * 5.2 * s + 2.3)),
        rotation: a * 0.15 * Math.sin(TAU * 6.1 * s + 0.9)
      });
    },
    onComplete: () => gsap.set(cardFlip, STILL)
  });
}

// A soft hum every so often while the card waits to be flipped
function idleShivers(delay) {
  revealTl = gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay })
    .add(rumble(1.1, 0.6, { envelope: 'swell' }))
    // and ease the hint's arrows outward
    .fromTo(flipPrompt.querySelectorAll('.flip-prompt-hint span'), { x: 0 },
      { x: (i) => (i ? 4 : -4), duration: 0.45, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.2);
}

function setRevealing(on) {
  resultsScreen.classList.toggle('is-revealing', on);
  flipPrompt.hidden = !on;
  if (on) {
    cardFlip.setAttribute('role', 'button');
    cardFlip.setAttribute('aria-label', 'Flip to reveal your card');
    cardFlip.tabIndex = 0;
  } else {
    cardFlip.removeAttribute('role');
    cardFlip.removeAttribute('aria-label');
    cardFlip.removeAttribute('tabindex');
  }
}

function startReveal() {
  revealTl?.kill();
  flipping = false;
  setRevealing(true);
  go('results');
  cardFlip.focus({ preventScroll: true });

  gsap.set(cardFlip, { rotationY: 180 });
  gsap.set(cardWrap, { clearProps: 'transform' });
  gsap.set(cardTitleEl, { clipPath: 'inset(0 100% 0 0)' });   // the face's title prints in after the flip
  card.classList.remove('is-shining');

  revealTl = gsap.timeline()
    // Come down from above the window like a rocket easing onto the pad: quick
    // at first, then slowing steadily to a stop, the engine hum fading with it
    .fromTo(cardWrap, { y: -window.innerHeight * 0.85, rotation: -2 },
      { y: 0, rotation: 0, duration: 2.4, ease: 'expo.out' })
    .add(rumble(2.6, 7), 0)
    .fromTo(flipPrompt.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.12 }, 2.1)
    .add(() => idleShivers(1.4));
}

// ── The holo follows the card while it moves ──
// The foil normally shows only under the pointer. Through the flip, the title
// and the slide into place it stays on, and its light (--mx/--my, 0–100%) is
// driven by the motion: the turn sweeps it across, then the slide carries it
// on to the far edge, where the idle drift (style.css → holo) blends in and
// takes over. The light stays where the slide left it so that blend is smooth.
function shine(mx, my) {
  card.style.setProperty('--mx', `${mx}%`);
  card.style.setProperty('--my', `${my}%`);
}
function shineOn() { card.classList.add('is-shining'); }
function shineOff() { card.classList.remove('is-shining'); }
// Light from the turn: 0° (face square on) puts it in the middle; as the face
// tilts away the light slides toward the far edge and drops a little
function shineFromTurn() {
  const r = gsap.getProperty(cardFlip, 'rotationY');
  const a = ((r % 360) + 540) % 360 - 180;   // the face's angle, -180..180
  const t = gsap.utils.clamp(-1, 1, a / 90);
  shine(50 - t * 50, 50 + Math.abs(t) * 30);
}

// Turn the face up from wherever the drag left it (dir 1: on to 360°, -1: back to 0°)
function finishFlip(dir) {
  if (flipping) return;
  flipping = true;
  revealTl?.kill();
  gsap.set(cardFlip, STILL);
  const from = gsap.getProperty(cardFlip, 'rotationY');
  const to = dir > 0 ? 360 : 0;
  const rest = Math.abs(to - from) / 180;   // how much of the half turn is still to go

  shineOn();
  gsap.timeline({ onComplete: afterFlip })
    .to(cardFlip, { rotationY: to, duration: 0.25 + 0.45 * rest, ease: 'back.out(1.4)', onUpdate: shineFromTurn })
    .to(cardWrap, { scale: 1.05, duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1 }, 0)
    .to(flipPrompt, { opacity: 0, y: 8, duration: 0.25, ease: 'power2.in' }, 0);
}

function afterFlip() {
  gsap.set(cardFlip, { rotationY: 0 });
  const light = { x: 50, y: 50 };
  gsap.timeline()
    // The title prints in, in chunky steps like the pixel type, while the
    // light drifts back toward the near edge, ready for the slide
    .to(cardTitleEl, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'steps(12)' }, 0.15)
    .to(light, { x: 22, y: 34, duration: 1.2, ease: 'sine.inOut', onUpdate: () => shine(light.x, light.y) }, 0)
    .add(settleResults, '+=0.4');
}

// The card slides from the middle to its place in the layout, and the rest fills in
function settleResults() {
  const first = cardWrap.getBoundingClientRect();
  setRevealing(false);
  gsap.set(flipPrompt, { clearProps: 'opacity,transform' });
  const last = cardWrap.getBoundingClientRect();
  const wide = matchMedia('(min-width: 900px)').matches;

  gsap.timeline({ onComplete: () => $('#resultTitle').focus({ preventScroll: true }) })
    .from(cardWrap, {
      x: first.left - last.left,
      y: first.top - last.top,
      duration: 0.8,
      ease: 'power3.inOut',
      clearProps: 'transform',
      // the light rides across with the slide, then fades back to rest
      // (a .from tween's ratio runs 1 → 0, so flip it)
      onUpdate() { const k = 1 - this.ratio; shine(22 + k * 66, 34 + k * 36); },
      onComplete: shineOff
    })
    .from('.results-head > *', { opacity: 0, y: -12, duration: 0.5, ease: 'power2.out', stagger: 0.08, clearProps: 'opacity,transform' }, 0.35)
    .from('#controls > *', {
      opacity: 0,
      x: wide ? 48 : 0,   // in from the right beside the card; up from below on phones
      y: wide ? 0 : 24,
      duration: 0.6,
      ease: 'power3.out',
      stagger: 0.07,
      clearProps: 'opacity,transform'
    }, 0.45);
}

// ── Drag or swipe to turn ──
let drag = null;

cardFlip.addEventListener('pointerdown', (e) => {
  if (!isRevealing() || flipping || e.button > 0) return;
  drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp, dx: 0, v: 0, turning: false };
  cardFlip.setPointerCapture(e.pointerId);
});

cardFlip.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  drag.v = (dx - drag.dx) / Math.max(1, e.timeStamp - drag.t);
  drag.dx = dx;
  drag.t = e.timeStamp;
  if (!drag.turning) {
    if (Math.abs(dx) < 6) return;
    drag.turning = true;
    revealTl?.kill();   // stop shivering while it's in hand
    gsap.set(cardFlip, STILL);
    shineOn();
  }
  const p = gsap.utils.clamp(-1, 1, dx / (cardFlip.offsetWidth * 0.9));
  gsap.set(cardFlip, { rotationY: 180 + p * 180 });
  shineFromTurn();
});

function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { dx, v, turning } = drag;
  drag = null;
  if (!turning) {
    if (e.type === 'pointerup') finishFlip(1);   // a tap flips it
    return;
  }
  const p = dx / (cardFlip.offsetWidth * 0.9);
  if (Math.abs(v) > FLICK) finishFlip(Math.sign(v));
  else if (Math.abs(p) > FLIP_COMMIT) finishFlip(Math.sign(p));
  else {
    // Not far enough: spring back, and start shivering again in a bit
    gsap.to(cardFlip, { rotationY: 180, duration: 0.5, ease: 'back.out(2)', onUpdate: shineFromTurn, onComplete: shineOff });
    idleShivers(1.6);
  }
}
cardFlip.addEventListener('pointerup', endDrag);
cardFlip.addEventListener('pointercancel', endDrag);

cardFlip.addEventListener('keydown', (e) => {
  if (!isRevealing() || flipping) return;
  const dir = { Enter: 1, ' ': 1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  finishFlip(dir);
});

async function revealResults() {
  await playLoading();
  if (!window.gsap || reduceMotion.matches) {
    setRevealing(false);
    go('results');
    return;
  }
  startReveal();
}

// Has this browser already allowed the camera for this site? Then the
// permission screen has nothing to ask, so it's skipped.
let cameraAllowed = false; // set after a successful start this session

async function cameraAlreadyAllowed() {
  if (cameraAllowed) return true;
  try {
    const status = await navigator.permissions?.query({ name: 'camera' });
    return status?.state === 'granted';
  } catch {
    return false; // browser can't tell us; show the screen
  }
}

$('#nameForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#nameInput').value.trim();
  if (!name) {
    $('#nameHint').textContent = 'Enter a name to continue.';
    $('#nameInput').focus();
    return;
  }
  $('#nameHint').textContent = '';
  dealCard(name);
  if (await cameraAlreadyAllowed()) {
    startCamera(); // warms up behind the loading card
    revealResults();
  } else {
    go('camera');
  }
});

$('#nameInput').addEventListener('input', () => { $('#nameHint').textContent = ''; });

// Start every visit with an empty name. Firefox and Safari otherwise restore
// typed form values on reload and on Back/Forward, which carries one tester's
// name into the next session.
$('#nameInput').value = '';
window.addEventListener('pageshow', (e) => { if (e.persisted) resetQuiz(); });

$('#allowCameraBtn').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Waiting for permission…';
  await startCamera();
  btn.disabled = false;
  btn.textContent = 'Allow camera';
  revealResults();
});

$('#skipCameraBtn').addEventListener('click', () => {
  setStatus('Start the camera or upload a photo whenever you’re ready.');
  revealResults();
});

$('#startOverBtn').addEventListener('click', () => {
  stopCamera();
  hasStill = false;
  stillFromCamera = false;
  state.effect = null;
  setSource('none');
  setStatus('');
  resetQuiz();
  resetFraming();
  resetGalleryShare();
  go('intro');
});

// ───────── Zoom + mirror ─────────

zoomInput.addEventListener('input', () => { setZoom(Number(zoomInput.value)); });
mirrorInput.addEventListener('change', () => { state.mirror = mirrorInput.checked; render(); });

// ───────── Render ─────────

function setField(name, value) {
  document.querySelectorAll(`[data-field="${name}"]`).forEach((n) => { n.textContent = value; });
}

const CARD_VARS = ['bg', 'border', 'shadow', 'canvas', 'canvasBorder', 'onCanvas', 'titleColor', 'box', 'boxBorder', 'body'];
const starsEl = $('#stars');
const portraitArt = $('#portraitArt');

function render() {
  const c = activeCard();
  card.dataset.card = state.card;
  card.dataset.rarity = c.rarity;
  for (const k of CARD_VARS) card.style.setProperty(`--c-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, c[k]);
  card.style.setProperty('--title-size', c.titleSize);

  setField('title', c.title);
  setField('text', c.text);

  if (starsEl.dataset.card !== state.card) {
    starsEl.dataset.card = state.card;
    portraitArt.innerHTML = placeholderSVG(c.placeholder);
    starsEl.setAttribute('aria-label', `${RARITY_LABEL[c.rarity]}: ${c.stars} of 3 stars`);
    starsEl.replaceChildren(...Array.from({ length: c.stars }, () => {
      const img = new Image(28, 28);
      img.src = STAR_SRC(state.card);
      img.alt = '';
      return img;
    }));
  }

  portrait.style.setProperty('--zoom', state.zoom);
  portrait.style.setProperty('--pan-x', `${state.panX * 100}%`);
  portrait.style.setProperty('--pan-y', `${state.panY * 100}%`);
  portrait.dataset.pannable = String(source !== 'none' && Number(state.zoom) > 1);
  portrait.style.setProperty('--flip', state.mirror ? -1 : 1);
  $('#zoomOut').textContent = `${Number(state.zoom).toFixed(1)}×`;
}

// ───────── Status ─────────

function setStatus(msg, tone) {
  statusEl.textContent = msg;
  if (tone) statusEl.dataset.tone = tone;
  else delete statusEl.dataset.tone;
}

// ───────── Rarity shader (shaders.com, WebGPU) ─────────

const fxNote = $('#fxNote');
let fxCanvas = $('#fx');
let fx = null;              // live shader instance
let fxToken = 0;            // bumps on every (re)mount so stale async work bails out
let fxImageURL = null;
let shadersLib = null;
const fxStreams = [];       // stream clones handed to WebcamTexture

const loadShaders = () => (shadersLib ??= import(SHADERS_URL).catch((err) => {
  shadersLib = null; // allow a retry on the next mount
  throw err;
}));

// WebcamTexture asks for its own camera. Give it a clone of the stream the page
// already opened, so there is one permission prompt and the chosen camera is used.
const nativeGetUserMedia = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
if (nativeGetUserMedia) {
  navigator.mediaDevices.getUserMedia = (constraints) => {
    if (stream && constraints?.video) {
      const clone = stream.clone();
      fxStreams.push(clone);
      return Promise.resolve(clone);
    }
    return nativeGetUserMedia(constraints);
  };
}

// ───────── Customize: pick the Canvas shader ─────────
// One radio-style button per shader. The card's own shader is selected when the
// results load and is tagged "Card default"; picking another swaps it live.

const effectPicker = $('#effectPicker');

function renderEffectPicker() {
  const current = effectKey();
  const fallback = defaultEffectKey();
  effectPicker.replaceChildren(...EFFECT_CHOICES.map((key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.effect = key;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(key === current));
    b.tabIndex = key === current ? 0 : -1; // roving focus: Tab lands on the selection
    b.append(EFFECTS[key].label);
    if (key === fallback) {
      const tag = document.createElement('span');
      tag.className = 'chip-tag';
      tag.textContent = 'Card default';
      b.append(tag);
    }
    return b;
  }));
}

function pickEffect(key) {
  if (!EFFECTS[key] || key === effectKey()) return;
  state.effect = key === defaultEffectKey() ? null : key;
  renderEffectPicker();
  effectPicker.querySelector(`[data-effect="${key}"]`)?.focus();
  mountShader();
}

effectPicker.addEventListener('click', (e) => {
  const b = e.target.closest('[data-effect]');
  if (b) pickEffect(b.dataset.effect);
});

effectPicker.addEventListener('keydown', (e) => {
  const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  const i = EFFECT_CHOICES.indexOf(effectKey());
  pickEffect(EFFECT_CHOICES[(i + dir + EFFECT_CHOICES.length) % EFFECT_CHOICES.length]);
});

// Only speaks up when the shader can't run (the note hides itself when empty)
function setFxNote(problem) {
  fxNote.textContent = problem || '';
  fxNote.dataset.tone = problem ? 'warn' : '';
}

function unmountShader() {
  fxToken++;
  fx?.destroy();
  fx = null;
  portrait.dataset.fx = 'off';
  fxStreams.splice(0).forEach((s) => s.getTracks().forEach((t) => t.stop()));
  if (fxImageURL) URL.revokeObjectURL(fxImageURL);
  fxImageURL = null;
  // A fresh canvas per mount so a new instance never inherits an old GPU context
  const fresh = fxCanvas.cloneNode(false);
  fxCanvas.replaceWith(fresh);
  fxCanvas = fresh;
}

function shaderFailed(reason) {
  console.log('Shader unavailable: ', reason);
  portrait.dataset.fx = 'off';
  setFxNote(reason === 'unsupported' || reason === 'no-adapter'
    ? 'This browser doesn’t support WebGPU, so the plain photo is shown.'
    : 'The shader couldn’t start, so the plain photo is shown.');
}

async function mountShader() {
  unmountShader();
  const token = fxToken;
  setFxNote();
  if (source === 'none') return;

  const effect = activeEffect();
  if (!effect.type && !effect.custom && !effect.layers) return; // "No shader": the plain photo shows
  // createShader() writes the canvas's measured size into its inline style when
  // none is set. If the results screen is still hidden (camera allowed from the
  // permission screen) that measures 0 and it falls back to 300 × 150px.
  // A relative inline size stops that; its ResizeObserver then sizes the buffer.
  fxCanvas.style.width = '100%';
  fxCanvas.style.height = '100%';

  if (effect.custom) {
    if (!navigator.gpu) { shaderFailed('unsupported'); return; }
    try {
      const instance = await createBlobsShader(fxCanvas, {
        source: () => (source === 'live' ? video : still),
        props: effect.props(activeCard()),
        onReady: () => { if (token === fxToken) portrait.dataset.fx = 'on'; }
      });
      if (token !== fxToken) { instance.destroy(); return; }
      fx = instance;
    } catch (err) {
      console.log('Moving Blobs shader error: ', err);
      if (token === fxToken) shaderFailed(err?.reason || 'init-failed');
    }
    return;
  }

  let lib;
  try {
    lib = await loadShaders();
  } catch (err) {
    console.log('Shader library failed to load: ', err);
    if (token === fxToken) setFxNote('The shader library couldn’t load, so the plain photo is shown.');
    return;
  }
  if (token !== fxToken) return;
  if (!lib.isWebGPUSupported()) { shaderFailed('unsupported'); return; }

  let input;
  if (source === 'live') {
    // Mirroring is done with CSS (and in the export), same as the raw video
    input = { type: 'WebcamTexture', props: { objectFit: 'cover', mirror: false } };
  } else {
    const blob = await new Promise((resolve) => still.toBlob(resolve, 'image/png'));
    if (token !== fxToken || !blob) return;
    fxImageURL = URL.createObjectURL(blob);
    input = { type: 'ImageTexture', props: { url: fxImageURL, objectFit: 'cover' } };
  }

  // A `layers` effect is a flat stack: the photo first, then each effect,
  // which applies to everything drawn before it.
  const components = effect.layers
    ? [input, ...effect.layers(activeCard()).map((l, i) => ({ id: i ? `fx${i}` : 'fx', children: [], ...l }))]
    : [{ type: effect.type, id: 'fx', props: effect.props(activeCard()), children: [input] }];

  try {
    const instance = await lib.createShader(fxCanvas, { components }, {
      disableTelemetry: true,
      onReady: () => { if (token === fxToken) portrait.dataset.fx = 'on'; },
      onError: (reason) => {
        // Terminal failures set getFailureReason(); device-loss rebuilds don't
        queueMicrotask(() => { if (token === fxToken && fx?.getFailureReason()) shaderFailed(reason); });
      }
    });
    if (token !== fxToken) { instance.destroy(); return; }
    fx = instance;
    if (instance.getFailureReason()) shaderFailed(instance.getFailureReason());
  } catch (err) {
    if (token === fxToken) shaderFailed(err?.reason || 'init-failed');
  }
}

// ───────── Moving Blobs: our own WebGPU shader ─────────
// A still fisheye "bloat": the middle of the frame, where the face sits, is
// magnified and the edges bend around it, like a close phone selfie. Red and
// blue are sampled at slightly different bulge strengths, so colour fringes
// trace every edge and grow toward the corners. Nothing animates; the frame
// is redrawn only so the live camera keeps updating. It draws into the same
// #fx canvas as the library shaders, so captureShaderFrame and the export
// work unchanged.

const BLOBS_WGSL = /* wgsl */ `
struct U {
  amount: f32, radius: f32, dispersion: f32, vignette: f32,
  waves: f32, waveFreq: f32,
  size: vec2f, srcScale: vec2f,
};
@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var tex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> u: U;

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> VOut {
  let xy = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0))[i];
  var o: VOut;
  o.pos = vec4f(xy, 0.0, 1.0);
  o.uv = vec2f(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
  return o;
}

// Bulge: inside the radius, distance from centre r becomes r * (1 - a(1 - t)^2),
// t = r / radius. That zooms the centre by 1 / (1 - a) and eases back to no
// change at the rim with a matching slope, so there's no visible seam.
// The radius is pushed in and out with angle so the swell is lumpy, not a
// perfect circle, and its middle sits a little off centre.
fn bulge(p: vec2f, a: f32) -> vec2f {
  let c = p - vec2f(0.03, -0.02);
  let ang = atan2(c.y, c.x);
  let lobe = 1.0 + 0.16 * sin(3.0 * ang + 1.3) + 0.09 * sin(5.0 * ang + 4.2) + 0.06 * sin(2.0 * ang + 0.4);
  let t = clamp(length(c) / (u.radius * lobe), 0.0, 1.0);
  let k = 1.0 - t;
  return p * (1.0 - a * k * k);
}

// Fixed waves: three layers of sines at odd angles and fixed phases, each
// one bending the coordinates the next one reads, so lines ripple and wobble
// unevenly. There's no time input, so they never move.
fn warp(p: vec2f, amp: f32) -> vec2f {
  let f = u.waveFreq;
  var q = p;
  q = q + amp * vec2f(sin(q.y * f * 1.7 + 1.3), sin(q.x * f * 1.3 + 4.1));
  q = q + amp * 0.55 * vec2f(sin((q.x + q.y) * f * 2.6 + 0.7), sin((q.x - q.y) * f * 2.2 + 2.2));
  q = q + amp * 0.25 * vec2f(sin(q.y * f * 4.9 + 3.0), sin(q.x * f * 4.4 + 5.5));
  return q;
}

// Waves first, then the bulge on top. The slight zoom keeps the ripples near
// the frame edge from reaching past the photo and smearing its border.
fn lens(p: vec2f, a: f32, amp: f32) -> vec2f {
  return bulge(warp(p * 0.93, amp), a);
}

// Aspect-corrected point (centre = 0, height = 1) → source UV with object-fit: cover
fn photo(p: vec2f) -> vec4f {
  let uv = p / vec2f(u.size.x / u.size.y, 1.0) + 0.5;
  let suv = clamp(0.5 + (uv - 0.5) * u.srcScale, vec2f(0.0), vec2f(1.0));
  return textureSampleLevel(tex, samp, suv, 0.0);
}

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

@fragment fn fs(in: VOut) -> @location(0) vec4f {
  let aspect = u.size.x / u.size.y;
  let p = (in.uv - 0.5) * vec2f(aspect, 1.0);
  let r = length(p);

  // Dispersion: each channel gets its own bulge and wave strength plus a radial
  // nudge, so colour fringes follow the ripples and widen toward the corners
  let d = u.dispersion * (0.35 + r * 1.6);
  let red   = photo(lens(p, u.amount + d * 6.0, u.waves * (1.0 + d * 25.0)) * (1.0 + d)).r;
  let green = photo(lens(p, u.amount, u.waves)).g;
  let blue  = photo(lens(p, u.amount - d * 6.0, u.waves * (1.0 - d * 25.0)) * (1.0 - d)).b;
  var color = vec3f(red, green, blue);

  // Soft darkening toward the corners, like a wide phone lens
  let corner = r / (0.5 * length(vec2f(aspect, 1.0)));
  color = color * (1.0 - u.vignette * smoothstep(0.45, 1.05, corner));

  let grain = (hash(floor(in.pos.xy)) - 0.5) * 0.018;
  return vec4f(clamp(color + grain, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;

// Slider-style values (0–100) → shader uniforms
function blobsUniforms(props) {
  const c = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v)));
  return {
    amount: (c(props.bulge, 0, 100) / 100) * 0.7,        // 0.7 → ~3.3× zoom at the very centre
    radius: 0.2 + (c(props.radius, 0, 100) / 100) * 0.8, // in frame heights
    dispersion: (c(props.dispersion, 0, 100) / 100) * 0.012,
    vignette: (c(props.vignette, 0, 100) / 100) * 0.5,
    waves: (c(props.waves, 0, 100) / 100) * 0.035,          // how far the ripples push, in frame heights
    waveFreq: 4 + (c(props.waveScale, 0, 100) / 100) * 10   // higher = tighter ripples
  };
}

async function createBlobsShader(canvas, { source, props, onReady }) {
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw Object.assign(new Error('No WebGPU adapter'), { reason: 'no-adapter' });
  const device = await adapter.requestDevice();
  const context = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'premultiplied' });

  const module = device.createShaderModule({ code: BLOBS_WGSL });
  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'vs' },
    fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list' }
  });
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' });
  const uniformBuffer = device.createBuffer({ size: 40, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const data = new Float32Array(10);
  const p = blobsUniforms(props);

  let texture = null, bindGroup = null, texW = 0, texH = 0;
  let uploadedStill = null;   // which still canvas is already on the GPU
  let viaCanvas = null;       // 2D fallback if a browser can't copy a <video> directly
  let raf = 0, dead = false, ready = false;

  function upload(src, w, h) {
    if (!texture || texW !== w || texH !== h) {
      texture?.destroy();
      texture = device.createTexture({
        size: [w, h],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
      });
      texW = w; texH = h;
      uploadedStill = null;
      bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: sampler },
          { binding: 1, resource: texture.createView() },
          { binding: 2, resource: { buffer: uniformBuffer } }
        ]
      });
    }
    let from = src;
    if (src instanceof HTMLVideoElement && viaCanvas) {
      viaCanvas.width = w; viaCanvas.height = h;
      viaCanvas.getContext('2d').drawImage(src, 0, 0, w, h);
      from = viaCanvas;
    }
    try {
      device.queue.copyExternalImageToTexture({ source: from }, { texture }, [w, h]);
    } catch (err) {
      if (src instanceof HTMLVideoElement && !viaCanvas) { viaCanvas = document.createElement('canvas'); return upload(src, w, h); }
      throw err;
    }
  }

  function frame() {
    if (dead) return;
    raf = requestAnimationFrame(frame);

    // Match the canvas buffer to its on-screen size (0 while the results screen is hidden)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w < 2 || h < 2) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

    const src = source();
    const isVideo = src instanceof HTMLVideoElement;
    const sw = isVideo ? src.videoWidth : src?.width;
    const sh = isVideo ? src.videoHeight : src?.height;
    if (!sw || !sh || (isVideo && src.readyState < 2)) return;
    if (isVideo || uploadedStill !== src) {
      upload(src, sw, sh);
      if (!isVideo) uploadedStill = src;
    }

    const canvasAspect = w / h, srcAspect = sw / sh;
    data.set([
      p.amount, p.radius, p.dispersion, p.vignette,
      p.waves, p.waveFreq,
      w, h,
      srcAspect > canvasAspect ? canvasAspect / srcAspect : 1,
      srcAspect > canvasAspect ? 1 : srcAspect / canvasAspect
    ]);
    device.queue.writeBuffer(uniformBuffer, 0, data);

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: context.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: 'store' }]
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);

    if (!ready) { ready = true; onReady?.(); }
  }
  raf = requestAnimationFrame(frame);

  return {
    update() { /* settings are fixed; kept so captureShaderFrame can call it */ },
    getFailureReason: () => null,
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      texture?.destroy();
      uniformBuffer.destroy();
      try { context.unconfigure(); } catch { /* already gone */ }
      device.destroy();
    }
  };
}

// ───────── Camera (getUserMedia) ─────────

function setSource(next) {
  source = next;
  portrait.dataset.source = next;
  mountShader();
  const live = next === 'live';
  cameraBtn.textContent = live ? 'Stop camera' : 'Start camera';
  cameraBtn.classList.toggle('btn-primary', next === 'none');
  captureBtn.disabled = !(live || (next === 'still' && stillFromCamera));
  captureLabel.textContent = next === 'still' && stillFromCamera ? 'Retake' : 'Take snapshot';
  captureBtn.classList.toggle('btn-primary', live);
  render(); // the photo can only be dragged once there is one
}

function stopCamera() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = window.stream = null;
  video.srcObject = null;
}

const ERROR_MESSAGES = {
  NotAllowedError: 'Camera permission was blocked. Allow it in your browser’s site settings, or upload a photo instead.',
  NotFoundError: 'No camera found. You can upload a photo instead.',
  NotReadableError: 'Your camera is busy in another app. Close it there and try again.',
  OverconstrainedError: 'That camera can’t provide video right now. Try another one.',
  SecurityError: 'Camera access needs a secure page (https or localhost).'
};

async function startCamera(deviceId) {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus('Camera access needs a secure page (https or localhost). Upload a photo instead.', 'error');
    return false;
  }
  stopCamera();
  setStatus('Waiting for camera permission…');

  const video_ = { width: { ideal: 1280 }, height: { ideal: 960 } };
  if (deviceId) video_.deviceId = { exact: deviceId };
  else video_.facingMode = 'user';

  try {
    stream = window.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: video_ });
    video.srcObject = stream;
    cameraAllowed = true;
    await video.play().catch(() => {});
    setSource('live');
    setStatus('Line up your face, then take a snapshot.');
    listCameras();
    return true;
  } catch (err) {
    console.log('navigator.MediaDevices.getUserMedia error: ', err.message, err.name);
    setStatus(ERROR_MESSAGES[err.name] || `Couldn’t start the camera (${err.name}).`, 'error');
    setSource(hasStill ? 'still' : 'none');
    return false;
  }
}

async function listCameras() {
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  cameraField.hidden = devices.length < 2;
  const active = stream?.getVideoTracks()[0]?.getSettings().deviceId;
  cameraSelect.replaceChildren(...devices.map((d, i) => {
    const o = new Option(d.label || `Camera ${i + 1}`, d.deviceId);
    o.selected = d.deviceId === active;
    return o;
  }));
}

cameraSelect.addEventListener('change', () => startCamera(cameraSelect.value));

document.querySelectorAll('[data-action="start-camera"]').forEach((b) => {
  b.addEventListener('click', () => {
    if (b === cameraBtn && source === 'live') {
      stopCamera();
      setSource(hasStill ? 'still' : 'none');
      setStatus('Camera stopped.');
    } else {
      startCamera(cameraSelect.value || undefined);
    }
  });
});

function takeSnapshot() {
  // Same idea as the sample: copy the current video frame onto a canvas.
  // The raw frame is kept; the rarity shader re-runs on it, and zoom / mirror stay editable.
  still.width = video.videoWidth;
  still.height = video.videoHeight;
  still.getContext('2d').drawImage(video, 0, 0, still.width, still.height);
  stillFromCamera = true;
  hasStill = true;
  stopCamera();
  setSource('still');
  flash.classList.remove('is-on');
  void flash.offsetWidth; // restart the one-shot animation
  flash.classList.add('is-on');
  setStatus('Snapshot taken. Adjust the zoom, then export.');
}

captureBtn.addEventListener('click', () => {
  if (source === 'live') takeSnapshot();
  else startCamera(cameraSelect.value || undefined);
});

uploadInput.addEventListener('change', () => {
  const file = uploadInput.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const max = 1600;
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    still.width = Math.round(img.naturalWidth * s);
    still.height = Math.round(img.naturalHeight * s);
    still.getContext('2d').drawImage(img, 0, 0, still.width, still.height);
    URL.revokeObjectURL(url);
    stopCamera();
    stillFromCamera = false;
    hasStill = true;
    state.mirror = false;
    mirrorInput.checked = false;
    resetFraming(); // a new photo starts uncropped
    setSource('still');
    render();
    setStatus('Photo loaded.');
  };
  img.onerror = () => setStatus('That file couldn’t be read as an image.', 'error');
  img.src = url;
  uploadInput.value = '';
});

// ───────── Pan + zoom inside the Canvas ─────────
// Drag the photo to move it, scroll / pinch to zoom toward a point, or use
// the Zoom slider. Pan is clamped so the photo always covers the Canvas.

const ZOOM_MIN = Number(zoomInput.min), ZOOM_MAX = Number(zoomInput.max);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function clampPan() {
  const room = (Number(state.zoom) - 1) / 2; // how far the zoomed photo overhangs each edge
  state.panX = clamp(state.panX, -room, room);
  state.panY = clamp(state.panY, -room, room);
}

// Zoom to `z`, keeping the point (fx, fy) — fractions from the Canvas center — still
function setZoom(z, fx = 0, fy = 0) {
  const prev = Number(state.zoom);
  const next = clamp(z, ZOOM_MIN, ZOOM_MAX);
  state.panX = fx - (fx - state.panX) * (next / prev);
  state.panY = fy - (fy - state.panY) * (next / prev);
  state.zoom = String(Math.round(next * 100) / 100);
  zoomInput.value = state.zoom;
  clampPan();
  render();
}

function resetFraming() {
  state.zoom = '1';
  state.panX = state.panY = 0;
  zoomInput.value = '1';
  render();
}

const pointers = new Map();
let gesture = null;

function canvasPoint(e) {
  const r = portrait.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
}

portrait.addEventListener('pointerdown', (e) => {
  if (source === 'none' || e.target.closest('button')) return;
  try { portrait.setPointerCapture(e.pointerId); } catch { /* keep dragging without capture */ }
  pointers.set(e.pointerId, canvasPoint(e));
  gesture = null;
  portrait.dataset.dragging = 'true';
});

portrait.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  const p = canvasPoint(e);
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) {
    state.panX += p.x - prev.x;
    state.panY += p.y - prev.y;
    clampPan();
    render();
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (gesture) setZoom(Number(state.zoom) * (dist / gesture), (a.x + b.x) / 2, (a.y + b.y) / 2);
    gesture = dist;
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  gesture = null;
  if (!pointers.size) delete portrait.dataset.dragging;
}
portrait.addEventListener('pointerup', endPointer);
portrait.addEventListener('pointercancel', endPointer);

portrait.addEventListener('wheel', (e) => {
  if (source === 'none') return;
  e.preventDefault();
  const p = canvasPoint(e);
  setZoom(Number(state.zoom) * Math.exp(-e.deltaY * 0.0015), p.x, p.y);
}, { passive: false });

// Keyboard: arrows move the photo, + / − zoom
portrait.addEventListener('keydown', (e) => {
  if (source === 'none') return;
  const step = 0.04;
  const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
  if (moves[e.key]) {
    e.preventDefault();
    state.panX += moves[e.key][0];
    state.panY += moves[e.key][1];
    clampPan();
    render();
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    setZoom(Number(state.zoom) + 0.1);
  } else if (e.key === '-') {
    e.preventDefault();
    setZoom(Number(state.zoom) - 0.1);
  }
});

// ───────── Tilt + foil glare (mouse / pen only) ─────────

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The lean is eased here with GSAP, as on deck.html, instead of by a CSS
// transition: a transition restarts on every pointermove and steps, which
// showed on Common cards with no holo light gliding over the top.
const tilt = { rx: 0, ry: 0 };
function applyTilt() {
  card.style.setProperty('--rx', `${tilt.rx}deg`);
  card.style.setProperty('--ry', `${tilt.ry}deg`);
}
function tiltTo(rx, ry) {
  gsap.to(tilt, { rx, ry, duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: applyTilt });
}

cardWrap.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || reduceMotion.matches || portrait.dataset.dragging || isRevealing()) return;
  const r = cardWrap.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width;
  const py = (e.clientY - r.top) / r.height;
  card.classList.add('is-tilting');
  tiltTo((0.5 - py) * 14, (px - 0.5) * 14);
  card.style.setProperty('--mx', `${px * 100}%`);
  card.style.setProperty('--my', `${py * 100}%`);
});

cardWrap.addEventListener('pointerleave', () => {
  card.classList.remove('is-tilting');
  tiltTo(0, 0);
  // --mx/--my stay where the pointer left them: the holo blends from there
  // back into its idle drift (style.css → holo) instead of jumping to the middle
});

// ───────── Export (canvas re-draw of the 334 × 468 Figma card) ─────────

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipsize(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function wrap(ctx, text, maxW, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxW || !line) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines) {
        lines[maxLines - 1] = ellipsize(ctx, `${lines[maxLines - 1]} ${words.slice(i).join(' ')}`, maxW);
        return lines;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

// A WebGPU canvas reads back as blank outside the task that drew it, so copy it
// in a microtask right after the shader's next GPU submit (before it presents).
// If the effect has exportProps (Glitch), those apply for the captured frame
// and the preview settings come straight back afterwards.
function captureShaderFrame() {
  if (portrait.dataset.fx !== 'on' || !window.GPUQueue || !fx) return Promise.resolve(null);
  const effect = activeEffect();
  const boost = effect.exportProps;
  const shader = fx;
  if (boost) {
    try { shader.update('fx', boost); } catch { /* capture as-is */ }
  }
  const restore = () => {
    if (!boost || shader !== fx) return;
    const preview = effect.props(activeCard());
    try { shader.update('fx', Object.fromEntries(Object.keys(boost).map((k) => [k, preview[k]]))); } catch { /* ignore */ }
  };
  // Skip one frame after changing settings so the new values are on the GPU
  let skip = boost ? 1 : 0;
  return new Promise((resolve) => {
    const proto = GPUQueue.prototype;
    const submit = proto.submit;
    let queued = false;
    const done = (frame) => {
      proto.submit = submit;
      clearTimeout(timer);
      restore();
      resolve(frame);
    };
    const timer = setTimeout(() => done(null), 1000);
    proto.submit = function (...args) {
      const result = submit.apply(this, args);
      if (skip > 0) {
        skip--;
      } else if (!queued) {
        queued = true;
        queueMicrotask(() => {
          const copy = document.createElement('canvas');
          copy.width = fxCanvas.width;
          copy.height = fxCanvas.height;
          copy.getContext('2d').drawImage(fxCanvas, 0, 0);
          done(copy);
        });
      }
      return result;
    };
  });
}

function drawPortraitSource(ctx, x, y, w, h, frame) {
  // Prefer the captured shader frame; fall back to the raw video / snapshot
  const media = frame || (source === 'live' ? video : source === 'still' ? still : null);
  const sw = media === video ? video.videoWidth : media?.width;
  const sh = media === video ? video.videoHeight : media?.height;
  if (!media || !sw || !sh) return false;

  const cover = Math.max(w / sw, h / sh);
  const dw = sw * cover, dh = sh * cover;
  const zoom = Number(state.zoom);

  // Same order as the CSS: move by the pan, then zoom / mirror around the center
  ctx.save();
  ctx.translate(x + w / 2 + state.panX * w, y + h / 2 + state.panY * h);
  ctx.scale(zoom * (state.mirror ? -1 : 1), zoom);
  ctx.drawImage(media, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  return true;
}

// The card's hand-drawn placeholder (js/placeholders.js), centered just above
// the Canvas box's bottom edge, as on screen. Drawn from path data, so file:// exports work.
function drawPlaceholderArt(ctx, x, y, w, h, n, color) {
  const art = PLACEHOLDER_ART[(n - 1) % PLACEHOLDER_ART.length];
  const s = (w * PLACEHOLDER_WIDTH) / art.w;
  ctx.save();
  ctx.translate(x + (w - art.w * s) / 2, y + h * (1 - PLACEHOLDER_BOTTOM) - art.h * s);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  for (const d of art.paths) ctx.fill(new Path2D(d));
  ctx.restore();
}

const TITLE_FONT = 'PicNic, Georgia, serif';
const BODY_FONT = 'Squarevetica, system-ui, sans-serif';

// Geometry in Figma px (card 334 × 468, 4px hard shadow), scaled up for export
const CARD_W = 334, CARD_H = 468, SHADOW = 4, EXPORT_SCALE = 3;

// The export draws the stars from the Figma icon's own path data instead of
// loading assets/stars/*.svg. Opened from file://, Safari and Firefox treat each
// file as a separate origin, so drawing the SVG image "taints" the canvas and
// toBlob() then refuses to export it.
// Path and colors copied from the star SVGs (28 × 28 viewBox).
const STAR_PATH = new Path2D('M14 2.07884C12.7718 2.07884 10.3648 8.11087 9.37125 8.83285C8.37758 9.55473 1.89689 9.97992 1.51736 11.148C1.13783 12.316 6.13091 16.4693 6.51044 17.6373C6.88997 18.8054 5.29167 25.1003 6.28534 25.8221C7.27902 26.544 12.7718 23.0788 14 23.0788C15.2282 23.0788 20.7211 26.5441 21.7147 25.8221C22.7083 25.1003 21.11 18.8054 21.4896 17.6373C21.8691 16.4692 26.8622 12.316 26.4826 11.1479C26.1031 9.97981 19.6224 9.55467 18.6288 8.83274C17.6352 8.11087 15.2282 2.07873 14.0001 2.07873L14 2.07884Z');
const STAR_COLORS = {
  'all-nighter': ['#FE7EFE', '#FAEBCE'],
  'pixel-pusher': ['#D7D36F', '#2B2D43'],
  'silent-crit': ['#2B2D43', '#CBC1A6'],
  'unsaved-file': ['#616595', '#FAEBCE'],
  'lonely-runt': ['#BE4D17', '#CBC1A6'],
  'misaligned-print': ['#FE7EFE', '#FAEBCE']
};

// Fill, then a 1px outline outside the shape (the SVG masks its 2px stroke to the outside)
function drawStar(ctx, x, y, key) {
  const [fill, outline] = STAR_COLORS[key] || STAR_COLORS['all-nighter'];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.fill(STAR_PATH);
  const outside = new Path2D();
  outside.rect(-2, -2, 32, 32);
  outside.addPath(STAR_PATH);
  ctx.clip(outside, 'evenodd');
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke(STAR_PATH);
  ctx.restore();
}

// `shadow: false` draws the card alone at exactly CARD_W × CARD_H (the print sheet)
function drawCard(canvas, frame, { shadow = true } = {}) {
  const c = activeCard();
  const k = EXPORT_SCALE;
  const pad = shadow ? SHADOW : 0;
  canvas.width = (CARD_W + pad) * k;
  canvas.height = (CARD_H + pad) * k;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(k, k);

  // Hard offset shadow, then the card with its 2px inside border
  if (shadow) {
    ctx.fillStyle = c.shadow;
    roundRect(ctx, SHADOW, SHADOW, CARD_W, CARD_H, 8);
    ctx.fill();
  }
  ctx.fillStyle = c.bg;
  roundRect(ctx, 0, 0, CARD_W, CARD_H, 8);
  ctx.fill();
  ctx.strokeStyle = c.border;
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, CARD_W - 2, CARD_H - 2, 7);
  ctx.stroke();

  // Canvas: the webcam frame (300 × 273 at 17, 17)
  const cx = 17, cy = 17, cw = 300, ch = 273;
  ctx.save();
  roundRect(ctx, cx, cy, cw, ch, 6);
  ctx.clip();
  ctx.fillStyle = c.canvas;
  ctx.fillRect(cx, cy, cw, ch);
  if (!drawPortraitSource(ctx, cx, cy, cw, ch, frame)) {
    drawPlaceholderArt(ctx, cx, cy, cw, ch, c.placeholder, c.onCanvas);
  }
  ctx.restore();
  ctx.strokeStyle = c.canvasBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, cx + 0.5, cy + 0.5, cw - 1, ch - 1, 5.5);
  ctx.stroke();

  // Stars, right-aligned inside the Canvas's 8px padding, 6px apart
  for (let i = 0; i < c.stars; i++) {
    drawStar(ctx, cx + cw - 1 - 8 - 28 - i * (28 + 6), cy + 1 + 8, state.card);
  }

  // Title row (37px tall at y 302)
  ctx.fillStyle = c.titleColor;
  ctx.font = `400 ${c.titleSize}px ${TITLE_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(ellipsize(ctx, c.title.toUpperCase(), 300), 17, 302 + 37 / 2);

  // Description box (300 × 100 at 17, 351), text centered vertically
  const bx = 17, by = 351, bw = 300, bh = 100;
  ctx.fillStyle = c.box;
  roundRect(ctx, bx, by, bw, bh, 6);
  ctx.fill();
  ctx.strokeStyle = c.boxBorder;
  roundRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 5.5);
  ctx.stroke();

  ctx.fillStyle = c.body;
  ctx.font = `400 22px ${BODY_FONT}`;
  const lh = 26;
  const lines = wrap(ctx, c.text, bw - 2 - 16, 3);
  const top = by + bh / 2 - (lines.length * lh) / 2;
  lines.forEach((line, i) => ctx.fillText(line, bx + 1 + 8, top + lh / 2 + i * lh));
}

// ───────── Export ─────────

async function renderExport(type) {
  const c = activeCard();
  try {
    await Promise.all([
      document.fonts.load(`400 ${c.titleSize}px PicNic`),
      document.fonts.load('400 22px Squarevetica')
    ]);
  } catch { /* fall back to system fonts */ }

  const canvas = $('#exportCanvas');
  drawCard(canvas, await captureShaderFrame());
  let out = canvas;
  if (type === 'image/jpeg') {
    // JPEG has no transparency: put the card on white
    out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
  }
  return new Promise((resolve, reject) => {
    out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), type, 0.92);
  });
}

function fileName(ext) {
  const slug = state.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'card'}-${state.card}.${ext}`;
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.hidden = true;
  document.body.appendChild(a); // Firefox ignores clicks on detached links in some cases
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ───────── Print sheet (PDF) ─────────
// Front and back side by side on a US Letter landscape page, at playing-card
// size, with a cutting gap between them and crop marks at each corner.
// No drop shadow: it would sit outside the cut line.

const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
let jsPdfLib = null;
const loadJsPdf = () => (jsPdfLib ??= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = JSPDF_URL;
  s.onload = () => resolve(window.jspdf.jsPDF);
  s.onerror = () => { jsPdfLib = null; reject(new Error('jsPDF failed to load')); };
  document.head.appendChild(s);
}));

const PRINT = {
  pageW: 279.4, pageH: 215.9,       // US Letter landscape, mm
  cardW: 63.5, cardH: 63.5 * CARD_H / CARD_W, // 2.5 in wide, card's own proportions (~3.5 in)
  gap: 19.05,                       // 0.75 in between trim lines: each card's bleed + marks reach 8.2 mm into it
  bleed: 3.175,                     // 0.125 in of the card's border colour past the trim line
  markOffset: 3.175,                // crop marks start this far (mm) from the trim line, i.e. at the bleed's edge
  markLen: 5,                       // mm
  markWeight: 0.25                  // mm
};

// The back drawing, cropped to the card's outer edge (its 332 × 466 rect at
// 2.41, 1 plus the 2px stroke = 334 × 468 at 1.415, 0, the same size as the
// front; style.css offsets it the same way). Its on-screen drop shadow is a
// CSS filter, so the image drawn here has none.
function renderCardBack() {
  const svg = cardBackSvg()
    .replace(/viewBox="[^"]*"/, `viewBox="1.415 0 ${CARD_W} ${CARD_H}"`)
    .replace('<svg ', `<svg width="${CARD_W * EXPORT_SCALE}" height="${CARD_H * EXPORT_SCALE}" `);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image();
  return new Promise((resolve, reject) => {
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = CARD_W * EXPORT_SCALE;
      canvas.height = CARD_H * EXPORT_SCALE;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Card back failed to render')); };
    img.src = url;
  });
}

// One side of the card plus its bleed: the whole area is filled with the
// card's outer border colour, then the card is drawn on top at the trim size.
// Its rounded corners and border edge therefore run out into the bleed, so a
// slightly-off cut still shows border colour, never white paper.
function withBleed(card, borderColor) {
  const b = Math.round(CARD_W * EXPORT_SCALE * PRINT.bleed / PRINT.cardW); // bleed in canvas px
  const out = document.createElement('canvas');
  out.width = card.width + b * 2;
  out.height = card.height + b * 2;
  const ctx = out.getContext('2d');
  ctx.fillStyle = borderColor;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(card, b, b);
  return out;
}

// PDF text in Squarevetica. jsPDF only embeds TrueType fonts and
// Squarevetica-Regular.otf has PostScript (CFF) outlines, so opentype.js reads
// the font and each letter is drawn as a filled vector shape: crisp at any
// print size, though not selectable. If the font can't load (e.g. opened from
// file://, where fetch is blocked), it falls back to jsPDF's Helvetica.
const OPENTYPE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/opentype.js/1.3.4/opentype.min.js';
let bodyFontPromise = null;
const loadBodyFont = () => (bodyFontPromise ??= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = OPENTYPE_URL;
  s.onload = resolve;
  s.onerror = () => reject(new Error('opentype.js failed to load'));
  document.head.appendChild(s);
}).then(async () => window.opentype.parse(await (await fetch('webfonts/Squarevetica-Regular.otf')).arrayBuffer()))
  .catch((err) => { bodyFontPromise = null; throw err; }));

// Centered on x, first baseline at y, wrapped to maxWidth; sizePt in points,
// PDF units in mm
async function drawBodyText(pdf, text, x, y, sizePt, maxWidth, gray = 90) {
  const size = sizePt * 25.4 / 72;
  let font;
  try { font = await loadBodyFont(); } catch (err) {
    console.log('Body font unavailable for the PDF, using Helvetica: ', err);
    pdf.setFontSize(sizePt);
    pdf.setTextColor(gray);
    pdf.text(pdf.splitTextToSize(text, maxWidth), x, y, { align: 'center' });
    return;
  }
  // Balanced wrap: as few lines as maxWidth allows, all about the same length
  // (no single word left alone on the last line)
  const count = Math.ceil(font.getAdvanceWidth(text, size) / maxWidth);
  const target = Math.min(maxWidth, font.getAdvanceWidth(text, size) / count * 1.04);
  const lines = [];
  for (const word of text.split(' ')) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && font.getAdvanceWidth(next, size) <= target) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  lines.forEach((line, i) => drawGlyphs(pdf, font, line, x - font.getAdvanceWidth(line, size) / 2, y + i * size * 1.35, size, gray));
}

function drawGlyphs(pdf, font, text, x, y, size, gray) {
  const path = font.getPath(text, x, y, size);
  const ops = path.commands.map((c) => (
    c.type === 'M' ? { op: 'm', c: [c.x, c.y] }
    : c.type === 'L' ? { op: 'l', c: [c.x, c.y] }
    : c.type === 'C' ? { op: 'c', c: [c.x1, c.y1, c.x2, c.y2, c.x, c.y] }
    // quadratic → cubic (the CFF font shouldn't need it, but keep it correct)
    : c.type === 'Q' ? { op: 'q', c: [c.x1, c.y1, c.x, c.y] }
    : { op: 'h', c: [] }
  ));
  // jsPDF's path() has no quadratic op: expand q using the previous point
  let px = 0, py = 0;
  const cubic = ops.map((o) => {
    if (o.op === 'q') {
      const [qx, qy, ex, ey] = o.c;
      const out = { op: 'c', c: [px + 2 / 3 * (qx - px), py + 2 / 3 * (qy - py), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey] };
      [px, py] = [ex, ey];
      return out;
    }
    if (o.c.length) [px, py] = o.c.slice(-2);
    return o;
  });
  if (!cubic.length) return;
  pdf.setFillColor(gray);
  pdf.path(cubic);
  pdf.fill();
}

// Two short lines per corner, lined up with the trim line (the card's edge)
// and starting markOffset outside it, so they never print on the bleed
function drawCropMarks(pdf, x, y, w, h) {
  const { markOffset: o, markLen: l } = PRINT;
  for (const [cx, sx] of [[x, -1], [x + w, 1]]) {
    for (const [cy, sy] of [[y, -1], [y + h, 1]]) {
      pdf.line(cx + sx * o, cy, cx + sx * (o + l), cy); // horizontal, along the top/bottom edge
      pdf.line(cx, cy + sy * o, cx, cy + sy * (o + l)); // vertical, along the left/right edge
    }
  }
}

async function renderPrintPdf() {
  const c = activeCard();
  const [JsPDF, frame] = await Promise.all([
    loadJsPdf(),
    captureShaderFrame(),
    document.fonts.load(`400 ${c.titleSize}px PicNic`).catch(() => {}),
    document.fonts.load('400 22px Squarevetica').catch(() => {})
  ]);
  const front = document.createElement('canvas');
  drawCard(front, frame, { shadow: false });
  const back = await renderCardBack();

  // `left`/`top` and the crop marks are the trim line; images sit `bleed` outside it.
  // High-quality JPEG (no transparency left after the bleed fill); PNG made it ~11 MB.
  const { pageW, pageH, cardW, cardH, gap, bleed } = PRINT;
  const left = (pageW - (cardW * 2 + gap)) / 2;
  const top = (pageH - cardH) / 2;
  const pdf = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
  pdf.setProperties({ title: `${state.name || 'My'} card: ${c.title}` });
  const sides = [
    [withBleed(front, c.border), left],
    [withBleed(back, '#d7d36e'), left + cardW + gap] // the back's outline colour (card-back.svg)
  ];
  pdf.setDrawColor(0);
  pdf.setLineWidth(PRINT.markWeight);
  for (const [canvas, x] of sides) {
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', x - bleed, top - bleed, cardW + bleed * 2, cardH + bleed * 2);
    drawCropMarks(pdf, x, top, cardW, cardH);
  }

  // Say what the marks mean, under the cards, in the body typeface
  await drawBodyText(pdf, 'Trim along the crop marks. The coloured edge past them is bleed and gets cut off. Then, use glue or tape to attach the front and back sides together.',
    pageW / 2, top + cardH + bleed + PRINT.markLen + 8, 10, pageW - 40);
  return pdf.output('blob');
}

const EXPORTS = {
  async pdf() {
    download(await renderPrintPdf(), fileName('pdf'));
    setStatus('Print sheet downloaded. Print at 100% (actual size), then trim along the crop marks; the coloured edge past them is bleed.');
  },
  async png() {
    download(await renderExport('image/png'), fileName('png'));
    setStatus(`PNG downloaded.`);
  },
  async jpg() {
    download(await renderExport('image/jpeg'), fileName('jpg'));
    setStatus(`JPG downloaded.`);
  },
  async copy() {
    // Pass the promise straight to ClipboardItem so Safari keeps the user gesture
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderExport('image/png') })]);
    setStatus(`Card copied to the clipboard.`);
  },
  async share() {
    const file = new File([await renderExport('image/png')], fileName('png'), { type: 'image/png' });
    try {
      await navigator.share({ files: [file], title: `${state.name}’s card: ${activeCard().title}` });
    } catch (err) {
      if (err.name !== 'AbortError') throw err;
    }
  }
};

document.querySelectorAll('[data-export]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await EXPORTS[btn.dataset.export]();
    } catch (err) {
      console.log('Export error: ', err);
      setStatus('Export failed. Try again.', 'error');
    } finally {
      btn.disabled = false;
    }
  });
});

// ───────── Gallery ─────────
// The gallery gets a smaller JPG of the card alone: no hard shadow, square
// corners filled with the card's border color. gallery.css rounds the corners
// and redraws the shadow, so it looks like the PNG at a fraction of the size.

const GALLERY_SCALE = 2; // 668 × 936
const galleryBtn = $('#galleryBtn');
const galleryConsent = $('#galleryConsent');
const galleryNote = $('#galleryNote');
const GALLERY_LABEL = galleryBtn.textContent;
let galleryBusy = false;
let galleryAdded = false;

async function renderGalleryJpg() {
  const c = activeCard();
  try {
    await Promise.all([
      document.fonts.load(`400 ${c.titleSize}px PicNic`),
      document.fonts.load('400 22px Squarevetica')
    ]);
  } catch { /* fall back to system fonts */ }

  const full = $('#exportCanvas');
  drawCard(full, await captureShaderFrame());

  const out = document.createElement('canvas');
  out.width = CARD_W * GALLERY_SCALE;
  out.height = CARD_H * GALLERY_SCALE;
  const ctx = out.getContext('2d');
  ctx.fillStyle = c.border;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(full,
    0, 0, CARD_W * EXPORT_SCALE, CARD_H * EXPORT_SCALE, // the card only, not the shadow strip
    0, 0, out.width, out.height);
  return new Promise((resolve, reject) => {
    out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.85);
  });
}

function setGalleryNote(msg, tone) {
  galleryNote.textContent = msg;
  if (tone) galleryNote.dataset.tone = tone;
  else delete galleryNote.dataset.tone;
}

function syncGalleryBtn() {
  galleryBtn.disabled = !Gallery.enabled || !galleryConsent.checked || galleryBusy || galleryAdded;
}

function resetGalleryShare() {
  galleryAdded = false;
  galleryConsent.checked = false;
  galleryBtn.textContent = GALLERY_LABEL;
  setGalleryNote(Gallery.enabled ? '' : 'The gallery isn’t open yet.');
  syncGalleryBtn();
}

galleryConsent.addEventListener('change', syncGalleryBtn);

galleryBtn.addEventListener('click', async () => {
  if (galleryBtn.disabled) return;
  galleryBusy = true;
  syncGalleryBtn();
  galleryBtn.textContent = 'Adding…';
  setGalleryNote('');
  try {
    const blob = await renderGalleryJpg();
    await Gallery.add(blob, { name: state.name || 'Anonymous', card: state.card });
    galleryAdded = true;
    galleryBtn.textContent = 'Added';
    setGalleryNote(Gallery.moderated
      ? 'Sent! Your card will show up in the gallery once it’s approved.'
      : 'Added! Your card is in the gallery now.');
  } catch (err) {
    console.log('Gallery error: ', err);
    galleryBtn.textContent = GALLERY_LABEL;
    setGalleryNote('Couldn’t add your card. Check your connection and try again.', 'warn');
  } finally {
    galleryBusy = false;
    syncGalleryBtn();
  }
});

resetGalleryShare();
if (!Gallery.enabled) console.info('Gallery: fill in js/gallery-config.js (see GALLERY-SETUP.md).');

// Only offer copy / share where the browser supports them
$('#copyBtn').hidden = !(window.ClipboardItem && navigator.clipboard?.write);
try {
  $('#shareBtn').hidden = !navigator.canShare?.({ files: [new File([''], 'card.png', { type: 'image/png' })] });
} catch {
  $('#shareBtn').hidden = true;
}

// ───────── Init ─────────

setSource('none');
render();
renderEffectPicker();
if (!window.isSecureContext) {
  setStatus('Open this page from localhost or https to use the camera. Uploading a photo still works.', 'error');
}

// Home page card fan (js/card-fan.js). Without GSAP the space just stays empty.
if (window.gsap) mountCardFan($('#introFan'), { cardWidth: (w) => Math.min(w * 0.34, 132) });
