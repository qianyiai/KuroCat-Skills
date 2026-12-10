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
    timer: null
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
    startTimer();
    syncWorkdayConfig();
    refreshToday();
    listenEvents();
    startTimer();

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