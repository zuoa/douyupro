let dyproPresetBackup = null;

const DYPRO_PRESETS = {
  pure: {
    label: "纯净看播",
    apply(state) {
      Object.assign(state.clean, {
        ads: true, enter: true, repeat: true, noJump: true,
        keepPlay: true, showDanmaku: true, giftEffects: true, pk: true
      });
      Object.assign(state.play, { quality: true, wheel: true, audioOnly: false });
      Object.assign(state.danmaku, { plus: true, images: true, hypeRadar: true });
    }
  },
  eco: {
    label: "挂机省电",
    apply(state) {
      Object.assign(state.clean, {
        ads: true, enter: true, bg: true, repeat: true, noJump: true,
        keepPlay: true, giftEffects: true, pk: true
      });
      Object.assign(state.play, { fullscreen: false, cinema: false, audioOnly: true, p2p: true });
      Object.assign(state.danmaku, { images: false, plus: false });
    }
  },
  mod: {
    label: "房管主播",
    apply(state) {
      Object.assign(state.clean, {
        ads: true, enter: false, repeat: false, noJump: true,
        keepPlay: true, showDanmaku: true, giftEffects: false, pk: false
      });
      Object.assign(state.play, { quality: true, wheel: true, audioOnly: false });
      Object.assign(state.danmaku, {
        longer: true, plus: true, checkSend: true,
        showTime: true, highlightHost: true, hypeRadar: true
      });
    }
  }
};

function dyproApplyPreset(id) {
  const preset = DYPRO_PRESETS[id];
  if (!preset) return;
  const state = dyproLoad();
  dyproPresetBackup = dyproClone({
    clean: state.clean,
    play: state.play,
    danmaku: state.danmaku
  });
  preset.apply(state);
  dyproSave();
  dyproRefreshUI();
  dyproToast("已应用「" + preset.label + "」预设", "success", {
    replace: "preset",
    action: { label: "撤销", onClick: dyproUndoPreset }
  });
}

function dyproUndoPreset() {
  if (!dyproPresetBackup) return;
  const state = dyproLoad();
  Object.assign(state.clean, dyproPresetBackup.clean);
  Object.assign(state.play, dyproPresetBackup.play);
  Object.assign(state.danmaku, dyproPresetBackup.danmaku);
  dyproPresetBackup = null;
  dyproSave();
  dyproRefreshUI();
  dyproToast("已撤销预设", "info", { replace: "preset" });
}

function dyproApplyClean() {
  const clean = dyproLoad().clean;
  const root = document.documentElement;
  if (root) {
    root.classList.toggle("dypro-ads", !!clean.ads);
    root.classList.toggle("dypro-night", !!clean.night);
    root.classList.toggle("dypro-hide-enter", !!clean.enter);
    root.classList.toggle("dypro-hide-bg", !!clean.bg);
    root.classList.toggle("dypro-fold-repeat", !!clean.repeat);
    root.classList.toggle("dypro-no-effects", !!clean.giftEffects);
    root.classList.toggle("dypro-no-pk", !!clean.pk);
  }
  try {
    if (clean.keepPlay) localStorage.setItem("freetimed", "1");
    else localStorage.removeItem("freetimed");
  } catch (err) {
    /* ignore */
  }
}

function dyproWatchRepeat() {
  const recent = new Map();
  dyproOnBarrage((item) => {
    const key = item.text;
    const now = Date.now();
    const last = recent.get(key) || 0;
    recent.set(key, now);
    if (last && now - last < 20000) item.node.classList.add("dypro-dup");
    if (recent.size > 300) {
      const cutoff = now - 60000;
      recent.forEach((time, text) => {
        if (time < cutoff) recent.delete(text);
      });
    }
  });
}

function dyproWatchJump() {
  setInterval(() => {
    if (!dyproLoad().clean.noJump) return;
    const close = document.querySelector(".ClosingRecommend .dy-ModalRadius-close-x, .ClosingRecommend [class*='close']");
    if (close) close.click();
  }, 1200);
}

function dyproWatchPause() {
  let userPaused = false;
  let recentGestureUntil = 0;
  document.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (target && target.closest && target.closest("video, #js-player-video, .layout-Player, [class*='pause'], [class*='play']")) {
      recentGestureUntil = Date.now() + 1500;
    }
  }, true);
  document.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.code === "Space") && !dyproIsEditableTarget(event.target)) {
      recentGestureUntil = Date.now() + 1500;
    }
  }, true);
  document.addEventListener("pause", (event) => {
    const video = dyproMainVideo();
    if (!video || event.target !== video) return;
    if (Date.now() <= recentGestureUntil || dyproSleepPaused || dyproBossActive) {
      userPaused = true;
    }
  }, true);
  document.addEventListener("play", (event) => {
    const video = dyproMainVideo();
    if (!video || event.target !== video) return;
    userPaused = false;
    if (dyproSleepPaused && Date.now() <= recentGestureUntil) dyproSleepPaused = false;
  }, true);
  setInterval(() => {
    if (!dyproLoad().clean.keepPlay || userPaused || dyproSleepPaused || dyproBossActive || dyproPreview()) return;
    const video = dyproMainVideo();
    if (video && video.paused && !video.ended && video.readyState >= 2) {
      video.play().catch(() => {});
    }
  }, 2000);
}

