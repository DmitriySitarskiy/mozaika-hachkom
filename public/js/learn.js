// Навчання: вісім інтерактивних уроків. Використовує window.MZ з app.js
{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const plural = (n, one, few, many) => {
  const d = n % 10, h = n % 100;
  return n + ' ' + (d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many);
};
const petli = n => plural(n, 'петля', 'петлі', 'петель');

// ---------- спільне: сітка й полотно ----------
// xs[r][x]: чи стоїть Х у ряду r (r = 1 внизу). Повертає схему у форматі застосунку
const toPattern = (xs, w, h) => {
  const b = [];
  for (let r = h; r >= 1; r--) {
    let s = '';
    for (let x = 0; x < w; x++) {
      const own = r % 2, covered = r < h && xs[r + 1][x];
      s += covered ? 1 - own : own;
    }
    b.push(s);
  }
  return { k: 'pic', w, h, b };
};
const blankX = (w, h) => Array.from({ length: h + 1 }, () => Array(w).fill(false));
const cellStyle = (btn, dark) => {
  const c = MZ.col[dark ? 0 : 1], n = parseInt(c.slice(1), 16);
  btn.style.background = c;
  btn.style.color = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 140 ? '#000' : '#fff';
};
function grid(xs, w, h, onTap) {
  const p = toPattern(xs, w, h), g = el('div', { className: 'grid' });
  g.style.gridTemplateColumns = `repeat(${w},1fr)`;
  for (let r = h; r >= 1; r--) for (let x = 0; x < w; x++) {
    const b = el('button', { type: 'button', textContent: xs[r][x] ? '×' : '' });
    b.setAttribute('aria-label', `Ряд ${r}, петля ${w - x}${xs[r][x] ? ', Х' : ''}`);
    cellStyle(b, p.b[h - r][x] === '1');
    b.dataset.at = r + '-' + x;
    if (onTap) b.onclick = () => onTap(r, x, b); else b.disabled = true;
    g.append(b);
  }
  return g;
}
function clothCanvas(p, w, h, s = 22) {
  const c = el('canvas', { width: w * s, height: h * s });
  MZ.clothAt(c.getContext('2d'), p, s, 0, 0, w, h);
  return c;
}
// кілька запитань поспіль; make() повертає {node, options:[{t, ok}], why}
function quiz(box, total, make, done) {
  let n = 0;
  const next = () => {
    const q = make(n), msg = el('p', { className: 'msg' }), opts = el('div', { className: 'opts' }), dots = el('div', { className: 'dots' });
    msg.setAttribute('role', 'status');
    for (let i = 0; i < total; i++) dots.append(el('i', { className: i < n ? 'on' : '' }));
    for (const o of q.options) {
      const b = el('button', { type: 'button', textContent: o.t });
      b.onclick = () => {
        if (!o.ok) { b.classList.add('bad'); b.disabled = true; msg.textContent = q.hint; return; }
        b.classList.add('good');
        for (const k of opts.children) k.disabled = true;
        n++;
        msg.textContent = q.why || 'Так, правильно.';
        if (n >= total) { dots.lastChild.className = 'on'; done(); return; }
        box.append(el('button', { type: 'button', className: 'b go', textContent: 'Далі', onclick: next }));
        box.lastChild.focus();
      };
      opts.append(b);
    }
    box.replaceChildren(dots, el('p', { className: 'task', textContent: q.task }), ...(q.node ? [q.node] : []), opts, msg);
  };
  next();
}

// ---------- урок 1: полотно, яке оживає ----------
function lessonCloth(box, done) {
  const W = 7, H = 7, goal = blankX(W, H);
  for (const [r, x] of [[3, 3], [5, 3], [4, 1], [4, 5]]) goal[r][x] = true;
  let xs = blankX(W, H), stage = 0;
  const tasks = [
    'Постав один Х: торкнися будь-якої клітинки, починаючи з ряду 3.',
    'Тепер темний стовпчик: постав Х в одному стовпці в рядах 3 і 5.',
    'Повтори малюнок із зразка.',
  ];
  const task = el('p', { className: 'task' }), msg = el('p', { className: 'msg' }), left = el('div'), right = el('div'), sample = el('div');
  msg.setAttribute('role', 'status');
  const same = () => xs.every((row, r) => row.every((v, x) => v === goal[r][x]));
  const show = () => {
    task.textContent = tasks[stage] || 'Готово! Можеш далі ставити Х і дивитися, що вийде.';
    left.replaceChildren(el('h4', { textContent: 'Схема: торкайся клітинок' }), grid(xs, W, H, tap));
    right.replaceChildren(el('h4', { textContent: 'Твоє полотно' }), clothCanvas(toPattern(xs, W, H), W, H, 40));
    sample.replaceChildren(...(stage === 2 ? [el('h4', { textContent: 'Зразок' }), clothCanvas(toPattern(goal, W, H), W, H, 24)] : []));
  };
  function tap(r, x, b) {
    if (r < 3) { msg.textContent = 'У рядах 1 і 2 ще немає за що зачепитися: довгий стовпчик іде на два ряди вниз.'; b.classList.add('shake'); return; }
    if (!xs[r][x] && (xs[r - 1][x] || (r < H && xs[r + 1][x]))) {
      msg.textContent = 'Два Х у сусідніх рядах один над одним не зв\'язати: потрібна півпетля вже закрита.';
      b.classList.add('shake');
      return;
    }
    xs[r][x] = !xs[r][x];
    msg.textContent = xs[r][x] ? `${r % 2 ? 'Темний' : 'Світлий'} стовпчик із ряду ${r} накрив клітинку в ряду ${r - 1}.` : '';
    const count = xs.flat().filter(Boolean).length;
    if (stage === 0 && count) { stage = 1; msg.textContent += ' Так і з\'являється малюнок.'; }
    else if (stage === 1 && xs[3].some((v, i) => v && xs[5][i])) { stage = 2; xs = blankX(W, H); msg.textContent = 'Є стовпчик! Тепер складніше.'; }
    else if (stage === 2 && same()) { stage = 3; msg.textContent = 'Збігається зі зразком!'; done(); }
    show();
    box.querySelector(`[data-at="${r}-${x}"]`)?.focus({ preventScroll: true });
  }
  box.append(task, el('div', { className: 'duo' }, left, right), sample, msg,
    el('button', { type: 'button', className: 'b', textContent: 'Почати з чистого', onclick: () => { xs = blankX(W, H); msg.textContent = ''; show(); } }));
  show();
}

// ---------- урок 2: півпетлі ----------
function lessonLoops(box, done) {
  const Q = [
    ['Торкнися півпетлі, за яку в\'яжуть порожню клітинку (СБН).', 'back', 'Так: СБН завжди за задню півпетлю.'],
    ['А яка півпетля лишається вільною після СБН?', 'front', 'Саме так, передня чекає на довгий стовпчик.'],
    ['За яку півпетлю чіпляється Х двома рядами нижче?', 'front', 'Правильно: за вільну передню.'],
    ['Крайова петля. Торкнися обох півпетель.', 'both', 'Так, крайові тримають край, тому беремо обидві.'],
  ];
  let n = 0, got = new Set();
  const task = el('p', { className: 'task' }), msg = el('p', { className: 'msg' }), hold = el('div'), dots = el('div', { className: 'dots' });
  msg.setAttribute('role', 'status');
  const wave = (y, d) => { let s = `M14 ${y}`; for (let i = 0; i < 5; i++) s += `q30 ${d} 60 0`; return s; };
  hold.innerHTML = `<svg class="anim" viewBox="0 0 330 170"><text x="14" y="26" font-size="15" fill="var(--ink)">далі від тебе</text><text x="14" y="158" font-size="15" fill="var(--ink)">ближче до тебе</text>
<g data-s="back" role="button" tabindex="0" aria-label="Задня півпетля"><path d="${wave(72, -34)}" fill="none" stroke="transparent" stroke-width="42"/><path class="ln" d="${wave(72, -34)}" fill="none" stroke="#5a7d9d" stroke-width="13" stroke-linecap="round"/></g>
<g data-s="front" role="button" tabindex="0" aria-label="Передня півпетля"><path d="${wave(104, 34)}" fill="none" stroke="transparent" stroke-width="42"/><path class="ln" d="${wave(104, 34)}" fill="none" stroke="#b88290" stroke-width="13" stroke-linecap="round"/></g></svg>`;
  const mark = (s, w) => hold.querySelector(`[data-s=${s}] .ln`).setAttribute('stroke-width', w);
  const show = () => {
    task.textContent = Q[n] ? Q[n][0] : 'Тепер ти точно не переплутаєш.';
    dots.replaceChildren(...Q.map((_, i) => el('i', { className: i < n ? 'on' : '' })));
  };
  const tap = s => {
    if (!Q[n]) return;
    const need = Q[n][1];
    if (need === 'both') { got.add(s); mark(s, 20); if (got.size < 2) { msg.textContent = 'Одна є, тепер друга.'; return; } }
    else if (s !== need) { msg.textContent = need === 'back' ? 'Ця ближча до тебе, вона передня. Спробуй дальшу.' : 'Це задня. Спробуй ту, що ближче до тебе.'; return; }
    else { mark(s, 20); setTimeout(() => mark(s, 13), 500); }
    msg.textContent = Q[n][2];
    n++;
    show();
    if (n === Q.length) done();
  };
  for (const g of hold.querySelectorAll('[data-s]')) {
    g.style.cursor = 'pointer';
    g.onclick = () => tap(g.dataset.s);
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(g.dataset.s); } };
  }
  box.append(dots, task, hold, msg);
  show();
}

