(function () {
  'use strict';
  const intro = document.getElementById('siteIntro');
  const home = document.getElementById('musicHome');
  const audio = document.getElementById('entryMusicAudio');
  const prompt = document.getElementById('introConsent');
  const heading = document.getElementById('introConsentTitle');
  const playButton = document.getElementById('introPlay');
  const skipButton = document.getElementById('introSkip');
  const status = document.getElementById('introAudioStatus');
  const musicButton = document.getElementById('homeMusic');
  const musicStatus = document.getElementById('homeMusicStatus');
  const storageKey = 'lyric-prompt-entry-music-consent';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let remembered = false;
  try { remembered = localStorage.getItem(storageKey) === 'play'; } catch {}

  let starting = false;
  let entering = false;
  let waitingMessage;

  function showPrompt(message = '') {
    const wasHidden = prompt.hidden;
    prompt.hidden = false;
    intro.classList.add('has-consent');
    status.textContent = message;
    if (wasHidden) heading.focus({preventScroll: true});
  }

  function enter() {
    if (entering) return;
    entering = true;
    clearTimeout(waitingMessage);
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
    enter();
    audio.pause();
    try { localStorage.removeItem(storageKey); } catch {}
  }

  async function playOnEntry() {
    if (entering || starting || document.hidden) return;
    starting = true;
    playButton.disabled = true;
    if (prompt.hidden) {
      waitingMessage = setTimeout(() => showPrompt('正在載入背景音樂…'), 1500);
    } else {
      status.textContent = '正在播放背景音樂…';
    }
    try {
      await audio.play();
      if (entering) return;
      try { localStorage.setItem(storageKey, 'play'); } catch {}
      enter();
    } catch (error) {
      if (entering) return;
      remembered = false;
      showPrompt(error?.name === 'NotAllowedError' ? '' : '背景音樂暫時無法播放，可重試或靜音進入。');
    } finally {
      clearTimeout(waitingMessage);
      starting = false;
      playButton.disabled = false;
    }
  }

  function updateMusicButton() {
    musicButton.setAttribute('aria-pressed', String(!audio.paused && !audio.ended));
  }

  musicButton.addEventListener('click', async () => {
    musicStatus.textContent = '';
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }
    try { await audio.play(); } catch {
      musicStatus.textContent = '背景音樂暫時無法播放。';
    }
  });
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updateMusicButton);
  new MutationObserver(() => {
    if (home.hidden) audio.pause();
  }).observe(home, {attributeFilter: ['hidden']});

  playButton.addEventListener('click', playOnEntry);
  skipButton.addEventListener('click', enterSilently);
  intro.addEventListener('cancel', event => {
    event.preventDefault();
    enterSilently();
  });
  document.addEventListener('visibilitychange', () => {
    if (remembered) void playOnEntry();
  });

  home.inert = true;
  intro.hidden = false;
  intro.showModal();
  if (remembered) void playOnEntry();
  else showPrompt();
})();
