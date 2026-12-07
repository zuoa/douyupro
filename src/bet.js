const DYPRO_BET_ORIGIN = "https://dianfanbao.cc";
const DYPRO_BET_GAMES = [
  { id: "dream-bus", name: "宝宝巴士" },
  { id: "star-route", name: "星穹航线" }
];
const DYPRO_BET_WINDOW = 1000;
const DYPRO_BET_REFRESH = 30_000;
const dyproBetAttempts = new Map();
const dyproBetClock = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});
const dyproBetDateTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit",
  minute: "2-digit", second: "2-digit", hourCycle: "h23"
});
let dyproBetTimer = 0;

function dyproBetSummary(id, data) {
  const bus = id === "dream-bus";
  const places = bus ? data?.config?.stations : data?.planets;
  if (!Array.isArray(places) || !places.length || !Array.isArray(data?.records)) {
    throw new Error("数据格式异常");
  }

  const records = data.records.slice(0, DYPRO_BET_WINDOW);
  const stats = places.map((place) => ({
    id: bus ? place.station_id : place.planet_id,
    name: place.name,
    count: 0,
    lastIndex: -1
  }));
  const byId = new Map(stats.map((place) => [place.id, place]));
  const recent = [];
  records.forEach((record, index) => {
    const hits = bus ? [record.station_id] : record.hit_planets.map((planet) => planet.planet_id);
    for (const placeId of new Set(hits)) {
      const place = byId.get(placeId);
      if (!place) continue;
      place.count += 1;
      if (place.lastIndex === -1) place.lastIndex = index;
    }
    if (index < 10) {
      const name = bus ? record.station_name : record.hit_planets.map((planet) => planet.name).join("、");
      recent.push({ name: name || "未知结果", time: bus ? record.create_time : record.start_time });
    }
  });
  return { stats, recent, size: records.length };
}

function dyproBetRecordTime(value) {
  const date = new Date(value || "");
  if (!Number.isFinite(date.getTime())) return "—";
  return '<time datetime="' + date.toISOString() + '">' + dyproBetDateTime.format(date) + "</time>";
}

function dyproRenderBet(panel, summary) {
  const { stats, recent, size } = summary;
  const latest = recent[0];
  panel.querySelector("[data-bet-latest]").innerHTML = latest
    ? '<span>最新结果</span><b>' + dyproEscape(latest.name) + "</b>" + dyproBetRecordTime(latest.time)
    : "暂无已收录记录";

  panel.querySelector("[data-bet-results]").hidden = !size;
  if (!size) return;

  panel.querySelector("[data-bet-history]").innerHTML = recent.map((record) => '<li class="dypro-row"><b>' + dyproEscape(record.name) + "</b>"
    + dyproBetRecordTime(record.time) + "</li>").join("");

  const table = panel.querySelector(".dypro-bet-table");
  table.caption.textContent = "近 " + size.toLocaleString("zh-CN") + " 局统计";
  table.tBodies[0].innerHTML = stats.map((place) => {
    const gap = place.lastIndex < 0 ? "≥" + size : place.lastIndex;
    const frequency = (place.count / size * 100).toFixed(1) + "%";
    return '<tr><th scope="row">' + dyproEscape(place.name) + "</th><td>" + gap + "</td><td>" + frequency + "</td></tr>";
  }).join("");
}

async function dyproRefreshBet(page, force = false) {
  clearTimeout(dyproBetTimer);
  if (!page.classList.contains("is-on") || !page.closest(".dypro-desk.is-open")) return;

  const id = page.querySelector('[data-bet-game][aria-pressed="true"]').dataset.betGame;
  const panel = page.querySelector('[data-bet-panel="' + id + '"]');
  const button = panel.querySelector("[data-bet-refresh]");
  const status = panel.querySelector("[data-bet-status]");
  if (typeof GM_xmlhttpRequest !== "function") {
    button.disabled = true;
    status.textContent = "请通过油猴脚本在斗鱼直播间查看数据。";
    return;
  }

  const wait = (dyproBetAttempts.get(id) || 0) + DYPRO_BET_REFRESH - Date.now();
  const reload = !button.disabled && (force || wait <= 0);
  dyproBetTimer = setTimeout(() => dyproRefreshBet(page), reload || wait <= 0 ? DYPRO_BET_REFRESH : wait);
  if (!reload) return;

  dyproBetAttempts.set(id, Date.now());
  button.disabled = true;
  if (!panel.dataset.betUpdated) status.textContent = "正在读取记录…";
  try {
    const query = id === "dream-bus" ? "?limit=" + DYPRO_BET_WINDOW : "";
    const data = await dyproJson(DYPRO_BET_ORIGIN + "/api/" + id + "/dashboard" + query, {
      gm: true, anonymous: true, timeout: 15_000
    });
    dyproRenderBet(panel, dyproBetSummary(id, data));
    panel.dataset.betUpdated = dyproBetClock.format(new Date());
    status.textContent = "已同步 " + panel.dataset.betUpdated;
  } catch (err) {
    status.textContent = panel.dataset.betUpdated
      ? "刷新失败 · 上次同步 " + panel.dataset.betUpdated
      : "暂时无法读取记录，可点击刷新重试。";
  } finally {
    button.disabled = false;
  }
}

dyproSection({
  id: "bet",
  label: "BET",
  title: "BET",
  lead: "抵达记录 · 北京时间",
  html: '<div class="dypro-seg" role="group" aria-label="选择游戏">'
    + DYPRO_BET_GAMES.map(({ id, name }, index) => '<button type="button" data-bet-game="' + id
      + '" aria-pressed="' + (index === 0) + '" aria-controls="dypro-bet-' + id + '">' + name + '</button>').join("")
    + "</div>"
    + DYPRO_BET_GAMES.map(({ id }, index) => '<div id="dypro-bet-' + id + '" data-bet-panel="' + id + '"' + (index ? " hidden" : "") + '>'
      + '<div class="dypro-row dypro-bet-toolbar"><a href="' + DYPRO_BET_ORIGIN + '/' + id
      + '" target="_blank" rel="noopener noreferrer">电饭宝原页 ↗</a>'
      + '<button type="button" class="dypro-ghost" data-bet-refresh>刷新</button></div>'
      + '<p class="dypro-bet-status" data-bet-status role="status"></p>'
      + '<div class="dypro-bet-latest" data-bet-latest></div>'
      + '<div data-bet-results hidden>'
      + dyproFold("bet-" + id, "最近 10 局", '<ol class="dypro-bet-history" data-bet-history></ol>')
      + '<table class="dypro-bet-table"><caption></caption><thead><tr><th scope="col">'
      + (id === "dream-bus" ? "站点" : "星球") + '</th><th scope="col">未出局数</th><th scope="col">历史频率</th></tr></thead><tbody></tbody></table>'
      + '<p class="dypro-bet-status">≥ 表示统计窗口内未出现。'
      + (id === "star-route" ? "双星航班的两颗星球各记一次。" : "") + "</p></div></div>").join(""),
  bind(page) {
    const buttons = page.querySelectorAll("[data-bet-game]");
    buttons.forEach((button) => button.addEventListener("click", () => {
      buttons.forEach((item) => {
        const selected = item === button;
        item.setAttribute("aria-pressed", String(selected));
        page.querySelector('#' + item.getAttribute("aria-controls")).hidden = !selected;
      });
      dyproRefreshBet(page);
    }));
    page.querySelectorAll("[data-bet-refresh]").forEach((button) => {
      button.addEventListener("click", () => dyproRefreshBet(page, true));
    });
  },
  onShow: dyproRefreshBet
});
