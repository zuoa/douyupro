const DYPRO_REV_BASE = "https://13.xiebin.best";
const DYPRO_REV_TTL = 120000;
const DYPRO_REV_MISS_TTL = 60000;
const dyproRevCache = new Map();
const dyproRevPending = new Map();
let dyproRevPopEl = null;
let dyproRevHoverTimer = 0;
let dyproRevHideTimer = 0;
let dyproRevPopOpen = false;
let dyproRevActiveRid = "";
let dyproRevChartMode = "7d";

function dyproRevUrl(rid) {
  return DYPRO_REV_BASE + "/streamers/" + encodeURIComponent(String(rid || ""));
}

function dyproRevApiUrl(rid) {
  return DYPRO_REV_BASE + "/api/revenue/live/snapshot?key=" + encodeURIComponent("profile:" + String(rid || ""));
}

function dyproRevMock(rid) {
  const id = String(rid || "9046690");
  return {
    dataDate: "2026-12-07",
    streamer: {
      id: "preview-" + id,
      name: id === "100" ? "预览主播" : ("主播 " + id),
      roomId: id,
      guildName: "熊掌文化",
      isActive: true
    },
    allTimeTotalRevenue: 2448930.5,
    monthly: [
      { yearMonth: "2026-12", revenue: 70017, topSupporterName: "H****", payingUserCount: 112 },
      { yearMonth: "2026-11", revenue: 84012.4, topSupporterName: "H****", payingUserCount: 178 },
      { yearMonth: "2026-10", revenue: 303474.9, topSupporterName: "我****", payingUserCount: 691 },
      { yearMonth: "2026-09", revenue: 212306.3, topSupporterName: null, payingUserCount: 410 },
      { yearMonth: "2026-08", revenue: 223699.9, topSupporterName: null, payingUserCount: 389 },
      { yearMonth: "2026-07", revenue: 180221.4, topSupporterName: null, payingUserCount: 234 }
    ],
    daily: [
      { revenueDate: "2026-12-07", revenue: 3570.4, payingUserCount: 23, danmakuCount: 1003, danmakuUserCount: 113, liveDurationSeconds: null, vipPeak: null },
      { revenueDate: "2026-12-06", revenue: 4242.3, payingUserCount: 29, danmakuCount: 2863, danmakuUserCount: 1142, liveDurationSeconds: 15786, vipPeak: 223 },
      { revenueDate: "2026-12-05", revenue: 4300.7, payingUserCount: 28, danmakuCount: 2510, danmakuUserCount: 980, liveDurationSeconds: 17940, vipPeak: 124 },
      { revenueDate: "2026-12-04", revenue: 4107.4, payingUserCount: 24, danmakuCount: 3420, danmakuUserCount: 1210, liveDurationSeconds: 31140, vipPeak: 252 },
      { revenueDate: "2026-12-03", revenue: 4258.6, payingUserCount: 30, danmakuCount: 3190, danmakuUserCount: 1104, liveDurationSeconds: 31860, vipPeak: 133 },
      { revenueDate: "2026-12-02", revenue: 4024.8, payingUserCount: 31, danmakuCount: 2890, danmakuUserCount: 1030, liveDurationSeconds: 27180, vipPeak: 265 },
      { revenueDate: "2026-12-01", revenue: 45512.8, payingUserCount: 84, danmakuCount: 6420, danmakuUserCount: 1890, liveDurationSeconds: 22680, vipPeak: 418 }
    ],
    today: {
      period: "2026-12-07",
      revenueFen: 357040,
      payingUserCount: 23,
      danmakuCount: 1003,
      danmakuUserCount: 113,
      topSupporters: [
        { userId: "1", nickname: "H****", amountFen: 200080, giftCount: 426 },
        { userId: "2", nickname: "青****", amountFen: 69200, giftCount: 6 },
        { userId: "3", nickname: "柒****", amountFen: 22310, giftCount: 11 },
        { userId: "4", nickname: "不****", amountFen: 20000, giftCount: 8 },
        { userId: "5", nickname: "b****", amountFen: 12900, giftCount: 5 }
      ]
    },
    yesterday: {
      period: "2026-12-06",
      revenueFen: 424230,
      payingUserCount: 29,
      danmakuCount: 2863,
      danmakuUserCount: 1142
    },
    hourlyToday: [
      { hour: 0, revenueFen: 135250, giftCount: 312, payingUsers: 12, chatCount: 259, chatUsers: 51 },
      { hour: 1, revenueFen: 80690, giftCount: 68, payingUsers: 7, chatCount: 185, chatUsers: 39 },
      { hour: 2, revenueFen: 42100, giftCount: 34, payingUsers: 4, chatCount: 140, chatUsers: 31 },
      { hour: 3, revenueFen: 18500, giftCount: 19, payingUsers: 3, chatCount: 92, chatUsers: 22 },
      { hour: 8, revenueFen: 28400, giftCount: 27, payingUsers: 5, chatCount: 162, chatUsers: 44 },
      { hour: 9, revenueFen: 52100, giftCount: 49, payingUsers: 6, chatCount: 165, chatUsers: 48 }
    ],
    presence: { live: true, at: Date.now() }
  };
}

