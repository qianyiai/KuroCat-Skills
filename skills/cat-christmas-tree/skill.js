/* 猫咪圣诞树（KCS-CAT-XMAS-TREE）— 纯本地离线技能 */
(function () {
  "use strict";

  var STORE_KEY = "xmas-lights-on";
  var GIFT_KEY = "xmas-gift-state";
  var DEFAULT_ON = true;

  /* 关灯后满 1 分钟产出一个礼物，开灯才能领取 */
  var GIFT_PERIOD_MS = 60000;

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

  /* 稀有度：权重之和为 100 */
  var RARITIES = [
    { key: "common", label: "普通", weight: 50 },
    { key: "rare", label: "稀有", weight: 28 },
    { key: "epic", label: "史诗", weight: 16 },
    { key: "legendary", label: "传说", weight: 6 }
  ];

  /* 礼物池：苹果、苹果手机、电脑、手表、耳环…… */
  var GIFTS = {
    common: [
      { id: "apple", name: "红苹果", icon: "🍎" },
      { id: "orange", name: "砂糖橘", icon: "🍊" },
      { id: "sock", name: "毛线袜", icon: "🧦" },
      { id: "gingerbread", name: "姜饼人", icon: "🍪" },
      { id: "pinecone", name: "松果", icon: "🌰" }
    ],
    rare: [
      { id: "scarf", name: "手织围巾", icon: "🧣" },
      { id: "watch", name: "腕表", icon: "⌚" },
      { id: "earring", name: "水晶耳环", icon: "💎" },
      { id: "cocoa", name: "热可可", icon: "☕" }
    ],
    epic: [
      { id: "phone", name: "苹果手机", icon: "📱" },
      { id: "headphone", name: "头戴耳机", icon: "🎧" },
      { id: "camera", name: "拍立得", icon: "📷" },
      { id: "candle", name: "香薰蜡烛", icon: "🕯️" }
    ],
    legendary: [
      { id: "laptop", name: "笔记本电脑", icon: "💻" },
      { id: "crown", name: "小皇冠", icon: "👑" },
      { id: "goldapple", name: "金苹果", icon: "🍏" }
    ]
  };

  var sceneEl = document.getElementById("scene");
  var catFrame = document.getElementById("catFrame");
  var catImg = document.getElementById("catImg");
  var treeButton = document.getElementById("treeButton");
  var bulbsEl = document.getElementById("bulbs");
  var winDrag = document.getElementById("winDrag");
  var winClose = document.getElementById("winClose");

  var giftPanel = document.getElementById("giftPanel");
  var giftSpot = document.getElementById("giftSpot");
  var giftSprite = document.getElementById("giftSprite");
  var giftSpriteIco = document.getElementById("giftSpriteIco");
  var giftDetail = document.getElementById("giftDetail");
  var giftDetailName = document.getElementById("giftDetailName");
  var giftDetailRarity = document.getElementById("giftDetailRarity");
  var giftIco = document.getElementById("giftIco");
  var giftTitle = document.getElementById("giftTitle");
  var giftDesc = document.getElementById("giftDesc");
  var giftRarity = document.getElementById("giftRarity");
  var giftChoice = document.getElementById("giftChoice");
  var optOldIco = document.getElementById("optOldIco");
  var optOldName = document.getElementById("optOldName");
  var optOldRarity = document.getElementById("optOldRarity");
  var optNewIco = document.getElementById("optNewIco");
  var optNewName = document.getElementById("optNewName");
  var optNewRarity = document.getElementById("optNewRarity");
  var giftKeep = document.getElementById("giftKeep");
  var giftSwap = document.getElementById("giftSwap");

  var lightsOn = DEFAULT_ON;
  var catFallbackEl = null;
  var catTimer = null;
  var giftTimer = null;
  var detailOpen = false;

  /* 礼物状态：current 树下已有的，pending 关灯期间新产出待领取的 */
  var giftState = { current: null, pending: null, darkMs: 0, offAt: 0 };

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
        sub: isOn ? "你点了圣诞树，彩灯全亮" : "关灯后我悄悄给你准备礼物",
        icon: isOn ? "🎄" : "🌙",
        accent: isOn ? "amber" : "violet",
        ttlMs: 3200
      });
      if (res && typeof res.catch === "function") res.catch(function () {});
    });
  }

  function bubbleGift(giftId) {
    var gift = giftById(giftId);
    if (!gift) return;
    var skill = api();
    if (!skill || !skill.bubble || typeof skill.bubble.show !== "function") return;
    safeCall(function () {
      var res = skill.bubble.show({
        title: "收到礼物 " + gift.icon,
        sub: gift.name + " · " + rarityLabel(gift.rarity),
        icon: gift.icon,
        accent: gift.rarity === "legendary" || gift.rarity === "epic" ? "amber" : "violet",
        ttlMs: 3600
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

  function readGiftState() {
    var skill = api();
    if (!skill || !skill.storage || typeof skill.storage.get !== "function") {
      return Promise.resolve(null);
    }
    return Promise.resolve(safeCall(function () {
      return skill.storage.get(GIFT_KEY);
    }))
      .then(function (saved) {
        if (!saved || typeof saved !== "object") return null;
        return {
          current: giftById(saved.current) ? saved.current : null,
          pending: giftById(saved.pending) ? saved.pending : null,
          darkMs: typeof saved.darkMs === "number" && saved.darkMs >= 0 ? saved.darkMs : 0,
          offAt: typeof saved.offAt === "number" && saved.offAt > 0 ? saved.offAt : 0
        };
      })
      .catch(function () {
        return null;
      });
  }

  function writeGiftState() {
    var skill = api();
    if (!skill || !skill.storage || typeof skill.storage.set !== "function") return;
    safeCall(function () {
      var res = skill.storage.set(GIFT_KEY, {
        current: giftState.current,
        pending: giftState.pending,
        darkMs: giftState.darkMs,
        offAt: giftState.offAt
      });
      if (res && typeof res.catch === "function") res.catch(function () {});
    });
  }

  /* ---------- 礼物：掉落与查询 ---------- */
  function rarityLabel(key) {
    for (var i = 0; i < RARITIES.length; i++) {
      if (RARITIES[i].key === key) return RARITIES[i].label;
    }
    return "普通";
  }

  function giftById(id) {
    if (!id) return null;
    for (var i = 0; i < RARITIES.length; i++) {
      var key = RARITIES[i].key;
      var pool = GIFTS[key];
      for (var j = 0; j < pool.length; j++) {
        if (pool[j].id === id) {
          return { id: pool[j].id, name: pool[j].name, icon: pool[j].icon, rarity: key };
        }
      }
    }
    return null;
  }

  function rollRarity() {
    var total = 0;
    var i;
    for (i = 0; i < RARITIES.length; i++) total += RARITIES[i].weight;
    var roll = Math.random() * total;
    for (i = 0; i < RARITIES.length; i++) {
      if (roll < RARITIES[i].weight) return RARITIES[i].key;
      roll -= RARITIES[i].weight;
    }
    return "common";
  }

  function rollGift() {
    var rarity = rollRarity();
    var pool = GIFTS[rarity];
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  /* ---------- 礼物：关灯计时 ---------- */
  function darkElapsed() {
    if (lightsOn || !giftState.offAt) return giftState.darkMs;
    return giftState.darkMs + Math.max(0, Date.now() - giftState.offAt);
  }

  function formatMs(ms) {
    var total = Math.ceil(ms / 1000);
    var sec = total % 60;
    var min = Math.floor(total / 60);
    return (min < 10 ? "0" : "") + min + ":" + (sec < 10 ? "0" : "") + sec;
  }

  function tickGift() {
    if (lightsOn || giftState.pending) {
      renderGift();
      return;
    }
    if (darkElapsed() >= GIFT_PERIOD_MS) {
      giftState.pending = rollGift();
      giftState.darkMs = 0;
      giftState.offAt = 0;
      writeGiftState();
      renderGift(true);
      return;
    }
    renderGift();
  }

  /* ---------- 礼物：开灯领取 ---------- */
  function claimPending() {
    if (!giftState.pending) {
      renderGift();
      return;
    }
    if (!giftState.current) {
      giftState.current = giftState.pending;
      giftState.pending = null;
      giftState.darkMs = 0;
      giftState.offAt = 0;
      writeGiftState();
      bubbleGift(giftState.current);
      renderGift(true);
      return;
    }
    /* 已有礼物：留在面板里让用户二选一 */
    renderGift(true);
  }

  /* ---------- 礼物：渲染 ---------- */
  function setRarity(panel, rarity) {
    panel.setAttribute("data-rarity", rarity);
    if (giftRarity) giftRarity.textContent = rarityLabel(rarity);
  }

  /* 已获得的礼物缩成小图贴在树下，点它才展开详情 */
  function renderSprite(gift) {
    if (!giftSpot || !giftSprite) return;
    if (!gift) {
      detailOpen = false;
      giftSpot.hidden = true;
      if (giftDetail) giftDetail.hidden = true;
      return;
    }
    giftSpot.hidden = false;
    giftSpot.setAttribute("data-rarity", gift.rarity);
    if (giftSpriteIco) giftSpriteIco.textContent = gift.icon;
    giftSprite.setAttribute("title", gift.name + " · " + rarityLabel(gift.rarity));
    if (giftDetailName) giftDetailName.textContent = gift.name;
    if (giftDetailRarity) giftDetailRarity.textContent = rarityLabel(gift.rarity);
    if (giftDetail) giftDetail.hidden = !detailOpen;
  }

  function renderGift(pop) {
    if (!giftPanel) return;

    var showSprite = lightsOn && giftState.current && !giftState.pending;
    renderSprite(showSprite ? giftById(giftState.current) : null);

    if (pop) {
      giftPanel.classList.add("is-pop");
      setTimeout(function () {
        if (giftPanel) giftPanel.classList.remove("is-pop");
      }, 900);
    }

    if (lightsOn && giftState.pending && giftState.current) {
      renderChoice();
      return;
    }

    if (lightsOn && giftState.current) {
      /* 常驻横幅不再显示，礼物交给树下的小图 */
      giftPanel.hidden = true;
      return;
    }

    if (lightsOn) {
      giftPanel.hidden = true;
      return;
    }

    giftPanel.hidden = false;
    if (giftChoice) giftChoice.hidden = true;

    if (giftState.pending) {
      var pending = giftById(giftState.pending);
      giftPanel.setAttribute("data-mode", "ready");
      giftPanel.style.setProperty("--gift-progress", "100%");
      if (giftIco) giftIco.textContent = pending ? pending.icon : "🎁";
      if (giftTitle) giftTitle.textContent = "礼物已备好";
      if (giftDesc) giftDesc.textContent = "开灯才能拆开";
      setRarity(giftPanel, pending ? pending.rarity : "common");
      return;
    }

    var elapsed = Math.min(darkElapsed(), GIFT_PERIOD_MS);
    giftPanel.setAttribute("data-mode", "counting");
    giftPanel.style.setProperty("--gift-progress", ((elapsed / GIFT_PERIOD_MS) * 100).toFixed(1) + "%");
    if (giftIco) giftIco.textContent = "🎁";
    if (giftTitle) giftTitle.textContent = "关灯准备礼物";
    if (giftDesc) giftDesc.textContent = "还需 " + formatMs(GIFT_PERIOD_MS - elapsed);
    setRarity(giftPanel, "common");
    if (giftRarity) giftRarity.textContent = "计时中";
  }

  function renderChoice() {
    var oldGift = giftById(giftState.current);
    var newGift = giftById(giftState.pending);
    if (!oldGift || !newGift) {
      renderGift();
      return;
    }
    giftPanel.hidden = false;
    giftPanel.setAttribute("data-mode", "choice");
    if (giftChoice) giftChoice.hidden = false;
    if (giftIco) giftIco.textContent = "🎁";
    if (giftTitle) giftTitle.textContent = "又有新礼物了";
    if (giftDesc) giftDesc.textContent = "只能留一个，选吧";
    setRarity(giftPanel, newGift.rarity);

    if (optOldIco) optOldIco.textContent = oldGift.icon;
    if (optOldName) optOldName.textContent = oldGift.name;
    if (optOldRarity) optOldRarity.textContent = rarityLabel(oldGift.rarity);
    if (optNewIco) optNewIco.textContent = newGift.icon;
    if (optNewName) optNewName.textContent = newGift.name;
    if (optNewRarity) optNewRarity.textContent = rarityLabel(newGift.rarity);
  }

  /* ---------- 切换灯 ---------- */
  function toggleLights() {
    if (lightsOn) {
      /* 关灯：从现在开始计时，之前没攒够的进度保留 */
      giftState.offAt = Date.now();
      lightsOn = false;
    } else {
      /* 开灯：结算已累计时间，准备领取 */
      giftState.darkMs = Math.min(darkElapsed(), GIFT_PERIOD_MS);
      giftState.offAt = 0;
      lightsOn = true;
    }
    renderLights();
    writeLightsState();
    bubbleFeedback(lightsOn);
    dockFeedback();
    if (lightsOn) claimPending();
    else renderGift();
  }

  function handleKeepOld() {
    giftState.pending = null;
    giftState.darkMs = 0;
    giftState.offAt = 0;
    writeGiftState();
    renderGift(true);
  }

  function handleSwapNew() {
    if (!giftState.pending) return;
    giftState.current = giftState.pending;
    giftState.pending = null;
    giftState.darkMs = 0;
    giftState.offAt = 0;
    writeGiftState();
    bubbleGift(giftState.current);
    renderGift(true);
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
    if (giftKeep) {
      giftKeep.addEventListener("click", handleKeepOld);
    }
    if (giftSwap) {
      giftSwap.addEventListener("click", handleSwapNew);
    }
    if (giftSprite) {
      giftSprite.addEventListener("click", function () {
        detailOpen = !detailOpen;
        renderGift();
      });
    }
  }

  function boot() {
    buildBulbs();
    renderLights();
    setupFrameless();
    bindEvents();

    readGiftState().then(function (saved) {
      if (saved) giftState = saved;
      return readLightsState();
    }).then(function (savedOn) {
      lightsOn = savedOn;
      renderLights();
      dockFeedback();
      /* 上次关灯还没领完：接着累计；已有待领取则原样展示 */
      if (!lightsOn && !giftState.pending && !giftState.offAt) {
        giftState.offAt = Date.now();
      }
      if (lightsOn) claimPending();
      else tickGift();
    }).catch(function () {
      renderGift();
    });

    loadCatSnapshot();

    /* 猫会走动换姿势，每分钟补拍一次；窗口隐藏时浏览器会自动降频 */
    catTimer = setInterval(loadCatSnapshot, 60000);
    giftTimer = setInterval(tickGift, 1000);
    window.addEventListener("pagehide", function () {
      if (catTimer) {
        clearInterval(catTimer);
        catTimer = null;
      }
      if (giftTimer) {
        clearInterval(giftTimer);
        giftTimer = null;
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
