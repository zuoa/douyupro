const DYPRO_WALLS = [
  { id: "1+1", label: "1+1", cols: 2, rows: 1 },
  { id: "1+3", label: "1+3", count: 4, rows: 3, columns: "minmax(0, 2.2fr) minmax(0, 1fr)", areas: '"a b" "a c" "a d"' },
  { id: "1+7", label: "1+7", count: 8, rows: 4, columns: "repeat(4, minmax(0, 1fr))", areas: '"a a a b" "a a a c" "a a a d" "e f g h"' },
  { id: "2x2", label: "2×2", cols: 2, rows: 2 },
  { id: "3x3", label: "3×3", cols: 3, rows: 3 },
  { id: "4x4", label: "4×4", cols: 4, rows: 4 }
];
const DYPRO_WALL_AREAS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p"];

let dyproFloatCount = 0;
let dyproWallEdit = -1;
let dyproWallPinnedSlot = -1;
let dyproWallSavedMain = null;
const dyproWallPlays = new Map();
let dyproMpegtsApi = null;

const DYPRO_DANMAKU_COLORS = {
  0: "#ffffff",
  1: "#ff3b30",
  2: "#1e87f0",
  3: "#7ac84b",
  4: "#ff7f00",
  5: "#c48a4a",
  6: "#ff69b4"
};

function dyproLayoutButtons() {
  return DYPRO_WALLS.map((item) => {
    return '<button type="button" data-layout="' + item.id + '" aria-pressed="false">' + item.label + "</button>";
  }).join("");
}

function dyproWallSpec(id) {
  return DYPRO_WALLS.find((item) => item.id === id) || DYPRO_WALLS.find((item) => item.id === "2x2");
}

function dyproWallCount(spec) {
  return spec.count || spec.cols * spec.rows;
}

function dyproWallState() {
  const wall = dyproLoad().wall;
  if (wall.layout === "1+4") wall.layout = "1+7";
  if (!DYPRO_WALLS.some((item) => item.id === wall.layout)) wall.layout = "2x2";
  if (!Array.isArray(wall.slots)) wall.slots = [];
  return wall;
}

