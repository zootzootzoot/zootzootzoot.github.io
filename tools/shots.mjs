// Re-photographs the live project sites for the home page.
//   node tools/shots.mjs --check   print the sites redeployed since their last shot (no dependencies)
//   node tools/shots.mjs           capture those sites into shots/
//   node tools/shots.mjs ears      capture the named sites, changed or not ("all" for every site)
// Each site gives three pictures: <name>.webp (1440 wide), <name>-2x.webp (the same at 2880, for sharp
// screens) and <name>-phone.webp, which the home page shows on phones: the top of the site's phone layout,
// or a close-up of the wide picture for the sites in CLOSEUP.
// shots/sites.json remembers which deploy each shot shows. Run by .github/workflows/shots.yml.
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://zootzootzoot.github.io/';
const SITES = ['ears', 'baby-button', 'weirdbeans', 'maplestory', 'songbird', 'melvor2', 'sherwood'];
const siteUrl = site => site === 'baby-button' ? 'https://getbabybutton.com/' :
  site === 'sherwood' ? `${BASE}sherwood/play.html` : `${BASE}${site}/`;
const STATE = 'shots/sites.json';
// Keep the toys, jars and first hunt in view on phones. Crop the wide shots (2880 x 1800).
const CLOSEUP = {
  'baby-button': { left: 1140, top: 164, width: 1700, height: 1400 },
  weirdbeans: { left: 640, top: 160, width: 1600, height: 1640 },
  sherwood: { left: 270, top: 0, width: 2340, height: 1800 }
};
const files = site => ['', '-2x', '-phone'].map(end => `shots/${site}${end}.webp`);

const args = process.argv.slice(2);
const state = JSON.parse(await readFile(STATE, 'utf8').catch(() => '{}'));

