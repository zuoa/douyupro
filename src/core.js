const DYPRO_KEY = "dypro-settings-v1";

const dyproRealHiddenDesc = Object.getOwnPropertyDescriptor(Document.prototype, "hidden");
function dyproRealHidden() {
  try {
    return dyproRealHiddenDesc && dyproRealHiddenDesc.get ? Boolean(dyproRealHiddenDesc.get.call(document)) : Boolean(document.hidden);
  } catch (err) {
    return false;
  }
}

let dyproSleepPaused = false;
let dyproBossActive = false;
let dyproInternalSend = false;

const DYPRO_DEFAULTS = {
  clean: {
    ads: true,
    night: false,
    enter: true,
    bg: false,
    repeat: true,
    noJump: true,
    keepPlay: true,
    showDanmaku: true,
    giftEffects: false,
    pk: false
  },
  play: {
    fullscreen: false,
    quality: true,
    rate: 1,
    filter: "none",
    zoom: 1,
    wheel: true,
    cinema: false,
    audio: false,
    boost: 1,
    audioOnly: false,
    p2p: false
  },
  danmaku: {
    size: 16,
    longer: true,
    tail: "",
    images: true,
    plus: true,
    checkSend: true,
    collected: [],
    blockWords: "",
    highlightWords: "",
    highlightHost: true,
    showTime: false,
    hypeRadar: true
  },
  interact: {
    giftId: "20000",
    giftSource: "gift",
    giftCount: 1,
    giftDelay: 300,
    replies: "",
    replyOn: false,
    thanks: "谢谢 {name}",
    thanksOn: false,
    muteOn: false,
    muteWords: "",
    muteHits: 3,
    muteMinutes: 10,
    hypeText: "666",
    fishOn: false,
    fishAutoResume: false,
    fishMode: "all"
  },
  memory: [],
  wall: {
    layout: "2x2",
    slots: []
  },
  ui: {
    onboarded: false,
    chipX: null,
    chipY: null,
    chipSide: "left",
    chipCollapsed: false,
    lastTab: "clean"
  },
  hotkeys: {
    enabled: true
  }
};

let dyproState = null;

function dyproClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function dyproMerge(base, extra) {
  const out = dyproClone(base);
  if (!extra || typeof extra !== "object") return out;
  Object.keys(out).forEach((key) => {
    if (!(key in extra)) return;
    if (Array.isArray(out[key])) {
      out[key] = Array.isArray(extra[key]) ? extra[key] : out[key];
      return;
    }
    if (out[key] && typeof out[key] === "object") {
      out[key] = dyproMerge(out[key], extra[key]);
      return;
    }
    out[key] = extra[key];
  });
  return out;
}

function dyproLoad() {
  if (dyproState) return dyproState;
  let raw = null;
  try {
    if (typeof GM_getValue === "function") raw = GM_getValue(DYPRO_KEY, null);
  } catch (err) {
    raw = null;
  }
  if (raw == null) {
    try {
      raw = localStorage.getItem(DYPRO_KEY);
    } catch (err) {
      raw = null;
    }
  }
  let parsed = null;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      parsed = null;
    }
  } else {
    parsed = raw;
  }
  dyproState = dyproMerge(DYPRO_DEFAULTS, parsed);
  dyproState.danmaku.collected = dyproState.danmaku.collected.slice(0, 200);
  dyproState.memory = dyproState.memory.slice(0, 40);
  return dyproState;
}

function dyproSave() {
  const data = JSON.stringify(dyproLoad());
  try {
    if (typeof GM_setValue === "function") GM_setValue(DYPRO_KEY, data);
  } catch (err) {
    /* preview has no GM storage */
  }
  try {
    localStorage.setItem(DYPRO_KEY, data);
  } catch (err) {
    /* private mode */
  }
}

function dyproPreview() {
  return window.DYPRO_PREVIEW === true;
}

function dyproInFrame() {
  try {
    return window.top !== window;
  } catch (err) {
    return true;
  }
}

function dyproGameKind() {
  const path = String(location.pathname || "") + String(location.search || "");
  if (/vibe-lab-act202608-game|magic-brother/.test(path)) return "baby-knight";
  if (/vibe-lab-act202607-game/.test(path)) return "big-watermelon";
  if (/vibe-lab-act202606-game/.test(path)) return "feiyuniang";
  return "";
}

