function dyproTaskSay(text, type, replace, sticky) {
  dyproToast(text, type, replace ? { replace: replace, sticky: Boolean(sticky), timeout: type === "info" ? 80 : 36 } : undefined);
}

function dyproTaskUI(page) {
  const status = page && page.querySelector("[data-task-status]");
  const bar = page && page.querySelector("[data-task-bar]");
  const log = page && page.querySelector("[data-task-log]");
  const steps = page && page.querySelector("[data-task-steps]");
  return {
    setStatus(text, pct) {
      if (status) status.textContent = text;
      if (bar && pct != null) bar.style.width = Math.max(0, Math.min(100, pct)) + "%";
    },
    addLog(line) {
      if (!log) return;
      const li = document.createElement("li");
      li.textContent = line;
      log.prepend(li);
      while (log.childElementCount > 40) log.lastElementChild.remove();
      if (typeof dyproSetFoldMeta === "function") {
        dyproSetFoldMeta(page, "tasks-log", log.childElementCount + " 条", true);
      }
    },
    clearLog() {
      if (log) log.innerHTML = "";
      if (typeof dyproSetFoldMeta === "function") {
        dyproSetFoldMeta(page, "tasks-log", "暂无", false);
      }
    },
    showSteps(list) {
      if (!steps) return;
      if (!list || !list.length) {
        steps.hidden = true;
        steps.innerHTML = "";
        return;
      }
      steps.hidden = false;
      steps.innerHTML = list.map((item, idx) => {
        return '<li data-step="' + idx + '" data-state="' + item.state + '"><span>' + dyproEscape(item.label) + '</span><b>' + dyproEscape(item.note || "待执行") + "</b></li>";
      }).join("");
    },
    updateStep(idx, state, note) {
      if (!steps) return;
      const row = steps.querySelector('li[data-step="' + idx + '"]');
      if (!row) return;
      row.setAttribute("data-state", state);
      const b = row.querySelector("b");
      if (b) b.textContent = note;
    }
  };
}

async function dyproLoadTaskBackpack(page, force) {
  const box = page && page.querySelector("[data-task-bag]");
  if (!box) return;
  if (!dyproIsLoggedIn()) {
    box.innerHTML = '<span class="dypro-note">请先登录斗鱼后查看背包与执行签到</span>';
    return;
  }
  box.innerHTML = '<span class="dypro-note">正在读取背包…</span>';
  try {
    const items = await dyproFetchBackpack(force);
    const glows = items.filter((item) => item.isGlowstick);
    const glowCount = glows.reduce((sum, item) => sum + item.count, 0);
    const expiring = items.filter((item) => item.expiringSoon);
    const lines = ["荧光棒：<b>" + glowCount + "</b> 根"];
    if (expiring.length) {
      lines.push('<span class="dypro-exp-line">24小时内过期：' + expiring.map((i) => dyproEscape(i.name) + " ×" + i.count).join("、") + "</span>");
    } else if (items.length) {
      lines.push("背包共 " + items.length + " 种免费道具，暂无临期");
    } else {
      lines.push("背包暂无免费道具");
    }
    box.innerHTML = lines.join("<br>");
  } catch (err) {
    box.innerHTML = '<span class="dypro-note">背包读取失败，点刷新重试</span>';
  }
}

async function dyproSignRooms(all, ui) {
  dyproTaskSay(all ? "【房间签到】正在签全部关注…" : "【房间签到】正在签开播的房间…", "info", "sign-room", true);
  if (ui) ui.setStatus(all ? "正在读取关注列表…" : "正在读取开播关注房间…", 10);
  const first = await dyproJson("https://www.douyu.com/wgapi/livenc/liveweb/follow/list?page=1&limit=20");
  const pages = Math.min(Number(first.data && first.data.pageCount) || 1, 30);
  let signed = 0;
  let skipped = 0;
  for (let p = 1; p <= pages; p += 1) {
    const pack = p === 1 ? first : await dyproJson("https://www.douyu.com/wgapi/livenc/liveweb/follow/list?page=" + p + "&limit=20");
    const list = (pack.data && pack.data.list) || [];
    for (const room of list) {
      const live = String(room.show_status) === "1";
      if (!all && !live) {
        skipped += 1;
        continue;
      }
      await dyproForm(
        "https://apiv2.douyucdn.cn/japi/roomuserlevel/apinc/checkIn?client_sys=android",
        "rid=" + encodeURIComponent(room.room_id),
        { token: dyproToken(), aid: "android1" },
        true
      );
      signed += 1;
      if (ui) ui.setStatus("已签到 " + signed + " 个房间（第 " + p + "/" + pages + " 页）", Math.round((p / pages) * 100));
    }
  }
  if (!signed && !all) {
    const msg = "没有开播的房间要签";
    dyproTaskSay("【房间签到】" + msg, "warning", "sign-room");
    if (ui) { ui.setStatus(msg, 100); ui.addLog("房间签到：" + msg); }
    return msg;
  }
  const tail = all || !skipped ? "" : "，" + skipped + " 个未开播已跳过";
  const summary = signed + " 个房间签到完成" + tail;
  dyproTaskSay("【房间签到】" + summary, "success", "sign-room");
  if (ui) { ui.setStatus(summary, 100); ui.addLog("房间签到：" + summary); }
  return summary;
}

