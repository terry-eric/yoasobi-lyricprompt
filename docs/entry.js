(function () {
  'use strict';
  const intro = document.getElementById('siteIntro');
  const home = document.getElementById('musicHome');
  if (!intro || !home) return;

  const prompt = document.getElementById('introConsent');
  const heading = document.getElementById('introConsentTitle');
  const playButton = document.getElementById('introPlay');
  const skipButton = document.getElementById('introSkip');
  const status = document.getElementById('introAudioStatus');
  const section = document.getElementById('entryMusic');
  const player = document.getElementById('entryMusicPlayer');
  const fallback = document.getElementById('entryMusicFallback');
  const storageKey = 'lyric-prompt-entry-music-consent';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let remembered = false;
  try { remembered = localStorage.getItem(storageKey) === 'play'; } catch {}

  let controller;
  let ready = false;
  let usingFallback = false;
  let starting = false;
  let playbackRequested = false;
  let playing = false;
  let entering = false;
  let playbackDeadline;

  function showPrompt(message) {
    const wasHidden = prompt.hidden;
    prompt.hidden = false;
    intro.classList.add('has-consent');
    status.textContent = message;
    playButton.disabled = !ready || starting;
    if (wasHidden) heading.focus({preventScroll: true});
  }

  function enter() {
    if (entering) return;
    entering = true;
    clearTimeout(playbackDeadline);
    intro.classList.add('is-collapsing');
    setTimeout(() => {
      intro.close();
      intro.hidden = true;
      home.inert = false;
      home.setAttribute('tabindex', '-1');
      home.focus({preventScroll: true});
    }, reduced.matches ? 0 : 850);
  }

  function enterSilently() {
    if (entering) return;
    remembered = false;
    starting = false;
    if (playbackRequested) mountFallback();
    try { localStorage.removeItem(storageKey); } catch {}
    enter();
  }

  function startPlayback() {
    if (entering || starting || !ready || document.hidden) return;
    starting = true;
    playbackRequested = true;
    playButton.disabled = true;
    status.textContent = '正在開啟背景音樂…';
    playbackDeadline = setTimeout(() => {
      starting = false;
      remembered = false;
      showPrompt('請按播放音樂並進入，或選擇靜音。');
    }, 3400);
    controller.play();
  }

  function syncFallback() {
    if (home.hidden) player.replaceChildren();
    else if (!player.firstElementChild) player.append(fallback.content.cloneNode(true));
  }

  function mountFallback() {
    usingFallback = true;
    clearTimeout(loadDeadline);
    controller?.destroy();
    player.replaceChildren();
    syncFallback();
  }

  function showFallback() {
    if (ready || usingFallback) return;
    mountFallback();
    if (!entering) showPrompt('背景音樂暫時無法載入。進入後可從「音樂」開啟播放器。');
  }

  const loadDeadline = setTimeout(showFallback, 8000);
  const onHomeChange = new MutationObserver(() => {
    if (usingFallback) syncFallback();
    else if (home.hidden && playing) controller.pause();
  });
  onHomeChange.observe(home, {attributeFilter: ['hidden']});

  window.onSpotifyIframeApiReady = api => {
    if (usingFallback) return;
    const slot = document.createElement('div');
    player.replaceChildren(slot);
    try {
      api.createController(slot, {
        width: '100%',
        height: 80,
        uri: section.dataset.spotifyUri
      }, embed => {
        if (usingFallback) {
          embed.destroy();
          return;
        }
        controller = embed;
        player.querySelector('iframe')?.setAttribute('title', 'Spotify：Interlude "Awakening"');
        embed.addListener('playback_update', ({data}) => {
            if (usingFallback) return;
            playing = !data.isPaused && data.position > 0;
            if (playing && home.hidden) {
              embed.pause();
              return;
            }
            if (!playing || entering || !playbackRequested) return;
          starting = false;
          try { localStorage.setItem(storageKey, 'play'); } catch {}
          enter();
        });
        embed.addListener('ready', () => {
          if (ready || usingFallback) return;
          ready = true;
          clearTimeout(loadDeadline);
          playButton.disabled = false;
          status.textContent = '';
          if (remembered) startPlayback();
        });
      });
    } catch {
      showFallback();
    }
  };

  playButton.addEventListener('click', startPlayback);
  skipButton.addEventListener('click', enterSilently);
  intro.addEventListener('cancel', event => {
    event.preventDefault();
    enterSilently();
  });
  document.addEventListener('visibilitychange', () => {
    if (remembered) startPlayback();
  });

  home.inert = true;
  intro.hidden = false;
  intro.showModal();
  if (!remembered) showPrompt('正在載入背景音樂…');

  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  script.addEventListener('error', showFallback, {once: true});
  document.head.append(script);
})();
