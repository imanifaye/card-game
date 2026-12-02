# Builds js/card-back.js from assets/card/card-back.svg.
# Run from the project folder:  ruby tools/card-back.rb

root = File.expand_path('..', __dir__)
src = File.join(root, 'assets/card/card-back.svg')
svg = File.read(src, encoding: 'UTF-8').sub(/\A<\?xml[^>]*\?>\s*/, '').strip

# Drop the file's own ids from the root, mark it for CSS, and tag the pupil for GSAP
svg = svg.sub(/<svg id="[^"]*" /, '<svg class="fan-back" aria-hidden="true" focusable="false" ')
pupil = '<g id="t">'
abort "Couldn't find the pupil (#{pupil}) in #{src}." unless svg.include?(pupil)
svg = svg.sub(pupil, '<g id="t" class="fan-pupil">')

js = <<~JS
  /*
   *  The face-down card, generated from assets/card/card-back.svg.
   *  It lives here as inline SVG (not an <img>) so js/card-fan.js can move
   *  the pupil (.fan-pupil, the drawing's <g id="t">).
   *
   *  After changing the drawing, regenerate this file from the project folder:
   *    ruby tools/card-back.rb
   */

  'use strict';

const CARD_BACK_SVG = #{svg.inspect};

// The drawing is placed more than once (the home fan, the results card), and
// its clip paths point at ids. A repeated id resolves to the first copy, which
// breaks the clip once that copy is hidden, so each copy gets its own ids.
let cardBackCopies = 0;
function cardBackSvg() {
  const p = `cb#{"$"}{++cardBackCopies}-`;
  return CARD_BACK_SVG
    .replace(/ id="([^"]+)"/g, ` id="#{"$"}{p}$1"`)
    .replace(/url\\(#([^)]+)\\)/g, `url(##{"$"}{p}$1)`)
    .replace(/href="#([^"]+)"/g, `href="##{"$"}{p}$1"`);
}
JS

out = File.join(root, 'js/card-back.js')
File.write(out, js)
puts "Wrote #{out}"
