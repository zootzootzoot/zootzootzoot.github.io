// The home page shelf: eight spines that fall like dominoes and get back up.
// Everything here is extra. Without it the spines are plain links that stand still.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.getElementById('books');
  const push = document.getElementById('push');
  const label = push.querySelector('span');
  const els = [...box.querySelectorAll('.book')];
  const FLAT = Math.PI / 2;

  // One entry per spine: th is its lean in radians, om its speed.
  let books = [], dir = 1, down = false, mode = 'rest', raf = 0, last = 0, clock = 0;

  // Work in a frame where spines always fall to the right; falling left is the same thing mirrored.
  // The last spine has nothing to lean on, so it skids as it lands and leaves the others room to lie down.
  function measure() {
    const left = box.getBoundingClientRect().left, room = document.documentElement.clientWidth;
    books = els.map((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight, x = left + el.offsetLeft;
      const foot = dir > 0 ? x + w : room - x, end = i === (dir > 0 ? els.length - 1 : 0);
      return { el, w, h, x: foot, foot, skid: end ? Math.max(0, Math.min(h * .34, room - foot - h - 24)) : 0, th: books[i]?.th || 0, om: books[i]?.om || 0 };
    });
    books.room = room;
    books.forEach(slide);
  }
  const slide = b => { b.foot = b.x + b.skid * Math.max(0, b.th / FLAT) ** 1.5; };
  const order = () => dir > 0 ? books : [...books].reverse();

  const corners = (b, t) => {
    const s = Math.sin(t), c = Math.cos(t), lx = b.foot - b.w * c, ly = b.w * s;
    return [b.foot, 0, b.foot + b.h * s, b.h * c, lx + b.h * s, ly + b.h * c, lx, ly];
  };
  function apart(p, q, t) { // is there a gap between the two boxes along either axis of the one leaning at t?
    for (const [ax, ay] of [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]]) {
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let i = 0; i < 8; i += 2) {
        const a = p[i] * ax + p[i + 1] * ay, b = q[i] * ax + q[i + 1] * ay;
        if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
      }
      if (a1 <= b0 + .01 || b1 <= a0 + .01) return true;
    }
    return false;
  }
  // How far can spine a lean before it touches b?
  function limit(a, b) {
    const q = corners(b, b.th);
    const clear = t => { const p = corners(a, t); return apart(p, q, t) || apart(p, q, b.th); };
    if (clear(a.th)) return Infinity;
    let lo = 0, hi = a.th;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; clear(m) ? lo = m : hi = m; }
    return lo;
  }

  function fall(dt) {
    const row = order();
    let moving = false;
    for (let i = row.length - 1; i >= 0; i--) {
      const b = row[i];
      if (!b.th && !b.om) continue;
      // The .3 lets a thick spine tip as easily as a thin domino.
      b.om += 2600 * (b.h / 400) * 1.5 / (b.h * b.h + b.w * b.w) * (b.h * Math.sin(b.th) - .3 * b.w * Math.cos(b.th)) * dt * 1.4;
      b.th = Math.max(0, b.th + b.om * dt);
      const gap = books.room - b.foot; // the edge of the screen is a wall
      const stop = gap < b.h ? Math.asin(Math.max(0, gap / b.h)) : FLAT;
      if (b.th >= stop) { b.th = stop; b.om = b.om > .5 ? -b.om * .16 : 0; }
      slide(b);
      for (const n of [row[i + 1], row[i + 2]]) {
        if (!n) continue;
        const max = limit(b, n);
        if (max === Infinity) continue;
        b.th = max;
        if (b.om > n.om) { const v = b.om; b.om = v * .35 + n.om * .6; n.om = Math.max(n.om, v * .8, n.th < .1 ? .5 : 0); }
      }
      if (Math.abs(b.om) > .03) moving = true;
    }
    return moving;
  }
  function rise(dt) { // springs home, last one down gets up first
    let moving = false;
    order().forEach((b, i, row) => {
      if (clock < (row.length - 1 - i) * .055) { moving = true; return; }
      b.om += (-190 * b.th - 23 * b.om) * dt;
      b.th += b.om * dt;
      slide(b);
      if (Math.abs(b.th) > .0008 || Math.abs(b.om) > .01) moving = true; else b.th = b.om = 0;
    });
    return moving;
  }

  const paint = () => books.forEach(b => {
    b.el.style.transformOrigin = dir > 0 ? '100% 100%' : '0 100%';
    b.el.style.transform = b.th ? `translateX(${(dir * (b.foot - b.x)).toFixed(1)}px) rotate(${(dir * b.th).toFixed(4)}rad)` : '';
  });
  function tick(now) {
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    let moving = false;
    for (let i = 0; i < 5; i++) { clock += dt / 5; moving = (mode === 'fall' ? fall : rise)(dt / 5); }
    paint();
    if (moving && clock < 6) raf = requestAnimationFrame(tick);
    else { raf = 0; mode = 'rest'; }
  }
  function run(next) {
    mode = next; clock = 0;
    if (reduce) { settle(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function settle() { // jump straight to the end of whatever is happening
    for (let i = 0; i < 1500 && (mode === 'fall' ? fall : rise)(1 / 240); i++) clock += 1 / 240;
    mode = 'rest'; paint();
  }
  const say = () => {
    label.textContent = down ? 'Stand them up' : 'Push them over';
    push.setAttribute('aria-pressed', down);
  };

  function topple(from = 0, way = 1, speed = 1.8) {
    if (books.some(b => b.th > .02) && way !== dir) return;
    dir = way; measure();
    order()[from].om = Math.max(1.8, Math.min(5, speed));
    down = true; say(); run('fall');
  }
  function stand() { measure(); down = false; say(); run('rise'); }

  push.addEventListener('click', () => down ? stand() : topple());

  // Flick any spine sideways and the ones past it go too.
  let held = null, dragged = false;
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('.book');
    if (el && !down && e.button === 0) held = { i: els.indexOf(el), x: e.clientX, t: e.timeStamp };
    dragged = false;
  });
  addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held.x;
    if (Math.abs(dx) < 10) return;
    const way = Math.sign(dx), speed = Math.abs(dx) / Math.max(16, e.timeStamp - held.t) * 4;
    topple(way > 0 ? held.i : els.length - 1 - held.i, way, speed);
    held = null; dragged = true;
  }, { passive: true });
  addEventListener('pointerup', () => { held = null; });
  addEventListener('pointercancel', () => { held = null; });
  box.addEventListener('click', e => { if (dragged) { e.preventDefault(); dragged = false; } });
  box.addEventListener('dragstart', e => e.preventDefault());

  let wide = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === wide) return; // phone toolbars only change the height
    wide = innerWidth;
    if (down) { books.forEach(b => { b.th = b.om = 0; }); measure(); order()[0].om = 2.6; mode = 'fall'; settle(); }
  });

  // Arrive knocked over, then get up.
  document.documentElement.classList.add('js');
  if (!reduce && scrollY < innerHeight / 2 && !location.hash) {
    measure(); books[0].om = 2.6; mode = 'fall'; settle();
    setTimeout(() => { if (!down) stand(); }, 420);
  }

  // The shelf edge says what the spine you're pointing at is; the sentence and the spines point at each other.
  const tag = document.getElementById('tag');
  function show(el) {
    tag.classList.toggle('on', !!el);
    if (!el) return;
    tag.textContent = el.firstElementChild.dataset.tag;
    const x = el.getBoundingClientRect().left, most = push.getBoundingClientRect().left - tag.offsetWidth - 20;
    tag.style.transform = `translateX(${Math.max(20, Math.min(x, most)) | 0}px)`;
  }
  const links = [...document.querySelectorAll('.say a')];
  els.forEach(el => {
    const a = el.firstElementChild;
    const on = () => show(el), off = () => show(null);
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
    a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
  });
  links.forEach(l => {
    const el = els.find(e => e.firstElementChild.hash === l.hash);
    for (const [ev, on] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]])
      l.addEventListener(ev, () => { el.classList.toggle('lift', !!on); show(on ? el : null); });
  });

  // Googly eyes follow the pointer.
  const eyes = document.getElementById('eyes');
  if (!reduce && matchMedia('(hover: hover)').matches) document.querySelector('.top').addEventListener('pointermove', e => {
    const r = eyes.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2;
    const d = Math.hypot(dx, dy) || 1, reach = Math.min(1, d / 90) * 48;
    eyes.style.setProperty('--ex', `${dx / d * reach}%`); eyes.style.setProperty('--ey', `${dy / d * reach}%`);
  }, { passive: true });

  // Pocket shelf: on while the projects are, with the current one raised.
  const mini = document.getElementById('mini');
  const jumps = new Map([...mini.children].map(a => [a.hash.slice(1), a]));
  const seen = new Set();
  new IntersectionObserver(([e]) => mini.classList.toggle('on', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe(document.getElementById('projects'));
  const spot = new IntersectionObserver(es => {
    es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target.id));
    jumps.forEach((a, id) => seen.has(id) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }, { rootMargin: '-45% 0px -54% 0px' });
  jumps.forEach((a, id) => spot.observe(document.getElementById(id)));
  let was = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - was) < 6) return;
    mini.classList.toggle('up', scrollY < was);
    was = scrollY;
  }, { passive: true });

  // The Dominic Domino film plays while it's on screen, and can be paused.
  const film = document.getElementById('domvid'), stop = document.getElementById('domplay');
  let wants = !reduce;
  const sync = () => { stop.textContent = film.paused ? 'Play' : 'Pause'; };
  const load = () => { if (!film.src) film.src = `shots/dominic${innerWidth < 700 || navigator.connection?.saveData ? '-sm' : innerWidth * devicePixelRatio > 1500 ? '-lg' : ''}.mp4`; };
  stop.hidden = false; sync();
  film.addEventListener('play', sync); film.addEventListener('pause', sync);
  stop.addEventListener('click', () => { wants = film.paused; load(); wants ? film.play().catch(() => {}) : film.pause(); });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) film.pause();
    else if (wants) { load(); film.play().catch(() => {}); }
  }, { rootMargin: '200px 0px' }).observe(film);
})();