function dyproEscape(text) {
  return String(text == null ? "" : text).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function dyproIsNonRoomPath(pathname) {
  const path = String(pathname != null ? pathname : (location.pathname || "/"));
  if (path === "/" || path === "/index.html") return true;
  if (/^\/g_/i.test(path)) return true;
  return /^\/(directory|search|member|cms|cate|rank|channel|client|pages|help|download|video)(\/|$|\?)/i.test(path);
}

function dyproIsRoom() {
  if (dyproInFrame() || dyproGameKind()) return false;
  if (dyproPreview()) return true;
  const host = location.hostname;
  const onDouyu = /(^|\.)douyu\.com$/.test(host) || /(^|\.)douyucdn\.cn$/.test(host);
  if (!onDouyu) return false;
  if (/passport\.|yuba\.|v\.|cz\./.test(host)) return false;
  if (dyproIsNonRoomPath()) return false;
  return true;
}

function dyproDetectRoom() {
  if (dyproPreview()) return true;
  if (/^\d+$/.test(dyproRoomId())) return true;
  return Boolean(document.querySelector("#js-player-video, .layout-Player, #js-barrage-list"));
}

function dyproCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : "";
}

function dyproIsLoggedIn() {
  return dyproPreview() || Boolean(dyproCookie("acf_uid"));
}