// ---------- урок 3: довгий стовпчик ----------
const STEPS = [
  ['Початок', 'На гачку одна петля. У темному ряду 3 настала черга клітинки з Х.', 214, 60, 1],
  ['Накид', 'Перекинь нитку через гачок. Тепер на ньому 2 петлі.', 196, 48, 2],
  ['Введи гачок', 'Спустися на два ряди, до темного ряду 1, і введи гачок під вільну передню півпетлю.', 172, 172, 2],
  ['Витягни петлю', 'Підхопи нитку й витягни петлю до висоти свого ряду. На гачку 3 петлі. Не стягуй.', 176, 62, 3],
  ['Протягни крізь дві', 'Підхопи нитку й протягни крізь 2 петлі. Лишилося 2.', 178, 58, 2],
  ['І ще раз крізь дві', 'Знову підхопи нитку й протягни крізь 2. Лишилася 1 петля, довгий стовпчик готовий.', 176, 58, 1],
  ['Пропусти петлю', 'За довгим стовпчиком сховалася петля світлого ряду 2. Пропусти її та в\'яжи далі в наступну.', 130, 60, 1],
];
function stitchScene(i) {
  const s = 44, rows = [['#12263f', 190], ['#f2f0e4', 140], ['#12263f', 90]];
  let o = '';
  const st = (x, y, c, h = 44) => `<rect x="${x - 19}" y="${y - 20}" width="38" height="${h}" rx="13" fill="${c}" stroke="#8a97a3"/><path d="M${x - 10} ${y - 9}q2 12 10 18q8-6 10-18" fill="none" stroke="${c === '#12263f' ? '#6f8296' : '#b9b5a2'}" stroke-width="3"/>`;
  rows.forEach(([c, y], r) => { for (let k = 0; k < 7; k++) { const x = 40 + k * s; if (r === 2 && x < 200) continue; o += st(x, y, c); } });
  if (i >= 3) o += `<rect x="154" y="${i >= 5 ? 70 : 76}" width="36" height="${i >= 5 ? 116 : 104}" rx="15" fill="#12263f" stroke="#b88290" stroke-width="3"/>` +
    [0, 1, 2].map(k => `<path d="M160 ${100 + k * 26}l24 -9" stroke="#6f8296" stroke-width="3"/>`).join('');
  else o += `<path d="M156 172q16 13 32 0" fill="none" stroke="#b88290" stroke-width="7" stroke-linecap="round"/>`;
  if (i === 6) o += '<path d="M150 96q-24 14 -20 32" fill="none" stroke="#b88290" stroke-width="4"/><path d="M122 120l8 11l9 -10" fill="none" stroke="#b88290" stroke-width="4"/>';
  return o + [3, 2, 1].map((n, k) => `<text x="334" y="${96 + k * 50}" font-size="15" fill="var(--ink)">${n}</text>`).join('');
}
function lessonLong(box, done) {
  let i = 0, timer = 0;
  const wrap = el('div');
  wrap.innerHTML = `<svg class="anim" viewBox="0 0 352 236" role="img" aria-label="Як в'язати довгий стовпчик"><g class="sc"></g><g class="hook"><path d="M0 0L118 -46" stroke="#a9762f" stroke-width="9" stroke-linecap="round"/><path d="M2 -1q-13 5 -10 -9" fill="none" stroke="#a9762f" stroke-width="7" stroke-linecap="round"/><g class="lp"></g></g></svg>`;
  const sc = wrap.querySelector('.sc'), hook = wrap.querySelector('.hook'), lp = wrap.querySelector('.lp');
  const name = el('p', { className: 'task' }), text = el('p'), dots = el('div', { className: 'dots' });
  text.setAttribute('role', 'status');
  text.style.minHeight = '76px';
  const back = el('button', { type: 'button', className: 'b', textContent: 'Назад' }), fwd = el('button', { type: 'button', className: 'b go', textContent: 'Далі' }), play = el('button', { type: 'button', className: 'b', textContent: 'Показати все' });
  const show = () => {
    const [t, d, x, y, loops] = STEPS[i];
    sc.innerHTML = stitchScene(i);
    hook.style.transform = `translate(${x}px,${y}px)`;
    lp.innerHTML = Array.from({ length: loops }, (_, k) => `<ellipse cx="${24 + k * 17}" cy="${-10 - k * 6.6}" rx="5" ry="13" transform="rotate(-20 ${24 + k * 17} ${-10 - k * 6.6})" fill="none" stroke="#12263f" stroke-width="5"/><ellipse cx="${24 + k * 17}" cy="${-10 - k * 6.6}" rx="5" ry="13" transform="rotate(-20 ${24 + k * 17} ${-10 - k * 6.6})" fill="none" stroke="#7f94aa" stroke-width="1.6"/>`).join('');
    name.textContent = `${i + 1}. ${t}`;
    text.textContent = d;
    dots.replaceChildren(...STEPS.map((_, k) => el('i', { className: k <= i ? 'on' : '' })));
    back.disabled = !i;
    fwd.textContent = i < STEPS.length - 1 ? 'Далі' : 'До завдання';
  };
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = 'Показати все'; };
  back.onclick = () => { stop(); i--; show(); };
  fwd.onclick = () => { stop(); if (i < STEPS.length - 1) { i++; show(); } else order(); };
  play.onclick = () => {
    if (timer) return stop();
    i = 0; show();
    play.textContent = 'Зупинити';
    timer = setInterval(() => { if (!box.isConnected || i >= STEPS.length - 1) return stop(); i++; show(); }, 2600);
  };
  function order() {
    const list = STEPS.slice(1), left = shuffle(list.map((s, k) => k));
    let n = 0;
    const msg = el('p', { className: 'msg' }), opts = el('div', { className: 'opts' });
    msg.setAttribute('role', 'status');
    for (const k of left) {
      const b = el('button', { type: 'button', textContent: list[k][0] });
      b.onclick = () => {
        if (k !== n) { msg.textContent = 'Ще ні. Що відбувається раніше?'; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 350); return; }
        b.classList.add('good'); b.disabled = true; b.textContent = `${++n}. ${list[k][0]}`;
        msg.textContent = '';
        if (n === list.length) { msg.textContent = 'Порядок правильний. Можна брати гачок!'; done(); }
      };
      opts.append(b);
    }
    box.replaceChildren(el('p', { className: 'task', textContent: 'Торкайся кроків у правильному порядку.' }), opts, msg, el('button', { type: 'button', className: 'b', textContent: 'Подивитися ще раз', onclick: () => { i = 0; box.replaceChildren(...view); show(); } }));
  }
  const view = [wrap, dots, name, text, el('div', { className: 'nav' }, back, fwd), play];
  play.style.marginTop = '10px';
  box.append(...view);
  show();
}

