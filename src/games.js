let dyproFishTimer = 0;
let dyproFishActive = false;
let dyproFishing = false;
let dyproFishEnd = 0;
let dyproBaitId = "";
let dyproFishBook = [];
const dyproGameHandles = {};

function dyproFishLog(line) {
  const node = document.querySelector("[data-fish-log]");
  if (!node) return;
  const row = document.createElement("div");
  row.textContent = line;
  node.prepend(row);
  while (node.childElementCount > 6) node.lastElementChild.remove();
}

function dyproInContest() {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  return (hour >= 12 && minute < 30) || (hour === 0 && minute < 30);
}

async function dyproFishTick() {
  const interact = dyproLoad().interact;
  if (!dyproFishActive) return;
  if (interact.fishMode === "contest" && !dyproInContest()) {
    dyproFishLog("不在大赛时段，整点后的半小时再钓");
    return;
  }
  const rid = dyproRoomId();
  if (dyproFishing) {
    if (Date.now() <= dyproFishEnd) return;
    const ended = await dyproForm(
      "https://www.douyu.com/japi/revenuenc/web/actfans/fishing/reelIn",
      "ctn=" + encodeURIComponent(dyproCcn()) + "&rid=" + encodeURIComponent(rid)
    );
    dyproFishing = false;
    if (!ended || ended.error) {
      dyproFishLog((ended && ended.msg) || "收杆没有返回");
      return;
    }
    const fish = ended.data && ended.data.fish;
    const known = dyproFishBook.find((item) => fish && item.fishId == fish.id);
    const name = known ? known.name : "鱼";
    const weight = fish ? fish.wei : "";
    dyproFishLog("收杆 " + name + (weight ? " " + weight + " 斤" : ""));
    return;
  }
  const started = await dyproForm(
    "https://www.douyu.com/japi/revenuenc/web/actfans/fishing/fishing",
    "ctn=" + encodeURIComponent(dyproCcn()) + "&rid=" + encodeURIComponent(rid) + "&baitId=" + encodeURIComponent(dyproBaitId) + "&ver=1.1"
  );
  if (!started || started.error) {
    dyproFishLog((started && started.msg) || "下杆失败");
    if (started && (started.error === 1005003 || started.error === "1005003")) dyproStopFish("鱼饵用完了");
    return;
  }
  dyproFishing = true;
  dyproFishEnd = started.data && started.data.fishing ? started.data.fishing.fishEtMs : Date.now() + 60000;
  dyproFishLog("已下杆");
}

async function dyproStartFish() {
  if (dyproPreview()) {
    dyproStopFish("预览不能钓鱼");
    return;
  }
  if (!dyproIsLoggedIn()) {
    dyproStopFish("请先登录斗鱼后再钓鱼");
    return;
  }
  const rid = dyproRoomId();
  const home = await dyproJson("https://www.douyu.com/japi/revenuenc/web/actfans/fishing/homePage?rid=" + rid + "&opt=1");
  if (!dyproFishActive) return;
  const book = await dyproJson("https://www.douyu.com/japi/revenuenc/web/actfans/achieve/accList?rid=" + rid + "&type=1&period=1");
  if (!dyproFishActive) return;
  dyproFishBook = (book && book.data && book.data.accList) || [];
  const bait = home && home.data && home.data.baits && home.data.baits.find((item) => item.inUse);
  if (!bait) {
    dyproStopFish("先在活动里装上鱼饵和形象");
    return;
  }
  dyproBaitId = bait.id;
  const stat = home.data.fishing ? home.data.fishing.stat : 0;
  if (stat === 1) {
    dyproFishing = true;
    dyproFishEnd = home.data.fishing.fishEtMs;
  } else if (stat === 2) {
    dyproFishing = true;
    dyproFishEnd = 0;
  } else {
    dyproFishing = false;
  }
  clearInterval(dyproFishTimer);
  dyproFishTimer = setInterval(() => {
    dyproFishTick().catch((err) => dyproFishLog(err.message || "钓鱼请求失败"));
  }, 1600);
  dyproFishLog("钓鱼开了");
  dyproSetLive("fish", true);
}

function dyproSyncFish() {
  const on = !!dyproFishActive;
  document.querySelectorAll("[data-fish-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.textContent = on ? "停止钓鱼（运行中）" : "启动钓鱼";
  });
  document.querySelectorAll('[data-game-tab="fish"]').forEach((tab) => {
    tab.classList.toggle("is-running", on);
  });
}

