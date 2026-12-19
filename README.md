# DanmakuFlow

YouTube専用のFirefoxアドオン。ニコニコ動画風の流れるコメント（弾幕）を表示します。
バックエンドなし、すべてブラウザ内で完結します。

## 仕組み

| 場面 | コメントの取得 | 発火 |
|---|---|---|
| ライブ / チャットリプレイ | `live_chat` iframe 内の `MutationObserver` で新着を検知 → `postMessage` で親フレームへ | 受信したらキューに積んで流す |
| 通常動画 | watchページの HTML から `ytInitialData` / `INNERTUBE_CONTEXT` を抽出 → コメント用 continuation token → `POST /youtubei/v1/next` をページ送り | コメント本文の `mm:ss` / `h:mm:ss` を抽出し、`video.currentTime` がその時刻を跨いだら流す |

- タイムスタンプのないコメントは流しません。
- 描画は自作（`src/renderer.js`）。Web Animations API とレーン方式で、DanMageのコードは流用していません。
- 削除したもの（元々含めていません）: Twitch/Kick/Crunchyroll、danmage.com通信、コメント投稿・保存、7tv。

## 使い方

```bash
npm install          # web-ext を入れる（任意）
npm test             # ロジックの単体テスト（依存なし: node test/run.js）
npm run lint         # web-ext lint
npm start            # Firefoxを起動して読み込む
npm run build        # web-ext-artifacts/ に zip を作る
```

手動で読み込む場合: Firefoxで `about:debugging#/runtime/this-firefox` → 「一時的なアドオンを読み込む」→ `manifest.json` を選択。

設定（不透明度・文字サイズ・速度・表示範囲・取得ページ数）はツールバーのアイコンから変更できます。

## ファイル構成

```
manifest.json          MV3 / Firefox 140+
src/common.js          設定の読み書き
src/timestamps.js      コメント本文 → {time, text}
src/innertube.js       watchページ解析 / InnerTube /next のページ送り
src/timeline.js        currentTime に同期した発火（シーク・一時停止・広告対応）
src/renderer.js        弾幕の描画エンジン
src/content.js         司令塔（SPA遷移検知・モード切替）
src/chat-observer.js   live_chat iframe 内のチャット監視
popup/                 設定UI
test/run.js            単体テスト
```

## 注意・既知の制限

- YouTubeの内部構造（DOM・InnerTubeのレスポンス）は予告なく変わります。壊れた場合は `src/chat-observer.js` のセレクタ、`src/innertube.js` の `parseCommentsResponse` を見直してください。
- `/youtubei/v1/next` は非公式APIです。リクエスト間に400msの間隔を空け、取得ページ数も既定10ページ（約200件）に絞っています。
- コメントが大量にある動画では、人気順の上位コメントしか取得しません（並び替えは未対応）。
- `browser_specific_settings.gecko.id` は仮の値です。公開する場合は自分のIDに変更してください。
- 実際のYouTube上での動作確認はこの環境ではできていません。ロジックはモックデータでテストしています。
