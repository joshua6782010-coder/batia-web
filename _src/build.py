"""Genera las páginas estáticas del sitio a partir de _src/.
Uso:  python _src/build.py      (desde la carpeta batia-web)"""
import os, re, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import data as DATA_ES

SRC = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(SRC)
LANG = 'es'  # 'es' → raíz del sitio; 'en' → carpeta en/ (fuentes en _src/en/ y _src/data_en.py)
read = lambda p: open(os.path.join(SRC, p) if LANG == 'es' else os.path.join(SRC, 'en', p), encoding='utf-8').read()


def setup(lang):
    """Carga textos y datos del idioma. Los nombres globales se reasignan para que el resto del
    generador sea igual en los dos idiomas."""
    global LANG, SOLUCIONES, INDUSTRIAS, SECTORES, SOL, HEADER, FOOTER, FORM
    LANG = lang
    if lang == 'es':
        d = DATA_ES
    else:
        import data_en as d
    SOLUCIONES, INDUSTRIAS, SECTORES = d.SOLUCIONES, d.INDUSTRIAS, d.SECTORES
    SOL = {s['slug']: s for s in SOLUCIONES}
    HEADER, FOOTER, FORM = read('header.html'), read('footer.html'), read('form.html')


setup('es')
SITE = 'https://joshua6782010-coder.github.io/batia-web/'

# Frases fijas de las plantillas de este archivo (páginas de solución e industria) → inglés
EN_TPL = [
    ('aria-label="Ruta"', 'aria-label="Breadcrumb"'), ('>Inicio</a>', '>Home</a>'), ('>Soluciones</a>', '>Solutions</a>'), ('>Industrias</a>', '>Industries</a>'),
    ('class="kicker">Solución<', 'class="kicker">Solution<'), ('class="kicker">Industria<', 'class="kicker">Industry<'), ('class="kicker">Industrias<', 'class="kicker">Industries<'),
    ('Solicitar propuesta', 'Request a proposal'), ('Conocer solución', 'Explore solution'), ('Ver solución', 'View solution'),
    ('Lo que resolvemos', 'What we solve'), ('Por qué importa', 'Why it matters'), ('class="kicker">Alcance<', 'class="kicker">Scope<'), ('Qué incluye', "What's included"),
    ('Ciclo de atención CGI', 'CGI service cycle'), ('Cómo damos seguimiento', 'How we follow up'),
    ('Del reporte a la mejora continua, los 365 días del año.', 'From the first report to continuous improvement, 365 days a year.'),
    ('<h3>Recibir</h3><p>Levantas el reporte por chat, WhatsApp o correo.</p>', '<h3>Receive</h3><p>You file the report by chat, WhatsApp or email.</p>'),
    ('<h3>Analizar</h3><p>Un agente revisa y clasifica.</p>', '<h3>Analyze</h3><p>An agent reviews and classifies it.</p>'),
    ('<h3>Asignar</h3><p>Se canaliza al responsable.</p>', '<h3>Assign</h3><p>It is routed to the person in charge.</p>'),
    ('<h3>Resolver</h3><p>Se atiende con evidencia.</p>', '<h3>Resolve</h3><p>It is resolved with evidence.</p>'),
    ('<h3>Aprender</h3><p>Cierre notificado y análisis.</p>', '<h3>Learn</h3><p>Notified closure and analysis.</p>'),
    ('Control y calidad', 'Control &amp; quality'), ('Lo que ves como cliente', 'What you see as a client'), ('Dónde la aplicamos', 'Where we apply it'),
    ('Siguiente paso', 'Next step'), ('Un solo proveedor', 'One single provider'), ('Complementa tu operación', 'Round out your operation'),
    ('Retos del sector', 'Industry challenges'), ('Lo que sabemos de tu operación', 'What we know about your operation'),
    ('Servicios recomendados', 'Recommended services'), ('Tu operación, con un solo proveedor', 'Your operation, one single provider'),
    ('Integramos los servicios que tu sector necesita con supervisión en sitio y monitoreo 24/7.', 'We integrate the services your industry needs with on-site supervision and 24/7 monitoring.'),
    ('Visibilidad total para tu equipo', 'Full visibility for your team'), ('168 clientes confían en Batia', '168 clients trust Batia'),
    ('Más industrias', 'More industries'), ('Experiencia multisectorial', 'Multi-industry experience'),
    ('<h3>Atención continua</h3><p>Cada solicitud entra por un canal único y avanza con responsable, evidencia y cierre verificado.</p>',
     '<h3>Continuous service</h3><p>Every request enters through a single channel and moves forward with an owner, evidence and verified closure.</p>'),
    ('<h3>Asistencia verificada</h3><p>Asistencia y geolocalización de cada colaborador, con visibilidad del estado del proyecto.</p>',
     '<h3>Verified attendance</h3><p>Attendance and geolocation for every employee, with visibility of project status.</p>'),
    ('<h3>Calidad medida</h3><p>Más de 50 mediciones de calidad al día e informes por servicio, inmueble y periodo.</p>',
     '<h3>Measured quality</h3><p>Over 50 quality checks a day, with reports by service, site and period.</p>'),
]


