"""Builds the long-form reading pages under worth-sharing/.

  python tools/build_pages.py

- End Poem: from tools/src/end-poem.txt (Minecraft's texts/end.txt, public domain under CC0).
- Counter-Strike Is a Martial Art: from the flagship script in the YouTube folder of your home folder.
  Everything from "# PRODUCTION NOTES" on, and the delivery notes before COLD OPEN, are left out.
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = Path.home() / "YouTube/the-way-of-the-intercepting-fist_script.md"

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="zootzootzoot">
<meta property="og:url" content="https://zootzootzoot.github.io/worth-sharing/{slug}/">
<meta property="og:image" content="https://zootzootzoot.github.io/assets/og-{slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{title}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://zootzootzoot.github.io/worth-sharing/{slug}/">
<meta name="theme-color" content="#0d0d0e">
<link rel="icon" href="../../assets/icon-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="../../favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="../../assets/icon-180.png">
<script>/* If Google's font service hasn't answered after 2 seconds, stop waiting and show the page. The fonts still slot in when they come. */
(()=>{{const got=new Set;for(const t of['load','error'])document.addEventListener(t,e=>got.add(e.target),true);
setTimeout(()=>{{document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis"]').forEach(l=>{{if(got.has(l))return;l.remove();
fetch(l.href).then(r=>r.ok?r.text():'').then(t=>{{const s=document.createElement('style');s.textContent=t;document.head.append(s)}}).catch(()=>{{}})}});
document.body?.offsetHeight/* Firefox only draws now if asked to measure */}},2000)}})()</script>
<!-- Chrome and Edge: fetch a page's HTML while the pointer rests on its link, or a finger is still down on it -->
<script type="speculationrules">{{"prefetch":[{{"where":{{"and":[{{"href_matches":"/*"}},{{"not":{{"selector_matches":"[href^='#']"}}}}]}},"eagerness":"moderate"}}]}}</script>
<script>/* A click while one page is still turning into the next lands on nothing. Finish the turn, then click what is under the pointer. */
addEventListener('pagereveal',({{viewTransition:t}})=>{{if(!t)return;const on=e=>{{if(e.target!==document.documentElement||e.ctrlKey||e.metaKey||e.shiftKey)return;
t.skipTransition();t.finished.then(()=>document.elementFromPoint(e.clientX,e.clientY)?.closest('a,button')?.click())}};
addEventListener('click',on);t.finished.finally(()=>setTimeout(()=>removeEventListener('click',on),500))}})</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300..800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/read.css">
<style>
@media (prefers-reduced-motion:no-preference){{@supports not (font:-apple-system-body){{@view-transition{{navigation:auto}}}}}} /* fade between pages, except in Safari, where nobody has seen it run yet. In the page, not in read.css: Chrome can miss it there */{css}</style>
</head>
<body>
<header class="bar">
  <a class="mark" translate="no" href="../../">zootzootzoot</a>
  <nav aria-label="Site">
    <a href="../../#work">Work</a>
    <a href="../">Worth sharing</a>
  </nav>
</header>
"""

FOOT = """
<footer class="foot"><a href="../../">zootzootzoot</a><a href="../">Back to Worth sharing</a></footer>
{script}
</body>
</html>
"""


def curly(s: str) -> str:
    """Typewriter quotes to real ones."""
    s = re.sub(r"(^|[\s(\[\u2014*])\"", "\\1\u201c", s).replace('"', "\u201d")
    return re.sub(r"(^|[\s(\[\u2014\u201c*])'", "\\1\u2018", s).replace("'", "\u2019")


def inline_md(s: str) -> str:
    s = html.escape(curly(s), quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)
    return s


