(() => {
  const player = document.querySelector('#film-player');
  if (!player) return;
  const cues = [...document.querySelectorAll('[data-cue]')];
  const update = () => {
    const current = cues.filter(a => +a.dataset.cue <= player.currentTime).pop();
    cues.forEach(a => a.setAttribute('aria-current', String(a === current)));
  };
  player.addEventListener('timeupdate', update);
  function seek(play) {
    const matched = cues.find(a => a.hash === location.hash);
    if (!matched) return;
    player.currentTime = Number(matched.dataset.cue);
    update();
    if (play) {
      player.scrollIntoView({block:'center'});
      player.play().catch(() => player.focus());
    }
  }
  cues.forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    seek(true);
  }));
  window.addEventListener('hashchange', () => seek(false));
  seek(false);
})();
