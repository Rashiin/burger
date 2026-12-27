import * as T from './vendor/three.module.js';
import { FOOD, BUNS, SAUCES, MAX, piece, order, cost, plate, stack } from './foods.js';
import { parse, safe, reply, dayName, plural, SIDES } from './parse.js';
const $ = s => document.querySelector(s), B = document.body, cap = new URLSearchParams(location.search).has('capture'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EX = { Dinner: 'Two cheeseburgers, no onion, extra pickles, and fries. Pick up at 7:30 pm', Allergy: 'One chicken burger and one veggie burger please. My son is allergic to sesame. Deliver to 12 Harbour Street by 8 pm', 'Office lunch': '6 classic burgers, 6 fries and 6 lemonades tomorrow at 1 pm to 40 Mill Lane' };

/* scene */
const r = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, alpha: true, preserveDrawingBuffer: cap }); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 120), st = stack(), hold = new T.Group(), dish = plate(); hold.add(st.root); sc.add(hold, dish);
sc.add(new T.HemisphereLight('#fff6f0', '#ff9fc6', 1.9)); const sun = new T.DirectionalLight('#fff0d6', 3); sun.position.set(-5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0005; sun.shadow.normalBias = .025; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 8, bottom: -4, near: 1, far: 26 }); sc.add(sun);
const front = new T.DirectionalLight('#fff4ea', 1.3); front.position.set(2, 1, 9); sc.add(front); const rim = new T.DirectionalLight('#ffd0e6', 1.4); rim.position.set(5, 4, -6); sc.add(rim);
let W = 0, H = 0;
function size() { const c = $('#shop').getBoundingClientRect(); W = c.width; H = c.height; r.setPixelRatio(cap ? devicePixelRatio : Math.min(2, devicePixelRatio)); r.setSize(W, H, false); fit(); }
const view = { y: 0, h: 1, x: .5, tall: 5 };
function fit(k = 1) {
  const s = B.dataset.step, side = s === 'make' && innerWidth >= 1130 && H > 480, low = H < 480 && W > H, land = side || low, o = $('#shop').getBoundingClientRect().top, a = low ? 8 : ['write', 'sent'].includes(s) ? 54 : $('#top').getBoundingClientRect().bottom - o - 4, b = land ? H - 8 : $('#dock').getBoundingClientRect().top - o - 4;
  const to = { y: (a + b) / 2 / H, h: Math.max(.14, (b - a) / H), x: land ? .25 : .5, tall: st.height + (s === 'play' ? 2.5 : .55) }; for (const q in to) view[q] += (to[q] - view[q]) * k;
  const w = land ? .5 : 1, wide = s === 'play' ? 5.7 : 4.5, mid = view.tall / 2 - .28, dist = Math.max((view.tall + .75) / view.h, wide / (W / H * w)) / 2 / Math.tan(13 * Math.PI / 180), p = .17;
  cam.aspect = W / H; cam.position.set(0, mid + dist * Math.sin(p), dist * Math.cos(p)); cam.lookAt(0, mid, 0); cam.setViewOffset(W, H, (.5 - view.x) * W, (.5 - view.y) * H, W, H); cam.updateProjectionMatrix();
}
const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }, capit = s => s[0].toUpperCase() + s.slice(1);
const step = s => { B.dataset.step = s; }, num = s => $('#num').textContent = s, title = s => $('#title').textContent = s;