function dyproFmtMoney(yuan, compact) {
  const num = Number(yuan);
  if (!Number.isFinite(num)) return "—";
  const abs = Math.abs(num);
  if (abs >= 100000000) return "¥" + (num / 100000000).toFixed(2) + "亿";
  if (abs >= 10000) return "¥" + (num / 10000).toFixed(2) + "万";
  if (compact && abs >= 1000) return "¥" + Math.round(num).toLocaleString("zh-CN");
  const hasFrac = Math.abs(num - Math.round(num)) >= 0.05;
  return "¥" + num.toLocaleString("zh-CN", {
    minimumFractionDigits: hasFrac ? 1 : 0,
    maximumFractionDigits: 1
  });
}

function dyproFmtInt(value) {
  if (value == null || value === "") return "—";
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num).toLocaleString("zh-CN") : "—";
}

function dyproFmtDuration(sec) {
  const num = Number(sec);
  if (!Number.isFinite(num) || num <= 0) return "—";
  const h = Math.floor(num / 3600);
  const m = Math.floor((num % 3600) / 60);
  if (h > 0) return h + "h" + (m > 0 ? m + "m" : "");
  return Math.max(1, m) + "m";
}

function dyproCalcDelta(curr, prev) {
  const c = Number(curr);
  const p = Number(prev);
  if (!Number.isFinite(c) || !Number.isFinite(p) || p <= 0) return null;
  const pct = Math.round(((c - p) / p) * 100);
  return {
    text: (pct > 0 ? "+" : "") + pct + "%",
    cls: pct > 0 ? "is-up" : (pct < 0 ? "is-down" : "is-flat")
  };
}

