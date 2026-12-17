(function () {
  const WORK_START_HOUR = 9;
  const EXPECTED_KEYS = 9000;
  const TIME_RAMP_HOURS = 3;

  const TEXT = {
    zh: {
      title: '摸鱼倒计时',
      sub: '它还在这陪你，你就再摸十分钟',
      untilOff: '距离下班',
      offNow: '已经下班啦，收工',
      lblOff: '下班',
      lblOn: '上班',
      lblSalary: '日薪',
      lblEarned: '今天已挣',
      lblSlack: '摸鱼指数',
      lblKeys: '今日击键',
      lblClicks: '今日点击',
      note: '100% 本地离线 · 只读汇总次数 · 不记录你打了什么字 · 日薪只存在本机隔离存储',
      offAlert: '下班时间到，今天辛苦了',
      saved: '战报已保存',
      fail: '保存失败，请重试',
      cardTitle: '今日摸鱼战报',
      tips: [
        { min: 80, s: '摸得理直气壮，猫都佩服' },
        { min: 60, s: '稳中带摸，节奏正好' },
        { min: 40, s: '半忙半摸的一天' },
        { min: 20, s: '今天有点忙，别忘了喝水' },
        { min: 0, s: '今天真干了不少活，早点收工' },
      ],
    },
    en: {
      title: 'Slack Countdown',
      sub: 'Your cat stays with you, so slack ten more minutes',
      untilOff: 'Until clock-out',
      offNow: 'Clocked out, well done',
      lblOff: 'Off',
      lblOn: 'On',
      lblSalary: 'Daily pay',
      lblEarned: 'Earned today',
      lblSlack: 'Slack index',
      lblKeys: 'Keys today',
      lblClicks: 'Clicks today',
      note: '100% local and offline · aggregate counts only · never records what you type · pay stays local',
      offAlert: 'Clock-out time, nice work today',
      saved: 'Report saved',
      fail: 'Save failed, try again',
      cardTitle: 'Slack Report',
      tips: [
        { min: 80, s: 'Unapologetically slacking, even the cat approves' },
        { min: 60, s: 'Calm slack, right rhythm' },
        { min: 40, s: 'Half busy, half chill' },
        { min: 20, s: 'Busy day, remember to drink water' },
        { min: 0, s: 'You really worked today, clock out early' },
      ],
    },
  };

  const state = {
    startTime: '09:00',
    offTime: '18:00',
    salary: 300,
    lang: 'zh',
    todayKeys: 0,
    todayClicks: 0,
    catSnap: null,
    catMeta: null,
    notifiedDate: '',
    timer: null,
    toastTimer: null,
    bridgeBubble: true,
    bridgeDock: true,
    slackBand: -1,
    slackPrimed: false,
  };

  function d() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function todayIso() {
    const now = new Date();
    const p = (n) => (n < 10 ? '0' + n : '' + n);
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
  }

  function num(n) {
    const v = Math.max(0, Math.round(n || 0));
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function clockDate(timeStr, fallbackH) {
    const parts = String(timeStr || '').split(':');
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) || 0;
    const now = new Date();
    const hh = isNaN(h) ? fallbackH : h;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, m, 0, 0);
  }

  function offDate() {
    return clockDate(state.offTime || '18:00', 18);
  }

  function startDate() {
    return clockDate(state.startTime || '09:00', 9);
  }

  function shiftSeconds() {
    const a = startDate();
    let b = offDate();
    if (b.getTime() <= a.getTime()) b = new Date(b.getTime() + 24 * 3600 * 1000);
    return Math.max(60, Math.floor((b.getTime() - a.getTime()) / 1000));
  }

  function perSecondPay() {
    const salary = Number(state.salary) || 0;
    if (salary <= 0) return 0;
    return salary / shiftSeconds();
  }

  function workedSeconds() {
    const now = new Date();
    const a = startDate();
    const elapsed = Math.floor((now.getTime() - a.getTime()) / 1000);
    if (elapsed <= 0) return 0;
    return Math.min(elapsed, shiftSeconds());
  }

  function earnedMoney() {
    return Math.round(perSecondPay() * workedSeconds() * 100) / 100;
  }

  function workProgress() {
    return Math.min(1, workedSeconds() / shiftSeconds());
  }

  function salaryText() {
    const s = Number(state.salary) || 0;
    return (Math.round(s * 100) / 100).toFixed(2);
  }

  function remainingSeconds() {
    const now = new Date();
    return Math.floor((offDate() - now) / 1000);
  }

  function elapsedWorkHours() {
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60;
    return Math.max(0, h - WORK_START_HOUR);
  }

  function slackIndex() {
    const keys = state.todayKeys;
    const busy = Math.max(0, Math.min(1, keys / EXPECTED_KEYS));
    const base = Math.max(0, Math.min(1, 1 - busy));
    const ramp = Math.max(0, Math.min(1, elapsedWorkHours() / TIME_RAMP_HOURS));
    return Math.max(0, Math.min(100, Math.round(base * ramp * 100)));
  }

  function tipFor(idx) {
    const tips = d().tips;
    for (let i = 0; i < tips.length; i++) {
      if (idx >= tips[i].min) return tips[i].s;
    }
    return tips[tips.length - 1].s;
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  // ---- v5.2.4 / v5.2.5+ 桌面桥接：猫头顶气泡 / 猫旁小条（含原生关窗倒数与进度条） ----
  const bridge = {
    bubble: null,
    dock: null,
    supportsCountdown: false,
    supportsProgress: false,
    lastDockAt: 0,
    lastDockKey: '',
    lastProgressBucket: -1,
    init: function (api) {
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') bridge.bubble = api.bubble;
      if (api.dock && typeof api.dock.set === 'function') {
        bridge.dock = api.dock;
        bridge.supportsCountdown = !!api.dock.supportsCountdown;
        bridge.supportsProgress = !!api.dock.supportsProgress;
      }
    },
    clip: function (s, n) {
      s = String(s == null ? '' : s);
      if (s.length <= n) return s;
      return s.slice(0, n - 1) + '…';
    },
    say: function (opt) {
      if (!bridge.bubble || !state.bridgeBubble || !opt) return false;
      let ttl = Math.round(Number(opt.ttlMs) || 10000);
      if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
      if (ttl > 60000) ttl = 60000;
      const payload = { title: bridge.clip(opt.title, 72), ttlMs: ttl };
      if (opt.sub) payload.sub = bridge.clip(opt.sub, 84);
      if (opt.icon) payload.icon = opt.icon;
      if (opt.actionLabel) payload.actionLabel = bridge.clip(opt.actionLabel, 16);
      if (opt.accent) payload.accent = opt.accent;
      try {
        const res = bridge.bubble.show(payload);
        if (res && typeof res.catch === 'function') res.catch(function () {});
        return true;
      } catch (e) {
        return false;
      }
    },
    slot: function (opt) {
      if (!bridge.dock || !state.bridgeDock || !opt) return false;
      const progKey = typeof opt.progress === 'number' && isFinite(opt.progress) ? opt.progress.toFixed(2) : '';
      const key = [
        opt.value,
        opt.unit || '',
        opt.badge || '',
        opt.countdownTo || '',
        progKey,
        opt.onFinishBubble ? opt.onFinishBubble.title : '',
      ].join('|');
      if (key === bridge.lastDockKey) return true;
      const payload = { value: bridge.clip(opt.value, 16) };
      if (opt.unit) payload.unit = bridge.clip(opt.unit, 10);
      if (opt.badge) payload.badge = bridge.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = bridge.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      if (bridge.supportsProgress && typeof opt.progress === 'number' && isFinite(opt.progress)) {
        payload.progress = Math.max(0, Math.min(1, opt.progress));
      }
      if (bridge.supportsCountdown && typeof opt.countdownTo === 'number' && opt.countdownTo > 0) {
        payload.countdownTo = opt.countdownTo;
        if (opt.onFinish) payload.onFinish = opt.onFinish;
        if (opt.onFinishBubble) payload.onFinishBubble = opt.onFinishBubble;
        if (opt.onFinishNext) payload.onFinishNext = opt.onFinishNext;
      }
      try {
        const res = bridge.dock.set(payload);
        if (res && typeof res.catch === 'function') res.catch(function () {});
        bridge.lastDockKey = key;
        return true;
      } catch (e) {
        return false;
      }
    },
    clear: function () {
      bridge.lastDockKey = '';
      bridge.lastProgressBucket = -1;
      if (!bridge.dock) return;
      try {
        const res = bridge.dock.clear();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    },
  };

  function petRemind(text) {
    if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
      try {
        window.KuroSkill.pet.remind(text).then(function () {}).catch(function () {});
      } catch (e) {}
    }
  }

  function notify(text, bubbleOpt) {
    showToast(text);
    const said = bubbleOpt ? bridge.say(bubbleOpt) : false;
    if (!said) petRemind(text);
  }

  function shiftPhase() {
    const now = new Date();
    if (now.getTime() < startDate().getTime()) return 'before';
    if (remainingSeconds() <= 0) return 'off';
    return 'work';
  }

  function dockBadgeFor(idx) {
    if (state.lang !== 'zh') {
      if (idx >= 80) return 'slacking';
      if (idx >= 60) return 'chill';
      if (idx >= 40) return 'half-half';
      return 'busy';
    }
    if (idx >= 80) return '疯狂摸鱼';
    if (idx >= 60) return '稳摸';
    if (idx >= 40) return '半忙半闲';
    return '有点忙';
  }

  function buildOffBubble() {
    if (!state.bridgeBubble) return undefined;
    const zh = state.lang === 'zh';
    const fullPay = Number(state.salary) || 0;
    return {
      title: zh ? '到点下班啦' : 'Clock-out time',
      sub: fullPay > 0
        ? (zh ? '今天日薪落袋 ¥' : 'Earned today ¥') + fullPay.toFixed(2)
        : (zh ? '今日工时已走完，早点收工吧' : 'Shift complete — time to head home'),
      icon: '🐟',
      actionLabel: zh ? '看战报' : 'Report',
      accent: 'lime',
      ttlMs: 30000,
    };
  }

  function updateDock(force) {
    const now = Date.now();
    const phase = shiftPhase();
    const zh = state.lang === 'zh';
    const prog = workProgress();
    const progBucket = Math.floor(prog * 20);
    const idx = slackIndex();
    const earned = earnedMoney();
    const fullSalary = Number(state.salary) || 0;

    if (bridge.supportsCountdown) {
      if (!force && phase === 'work' && now - bridge.lastDockAt < 10000 && progBucket === bridge.lastProgressBucket) {
        return;
      }
      bridge.lastDockAt = now;
      bridge.lastProgressBucket = progBucket;
      const offTs = offDate().getTime();
      const startTs = startDate().getTime();
      const offNextSlot = {
        value: zh ? '已下班' : 'Off work',
        badge: fullSalary > 0 ? '¥' + fullSalary.toFixed(0) : (zh ? '收工' : 'Done'),
        accent: 'lime',
        progress: 1,
        tooltip: zh ? '今日已到点收工 · 点击导出摸鱼战报' : 'Shift done · Click for report',
      };
      if (phase === 'before' && startTs > now) {
        bridge.slot({
          value: state.startTime || '09:00',
          unit: zh ? '上班' : 'start',
          badge: zh ? '待上班' : 'Soon',
          accent: 'violet',
          progress: 0,
          countdownTo: startTs,
          tooltip: zh ? '今天 ' + (state.startTime || '09:00') + ' 上班 · ' + (state.offTime || '18:00') + ' 下班' : 'Starts ' + (state.startTime || '09:00'),
          onFinishNext: {
            value: state.offTime || '18:00',
            unit: zh ? '下班' : 'left',
            badge: fullSalary > 0 ? '¥0' : dockBadgeFor(idx),
            accent: 'amber',
            progress: 0,
            countdownTo: offTs,
            onFinish: 'keep',
            onFinishBubble: buildOffBubble(),
            tooltip: zh ? '距下班倒计时 · 点击打开摸鱼倒计时' : 'Clock-out countdown · Click to open',
          },
        });
        return;
      }
      if (phase === 'work' && offTs > now) {
        const cd = $('countdown');
        const left = cd && cd.textContent ? cd.textContent : '';
        bridge.slot({
          value: left || (state.offTime || '18:00'),
          unit: zh ? '下班' : 'left',
          badge: fullSalary > 0 ? '¥' + earned.toFixed(0) : dockBadgeFor(idx),
          accent: idx >= 60 ? 'lime' : 'amber',
          progress: prog,
          countdownTo: offTs,
          onFinishBubble: buildOffBubble(),
          onFinishNext: offNextSlot,
          tooltip:
            (zh ? '今日已挣 ¥' : 'Earned ¥') +
            earned.toFixed(2) +
            ' · ' +
            dockBadgeFor(idx) +
            ' · ' +
            Math.round(prog * 100) +
            '%',
        });
        return;
      }
      bridge.slot(offNextSlot);
      return;
    }

    if (!force && now - bridge.lastDockAt < 10000) return;
    bridge.lastDockAt = now;
    if (phase !== 'work') {
      bridge.clear();
      return;
    }
    const cd = $('countdown');
    const left = cd && cd.textContent ? cd.textContent : '';
    bridge.slot({
      value: '¥' + earned.toFixed(2),
      unit: zh ? '已挣' : 'earned',
      badge: dockBadgeFor(idx),
      accent: idx >= 60 ? 'lime' : 'amber',
      progress: prog,
      tooltip: (zh ? '距下班 ' : 'Until clock-out ') + left,
    });
  }

  function renderClock() {
    const rem = remainingSeconds();
    const el = $('countdown');
    const label = $('clock-label');
    const t = d();
    if (rem <= 0) {
      if (el) el.textContent = '00:00:00';
      if (label) label.textContent = t.offNow;
      document.body.classList.add('is-off');
      if (state.notifiedDate !== todayIso()) {
        state.notifiedDate = todayIso();
        notify(t.offAlert, {
          title: state.lang === 'zh' ? '到点下班啦' : 'Clock-out time',
          sub: (state.lang === 'zh' ? '今天已挣 ¥' : 'Earned today ¥') + earnedMoney().toFixed(2),
          icon: '🐟',
          accent: 'lime',
          ttlMs: 30000,
        });
        if (bridge.supportsCountdown) updateDock(true);
        else bridge.clear();
      }
      return;
    }
    document.body.classList.remove('is-off');
    const h = Math.floor(rem / 3600);
    const m = Math.floor((rem % 3600) / 60);
    const s = rem % 60;
    if (el) el.textContent = pad2(h) + ':' + pad2(m) + ':' + pad2(s);
    if (label) label.textContent = t.untilOff;
  }

  function renderEarnings() {
    const t = d();
    const money = earnedMoney();
    const pct = Math.round(workProgress() * 1000) / 10;
    const hourly = perSecondPay() * 3600;
    const perSec = perSecondPay();

    const earnedEl = $('earned');
    if (earnedEl) earnedEl.textContent = '¥' + money.toFixed(2);

    const fillEl = $('earn-fill');
    if (fillEl) fillEl.style.width = pct + '%';

    const lblEarned = $('lbl-earned');
    if (lblEarned) lblEarned.textContent = t.lblEarned;

    const tipEl = $('earn-tip');
    if (!tipEl) return;
    if (Number(state.salary) <= 0) {
      tipEl.textContent = state.lang === 'zh' ? '填入日薪后就开始按秒累加' : 'Enter your daily pay to start counting';
      return;
    }
    if (state.lang === 'zh') {
      tipEl.textContent = '时薪 ¥' + hourly.toFixed(2) + ' · 每秒 ¥' + perSec.toFixed(4) + ' · 今日完成 ' + pct.toFixed(1) + '%';
    } else {
      tipEl.textContent = 'Hourly ¥' + hourly.toFixed(2) + ' · per second ¥' + perSec.toFixed(4) + ' · ' + pct.toFixed(1) + '% today';
    }
  }

  function renderSlack() {
    const t = d();
    const idx = slackIndex();
    const valEl = $('slack-value');
    if (valEl) valEl.textContent = '' + idx;
    const fillEl = $('slack-fill');
    if (fillEl) fillEl.style.width = idx + '%';
    const tipEl = $('slack-tip');
    if (tipEl) tipEl.textContent = tipFor(idx);

    const lblSlack = $('lbl-slack');
    if (lblSlack) lblSlack.textContent = t.lblSlack;
    const lblKeys = $('lbl-keys');
    if (lblKeys) lblKeys.textContent = t.lblKeys;
    const lblClicks = $('lbl-clicks');
    if (lblClicks) lblClicks.textContent = t.lblClicks;
    const lblOff = $('lbl-off');
    if (lblOff) lblOff.textContent = t.lblOff;
    const lblOn = $('lbl-on');
    if (lblOn) lblOn.textContent = t.lblOn;
    const lblSalary = $('lbl-salary');
    if (lblSalary) lblSalary.textContent = t.lblSalary;
    const noteEl = document.querySelector('.note');
    if (noteEl) noteEl.textContent = t.note;

    const keysEl = $('today-keys');
    if (keysEl) keysEl.textContent = num(state.todayKeys);
    const clicksEl = $('today-clicks');
    if (clicksEl) clicksEl.textContent = num(state.todayClicks);

    const band = Math.floor(idx / 20);
    if (!state.slackPrimed) {
      state.slackPrimed = true;
      state.slackBand = band;
    } else if (band > state.slackBand) {
      state.slackBand = band;
      bridge.say({
        title: (state.lang === 'zh' ? '摸鱼指数升到 ' : 'Slack index up to ') + idx,
        sub: tipFor(idx),
        icon: '🐟',
        accent: 'lime',
        ttlMs: 8000,
      });
    } else if (band < state.slackBand) {
      state.slackBand = band;
    }

    const titleEl = $('title');
    if (titleEl) {
      titleEl.textContent = state.catMeta && state.catMeta.catName
        ? (state.lang === 'zh' ? state.catMeta.catName + ' 的摸鱼倒计时' : state.catMeta.catName + "'s Slack Countdown")
        : t.title;
    }
    const subEl = $('sub');
    if (subEl) subEl.textContent = t.sub;

    const pngBtn = $('btn-png');
    if (pngBtn) pngBtn.textContent = state.lang === 'zh' ? '保存摸鱼战报' : 'Save report';
  }

  function renderBridgeLabels() {
    const b = $('toggle-bubble');
    if (b) b.textContent = state.lang === 'zh' ? '猫头顶气泡' : 'Pet bubble';
    const k = $('toggle-dock');
    if (k) k.textContent = state.lang === 'zh' ? '猫旁小条' : 'Side dock';
  }

  function syncBridgeUI() {
    const b = $('toggle-bubble');
    const k = $('toggle-dock');
    if (b) b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
    if (k) k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
    renderBridgeLabels();
  }

  function saveBridge() {
    const api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage.set('bridge', { bubble: !!state.bridgeBubble, dock: !!state.bridgeDock }).then(function () {}).catch(function () {});
    } catch (e) {}
  }

  function bindBridge() {
    const b = $('toggle-bubble');
    if (b) {
      b.addEventListener('click', function () {
        state.bridgeBubble = !state.bridgeBubble;
        if (!state.bridgeBubble && bridge.bubble) {
          try {
            bridge.bubble.dismiss();
          } catch (e) {}
        }
        syncBridgeUI();
        saveBridge();
        if (bridge.supportsCountdown) {
          bridge.lastDockKey = '';
          updateDock(true);
        }
      });
    }
    const k = $('toggle-dock');
    if (k) {
      k.addEventListener('click', function () {
        state.bridgeDock = !state.bridgeDock;
        if (!state.bridgeDock) bridge.clear();
        syncBridgeUI();
        saveBridge();
        if (state.bridgeDock) {
          bridge.lastDockKey = '';
          updateDock(true);
        }
      });
    }
    syncBridgeUI();
  }

  function renderChips() {
    const chips = document.querySelectorAll('.chip[data-time]');
    for (let i = 0; i < chips.length; i++) {
      const t = chips[i].getAttribute('data-time');
      chips[i].className = 'chip' + (t === state.offTime ? ' is-on' : '');
    }
    const sChips = document.querySelectorAll('.chip[data-salary]');
    for (let j = 0; j < sChips.length; j++) {
      const s = parseFloat(sChips[j].getAttribute('data-salary'));
      const on = !isNaN(s) && s === (Number(state.salary) || 0);
      sChips[j].className = 'chip chip-salary' + (on ? ' is-on' : '');
    }
  }

  function render() {
    renderClock();
    renderEarnings();
    renderSlack();
    renderChips();
  }

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    window.KuroSkill.storage
      .set('slack', { offTime: state.offTime, startTime: state.startTime, salary: Number(state.salary) || 0 })
      .then(function () {})
      .catch(function () {});
  }

  function onTimeInput() {
    const el = $('inp-off');
    if (!el) return;
    const v = String(el.value || '');
    if (!/^\d{2}:\d{2}$/.test(v)) return;
    state.offTime = v;
    persist();
    render();
    updateDock(true);
  }

  function onStartInput() {
    const el = $('inp-on');
    if (!el) return;
    const v = String(el.value || '');
    if (!/^\d{2}:\d{2}$/.test(v)) return;
    state.startTime = v;
    persist();
    render();
    updateDock(true);
  }

  function onSalaryInput() {
    const el = $('inp-salary');
    if (!el) return;
    let v = parseFloat(String(el.value));
    if (isNaN(v) || v < 0) v = 0;
    state.salary = Math.round(v * 100) / 100;
    persist();
    render();
    updateDock(true);
  }

  function onSalaryChip(ev) {
    const v = parseFloat(ev.currentTarget.getAttribute('data-salary'));
    if (isNaN(v)) return;
    state.salary = v;
    const inp = $('inp-salary');
    if (inp) inp.value = String(v);
    persist();
    render();
    updateDock(true);
  }

  function onChip(ev) {
    const v = ev.currentTarget.getAttribute('data-time');
    if (!v) return;
    state.offTime = v;
    const inp = $('inp-off');
    if (inp) inp.value = v;
    persist();
    render();
    updateDock(true);
  }

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = state.catSnap;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  async function buildCard() {
    const t = d();
    const W = 760;
    const H = 880;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbfbff');
    bg.addColorStop(0.55, '#f0f1fb');
    bg.addColorStop(1, '#e7e8f6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    roundRect(ctx, 40, 40, W - 80, H - 80, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(96,108,176,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5a63a8';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-SLACK-COUNTDOWN', 76, 96);

    ctx.fillStyle = '#262a44';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(t.cardTitle, 76, 152);

    ctx.fillStyle = '#74799a';
    ctx.font = '400 19px sans-serif';
    const who = state.catMeta && state.catMeta.catName ? state.catMeta.catName + ' · ' + todayIso() : todayIso();
    ctx.fillText(who, 76, 188);

    const img = await loadCatImage();
    const catBox = 230;
    if (img) {
      ctx.save();
      roundRect(ctx, W - 76 - catBox, 104, catBox, catBox, 22);
      ctx.clip();
      const scale = Math.min(catBox / img.width, catBox / img.height) * 0.92;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, W - 76 - catBox + (catBox - w) / 2, 104 + (catBox - h) / 2, w, h);
      ctx.restore();
      ctx.strokeStyle = 'rgba(96,108,176,0.14)';
      roundRect(ctx, W - 76 - catBox, 104, catBox, catBox, 22);
      ctx.stroke();
    }

    const idx = slackIndex();
    ctx.fillStyle = '#4b54a0';
    ctx.font = '700 96px sans-serif';
    ctx.fillText('' + idx, 76, 300);
    ctx.fillStyle = '#74799a';
    ctx.font = '400 21px sans-serif';
    ctx.fillText(t.lblSlack, 76, 336);

    ctx.fillStyle = 'rgba(96,108,176,0.16)';
    roundRect(ctx, 76, 356, W - 152, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#6c78d6';
    roundRect(ctx, 76, 356, ((W - 152) * idx) / 100, 12, 6);
    ctx.fill();

    ctx.fillStyle = '#3c4580';
    ctx.font = '600 21px sans-serif';
    ctx.fillText(tipFor(idx), 76, 402);

    ctx.fillStyle = '#74799a';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(t.lblOff + ' ' + state.startTime + ' – ' + state.offTime + ' · ¥' + salaryText(), 76, 452);

    ctx.fillStyle = '#2f8f76';
    ctx.font = '700 42px sans-serif';
    ctx.fillText('¥' + earnedMoney().toFixed(2), 76, 514);
    ctx.fillStyle = '#74799a';
    ctx.font = '400 17px sans-serif';
    ctx.fillText(t.lblEarned, 76, 542);

    ctx.fillStyle = '#3c4580';
    ctx.font = '700 34px sans-serif';
    ctx.fillText(num(state.todayKeys), 76, 620);
    ctx.fillStyle = '#74799a';
    ctx.font = '400 17px sans-serif';
    ctx.fillText(t.lblKeys, 76, 650);

    ctx.fillStyle = '#3c4580';
    ctx.font = '700 34px sans-serif';
    ctx.fillText(num(state.todayClicks), 300, 620);
    ctx.fillStyle = '#74799a';
    ctx.font = '400 17px sans-serif';
    ctx.fillText(t.lblClicks, 300, 650);

    ctx.strokeStyle = 'rgba(96,108,176,0.18)';
    ctx.beginPath();
    ctx.moveTo(76, 748);
    ctx.lineTo(W - 76, 748);
    ctx.stroke();

    ctx.fillStyle = '#9198b8';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(t.note, 76, 790);
    ctx.fillText('KuroCat Skills · MIT', 76, 816);

    return canvas.toDataURL('image/png');
  }

  async function onSave() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(dataUrl, 'kurocat-slack-' + todayIso() + '.png');
      }
      showToast(t.saved);
    } catch (e) {
      showToast(t.fail);
    }
  }

  function bind() {
    const inpOff = $('inp-off');
    if (inpOff) inpOff.addEventListener('change', onTimeInput);
    const inpOn = $('inp-on');
    if (inpOn) inpOn.addEventListener('change', onStartInput);
    const inpSalary = $('inp-salary');
    if (inpSalary) {
      inpSalary.addEventListener('input', onSalaryInput);
      inpSalary.addEventListener('change', onSalaryInput);
    }
    const chips = document.querySelectorAll('.chip[data-time]');
    for (let i = 0; i < chips.length; i++) chips[i].addEventListener('click', onChip);
    const sChips = document.querySelectorAll('.chip[data-salary]');
    for (let j = 0; j < sChips.length; j++) sChips[j].addEventListener('click', onSalaryChip);
    const png = $('btn-png');
    if (png) png.addEventListener('click', onSave);
  }

  function startTicking() {
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(function () {
      renderClock();
      renderEarnings();
      updateDock(false);
    }, 1000);
  }

  async function init() {
    state.offTime = '18:00';
    bind();
    bindBridge();
    render();
    startTicking();

    const api = window.KuroSkill;
    if (!api) {
      state.todayKeys = 3200;
      state.todayClicks = 640;
      render();
      return;
    }

    bridge.init(api);

    try {
      if (typeof api.ready === 'function') {
        const info = await api.ready();
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta) state.catMeta = info.petMeta;
      }
    } catch (e) {}

    try {
      if (api.storage) {
        const saved = await api.storage.get('slack');
        if (saved && typeof saved === 'object') {
          if (typeof saved.offTime === 'string' && /^\d{2}:\d{2}$/.test(saved.offTime)) {
            state.offTime = saved.offTime;
            const inpOff = $('inp-off');
            if (inpOff) inpOff.value = saved.offTime;
          }
          if (typeof saved.startTime === 'string' && /^\d{2}:\d{2}$/.test(saved.startTime)) {
            state.startTime = saved.startTime;
            const inpOn = $('inp-on');
            if (inpOn) inpOn.value = saved.startTime;
          }
          if (typeof saved.salary === 'number' && isFinite(saved.salary) && saved.salary >= 0) {
            state.salary = Math.round(saved.salary * 100) / 100;
            const inpSalary = $('inp-salary');
            if (inpSalary) inpSalary.value = String(state.salary);
          }
        }
      }
    } catch (e) {}

    try {
      if (api.storage) {
        const ui = await api.storage.get('bridge');
        if (ui && typeof ui === 'object') {
          if (ui.bubble === false) state.bridgeBubble = false;
          if (ui.dock === false) state.bridgeDock = false;
          syncBridgeUI();
        }
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.getMeta === 'function') {
        const meta = await api.pet.getMeta();
        if (meta) {
          state.catMeta = meta;
          if (typeof meta.locale === 'string') {
            state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
          }
        }
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.captureSnapshot === 'function') {
        const snap = await api.pet.captureSnapshot();
        if (snap && snap.dataUrl) {
          state.catSnap = snap.dataUrl;
          const img = $('cat-snap');
          const fb = $('cat-fallback');
          if (img) {
            img.src = snap.dataUrl;
            img.hidden = false;
          }
          if (fb) fb.hidden = true;
        }
      }
    } catch (e) {}

    try {
      if (api.activity && typeof api.activity.getDay === 'function') {
        const day = await api.activity.getDay(todayIso());
        applyDay(day);
      }
    } catch (e) {}

    if (api.on) {
      try {
        api.on('activity-tick', function (liveDay) {
          if (liveDay && (!liveDay.date || liveDay.date === todayIso())) applyDay(liveDay);
        });
        api.on('pet-changed', function () {
          syncSnapshot();
        });
      } catch (e) {}
    }

    render();
    updateDock(true);
  }

  function applyDay(day) {
    if (!day) return;
    const keys = typeof day.totalKeys === 'number' ? day.totalKeys : typeof day.keys === 'number' ? day.keys : 0;
    const clicks = typeof day.totalClicks === 'number' ? day.totalClicks : typeof day.clicks === 'number' ? day.clicks : 0;
    state.todayKeys = keys;
    state.todayClicks = clicks;
    renderSlack();
  }

  async function syncSnapshot() {
    const api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      const snap = await api.pet.captureSnapshot();
      if (snap && snap.dataUrl) {
        state.catSnap = snap.dataUrl;
        const img = $('cat-snap');
        const fb = $('cat-fallback');
        if (img) {
          img.src = snap.dataUrl;
          img.hidden = false;
        }
        if (fb) fb.hidden = true;
      }
    } catch (e) {}
  }

  function handleWindowUnload() {
    if (!state.bridgeDock || !bridge.dock) return;
    if (bridge.supportsCountdown) {
      updateDock(true);
      return;
    }
    const phase = shiftPhase();
    const zh = state.lang === 'zh';
    if (phase === 'work') {
      bridge.lastDockKey = '';
      bridge.slot({
        value: state.offTime || '18:00',
        unit: zh ? '下班' : 'off',
        badge: Number(state.salary) > 0 ? '¥' + earnedMoney().toFixed(0) : dockBadgeFor(slackIndex()),
        accent: 'amber',
        tooltip: zh ? '预计 ' + (state.offTime || '18:00') + ' 下班 · 点击打开' : 'Clock-out ' + (state.offTime || '18:00'),
      });
    }
  }
  window.addEventListener('beforeunload', handleWindowUnload);
  window.addEventListener('pagehide', handleWindowUnload);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