async function dyproSignClient(ui) {
  dyproTaskSay("【客户端】正在签到…", "info", "sign-client", true);
  if (ui) ui.setStatus("正在执行客户端签到…", 40);
  const ret = await dyproForm(
    "https://apiv2.douyucdn.cn/h5nc/sign/sendSign",
    "token=" + encodeURIComponent(dyproToken()),
    {},
    true
  );
  const data = ret && ret.data;
  if (Array.isArray(data) && data.length === 0) {
    const msg = "今天已经签过了";
    dyproTaskSay("【客户端】" + msg, "warning", "sign-client");
    if (ui) { ui.setStatus("客户端：" + msg, 100); ui.addLog("客户端：" + msg); }
    return msg;
  }
  const prizes = data && data.sign_pl;
  if (Array.isArray(prizes) && prizes.length) {
    const msg = "获得 " + prizes.map((item) => item.cnt + "个" + item.name).join("，");
    dyproTaskSay("【客户端】签到成功，" + msg, "success", "sign-client");
    if (ui) { ui.setStatus("客户端：" + msg, 100); ui.addLog("客户端：" + msg); }
    return msg;
  }
  if (data) {
    const msg = "签到成功，这次没有物品";
    dyproTaskSay("【客户端】" + msg, "success", "sign-client");
    if (ui) { ui.setStatus("客户端：" + msg, 100); ui.addLog("客户端：" + msg); }
    return msg;
  }
  const errMsg = "签到没有返回结果（请确认登录状态）";
  dyproTaskSay("【客户端】" + errMsg, "error", "sign-client");
  if (ui) { ui.setStatus("客户端：" + errMsg, 100); ui.addLog("客户端：" + errMsg); }
  return errMsg;
}

async function dyproSignYuba(ui) {
  dyproTaskSay("【鱼吧】正在签到…", "info", "sign-yuba", true);
  if (ui) ui.setStatus("正在签到鱼吧…", 20);
  await dyproForm(
    "https://mapi-yuba.douyu.com/wb/v3/fastSign",
    "",
    { client: "android", token: dyproToken() },
    true
  );
  const first = await dyproJson(
    "https://yuba.douyu.com/wbapi/web/group/myFollow?page=1&limit=30",
    { gm: true, headers: { "dy-client": "pc", "dy-token": dyproToken() } }
  );
  const groups = (first && first.data && first.data.list) || [];
  let signed = 0;
  let already = 0;
  const target = groups.slice(0, 40);
  for (let i = 0; i < target.length; i += 1) {
    const group = target[i];
    const ret = await dyproForm(
      "https://yuba.douyu.com/ybapi/topic/sign",
      "group_id=" + encodeURIComponent(group.group_id),
      { "dy-client": "pc", "dy-token": dyproToken() },
      true
    );
    if (ret && ret.message === "") signed += 1;
    else already += 1;
    if (ui) ui.setStatus("鱼吧签到 " + (i + 1) + "/" + target.length, Math.round(((i + 1) / Math.max(target.length, 1)) * 100));
  }
  if (!groups.length) {
    const msg = "没有可签的鱼吧";
    dyproTaskSay("【鱼吧】" + msg, "warning", "sign-yuba");
    if (ui) { ui.setStatus("鱼吧：" + msg, 100); ui.addLog("鱼吧：" + msg); }
    return msg;
  }
  if (!signed) {
    const msg = already + " 个鱼吧今天都签过了";
    dyproTaskSay("【鱼吧】" + msg, "warning", "sign-yuba");
    if (ui) { ui.setStatus("鱼吧：" + msg, 100); ui.addLog("鱼吧：" + msg); }
    return msg;
  }
  const rest = already ? "，" + already + " 个已经签过" : "";
  const msg = signed + " 个鱼吧签到完成" + rest;
  dyproTaskSay("【鱼吧】" + msg, "success", "sign-yuba");
  if (ui) { ui.setStatus("鱼吧：" + msg, 100); ui.addLog("鱼吧：" + msg); }
  return msg;
}