function dyproParseDouyuRoom(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (/^\d+$/.test(text)) return text;
  const ridParam = text.match(/[?&]rid=(\d+)/i);
  if (ridParam) return ridParam[1];
  const urlMatch = text.match(/^https?:\/\/(?:www\.|m\.)?douyu\.com\/(?:beta\/)?(?:topic\/[^/?#]+\?.*?rid=)?(\d+)(?:[/?#]|$)/i);
  if (urlMatch) return urlMatch[1];
  return "";
}

function dyproResetSettings() {
  const prevOnboard = dyproLoad().ui && dyproLoad().ui.onboarded;
  const fresh = dyproClone(DYPRO_DEFAULTS);
  fresh.ui.onboarded = !!prevOnboard;
  const current = dyproLoad();
  Object.keys(fresh).forEach((key) => {
    current[key] = fresh[key];
  });
  dyproSave();
  return current;
}

function dyproExportSettings() {
  return JSON.stringify(dyproLoad(), null, 2);
}

function dyproImportSettings(rawText) {
  const parsed = JSON.parse(String(rawText || ""));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("配置格式不对");
  }
  const merged = dyproMerge(DYPRO_DEFAULTS, parsed);
  merged.danmaku.collected = merged.danmaku.collected.slice(0, 200);
  merged.memory = merged.memory.slice(0, 40);
  const current = dyproLoad();
  Object.keys(merged).forEach((key) => {
    current[key] = merged[key];
  });
  dyproSave();
  return current;
}

let dyproBackpackCache = { ts: 0, rid: "", items: null };

async function dyproFetchBackpack(force) {
  const rid = dyproRoomId() || "100";
  if (!force && dyproBackpackCache.items && dyproBackpackCache.rid === rid && Date.now() - dyproBackpackCache.ts < 60000) {
    return dyproBackpackCache.items;
  }
  if (dyproPreview()) {
    const nowSec = Math.floor(Date.now() / 1000);
    const items = [
      { id: "268", name: "荧光棒", count: 18, expiryTs: nowSec + 3600 * 10, expiringSoon: true, isGlowstick: true },
      { id: "20000", name: "弱鸡", count: 6, expiryTs: nowSec + 3600 * 72, expiringSoon: false, isGlowstick: false },
      { id: "20008", name: "赞", count: 12, expiryTs: 0, expiringSoon: false, isGlowstick: false }
    ];
    dyproBackpackCache = { ts: Date.now(), rid, items };
    return items;
  }
  if (!dyproIsLoggedIn()) return [];
  const bag = await dyproJson("https://www.douyu.com/japi/prop/backpack/web/v5?rid=" + encodeURIComponent(rid));
  const list = (bag && bag.data && bag.data.list) || [];
  const nowSec = Math.floor(Date.now() / 1000);
  const items = list.map((item) => {
    const id = String(item.id != null ? item.id : "");
    const count = Number(item.count || item.propCount || 0);
    let expiryTs = 0;
    if (Array.isArray(item.batchInfo) && item.batchInfo.length) {
      const soonest = item.batchInfo.map((b) => Number(b.expiry || b.expire || 0)).filter((n) => n > 0).sort((a, b) => a - b)[0];
      if (soonest) expiryTs = soonest > 1e12 ? Math.floor(soonest / 1000) : soonest;
    } else if (item.expiry || item.expireTime) {
      const raw = Number(item.expiry || item.expireTime || 0);
      expiryTs = raw > 1e12 ? Math.floor(raw / 1000) : raw;
    }
    const leftSec = expiryTs ? expiryTs - nowSec : 0;
    return {
      id,
      name: String(item.name || ("道具 " + id)),
      count,
      expiryTs,
      expiringSoon: expiryTs > 0 && leftSec > 0 && leftSec <= 86400,
      isGlowstick: id === "268" || id === "2358"
    };
  }).filter((item) => item.id && item.count > 0);
  dyproBackpackCache = { ts: Date.now(), rid, items };
  return items;
}

let dyproFollowsCache = { ts: 0, list: null };

async function dyproFetchLiveFollows(force) {
  if (!force && dyproFollowsCache.list && Date.now() - dyproFollowsCache.ts < 60000) {
    return dyproFollowsCache.list;
  }
  if (dyproPreview()) {
    const list = [
      { roomId: "100", name: "预览主播 A", title: "测试直播中" },
      { roomId: "9999", name: "英雄联盟官方", title: "赛后复盘" },
      { roomId: "74751", name: "主机游戏间", title: "通关挑战" }
    ];
    dyproFollowsCache = { ts: Date.now(), list };
    return list;
  }
  if (!dyproIsLoggedIn()) return [];
  const res = await dyproJson("https://www.douyu.com/wgapi/livenc/liveweb/follow/list?page=1&limit=30");
  const raw = (res && res.data && res.data.list) || [];
  const list = raw
    .filter((room) => String(room.show_status) === "1")
    .map((room) => ({
      roomId: String(room.room_id || ""),
      name: String(room.nickname || room.owner_name || ("房间 " + room.room_id)),
      title: String(room.room_name || "")
    }))
    .filter((room) => /^\d+$/.test(room.roomId));
  dyproFollowsCache = { ts: Date.now(), list };
  return list;
}

function dyproToken() {
  return ["acf_uid", "acf_biz", "acf_stk", "acf_ct", "acf_ltkid"].map(dyproCookie).join("_");
}

function dyproCcn() {
  return dyproCookie("acf_ccn") || "1";
}

function dyproRoomId() {
  if (dyproPreview()) return "100";
  try {
    const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
    if (page.$ROOM && page.$ROOM.room_id) return String(page.$ROOM.room_id);
  } catch (err) {
    /* page globals can throw */
  }
  const link = document.querySelector('link[rel="canonical"]');
  if (link) {
    const id = (link.getAttribute("href") || "").split("/").pop();
    if (/^\d+$/.test(id)) return id;
  }
  const ridParam = String(location.search || "").match(/[?&]rid=(\d+)/i);
  if (ridParam) return ridParam[1];
  const path = location.pathname.match(/(\d{3,})/);
  return path ? path[1] : "";
}

function dyproCloseToast(card) {
  if (!card || !card.isConnected || card.classList.contains("is-out")) return;
  clearInterval(card._timer);
  card.classList.add("is-out");
  setTimeout(() => {
    if (card.isConnected) card.remove();
  }, 260);
}

function dyproToast(text, type, options) {
  const kind = typeof type === "string" ? type : "info";
  const opts = (type && typeof type === "object") ? type : (options || {});
  const step = opts.timeout == null ? 30 : opts.timeout;
  let host = document.getElementById("dypro-toasts");
  if (!host) {
    host = document.createElement("div");
    host.id = "dypro-toasts";
    host.className = "dypro-toasts";
    document.documentElement.appendChild(host);
  }
  let card = opts.replace ? host.querySelector('[data-replace="' + opts.replace + '"]') : null;
  if (!card) {
    while (host.children.length >= 5) {
      const old = host.firstElementChild;
      clearInterval(old._timer);
      old.remove();
    }
    card = document.createElement("div");
    card.setAttribute("role", "status");
    if (opts.replace) card.dataset.replace = opts.replace;
    card.innerHTML = '<button type="button" class="dypro-toast__close" aria-label="关闭">×</button><div class="dypro-toast__body"></div><div class="dypro-toast__bar"></div>';
    card.querySelector(".dypro-toast__close").addEventListener("click", () => dyproCloseToast(card));
    host.appendChild(card);
  }
  card.className = "dypro-toast is-on dypro-toast--" + kind;
  const bodyEl = card.querySelector(".dypro-toast__body");
  bodyEl.textContent = text;
  if (opts.action && opts.action.label && typeof opts.action.onClick === "function") {
    const actBtn = document.createElement("button");
    actBtn.type = "button";
    actBtn.className = "dypro-toast__act";
    actBtn.textContent = opts.action.label;
    actBtn.addEventListener("click", () => {
      opts.action.onClick();
      dyproCloseToast(card);
    });
    bodyEl.appendChild(document.createTextNode(" "));
    bodyEl.appendChild(actBtn);
  }
  const bar = card.querySelector(".dypro-toast__bar");
  bar.style.width = "100%";
  clearInterval(card._timer);
  if (opts.sticky) return card;
  let width = 100;
  card._timer = setInterval(() => {
    width -= 1;
    bar.style.width = Math.max(width, 0) + "%";
    if (width <= 0) dyproCloseToast(card);
  }, step);
  return card;
}

function dyproJson(url, options) {
  const opts = options || {};
  const method = opts.method || "GET";
  const headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
  if (typeof GM_xmlhttpRequest === "function" && opts.gm) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method,
        url,
        headers,
        data: opts.body,
        responseType: "json",
        anonymous: opts.anonymous,
        timeout: opts.timeout,
        onload: (res) => resolve(res.response || {}),
        onerror: () => reject(new Error("请求失败")),
        ontimeout: () => reject(new Error("请求超时"))
      });
    });
  }
  return fetch(url, {
    method,
    headers,
    body: opts.body,
    credentials: opts.anonymous ? "omit" : "include",
    signal: opts.timeout ? AbortSignal.timeout(opts.timeout) : undefined
  }).then((res) => res.json());
}

