// Photographs the shelf for link previews: assets/og.jpg, 1200x630.
//   npm install --no-save playwright-core && node tools/og.mjs [url]
// Run it again after adding a project or changing a spine.
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(process.argv[2] || 'https://zootzootzoot.github.io/', { waitUntil: 'load' });
await page.addStyleTag({ content: `
  .bar, .push { display: none !important }
  .top { --u: .78px; padding-top: 6px; min-height: 630px }
  .say { font-size: 28px }
  .edge { min-height: 30px }
  .word { padding-top: .07em; font-size: 207px }
` });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
await page.screenshot({ path: 'assets/og.jpg', type: 'jpeg', quality: 86 });
await browser.close();