function dyproNormalizeRevenue(raw, rid) {
  const streamer = (raw && raw.streamer) || {};
  const daily = Array.isArray(raw && raw.daily) ? raw.daily : [];
  const monthly = Array.isArray(raw && raw.monthly) ? raw.monthly : [];
  const today = (raw && raw.today) || {};
  const yesterday = (raw && raw.yesterday) || {};
  const todayYuan = today.revenueFen != null
    ? Number(today.revenueFen) / 100
    : Number((daily[0] && daily[0].revenue) || 0);
  const yestYuan = yesterday.revenueFen != null
    ? Number(yesterday.revenueFen) / 100
    : Number((daily[1] && daily[1].revenue) || 0);
  const todayFen = today.revenueFen != null ? Number(today.revenueFen) : Math.round(todayYuan * 100);
  const monthCurr = monthly[0] || null;
  const monthPrev = monthly[1] || null;
  const last7 = daily.slice(0, 7);
  const sum7 = last7.reduce((acc, item) => acc + Number(item.revenue || 0), 0);
  const sum30 = daily.slice(0, 30).reduce((acc, item) => acc + Number(item.revenue || 0), 0);
  const recentWithLive = daily.find((item) => item && (item.liveDurationSeconds || item.vipPeak)) || null;

  let supporters = Array.isArray(today.topSupporters) ? today.topSupporters.slice(0, 8) : [];
  if (!supporters.length && Array.isArray(raw && raw.supporters)) {
    const dateKey = raw.dataDate || (daily[0] && daily[0].revenueDate) || "";
    const matched = dateKey
      ? raw.supporters.filter((s) => s.revenueDate === dateKey)
      : raw.supporters;
    supporters = matched.slice(0, 8);
  }
  const rankedSupporters = supporters.map((item, idx) => {
    const fen = Number(item.amountFen || 0);
    const share = todayFen > 0 ? Math.min(100, (fen / todayFen) * 100) : 0;
    return {
      rank: item.rank || (idx + 1),
      nickname: String(item.nickname || "匿名"),
      yuan: fen / 100,
      giftCount: Number(item.giftCount || 0),
      share
    };
  });

  const hourlyToday = (Array.isArray(raw && raw.hourlyToday) ? raw.hourlyToday : [])
    .slice()
    .sort((a, b) => Number(a.hour || 0) - Number(b.hour || 0));

  return {
    rid: String(streamer.roomId || rid || ""),
    name: String(streamer.name || ("房间 " + rid)),
    guildName: String(streamer.guildName || ""),
    live: Boolean(raw && raw.presence && raw.presence.live),
    dataDate: String((raw && raw.dataDate) || (today && today.period) || ""),
    allTime: Number((raw && raw.allTimeTotalRevenue) || 0),
    todayYuan,
    yestYuan,
    todayDelta: dyproCalcDelta(todayYuan, yestYuan),
    payingToday: today.payingUserCount != null ? Number(today.payingUserCount) : (daily[0] ? daily[0].payingUserCount : null),
    danmakuToday: today.danmakuCount != null ? Number(today.danmakuCount) : (daily[0] ? daily[0].danmakuCount : null),
    danmakuUsersToday: today.danmakuUserCount != null ? Number(today.danmakuUserCount) : (daily[0] ? daily[0].danmakuUserCount : null),
    monthLabel: monthCurr ? String(monthCurr.yearMonth || "") : "",
    monthYuan: monthCurr ? Number(monthCurr.revenue || 0) : null,
    monthPaying: monthCurr ? monthCurr.payingUserCount : null,
    monthDelta: monthCurr && monthPrev ? dyproCalcDelta(monthCurr.revenue, monthPrev.revenue) : null,
    sum7,
    sum30,
    recentDuration: recentWithLive ? recentWithLive.liveDurationSeconds : null,
    recentVipPeak: recentWithLive ? recentWithLive.vipPeak : null,
    recentLiveDate: recentWithLive ? String(recentWithLive.revenueDate || "") : "",
    supporters: rankedSupporters,
    daily,
    monthly,
    hourlyToday
  };
}

function dyproRequestRevenueJson(url) {
  if (typeof GM_xmlhttpRequest === "function") {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "GET",
        url,
        timeout: 12000,
        headers: { Accept: "application/json" },
        onload: (res) => {
          const status = Number(res.status || 0);
          if (status === 404 || status === 503) {
            resolve({ status, payload: null });
            return;
          }
          if (status < 200 || status >= 300) {
            reject(new Error("HTTP " + status));
            return;
          }
          let payload = res.response;
          if (!payload || typeof payload === "string") {
            try {
              payload = JSON.parse(String(res.responseText || payload || "{}"));
            } catch (err) {
              reject(new Error("数据解析失败"));
              return;
            }
          }
          resolve({ status, payload });
        },
        onerror: () => reject(new Error("网络请求失败")),
        ontimeout: () => reject(new Error("请求超时"))
      });
    });
  }
  return fetch(url, { headers: { Accept: "application/json" }, credentials: "omit" }).then(async (res) => {
    if (res.status === 404 || res.status === 503) return { status: res.status, payload: null };
    if (!res.ok) throw new Error("HTTP " + res.status);
    return { status: res.status, payload: await res.json() };
  });
}

