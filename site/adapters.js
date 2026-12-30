// How the hub gets people into each game. host() opens the game's own room and returns its code; join() enters it.
// A game that defines window.hubGame = { host({name,seat,count}) -> code, join({code,name,seat}) } needs nothing here.
{
  const until = async (f, ms, why) => { const t = performance.now(); while (performance.now() - t < ms) { let v; try { v = f(); } catch {} if (v) return v; await new Promise(r => setTimeout(r, 80)); } throw Error(why); };
  // the hub's PeerJS, with the hub's settings, lent to games that bring none of their own
  const lend = w => { const P = window.Peer, o = window.HUB.peer; w.Peer = function (a, b) { return typeof a === 'string' ? new P(a, { ...b, ...o }) : new P({ ...a, ...o }); }; };
  const standard = {
    async ready(w) { if (window.HUB.peer) w.CHECKOUT_PEER = window.HUB.peer; await until(() => w.hubGame, 45000, 'The game took too long to load.'); },
    host: (w, p) => w.hubGame.host(p), join: (w, p) => w.hubGame.join(p),
  };
  const fortune = {
    async ready(w) { const $ = i => w.document.getElementById(i); await until(() => $('stari')?.getAttribute('src') || $('start')?.disabled, 45000, 'The game took too long to load.'); if ($('start').disabled) throw Error($('net').textContent || 'This browser could not start the game.'); lend(w); const s = w.document.createElement('style'); s.textContent = '#codew{display:none!important}'; w.document.head.append(s); },
    sit(w, p) { const $ = i => w.document.getElementById(i); $('nick').value = p.name.slice(0, 12); $('nick').dispatchEvent(new w.Event('input')); $('cols').children[p.seat % 6]?.click(); return $; },
    async host(w, p) { const $ = this.sit(w, p); $('start').click(); return until(() => /^[A-Z]{3,6}$/.test($('codeb').textContent) && $('codeb').textContent, 40000, 'The game could not open its room.'); },
    async join(w, p) { const $ = this.sit(w, p); for (let i = 0; i < 5; i++) { $('codei').value = p.code; $('join').click(); await until(() => $('lob').hidden || !$('join').disabled, 40000, 'Could not reach the game.'); if ($('lob').hidden) return; await new Promise(r => setTimeout(r, 1500)); } throw Error($('net').textContent || 'Could not reach the game.'); },
  };
  window.HUB.adapterFor = id => ({ 'small-fortune': fortune }[id] || standard);
}
