"""Genera las páginas estáticas del sitio a partir de _src/.
Uso:  python _src/build.py      (desde la carpeta batia-web)"""
import os, re, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import SOLUCIONES, INDUSTRIAS, SECTORES

SRC = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(SRC)
read = lambda p: open(os.path.join(SRC, p), encoding='utf-8').read()
HEADER, FOOTER, FORM = read('header.html'), read('footer.html'), read('form.html')
SOL = {s['slug']: s for s in SOLUCIONES}
ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
PRELOADER = '''<div class="preloader" aria-hidden="true">
  <div class="preloader__bar"><span></span></div>
  <div class="preloader__count">0</div>
</div>'''
e = html.escape
import time
VER = str(int(time.time()))


def page(name, title, desc, main, scripts=(), module=None, preloader=False, pre_scripts=()):
    head = f'''<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <meta name="theme-color" content="#103C63">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="assets/img/isologo-batia-blanco.png">
  {'<link rel="modulepreload" href="js/vendor/three.module.min.js">' if module else ''}
  <link rel="stylesheet" href="css/styles.css?v={VER}">
  <script>document.documentElement.classList.add('js'{'' if preloader else ",'no-preloader'"});</script>
</head>
<body>
'''
    header = HEADER.replace('{{preloader}}', PRELOADER if preloader else '')
    footer = FOOTER
    if name == 'index.html':
        header = header.replace('href="index.html#', 'href="#')
        footer = footer.replace('href="index.html#', 'href="#')
    tail = ''.join(f'<script src="js/{s}?v={VER}"></script>\n' for s in pre_scripts)
    tail += f'<script src="js/main.js?v={VER}"></script>\n'
    if module:
        tail = '<script type="importmap">{"imports":{"three":"./js/vendor/three.module.min.js"}}</script>\n' + tail
    tail += ''.join(f'<script src="js/{s}?v={VER}"></script>\n' for s in scripts)
    if module:
        tail += f'<script type="module" src="js/{module}?v={VER}"></script>\n'
    doc = head + header + main + '\n' + footer + tail + '</body>\n</html>\n'
    open(os.path.join(OUT, name), 'w', encoding='utf-8').write(doc)
    print('ok', name)


def media(s, cls='hcard__media', lazy=True):
    if s.get('img'):
        return f'<div class="{cls}"><img src="assets/img/{s["img"]}.webp" alt="{e(s["alt"])}" width="{s["w"]}" height="{s["h"]}"{" loading=\"lazy\"" if lazy else ""} style="object-position:{s["pos"]}"></div>'
    return f'<div class="{cls} {cls}--text"><span>{e(s["nombre"])}<br><small>{e(s["dato"][1])}</small></span></div>'


def sol_cards():
    out = []
    visibles = SOLUCIONES
    for i, s in enumerate(visibles):
        out.append(f'''<li><a class="hcard" href="solucion-{s['slug']}.html" data-cursor="Ver">
            {media(s)}
            <span class="hcard__index">{i + 1:02d}</span>
            <div class="hcard__meta">
              <h3 class="hcard__title roll-host"><span class="roll">{e(s['nombre'])}</span></h3>
              <p>{e(s['card'])}</p>
              <span class="work__link">Conocer solución {ARROW}</span>
            </div>
          </a></li>''')
    return '\n          '.join(out)


def marquee():
    half = len(INDUSTRIAS) // 2
    def row(lst, d):
        lis = ''.join(f'<li><a href="industria-{i["slug"]}.html">{e(i["nombre"])}</a><span class="marquee__sep" aria-hidden="true"></span></li>' for i in lst)
        return f'<div class="marquee__row" data-dir="{d}"><ul class="marquee__inner">{lis}</ul></div>'
    return row(INDUSTRIAS[:half], 'l') + row(INDUSTRIAS[half:], 'r')


def sectors():
    return ''.join(f'<article class="sector" data-reveal style="--d:{i * .06:.2f}s"><span class="sector__num">0{i + 1}</span><h3>{e(n)}</h3><ul>{"".join(f"<li>{e(x)}</li>" for x in items)}</ul></article>' for i, (n, items) in enumerate(SECTORES))