function dyproWallTarget(value) {
  const text = String(value || "").trim();
  const roomId = dyproParseDouyuRoom(text);
  if (roomId) {
    return { kind: "douyu", id: roomId, title: "斗鱼 " + roomId, src: "douyu:" + roomId, href: "https://www.douyu.com/" + roomId };
  }
  if (/^https:\/\/(www\.)?(huya\.com|live\.bilibili\.com)\//.test(text)) {
    return { kind: "page", title: text.replace(/^https:\/\//, "").slice(0, 28), src: text, href: text };
  }
  return null;
}

function dyproMd5(text) {
  function rot(n, s) { return (n << s) | (n >>> (32 - s)); }
  function add(a, b) { return (a + b) >>> 0; }
  const bytes = new TextEncoder().encode(String(text));
  const len = bytes.length;
  const blocks = (((len + 8) >> 6) + 1) * 16;
  const words = new Uint32Array(blocks);
  for (let i = 0; i < len; i += 1) words[i >> 2] |= bytes[i] << ((i % 4) * 8);
  words[len >> 2] |= 0x80 << ((len % 4) * 8);
  const bits = len * 8;
  words[blocks - 2] = bits >>> 0;
  words[blocks - 1] = Math.floor(bits / 0x100000000);
  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;
  const k = new Uint32Array(64);
  const r = new Uint8Array(64);
  const shifts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (let i = 0; i < 64; i += 1) {
    k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000);
    r[i] = shifts[(i >> 4) * 4 + (i % 4)];
  }
  for (let offset = 0; offset < words.length; offset += 16) {
    let aa = a;
    let bb = b;
    let cc = c;
    let dd = d;
    for (let i = 0; i < 64; i += 1) {
      let f;
      let g;
      if (i < 16) {
        f = (bb & cc) | (~bb & dd);
        g = i;
      } else if (i < 32) {
        f = (dd & bb) | (~dd & cc);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = bb ^ cc ^ dd;
        g = (3 * i + 5) % 16;
      } else {
        f = cc ^ (bb | ~dd);
        g = (7 * i) % 16;
      }
      const next = add(rot(add(add(aa, f), add(k[i], words[offset + g])), r[i]), bb);
      aa = dd;
      dd = cc;
      cc = bb;
      bb = next;
    }
    a = add(a, aa);
    b = add(b, bb);
    c = add(c, cc);
    d = add(d, dd);
  }
  const out = [a, b, c, d];
  let hex = "";
  out.forEach((word) => {
    for (let i = 0; i < 4; i += 1) hex += ((word >>> (i * 8)) & 0xff).toString(16).padStart(2, "0");
  });
  return hex;
}

function dyproStopWallPlay(index) {
  const play = dyproWallPlays.get(index);
  if (!play) return;
  play.dead = true;
  dyproWallPlays.delete(index);
  try { play.stop(); } catch (err) { /* player already gone */ }
}

function dyproStopWallPlays() {
  Array.from(dyproWallPlays.keys()).forEach((index) => dyproStopWallPlay(index));
}

function dyproMpegts() {
  if (dyproMpegtsApi) return dyproMpegtsApi;
  const module = { exports: {} };
  const here = typeof self !== "undefined" ? self : window;
  const run = new Function("module", "exports", "window", "self", DYPRO_MPEGTS + "\nreturn module.exports;");
  const api = run(module, module.exports, window, here);
  dyproMpegtsApi = api && api.createPlayer ? api : api.default;
  const log = dyproMpegtsApi && dyproMpegtsApi.LoggingControl;
  if (log) {
    log.enableAll = false;
    log.enableDebug = false;
    log.enableVerbose = false;
    log.enableInfo = false;
    log.enableWarn = false;
  }
  return dyproMpegtsApi;
}

function dyproFly(cell, text, color) {
  const line = String(text || "").replace(/\s+/g, " ").trim();
  if (!line || cell.hasAttribute("data-danmaku-off")) return;
  const box = cell.querySelector("[data-fly]");
  if (!box) return;
  const width = box.clientWidth;
  if (!width || box.childElementCount > 24) return;
  const tracks = box._tracks || (box._tracks = []);
  const now = Date.now();
  let track = 0;
  let oldest = now;
  for (let i = 0; i < 6; i += 1) {
    const at = tracks[i] || 0;
    if (now - at > 1400) {
      track = i;
      break;
    }
    if (at <= oldest) {
      oldest = at;
      track = i;
    }
  }
  tracks[track] = now;
  const node = document.createElement("b");
  node.textContent = line.slice(0, 80);
  node.style.color = DYPRO_DANMAKU_COLORS[color] || "#ffffff";
  node.style.top = track * 18 + "px";
  const seconds = Math.max(6, Math.min(14, (width + 160) / 80));
  node.style.setProperty("--from", width + "px");
  node.style.setProperty("--t", seconds.toFixed(2) + "s");
  box.appendChild(node);
  setTimeout(() => {
    if (node.isConnected) node.remove();
  }, seconds * 1000 + 400);
}

function dyproDouyuDanmaku(roomId, onText) {
  let socket;
  let timer = 0;
  try {
    socket = new WebSocket("wss://danmuproxy.douyu.com:8506");
  } catch (err) {
    return { close() {} };
  }
  socket.binaryType = "arraybuffer";
  const send = (msg) => {
    if (socket.readyState !== 1) return;
    const body = new TextEncoder().encode(msg + "\0");
    const buf = new ArrayBuffer(12 + body.length);
    const view = new DataView(buf);
    view.setUint32(0, 8 + body.length, true);
    view.setUint32(4, 8 + body.length, true);
    view.setUint16(8, 689, true);
    new Uint8Array(buf, 12).set(body);
    socket.send(buf);
  };
  socket.onopen = () => {
    send("type@=loginreq/roomid@=" + roomId + "/");
    send("type@=joingroup/rid@=" + roomId + "/gid@=-9999/");
    timer = setInterval(() => send("type@=mrkl/"), 45000);
  };
  socket.onmessage = (event) => {
    if (!(event.data instanceof ArrayBuffer)) return;
    const data = new DataView(event.data);
    let offset = 0;
    while (offset + 4 <= data.byteLength) {
      const len = data.getUint32(offset, true);
      if (!len || offset + 4 + len > data.byteLength) break;
      const bytes = new Uint8Array(event.data, offset + 12, Math.max(0, len - 8));
      const msg = new TextDecoder("utf-8").decode(bytes);
      if (msg.indexOf("type@=chatmsg/") !== -1) {
        const found = msg.match(/txt@=([^/]*)/);
        const color = msg.match(/col@=(\d+)/);
        if (found && found[1]) onText(found[1].replace(/@S/g, "/").replace(/@A/g, "@"), color ? color[1] : "0");
      }
      offset += 4 + len;
    }
  };
  return {
    close() {
      clearInterval(timer);
      try { socket.close(); } catch (err) { /* already closed */ }
    }
  };
}

function dyproDouyuStream(id) {
  return dyproJson("https://www.douyu.com/betard/" + encodeURIComponent(id)).then((room) => {
    const info = room && room.room ? room.room : {};
    const rid = String(info.room_id || id);
    const title = info.owner_name || ("斗鱼 " + rid);
    if (Number(info.show_status) !== 1) return { roomId: rid, title, url: "" };
    const did = dyproMd5(String(Math.random()) + Date.now());
    return dyproJson("https://www.douyu.com/wgapi/livenc/liveweb/websec/getEncryption?did=" + did).then((enc) => {
      const data = enc && enc.data;
      if (!data || !data.enc_data) throw new Error("签名失败");
      const ts = String(Math.floor(Date.now() / 1000));
      let mix = String(data.rand_str || "");
      const key = String(data.key || "");
      const rounds = Math.min(Number(data.enc_time) || 0, 32);
      for (let i = 0; i < rounds; i += 1) mix = dyproMd5(mix + key);
      const extra = Number(data.is_special) === 1 ? "" : rid + ts;
      const auth = dyproMd5(mix + key + extra);
      const body = [
        "enc_data=" + encodeURIComponent(data.enc_data),
        "tt=" + ts,
        "did=" + did,
        "auth=" + auth,
        "cdn=",
        "rate=0",
        "hevc=0",
        "fa=0",
        "ive=0"
      ].join("&");
      return dyproForm("https://www.douyu.com/lapi/live/getH5PlayV1/" + rid, body).then((play) => {
        const live = play && play.data;
        if (!live || !live.rtmp_url || !live.rtmp_live) return { roomId: rid, title, url: "" };
        return { roomId: rid, title, url: live.rtmp_url + "/" + live.rtmp_live };
      });
    });
  });
}

function dyproWallScreen(title, href) {
  return '<header><span data-name>' + dyproEscape(title) + '</span><span><button type="button" data-audio aria-pressed="false" title="点击锁定此格音频">锁声</button><button type="button" data-danmaku aria-pressed="true" title="弹幕">弹幕</button><button type="button" data-full title="窗口全屏">全屏</button><button type="button" data-open-tab data-href="' + dyproEscape(href || "") + '" title="在新标签打开">新页</button><button type="button" data-edit>换</button><button type="button" data-clear>清</button></span></header><div class="dypro-screen"><video autoplay muted playsinline></video><p class="dypro-wait" data-note>正在打开画面</p><div class="dypro-fly" data-fly></div></div>';
}

function dyproSyncWallAudio() {
  const wall = document.getElementById("dypro-wall");
  if (!wall) return;
  wall.querySelectorAll(".dypro-cell").forEach((cell) => {
    const slot = Number(cell.getAttribute("data-slot"));
    const pinned = dyproWallPinnedSlot === slot;
    const btn = cell.querySelector("[data-audio]");
    if (btn) {
      btn.setAttribute("aria-pressed", pinned ? "true" : "false");
      btn.textContent = pinned ? "已锁" : "锁声";
    }
    const video = cell.querySelector("video");
    if (video && dyproWallPinnedSlot !== -1) {
      video.muted = !pinned;
    }
  });
}

function dyproWallNote(cell, text) {
  const note = cell.querySelector("[data-note]");
  if (note) note.textContent = text;
}

function dyproReleaseCell(cell, index) {
  dyproStopWallPlay(index);
  cell.onpointerenter = null;
  cell.onpointerleave = null;
}

function dyproOpenPreviewCell(cell, index) {
  const name = cell.querySelector("[data-name]");
  dyproWallNote(cell, name ? name.textContent : "预览");
  const lines = ["弹幕走这", "画面在这", "窗口可以全屏"];
  let step = 0;
  const timer = setInterval(() => {
    if (!cell.isConnected) {
      clearInterval(timer);
      return;
    }
    dyproFly(cell, lines[step % lines.length], String(step % 4));
    step += 1;
    if (step > 8) clearInterval(timer);
  }, 600);
  dyproWallPlays.set(index, {
    dead: false,
    stop() { clearInterval(timer); }
  });
}

function dyproAttachPlayer(video, url) {
  const lib = dyproMpegts();
  if (!lib || typeof lib.isSupported !== "function" || !lib.isSupported() || typeof lib.createPlayer !== "function") {
    throw new Error("播不了");
  }
  const player = lib.createPlayer({
    type: "flv",
    isLive: true,
    url,
    hasAudio: true,
    hasVideo: true
  }, {
    enableWorker: false,
    enableStashBuffer: true,
    stashInitialSize: 384,
    autoCleanupSourceBuffer: true,
    autoCleanupMaxBackwardDuration: 30,
    autoCleanupMinBackwardDuration: 15,
    fixAudioTimestampGap: true,
    liveBufferLatencyChasing: false
  });
  player.attachMediaElement(video);
  player.load();
  const started = player.play();
  if (started && typeof started.catch === "function") started.catch(() => {});
  return player;
}

function dyproDestroyPlayer(player) {
  try {
    player.pause();
    player.unload();
    player.detachMediaElement();
    player.destroy();
  } catch (err) { /* already destroyed */ }
}

function dyproOpenDouyuCell(cell, index, target) {
  const video = cell.querySelector("video");
  const play = { dead: false, stop() {} };
  dyproWallPlays.set(index, play);
  cell.onpointerenter = () => {
    if (dyproWallPinnedSlot !== -1) return;
    if (video && video.isConnected && !dyproBossActive) video.muted = false;
  };
  cell.onpointerleave = () => {
    if (dyproWallPinnedSlot !== -1) return;
    if (video && video.isConnected) video.muted = true;
  };
  if (dyproWallPinnedSlot === index && video && !dyproBossActive) video.muted = false;
  dyproDouyuStream(target.id).then((info) => {
    if (play.dead || !cell.isConnected) return;
    const name = cell.querySelector("[data-name]");
    if (name) name.textContent = info.title;
    if (!info.url) {
      dyproWallNote(cell, info.title + " 未开播");
      return;
    }
    let player;
    try {
      player = dyproAttachPlayer(video, info.url);
    } catch (err) {
      dyproWallNote(cell, "这个浏览器播不了直播流");
      return;
    }
    if (play.dead) {
      dyproDestroyPlayer(player);
      return;
    }
    const socket = dyproDouyuDanmaku(info.roomId, (text, color) => dyproFly(cell, text, color));
    const clock = setInterval(() => {
      if (!video.buffered || !video.buffered.length || video.paused) return;
      let end = 0;
      try { end = video.buffered.end(video.buffered.length - 1); } catch (err) { return; }
      if (end - video.currentTime > 4) {
        try { video.currentTime = end - 2; } catch (err) { /* seek rejected */ }
      }
    }, 1000);
    const onPlaying = () => {
      const screen = cell.querySelector(".dypro-screen");
      if (screen) screen.classList.add("is-on");
    };
    video.addEventListener("playing", onPlaying);
    if (dyproMpegtsApi && dyproMpegtsApi.Events && typeof player.on === "function") {
      player.on(dyproMpegtsApi.Events.ERROR, () => {
        if (play.dead) return;
        const tries = Number(cell.getAttribute("data-try") || "0") + 1;
        cell.setAttribute("data-try", String(tries));
        if (tries > 2) {
          dyproWallNote(cell, "画面中断了");
          const screen = cell.querySelector(".dypro-screen");
          if (screen) screen.classList.remove("is-on");
          dyproStopWallPlay(index);
          return;
        }
        dyproStopWallPlay(index);
        if (cell.isConnected && cell.getAttribute("data-src") === target.src) dyproOpenDouyuCell(cell, index, target);
      });
    }
    play.stop = () => {
      clearInterval(clock);
      video.removeEventListener("playing", onPlaying);
      socket.close();
      dyproDestroyPlayer(player);
    };
  }).catch(() => {
    if (!play.dead && cell.isConnected) dyproWallNote(cell, "画面打不开");
  });
}

function dyproFullElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function dyproToggleCellFull(cell) {
  if (dyproFullElement() === cell) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) exit.call(document);
    return;
  }
  const ask = cell.requestFullscreen || cell.webkitRequestFullscreen;
  if (!ask) {
    dyproToast("这个浏览器不能窗口全屏");
    return;
  }
  Promise.resolve(ask.call(cell)).catch(() => dyproToast("这个格子没能窗口全屏"));
}

