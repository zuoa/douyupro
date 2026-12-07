(() => {
  const demo = document.getElementById("studio-demo");
  if (!demo) return;

  const readout = document.getElementById("demo-readout");
  const tally = document.getElementById("demo-tally");
  const rateInput = document.getElementById("demo-rate-input");
  const rateMeter = document.getElementById("demo-rate-meter");
  const rateTag = document.getElementById("demo-rate-tag");
  const wallBtn = document.getElementById("demo-wall-btn");
  const mockWall = document.getElementById("mock-wall");
  const chatList = document.getElementById("mock-chat-list");
  const toastHost = document.getElementById("mock-toasts");
  const resetBtn = document.getElementById("demo-reset");
  const copyBtn = document.getElementById("copy-url-btn");

  const FILTER_NAMES = {
    none: "原片",
    vivid: "鲜明",
    sharp: "增强",
    soft: "柔光"
  };

  const state = {
    ads: true,
    night: true,
    enter: true,
    repeat: true,
    plus: true,
    cinema: false,
    filter: "none",
    rate: 1,
    wall: false,
    layout: "2x2"
  };

  const initialChatHtml = chatList ? chatList.innerHTML : "";
  let tallyTimer = 0;

  function flashTally(duration = 1400) {
    if (!tally) return;
    tally.classList.add("tally--live");
    clearTimeout(tallyTimer);
    tallyTimer = setTimeout(() => {
      tally.classList.remove("tally--live");
    }, duration);
  }

  function showToast(text, type = "info") {
    if (!toastHost) return;
    const item = document.createElement("div");
    item.className = "mock-toast mock-toast--" + type;
    item.textContent = text;
    toastHost.appendChild(item);
    while (toastHost.childElementCount > 3) {
      toastHost.firstElementChild.remove();
    }
    setTimeout(() => {
      item.remove();
    }, 2800);
  }

  function syncDemo() {
    demo.dataset.ads = state.ads ? "off" : "on";
    demo.dataset.night = state.night ? "on" : "off";
    demo.dataset.enter = state.enter ? "off" : "on";
    demo.dataset.repeat = state.repeat ? "on" : "off";
    demo.dataset.plus = state.plus ? "on" : "off";
    demo.dataset.cinema = state.cinema ? "on" : "off";
    demo.dataset.filter = state.filter;
    demo.dataset.wall = state.wall ? "on" : "off";
    demo.dataset.wallLayout = state.layout;

    if (mockWall) {
      mockWall.setAttribute("aria-hidden", state.wall ? "false" : "true");
    }

    const rateText = Number(state.rate).toFixed(2) + "×";
    if (rateMeter) rateMeter.textContent = rateText;
    if (rateTag) rateTag.textContent = rateText;
    if (rateInput) rateInput.value = String(state.rate);

    if (wallBtn) {
      wallBtn.setAttribute("aria-pressed", state.wall ? "true" : "false");
      wallBtn.textContent = state.wall ? "关闭监控墙预览" : "打开监控墙预览";
    }

    demo.querySelectorAll("[data-demo-toggle]").forEach((input) => {
      const key = input.getAttribute("data-demo-toggle");
      if (key in state) input.checked = Boolean(state[key]);
    });

    demo.querySelectorAll("[data-filter-val]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-filter-val") === state.filter ? "true" : "false");
    });

    demo.querySelectorAll("[data-layout-val]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-layout-val") === state.layout ? "true" : "false");
    });

    if (readout) {
      if (state.wall) {
        readout.textContent = "监控墙 " + state.layout.replace("x", "×") + " · 移入出声";
      } else {
        const adsLabel = state.ads ? "去广告 ON" : "广告可见";
        const modeLabel = state.cinema ? "影院" : FILTER_NAMES[state.filter] || "原片";
        readout.textContent = adsLabel + " · " + modeLabel + " · " + rateText;
      }
    }
  }

  function showTab(id) {
    demo.querySelectorAll("[data-demo-tab]").forEach((tab) => {
      tab.setAttribute("aria-selected", tab.getAttribute("data-demo-tab") === id ? "true" : "false");
    });
    demo.querySelectorAll("[data-demo-pane]").forEach((pane) => {
      pane.classList.toggle("is-on", pane.getAttribute("data-demo-pane") === id);
    });
  }

  demo.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-demo-tab]");
    if (tab) {
      showTab(tab.getAttribute("data-demo-tab"));
      return;
    }

    const filterBtn = event.target.closest("[data-filter-val]");
    if (filterBtn) {
      state.filter = filterBtn.getAttribute("data-filter-val");
      state.wall = false;
      syncDemo();
      return;
    }

    const layoutBtn = event.target.closest("[data-layout-val]");
    if (layoutBtn) {
      state.layout = layoutBtn.getAttribute("data-layout-val");
      state.wall = true;
      syncDemo();
      return;
    }

    const taskBtn = event.target.closest("[data-task-msg]");
    if (taskBtn) {
      flashTally(1800);
      showToast(taskBtn.getAttribute("data-task-msg"), taskBtn.getAttribute("data-task-type") || "info");
      return;
    }

    const plusBtn = event.target.closest("[data-plus-send]");
    if (plusBtn && chatList) {
      const text = plusBtn.getAttribute("data-plus-send");
      const li = document.createElement("li");
      const user = document.createElement("span");
      user.className = "mock-user";
      user.textContent = "你";
      const msg = document.createElement("span");
      msg.className = "mock-msg";
      msg.textContent = text;
      li.append(user, msg);
      chatList.appendChild(li);
      chatList.scrollTop = chatList.scrollHeight;
      showToast("弹幕已 +1：" + text, "info");
    }
  });

  demo.addEventListener("change", (event) => {
    const toggle = event.target.closest("[data-demo-toggle]");
    if (!toggle) return;
    const key = toggle.getAttribute("data-demo-toggle");
    if (key in state) {
      state[key] = toggle.checked;
      if (key === "cinema" && state.cinema) state.wall = false;
      syncDemo();
    }
  });

  if (rateInput) {
    rateInput.addEventListener("input", () => {
      state.rate = Number(rateInput.value) || 1;
      syncDemo();
    });
  }

  if (wallBtn) {
    wallBtn.addEventListener("click", () => {
      state.wall = !state.wall;
      syncDemo();
    });
  }

  if (mockWall) {
    const cells = Array.from(mockWall.querySelectorAll(".mock-wall__cell"));
    const activateCell = (active) => {
      cells.forEach((cell) => {
        const isCurrent = cell === active;
        cell.style.borderColor = isCurrent ? "var(--amber)" : "#1e3740";
        const audioTag = cell.querySelector("header span:last-child");
        if (audioTag) audioTag.textContent = isCurrent ? "声" : "静";
      });
    };
    cells.forEach((cell) => {
      cell.addEventListener("pointerenter", () => activateCell(cell));
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      Object.assign(state, {
        ads: true,
        night: true,
        enter: true,
        repeat: true,
        plus: true,
        cinema: false,
        filter: "none",
        rate: 1,
        wall: false,
        layout: "2x2"
      });
      if (chatList) chatList.innerHTML = initialChatHtml;
      showTab("clean");
      syncDemo();
      showToast("演示面板已恢复默认状态", "info");
    });
  }

  if (copyBtn) {
    let copyTimer = 0;
    copyBtn.addEventListener("click", async () => {
      const targetUrl = location.protocol === "http:" || location.protocol === "https:"
        ? new URL("./douyupro.user.js", location.href).href
        : copyBtn.getAttribute("data-url") || "https://douyu.daosilin.com/douyupro.user.js";

      try {
        await navigator.clipboard.writeText(targetUrl);
      } catch (err) {
        const area = document.createElement("textarea");
        area.value = targetUrl;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }

      copyBtn.classList.add("is-done");
      copyBtn.textContent = "已复制安装地址";
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.classList.remove("is-done");
        copyBtn.textContent = "复制安装地址";
      }, 2200);
    });
  }

  syncDemo();
})();
