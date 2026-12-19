// 通常動画のコメント取得:
//   watchページHTML → ytInitialData / INNERTUBE_CONTEXT 抽出
//   → コメント用 continuation token → POST /youtubei/v1/next をページ送り
(() => {
  const YTDM = (globalThis.YTDM = globalThis.YTDM || {});

  function walk(root, visit) {
    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      if (node && typeof node === "object") {
        visit(node);
        if (Array.isArray(node)) {
          for (let i = node.length - 1; i >= 0; i--) stack.push(node[i]);
        } else {
          for (const key of Object.keys(node)) stack.push(node[key]);
        }
      }
    }
  }

  // str[from] が "{" の位置。対応する "}" までを返す（文字列リテラル内の括弧は無視）
  function extractBalanced(str, from) {
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = from; i < str.length; i++) {
      const c = str[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0) return str.slice(from, i + 1);
      }
    }
    return null;
  }

  function tryParse(raw) {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function parseWatchHtml(html) {
    let data = null;
    const m = /ytInitialData["']?\]?\s*=\s*\{/.exec(html);
    if (m) data = tryParse(extractBalanced(html, m.index + m[0].length - 1));

    let context = null;
    const ci = html.indexOf('"INNERTUBE_CONTEXT":');
    if (ci >= 0) context = tryParse(extractBalanced(html, html.indexOf("{", ci)));

    const apiKey = (/"INNERTUBE_API_KEY":"([^"]+)"/.exec(html) || [])[1] || null;
    const clientVersion =
      (/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/.exec(html) || [])[1] ||
      context?.client?.clientVersion ||
      "2.20240101.00.00";

    if (!context) {
      const hl = globalThis.navigator?.language?.split("-")[0] || "en";
      context = { client: { clientName: "WEB", clientVersion, hl } };
    }

    let hasChat = false;
    let commentsToken = null;
    if (data) {
      walk(data, (n) => {
        if (!hasChat && !Array.isArray(n) && "liveChatRenderer" in n) hasChat = true;
        if (!commentsToken && n.sectionIdentifier === "comment-item-section") {
          walk(n, (x) => {
            if (!commentsToken && x.continuationCommand?.token) {
              commentsToken = x.continuationCommand.token;
            }
          });
        }
      });
    }
    return { context, apiKey, clientVersion, hasChat, commentsToken };
  }

  // /youtubei/v1/next のレスポンスから { comments: [{id,text}], next } を取り出す。
  // 新形式（commentViewModel + frameworkUpdates）と旧形式（commentRenderer）の両対応。
  function parseCommentsResponse(json) {
    const comments = [];
    let next = null;

    const mutations = json?.frameworkUpdates?.entityBatchUpdate?.mutations ?? [];
    for (const mu of mutations) {
      const p = mu?.payload?.commentEntityPayload;
      const text = p?.properties?.content?.content;
      if (typeof text === "string" && text) {
        comments.push({ id: p.properties.commentId, text });
      }
    }

    walk(json, (n) => {
      const items = n.continuationItems;
      if (!Array.isArray(items)) return;
      for (const it of items) {
        const cr = it?.commentThreadRenderer?.comment?.commentRenderer;
        if (cr) {
          const text = cr.contentText?.runs
            ? cr.contentText.runs.map((r) => r.text ?? "").join("")
            : cr.contentText?.simpleText;
          if (text) comments.push({ id: cr.commentId, text });
        }
        const c = it?.continuationItemRenderer;
        if (c) {
          const token =
            c.continuationEndpoint?.continuationCommand?.token ??
            c.button?.buttonRenderer?.command?.continuationCommand?.token;
          if (token) next = token;
        }
      }
    });
    return { comments, next };
  }

  async function loadWatchInfo(videoId, signal) {
    const res = await fetch(`${location.origin}/watch?v=${encodeURIComponent(videoId)}`, {
      credentials: "same-origin",
      signal,
    });
    if (!res.ok) throw new Error(`watch page failed: ${res.status}`);
    return parseWatchHtml(await res.text());
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function* fetchCommentPages(info, maxPages, signal) {
    let token = info.commentsToken;
    let page = 0;
    while (token && page < maxPages) {
      if (signal?.aborted) return;
      const key = info.apiKey ? `&key=${encodeURIComponent(info.apiKey)}` : "";
      const res = await fetch(`${location.origin}/youtubei/v1/next?prettyPrint=false${key}`, {
        method: "POST",
        credentials: "same-origin",
        signal,
        headers: {
          "Content-Type": "application/json",
          "X-Youtube-Client-Name": "1",
          "X-Youtube-Client-Version": info.clientVersion,
        },
        body: JSON.stringify({ context: info.context, continuation: token }),
      });
      if (!res.ok) throw new Error(`InnerTube /next failed: ${res.status}`);
      const { comments, next } = parseCommentsResponse(await res.json());
      page++;
      token = next;
      yield comments;
      if (token) await sleep(400);
    }
  }

  Object.assign(YTDM, {
    walk,
    extractBalanced,
    parseWatchHtml,
    parseCommentsResponse,
    loadWatchInfo,
    fetchCommentPages,
  });
})();
