// 弾幕の描画エンジン（自作・依存なし）
// - プレイヤー(#movie_player)内にオーバーレイを重ね、Web Animations API で右→左に流す
// - レーン方式: 直前の弾幕の末尾が右端から離れていればそのレーンに出せる（速度は全弾幕で共通）
(() => {
  const YTDM = (globalThis.YTDM = globalThis.YTDM || {});
  const GAP = 24; // 同一レーンで連続する弾幕の最小間隔(px)

  class DanmakuRenderer {
    constructor(settings) {
      this.s = { ...settings };
      this.layer = null;
      this.video = null;
      this.lanes = [];
      this.anims = new Set();
      this._listeners = [];
    }

    attach(player, video) {
      this.detach();
      this.video = video;
      const layer = document.createElement("div");
      layer.className = "ytdm-layer";
      player.appendChild(layer);
      this.layer = layer;
      this._applyLayerStyle();

      const on = (type, fn) => {
        video.addEventListener(type, fn);
        this._listeners.push([type, fn]);
      };
      on("pause", () => this._eachAnim((a) => a.pause()));
      on("play", () => this._eachAnim((a) => a.play()));
      on("ratechange", () => this._eachAnim((a) => (a.playbackRate = video.playbackRate || 1)));
    }

    detach() {
      this.clear();
      for (const [type, fn] of this._listeners) this.video?.removeEventListener(type, fn);
      this._listeners = [];
      this.layer?.remove();
      this.layer = null;
      this.video = null;
    }

    setSettings(patch) {
      Object.assign(this.s, patch);
      this._applyLayerStyle();
      if (!this.s.enabled) this.clear();
    }

    _applyLayerStyle() {
      if (!this.layer) return;
      this.layer.style.opacity = String(this.s.opacity);
      this.layer.style.display = this.s.enabled ? "" : "none";
    }

    _eachAnim(fn) {
      for (const a of this.anims) fn(a);
    }

    clear() {
      for (const a of this.anims) a.cancel();
      this.anims.clear();
      this.layer?.replaceChildren();
      this.lanes = [];
    }

    /** 弾幕を1つ流す。出せなければ false（レーン満杯・上限超過など） */
    spawn(text) {
      if (!this.s.enabled || !this.layer || !text) return false;
      if (this.anims.size >= this.s.maxOnScreen) return false;

      const box = this.layer.getBoundingClientRect();
      const W = box.width;
      const H = box.height;
      if (W < 100 || H < 100) return false;

      const lineH = Math.round(this.s.fontSize * 1.35);
      const laneCount = Math.max(1, Math.floor((H * this.s.area) / 100 / lineH));

      let lane = -1;
      for (let i = 0; i < laneCount; i++) {
        const last = this.lanes[i];
        if (!last || !last.isConnected || last.getBoundingClientRect().right - box.left < W - GAP) {
          lane = i;
          break;
        }
      }
      if (lane < 0) return false;

      const el = document.createElement("span");
      el.className = "ytdm-item";
      el.textContent = text;
      el.style.fontSize = `${this.s.fontSize}px`;
      el.style.top = `${lane * lineH}px`;
      this.layer.appendChild(el);
      this.lanes[lane] = el;

      const w = el.offsetWidth;
      // 速度 = W / duration(px/s) で共通。長い弾幕ほど横断時間が伸びる
      const durationMs = this.s.duration * 1000 * ((W + w) / W);
      const anim = el.animate(
        [{ transform: `translate3d(${W}px,0,0)` }, { transform: `translate3d(${-w}px,0,0)` }],
        { duration: durationMs, easing: "linear", fill: "forwards" },
      );
      anim.playbackRate = this.video?.playbackRate || 1;
      if (this.video?.paused) anim.pause();
      this.anims.add(anim);
      anim.onfinish = () => {
        this.anims.delete(anim);
        el.remove();
      };
      return true;
    }
  }

  Object.assign(YTDM, { DanmakuRenderer });
})();