// ---------- урок 4: прочитай ряд ----------
const words = cells => { // cells справа наліво: true = Х
  const t = [];
  let k = null, n = 0;
  for (const c of [...cells, null]) { if (c === k) n++; else { if (k !== null) t.push(`${n} ${k ? 'СН' : 'СБН'}`); k = c; n = 1; } }
  return t.join(', ');
};
function lessonRead(box, done) {
  quiz(box, 5, () => {
    let cells;
    do cells = Array.from({ length: 8 }, () => Math.random() < .45); while (new Set(cells).size < 2 || words(cells) === words([...cells].reverse()));
    const right = words(cells), wrong = new Set();
    wrong.add(words([...cells].reverse()));
    wrong.add(words(cells.map(v => !v)));
    while (wrong.size < 3) { const c = [...cells]; c[rnd(8)] ^= true; const w = words(c.map(Boolean)); if (w !== right) wrong.add(w); }
    const dark = Math.random() < .5, g = el('div', { className: 'grid' });
    g.style.gridTemplateColumns = 'repeat(8,1fr)';
    g.style.maxWidth = '420px';
    for (let x = 7; x >= 0; x--) { const b = el('button', { type: 'button', disabled: true, textContent: cells[x] ? '×' : '' }); cellStyle(b, dark); g.append(b); }
    return {
      task: `Прочитай ${dark ? 'темний' : 'світлий'} ряд. Починай справа!`, node: g,
      options: shuffle([{ t: right, ok: true }, ...[...wrong].slice(0, 3).map(t => ({ t }))]),
      hint: 'Почни з правого краю: порожня клітинка це СБН, Х це СН.',
      why: `Так: ${right}. Плюс по одній крайовій з боків.`,
    };
  }, done);
}

