const DYPRO_LOGO_MARK = '<svg class="dypro-logo-mark" viewBox="10 14 46 35" width="20" height="15" fill="none" aria-hidden="true"><defs><linearGradient id="dypro-m-u" x1="23" y1="16" x2="54" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffe785"/><stop offset="55%" stop-color="#ffb224"/><stop offset="100%" stop-color="#ff8a18"/></linearGradient><linearGradient id="dypro-m-l" x1="23" y1="32" x2="54" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ff9914"/><stop offset="100%" stop-color="#df4d12"/></linearGradient><linearGradient id="dypro-m-t" x1="11" y1="18" x2="23" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#f7fcfa"/><stop offset="100%" stop-color="#84d2c4"/></linearGradient></defs><path d="M11.6 19.6C10.9 18.4 12.1 17 13.4 17.7C17.8 20.1 21.1 24.7 22.8 30.6C23.1 31.5 23.1 32.5 22.8 33.4C21.1 39.3 17.8 43.9 13.4 46.3C12.1 47 10.9 45.6 11.6 44.4L16.7 34.7C17.6 33 17.6 31 16.7 29.3L11.6 19.6Z" fill="url(#dypro-m-t)"/><path d="M24.2 31.8H54.4C54.2 32.9 53.7 33.9 52.8 34.6C46.5 39.9 38.8 44.3 30.8 46.8C29.4 47.2 28.2 45.8 28.8 44.4L30.4 41C26.7 39.2 24.5 35.9 24.2 31.8Z" fill="url(#dypro-m-l)"/><path d="M24.2 32.2C24.7 24.3 29.1 18.4 35.8 15.6C37.1 15 38.4 16.4 37.8 17.7L36.8 20C43.1 21.8 48.6 25.4 53.1 29.8C54.3 31 54.6 31.7 54.4 32.2H24.2Z" fill="url(#dypro-m-u)"/><circle cx="42.6" cy="29.1" r="2.5" fill="#07151b"/><circle cx="43.5" cy="28.3" r="0.9" fill="#fffef7"/></svg>';
const DYPRO_LOGO_BADGE = '<svg class="dypro-logo-badge" viewBox="0 0 64 64" width="38" height="38" fill="none" aria-hidden="true"><defs><linearGradient id="dypro-b-bg" x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#173b46"/><stop offset="55%" stop-color="#0b1f27"/><stop offset="100%" stop-color="#061015"/></linearGradient><radialGradient id="dypro-b-glow" cx="36" cy="32" r="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffb020" stop-opacity="0.3"/><stop offset="100%" stop-color="#ffb020" stop-opacity="0"/></radialGradient><linearGradient id="dypro-b-u" x1="23" y1="16" x2="54" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffe785"/><stop offset="55%" stop-color="#ffb224"/><stop offset="100%" stop-color="#ff8a18"/></linearGradient><linearGradient id="dypro-b-l" x1="23" y1="32" x2="54" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ff9914"/><stop offset="100%" stop-color="#df4d12"/></linearGradient><linearGradient id="dypro-b-t" x1="11" y1="18" x2="23" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#f7fcfa"/><stop offset="100%" stop-color="#84d2c4"/></linearGradient></defs><rect x="1" y="1" width="62" height="62" rx="15" fill="url(#dypro-b-bg)" stroke="#2f616b" stroke-width="1.5"/><rect x="2.5" y="2.5" width="59" height="59" rx="13.5" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1"/><circle cx="36" cy="32" r="24" fill="url(#dypro-b-glow)"/><circle cx="51" cy="13" r="4.4" fill="#ff5436" opacity="0.24"/><circle cx="51" cy="13" r="2.1" fill="#ff5c3a"/><path d="M11.6 19.6C10.9 18.4 12.1 17 13.4 17.7C17.8 20.1 21.1 24.7 22.8 30.6C23.1 31.5 23.1 32.5 22.8 33.4C21.1 39.3 17.8 43.9 13.4 46.3C12.1 47 10.9 45.6 11.6 44.4L16.7 34.7C17.6 33 17.6 31 16.7 29.3L11.6 19.6Z" fill="url(#dypro-b-t)"/><path d="M24.2 31.8H54.4C54.2 32.9 53.7 33.9 52.8 34.6C46.5 39.9 38.8 44.3 30.8 46.8C29.4 47.2 28.2 45.8 28.8 44.4L30.4 41C26.7 39.2 24.5 35.9 24.2 31.8Z" fill="url(#dypro-b-l)"/><path d="M24.2 32.2C24.7 24.3 29.1 18.4 35.8 15.6C37.1 15 38.4 16.4 37.8 17.7L36.8 20C43.1 21.8 48.6 25.4 53.1 29.8C54.3 31 54.6 31.7 54.4 32.2H24.2Z" fill="url(#dypro-b-u)"/><circle cx="42.6" cy="29.1" r="2.5" fill="#07151b"/><circle cx="43.5" cy="28.3" r="0.9" fill="#fffef7"/></svg>';

