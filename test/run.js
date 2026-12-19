// 依存なしの簡易テスト: node test/run.js
const assert = require("node:assert/strict");
const path = require("node:path");

globalThis.navigator = globalThis.navigator || { language: "ja-JP" };
for (const f of ["timestamps", "innertube", "timeline"]) {
  require(path.join(__dirname, "..", "src", `${f}.js`));
}
const { extractTimestamps, parseWatchHtml, parseCommentsResponse, extractBalanced, Timeline } =
  globalThis.YTDM;

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${e.stack}`);
    process.exitCode = 1;
  }
}

// ---- タイムスタンプ抽出 ----
test("mm:ss と本文", () => {
  assert.deepEqual(extractTimestamps("1:23 ここ好き"), [{ time: 83, text: "ここ好き" }]);
});
test("h:mm:ss", () => {
  assert.deepEqual(extractTimestamps("1:02:03 神回"), [{ time: 3723, text: "神回" }]);
});
test("複数行・複数時刻", () => {
  const r = extractTimestamps("0:10 イントロ\n2:30 サビ\nいい曲");
  assert.deepEqual(r, [
    { time: 10, text: "イントロ" },
    { time: 150, text: "サビ" },
  ]);
});
test("タイムスタンプなしは対象外", () => {
  assert.deepEqual(extractTimestamps("最高でした"), []);
});
test("数字列・比率の誤検出をしない", () => {
  assert.deepEqual(extractTimestamps("スコアは 10:3:45:67 です"), []);
  assert.deepEqual(extractTimestamps("12345:30"), []);
});
test("動画長を超える時刻は除外", () => {
  assert.deepEqual(extractTimestamps("99:00 うそ", 600), []);
});
test("時刻のみの行は全文から本文を補う", () => {
  const r = extractTimestamps("すごい\n0:45");
  assert.deepEqual(r, [{ time: 45, text: "すごい" }]);
});
test("長文は切り詰める", () => {
  const r = extractTimestamps("1:00 " + "あ".repeat(200));
  assert.equal([...r[0].text].length, 60);
});

// ---- InnerTube 解析 ----
test("extractBalanced は文字列内の括弧を無視", () => {
  const s = 'x = {"a":"}{","b":{"c":1}}; tail';
  assert.equal(extractBalanced(s, s.indexOf("{")), '{"a":"}{","b":{"c":1}}');
});

const initialData = {
  contents: {
    twoColumnWatchNextResults: {
      results: {
        results: {
          contents: [
            {
              itemSectionRenderer: {
                sectionIdentifier: "comment-item-section",
                contents: [
                  { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: "TOKEN_COMMENTS" } } } },
                ],
              },
            },
          ],
        },
      },
    },
  },
};
const watchHtml = (data, extra = "") =>
  `<script>var ytInitialData = ${JSON.stringify(data)};</script>
   <script>ytcfg.set({"INNERTUBE_API_KEY":"KEY123","INNERTUBE_CLIENT_VERSION":"2.20260101.00.00","INNERTUBE_CONTEXT":{"client":{"clientName":"WEB","clientVersion":"2.20260101.00.00","hl":"ja"}}${extra}});</script>`;

test("watchページ解析: コメントtoken/API key/context", () => {
  const info = parseWatchHtml(watchHtml(initialData));
  assert.equal(info.commentsToken, "TOKEN_COMMENTS");
  assert.equal(info.apiKey, "KEY123");
  assert.equal(info.hasChat, false);
  assert.equal(info.context.client.clientName, "WEB");
});
test("watchページ解析: ライブチャット検出", () => {
  const data = { contents: { x: { conversationBar: { liveChatRenderer: {} } } } };
  assert.equal(parseWatchHtml(watchHtml(data)).hasChat, true);
});

test("コメント応答解析（新形式 commentViewModel）", () => {
  const json = {
    frameworkUpdates: {
      entityBatchUpdate: {
        mutations: [
          { payload: { commentEntityPayload: { properties: { commentId: "c1", content: { content: "1:00 あ" } } } } },
          { payload: { somethingElse: {} } },
        ],
      },
    },
    onResponseReceivedEndpoints: [
      {
        reloadContinuationItemsCommand: {
          continuationItems: [
            { commentThreadRenderer: { commentViewModel: { commentViewModel: { commentId: "c1" } } } },
            { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: "NEXT" } } } },
          ],
        },
      },
    ],
  };
  const r = parseCommentsResponse(json);
  assert.deepEqual(r.comments, [{ id: "c1", text: "1:00 あ" }]);
  assert.equal(r.next, "NEXT");
});

test("コメント応答解析（旧形式 commentRenderer）", () => {
  const json = {
    onResponseReceivedEndpoints: [
      {
        appendContinuationItemsAction: {
          continuationItems: [
            { commentThreadRenderer: { comment: { commentRenderer: { commentId: "o1", contentText: { runs: [{ text: "2:" }, { text: "00 やば" }] } } } } },
            { continuationItemRenderer: { button: { buttonRenderer: { command: { continuationCommand: { token: "NEXT2" } } } } } },
          ],
        },
      },
    ],
  };
  const r = parseCommentsResponse(json);
  assert.deepEqual(r.comments, [{ id: "o1", text: "2:00 やば" }]);
  assert.equal(r.next, "NEXT2");
});

// ---- Timeline ----
function fakeVideo() {
  const handlers = {};
  return {
    currentTime: 0,
    paused: false,
    seeking: false,
    playbackRate: 1,
    duration: 600,
    addEventListener: (t, f) => (handlers[t] = f),
    removeEventListener: () => {},
    fire: (t) => handlers[t]?.(),
  };
}

test("Timeline: 時刻を跨いだら一度だけ発火", () => {
  const v = fakeVideo();
  const out = [];
  const tl = new Timeline(v, (t) => out.push(t));
  tl.add([{ time: 5, text: "A" }, { time: 10, text: "B" }]);
  v.currentTime = 4.9; tl._tick();
  assert.deepEqual(out, []);
  v.currentTime = 5.1; tl._tick();
  assert.deepEqual(out, ["A"]);
  v.currentTime = 5.2; tl._tick();
  assert.deepEqual(out, ["A"]);
  v.currentTime = 7.0; tl._tick();
  v.currentTime = 9.5; tl._tick();
  v.currentTime = 10.3; tl._tick();
  assert.deepEqual(out, ["A", "B"]);
});

test("Timeline: 大きなシークでは発火せず位置合わせ、戻ると再発火", () => {
  const v = fakeVideo();
  const out = [];
  const tl = new Timeline(v, (t) => out.push(t));
  tl.add([{ time: 5, text: "A" }, { time: 100, text: "B" }, { time: 200, text: "C" }]);
  v.currentTime = 150; tl._tick(); // ジャンプ → 発火しない
  assert.deepEqual(out, []);
  v.currentTime = 199.9; tl._tick(); // 通常再生の刻み
  v.currentTime = 200.2; tl._tick();
  assert.deepEqual(out, ["C"]);
  v.currentTime = 2; v.fire("seeking"); tl._tick(); // 巻き戻し
  v.currentTime = 4.0; tl._tick();
  v.currentTime = 5.2; tl._tick();
  assert.deepEqual(out, ["C", "A"]);
});

test("Timeline: 一時停止・広告中は発火しない / 重複は除去", () => {
  const v = fakeVideo();
  const out = [];
  let ad = false;
  const tl = new Timeline(v, (t) => out.push(t), () => !ad);
  tl.add([{ time: 1, text: "A" }, { time: 1, text: "A" }]);
  assert.equal(tl.items.length, 1);
  v.paused = true; v.currentTime = 1.5; tl._tick();
  assert.deepEqual(out, []);
  v.paused = false; ad = true; tl._tick();
  assert.deepEqual(out, []);
  ad = false; v.currentTime = 1.6; tl._tick();
  assert.deepEqual(out, ["A"]);
});

console.log(`\n${passed} passed`);
