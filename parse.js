// Turns a plain message into a kitchen order. Simple rules, no AI service: see the note in index.html.
import { FOOD, cost } from './foods.js';
export const MENU = { classic: ['Classic burger', { beef: 1, lettuce: 1, tomato: 1, onion: 1, pickle: 1 }], cheese: ['Cheeseburger', { beef: 1, cheese: 2, tomato: 1, onion: 1, pickle: 1 }], chicken: ['Chicken burger', { chicken: 1, lettuce: 1, tomato: 1, cheese: 1 }], veg: ['Falafel burger', { veg: 1, lettuce: 1, tomato: 1, onion: 1 }] };
export const SIDES = { fries: ['Fries', 4], rings: ['Onion rings', 5], lemonade: ['Lemonade', 3], cola: ['Cola', 3], water: ['Water', 2], shake: ['Milkshake', 5] };
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const PART = { beef: /\b(beef|patty|patties|meat)\b/, chicken: /\bchicken\b/, veg: /\bfalafels?\b/, cheese: /\bcheese\b/, lettuce: /\blettuce\b/, tomato: /\btomato(es)?\b/, onion: /\bonions?\b(?! rings?)/, pickle: /\b(pickles?|gherkins?)\b/ };
const SIDE = { fries: /\b(fries|chips)\b/, rings: /\bonion rings?\b/, lemonade: /\blemonades?\b/, cola: /\b(colas?|cokes?)\b/, water: /\bwaters?\b/, shake: /\b(milk ?shakes?|shakes?)\b/ };
const ALLERGY = { sesame: /\bsesame\b/, gluten: /\b(gluten|wheat|coeliac|celiac)\b/, dairy: /\b(dairy|milk|lactose)\b(?! ?shake)/, nuts: /\b(nuts?|peanuts?)\b/, egg: /\beggs?\b/ };
const Q = '(\\d{1,2}|' + Object.keys(NUM).join('|') + ')', num = s => s ? (NUM[s] || Math.min(40, +s)) : 1;
export function parse(raw, now = new Date()) {
  const t = raw.toLowerCase().replace(/[’]/g, "'").replace(/\b(?:cheese ?burger|burger with cheese)/g, 'cheeseburger'), o = { raw: raw.trim(), lines: [], sides: {}, allergy: [] };
  // allergies first: the kitchen must see them, and the burger changes to match
  const word = "(?:allerg(?:y|ic|ies)|intoleran\\w+|coeliac|celiac)", al = [...t.replace(/\bno allerg(?:y|ies)\b/g, ' ').matchAll(new RegExp(`(?:\\b\\w+ )?\\b${word}\\b[^.!?;]*`, 'g'))].map(m => m[0].split(/\b(?:no|without|extra|with|pick|deliver|burgers?|cheeseburgers?|fries)\b/)[0]).join(' ') + ' ' + (t.match(/\b(\w+)[- ]free\b/g) || []).join(' ');
  o.allergy = Object.keys(ALLERGY).filter(k => ALLERGY[k].test(al)); for (const k in PART) if (k !== 'cheese' && PART[k].test(al)) o.allergy.push(k); if (al.trim() && !o.allergy.length) o.allergy.push('see the message');
  const body = t.replace(/\b\w+[- ]free\b/g, ' ').replace(new RegExp(`(?:\\b(?:my|our|i|i'm|i am|she|he|she's|he's|we|they|one of us|someone)\\b[^.!?;,]{0,24}?)?(?:\\b(?:nut|peanut|sesame|egg|milk|dairy|gluten) )?\\b${word}\\b(?:\\s+to\\b[^.!?;,]*)?`, 'g'), ' ').replace(/ +/g, ' ');
  // each burger starts a new line; "no", "extra" and "double" belong to the burger they follow
  const re = new RegExp(`(?:\\b${Q}\\s+)?(?:x\\s*)?((?:(?:double|big|large|small|classic|beef|normal|regular|plain|chicken|veggie|vegetarian|vegan|falafel)\\s+)*)(cheeseburgers?|hamburgers?|burgers?|classics?)\\b`, 'g'), hits = [...body.matchAll(re)];
  hits.forEach((m, i) => { const txt = body.slice(m.index + m[0].length, hits[i + 1]?.index), kind = /chicken/.test(m[2]) ? 'chicken' : /veg|falafel/.test(m[2]) ? 'veg' : /cheeseb/.test(m[3]) ? 'cheese' : 'classic', c = { ...MENU[kind][1] }, no = [], extra = []; let n = num(m[1]);
    if (/\bdouble\b/.test(m[2])) { const p = kind === 'chicken' ? 'chicken' : kind === 'veg' ? 'veg' : 'beef'; c[p] = 2; extra.push(p); }
    const neg = [...txt.matchAll(/\b(?:no|without|hold the|skip the)\b([^.!?;,]*(?:, ?(?:no )?(?:or|and)?[^.!?;,]*)?)/g)].map(x => x[1].split(/\b(?:extra|with|please|pick|deliver|at|by|fries|chips)\b/)[0]).join(' | '), pos = [...txt.matchAll(/\b(?:extra|more|double|add|with)\b([^.!?;,]*)/g)].map(x => x[1].split(/\b(?:no|without|pick|deliver|fries|chips)\b/)[0]).join(' | ');
    for (const k in PART) if (PART[k].test(neg)) { delete c[k]; no.push(k); } else if (PART[k].test(pos)) { c[k] = (c[k] || 0) + 1; extra.push(k); }
    o.lines.push({ n, name: MENU[kind][0], c, no, extra, bun: 'sesame', sauce: 'house' }); });
  for (const k in SIDE) { const m = body.match(new RegExp(`(?:\\b${Q}\\s+(?:x\\s*)?(?:portions? of |large |small )?)?(?:${SIDE[k].source})`)); if (m) o.sides[k] = num(m[1]); }
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), wd = DAYS.findIndex(x => new RegExp('\\b' + x + '\\b').test(t)); if (/\btomorrow\b/.test(t)) d.setDate(d.getDate() + 1); else if (wd >= 0) d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7 || 7)); if (+d !== +new Date(now.getFullYear(), now.getMonth(), now.getDate())) o.day = d;
  const h = t.match(/\b(?:by|before|at|around|for)\s+(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)\b/) || t.match(/\b(?:by|before|at|around|for)\s+(\d{1,2})[:.](\d\d)\b/); if (h) o.time = h[1] + (h[2] ? ':' + h[2] : '') + (h[3] ? ' ' + h[3] : '');
  const tb = t.match(/\btable (\d{1,3})\b/); if (tb) o.way = 'Table ' + tb[1]; else if (/\b(pick ?up|collect|pick (?:it|them) up|come by|take ?away)\b/.test(t)) o.way = 'Pick up'; else if (/\bdeliver/.test(t)) o.way = 'Delivery';
  const ad = raw.match(/\b(?:to|at)\s+(\d+[a-z]?\s+[A-Z][\w']+(?:\s+[A-Z][\w']+)*)/) || raw.match(/\b(?:to|at)\s+([A-Z][\w']+(?:\s+[A-Z][\w']+)*\s+\d+[a-z]?)\b/); if (ad && !tb) { o.address = ad[1]; o.way = 'Delivery'; }
  return o;
}
export function safe(o) { for (const l of o.lines) { if (o.allergy.includes('sesame') && ['sesame', 'black'].includes(l.bun)) l.bun = 'plain'; if (o.allergy.includes('gluten')) l.bun = 'leaf'; if (o.allergy.includes('dairy') && l.c.cheese) { delete l.c.cheese; l.no.includes('cheese') || l.no.push('cheese'); } for (const k of o.allergy) if (FOOD[k]) { delete l.c[k]; l.no.includes(k) || l.no.push(k); } } o.ask = []; if (!o.lines.length && !Object.keys(o.sides).length) o.ask.push('what'); if (!o.way || o.way === 'Delivery' && !o.address) o.ask.push('way'); o.total = o.lines.reduce((a, l) => a + l.n * cost(l.c), 0) + Object.entries(o.sides).reduce((a, [k, n]) => a + SIDES[k][1] * n, 0); return o; }
export const dayName = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const plural = (n, s) => `${n} ${n > 1 && !/s$/.test(s) ? s + 's' : s}`;
export function reply(o) {
  if (o.ask.includes('what')) return 'Thank you! Which burger would you like, and how many?';
  const what = [...o.lines.map(l => plural(l.n, l.name.toLowerCase())), ...Object.entries(o.sides).map(([k, n]) => (/s$/.test(SIDES[k][0]) && n < 2 ? SIDES[k][0].toLowerCase() : plural(n, SIDES[k][0].toLowerCase())))], list = what.length > 1 ? what.slice(0, -1).join(', ') + ' and ' + what.at(-1) : what[0];
  return `Thank you! ${list[0].toUpperCase() + list.slice(1)}, €${o.total} in total${o.day || o.time ? ', ready' + (o.day ? ' on ' + dayName(o.day) : '') + (o.time ? ' at ' + o.time : '') : ''}.${o.allergy.length ? ` The kitchen will call you about the ${o.allergy[0] === 'see the message' ? '' : o.allergy.join(' and ') + ' '}allergy before cooking.` : ''}${o.ask.includes('way') ? o.way === 'Delivery' ? ' Where should we deliver it?' : ' Should we deliver it, or will you pick it up?' : ''}`;
}