function dyproHookBetard() {
  const page = dyproPage();
  const XHR = page && page.XMLHttpRequest;
  if (!XHR || !XHR.prototype || XHR.prototype.__dyproBetardHooked) return;
  XHR.prototype.__dyproBetardHooked = true;
  const open = XHR.prototype.open;
  const send = XHR.prototype.send;
  XHR.prototype.open = function (method, url) {
    this.__dyproUrl = String(url || "");
    return open.apply(this, arguments);
  };
  XHR.prototype.send = function () {
    this.addEventListener("readystatechange", () => {
      if (this.readyState !== 4 || !dyproLoad().clean.showDanmaku) return;
      if (String(this.__dyproUrl).indexOf("/betard") === -1) return;
      if (this.responseType && this.responseType !== "text") return;
      let text = "";
      try {
        text = this.responseText;
      } catch (err) {
        return;
      }
      if (!text || text.indexOf("player_barrage") === -1) return;
      const next = text
        .replace(/player_barrage\\":0/g, 'player_barrage\\":1')
        .replace(/"player_barrage":0/g, '"player_barrage":1');
      if (next === text) return;
      try {
        Object.defineProperty(this, "responseText", { configurable: true, get: () => next });
        Object.defineProperty(this, "response", { configurable: true, get: () => next });
      } catch (err) {
        /* responseText can already be sealed */
      }
    });
    return send.apply(this, arguments);
  };
}

function dyproSyncCleanMeta(page) {
  const state = dyproLoad().clean;
  const moreKeys = ["enter", "bg", "repeat", "noJump", "keepPlay", "showDanmaku"];
  const onCount = moreKeys.filter((k) => !!state[k]).length;
  dyproSetFoldMeta(page, "clean-more", "已开 " + onCount + "/" + moreKeys.length, onCount > 0);
}

dyproSection({
  id: "clean",
  label: "清爽",
  title: "清爽",
  lead: "一键套用预设，或按需开关净化项。带「需刷新」的开关刷新后生效。",
  html: [
    '<div class="dypro-field">场景预设（一键套用常用组合）<div class="dypro-seg" data-presets><button type="button" data-preset="pure">纯净看播</button><button type="button" data-preset="eco">挂机省电</button><button type="button" data-preset="mod">房管主播</button><button type="button" class="dypro-ghost" data-preset-undo hidden>撤销</button></div></div>',
    dyproSwitch("ads", "去掉广告位与活动背景", true),
    dyproSwitch("giftEffects", "屏蔽全屏礼物特效与横幅", false),
    dyproSwitch("pk", "隐藏连麦 PK 与活动挂件", false),
    dyproSwitch("night", "夜间页面", false),
    dyproFold("clean-more", "弹幕与播放净化", [
      dyproSwitch("enter", "隐藏进场条", true),
      dyproSwitch("bg", "去掉弹幕底色", false),
      dyproSwitch("repeat", "折叠 20 秒内的重复弹幕", true),
      dyproSwitch("noJump", "下播时关掉推荐跳转", true),
      dyproSwitch("keepPlay", "切到别的标签也继续播", true, { badge: "需刷新" }),
      dyproSwitch("showDanmaku", "把被关掉的弹幕层打开", true, { badge: "需刷新" })
    ].join(""))
  ].join(""),
  sync(page) {
    const state = dyproLoad().clean;
    page.querySelectorAll("[data-key]").forEach((input) => {
      const key = input.getAttribute("data-key");
      input.checked = !!state[key];
    });
    const undo = page.querySelector("[data-preset-undo]");
    if (undo) undo.hidden = !dyproPresetBackup;
    dyproSyncCleanMeta(page);
    dyproApplyClean();
  },
  bind(page) {
    const state = dyproLoad().clean;
    page.querySelectorAll("[data-key]").forEach((input) => {
      const key = input.getAttribute("data-key");
      input.checked = !!state[key];
      input.addEventListener("change", () => {
        state[key] = input.checked;
        dyproSave();
        dyproApplyClean();
        dyproSyncCleanMeta(page);
        if (typeof dyproSyncQuickBar === "function") dyproSyncQuickBar();
        if (key === "keepPlay" || key === "showDanmaku") dyproToast("这一项刷新直播间后生效");
      });
    });
    page.querySelector("[data-presets]").addEventListener("click", (event) => {
      const undo = event.target.closest("[data-preset-undo]");
      if (undo) {
        dyproUndoPreset();
        return;
      }
      const btn = event.target.closest("[data-preset]");
      if (btn) dyproApplyPreset(btn.getAttribute("data-preset"));
    });
    dyproSyncCleanMeta(page);
    dyproApplyClean();
  }
});