const dyproSections = [];
const dyproLiveSources = new Set();
const dyproLiveLabels = {
  fish: "钓鱼",
  knight: "宝宝骑士",
  melon: "合成大西瓜",
  yuniang: "保卫鱼娘",
  task: "签到/续牌",
  sleep: "睡眠定时",
  default: "任务"
};
const dyproChipBadges = { sleep: "", hype: "" };
let dyproHypeTimer = 0;
let dyproDeskEl = null;
let dyproChipEl = null;
let dyproBossSaved = null;

function dyproSection(def) {
  dyproSections.push(def);
}

function dyproSwitch(key, label, checked, opts) {
  const badge = opts && opts.badge ? '<em class="dypro-badge">' + dyproEscape(opts.badge) + "</em>" : "";
  return '<label class="dypro-switch"><span>' + label + badge + '</span><input type="checkbox" data-key="' + key + '"' + (checked ? " checked" : "") + "></label>";
}

function dyproFold(id, title, bodyHtml, opts) {
  const openAttr = opts && opts.open ? " open" : "";
  const meta = opts && opts.meta ? dyproEscape(opts.meta) : "";
  return '<details class="dypro-fold" data-fold="' + dyproEscape(id) + '"' + openAttr + '>'
    + '<summary><span class="dypro-fold-title">' + dyproEscape(title) + '</span>'
    + '<em class="dypro-fold-meta" data-fold-meta="' + dyproEscape(id) + '">' + meta + "</em></summary>"
    + '<div class="dypro-fold-body">' + bodyHtml + "</div></details>";
}

function dyproSetFoldMeta(scope, id, text, active) {
  const root = scope || dyproDeskEl || document;
  const el = root.querySelector('[data-fold-meta="' + id + '"]');
  if (!el) return;
  el.textContent = text || "";
  el.classList.toggle("is-active", Boolean(active));
}

function dyproQuickBarHtml() {
  const keys = [
    ["cinema", "影院", "影院模式 (Alt+C)", '<rect x="3" y="5" width="18" height="14"/><path d="M7 5v14M17 5v14"/>', true],
    ["audioOnly", "仅听声", "仅听声音省电", '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6"/><rect x="17" y="14" width="4" height="6"/>', true],
    ["night", "夜间", "夜间页面", '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', true],
    ["boss", "老板键", "老板键静音遮罩 (Alt+B)", '<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h6"/>'],
    ["shot", "截图", "纯净画面截图 (Alt+S)", '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'],
    ["pip", "画中画", "当前直播画中画", '<rect x="3" y="5" width="18" height="14"/><rect x="12" y="11" width="6" height="5"/>'],
    ["wall", "监控墙", "打开 / 收起监控墙", '<path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/>', true],
    ["signin", "全签", "一键执行今日全部签到", '<path d="M5 12.5l4.5 4.5L19 7.5"/>']
  ];
  const buttons = keys.map(([id, label, title, icon, toggle]) => {
    return '<button type="button" data-quick="' + id + '" title="' + title + '"'
      + (toggle ? ' aria-pressed="false"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">'
      + icon + '</svg><span>' + label + '</span></button>';
  }).join("");
  return '<div class="dypro-quickbar" data-quickbar role="group" aria-label="快捷操作">' + buttons + '</div>';
}

function dyproSyncQuickBar() {
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!desk) return;
  const state = dyproLoad();
  const wall = document.getElementById("dypro-wall");
  const wallOpen = !!(wall && wall.classList.contains("is-open"));
  const flags = {
    cinema: !!state.play.cinema,
    audioOnly: !!state.play.audioOnly,
    night: !!state.clean.night,
    wall: wallOpen
  };
  Object.keys(flags).forEach((k) => {
    const btn = desk.querySelector('[data-quick="' + k + '"]');
    if (btn) btn.setAttribute("aria-pressed", flags[k] ? "true" : "false");
  });
}

