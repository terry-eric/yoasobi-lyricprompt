(function () {
  'use strict';
  const button = document.getElementById('homeInstall');
  const help = document.getElementById('installHelp');
  const steps = document.getElementById('installHelpSteps');
  const standalone = matchMedia('(display-mode: standalone)');
  let installPrompt;

  function syncButton() {
    button.hidden = standalone.matches || navigator.standalone === true;
  }

  function showHelp() {
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent)
      || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (ios) {
      steps.textContent = '在 Safari 點「分享」，選「加入主畫面」。若有「以網頁 App 開啟」選項，開啟它，再點「新增」。';
    } else if (/Android/i.test(navigator.userAgent)) {
      steps.textContent = '在 Chrome 的⋮選單選「安裝應用程式」或「加入主畫面」。';
    } else {
      steps.textContent = '在 Chrome 或 Edge 點網址列的安裝圖示，或從瀏覽器選單安裝此網站。';
    }
    help.showModal();
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    button.hidden = true;
  });
  standalone.addEventListener('change', syncButton);
  syncButton();

  button.addEventListener('click', async () => {
    if (!installPrompt) {
      showHelp();
      return;
    }
    const event = installPrompt;
    installPrompt = null;
    button.disabled = true;
    try {
      await event.prompt();
      const {outcome} = await event.userChoice;
      if (outcome === 'accepted') button.hidden = true;
    } catch {
      showHelp();
    } finally {
      button.disabled = false;
    }
  });
})();
