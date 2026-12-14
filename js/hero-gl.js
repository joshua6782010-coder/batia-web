/* Hero WebGL — "ScreenPaint" (técnica analizada en lusion.co)
   El cursor pinta velocidad en una textura de baja resolución (ping-pong);
   la textura se auto-advecta con un remolino suave y se usa para desplazar
   la foto con una separación RGB muy sutil. Sin librerías.
   Si no hay WebGL o el usuario prefiere menos movimiento, queda la <img>. */
(() => {
  'use strict';
  const canvas = document.getElementById('heroGL');
  const media = document.getElementById('heroMedia');
  if (!canvas || !media) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return;

  const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

  const TRAIL = `precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPrev; uniform vec2 uMouse; uniform vec2 uVel; uniform float uAspect; uniform float uRadius; uniform float uTime;
  vec2 dec(vec4 c){ return c.rg*2.-1.; }
  void main(){
    vec2 v0 = dec(texture2D(uPrev, vUv));
    float n = sin(vUv.x*9.+uTime*.7)*cos(vUv.y*7.-uTime*.5);
    vec2 uv = vUv - v0*.012 + vec2(-v0.y, v0.x)*n*.008;   // auto-advección + remolino
    vec4 c = texture2D(uPrev, uv);
    vec2 v = dec(c)*.955;
    v = sign(v)*max(abs(v)-.006, 0.);                      // evita residuos por cuantización 8 bits
    vec2 d = vUv - uMouse; d.x *= uAspect;
    float s = exp(-dot(d,d)/(uRadius*uRadius));
    v += uVel*s;
    gl_FragColor = vec4(clamp(v*.5+.5, 0., 1.), 0., 1.);
  }`;

  const FINAL = `precision highp float;
  varying vec2 vUv;
  uniform sampler2D uImg; uniform sampler2D uTrail;
  uniform vec2 uRes; uniform vec2 uImgSize; uniform vec2 uFocus; uniform float uScale; uniform float uTime; uniform vec2 uParallax;
  vec2 cover(vec2 uv){
    float ra = uRes.x/uRes.y, ia = uImgSize.x/uImgSize.y;
    vec2 s = ra > ia ? vec2(1., ia/ra) : vec2(ra/ia, 1.);
    s /= uScale;
    vec2 c = clamp(uFocus + uParallax, s*.5, 1.-s*.5);
    return (uv-.5)*s + c;
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    vec2 v = texture2D(uTrail, vUv).rg*2.-1.;
    vec2 off = v*.035;
    vec2 uv = cover(vUv);
    float r = texture2D(uImg, uv + off*1.15).r;
    float g = texture2D(uImg, uv + off).g;
    float b = texture2D(uImg, uv + off*.85).b;
    vec3 col = vec3(r,g,b);
    col += (hash(gl_FragCoord.xy + fract(uTime)*91.) - .5) * (2./255.);   // dithering anti-banding
    gl_FragColor = vec4(col, 1.);
  }`;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const program = (fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const trailProg = program(TRAIL), finalProg = program(FINAL);
  if (!trailProg || !finalProg) return;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const makeTex = (w, h, data = null) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return t;
  };
  const makeTarget = (w, h) => {
    const neutral = new Uint8Array(w * h * 4);
    for (let i = 0; i < neutral.length; i += 4) { neutral[i] = 128; neutral[i + 1] = 128; neutral[i + 3] = 255; }
    const tex = makeTex(w, h, neutral);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fb, w, h };
  };

  let A, B, W = 1, H = 1;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = media.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width * dpr)); H = Math.max(1, Math.round(rect.height * dpr));
    canvas.width = W; canvas.height = H;
    const tw = Math.max(16, Math.round(rect.width / 8)), th = Math.max(16, Math.round(rect.height / 8));
    A = makeTarget(tw, th); B = makeTarget(tw, th);
  };
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(media); else window.addEventListener('resize', resize);

  // Imagen
  const img = new Image();
  img.decoding = 'async';
  img.src = media.querySelector('img').currentSrc || media.querySelector('img').src;
  let imgTex = null, imgW = 2000, imgH = 1125;
  img.onload = () => {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    imgTex = makeTex(1, 1);
    gl.bindTexture(gl.TEXTURE_2D, imgTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    imgW = img.naturalWidth; imgH = img.naturalHeight;
    document.documentElement.classList.add('gl-ready');
  };

  // Puntero (en UV del marco, y hacia arriba)
  let mx = .5, my = .5, pmx = .5, pmy = .5, inside = false;
  media.parentElement.addEventListener('pointermove', (e) => {
    const r = media.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = 1 - (e.clientY - r.top) / r.height;
    if (!inside) { pmx = mx; pmy = my; inside = true; }
  }, { passive: true });
  media.parentElement.addEventListener('pointerleave', () => { inside = false; });

  // Pantallas táctiles (iPhone, iPad): no hay puntero y Safari cancela pointermove al hacer scroll.
  // El efecto sigue al dedo con eventos touch y, si nadie toca, se mueve solo.
  const touchUI = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let lastTouch = -99;
  if (touchUI) {
    const onTouch = (e) => {
      const t = e.touches[0]; if (!t) return;
      const r = media.getBoundingClientRect();
      mx = (t.clientX - r.left) / r.width; my = 1 - (t.clientY - r.top) / r.height;
      if (!inside) { pmx = mx; pmy = my; inside = true; }
      lastTouch = performance.now() / 1000;
    };
    media.parentElement.addEventListener('touchstart', onTouch, { passive: true });
    media.parentElement.addEventListener('touchmove', onTouch, { passive: true });
  }

  // Zoom de entrada y parallax mínimo, con resortes
  const Spring = window.BatiaSpring;
  const zoom = Spring ? new Spring(1.12, 0.6, 1, 0) : null;
  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(media);

  const focus = window.innerWidth < 860 ? [0.62, 0.5] : [0.6, 0.5];
  const frame = (dt, time) => {
    if (!imgTex || !visible) return;
    if (touchUI && time - lastTouch > 1.2) {
      // recorrido automático en forma de ocho
      mx = 0.5 + 0.34 * Math.sin(time * 0.8); my = 0.5 + 0.26 * Math.sin(time * 1.6 + 0.6);
      if (!inside) { pmx = mx; pmy = my; inside = true; }
    }
    // 1) Trail
    let vx = 0, vy = 0;
    if (inside) { vx = (mx - pmx) * 9; vy = (my - pmy) * 9; pmx = mx; pmy = my; }
    const lim = 0.9; vx = Math.max(-lim, Math.min(lim, vx)); vy = Math.max(-lim, Math.min(lim, vy));
    gl.useProgram(trailProg.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb);
    gl.viewport(0, 0, B.w, B.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform1i(trailProg.u.uPrev, 0);
    gl.uniform2f(trailProg.u.uMouse, mx, my);
    gl.uniform2f(trailProg.u.uVel, vx, vy);
    gl.uniform1f(trailProg.u.uAspect, W / H);
    gl.uniform1f(trailProg.u.uRadius, 0.09);
    gl.uniform1f(trailProg.u.uTime, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    [A, B] = [B, A];

    // 2) Composición final
    const scroll = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    const z = zoom ? zoom.update(dt, 1 + scroll * 0.06) : 1;
    gl.useProgram(finalProg.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex);
    gl.uniform1i(finalProg.u.uImg, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform1i(finalProg.u.uTrail, 1);
    gl.uniform2f(finalProg.u.uRes, W, H);
    gl.uniform2f(finalProg.u.uImgSize, imgW, imgH);
    gl.uniform2f(finalProg.u.uFocus, focus[0], focus[1]);
    gl.uniform1f(finalProg.u.uScale, z);
    gl.uniform1f(finalProg.u.uTime, time);
    gl.uniform2f(finalProg.u.uParallax, 0, -scroll * 0.04);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  if (window.BatiaLoop) window.BatiaLoop.add(frame);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.remove('gl-ready'); window.BatiaLoop && window.BatiaLoop.delete(frame); });
})();
