let dyproSpeedMarks = [];
const dyproHypeMap = new Map();
let dyproRuleCache = { blockRaw: null, block: [], hlRaw: null, hl: [] };
let dyproLastUserSendAt = 0;

function dyproBucketId(now) {
  return Math.floor((now || Date.now()) / 20000);
}

function dyproRecordHype(now) {
  const id = dyproBucketId(now);
  dyproHypeMap.set(id, (dyproHypeMap.get(id) || 0) + 1);
  if (dyproHypeMap.size > 45) {
    const minId = id - 35;
    dyproHypeMap.forEach((val, key) => {
      if (key < minId) dyproHypeMap.delete(key);
    });
  }
}

function dyproSpeedText() {
  const now = Date.now();
  dyproSpeedMarks = dyproSpeedMarks.filter((time) => now - time < 60000);
  return String(dyproSpeedMarks.length);
}

function dyproHypeStats() {
  const cur = dyproBucketId();
  const buckets = [];
  for (let i = 29; i >= 0; i -= 1) {
    buckets.push(dyproHypeMap.get(cur - i) || 0);
  }
  const past = buckets.slice(0, 29);
  const activePast = past.filter((n) => n > 0);
  const sumPast = past.reduce((a, b) => a + b, 0);
  const baseline = activePast.length >= 3 ? sumPast / Math.max(activePast.length, 3) : 0;
  const current = buckets[29];
  const peak = Math.max(1, ...buckets);
  const threshold = Math.max(baseline * 2.5, 12);
  const isSpike = activePast.length >= 3 && current >= threshold;
  return { buckets, baseline, current, peak, threshold, isSpike };
}

function dyproRenderSparkline(page) {
  const host = page && page.querySelector("[data-spark]");
  const meta = page && page.querySelector("[data-spark-meta]");
  if (!host) return;
  const stats = dyproHypeStats();
  const maxVal = Math.max(stats.peak, 4);
  const barW = 8;
  const gap = 2;
  const h = 40;
  const bars = stats.buckets.map((val, idx) => {
    const bh = val > 0 ? Math.max(2, Math.round((val / maxVal) * (h - 4))) : 1;
    const x = idx * (barW + gap);
    const y = h - bh;
    const isCur = idx === 29;
    const hot = stats.baseline > 0 && val >= stats.threshold;
    const fill = hot ? "--dypro-tally" : (isCur ? "--dypro-ink2" : (val > 0 ? "--dypro-data" : "--dypro-hair"));
    return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" fill="var(' + fill + ')"/>';
  }).join("");
  const baseY = stats.baseline > 0 ? Math.max(2, Math.min(h - 2, Math.round(h - (stats.baseline / maxVal) * (h - 4)))) : -1;
  const baseLine = baseY >= 0
    ? '<line x1="0" y1="' + baseY + '" x2="300" y2="' + baseY + '" stroke="var(--dypro-ink3)" stroke-dasharray="3 3" stroke-width="1" opacity="0.65"/>'
    : "";
  const floor = '<line x1="0" y1="39.5" x2="300" y2="39.5" stroke="var(--dypro-hair)" stroke-width="1"/>';
  host.innerHTML = '<svg viewBox="0 0 300 40" width="100%" height="40" preserveAspectRatio="none" aria-hidden="true">' + bars + baseLine + floor + "</svg>";
  const hasData = stats.buckets.some((val) => val > 0);
  host.classList.toggle("is-empty", !hasData);
  if (meta) {
    const baseText = stats.baseline > 0 ? stats.baseline.toFixed(1) : "--";
    meta.textContent = "基线 " + baseText + "/20s · 峰值 " + Math.max(0, ...stats.buckets) + "/20s" + (stats.isSpike ? " · 高能中" : "");
  }
}

