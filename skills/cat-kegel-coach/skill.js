/* 猫咪提肛小练 (KCS-CAT-KEGEL) · 作者：嘀嗒 · MIT · 纯本地离线 */
(function () {
  'use strict';

  const Engine = window.KegelCoachEngine;
  const host = window.KuroSkill || null;
  if (!Engine) return;

  const $ = (id) => document.getElementById(id);
  const STORE_KEY = 'cat-kegel-coach-v1';
  const W = 390;
  const H = 510;
  const RING_LENGTH = 351.858;
  const INTERVALS = [15, 30, 45, 60];
  const REP_CHOICES = [6, 8, 10];

  const prefs = { intervalMin: 45, reps: 8, muted: false, reminderEnabled: true, inputMode: 'hold', contractKey: 'Space' };
  const stats = {
    todayDate: dayKey(), todayReps: 0, totalReps: 0,
    streak: 0, lastPracticeDay: '', best: 0,
  };

  let nextAt = Date.now() + prefs.intervalMin * 60000;
  let session = null;
  let sessionPaused = false;
  let suspended = true;
  let privacy = false;
  let resuming = false;
  let settingsOpen = false;
  let capturingKey = false;
  let due = false;
  let tickTimer = 0;
  let saveTimer = 0;
  let toastTimer = 0;
  let lastTick = 0;
  let lastPoseAt = 0;
  let lastPulseAt = 0;
  let lastInteractAt = 0;
  let lastDockAt = 0;
  const side = 1;
  let petPawDataUrl = '';
  let preparedPawDataUrl = '';
  let audio = null;
  let soundRendered = null;
  let dotsSignature = '';
  const subscriptions = [];

  async function ask(fn) {
    if (!host) return null;
    try { return await fn(host); } catch (_) { return null; }
  }

  function dayKey(date) {
    const d = date || new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function yesterdayKey() {
    const now = new Date();
    return dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  }

  function safeInt(value, fallback, max) {
    return Number.isSafeInteger(value) && value >= 0 ? Math.min(max, value) : fallback;
  }

  function validContractKey(code) {
    return typeof code === 'string' && /^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code) &&
      code !== 'Escape' && code !== 'MetaLeft' && code !== 'MetaRight';
  }

  function keyLabel(code) {
    const named = {
      Space: '空格 Space', Enter: '回车 Enter', Backspace: '退格 Backspace',
      Tab: 'Tab', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End',
      PageUp: 'Page Up', PageDown: 'Page Down', ArrowUp: '↑', ArrowDown: '↓',
      ArrowLeft: '←', ArrowRight: '→', ShiftLeft: '左 Shift', ShiftRight: '右 Shift',
      ControlLeft: '左 Ctrl', ControlRight: '右 Ctrl', AltLeft: '左 Alt', AltRight: '右 Alt',
    };
    if (named[code]) return named[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad[0-9]$/.test(code)) return '小键盘 ' + code.slice(6);
    return String(code || '未设置').replace(/([a-z])/g, (letter) => letter.toUpperCase());
  }

  function loadSaved(data) {
    if (!data || typeof data !== 'object') return;
    if (INTERVALS.includes(data.intervalMin)) prefs.intervalMin = data.intervalMin;
    if (REP_CHOICES.includes(data.reps)) prefs.reps = data.reps;
    prefs.muted = data.muted === true;
    if (typeof data.reminderEnabled === 'boolean') prefs.reminderEnabled = data.reminderEnabled;
    if (data.inputMode === 'hold' || data.inputMode === 'free') prefs.inputMode = data.inputMode;
    if (validContractKey(data.contractKey)) prefs.contractKey = data.contractKey;
    stats.todayDate = typeof data.todayDate === 'string' ? data.todayDate : dayKey();
    stats.todayReps = safeInt(data.todayReps, 0, 1000000);
    stats.totalReps = safeInt(data.totalReps, 0, 1000000000);
    stats.streak = safeInt(data.streak, 0, 1000000);
    stats.lastPracticeDay = typeof data.lastPracticeDay === 'string' ? data.lastPracticeDay : '';
    stats.best = safeInt(data.best, 0, 100);
    const now = Date.now();
    nextAt = Number.isFinite(data.nextAt) && data.nextAt > now - 7 * 86400000 && data.nextAt < now + 7 * 86400000
      ? data.nextAt
      : now + prefs.intervalMin * 60000;
    rollDay();
  }

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const data = {
      version: 3,
      intervalMin: prefs.intervalMin,
      reps: prefs.reps,
      muted: prefs.muted,
      reminderEnabled: prefs.reminderEnabled,
      inputMode: prefs.inputMode,
      contractKey: prefs.contractKey,
      nextAt,
      todayDate: stats.todayDate,
      todayReps: stats.todayReps,
      totalReps: stats.totalReps,
      streak: stats.streak,
      lastPracticeDay: stats.lastPracticeDay,
      best: stats.best,
    };
    void ask((k) => k.storage.set(STORE_KEY, data));
  }

  function saveSoon() {
    if (!saveTimer) saveTimer = setTimeout(saveNow, 400);
  }

  function rollDay() {
    const today = dayKey();
    if (stats.todayDate === today) return;
    stats.todayDate = today;
    stats.todayReps = 0;
    saveSoon();
  }

  function levelInfo() {
    if (stats.totalReps >= 400) return 'LV.4 节奏主理';
    if (stats.totalReps >= 160) return 'LV.3 稳定合拍';
    if (stats.totalReps >= 40) return 'LV.2 轻松进阶';
    return 'LV.1 轻松起步';
  }

  function activeSession() {
    return Boolean(session && !sessionPaused && ['ready', 'contract', 'relax'].includes(session.phase));
  }

  function setText(id, value) {
    const text = String(value);
    if ($(id).textContent !== text) $(id).textContent = text;
  }

  function formatClock(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(seconds / 60);
    return String(mins).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }

  function sessionRemaining() {
    if (!session) return 0;
    const roundMs = session.contractMs + session.relaxMs;
    if (session.phase === 'ready') return session.readyMs - session.phaseMs + session.reps * roundMs;
    if (session.phase === 'done') return 0;
    const inRound = session.phase === 'relax' ? session.contractMs + session.phaseMs : session.phaseMs;
    return Math.max(0, session.reps * roundMs - (session.rep * roundMs + inRound));
  }

  function syncSound() {
    if (soundRendered === prefs.muted) return;
    soundRendered = prefs.muted;
    const label = prefs.muted ? '打开声音' : '关闭声音';
    $('btn-sound').title = label;
    $('btn-sound').setAttribute('aria-label', label);
    $('btn-sound').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l4 4V6l-4 4H4Z"/>' +
      (prefs.muted ? '<path d="m16 9 5 6m0-6-5 6"/>' : '<path d="M15 9q3 3 0 6m3-9q5 6 0 12"/>') + '</svg>';
  }

  function renderDots() {
    const signature = session ? session.reps + ':' + session.rep + ':' + session.phase : 'none';
    if (signature === dotsSignature) return;
    dotsSignature = signature;
    const container = $('rep-dots');
    container.replaceChildren();
    if (!session) return;
    for (let i = 0; i < session.reps; i++) {
      const dot = document.createElement('i');
      if (i < session.rep) dot.className = 'done';
      else if (i === session.rep && session.phase !== 'done') dot.className = 'current';
      else if (session.phase === 'done') dot.className = 'done';
      container.appendChild(dot);
    }
  }

  function render() {
    const done = Boolean(session && session.phase === 'done');
    const showPaused = !settingsOpen && !done && (suspended || sessionPaused);
    const phase = suspended || sessionPaused ? 'paused' : session ? session.phase : due ? 'due' : 'idle';
    appPhase(phase);
    $('play-view').hidden = settingsOpen || done || showPaused;
    $('result-view').hidden = settingsOpen || !done;
    $('paused-view').hidden = settingsOpen || !showPaused;
    $('settings-view').hidden = !settingsOpen;
    $('privacy-cover').hidden = !privacy;

    setText('level', levelInfo());
    setText('today-top', stats.todayReps);
    setText('today-reps', stats.todayReps);
    setText('streak', stats.streak);
    setText('best', stats.best ? stats.best : '--');
    $('home-stats').hidden = Boolean(session);
    $('rep-dots').hidden = !session;
    $('btn-stop').hidden = !activeSession();
    $('btn-settings').disabled = Boolean(session && !done);
    setText('btn-pause', sessionPaused ? '继续' : '暂停');
    $('btn-pause').disabled = suspended || settingsOpen || done || (!activeSession() && !sessionPaused);
    $('btn-resume').disabled = privacy || resuming;
    $('interval-select').value = String(prefs.intervalMin);
    $('interval-select').disabled = !prefs.reminderEnabled;
    $('btn-reminder-toggle').classList.toggle('on', prefs.reminderEnabled);
    $('btn-reminder-toggle').setAttribute('aria-checked', String(prefs.reminderEnabled));
    $('btn-reminder-toggle').title = prefs.reminderEnabled ? '点击关闭定时提醒，仍可手动跟练' : '点击开启定时提醒';
    $('reps-select').value = String(prefs.reps);
    $('input-mode-select').value = prefs.inputMode;
    $('btn-capture-key').disabled = prefs.inputMode !== 'hold';
    $('btn-capture-key').classList.toggle('capturing', capturingKey);
    setText('btn-capture-key', capturingKey ? '请按任意键…' : keyLabel(prefs.contractKey));
    syncSound();
    renderDots();

    if (session) {
      setText('next-label', done ? (session.scoreInput ? '本轮默契' : '纯跟练') : '本轮剩余');
      setText('countdown', done ? (session.scoreInput ? Engine.averageScore(session) + ' 分' : '完成') : formatClock(sessionRemaining()));
    } else {
      setText('next-label', prefs.reminderEnabled ? '下次提醒' : '定时提醒');
      setText('countdown', prefs.reminderEnabled ? (due ? '现在' : formatClock(nextAt - Date.now())) : '已关闭');
    }

    if (!session) {
      setText('phase-kicker', due ? '嘀嗒提醒 · 舒展一下' : '嘀嗒一下 · 自然呼吸');
      setText('phase-title', due ? '该轻轻动一下啦' : '工位轻轻练');
      setText('phase-subtitle', prefs.reps + ' 次 · 收紧 3 秒 · 放松 4 秒');
    } else if (session.phase === 'ready') {
      setText('phase-kicker', session.scoreInput ? '准备一下 · 先别按' : '准备一下 · 无需按键');
      setText('phase-title', '跟着猫咪');
      setText('phase-subtitle', '保持自然呼吸，马上开始第 1 次');
    } else if (session.phase === 'contract') {
      setText('phase-kicker', '第 ' + (session.rep + 1) + ' / ' + session.reps + ' 次 · 收紧');
      setText('phase-title', '轻轻夹住');
      setText('phase-subtitle', session.scoreInput ? '按住猫爪或' + keyLabel(prefs.contractKey) + ' · 不要憋气' : '无需按键 · 跟着节奏轻轻收紧');
    } else if (session.phase === 'relax') {
      setText('phase-kicker', '第 ' + (session.rep + 1) + ' / ' + session.reps + ' 次 · 放松');
      setText('phase-title', '慢慢松开');
      setText('phase-subtitle', session.scoreInput ? '松开按钮，让身体完全放松' : '无需按键 · 让身体完全放松');
    }

    let actionLabel = '开始跟练';
    if (suspended) actionLabel = resuming ? '正在准备…' : '继续';
    else if (settingsOpen) actionLabel = '完成';
    else if (sessionPaused) actionLabel = '继续跟练';
    else if (done) actionLabel = '再练一组';
    else if (session && !session.scoreInput) actionLabel = '跟练中 · 无需按键';
    else if (session && session.phase === 'ready') actionLabel = '准备…';
    else if (session && session.phase === 'contract') actionLabel = '按住 · 收紧';
    else if (session && session.phase === 'relax') actionLabel = '松开 · 放松';
    setText('action-text', actionLabel);
    $('action').disabled = resuming || Boolean(session && activeSession() && (!session.scoreInput || session.phase === 'ready'));

    if (done) {
      const average = Engine.averageScore(session);
      setText('result-average', session.scoreInput ? average : '✓');
      setText('result-score-label', session.scoreInput ? '默契分' : '纯跟练');
      setText('result-title', session.scoreInput ? (average >= 90 ? '节奏刚刚好' : average >= 70 ? '稳稳合拍' : '完成就很棒') : '跟练完成');
      setText('result-detail', session.scoreInput ? '完成 ' + session.reps + ' 次，记得让全身也舒展一下。' : '完成 ' + session.reps + ' 次，免按键模式不计默契分。');
      setText('result-best', stats.best + ' 分');
      $('result-best').parentElement.hidden = !session.scoreInput;
    }
    if (showPaused) {
      setText('paused-title', suspended ? '已暂停' : '先停一下');
      setText('paused-text', suspended
        ? '点击继续恢复提醒与跟练。'
        : '本轮停在第 ' + Math.min(session.rep + 1, session.reps) + ' 次，准备好再继续。');
    }

    let progress = 0;
    if (session && session.phase === 'ready') progress = session.phaseMs / session.readyMs;
    else if (session && session.phase === 'contract') progress = session.phaseMs / session.contractMs;
    else if (session && session.phase === 'relax') progress = session.phaseMs / session.relaxMs;
    else if (done) progress = 1;
    $('ring-value').style.strokeDashoffset = String(RING_LENGTH * (1 - Math.max(0, Math.min(1, progress))));
  }

  function appPhase(phase) {
    if ($('app').dataset.phase !== phase) $('app').dataset.phase = phase;
  }

  function appClass(name, on) {
    $('app').classList.toggle(name, on);
  }

  function toast(text) {
    clearTimeout(toastTimer);
    setText('toast', text);
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1700);
  }

  function tone(freq, duration, volume, delay) {
    if (prefs.muted || suspended || privacy) return;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audio) audio = new AudioCtor();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const start = audio.currentTime + (delay || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.035, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (duration || 0.1));
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + (duration || 0.1) + 0.02);
    } catch (_) { /* 无音频设备时静默降级 */ }
  }

  function vfx(kind, color) {
    void ask((k) => k.overlay.spawnVfx({ kind, x: 0.5, y: 0.28, color }));
  }

  function stopPet() {
    appClass('is-holding', false);
    void ask((k) => k.pet.clearPose());
  }

  function sendPose() {
    if (!activeSession() || suspended) return;
    lastPoseAt = performance.now();
    if (session.phase === 'ready') {
      void ask((k) => k.pet.playMotion('watch', { facing: side, progress: 0.5, gazeX: -side * 0.5, gazeYUp: 0.1 }));
      return;
    }
    const contract = session.phase === 'contract';
    const duration = contract ? session.contractMs : session.relaxMs;
    const wave = Math.sin(Math.PI * Math.max(0, Math.min(1, session.phaseMs / duration)));
    void ask((k) => k.pet.setPose(contract ? {
      weight: 0.82,
      rootOffsetY: 0.035 + wave * 0.025,
      squash: 0.12 + wave * 0.07,
      torsoRumpLift: 0.24 + wave * 0.10,
      torsoStretchY: -0.055,
      catchHappy: 0.30,
      tailUpright: 0.25,
    } : {
      weight: 0.72,
      rootOffsetY: 0.07 + wave * 0.025,
      squash: -0.055,
      torsoRumpLift: 0.08,
      torsoStretchY: 0.15 + wave * 0.07,
      catchHappy: 0.65,
      tailUpright: 0.45,
    }));
  }

  function scheduleNext() {
    nextAt = Date.now() + prefs.intervalMin * 60000;
    due = false;
    saveSoon();
  }

  function remind() {
    due = true;
    tone(659, 0.16, 0.035);
    tone(880, 0.18, 0.025, 0.13);
    vfx('exclamation', '#ffd66b');
    void ask((k) => k.bubble.show({ icon: '🐾', title: '该轻轻动一下啦', sub: prefs.reps + ' 次收放小练，量力而行', accent: 'amber', ttlMs: 6000 }));
    void ask((k) => k.pet.playMotion('watch', { facing: side, progress: 1, intensity: 0.7 }));
    render();
  }

  function startSession() {
    if (suspended || privacy) return;
    session = Engine.createSession({ reps: prefs.reps, scoreInput: prefs.inputMode === 'hold' });
    sessionPaused = false;
    due = false;
    settingsOpen = false;
    lastTick = performance.now();
    lastPoseAt = 0;
    tone(523, 0.09, 0.025);
    render();
  }

  function stopSession() {
    if (!session) return;
    Engine.setHeld(session, false);
    session = null;
    sessionPaused = false;
    stopPet();
    scheduleNext();
    render();
  }

  function pauseSession() {
    if (!activeSession()) return;
    Engine.setHeld(session, false);
    sessionPaused = true;
    stopPet();
    render();
  }

  function resumePausedSession() {
    if (!sessionPaused || suspended || privacy) return;
    sessionPaused = false;
    lastTick = performance.now();
    lastPoseAt = 0;
    tone(440, 0.08, 0.02);
    render();
  }

  function completeSession(average) {
    clearTimeout(toastTimer);
    $('toast').classList.remove('show');
    rollDay();
    const today = dayKey();
    stats.todayReps = Math.min(1000000, stats.todayReps + session.reps);
    stats.totalReps = Math.min(1000000000, stats.totalReps + session.reps);
    if (stats.lastPracticeDay !== today) {
      stats.streak = stats.lastPracticeDay === yesterdayKey() ? stats.streak + 1 : 1;
      stats.lastPracticeDay = today;
    }
    if (Number.isFinite(average)) stats.best = Math.max(stats.best, average);
    scheduleNext();
    saveNow();
    stopPet();
    void ask((k) => k.pet.playMotion('celebrate', { facing: side, progress: 1, intensity: 0.85 }));
    vfx('heart', '#ff729d');
    tone(523, 0.18, 0.035);
    tone(659, 0.18, 0.03, 0.12);
    tone(784, 0.25, 0.028, 0.24);
    void ask((k) => k.bubble.show({
      icon: '✨',
      title: session.scoreInput ? '完成一组，节奏刚刚好' : '完成一组，记得舒展一下',
      sub: session.scoreInput ? session.reps + ' 次 · 默契 ' + average + ' 分' : session.reps + ' 次 · 免按键纯跟练',
      accent: 'violet', ttlMs: 5000,
    }));
  }

  function handleEvents(events) {
    for (const event of events) {
      if (event.type === 'phase') {
        if (event.phase === 'contract') {
          tone(540, 0.08, 0.022);
          setText('live', session.scoreInput ? '第 ' + event.rep + ' 次，收紧，请按住。' : '第 ' + event.rep + ' 次，收紧。');
        } else {
          tone(340, 0.11, 0.02);
          setText('live', '放松，请松开。');
        }
      } else if (event.type === 'rep') {
        toast(event.rating === 'free' ? '第 ' + event.rep + ' 次 · 完成' : '第 ' + event.rep + ' 次 · 默契 ' + event.score);
        vfx(event.rating === 'perfect' ? 'star' : 'spark', event.rating === 'perfect' ? '#ffd66b' : '#ff9bb7');
      } else if (event.type === 'complete') {
        completeSession(event.average);
        setText('live', session.scoreInput ? '本轮完成，默契 ' + event.average + ' 分。' : '本轮纯跟练完成。');
      }
    }
  }

  function setHeld(on) {
    if (!session || !session.scoreInput || !activeSession() || session.phase === 'ready') on = false;
    if (session) Engine.setHeld(session, on);
    appClass('is-holding', on);
  }

  function tick() {
    if (suspended) return;
    rollDay();
    const now = performance.now();
    const elapsed = lastTick ? now - lastTick : 100;
    lastTick = now;
    if (activeSession()) {
      if (elapsed > 800) {
        pauseSession();
        toast('离开较久，已为你暂停');
      } else {
        handleEvents(Engine.advance(session, elapsed));
        if (activeSession() && now - lastPoseAt >= 240) sendPose();
      }
    }
    if (prefs.reminderEnabled && !session && Date.now() >= nextAt && !due) remind();
    render();
    if (Date.now() - lastDockAt >= 1000) updateDock();
  }

  function updateDock() {
    lastDockAt = Date.now();
    if (!host || suspended) return;
    if (activeSession()) {
      const per = session.contractMs + session.relaxMs;
      const inRound = session.phase === 'ready' ? 0 : session.phaseMs + (session.phase === 'relax' ? session.contractMs : 0);
      const progress = session.phase === 'ready' ? 0 : (session.rep * per + inRound) / (session.reps * per);
      void ask((k) => k.dock.set({ value: Math.min(session.rep + 1, session.reps) + '/' + session.reps, badge: '跟练中', accent: 'violet', progress }));
    } else if (session && session.phase === 'done') {
      const average = Engine.averageScore(session);
      void ask((k) => k.dock.set(session.scoreInput
        ? { value: average + ' 分', badge: '本轮默契', accent: 'violet', progress: average / 100 }
        : { value: '完成', badge: '纯跟练', accent: 'violet', progress: 1 }));
    } else {
      const remaining = Math.max(0, nextAt - Date.now());
      const total = prefs.intervalMin * 60000;
      void ask((k) => k.dock.set(prefs.reminderEnabled
        ? { value: due ? '现在' : formatClock(remaining), badge: '提肛小练', accent: 'violet', progress: due ? 1 : 1 - remaining / total }
        : { value: '已关闭', badge: '定时提醒', accent: 'violet', progress: 0 }));
    }
  }

  function preparePawImage(source) {
    return new Promise((resolve) => {
      if (!/^data:image\/(?:png|webp);base64,/i.test(source)) { resolve(''); return; }
      // 已低于宿主 64 KB 输入上限时保留客户端原图，不做二次绘制。
      if (source.length <= 87000) { resolve(source); return; }
      const image = new Image();
      const timer = setTimeout(() => resolve(''), 1500);
      image.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 96;
          canvas.height = 96;
          const ctx = canvas.getContext('2d');
          const scale = Math.min(96 / image.naturalWidth, 96 / image.naturalHeight);
          const width = Math.max(1, image.naturalWidth * scale);
          const height = Math.max(1, image.naturalHeight * scale);
          ctx.drawImage(image, (96 - width) / 2, (96 - height) / 2, width, height);
          const result = canvas.toDataURL('image/png');
          resolve(result.length <= 87000 ? result : '');
        } catch (_) { resolve(''); }
      };
      image.onerror = () => { clearTimeout(timer); resolve(''); };
      image.src = source;
    });
  }

  async function installCursorProp() {
    if (!preparedPawDataUrl && petPawDataUrl) preparedPawDataUrl = await preparePawImage(petPawDataUrl);
    if (preparedPawDataUrl) {
      await ask((k) => k.overlay.setCursorProp({
        style: 'custom',
        imageDataUrl: preparedPawDataUrl,
        size: 0.75,
        physics: 'fixed',
        rod: false,
      }));
    } else {
      // 没有可用爪图时不覆盖 KuroCat 客户端自己的鼠标外观。
      await ask((k) => k.overlay.clearCursorProp());
    }
  }

  // ---------- 独立窗口生命周期：不申请或控制桌面舞台 ----------
  async function resumeApp() {
    if (!suspended || privacy || resuming) return;
    resuming = true;
    render();
    await installCursorProp();
    if (privacy) {
      resuming = false;
      await ask((k) => k.overlay.clearCursorProp());
      render();
      return;
    }
    suspended = false;
    resuming = false;
    lastTick = performance.now();
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 100);
    if (audio && !prefs.muted) void audio.resume().catch(() => {});
    if (!session) void ask((k) => k.pet.playMotion('watch', { facing: side, progress: 0.6, gazeX: -side * 0.5 }));
    render();
    updateDock();
  }

  function suspendApp() {
    if (suspended) { render(); return; }
    suspended = true;
    resuming = false;
    capturingKey = false;
    if (session) Engine.setHeld(session, false);
    clearInterval(tickTimer);
    tickTimer = 0;
    clearTimeout(toastTimer);
    $('toast').classList.remove('show');
    stopPet();
    saveNow();
    void ask((k) => k.pet.clearPose());
    void ask((k) => k.overlay.clearCursorProp());
    void ask((k) => k.dock.clear());
    if (audio) void audio.suspend().catch(() => {});
    render();
  }

  // ---------- 本地输入：猫爪按钮或用户录入的任意单键 ----------
  function resumeFromPause() {
    if (privacy) return;
    if (suspended) { void resumeApp(); return; }
    if (sessionPaused) resumePausedSession();
  }

  $('action').addEventListener('click', () => {
    if (privacy) return;
    if (suspended) { void resumeApp(); return; }
    if (settingsOpen) { settingsOpen = false; render(); return; }
    if (sessionPaused) { resumePausedSession(); return; }
    if (!session || session.phase === 'done') startSession();
  });
  $('btn-resume').addEventListener('click', resumeFromPause);

  $('action').addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !activeSession() || session.phase === 'ready') return;
    event.preventDefault();
    try { $('action').setPointerCapture(event.pointerId); } catch (_) { /* 不支持捕获时仍可正常按住 */ }
    setHeld(true);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    $('action').addEventListener(name, () => setHeld(false));
  }

  window.addEventListener('keydown', (event) => {
    if (capturingKey) {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        capturingKey = false;
        render();
        return;
      }
      if (event.repeat || event.isComposing) return;
      const modifierOnly = /^(?:Shift|Control|Alt|Meta)(?:Left|Right)$/.test(event.code);
      if (!modifierOnly && (event.ctrlKey || event.altKey || event.metaKey)) {
        toast('请只按单个键，不用组合键');
        return;
      }
      if (!validContractKey(event.code)) {
        toast('这个系统保留键不能作为配合键');
        return;
      }
      prefs.contractKey = event.code;
      capturingKey = false;
      saveSoon();
      toast('配合键已改为 ' + keyLabel(event.code));
      render();
      return;
    }
    if (event.code !== prefs.contractKey || prefs.inputMode !== 'hold' || settingsOpen || !activeSession() || session.phase === 'ready') return;
    event.preventDefault();
    if (!event.repeat) setHeld(true);
  });
  window.addEventListener('keyup', (event) => {
    if (capturingKey) { event.preventDefault(); return; }
    if (event.code !== prefs.contractKey || prefs.inputMode !== 'hold') return;
    if (activeSession()) event.preventDefault();
    setHeld(false);
  });
  window.addEventListener('blur', () => {
    capturingKey = false;
    setHeld(false);
    if (activeSession()) pauseSession();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeSession()) pauseSession();
  });

  $('btn-stop').addEventListener('click', stopSession);
  $('btn-pause').addEventListener('click', () => {
    if (activeSession()) pauseSession();
    else if (sessionPaused) resumePausedSession();
  });
  $('btn-sound').addEventListener('click', () => {
    prefs.muted = !prefs.muted;
    syncSound();
    if (!prefs.muted) tone(660, 0.1, 0.025);
    saveSoon();
  });
  $('btn-settings').addEventListener('click', () => {
    if (suspended || (session && session.phase !== 'done')) return;
    settingsOpen = true;
    render();
  });
  $('interval-select').addEventListener('change', (event) => {
    const value = Number(event.target.value);
    if (!INTERVALS.includes(value)) return;
    prefs.intervalMin = value;
    scheduleNext();
    render();
  });
  $('btn-reminder-toggle').addEventListener('click', () => {
    prefs.reminderEnabled = !prefs.reminderEnabled;
    due = false;
    if (prefs.reminderEnabled) {
      scheduleNext();
      toast('定时提醒已开启');
    } else {
      saveSoon();
      void ask((k) => k.bubble.dismiss());
      toast('定时提醒已关闭，可手动跟练');
    }
    render();
  });
  $('reps-select').addEventListener('change', (event) => {
    const value = Number(event.target.value);
    if (!REP_CHOICES.includes(value)) return;
    prefs.reps = value;
    saveSoon();
    render();
  });
  $('input-mode-select').addEventListener('change', (event) => {
    if (event.target.value !== 'hold' && event.target.value !== 'free') return;
    prefs.inputMode = event.target.value;
    capturingKey = false;
    saveSoon();
    render();
  });
  $('btn-capture-key').addEventListener('click', () => {
    if (prefs.inputMode !== 'hold') return;
    capturingKey = !capturingKey;
    render();
    if (capturingKey) $('btn-capture-key').focus({ preventScroll: true });
  });

  function fit() {
    const scale = Math.min(1, innerWidth / W, innerHeight / H);
    $('app').style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
  }
  window.addEventListener('resize', fit);

  async function start() {
    fit();
    render();
    const init = await ask((k) => k.ready());
    const petName = init && init.petMeta && init.petMeta.name;
    if (petName) document.title = petName + ' · 提肛小练';
    const nextPaw = init && init.petMeta && init.petMeta.pawDataUrl;
    if (nextPaw !== petPawDataUrl) {
      petPawDataUrl = typeof nextPaw === 'string' ? nextPaw : '';
      preparedPawDataUrl = '';
    }
    const saved = await ask((k) => k.storage.get(STORE_KEY));
    loadSaved(saved);

    if (host) {
      subscriptions.push(host.pet.on('privacyChanged', (event) => {
        privacy = Boolean(event && event.active);
        if (privacy) suspendApp();
        else render(); // 密码输入结束后仍等待用户明确点击继续。
      }));
      subscriptions.push(host.pet.on('keyPulse', (event) => {
        if (suspended || privacy || session || settingsOpen) return;
        const now = performance.now();
        if (now - lastPulseAt < 180) return;
        lastPulseAt = now;
        const direction = event && event.hand === 'L' ? -1 : 1;
        void ask((k) => k.pet.setLookAt(direction * 0.45, 0.08));
        void ask((k) => k.pet.setPose({ weight: 0.36, rootRoll: direction * 0.075, rumpWiggleX: direction * 0.11, torsoRumpLift: 0.07, tailY: 0.18, catchHappy: 0.16 }));
      }));
      subscriptions.push(host.pet.on('interact', () => {
        if (privacy) return;
        if (suspended) return;
        const now = performance.now();
        if (now - lastInteractAt < 2500) return;
        lastInteractAt = now;
        vfx('heart', '#ff9bb7');
        toast('猫咪为你加油，量力而行');
      }));
    }

    window.addEventListener('pagehide', () => {
      suspendApp();
      for (const off of subscriptions) {
        try { if (typeof off === 'function') off(); } catch (_) { /* 页面已销毁 */ }
      }
      if (audio) void audio.close().catch(() => {});
    }, { once: true });

    render();
    await resumeApp();
  }

  void start();
})();
