/*
 *  Gallery page (gallery.html): lists approved cards newest first and adds new
 *  ones live. The JPGs have square corners and no shadow; css/gallery.css
 *  rounds them and draws each card's hard shadow in its own color. Rare and
 *  Legendary cards also wear the holo foil from css/style.css.
 */

'use strict';

const PAGE_SIZE = 48;

const grid = document.getElementById('galleryGrid');
const statusEl = document.getElementById('galleryStatus');
const countEl = document.getElementById('galleryCount');
const moreBtn = document.getElementById('moreBtn');

const shown = new Set(); // row ids already on the page
let total = 0;
let loaded = 0;

function setStatus(msg, tone) {
  statusEl.textContent = msg;
  statusEl.hidden = !msg;
  if (tone) statusEl.dataset.tone = tone;
  else delete statusEl.dataset.tone;
}

function setCount() {
  countEl.textContent = total ? `${total} ${total === 1 ? 'card' : 'cards'} dealt` : '';
}

// Idle float, as on deck.html: every card bobs on its own rhythm and starts
// at a different point, so neighbours never move in sync. Six speeds repeat
// down the grid; 0.37s apart like the deck (css/gallery.css → .g-float).
let floatIndex = 0;

function setFloat(el, holo) {
  const i = floatIndex++;
  const dur = 2.4 + (i % 6) * 0.37;
  el.style.setProperty('--float-dur', `${dur.toFixed(2)}s`);
  el.style.setProperty('--float-delay', `${(-((i * 0.29) % 1) * dur).toFixed(2)}s`);
  el.style.setProperty('--float-rot', i % 2 ? '0.6deg' : '-0.6deg');
  // the holo's light drifts on its own rhythm too (css/style.css → holo-drift)
  const holoDur = 5.9 + (i % 5) * 0.47;
  holo.style.setProperty('--holo-dur', `${holoDur.toFixed(2)}s`);
  holo.style.setProperty('--holo-delay', `${(-((i * 0.41) % 1) * holoDur).toFixed(2)}s`);
}

// Pointer tilt, as on the other pages (js/app.js → Tilt): the card leans
// toward the pointer, up to 7° each way. On Rare and Legendary cards the holo
// light (css/style.css → Holo) follows the pointer too; the CSS glides it
// over from the drift and back again when you leave.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const TILT = 14; // degrees across the whole card

function followPointer(holo) {
  // listen on and measure the untilted wrapper, so the tilt doesn't feed back
  // on itself or flicker at the edges as the card leans away from the pointer
  const area = holo.parentElement;
  area.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduceMotion.matches) return;
    const r = area.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    holo.style.setProperty('--ry', `${(px - 0.5) * TILT}deg`);
    holo.style.setProperty('--rx', `${(0.5 - py) * TILT}deg`);
    holo.style.setProperty('--mx', `${px * 100}%`);
    holo.style.setProperty('--my', `${py * 100}%`);
    holo.classList.add('is-tilting');
  });
  area.addEventListener('pointerleave', () => {
    holo.classList.remove('is-tilting');
    holo.style.setProperty('--rx', '0deg');
    holo.style.setProperty('--ry', '0deg');
  });
}

// Only cards on screen keep their light moving
const onscreen = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('is-offscreen', !e.isIntersecting);
  }, { rootMargin: '100px' })
  : null;

function cardItem(row, isNew) {
  const c = CARDS[row.card_type] || CARDS[Object.keys(CARDS)[0]];
  const li = document.createElement('li');
  li.className = 'g-card';
  if (isNew) li.classList.add('is-new');
  li.style.setProperty('--g-shadow', c.shadow);
  li.style.setProperty('--g-bg', c.border);

  const fig = document.createElement('figure');
  const float = document.createElement('div');
  float.className = 'g-float';
  const deal = document.createElement('div');
  deal.className = 'g-deal';
  const holo = document.createElement('div');
  holo.className = 'g-holo';
  holo.dataset.rarity = c.rarity;
  setFloat(float, holo);
  const img = new Image(668, 936);
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = Gallery.imageUrl(row.image_path);
  // the card's title and description are baked into the image, so the alt says them
  const desc = c.text.charAt(0).toUpperCase() + c.text.slice(1);
  img.alt = `${row.name}’s card: ${c.title}. ${desc}`;

  const cap = document.createElement('figcaption');
  const name = document.createElement('span');
  name.className = 'g-name';
  name.textContent = row.name; // textContent: names are user input
  cap.append(name);

  holo.append(img);
  deal.append(holo);
  followPointer(holo);
  if (c.rarity !== 'common') {
    const foil = document.createElement('div');
    foil.className = 'c-foil';
    const glare = document.createElement('div');
    glare.className = 'c-glare';
    foil.setAttribute('aria-hidden', 'true');
    glare.setAttribute('aria-hidden', 'true');
    holo.append(foil, glare);
    onscreen?.observe(holo);
  }
  float.append(deal);
  fig.append(float, cap);
  li.append(fig);
  return li;
}

async function loadPage() {
  moreBtn.disabled = true;
  try {
    const { cards, count } = await Gallery.list(loaded, loaded + PAGE_SIZE - 1);
    total = Math.max(total, count ?? 0);
    loaded += cards.length;
    for (const row of cards) {
      if (shown.has(row.id)) continue;
      shown.add(row.id);
      grid.append(cardItem(row, false));
    }
    setCount();
    setStatus(shown.size ? '' : 'No cards yet. Be the first to add yours!');
    moreBtn.hidden = loaded >= total || cards.length < PAGE_SIZE;
  } catch (err) {
    console.log('Gallery error: ', err);
    setStatus('Couldn’t load the gallery. Refresh to try again.', 'error');
  } finally {
    moreBtn.disabled = false;
  }
}

function addLive(row) {
  if (shown.has(row.id)) return;
  shown.add(row.id);
  total += 1;
  loaded += 1; // keeps "Load more" offsets lined up now that the list shifted
  setCount();
  setStatus('');
  grid.prepend(cardItem(row, true));
}

moreBtn.addEventListener('click', loadPage);

if (Gallery.enabled) {
  loadPage().then(() => Gallery.subscribe(addLive));
} else {
  setStatus('The gallery isn’t open yet.');
  console.info('Gallery: fill in js/gallery-config.js (see GALLERY-SETUP.md).');
}
