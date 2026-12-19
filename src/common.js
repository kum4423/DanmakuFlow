// 共通: 設定の読み書き（content script と popup の両方から使う）
(() => {
  const YTDM = (globalThis.YTDM = globalThis.YTDM || {});
  const api = globalThis.browser ?? globalThis.chrome;

  const DEFAULTS = {
    enabled: true,
    opacity: 0.85, // 弾幕の不透明度
    fontSize: 24, // px
    duration: 8, // 画面幅を横断する秒数（小さいほど速い）
    area: 50, // 画面上部から何%の範囲に流すか
    maxOnScreen: 80, // 同時表示数の上限
    maxPages: 10, // 通常動画: 取得するコメントのページ数（1ページ≒20件）
  };

  async function loadSettings() {
    const stored = await api.storage.local.get(DEFAULTS);
    return { ...DEFAULTS, ...stored };
  }

  function saveSettings(patch) {
    return api.storage.local.set(patch);
  }

  function onSettingsChanged(callback) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const patch = {};
      for (const key of Object.keys(changes)) patch[key] = changes[key].newValue;
      callback(patch);
    });
  }

  Object.assign(YTDM, { DEFAULTS, loadSettings, saveSettings, onSettingsChanged });
})();