// GitHub Pages stamps every file with the deploy time. Baby Button's host sends an ETag instead.
async function deployedAt(site) {
  const r = await fetch(siteUrl(site), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.headers.get('last-modified') || r.headers.get('etag');
}

const named = args.filter(a => !a.startsWith('--'));
const unknown = named.filter(n => n !== 'all' && !SITES.includes(n));
if (unknown.length) { console.error(`Unknown site: ${unknown.join(', ')}. Known: ${SITES.join(', ')}`); process.exit(1); }

const todo = (await Promise.all(SITES.map(async site => {
  try {
    const at = await deployedAt(site);
    const wanted = named.length ? named.includes('all') || named.includes(site) : state[site] !== at || !files(site).every(f => existsSync(f));
    return wanted ? { site, at } : null;
  } catch (e) {
    console.error(`${site}: skipped, ${e.message}`); // keep the old shot
    return null;
  }
}))).filter(Boolean);

if (args.includes('--check')) { console.log(todo.map(t => t.site).join(' ')); process.exit(0); }
if (!todo.length) { console.log('All shots are current.'); process.exit(0); }

const { chromium } = await import('playwright-core');
const { default: sharp } = await import('sharp');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
let failed = 0;

// Use a fresh solo save and the game's manual frame controls to photograph the
// first clearing. Fail before writing any pictures if the game changes under us.
async function firstHunt(page) {
  await page.waitForSelector('#intro.mk');
  await page.evaluate(() => {
    if (!WI.stage.on) throw new Error('Sherwood needs WebGL');
    WI.stage.manual = true;
    WI.stage.hour = 18.3;
  });
  for (const choice of ['f:A', 'race:human', 'cls:warrior']) {
    await page.click(`[data-a=mk][data-v="${choice}"]`);
  }
  await page.fill('#mkname', 'Rowan');
  await page.click('[data-a=create]');
  await page.click('[data-a=firstHunt]');
  await page.waitForFunction(() => !!WI.ui.c?.trip);
  await page.evaluate(async () => {
    const { ui, stage, explore } = WI;
    if (!await DemoBodies.request(DemoBodies.id(ui.c))) throw new Error('Warrior model unavailable');
    WI.advance(ui.c, 7);
    ui.stage();
    ui.paint(1);
    Object.assign(explore.view(ui.c), { cameraYaw: .35, cameraPitch: .135, cameraZoom: 1.65 });
    stage.draw(.05);
  });
  await page.waitForSelector('#fieldPad');
  await page.waitForLoadState('networkidle');
  await page.addStyleTag({ content: 'body > :not(#view) { visibility: hidden !important }' });
  await page.evaluate(() => {
    // Step the animation without rendering ten full frames in software on CI.
    const { stage } = WI, { post } = stage.debug, render = post.render;
    try {
      post.render = () => {};
      for (let i = 0; i < 9; i++) stage.draw(.05);
    } finally {
      post.render = render;
    }
    stage.draw(.05);
  });
}

async function photograph(site, options) {
  const page = await browser.newPage({ deviceScaleFactor: 2, ...options });
  // A picture, font or stylesheet lost on the way would leave a hole in the shot until the site's next deploy.
  // Only passing trouble counts: a file that is simply missing (404) would be missing tomorrow too.
  const lost = [];
  // The storefront blocks Cloudflare's analytics beacon. Its absence doesn't change the page.
  const matters = r => ['stylesheet', 'script', 'font', 'image'].includes(r.resourceType())
    && !r.url().startsWith('https://static.cloudflareinsights.com/beacon.min.js');
  page.on('requestfailed', r => { if (matters(r) && r.failure()?.errorText !== 'net::ERR_ABORTED') lost.push(r.url()); });
  page.on('response', r => { if (matters(r.request()) && r.status() >= 500) lost.push(r.url()); });
  try {
    if (site === 'sherwood') await page.addInitScript(() => localStorage.setItem('sherwood.sound', ''));
    const res = await page.goto(siteUrl(site), { waitUntil: 'load', timeout: 60000 });
    if (!res.ok()) throw new Error(`HTTP ${res.status()}`);
    await page.evaluate(() => document.fonts.ready);
    if (site === 'sherwood') await firstHunt(page);
    else await page.waitForTimeout(5000); // let intro animations finish
    const png = await page.screenshot({ timeout: 60000 });
    if (lost.length) throw new Error(`${lost.length} file(s) didn't load, first ${lost[0]}`);
    const { channels } = await sharp(png).stats();
    if (Math.max(...channels.map(c => c.stdev)) < 8) throw new Error('page looks blank');
    return png;
  } finally {
    await page.close();
  }
}

// One site after the other: these pages are heavy to draw, and five at once take longer than five in turn.
for (const { site, at } of todo) {
  try {
    // GitHub stops the job at 10 minutes, before anything is saved. If sites hang, leave the rest for tomorrow.
    if (performance.now() > 270000) throw new Error('out of time');
    // Keep Baby Button on the xylophone instead of catching its demo between toys.
    const wide = await photograph(site, { viewport: { width: 1440, height: 900 }, reducedMotion: site === 'baby-button' ? 'reduce' : 'no-preference' });
    const phone = CLOSEUP[site] ? wide : await photograph(site, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    // Nothing is written until every picture is in, so a site never ends up half updated.
    const [one, two, small] = await Promise.all([
      sharp(wide).resize({ width: 1440 }).webp({ quality: 82, effort: 6 }).toBuffer(),
      sharp(wide).webp({ quality: 62, effort: 6 }).toBuffer(),
      sharp(phone).extract(CLOSEUP[site] ?? { left: 0, top: 0, width: 1170, height: 1464 }).resize({ width: 1170 }).webp({ quality: 66, effort: 6 }).toBuffer(),
    ]);
    const [f1, f2, f3] = files(site);
    await Promise.all([writeFile(f1, one), writeFile(f2, two), writeFile(f3, small)]);
    state[site] = at;
    console.log(`${site}: captured (deployed ${at})`);
  } catch (e) {
    failed++;
    console.error(`${site}: kept the old shots, ${e.message}`);
  }
}

await browser.close();
await writeFile(STATE, JSON.stringify(Object.fromEntries(SITES.filter(s => state[s]).map(s => [s, state[s]])), null, 2) + '\n');
if (failed) process.exitCode = 1;