function dyproStopFish(message) {
  clearInterval(dyproFishTimer);
  dyproFishTimer = 0;
  dyproFishActive = false;
  dyproLoad().interact.fishOn = false;
  dyproSave();
  dyproSyncFish();
  dyproSetLive("fish", false);
  if (message) dyproToast(message, "warning");
}

function dyproGamePage() {
  return typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
}

const dyproGameRenderGuards = new WeakMap();

function dyproGameRenderGuard(gameWindow) {
  const doc = gameWindow.document;
  const cached = dyproGameRenderGuards.get(doc);
  if (cached) return cached;

  // 用浏览器的原生可见性，避免直播间的「切标签继续播放」影响游戏判断。
  const getVisibility = Object.getOwnPropertyDescriptor(gameWindow.Document.prototype, "visibilityState").get;
  const hidden = () => getVisibility.call(doc) !== "visible";
  const lostCanvases = new Set();
  let waitingForFrames = true;
  let frameId = 0;

  function waitForFrames() {
    waitingForFrames = true;
    gameWindow.cancelAnimationFrame(frameId);
    if (hidden()) return;
    frameId = gameWindow.requestAnimationFrame(() => {
      frameId = gameWindow.requestAnimationFrame(() => {
        waitingForFrames = false;
      });
    });
  }

  gameWindow.addEventListener("visibilitychange", waitForFrames, true);
  // WebGL 事件不冒泡。引擎负责恢复自己的 GPU 资源。
  doc.addEventListener("webglcontextlost", (event) => lostCanvases.add(event.target), true);
  doc.addEventListener("webglcontextrestored", (event) => {
    lostCanvases.delete(event.target);
    waitForFrames();
  }, true);
  waitForFrames();

  function readPauseReason() {
    if (hidden()) return "后台暂停，切回后继续";
    for (const canvas of lostCanvases) {
      if (canvas.isConnected) return "WebGL 中断，等待恢复";
      lostCanvases.delete(canvas);
    }
    return waitingForFrames ? "等待游戏画面恢复" : "";
  }

  dyproGameRenderGuards.set(doc, readPauseReason);
  return readPauseReason;
}

const dyproGameNames = {
  "baby-knight": "宝宝骑士",
  "big-watermelon": "合成大西瓜",
  "feiyuniang": "保卫鱼娘"
};

function dyproGameName(id) {
  return dyproGameNames[id] || "游戏";
}

function dyproGameSlot(id) {
  return document.querySelector('[data-game-slot="' + id + '"]');
}

function dyproGameBusy(id) {
  const page = dyproGamePage();
  if (dyproGameHandles[id]) return false;
  if (id === "baby-knight" && page._pxBoot) return true;
  if (id === "big-watermelon" && page.__BIGWM_BOOTED__) return true;
  if (id === "feiyuniang" && page.__dyplusFeiyuniang) return true;
  return false;
}

