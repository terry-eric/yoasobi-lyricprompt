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
    let ready = false;
    let waiting = true;
    let usingFallback = false;
    const script = document.createElement('script');
    const entrance = new AbortController();
    const {signal} = entrance;

    function playOnEntry() {
      if (ready && !signal.aborted && !home.hidden && !document.hidden) controller.play();
    }

    function retryOnInteraction(event) {
      if (!ready || !event.isTrusted || navigator.userActivation?.isActive === false) return;
      playOnEntry();
      entrance.abort();
    }

    home.addEventListener('click', retryOnInteraction, {signal});
    home.addEventListener('keydown', retryOnInteraction, {signal});
    document.addEventListener('visibilitychange', playOnEntry, {signal});

    function syncFallback() {
      if (home.hidden) player.replaceChildren();
      else if (!player.firstElementChild) player.append(fallback.content.cloneNode(true));
    }

    function showFallback() {
      if (!waiting) return;
      waiting = false;
      usingFallback = true;
      entrance.abort();
      clearTimeout(timeout);
      player.replaceChildren();
      syncFallback();
    }

    const timeout = setTimeout(showFallback, 8000);
    const onHomeChange = new MutationObserver(() => {
      if (usingFallback) syncFallback();
      else if (home.hidden) {
        entrance.abort();
        controller?.pause();
      }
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
          embed.addListener('playback_update', ({data}) => {
            if (!data.isPaused && data.position > 0) entrance.abort();
          });
          embed.addListener('ready', () => {
            ready = true;
            playOnEntry();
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
  startEntryMusic();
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
    }, reduced.matches ? 0 : 850);
  }
  document.addEventListener('keydown', event => { if (event.key === 'Escape') enter(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) enter(); });
  setTimeout(enter, reduced.matches ? 0 : 1500);
})();