async function dyproFetchRevenue(ridInput, force) {
  const rid = String(ridInput || dyproRoomId() || "").trim();
  if (!/^\d+$/.test(rid)) {
    return { status: "empty", rid, error: "当前页未识别到房间号" };
  }
  const now = Date.now();
  const cached = dyproRevCache.get(rid);
  if (!force && cached) {
    const ttl = cached.status === "ok" ? DYPRO_REV_TTL : DYPRO_REV_MISS_TTL;
    if (now - cached.ts < ttl) return cached;
  }
  if (!force && dyproRevPending.has(rid)) {
    return dyproRevPending.get(rid);
  }
  const task = (async () => {
    try {
      if (dyproPreview()) {
        const entry = { status: "ok", rid, ts: Date.now(), data: dyproNormalizeRevenue(dyproRevMock(rid), rid) };
        dyproRevCache.set(rid, entry);
        return entry;
      }
      const { status, payload } = await dyproRequestRevenueJson(dyproRevApiUrl(rid));
      if (status === 404 || status === 503 || !payload || payload.code !== 0 || !payload.data || !payload.data.streamer) {
        const miss = { status: "miss", rid, ts: Date.now(), error: "熊掌数据暂未收录房间 " + rid };
        dyproRevCache.set(rid, miss);
        return miss;
      }
      const entry = { status: "ok", rid, ts: Date.now(), data: dyproNormalizeRevenue(payload.data, rid) };
      dyproRevCache.set(rid, entry);
      return entry;
    } catch (err) {
      return {
        status: "error",
        rid,
        ts: Date.now(),
        error: (err && err.message) || "加载失败"
      };
    } finally {
      dyproRevPending.delete(rid);
    }
  })();
  dyproRevPending.set(rid, task);
  return task;
}

function dyproRevDeltaHtml(delta) {
  if (!delta) return "";
  return '<em class="dypro-rev-delta ' + delta.cls + '">' + dyproEscape(delta.text) + "</em>";
}

function dyproRenderRevPopover(entry, loading) {
  if (!dyproRevPopEl) return;
  const rid = (entry && entry.rid) || dyproRoomId() || "";
  if (loading) {
    dyproRevPopEl.innerHTML = [
      '<div class="dypro-rev-head"><strong>直播间流水</strong><span class="dypro-rev-tag">#' + dyproEscape(rid || "—") + "</span></div>",
      '<div class="dypro-rev-state">正在读取流水数据…</div>'
    ].join("");
    return;
  }
  if (!entry || entry.status !== "ok") {
    const msg = (entry && entry.error) || "暂无流水数据";
    dyproRevPopEl.innerHTML = [
      '<div class="dypro-rev-head"><strong>直播间流水</strong><span class="dypro-rev-tag">#' + dyproEscape(rid || "—") + "</span></div>",
      '<div class="dypro-rev-state">' + dyproEscape(msg) + "</div>",
      '<div class="dypro-rev-foot">',
      '<button type="button" data-rev-pop-refresh>重试</button>',
      '<button type="button" class="is-primary" data-rev-pop-more>打开流水页签</button>',
      "</div>"
    ].join("");
    return;
  }
  const d = entry.data;
  const top3 = d.supporters.slice(0, 3);
  const supHtml = top3.length
    ? '<div class="dypro-rev-top"><div class="dypro-rev-sub">今日送礼 TOP ' + top3.length + "</div>"
      + top3.map((s) => (
        '<div class="dypro-rev-sup-row">'
        + '<span class="dypro-rev-rank">#' + s.rank + "</span>"
        + '<span class="dypro-rev-nick">' + dyproEscape(s.nickname) + "</span>"
        + '<span class="dypro-rev-amt">' + dyproEscape(dyproFmtMoney(s.yuan)) + "</span>"
        + '<span class="dypro-rev-pct">' + Math.round(s.share) + "%</span>"
        + "</div>"
      )).join("") + "</div>"
    : '<div class="dypro-rev-sub">今日暂无送礼记录</div>';

  dyproRevPopEl.innerHTML = [
    '<div class="dypro-rev-head">',
    '<div class="dypro-rev-who">',
    '<span class="dypro-rev-dot' + (d.live ? " is-live" : "") + '"></span>',
    "<strong>" + dyproEscape(d.name) + "</strong>",
    d.guildName ? '<span class="dypro-rev-tag">' + dyproEscape(d.guildName) + "</span>" : "",
    "</div>",
    '<button type="button" class="dypro-rev-icon" data-rev-pop-refresh title="刷新流水">↻</button>',
    "</div>",
    '<div class="dypro-rev-kpis">',
    '<div class="dypro-rev-kpi"><span>今日流水</span><b>' + dyproEscape(dyproFmtMoney(d.todayYuan)) + dyproRevDeltaHtml(d.todayDelta) + "</b><small>昨日 " + dyproEscape(dyproFmtMoney(d.yestYuan, true)) + "</small></div>",
    '<div class="dypro-rev-kpi"><span>本月流水</span><b>' + dyproEscape(dyproFmtMoney(d.monthYuan)) + dyproRevDeltaHtml(d.monthDelta) + "</b><small>累计 " + dyproEscape(dyproFmtMoney(d.allTime, true)) + "</small></div>",
    '<div class="dypro-rev-kpi"><span>今日送礼 / 弹幕</span><b>' + dyproEscape(dyproFmtInt(d.payingToday)) + "人</b><small>" + dyproEscape(dyproFmtInt(d.danmakuToday)) + "条 · " + dyproEscape(dyproFmtInt(d.danmakuUsersToday)) + "人</small></div>",
    '<div class="dypro-rev-kpi"><span>近 7 天合计</span><b>' + dyproEscape(dyproFmtMoney(d.sum7, true)) + "</b><small>峰值贵宾 " + dyproEscape(dyproFmtInt(d.recentVipPeak)) + (d.recentDuration ? " · " + dyproFmtDuration(d.recentDuration) : "") + "</small></div>",
    "</div>",
    supHtml,
    '<div class="dypro-rev-foot">',
    '<button type="button" class="is-primary" data-rev-pop-more>详细趋势与日报</button>',
    "</div>"
  ].join("");
}

