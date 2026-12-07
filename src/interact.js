let dyproReplyAt = 0;
let dyproGiftBusy = false;
let dyproGiftAbort = false;
let dyproMemoryTimer = 0;
const dyproThankAt = new Map();
const dyproMuteHits = new Map();

function dyproLines(text) {
  return String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
}

function dyproRenderMemory(page) {
  const scope = page || document;
  const list = scope.querySelector("[data-memory]");
  if (!list) return;
  const rows = dyproLoad().memory.slice(0, 8);
  list.innerHTML = rows.map((item) => {
    return "<li><span>" + dyproEscape(item.user || "观众") + "：" + dyproEscape(item.text) + "</span></li>";
  }).join("") || "<li>暂无弹幕记录</li>";
  if (typeof dyproSetFoldMeta === "function") {
    dyproSetFoldMeta(scope, "interact-memory", rows.length ? rows.length + " 条" : "暂无", rows.length > 0);
  }
}

function dyproRemember(item) {
  const memory = dyproLoad().memory;
  memory.unshift({ user: item.user, text: item.text, ts: Date.now() });
  dyproLoad().memory = memory.slice(0, 40);
  clearTimeout(dyproMemoryTimer);
  dyproMemoryTimer = setTimeout(dyproSave, 2000);
  dyproRenderMemory();
}

function dyproLooksLikeGift(item) {
  const node = item && item.node;
  if (node && (node.matches('[class*="Gift"], [class*="gift"], [class*="notice"]') || node.querySelector('[class*="Gift"], [class*="gift"]'))) {
    return true;
  }
  return /(?:赠送|送给主播|送出).*(?:×|x|\d+\s*个)/.test(String(item && item.text || ""));
}

function dyproHandleChat(item) {
  if (item.text === dyproLastSent) return;
  dyproRemember(item);
  const interact = dyproLoad().interact;
  const now = Date.now();
  if (interact.replyOn && now - dyproReplyAt > 10000) {
    const rule = dyproLines(interact.replies).map((line) => {
      const cut = line.indexOf("=");
      if (cut < 1) return null;
      return { word: line.slice(0, cut).trim(), reply: line.slice(cut + 1).trim() };
    }).find((entry) => entry && entry.word && item.text.indexOf(entry.word) !== -1);
    if (rule) {
      dyproReplyAt = now;
      dyproSendChat(rule.reply);
    }
  }
  if (interact.thanksOn && dyproLooksLikeGift(item)) {
    const last = dyproThankAt.get(item.user) || 0;
    if (item.user && now - last > 60000) {
      dyproThankAt.set(item.user, now);
      dyproSendChat(interact.thanks.replace("{name}", item.user));
    }
  }
  if (interact.muteOn && item.user) {
    const hit = dyproLines(interact.muteWords).some((word) => word && item.text.indexOf(word) !== -1);
    if (!hit) return;
    const count = (dyproMuteHits.get(item.user) || 0) + 1;
    dyproMuteHits.set(item.user, count);
    if (count < Number(interact.muteHits || 3)) return;
    dyproMuteHits.set(item.user, 0);
    const body = "ban_nickname=" + encodeURIComponent(item.user)
      + "&room_id=" + encodeURIComponent(dyproRoomId())
      + "&ban_time=" + encodeURIComponent(interact.muteMinutes)
      + "&reason=7";
    dyproForm("https://www.douyu.com/room/roomSetting/addMuteUser", body).then((ret) => {
      dyproToast(item.user + " 禁言请求已发出" + ((ret && ret.msg) ? "：" + ret.msg : ""));
    }).catch(() => dyproToast("禁言请求失败，多半没有房管权限"));
  }
}

