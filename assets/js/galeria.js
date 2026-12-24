(() => {
  'use strict';

  /* ==========================================================================
     📱 NÚMERO DE WHATSAPP
     Escribe el número con código de país, SIN "+", espacios ni guiones.
     Ejemplo México: 52 + 10 dígitos  →  '5215512345678' o '525512345678'
     Todos los botones de WhatsApp de esta página usan este número.
     ========================================================================== */
  const WHATSAPP_NUMBER = '525585696675';

  /* Tiempo (ms) entre fotos cuando el carrusel avanza solo al pasar el cursor */
  const AUTOPLAY_MS = 2000;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const waLink = (message) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  const openWhatsApp = (message) => window.open(waLink(message), '_blank', 'noopener');

  /* ---------- Entrada (la controla assets/js/olas.js) ---------- */
  document.addEventListener('calceton:listo', startCounters, { once: true });
  // Respaldo por si olas.js no carga: la página nunca se queda en la pantalla de carga
  setTimeout(() => document.body.classList.add('loaded'), 3000);

  /* ---------- Links genéricos de WhatsApp (data-wa-message) ---------- */
  $$('[data-wa-message]').forEach((a) => { a.href = waLink(a.dataset.waMessage); });

  /* ---------- Tema claro / oscuro ---------- */
  const root = document.documentElement;
  const themeToggle = $('#themeToggle');
  const syncThemeBtn = () => themeToggle.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));
  themeToggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('calceton-theme', next); } catch (e) { /* sin almacenamiento */ }
    syncThemeBtn();
  });
  syncThemeBtn();

  /* ---------- Header + barra de progreso ---------- */
  const header = $('#siteHeader');
  const progress = $('#scrollProgress');
  const progressBall = $('#progressBall');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 12);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? y / max : 0;
    const x = p * document.documentElement.clientWidth;
    progress.style.transform = `scaleX(${p})`;
    progressBall.style.transform = `translateX(${x - 9}px) rotate(${x * 6.4}deg)`; // rueda sin patinar (radio 9px)
    progressBall.style.visibility = x < 9 ? 'hidden' : 'visible'; // en el inicio quedaría cortado en la esquina
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Resalta el link del menú de la sección visible */
  const navLinks = $$('.main-nav a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((l) => l.classList.toggle('is-current', l.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((l) => { const s = $(l.getAttribute('href')); if (s) navIO.observe(s); });
  }

  /* ---------- Menú móvil ---------- */
  const hamburger = $('#hamburgerBtn');
  const mobileMenu = $('#mobileMenu');
  hamburger.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', String(open));
  });
  $$('a', mobileMenu).forEach((a) => a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- Contadores del hero ---------- */
  function startCounters() {
    $$('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count);
      const pre = el.dataset.prefix || '';
      const suf = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = pre + target + suf; return; }
      const t0 = performance.now();
      const dur = 1600;
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + Math.round(target * eased) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- Hero: una de las 5 interfaces al azar (assets/js/escenas.js) ---------- */
  const shotCount = $('#shotCount');
  const shotLabel = $('#shotLabel');
  let total = 0;
  const escena = window.montarEscena($('#canasta'), {
    alSumar: (n) => {
      total += n;
      shotCount.textContent = total;
      shotLabel.textContent = total === 1 ? escena.uno : escena.varios;
      shotCount.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' });
    },
  });
  shotLabel.textContent = escena.varios;
  $('#shotBtn').textContent = escena.boton;
  $('#shotBtn').addEventListener('click', escena.accion);

  /* ---------- Cómo ordenar: el balón recorre la jugada ---------- */
  const play = $('#play');
  if (play && !reduceMotion && 'IntersectionObserver' in window) {
    const path = $('#playPath');
    const ball = $('#playBall');
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    const place = (d) => {
      const pt = path.getPointAtLength(d);
      ball.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
      ball.firstElementChild.setAttribute('transform', `rotate(${d * 0.9})`);
      path.style.strokeDashoffset = len - d;
    };
    place(0);
    new IntersectionObserver(([en], io) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 2600;
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        place(len * p);
        if (p < 1) requestAnimationFrame(tick); else play.classList.add('scored');
      };
      requestAnimationFrame(tick);
    }, { threshold: 1 }).observe(play);
  }

  /* ---------- Reveal al hacer scroll (con escalonado) ---------- */
  const reveals = $$('.reveal');
  reveals.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    const i = siblings.indexOf(el);
    if (siblings.length > 1) el.style.setProperty('--rd', `${(i % 4) * 0.1}s`);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in-view'));
  }

  /* ---------- Datos de cada producto (se leen del HTML) ---------- */
  const getProduct = (card) => ({
    name: $('.product-name', card).textContent.trim(),
    price: $('.product-price', card).textContent.replace(/\s+/g, ' ').trim(),
    priceHTML: $('.product-price', card).innerHTML,
    ask: card.dataset.ask || 'Mi talla es:',
    boton: $('.btn-order', card),
    images: $$('.slide', card).map((img) => ({ src: img.getAttribute('src'), alt: img.alt })),
  });

  const orderMessage = (p) =>
    `Hola Calcetón 🏀, me interesa ordenar:\n\n*${p.name}*\nPrecio: ${p.price}\n\n${p.ask} `;

  /* ---------- Botón "Comprar": lleva a pagar.html con el producto elegido ---------- */
  // Nike KD4 "Easter" se convierte en nike-kd4-easter (igual que en tienda/compartido/productos.js)
  const idDe = (nombre) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  $$('.product-card a.btn-order').forEach((a) => {
    const card = a.closest('.product-card');
    const id = idDe($('.product-name', card).textContent.trim());
    card.dataset.id = id;
    a.href = `pagar.html?p=${id}`;
    // Respaldo para cuando la página se abre con doble clic y no puede leer otros archivos
    a.addEventListener('click', () => {
      try { sessionStorage.setItem('calceton-producto', JSON.stringify({ grupo: card.closest('.gallery-group').dataset.group, html: card.outerHTML })); } catch (e) { /* sin almacenamiento */ }
    });
  });

  /* ---------- Unidades disponibles (data-stock) ---------- */
  const STOCK_MAX = 10; // valor que representa la barra llena
  const pintarStock = (el) => {
    const n = Math.max(0, parseInt(el.dataset.stock, 10) || 0);
    const card = el.closest('.product-card');
    const label = n === 0 ? 'Agotado'
      : n === 1 ? '¡Última unidad!'
      : `${n} unidades disponibles`;
    el.classList.toggle('is-low', n > 0 && n <= 5);
    el.classList.toggle('is-out', n === 0);
    el.innerHTML =
      `<span class="stock-label"><i class="stock-dot"></i>${label}</span>` +
      `<span class="stock-bar"><span style="--fill:${Math.min(n / STOCK_MAX, 1)}"></span></span>`;
    // El botón se apaga al agotarse y vuelve solo si regresan piezas
    const btn = card && $('.btn-order', card);
    if (btn && (n === 0) !== ('texto' in btn.dataset)) {
      if (n === 0) {
        btn.dataset.texto = btn.lastChild.textContent;
        btn.lastChild.textContent = ' Agotado';
        if (btn.tagName === 'A') { btn.removeAttribute('href'); btn.setAttribute('aria-disabled', 'true'); } else btn.disabled = true;
      } else {
        btn.lastChild.textContent = btn.dataset.texto;
        delete btn.dataset.texto;
        if (btn.tagName === 'A') { btn.href = `pagar.html?p=${card.dataset.id}`; btn.removeAttribute('aria-disabled'); } else btn.disabled = false;
      }
    }
  };
  $$('.stock[data-stock]').forEach(pintarStock);
  // Con la tienda activa, las piezas que quedan de verdad llegan del servidor
  document.addEventListener('calceton:stock', (e) => {
    Object.entries(e.detail).forEach(([id, n]) => {
      const el = $(`.product-card[data-id="${id}"] .stock`);
      if (el && el.dataset.stock !== String(n)) { el.dataset.stock = n; pintarStock(el); }
    });
  });

  /* ---------- Carrusel de fotos en cada tarjeta ---------- */
  const arrow = (dir) => `<svg viewBox="0 0 24 24" fill="none"><path d="${dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const cards = $$('.product-card');
  cards.forEach((card) => {
    const media = $('.product-media', card);
    const slides = $$('.slide', card);
    const product = getProduct(card);
    let index = 0;
    let timer = null;
    const stage = $('.slides', card);

    // Solo se descarga la portada; las demás fotos llegan cuando se van a ver
    slides.slice(1).forEach((img) => { img.dataset.src = img.getAttribute('src'); img.removeAttribute('src'); });
    const cargar = (img) => { if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };
    ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => card.addEventListener(ev, () => slides.forEach(cargar), { once: true, passive: true }));

    if (slides.length < 3 && !('fotoUnica' in card.dataset)) {
      console.warn(`[Calcetón] "${product.name}" tiene ${slides.length} foto(s). Se recomienda mínimo 3.`);
    }

    // Controles
    const counter = document.createElement('span');
    counter.className = 'slide-counter';
    const dots = document.createElement('div');
    dots.className = 'slide-dots';
    const bar = document.createElement('span');
    bar.className = 'slide-progress';
    bar.style.setProperty('--autoplay', `${AUTOPLAY_MS}ms`);

    slides.forEach((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'slide-dot';
      d.setAttribute('aria-label', `Ver foto ${i + 1}`);
      d.addEventListener('click', (e) => { e.stopPropagation(); go(i); });
      dots.appendChild(d);
    });

    if (slides.length > 1) {
      ['prev', 'next'].forEach((dir) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `slide-nav slide-${dir}`;
        b.setAttribute('aria-label', dir === 'prev' ? 'Foto anterior' : 'Foto siguiente');
        b.innerHTML = arrow(dir);
        b.addEventListener('click', (e) => { e.stopPropagation(); go(index + (dir === 'prev' ? -1 : 1)); });
        media.appendChild(b);
      });
      media.append(counter, dots, bar);
    }

    function go(i, animate = true) {
      const from = index;
      const dir = i < from ? -1 : 1;
      index = (i + slides.length) % slides.length;
      cargar(slides[index]);
      slides.forEach((s, k) => {
        s.classList.toggle('is-active', k === index);
        s.classList.toggle('is-prev', k === from && from !== index);
      });
      // La foto nueva entra barriendo sobre la anterior, que se desplaza un poco
      if (animate && from !== index && !reduceMotion) {
        const ease = { duration: 620, easing: 'cubic-bezier(.77,0,.175,1)' };
        slides[index].animate([
          { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', transform: `translateX(${dir * 14}%) scale(1.08)` },
          { clipPath: 'inset(0 0 0 0)', transform: 'none' },
        ], ease);
        slides[from].animate([{ transform: 'none' }, { transform: `translateX(${dir * -14}%)` }], ease);
      }
      $$('.slide-dot', dots).forEach((d, k) => d.classList.toggle('is-active', k === index));
      counter.textContent = `${index + 1} / ${slides.length}`;
      if (timer) restartBar();
    }
    function restartBar() {
      bar.classList.remove('run');
      void bar.offsetWidth;
      bar.classList.add('run');
    }
    const play = () => {
      if (slides.length < 2 || reduceMotion || timer) return;
      slides.forEach(cargar);
      restartBar();
      timer = setInterval(() => go(index + 1), AUTOPLAY_MS);
    };
    const stop = () => { clearInterval(timer); timer = null; bar.classList.remove('run'); };

    go(0, false);
    if (canHover) {
      card.addEventListener('mouseenter', play);
      card.addEventListener('mouseleave', () => { stop(); if (index) go(0); });
    } else if ('IntersectionObserver' in window) {
      // En celular no hay cursor: avanza sola la tarjeta que está al centro de la pantalla
      new IntersectionObserver(([en]) => (en.isIntersecting ? play() : stop()), { rootMargin: '-48% 0px -48% 0px' }).observe(media);
    }

    // Deslizar con el dedo
    let startX = null;
    media.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    media.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) { media.dataset.swiped = '1'; go(index + (dx < 0 ? 1 : -1)); }
      startX = null;
    });

    // Abrir visor en grande
    media.addEventListener('click', () => {
      if (media.dataset.swiped) { delete media.dataset.swiped; return; }
      openLightbox(product, index);
    });

    // Botón ordenar
    if (product.boton.tagName !== 'A') product.boton.addEventListener('click', () => openWhatsApp(orderMessage(product)));

    // Efecto 3D (tilt) siguiendo el cursor
    if (canHover && !reduceMotion) {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', `${(x - .5) * 6}deg`);
        card.style.setProperty('--rx', `${(.5 - y) * 6}deg`);
        // La foto se mueve en sentido contrario al cursor para dar profundidad
        stage.style.transform = `translate(${(.5 - x) * 26}px, ${(.5 - y) * 26}px) scale(1.09)`;
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        stage.style.transform = '';
      });
    }
  });

  /* ---------- Secciones de la galería + filtros ---------- */
  const groups = $$('.gallery-group');

  /* ---------- Carga rápida: la galería se arma por partes cuando la portada ya se ve ---------- */
  const armarTodo = () => {
    document.documentElement.classList.remove('rapida');
    groups.forEach((g) => { g.style.contentVisibility = ''; });
  };
  if (document.documentElement.classList.contains('rapida')) {
    const libre = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 60);
    const cola = groups.slice();
    const siguiente = () => {
      const g = cola.shift();
      if (!g) { armarTodo(); return; }
      g.style.contentVisibility = 'visible';
      libre(siguiente);
    };
    document.addEventListener('calceton:listo', () => libre(siguiente), { once: true });
    // Si alguien toca un enlace o un filtro antes de terminar, se arma todo de inmediato
    document.addEventListener('click', armarTodo, { once: true, capture: true });
    document.addEventListener('keydown', armarTodo, { once: true, capture: true });
  }
  groups.forEach((g) => {
    const n = $$('.product-card', g).length;
    $('.group-count', g).textContent = n ? `${n} ${n === 1 ? 'producto' : 'productos'}` : 'Próximamente';
  });

  const pills = $$('.filter-pill');
  const applyFilter = (filter) => {
    pills.forEach((p) => {
      const on = p.dataset.filter === filter;
      p.classList.toggle('active', on);
      p.setAttribute('aria-pressed', String(on));
    });
    groups.forEach((g) => {
      const match = filter === 'todos' || g.dataset.group === filter;
      g.classList.toggle('is-hidden', !match);
      if (!match) return;
      $$('.reveal', g).forEach((el) => {
        el.classList.add('in-view');
        el.classList.remove('pop');
        void el.offsetWidth;
        if (!reduceMotion) el.classList.add('pop');
      });
    });
  };
  pills.forEach((p) => {
    const f = p.dataset.filter;
    const n = f === 'todos' ? cards.length : $$('.product-card', groups.find((g) => g.dataset.group === f)).length;
    if (n) p.insertAdjacentHTML('beforeend', `<span class="pill-n">${n}</span>`);
    p.addEventListener('click', () => {
      applyFilter(f);
      // Si ya bajaste, regresa al inicio de la lista filtrada
      const bar = $('.filters');
      const top = bar.parentElement.getBoundingClientRect().top + window.scrollY + bar.previousElementSibling.offsetHeight;
      if (window.scrollY > top) window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
  $$('[data-filter-link]').forEach((l) => l.addEventListener('click', () => applyFilter(l.dataset.filterLink)));

  /* ---------- Visor de fotos (lightbox) ---------- */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbName = $('#lbName');
  const lbPrice = $('#lbPrice');
  const lbThumbs = $('#lbThumbs');
  const lbCounter = $('#lbCounter');
  let lbProduct = null;
  let lbIndex = 0;
  let lastFocus = null;

  const showLb = (i) => {
    const imgs = lbProduct.images;
    lbIndex = (i + imgs.length) % imgs.length;
    lbImg.src = imgs[lbIndex].src;
    lbImg.alt = imgs[lbIndex].alt;
    lbImg.style.animation = 'none';
    void lbImg.offsetWidth;
    lbImg.style.animation = '';
    lbCounter.textContent = `${lbIndex + 1} / ${imgs.length}`;
    $$('button', lbThumbs).forEach((b, k) => b.classList.toggle('is-active', k === lbIndex));
  };

  function openLightbox(product, start) {
    lbProduct = product;
    lastFocus = document.activeElement;
    lbName.textContent = product.name;
    lbPrice.innerHTML = product.priceHTML;
    $('#lbOrder').innerHTML = product.boton.innerHTML;
    $('#lbOrder').disabled = product.boton.disabled || product.boton.getAttribute('aria-disabled') === 'true';
    lbThumbs.innerHTML = '';
    product.images.forEach((img, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Ver foto ${i + 1}`);
      const t = document.createElement('img');
      t.src = img.src;
      t.alt = '';
      b.appendChild(t);
      b.addEventListener('click', () => showLb(i));
      lbThumbs.appendChild(b);
    });
    lb.classList.toggle('is-single', product.images.length < 2);
    showLb(start);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('open'));
    $('#lbClose').focus();
  }
  const closeLightbox = () => {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => { lb.hidden = true; }, 300);
    if (lastFocus) lastFocus.focus();
  };

  $('#lbClose').addEventListener('click', closeLightbox);
  $('#lbPrev').addEventListener('click', () => showLb(lbIndex - 1));
  $('#lbNext').addEventListener('click', () => showLb(lbIndex + 1));
  $('#lbOrder').addEventListener('click', () => lbProduct.boton.click());   // hace lo mismo que el botón de su tarjeta
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    if (e.key === 'ArrowRight') showLb(lbIndex + 1);
  });
  let lbStartX = null;
  lb.addEventListener('touchstart', (e) => { lbStartX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (lbStartX === null) return;
    const dx = e.changedTouches[0].clientX - lbStartX;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
    lbStartX = null;
  });

  /* ---------- Formulario de colaboración → WhatsApp ---------- */
  $$('.field select').forEach((s) => {
    const sync = () => s.classList.toggle('filled', !!s.value);
    s.addEventListener('change', sync);
    sync();
  });
  const form = $('#collabForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    $$('input, select', form).forEach((f) => {
      const bad = !f.checkValidity();
      f.closest('.field').classList.toggle('invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) return;
    const d = Object.fromEntries(new FormData(form));
    openWhatsApp(
      `Hola Calcetón 🏀, quiero solicitar una colaboración:\n\n` +
      `• Organizador/Marca: ${d.orgName}\n• Tipo de evento: ${d.eventType}\n` +
      `• Ubicación: ${d.eventLocation}\n• Fecha estimada: ${d.eventDate}`
    );
  });
  $$('input, select', form).forEach((f) => f.addEventListener('input', () => f.closest('.field').classList.remove('invalid')));

  /* ---------- Año del footer ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
