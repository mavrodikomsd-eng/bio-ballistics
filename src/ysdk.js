let ysdk = null;
let lastAdMs = 0;

export function initYandexSDK() {
  const host = window.location.hostname || '';
  if (!host.includes('yandex')) return;

  const script = document.createElement('script');
  script.src = '/sdk.js';
  script.async = true;
  script.onload = () => {
    if (window.YaGames) {
      window.YaGames.init()
        .then((sdk) => {
          ysdk = sdk;
          sdk.features?.LoadingAPI?.ready?.();
        })
        .catch(() => {});
    }
  };
  document.head.appendChild(script);
}

export function maybeShowInterstitial() {
  if (!ysdk) return;
  const now = Date.now();
  if (now - lastAdMs < 120000) return;
  lastAdMs = now;
  try {
    ysdk.adv.showFullscreenAdv({});
  } catch {}
}
