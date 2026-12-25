/* ============================================================
 * 猫医生 PC 体检 (KCS-PC-CHECKUP) v1.0.0
 * 作者：温小水 · MIT License
 * 100% 纯本地离线运行：仅读取脱敏的电量/键鼠聚合数据，
 * 不接触任何按键内容、窗口标题或文件系统，零网络请求。
 * ============================================================ */
(function () {
  'use strict';

  /* ---------- 常量 ---------- */
  var STORE_KEY = 'pc-checkup-store-v1';
  var HOST_DAILY_ID = 'pc-checkup-daily';
  var HOST_SEDENTARY_ID = 'pc-checkup-sedentary';
  var TICK_MS = 20000;            // 实时数据轮询周期
  var DOCK_CYCLE_MS = 6000;       // Dock 轮播周期
  var BATT_SAMPLE_GAP_MS = 5 * 60 * 1000; // 电量采样间隔
  var HIST_DAYS = 14;             // 电量历史保留天数
  var MAX_CHECKS = 30;            // 体检记录保留条数
  var STORE_SAFE_BYTES = 400 * 1024; // 预留余量，远低于隔离存储 512KB 上限

  var METRIC_KEYS = ['score', 'battery', 'cpm', 'focus'];

  /* ---------- 多语言 ---------- */
  var I18N = {
    zh: {
      title: '猫医生 PC 体检',
      demoNote: '当前为浏览器预览演示数据；安装到 KuroCat 后显示真实体检结果。',
      mBattery: '电量', mTyping: '键鼠手速', mFocus: '连续专注', mIdle: '发呆 / 久坐',
      charging: '充电中', onBattery: '使用电池', noBattery: '台式机 / 未提供电量',
      cpmRest: '休息中', cpmLight: '轻载手感不错', cpmGood: '节奏在线', cpmHigh: '高强度，记得歇手',
      focusNone: '刚开始专注', focusShort: '短专注', focusMid: '专注中', focusLong: '深度专注，状态拉满',
      idleJust: '刚刚还在活动', idleShort: '短暂走神', idleMid: '该活动一下啦', idleLong: '久坐警告！起身喝水吧',
      gameOn: '🎮 游戏模式', tabletOn: '✍️ 数位板', padOn: '🕹 手柄',
      careTitle: '🔋 电量养护（笔记本）',
      careHigh: '充满目标（提醒拔电）', careLow: '低电量线（提醒插电）',
      careHint: '提醒在本技能窗口开启时实时生效；关闭窗口后仍可使用「每日体检」托管提醒。',
      dockTitle: '📌 贴猫 Dock 挂件',
      dockHint: '勾选的指标会在猫旁小挂件上每 6 秒自动轮播。',
      dockScore: '健康分', dockBattery: '电量', dockCpm: '手速', dockFocus: '专注',
      remindTitle: '⏰ 提醒（关窗照常运行）',
      remindDaily: '每日定时体检冒泡', remindIdle: '久坐起身提醒',
      btnCheck: '🩺 立即体检', btnExport: '🖼 导出报告卡',
      histTitle: '📋 最近体检记录',
      histEmpty: '还没有体检记录，点上方「立即体检」试试～',
      footPrivacy: '100% 纯本地离线 · 不记录任何按键内容',
      doctorLine: '医生 {name} 正在坐诊', doctorLineNoName: '猫医生正在坐诊',
      gradeGreat: '体检优秀', gradeGood: '状态良好', gradeFair: '状态一般', gradePoor: '需要关注',
      toastSaved: '体检报告已保存 🖼', toastCopied: '报告已复制到剪贴板 📋', toastExportFail: '导出未完成',
      toastChecked: '体检完成：{score} 分', hostLost: '未连接到 KuroCat 宿主',
      bubbleHigh: '电池已充到 {pct}%，可以拔掉电源让猫歇口气啦',
      bubbleLow: '电量只剩 {pct}%，该给电脑「喂电」了',
      bubbleDailyTitle: '🩺 每日体检时间到',
      bubbleDailySub: '{score} 分 · {grade}',
      bubbleCheckTitle: '体检完成：{score} 分',
      bubbleCheckSub: '{best}，{worst}',
      sparkEmpty: '电量曲线会在这里慢慢长出来～',
      posterFoot: 'KCS-PC-CHECKUP · 猫医生 PC 体检 · 100% 本地离线生成 · by 温小水',
      bestWorst: function (parts) { return parts.join('，'); }
    },
    en: {
      title: 'Dr. Cat PC Checkup',
      demoNote: 'Browser preview with demo data; install into KuroCat for real checkups.',
      mBattery: 'Battery', mTyping: 'Typing Speed', mFocus: 'Focus Streak', mIdle: 'Idle / Sedentary',
      charging: 'Charging', onBattery: 'On battery', noBattery: 'Desktop / no battery',
      cpmRest: 'Resting', cpmLight: 'Light & steady', cpmGood: 'In the zone', cpmHigh: 'Intense — rest your hands',
      focusNone: 'Just started', focusShort: 'Short focus', focusMid: 'Focusing', focusLong: 'Deep focus, nice!',
      idleJust: 'Just active', idleShort: 'Brief pause', idleMid: 'Time to stretch', idleLong: 'Sedentary alert! Stand up & drink water',
      gameOn: '🎮 Gaming', tabletOn: '✍️ Tablet', padOn: '🕹 Gamepad',
      careTitle: '🔋 Battery Care (laptop)',
      careHigh: 'Charge target (unplug)', careLow: 'Low line (plug in)',
      careHint: 'Care alerts run while this skill window is open; the host-managed daily checkup keeps working after close.',
      dockTitle: '📌 Cat-side Skill Dock',
      dockHint: 'Selected metrics rotate on the dock widget every 6 seconds.',
      dockScore: 'Score', dockBattery: 'Battery', dockCpm: 'Speed', dockFocus: 'Focus',
      remindTitle: '⏰ Reminders (run with window closed)',
      remindDaily: 'Daily checkup bubble', remindIdle: 'Sedentary break reminder',
      btnCheck: '🩺 Checkup Now', btnExport: '🖼 Export Report',
      histTitle: '📋 Recent Checkups',
      histEmpty: 'No checkups yet — tap "Checkup Now" above!',
      footPrivacy: '100% local & offline · never logs key contents',
      doctorLine: 'Dr. {name} is on duty', doctorLineNoName: 'Dr. Cat is on duty',
      gradeGreat: 'Excellent', gradeGood: 'Good', gradeFair: 'Fair', gradePoor: 'Needs care',
      toastSaved: 'Report saved 🖼', toastCopied: 'Report copied 📋', toastExportFail: 'Export failed',
      toastChecked: 'Checkup done: {score}', hostLost: 'KuroCat host not connected',
      bubbleHigh: 'Battery at {pct}% — time to unplug and let the cat breathe',
      bubbleLow: 'Battery low ({pct}%) — feed your PC some power',
      bubbleDailyTitle: '🩺 Daily checkup time',
      bubbleDailySub: '{score} · {grade}',
      bubbleCheckTitle: 'Checkup done: {score}',
      bubbleCheckSub: '{best}, {worst}',
      sparkEmpty: 'Your battery curve will grow here~',
      posterFoot: 'KCS-PC-CHECKUP · Dr. Cat PC Checkup · 100% local · by 温小水',
      bestWorst: function (parts) { return parts.join(', '); }
    }
  };

  /* ---------- 状态 ---------- */
  var state = {
    host: false,
    lang: 'zh',
    prefs: null,
    store: null,
    live: null,      // activity.getLiveState() 结果
    sys: null,       // system.getStatus() 归一化结果
    hasBattery: true,
    catUrl: '',
    petName: '',
    lastScore: null,
    lastGrade: '',
    notifiedHigh: false,
    notifiedLow: false,
    lastBattSampleAt: 0,
    tickTimer: null,
    dockTimer: null,
    dockIdx: 0,
    dockSig: '',
    hostSig: '',
    busy: false
  };

  function t(key) { return I18N[state.lang][key]; }
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function safeInt(v, dflt) { var n = Number(v); return isFinite(n) ? Math.round(n) : dflt; }

  /* ---------- 默认偏好与存储 ---------- */
  function defaultPrefs() {
    return {
      dockMetrics: ['score', 'battery', 'cpm', 'focus'],
      careEnabled: true, highPct: 80, lowPct: 20,
      dailyEnabled: true, dailyTime: '10:00',
      sedentaryEnabled: true, sedentaryMinutes: 60
    };
  }

  function loadStore() {
    var ks = window.KuroSkill;
    if (!ks || !ks.storage) return Promise.resolve(null);
    return ks.storage.get(STORE_KEY).catch(function () { return null; });
  }

  function applyStore(raw) {
    var data = raw;
    // 宿主可能原样返回字符串（set 存什么 get 就回什么），做兼容解析
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { data = null; }
    }
    var prefs = defaultPrefs();
    var store = { v: 1, prefs: prefs, battHist: {}, checks: [] };
    if (data && typeof data === 'object') {
      if (data.prefs && typeof data.prefs === 'object') {
        for (var k in prefs) {
          if (Object.prototype.hasOwnProperty.call(data.prefs, k) && data.prefs[k] !== undefined) prefs[k] = data.prefs[k];
        }
      }
      if (data.battHist && typeof data.battHist === 'object') store.battHist = data.battHist;
      if (Array.isArray(data.checks)) store.checks = data.checks;
    }
    if (!Array.isArray(prefs.dockMetrics) || !prefs.dockMetrics.length) prefs.dockMetrics = defaultPrefs().dockMetrics;
    prefs.dockMetrics = prefs.dockMetrics.filter(function (m) { return METRIC_KEYS.indexOf(m) >= 0; });
    if (!prefs.dockMetrics.length) prefs.dockMetrics = ['score'];
    state.store = store;
    state.prefs = prefs;
  }

  function pruneStore() {
    var store = state.store;
    if (!store) return;
    // 电量历史只保留最近 HIST_DAYS 天
    var dayKeys = Object.keys(store.battHist).sort();
    while (dayKeys.length > HIST_DAYS) {
      delete store.battHist[dayKeys.shift()];
    }
    if (store.checks.length > MAX_CHECKS) {
      store.checks = store.checks.slice(-MAX_CHECKS);
    }
  }

  function saveStore() {
    pruneStore();
    var ks = window.KuroSkill;
    if (!ks || !ks.storage) return;
    var payload = { v: 1, prefs: state.prefs, battHist: state.store.battHist, checks: state.store.checks };
    // 仅用字符串长度做体积预算估算，实际传入对象（宿主会原样回传，get 后无需再解析也能兼容）
    var text = '';
    try { text = JSON.stringify(payload); } catch (e) { return; }
    // 极端情况下裁剪历史，确保远低于 512KB 隔离存储上限
    if (text.length > STORE_SAFE_BYTES) {
      state.store.battHist = {};
      state.store.checks = state.store.checks.slice(-5);
      payload = { v: 1, prefs: state.prefs, battHist: {}, checks: state.store.checks };
    }
    var p = ks.storage.set(STORE_KEY, payload);
    if (p && typeof p.catch === 'function') p.catch(function () {});
  }

  /* ---------- 数据源（全部防御式解析） ---------- */
  function pollLive() {
    var ks = window.KuroSkill;
    if (!ks || !ks.activity || typeof ks.activity.getLiveState !== 'function') return Promise.resolve();
    return ks.activity.getLiveState().then(function (res) {
      state.live = res || null;
    }).catch(function () {});
  }

  // system.getStatus 为 v2 新接口，官方尚无既有技能可参照，这里对候选字段名做归一化，
  // 任一字段缺失时优雅降级（例如台式机没有电量就隐藏电量养护提醒）。
  function pollSys() {
    var ks = window.KuroSkill;
    if (!ks || !ks.system || typeof ks.system.getStatus !== 'function') return Promise.resolve();
    return ks.system.getStatus().then(function (res) {
      state.sys = normalizeSys(res);
      // 台式机无电量字段时自动收起电量相关 UI
      if (state.sys) {
        state.hasBattery = state.sys.pct !== null && state.sys.pct !== undefined;
      }
    }).catch(function () {});
  }

  function normalizeSys(res) {
    if (!res || typeof res !== 'object') return null;
    var r = res;
    var batt = (r.battery && typeof r.battery === 'object') ? r.battery : null;
    var pct = firstNum([r.batteryPct, r.batteryPercent, batt && batt.level, batt && batt.percent, r.power && r.power.level]);
    if (pct !== null && pct <= 1 && /^\s*0?\.\d+/.test(String(pct))) pct = pct * 100; // 万一给的是 0..1
    var charging = firstBool([r.charging, batt && batt.charging, r.power && r.power.charging]);
    return {
      pct: pct === null ? null : clamp(Math.round(pct), 0, 100),
      charging: charging,
      gaming: firstBool([r.gaming, r.gameActive, r.isGaming, r.gameMode]),
      tablet: firstBool([r.tablet, r.tabletActive, r.isTablet, r.drawingTablet, r.penTablet]),
      gamepad: firstBool([r.gamepad, r.gamepadActive, r.hasGamepad, r.controller]),
      idleSecs: firstNum([r.idleSecs, r.idleSeconds, r.idle])
    };
  }

  function firstNum(cands) {
    for (var i = 0; i < cands.length; i++) {
      var v = cands[i];
      if (v !== null && v !== undefined && v !== false && isFinite(Number(v))) return Number(v);
    }
    return null;
  }
  function firstBool(cands) {
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] === true) return true;
      if (cands[i] === false) return false;
    }
    return null;
  }

  function liveInfo() {
    var l = state.live || {};
    return {
      cpm: clamp(safeInt(l.cpm, 0), 0, 999),
      focusSecs: Math.max(0, safeInt(l.activeSessionSecs, 0)),
      idleSecs: Math.max(0, safeInt(l.idleSecs, state.sys && state.sys.idleSecs !== null && state.sys.idleSecs !== undefined ? state.sys.idleSecs : 0))
    };
  }

  /* ---------- 体检评分（全部来自真实脱敏数据） ---------- */
  function batteryScore() {
    if (!state.hasBattery) return null;
    var pct = state.sys ? state.sys.pct : null;
    if (pct === null || pct === undefined) return null;
    var s;
    if (pct >= 80) s = 100;
    else if (pct >= 60) s = 90;
    else if (pct >= 40) s = 75;
    else if (pct >= 20) s = 55;
    else s = 30;
    if (state.sys && state.sys.charging && pct >= state.prefs.highPct) s = 100;
    return s;
  }

  function cpmScore(cpm, idleSecs) {
    if (cpm >= 30 && cpm <= 260) return 100;
    if (cpm > 260) return 75;
    if (cpm >= 1) return 70;
    return idleSecs < 600 ? 80 : 55;
  }

  function focusScore(secs) {
    var min = secs / 60;
    if (min >= 45) return 100;
    if (min >= 25) return 90;
    if (min >= 10) return 75;
    if (min >= 3) return 60;
    return 50;
  }

  function idleScore(secs) {
    var min = secs / 60;
    if (min <= 5) return 95;
    if (min <= 30) return 85;
    if (min <= 60) return 70;
    if (min <= 120) return 50;
    return 40;
  }

  function gradeOf(score) {
    if (score >= 85) return { key: 'gradeGreat', cls: 'good' };
    if (score >= 70) return { key: 'gradeGood', cls: 'good' };
    if (score >= 50) return { key: 'gradeFair', cls: 'warn' };
    return { key: 'gradePoor', cls: 'bad' };
  }

  function computeCheckup() {
    var live = liveInfo();
    var parts = [];
    var bScore = batteryScore();
    if (bScore !== null) parts.push({ key: 'battery', score: bScore });
    parts.push({ key: 'cpm', score: cpmScore(live.cpm, live.idleSecs) });
    parts.push({ key: 'focus', score: focusScore(live.focusSecs) });
    parts.push({ key: 'idle', score: idleScore(live.idleSecs) });
    var sum = 0;
    for (var i = 0; i < parts.length; i++) sum += parts[i].score;
    var score = Math.round(sum / parts.length);
    return { live: live, parts: parts, score: score, grade: gradeOf(score) };
  }

  /* ---------- 渲染 ---------- */
  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setBar(id, ratio, level) {
    var el = document.getElementById(id);
    if (!el) return;
    el.style.width = clamp(ratio, 0, 1) * 100 + '%';
    el.className = level || '';
  }

  function renderAll() {
    renderHero();
    renderMetrics();
    renderChips();
    renderCare();
    renderDockChecks();
    renderReminders();
    renderHistory();
  }

  function renderHero() {
    setText('title', t('title'));
    var docLine = state.petName ? fmt(t('doctorLine'), { name: state.petName }) : t('doctorLineNoName');
    setText('petLine', docLine);
    var note = document.getElementById('demoNote');
    if (note) {
      if (state.host) note.classList.add('hidden');
      else { note.textContent = t('demoNote'); note.classList.remove('hidden'); }
    }
    var score = state.lastScore;
    var ring = document.getElementById('ringFg');
    if (score === null || score === undefined) {
      setText('scoreVal', '—');
      if (ring) ring.style.strokeDashoffset = '314';
    } else {
      setText('scoreVal', String(score));
      if (ring) {
        ring.style.strokeDashoffset = String(314 - 314 * clamp(score / 100, 0, 1));
        var g = gradeOf(score);
        ring.style.stroke = g.cls === 'good' ? '#43c59e' : g.cls === 'warn' ? '#f2a35e' : '#e87a90';
        var chip = document.getElementById('gradeChip');
        if (chip) { chip.textContent = t(g.key); chip.className = 'grade-chip ' + g.cls; }
      }
    }
  }

  function renderMetrics() {
    var live = liveInfo();
    // 电量
    var pct = state.hasBattery && state.sys ? state.sys.pct : null;
    if (pct === null || pct === undefined) {
      setText('battVal', '—');
      setText('battSub', t('noBattery'));
      setBar('battBar', 0);
    } else {
      setText('battVal', String(pct));
      var level = pct >= state.prefs.lowPct ? 'ok' : pct >= 10 ? 'warn' : 'bad';
      setBar('battBar', pct / 100, level);
      setText('battSub', state.sys && state.sys.charging ? t('charging') : t('onBattery'));
    }
    // 手速
    setText('cpmVal', String(live.cpm));
    var cpmR = cpmScore(live.cpm, live.idleSecs);
    setBar('cpmBar', cpmR / 100, cpmR >= 85 ? 'ok' : cpmR >= 60 ? 'warn' : 'bad');
    setText('cpmSub', live.cpm > 260 ? t('cpmHigh') : live.cpm >= 30 ? t('cpmGood') : live.cpm >= 1 ? t('cpmLight') : t('cpmRest'));
    // 专注
    var focusMin = Math.floor(live.focusSecs / 60);
    setText('focusVal', String(focusMin));
    var fS = focusScore(live.focusSecs);
    setBar('focusBar', fS / 100, fS >= 85 ? 'ok' : fS >= 60 ? 'warn' : 'bad');
    setText('focusSub', live.focusSecs >= 2700 ? t('focusLong') : live.focusSecs >= 600 ? t('focusMid') : live.focusSecs >= 180 ? t('focusShort') : t('focusNone'));
    // 发呆/久坐
    var idleMin = Math.floor(live.idleSecs / 60);
    setText('idleVal', String(idleMin));
    var iS = idleScore(live.idleSecs);
    setBar('idleBar', 1 - clamp(live.idleSecs / 7200, 0, 1), iS >= 85 ? 'ok' : iS >= 60 ? 'warn' : 'bad');
    setText('idleSub', live.idleSecs >= 3600 ? t('idleLong') : live.idleSecs >= 1800 ? t('idleMid') : live.idleSecs >= 300 ? t('idleShort') : t('idleJust'));
  }

  function renderChips() {
    var box = document.getElementById('statusChips');
    if (!box) return;
    var chips = [];
    if (state.sys) {
      if (state.sys.gaming) chips.push(t('gameOn'));
      if (state.sys.tablet) chips.push(t('tabletOn'));
      if (state.sys.gamepad) chips.push(t('padOn'));
    }
    box.classList.toggle('hidden', chips.length === 0);
    box.textContent = '';
    for (var i = 0; i < chips.length; i++) {
      var s = document.createElement('span');
      s.textContent = chips[i];
      box.appendChild(s);
    }
  }

  function renderCare() {
    var toggle = document.getElementById('careToggle');
    if (toggle) toggle.checked = !!state.prefs.careEnabled;
    var body = document.getElementById('careBody');
    if (body) body.classList.toggle('hidden', !state.hasBattery);
    // 台式机 / 未提供电量：整张电量卡一起收起
    var card = document.getElementById('cardBattery');
    if (card) card.classList.toggle('hidden', !state.hasBattery);
    setText('highPct', state.prefs.highPct + '%');
    setText('lowPct', state.prefs.lowPct + '%');
    drawSpark();
  }

  function renderDockChecks() {
    var box = document.getElementById('dockChecks');
    if (!box) return;
    var inputs = box.querySelectorAll('input[type="checkbox"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].checked = state.prefs.dockMetrics.indexOf(inputs[i].value) >= 0;
    }
  }

  function renderReminders() {
    var d = document.getElementById('dailyToggle');
    if (d) d.checked = !!state.prefs.dailyEnabled;
    var dt = document.getElementById('dailyTime');
    if (dt) dt.value = state.prefs.dailyTime;
    var s = document.getElementById('idleToggle');
    if (s) s.checked = !!state.prefs.sedentaryEnabled;
    setText('idleMin', state.prefs.sedentaryMinutes + 'min');
  }

  function renderHistory() {
    var list = document.getElementById('histList');
    if (!list) return;
    list.textContent = '';
    var checks = state.store.checks || [];
    if (!checks.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = t('histEmpty');
      list.appendChild(li);
      return;
    }
    for (var i = checks.length - 1; i >= 0 && i > checks.length - 6; i--) {
      var c = checks[i];
      var row = document.createElement('li');
      var sc = document.createElement('span');
      sc.className = 'h-score';
      sc.textContent = String(c.score);
      var mid = document.createElement('span');
      mid.textContent = ' 🔋' + (c.battery === null || c.battery === undefined ? '—' : c.battery + '%') + ' · ⌨️' + c.cpm + ' · 🎯' + c.focusMin + 'min';
      var tm = document.createElement('span');
      tm.className = 'h-time';
      tm.textContent = c.time;
      row.appendChild(sc); row.appendChild(mid); row.appendChild(tm);
      list.appendChild(row);
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.add('hidden'); }, 3200);
  }

  /* ---------- 电量历史与迷你曲线 ---------- */
  function dayKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function sampleBattery(now) {
    if (!state.hasBattery || !state.sys || state.sys.pct === null || state.sys.pct === undefined) return;
    if (now - state.lastBattSampleAt < BATT_SAMPLE_GAP_MS) return;
    state.lastBattSampleAt = now;
    var d = new Date(now);
    var key = dayKey(d);
    var arr = state.store.battHist[key] || (state.store.battHist[key] = []);
    arr.push([d.getHours() * 60 + d.getMinutes(), state.sys.pct, state.sys.charging ? 1 : 0]);
    if (arr.length > 300) arr.splice(0, arr.length - 300); // 单日封顶，防膨胀
    saveStore();
    drawSpark();
  }

  function drawSpark() {
    var cv = document.getElementById('battSpark');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    var today = state.store.battHist[dayKey(new Date())];
    if (!today || today.length < 2) {
      ctx.fillStyle = '#a5b4c2';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('sparkEmpty'), w / 2, h / 2);
      return;
    }
    var pad = 10;
    function px(min) { return pad + (min / 1440) * (w - pad * 2); }
    function py(p) { return pad + (1 - p / 100) * (h - pad * 2); }
    // 目标区间底色
    ctx.fillStyle = 'rgba(67,197,158,0.08)';
    ctx.fillRect(pad, py(state.prefs.highPct), w - pad * 2, py(state.prefs.lowPct) - py(state.prefs.highPct));
    // 低电量线
    ctx.strokeStyle = 'rgba(232,122,144,0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad, py(state.prefs.lowPct));
    ctx.lineTo(w - pad, py(state.prefs.lowPct));
    ctx.stroke();
    ctx.setLineDash([]);
    // 充电段用实心圆点标记
    ctx.strokeStyle = '#5aa9e6';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (var i = 0; i < today.length; i++) {
      var x = px(today[i][0]), y = py(today[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#43c59e';
    for (var j = 0; j < today.length; j++) {
      if (today[j][2]) {
        ctx.beginPath();
        ctx.arc(px(today[j][0]), py(today[j][1]), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ---------- 电量养护提醒（窗口开启时实时生效） ---------- */
  function batteryCareTick() {
    if (!state.prefs.careEnabled || !state.hasBattery || !state.sys) return;
    var pct = state.sys.pct;
    if (pct === null || pct === undefined) return;
    if (state.sys.charging && pct >= state.prefs.highPct && !state.notifiedHigh) {
      state.notifiedHigh = true;
      state.notifiedLow = false;
      skillBubble(fmt(t('bubbleHigh'), { pct: pct }), 'lime', 'happy', 'notice');
    } else if (!state.sys.charging && pct <= state.prefs.lowPct && !state.notifiedLow) {
      state.notifiedLow = true;
      state.notifiedHigh = false;
      skillBubble(fmt(t('bubbleLow'), { pct: pct }), 'amber', 'curious', 'alert');
    } else if (state.sys.charging && pct < state.prefs.highPct - 5) {
      state.notifiedHigh = false;
    } else if (!state.sys.charging && pct > state.prefs.lowPct + 5) {
      state.notifiedLow = false;
    }
  }

  function skillBubble(title, accent, reaction, sfx) {
    var ks = window.KuroSkill;
    if (!ks || !ks.bubble || typeof ks.bubble.show !== 'function') return;
    try {
      var res = ks.bubble.show({
        title: title,
        icon: '🩺',
        accent: accent || 'violet',
        ttlMs: 12000,
        reaction: reaction,
        sfx: sfx
      });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function petDo(action) {
    var ks = window.KuroSkill;
    if (!ks || !ks.pet || typeof ks.pet.react !== 'function') return;
    try {
      var res = ks.pet.react(action, { durationMs: 4000 });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function petSfx(name) {
    var ks = window.KuroSkill;
    if (!ks || !ks.pet || typeof ks.pet.playSfx !== 'function') return;
    try {
      var res = ks.pet.playSfx(name);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  /* ---------- 立即体检 ---------- */
  function runCheckup(manual) {
    if (state.busy) return;
    state.busy = true;
    Promise.all([pollLive(), pollSys()]).then(function () {
      state.busy = false;
      var ck = computeCheckup();
      state.lastScore = ck.score;
      state.lastGrade = ck.grade;
      var d = new Date();
      var hasB = state.hasBattery && state.sys && state.sys.pct !== null && state.sys.pct !== undefined;
      state.store.checks.push({
        t: Date.now(),
        time: pad2(d.getHours()) + ':' + pad2(d.getMinutes()),
        score: ck.score,
        battery: hasB ? state.sys.pct : null,
        cpm: ck.live.cpm,
        focusMin: Math.floor(ck.live.focusSecs / 60),
        idleMin: Math.floor(ck.live.idleSecs / 60)
      });
      saveStore();
      renderAll();
      if (manual && state.host) {
        // 亮点与待改进：取子项得分最高与最低
        var sorted = ck.parts.slice().sort(function (a, b) { return b.score - a.score; });
        var best = itemText(sorted[0], ck.live);
        var worst = itemText(sorted[sorted.length - 1], ck.live);
        var ks = window.KuroSkill;
        if (ks && ks.bubble && typeof ks.bubble.show === 'function') {
          try {
            var res = ks.bubble.show({
              title: fmt(t('bubbleCheckTitle'), { score: ck.score }),
              sub: fmt(t('bubbleCheckSub'), { best: best, worst: worst }),
              icon: '🩺',
              accent: ck.grade.cls === 'good' ? 'lime' : 'amber',
              ttlMs: 14000,
              reaction: 'cheer',
              sfx: 'chime'
            });
            if (res && typeof res.catch === 'function') res.catch(function () {});
          } catch (e2) {}
        }
        petDo('happy');
        petSfx('chime');
        showToast(fmt(t('toastChecked'), { score: ck.score }));
      }
    }).catch(function () { state.busy = false; });
  }

  function itemText(part, live) {
    var d = I18N[state.lang];
    if (part.key === 'battery') return '🔋 ' + (state.sys && state.sys.pct !== null && state.sys.pct !== undefined ? state.sys.pct + '%' : '—');
    if (part.key === 'cpm') return '⌨️ ' + live.cpm + ' cpm';
    if (part.key === 'focus') return '🎯 ' + Math.floor(live.focusSecs / 60) + ' min';
    return '💤 ' + Math.floor(live.idleSecs / 60) + ' min';
  }

  /* ---------- 宿主托管提醒（关窗照常运行） ---------- */
  function hostReminderApi() {
    var ks = window.KuroSkill;
    if (!ks || !ks.reminder || typeof ks.reminder.set !== 'function') return null;
    return ks.reminder;
  }

  function hostRuleSpecs() {
    var specs = [];
    if (state.prefs.dailyEnabled) {
      specs.push({
        id: HOST_DAILY_ID,
        kind: 'daily',
        time: state.prefs.dailyTime,
        enabled: true,
        title: t('bubbleDailyTitle'),
        sub: '',
        icon: '🩺',
        accent: 'violet',
        actionLabel: t('btnCheck'),
        ttlMs: 16000,
        reaction: 'cheer',
        sfx: 'chime'
      });
    }
    if (state.prefs.sedentaryEnabled) {
      specs.push({
        id: HOST_SEDENTARY_ID,
        kind: 'focus_streak',
        thresholdMinutes: clamp(state.prefs.sedentaryMinutes, 15, 240),
        enabled: true,
        title: state.lang === 'zh' ? '🧘 久坐提醒' : '🧘 Sedentary reminder',
        sub: state.lang === 'zh' ? '连续工作 ' + state.prefs.sedentaryMinutes + ' 分钟啦，起身活动一下' : 'You have been working ' + state.prefs.sedentaryMinutes + ' min — stretch a bit',
        icon: '🧘',
        accent: 'amber',
        actionLabel: state.lang === 'zh' ? '起身啦' : 'Stretch',
        ttlMs: 14000,
        reaction: 'stretch',
        sfx: 'notice'
      });
    }
    return specs;
  }

  function syncHostReminders() {
    var rem = hostReminderApi();
    if (!rem) return;
    var desired = hostRuleSpecs();
    var sig = '';
    try { sig = JSON.stringify(desired); } catch (e) { sig = ''; }
    if (sig === state.hostSig) return;
    state.hostSig = sig;
    try {
      var r0 = rem.remove(HOST_DAILY_ID);
      var r1 = rem.remove(HOST_SEDENTARY_ID);
      var pre = Promise.all([
        r0 && typeof r0.then === 'function' ? r0 : Promise.resolve(),
        r1 && typeof r1.then === 'function' ? r1 : Promise.resolve()
      ]);
      var chain = pre.then(function () {
        var jobs = [];
        for (var i = 0; i < desired.length; i++) {
          var p = rem.set(desired[i]);
          if (p && typeof p.catch === 'function') p.catch(function () {});
          jobs.push(p);
        }
        return Promise.all(jobs);
      });
      if (chain && typeof chain.catch === 'function') {
        chain.catch(function () { state.hostSig = ''; });
      }
    } catch (e) {
      state.hostSig = '';
    }
  }

  /* ---------- Dock 轮播 ---------- */
  function dockMetricPayload(key) {
    var live = liveInfo();
    var score = state.lastScore;
    if (score === null || score === undefined) score = computeCheckup().score;
    if (key === 'battery' && state.hasBattery && state.sys && state.sys.pct !== null && state.sys.pct !== undefined) {
      var pct = state.sys.pct;
      return {
        value: String(pct),
        unit: '%',
        badge: state.sys.charging ? '⚡' : '',
        tooltip: (state.sys.charging ? t('charging') : t('onBattery')) + ' · ' + pct + '%',
        progress: clamp(pct / 100, 0, 1),
        accent: state.sys.charging ? 'lime' : pct <= state.prefs.lowPct ? 'amber' : 'violet'
      };
    }
    if (key === 'cpm') {
      return { value: String(live.cpm), unit: ' cpm', tooltip: t('mTyping') + ' · ' + live.cpm + ' cpm', accent: 'violet' };
    }
    if (key === 'focus') {
      return { value: String(Math.floor(live.focusSecs / 60)), unit: ' min', tooltip: t('mFocus') + ' · ' + Math.floor(live.focusSecs / 60) + ' min', accent: 'lime' };
    }
    var g = gradeOf(score);
    return {
      value: String(score),
      unit: '/100',
      badge: t(g.key),
      tooltip: t('title') + ' · ' + score + '/100',
      accent: g.cls === 'good' ? 'lime' : 'amber'
    };
  }

  function syncDock() {
    var ks = window.KuroSkill;
    if (!ks || !ks.dock || typeof ks.dock.set !== 'function') return;
    var keys = state.prefs.dockMetrics;
    if (!keys.length) return;
    var key = keys[state.dockIdx % keys.length];
    state.dockIdx = (state.dockIdx + 1) % Math.max(1, keys.length);
    var payload = dockMetricPayload(key);
    payload._k = key;
    var sig = '';
    try { sig = JSON.stringify(payload); } catch (e) { return; }
    if (sig === state.dockSig) return;
    state.dockSig = sig;
    delete payload._k;
    try {
      var res = ks.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function startDockTimer() {
    if (state.dockTimer) window.clearInterval(state.dockTimer);
    state.dockTimer = window.setInterval(syncDock, DOCK_CYCLE_MS);
    syncDock();
  }

  /* ---------- 猫快照 ---------- */
  // 没有拿到快照前隐藏头像框，避免出现裂图
  function fallbackCatSvg() {
    var img = document.getElementById('catImg');
    if (img) {
      img.style.display = 'none';
      img.removeAttribute('src');
    }
  }

  function captureCat() {
    var ks = window.KuroSkill;
    if (!ks || !ks.pet || typeof ks.pet.captureSnapshot !== 'function') return Promise.resolve();
    return ks.pet.captureSnapshot({ pose: 'current', width: 480, height: 480 }).then(function (res) {
      if (!res || !res.dataUrl) return;
      state.catUrl = res.dataUrl;
      var img = document.getElementById('catImg');
      if (img) { img.src = res.dataUrl; img.style.display = ''; }
    }).catch(function () {});
  }

  /* ---------- 1080×1440 体检报告卡 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h) {
    var iw = img.width || img.naturalWidth;
    var ih = img.height || img.naturalHeight;
    if (!iw || !ih) return;
    var scale = Math.max(w / iw, h / ih);
    var dw = iw * scale, dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  // 等待猫快照解码完成再绘制，避免导出图留白
  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catUrl) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve(img.complete && img.naturalWidth ? img : null);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = state.catUrl;
    });
  }

  function buildPoster(catImg) {
    var ck = computeCheckup();
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var zh = state.lang === 'zh';

    // 背景
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#eef6fc');
    bg.addColorStop(1, '#e6f4ec');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 标题
    ctx.fillStyle = '#2c3e50';
    ctx.font = '700 64px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🩺 ' + t('title'), 72, 130);
    var d = new Date();
    ctx.fillStyle = '#7b8a9a';
    ctx.font = '30px "Segoe UI", sans-serif';
    ctx.fillText(d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '  ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()), 74, 182);

    // 猫快照由调用方等待解码完成后传入，这里直接绘制
    if (catImg) {
      ctx.save();
      roundRect(ctx, W - 380, 250, 300, 300, 40);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      drawCover(ctx, catImg, W - 380, 250, 300, 300);
      ctx.restore();
    }

    // 健康分大环
    var cx = 300, cy = 420, r = 150;
    ctx.lineWidth = 30;
    ctx.strokeStyle = '#e3edf4';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    var g = ck.grade;
    ctx.strokeStyle = g.cls === 'good' ? '#43c59e' : g.cls === 'warn' ? '#f2a35e' : '#e87a90';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (ck.score / 100));
    ctx.stroke();
    ctx.fillStyle = '#2c3e50';
    ctx.font = '800 120px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(ck.score), cx, cy + 30);
    ctx.fillStyle = '#7b8a9a';
    ctx.font = '34px "Segoe UI", sans-serif';
    ctx.fillText('/ 100 · ' + t(g.key), cx, cy + 96);

    // 指标条
    var rows = [];
    var pct = state.hasBattery && state.sys && state.sys.pct !== null && state.sys.pct !== undefined ? state.sys.pct : null;
    rows.push({ emoji: '🔋', label: t('mBattery'), val: pct === null ? '—' : pct + '%' + (state.sys && state.sys.charging ? ' ⚡' : ''), score: batteryScore() });
    rows.push({ emoji: '⌨️', label: t('mTyping'), val: ck.live.cpm + ' cpm', score: cpmScore(ck.live.cpm, ck.live.idleSecs) });
    rows.push({ emoji: '🎯', label: t('mFocus'), val: Math.floor(ck.live.focusSecs / 60) + ' min', score: focusScore(ck.live.focusSecs) });
    rows.push({ emoji: '💤', label: t('mIdle'), val: Math.floor(ck.live.idleSecs / 60) + ' min', score: idleScore(ck.live.idleSecs) });
    var rowY = 700;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2c3e50';
      ctx.font = '600 36px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(row.emoji + ' ' + row.label, 90, rowY);
      ctx.textAlign = 'right';
      ctx.fillText(row.val, W - 90, rowY);
      // bar
      var bx = 90, bw = W - 180, by = rowY + 24, bh = 20;
      roundRect(ctx, bx, by, bw, bh, 10);
      ctx.fillStyle = '#e3edf4';
      ctx.fill();
      var sc = row.score === null ? 0 : row.score;
      if (sc > 0) {
        roundRect(ctx, bx, by, bw * (sc / 100), bh, 10);
        ctx.fillStyle = sc >= 85 ? '#43c59e' : sc >= 60 ? '#f2a35e' : '#e87a90';
        ctx.fill();
      }
      rowY += 110;
    }

    // 今日电量曲线
    var sparkTop = rowY + 10;
    roundRect(ctx, 72, sparkTop, W - 144, 220, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    var today = state.store.battHist[dayKey(new Date())];
    if (today && today.length >= 2) {
      var pad = 34;
      function px(min) { return 72 + pad + (min / 1440) * (W - 144 - pad * 2); }
      function py(p) { return sparkTop + pad + (1 - p / 100) * (220 - pad * 2); }
      ctx.strokeStyle = '#5aa9e6';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var k = 0; k < today.length; k++) {
        var x = px(today[k][0]), y = py(today[k][1]);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = '#a5b4c2';
      ctx.font = '28px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('sparkEmpty'), W / 2, sparkTop + 120);
    }

    // 页脚
    ctx.fillStyle = '#a5b4c2';
    ctx.font = '26px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('posterFoot'), W / 2, H - 70);

    return cv.toDataURL('image/png');
  }

  function exportPoster() {
    loadCatImage().then(function (catImg) {
      try {
        var dataUrl = buildPoster(catImg);
        var fname = 'pc-checkup-' + dayKey(new Date()) + '.png';
        var ks = window.KuroSkill;
        if (ks && ks.image && typeof ks.image.savePng === 'function') {
          var p = ks.image.savePng(dataUrl, fname).then(function () {
            showToast(t('toastSaved'));
          }).catch(function () {
            if (ks.image.copyPng) {
              return ks.image.copyPng(dataUrl).then(function () { showToast(t('toastCopied')); }).catch(function () {});
            }
          });
          if (p && typeof p.catch === 'function') p.catch(function () {});
          return;
        }
        // 浏览器预览环境：本地下载
        var a = document.createElement('a');
        a.href = dataUrl;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (e) {
        showToast(t('toastExportFail'));
      }
    });
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    function on(id, ev, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    }

    on('btnCheck', 'click', function () { runCheckup(true); });
    on('btnExport', 'click', exportPoster);
    on('careToggle', 'change', function () {
      state.prefs.careEnabled = this.checked;
      saveStore();
    });
    on('dailyToggle', 'change', function () {
      state.prefs.dailyEnabled = this.checked;
      saveStore();
      syncHostReminders();
    });
    on('idleToggle', 'change', function () {
      state.prefs.sedentaryEnabled = this.checked;
      saveStore();
      syncHostReminders();
    });
    on('dailyTime', 'change', function () {
      if (/^\d{2}:\d{2}$/.test(this.value)) {
        state.prefs.dailyTime = this.value;
        saveStore();
        syncHostReminders();
      }
    });

    var box = document.getElementById('dockChecks');
    if (box) {
      box.addEventListener('change', function () {
        var keys = [];
        var inputs = box.querySelectorAll('input[type="checkbox"]');
        for (var i = 0; i < inputs.length; i++) {
          if (inputs[i].checked) keys.push(inputs[i].value);
        }
        if (!keys.length) {
          showToast(state.lang === 'zh' ? '至少保留一项哦' : 'Keep at least one metric');
          inputs[0].checked = true;
          keys = [inputs[0].value];
        }
        // 按固定顺序归一，避免轮播顺序抖动
        state.prefs.dockMetrics = METRIC_KEYS.filter(function (k) { return keys.indexOf(k) >= 0; });
        state.dockIdx = 0;
        state.dockSig = '';
        saveStore();
        syncDock();
      });
    }

    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.stepper button') : null;
      if (!btn) return;
      var step = safeInt(btn.getAttribute('data-step'), 0);
      var target = btn.getAttribute('data-target');
      if (!step || !target) return;
      if (target === 'highPct') {
        state.prefs.highPct = clamp(state.prefs.highPct + step, 50, 100);
        if (state.prefs.highPct <= state.prefs.lowPct + 5) state.prefs.lowPct = state.prefs.highPct - 5;
      } else if (target === 'lowPct') {
        state.prefs.lowPct = clamp(state.prefs.lowPct + step, 5, 60);
        if (state.prefs.lowPct >= state.prefs.highPct - 5) state.prefs.highPct = state.prefs.lowPct + 5;
      } else if (target === 'idleMin') {
        state.prefs.sedentaryMinutes = clamp(state.prefs.sedentaryMinutes + step, 15, 240);
      }
      saveStore();
      renderCare();
      renderReminders();
      syncHostReminders();
    });
  }

  /* ---------- 心跳 ---------- */
  function tick() {
    pollLive();
    pollSys();
    window.setTimeout(function () {
      renderMetrics();
      renderChips();
      renderHero();
      batteryCareTick();
      sampleBattery(Date.now());
      renderHistory();
    }, 600);
  }

  /* ---------- 启动 ---------- */
  function applyLang(init) {
    var loc = '';
    if (init && typeof init.locale === 'string') loc = init.locale;
    else if (navigator && navigator.language) loc = navigator.language;
    state.lang = String(loc || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en-US';
    // 应用到 data-i18n 节点
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (key && I18N[state.lang][key]) nodes[i].textContent = I18N[state.lang][key];
    }
  }

  function seedDemo() {
    state.live = { cpm: 86, keysLast10s: 14, keysLast60s: 86, activeSessionSecs: 1620, idleSecs: 240 };
    state.sys = { pct: 66, charging: false, gaming: false, tablet: false, gamepad: false, idleSecs: 240 };
    state.hasBattery = true;
    state.lastScore = computeCheckup().score;
    var today = dayKey(new Date());
    var base = [[540, 92, 1], [570, 96, 1], [600, 99, 0], [660, 88, 0], [720, 80, 0], [780, 74, 0], [840, 66, 0]];
    state.store.battHist[today] = base;
    state.store.checks = [
      { t: Date.now() - 86400000, time: '18:02', score: 88, battery: 78, cpm: 120, focusMin: 52, idleMin: 6 },
      { t: Date.now() - 172800000, time: '17:45', score: 76, battery: 41, cpm: 64, focusMin: 18, idleMin: 47 }
    ];
    // 演示用小猫头像（内联 data URI，纯本地）
    var catSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
      + '<rect width="120" height="120" fill="#eaf3fa"/>'
      + '<path d="M28 38 L34 16 L52 30 Z" fill="#3a3f4a"/><path d="M92 38 L86 16 L68 30 Z" fill="#3a3f4a"/>'
      + '<circle cx="60" cy="62" r="38" fill="#3a3f4a"/>'
      + '<ellipse cx="45" cy="58" rx="6" ry="8" fill="#ffd76e"/><ellipse cx="75" cy="58" rx="6" ry="8" fill="#ffd76e"/>'
      + '<circle cx="45" cy="60" r="2.6" fill="#2b2b2b"/><circle cx="75" cy="60" r="2.6" fill="#2b2b2b"/>'
      + '<path d="M56 72 Q60 76 64 72" stroke="#ffb3ba" stroke-width="3" fill="none" stroke-linecap="round"/>'
      + '<ellipse cx="60" cy="68" rx="4" ry="3" fill="#ffb3ba"/>'
      + '<path d="M20 66 L38 68 M20 74 L38 72 M100 66 L82 68 M100 74 L82 72" stroke="#c9d4dd" stroke-width="2.4" stroke-linecap="round"/>'
      + '</svg>';
    var img = document.getElementById('catImg');
    if (img) {
      img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(catSvg);
      img.style.display = '';
    }
    state.catUrl = img ? img.src : '';
  }

  function bootstrap() {
    fallbackCatSvg();
    bindEvents();

    if (!window.KuroSkill) {
      applyLang(null);
      applyStore(null);
      seedDemo();
      renderAll();
      window.setTimeout(function () { showToast(t('demoNote')); }, 700);
      return;
    }

    state.host = true;
    window.KuroSkill.ready().then(function (init) {
      applyLang(init);
      if (init && init.petMeta) {
        state.petName = (init.petMeta && (init.petMeta.name || init.petMeta.petName)) || '';
      }
      return loadStore();
    }).then(function (raw) {
      applyStore(raw);
      renderAll();
      return captureCat();
    }).then(function () {
      runCheckup(false);
      if (state.tickTimer) window.clearInterval(state.tickTimer);
      state.tickTimer = window.setInterval(tick, TICK_MS);
      tick();
      startDockTimer();
      syncHostReminders();
      if (window.KuroSkill.on) {
        window.KuroSkill.on('pet-changed', function () { captureCat(); });
      }
    }).catch(function () {
      renderAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