function dyproSyncRailDots() {
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!desk) return;
  const state = dyproLoad();
  const runningGames = ["fish", "knight", "melon", "yuniang"].filter((id) => dyproLiveSources.has(id));
  const activeTabs = {
    play: dyproLiveSources.has("sleep") || !!state.play.audioOnly || !!state.play.cinema,
    interact: !!(state.interact.replyOn || state.interact.thanksOn || state.interact.muteOn),
    games: runningGames.length > 0,
    tasks: dyproLiveSources.has("task")
  };
  const gameStat = desk.querySelector('#dypro-page-games .dypro-sec-stat');
  if (gameStat) {
    gameStat.hidden = !activeTabs.games;
    gameStat.classList.toggle("is-on", activeTabs.games);
    if (activeTabs.games) {
      const label = runningGames.length === 1 ? dyproLiveLabels[runningGames[0]] : runningGames.length + " 项";
      gameStat.textContent = label + "运行中";
    }
  }
  desk.querySelectorAll(".dypro-rail [data-tab]").forEach((btn) => {
    const id = btn.getAttribute("data-tab");
    btn.classList.toggle("is-live", Boolean(activeTabs[id]));
  });
}

function dyproHandleQuickAction(act) {
  const state = dyproLoad();
  if (act === "cinema") {
    state.play.cinema = !state.play.cinema;
    dyproSave();
    dyproRefreshUI();
    dyproToast(state.play.cinema ? "影院模式已开启" : "已退出影院模式", "info", { replace: "cinema", timeout: 16 });
  } else if (act === "audioOnly") {
    state.play.audioOnly = !state.play.audioOnly;
    dyproSave();
    dyproRefreshUI();
    dyproToast(state.play.audioOnly ? "已开启仅听声音省电" : "已恢复视频画面", "info", { replace: "audio-only", timeout: 16 });
  } else if (act === "night") {
    state.clean.night = !state.clean.night;
    dyproSave();
    dyproRefreshUI();
  } else if (act === "boss") {
    dyproToggleBossKey();
  } else if (act === "shot") {
    if (typeof dyproCaptureScreenshot === "function") dyproCaptureScreenshot();
  } else if (act === "pip") {
    if (dyproPreview()) dyproToast("预览页没有直播画面");
    else if (typeof dyproPip === "function") dyproPip();
  } else if (act === "wall") {
    const wall = document.getElementById("dypro-wall");
    if (wall && wall.classList.contains("is-open")) {
      if (typeof dyproCloseWall === "function") dyproCloseWall();
    } else if (typeof dyproOpenWall === "function") {
      dyproOpenWall();
    }
  } else if (act === "signin") {
    dyproShowTab("tasks");
    const desk = dyproDeskEl || document.getElementById("dypro-desk");
    const btn = desk && desk.querySelector('[data-page="tasks"] [data-act="all-in-one"]');
    if (btn) btn.click();
  }
}

function dyproUpdateChipChrome() {
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  const tally = document.getElementById("dypro-tally");
  const badge = document.getElementById("dypro-chip-badge");
  if (!chip || !tally) return;
  const active = dyproLiveSources.size > 0;
  tally.classList.toggle("is-live", active);
  const names = Array.from(dyproLiveSources).map((k) => dyproLiveLabels[k] || k);
  const stateTip = active
    ? "运行中（红灯）：" + names.join("、")
    : "待机（琥珀灯）";
  chip.title = "DouyuPro · " + stateTip + " · 点击展开，拖动移位，Alt+P 开关";
  if (dyproDeskEl) {
    const status = dyproDeskEl.querySelector(".dypro-status");
    status.title = stateTip;
    status.querySelector(".dypro-tally").classList.toggle("is-live", active);
    const label = status.querySelector("[data-desk-state]");
    const text = active ? "运行中" : "待机";
    if (label.textContent !== text) label.textContent = text;
  }
  if (badge) {
    const text = dyproChipBadges.hype || dyproChipBadges.sleep || "";
    badge.textContent = text;
    badge.hidden = !text;
    badge.classList.toggle("is-hype", Boolean(dyproChipBadges.hype));
  }
}