function dyproCompileRules(raw, allowUserPrefix) {
  return String(raw || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (allowUserPrefix && line.charAt(0) === "@" && line.length > 1) {
        return { kind: "user", value: line.slice(1).toLowerCase() };
      }
      const regexMatch = line.match(/^\/(.+)\/([gimsuy]*)$/);
      if (regexMatch) {
        try {
          const flags = regexMatch[2].replace(/[gy]/g, "");
          return { kind: "regex", value: new RegExp(regexMatch[1], flags) };
        } catch (err) {
          return { kind: "plain", value: line.toLowerCase() };
        }
      }
      return { kind: "plain", value: line.toLowerCase() };
    });
}

function dyproGetRules() {
  const dm = dyproLoad().danmaku;
  if (dyproRuleCache.blockRaw !== dm.blockWords) {
    dyproRuleCache.blockRaw = dm.blockWords;
    dyproRuleCache.block = dyproCompileRules(dm.blockWords, false);
  }
  if (dyproRuleCache.hlRaw !== dm.highlightWords) {
    dyproRuleCache.hlRaw = dm.highlightWords;
    dyproRuleCache.hl = dyproCompileRules(dm.highlightWords, true);
  }
  return dyproRuleCache;
}

function dyproMatchesRules(rules, item) {
  if (!rules.length) return false;
  const textLow = String(item.text || "").toLowerCase();
  const userLow = String(item.user || "").toLowerCase();
  for (let i = 0; i < rules.length; i += 1) {
    const r = rules[i];
    if (r.kind === "user") {
      if (userLow && userLow.indexOf(r.value) !== -1) return true;
    } else if (r.kind === "regex") {
      if (r.value.test(item.text) || (item.user && r.value.test(item.user))) return true;
    } else if (textLow.indexOf(r.value) !== -1 || (userLow && userLow.indexOf(r.value) !== -1)) {
      return true;
    }
  }
  return false;
}

function dyproIsHostOrMod(node) {
  if (!node || !node.querySelector) return false;
  return Boolean(node.querySelector(
    '[class*="roomAdmin"], [class*="RoomAdmin"], [class*="anchor"], [class*="Anchor"], [class*="is-admin"], [class*="Barrage-icon--roomAdmin"], [title*="房管"], [title*="主播"]'
  ));
}

function dyproApplyDanmakuStyles() {
  const dm = dyproLoad().danmaku;
  const root = document.documentElement;
  root.style.setProperty("--dypro-dm-size", Number(dm.size || 16) + "px");
  root.classList.toggle("dypro-hide-plus", !dm.plus);
  root.classList.toggle("dypro-hide-images", !dm.images);
  root.classList.toggle("dypro-show-time", !!dm.showTime);
}

function dyproRescanBarrage() {
  const list = document.getElementById("js-barrage-list") || document.querySelector('[class*="Barrage-list"]');
  if (!list) return;
  list.querySelectorAll(":scope > *").forEach((node) => {
    const item = dyproReadItem(node);
    if (item) dyproDecorate(item);
  });
}

function dyproRenderCollected(page) {
  const query = page.querySelector("[data-search]").value.trim().toLowerCase();
  const list = page.querySelector("[data-collected]");
  const all = dyproLoad().danmaku.collected;
  const rows = [];
  all.forEach((item, idx) => {
    const text = String(item.text || "");
    const user = String(item.user || "");
    if (!query || (text + " " + user).toLowerCase().indexOf(query) !== -1) {
      rows.push({ item, idx });
    }
  });
  const clearBtn = page.querySelector("[data-clear-collected]");
  if (clearBtn) clearBtn.hidden = all.length === 0;
  if (typeof dyproSetFoldMeta === "function") {
    dyproSetFoldMeta(page, "dm-phrases", all.length ? all.length + " 条" : "空", all.length > 0);
  }
  list.innerHTML = rows.slice(0, 50).map(({ item, idx }) => {
    const tag = item.kind === "phrase" ? "常用" : (item.user || "收藏");
    return '<li data-cidx="' + idx + '"><span class="dypro-c-text"><em>' + dyproEscape(tag) + "</em> " + dyproEscape(item.text) + '</span><span class="dypro-c-acts"><button type="button" data-cact="send" title="发送到直播间">发</button><button type="button" data-cact="copy" title="复制">复制</button><button type="button" data-cact="del" title="删除">×</button></span></li>';
  }).join("") || "<li>还没有收藏或常用语（右键弹幕可收藏，或在上方添加）</li>";
}