// ---------- урок 5: знайди помилку ----------
function lessonBug(box, done) {
  let n = 0;
  const TOTAL = 4, W = 8, H = 8;
  const next = () => {
    const xs = blankX(W, H);
    for (let r = 3; r <= H; r++) for (let x = 0; x < W; x++) if (!xs[r - 1][x] && Math.random() < .34) xs[r][x] = true;
    const spots = [];
    for (let r = 4; r <= H; r++) for (let x = 0; x < W; x++) if (xs[r - 1][x] && !xs[r][x] && !(r < H && xs[r + 1][x])) spots.push([r, x]);
    if (!spots.length) return next();
    const [br, bx] = spots[rnd(spots.length)];
    const p = toPattern(xs, W, H);
    xs[br][bx] = true;
    const msg = el('p', { className: 'msg' }), dots = el('div', { className: 'dots' });
    msg.setAttribute('role', 'status');
    for (let i = 0; i < TOTAL; i++) dots.append(el('i', { className: i < n ? 'on' : '' }));
    let over = false;
    const g = grid(xs, W, H, (r, x, b) => {
      if (over) return;
      if (x === bx && (r === br || r === br - 1)) {
        over = true;
        b.classList.add('good');
        n++;
        msg.textContent = `Знайдено! Х стоять один над одним у рядах ${br - 1} і ${br}.`;
        if (n >= TOTAL) { dots.lastChild.className = 'on'; done(); } else box.append(el('button', { type: 'button', className: 'b go', textContent: 'Ще одна', onclick: next }));
      } else msg.textContent = 'Тут усе гаразд. Шукай два Х один над одним у сусідніх рядах.';
    });
    // кольори показуємо без помилкового Х, інакше його видно одразу
    [...g.children].forEach((b, i) => cellStyle(b, p.b[Math.floor(i / W)][i % W] === '1'));
    box.replaceChildren(dots, el('p', { className: 'task', textContent: 'У схемі один зайвий Х, який неможливо зв\'язати. Торкнися його.' }), g, msg);
  };
  next();
}