/* the game: each layer swings above the burger, a tap drops it */
const GAME = ['beef', 'cheese', 'tomato', 'lettuce', 'top:sesame'], NAME = { beef: 'beef', cheese: 'cheese', tomato: 'tomato', lettuce: 'lettuce', 'top:sesame': 'bun' }, SWING = 1.7;
let turn = 0, hover = null, falling = null, scores = [], phase = 0, t = 0, lost = null;
const match = x => { const d = Math.abs(x - st.x), p = Math.round(100 * (1 - Math.min(1, d / SWING))); return p >= 97 ? 100 : p; };
function next() { hover = piece(GAME[turn]); hover.rotation.y = turn * 1.13; hold.add(hover); phase = turn % 2 ? Math.PI / 2 : -Math.PI / 2; $('#drop').textContent = 'Drop the ' + NAME[GAME[turn]]; }
function start() { for (const g of [hover, lost?.g]) g && hold.remove(g); hover = falling = lost = null; st.clear(); st.push('bottom:sesame'); st.push('sauce:house'); turn = 0; scores = []; title('Land it 100% straight'); step('play'); next(); }
function drop() {
  if (B.dataset.step !== 'play' || !hover || falling) return; const p = match(hover.position.x), x = p === 100 ? st.x : hover.position.x; num(p + '%'); falling = { x, p, y: hover.position.y, t: 0, miss: Math.abs(x - st.x) > 1.2 };
}
function land() {
  const f = falling; falling = null; scores.push(f.miss ? 0 : f.p);
  if (f.miss) { lost = { g: hover, vx: Math.sign(f.x - st.x) * 2.4, vy: 1, s: Math.sign(f.x - st.x) }; hover = null; return end(`The ${NAME[GAME[turn]]} fell off!`); }
  hold.remove(hover); hover = null; st.push(GAME[turn], f.x); st.kick(2.6); title(f.p === 100 ? 'Perfect!' : f.p >= 90 ? 'So close!' : f.p >= 70 ? 'A bit wobbly' : 'Careful!'); if (++turn < GAME.length) next(); else end();
}
function end(msg) { const s = Math.round(GAME.reduce((a, _, i) => a + (scores[i] || 0), 0) / GAME.length); num(s + '%'); title(msg || (s === 100 ? 'Perfectly straight!' : s >= 92 ? 'So close to perfect!' : s >= 75 ? 'Nice and wobbly' : 'It is leaning!')); step('done'); }
function tick(dt) {
  t += dt;
  if (hover && !falling && B.dataset.step === 'play') { phase += dt * (1.9 + turn * .3) * (calm ? .7 : 1); const q = Math.sin(phase); hover.position.set(Math.sign(q) * Math.abs(q) ** 1.6 * SWING, st.height + 1.25, 0); hover.rotation.z = -Math.cos(phase) * .06; num(match(hover.position.x) + '%'); }
  if (falling) { const f = falling; f.t += dt; const y = f.y - 13 * f.t * f.t; hover.rotation.z *= .8; hover.position.x += (f.x - hover.position.x) * .4; hover.position.y = Math.max(st.height, y); if (y <= st.height) { hover.position.x = f.x; land(); } }
  if (lost) { lost.vy -= 14 * dt; lost.g.position.x += lost.vx * dt; lost.g.position.y += lost.vy * dt; lost.g.rotation.z -= lost.s * 4 * dt; if (lost.g.position.y < -9) { hold.remove(lost.g); lost = null; } }
  st.tick(dt); if (!calm || cap) hold.rotation.y = B.dataset.step === 'play' ? 0 : Math.sin(t * .55) * .3;
  fit(1 - Math.exp(-dt * 7)); r.render(sc, cam);
}
const tap = e => { if (B.dataset.step === 'play') { e.preventDefault?.(); drop(); } }; $('#drop').addEventListener('pointerdown', tap); $('#c').addEventListener('pointerdown', tap); $('#drop').addEventListener('contextmenu', e => e.preventDefault());
$('#drop').addEventListener('keydown', e => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) tap(e); }); $('#drop').addEventListener('click', e => e.detail === 0 && !e.pointerType && drop());
const quiet = () => { if (hover) hold.remove(hover); if (lost) hold.remove(lost.g); hover = falling = lost = null; };
const restart = () => { mine = null; start(); }; $('#again').onclick = $('#new').onclick = $('#leave').onclick = restart; $('#back').onclick = () => step(mine ? 'make' : 'done');
$('#order').onclick = () => { mine = null; step('write'); asks(); if (matchMedia('(hover:hover)').matches) $('#msg').focus(); };
document.querySelectorAll('.tips button').forEach(b => b.onclick = () => { $('#msg').value = EX[b.textContent]; });