# ---------------------------------------------------------------- End Poem
def end_poem() -> str:
    lines = (ROOT / "tools/src/end-poem.txt").read_text(encoding="utf-8").splitlines()
    out = []
    for line in lines:
        if not line.strip():
            continue
        voice = "v3" if line.startswith("§3") else "v2"
        body = line[2:] if line[:1] == "§" else line
        body = html.escape(curly(body), quote=False)
        body = body.replace("PLAYERNAME", '<span class="pn" translate="no">Player</span>')
        # The game swaps this token for 3-6 scrambled white glyphs.
        body = re.sub(r"§f§k§a§b§[0-9a-f]", '<span class="scr" translate="no" role="img" aria-label="scrambled word">xxxx</span>', body)
        body = re.sub(r"§[0-9a-fk-or]", "", body)
        out.append(f'<p class="{voice}">{body}</p>')

    css = """
body{background:#000}
.read-head h1{font-family:var(--serif);font-weight:400;letter-spacing:-.02em;font-size:clamp(4rem,12vw,9.25rem)}
.namer{display:flex;align-items:center;gap:14px;margin-top:36px;flex-wrap:wrap}
.namer label{color:var(--mute)}
.namer input{background:transparent;border:0;border-bottom:2px solid rgba(255,255,255,.45);color:#fff;font:inherit;font-size:1.125rem;min-height:44px;padding:6px 2px;width:220px;border-radius:0}
.namer input:focus{border-bottom-color:#36c6c6}
.namer input::placeholder{color:#8f9a9a}
.legend{display:flex;gap:22px;margin-top:22px;color:var(--mute)}
.legend span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;background:currentColor}
.legend .a{color:#36c6c6}.legend .b{color:#4fd14f}
.poem{padding:20px 0 120px}
.poem p{text-wrap:pretty;font-family:var(--serif);font-size:clamp(1.3125rem,2.2vw,1.5625rem);line-height:1.5;margin-bottom:1.05em}
.poem .v3{color:#36c6c6}
.poem .v2{color:#4fd14f;padding-left:clamp(1.25rem,3vw,2.25rem)} /* set in like dialogue: on a warm night-time screen the two colours look the same */
.poem .pn{overflow-wrap:anywhere;color:#fff}
.poem .scr{color:#fff;font-family:var(--mono);font-size:.85em;letter-spacing:.05em}
.poem p:last-child{font-size:clamp(2.5rem,6vw,4.5rem);margin-top:1.2em;line-height:1}
@page{margin:20mm 26mm}
@media print{.poem .v3{color:#0b6464}.poem .v2{color:#1d6b1d}.poem .pn,.poem .scr{color:#000}.legend .a{color:#0b6464}.legend .b{color:#1d6b1d}.poem p{font-size:13pt}}
/* where the two colours can't be told apart (high contrast, a black-and-white printer), the second voice gets a bar */
@media print,(forced-colors:active),(prefers-contrast:more){
  .poem .v2{border-left:3px solid;padding-left:1em}
  .legend .a::before{display:none}
  .legend .b::before{width:3px;height:1em;border-radius:0;border-left:3px solid;vertical-align:-.15em}
}
"""
    script = """<script>
(() => {
  const input = document.getElementById('pn');
  const set = v => document.querySelectorAll('.pn').forEach(s => s.textContent = v || 'Player');
  // Some browsers refuse saved data. The name still works then, it just isn't remembered.
  let saved = '';
  try { saved = localStorage.getItem('endpoem-name') || ''; } catch {}
  input.value = saved; set(saved);
  input.addEventListener('input', () => { set(input.value.trim()); try { localStorage.setItem('endpoem-name', input.value.trim()); } catch {} });
  const glyphs = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@';
  const scr = [...document.querySelectorAll('.scr')].map(s => ({ s, n: 3 + Math.floor(Math.random() * 4) }));
  const roll = () => scr.forEach(o => { let t = ''; for (let i = 0; i < o.n; i++) t += glyphs[Math.floor(Math.random() * glyphs.length)]; o.s.textContent = t; });
  roll();
  // They scramble while the page is moving and hold still soon after it stops, so nobody has to read next to a flicker.
  const motion = matchMedia('(prefers-reduced-motion: reduce)'), seen = new Set();
  let until = 0, timer = 0;
  const tick = () => {
    if (seen.size && !motion.matches && performance.now() < until) return roll();
    clearInterval(timer); timer = 0;
  };
  const wake = () => { until = performance.now() + 4000; if (!timer && seen.size && !motion.matches) timer = setInterval(tick, 70); };
  const eye = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); wake(); });
  scr.forEach(o => eye.observe(o.s.closest('p') || o.s));
  addEventListener('scroll', wake, { passive: true });
})();
</script>"""
    body = f"""
<main class="read">
  <div class="read-head">
    <h1>End Poem</h1>
    <p class="by">Poem by Julian Gough, written for Minecraft, 2011</p>
    <p class="note">The conversation that scrolls past when you beat Minecraft. Two voices, talking about the player. <a href="https://en.wikipedia.org/wiki/End_Poem">The story behind it</a></p>
    <noscript><style>.namer{{display:none}}</style></noscript><div class="namer"><label for="pn">Your name</label><input id="pn" placeholder="Player" maxlength="24" autocomplete="off" spellcheck="false"></div>
    <div class="legend"><span class="a">First voice</span><span class="b">Second voice</span></div>
  </div>
  <div class="poem">
{chr(10).join(out)}
  </div>
</main>"""
    return HEAD.format(slug="end-poem", title="End Poem · Julian Gough", desc="The Minecraft End Poem by Julian Gough, in full. Public domain.", css=css) + body + FOOT.format(script=script)


