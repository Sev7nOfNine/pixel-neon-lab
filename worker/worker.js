// Pixel Neon Lab : the Worker behind pixelneonlab.com (Mel & Ada, 05/12/2026).
// The site itself is static files (env.ASSETS). Only /api/* runs here : the shared high scores.
// Never served : this file lives outside assets/ and is listed in .assetsignore (see wrangler.example.jsonc).
//
// GET  /api/scores?game=<snake|blocks|arkaneon|swarm>  -> { game, top: [{ name, score, date }] }  (top 10)
// POST /api/scores  { game, name, score }               -> { ok, rank, top }  (rank 1..50, or 0 if not kept)
// KV "SCORES" : "top:<game>" = the best 50 as JSON ; "ip:<hash>" = time of the last write (one per 10 s).

const GAMES = ['snake', 'blocks', 'arkaneon', 'swarm'];
const NAME = /^[A-Za-z0-9 _.-]{1,12}$/;
const MAX_SCORE = 50000000, KEEP = 50, SHOW = 10, WAIT_MS = 10000;
const ORIGINS = ['https://pixelneonlab.com', 'https://www.pixelneonlab.com'];

const cors = origin => {
  const ok = ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
};
const json = (data, status, origin, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(origin), ...extra },
});
const readTop = async (env, game) => {
  try { const t = JSON.parse(await env.SCORES.get('top:' + game) || '[]'); return Array.isArray(t) ? t : []; } catch (e) { return []; }
};
const ipKey = async ip => {   // the address itself is never stored, only a hash of it
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pnl:' + ip));
  return 'ip:' + [...new Uint8Array(h)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
};

async function api(request, env) {
  const url = new URL(request.url), origin = request.headers.get('Origin');
  if (url.pathname !== '/api/scores') return json({ error: 'not found' }, 404, origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });

  if (request.method === 'GET') {
    const game = url.searchParams.get('game');
    if (!GAMES.includes(game)) return json({ error: 'unknown game' }, 400, origin);
    return json({ game, top: (await readTop(env, game)).slice(0, SHOW).map(({ name, score, date }) => ({ name, score, date })) }, 200, origin);
  }

  if (request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400, origin); }
    const game = body && body.game, score = body && body.score;
    const name = typeof (body && body.name) === 'string' ? body.name.trim() : '';
    if (!GAMES.includes(game)) return json({ error: 'unknown game' }, 400, origin);
    if (!NAME.test(name)) return json({ error: 'name : 1 to 12 letters, digits, space _ . -' }, 400, origin);
    if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return json({ error: 'bad score' }, 400, origin);

    // one write per address every 10 s (KV keeps the key at least 60 s, the time inside says when)
    const key = await ipKey(request.headers.get('CF-Connecting-IP') || 'unknown');
    const lastT = +(await env.SCORES.get(key)) || 0, now = Date.now();
    if (now - lastT < WAIT_MS) {
      const wait = Math.ceil((WAIT_MS - (now - lastT)) / 1000);
      return json({ error: 'too fast', retryAfter: wait }, 429, origin, { 'Retry-After': String(wait) });
    }
    await env.SCORES.put(key, String(now), { expirationTtl: 60 });

    const top = await readTop(env, game);
    const entry = { name, score, date: new Date(now).toISOString().slice(0, 10), t: now };
    top.push(entry);
    top.sort((a, b) => b.score - a.score || (a.t || 0) - (b.t || 0));   // same score : the first one keeps the place
    const kept = top.slice(0, KEEP), rank = kept.indexOf(entry) + 1;
    if (rank) await env.SCORES.put('top:' + game, JSON.stringify(kept));
    return json({ ok: true, rank, top: kept.slice(0, SHOW).map(({ name, score, date }) => ({ name, score, date })) }, 200, origin);
  }

  return json({ error: 'method not allowed' }, 405, origin, { Allow: 'GET, POST, OPTIONS' });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(request, env); }
      catch (e) { return json({ error: 'server' }, 500, request.headers.get('Origin')); }
    }
    return env.ASSETS.fetch(request);
  },
};
