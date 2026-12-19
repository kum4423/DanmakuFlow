// live_chat / live_chat_replay の iframe 内で動く。
// 新着チャットのテキストを親フレーム(content.js)へ postMessage する。
(() => {
  if (window.parent === window) return;

  const MSG = "yt-live-chat-text-message-renderer";
  const WARMUP_MS = 1500; // 初期表示の履歴は流さない
  const startedAt = performance.now();

  function textOf(node) {
    let out = "";
    for (const n of node.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) out += n.nodeValue;
      else if (n.nodeType === Node.ELEMENT_NODE) {
        out += n.tagName === "IMG" ? n.alt || "" : textOf(n);
      }
    }
    return out.trim();
  }

  function handle(el, attempt = 0) {
    if (attempt === 0) {
      if (el.dataset.ytdmSeen) return;
      el.dataset.ytdmSeen = "1";
      if (performance.now() - startedAt < WARMUP_MS) return;
    }
    const msg = el.querySelector("#message");
    const text = msg ? textOf(msg) : "";
    if (text) {
      window.parent.postMessage({ __ytdm: 1, type: "chat", text }, location.origin);
    } else if (attempt < 5) {
      // 要素追加直後は #message が未描画のことがあるので少し待つ
      setTimeout(() => handle(el, attempt + 1), 60);
    }
  }

  function onAdded(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches(MSG)) handle(node);
    else node.querySelectorAll?.(MSG).forEach((el) => handle(el));
  }

  function observeItems(items) {
    items.querySelectorAll(MSG).forEach((el) => (el.dataset.ytdmSeen = "1"));
    new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach(onAdded);
    }).observe(items, { childList: true });
  }

  const find = () => document.querySelector("yt-live-chat-item-list-renderer #items");
  const items = find();
  if (items) {
    observeItems(items);
  } else {
    const waiter = new MutationObserver(() => {
      const el = find();
      if (el) {
        waiter.disconnect();
        observeItems(el);
      }
    });
    waiter.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
