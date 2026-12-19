// YouTube ページ側の司令塔（top frame）
//  - ライブ/チャットリプレイ: chat-observer.js（iframe）から postMessage で届くチャットを流す
//  - 通常動画: InnerTube でコメント取得 → タイムスタンプ時刻に currentTime が達したら流す
(async () => {
  const YTDM = globalThis.YTDM;
  const settings = await YTDM.loadSettings();
  const renderer = new YTDM.DanmakuRenderer(settings);

  let session = null; // { videoId, ctrl, mode, timeline, video, onSeeking }
  let currentId = null;

  // ---- 発射キュー: 同時刻の大量コメントを少しずつ流す ----
  const QUEUE_MAX = 40;
  const queue = [];
  function enqueue(text) {
    if (text && queue.length < QUEUE_MAX) queue.push(text);
  }
  setInterval(() => {
    const v = renderer.video;
    if (!v || !renderer.layer) return;
    if (v.paused) {
      queue.length = 0;
      return;
    }
    const text = queue.shift();
    if (text !== undefined) renderer.spawn(text);
  }, 150);

  // ---- ライブ/リプレイのチャット（iframe → top frame） ----
  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin) return;
    const d = e.data;
    if (!d || d.__ytdm !== 1 || d.type !== "chat") return;
    if (session?.mode !== "chat") return;
    enqueue(String(d.text).slice(0, 100));
  });

  // ---- ユーティリティ ----
  function getVideoId() {
    const u = new URL(location.href);
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/live\/([\w-]{11})/);
    return m ? m[1] : null;
  }

  function waitForPlayer(signal) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        if (signal.aborted || Date.now() - t0 > 15000) {
          clearInterval(iv);
          resolve(null);
          return;
        }
        const player = document.querySelector("#movie_player");
        const video = player?.querySelector("video");
        if (player && video) {
          clearInterval(iv);
          resolve({ player, video });
        }
      }, 300);
    });
  }

  function stopSession() {
    if (!session) return;
    session.ctrl.abort();
    session.timeline?.stop();
    if (session.video && session.onSeeking) {
      session.video.removeEventListener("seeking", session.onSeeking);
    }
    renderer.detach();
    queue.length = 0;
    session = null;
  }

  async function startSession(videoId) {
    stopSession();
    const ctrl = new AbortController();
    const s = { videoId, ctrl, mode: null, timeline: null, video: null, onSeeking: null };
    session = s;

    const els = await waitForPlayer(ctrl.signal);
    if (!els || session !== s) return;
    const { player, video } = els;

    renderer.attach(player, video);
    s.video = video;
    s.onSeeking = () => {
      renderer.clear();
      queue.length = 0;
    };
    video.addEventListener("seeking", s.onSeeking);

    let info;
    try {
      info = await YTDM.loadWatchInfo(videoId, ctrl.signal);
    } catch (err) {
      if (!ctrl.signal.aborted) console.warn("[DanmakuFlow] watchページの取得に失敗", err);
      return;
    }
    if (session !== s) return;

    if (info.hasChat) {
      s.mode = "chat";
      return;
    }

    s.mode = "comments";
    s.timeline = new YTDM.Timeline(
      video,
      enqueue,
      () => !player.classList.contains("ad-showing"),
    );
    s.timeline.start();

    try {
      for await (const batch of YTDM.fetchCommentPages(info, settings.maxPages, ctrl.signal)) {
        if (session !== s) return;
        const maxSec = Number.isFinite(video.duration) ? video.duration : 12 * 3600;
        s.timeline.add(batch.flatMap((c) => YTDM.extractTimestamps(c.text, maxSec)));
      }
    } catch (err) {
      if (!ctrl.signal.aborted) console.warn("[DanmakuFlow] コメント取得に失敗", err);
    }
  }

  // ---- 動画切り替え検知（YouTubeはSPAなのでページ遷移しない） ----
  function sync() {
    const id = getVideoId();
    if (id === currentId) return;
    currentId = id;
    if (id) startSession(id);
    else stopSession();
  }
  document.addEventListener("yt-navigate-finish", sync);
  setInterval(sync, 1000); // イベントを取りこぼした場合の保険
  sync();

  YTDM.onSettingsChanged((patch) => {
    Object.assign(settings, patch);
    renderer.setSettings(patch);
  });
})();