function dyproWriteSlot(index, value) {
  const slots = dyproWallState().slots.slice(0, 16);
  while (slots.length < index) slots.push("");
  slots[index] = value;
  dyproWallState().slots = slots;
  dyproSave();
}

function dyproCloseDesk() {
  const desk = document.getElementById("dypro-desk");
  const chip = document.getElementById("dypro-chip");
  if (desk) desk.classList.remove("is-open");
  if (chip) chip.setAttribute("aria-expanded", "false");
}

function dyproSyncWallChrome() {
  const wall = document.getElementById("dypro-wall");
  const open = !!(wall && wall.classList.contains("is-open"));
  const id = open ? dyproWallState().layout : "";
  document.querySelectorAll("button[data-layout]").forEach((button) => {
    button.setAttribute("aria-pressed", button.getAttribute("data-layout") === id ? "true" : "false");
  });
  document.querySelectorAll("[data-wall-toggle]").forEach((button) => {
    button.textContent = open ? "收起监控墙" : "打开监控墙";
  });
  if (typeof dyproSyncQuickBar === "function") dyproSyncQuickBar();
}

function dyproWallMedia(target) {
  if (dyproPreview()) {
    return '<div class="dypro-stage">' + dyproEscape(target.title) + "</div>";
  }
  return '<iframe src="' + dyproEscape(target.src) + '" allow="autoplay; fullscreen" referrerpolicy="no-referrer"></iframe>';
}

