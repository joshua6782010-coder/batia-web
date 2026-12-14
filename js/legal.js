/* Documentos legales en pantalla inmersiva.
   Los enlaces a legal.html#calidad / #privacidad / #clientes / #sitio abren una hoja a pantalla
   completa: un círculo se expande desde el punto del clic y el documento entra como una hoja.
   El contenido se lee de legal.html (una sola fuente), así que sirve igual en español y en inglés.
   Sin JavaScript, o con Ctrl/Cmd + clic, el enlace abre la página legal normal. */
(() => {
  'use strict';
  const DOCS = ['calidad', 'privacidad', 'clientes', 'sitio'];
  const EN = (document.documentElement.lang || '').startsWith('en');
  const T = EN
    ? { close: 'Close', loading: 'Loading…', error: 'We could not load the document.', open: 'Open full page', label: 'Legal documents' }
    : { close: 'Cerrar', loading: 'Cargando…', error: 'No pudimos cargar el documento.', open: 'Abrir página completa', label: 'Documentos legales' };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let sheet, bg, scroller, docEl, tabs, bar, lastFocus, docs, current, pushed = false, closing = 0;

  const load = () => docs || (docs = fetch('legal.html')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then((html) => {
      const d = new DOMParser().parseFromString(html, 'text/html');
      const out = {};
      DOCS.forEach((id) => {
        const a = d.getElementById(id);
        if (!a) return;
        out[id] = {
          tab: a.dataset.title || a.querySelector('h2').textContent,
          title: a.querySelector('h2').textContent,
          sub: a.querySelector('.legal-doc__sub')?.textContent || '',
          lang: a.getAttribute('lang') || '',
          body: a.querySelector('.legal-doc__body').innerHTML,
        };
      });
      const note = d.querySelector('.legal__note');
      out._note = note ? note.textContent : '';
      return out;
    })
    .catch((e) => { docs = null; throw e; }));

  const build = () => {
    sheet = document.createElement('div');
    sheet.className = 'lsheet';
    sheet.hidden = true;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'lsheet-title');
    sheet.innerHTML = `
      <div class="lsheet__bg" aria-hidden="true"></div>
      <div class="lsheet__progress" aria-hidden="true"><i></i></div>
      <header class="lsheet__head">
        <span class="kicker">Legal</span>
        <div class="lsheet__tabs" role="tablist" aria-label="${T.label}"></div>
        <button class="btn btn--ghost-dark lsheet__close" type="button">${T.close} <span aria-hidden="true">✕</span></button>
      </header>
      <div class="lsheet__scroll" tabindex="-1">
        <article class="lsheet__doc">
          <h2 id="lsheet-title"></h2>
          <p class="lsheet__sub"></p>
          <p class="lsheet__note"></p>
          <div class="lsheet__body"></div>
          <a class="lsheet__full work__link" href="legal.html">${T.open} →</a>
        </article>
      </div>`;
    document.body.appendChild(sheet);
    bg = sheet.querySelector('.lsheet__bg');
    scroller = sheet.querySelector('.lsheet__scroll');
    docEl = sheet.querySelector('.lsheet__doc');
    tabs = sheet.querySelector('.lsheet__tabs');
    bar = sheet.querySelector('.lsheet__progress i');
    sheet.querySelector('.lsheet__close').addEventListener('click', () => close());
    scroller.addEventListener('scroll', () => {
      const max = scroller.scrollHeight - scroller.clientHeight;
      bar.style.transform = `scaleX(${max > 0 ? scroller.scrollTop / max : 0})`;
    }, { passive: true });
    sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        const f = [...sheet.querySelectorAll('button, a[href], [tabindex="0"]')].filter((el) => el.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.closest('.lsheet__tabs')) {
        const b = [...tabs.children], i = b.indexOf(e.target);
        const n = b[(i + (e.key === 'ArrowRight' ? 1 : -1) + b.length) % b.length];
        n.focus(); show(n.dataset.doc);
      }
    });
  };

  const renderTabs = () => {
    tabs.innerHTML = DOCS.filter((id) => docs_[id]).map((id) =>
      `<button type="button" role="tab" data-doc="${id}" aria-selected="false" tabindex="-1">${docs_[id].tab}</button>`).join('');
    tabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => show(b.dataset.doc)));
  };
  let docs_ = null;

  const show = (id, first) => {
    if (!docs_ || !docs_[id]) return;
    current = id;
    if (pushed) { try { history.replaceState({ lsheet: id }, '', `#${id}`); } catch (e) { /* sin historial */ } }
    tabs.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.doc === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    });
    const d = docs_[id];
    const swap = () => {
      docEl.querySelector('h2').textContent = d.title;
      const sub = docEl.querySelector('.lsheet__sub'); sub.textContent = d.sub; sub.hidden = !d.sub;
      const note = docEl.querySelector('.lsheet__note'); note.textContent = d.lang ? docs_._note : ''; note.hidden = !(d.lang && docs_._note);
      const body = docEl.querySelector('.lsheet__body');
      body.innerHTML = d.body;
      if (d.lang) docEl.setAttribute('lang', d.lang); else docEl.removeAttribute('lang');
      docEl.querySelector('.lsheet__full').href = `legal.html#${id}`;
      [...body.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 14)));
      scroller.scrollTop = 0;
      bar.style.transform = 'scaleX(0)';
      docEl.classList.remove('is-shown');
      void docEl.offsetWidth;
      docEl.classList.add('is-shown');
    };
    if (first || reduced) { swap(); return; }
    docEl.classList.add('is-swapping');
    setTimeout(() => { docEl.classList.remove('is-swapping'); swap(); }, 220);
  };

  const open = (id, x, y, trigger) => {
    if (!sheet) build();
    clearTimeout(closing);
    lastFocus = trigger || document.activeElement;
    sheet.style.setProperty('--x', `${x}px`);
    sheet.style.setProperty('--y', `${y}px`);
    sheet.hidden = false;
    document.documentElement.classList.add('lsheet-open');
    docEl.classList.remove('is-shown');
    docEl.querySelector('h2').textContent = T.loading;
    docEl.querySelector('.lsheet__body').innerHTML = '';
    void sheet.offsetWidth; // fuerza el estilo inicial para que el círculo se anime desde cero
    sheet.classList.add('is-open');
    if (!pushed) { try { history.pushState({ lsheet: id }, '', `#${id}`); pushed = true; } catch (e) { /* sin historial */ } }
    load().then((d) => {
      docs_ = d;
      if (!tabs.children.length) renderTabs();
      show(id, true);
      setTimeout(() => sheet.querySelector(`.lsheet__tabs [data-doc="${id}"]`)?.focus({ preventScroll: true }), reduced ? 0 : 500);
    }).catch(() => {
      docEl.querySelector('h2').textContent = T.error;
    });
    setTimeout(() => sheet.querySelector('.lsheet__close').focus({ preventScroll: true }), reduced ? 0 : 450);
  };

  const close = (fromHistory) => {
    if (!sheet || sheet.hidden || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    docEl.classList.remove('is-shown');
    document.documentElement.classList.remove('lsheet-open');
    closing = setTimeout(() => { sheet.hidden = true; }, reduced ? 0 : 750);
    if (pushed && !fromHistory) { pushed = false; history.back(); }
    pushed = fromHistory ? false : pushed;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  window.addEventListener('popstate', () => { if (sheet && sheet.classList.contains('is-open')) { pushed = false; close(true); } });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href*="legal.html#"]');
    if (!a || (sheet && sheet.contains(a))) return;
    const id = a.getAttribute('href').split('#')[1];
    if (!DOCS.includes(id)) return;
    if (document.querySelector('.legal-doc#' + id)) return; // ya estamos en la página legal: ancla normal
    e.preventDefault();
    const r = a.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    open(id, x, y, a);
  });
})();
