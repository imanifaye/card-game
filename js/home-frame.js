/*
 *  Home page frame, after assets/card/background example.svg: the card back
 *  turned on its side and stretched to the window. Redrawn on every resize
 *  (not scaled), so the border hugs the window and the bands always run the
 *  full height without their strokes getting thicker or thinner.
 *
 *    fill          the card color, edge to edge
 *    inner rule    the thin border, inset from the window edge
 *    bands         the two wavy lines, bowing out toward the sides at the middle
 *    ornaments     the nib-and-square pieces on each band (js/home-frame-art.js)
 *
 *  On portrait windows the whole frame turns a quarter turn, back to the
 *  card's own orientation: bands across the top and bottom, ornaments flat.
 *
 *  Everything is measured in the example's units (466 × 332) times k, the
 *  scale that fits that frame in the window, except the bands' length, which
 *  follows the window height. Colors are CSS variables (.home-frame in
 *  style.css), so they follow the theme.
 */

'use strict';

(() => {
  const host = document.getElementById('homeFrame');
  if (!host || typeof HOME_FRAME_ART === 'undefined') return;

  const NS = 'http://www.w3.org/2000/svg';

  // From the example, in its 466 × 332 units
  const EX = {
    w: 466, h: 332,
    rule: 17,          // window edge to inner rule
    bandEnd: 105.86,   // band center where it meets the top and bottom edges
    bandMid: 42.6,     // band center at the middle, where it bows out furthest
    band: 5,           // band thickness
    ornamentY: 166     // ornaments sit on the vertical middle
  };

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const [key, v] of Object.entries(attrs)) n.setAttribute(key, v);
    parent?.appendChild(n);
    return n;
  }

  // One band: from the top edge, easing out to the middle, and back in to the
  // bottom edge. Same curve as the card back's lens (flat at both ends of each half).
  function bandPath(xEnd, xMid, H) {
    const m = H / 2;
    return `M${xEnd},0 C${xEnd},${m * 0.508} ${xMid},${m * 0.539} ${xMid},${m} ` +
      `S${xEnd},${H - m * 0.508} ${xEnd},${H}`;
  }

  function draw() {
    const W = host.clientWidth;
    const H = host.clientHeight;
    if (!W || !H) return;

    // Portrait windows (phones) get the card the way up it is printed: the
    // layout is drawn sideways in an H × W space and turned a quarter turn, so
    // the bands run across the top and bottom and the ornaments lie flat.
    const portrait = H > W;
    const w = portrait ? H : W;
    const h = portrait ? W : H;

    const k = Math.min(w / EX.w, h / EX.h);
    const rule = Math.min(Math.max(EX.rule * k, 12), 32);
    // Same scale as the ornaments, whose lines are also 5 units wide, so the
    // bands and ornaments always share one line weight
    const band = EX.band * k;
    const line = Math.min(Math.max(k, 1), 2);   // the rule is 1 unit in the example

    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
    const clip = el('clipPath', { id: 'homeFrameInner' }, el('defs', {}, svg));
    el('rect', { x: rule, y: rule, width: w - rule * 2, height: h - rule * 2, rx: 5.5 }, clip);

    el('rect', { class: 'hf-card', width: W, height: H }, svg);
    const frame = el('g', portrait ? { transform: `translate(${W},0) rotate(90)` } : {}, svg);

    // Bands, clipped to the inner rule as in the example
    const bands = el('g', { 'clip-path': 'url(#homeFrameInner)' }, frame);
    el('path', { class: 'hf-band', d: bandPath(EX.bandEnd * k, EX.bandMid * k, h), 'stroke-width': band }, bands);
    el('path', { class: 'hf-band', d: bandPath(w - EX.bandEnd * k, w - EX.bandMid * k, h), 'stroke-width': band }, bands);

    el('rect', { class: 'hf-rule', x: rule, y: rule, width: w - rule * 2, height: h - rule * 2, rx: 5.5, 'stroke-width': line }, frame);

    // Ornaments: the example's own drawing, scaled by k and kept on the bands
    const y = h / 2 - EX.ornamentY * k;
    const ornament = (markup, x) => {
      const g = el('g', { class: 'hf-ornament', transform: `translate(${x},${y}) scale(${k})` }, frame);
      g.innerHTML = markup;
    };
    ornament(HOME_FRAME_ART.left, 0);
    ornament(HOME_FRAME_ART.right, w - EX.w * k);

    host.replaceChildren(svg);
  }

  draw();
  new ResizeObserver(draw).observe(host);
})();
