dyproSection({
  id: "about",
  label: "关于",
  title: "关于",
  lead: "快捷键、配置备份与隐私边界说明。",
  html: [
    '<div class="dypro-brand-card">' + DYPRO_LOGO_BADGE + '<div><strong>DouyuPro</strong><span>@ZUOAJ · <a href="https://douyu.daosilin.com" target="_blank" rel="noreferrer">douyu.daosilin.com</a></span></div></div>',
    dyproSwitch("hotkeys", "启用全局快捷键（输入框内自动忽略）", true),
    '<div class="dypro-keys dypro-keys-grid">',
    '<div><kbd>Alt+P</kbd><span>开关面板</span></div>',
    '<div><kbd>Alt+B</kbd><span>老板键遮罩</span></div>',
    '<div><kbd>Alt+M</kbd><span>主画面静音</span></div>',
    '<div><kbd>Alt+C</kbd><span>影院模式</span></div>',
    '<div><kbd>Alt+S</kbd><span>纯净截图</span></div>',
    '<div><kbd>Esc</kbd><span>关墙/关面板</span></div>',
    "</div>",
    '<div class="dypro-field">配置管理<div class="dypro-seg dypro-grid-2"><button type="button" data-cfg-export>导出 JSON</button><button type="button" data-cfg-import>导入 JSON</button><button type="button" data-cfg-chip>重置按钮位置</button><button type="button" data-cfg-reset>恢复默认</button></div><input type="file" accept=".json,application/json" data-cfg-file hidden></div>',
    dyproFold("about-info", "隐私边界与版本说明", [
      '<div class="dypro-about">',
      "<p>只在你自己的浏览器里跑，不向第三方上报账号数据，也不引入外部字体；悬停 PRO 或打开「流水」页签时仅按房间号读取 13.xiebin.best 公开流水统计。</p>",
      "<p>明确不做：弹幕刷屏、抢红包/寻宝、直播录制下载、后台静默轮询签到。</p>",
      "<p>送礼、续牌、签到、钓鱼和禁言均作用于当前登录账号，送礼与续牌在发出前都会二次确认。</p>",
      "<p>斗鱼网页改版后，依赖页面按钮的自动画质/全屏可能局部失效。代码基于 DouyuEx（MIT）精简改写。</p>",
      "</div>"
    ].join(""), { meta: "MIT" })
  ].join(""),
  sync(page) {
    const sw = page.querySelector('[data-key="hotkeys"]');
    if (sw) sw.checked = !!dyproLoad().hotkeys.enabled;
  },
  bind(page) {
    const sw = page.querySelector('[data-key="hotkeys"]');
    if (sw) {
      sw.checked = !!dyproLoad().hotkeys.enabled;
      sw.addEventListener("change", () => {
        dyproLoad().hotkeys.enabled = sw.checked;
        dyproSave();
      });
    }
    const fileInput = page.querySelector("[data-cfg-file]");
    page.querySelector("[data-cfg-export]").addEventListener("click", () => {
      const blob = new Blob([dyproExportSettings()], { type: "application/json;charset=utf-8" });
      if (typeof dyproDownloadBlob === "function") {
        dyproDownloadBlob(blob, "douyupro-settings.json");
      }
      dyproToast("已导出配置 JSON", "success");
    });
    page.querySelector("[data-cfg-import]").addEventListener("click", () => {
      fileInput.value = "";
      fileInput.click();
    });
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          dyproImportSettings(String(reader.result || ""));
          dyproRefreshUI();
          dyproToast("配置导入成功并已应用", "success");
        } catch (err) {
          dyproToast("导入失败：" + ((err && err.message) || "JSON 格式不对"), "error");
        }
      };
      reader.readAsText(file);
    });
    page.querySelector("[data-cfg-chip]").addEventListener("click", () => {
      dyproResetChipPosition();
      dyproToast("PRO 按钮已回到默认位置", "info");
    });
    page.querySelector("[data-cfg-reset]").addEventListener("click", () => {
      if (!window.confirm("确定恢复全部默认设置？（收藏与常用语也会清空）")) return;
      dyproResetSettings();
      dyproRefreshUI();
      dyproToast("已恢复全部默认设置", "success");
    });
  }
});