function dyproPositionRevPop() {
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  if (!dyproRevPopEl || !chip) return;
  const rect = chip.getBoundingClientRect();
  const popW = Math.min(312, window.innerWidth - 24);
  const popH = dyproRevPopEl.offsetHeight || 240;
  let left = rect.left;
  if (left + popW > window.innerWidth - 12) {
    left = Math.max(12, rect.right - popW);
  }
  let top = rect.bottom + 8;
  if (top + popH > window.innerHeight - 12) {
    const above = rect.top - popH - 8;
    top = above >= 12 ? above : Math.max(12, window.innerHeight - popH - 12);
  }
  dyproRevPopEl.style.left = Math.round(left) + "px";
  dyproRevPopEl.style.top = Math.round(top) + "px";
}

function dyproHideRevPop(immediate) {
  clearTimeout(dyproRevHoverTimer);
  clearTimeout(dyproRevHideTimer);
  const close = () => {
    dyproRevPopOpen = false;
    if (dyproRevPopEl) dyproRevPopEl.classList.remove("is-open");
  };
  if (immediate) close();
  else dyproRevHideTimer = setTimeout(close, 220);
}

async function dyproShowRevPop(force) {
  const chip = dyproChipEl || document.getElementById("dypro-chip");
  const desk = dyproDeskEl || document.getElementById("dypro-desk");
  if (!chip || !dyproRevPopEl) return;
  if (desk && desk.classList.contains("is-open")) return;
  if (chip.classList.contains("is-dragging") || chip.classList.contains("is-collapsed")) return;
  const rid = dyproRoomId();
  dyproRevPopOpen = true;
  const cached = !force && rid ? dyproRevCache.get(rid) : null;
  if (cached && Date.now() - cached.ts < (cached.status === "ok" ? DYPRO_REV_TTL : DYPRO_REV_MISS_TTL)) {
    dyproRenderRevPopover(cached, false);
  } else {
    dyproRenderRevPopover({ rid }, true);
  }
  dyproRevPopEl.classList.add("is-open");
  dyproPositionRevPop();
  if (!cached || force || Date.now() - cached.ts >= DYPRO_REV_TTL) {
    const entry = await dyproFetchRevenue(rid, force);
    if (!dyproRevPopOpen) return;
    dyproRenderRevPopover(entry, false);
    dyproPositionRevPop();
  }
}

function dyproBindRevenueHover(chip, desk) {
  if (!chip || document.getElementById("dypro-rev-pop")) return;
  const pop = document.createElement("div");
  pop.id = "dypro-rev-pop";
  pop.className = "dypro-rev-pop";
  pop.setAttribute("role", "tooltip");
  document.documentElement.appendChild(pop);
  dyproRevPopEl = pop;

  chip.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    if (desk && desk.classList.contains("is-open")) return;
    if (chip.classList.contains("is-dragging") || chip.classList.contains("is-collapsed")) return;
    clearTimeout(dyproRevHideTimer);
    clearTimeout(dyproRevHoverTimer);
    dyproRevHoverTimer = setTimeout(() => dyproShowRevPop(false), 180);
  });
  chip.addEventListener("pointerleave", () => dyproHideRevPop(false));
  chip.addEventListener("pointerdown", () => dyproHideRevPop(true));

  pop.addEventListener("pointerenter", () => {
    clearTimeout(dyproRevHideTimer);
  });
  pop.addEventListener("pointerleave", () => dyproHideRevPop(false));
  pop.addEventListener("click", (event) => {
    if (event.target.closest("[data-rev-pop-refresh]")) {
      dyproShowRevPop(true);
      return;
    }
    if (event.target.closest("[data-rev-pop-more]")) {
      dyproHideRevPop(true);
      dyproSetOpen(true);
      dyproShowTab("revenue");
    }
  });
}

