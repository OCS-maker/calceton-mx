(() => {
  'use strict';

  /* ---------- Theme toggle (light / dark) ---------- */
  const themeToggle = document.getElementById('themeToggle');
  const root = document.documentElement;

  const setTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('calceton-theme', theme);
    themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
  };

  themeToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    setTheme(next);
  });
  themeToggle.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'light'));

  /* ---------- Sticky header shadow on scroll ---------- */
  const header = document.getElementById('siteHeader');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  hamburgerBtn.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    hamburgerBtn.setAttribute('aria-expanded', String(open));
  });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- Toast ---------- */
  const toast = document.getElementById('toast');
  let toastTimer = null;
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in-view'));
  }

  /* ---------- Typewriter tagline ---------- */
  const typewriterEl = document.getElementById('typewriter');
  const phrases = [
    'Creamos videos de basketball.',
    'Contenido nuevo cada semana.',
    'Etiquétanos en tu próxima jugada.',
    'Lanzamientos antes que nadie.',
    'La comunidad streetball en un solo lugar.'
  ];
  if (typewriterEl && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let phraseIndex = 0, charIndex = 0, deleting = false;
    const tick = () => {
      const current = phrases[phraseIndex];
      if (!deleting) {
        charIndex++;
        typewriterEl.textContent = current.slice(0, charIndex);
        if (charIndex === current.length) {
          deleting = true;
          setTimeout(tick, 1800);
          return;
        }
      } else {
        charIndex--;
        typewriterEl.textContent = current.slice(0, charIndex);
        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
        }
      }
      setTimeout(tick, deleting ? 28 : 42);
    };
    tick();
  } else if (typewriterEl) {
    typewriterEl.textContent = phrases[0];
  }

  /* ---------- Animated stat counters ---------- */
  const counters = document.querySelectorAll('[data-count-to]');
  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.countTo);
    const prefix = el.dataset.countPrefix || '';
    const suffix = el.dataset.countSuffix || '';
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);
      el.textContent = `${prefix}${value}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const counterIo = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterIo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(el => counterIo.observe(el));
  } else {
    counters.forEach(el => {
      el.textContent = `${el.dataset.countPrefix || ''}${el.dataset.countTo}${el.dataset.countSuffix || ''}`;
    });
  }

  /* ---------- Platform card tilt ---------- */
  const tiltCards = document.querySelectorAll('[data-tilt] .platform-card-inner');
  if (window.matchMedia('(hover: hover)').matches) {
    tiltCards.forEach(card => {
      const parent = card.closest('[data-tilt]');
      parent.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(0)`;
      });
      parent.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateX(0) rotateY(0)';
      });
    });
  }

  /* ---------- Feed filter tabs ---------- */
  const socialFilterPills = document.querySelectorAll('[data-social-filter]');
  const feedTiles = document.querySelectorAll('.feed-tile');
  socialFilterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      socialFilterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.socialFilter;
      feedTiles.forEach(tile => {
        const match = filter === 'todos' || tile.dataset.social === filter;
        tile.classList.toggle('filtered-out', !match);
      });
    });
  });

  /* ---------- Copy to clipboard ---------- */
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const url = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(url);
        showToast('Enlace copiado al portapapeles');
      } catch {
        showToast(url);
      }
    });
  });

  /* ---------- Floating follow button ---------- */
  const fab = document.getElementById('socialFab');
  const fabToggle = document.getElementById('fabToggle');
  const heroSectionForFab = document.querySelector('.social-hero');

  fabToggle.addEventListener('click', () => {
    const open = fab.classList.toggle('open');
    fabToggle.setAttribute('aria-expanded', String(open));
  });

  if (heroSectionForFab && 'IntersectionObserver' in window) {
    const fabIo = new IntersectionObserver((entries) => {
      entries.forEach(entry => fab.classList.toggle('visible', !entry.isIntersecting));
    }, { threshold: 0 });
    fabIo.observe(heroSectionForFab);
  } else {
    fab.classList.add('visible');
  }

  /* ---------- Hero cursor-follow glow ---------- */
  const heroGlow = document.querySelector('.social-hero .hero-glow');
  if (heroGlow && heroSectionForFab && window.matchMedia('(hover: hover)').matches) {
    heroSectionForFab.addEventListener('mousemove', (e) => {
      const rect = heroSectionForFab.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      heroGlow.style.left = `${x}%`;
      heroGlow.style.top = `${y}%`;
    });
  }

  /* ---------- Creación de videos: canasta vista desde la cámara ---------- */
  const escena = document.getElementById('escena');
  if (escena && window.montarCanasta) {
    const finder = document.getElementById('viewfinder');
    const speed = document.getElementById('vfSpeed');
    const time = document.getElementById('vfTime');
    window.montarCanasta(escena, {
      logo: 'assets/img/logo-calceton.png',
      camaraLenta: true,
      zoom: 0.84,
      alCambiarRitmo: (lento) => {
        finder.classList.toggle('is-slow', lento);
        speed.textContent = lento ? '0.25x cámara lenta' : '1x';
      },
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Código de tiempo mm:ss:cuadros (24 por segundo), solo mientras se ve
      let frames = 0, id = null;
      const two = (n) => String(n).padStart(2, '0');
      new IntersectionObserver(([en]) => {
        clearInterval(id);
        if (en.isIntersecting) id = setInterval(() => {
          frames += 1;
          time.textContent = `${two(Math.floor(frames / 1440))}:${two(Math.floor(frames / 24) % 60)}:${two(frames % 24)}`;
        }, 1000 / 24);
      }).observe(finder);
    }
  }

  /* ---------- Diseño web OCS: luz que sigue al cursor ---------- */
  const ocsCard = document.getElementById('ocsCard');
  if (ocsCard && window.matchMedia('(hover: hover)').matches) {
    ocsCard.addEventListener('mousemove', (e) => {
      const rect = ocsCard.getBoundingClientRect();
      ocsCard.style.setProperty('--sx', `${e.clientX - rect.left}px`);
      ocsCard.style.setProperty('--sy', `${e.clientY - rect.top}px`);
    });
  }
})();
