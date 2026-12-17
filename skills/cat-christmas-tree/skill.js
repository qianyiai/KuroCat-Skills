/* 猫咪圣诞树（KCS-CAT-XMAS-TREE）— 纯本地离线技能 */
(function () {
  "use strict";

  var STORE_KEY = "xmas-lights-on";
  var DEFAULT_ON = true;

  var sceneEl = document.getElementById("scene");
  var catFrame = document.getElementById("catFrame");
  var catImg = document.getElementById("catImg");
  var catNameEl = document.getElementById("catName");
  var treeButton = document.getElementById("treeButton");
  var toggleBtn = document.getElementById("toggleBtn");
  var toggleIcon = document.getElementById("toggleIcon");
  var toggleLabel = document.getElementById("toggleLabel");
  var hintEl = document.getElementById("hint");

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

  /* ---------- 灯态渲染 ---------- */
  function renderLights() {
    if (sceneEl) sceneEl.classList.toggle("lights-off", !lightsOn);
    if (treeButton) treeButton.setAttribute("aria-pressed", lightsOn ? "true" : "false");
    if (toggleIcon) toggleIcon.textContent = lightsOn ? "💡" : "🌙";
    if (toggleLabel) toggleLabel.textContent = lightsOn ? "关灯" : "开灯";
    if (hintEl) hintEl.textContent = lightsOn ? "点树或按钮切换彩灯" : "彩灯已熄灭，点一下再点亮";
  }

  /* ---------- 桌面联动：猫头顶气泡 ---------- */
  function bubbleFeedback(isOn, byTree) {
    var skill = api();
    if (!skill || !skill.bubble || typeof skill.bubble.show !== "function") return;
    var title = isOn ? "灯亮啦 🎄" : "晚安，灯关了 🌙";
    var sub;
    if (byTree) {
      sub = isOn ? "你点了圣诞树，彩灯全亮" : "你点了圣诞树，彩灯熄灭";
    } else {
      sub = isOn ? "圣诞树又亮起来了" : "圣诞树进入休息模式";
    }
    safeCall(function () {
      var res = skill.bubble.show({
        title: title,
        sub: sub,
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
  function setLights(next, byTree) {
    lightsOn = !!next;
    renderLights();
    writeLightsState();
    bubbleFeedback(lightsOn, byTree);
    dockFeedback();
  }

  function toggleLights(byTree) {
    setLights(!lightsOn, byTree);
  }

  /* ---------- 猫咪名字 ---------- */
  function loadCatMeta() {
    var skill = api();
    if (!skill || !skill.pet || typeof skill.pet.getMeta !== "function") {
      return Promise.resolve(null);
    }
    return Promise.resolve(safeCall(function () {
      return skill.pet.getMeta();
    }))
      .then(function (meta) {
        if (meta && typeof meta.name === "string" && meta.name.trim()) {
          if (catNameEl) {
            catNameEl.textContent = "🐾 " + meta.name.trim();
            catNameEl.classList.add("is-on");
          }
        }
        return meta;
      })
      .catch(function () {
        return null;
      });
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

  /* ---------- 初始化 ---------- */
  function bindEvents() {
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        toggleLights(false);
      });
    }
    if (treeButton) {
      treeButton.addEventListener("click", function () {
        toggleLights(true);
      });
    }
  }

  function boot() {
    renderLights();
    bindEvents();

    readLightsState().then(function (saved) {
      lightsOn = saved;
      renderLights();
      dockFeedback();
    });

    loadCatMeta();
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