async function dyproLoadInteractBackpack(page, force) {
  const host = page && page.querySelector("[data-bag-picks]");
  if (!host) return;
  if (!dyproIsLoggedIn()) {
    host.innerHTML = '<span class="dypro-note">登录斗鱼后可自动列出背包道具，免手填 ID</span>';
    return;
  }
  host.innerHTML = '<span class="dypro-note">正在读取背包…</span>';
  try {
    const items = await dyproFetchBackpack(force);
    if (!items.length) {
      host.innerHTML = '<span class="dypro-note">当前背包没有可用免费道具</span>';
      return;
    }
    const interact = dyproLoad().interact;
    host.innerHTML = items.slice(0, 12).map((item) => {
      const pressed = interact.giftSource === "prop" && String(interact.giftId) === item.id;
      const warn = item.expiringSoon ? ' <em class="dypro-exp">临期</em>' : "";
      return '<button type="button" class="dypro-bag-chip" data-bag-id="' + dyproEscape(item.id) + '" aria-pressed="' + (pressed ? "true" : "false") + '">' + dyproEscape(item.name) + " ×" + item.count + warn + "</button>";
    }).join("");
  } catch (err) {
    host.innerHTML = '<span class="dypro-note">读取背包失败，可手动填写 ID</span>';
  }
}

function dyproSyncGiftSourceUI(page) {
  const src = dyproLoad().interact.giftSource || "gift";
  page.querySelectorAll("[data-gift-source]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.getAttribute("data-gift-source") === src ? "true" : "false");
  });
  page.querySelectorAll("[data-bag-id]").forEach((btn) => {
    btn.setAttribute("aria-pressed", src === "prop" && btn.getAttribute("data-bag-id") === String(dyproLoad().interact.giftId) ? "true" : "false");
  });
}

