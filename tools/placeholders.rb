# Builds js/placeholders.js from the drawings in assets/placeholders/.
# Run from the project folder:  ruby tools/placeholders.rb

root = File.expand_path('..', __dir__)
files = Dir[File.join(root, 'assets/placeholders/placeholder-*.svg')].sort_by { |f| f[/(\d+)\.svg\z/, 1].to_i }
abort 'No assets/placeholders/placeholder-N.svg files found.' if files.empty?

entries = files.map do |f|
  svg = File.read(f)
  w, h = svg[/viewBox="([^"]+)"/, 1].split.map(&:to_f)[2, 2]
  paths = svg.scan(/\sd="([^"]+)"/).flatten
  "  { // #{File.basename(f)}\n    w: #{w}, h: #{h},\n    paths: [\n" +
    paths.map { |d| "      #{d.inspect}" }.join(",\n") +
    "\n    ]\n  }"
end

js = <<~JS
  /*
   *  Hand-drawn portrait stand-ins, generated from assets/placeholders/*.svg.
   *  The path data lives here (not as image files) so the drawings can be
   *  tinted with each card's ink color and drawn into the PNG export, which
   *  can't use SVG files when the page is opened from file://.
   *
   *  After changing a drawing, regenerate this file from the project folder:
   *    ruby tools/placeholders.rb
   */

  'use strict';

  const PLACEHOLDER_ART = [
  #{entries.join(",\n")}
  ];

  // Drawing size and position in the Canvas (the photo area), as fractions:
  // its width of the Canvas width, and its gap above the Canvas's bottom edge
  // of the Canvas height. .c-portrait-art in style.css uses the same numbers.
  const PLACEHOLDER_WIDTH = 0.6;
  const PLACEHOLDER_BOTTOM = 0.07;

  // Inline SVG for a card's drawing (1-based, as in CARDS[key].placeholder), filled with currentColor
  function placeholderSVG(n) {
    const art = PLACEHOLDER_ART[(n - 1) % PLACEHOLDER_ART.length];
    return `<svg viewBox="0 0 ${art.w} ${art.h}" aria-hidden="true" focusable="false">` +
      art.paths.map((d) => `<path d="${d}"/>`).join('') + '</svg>';
  }
JS

out = File.join(root, 'js/placeholders.js')
File.write(out, js)
puts "Wrote #{out} (#{files.size} drawings)"
