/*!
 * 实时手速仪表盘 (live-typing-speed) · KCS-LIVE-SPEED
 * KuroCat Skill API v2 · MIT License · Author: 温小水
 *
 * 纯本地离线运行：仅读取宿主脱敏后的实时数字聚合
 * （cpm / keysLast10s / keysLast60s / activeSessionSecs / idleSecs），
 * 绝不接触任何按键字符与窗口内容，零网络请求、零外链资源。
 */
(function () {
  'use strict';

  /* ================= 常量与配置 ================= */

  var GAUGE_MAX = 480;          // 表盘量程（键/分）
  var SAMPLE_COUNT = 60;        // 火花线采样数（每秒 1 个）
  var RECORD_MIN_CPM = 30;      // 低于该速度不触发破纪录庆祝，避免噪音
  var RECORD_BUBBLE_GAP = 90000;// 两条破纪录气泡的最小间隔
  var IDLE_DOZE_SECS = 120;     // 发呆超过该秒数进入「打盹」状态
  var WAKE_REACT_GAP = 600000;  // 「睡醒」动作最小间隔
  var BOOK_KEY = 'live-speed';
  var BOOK_MAX_DAYS = 400;      // 峰值账本最多保留天数（远小于 512 KB 上限）

  // 五档速度：静卧 / 慢步 / 小跑 / 疾驰 / 火箭
  var TIERS = [
    { min: 1,   zh: '慢步', en: 'Stroll', accent: 'sky',    color: '#4aa3df' },
    { min: 60,  zh: '小跑', en: 'Trot',   accent: 'lime',   color: '#58b368' },
    { min: 150, zh: '疾驰', en: 'Sprint', accent: 'amber',  color: '#f2a541' },
    { min: 300, zh: '火箭', en: 'Rocket', accent: 'violet', color: '#8b5cf6' }
  ];
  var TIER_REST = { zh: '静卧中', en: 'Dozing', accent: 'sky', color: '#9aa5b1' };

  var QUOTES_ZH = [
    '键盘越敲越热，猫咪越看越困。',
    '手速是练出来的，猫是撸出来的。',
    '今天，也是指尖生风的一天。',
    '猫咪不懂代码，但懂你敲得多认真。',
    '慢一点没关系，猫在等你。'
  ];
  var QUOTES_EN = [
    'The keyboard heats up, the cat dozes off.',
    'Speed is practice; purrs are affection.',
    'Another day of wind under your fingertips.',
    'The cat knows nothing of code, only of you.',
    'Slow is fine. Your cat is waiting.'
  ];

  var TEXT = {
    zh: {
      title: '实时手速仪表盘',
      unit: '键 / 分',
      unitShort: '键/分',
      k10: '近 10 秒',
      k60: '近 60 秒',
      active: '连续活跃',
      idle: '今日空闲',
      mins: '分钟',
      minsShort: '分',
      stats: '统计',
      tabDay: '今日', tabWeek: '本周', tabMonth: '本月', tabYear: '今年',
      sActive: '活跃天数', sPeak: '峰值', sAvg: '平均峰值', sIdle: '累计空闲',
      days: '天', avgOf: '均值',
      tabMainLive: '实时', tabMainStats: '统计',
      cfgTitle: '空闲计时规则', workOn: '仅工作时间计空闲',
      lblWs: '工作开始', lblWe: '工作结束', lblBs: '午休开始', lblBe: '午休结束',
      cfgNote: '关闭后全天计入空闲；工作 / 午休时间只影响空闲统计，不影响手速。',
      peak: '今日峰值',
      best: '历史峰值',
      keys: '今日按键',
      clicks: '今日点击',
      dockOn: 'Dock 开',
      dockOff: 'Dock 关',
      copy: '复制战绩卡',
      save: '保存 PNG',
      copied: '已复制战绩卡到剪贴板',
      saved: '已保存 PNG 战绩卡',
      fail: '导出失败，请重试',
      needHost: '未连接宿主：请在 KuroCat 桌宠中打开本技能',
      offline: '未连接宿主',
      live: '手速监测中',
      dozing: '打盹中 😴',
      connecting: '连接中…',
      lookAction: '看仪表盘',
      recordTitle: '⚡ 新纪录 {n} 键/分',
      bestTitle: '🏆 历史新高 {n} 键/分',
      recordSub: '{cat}见证了你飞快的手速',
      recordSubNoCat: '手速又快了一点',
      dockTip: '实时 {v} 键/分 · 今日峰值 {p}',
      cardTitle: '实时手速 · 今日战绩',
      cardPeak: '今日峰值',
      cardActive: '连续活跃',
      cardFooter: 'KCS-LIVE-SPEED · 实时手速仪表盘 · by 温小水 · KuroCat',
      noData: '在 KuroCat 桌宠中打开后开始监测'
    },
    en: {
      title: 'Live Typing Speedometer',
      unit: 'CPM',
      unitShort: 'cpm',
      k10: 'Last 10s',
      k60: 'Last 60s',
      active: 'Active for',
      idle: 'Idle Today',
      mins: 'min',
      minsShort: 'm',
      stats: 'Stats',
      tabDay: 'Today', tabWeek: 'Week', tabMonth: 'Month', tabYear: 'Year',
      sActive: 'Active Days', sPeak: 'Peak', sAvg: 'Avg Peak', sIdle: 'Idle Total',
      days: 'd', avgOf: 'avg',
      tabMainLive: 'Live', tabMainStats: 'Stats',
      cfgTitle: 'Idle Counting Rule', workOn: 'Count idle in work hours only',
      lblWs: 'Work start', lblWe: 'Work end', lblBs: 'Break start', lblBe: 'Break end',
      cfgNote: 'When off, idle counts all day. Work / break times only affect idle stats, not speed.',
      peak: "Today's Peak",
      best: 'All-time Peak',
      keys: 'Keys Today',
      clicks: 'Clicks Today',
      dockOn: 'Dock On',
      dockOff: 'Dock Off',
      copy: 'Copy Card',
      save: 'Save PNG',
      copied: 'Speed card copied to clipboard',
      saved: 'Speed card saved as PNG',
      fail: 'Export failed, please retry',
      needHost: 'Host not connected: open this skill inside KuroCat',
      offline: 'Host not connected',
      live: 'Monitoring',
      dozing: 'Dozing 😴',
      connecting: 'Connecting…',
      lookAction: 'Open Gauge',
      recordTitle: '⚡ New record {n} CPM',
      bestTitle: '🏆 All-time high {n} CPM',
      recordSub: '{cat} saw how fast you are',
      recordSubNoCat: 'A little faster again',
      dockTip: 'Live {v} CPM · peak today {p}',
      cardTitle: 'Live Typing Speed · Today',
      cardPeak: "Today's Peak",
      cardActive: 'Active for',
      cardFooter: 'KCS-LIVE-SPEED · Live Typing Speedometer · by 温小水 · KuroCat',
      noData: 'Open inside KuroCat to start monitoring'
    }
  };

  /* ================= 运行状态 ================= */

  var api = function () { return window.KuroSkill || null; };

  var state = {
    ready: false,
    lang: 'zh',
    catName: '',
    catSnap: '',
    cpm: 0,
    keys10: 0,
    keys60: 0,
    activeSecs: 0,
    idleSecs: 0,
    peakToday: 0,
    peakDate: '',
    best: { cpm: 0, date: '' },
    today: { totalKeys: 0, totalClicks: 0, idleSecs: 0 },
    samples: [],
    needle: 0,            // 表盘指针当前角度对应的平滑值
    dockOn: true,
    dockCleared: false,
    lastDockKey: '',
    lastRecordBubbleAt: 0,
    wasDozing: false,
    lastWakeReactAt: 0,
    tickCount: 0,
    bookDirty: false,
    quoteIdx: 0,
    theme: 'system',
    statsTab: 'day',
    mainTab: 'live',
    cfg: { workOn: true, ws: '09:00', we: '17:30', bs: '11:30', be: '13:30' }
  };

  // 账本 v2：days 每天存 { p: 峰值CPM, i: 空闲秒数 }；v1 的纯数字按 { p: 值, i: 0 } 兼容迁移
  var book = { v: 2, days: {}, best: { cpm: 0, date: '' }, dockOn: true, theme: 'system',
    cfg: { workOn: true, ws: '09:00', we: '17:30', bs: '11:30', be: '13:30' } };

  // Canvas 配色（表盘轨道 / 刻度 / 指针 / 火花线基线）；导出卡恒用浅色
  var INK = {
    light: { track: '#efe6d6', tick: '#cfc4b0', needle: '#3b3b46', sparkBase: '#e8dfcf', label: '#3b3b46', muted: '#a49b8d', barEmpty: 'rgba(207, 196, 176, 0.35)' },
    dark: { track: '#3a352e', tick: '#57503f', needle: '#ece7de', sparkBase: '#3a352e', label: '#ece7de', muted: '#837a6a', barEmpty: 'rgba(87, 80, 63, 0.5)' }
  };

  /* ================= 主题 ================= */

  function effectiveTheme() {
    var th = state.theme;
    if (th !== 'light' && th !== 'dark') {
      th = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    return th;
  }

  function applyTheme() {
    document.body.setAttribute('data-theme', effectiveTheme());
    var dots = document.querySelectorAll('.theme-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('active', dots[i].getAttribute('data-theme-pick') === state.theme);
    }
  }

  /* ================= 工作时间判定 ================= */

  // 'HH:MM' -> 当日分钟数；非法输入返回 -1
  function hmToMin(s) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    if (!m) return -1;
    var v = Number(m[1]) * 60 + Number(m[2]);
    return v >= 0 && v <= 1440 ? v : -1;
  }

  // 当前时刻是否属于「工作时间内且不在午休」；关闭开关则视为全天（不影响手速，仅约束空闲计时）
  function inWorkTime(now) {
    if (!state.cfg.workOn) return true;
    var d = now || new Date();
    var cur = d.getHours() * 60 + d.getMinutes();
    var ws = hmToMin(state.cfg.ws);
    var we = hmToMin(state.cfg.we);
    var bs = hmToMin(state.cfg.bs);
    var be = hmToMin(state.cfg.be);
    if (ws < 0 || we < 0 || ws >= we) return true; // 工作时段无效则不限制
    if (cur < ws || cur >= we) return false;
    if (bs >= 0 && be >= 0 && bs < be && cur >= bs && cur < be) return false; // 午休扣除
    return true;
  }

  function syncCfgInputs() {
    var chk = $('chk-work-on');
    if (chk) chk.checked = !!state.cfg.workOn;
    var map = { ws: 'inp-ws', we: 'inp-we', bs: 'inp-bs', be: 'inp-be' };
    for (var k in map) {
      var el = $(map[k]);
      if (el) el.value = state.cfg[k];
    }
  }

  /* ================= 工具函数 ================= */

  function $(id) { return document.getElementById(id); }

  function t(key) { return TEXT[state.lang][key]; }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function fmt(n) {
    var s = String(Math.round(n));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function fmtDuration(secs) {
    var m = Math.floor(secs / 60);
    if (m < 60) return m + ' ' + t('mins');
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' ' + t('mins');
  }

  // 紧凑格式：五列统计格内使用（不足 1 分钟按秒显示，如 45 s / 2h35）
  function fmtShort(secs) {
    if (secs < 60) return Math.floor(secs) + ' s';
    var m = Math.floor(secs / 60);
    if (m < 60) return m + ' ' + t('minsShort');
    return Math.floor(m / 60) + 'h' + (m % 60);
  }

  function tierOf(cpm) {
    var cur = TIER_REST;
    for (var i = 0; i < TIERS.length; i++) {
      if (cpm >= TIERS[i].min) cur = TIERS[i];
    }
    return cpm <= 0 ? TIER_REST : cur;
  }

  function nextTierMin(cpm) {
    for (var i = 0; i < TIERS.length; i++) {
      if (cpm < TIERS[i].min) return TIERS[i].min;
    }
    return GAUGE_MAX;
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function showToast(msg, isError) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('error', !!isError);
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  /* ================= 隔离存储（峰值账本） ================= */

  function loadBook() {
    var k = api();
    if (!k || !k.storage) return Promise.resolve();
    return k.storage.get(BOOK_KEY).then(function (data) {
      if (data && typeof data === 'object') {
        var days = {};
        if (data.days && typeof data.days === 'object') {
          for (var key in data.days) {
            var v = data.days[key];
            if (typeof v === 'number') {
              days[key] = { p: v, i: 0 }; // v1 纯数字旧格式
            } else if (v && typeof v === 'object') {
              days[key] = { p: Number(v.p) || 0, i: Number(v.i) || 0 };
            }
          }
        }
        book = {
          v: 2,
          days: days,
          best: (data.best && typeof data.best.cpm === 'number') ? data.best : { cpm: 0, date: '' },
          dockOn: data.dockOn !== false,
          theme: (data.theme === 'light' || data.theme === 'dark' || data.theme === 'system') ? data.theme : 'system',
          cfg: normalizeCfg(data.cfg)
        };
      }
      state.dockOn = book.dockOn;
      state.theme = book.theme || 'system';
      state.cfg = book.cfg || normalizeCfg(null);
      state.best = book.best;
      state.peakDate = todayStr();
      var entry = ensureDay(state.peakDate);
      state.peakToday = entry.p;
      state.today.idleSecs = entry.i;
      syncDockBtn();
    }).catch(function () {});
  }

  // 取当日账本条目，不存在则初始化
  function ensureDay(date) {
    if (!book.days[date] || typeof book.days[date] !== 'object') {
      book.days[date] = { p: 0, i: 0 };
    }
    return book.days[date];
  }

  // 工时配置规范化：非法值回落默认
  function normalizeCfg(raw) {
    var def = { workOn: true, ws: '09:00', we: '17:30', bs: '11:30', be: '13:30' };
    if (!raw || typeof raw !== 'object') return def;
    var isTime = function (s) { return /^([01]?\d|2[0-3]):[0-5]\d$/.test(String(s || '')); };
    return {
      workOn: raw.workOn !== false,
      ws: isTime(raw.ws) ? raw.ws : def.ws,
      we: isTime(raw.we) ? raw.we : def.we,
      bs: isTime(raw.bs) ? raw.bs : def.bs,
      be: isTime(raw.be) ? raw.be : def.be
    };
  }

  function saveBook() {
    var k = api();
    if (!k || !k.storage) return;
    state.bookDirty = false;
    book.dockOn = state.dockOn;
    book.best = state.best;
    k.storage.set(BOOK_KEY, book).then(function () {}).catch(function () {});
  }

  function markBookDirty() { state.bookDirty = true; }

  // 每 10 秒统一落盘一次，减少写入次数
  function saveBookTick() {
    if (!state.bookDirty) return;
    state.bookDirty = false;
    saveBook();
  }

  function pruneBook() {
    var keys = Object.keys(book.days);
    if (keys.length <= BOOK_MAX_DAYS) return;
    keys.sort();
    while (keys.length > BOOK_MAX_DAYS) {
      delete book.days[keys.shift()];
    }
    markBookDirty();
  }

  /* ================= 表盘绘制 ================= */

  function setupCanvas(cv, cssW, cssH) {
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(cssH * dpr);
    cv.style.width = cssW + 'px';
    cv.style.height = cssH + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  var gaugeCtx = null;
  var GAUGE_W = 300;
  var GAUGE_H = 230;

  // 在指定上下文绘制弧形表盘（窗口与导出卡共用）
  // 角度约定：160°（左下）经 270°（正上方）扫到 380°≡20°（右下），
  // 开口留在底部，数字读数放在开口区内，指针全程不经过文字。
  function drawGauge(ctx, cx, cy, r, value, color, lineWidth, ink) {
    ink = ink || INK.light;
    var start = Math.PI * (160 / 180);
    var sweep = Math.PI * (220 / 180);
    var frac = Math.max(0, Math.min(1, value / GAUGE_MAX));

    // 底轨
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + sweep, false);
    ctx.strokeStyle = ink.track;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 速度弧
    if (frac > 0.005) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + sweep * frac, false);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    // 刻度
    ctx.lineWidth = Math.max(1.5, lineWidth * 0.12);
    ctx.strokeStyle = ink.tick;
    for (var i = 0; i <= 12; i++) {
      var ang = start + sweep * (i / 12);
      var inner = r - lineWidth * 0.85;
      var outer = r - lineWidth * 1.35;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();
    }

    // 指针
    var needleAng = start + sweep * frac;
    var hubR = lineWidth * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAng) * (r - lineWidth * 1.6), cy + Math.sin(needleAng) * (r - lineWidth * 1.6));
    ctx.strokeStyle = ink.needle;
    ctx.lineWidth = Math.max(2.5, lineWidth * 0.2);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, lineWidth * 0.1);
    ctx.strokeStyle = '#3b3b46';
    ctx.stroke();
  }

  var gaugeRafId = 0;

  function scheduleGaugeFrame() {
    if (gaugeRafId || !gaugeCtx || state.mainTab !== 'live' || document.hidden) return;
    gaugeRafId = requestAnimationFrame(renderGaugeFrame);
  }

  function renderGaugeFrame() {
    gaugeRafId = 0;
    if (!gaugeCtx || state.mainTab !== 'live' || document.hidden) return;
    // 指针缓动逼近目标读数
    var diff = state.cpm - state.needle;
    if (Math.abs(diff) < 0.3) state.needle = state.cpm;
    else state.needle += diff * 0.14;

    var tier = tierOf(Math.round(state.needle));
    gaugeCtx.clearRect(0, 0, GAUGE_W, GAUGE_H);
    // 轴心压低：指针活动区在轴心上方，数字读数位于轴心下方，互不重叠
    drawGauge(gaugeCtx, GAUGE_W / 2, GAUGE_H * 0.76, GAUGE_W * 0.36, state.needle, tier.color, 16, INK[effectiveTheme()]);
    scheduleGaugeFrame();
  }

  /* ================= 火花线 ================= */

  function pushSample(cpm) {
    state.samples.push(cpm);
    if (state.samples.length > SAMPLE_COUNT) state.samples.shift();
  }

  function renderSpark() {
    var cv = $('spark-canvas');
    if (!cv) return;
    var cssW = cv.clientWidth || 456;
    var cssH = 84;
    var ctx = setupCanvas(cv, cssW, cssH);
    var pad = 4;
    var w = cssW - pad * 2;
    var h = cssH - pad * 2;
    var scale = Math.max(60, state.peakToday);

    ctx.clearRect(0, 0, cssW, cssH);

    // 分隔基线
    ctx.strokeStyle = INK[effectiveTheme()].sparkBase;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, cssH - pad);
    ctx.lineTo(cssW - pad, cssH - pad);
    ctx.stroke();

    var pts = [];
    for (var i = 0; i < state.samples.length; i++) {
      var x = pad + (w * i) / (SAMPLE_COUNT - 1);
      var y = (cssH - pad) - (h * Math.min(state.samples[i], scale)) / scale;
      pts.push([x, y]);
    }
    if (pts.length < 2) return;

    // 面积
    var grad = ctx.createLinearGradient(0, pad, 0, cssH);
    grad.addColorStop(0, 'rgba(242, 165, 65, 0.30)');
    grad.addColorStop(1, 'rgba(242, 165, 65, 0.02)');
    ctx.beginPath();
    ctx.moveTo(pts[0][0], cssH - pad);
    for (var j = 0; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
    ctx.lineTo(pts[pts.length - 1][0], cssH - pad);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // 折线
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var m = 1; m < pts.length; m++) ctx.lineTo(pts[m][0], pts[m][1]);
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 末端点
    var last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(last[0], last[1], 3, 0, Math.PI * 2);
    ctx.fillStyle = '#f2a541';
    ctx.fill();
  }

  /* ================= 多周期统计 ================= */

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  // 各周期起点：今日 / 本周（周一起）/ 本月 / 今年
  function periodStart(tab) {
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    if (tab === 'week') {
      var wd = (now.getDay() + 6) % 7; // 周一为 0
      now.setDate(now.getDate() - wd);
    } else if (tab === 'month') {
      now.setDate(1);
    } else if (tab === 'year') {
      now.setMonth(0, 1);
    }
    return now;
  }


  function renderStats() {
    var tab = state.statsTab;
    var start = periodStart(tab);
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    var activeDays = 0, peak = 0, peakDate = '', peakSum = 0, peakDays = 0, idleSum = 0;
    var bars = [];
    for (var d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      var key = dateKey(d);
      var e = book.days[key];
      var p = e ? e.p : 0;
      if (p > 0) {
        activeDays++;
        peakSum += p;
        peakDays++;
        if (p > peak) { peak = p; peakDate = key; }
      }
      idleSum += e ? e.i : 0;
      bars.push({ key: key, peak: p, isToday: key === state.peakDate });
    }

    setText('val-s-active', activeDays + ' ' + t('days'));
    setText('val-s-peak', peak > 0 ? String(peak) : '-');
    setText('val-s-avg', peakDays > 0 ? String(Math.round(peakSum / peakDays)) : '-');
    setText('val-s-idle', fmtShort(idleSum));

    drawStatsChart(bars);
  }

  function drawStatsChart(bars) {
    var cv = $('stats-canvas');
    if (!cv || !bars.length) return;
    var cssW = cv.clientWidth || 440;
    var cssH = 88;
    var ctx = setupCanvas(cv, cssW, cssH);
    var ink = INK[effectiveTheme()];
    ctx.clearRect(0, 0, cssW, cssH);

    var scale = Math.max(60, state.best.cpm);
    var maxPeak = 0;
    for (var b = 0; b < bars.length; b++) maxPeak = Math.max(maxPeak, bars[b].peak);
    scale = Math.max(scale, maxPeak);

    var padB = 14;
    var plotH = cssH - padB - 2;
    var n = bars.length;
    var slot = cssW / n;
    var barW = Math.max(1, Math.min(18, slot * 0.62));

    for (var i = 0; i < n; i++) {
      var bar = bars[i];
      var x = slot * i + (slot - barW) / 2;
      var h = bar.peak > 0 ? Math.max(2, (plotH * bar.peak) / scale) : 0;
      if (h > 0) {
        ctx.fillStyle = tierOf(bar.peak).color;
        if (bar.isToday && n > 1) {
          ctx.globalAlpha = 1;
        } else if (bar.isToday) {
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        if (ctx.roundRect) { ctx.roundRect(x, cssH - padB - h, barW, h, Math.min(3, barW / 2)); }
        else { ctx.rect(x, cssH - padB - h, barW, h); }
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = ink.barEmpty;
        ctx.fillRect(x, cssH - padB - 2, barW, 2);
      }
    }

    // 基线与首尾日期标签
    ctx.strokeStyle = ink.sparkBase;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cssH - padB + 0.5);
    ctx.lineTo(cssW, cssH - padB + 0.5);
    ctx.stroke();

    ctx.fillStyle = ink.muted;
    ctx.font = '10px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(bars[0].key.slice(5), 0, cssH - 2);
    if (n > 1) {
      ctx.textAlign = 'right';
      ctx.fillText(bars[n - 1].key.slice(5), cssW, cssH - 2);
    }
  }

  /* ================= 实时数据循环 ================= */

  function applyLive(ls) {
    // 跨天自动重置今日峰值与空闲累计
    var today = todayStr();
    if (today !== state.peakDate) {
      state.peakDate = today;
      var fresh = ensureDay(today);
      state.peakToday = fresh.p;
      state.today = { totalKeys: 0, totalClicks: 0, idleSecs: fresh.i };
      refreshToday();
      pruneBook();
      markBookDirty();
    }

    var keys10 = Math.max(0, Math.round(Number(ls && ls.keysLast10s) || 0));
    state.keys10 = keys10;
    state.keys60 = Math.max(0, Math.round(Number(ls && ls.keysLast60s) || 0));
    state.activeSecs = Math.max(0, Number(ls && ls.activeSessionSecs) || 0);
    state.idleSecs = Math.max(0, Number(ls && ls.idleSecs) || 0);

    // 有效手速：用近 10 秒键数折算每分钟（× 6），窗口短、无长尾；
    // 近 10 秒没有任何键入则立即归零，过滤掉宿主长窗口均值带来的「虚假缓慢下降」
    var cpm10 = keys10 * 6;
    state.cpm = keys10 > 0 ? cpm10 : 0;

    // 今日空闲时长累计：近 10 秒无键入即记 1 秒空闲；
    // 若启用工作时间规则，则仅在工作时段内（扣除午休）计时
    var entry = ensureDay(today);
    if (keys10 <= 0 && inWorkTime() && entry.i < 86400) {
      entry.i += 1;
      state.today.idleSecs = entry.i;
      markBookDirty();
    }

    pushSample(state.cpm);
    updatePeaks(cpm10);
    updateMood();
    renderLive();
    renderSpark();

    if (state.tickCount % 2 === 0) syncDock();
    if (state.tickCount % 30 === 5) renderStats();
  }

  function tick() {
    state.tickCount++;
    var k = api();
    if (!state.ready || !k || !k.activity || typeof k.activity.getLiveState !== 'function') return;
    Promise.resolve()
      .then(function () { return k.activity.getLiveState(); })
      .then(applyLive)
      .catch(function () {});
    if (state.tickCount % 30 === 0) refreshToday();
  }

  function updatePeaks(cpm) {
    if (cpm <= state.peakToday) return;
    var prevBest = state.best.cpm;
    state.peakToday = cpm;
    ensureDay(state.peakDate).p = cpm;
    markBookDirty();
    var isAllTime = cpm > prevBest;
    if (isAllTime) {
      state.best = { cpm: cpm, date: state.peakDate };
    }
    setText('val-peak', String(state.peakToday));
    setText('val-best', String(state.best.cpm));
    maybeCelebrate(cpm, isAllTime);
  }

  /* ================= 破纪录庆祝（气泡 + 动作 + 音效） ================= */

  function hostReact(action) {
    var k = api();
    if (!k || !k.pet || typeof k.pet.react !== 'function') return;
    try {
      var res = k.pet.react(action, {});
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) { /* 宿主不支持时静默跳过 */ }
  }

  function hostSfx(name) {
    var k = api();
    if (!k || !k.pet || typeof k.pet.playSfx !== 'function') return;
    try {
      var res = k.pet.playSfx(name);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) { /* 静音或不支持时静默跳过 */ }
  }

  function hostBubble(payload) {
    var k = api();
    if (!k || !k.bubble || typeof k.bubble.show !== 'function') return;
    try {
      var res = k.bubble.show(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) { /* 静默跳过 */ }
  }

  function maybeCelebrate(cpm, isAllTime) {
    var now = Date.now();
    if (cpm < RECORD_MIN_CPM) return;
    if (now - state.lastRecordBubbleAt < RECORD_BUBBLE_GAP) return;
    state.lastRecordBubbleAt = now;

    var tier = tierOf(cpm);
    var subTpl = state.catName ? t('recordSub') : t('recordSubNoCat');
    hostBubble({
      title: (isAllTime ? t('bestTitle') : t('recordTitle')).replace('{n}', String(cpm)),
      sub: subTpl.replace('{cat}', state.catName),
      icon: isAllTime ? '🏆' : '⚡',
      actionLabel: t('lookAction'),
      accent: tier.accent,
      ttlMs: 6500
    });
    hostReact('cheer');
    hostSfx('chime');
  }

  /* ================= 打盹 / 睡醒的小动作 ================= */

  function updateMood() {
    var dozing = state.idleSecs >= IDLE_DOZE_SECS;
    if (dozing && !state.wasDozing) {
      hostReact('doze');
    } else if (!dozing && state.wasDozing && state.cpm > 0) {
      var now = Date.now();
      if (now - state.lastWakeReactAt > WAKE_REACT_GAP) {
        state.lastWakeReactAt = now;
        hostReact('wake');
      }
    }
    state.wasDozing = dozing;
  }

  /* ================= 猫旁 Skill Dock ================= */

  function syncDock() {
    var k = api();
    if (!k || !k.dock) return;

    if (!state.dockOn || typeof k.dock.set !== 'function') {
      if (!state.dockCleared && typeof k.dock.clear === 'function') {
        try {
          var res = k.dock.clear();
          if (res && typeof res.catch === 'function') res.catch(function () {});
        } catch (e) { /* 静默跳过 */ }
        state.dockCleared = true;
      }
      return;
    }
    state.dockCleared = false;

    var tier = tierOf(state.cpm);
    var nextMin = nextTierMin(state.cpm);
    var progress = Math.max(0, Math.min(1, state.cpm / nextMin));
    var bucket = Math.round(progress * 50); // 0.02 步进去抖

    var key = state.cpm + '|' + tier.zh + '|' + bucket;
    if (key === state.lastDockKey) return;
    state.lastDockKey = key;

    var payload = {
      value: String(state.cpm),
      unit: t('unitShort'),
      badge: state.lang === 'zh' ? tier.zh : tier.en,
      accent: tier.accent,
      progress: progress,
      tooltip: t('dockTip')
        .replace('{v}', String(state.cpm))
        .replace('{p}', String(state.peakToday))
    };
    try {
      var setRes = k.dock.set(payload);
      if (setRes && typeof setRes.catch === 'function') setRes.catch(function () {});
    } catch (e) { /* 静默跳过 */ }
  }

  function syncDockBtn() {
    var btn = $('btn-dock');
    if (!btn) return;
    btn.classList.toggle('on', state.dockOn);
    setText('lbl-dock', state.dockOn ? t('dockOn') : t('dockOff'));
  }

  /* ================= 今日汇总与猫咪抓拍 ================= */

  function refreshToday() {
    var k = api();
    if (!k || !k.activity || typeof k.activity.getDay !== 'function') return;
    Promise.resolve()
      .then(function () { return k.activity.getDay(todayStr()); })
      .then(function (day) {
        if (!day) return;
        state.today.totalKeys = Math.max(0, Number(day.totalKeys) || 0);
        state.today.totalClicks = Math.max(0, Number(day.totalClicks) || 0);
        setText('val-keys', fmt(state.today.totalKeys));
        setText('val-clicks', fmt(state.today.totalClicks));
      })
      .catch(function () {});
  }

  function refreshSnapshot() {
    var k = api();
    if (!k || !k.pet || typeof k.pet.captureSnapshot !== 'function') return;
    Promise.resolve()
      .then(function () { return k.pet.captureSnapshot(); })
      .then(function (snap) {
        if (!snap || !snap.dataUrl) return;
        state.catSnap = snap.dataUrl;
        var img = $('cat-img');
        var fb = $('cat-fallback');
        if (img) {
          img.src = snap.dataUrl;
          img.classList.remove('hidden');
        }
        if (fb) fb.classList.add('hidden');
      })
      .catch(function () {});
  }

  /* ================= 渲染 ================= */

  function setStatus(kind) {
    var pill = $('status-pill');
    if (!pill) return;
    pill.className = 'status-pill ' + kind;
    if (kind === 'live') pill.textContent = t('live');
    else if (kind === 'dozing') pill.textContent = t('dozing');
    else if (kind === 'offline') pill.textContent = t('offline');
    else pill.textContent = t('connecting');
  }

  function renderLive() {
    setText('val-cpm', String(state.cpm));
    setText('val-k10', String(state.keys10));
    setText('val-k60', String(state.keys60));
    setText('val-active', fmtDuration(state.activeSecs));
    setText('val-idle', fmtShort(state.today.idleSecs));
    setText('spark-now', state.cpm > 0 ? state.cpm + ' ' + t('unitShort') : '');

    var tier = tierOf(state.cpm);
    var tierIdx = TIERS.indexOf(tier);
    var chip = $('tier-chip');
    if (chip) {
      chip.className = 'tier-chip tier-' + (tierIdx >= 0 ? tierIdx + 1 : 0);
      chip.textContent = state.lang === 'zh' ? tier.zh : tier.en;
    }
    var readout = document.querySelector('.gauge-value');
    if (readout) readout.style.color = tier.color;

    setStatus(state.idleSecs >= IDLE_DOZE_SECS ? 'dozing' : 'live');
  }

  function renderPeaks() {
    setText('val-peak', String(state.peakToday));
    setText('val-best', String(state.best.cpm));
  }

  /* ================= 1080×1440 战绩卡导出 ================= */

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = state.catSnap;
    });
  }

  function buildCard() {
    return loadCatImage().then(function (catImg) {
      var W = 1080;
      var H = 1440;
      var cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      var ctx = cv.getContext('2d');
      var tier = tierOf(state.peakToday);

      // 背景
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fdf8ee');
      bg.addColorStop(1, '#f6edda');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 顶部标题
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3b3b46';
      ctx.font = 'bold 58px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(t('cardTitle'), W / 2, 120);
      ctx.fillStyle = '#a49b8d';
      ctx.font = '32px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(state.peakDate, W / 2, 175);

      // 猫咪
      var catBoxY = 220;
      var catBoxH = 470;
      if (catImg) {
        var maxW = 720;
        var maxH = catBoxH;
        var scale = Math.min(maxW / catImg.width, maxH / catImg.height);
        var dw = catImg.width * scale;
        var dh = catImg.height * scale;
        ctx.drawImage(catImg, (W - dw) / 2, catBoxY + (catBoxH - dh) / 2, dw, dh);
      } else {
        ctx.font = '260px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🐱', W / 2, catBoxY + catBoxH * 0.72);
      }

      // 表盘：导出卡恒用浅色配色，保证分享图观感一致
      drawGauge(ctx, W / 2, 950, 200, state.peakToday, tier.color, 30, INK.light);

      // 峰值大数字：位于轴心下方开口区，与轴心底保持足够间距
      ctx.textAlign = 'center';
      ctx.fillStyle = tier.color;
      ctx.font = '800 140px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(String(state.peakToday), W / 2, 1160);
      ctx.fillStyle = '#a49b8d';
      ctx.font = '34px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(t('cardPeak') + ' · ' + t('unit'), W / 2, 1215);

      // 四格统计
      var stats = [
        { label: t('keys'), val: fmt(state.today.totalKeys) },
        { label: t('clicks'), val: fmt(state.today.totalClicks) },
        { label: t('cardActive'), val: fmtDuration(state.activeSecs) },
        { label: t('idle'), val: fmtDuration(state.today.idleSecs) }
      ];
      var boxW = 240;
      var gap = 20;
      var totalW = boxW * stats.length + gap * (stats.length - 1);
      var startX = (W - totalW) / 2;
      var boxY = 1255;
      var boxH = 130;
      for (var i = 0; i < stats.length; i++) {
        var x = startX + i * (boxW + gap);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#efe6d6';
        ctx.lineWidth = 2;
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(x, boxY, boxW, boxH, 24);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(x, boxY, boxW, boxH);
          ctx.strokeRect(x, boxY, boxW, boxH);
        }
        ctx.fillStyle = '#a49b8d';
        ctx.font = '26px "Segoe UI", "Microsoft YaHei", sans-serif';
        ctx.fillText(stats[i].label, x + boxW / 2, boxY + 48);
        ctx.fillStyle = '#3b3b46';
        ctx.font = 'bold 40px "Segoe UI", "Microsoft YaHei", sans-serif';
        ctx.fillText(stats[i].val, x + boxW / 2, boxY + 102);
      }

      // 页脚署名
      ctx.fillStyle = '#a49b8d';
      ctx.font = '26px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(t('cardFooter'), W / 2, H - 40);

      return cv.toDataURL('image/png');
    });
  }

  function stampName() {
    var d = new Date();
    return 'kurocat-speed-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
  }

  function doExport(mode) {
    var k = api();
    if (!k || !k.image) { showToast(t('needHost'), true); return; }
    buildCard().then(function (dataUrl) {
      var p = mode === 'copy'
        ? (typeof k.image.copyPng === 'function' ? k.image.copyPng(dataUrl) : null)
        : (typeof k.image.savePng === 'function' ? k.image.savePng(dataUrl, stampName()) : null);
      if (!p) { showToast(t('fail'), true); return; }
      Promise.resolve(p).then(function () {
        showToast(mode === 'copy' ? t('copied') : t('saved'));
      }).catch(function () { showToast(t('fail'), true); });
    }).catch(function () { showToast(t('fail'), true); });
  }

  /* ================= 多语言 ================= */

  function applyLang() {
    setText('app-title', t('title'));
    setText('val-unit', t('unit'));
    setText('lbl-k10', t('k10'));
    setText('lbl-k60', t('k60'));
    setText('lbl-active', t('active'));
    setText('lbl-idle', t('idle'));
    setText('stats-title', t('stats'));
    setText('lbl-s-active', t('sActive'));
    setText('lbl-s-peak', t('sPeak'));
    setText('lbl-s-avg', t('sAvg'));
    setText('lbl-s-idle', t('sIdle'));
    var tabKeys = { day: 'tabDay', week: 'tabWeek', month: 'tabMonth', year: 'tabYear' };
    var segs = document.querySelectorAll('.stats-card .seg');
    for (var si = 0; si < segs.length; si++) {
      var rk = segs[si].getAttribute('data-range');
      if (tabKeys[rk]) segs[si].textContent = t(tabKeys[rk]);
    }
    var mainMap = { live: 'tabMainLive', stats: 'tabMainStats' };
    var mains = document.querySelectorAll('.main-tabs .seg');
    for (var mi = 0; mi < mains.length; mi++) {
      var mk = mains[mi].getAttribute('data-maintab');
      if (mainMap[mk]) mains[mi].textContent = t(mainMap[mk]);
    }
    setText('cfg-title', t('cfgTitle'));
    setText('lbl-work-on', t('workOn'));
    setText('lbl-ws', t('lblWs'));
    setText('lbl-we', t('lblWe'));
    setText('lbl-bs', t('lblBs'));
    setText('lbl-be', t('lblBe'));
    setText('cfg-note', t('cfgNote'));
    setText('lbl-peak', t('peak'));
    setText('lbl-best', t('best'));
    setText('lbl-keys', t('keys'));
    setText('lbl-clicks', t('clicks'));
    setText('lbl-copy', t('copy'));
    setText('lbl-save', t('save'));
    setText('spark-title', state.lang === 'zh' ? '实时曲线 · 最近 60 秒' : 'Live · last 60 seconds');
    var quote = $('quote-text');
    if (quote) {
      state.quoteIdx = Math.floor(Math.random() * 5);
      var pool = state.lang === 'zh' ? QUOTES_ZH : QUOTES_EN;
      quote.textContent = pool[state.quoteIdx % pool.length];
    }
    syncDockBtn();
    renderPeaks();
  }

  /* ================= 初始化 ================= */

  function bindUi() {
    var btnCopy = $('btn-copy');
    var btnSave = $('btn-save');
    var btnDock = $('btn-dock');
    var btnCat = $('btn-refresh-cat');
    if (btnCopy) btnCopy.addEventListener('click', function () { doExport('copy'); });
    if (btnSave) btnSave.addEventListener('click', function () { doExport('save'); });
    if (btnCat) btnCat.addEventListener('click', refreshSnapshot);
    if (btnDock) {
      btnDock.addEventListener('click', function () {
        state.dockOn = !state.dockOn;
        state.lastDockKey = '';
        syncDockBtn();
        syncDock();
        markBookDirty();
      });
    }
    // 轮换吐槽文案
    setInterval(function () {
      var quote = $('quote-text');
      if (!quote) return;
      var pool = state.lang === 'zh' ? QUOTES_ZH : QUOTES_EN;
      state.quoteIdx = (state.quoteIdx + 1) % pool.length;
      quote.textContent = pool[state.quoteIdx];
    }, 120000);
    // 统计周期切换（限定统计卡内，避免选到顶部主导航）
    var segs = document.querySelectorAll('.stats-card .seg');
    for (var j = 0; j < segs.length; j++) {
      segs[j].addEventListener('click', function () {
        var range = this.getAttribute('data-range');
        if (range === state.statsTab) return;
        state.statsTab = range;
        for (var k = 0; k < segs.length; k++) {
          segs[k].classList.toggle('active', segs[k] === this);
        }
        renderStats();
      });
    }
    // 主导航：实时 / 统计
    var mainTabs = document.querySelectorAll('.main-tabs .seg');
    for (var m = 0; m < mainTabs.length; m++) {
      mainTabs[m].addEventListener('click', function () {
        var tab = this.getAttribute('data-maintab');
        if (tab !== 'live' && tab !== 'stats') return;
        state.mainTab = tab;
        document.body.setAttribute('data-tab', tab);
        for (var k = 0; k < mainTabs.length; k++) {
          mainTabs[k].classList.toggle('active', mainTabs[k] === this);
        }
        if (tab === 'stats') {
          if (gaugeRafId) { cancelAnimationFrame(gaugeRafId); gaugeRafId = 0; }
          renderStats();
        } else {
          scheduleGaugeFrame();
        }
      });
    }
    // 工时设置：开关与四个时间输入
    var chk = $('chk-work-on');
    if (chk) {
      chk.addEventListener('change', function () {
        state.cfg.workOn = chk.checked;
        book.cfg = state.cfg;
        saveBook();
      });
    }
    var timeMap = { 'inp-ws': 'ws', 'inp-we': 'we', 'inp-bs': 'bs', 'inp-be': 'be' };
    for (var id in timeMap) {
      (function (elId, key) {
        var el = $(elId);
        if (el) {
          el.addEventListener('change', function () {
            if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(el.value)) {
              state.cfg[key] = el.value;
              book.cfg = state.cfg;
              saveBook();
            } else {
              el.value = state.cfg[key]; // 非法输入回退
            }
          });
        }
      })(id, timeMap[id]);
    }
    // 主题切换点
    var dots = document.querySelectorAll('.theme-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].addEventListener('click', function () {
        var pick = this.getAttribute('data-theme-pick');
        if (pick !== 'light' && pick !== 'dark' && pick !== 'system') return;
        state.theme = pick;
        book.theme = pick;
        saveBook();
        applyTheme();
        renderSpark();
        renderStats();
      });
    }
    // 关闭/隐藏前立即落盘，避免 10 秒周期内丢数据；恢复可见时重启表盘动画
    window.addEventListener('pagehide', function () {
      if (state.bookDirty) saveBook();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (gaugeRafId) { cancelAnimationFrame(gaugeRafId); gaugeRafId = 0; }
        if (state.bookDirty) saveBook();
      } else {
        scheduleGaugeFrame();
      }
    });
  }

  function bindHostEvents() {
    var k = api();
    if (!k || typeof k.on !== 'function') return;
    try {
      k.on('pet-changed', function () { refreshSnapshot(); });
      k.on('activity-tick', function (day) {
        if (day && typeof day.totalKeys === 'number') {
          state.today.totalKeys = Math.max(0, Math.round(day.totalKeys));
          state.today.totalClicks = Math.max(0, Math.round(Number(day.totalClicks) || 0));
          setText('val-keys', fmt(state.today.totalKeys));
          setText('val-clicks', fmt(state.today.totalClicks));
        }
      });
    } catch (e) { /* 事件桥不可用时静默跳过 */ }
  }

  function init() {
    // 画布与静态渲染先就位
    var gaugeCv = $('gauge-canvas');
    if (gaugeCv) gaugeCtx = setupCanvas(gaugeCv, GAUGE_W, GAUGE_H);
    for (var i = 0; i < SAMPLE_COUNT; i++) state.samples.push(0);
    state.peakDate = todayStr();
    bindUi();
    applyTheme();
    syncCfgInputs();
    document.body.setAttribute('data-tab', state.mainTab);
    // 跟随系统：系统深浅切换时实时响应
    if (window.matchMedia) {
      try {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
          if (state.theme === 'system') { applyTheme(); renderSpark(); renderStats(); }
        });
      } catch (e) { /* 旧内核不支持监听则忽略 */ }
    }
    renderPeaks();
    renderSpark();
    scheduleGaugeFrame();

    var k = api();
    if (!k) {
      setStatus('offline');
      var quote = $('quote-text');
      if (quote) quote.textContent = t('noData');
      return;
    }

    Promise.resolve()
      .then(function () { return k.ready(); })
      .then(function (info) {
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta && info.petMeta.name) state.catName = String(info.petMeta.name);
        applyLang();
        return loadBook();
      })
      .then(function () {
        state.ready = true;
        syncCfgInputs();
        applyTheme(); // 持久化主题加载完成后再回显
        renderPeaks();
        refreshToday();
        refreshSnapshot();
        renderStats();
        bindHostEvents();
        setInterval(tick, 1000);
        setInterval(saveBookTick, 10000);
      })
      .catch(function () {
        setStatus('offline');
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
