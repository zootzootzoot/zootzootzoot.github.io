const sound = document.querySelector('#sound');
const soundEnd = document.querySelector('#sound-end');
const wind = document.querySelector('#wind');
const menu = document.querySelector('#menu');
const mast = document.querySelector('.mast');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  mast.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', e => {
  const open = !mast.classList.contains('open');
  setMenu(open);
  if (open && e.detail === 0) mast.querySelector('nav a').focus();
});
mast.addEventListener('focusout', e => {
  if (e.relatedTarget && !mast.contains(e.relatedTarget)) setMenu(false);
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mast.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

function drawSound() {
  sound.setAttribute('aria-pressed', String(!wind.paused));
  sound.lastElementChild.textContent = wind.paused ? 'Sound off' : 'Sound on';
  soundEnd.textContent = sound.lastElementChild.textContent;
  soundEnd.setAttribute('aria-pressed', String(!wind.paused));
}
wind.addEventListener('play', drawSound);
wind.addEventListener('pause', drawSound);
soundEnd.addEventListener('click', () => sound.click());
sound.addEventListener('click', async () => {
  if (!wind.paused) return wind.pause();
  try {
    await wind.play();
  } catch {
    drawSound();
    sound.lastElementChild.textContent = 'Retry sound';
    soundEnd.textContent = 'Retry sound';
  }
});
const title = document.querySelector('h1');
function parallax() {
  if (window.scrollY < innerHeight * 1.4) {
    const distance = innerHeight * .027 * Math.tanh(window.scrollY / innerHeight * 4);
    title.style.setProperty('--drift', (motion.matches ? 0 : distance) + 'px');
  }
}
window.addEventListener('scroll', parallax, {passive:true});
motion.addEventListener('change', parallax);
parallax();

const moments = [...document.querySelectorAll('#moments article')];
const stops = [...document.querySelectorAll('.route button')];
const next = document.querySelector('#next');
const progress = document.querySelector('#progress');
let current = 0;
function showMoment(index) {
  current = index;
  moments.forEach((el, i) => el.hidden = i !== current);
  stops.forEach((el, i) => {
    el.setAttribute('aria-pressed', String(i === current));
    el.classList.toggle('passed', i < current);
  });
  next.textContent = current === moments.length - 1 ? 'Start again' : 'Next moment';
  progress.style.clipPath = 'inset(0 ' + (92 - current * 21) + '% 0 0)';
}
stops.forEach((btn, i) => btn.addEventListener('click', () => showMoment(i)));
next.addEventListener('click', () => showMoment((current + 1) % moments.length));
showMoment(0);

// The same sheet positions supply the desktop print and the inline mobile art.
const entries = [...document.querySelectorAll('.entries details')];
const illustration = document.querySelector('.print');
let selection = 0;
entries.forEach((item, i) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    selection = i;
    entries.forEach(other => { if (other !== item) other.open = false; });
    const theme = getComputedStyle(item);
    for (const name of ['--sheet', '--position']) illustration.style.setProperty(name, theme.getPropertyValue(name));
    if (!motion.matches) illustration.animate([{opacity:.35, transform:'translateY(7px)'}, {opacity:1,transform:'none'}], {duration:320,easing:'ease-out'});
    const bounds = item.getBoundingClientRect();
    if (item.matches(':focus-within') && (bounds.top < 0 || bounds.bottom > innerHeight))
      item.scrollIntoView({block:'start'});
  });
});

// One draft per topic, in memory only. The wallpaper is drawn on-device.
const drafts = [
  ['I get home tonight', 'leave my phone by the door and play guitar for five minutes.'],
  ['I sit down to work', 'put a glass of water where my vape usually sits.'],
  ['I start my last match', 'tell the group I’m signing off when it ends.'],
  ['I get home from work', 'keep my shoes on and call a friend for a walk.'],
  ['we plan our next night out', 'suggest meeting for breakfast on Saturday.'],
  ['I start getting ready for bed', 'leave my phone charging in the kitchen.'],
  ['I feel like hiding after a hard day', 'text someone I trust and ask for company.'],
  ['a post makes me want to buy new gear', 'put on the shoes I have and go outside.'],
  ['', '']
];
const dialog = document.querySelector('#plan');
const preset = document.querySelector('#preset');
const when = document.querySelector('#when');
const action = document.querySelector('#action');
const form = dialog.querySelector('form');
const message = document.querySelector('#message');
const canvas = document.querySelector('#wallpaper');
const ctx = canvas.getContext('2d');
const ridge = new Image();
entries.forEach(item => preset.add(new Option(item.querySelector('summary').textContent)));
preset.add(new Option('Write my own'));
const tidy = field => field.value.trim().replace(/\s+/g,' ');

