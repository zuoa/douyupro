const DYPRO_BET_ORIGIN = "https://dianfanbao.cc";
const DYPRO_BET_GAMES = [
  { id: "dream-bus", name: "宝宝巴士" },
  { id: "star-route", name: "星穹航线" }
];
const DYPRO_BET_WINDOW = 1000;
const DYPRO_BET_ROUND_MS = 60_000;
const DYPRO_BET_MIN_GAPS = 20;
const DYPRO_BET_REFRESH = 30_000;
const dyproBetNumber = new Intl.NumberFormat("zh-CN");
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
    star: place.star,
    probability: bus ? place.rate : place.probability,
    count: 0,
    ordinaryCount: 0,
    lastIndex: -1,
    previousHit: -1,
    gaps: []
  }));
  const top = stats.filter((place) => Number.isFinite(place.star) && place.star > 0)
    .sort((a, b) => b.star - a.star).slice(0, 3);
  const topIds = new Set(top.map((place) => place.id));
  const byId = new Map(stats.map((place) => [place.id, place]));
  const recent = [];
  const size = records.length;
  let ordinarySize = 0;
  let covered = 0;
  let continuousSize = size;
  let segmentStart = 0;
  let previousTime;
  records.forEach((record, index) => {
    const time = bus ? record.create_time : record.start_time;
    const timestamp = Date.parse(time);
    if (index && previousTime - timestamp !== DYPRO_BET_ROUND_MS) {
      continuousSize = Math.min(continuousSize, index);
      segmentStart = index;
    }
    previousTime = timestamp;

    const hits = bus ? [record.station_id] : record.hit_planets.map((planet) => planet.planet_id);
    const ordinary = bus || (record.event_type === 0 && hits.length === 1);
    if (ordinary) ordinarySize += 1;
    if (hits.some((placeId) => topIds.has(placeId))) covered += 1;
    for (const placeId of new Set(hits)) {
      const place = byId.get(placeId);
      if (!place) continue;
      place.count += 1;
      if (ordinary) place.ordinaryCount += 1;
      if (place.lastIndex === -1) place.lastIndex = index;
      if (place.previousHit >= segmentStart) place.gaps.push(index - place.previousHit - 1);
      place.previousHit = index;
    }
    if (index < 10) {
      const name = bus ? record.station_name : record.hit_planets.map((planet) => planet.name).join("、");
      recent.push({ name: name || "未知结果", time });
    }
  });
  return { stats, top, recent, size, ordinarySize, covered, continuousSize };
}

function dyproBetRecordTime(value) {
  const date = new Date(value || "");
  if (!Number.isFinite(date.getTime())) return "—";
  return '<time datetime="' + date.toISOString() + '">' + dyproBetDateTime.format(date) + "</time>";
}

function dyproBetGap(place, size, continuousSize, probability) {
  const exact = place.lastIndex >= 0 && place.lastIndex < continuousSize;
  const gap = exact ? place.lastIndex : continuousSize;
  const current = (exact ? "连续 " : "至少 ") + dyproBetNumber.format(gap) + " 局未出";
  const missing = !exact && continuousSize < size ? "，更早记录有缺口" : "";
  const count = place.gaps.length;
  let reference;
  let detail;
  if (count >= DYPRO_BET_MIN_GAPS) {
    const sorted = place.gaps.slice().sort((a, b) => a - b);
    reference = sorted[Math.ceil(count * 0.9) - 1];
    detail = "九成历史间隔不超过 " + reference + " 局（" + count + " 个样本）。";
  } else if (probability > 0) {
    reference = Math.max(0, Math.ceil(Math.log(0.1) / Math.log1p(-probability / 100)) - 1);
    detail = "历史间隔样本偏少。按官方概率估算，若各局独立，九成间隔不超过 " + reference + " 局。";
  } else {
    detail = "仅有 " + count + " 个完整历史间隔，至少 " + DYPRO_BET_MIN_GAPS + " 个才比较。";
  }
  return { overdue: reference !== undefined && gap > reference, text: current + missing + "。" + detail };
}

function dyproBetValueHtml({ top, size, ordinarySize, covered, continuousSize }, bus) {
  if (!top.length) return '<p class="dypro-bet-status">暂缺星级数据，无法比较高星标的。</p>';

  const coverage = '<p class="dypro-bet-value-scope">近 ' + dyproBetNumber.format(size) + " 局，前三任一标的命中 "
    + dyproBetNumber.format(covered) + " 局（" + (covered / size * 100).toFixed(1) + "%）。</p>";
  const rows = top.map((place) => {
    const { probability } = place;
    const hasProbability = Number.isFinite(probability) && probability >= 0 && probability <= 100;
    const official = hasProbability ? (bus ? "官方概率 " : "普通航班官方概率 ") + probability + "% · " : "";
    let frequency = "命中 " + place.count + " 次（" + (place.count / size * 100).toFixed(2) + "%）";
    if (hasProbability && ordinarySize) {
      const ordinaryRate = place.ordinaryCount / ordinarySize * 100;
      if (ordinarySize !== size) {
        frequency += "。其中 " + dyproBetNumber.format(ordinarySize) + " 局普通航班命中率 " + ordinaryRate.toFixed(2) + "%";
      }
      const change = Number((ordinaryRate - probability).toFixed(2));
      frequency += change ? "，较官方" + (change > 0 ? "高 " : "低 ") + Math.abs(change) + " 个百分点" : "，与官方概率相当";
    }
    const gap = dyproBetGap(place, size, continuousSize, hasProbability && ordinarySize === size ? probability : null);
    const badge = gap.overdue ? '<span class="dypro-bet-overdue">久未出现</span>' : "";
    return '<li><div class="dypro-bet-value-heading"><b>' + dyproEscape(place.name) + '</b><span class="dypro-bet-star">'
      + place.star + " 星</span>" + badge + "</div><p>" + official + frequency + "。</p><p>"
      + gap.text + "</p></li>";
  }).join("");
  return coverage + '<ol class="dypro-bet-value-list">' + rows + '</ol><p class="dypro-bet-status">按命中星级排序。'
    + (bus ? "" : "历史频率含双星航班。") + "久未出现仅描述已记录的间隔。</p>";
}

function dyproRenderBet(panel, summary) {
  const { stats, recent, size } = summary;
  const latest = recent[0];
  panel.querySelector("[data-bet-latest]").innerHTML = latest
    ? '<span>最新结果</span><b>' + dyproEscape(latest.name) + "</b>" + dyproBetRecordTime(latest.time)
    : "暂无已收录记录";

  panel.querySelector("[data-bet-results]").hidden = !size;
  if (!size) return;

  panel.querySelector("[data-bet-value]").innerHTML = dyproBetValueHtml(summary, panel.dataset.betPanel === "dream-bus");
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
  lead: "高星标的分析与抵达记录 · 北京时间",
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
      + '<section class="dypro-bet-value" aria-labelledby="dypro-bet-value-' + id + '">'
      + '<h3 id="dypro-bet-value-' + id + '">高价值前三</h3><div data-bet-value></div></section>'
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