async function dyproClaimLevel(ui) {
  const rid = dyproRoomId();
  if (ui) ui.setStatus("正在查询等级任务…", 30);
  const detail = await dyproJson("https://www.douyu.com/japi/interactnc/web/userLevel/userLevelDetail?rid=" + rid);
  const ids = detail && detail.data && detail.data.taskIds;
  if (!ids || !ids.length) {
    const msg = "这个房间没有可领的奖励";
    dyproTaskSay("【等级任务】" + msg, "warning", "sign-level");
    if (ui) { ui.setStatus("等级奖励：" + msg, 100); ui.addLog("等级奖励：" + msg); }
    return msg;
  }
  const status = await dyproJson("https://www.douyu.com/japi/tasksys/userLevelTask/getTaskStatus?taskIds=" + ids.join(","));
  const tasks = (status && status.data && status.data.list) || [];
  let claimed = 0;
  for (const task of tasks) {
    if (Number(task.taskStatus) !== 1 || Number(task.prizeStatus) !== 0) continue;
    const prize = await dyproForm(
      "https://www.douyu.com/japi/tasksys/userLevelTask/getPrize",
      "ctn=" + encodeURIComponent(dyproCcn()) + "&taskIds=" + encodeURIComponent(task.taskId) + "&roomId=" + encodeURIComponent(rid)
    );
    const list = (prize && prize.data && prize.data.list) || [];
    const got = list.map((item) => (item.name || "奖励") + (item.num || "")).join("，");
    const line = (task.name || "任务") + (got ? " 获得 " + got : " 已领取");
    if (ui) ui.addLog("等级奖励：" + line);
    claimed += 1;
  }
  const msg = claimed ? ("已领取 " + claimed + " 项等级奖励") : "没有可领的奖励";
  dyproTaskSay("【等级任务】" + msg, claimed ? "success" : "warning", "sign-level");
  if (ui) { ui.setStatus("等级奖励：" + msg, 100); if (!claimed) ui.addLog("等级奖励：" + msg); }
  return msg;
}

async function dyproRunAllInOne(ui) {
  const plan = [
    { label: "1. 签到开播关注房间", fn: () => dyproSignRooms(false, null) },
    { label: "2. 鱼吧一键签到", fn: () => dyproSignYuba(null) },
    { label: "3. 客户端每日签到", fn: () => dyproSignClient(null) },
    { label: "4. 领取当前房间等级奖励", fn: () => dyproClaimLevel(null) }
  ];
  ui.clearLog();
  ui.showSteps(plan.map((p) => ({ label: p.label, state: "wait", note: "待执行" })));
  let doneCount = 0;
  for (let i = 0; i < plan.length; i += 1) {
    ui.updateStep(i, "run", "执行中…");
    ui.setStatus("今日全签：" + plan[i].label + "（" + (i + 1) + "/" + plan.length + "）", Math.round((i / plan.length) * 100));
    try {
      const res = await plan[i].fn();
      ui.updateStep(i, "ok", res || "完成");
      ui.addLog(plan[i].label + "：" + (res || "完成"));
      doneCount += 1;
    } catch (err) {
      const msg = (err && err.message) || "失败";
      ui.updateStep(i, "err", msg);
      ui.addLog(plan[i].label + "失败：" + msg);
    }
  }
  ui.setStatus("今日一键全签完成（" + doneCount + "/" + plan.length + " 步成功）", 100);
  dyproTaskSay("【今日全签】已完成 " + doneCount + " / " + plan.length + " 项", doneCount === plan.length ? "success" : "warning", "all-in-one");
}

