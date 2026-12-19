# One Way Out

A puzzle of arrows, on paper. No ads.

Play it: https://quinlax.github.io/one-way-out/

On a phone, open that address in Chrome or Samsung Internet and choose **Install app** (or **Add to Home screen**). After the first visit it opens with no network.

## What is in the game

- Pages in chapters, every arrow in its own ink and a picture hidden under every page, each chapter with an idea of its own: gold arrows to free in the fewest moves, swinging slashes, countdowns, Thin Ice (one mistake restarts the page), Without a Net (no hints), and more.
- Paper Blocks: the same rules on 3D blocks, bound in volumes that end on a monument, with a gold block in every volume. No block shape comes back within twelve blocks, and never at the same size. Tied arrows leave in pairs. Lanterns, Erasers and Rewinds are earned with runs, clean blocks and perfect gold blocks.
- Rush (three minutes of quick pages) and Zen (endless calm pages, no hearts or stars).
- A daily page and a daily block, stamps, a sketchbook of uncovered pictures, and a new pen for every rank.

## What is here

- `index.html`, `manifest.webmanifest`, `sw.js`, icons: the app itself, as served.
- `src/`: the game's source. `node src/build.js --pwa` writes a fresh app into `src/pwa/`; copy its files to the top level to publish.

The typefaces inside the page are Fraunces and DM Sans, both under the SIL Open Font License.


Karvon, the Silk Road trading game, is hosted in the `karvon/` folder: https://quinlax.github.io/one-way-out/karvon/
