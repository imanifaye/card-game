/*
 *  Spotlight carousel prototype (direction B from the Are.na motion board).
 *  Four cards sit in a row. Every few seconds the next one lifts forward
 *  while the others step back and lean toward it.
 *
 *  Each card has three wrappers so its motions never fight:
 *    .deck-slot   choreography: the spotlight moves (GSAP timeline)
 *    .deck-float  idle drift: a slow, endless bob
 *    .card        pointer tilt: --rx / --ry, which .card-tilt reads (style.css)
 *
 *  Card colors and text come from js/cards.js, the same data as the quiz.
 */

'use strict';

const DECK = ['pixel-pusher', 'all-nighter', 'silent-crit', 'misaligned-print'];
const HOLD = 3.2;                // seconds each card stays in the spotlight
const CARD_ASPECT = 468 / 334;   // Figma card frame
const TILT = 14;                 // max pointer tilt in degrees, as on the results page
const CARD_VARS = ['bg', 'border', 'shadow', 'canvas', 'canvasBorder', 'onCanvas', 'titleColor', 'box', 'boxBorder', 'body'];

const deckEl = document.getElementById('deck');
const rowEl = document.getElementById('deckRow');
const playBtn = document.getElementById('playBtn');
const liveEl = document.getElementById('deckLive');

const kebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ───────── Build the cards ─────────

function buildCard(key) {
  const c = CARDS[key];
  const slot = document.createElement('div');
  slot.className = 'deck-slot';
  slot.tabIndex = 0;
  slot.setAttribute('role', 'button');
  slot.setAttribute('aria-label', `${c.title}, ${RARITY_LABEL[c.rarity]}`);
  slot.innerHTML = `
    <div class="deck-float">
      <article class="card" data-card="${key}" data-rarity="${c.rarity}">
        <div class="card-tilt">
          <div class="c-canvas" data-source="none">
            <div class="c-portrait-art" aria-hidden="true">${placeholderSVG(c.placeholder)}</div>
            <div class="c-stars"></div>
          </div>
          <h3 class="c-title"></h3>
          <div class="c-desc"><p></p></div>
          <div class="c-foil" aria-hidden="true"></div>
          <div class="c-glare" aria-hidden="true"></div>
        </div>
      </article>
    </div>`;

  const card = slot.querySelector('.card');
  for (const k of CARD_VARS) card.style.setProperty(`--c-${kebab(k)}`, c[k]);
  card.style.setProperty('--title-size', c.titleSize);

  slot.querySelector('.c-title').textContent = c.title;
  slot.querySelector('.c-desc p').textContent = c.text;

  const stars = Array.from({ length: c.stars }, () => {
    const img = new Image(28, 28);
    img.src = STAR_SRC(key);
    img.alt = '';
    return img;
  });
  slot.querySelector('.c-stars').append(...stars);

  rowEl.appendChild(slot);
  return { key, c, slot, card, stars, float: slot.querySelector('.deck-float'), tilt: { rx: 0, ry: 0, mx: 50, my: 50 } };
}

const cards = DECK.map(buildCard);

// ───────── Layout ─────────

let geo = null;

// Card size and spacing from the stage width. On phones the cards overlap
// like a hand of cards, and the spotlit one grows more so it stays readable.
function measure() {
  const w = deckEl.clientWidth;
  const narrow = w < 700;
  const cardW = narrow ? clamp(w * 0.36, 112, 170) : clamp(w * 0.16, 150, 230);
  geo = {
    cardW,
    cardH: cardW * CARD_ASPECT,
    spacing: narrow ? (w - 32 - cardW) / (cards.length - 1) : cardW * 1.14,
    focusScale: narrow ? 1.5 : 1.24,
    push: cardW * (narrow ? 0.12 : 0.16)
  };
  deckEl.style.setProperty('--card-w', `${cardW}px`);
}

// Where card j sits while card f has the spotlight
function pose(j, f) {
  const { spacing, push, cardH, focusScale } = geo;
  const x = (j - (cards.length - 1) / 2) * spacing;
  if (j === f) return { x, y: cardH * -0.05, z: 120, scale: focusScale, rotationY: 0, rotationZ: 0, zIndex: 10 };
  const side = Math.sign(j - f);   // -1 left of the spotlight, 1 right of it
  return {
    x: x + side * push,
    y: cardH * 0.02,
    z: -60 * Math.abs(j - f),
    scale: 0.92,
    rotationY: side * -10,         // lean in toward the spotlit card
    rotationZ: side * 1.5,         // and fan out a little, like a hand
    zIndex: 5 - Math.abs(j - f)
  };
}

// ───────── Spotlight ─────────

let focus = 0;
let reduced = false;