// ---------- урок 6: словничок ----------
const TERMS = [
  ['СБН', 'стовпчик без накиду'], ['СН', 'стовпчик з накидом'], ['ПП', 'повітряна петля'], ['Х', 'довгий СН на два ряди вниз'],
  ['Рапорт', 'частина узору, що повторюється'], ['Крайова', 'перша й остання петля ряду'], ['Накид', 'нитка через гачок до вколу'], ['Щільність', 'петлі й ряди в 10 см'],
];
function lessonWords(box, done) {
  let pick = null, n = 0, round = 0;
  const sets = [shuffle(TERMS)];
  const task = el('p', { className: 'task', textContent: 'Торкнися слова, а потім його пояснення.' }), msg = el('p', { className: 'msg' }), g = el('div', { className: 'pairs' });
  msg.setAttribute('role', 'status');
  const show = () => {
    const set = sets[0].slice(round * 4, round * 4 + 4), a = shuffle(set), b = shuffle(set);
    g.replaceChildren();
    n = 0; pick = null;
    a.forEach((t, i) => {
      const l = el('button', { type: 'button', textContent: t[0] }), r = el('button', { type: 'button', textContent: b[i][1] });
      l.setAttribute('aria-pressed', false);
      l.onclick = () => { for (const k of g.querySelectorAll('[aria-pressed=true]')) k.setAttribute('aria-pressed', false); l.setAttribute('aria-pressed', true); pick = [t, l]; msg.textContent = ''; };
      r.onclick = () => {
        if (!pick) { msg.textContent = 'Спершу вибери слово ліворуч.'; return; }
        if (pick[0] !== b[i]) { msg.textContent = 'Не ця пара, спробуй іншу.'; r.classList.add('shake'); setTimeout(() => r.classList.remove('shake'), 350); return; }
        for (const k of [pick[1], r]) { k.classList.add('good'); k.disabled = true; k.setAttribute('aria-pressed', false); }
        pick = null;
        msg.textContent = 'Є пара!';
        if (++n === 4) { if (round === 0) { round = 1; msg.textContent = 'Половина є. Ще чотири слова.'; setTimeout(show, 900); } else { msg.textContent = 'Усі слова твої!'; done(); } }
      };
      g.append(l, r);
    });
  };
  box.append(task, g, msg);
  show();
}