function dyproForm(url, body, headers, gm) {
  return dyproJson(url, {
    method: "POST",
    gm,
    headers: Object.assign({ "Content-Type": "application/x-www-form-urlencoded" }, headers || {}),
    body
  });
}

const dyproBarrageListeners = [];
let dyproBarrageStarted = false;

function dyproOnBarrage(fn) {
  dyproBarrageListeners.push(fn);
  dyproStartBarrage();
}

function dyproPlainText(node) {
  if (!node) return "";
  const clone = node.cloneNode(true);
  clone.querySelectorAll(".dypro-plus, .dypro-shot, .dypro-ts").forEach((el) => el.remove());
  return clone.textContent.replace(/\s+/g, " ").trim();
}

function dyproReadItem(node) {
  if (!node || node.nodeType !== 1) return null;
  if (node.id === "js-barrage-list") return null;
  const userNode = node.querySelector('[class*="nick"], [class*="Name"], [class*="name"]');
  const textNode = node.querySelector('[class*="content"], [class*="text"], [class*="msg"]');
  const user = userNode ? dyproPlainText(userNode) : "";
  const text = (node.dataset && node.dataset.dyproText) || dyproPlainText(textNode || node);
  if (!text || text.length > 400) return null;
  return { node, user, text };
}

function dyproStartBarrage() {
  if (dyproBarrageStarted) return;
  dyproBarrageStarted = true;
  const seen = new WeakSet();
  const pump = () => {
    const list = document.getElementById("js-barrage-list") || document.querySelector('[class*="Barrage-list"]');
    if (!list) return;
    if (list.dataset.dyproWatch === "1") return;
    list.dataset.dyproWatch = "1";
    const emit = (node) => {
      const item = dyproReadItem(node);
      if (!item || seen.has(item.node)) return;
      seen.add(item.node);
      dyproBarrageListeners.forEach((fn) => {
        try {
          fn(item);
        } catch (err) {
          console.error(err);
        }
      });
    };
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 1) emit(node);
        });
      });
    });
    observer.observe(list, { childList: true });
    setTimeout(() => list.querySelectorAll(":scope > *").forEach(emit), 0);
  };
  setTimeout(pump, 0);
  const timer = setInterval(() => {
    pump();
    if (document.getElementById("js-barrage-list")) clearInterval(timer);
  }, 800);
  setTimeout(() => clearInterval(timer), 20000);
}

