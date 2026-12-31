/* 中午吃啥 (KCS-LUNCH-ROULETTE) · 作者 шань · MIT · 纯本地离线 */
(function () {
  'use strict';

  const DEFAULTS = ['鸡公煲', '麻辣烫', '鸡腿饭', '咖喱饭', '黄焖鸡', '拉面', '减肥饿着', '出去吃大餐'];
  const COLORS = ['#ffd6e0', '#ffe8b3', '#d8f3dc', '#cdeffd', '#e5dbff', '#ffdde9', '#d9f0ee', '#fff0bd'];
  const STORE_KEY = 'lunch-roulette-v1';
  const COUNT = 8;
  const TAU = Math.PI * 2;
  const SEG = TAU / COUNT;
  const W = 520;
  const H = 520;
  const GAP = 8;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const canvas = $('wheel');
  const ctx = canvas.getContext('2d');
  const inputs = Array.from(document.querySelectorAll('.option-input'));
  const host = window.KuroSkill || null;

  // 固定 2x 画布，兼顾清晰度与很小的包体。
  ctx.scale(2, 2);

  let options = DEFAULTS.slice();
  let spins = 0;
  let lastResult = '';
  let muted = false;
  let resultIndex = -1;
  let targetIndex = -1;
  let rotation = 0;
  let spinning = false;
  let spinFrom = 0;
  let spinTo = 0;
  let spinStarted = 0;
  let spinDuration = 0;
  let spinFrame = 0;
  let lastTickAt = 0;
  let lastTickBucket = -1;
  let vfxTimer = 0;

  let suspended = true;
  let privacy = false;
  let busy = false;
  let resuming = false;
  let editorVisible = true;
  let saveTimer = 0;
  let toastTimer = 0;
  let resetTimer = 0;

  // 所有宿主失败都安静降级，不影响本地轮盘与菜单编辑。
  async function ask(fn) {
    if (!host) return null;
    try { return await fn(host); } catch (_) { return null; }
  }

  const mod = (n, m) => ((n % m) + m) % m;

  function cleanOption(value, index) {
    const text = String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    const chars = Array.from(text).slice(0, 12).join('');
    return chars || ('选项 ' + (index + 1));
  }

  function displayOption(index) {
    return cleanOption(options[index], index);
  }

  // ---------- 本地存档：只存菜单与少量设置，不存任何屏幕坐标 ----------
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const data = {
      v: 1,
      options: options.map((value, i) => cleanOption(value, i)),
      spins,
      lastResult,
      muted,
    };
    void ask((k) => k.storage.set(STORE_KEY, data));
  }

  function saveSoon() {
    if (!saveTimer) saveTimer = setTimeout(saveNow, 350);
  }

  function load(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.options) && data.options.length === COUNT) {
      options = data.options.map((value, i) => cleanOption(value, i));
    }
    spins = Number.isSafeInteger(data.spins) && data.spins >= 0 ? Math.min(data.spins, 1000000000) : 0;
    muted = data.muted === true;
    if (typeof data.lastResult === 'string' && data.lastResult.trim()) {
      lastResult = Array.from(data.lastResult.trim()).slice(0, 12).join('');
    }
  }

  function syncInputs() {
    inputs.forEach((input, i) => { input.value = displayOption(i); });
  }

  // ---------- 轮盘绘制：8 个扇区严格等角，标签始终保持水平 ----------
  function drawWheel() {
    const cx = 160;
    const cy = 170;
    const radius = 137;
    ctx.clearRect(0, 0, 320, 320);

    ctx.save();
    ctx.shadowColor = 'rgba(105, 66, 84, 0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < COUNT; i++) {
      const center = -Math.PI / 2 + i * SEG + rotation;
      const start = center - SEG / 2;
      const end = center + SEG / 2;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = COLORS[i];
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fffafd';
      ctx.stroke();

      if (!spinning && resultIndex === i) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius - 2, start + 0.015, end - 0.015);
        ctx.closePath();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#ff6f96';
        ctx.stroke();
      }

      const labelAngle = center;
      const lx = cx + Math.cos(labelAngle) * 84;
      const ly = cy + Math.sin(labelAngle) * 84;
      const label = displayOption(i);
      const length = Array.from(label).length;
      ctx.fillStyle = '#684b59';
      ctx.font = '700 ' + (length > 7 ? 11 : length > 5 ? 12.5 : 14) + 'px "Microsoft YaHei UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly, 76);

      const nx = cx + Math.cos(labelAngle) * 116;
      const ny = cy + Math.sin(labelAngle) * 116;
      ctx.beginPath();
      ctx.arc(nx, ny, 9, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fill();
      ctx.fillStyle = '#9a7786';
      ctx.font = '700 9px "Segoe UI", sans-serif';
      ctx.fillText(String(i + 1), nx, ny + 0.5);
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // 轮毂位于原生 HTML 按钮下方。
    ctx.beginPath();
    ctx.arc(cx, cy, 43, 0, TAU);
    ctx.fillStyle = '#fff7fa';
    ctx.fill();

    // 顶部猫爪指针。结果索引 0 的中心线正好指向这里。
    ctx.save();
    ctx.shadowColor = 'rgba(123, 66, 87, 0.2)';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 48);
    ctx.lineTo(cx - 15, 22);
    ctx.quadraticCurveTo(cx, 12, cx + 15, 22);
    ctx.closePath();
    ctx.fillStyle = '#ff7fa3';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 15, 7, 0, TAU);
    ctx.fillStyle = '#ffb1c5';
    ctx.fill();
    ctx.restore();
  }

  // 2^32 可被 8 整除，因此低 3 位没有模偏置，每格严格等概率。
  function randomIndex() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0] & 7;
    }
    return Math.floor(Math.random() * COUNT);
  }

  function normalizeOptions() {
    options = options.map((value, i) => cleanOption(value, i));
    syncInputs();
  }

  function spin() {
    if (spinning || suspended || busy || privacy) return;
    disarmReset();
    normalizeOptions();
    ensureAudio();

    targetIndex = randomIndex();
    resultIndex = -1;
    spinning = true;
    spinFrom = rotation;
    spinStarted = performance.now();
    spinDuration = REDUCED ? 1200 : 4300;

    // 先决定索引，再计算该索引中心线到顶部指针所需的角度。
    const current = mod(rotation, TAU);
    const target = mod(-targetIndex * SEG, TAU);
    const alignment = mod(target - current, TAU);
    const fullTurns = REDUCED ? 2 : 5 + (randomIndex() % 3);
    spinTo = rotation + fullTurns * TAU + alignment;
    lastTickAt = 0;
    lastTickBucket = -1;

    setPetAction('hit', 650);
    void ask((k) => k.pet.playMotion('watch', { facing: side, progress: 0, intensity: 0.8 }));
    tone(392, 0.12, 0.07, 0, 'triangle');
    tone(523, 0.16, 0.06, 0.08, 'triangle');
    renderResult();
    syncControls();
    drawWheel();
    spinFrame = requestAnimationFrame(animateSpin);
  }

  function animateSpin(ts) {
    if (!spinning || suspended) return;
    const p = Math.min(1, (ts - spinStarted) / spinDuration);
    const eased = 1 - Math.pow(1 - p, 4);
    rotation = spinFrom + (spinTo - spinFrom) * eased;

    const bucket = Math.floor(mod(rotation, TAU) / SEG);
    if (bucket !== lastTickBucket && ts - lastTickAt > 38) {
      lastTickBucket = bucket;
      lastTickAt = ts;
      tone(740, 0.035, 0.018, 0, 'sine');
    }

    drawWheel();
    if (p < 1) {
      spinFrame = requestAnimationFrame(animateSpin);
    } else {
      finishSpin();
    }
  }

  function finishSpin() {
    if (!spinning || suspended) return;
    spinning = false;
    spinFrame = 0;
    rotation = mod(spinTo, TAU);
    resultIndex = targetIndex;
    lastResult = displayOption(resultIndex);
    spins += 1;
    saveNow();
    drawWheel();
    renderResult();
    syncControls();
    setPetAction('cheer', 2500);
    playWin();

    void ask((k) => k.overlay.spawnVfx({ kind: 'star', x: 0.5, y: 0.22, color: '#ffca3a' }));
    clearTimeout(vfxTimer);
    vfxTimer = setTimeout(() => {
      if (!suspended && !privacy) {
        void ask((k) => k.overlay.spawnVfx({ kind: 'heart', x: 0.62, y: 0.3, color: '#ff8fab' }));
      }
    }, 180);
    void ask((k) => k.bubble.show({
      icon: '🍽️',
      title: '中午吃：' + lastResult,
      sub: '8 格都是 12.5%，就它啦喵～',
      accent: 'amber',
      ttlMs: 6000,
    }));
    $('live').textContent = '轮盘结果：' + lastResult;
  }

  function cancelSpin() {
    spinning = false;
    cancelAnimationFrame(spinFrame);
    spinFrame = 0;
    targetIndex = -1;
    resultIndex = -1;
  }

  // ---------- 本地 WebAudio：无音频文件、无网络 ----------
  let audio = null;

  function ensureAudio() {
    if (muted || suspended || privacy) return null;
    try {
      if (!audio) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return null;
        audio = new AudioCtor();
      }
      if (audio.state === 'suspended') void audio.resume();
      return audio;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration, volume, delay, type) {
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const at = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain).connect(ac.destination);
      osc.start(at);
      osc.stop(at + duration + 0.015);
    } catch (_) { /* 无音频设备时继续静默运行 */ }
  }

  function playWin() {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.34, 0.075, i * 0.085, 'triangle'));
  }

  function syncSound() {
    $('sound-waves').setAttribute('d', muted ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M15.5 9q2 3 0 6M18.5 6.5q4 5.5 0 11');
    const label = muted ? '打开声音' : '关闭声音';
    $('btn-sound').title = label;
    $('btn-sound').setAttribute('aria-label', label);
  }

  // ---------- 桌猫动作：动作期间 120ms 续帧，断帧由宿主导出复位 ----------
  let side = 1;
  let petMode = 'idle';
  let petStart = 0;
  let petUntil = 0;
  let petTimer = 0;
  let petBusy = false;
  let lastKeyPulse = 0;

  function setPetAction(mode, ms) {
    if (suspended || busy || privacy || !host) return;
    petMode = mode;
    petStart = performance.now();
    petUntil = petStart + ms;
    if (!petTimer) petTimer = setInterval(petFrame, 120);
    void petFrame();
  }

  function stopPet(clearPose) {
    clearInterval(petTimer);
    petTimer = 0;
    petMode = 'idle';
    if (clearPose) void ask((k) => k.pet.clearPose());
  }

  async function petFrame() {
    if (petBusy || suspended || busy || privacy || petMode === 'idle') return;
    const now = performance.now();
    if (now > petUntil) {
      if (petMode === 'hit' && spinning) {
        petMode = 'spin';
        petStart = now;
        petUntil = now + 3600000;
      } else if (petMode === 'spin' && spinning) {
        petUntil = now + 1000;
      } else {
        stopPet(true);
        return;
      }
    }

    const mode = petMode;
    const p = Math.min(1, (now - petStart) / Math.max(1, petUntil - petStart));
    petBusy = true;
    try {
      if (mode === 'hit') {
        const reach = Math.sin(Math.PI * Math.min(1, p * 1.12));
        await ask((k) => k.pet.setPose({
          weight: 1,
          rootRoll: side * 0.13 * reach,
          rootOffsetX: side * 0.07 * reach,
          torsoStretchY: 0.16 * reach,
          earPerk: 0.3,
          pawActive: true,
          pawLX: side < 0 ? -0.18 - 0.34 * reach : -0.16,
          pawLY: side < 0 ? 0.22 + 0.48 * reach : 0.12,
          pawRX: side > 0 ? 0.18 + 0.34 * reach : 0.16,
          pawRY: side > 0 ? 0.22 + 0.48 * reach : 0.12,
        }));
      } else if (mode === 'spin') {
        await ask((k) => k.pet.setLookAt(side * 0.82, 0.08));
        await ask((k) => k.pet.setPose({ weight: 0.65, earPerk: 0.35, catchHappy: 0.25, pawActive: false }));
      } else if (mode === 'cheer') {
        await ask((k) => k.pet.playMotion('celebrate', { facing: side, progress: p, intensity: 1.15 }));
      } else if (mode === 'touch') {
        await ask((k) => k.pet.setPose({
          weight: 1,
          catchHappy: 1,
          earPerk: 0.28,
          squash: 0.1,
          tailUpright: 0.8,
          pawActive: false,
        }));
      } else if (mode === 'pulse') {
        await ask((k) => k.pet.setPose({ weight: 0.7, earPerk: 0.45, rootScale: 1.02, pawActive: false }));
      } else if (mode === 'look') {
        await ask((k) => k.pet.setLookAt(side * 0.75, 0));
      }
    } finally {
      petBusy = false;
    }
  }

  // ---------- 自定义猫爪光标挂件：只叠加，绝不隐藏系统光标 ----------
  const CURSOR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<ellipse cx="32" cy="40" rx="15" ry="12" fill="#ff8fab" stroke="#fff" stroke-width="3"/>' +
    '<circle cx="13" cy="27" r="7" fill="#ffb3c6" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="27" cy="16" r="7" fill="#ffb3c6" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="43" cy="19" r="7" fill="#ffb3c6" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="52" cy="33" r="6" fill="#ffb3c6" stroke="#fff" stroke-width="2"/>' +
    '<path d="M27 40q5 6 10 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';

  function setCursor(on) {
    if (!on) return ask((k) => k.overlay.clearCursorProp());
    return ask((k) => k.overlay.setCursorProp({
      style: 'custom',
      imageDataUrl: 'data:image/svg+xml;utf8,' + encodeURIComponent(CURSOR_SVG),
      size: 0.82,
      physics: 'fixed',
      rod: false,
      color: '#ff8fab',
    }));
  }

  // ---------- 透明叠层贴合、跟随与先忙穿透 ----------
  let rect = null;
  let lastWin = null;
  let pollTimer = 0;
  let polling = false;
  let dwellSince = 0;

  function place(st) {
    const roomR = st.monitorRight - (st.winX + st.winW);
    const roomL = st.winX - st.monitorLeft;
    const need = W + GAP;
    const fits = side > 0 ? roomR >= need : roomL >= need;
    if (!fits) side = roomR >= roomL ? 1 : -1;
    const x = side > 0 ? st.winX + st.winW + GAP : st.winX - need;
    const y = st.winY + st.winH - H;
    rect = {
      x: Math.round(Math.max(st.monitorLeft, Math.min(st.monitorRight - W, x))),
      y: Math.round(Math.max(st.monitorTop, Math.min(st.monitorBottom - H, y))),
      width: W,
      height: H,
      anchor: { x: st.winX, y: st.winY },
    };
    return ask((k) => k.stage.setOverlayBounds(rect));
  }

  async function poll() {
    if (polling || suspended) return;
    polling = true;
    try {
      const st = await ask((k) => k.stage.getScreenState());
      if (st && !suspended) {
        const far = (a) => Math.abs(a.x - st.winX) > 4 || Math.abs(a.y - st.winY) > 4;
        // 两次采样一致后才移动，避免拖猫时叠层抖动。
        if (rect && rect.anchor && lastWin && !far(lastWin) && far(rect.anchor)) {
          await place(st);
        }
        lastWin = { x: st.winX, y: st.winY };
        if (busy) dwell(st);
      }
    } finally {
      polling = false;
    }
  }

  async function setBusy(on) {
    if (suspended || busy === on || (on && spinning)) return;
    busy = on;
    dwellSince = 0;
    $('return-bar').style.transform = 'scaleX(0)';
    app.classList.toggle('is-busy', on);
    $('return-hint').hidden = !on;
    if (on) {
      stopPet(true);
      void setCursor(false);
      saveNow();
    } else {
      void setCursor(true);
      setPetAction('touch', 650);
    }
    await ask((k) => k.stage.setClickThrough(on));
    syncControls();
  }

  function dwell(st) {
    const inside = rect && st.cursorX >= rect.x + 8 && st.cursorX <= rect.x + 316 &&
      st.cursorY >= rect.y + 6 && st.cursorY <= rect.y + 52;
    if (!inside) {
      dwellSince = 0;
      $('return-bar').style.transform = 'scaleX(0)';
      return;
    }
    const now = performance.now();
    if (!dwellSince) dwellSince = now;
    const p = Math.min(1, (now - dwellSince) / 1000);
    $('return-bar').style.transform = 'scaleX(' + p + ')';
    if (p >= 1) void setBusy(false);
  }

  // ---------- 暂停、隐私与舞台释放：完整清理，不自动抢回舞台 ----------
  function renderPause() {
    $('pause-card').hidden = !suspended;
    $('pause-title').textContent = privacy ? '密码时间，先躲好' : '轮盘歇一会儿';
    $('pause-text').textContent = privacy ? '输密码期间，轮盘和菜单已隐藏。' : '菜单已经存好，准备好再回来。';
    $('btn-resume').disabled = privacy;
  }

  function suspend() {
    suspended = true;
    cancelSpin();
    clearTimeout(vfxTimer);
    clearInterval(pollTimer);
    pollTimer = 0;
    stopPet(false);
    disarmReset();
    busy = false;
    dwellSince = 0;
    app.classList.remove('is-busy');
    app.classList.toggle('is-private', privacy);
    $('return-hint').hidden = true;
    $('return-bar').style.transform = 'scaleX(0)';
    saveNow();
    if (audio) void audio.suspend();
    void ask((k) => k.stage.setClickThrough(false));
    void ask((k) => k.pet.clearPose());
    void setCursor(false);
    void ask((k) => k.stage.release());
    renderResult();
    renderPause();
    syncControls();
    drawWheel();
  }

  async function resume() {
    if (!suspended || privacy || resuming) return;
    resuming = true;
    let st = null;
    if (host) {
      const acquired = await ask((k) => k.stage.acquire({ restoreOnRelease: true }));
      if (!acquired || acquired.ok === false) {
        resuming = false;
        suspended = true;
        renderPause();
        toast('桌面舞台正被占用，请稍后再试');
        return;
      }
      st = await ask((k) => k.stage.getScreenState());
      if (st) {
        await place(st);
        lastWin = null;
      }
    }

    resuming = false;
    if (privacy) {
      void ask((k) => k.stage.release());
      return;
    }
    suspended = false;
    busy = false;
    app.classList.remove('is-private', 'is-busy');
    $('return-hint').hidden = true;
    await ask((k) => k.stage.setClickThrough(false));
    void setCursor(true);
    if (audio && !muted) void audio.resume();
    clearInterval(pollTimer);
    if (host && st) pollTimer = setInterval(poll, 250);
    renderPause();
    renderResult();
    syncControls();
    drawWheel();
    setPetAction('look', 1500);
  }

  // ---------- 界面状态与输入 ----------
  function renderResult() {
    const card = $('result-card');
    if (spinning) {
      $('result-label').textContent = '猫咪挑选中…';
      $('result').textContent = '转呀转，马上就知道';
      card.classList.remove('has-result');
    } else if (lastResult) {
      $('result-label').textContent = '猫咪选定';
      $('result').textContent = lastResult;
      card.classList.add('has-result');
    } else {
      $('result-label').textContent = '今天吃…';
      $('result').textContent = '点一下，告别纠结';
      card.classList.remove('has-result');
    }
    $('spin-count').textContent = '已转 ' + spins + ' 次';
  }

  function syncControls() {
    const locked = spinning || suspended || busy;
    inputs.forEach((input) => { input.disabled = locked; });
    $('btn-spin').disabled = locked;
    $('btn-center').disabled = locked;
    $('btn-edit').disabled = locked;
    $('btn-busy').disabled = spinning || suspended || busy;
    $('btn-sound').disabled = suspended;
    $('btn-reset').disabled = locked;
    $('btn-spin').textContent = spinning ? '旋转中…' : '🐾 猫咪开转';
    $('center-text').textContent = spinning ? '转呀' : '开转';
    $('btn-edit').textContent = editorVisible ? '收起菜单' : '编辑菜单';
  }

  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function disarmReset() {
    clearTimeout(resetTimer);
    resetTimer = 0;
    $('btn-reset').classList.remove('ask');
    $('btn-reset').textContent = '默认';
  }

  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      options[i] = Array.from(input.value).slice(0, 12).join('');
      resultIndex = -1;
      drawWheel();
      saveSoon();
    });
    input.addEventListener('blur', () => {
      options[i] = cleanOption(options[i], i);
      input.value = options[i];
      drawWheel();
      saveSoon();
    });
  });

  $('btn-spin').addEventListener('click', spin);
  $('btn-center').addEventListener('click', spin);
  canvas.addEventListener('click', spin);

  $('btn-edit').addEventListener('click', () => {
    if (spinning || suspended || busy) return;
    editorVisible = !editorVisible;
    $('play-area').classList.toggle('editor-hidden', !editorVisible);
    syncControls();
  });

  $('btn-busy').addEventListener('click', () => { void setBusy(true); });
  $('btn-resume').addEventListener('click', () => { void resume(); });

  $('btn-reset').addEventListener('click', () => {
    if (spinning || suspended || busy) return;
    if (!resetTimer) {
      $('btn-reset').classList.add('ask');
      $('btn-reset').textContent = '确认?';
      toast('再点一次「确认?」恢复初始菜单');
      resetTimer = setTimeout(disarmReset, 2600);
      return;
    }
    disarmReset();
    options = DEFAULTS.slice();
    lastResult = '';
    resultIndex = -1;
    syncInputs();
    drawWheel();
    renderResult();
    saveNow();
    toast('已恢复初始 8 项');
  });

  $('btn-sound').addEventListener('click', () => {
    muted = !muted;
    syncSound();
    if (muted && audio) {
      void audio.suspend();
    } else {
      ensureAudio();
      tone(659, 0.16, 0.07, 0, 'triangle');
    }
    saveSoon();
  });

  function fit() {
    const scale = Math.min(1, innerWidth / W, innerHeight / H);
    app.style.transform = scale < 1 ? 'scale(' + scale + ')' : '';
  }

  window.addEventListener('resize', fit);

  const subscriptions = [];
  window.addEventListener('pagehide', () => {
    subscriptions.forEach((off) => {
      if (typeof off === 'function') {
        try { off(); } catch (_) { /* 页面正在销毁 */ }
      }
    });
    suspend();
  });

  // ---------- 启动 ----------
  async function start() {
    fit();
    syncInputs();
    syncSound();
    renderResult();
    syncControls();
    drawWheel();

    await ask((k) => k.ready());

    if (host) {
      subscriptions.push(host.on('stageReleased', (event) => {
        // 宿主因密码框强制收回舞台时，必须继续保持隐私遮罩。
        if (event && event.reason === 'privacy') privacy = true;
        suspend();
      }));
      subscriptions.push(host.pet.on('privacyChanged', (event) => {
        privacy = Boolean(event && event.active);
        if (privacy) {
          suspend();
        } else {
          app.classList.remove('is-private');
          suspended = true;
          renderPause();
          syncControls();
        }
      }));
      subscriptions.push(host.pet.on('interact', () => {
        if (suspended || privacy) return;
        if (busy) {
          void setBusy(false);
        } else if (!spinning) {
          setPetAction('touch', 900);
          void ask((k) => k.overlay.spawnVfx({ kind: 'heart', x: 0.5, y: 0.25, color: '#ff8fab' }));
        }
      }));
      subscriptions.push(host.pet.on('keyPulse', () => {
        // 故意不接收或使用事件载荷：只响应节奏，不接触字符、键码或分区数据。
        if (suspended || busy || privacy || spinning) return;
        const now = performance.now();
        if (now - lastKeyPulse < 500) return;
        lastKeyPulse = now;
        setPetAction('pulse', 280);
      }));
    }

    const saved = await ask((k) => k.storage.get(STORE_KEY));
    load(saved);
    syncInputs();
    syncSound();
    renderResult();
    drawWheel();

    if (host) {
      await resume();
    } else {
      // 允许直接打开 HTML 做纯界面预览；真实技能环境始终走宿主分支。
      suspended = false;
      renderPause();
      syncControls();
    }
  }

  void start();
})();
