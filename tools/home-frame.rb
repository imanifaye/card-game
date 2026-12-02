# Builds js/home-frame-art.js from assets/card/background example.svg:
# the two nib ornaments (groups #m and #n) that sit on the wavy bands.
# The bands and border are drawn by js/home-frame.js to fit the window.
# Run from the project folder:  ruby tools/home-frame.rb

root = File.expand_path('..', __dir__)
src = File.join(root, 'assets/card/background example.svg')
svg = File.read(src, encoding: 'UTF-8')

def group(svg, id, src)
  inner = svg[/<g id="#{id}">(.*?)<\/g>/m, 1] or abort "Couldn't find <g id=\"#{id}\"> in #{src}."
  inner
end

js = <<~JS
  /*
   *  Home page frame ornaments, generated from assets/card/background example.svg
   *  (groups #m and #n, in that file's 466 × 332 coordinates).
   *  js/home-frame.js places them on the wavy bands, scaled to the window.
   *
   *  After changing the drawing, regenerate this file from the project folder:
   *    ruby tools/home-frame.rb
   */

  'use strict';

  const HOME_FRAME_ART = {
    left: #{group(svg, 'm', src).inspect},
    right: #{group(svg, 'n', src).inspect}
  };
JS

out = File.join(root, 'js/home-frame-art.js')
File.write(out, js)
puts "Wrote #{out}"
