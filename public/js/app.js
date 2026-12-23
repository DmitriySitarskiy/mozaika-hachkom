{
  const D = window.PATTERNS;
  const $ = (i) => document.getElementById(i);
  const load = (k, d) => {
      try {
        return JSON.parse(localStorage.getItem(k)) ?? d;
      } catch {
        return d;
      }
    },
    save = (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
      if (/fav|rows|mine|col|fmt|learn/.test(k)) touch();
    };
  let touch = () => {},
    learned = load('mz-learn', []);
  let fav = new Set(load('mz-fav', [])),
    rows = load('mz-rows', {}),
    col = load('mz-col', ['#12263f', '#f2f0e4']),
    tab = 'all',
    cur = null,
    V = null,
    mode = '',
    fm = load('mz-fmt', {}),
    sel = load('mz-sel', {}),
    mine = load('mz-mine', []),
    shown = [],
    z = 0;
  // власні схеми мають унікальні номери, щоб не збігалися на різних пристроях
  mine.forEach((p, i) => {
    if (p.n < 1e12) {
      const o = p.n;
      p.n = Date.now() + i;
      if (rows[o]) {
        rows[p.n] = rows[o];
        delete rows[o];
      }
      if (fav.delete(o)) fav.add(p.n);
    }
  });
  save('mz-mine', mine);
  save('mz-rows', rows);
  save('mz-fav', [...fav]);
  if (col[0] === '#7a2e6b' && col[1] === '#fbf3e2') col = ['#12263f', '#f2f0e4'];
  $('cd').value = col[0];
  $('cl').value = col[1];
  // ряд 1 внизу; непарні ряди темні
  const own = (r) => (r % 2 ? '1' : '0'),
    px = (p, r, x) => p.b[p.h - r][x];
  const isX = (p, r, x) => {
    const q = r > 1 ? r - 1 : p.k === 'rep' ? p.h : 0;
    return q > 0 && px(p, q, x) !== own(q);
  };
  function draw(c, p, W, H, s) {
    c.width = W * s;
    c.height = H * s;
    const g = c.getContext('2d');
    g.fillStyle = col[1];
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = col[0];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (p.b[p.h - 1 - ((H - 1 - y) % p.h)][x % p.w] === '1') g.fillRect(x * s, y * s, s, s);
  }
  function thumb(c, p) {
    if (p.k === 'rep') return draw(c, p, 46, 46, 4);
    if (p.k === 'pic') return draw(c, p, 45, 45, 4);
    const t = document.createElement('canvas');
    draw(t, p, 44, p.h, 4);
    c.width = c.height = 176;
    const g = c.getContext('2d');
    g.fillStyle = col[1];
    g.fillRect(0, 0, 176, 176);
    g.drawImage(t, 0, (176 - t.height) / 2);
  }
  // форма виробу: узор заповнює квадрат, прямокутник або смужку. Ключ fm: номер схеми + k|r|s
  const SZ = { k: [45, 45], r: [45, 67], s: [121, 23] },
    lim = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || a));
  const fkey = () => cur.n + mode,
    row = () => (mode ? fm[fkey()].row : rows[cur.n] || 1);
  function setRow(r) {
    if (mode) {
      fm[fkey()].row = r;
      save('mz-fmt', fm);
    } else {
      rows[cur.n] = r;
      save('mz-rows', rows);
    }
  }
  const started = (p) => Math.max(rows[p.n] || 1, ...['k', 'r', 's'].map((m) => fm[p.n + m]?.row || 1));
  function compose(p, o) {
    let a = toA(p),
      pic = p.k === 'pic';
    const f = o.fr ? 2 : 0,
      md = (v, n) => ((v % n) + n) % n;
    if (pic) {
      a = a.slice(2, -2).map((r) => r.slice(1, -1));
      const ys = a.map((r, i) => (r.includes(1) ? i : -1)).filter((i) => i >= 0),
        xs = a[0].map((_, x) => (a.some((r) => r[x]) ? x : -1)).filter((x) => x >= 0);
      if (ys.length) a = a.slice(ys[0], ys.at(-1) + 1).map((r) => r.slice(xs[0], xs.at(-1) + 1));
    } else if (p.k === 'bor') a = a.slice(0, -1);
    const bw = a[0].length,
      bh = pic ? (a.length + 1) / 2 : a.length / 2;
    o.w = lim(o.w, pic ? bw + 2 + 2 * f : 8, 160);
    const K = lim((+o.h + 1) / 2, pic ? bh + 4 : 6, 101);
    o.h = 2 * K - 1;
    const W = o.w,
      A = Array.from({ length: o.h }, () => Array(W).fill(0)),
      iw = W - 2 * f,
      ih = K - 4;
    if (pic) {
      const nx = Math.max(1, Math.floor((iw + 3) / (bw + 3))),
        ny = Math.max(1, Math.floor((ih + 2) / (bh + 2))),
        sx = (iw - nx * bw) / (nx + 1),
        sy = (ih - ny * bh) / (ny + 1);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x0 = f + Math.round(sx * (i + 1) + bw * i),
            y0 = 2 * (2 + Math.round(sy * (j + 1) + bh * j));
          a.forEach((r, y) =>
            r.forEach((v, x) => {
              if (v) A[y0 + y][x0 + x] = 1;
            }),
          );
        }
    } else {
      const dx = Math.floor((iw % bw) / 2),
        dy = 2 * Math.floor((ih % bh) / 2),
        s0 = p.k === 'rep' ? 1 : 0;
      for (let y = 0; y < 2 * ih - 1; y++)
        for (let x = 0; x < iw; x++) A[y + 4][x + f] = a[md(y - dy + s0, 2 * bh)][md(x - dx, bw)];
    }
    const m = lock({ k: o.fr ? 'pic' : 'bor', a: A });
    const b = m.a.map((r) => r.join(''));
    return { n: p.n, t: p.t, k: 'pic', w: W, h: b.length, b };
  }
  // приклад полотна: кожна петля намальована окремо, довгі СН перекривають ряд під собою
  const mix = (c, t, q) => {
    const n = parseInt(c.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * q)).join() + ')';
  };
  function sprite(c, s, long) {
    const e = document.createElement('canvas'),
      h = long ? 2 * s : s;
    e.width = s + 2;
    e.height = h + 2;
    const g = e.getContext('2d');
    g.translate(1, 1);
    g.lineCap = 'round';
    const st = (col, w, ...p) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(p[0] * s, p[1] * s);
      g.quadraticCurveTo(p[2] * s, p[3] * s, p[4] * s, p[5] * s);
      g.stroke();
    };
    if (long) {
      for (const [x, d] of [
        [0.3, -0.1],
        [0.7, 0.1],
      ]) {
        st(mix(c, 0, 0.45), s * 0.46, x + d * 0.5, 0.25, x - d, 1, x + d * 0.3, 1.75);
        st(c, s * 0.34, x + d * 0.5, 0.25, x - d, 1, x + d * 0.3, 1.75);
        st(mix(c, 255, 0.3), s * 0.09, x + d * 0.5 - 0.07, 0.35, x - d - 0.07, 1, x + d * 0.3 - 0.07, 1.6);
      }
      for (let y = 0.45; y < 1.7; y += 0.32)
        st(mix(c, 0, 0.3), s * 0.06, 0.16, y + 0.1, 0.5, y - 0.08, 0.84, y + 0.1);
    } else {
      for (const [a, b] of [
        [0.12, 0.44],
        [0.88, 0.56],
      ]) {
        st(mix(c, 0, 0.45), s * 0.42, a, 0.3, a, 0.72, b, 0.8);
        st(c, s * 0.3, a, 0.3, a, 0.72, b, 0.8);
        st(mix(c, 255, 0.28), s * 0.08, a, 0.3, a, 0.62, b, 0.72);
      }
      st(mix(c, 0, 0.4), s * 0.26, 0.08, 0.2, 0.5, 0.02, 0.92, 0.2);
      st(mix(c, 255, 0.12), s * 0.17, 0.08, 0.2, 0.5, 0.04, 0.92, 0.2);
    }
    return e;
  }
  function clothAt(g, p, s, X, Y, W, H) {
    const q = [0, 1].map((d) => [sprite(col[d ? 0 : 1], s, 0), sprite(col[d ? 0 : 1], s, 1)]),
      R = (y) => p.h - md2(y, p.h),
      md2 = (v, n) => ((v % n) + n) % n;
    g.save();
    g.beginPath();
    g.rect(X, Y, W * s, H * s);
    g.clip();
    const off = p.k === 'rep' ? md2(-H, p.h) : 0;
    for (let y = 0; y < H; y++) {
      g.fillStyle = mix(col[(H - y) % 2 ? 0 : 1], 0, 0.32);
      g.fillRect(X, Y + y * s, W * s, s);
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const r = R(y + off);
        g.drawImage(q[r % 2][0], X + x * s - 1, Y + y * s - 1);
      }
    for (let y = -1; y < H; y++)
      for (let x = 0; x < W; x++) {
        const r = R(y + off);
        if ((y >= 0 || p.k === 'rep') && isX(p, r, x % p.w))
          g.drawImage(q[r % 2][1], X + x * s - 1, Y + y * s - 1);
      }
    g.restore();
  }
  function cloth(c, big) {
    const p = V,
      s = big ? 14 : 10;
    let W,
      H,
      n = 1,
      m = 1;
    if (p.k === 'rep') {
      W = Math.max(60, p.w * 2);
      H = Math.max(48, p.h * 2);
      if (H % 2) H++;
    } else if (p.k === 'bor') {
      W = Math.max(60, p.w * 2);
      H = p.h;
      m = p.h < 20 ? 2 : 1;
    } else {
      W = p.w;
      H = p.h;
      if (!mode && big) {
        n = 2;
        m = 2;
      }
    }
    const k = Math.min(1, Math.sqrt(12e6 / (W * n * H * m)) / s),
      z1 = Math.max(4, Math.floor(s * k)),
      gap = n * m > 1 ? z1 : 0;
    c.width = W * n * z1 + gap * (n - 1);
    c.height = H * m * z1 + gap * (m - 1);
    const g = c.getContext('2d');
    g.fillStyle = mix(col[0], 0, 0.3);
    g.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) clothAt(g, p, z1, i * (W * z1 + gap), j * (H * z1 + gap), W, H);
  }
  function setView() {
    const p = cur;
    if (mode) {
      const k = fkey(),
        o = (fm[k] ??= { row: 1, w: SZ[mode][0], h: SZ[mode][1], fr: true });
      V = compose(p, o);
      o.row = lim(o.row, 1, V.h);
      $('fw').value = o.w;
      $('fh').value = o.h;
      $('fr').setAttribute('aria-pressed', !!o.fr);
    } else V = p;
    $('fs').hidden = !mode;
    $('fi').hidden = p.k === 'pic';
    for (const b of $('fo').children) b.setAttribute('aria-pressed', b.dataset.m === mode);
    $('fo').children[0].textContent = { pic: 'Картинка', bor: 'Бордюр', rep: 'Рапорт' }[p.k];
    $('inf').textContent = mode
      ? `Весь виріб: ${V.w} × ${V.h} (петлі × ряди). Набір: ${V.w} + 2 крайові + 1 для підйому = ${V.w + 3} ПП`
      : p.k === 'pic'
        ? `Квадрат: ${p.w} петель + 2 крайові, ${p.h} рядів`
        : p.k === 'bor'
          ? `Рапорт ${p.w} петель, висота ${p.h} рядів. Набір: ${p.w} × повтори + 2`
          : `Рапорт ${p.w} петель × ${p.h} рядів. Набір: ${p.w} × повтори + 2`;
    $('st').textContent =
      V.k === 'rep'
        ? "Перед рядом 1 зв'яжи два ряди СБН: темний, потім світлий. Закінчи ще одним рядом 1."
        : 'Починай одразу з ряду 1 темною ниткою.';
    z = lim(Math.floor(($('sc').clientWidth - 56) / (V.w + 2)), 11, 30);
    chart();
    seeRow();
    $('sc').scrollLeft = 99999;
    cloth($('sw'));
  }
  const nm = (p) => (p.n > 1000 ? p.t : p.n + '. ' + p.t);
  const seen = new IntersectionObserver(
    (es) => {
      for (const e of es)
        if (e.isIntersecting) {
          seen.unobserve(e.target);
          thumb(e.target, e.target._p);
        }
    },
    { rootMargin: '400px' },
  );
  function list() {
    seen.disconnect();
    const q = $('q').value.trim().toLowerCase(),
      k = $('cat').value,
      src = tab === 'mine' ? mine : [...mine, ...D],
      L = src.filter(
        (p) =>
          (!q || p.t.toLowerCase().includes(q)) &&
          (!k || (k === 'ua' ? p.u : k === 'new' ? p.n > 143 && p.n < 1000 : p.c === k)) &&
          (tab !== 'fav' || fav.has(p.n)) &&
          (tab !== 'work' || started(p) > 1),
      );
    shown = L;
    pal();
    for (const b of $('tb').children) b.setAttribute('aria-pressed', b.dataset.v === tab);
    $('g').replaceChildren(
      ...L.map((p) => {
        const b = document.createElement('button'),
          c = document.createElement('canvas'),
          n = document.createElement('b'),
          s = document.createElement('span');
        c._p = p;
        seen.observe(c);
        n.textContent = nm(p);
        s.textContent = `${p.n > 143 && p.n < 1000 ? 'Нова, ' : ''}${p.w} × ${p.h}${started(p) > 1 ? ', ряд ' + started(p) : ''}`;
        b.append(c, n, s);
        b.onclick = () => {
          location.hash = 'uzor-' + p.n;
        };
        return b;
      }),
    );
    $('none').hidden = L.length > 0;
    $('none').textContent =
      q || k
        ? 'Нічого не знайдено. Спробуй інше слово або розділ.'
        : {
            work: "Тут з'являться схеми, які ти почнеш в'язати: відкрий схему й натисни «Наступний ряд».",
            fav: 'Тут будуть схеми, які ти додаси в обрані.',
            mine: 'Тут будуть твої власні схеми.',
          }[tab] || '';
    hero();
  }
  function hero() {
    const c = $('hero');
    draw(
      c,
      D.find((p) => p.t === 'Ромби в ромбах'),
      Math.ceil((c.clientWidth || 360) / 6),
      25,
      6,
    );
    c.style.height = '150px';
    c.style.objectFit = 'cover';
  }
  // «3 СН, 2 СБН, 3 СН, 2 СБН» -> «(3 СН, 2 СБН) × 2»
  function pack(t) {
    const o = [];
    for (let i = 0; i < t.length;) {
      let best = 0,
        L = 0,
        N = 0;
      for (let l = 2; l <= (t.length - i) / 2; l++) {
        let n = 1;
        while (
          i + (n + 1) * l <= t.length &&
          t.slice(i + n * l, i + (n + 1) * l).every((v, j) => v === t[i + j])
        )
          n++;
        if (n > 1 && (n - 1) * l > best) {
          best = (n - 1) * l;
          L = l;
          N = n;
        }
      }
      if (best > 1) {
        o.push(`(${t.slice(i, i + L).join(', ')}) × ${N}`);
        i += L * N;
      } else o.push(t[i++]);
    }
    return o;
  }
  function chart() {
    const p = V,
      c = $('ch'),
      r = row(),
      m = 34;
    z = Math.min(z, Math.floor(Math.sqrt(12e6 / (p.w + 2) / (p.h + 3))));
    const ex = p.k === 'rep' ? 3 : 1,
      w = (p.w + 2) * z + Math.max(m, z + 30),
      h = (p.h + ex) * z + 20,
      dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(14e6 / w / h));
    c.width = w * dpr;
    c.height = h * dpr;
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.translate(z, 0);
    const lum = (s) => {
        const n = parseInt(s.slice(1), 16);
        return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
      },
      ink = [lum(col[0]) > 140 ? '#000' : '#fff', lum(col[1]) > 140 ? '#000' : '#fff'];
    g.textBaseline = 'middle';
    for (let i = 1; i <= p.h; i++) {
      const y = (p.h - i) * z;
      for (let x = 0; x < p.w; x++) {
        const d = px(p, i, x) === '1';
        g.fillStyle = col[d ? 0 : 1];
        g.fillRect(x * z, y, z, z);
        if (isX(p, i, x)) {
          g.strokeStyle = ink[d ? 0 : 1];
          g.lineWidth = Math.max(1, z * 0.1);
          const a = z * 0.27;
          g.beginPath();
          g.moveTo(x * z + a, y + a);
          g.lineTo(x * z + z - a, y + z - a);
          g.moveTo(x * z + z - a, y + a);
          g.lineTo(x * z + a, y + z - a);
          g.stroke();
        }
      }
      g.fillStyle = col[i % 2 ? 0 : 1];
      g.fillRect((p.w + 1) * z + 2, y, 6, z);
      g.fillStyle = '#222';
      g.font = `${i === r ? '800 ' : ''}${Math.min(12, z * 0.75)}px Montserrat,sans-serif`;
      g.fillText(i, (p.w + 1) * z + 11, y + z / 2);
    }
    // крайові петлі, підготовчі ряди й ланцюжок
    const edge = (x, y, d) => {
      g.fillStyle = col[d ? 0 : 1];
      g.fillRect(x * z, y * z, z, z);
      g.strokeStyle = ink[d ? 0 : 1];
      g.lineWidth = Math.max(1, z * 0.1);
      const a = z * 0.25,
        X = x * z,
        Y = y * z;
      g.beginPath();
      g.moveTo(X + z / 2, Y + a);
      g.lineTo(X + z / 2, Y + z - a);
      g.moveTo(X + a, Y + z / 2);
      g.lineTo(X + z - a, Y + z / 2);
      g.stroke();
    };
    for (let i = 1; i <= p.h; i++) for (const x of [-1, p.w]) edge(x, p.h - i, i % 2);
    if (ex === 3)
      for (const [k, d] of [
        [0, 0],
        [1, 1],
      ]) {
        g.fillStyle = col[d ? 0 : 1];
        g.fillRect(0, (p.h + k) * z, p.w * z, z);
        edge(-1, p.h + k, d);
        edge(p.w, p.h + k, d);
        g.fillStyle = col[d ? 0 : 1];
        g.fillRect((p.w + 1) * z + 2, (p.h + k) * z, 6, z);
        g.fillStyle = '#222';
        g.fillText(d ? 'П1' : 'П2', (p.w + 1) * z + 11, (p.h + k + 0.5) * z);
      }
    {
      const y = (p.h + ex - 0.5) * z;
      for (let x = -1; x <= p.w + 1; x++) {
        g.beginPath();
        g.ellipse((x + 0.5) * z + (x > p.w ? 2 : 0), y, z * 0.42, z * 0.24, 0, 0, 7);
        g.fillStyle = col[0];
        g.fill();
        g.strokeStyle = '#8888';
        g.lineWidth = 0.5;
        g.stroke();
      }
      g.fillStyle = '#222';
      g.fillText('ПП', (p.w + 2) * z + 4, y);
    }
    g.strokeStyle = '#8888';
    g.lineWidth = 0.5;
    g.beginPath();
    for (let x = -1; x <= p.w + 1; x++) {
      g.moveTo(x * z, 0);
      g.lineTo(x * z, (p.h + ex - 1) * z);
    }
    for (let y = 0; y < p.h + ex; y++) {
      g.moveTo(-z, y * z);
      g.lineTo((p.w + 1) * z, y * z);
    }
    g.stroke();
    g.strokeStyle = '#12263f';
    g.lineWidth = 2;
    g.beginPath();
    for (const x of [0, p.w]) {
      g.moveTo(x * z, 0);
      g.lineTo(x * z, (p.h + ex - 1) * z);
    }
    if (ex === 3) {
      g.moveTo(-z, p.h * z);
      g.lineTo((p.w + 1) * z, p.h * z);
    }
    g.stroke();
    g.strokeStyle = '#12263faa';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 10; x < p.w; x += 10) {
      g.moveTo((p.w - x) * z, 0);
      g.lineTo((p.w - x) * z, p.h * z);
    }
    for (let y = 10; y < p.h; y += 10) {
      g.moveTo(0, (p.h - y) * z);
      g.lineTo(p.w * z, (p.h - y) * z);
    }
    g.stroke();
    g.fillStyle = '#222';
    g.font = '11px Montserrat,sans-serif';
    g.textAlign = 'center';
    for (let i = 5; i <= p.w; i += 5) g.fillText(i, (p.w - i + 0.5) * z, (p.h + ex) * z + 10);
    for (const [k, q] of [
      ['#12263f', 6],
      ['#fff', 2.5],
    ]) {
      g.strokeStyle = k;
      g.lineWidth = q;
      g.strokeRect(3 - z, (p.h - r) * z - 1, (p.w + 2) * z - 5, z + 2);
    }
    let t = [],
      n = 0,
      k = null;
    for (let x = p.w - 1; x >= 0; x--) {
      const q = isX(p, r, x) ? 'СН' : 'СБН';
      if (q === k) n++;
      else {
        if (k) t.push(n + ' ' + k);
        k = q;
        n = 1;
      }
    }
    t.push(n + ' ' + k);
    $('rn').textContent = `Ряд ${r} з ${p.h}, ${r % 2 ? 'темна' : 'світла'} нитка`;
    $('rt').textContent =
      (r > 1
        ? ''
        : p.k === 'rep'
          ? 'Спершу ланцюжок ПП і два ряди СБН: П1 темний, П2 світлий. Далі: '
          : `Спершу ланцюжок${p.k === 'pic' ? ': ' + (p.w + 3) + ' ПП' : ' ПП'}. Далі: `) +
      '1 крайова, ' +
      (p.k === 'pic' ? pack(t).join(', ') : 'повторюй [' + pack(t).join(', ') + ']') +
      ', 1 крайова.';
    $('pr').disabled = r <= 1;
    $('nx').textContent = r < p.h ? 'Наступний ряд' : p.k === 'rep' ? 'Знову з ряду 1' : 'Почати спочатку';
  }
  function seeRow() {
    const s = $('sc'),
      y = (V.h - row()) * z;
    s.scrollTop = y - s.clientHeight / 2;
  }
  function favs() {
    const f = fav.has(cur.n);
    $('fv').textContent = f ? 'В обраних' : 'В обрані';
    $('fv').setAttribute('aria-pressed', f);
  }
  let back = 0;
  function route() {
    const m = /^#uzor-(\d+)$/.exec(location.hash),
      p = m && [...mine, ...D].find((p) => p.n === +m[1]),
      mk = location.hash === '#maliuvaty',
      dv = location.hash === '#dovidka',
      lm = /^#(?:navchannia|urok-([1-8]))$/.exec(location.hash);
    if ((p || mk || dv || lm) && !$('list').hidden) back = scrollY;
    $('mk').hidden = !mk;
    $('dv').hidden = !dv;
    $('ln').hidden = !lm;
    $('list').hidden = !!p || mk || dv || !!lm;
    $('one').hidden = !p;
    if (lm) {
      cur = null;
      Learn.open(+lm[1] || 0);
      scrollTo(0, 0);
      return;
    }
    if (dv) {
      cur = null;
      scrollTo(0, 0);
      return;
    }
    if (mk) {
      cur = null;
      openMk();
      scrollTo(0, 0);
      return;
    }
    if (!p) {
      cur = null;
      list();
      scrollTo(0, back);
      return;
    }
    cur = p;
    $('t').textContent = nm(p);
    if (!shown.includes(p)) shown = [...mine, ...D];
    {
      const i = shown.indexOf(p);
      $('pp').disabled = i < 1;
      $('np').disabled = i >= shown.length - 1;
    }
    $('ed').textContent = p.n > 1000 ? 'Редагувати' : 'Змінити під себе';
    mode = sel[p.n] ?? (['k', 'r', 's'].find((m) => fm[p.n + m]?.row > 1) || '');
    favs();
    setView();
    scrollTo(0, 0);
  }
  $('sb').onclick = () => {
    cloth($('bg'), true);
    $('bg').className = 'ft';
    $('dz').textContent = 'Зблизька';
    $('dg').showModal();
  };
  $('dc').onclick = () => $('dg').close();
  $('dz').onclick = () => {
    const f = $('bg').classList.toggle('ft');
    $('dz').textContent = f ? 'Зблизька' : 'Уся';
  };
  const step = (n) => {
    const r = row() + n;
    setRow(r > V.h ? 1 : Math.max(1, r));
    chart();
    seeRow();
  };
  $('fo').onclick = (e) => {
    const m = e.target.dataset.m;
    if (m === undefined) return;
    mode = m;
    sel[cur.n] = m;
    save('mz-sel', sel);
    setView();
  };
  const fsz = () => {
    const o = fm[fkey()];
    o.w = +$('fw').value;
    o.h = +$('fh').value;
    setView();
    save('mz-fmt', fm);
  };
  $('fw').onchange = $('fh').onchange = fsz;
  $('fi').onclick = () => {
    const o = fm[fkey()],
      f = o.fr ? 4 : 0,
      bh = cur.k === 'bor' ? (cur.h - 1) / 2 : cur.h / 2;
    $('fw').value =
      Math.max(1, Math.min(Math.floor((160 - f) / cur.w), Math.round((o.w - f) / cur.w))) * cur.w + f;
    $('fh').value =
      2 * (Math.max(1, Math.min(Math.floor(97 / bh), Math.round(((o.h + 1) / 2 - 4) / bh))) * bh + 4) - 1;
    fsz();
  };
  $('fr').onclick = () => {
    const o = fm[fkey()];
    o.fr = !o.fr;
    fsz();
  };
  $('nx').onclick = () => step(1);
  $('pr').onclick = () => step(-1);
  $('ch').onclick = (e) => {
    const r = V.h - Math.floor(e.offsetY / z);
    if (r >= 1 && r <= V.h) {
      setRow(r);
      chart();
    }
  };
  $('zi').onclick = () => {
    z = Math.min(44, z + 4);
    chart();
    seeRow();
  };
  $('zo').onclick = () => {
    z = Math.max(6, z - 4);
    chart();
    seeRow();
  };
  $('bk').onclick = () => {
    location.hash = 'katalog';
  };
  $('fv').onclick = () => {
    fav.has(cur.n) ? fav.delete(cur.n) : fav.add(cur.n);
    save('mz-fav', [...fav]);
    favs();
  };
  $('tb').onclick = (e) => {
    const v = e.target.dataset.v;
    if (v) {
      tab = v;
      list();
    }
  };
  const sib = (d) => {
    const p = shown[shown.indexOf(cur) + d];
    if (p) location.hash = 'uzor-' + p.n;
  };
  $('pp').onclick = () => sib(-1);
  $('np').onclick = () => sib(1);
  addEventListener('keydown', (e) => {
    if (!cur || $('dg').open || /INPUT|SELECT/.test(e.target.tagName)) return;
    const f = {
      ArrowLeft: () => sib(-1),
      ArrowRight: () => sib(1),
      ArrowUp: () => step(1),
      ArrowDown: () => step(-1),
    }[e.key];
    if (f) {
      e.preventDefault();
      f();
    }
  });
  // ---- власні схеми: a[k][x], рядок k = темний ряд, будь-який малюнок в'яжеться
  // рядок i рахуємо згори. Темна клітинка у світлому ряду можлива лише між двома темними
  const isB = (a, i) => (a.length - i) % 2 === 1;
  function snap(a) {
    const h = a.length;
    for (let i = 0; i < h; i++)
      if (!isB(a, i)) {
        const u = a[(i + h - 1) % h],
          d = a[(i + 1) % h];
        for (let x = 0; x < a[i].length; x++) a[i][x] &= u[x] & d[x];
      }
    return a;
  }
  const blank = (k, w, h) =>
    lock({ v: 2, id: 0, t: '', k, a: Array.from({ length: h }, () => Array(w).fill(0)) });
  function lock(m) {
    if (m.k !== 'rep') {
      m.a[0].fill(1);
      m.a[m.a.length - 1].fill(1);
    }
    if (m.k === 'pic') for (const r of m.a) r[0] = r[r.length - 1] = 1;
    snap(m.a);
    return m;
  }
  const oldB = (m) => {
    const a = m.a,
      h = a.length,
      o = [];
    for (let i = 0; i < h; i++) {
      if (m.k === 'rep' || i) {
        const u = a[(i + h - 1) % h];
        o.push(a[i].map((v, x) => v & u[x]));
      }
      o.push([...a[i]]);
    }
    return o;
  };
  const toA = (p) => p.b.map((r) => [...r].map(Number));
  const asP = (m) => {
    const b = m.a.map((r) => r.join(''));
    return { n: m.id, t: m.t, c: 'Мої схеми', k: m.k, w: b[0].length, h: b.length, b };
  };
  let M = load('mz-draft', null) || blank('pic', 45, 45);
  if (M.v !== 2) {
    M.a = oldB(M);
    M.v = 2;
    lock(M);
  }
  if (M.id && !mine.some((p) => p.n === M.id)) M.id = 0;
  let q0,
    tool = '1',
    mir = false,
    hist = [],
    ms = 0,
    del = false;
  const keep = () => save('mz-draft', M),
    snap2 = () => {
      hist.push(JSON.stringify(M.a));
      if (hist.length > 60) hist.shift();
    };
  function openMk() {
    const s = [M.a[0].length, M.a.length];
    $('mn').value = M.t;
    $('mt').value = M.k;
    $('mw').value = s[0];
    $('mh').value = s[1];
    $('dl').hidden = !M.id;
    del = false;
    $('dl').textContent = 'Видалити';
    $('ms').textContent = '';
    ms = Math.max(10, Math.min(24, Math.floor(($('ms0').clientWidth - 2) / s[0])));
    paint();
  }
  function paint() {
    const c = $('mc'),
      a = M.a,
      W = a[0].length,
      H = a.length,
      g = c.getContext('2d');
    c.width = W * ms;
    c.height = H * ms;
    for (let k = 0; k < H; k++)
      for (let x = 0; x < W; x++) {
        g.fillStyle = col[a[k][x] ? 0 : 1];
        g.fillRect(x * ms, k * ms, ms, ms);
      }
    for (const [n, st, lw] of [
      [1, '#8886', 1],
      [10, '#b88290', 1.5],
    ]) {
      g.strokeStyle = st;
      g.lineWidth = lw;
      g.beginPath();
      for (let x = n; x < W; x += n) {
        g.moveTo((W - x) * ms, 0);
        g.lineTo((W - x) * ms, c.height);
      }
      for (let k = n; k < H; k += n) {
        g.moveTo(0, (H - k) * ms);
        g.lineTo(c.width, (H - k) * ms);
      }
      g.stroke();
    }
    c.style.touchAction = tool === 'm' ? 'auto' : 'none';
    for (const b of $('tl').querySelectorAll('[data-t]'))
      b.setAttribute('aria-pressed', b.dataset.t === tool);
    $('mi').setAttribute('aria-pressed', mir);
    $('un').disabled = !hist.length;
    const p = asP(M);
    M.k === 'pic'
      ? draw($('pv'), p, p.w, p.h, 4)
      : draw($('pv'), p, p.w * Math.max(2, Math.ceil(48 / p.w)), M.k === 'rep' ? p.h * 2 : p.h, 4);
  }
  let last = null;
  const hit = (e) => {
    const r = $('mc').getBoundingClientRect(),
      W = M.a[0].length,
      to = [Math.floor((e.clientX - r.left) / ms), Math.floor((e.clientY - r.top) / ms)],
      fr = last || to,
      n = Math.max(1, Math.abs(to[0] - fr[0]), Math.abs(to[1] - fr[1]));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(fr[0] + ((to[0] - fr[0]) * i) / n),
        k = Math.round(fr[1] + ((to[1] - fr[1]) * i) / n);
      if (M.a[k] && x >= 0 && x < W)
        for (const q of mir ? [x, W - 1 - x] : [x]) {
          M.a[k][q] = +tool;
          if (+tool && !isB(M.a, k)) {
            const h = M.a.length;
            M.a[(k + h - 1) % h][q] = M.a[(k + 1) % h][q] = 1;
          }
        }
    }
    last = to;
    lock(M);
    paint();
  };
  $('mc').onpointerdown = (e) => {
    if (tool === 'm') return;
    snap2();
    last = null;
    try {
      $('mc').setPointerCapture(e.pointerId);
    } catch {}
    hit(e);
  };
  $('mc').onpointermove = (e) => {
    if (last) hit(e);
  };
  $('mc').onpointerup = $('mc').onpointercancel = () => {
    if (last) {
      last = null;
      keep();
    }
  };
  $('tl').onclick = (e) => {
    const v = e.target.dataset.t;
    if (v) {
      tool = v;
      paint();
    }
  };
  $('mi').onclick = () => {
    mir = !mir;
    paint();
  };
  $('un').onclick = () => {
    if (hist.length) {
      M.a = JSON.parse(hist.pop());
      lock(M);
      $('mw').value = M.a[0].length;
      $('mh').value = M.a.length;
      keep();
      paint();
    }
  };
  $('cl0').onclick = () => {
    snap2();
    for (const r of M.a) r.fill(0);
    lock(M);
    keep();
    paint();
  };
  $('mz').onclick = () => {
    ms = Math.min(40, ms + 4);
    paint();
  };
  $('mo').onclick = () => {
    ms = Math.max(4, ms - 4);
    paint();
  };
  const size = () => {
    const cl = (i, lo, hi, d) => Math.min(hi, Math.max(lo, Math.round(+$(i).value) || d)),
      w = cl('mw', 4, 121, 45),
      a = M.a,
      W = a[0].length,
      H = a.length,
      rp = M.k === 'rep';
    let h = cl('mh', 5, 121, 45);
    if (h % 2 === (rp ? 1 : 0)) h += h > 120 ? -1 : 1;
    const f = rp ? 0 : 1,
      fx = M.k === 'pic' ? 1 : 0;
    $('mw').value = w;
    $('mh').value = h;
    if (w === W && h === H) return;
    snap2();
    const dx = Math.floor((w - W) / 2);
    let dy = Math.floor((h - H) / 2);
    if ((h - H - dy) % 2) dy++;
    M.a = Array.from({ length: h }, (_, k) =>
      Array.from({ length: w }, (_, x) => {
        const q = k - dy,
          u = x - dx;
        return q >= f && q < H - f && u >= fx && u < W - fx ? a[q][u] : 0;
      }),
    );
    lock(M);
    keep();
    paint();
  };
  $('mw').onchange = $('mh').onchange = size;
  $('mf').onclick = (e) => {
    const v = e.target.dataset.s;
    if (!v) return;
    [$('mw').value, $('mh').value] = v.split(',');
    size();
    ms = Math.max(10, Math.min(24, Math.floor(($('ms0').clientWidth - 2) / M.a[0].length)));
    paint();
  };
  $('mn').oninput = () => {
    M.t = $('mn').value;
    keep();
  };
  $('mt').onchange = () => {
    snap2();
    const was = M.k;
    const a = M.a,
      H = a.length;
    if (M.k !== 'rep') {
      a[0].fill(0);
      a[H - 1].fill(0);
    }
    if (M.k === 'pic') for (const r of a) r[0] = r[r.length - 1] = 0;
    M.k = $('mt').value;
    if (was !== 'rep' && M.k === 'rep') a.unshift(Array(a[0].length).fill(0));
    if (was === 'rep' && M.k !== 'rep') a.shift();
    lock(M);
    $('mh').value = M.a.length;
    keep();
    paint();
  };
  $('nw').onclick = () => {
    if (M.id) {
      M = blank('pic', 45, 45);
      keep();
    }
    hist = [];
    location.hash = 'maliuvaty';
  };
  $('ed').onclick = () => {
    const own = cur.n > 1000;
    M = lock({ v: 2, id: own ? cur.n : 0, t: own ? cur.t : cur.t + ' (моя)', k: cur.k, a: toA(cur) });
    hist = [];
    keep();
    location.hash = 'maliuvaty';
  };
  let from = 'katalog';
  $('lb').onclick = () => {
    location.hash = 'navchannia';
  };
  $('hp').onclick = $('h2').onclick = () => {
    from = location.hash.slice(1) || 'katalog';
    location.hash = 'dovidka';
  };
  $('db').onclick = () => {
    location.hash = from;
  };
  $('mb').onclick = () => {
    location.hash = 'katalog';
  };
  $('sv').onclick = () => {
    M.t = M.t.trim() || 'Моя схема ' + (mine.length + 1);
    if (!M.id) M.id = Date.now();
    const p = asP(M),
      i = mine.findIndex((q) => q.n === p.n);
    i < 0 ? mine.unshift(p) : (mine[i] = p);
    save('mz-mine', mine);
    if (rows[p.n] > p.h) {
      rows[p.n] = 1;
      save('mz-rows', rows);
    }
    keep();
    shown = [];
    location.hash = 'uzor-' + p.n;
  };
  $('dl').onclick = () => {
    if (!del) {
      del = true;
      $('dl').textContent = 'Точно видалити?';
      return;
    }
    mine = mine.filter((p) => p.n !== M.id);
    delete rows[M.id];
    for (const m of ['k', 'r', 's']) delete fm[M.id + m];
    save('mz-fmt', fm);
    fav.delete(M.id);
    save('mz-mine', mine);
    save('mz-rows', rows);
    save('mz-fav', [...fav]);
    M = blank('pic', 45, 45);
    keep();
    shown = [];
    location.hash = 'katalog';
  };
  $('cat').innerHTML =
    '<option value="">Усі розділи</option><option value="ua">Українські мотиви</option><option value="new">Нові схеми</option>' +
    [...new Set(D.map((p) => p.c))].map((c) => `<option>${c}</option>`).join('');
  $('q').oninput = $('cat').onchange = list;
  const PA = [
    ['#12263f', '#f2f0e4', 'темно-синя і кремова'],
    ['#5a7d9d', '#f2f0e4', 'джинсова і кремова'],
    ['#b88290', '#f2f0e4', 'пудрово-рожева і кремова'],
    ['#6b8079', '#f2f0e4', 'шавлієва і кремова'],
    ['#6b7880', '#d9d9d9', 'графітова і світло-сіра'],
    ['#4c6a86', '#cebfac', 'синя і бежева'],
    ['#12263f', '#accbe0', 'темно-синя і блакитна'],
    ['#12263f', '#a4c4b9', "темно-синя і м'ятна"],
    ['#12263f', '#b3a9c4', 'темно-синя і лавандова'],
    ['#12263f', '#b4959d', 'темно-синя і рожева'],
  ];
  const pal = () =>
    $('pa').replaceChildren(
      ...PA.map(([a, b, t]) => {
        const e = document.createElement('button');
        e.style.background = `linear-gradient(90deg,${a} 50%,${b} 50%)`;
        e.title = t;
        e.setAttribute('aria-label', t);
        e.setAttribute('aria-pressed', col[0] === a && col[1] === b);
        e.onclick = () => {
          col = [a, b];
          $('cd').value = a;
          $('cl').value = b;
          save('mz-col', col);
          list();
        };
        return e;
      }),
    );
  $('cd').onchange = $('cl').onchange = () => {
    col = [$('cd').value, $('cl').value];
    save('mz-col', col);
    list();
  };
  window.MZ = {
    D,
    clothAt,
    get col() {
      return col;
    },
    learned: () => learned,
    learn(i) {
      if (!learned.includes(i)) {
        learned = [...learned, i].sort();
        save('mz-learn', learned);
      }
    },
  };
  addEventListener('hashchange', route);
  route();
  // ---- синхронізація: один документ на схему; base = останній відомий стан у спільному сховищі
  {
    const DEF = '["#12263f","#f2f0e4"]',
      say = (t) => {
        $('sy').hidden = !t;
        $('sy').textContent = t;
      };
    let base = load('mz-base', {}),
      coll = null,
      ready = false,
      busy = false,
      tm = 0,
      fails = 0;
    const canon = (d) => {
      if (!d) return null;
      if (d.w)
        return +d.w > 0 && +d.h > 0
          ? JSON.stringify({ row: Math.max(1, +d.row || 1), w: +d.w, h: +d.h, fr: !!d.fr })
          : null;
      if (Array.isArray(d.learn)) {
        const l = [...new Set(d.learn.map(Number))].filter((n) => n >= 1 && n <= 8).sort();
        return l.length ? JSON.stringify({ learn: l }) : null;
      }
      if (Array.isArray(d.col))
        return d.col.length === 2 &&
          d.col.every((c) => /^#[0-9a-f]{6}$/i.test(c)) &&
          JSON.stringify(d.col) !== DEF
          ? JSON.stringify({ col: [...d.col] })
          : null;
      const o = d.own,
        own =
          o &&
          Array.isArray(o.b) &&
          o.b.length &&
          o.b.every((r) => /^[01]+$/.test(r) && r.length === o.b[0].length) &&
          ['pic', 'rep', 'bor'].includes(o.k)
            ? { t: String(o.t || ''), k: o.k, b: [...o.b] }
            : null,
        row = Math.max(1, +d.row || 1),
        f = !!d.fav;
      return row > 1 || f || own ? JSON.stringify({ row, fav: f, own }) : null;
    };
    const items = () => {
      const r = {},
        add = (n) => {
          const p = mine.find((p) => p.n === n),
            v = canon({ row: rows[n], fav: fav.has(n), own: p });
          if (v) r['p-' + n] = v;
        };
      new Set([...Object.keys(rows).map(Number), ...fav, ...mine.map((p) => p.n)]).forEach(add);
      for (const k in fm) {
        const o = fm[k],
          q = SZ[k.slice(-1)];
        if (o.row > 1 || !o.fr || o.w !== q[0] || o.h !== q[1]) r['f-' + k] = canon(o);
      }
      const c = canon({ col });
      if (c) r['s-col'] = c;
      const l = canon({ learn: learned });
      if (l) r['s-learn'] = l;
      return r;
    };
    const put = (id, v) => {
      const d = v ? JSON.parse(v) : null;
      if (id === 's-col') {
        col = d ? d.col : JSON.parse(DEF);
        $('cd').value = col[0];
        $('cl').value = col[1];
        return;
      }
      if (id === 's-learn') {
        learned = d ? d.learn : [];
        return;
      }
      if (id[0] === 'f') {
        if (d) fm[id.slice(2)] = d;
        else delete fm[id.slice(2)];
        return;
      }
      const n = +id.slice(2);
      if (d && d.row > 1) rows[n] = d.row;
      else delete rows[n];
      d && d.fav ? fav.add(n) : fav.delete(n);
      const i = mine.findIndex((p) => p.n === n);
      if (d && d.own) {
        const o = d.own,
          p = { n, t: o.t, c: 'Мої схеми', k: o.k, w: o.b[0].length, h: o.b.length, b: o.b };
        i < 0 ? mine.unshift(p) : (mine[i] = p);
      } else if (i >= 0) mine.splice(i, 1);
    };
    const diff = () => {
      const L = items();
      return [...new Set([...Object.keys(L), ...Object.keys(base)])].filter(
        (i) => (L[i] ?? null) !== (base[i] ?? null),
      );
    };
    let wr = 0;
    async function push() {
      clearTimeout(tm);
      if (!ready || busy) return;
      busy = true;
      try {
        for (let q; (q = diff()).length;) {
          wr++;
          say('Зберігаю…');
          const id = q[0],
            v = items()[id] ?? null;
          v ? await coll.doc(id).set(JSON.parse(v)) : await coll.doc(id).delete();
          if (v) base[id] = v;
          else delete base[id];
          save('mz-base', base);
        }
        fails = 0;
        say('Збережено. Видно на всіх твоїх пристроях.');
      } catch (e) {
        fails++;
        say('Поки що збережено лише на цьому пристрої.');
        if (fails < 6 && !/invalid|quota|revoked|granted|capab/.test(e?.code || ''))
          tm = setTimeout(push, 4000 * fails);
      } finally {
        busy = false;
        wr++;
        if (late)
          setTimeout(() => {
            if (late && !busy && !diff().length) take(late);
          }, 400);
      }
    }
    touch = () => {
      if (ready) {
        clearTimeout(tm);
        tm = setTimeout(push, 700);
      }
    };
    addEventListener('visibilitychange', () => {
      if (document.hidden) push();
    });
    addEventListener('online', () => {
      fails = 0;
      push();
    });
    let late = null;
    function take(snap) {
      if (snap.metadata.fromCache) return;
      if (busy) {
        late = snap;
        return;
      }
      late = null;
      const L = items(),
        Q = {};
      for (const d of snap.docs) {
        const v = canon(d.data());
        if (v && /^(p-\d+|f-\d+[krs]|s-col|s-learn)$/.test(d.id)) Q[d.id] = v;
      }
      let ch = false;
      for (const id of new Set([...Object.keys(L), ...Object.keys(Q), ...Object.keys(base)])) {
        const l = L[id] ?? null,
          r = Q[id] ?? null,
          b = base[id] ?? null;
        let v = l;
        if (l === b || (id === 's-col' && r && !b)) v = r;
        else if (r !== b && r !== l) {
          if (!l) v = r;
          else if (r && id !== 's-col') {
            const x = JSON.parse(l),
              y = JSON.parse(r);
            v =
              id === 's-learn'
                ? canon({ learn: [...x.learn, ...y.learn] })
                : id[0] === 'f'
                  ? x.row >= y.row
                    ? l
                    : r
                  : canon({ row: Math.max(x.row, y.row), fav: x.fav || y.fav, own: x.own || y.own });
          }
        }
        if (v !== l) {
          put(id, v);
          ch = true;
        }
      }
      base = Q;
      save('mz-base', base);
      ready = true;
      if (ch) {
        save('mz-rows', rows);
        save('mz-fav', [...fav]);
        save('mz-mine', mine);
        save('mz-col', col);
        save('mz-fmt', fm);
        save('mz-learn', learned);
        if (!$('list').hidden) list();
        else if (cur) {
          const p = [...mine, ...D].find((p) => p.n === cur.n);
          if (p) {
            cur = p;
            favs();
            setView();
          } else location.hash = 'katalog';
        }
      }
      diff().length ? push() : say('Збережено. Видно на всіх твоїх пристроях.');
    }
    if (window.claude?.use)
      (async () => {
        say('Підключаю спільне збереження…');
        const no = "Немає зв'язку зі спільним сховищем. Поки що все зберігається лише на цьому пристрої.",
          w = setTimeout(() => say(no), 10000);
        try {
          const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]),
            id = db && user ? await user.id() : null;
          if (!id) {
            clearTimeout(w);
            say(no);
            return;
          }
          coll = db.collection('data/users/' + id);
          coll.onSnapshot(
            (s) => {
              if (!s.metadata.fromCache) clearTimeout(w);
              take(s);
            },
            () => {
              clearTimeout(w);
              ready = false;
              say(no);
            },
          );
        } catch {
          clearTimeout(w);
          say(no);
        }
      })();
    // власний хостинг: функція /api/sync і таємний код замість акаунта
    const inClaude = !!window.claude?.use,
      API = '/api/sync';
    let code = load('mz-code', ''),
      poll = 0;
    const call = async (method, body, c = code) => {
      const r = await fetch(API, {
        method,
        cache: 'no-store',
        headers: { 'x-code': c, ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('json'))
        throw { code: r.status === 413 ? 'quota' : r.status === 404 ? 'none' : 'unavailable' };
      return r.json();
    };
    async function pull() {
      if (!code || busy || document.hidden) return;
      const w = wr;
      try {
        const d = await call('GET');
        if (w === wr && !busy)
          take({
            docs: Object.entries(d.docs || {}).map(([id, v]) => ({ id, data: () => v })),
            metadata: { fromCache: false },
          });
      } catch {
        say("Немає зв'язку зі спільним сховищем. Поки що все зберігається лише на цьому пристрої.");
      }
    }
    function connect() {
      clearInterval(poll);
      if (!code) return;
      coll = {
        doc: (id) => ({
          set: (data) => call('POST', { id, data }),
          delete: () => call('POST', { id, data: null }),
        }),
      };
      say('Підключаю спільне збереження…');
      pull();
      poll = setInterval(pull, 20000);
    }
    const useCode = (c) => {
      code = c;
      save('mz-code', c);
      base = {};
      save('mz-base', base);
      ready = false;
      if (c) connect();
      else {
        clearInterval(poll);
        say('');
        coll = null;
      }
    };
    if (!inClaude) {
      addEventListener('visibilitychange', () => {
        if (!document.hidden) pull();
      });
      connect();
    }
    // вікно «Мої пристрої»
    const AB = 'abcdefghjkmnpqrstuvwxyz23456789',
      fmt = (c) => c.match(/.{4}/g).join('-'),
      note = (t) => {
        $('pn').textContent = t;
      };
    function devs() {
      $('pc').hidden = inClaude;
      $('pi').hidden = !inClaude;
      $('pf').hidden = inClaude;
      $('p1').hidden = !!code;
      $('p2').hidden = !code;
      $('pk').textContent = code ? fmt(code) : '';
      note('');
    }
    $('dv2').onclick = () => {
      devs();
      $('pd').showModal();
    };
    $('px').onclick = () => $('pd').close();
    $('pm').onclick = async () => {
      const a = crypto.getRandomValues(new Uint8Array(40)),
        c = [...a]
          .filter((v) => v < 248)
          .slice(0, 16)
          .map((v) => AB[v % 31])
          .join('');
      if (c.length < 16) return $('pm').onclick();
      note('Створюю…');
      try {
        await call('POST', { create: true }, c);
        useCode(c);
        devs();
        note('Готово. Введи цей код на іншому пристрої.');
      } catch {
        note('На цьому хостингу немає спільного сховища. Скористайся файлом нижче.');
      }
    };
    $('pj').onclick = async () => {
      const c = $('pv2')
        .value.toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      if (c.length !== 16) {
        note('У коді 16 букв і цифр.');
        return;
      }
      note('Перевіряю…');
      try {
        await call('GET', null, c);
        useCode(c);
        devs();
        note("Підключено. Дані обох пристроїв об'єднано.");
      } catch (e) {
        note(
          e?.code === 'none'
            ? 'Такого коду немає. Перевір, чи все введено правильно.'
            : 'Спільне сховище зараз недоступне. Спробуй пізніше або скористайся файлом нижче.',
        );
      }
    };
    $('py').onclick = async () => {
      try {
        await navigator.clipboard.writeText(fmt(code));
        note('Код скопійовано.');
      } catch {
        note('Не вийшло скопіювати. Перепиши код вручну.');
      }
    };
    $('pu').onclick = () => {
      useCode('');
      devs();
      note('Цей пристрій відключено. Дані на ньому лишилися.');
    };
    $('pe').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify({
              mozaika: 1,
              docs: Object.fromEntries(Object.entries(items()).map(([k, v]) => [k, JSON.parse(v)])),
            }),
          ],
          { type: 'application/json' },
        ),
      );
      a.download = 'mozaika-moi-dani.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      note('Файл збережено.');
    };
    $('pl').onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (d.mozaika !== 1) throw 0;
        const L = items();
        let n = 0;
        for (const [id, raw] of Object.entries(d.docs)) {
          if (!/^(p-\d+|f-\d+[krs]|s-col|s-learn)$/.test(id)) continue;
          const r = canon(raw),
            l = L[id];
          if (!r || r === l) continue;
          const x = l && JSON.parse(l),
            y = JSON.parse(r);
          put(
            id,
            !l || id === 's-col'
              ? r
              : id === 's-learn'
                ? canon({ learn: [...x.learn, ...y.learn] })
                : id[0] === 'f'
                  ? x.row >= y.row
                    ? l
                    : r
                  : canon({ row: Math.max(x.row, y.row), fav: x.fav || y.fav, own: x.own || y.own }),
          );
          n++;
        }
        save('mz-rows', rows);
        save('mz-fav', [...fav]);
        save('mz-mine', mine);
        save('mz-col', col);
        save('mz-fmt', fm);
        save('mz-learn', learned);
        list();
        note(n ? 'Дані з файлу додано.' : 'Усе з цього файлу тут уже є.');
      } catch {
        note('Це не файл із даними «Мозаїки».');
      }
    };
  }
}
