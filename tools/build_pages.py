"""Builds the long-form reading pages under worth-sharing/.

  python tools/build_pages.py

- End Poem: from tools/src/end-poem.txt (Minecraft's texts/end.txt, public domain under CC0).
- Counter-Strike Is a Martial Art: from the flagship script in C:/Users/corex/YouTube.
  Everything from "# PRODUCTION NOTES" on, and the delivery notes before COLD OPEN, are left out.
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = Path(r"C:/Users/corex/YouTube/the-way-of-the-intercepting-fist_script.md")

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
<meta property="og:url" content="https://zootzootzoot.github.io/worth-sharing/{slug}/">
<meta property="og:image" content="https://zootzootzoot.github.io/assets/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://zootzootzoot.github.io/worth-sharing/{slug}/">
<meta name="theme-color" content="#0d0d0e">
<link rel="icon" href="../../favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300..800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/read.css">
<style>{css}</style>
</head>
<body>
<header class="bar">
  <a class="mark" href="../../">zootzootzoot</a>
  <nav aria-label="Site">
    <a class="hide-s" href="../../#work">Work</a>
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


def inline_md(s: str) -> str:
    s = html.escape(s, quote=False)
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
        body = html.escape(body, quote=False)
        body = body.replace("PLAYERNAME", '<span class="pn">PLAYERNAME</span>')
        # The game swaps this token for 3-6 scrambled white glyphs.
        body = re.sub(r"§f§k§a§b§[0-9a-f]", '<span class="scr" aria-label="[scrambled]">xxxx</span>', body)
        body = re.sub(r"§[0-9a-fk-or]", "", body)
        out.append(f'<p class="{voice}">{body}</p>')

    css = """
body{background:#000}
.read-head h1{font-family:var(--serif);font-weight:400;letter-spacing:-.02em;font-size:clamp(64px,12vw,148px)}
.namer{display:flex;align-items:center;gap:14px;margin-top:36px;flex-wrap:wrap}
.namer label{color:var(--mute)}
.namer input{background:transparent;border:0;border-bottom:2px solid rgba(255,255,255,.45);color:#fff;font:inherit;font-size:18px;min-height:44px;padding:6px 2px;width:220px;outline:none;border-radius:0}
.namer input:focus{border-bottom-color:#36c6c6}
.namer input::placeholder{color:#8f9a9a}
.legend{display:flex;gap:22px;margin-top:22px;color:var(--mute)}
.legend span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;background:currentColor}
.legend .a{color:#36c6c6}.legend .b{color:#4fd14f}
.poem{padding:20px 0 120px}
.poem p{font-family:var(--serif);font-size:clamp(21px,2.2vw,25px);line-height:1.5;margin-bottom:1.05em}
.poem .v3{color:#36c6c6}
.poem .v2{color:#4fd14f}
.poem .pn{color:#fff}
.poem .scr{color:#fff;font-family:var(--mono);font-size:.85em;letter-spacing:.05em}
.poem p:last-child{font-size:clamp(40px,6vw,72px);margin-top:1.2em;line-height:1}
"""
    script = """<script>
(() => {
  const input = document.getElementById('pn');
  const set = v => document.querySelectorAll('.pn').forEach(s => s.textContent = v || 'Player');
  const saved = localStorage.getItem('endpoem-name') || '';
  input.value = saved; set(saved);
  input.addEventListener('input', () => { set(input.value.trim()); localStorage.setItem('endpoem-name', input.value.trim()); });
  const glyphs = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@';
  const scr = [...document.querySelectorAll('.scr')].map(s => ({ s, n: 3 + Math.floor(Math.random() * 4) }));
  const roll = () => scr.forEach(o => { let t = ''; for (let i = 0; i < o.n; i++) t += glyphs[Math.floor(Math.random() * glyphs.length)]; o.s.textContent = t; });
  roll();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(roll, 70);
})();
</script>"""
    body = f"""
<main class="read">
  <div class="read-head">
    <h1>End Poem</h1>
    <p class="by">Poem by Julian Gough, written for Minecraft, 2011</p>
    <p class="note">The conversation that scrolls past when you beat Minecraft. Two voices, talking about the player. <a href="https://en.wikipedia.org/wiki/End_Poem">The story behind it</a></p>
    <div class="namer"><label for="pn">Your name</label><input id="pn" placeholder="Player" maxlength="24" autocomplete="off" spellcheck="false"></div>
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
                parts.append(f'<h2><span class="num">{m.group(1)}</span>{inline_md(m.group(2).title())}</h2>')
            else:
                parts.append(f'<h2>{inline_md(title.title())}</h2>')
            continue
        if line.startswith("`[") and line.endswith("]`"):
            flush()
            parts.append(f'<p class="dir">{html.escape(line[2:-2])}</p>')
            continue
        para.append(line)
    flush()

    css = """
body{background:radial-gradient(90vw 70vw at 50% -10%,rgba(232,176,74,.16),transparent 60%),#0a0a0b;background-attachment:fixed}
.read-head h1{text-transform:none}
.hanzi{font-size:clamp(28px,4vw,40px);letter-spacing:.4em;color:rgba(242,237,227,.22);margin-bottom:20px;font-weight:300}
.script{padding-bottom:120px}
.script h2{display:flex;align-items:baseline;gap:18px;font-size:clamp(28px,3.6vw,40px);font-weight:800;letter-spacing:-.03em;line-height:1.1;margin:2.4em 0 .9em}
.script h2 .num{color:#e8b04a;min-width:1.6em}
.script p{font-family:var(--serif);font-size:clamp(21px,2.1vw,24px);line-height:1.55;margin-bottom:1em}
.script p strong{font-weight:400;color:#fff;background:linear-gradient(transparent 62%,rgba(232,176,74,.35) 62%)}
.script .dir{font-family:var(--mono);font-size:14px;line-height:1.7;color:var(--mute);margin:1.8em 0;padding-left:2.4em}
.script > p:last-of-type{font-family:var(--display);font-weight:800;font-size:clamp(44px,7vw,80px);letter-spacing:-.04em;line-height:1;margin-top:1em}
"""
    body = f"""
<main class="read">
  <div class="read-head">
    <div class="hanzi" aria-hidden="true">截拳道</div>
    <h1>Counter-Strike Is a Martial Art</h1>
    <p class="by">Video script. A monologue, by zootzootzoot</p>
    <p class="note">Bruce Lee called his art Jeet Kune Do: the way of the intercepting fist. Put that in two English words. This is the script for a video about the game, effort, cheating, and a 35-year-old who proved all of it. Lines in the margin are what you'd see on screen.</p>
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
