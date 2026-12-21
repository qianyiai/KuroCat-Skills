/*!
 * 双猫你画我猜 · Dual-Cat Pictionary (dual-pictionary / KCS-DUAL-PICTIONARY)
 * KuroCat Skills API v3.1 · visit.coop · MIT License
 * 作者：堺涟（卡通风格）
 *
 * 设计要点：
 * 1. 双端共用同一份内置 36 词题库，联机只传「题号哈希 / 回合号 / 整数笔画坐标」，
 *    陌生串门房全程零自由文本，也从不读取任何输入字符。
 * 2. 笔画以 20 Hz 以内的紧凑坐标流（0..1000 整数）同步，单包远小于 4 KB。
 * 3. 出题/猜画角色由回合号与 room.role 确定性推导，双端无需协商，不会死锁。
 * 4. 猜对时双猫同步欢呼：宿主猫咪动画 + 音效 + 桌面气泡 + 画布彩纸。
 */
(function () {
  'use strict';

  var SDK = window.KuroSkill || null;

  var ROUND_TOTAL = 5;
  var ROUND_SECONDS = 90;
  var SEND_TICK_MS = 55; /* ≈18 Hz，给宿主 20 Hz 限流留余量 */
  var MAX_POINTS_PER_PACKET = 48;
  var MAX_GUESSES = 6;
  var MAX_AI_TRIES = 3;
  var SAVE_KEY = 'dual_pictionary_v1';

  var TIER_LABEL = { 1: '简单', 2: '进阶', 3: '脑洞' };

  /* ---------------- 内置题库（1..36，双端完全一致，绝不联网、绝不上传） ---------------- */
  var WORDS = [
    { id: 1, w: '小鱼', tier: 1 },
    { id: 2, w: '毛线球', tier: 1 },
    { id: 3, w: '猫爪', tier: 1 },
    { id: 4, w: '太阳', tier: 1 },
    { id: 5, w: '苹果', tier: 1 },
    { id: 6, w: '雨伞', tier: 1 },
    { id: 7, w: '雪人', tier: 1 },
    { id: 8, w: '星星', tier: 1 },
    { id: 9, w: '月亮', tier: 1 },
    { id: 10, w: '鱼骨', tier: 1 },
    { id: 11, w: '老鼠', tier: 1 },
    { id: 12, w: '蛋糕', tier: 1 },
    { id: 13, w: '台灯', tier: 2 },
    { id: 14, w: '吉他', tier: 2 },
    { id: 15, w: '咖啡杯', tier: 2 },
    { id: 16, w: '眼镜', tier: 2 },
    { id: 17, w: '仙人掌', tier: 2 },
    { id: 18, w: '帆船', tier: 2 },
    { id: 19, w: '棒棒糖', tier: 2 },
    { id: 20, w: '冰淇淋', tier: 2 },
    { id: 21, w: '相机', tier: 2 },
    { id: 22, w: '气球', tier: 2 },
    { id: 23, w: '钥匙', tier: 2 },
    { id: 24, w: '火车', tier: 2 },
    { id: 25, w: '猫在打字', tier: 3 },
    { id: 26, w: '双猫击掌', tier: 3 },
    { id: 27, w: '午睡的猫', tier: 3 },
    { id: 28, w: '太空猫', tier: 3 },
    { id: 29, w: '猫猫乐队', tier: 3 },
    { id: 30, w: '下雨的窗', tier: 3 },
    { id: 31, w: '圣诞树', tier: 3 },
    { id: 32, w: '猫钓鱼', tier: 3 },
    { id: 33, w: '拥抱', tier: 3 },
    { id: 34, w: '灯塔', tier: 3 },
    { id: 35, w: '打伞的猫', tier: 3 },
    { id: 36, w: '生日蜡烛', tier: 3 },
  ];

  var PALETTE = ['#2e2a24', '#ff7a59', '#ffc94d', '#6fd1b0', '#5b9bff', '#b69bff', '#ff8fb1', '#8b6b4a'];
  var SIZES = [3, 6, 11];

  var W = 900;
  var H = 640;

  function $(id) {
    return document.getElementById(id);
  }

  var els = {
    pill: $('dp-live-pill'),
    scorePill: $('dp-score-pill'),
    btnInvite: $('dp-btn-invite'),
    btnSolo: $('dp-btn-solo'),
    btnMute: $('dp-btn-mute'),
    banner: $('dp-invite-banner'),
    inviteText: $('dp-invite-text'),
    inviteAccept: $('dp-invite-accept'),
    inviteDecline: $('dp-invite-decline'),
    avatarSelf: $('dp-avatar-self'),
    avatarPeer: $('dp-avatar-peer'),
    nameSelf: $('dp-name-self'),
    namePeer: $('dp-name-peer'),
    roleSelf: $('dp-role-self'),
    rolePeer: $('dp-role-peer'),
    roundLabel: $('dp-round-label'),
    timer: $('dp-timer'),
    timerBar: $('dp-timer-bar'),
    miniTimer: $('dp-mini-timer'),
    turnHint: $('dp-turn-hint'),
    bubbleRow: $('dp-bubble-row'),
    wrap: $('dp-canvas-wrap'),
    canvas: $('dp-canvas'),
    fx: $('dp-fx'),
    paw: $('dp-paw'),
    canvasHint: $('dp-canvas-hint'),
    toast: $('dp-toast'),
    palette: $('dp-palette'),
    sizes: $('dp-sizes'),
    btnUndo: $('dp-btn-undo'),
    btnClear: $('dp-btn-clear'),
    btnReroll: $('dp-btn-reroll'),
    blockChoose: $('dp-block-choose'),
    blockGuess: $('dp-block-guess'),
    blockSolo: $('dp-block-solo'),
    blockResult: $('dp-block-result'),
    choices: $('dp-choices'),
    guessGrid: $('dp-guess-grid'),
    soloTip: $('dp-solo-tip'),
    btnAi: $('dp-btn-ai'),
    resultTitle: $('dp-result-title'),
    resultText: $('dp-result-text'),
    btnNext: $('dp-btn-next'),
    best: $('dp-best'),
    overlay: $('dp-overlay'),
    overlayTitle: $('dp-overlay-title'),
    overlaySub: $('dp-overlay-sub'),
    overlayBtn: $('dp-overlay-btn'),
    overlayClose: $('dp-overlay-close'),
  };

  var ctx = els.canvas ? els.canvas.getContext('2d') : null;
  var fctx = els.fx ? els.fx.getContext('2d') : null;

  var state = {
    live: false,
    solo: true,
    room: null,
    role: 'host',
    peerNick: '好友猫猫',
    selfNick: '本机猫猫',
    perms: [],
    round: 1,
    correct: 0,
    isDrawer: true,
    phase: 'idle', /* idle | choose | wait | draw | reveal | done */
    offers: [],
    wordIdx: 0,
    hash: 0,
    timeLeft: ROUND_SECONDS,
    guessCount: 0,
    aiTries: 0,
    wrong: [],
    muted: false,
    lastTickAt: 0,
    greeted: false,
    fxLast: 0,
    stats: { games: 0, correct: 0, best: 0 },
  };

  var strokes = [];
  var curStroke = null;
  var strokeSeq = 0;
  var colorIdx = 0;
  var sizeIdx = 1;

  var outbox = []; /* [{kind:'ctrl', payload} | {kind:'pts', n, pts:[{x,y}]}] */
  var advTimer = 0;
  var roundTimer = 0;
  var toastTimer = 0;
  var pawTimer = 0;
  var fxParts = [];
  var fxRaf = 0;

  /* ---------------- 小工具 ---------------- */
  function clampNum(v, def, min, max) {
    if (typeof v !== 'number' || !isFinite(v)) return def;
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function toInt(v, def, min, max) {
    return Math.round(clampNum(v, def, min, max));
  }

  function wordById(id) {
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i].id === id) return WORDS[i];
    return WORDS[0];
  }

  function wordText(id) {
    return wordById(id).w;
  }

  /* FNV-1a，只把题号压成 6 位以内整数，避免答案以明文过线 */
  function hashWord(id, round) {
    var s = 'kc' + id + ':' + round;
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h % 100000; /* ≤5 位数字，满足陌生人房数字位数校验 */
  }

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 2200);
  }

  /* ---------------- 音效（纯 WebAudio 合成，零外链素材） ---------------- */
  var actx = null;

  function audio() {
    if (actx) return actx;
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      actx = Ctor ? new Ctor() : null;
    } catch (e) {
      actx = null;
    }
    return actx;
  }

  function tone(freq, dur, type, vol, delay) {
    if (state.muted) return;
    var ac = audio();
    if (!ac) return;
    try {
      if (ac.state === 'suspended' && ac.resume) ac.resume();
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.05, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {
      /* 静默兜底 */
    }
  }

  function sfxClick() {
    tone(720, 0.06, 'square', 0.035);
  }

  function sfxWrong() {
    tone(320, 0.1, 'sawtooth', 0.035);
    tone(240, 0.14, 'sawtooth', 0.03, 0.09);
  }

  function sfxWin() {
    tone(523.25, 0.16, 'triangle', 0.06);
    tone(659.25, 0.16, 'triangle', 0.06, 0.1);
    tone(783.99, 0.18, 'triangle', 0.06, 0.2);
    tone(1046.5, 0.3, 'triangle', 0.055, 0.3);
  }

  /* ---------------- 画布 ---------------- */
  function styleOf(c, z) {
    return {
      color: PALETTE[clampNum(c, 0, 0, PALETTE.length - 1)] || PALETTE[0],
      width: SIZES[clampNum(z, 1, 0, SIZES.length - 1)] || SIZES[1],
    };
  }

  function toPx(p) {
    return { x: p.x * W, y: p.y * H };
  }

  function drawDot(p, sp) {
    var q = toPx(p);
    ctx.save();
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.arc(q.x, q.y, Math.max(1.4, sp.width / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderStrokeTail(s) {
    if (!ctx || !s || !s.pts.length) return;
    var sp = styleOf(s.c, s.z);
    var n = s.pts.length;
    if (n === 1) {
      drawDot(s.pts[0], sp);
      return;
    }
    ctx.save();
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = sp.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var a = toPx(s.pts[n - 2]);
    var b = toPx(s.pts[n - 1]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  function redrawAll() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < strokes.length; i++) {
      var s = strokes[i];
      if (!s.pts.length) continue;
      var sp = styleOf(s.c, s.z);
      if (s.pts.length === 1) {
        drawDot(s.pts[0], sp);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      var p0 = toPx(s.pts[0]);
      ctx.moveTo(p0.x, p0.y);
      for (var j = 1; j < s.pts.length; j++) {
        var q = toPx(s.pts[j]);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function findStroke(n) {
    for (var i = strokes.length - 1; i >= 0; i--) if (strokes[i].n === n) return strokes[i];
    return null;
  }

  /* ---------------- 猫爪指针 ---------------- */
  function pawAt(nx, ny) {
    if (!els.paw) return;
    els.paw.style.left = nx * 100 + '%';
    els.paw.style.top = ny * 100 + '%';
    els.paw.classList.remove('hidden');
    if (pawTimer) clearTimeout(pawTimer);
    pawTimer = setTimeout(function () {
      els.paw.classList.add('hidden');
    }, 1100);
  }

  /* ---------------- 发送队列（严格 ≤20 Hz，保序） ---------------- */
  function post(payload, urgent) {
    if (!state.live) return;
    if (urgent) outbox.unshift({ kind: 'ctrl', payload: payload });
    else outbox.push({ kind: 'ctrl', payload: payload });
    trimOutbox();
  }

  function pushPoints(n, pt) {
    if (!state.live) return;
    var last = outbox[outbox.length - 1];
    if (last && last.kind === 'pts' && last.n === n) {
      last.pts.push(pt);
    } else {
      outbox.push({ kind: 'pts', n: n, pts: [pt] });
    }
    trimOutbox();
  }

  function trimOutbox() {
    while (outbox.length > 160) {
      var dropped = false;
      for (var i = 0; i < outbox.length; i++) {
        if (outbox[i].kind === 'pts') {
          outbox.splice(i, 1);
          dropped = true;
          break;
        }
      }
      if (!dropped) outbox.shift();
    }
  }

  function dropPointItems() {
    var kept = [];
    for (var i = 0; i < outbox.length; i++) if (outbox[i].kind === 'ctrl') kept.push(outbox[i]);
    outbox = kept;
  }

  function purgePointsFrom(seq) {
    for (var i = outbox.length - 1; i >= 0; i--) {
      if (outbox[i].kind === 'pts' && outbox[i].n >= seq) outbox.splice(i, 1);
    }
  }

  function sendTo(payload) {
    if (!SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    try {
      Promise.resolve(SDK.visit.send(payload)).catch(function (err) {
        if (payload && payload.t === 'dp_tick') return;
        var msg = err && err.message ? err.message : '联机同步受限';
        toast('⚠️ ' + msg);
      });
    } catch (e) {
      /* 静默兜底 */
    }
  }

  function flushOutbox() {
    if (!state.live) {
      outbox = [];
      return;
    }
    if (!outbox.length) return;
    var head = outbox[0];
    if (head.kind === 'ctrl') {
      outbox.shift();
      sendTo(head.payload);
      return;
    }
    var take = Math.min(MAX_POINTS_PER_PACKET, head.pts.length);
    var flat = [];
    for (var i = 0; i < take; i++) {
      var p = head.pts[i];
      flat.push(Math.round(p.x * 1000), Math.round(p.y * 1000));
    }
    head.pts.splice(0, take);
    if (!head.pts.length) outbox.shift();
    sendTo({ t: 'dp_pts', r: state.round, n: head.n, p: flat });
  }

  /* ---------------- 本地绘制交互 ---------------- */
  function canDraw() {
    return state.phase === 'draw' && state.isDrawer;
  }

  function pointFromEvent(ev) {
    var rect = els.canvas.getBoundingClientRect();
    var nx = rect.width ? (ev.clientX - rect.left) / rect.width : 0;
    var ny = rect.height ? (ev.clientY - rect.top) / rect.height : 0;
    return { x: clampNum(nx, 0, 0, 1), y: clampNum(ny, 0, 0, 1) };
  }

  function onPointerDown(ev) {
    if (!canDraw()) {
      if (!state.isDrawer) toast('现在轮到对面画喵～');
      return;
    }
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (els.canvas.setPointerCapture) {
      try {
        els.canvas.setPointerCapture(ev.pointerId);
      } catch (e) {
        /* ignore */
      }
    }
    var pt = pointFromEvent(ev);
    strokeSeq += 1;
    curStroke = { n: strokeSeq, c: colorIdx, z: sizeIdx, pts: [pt] };
    strokes.push(curStroke);
    renderStrokeTail(curStroke);
    if (state.live) post({ t: 'dp_begin', r: state.round, n: strokeSeq, c: colorIdx, z: sizeIdx }, true);
    pawAt(pt.x, pt.y);
    ev.preventDefault();
  }

  function onPointerMove(ev) {
    if (!curStroke || !canDraw()) return;
    var pt = pointFromEvent(ev);
    var prev = curStroke.pts[curStroke.pts.length - 1];
    var dx = (pt.x - prev.x) * W;
    var dy = (pt.y - prev.y) * H;
    if (dx * dx + dy * dy < 2.6) return;
    curStroke.pts.push(pt);
    renderStrokeTail(curStroke);
    pushPoints(curStroke.n, pt);
    pawAt(pt.x, pt.y);
  }

  function onPointerUp() {
    if (!curStroke) return;
    var s = curStroke;
    curStroke = null;
    if (state.live) post({ t: 'dp_end', r: state.round, n: s.n }, true);
  }

  function undoStroke() {
    if (!canDraw()) {
      toast('现在不是你画喵～');
      return;
    }
    if (!strokes.length) return;
    var last = strokes.pop();
    purgePointsFrom(last.n);
    redrawAll();
    if (state.live) post({ t: 'dp_undo', r: state.round, n: last.n }, true);
    sfxClick();
    toast('已撤销上一笔');
  }

  function clearCanvas() {
    if (!canDraw()) {
      toast('只有画画的一方能清空画布喵～');
      return;
    }
    strokes = [];
    strokeSeq = 0;
    dropPointItems();
    redrawAll();
    if (state.live) post({ t: 'dp_clear', r: state.round }, true);
    sfxClick();
    toast('画布已清空');
  }

  /* ---------------- 彩纸 ---------------- */
  function burstConfetti() {
    if (!fctx) return;
    var colors = ['#ff7a59', '#ffc94d', '#6fd1b0', '#5b9bff', '#b69bff', '#ff8fb1'];
    for (var i = 0; i < 90; i++) {
      fxParts.push({
        x: Math.random() * W,
        y: -30 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 140,
        vy: 130 + Math.random() * 180,
        r: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 11,
        c: colors[i % colors.length],
        life: 2.6,
      });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(stepFx);
  }

  function stepFx(ts) {
    var dt = state.fxLast ? Math.min(0.05, (ts - state.fxLast) / 1000) : 0.016;
    state.fxLast = ts;
    fctx.clearRect(0, 0, W, H);
    for (var i = fxParts.length - 1; i >= 0; i--) {
      var p = fxParts[i];
      p.vy += 360 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 40) {
        fxParts.splice(i, 1);
        continue;
      }
      fctx.save();
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      fctx.globalAlpha = Math.min(1, p.life);
      fctx.fillStyle = p.c;
      fctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      fctx.restore();
    }
    if (fxParts.length) {
      fxRaf = requestAnimationFrame(stepFx);
    } else {
      fxRaf = 0;
      state.fxLast = 0;
      fctx.clearRect(0, 0, W, H);
    }
  }

  function clearFx() {
    fxParts = [];
    if (fxRaf) cancelAnimationFrame(fxRaf);
    fxRaf = 0;
    state.fxLast = 0;
    if (fctx) fctx.clearRect(0, 0, W, H);
  }

  /* ---------------- 庆祝：双猫同步欢呼 ---------------- */
  function celebrate() {
    burstConfetti();
    sfxWin();
    try {
      if (SDK && SDK.pet && typeof SDK.pet.react === 'function') {
        Promise.resolve(SDK.pet.react('cheer', { durationMs: 2800 })).catch(function () {});
      }
      if (SDK && SDK.pet && typeof SDK.pet.playSfx === 'function') {
        Promise.resolve(SDK.pet.playSfx('chime')).catch(function () {});
      }
      if (SDK && SDK.bubble && typeof SDK.bubble.show === 'function') {
        Promise.resolve(
          SDK.bubble.show({
            icon: '🎉',
            title: '猜对啦！双猫击掌喵～',
            sub: state.live ? '双猫你画我猜 · 合作 +1' : '双猫你画我猜 · 猫猫猜对了',
            accent: 'amber',
            ttlMs: 4200,
          }),
        ).catch(function () {});
      }
    } catch (e) {
      /* 宿主能力降级即可 */
    }
    celebratePeerPose();
  }

  /* 按需接入：仅当 manifest 额外声明 pet.pose 时才驱动来访 Guest 猫，否则静默跳过 */
  function celebratePeerPose() {
    if (!state.live || !SDK || !SDK.visit) return;
    if (state.perms.indexOf('pet.pose') < 0) return;
    if (typeof SDK.visit.setPeerPose !== 'function') return;
    try {
      Promise.resolve(
        SDK.visit.setPeerPose({
          weight: 1,
          catchHappy: 1,
          tailUpright: 1,
          pawActive: true,
          pawLX: 0.22,
          pawLY: 0.6,
          pawRX: 0.44,
          pawRY: 0.66,
        }),
      ).catch(function () {});
      setTimeout(function () {
        try {
          if (typeof SDK.visit.clearPeerPose === 'function') {
            Promise.resolve(SDK.visit.clearPeerPose()).catch(function () {});
          }
        } catch (e) {
          /* ignore */
        }
      }, 1500);
    } catch (e) {
      /* ignore */
    }
  }

  function reactCat(action) {
    try {
      if (SDK && SDK.pet && typeof SDK.pet.react === 'function') {
        Promise.resolve(SDK.pet.react(action, { durationMs: 1800 })).catch(function () {});
      }
    } catch (e) {
      /* ignore */
    }
  }

  /* ---------------- 界面渲染 ---------------- */
  function showBlocks(names) {
    var map = {
      choose: els.blockChoose,
      guess: els.blockGuess,
      solo: els.blockSolo,
      result: els.blockResult,
    };
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      if (!map[k]) continue;
      map[k].classList.toggle('hidden', names.indexOf(k) < 0);
    }
  }

  function showBlock(name) {
    showBlocks([name]);
  }

  function renderTimer() {
    var t = Math.max(0, Math.round(state.timeLeft));
    if (els.timer) els.timer.textContent = Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
    if (els.timerBar) {
      var ratio = Math.max(0, Math.min(1, t / ROUND_SECONDS));
      els.timerBar.style.width = (ratio * 100).toFixed(1) + '%';
      els.timerBar.className = 'dp-timer-bar' + (ratio <= 0.2 ? ' danger' : ratio <= 0.45 ? ' warn' : '');
    }
    if (els.timer) els.timer.classList.toggle('urgent', t <= 10 && state.phase === 'draw');
    if (els.miniTimer) {
      els.miniTimer.textContent = '⏳ ' + Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
      els.miniTimer.classList.toggle('urgent', t <= 10 && state.phase === 'draw');
    }
  }

  function setRoleBadge(el, isDrawer) {
    if (!el) return;
    el.textContent = isDrawer ? '✏️ 在画' : '🕵️ 在猜';
    el.className = 'dp-role ' + (isDrawer ? 'drawer' : 'guesser');
  }

  function renderStatus() {
    if (els.pill) {
      if (state.live) {
        els.pill.textContent = '● 联机中 · ' + state.peerNick;
        els.pill.className = 'dp-pill';
      } else {
        els.pill.textContent = '🐾 单人 · 猫猫猜画';
        els.pill.className = 'dp-pill demo';
      }
    }
    if (els.scorePill) els.scorePill.textContent = '合作 ' + state.correct + ' / ' + ROUND_TOTAL;
    if (els.roundLabel) els.roundLabel.textContent = '第 ' + state.round + ' / ' + ROUND_TOTAL + ' 轮';
    if (els.nameSelf) els.nameSelf.textContent = state.selfNick;
    if (els.namePeer) els.namePeer.textContent = state.solo ? '猫猫 AI' : state.peerNick;
    setRoleBadge(els.roleSelf, state.isDrawer);
    setRoleBadge(els.rolePeer, !state.isDrawer);
    if (els.btnInvite) {
      els.btnInvite.disabled = !state.room;
      els.btnInvite.title = state.room ? '向当前串门好友发出共画邀请（对方未安装也能一键加入）' : '请先进入串门房间再邀请好友';
    }
    if (els.btnSolo) els.btnSolo.classList.toggle('hidden', !state.live);
    if (els.btnMute) {
      els.btnMute.textContent = state.muted ? '🔇' : '🔊';
      els.btnMute.title = state.muted ? '音效已静音（点击开启）' : '点击静音画笔与欢呼音效';
    }
    if (els.best) els.best.textContent = '最佳 ' + state.stats.best + ' 轮';

    var hint = '';
    if (state.phase === 'choose') hint = '轮到你出题啦，选一张词卡开画～';
    else if (state.phase === 'wait') hint = '对面正在选词，画布马上热起来～';
    else if (state.phase === 'draw') hint = state.isDrawer ? '用自家猫爪握笔，别写字喵～' : '按编号猜猜画的是什么！';
    else if (state.phase === 'reveal') hint = '本轮结束，看看答案～';
    else if (state.phase === 'done') hint = '这一局画完啦，来张合影喵～';
    if (els.turnHint) els.turnHint.textContent = hint;

    var canvasHint = els.canvasHint;
    if (canvasHint) {
      if (state.phase === 'choose') {
        canvasHint.innerHTML = '<strong>等你开画喵～</strong><span>选一张词卡，然后用自家猫爪握笔</span>';
        canvasHint.classList.remove('hidden');
      } else if (state.phase === 'wait') {
        canvasHint.innerHTML = '<strong>对面正在挑词…</strong><span>稍等一下，画笔马上递过来</span>';
        canvasHint.classList.remove('hidden');
      } else if (state.phase === 'draw') {
        canvasHint.classList.add('hidden');
      } else {
        canvasHint.classList.add('hidden');
      }
    }

    renderTimer();
  }

  function renderChoices() {
    if (!els.choices) return;
    els.choices.innerHTML = '';
    for (var i = 0; i < state.offers.length; i++) {
      var word = wordById(state.offers[i]);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dp-choice';
      btn.setAttribute('data-word-id', String(word.id));

      var no = document.createElement('span');
      no.className = 'dp-choice-no';
      no.textContent = String(word.id);

      var label = document.createElement('span');
      label.className = 'dp-choice-word';
      label.textContent = word.w;

      var tier = document.createElement('span');
      tier.className = 'dp-choice-tier';
      tier.textContent = TIER_LABEL[word.tier] || '';

      btn.appendChild(no);
      btn.appendChild(label);
      btn.appendChild(tier);
      btn.addEventListener('click', function (ev) {
        var raw = ev.currentTarget.getAttribute('data-word-id');
        pickWord(parseInt(raw, 10));
      });
      els.choices.appendChild(btn);
    }
  }

  function resetGuessCells() {
    if (!els.guessGrid) return;
    var cells = els.guessGrid.querySelectorAll('.dp-cell');
    for (var i = 0; i < cells.length; i++) {
      cells[i].classList.remove('wrong');
      cells[i].classList.remove('right');
      cells[i].disabled = true;
    }
  }

  function renderGuessState() {
    if (!els.guessGrid) return;
    var cells = els.guessGrid.querySelectorAll('.dp-cell');
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var id = parseInt(cell.getAttribute('data-word-id'), 10);
      var isWrong = state.wrong.indexOf(id) >= 0;
      cell.classList.toggle('wrong', isWrong);
      cell.disabled = state.phase !== 'draw' || state.isDrawer || isWrong;
    }
  }

  function markWrong(id) {
    if (state.wrong.indexOf(id) < 0) state.wrong.push(id);
    renderGuessState();
  }

  function markRight(id) {
    var cell = els.guessGrid ? els.guessGrid.querySelector('.dp-cell[data-word-id="' + id + '"]') : null;
    if (cell) {
      cell.classList.remove('wrong');
      cell.classList.add('right');
    }
    var cells = els.guessGrid ? els.guessGrid.querySelectorAll('.dp-cell') : [];
    for (var i = 0; i < cells.length; i++) cells[i].disabled = true;
  }

  function buildGuessGrid() {
    if (!els.guessGrid) return;
    els.guessGrid.innerHTML = '';
    for (var i = 0; i < WORDS.length; i++) {
      var word = WORDS[i];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dp-cell';
      btn.setAttribute('data-word-id', String(word.id));

      var no = document.createElement('span');
      no.className = 'dp-no';
      no.textContent = String(word.id);

      var label = document.createElement('span');
      label.className = 'dp-word';
      label.textContent = word.w;

      btn.appendChild(no);
      btn.appendChild(label);
      btn.addEventListener('click', function (ev) {
        var cell = ev.currentTarget;
        var id = parseInt(cell.getAttribute('data-word-id'), 10);
        cell.disabled = true;
        submitGuess(id);
      });
      els.guessGrid.appendChild(btn);
    }
    renderGuessState();
  }

  function buildPalette() {
    if (!els.palette) return;
    for (var i = 0; i < PALETTE.length; i++) {
      (function (idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dp-swatch' + (idx === colorIdx ? ' active' : '');
        b.style.background = PALETTE[idx];
        b.title = '画笔颜色 ' + (idx + 1);
        b.addEventListener('click', function () {
          colorIdx = idx;
          var all = els.palette.querySelectorAll('.dp-swatch');
          for (var j = 0; j < all.length; j++) all[j].classList.toggle('active', j === idx);
          sfxClick();
        });
        els.palette.appendChild(b);
      })(i);
    }
  }

  function buildSizes() {
    if (!els.sizes) return;
    for (var i = 0; i < SIZES.length; i++) {
      (function (idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dp-size' + (idx === sizeIdx ? ' active' : '');
        b.title = '笔尖粗细 ' + (idx + 1);
        var dot = document.createElement('i');
        var d = [5, 9, 14][idx];
        dot.style.width = d + 'px';
        dot.style.height = d + 'px';
        b.appendChild(dot);
        b.addEventListener('click', function () {
          sizeIdx = idx;
          var all = els.sizes.querySelectorAll('.dp-size');
          for (var j = 0; j < all.length; j++) all[j].classList.toggle('active', j === idx);
          sfxClick();
        });
        els.sizes.appendChild(b);
      })(i);
    }
  }

  function renderBubbles() {
    if (!els.bubbleRow) return;
    els.bubbleRow.innerHTML = '';
    var fallback = [
      { id: 'hi', emoji: '👋', shortLabel: '打招呼' },
      { id: 'cute', emoji: '🥰', shortLabel: '好可爱' },
      { id: 'coffee', emoji: '☕', shortLabel: '歇一会' },
      { id: 'bye', emoji: '👋', shortLabel: '先走啦' },
    ];
    var list = fallback;
    if (SDK && SDK.visit && typeof SDK.visit.getPresets === 'function') {
      try {
        var got = SDK.visit.getPresets();
        if (got && got.length) list = got.slice(0, 4);
      } catch (e) {
        list = fallback;
      }
    }
    for (var i = 0; i < list.length; i++) {
      (function (item) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dp-bubble';
        b.title = item.text || item.shortLabel || '猫语';
        b.textContent = item.emoji || '🐾';
        b.addEventListener('click', function () {
          sendPresetBubble(item.id);
        });
        els.bubbleRow.appendChild(b);
      })(list[i]);
    }
  }

  function sendPresetBubble(id) {
    if (!state.live || !state.room) {
      toast('进入串门房间后才能给对面冒泡喵～');
      return;
    }
    if (!SDK || !SDK.visit || typeof SDK.visit.sendBubble !== 'function') return;
    try {
      Promise.resolve(SDK.visit.sendBubble({ presetId: id }))
        .then(function (res) {
          if (res && res.ok === false && res.throttled) toast('猫语冒泡太快啦，缓一秒～');
        })
        .catch(function () {
          toast('这条猫语暂时发不出去喵');
        });
    } catch (e) {
      /* ignore */
    }
  }

  function setAvatar(container, dataUrl) {
    if (!container) return;
    if (typeof dataUrl === 'string' && dataUrl.indexOf('data:image/') === 0) {
      var img = container.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.alt = '';
        var fb = container.querySelector('.dp-avatar-fallback');
        if (fb) fb.classList.add('hidden');
        container.appendChild(img);
      }
      if (img.getAttribute('src') !== dataUrl) img.setAttribute('src', dataUrl);
      return;
    }
    var old = container.querySelector('img');
    if (old) container.removeChild(old);
    var fallback = container.querySelector('.dp-avatar-fallback');
    if (fallback) fallback.classList.remove('hidden');
  }

  /* ---------------- 回合流程 ---------------- */
  function computeIsDrawer() {
    if (!state.live) return true;
    var hostDraws = state.round % 2 === 1;
    return state.role === 'host' ? hostDraws : !hostDraws;
  }

  function offerWords() {
    var maxTier = state.round <= 1 ? 1 : state.round <= 3 ? 2 : 3;
    var pool = [];
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i].tier <= maxTier) pool.push(WORDS[i].id);
    var picks = [];
    while (picks.length < 3 && pool.length) {
      var at = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(at, 1)[0]);
    }
    state.offers = picks;
    renderChoices();
  }

  function beginRound() {
    stopRoundTimer();
    clearAdvance();
    clearFx();
    strokes = [];
    curStroke = null;
    strokeSeq = 0;
    dropPointItems();
    state.isDrawer = computeIsDrawer();
    state.phase = state.isDrawer ? 'choose' : 'wait';
    state.wordIdx = 0;
    state.hash = 0;
    state.timeLeft = ROUND_SECONDS;
    state.guessCount = 0;
    state.aiTries = 0;
    state.wrong = [];
    state.lastTickAt = 0;

    if (ctx) ctx.clearRect(0, 0, W, H);
    if (els.paw) {
      els.paw.classList.add('hidden');
      els.paw.src = state.isDrawer ? selfPaw : peerPaw || selfPaw;
    }
    resetGuessCells();
    if (els.btnNext) els.btnNext.classList.remove('hidden');
    if (els.btnAi) els.btnAi.disabled = false;
    if (els.btnReroll) els.btnReroll.disabled = false;
    if (els.soloTip) els.soloTip.textContent = '画得越多线索越足，猫猫最多猜 3 次';

    if (state.isDrawer) {
      offerWords();
      showBlock('choose');
    } else {
      showBlock('guess');
      if (els.choices) els.choices.innerHTML = '';
    }
    renderStatus();
  }

  function pickWord(id) {
    if (state.phase !== 'choose') return;
    var word = wordById(id);
    state.wordIdx = word.id;
    state.hash = hashWord(word.id, state.round);
    state.phase = 'draw';
    state.timeLeft = ROUND_SECONDS;
    state.lastTickAt = Date.now();
    showBlocks(state.solo ? ['solo', 'result'] : ['result']);
    if (els.resultTitle) els.resultTitle.textContent = '🎨 本轮你在画';
    if (els.resultText) {
      els.resultText.textContent = '第 ' + word.id + ' 号 · ' + word.w + '（' + (TIER_LABEL[word.tier] || '') + '）';
    }
    if (els.btnNext) els.btnNext.classList.add('hidden');
    if (els.btnReroll) els.btnReroll.disabled = true;
    if (state.live) post({ t: 'dp_pick', r: state.round, h: state.hash }, true);
    startRoundTimer();
    renderStatus();
    sfxClick();
    toast(state.solo ? '开画！画好了就让猫猫猜猜喵～' : '开画！对面只能看到笔画，看不到题目喵～');
  }

  function startRoundTimer() {
    stopRoundTimer();
    roundTimer = setInterval(function () {
      if (state.phase !== 'draw') return;
      if (state.isDrawer) {
        state.timeLeft = Math.max(0, state.timeLeft - 1);
        renderTimer();
        if (state.timeLeft <= 0) {
          if (state.live) post({ t: 'dp_time', r: state.round, w: state.wordIdx }, true);
          endRound('timeout');
          return;
        }
        if (state.live) post({ t: 'dp_tick', r: state.round, s: state.timeLeft });
      } else if (Date.now() - state.lastTickAt > 1500) {
        state.timeLeft = Math.max(0, state.timeLeft - 1);
        renderTimer();
      }
    }, 1000);
  }

  function stopRoundTimer() {
    if (roundTimer) clearInterval(roundTimer);
    roundTimer = 0;
  }

  function endRound(kind) {
    if (state.phase !== 'draw') return;
    state.phase = 'reveal';
    stopRoundTimer();
    var word = wordById(state.wordIdx);
    if (kind === 'correct') {
      state.correct += 1;
      celebrate();
    } else {
      sfxWrong();
      reactCat('curious');
    }
    if (els.resultTitle) els.resultTitle.textContent = kind === 'correct' ? '🎉 猜对啦！' : '⏰ 时间到';
    if (els.resultText) {
      els.resultText.textContent =
        (kind === 'correct' ? '答案是「' : '答案是「') +
        word.w +
        '」（第 ' +
        word.id +
        ' 号）。' +
        (kind === 'correct' ? '双猫合作 +1，画得真好喵～' : '没关系，下一轮换人画～');
    }
    if (els.btnNext) els.btnNext.classList.remove('hidden');
    if (els.btnAi) els.btnAi.disabled = true;
    showBlock('result');
    renderStatus();
    if (state.live || state.solo) {
      advTimer = setTimeout(function () {
        advanceRound();
      }, 4200);
    }
  }

  function clearAdvance() {
    if (advTimer) clearTimeout(advTimer);
    advTimer = 0;
  }

  function advanceRound() {
    clearAdvance();
    if (state.phase === 'done') return;
    if (state.round >= ROUND_TOTAL) {
      finishGame();
      return;
    }
    state.round += 1;
    beginRound();
  }

  function requestAdvance() {
    if (state.phase !== 'reveal') return;
    if (state.live) post({ t: 'dp_next', r: state.round, to: state.round + 1 }, true);
    advanceRound();
  }

  function finishGame() {
    state.phase = 'done';
    stopRoundTimer();
    clearAdvance();
    var ratio = state.correct / ROUND_TOTAL;
    state.stats.games += 1;
    state.stats.correct += state.correct;
    if (state.correct > state.stats.best) state.stats.best = state.correct;
    saveStats();
    if (els.overlayTitle) {
      els.overlayTitle.textContent = '双猫合作猜对 ' + state.correct + ' / ' + ROUND_TOTAL + '！';
    }
    if (els.overlaySub) {
      els.overlaySub.textContent =
        ratio >= 0.8
          ? '你俩的画风，猫界独一份～ 这默契值得裱起来喵！'
          : ratio >= 0.4
            ? '配合不错喵～ 再画一局，说不定能全中。'
            : '猫猫表示：抽象派也很有意思，再来一局嘛～';
    }
    if (els.overlay) els.overlay.classList.remove('hidden');
    if (state.correct >= 4) celebrate();
    renderStatus();
  }

  function resetGame(broadcast) {
    clearAdvance();
    stopRoundTimer();
    if (els.overlay) els.overlay.classList.add('hidden');
    state.round = 1;
    state.correct = 0;
    state.isDrawer = computeIsDrawer();
    if (broadcast && state.live) post({ t: 'dp_reset', v: 1 }, true);
    beginRound();
  }

  /* ---------------- 猜画 ---------------- */
  function submitGuess(id) {
    if (state.phase !== 'draw' || state.isDrawer) return;
    if (state.guessCount >= MAX_GUESSES) {
      toast('本轮猜的次数用完啦，等下一轮喵～');
      return;
    }
    state.guessCount += 1;
    sfxClick();
    if (state.live) {
      post({ t: 'dp_guess', r: state.round, w: id }, true);
    } else {
      toast('单人模式请让猫猫来猜喵～');
    }
  }

  function aiGuess() {
    if (!state.solo || state.phase !== 'draw' || state.aiTries >= MAX_AI_TRIES) return;
    state.aiTries += 1;
    var ink = 0;
    for (var i = 0; i < strokes.length; i++) ink += strokes[i].pts.length;
    var p = Math.min(0.86, 0.18 + ink / 240);
    var hit = Math.random() < p || state.aiTries >= MAX_AI_TRIES;
    var target = state.wordIdx;
    if (hit) {
      markRight(target);
      toast('猫猫眼睛一亮：「' + wordText(target) + '」！猜对啦喵～');
      endRound('correct');
    } else {
      var pool = [];
      for (var j = 0; j < WORDS.length; j++) if (WORDS[j].id !== target) pool.push(WORDS[j].id);
      var wrong = pool[Math.floor(Math.random() * pool.length)];
      markWrong(wrong);
      sfxWrong();
      reactCat('curious');
      if (els.soloTip) els.soloTip.textContent = '猫猫歪头：是「' + wordText(wrong) + '」吗？再画两笔试试（' + (MAX_AI_TRIES - state.aiTries) + ' 次机会）';
      toast('猫猫歪头：好像不太对喵…');
    }
  }

  /* ---------------- 联机进入/退出 ---------------- */
  function applyRoomParticipants(room) {
    if (!room) return;
    if (room.self && typeof room.self.nick === 'string' && room.self.nick.trim()) state.selfNick = room.self.nick.trim();
    if (room.self && room.self.avatarDataUrl) setAvatar(els.avatarSelf, room.self.avatarDataUrl);
    if (room.self && room.self.pawDataUrl) selfPaw = room.self.pawDataUrl;
    if (room.peer) {
      if (typeof room.peer.nick === 'string' && room.peer.nick.trim()) state.peerNick = room.peer.nick.trim();
      if (room.peer.avatarDataUrl) setAvatar(els.avatarPeer, room.peer.avatarDataUrl);
      if (room.peer.pawDataUrl) peerPaw = room.peer.pawDataUrl;
    }
    if (els.paw && !state.isDrawer) els.paw.src = peerPaw || selfPaw;
  }

  function enterLive(room) {
    if (!room || state.live) return;
    state.room = room;
    state.live = true;
    state.solo = false;
    state.role = room.role === 'guest' ? 'guest' : 'host';
    state.round = 1;
    state.correct = 0;
    state.greeted = true;
    applyRoomParticipants(room);
    if (els.banner) els.banner.classList.add('hidden');
    post({ t: 'dp_hello', v: 1 }, true);
    beginRound();
    renderStatus();
    toast('🎨 双猫联机开局！' + (computeIsDrawer() ? '你先画喵～' : '先看对面画喵～'));
  }

  function detachLive(reason) {
    state.live = false;
    state.room = null;
    state.solo = true;
    state.round = 1;
    state.correct = 0;
    stopRoundTimer();
    clearAdvance();
    outbox = [];
    if (els.banner) els.banner.classList.add('hidden');
    if (els.overlay) els.overlay.classList.add('hidden');
    setAvatar(els.avatarPeer, '');
    state.peerNick = '好友猫猫';
    beginRound();
    renderStatus();
    toast(reason || '已回到单人猫猫猜画');
  }

  function mountSolo() {
    state.live = false;
    state.room = null;
    state.solo = true;
    state.round = 1;
    state.correct = 0;
    stopRoundTimer();
    clearAdvance();
    outbox = [];
    beginRound();
    renderStatus();
  }

  /* ---------------- 协议处理 ---------------- */
  function onRemote(payload) {
    if (!payload || typeof payload !== 'object') return;
    var t = payload.t;
    if (typeof t !== 'string' || t.indexOf('dp_') !== 0) return;
    if (!state.live) {
      if (state.room) enterLive(state.room);
      else return;
    }
    var r = payload.r;

    if (t === 'dp_hello') {
      if (!state.greeted) {
        state.greeted = true;
        post({ t: 'dp_hello', v: 1 }, true);
      }
      return;
    }

    if (t === 'dp_pick') {
      if (r !== state.round || state.isDrawer) return;
      if (state.phase !== 'wait') return;
      state.hash = toInt(payload.h, 0, 0, 999999);
      state.phase = 'draw';
      state.timeLeft = ROUND_SECONDS;
      state.lastTickAt = Date.now();
      showBlock('guess');
      renderGuessState();
      startRoundTimer();
      renderStatus();
      toast('对面出题啦，看画猜编号喵～');
      return;
    }

    if (t === 'dp_begin') {
      if (r !== state.round || state.isDrawer) return;
      var bn = toInt(payload.n, 0, 0, 999999);
      if (!bn) return;
      if (findStroke(bn)) return;
      var s = {
        n: bn,
        c: toInt(payload.c, 0, 0, PALETTE.length - 1),
        z: toInt(payload.z, 1, 0, SIZES.length - 1),
        pts: [],
      };
      strokes.push(s);
      if (state.phase !== 'draw') {
        state.phase = 'draw';
        showBlock('guess');
        renderGuessState();
        renderStatus();
      }
      return;
    }

    if (t === 'dp_pts') {
      if (r !== state.round || state.isDrawer) return;
      var sn = toInt(payload.n, 0, 0, 999999);
      if (!sn) return;
      var target = findStroke(sn);
      if (!target) {
        target = { n: sn, c: 0, z: 1, pts: [] };
        strokes.push(target);
      }
      var arr = payload.p;
      if (!arr || typeof arr.length !== 'number') return;
      var limit = Math.min(arr.length - (arr.length % 2), 120);
      for (var i = 0; i < limit; i += 2) {
        var x = clampNum(arr[i], 0, 0, 1000) / 1000;
        var y = clampNum(arr[i + 1], 0, 0, 1000) / 1000;
        target.pts.push({ x: x, y: y });
        renderStrokeTail(target);
      }
      if (target.pts.length) {
        var lp = target.pts[target.pts.length - 1];
        pawAt(lp.x, lp.y);
      }
      if (state.phase !== 'draw') {
        /* 收到笔画即视为出题已开始 */
        state.phase = 'draw';
        showBlock('guess');
        renderGuessState();
        renderStatus();
      }
      return;
    }

    if (t === 'dp_end') {
      return;
    }

    if (t === 'dp_undo') {
      if (r !== state.round) return;
      var un = toInt(payload.n, 0, 0, 999999);
      var kept = [];
      for (var k = 0; k < strokes.length; k++) if (strokes[k].n < un) kept.push(strokes[k]);
      strokes = kept;
      redrawAll();
      return;
    }

    if (t === 'dp_clear') {
      if (r !== state.round) return;
      strokes = [];
      redrawAll();
      return;
    }

    if (t === 'dp_guess') {
      if (r !== state.round) return;
      if (!state.isDrawer || state.phase !== 'draw') return;
      var gw = toInt(payload.w, 0, 0, WORDS.length + 1);
      if (!gw) return;
      if (gw === state.wordIdx) {
        post({ t: 'dp_ok', r: state.round, w: gw }, true);
        endRound('correct');
      } else {
        post({ t: 'dp_no', r: state.round, w: gw }, true);
        sfxWrong();
        toast('对面猜了「' + wordText(gw) + '」，还不是喵～');
      }
      return;
    }

    if (t === 'dp_ok') {
      if (r !== state.round) return;
      if (state.phase !== 'draw') return;
      var okw = toInt(payload.w, 0, 0, WORDS.length + 1);
      if (!okw) return;
      state.wordIdx = okw;
      markRight(okw);
      endRound('correct');
      return;
    }

    if (t === 'dp_no') {
      if (r !== state.round) return;
      var nw = toInt(payload.w, 0, 0, WORDS.length + 1);
      if (!nw) return;
      markWrong(nw);
      sfxWrong();
      toast('「' + wordText(nw) + '」不对喵，再看看画～');
      return;
    }

    if (t === 'dp_tick') {
      if (r !== state.round) return;
      if (state.isDrawer) return;
      state.timeLeft = toInt(payload.s, state.timeLeft, 0, ROUND_SECONDS);
      state.lastTickAt = Date.now();
      renderTimer();
      return;
    }

    if (t === 'dp_time') {
      if (r !== state.round) return;
      if (state.isDrawer) return;
      var tw = toInt(payload.w, 0, 0, WORDS.length + 1);
      if (tw) state.wordIdx = tw;
      endRound('timeout');
      return;
    }

    if (t === 'dp_next') {
      if (payload.r !== state.round) return;
      if (payload.to !== state.round + 1) return;
      advanceRound();
      return;
    }

    if (t === 'dp_reset') {
      resetGame(false);
      return;
    }

    if (t === 'dp_exit') {
      detachLive('🚪 好友离开了画桌，已切回单人猫猫猜画');
      return;
    }
  }

  /* ---------------- 邀请与房间 ---------------- */
  function invitePeer() {
    if (!state.room) {
      toast('请先进入串门房间再邀请好友共画喵～');
      return;
    }
    if (!SDK || !SDK.visit || typeof SDK.visit.invite !== 'function') return;
    try {
      Promise.resolve(SDK.visit.invite({ mode: 'pictionary' }))
        .then(function () {
          toast('🎨 已发出共画邀请，对方未安装也会收到一键安全安装卡片');
        })
        .catch(function (err) {
          toast('⚠️ 邀请失败：' + (err && err.message ? err.message : '请稍后再试'));
        });
    } catch (e) {
      /* ignore */
    }
  }

  function showInviteBanner() {
    if (!els.banner) return;
    if (els.inviteText) {
      els.inviteText.textContent = '🎨 ' + state.peerNick + ' 邀请你来一局双猫你画我猜！';
    }
    els.banner.classList.remove('hidden');
    tone(880, 0.12, 'sine', 0.05);
  }

  function acceptInvite() {
    if (els.banner) els.banner.classList.add('hidden');
    if (!SDK || !SDK.visit) return;
    try {
      Promise.resolve(SDK.visit.acceptInvite())
        .then(function () {
          var room = state.room;
          if (!room && SDK.visit.getRoom) {
            Promise.resolve(SDK.visit.getRoom())
              .then(function (r) {
                if (r) enterLive(r);
              })
              .catch(function () {});
            return;
          }
          if (room) enterLive(room);
        })
        .catch(function () {
          toast('加入失败，请再试一次喵');
        });
    } catch (e) {
      /* ignore */
    }
  }

  function declineInvite() {
    if (els.banner) els.banner.classList.add('hidden');
    if (!SDK || !SDK.visit) return;
    try {
      Promise.resolve(SDK.visit.declineInvite()).catch(function () {});
    } catch (e) {
      /* ignore */
    }
  }

  function leaveToSolo() {
    if (state.live && SDK && SDK.visit) {
      try {
        if (typeof SDK.visit.exit === 'function') {
          Promise.resolve(SDK.visit.exit('solo_switch')).catch(function () {});
        }
      } catch (e) {
        /* ignore */
      }
    }
    mountSolo();
    toast('已切回单人猫猫猜画');
  }

  function onRoomChanged(room) {
    if (!room) {
      if (state.live) detachLive('⚡ 好友离开了串门房间，已切回单人猫猫猜画');
      else {
        state.room = null;
        renderStatus();
      }
      return;
    }
    if (!state.live) {
      state.room = room;
      enterLive(room);
      return;
    }
    if (state.room && state.room.roomId !== room.roomId) {
      state.room = room;
      state.role = room.role === 'guest' ? 'guest' : 'host';
      applyRoomParticipants(room);
      resetGame(false);
      return;
    }
    state.room = room;
    applyRoomParticipants(room);
    renderStatus();
  }

  /* ---------------- 猫咪资料与存储 ---------------- */
  var selfPaw = '';
  var peerPaw = '';

  function applyMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    if (typeof meta.name === 'string' && meta.name.trim()) state.selfNick = meta.name.trim();
    if (typeof meta.avatarDataUrl === 'string' && meta.avatarDataUrl.indexOf('data:image/') === 0) {
      setAvatar(els.avatarSelf, meta.avatarDataUrl);
    }
    if (typeof meta.pawDataUrl === 'string' && meta.pawDataUrl.indexOf('data:image/') === 0) {
      selfPaw = meta.pawDataUrl;
      if (els.paw && state.isDrawer) els.paw.src = selfPaw;
    }
    renderStatus();
  }

  function loadStats() {
    if (!SDK || !SDK.storage || typeof SDK.storage.get !== 'function') return;
    try {
      Promise.resolve(SDK.storage.get(SAVE_KEY))
        .then(function (saved) {
          if (saved && typeof saved === 'object') {
            if (typeof saved.games === 'number' && isFinite(saved.games)) state.stats.games = saved.games;
            if (typeof saved.correct === 'number' && isFinite(saved.correct)) state.stats.correct = saved.correct;
            if (typeof saved.best === 'number' && isFinite(saved.best)) state.stats.best = Math.max(0, saved.best);
            if (typeof saved.muted === 'boolean') state.muted = saved.muted;
            renderStatus();
          }
        })
        .catch(function () {});
    } catch (e) {
      /* ignore */
    }
  }

  function saveStats() {
    if (!SDK || !SDK.storage || typeof SDK.storage.set !== 'function') return;
    try {
      Promise.resolve(
        SDK.storage.set(SAVE_KEY, {
          games: state.stats.games,
          correct: state.stats.correct,
          best: state.stats.best,
          muted: state.muted,
        }),
      ).catch(function () {});
    } catch (e) {
      /* ignore */
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindUi() {
    if (els.canvas) {
      els.canvas.addEventListener('pointerdown', onPointerDown);
      els.canvas.addEventListener('pointermove', onPointerMove);
      els.canvas.addEventListener('pointerup', onPointerUp);
      els.canvas.addEventListener('pointercancel', onPointerUp);
      els.canvas.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
      });
    }
    window.addEventListener('pointerup', onPointerUp);
    if (els.btnUndo) els.btnUndo.addEventListener('click', undoStroke);
    if (els.btnClear) els.btnClear.addEventListener('click', clearCanvas);
    if (els.btnReroll) {
      els.btnReroll.addEventListener('click', function () {
        if (state.phase !== 'choose') {
          toast('开局选词后才能换组喵～');
          return;
        }
        offerWords();
        sfxClick();
      });
    }
    if (els.btnMute) {
      els.btnMute.addEventListener('click', function () {
        state.muted = !state.muted;
        saveStats();
        renderStatus();
      });
    }
    if (els.btnInvite) els.btnInvite.addEventListener('click', invitePeer);
    if (els.btnSolo) els.btnSolo.addEventListener('click', leaveToSolo);
    if (els.inviteAccept) els.inviteAccept.addEventListener('click', acceptInvite);
    if (els.inviteDecline) els.inviteDecline.addEventListener('click', declineInvite);
    if (els.btnAi) els.btnAi.addEventListener('click', aiGuess);
    if (els.btnNext) els.btnNext.addEventListener('click', requestAdvance);
    if (els.overlayBtn) {
      els.overlayBtn.addEventListener('click', function () {
        resetGame(true);
      });
    }
    if (els.overlayClose) {
      els.overlayClose.addEventListener('click', function () {
        if (els.overlay) els.overlay.classList.add('hidden');
      });
    }
    window.addEventListener('resize', function () {
      /* 画布按比例自适应，无需重算：坐标全部使用归一化值 */
      renderTimer();
    });
  }

  /* ---------------- 启动 ---------------- */
  function subscribe() {
    if (!SDK) return;
    try {
      if (SDK.pet && typeof SDK.pet.on === 'function') {
        SDK.pet.on('pet-changed', function (meta) {
          applyMeta(meta);
        });
      }
      if (SDK.on) {
        SDK.on('pet-changed', function (meta) {
          applyMeta(meta);
        });
      }
    } catch (e) {
      /* ignore */
    }
    if (!SDK.visit || typeof SDK.visit.on !== 'function') return;
    try {
      SDK.visit.on('roomChanged', function (room) {
        onRoomChanged(room);
      });
      SDK.visit.on('invite', function () {
        showInviteBanner();
      });
      SDK.visit.on('inviteReply', function (ev) {
        if (ev && ev.accept) {
          var room = state.room;
          if (room) enterLive(room);
          toast('🎉 好友接受邀请，双猫开画！');
        } else {
          toast('😺 好友这次先不画，稍后再约喵～');
        }
      });
      SDK.visit.on('inviteCancel', function () {
        if (els.banner) els.banner.classList.add('hidden');
        toast('好友取消了共画邀请');
      });
      SDK.visit.on('msg', function (payload) {
        onRemote(payload);
      });
      SDK.visit.on('exit', function () {
        if (state.live) detachLive('🚪 好友退出了画桌，已切回单人猫猫猜画');
      });
      SDK.visit.on('error', function (err) {
        var detail = (err && (err.msg || err.code)) || '联机同步提示';
        toast('⚠️ ' + detail);
      });
    } catch (e) {
      /* ignore */
    }
  }

  async function initSdk() {
    var init = null;
    try {
      init = await SDK.ready();
    } catch (e) {
      init = null;
    }
    if (init && init.skill && Array.isArray(init.skill.permissions)) state.perms = init.skill.permissions;

    var meta = (init && init.petMeta) || null;
    try {
      if (SDK.pet && typeof SDK.pet.getMeta === 'function') {
        var fresh = await SDK.pet.getMeta();
        if (fresh) meta = fresh;
      }
    } catch (e) {
      /* 退回 init.petMeta */
    }
    if (meta) applyMeta(meta);

    loadStats();

    var room = (init && init.room) || null;
    if (!room && SDK.visit && typeof SDK.visit.getRoom === 'function') {
      try {
        room = await SDK.visit.getRoom();
      } catch (e) {
        room = null;
      }
    }

    if (room) {
      state.room = room;
      enterLive(room);
    } else {
      mountSolo();
    }
  }

  function boot() {
    bindUi();
    buildPalette();
    buildSizes();
    buildGuessGrid();
    renderBubbles();
    setInterval(flushOutbox, SEND_TICK_MS);
    renderStatus();

    if (!SDK) {
      mountSolo();
      return;
    }
    subscribe();
    Promise.resolve()
      .then(initSdk)
      .catch(function () {
        mountSolo();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
