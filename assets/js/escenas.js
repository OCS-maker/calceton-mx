/* ==========================================================================
   CALCETÓN — Las 5 interfaces animadas de la portada
   Cada visita (o recarga) muestra una distinta, en orden aleatorio, y no se
   repite ninguna hasta que ya salieron las cinco.

     canasta   Balón con física que tira y encesta (assets/js/canasta.js)
     balon     Balón gigante en 3D con el logo; se gira arrastrando
     pizarra   Media cancha en 3D donde se dibujan jugadas
     marcador  Tablero de luces con reloj de tiro
     lluvia    Balones que caen y rebotan sobre el logo

   Para ver una en particular agrega ?escena=NOMBRE a la dirección, por ejemplo
   index.html?escena=marcador
   Para quitar alguna del sorteo, borra su nombre de la lista EN_SORTEO.
   ========================================================================== */
(() => {
  'use strict';

  const EN_SORTEO = ['canasta', 'balon', 'pizarra', 'marcador', 'lluvia'];

  const TAU = Math.PI * 2;
  const DT = 1 / 120;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const DISPLAY = "'Anton', 'Arial Narrow', sans-serif";

  /* El logo va incluido aquí para poder usarlo como textura también al abrir el archivo local */
  const LOGO = 'data:image/webp;base64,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';
  const logo = new Image();

  /* ---------- Base común: tamaño, tema y bucle que solo corre a la vista ---------- */
  const montar = (canvas, { size, step, draw, previo = 0 }) => {
    const ctx = canvas.getContext('2d');
    const v = { ctx, W: 0, H: 0, dpr: 1, dark: true, ink: '255,255,255' };
    let running = false, raf = 0, last = 0, acc = 0, visible = false;
    const paint = () => { if (v.W) { ctx.clearRect(0, 0, v.W, v.H); draw(v); } };
    const theme = () => {
      v.dark = document.documentElement.dataset.theme !== 'light';
      v.ink = v.dark ? '255,255,255' : '0,0,0';
      if (!running) paint();
    };
    const resize = () => {
      v.dpr = Math.min(window.devicePixelRatio || 1, 2);
      v.W = canvas.clientWidth; v.H = canvas.clientHeight;
      if (!v.W) return;
      canvas.width = Math.round(v.W * v.dpr); canvas.height = Math.round(v.H * v.dpr);
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      if (size) size(v);
      if (!running) paint();
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      acc += clamp((now - last) / 1000, 0, 0.05); last = now;
      while (acc >= DT) { step(DT); acc -= DT; }
      paint();
    };
    const sync = () => {
      const on = visible && !document.hidden && !reduce;
      if (on && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!on && running) { running = false; cancelAnimationFrame(raf); }
    };
    // Se llama cuando la escena ya terminó de armarse
    v.iniciar = () => {
      resize(); theme();
      if (reduce) { for (let t = 0; t < previo; t += DT) step(DT); paint(); }   // sin movimiento: una imagen fija
      new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
      document.addEventListener('visibilitychange', sync);
      new ResizeObserver(resize).observe(canvas);
      if (document.fonts) document.fonts.ready.then(() => { if (!running) paint(); });
      logo.addEventListener('load', () => { if (!running) paint(); });
    };
    return v;
  };
  const punto = (canvas, e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };

  // Arrastrar para girar (balón y pizarra). En celular el dedo vertical sigue moviendo la página.
  const arrastrar = (canvas, mover, soltar, tocar) => {
    let d = null;
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => { d = { ...punto(canvas, e), total: 0 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; mover(0, 0, 1); });
    canvas.addEventListener('pointermove', (e) => {
      if (!d) return;
      const p = punto(canvas, e), dx = p.x - d.x, dy = p.y - d.y;
      mover(dx, dy, Math.max(8, p.t - d.t) / 1000);
      d = { ...p, total: d.total + Math.abs(dx) + Math.abs(dy) };
    });
    const fin = (e) => {
      if (!d) return;
      const quieto = d.total < 6, frenado = e.timeStamp - d.t > 90;
      d = null; canvas.style.cursor = 'grab'; soltar(frenado);
      if (quieto && e.type === 'pointerup') tocar();
    };
    canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  };

  /* ---------- Orientación en 3D (matriz por filas) ---------- */
  const RECTO = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const girar = (r, wx, wy, wz, dt) => {
    const w = Math.hypot(wx, wy, wz);
    if (w < 1e-5) return r;
    const a = w * dt, c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = wx / w, y = wy / w, z = wz / w;
    const m = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
    const o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j];
    // Corrige el error que se acumula al multiplicar muchas veces
    const n1 = Math.hypot(o[0], o[1], o[2]); o[0] /= n1; o[1] /= n1; o[2] /= n1;
    const d = o[0] * o[3] + o[1] * o[4] + o[2] * o[5]; o[3] -= d * o[0]; o[4] -= d * o[1]; o[5] -= d * o[2];
    const n2 = Math.hypot(o[3], o[4], o[5]); o[3] /= n2; o[4] /= n2; o[5] /= n2;
    o[6] = o[1] * o[5] - o[2] * o[4]; o[7] = o[2] * o[3] - o[0] * o[5]; o[8] = o[0] * o[4] - o[1] * o[3];
    return o;
  };
  const azar = () => girar(girar(RECTO, 1, 0, 0, Math.random() * 6), 0.3, 1, 0, Math.random() * 6);

  /* ---------- Balón dibujado en 2D ---------- */
  const seams = [];
  const ring = (fn) => seams.push(Array.from({ length: 41 }, (_, i) => fn((i / 40) * TAU)));
  ring((a) => [0, Math.cos(a), Math.sin(a)]);
  ring((a) => [Math.cos(a), 0, Math.sin(a)]);
  [-0.62, 0.62].forEach((k) => { const q = Math.sqrt(1 - k * k); ring((a) => [k, q * Math.cos(a), q * Math.sin(a)]); });
  const pebbles = Array.from({ length: 110 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 110, q = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [q * Math.cos(a), y, q * Math.sin(a)];
  });
  const PIEL = {
    claro: { hi: '#ffffff', mid: '#cfcfcf', lo: '#4a4a4a', seam: '#0b0b0b', peb: 'rgba(0,0,0,.17)' },
    gris: { hi: '#c4c4c4', mid: '#7a7a7a', lo: '#1e1e1e', seam: '#0b0b0b', peb: 'rgba(0,0,0,.2)' },
    negro: { hi: '#6c6c6c', mid: '#242424', lo: '#050505', seam: '#f2f2f2', peb: 'rgba(255,255,255,.12)' },
  };
  const pintarBalon = (ctx, x, y, r, m, piel, borde) => {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    const g = ctx.createRadialGradient(-r * 0.38, -r * 0.45, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, piel.hi); g.addColorStop(0.55, piel.mid); g.addColorStop(1, piel.lo);
    ctx.fillStyle = g; ctx.fill();
    if (borde) { ctx.lineWidth = 1.5; ctx.strokeStyle = borde; ctx.stroke(); }
    const ps = Math.max(1, r * 0.03);
    ctx.fillStyle = piel.peb;
    if (r > 80) pebbles.forEach((p) => {
      const z = m[6] * p[0] + m[7] * p[1] + m[8] * p[2];
      if (z > 0.15) ctx.fillRect((m[0] * p[0] + m[1] * p[1] + m[2] * p[2]) * r - ps / 2, -(m[3] * p[0] + m[4] * p[1] + m[5] * p[2]) * r - ps / 2, ps, ps);
    });
    ctx.beginPath();
    seams.forEach((pts) => {
      let pen = false;
      pts.forEach((p) => {
        const z = m[6] * p[0] + m[7] * p[1] + m[8] * p[2];
        if (z < 0.02) { pen = false; return; }
        const sx = (m[0] * p[0] + m[1] * p[1] + m[2] * p[2]) * r, sy = -(m[3] * p[0] + m[4] * p[1] + m[5] * p[2]) * r;
        pen ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); pen = true;
      });
    });
    ctx.lineWidth = Math.max(1.2, r * 0.065); ctx.strokeStyle = piel.seam; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  };

  // Dibuja el logo recortado en diamante, centrado en (0,0); r = del centro a la punta
  const rombo = (ctx, r) => { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); };
  const diamante = (ctx, r) => {
    rombo(ctx, r); ctx.fillStyle = '#080808'; ctx.fill();
    if (!logo.naturalWidth) return;
    const s = r / 0.452;
    ctx.save(); ctx.clip(); ctx.drawImage(logo, -s * 0.498, -s * 0.502, s, s); ctx.restore();
  };

  /* ==========================================================================
     BALÓN GIGANTE — esfera con textura de cuero, calculada en la tarjeta gráfica
     ========================================================================== */
  const esferaGL = () => {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const vs = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
    const fs = `precision highp float;
      varying vec2 v; uniform mat3 M; uniform float px, dark, hasLogo; uniform sampler2D T; uniform vec2 mouse;
      vec3 hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
      void main(){
        vec2 q=v*(1.+px*2.); float r2=dot(q,q); float r=sqrt(r2);
        float cover=1.-smoothstep(1.-px*1.5,1.,r); if(cover<=0.) discard;
        vec3 n=vec3(q,sqrt(max(0.,1.-r2))); vec3 p=M*n;
        // granos del cuero
        vec3 g=p*34., b=floor(g-.5), best=vec3(0.); float dm=9.;
        for(int i=0;i<2;i++)for(int j=0;j<2;j++)for(int k=0;k<2;k++){
          vec3 c=b+vec3(float(i),float(j),float(k)); vec3 d=g-(c+.5+(hash(c+40.)-.5)*.55); float l=dot(d,d); if(l<dm){dm=l;best=d;}
        }
        best-=p*dot(best,p);
        // costuras
        float ax=abs(p.x), curve=abs(ax-(.5+.3*p.y*p.y));
        float sd=min(min(ax,abs(p.y)),curve*.86);
        float seam=1.-smoothstep(.013,.013+px*2.+.004,sd);
        float groove=1.-smoothstep(.013,.05,sd);
        // logo impreso al frente y atrás
        vec2 u=vec2(p.z>0.?p.x:-p.x,p.y); float dd=abs(u.x)+abs(u.y); float L=.5;
        float mark=hasLogo*(1.-smoothstep(L-px*2.,L,dd))*step(.2,abs(p.z));
        float ink=texture2D(T,vec2(.498+u.x/L*.452,.502-u.y/L*.452)).r;
        seam*=1.-mark; groove*=1.-mark;
        vec3 N=normalize(n+(best*M)*mix(.62,.2,mark)*(1.-groove)*smoothstep(0.,.35,n.z));
        float base=mix(.055,.8,dark), sc=mix(.9,.012,dark);
        float alb=mix(base,sc,seam); alb*=1.-groove*.35*(1.-seam); alb*=1.-.28*smoothstep(.12,.5,dm)*(1.-mark);
        alb=mix(alb,mix(.012,.88,ink),mark);
        vec3 K=normalize(vec3(-.55+mouse.x*.6,.75+mouse.y*.5,.75)), V=vec3(0.,0.,1.);
        float dif=max(0.,dot(N,K)); dif=dif*.95+.07*(.5+.5*N.y);
        float sp=pow(max(0.,dot(N,normalize(K+V))),38.)*mix(.55,.3,dark);
        float rim=pow(1.-n.z,3.)*max(0.,dot(N,normalize(vec3(.9,-.15,-.25))))*mix(.55,1.3,dark);
        float rim2=pow(1.-n.z,4.)*.25;
        float c=alb*dif*1.12+sp*(1.-seam*.7)+rim+rim2*dark;
        c=pow(clamp(c,0.,1.),1./2.2);
        gl_FragColor=vec4(vec3(c)*cover,cover);
      }`;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['M', 'px', 'dark', 'hasLogo', 'mouse'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
    let has = 0;
    const tex = () => {
      // La tarjeta pide medidas en potencia de 2 para suavizar la textura
      const t = document.createElement('canvas'); t.width = t.height = 512; t.getContext('2d').drawImage(logo, 0, 0, 512, 512);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      has = 1;
    };
    if (logo.complete && logo.naturalWidth) tex(); else logo.addEventListener('load', tex, { once: true });
    return {
      cv,
      perdida: () => gl.isContextLost(),
      render: (d, m, dark, mouse) => {
        if (cv.width !== d) { cv.width = cv.height = d; gl.viewport(0, 0, d, d); }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniformMatrix3fv(U.M, false, m); // por filas = ya transpuesta
        gl.uniform1f(U.px, 2 / d); gl.uniform1f(U.dark, dark ? 1 : 0); gl.uniform1f(U.hasLogo, has); gl.uniform2f(U.mouse, mouse.x, mouse.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };

  const balon = (canvas, { alSumar }) => {
    const gl = esferaGL();
    const TXT = 'CALCETÓN • DOMINA LA DUELA • STREETBALL • ';
    let m = RECTO, w = { x: 0, y: 5, z: 0 }, turn = 0, off = 0, held = false;
    let r = 100, y = 0, vy = 0, sq = 0, clock = 0, letters = null, calidad = 1, antes = 0, media = 16;
    const mouse = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, waves = [];
    const hop = (p) => { if (y < 0.02) vy = p; };
    const impulso = () => { w.y = 15; w.x += 2; clock = 0; hop(2.9); };
    const step = (dt) => {
      clock += dt; off -= dt * (0.22 + Math.abs(w.y) * 0.02);
      if (!held) {
        // Regresa poco a poco a su giro normal y endereza el logo
        const k = 1 - Math.exp(-dt * 0.9);
        w.x += (-m[7] * 1.8 + 0.12 - w.x) * k * 1.6; w.y += ((w.y < 0 ? -0.8 : 0.8) - w.y) * k; w.z += (m[1] * 1.8 - w.z) * k * 1.6;
        m = girar(m, w.x, w.y, w.z, dt);
      }
      turn += (Math.hypot(w.x, w.y, w.z) * dt) / TAU;
      if (turn >= 1) { turn -= 1; alSumar(1); }
      if (clock > 5.5) { clock = 0; hop(2.5); }
      vy -= 7.5 * dt; y += vy * dt;
      if (y <= 0) {
        if (vy < -0.5) { sq = Math.min(1, -vy / 3); waves.push(0); vy *= -0.56; } else vy = 0;
        y = 0;
      }
      sq *= Math.exp(-dt * 9);
      for (let i = waves.length - 1; i >= 0; i--) { waves[i] += dt * 0.9; if (waves[i] > 1) waves.splice(i, 1); }
      mouse.x += (aim.x - mouse.x) * dt * 5; mouse.y += (aim.y - mouse.y) * dt * 5;
    };
    const draw = (v) => {
      const { ctx, W, H, ink } = v;
      const cx = W / 2, floor = H * 0.8, cy = floor - r - y * r * 0.62;
      const oval = (k, lw, a) => { ctx.beginPath(); ctx.ellipse(cx, floor, r * k, r * k * 0.17, 0, 0, TAU); ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${ink},${a})`; ctx.stroke(); };
      // Piso: círculos que se expanden en cada bote
      oval(0.95, 1.5, 0.2); oval(1.5, 1.5, 0.11);
      waves.forEach((t) => oval(0.6 + 1.5 * (1 - (1 - t) ** 3), 3 * (1 - t) + 0.5, (1 - t) * 0.6));
      const sh = r * (0.75 + y * 0.3);
      ctx.save(); ctx.translate(cx, floor); ctx.scale(1, 0.16);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sh);
      g.addColorStop(0, `rgba(${ink},${(v.dark ? 0.3 : 0.5) / (1 + y)})`); g.addColorStop(1, `rgba(${ink},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sh, 0, TAU); ctx.fill(); ctx.restore();

      // Texto en órbita: primero la mitad de atrás, luego el balón, luego la de adelante
      const fs = r * 0.36, R = r * 1.42, listo = !document.fonts || document.fonts.check(`20px ${DISPLAY}`);
      ctx.font = `${fs}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!letters || letters.fs !== fs || letters.listo !== listo) {
        const ws = [...TXT].map((c) => ctx.measureText(c).width + fs * 0.05), tot = ws.reduce((a, b) => a + b, 0);
        let acc = 0; letters = [...TXT].map((c, i) => { const a = ((acc + ws[i] / 2) / tot) * TAU; acc += ws[i]; return { c, a }; });
        letters.fs = fs; letters.listo = listo; letters.k = Math.min(1.15, (TAU * R) / tot);
      }
      const pit = 0.36 + mouse.y * 0.16, rol = -0.24 + mouse.x * 0.12;
      const cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol);
      const rx = (x, q) => x * cr - q * sr, ry = (x, q) => x * sr + q * cr;
      const text = (front) => letters.forEach(({ c, a }) => {
        const t = a + off, z = Math.cos(t);
        if ((z >= 0) !== front || c === ' ') return;
        const X = Math.sin(t) * R, Y = z * R * sp + r * 0.2;           // en pantalla: adelante queda más abajo
        const tx = z, ty = -Math.sin(t) * sp;
        ctx.save();
        ctx.transform(rx(tx, ty) * letters.k, ry(tx, ty) * letters.k, rx(0, cp), ry(0, cp), cx + rx(X, Y), cy + ry(X, Y));
        const alpha = front ? 0.55 + 0.45 * z : 0.12 + 0.16 * (1 + z);
        // Borde del color del fondo para que se lea encima del balón
        if (front) { ctx.lineWidth = fs * 0.16; ctx.lineJoin = 'round'; ctx.strokeStyle = v.dark ? '#000' : '#fff'; ctx.strokeText(c, 0, 0); }
        ctx.fillStyle = `rgba(${ink},${alpha})`; ctx.fillText(c, 0, 0); ctx.restore();
      });
      text(false);
      const s = sq * 0.13;
      ctx.save(); ctx.translate(cx, cy + r * s); ctx.scale(1 + s, 1 - s);
      if (gl && !gl.perdida()) {
        // En equipos lentos baja la resolución del balón para que siga fluido
        const ya = performance.now(); if (antes && ya - antes < 200) media += (ya - antes - media) * 0.04; antes = ya;
        if (media > 23 && calidad > 0.45) { calidad *= 0.8; media = 16; }
        gl.render(Math.round(Math.min(900, r * 2 * v.dpr) * calidad), m, v.dark, mouse);
        ctx.drawImage(gl.cv, -r, -r, r * 2, r * 2);
      } else pintarBalon(ctx, 0, 0, r, m, v.dark ? PIEL.claro : PIEL.negro);
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      text(true);
    };
    const v = montar(canvas, { step, draw, previo: 1.2, size: ({ W, H }) => { r = Math.min(W / 3.05, H / 2.75); } });
    if (!reduce) {
      arrastrar(canvas, (dx, dy, dt) => {
        held = true; dx /= r; dy /= r;
        m = girar(m, dy, dx, 0, 1);
        w.x = mix(w.x, clamp(dy / dt, -16, 16), 0.4); w.y = mix(w.y, clamp(dx / dt, -16, 16), 0.4); w.z = 0;
      }, (frenado) => { held = false; if (frenado) { w.x *= 0.2; w.y *= 0.2; } }, impulso);
      canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const p = punto(canvas, e); aim.x = (p.x / v.W) * 2 - 1; aim.y = 1 - (p.y / v.H) * 2; });
      canvas.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });
    }
    v.iniciar();
    return { accion: impulso };
  };

  /* ==========================================================================
     PIZARRA — media cancha en 3D con jugadas dibujadas
     x: -7.5 a 7.5 (ancho) · z: 0 (línea de fondo) a 14 (media cancha)
     pos = posición inicial · m = a dónde corre cada quien · pase: [de, a] · pant = pone pantalla
     ========================================================================== */
  const JUGADAS = [
    { n: 'PICK AND ROLL', pos: { 1: [0, 9.6], 2: [6, 7], 3: [-6.2, 6.6], 4: [2.4, 5.4], 5: [-2.9, 2.6] },
      pasos: [{ m: { 4: [1.3, 8.7] }, pant: 4 }, { m: { 1: [4, 6.6], 2: [6.8, 2] } }, { m: { 4: [0.9, 2.7] }, pase: [1, 4] }], tira: 4 },
    { n: 'PASE Y CORTE', pos: { 1: [0.6, 9.4], 2: [6.2, 6.4], 3: [-5.4, 6.8], 4: [3, 3], 5: [-2.6, 2.4] },
      pasos: [{ m: { 4: [4.4, 2.4], 5: [-5.6, 2] }, pase: [1, 3] }, { m: { 1: [-0.9, 5.4] } }, { m: { 1: [0.7, 2.6] }, pase: [3, 1] }], tira: 1 },
    { n: 'TRIPLE DE ESQUINA', pos: { 1: [-0.6, 9.6], 2: [6.2, 6.8], 3: [-5.8, 6], 4: [2.8, 4.2], 5: [-2.7, 2.8] },
      pasos: [{ m: { 1: [2.6, 6.6], 2: [6.7, 4.4], 4: [4.4, 2] } }, { m: { 1: [1.4, 4.2], 3: [-6.9, 1.8], 5: [-3.6, 4.6] }, pant: 5 }, { m: { 4: [2.2, 2] }, pase: [1, 3] }], tira: 3 },
    { n: 'PUERTA ATRÁS', pos: { 1: [-1.2, 9.6], 2: [5, 5.6], 3: [-6.4, 5], 4: [2.4, 5.4], 5: [-3, 2.4] },
      pasos: [{ m: { 2: [6.6, 7.6], 4: [1.9, 6] }, pase: [1, 4] }, { m: { 1: [-3.4, 7.8], 2: [5.2, 4.6] } }, { m: { 2: [1.1, 2.3] }, pase: [4, 2] }], tira: 2 },
  ];
  const pizarra = (canvas, { alSumar }) => {
    const HOOP = [0, 3.05, 1.575], T_PASO = 1.35, T_TIRO = 1.05;
    const PIT = 0.84, cp = Math.cos(PIT), sp = Math.sin(PIT), D = 27;
    let W = 0, H = 0, S = 1, yaw = -0.24, vyaw = 0, t0 = 0, held = false, cy = 1, sy = 0;
    const P = (x, y, z) => {
      const Z = z - 7, X1 = x * cy + Z * sy, Z1 = -x * sy + Z * cy;
      const near = Z1 * cp + y * sp, s = (S * D) / (D - near);
      return { x: W / 2 + X1 * s, y: H * 0.47 - (y * cp - Z1 * sp) * s, s, d: near };
    };
    let idx, ph, k, j, at, df, from, lines, owner, ball, flash, alpha;
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const ARO = [HOOP[0], HOOP[2]];
    const guard = (a) => { const d = dist(a, ARO) || 1, g = Math.min(1.45, d * 0.6); return [a[0] - ((a[0] - ARO[0]) / d) * g, a[1] - ((a[1] - ARO[1]) / d) * g]; };
    const load = (i) => {
      idx = i % JUGADAS.length; j = JUGADAS[idx]; ph = -1; k = 0; owner = 1; lines = []; flash = 0; alpha = 0;
      at = {}; df = {}; for (let n = 1; n <= 5; n++) { at[n] = [...j.pos[n]]; df[n] = guard(at[n]); }
      from = { ...j.pos }; ball = [at[1][0] + 0.7, 0.4, at[1][1]];
    };
    load(Math.floor(Math.random() * JUGADAS.length));
    // ph: -1 aparece · 0..n-1 pasos · n tiro · n+1 celebra y se borra
    const step = (dt) => {
      const n = j.pasos.length;
      t0 += dt; flash *= Math.exp(-dt * 2.2);
      if (!held) { yaw += vyaw * dt; vyaw *= Math.exp(-dt * 2.5); yaw += (Math.sin(t0 * 0.28) * 0.25 - 0.04 - yaw) * dt * 0.7; }
      k += dt / (ph === -1 ? 0.7 : ph < n ? T_PASO : ph === n ? T_TIRO : 1.5);
      if (ph === -1) alpha = Math.min(1, k);
      if (ph === n + 1) alpha = clamp((1 - k) * 3, 0, 1);
      const s = ph >= 0 && ph < n ? j.pasos[ph] : null;
      if (s) {
        const e = ease(k * 1.12);
        Object.entries(s.m).forEach(([q, to]) => { at[q] = [mix(from[q][0], to[0], e), mix(from[q][1], to[1], e)]; });
        lines.forEach((l) => { if (l.ph === ph) l.k = l.pase ? clamp((k - 0.3) / 0.45, 0, 1) : e; });
      }
      const f = 1 - Math.exp(-dt * 3.4);
      for (let q = 1; q <= 5; q++) { const g = guard(at[q]); df[q][0] += (g[0] - df[q][0]) * f; df[q][1] += (g[1] - df[q][1]) * f; }
      // Balón
      if (s && s.pase && k > 0.3 && k < 0.75) {
        const u = (k - 0.3) / 0.45, a = at[s.pase[0]], b = at[s.pase[1]];
        ball = [mix(a[0], b[0], u), 1.1 + Math.sin(u * Math.PI) * 1.1, mix(a[1], b[1], u)]; owner = s.pase[1];
      } else if (ph === n) {
        const a = at[j.tira], u = Math.min(1, k);
        ball = [mix(a[0], HOOP[0], u), mix(1.6, HOOP[1], u) + Math.sin(u * Math.PI) * (1.6 + dist(a, ARO) * 0.28), mix(a[1], HOOP[2], u)];
      } else if (ph === n + 1) ball = [HOOP[0], Math.max(0.34, HOOP[1] - 16 * k * k), HOOP[2] + k * 1.2];
      else {
        const a = at[owner], h = [a[0] + (a[0] > 0 ? 0.85 : -0.85), 0.34 + 0.85 * Math.abs(Math.sin(t0 * 6)), a[1] + 0.4], g = 1 - Math.exp(-dt * 22);
        ball = ball.map((b, i) => b + (h[i] - b) * g);
      }
      if (k < 1) return;
      k = 0; ph++;
      if (ph <= n) from = Object.fromEntries(Object.entries(at).map(([q, a]) => [q, [...a]]));
      if (ph < n) {
        const q = j.pasos[ph];
        Object.entries(q.m).forEach(([a, to]) => lines.push({ ph, k: 0, a: from[a], b: to, bota: +a === owner && !q.pase, pant: q.pant === +a }));
        if (q.pase) lines.push({ ph, k: 0, a: from[q.pase[0]], b: q.m[q.pase[1]] || from[q.pase[1]], pase: true });
      }
      if (ph === n + 1) { flash = 1; alSumar(1); }
      if (ph === n + 2) load(idx + 1);
    };
    const draw = (v) => {
      const { ctx, ink } = v; W = v.W; H = v.H;
      cy = Math.cos(yaw); sy = Math.sin(yaw);
      // Los puntos son [x, z, altura]
      const path = (pts, close) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[2] || 0, p[1]); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); if (close) ctx.closePath(); };
      const fill = (pts, style) => { path(pts, true); ctx.fillStyle = style; ctx.fill(); };
      const line = (pts, a = 0.42, lw = 2, close) => { path(pts, close); ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${ink},${a})`; ctx.stroke(); };
      const arc = (x, z, r, a, b, h = 0) => Array.from({ length: 41 }, (_, i) => { const t = a + ((b - a) * i) / 40; return [x + r * Math.cos(t), z + r * Math.sin(t), h]; });
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      // Duela
      const court = [[-7.5, 0], [7.5, 0], [7.5, 14], [-7.5, 14]];
      fill(court, `rgba(${ink},${v.dark ? 0.045 : 0.035})`);
      for (let i = 1; i < 15; i++) line([[-7.5 + i, 0], [-7.5 + i, 14]], 0.045, 1);
      fill([[-2.45, 0], [2.45, 0], [2.45, 5.8], [-2.45, 5.8]], `rgba(${ink},${0.07 + flash * 0.22})`);
      line(court, 0.7, 2.5, true);
      line([[-2.45, 0], [-2.45, 5.8], [2.45, 5.8], [2.45, 0]]);
      line(arc(0, 5.8, 1.8, 0, Math.PI));
      const a3 = Math.acos(6.6 / 6.75);
      line([[6.6, 0], ...arc(0, 1.575, 6.75, a3, Math.PI - a3), [-6.6, 0]], 0.5, 2.2);
      line(arc(0, 1.575, 1.25, 0, Math.PI), 0.3);
      line(arc(0, 14, 1.8, 0, TAU));
      // Logo pintado al centro de la cancha
      const o = P(0, 0, 14), xa = P(0.9, 0, 14), xb = P(-0.9, 0, 14), za = P(0, 0, 14.9), zb = P(0, 0, 13.1);
      ctx.save(); ctx.transform((xa.x - xb.x) / 180, (xa.y - xb.y) / 180, (za.x - zb.x) / 180, (za.y - zb.y) / 180, o.x, o.y);
      diamante(ctx, 172); ctx.restore();

      // Trazos de la jugada
      ctx.globalAlpha = alpha;
      lines.forEach((l) => {
        const L = dist(l.a, l.b); if (l.k <= 0.02 || L < 0.3) return;
        const ux = (l.b[0] - l.a[0]) / L, uz = (l.b[1] - l.a[1]) / L, end = l.k * L, pts = [], now = l.ph === ph;
        for (let i = 0; i <= 40; i++) {
          const d = (end * i) / 40, wv = l.bota ? Math.sin(d * 5.2) * 0.2 * Math.min(1, (L - d) * 1.5) : 0;
          pts.push([l.a[0] + ux * d - uz * wv, l.a[1] + uz * d + ux * wv]);
        }
        if (l.pase) ctx.setLineDash([7, 8]);
        line(pts, now || ph > j.pasos.length ? 0.95 : 0.5, 3); ctx.setLineDash([]);
        const e = pts[40];
        if (l.pant && l.k > 0.9) line([[e[0] - uz * 0.95, e[1] + ux * 0.95], [e[0] + uz * 0.95, e[1] - ux * 0.95]], 0.9, 4);
        else if (now) line([[e[0] - ux * 0.55 - uz * 0.35, e[1] - uz * 0.55 + ux * 0.35], e, [e[0] - ux * 0.55 + uz * 0.35, e[1] - uz * 0.55 - ux * 0.35]], 0.95, 3);
      });
      // Defensa: equis
      for (let q = 1; q <= 5; q++) { const [x, z] = df[q], e = 0.46; line([[x - e, z - e], [x + e, z + e]], 0.55, 4); line([[x + e, z - e], [x - e, z + e]], 0.55, 4); }
      ctx.globalAlpha = 1;

      // Canasta
      line([[0, -0.9, 0], [0, -0.9, 3.4], [0, 1.2, 3.3]], 0.35, 5);
      const board = [[-0.9, 1.2, 2.9], [0.9, 1.2, 2.9], [0.9, 1.2, 3.95], [-0.9, 1.2, 3.95]];
      fill(board, v.dark ? 'rgba(20,20,20,.9)' : 'rgba(245,245,245,.92)');
      if (flash > 0.02) fill(board, `rgba(${ink},${flash * 0.5})`);
      line(board, 0.95, 3, true);
      line([[-0.3, 1.2, 3.05], [0.3, 1.2, 3.05], [0.3, 1.2, 3.5], [-0.3, 1.2, 3.5]], 0.7, 1.5, true);
      const drop = 0.62 + flash * 0.25 * Math.sin(t0 * 22), rim = (r, a, h) => [r * Math.cos(a), 1.6 + r * Math.sin(a), h];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; [0.31, -0.31].forEach((q) => line([rim(0.42, a, 3.05), rim(0.25, a + q, 3.05 - drop)], 0.6, 1)); }
      line(arc(0, 1.6, 0.42, 0, TAU, 3.05), 1, 3.5, true);

      // Jugadores (fichas) y balón, del más lejano al más cercano
      const things = [1, 2, 3, 4, 5].map((q) => ({ q, d: P(at[q][0], 0, at[q][1]).d }));
      things.push({ q: 0, d: P(ball[0], 0, ball[2]).d + (ph >= j.pasos.length ? 9 : 0.4) });
      ctx.globalAlpha = alpha;
      things.sort((a, b) => a.d - b.d).forEach(({ q }) => {
        if (!q) {
          const g = P(ball[0], 0, ball[2]), b = P(...ball), r = 0.36 * b.s;
          ctx.beginPath(); ctx.ellipse(g.x, g.y, r, r * sp, 0, 0, TAU); ctx.fillStyle = `rgba(0,0,0,${v.dark ? 0.55 : 0.25})`; ctx.fill();
          pintarBalon(ctx, b.x, b.y, r, girar(RECTO, 1, 0.4, 0, t0 * 7), v.dark ? PIEL.claro : PIEL.negro, v.dark ? '#000' : '#fff');
          return;
        }
        const [x, z] = at[q], lo = P(x, 0, z), hi = P(x, 0.42, z), r = 0.8 * hi.s;
        if (q === owner && ph <= j.pasos.length) {
          const pu = (t0 * 1.1) % 1, R = r * (1.1 + pu * 0.8);
          ctx.beginPath(); ctx.ellipse(lo.x, lo.y, R, R * sp, 0, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${ink},${0.6 * (1 - pu)})`; ctx.stroke();
        }
        ctx.fillStyle = v.dark ? '#7d7d7d' : '#5a5a5a';
        ctx.beginPath(); ctx.ellipse(lo.x, lo.y, r, r * sp, 0, 0, Math.PI); ctx.ellipse(hi.x, hi.y, r, r * sp, 0, Math.PI, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hi.x, hi.y, r, r * sp, 0, 0, TAU); ctx.fillStyle = v.dark ? '#fff' : '#0a0a0a'; ctx.fill();
        ctx.save(); ctx.translate(hi.x, hi.y); ctx.scale(1, sp + 0.1); ctx.font = `${r * 1.15}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = v.dark ? '#000' : '#fff'; ctx.fillText(q, 0, r * 0.06); ctx.restore();
      });
      ctx.font = `${clamp(W * 0.046, 20, 32)}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = `rgb(${ink})`;
      ctx.fillText(j.n, W / 2, H * 0.07 + 8);
      ctx.globalAlpha = 1;
    };
    const v = montar(canvas, { step, draw, previo: 4.2, size: (q) => { S = Math.min(q.W / 21.2, q.H / 17); } });
    const siguiente = () => load(idx + 1);
    if (!reduce) {
      arrastrar(canvas, (dx, dy, dt) => { held = true; yaw += dx * 0.0065; vyaw = mix(vyaw, (dx * 0.0065) / dt, 0.4); },
        (frenado) => { held = false; vyaw = frenado ? 0 : clamp(vyaw, -5, 5); }, siguiente);
    }
    v.iniciar();
    return { accion: siguiente };
  };

  /* ==========================================================================
     MARCADOR — tablero de luces
     ========================================================================== */
  const LETRAS = {
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
    E: '11111 10000 10000 11110 10000 10000 11111', I: '01110 00100 00100 00100 00100 00100 01110', L: '10000 10000 10000 10000 10000 10000 11111',
    N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
    R: '11110 10001 10001 11110 10100 10010 10001', T: '11111 00100 00100 00100 00100 00100 00100', '+': '00000 00100 00100 11111 00100 00100 00000',
    0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
    3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
  };
  Object.keys(LETRAS).forEach((k) => { LETRAS[k] = LETRAS[k].split(' '); });

  const marcador = (canvas, { alSumar }) => {
    const C = 64, F = 60, N = C * F, HOOP = { x: 53, y: 41 }, NIVELES = 14;
    const want = new Float32Array(N), lit = new Float32Array(N), art = new Float32Array(N);
    let cell = 8, ox = 0, oy = 0, t = 0, st = 'logo', clock = 8, limit = 3, bx = 11, by = 50, bv = 0, from = null, late = false, tx = 0, ty = 0;
    const waves = [], ptr = { x: -99, y: -99, on: 0, dentro: false }, aim = { x: 0, y: 0 };
    const leerLogo = () => {
      const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const q = c.getContext('2d');
      q.imageSmoothingQuality = 'high'; q.drawImage(logo, 0, 0, s, s); const d = q.getImageData(0, 0, s, s).data;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const dd = Math.abs(x - s * 0.498 + 0.5) + Math.abs(y - s * 0.502 + 0.5);
        if (y > 1 && y < F + 2) art[(y - 2) * C + x] = dd < s * 0.44 ? clamp((d[(y * s + x) * 4] / 255 - 0.2) * 2.6, 0, 1) : 0;
      }
    };
    if (logo.complete && logo.naturalWidth) leerLogo(); else logo.addEventListener('load', leerLogo, { once: true });

    const set = (x, y, b) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < C && y < F) { const i = y * C + x; if (b > want[i]) want[i] = b; } };
    const word = (s, x, y, k, b) => [...s].forEach((c, n) => (LETRAS[c] || []).forEach((row, r) => [...row].forEach((p, q) => {
      if (p === '1') for (let i = 0; i < k; i++) for (let l = 0; l < k; l++) set(x + (n * 6 + q) * k + i, y + r * k + l, b);
    })));
    const left = (s, k) => Math.round((C - (s.length * 6 - 1) * k) / 2);
    const go = (s) => { st = s; t = 0; };
    const possession = () => { clock = 8; limit = Math.random() < 0.5 ? 0.6 : 2 + Math.random() * 3; bx = 11; by = 38; bv = 0; go('juego'); };
    const shoot = () => {
      if (st === 'logo' || st === 'triple') possession();
      else if (st === 'juego') { from = { x: bx, y: by }; late = clock < 1; go('tiro'); }
    };
    const step = (dt) => {
      t += dt;
      if (st === 'logo' && t > 2.4) possession();
      if (st === 'juego') {
        clock = Math.max(0, clock - dt * 1.25); bv += 130 * dt; by += bv * dt;
        if (by > 52) { by = 52; bv = -62; }
        if (clock <= limit) shoot();
      }
      if (st === 'tiro') {
        clock = Math.max(0, clock - dt * 0.5); const u = t / 1.15;
        bx = mix(from.x, HOOP.x, u); by = mix(from.y, HOOP.y, u) - Math.sin(u * Math.PI) * 33;
        if (u >= 1) { waves.push({ x: HOOP.x, y: HOOP.y, r: 0, k: 1 }); alSumar(3); go('entra'); }
      }
      if (st === 'entra') { by += 34 * dt; if (t > 0.4) { waves.push({ x: C / 2, y: F / 2, r: 0, k: 0.7 }); go('triple'); } }
      if (st === 'triple' && t > 2.3) go('logo');
      for (let i = waves.length - 1; i >= 0; i--) { waves[i].r += dt * 52; if (waves[i].r > 95) waves.splice(i, 1); }
      ptr.on += ((ptr.dentro ? 1 : 0) - ptr.on) * dt * 8;
      tx += (aim.x - tx) * dt * 6; ty += (aim.y - ty) * dt * 6;
    };
    // Decide qué focos deben prender en este instante
    const compose = () => {
      want.fill(0);
      if (st === 'logo') {
        const sw = t * 90 - 20;
        for (let i = 0; i < N; i++) if (art[i]) { const d = (i % C) + Math.floor(i / C); if (d < sw) want[i] = art[i] * (0.8 + 0.35 * Math.exp(-((sw * 0.7 - d) ** 2) / 60)); }
        return;
      }
      if (st === 'triple') {
        const on = Math.floor(t * 7) % 2 === 0 || t > 0.9, s = late ? 'BOCINA' : 'TRIPLE';
        word('+3', left('+3', 4), 9 + Math.round(18 * Math.max(0, 1 - t * 5) ** 2), 4, on ? 1 : 0.25);
        word(s.slice(0, Math.floor(clamp((t - 0.25) * 16, 0, 6))), left(s, 1), 45, 1, 0.95);
        for (let x = 8; x < 56; x++) if (x < 8 + (t - 0.4) * 80) { set(x, 41, 0.35); set(x, 55, 0.35); }
        return;
      }
      const dim = st === 'tiro' ? 0.45 : 0.9;
      word('CALCETON', left('CALCETON', 1), 4, 1, 0.8); set(47, 2, 0.8); set(48, 1, 0.8);   // con acento en la Ó
      for (let x = 3; x < C - 3; x++) { set(x, 13, 0.2); set(x, 57, 0.4); }
      const a = String(Math.floor(clock)), b = String(Math.floor((clock * 10) % 10)), alert = clock < 3 && st === 'juego' && Math.floor(t * 8) % 2 ? 0.45 : dim;
      word(a, 12, 17, 3, alert); word(b, 37, 17, 3, alert); for (let i = 0; i < 3; i++) for (let l = 0; l < 3; l++) set(30 + i, 35 + l, alert);
      // Canasta de perfil
      for (let y = 30; y < 44; y++) { set(60, y, 0.95); set(61, y, 0.95); }
      for (let x = HOOP.x - 6; x < 60; x++) set(x, HOOP.y, 1);
      const sw = st === 'entra' ? Math.sin(t * 26) * 1.5 : 0;
      for (let y = 1; y < 9; y++) for (let q = 0; q <= 12; q += 3) set(HOOP.x + (q - 6) * (1 - y * 0.055) + (sw * y) / 8 + (y % 2), HOOP.y + y, 0.5);
      // Balón
      const cx = Math.round(bx), cy = Math.round(by), an = t * 7, co = Math.cos(an), si = Math.sin(an);
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const X = cx + x, Y = cy + y;
        if (Math.hypot(x, y) > 4.3 || X < 0 || Y < 0 || X >= C || Y >= F) continue;
        want[Y * C + X] = Math.abs(x * co + y * si) < 0.6 || Math.abs(y * co - x * si) < 0.6 ? 0.12 : 1;
      }
    };
    const draw = (v) => {
      const { ctx, W, H } = v;
      compose();
      ctx.save();
      // Inclinación leve hacia el cursor
      ctx.translate(W / 2, H / 2); ctx.transform(1, ty * 0.018, tx * -0.018, 1, tx * 6, ty * 5); ctx.translate(-W / 2, -H / 2);
      const pw = C * cell, ph = F * cell, pad = cell * 1.4;
      ctx.fillStyle = `rgba(${v.ink},.3)`; [0.2, 0.8].forEach((k) => ctx.fillRect(ox + pw * k - 1.5, -20, 3, oy - pad + 20));
      ctx.beginPath(); ctx.roundRect(ox - pad, oy - pad, pw + pad * 2, ph + pad * 2, 14); ctx.fillStyle = '#0a0a0a'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = v.dark ? '#4a4a4a' : '#000'; ctx.stroke();
      const bins = Array.from({ length: NIVELES }, () => []);
      for (let i = 0; i < N; i++) {
        const x = i % C, y = (i / C) | 0; let b = want[i];
        for (const w of waves) { const d = Math.hypot(x - w.x, y - w.y) - w.r; if (d < 1.5 && d > -9) b = Math.max(b, w.k * (1 + d / 9) * (1 - w.r / 95)); }
        if (ptr.on > 0.02) { const d = (x - ptr.x) ** 2 + (y - ptr.y) ** 2; if (d < 90) b += ptr.on * 0.42 * Math.exp(-d / 22); }
        // Prenden rápido y se apagan lento: así dejan estela
        lit[i] = reduce ? b : lit[i] + (b - lit[i]) * (b > lit[i] ? 0.62 : 0.22);
        bins[clamp(Math.round(lit[i] * (NIVELES - 1)), 0, NIVELES - 1)].push(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell);
      }
      bins.forEach((p, l) => {
        if (!p.length) return;
        const q = l / (NIVELES - 1), r = cell * (0.27 + 0.14 * q), c = Math.round(30 + 225 * q);
        if (q > 0.7) { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.rect(p[i] - cell * 0.75, p[i + 1] - cell * 0.75, cell * 1.5, cell * 1.5); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); }
        ctx.beginPath(); for (let i = 0; i < p.length; i += 2) { ctx.moveTo(p[i] + r, p[i + 1]); ctx.arc(p[i], p[i + 1], r, 0, TAU); }
        ctx.fillStyle = `rgb(${c},${c},${c})`; ctx.fill();
      });
      ctx.restore();
    };
    const v = montar(canvas, { step, draw, previo: 2, size: ({ W, H }) => {
      const top = 26, bot = 74;
      cell = Math.min((W - 28) / (C + 3), (H - top - bot) / (F + 3));
      ox = (W - C * cell) / 2; oy = top + cell * 1.4 + Math.max(0, (H - top - bot - (F + 3) * cell) / 2);
    } });
    if (!reduce) {
      const loc = (e) => { const p = punto(canvas, e); return { x: (p.x - ox) / cell, y: (p.y - oy) / cell, p }; };
      canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const q = loc(e); ptr.x = q.x; ptr.y = q.y; ptr.dentro = true; aim.x = (q.p.x / v.W) * 2 - 1; aim.y = (q.p.y / v.H) * 2 - 1; });
      canvas.addEventListener('pointerleave', () => { ptr.dentro = false; aim.x = aim.y = 0; });
      canvas.addEventListener('click', (e) => { const q = loc(e); waves.push({ x: q.x, y: q.y, r: 0, k: 0.55 }); shoot(); });
    }
    v.iniciar();
    return { accion: shoot };
  };

  /* ==========================================================================
     LLUVIA — balones que caen, rebotan en el logo y llenan la jaula
     ========================================================================== */
  const lluvia = (canvas, { alSumar }) => {
    const MAX = 24, G = 1500, Q = Math.SQRT1_2;
    let W = 0, H = 0, L = 0, Rr = 0, FL = 0, u = 30, next = 0.4, queue = 6, open = 0, opening = 0, full = 0, hold = null, n = 0, pulse = 0;
    let balls = [];
    const dia = { x: 0, y: 0, r: 100, a: 0, w: 0 }, ptr = { x: -999, y: -999, vx: 0, vy: 0, on: false };
    const drop = (x) => {
      const r = u * (0.72 + Math.random() * 0.62);
      balls.push({ x: x === undefined ? dia.x + (Math.random() - 0.5) * dia.r * 1.7 : clamp(x, L + r, Rr - r), y: -r * 1.2, vx: (Math.random() - 0.5) * 120, vy: 60, r, m: azar(), w: (Math.random() - 0.5) * 6, piel: ['claro', 'claro', 'gris', 'negro'][n++ % 4] });
      alSumar(1);
    };
    // Choque contra una superficie con normal (nx, ny); regresa la fuerza del golpe
    const wall = (b, nx, ny, pen, e = 0.56) => {
      b.x += nx * pen; b.y += ny * pen;
      const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
      const j = vn < -60 ? 1 + e : 1; b.vx -= j * vn * nx; b.vy -= j * vn * ny;
      // Fricción: la superficie hace rodar el balón
      const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty; b.w += (-vt / b.r - b.w) * 0.12; b.vx -= tx * vt * 0.003; b.vy -= ty * vt * 0.003;
      return -vn;
    };
    const contraLogo = (a, c1, s1, h) => {
      const ex = a.x - dia.x, ey = a.y - dia.y;
      if (ex * ex + ey * ey > (dia.r + a.r) ** 2) return;
      const lx = ex * c1 + ey * s1, ly = -ex * s1 + ey * c1;
      let nx = lx - clamp(lx, -h, h), ny = ly - clamp(ly, -h, h), d = Math.hypot(nx, ny);
      if (d >= a.r) return;
      if (d < 1e-3) { d = 0; if (h - Math.abs(lx) < h - Math.abs(ly)) { nx = Math.sign(lx); ny = 0; } else { nx = 0; ny = Math.sign(ly); } } else { nx /= d; ny /= d; }
      const wx = nx * c1 - ny * s1, wy = nx * s1 + ny * c1, hit = wall(a, wx, wy, a.r - d, 0.62);
      if (hit < 40) return;
      const px = a.x - wx * a.r - dia.x, py = a.y - wy * a.r - dia.y;
      dia.w = clamp(dia.w - (((px * wy - py * wx) * hit * a.r * a.r) / dia.r ** 4) * 1.6, -5, 5);
      pulse = Math.max(pulse, Math.min(1, hit / 700));
    };
    const step = (dt) => {
      pulse *= Math.exp(-dt * 5);
      if (!opening) {
        next -= dt;
        if (balls.length < MAX && next <= 0) { drop(); if (queue) queue--; next = queue ? 0.14 : 0.85; }
        if (balls.length >= MAX) { full += dt; if (full > 3) abrir(); }
      } else { opening = Math.max(0, opening - dt); if (!opening) next = 0.5; }
      open += ((opening > 0.35 ? 1 : 0) - open) * (1 - Math.exp(-dt * 9));
      // El logo cuelga y se balancea con los golpes
      dia.w += (-dia.a * 34 - dia.w * 1.5) * dt; dia.a += dia.w * dt;
      const ca = Math.cos(dia.a), sa = Math.sin(dia.a), h = dia.r * Q, c1 = (ca - sa) * Q, s1 = (sa + ca) * Q;
      balls.forEach((b) => {
        if (b === hold) { b.vx = (ptr.x - b.x) * 16; b.vy = (ptr.y - b.y) * 16; } else b.vy += G * (H / 684) * dt;
        const sp = Math.hypot(b.vx, b.vy); if (sp > 2200) { b.vx *= 2200 / sp; b.vy *= 2200 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.m = girar(b.m, 0, 0, b.w, dt);
        if (!ptr.on || hold) return;
        // El cursor empuja los balones
        const dx = b.x - ptr.x, dy = b.y - ptr.y, d = Math.hypot(dx, dy) || 1, min = b.r + u * 0.7;
        if (d < min) { const f = (min - d) * 340 * dt; b.vx += (dx / d) * f + ptr.vx * 0.05; b.vy += (dy / d) * f + ptr.vy * 0.05; }
      });
      for (let it = 0; it < 3; it++) balls.forEach((a, i) => {
        for (let k = i + 1; k < balls.length; k++) {
          const b = balls[k], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= min * min || !d2) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ma = a === hold ? 0 : 1 / (a.r * a.r), mb = b === hold ? 0 : 1 / (b.r * b.r), im = ma + mb, pen = ((min - d) * 0.6) / im;
          a.x -= nx * pen * ma; a.y -= ny * pen * ma; b.x += nx * pen * mb; b.y += ny * pen * mb;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) { const j = (-(vn < -70 ? 1.5 : 1) * vn) / im; a.vx -= nx * j * ma; a.vy -= ny * j * ma; b.vx += nx * j * mb; b.vy += ny * j * mb; }
        }
        if (a.x < L + a.r) wall(a, 1, 0, L + a.r - a.x);
        if (a.x > Rr - a.r) wall(a, -1, 0, a.x - Rr + a.r);
        if (open < 0.3 && a.y > FL - a.r && a.y < FL + a.r) wall(a, 0, -1, a.y - FL + a.r);
        contraLogo(a, c1, s1, h);
      });
      balls = balls.filter((b) => b.y < H + b.r * 2);
      ptr.vx *= 0.9; ptr.vy *= 0.9;
    };
    const abrir = () => { opening = 2.2; full = 0; queue = 0; };
    const draw = (v) => {
      const { ctx, ink } = v;
      ctx.lineCap = 'round';
      // Cuerdas del logo
      ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${ink},.35)`;
      ctx.beginPath(); ctx.moveTo(dia.x - dia.r * 0.35, -4); ctx.lineTo(dia.x + Math.sin(dia.a) * dia.r, dia.y - Math.cos(dia.a) * dia.r); ctx.lineTo(dia.x + dia.r * 0.35, -4); ctx.stroke();
      // Jaula y compuerta
      const y0 = H * 0.36, fade = ctx.createLinearGradient(0, y0, 0, y0 + H * 0.22); fade.addColorStop(0, `rgba(${ink},0)`); fade.addColorStop(1, `rgba(${ink},.8)`);
      ctx.lineWidth = 3; ctx.strokeStyle = fade;
      [L - 2, Rr + 2].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, FL + 2); ctx.stroke(); });
      const half = (Rr - L) / 2 + 2, an = open * 1.35;
      ctx.strokeStyle = `rgba(${ink},.9)`;
      [[L - 2, 1], [Rr + 2, -1]].forEach(([x, s]) => { ctx.beginPath(); ctx.moveTo(x, FL + 2); ctx.lineTo(x + s * half * Math.cos(an), FL + 2 + half * Math.sin(an)); ctx.stroke(); });
      ctx.save(); ctx.translate(dia.x, dia.y); ctx.rotate(dia.a); ctx.scale(1 + pulse * 0.025, 1 + pulse * 0.025);
      diamante(ctx, dia.r);
      if (v.dark) { rombo(ctx, dia.r); ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.5})`; ctx.stroke(); }
      ctx.restore();
      balls.forEach((b) => pintarBalon(ctx, b.x, b.y, b.r, b.m, PIEL[b.piel], v.dark ? (b.piel === 'negro' ? 'rgba(255,255,255,.55)' : null) : (b.piel === 'claro' ? 'rgba(0,0,0,.5)' : null)));
      // Los balones se desvanecen al caer por la compuerta
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      const g = ctx.createLinearGradient(0, FL + 14, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
      ctx.fillStyle = g; ctx.fillRect(0, FL + 14, W, H - FL); ctx.restore();
    };
    const v = montar(canvas, { step, draw, previo: 15, size: (q) => {
      const kx = W ? q.W / W : 1, ky = H ? q.H / H : 1; W = q.W; H = q.H;
      L = W * 0.07; Rr = W * 0.93; FL = H * 0.85; u = Math.sqrt((Rr - L) * H) * 0.062;
      dia.x = W / 2; dia.y = H * 0.33; dia.r = Math.min(W * 0.25, H * 0.21);
      balls.forEach((b) => { b.x *= kx; b.y *= ky; });
    } });
    const soltar = () => {
      if (opening) return;
      if (balls.length >= MAX) { abrir(); return; }
      queue = Math.min(6, MAX - balls.length); next = 0;
    };
    if (!reduce) {
      let last = null, solto = false;
      const hit = (p) => balls.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r * 1.1);
      canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse') return;
        const p = punto(canvas, e); ptr.x = p.x; ptr.y = p.y; hold = hit(p) || null;
        if (hold) { canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const p = punto(canvas, e);
        if (last) { const dt = Math.max(8, p.t - last.t) / 1000; ptr.vx = clamp((p.x - last.x) / dt, -900, 900); ptr.vy = clamp((p.y - last.y) / dt, -900, 900); }
        last = p; ptr.x = p.x; ptr.y = p.y; ptr.on = true; if (!hold) canvas.style.cursor = hit(p) ? 'grab' : 'pointer';
      });
      const up = () => { if (hold) { hold = null; solto = true; canvas.style.cursor = 'grab'; } };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('pointerleave', () => { ptr.on = false; last = null; });
      canvas.addEventListener('click', (e) => { if (solto) { solto = false; return; } if (balls.length < MAX && !opening) drop(punto(canvas, e).x); });
    }
    v.iniciar();
    return { accion: soltar };
  };

  /* ==========================================================================
     Catálogo y sorteo
     ========================================================================== */
  const ESCENAS = {
    canasta: { boton: 'Tirar', uno: 'canasta', varios: 'canastas', texto: 'Canasta con el logo de Calcetón: un balón bota, tira y encesta',
      armar: (c, o) => ({ accion: window.montarCanasta(c, { logo: 'assets/img/logo-calceton.webp', alAnotar: () => o.alSumar(1) }).tirar }) },
    balon: { boton: 'Girar', uno: 'vuelta', varios: 'vueltas', texto: 'Balón de basketball gigante con el logo de Calcetón girando', armar: balon },
    pizarra: { boton: 'Otra jugada', uno: 'jugada', varios: 'jugadas', texto: 'Media cancha donde cinco jugadores ejecutan una jugada y encestan', armar: pizarra },
    marcador: { boton: 'Tirar', uno: 'punto', varios: 'puntos', texto: 'Marcador de luces con reloj de tiro y el logo de Calcetón', armar: marcador },
    lluvia: { boton: 'Soltar balones', uno: 'balón', varios: 'balones', texto: 'Balones de basketball que caen y rebotan sobre el logo de Calcetón', armar: lluvia },
  };

  // Baraja: saca una escena al azar y no repite hasta que salieron todas
  const sortear = () => {
    const pedida = new URLSearchParams(location.search).get('escena');
    if (pedida && Object.keys(ESCENAS).includes(pedida)) return pedida;
    const KEY = 'calceton-escenas';
    let mem = {};
    try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* sin almacenamiento */ }
    let quedan = Array.isArray(mem.quedan) ? mem.quedan.filter((n) => EN_SORTEO.includes(n)) : [];
    if (!quedan.length) quedan = EN_SORTEO.filter((n) => n !== mem.ultima || EN_SORTEO.length === 1);
    const elegida = quedan[Math.floor(Math.random() * quedan.length)];
    // Al empezar baraja nueva, la última que salió vuelve a entrar para más adelante
    const resto = (mem.quedan && mem.quedan.length ? quedan : EN_SORTEO).filter((n) => n !== elegida);
    try { localStorage.setItem(KEY, JSON.stringify({ ultima: elegida, quedan: resto })); } catch (e) { /* sin almacenamiento */ }
    return elegida;
  };

  window.montarEscena = (canvas, { alSumar }) => {
    const nombre = sortear(), { armar, boton, uno, varios, texto } = ESCENAS[nombre];
    logo.src = LOGO;
    canvas.setAttribute('aria-label', texto);
    return { nombre, boton, uno, varios, ...armar(canvas, { alSumar: reduce ? () => {} : alSumar }) };
  };
})();