const DYPRO_MELON_SKIN = [
  "#bigwm-wrap{background:transparent !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;max-height:none;color:#e7f0ea;font:440 13px/1.45 'Familjen Grotesk','PingFang SC','Noto Sans SC',sans-serif}",
  "#bigwm-bar{display:none}",
  "#bigwm-run{display:none !important}",
  "#bigwm-meta,#bigwm-summary,#bigwm-quick,#bigwm-actions,#bigwm-detail{background:transparent;border-color:#2a4a52}",
  "#bigwm-meta,#bigwm-summary,#bigwm-quick{height:auto;padding-left:0;padding-right:0}",
  "#bigwm-phase,#bigwm-version,.bigwm-alert,.bigwm-warn,#bigwm-logs,.bigwm-k,#bigwm-queue-label,.bigwm-value{color:#d7c4a1;font-family:'IBM Plex Mono',ui-monospace,monospace}",
  "#bigwm-phase.danger,.bigwm-alert.show{background:transparent;color:#ffb020;border:0}",
  "label{color:#e7f0ea}",
  "button{border:1px solid #2f555c;border-radius:0 !important;background:#17343c;color:#e7f0ea;font:560 13px/1 'Familjen Grotesk','PingFang SC',sans-serif}",
  "button:hover{background:#234852}",
  "#bigwm-run{background:#ffb020;border-color:#ffb020;color:#10242b}",
  "#bigwm-run.on{background:#17343c;border-color:#ffb020;color:#ffb020}",
  "input[type='checkbox'],input[type='range']{accent-color:#ffb020}",
  "input[type='number']{border:1px solid #2f555c;border-radius:0 !important;background:#17343c;color:#f3f6f2;font:440 13px/1.4 'Familjen Grotesk','PingFang SC',sans-serif}",
  "button:focus-visible,input:focus-visible{outline-color:#ffb020}",
  ".bigwm-dot.cur{outline-color:#ffb020}",
  "#bigwm-detail{border-top:1px solid #2a4a52;padding-left:0;padding-right:0}",
  "#bigwm-actions{height:auto;margin-top:8px;padding:8px 0 0;border-top:1px solid #2a4a52}",
  "#bigwm-detail,#bigwm-logs,#bigwm-v-score,.bigwm-dots{scrollbar-width:thin;scrollbar-color:#2a4a52 transparent}",
  "#bigwm-detail::-webkit-scrollbar,#bigwm-logs::-webkit-scrollbar,#bigwm-v-score::-webkit-scrollbar,.bigwm-dots::-webkit-scrollbar{width:8px;height:8px}",
  "#bigwm-detail::-webkit-scrollbar-track,#bigwm-logs::-webkit-scrollbar-track,#bigwm-v-score::-webkit-scrollbar-track,.bigwm-dots::-webkit-scrollbar-track{background:transparent}",
  "#bigwm-detail::-webkit-scrollbar-thumb,#bigwm-logs::-webkit-scrollbar-thumb,#bigwm-v-score::-webkit-scrollbar-thumb,.bigwm-dots::-webkit-scrollbar-thumb{background:#2a4a52}"
].join("\n");

function dyproDressGame(id) {
  if (id === "baby-knight") {
    const title = document.querySelector("#px-simple .px-sh b");
    if (title && title.textContent !== "宝宝骑士") title.textContent = "宝宝骑士";
    return;
  }
  if (id !== "big-watermelon") return;
  const host = document.getElementById("bigwm-host");
  const root = host && host.shadowRoot;
  if (!root || root.getElementById("dypro-melon-skin")) return;
  const style = document.createElement("style");
  style.id = "dypro-melon-skin";
  style.textContent = DYPRO_MELON_SKIN;
  root.appendChild(style);
  const title = root.getElementById("bigwm-title");
  if (title && title.textContent !== "合成大西瓜") title.textContent = "合成大西瓜";
}

function dyproWatchGame(id) {
  const slot = dyproGameSlot(id);
  if (!slot || slot.dataset.dyproDress === "1") return;
  slot.dataset.dyproDress = "1";
  const observer = new MutationObserver(() => dyproDressGame(id));
  observer.observe(slot, { childList: true });
}

function dyproRunGame(id, mode) {
  const page = dyproGamePage();
  if (id === "baby-knight" && page._pxBoot) return;
  if (id === "big-watermelon" && page.__BIGWM_BOOTED__) return;
  if (id === "feiyuniang" && page.__dyplusFeiyuniang) return;
  const code = typeof DYPRO_GAMES === "object" ? DYPRO_GAMES[id] : "";
  if (!code) return;
  const panel = mode === "panel";
  if (!panel) dyproGameRenderGuard(page);
  const host = {
    version: 1,
    managed: true,
    headless: !panel,
    pluginId: id,
    renderGuard: dyproGameRenderGuard,
    slot() {
      return panel ? dyproGameSlot(id) : null;
    },
    register(handle) {
      if (panel) dyproGameHandles[id] = handle || {};
    },
    // 保卫鱼娘每拍上报一次状态，面板按钮和指示灯跟着它走。
    report() {
      if (id === "feiyuniang" && panel) dyproSyncYuniang();
    }
  };
  // 在油猴沙箱里编译，再把 window 绑到页面。页面自己的 Function 会被斗鱼 CSP 拦住。
  const runner = new Function("window", "self", "globalThis", "__DYPLUS_HOST__", code);
  runner.call(page, page, page, page, host);
  // 保卫鱼娘自己按槽位切换嵌入样式，不需要额外换肤。
  if (panel && id !== "feiyuniang") {
    dyproDressGame(id);
    dyproWatchGame(id);
  }
}