async function dyproContinueFans(count, page, ui) {
  if (ui) ui.setStatus("正在读取背包与粉丝牌…", 10);
  const items = await dyproFetchBackpack(true);
  const glow = items.find((item) => item.isGlowstick);
  if (!glow || glow.count <= 0) {
    dyproTaskSay("【续牌】背包里没有荧光棒", "error", "glow");
    if (ui) ui.setStatus("背包里没有荧光棒", 100);
    return;
  }
  const html = await fetch("https://www.douyu.com/member/cp/getFansBadgeList", { credentials: "include" }).then((res) => res.text());
  const doc = new DOMParser().parseFromString(html, "text/html");
  const rows = Array.from(doc.querySelectorAll("[data-fans-room]"));
  if (!rows.length) {
    dyproTaskSay("【续牌】没有读到粉丝牌", "error", "glow");
    if (ui) ui.setStatus("没有读到粉丝牌", 100);
    return;
  }
  const each = count === 0 ? Math.max(1, Math.floor(glow.count / rows.length)) : count;
  const confirmMsg = count === 0
    ? "将背包中的 " + glow.count + " 根荧光棒平均分给 " + rows.length + " 个粉丝牌（每个约 " + each + " 根），确定送出？"
    : "向 " + rows.length + " 个粉丝牌各送出 " + each + " 根荧光棒（共需 " + (each * rows.length) + " 根，背包现有 " + glow.count + " 根），确定送出？";
  if (!window.confirm(confirmMsg)) {
    if (ui) ui.setStatus("已取消续牌", 0);
    return;
  }
  dyproTaskSay("【续牌】正在送出 0 / " + rows.length + "…", "info", "glow", true);
  let ok = 0;
  let fail = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const room = rows[i].getAttribute("data-fans-room");
    const ret = await dyproForm(
      "https://www.douyu.com/japi/prop/donate/mainsite/v1",
      "propId=" + encodeURIComponent(glow.id) + "&propCount=" + each + "&roomId=" + encodeURIComponent(room) + "&bizExt=%7B%22yzxq%22%3A%7B%7D%7D"
    );
    const done = ret && (ret.msg === "success" || Number(ret.error) === 0);
    if (done) {
      ok += 1;
      if (ui) ui.addLog("续牌成功：房间 " + room + " ×" + each);
    } else {
      fail += 1;
      if (ui) ui.addLog("续牌失败：房间 " + room + (ret && ret.msg ? "（" + ret.msg + "）" : ""));
    }
    const pct = Math.round(((i + 1) / rows.length) * 100);
    if (ui) ui.setStatus("续牌进度 " + (i + 1) + " / " + rows.length + "（成功 " + ok + "）", pct);
    dyproTaskSay("【续牌】进度 " + (i + 1) + " / " + rows.length + "（成功 " + ok + "）", "info", "glow", true);
    if (i + 1 < rows.length) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  const finalMsg = "续牌完成：成功 " + ok + " 个" + (fail ? "，失败 " + fail + " 个" : "");
  dyproTaskSay("【续牌】" + finalMsg, ok ? "success" : "warning", "glow");
  if (ui) ui.setStatus(finalMsg, 100);
  dyproLoadTaskBackpack(page, true);
}