/* build your own */
const READY = [['The usual', { beef: 1, cheese: 1, lettuce: 1, tomato: 1, onion: 1, pickle: 1 }, 'sesame', 'house'], ['Triple cheese', { beef: 2, cheese: 4, pickle: 1, onion: 1 }, 'plain', 'mustard'], ['Garden', { veg: 1, lettuce: 2, tomato: 2, onion: 1, pickle: 1 }, 'leaf', 'green'], ['Hot chick', { chicken: 1, cheese: 1, lettuce: 1, pickle: 2 }, 'black', 'green'], ['The tower', { beef: 3, cheese: 3, lettuce: 1, tomato: 2, onion: 1, pickle: 2 }, 'sesame', 'ketchup'], ['Pink one', { chicken: 1, lettuce: 1, tomato: 1, onion: 2 }, 'pink', 'house']];
const BAR = { beef: '#5e2f18', chicken: '#e09a35', veg: '#93832f', cheese: '#ffb71c', lettuce: '#69ae2f', tomato: '#e0301f', onion: '#b04a9b', pickle: '#93b53d' };
let mine = null, tab = 'ready'; const total = c => Object.values(c).reduce((a, b) => a + b, 0);
function apply() { quiet(); st.set(order(mine.c, mine.bun, mine.sauce)); num('€' + cost(mine.c)); $('#take').textContent = `Order for €${cost(mine.c)}`; $('#take').disabled = !total(mine.c); pane(); }
function pane() {
  const P = $('#pane'), x = P.scrollLeft; P.replaceChildren(); P.className = 'flow' + (tab === 'layers' ? ' four' : ''); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  const pick = (icon, name, sub, on, fn) => { const b = el('button', 'pk'); b.setAttribute('aria-pressed', on); b.append(icon, el('span', '', name)); if (sub) b.append(el('small', '', sub)); b.onclick = fn; P.append(b); };
  const mini = (c, bun) => { const i = el('i', 'bg'); const L = order(c, bun, 'none').slice(1, -1).reverse().slice(0, 6); for (const k of [BUNS[bun][1], ...L.map(k => BAR[k]), BUNS[bun][1]]) { const b = el('b'); b.style.background = k; i.append(b); } return i; };
  if (tab === 'ready') for (const [n, c, bun, s] of READY) pick(mini(c, bun), n, '€' + cost(c), mine.name === n, () => { mine = { c: { ...c }, bun, sauce: s, name: n }; apply(); });
  if (tab === 'bun') for (const k in BUNS) pick(mini({ cheese: 1, beef: 1 }, k), BUNS[k][0], '', mine.bun === k, () => { mine.bun = k; mine.name = ''; apply(); });
  if (tab === 'sauce') for (const k in SAUCES) { const d = el('i', 'dot'); d.style.background = SAUCES[k][1]; pick(d, SAUCES[k][0], '', mine.sauce === k, () => { mine.sauce = k; mine.name = ''; apply(); }); }
  if (tab === 'layers') for (const k in FOOD) { const f = el('div', 'f'), im = el('img'); im.src = `img/${k}.webp`; im.alt = ''; const q = el('div', 'q'), n = mine.c[k] || 0, bt = (s, d, off) => { const b = el('button', '', s); b.setAttribute('aria-label', (d > 0 ? 'Add ' : 'Remove ') + FOOD[k][0].toLowerCase()); b.dataset.k = k + d; b.disabled = off; b.onclick = () => { mine.c[k] = n + d; mine.name = ''; apply(); const a = $(`[data-k="${k + d}"]`); (a.disabled ? $(`[data-k="${k + -d}"]`) : a).focus({ preventScroll: true }); }; return b; }; q.append(bt('−', -1, n < 1), el('span', '', n), bt('+', 1, total(mine.c) >= MAX)); f.append(im, el('span', '', `${FOOD[k][0]} €${FOOD[k][1]}`), q); P.append(f); }
  P.scrollLeft = x;
}
const usual = () => ({ c: { ...READY[0][1] }, bun: 'sesame', sauce: 'house', name: 'The usual' });
document.querySelectorAll('.mk').forEach(b => b.onclick = () => { mine ||= usual(); step('make'); apply(); }); document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; pane(); $('#pane').scrollLeft = 0; });
$('#take').onclick = () => { step('write'); asks(); };
function asks() { $('#ask').textContent = mine ? 'How many, when and where?' : 'Order in your own words'; $('#msg').placeholder = mine ? 'Two of these, pick up at 7:30 pm. And fries!' : 'What would you like, and when?'; $('.tips').hidden = !!mine; }