function dyproEnsureGame(id) {
  if (id === "fish" || dyproGameHandles[id]) return;
  const name = dyproGameName(id);
  const slot = dyproGameSlot(id);
  if (!slot) return;
  if (dyproGameBusy(id)) {
    dyproToast(name + "已在油猴里单独开着，先关掉那一份，面板才能进到这一页", "warning");
    return;
  }
  if (typeof DYPRO_GAMES !== "object" || !DYPRO_GAMES[id]) {
    dyproToast(name + "没有打进安装包，先重新构建", "error");
    return;
  }
  try {
    dyproRunGame(id, "panel");
  } catch (err) {
    dyproToast(name + "没挂上：" + (err.message || "执行失败"), "error");
  }
}

const DYPRO_POPUP = {
  "baby-knight": {
    frame: /vibe-lab-act202608-game|magic-brother/,
    names: ["魔法骑士", "宝宝骑士"],
    short: "骑士"
  },
  "big-watermelon": {
    frame: /vibe-lab-act202607-game/,
    names: ["合成大西瓜"],
    short: "大西瓜"
  },
  "feiyuniang": {
    frame: /vibe-lab-act202606-game/,
    names: ["保卫鱼娘", "肥渔娘"],
    short: "鱼娘"
  }
};

function dyproPopupFrame(id) {
  const spec = DYPRO_POPUP[id];
  return Array.from(document.querySelectorAll("iframe")).find((frame) => {
    return spec.frame.test(frame.src || frame.getAttribute("data-src") || "");
  }) || null;
}

function dyproPopupShown(el) {
  if (!el || el.closest("#dypro-desk, #px-ui, #js-barrage-list, #bigwm-host")) return false;
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none") return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= 8 && rect.height >= 8 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
}

function dyproPopupEntry(id) {
  const spec = DYPRO_POPUP[id];
  const docs = [document];
  document.querySelectorAll("iframe").forEach((frame) => {
    const src = frame.src || frame.getAttribute("data-src") || "";
    if (/vibe-lab-act20260[78]-game|magic-brother/.test(src)) return;
    try {
      if (frame.contentDocument) docs.push(frame.contentDocument);
    } catch (err) {
      /* 跨域的框里点不到 */
    }
  });
  let best = null;
  let bestScore = 0;
  docs.forEach((doc) => {
    doc.querySelectorAll("a, button, img, span, div, i, li").forEach((el) => {
      if (!dyproPopupShown(el)) return;
      const text = (el.textContent || "").replace(/\s+/g, "").slice(0, 16);
      const attrs = ["href", "src", "data-src", "data-url", "data-href", "data-link", "title", "alt", "aria-label"]
        .map((key) => (el.getAttribute(key) || "").replace(/\s+/g, ""));
      const hint = attrs.join(" ");
      let score = 0;
      if (spec.frame.test(hint)) score = 80;
      else if (spec.names.some((name) => text === name || attrs.includes(name))) score = 60;
      else if (text === spec.short || attrs.includes(spec.short)) score = 30;
      else return;
      const rect = el.getBoundingClientRect();
      if (rect.width * rect.height > 160000) return;
      score += Math.max(0, 16 - Math.round(Math.log2(rect.width * rect.height + 1)));
      if (score > bestScore) {
        best = el;
        bestScore = score;
      }
    });
  });
  return best;
}

function dyproTap(el) {
  const target = el.closest("a, button") || el;
  target.click();
}

function dyproWait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const dyproPopupJob = {};

async function dyproOpenPopup(id) {
  if (dyproPopupJob[id]) return dyproPopupJob[id];
  const job = dyproOpenPopupNow(id).finally(() => {
    if (dyproPopupJob[id] === job) delete dyproPopupJob[id];
  });
  dyproPopupJob[id] = job;
  return job;
}

async function dyproOpenPopupNow(id) {
  if (dyproPopupFrame(id)) return "ready";
  const entry = dyproPopupEntry(id);
  if (!entry) return "missing";
  dyproTap(entry);
  if (dyproPopupFrame(id)) return "opened";
  for (let i = 0; i < 10; i++) {
    await dyproWait(300);
    if (dyproPopupFrame(id)) return "opened";
  }
  const next = dyproPopupEntry(id);
  if (next && next !== entry) {
    dyproTap(next);
    if (dyproPopupFrame(id)) return "opened";
    for (let i = 0; i < 8; i++) {
      await dyproWait(300);
      if (dyproPopupFrame(id)) return "opened";
    }
  }
  return dyproPopupFrame(id) ? "opened" : "waiting";
}