function dyproSetLive(source, on) {
  let key = "default";
  let flag = false;
  if (typeof source === "boolean") {
    flag = source;
  } else {
    key = String(source || "default");
    flag = Boolean(on);
  }
  if (flag) dyproLiveSources.add(key);
  else dyproLiveSources.delete(key);
  dyproUpdateChipChrome();
  dyproSyncRailDots();
}

function dyproSetChipBadge(kind, text) {
  dyproChipBadges[kind] = String(text || "");
  dyproUpdateChipChrome();
}

function dyproSetHype(on) {
  clearTimeout(dyproHypeTimer);
  if (on) {
    dyproSetChipBadge("hype", "高能");
    dyproHypeTimer = setTimeout(() => dyproSetChipBadge("hype", ""), 15000);
  } else {
    dyproSetChipBadge("hype", "");
  }
}

function dyproClampChip(x, y, chip) {
  const w = (chip && chip.offsetWidth) || 74;
  const h = (chip && chip.offsetHeight) || 36;
  const maxX = Math.max(8, document.documentElement.clientWidth - w - 8);
  const maxY = Math.max(8, document.documentElement.clientHeight - h - 8);
  return {
    x: Math.min(maxX, Math.max(8, x)),
    y: Math.min(maxY, Math.max(8, y))
  };
}

function dyproPositionDesk() {
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!chip || !desk || !desk.classList.contains("is-open")) return;
  if (window.innerWidth <= 720) {
    desk.style.left = "";
    desk.style.top = "";
    desk.style.right = "";
    desk.style.bottom = "";
    return;
  }
  const rect = chip.getBoundingClientRect();
  const { width: deskW, height: deskH } = desk.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const maxLeft = clientWidth - deskW - 12;
  const maxTop = clientHeight - deskH - 12;
  const preferredLeft = rect.left > maxLeft ? rect.right - deskW : rect.left;
  const left = Math.max(12, Math.min(preferredLeft, maxLeft));
  let top = rect.bottom + 10;
  if (top > maxTop) {
    const above = rect.top - deskH - 10;
    top = above >= 12 ? above : Math.max(12, maxTop);
  }
  desk.style.left = Math.round(left) + "px";
  desk.style.top = Math.round(top) + "px";
  desk.style.right = "auto";
  desk.style.bottom = "auto";
}

function dyproApplyChipPosition() {
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  if (!chip) return;
  const ui = dyproLoad().ui;
  const collapsed = Boolean(ui.chipCollapsed);
  chip.classList.toggle("is-collapsed", collapsed);
  chip.classList.toggle("is-right", ui.chipSide === "right");
  if (window.innerWidth <= 720) {
    chip.style.left = "";
    chip.style.top = "";
    chip.style.right = "";
    chip.style.bottom = "";
    return;
  }
  if (collapsed) {
    const y = ui.chipY != null ? dyproClampChip(8, ui.chipY, chip).y : 76;
    chip.style.top = Math.round(y) + "px";
    chip.style.bottom = "auto";
    if (ui.chipSide === "right") {
      chip.style.left = "auto";
      chip.style.right = "0px";
    } else {
      chip.style.left = "0px";
      chip.style.right = "auto";
    }
    return;
  }
  if (ui.chipX != null && ui.chipY != null) {
    const pos = dyproClampChip(ui.chipX, ui.chipY, chip);
    chip.style.left = Math.round(pos.x) + "px";
    chip.style.top = Math.round(pos.y) + "px";
    chip.style.right = "auto";
    chip.style.bottom = "auto";
  } else {
    chip.style.left = "18px";
    chip.style.top = "76px";
    chip.style.right = "auto";
    chip.style.bottom = "auto";
  }
  if (dyproDeskEl && dyproDeskEl.classList.contains("is-open")) dyproPositionDesk();
}