/* the message becomes a kitchen ticket */
const KEY = 'wobble-orders'; let orders = []; try { orders = JSON.parse(localStorage.getItem(KEY)) || []; } catch {} if (cap) orders = [];
function make(m, s = 0, id, own) {
  const o = parse(m); if (own) { const n = o.lines.length ? o.lines[0].n : (m.toLowerCase().match(/\b(\d{1,2}|two|three|four|five|six) (?:of|x|please)/) || [])[1], q = { two: 2, three: 3, four: 4, five: 5, six: 6 }[n] || +n || 1; o.lines = [{ n: q, name: own.name || 'Own burger', c: Object.fromEntries(Object.entries(own.c).filter(x => x[1])), no: [], extra: [], bun: own.bun, sauce: own.sauce, own: 1 }]; }
  safe(o); return { id: id || Math.max(40, ...orders.map(x => x.id)) + 1, m: o.raw, s, lines: o.lines, sides: o.sides, allergy: o.allergy, day: o.day && +o.day, time: o.time, way: o.way, address: o.address, ask: o.ask, total: o.total, reply: reply(o) };
}
const seed = () => [['Double cheeseburger with no pickles and a cola for table 6', 1], ['3 chicken burgers and 2 fries, deliver to 8 Mill Lane by 8:15 pm', 0]].map(([m, s], i) => make(m, s, 41 + i)); if (!orders.length) orders = seed();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(orders)); } catch {} }, DO = ['Start cooking', 'Mark as ready', 'Hand it over', 'Done'];
function draw(fresh) {
  const L = $('#list'); L.textContent = '';
  for (const o of orders) {
    const li = el('li', 'o' + (o.id === fresh ? ' in' : '')), h = el('div', 'h'); h.append(el('strong', '', `No. ${o.id}, ${o.way === 'Delivery' ? 'delivery' : o.way === 'Pick up' ? 'pick up' : o.way ? o.way.toLowerCase() : 'new'}`), el('em', '', '€' + o.total)); li.append(h);
    if (o.allergy.length) { const a = el('div', 'alert', 'Allergy: ' + o.allergy.join(', ')); a.append(el('small', '', 'Call the customer before cooking')); li.append(a); }
    li.append(el('blockquote', '', `“${o.m}”`)); const u = el('ul');
    for (const l of o.lines) { const i = el('li'); i.append(el('b', '', l.n + ' × ' + l.name)); const ex = k => l.c[k] > 1 && l.extra.includes(k) ? 'extra ' : ''; i.append(el('span', '', capit(Object.entries(l.c).map(([k, q]) => l.extra.includes(k) && ['beef', 'chicken', 'veg'].includes(k) ? 'double ' + FOOD[k][0].toLowerCase() : l.own && q > 1 ? `${q} ${FOOD[k][0].toLowerCase()}` : ex(k) + FOOD[k][0].toLowerCase()).join(', ')) + `. ${BUNS[l.bun][0]}${l.bun === 'leaf' ? '' : ' bun'}, ${l.sauce === 'none' ? 'no' : SAUCES[l.sauce][0].toLowerCase()} sauce.`)); if (l.no.length) i.append(el('span', 'no', l.no.map(k => 'NO ' + FOOD[k][0].toLowerCase()).join(', '))); u.append(i); }
    for (const [k, n] of Object.entries(o.sides)) { const i = el('li'); i.append(el('b', '', `${n} × ${SIDES[k][0]}`)); u.append(i); } if (u.children.length) li.append(u);
    const d = el('dl'), add = (a, b, c) => { d.append(el('dt', '', a), el('dd', c, b)); }; if (o.ask.includes('what')) add('Burger', 'Ask the customer', 'ask'); add('When', (o.day ? dayName(new Date(o.day)) + (o.time ? ', ' : '') : '') + (o.time || (o.day ? '' : 'As soon as possible'))); add('Where', o.address || (o.ask.includes('way') ? 'Ask the customer' : o.way), o.ask.includes('way') ? 'ask' : ''); li.append(d);
    if (o.s === 0) { const q = el('div', 'r'); q.append(el('span', '', o.reply)); const b = el('button', '', o.sent ? 'Reply sent' : 'Send this reply'); b.disabled = !!o.sent; b.onclick = () => { o.sent = 1; save(); draw(); }; q.append(b); li.append(q); }
    const g = el('button', 'go', DO[o.s]); g.dataset.s = o.s; g.disabled = o.s > 2; g.onclick = () => { o.s++; save(); draw(); }; li.append(g); L.append(li);
  }
  const w = orders.filter(o => o.s === 0).length, v = orders.filter(o => o.s < 3).reduce((a, o) => a + o.total, 0); $('#sum').textContent = `${w} new, €${v} in open orders`; $('#badge').hidden = !w; $('#badge').textContent = w;
}
function send(m) {
  if (!m.trim()) { $('#msg').focus(); return; } const o = make(m, 0, 0, mine); orders.unshift(o); orders = orders.slice(0, 30); save(); draw(o.id); quiet();
  const l = o.lines[0]; if (l) st.set(order(l.c, l.bun, l.sauce)); $('#chat').replaceChildren(el('p', 'say me', o.m), el('p', 'say', o.reply)); $('#msg').value = ''; step('sent'); $('#panel').scrollTop = 0; return o;
}
$('#form').onsubmit = e => { e.preventDefault(); document.activeElement?.blur(); send($('#msg').value); };
$('#msg').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('#form').requestSubmit(); } };
const go = v => { B.dataset.view = v; $('#shop').inert = v === 'panel' && innerWidth < 900; }; $('#toPanel').onclick = $('#see').onclick = () => go('panel'); $('#toShop').onclick = () => go('shop'); $('#clear').onclick = () => { orders = []; orders = seed(); save(); draw(); };
start(); draw(); addEventListener('resize', () => { size(); if (innerWidth >= 900) go('shop'); }); await document.fonts.ready; size(); fit(1);
if (cap) Object.assign(window, { __tick: tick, __send: send, __step: step, __go: go, __title: title, __num: num, __st: st, __order: order, __fit: () => fit(1), __quiet: quiet, __mine: (m, k) => { mine = m && { name: '', ...m }; if (k) tab = k; if (m) { step('make'); apply(); } else asks(); },
  // the film: everything stacked but the bun, which swings at x
  __bun: x => { if (GAME[turn] !== 'top:sesame' || !hover) { start(); hold.remove(hover); for (const k of ['beef', 'cheese', 'tomato', 'lettuce']) st.push(k); turn = 4; next(); title('Land it 100% straight'); } hover.position.set(x, st.height + .75, 0); hover.rotation.z = -x * .05; num(match(x) + '%'); st.settle(); fit(1); r.render(sc, cam); }, __drop: drop,
  __one: k => { st.clear(); quiet(); dish.visible = false; const g = piece(k); hold.add(g); hold.rotation.set(.5, .5, 0); cam.clearViewOffset(); cam.aspect = W / H; cam.position.set(0, .1, k === 'cheese' ? 8.6 : 8); cam.lookAt(0, .1, 0); cam.updateProjectionMatrix(); r.render(sc, cam); hold.remove(g); } });
else { let a = performance.now(); const loop = b => { const dt = Math.min(.04, (b - a) / 1000); a = b; if (!(B.dataset.view === 'panel' && innerWidth < 900)) tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
window.__ready = true;
