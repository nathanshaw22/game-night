// The lobby. One browser holds the list of who is here; if it leaves, the next person's browser takes over.
{
  const C = window.HUB, $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), PRE = 'everybody-in-v1-', ABC = 'BCDFGHJKLMNPQRSTVWXZ';
  const mem = (st, k, v) => { try { if (v === undefined) return JSON.parse(st.getItem(k)); if (v === null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)); } catch { return null; } }, ses = (k, v) => mem(sessionStorage, "ei-" + k, v), loc = (k, v) => mem(localStorage, "ei-" + k, v);
  const ME = ses('id') || (() => { const v = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(36)).join(''); ses('id', v); return v; })();
  const COL = ['#ff6b4a', '#ffd23f', '#3ddc97', '#ff8fc7', '#7fd3ff', '#ff9f1c', '#c5a3ff', '#d6f26b'], mkCode = () => Array.from({ length: 4 }, () => ABC[Math.random() * ABC.length | 0]).join(''), clean = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), cutName = s => String(s || '').trim().slice(0, 14) || 'Guest', G = id => C.games.find(g => g.id === id);
  let S = null, role = null, peer = null, up = null, conns = new Map(), gen = 0, tries = 0, lastUp = 0, open = null, left = 0, busy = false;
  const P = id => S?.players.find(p => p.id === id), here = () => S.players.filter(p => p.on), say = t => { $('#say').textContent = t; }, mine = () => cutName($('#name').value);

  /* ---- being the host ---- */
  function openAs(code, state) { // resolves true if the code is ours
    return new Promise(res => { const g = ++gen; kill(); const p = peer = new Peer(PRE + code, { debug: 0, ...C.peer }); let done = false; const end = v => { if (!done) { done = true; res(v); } };
      p.on('open', () => { if (g !== gen) return; role = 'host'; S = state; S.host = ME; const m = P(ME); if (m) m.on = true; keep(); end(true); push(); });
      p.on('error', e => { if (g !== gen) return; if (e.type === 'unavailable-id') end(false); else if (!done) end(e.type); });
      p.on('disconnected', () => { if (g === gen && !p.destroyed) setTimeout(() => { try { if (g === gen && p.disconnected) p.reconnect(); } catch {} }, 1500); });
      p.on('connection', c => { c.on('data', m => { if (g === gen && m && typeof m === 'object') hear(c, m); }); c.on('close', () => { if (g === gen) gone(c); }); }); setTimeout(() => end('timeout'), 15000); });
  }
  function hear(c, m) {
    let k = conns.get(c);
    if (m.k === 'hi') { if (typeof m.id !== 'string' || m.id === ME) return; let p = P(m.id); if (!p) { if (S.players.length >= C.max) { S.players = S.players.filter(q => q.on); } if (S.players.length >= C.max) return c.send({ k: 'no', t: 'That lobby is full.' }); p = { id: m.id, name: '', seat: [...Array(C.max).keys()].find(i => !S.players.some(q => q.seat === i)) }; S.players.push(p); } p.name = cutName(m.name); p.on = true; for (const [o, q] of conns) if (q.id === m.id && o !== c) conns.delete(o); conns.set(c, { id: m.id, t: Date.now() }); return push(); }
    if (!k) return; k.t = Date.now(); if (m.k === 'ping') return c.send({ k: 'pong' }); if (m.k === 'want') { P(k.id).want = G(m.g) ? m.g : null; push(); }
  }
  function gone(c) { const k = conns.get(c); if (!k) return; conns.delete(c); const p = P(k.id); if (p && ![...conns.values()].some(q => q.id === k.id)) { p.on = false; p.off = Date.now(); push(); } }
  function push() { if (role !== 'host') return; keep(); for (const c of conns.keys()) if (c.open) c.send({ k: 'st', s: S }); render(); }
  const keep = () => ses('room', S && { role, s: S });

  /* ---- being a guest ---- */
  function joinAs(code) { return new Promise(res => { const g = ++gen; kill(); const p = peer = new Peer({ debug: 0, ...C.peer }); let done = false; const end = v => { if (!done) { done = true; res(v); } };
    p.on('open', () => { if (g !== gen) return; const c = p.connect(PRE + code, { reliable: true }); c.on('open', () => { if (g === gen) c.send({ k: 'hi', id: ME, name: mine() }); });
      c.on('data', m => { if (g !== gen) return; lastUp = Date.now(); if (m.k === 'no') { end(m.t); return; } if (m.k === 'st') { up = c; role = 'guest'; S = m.s; tries = 0; keep(); end(true); render(); } }); c.on('close', () => { if (g === gen && up === c) lost(); }); });
    p.on('error', e => { if (g === gen) end(e.type); }); setTimeout(() => end('timeout'), 15000); }); }
  const kill = () => { conns = new Map(); up = null; try { peer?.destroy(); } catch {} peer = null; };
  async function lost() { // the host went quiet: try them again, then take over in seat order
    if (!S || role === 'find') return; role = 'find'; render(); const code = S.code, was = S.host, rank = here().filter(p => p.id !== was).sort((a, b) => a.seat - b.seat).findIndex(p => p.id === ME);
    for (let i = 0; S && S.code === code && i < 40; i++) { await nap(i ? 1400 : 700); if (!S || (await joinAs(code)) === true) return; if (i >= 3 + rank * 2) { const st = structuredClone(S); for (const p of st.players) if (p.id !== ME) { p.on = p.id !== was; p.off = Date.now(); } if ((await openAs(code, st)) === true) return; role = 'find'; } }
    leave('The lobby closed.');
  }
  const nap = ms => new Promise(r => setTimeout(r, ms));
  setInterval(() => { const t = Date.now(); if (role === 'host') { let ch = false; for (const [c, k] of conns) if (t - k.t > 16000) { try { c.close(); } catch {} gone(c); } const n = S.players.length; S.players = S.players.filter(p => p.on || t - (p.off || t) < 90000); if (S.players.length !== n) ch = true; if (ch) push(); } if (role === 'guest') { if (up?.open) up.send({ k: 'ping' }); if (t - lastUp > 16000) lost(); } }, 4000);

  /* ---- the front door ---- */
  async function create() { if (busy) return; busy = true; saveName(); say('Opening a lobby\u2026'); for (let i = 0; i < 4; i++) { const code = mkCode(), r = await openAs(code, { code, host: ME, players: [{ id: ME, name: mine(), seat: 0, on: true }], pick: C.games[0].id, game: null, run: 0 }); if (r === true) { say(''); busy = false; return; } if (r !== false) { say('Could not reach the connection service. Check your internet or ad blocker, then try again.'); break; } } busy = false; }
  async function enter(code) { code = clean(code); if (code.length !== 4) return say('Codes are four letters.'); if (busy) return; busy = true; saveName(); say(`Looking for ${code}\u2026`); const r = await joinAs(code); say(r === true ? '' : r === 'peer-unavailable' ? `Nobody has a lobby called ${code} right now.` : r === 'That lobby is full.' ? r : 'Could not connect. A strict network, VPN or ad blocker can get in the way.'); busy = false; }
  function leave(t = '') { if (role === 'host') { S.players = S.players.filter(p => p.id !== ME); for (const c of conns.keys()) if (c.open) c.send({ k: 'st', s: S }); } S = null; role = null; gen++; ses('room', null); const old = peer; peer = null; up = null; conns = new Map(); setTimeout(() => { try { old?.destroy(); } catch {} }, 150); shut(); try { history.replaceState(null, '', location.pathname); } catch {} render(); say(t); }
  const saveName = () => loc('name', mine());

  /* ---- games ---- */
  function shut() { $('#ask').hidden = true; if (!open) return; open.frame.remove(); open = null; }
  function follow() { const g = S?.game; if (!g || left === g.run) return shut(); if (open?.run === g.run) return; if (g.by === ME && !g.code && g.fresh !== ME) return; if (!g.code && g.by !== ME) { shut(); return; } start(g); }
  async function start(g) { shut(); const def = G(g.id), f = document.createElement('iframe'), o = open = { run: g.run, frame: f, state: 'load' }; f.allow = 'fullscreen; autoplay; clipboard-write; gamepad; display-capture; accelerometer; gyroscope'; f.title = def.name; f.src = def.url; $('#stage').append(f); render();
    try { await new Promise(r => { f.onload = r; }); if (open !== o) return; const w = f.contentWindow, A = C.adapterFor(def.id), me = P(ME), who = { name: me.name, seat: me.seat, count: here().length }; await A.ready(w); if (open !== o) return;
      if (g.by === ME && !g.code) { const code = await A.host(w, who); if (open !== o || !S?.game || S.game.run !== g.run) return; S.game.code = code; push(); } else await A.join(w, { ...who, code: g.code }); if (open === o) { o.state = 'on'; w.focus(); } }
    catch (e) { if (open !== o) return; o.state = 'bad'; o.why = e.message; if (g.by === ME && !S.game?.code) { S.game = null; push(); say2(`${def.name} did not start. ${e.message}`); } } render(); }
  const play = () => { const d = G(S.pick); if (role !== 'host' || !d) return; left = 0; S.game = { id: d.id, run: ++S.run, by: ME, code: null, fresh: ME }; for (const p of S.players) p.want = null; push(); };
  const home = () => { if (role === 'host') { S.game = null; push(); } else { left = S.game?.run || 0; render(); } };
  let t2; const say2 = t => { $('#note').textContent = t; $('#note').hidden = !t; clearTimeout(t2); t2 = setTimeout(() => { $('#note').hidden = true; }, 6000); };

  /* ---- drawing ---- */
  const face = p => `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M8 120V98q0-26 42-26t42 26v22z" fill="${COL[p.seat]}"/><circle cx="50" cy="46" r="27" fill="${COL[p.seat]}"/>${[`<path d="M24 42q4-30 26-30t26 30z" fill="#14205c"/>`, `<circle cx="50" cy="15" r="11" fill="#14205c"/><path d="M25 38q25-26 50 0l-3-13q-22-18-44 0z" fill="#14205c"/>`, `<path d="M20 30h60v7H20zM32 8h36v23H32z" fill="#14205c"/>`, `<path d="M22 60V38q0-28 28-28t28 28v22l-9-4V40q-19 2-29-12-4 10-9 12v16z" fill="#14205c"/>`][p.seat % 4]}<circle cx="41" cy="48" r="3.500" fill="#14205c"/><circle cx="59" cy="48" r="3.500" fill="#14205c"/><path d="M42 58q8 7 16 0" fill="none" stroke="#14205c" stroke-width="3" stroke-linecap="round"/></svg>`;
  let jW = '', jG = ''; const put = (el, h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } };
  function render() {
    follow(); const inn = !!S, playing = !!open; document.body.dataset.view = playing ? 'game' : inn ? 'lobby' : 'door'; if (!inn) return; const host = role === 'host', H = P(S.host), n = here().length; try { if (clean(location.hash) !== S.code) history.replaceState(null, '', '#' + S.code); } catch {}
    $('#code').textContent = $('#code2').textContent = S.code; $('#lost').hidden = role !== 'find';
    put($('#house'), Array.from({ length: C.max }, (_, i) => { const p = S.players.find(q => q.seat === i); return `<li class="${p ? p.on ? 'lit' : 'off' : ''}"><div>${p ? face(p) : ''}</div>${p ? `<span>${esc(p.name)}${p.id === S.host ? '<small>Host</small>' : !p.on ? '<small>Away</small>' : ''}</span>` : ''}</li>`; }).join(''));
    put($('#games'), C.games.map(g => { const w = here().filter(p => p.want === g.id), big = n > g.max; return `<li><button data-g="${g.id}" aria-pressed="${host ? S.pick === g.id : P(ME)?.want === g.id}"><img src="${esc(g.poster)}" alt="" width="960" height="540"><h3>${esc(g.name)}</h3><p>${esc(g.about)}</p><small>${esc(g.players)}. ${esc(g.time)}.${big ? ` <b>Too many of you: ${n} here.</b>` : ''}</small>${w.length ? `<em>${w.map(p => esc(p.name)).join(', ')} want${w.length > 1 ? '' : 's'} this</em>` : ''}</button></li>`; }).join(''));
    const g = S.game, d = G(S.pick); $('#go').hidden = !host && !g; $('#go').textContent = g ? g.code ? `Go back into ${G(g.id).name}` : 'Setting it up\u2026' : `Play ${d.name}`; $('#go').disabled = g ? !g.code : n > d.max; $('#wait').textContent = g ? host ? '' : `The others are playing ${G(g.id).name}.` : host ? n < 2 ? 'Share the code, or start on your own.' : `${n} of you are in. Pick a game and everybody goes in together.` : `${H?.name || 'The host'} picks the game. Tap one to say what you want.`;
    $('#stop').hidden = !(host && g); if (playing) { $('#now').textContent = G(g.id).name; $('#home').textContent = host ? 'End for everyone' : 'Back to lobby'; $('#cover').hidden = open.state === 'on'; $('#cover').innerHTML = open.state === 'bad' ? `<h2>Could not get in</h2><p>${esc(open.why)}</p><button id="again" class="hot">Try again</button>` : `<h2>${esc(G(g.id).name)}</h2><p>${g.code || g.by === ME ? 'Finding your seat\u2026' : 'Setting it up\u2026'}</p>`; const a = $('#again'); if (a) a.onclick = () => { shut(); render(); }; put($('#dots'), here().map(p => `<i style="background:${COL[p.seat]}" title="${esc(p.name)}"></i>`).join('')); }
  }
  const ask = v => { $('#ask').hidden = !v; if (v) $('#keep').focus(); };
  $('#home').onclick = () => role === 'host' ? ask(true) : home(); $('#keep').onclick = () => { ask(false); open?.frame.contentWindow.focus(); }; $('#end').onclick = () => { ask(false); home(); };
  $('#stop').onclick = () => { S.game = null; push(); }; $('#go').onclick = () => { if (S.game) { left = 0; render(); } else play(); };
  $('#games').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.g; if (role === 'host') { S.pick = id; push(); } else { const v = P(ME).want === id ? null : id; P(ME).want = v; up?.send({ k: 'want', g: v }); render(); } };
  $('#new').onclick = create; $('#join').onclick = () => enter($('#in').value); $('#in').oninput = e => { e.target.value = clean(e.target.value); }; $('#in').onkeydown = e => { if (e.key === 'Enter') enter(e.target.value); }; $('#leave').onclick = () => leave();
  const copy = async e => { const t = location.origin + location.pathname + '#' + S.code, b = e.currentTarget, o = b.dataset.t ??= b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Link copied'; } catch { b.textContent = t; } setTimeout(() => { b.textContent = o; }, 2000); }; $('#share').onclick = copy;
  document.querySelectorAll('.site').forEach(e => { e.textContent = C.name; }); document.title = C.name; $('#name').value = loc('name') || ''; if (clean(location.hash).length === 4) $('#in').value = clean(location.hash);
  put($('#shelf'), C.games.map(g => `<li><img src="${esc(g.poster)}" alt="" width="960" height="540"><b>${esc(g.name)}</b></li>`).join(''));
  addEventListener('pagehide', () => { try { peer?.destroy(); } catch {} });
  addEventListener('hashchange', () => { const c = clean(location.hash); if (c.length === 4 && !S) $('#in').value = c; });
  // came back after a refresh: sit down where you were
  (async () => { const r = ses('room'), h = clean(location.hash); if (!r?.s?.code || (h.length === 4 && h !== r.s.code)) return render(); busy = true; say(`Going back to ${r.s.code}\u2026`); const code = r.s.code; if (r.role === 'host') { for (let i = 0; i < 3; i++) { const v = await openAs(code, r.s); if (v === true) { busy = false; say(''); return; } if (v === false) { if ((await joinAs(code)) === true) { busy = false; say(''); return; } } await nap(1200); } } for (let i = 0; i < 4; i++) { if ((await joinAs(code)) === true) { busy = false; say(''); return; } await nap(1500); } busy = false; ses('room', null); say('That lobby has closed.'); render(); })();
  window.__hub = { get S() { return S; }, get role() { return role; }, get open() { return open; } };
}