function dyproResetChipPosition() {
  const ui = dyproLoad().ui;
  ui.chipX = null;
  ui.chipY = null;
  ui.chipSide = "left";
  ui.chipCollapsed = false;
  dyproSave();
  dyproApplyChipPosition();
}

function dyproSetOpen(open) {
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  if (!desk || !chip) return;
  if (open && dyproLoad().ui.chipCollapsed) {
    dyproLoad().ui.chipCollapsed = false;
    dyproSave();
    dyproApplyChipPosition();
  }
  const returnFocus = !open && desk.contains(document.activeElement);
  desk.classList.toggle("is-open", Boolean(open));
  chip.setAttribute("aria-expanded", open ? "true" : "false");
  if (returnFocus) chip.focus({ preventScroll: true });
  if (open) {
    if (typeof dyproHideRevPop === "function") dyproHideRevPop(true);
    const rid = dyproRoomId();
    const room = desk.querySelector(".dypro-room");
    room.textContent = rid ? "房间 " + rid : "";
    room.hidden = !rid;
    dyproPositionDesk();
    const active = desk.querySelector(".dypro-section.is-on");
    if (active) {
      const id = active.getAttribute("data-page");
      const sec = dyproSections.find((s) => s.id === id);
      if (sec && sec.onShow) sec.onShow(active);
    }
  }
}

function dyproShowTab(id, opts) {
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!desk) return;
  if (!dyproSections.some((s) => s.id === id)) id = dyproSections[0] ? dyproSections[0].id : "clean";
  if (desk.querySelector(".dypro-section.is-on")?.dataset.page !== id) {
    desk.querySelector(".dypro-main").scrollTop = 0;
  }
  desk.querySelectorAll(".dypro-rail [data-tab]").forEach((button) => {
    const active = button.dataset.tab === id;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  desk.querySelectorAll(".dypro-section").forEach((page) => {
    const active = page.dataset.page === id;
    page.classList.toggle("is-on", active);
    if (active) {
      const sec = dyproSections.find((s) => s.id === id);
      if (sec && sec.onShow) sec.onShow(page);
    }
  });
  if (!opts || !opts.skipSave) {
    const ui = dyproLoad().ui;
    if (ui.lastTab !== id) {
      ui.lastTab = id;
      dyproSave();
    }
  }
}

function dyproSyncSectionStat(page) {
  if (page.dataset.page === "games") return;
  const stat = page.querySelector(".dypro-sec-stat");
  const switches = page.querySelectorAll(".dypro-switch input[type=checkbox]");
  if (switches.length < 2) return;
  const on = Array.from(switches).filter((input) => input.checked).length;
  stat.textContent = "已开 " + on + "/" + switches.length;
  stat.hidden = false;
  stat.classList.toggle("is-on", on > 0);
}

function dyproRefreshUI() {
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!desk) return;
  const guide = desk.querySelector("[data-onboard]");
  if (guide) guide.hidden = Boolean(dyproLoad().ui.onboarded);
  dyproSections.forEach((section) => {
    const page = desk.querySelector('[data-page="' + section.id + '"]');
    if (!page) return;
    if (section.sync) section.sync(page);
    dyproSyncSectionStat(page);
  });
  desk.querySelector("[data-desk-hotkeys]").hidden = !dyproLoad().hotkeys.enabled;
  dyproApplyChipPosition();
  dyproUpdateChipChrome();
  dyproSyncQuickBar();
  dyproSyncRailDots();
}

