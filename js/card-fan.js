/*
 *  Card fan: a face-down card (js/card-back.js) with two blurred face cards
 *  stacked beneath it. On a loop they fan out from behind it, hold, then
 *  float back into the deck. As the fan opens, the back's pupil darts left
 *  and right; the rest of the time it rests on the right, where it's drawn.
 *
 *  Used on the home page (index.html) and the prototype page (deck-fan.html).
 *  Needs gsap, js/cards.js, js/placeholders.js and js/card-back.js first.
 *
 *    const fan = mountCardFan(stageEl, { cardWidth: (stageWidth) => px });
 *    fan.pause(true | false);
 *
 *  Each card has two wrappers so its motions never fight:
 *    .fan-slot   choreography: the fan out and back (GSAP timeline)
 *    .fan-float  idle drift: a slow, endless bob, as in deck.js
 *
 *  Everything sits inside the function so its names stay out of app.js's way.
 */

'use strict';

function mountCardFan(stage, {
  behind = ['pixel-pusher', 'lonely-runt'],      // left, right
  cardWidth = (w) => Math.min(Math.max(w * 0.18, 180), 260)
} = {}) {
  const CARD_ASPECT = 468 / 334;                  // Figma card frame
  const PUPIL_LEFT = -38;   // SVG units: how far left of its drawn spot the pupil darts as the fan opens
  const CARD_VARS = ['bg', 'border', 'shadow', 'canvas', 'canvasBorder', 'onCanvas', 'titleColor', 'box', 'boxBorder', 'body'];
  const kebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

  stage.classList.add('card-fan-stage');

  // ───────── Build the cards ─────────

  function makeSlot(inner, className) {
    const slot = document.createElement('div');
    slot.className = `fan-slot ${className}`;
    slot.setAttribute('aria-hidden', 'true');
    slot.innerHTML = `<div class="fan-float">${inner}</div>`;
    stage.appendChild(slot);
    return { slot, float: slot.firstElementChild };
  }

  function faceCard(key) {
    const c = CARDS[key];
    const it = makeSlot(`
      <article class="card" data-card="${key}" data-rarity="${c.rarity}">
        <div class="card-tilt">
          <div class="c-canvas" data-source="none">
            <div class="c-portrait-art">${placeholderSVG(c.placeholder)}</div>
            <div class="c-stars"></div>
          </div>
          <h3 class="c-title"></h3>
          <div class="c-desc"><p></p></div>
          <div class="c-foil"></div>
          <div class="c-glare"></div>
        </div>
      </article>`, 'is-blurred');

    const card = it.slot.querySelector('.card');
    for (const k of CARD_VARS) card.style.setProperty(`--c-${kebab(k)}`, c[k]);
    card.style.setProperty('--title-size', c.titleSize);
    it.slot.querySelector('.c-title').textContent = c.title;
    it.slot.querySelector('.c-desc p').textContent = c.text;
    it.slot.querySelector('.c-stars').append(...Array.from({ length: c.stars }, () => {
      const img = new Image(28, 28);
      img.src = STAR_SRC(key);
      img.alt = '';
      return img;
    }));
    return it;
  }

  // Behind cards first so the back card draws on top
  const [left, right] = behind.map(faceCard);
  const back = makeSlot(cardBackSvg(), 'is-back');
  const pupil = back.slot.querySelector('.fan-pupil');
  const all = [left, back, right];

  // ───────── Layout ─────────

  let geo = null;

  // False while the stage is hidden (another quiz screen is showing)
  function measure() {
    const w = stage.clientWidth;
    if (!w) return false;
    const cardW = cardWidth(w);
    geo = {
      cardH: cardW * CARD_ASPECT,
      // How far the fanned cards slide out, kept inside the stage
      spread: Math.min(cardW * 0.72, w / 2 - cardW * 0.62 - 8)
    };
    stage.style.setProperty('--card-w', `${cardW}px`);
    return true;
  }

  // Stacked: tucked straight under the back card, a little smaller
  const stacked = () => ({ x: 0, y: geo.cardH * 0.015, rotation: 0, scale: 0.94 });

  // Fanned: out to either side, leaning away like a hand of cards
  const fanned = (side) => ({ x: side * geo.spread, y: geo.cardH * 0.06, rotation: side * 13, scale: 0.94 });

  // ───────── Loop ─────────

  let loop = null;
  let floats = [];
  let paused = false;
  let reduced = false;

  function build() {
    loop?.kill();
    gsap.set([left.slot, right.slot], stacked());
    gsap.set(back.slot, { x: 0, y: 0, rotation: 0, scale: 1 });
    gsap.set(pupil, { x: 0 });   // rests on the right, where it is drawn

    loop = gsap.timeline({ repeat: -1, repeatDelay: 0.9, delay: 0.6, paused })
      // Back card lifts a touch as the others slide out from behind it
      .to(back.slot, { y: -geo.cardH * 0.03, scale: 1.03, duration: 0.5, ease: 'power2.out' })
      .to(left.slot, { ...fanned(-1), duration: 0.95, ease: 'back.out(1.5)' }, '<0.05')
      .to(right.slot, { ...fanned(1), duration: 0.95, ease: 'back.out(1.5)' }, '<0.08')
      // The eye glances after the cards as they come out: a quick dart left, then back right
      .to(pupil, { x: PUPIL_LEFT, duration: 0.2, ease: 'power3.out' }, '<-0.08')
      .to(pupil, { x: 0, duration: 0.3, ease: 'power2.inOut' }, '>0.12')
      // Hold fanned, then float back in, slower and softer than they came out
      .to(left.slot, { ...stacked(), duration: 1.2, ease: 'sine.inOut' }, '+=1.6')
      .to(right.slot, { ...stacked(), duration: 1.2, ease: 'sine.inOut' }, '<0.1')
      .to(back.slot, { y: 0, scale: 1, duration: 0.9, ease: 'sine.inOut' }, '<0.3');
  }

  // Reduced motion: show the fan still, with no loop or float
  function still() {
    loop?.kill();
    gsap.set(left.slot, fanned(-1));
    gsap.set(right.slot, fanned(1));
    gsap.set(back.slot, { x: 0, y: 0, rotation: 0, scale: 1 });
    gsap.set(pupil, { x: 0 });
  }

  // ───────── Start ─────────

  let ready = measure();

  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', calm: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    reduced = !ctx.conditions.motion;
    if (reduced) { if (ready) still(); return; }

    // Idle float: each card on its own rhythm, so they never bob in sync
    floats = all.map((it, i) => gsap.to(it.float, {
      yPercent: -3,
      rotation: i % 2 ? 0.6 : -0.6,
      duration: 2.4 + i * 0.37,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      paused
    }).progress((i * 0.29) % 1));

    // First load: the stack rises in, then the loop starts
    gsap.from(all.map((it) => it.float), { y: 60, opacity: 0, duration: 0.7, ease: 'power3.out' });
    if (ready) build();

    return () => { loop?.kill(); floats = []; };
  });

  // New distances when the stage changes size (or is shown again)
  new ResizeObserver(() => {
    if (!measure()) return;
    ready = true;
    if (reduced) still(); else build();
  }).observe(stage);

  return {
    pause(p) {
      paused = p;
      loop?.paused(p);
      floats.forEach((t) => t.paused(p));
    }
  };
}
