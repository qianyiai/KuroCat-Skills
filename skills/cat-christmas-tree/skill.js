/* 猫咪圣诞树（KCS-CAT-XMAS-TREE）— 纯本地离线技能 */
(function () {
  "use strict";

  var STORE_KEY = "xmas-lights-on";
  var DEFAULT_ON = true;

  /* 彩灯位置（相对树图的百分比），颜色轮转后逐颗错峰闪 */
  var BULB_ROWS = [
    [20, [46, 54]],
    [27, [42, 50, 58]],
    [34, [38, 46, 54, 62]],
    [42, [35, 43, 51, 59, 67]],
    [50, [31, 39, 47, 55, 63, 71]],
    [58, [28, 36, 44, 52, 60, 68, 76]],
    [66, [25, 33, 41, 49, 57, 65, 73, 81]],
    [74, [26, 36, 46, 56, 66, 76]],
    [80, [32, 42, 52, 62, 72]]
  ];
  var BULB_COLORS = ["#ffd166", "#ff8a8a", "#7fe3d1", "#b39bff", "#ffb3d9"];

  var sceneEl = document.getElementById("scene");
  var catFrame = document.getElementById("catFrame");
  var catImg = document.getElementById("catImg");
  var treeButton = document.getElementById("treeButton");
  var bulbsEl = document.getElementById("bulbs");
  var winDrag = document.getElementById("winDrag");
  var winClose = document.getElementById("winClose");

  var lightsOn = DEFAULT_ON;
  var catFallbackEl = null;
  var catTimer = null;

  function api() {
    return window.KuroSkill || null;
  }

  function safeCall(fn) {
    try {
      return fn();
    } catch (err) {
      return undefined;
    }
  }

  /* ---------- 彩灯点位 ---------- */
  function buildBulbs() {
    if (!bulbsEl) return;
    var index = 0;
    for (var r = 0; r < BULB_ROWS.length; r++) {
      var row = BULB_ROWS[r];
      var top = row[0];
      var xs = row[1];
      for (var i = 0; i < xs.length; i++) {
        var dot = document.createElement("span");
        dot.className = "bulb";
        dot.style.left = xs[i] + "%";
        dot.style.top = top + "%";
        dot.style.setProperty("--c", BULB_COLORS[index % BULB_COLORS.length]);
        dot.style.animationDelay = ((index * 0.37) % 3.6).toFixed(2) + "s";
        bulbsEl.appendChild(dot);
        index++;
      }
    }
  }

  /* ---------- 灯态渲染：只有彩灯熄灭，树与雪夜不变 ---------- */
  function renderLights() {
    if (sceneEl) sceneEl.classList.toggle("lights-off", !lightsOn);
    if (treeButton) treeButton.setAttribute("aria-pressed", lightsOn ? "true" : "false");
  }

  /* ---------- 桌面联动：猫头顶气泡 ---------- */
  function bubbleFeedback(isOn) {
    var skill = api();
    if (!skill || !skill.bubble || typeof skill.bubble.show !== "function") return;
    safeCall(function () {
      var res = skill.bubble.show({
        title: isOn ? "灯亮啦 🎄" : "晚安，灯关了 🌙",
        sub: isOn ? "你点了圣诞树，彩灯全亮" : "你点了圣诞树，彩灯熄灭",
        icon: isOn ? "🎄" : "🌙",
        accent: isOn ? "amber" : "violet",
        ttlMs: 3200
      });
      if (res && typeof res.catch === "function") res.catch(function () {});
    });
  }

  /* ---------- 桌面联动：贴猫 Skill Dock ---------- */
  function dockFeedback() {
    var skill = api();
    if (!skill || !skill.dock || typeof skill.dock.set !== "function") return;
    safeCall(function () {
      var res = skill.dock.set({
        value: lightsOn ? "ON" : "OFF",
        unit: "🎄",
        badge: lightsOn ? "💡" : "🌙",
        tooltip: lightsOn ? "圣诞树彩灯开着" : "圣诞树彩灯关着",
        accent: lightsOn ? "amber" : "violet"
      });
      if (res && typeof res.catch === "function") res.catch(function () {});
    });
  }

  /* ---------- 本地隔离存储 ---------- */
  function readLightsState() {
    var skill = api();
    if (!skill || !skill.storage || typeof skill.storage.get !== "function") {
      return Promise.resolve(DEFAULT_ON);
    }
    return Promise.resolve(safeCall(function () {
      return skill.storage.get(STORE_KEY);
    }))
      .then(function (saved) {
        if (typeof saved === "boolean") return saved;
        if (saved && typeof saved === "object" && typeof saved.on === "boolean") return saved.on;
        return DEFAULT_ON;
      })
      .catch(function () {
        return DEFAULT_ON;
      });
  }

  function writeLightsState() {
    var skill = api();
    if (!skill || !skill.storage || typeof skill.storage.set !== "function") return;
    safeCall(function () {
      var res = skill.storage.set(STORE_KEY, { on: lightsOn });
      if (res && typeof res.catch === "function") res.catch(function () {});
    });
  }

  /* ---------- 切换 ---------- */
  function toggleLights() {
    lightsOn = !lightsOn;
    renderLights();
    writeLightsState();
    bubbleFeedback(lightsOn);
    dockFeedback();
  }

  /* ---------- 猫咪透明抓拍 ---------- */
  function showCatFallback(text) {
    if (catImg) catImg.hidden = true;
    if (!catFrame) return;
    if (!catFallbackEl) {
      catFallbackEl = document.createElement("div");
      catFallbackEl.className = "cat-fallback";
      catFrame.appendChild(catFallbackEl);
    }
    catFallbackEl.textContent = text;
  }

  function loadCatSnapshot() {
    var skill = api();
    if (!skill || !skill.pet || typeof skill.pet.captureSnapshot !== "function") {
      showCatFallback("这个版本还不支持抓拍猫咪，圣诞树先替你亮着 🎄");
      return Promise.resolve();
    }
    return Promise.resolve(safeCall(function () {
      return skill.pet.captureSnapshot({ pose: "current", width: 320, height: 400 });
    }))
      .then(function (res) {
        var url = "";
        if (typeof res === "string") {
          url = res;
        } else if (res && typeof res.dataUrl === "string") {
          url = res.dataUrl;
        }
        if (!url) {
          showCatFallback("没抓到猫咪画面，圣诞树先替你亮着 🎄");
          return;
        }
        if (catImg) {
          catImg.onerror = function () {
            showCatFallback("猫咪图片加载失败，圣诞树还在 🎄");
          };
          catImg.src = url;
          catImg.hidden = false;
        }
        if (catFallbackEl) catFallbackEl.remove();
        catFallbackEl = null;
      })
      .catch(function () {
        showCatFallback("抓拍猫咪需要一次授权，没给也没关系，树照常亮 🎄");
      });
  }

  /* ---------- 无边框模式（预留）----------
     客户端支持 window.frameless / supportsFrameless 时，
     隐藏系统标题栏并改用自绘的拖拽条 + 关闭按钮；不支持时这段完全不生效。 */
  function setupFrameless() {
    var skill = api();
    var win = skill && skill.window;
    var supported = !!(win && (win.frameless === true || win.supportsFrameless === true));
    if (!supported) return;

    document.body.classList.add("is-frameless");

    if (winDrag && typeof win.startDrag === "function") {
      winDrag.addEventListener("mousedown", function () {
        safeCall(function () {
          return win.startDrag();
        });
      });
    }

    if (winClose && typeof win.close === "function") {
      winClose.addEventListener("click", function () {
        safeCall(function () {
          return win.close();
        });
      });
    } else if (winClose) {
      winClose.hidden = true;
    }
  }

  /* ---------- 初始化 ---------- */
  function bindEvents() {
    if (treeButton) {
      treeButton.addEventListener("click", toggleLights);
    }
  }

  function boot() {
    buildBulbs();
    renderLights();
    setupFrameless();
    bindEvents();

    readLightsState().then(function (saved) {
      lightsOn = saved;
      renderLights();
      dockFeedback();
    });

    loadCatSnapshot();

    /* 猫会走动换姿势，每分钟补拍一次；窗口隐藏时浏览器会自动降频 */
    catTimer = setInterval(loadCatSnapshot, 60000);
    window.addEventListener("pagehide", function () {
      if (catTimer) {
        clearInterval(catTimer);
        catTimer = null;
      }
    });
  }

  function start() {
    var skill = api();
    if (skill && typeof skill.ready === "function") {
      Promise.resolve(safeCall(function () {
        return skill.ready();
      }))
        .then(boot)
        .catch(boot);
      return;
    }
    boot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
