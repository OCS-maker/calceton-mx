/* ==========================================================================
   CALCETÓN — Fondo de olas negras y transición entre páginas
   Lo usan todas las páginas. No necesita librerías.
   Con <body data-olas="suaves"> el brillo se queda bajo (páginas de compra y cuenta).

   - El fondo es un <canvas> fijo detrás de todo. Las olas siguen moviéndose
     durante la pantalla de carga y al cambiar de página, sin cortes.
   - Para cambiar el carácter del fondo ajusta estos valores:
   ========================================================================== */
(() => {
  'use strict';

  const VELOCIDAD = 1;          // 0.5 = más lento · 2 = más rápido
  const FUERZA_PORTADA = 1;     // brillo de las olas en la portada
  const FUERZA_CONTENIDO = 0.42; // brillo detrás de productos y textos (bajo = se lee mejor)
  const TOPE_TEXTO = 0.24;       // brillo máximo que puede pasar detrás de un texto

  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const guardado = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };

  /* ---------- Olas ---------- */
  const FRAG = `precision highp float;
    uniform vec2 res; uniform float t, fuerza, tope, topeTexto, marea, claro, scroll, lado; uniform vec3 dedo;

    // Altura del borde de cada ola a lo largo de x
    float borde(float x, float i, out float pend){
      float a=i*2.13, amp=(.15+.05*sin(a*1.7))*(1.+marea*.5);
      float f1=1.05+.22*sin(a*3.1), f2=2.3+.4*sin(a*1.3);
      float p1=x*f1+a*1.9+t*(.17+.035*sin(a*2.)), p2=x*f2-a*2.7-t*(.12+.03*cos(a));
      pend=amp*f1*cos(p1)+amp*.34*f2*cos(p2);
      return amp*sin(p1)+amp*.34*sin(p2);
    }
    float ruido(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }

    void main(){
      float px=1./res.y;
      vec2 p=(gl_FragCoord.xy-.5*res)*px;
      vec2 uv=gl_FragCoord.xy/res;
      // En pantallas verticales se acerca un poco para que las curvas no queden apretadas
      p*=mix(.8,1.,smoothstep(.5,1.3,res.x/res.y));
      // El cursor levanta la superficie
      vec2 m=p-dedo.xy; p.y-=dedo.z*.05*exp(-dot(m,m)*9.);
      float c0=cos(.36), s0=sin(.36); p=vec2(p.x*c0+p.y*s0,-p.x*s0+p.y*c0);
      p.y-=scroll;
      // Dobleces: tuercen el plano para que las olas se cierren como tela líquida
      p+=vec2(.20*sin(p.y*2.3+t*.13),.13*sin(p.x*1.5-t*.16)+.05*sin(p.x*3.1+p.y*2.+t*.11));

      // Las olas se repiten hacia arriba y abajo: solo se calculan las cercanas
      const float PASO=.27;
      float col=0.;
      float n0=floor(-p.y/PASO);
      for(int k=-3;k<=3;k++){
        float i=n0+float(k), pend, base=-i*PASO;
        float d=(base+borde(p.x,i,pend)-p.y)/sqrt(1.+pend*pend); // distancia al borde, positiva dentro
        float s=sin(p.x*1.25+i*2.4+t*.10), s2=sin(p.x*.8-i*1.7-t*.07);
        float luz=smoothstep(-.35,1.,s), luz2=smoothstep(-.2,1.,s2);
        // Brillo ancho y suave del lomo + filo delgado de luz en el borde
        float cen=.085+.045*s2, an=.045+.05*luz;
        float lomo=exp(-pow((d-cen)/an,2.))*luz*.40;
        float lejos=exp(-pow((d-.26)/.10,2.))*luz2*.13;
        float filo=exp(-max(d,0.)*190.)*(.10+.75*luz2*luz2)+exp(-max(d,0.)*34.)*.10*luz2;
        float ola=.010+lomo+lejos+filo;
        float dentro=smoothstep(-px*1.1,px*1.1,d);
        // La ola de encima hace sombra sobre la de atrás
        col*=1.-.85*exp(-max(-d,0.)*13.)*(1.-dentro);
        col=mix(col,ola,dentro);
      }
      col*=1.+marea*.35;
      // Más tranquilo del lado del texto
      col*=mix(1.,.30+.70*smoothstep(.30,.68,uv.x),lado);
      col*=fuerza;
      // Detrás de los textos ningún filo de luz pasa del tope, para que siempre se lean
      float T=mix(tope,min(tope,topeTexto),(1.-smoothstep(.46,.62,uv.x))*(1.-marea)), K=T*.55;
      if(col>K) col=K+(T-K)*(1.-exp(-(col-K)/(T-K)));
      float oscuro=col, perla=.975-col*.62;
      float c=mix(oscuro,perla,claro)+(ruido(gl_FragCoord.xy+fract(t))-.5)/170.;
      gl_FragColor=vec4(vec3(c),1.);
    }`;

  const cv = document.createElement('canvas');
  cv.className = 'olas'; cv.setAttribute('aria-hidden', 'true');
  body.prepend(cv);

  let empuje = 1;            // sube en las transiciones y baja solo
  let destinoEmpuje = 1;

  const iniciarOlas = () => {
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const armar = () => {
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const u = {}; ['res', 't', 'fuerza', 'tope', 'topeTexto', 'marea', 'claro', 'scroll', 'lado', 'dedo'].forEach((k) => { u[k] = gl.getUniformLocation(pr, k); });
      return u;
    };
    let U = armar();
    if (!U) return false;

    // El reloj de las olas continúa donde se quedó la página anterior
    let t = parseFloat(guardado('calceton-ola')) || 20 + Math.random() * 60;
    let W = 0, H = 0, calidad = 1, media = 16, last = 0, raf = 0, alterno = false, par = false, sy = scrollY, vel = 0;
    let claro = root.dataset.theme === 'light' ? 1 : 0, fuerza = FUERZA_PORTADA;
    const arranque = performance.now() + 4000;
    const dedo = { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0 };

    const medir = () => {
      // 100lvh evita que el fondo salte cuando el celular esconde su barra
      W = cv.clientWidth; H = cv.clientHeight;
      const q = calidad * Math.min(1, Math.sqrt(1.6e6 / Math.max(1, W * H)));
      cv.width = Math.max(1, Math.round(W * q)); cv.height = Math.max(1, Math.round(H * q));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    const pintar = () => {
      const alto = innerHeight || 1, avance = body.dataset.olas === 'suaves' ? 1 : clamp(scrollY / (alto * 0.8), 0, 1), suave = avance * avance * (3 - 2 * avance);
      const cargando = !body.classList.contains('loaded') || body.classList.contains('saliendo');
      const meta = cargando ? 1 : FUERZA_PORTADA + (FUERZA_CONTENIDO - FUERZA_PORTADA) * suave;
      fuerza += (meta - fuerza) * 0.08;
      const ancho = W > 860;
      gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.t, t);
      gl.uniform1f(U.fuerza, fuerza * (ancho || cargando ? 1 : 0.45));
      const base = ancho ? 1 + (TOPE_TEXTO - 1) * suave : TOPE_TEXTO;
      gl.uniform1f(U.tope, base + (1 - base) * clamp(empuje, 0, 1)); gl.uniform1f(U.topeTexto, TOPE_TEXTO);
      gl.uniform1f(U.marea, empuje); gl.uniform1f(U.claro, claro);
      gl.uniform1f(U.scroll, (sy / alto) * 0.16);
      gl.uniform1f(U.lado, ancho ? (1 - suave) * (1 - empuje) : 0);
      gl.uniform3f(U.dedo, dedo.x, dedo.y, dedo.z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const cuadro = (now) => {
      raf = requestAnimationFrame(cuadro);
      const ms = now - last; last = now;
      const dt = clamp(ms / 1000, 0, 0.05);
      // En equipos lentos el fondo se dibuja un cuadro sí y uno no, y si no alcanza baja su
      // resolución, para que la página siga fluida
      // (no cuenta los primeros segundos, cuando el navegador todavía está cargando)
      if (now > arranque && ms < 200) media += (ms - media) * 0.02;
      if (media > 22) { if (!alterno) alterno = true; else if (calidad > 0.5) { calidad *= 0.8; medir(); } media = 16; }
      const antes = sy; sy += (scrollY - sy) * (1 - Math.exp(-dt * 9));
      vel += (Math.min(1, Math.abs(sy - antes) / 40) - vel) * 0.08;
      empuje += (destinoEmpuje - empuje) * (1 - Math.exp(-dt * 2.6));
      t += dt * VELOCIDAD * (1.7 + empuje * 3 + vel * 2.2);
      claro += ((root.dataset.theme === 'light' ? 1 : 0) - claro) * (1 - Math.exp(-dt * 7));
      dedo.x += (dedo.ax - dedo.x) * dt * 4; dedo.y += (dedo.ay - dedo.y) * dt * 4; dedo.z += (dedo.az - dedo.z) * dt * 3;
      par = !par;
      if (!alterno || par) pintar();
    };
    const sync = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (reduce) { empuje = 0; claro = root.dataset.theme === 'light' ? 1 : 0; fuerza = 0.6; sy = 0; pintar(); return; }
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(cuadro); }
    };
    medir(); sync();
    new ResizeObserver(() => { medir(); if (reduce) sync(); }).observe(cv);
    document.addEventListener('visibilitychange', sync);
    if (reduce) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      addEventListener('pointermove', (e) => { dedo.ax = (e.clientX - W / 2) / H; dedo.ay = (H / 2 - e.clientY) / H; dedo.az = 1; }, { passive: true });
      root.addEventListener('pointerleave', () => { dedo.az = 0; });
    }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
    cv.addEventListener('webglcontextrestored', () => { U = armar(); medir(); sync(); });
    addEventListener('pagehide', () => guardado('calceton-ola', t.toFixed(2)));
    return true;
  };
  const interna = guardado('calceton-transicion') === '1';
  const arrancar = () => { if (!iniciarOlas()) cv.classList.add('olas-fijas'); };   // sin WebGL queda un degradado quieto
  // En una visita nueva primero se pinta la pantalla y luego se preparan las olas; al cambiar de página siguen sin corte
  if (interna || document.hidden) arrancar(); else requestAnimationFrame(() => setTimeout(arrancar, 0));

  /* ---------- Entrada: el balón bota sobre las olas y luego aparece la página ---------- */
  guardado('calceton-transicion', '0');
  let listo = false;
  const entrar = () => {
    if (listo) return;
    listo = true;
    body.classList.add('loaded');
    destinoEmpuje = 0;
    document.dispatchEvent(new Event('calceton:listo'));
  };
  const minimo = reduce ? 0 : interna ? 200 : 350;
  const letras = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.all([letras, new Promise((r) => setTimeout(r, minimo))]).then(entrar);
  setTimeout(entrar, 900);

  /* ---------- Salida: al ir a la otra página el contenido se hunde y quedan las olas ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || reduce || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (!/^(https?|file):$/.test(u.protocol) || u.host !== location.host || u.pathname === location.pathname) return;
    e.preventDefault();
    guardado('calceton-transicion', '1');
    destinoEmpuje = 1;
    body.classList.add('saliendo');
    setTimeout(() => { location.href = u.href; }, 420);
  });
  // Al regresar con la flecha del navegador
  addEventListener('pageshow', (e) => { if (e.persisted) { body.classList.remove('saliendo'); destinoEmpuje = 0; } });
})();
