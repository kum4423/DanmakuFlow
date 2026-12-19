// タイムスタンプ付きコメントを video.currentTime に同期して発火する
(() => {
  const YTDM = (globalThis.YTDM = globalThis.YTDM || {});

  class Timeline {
    /**
     * @param {HTMLVideoElement} video
     * @param {(text: string) => void} emit 時刻を跨いだ時に呼ばれる
     * @param {() => boolean} canTick 広告再生中などは false を返して止める
     */
    constructor(video, emit, canTick = () => true) {
      this.video = video;
      this.emit = emit;
      this.canTick = canTick;
      this.items = []; // time 昇順
      this.keys = new Set();
      this.idx = 0;
      this.last = video.currentTime || 0;
      this.timer = 0;
      this._onSeeking = () => this._reseek(this.video.currentTime);
    }

    add(list) {
      let changed = false;
      for (const it of list) {
        const key = `${it.time}|${it.text}`;
        if (this.keys.has(key)) continue;
        this.keys.add(key);
        this.items.push(it);
        changed = true;
      }
      if (changed) {
        this.items.sort((a, b) => a.time - b.time);
        this._reseek(this.video.currentTime);
      }
    }

    // t より後の最初のアイテムへポインタを合わせる（二分探索）
    _reseek(t) {
      let lo = 0;
      let hi = this.items.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.items[mid].time <= t) lo = mid + 1;
        else hi = mid;
      }
      this.idx = lo;
      this.last = t;
    }

    _tick() {
      const v = this.video;
      if (v.paused || v.seeking || !this.canTick()) return;
      const t = v.currentTime;
      const rate = Math.max(1, v.playbackRate || 1);
      // 大きく戻った/進んだ場合はシーク扱い（発火せず位置合わせのみ）
      if (t < this.last - 0.5 || t > this.last + 3 * rate) {
        this._reseek(t);
        return;
      }
      while (this.idx < this.items.length && this.items[this.idx].time <= t) {
        this.emit(this.items[this.idx++].text);
      }
      this.last = t;
    }

    start() {
      this.video.addEventListener("seeking", this._onSeeking);
      this.timer = setInterval(() => this._tick(), 100);
    }

    stop() {
      this.video.removeEventListener("seeking", this._onSeeking);
      clearInterval(this.timer);
    }
  }

  Object.assign(YTDM, { Timeline });
})();
