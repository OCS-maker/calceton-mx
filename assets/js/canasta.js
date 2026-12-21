/* ==========================================================================
   CALCETÓN — Canasta animada (balón + aro + red con física)
   Se dibuja en un <canvas>. No necesita librerías.

   Uso:  montarCanasta(canvas, { logo, camaraLenta, alAnotar, alCambiarRitmo })
   - Tocar o hacer clic en la canasta: tira.
   - Con mouse también puedes arrastrar el balón y lanzarlo.
   ========================================================================== */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const G = 7;            // gravedad (un poco más suave que la real, se ve mejor)
  const DT = 1 / 120;     // paso fijo de la simulación
  const R = 0.25;         // radio del aro
  const RIM_Y = 3.05;     // altura del aro
  const BALL = 0.13;      // radio del balón
  const FLOOR = 1.5;      // altura visual del piso
  const BOARD = { z: -0.38, w: 1.8, h: 1.07, y: 2.92 };
  const CAM = { y: 1.9, z: 4.5 };
  const HOME_Z = 1.15;    // desde dónde se tira
  const STRANDS = 12, LEVELS = 6;

  window.montarCanasta = (canvas, opts = {}) => {
    const ctx = canvas.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- Colores según el tema ---------- */
    let col = {};
    const readTheme = () => {
      const dark = document.documentElement.dataset.theme !== 'light';
      col = dark
        ? { ink: '255,255,255', hi: '#ffffff', mid: '#c9c9c9', lo: '#3a3a3a', seam: '#0b0b0b', pebble: '0,0,0', board: 'rgba(255,255,255,.045)' }
        : { ink: '0,0,0', hi: '#6a6a6a', mid: '#262626', lo: '#050505', seam: '#ffffff', pebble: '255,255,255', board: 'rgba(0,0,0,.035)' };
    };
    readTheme();
    new MutationObserver(() => { readTheme(); if (!running) draw(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const logo = new Image();
    if (opts.logo) { logo.onload = () => { if (!running) draw(); }; logo.src = opts.logo; }

    /* ---------- Cámara ---------- */
    let W = 0, H = 0, s0 = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s0 = Math.min(H / 2.75, W / 2.1) * (opts.zoom || 1);
      if (!running) draw();
    };
    const project = (x, y, z) => {
      const s = (s0 * CAM.z) / (CAM.z - z);
      return { x: W / 2 + x * s, y: H * 0.86 + (FLOOR - CAM.y) * s0 - (y - CAM.y) * s, s };
    };

    /* ---------- Balón ---------- */
    const ball = { x: -0.5, y: FLOOR + BALL, z: HOME_Z, vx: 0, vy: 2.9, vz: 0 };
    let home = -0.5;
    let rot = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    let spin = { x: 1.5, y: 0.6, z: 0.4 };
    let state = 'dribble';   // dribble · shot · back · held
    let bounces = 0, wantShot = false, scored = false, prevY = 0, squash = 0, flash = 0;
    const trail = [];

    const rotate = (dt) => {
      const w = Math.hypot(spin.x, spin.y, spin.z);
      if (w < 1e-4) return;
      const a = w * dt, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
      const x = spin.x / w, y = spin.y / w, z = spin.z / w;
      const m = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
      const r = rot;
      rot = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j]));
    };

    // Costuras y textura del balón como puntos sobre una esfera
    const seams = [];
    const ring = (fn) => seams.push(Array.from({ length: 49 }, (_, i) => fn((i / 48) * TAU)));
    ring((a) => [0, Math.cos(a), Math.sin(a)]);
    ring((a) => [Math.cos(a), 0, Math.sin(a)]);
    [-0.62, 0.62].forEach((k) => { const q = Math.sqrt(1 - k * k); ring((a) => [k, q * Math.cos(a), q * Math.sin(a)]); });
    const pebbles = Array.from({ length: 260 }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / 260, q = Math.sqrt(1 - y * y), a = i * 2.39996;
      return [q * Math.cos(a), y, q * Math.sin(a)];
    });
    const spinPt = (p) => [
      rot[0] * p[0] + rot[1] * p[1] + rot[2] * p[2],
      rot[3] * p[0] + rot[4] * p[1] + rot[5] * p[2],
      rot[6] * p[0] + rot[7] * p[1] + rot[8] * p[2],
    ];

    /* ---------- Red (puntos unidos por hilos) ---------- */
    const node = (i, j) => j * STRANDS + ((i + STRANDS) % STRANDS);
    const net = [], links = [];
    for (let j = 0; j <= LEVELS; j++) {
      const rad = R * (1 - 0.42 * Math.pow(j / LEVELS, 0.8));
      for (let i = 0; i < STRANDS; i++) {
        const a = ((i + (j % 2) / 2) / STRANDS) * TAU;
        const p = { x: rad * Math.cos(a), y: RIM_Y - j * 0.074, z: rad * Math.sin(a) };
        net.push({ ...p, px: p.x, py: p.y, pz: p.z, hx: p.x, hy: p.y, hz: p.z, fixed: j === 0 });
        if (j < LEVELS) {
          links.push([node(i, j), node(i, j + 1)]);
          links.push([node(i, j), node(i + (j % 2 ? 1 : -1), j + 1)]);
        }
      }
    }
    links.forEach((l) => { const a = net[l[0]], b = net[l[1]]; l.push(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); });

    const stepNet = () => {
      const near = Math.hypot(ball.x, ball.z) < R + BALL && ball.y < RIM_Y + BALL && ball.y > RIM_Y - 0.75;
      net.forEach((n) => {
        if (n.fixed) return;
        const vx = (n.x - n.px) * 0.975, vy = (n.y - n.py) * 0.975, vz = (n.z - n.pz) * 0.975;
        n.px = n.x; n.py = n.y; n.pz = n.z;
        n.x += vx + (n.hx - n.x) * 0.006;
        n.y += vy + (n.hy - n.y) * 0.006;
        n.z += vz + (n.hz - n.z) * 0.006;
        if (near) {
          const dx = n.x - ball.x, dy = n.y - ball.y, dz = n.z - ball.z;
          const d = Math.hypot(dx, dy, dz) || 1, min = BALL * 1.06;
          if (d < min) { const k = min / d; n.x = ball.x + dx * k; n.y = ball.y + dy * k - 0.0012; n.z = ball.z + dz * k; }
        }
      });
      for (let it = 0; it < 3; it++) {
        links.forEach(([i, j, len]) => {
          const a = net[i], b = net[j];
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
          const d = Math.hypot(dx, dy, dz) || 1, f = ((d - len) / d) * 0.5;
          if (!a.fixed) { a.x += dx * f; a.y += dy * f; a.z += dz * f; }
          if (!b.fixed) { b.x -= dx * f; b.y -= dy * f; b.z -= dz * f; }
        });
      }
    };

    /* ---------- Tiro ---------- */
    const idealShot = () => {
      const T = 1.16;
      return {
        vx: (0 - ball.x) / T,
        vy: (RIM_Y - ball.y + 0.5 * G * T * T) / T,
        vz: (0.01 - ball.z) / T,
      };
    };
    const shoot = (dx = 0, power = 1) => {
      const v = idealShot();
      const jitter = () => (Math.random() - 0.5) * 0.05;
      ball.vx = v.vx + dx + jitter();
      ball.vy = v.vy * power;
      ball.vz = v.vz * (0.4 + 0.6 * power) + jitter() * 0.6;
      spin = { x: 9, y: ball.vx * 1.5, z: 0 };   // efecto hacia atrás, como un tiro real
      state = 'shot'; scored = false; wantShot = false; bounces = 0; trail.length = 0;
    };

    const onFloor = () => {
      bounces++;
      squash = Math.min(1, Math.abs(ball.vy) / 5);
      if (state === 'shot') { state = 'back'; bounces = 1; home = (Math.random() * 0.9 + 0.12) * (home > 0 ? -1 : 1) * 0.8; }
      if (state === 'back') {
        // Los dos primeros botes regresan el balón a la posición de tiro
        const left = Math.max(1, 3 - bounces);
        ball.vy = bounces === 1 ? 3.7 : 3.1;
        const t = (2 * ball.vy) / G;
        ball.vx = (home - ball.x) / (t * left);
        ball.vz = (HOME_Z - ball.z) / (t * left);
        spin = { x: ball.vz * 5, y: 0.5, z: -ball.vx * 5 };
        if (bounces >= 3) { state = 'dribble'; bounces = 0; }
      }
      if (state === 'dribble') {
        ball.vx = 0; ball.vz = 0; ball.vy = 2.9;
        spin = { x: 2.4, y: 0.6, z: 0.4 };
        if (wantShot || bounces >= 4) shoot();
      }
    };

    const step = () => {
      stepNet();
      if (state === 'held') { rotate(DT); return; }
      prevY = ball.y;
      ball.vy -= G * DT;
      ball.x += ball.vx * DT; ball.y += ball.vy * DT; ball.z += ball.vz * DT;
      rotate(DT);
      squash *= 0.92; flash *= 0.985;

      if (state === 'shot') {
        // Choque con el aro: punto más cercano del círculo al balón
        const d = Math.hypot(ball.x, ball.z) || 1e-6;
        const cx = (ball.x / d) * R, cz = (ball.z / d) * R;
        const nx = ball.x - cx, ny = ball.y - RIM_Y, nz = ball.z - cz;
        const dist = Math.hypot(nx, ny, nz);
        if (dist < BALL + 0.008) {
          const ux = nx / dist, uy = ny / dist, uz = nz / dist;
          const push = BALL + 0.008 - dist;
          ball.x += ux * push; ball.y += uy * push; ball.z += uz * push;
          const vn = ball.vx * ux + ball.vy * uy + ball.vz * uz;
          if (vn < 0) { ball.vx -= 1.5 * vn * ux; ball.vy -= 1.5 * vn * uy; ball.vz -= 1.5 * vn * uz; }
        }
        // Tablero
        if (ball.z - BALL < BOARD.z && ball.vz < 0 && Math.abs(ball.x) < BOARD.w / 2 && ball.y > BOARD.y && ball.y < BOARD.y + BOARD.h) {
          ball.z = BOARD.z + BALL; ball.vz *= -0.6;
        }
        // La red frena el balón
        if (d < R && ball.y < RIM_Y && ball.y > RIM_Y - 0.42) { ball.vx *= 0.95; ball.vz *= 0.95; ball.vy *= 0.991; }
        if (!scored && d < R && prevY >= RIM_Y - 0.1 && ball.y < RIM_Y - 0.1) {
          scored = true; flash = 1;
          if (opts.alAnotar) opts.alAnotar();
        }
      }
      if (ball.y < FLOOR + BALL && ball.vy < 0) { ball.y = FLOOR + BALL; onFloor(); }
      if (Math.abs(ball.x) > 6 || ball.z < -4 || ball.z > 3.6) { ball.x = home; ball.z = HOME_Z; ball.y = 2.4; ball.vx = ball.vy = ball.vz = 0; state = 'dribble'; bounces = 0; }
    };

    /* ---------- Dibujo ---------- */
    const line = (pts, w, alpha) => {
      ctx.beginPath();
      pts.forEach((p, i) => { const q = project(...p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
      ctx.lineWidth = w; ctx.strokeStyle = `rgba(${col.ink},${alpha})`; ctx.stroke();
    };
    const arc = (cz, rad, from, to) => Array.from({ length: 41 }, (_, i) => {
      const a = from + ((to - from) * i) / 40;
      return [rad * Math.cos(a), FLOOR, cz + rad * Math.sin(a)];
    });

    const drawCourt = () => {
      line([[-3.4, FLOOR, -0.7], [3.4, FLOOR, -0.7]], 1.5, 0.22);
      line([[-0.72, FLOOR, -0.7], [-0.72, FLOOR, 1.15], [0.72, FLOOR, 1.15], [0.72, FLOOR, -0.7]], 1.5, 0.22);
      line(arc(1.15, 0.72, 0, Math.PI), 1.5, 0.22);
      line(arc(-0.1, 2.3, 0.02, Math.PI - 0.02), 1.5, 0.14);
    };

    const drawBoard = () => {
      const a = project(-BOARD.w / 2, BOARD.y + BOARD.h, BOARD.z), b = project(BOARD.w / 2, BOARD.y, BOARD.z);
      // Poste
      const p1 = project(-0.05, BOARD.y, BOARD.z - 0.3), p2 = project(0.05, FLOOR, BOARD.z - 0.3);
      ctx.fillStyle = `rgba(${col.ink},.12)`; ctx.fillRect(p1.x, p1.y - 4, p2.x - p1.x, p2.y - p1.y + 4);
      ctx.beginPath(); ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 10);
      ctx.fillStyle = col.board; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = `rgba(${col.ink},${0.75 + flash * 0.25})`; ctx.stroke();
      // Destello al anotar
      if (flash > 0.02) { ctx.fillStyle = `rgba(${col.ink},${flash * 0.22})`; ctx.fill(); }
      // Logo en el tablero (recortado en diamante)
      if (logo.complete && logo.naturalWidth) {
        const size = 0.86 * a.s, cx = (a.x + b.x) / 2, cy = a.y + (b.y - a.y) * 0.46;
        ctx.save(); ctx.beginPath();
        ctx.moveTo(cx, cy - size * 0.452); ctx.lineTo(cx + size * 0.45, cy); ctx.lineTo(cx, cy + size * 0.452); ctx.lineTo(cx - size * 0.45, cy); ctx.closePath();
        ctx.clip(); ctx.drawImage(logo, cx - size / 2, cy - size / 2, size, size); ctx.restore();
      }
      // Soporte del aro
      const m1 = project(-0.09, RIM_Y + 0.03, BOARD.z), m2 = project(0.09, RIM_Y - 0.07, BOARD.z);
      ctx.fillStyle = `rgb(${col.ink})`; ctx.fillRect(m1.x, m1.y, m2.x - m1.x, m2.y - m1.y);
    };

    const drawRim = (front) => {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (front ? 0 : Math.PI) + (i / 24) * Math.PI;
        const q = project(R * Math.cos(a), RIM_Y, R * Math.sin(a));
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      ctx.lineCap = 'round'; ctx.lineWidth = s0 * 0.026; ctx.strokeStyle = `rgba(${col.ink},${front ? 1 : 0.6})`; ctx.stroke();
    };

    const drawNet = (front) => {
      ctx.beginPath();
      links.forEach(([i, j]) => {
        const a = net[i], b = net[j];
        if ((a.z + b.z >= 0) !== front) return;
        const p = project(a.x, a.y, a.z), q = project(b.x, b.y, b.z);
        ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      });
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, s0 * 0.0085); ctx.strokeStyle = `rgba(${col.ink},${front ? 0.92 : 0.38})`; ctx.stroke();
    };

    const drawShadow = () => {
      const q = project(ball.x, FLOOR, ball.z), h = Math.min(1, (ball.y - FLOOR - BALL) / 1.8);
      const w = BALL * q.s * (0.9 + h * 0.7);
      ctx.beginPath(); ctx.ellipse(q.x, q.y, w, w * 0.16, 0, 0, TAU);
      ctx.fillStyle = `rgba(${col.ink},${0.26 * (1 - h)})`; ctx.fill();
    };

    const drawTrail = () => {
      for (let i = 1; i < trail.length; i++) {
        const a = project(...trail[i - 1]), b = project(...trail[i]), k = i / trail.length;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineCap = 'butt'; ctx.lineWidth = BALL * b.s * 1.1 * k; ctx.strokeStyle = `rgba(${col.ink},${0.16 * k})`; ctx.stroke();
      }
    };

    const drawBall = () => {
      const q = project(ball.x, ball.y, ball.z), r = BALL * q.s;
      const sq = state === 'held' ? 0 : squash * 0.16;
      ctx.save();
      ctx.translate(q.x, q.y + r * sq); ctx.scale(1 + sq, 1 - sq);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
      const g = ctx.createRadialGradient(-r * 0.38, -r * 0.45, r * 0.08, 0, 0, r * 1.05);
      g.addColorStop(0, col.hi); g.addColorStop(0.55, col.mid); g.addColorStop(1, col.lo);
      ctx.fillStyle = g; ctx.fill(); ctx.clip();
      ctx.fillStyle = `rgba(${col.pebble},.16)`;
      const ps = Math.max(1, r * 0.035);
      pebbles.forEach((p) => { const v = spinPt(p); if (v[2] > 0.12) ctx.fillRect(v[0] * r - ps / 2, -v[1] * r - ps / 2, ps, ps); });
      ctx.lineWidth = Math.max(1.2, r * 0.062); ctx.strokeStyle = col.seam; ctx.lineJoin = 'round';
      seams.forEach((pts) => {
        ctx.beginPath(); let pen = false;
        pts.forEach((p) => {
          const v = spinPt(p);
          if (v[2] < -0.02) { pen = false; return; }
          pen ? ctx.lineTo(v[0] * r, -v[1] * r) : ctx.moveTo(v[0] * r, -v[1] * r); pen = true;
        });
        ctx.stroke();
      });
      ctx.restore();
    };

    function draw() {
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      drawCourt(); drawShadow(); drawBoard();
      const inFront = ball.z > R + BALL * 0.6 && state !== 'held' ? true : state === 'held';
      drawRim(false); drawNet(false);
      if (inFront) { drawNet(true); drawRim(true); drawTrail(); drawBall(); }
      else { drawTrail(); drawBall(); drawNet(true); drawRim(true); }
    }

    /* ---------- Bucle: solo corre cuando la canasta está a la vista ---------- */
    let running = false, raf = 0, last = 0, acc = 0, slow = false, visible = false;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      let dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (opts.camaraLenta) {
        const s = state === 'shot' && !(ball.y < RIM_Y - 0.6) && ball.z < 0.62;
        if (s !== slow) { slow = s; if (opts.alCambiarRitmo) opts.alCambiarRitmo(s); }
        if (slow) dt *= 0.28;
      }
      acc += dt;
      while (acc >= DT) { step(); acc -= DT; }
      if (state === 'shot') { trail.push([ball.x, ball.y, ball.z]); if (trail.length > 26) trail.shift(); }
      else if (trail.length) trail.shift();
      draw();
    };
    const sync = () => {
      const on = visible && !document.hidden && !reduce;
      if (on && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!on && running) { running = false; cancelAnimationFrame(raf); }
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
    new ResizeObserver(resize).observe(canvas);
    resize();

    /* ---------- Interacción ---------- */
    if (!reduce) {
      let grab = null;
      const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const overBall = (p) => { const q = project(ball.x, ball.y, ball.z); return Math.hypot(p.x - q.x, p.y - q.y) < BALL * q.s * 1.7; };
      canvas.addEventListener('pointerdown', (e) => {
        const p = at(e);
        if (!fine || e.pointerType === 'touch' || !overBall(p) || state === 'shot') return;
        grab = [{ ...p, t: e.timeStamp }]; state = 'held'; spin = { x: 1, y: 2, z: 0 };
        canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
      });
      canvas.addEventListener('pointermove', (e) => {
        const p = at(e);
        if (!grab) { if (fine) canvas.style.cursor = overBall(p) ? 'grab' : 'pointer'; return; }
        const s = (s0 * CAM.z) / (CAM.z - ball.z);
        ball.x = (p.x - W / 2) / s;
        ball.y = Math.max(FLOOR + BALL, CAM.y + (H * 0.86 + (FLOOR - CAM.y) * s0 - p.y) / s);
        grab.push({ ...p, t: e.timeStamp }); if (grab.length > 6) grab.shift();
      });
      const release = (e) => {
        if (!grab) return;
        const a = grab[0], b = grab[grab.length - 1], dt = Math.max(16, b.t - a.t) / 1000;
        const vx = (b.x - a.x) / dt, up = (a.y - b.y) / dt;
        grab = null; canvas.dataset.dragged = '1'; canvas.style.cursor = 'grab';
        if (e.type === 'pointerup' && up > 350) {
          // Ayuda de puntería: solo cuenta qué tanto te desvías de la dirección ideal
          const v = idealShot(), err = Math.atan2(vx, up) - Math.atan2(v.vx, v.vy);
          shoot(Math.max(-1.2, Math.min(1.2, err * 1.1)), Math.max(0.9, Math.min(1.08, 0.94 + up / 22000)));
        } else { state = 'back'; bounces = 0; ball.vx = ball.vy = ball.vz = 0; }
      };
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', release);
      canvas.addEventListener('click', () => {
        if (canvas.dataset.dragged) { delete canvas.dataset.dragged; return; }
        if (state === 'dribble') shoot(); else wantShot = true;
      });
    }
    return { tirar: () => { if (reduce) return; if (state === 'dribble') shoot(); else wantShot = true; } };
  };
})();