dyproSection({
  id: "tasks",
  label: "签到",
  title: "签到",
  lead: "严格手动点击触发，不挂后台轮询。日常只需点下方一键全签与续牌。",
  html: [
    '<div class="dypro-warn-banner" data-login-warn hidden>检测到尚未登录斗鱼，登录后才能执行签到或续牌。</div>',
    '<button class="dypro-go dypro-hero-btn" type="button" data-act="all-in-one"><b>今日一键全签</b><span>开播关注 · 鱼吧 · 客户端 · 等级奖励</span></button>',
    '<div class="dypro-field"><div class="dypro-field-head"><span>背包荧光棒与临期提醒</span><button type="button" class="dypro-mini-btn" data-task-bag-refresh>刷新</button></div><div class="dypro-bag-card" data-task-bag>打开此页自动加载</div></div>',
    '<div class="dypro-field">粉丝牌批量续牌（每牌送几根，0 为均分）<div class="dypro-pills" data-glow-picks><button type="button" data-glow-pick="0">均分</button><button type="button" data-glow-pick="1" aria-pressed="true">×1</button><button type="button" data-glow-pick="5">×5</button><button type="button" data-glow-pick="10">×10</button></div><div class="dypro-inline"><input data-glow type="number" min="0" max="50" value="1"><button class="dypro-go" type="button" data-act="glow">批量续牌</button></div></div>',
    '<div class="dypro-progress-wrap"><div class="dypro-progress-track"><div class="dypro-progress-bar" data-task-bar></div></div><p class="dypro-note" data-task-status>待命</p></div>',
    '<ul class="dypro-steps" data-task-steps hidden></ul>',
    dyproFold("tasks-single", "单项手动签到", '<div class="dypro-seg"><button type="button" data-act="live">签到开播房间</button><button type="button" data-act="all">签到全部关注</button><button type="button" data-act="yuba">鱼吧</button><button type="button" data-act="client">客户端</button><button type="button" data-act="level">领等级奖励</button></div>', { meta: "5 项" }),
    dyproFold("tasks-log", "执行日志", '<ul class="dypro-list" data-task-log></ul>', { meta: "暂无" })
  ].join(""),
  onShow(page) {
    const warn = page.querySelector("[data-login-warn]");
    if (warn) warn.hidden = dyproIsLoggedIn();
    if (!page.dataset.bagLoaded) {
      page.dataset.bagLoaded = "1";
      dyproLoadTaskBackpack(page, false);
    }
  },
  bind(page) {
    let busy = false;
    const ui = dyproTaskUI(page);
    const glowInput = page.querySelector("[data-glow]");
    const syncGlowPills = () => {
      const val = Number(glowInput.value);
      page.querySelectorAll("[data-glow-pick]").forEach((btn) => {
        btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-glow-pick")) === val ? "true" : "false");
      });
    };
    glowInput.addEventListener("input", syncGlowPills);
    const setDisabled = (on) => {
      page.querySelectorAll("[data-act]").forEach((btn) => {
        btn.disabled = on;
      });
    };
    const run = async (job) => {
      if (busy) {
        dyproToast("上一个签到任务正在运行，请稍候", "info", { replace: "task-busy", timeout: 18 });
        return;
      }
      if (!dyproIsLoggedIn()) {
        dyproToast("请先登录斗鱼后再执行签到或续牌", "warning");
        return;
      }
      if (dyproPreview()) {
        ui.showSteps([
          { label: "1. 签到开播关注房间", state: "ok", note: "预览跳过" },
          { label: "2. 鱼吧一键签到", state: "ok", note: "预览跳过" },
          { label: "3. 客户端每日签到", state: "ok", note: "预览跳过" },
          { label: "4. 领取当前房间等级奖励", state: "ok", note: "预览跳过" }
        ]);
        ui.setStatus("预览模式不会实际请求斗鱼", 100);
        dyproToast("预览不会请求斗鱼", "warning");
        return;
      }
      busy = true;
      setDisabled(true);
      dyproSetLive("task", true);
      try {
        await job();
      } catch (err) {
        const msg = (err && err.message) || "请求失败了，过一会儿再试";
        ui.setStatus("失败：" + msg, 100);
        ui.addLog("出错：" + msg);
        dyproToast(msg, "error");
      } finally {
        busy = false;
        setDisabled(false);
        dyproSetLive("task", false);
      }
    };
    page.addEventListener("click", (event) => {
      const pick = event.target.closest("[data-glow-pick]");
      if (pick) {
        glowInput.value = pick.getAttribute("data-glow-pick");
        syncGlowPills();
        return;
      }
      if (event.target.closest("[data-task-bag-refresh]")) {
        dyproLoadTaskBackpack(page, true);
        return;
      }
      const btn = event.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-act");
      if (act === "all-in-one") {
        run(() => dyproRunAllInOne(ui));
        return;
      }
      ui.showSteps([]);
      if (act === "live") run(() => dyproSignRooms(false, ui));
      if (act === "all") run(() => dyproSignRooms(true, ui));
      if (act === "yuba") run(() => dyproSignYuba(ui));
      if (act === "client") run(() => dyproSignClient(ui));
      if (act === "level") run(() => dyproClaimLevel(ui));
      if (act === "glow") {
        const count = Number(glowInput.value);
        if (!Number.isFinite(count) || count < 0) return;
        run(() => dyproContinueFans(count, page, ui));
      }
    });
  }
});
