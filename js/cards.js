/*
 *  Card data shared by the quiz (index.html → js/app.js) and the deck
 *  prototype (deck.html → js/deck.js). Load this before either script.
 */

'use strict';

// Colors are the Figma color styles; CSS reads them as custom properties.
const PALETTE = {
  cream: '#faebce',   // Warm Cream
  sand: '#cbc1a6',    // Sand Beige
  gold: '#c7a565',    // Antique Gold
  orchid: '#fe7efe',  // Bright Orchid
  citron: '#d7d36f',  // Muted Citron
  navy: '#2b2d43',    // Midnight Navy
  slate: '#616595',   // Slate Violet
  orange: '#be4d17'   // Burnt Orange
};

const P = PALETTE;

// One entry per Figma card. `placeholder` is the drawing (js/placeholders.js)
// shown before a photo is added. `onCanvas` is the ink used on top of the Canvas
// (placeholder drawing, Engraving lines) and contrasts with `canvas`.
const CARDS = {
  'all-nighter': {
    title: 'The All-Nighter', rarity: 'legendary', stars: 3, placeholder: 2,
    text: 'the ultimate design student superpower, but comes at a heavy price.',
    blurb: 'You finish everything, eventually, at 4am. The only three-star card in the deck.',
    bg: P.navy, border: P.citron, shadow: P.slate,
    canvas: P.slate, canvasBorder: P.citron, onCanvas: P.cream,
    titleColor: P.orchid, titleSize: 31,
    box: P.slate, boxBorder: P.citron, body: P.cream
  },
  'pixel-pusher': {
    title: 'The Pixel Pusher', rarity: 'rare', stars: 2, placeholder: 1,
    text: 'spend two hours fixing one minor issue.',
    blurb: 'Nobody else saw the problem. You did, and now it’s perfect.',
    bg: P.orange, border: P.navy, shadow: P.citron,
    canvas: P.gold, canvasBorder: P.navy, onCanvas: P.navy,
    titleColor: P.citron, titleSize: 31,
    box: P.gold, boxBorder: P.navy, body: P.navy
  },
  'silent-crit': {
    title: 'The Silent Crit', rarity: 'rare', stars: 2, placeholder: 3,
    text: 'no feedback, no participation, just a sea of eyes staring back at you.',
    blurb: 'You’ve survived the quietest room in design school. Twice.',
    bg: P.slate, border: P.navy, shadow: P.navy,
    canvas: P.sand, canvasBorder: P.navy, onCanvas: P.navy,
    titleColor: P.sand, titleSize: 31,
    box: P.sand, boxBorder: P.navy, body: P.navy
  },
  'unsaved-file': {
    title: 'The Unsaved File', rarity: 'common', stars: 1, placeholder: 1,
    text: 'autosave every 2 seconds as a trauma response to losing 2 hours of work.',
    blurb: 'So you’re saying you didn’t back up your files? Yeah good luck with that one, bud.',
    bg: P.citron, border: P.navy, shadow: P.slate,
    canvas: P.cream, canvasBorder: P.gold, onCanvas: P.navy,
    titleColor: P.navy, titleSize: 31,
    box: P.cream, boxBorder: P.gold, body: P.navy
  },
  'lonely-runt': {
    title: 'The Lonely Runt', rarity: 'common', stars: 1, placeholder: 3,
    text: 'what? it can’t be? surely i didn’t overlook... that’s impossible!',
    blurb: 'One little word dangling at the end of your paragraph. It’s too late to fix, but you can’t unsee it.',
    bg: P.gold, border: P.navy, shadow: P.orange,
    canvas: P.navy, canvasBorder: P.navy, onCanvas: P.cream,
    titleColor: P.navy, titleSize: 31,
    box: P.navy, boxBorder: P.navy, body: P.cream
  },
  'misaligned-print': {
    title: 'The Misaligned Print', rarity: 'common', stars: 1, placeholder: 4,
    text: '30 hours. 300 pages. straight in the trash.',
    blurb: 'Big plans, bigger print run, one millimeter off. You’ll laugh about it later.',
    bg: P.orchid, border: P.navy, shadow: P.navy,
    canvas: P.citron, canvasBorder: P.orange, onCanvas: P.navy,
    titleColor: P.navy, titleSize: 28,
    box: P.citron, boxBorder: P.orange, body: P.navy
  }
};

const RARITY_LABEL = { common: 'Common', rare: 'Rare', legendary: 'Legendary' };

// Star icons exported from the Figma cards, one per card color.
const STAR_SRC = (key) => `assets/stars/star-${key}.svg`;