function dyproRenderRevChart(data, mode) {
  let bars = [];
  let summary = "";
  if (mode === "hourly") {
    const list = data.hourlyToday || [];
    bars = list.map((h) => ({
      label: String(h.hour).padStart(2, "0") + "时",
      value: Number(h.revenueFen || 0) / 100,
      tip: String(h.hour).padStart(2, "0") + ":00 · " + dyproFmtMoney(Number(h.revenueFen || 0) / 100) + " · 弹幕 " + dyproFmtInt(h.chatCount)
    }));
    summary = "今日共 " + list.length + " 个活跃时段 · 合计 " + dyproFmtMoney(data.todayYuan);
  } else {
    const count = mode === "30d" ? 30 : 7;
    const list = (data.daily || []).slice(0, count).reverse();
    bars = list.map((day) => ({
      label: String(day.revenueDate || "").slice(5),
      current: Boolean(data.dataDate && day.revenueDate === data.dataDate),
      value: Number(day.revenue || 0),
      tip: String(day.revenueDate || "") + " · " + dyproFmtMoney(day.revenue) + " · 送礼 " + dyproFmtInt(day.payingUserCount) + "人"
    }));
    const total = list.reduce((acc, item) => acc + Number(item.revenue || 0), 0);
    summary = "近 " + list.length + " 天合计 " + dyproFmtMoney(total);
  }
  if (!bars.length) {
    return '<div class="dypro-rev-empty">该维度暂无走势数据</div>';
  }
  const maxVal = Math.max(1, ...bars.map((b) => b.value));
  const dense = bars.length > 10;
  const cols = bars.map((b, i) => {
    const pct = Math.max(0, (b.value / maxVal) * 100);
    const showLabel = b.current || !dense || i === 0 || i === bars.length - 1 || i % Math.ceil(bars.length / 5) === 0;
    return '<div class="dypro-rev-bar' + (b.current ? ' is-current' : '') + '" title="' + dyproEscape(b.tip) + '">'
      + '<div class="dypro-rev-bar-track"><span style="height:' + pct + '%"></span></div>'
      + '<small>' + (showLabel ? dyproEscape(b.label) : "") + "</small>"
      + "</div>";
  }).join("");
  return '<div class="dypro-rev-chart-head"><span>' + dyproEscape(summary) + "</span></div>"
    + '<div class="dypro-rev-bars' + (dense ? " is-dense" : "") + '">' + cols + "</div>";
}

