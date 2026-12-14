/* Secciones inmersivas guiadas por scroll (técnicas de lusion.co):
   · Reel: la tarjeta crece a pantalla completa mientras el titular se abre en dos
   · Galería horizontal fija (pinned) para soluciones
   · Marquesinas de industrias cuya velocidad reacciona al scroll
   · Mapa de puntos de México que reacciona al cursor
   Todo corre en el loop único de main.js (window.BatiaLoop). */
(() => {
  'use strict';
  const EN_MAP = (document.documentElement.lang || '').startsWith('en');
  const loop = window.BatiaLoop;
  if (!loop) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const damp = (c, t, k, dt) => c + (t - c) * (1 - Math.exp(-k * dt));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  /* ---------- Reel ---------- */
  const reel = document.getElementById('reel');
  if (reel && !reduced) {
    const card = reel.querySelector('.reel__card');
    const left = reel.querySelector('.reel__word--l');
    const right = reel.querySelector('.reel__word--r');
    const outro = reel.querySelector('.reel__outro');
    const words = reel.querySelector('.reel__words');
    const media = reel.querySelector('.reel__media');
    let p = 0;
    loop.add((dt) => {
      const r = reel.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const target = clamp(-r.top / Math.max(1, total), 0, 1);
      p = damp(p, target, 8, dt);
      const e = ease(clamp(p / 0.75, 0, 1));
      const s = 0.34 + 0.66 * e;
      card.style.transform = `scale(${s.toFixed(4)})`;
      card.style.borderRadius = `${(48 * (1 - e) / s).toFixed(1)}px`;
      // Las palabras quedan a los lados de la tarjeta y la tarjeta las empuja fuera ("Play reel")
      const vw = window.innerWidth, vh = window.innerHeight, col = vw < vh;
      words.classList.toggle('is-col', col);
      const half = (col ? vh : vw) * s / 2 + 18;
      left.style.transform = col ? `translate3d(0,${-half}px,0)` : `translate3d(${-half}px,0,0)`;
      right.style.transform = col ? `translate3d(0,${half}px,0)` : `translate3d(${half}px,0,0)`;
      left.style.opacity = right.style.opacity = (1 - clamp((e - 0.55) / 0.3, 0, 1)).toFixed(3);
      media.style.setProperty('--shade', clamp((p - 0.6) / 0.25, 0, 1).toFixed(3));
      outro.style.opacity = clamp((p - 0.72) / 0.2, 0, 1).toFixed(3);
      outro.style.transform = `translate3d(0, ${(1 - clamp((p - 0.72) / 0.2, 0, 1)) * 40}px, 0)`;
    });
  }

  /* ---------- Galería horizontal fija ---------- */
  const hs = document.getElementById('hscroll');
  if (hs) {
    const track = hs.querySelector('.hscroll__track');
    const bar = hs.querySelector('.hscroll__bar span');
    const imgs = [...hs.querySelectorAll('.hcard img')];
    const mq = window.matchMedia('(min-width: 960px)');
    let x = 0, dist = 0;
    const measure = () => {
      if (!mq.matches || reduced) { hs.style.height = ''; track.style.transform = ''; hs.classList.remove('is-pinned'); return; }
      hs.classList.add('is-pinned');
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      hs.style.height = `${dist + window.innerHeight}px`;
    };
    measure();
    window.addEventListener('resize', measure);
    new ResizeObserver(measure).observe(track);
    loop.add((dt) => {
      if (!hs.classList.contains('is-pinned')) return;
      const r = hs.getBoundingClientRect();
      const prog = clamp(-r.top / Math.max(1, dist), 0, 1);
      x = damp(x, prog * dist, 10, dt);
      track.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`;
      if (bar) bar.style.transform = `scaleX(${(x / Math.max(1, dist)).toFixed(4)})`;
      const vw = window.innerWidth;
      imgs.forEach((img) => {
        const b = img.parentElement.getBoundingClientRect();
        const c = (b.left + b.width / 2 - vw / 2) / vw;
        img.style.transform = `translate3d(${(-c * 8).toFixed(2)}%,0,0) scale(1.18)`;
      });
    });
  }

  /* ---------- Marquesinas (velocidad según scroll) ---------- */
  const rows = [...document.querySelectorAll('.marquee__row')];
  if (rows.length) {
    let lastY = window.scrollY, boost = 0;
    const state = rows.map((row) => {
      const inner = row.querySelector('.marquee__inner');
      inner.innerHTML += inner.innerHTML; // duplicado para el bucle
      inner.querySelectorAll('li').forEach((li, i) => { if (i >= inner.children.length / 2) li.setAttribute('aria-hidden', 'true'); });
      return { inner, x: 0, dir: row.dataset.dir === 'r' ? 1 : -1, hover: false, row };
    });
    state.forEach((s) => {
      s.row.addEventListener('pointerenter', () => { s.hover = true; });
      s.row.addEventListener('pointerleave', () => { s.hover = false; });
    });
    loop.add((dt) => {
      const y = window.scrollY; const v = (y - lastY) / Math.max(dt, 1e-3); lastY = y;
      boost = damp(boost, clamp(Math.abs(v) / 25, 0, 6), 6, dt);
      state.forEach((s) => {
        const half = s.inner.scrollWidth / 2;
        const speed = reduced ? 0 : (s.hover ? 8 : 40 + boost * 40);
        s.x += s.dir * speed * dt;
        if (s.x <= -half) s.x += half; if (s.x > 0) s.x -= half;
        s.inner.style.transform = `translate3d(${s.x.toFixed(1)}px,0,0)`;
      });
    });
  }

  /* ---------- Tecnología: historia por capítulos (scrollytelling) ---------- */
  const techx = document.getElementById('techx');
  if (techx) {
    const steps = [...techx.querySelectorAll('.techx__step')];
    const scenes = [...techx.querySelectorAll('.scene')];
    const num = document.getElementById('techxNum');
    const visual = techx.querySelector('.techx__visual');
    let active = 0, shown = 0;
    const setActive = (i) => {
      if (i === active) return; active = i;
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      scenes.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.classList.toggle('is-past', k < i); });
      if (num) num.textContent = String(i + 1).padStart(2, '0');
    };
    steps.forEach((s, k) => s.addEventListener('click', () => s.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })));
    loop.add((dt) => {
      const r = techx.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const vh = window.innerHeight, mid = vh * (window.innerWidth < 1000 ? 0.72 : 0.5);
      let best = 0, bd = 1e9;
      steps.forEach((s, k) => {
        const b = s.getBoundingClientRect();
        const c = b.top + b.height / 2, d = Math.abs(c - mid);
        if (d < bd) { bd = d; best = k; }
        const f = clamp((mid - b.top) / Math.max(1, b.height), 0, 1);
        s.style.setProperty('--f', f.toFixed(3));
      });
      setActive(best);
      // paralaje continuo de la escena activa
      const prog = clamp((vh - r.top) / (r.height + vh), 0, 1);
      shown = damp(shown, prog, 6, dt);
      visual.style.setProperty('--p', shown.toFixed(4));
    });
  }

  /* ---------- Robótica: la cámara se acerca a cada modelo ---------- */
  const stage = document.getElementById('robotsStage');
  if (stage) {
    const sec = stage.closest('section');
    const tabs = [...sec.querySelectorAll('.robots__tab')];
    const panels = [...sec.querySelectorAll('.robot')];
    const timer = sec.querySelector('.robots__timer u');
    const fmt = (n) => Math.round(n).toLocaleString('es-MX');
    let cur = 0, auto = true, t = 0, visible = false;
    const DUR = 7;
    const countUp = (panel) => {
      if (reduced) return;
      panel.querySelectorAll('[data-to]').forEach((el) => {
        const end = +el.dataset.to; let v = 0;
        const f = (dt) => { v = damp(v, end, 5, dt); if (end - v < 0.5) { v = end; loop.delete(f); } el.textContent = fmt(v); };
        loop.add(f);
      });
    };
    const show = (i, user) => {
      cur = i; t = 0; if (user) auto = false;
      stage.dataset.r = i; stage.classList.remove('is-overview');
      tabs.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-selected', String(k === i)); });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      countUp(panels[i]);
    };
    tabs.forEach((b) => b.addEventListener('click', () => show(+b.dataset.r, true)));
    stage.querySelectorAll('.robots__hot').forEach((b) => b.addEventListener('click', () => show(+b.dataset.r, true)));
    stage.addEventListener('dblclick', () => stage.classList.toggle('is-overview'));
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.3 }).observe(stage);
    // Entrada: vista general y luego acercamiento al primer robot
    let intro = false;
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !intro) { intro = true; stage.classList.add('is-overview'); setTimeout(() => { if (auto) show(0); }, reduced ? 0 : 1400); }
    }, { threshold: 0.5 }).observe(stage);
    loop.add((dt) => {
      if (!visible || !auto || reduced || stage.classList.contains('is-overview')) { if (timer) timer.style.setProperty('--t', 0); return; }
      t += dt; if (timer) timer.style.setProperty('--t', (t / DUR).toFixed(3));
      if (t >= DUR) show((cur + 1) % 3);
    });
  }

  /* ---------- Mapa de puntos con selección de estado ---------- */
  const cv = document.getElementById('mapDots');
  if (cv) {
    const ctx = cv.getContext('2d');
    // Cuadrícula de estados precalculada (_src/build.py): sin getImageData, que Safari 26 altera con ruido
    let grid = null;
    fetch(cv.dataset.grid).then((r) => r.json()).then((g) => { grid = g; build(); });
    const chips = [...document.querySelectorAll('.state-chip')];
    const card = document.getElementById('mapCard');
    const tip = document.getElementById('mapTip');
    let states = [];
    fetch(cv.dataset.states).then((r) => r.json()).then((d) => { states = d; });
    let dots = [], W = 0, H = 0, dpr = 1, ox = 0, oy = 0, mw = 1, mh = 1;
    const mouse = { x: -9999, y: -9999 };
    let waveT = 0, waveX = 0, waveY = 0, selected = 0, hoverState = 0;
    const build = () => {
      if (!grid) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr;
      const ar = grid.w / grid.h;
      mw = W; mh = W / ar; if (mh > H) { mh = H; mw = H * ar; }
      ox = (W - mw) / 2; oy = (H - mh) / 2;
      const gap = W < 600 ? 6.5 : 8.5;
      dots = [];
      for (let y = 0; y < mh; y += gap) {
        for (let x = 0; x < mw; x += gap) {
          const ix = Math.floor(x / mw * grid.w), iy = Math.floor(y / mh * grid.h);
          const ch = grid.rows[iy] ? grid.rows[iy].charCodeAt(ix) : 32;
          if (ch !== 32) dots.push({ bx: ox + x, by: oy + y, x: ox + x, y: oy + y, vx: 0, vy: 0, g: 0, s: 0, st: ch - 48, ph: Math.random() * 6.28 });
        }
      }
    };
    new ResizeObserver(build).observe(cv);

    const stateAt = (px, py) => {
      let best = 0, bd = 1e9;
      for (const d of dots) { const dd = (d.bx - px) ** 2 + (d.by - py) ** 2; if (dd < bd) { bd = dd; best = d.st; } }
      return bd < 400 ? best : 0;
    };
    const select = (id, fromMap) => {
      selected = id;
      const s = states.find((x) => x.id === id);
      chips.forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.state === id)));
      if (!s) { card.hidden = true; return; }
      waveX = ox + s.cx * mw; waveY = oy + s.cy * mh; waveT = 0.0001;
      card.hidden = false;
      card.querySelector('[data-f="nombre"]').textContent = s.nombre;
      card.querySelector('[data-f="oficina"]').textContent = EN_MAP ? (s.oficina ? `Regional office: ${s.oficina}` : 'On-site teams with regional supervision') : (s.oficina ? `Oficina regional: ${s.oficina}` : 'Equipos en sitio con supervisión regional');
      const cta = card.querySelector('a');
      cta.dataset.state = s.nombre;
      cta.querySelector('.sr-only') && (cta.querySelector('.sr-only').textContent = (EN_MAP ? `Get a quote in ${s.nombre}` : `Cotizar en ${s.nombre}`));
      card.style.setProperty('--x', `${((ox + s.cx * mw) / W) * 100}%`);
      card.style.setProperty('--y', `${((oy + s.cy * mh) / H) * 100}%`);
      if (!fromMap) {
        const r = cv.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) cv.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
    };
    chips.forEach((c) => c.addEventListener('click', () => select(+c.dataset.state === selected ? 0 : +c.dataset.state)));
    card.querySelector('a').addEventListener('click', (e) => {
      const f = document.getElementById('ciudad');
      if (f) setTimeout(() => { if (!f.value) f.value = `${e.currentTarget.dataset.state}`; f.focus({ preventScroll: true }); }, 700);
    });
    card.querySelector('.map-card__close').addEventListener('click', () => select(0));

    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      hoverState = stateAt(mouse.x, mouse.y);
      const s = states.find((x) => x.id === hoverState);
      if (s) { tip.hidden = false; tip.textContent = s.nombre; tip.style.left = `${mouse.x}px`; tip.style.top = `${mouse.y}px`; cv.style.cursor = 'pointer'; }
      else { tip.hidden = true; cv.style.cursor = ''; }
    });
    cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; hoverState = 0; tip.hidden = true; });
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
      const id = stateAt(x, y);
      if (id) select(id, true); else { waveX = x; waveY = y; waveT = 0.0001; }
    });

    let visible = false;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(cv);
    let t = 0, autoT = 2;
    loop.add((dt) => {
      if (!visible || !dots.length) return;
      t += dt;
      autoT -= dt;
      if (autoT <= 0 && !reduced && !selected) { const d = dots[(Math.random() * dots.length) | 0]; waveX = d.bx; waveY = d.by; waveT = 0.0001; autoT = 3.5; }
      if (selected && autoT <= 0 && !reduced) { const s = states.find((x) => x.id === selected); if (s) { waveX = ox + s.cx * mw; waveY = oy + s.cy * mh; waveT = 0.0001; } autoT = 2.2; }
      if (waveT > 0) waveT += dt;
      const waveR = waveT * 420;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const R = 80;
      for (const d of dots) {
        const isSel = selected && d.st === selected, isHov = hoverState && d.st === hoverState;
        d.s += ((isSel ? 1 : 0) - d.s) * (1 - Math.exp(-8 * dt));
        if (!reduced) {
          const dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.hypot(dx, dy);
          if (dist < R) { const f = (1 - dist / R); d.vx += dx / (dist || 1) * f * 700 * dt; d.vy += dy / (dist || 1) * f * 700 * dt; d.g = Math.max(d.g, f * .8); }
          if (waveT > 0) {
            const wd = Math.abs(Math.hypot(d.bx - waveX, d.by - waveY) - waveR);
            if (wd < 14) d.g = Math.max(d.g, (1 - wd / 14) * Math.max(0, 1 - waveT / 2.2));
          }
          d.vx += (d.bx - d.x) * 60 * dt; d.vy += (d.by - d.y) * 60 * dt;
          d.vx *= Math.exp(-9 * dt); d.vy *= Math.exp(-9 * dt);
          d.x += d.vx * dt; d.y += d.vy * dt;
          d.g *= Math.exp(-2.2 * dt);
        }
        const tw = 0.5 + 0.5 * Math.sin(t * 1.4 + d.ph);
        const dim = selected && !isSel ? 0.55 : 1;
        let a = (0.42 + tw * 0.14) * dim + d.g * 0.5 + (isHov ? 0.25 : 0);
        let rad = 1.6 + d.g * 2 + d.s * (1.4 + tw * 0.8);
        let col;
        if (d.s > 0.05) { const k = d.s; col = `rgba(${Math.round(73 + 182 * k * tw)},${Math.round(143 + 112 * k * tw)},${Math.round(209 + 46 * k)},${Math.min(1, a + k * .5)})`; }
        else if (d.g > 0.15 || isHov) { const g = Math.max(d.g, isHov ? .45 : 0); col = `rgba(${Math.round(73 + 182 * g)},${Math.round(143 + 112 * g)},${Math.round(209 + 46 * g)},${a})`; }
        else col = `rgba(200,220,240,${a})`;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(d.x, d.y, rad, 0, 6.2832); ctx.fill();
      }
      if (waveT > 2.4) waveT = 0;
    });
  }
})();
