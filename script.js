/* ==========================================================================
   SARUBA ALIMENTOS · «Del surco a tu taza»
   Un solo bucle rAF para todo el scroll vinculado. El contenido es visible
   por defecto: cada animación mejora, nunca esconde sin respaldo.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Número de WhatsApp: UNA sola constante ---------- */
  const WHATSAPP_NUMBER = "522285273384";

  window.__sb = 1; // el respaldo inline del <head> sabe que este script arrancó

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mq = (q) => window.matchMedia(q).matches;
  const rm = mq('(prefers-reduced-motion: reduce)');
  const fine = mq('(hover: hover) and (pointer: fine)');
  const isDesk = () => window.innerWidth >= 1024;
  const ticks = []; // funciones que corren cada frame: (now, dt, dy)

  /* ==========================================================================
     WHATSAPP
     ========================================================================== */
  const HAS_WA = /^\d{10,15}$/.test(WHATSAPP_NUMBER);
  const waUrl = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  function initWA() {
    if (!HAS_WA) { root.classList.add('no-wa'); return; }
    $$('.wa').forEach((a) => {
      a.href = waUrl(a.dataset.msg || 'Hola, quiero información sobre su café.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ==========================================================================
     CARGADOR «SURCOS»  (≤ 2.4 s; el respaldo CSS lo oculta aunque esto falle)
     ========================================================================== */
  let readyDone = false;
  function ready() {
    if (readyDone) return;
    readyDone = true;
    root.classList.add('is-ready');
  }

  function initLoader() {
    const L = $('#loader');
    if (!L) { ready(); return; }
    const pct = $('#ldPct'), bar = $('#ldBar');
    const dur = rm ? 200 : 1700;
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 2.2);
      if (pct) pct.textContent = Math.round(e * 100);
      if (bar) bar.style.transform = `scaleX(${e})`;
      if (p < 1) return requestAnimationFrame(step);
      L.classList.add('open');
      ready();
      setTimeout(() => { L.style.display = 'none'; L.setAttribute('aria-hidden', 'true'); }, 700);
    })(t0);
  }

  /* ==========================================================================
     REVELADO + RESPALDO POR GEOMETRÍA
     ========================================================================== */
  function countUp(el) {
    const end = parseInt(el.dataset.count, 10);
    if (isNaN(end)) return;
    if (rm) { el.textContent = end; return; }
    const t0 = performance.now();
    (function s(n) {
      const p = clamp((n - t0) / 1600);
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(s);
    })(t0);
  }

  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(countUp);
    $$('.num', el).forEach((n) => n.classList.add('filled'));
  }

  function initReveal() {
    const els = $$('[data-reveal]');
    $$('[data-count]').forEach((n) => { if (!rm) n.textContent = '0'; });
    if (rm) { els.forEach(reveal); return; }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      els.forEach((el) => io.observe(el));
    }

    // Respaldo por geometría: scroll, resize y 2 s después de cargar
    let queued = false;
    const sweep = () => {
      queued = false;
      const vh = window.innerHeight;
      els.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) reveal(el);
      });
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('load', () => setTimeout(sweep, 2000));
    setTimeout(sweep, 2200);
    setTimeout(sweep, 4500);
  }

  /* ==========================================================================
     CABECERA, MENÚ, PROGRESO
     ========================================================================== */
  function initChrome() {
    const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
    const setMenu = (open) => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', !open);
    };
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (isDesk()) setMenu(false); });

    const prog = $('#progress');
    ticks.push(() => {
      const y = window.scrollY;
      hdr.classList.toggle('is-s', y > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    });
  }

  /* ==========================================================================
     HERO: parallax, puntero, marquesina, partículas, grano 3D
     ========================================================================== */
  const hero = $('#inicio');
  let heroVis = true, hp = 0;
  let tmx = 0, tmy = 0, mx = 0, my = 0;

  function initHero() {
    if (!hero) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((e) => { heroVis = e[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
    if (!rm) {
      if (fine) {
        window.addEventListener('pointermove', (e) => {
          tmx = (e.clientX / window.innerWidth) * 2 - 1;
          tmy = (e.clientY / window.innerHeight) * 2 - 1;
        }, { passive: true });
      } else if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
        window.addEventListener('deviceorientation', (e) => {
          if (e.gamma == null) return;
          tmx = clamp(e.gamma / 30, -1, 1);
          tmy = clamp(((e.beta || 45) - 45) / 30, -1, 1);
        }, { passive: true });
      }
    }
    let lastHp = -1;
    ticks.push(() => {
      hp = clamp(window.scrollY / window.innerHeight);
      if (!heroVis && hp >= 1) return;
      mx = lerp(mx, tmx, 0.06); my = lerp(my, tmy, 0.06);
      hero.style.setProperty('--mx', mx.toFixed(3));
      hero.style.setProperty('--my', my.toFixed(3));
      if (rm) return;
      if (hp !== lastHp) { hero.style.setProperty('--hp', hp.toFixed(3)); lastHp = hp; }
    });
  }

  function initMarquee() {
    const m = $('.marq'), tr = $('#marqTrack');
    if (!m || !tr || rm) return;
    m.classList.add('is-js');
    let x = 0, half = tr.scrollWidth / 2;
    window.addEventListener('resize', () => { half = tr.scrollWidth / 2; });
    ticks.push((now, dt, dy) => {
      if (!half) half = tr.scrollWidth / 2;
      x += (half / 28000) * dt + Math.abs(dy) * 0.55;
      if (x >= half) x -= half;
      tr.style.transform = `translate3d(${-x}px,0,0)`;
    });
  }

  function initParticles() {
    const cv = $('#parts');
    if (!cv || rm) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0, dpr = 1;
    const beans = [], sparks = [];
    const nB = window.innerWidth >= 768 ? 28 : 14;
    const rnd = Math.random;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);
    for (let i = 0; i < nB; i++) {
      const z = 0.25 + rnd() * 0.75;
      beans.push({ x: rnd() * W, y: rnd() * H, z, a: rnd() * 6.28, va: (rnd() - 0.5) * 0.012, vy: 0.012 + z * 0.03, ph: rnd() * 6.28 });
    }
    for (let i = 0; i < 40; i++) {
      sparks.push({ x: rnd() * W, y: rnd() * H, r: 0.6 + rnd() * 1.6, vy: 0.02 + rnd() * 0.05, ph: rnd() * 6.28 });
    }
    ticks.push((now, dt) => {
      if (!heroVis) return;
      ctx.clearRect(0, 0, W, H);
      for (const b of beans) {
        b.y -= b.vy * dt; b.a += b.va * dt * 0.06;
        b.x += Math.sin(now * 0.0005 + b.ph) * 0.2;
        const s = 8 + 18 * b.z;
        if (b.y < -s * 2) { b.y = H + s * 2; b.x = rnd() * W; }
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(b.a);
        ctx.globalAlpha = 0.2 + 0.6 * b.z;
        ctx.fillStyle = '#7a4a2a';
        ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.66, 0, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = '#1c0f08'; ctx.lineWidth = Math.max(1.2, s * 0.13); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-s * 0.78, 0); ctx.bezierCurveTo(-s * 0.3, -s * 0.34, s * 0.3, s * 0.34, s * 0.78, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of sparks) {
        p.y -= p.vy * dt;
        if (p.y < -4) { p.y = H + 4; p.x = rnd() * W; }
        ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now * 0.002 + p.ph));
        ctx.fillStyle = '#FF8A3D';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    });
  }

  /* Grano 3D con Three.js r128 (mejora progresiva; si falla queda el grano SVG) */
  function init3D() {
    if (rm || !window.THREE || !hero) return;
    const T = window.THREE;
    const cv = $('#grano3d'), box = $('#g3dBox');
    if (!cv || !box) return;
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return; }
    try {
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new T.Scene();
      const cam = new T.PerspectiveCamera(35, 1, 0.1, 60);
      cam.position.set(0, 0, 9);
      scene.add(new T.AmbientLight(0xffffff, 0.5));
      const dl = new T.DirectionalLight(0xFF8A3D, 1.3); dl.position.set(3, 4, 4); scene.add(dl);
      const pl = new T.PointLight(0x3DB56B, 0.8, 30); pl.position.set(-4, -3, 3); scene.add(pl);

      const beanGeo = new T.SphereGeometry(1, 48, 32); beanGeo.scale(1, 0.66, 0.52);
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const x = -0.88 + (1.76 * i) / 40;
        const y = 0.08 * Math.sin(1.2 * Math.PI * x);
        const z = 0.52 * Math.sqrt(Math.max(0, 1 - x * x - (y / 0.66) * (y / 0.66))) + 0.01;
        pts.push(new T.Vector3(x, y, z));
      }
      const tubeGeo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.035, 8, false);
      const matB = new T.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.38 });
      const matL = new T.MeshStandardMaterial({ color: 0x120904, roughness: 0.6 });
      const mkBean = () => { const g = new T.Group(); g.add(new T.Mesh(beanGeo, matB)); g.add(new T.Mesh(tubeGeo, matL)); return g; };

      const main = mkBean(); scene.add(main);
      const orb = [];
      for (let i = 0; i < 18; i++) {
        const g = mkBean(); const s = 0.1 + Math.random() * 0.16; g.scale.setScalar(s); scene.add(g);
        orb.push({ g, r: 1.9 + Math.random() * 1.1, a: Math.random() * 6.28, sp: (0.2 + Math.random() * 0.4) * (Math.random() > 0.5 ? 1 : -1), y: (Math.random() - 0.5) * 2.6, rs: Math.random() * 0.02 + 0.005 });
      }
      const resize = () => {
        const w = Math.max(50, box.clientWidth);
        renderer.setSize(w, w, false);
      };
      resize();
      window.addEventListener('resize', resize);
      hero.classList.add('has3d');
      let t = 0;
      ticks.push((now, dt) => {
        if (!heroVis) return;
        t += dt;
        const k = dt / 16.67;
        main.rotation.y += 0.006 * k * (1 + hp * 6);
        main.rotation.x = 0.22 + my * 0.3;
        main.position.y = Math.sin(t * 0.0012) * 0.12;
        main.position.x = mx * 0.2;
        for (const o of orb) {
          o.a += o.sp * dt * 0.001;
          o.g.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(o.a * 2) * 0.2, Math.sin(o.a) * o.r * 0.6);
          o.g.rotation.x += o.rs * k; o.g.rotation.y += o.rs * 1.6 * k;
        }
        renderer.render(scene, cam);
      });
    } catch (e) { hero.classList.remove('has3d'); }
  }

  /* ==========================================================================
     PROGRESO DE SECCIONES (pin)
     ========================================================================== */
  const pinP = (el) => {
    const r = el.getBoundingClientRect();
    const h = r.height - window.innerHeight;
    return h > 0 ? clamp(-r.top / h) : 0;
  };
  const secP = (el) => {
    const r = el.getBoundingClientRect();
    return clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
  };
  const sm = (obj, key, target) => { obj[key] = rm ? target : obj[key] + (target - obj[key]) * 0.1; return obj[key]; };
  const S = { ruta: 0, cat: 0, tos: 0 };

  /* ---------- 2 · La ruta ---------- */
  function initRuta() {
    const sec = $('#ruta');
    const path = $('#rutaPath');
    if (!sec || !path) return;
    const steps = $$('.step', sec), dots = $$('#rutaDots li');
    if (rm) { steps.forEach((s) => s.classList.add('on')); return; }
    const L = path.getTotalLength();
    path.style.strokeDasharray = L;
    const fan = $$('#fanLines path');
    const fanLen = fan.map((p) => p.getTotalLength());
    fan.forEach((p, i) => { p.style.strokeDasharray = fanLen[i]; });
    const dot = $('#rutaDot'), fanLabel = $('#fanLabel'), chLine = $('#chiapasLine');
    const nodesC = $$('.node--c'), nodeM = $('.node--m'), nodeCh = $('.node--ch');
    let cur = -1;
    ticks.push(() => {
      const p = sm(S, 'ruta', pinP(sec));
      const rp = clamp(p / 0.45);
      path.style.strokeDashoffset = L * (1 - rp);
      const pt = path.getPointAtLength(L * rp);
      dot.setAttribute('transform', `translate(${pt.x},${pt.y})`);
      dot.style.opacity = rp > 0.995 ? 0 : 1;
      const fp = clamp((p - 0.55) / 0.33);
      fan.forEach((f, i) => { f.style.strokeDashoffset = fanLen[i] * (1 - clamp(fp * 1.2 - i * 0.03)); });
      fanLabel.style.opacity = clamp((fp - 0.5) * 3);
      const cp = clamp((p - 0.9) / 0.1);
      chLine.style.opacity = cp; nodeCh.style.opacity = cp;
      nodeM.style.opacity = clamp((rp - 0.85) * 6);
      nodesC.forEach((n) => { n.style.opacity = clamp(rp * 8 + 0.15); });
      const idx = p < 0.30 ? 0 : p < 0.62 ? 1 : p < 0.90 ? 2 : 3;
      if (idx !== cur) {
        cur = idx;
        steps.forEach((s, i) => s.classList.toggle('on', i === idx));
        dots.forEach((d, i) => d.classList.toggle('on', i === idx));
      }
    });
  }

  /* ---------- 3 · Catálogo (pin horizontal en escritorio) ---------- */
  function initCatalogo() {
    const cat = $('#catalogo'), track = $('#catTrack'), view = $('#catView');
    if (!cat || !track) return;
    const cards = $$('.card', track);
    const dots = $$('#catDots li');
    let pinned = false, maxX = 0;

    const setup = () => {
      const want = isDesk() && !rm;
      cat.classList.toggle('is-pin', want);
      pinned = want;
      if (want) {
        const tw = track.scrollWidth, vw = window.innerWidth;
        maxX = Math.max(0, tw - vw);
        cat.style.height = (maxX + window.innerHeight + 60) + 'px';
      } else {
        cat.style.height = ''; track.style.transform = '';
        cards.forEach((c) => { c.style.removeProperty('--sc'); c.style.removeProperty('--op'); c.style.removeProperty('--cx'); });
      }
    };
    setup();
    window.addEventListener('resize', setup);
    window.addEventListener('load', () => { setup(); setTimeout(setup, 600); });

    ticks.push(() => {
      if (!pinned) return;
      const p = sm(S, 'cat', pinP(cat));
      track.style.transform = `translate3d(${-p * maxX}px,0,0)`;
      const vw = window.innerWidth;
      cards.forEach((c) => {
        const r = c.getBoundingClientRect();
        const off = (r.left + r.width / 2 - vw / 2) / vw;
        const a = Math.abs(off);
        c.style.setProperty('--cx', clamp(-off * 14, -8, 8).toFixed(2));
        c.style.setProperty('--sc', (1 + 0.04 * (1 - clamp(a * 2.2))).toFixed(3));
        c.style.setProperty('--op', (0.55 + 0.45 * (1 - clamp(a * 1.3))).toFixed(3));
      });
    });

    // paginación móvil
    track.addEventListener('scroll', () => {
      if (pinned) return;
      const w = cards[0].offsetWidth + 16;
      const i = clamp(Math.round(track.scrollLeft / w), 0, cards.length - 1);
      dots.forEach((d, j) => d.classList.toggle('on', j === i));
    }, { passive: true });

    // inclinación 3D al hover
    if (fine && !rm) {
      cards.forEach((c) => {
        c.addEventListener('pointermove', (e) => {
          const r = c.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          c.style.setProperty('--try', (x * 12).toFixed(2) + 'deg');
          c.style.setProperty('--trx', (-y * 12).toFixed(2) + 'deg');
        });
        c.addEventListener('pointerleave', () => { c.style.setProperty('--try', '0deg'); c.style.setProperty('--trx', '0deg'); });
      });
    }
  }

  /* ---------- 4 · Tostómetro ---------- */
  function initTostometro() {
    const sec = $('#tostado'), stage = $('#tosStage');
    if (!sec || !stage) return;
    const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
    const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const BG = [[43, 51, 32], [58, 34, 20], [21, 12, 7]];
    const GR = [[138, 154, 91], [107, 58, 31], [30, 15, 8]];
    const grad = (arr, p) => (p < 0.5 ? mix(arr[0], arr[1], p / 0.5) : mix(arr[1], arr[2], (p - 0.5) / 0.5));
    const med = $('#tlMed .clip'), dark = $('#tlDark .clip');
    const big = $('#tosBig'), label = $('#tosLabel');
    const sts = $$('.tst'), btns = $$('.slider__labels button');
    const slider = $('#tosSlider');
    const NAMES = ['Verde', 'Medio', 'Oscuro'];
    let manual = 0, cur = -1, dragging = false;

    const apply = (p) => {
      stage.style.setProperty('--p', p.toFixed(4));
      stage.style.setProperty('--bg', rgb(grad(BG, p)));
      big.style.color = rgb(grad(GR, p));
      med.style.setProperty('--t', ((1 - clamp(p / 0.5)) * 100).toFixed(2) + '%');
      dark.style.setProperty('--t', ((1 - clamp((p - 0.5) / 0.5)) * 100).toFixed(2) + '%');
      const s = p < 0.25 ? 0 : p < 0.75 ? 1 : 2;
      if (s !== cur) {
        cur = s;
        sts.forEach((e, i) => e.classList.toggle('on', i === s));
        btns.forEach((b, i) => b.classList.toggle('on', i === s));
        label.textContent = NAMES[s];
        slider.setAttribute('aria-valuenow', s);
        slider.setAttribute('aria-valuetext', NAMES[s]);
      }
    };
    apply(0);

    const range = () => sec.offsetHeight - window.innerHeight;
    const goTo = (p, smooth) => {
      if (rm) { manual = p; apply(p); return; }
      const top = sec.getBoundingClientRect().top + window.scrollY + p * range();
      window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    };
    const fromPointer = (e) => {
      const r = slider.getBoundingClientRect();
      return clamp((e.clientX - r.left - 16) / (r.width - 32));
    };
    slider.addEventListener('pointerdown', (e) => {
      dragging = true; slider.setPointerCapture(e.pointerId); goTo(fromPointer(e), false);
    });
    slider.addEventListener('pointermove', (e) => { if (dragging) goTo(fromPointer(e), false); });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      const p = fromPointer(e);
      goTo(Math.round(p * 2) / 2, true);
    };
    slider.addEventListener('pointerup', end);
    slider.addEventListener('pointercancel', () => { dragging = false; });
    slider.addEventListener('keydown', (e) => {
      const s = cur < 0 ? 0 : cur;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); goTo(Math.min(2, s + 1) / 2, true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); goTo(Math.max(0, s - 1) / 2, true); }
    });
    btns.forEach((b) => b.addEventListener('click', () => goTo(+b.dataset.stop / 2, true)));

    ticks.push(() => {
      if (rm) { apply(manual); return; }
      apply(sm(S, 'tos', pinP(sec)));
    });
  }

  /* ---------- 5 · Cifras: grano que cruza ---------- */
  function initCifras() {
    const sec = $('#cifras'), g = $('#cifG');
    if (!sec || !g || rm) return;
    ticks.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
      g.style.setProperty('--p', secP(sec).toFixed(4));
    });
  }

  /* ---------- 6 · Grano a la vista: lupa + parallax de mosaico ---------- */
  function initGrano() {
    const box = $('#lupa'), lens = $('#lens');
    if (box && lens) {
      const li = lens.firstElementChild, Z = 2.4;
      let nx = 0.5, ny = 0.45, active = false, resumeT = 0, vis = true;
      const place = () => {
        const W = box.clientWidth, H = box.clientHeight, Ls = lens.offsetWidth;
        const x = nx * W, y = ny * H;
        lens.style.transform = `translate3d(${(x - Ls / 2).toFixed(1)}px,${(y - Ls / 2).toFixed(1)}px,0)`;
        li.style.width = W * Z + 'px'; li.style.height = H * Z + 'px';
        li.style.transform = `translate3d(${(Ls / 2 - x * Z).toFixed(1)}px,${(Ls / 2 - y * Z).toFixed(1)}px,0)`;
      };
      const move = (e) => {
        const r = box.getBoundingClientRect();
        nx = clamp((e.clientX - r.left) / r.width); ny = clamp((e.clientY - r.top) / r.height);
        active = true; clearTimeout(resumeT);
        if (rm) place();
      };
      box.addEventListener('pointermove', move);
      box.addEventListener('pointerdown', move);
      const rel = () => { clearTimeout(resumeT); resumeT = setTimeout(() => { active = false; }, 1400); };
      box.addEventListener('pointerleave', rel);
      box.addEventListener('pointerup', rel);
      box.addEventListener('pointercancel', rel);
      if ('IntersectionObserver' in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(box);
      window.addEventListener('resize', place);
      place();
      if (!rm) ticks.push((now) => {
        if (!vis) return;
        if (!active) {
          const t = now / 1000;
          nx = 0.5 + 0.3 * Math.sin(t * 0.55); ny = 0.45 + 0.28 * Math.sin(t * 0.38 + 1.2);
        }
        place();
      });
    }
    const tiles = $$('[data-par]');
    if (tiles.length && !rm) {
      ticks.push(() => {
        const vh = window.innerHeight;
        tiles.forEach((t) => {
          const r = t.getBoundingClientRect();
          if (r.bottom < -50 || r.top > vh + 50) return;
          const off = ((r.top + r.height / 2) - vh / 2) / vh;
          t.style.setProperty('--py', (off * 22 * +t.dataset.par).toFixed(1) + 'px');
        });
      });
    }
  }

  /* ---------- 7 · Acordeón de segmentos ---------- */
  function initAcordeon() {
    const wrap = $('#acord');
    if (!wrap) return;
    const pans = $$('.pan', wrap);
    let idx = 0, paused = false, vis = true;
    const act = (i) => { idx = i; pans.forEach((p, j) => p.classList.toggle('is-active', j === i)); };
    pans.forEach((p, i) => {
      p.addEventListener('mouseenter', () => { if (fine) { paused = true; act(i); } });
      p.addEventListener('mouseleave', () => { paused = false; });
      p.addEventListener('focusin', () => { paused = true; act(i); });
      p.addEventListener('focusout', () => { paused = false; });
      p.addEventListener('click', () => act(i));
    });
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(wrap);
    if (!rm) setInterval(() => { if (!paused && vis && !document.hidden) act((idx + 1) % pans.length); }, 3800);
  }

  /* ---------- 8 · Cómo pedir ---------- */
  function initPedido() {
    const steps = $$('.pstep'), side = $('.ped__side'), line = $('#pedLine'), list = $('#pedSteps');
    if (!steps.length) return;
    if (rm) { steps.forEach((s) => s.classList.add('is-on')); return; }
    let L = 0;
    if (line) { L = line.getTotalLength(); line.style.strokeDasharray = L; line.style.strokeDashoffset = L; }
    ticks.push(() => {
      const vh = window.innerHeight;
      let best = 0, bd = 1e9;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - vh * 0.5);
        if (d < bd) { bd = d; best = i; }
      });
      const lr = list.getBoundingClientRect();
      const inView = lr.top < vh && lr.bottom > 0;
      if (inView) steps.forEach((s, i) => s.classList.toggle('is-on', i === best));
      if (line && side) {
        const p = clamp((vh * 0.65 - lr.top) / (lr.height * 0.9));
        line.style.strokeDashoffset = L * (1 - p);
      }
    });
  }

  /* ---------- 9 · Chiapas ---------- */
  function initChiapas() {
    const sec = $('#chiapas'), w = $('#chiWord');
    if (!sec || !w || rm) return;
    ticks.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      w.style.setProperty('--p', clamp((window.innerHeight * 0.95 - r.top) / (window.innerHeight * 0.85)).toFixed(3));
    });
  }

  /* ---------- 10 · FAQ animado ---------- */
  function initFaq() {
    $$('.q').forEach((d) => {
      const sum = $('summary', d);
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        const open = d.classList.contains('open');
        if (open) {
          d.classList.remove('open');
          setTimeout(() => { if (!d.classList.contains('open')) d.open = false; }, 800);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('open')));
        }
      });
    });
  }

  /* ---------- 11 · Formulario → WhatsApp ---------- */
  function initForm() {
    const form = $('#form');
    if (!form) return;
    const btn = $('#formBtn'), note = $('#formNote');
    if (!HAS_WA) {
      btn.hidden = true;
      note.textContent = 'Por ahora escríbenos o llámanos a los teléfonos de arriba.';
      return;
    }
    const val = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      const nombre = val('nombre');
      const cafes = $$('input[name="cafe"]:checked', form).map((c) => c.value);
      const eN = $('#e-nombre'), eC = $('#e-cafe');
      eN.textContent = ''; eC.textContent = '';
      $('#f-nombre').closest('.f').classList.remove('bad');
      if (!nombre) { eN.textContent = 'Escribe tu nombre para saber con quién hablamos.'; $('#f-nombre').closest('.f').classList.add('bad'); ok = false; }
      if (!cafes.length) { eC.textContent = 'Elige al menos un café.'; ok = false; }
      if (!ok) { (!nombre ? $('#f-nombre') : $('input[name="cafe"]', form)).focus(); return; }
      const lines = ['Hola, quiero hacer un pedido con Saruba Alimentos.', `Nombre: ${nombre}`];
      if (val('ciudad')) lines.push(`Ciudad: ${val('ciudad')}`);
      if (val('soy')) lines.push(`Soy: ${val('soy')}`);
      lines.push(`Me interesa: ${cafes.join(', ')}`);
      if (val('cantidad')) lines.push(`Cantidad aproximada: ${val('cantidad')}`);
      if (val('mensaje')) lines.push(`Mensaje: ${val('mensaje')}`);
      const a = document.createElement('a');
      a.href = waUrl(lines.join('\n')); a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    });
  }

  /* ---------- Botón flotante: globo ---------- */
  function initFab() {
    const tip = $('#wafabTip');
    if (!tip || !HAS_WA) return;
    let gone = false;
    const hide = () => { gone = true; tip.classList.remove('show'); };
    setTimeout(() => { if (!gone && window.scrollY < 600) tip.classList.add('show'); }, 6000);
    setTimeout(hide, 12500);
    window.addEventListener('scroll', () => { if (window.scrollY > 300) hide(); }, { passive: true });
  }

  /* ---------- Cursor de halo (solo puntero fino ≥ 1024) ---------- */
  function initHalo() {
    const h = $('#halo');
    if (!h || !fine || rm || !isDesk()) return;
    let x = -100, y = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY; h.classList.add('on');
      const t = e.target;
      h.classList.toggle('off', !!(t.closest && t.closest('input,textarea,select,label')));
      h.classList.toggle('big', !!(t.closest && t.closest('[data-halo]')));
    }, { passive: true });
    document.addEventListener('pointerleave', () => h.classList.remove('on'));
    ticks.push(() => {
      x = lerp(x, tx, 0.18); y = lerp(y, ty, 0.18);
      h.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    });
  }

  /* ==========================================================================
     ARRANQUE
     ========================================================================== */
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[saruba]', e); } };

  initWA();
  safe(initLoader);
  safe(initReveal);
  safe(initChrome);
  safe(initHero);
  safe(initMarquee);
  safe(initParticles);
  safe(initRuta);
  safe(initCatalogo);
  safe(initTostometro);
  safe(initCifras);
  safe(initGrano);
  safe(initAcordeon);
  safe(initPedido);
  safe(initChiapas);
  safe(initFaq);
  safe(initForm);
  safe(initFab);
  safe(initHalo);
  window.addEventListener('load', () => safe(init3D));

  // Bucle único
  let last = performance.now(), prevY = window.scrollY;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(50, now - last); last = now;
    const y = window.scrollY, dy = y - prevY; prevY = y;
    for (let i = 0; i < ticks.length; i++) {
      try { ticks[i](now, dt, dy); } catch (e) { /* un efecto roto no detiene a los demás */ }
    }
  }
  requestAnimationFrame(frame);
})();