def localize(doc):
    """Versión en inglés: frases de plantilla traducidas y rutas un nivel arriba (en/ → raíz)."""
    for a, b in EN_TPL:
        doc = doc.replace(a, b)
    for a in ('assets/', 'css/', 'js/'):
        doc = doc.replace(f'="{a}', f'="../{a}')
    return doc.replace('"./js/vendor/', '"../js/vendor/')


def lang_link(name):
    if LANG == 'es':
        return f'<a class="lang-switch" href="en/{name}" hreflang="en" lang="en" aria-label="English version">EN</a>'
    return f'<a class="lang-switch" href="../{name}" hreflang="es-MX" lang="es-MX" aria-label="Versión en español">ES</a>'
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
<html lang="{'es-MX' if LANG == 'es' else 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <meta name="theme-color" content="#103C63">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="{'es_MX' if LANG == 'es' else 'en_US'}">
  <link rel="alternate" hreflang="es-MX" href="{SITE}{name}">
  <link rel="alternate" hreflang="en" href="{SITE}en/{name}">
  <link rel="icon" href="assets/img/isologo-batia-blanco.png">
  {'<link rel="modulepreload" href="js/vendor/three.module.min.js">' if module else ''}
  <link rel="stylesheet" href="css/styles.css?v={VER}">
  <script>document.documentElement.classList.add('js'{'' if preloader else ",'no-preloader'"});</script>
