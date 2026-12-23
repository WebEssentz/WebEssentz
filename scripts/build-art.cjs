// Regenerates assets/*.svg. Text is outlined so it looks the same on every device.
//   npm i --no-save opentype.js@1.3.4 @fontsource/geist-sans
//   node scripts/build-art.cjs
const fs = require('fs'), path = require('path');
const opentype = require('opentype.js');
const font = w => {
  const b = fs.readFileSync(require.resolve(`@fontsource/geist-sans/files/geist-sans-latin-${w}-normal.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = { 400: font(400), 500: font(500), 600: font(600) };
const OUT = path.join(__dirname, '..', 'assets');

// Below the hero the page is neutral (GitHub's own greys). Blue only marks what the AI touches.
const THEMES = {
  light: {
    fg: '#0b1a29', mut: '#51606f', hot: '#1590ea', on: '#ffffff', cell: '#e9eef3', line: '#d5dde5', dot: '#d9e0e7', surf: '#f6f8fa', scr: '#ffffff', bars: '#d3e9fb', flash: '#9bd6ff', sel: .2, tile: '#dfe7ee', lt: '#eef2f6', dk: '#c9dcec', pbl: '#0b1a29',
    sky: ['#1590ea', '#5dbbfa', '#cfecff'], grid: .2, cloud: '#ffffff', far: .42, near: .92, bar: '#ffffff', barline: '#ffffff', stars: 0,
    cur: '#0b1a29', curline: '#ffffff', tag: '#1590ea', tagtx: '#ffffff', s0: '#1590ea', s1: '#7ccaff',
  },
  dark: {
    fg: '#f0f6fc', mut: '#a5b0bc', hot: '#4db2ff', on: '#04182d', cell: '#1f262f', line: '#30363d', dot: '#2b323b', surf: '#151b23', scr: '#1f262f', bars: '#33506b', flash: '#ffffff', sel: .38, tile: '#2a323d', lt: '#3a4654', dk: '#232c37', pbl: '#c3ced9',
    sky: ['#0a2f8c', '#1569dc', '#6cc6ff'], grid: .15, cloud: '#d2ecff', far: .3, near: .8, bar: '#0b2a5c', barline: '#67c6ff', stars: 1,
    cur: '#ffffff', curline: '#0d1117', tag: '#4db2ff', tagtx: '#04182d', s0: '#1c7fe0', s1: '#6cc6ff',
  },
};

const n = v => +v.toFixed(2);
function text(s, x, y, size, { w = 400, track = 0, anchor = 'start', cls = 'fg', attr = '' } = {}) {
  const f = F[w], o = { kerning: true, letterSpacing: track };
  if (anchor === 'middle') x -= f.getAdvanceWidth(s, size, o) / 2;
  return `<path class="${cls}"${attr} d="${f.getPath(s, x, y, size, o).toPathData(1)}"/>`;
}
const cell = (x, y, s, r, cls, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${s}" height="${s}" rx="${r}" class="${cls}"${extra}/>`;
// a looping animation written in seconds instead of percentages; base styles are always the finished picture
const timeline = T => {
  const css = [];
  return {
    css, add(name, stops, ease = 'linear') {
      css.push(`@keyframes ${name}{${stops.map(([t, s]) => `${n(t / T * 100)}%{${s}}`).join('')}}.${name}{animation:${name} ${T}s ${ease} infinite}`);
      return name;
    },
    // visible between a and b, popping in with a little overshoot
    pop(name, a, b) { return this.add(name, [[0, 'opacity:0;transform:scale(.4)'], [a, 'opacity:0;transform:scale(.4)'], [a + .18, 'opacity:1;transform:scale(1.06)'], [a + .32, 'opacity:1;transform:none'], [b, 'opacity:1;transform:none'], [b + .3, 'opacity:0;transform:none'], [T, 'opacity:0;transform:scale(.4)']]); },
    fade(name, a, b, o = 1) { return this.add(name, [[0, 'opacity:0'], [a, 'opacity:0'], [a + .15, `opacity:${o}`], [b, `opacity:${o}`], [b + .2, 'opacity:0'], [T, 'opacity:0']]); },
    path(name, pts) { return this.add(name, pts.map(([t, x, y, e = 'cubic-bezier(.5,0,.2,1)']) => [t, `transform:translate(${n(x)}px,${n(y)}px);animation-timing-function:${e}`])); },
  };
};
const cursor = (cls, x, y, tag, press = '') => {
  const w = tag ? F[600].getAdvanceWidth(tag, 20) + 24 : 0;
  return `<g class="${cls}" style="transform:translate(${x}px,${y}px)"><g class="${press}"><path class="cur" d="M0 0V25.500L6.600 19.600 10.800 28.800 15.600 26.600 11.500 17.600 20.200 17.200Z"/>`
    + (tag ? `<rect class="tag" x="17" y="27" width="${n(w)}" height="34" rx="11"/>${text(tag, 29, 51, 20, { w: 600, cls: 'tagtx' })}` : '') + '</g></g>';
};
const pressAt = (tl, name, times, T) => tl.add(name, [[0, 'transform:none'], ...times.flatMap(t => [[t - .12, 'transform:none'], [t, 'transform:scale(.8)'], [t + .16, 'transform:none']]), [T, 'transform:none']]);

function svg(name, w, h, label, css, body, box = `0 0 ${w} ${h}`) {
  for (const [t, c] of Object.entries(THEMES)) {
    const fill = k => `.${k}{fill:${c[k]}}`;
    const base = ['fg', 'mut', 'hot', 'on', 'cell', 'tag', 'tagtx', 'scr', 'cloud', 'dot', 'bars', 'surf'].map(fill).join('') + `.ink{fill:#04182d}.wh{fill:#fff}`
      + `.ln{fill:none;stroke:${c.line}}.lh{fill:none;stroke:${c.hot}}.lm{fill:none;stroke:${c.mut}}.lf{fill:none;stroke:${c.fg}}.cur{fill:${c.cur};stroke:${c.curline};stroke-width:2.200;stroke-linejoin:round;paint-order:stroke}`;
    const defs = '';
    const use = v => typeof v === 'function' ? v(c) : v;
    fs.writeFileSync(path.join(OUT, `${name}-${t}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" role="img" aria-label="${label}"><title>${label}</title><style>${base}${use(css)}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>${defs}${use(body)}</svg>`);
  }
}
/* ---------- hero: the agent types the name onto a 53-week contribution graph ---------- */
{
  const G = {
    O: ['01110','10001','10001','10001','10001','10001','01110'], N: ['10001','11001','11001','10101','10011','10011','10001'],
    Y: ['10001','10001','01010','00100','00100','00100','00100'], E: ['11111','10000','10000','11110','10000','10000','11111'],
    R: ['11110','10001','10001','11110','10100','10010','10001'], I: ['11111','00100','00100','00100','00100','00100','11111'],
    K: ['10001','10010','10100','11000','10100','10010','10001'], A: ['01110','10001','10001','11111','10001','10001','10001'],
    M: ['10001','11011','10101','10101','10001','10001','10001'],
  };
  const W = 846, H = 420, T = 16, P = 14, X = 53, Y = 88, word = 'ONYERIKAM', cols = word.length * 6 - 1;
  if (cols !== 53) throw Error('expected 53 columns');
  const tl = timeline(T);
  // typed one letter at a time, slightly unevenly, and backspaced before the loop restarts
  const OFF = 14.6, key = [0, .24, .45, .72, .93, 1.17, 1.36, 1.63, 1.84].map(t => 3.15 + t), del = i => OFF + (8 - i) * .07;
  let lit = '';
  const beam = [[0, 'transform:translateX(0px);opacity:0'], [2.6, 'transform:translateX(0px);opacity:0'], [2.61, 'transform:translateX(0px);opacity:1']];
  const hop = (t, from, to) => beam.push([t, `transform:translateX(${from * 6 * P}px);opacity:1`], [t + .01, `transform:translateX(${to * 6 * P}px);opacity:1`]);
  [...word].forEach((ch, i) => {
    let g = '';
    for (let c = 0; c < 5; c++) for (let r = 0; r < 7; r++) if (G[ch][r][c] === '1') g += cell(X + (i * 6 + c) * P, Y + r * P, 12, 3, 'wh');
    tl.add('k' + i, [[0, 'opacity:0'], [key[i], 'opacity:0'], [key[i] + .01, 'opacity:1'], [del(i), 'opacity:1'], [del(i) + .01, 'opacity:0'], [T, 'opacity:0']]);
    lit += `<g class="k${i}">${g}</g>`; hop(key[i], i, i + 1);
  });
  for (let i = 8; i >= 0; i--) hop(del(i), i + 1, i);
  beam.push([OFF + .75, 'transform:translateX(0px);opacity:1'], [OFF + .8, 'transform:translateX(0px);opacity:0'], [T, 'transform:translateX(0px);opacity:0']);
  tl.add('bm', beam);
  lit += `<g class="bm" style="transform:translateX(${9 * 6 * P}px)"><rect class="wh bl" x="${X - 5}" y="${Y - 5}" width="4" height="${7 * P + 8}" rx="2"/></g>`;
  // the instruction, typed
  const say = 'write my name in the sky', bx = 153, by = 226, bw = 540, bh = 76; let x = bx + 28, typed = '';
  const caret = [[0, `transform:translate(0px)`]];
  [...say].forEach((ch, i) => {
    const t = .3 + i * .075, a = F[400].getAdvanceWidth(ch, 34);
    if (ch !== ' ') { tl.add('t' + i, [[0, 'opacity:0'], [t, 'opacity:0'], [t + .01, 'opacity:1'], [OFF + .4, 'opacity:1'], [OFF + .5, 'opacity:0'], [T, 'opacity:0']]); typed += text(ch, x, by + 49, 34, { cls: 'fg t' + i }); }
    x += a;
    caret.push([t, `transform:translate(${n(x - bx - 28 - a)}px)`], [t + .01, `transform:translate(${n(x - bx - 28)}px)`]);
  });
  const end = x - bx - 28;
  caret.push([OFF + .45, `transform:translate(${n(end)}px)`], [OFF + .5, 'transform:translate(0px)'], [T, 'transform:translate(0px)']);
  tl.add('ct', caret);
  const btn = [bx + bw - 38, by + bh / 2];
  const pts = [[0, 720, 350], [.7, 720, 350], [2.25, btn[0] - 2, btn[1] - 2], [2.65, btn[0] - 2, btn[1] - 2], [3.5, 724, 262], [14.6, 724, 262], [T, 720, 350]];
  tl.path('mv', pts); pressAt(tl, 'pr', [2.45], T);
  tl.add('rp', [[0, 'transform:scale(0);opacity:0'], [2.45, 'transform:scale(.3);opacity:.9'], [3.1, 'transform:scale(1.700);opacity:0'], [T, 'transform:scale(0);opacity:0']]);
  // cloud shapes are cut out of the same grid as the name
  const blob = (rows, gx, gy) => rows.map(([a, len], i) => `M${gx + a * P} ${gy + i * P}h${len * P}v${P}h${-len * P}z`).join('');
  const bank = (f, o) => { let d = ''; for (let c = -1; c < 60; c++) { const h = Math.max(1, Math.round(f(c))); d += `M${11 + c * P - P} ${H + 6 - h * P}h${P}v${h * P}h${-P}z`; } return `<path d="${d}" fill="url(#px)" opacity="${o}"/>`; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({ length: 46 }, (_, i) => { const s = [2, 2, 3, 4][i % 4]; return `<rect x="${n(rnd() * W)}" y="${n(rnd() * 300)}" width="${s}" height="${s}" rx=".8" fill="#fff" opacity="${n(.35 + rnd() * .5)}"${i % 3 ? '' : ` class="tw" style="animation-delay:-${n(rnd() * 4)}s"`}/>`; }).join('');
  const drift = (d, dur, delay, o) => `<g style="animation:dr ${dur}s linear -${delay}s infinite"><path d="${d}" fill="url(#px)" opacity="${o}"/></g>`;
  svg('hero', W, H, 'An agent cursor types: write my name in the sky. Then it types Onyerikam onto a contribution graph.', c => tl.css.join('')
    + `@keyframes dr{from{transform:translateX(-260px)}to{transform:translateX(${W + 40}px)}}@keyframes tw{50%{opacity:.1}}.tw{animation:tw 4s ease-in-out infinite}@keyframes bl{50%{opacity:0}}.bl{animation:bl 1s steps(1) infinite}.rp{transform-origin:${btn[0]}px ${btn[1]}px}.bar{fill:${c.bar};stroke:${c.barline}}@keyframes bb{50%{transform:translateY(7px)}}.b1{animation:bb 9s ease-in-out infinite}`,
    c => `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${c.sky[0]}"/><stop offset=".55" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/></linearGradient><clipPath id="cp"><rect width="${W}" height="${H}" rx="18"/></clipPath>`
    + `<pattern id="px" width="${P}" height="${P}" x="11" y="4" patternUnits="userSpaceOnUse"><rect width="12" height="12" rx="3" fill="${c.cloud}"/></pattern><pattern id="gr" width="${P}" height="${P}" x="11" y="4" patternUnits="userSpaceOnUse"><rect width="12" height="12" rx="3" fill="#fff"/></pattern></defs>`
    + `<g clip-path="url(#cp)"><rect width="${W}" height="${H}" fill="url(#sky)"/>${c.stars ? stars : ''}`
    + drift(blob([[3, 4], [1, 9], [0, 13]], 11, 18), 95, 20, c.far) + drift(blob([[2, 5], [0, 10]], 11, 200), 70, 52, c.far) + drift(blob([[4, 3], [1, 8], [0, 11]], 11, 256), 120, 100, c.far)
    + `<g class="b1">${bank(q => 4.2 + 2.1 * Math.sin(q * .33 + 1) + 1.2 * Math.sin(q * .81), c.far)}</g>${bank(q => 2.4 + 1.5 * Math.sin(q * .27 + 4) + .9 * Math.sin(q * .7 + 2), c.near)}`
    + `<rect x="${X}" y="${Y}" width="${cols * P - 2}" height="${7 * P - 2}" fill="url(#gr)" opacity="${c.grid}"/>${lit}`
    + `<rect class="bar" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="38"/>${typed}<g class="ct" style="transform:translate(${n(end)}px)"><rect class="hot bl" x="${bx + 30}" y="${by + 20}" width="3" height="36" rx="1.200"/></g>`
    + `<circle class="hot" cx="${btn[0]}" cy="${btn[1]}" r="26"/><path d="M${btn[0]} ${btn[1] + 8}v-16m-7 7l7-7 7 7" fill="none" stroke="${c.on}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle class="rp" cx="${btn[0]}" cy="${btn[1]}" r="30" fill="none" stroke="#fff" stroke-width="3" opacity="0"/>${cursor('mv', 724, 262, 'agent', 'pr')}</g>`);
}

/* ---------- statement: the agent selects the words that matter ---------- */
function statement(name, W, size, lines, sub, subSize, top) {
  const T = 9, tl = timeline(T), lh = size * 1.08, last = lines.length - 1, o = { kerning: true, letterSpacing: -.05 };
  const base = i => top + size * .8 + i * lh, w = F[600].getAdvanceWidth(lines[last], size, o);
  if (Math.max(...lines.map(l => F[600].getAdvanceWidth(l, size, o))) > W - 8) throw Error('statement too wide');
  for (const l of sub) if (F[400].getAdvanceWidth(l, subSize) > W - 4) throw Error('sub too wide: ' + l);
  const y0 = base(last) - size * .84, y1 = base(last) + size * .24, x1 = w + 6, subY = y1 + subSize * 1.7, H = Math.ceil(subY + (sub.length - 1) * subSize * 1.45 + 24);
  const rest = [Math.min(x1 - 2, W - 24), y1 - size * .2], away = [Math.min(W - 40, x1 + 60), top + 8];
  tl.path('hc', [[0, ...away], [.4, ...away], [1.2, 2, y0 + size * .5], [1.45, 2, y0 + size * .5], [2.5, ...rest], [7.9, ...rest], [T, ...away]]); pressAt(tl, 'hp', [1.35], T);
  tl.add('hs', [[0, 'transform:scaleX(0);opacity:1'], [1.45, 'transform:scaleX(0);opacity:1;animation-timing-function:cubic-bezier(.5,0,.2,1)'], [2.5, 'transform:none;opacity:1'], [7.9, 'transform:none;opacity:1'], [8.2, 'transform:none;opacity:0'], [T, 'transform:none;opacity:0']]);
  svg(name, W, H, 'I build AI that does things. ' + sub.join(' '), tl.css.join(''), c => `<rect class="hot hs" fill-opacity="${c.sel}" y="${n(y0)}" width="${n(x1)}" height="${n(y1 - y0)}"/>`
    + lines.map((l, i) => text(l, 0, base(i), size, { w: 600, track: -.05 })).join('')
    + sub.map((l, i) => text(l, 1, subY + i * subSize * 1.45, subSize, { cls: 'mut', track: -.01 })).join('') + cursor('hc', n(rest[0]), n(rest[1]), '', 'hp'));
}
statement('statement', 846, 112, ['I build AI that', 'does things.'], ['It designs screens, moves the mouse, and beats me at my own games.'], 26, 84);
statement('statement-m', 412, 66, ['I build AI', 'that does', 'things.'], ['It designs screens, moves the', 'mouse, and beats me at my', 'own games.'], 27, 44);

/* ---------- Palm: a sketch goes in, Frond designs the screen ---------- */
{
  const W = 846, H = 740, T = 13, END = 11.8, tl = timeline(T), A = [128, 78], B = [424, 78], fw = 184, fh = 304;
  const at = (dx, dy) => [B[0] + dx, B[1] + dy];
  tl.path('fc', [[0, 366, 372], [.5, 366, 372], [1.1, A[0] - 10, A[1] - 10], [1.35, A[0] - 10, A[1] - 10], [2.3, A[0] + fw + 10, A[1] + fh + 10], [2.7, A[0] + fw + 10, A[1] + fh + 10],
    [3.3, B[0], B[1]], [3.45, B[0], B[1]], [4.2, B[0] + fw, B[1] + fh], [4.4, B[0] + fw, B[1] + fh], [4.9, ...at(120, 66)], [5.2, ...at(120, 66)], [5.7, ...at(78, 112)], [6, ...at(78, 112)], [6.5, ...at(140, 196)], [6.8, ...at(140, 196)], [7.3, ...at(112, 268)], [7.6, ...at(112, 268)], [8.4, ...at(-105, 246)], [END, ...at(-105, 246)], [T, 366, 372]]);
  pressAt(tl, 'fp', [1.25, 3.38, 5.05, 5.85, 6.65, 7.45], T);
  const grow = (nm, a, b, off) => tl.add(nm, [[0, 'transform:scale(0);opacity:0'], [a, 'transform:scale(0);opacity:1;animation-timing-function:cubic-bezier(.5,0,.2,1)'], [b, 'transform:none;opacity:1'], [off, 'transform:none;opacity:1'], [off + .3, 'transform:none;opacity:0'], [T, 'transform:scale(0);opacity:0']]);
  grow('mq', 1.35, 2.3, 3.1); grow('fr', 3.45, 4.2, END);
  tl.pop('p1', 5.05, END); tl.pop('p2', 5.85, END); tl.pop('p3', 6.65, END); tl.pop('p4', 7.45, END);
  const petals = [0, 90, 180, 270].map(r => `<path class="fg" transform="rotate(${r} 24 24)" d="M1 12C1 6 6 1 12 1H22V22H1Z"/>`).join('');
  const [ax, ay] = A, [x, y] = B;
  const sketch = `<g class="lm" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 5"><path d="M${ax + 3} ${ay + 9}q-1-7 9-8l161-1q9 1 9 11l2 281q-1 10-11 10l-160 2q-10-1-10-11z"/><path d="M${ax + 1} ${ay + 134}q90-5 182 1"/></g>`
    + `<g class="lm" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M${ax + 128} ${ay + 26}c18-3 28 9 26 21-2 14-18 20-29 14-13-7-12-29 3-35z"/><path d="M${ax + 20} ${ay + 88}q26-5 60 0M${ax + 21} ${ay + 106}q18 3 40-1"/>`
    + [0, 1, 2, 3, 4].map(i => `<path d="M${ax + 24 + i * 29} ${ay + 218}l1-${[28, 44, 54, 38, 24][i]} 16 1 0 ${[28, 44, 54, 38, 24][i]}z"/>`).join('') + `<path d="M${ax + 21} ${ay + 246}l141-2 1 35-142 2z"/><path d="M${ax + 62} ${ay + 263}q30-4 58 0"/></g>`;
  const ui = c => `<g class="fr" style="transform-origin:${x}px ${y}px"><rect class="scr" x="${x}" y="${y}" width="${fw}" height="${fh}" rx="20"/><rect class="lh" x="${x}" y="${y}" width="${fw}" height="${fh}" rx="20" stroke-width="2"/></g>`
    + `<g class="p1 o"><path d="M${x + 1} ${y + 134}V${y + 20}a19 19 0 0 1 19-19h${fw - 40}a19 19 0 0 1 19 19V${y + 134}z" fill="url(#wx)"/><circle cx="${x + 141}" cy="${y + 38}" r="19" fill="#fff"/><path d="M${x + 104} ${y + 61}a11 11 0 0 1 4-21 16 16 0 0 1 30-3 12 12 0 0 1 6 24z" fill="#fff" opacity=".72"/></g>`
    + `<g class="p2 o">${text('24°', x + 17, y + 98, 50, { w: 500, track: -.04, cls: 'wh' })}${text('Clear skies', x + 20, y + 120, 15, { w: 500, cls: 'wh' })}</g>`
    + `<g class="p3 o">${[34, 50, 60, 44, 28].map((h, i) => `<rect class="${i === 2 ? 'hot' : 'bars'}" x="${x + 20 + i * 30}" y="${y + 222 - h}" width="24" height="${h}" rx="7"/>`).join('')}</g>`
    + `<g class="p4 o"><rect class="hot" x="${x + 20}" y="${y + 242}" width="144" height="40" rx="20"/>${text('Go outside', x + 92, y + 267.500, 16, { w: 600, anchor: 'middle', cls: 'on' })}</g>`;
  const label = 'Palm. Turn ideas into interfaces, instantly. Sketch a screen and Frond, its agent, designs it. Palm is a private repo.';
  const css = tl.css.join('') + `.o{transform-box:fill-box;transform-origin:center}.mq{transform-origin:${ax - 10}px ${ay - 10}px}`;
  const defs = c => `<defs><pattern id="dt" width="20" height="20" patternUnits="userSpaceOnUse"><circle class="dot" cx="10" cy="10" r="1.200"/></pattern><linearGradient id="wx" x2="0" y2="1"><stop stop-color="${c.s0}"/><stop offset="1" stop-color="${c.s1}"/></linearGradient></defs>`;
  const canvas = c => text('Your sketch', ax + 1, ay - 20, 20, { w: 500, cls: 'mut' }) + text('What Frond makes', x + 1, y - 20, 20, { w: 500, cls: 'hot' }) + sketch
    + `<g class="mq" opacity="0"><rect class="hot" opacity=".13" x="${ax - 10}" y="${ay - 10}" width="${fw + 20}" height="${fh + 20}" rx="4"/><rect class="lh" x="${ax - 10}" y="${ay - 10}" width="${fw + 20}" height="${fh + 20}" rx="4" stroke-width="2"/></g>`
    + ui(c) + cursor('fc', ...at(-105, 246), 'Frond', 'fp');
  const badge = (a, b) => `<rect class="surf" x="${a}" y="${b}" width="170" height="40" rx="20"/><rect class="ln" x="${a}" y="${b}" width="170" height="40" rx="20" stroke-width="1.500"/><rect class="fg" x="${a + 17}" y="${b + 18}" width="15" height="12" rx="3"/><path d="M${a + 20.5} ${b + 18}v-3.500a4 4 0 0 1 8 0v3.500" fill="none" class="lf" stroke-width="2.200"/>${text('Private repo', a + 41, b + 27, 20, { w: 600 })}`;
  const shot = (y0, w, h, box, c) => `<rect class="surf" x=".5" y="${y0}.5" width="${w - 1}" height="${h - 1}" rx="14"/><rect x=".5" y="${y0}.5" width="${w - 1}" height="${h - 1}" rx="14" fill="url(#dt)"/><rect class="ln" x=".5" y="${y0}.5" width="${w - 1}" height="${h - 1}" rx="14"/><svg y="${y0}" width="${w}" height="${h}" viewBox="${box}">${canvas(c)}</svg>`;
  const mark = (a, b, z) => `<svg x="${a}" y="${b}" width="${z}" height="${z}" viewBox="0 0 48 48">${petals}</svg>`;
  svg('palm', W, H, label, css, c => defs(c) + mark(0, 107, 42) + text('Palm', 56, 146, 56, { w: 600, track: -.045 }) + badge(200, 109) + text('Turn ideas into interfaces, instantly.', 1, 188, 26, { cls: 'mut', track: -.01 }) + shot(222, W, 515, '0 0 736 448', c));
  svg('palm-m', 412, 538, label, css, c => defs(c) + mark(0, 59, 42) + text('Palm', 55, 98, 54, { w: 600, track: -.045 }) + text('Turn ideas into interfaces,', 1, 143, 27, { cls: 'mut', track: -.01 }) + badge(194, 60) + text('instantly.', 1, 181, 27, { cls: 'mut', track: -.01 }) + shot(208, 412, 328, '102 26 532 424', c));
}

/* ---------- block-dreamer: six legal moves ending in a 5-line clear ---------- */
{
  const W = 846, H = 520, P = 46, S = 42, X0 = 0, Y0 = 110, T = 13, STEP = 1.55, CLEAR = 6 * STEP + .15, tl = timeline(T);
  const rect = (h, w) => Array.from({ length: h * w }, (_, i) => [Math.floor(i / w), i % w]);
  const moves = [[[[0,0],[1,0],[2,0],[2,1],[2,2]], 2, 0], [rect(2,2), 0, 3], [rect(3,3), 2, 5], [rect(2,2), 2, 1], [rect(3,2), 5, 3], [rect(3,2), 2, 3]];
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const board = Array.from({ length: 8 }, () => Array(8).fill(0));
  const fits = (p, r, c) => p.every(([a, b]) => r + a < 8 && c + b < 8 && !board[r + a][c + b]);
  const mid = (p, r, c) => [X0 + (c + p.reduce((s, q) => s + q[1], 0) / p.length + .5) * P, Y0 + (r + p.reduce((s, q) => s + q[0], 0) / p.length + .5) * P];
  const draw = (p, r, c, cls, f = () => '') => p.map(([a, b]) => cell(X0 + (c + b) * P, Y0 + (r + a) * P, S, 8, cls + f(r + a, c + b))).join('');
  let body = ''; const pts = [[0, 384, 452]], press = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) body += cell(X0 + c * P, Y0 + r * P, S, 8, 'cell');
  moves.forEach(([p, r, c], i) => {
    if (!fits(p, r, c)) throw Error('illegal move ' + i);
    const t0 = i * STEP + .15, spots = [], picks = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if ((a !== r || b !== c) && fits(p, a, b)) spots.push([a, b]);
    while (picks.length < 2 && spots.length) picks.push(spots.splice(Math.floor(rnd() * spots.length), 1)[0]);
    [...picks, [r, c]].forEach(([a, b], k, all) => {        // the options it imagines, under the cursor
      const s = t0 + .12 + k * .36, e = k === all.length - 1 ? t0 + 1.24 : s + .3;
      tl.add(`g${i}${k}`, [[0, 'opacity:0'], [s, 'opacity:0'], [s + .07, 'opacity:.36'], [e - .04, 'opacity:.36'], [e, 'opacity:0'], [T, 'opacity:0']]);
      body += `<g opacity="0" class="g${i}${k}">${draw(p, a, b, 'hot')}</g>`;
      pts.push([s + .06, ...mid(p, a, b)], [s + .24, ...mid(p, a, b)]);
    });
    const land = t0 + 1.16; press.push(land); pts.push([land + .1, ...mid(p, r, c)]);
    tl.add('m' + i, [[0, 'opacity:0'], [land, 'opacity:0'], [land + .1, 'opacity:1'], [T, 'opacity:1']]);
    body += `<g${i === 5 ? ' opacity=".35"' : ''} class="m${i}">${draw(p, r, c, 'hot', (a, b) => ' c' + Math.round(Math.hypot(a - 3, b - 3.5)))}</g>`;
    p.forEach(([a, b]) => board[r + a][c + b] = 1);
  });
  const R8 = [0,1,2,3,4,5,6,7], full = R8.filter(r => board[r].every(Boolean)).length + R8.filter(c => board.every(r => r[c])).length;
  if (full !== 5) throw Error('expected 5 lines, got ' + full);
  for (let d = 0; d <= 5; d++) { const s = CLEAR + .1 + d * .09; tl.add('c' + d, [[0, 'transform:none;fill:HOT'], [s, 'transform:none;fill:HOT'], [s + .12, 'transform:scale(1.08);fill:FLASH'], [s + .45, 'transform:scale(0);fill:FLASH'], [T, 'transform:scale(0);fill:FLASH']]); }
  tl.fade('w', CLEAR + .9, T - .7);
  pts.push([CLEAR + 1.1, 384, 452], [T, 384, 452]); tl.path('bc', pts); pressAt(tl, 'bp', press, T);
  body += `<g opacity="0" class="w">${text('5 lines', X0 + 4 * P - 2, Y0 + 4 * P + 13, 48, { w: 600, track: -.03, anchor: 'middle', cls: 'hot' })}</g>`;
  const stat = (v, l, x, y, cls) => text(v, x, y, 66, { w: 600, track: -.05, cls }) + text(l, x + 2, y + 32, 24, { cls: 'mut', track: -.01 });
  const button = (a, b, w) => `<rect class="hot" x="${a}" y="${b}" width="${w}" height="58" rx="29"/>${text('Play against it', a + w / 2, b + 37, 24, { w: 600, anchor: 'middle', cls: 'on', track: -.01 })}`;
  const label = 'block-dreamer dreams ahead, then beats me. It averages about 3,800 against my best of about 1,000. A 711 KB model, trained on 60 million games. Play against it.';
  const css = c => tl.css.join('').replace(/HOT/g, c.hot).replace(/FLASH/g, c.flash) + '.bd rect{transform-box:fill-box;transform-origin:center}';
  const game = `<g class="bd">${body}</g>${cursor('bc', 384, 452, '', 'bp')}`;
  svg('block-dreamer', W, H, label, css, text('block-dreamer', 428, 152, 56, { w: 600, track: -.045 }) + text('It dreams ahead, then beats me.', 430, 194, 26, { cls: 'mut', track: -.01 })
    + stat('3,800', 'its average', 428, 292, 'hot') + stat('1,000', 'my best', 652, 292, 'fg') + text('711 KB, trained on 60M games.', 430, 380, 24, { cls: 'mut', track: -.01 }) + button(428, 416, 216) + game);
  svg('block-dreamer-m', 412, 800, label, css, text('block-dreamer', 0, 98, 54, { w: 600, track: -.045 }) + text('It dreams ahead, then beats me.', 1, 141, 26, { cls: 'mut', track: -.01 })
    + stat('3,800', 'its average', 0, 634, 'hot') + stat('1,000', 'my best', 220, 634, 'fg') + button(0, 706, 412) + `<g transform="translate(0 62)">${game}</g>`);
}

const para = (lines, x, y, size) => lines.map((l, i) => text(l, x, y + i * size * 1.42, size, { cls: 'mut', track: -.01 })).join('');
const title = (s, x, y, size = 56) => text(s, x, y, size, { w: 600, track: -.045 });

/* ---------- Subzero: a scrambled rack solves itself into the name ---------- */
function subzero(name, W, size, top, lines, fs) {
  const T = 9, tl = timeline(T), pitch = (W - size) / 6, slot = [2, 5, 0, 6, 3, 1, 4], pts = [1, 1, 3, 10, 1, 1, 1];
  const tiles = [...'SUBZERO'].map((ch, i) => {
    const dx = (slot[i] - i) * pitch, a = 1.1 + i * .34, z = ch === 'Z', E = ';animation-timing-function:cubic-bezier(.45,0,.2,1)', home = `transform:translate(${n(dx)}px,0px)`;
    tl.add('t' + i, [[0, home], [a, home + E], [a + .3, `transform:translate(${n(dx / 2)}px,${n(-size * .62)}px) rotate(${dx > 0 ? -5 : 5}deg)`], [a + .62, 'transform:none'], [4.1 + i * .07, 'transform:none' + E], [4.3 + i * .07, `transform:translateY(${n(-size * .16)}px)`], [4.55 + i * .07, 'transform:none'], [8.1, 'transform:none' + E], [8.7, home], [T, home]]);
    const x = i * pitch, k = z ? 'on' : 'fg';
    return `<g class="t${i} o">${cell(x, top, size, n(size * .15), z ? 'hot' : 'tile')}${text(ch, x + size * .47, top + size * .71, size * .62, { w: 600, anchor: 'middle', cls: k })}${text(String(pts[i]), x + size * .85, top + size * .88, size * .19, { w: 600, anchor: 'middle', cls: k })}</g>`;
  }).join('');
  svg(name, W, Math.ceil(top + size + fs * 1.9 + (lines.length - 1) * fs * 1.42 + 14), 'Subzero. ' + lines.join(' '), c => tl.css.join('') + `.o{transform-box:fill-box;transform-origin:center}.tile{fill:${c.tile}}`, tiles + para(lines, 1, top + size + fs * 1.9, fs));
}
subzero('subzero', 846, 112, 150, ['Taught itself Scrabble. Its best version averages 430 a game.'], 26);
subzero('subzero-m', 412, 55, 92, ['Taught itself Scrabble. Its best', 'version averages 430 a game.'], 27);

/* ---------- GemOS: asked in words, done with the mouse ---------- */
{
  const T = 10, END = 9.1, tl = timeline(T), icon = i => 482 + i * 54, dock = [icon(2) + 20, 388];
  tl.pop('q', .3, END); tl.pop('w', 2, END); tl.pop('ok', 6.15, END);
  tl.path('k', [[0, 790, 300], [.7, 790, 300], [1.6, dock[0], dock[1]], [2.1, dock[0], dock[1]], [2.8, 470, 268], [3.2, 470, 268], [3.8, 560, 300], [5.1, 560, 300], [5.8, 752, 326], [6.3, 752, 326], [7, 790, 260], [END, 790, 260], [T, 790, 300]]);
  pressAt(tl, 'kp', [1.8, 3, 6], T);
  const msg = 'Home by six. Save me a plate!'; let x = 424, typed = '';
  [...msg].forEach((ch, i) => { const t = 3.3 + i * .058; if (ch !== ' ') { tl.add('y' + i, [[0, 'opacity:0'], [t, 'opacity:0'], [t + .01, 'opacity:1'], [T, 'opacity:1']]); typed += text(ch, x, 268, 23, { cls: 'fg y' + i }); } x += F[400].getAdvanceWidth(ch, 23); });
  if (x > 780) throw Error('message too wide');
  const ask = "Tell mum I'll be home by six", aw = F[600].getAdvanceWidth(ask, 21) + 36;
  const scene = `<rect class="surf" x="330.500" y="90.500" width="515" height="339" rx="14"/><rect class="ln" x="330.500" y="90.500" width="515" height="339" rx="14"/>`
    + `<g class="q o"><rect class="hot" x="${n(826 - aw)}" y="108" width="${n(aw)}" height="44" rx="22"/>${text(ask, 844 - aw, 137, 21, { w: 600, cls: 'on' })}</g>`
    + `<rect class="scr" x="468" y="360" width="284" height="58" rx="18"/><rect class="ln" x="468" y="360" width="284" height="58" rx="18"/>` + [0, 1, 2, 3, 4].map(i => cell(icon(i) , 369, 40, 11, i === 2 ? 'hot' : 'bars')).join('')
    + `<path class="on" d="M${icon(2) + 10} 380h20a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-12l-6 5v-5h-2a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3z"/>`
    + `<g class="w" style="transform-origin:${dock[0]}px ${dock[1]}px"><rect class="scr" x="400" y="170" width="400" height="176" rx="14"/><rect class="ln" x="400" y="170" width="400" height="176" rx="14" stroke-width="1.500"/><circle class="bars" cx="420" cy="190" r="5"/><circle class="bars" cx="437" cy="190" r="5"/>${text('To: Mum', 424, 230, 20, { w: 600 })}<path class="ln" d="M424 243H776"/>${typed}<rect class="hot" x="700" y="296" width="82" height="36" rx="18"/>${text('Send', 741, 321, 19, { w: 600, anchor: 'middle', cls: 'on' })}</g>`
    + `<g class="ok o"><rect class="hot" x="700" y="296" width="82" height="36" rx="18"/>${text('Sent', 741, 321, 19, { w: 600, anchor: 'middle', cls: 'on' })}<rect class="lh" x="695" y="291" width="92" height="46" rx="23" stroke-width="2"/></g>` + cursor('k', 790, 260, '', 'kp');
  const label = 'GemOS. Tell it what you want. It takes the mouse and does it.', css = tl.css.join('') + '.o{transform-box:fill-box;transform-origin:center}';
  svg('gemos', 846, 446, label, css, title('GemOS', 0, 232) + para(['Tell it what you want.', 'It takes the mouse', 'and does it.'], 1, 276, 26) + scene);
  svg('gemos-m', 412, 462, label, css, title('GemOS', 0, 86, 54) + para(['Tell it what you want. It takes', 'the mouse and does it.'], 1, 129, 27) + `<svg y="186" width="412" height="272" viewBox="330 90 516 340">${scene}</svg>`);
}

/* ---------- AutoClip: a sentence becomes frames ---------- */
function autoclip(name, W, count, fh, head, top, fs) {
  const T = 11, END = 10.1, P0 = 4.6, P1 = 9.6, tl = timeline(T), gap = 10, fw = (W - gap * (count - 1)) / count, fy = top + 74, wy = fy + fh + 36;
  const say = 'A paper boat sails into the night'; let x = 20, typed = '';
  [...say].forEach((ch, i) => { const t = .3 + i * .055; if (ch !== ' ') { tl.add('y' + i, [[0, 'opacity:0'], [t, 'opacity:0'], [t + .01, 'opacity:1'], [END, 'opacity:1'], [END + .2, 'opacity:0'], [T, 'opacity:0']]); typed += text(ch, x, top + 37, fs, { cls: 'fg y' + i }); } x += F[400].getAdvanceWidth(ch, fs); });
  if (x > W - 16) throw Error('script too wide');
  const looks = [['#a5dbff', '#3aa3f3'], ['#78c5fc', '#1f8ae2'], ['#4b9fe9', '#156cc1'], ['#2b68b8', '#104c93'], ['#12305f', '#0a2148']];
  let defs = '', frames = '';
  for (let i = 0; i < count; i++) {
    const p = i / (count - 1), [sky, sea] = looks[Math.round(p * 4)], fx = i * (fw + gap), h = fy + fh * .66, bx = fx + fw * (.24 + p * .5), night = p > .85;
    defs += `<clipPath id="f${i}"><rect x="${n(fx)}" y="${fy}" width="${n(fw)}" height="${fh}" rx="10"/></clipPath>`;
    tl.pop('p' + i, 2.5 + i * .3, END);
    frames += `<rect class="cell" x="${n(fx)}" y="${fy}" width="${n(fw)}" height="${fh}" rx="10"/><g class="p${i} o"><g clip-path="url(#f${i})"><rect x="${n(fx)}" y="${fy}" width="${n(fw)}" height="${fh}" fill="${sky}"/>`
      + (night ? `<circle cx="${n(fx + fw * .3)}" cy="${n(fy + fh * .28)}" r="11" fill="#fff"/><circle cx="${n(fx + fw * .3 + 6)}" cy="${n(fy + fh * .28 - 4)}" r="10" fill="${sky}"/>${[[.55, .16], [.78, .3], [.9, .12], [.12, .45]].map(([a, b]) => `<circle cx="${n(fx + fw * a)}" cy="${n(fy + fh * b)}" r="1.600" fill="#fff"/>`).join('')}` : `<circle cx="${n(fx + fw * (p > .4 ? .22 : .74))}" cy="${n(fy + fh * (.22 + p * .5))}" r="13" fill="#fff" opacity="${n(1 - p * .25)}"/>`)
      + `<rect x="${n(fx)}" y="${n(h)}" width="${n(fw)}" height="${fh}" fill="${sea}"/><g class="bob" style="animation-delay:-${n(i * .7)}s"><path d="M${n(bx - 24)} ${n(h - 5)}h48l-11 15h-26z" fill="#fff"/><path d="M${n(bx)} ${n(h - 31)}l15 24h-30z" fill="#fff" opacity=".82"/></g></g></g>`;
  }
  tl.add('ph', [[0, 'transform:none;opacity:0'], [P0 - .2, 'transform:none;opacity:0'], [P0, 'transform:none;opacity:1'], [P1, `transform:translateX(${W - 4}px);opacity:1`], [P1 + .3, `transform:translateX(${W - 4}px);opacity:0`], [T, 'transform:none;opacity:0']]);
  // the voiceover fills in behind the playhead
  tl.add('vo', [[0, 'transform:scaleX(0)'], [P0, 'transform:scaleX(0)'], [P1, 'transform:none'], [END, 'transform:none'], [END + .01, 'transform:scaleX(0)'], [T, 'transform:scaleX(0)']]);
  let bars = ''; for (let k = 0; k * 8 < W - 3; k++) { const h = n(6 + 32 * Math.abs(Math.sin(k * .55) * Math.cos(k * .17))); bars += `<rect x="${k * 8}" y="${n(wy - h / 2)}" width="4" height="${h}" rx="2"/>`; }
  svg(name, W, wy + 34, 'AutoClip. One line of text in, a finished video out. Voiceover included.', tl.css.join('') + '.o{transform-box:fill-box;transform-origin:center}.vo{transform-origin:0 0}.bob{animation:bob 3s ease-in-out infinite}@keyframes bob{50%{transform:translateY(4px)}}',
    c => `<defs>${defs}<clipPath id="vc"><rect class="vo" y="${wy - 24}" width="${W}" height="48"/></clipPath></defs>${head}<rect class="surf" x=".5" y="${top}.500" width="${W - 1}" height="56" rx="14"/><rect class="ln" x=".5" y="${top}.500" width="${W - 1}" height="56" rx="14"/>${typed}${frames}<g fill="${c.bars}">${bars}</g><g class="hot" clip-path="url(#vc)">${bars}</g><rect class="fg ph" x="0" y="${fy - 8}" width="4" height="${fh + 66}" rx="2" opacity="0"/>`);
}
autoclip('autoclip', 846, 5, 112, title('AutoClip', 0, 136) + para(['One line of text in, a finished video out. Voiceover included.'], 1, 180, 26), 212, 25);
autoclip('autoclip-m', 412, 3, 104, title('AutoClip', 0, 86, 54) + para(['One line of text in, a finished', 'video out. Voiceover included.'], 1, 129, 27), 194, 23);

/* ---------- Davis: it won, but it missed Ra8, checkmate ---------- */
{
  const T = 9, P = 46, tl = timeline(T), at = (file, rank) => ['abcdefgh'.indexOf(file) * P, (8 - rank) * P], E = ';animation-timing-function:cubic-bezier(.45,0,.2,1)';
  const shape = { p: '<circle cx="23" cy="15.500" r="6.500"/><path d="M13 38h20c0-8-5.500-9-5.500-16h-9c0 7-5.500 8-5.500 16z"/>', r: '<path d="M11 38h24v-5h-4V20h4V9h-5.500v4.500h-4V9h-5v4.500h-4V9H11v11h4v13h-4z"/>', k: '<path d="M21 5h4v4h4v4h-4v5h-4v-5h-4V9h4z"/><path d="M12 39h22v-6c6-5 5-14-2-15-4-.500-7 1.500-9 4-2-2.500-5-4.500-9-4-7 1-8 10-2 15z"/>' };
  const put = (k, side, sq, cls = '') => { const [x, y] = at(sq[0], +sq[1]); return `<g transform="translate(${x} ${y})"><g class="${side} ${cls}">${shape[k]}</g></g>`; };
  // played: Kf1. Rewound. Learned: Ra8#
  tl.add('kg', [[0, 'transform:none'], [1, 'transform:none' + E], [1.6, `transform:translateX(-${P}px)`], [3.2, `transform:translateX(-${P}px)` + E], [3.8, 'transform:none'], [T, 'transform:none']]);
  tl.add('rk', [[0, 'transform:none'], [4.9, 'transform:none' + E], [5.7, `transform:translateY(-${7 * P}px)`], [8.2, `transform:translateY(-${7 * P}px)` + E], [8.8, 'transform:none'], [T, 'transform:none']]);
  tl.fade('ap', 1.5, 4.4); tl.add('al', [[0, 'opacity:0;stroke-dashoffset:300'], [4, 'opacity:0;stroke-dashoffset:300'], [4.05, 'opacity:1;stroke-dashoffset:300'], [4.7, 'opacity:1;stroke-dashoffset:0'], [8.1, 'opacity:1;stroke-dashoffset:0'], [8.4, 'opacity:0;stroke-dashoffset:0'], [T, 'opacity:0;stroke-dashoffset:300']]);
  tl.fade('mt', 5.7, 8);
  tl.add('lp', [[0, 'opacity:.35'], [1.4, 'opacity:.35'], [1.6, 'opacity:1'], [3.8, 'opacity:1'], [4, 'opacity:.35'], [T, 'opacity:.35']]);
  tl.add('ll', [[0, 'opacity:.35'], [4, 'opacity:.35'], [4.3, 'opacity:1'], [8.2, 'opacity:1'], [8.5, 'opacity:.35'], [T, 'opacity:.35']]);
  let sq = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) sq += `M${c * P} ${r * P}h${P}v${P}h-${P}z`;
  const [kx, ky] = at('g', 8), [ax, ay] = at('a', 1), [gx, gy] = at('g', 1);
  const board = `<rect class="lt" width="368" height="368" rx="14"/><g clip-path="url(#bc)"><path class="dk" d="${sq}"/><rect class="hot mt" x="${kx}" y="${ky}" width="${P}" height="${P}"/></g>`
    + put('k', 'pb', 'g8') + ['f7', 'g7', 'h7'].map(q => put('p', 'pb', q)).join('') + ['f2', 'g2', 'h2'].map(q => put('p', 'pw', q)).join('')
    + `<path class="lh al" d="M${ax + 23} ${ay + 10}V56" stroke-width="7" stroke-linecap="round" stroke-dasharray="300"/><path class="hot al" d="M${ax + 23} 40l14 20h-28z"/>`
    + put('k', 'pw', 'g1', 'kg') + put('r', 'pw', 'a1', 'rk') + `<g class="ap" opacity="0"><rect class="lm" x="${gx + 2}" y="${gy + 2}" width="${P - 4}" height="${P - 4}" rx="6" stroke-width="3" stroke-dasharray="6 5"/></g>`;
  const key = (x, y) => `<g class="lp"><rect class="mut" x="${x}" y="${y - 16}" width="18" height="18" rx="5"/>${text('What it played', x + 32, y, 24, { w: 500 })}</g><g class="ll"><rect class="hot" x="${x}" y="${y + 24}" width="18" height="18" rx="5"/>${text('What it learned: checkmate', x + 32, y + 40, 24, { w: 500 })}</g>`;
  const label = 'Davis. Chess AI that hunts for its mistakes, even when it wins. Here it moved the king and missed rook to a8, checkmate.', defs = '<defs><clipPath id="bc"><rect width="368" height="368" rx="14"/></clipPath></defs>';
  const css = c => tl.css.join('') + `.lt{fill:${c.lt}}.dk{fill:${c.dk}}.pw{fill:#fff;stroke:#0b1a29;stroke-width:2;stroke-linejoin:round}.pb{fill:#0b1a29;stroke:${c.pbl};stroke-width:2;stroke-linejoin:round}`;
  svg('davis', 846, 484, label, css, defs + `<g transform="translate(0 100)">${board}</g>` + title('Davis', 428, 196) + para(['Chess AI that hunts for its', 'mistakes, even when it wins.'], 430, 240, 26) + key(430, 340));
  svg('davis-m', 412, 716, label, css, defs + title('Davis', 0, 86, 54) + para(['Chess AI that hunts for its', 'mistakes, even when it wins.'], 1, 129, 27) + `<g transform="translate(0 194) scale(1.119)">${board}</g>` + key(1, 650));
}

for (const f of fs.readdirSync(OUT)) console.log(f, (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1) + ' KB');