function dyproToggleBossKey() {
  let mask = document.getElementById("dypro-boss");
  if (dyproBossActive) {
    dyproBossActive = false;
    if (mask) mask.remove();
    if (dyproBossSaved) {
      const main = dyproBossSaved.video;
      if (main && main.isConnected) {
        main.muted = dyproBossSaved.muted;
        if (dyproBossSaved.wasPlaying && !dyproSleepPaused) main.play().catch(() => {});
      }
      dyproBossSaved.wallVideos.forEach((entry) => {
        if (entry.video && entry.video.isConnected) entry.video.muted = entry.muted;
      });
      dyproBossSaved = null;
    }
    return;
  }
  dyproBossActive = true;
  dyproSetOpen(false);
  const main = dyproMainVideo();
  const wallVideos = Array.from(document.querySelectorAll("#dypro-wall video")).map((v) => ({
    video: v,
    muted: v.muted
  }));
  dyproBossSaved = {
    video: main,
    muted: main ? main.muted : false,
    wasPlaying: main ? !main.paused : false,
    wallVideos
  };
  if (main) {
    main.muted = true;
    main.pause();
  }
  wallVideos.forEach((entry) => { entry.video.muted = true; });
  mask = document.createElement("div");
  mask.id = "dypro-boss";
  mask.className = "dypro-boss";
  mask.innerHTML = '<div class="dypro-boss-card"><div class="dypro-boss-head">备忘录 · 草稿</div><p>已临时静音并暂停画面。再次按 <b>Alt+B</b> 或点击下方按钮恢复直播。</p><button type="button" class="dypro-ghost" data-boss-exit>恢复画面 (Alt+B)</button></div>';
  mask.querySelector("[data-boss-exit]").addEventListener("click", dyproToggleBossKey);
  document.documentElement.appendChild(mask);
}