</head>
<body>
'''
    header = HEADER.replace('{{preloader}}', PRELOADER if preloader else '').replace('{{lang}}', lang_link(name)).replace('{{lang_full}}', lang_link(name).replace('>EN</a>', '>English</a>').replace('>ES</a>', '>Español</a>'))
    footer = FOOTER
    if name == 'index.html':
        header = header.replace('href="index.html#', 'href="#')
        footer = footer.replace('href="index.html#', 'href="#')
    tail = ''.join(f'<script src="js/{s}?v={VER}"></script>\n' for s in pre_scripts)
    tail += f'<script src="js/main.js?v={VER}"></script>\n'
    tail += f'<script src="js/legal.js?v={VER}" defer></script>\n'
    if module:
        tail = '<script type="importmap">{"imports":{"three":"./js/vendor/three.module.min.js"}}</script>\n' + tail
    tail += ''.join(f'<script src="js/{s}?v={VER}"></script>\n' for s in scripts)
    if module:
        tail += f'<script type="module" src="js/{module}?v={VER}"></script>\n'
    doc = head + header + main + '\n' + footer + tail + '</body>\n</html>\n'
    dest = OUT
    if LANG == 'en':
        doc = localize(doc)
        dest = os.path.join(OUT, 'en')
        os.makedirs(dest, exist_ok=True)
    open(os.path.join(dest, name), 'w', encoding='utf-8').write(doc)
    print('ok', LANG, name)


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
    for k in ('calidad', 'privacidad', 'clientes'):
        body = body.replace('{{legal_%s}}' % k, open(os.path.join(SRC, 'legal', k + '.html'), encoding='utf-8').read())
    page(fname, meta['title'], meta['description'], body,
         scripts=meta.get('scripts', '').split(), module=meta.get('module'), preloader=meta.get('preloader') == 'yes')


CTRL = '''<div class="cards3">
        <article class="card"><span class="tcard__tag">CGI 24/7</span><h3>Atención continua</h3><p>Cada solicitud entra por un canal único y avanza con responsable, evidencia y cierre verificado.</p></article>
        <article class="card"><span class="tcard__tag">BIOMETA</span><h3>Asistencia verificada</h3><p>Asistencia y geolocalización de cada colaborador, con visibilidad del estado del proyecto.</p></article>
        <article class="card"><span class="tcard__tag">POWER BI</span><h3>Calidad medida</h3><p>Más de 50 mediciones de calidad al día e informes por servicio, inmueble y periodo.</p></article>
      </div>'''



CHIP_SVG = '''<svg class="dato__chip" viewBox="0 0 200 140" aria-hidden="true" focusable="false">
          <g class="chip__traces">
            <path d="M0 30 H40 L55 45 H72"/><path d="M0 70 H72"/><path d="M0 110 H40 L55 95 H72"/>
            <path d="M200 30 H160 L145 45 H128"/><path d="M200 70 H128"/><path d="M200 110 H160 L145 95 H128"/>
            <path d="M85 0 V32"/><path d="M115 0 V20 L110 25 V32"/><path d="M85 140 V108"/><path d="M115 140 V120 L110 115 V108"/>
          </g>
          <g class="chip__pulses">
            <path d="M0 30 H40 L55 45 H72"/><path d="M200 70 H128"/><path d="M0 110 H40 L55 95 H72"/>
            <path d="M200 30 H160 L145 45 H128"/><path d="M0 70 H72"/><path d="M85 0 V32"/><path d="M115 140 V120 L110 115 V108"/>
          </g>
          <g class="chip__pins">
            <rect x="66" y="40" width="8" height="4" rx="1"/><rect x="66" y="52" width="8" height="4" rx="1"/><rect x="66" y="64" width="8" height="4" rx="1"/><rect x="66" y="76" width="8" height="4" rx="1"/><rect x="66" y="88" width="8" height="4" rx="1"/>
            <rect x="126" y="40" width="8" height="4" rx="1"/><rect x="126" y="52" width="8" height="4" rx="1"/><rect x="126" y="64" width="8" height="4" rx="1"/><rect x="126" y="76" width="8" height="4" rx="1"/><rect x="126" y="88" width="8" height="4" rx="1"/>
            <rect x="80" y="26" width="4" height="8" rx="1"/><rect x="92" y="26" width="4" height="8" rx="1"/><rect x="104" y="26" width="4" height="8" rx="1"/><rect x="116" y="26" width="4" height="8" rx="1"/>
            <rect x="80" y="106" width="4" height="8" rx="1"/><rect x="92" y="106" width="4" height="8" rx="1"/><rect x="104" y="106" width="4" height="8" rx="1"/><rect x="116" y="106" width="4" height="8" rx="1"/>
          </g>
          <rect class="chip__body" x="72" y="32" width="56" height="76" rx="9"/>
          <rect class="chip__core" x="80" y="44" width="40" height="52" rx="6"/>
          <text class="chip__label" x="100" y="77" text-anchor="middle">{label}</text>
        </svg>'''


def dato_box(dato):
    """Cifra destacada de la solución. La de robótica lleva barrido LED y chip de IA animados."""
    if dato[0] not in ('Robótica', 'Robotics'):
        return f'<div class="dato" data-reveal><strong>{e(dato[0])}</strong><span>{e(dato[1])}</span></div>'
    chip = CHIP_SVG.replace('{label}', 'IA' if LANG == 'es' else 'AI')
    return f'''<div class="dato dato--ai" data-reveal>
        <span class="dato__led" aria-hidden="true"></span><span class="dato__sweep" aria-hidden="true"></span>
        <div class="dato__text"><strong>{e(dato[0])}</strong><span>{e(dato[1])}</span></div>
        {chip}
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
        {dato_box(s['dato'])}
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
      <div><span class="kicker">Siguiente paso</span><h2 id="cta-title">{f"Cotiza {e(s['nombre'].lower())} para tu inmueble" if LANG == 'es' else f"Get a {e(s['nombre'].lower())} quote for your site"}</h2></div>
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
    if LANG == 'es':
        page(f'solucion-{s["slug"]}.html', f'{s["nombre"]} para empresas | Grupo Batia', f'{s["nombre"]} de Grupo Batia: {s["lead"]} Cobertura en 32 estados. Solicita tu propuesta.', main)
    else:
        page(f'solucion-{s["slug"]}.html', f'{s["nombre"]} for businesses | Grupo Batia', f'{s["nombre"]} by Grupo Batia: {s["lead"]} Coverage in 32 Mexican states. Request a proposal.', main)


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
      <div><span class="kicker">168 clientes confían en Batia</span><h2 id="cta-title">{f"Hablemos de tu operación en {e(ind['nombre'].lower())}" if LANG == 'es' else f"Let's talk about your {e(ind['nombre'].lower())} operation"}</h2></div>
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
    if LANG == 'es':
        page(f'industria-{ind["slug"]}.html', f'Facility services para {ind["nombre"].lower()} | Grupo Batia', f'{ind["intro"]} Limpieza, mantenimiento, jardinería y más con un solo proveedor.', main)
    else:
        page(f'industria-{ind["slug"]}.html', f'Facility services for {ind["nombre"].lower()} | Grupo Batia', f'{ind["intro"]} Cleaning, maintenance, landscaping and more from one single provider.', main)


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


def build_all(lang):
    setup(lang)
    for f in sorted(os.listdir(os.path.join(SRC, 'pages') if lang == 'es' else os.path.join(SRC, 'en', 'pages'))):
        build_static(f)
    for s in SOLUCIONES:
        build_solution(s)
    for i in INDUSTRIAS:
        build_industry(i)


if __name__ == '__main__':
    build_all('es')
    if os.path.exists(os.path.join(SRC, 'data_en.py')) and os.path.isdir(os.path.join(SRC, 'en', 'pages')):
        build_all('en')
    else:
        print('aviso: falta _src/en/ o _src/data_en.py; no se generó la versión en inglés')
    build_state_grid()