function dyproPage() {
  return typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
}

function dyproShown(node) {
  if (!node || (node.closest && node.closest("[hidden], [aria-hidden='true']"))) return false;
  const rect = node.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function dyproPick(scope, selectors) {
  for (let i = 0; i < selectors.length; i += 1) {
    const matches = Array.from(scope.querySelectorAll(selectors[i]));
    const shown = matches.filter(dyproShown);
    if (shown.length) return shown[0];
    if (matches.length === 1) return matches[0];
  }
  return null;
}

function dyproChatBox() {
  const root = document.querySelector(".ChatSend") || document;
  return dyproPick(root, [
    "textarea.ChatSend-txt",
    ".ChatSend-txt textarea",
    "textarea[class*='ChatSend']",
    ".ChatSend textarea",
    ".ChatSend-txt input",
    ".ChatSend input[type='text']",
    ".ChatSend-txt[contenteditable]:not([contenteditable='false'])",
    ".ChatSend [contenteditable]:not([contenteditable='false'])"
  ]);
}

function dyproChatButton() {
  const root = document.querySelector(".ChatSend") || document;
  return dyproPick(root, [
    ".ChatSend-button",
    "[class*='ChatSend-button']",
    ".ChatSend button[type='submit']",
    ".ChatSend button"
  ]);
}

function dyproInputText(box) {
  if (!box) return "";
  return box.matches("textarea, input") ? box.value : (box.textContent || "");
}

function dyproSetInput(box, value) {
  const page = dyproPage();
  if (box.matches("textarea, input")) {
    const proto = box.tagName === "TEXTAREA" ? page.HTMLTextAreaElement.prototype : page.HTMLInputElement.prototype;
    const set = Object.getOwnPropertyDescriptor(proto, "value").set;
    set.call(box, value);
    const InputEvent = page.InputEvent || Event;
    box.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
    return;
  }
  box.focus();
  const doc = box.ownerDocument;
  const sel = page.getSelection();
  if (sel && doc.createRange) {
    const range = doc.createRange();
    range.selectNodeContents(box);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const wrote = doc.execCommand && doc.execCommand("insertText", false, value);
  if (!wrote || dyproInputText(box).trim() !== String(value).trim()) box.textContent = value;
  const InputEvent = page.InputEvent || Event;
  box.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
}

let dyproLastSent = "";

function dyproSendChat(text) {
  const body = String(text || "").trim();
  if (!body) return false;
  if (dyproPreview()) {
    dyproToast("预览不会发送：" + body);
    return true;
  }
  const box = dyproChatBox();
  if (!box) {
    dyproToast("找不到弹幕输入框");
    return false;
  }
  try {
    dyproSetInput(box, body);
  } catch (err) {
    dyproToast("弹幕没写进输入框");
    return false;
  }
  dyproLastSent = body;
  const button = dyproChatButton();
  if (!button) {
    dyproToast("找不到发送按钮");
    return false;
  }
  const fire = () => {
    if (!box.isConnected || !button.isConnected) return;
    if (dyproInputText(box).trim() !== body) {
      dyproToast("弹幕没写进输入框");
      return;
    }
    const clickSend = () => {
      dyproInternalSend = true;
      try {
        button.click();
      } finally {
        setTimeout(() => { dyproInternalSend = false; }, 120);
      }
    };
    if (button.disabled || button.getAttribute("aria-disabled") === "true") {
      setTimeout(() => {
        if (!button.disabled && button.getAttribute("aria-disabled") !== "true") clickSend();
        else dyproToast("发送按钮还不可用");
      }, 60);
      return;
    }
    clickSend();
  };
  // React 要等这次 input 结束才记住文字并放开发送。同一拍去点，会当成空弹幕。
  setTimeout(fire, 0);
  return true;
}

function dyproMainVideo() {
  const videos = Array.from(document.querySelectorAll("video"));
  if (!videos.length) return null;
  videos.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
  return videos[0];
}