function dyproLoadWallFollows(box, force) {
  if (!box || !box.isConnected) return;
  const list = box.querySelector("[data-follows-list]");
  if (!list) return;
  if (!dyproIsLoggedIn()) {
    list.innerHTML = '<span class="dypro-note">登录斗鱼后可直接点选已关注的开播主播</span>';
    return;
  }
  list.innerHTML = '<span class="dypro-note">正在读取开播关注…</span>';
  dyproFetchLiveFollows(force).then((rooms) => {
    if (!box.isConnected) return;
    if (!rooms.length) {
      list.innerHTML = '<span class="dypro-note">目前没有正在开播的关注主播</span>';
      return;
    }
    list.innerHTML = rooms.slice(0, 18).map((r) => {
      return '<button type="button" class="dypro-follow-chip" data-pick-room="' + dyproEscape(r.roomId) + '" title="' + dyproEscape(r.title || r.name) + '"><b>' + dyproEscape(r.name) + "</b> <span>" + dyproEscape(r.roomId) + "</span></button>";
    }).join("");
  }).catch(() => {
    if (box.isConnected) list.innerHTML = '<span class="dypro-note">读取关注失败，可手动输入房间号</span>';
  });
}

function dyproFillCell(cell, index) {
  const value = String(dyproWallState().slots[index] || "").trim();
  const target = dyproWallTarget(value);
  const editing = dyproWallEdit === index;
  if (!editing && target) {
    if (cell.getAttribute("data-mode") === "play" && cell.getAttribute("data-src") === target.src) return;
    dyproReleaseCell(cell, index);
    cell.setAttribute("data-mode", "play");
    cell.setAttribute("data-src", target.src);
    cell.setAttribute("data-try", "0");
    if (target.kind === "douyu") {
      cell.innerHTML = dyproWallScreen(target.title, target.href);
      if (dyproPreview()) dyproOpenPreviewCell(cell, index);
      else dyproOpenDouyuCell(cell, index, target);
      dyproSyncWallAudio();
      return;
    }
    cell.innerHTML = '<header><span>' + dyproEscape(target.title) + '</span><span><button type="button" data-full title="窗口全屏">全屏</button><button type="button" data-open-tab data-href="' + dyproEscape(target.href || target.src) + '" title="在新标签打开">新页</button><button type="button" data-edit>换</button><button type="button" data-clear>清</button></span></header>' + dyproWallMedia(target);
    return;
  }
  dyproReleaseCell(cell, index);
  cell.removeAttribute("data-src");
  cell.removeAttribute("data-danmaku-off");
  if (dyproWallPinnedSlot === index) dyproWallPinnedSlot = -1;
  if (editing) {
    const preset = target ? value : "";
    cell.setAttribute("data-mode", "edit");
    cell.innerHTML = '<form><input name="room" placeholder="房间号，或斗鱼 / 虎牙 / B 站网址" value="' + dyproEscape(preset) + '"><div class="dypro-inline"><button class="dypro-go" type="submit">放入</button><button class="dypro-ghost" type="button" data-cancel>取消</button></div><div class="dypro-wall-follows" data-wall-follows><div class="dypro-wall-follows-head"><span>正在开播的关注</span><button type="button" class="dypro-mini-btn" data-follows-refresh>刷新</button></div><div class="dypro-wall-follows-list" data-follows-list></div></div></form>';
    const input = cell.querySelector("input");
    input.focus();
    input.select();
    dyproLoadWallFollows(cell.querySelector("[data-wall-follows]"), false);
    return;
  }
  if (cell.getAttribute("data-mode") === "empty") return;
  const label = String(index + 1).padStart(2, "0");
  cell.setAttribute("data-mode", "empty");
  cell.innerHTML = '<button class="dypro-add" type="button" data-add><b>' + label + '</b><span>加房间</span></button>';
}

