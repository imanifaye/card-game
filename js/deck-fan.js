/*
 *  Card fan prototype page (deck-fan.html). The fan itself is js/card-fan.js,
 *  shared with the home page; this page shows it large, with a Pause button.
 */

'use strict';

const fan = mountCardFan(document.getElementById('fanStage'), {
  cardWidth: (w) => (w < 700 ? Math.min(Math.max(w * 0.42, 130), 200) : Math.min(Math.max(w * 0.18, 180), 260))
});

const playBtn = document.getElementById('playBtn');
let paused = false;
playBtn.hidden = matchMedia('(prefers-reduced-motion: reduce)').matches;
playBtn.addEventListener('click', () => {
  paused = !paused;
  playBtn.textContent = paused ? 'Play' : 'Pause';
  fan.pause(paused);
});
