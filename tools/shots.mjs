// Re-photographs the live project sites for the home page.
//   node tools/shots.mjs --check   print the sites redeployed since their last shot (no dependencies)
//   node tools/shots.mjs           capture those sites into shots/<name>.webp
//   node tools/shots.mjs ears      capture the named sites, changed or not ("all" for every site)
// shots/sites.json remembers which deploy each shot shows. Run by .github/workflows/shots.yml.
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://zootzootzoot.github.io/';
const SITES = ['ears', 'weirdbeans', 'maplestory', 'songbird', 'melvor2'];
const STATE = 'shots/sites.json';

const args = process.argv.slice(2);
const state = JSON.parse(await readFile(STATE, 'utf8').catch(() => '{}'));

// GitHub Pages stamps every file with the deploy time, so this moves on any redeploy.
async function deployedAt(site) {
  const r = await fetch(`${BASE}${site}/`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.headers.get('last-modified');
}

const named = args.filter(a => !a.startsWith('--'));
const unknown = named.filter(n => n !== 'all' && !SITES.includes(n));
if (unknown.length) { console.error(`Unknown site: ${unknown.join(', ')}. Known: ${SITES.join(', ')}`); process.exit(1); }

const todo = (await Promise.all(SITES.map(async site => {
  try {
    const at = await deployedAt(site);
    const wanted = named.length ? named.includes('all') || named.includes(site) : state[site] !== at;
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

await Promise.all(todo.map(async ({ site, at }) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const res = await page.goto(`${BASE}${site}/`, { waitUntil: 'load', timeout: 60000 });
    if (!res.ok()) throw new Error(`HTTP ${res.status()}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(5000); // let intro animations finish
    const png = await page.screenshot({ timeout: 60000 });
    const { channels } = await sharp(png).stats();
    if (Math.max(...channels.map(c => c.stdev)) < 8) throw new Error('page looks blank');
    await sharp(png).webp({ quality: 82, effort: 6 }).toFile(`shots/${site}.webp`);
    state[site] = at;
    console.log(`${site}: captured (deployed ${at})`);
  } catch (e) {
    failed++;
    console.error(`${site}: kept the old shot, ${e.message}`);
  } finally {
    await page.close();
  }
}));

await browser.close();
await writeFile(STATE, JSON.stringify(Object.fromEntries(SITES.filter(s => state[s]).map(s => [s, state[s]])), null, 2) + '\n');
if (failed) process.exitCode = 1;