function dyproRenderWall() {
  const wall = document.getElementById("dypro-wall");
  if (!wall) return;
  const spec = dyproWallSpec(dyproWallState().layout);
  const count = dyproWallCount(spec);
  const grid = wall.querySelector(".dypro-wall-grid");
  grid.setAttribute("data-grid", spec.id);
  grid.style.gridTemplateColumns = spec.columns || ("repeat(" + spec.cols + ", minmax(0, 1fr))");
  grid.style.gridTemplateRows = "repeat(" + spec.rows + ", minmax(0, 1fr))";
  grid.style.gridTemplateAreas = spec.areas || "none";
  let cells = Array.from(grid.children);
  if (cells.length !== count || cells.some((node) => !node.classList.contains("dypro-cell"))) {
    dyproStopWallPlays();
    grid.innerHTML = "";
    cells = [];
    for (let i = 0; i < count; i += 1) {
      const cell = document.createElement("div");
      cell.className = "dypro-cell";
      cell.setAttribute("data-slot", String(i));
      grid.appendChild(cell);
      cells.push(cell);
    }
  }
  cells.forEach((cell, index) => {
    cell.style.gridArea = spec.areas ? DYPRO_WALL_AREAS[index] : "";
    dyproFillCell(cell, index);
  });
  dyproSyncWallChrome();
}