function spotlight(f, { instant = false, announce = false } = {}) {
  const prev = focus;
  focus = (f + cards.length) % cards.length;
  const snap = instant || reduced;

  cards.forEach((it, j) => {
    it.slot.setAttribute('aria-current', String(j === focus));
    const p = pose(j, focus);
    if (snap) { gsap.set(it.slot, { ...p, overwrite: 'auto' }); return; }
    const lead = j === focus;
    gsap.to(it.slot, {
      ...p,
      duration: lead ? 0.8 : 0.65,
      ease: lead ? 'back.out(1.7)' : 'power3.out',   // the new card overshoots, the rest settle
      delay: Math.abs(j - focus) * 0.05,             // ripple out from the spotlight
      overwrite: 'auto'
    });
  });

  if (prev !== focus) setTilt(cards[prev], 0, 0, 50, 50);

  // Stars pop in one by one as the card arrives
  const stars = cards[focus].stars;
  if (snap) gsap.set(stars, { scale: 1, rotation: 0 });
  else gsap.fromTo(stars, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(3)', stagger: 0.1, delay: 0.3, overwrite: 'auto' });

  if (announce) liveEl.textContent = cards[focus].c.title;
}

// ───────── Auto-advance ─────────

let auto = false;      // off when the visitor prefers reduced motion
let paused = false;    // Pause button
let holding = false;   // pointer is on the spotlit card
let timer = null;

function schedule() {
  timer?.kill();
  timer = auto && !paused && !holding
    ? gsap.delayedCall(HOLD, () => { spotlight(focus + 1); schedule(); })
    : null;
}

playBtn.addEventListener('click', () => {
  paused = !paused;
  playBtn.textContent = paused ? 'Play' : 'Pause';
  schedule();
});

// ───────── Pointer tilt (spotlit card only) ─────────

function applyTilt(it) {
  const s = it.card.style;
  s.setProperty('--rx', `${it.tilt.rx}deg`);
  s.setProperty('--ry', `${it.tilt.ry}deg`);
  s.setProperty('--mx', `${it.tilt.mx}%`);
  s.setProperty('--my', `${it.tilt.my}%`);
}

function setTilt(it, rx, ry, mx, my) {
  gsap.to(it.tilt, { rx, ry, mx, my, duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: () => applyTilt(it) });
  it.card.classList.toggle('is-tilting', rx !== 0 || ry !== 0);
}

cards.forEach((it, j) => {
  it.slot.addEventListener('pointermove', (e) => {
    if (j !== focus || reduced || e.pointerType === 'touch') return;
    const r = it.card.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    setTilt(it, (0.5 - py) * TILT, (px - 0.5) * TILT, px * 100, py * 100);
  });
  it.slot.addEventListener('pointerenter', (e) => {
    if (j !== focus || e.pointerType === 'touch') return;
    holding = true;
    schedule();
  });
  it.slot.addEventListener('pointerleave', () => {
    // the light stays put; the holo blends from there back into its drift
    setTilt(it, 0, 0, it.tilt.mx, it.tilt.my);
    if (holding) { holding = false; schedule(); }
  });

  // Click, tap, Enter or Space puts a waiting card in the spotlight
  const pick = () => {
    if (j === focus) return;
    spotlight(j, { announce: true });
    schedule();
  };
  it.slot.addEventListener('click', pick);
  it.slot.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
  });
});

// Arrow keys move the spotlight and keyboard focus together
deckEl.addEventListener('keydown', (e) => {
  const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  spotlight(focus + dir, { announce: true });
  cards[focus].slot.focus();
  schedule();
});

// ───────── Start ─────────

measure();
spotlight(0, { instant: true });

new ResizeObserver(() => {
  measure();
  cards.forEach((it, j) => gsap.set(it.slot, { ...pose(j, focus), overwrite: 'auto' }));
}).observe(deckEl);

let dealt = false;
const mm = gsap.matchMedia();

// Two conditions so the callback also runs (and switches motion off) under reduced motion
mm.add({ motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)' }, (ctx) => {
  const { motion } = ctx.conditions;
  reduced = !motion;
  auto = motion;
  playBtn.hidden = !motion;

  if (motion) {
    // Idle float: each card on its own rhythm, so they never bob in sync
    cards.forEach((it, i) => {
      gsap.to(it.float, {
        yPercent: -3,
        rotation: i % 2 ? 0.6 : -0.6,
        duration: 2.4 + i * 0.37,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      }).progress((i * 0.29) % 1);
    });

    // First load: deal the cards in from below, one after another
    if (!dealt) {
      gsap.from(cards.map((it) => it.float), { y: 80, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.09 });
      spotlight(0);
    }
  }
  dealt = true;
  schedule();

  return () => { auto = false; timer?.kill(); };
});
