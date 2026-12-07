const DYPRO_FILTERS = {
  none: "none",
  vivid: "contrast(1.08) saturate(1.18)",
  soft: "brightness(1.04) contrast(0.96) saturate(0.92)",
  sharp: "contrast(1.12) saturate(1.08) brightness(1.02)"
};

const dyproAudioChains = new WeakMap();
let dyproSleepState = null;
let dyproPlayObserved = false;

function dyproPlayerRoot() {
  return document.getElementById("js-player-video")
    || document.querySelector(".layout-Player")
    || document.querySelector("video");
}

function dyproSyncAudioCurtain(on) {
  const existing = document.getElementById("dypro-audio-curtain");
  if (!on) {
    if (existing) existing.remove();
    return;
  }
  if (existing && existing.isConnected) return;
  const host = document.getElementById("js-player-video") || document.querySelector(".layout-Player");
  if (!host) return;
  const curtain = document.createElement("div");
  curtain.id = "dypro-audio-curtain";
  curtain.className = "dypro-audio-curtain";
  curtain.innerHTML = '<div><b>仅听声音 · 省电中</b><span>已隐藏视频画面与弹幕动画，音频保持后台播放</span><button type="button" class="dypro-go" data-restore-video>恢复画面</button></div>';
  curtain.querySelector("[data-restore-video]").addEventListener("click", () => {
    dyproLoad().play.audioOnly = false;
    dyproSave();
    dyproRefreshUI();
  });
  host.appendChild(curtain);
}

function dyproRouteAudio(video, enhance, boost) {
  const gainVal = Math.max(1, Math.min(3, Number(boost) || 1));
  const active = Boolean(enhance) || gainVal > 1;
  let chain = dyproAudioChains.get(video);
  if (!active && !chain) return;
  if (!chain) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(video);
      const low = ctx.createBiquadFilter();
      low.type = "lowshelf";
      low.frequency.value = 140;
      low.gain.value = 5;
      const gain = ctx.createGain();
      gain.gain.value = 1;
      const comp = ctx.createDynamicsCompressor();
      chain = { ctx, source, low, gain, comp };
      dyproAudioChains.set(video, chain);
    } catch (err) {
      return;
    }
  }
  try {
    chain.source.disconnect();
    chain.low.disconnect();
    chain.gain.disconnect();
    chain.comp.disconnect();
  } catch (err) {
    /* ignore */
  }
  if (active) {
    chain.gain.gain.value = gainVal;
    if (gainVal > 1) {
      chain.comp.threshold.value = -6;
      chain.comp.knee.value = 6;
      chain.comp.ratio.value = 12;
      chain.comp.attack.value = 0.003;
      chain.comp.release.value = 0.15;
    } else {
      chain.comp.threshold.value = -18;
      chain.comp.knee.value = 30;
      chain.comp.ratio.value = 2.2;
      chain.comp.attack.value = 0.003;
      chain.comp.release.value = 0.25;
    }
    if (enhance) {
      chain.source.connect(chain.low);
      chain.low.connect(chain.gain);
    } else {
      chain.source.connect(chain.gain);
    }
    chain.gain.connect(chain.comp);
    chain.comp.connect(chain.ctx.destination);
    if (chain.ctx.state === "suspended") {
      chain.ctx.resume().catch(() => {});
      const unlock = () => {
        if (chain.ctx.state === "suspended") chain.ctx.resume().catch(() => {});
      };
      document.addEventListener("pointerdown", unlock, { once: true, capture: true });
      document.addEventListener("keydown", unlock, { once: true, capture: true });
    }
  } else {
    chain.gain.gain.value = 1;
    chain.source.connect(chain.ctx.destination);
  }
}

function dyproApplyPlay() {
  const play = dyproLoad().play;
  document.documentElement.classList.toggle("dypro-cinema", !!play.cinema);
  document.documentElement.classList.toggle("dypro-audio-only", !!play.audioOnly);
  dyproSyncAudioCurtain(!!play.audioOnly);
  const video = dyproMainVideo();
  if (!video) return;
  video.playbackRate = Number(play.rate) || 1;
  video.style.filter = DYPRO_FILTERS[play.filter] || "none";
  const zoom = Number(play.zoom) || 1;
  video.style.transform = zoom === 1 ? "" : "scale(" + zoom + ")";
  video.style.transformOrigin = "center center";
  dyproRouteAudio(video, play.audio, play.boost);
}