function dyproCollect(item, kind) {
  const bag = dyproLoad().danmaku.collected;
  bag.unshift({ user: item.user || "", text: item.text, kind: kind || "fav", ts: Date.now() });
  dyproLoad().danmaku.collected = bag.slice(0, 200);
  dyproSave();
  dyproToast(kind === "phrase" ? "已添加常用语" : "已收藏");
  document.querySelectorAll("[data-collected]").forEach((node) => {
    const page = node.closest("[data-page]");
    if (page) dyproRenderCollected(page);
  });
}

function dyproMenu(x, y, item) {
  document.querySelectorAll(".dypro-menu").forEach((node) => node.remove());
  const menu = document.createElement("div");
  menu.className = "dypro-menu";
  menu.innerHTML = "<p>" + dyproEscape(item.user || "观众") + "<br>" + dyproEscape(item.text) + '</p><button type="button" data-act="save">收藏</button><button type="button" data-act="plus">+1</button><button type="button" data-act="copy">复制</button><button type="button" data-act="block">屏蔽此内容</button>';
  menu.style.left = Math.min(x, window.innerWidth - 220) + "px";
  menu.style.top = Math.min(y, window.innerHeight - 190) + "px";
  document.documentElement.appendChild(menu);
  menu.addEventListener("click", (event) => {
    const act = event.target.getAttribute("data-act");
    if (act === "save") dyproCollect(item, "fav");
    if (act === "plus") dyproSendChat(item.text);
    if (act === "copy") {
      navigator.clipboard.writeText(item.text).then(() => dyproToast("已复制")).catch(() => dyproToast(item.text));
    }
    if (act === "block") {
      const dm = dyproLoad().danmaku;
      const lines = String(dm.blockWords || "").split("\n").map((s) => s.trim()).filter(Boolean);
      if (lines.indexOf(item.text) === -1) {
        lines.push(item.text);
        dm.blockWords = lines.join("\n");
        dyproSave();
        dyproRefreshUI();
        dyproToast("已加入屏蔽词", "info");
      }
    }
    menu.remove();
  });
  setTimeout(() => {
    const close = (event) => {
      if (!menu.contains(event.target)) {
        menu.remove();
        document.removeEventListener("pointerdown", close);
      }
    };
    document.addEventListener("pointerdown", close);
  }, 0);
}

function dyproPlusRow(button) {
  const list = document.getElementById("js-barrage-list");
  let node = button.parentElement;
  if (list) {
    while (node && node.parentElement && node.parentElement !== list) node = node.parentElement;
    if (node && node.parentElement === list) return node;
  }
  return button.parentElement;
}

function dyproPlusText(button) {
  if (button.dataset && button.dataset.dyproText) return button.dataset.dyproText;
  const row = dyproPlusRow(button);
  if (row && row.dataset && row.dataset.dyproText) return row.dataset.dyproText;
  const item = row && row !== button && dyproReadItem(row);
  return item ? item.text : "";
}

let dyproPlusStamp = 0;

function dyproPlusEvent(event) {
  const button = event.target.closest && event.target.closest(".dypro-plus");
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.type === "click" && Date.now() - dyproPlusStamp < 500) return;
  if (event.type === "pointerdown") dyproPlusStamp = Date.now();
  const text = dyproPlusText(button);
  if (!text) {
    dyproToast("这条没有可加的文字");
    return;
  }
  dyproSendChat(text);
}

function dyproPlusHost(node) {
  return node.querySelector('[class*="content"], [class*="Content"]')
    || node.querySelector('[class*="text"], [class*="msg"]')
    || node;
}

