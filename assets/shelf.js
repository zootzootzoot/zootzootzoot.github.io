// The home page shelf: spines that fall like dominoes and get back up.
// Everything here is extra. Without it the spines are plain links that stand still.
(() => {
  if (window.shelfUp) return; // the page may start this script twice when the font service hangs
  window.shelfUp = true;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motion.matches;
  const box = document.getElementById('books');
  const intro = document.querySelector('.say');
  const push = document.getElementById('push');
  const label = push.querySelector('span');
  const els = [...box.querySelectorAll('.book')];
  const FLAT = Math.PI / 2;

  // One entry per spine: th is its lean in radians, om its speed, at the lean it had when it last moved.
  let books = [], dir = 1, down = false, mode = 'rest', raf = 0, last = 0, clock = 0, hit = 0, calm = 0;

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
    // On wide screens the introduction shares the shelf. Keep its links clear
    // even when the last spine lands flat. On phones it sits above the books.
    const text = intro.getBoundingClientRect();
    books.left = left;
    books.space = text.left > left ? text.left - left - 20 : 0;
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
    for (let i = row.length - 1; i >= 0; i--) {
      const b = row[i];
      if (!b.th && !b.om) continue;
      // The .3 lets a thick spine tip as easily as a thin domino.
      b.om += 2600 * (b.h / 400) * 1.5 / (b.h * b.h + b.w * b.w) * (b.h * Math.sin(b.th) - .3 * b.w * Math.cos(b.th)) * dt * 1.4;
      b.th = Math.max(0, b.th + b.om * dt);
      if (!b.th && b.om < 0) b.om = 0; // rocked back upright: done
      const gap = books.room - b.foot; // the edge of the screen is a wall
      const stop = gap < b.h ? Math.asin(Math.max(0, gap / b.h)) : FLAT;
      if (b.th >= stop) {
        if (stop === FLAT && b.om > 2) hit = b.om;
        b.th = stop; b.om = b.om > .5 ? -b.om * (stop < FLAT ? .05 : .16) : 0;
      }
      slide(b);
      for (const n of [row[i + 1], row[i + 2]]) {
        if (!n) continue;
        const max = limit(b, n);
        if (max === Infinity) continue;
        b.th = max;
        if (b.om > n.om) { const v = b.om; b.om = v * .35 + n.om * .6; n.om = Math.max(n.om, v * .8, n.th < .1 ? .5 : 0); }
      }
    }
    // Done once nothing has budged for a moment. Speed can't tell: it is never quite zero at rest, and it is at the top of a bounce.
    if (row.some(b => !(Math.abs(b.th - b.at) < .001))) { row.forEach(b => { b.at = b.th; }); calm = 0; } else calm += dt;
    return calm < .12;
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

  function paint() {
    let right = 0;
    for (const b of books) {
      b.el.style.transformOrigin = dir > 0 ? '100% 100%' : '0 100%';
      b.el.style.transform = b.th ? `translateX(${(dir * (b.foot - b.x)).toFixed(1)}px) rotate(${(dir * b.th).toFixed(4)}rad)` : '';
      right = Math.max(right, b.foot + b.h * Math.sin(b.th));
    }
    const width = right - books.left;
    box.style.transform = dir > 0 && books.space > 0 && width > books.space ? `scale(${books.space / width})` : '';
  }
  // A spine slamming flat knocks the big name underneath, nearest part first.
  const zoots = [...document.querySelectorAll('.word i')];
  function thud() {
    if (!hit) return;
    const deep = Math.min(1, hit / 3) * .045;
    (dir > 0 ? [...zoots].reverse() : zoots).forEach((el, i) => el.animate?.(
      [{ transform: 'none' }, { transform: `translateY(${deep / (1 + i * .5)}em)`, offset: .22 }, { transform: `translateY(${-deep * .3 / (1 + i * .5)}em)`, offset: .6 }, { transform: 'none' }],
      { duration: 420, delay: i * 60, easing: 'ease-out' }));
    hit = 0;
  }
  function tick(now) {
    const dt = Math.min(.12, (now - last) / 1000 || .016); last = now;
    const steps = Math.max(5, Math.ceil(dt / .0066)); // slow devices take more steps a frame, so the fall keeps its speed
    let moving = false;
    for (let i = 0; i < steps; i++) { clock += dt / steps; moving = (mode === 'fall' ? fall : rise)(dt / steps); }
    paint(); thud();
    if (moving && clock < 6) raf = requestAnimationFrame(tick);
    else { raf = 0; rest(); }
  }
  function run(next) {
    mode = next; clock = 0;
    if (reduce) { settle(); rest(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function settle() { // jump straight to the end of whatever is happening
    for (let i = 0; i < 1500 && (mode === 'fall' ? fall : rise)(1 / 240); i++) clock += 1 / 240;
    hit = 0; paint();
  }
  // A nudged spine can rock back upright, so once things stop, the button reads what the shelf really looks like.
  function rest() {
    if (mode === 'fall' || reduce) { down = leaning(); say(); }
    mode = 'rest';
  }
  const leaning = () => books.some(b => b.th > .02);
  const say = () => {
    label.textContent = down ? 'Stand them up' : 'Push them over';
    push.classList.toggle('down', down);
  };

  function topple(from = 0, way = 1, speed = 1.8) {
    if (leaning() && way !== dir) return;
    dir = way; measure();
    books.forEach(b => { if (b.th > .02) b.om = Math.max(b.om, 1.2); }); // caught halfway up: over they go again
    order()[from].om = Math.max(1.8, Math.min(5, speed));
    down = true; say(); run('fall');
  }
  function stand() { measure(); down = false; say(); run('rise'); }

  push.addEventListener('click', () => down ? stand() : topple(0, leaning() ? dir : 1));

  // Flick any spine sideways and the ones past it go too.
  let held = null, dragged = false;
  const zoomed = () => window.visualViewport?.scale > 1.05;
  window.visualViewport?.addEventListener('resize', () => box.classList.toggle('near', zoomed())); // zoomed in, a finger moves the view instead
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('.book');
    if (el && !down && e.button === 0 && e.isPrimary && !zoomed()) held = { i: els.indexOf(el), x: e.clientX, t: e.timeStamp };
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
  addEventListener('pointerdown', e => { if (!e.isPrimary) held = null; }); // a second finger means zooming, not flicking
  addEventListener('pointerup', () => { held = null; });
  addEventListener('pointercancel', () => { held = null; });
  box.addEventListener('click', e => { if (dragged && e.detail) e.preventDefault(); dragged = false; }); // detail is 0 for the Enter key
  box.addEventListener('dragstart', e => e.preventDefault());

  const scale = () => `${innerWidth} ${els.map(el => [el.offsetLeft, el.offsetHeight])}`;
  let fits = scale();
  addEventListener('resize', () => {
    if (fits === (fits = scale())) return; // phone toolbars change the window's height, but not the spines
    if (!down) return;
    cancelAnimationFrame(raf); raf = 0; // a fall in progress ends here, at its new width
    const from = Math.max(0, order().findIndex(b => b.th || b.om)); // the ones still standing stay up
    books.forEach(b => { b.th = b.om = 0; }); measure();
    order()[from].om = 2.6; mode = 'fall'; settle(); rest();
  });

  // Jumps within the page glide; arriving from somewhere else doesn't.
  addEventListener('click', () => document.documentElement.classList.add('glide'), { capture: true, once: true });

  // Arrive knocked over, then get up. If the page has been showing for a while already, on a slow connection, they just stay standing.
  document.documentElement.classList.add('js');
  const shownAt = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Infinity;
  if (!reduce && scrollY < innerHeight / 2 && !location.hash && performance.now() - shownAt < 250) {
    measure(); books[0].om = 2.6; mode = 'fall'; settle(); mode = 'rest';
    setTimeout(() => { if (!down) stand(); }, 420);
  }

  // The shelf edge says what the spine you're pointing at is; the sentence and the spines point at each other.
  const tag = document.getElementById('tag');
  let shown = null;
  const hide = el => { if (shown === el) show(null); }; // leaving one spine mustn't clear the label of the next
  function show(el) {
    shown = el;
    tag.classList.remove('on');
    if (!el) return;
    tag.textContent = el.firstElementChild.dataset.tag;
    const x = el.getBoundingClientRect().left, most = push.getBoundingClientRect().left - tag.offsetWidth - 20;
    tag.classList.toggle('on', most >= 20); // with very large text there may be no room next to the button
    tag.style.transform = `translateX(${Math.max(20, Math.min(x, most)) | 0}px)`;
  }
  // Only known shelf anchors can be shown. Keep the HTML links if the feed is offline.
  const recent = [...intro.querySelectorAll('.latest a')];
  const byId = new Map(els.map(el => [el.firstElementChild.hash.slice(1), el]));
  function renderLatest(ids) {
    if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 ||
        !ids.every(id => byId.has(id))) return;
    ids.forEach((id, index) => {
      const book = byId.get(id), link = recent[index];
      const cover = document.createElement('span');
      cover.className = 'cover ' + [...book.classList].find(c => c.startsWith('c-'));
      cover.setAttribute('aria-hidden', 'true');
      const ornament = book.querySelector('.orn')?.cloneNode(true);
      if (ornament) {
        ornament.removeAttribute('id');
        cover.append(ornament);
      }
      link.href = '#' + id;
      link.replaceChildren(cover, book.querySelector('b').textContent.replace(/\.$/, ''));
    });
  }
  if (recent.length === 3) {
    const current = () => recent.map(a => a.hash.slice(1));
    renderLatest(current());
    const list = recent[0].parentElement;
    let pending;
    // Never change the destination under a pointer or keyboard focus.
    function applyLatest() {
      if (!pending || list.matches(':hover,:focus-within')) return;
      renderLatest(pending);
      pending = null;
    }
    list.addEventListener('pointerleave', applyLatest);
    list.addEventListener('focusout', () => requestAnimationFrame(applyLatest));
    async function refreshLatest() {
      if (document.hidden) return;
      try {
        const response = await fetch('https://shelf-updates.zootzootzoot.workers.dev/latest',
          { referrerPolicy: 'no-referrer' });
        if (!response.ok) return;
        const ids = await response.json();
        pending = JSON.stringify(ids) === JSON.stringify(current()) ? null : ids;
        applyLatest();
      } catch { /* Keep the last good list offline. */ }
    }
    refreshLatest();
    document.addEventListener('visibilitychange', refreshLatest);
  }
  const links = [...document.querySelectorAll('.say a')];
  const tapped = e => e.type === 'focus' && !e.target.matches(':focus-visible'); // a tap leaves focus behind, only the keyboard's counts
  els.forEach(el => {
    const a = el.firstElementChild;
    const on = e => { if (!tapped(e)) show(el); }, off = () => hide(el);
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
    a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
  });
  links.forEach(link => {
    for (const [event, on] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) {
      link.addEventListener(event, e => {
        const el = byId.get(link.hash.slice(1));
        if (!el || tapped(e)) return;
        el.classList.toggle('lift', on);
        on ? show(el) : hide(el);
      });
    }
  });

  // Googly eyes follow the pointer: Weird Beans on the shelf, and whoever is in the empty slot at the end.
  const newest = es => es[es.length - 1].isIntersecting; // a busy device can hand over several answers at once
  const gap = document.getElementById('gap'); // missing if the browser still holds a page from before the slot existed
  if (gap) new IntersectionObserver(es => gap.classList.toggle('awake', newest(es)), { threshold: .6 }).observe(gap);
  if (matchMedia('(hover: hover)').matches) for (const [eyes, area] of [[document.getElementById('eyes'), '.top'], [gap?.firstElementChild, '.end']]) if (eyes) document.querySelector(area).addEventListener('pointermove', e => {
    if (reduce) return;
    const r = eyes.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2;
    const d = Math.hypot(dx, dy) || 1, reach = Math.min(1, d / 90) * 48;
    eyes.style.setProperty('--ex', `${dx / d * reach}%`); eyes.style.setProperty('--ey', `${dy / d * reach}%`);
  }, { passive: true });

  // Pocket shelf: on while the projects are, with the current one raised.
  const mini = document.getElementById('mini');
  const jumps = new Map([...mini.children].map(a => [a.hash.slice(1), a]));
  const seen = new Set();
  new IntersectionObserver(es => mini.classList.toggle('on', newest(es)), { rootMargin: '-45% 0px -45% 0px' }).observe(document.getElementById('projects'));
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

  // The bestiary only loads a movie when it can play on screen.
  const bestiary = document.querySelector('.bestiary');
  if (bestiary) {
    const video = bestiary.querySelector('video');
    const toggle = bestiary.querySelector('.motion');
    const buttons = [...bestiary.querySelectorAll('[data-beast]')];
    let chosen = buttons[0], visible = false, animate = !reduce && !navigator.connection?.saveData;
    const update = () => {
      toggle.classList.toggle('playing', !video.paused);
      toggle.setAttribute('aria-label', video.paused ? 'Play creature animation' : 'Pause creature animation');
    };
    function play() {
      if (!animate || !visible || document.hidden) return video.pause();
      if (!video.hasAttribute('src')) video.src = 'shots/sherwood/' + chosen.dataset.beast + '.mp4';
      video.play().catch(update);
    }
    for (const button of buttons) button.addEventListener('click', () => {
      if (button === chosen) return;
      chosen.setAttribute('aria-pressed', 'false');
      chosen = button;
      chosen.setAttribute('aria-pressed', 'true');
      const name = chosen.getAttribute('aria-label');
      bestiary.querySelector('figcaption b').textContent = name;
      video.setAttribute('aria-label', name);
      video.poster = chosen.querySelector('img').src;
      video.removeAttribute('src');
      video.load();
      play();
    });
    video.addEventListener('playing', update);
    video.addEventListener('pause', update);
    toggle.addEventListener('click', () => { animate = video.paused; play(); });
    motion.addEventListener?.('change', event => { if (event.matches) { animate = false; play(); } });
    document.addEventListener('visibilitychange', play);
    new IntersectionObserver(entries => { visible = newest(entries); play(); }).observe(video);
    toggle.hidden = bestiary.querySelector('.creatures').hidden = false;
  }

  // The Dominic Domino film plays while it's on screen, and can be paused.
  const film = document.getElementById('domvid'), stop = document.getElementById('domplay');
  let wants = !reduce && !navigator.connection?.saveData; // on data saver the film waits for a tap
  const still = () => film.paused || !!film.error; // Firefox calls a film that failed to load "playing"
  const sync = () => {
    stop.textContent = still() ? 'Play' : 'Pause';
    stop.setAttribute('aria-label', `${stop.textContent} the Dominic Domino film`);
  };
  // Three sizes, each as AV1 (about half the bytes) for devices whose hardware plays it, and H.264 for the rest.
  const size = innerWidth < 700 || navigator.connection?.saveData ? '-sm' : innerWidth * devicePixelRatio > 1500 ? '-lg' : '';
  const [width, height] = { '-sm': [854, 480], '': [1280, 720], '-lg': [1920, 1080] }[size];
  const light = navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.09M.08"', width, height, bitrate: 2e6, framerate: 60 } })
    .then(i => i.supported && i.smooth && i.powerEfficient, () => false) ?? Promise.resolve(false);
  // Named right away, or screen readers announce it as broken. preload="none" keeps it from downloading until it plays.
  const ready = light.then(av1 => { film.src = `shots/dominic${size}${av1 ? '-av1' : ''}.mp4`; });
  stop.hidden = false; film.controls = false; sync(); // without this script the browser's own controls stay
  const start = () => { if (film.error) film.load(); film.play().catch(() => {}); }; // after a dropped connection, try again
  film.addEventListener('play', sync); film.addEventListener('pause', sync);
  stop.addEventListener('click', async () => { wants = still(); await ready; wants ? start() : film.pause(); });
  let near = false;
  new IntersectionObserver(async es => {
    near = newest(es);
    if (!near) film.pause();
    else if (wants) { await ready; if (near && wants) start(); }
  }, { rootMargin: '200px 0px' }).observe(film);
  film.addEventListener('error', () => { // the light one didn't play after all
    if (!film.src.includes('-av1')) return sync();
    film.src = film.src.replace('-av1', '');
    if (near && wants) start();
  });

  let hush = () => {}; // whatever is playing sound stops when something else starts

  // 8 Bar Club plays on request. Keep the button in sync with the native video controls.
  const club = document.getElementById('clubvid');
  if (club) {
    const button = document.querySelector('[aria-controls="clubvid"]');
    const quiet = () => club.pause();
    const playLabel = button.textContent;
    button.hidden = false;
    button.addEventListener('click', () => {
      if (!club.paused) return quiet();
      club.scrollIntoView({ block: 'nearest' });
      club.play().catch(() => club.focus());
    });
    club.addEventListener('play', () => {
      if (hush !== quiet) hush();
      hush = quiet;
      button.textContent = 'Pause demo';
    });
    club.addEventListener('pause', () => { button.textContent = playLabel; });
    new IntersectionObserver(es => { if (!newest(es)) quiet(); }).observe(club);
    document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  }

  // Hear Ears: the same mix before and after, always running side by side, so flipping between them is instant. Nothing loads until someone presses.
  const hear = document.getElementById('hear'), Sound = window.AudioContext;
  if (hear && Sound) {
    const LOOP = 16, LOUD = .7; // eight bars at 120 bpm; and the clips are mastered hot for a web page
    const play = hear.querySelector('.play'), mixes = [...hear.querySelectorAll('[data-mix]')], note = hear.querySelector('p'), says = note.textContent;
    const session = type => { if (navigator.audioSession) navigator.audioSession.type = type; }; // or an iPhone's silent switch mutes it
    let sound, gains, tracks, spec, head, loading, on = false, side = 0, running = null, from = 0, began = 0;
    const where = () => running ? (from + Math.max(0, sound.currentTime - began)) % LOOP : from;
    const fade = (level, secs) => gains.forEach((g, i) => {
      g.gain.cancelScheduledValues(sound.currentTime);
      g.gain.setTargetAtTime(i === side ? level : 0, sound.currentTime, secs / 4);
    });
    function show() {
      play.classList.toggle('on', on); play.classList.toggle('wait', on && !running);
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
      mixes.forEach((b, i) => b.setAttribute('aria-pressed', i === side));
      spec?.classList.toggle('on', !!running); spec?.classList.toggle('b', side === 1);
    }
    function sweep() {
      if (!running) return;
      head.style.transform = `translateX(${(where() / LOOP * 100).toFixed(2)}%)`;
      requestAnimationFrame(sweep);
    }
    function halt() {
      on = false;
      if (running) {
        from = where(); fade(0, .12);
        running.forEach(s => s.stop(sound.currentTime + .15)); running = null;
      }
      setTimeout(() => { if (!on) { sound.suspend(); session('auto'); } }, 400); // silent and idle until the next press
      show();
    }
    async function load() {
      const files = await Promise.all(mixes.map(b => fetch(`${b.dataset.mix}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject())));
      tracks = await Promise.all(files.map(f => sound.decodeAudioData(f)));
    }
    async function turn(want) {
      if (!want) return halt();
      if (!on) hush();
      on = true; hush = halt;
      if (!sound) { // made on the first press, because browsers only allow sound from one
        sound = new Sound();
        gains = mixes.map(() => { const g = sound.createGain(); g.gain.value = 0; g.connect(sound.destination); return g; });
        spec = document.createElement('span'); spec.className = 'spec'; spec.setAttribute('aria-hidden', 'true');
        for (const b of mixes) spec.append(Object.assign(new Image(), { src: `${b.dataset.mix}.webp`, alt: '' }));
        head = document.createElement('i'); spec.append(head, Object.assign(document.createElement('small'), { textContent: 'What your agent sees' }));
        document.querySelector('#ears .shot').append(spec);
      }
      session('playback'); sound.resume(); show();
      try { await (loading = loading || load()); } catch {
        loading = null; halt();
        note.textContent = 'The clip didn\u2019t load. Press play to try again.';
        return;
      }
      if (!on || running) return;
      if (note.textContent !== says) note.textContent = says;
      began = sound.currentTime + .03;
      running = tracks.map((buffer, i) => {
        const s = sound.createBufferSource();
        s.buffer = buffer; s.loop = true; s.loopEnd = LOOP;
        s.connect(gains[i]); s.start(began, from);
        return s;
      });
      fade(LOUD, .06); show(); sweep();
    }
    play.addEventListener('click', () => turn(!on));
    mixes.forEach((b, i) => b.addEventListener('click', () => { side = i; if (on && running) { fade(LOUD, .03); show(); } else turn(true); }));
    // It stops when its section leaves the screen or the tab is hidden: no music without a visible pause button.
    new IntersectionObserver(es => { if (on && !newest(es)) turn(false); }).observe(document.getElementById('ears'));
    document.addEventListener('visibilitychange', () => { if (on && document.hidden) turn(false); });
    hear.hidden = false;
  }

  // Hear Songbird: press a sleeve and its chorus plays, with the sleeve and the day behind it shown over the picture.
  const crate = document.getElementById('crate');
  if (crate) {
    const sleeves = [...crate.querySelectorAll('button')], note = crate.querySelector('p'), says = note.textContent, tune = new Audio();
    const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
    let now, bar, current = null;
    const mark = () => {
      sleeves.forEach(b => b.setAttribute('aria-pressed', b === current && !tune.paused));
      now?.classList.toggle('on', !!current && !tune.paused);
    };
    const quiet = () => tune.pause();
    sleeves.forEach(b => b.addEventListener('click', () => {
      if (b === current && !tune.paused) return quiet();
      hush(); hush = quiet;
      if (b !== current) {
        current = b;
        const { single, title, genre, day } = b.dataset, words = make('span');
        if (!now) { now = make('span'); now.className = 'now'; now.setAttribute('aria-hidden', 'true'); document.querySelector('#songbird .shot').append(now); }
        words.append(make('b', title), make('em', genre), make('small', day));
        now.replaceChildren(Object.assign(new Image(), { src: `${single}.webp`, alt: '' }), words, bar = make('i'));
        tune.src = `${single}.mp3`;
        if (window.MediaMetadata && navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Songbird', artwork: [{ src: `${single}.webp`, sizes: '720x720', type: 'image/webp' }] }); // for the phone's own media card
      }
      note.textContent = says;
      tune.play().catch(e => { if (e.name === 'AbortError') return; current = null; note.textContent = 'That one didn\u2019t load. Press it to try again.'; mark(); });
      mark();
    }));
    for (const ev of ['play', 'pause', 'ended']) tune.addEventListener(ev, mark);
    tune.addEventListener('timeupdate', () => { bar.style.transform = `scaleX(${tune.currentTime / tune.duration || 0})`; });
    new IntersectionObserver(es => { if (!newest(es)) quiet(); }).observe(document.getElementById('songbird'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
    crate.hidden = false;
  }

  // Someone who asks for less motion while the page is open gets it at once: the film stops, and spines jump to where they were going.
  motion.addEventListener?.('change', e => {
    reduce = e.matches;
    if (!reduce) return;
    wants = false; film.pause();
    document.querySelector('[data-clip] video')?.pause();
    if (raf) { cancelAnimationFrame(raf); raf = 0; settle(); rest(); }
  });

  // The Dice Kings battle is thrown each time it comes into view. The clip lies over the picture only while it plays, and ends on that same picture.
  const battle = document.querySelector('[data-clip]');
  if (battle && !reduce && !navigator.connection?.saveData) {
    const clip = document.createElement('video');
    for (const [k, v] of [['muted', ''], ['playsinline', ''], ['preload', 'none'], ['aria-hidden', 'true'], ['tabindex', '-1']]) clip.setAttribute(k, v);
    clip.muted = true;
    const cover = on => clip.classList.toggle('on', on);
    // "playing" can come before there is a frame to show, so wait for the frame itself, or failing that for the clock to move.
    clip.addEventListener('playing', () => clip.requestVideoFrameCallback?.(() => cover(!clip.paused)));
    clip.addEventListener('timeupdate', () => { if (clip.currentTime > 0) cover(!clip.paused); });
    for (const ev of ['pause', 'error']) clip.addEventListener(ev, () => cover(false));
    battle.append(clip);
    // Fetched whole, a screen early, so a slow line never freezes the dice in mid-air. If it fails, the next look tries again.
    let asked = false, inView = false, thrown = false;
    const roll = () => { if (inView && clip.src && !thrown && !reduce) { thrown = true; clip.currentTime = 0; clip.play().catch(() => {}); } };
    const load = () => {
      if (asked) return;
      asked = true;
      fetch(battle.dataset.clip, { priority: 'low' }).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { clip.src = URL.createObjectURL(b); roll(); }).catch(() => { asked = false; });
    };
    new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) load(); }, { rootMargin: '100% 0px' }).observe(battle);
    new IntersectionObserver(es => {
      const e = es[es.length - 1];
      inView = e.intersectionRatio >= .6;
      if (!e.isIntersecting) { thrown = false; clip.pause(); cover(false); }
      roll();
    }, { threshold: [0, .6] }).observe(battle);
  }
})();
