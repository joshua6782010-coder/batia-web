/* Grupo Batia — interacción compartida
   Técnicas tomadas del análisis de lusion.co:
   · Un solo loop requestAnimationFrame para todo el movimiento
   · SecondOrderDynamics (resortes interrumpibles) en cursor, header y tarjetas
   · Suavizado exponencial independiente del framerate
   · Texto "rodillo" letra por letra, accesible
   · Trazo SVG dibujado por scroll y nodos que se encienden
*/
(() => {
  'use strict';
  const doc = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Diagnóstico: abrir el sitio con ?diag (para revisar en iPhone/Mac sin consola) ---------- */
  if (/[?&]diag\b/.test(location.search)) {
    const errs = [];
    window.addEventListener('error', (e) => errs.push((e.message || 'error') + ' @ ' + String(e.filename || '').split('/').pop() + ':' + e.lineno));
    window.addEventListener('unhandledrejection', (e) => errs.push('promesa: ' + (e.reason && e.reason.message || e.reason)));
    let frames = 0; const t0 = performance.now();
    const count = () => { frames++; if (performance.now() - t0 < 3000) requestAnimationFrame(count); };
    requestAnimationFrame(count);
    setTimeout(() => {
      const c = document.createElement('canvas');
      const gl2 = !!c.getContext('webgl2'), gl1 = !!document.createElement('canvas').getContext('webgl');
      const fps = Math.round(frames / 3);
      const rows = [
        ['Reducir movimiento', reduced ? 'ACTIVADO (el sitio apaga animaciones)' : 'no'],
        ['Puntero', finePointer ? 'mouse / trackpad' : 'táctil'],
        ['WebGL 2 / 1', (gl2 ? 'sí' : 'NO') + ' / ' + (gl1 ? 'sí' : 'NO')],
        ['3D del inicio', doc.classList.contains('hero3d-ready') ? 'cargado' : 'NO cargó'],
        ['Efecto agua (reel)', doc.classList.contains('gl-ready') ? 'cargado' : 'NO cargó'],
        ['Cuadros por segundo', fps + (fps && fps < 40 ? ' (¿modo de bajo consumo?)' : '')],
        ['Errores', errs.length ? errs.join(' | ') : 'ninguno'],
        ['Navegador', navigator.userAgent],
      ];
      const box = document.createElement('div');
      box.setAttribute('style', 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#0b1f3a;color:#fff;font:12px/1.45 system-ui,sans-serif;padding:12px 14px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.4);max-height:60vh;overflow:auto');
      box.innerHTML = '<b style="font-size:13px">Diagnóstico Batia</b> <button type="button" style="float:right;background:#fff;color:#0b1f3a;border:0;border-radius:6px;padding:2px 8px">Cerrar</button>' +
        rows.map(([k, v]) => '<div><span style="opacity:.7">' + k + ':</span> ' + String(v).replace(/</g, '&lt;') + '</div>').join('');
      box.querySelector('button').onclick = () => box.remove();
      document.body.appendChild(box);
    }, 3500);
  }
  const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));

  /* ---------- Resorte de segundo orden (f, z, r) ---------- */
  class SecondOrder {
    constructor(x0, f = 2, z = 0.8, r = 1) { this.set(f, z, r); this.xp = x0; this.y = x0; this.yd = 0; }
    set(f, z, r) {
      const w = 2 * Math.PI * f;
      this.k1 = z / (Math.PI * f); this.k2 = 1 / (w * w); this.k3 = (r * z) / w;
    }
    update(dt, x) {
      if (dt <= 0) return this.y;
      const xd = (x - this.xp) / dt; this.xp = x;
      const k2 = Math.max(this.k2, dt * dt / 2 + dt * this.k1 / 2, dt * this.k1);
      this.y += dt * this.yd;
      this.yd += dt * (x + this.k3 * xd - this.y - this.k1 * this.yd) / k2;
      return this.y;
    }
    snap(x) { this.xp = x; this.y = x; this.yd = 0; }
  }
  window.BatiaSpring = SecondOrder;

  /* ---------- Loop único ---------- */
  const tasks = new Set();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    tasks.forEach((t) => t(dt, now / 1000));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.BatiaLoop = tasks;

  /* ---------- Texto rodillo ---------- */
  document.querySelectorAll('.roll').forEach((el) => {
    const text = el.textContent.trim();
    let i = 0;
    const esc = (c) => c.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
    // Cada palabra en un bloque sin corte; entre palabras, un espacio normal para que el título pueda saltar de línea.
    const chars = text.split(/\s+/).map((word) => `<span class="rw">${[...word].map((c) => {
      const ch = esc(c);
      return `<span class="rc" style="--i:${i++}"><span><span>${ch}</span><span>${ch}</span></span></span>`;
    }).join('')}</span>`).join(' ');
    el.innerHTML = `<span class="sr-only">${text}</span><span class="roll-chars" aria-hidden="true">${chars}</span>`;
  });

  /* ---------- Preloader (contador) ---------- */
  const pre = document.querySelector('.preloader');
  const seen = (() => { try { return sessionStorage.getItem('batia-pre') === '1'; } catch (e) { return false; } })();
  const startReveal = () => { doc.classList.add('is-loaded'); observeReveals(); };
  if (pre && !reduced && !seen) {
    const count = pre.querySelector('.preloader__count');
    const bar = pre.querySelector('.preloader__bar span');
    let p = 0, shown = 0, loaded = false;
    window.addEventListener('load', () => { loaded = true; });
    const t0 = performance.now();
    const tick = (dt) => {
      const elapsed = (performance.now() - t0) / 1000;
      const goal = loaded ? 100 : Math.min(90, elapsed * 120);
      p = Math.max(p, goal);
      shown = damp(shown, p, 10, dt);
      const v = Math.round(shown >= 99.5 ? 100 : shown);
      count.textContent = v;
      bar.style.transform = `scaleX(${shown / 100})`;
      if (v === 100 || elapsed > 4) {
        tasks.delete(tick);
        count.textContent = 100;
        setTimeout(() => { pre.classList.add('is-done'); startReveal(); }, 180);
        setTimeout(() => pre.remove(), 1200);
        try { sessionStorage.setItem('batia-pre', '1'); } catch (e) { /* sin almacenamiento */ }
      }
    };
    tasks.add(tick);
  } else {
    doc.classList.add('no-preloader');
    pre && pre.remove();
    requestAnimationFrame(startReveal);
  }

  /* ---------- Revelados ---------- */
  let revealsObserved = false;
  function observeReveals() {
    if (revealsObserved) return; revealsObserved = true;
    const els = document.querySelectorAll('[data-reveal], [data-reveal-lines]');
    if (reduced || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Cifras que cuentan al entrar en pantalla ---------- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduced && 'IntersectionObserver' in window) {
    const fmt = (n, plain) => (plain ? String(n) : n.toLocaleString('es-MX'));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, end = +el.dataset.count, plain = el.hasAttribute('data-plain');
      const start = plain ? end - 20 : 0;
      let v = start;
      const t = (dt) => {
        v = damp(v, end, 4.5, dt);
        if (end - v < 0.5) { v = end; tasks.delete(t); }
        el.textContent = fmt(Math.round(v), plain);
      };
      tasks.add(t);
    }), { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }

  /* ---------- Header: se oculta al bajar, aparece al subir (resorte) ---------- */
  const header = document.getElementById('header');
  if (header) {
    const spring = new SecondOrder(0, 2.4, 0.9, 0);
    let lastY = window.scrollY, hidden = false;
    tasks.add((dt) => {
      const y = window.scrollY, dy = y - lastY; lastY = y;
      if (y < 120) hidden = false;
      else if (dy > 4) hidden = true;
      else if (dy < -4) hidden = false;
      if (header.contains(document.activeElement)) hidden = false;
      const target = hidden ? -(header.offsetHeight + 8) : 0;
      const v = reduced ? (spring.snap(target), target) : spring.update(dt, target);
      header.style.transform = `translate3d(0, ${v.toFixed(2)}px, 0)`;
    });
  }

  /* ---------- Menú overlay ---------- */
  const menu = document.getElementById('menu');
  const menuBtn = document.querySelector('.menu-btn');
  if (menu && menuBtn) {
    const closeBtn = menu.querySelector('.menu__close');
    const focusables = () => menu.querySelectorAll('a, button');
    const open = () => {
      menu.classList.add('is-open'); menuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; setTimeout(() => closeBtn.focus(), 50);
    };
    const close = (restore = true) => {
      menu.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; if (restore) menuBtn.focus();
    };
    menuBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', () => close());
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => close(false)));
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = focusables(), first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Trazo Horizon dibujado por scroll ---------- */
  const path = document.getElementById('statementPath');
  if (path) {
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    let shown = reduced ? 1 : 0;
    const host = path.closest('section');
    tasks.add((dt) => {
      const r = host.getBoundingClientRect(), vh = window.innerHeight;
      const target = reduced ? 1 : clamp((vh * 0.9 - r.top) / (r.height * 0.55), 0, 1);
      shown = reduced ? 1 : damp(shown, target, 6, dt);
      path.style.strokeDashoffset = (len * (1 - shown)).toFixed(1);
    });
  }

  /* ---------- Modelo de operación: progreso y nodos ---------- */
  const steps = document.getElementById('steps');
  if (steps) {
    const fill = steps.querySelector('.steps__fill');
    const items = [...steps.querySelectorAll('.step')];
    let shown = 0;
    tasks.add((dt) => {
      const r = steps.getBoundingClientRect(), vh = window.innerHeight;
      const target = reduced ? 1 : clamp((vh * 0.75 - r.top) / (r.height + vh * 0.1), 0, 1);
      shown = reduced ? 1 : damp(shown, target, 5, dt);
      fill.style.setProperty('--p', shown.toFixed(4));
      items.forEach((it, i) => it.classList.toggle('is-on', shown >= (i / Math.max(1, items.length - 1)) * 0.98));
    });
  }

  /* ---------- Tarjetas: zoom con resorte ---------- */
  if (!reduced) {
    document.querySelectorAll('.work').forEach((card) => {
      const img = card.querySelector('.work__media img');
      if (!img) return;
      const s = new SecondOrder(1, 1.6, 0.55, 1.4);
      let target = 1, active = false;
      const on = () => { target = 1.07; active = true; };
      const off = () => { target = 1; };
      card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
      card.addEventListener('focus', on); card.addEventListener('blur', off);
      tasks.add((dt) => {
        if (!active) return;
        const v = s.update(dt, target);
        img.style.setProperty('--s', v.toFixed(4));
        if (target === 1 && Math.abs(v - 1) < 0.0005 && Math.abs(s.yd) < 0.001) { active = false; img.style.setProperty('--s', 1); }
      });
    });
  }

  /* ---------- Cursor burbuja ---------- */
  const cursor = document.querySelector('.cursor');
  if (cursor && finePointer && !reduced) {
    const label = cursor.querySelector('span');
    const sx = new SecondOrder(-200, 2.2, 0.75, 0), sy = new SecondOrder(-200, 2.2, 0.75, 0);
    const ss = new SecondOrder(0, 2.6, 0.6, 1.2);
    let mx = -200, my = -200, scale = 0, first = true;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      if (first) { sx.snap(mx); sy.snap(my); first = false; }
      const t = e.target.closest && e.target.closest('[data-cursor]');
      scale = t ? 1 : 0; if (t) label.textContent = t.dataset.cursor;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { scale = 0; });
    tasks.add((dt) => {
      const x = sx.update(dt, mx), y = sy.update(dt, my), s = Math.max(0, ss.update(dt, scale));
      cursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
    });
  }

  /* ---------- Formulario ---------- */

  /* ---------- Envío de formularios a ventas@grupobatia.com.mx (FormSubmit) ----------
     Sitio estático sin servidor: FormSubmit reenvía cada formulario por correo.
     El primer envío dispara un correo de activación a ventas@; hasta confirmarlo no llegan los demás. */
  const EN = (document.documentElement.lang || '').startsWith('en');
  const FORM_TO = 'ventas@grupobatia.com.mx';
  const sendForm = async (f) => {
    const data = { _subject: f.dataset.subject || 'Formulario del sitio web', _template: 'table', _captcha: 'false', 'Página': location.href.split('#')[0], Idioma: EN ? 'Inglés' : 'Español' };
    if (f.elements._honey && f.elements._honey.value) return true; // bot: se descarta sin avisar
    [...f.elements].forEach((el) => {
      if (!el.name || el.name.startsWith('_') || el.type === 'submit') return;
      const NAMES = { privacidad: 'Aceptó el aviso de privacidad', marketing: 'Acepta recibir información comercial' };
      const label = (NAMES[el.name] || (el.id && f.querySelector(`label[for="${el.id}"]`)?.textContent) || el.name).trim();
      let v;
      if (el.type === 'checkbox') v = el.checked ? 'Sí' : 'No';
      else if (el.tagName === 'SELECT') v = el.selectedIndex > 0 ? el.options[el.selectedIndex].text : '';
      else v = el.value.trim();
      data[label.replace(/[:*]/g, '') || el.name] = v;
    });
    const mail = Object.values(data).find((v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v !== FORM_TO);
    if (mail) data._replyto = mail;
    const r = await fetch('https://formsubmit.co/ajax/' + FORM_TO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === 'false') throw new Error(j.message || 'HTTP ' + r.status);
    return true;
  };
  const FAIL_MSG = EN ? 'We could not send your form. Please try again or write to ventas@grupobatia.com.mx or WhatsApp +52 55 5106 8725.' : 'No pudimos enviar tu formulario. Inténtalo de nuevo o escríbenos a ventas@grupobatia.com.mx o por WhatsApp al 55 5106 8725.';
  const form = document.getElementById('leadForm');
  if (form) {
    const success = document.getElementById('formSuccess');
    const status = document.getElementById('formStatus');
    const params = new URLSearchParams(location.search);
    const pre = params.get('servicio');
    if (pre && form.servicio.querySelector(`option[value="${CSS.escape(pre)}"]`)) form.servicio.value = pre;

    document.querySelectorAll('[data-focus]').forEach((a) => a.addEventListener('click', () => {
      setTimeout(() => { const f = document.getElementById(a.dataset.focus); f && f.focus({ preventScroll: true }); }, 700);
    }));

    const rules = {
      nombre: (v) => v.trim().length >= 2,
      empresa: (v) => v.trim().length >= 2,
      contacto: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || /^\+?\d{10,13}$/.test(v.replace(/[\s\-().]/g, '')),
      servicio: (v) => v !== '',
      instalacion: (v) => v !== '',
      ciudad: (v) => v.trim().length >= 3,
      privacidad: (_, el) => el.checked,
    };
    const check = (name) => {
      const el = form.elements[name];
      const ok = rules[name](el.value, el);
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      document.getElementById(`${name}-err`).classList.toggle('is-visible', !ok);
      return ok;
    };
    Object.keys(rules).forEach((n) => {
      const el = form.elements[n];
      el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(n); });
      el.addEventListener('change', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = Object.keys(rules).filter((n) => !check(n));
      if (bad.length) {
        status.textContent = EN ? `Please check ${bad.length === 1 ? 'the highlighted field' : `the ${bad.length} highlighted fields`} to continue.` : `Revisa ${bad.length === 1 ? 'el campo marcado' : `los ${bad.length} campos marcados`} para continuar.`;
        status.classList.add('is-visible');
        form.elements[bad[0]].focus();
        return;
      }
      status.classList.remove('is-visible');
      const btn = form.querySelector('.form__submit');
      btn.disabled = true;
      sendForm(form).then(() => {
        btn.disabled = false;
        form.hidden = true; success.classList.add('is-visible'); success.focus();
      }).catch(() => {
        btn.disabled = false;
        status.textContent = FAIL_MSG; status.classList.add('is-visible'); status.focus && status.focus();
      });
    });
    document.getElementById('formReset').addEventListener('click', () => {
      form.reset(); form.hidden = false; success.classList.remove('is-visible');
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      form.elements.nombre.focus();
    });
  }

  /* ---------- Inclinación 3D con resorte (showcase de tecnología) ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const sx = new SecondOrder(0, 1.6, 0.7, 0), sy = new SecondOrder(0, 1.6, 0.7, 0);
      let tx = 0, ty = 0, active = false;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 10; ty = -((e.clientY - r.top) / r.height - 0.5) * 8; active = true;
      });
      el.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
      tasks.add((dt) => {
        if (!active) return;
        const x = sx.update(dt, tx), y = sy.update(dt, ty);
        el.style.setProperty('--tx', x.toFixed(3)); el.style.setProperty('--ty', y.toFixed(3));
        if (tx === 0 && ty === 0 && Math.abs(x) < 0.01 && Math.abs(y) < 0.01) active = false;
      });
    });
  }

  /* En pantallas táctiles no hay cursor: las pantallas se balancean solas mientras están a la vista */
  if (!finePointer && !reduced && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-tilt]').forEach((el, k) => {
      let on = false;
      new IntersectionObserver(([en]) => { on = en.isIntersecting; }).observe(el);
      tasks.add((dt, t) => {
        if (!on) return;
        el.style.setProperty('--tx', (Math.sin(t * 0.7 + k) * 4).toFixed(3));
        el.style.setProperty('--ty', (Math.cos(t * 0.55 + k) * 3).toFixed(3));
      });
    });
  }

  /* ---------- Sellos de certificación: tocar para voltear ---------- */
  document.querySelectorAll('.seal').forEach((el) => {
    const flip = () => el.classList.toggle('is-flipped');
    el.addEventListener('click', flip);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  });

  /* ---------- Formularios simples (reclutamiento, comisionistas) ---------- */
  document.querySelectorAll('form[data-simple-form]').forEach((f) => {
    const ok = (el) => {
      if (el.type === 'checkbox') return el.checked;
      const v = el.value.trim();
      if (el.dataset.rule === 'tel') return /^\+?\d{10,13}$/.test(v.replace(/[\s\-().]/g, ''));
      if (el.dataset.rule === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      return v.length >= 2;
    };
    const errOf = (el) => (el.type === 'checkbox' ? el.closest('label').nextElementSibling : el.parentElement.querySelector('.field__error'));
    const check = (el) => { const good = ok(el); el.setAttribute('aria-invalid', good ? 'false' : 'true'); const er = errOf(el); if (er) er.classList.toggle('is-visible', !good); return good; };
    f.querySelectorAll('[required]').forEach((el) => el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(el); }));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = [...f.querySelectorAll('[required]')].filter((el) => !check(el));
      if (bad.length) { bad[0].focus(); return; }
      const btn = f.querySelector('.form__submit'), st = f.querySelector('.form__status');
      btn.disabled = true; if (st) st.classList.remove('is-visible');
      sendForm(f).then(() => {
        const done = f.nextElementSibling;
        f.hidden = true; done.classList.add('is-visible'); done.focus();
      }).catch(() => { if (st) { st.textContent = FAIL_MSG; st.classList.add('is-visible'); } }).finally(() => { btn.disabled = false; });
    });
  });

  /* ---------- Modo revisión de pendientes ---------- */
  const toggle = document.getElementById('reviewToggle');
  if (toggle) {
    const n = document.querySelectorAll('[data-validar]').length;
    toggle.textContent = `Ver pendientes (${n})`;
    const set = (on) => {
      document.body.classList.toggle('review', on);
      toggle.setAttribute('aria-pressed', String(on));
      toggle.textContent = on ? `Ocultar pendientes (${n})` : `Ver pendientes (${n})`;
      try { localStorage.setItem('batia-review', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    };
    let initial = false;
    try { initial = localStorage.getItem('batia-review') === '1'; } catch (e) { /* sin almacenamiento */ }
    set(initial);
    toggle.addEventListener('click', () => set(!document.body.classList.contains('review')));
  }
})();
