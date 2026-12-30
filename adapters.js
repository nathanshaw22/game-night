// How the hub gets people into each game. host() opens the game's own room and returns its code; join() enters it.
// A game that defines window.hubGame = { host({name,seat,count}) -> code, join({code,name,seat}) } needs nothing here.
{
  const until = async (f, ms, why) => { const t = performance.now(); while (performance.now() - t < ms) { let v; try { v = f(); } catch {} if (v) return v; await new Promise(r => setTimeout(r, 80)); } throw Error(why); };
  // Give a game a PeerJS of its own (loaded inside the game, so its data types match) that uses the hub's settings.
  const lend = async w => {
    if (!w.Peer) await new Promise((ok, no) => { const e = w.document.createElement('script'); e.src = new URL('lib/peerjs.min.js', location.href).href; e.onload = ok; e.onerror = () => no(Error('The game could not load its connection library.')); w.document.head.append(e); });
    const o = window.HUB.peer, P = w.Peer; if (!o || P.fromHub) return; const opts = x => w.Object.assign(new w.Object(), x, o); w.Peer = function (a, b) { return typeof a === 'string' ? new P(a, opts(b)) : new P(opts(a)); }; w.Peer.fromHub = 1;
  };
  const standard = {
    async ready(w) { if (window.HUB.peer) w.CHECKOUT_PEER = window.HUB.peer; await until(() => w.hubGame, 45000, 'The game took too long to load.'); },
    host: (w, p) => w.hubGame.host(p), join: (w, p) => w.hubGame.join(p),
  };
  const fortune = {
    async ready(w) { const $ = i => w.document.getElementById(i); await until(() => $('stari')?.getAttribute('src') || $('start')?.disabled, 45000, 'The game took too long to load.'); if ($('start').disabled) throw Error($('net').textContent || 'This browser could not start the game.'); await lend(w); const s = w.document.createElement('style'); s.textContent = '#codew{display:none!important}'; w.document.head.append(s); },
    sit(w, p) { const $ = i => w.document.getElementById(i); $('nick').value = p.name.slice(0, 12); $('nick').dispatchEvent(new w.Event('input')); $('cols').children[p.seat % 6]?.click(); return $; },
    async host(w, p) { const $ = this.sit(w, p); $('start').click(); return until(() => /^[A-Z]{3,6}$/.test($('codeb').textContent) && $('codeb').textContent, 40000, 'The game could not open its room.'); },
    async join(w, p) { const $ = this.sit(w, p); for (let i = 0; i < 5; i++) { $('codei').value = p.code; $('join').click(); await until(() => $('lob').hidden || !$('join').disabled, 40000, 'Could not reach the game.'); if ($('lob').hidden) return; await new Promise(r => setTimeout(r, 1500)); } throw Error($('net').textContent || 'Could not reach the game.'); },
  };
  const snap = {
    async prep(w) { const d = w.document; if (!d.getElementById('viewer') || w.__hub) return; w.__hub = 1; await lend(w);
      const s = d.createElement('style'); s.textContent = '.codecard,#hCode{display:none!important}'; d.head.append(s);
      // It photographs the whole browser tab, then crops to the street view. The hub's bar is in that tab too, so allow for it.
      const v = d.getElementById('viewer'), real = v.getBoundingClientRect.bind(v); v.getBoundingClientRect = () => { const r = real(), f = w.frameElement.getBoundingClientRect(), kx = w.innerWidth / window.innerWidth, ky = w.innerHeight / window.innerHeight; return new DOMRect((r.left + f.left) * kx, (r.top + f.top) * ky, r.width * kx, r.height * ky); }; },
    async ready(w) { await until(() => w.document.getElementById('create') && w.document.readyState === 'complete', 45000, 'The game took too long to load.'); await this.prep(w); w.frameElement.addEventListener('load', () => this.prep(w)); },
    name(w, p) { w.document.getElementById('nm').value = p.name; },
    async host(w, p) { const $ = i => w.document.getElementById(i); this.name(w, p); $('create').click(); await until(() => (/^#\d{4}$/.test(w.location.hash) && $('s-home').hidden) || !$('coverB').hidden, 45000, 'The game could not open its room.'); if (!/^#\d{4}$/.test(w.location.hash)) throw Error($('coverP').textContent || 'The game could not open its room.'); return w.location.hash.slice(1); },
    async join(w, p) { const $ = i => w.document.getElementById(i); let why = ''; for (let i = 0; i < 4; i++) { this.name(w, p); $('code').value = p.code; $('join').click(); await until(() => ($('s-home').hidden && $('cover').hidden) || (!$('cover').hidden && !$('coverB').hidden), 45000, 'Could not reach the game.'); if ($('s-home').hidden && $('cover').hidden) return; why = $('coverP').textContent; $('coverB').click(); await new Promise(r => setTimeout(r, 1200)); await until(() => w.__hub && w.Peer && w.document.readyState === 'complete' && $('join'), 30000, why || 'Could not reach the game.'); } throw Error(why || 'Could not reach the game.'); },
  };
  window.HUB.adapterFor = id => ({ 'small-fortune': fortune, 'street-snap': snap }[id] || standard);
}
