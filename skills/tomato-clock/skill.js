(function () {
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;
  const BREAK_MIN = 5;

  const state = {
    duration: 25,
    remain: 25 * 60,
    mode: 'idle',
    rounds: 0,
    minutes: 0,
    streak: 0,
    today: '',
    lastDate: '',
    timer: null,
    tickAt: 0,
    endAt: 0,
    pendingNotice: null,
    pendingDockAction: null,
    lastDockActionId: '',
    lastDockActionAt: 0,
    stretchTimer: null,
    lang: 'zh',
    ready: false,
    catSnap: null,
    catMeta: null,
    bridgeBubble: true,
    bridgeDock: true,
    bridgeReact: true,
  };

  const TEXT = {
    zh: {
      title: '猫咪番茄钟',
      sub: '专注一轮，它就陪你一轮',
      start: '开始专注',
      pause: '暂停',
      resume: '继续',
      skipBreak: '跳过休息',
      reset: '重置',
      idle: '待开始',
      focus: '专注中',
      paused: '已暂停',
      rest: '休息中',
      restIdle: '休息',
      rounds: '今日完成轮',
      minutes: '今日专注分钟',
      streak: '连续专注天',
      done: '这一轮结束啦，歇 5 分钟',
      restDone: '休息结束，回来继续吧',
      saved: '战绩图已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      note: '100% 本地离线 · 不联网 · 不记录你打了什么字',
      cardTitle: '番茄专注战绩',
      cardWho: '和这只猫一起',
      minUnit: ' 分钟',
    },
    en: {
      title: 'Cat Pomodoro',
      sub: 'One round of focus, one round of company',
      start: 'Start focus',
      pause: 'Pause',
      resume: 'Resume',
      skipBreak: 'End break',
      reset: 'Reset',
      idle: 'Ready',
      focus: 'Focusing',
      paused: 'Paused',
      rest: 'On break',
      restIdle: 'Break',
      rounds: 'Rounds today',
      minutes: 'Focus minutes',
      streak: 'Streak days',
      done: 'Round complete, take a 5-minute break',
      restDone: 'Break over, ready for another round',
      saved: 'Card saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      note: '100% local and offline · no network · never records what you type',
      cardTitle: 'Pomodoro Report',
      cardWho: 'Together with this cat',
      minUnit: ' min',
    },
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

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (r < 10 ? '0' + r : '' + r);
  }

  function resolveCatDisplayName() {
    if (!state.catMeta) return '';
    if (typeof state.catMeta.catName === 'string' && state.catMeta.catName.trim()) {
      return state.catMeta.catName.trim();
    }
    if (
      typeof state.catMeta.name === 'string' &&
      state.catMeta.name.trim() &&
      state.catMeta.name.trim() !== 'KuroCat'
    ) {
      return state.catMeta.name.trim();
    }
    return '';
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function applyLocale() {
    const t = d();
    const titleEl = $('title');
    const subEl = $('sub');
    const noteEl = document.querySelector('.note');
    const customName = resolveCatDisplayName();
    if (titleEl) {
      titleEl.textContent = customName
        ? customName + (state.lang === 'zh' ? ' 的番茄钟' : "'s Pomodoro")
        : t.title;
    }
    if (subEl) subEl.textContent = t.sub;
    if (noteEl) noteEl.textContent = t.note;
    renderLabels();
  }

  function renderLabels() {
    const t = d();
    const zh = state.lang === 'zh';
    const btnStart = $('btn-start');
    if (btnStart) {
      if (state.mode === 'focus') btnStart.textContent = t.pause;
      else if (state.mode === 'paused') btnStart.textContent = t.resume;
      else if (state.mode === 'break') btnStart.textContent = t.skipBreak;
      else btnStart.textContent = t.start;
    }
    const btnReset = $('btn-reset');
    if (btnReset) btnReset.textContent = t.reset;
    const btnPng = $('btn-png');
    if (btnPng) btnPng.textContent = zh ? '保存战绩图' : 'Save card';
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.textContent = zh ? '复制到剪贴板' : 'Copy image';
    const btnBubble = $('toggle-bubble');
    if (btnBubble) btnBubble.textContent = zh ? '猫头顶气泡' : 'Pet bubble';
    const btnDock = $('toggle-dock');
    if (btnDock) btnDock.textContent = zh ? '猫旁小条' : 'Side dock';
    const btnReact = $('toggle-react');
    if (btnReact) btnReact.textContent = zh ? '桌宠互动' : 'Cat react';
    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      const m = parseInt(chips[i].getAttribute('data-min'), 10);
      if (m > 0) chips[i].textContent = m + t.minUnit;
    }
    const roundsLabel = document.querySelectorAll('.stat span');
    if (roundsLabel.length >= 3) {
      roundsLabel[0].textContent = t.rounds;
      roundsLabel[1].textContent = t.minutes;
      roundsLabel[2].textContent = t.streak;
    }
  }

  function phaseText() {
    const t = d();
    if (state.mode === 'focus') return t.focus;
    if (state.mode === 'paused') return t.paused;
    if (state.mode === 'break') return t.rest;
    return t.idle;
  }

  function currentProgress() {
    const total = state.mode === 'break' ? BREAK_MIN * 60 : state.duration * 60;
    if (total <= 0) return 0;
    const elapsed = Math.max(0, total - Math.max(0, state.remain));
    return Math.max(0, Math.min(1, elapsed / total));
  }

  function render() {
    const timeEl = $('time');
    const phaseEl = $('phase');
    if (timeEl) timeEl.textContent = fmt(state.remain);
    if (phaseEl) phaseEl.textContent = phaseText();

    const total = state.mode === 'break' ? BREAK_MIN * 60 : state.duration * 60;
    const ratio = Math.max(0, Math.min(1, state.remain / total));
    const fill = $('ring-fill');
    if (fill) {
      fill.style.strokeDasharray = RING_C.toFixed(2);
      fill.style.strokeDashoffset = (RING_C * (1 - ratio)).toFixed(2);
    }

    document.body.classList.toggle('is-break', state.mode === 'break');

    const roundsEl = $('rounds');
    if (roundsEl) roundsEl.textContent = '' + state.rounds;
    const minutesEl = $('minutes');
    if (minutesEl) minutesEl.textContent = '' + Math.round(state.minutes);
    const streakEl = $('streak');
    if (streakEl) streakEl.textContent = '' + state.streak;

    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      const m = parseInt(chips[i].getAttribute('data-min'), 10);
      chips[i].className = 'chip' + (m === state.duration ? ' is-on' : '');
    }

    renderLabels();
  }

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    const isRunning = state.mode === 'focus' || state.mode === 'break';
    const payload = {
      today: state.today,
      lastDate: state.lastDate,
      rounds: state.rounds,
      minutes: state.minutes,
      streak: state.streak,
      duration: state.duration,
      activeMode: state.mode,
      endAt: isRunning ? state.endAt : 0,
      pausedRemain: state.mode === 'paused' ? Math.max(1, Math.round(state.remain)) : 0,
    };
    window.KuroSkill.storage.set('pomodoro', payload).then(function () {}).catch(function () {});
  }

  function rollDate() {
    const today = todayIso();
    if (today === state.today) return false;
    if (state.today) {
      const prev = new Date(state.today + 'T00:00:00');
      const cur = new Date(today + 'T00:00:00');
      const diff = Math.round((cur - prev) / 86400000);
      if (diff === 1 && state.rounds > 0) {
        state.streak = Math.max(1, state.streak) + 1;
      } else if (diff > 1 || state.rounds === 0) {
        state.streak = 0;
      }
      state.lastDate = state.today;
    }
    state.today = today;
    state.rounds = 0;
    state.minutes = 0;
    return true;
  }

  // ---- v5.2.5 Skill API v2 桌面桥接：原生托管倒计时、进度条、快捷按钮、气泡与桌宠互动 ----
  var bridge = {
    bubble: null,
    dock: null,
    pet: null,
    supportsCountdown: false,
    supportsProgress: false,
    supportsQuickAction: false,
    lastDockAt: 0,
    lastDockKey: '',
    lastProgressBucket: -1,
    init: function (api) {
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') bridge.bubble = api.bubble;
      if (api.pet) bridge.pet = api.pet;
      if (api.dock && typeof api.dock.set === 'function') {
        bridge.dock = api.dock;
        bridge.supportsCountdown = !!api.dock.supportsCountdown;
        bridge.supportsProgress = !!api.dock.supportsProgress;
        bridge.supportsQuickAction = !!api.dock.supportsQuickAction;
      }
    },
    clip: function (s, n) {
      s = String(s == null ? '' : s);
      if (s.length <= n) return s;
      return s.slice(0, n - 1) + '…';
    },
    react: function (action, durationMs) {
      if (!state.bridgeReact || !bridge.pet || typeof bridge.pet.react !== 'function') return;
      try {
        var res = bridge.pet.react(action, durationMs ? { durationMs: durationMs } : {});
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    },
    sfx: function (sound) {
      if (!state.bridgeReact || !bridge.pet || typeof bridge.pet.playSfx !== 'function') return;
      try {
        var res = bridge.pet.playSfx(sound);
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    },
    say: function (opt) {
      if (!bridge.bubble || !state.bridgeBubble || !opt) return false;
      var ttl = Math.round(Number(opt.ttlMs) || 10000);
      if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
      if (ttl > 60000) ttl = 60000;
      var payload = { title: bridge.clip(opt.title, 72), ttlMs: ttl };
      if (opt.sub) payload.sub = bridge.clip(opt.sub, 84);
      if (opt.icon) payload.icon = opt.icon;
      if (opt.actionLabel) payload.actionLabel = bridge.clip(opt.actionLabel, 16);
      if (opt.accent) payload.accent = opt.accent;
      try {
        var res = bridge.bubble.show(payload);
        if (res && typeof res.catch === 'function') res.catch(function () {});
        return true;
      } catch (e) {
        return false;
      }
    },
    slot: function (opt) {
      if (!bridge.dock || !state.bridgeDock || !opt) return false;
      var progKey = typeof opt.progress === 'number' && isFinite(opt.progress) ? opt.progress.toFixed(2) : '';
      var qaKey = opt.quickAction ? opt.quickAction.id + ':' + opt.quickAction.label : '';
      var key = [
        opt.value,
        opt.unit || '',
        opt.badge || '',
        opt.countdownTo || '',
        progKey,
        qaKey,
        opt.onFinishBubble ? opt.onFinishBubble.title : '',
      ].join('|');
      if (key === bridge.lastDockKey) return true;
      var payload = { value: bridge.clip(opt.value, 16) };
      if (opt.unit) payload.unit = bridge.clip(opt.unit, 10);
      if (opt.badge) payload.badge = bridge.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = bridge.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      if (bridge.supportsProgress && typeof opt.progress === 'number' && isFinite(opt.progress)) {
        payload.progress = Math.max(0, Math.min(1, opt.progress));
      }
      if (bridge.supportsQuickAction && opt.quickAction) {
        payload.quickAction = opt.quickAction;
      }
      if (bridge.supportsCountdown && typeof opt.countdownTo === 'number' && opt.countdownTo > 0) {
        payload.countdownTo = opt.countdownTo;
        if (opt.onFinish) payload.onFinish = opt.onFinish;
        if (opt.onFinishBubble) payload.onFinishBubble = opt.onFinishBubble;
        if (opt.onFinishNext) payload.onFinishNext = opt.onFinishNext;
      }
      try {
        var res = bridge.dock.set(payload);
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
        var res = bridge.dock.clear();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    },
  };

  function clearStretchTimer() {
    if (state.stretchTimer) {
      clearTimeout(state.stretchTimer);
      state.stretchTimer = null;
    }
  }

  function petRemind(text) {
    if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
      try {
        window.KuroSkill.pet.remind(text).then(function () {}).catch(function () {});
      } catch (e) {}
    }
  }

  function notify(text, bubbleOpt) {
    showToast(text);
    var said = bubbleOpt ? bridge.say(bubbleOpt) : false;
    if (!said) petRemind(text);
  }

  function buildFocusFinishBubble(nextRounds, nextMinutes) {
    if (!state.bridgeBubble) return undefined;
    var zh = state.lang === 'zh';
    return {
      title: zh ? '这一轮结束啦' : 'Round complete',
      sub:
        (zh ? '今天第 ' + nextRounds + ' 轮 · 已专注 ' : 'Round ' + nextRounds + ' today · ') +
        Math.round(nextMinutes) +
        (zh ? ' 分钟' : ' min'),
      icon: '🍅',
      actionLabel: zh ? '查看休息' : 'View break',
      accent: 'rose',
      ttlMs: 12000,
    };
  }

  function buildBreakFinishBubble(nextStreak) {
    if (!state.bridgeBubble) return undefined;
    var zh = state.lang === 'zh';
    return {
      title: zh ? '休息结束，回来继续吧' : 'Break over',
      sub: zh ? '连续专注 ' + Math.max(1, nextStreak) + ' 天' : 'Streak ' + Math.max(1, nextStreak) + ' days',
      icon: '☕',
      accent: 'lime',
      ttlMs: 10000,
    };
  }

  function buildQuickAction(mode) {
    if (!bridge.supportsQuickAction) return undefined;
    var zh = state.lang === 'zh';
    if (mode === 'focus') {
      return {
        id: 'pause',
        label: '⏸',
        tooltip: zh ? '暂停番茄钟' : 'Pause timer',
        reaction: state.bridgeReact ? 'slow_blink' : undefined,
        sfx: state.bridgeReact ? 'click' : undefined,
      };
    }
    if (mode === 'paused') {
      return {
        id: 'resume',
        label: '▶',
        tooltip: zh ? '继续番茄钟' : 'Resume timer',
        reaction: state.bridgeReact ? 'happy' : undefined,
        sfx: state.bridgeReact ? 'chime' : undefined,
      };
    }
    if (mode === 'break') {
      return {
        id: 'skip-break',
        label: '⏭',
        tooltip: zh ? '结束休息' : 'End break',
        reaction: state.bridgeReact ? 'wave' : undefined,
        sfx: state.bridgeReact ? 'notice' : undefined,
      };
    }
    return undefined;
  }

  function updateDock(force) {
    var now = Date.now();
    if (state.mode === 'idle') {
      bridge.clear();
      return;
    }
    var prog = currentProgress();
    var progBucket = Math.floor(prog * 20);
    if (!force && bridge.supportsCountdown && (state.mode === 'focus' || state.mode === 'break')) {
      if (!bridge.supportsProgress || progBucket === bridge.lastProgressBucket) {
        return;
      }
    }
    if (!force && now - bridge.lastDockAt < 500) return;
    bridge.lastDockAt = now;
    bridge.lastProgressBucket = progBucket;
    var t = d();
    var zh = state.lang === 'zh';
    var label = state.mode === 'break' ? t.restIdle : state.mode === 'paused' ? t.paused : t.focus;
    var slotOpt = {
      value: fmt(state.remain),
      unit: zh ? '剩' : 'left',
      badge: label,
      accent: state.mode === 'break' ? 'lime' : 'violet',
      tooltip: zh ? '点击回到番茄钟' : 'Click to reopen the timer',
      progress: prog,
      quickAction: buildQuickAction(state.mode),
    };
    if (bridge.supportsCountdown && state.endAt > now) {
      if (state.mode === 'focus') {
        var nextRounds = state.rounds + 1;
        var nextMinutes = state.minutes + state.duration;
        var nextStreak = Math.max(1, state.streak);
        slotOpt.countdownTo = state.endAt;
        slotOpt.onFinishBubble = buildFocusFinishBubble(nextRounds, nextMinutes);
        slotOpt.onFinishNext = {
          value: fmt(BREAK_MIN * 60),
          unit: zh ? '剩' : 'left',
          badge: t.restIdle,
          accent: 'lime',
          tooltip: zh ? '休息中 · 点击回到番茄钟' : 'On break · Click to reopen',
          progress: 0,
          quickAction: buildQuickAction('break'),
          countdownTo: state.endAt + BREAK_MIN * 60 * 1000,
          onFinish: 'clear',
          onFinishBubble: buildBreakFinishBubble(nextStreak),
        };
      } else if (state.mode === 'break') {
        slotOpt.countdownTo = state.endAt;
        slotOpt.onFinish = 'clear';
        slotOpt.onFinishBubble = buildBreakFinishBubble(Math.max(1, state.streak));
      }
    }
    bridge.slot(slotOpt);
  }

  function stopTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.tickAt = Date.now();
    state.endAt = state.tickAt + Math.max(0, state.remain) * 1000;
    state.timer = setInterval(tick, 500);
  }

  function tick() {
    const now = Date.now();
    const nextRemain = state.endAt > 0
      ? Math.max(0, Math.ceil((state.endAt - now) / 1000))
      : Math.max(0, state.remain - Math.floor((now - state.tickAt) / 1000));
    if (nextRemain === state.remain) return;
    state.tickAt = now;
    state.remain = nextRemain;
    if (state.remain <= 0) {
      finishSegment();
      return;
    }
    render();
    updateDock(false);
  }

  function finishSegment() {
    stopTimer();
    clearStretchTimer();
    const t = d();
    const zh = state.lang === 'zh';
    if (state.mode === 'focus') {
      state.rounds += 1;
      state.minutes += state.duration;
      if (state.streak < 1) state.streak = 1;
      state.mode = 'break';
      state.remain = BREAK_MIN * 60;
      startTimer();
      persist();
      render();
      bridge.react('cheer', 3200);
      bridge.sfx('meow');
      state.stretchTimer = setTimeout(function () {
        state.stretchTimer = null;
        if (state.mode === 'break') {
          bridge.react('stretch', 2400);
        }
      }, 3600);
      notify(t.done, {
        title: zh ? '这一轮结束啦' : 'Round complete',
        sub: (zh ? '今天第 ' + state.rounds + ' 轮 · 已专注 ' : 'Round ' + state.rounds + ' today · ') + Math.round(state.minutes) + (zh ? ' 分钟' : ' min'),
        icon: '🍅',
        actionLabel: zh ? '查看休息' : 'View break',
        accent: 'rose',
        ttlMs: 12000,
      });
      updateDock(true);
    } else if (state.mode === 'break') {
      state.mode = 'idle';
      state.endAt = 0;
      state.remain = state.duration * 60;
      persist();
      render();
      bridge.react('wave', 2400);
      bridge.sfx('notice');
      notify(t.restDone, {
        title: zh ? '休息结束，回来继续吧' : 'Break over',
        sub: zh ? '连续专注 ' + Math.max(1, state.streak) + ' 天' : 'Streak ' + Math.max(1, state.streak) + ' days',
        icon: '☕',
        accent: 'lime',
        ttlMs: 10000,
      });
      updateDock(true);
    } else {
      state.endAt = 0;
      state.remain = state.duration * 60;
      persist();
      render();
      updateDock(true);
    }
  }

  function pauseFocus(silentReact) {
    if (state.mode !== 'focus') return;
    stopTimer();
    clearStretchTimer();
    state.mode = 'paused';
    state.endAt = 0;
    persist();
    render();
    updateDock(true);
    if (!silentReact) {
      bridge.react('slow_blink', 1600);
      bridge.sfx('click');
    }
  }

  function resumeFocus(silentReact) {
    if (state.mode !== 'paused') return;
    clearStretchTimer();
    state.mode = 'focus';
    startTimer();
    persist();
    render();
    updateDock(true);
    if (!silentReact) {
      bridge.react('happy', 1800);
      bridge.sfx('chime');
    }
  }

  function skipBreak(silentReact) {
    if (state.mode !== 'break') return;
    stopTimer();
    clearStretchTimer();
    state.mode = 'idle';
    state.endAt = 0;
    state.remain = state.duration * 60;
    persist();
    render();
    updateDock(true);
    if (!silentReact) {
      bridge.react('wave', 2000);
      bridge.sfx('notice');
    }
  }

  function onStartClick() {
    rollDate();
    if (state.mode === 'focus') {
      pauseFocus(false);
      return;
    }
    if (state.mode === 'paused') {
      resumeFocus(false);
      return;
    }
    if (state.mode === 'break') {
      skipBreak(false);
      return;
    }
    clearStretchTimer();
    state.mode = 'focus';
    state.remain = state.duration * 60;
    startTimer();
    persist();
    render();
    updateDock(true);
    bridge.react('curious', 2000);
    bridge.sfx('chime');
  }

  function onResetClick() {
    stopTimer();
    clearStretchTimer();
    state.mode = 'idle';
    state.endAt = 0;
    state.remain = state.duration * 60;
    persist();
    render();
    updateDock(true);
  }

  function onDurationClick(ev) {
    const btn = ev.currentTarget;
    const m = parseInt(btn.getAttribute('data-min'), 10);
    if (!m || m === state.duration) return;
    stopTimer();
    clearStretchTimer();
    state.duration = m;
    state.mode = 'idle';
    state.endAt = 0;
    state.remain = m * 60;
    persist();
    render();
    updateDock(true);
  }

  function handleDockAction(payload) {
    if (!payload || typeof payload !== 'object') return;
    const actionId = typeof payload.actionId === 'string' ? payload.actionId : '';
    if (!actionId) return;
    const now = Date.now();
    if (actionId === state.lastDockActionId && now - state.lastDockActionAt < 700) {
      return;
    }
    if (!state.ready) {
      state.pendingDockAction = actionId;
      return;
    }
    state.lastDockActionId = actionId;
    state.lastDockActionAt = now;
    if (actionId === 'pause' && state.mode === 'focus') {
      pauseFocus(true);
    } else if (actionId === 'resume' && state.mode === 'paused') {
      resumeFocus(true);
    } else if (actionId === 'skip-break' && state.mode === 'break') {
      skipBreak(true);
    }
  }

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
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
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 720, 900);
    bg.addColorStop(0, '#fff8fc');
    bg.addColorStop(0.55, '#fbeeff');
    bg.addColorStop(1, '#f1e6fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 900);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, 40, 40, 640, 820, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,92,168,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#8a5fb8';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-TOMATO-CLOCK', 76, 96);

    ctx.fillStyle = '#33254a';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(t.cardTitle, 76, 152);

    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    const customName = resolveCatDisplayName();
    const who = customName ? t.cardWho + ' ' + customName : t.sub;
    ctx.fillText(who, 76, 190);

    const catY = 226;
    const catBox = 320;
    ctx.save();
    roundRect(ctx, 356, catY, catBox, catBox, 28);
    ctx.clip();
    const img = await loadCatImage();
    if (img) {
      const scale = Math.min(catBox / img.width, catBox / img.height) * 0.94;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, 356 + (catBox - w) / 2, catY + (catBox - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#f1e6fb';
      ctx.fillRect(356, catY, catBox, catBox);
      ctx.font = '900 120px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9a6e6';
      ctx.fillText('🍅', 356 + catBox / 2, catY + catBox / 2 + 40);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(126,92,168,0.12)';
    roundRect(ctx, 356, catY, catBox, catBox, 28);
    ctx.stroke();

    const dax = state.today || todayIso();
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(dax, 76, 300);

    ctx.fillStyle = '#4aa98a';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + state.rounds, 76, 400);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.rounds, 76, 432);

    ctx.fillStyle = '#e0688a';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + Math.round(state.minutes), 76, 540);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.minutes, 76, 572);

    ctx.fillStyle = '#5a3f7d';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + state.streak, 76, 680);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.streak, 76, 712);

    ctx.strokeStyle = 'rgba(126,92,168,0.18)';
    ctx.beginPath();
    ctx.moveTo(76, 748);
    ctx.lineTo(644, 748);
    ctx.stroke();

    ctx.fillStyle = '#a397b8';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(t.note, 76, 786);
    ctx.fillText('KuroCat Skills · MIT', 76, 814);

    return canvas.toDataURL('image/png');
  }

  function fileName() {
    return 'kurocat-tomato-' + (state.today || todayIso()) + '.png';
  }

  async function onSave() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(dataUrl, fileName());
      }
      showToast(t.saved);
    } catch (e) {
      showToast(t.fail);
    }
  }

  async function onCopy() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.copyPng === 'function') {
        await window.KuroSkill.image.copyPng(dataUrl);
      }
      showToast(t.copied);
    } catch (e) {
      showToast(t.fail);
    }
  }

  function bind() {
    const btnStart = $('btn-start');
    if (btnStart) btnStart.addEventListener('click', onStartClick);
    const btnReset = $('btn-reset');
    if (btnReset) btnReset.addEventListener('click', onResetClick);
    const btnPng = $('btn-png');
    if (btnPng) btnPng.addEventListener('click', onSave);
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.addEventListener('click', onCopy);
    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', onDurationClick);
    }
  }

  function applyStored(saved) {
    if (!saved || typeof saved !== 'object') {
      state.today = todayIso();
      return;
    }
    state.today = saved.today || todayIso();
    state.lastDate = saved.lastDate || '';
    state.rounds = typeof saved.rounds === 'number' ? saved.rounds : 0;
    state.minutes = typeof saved.minutes === 'number' ? saved.minutes : 0;
    state.streak = typeof saved.streak === 'number' ? saved.streak : 0;
    state.duration = typeof saved.duration === 'number' && saved.duration > 0 ? saved.duration : 25;
    state.remain = state.duration * 60;
    state.mode = 'idle';
    state.endAt = 0;
    state.pendingNotice = null;
    rollDate();

    const now = Date.now();
    const savedMode = typeof saved.activeMode === 'string' ? saved.activeMode : 'idle';
    const savedEndAt = typeof saved.endAt === 'number' && isFinite(saved.endAt) ? saved.endAt : 0;
    const savedPaused = typeof saved.pausedRemain === 'number' && isFinite(saved.pausedRemain) ? saved.pausedRemain : 0;

    if (savedMode === 'paused' && savedPaused > 0) {
      state.mode = 'paused';
      state.remain = Math.min(state.duration * 60, Math.max(1, Math.round(savedPaused)));
    } else if (savedMode === 'focus' && savedEndAt > 0) {
      if (savedEndAt > now) {
        state.mode = 'focus';
        state.endAt = savedEndAt;
        state.remain = Math.max(1, Math.ceil((savedEndAt - now) / 1000));
      } else {
        // Focus finished while window was closed: credit the round cleanly
        state.rounds += 1;
        state.minutes += state.duration;
        if (state.streak < 1) state.streak = 1;
        const breakEndAt = savedEndAt + BREAK_MIN * 60 * 1000;
        if (breakEndAt > now) {
          state.mode = 'break';
          state.endAt = breakEndAt;
          state.remain = Math.max(1, Math.ceil((breakEndAt - now) / 1000));
          state.pendingNotice = 'focusDone';
        } else {
          state.mode = 'idle';
          state.endAt = 0;
          state.remain = state.duration * 60;
          state.pendingNotice = 'focusDone';
        }
      }
    } else if (savedMode === 'break' && savedEndAt > 0) {
      if (savedEndAt > now) {
        state.mode = 'break';
        state.endAt = savedEndAt;
        state.remain = Math.max(1, Math.ceil((savedEndAt - now) / 1000));
      } else {
        state.mode = 'idle';
        state.endAt = 0;
        state.remain = state.duration * 60;
        state.pendingNotice = 'breakDone';
      }
    }
  }

  function syncBridgeUI() {
    const b = $('toggle-bubble');
    const k = $('toggle-dock');
    const r = $('toggle-react');
    if (b) b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
    if (k) k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
    if (r) r.className = 'mini' + (state.bridgeReact ? ' is-on' : '');
  }

  function saveBridge() {
    const api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage
        .set('bridge', {
          bubble: !!state.bridgeBubble,
          dock: !!state.bridgeDock,
          react: !!state.bridgeReact,
        })
        .then(function () {})
        .catch(function () {});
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
        if (bridge.supportsCountdown && (state.mode === 'focus' || state.mode === 'break')) {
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
        if (state.bridgeDock) updateDock(true);
      });
    }
    const r = $('toggle-react');
    if (r) {
      r.addEventListener('click', function () {
        state.bridgeReact = !state.bridgeReact;
        syncBridgeUI();
        saveBridge();
        if (state.bridgeReact) {
          bridge.react('happy', 1400);
          bridge.sfx('click');
        }
        if (state.mode !== 'idle' && state.bridgeDock) {
          bridge.lastDockKey = '';
          updateDock(true);
        }
      });
    }
    syncBridgeUI();
  }

  async function init() {
    state.today = todayIso();
    bind();
    bindBridge();
    render();

    const api = window.KuroSkill;
    if (!api) {
      state.ready = true;
      render();
      return;
    }

    bridge.init(api);
    if (typeof api.on === 'function') {
      api.on('dock-action', handleDockAction);
    }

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
        const saved = await api.storage.get('pomodoro');
        applyStored(saved);
      }
    } catch (e) {
      state.today = todayIso();
    }

    try {
      if (api.storage) {
        const ui = await api.storage.get('bridge');
        if (ui && typeof ui === 'object') {
          if (ui.bubble === false) state.bridgeBubble = false;
          if (ui.dock === false) state.bridgeDock = false;
          if (ui.react === false) state.bridgeReact = false;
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

    state.ready = true;
    applyLocale();
    if (state.mode === 'focus' || state.mode === 'break') {
      const targetEndAt = state.endAt;
      startTimer();
      if (targetEndAt > Date.now()) {
        state.endAt = targetEndAt;
      }
    }
    if (state.pendingNotice) {
      const kind = state.pendingNotice;
      state.pendingNotice = null;
      persist();
      const t = d();
      if (kind === 'focusDone') {
        showToast(t.done);
        bridge.react('cheer', 2600);
        bridge.sfx('chime');
      } else if (kind === 'breakDone') {
        showToast(t.restDone);
        bridge.react('wave', 2000);
      }
    }
    if (state.pendingDockAction) {
      const act = state.pendingDockAction;
      state.pendingDockAction = null;
      handleDockAction({ actionId: act });
    }
    render();
    updateDock(true);
  }

  function fmtClockHM(ts) {
    const dt = new Date(ts);
    const p = (n) => (n < 10 ? '0' + n : '' + n);
    return p(dt.getHours()) + ':' + p(dt.getMinutes());
  }

  function setClosedDock() {
    if (!state.bridgeDock || !bridge.dock) return;
    const t = d();
    const zh = state.lang === 'zh';
    if ((state.mode === 'focus' || state.mode === 'break') && state.endAt > Date.now()) {
      const endHM = fmtClockHM(state.endAt);
      const label = state.mode === 'break' ? t.restIdle : t.focus;
      bridge.lastDockKey = '';
      bridge.slot({
        value: endHM,
        unit: zh ? '结束' : 'ends',
        badge: label,
        accent: state.mode === 'break' ? 'lime' : 'violet',
        tooltip: zh
          ? '预计 ' + endHM + ' 结束 · 点击回到番茄钟'
          : 'Ends at ' + endHM + ' · Click to reopen',
      });
      return;
    }
    if (state.mode === 'paused') {
      bridge.lastDockKey = '';
      bridge.slot({
        value: fmt(state.remain),
        unit: zh ? '剩' : 'left',
        badge: t.paused,
        accent: 'violet',
        progress: currentProgress(),
        quickAction: buildQuickAction('paused'),
        tooltip: zh ? '已暂停 · 点击回到番茄钟' : 'Paused · Click to reopen',
      });
      return;
    }
    bridge.clear();
  }

  function handleWindowUnload() {
    clearStretchTimer();
    if (state.mode === 'focus' || state.mode === 'break') {
      persist();
      if (bridge.supportsCountdown) {
        updateDock(true);
      } else {
        setClosedDock();
      }
    } else if (state.mode === 'paused') {
      persist();
      setClosedDock();
    } else {
      bridge.clear();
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