def states():
    import json
    data = json.load(open(os.path.join(OUT, 'assets', 'estados.json'), encoding='utf-8'))
    data.sort(key=lambda s: s['nombre'])
    return ''.join(f'<button class="state-chip" type="button" data-state="{s["id"]}" aria-pressed="false">{e(s["nombre"])}</button>' for s in data)


def meta_of(src):
    m = re.match(r'<!--meta\n(.*?)\n-->\n', src, re.S)
    meta = dict(l.split(': ', 1) for l in m.group(1).splitlines())
    return meta, src[m.end():]


def build_static(fname):
    meta, body = meta_of(read(f'pages/{fname}'))
    body = body.replace('{{cards}}', sol_cards()).replace('{{marquee}}', marquee()).replace('{{sectors}}', sectors()).replace('{{form}}', FORM).replace('{{states}}', states())
    page(fname, meta['title'], meta['description'], body,
         scripts=meta.get('scripts', '').split(), module=meta.get('module'), preloader=meta.get('preloader') == 'yes')


CTRL = '''<div class="cards3">
        <article class="card"><span class="tcard__tag">CGI 24/7</span><h3>Atención continua</h3><p>Cada solicitud entra por un canal único y avanza con responsable, evidencia y cierre verificado.</p></article>
        <article class="card"><span class="tcard__tag">BIOMETA</span><h3>Asistencia verificada</h3><p>Asistencia y geolocalización de cada colaborador, con visibilidad del estado del proyecto.</p></article>
        <article class="card"><span class="tcard__tag">POWER BI</span><h3>Calidad medida</h3><p>Más de 50 mediciones de calidad al día e informes por servicio, inmueble y periodo.</p></article>
      </div>'''