function dyproIsEditableTarget(target) {
  if (!target || target.nodeType !== 1) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function dyproEnsureStyle() {
  const root = document.documentElement;
  if (!root) return;
  let style = document.getElementById("dypro-style");
  if (!style) {
    style = document.createElement("style");
    style.id = "dypro-style";
    style.textContent = typeof DYPRO_CSS === "string" ? DYPRO_CSS : "";
    root.appendChild(style);
  } else if (document.body && (style.compareDocumentPosition(document.body) & Node.DOCUMENT_POSITION_FOLLOWING)) {
    root.appendChild(style);
  }
}

function dyproMountPanel() {
  if (document.getElementById("dypro-chip")) return;
  dyproEnsureStyle();

  const chip = document.createElement("div");
  chip.id = "dypro-chip";
  chip.className = "dypro-chip";
  chip.setAttribute("role", "button");
  chip.setAttribute("tabindex", "0");
  chip.setAttribute("aria-expanded", "false");
  chip.setAttribute("aria-controls", "dypro-desk");
  chip.innerHTML = '<span class="dypro-tally" id="dypro-tally"></span>' + DYPRO_LOGO_MARK + '<span class="dypro-word">PRO</span><span class="dypro-chip-badge" id="dypro-chip-badge" hidden></span><button type="button" class="dypro-chip-fold" data-chip-fold title="贴边收起 / 展开" aria-label="贴边收起">‹</button>';

  const desk = document.createElement("div");
  desk.id = "dypro-desk";
  desk.className = "dypro-desk";
  desk.setAttribute("role", "dialog");
  desk.setAttribute("aria-label", "DouyuPro");
  const rail = dyproSections.map((section, index) => {
    return '<button type="button" role="tab" id="dypro-tab-' + section.id + '" aria-controls="dypro-page-' + section.id
      + '" data-tab="' + section.id + '" aria-selected="' + (index === 0) + '" tabindex="' + (index === 0 ? 0 : -1) + '">' + section.label + '</button>';
  }).join("");
  const onboardHidden = dyproLoad().ui.onboarded ? " hidden" : "";
  const onboard = '<div class="dypro-onboard" data-onboard' + onboardHidden + '><div><b>欢迎使用 DouyuPro</b><span>顶部快捷栏一键影院/听声/截图/监控墙/签到；各页次要选项已折叠按需展开；支持 Alt+P 开关、Alt+B 老板键。</span></div><button type="button" class="dypro-ghost" data-onboard-ok>知道了</button></div>';
  const pages = dyproSections.map((section, index) => {
    return '<section class="dypro-section' + (index === 0 ? " is-on" : "") + '" id="dypro-page-' + section.id
      + '" data-page="' + section.id + '" role="tabpanel" aria-labelledby="dypro-tab-' + section.id + '">'
      + '<div class="dypro-sec-head"><h2>' + section.title + '</h2><span class="dypro-sec-stat" hidden></span></div>'
      + '<p class="dypro-lead">' + section.lead + '</p>' + section.html + '</section>';
  }).join("");
  desk.innerHTML = '<header class="dypro-head"><strong class="dypro-brand">DouyuPro</strong>'
    + '<div class="dypro-status" role="status"><span class="dypro-tally" aria-hidden="true"></span><span data-desk-state>待机</span></div>'
    + '<span class="dypro-room" hidden></span><button type="button" class="dypro-desk-close" data-desk-close aria-label="关闭面板" title="关闭面板 (Esc)">×</button></header>'
    + dyproQuickBarHtml()
    + '<div class="dypro-body"><div class="dypro-rail" role="tablist" aria-label="面板功能" aria-orientation="vertical">' + rail + '</div>'
    + '<div class="dypro-main">' + onboard + pages + '<div class="dypro-fade" aria-hidden="true"></div></div></div>'
    + '<footer class="dypro-foot"><span>v' + DYPRO_VERSION + '</span><span><span data-desk-hotkeys>Alt+P 开关 · </span>Esc 关闭</span></footer>';

  document.documentElement.appendChild(chip);
  document.documentElement.appendChild(desk);
  dyproChipEl = chip;
  dyproDeskEl = desk;

  desk.addEventListener("click", (event) => {
    if (event.target.closest("[data-desk-close]")) {
      dyproSetOpen(false);
      return;
    }
    const quick = event.target.closest("[data-quick]");
    if (quick) {
      dyproHandleQuickAction(quick.getAttribute("data-quick"));
      return;
    }
    const tab = event.target.closest(".dypro-rail [data-tab]");
    if (tab) {
      dyproShowTab(tab.getAttribute("data-tab"));
      return;
    }
    if (event.target.closest("[data-onboard-ok]")) {
      dyproLoad().ui.onboarded = true;
      dyproSave();
      const box = desk.querySelector("[data-onboard]");
      if (box) box.hidden = true;
    }
  });

  desk.addEventListener("change", (event) => {
    if (event.target.matches(".dypro-switch input[type=checkbox]")) {
      dyproSyncSectionStat(event.target.closest(".dypro-section"));
      if (event.target.dataset.key === "hotkeys") {
        desk.querySelector("[data-desk-hotkeys]").hidden = !event.target.checked;
      }
    }
  });

  const tabs = Array.from(desk.querySelectorAll(".dypro-rail [data-tab]"));
  desk.querySelector(".dypro-rail").addEventListener("keydown", (event) => {
    const current = tabs.indexOf(event.target);
    if (current === -1) return;
    let next;
    switch (event.key) {
      case "ArrowUp": next = (current - 1 + tabs.length) % tabs.length; break;
      case "ArrowDown": next = (current + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    dyproShowTab(tabs[next].dataset.tab);
    tabs[next].focus();
  });

  // Draggable & edge-collapsible PRO chip
  let drag = null;
  let moved = false;
  chip.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest("[data-chip-fold]") || window.innerWidth <= 720) return;
    if (dyproLoad().ui.chipCollapsed) return;
    const rect = chip.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      ox: event.clientX - rect.left,
      oy: event.clientY - rect.top
    };
    moved = false;
    try { chip.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
  });
  chip.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    chip.classList.add("is-dragging");
    const pos = dyproClampChip(event.clientX - drag.ox, event.clientY - drag.oy, chip);
    chip.style.left = Math.round(pos.x) + "px";
    chip.style.top = Math.round(pos.y) + "px";
    chip.style.right = "auto";
    chip.style.bottom = "auto";
    if (desk.classList.contains("is-open")) dyproPositionDesk();
  });
  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    chip.classList.remove("is-dragging");
    try { chip.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    if (moved) {
      const rect = chip.getBoundingClientRect();
      const ui = dyproLoad().ui;
      ui.chipX = Math.round(rect.left);
      ui.chipY = Math.round(rect.top);
      ui.chipSide = rect.left + rect.width / 2 > window.innerWidth / 2 ? "right" : "left";
      dyproSave();
    }
    drag = null;
  };
  chip.addEventListener("pointerup", endDrag);
  chip.addEventListener("pointercancel", endDrag);

  chip.addEventListener("click", (event) => {
    if (event.target.closest("[data-chip-fold]")) {
      event.stopPropagation();
      const ui = dyproLoad().ui;
      ui.chipCollapsed = !ui.chipCollapsed;
      if (ui.chipCollapsed) dyproSetOpen(false);
      dyproSave();
      dyproApplyChipPosition();
      return;
    }
    if (moved) {
      moved = false;
      return;
    }
    if (dyproLoad().ui.chipCollapsed) {
      dyproLoad().ui.chipCollapsed = false;
      dyproSave();
      dyproApplyChipPosition();
      return;
    }
    dyproSetOpen(!desk.classList.contains("is-open"));
  });

  chip.addEventListener("keydown", (event) => {
    if (event.target === chip && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      dyproSetOpen(!desk.classList.contains("is-open"));
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!desk.classList.contains("is-open")) return;
    const t = event.target;
    if (desk.contains(t) || chip.contains(t)) return;
    if (t.closest && t.closest(".dypro-menu, .dypro-float, #dypro-rev-pop, #dypro-toasts, #dypro-audio-curtain")) return;
    dyproSetOpen(false);
  });

  window.addEventListener("resize", () => {
    dyproApplyChipPosition();
    if (desk.classList.contains("is-open")) dyproPositionDesk();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (typeof dyproHideRevPop === "function") dyproHideRevPop(true);
      const wall = document.getElementById("dypro-wall");
      if (wall && wall.classList.contains("is-open") && !document.fullscreenElement) {
        if (typeof dyproCloseWall === "function") dyproCloseWall();
        return;
      }
      if (desk.classList.contains("is-open")) dyproSetOpen(false);
      return;
    }
    if (!dyproLoad().hotkeys.enabled) return;
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    if (dyproIsEditableTarget(event.target)) return;
    const code = String(event.code || "");
    const key = String(event.key || "").toLowerCase();
    if (code === "KeyP" || key === "p") {
      event.preventDefault();
      dyproSetOpen(!desk.classList.contains("is-open"));
    } else if (code === "KeyB" || key === "b") {
      event.preventDefault();
      dyproToggleBossKey();
    } else if (code === "KeyM" || key === "m") {
      event.preventDefault();
      const video = dyproMainVideo();
      if (video) {
        video.muted = !video.muted;
        dyproToast(video.muted ? "已静音" : "已恢复声音", "info", { replace: "volume", timeout: 16 });
      }
    } else if (code === "KeyC" || key === "c") {
      event.preventDefault();
      const play = dyproLoad().play;
      play.cinema = !play.cinema;
      dyproSave();
      if (typeof dyproApplyPlay === "function") dyproApplyPlay();
      dyproRefreshUI();
      dyproToast(play.cinema ? "影院模式已开启" : "已退出影院模式", "info", { replace: "cinema", timeout: 18 });
    } else if (code === "KeyS" || key === "s") {
      event.preventDefault();
      if (typeof dyproCaptureScreenshot === "function") dyproCaptureScreenshot();
    }
  });

  dyproSections.forEach((section) => {
    const page = desk.querySelector('[data-page="' + section.id + '"]');
    if (section.bind) section.bind(page);
    dyproSyncSectionStat(page);
  });

  const savedTab = dyproLoad().ui.lastTab;
  if (savedTab && dyproSections.some((s) => s.id === savedTab)) {
    dyproShowTab(savedTab, { skipSave: true });
  }
  desk.querySelector("[data-desk-hotkeys]").hidden = !dyproLoad().hotkeys.enabled;
  dyproApplyChipPosition();
  dyproUpdateChipChrome();
  dyproSyncQuickBar();
  dyproSyncRailDots();
  if (typeof dyproBindRevenueHover === "function") dyproBindRevenueHover(chip, desk);
  if (dyproPreview()) dyproSetOpen(true);

  window.dyproSetLive = dyproSetLive;
  if (typeof GM_registerMenuCommand === "function") {
    try {
      GM_registerMenuCommand("打开 / 收起 DouyuPro 面板", () => dyproSetOpen(!desk.classList.contains("is-open")));
      GM_registerMenuCommand("重置 PRO 按钮位置", () => {
        dyproResetChipPosition();
        dyproToast("PRO 按钮已回到默认位置", "info");
      });
    } catch (err) { /* ignore */ }
  }
}
