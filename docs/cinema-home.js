(() => {
  'use strict';

  const getLang = () => (typeof language === 'string' ? language : 'zh');
  const pick = obj => obj?.[getLang()] ?? obj?.zh ?? '';

  /* ========================================================================
     1. Opening Curtain Preloader (runs once per session; skipable & fail-safe)
     ======================================================================== */
  const curtain = document.querySelector('#opening-curtain');
  const curtainCount = document.querySelector('#curtain-count');
  const curtainFill = document.querySelector('#curtain-progress-fill');
  const curtainSkip = document.querySelector('#curtain-skip');

  function dismissCurtain() {
    if (!curtain || curtain.dataset.dismissed === 'true') return;
    curtain.dataset.dismissed = 'true';
    try { sessionStorage.setItem('maxyourway-intro-seen', '1'); } catch {}
    document.body.classList.remove('intro-locked');
    curtain.classList.add('is-leaving');
    setTimeout(() => {
      curtain.classList.add('is-hidden');
    }, 820);
  }

  if (curtain) {
    const skipParam = new URLSearchParams(location.search).get('skipIntro') === '1';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try { seen = sessionStorage.getItem('maxyourway-intro-seen') === '1'; } catch {}

    if (skipParam || reduced || seen) {
      curtain.classList.add('is-hidden');
      document.body.classList.remove('intro-locked');
    } else {
      curtainSkip?.addEventListener('click', dismissCurtain);
      const start = performance.now();
      const duration = 820;
      const tick = now => {
        if (curtain.dataset.dismissed === 'true') return;
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const pct = Math.round(eased * 100);
        if (curtainCount) curtainCount.textContent = String(pct).padStart(2, '0');
        if (curtainFill) curtainFill.style.width = `${pct}%`;
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          setTimeout(dismissCurtain, 140);
        }
      };
      requestAnimationFrame(tick);
      setTimeout(dismissCurtain, 1500);
    }
  }

  /* ========================================================================
     2. Hero Slideshow
     ======================================================================== */
  const heroSlidesData = [
    { zh: '01 · 澳门内港夜景航拍', zhHant: '01 · 澳門內港夜景航拍', en: '01 · Macao Inner Harbour Night Aerial' },
    { zh: '02 · 澳门新濠影汇 W 酒店套房', zhHant: '02 · 澳門新濠影滙 W 酒店套房', en: '02 · W Macau Extreme WOW Suite' },
    { zh: '03 · 澳门圣地牙哥古堡酒店', zhHant: '03 · 澳門聖地牙哥古堡酒店', en: '03 · Pousada de São Tiago Suite' },
    { zh: '04 · 澳门国际烟花汇演夜景', zhHant: '04 · 澳門國際煙花匯演夜景', en: '04 · Macao Waterfront Fireworks' },
    { zh: '05 · 澳门格兰披治大赛车', zhHant: '05 · 澳門格蘭披治大賽車', en: '05 · Macau Grand Prix' },
  ];
  const heroSlides = [...document.querySelectorAll('.hero-slide')];
  const heroDots = [...document.querySelectorAll('.hero-dot')];
  const heroCaption = document.querySelector('#hero-slide-caption');
  let heroIndex = 0;
  let heroTimer = null;

  function displayHeroSlide(nextIndex) {
    heroIndex = (nextIndex + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === heroIndex));
    heroDots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === heroIndex);
      dot.setAttribute('aria-pressed', String(i === heroIndex));
    });
    if (heroCaption && heroSlidesData[heroIndex]) {
      heroCaption.textContent = pick(heroSlidesData[heroIndex]);
    }
  }

  // Keep the current frame until Safari has decoded the entire next image.
  let slideRequest = 0;
  const heroImages = heroSlides.map(slide => slide.querySelector('img'));
  heroImages.forEach(img => {
    let retried = false;
    const retry = () => {
      if (retried) return;
      retried = true;
      const source = img.parentElement.querySelector('source');
      if (source && matchMedia(source.media).matches) source.srcset += '?retry=1';
      else img.src += '?retry=1';
    };
    img.addEventListener('error', retry);
    if (img.complete && !img.naturalWidth) retry();
  });

  function startHeroAutoplay() {
    clearTimeout(heroTimer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || heroSlides.length < 2) return;
    heroTimer = setTimeout(() => {
      for (let i = 1; i < heroSlides.length; i++) {
        const next = (heroIndex + i) % heroSlides.length;
        if (heroImages[next].complete && heroImages[next].naturalWidth) {
          setHeroSlide(next);
          return;
        }
      }
      startHeroAutoplay();
    }, 6000);
  }

  async function setHeroSlide(index) {
    const request = ++slideRequest;
    const next = (index + heroSlides.length) % heroSlides.length;
    const img = heroImages[next];
    clearTimeout(heroTimer);
    let timeout;
    try {
      const ready = await Promise.race([
        img.decode().then(() => true, () => false),
        new Promise(resolve => { timeout = setTimeout(() => resolve(false), 15000); })
      ]);
      if (request === slideRequest && ready && img.complete && img.naturalWidth) {
        displayHeroSlide(next);
      }
    } finally {
      clearTimeout(timeout);
      if (request === slideRequest) startHeroAutoplay();
    }
  }

  heroDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      setHeroSlide(idx);
    });
  });

  const heroEl = document.querySelector('#top');
  if (heroEl && heroSlides.length > 1) {
    let heroStartX = 0;
    let heroSwiping = false;
    heroEl.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      heroStartX = e.clientX;
      heroSwiping = true;
    });
    heroEl.addEventListener('pointerup', e => {
      if (!heroSwiping) return;
      heroSwiping = false;
      const dx = e.clientX - heroStartX;
      if (Math.abs(dx) > 42) {
        setHeroSlide(heroIndex + (dx < 0 ? 1 : -1));
      }
    });
  }

  displayHeroSlide(0);
  startHeroAutoplay();

  /* ========================================================================
     3. Services Full-Bleed Background Switcher
     ======================================================================== */
  const serviceCaptionData = [
    { zh: '实拍背景 · 澳门跨海大桥日落天际线', zhHant: '實拍背景 · 澳門跨海大橋日落天際線', en: 'Backdrop · Macao Cable-Stayed Bridge Sunset' },
    { zh: '实拍背景 · 澳门圣地牙哥古堡酒店套房', zhHant: '實拍背景 · 澳門聖地牙哥古堡酒店套房', en: 'Backdrop · Pousada de São Tiago, Macao' },
    { zh: '实拍背景 · 澳门皇冠假日酒店主厨专题', zhHant: '實拍背景 · 澳門皇冠假日酒店主廚專題', en: 'Backdrop · Crowne Plaza Macau Chef Film' },
  ];
  const serviceRows = [...document.querySelectorAll('.service-item')];
  const serviceTabs = [...document.querySelectorAll('[data-service-tab]')];
  const serviceBackdrops = [...document.querySelectorAll('.services-backdrop')];
  const serviceCaptionEl = document.querySelector('#services-backdrop-caption');
  let activeService = 1;

  function setActiveService(index) {
    activeService = index;
    serviceRows.forEach((row, i) => row.classList.toggle('is-active', i === activeService));
    serviceTabs.forEach((tab, i) => {
      const active = i === activeService;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    serviceBackdrops.forEach((bg, i) => bg.classList.toggle('is-active', i === activeService));
    if (serviceCaptionEl && serviceCaptionData[activeService]) {
      serviceCaptionEl.textContent = pick(serviceCaptionData[activeService]);
    }
  }

  serviceRows.forEach((row, idx) => {
    row.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') setActiveService(idx);
    });
    row.addEventListener('focusin', () => setActiveService(idx));
    row.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      setActiveService(idx);
    });
  });
  serviceTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveService(idx));
  });
  setActiveService(1);

  /* ========================================================================
     4. 3D Curved Cover-Flow Showcase (Nonlinear Inertia & Magnetic Snap)
     ======================================================================== */
  const cfViewport = document.querySelector('#coverflow-viewport');
  const cfCards = [...document.querySelectorAll('.coverflow-card')];
  const cfPrev = document.querySelector('#coverflow-prev');
  const cfNext = document.querySelector('#coverflow-next');
  const cfCount = document.querySelector('#coverflow-count');

  let cfPos = 0;
  let cfVel = 0;
  let cfTarget = null;
  let cfMode = 'idle'; // 'idle' | 'dragging' | 'coasting' | 'snapping'
  let cfRafId = null;
  let cfLastTime = 0;
  let suppressClickUntil = 0;

  function wrapDelta(delta, total) {
    return ((delta % total) + total + total / 2) % total - total / 2;
  }

  function renderCoverflow() {
    const total = cfCards.length;
    if (!total) return;
    const compact = window.innerWidth < 720;
    const stepX = compact ? 160 : 238;

    cfCards.forEach((card, i) => {
      const offset = wrapDelta(i - cfPos, total);
      const abs = Math.abs(offset);
      const visible = abs < 3.85;

      const translateX = offset === 0
        ? 0
        : Math.sign(offset) * (stepX * abs - (compact ? 8 : 14) * Math.pow(Math.min(abs, 3.8), 1.6));
      const translateZ = -Math.pow(abs, 1.15) * (compact ? 115 : 155);
      const rotateY = offset === 0 ? 0 : -Math.sign(offset) * Math.min(44, Math.pow(abs, 0.85) * 24);
      const scale = Math.max(0.64, 1 - Math.pow(abs, 0.92) * 0.135);

      let opacity = 0;
      if (visible) {
        opacity = abs <= 2.6
          ? Math.max(0.45, 1 - abs * 0.2)
          : Math.max(0, ((3.85 - abs) / 1.25) * 0.48);
      }
      const brightness = Math.max(0.38, 1 - abs * 0.2);

      card.style.opacity = String(opacity);
      card.style.zIndex = String(Math.round(100 - abs * 10));
      card.style.pointerEvents = visible ? 'auto' : 'none';
      card.style.filter = `brightness(${brightness})`;
      card.style.transform = `translate(-50%, -50%) translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
      card.classList.toggle('is-center', abs < 0.35);
      card.setAttribute('aria-hidden', String(!visible));
    });

    if (cfCount) {
      const activeIdx = ((Math.round(cfPos) % total) + total) % total;
      cfCount.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
  }

  function stopCoverflowLoop() {
    if (cfRafId !== null) {
      cancelAnimationFrame(cfRafId);
      cfRafId = null;
    }
  }

  function tickCoverflow(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - cfLastTime) / 1000));
    cfLastTime = now;

    if (cfMode === 'coasting') {
      cfVel -= Math.sign(cfVel) * (cfVel * cfVel * 0.14) * dt;
      cfVel *= Math.pow(0.925, dt * 60);
      cfPos += cfVel * dt;

      if (Math.abs(cfVel) < 1.35) {
        cfTarget = Math.round(cfPos + cfVel * 0.24);
        cfMode = 'snapping';
      }
    }

    if (cfMode === 'snapping' && cfTarget !== null) {
      const acc = (cfTarget - cfPos) * 38 - cfVel * 12.8;
      cfVel += acc * dt;
      cfPos += cfVel * dt;

      if (Math.abs(cfTarget - cfPos) < 0.0012 && Math.abs(cfVel) < 0.004) {
        cfPos = cfTarget;
        cfVel = 0;
        cfTarget = null;
        cfMode = 'idle';
      }
    }

    renderCoverflow();

    if (cfMode === 'coasting' || cfMode === 'snapping') {
      cfRafId = requestAnimationFrame(tickCoverflow);
    } else {
      cfRafId = null;
    }
  }

  function startCoverflowLoop() {
    if (cfRafId !== null) return;
    cfLastTime = performance.now();
    cfRafId = requestAnimationFrame(tickCoverflow);
  }

  function snapCoverflowTo(targetPos) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stopCoverflowLoop();
      cfPos = targetPos;
      cfVel = 0;
      cfTarget = null;
      cfMode = 'idle';
      renderCoverflow();
      return;
    }
    cfTarget = targetPos;
    cfMode = 'snapping';
    startCoverflowLoop();
  }

  function stepCoverflow(delta) {
    if (!cfCards.length) return;
    const base = (cfMode === 'snapping' && cfTarget !== null) ? cfTarget : Math.round(cfPos);
    snapCoverflowTo(base + delta);
  }

  cfPrev?.addEventListener('click', () => stepCoverflow(-1));
  cfNext?.addEventListener('click', () => stepCoverflow(1));

  cfCards.forEach((card, idx) => {
    card.addEventListener('click', e => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      const delta = wrapDelta(idx - cfPos, cfCards.length);
      if (Math.abs(delta) > 0.35) {
        e.preventDefault();
        snapCoverflowTo(Math.round(cfPos + delta));
      }
    });
  });

  if (cfViewport) {
    let activePointerId = null;
    let lastDragX = 0;
    let lastDragTime = 0;
    let dragMoved = 0;

    const dragPxPerCard = () => (window.innerWidth < 720 ? 165 : 235);

    cfViewport.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      activePointerId = e.pointerId;
      lastDragX = e.clientX;
      lastDragTime = performance.now();
      dragMoved = 0;
      cfVel = 0;
      cfTarget = null;
      cfMode = 'dragging';
      stopCoverflowLoop();
      cfViewport.classList.add('is-dragging');
      try { cfViewport.setPointerCapture(e.pointerId); } catch {}
    });

    window.addEventListener('pointermove', e => {
      if (cfMode !== 'dragging' || e.pointerId !== activePointerId) return;
      const now = performance.now();
      const dx = e.clientX - lastDragX;
      const dtMs = Math.max(4, now - lastDragTime);
      const pxPerCard = dragPxPerCard();

      dragMoved += Math.abs(dx);
      const step = -dx / pxPerCard;
      cfPos += step;

      const instVel = step / (dtMs / 1000);
      cfVel = Math.max(-14, Math.min(14, cfVel * 0.62 + instVel * 0.38));

      lastDragX = e.clientX;
      lastDragTime = now;
      renderCoverflow();
    });

    const endDrag = e => {
      if (cfMode !== 'dragging' || e.pointerId !== activePointerId) return;
      activePointerId = null;
      cfViewport.classList.remove('is-dragging');
      try { cfViewport.releasePointerCapture(e.pointerId); } catch {}

      if (dragMoved > 6) {
        suppressClickUntil = performance.now() + 220;
      }

      if (performance.now() - lastDragTime > 85) {
        cfVel = 0;
      }

      if (Math.abs(cfVel) > 0.32) {
        cfMode = 'coasting';
        startCoverflowLoop();
      } else {
        snapCoverflowTo(Math.round(cfPos));
      }
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    cfViewport.addEventListener('wheel', e => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const isHorizontal = (absX > absY && absX > 1.2) || (e.shiftKey && absY > 1.2);
      if (!isHorizontal) return;

      e.preventDefault();
      const rawDelta = absX >= absY ? e.deltaX : e.deltaY;
      const scalePx = window.innerWidth < 720 ? 150 : 210;
      const impulse = rawDelta / scalePx;

      cfPos += impulse * 0.38;
      cfVel = Math.max(-11, Math.min(11, cfVel * 0.72 + impulse * 18));
      cfTarget = null;
      cfMode = 'coasting';
      renderCoverflow();
      startCoverflowLoop();
    }, { passive: false });

    cfViewport.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepCoverflow(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepCoverflow(-1); }
    });
  }

  window.addEventListener('resize', renderCoverflow);
  renderCoverflow();

  /* ========================================================================
     5. Selected Projects (Filter + Flip Cover + iPhone Mockup for Vertical)
     ======================================================================== */
  const projects = JSON.parse(document.querySelector('#home-project-data').textContent);
  const rows = [...document.querySelectorAll('.case-item')];
  const buttons = rows.map(row => row.querySelector('[data-case]'));
  const filters = [...document.querySelectorAll('[data-filter]')];
  const stage = document.querySelector('#case-stage');
  const visual = document.querySelector('.case-visual');
  const front = stage.querySelector('.case-front');
  const back = stage.querySelector('.case-back');
  const flip = stage.querySelector('.flip-button');
  const caseCounter = document.querySelector('#case-counter');
  let selected = 0;
  let request = 0;
  let category = 'all';
  const cache = new Map();

  function preload(src) {
    if (!cache.has(src)) {
      cache.set(src, new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => { cache.delete(src); resolve(false); };
        image.src = src;
        if (image.complete && image.naturalWidth) resolve(true);
      }));
    }
    return cache.get(src);
  }

  function updateProjectCopy() {
    const project = projects[selected];
    document.querySelector('#case-name').textContent = pick(project.title);
    document.querySelector('#case-label').textContent = pick(project.label);
    document.querySelector('#case-description').textContent = pick(project.description);
    document.querySelector('.case-link').href = project.href;
    if (caseCounter) {
      caseCounter.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
    }
  }

  function populateFace(face, sources, isPortrait) {
    const item = sources[0];
    if (!item) return;
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.alt || '';
    img.decoding = 'async';

    if (isPortrait) {
      const frame = document.createElement('div');
      frame.className = 'iphone-frame';
      const screen = document.createElement('div');
      screen.className = 'iphone-screen';
      const island = document.createElement('div');
      island.className = 'iphone-island';
      island.setAttribute('aria-hidden', 'true');
      screen.append(island, img);
      frame.append(screen);
      face.replaceChildren(frame);
    } else {
      face.replaceChildren(img);
    }
  }

  function unflip() {
    stage.classList.remove('is-flipped');
    flip.setAttribute('aria-pressed', 'false');
    front.inert = false;
    back.inert = true;
  }

  async function chooseProject(index, force = false, fromTap = false) {
    const token = ++request;
    if (index === selected && !force) {
      stage.removeAttribute('aria-busy');
      return;
    }
    const project = projects[index];
    const sources = [...project.front, ...(project.back.length ? project.back : project.front)];
    stage.setAttribute('aria-busy', 'true');
    const ready = await Promise.all(sources.map(item => preload(item.src)));
    if (token !== request) return;
    stage.removeAttribute('aria-busy');
    if (!ready.every(Boolean)) return;

    selected = index;
    unflip();
    stage.classList.toggle('is-portrait', Boolean(project.portrait));
    populateFace(front, project.front, Boolean(project.portrait));
    populateFace(back, project.back.length ? project.back : project.front, Boolean(project.portrait));

    buttons.forEach(btn => {
      const active = Number(btn.dataset.case) === selected;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    updateProjectCopy();

    if (fromTap && window.innerWidth <= 768) {
      buttons[selected]?.closest('.case-item')?.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    } else if (fromTap && visual && window.innerWidth <= 960 && visual.getBoundingClientRect().top < 80) {
      visual.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  buttons.forEach(btn => {
    btn.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && matchMedia('(hover: hover)').matches) {
        chooseProject(Number(btn.dataset.case));
      }
    });
    btn.addEventListener('focus', () => {
      if (matchMedia('(hover: hover)').matches) chooseProject(Number(btn.dataset.case));
    });
    btn.addEventListener('click', () => chooseProject(Number(btn.dataset.case), false, true));
  });

  flip.addEventListener('click', () => {
    const flipped = !stage.classList.contains('is-flipped');
    stage.classList.toggle('is-flipped', flipped);
    flip.setAttribute('aria-pressed', String(flipped));
    front.inert = flipped;
    back.inert = !flipped;
  });

  function setFilter(value) {
    category = ['all', 'social', 'films'].includes(value) ? value : 'all';
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === category)));
    rows.forEach((row, idx) => {
      const cats = (buttons[idx].dataset.category || '').split(/\s+/).filter(Boolean);
      row.hidden = category !== 'all' && !cats.includes(category);
    });
    if (rows[selected].hidden) {
      const firstVisible = rows.findIndex(r => !r.hidden);
      if (firstVisible !== -1) chooseProject(firstVisible);
    }
  }
  filters.forEach(btn => btn.addEventListener('click', () => setFilter(btn.dataset.filter)));
  updateProjectCopy();

  /* ========================================================================
     6. Interactive 3D Hardcover Flipbook Lookbook
     ======================================================================== */
  const spreads = [
    {
      chapter: { zh: '01 / 卷首概览', zhHant: '01 / 卷首概覽', en: '01 / Overview' },
      title: { zh: 'MaxYourWay\n2026 商业影像画册', zhHant: 'MaxYourWay\n2026 商業影像畫冊', en: 'MaxYourWay\n2026 Lookbook' },
      desc: {
        zh: '立足澳门与中山，长期服务粤港澳大湾区奢华酒店、商业空间与跨境品牌。每一组拍摄均兼顾官网美学、OTA 预订转化与社媒叙事节奏。',
        zhHant: '立足澳門與中山，長期服務粵港澳大灣區奢華酒店、商業空間與跨境品牌。每一組拍攝均兼顧官網美學、OTA 預訂轉化與社媒敘事節奏。',
        en: 'Based across Macao and Zhongshan, crafting hospitality, architectural and brand photography engineered for websites, OTA conversion and social storytelling.'
      },
      leftImg: 'assets/spaces/sofitel-waterfront.webp',
      rightImg: 'assets/spaces/pousada-suite-bedroom.webp',
      rightLabel: { zh: '澳门圣地牙哥古堡酒店 · 套房实景', zhHant: '澳門聖地牙哥古堡酒店 · 套房實景', en: 'Pousada de São Tiago · Heritage Suite' }
    },
    {
      chapter: { zh: '02 / 奢华酒店空间', zhHant: '02 / 奢華酒店空間', en: '02 / Hospitality & Suites' },
      title: { zh: '空间尺度与\n自然光影秩序', zhHant: '空間尺度與\n自然光影秩序', en: 'Spatial Proportion &\nNatural Light' },
      desc: {
        zh: '为澳门新濠影汇 W 酒店、十六浦索菲特及圣地牙哥古堡酒店定制室内视觉资产，严格校准建筑透视线与高动态范围质感。',
        zhHant: '為澳門新濠影滙 W 酒店、十六浦索菲特及聖地牙哥古堡酒店定製室內視覺資產，嚴格校準建築透視線與高動態範圍質感。',
        en: 'Architectural interiors for W Macau, Sofitel at Ponte 16 and Pousada de São Tiago — balancing perspective fidelity with warm ambient atmosphere.'
      },
      leftImg: 'assets/spaces/pousada-courtyard-pool.webp',
      rightImg: 'assets/spaces/w-macau-window-lounge.webp',
      rightLabel: { zh: '澳门新濠影汇 W 酒店 · Extreme WOW 套房', zhHant: '澳門新濠影滙 W 酒店 · Extreme WOW 套房', en: 'W Macau – Studio City · Extreme WOW Suite' }
    },
    {
      chapter: { zh: '03 / 建筑与品牌场域', zhHant: '03 / 建築與品牌場域', en: '03 / Architecture & Brand Spaces' },
      title: { zh: '让材质纹理与\n品牌调性自行发声', zhHant: '讓材質紋理與\n品牌調性自行發聲', en: 'Materiality &\nBrand Environments' },
      desc: {
        zh: '从墨白城市酒窖的拱顶光影到历史建筑立面，用沉稳中焦与广角透视勾勒线下商业空间的高级格调。',
        zhHant: '從墨白城市酒窖的拱頂光影到歷史建築立面，用沉穩中焦與廣角透視勾勒線下商業空間的高級格調。',
        en: 'From Mobai Wine Cellar vaults to European façades in Macao, capturing architectural rhythm and craftsmanship across commercial destinations.'
      },
      leftImg: 'assets/spaces/sofitel-facade.webp',
      rightImg: 'assets/spaces/mobai-barrel-room.webp',
      rightLabel: { zh: '墨白城市酒窖 · 拱顶桶陈空间', zhHant: '墨白城市酒窖 · 拱頂桶陳空間', en: 'Mobai Wine Cellar · Vaulted Barrel Room' }
    },
    {
      chapter: { zh: '04 / 人物与艺术展陈', zhHant: '04 / 人物與藝術展陳', en: '04 / Portraits & Exhibitions' },
      title: { zh: '舞台张力、红毯\n与美术馆级记录', zhHant: '舞台張力、紅毯\n與美術館級紀錄', en: 'Stage Presence, Red Carpet\n& Gallery Records' },
      desc: {
        zh: '涵盖演出后台与舞台肖像、澳门国际电影节红毯及国家艺术基金《星辰大海》展览全案纪实，另有 13 页完整人像 PDF 可下载。',
        zhHant: '涵蓋演出後台與舞台肖像、澳門國際電影節紅毯及國家藝術基金《星辰大海》展覽全案紀實，另有 13 頁完整人像 PDF 可下載。',
        en: 'Covering stage and celebrity portraiture, Macao International Movie Festival red carpets, and the Starry Sea museum exhibition.'
      },
      leftImg: 'assets/events/wang-weibo-03.webp',
      rightImg: 'assets/exhibitions/zhang-xizhi-gallery-800.webp',
      rightLabel: { zh: '张曦之《星辰大海》· 澳科大美术馆', zhHant: '張曦之《星辰大海》· 澳科大美術館', en: 'Zhang Xizhi · MUST Art Museum' }
    },
    {
      chapter: { zh: '05 / 静物与城市夜色', zhHant: '05 / 靜物與城市夜色', en: '05 / Culinary & Nightscapes' },
      title: { zh: '微距餐饮质感\n与大型节庆盛景', zhHant: '微距餐飲質感\n與大型節慶盛景', en: 'Culinary Detail &\nFestival Nightscapes' },
      desc: {
        zh: '面向本地品牌餐饮门店与大型城市活动，兼顾产品主图清晰度与长曝光城市夜景氛围，交付全规格商业图库。',
        zhHant: '面向本地品牌餐飲門店與大型城市活動，兼顧產品主圖清晰度與長曝光城市夜景氛圍，交付全規格商業圖庫。',
        en: 'Crisp culinary still life for local eateries alongside dramatic long-exposure coverage of Macao international waterfront fireworks.'
      },
      leftImg: 'assets/library/clerigos-sandwich.webp',
      rightImg: 'assets/fireworks.webp',
      rightLabel: { zh: '澳门旅游塔海岸线 · 国际烟花汇演', zhHant: '澳門旅遊塔海岸線 · 國際煙花匯演', en: 'Macao Tower Waterfront · Fireworks Coverage' },
      fireworksCrop: true
    },
    {
      chapter: { zh: '06 / 国际赛事纪实', zhHant: '06 / 國際賽事紀實', en: '06 / Motorsport & Major Events' },
      title: { zh: '街道赛道速度\n与高速追焦现场', zhHant: '街道賽道速度\n與高速追焦現場', en: 'Street Circuit Speed &\nTrackside Motion' },
      desc: {
        zh: '记录第 71 届澳门格兰披治大赛车东望洋赛道现场，涵盖 GT 赛、房车赛、摩托车大奖赛与看台氛围。',
        zhHant: '記錄第 71 屆澳門格蘭披治大賽車東望洋賽道現場，涵蓋 GT 賽、房車賽、電單車大獎賽與看台氛圍。',
        en: 'Trackside coverage of the 71st Macau Grand Prix at Guia Circuit across GT, touring cars, motorcycle racing and grandstands.'
      },
      leftImg: 'assets/events/gp-track-71.webp',
      rightImg: 'assets/events/gp-hero-gt3.webp',
      rightLabel: { zh: '第 71 届澳门格兰披治大赛车 · 东望洋赛道', zhHant: '第 71 屆澳門格蘭披治大賽車 · 東望洋賽道', en: '71st Macau Grand Prix · Guia Circuit' }
    }
  ];

  const bookEl = document.querySelector('#flipbook-book');
  const fbChapter = document.querySelector('#fb-chapter');
  const fbPageNum = document.querySelector('#fb-page-num');
  const fbTitle = document.querySelector('#fb-title');
  const fbDesc = document.querySelector('#fb-desc');
  const fbLeftImg = document.querySelector('#fb-left-img');
  const fbRightImg = document.querySelector('#fb-right-img');
  const fbRightLabel = document.querySelector('#fb-right-label');
  const fbCounter = document.querySelector('#flipbook-counter');
  const fbPrev = document.querySelector('#flipbook-prev');
  const fbNext = document.querySelector('#flipbook-next');
  let fbIndex = 0;

  function renderFlipbook(direction = null) {
    const spread = spreads[fbIndex];
    if (!spread) return;
    if (direction && bookEl) {
      bookEl.classList.remove('is-turning-next', 'is-turning-prev');
      void bookEl.offsetWidth;
      bookEl.classList.add(direction === 'next' ? 'is-turning-next' : 'is-turning-prev');
    }
    if (fbChapter) fbChapter.textContent = pick(spread.chapter);
    if (fbPageNum) fbPageNum.textContent = `P.${String(fbIndex * 2 + 1).padStart(2, '0')}–${String(fbIndex * 2 + 2).padStart(2, '0')}`;
    if (fbTitle) fbTitle.textContent = pick(spread.title);
    if (fbDesc) fbDesc.textContent = pick(spread.desc);
    if (fbLeftImg) fbLeftImg.src = spread.leftImg;
    if (fbRightImg) {
      fbRightImg.src = spread.rightImg;
      fbRightImg.classList.toggle('crop-fireworks', Boolean(spread.fireworksCrop));
    }
    if (fbRightLabel) fbRightLabel.textContent = pick(spread.rightLabel);
    if (fbCounter) fbCounter.textContent = `${String(fbIndex + 1).padStart(2, '0')} / ${String(spreads.length).padStart(2, '0')}`;
  }

  fbPrev?.addEventListener('click', () => {
    fbIndex = (fbIndex - 1 + spreads.length) % spreads.length;
    renderFlipbook('prev');
  });
  fbNext?.addEventListener('click', () => {
    fbIndex = (fbIndex + 1) % spreads.length;
    renderFlipbook('next');
  });
  document.querySelector('#flipbook-page-right')?.addEventListener('click', () => {
    fbIndex = (fbIndex + 1) % spreads.length;
    renderFlipbook('next');
  });

  if (bookEl) {
    let fbStartX = 0;
    let fbSwiping = false;
    bookEl.addEventListener('pointerdown', e => {
      fbStartX = e.clientX;
      fbSwiping = true;
    });
    bookEl.addEventListener('pointerup', e => {
      if (!fbSwiping) return;
      fbSwiping = false;
      const dx = e.clientX - fbStartX;
      if (Math.abs(dx) > 42) {
        if (dx < 0) {
          fbIndex = (fbIndex + 1) % spreads.length;
          renderFlipbook('next');
        } else {
          fbIndex = (fbIndex - 1 + spreads.length) % spreads.length;
          renderFlipbook('prev');
        }
      }
    });
  }
  renderFlipbook();

  /* ========================================================================
     6B. Mobile Studio Copy Expand/Collapse
     ======================================================================== */
  const aboutGlass = document.querySelector('#about-glass');
  const aboutToggle = document.querySelector('#about-toggle');
  function syncAboutToggle() {
    if (!aboutGlass || !aboutToggle) return;
    const expanded = aboutGlass.classList.contains('is-expanded');
    aboutToggle.setAttribute('aria-expanded', String(expanded));
    const span = aboutToggle.querySelector('span') || aboutToggle;
    span.textContent = expanded
      ? pick({ zh: '收起介绍 ↑', zhHant: '收起介紹 ↑', en: 'Show less ↑' })
      : pick({ zh: '展开工作室介绍 ↓', zhHant: '展開工作室介紹 ↓', en: 'Read more ↓' });
  }
  aboutToggle?.addEventListener('click', () => {
    aboutGlass?.classList.toggle('is-expanded');
    syncAboutToggle();
  });
  syncAboutToggle();

  /* ========================================================================
     7. Scroll Progress Gauge + Sync on Language Change
     ======================================================================== */
  const gaugeFill = document.querySelector('#scroll-gauge-fill');
  const gaugePct = document.querySelector('#scroll-gauge-pct');

  function updateScrollGauge() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));
    if (gaugeFill) gaugeFill.style.height = `${pct}%`;
    if (gaugePct) gaugePct.textContent = `${String(pct).padStart(2, '0')}%`;
  }
  window.addEventListener('scroll', updateScrollGauge, { passive: true });
  window.addEventListener('resize', updateScrollGauge);
  updateScrollGauge();

  window.addEventListener('maxyourway:langchange', () => {
    displayHeroSlide(heroIndex);
    setActiveService(activeService);
    updateProjectCopy();
    renderFlipbook();
    syncAboutToggle();
  });
})();
