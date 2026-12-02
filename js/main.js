/* =========================================================
   Gabriela Bustos — Portfolio · interacciones y animaciones
   GSAP + ScrollTrigger + Lenis
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------- utilidades que funcionan siempre ---------- */
  const toast = $('.toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2400);
  };

  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast('Mail copiado ✓ ' + value);
      } catch {
        window.location.href = 'mailto:' + value;
      }
    });
  });

  const clock = $('#clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', hour: '2-digit', minute: '2-digit' });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick();
    setInterval(tick, 20000);
  }

  // Timecodes de los reels: con video muestran el tiempo real; sin video, un contador decorativo
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtTime = (t) => `${pad2(Math.floor(t / 3600))}:${pad2(Math.floor(t / 60) % 60)}:${pad2(Math.floor(t % 60))}`;
  $$('.reel__time').forEach((el) => {
    const vid = el.closest('.reel').querySelector('video');
    if (vid) {
      vid.addEventListener('timeupdate', () => (el.textContent = fmtTime(vid.currentTime)));
      return;
    }
    let [h, m, s] = el.textContent.split(':').map(Number);
    let total = h * 3600 + m * 60 + s;
    setInterval(() => (el.textContent = fmtTime(++total)), 1000);
  });

  // Videos: se reproducen sólo cuando están en pantalla (ahorra datos y batería)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting && !reduceMotion) {
          const p = target.play();
          if (p && p.catch) p.catch(() => {});
        } else if (!target.paused) target.pause();
      });
    }, { threshold: 0.35 })
    : null;
  const prepMedia = (scope = document) => {
    $$('video[data-autoplay]', scope).forEach((v) => io && io.observe(v));
    $$('.sound', scope).forEach((b) => (b.dataset.cursor = 'Sonido'));
  };
  const releaseMedia = (scope) => $$('video', scope).forEach((v) => { v.pause(); io && io.unobserve(v); });
  prepMedia();

  // Botones de sonido (delegado, sirve también para el panel de detalle): sólo uno suena a la vez
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.sound');
    if (!btn) return;
    const vid = btn.closest('.reel').querySelector('video');
    const turnOn = vid.muted;
    $$('video').forEach((v) => { v.muted = true; });
    $$('.sound').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Activar sonido'); });
    if (turnOn) {
      vid.muted = false;
      const p = vid.play();
      if (p && p.catch) p.catch(() => {});
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('aria-label', 'Silenciar');
    }
  });

  // Menú mobile
  const burger = $('.nav__burger');
  const menu = $('.menu');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', String(!open));
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));

  /* ---------- panel de detalle de cada marca ---------- */
  const shared = { lenis: null, scrollTo: null }; // se completa cuando carga el scroll suave
  const detail = $('.detail');
  const panel = $('.detail__panel');
  const overlay = $('.detail__overlay');
  const content = $('.detail__content');
  const countEl = $('.detail__count');
  const cards = $$('.client[data-detail]');
  const animated = () => hasGsap && !reduceMotion;
  const isMobile = () => window.matchMedia('(max-width: 900px)').matches;
  const offscreen = () => (isMobile() ? { x: 0, y: 0, xPercent: 0, yPercent: 105 } : { x: 0, y: 0, xPercent: 110, yPercent: 0 });
  let current = -1;
  let lastFocus = null;
  let switching = false;

  const render = (i) => {
    releaseMedia(content);
    const tpl = document.getElementById('detail-' + cards[i].dataset.detail);
    content.replaceChildren(tpl.content.cloneNode(true));
    countEl.innerHTML = `<b>${pad2(i + 1)}</b> / ${pad2(cards.length)}`;
    prepMedia(content);
    panel.scrollTop = 0;
    current = i;
  };
  const revealContent = (dir) => {
    if (!animated()) return;
    const items = [$('.detail__head', content), ...$$('.detail__body > *', content)];
    gsap.fromTo(items,
      { x: dir * 50, y: dir ? 0 : 36, autoAlpha: 0 },
      { x: 0, y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out', delay: dir ? 0 : 0.25 });
  };

  const openDetail = (i) => {
    lastFocus = document.activeElement;
    render(i);
    detail.classList.add('is-open');
    detail.setAttribute('aria-hidden', 'false');
    root.classList.add('detail-open');
    shared.lenis && shared.lenis.stop();
    if (animated()) {
      gsap.killTweensOf([panel, overlay]);
      gsap.to(overlay, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      gsap.fromTo(panel, offscreen(), { xPercent: 0, yPercent: 0, duration: 0.95, ease: 'expo.out' });
      revealContent(0);
    } else {
      overlay.style.opacity = '1';
      panel.style.transform = 'none';
    }
    panel.focus({ preventScroll: true });
  };

  const closeDetail = (after) => {
    if (current < 0) return;
    const done = () => {
      releaseMedia(content);
      content.replaceChildren();
      detail.classList.remove('is-open');
      detail.setAttribute('aria-hidden', 'true');
      root.classList.remove('detail-open');
      current = -1;
      shared.lenis && shared.lenis.start();
      if (typeof after === 'function') after();
      else if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    $$('video', content).forEach((v) => v.pause());
    if (animated()) {
      gsap.killTweensOf([panel, overlay]);
      gsap.to(overlay, { opacity: 0, duration: 0.45, ease: 'power2.in' });
      gsap.to(panel, { ...offscreen(), duration: 0.6, ease: 'expo.in', onComplete: done });
    } else {
      overlay.style.opacity = '';
      panel.style.transform = '';
      done();
    }
  };

  const step = (dir) => {
    if (current < 0 || switching) return;
    const next = (current + dir + cards.length) % cards.length;
    if (!animated()) { render(next); return; }
    switching = true;
    const items = [$('.detail__head', content), ...$$('.detail__body > *', content)];
    gsap.to(items, {
      x: -dir * 50, autoAlpha: 0, duration: 0.28, stagger: 0.02, ease: 'power2.in',
      onComplete: () => { render(next); revealContent(dir); switching = false; },
    });
  };

  cards.forEach((card, i) => card.addEventListener('click', () => openDetail(i)));
  detail.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeDetail();
    const arrow = e.target.closest('[data-step]');
    if (arrow) step(parseInt(arrow.dataset.step, 10));
    const cta = e.target.closest('[data-close-nav]');
    if (cta) {
      e.preventDefault();
      const target = $(cta.getAttribute('href'));
      closeDetail(() => (shared.scrollTo ? shared.scrollTo(target) : target.scrollIntoView({ behavior: 'smooth' })));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (current < 0) return;
    if (e.key === 'Escape') closeDetail();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') {
      // Mantener el foco dentro del panel
      const f = $$('button, a[href], [tabindex]:not([tabindex="-1"])', panel).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // En mobile: deslizar la barra superior hacia abajo cierra la hoja
  let touchY = null;
  $('.detail__top').addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  $('.detail__top').addEventListener('touchend', (e) => {
    if (touchY !== null && e.changedTouches[0].clientY - touchY > 70) closeDetail();
    touchY = null;
  });

  /* ---------- planes: armador de paquete a medida ---------- */
  const builder = $('.builder');
  if (builder) {
    const PRESETS = {
      basico: { name: 'Básico', qty: { posts: 2, reels: 0, carruseles: 0, historias: 2, interactivas: 0 }, extras: ['Copywriting', 'Calendario de contenido', 'Diseño'] },
      pro: { name: 'Pro', qty: { posts: 2, reels: 0, carruseles: 1, historias: 3, interactivas: 0 }, extras: ['Copywriting', 'Calendario de contenido', 'Diseño'] },
      premium: { name: 'Premium', qty: { posts: 3, reels: 2, carruseles: 2, historias: 3, interactivas: 0 }, extras: ['Calendario de contenido'] },
    };
    const MAIL = 'gabrielabustosdb@gmail.com';
    const form = $('.builder__form', builder);
    const ticket = $('.ticket', builder);
    const lines = $('.ticket__lines', ticket);
    const baseEl = $('.ticket__base', ticket);
    const send = $('.ticket__send', ticket);
    const countEl = $('.builder__dock-count', builder);
    const qtys = $$('.qty', form);
    let base = null; // plan del que se partió
    const state = {};
    qtys.forEach((q) => (state[q.dataset.key] = 0));

    const checked = (name) => $$(`input[name="${name}"]:checked`, form).map((i) => i.value);
    const plural = (n, one, many) => (n === 1 ? one : many);
    const LABELS = {
      posts: ['post', 'posts'], reels: ['reel', 'reels'], carruseles: ['carrusel', 'carruseles'],
      historias: ['historia', 'historias'], interactivas: ['historia interactiva', 'historias interactivas'],
    };

    const summary = () => {
      const content = qtys.filter((q) => state[q.dataset.key] > 0).map((q) => {
        const n = state[q.dataset.key];
        const [one, many] = LABELS[q.dataset.key];
        return { n, text: `${n} ${plural(n, one, many)}` };
      });
      return {
        content, extras: checked('extra'), redes: checked('red'),
        marca: form.elements.marca.value.trim(), nota: form.elements.nota.value.trim(),
      };
    };

    const buildText = (s) => {
      const out = ['¡Hola Gabi! Quiero armar un plan de redes para mi marca.', ''];
      if (s.marca) out.push(`Marca: ${s.marca}`);
      out.push(`Punto de partida: ${base ? `plan ${PRESETS[base].name} (ajustado)` : 'plan a medida'}`);
      if (s.content.length) { out.push('', 'Contenido por semana:'); s.content.forEach((c) => out.push(`- ${c.text}`)); }
      if (s.extras.length) { out.push('', 'Servicios:'); s.extras.forEach((e) => out.push(`- ${e}`)); }
      if (s.redes.length) out.push('', `Redes: ${s.redes.join(', ')}`);
      if (s.nota) out.push('', `Comentarios: ${s.nota}`);
      return out.join('\n');
    };

    const li = (html, cls = '') => `<li${cls ? ` class="${cls}"` : ''}>${html}</li>`;
    const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

    const render = (changedKey) => {
      const s = summary();
      let html = '';
      if (s.content.length) {
        html += li('Por semana', 'is-sub');
        html += s.content.map((c) => {
          const [, many] = c.text.split(/ (.+)/);
          return li(`<span>${esc(many)}</span><b>× ${c.n}</b>`);
        }).join('');
      }
      if (s.extras.length) html += li('Servicios', 'is-sub') + s.extras.map((e) => li(`<span>${esc(e)}</span><b>✓</b>`)).join('');
      if (s.redes.length) html += li('Redes', 'is-sub') + li(`<span>${esc(s.redes.join(' · '))}</span>`);
      lines.innerHTML = html;
      const items = s.content.length + s.extras.length;
      ticket.classList.toggle('has-items', items > 0);
      ticket.classList.toggle('is-empty', items === 0);
      baseEl.textContent = base ? `Basado en ${PRESETS[base].name}` : 'A medida';
      if (countEl) countEl.textContent = items;
      const subject = `Plan a medida${s.marca ? ` — ${s.marca}` : ''}`;
      send.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildText(s))}`;

      qtys.forEach((q) => {
        const v = state[q.dataset.key];
        $('.qty__val', q).textContent = v;
        q.classList.toggle('is-on', v > 0);
        $('[data-delta="-1"]', q).disabled = v <= 0;
        $('[data-delta="1"]', q).disabled = v >= parseInt(q.dataset.max, 10);
      });

      if (animated() && changedKey !== undefined) {
        gsap.fromTo(ticket, { scale: 1.015 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, .5)' });
      }
    };

    qtys.forEach((q) => {
      q.addEventListener('click', (e) => {
        const b = e.target.closest('.qty__btn');
        if (!b || b.disabled) return;
        const key = q.dataset.key;
        state[key] = Math.max(0, Math.min(parseInt(q.dataset.max, 10), state[key] + parseInt(b.dataset.delta, 10)));
        render(key);
        if (animated()) gsap.fromTo($('.qty__val', q), { yPercent: b.dataset.delta > 0 ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out' });
      });
    });
    form.addEventListener('change', () => render('chips'));
    form.addEventListener('input', (e) => { if (e.target.matches('input[type="text"], textarea')) render(); });
    form.addEventListener('submit', (e) => e.preventDefault());

    const applyPreset = (key) => {
      const p = PRESETS[key];
      base = key;
      Object.assign(state, p.qty);
      $$('input[name="extra"]', form).forEach((i) => (i.checked = p.extras.includes(i.value)));
      render('preset');
      if (animated()) gsap.fromTo($$('.qty, .chip', form), { x: -14, opacity: 0.3 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.025, ease: 'expo.out' });
    };

    $$('[data-use-plan]').forEach((btn) => btn.addEventListener('click', () => {
      applyPreset(btn.dataset.usePlan);
      if (shared.scrollTo) shared.scrollTo(builder);
      else builder.scrollIntoView({ behavior: 'smooth' });
      showToast(`Plan ${PRESETS[btn.dataset.usePlan].name} cargado: ajustalo como quieras`);
    }));

    $('.ticket__reset', ticket).addEventListener('click', () => {
      base = null;
      Object.keys(state).forEach((k) => (state[k] = 0));
      $$('input[name="extra"]', form).forEach((i) => (i.checked = false));
      render('reset');
    });
    $('.ticket__copy', ticket).addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildText(summary()));
        showToast('Resumen copiado ✓ pegalo donde quieras');
      } catch { showToast('No se pudo copiar: usá “Enviar mi plan”'); }
    });
    const dockBtn = $('.builder__dock-btn', builder);
    if (dockBtn) dockBtn.addEventListener('click', () => (shared.scrollTo ? shared.scrollTo(ticket) : ticket.scrollIntoView({ behavior: 'smooth' })));
    render();
  }

  if (!hasGsap) {
    root.classList.add('no-anim');
    $$('.menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    return;
  }

  window.__siteReady = true;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (typeof target === 'number' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' }));
  };
  shared.lenis = lenis;
  shared.scrollTo = scrollToTarget;

  $$('a[href^="#"]:not([data-close-nav])').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      setMenu(false);
      scrollToTarget(target);
    });
  });

  /* ---------- split de texto ---------- */
  const splitChars = (el) => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    const frag = document.createDocumentFragment();
    [...text].forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch === ' ' ? ' ' : ch;
      frag.appendChild(span);
    });
    el.appendChild(frag);
    return $$('.char', el);
  };
  $$('.split').forEach(splitChars);

  const splitWords = (el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(' '));
            else {
              const w = document.createElement('span');
              w.className = 'word';
              w.textContent = p;
              frag.appendChild(w);
            }
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
    return $$('.word', el);
  };

  /* ---------- estados iniciales del hero ---------- */
  const heroChars = $$('.hero__title .char');
  const heroImg = $('.hero__img');
  const heroFade = $$('[data-hero-fade]');
  const heroScribble = $('.hero__tag .scribble path');
  const prepDraw = (path) => {
    const len = path.getTotalLength();
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    return len;
  };

  if (!reduce) {
    gsap.set(heroChars, { yPercent: 115 });
    gsap.set(heroImg, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set('.hero__img img', { scale: 1.35 });
    gsap.set(heroFade, { y: 24, autoAlpha: 0 });
    gsap.set('.hero__star', { scale: 0, rotate: -120 });
    prepDraw(heroScribble);
  }

  const heroIntro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(heroImg, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0)
      .to('.hero__img img', { scale: 1, duration: 2.2 }, 0.2)
      .to(heroChars, { yPercent: 0, duration: 1.4, stagger: 0.035 }, 0.35)
      .to(heroFade, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.08 }, 0.9)
      .to(heroScribble, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 1.2)
      .to('.hero__star', { scale: 1, rotate: 0, duration: 1.6, ease: 'elastic.out(1, .5)' }, 1.3);
    return tl;
  };

  /* ---------- preloader ---------- */
  const runPreloader = () => {
    const pre = $('.preloader');
    const curtain = $('.curtain');
    if (reduce || !pre) {
      pre && pre.remove();
      curtain && curtain.remove();
      return;
    }
    lenis && lenis.stop();
    window.scrollTo(0, 0);
    const num = $('.preloader__num');
    const counter = { v: 0 };
    const tl = gsap.timeline();
    tl.from('.preloader__name span', { yPercent: 110, autoAlpha: 0, duration: 1.1, stagger: 0.1 }, 0)
      .from('.preloader__role', { autoAlpha: 0, y: 12, duration: 0.8 }, 0.3)
      .to(counter, {
        v: 100, duration: 1.8, ease: 'power3.inOut',
        onUpdate: () => (num.textContent = Math.round(counter.v)),
      }, 0)
      .to('.preloader__bar span', { scaleX: 1, duration: 1.8, ease: 'power3.inOut' }, 0)
      .to('.preloader__inner, .preloader__count', { yPercent: -30, autoAlpha: 0, duration: 0.7, ease: 'power3.in' }, '+=0.15')
      .to(curtain, { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, '<0.2')
      .set(pre, { display: 'none' })
      .set(curtain, { transformOrigin: 'top' })
      .to(curtain, { scaleY: 0, duration: 0.9, ease: 'expo.inOut' })
      .add(() => {
        curtain.remove();
        pre.remove();
        lenis && lenis.start();
      })
      .add(heroIntro(), '<0.15');
  };

  /* ---------- scroll: hero parallax ---------- */
  if (!reduce) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
        .to('.hero__line1', { xPercent: 6, ease: 'none' }, 0)
        .to('.hero__line2', { xPercent: -12, ease: 'none' }, 0)
        .to('.hero__img img', { yPercent: -10, ease: 'none' }, 0)
        .to('.hero__media', { scale: 0.94, transformOrigin: '100% 0%', ease: 'none' }, 0)
        .to('.hero__star', { rotate: 220, ease: 'none' }, 0);
    });
    mm.add('(max-width: 900px)', () => {
      gsap.to('.hero__img img', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------- marquees con velocidad según el scroll ---------- */
  const marquees = $$('.marquee').map((m) => {
    const track = $('.marquee__track', m);
    const original = [...track.children];
    let guard = 0;
    while (track.scrollWidth < window.innerWidth * 1.2 && guard++ < 10) original.forEach((c) => track.appendChild(c.cloneNode(true)));
    [...track.children].forEach((c) => track.appendChild(c.cloneNode(true)));
    const reverse = m.classList.contains('marquee--outline');
    const speed = m.classList.contains('marquee--tools') ? 40 : 28;
    const tween = gsap.fromTo(track, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration: speed, ease: 'none', repeat: -1 });
    if (reduce) tween.pause();
    return tween;
  });
  if (lenis && !reduce) {
    let dir = 1;
    lenis.on('scroll', ({ velocity, direction }) => {
      if (direction) dir = direction;
      const boost = 1 + Math.min(Math.abs(velocity) / 6, 5);
      marquees.forEach((t) => gsap.to(t, { timeScale: dir * boost, duration: 0.3, overwrite: true }));
      clearTimeout(window.__mqT);
      window.__mqT = setTimeout(() => marquees.forEach((t) => gsap.to(t, { timeScale: dir, duration: 0.8, overwrite: true })), 120);
    });
  }

  /* ---------- títulos grandes ---------- */
  if (!reduce) {
    $$('.big-title, .work__title, .contact__title').forEach((title) => {
      const chars = $$('.char', title);
      gsap.from(chars, {
        yPercent: 115, rotate: 6, duration: 1.3, stagger: 0.025,
        scrollTrigger: { trigger: title, start: 'top 85%' },
      });
      const extras = $$('.hand', title);
      if (extras.length) gsap.from(extras, { autoAlpha: 0, scale: 0.6, rotate: -20, duration: 1.2, ease: 'elastic.out(1,.6)', delay: 0.5, scrollTrigger: { trigger: title, start: 'top 85%' } });
    });

    // Bloques genéricos
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      onEnter: (els) => gsap.fromTo(els, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12, overwrite: true }),
    });
    gsap.set('[data-reveal]', { autoAlpha: 0 });

    // Eyebrows
    $$('.section .eyebrow, .work .eyebrow, .contact .eyebrow').forEach((el) => {
      gsap.from(el, { autoAlpha: 0, x: -20, duration: 1, scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    // Garabatos azules (fuera del hero)
    $$('.scribble path').forEach((path) => {
      if (path === heroScribble) return;
      prepDraw(path);
      gsap.to(path, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: path.closest('.scribble-wrap'), start: 'top 80%' } });
    });
  }

  /* ---------- sobre mí ---------- */
  const statement = $('[data-words]');
  if (statement) {
    const words = splitWords(statement);
    if (!reduce) {
      gsap.fromTo(words, { opacity: 0.12 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true },
      });
    }
  }
  if (!reduce) {
    gsap.from('.about__polaroid', {
      rotate: -18, y: 120, autoAlpha: 0, duration: 1.6,
      scrollTrigger: { trigger: '.about__grid', start: 'top 80%' },
    });
    gsap.to('.about__polaroid', { yPercent: -12, rotate: 3, ease: 'none', scrollTrigger: { trigger: '.about__grid', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  // Contadores
  const nf = (n, d) => n.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    if (reduce) { el.textContent = nf(end, dec); return; }
    const o = { v: 0 };
    el.textContent = nf(0, dec);
    gsap.to(o, {
      v: end, duration: 2.2, ease: 'power3.out',
      onUpdate: () => (el.textContent = nf(o.v, dec)),
      scrollTrigger: { trigger: el, start: 'top 90%' },
    });
  });

  /* ---------- clientes ---------- */
  if (!reduce) {
    gsap.from('.client', {
      y: 100, rotateX: -30, autoAlpha: 0, duration: 1.3, stagger: { each: 0.08, grid: 'auto', from: 'start' },
      scrollTrigger: { trigger: '.clients__grid', start: 'top 85%' },
    });
  }

  /* ---------- trabajos: scroll horizontal ---------- */
  const workMM = gsap.matchMedia();
  workMM.add('(min-width: 901px)', () => {
    if (reduce) return;
    const track = $('.work__track');
    const distance = () => track.scrollWidth - window.innerWidth;
    const horizontal = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: '.work', start: 'top top', end: () => '+=' + distance(),
        pin: '.work__pin', scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });

    $$('.panel--case, .panel--reel, .panel--outro', track).forEach((panel) => {
      const media = $('.phone, .reel, .btn', panel) || panel;
      gsap.from(media, {
        rotate: panel.classList.contains('panel--reel') ? 10 : -8, yPercent: 18, scale: 0.85, ease: 'none',
        scrollTrigger: { trigger: panel, containerAnimation: horizontal, start: 'left right', end: 'center center', scrub: true },
      });
      const info = $('.case__info', panel);
      if (info) gsap.from(info.children, {
        x: 80, autoAlpha: 0, stagger: 0.06, ease: 'none',
        scrollTrigger: { trigger: panel, containerAnimation: horizontal, start: 'left 90%', end: 'left 40%', scrub: true },
      });
    });
    gsap.to('.panel--intro .work__title', { xPercent: -20, ease: 'none', scrollTrigger: { trigger: '.panel--intro', containerAnimation: horizontal, start: 'left left', end: 'right left', scrub: true } });
  });
  // En mobile: intro y cierre fuera del carrusel, y barra de progreso del deslizamiento
  workMM.add('(max-width: 900px)', () => {
    const pin = $('.work__pin');
    const track = $('.work__track');
    const barFill = $('.work__bar span');
    const intro = $('.panel--intro');
    const outro = $('.panel--outro');
    pin.insertBefore(intro, track);
    pin.appendChild(outro);

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 0;
      barFill.style.transform = `scaleX(${0.12 + p * 0.88})`;
    };
    track.addEventListener('scroll', update, { passive: true });
    update();

    if (!reduce) {
      gsap.from(track.children, {
        x: 140, autoAlpha: 0, duration: 1.3, stagger: 0.12,
        scrollTrigger: { trigger: track, start: 'top 82%' },
      });
      gsap.from(outro.children, { y: 50, autoAlpha: 0, duration: 1.1, stagger: 0.1, scrollTrigger: { trigger: outro, start: 'top 88%' } });
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      track.removeEventListener('scroll', update);
      track.prepend(intro);
      track.appendChild(outro);
    };
  });

  /* ---------- servicios ---------- */
  if (!reduce) {
    $$('.arrow-draw path').forEach((path) => {
      prepDraw(path);
      gsap.to(path, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', scrollTrigger: { trigger: path.closest('.service'), start: 'top 75%' } });
    });
    gsap.from('.edu__cert', { rotateY: -35, rotateX: 10, y: 80, autoAlpha: 0, duration: 1.6, scrollTrigger: { trigger: '.edu', start: 'top 80%' } });
    gsap.to('.edu__shine', { xPercent: 200, duration: 1.6, ease: 'power2.inOut', delay: 0.6, scrollTrigger: { trigger: '.edu', start: 'top 70%' } });
  }

  /* ---------- planes ---------- */
  if (!reduce) {
    // La tarjeta tiene transición CSS de transform (hover): se desactiva mientras anima GSAP
    gsap.from('.plan', {
      y: 120, rotateX: -18, transformPerspective: 1200, autoAlpha: 0, duration: 1.4, stagger: 0.12,
      onStart() { this.targets().forEach((el) => el.classList.add('is-animating')); },
      onComplete() { this.targets().forEach((el) => { el.classList.remove('is-animating'); gsap.set(el, { clearProps: 'transform' }); }); },
      scrollTrigger: { trigger: '.plans__grid', start: 'top 85%' },
    });
    gsap.from('.plan__badge', { scale: 0, rotate: -180, duration: 1.6, ease: 'elastic.out(1,.5)', delay: 0.5, scrollTrigger: { trigger: '.plans__grid', start: 'top 85%' } });
    gsap.from('.plan__ribbon', { y: -30, autoAlpha: 0, rotate: -20, duration: 1, delay: 0.6, scrollTrigger: { trigger: '.plans__grid', start: 'top 85%' } });
    $$('.plan__hero strong').forEach((el) => {
      const end = parseInt(el.textContent, 10); const o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)), scrollTrigger: { trigger: el, start: 'top 90%' } });
    });
    gsap.from('.builder__intro > *', { y: 50, autoAlpha: 0, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: '.builder', start: 'top 80%' } });
    gsap.from('.builder__group', { y: 50, autoAlpha: 0, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: '.builder__form', start: 'top 85%' } });
    gsap.from('.ticket', { y: 120, rotate: 8, autoAlpha: 0, duration: 1.5, scrollTrigger: { trigger: '.builder', start: 'top 70%' } });
  }

  /* ---------- contacto ---------- */
  if (!reduce) {
    gsap.from('.contact__polaroid', { rotate: 25, y: 160, autoAlpha: 0, duration: 1.6, scrollTrigger: { trigger: '.contact__grid', start: 'top 85%' } });
    gsap.from('.contact__mail, .contact__links li', { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.2, scrollTrigger: { trigger: '.contact__grid', start: 'top 80%' } });
    gsap.from('.contact__title .split', { scale: 0.8, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 20%', scrub: true } });
  }

  /* ---------- nav ---------- */
  const nav = $('.nav');
  let lastY = 0;
  const onScroll = (y) => {
    nav.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY && y > 400;
    if (!body.classList.contains('menu-open')) nav.classList.toggle('is-hidden', goingDown);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  $$('.section--dark, .work, .contact').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 40px', end: 'bottom 40px',
      onToggle: (self) => nav.classList.toggle('is-dark', self.isActive),
    });
  });

  // Barra de progreso
  gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

  /* ---------- cursor + magnetismo + tilt ---------- */
  if (finePointer && !reduce) {
    root.classList.add('has-cursor');
    const cursor = $('.cursor');
    const dot = $('.cursor-dot');
    const label = $('.cursor__label');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
    window.addEventListener('mousemove', (e) => { root.classList.add('cursor-on'); cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });

    document.addEventListener('mouseover', (e) => {
      const t = e.target;
      const labelled = t.closest('[data-cursor], .reel');
      const interactive = t.closest('a, button, [data-tilt]');
      const light = !!t.closest('.work, .contact, .menu');
      cursor.classList.toggle('is-light', light);
      dot.classList.toggle('is-light', light);
      if (labelled) {
        label.textContent = labelled.dataset.cursor || 'Rec';
        cursor.classList.add('is-label');
        cursor.classList.remove('is-hover');
      } else {
        cursor.classList.remove('is-label');
        cursor.classList.toggle('is-hover', !!interactive);
      }
    });
    document.addEventListener('mouseleave', () => root.classList.remove('cursor-on'));

    $$('[data-magnetic]').forEach((el) => {
      const strength = 0.35;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)' }));
    });

    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(el, { rotateY: px * 14, rotateX: -py * 14, transformPerspective: 900, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 1, ease: 'elastic.out(1, .5)' }));
    });
  }

  /* ---------- arranque ---------- */
  runPreloader();
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
})();