function dyproFormatHM(date) {
  const d = date || new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function dyproDecorate(item) {
  const settings = dyproLoad().danmaku;
  if (!item.node.dataset.dyproText) item.node.dataset.dyproText = item.text;

  // Blocklist & highlight evaluation
  const rules = dyproGetRules();
  const blocked = dyproMatchesRules(rules.block, item);
  item.node.classList.toggle("dypro-blocked", blocked);
  const hl = !blocked && (
    dyproMatchesRules(rules.hl, item)
    || (settings.highlightHost && dyproIsHostOrMod(item.node))
  );
  item.node.classList.toggle("dypro-hl", hl);

  // Compact timestamp badge
  if (!item.node.querySelector(".dypro-ts")) {
    const ts = document.createElement("span");
    ts.className = "dypro-ts";
    ts.textContent = dyproFormatHM();
    item.node.prepend(ts);
  }

  // Inline image link
  if (settings.images && !item.node.querySelector(".dypro-shot")) {
    const found = item.text.match(/https?:\/\/\S+\.(?:png|jpe?g|gif|webp)/i);
    if (found) {
      const img = document.createElement("img");
      img.className = "dypro-shot";
      img.alt = "";
      img.src = found[0];
      item.node.appendChild(img);
    }
  }

  // +1 button
  if (settings.plus && !item.node.querySelector(".dypro-plus")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dypro-plus";
    button.textContent = "+1";
    button.dataset.dyproText = item.text;
    const host = dyproPlusHost(item.node);
    if (host && host !== item.node) host.insertAdjacentElement("afterend", button);
    else item.node.appendChild(button);
  }
}

function dyproStretchChat() {
  const box = dyproChatBox();
  if (!box || !box.matches("textarea, input")) return;
  if (box.dataset.dyproOrigMax == null) {
    box.dataset.dyproOrigMax = String(box.maxLength > 0 ? box.maxLength : 50);
  }
  if (dyproLoad().danmaku.longer) {
    box.maxLength = 120;
  } else {
    box.maxLength = Number(box.dataset.dyproOrigMax) || 50;
  }
}

function dyproBeforeUserSend(box) {
  if (dyproInternalSend || !box) return;
  const now = Date.now();
  if (now - dyproLastUserSendAt < 250) return;
  const raw = dyproInputText(box).trim();
  if (!raw) return;
  dyproLastUserSendAt = now;
  const dm = dyproLoad().danmaku;
  let finalText = raw;
  if (dm.tail && raw.indexOf(dm.tail) === -1) {
    finalText = raw + dm.tail;
    try {
      dyproSetInput(box, finalText);
    } catch (err) {
      /* ignore */
    }
  }
  if (dm.checkSend && finalText) {
    setTimeout(() => {
      const list = document.getElementById("js-barrage-list") || document.querySelector('[class*="Barrage-list"]');
      const ok = Boolean(list && list.innerText.indexOf(finalText) !== -1);
      dyproToast(ok ? "弹幕已出现在列表里" : "列表里还没看到这条弹幕", ok ? "success" : "warning", { replace: "send-check", timeout: 22 });
    }, 2500);
  }
}

function dyproSyncDanmakuMeta(page) {
  const dm = dyproLoad().danmaku;
  const blockN = String(dm.blockWords || "").split("\n").map((s) => s.trim()).filter(Boolean).length;
  const hlN = String(dm.highlightWords || "").split("\n").map((s) => s.trim()).filter(Boolean).length;
  const totalRules = blockN + hlN;
  dyproSetFoldMeta(page, "dm-rules", totalRules ? totalRules + " 条规则" : "未设置", totalRules > 0);
  const moreKeys = ["longer", "checkSend", "showTime", "hypeRadar"];
  const onCount = moreKeys.filter((k) => !!dm[k]).length;
  const tailTag = dm.tail ? " · 尾巴" : "";
  dyproSetFoldMeta(page, "dm-more", "已开 " + onCount + "/4" + tailTag, onCount > 0 || !!dm.tail);
}

dyproSection({
  id: "danmaku",
  label: "弹幕",
  title: "弹幕",
  lead: "常用显示与高能热度在上方，右键弹幕列表可直接收藏或屏蔽。",
  html: [
    '<label class="dypro-field">字号 <span class="dypro-meter" data-size-label>16</span><input data-key="size" type="range" min="12" max="28" step="1" value="16"></label>',
    dyproSwitch("plus", "每条后面放 +1", true),
    dyproSwitch("highlightHost", "高亮主播 / 房管弹幕", true),
    dyproSwitch("images", "把图片链接显示成图", true),
    '<div class="dypro-field">近 10 分钟弹幕热度 <span class="dypro-meter">1分钟 <b data-speed>0</b> 条</span><div class="dypro-spark" data-spark></div><p class="dypro-note" data-spark-meta>基线 --/20s · 峰值 0/20s</p></div>',
    dyproFold("dm-phrases", "常用语与收藏库", [
      '<div class="dypro-inline"><input data-phrase-input placeholder="输入常用弹幕…"><button class="dypro-ghost" type="button" data-phrase-add>+ 添加</button></div>',
      '<div class="dypro-inline" style="margin-top:6px"><input data-search type="search" placeholder="搜索收藏或常用语"><button class="dypro-ghost" type="button" data-clear-collected hidden>清空</button></div>',
      '<ul class="dypro-list dypro-collected" data-collected></ul>'
    ].join("")),
    dyproFold("dm-rules", "屏蔽词与高亮词", [
      '<label class="dypro-field">屏蔽词（一行一个，支持 /正则/i）<textarea data-key="blockWords" rows="2" placeholder="广告词 或 /刷屏.*/i"></textarea></label>',
      '<label class="dypro-field">高亮词或特别关注（一行一个，@昵称 只匹配用户）<textarea data-key="highlightWords" rows="2" placeholder="@主播名字 或 抽奖"></textarea></label>'
    ].join("")),
    dyproFold("dm-more", "发送与更多显示", [
      dyproSwitch("longer", "输入框放到 120 字", true),
      dyproSwitch("checkSend", "发送后检查是否出现", true),
      dyproSwitch("showTime", "每条前显示时间 (HH:MM)", false),
      dyproSwitch("hypeRadar", "弹幕暴涨时在 PRO 提示「高能」", true),
      '<label class="dypro-field">小尾巴，发送时附在末尾<input data-key="tail" type="text" maxlength="20" placeholder="例如 · 来自网页"></label>'
    ].join("")),
    dyproFold("dm-vote", "60 秒弹幕投票（按用户去重）", [
      '<div class="dypro-inline"><input data-vote-a placeholder="选项甲"><input data-vote-b placeholder="选项乙"><button class="dypro-go" type="button" data-vote>开投</button><button class="dypro-ghost" type="button" data-vote-stop hidden>停止</button></div>',
      '<p class="dypro-note" data-vote-result></p>'
    ].join(""), { meta: "未开始" })
  ].join(""),
  sync(page) {
    const danmaku = dyproLoad().danmaku;
    page.querySelector('[data-key="size"]').value = danmaku.size;
    page.querySelector("[data-size-label]").textContent = danmaku.size;
    page.querySelector('[data-key="tail"]').value = danmaku.tail || "";
    page.querySelector('[data-key="blockWords"]').value = danmaku.blockWords || "";
    page.querySelector('[data-key="highlightWords"]').value = danmaku.highlightWords || "";
    page.querySelectorAll('input[type="checkbox"][data-key]').forEach((input) => {
      input.checked = !!danmaku[input.getAttribute("data-key")];
    });
    dyproApplyDanmakuStyles();
    dyproStretchChat();
    dyproRescanBarrage();
    dyproRenderCollected(page);
    dyproRenderSparkline(page);
    dyproSyncDanmakuMeta(page);
  },
  bind(page) {
    const danmaku = dyproLoad().danmaku;
    const size = page.querySelector('[data-key="size"]');
    const tail = page.querySelector('[data-key="tail"]');
    const blockWords = page.querySelector('[data-key="blockWords"]');
    const highlightWords = page.querySelector('[data-key="highlightWords"]');

    page.querySelectorAll('input[type="checkbox"][data-key]').forEach((input) => {
      const key = input.getAttribute("data-key");
      input.checked = !!danmaku[key];
      input.addEventListener("change", () => {
        danmaku[key] = input.checked;
        dyproSave();
        dyproApplyDanmakuStyles();
        dyproStretchChat();
        dyproSyncDanmakuMeta(page);
        if (key === "plus" || key === "images" || key === "highlightHost" || key === "showTime") {
          dyproRescanBarrage();
        }
        if (key === "hypeRadar" && !danmaku.hypeRadar) dyproSetHype(false);
      });
    });

    size.addEventListener("input", () => {
      danmaku.size = Number(size.value);
      page.querySelector("[data-size-label]").textContent = danmaku.size;
      dyproSave();
      dyproApplyDanmakuStyles();
    });

    tail.addEventListener("change", () => {
      danmaku.tail = tail.value.trim();
      dyproSave();
      dyproSyncDanmakuMeta(page);
    });

    const onRuleChange = () => {
      danmaku.blockWords = blockWords.value;
      danmaku.highlightWords = highlightWords.value;
      dyproSave();
      dyproRescanBarrage();
      dyproSyncDanmakuMeta(page);
    };
    blockWords.addEventListener("input", onRuleChange);
    highlightWords.addEventListener("input", onRuleChange);

    // Quick phrases & favorites management
    const phraseInput = page.querySelector("[data-phrase-input]");
    const addPhrase = () => {
      const text = phraseInput.value.trim();
      if (!text) return;
      phraseInput.value = "";
      dyproCollect({ user: "", text }, "phrase");
    };
    page.querySelector("[data-phrase-add]").addEventListener("click", addPhrase);
    phraseInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addPhrase();
      }
    });
    page.querySelector("[data-search]").addEventListener("input", () => dyproRenderCollected(page));
    page.querySelector("[data-clear-collected]").addEventListener("click", () => {
      if (!window.confirm("确定清空全部收藏与常用语？")) return;
      dyproLoad().danmaku.collected = [];
      dyproSave();
      dyproRenderCollected(page);
      dyproToast("已清空常用语与收藏", "info");
    });
    page.querySelector("[data-collected]").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-cact]");
      if (!btn) return;
      const li = btn.closest("li[data-cidx]");
      if (!li) return;
      const idx = Number(li.getAttribute("data-cidx"));
      const bag = dyproLoad().danmaku.collected;
      const entry = bag[idx];
      if (!entry) return;
      const act = btn.getAttribute("data-cact");
      if (act === "send") {
        dyproSendChat(entry.text);
      } else if (act === "copy") {
        navigator.clipboard.writeText(entry.text).then(() => dyproToast("已复制")).catch(() => dyproToast(entry.text));
      } else if (act === "del") {
        bag.splice(idx, 1);
        dyproSave();
        dyproRenderCollected(page);
      }
    });

    // 60s Vote with confirm, countdown, stop, and per-user dedup
    let vote = null;
    const voteResult = page.querySelector("[data-vote-result]");
    const voteStop = page.querySelector("[data-vote-stop]");
    const renderVote = () => {
      if (!vote) {
        voteStop.hidden = true;
        dyproSetFoldMeta(page, "dm-vote", "未开始", false);
        return;
      }
      const left = Math.max(0, Math.ceil((vote.until - Date.now()) / 1000));
      const total = vote.countA + vote.countB;
      const pctA = total ? Math.round((vote.countA / total) * 100) : 0;
      const pctB = total ? 100 - pctA : 0;
      const head = left > 0 ? ("剩余 " + left + "s · ") : "已结束 · ";
      voteResult.textContent = head + vote.a + " " + vote.countA + " (" + pctA + "%) · " + vote.b + " " + vote.countB + " (" + pctB + "%)";
      voteStop.hidden = left <= 0;
      dyproSetFoldMeta(page, "dm-vote", left > 0 ? "剩余 " + left + "s" : "已结束", left > 0);
    };
    const stopVote = (clearText) => {
      if (vote && vote.timer) clearInterval(vote.timer);
      if (vote) {
        vote.until = 0;
        renderVote();
      }
      vote = null;
      voteStop.hidden = true;
      if (clearText) voteResult.textContent = "";
    };
    page.querySelector("[data-vote]").addEventListener("click", () => {
      const a = page.querySelector("[data-vote-a]").value.trim();
      const b = page.querySelector("[data-vote-b]").value.trim();
      if (!a || !b) {
        dyproToast("先写两个选项");
        return;
      }
      if (!window.confirm("将在直播间发送「投票 " + a + " / " + b + "」并开启 60 秒计票，确定？")) return;
      stopVote(false);
      vote = {
        a,
        b,
        countA: 0,
        countB: 0,
        voters: new Set(),
        until: Date.now() + 60000,
        timer: setInterval(() => {
          if (!vote) return;
          if (Date.now() >= vote.until) {
            renderVote();
            clearInterval(vote.timer);
            vote.timer = 0;
            voteStop.hidden = true;
            return;
          }
          renderVote();
        }, 1000)
      };
      dyproSendChat("投票 " + a + " / " + b);
      renderVote();
    });
    voteStop.addEventListener("click", () => stopVote(false));

    dyproOnBarrage((item) => {
      const now = Date.now();
      dyproSpeedMarks.push(now);
      dyproRecordHype(now);
      const speed = page.querySelector("[data-speed]");
      if (speed) speed.textContent = dyproSpeedText();
      dyproDecorate(item);
      if (dyproLoad().danmaku.hypeRadar && dyproHypeStats().isSpike) {
        dyproSetHype(true);
      }
      if (vote && now <= vote.until) {
        const hitA = item.text === vote.a;
        const hitB = item.text === vote.b;
        if (hitA || hitB) {
          const voterKey = item.user ? item.user.trim().toLowerCase() : "";
          if (!voterKey || !vote.voters.has(voterKey)) {
            if (voterKey) vote.voters.add(voterKey);
            if (hitA) vote.countA += 1;
            else vote.countB += 1;
            renderVote();
          }
        }
      }
    });

    document.addEventListener("contextmenu", (event) => {
      const list = document.getElementById("js-barrage-list") || document.querySelector('[class*="Barrage-list"]');
      if (!list || !list.contains(event.target)) return;
      const node = event.target.closest("#js-barrage-list > *, [class*='Barrage-list'] > *");
      const item = node ? dyproReadItem(node) : null;
      if (!item) return;
      event.preventDefault();
      dyproMenu(event.clientX, event.clientY, item);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey) return;
      const box = dyproChatBox();
      if (!box || event.target !== box) return;
      dyproBeforeUserSend(box);
    }, true);

    const onSendBtn = (event) => {
      const btn = dyproChatButton();
      if (!btn || !event.target || !btn.contains(event.target)) return;
      const box = dyproChatBox();
      if (box) dyproBeforeUserSend(box);
    };
    document.addEventListener("pointerdown", onSendBtn, true);
    document.addEventListener("click", onSendBtn, true);

    document.addEventListener("pointerdown", dyproPlusEvent, true);
    document.addEventListener("click", dyproPlusEvent, true);

    dyproSections.find((s) => s.id === "danmaku").sync(page);
    setInterval(dyproStretchChat, 3000);
    setInterval(() => {
      const speed = page.querySelector("[data-speed]");
      if (speed) speed.textContent = dyproSpeedText();
      dyproRenderSparkline(page);
    }, 2000);
  }
});
