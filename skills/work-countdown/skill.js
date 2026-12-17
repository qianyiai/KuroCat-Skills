(function () {
  'use strict';

  var STORAGE_KEY = 'cfg';
  var DEFAULT_CFG = { start: '08:00', end: '17:30', remind: true, autoOpen: false };
  var TICK_MS = 1000;

  var state = {
    cfg: copy(DEFAULT_CFG),
    today: null,
    locale: 'zh-CN',
    petName: 'KuroCat',
    timer: null,
    lastDockKey: '',
    lastDockPhase: '',
    lastProgressBucket: -1,
    notifiedOffDate: ''
  };

  function copy(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function $(id) {
    return document.getElementById(id);
  }

  function api() {
    return (typeof window !== 'undefined' && window.KuroSkill) || null;
  }

  function toMin(text) {
    if (typeof text !== 'string') return null;
    var parts = text.split(':');
    if (parts.length !== 2) return null;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function toHHMM(minutes) {
    var v = ((minutes % 1440) + 1440) % 1440;
    var h = Math.floor(v / 60);
    var m = v % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function fmtLeft(minutes) {
    if (minutes < 0) minutes = 0;
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    if (h <= 0) return m + ' 分钟';
    return h + ' 小时 ' + (m < 10 ? '0' + m : m) + ' 分';
  }

  function fmtClock(minutes) {
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    return h + '小时' + (m < 10 ? '0' + m : m) + '分';
  }

  function nowMinutes() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  function todayIso() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function isZh() {
    return String(state.locale || 'zh-CN').toLowerCase().indexOf('zh') === 0;
  }

  function todayTsAt(minutes) {
    var d = new Date();
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return d.getTime();
  }

  function fmtHMS(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return h > 0 ? h + ':' + p(m) + ':' + p(s) : p(m) + ':' + p(s);
  }

  function buildOffBubble(startText, endText) {
    if (!state.cfg.remind) return undefined;
    var zh = isZh();
    return {
      icon: '🎉',
      title: zh ? '到点下班啦！' : 'Clock-out time!',
      sub: zh ? '今天 ' + startText + ' - ' + endText + ' 顺利收工' : startText + ' - ' + endText + ' shift complete',
      actionLabel: zh ? '看今日活跃' : 'View stats',
      accent: 'lime',
      ttlMs: 25000
    };
  }

  function syncDock(force) {
    var k = api();
    if (!k || !k.dock || typeof k.dock.set !== 'function') return;
    var startMin = toMin(state.cfg.start);
    var endMin = toMin(state.cfg.end);
    if (startMin === null) startMin = toMin(DEFAULT_CFG.start);
    if (endMin === null) endMin = toMin(DEFAULT_CFG.end);
    if (endMin <= startMin) endMin = startMin + 60;

    var startText = toHHMM(startMin);
    var endText = toHHMM(endMin);
    var startTs = todayTsAt(startMin);
    var endTs = todayTsAt(endMin);
    var now = Date.now();
    var zh = isZh();
    var supportsCountdown = !!k.dock.supportsCountdown;
    var supportsProgress = !!k.dock.supportsProgress;

    var phase = now < startTs ? 'before' : now >= endTs ? 'off' : 'working';
    var progress = phase === 'off' ? 1 : phase === 'before' ? 0 : Math.max(0, Math.min(1, (now - startTs) / Math.max(1, endTs - startTs)));
    var progBucket = Math.floor(progress * 20);

    if (
      !force &&
      supportsCountdown &&
      phase === state.lastDockPhase &&
      (phase === 'off' || !supportsProgress || progBucket === state.lastProgressBucket)
    ) {
      return;
    }

    var payload;
    if (phase === 'before') {
      payload = {
        value: fmtHMS(startTs - now),
        unit: zh ? '上班' : 'start',
        badge: zh ? '待上班' : 'Soon',
        accent: 'violet',
        tooltip: zh ? '今天 ' + startText + ' 上班 · ' + endText + ' 收工' : 'Starts ' + startText + ' · Ends ' + endText
      };
      if (supportsProgress) payload.progress = 0;
      if (supportsCountdown) {
        payload.countdownTo = startTs;
        payload.onFinishNext = {
          value: fmtHMS(endTs - startTs),
          unit: zh ? '下班' : 'left',
          badge: zh ? '工作中' : 'Work',
          accent: 'amber',
          tooltip: zh ? '预计 ' + endText + ' 收工 · 点击查看下班倒计时' : 'Clock-out ' + endText + ' · Click to open',
          progress: 0,
          countdownTo: endTs,
          onFinish: 'keep',
          onFinishBubble: buildOffBubble(startText, endText)
        };
      }
    } else if (phase === 'working') {
      payload = {
        value: fmtHMS(endTs - now),
        unit: zh ? '下班' : 'left',
        badge: zh ? '工作中' : 'Work',
        accent: 'amber',
        tooltip: zh ? '预计 ' + endText + ' 收工 · 已完成 ' + Math.round(progress * 100) + '%' : 'Clock-out ' + endText + ' · ' + Math.round(progress * 100) + '%'
      };
      if (supportsProgress) payload.progress = progress;
      if (supportsCountdown) {
        payload.countdownTo = endTs;
        var offBubble = buildOffBubble(startText, endText);
        if (offBubble) payload.onFinishBubble = offBubble;
        payload.onFinishNext = {
          value: zh ? '已下班' : 'Off work',
          badge: zh ? '收工啦' : 'Done',
          accent: 'lime',
          progress: 1,
          tooltip: zh ? '今天已收工 · 点击查看今日活跃' : 'Shift done · Click to view stats'
        };
      }
    } else {
      payload = {
        value: zh ? '已下班' : 'Off work',
        badge: zh ? '收工啦' : 'Done',
        accent: 'lime',
        tooltip: zh ? '今天 ' + startText + ' - ' + endText + ' 已走完 · 点击查看今日活跃' : 'Shift ' + startText + ' - ' + endText + ' complete'
      };
      if (supportsProgress) payload.progress = 1;
      if (state.lastDockPhase === 'working' && state.cfg.remind && state.notifiedOffDate !== todayIso()) {
        state.notifiedOffDate = todayIso();
        if (k.bubble && typeof k.bubble.show === 'function') {
          var b = buildOffBubble(startText, endText);
          if (b) {
            try {
              var br = k.bubble.show(b);
              if (br && typeof br.catch === 'function') br.catch(function () {});
            } catch (e) {}
          }
        }
      }
    }

    var key = [
      phase,
      payload.countdownTo || payload.value,
      payload.unit || '',
      payload.badge || '',
      typeof payload.progress === 'number' ? payload.progress.toFixed(2) : '',
      state.cfg.remind ? '1' : '0'
    ].join('|');
    state.lastDockPhase = phase;
    state.lastProgressBucket = progBucket;
    if (!force && key === state.lastDockKey) return;
    state.lastDockKey = key;
    try {
      var res = k.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function handleWindowUnload() {
    var k = api();
    if (!k || !k.dock || typeof k.dock.set !== 'function') return;
    if (k.dock.supportsCountdown) {
      syncDock(true);
      return;
    }
    var startMin = toMin(state.cfg.start);
    var endMin = toMin(state.cfg.end);
    if (startMin === null) startMin = toMin(DEFAULT_CFG.start);
    if (endMin === null) endMin = toMin(DEFAULT_CFG.end);
    if (endMin <= startMin) endMin = startMin + 60;
    var now = Date.now();
    var startTs = todayTsAt(startMin);
    var endTs = todayTsAt(endMin);
    var zh = isZh();
    if (now >= startTs && now < endTs) {
      try {
        k.dock.set({
          value: toHHMM(endMin),
          unit: zh ? '下班' : 'off',
          badge: zh ? '工作中' : 'Work',
          accent: 'amber',
          tooltip: zh ? '预计 ' + toHHMM(endMin) + ' 下班 · 点击打开' : 'Clock-out ' + toHHMM(endMin)
        });
      } catch (e) {}
    } else if (now < startTs) {
      try {
        k.dock.set({
          value: toHHMM(startMin),
          unit: zh ? '上班' : 'start',
          badge: zh ? '待上班' : 'Soon',
          accent: 'violet',
          tooltip: zh ? '今天 ' + toHHMM(startMin) + ' 上班' : 'Starts ' + toHHMM(startMin)
        });
      } catch (e) {}
    }
  }

  function showToast(text) {
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(function () {
      el.hidden = true;
    }, 1800);
  }

  /* ---------- 提醒配置同步：交给客户端内核的工作日提醒 ---------- */
  function syncWorkdayConfig() {
    var k = api();
    if (!k || !k.activity || typeof k.activity.setWorkdayConfig !== 'function') return;
    var endText = toHHMM(toMin(state.cfg.end) === null ? toMin(DEFAULT_CFG.end) : toMin(state.cfg.end));
    k.activity
      .setWorkdayConfig({
        enabled: !!state.cfg.remind,
        clockOutTime: endText,
        autoOpen: !!state.cfg.autoOpen
      })
      .catch(function () {});
  }

  function saveCfg() {
    var k = api();
    if (!k || !k.storage) return;
    k.storage.set(STORAGE_KEY, state.cfg).catch(function () {});
  }

  /* ---------- 渲染 ---------- */
  function renderCountdown() {
    var startMin = toMin(state.cfg.start);
    var endMin = toMin(state.cfg.end);
    if (startMin === null) startMin = toMin(DEFAULT_CFG.start);
    if (endMin === null) endMin = toMin(DEFAULT_CFG.end);

    var now = nowMinutes();
    var label = $('hero-label');
    var pill = $('hero-pill');
    var timeEl = $('hero-time');
    var subEl = $('hero-sub');
    var fill = $('bar-fill');
    var pctEl = $('bar-pct');
    var noteEl = $('bar-note');
    var workedEl = $('tile-worked');

    $('bar-start').textContent = toHHMM(startMin);
    $('bar-end').textContent = toHHMM(endMin);

    var total = endMin - startMin;
    if (total <= 0) total = 60;

    if (now < startMin) {
      document.body.setAttribute('data-state', 'before');
      label.textContent = '距上班';
      pill.textContent = '还没开始';
      timeEl.textContent = fmtLeft(startMin - now);
      subEl.textContent = '今天 ' + toHHMM(startMin) + ' 开始，' + toHHMM(endMin) + ' 收工';
      fill.style.width = '0%';
      pctEl.textContent = '0%';
      noteEl.textContent = '还没到上班时间';
      if (workedEl) workedEl.textContent = '0小时00分';
      return;
    }

    if (now >= endMin) {
      document.body.setAttribute('data-state', 'off');
      label.textContent = '今天已下班';
      pill.textContent = '收工啦';
      timeEl.textContent = '+' + fmtLeft(now - endMin);
      subEl.textContent = '已经多待了 ' + fmtLeft(now - endMin) + '，早点回家吧';
      fill.style.width = '100%';
      pctEl.textContent = '100%';
      noteEl.textContent = '今天的 ' + toHHMM(startMin) + ' - ' + toHHMM(endMin) + ' 已走完';
      if (workedEl) workedEl.textContent = fmtClock(total);
      return;
    }

    var done = now - startMin;
    var pct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
    document.body.setAttribute('data-state', 'working');
    label.textContent = '距下班';
    pill.textContent = '工作中';
    timeEl.textContent = fmtLeft(endMin - now);
    subEl.textContent = '预计 ' + toHHMM(endMin) + ' 收工';
    fill.style.width = pct + '%';
    pctEl.textContent = pct + '%';
    noteEl.textContent = '已完成今天的 ' + pct + '%';
    if (workedEl) workedEl.textContent = fmtClock(done);
  }

  function renderHours() {
    var wrap = $('hours');
    if (!wrap) return;
    var keys = (state.today && state.today.hourlyKeys) || [];
    var clicks = (state.today && state.today.hourlyClicks) || [];
    var values = [];
    var max = 0;
    for (var i = 0; i < 24; i++) {
      var v = (keys[i] || 0) + (clicks[i] || 0);
      values.push(v);
      if (v > max) max = v;
    }
    var hourNow = new Date().getHours();
    var html = '';
    for (var h = 0; h < 24; h++) {
      var ratio = max > 0 ? values[h] / max : 0;
      var height = values[h] > 0 ? Math.max(6, Math.round(ratio * 64)) : 3;
      var cls = 'hour-bar';
      if (values[h] > 0) cls += ' on';
      if (h === hourNow) cls += ' now';
      html += '<span class="' + cls + '" style="height:' + height + 'px" title="' + h + ':00"></span>';
    }
    wrap.innerHTML = html;
    var sub = $('hours-sub');
    if (sub) sub.textContent = max > 0 ? '峰值 ' + max + ' 次/时' : '今天还没有记录';
  }

  function renderTiles() {
    var keysEl = $('tile-keys');
    var clicksEl = $('tile-clicks');
    if (!keysEl || !clicksEl) return;
    if (!state.today) {
      keysEl.textContent = '--';
      clicksEl.textContent = '--';
      return;
    }
    keysEl.textContent = String(state.today.totalKeys || 0);
    clicksEl.textContent = String(state.today.totalClicks || 0);
  }

  function renderSwitches() {
    var remind = $('sw-remind');
    var open = $('sw-open');
    if (remind) remind.setAttribute('aria-checked', state.cfg.remind ? 'true' : 'false');
    if (open) open.setAttribute('aria-checked', state.cfg.autoOpen ? 'true' : 'false');
  }

  function renderInputs() {
    var s = $('in-start');
    var e = $('in-end');
    if (s && document.activeElement !== s) s.value = state.cfg.start;
    if (e && document.activeElement !== e) e.value = state.cfg.end;
  }

  function renderAll() {
    renderCountdown();
    renderTiles();
    renderHours();
    renderSwitches();
    renderInputs();
  }

  /* ---------- 交互 ---------- */
  function applyAndPersist() {
    saveCfg();
    syncWorkdayConfig();
    renderAll();
    syncDock(true);
  }

  function bind() {
    var s = $('in-start');
    var e = $('in-end');

    function onTimeChange() {
      var startMin = toMin(s.value);
      var endMin = toMin(e.value);
      if (startMin === null || endMin === null) {
        showToast('时间格式不对，请重新选择');
        renderInputs();
        return;
      }
      if (endMin <= startMin) {
        endMin = startMin + 60;
        showToast('下班时间不能早于上班时间，已顺延 1 小时');
      }
      state.cfg.start = toHHMM(startMin);
      state.cfg.end = toHHMM(endMin);
      applyAndPersist();
      showToast('已保存：' + state.cfg.start + ' - ' + state.cfg.end);
    }

    if (s) s.addEventListener('change', onTimeChange);
    if (e) e.addEventListener('change', onTimeChange);

    var remind = $('sw-remind');
    if (remind) {
      remind.addEventListener('click', function () {
        state.cfg.remind = !state.cfg.remind;
        applyAndPersist();
        showToast(state.cfg.remind ? '到点会提醒你' : '已关闭到点提醒');
      });
    }

    var open = $('sw-open');
    if (open) {
      open.addEventListener('click', function () {
        state.cfg.autoOpen = !state.cfg.autoOpen;
        applyAndPersist();
        showToast(state.cfg.autoOpen ? '提醒时会顺便打开面板' : '提醒时不再自动打开面板');
      });
    }

    var chips = document.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function (ev) {
        var mode = ev.currentTarget.getAttribute('data-shift');
        if (mode === 'early') {
          var startMin = toMin(state.cfg.start) || toMin(DEFAULT_CFG.start);
          var endMin = (toMin(state.cfg.end) || toMin(DEFAULT_CFG.end)) - 30;
          if (endMin <= startMin) {
            showToast('再提前就比上班还早了');
            return;
          }
          state.cfg.end = toHHMM(endMin);
        } else {
          state.cfg.start = DEFAULT_CFG.start;
          state.cfg.end = DEFAULT_CFG.end;
        }
        applyAndPersist();
        showToast('已调整为 ' + state.cfg.start + ' - ' + state.cfg.end);
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        renderAll();
        refreshToday();
      }
    });
  }

  /* ---------- 数据 ---------- */
  function refreshToday() {
    var k = api();
    if (!k || !k.activity || typeof k.activity.getDay !== 'function') {
      renderTiles();
      renderHours();
      return Promise.resolve();
    }
    return k.activity
      .getDay(null)
      .then(function (day) {
        state.today = day || null;
        renderTiles();
        renderHours();
      })
      .catch(function () {
        state.today = null;
        renderTiles();
        renderHours();
      });
  }

  function listenEvents() {
    var k = api();
    if (!k || typeof k.on !== 'function') return;
    k.on('activity-tick', function (day) {
      if (day && typeof day === 'object') {
        state.today = day;
        renderTiles();
        renderHours();
      }
    });
    k.on('pet-changed', function (meta) {
      if (meta && meta.name) {
        state.petName = String(meta.name);
      }
    });
  }

  function startTimer() {
    if (state.timer) window.clearInterval(state.timer);
    state.timer = window.setInterval(function () {
      renderCountdown();
      syncDock(false);
    }, TICK_MS);
  }

  async function boot() {
    bind();

    var k = api();
    if (k && typeof k.ready === 'function') {
      try {
        var info = await k.ready();
        if (info && info.locale) state.locale = String(info.locale);
        if (info && info.petMeta && info.petMeta.name) state.petName = String(info.petMeta.name);
      } catch (err) {
        /* 宿主握手失败也照常本地运行 */
      }
    }

    if (k && k.storage) {
      try {
        var saved = await k.storage.get(STORAGE_KEY);
        if (saved && typeof saved === 'object') {
          state.cfg = {
            start: typeof saved.start === 'string' ? saved.start : DEFAULT_CFG.start,
            end: typeof saved.end === 'string' ? saved.end : DEFAULT_CFG.end,
            remind: saved.remind !== false,
            autoOpen: saved.autoOpen === true
          };
        }
      } catch (err) {
        /* 读不到就用默认值 */
      }
    }

    renderAll();
    syncDock(true);
    startTimer();
    syncWorkdayConfig();
    refreshToday();
    listenEvents();
    window.addEventListener('beforeunload', handleWindowUnload);
    window.addEventListener('pagehide', handleWindowUnload);

    if (k && k.activity && typeof k.activity.getWorkdayConfig === 'function') {
      k.activity
        .getWorkdayConfig()
        .then(function (cfg) {
          if (cfg && cfg.enabled === false && state.cfg.remind) {
            /* 宿主侧被关过，按技能自己的设置重新打开 */
            syncWorkdayConfig();
          }
        })
        .catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();