function linesFor(text, size) {
  ctx.font = '600 ' + size + 'px "DM Sans", sans-serif';
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (ctx.measureText(line + ' ' + word).width > 910 && line) {
      lines.push(line);
      line = '';
    }
    line += (line ? ' ' : '') + word;
    while (ctx.measureText(line).width > 910) {
      let part = '';
      for (const char of line) {
        if (ctx.measureText(part + char).width > 910) break;
        part += char;
      }
      lines.push(part);
      line = line.slice(part.length);
    }
  }
  return [...lines,line];
}

function renderPlan() {
  if (!ridge.naturalWidth) return;
  ctx.fillStyle = '#090908';
  ctx.fillRect(0,0,1080,2160);
  const width = 1530 * ridge.naturalWidth / ridge.naturalHeight;
  ctx.drawImage(ridge, 660 - .64 * width, 0, width, 1530);
  const shadow = ctx.createLinearGradient(0,875,0,1530);
  shadow.addColorStop(0,'#09090800');
  shadow.addColorStop(.53,'#090908e8');
  shadow.addColorStop(1,'#090908');
  ctx.fillStyle = shadow;
  ctx.fillRect(0,875,1080,660);
  let size = 82, first, second;
  do {
    size -= 2;
    first = linesFor(tidy(when) || '…', size);
    second = linesFor(tidy(action) || '…', size);
  } while ((first.length+second.length)*size*1.12 > 570 && size > 32);
  let y = 1240;
  for (const [label,lines] of [['WHEN',first],['I’LL',second]]) {
    ctx.font = '500 38px Plex, monospace';
    ctx.fillStyle = '#ff582e';
    ctx.fillText(label,82,y);
    ctx.font = '600 ' + size + 'px "DM Sans", sans-serif';
    ctx.fillStyle = '#faf9f4';
    for (const line of lines) {
      y += size*1.12;
      ctx.fillText(line,80,y);
    }
    y += 100;
  }
}
function loadDraft() {
  const draft = drafts[preset.selectedIndex];
  [when.value, action.value] = draft;
  for (const field of [when, action]) field.setCustomValidity('');
  message.textContent = '';
  renderPlan();
}
document.querySelector('#plan-open').addEventListener('click', () => {
  if (!ridge.src) {
    ridge.onload = renderPlan;
    ridge.src = 'media/ridge.webp';
    document.fonts.ready.then(renderPlan);
  }
  if (!dialog.dataset.visited || dialog.dataset.topic !== String(selection)) preset.selectedIndex = selection;
  dialog.dataset.visited = 'true';
  dialog.dataset.topic = selection;
  loadDraft();
  dialog.showModal();
  dialog.scrollTop = 0;
});
document.querySelector('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
preset.addEventListener('change', loadDraft);
for (const field of [when,action]) field.addEventListener('input', () => {
  drafts[preset.selectedIndex] = [when.value,action.value];
  field.setCustomValidity(tidy(field) ? '' : 'Add a few words here.');
  message.textContent = '';
  renderPlan();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await ridge.decode();
    renderPlan();
    const link = document.createElement('a');
    link.download = 'my-foothold.jpg';
    link.href = canvas.toDataURL('image/jpeg',.94);
    link.click();
    message.textContent = 'Wallpaper ready. Check your downloads.';
  } catch {
    message.textContent = 'Image unavailable. You can still copy your plan.';
  }
});
document.querySelector('#copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  const sentence = 'When ' + tidy(when).replace(/[,!.?]+$/, '') + ', I’ll ' + tidy(action);
  const text = /[.!?]$/.test(sentence) ? sentence : sentence + '.';
  try {
    await navigator.clipboard.writeText(text);
    message.textContent = 'Plan copied.';
  } catch {
    message.textContent = text;
    const range = document.createRange();
    range.selectNodeContents(message);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
});