async function dyproSendGifts(page) {
  if (dyproGiftBusy) return;
  if (!dyproIsLoggedIn()) {
    dyproToast("请先登录斗鱼后再送礼", "warning");
    return;
  }
  const interact = dyproLoad().interact;
  const source = interact.giftSource === "prop" ? "prop" : "gift";
  const count = Math.max(1, Math.min(200, Number(interact.giftCount) || 1));
  const delay = Math.max(0, Number(interact.giftDelay) || 0);
  const id = String(interact.giftId || "").trim();
  if (!/^\d+$/.test(id)) {
    dyproToast("礼物 / 道具 ID 只写数字", "warning");
    return;
  }
  const rid = dyproRoomId();
  const kindLabel = source === "prop" ? "背包免费道具" : "鱼翅 / 房间礼物";
  const sure = window.confirm("向房间 " + rid + " 送出【" + kindLabel + "】ID " + id + " × " + count + "。确定送出？");
  if (!sure) return;
  if (dyproPreview()) {
    dyproToast("预览不会实际送礼", "warning");
    return;
  }
  dyproGiftBusy = true;
  dyproGiftAbort = false;
  const sendBtn = page.querySelector("[data-gift]");
  const stopBtn = page.querySelector("[data-gift-stop]");
  const log = page.querySelector("[data-gift-log]");
  if (sendBtn) sendBtn.disabled = true;
  if (stopBtn) stopBtn.hidden = false;
  let ok = 0;
  try {
    for (let i = 0; i < count; i += 1) {
      if (dyproGiftAbort) break;
      if (log) log.textContent = "正在送出 " + (i + 1) + " / " + count + "…";
      const url = source === "prop"
        ? "https://www.douyu.com/japi/prop/donate/mainsite/v1"
        : "https://www.douyu.com/japi/gift/donate/mainsite/v1";
      const body = source === "prop"
        ? "propId=" + encodeURIComponent(id) + "&propCount=1&roomId=" + encodeURIComponent(rid) + "&bizExt=%7B%22yzxq%22%3A%7B%7D%7D"
        : "giftId=" + encodeURIComponent(id) + "&giftCount=1&roomId=" + encodeURIComponent(rid) + "&bizExt=%7B%22yzxq%22%3A%7B%7D%7D";
      const ret = await dyproForm(url, body);
      const success = source === "prop"
        ? Boolean(ret && (ret.msg === "success" || Number(ret.error) === 0))
        : Boolean(ret && ret.data && ret.msg !== "鱼翅不足");
      if (success) ok += 1;
      else {
        dyproToast((ret && ret.msg) || "送礼中断", "warning");
        break;
      }
      if (delay && i + 1 < count && !dyproGiftAbort) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    if (log) {
      log.textContent = "这次送出 " + ok + " / " + count + (dyproGiftAbort ? "（已中止）" : "");
    }
    if (source === "prop" && ok > 0) dyproLoadInteractBackpack(page, true);
  } finally {
    dyproGiftBusy = false;
    dyproGiftAbort = false;
    if (sendBtn) sendBtn.disabled = false;
    if (stopBtn) stopBtn.hidden = true;
  }
}

function dyproSyncInteractMeta(page) {
  const interact = dyproLoad().interact;
  const srcLabel = interact.giftSource === "prop" ? "背包" : "房间礼物";
  dyproSetFoldMeta(
    page,
    "interact-gift-adv",
    srcLabel + " #" + (interact.giftId || "?") + " · " + (Number(interact.giftDelay) || 0) + "ms",
    interact.giftSource === "prop"
  );
  dyproSetFoldMeta(page, "interact-reply", interact.replyOn ? "运行中" : "关闭", !!interact.replyOn);
  dyproSetFoldMeta(page, "interact-thanks", interact.thanksOn ? "运行中" : "关闭", !!interact.thanksOn);
  dyproSetFoldMeta(page, "interact-mute", interact.muteOn ? "运行中" : "关闭", !!interact.muteOn);
  const qty = Number(interact.giftCount) || 1;
  page.querySelectorAll("[data-gift-qty]").forEach((btn) => {
    btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-gift-qty")) === qty ? "true" : "false");
  });
}

dyproSection({
  id: "interact",
  label: "互动",
  title: "互动",
  lead: "点背包道具 → 选数量 → 点送出，三步完成；自动回复/道谢/禁言按需展开。",
  html: [
    '<div class="dypro-field"><div class="dypro-field-head"><span>从背包选择免费道具</span><button type="button" class="dypro-mini-btn" data-bag-refresh>刷新背包</button></div><div class="dypro-bag-picks" data-bag-picks></div></div>',
    '<div class="dypro-field">送礼数量（上限 200）<div class="dypro-pills" data-gift-qtys><button type="button" data-gift-qty="1">×1</button><button type="button" data-gift-qty="10">×10</button><button type="button" data-gift-qty="50">×50</button><button type="button" data-gift-qty="100">×100</button></div><div class="dypro-inline"><input data-key="giftCount" type="number" min="1" max="200" placeholder="数量"><button class="dypro-go" type="button" data-gift>送出</button><button class="dypro-ghost" type="button" data-gift-stop hidden>停止送礼</button></div><p class="dypro-note" data-gift-log></p></div>',
    dyproFold("interact-gift-adv", "礼物来源、手动 ID 与间隔", [
      '<div class="dypro-field">送礼来源<div class="dypro-seg"><button type="button" data-gift-source="prop" aria-pressed="false">背包免费道具</button><button type="button" data-gift-source="gift" aria-pressed="true">鱼翅 / 房间礼物</button></div></div>',
      '<div class="dypro-grid-2"><label><span>礼物/道具 ID</span><input data-key="giftId" inputmode="numeric" placeholder="如 268"></label><label><span>间隔 (毫秒)</span><input data-key="giftDelay" type="number" min="0" max="5000" placeholder="300"></label></div>'
    ].join("")),
    dyproFold("interact-reply", "关键词自动回复", [
      dyproSwitch("replyOn", "开启关键词回复", false),
      '<label class="dypro-field">一行一条，写成 关键词=回复<textarea data-key="replies" rows="3" placeholder="老板=来了"></textarea></label>'
    ].join("")),
    dyproFold("interact-thanks", "送礼自动道谢", [
      dyproSwitch("thanksOn", "有人送礼时道谢", false),
      '<label class="dypro-field">道谢模板，{name} 会换成昵称<input data-key="thanks" type="text"></label>'
    ].join("")),
    dyproFold("interact-mute", "房管关键词禁言", [
      dyproSwitch("muteOn", "开启关键词禁言（需要房管权限）", false),
      '<label class="dypro-field">禁言词，一行一个<textarea data-key="muteWords" rows="2"></textarea></label>',
      '<div class="dypro-inline"><label>命中次数 <input data-key="muteHits" type="number" min="1" max="20" value="3"></label><label>禁言时长 <select data-key="muteMinutes"><option value="1">1 分钟</option><option value="10">10 分钟</option><option value="30">30 分钟</option><option value="60">60 分钟</option><option value="1440">1 天 (1440 分)</option></select></label></div>'
    ].join("")),
    dyproFold("interact-memory", "房间最近弹幕", '<ul class="dypro-list" data-memory></ul>')
  ].join(""),
  onShow(page) {
    if (!page.dataset.bagLoaded) {
      page.dataset.bagLoaded = "1";
      dyproLoadInteractBackpack(page, false);
    }
  },
  sync(page) {
    const interact = dyproLoad().interact;
    page.querySelectorAll("[data-key]").forEach((input) => {
      const key = input.getAttribute("data-key");
      if (input.type === "checkbox") input.checked = !!interact[key];
      else if (interact[key] != null) input.value = interact[key];
    });
    dyproSyncGiftSourceUI(page);
    dyproSyncInteractMeta(page);
    dyproRenderMemory(page);
  },
  bind(page) {
    const interact = dyproLoad().interact;
    page.querySelectorAll("[data-key]").forEach((input) => {
      const key = input.getAttribute("data-key");
      if (input.type === "checkbox") input.checked = !!interact[key];
      else if (interact[key] != null) input.value = interact[key];
      input.addEventListener("change", () => {
        interact[key] = input.type === "checkbox" ? input.checked : (input.type === "number" ? Number(input.value) : input.value);
        dyproSave();
        if (key === "giftId") dyproSyncGiftSourceUI(page);
        dyproSyncInteractMeta(page);
        if (typeof dyproSyncRailDots === "function") dyproSyncRailDots();
      });
    });
    page.addEventListener("click", (event) => {
      const qtyBtn = event.target.closest("[data-gift-qty]");
      if (qtyBtn) {
        interact.giftCount = Number(qtyBtn.getAttribute("data-gift-qty"));
        const countInput = page.querySelector('[data-key="giftCount"]');
        if (countInput) countInput.value = interact.giftCount;
        dyproSave();
        dyproSyncInteractMeta(page);
        return;
      }
      const srcBtn = event.target.closest("[data-gift-source]");
      if (srcBtn) {
        interact.giftSource = srcBtn.getAttribute("data-gift-source");
        dyproSave();
        dyproSyncGiftSourceUI(page);
        dyproSyncInteractMeta(page);
        return;
      }
      const bagBtn = event.target.closest("[data-bag-id]");
      if (bagBtn) {
        interact.giftId = bagBtn.getAttribute("data-bag-id");
        interact.giftSource = "prop";
        const idInput = page.querySelector('[data-key="giftId"]');
        if (idInput) idInput.value = interact.giftId;
        dyproSave();
        dyproSyncGiftSourceUI(page);
        dyproSyncInteractMeta(page);
        return;
      }
      if (event.target.closest("[data-bag-refresh]")) {
        dyproLoadInteractBackpack(page, true);
      }
    });
    page.querySelector("[data-gift]").addEventListener("click", () => {
      dyproSendGifts(page).catch((err) => dyproToast(err.message || "送礼失败", "error"));
    });
    page.querySelector("[data-gift-stop]").addEventListener("click", () => {
      dyproGiftAbort = true;
    });
    dyproSyncGiftSourceUI(page);
    dyproSyncInteractMeta(page);
    dyproRenderMemory(page);
    dyproOnBarrage(dyproHandleChat);
  }
});