def build_solution(s):
    rel = [i for i in INDUSTRIAS if s['slug'] in i['servicios']][:6]
    otras = [o for o in SOLUCIONES if o['slug'] != s['slug']]
    main = f'''<main id="contenido">
  <section class="sol-hero" aria-labelledby="solNombre">
    <div class="sol-hero__frame">
      <div class="sol-hero__text">
        <nav class="crumbs" aria-label="Ruta"><a href="index.html">Inicio</a> / <a href="index.html#soluciones">Soluciones</a> / <span aria-current="page">{e(s['nombre'])}</span></nav>
        <span class="kicker">Solución</span>
        <h1 id="solNombre">{e(s['nombre'])}</h1>
        <p>{e(s['lead'])}</p>
        <div class="hero__ctas">
          <a class="btn btn--white roll-host" href="index.html?servicio={s['slug']}#propuesta"><span class="roll">Solicitar propuesta</span><span class="dot" aria-hidden="true"></span></a>
          <a class="btn btn--ghost-dark roll-host" href="https://wa.me/525551068725" target="_blank" rel="noopener"><span class="roll">WhatsApp</span></a>
        </div>
      </div>
      {media(s, 'sol-hero__media', lazy=False)}
    </div>
  </section>

  <section class="section" aria-labelledby="nec-title">
    <div class="wrap split">
      <div class="split__text">
        <span class="kicker">Lo que resolvemos</span>
        <h2 id="nec-title">Por qué importa</h2>
        <p data-reveal>{e(s['necesidad'])}</p>
        <div class="dato" data-reveal><strong>{e(s['dato'][0])}</strong><span>{e(s['dato'][1])}</span></div>
      </div>
      <div class="split__text" id="alcance">
        <span class="kicker">Alcance</span>
        <h2>Qué incluye</h2>
        <ul class="checklist" data-reveal>{''.join(f'<li>{e(a)}</li>' for a in s['alcance'])}</ul>
      </div>
    </div>
  </section>

  <section class="section section--dark on-dark" aria-labelledby="met-title">
    <div class="wrap">
      <div class="section__head section__head--split">
        <div style="display:grid;gap:20px"><span class="kicker">Ciclo de atención CGI</span><h2 id="met-title">Cómo damos seguimiento</h2></div>
        <p>Del reporte a la mejora continua, los 365 días del año.</p>
      </div>
      <div class="steps" id="steps">
        <div class="steps__track" aria-hidden="true"><div class="steps__fill"></div></div>
        <ol class="steps__list">
          <li class="step"><span class="step__node" aria-hidden="true"></span><div><span class="step__num">01</span><h3>Recibir</h3><p>Levantas el reporte por chat, WhatsApp o correo.</p></div></li>
          <li class="step"><span class="step__node" aria-hidden="true"></span><div><span class="step__num">02</span><h3>Analizar</h3><p>Un agente revisa y clasifica.</p></div></li>
          <li class="step"><span class="step__node" aria-hidden="true"></span><div><span class="step__num">03</span><h3>Asignar</h3><p>Se canaliza al responsable.</p></div></li>
          <li class="step"><span class="step__node" aria-hidden="true"></span><div><span class="step__num">04</span><h3>Resolver</h3><p>Se atiende con evidencia.</p></div></li>
          <li class="step"><span class="step__node" aria-hidden="true"></span><div><span class="step__num">05</span><h3>Aprender</h3><p>Cierre notificado y análisis.</p></div></li>
        </ol>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="ctl-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Control y calidad</span><h2 id="ctl-title">Lo que ves como cliente</h2></div>
      {CTRL}
    </div>
  </section>

  <section class="section section--white" aria-labelledby="ind-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Industrias</span><h2 id="ind-title">Dónde la aplicamos</h2></div>
      <ul class="chips">{''.join(f'<li><a href="industria-{i["slug"]}.html">{e(i["nombre"])}</a></li>' for i in rel)}</ul>
    </div>
  </section>

  <section class="section section--deep on-dark" aria-labelledby="cta-title">
    <div class="wrap cta-block">
      <div><span class="kicker">Siguiente paso</span><h2 id="cta-title">Cotiza {e(s['nombre'].lower())} para tu inmueble</h2></div>
      <div class="cta-block__actions">
        <a class="btn btn--white roll-host" href="index.html?servicio={s['slug']}#propuesta"><span class="roll">Solicitar propuesta</span><span class="dot" aria-hidden="true"></span></a>
        <a class="btn btn--ghost-dark" href="tel:+528008908657">800 890 8657</a>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="otras-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Un solo proveedor</span><h2 id="otras-title">Complementa tu operación</h2></div>
      <div class="other-sols">{''.join(f'<a href="solucion-{o["slug"]}.html">{e(o["nombre"])}<span aria-hidden="true">→</span></a>' for o in otras)}</div>
    </div>
  </section>
</main>'''
    page(f'solucion-{s["slug"]}.html', f'{s["nombre"]} para empresas | Grupo Batia', f'{s["nombre"]} de Grupo Batia: {s["lead"]} Cobertura en 32 estados. Solicita tu propuesta.', main)


