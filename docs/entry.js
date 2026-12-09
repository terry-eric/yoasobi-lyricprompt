(function () {
  'use strict';
  const intro = document.getElementById('siteIntro');
  const home = document.getElementById('musicHome');
  if (!intro || !home) return;

  function startEntryMusic() {
    const section = document.getElementById('entryMusic');
    const player = document.getElementById('entryMusicPlayer');
    const fallback = document.getElementById('entryMusicFallback');
    if (home.hidden) return;
    let controller;
    let waiting = true;
    const script = document.createElement('script');

    function showFallback() {
      if (!waiting) return;
      waiting = false;
      clearTimeout(timeout);
      player.replaceChildren(fallback.content.cloneNode(true));
    }

    const timeout = setTimeout(showFallback, 2200);
    const onHomeChange = new MutationObserver(() => {
      if (!home.hidden) return;
      onHomeChange.disconnect();
      waiting = false;
      clearTimeout(timeout);
      section.hidden = true;
      controller?.destroy();
      player.replaceChildren();
    });
    onHomeChange.observe(home, {attributeFilter: ['hidden']});

    window.onSpotifyIframeApiReady = api => {
      if (!waiting) return;
      const slot = document.createElement('div');
      player.replaceChildren(slot);
      try {
        api.createController(slot, {
          width: '100%',
          height: 80,
          uri: section.dataset.spotifyUri
        }, embed => {
          if (!waiting) {
            embed.destroy();
            return;
          }
          waiting = false;
          clearTimeout(timeout);
          controller = embed;
          player.querySelector('iframe')?.setAttribute('title', 'Spotify：Interlude "Awakening"');
          embed.addListener('ready', () => {
            if (!home.hidden && !document.hidden) embed.play();
          });
        });
      } catch {
        showFallback();
      }
    };
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    script.addEventListener('error', showFallback, {once: true});
    document.head.append(script);
  }

  intro.hidden = false;
  home.inert = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ending = false;
  function enter() {
    if (ending) return;
    ending = true;
    intro.classList.add('is-collapsing');
    setTimeout(() => {
      intro.hidden = true;
      home.inert = false;
      home.setAttribute('tabindex', '-1');
      home.focus({preventScroll: true});
      startEntryMusic();
    }, reduced.matches ? 0 : 850);
  }
  document.addEventListener('keydown', event => { if (event.key === 'Escape') enter(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) enter(); });
  setTimeout(enter, reduced.matches ? 0 : 1500);
})();