function dyproKnightSetRun(on) {
  const box = document.getElementById("px-s-run");
  if (!box) return false;
  if (box.checked !== on) {
    box.checked = on;
    box.dispatchEvent(new Event("change", { bubbles: true }));
  }
  return true;
}

function dyproSyncKnight(page) {
  const on = !!(document.getElementById("px-s-run") || {}).checked;
  const toggle = page && page.querySelector("[data-knight-toggle]");
  if (toggle) {
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.textContent = on ? "停止宝宝骑士（运行中）" : "启动宝宝骑士";
  }
  const tab = page && page.querySelector('[data-game-tab="baby-knight"]');
  if (tab) tab.classList.toggle("is-running", on);
  dyproSetLive("knight", on);
}

function dyproWatchKnight(page) {
  const box = document.getElementById("px-s-run");
  if (!box || box.dataset.dyproSync === "1") return;
  box.dataset.dyproSync = "1";
  box.addEventListener("change", () => dyproSyncKnight(page));
}

async function dyproStartKnight(page) {
  dyproEnsureGame("baby-knight");
  dyproWatchKnight(page);
  const opened = await dyproOpenPopup("baby-knight");
  const running = dyproKnightSetRun(true);
  dyproSyncKnight(page);
  if (!running) {
    dyproToast("骑士面板还没挂上", "error");
    return;
  }
  if (opened === "missing") dyproToast("没找到房间里的骑士入口。运行已经打开，小窗出来后会自己跑", "warning");
  else if (opened === "waiting") dyproToast("已经去点骑士入口，小窗出来后会自己跑", "info");
  else if (opened === "ready") dyproToast("骑士小窗开着，开始跑", "success");
  else dyproToast("已经打开骑士小窗，开始跑", "success");
}

function dyproStopKnight(page) {
  dyproEnsureGame("baby-knight");
  dyproWatchKnight(page);
  if (!dyproKnightSetRun(false)) {
    dyproToast("骑士面板还没挂上", "error");
    return;
  }
  dyproSyncKnight(page);
  dyproToast("骑士已停下", "info");
}

function dyproMelonRun() {
  const host = document.getElementById("bigwm-host");
  const root = host && host.shadowRoot;
  return root ? root.getElementById("bigwm-run") : null;
}

function dyproMelonOn() {
  const run = dyproMelonRun();
  return !!(run && run.classList.contains("on"));
}

function dyproMelonSetRun(on) {
  const run = dyproMelonRun();
  if (!run) return false;
  if (dyproMelonOn() !== on) run.click();
  return dyproMelonOn() === on;
}

function dyproSyncMelon(page) {
  const on = dyproMelonOn();
  const toggle = page && page.querySelector("[data-melon-toggle]");
  if (toggle) {
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.textContent = on ? "停止合成大西瓜（运行中）" : "启动合成大西瓜";
  }
  const tab = page && page.querySelector('[data-game-tab="big-watermelon"]');
  if (tab) tab.classList.toggle("is-running", on);
  dyproSetLive("melon", on);
}

function dyproMelonOpened(opened) {
  if (opened === "missing") dyproToast("没找到房间里的西瓜入口。挂机已经打开，小窗出来后会自己跑", "warning");
  else if (opened === "waiting") dyproToast("已经去点西瓜入口，小窗出来后会自己跑", "info");
  else if (opened === "ready") dyproToast("西瓜小窗开着，开始挂机", "success");
  else if (opened === "opened") dyproToast("已经打开西瓜小窗，开始挂机", "success");
}

let dyproMelonFromStart = false;

function dyproWatchMelon(page) {
  const run = dyproMelonRun();
  if (!run || run.dataset.dyproSync === "1") return;
  run.dataset.dyproSync = "1";
  run.addEventListener("click", () => {
    dyproSyncMelon(page);
    if (!dyproMelonOn() || dyproMelonFromStart) return;
    dyproOpenPopup("big-watermelon").then(dyproMelonOpened);
  });
}

