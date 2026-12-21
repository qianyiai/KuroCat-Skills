(function () {
  'use strict';

  var SDK = window.KuroSkill || null;
  var CUPS = [100, 200, 250, 300, 500, 600];
  var EYE_SECONDS = 20;
  var DEFAULTS = {
    goal: 2000,
    cupMl: 250,
    waterMins: 45,
    eyeOn: true,
    eyeMins: 20,
    standMins: 50,
    quietOn: true,
    workStart: '09:00',
    workEnd: '19:00'
  };

  var TEXT = {
    zh: {
      title: '护眼喝水搭子',
      tabs: { today: '今天', settings: '提醒设置' },
      runWork: '后台提醒运行中 · {a}–{b}',
      runAll: '后台提醒运行中 · 全天',
      runOff: '当前版本不支持后台提醒，请把 KuroCat 升级到 5.2.5+',
      leftLabel: '杯里还剩',
      metLabel: '今天喝够啦',
      drunk: '已喝 {ml} / {goal} ml',
      drunkOver: '已喝 {ml} ml · 超出 {over}',
      logCup: '💧 记一杯 {n} ml',
      undo: '撤销',
      custom: '自定义',
      eyeLabel: '次远眺',
      leftMins: '还有 {n} 分钟',
      eyeDue: '该远眺啦',
      standDue: '该起身啦',
      offHours: '下班时间，不提醒',
      vizOff: '提醒已关闭',
      standLabel: '次起身',
      eyeStart: '👀 远眺 20 秒',
      standLog: '🚶 我起来了',
      week: '近 7 天饮水',
      save: '保存并同步到后台',
      saveHint: '保存后关掉窗口也会按时在猫头顶提醒。',
      saved: '已同步，关窗也会照常提醒',
      logged: '记下 {n} ml，今天共 {t} ml',
      undone: '已撤销上一杯',
      goalMet: '🎉 今天的饮水目标达成！',
      standDone: '起身 +1，记得活动一下肩颈',
      eyeDone: '完成一次远眺 👍',
      lookFar: '看向 6 米外的远处',
      blink: '慢慢眨眼，眨完整',
      stop: '结束',
      off: '关闭',
      mins: '{n} 分钟',
      groups: { water: '💧 喝水', eye: '👀 护眼', stand: '🚶 久坐', time: '🕘 提醒时段' },
      fields: {
        goal: '每日目标 (ml)',
        cupMl: '猫旁 +1 的杯量 (ml)',
        waterMins: '喝水提醒间隔',
        eyeOn: '远眺提醒',
        eyeMins: '提醒间隔',
        standMins: '连续用电脑多久提醒起身',
        quietOn: '只在工作时段提醒',
        workStart: '开始',
        workEnd: '结束'
      },
      r: {
        eyeTitle: '👀 该远眺一下了',
        eyeSub: '看 6 米外的远处 20 秒，再慢慢完整眨眼 10 次',
        standTitle: '🚶 该起来走走了',
        standSub: '已经连续用电脑 {n} 分钟，离开屏幕 3–5 分钟，顺便看看窗外',
        waterTitle: '💧 喝口水吧',
        waterSub: '目标 {goal} ml · 点猫旁 +1 按 {cup} ml 记一杯'
      },
      dockCups: '杯',
      dockMet: '达标',
      dockTip: '今日 {ml} / {goal} ml · 远眺 {eye} · 起身 {stand}',
      quickTip: '记一杯 {n} ml（不用开窗）'
    },
    en: {
      title: 'Eye & Water Break',
      tabs: { today: 'Today', settings: 'Reminders' },
      runWork: 'Background reminders on · {a}–{b}',
      runAll: 'Background reminders on · all day',
      runOff: 'Background reminders need KuroCat 5.2.5+',
      leftLabel: 'Left in the glass',
      metLabel: 'Goal reached today',
      drunk: 'Drank {ml} / {goal} ml',
      drunkOver: 'Drank {ml} ml · {over} over',
      logCup: '💧 Log {n} ml',
      undo: 'Undo',
      custom: 'Custom',
      eyeLabel: 'look-aways',
      leftMins: '{n} min to go',
      eyeDue: 'Time to look away',
      standDue: 'Time to stand up',
      offHours: 'Off hours, no reminders',
      vizOff: 'Reminder off',
      standLabel: 'stand-ups',
      eyeStart: '👀 Look away 20s',
      standLog: '🚶 I stood up',
      week: 'Last 7 days',
      save: 'Save & sync reminders',
      saveHint: 'Once saved, reminders fire even with this window closed.',
      saved: 'Synced — reminders run with the window closed',
      logged: 'Logged {n} ml, {t} ml today',
      undone: 'Last cup removed',
      goalMet: '🎉 Water goal reached today!',
      standDone: 'Stand-up logged — roll those shoulders',
      eyeDone: 'Look-away done 👍',
      lookFar: 'Look at something 6 m away',
      blink: 'Blink slowly and fully',
      stop: 'Stop',
      off: 'Off',
      mins: '{n} min',
      groups: { water: '💧 Water', eye: '👀 Eyes', stand: '🚶 Sitting', time: '🕘 Active hours' },
      fields: {
        goal: 'Daily goal (ml)',
        cupMl: 'Dock +1 cup size (ml)',
        waterMins: 'Water reminder every',
        eyeOn: 'Look-away reminder',
        eyeMins: 'Every',
        standMins: 'Stand-up after continuous use',
        quietOn: 'Only during active hours',
        workStart: 'Start',
        workEnd: 'End'
      },
      r: {
        eyeTitle: '👀 Time to look away',
        eyeSub: 'Look 6 m away for 20 seconds, then blink slowly 10 times',
        standTitle: '🚶 Time to stand up',
        standSub: '{n} minutes at the screen — step away for 3–5 minutes',
        waterTitle: '💧 Sip some water',
        waterSub: 'Goal {goal} ml · tap +1 by the cat to log {cup} ml'
      },
      dockCups: 'cups',
      dockMet: 'Goal',
      dockTip: 'Today {ml} / {goal} ml · look-aways {eye} · stand-ups {stand}',
      quickTip: 'Log {n} ml (no window needed)'
    }
  };

  var lang = 'zh';
  var state = {
    settings: copy(DEFAULTS),
    day: null,
    history: {},
    meta: null,
    selectedCup: 250,
    customCup: '',
    eyeTimer: 0,
    host: {},
    openedAt: Date.now(),
    reminderOk: false
  };

  function copy(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function $(id) {
    return document.getElementById(id);
  }

  function d() {
    return TEXT[lang];
  }

  function fmt(s, vars) {
    Object.keys(vars || {}).forEach(function (k) {
      s = s.split('{' + k + '}').join(String(vars[k]));
    });
    return s;
  }

  function quiet(p) {
    if (p && typeof p.catch === 'function') p.catch(function () {});
    return p;
  }

  function call(fn) {
    try {
      return quiet(fn());
    } catch (e) {
      return null;
    }
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function todayIso() {
    var n = new Date();
    return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate());
  }

  function hhmm() {
    var n = new Date();
    return pad(n.getHours()) + ':' + pad(n.getMinutes());
  }

  function clampInt(v, min, max, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function validTime(v, fallback) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fallback;
  }

  function freshDay() {
    return { date: todayIso(), ml: 0, cups: 0, log: [], eye: 0, stand: 0, lastEye: 0, lastStand: 0 };
  }

  function counterKey() {
    return 'cups_' + state.day.date;
  }

  // ---------- storage ----------
  function store(key, value) {
    if (!SDK || !SDK.storage) return null;
    return call(function () { return SDK.storage.set(key, value); });
  }

  function persist() {
    store('day', state.day);
    store('history', state.history);
  }

  function rollDayIfNeeded() {
    if (state.day && state.day.date === todayIso()) return false;
    if (state.day && state.day.ml > 0) state.history[state.day.date] = state.day.ml;
    var keys = Object.keys(state.history).sort();
    while (keys.length > 14) delete state.history[keys.shift()];
    state.day = freshDay();
    persist();
    return true;
  }

  function loadAll() {
    if (!SDK || !SDK.storage || typeof SDK.storage.get !== 'function') {
      state.day = freshDay();
      return Promise.resolve();
    }
    return Promise.all([SDK.storage.get('settings'), SDK.storage.get('day'), SDK.storage.get('history')])
      .catch(function () { return [null, null, null]; })
      .then(function (res) {
        var s = res[0] || {};
        Object.keys(DEFAULTS).forEach(function (k) {
          if (s[k] !== undefined && typeof s[k] === typeof DEFAULTS[k]) state.settings[k] = s[k];
        });
        state.day = res[1] && res[1].date ? res[1] : freshDay();
        if (!Array.isArray(state.day.log)) state.day.log = [];
        if (typeof state.day.lastEye !== 'number') state.day.lastEye = 0;
        if (typeof state.day.lastStand !== 'number') state.day.lastStand = 0;
        state.history = res[2] && typeof res[2] === 'object' ? res[2] : {};
        state.selectedCup = state.settings.cupMl;
        rollDayIfNeeded();
        return reconcileCounter();
      });
  }

  // Cups added from the dock +1 while the window was closed live only in the host counter.
  function reconcileCounter(value) {
    var pending = typeof value === 'number' ? Promise.resolve(value) : Promise.resolve(call(function () { return SDK.storage.get(counterKey()); }));
    return pending
      .catch(function () { return null; })
      .then(function (v) {
        var n = Math.floor(Number(v));
        if (!isFinite(n) || n <= state.day.cups) return;
        var extra = Math.min(40, n - state.day.cups);
        for (var i = 0; i < extra; i++) addWater(state.settings.cupMl, true);
        persist();
        render();
        toast(fmt(d().logged, { n: extra * state.settings.cupMl, t: state.day.ml }));
      });
  }

  // ---------- actions ----------
  function addWater(ml, fromDock) {
    var before = state.day.ml;
    state.day.ml += ml;
    state.day.cups += 1;
    state.day.log.push({ ml: ml, t: hhmm() });
    if (state.day.log.length > 30) state.day.log = state.day.log.slice(-30);
    state.history[state.day.date] = state.day.ml;
    if (!fromDock) store(counterKey(), state.day.cups);
    if (before < state.settings.goal && state.day.ml >= state.settings.goal) {
      setTimeout(function () { toast(d().goalMet); }, 1600);
      react('cheer');
    }
  }

  function logWater() {
    rollDayIfNeeded();
    var ml = currentCup();
    if (!ml) return;
    if (CUPS.indexOf(ml) >= 0 && ml !== state.settings.cupMl) {
      state.settings.cupMl = ml;
      store('settings', state.settings);
      syncReminders();
    }
    addWater(ml, false);
    persist();
    react('happy');
    toast(fmt(d().logged, { n: ml, t: state.day.ml }));
    render();
  }

  function undoWater() {
    var last = state.day.log.pop();
    if (!last) return;
    state.day.ml = Math.max(0, state.day.ml - last.ml);
    state.day.cups = Math.max(0, state.day.cups - 1);
    state.history[state.day.date] = state.day.ml;
    store(counterKey(), state.day.cups);
    persist();
    toast(d().undone);
    render();
  }

  function currentCup() {
    if (state.selectedCup === 'custom') return clampInt(state.customCup, 10, 2000, 0);
    return state.selectedCup;
  }

  function logStand() {
    rollDayIfNeeded();
    state.day.stand += 1;
    state.day.lastStand = Date.now();
    persist();
    rearm('ewb-stand');
    react('stretch');
    toast(d().standDone);
    render();
  }

  function startEyeBreak() {
    var left = EYE_SECONDS;
    var circumference = 326.7;
    var ring = $('ewb-ring-fg');
    $('ewb-overlay').classList.remove('hidden');
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = '0';
    void ring.getBoundingClientRect();
    ring.style.transition = '';
    function tick() {
      $('ewb-ring-num').textContent = String(left);
      $('ewb-overlay-text').textContent = Math.floor((EYE_SECONDS - left) / 5) % 2 === 0 ? d().lookFar : d().blink;
      ring.style.strokeDashoffset = String(circumference * (1 - left / EYE_SECONDS));
      if (left <= 0) {
        finishEyeBreak(true);
        return;
      }
      left -= 1;
      state.eyeTimer = setTimeout(tick, 1000);
    }
    tick();
  }

  function finishEyeBreak(done) {
    clearTimeout(state.eyeTimer);
    $('ewb-overlay').classList.add('hidden');
    if (!done) return;
    rollDayIfNeeded();
    state.day.eye += 1;
    state.day.lastEye = Date.now();
    persist();
    rearm('ewb-eye');
    react('slow_blink');
    toast(d().eyeDone);
    render();
  }

  function react(action) {
    if (!SDK || !SDK.pet || typeof SDK.pet.react !== 'function') return;
    call(function () { return SDK.pet.react(action, { durationMs: 1800 }); });
  }

  // ---------- host reminders & dock ----------
  function reminderSpecs() {
    var s = state.settings;
    var r = d().r;
    var quietHours = s.quietOn ? { quietStart: s.workEnd, quietEnd: s.workStart } : {};
    var list = [];
    function add(spec, on) {
      list.push({ id: spec.id, on: on, spec: Object.assign({ enabled: true, ttlMs: 18000, sfx: 'notice' }, spec) });
    }
    add(Object.assign({
      id: 'ewb-eye', kind: 'interval', intervalMinutes: s.eyeMins,
      title: r.eyeTitle, sub: r.eyeSub, icon: '👀', accent: 'lime', reaction: 'slow_blink', sfx: 'chime'
    }, quietHours), s.eyeOn);
    add(Object.assign({
      id: 'ewb-stand', kind: 'focus_streak', thresholdMinutes: s.standMins,
      title: r.standTitle, sub: fmt(r.standSub, { n: s.standMins }), icon: '🚶', accent: 'amber', reaction: 'stretch'
    }, quietHours), s.standMins > 0);
    add(Object.assign({
      id: 'ewb-water', kind: 'interval', intervalMinutes: s.waterMins,
      title: r.waterTitle, sub: fmt(r.waterSub, { goal: s.goal, cup: s.cupMl }), icon: '💧', accent: 'sky', reaction: 'curious'
    }, quietHours), s.waterMins > 0);
    return list;
  }

  // Re-register one reminder so KuroCat's own countdown restarts from now,
  // keeping the background bubble and the panel bar on the same clock.
  function rearm(id) {
    if (!state.reminderOk) return;
    var item = reminderSpecs().filter(function (x) { return x.id === id; })[0];
    if (!item || !item.on) return;
    Promise.resolve(call(function () { return SDK.reminder.remove(id); }))
      .then(function () { return call(function () { return SDK.reminder.set(item.spec); }); })
      .then(refreshHost)
      .then(renderBreaks);
  }

  // Read KuroCat's own reminder clock (when each rule was set up / last fired).
  function refreshHost() {
    if (!state.reminderOk || typeof SDK.reminder.list !== 'function') return Promise.resolve();
    return Promise.resolve(call(function () { return SDK.reminder.list(); })).then(function (rules) {
      var list = Array.isArray(rules) ? rules : rules && Array.isArray(rules.rules) ? rules.rules : [];
      var host = {};
      list.forEach(function (r) {
        if (!r || typeof r.id !== 'string') return;
        host[r.id] = { created: toMs(r.createdAt), fired: toMs(r.lastFiredAt) };
      });
      state.host = host;
    });
  }

  function toMs(v) {
    var n = Number(v) || 0;
    return n > 0 && n < 1e12 ? n * 1000 : n;
  }

  function syncReminders() {
    if (!state.reminderOk) return;
    reminderSpecs().forEach(function (item) {
      if (item.on) call(function () { return SDK.reminder.set(item.spec); });
      else call(function () { return SDK.reminder.remove(item.id); });
    });
  }

  function syncDock() {
    if (!SDK || !SDK.dock || typeof SDK.dock.set !== 'function') return;
    var s = state.settings;
    var ml = state.day.ml;
    var met = ml >= s.goal;
    var goalCups = Math.max(1, Math.ceil(s.goal / s.cupMl));
    var payload = {
      value: String(ml),
      unit: 'ml',
      badge: met ? d().dockMet : Math.round((ml / s.goal) * 100) + '%',
      accent: met ? 'lime' : 'sky',
      tooltip: fmt(d().dockTip, { ml: ml, goal: s.goal, eye: state.day.eye, stand: state.day.stand })
    };
    if (SDK.dock.supportsProgress) payload.progress = Math.min(1, ml / s.goal);
    if (SDK.dock.supportsQuickAction) {
      payload.quickAction = {
        id: 'log-cup',
        label: '+1',
        tooltip: fmt(d().quickTip, { n: s.cupMl }),
        reaction: 'happy',
        sfx: 'chime',
        counter: {
          storageKey: counterKey(),
          delta: 1,
          min: 0,
          max: 40,
          format: '{value}/' + goalCups,
          unit: d().dockCups,
          goalValue: goalCups,
          goalBubble: { icon: '💧', title: d().goalMet, sub: '', accent: 'lime', ttlMs: 10000 }
        }
      };
    }
    call(function () { return SDK.dock.set(payload); });
  }

  // ---------- rendering ----------
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var GLASS_TOP = 12;
  var GLASS_BOTTOM = 194;

  // The glass starts full at the daily goal and drains as you drink.
  function levelY(fraction) {
    return GLASS_TOP + (1 - fraction) * (GLASS_BOTTOM - GLASS_TOP);
  }

  function renderGlass(goal, ml) {
    var left = Math.max(0, goal - ml);
    var fraction = left / goal;
    var met = ml >= goal;
    var y = met ? GLASS_BOTTOM + 14 : levelY(fraction) - 9;
    $('ewb-water').style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    $('ewb-glass-done').classList.toggle('hidden', !met);

    var ticks = $('ewb-ticks');
    var tickSig = String(goal);
    if (ticks.dataset.sig !== tickSig) {
      ticks.dataset.sig = tickSig;
      ticks.textContent = '';
      [0.75, 0.5, 0.25].forEach(function (f) {
        var ty = levelY(f);
        var xr = 140 - (15 / (GLASS_BOTTOM - GLASS_TOP - 10)) * (ty - GLASS_TOP);
        var line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', String(xr - 16));
        line.setAttribute('x2', String(xr - 4));
        line.setAttribute('y1', String(ty));
        line.setAttribute('y2', String(ty));
        var label = document.createElementNS(SVG_NS, 'text');
        label.setAttribute('x', String(xr + 3));
        label.setAttribute('y', String(ty + 3.5));
        label.textContent = String(Math.round(goal * f));
        ticks.appendChild(line);
        ticks.appendChild(label);
      });
    }

    $('ewb-left-label').textContent = met ? d().metLabel : d().leftLabel;
    $('ewb-left').textContent = String(left);
    $('ewb-drunk').textContent = ml > goal
      ? fmt(d().drunkOver, { ml: ml, over: ml - goal })
      : fmt(d().drunk, { ml: ml, goal: goal });
    $('ewb-pct').textContent = Math.round((ml / goal) * 100) + '%';
  }

  function minutesOf(hm) {
    var p = hm.split(':');
    return Number(p[0]) * 60 + Number(p[1]);
  }

  function breakTarget(everyMins) {
    var s = state.settings;
    var span = s.quietOn ? minutesOf(s.workEnd) - minutesOf(s.workStart) : 600;
    if (span <= 0) span += 1440;
    return Math.max(1, Math.min(24, Math.floor(span / everyMins)));
  }

  function renderDots(kind, count, target) {
    $('ewb-' + kind + '-target').textContent = target ? '/' + target : '';
    var box = $('ewb-' + kind + '-dots');
    box.classList.toggle('hidden', !target);
    if (box.children.length !== target) {
      box.textContent = '';
      for (var i = 0; i < target; i++) box.appendChild(document.createElement('span'));
    }
    Array.prototype.forEach.call(box.children, function (dot, i) {
      dot.classList.toggle('on', i < count);
    });
  }

  // ---------- your own cat (host snapshots) ----------
  // Snapshots are real renders of the user's cat in a pose; we crop the face
  // for the eye card and trim the body for the sitting card. Kept in memory only.
  var shots = {};

  function canSnap() {
    return !!(SDK && SDK.pet && typeof SDK.pet.captureSnapshot === 'function');
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function cropTo(img, x, y, w, h, outW, outH) {
    var c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    var scale = Math.min(outW / w, outH / h);
    var dw = w * scale;
    var dh = h * scale;
    c.getContext('2d').drawImage(img, x, y, w, h, (outW - dw) / 2, outH - dh, dw, dh);
    return c.toDataURL('image/png');
  }

  // Find the opaque area, then the head: the widest solid run of columns in
  // the top band (a tail is thin, so it does not win).
  function processShot(url) {
    return loadImage(url).then(function (img) {
      var W = img.naturalWidth;
      var H = img.naturalHeight;
      var c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      var ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      var px = ctx.getImageData(0, 0, W, H).data;
      var top = H, bottom = -1, left = W, right = -1, x, y;
      for (y = 0; y < H; y++) {
        for (x = 0; x < W; x++) {
          if (px[(y * W + x) * 4 + 3] > 24) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      if (bottom < 0) return null;
      var bw = right - left + 1;
      var bh = bottom - top + 1;
      var pad = Math.round(Math.max(bw, bh) * 0.04);
      var body = cropTo(img, Math.max(0, left - pad), Math.max(0, top - pad),
        Math.min(W, bw + pad * 2), Math.min(H, bh + pad * 2), 192, 168);

      var band = Math.max(1, Math.round(bh * 0.4));
      var cols = [];
      var max = 0;
      for (x = left; x <= right; x++) {
        var n = 0;
        for (y = top; y < top + band; y++) if (px[(y * W + x) * 4 + 3] > 24) n++;
        cols.push(n);
        if (n > max) max = n;
      }
      var best = [0, 0], runStart = -1;
      for (var k = 0; k <= cols.length; k++) {
        var solid = k < cols.length && cols[k] > max * 0.4;
        if (solid && runStart < 0) runStart = k;
        if (!solid && runStart >= 0) {
          if (k - runStart > best[1] - best[0]) best = [runStart, k];
          runStart = -1;
        }
      }
      var headW = Math.max(best[1] - best[0], bw * 0.3);
      var cx = left + (best[0] + best[1]) / 2;
      var size = Math.min(headW * 1.18, bh);
      var face = cropTo(img, Math.max(0, cx - size / 2), Math.max(0, top - size * 0.04), size, size, 160, 160);
      return { face: face, body: body };
    }).catch(function () {
      return { face: url, body: url, raw: true };
    });
  }

  function shot(pose) {
    if (shots[pose]) return shots[pose];
    shots[pose] = Promise.resolve(call(function () {
      return SDK.pet.captureSnapshot({ pose: pose, width: 360, height: 360 });
    })).then(function (res) {
      if (!res || typeof res.dataUrl !== 'string' || res.dataUrl.indexOf('data:image/') !== 0) throw new Error('no shot');
      return processShot(res.dataUrl);
    }).catch(function () {
      if (pose !== 'current') return shot('current');
      return null;
    });
    return shots[pose];
  }

  function showPic(imgId, pose, part) {
    var img = $(imgId);
    var box = img.parentNode;
    img.dataset.want = pose + ':' + part;
    var avatar = state.meta && state.meta.avatarDataUrl;
    function put(url) {
      if (!url) return;
      if (img.getAttribute('src') !== url) img.setAttribute('src', url);
      box.classList.add('has-pic');
    }
    if (!canSnap()) {
      if (typeof avatar === 'string' && avatar.indexOf('data:image/') === 0) put(avatar);
      return;
    }
    Promise.resolve(shot(pose)).then(function (res) {
      if (img.dataset.want !== pose + ':' + part) return;
      if (res) put(res[part]);
      else if (typeof avatar === 'string' && avatar.indexOf('data:image/') === 0) put(avatar);
    });
  }

  function todayAt(hhmm) {
    var p = hhmm.split(':');
    var t = new Date();
    t.setHours(Number(p[0]), Number(p[1]), 0, 0);
    return t.getTime();
  }

  function offHours() {
    var s = state.settings;
    if (!s.quietOn) return false;
    var now = Date.now();
    var a = todayAt(s.workStart);
    var b = todayAt(s.workEnd);
    return a <= b ? now < a || now >= b : now < a && now >= b;
  }

  // Where the current countdown started: the later of KuroCat's own clock
  // (rule set up / last bubble) and a break logged in this panel; never before
  // today's start of work hours.
  function anchorFor(id, local) {
    var h = state.host[id] || {};
    var a = Math.max(h.created || 0, h.fired || 0, local || 0);
    if (state.settings.quietOn) a = Math.max(a, todayAt(state.settings.workStart));
    return a || state.openedAt;
  }

  function heat(frac) {
    return frac < 0.6 ? '#3cbfa0' : frac < 1 ? '#f0a83a' : '#e0664f';
  }

  function timer(id, on, mins, local) {
    if (!on) return { frac: 0, due: false, text: d().vizOff };
    if (offHours()) return { frac: 0, due: false, text: d().offHours, off: true };
    var elapsed = Math.max(0, Date.now() - anchorFor(id, local));
    var frac = Math.min(1, elapsed / (mins * 60000));
    var left = Math.max(0, Math.ceil(mins - elapsed / 60000));
    return { frac: frac, due: frac >= 1, text: fmt(d().leftMins, { n: left }) };
  }

  function renderBreaks() {
    var s = state.settings;

    // Eyes: the cat's own face; awake → tired → asleep as the countdown runs.
    var e = timer('ewb-eye', s.eyeOn, s.eyeMins, state.day.lastEye);
    $('ewb-eye-box').classList.toggle('due', e.due);
    $('ewb-eye-fill').style.width = (e.frac * 100).toFixed(1) + '%';
    $('ewb-eye-fill').style.background = heat(e.frac);
    showPic('ewb-eye-img', e.due ? 'sleep' : e.frac >= 0.6 ? 'exhausted' : 'current', 'face');
    $('ewb-eye-status').textContent = e.due ? d().eyeDue : e.text;

    // Sitting: the cat at its keyboard, worn out once it is time to move.
    var t = timer('ewb-stand', s.standMins > 0, s.standMins, state.day.lastStand);
    $('ewb-stand-box').classList.toggle('due', t.due);
    $('ewb-stand-fill').style.width = (t.frac * 100).toFixed(1) + '%';
    $('ewb-stand-fill').style.background = heat(t.frac);
    showPic('ewb-stand-img', t.due ? 'exhausted' : 'current', 'body');
    $('ewb-stand-status').textContent = t.due ? d().standDue : t.text;
  }

  function renderHeader() {
    $('ewb-title').textContent = d().title;
    var avatar = $('ewb-avatar');
    var url = state.meta && state.meta.avatarDataUrl;
    if (typeof url === 'string' && url.indexOf('data:image/') === 0) {
      if (!avatar.firstChild || avatar.firstChild.src !== url) {
        avatar.textContent = '';
        var img = document.createElement('img');
        img.src = url;
        img.alt = '';
        avatar.appendChild(img);
      }
    }
    var run = $('ewb-run');
    var s = state.settings;
    run.classList.toggle('off', !state.reminderOk);
    run.textContent = !state.reminderOk ? d().runOff : s.quietOn ? fmt(d().runWork, { a: s.workStart, b: s.workEnd }) : d().runAll;
    ['today', 'settings'].forEach(function (k) {
      $('ewb-tab-' + k).textContent = d().tabs[k];
    });
  }

  function renderToday() {
    var s = state.settings;
    var ml = state.day.ml;
    renderGlass(s.goal, ml);

    var cups = $('ewb-cups');
    cups.textContent = '';
    CUPS.forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = String(n);
      b.classList.toggle('active', state.selectedCup === n);
      b.addEventListener('click', function () {
        state.selectedCup = n;
        renderToday();
      });
      cups.appendChild(b);
    });
    var input = document.createElement('input');
    input.type = 'number';
    input.min = '10';
    input.max = '2000';
    input.placeholder = d().custom;
    input.value = state.customCup;
    input.classList.toggle('active', state.selectedCup === 'custom');
    input.addEventListener('focus', function () {
      state.selectedCup = 'custom';
      Array.prototype.forEach.call(cups.querySelectorAll('button'), function (b) { b.classList.remove('active'); });
      input.classList.add('active');
      $('ewb-log').textContent = fmt(d().logCup, { n: currentCup() || '…' });
    });
    input.addEventListener('input', function () {
      state.customCup = input.value;
      $('ewb-log').textContent = fmt(d().logCup, { n: currentCup() || '…' });
      $('ewb-log').disabled = !currentCup();
    });
    cups.appendChild(input);

    $('ewb-log').textContent = fmt(d().logCup, { n: currentCup() || '…' });
    $('ewb-log').disabled = !currentCup();
    $('ewb-undo').textContent = d().undo;
    $('ewb-undo').disabled = state.day.log.length === 0;

    var list = $('ewb-log-list');
    list.textContent = '';
    state.day.log.slice(-4).reverse().forEach(function (e) {
      var li = document.createElement('li');
      var a = document.createElement('span');
      a.textContent = '💧 ' + e.ml + ' ml';
      var b = document.createElement('span');
      b.textContent = e.t;
      li.appendChild(a);
      li.appendChild(b);
      list.appendChild(li);
    });

    renderBreaks();
    $('ewb-eye-count').textContent = String(state.day.eye);
    $('ewb-stand-count').textContent = String(state.day.stand);
    renderDots('eye', state.day.eye, s.eyeOn ? breakTarget(s.eyeMins) : 0);
    renderDots('stand', state.day.stand, s.standMins > 0 ? breakTarget(s.standMins) : 0);
    $('ewb-eye-label').textContent = d().eyeLabel;
    $('ewb-stand-label').textContent = d().standLabel;
    $('ewb-eye-start').textContent = d().eyeStart;
    $('ewb-stand-log').textContent = d().standLog;
    $('ewb-overlay-stop').textContent = d().stop;

    $('ewb-week-title').textContent = d().week;
    var week = $('ewb-week');
    week.textContent = '';
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var dt = new Date();
      dt.setDate(dt.getDate() - i);
      var iso = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
      days.push({ iso: iso, label: i === 0 ? '•' : String(dt.getDate()), ml: iso === state.day.date ? ml : state.history[iso] || 0 });
    }
    var max = Math.max(s.goal, days.reduce(function (m, x) { return Math.max(m, x.ml); }, 0));
    days.forEach(function (x) {
      var col = document.createElement('div');
      col.className = 'ewb-day';
      col.title = x.iso + ' · ' + x.ml + ' ml';
      var bar = document.createElement('div');
      bar.className = 'ewb-day-bar' + (x.ml >= s.goal ? ' met' : '');
      bar.style.height = Math.round((x.ml / max) * 70) + 'px';
      var lab = document.createElement('span');
      lab.textContent = x.label;
      col.appendChild(bar);
      col.appendChild(lab);
      week.appendChild(col);
    });
  }

  var FORM = [
    { group: 'water' },
    { key: 'goal', type: 'number', min: 500, max: 6000, step: 50 },
    { key: 'cupMl', type: 'select', options: CUPS },
    { key: 'waterMins', type: 'select', options: [0, 30, 45, 60, 90], minutes: true },
    { group: 'eye' },
    { key: 'eyeOn', type: 'checkbox' },
    { key: 'eyeMins', type: 'select', options: [20, 30, 40], minutes: true },
    { group: 'stand' },
    { key: 'standMins', type: 'select', options: [0, 30, 45, 50, 60, 90], minutes: true },
    { group: 'time' },
    { key: 'quietOn', type: 'checkbox' },
    { key: 'workStart', type: 'time' },
    { key: 'workEnd', type: 'time' }
  ];

  function renderForm() {
    var form = $('ewb-form');
    form.textContent = '';
    FORM.forEach(function (f) {
      if (f.group) {
        var g = document.createElement('div');
        g.className = 'ewb-group';
        g.textContent = d().groups[f.group];
        form.appendChild(g);
        return;
      }
      var row = document.createElement('div');
      row.className = 'ewb-field';
      var label = document.createElement('label');
      label.htmlFor = 'f-' + f.key;
      label.textContent = d().fields[f.key];
      var el;
      var value = state.settings[f.key];
      if (f.type === 'select') {
        el = document.createElement('select');
        f.options.forEach(function (o) {
          var opt = document.createElement('option');
          opt.value = String(o);
          opt.textContent = f.minutes ? (o === 0 ? d().off : fmt(d().mins, { n: o })) : o + ' ml';
          el.appendChild(opt);
        });
        el.value = String(value);
      } else {
        el = document.createElement('input');
        el.type = f.type;
        if (f.type === 'checkbox') el.checked = !!value;
        else el.value = String(value);
        if (f.min !== undefined) el.min = String(f.min);
        if (f.max !== undefined) el.max = String(f.max);
        if (f.step !== undefined) el.step = String(f.step);
      }
      el.id = 'f-' + f.key;
      row.appendChild(label);
      row.appendChild(el);
      form.appendChild(row);
    });
    $('ewb-save').textContent = d().save;
    $('ewb-save-hint').textContent = d().saveHint;
  }

  function readForm() {
    var s = state.settings;
    var v = function (k) { return $('f-' + k); };
    s.goal = clampInt(v('goal').value, 500, 6000, DEFAULTS.goal);
    s.cupMl = clampInt(v('cupMl').value, 100, 600, DEFAULTS.cupMl);
    s.waterMins = clampInt(v('waterMins').value, 0, 240, DEFAULTS.waterMins);
    s.eyeOn = v('eyeOn').checked;
    s.eyeMins = clampInt(v('eyeMins').value, 20, 60, DEFAULTS.eyeMins);
    s.standMins = clampInt(v('standMins').value, 0, 240, DEFAULTS.standMins);
    s.quietOn = v('quietOn').checked;
    s.workStart = validTime(v('workStart').value, DEFAULTS.workStart);
    s.workEnd = validTime(v('workEnd').value, DEFAULTS.workEnd);
  }

  function render() {
    renderHeader();
    renderToday();
    syncDock();
  }

  var toastTimer = 0;

  function toast(msg) {
    var el = $('ewb-toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2400);
  }

  function showTab(tab) {
    Array.prototype.forEach.call($('ewb-tabs').children, function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    ['today', 'settings'].forEach(function (k) {
      $('pane-' + k).classList.toggle('hidden', k !== tab);
    });
    if (tab === 'settings') renderForm();
    window.scrollTo(0, 0);
  }

  // ---------- boot ----------
  function bindUi() {
    $('ewb-tabs').addEventListener('click', function (ev) {
      var tab = ev.target && ev.target.dataset && ev.target.dataset.tab;
      if (tab) showTab(tab);
    });
    $('ewb-log').addEventListener('click', logWater);
    $('ewb-undo').addEventListener('click', undoWater);
    $('ewb-stand-log').addEventListener('click', logStand);
    $('ewb-eye-start').addEventListener('click', startEyeBreak);
    $('ewb-overlay-stop').addEventListener('click', function () { finishEyeBreak(false); });
    $('ewb-save').addEventListener('click', function () {
      readForm();
      store('settings', state.settings);
      state.selectedCup = state.settings.cupMl;
      syncReminders();
      render();
      renderForm();
      toast(d().saved);
    });
  }

  function boot() {
    bindUi();
    state.day = freshDay();
    if (!SDK) {
      render();
      return;
    }
    if (typeof SDK.on === 'function') {
      SDK.on('pet-changed', function (meta) {
        if (meta && typeof meta === 'object') {
          state.meta = meta;
          shots = {};
          renderHeader();
          renderBreaks();
        }
      });
      SDK.on('dock-action', function (payload) {
        if (!payload || payload.actionId !== 'log-cup') return;
        rollDayIfNeeded();
        reconcileCounter(typeof payload.value === 'number' ? payload.value : state.day.cups + 1);
      });
    }
    Promise.resolve()
      .then(function () { return SDK.ready(); })
      .catch(function () { return null; })
      .then(function (init) {
        var locale = (init && init.locale) || navigator.language || 'zh-CN';
        lang = /^zh/i.test(locale) ? 'zh' : 'en';
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
        state.meta = (init && init.petMeta) || null;
        state.reminderOk = !!(SDK.reminder && typeof SDK.reminder.set === 'function' && typeof SDK.reminder.remove === 'function');
        return loadAll();
      })
      .then(function () {
        render();
        syncReminders();
        return refreshHost();
      })
      .then(function () {
        if (state.day) renderBreaks();
      });

    setInterval(function () {
      if (rollDayIfNeeded()) render();
      if (!state.day) return;
      refreshHost().then(renderBreaks);
    }, 30000);
  }

  boot();
})();