def build_industry(ind):
    sols = [SOL[k] for k in ind['servicios']]
    img = SOL.get(ind['servicios'][0])
    imgname = ind['img']
    otras = [o for o in INDUSTRIAS if o['slug'] != ind['slug']]
    cards = ''.join(f'''<a class="scard" href="solucion-{s['slug']}.html" data-reveal>
          {media(s, 'scard__media')}
          <div class="scard__body"><h3>{e(s['nombre'])}</h3><p>{e(s['card'])}</p><span class="work__link">Ver solución {ARROW}</span></div>
        </a>''' for s in sols)
    main = f'''<main id="contenido">
  <section class="sol-hero" aria-labelledby="indNombre">
    <div class="sol-hero__frame">
      <div class="sol-hero__text">
        <nav class="crumbs" aria-label="Ruta"><a href="index.html">Inicio</a> / <a href="index.html#industrias">Industrias</a> / <span aria-current="page">{e(ind['nombre'])}</span></nav>
        <span class="kicker">Industria</span>
        <h1 id="indNombre">{e(ind['nombre'])}</h1>
        <p>{e(ind['intro'])}</p>
        <div class="hero__ctas">
          <a class="btn btn--white roll-host" href="index.html#propuesta"><span class="roll">Solicitar propuesta</span><span class="dot" aria-hidden="true"></span></a>
        </div>
      </div>
      <div class="sol-hero__media"><img src="assets/img/{imgname}.webp" alt="" width="1200" height="900"></div>
    </div>
  </section>

  <section class="section" aria-labelledby="ret-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Retos del sector</span><h2 id="ret-title">Lo que sabemos de tu operación</h2></div>
      <div class="cards3">{''.join(f'<article class="card" data-reveal><span class="pillar__num">0{n + 1}</span><h3>{e(r)}</h3></article>' for n, r in enumerate(ind['retos']))}</div>
    </div>
  </section>

  <section class="section section--white" aria-labelledby="srv-title">
    <div class="wrap">
      <div class="section__head section__head--split">
        <div style="display:grid;gap:20px"><span class="kicker">Servicios recomendados</span><h2 id="srv-title">Tu operación, con un solo proveedor</h2></div>
        <p>Integramos los servicios que tu sector necesita con supervisión en sitio y monitoreo 24/7.</p>
      </div>
      <div class="scards">{cards}</div>
    </div>
  </section>

  <section class="section section--dark on-dark" aria-labelledby="ctl-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Control y calidad</span><h2 id="ctl-title">Visibilidad total para tu equipo</h2></div>
      {CTRL.replace('class="card"', 'class="card card--dark"')}
    </div>
  </section>

  <section class="section section--deep on-dark" aria-labelledby="cta-title">
    <div class="wrap cta-block">
      <div><span class="kicker">168 clientes confían en Batia</span><h2 id="cta-title">Hablemos de tu operación en {e(ind['nombre'].lower())}</h2></div>
      <div class="cta-block__actions">
        <a class="btn btn--white roll-host" href="index.html#propuesta"><span class="roll">Solicitar propuesta</span><span class="dot" aria-hidden="true"></span></a>
        <a class="btn btn--ghost-dark" href="https://wa.me/525551068725" target="_blank" rel="noopener">WhatsApp</a>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="otras-title">
    <div class="wrap">
      <div class="section__head"><span class="kicker">Más industrias</span><h2 id="otras-title">Experiencia multisectorial</h2></div>
      <ul class="chips">{''.join(f'<li><a href="industria-{o["slug"]}.html">{e(o["nombre"])}</a></li>' for o in otras)}</ul>
    </div>
  </section>
</main>'''
    page(f'industria-{ind["slug"]}.html', f'Facility services para {ind["nombre"].lower()} | Grupo Batia', f'{ind["intro"]} Limpieza, mantenimiento, jardinería y más con un solo proveedor.', main)


def build_state_grid():
    """Cuadrícula de estados para el mapa de puntos. Se genera aquí para que el navegador no lea
    píxeles con getImageData: Safari 26 (iPhone 17+, macOS 26) añade ruido a esa lectura por su
    protección contra rastreo y los números de estado salían alterados."""
    import json
    from PIL import Image
    im = Image.open(os.path.join(OUT, 'assets', 'img', 'mapa-mx-estados.png')).convert('RGBA')
    w, h = im.size
    px = im.load()
    rows = [''.join(chr(48 + (px[x, y][0] if px[x, y][3] > 128 else 0) if px[x, y][3] > 128 else 32) for x in range(w)) for y in range(h)]
    with open(os.path.join(OUT, 'assets', 'estados-grid.json'), 'w', encoding='utf-8') as f:
        json.dump({'w': w, 'h': h, 'rows': rows}, f, separators=(',', ':'))
    print('ok assets/estados-grid.json')


if __name__ == '__main__':
    for f in sorted(os.listdir(os.path.join(SRC, 'pages'))):
        build_static(f)
    for s in SOLUCIONES:
        build_solution(s)
    for i in INDUSTRIAS:
        build_industry(i)
    build_state_grid()