function dyproWatchVideoMount() {
  if (dyproPlayObserved) return;
  dyproPlayObserved = true;
  let raf = 0;
  let lastVideo = dyproMainVideo();
  const schedule = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const cur = dyproMainVideo();
      if (cur && cur !== lastVideo) {
        lastVideo = cur;
        dyproApplyPlay();
      } else if (dyproLoad().play.audioOnly) {
        dyproSyncAudioCurtain(true);
      }
    });
  };
  if (document.body) {
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
  }
  const onReady = (event) => {
    if (event.target && event.target.tagName === "VIDEO" && event.target === dyproMainVideo()) {
      lastVideo = event.target;
      dyproApplyPlay();
    }
  };
  document.addEventListener("loadedmetadata", onReady, true);
  document.addEventListener("playing", onReady, true);
}

function dyproFormatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
}

function dyproUpdateSleepUI() {
  const status = document.querySelector("[data-sleep-status]");
  const mode = dyproSleepState ? dyproSleepState.mode : "";
  document.querySelectorAll("[data-sleep-mode]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.getAttribute("data-sleep-mode") === mode ? "true" : "false");
  });
  const cancelBtn = document.querySelector("[data-sleep-cancel]");
  if (cancelBtn) cancelBtn.hidden = !dyproSleepState;
  if (!dyproSleepState) {
    if (status) status.textContent = "未开启睡眠定时";
    dyproSetChipBadge("sleep", "");
    dyproSetLive("sleep", false);
    return;
  }
  dyproSetLive("sleep", true);
  if (dyproSleepState.mode === "offline") {
    if (status) status.textContent = "已开启：主播下播时自动静音暂停";
    dyproSetChipBadge("sleep", "下播停");
  } else {
    const left = Math.max(0, (dyproSleepState.endAt - Date.now()) / 1000);
    const clock = dyproFormatClock(left);
    if (status) status.textContent = "倒计时剩余 " + clock + "（最后 10 秒渐隐静音）";
    dyproSetChipBadge("sleep", clock);
  }
}

function dyproClearSleep(silent) {
  if (!dyproSleepState) return;
  clearInterval(dyproSleepState.timer);
  if (dyproSleepState.restoreVol != null) {
    const video = dyproMainVideo();
    if (video && !video.paused) video.volume = dyproSleepState.restoreVol;
  }
  dyproSleepState = null;
  dyproUpdateSleepUI();
  if (!silent) dyproToast("已取消睡眠定时", "info", { replace: "sleep" });
}

function dyproFinishSleep(reason) {
  const savedVol = dyproSleepState ? dyproSleepState.restoreVol : null;
  dyproClearSleep(true);
  const video = dyproMainVideo();
  dyproSleepPaused = true;
  if (video) {
    video.muted = true;
    video.pause();
    if (savedVol != null) video.volume = savedVol;
  }
  dyproToast(reason || "睡眠定时已到，已暂停并静音", "success", { replace: "sleep" });
}

function dyproStartSleep(mode) {
  dyproClearSleep(true);
  dyproSleepPaused = false;
  if (mode === "offline") {
    const timer = setInterval(() => {
      const video = dyproMainVideo();
      const offline = Boolean(
        document.querySelector(".ClosingRecommend, [class*='Offline'], [class*='offline-tip'], [class*='roomOffline']")
        || (video && video.ended)
      );
      if (offline) dyproFinishSleep("检测到直播已下播，已自动静音并暂停");
    }, 5000);
    dyproSleepState = { mode: "offline", timer, restoreVol: null };
    dyproUpdateSleepUI();
    dyproToast("已开启下播自动停止", "info", { replace: "sleep" });
    return;
  }
  const minutes = Number(mode);
  if (!Number.isFinite(minutes) || minutes <= 0) return;
  const endAt = Date.now() + minutes * 60000;
  const state = { mode: String(minutes), endAt, restoreVol: null, timer: 0 };
  state.timer = setInterval(() => {
    const left = (state.endAt - Date.now()) / 1000;
    const video = dyproMainVideo();
    if (left <= 10 && left > 0 && video && !video.muted) {
      if (state.restoreVol == null) state.restoreVol = video.volume;
      video.volume = Math.max(0, state.restoreVol * (left / 10));
    }
    if (left <= 0) {
      dyproFinishSleep("睡眠定时已到，已暂停并静音");
      return;
    }
    dyproUpdateSleepUI();
  }, 1000);
  dyproSleepState = state;
  dyproUpdateSleepUI();
  dyproToast("睡眠定时已开启：" + minutes + " 分钟后静音暂停", "info", { replace: "sleep" });
}

function dyproDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function dyproCaptureScreenshot() {
  if (dyproPreview()) {
    dyproToast("预览页没有可截取的真实视频帧", "warning");
    return;
  }
  const video = dyproMainVideo();
  if (!video || !video.videoWidth || !video.videoHeight) {
    dyproToast("当前画面还没准备好，无法截图", "warning");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  try {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  } catch (err) {
    dyproToast("画面受跨域限制，无法直接截图", "error");
    return;
  }
  const ts = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const filename = "douyu-" + (dyproRoomId() || "live") + "-" + ts + ".png";
  canvas.toBlob((blob) => {
    if (!blob) {
      dyproToast("截图生成失败", "error");
      return;
    }
    if (navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem === "function") {
      navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(() => {
        dyproToast("纯净截图已复制到剪贴板", "success", {
          action: { label: "保存 PNG", onClick: () => dyproDownloadBlob(blob, filename) }
        });
      }).catch(() => {
        dyproDownloadBlob(blob, filename);
        dyproToast("已保存纯净截图：" + filename, "success");
      });
      return;
    }
    dyproDownloadBlob(blob, filename);
    dyproToast("已保存纯净截图：" + filename, "success");
  }, "image/png");
}

function dyproClickQuality() {
  let attempts = 0;
  let opened = null;
  const timer = setInterval(() => {
    attempts += 1;
    if (attempts > 20) {
      clearInterval(timer);
      return;
    }
    const box = document.querySelector('[class^="tipItem-"]:has([value^="画质"])')
      || document.querySelector('[class^="tip-"]:has([value^="画质"])');
    if (!box) return;
    const panel = box.closest('[class^="tip-"]');
    const top = box.querySelector("ul > li");
    if (top) {
      clearInterval(timer);
      if (!top.matches('[class^="selected-"], [class*=" selected-"]')) top.click();
      else if (opened && opened.panel === panel) opened.button.click();
      return;
    }
    if (!panel || panel.style.display !== "none" || (opened && opened.panel === panel)) return;
    const button = panel.parentElement.querySelector(':scope > [class^="text-"]');
    if (!button) return;
    opened = { panel, button };
    button.click();
  }, 1000);
}

function dyproClickWebFullscreen() {
  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    if (attempts > 20) clearInterval(timer);
    const named = document.querySelector("div.wfs-2a8e83");
    if (named) {
      named.click();
      clearInterval(timer);
      return;
    }
    const icons = document.querySelectorAll(".icon-c8be96");
    if (icons.length >= 2) {
      icons[icons.length - 2].click();
      clearInterval(timer);
    }
  }, 1000);
}

function dyproKillP2P() {
  function BlockedPeer() {
    return undefined;
  }
  ["RTCPeerConnection", "webkitRTCPeerConnection", "mozRTCPeerConnection"].forEach((name) => {
    try {
      const page = dyproPage();
      page[name] = BlockedPeer;
    } catch (err) {
      /* some builds lock the constructor */
    }
  });
}

function dyproSpoofVisible() {
  try {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  } catch (err) {
    /* already defined */
  }
  document.addEventListener("visibilitychange", (event) => {
    if (dyproLoad().clean.keepPlay) event.stopImmediatePropagation();
  }, true);
}

function dyproSyncPlayMeta(page) {
  const play = dyproLoad().play;
  const filterLabels = { vivid: "鲜明", sharp: "增强", soft: "柔光" };
  const visualTags = [];
  if (filterLabels[play.filter]) visualTags.push(filterLabels[play.filter]);
  if (Number(play.zoom || 1) > 1.001) visualTags.push(Number(play.zoom).toFixed(2) + "×放大");
  if (Number(play.boost || 1) > 1.001) visualTags.push(Math.round(Number(play.boost) * 100) + "%音量");
  if (play.audio) visualTags.push("音效");
  dyproSetFoldMeta(page, "play-visual", visualTags.length ? visualTags.join(" · ") : "默认", visualTags.length > 0);
  const extraCount = (play.wheel ? 1 : 0) + (play.p2p ? 1 : 0);
  dyproSetFoldMeta(page, "play-extra", "已开 " + extraCount + "/2", extraCount > 0);
  const rateVal = Number(play.rate) || 1;
  page.querySelectorAll("[data-rate-pick]").forEach((btn) => {
    btn.setAttribute("aria-pressed", Math.abs(Number(btn.getAttribute("data-rate-pick")) - rateVal) < 0.01 ? "true" : "false");
  });
}

