// Keep one soundtrack active across the page, including the homepage selections.
document.addEventListener('play', event => {
  if (!(event.target instanceof HTMLVideoElement)) return;
  document.querySelectorAll('video').forEach(player => {
    if (player !== event.target && !player.paused) player.pause();
  });
}, true);

// Replace heavy unplayed <video> elements with lightweight poster facades until clicked
(function initVideoFacades() {
  const videos = Array.from(document.querySelectorAll('video[poster]'));
  videos.forEach(video => {
    const poster = video.getAttribute('poster');
    const src = video.getAttribute('src') || video.querySelector('source')?.getAttribute('src');
    if (!poster || !src) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'video-facade';
    const ratio = video.style.getPropertyValue('--film-ratio') || (video.width && video.height ? `${video.width}/${video.height}` : '16/9');
    btn.style.setProperty('--film-ratio', ratio);
    const label = video.getAttribute('aria-label') || '播放影片';
    btn.setAttribute('aria-label', `${label} · 点击播放`);

    const img = document.createElement('img');
    img.src = poster;
    img.alt = label;
    img.loading = 'lazy';
    img.decoding = 'async';

    const playBadge = document.createElement('span');
    playBadge.className = 'video-facade-play';
    playBadge.setAttribute('aria-hidden', 'true');
    playBadge.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

    btn.append(img, playBadge);

    btn.addEventListener('click', () => {
      const player = video.cloneNode(true);
      player.autoplay = true;
      player.preload = 'metadata';
      btn.replaceWith(player);
      const p = player.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    });

    video.replaceWith(btn);
  });
})();

document.querySelectorAll('[data-reel-carousel]').forEach(section => {
  const row = section.querySelector('.reel-row');
  const slides = Array.from(row.querySelectorAll('.reel-card'));
  const back = section.querySelector('[data-scroll-back]');
  const next = section.querySelector('[data-scroll-next]');
  const count = section.querySelector('.reel-count');
  function currentSlide() {
    const left = row.getBoundingClientRect().left;
    return slides.findIndex(slide => slide.getBoundingClientRect().right > left + 6);
  }
  function update() {
    const first = Math.max(0, currentSlide());
    const right = row.getBoundingClientRect().right;
    const last = slides.reduce((lastVisible, slide, i) =>
      slide.getBoundingClientRect().left < right - 6 ? i : lastVisible, first);
    count.textContent = (first === last ? first + 1 : (first + 1) + '–' + (last + 1)) + ' / ' + slides.length;
    back.disabled = row.scrollLeft <= 2;
    next.disabled = row.scrollWidth - row.clientWidth - row.scrollLeft <= 2;
  }
  function move(direction) {
    const index = Math.max(0,Math.min(slides.length - 1,currentSlide() + direction));
    const offset = slides[index].getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollBy({left:offset,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  row.addEventListener('keydown', e => {
    if(e.target !== row || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1);
  });
  row.addEventListener('scroll',update,{passive:true});
  new ResizeObserver(update).observe(row);
  update();
});