async function dyproStartMelon(page) {
  dyproEnsureGame("big-watermelon");
  dyproWatchMelon(page);
  dyproMelonFromStart = true;
  let opened = "missing";
  let running = false;
  try {
    opened = await dyproOpenPopup("big-watermelon");
    running = dyproMelonSetRun(true);
  } finally {
    dyproMelonFromStart = false;
  }
  dyproSyncMelon(page);
  if (!running) {
    dyproToast("西瓜面板还没挂上", "error");
    return;
  }
  dyproMelonOpened(opened);
}

function dyproStopMelon(page) {
  dyproEnsureGame("big-watermelon");
  dyproWatchMelon(page);
  if (!dyproMelonSetRun(false)) {
    dyproToast("西瓜面板还没挂上", "error");
    return;
  }
  dyproSyncMelon(page);
  dyproToast("西瓜已停下", "info");
}

function dyproYuniangHandle() {
  const handle = dyproGameHandles["feiyuniang"];
  return handle && typeof handle.setRun === "function" ? handle : null;
}

function dyproYuniangOn() {
  const handle = dyproYuniangHandle();
  return !!(handle && handle.getStatus().enabled);
}

function dyproSyncYuniang(page) {
  const on = dyproYuniangOn();
  const scope = page || document;
  scope.querySelectorAll("[data-yuniang-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.textContent = on ? "停止保卫鱼娘（运行中）" : "启动保卫鱼娘";
  });
  scope.querySelectorAll('[data-game-tab="feiyuniang"]').forEach((tab) => tab.classList.toggle("is-running", on));
  dyproSetLive("yuniang", on);
}

function dyproYuniangOpened(opened) {
  if (opened === "missing") dyproToast("没找到房间里的保卫鱼娘入口。辅助已经打开，活动小窗出来后会自己跑", "warning");
  else if (opened === "waiting") dyproToast("已经去点保卫鱼娘入口，小窗出来后会自己跑", "info");
  else if (opened === "ready") dyproToast("保卫鱼娘小窗开着，开始跑", "success");
  else dyproToast("已经打开保卫鱼娘小窗，开始跑", "success");
}

async function dyproStartYuniang(page) {
  dyproEnsureGame("feiyuniang");
  const handle = dyproYuniangHandle();
  if (!handle) {
    dyproSyncYuniang(page);
    return;
  }
  let opened = "missing";
  let running = false;
  try {
    opened = await dyproOpenPopup("feiyuniang");
    running = handle.setRun(true);
  } finally {
    dyproSyncYuniang(page);
  }
  if (!running) {
    dyproToast("保卫鱼娘没能启动，可能正在恢复或报错，请看下方面板提示", "error");
    return;
  }
  dyproYuniangOpened(opened);
}

function dyproStopYuniang(page) {
  dyproEnsureGame("feiyuniang");
  const handle = dyproYuniangHandle();
  if (handle) handle.setRun(false);
  dyproSyncYuniang(page);
  dyproToast("保卫鱼娘已停下", "info");
}

function dyproShowGame(page, id) {
  page.querySelectorAll("[data-game-tab]").forEach((button) => {
    button.setAttribute("aria-pressed", button.getAttribute("data-game-tab") === id ? "true" : "false");
  });
  page.querySelectorAll("[data-game]").forEach((pane) => {
    pane.classList.toggle("is-on", pane.getAttribute("data-game") === id);
  });
  if (id !== "fish") dyproEnsureGame(id);
  if (id === "baby-knight") {
    dyproWatchKnight(page);
    dyproSyncKnight(page);
  }
  if (id === "big-watermelon") {
    dyproWatchMelon(page);
    dyproSyncMelon(page);
  }
  if (id === "feiyuniang") dyproSyncYuniang(page);
}