// ---------- урок 7: калькулятор ----------
function lessonCalc(box, done) {
  const v = { cm: 40, g: 20, rep: 12 }, out = el('div'), bar = el('div'), calc = el('div', { className: 'calc' });
  out.setAttribute('role', 'status');
  const show = () => {
    const want = v.cm * v.g / 10, n = Math.max(1, Math.round((want - 2) / v.rep)), st = n * v.rep + 2;
    out.replaceChildren(el('div', { className: 'big', textContent: `${st + 1} ПП` }), el('p', { textContent: `${plural(n, 'повтор', 'повтори', 'повторів')} по ${v.rep} + 2 крайові + 1 для підйому. Виріб вийде приблизно ${(st / v.g * 10).toFixed(1).replace('.', ',')} см завширшки.` }));
    bar.style.cssText = 'display:flex;gap:2px;height:26px';
    const seg = (w, c) => { const e = el('i'); e.style.cssText = `flex:${w} 0 0;background:${c};border-radius:2px`; return e; };
    bar.replaceChildren(seg(1, '#b88290'), ...Array.from({ length: n }, (_, i) => seg(v.rep, i % 2 ? '#5a7d9d' : '#12263f')), seg(1, '#b88290'));
  };
  const row = (id, label, unit, min, max, step) => {
    const o = el('output', { textContent: v[id] + unit }), i = el('input', { type: 'range', min, max, step, value: v[id], id: 'cal-' + id });
    i.oninput = () => { v[id] = +i.value; o.textContent = v[id] + unit; show(); };
    calc.append(el('label', {}, label + ' ', o, i));
  };
  row('cm', 'Бажана ширина:', ' см', 10, 160, 1);
  row('g', 'Петель у 10 см твого зразка:', '', 8, 36, 1);
  row('rep', 'Рапорт узору:', ' петель', 2, 40, 1);
  const test = el('div');
  box.append(calc, out, bar, el('hr'), test);
  show();
  quiz(test, 3, k => {
    const rep = [12, 14, 16][k], n = [10, 5, 7][k], ans = rep * n + 3;
    return {
      task: `Рапорт ${rep} петель, ${plural(n, 'повтор', 'повтори', 'повторів')}. Скільки ПП набрати?`,
      options: shuffle([{ t: String(ans), ok: true }, { t: String(rep * n) }, { t: String(rep * n + 2) }]),
      hint: 'Не забудь 2 крайові та 1 петлю для підйому.', why: `Так: ${rep} × ${n} + 2 + 1 = ${ans}.`,
    };
  }, done);
}