dyproSection({
  id: "play",
  label: "画面",
  title: "画面",
  lead: "常用播放、倍速与定时都在这里，切画质换流后自动保持。",
  html: [
    '<div class="dypro-inline" style="margin-bottom:8px"><button type="button" class="dypro-go" data-screenshot>截一张干净画面 (Alt+S)</button></div>',
    dyproSwitch("quality", "进入时选最高画质", true),
    dyproSwitch("fullscreen", "进入时网页全屏", false),
    dyproSwitch("audioOnly", "仅听声音（省电降耗）", false),
    dyproSwitch("cinema", "影院，藏起周围模块", false),
    '<div class="dypro-field"><div class="dypro-field-head"><span>倍速 <span class="dypro-meter" data-rate-label>1.00×</span></span><button type="button" class="dypro-mini-btn" data-reset-rate>1.00×</button></div><div class="dypro-pills" data-rate-picks><button type="button" data-rate-pick="0.75">0.75×</button><button type="button" data-rate-pick="1">1.0×</button><button type="button" data-rate-pick="1.25">1.25×</button><button type="button" data-rate-pick="1.5">1.5×</button><button type="button" data-rate-pick="2">2.0×</button></div><input data-key="rate" type="range" min="0.5" max="2" step="0.05" value="1"></div>',
    '<div class="dypro-field">睡眠定时（倒计时或下播自动静音暂停）<div class="dypro-seg" data-sleep-nav><button type="button" data-sleep-mode="15" aria-pressed="false">15分</button><button type="button" data-sleep-mode="30" aria-pressed="false">30分</button><button type="button" data-sleep-mode="60" aria-pressed="false">60分</button><button type="button" data-sleep-mode="90" aria-pressed="false">90分</button><button type="button" data-sleep-mode="offline" aria-pressed="false">下播停</button><button type="button" class="dypro-ghost" data-sleep-cancel hidden>取消</button></div><p class="dypro-note" data-sleep-status>未开启睡眠定时</p></div>',
    dyproFold("play-visual", "滤镜、放大与音效", [
      '<div class="dypro-field">滤镜<div class="dypro-seg" data-filter><button type="button" data-value="none">原片</button><button type="button" data-value="vivid">鲜明</button><button type="button" data-value="sharp">增强</button><button type="button" data-value="soft">柔光</button></div></div>',
      '<div class="dypro-field"><div class="dypro-field-head"><span>局部放大 <span class="dypro-meter" data-zoom-label>1.00</span></span><button type="button" class="dypro-mini-btn" data-reset-zoom>1.00</button></div><input data-key="zoom" type="range" min="1" max="2" step="0.05" value="1"></div>',
      '<div class="dypro-field"><div class="dypro-field-head"><span>音量增益（含防破音限幅） <span class="dypro-meter" data-boost-label>100%</span></span><button type="button" class="dypro-mini-btn" data-reset-boost>100%</button></div><input data-key="boost" type="range" min="1" max="3" step="0.1" value="1"></div>',
      dyproSwitch("audio", "音效，低频和轻压缩", false)
    ].join("")),
    dyproFold("play-extra", "滚轮与网络", [
      dyproSwitch("wheel", "在画面上滚动调节音量", true),
      dyproSwitch("p2p", "阻止 P2P 上传", false, { badge: "需刷新" })
    ].join(""))
  ].join(""),
  sync(page) {
    const play = dyproLoad().play;
    page.querySelector('[data-key="rate"]').value = play.rate;
    page.querySelector('[data-key="zoom"]').value = play.zoom;
    page.querySelector('[data-key="boost"]').value = play.boost;
    page.querySelector("[data-rate-label]").textContent = Number(play.rate).toFixed(2) + "×";
    page.querySelector("[data-zoom-label]").textContent = Number(play.zoom).toFixed(2);
    page.querySelector("[data-boost-label]").textContent = Math.round(Number(play.boost || 1) * 100) + "%";
    page.querySelectorAll('input[type="checkbox"][data-key]').forEach((input) => {
      input.checked = !!play[input.getAttribute("data-key")];
    });
    page.querySelectorAll("[data-filter] button").forEach((button) => {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === play.filter ? "true" : "false");
    });
    dyproSyncPlayMeta(page);
    dyproApplyPlay();
  },
  bind(page) {
    const play = dyproLoad().play;
    const rateLabel = page.querySelector("[data-rate-label]");
    const zoomLabel = page.querySelector("[data-zoom-label]");
    const boostLabel = page.querySelector("[data-boost-label]");
    page.querySelectorAll("[data-key]").forEach((input) => {
      const key = input.getAttribute("data-key");
      if (input.type === "checkbox") input.checked = !!play[key];
      else input.value = play[key];
      input.addEventListener("input", () => {
        if (input.type === "checkbox") play[key] = input.checked;
        else play[key] = Number(input.value);
        if (key === "rate") rateLabel.textContent = Number(play.rate).toFixed(2) + "×";
        if (key === "zoom") zoomLabel.textContent = Number(play.zoom).toFixed(2);
        if (key === "boost") boostLabel.textContent = Math.round(Number(play.boost) * 100) + "%";
        dyproSave();
        dyproApplyPlay();
        dyproSyncPlayMeta(page);
        if (typeof dyproSyncQuickBar === "function") dyproSyncQuickBar();
        if (typeof dyproSyncRailDots === "function") dyproSyncRailDots();
        if (key === "fullscreen" && play.fullscreen) dyproClickWebFullscreen();
        if (key === "quality" && play.quality) dyproClickQuality();
        if (key === "p2p") dyproToast(play.p2p ? "刷新后停止 P2P 上传" : "刷新后恢复 P2P");
      });
    });
    page.querySelector("[data-rate-picks]").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-rate-pick]");
      if (!btn) return;
      play.rate = Number(btn.getAttribute("data-rate-pick"));
      dyproSave();
      dyproRefreshUI();
    });
    page.querySelector("[data-reset-rate]").addEventListener("click", () => {
      play.rate = 1;
      dyproSave();
      dyproRefreshUI();
    });
    page.querySelector("[data-reset-zoom]").addEventListener("click", () => {
      play.zoom = 1;
      dyproSave();
      dyproRefreshUI();
    });
    page.querySelector("[data-reset-boost]").addEventListener("click", () => {
      play.boost = 1;
      dyproSave();
      dyproRefreshUI();
    });
    page.querySelector("[data-screenshot]").addEventListener("click", dyproCaptureScreenshot);
    page.querySelector("[data-sleep-nav]").addEventListener("click", (event) => {
      if (event.target.closest("[data-sleep-cancel]")) {
        dyproClearSleep(false);
        return;
      }
      const btn = event.target.closest("[data-sleep-mode]");
      if (btn) dyproStartSleep(btn.getAttribute("data-sleep-mode"));
    });
    page.querySelectorAll("[data-filter] button").forEach((button) => {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === play.filter ? "true" : "false");
      button.addEventListener("click", () => {
        play.filter = button.getAttribute("data-value");
        page.querySelectorAll("[data-filter] button").forEach((peer) => {
          peer.setAttribute("aria-pressed", peer === button ? "true" : "false");
        });
        dyproSave();
        dyproApplyPlay();
        dyproSyncPlayMeta(page);
      });
    });
    document.addEventListener("wheel", (event) => {
      if (!dyproLoad().play.wheel) return;
      const t = event.target;
      if (!t || !t.closest) return;
      if (t.closest("#dypro-desk, #dypro-wall, .dypro-float, #js-barrage-list, .dypro-menu")) return;
      if (!t.closest("#js-player-video, .layout-Player, video")) return;
      const video = dyproMainVideo();
      if (!video) return;
      event.preventDefault();
      const step = event.deltaY < 0 ? 0.05 : -0.05;
      video.volume = Math.min(1, Math.max(0, video.volume + step));
      dyproToast("音量 " + Math.round(video.volume * 100) + "%", "info", { replace: "volume", timeout: 16 });
    }, { passive: false });
    dyproWatchVideoMount();
    dyproSections.find((s) => s.id === "play").sync(page);
    if (play.fullscreen && !dyproPreview()) dyproClickWebFullscreen();
    if (play.quality && !dyproPreview()) dyproClickQuality();
  }
});