# ---------------------------------------------------------------- CS script
def cs_script() -> str:
    md = SCRIPT.read_text(encoding="utf-8")
    md = md.split("# PRODUCTION NOTES")[0]
    md = md[md.index("## COLD OPEN"):]
    parts = []
    chapters = []
    para = []

    def flush():
        if para:
            parts.append(f"<p>{inline_md(' '.join(para))}</p>")
            para.clear()

    for raw in md.splitlines():
        line = raw.strip()
        if not line or line == "---":
            flush()
            continue
        if line.startswith("## "):
            flush()
            title = line[3:].strip()
            m = re.match(r"^([IVX]+)\.\s+(.*)$", title)
            if m:
                num, name = m.group(1), inline_md(m.group(2).title())
                slug = re.sub(r"[^a-z]+", "-", m.group(2).lower()).strip("-")
                chapters.append(f'<li><a href="#{slug}"><span class="num">{num}</span> {name}</a></li>')
                parts.append(f'<h2 id="{slug}"><span class="num">{num}</span>{name}</h2>')
            else:
                parts.append(f'<h2>{inline_md(title.title())}</h2>')
            continue
        if line.startswith("`[") and line.endswith("]`"):
            flush()
            parts.append(f'<p class="dir">{html.escape(curly(line[2:-2]))}</p>')
            continue
        para.append(line)
    flush()
    # The last spoken line gets the big finish (the direction after it stays small).
    last = max(i for i, p in enumerate(parts) if p.startswith("<p>"))
    parts[last] = parts[last].replace("<p>", '<p class="fin">', 1)
    minutes = round(len(re.sub(r"<[^>]+>", " ", " ".join(parts)).split()) / 230)

    css = """
body{background:radial-gradient(90vw 70vw at 50% -10%,rgba(232,176,74,.16),transparent 60%),#0a0a0b;background-attachment:fixed}
.read-head h1{text-transform:none}
.hanzi{font-size:clamp(1.75rem,4vw,2.5rem);letter-spacing:.4em;color:rgba(242,237,227,.22);margin-bottom:20px;font-weight:300}
@page{margin:20mm 26mm}
.script{padding-bottom:120px}
.script h2{display:flex;align-items:baseline;gap:18px;font-size:min(11vw,clamp(1.75rem,3.6vw,2.5rem));font-weight:800;letter-spacing:-.03em;line-height:1.1;margin:2.4em 0 .9em}
.script h2 .num{color:#e8b04a;min-width:1.6em}
.script h2{scroll-margin-top:28px}
.nb{white-space:nowrap}
.chapters{list-style:none;display:flex;flex-wrap:wrap;gap:0 22px;margin:26px 0 0;padding:0;font-size:1rem;font-weight:500}
.chapters a{display:inline-block;padding:7px 0;color:var(--cream);text-decoration:underline transparent;text-underline-offset:5px;transition:text-decoration-color .2s}
.chapters a:hover{text-decoration-color:#e8b04a}
.chapters .num{color:#e8b04a;font-weight:700}
@media print{.chapters{display:none}}
.script p{text-wrap:pretty;font-family:var(--serif);font-size:clamp(1.3125rem,2.1vw,1.5rem);line-height:1.55;margin-bottom:1em}
.script p strong{font-weight:400;color:#fff;background:linear-gradient(transparent 62%,rgba(232,176,74,.35) 62%)}
.script .dir{font-family:var(--mono);font-size:.875rem;line-height:1.7;color:var(--mute);margin:1.8em 0;padding-left:2.4em}
@media print{.script h2 .num,.hanzi{color:#000}.script p strong{color:#000;background:none;font-weight:700}.script p{font-size:12pt}.script .dir{font-size:9pt}}
.script .fin{font-family:var(--display);font-weight:800;font-size:min(18vw,clamp(2.75rem,7vw,5rem));letter-spacing:-.04em;line-height:1;margin-top:1em}
"""
    body = f"""
<main class="read">
  <div class="read-head">
    <div class="hanzi" aria-hidden="true" lang="zh-Hant" translate="no">截拳道</div>
    <h1>Counter-Strike Is a Martial Art</h1>
    <p class="by">Video script. A monologue, by zootzootzoot. {minutes}&nbsp;min read</p>
    <p class="note">Bruce Lee called his art Jeet Kune Do: the way of the intercepting fist. Put that in two English words. This is the script for a video about the game, effort, cheating, and a <span class="nb">35-year-old</span> who proved all of it. Lines in the margin are what you’d see on screen.</p>
    <nav aria-label="Chapters"><ol class="chapters">{"".join(chapters)}</ol></nav>
  </div>
  <article class="script">
{chr(10).join(parts)}
  </article>
</main>"""
    return HEAD.format(slug="counter-strike-is-a-martial-art", title="Counter-Strike Is a Martial Art", desc="Bruce Lee named his martial art the way of the intercepting fist. Put that in two English words.", css=css) + body + FOOT.format(script="")


def write(rel: str, text: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    print("wrote", rel, len(text))


if __name__ == "__main__":
    write("worth-sharing/end-poem/index.html", end_poem())
    write("worth-sharing/counter-strike-is-a-martial-art/index.html", cs_script())