function dyproRenderRevTab(page, entry, loading) {
  const body = page.querySelector("[data-rev-body]");
  const rid = (entry && entry.rid) || dyproRevActiveRid || dyproRoomId() || "";
  if (!body) return;
  if (loading) {
    body.innerHTML = '<div class="dypro-rev-state">正在读取房间 ' + dyproEscape(rid) + " 的流水数据…</div>";
    return;
  }
  if (!entry || entry.status !== "ok") {
    body.innerHTML = '<div class="dypro-rev-state">' + dyproEscape((entry && entry.error) || "暂无流水数据") + "</div>";
    return;
  }
  const d = entry.data;
  const supHtml = d.supporters.length
    ? d.supporters.map((s) => (
      '<div class="dypro-rev-sup-item">'
      + '<div class="dypro-rev-sup-row">'
      + '<span class="dypro-rev-rank">#' + s.rank + "</span>"
      + '<span class="dypro-rev-nick">' + dyproEscape(s.nickname) + "</span>"
      + '<span class="dypro-rev-gifts">' + dyproEscape(dyproFmtInt(s.giftCount)) + "礼</span>"
      + '<span class="dypro-rev-amt">' + dyproEscape(dyproFmtMoney(s.yuan)) + "</span>"
      + '<span class="dypro-rev-pct">' + s.share.toFixed(1).replace(/\.0$/, "") + "%</span>"
      + "</div>"
      + '<div class="dypro-rev-meter"><span style="width:' + Math.max(2, Math.round(s.share)) + '%"></span></div>'
      + "</div>"
    )).join("")
    : '<div class="dypro-rev-empty">今日暂无送礼记录</div>';

  const dailyRows = d.daily.slice(0, 10).map((day) => (
    "<tr>"
    + "<td>" + dyproEscape(String(day.revenueDate || "").slice(5)) + "</td>"
    + "<td>" + dyproEscape(dyproFmtMoney(day.revenue, true)) + "</td>"
    + "<td>" + dyproEscape(dyproFmtInt(day.payingUserCount)) + "</td>"
    + "<td>" + dyproEscape(dyproFmtDuration(day.liveDurationSeconds)) + "</td>"
    + "<td>" + dyproEscape(dyproFmtInt(day.vipPeak)) + "</td>"
    + "</tr>"
  )).join("");

  const monthlyRows = d.monthly.slice(0, 12).map((m) => (
    "<tr>"
    + "<td>" + dyproEscape(m.yearMonth || "—") + "</td>"
    + "<td>" + dyproEscape(dyproFmtMoney(m.revenue, true)) + "</td>"
    + "<td>" + dyproEscape(dyproFmtInt(m.payingUserCount)) + "</td>"
    + "<td>" + dyproEscape(m.topSupporterName || "—") + "</td>"
    + "</tr>"
  )).join("");

  body.innerHTML = [
    '<div class="dypro-rev-banner">',
    '<div class="dypro-rev-who">',
    '<span class="dypro-rev-dot' + (d.live ? " is-live" : "") + '"></span>',
    "<strong>" + dyproEscape(d.name) + "</strong>",
    '<span class="dypro-rev-tag">#' + dyproEscape(d.rid) + "</span>",
    d.guildName ? '<span class="dypro-rev-tag">' + dyproEscape(d.guildName) + "</span>" : "",
    "</div>",
    '<div class="dypro-rev-total">历史累计 <b>' + dyproEscape(dyproFmtMoney(d.allTime)) + "</b></div>",
    "</div>",

    '<div class="dypro-rev-kpis">',
    '<div class="dypro-rev-kpi"><span>今日流水</span><b>' + dyproEscape(dyproFmtMoney(d.todayYuan)) + dyproRevDeltaHtml(d.todayDelta) + "</b><small>昨日 " + dyproEscape(dyproFmtMoney(d.yestYuan, true)) + "</small></div>",
    '<div class="dypro-rev-kpi"><span>本月流水 (' + dyproEscape(d.monthLabel.slice(5) || "当月") + '月)</span><b>' + dyproEscape(dyproFmtMoney(d.monthYuan)) + dyproRevDeltaHtml(d.monthDelta) + "</b><small>本月付费 " + dyproEscape(dyproFmtInt(d.monthPaying)) + "人</small></div>",
    '<div class="dypro-rev-kpi"><span>今日互动</span><b>' + dyproEscape(dyproFmtInt(d.payingToday)) + "人送礼</b><small>弹幕 " + dyproEscape(dyproFmtInt(d.danmakuToday)) + "条 / " + dyproEscape(dyproFmtInt(d.danmakuUsersToday)) + "人</small></div>",
    '<div class="dypro-rev-kpi"><span>近 7 天合计</span><b>' + dyproEscape(dyproFmtMoney(d.sum7, true)) + "</b><small>近期 " + dyproEscape(dyproFmtDuration(d.recentDuration)) + " · 贵宾 " + dyproEscape(dyproFmtInt(d.recentVipPeak)) + "</small></div>",
    "</div>",

    '<div class="dypro-rev-block">',
    '<div class="dypro-rev-block-hd"><span>流水趋势</span><div class="dypro-pills" data-rev-modes>'
      + '<button type="button" data-rev-mode="7d" aria-pressed="' + (dyproRevChartMode === "7d") + '">7天</button>'
      + '<button type="button" data-rev-mode="30d" aria-pressed="' + (dyproRevChartMode === "30d") + '">30天</button>'
      + '<button type="button" data-rev-mode="hourly" aria-pressed="' + (dyproRevChartMode === "hourly") + '">今日分时</button>'
      + "</div></div>",
    '<div data-rev-chart>' + dyproRenderRevChart(d, dyproRevChartMode) + "</div>",
    "</div>",

    '<div class="dypro-rev-block">',
    '<div class="dypro-rev-block-hd"><span>今日实时送礼榜</span><small>' + dyproEscape(d.dataDate) + "</small></div>",
    '<div class="dypro-rev-sup-list">' + supHtml + "</div>",
    "</div>",

    dyproFold("rev-daily", "最近直播日报", dailyRows
      ? '<table class="dypro-rev-table"><thead><tr><th>日期</th><th>流水</th><th>送礼</th><th>时长</th><th>贵宾</th></tr></thead><tbody>' + dailyRows + "</tbody></table>"
      : '<div class="dypro-rev-empty">暂无日报</div>', { meta: "近 " + Math.min(10, d.daily.length) + " 天" }),

    dyproFold("rev-monthly", "月度流水汇总", monthlyRows
      ? '<table class="dypro-rev-table"><thead><tr><th>月份</th><th>流水</th><th>付费人</th><th>月榜一</th></tr></thead><tbody>' + monthlyRows + "</tbody></table>"
      : '<div class="dypro-rev-empty">暂无月报</div>', { meta: "近 " + Math.min(12, d.monthly.length) + " 月" })
  ].join("");
}