function dyproEnsureWall() {
  if (document.getElementById("dypro-wall")) return;
  const wall = document.createElement("section");
  wall.id = "dypro-wall";
  wall.className = "dypro-wall";
  wall.setAttribute("role", "region");
  wall.setAttribute("aria-label", "监控墙");
  wall.innerHTML = '<header class="dypro-wall-bar"><div class="dypro-seg" data-layouts>' + dyproLayoutButtons() + '</div><button class="dypro-ghost" type="button" data-wall-close>关闭</button></header><div class="dypro-wall-grid"></div>';
  document.documentElement.appendChild(wall);
  wall.addEventListener("click", (event) => {
    const layout = event.target.closest("button[data-layout]");
    if (layout && wall.contains(layout)) {
      dyproUseLayout(layout.getAttribute("data-layout"));
      return;
    }
    if (event.target.closest("[data-wall-close]")) {
      dyproCloseWall();
      return;
    }
    const cell = event.target.closest(".dypro-cell");
    if (!cell || !wall.contains(cell)) return;
    const index = Number(cell.getAttribute("data-slot"));
    const audioBtn = event.target.closest("[data-audio]");
    if (audioBtn) {
      dyproWallPinnedSlot = dyproWallPinnedSlot === index ? -1 : index;
      if (dyproWallPinnedSlot === -1) {
        wall.querySelectorAll(".dypro-cell video").forEach((v) => { v.muted = true; });
      }
      dyproSyncWallAudio();
      return;
    }
    const openTab = event.target.closest("[data-open-tab]");
    if (openTab) {
      const href = openTab.getAttribute("data-href");
      if (href) window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    const pick = event.target.closest("[data-pick-room]");
    if (pick) {
      const rid = pick.getAttribute("data-pick-room");
      dyproWallEdit = -1;
      dyproWriteSlot(index, rid);
      dyproFillCell(cell, index);
      return;
    }
    if (event.target.closest("[data-follows-refresh]")) {
      dyproLoadWallFollows(cell.querySelector("[data-wall-follows]"), true);
      return;
    }
    if (event.target.closest("[data-full]")) {
      dyproToggleCellFull(cell);
      return;
    }
    const danmaku = event.target.closest("[data-danmaku]");
    if (danmaku) {
      const off = cell.toggleAttribute("data-danmaku-off");
      danmaku.setAttribute("aria-pressed", off ? "false" : "true");
      if (off) {
        const box = cell.querySelector("[data-fly]");
        if (box) box.replaceChildren();
      }
      return;
    }
    if (event.target.closest("[data-add], [data-edit]")) {
      dyproWallEdit = index;
      dyproFillCell(cell, index);
      return;
    }
    if (event.target.closest("[data-clear]")) {
      dyproWallEdit = -1;
      dyproWriteSlot(index, "");
      dyproFillCell(cell, index);
      return;
    }
    if (event.target.closest("[data-cancel]")) {
      dyproWallEdit = -1;
      dyproFillCell(cell, index);
    }
  });
  wall.addEventListener("dblclick", (event) => {
    const cell = event.target.closest(".dypro-cell");
    if (!cell || !wall.contains(cell) || event.target.closest("button, input, a")) return;
    if (cell.getAttribute("data-mode") !== "play") return;
    dyproToggleCellFull(cell);
  });
  wall.addEventListener("submit", (event) => {
    event.preventDefault();
    const cell = event.target.closest(".dypro-cell");
    if (!cell) return;
    const index = Number(cell.getAttribute("data-slot"));
    const raw = event.target.querySelector("input").value.trim();
    if (!raw) {
      dyproWallEdit = -1;
      dyproFillCell(cell, index);
      return;
    }
    if (!dyproWallTarget(raw)) {
      dyproToast("填房间号，或虎牙、B 站直播间地址");
      return;
    }
    dyproWallEdit = -1;
    dyproWriteSlot(index, raw);
    dyproFillCell(cell, index);
  });
}

function dyproSeedCurrentRoom() {
  const id = dyproRoomId();
  if (!/^\d+$/.test(id)) return;
  if (String(dyproWallState().slots[0] || "").trim()) return;
  dyproWriteSlot(0, id);
}

function dyproOpenWall() {
  const existing = document.getElementById("dypro-wall");
  const wasOpen = !!(existing && existing.classList.contains("is-open"));
  dyproEnsureWall();
  if (!wasOpen) {
    dyproSeedCurrentRoom();
    const main = dyproMainVideo();
    if (main) {
      dyproWallSavedMain = { video: main, muted: main.muted };
      main.muted = true;
    }
  }
  document.getElementById("dypro-wall").classList.add("is-open");
  dyproCloseDesk();
  dyproRenderWall();
}

function dyproCloseWall() {
  const wall = document.getElementById("dypro-wall");
  if (!wall) return;
  dyproWallEdit = -1;
  dyproWallPinnedSlot = -1;
  dyproStopWallPlays();
  wall.classList.remove("is-open");
  const grid = wall.querySelector(".dypro-wall-grid");
  if (grid) grid.innerHTML = "";
  if (dyproWallSavedMain) {
    const saved = dyproWallSavedMain;
    dyproWallSavedMain = null;
    if (saved.video && saved.video.isConnected && !dyproBossActive && !dyproSleepPaused) {
      saved.video.muted = saved.muted;
    }
  }
  dyproSyncWallChrome();
}

function dyproUseLayout(id) {
  if (!DYPRO_WALLS.some((item) => item.id === id)) return;
  dyproWallState().layout = id;
  dyproWallEdit = -1;
  dyproSave();
  dyproOpenWall();
}

function dyproOpenFloat(title, src) {
  dyproFloatCount += 1;
  const wrap = document.createElement("section");
  wrap.className = "dypro-float";
  wrap.style.top = 76 + ((dyproFloatCount - 1) % 3) * 214 + "px";
  wrap.style.right = 28 + Math.floor((dyproFloatCount - 1) / 3) * 24 + "px";
  wrap.style.left = "auto";
  const frame = dyproPreview()
    ? '<div class="dypro-stage">预览窗 · ' + dyproEscape(title) + "</div>"
    : '<iframe src="' + dyproEscape(src) + '" allow="autoplay; fullscreen" referrerpolicy="no-referrer"></iframe>';
  wrap.innerHTML = "<header><span>" + dyproEscape(title) + '</span><button type="button" data-close>关闭</button></header>' + frame;
  document.documentElement.appendChild(wrap);
  wrap.querySelector("[data-close]").addEventListener("click", () => wrap.remove());
  const header = wrap.querySelector("header");
  let drag = null;
  header.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    wrap.style.left = wrap.offsetLeft + "px";
    wrap.style.right = "auto";
    wrap.classList.add("is-dragging");
    drag = { x: event.clientX - wrap.offsetLeft, y: event.clientY - wrap.offsetTop };
    header.setPointerCapture(event.pointerId);
  });
  header.addEventListener("pointermove", (event) => {
    if (!drag) return;
    wrap.style.left = event.clientX - drag.x + "px";
    wrap.style.top = event.clientY - drag.y + "px";
  });
  const endFloatDrag = () => {
    drag = null;
    wrap.classList.remove("is-dragging");
  };
  header.addEventListener("pointerup", endFloatDrag);
  header.addEventListener("pointercancel", endFloatDrag);
}

