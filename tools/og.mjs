// Photographs the site for link previews, 1200x630 each: assets/og.jpg (the shelf) and one per Worth sharing page.
//   npm install --no-save playwright-core && node tools/og.mjs [url]
// Run it again after adding a project, changing a spine or changing a Worth sharing piece.
import { chromium } from 'playwright-core';

const base = process.argv[2] || 'https://zootzootzoot.github.io/';

// One piece from the Worth sharing stack, blown up to fill the picture and standing on the shelf edge.
const piece = (name, h2) => `
  .bar, .head, .piece:not(${name}), .piece .kind, .piece .why, .links { display: none !important }
  .stack { padding: 0 }
  .piece { display: flex; width: 100%; margin: 0; height: 588px; padding: 56px 64px; border-radius: 0 }
  .piece h2 { font-size: ${h2}px }
  .piece .by { margin-top: 26px; font-size: 32px }
  .cs .hz { font-size: 400px; left: 50% }
  .foot { min-height: 42px; height: 42px; padding: 0 64px; font-size: 20px }
  .foot a { display: none }
`;

const pictures = [
  { file: 'og.jpg', path: '', css: `
    .bar, .push { display: none !important }
    .top { --u: .718px; padding-top: 6px; min-height: 630px }
    .say { font-size: 24px }
    .latest a { min-height: 32px }
    .edge { min-height: 30px }
    .word { padding-top: .07em; font-size: 207px }
  ` },
  { file: 'og-worth-sharing.jpg', path: 'worth-sharing/', css: `
    .bar, .head p, .piece .why, .piece .by, .links { display: none !important }
    .head { padding: 34px 56px 30px }
    .head h1 { font-size: 132px }
    .stack { padding: 0 56px }
    .piece { grid-template-columns: 1fr auto; align-items: center; gap: 30px; min-height: 0; height: 101px; padding: 0 32px }
    .piece h2 { font-size: 50px !important; white-space: nowrap }
    .piece .kind { font-size: 23px; white-space: nowrap }
    .poem::before, .poem::after { mask: linear-gradient(90deg, transparent 30%, #000 45%) } /* no star above the E */
    .foot { min-height: 42px; height: 42px; padding: 0 56px; font-size: 20px }
    .foot a { display: none }
  ` },
  { file: 'og-end-poem.jpg', path: 'worth-sharing/', css: piece('.poem', 250) },
  { file: 'og-counter-strike-is-a-martial-art.jpg', path: 'worth-sharing/', css: piece('.cs', 148) },
  { file: 'og-ews.jpg', path: 'worth-sharing/', css: piece('.ews', 128) },
];

const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all(pictures.map(async ({ file, path, css }) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await page.goto(new URL(path, base).href, { waitUntil: 'load' });
  await page.addStyleTag({ content: css });
  // Out in the world "by me" means nobody, and the poem isn't ours to put a (c) on: sign with the site's name.
  await page.evaluate(() => {
    const foot = document.querySelector('.foot span');
    if (foot) foot.textContent = 'zootzootzoot';
    document.querySelectorAll('.cs .by, .ews .by').forEach((by) => { by.textContent = 'by zootzootzoot'; });
    return document.fonts.ready;
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `assets/${file}`, type: 'jpeg', quality: 86 });
}));
await browser.close();
