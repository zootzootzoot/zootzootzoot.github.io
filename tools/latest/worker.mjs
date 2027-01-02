import { DurableObject } from 'cloudflare:workers';

// Each repository has its own webhook secret, portfolio anchor and initial commit date.
export class Shelf extends DurableObject {
  async record(id, time) {
    const previous = await this.ctx.storage.get(id);
    if (!previous || time > previous) await this.ctx.storage.put(id, time);
  }

  async latest() {
    const dates = await this.ctx.storage.list();
    const projects = new Map();
    for (const [id, {project, date}] of Object.entries(JSON.parse(this.env.REPOS))) {
      const time = dates.get(id) || Date.parse(date);
      projects.set(project, Math.max(time, projects.get(project) || 0));
    }
    return [...projects.keys()].sort((a, b) => projects.get(b) - projects.get(a)).slice(0, 3);
  }
}

const empty = status => new Response(null, {status});
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const shelf = env.SHELF.getByName('projects');
    if (request.method === 'GET' && path === '/latest') {
      return Response.json(await shelf.latest(), {headers: {
        'Access-Control-Allow-Origin': 'https://zootzootzoot.github.io',
        'Cache-Control': 'public, max-age=60'
      }});
    }
    if (request.method !== 'POST' || path !== '/push') return empty(404);
    const sig = request.headers.get('X-Hub-Signature-256');
    if (!/^sha256=[0-9a-f]{64}$/.test(sig)) return empty(403);
    const body = await request.arrayBuffer();
    let event;
    try { event = JSON.parse(new TextDecoder().decode(body)); } catch { return empty(400); }
    const id = String(event?.repository?.id);
    const repo = JSON.parse(env.REPOS)[id];
    if (!repo?.secret) return empty(403);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(repo.secret),
      {name:'HMAC', hash:'SHA-256'}, false, ['verify']);
    const signature = Uint8Array.from(sig.slice(7).match(/../g), hex => parseInt(hex, 16));
    if (!await crypto.subtle.verify('HMAC', key, signature, body)) return empty(403);
    if (event.ref !== 'refs/heads/' + event.repository.default_branch || event.deleted) return empty(204);

    // Changes to the portfolio itself must never promote Undertow.
    const commit = repo.project === 'undertow'
      ? event.commits?.findLast(c => [c.added, c.modified, c.removed].some(paths =>
          paths?.some(file => file.startsWith('undertow/'))))
      : event.head_commit;
    const time = Date.parse(commit?.timestamp);
    if (Number.isFinite(time) && time > Date.parse(repo.date)) await shelf.record(id, time);
    return empty(204);
  }
};