dyproSection({
  id: "games",
  label: "游戏",
  title: "游戏",
  lead: "钓鱼、宝宝骑士、合成大西瓜与保卫鱼娘统一启停，运行状态会同步到 PRO 指示灯。",
  html: [
    '<div class="dypro-seg" data-game-nav>',
    '<button type="button" data-game-tab="fish" aria-pressed="true">钓鱼</button>',
    '<button type="button" data-game-tab="baby-knight" aria-pressed="false">骑士</button>',
    '<button type="button" data-game-tab="big-watermelon" aria-pressed="false">西瓜</button>',
    '<button type="button" data-game-tab="feiyuniang" aria-pressed="false">渔娘</button>',
    "</div>",
    '<div class="dypro-game is-on" data-game="fish">',
    '<div class="dypro-inline"><button type="button" class="dypro-toggle-btn" data-fish-toggle aria-pressed="false">启动钓鱼</button></div>',
    '<label class="dypro-field">时段<select data-key="fishMode"><option value="all">全天</option><option value="contest">只在大赛（12–24 点及 0 点前半小时）</option></select></label>',
    dyproSwitch("fishAutoResume", "进入新直播间自动继续钓鱼", false),
    '<div class="dypro-note" data-fish-log></div>',
    "</div>",
    '<div class="dypro-game" data-game="baby-knight">',
    '<div class="dypro-inline"><button type="button" class="dypro-toggle-btn" data-knight-toggle aria-pressed="false">启动宝宝骑士</button></div>',
    '<p class="dypro-note">启动会自动点开房间里的骑士小窗并开始运行。</p>',
    '<div class="dypro-embed" data-game-slot="baby-knight"></div>',
    "</div>",
    '<div class="dypro-game" data-game="big-watermelon">',
    '<div class="dypro-inline"><button type="button" class="dypro-toggle-btn" data-melon-toggle aria-pressed="false">启动合成大西瓜</button></div>',
    '<p class="dypro-note">启动会自动点开房间里的西瓜小窗并开始挂机。</p>',
    '<div class="dypro-embed" data-game-slot="big-watermelon"></div>',
    "</div>",
    '<div class="dypro-game" data-game="feiyuniang">',
    '<div class="dypro-inline"><button type="button" class="dypro-toggle-btn" data-yuniang-toggle aria-pressed="false">启动保卫鱼娘</button></div>',
    '<p class="dypro-note">启动会自动点开房间里的保卫鱼娘小窗并开始自动挑战；完整设置在下方嵌入面板里。</p>',
    '<div class="dypro-embed" data-game-slot="feiyuniang"></div>',
    "</div>"
  ].join(""),
  sync(page) {
    const interact = dyproLoad().interact;
    const mode = page.querySelector("[data-key='fishMode']");
    const auto = page.querySelector("[data-key='fishAutoResume']");
    if (mode && interact.fishMode) mode.value = interact.fishMode;
    if (auto) auto.checked = !!interact.fishAutoResume;
    dyproSyncFish();
  },
  bind(page) {
    const interact = dyproLoad().interact;
    const fish = page.querySelector('[data-game="fish"]');
    const mode = fish.querySelector("[data-key='fishMode']");
    const auto = fish.querySelector("[data-key='fishAutoResume']");
    if (interact.fishMode) mode.value = interact.fishMode;
    if (auto) {
      auto.checked = !!interact.fishAutoResume;
      auto.addEventListener("change", () => {
        interact.fishAutoResume = auto.checked;
        dyproSave();
      });
    }
    mode.addEventListener("change", () => {
      interact.fishMode = mode.value;
      dyproSave();
    });
    fish.querySelector("[data-fish-toggle]").addEventListener("click", () => {
      if (dyproFishActive) {
        dyproStopFish("");
        dyproFishLog("已停下");
        dyproToast("钓鱼已停下", "info");
        return;
      }
      dyproFishActive = true;
      interact.fishOn = true;
      dyproSave();
      dyproSyncFish();
      dyproStartFish().catch((err) => dyproStopFish(err.message || "钓鱼没连上"));
    });
    dyproSyncFish();
    if (interact.fishAutoResume && interact.fishOn) {
      dyproFishActive = true;
      dyproSyncFish();
      dyproStartFish().catch(() => dyproStopFish("钓鱼没连上"));
    }
    page.querySelector("[data-game-nav]").addEventListener("click", (event) => {
      const id = event.target.getAttribute("data-game-tab");
      if (id) dyproShowGame(page, id);
    });
    page.querySelector("[data-knight-toggle]").addEventListener("click", () => {
      const running = !!(document.getElementById("px-s-run") || {}).checked;
      if (running) dyproStopKnight(page);
      else dyproStartKnight(page);
    });
    page.querySelector("[data-melon-toggle]").addEventListener("click", () => {
      if (dyproMelonOn()) dyproStopMelon(page);
      else dyproStartMelon(page);
    });
    page.querySelector("[data-yuniang-toggle]").addEventListener("click", () => {
      if (dyproYuniangOn()) dyproStopYuniang(page);
      else dyproStartYuniang(page);
    });
  }
});