// ---------- урок 8: мова орнаменту ----------
const MOTIFS = [
  [144, 'Ружа', 'Восьмикутна зірка. На Закарпатті її звуть ружею.'],
  [187, 'Засіяне поле', 'Ромб із крапкою. Його тлумачать як знак достатку й добробуту.'],
  [147, 'Рогатий ромб', 'Ромб із «вусиками». Його пов\'язують із плодючістю.'],
  [186, 'Безконечник', 'Хвилька, кривулька або меандр: лінія, що не має кінця.'],
  [0, 'Калина', 'Символ краси, любові й роду.', 'Калина'],
  [0, 'Дубове листя', 'Дуб уособлює силу. На рушниках він часто поруч із калиною.', 'Дубове листя'],
  [0, 'Хміль', 'Знак молодості й закоханості: в\'ється, як хлопець біля дівчини.', 'Хмелик'],
  [0, 'Дерево роду', 'Дерево з гілками й квітами. Його часто читають як образ родини.', 'Дерево роду'],
];
function motifCanvas(m) {
  const p = MZ.D.find(p => p.t === (m[3] || { 144: 'Велика ружа', 187: 'Засіяний ромб', 147: 'Рогатий ромб', 186: 'Безконечник' }[m[0]]));
  const c = el('canvas', { width: 225, height: 225 }), g = c.getContext('2d'), s = 5;
  g.fillStyle = MZ.col[1]; g.fillRect(0, 0, 225, 225); g.fillStyle = MZ.col[0];
  const off = p.k === 'bor' ? Math.floor((45 - p.h) / 2) : 0;
  for (let y = 0; y < 45; y++) for (let x = 0; x < 45; x++) {
    const yy = p.k === 'bor' ? y - off : y % p.h;
    if (p.b[yy]?.[x % p.w] === '1') g.fillRect(x * s, y * s, s, s);
  }
  return [c, p];
}
function lessonMotif(box, done) {
  const cards = el('div', { className: 'cards' });
  for (const m of MOTIFS) {
    const [c, p] = motifCanvas(m);
    cards.append(el('button', { type: 'button', onclick: () => { location.hash = 'uzor-' + p.n; } }, c, el('b', { textContent: m[1] }), el('span', { textContent: m[2] })));
  }
  const test = el('div'), start = el('button', { type: 'button', className: 'b go', textContent: 'Перевірити себе' });
  test.style.marginTop = '16px';
  test.append(start);
  start.onclick = () => {
    const order = shuffle(MOTIFS).slice(0, 5);
    cards.hidden = true;
    cards.style.display = 'none';
    quiz(test, 5, i => {
      const m = order[i], c = motifCanvas(m)[0];
      c.style.width = '200px';
      return { task: 'Що це за мотив?', node: c, options: shuffle([m, ...shuffle(MOTIFS.filter(k => k !== m)).slice(0, 2)]).map(k => ({ t: k[1], ok: k === m })), hint: 'Придивись до форми й спробуй ще.', why: m[2] };
    }, () => { cards.hidden = false; cards.style.display = ''; done(); });
  };
  box.append(el('p', { className: 'task', textContent: 'Торкнися картки, щоб відкрити схему з цим мотивом.' }), cards, test);
}

const LESSONS = [
  ['Полотно, яке оживає', 'Постав Х і подивись, що зміниться', 'Кожен ряд в\'яжеться однією ниткою. Малюнок з\'являється, коли довгий стовпчик спускається й накриває чужий колір.', lessonCloth],
  ['Дві півпетлі', 'Де передня, а де задня', 'Зверху кожного стовпчика лежить «кіска» з двох ниток. Від того, яку з них береш, залежить увесь узор.', lessonLoops],
  ['Довгий стовпчик', 'Рухи гачка крок за кроком', 'Це той самий Х на схемі. Гортай кроки або подивись усе підряд.', lessonLong],
  ['Прочитай ряд', 'П\'ять рядів на швидкість', 'Схему читають знизу вгору, а кожен ряд справа наліво.', lessonRead],
  ['Знайди помилку', 'Який Х неможливо зв\'язати?', 'Це вміння стане в пригоді, коли береш схему з інтернету.', lessonBug],
  ['Словничок', 'Склади пари', 'Вісім слів, без яких опис не прочитати.', lessonWords],
  ['Скільки петель набрати', 'Калькулятор і три задачі', 'Потягни повзунки. Щільність порахуй на своєму зразку.', lessonCalc],
  ['Мова орнаменту', 'Українські мотиви та їхні імена', 'Орнамент складають із повторюваних знаків. Їхні значення народні, тож у різних краях і джерелах вони різняться.', lessonMotif],
];
const KNOW = [
  'Дослідники кажуть, що вишивка хрестиком поширилася в Україні пізно, наприкінці XIX століття. Геометричні узори, як-от ромб, значно давніші.',
  'Мозаїці гачком добре пасують геометричні орнаменти: сходинки, ромби й меандри лягають на сітку без змін.',
];

