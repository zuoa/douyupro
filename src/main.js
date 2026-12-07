function dyproApplyEarlyVisual() {
  if (!document.documentElement) return false;
  if (typeof dyproEnsureStyle === "function") dyproEnsureStyle();
  if (typeof dyproApplyClean === "function") dyproApplyClean();
  return true;
}

function dyproEarly() {
  const state = dyproLoad();
  if (!dyproApplyEarlyVisual() && typeof MutationObserver === "function") {
    const mo = new MutationObserver(() => {
      if (dyproApplyEarlyVisual()) mo.disconnect();
    });
    mo.observe(document, { childList: true });
  }
  if (state.play.p2p) dyproKillP2P();
  if (state.clean.keepPlay) dyproSpoofVisible();
  if (state.clean.showDanmaku) dyproHookBetard();
}

let dyproBooted = false;

function dyproReady() {
  if (dyproBooted) return;
  dyproBooted = true;
  dyproMountPanel();
  dyproWatchRepeat();
  dyproWatchJump();
  dyproWatchPause();
}

function dyproBootWhenRoom() {
  if (dyproDetectRoom()) {
    dyproReady();
    return;
  }
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (dyproDetectRoom()) {
      clearInterval(timer);
      dyproReady();
    } else if (tries >= 10) {
      clearInterval(timer);
    }
  }, 400);
}

function dyproStart() {
  const kind = dyproGameKind();
  if (kind) {
    try {
      dyproRunGame(kind, "worker");
    } catch (err) {
      /* 游戏页没有导播台，引擎失败就停在这一页 */
    }
    return;
  }
  if (!dyproIsRoom()) return;
  dyproEarly();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dyproBootWhenRoom);
  else dyproBootWhenRoom();
}

dyproStart();