function dyproPip() {
  const video = dyproMainVideo();
  if (!video || !document.pictureInPictureEnabled) {
    dyproToast("这个播放器现在不能画中画");
    return;
  }
  if (document.pictureInPictureElement) document.exitPictureInPicture();
  else video.requestPictureInPicture().catch(() => dyproToast("画中画被播放器拦住了"));
}

function dyproResolveSmartWindow(raw, allowAnyHttps) {
  const text = String(raw || "").trim();
  if (!text) return null;
  const roomId = dyproParseDouyuRoom(text);
  if (roomId) {
    return { title: "斗鱼 " + roomId, url: "https://www.douyu.com/" + roomId };
  }
  if (/^https:\/\/(www\.)?(huya\.com|live\.bilibili\.com)\//.test(text)) {
    return { title: text.replace(/^https:\/\//, "").slice(0, 28), url: text };
  }
  if (allowAnyHttps && /^https:\/\//.test(text)) {
    return { title: text.replace(/^https:\/\//, "").slice(0, 28), url: text };
  }
  return null;
}

dyproSection({
  id: "windows",
  label: "小窗",
  title: "小窗",
  lead: "当前直播一键画中画；多路监控墙直连斗鱼流；下方单一入口自动识别平台。",
  html: [
    '<div class="dypro-inline"><button class="dypro-go" type="button" data-pip>当前直播画中画</button><button class="dypro-ghost" type="button" data-wall-toggle>打开监控墙</button></div>',
    '<div class="dypro-field">监控墙分屏（点击直接展开）<div class="dypro-seg" data-layouts>' + dyproLayoutButtons() + '</div><p class="dypro-note">空格子可点选开播关注或贴网址；开墙自动静音主画面，移入出声/点锁声，Esc 关闭。</p></div>',
    '<div class="dypro-field">单开小窗 / 独立弹窗（自动识别斗鱼 / 虎牙 / B 站）<input data-smart-target placeholder="填房间号或直播间完整网址，回车开小窗"><div class="dypro-inline"><button class="dypro-go" type="button" data-add-float>页内小窗</button><button class="dypro-ghost" type="button" data-pop>浏览器弹窗</button></div><p class="dypro-note">页内小窗可拖动和缩放；若目标站拒绝嵌入请改用「浏览器弹窗」。</p></div>'
  ].join(""),
  sync() {
    dyproSyncWallChrome();
  },
  bind(page) {
    page.querySelector("[data-pip]").addEventListener("click", () => {
      if (dyproPreview()) dyproToast("预览页没有直播画面");
      else dyproPip();
    });
    page.querySelector("[data-layouts]").addEventListener("click", (event) => {
      const button = event.target.closest("[data-layout]");
      if (button) dyproUseLayout(button.getAttribute("data-layout"));
    });
    page.querySelector("[data-wall-toggle]").addEventListener("click", () => {
      const wall = document.getElementById("dypro-wall");
      if (wall && wall.classList.contains("is-open")) dyproCloseWall();
      else dyproOpenWall();
    });
    const input = page.querySelector("[data-smart-target]");
    const openFloat = () => {
      const target = dyproResolveSmartWindow(input.value, false);
      if (!target) {
        dyproToast("请填写斗鱼房间号，或斗鱼 / 虎牙 / B 站直播间网址");
        return;
      }
      dyproOpenFloat(target.title, target.url);
    };
    page.querySelector("[data-add-float]").addEventListener("click", openFloat);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        openFloat();
      }
    });
    page.querySelector("[data-pop]").addEventListener("click", () => {
      const target = dyproResolveSmartWindow(input.value, true);
      if (!target) {
        dyproToast("先填房间号或网址");
        return;
      }
      if (dyproPreview()) {
        dyproToast("预览不会弹出窗口");
        return;
      }
      window.open(target.url, "dypro-pop-" + Date.now(), "width=400,height=260,noopener");
    });
  }
});