// ---------- сторінка ----------
function home(root) {
  const got = MZ.learned(), n = LESSONS.filter((_, i) => got.includes(i + 1)).length;
  const svg = el('div');
  let s = '<svg class="ruzha" viewBox="-130 -130 260 260" role="group" aria-label="Вісім уроків">';
  LESSONS.forEach((l, i) => {
    // вісім пелюсток ружі: дві на кожну сторону
    const side = Math.floor(i / 2), left = i % 2 === 0, pts = left ? [[-4, -10], [-46, -52], [-46, -122], [-4, -80]] : [[4, -10], [46, -52], [46, -122], [4, -80]];
    const a = side * Math.PI / 2, rot = ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const q = pts.map(rot), cx = q.reduce((t, p) => t + p[0], 0) / 4, cy = q.reduce((t, p) => t + p[1], 0) / 4;
    s += `<g data-l="${i + 1}" tabindex="0" role="button" aria-label="Урок ${i + 1}: ${l[0]}${got.includes(i + 1) ? ', пройдено' : ''}" class="${got.includes(i + 1) ? 'on' : ''}"><polygon class="pt" points="${q.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}"/><text x="${cx}" y="${cy + 6}">${i + 1}</text></g>`;
  });
  svg.innerHTML = s + '</svg>';
  for (const g of svg.querySelectorAll('[data-l]')) {
    const go = () => { location.hash = 'urok-' + g.dataset.l; };
    g.onclick = go;
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  }
  const list = el('ol', { className: 'les' }, ...LESSONS.map((l, i) => el('li', {}, el('button', { type: 'button', className: got.includes(i + 1) ? 'ok' : '', onclick: () => { location.hash = 'urok-' + (i + 1); } }, el('b', { textContent: `${i + 1}. ${l[0]}` }), el('span', { textContent: got.includes(i + 1) ? 'Пройдено' : l[1] })))));
  const src = el('p', { className: 'know' }, el('b', { textContent: 'Чи знаєш ти? ' }), KNOW[rnd(KNOW.length)] + ' ');
  src.append(el('a', { href: 'https://zaxid.net/ukrayinski_vishivanki_ornamenti_davni_simvoli_za_regionami_n1563641', target: '_blank', rel: 'noopener', textContent: 'Більше про вишивку на ZAXID.NET' }));
  root.replaceChildren(
    el('div', { className: 'top' }, el('button', { type: 'button', className: 'b', textContent: 'До каталогу', onclick: () => { location.hash = 'katalog'; } }), el('button', { type: 'button', className: 'b', textContent: 'Довідка', onclick: () => $('hp').click() })),
    el('h2', { textContent: 'Навчання' }),
    el('p', { textContent: n === 8 ? 'Ружа розквітла: усі уроки пройдено. Повторювати можна скільки завгодно.' : `Кожен урок зафарбовує пелюстку ружі. Пройдено ${n} з 8.` }),
    el('div', { className: 'lh' }, svg, list), src);
}
function lesson(root, i) {
  const [title, , intro, run] = LESSONS[i - 1], box = el('div', { className: 'play' }), end = el('div');
  const go = h => () => { location.hash = h; };
  root.replaceChildren(
    el('div', { className: 'top' }, el('button', { type: 'button', className: 'b', textContent: 'Усі уроки', onclick: go('navchannia') })),
    el('h2', { textContent: `${i}. ${title}` }), el('p', { textContent: intro }), box, end);
  run(box, () => {
    MZ.learn(i);
    end.replaceChildren(el('p', { className: 'task', textContent: 'Урок пройдено, пелюстка твоя!' }), el('div', { className: 'nav' }, el('button', { type: 'button', className: 'b', textContent: 'До ружі', onclick: go('navchannia') }), ...(i < 8 ? [el('button', { type: 'button', className: 'b go', textContent: 'Наступний урок', onclick: go('urok-' + (i + 1)) })] : [])));
  });
  if (i === 8) end.after(el('p', { className: 'know' }, 'Тлумачення мотивів: ',
    ...[['Укрінформ', 'https://www.ukrinform.ua/rubric-culture/2018595-top10-najdavnisih-simvoliv-ukrainskoi-visivki.html'], ['Українська правда', 'https://life.pravda.com.ua/travel/2009/07/14/23084/'], ['wroclaw.pl', 'https://www.wroclaw.pl/ua/ukransyka-vishivanka-storya-simvolka-ta-osoblivost-vd-krimu-do-karpat']].flatMap(([t, h], k) => [k ? ', ' : '', el('a', { href: h, target: '_blank', rel: 'noopener', textContent: t })]), '. Самі схеми намальовано для цього застосунку за народними мотивами, це не копії музейних зразків.'));
}
window.Learn = { open(n) { const r = $('ln'); n ? lesson(r, n) : home(r); } };
}