async function dyproLoadRevTab(page, ridInput, force) {
  if (!page) return;
  const input = page.querySelector("[data-rev-rid]");
  const parsed = dyproParseDouyuRoom(ridInput != null ? ridInput : (input ? input.value : ""));
  const rid = parsed || dyproRoomId() || "";
  dyproRevActiveRid = rid;
  if (input && rid && input.value.trim() !== rid) input.value = rid;
  dyproRenderRevTab(page, { rid }, true);
  const entry = await dyproFetchRevenue(rid, force);
  if (dyproRevActiveRid !== rid) return;
  dyproRenderRevTab(page, entry, false);
}

dyproSection({
  id: "revenue",
  label: "流水",
  title: "房间流水",
  lead: "来自熊掌数据的实时流水、送礼榜与近 30 天趋势；悬停 PRO 按钮也可快速预览。",
  html: [
    '<div class="dypro-inline dypro-rev-search"><input type="text" data-rev-rid aria-label="房间号或直播间链接" placeholder="输入房间号或链接"><button type="button" class="dypro-go" data-rev-go>查询</button><button type="button" class="dypro-ghost" data-rev-refresh>刷新</button></div>',
    '<div class="dypro-rev-body" data-rev-body><div class="dypro-rev-state">打开此页签自动加载当前房间流水…</div></div>'
  ].join(""),
  onShow(page) {
    const rid = dyproRevActiveRid || dyproRoomId();
    dyproLoadRevTab(page, rid, false);
  },
  bind(page) {
    const input = page.querySelector("[data-rev-rid]");
    const cur = dyproRoomId();
    if (input && cur) input.value = cur;
    const run = (force) => dyproLoadRevTab(page, input ? input.value : "", force);
    page.querySelector("[data-rev-go]").addEventListener("click", () => run(false));
    page.querySelector("[data-rev-refresh]").addEventListener("click", () => run(true));
    if (input) {
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          run(false);
        }
      });
    }
    page.addEventListener("click", (event) => {
      const modeBtn = event.target.closest("[data-rev-mode]");
      if (!modeBtn) return;
      dyproRevChartMode = modeBtn.getAttribute("data-rev-mode") || "7d";
      const cached = dyproRevCache.get(dyproRevActiveRid || dyproRoomId());
      if (cached && cached.status === "ok") {
        page.querySelectorAll("[data-rev-mode]").forEach((btn) => {
          btn.setAttribute("aria-pressed", btn.getAttribute("data-rev-mode") === dyproRevChartMode ? "true" : "false");
        });
        const chartEl = page.querySelector("[data-rev-chart]");
        if (chartEl) chartEl.innerHTML = dyproRenderRevChart(cached.data, dyproRevChartMode);
      }
    });
  }
});
