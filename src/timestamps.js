// コメント本文から mm:ss / h:mm:ss を抽出して { time(秒), text } の配列にする
(() => {
  const YTDM = (globalThis.YTDM = globalThis.YTDM || {});

  // 例: 1:23 / 12:34 / 1:02:03（前後が数字や ":" の場合は対象外）
  const TS = /(?<![\d:])(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)(?![\d:])/g;
  const EDGE = /^[\s\-–—~〜:：|・]+|[\s\-–—~〜:：|・]+$/g;
  const EMPTY_BRACKETS = /[(\[（【]\s*[)\]）】]/g;

  function clean(s) {
    return s
      .replace(TS, " ")
      .replace(EMPTY_BRACKETS, " ")
      .replace(/\s+/g, " ")
      .replace(EDGE, "");
  }

  function truncate(s, max = 60) {
    const chars = [...s];
    return chars.length > max ? chars.slice(0, max - 1).join("") + "…" : s;
  }

  function toSeconds(m) {
    const h = m[1] ? Number(m[1]) : 0;
    return h * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }

  /**
   * 行ごとにタイムスタンプを探し、その行のタイムスタンプ以外の文字列を弾幕テキストにする。
   * 行に文字が残らない場合は、コメント全体（タイムスタンプ除去後）を使う。
   */
  function extractTimestamps(text, maxSeconds = Infinity) {
    const results = [];
    const whole = truncate(clean(String(text)));
    for (const line of String(text).split(/\r?\n/)) {
      const times = new Set();
      for (const m of line.matchAll(TS)) {
        const t = toSeconds(m);
        if (t <= maxSeconds) times.add(t);
      }
      if (times.size === 0) continue;
      const label = truncate(clean(line)) || whole;
      if (!label) continue;
      for (const time of times) results.push({ time, text: label });
    }
    return results;
  }

  Object.assign(YTDM, { extractTimestamps });
})();
