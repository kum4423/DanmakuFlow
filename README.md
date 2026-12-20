<div align="center">

[![DanmakuFlowのアイコン](https://github.com/kum4423/DanmakuFlow/raw/main/docs/icon.png)](https://github.com/kum4423/DanmakuFlow/blob/main/docs/icon.png)

# DanmakuFlow

**YouTubeにニコニコ動画風の流れるコメント（弾幕）を表示するFirefoxアドオン。**<br>
独自のサーバーは使わず、すべてブラウザの中だけで動きます。

![Firefox](https://img.shields.io/badge/Firefox-140%2B-FF7139?style=flat-square&logo=firefoxbrowser&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4A90D9?style=flat-square)
![YouTube](https://img.shields.io/badge/YouTube-only-FF0000?style=flat-square&logo=youtube&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

[![Firefox Add-ons 入手する](https://img.shields.io/badge/Firefox%20Add--ons-%E3%81%A7%E5%85%A5%E6%89%8B-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/ja/firefox/addon/danmakuflow/)

[![弾幕の表示例。暗い背景の上を、右から左へ日本語のコメントが流れている](https://github.com/kum4423/DanmakuFlow/raw/main/docs/main.png)](https://github.com/kum4423/DanmakuFlow/blob/main/docs/main.png)

画面はサンプルです（映像は背景の見本、コメントは例です。YouTubeの画面そのものではなく、このアドオンの描画部分で作っています）。
</div>

---

## ✨ できること

| | 機能 | 内容 |
|---|---|---|
| 🔴 | ライブ配信 | チャット欄に届いた新着メッセージを、弾幕にして流します。チャットリプレイも同じです |
| 🎬 | 通常の動画 | コメント欄のうち、`1:23` のような**タイムスタンプ付き**のものを、その時刻に再生が来たときに流します |
| ⏯️ | 再生との同期 | 一時停止で止まり、再生速度に合わせて流れ、シークすると流れ直します |
| 📺 | 広告 | 広告の再生中は表示しません |
| 🎛️ | 設定 | 不透明度・文字サイズ・速度・表示範囲を変えられます |
| 🔒 | プライバシー | 通信先は `youtube.com` だけです。保存するのは設定だけです |

タイムスタンプのないコメントは、通常の動画では流れません。音楽やゲーム実況のようにタイムスタンプ付きコメントが多い動画ほどにぎやかになります。

## 🎛️ 設定画面

ツールバーの DanmakuFlow のアイコンを押すと、設定画面が開きます。変更はすぐに反映されます。

[![DanmakuFlowの設定画面。弾幕の表示、不透明度、文字サイズ、流れる時間、表示範囲、コメント取得ページ数のスライダーが並んでいる](https://github.com/kum4423/DanmakuFlow/raw/main/docs/popup.png)](https://github.com/kum4423/DanmakuFlow/blob/main/docs/popup.png)

| 設定 | 内容 |
|---|---|
| 弾幕を表示 | オン／オフ |
| 不透明度 | コメントの濃さ |
| 文字サイズ | 14〜48px |
| 流れる時間 | 画面を横切る秒数。短いほど速くなります |
| 表示範囲 | 画面の上から何％の範囲に流すか |
| コメント取得ページ数 | 通常動画で取得するコメントの量。1ページで約20件です。次に開く動画から反映されます |

## 🚀 はじめかた

Firefox 140 以降で使えます。

**Firefox Add-ons からインストール（おすすめ）**

1. [DanmakuFlow の Firefox Add-ons のページ](https://addons.mozilla.org/ja/firefox/addon/danmakuflow/)を開きます。
2. 「Firefoxへ追加」を押し、確認の画面で「追加」を押します。

新しいバージョンが公開されると、自動で更新されます。

ここから下は、ソースコードから入れたい人向けの方法です。

**とりあえず試す（一時的に読み込む）**

1. このリポジトリを手元に用意します。`git clone https://github.com/kum4423/DanmakuFlow.git` するか、GitHubの「Code」→「Download ZIP」で取得して展開してください。
2. Firefoxで `about:debugging#/runtime/this-firefox` を開きます。
3. 「一時的なアドオンを読み込む」を押し、`manifest.json` を選びます。

一時的な読み込みは、Firefoxを閉じると消えます。

**ソースから署名して使う**

Mozillaの開発者アカウントでAPIキーを取り、非公開（unlisted）で署名します。

```bash
npm install
npx web-ext sign --channel=unlisted --api-key=<JWT issuer> --api-secret=<JWT secret>
```

できあがった `.xpi` を Firefox にドラッグ＆ドロップすると、通常のアドオンとして入ります。

**更新**

Firefox Add-ons から入れた場合は、自動で更新されます。ソースから入れた場合は、`git pull` するか、ZIPを取り直します。一時的に読み込んでいる場合は、`about:debugging` のアドオンの欄で「再読み込み」を押してください。署名した `.xpi` は、新しく署名したものを入れ直します。

## 🎮 使い方

1. YouTubeで動画かライブ配信を開きます。
2. 動画の上にコメントが流れます。
3. 流れない場合は、ツールバーのアイコンを押して「弾幕を表示」がオンか確認してください。

| 操作 | 動き |
|---|---|
| 動画を一時停止する | 流れているコメントも止まります |
| 再生速度を変える | コメントの流れる速さも変わります |
| シークする | 画面のコメントを消し、移動先の時刻から流し直します |
| 次の動画を開く | 自動で切り替わり、ページの再読み込みは要りません |
| ツールバーのアイコンを押す | 設定画面が開きます |

## 🛠️ 困ったときは

**コメントが流れない（ライブ）**
ページを再読み込みしてください。それでも流れない場合は、チャット欄を非表示にしていないか確認してください。

**コメントが流れない（通常の動画）**
その動画のコメント欄に、タイムスタンプ付きのコメントがない可能性があります。コメントが無効になっている動画でも流れません。

**コメントが少ない**
取得するのは、人気順の上位コメントだけです。「コメント取得ページ数」を増やすと増えますが、YouTubeへのリクエストも増えます。

**急に動かなくなった**
YouTubeの画面やデータの形式が変わると、動かなくなることがあります。Firefoxの開発者ツール（F12）のコンソールに `[DanmakuFlow]` で始まるメッセージが出ていれば、Issueに貼ってください。

**制限事項**

- 対応しているのは YouTube（`www.youtube.com`）だけです。
- 通常の動画では、タイムスタンプのないコメントは流れません。
- 通常の動画のコメントは、`/youtubei/v1/next`（非公式のAPI）で取得しています。リクエストの間隔を400ms空け、取得ページ数も絞っています。

**アンインストール**

Firefox Add-ons から入れた場合と、署名して入れた場合は、`about:addons` から削除します。一時的に読み込んだ場合は、`about:debugging` で「削除」を押すか、Firefoxを閉じてください。どの場合も、設定も一緒に消えます。

## 👩‍💻 開発者向け

```bash
npm test         # ロジックの単体テスト（依存なし）
npm install      # 以下のコマンドに必要な web-ext を入れる（初回のみ）
npm run lint     # web-ext lint
npm start        # Firefoxを起動して読み込む
npm run build    # web-ext-artifacts/ に zip を作る
```

**仕組み**

- ライブ：`live_chat` のiframeの中でチャット欄の追加を `MutationObserver` で見張り、`postMessage` で親ページに渡します。
- 通常動画：watchページのHTMLから `ytInitialData` とコメント用の continuation token を取り出し、`/youtubei/v1/next`（InnerTube）をページ送りして取得します。コメント本文の `mm:ss` / `h:mm:ss` を抜き出し、`video.currentTime` がその時刻を跨いだら流します。
- 描画：Web Animations API とレーン方式の自作です。重なりを避けて、同時表示数にも上限があります。
- 通信先は `youtube.com` だけです。独自のサーバーや解析サービスには何も送りません。保存するのは設定だけで、`storage.local` に入ります。

**ファイル構成**

```
manifest.json          MV3 / Firefox 140+
src/common.js          設定の読み書き
src/timestamps.js      コメント本文 → { time, text }
src/innertube.js       watchページの解析 / InnerTube のページ送り
src/timeline.js        currentTime に同期した発火（シーク・一時停止・広告に対応）
src/renderer.js        弾幕の描画
src/content.js         全体の制御（ページ遷移の検知・モード切り替え）
src/chat-observer.js   live_chat のiframe内のチャット監視
popup/                 設定画面
icons/                 アイコン（icon.svg が元データ、icon-*.png はそこから書き出したもの）
docs/                  READMEの画像（icon.png、main.png、popup.png）
test/run.js            単体テスト
```

## 📄 ライセンス

[MIT License](LICENSE)

ニコニコ風のコメント表示というアイデアは [DanMage](https://github.com/teststaybaka/danmage)（GPL-3.0）を参考にしました。このリポジトリのコードは新しく書いたもので、DanMageのコードは含みません。
