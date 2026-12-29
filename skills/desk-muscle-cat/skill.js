(function () {
  'use strict';

  const api = window.KuroSkill;

  /* ============================================================
   * 桌面健身 · 软萌喵动动 v2
   * panel 窗口 + canvas 跑道场景 + 本机真实猫咪实拍 + 桌面活体小猫联动
   * ============================================================ */

  const STORAGE_KEY = 'desk_muscle_cat_v5';
  const LEGACY_KEYS = ['desk_muscle_cat_v4', 'desk_muscle_cat_v3', 'desk_muscle_cat_v2', 'desk_muscle_cat_v1'];
  const MAX_MUSCLE = 100;
  const TIERS = ['奶糖小猫', '棉花糖爪爪', '桃桃哑铃猫', '草莓麒麟臂', '慕斯肌肉猫', '甜心健身喵皇'];
  const STATION_M = 50;      // 每 50 米一个训练站点
  const PX_PER_M = 44;       // 跑道滚动像素/米
  const COMBO_WINDOW = 2600; // 连击有效窗口（毫秒）

  const MODES = {
    lift: { zh: '哑铃弯举', icon: '🎀', speed: 1.55, gain: 1.0, color: '#fb7185', freq: 7.2 },
    squat: { zh: '深蹲起跳', icon: '🍑', speed: 1.25, gain: 1.35, color: '#f59e0b', freq: 5.6 },
    jack: { zh: '开合跳', icon: '🌸', speed: 1.75, gain: 1.2, color: '#a78bfa', freq: 6.4 },
    sprint: { zh: '冲刺跑', icon: '⚡', speed: 3.1, gain: 1.65, color: '#38bdf8', freq: 9.5 },
  };

  const DIFFS = {
    easy: { zh: '轻氧', mult: 0.72, speed: 0.82 },
    normal: { zh: '燃脂', mult: 1.0, speed: 1.0 },
    hard: { zh: '暴汗', mult: 1.45, speed: 1.22 },
  };

  const DUMBBELL_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect x="24" y="28" width="16" height="8" rx="4" fill="#fff1f2" stroke="#be185d" stroke-width="2.2"/>' +
    '<rect x="7" y="17" width="11" height="30" rx="5" fill="#f9a8d4" stroke="#be185d" stroke-width="2.2"/>' +
    '<rect x="17" y="21" width="8" height="22" rx="3.5" fill="#fbcfe8" stroke="#be185d" stroke-width="2"/>' +
    '<rect x="39" y="21" width="8" height="22" rx="3.5" fill="#fbcfe8" stroke="#be185d" stroke-width="2"/>' +
    '<rect x="46" y="17" width="11" height="30" rx="5" fill="#f9a8d4" stroke="#be185d" stroke-width="2.2"/>' +
    '<path d="M32 36.5 C30.2 34.8 27.5 35.8 29 38 L32 40.6 L35 38 C36.5 35.8 33.8 34.8 32 36.5 Z" fill="#fb7185"/>' +
    '<path d="M54 9 L54.8 11.6 L57.5 12.4 L54.8 13.2 L54 15.8 L53.2 13.2 L50.5 12.4 L53.2 11.6 Z" fill="#fde68a"/>' +
    '</svg>';

  /* ---------------- 持久化状态 ---------------- */
  const state = {
    tier: 0,
    muscle: 0,
    totalReps: 0,
    keyReps: 0,
    interactReps: 0,
    todayReps: 0,
    day: '',
    streak: 0,
    bestCombo: 0,
    limbs: { fl: 0, fr: 0, bl: 0, br: 0 },
    mode: 'lift',
    diff: 'normal',
    muted: false,
    linked: true,
    distance: 0,
    bestDistance: 0,
    coatIdx: 0,
    ownCat: true,
  };

  /* ---------------- 本次训练（不持久化） ---------------- */
  const session = {
    running: false,
    paused: true,
    elapsed: 0,
    distance: 0,
    reps: 0,
    combo: 0,
    lastRepAt: 0,
    pace: [],
    nextStation: STATION_M,
  };

  /* ---------------- 场景 ---------------- */
  const scene = {
    w: 0,
    h: 0,
    dpr: 1,
    scroll: 0,
    phase: 0,
    energy: 0,
    lastHand: 'R',
    baseline: 0,
    catX: 0,
    skyGrad: null,
    groundGrad: null,
    sunGrad: null,
    sunX: 0,
    sunY: 0,
    portraitCanvas: null,
    portraitW: 0,
    portraitH: 0,
    headCanvas: null,
    headRim: null,
    particles: [],
    clouds: [],
    stars: [],
    pointerX: -1,
    pointerY: -1,
  };

  const kitty = { name: '', breed: '', renderMode: '', avatar: '', avatarUrl: '', shot: false, head: false };

  let running = false;
  let cleaned = false;
  let lastTs = 0;
  let lastPoseAt = 0;
  let lastLookAtAt = 0;
  let lastDockAt = 0;
  let lastHudAt = 0;
  let lastDrawAt = 0;
  let drawFailed = false;
  let frameFailed = false;
  let lastVfxAt = 0;
  let lastRepSoundAt = 0;
  let lastModeAt = 0;
  let saveTimer = 0;
  let lastSaveAt = 0;
  let audioCtx = null;
  let bannerTimer = 0;
  let localQueue = [];
  let altHand = 'L';
  let bestDirty = false;

  const offs = {
    keyPulse: null,
    interact: null,
    privacy: null,
    petChanged: null,
  };

  /* ---------------- DOM ---------------- */
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('scene');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  const el = {
    brandSub: $('brandSub'),
    kittyCard: $('kittyCard'),
    kittyAvatar: $('kittyAvatar'),
    avatarImg: $('avatarImg'),
    avatarFallback: $('avatarFallback'),
    kittyName: $('kittyName'),
    kittyBreed: $('kittyBreed'),
    linkChip: $('linkChip'),
    btnSound: $('btnSound'),
    btnClose: $('btnClose'),
    muscleFill: $('muscleFill'),
    tierName: $('tierName'),
    lvText: $('lvText'),
    limbText: $('limbText'),
    distText: $('distText'),
    todayText: $('todayText'),
    timeText: $('timeText'),
    bestText: $('bestText'),
    paceText: $('paceText'),
    comboText: $('comboText'),
    stationFill: $('stationFill'),
    stationLabel: $('stationLabel'),
    banner: $('banner'),
    bannerText: $('bannerText'),
    pauseVeil: $('pauseVeil'),
    modeSeg: $('modeSeg'),
    diffSeg: $('diffSeg'),
    linkSeg: $('linkSeg'),
    coatSeg: $('coatSeg'),
    faceSeg: $('faceSeg'),
    btnRun: $('btnRun'),
    btnReset: $('btnReset'),
  };

  /* ---------------- 工具 ---------------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function finite(v, fb) { return typeof v === 'number' && Number.isFinite(v) ? v : fb; }
  function chan(v, lo, hi) { return clamp(finite(v, lo), lo, hi); }
  function safeCall(fn) {
    try {
      const r = fn();
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (_) {}
  }

  /* 启动失败时必须让用户看见原因，绝不能静默留一块空白窗口 */
  function showFatal(err) {
    running = false;
    const stage = $('stageWrap');
    if (!stage || stage.querySelector('.fatal-card')) return;
    const msg = String((err && (err.message || err)) || '未知错误');
    const box = document.createElement('div');
    box.className = 'fatal-card';
    box.innerHTML =
      '<div class="fatal-icon">😿</div>' +
      '<div class="fatal-title">猫咪没能跑起来</div>' +
      '<div class="fatal-msg"></div>' +
      '<div class="fatal-tip">可以点下面按钮重试；若仍失败，把错误信息反馈给作者。</div>' +
      '<button type="button" class="btn primary fatal-retry">↻ 重新加载</button>';
    const msgEl = box.querySelector('.fatal-msg');
    if (msgEl) msgEl.textContent = msg;
    const retry = box.querySelector('.fatal-retry');
    if (retry) {
      retry.addEventListener('click', function () {
        try { window.location.reload(); } catch (_) {}
      });
    }
    stage.appendChild(box);
  }
  function dayKey(offsetDays) {
    const d = new Date(Date.now() + (offsetDays || 0) * 86400000);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function tierName(t) {
    const base = TIERS[Math.min(t, TIERS.length - 1)];
    return base + (t >= TIERS.length ? ' · 甜心 Lv.' + t : '');
  }
  function modeDef() { return MODES[state.mode] || MODES.lift; }
  function diffDef() { return DIFFS[state.diff] || DIFFS.normal; }
  function limbBulk(key) { return chan(state.limbs[key] || 0, 0, 100) / 100; }
  function addLimbMuscle(keys, amount) {
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      state.limbs[k] = Math.min(100, chan(state.limbs[k] || 0, 0, 100) + amount);
    }
  }
  function fmtTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const mm = String(Math.floor(total / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    return mm + ':' + ss;
  }
  function propDataUrl(svg) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg); }

  /* ---------------- 存储 ---------------- */
  function serializeState() {
    return {
      tier: Math.floor(chan(state.tier, 0, 9999)),
      muscle: Math.floor(chan(state.muscle, 0, MAX_MUSCLE - 1)),
      totalReps: Math.floor(chan(state.totalReps, 0, 99999999)),
      keyReps: Math.floor(chan(state.keyReps, 0, 99999999)),
      interactReps: Math.floor(chan(state.interactReps, 0, 99999999)),
      todayReps: Math.floor(chan(state.todayReps, 0, 9999999)),
      day: /^\d{4}-\d{1,2}-\d{1,2}$/.test(state.day) ? state.day : dayKey(0),
      streak: Math.floor(chan(state.streak, 0, 99999)),
      bestCombo: Math.floor(chan(state.bestCombo, 0, 999999)),
      limbs: {
        fl: Math.floor(chan(state.limbs.fl, 0, 100)),
        fr: Math.floor(chan(state.limbs.fr, 0, 100)),
        bl: Math.floor(chan(state.limbs.bl, 0, 100)),
        br: Math.floor(chan(state.limbs.br, 0, 100)),
      },
      mode: MODES[state.mode] ? state.mode : 'lift',
      diff: DIFFS[state.diff] ? state.diff : 'normal',
      muted: Boolean(state.muted),
      linked: state.linked !== false,
      distance: Math.floor(chan(state.distance, 0, 99999999)),
      bestDistance: Math.floor(chan(state.bestDistance, 0, 99999999)),
      coatIdx: Math.floor(chan(state.coatIdx, 0, CAT_COATS.length - 1)),
      ownCat: state.ownCat !== false,
    };
  }

  async function loadState() {
    try {
      let raw = null;
      for (let i = 0; i < LEGACY_KEYS.length + 1; i++) {
        const key = i === 0 ? STORAGE_KEY : LEGACY_KEYS[i - 1];
        raw = await api.storage.get(key);
        if (raw && typeof raw === 'object') break;
      }
      if (raw && typeof raw === 'object') {
        state.tier = Math.floor(chan(Number(raw.tier), 0, 9999));
        state.muscle = Math.floor(chan(Number(raw.muscle), 0, MAX_MUSCLE - 1));
        state.totalReps = Math.floor(chan(Number(raw.totalReps), 0, 99999999));
        state.keyReps = Math.floor(chan(Number(raw.keyReps), 0, 99999999));
        const interactVal = raw.interactReps != null ? raw.interactReps : raw.mouseReps;
        state.interactReps = Math.floor(chan(Number(interactVal), 0, 99999999));
        state.todayReps = Math.floor(chan(Number(raw.todayReps), 0, 9999999));
        state.day = typeof raw.day === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(raw.day) ? raw.day : dayKey(0);
        state.streak = Math.floor(chan(Number(raw.streak), 0, 99999));
        state.bestCombo = Math.floor(chan(Number(raw.bestCombo), 0, 999999));
        if (raw.limbs && typeof raw.limbs === 'object') {
          state.limbs = {
            fl: Math.floor(chan(Number(raw.limbs.fl), 0, 100)),
            fr: Math.floor(chan(Number(raw.limbs.fr), 0, 100)),
            bl: Math.floor(chan(Number(raw.limbs.bl), 0, 100)),
            br: Math.floor(chan(Number(raw.limbs.br), 0, 100)),
          };
        }
        state.mode = MODES[raw.mode] ? raw.mode : 'lift';
        state.diff = DIFFS[raw.diff] ? raw.diff : 'normal';
        state.muted = Boolean(raw.muted);
        state.linked = raw.linked !== false;
        state.distance = Math.floor(chan(Number(raw.distance), 0, 99999999));
        state.bestDistance = Math.floor(chan(Number(raw.bestDistance), 0, 99999999));
        state.coatIdx = Math.floor(chan(Number(raw.coatIdx), 0, CAT_COATS.length - 1));
        state.ownCat = raw.ownCat !== false;
      }
    } catch (_) {}
    if (state.day !== dayKey(0)) {
      state.day = dayKey(0);
      state.todayReps = 0;
    }
  }

  function scheduleSave() {
    const now = performance.now();
    if (now - lastSaveAt >= 500) {
      lastSaveAt = now;
      void saveNow();
      return;
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      lastSaveAt = performance.now();
      void saveNow();
    }, 500);
  }
  async function saveNow() {
    try { await api.storage.set(STORAGE_KEY, serializeState()); } catch (_) {}
  }

  /* ---------------- 音效 ---------------- */
  function ensureAudio() {
    if (state.muted) return null;
    try {
      if (!audioCtx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        audioCtx = new Ctor();
      }
      if (audioCtx.state === 'suspended') void audioCtx.resume();
      return audioCtx;
    } catch (_) { return null; }
  }
  function tone(freq, dur, vol, type) {
    if (!running || state.muted) return;
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) {}
  }
  function playRepSound() {
    const now = performance.now();
    if (now - lastRepSoundAt < 55) return;
    lastRepSoundAt = now;
    const base = scene.lastHand === 'L' ? 587.33 : 659.25;
    tone(base + (state.mode === 'sprint' ? 130 : 0), 0.075, 0.026, 'sine');
  }
  function playLevelSound() {
    const notes = [659.25, 783.99, 987.77, 1174.66, 1318.51];
    for (let i = 0; i < notes.length; i++) {
      setTimeout(function () { tone(notes[i], 0.16, 0.042, 'sine'); }, i * 80);
    }
  }

  /* ---------------- 画面绘制基元 ---------------- */
  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s * 0.9, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.42);
    c.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 0.9, y - s * 0.35, x, y + s * 0.35);
    c.closePath();
  }
  function starPath(c, x, y, s) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s : s * 0.46;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }
  function drawCloud(c, x, y, s, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, y, s * 0.46, 0, Math.PI * 2);
    c.arc(x + s * 0.42, y + s * 0.08, s * 0.36, 0, Math.PI * 2);
    c.arc(x - s * 0.44, y + s * 0.1, s * 0.32, 0, Math.PI * 2);
    c.arc(x + s * 0.1, y - s * 0.22, s * 0.34, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  function drawDumbbell(c, x, y, s, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot || 0);
    c.fillStyle = '#f9a8d4';
    c.strokeStyle = '#be185d';
    c.lineWidth = Math.max(1, s * 0.09);
    c.beginPath();
    c.roundRect(-s * 0.55, -s * 0.3, s * 0.2, s * 0.6, s * 0.09);
    c.roundRect(-s * 0.36, -s * 0.2, s * 0.14, s * 0.4, s * 0.06);
    c.roundRect(s * 0.16, -s * 0.2, s * 0.14, s * 0.4, s * 0.06);
    c.roundRect(s * 0.35, -s * 0.3, s * 0.2, s * 0.6, s * 0.09);
    c.fill();
    c.stroke();
    c.restore();
  }
  /* ---------------- 猫咪造型（美术风格参考技能广场《猫咪赛车》） ----------------
   * 《猫咪赛车》同属 KuroCat 技能广场、MIT 协议，这里借鉴它的**美术语言**：
   *   粗墨线描边 #142544 · 渐变毛发 · 动漫大眼带高光 · 腮红 · 胡须 · w 形嘴
   *   粉色耳内 · 虎斑纹 · Q 版大头身比例
   * 四只猫的配色（橘子 / 乌米 / 奶芙 / 银豆）也沿用《猫咪赛车》的色板。
   * 头部轮廓路径沿用《猫咪赛车》的猫头造型，转成 canvas 路径重绘。
   * 真实猫咪照片则按《猫咪赛车》的做法作为「猫头」贴上去（见 drawPhotoHead）。
   */
  const CAT_INK = '#142544';
  const CAT_COATS = [
    { zh: '橘子', fur: '#ffae45', light: '#ffcf68', shade: '#ec7430', mark: '#ca5726', bib: '#fff5da', band: '#ffce38' },
    { zh: '乌米', fur: '#354262', light: '#52627a', shade: '#27334c', mark: '#1b2542', bib: '#fff5e9', band: '#43e3ff' },
    { zh: '奶芙', fur: '#fffdfa', light: '#ffffff', shade: '#e0d1e2', mark: '#ffa046', bib: '#fffefa', band: '#ff659e' },
    { zh: '银豆', fur: '#a8bad3', light: '#d6e4ec', shade: '#7684a8', mark: '#5e6d96', bib: '#fff8ef', band: '#67dfff' },
  ];

  // 猫头轮廓（含双耳与圆润脸颊），取自《猫咪赛车》的头部造型
  function traceCatHead(c) {
    c.beginPath();
    c.moveTo(-79, -19);
    c.quadraticCurveTo(-88, -57, -79, -89);
    c.quadraticCurveTo(-75, -100, -41, -76);
    c.lineTo(-30, -68);
    c.quadraticCurveTo(-6, -75, 28, -68);
    c.quadraticCurveTo(58, -94, 72, -94);
    c.quadraticCurveTo(83, -93, 80, -25);
    c.quadraticCurveTo(92, -4, 89, 16);
    c.bezierCurveTo(87, 48, 52, 65, 0, 65);
    c.quadraticCurveTo(-75, 66, -88, 27);
    c.quadraticCurveTo(-96, 6, -79, -19);
    c.closePath();
  }

  function catFurGradient(c, coat, top, bottom) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, coat.light);
    g.addColorStop(0.45, coat.fur);
    g.addColorStop(1, coat.shade);
    return g;
  }

  function lerpPaw(a, b, t) {
    return { dx: a.dx + (b.dx - a.dx) * t, dy: a.dy + (b.dy - a.dy) * t };
  }

  function fitnessPose(mode, phase) {
    const sn = Math.sin(phase);
    const p = {
      bodyY: 0, bodySX: 1, bodySY: 1, lean: 0, headTilt: 0, phase: phase,
      // 爪子目标点（相对肩关节，单位 = 手臂长度；dx 向右为正，dy 向下为正）
      pawL: { dx: -0.10, dy: 0.92 }, pawR: { dx: 0.10, dy: 0.92 },
      armUp: 0,
      hipY: -0.185, footLX: -0.125, footRX: 0.125, footLY: 0, footRY: 0,
      tailA: 0.22, sweat: 0, dust: 0,
    };
    if (mode === 'lift') {
      // 哑铃弯举：左右爪交替，爪子主要在身前上下走（不是甩到体侧）
      const up = Math.max(0, sn);
      p.armUp = up;
      p.pawL = lerpPaw({ dx: -0.30, dy: 0.62 }, { dx: -0.80, dy: -0.40 }, up);
      p.pawR = lerpPaw({ dx: 0.30, dy: 0.62 }, { dx: 0.80, dy: -0.40 }, 1 - up);
      p.bodyY = -Math.abs(sn) * 5;
      p.tailA = 0.2 + sn * 0.3;
      p.sweat = Math.abs(sn);
    } else if (mode === 'squat') {
      // 深蹲起跳：压扁—弹起，双爪抱铃在胸前
      const t = (sn + 1) / 2; // 0 = 蹲底，1 = 站起
      p.bodyY = (1 - t) * 13;
      p.bodySY = 0.80 + t * 0.24;
      p.bodySX = 1.12 - t * 0.16;
      p.hipY = -0.185 + (1 - t) * 0.052;
      p.footLX = -0.16; p.footRX = 0.16;
      p.pawL = { dx: -0.26, dy: 0.50 };
      p.pawR = { dx: 0.26, dy: 0.50 };
      p.tailA = 0.14;
      p.dust = 1 - t;
    } else if (mode === 'jack') {
      // 开合跳：双臂双铃由体侧划到头顶，双腿同时开合
      const up = Math.abs(sn);
      p.pawL = lerpPaw({ dx: -0.62, dy: 0.52 }, { dx: -0.82, dy: -0.40 }, up);
      p.pawR = lerpPaw({ dx: 0.62, dy: 0.52 }, { dx: 0.82, dy: -0.40 }, up);
      p.footLX = -(0.125 + up * 0.16);
      p.footRX = 0.125 + up * 0.16;
      p.bodyY = -up * 10;
      p.tailA = 0.2 + sn * 0.35;
    } else {
      // 冲刺跑：前倾 + 四肢交替摆动
      const run = phase * 1.5;
      p.lean = 0.2;
      p.pawL = { dx: Math.sin(run + Math.PI) * 0.58, dy: 0.56 };
      p.pawR = { dx: Math.sin(run) * 0.58, dy: 0.56 };
      p.footLY = -Math.max(0, Math.sin(run)) * 0.078;
      p.footRY = -Math.max(0, Math.sin(run + Math.PI)) * 0.078;
      p.footLX = -0.125 - Math.sin(run) * 0.044;
      p.footRX = 0.125 - Math.sin(run + Math.PI) * 0.044;
      p.bodyY = -Math.abs(Math.sin(run)) * 4;
      p.tailA = 0.58 + Math.sin(run) * 0.28;
      p.headTilt = 0.1;
    }
    return p;
  }

  /* 画一段连续肢体：先用墨线粗描边，再用毛色细描边盖住内部，
   * 这样肩/肘/膝不会留下「珠子」状的接缝。 */
  function limbChain(c, pts, w, fill, edge, lw) {
    if (!pts || pts.length < 2) return;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = edge;
    c.lineWidth = w + lw * 2;
    c.stroke();
    c.strokeStyle = fill;
    c.lineWidth = w;
    c.stroke();
    c.restore();
  }

  // 两段式 IK：求膝盖位置（bend=1 向前弯）
  function solveKnee(hx, hy, fx, fy, l1, l2, bend) {
    const dx = fx - hx, dy = fy - hy;
    const d = Math.max(0.0001, Math.hypot(dx, dy));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const mx = hx + dx * (a / d), my = hy + dy * (a / d);
    return { x: mx + (-dy / d) * h * bend, y: my + (dx / d) * h * bend };
  }

  /* 矢量猫头：沿用《猫咪赛车》的猫头轮廓与五官语言
   * hs = 缩放系数（路径单位 → 像素），脸部坐标与《猫咪赛车》一致。 */
  function drawVectorHead(c, hs, coat, p, opts) {
    const o = opts || {};
    const blink = !!o.blink;
    const INK = CAT_INK;
    const lw = 5 / hs;

    c.save();
    c.scale(hs, hs);
    c.translate(0, 17); // 让头部视觉中心落在原点

    /* 头 */
    traceCatHead(c);
    c.fillStyle = catFurGradient(c, coat, -69, 52);
    c.fill();
    c.strokeStyle = INK; c.lineWidth = lw; c.stroke();

    /* 虎斑纹 */
    c.save();
    traceCatHead(c);
    c.clip();
    c.fillStyle = coat.mark;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.beginPath();
      c.moveTo(91, -8); c.quadraticCurveTo(56, -2, 65, 4);
      c.quadraticCurveTo(72, 11, 93, 8);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(96, 14); c.quadraticCurveTo(55, 14, 68, 24);
      c.quadraticCurveTo(74, 29, 93, 30);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(19, -74); c.quadraticCurveTo(13, -51, 17, -44);
      c.quadraticCurveTo(24, -44, 33, -77);
      c.closePath(); c.fill();
      c.restore();
    }
    c.beginPath();
    c.moveTo(-7, -74); c.quadraticCurveTo(-4, -27, 1, -35);
    c.quadraticCurveTo(7, -37, 8, -75);
    c.closePath(); c.fill();
    c.restore();

    /* 运动发带（裁剪在头部轮廓内，不会糊到耳朵上） */
    c.save();
    traceCatHead(c);
    c.clip();
    c.fillStyle = coat.band;
    c.beginPath();
    c.moveTo(-96, -36); c.quadraticCurveTo(0, -52, 96, -36);
    c.lineTo(96, -12); c.quadraticCurveTo(0, -28, -96, -12);
    c.closePath();
    c.fill();
    c.strokeStyle = INK; c.lineWidth = lw * 0.8; c.stroke();
    c.restore();

    /* 耳朵内侧（粉）：画在发带之后，保证耳朵是干净的 */
    c.fillStyle = '#ff9890';
    c.beginPath();
    c.moveTo(-72, -41); c.quadraticCurveTo(-76, -75, -71, -82);
    c.quadraticCurveTo(-57, -78, -40, -59); c.lineTo(-71, -34);
    c.closePath(); c.fill();
    c.fillStyle = coat.mark;
    c.lineWidth = lw * 0.6;
    c.stroke();
    c.beginPath();
    c.moveTo(41, -60); c.quadraticCurveTo(56, -77, 70, -81);
    c.quadraticCurveTo(75, -72, 69, -39);
    c.closePath(); c.fill(); c.stroke();

    /* 眼睛：动漫大眼 + 高光 */
    for (const side of [-1, 1]) {
      const x = side * 37 - 7;
      if (blink) {
        c.beginPath();
        c.moveTo(x - 13, 6); c.quadraticCurveTo(x, -8, x + 13, 6);
        c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
      } else {
        c.fillStyle = INK;
        c.beginPath(); c.ellipse(x, 4, 13.5, 17, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6b4550';
        c.beginPath(); c.ellipse(x, 12, 8.5, 5.6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.ellipse(x - 4, -3, 5.6, 6, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(x + 5, 8, 3, 3, 0, 0, Math.PI * 2); c.fill();
      }
      /* 腮红 */
      c.fillStyle = 'rgba(255,120,130,0.55)';
      c.beginPath(); c.ellipse(side * 54 - 6, 24, 13, 6.5, 0, 0, Math.PI * 2); c.fill();
      /* 胡须 */
      c.strokeStyle = INK; c.lineWidth = lw * 0.72; c.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        c.beginPath();
        c.moveTo(side * 68, 19 + k * 9);
        c.lineTo(side * (99 - k * 5), 14 + k * 23);
        c.stroke();
      }
    }

    /* 鼻子 + w 形嘴 */
    c.save();
    c.translate(-8, 17);
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(-6, -2); c.quadraticCurveTo(-8, -7, 0, -7);
    c.quadraticCurveTo(8, -7, 6, -2);
    c.lineTo(1, 2); c.quadraticCurveTo(0, 4, -6, -2);
    c.closePath(); c.fill();
    c.fillStyle = '#ff7e85';
    c.beginPath();
    c.moveTo(-10, 10); c.quadraticCurveTo(1, 32, 10, 10);
    c.lineTo(0, 4); c.closePath();
    c.fill();
    c.strokeStyle = INK; c.lineWidth = lw * 0.8;
    c.beginPath();
    c.moveTo(-18, 5); c.quadraticCurveTo(-10, 16, 0, 4);
    c.quadraticCurveTo(10, 16, 18, 5);
    c.moveTo(0, 4); c.lineTo(0, 1);
    c.stroke();
    c.restore();

    c.restore();
  }

  /* 真实猫头：把宿主的头像贴到猫头上，并按《猫咪赛车》的做法烘一圈墨线边 */
  function drawPhotoHead(c, headCanvas, headH, opts) {
    const o = opts || {};
    const w = headCanvas.width;
    const h = headCanvas.height;
    const scale = (headH * 0.92) / Math.max(1, h);
    const dw = w * scale;
    const dh = h * scale;
    const dx = -(dw * 0.5) + (o.offsetX || 0);
    const dy = -(dh * 0.5) + (o.offsetY || 0);
    c.save();
    if (o.rim) {
      const rimW = o.rim.width;
      const rimScale = (headH * 1.06) / Math.max(1, rimW);
      const rw = rimW * rimScale;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        c.drawImage(o.rim, dx + Math.cos(ang) * dw * 0.022, dy + Math.sin(ang) * dw * 0.03, dw, dh);
      }
    }
    c.drawImage(headCanvas, dx, dy, dw, dh);
    c.restore();
  }

  /* 画健身猫。s = 猫的实际身高(px)，局部原点在脚下地面处，猫朝右。
   * Q 版比例：大头小身，猫头占整体约 60% 高度。
   * 返回左右爪的位置，供汗珠 / 爱心特效定位。 */
  function drawFitnessCat(c, s, p, opts) {
    const o = opts || {};
    const mode = o.mode || 'lift';
    const bulk = o.bulk || 0;
    const coat = CAT_COATS[((state.coatIdx || 0) % CAT_COATS.length + CAT_COATS.length) % CAT_COATS.length];
    const INK = CAT_INK;
    const lw = Math.max(1, s * 0.018);
    const armW = s * (0.088 + bulk * 0.026);
    const legW = s * (0.104 + bulk * 0.032);

    const headH = s * 0.52;
    const headCX = s * 0.015;
    const headCY = -s * 0.700 + p.bodyY * 0.9;
    const bodyRX = s * 0.215;
    const bodyRY = s * 0.175;
    const bodyCY = -s * 0.315 + p.bodyY;
    const shoulderX = bodyRX * 0.80;
    const shoulderY = bodyCY - bodyRY * 0.44;
    const armLen = s * 0.30;

    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';

    /* 尾巴（身后，奔跑时高高翘起） */
    c.save();
    c.strokeStyle = INK;
    c.lineWidth = s * 0.082;
    const tailTX = -bodyRX * (1.85 + p.tailA * 0.45);
    const tailTY = bodyCY - s * (0.02 + p.tailA * 0.26);
    c.beginPath();
    c.moveTo(-bodyRX * 0.45, bodyCY + bodyRY * 0.30);
    c.quadraticCurveTo(-bodyRX * 1.95, bodyCY + bodyRY * 0.05, tailTX, tailTY);
    c.stroke();
    c.strokeStyle = coat.fur;
    c.lineWidth = s * 0.046;
    c.stroke();
    /* 尾巴尖 */
    c.strokeStyle = coat.bib;
    c.lineWidth = s * 0.046;
    c.beginPath();
    c.moveTo(tailTX, tailTY);
    c.lineTo(tailTX + (tailTX + bodyRX * 1.95) * 0.10, tailTY + (tailTY - bodyCY) * 0.10);
    c.stroke();
    c.restore();

    /* 后腿（带膝盖弯曲） */
    const hipY = p.hipY * s;
    const l1 = s * 0.108, l2 = s * 0.108;
    const legs = [
      { hx: -s * 0.118, hy: hipY, fx: p.footLX * s, fy: p.footLY * s },
      { hx: s * 0.118, hy: hipY, fx: p.footRX * s, fy: p.footRY * s },
    ];
    for (let i = 0; i < legs.length; i++) {
      const L = legs[i];
      const k = solveKnee(L.hx, L.hy, L.fx, L.fy, l1, l2, 1);
      limbChain(c, [{ x: L.hx, y: L.hy }, { x: k.x, y: k.y }, { x: L.fx, y: L.fy }], legW, coat.fur, INK, lw);
      c.fillStyle = coat.bib;
      c.beginPath();
      c.ellipse(L.fx, L.fy + legW * 0.14, legW * 0.62, legW * 0.40, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    }

    /* 身体 */
    c.fillStyle = catFurGradient(c, coat, bodyCY - bodyRY, bodyCY + bodyRY);
    c.beginPath(); c.ellipse(0, bodyCY, bodyRX, bodyRY, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    /* 胸口围兜 */
    c.fillStyle = coat.bib;
    c.beginPath();
    c.ellipse(s * 0.015, bodyCY + bodyRY * 0.22, bodyRX * 0.52, bodyRY * 0.46, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();

    /* 前臂 + 哑铃：两段式手臂（肩→肘→爪），爪子位置由动作决定 */
    const arms = [
      { side: -1, paw: p.pawL },
      { side: 1, paw: p.pawR },
    ];
    const paws = [];
    const upperLen = armLen * 0.52;
    const foreLen = armLen * 0.52;
    for (let i = 0; i < arms.length; i++) {
      const A = arms[i];
      const sx = A.side * shoulderX;
      const sy = shoulderY;
      let tx = sx + A.paw.dx * armLen;
      let ty = sy + A.paw.dy * armLen;
      // 手臂够不到时把爪子拉回来，避免关节被拉断
      const ddx = tx - sx, ddy = ty - sy;
      const dd = Math.hypot(ddx, ddy) || 0.0001;
      const maxD = (upperLen + foreLen) * 0.995;
      if (dd > maxD) {
        tx = sx + ddx * (maxD / dd);
        ty = sy + ddy * (maxD / dd);
      }
      const px = tx, py = ty;
      // 肘部朝体侧外扩：弯举时形成鼓鼓的二头肌
      const el = solveKnee(sx, sy, px, py, upperLen, foreLen, A.side);
      limbChain(c, [{ x: sx, y: sy }, { x: el.x, y: el.y }, { x: px, y: py }], armW, coat.fur, INK, lw);
      // 肱二头肌（练得越久越鼓）
      if (bulk > 0.25) {
        const mx = sx + (el.x - sx) * 0.55, my = sy + (el.y - sy) * 0.55;
        c.fillStyle = coat.light;
        c.beginPath();
        c.ellipse(mx, my, armW * (0.58 + bulk * 0.22), armW * (0.46 + bulk * 0.16), A.side * 0.4, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();
      }
      /* 猫爪 */
      c.fillStyle = coat.fur;
      c.beginPath(); c.arc(px, py, armW * 0.44, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
      c.fillStyle = coat.bib;
      c.beginPath(); c.arc(px + A.side * armW * 0.10, py + armW * 0.06, armW * 0.22, 0, Math.PI * 2); c.fill();
      paws.push({ x: px, y: py, side: A.side });
    }

    /* 哑铃：按动作区分，单铃 / 双铃 / 抱铃 */
    if (mode === 'lift') {
      const pick = (p.armUp || 0) >= 0.5 ? paws[0] : paws[1];
      drawDumbbell(c, pick.x, pick.y, s * 0.17, pick.side * 0.35);
    } else if (mode === 'jack') {
      drawDumbbell(c, paws[0].x, paws[0].y, s * 0.15, paws[0].side * 0.55);
      drawDumbbell(c, paws[1].x, paws[1].y, s * 0.15, paws[1].side * 0.55);
    } else if (mode === 'squat') {
      const mx = (paws[0].x + paws[1].x) / 2;
      const my = (paws[0].y + paws[1].y) / 2;
      drawDumbbell(c, mx, my - s * 0.03, s * 0.19, 0);
    }

    /* 头：优先用真实猫咪照片，否则用矢量猫头 */
    c.save();
    c.translate(headCX, headCY);
    c.rotate(p.headTilt);
    if (o.headCanvas) {
      drawPhotoHead(c, o.headCanvas, headH, { rim: o.rim });
    } else {
      drawVectorHead(c, headH / 166, coat, p, { blink: o.blink });
    }
    c.restore();

    /* 汗珠 */
    if (p.sweat > 0.45) {
      c.fillStyle = 'rgba(125,211,192,0.9)';
      c.beginPath();
      c.ellipse(headCX - headH * 0.46, headCY - headH * 0.08, s * 0.022, s * 0.034, 0, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
    return paws;
  }

  /* ---------------- 粒子 ---------------- */
  function spawnParticles(kind, count, ox, oy) {
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 90;
      scene.particles.push({
        kind: kind,
        x: ox + (Math.random() - 0.5) * 34,
        y: oy + (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * sp * 0.7,
        vy: Math.sin(a) * sp * 0.5 - 26,
        life: 0,
        max: 520 + Math.random() * 420,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6,
      });
    }
    if (scene.particles.length > 220) scene.particles.splice(0, scene.particles.length - 220);
    return now;
  }

  function updateParticles(dt) {
    const list = scene.particles;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt * 1000;
      if (p.life >= p.max) { list.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
      p.rot += p.vr * dt;
    }
  }

  function drawParticles(c) {
    const list = scene.particles;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const t = p.life / p.max;
      const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      c.save();
      c.globalAlpha = clamp(alpha, 0, 1);
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      if (p.kind === 'heart') {
        c.fillStyle = '#fb7185';
        heartPath(c, 0, 0, p.size);
        c.fill();
      } else if (p.kind === 'star') {
        c.fillStyle = '#fde68a';
        starPath(c, 0, 0, p.size);
        c.fill();
      } else if (p.kind === 'sweat') {
        c.fillStyle = '#7dd3fc';
        c.beginPath();
        c.moveTo(0, -p.size);
        c.bezierCurveTo(p.size * 0.8, p.size * 0.2, p.size * 0.5, p.size, 0, p.size);
        c.bezierCurveTo(-p.size * 0.5, p.size, -p.size * 0.8, p.size * 0.2, 0, -p.size);
        c.fill();
      } else if (p.kind === 'note') {
        c.fillStyle = '#c4b5fd';
        c.beginPath();
        c.ellipse(-p.size * 0.2, p.size * 0.4, p.size * 0.32, p.size * 0.24, -0.4, 0, Math.PI * 2);
        c.fill();
        c.fillRect(p.size * 0.06, -p.size * 0.9, p.size * 0.08, p.size * 1.3);
      } else {
        c.fillStyle = '#a5f3fc';
        c.beginPath();
        c.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  /* ---------------- 场景尺寸 ---------------- */
  function resizeScene() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.max(320, Math.round(rect.width || 640));
    const nh = Math.max(200, Math.round(rect.height || 320));
    // 尺寸没变就不要重设画布：重设会清空画面并造成不必要的重绘
    if (nw === scene.w && nh === scene.h) return;
    scene.w = nw;
    scene.h = nh;
    scene.dpr = dpr;
    canvas.width = Math.round(scene.w * dpr);
    canvas.height = Math.round(scene.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.catX = scene.w * 0.3;
    buildGradients();
    // 画布尺寸变化会清空画布，这里立即补画一帧，避免出现空白窗口
    if (running) drawScene(0);
  }

  function buildGradients() {
    if (!ctx) return;
    const h = scene.h;
    const horizon = h * 0.56;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#ffd7ec');
    sky.addColorStop(0.55, '#ffe6d6');
    sky.addColorStop(1, '#fff7ea');
    scene.skyGrad = sky;
    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#ffd9c2');
    ground.addColorStop(1, '#f7b79c');
    scene.groundGrad = ground;
    scene.sunX = scene.w * 0.82;
    scene.sunY = h * 0.16;
    const glow = ctx.createRadialGradient(scene.sunX, scene.sunY, 4, scene.sunX, scene.sunY, 62);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    scene.sunGrad = glow;
  }

  function initClouds() {
    scene.clouds = [];
    for (let i = 0; i < 6; i++) {
      scene.clouds.push({
        x: Math.random() * 900,
        y: 18 + Math.random() * 70,
        s: 16 + Math.random() * 18,
        v: 0.08 + Math.random() * 0.12,
        a: 0.45 + Math.random() * 0.35,
      });
    }
  }

  /* ---------------- 主绘制 ---------------- */
  function drawScene(dt) {
    if (!ctx) return;
    try {
      drawSceneInner(dt);
    } catch (err) {
      // 单帧绘制异常不能拖垮整个训练循环
      if (!drawFailed) {
        drawFailed = true;
        try { console.warn('KuroCat fitness scene draw failed:', err); } catch (_) {}
      }
    }
  }

  function drawSceneInner(dt) {
    const c = ctx;
    const w = scene.w;
    const h = scene.h;
    const horizon = h * 0.56;
    const trackTop = h * 0.66;
    const baseline = h * 0.84;
    scene.baseline = baseline;

    const m = modeDef();
    const energy = clamp(scene.energy, 0, 1.6);
    const bobAmp = 3 + 7 * Math.min(1, energy);
    const bob = Math.sin(scene.phase) * bobAmp;
    const sinP = Math.sin(scene.phase);
    const cosP = Math.cos(scene.phase);

    // 天空
    c.fillStyle = scene.skyGrad || '#ffe6d6';
    c.fillRect(0, 0, w, horizon);

    // 太阳
    c.fillStyle = scene.sunGrad || '#ffd166';
    c.beginPath(); c.arc(scene.sunX, scene.sunY, 62, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd166';
    c.beginPath(); c.arc(scene.sunX, scene.sunY, 17, 0, Math.PI * 2); c.fill();

    // 云
    for (let i = 0; i < scene.clouds.length; i++) {
      const cl = scene.clouds[i];
      cl.x -= cl.v * cl.s * dt * 10;
      if (cl.x < -90) { cl.x = w + 60 + Math.random() * 120; cl.y = 18 + Math.random() * 70; }
      drawCloud(c, cl.x, cl.y, cl.s, cl.a);
    }

    // 远山（两层视差）
    drawHills(c, w, horizon, scene.scroll * 0.06, h * 0.11, '#ffc2d6');
    drawHills(c, w, horizon, scene.scroll * 0.14, h * 0.08, '#ffa9c9');

    // 地面
    c.fillStyle = scene.groundGrad || '#ffd9c2';
    c.fillRect(0, horizon, w, h - horizon);

    // 跑道
    c.fillStyle = '#fff3e7';
    c.fillRect(0, trackTop, w, h - trackTop);
    c.fillStyle = 'rgba(251,113,133,0.16)';
    c.fillRect(0, trackTop, w, 3);
    // 跑道虚线
    const dashGap = 52;
    const offset = scene.scroll % dashGap;
    c.fillStyle = '#ffb8cd';
    for (let x = -dashGap + offset; x < w + dashGap; x += dashGap) {
      c.beginPath();
      c.roundRect(x, h * 0.955, 26, 6, 3);
      c.fill();
    }
    // 爪印小装饰
    const pawGap = 150;
    const pawOffset = scene.scroll % pawGap;
    c.fillStyle = 'rgba(251,113,133,0.22)';
    for (let x = -pawGap + pawOffset; x < w + pawGap; x += pawGap) {
      drawPaw(c, x + 30, trackTop + 16, 0.8);
    }

    // 站点旗帜
    drawStations(c, w, trackTop, baseline);

    // 赛道两侧糖果道具
    drawProps(c, w, trackTop, baseline);

    // 运动员
    drawAthlete(c, bob, sinP, cosP, energy, m);

    // 粒子
    drawParticles(c);

    // 动作标签（白底药丸，画在粒子之上避免被挡住）
    drawAthleteLabel(c);

    // 前景草丛
    c.fillStyle = 'rgba(255,255,255,0.45)';
    const fgGap = 210;
    const fgOffset = scene.scroll * 1.25 % fgGap;
    for (let x = -fgGap + fgOffset; x < w + fgGap; x += fgGap) {
      drawGrass(c, x, h - 2, 14);
    }
  }

  function drawHills(c, w, horizon, offset, height, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, horizon);
    const step = 46;
    const start = -((offset % step) + step) % step;
    for (let x = start; x < w + step; x += step) {
      const idx = Math.floor((x + offset) / step);
      const r = height * (0.75 + 0.45 * Math.abs(Math.sin(idx * 1.7)));
      c.quadraticCurveTo(x + step * 0.5, horizon - r, x + step, horizon);
    }
    c.lineTo(w, horizon + 4);
    c.lineTo(0, horizon + 4);
    c.closePath();
    c.fill();
  }

  function drawPaw(c, x, y, s) {
    c.beginPath();
    c.ellipse(x, y, 3.4 * s, 2.6 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath(); c.ellipse(x - 4 * s, y - 3.4 * s, 1.5 * s, 1.9 * s, -0.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(x - 1.3 * s, y - 4.6 * s, 1.5 * s, 1.9 * s, -0.1, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(x + 1.6 * s, y - 4.6 * s, 1.5 * s, 1.9 * s, 0.1, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(x + 4 * s, y - 3.4 * s, 1.5 * s, 1.9 * s, 0.4, 0, Math.PI * 2); c.fill();
  }

  function drawGrass(c, x, y, s) {
    c.beginPath();
    c.moveTo(x - s, y);
    c.quadraticCurveTo(x - s * 0.4, y - s * 1.2, x, y);
    c.quadraticCurveTo(x + s * 0.4, y - s * 1.5, x + s, y);
    c.closePath();
    c.fill();
  }

  function drawStations(c, w, trackTop, baseline) {
    const gap = STATION_M * PX_PER_M;
    const offset = scene.scroll % gap;
    for (let x = -gap + offset; x < w + gap; x += gap) {
      const idx = Math.floor((x + scene.scroll) / gap) + 1;
      const meters = idx * STATION_M;
      c.save();
      c.globalAlpha = 0.95;
      // 旗杆
      c.fillStyle = '#ffffff';
      c.fillRect(x + 26, trackTop - 46, 4, 46);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(x + 30, trackTop - 46);
      c.lineTo(x + 30 + 34, trackTop - 36);
      c.lineTo(x + 30, trackTop - 26);
      c.closePath();
      c.fill();
      c.fillStyle = '#be185d';
      c.font = '700 11px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(meters + ' m', x + 48, trackTop - 30);
      c.restore();
    }
  }

  function drawProps(c, w, trackTop, baseline) {
    const gap = 260;
    const offset = scene.scroll % gap;
    for (let x = -gap + offset; x < w + gap; x += gap) {
      const idx = Math.floor((x + scene.scroll) / gap);
      const kind = idx % 3;
      const py = trackTop + 10;
      c.save();
      c.globalAlpha = 0.9;
      if (kind === 0) {
        // 棒棒糖树
        c.fillStyle = '#ffffff';
        c.fillRect(x + 60, py, 4, 26);
        c.fillStyle = '#fda4af';
        c.beginPath(); c.arc(x + 62, py - 8, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff1f2';
        c.beginPath(); c.arc(x + 62, py - 8, 4.5, 0, Math.PI * 2); c.fill();
      } else if (kind === 1) {
        // 星星气球
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x + 120, py); c.quadraticCurveTo(x + 126, py + 16, x + 120, py + 30); c.stroke();
        c.fillStyle = '#fde68a';
        starPath(c, x + 120, py - 12, 10);
        c.fill();
      } else {
        // 爱心旗
        c.fillStyle = '#ffffff';
        c.fillRect(x + 186, py, 3.5, 28);
        c.fillStyle = '#fb7185';
        heartPath(c, x + 196, py - 8, 8);
        c.fill();
      }
      c.restore();
    }
  }

  function drawAthlete(c, bob, sinP, cosP, energy, m) {
    const catX = scene.catX;
    const baseline = scene.baseline;
    const mode = state.mode;
    const isSprint = mode === 'sprint';
    const isSquat = mode === 'squat';
    const pose = fitnessPose(mode, scene.phase);
    const drawH = Math.min(196, Math.max(120, scene.h * 0.5));
    const drawW = drawH * 0.62;

    // 影子
    c.save();
    c.fillStyle = 'rgba(190, 24, 93, 0.16)';
    c.beginPath();
    c.ellipse(catX, baseline + 3, drawW * 0.42, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 冲刺速度线
    if (isSprint && energy > 0.15) {
      c.save();
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = 3;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const yy = baseline - 46 - i * 15 + Math.sin(scene.phase * 2 + i) * 4;
        const len = 22 + ((i * 13) % 26) * energy;
        c.globalAlpha = 0.35 + 0.45 * Math.min(1, energy);
        c.beginPath();
        c.moveTo(catX - drawW * 0.5 - len, yy);
        c.lineTo(catX - drawW * 0.5, yy);
        c.stroke();
      }
      c.restore();
    }

    // 深蹲落地扬起的粉色尘土
    if (isSquat && pose.dust > 0.35) {
      c.save();
      c.globalAlpha = pose.dust * 0.4;
      c.fillStyle = '#fb7185';
      for (let i = 0; i < 5; i++) {
        const ang = Math.PI + (i - 2) * 0.42;
        const rr = drawW * (0.42 + i * 0.07);
        c.beginPath();
        c.ellipse(catX + Math.cos(ang) * rr, baseline - 2 + Math.sin(ang) * 4, 9 + i, 5, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    c.save();
    c.translate(catX, baseline + bob);
    c.rotate(pose.lean);
    c.scale(pose.bodySX, pose.bodySY);

    // 肌肉量：四肢围度随训练增长
    const bulk = Math.min(1, (limbBulk('fl') + limbBulk('fr') + limbBulk('bl') + limbBulk('br')) / 4);
    const usePhoto = state.ownCat && scene.headCanvas;
    drawFitnessCat(c, drawH, pose, {
      mode: mode,
      bulk: bulk,
      headCanvas: usePhoto ? scene.headCanvas : null,
      rim: usePhoto ? scene.headRim : null,
    });

    c.restore();
  }

  function drawAthleteLabel(c) {
    const m = modeDef();
    const drawH = Math.min(196, Math.max(120, scene.h * 0.5));
    c.save();
    c.font = '700 12px system-ui, sans-serif';
    c.textAlign = 'center';
    const label = m.icon + ' ' + m.zh;
    const tw = c.measureText(label).width;
    const labelY = scene.baseline - drawH * 0.99 - 20;
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.beginPath();
    c.roundRect(scene.catX - tw / 2 - 10, labelY - 15, tw + 20, 22, 11);
    c.fill();
    c.fillStyle = '#be185d';
    c.fillText(label, scene.catX, labelY);
    c.restore();
  }

  /* ---------------- 猫咪实拍（只用于右上角卡片照片） ---------------- */
  function loadCatImage(dataUrl) {
    return new Promise(function (resolve) {
      try {
        const img = new Image();
        img.onload = function () {
          const maxW = 240;
          const scale = Math.min(1, maxW / (img.width || maxW));
          const cw = Math.max(1, Math.round((img.width || maxW) * scale));
          const ch = Math.max(1, Math.round((img.height || 240) * scale));
          const off = document.createElement('canvas');
          off.width = cw;
          off.height = ch;
          const g = off.getContext('2d');
          if (!g) { resolve(false); return; }
          g.drawImage(img, 0, 0, cw, ch);
          // 按不透明像素裁掉多余留白
          let box = null;
          let opaque = 0;
          let scanned = false;
          try {
            const data = g.getImageData(0, 0, cw, ch).data;
            scanned = true;
            let minX = cw, minY = ch, maxX = -1, maxY = -1;
            for (let y = 0; y < ch; y++) {
              for (let x = 0; x < cw; x++) {
                if (data[(y * cw + x) * 4 + 3] > 10) {
                  opaque++;
                  if (x < minX) minX = x;
                  if (x > maxX) maxX = x;
                  if (y < minY) minY = y;
                  if (y > maxY) maxY = y;
                }
              }
            }
            if (maxX >= minX && maxY >= minY) box = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
          } catch (_) {}
          // 有效像素太少 = 快照是空白的（皮肤还没渲染完），交给上层重试
          // 注意：getImageData 被跨域策略挡住时 scanned=false，此时不能判为空白，直接放行
          if (scanned && (!box || opaque < cw * ch * 0.02)) { resolve(false); return; }
          if (!box) box = { x: 0, y: 0, w: cw, h: ch };
          const pad = 6;
          const sx = Math.max(0, box.x - pad);
          const sy = Math.max(0, box.y - pad);
          const sw = Math.min(cw - sx, box.w + pad * 2);
          const sh = Math.min(ch - sy, box.h + pad * 2);
          const trimmed = document.createElement('canvas');
          trimmed.width = Math.max(1, sw);
          trimmed.height = Math.max(1, sh);
          const tg = trimmed.getContext('2d');
          if (!tg) { resolve(false); return; }
          tg.drawImage(off, sx, sy, sw, sh, 0, 0, trimmed.width, trimmed.height);
          scene.portraitCanvas = trimmed;
          scene.portraitW = trimmed.width;
          scene.portraitH = trimmed.height;
          kitty.shot = true;
          resolve(true);
        };
        img.onerror = function () { resolve(false); };
        img.src = dataUrl;
      } catch (_) { resolve(false); }
    });
  }

  /* 读取本机猫咪实拍。
   * 宿主在皮肤还没渲染完时可能返回空白快照，所以这里带重试与空图检测，
   * 避免"卡片写着联动、实际猫一直没入镜"的空转。 */
  const SHOT_RETRY_DELAYS = [0, 600, 1600, 3200];

  function pickShotUrl(shot) {
    if (!shot) return '';
    if (typeof shot === 'string') return shot;
    return shot.dataUrl || shot.imageDataUrl || shot.image || shot.url || '';
  }

  /* 把宿主头像裁成「猫头」：按不透明像素裁掉留白，并烘一圈墨线边 */
  function loadHeadImage(dataUrl) {
    return new Promise(function (resolve) {
      try {
        const img = new Image();
        img.onload = function () {
          if (!img.width || !img.height) { resolve(false); return; }
          const maxW = 256;
          const scale = Math.min(1, maxW / img.width);
          const cw = Math.max(1, Math.round(img.width * scale));
          const ch = Math.max(1, Math.round(img.height * scale));
          const off = document.createElement('canvas');
          off.width = cw; off.height = ch;
          const g = off.getContext('2d');
          if (!g) { resolve(false); return; }
          g.drawImage(img, 0, 0, cw, ch);
          let data = null;
          try { data = g.getImageData(0, 0, cw, ch).data; } catch (_) { data = null; }
          if (!data) {
            // 取不到像素（跨域限制等）：直接用原图，不做裁切
            scene.headCanvas = off;
            scene.headRim = null;
            resolve(true);
            return;
          }
          // 背景铺满的纯色图不适合当猫头，退回内置矢量猫头
          let opaque = 0;
          for (let i = 3; i < data.length; i += 4) if (data[i] > 200) opaque++;
          if (opaque / (cw * ch) > 0.97) { resolve(false); return; }
          let minX = cw, minY = ch, maxX = -1, maxY = -1;
          for (let y = 0; y < ch; y++) {
            for (let x = 0; x < cw; x++) {
              if (data[(y * cw + x) * 4 + 3] > 12) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX < minX || maxY < minY) { resolve(false); return; }
          const pad = 3;
          const sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
          const sw = Math.min(cw - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(ch - sy, maxY - minY + 1 + pad * 2);
          const trimmed = document.createElement('canvas');
          trimmed.width = Math.max(1, sw); trimmed.height = Math.max(1, sh);
          const tg = trimmed.getContext('2d');
          if (!tg) { resolve(false); return; }
          tg.drawImage(off, sx, sy, sw, sh, 0, 0, trimmed.width, trimmed.height);
          scene.headCanvas = trimmed;
          scene.headRim = bakeInkRim(trimmed);
          resolve(true);
        };
        img.onerror = function () { resolve(false); };
        img.src = dataUrl;
      } catch (_) { resolve(false); }
    });
  }

  // 沿用《猫咪赛车》的做法：把头像轮廓晕一圈墨线，让照片和矢量身体风格统一
  function bakeInkRim(src) {
    try {
      const rim = document.createElement('canvas');
      rim.width = src.width; rim.height = src.height;
      const r = rim.getContext('2d');
      if (!r) return null;
      r.drawImage(src, 0, 0);
      r.globalCompositeOperation = 'destination-in';
      r.drawImage(src, 0, 5);
      r.drawImage(src, 0, -5);
      r.globalCompositeOperation = 'source-in';
      r.fillStyle = CAT_INK;
      r.fillRect(0, 0, rim.width, rim.height);
      return rim;
    } catch (_) { return null; }
  }

  async function refreshKitty() {
    try {
      const meta = await api.pet.getMeta();
      if (meta) {
        kitty.name = meta.name || kitty.name || '本机猫咪';
        kitty.breed = meta.breed || '未知品种';
        kitty.renderMode = meta.renderMode === '3d' ? '3D' : meta.renderMode === '2d' ? '2D' : '';
        if (meta.avatarDataUrl) {
          kitty.avatarUrl = meta.avatarDataUrl;
          if (el.avatarImg) {
            el.avatarImg.src = meta.avatarDataUrl;
            if (el.kittyAvatar) el.kittyAvatar.classList.add('has-img');
          }
          // 宿主头像作为「猫头」贴到赛道上（《猫咪赛车》同款做法）
          const headOk = await loadHeadImage(meta.avatarDataUrl);
          if (headOk) {
            kitty.head = true;
            syncSegs();
          }
        }
      }
    } catch (_) {}
    updateKittyCard();

    // 实拍照片：多次重试，拿到有效图才更新卡片
    for (let i = 0; i < SHOT_RETRY_DELAYS.length; i++) {
      const delay = SHOT_RETRY_DELAYS[i];
      if (delay > 0) {
        await new Promise(function (r) { setTimeout(r, delay); });
        if (!running) return;
      }
      let url = '';
      try {
        const shot = await api.pet.captureSnapshot({ width: 480, height: 360 });
        url = pickShotUrl(shot);
      } catch (_) { url = ''; }
      if (!url) continue;
      const ok = await loadCatImage(url);
      if (ok) {
        updateKittyCard();
        syncSegs();
        return;
      }
    }
    // 都没拿到有效照片：保留宿主头像，提示仍在加载
    kitty.shot = false;
    updateKittyCard();
    syncSegs();
  }

  function updateKittyCard() {
    if (el.kittyName) {
      el.kittyName.textContent = kitty.name || '本机猫咪';
    }
    if (el.kittyBreed) {
      const parts = [];
      if (kitty.breed) parts.push(kitty.breed);
      if (kitty.renderMode) parts.push(kitty.renderMode);
      parts.push(kitty.shot ? '你的猫已入镜' : '照片加载中…');
      el.kittyBreed.textContent = parts.join(' · ');
    }
    if (el.linkChip) {
      el.linkChip.textContent = state.linked ? '🔗 联动中' : '🔇 窗口内';
      el.linkChip.classList.toggle('off', !state.linked);
    }
    // 卡片照片：优先用实拍快照，其次用宿主头像
    if (el.avatarImg) {
      if (scene.portraitCanvas) {
        try {
          el.avatarImg.src = scene.portraitCanvas.toDataURL('image/png');
          if (el.kittyAvatar) el.kittyAvatar.classList.add('has-img');
        } catch (_) {}
      } else if (kitty.avatarUrl) {
        el.avatarImg.src = kitty.avatarUrl;
        if (el.kittyAvatar) el.kittyAvatar.classList.add('has-img');
      }
    }
  }

  /* ---------------- 桌面活体小猫联动 ---------------- */
  function liveOn() { return state.linked !== false; }

  function spawnLiveVfx(kind, color) {
    const now = performance.now();
    if (now - lastVfxAt < 110) return;
    lastVfxAt = now;
    safeCall(function () {
      return api.overlay.spawnVfx({
        kind: kind,
        x: scene.lastHand === 'L' ? 0.32 : 0.68,
        y: 0.4,
        color: color,
      });
    });
  }

  async function sendLivePose() {
    if (!running || session.paused || !liveOn()) return;
    const p = clamp(scene.energy, 0, 1.6);
    const s = Math.sin(scene.phase);
    const c = Math.cos(scene.phase);
    const mode = state.mode;
    const fl = limbBulk('fl');
    const fr = limbBulk('fr');
    const bl = limbBulk('bl');
    const br = limbBulk('br');
    const frontAvg = (fl + fr) * 0.5;
    const hindAvg = (bl + br) * 0.5;
    const tierFactor = Math.min(1, state.tier / 5);
    const lift = Math.max(0, s);

    const channels = {
      weight: 1,
      rootScale: chan(1 + 0.025 * p, 0.85, 1.18),
      rootOffsetY: chan(mode === 'squat' ? -0.2 * p : 0.1 * p + 0.12 * p * s, -0.42, 0.65),
      rootRoll: chan((scene.lastHand === 'L' ? -0.16 : 0.16) * p + 0.08 * p * c, -0.7, 0.7),
      squash: chan(mode === 'squat' ? 0.28 * p : -0.08 * p, -0.45, 0.45),
      torsoStretchY: chan(mode === 'squat' ? -0.14 * p : 0.2 * p, -0.42, 0.52),
      rumpWiggleX: chan(0.18 * p * s, -0.45, 0.45),
      headPitch: chan(-0.05 - 0.08 * p, -1.15, 0.9),
      earPerk: chan(0.22 + 0.22 * p, -0.35, 0.45),
      catchHappy: chan(0.45 + 0.3 * tierFactor + 0.25 * p, 0, 1),
      tailUpright: chan(0.55 + 0.3 * tierFactor + 0.15 * p, 0, 1),
      pawActive: true,
      pawLX: chan(-0.14 - 0.1 * fl - 0.24 * p * lift, -0.7, 0.5),
      pawRX: chan(0.14 + 0.1 * fr + 0.24 * p * (1 - lift), -0.5, 0.7),
      pawLY: chan(0.12 + 0.18 * fl + (mode === 'squat' ? 0.05 : 0.55 * p * lift), -0.2, 0.85),
      pawRY: chan(0.12 + 0.18 * fr + (mode === 'squat' ? 0.05 : 0.55 * p * (1 - lift)), -0.2, 0.85),
      pawLZ: chan(0.24 + 0.46 * fl + 0.2 * p, 0.1, 0.95),
      pawRZ: chan(0.24 + 0.46 * fr + 0.2 * p, 0.1, 0.95),
      forearmFlat: chan(0.55 - 0.42 * frontAvg - 0.2 * p, 0, 1),
      hindLiftL: chan(0.04 + 0.28 * bl + (mode === 'squat' ? 0.22 * p : 0), 0, 0.45),
      hindLiftR: chan(0.04 + 0.28 * br + (mode === 'squat' ? 0.22 * p : 0), 0, 0.45),
      hindStrideL: chan(-0.04 - 0.22 * bl - 0.08 * p * s, -0.35, 0.35),
      hindStrideR: chan(0.04 + 0.22 * br + 0.08 * p * s, -0.35, 0.35),
      torsoRumpLift: chan(0.05 + 0.18 * hindAvg + 0.12 * p * Math.max(0, c), -0.2, 0.72),
    };
    try { await api.pet.setPose(channels); } catch (_) {}
  }

  function sendLiveLookAt() {
    if (!running || session.paused || !liveOn()) return;
    if (scene.pointerX < 0) return;
    const nx = clamp((scene.pointerX - scene.catX) / 160, -1, 1);
    const ny = clamp((scene.pointerY - scene.baseline) / 160, -1, 1);
    safeCall(function () { return api.pet.setFacing(nx >= 0 ? 1 : -1); });
    safeCall(function () { return api.pet.setLookAt(nx * 0.85, -ny * 0.5); });
  }

  /* 哑铃光标挂件：只作为"刚练完一下"的小彩蛋短暂出现，
   * 不会一直挂在鼠标上跟着跑（那样很怪）。 */
  const CURSOR_PROP_TTL = 1800;
  let cursorPropTimer = 0;

  function clearCursorProp() {
    clearTimeout(cursorPropTimer);
    cursorPropTimer = 0;
    safeCall(function () { return api.overlay.clearCursorProp(); });
  }

  async function applyCursorProp() {
    if (!running || !liveOn()) return;
    try {
      await api.overlay.setCursorProp({
        style: 'custom',
        imageDataUrl: propDataUrl(DUMBBELL_SVG),
        color: '#fb7185',
        size: 1.15,
        physics: 'rope',
        rod: true,
        tetherColor: '#fbcfe8',
      });
      clearTimeout(cursorPropTimer);
      cursorPropTimer = setTimeout(function () {
        cursorPropTimer = 0;
        safeCall(function () { return api.overlay.clearCursorProp(); });
      }, CURSOR_PROP_TTL);
    } catch (_) {}
  }

  function updateDock() {
    if (!liveOn()) {
      safeCall(function () { return api.dock.clear(); });
      return;
    }
    safeCall(function () {
      return api.dock.set({
        value: 'Lv.' + state.tier + ' · ' + state.muscle + '%',
        unit: '肌肉',
        badge: '软萌健身',
        tooltip: tierName(state.tier) + ' · 今日 ' + state.todayReps + ' 下',
        accent: 'rose',
        progress: state.muscle / MAX_MUSCLE,
      });
    });
  }

  function showBanner(text) {
    if (!el.banner || !el.bannerText) return;
    el.bannerText.textContent = text;
    el.banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      if (el.banner) el.banner.classList.remove('show');
    }, 1600);
  }

  /* ---------------- 距离推进 ---------------- */
  function advanceDistance(meters) {
    const d = Math.max(0, meters);
    session.distance += d;
    state.distance += d;
    scene.scroll = session.distance * PX_PER_M;
    if (session.distance > state.bestDistance) {
      state.bestDistance = session.distance;
      bestDirty = true;
    }
  }

  /* ---------------- 训练计数 ---------------- */
  function registerRep(source, hand) {
    if (!running || session.paused) return;
    const now = performance.now();
    if (state.day !== dayKey(0)) {
      state.streak = state.day === dayKey(-1) ? state.streak + 1 : 1;
      state.day = dayKey(0);
      state.todayReps = 0;
    }
    const m = modeDef();
    const gain = m.gain * diffDef().mult;

    state.totalReps += 1;
    if (source === 'key') state.keyReps += 1;
    else state.interactReps += 1;
    state.todayReps += 1;
    session.reps += 1;

    state.muscle += gain;
    let leveled = false;
    while (state.muscle >= MAX_MUSCLE) {
      state.muscle -= MAX_MUSCLE;
      state.tier += 1;
      leveled = true;
    }
    if (state.muscle >= MAX_MUSCLE) state.muscle = MAX_MUSCLE - 1;

    let targetLimbs;
    if (source === 'key') targetLimbs = hand === 'L' ? ['fl'] : ['fr'];
    else if (state.mode === 'squat') targetLimbs = ['bl', 'br'];
    else targetLimbs = state.totalReps % 2 === 0 ? ['fl'] : ['fr'];
    addLimbMuscle(targetLimbs, gain);
    if (leveled) addLimbMuscle(['fl', 'fr', 'bl', 'br'], 8);

    if (hand === 'L' || hand === 'R') scene.lastHand = hand;
    scene.energy = Math.min(1.6, scene.energy + 0.62);

    // 每一记都让猫在跑道上真正向前冲一段（敲键即推进，和赛车一样上手即会）
    advanceDistance(1.2 * m.gain * diffDef().speed);

    // 连击
    if (now - session.lastRepAt < COMBO_WINDOW) {
      session.combo += 1;
    } else {
      session.combo = 1;
    }
    session.lastRepAt = now;
    if (session.combo > state.bestCombo) {
      state.bestCombo = session.combo;
      if (session.combo >= 10) showBanner('连击 ×' + session.combo + ' 好厉害！');
    }
    session.pace.push(now);
    while (session.pace.length && now - session.pace[0] > 20000) session.pace.shift();

    playRepSound();
    scheduleSave();
    updateDock();

    // 窗口内特效
    const kind = source === 'interact' ? 'heart' : (state.mode === 'sprint' ? 'spark' : 'star');
    spawnParticles(source === 'interact' ? 'heart' : (state.mode === 'squat' ? 'dust' : 'note'), 1, scene.catX + (Math.random() - 0.5) * 50, scene.baseline - 92);
    spawnParticles(kind, source === 'interact' ? 3 : 1, scene.catX + (Math.random() - 0.5) * 60, scene.baseline - 104);

    // 桌面活体小猫联动
    if (liveOn()) {
      spawnLiveVfx(source === 'interact' ? 'heart' : (state.mode === 'squat' ? 'dust' : 'sweat'),
        source === 'interact' ? '#fb7185' : '#f9a8d4');
      // 哑铃光标只短暂出现一下（不会一直挂在鼠标上）
      void applyCursorProp();
      if (state.totalReps % 10 === 0) {
        safeCall(function () {
          return api.pet.playMotion('catch', { facing: scene.lastHand === 'L' ? -1 : 1, progress: 1, intensity: 1.15 });
        });
      }
    }

    if (leveled) {
      showBanner('升级啦！' + tierName(state.tier));
      playLevelSound();
      spawnParticles('star', 14, scene.catX + (Math.random() - 0.5) * 90, scene.baseline - 100);
      if (liveOn()) {
        safeCall(function () { return api.pet.playMotion('celebrate', { facing: 1, progress: 1, intensity: 1.3 }); });
        safeCall(function () { return api.overlay.spawnVfx({ kind: 'star', x: 0.5, y: 0.25, color: '#fde68a' }); });
        safeCall(function () {
          return api.bubble.show({
            icon: '💗',
            title: '喵呜！练出软绵绵小肌肉 Lv.' + state.tier,
            sub: '称号：' + tierName(state.tier) + ' · 今日 ' + state.todayReps + ' 下',
            accent: 'rose',
            ttlMs: 4200,
          });
        });
      }
    }

    checkStation();
    updateHud(true);
  }

  function checkStation() {
    if (session.distance >= session.nextStation) {
      const m = modeDef();
      showBanner(m.icon + ' ' + session.nextStation + ' m 达成！');
      spawnParticles('star', 10, scene.catX + (Math.random() - 0.5) * 100, scene.baseline - 110);
      session.nextStation += STATION_M;
      if (liveOn()) {
        safeCall(function () {
          return api.bubble.show({
            icon: m.icon,
            title: '跑完 ' + (session.nextStation - STATION_M) + ' m 啦～',
            sub: '继续加油，肌肉 ' + Math.floor(state.muscle) + '%',
            accent: 'rose',
            ttlMs: 2400,
          });
        });
      }
    }
  }

  /* ---------------- HUD ---------------- */
  function updateHud(force) {
    const now = performance.now();
    if (!force && now - lastHudAt < 110) return;
    lastHudAt = now;

    if (bestDirty) {
      bestDirty = false;
      scheduleSave();
    }

    if (el.muscleFill) el.muscleFill.style.width = clamp(state.muscle, 0, 100) + '%';
    if (el.tierName) el.tierName.textContent = tierName(state.tier);
    if (el.lvText) el.lvText.textContent = 'Lv.' + state.tier;
    if (el.limbText) {
      el.limbText.innerHTML =
        '左前爪 ' + Math.floor(state.limbs.fl) + '% · 右前爪 ' + Math.floor(state.limbs.fr) + '%<br>' +
        '左后腿 ' + Math.floor(state.limbs.bl) + '% · 右后腿 ' + Math.floor(state.limbs.br) + '%';
    }
    if (el.distText) el.distText.textContent = Math.floor(session.distance) + ' m';
    if (el.todayText) el.todayText.textContent = state.todayReps + ' 下';
    if (el.timeText) el.timeText.textContent = fmtTime(session.elapsed * 1000);
    if (el.bestText) el.bestText.textContent = Math.floor(state.bestDistance) + ' m';
    if (el.paceText) {
      const now2 = performance.now();
      while (session.pace.length && now2 - session.pace[0] > 20000) session.pace.shift();
      const perMin = session.pace.length * 3;
      el.paceText.textContent = '节奏：' + (session.pace.length ? perMin : 0) + ' 下/分';
    }
    if (el.comboText) {
      const alive = performance.now() - session.lastRepAt < COMBO_WINDOW;
      if (alive && session.combo > 1) {
        el.comboText.textContent = '连击 ×' + session.combo;
        el.comboText.classList.add('show');
      } else {
        el.comboText.classList.remove('show');
      }
    }
    if (el.stationFill && el.stationLabel) {
      const base = Math.floor((session.distance / STATION_M)) * STATION_M;
      const pct = ((session.distance - base) / STATION_M) * 100;
      el.stationFill.style.width = clamp(pct, 0, 100) + '%';
      el.stationLabel.textContent = '下一站 ' + session.nextStation + ' m';
    }
    if (el.pauseVeil) el.pauseVeil.classList.toggle('show', session.paused);
    if (el.btnRun) el.btnRun.textContent = session.paused ? '▶ 开始训练' : '⏸ 暂停';
  }

  /* ---------------- 训练控制 ---------------- */
  function startTraining() {
    if (session.paused) {
      session.paused = false;
      session.running = true;
      if (!session.lastRepAt) session.lastRepAt = 0;
      updateHud(true);
      showBanner(modeDef().icon + ' 开始' + modeDef().zh + '！');
      if (liveOn()) {
        safeCall(function () {
          return api.bubble.show({
            icon: '🎀',
            title: '软萌健身，开工喵～',
            sub: '敲键盘让猫往前冲 · 摸头加油 · 摸尾巴换动作',
            accent: 'rose',
            ttlMs: 3600,
          });
        });
      }
    } else {
      session.paused = true;
      clearCursorProp();
      updateHud(true);
    }
  }

  function resetSession() {
    session.distance = 0;
    session.reps = 0;
    session.combo = 0;
    session.elapsed = 0;
    session.nextStation = STATION_M;
    session.pace = [];
    scene.scroll = 0;
    scene.energy = 0;
    showBanner('已重置，重新开练喵～');
    updateHud(true);
  }

  function setMode(mode) {
    if (!MODES[mode]) return;
    state.mode = mode;
    scheduleSave();
    syncSegs();
    showBanner(MODES[mode].icon + ' ' + MODES[mode].zh);
    spawnParticles('note', 6, scene.catX, scene.baseline - 60);
    updateHud(true);
  }

  function cycleMode() {
    const keys = Object.keys(MODES);
    const i = keys.indexOf(state.mode);
    setMode(keys[(i + 1) % keys.length]);
  }

  function setDiff(diff) {
    if (!DIFFS[diff]) return;
    state.diff = diff;
    scheduleSave();
    syncSegs();
    showBanner(DIFFS[diff].zh + '强度');
  }

  function setLinked(on) {
    state.linked = !!on;
    scheduleSave();
    syncSegs();
    updateKittyCard();
    if (state.linked) {
      updateDock();
      showBanner('🔗 已联动桌面小猫');
    } else {
      clearCursorProp();
      safeCall(function () { return api.dock.clear(); });
      showBanner('🔇 只在窗口内训练');
    }
  }

  function syncSegs() {
    if (el.modeSeg) {
      const btns = el.modeSeg.querySelectorAll('button');
      for (let i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-mode') === state.mode);
      }
    }
    if (el.diffSeg) {
      const btns = el.diffSeg.querySelectorAll('button');
      for (let i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-diff') === state.diff);
      }
    }
    if (el.linkSeg) {
      const btns = el.linkSeg.querySelectorAll('button');
      for (let i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', (btns[i].getAttribute('data-link') === '1') === !!state.linked);
      }
    }
    if (el.btnSound) {
      el.btnSound.textContent = state.muted ? '🔇' : '🔊';
      el.btnSound.classList.toggle('muted', state.muted);
    }
    const canPhoto = !!scene.headCanvas;
    if (el.coatSeg) {
      const btns = el.coatSeg.querySelectorAll('button');
      for (let i = 0; i < btns.length; i++) {
        const idx = parseInt(btns[i].getAttribute('data-coat'), 10);
        btns[i].classList.toggle('active', idx === state.coatIdx);
      }
    }
    if (el.faceSeg) {
      const btns = el.faceSeg.querySelectorAll('button');
      for (let i = 0; i < btns.length; i++) {
        const own = btns[i].getAttribute('data-face') === '1';
        btns[i].classList.toggle('active', own ? (state.ownCat && canPhoto) : !(state.ownCat && canPhoto));
        if (own) {
          btns[i].disabled = !canPhoto;
          btns[i].title = canPhoto ? '用你本机猫咪的头像（含皇冠、围巾、墨镜等配饰）' : '还没取到本机猫咪的头像';
        }
      }
    }
    if (el.brandSub) {
      el.brandSub.textContent = modeDef().icon + ' ' + modeDef().zh + ' · ' + DIFFS[state.diff].zh +
        ' · ' + (state.linked ? '桌面小猫同步开练' : '仅窗口内训练');
    }
  }

  /* ---------------- 主循环 ---------------- */
  function frame(ts) {
    if (!running) return;
    try {
      frameInner(ts);
    } catch (err) {
      if (!frameFailed) {
        frameFailed = true;
        try { console.warn('KuroCat fitness frame failed:', err); } catch (_) {}
      }
    }
    requestAnimationFrame(frame);
  }

  function frameInner(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0.001, 0.05) : 0.016;
    lastTs = ts;

    const m = modeDef();
    const energyNorm = clamp(scene.energy, 0, 1);

    if (!session.paused) {
      const speed = m.speed * diffDef().speed * (0.5 + 0.5 * energyNorm);
      advanceDistance(speed * dt);
      session.elapsed += dt;
      scene.energy *= Math.exp(-dt * 1.15);
      if (scene.energy < 0.02) scene.energy = 0;
      const freq = m.freq * (0.55 + 0.45 * energyNorm);
      scene.phase = (scene.phase + dt * freq) % (Math.PI * 2);
    } else {
      scene.phase = (scene.phase + dt * 1.6) % (Math.PI * 2);
      scene.energy *= Math.exp(-dt * 2.2);
    }

    updateParticles(dt);

    // 画布按 ~30fps 重绘即可，省电又不影响手感（姿态心跳仍保持 100ms）
    const now = performance.now();
    if (now - lastDrawAt >= 30) {
      lastDrawAt = now;
      drawScene(dt);
    }

    if (now - lastPoseAt > 100) {
      lastPoseAt = now;
      void sendLivePose();
    }
    if (now - lastLookAtAt > 300) {
      lastLookAtAt = now;
      sendLiveLookAt();
    }
    if (now - lastDockAt > 1800) {
      lastDockAt = now;
      updateDock();
    }
    updateHud(false);
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    if (el.modeSeg) {
      el.modeSeg.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        setMode(btn.getAttribute('data-mode'));
      });
    }
    if (el.diffSeg) {
      el.diffSeg.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        setDiff(btn.getAttribute('data-diff'));
      });
    }
    if (el.linkSeg) {
      el.linkSeg.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        setLinked(btn.getAttribute('data-link') === '1');
      });
    }
    if (el.btnRun) el.btnRun.addEventListener('click', startTraining);
    if (el.coatSeg) {
      el.coatSeg.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const idx = parseInt(btn.getAttribute('data-coat'), 10);
        if (!(idx >= 0 && idx < CAT_COATS.length)) return;
        state.coatIdx = idx;
        scheduleSave();
        syncSegs();
        showBanner('🐱 换成了「' + CAT_COATS[idx].zh + '」');
      });
    }
    if (el.faceSeg) {
      el.faceSeg.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const own = btn.getAttribute('data-face') === '1';
        if (own && !scene.headCanvas) {
          showBanner('还没有取到本机猫咪的头像');
          return;
        }
        state.ownCat = own;
        scheduleSave();
        syncSegs();
        showBanner(own ? '🎭 换上你的猫头' : '🐱 换回内置猫头');
      });
    }
    if (el.btnReset) el.btnReset.addEventListener('click', resetSession);
    if (el.btnSound) {
      el.btnSound.addEventListener('click', function () {
        state.muted = !state.muted;
        scheduleSave();
        syncSegs();
        if (!state.muted) tone(880, 0.1, 0.03, 'sine');
      });
    }
    if (el.btnClose) {
      el.btnClose.addEventListener('click', function () {
        cleanup();
        safeCall(function () { return api.window.close(); });
        try { window.close(); } catch (_) {}
      });
    }

    if (canvas) {
      canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        registerRep('mouse', scene.lastHand);
        spawnParticles('heart', 4, scene.catX, scene.baseline - 66);
      });
      canvas.addEventListener('pointermove', function (e) {
        const rect = canvas.getBoundingClientRect();
        scene.pointerX = e.clientX - rect.left;
        scene.pointerY = e.clientY - rect.top;
      });
      canvas.addEventListener('pointerleave', function () {
        scene.pointerX = -1;
        scene.pointerY = -1;
      });
    }

    // 本地键入兜底：宿主 keyPulse 未派发时（例如焦点在本窗口）也能计数
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Tab') return;
      const token = { counted: false };
      localQueue.push(token);
      if (localQueue.length > 40) localQueue.shift();
      setTimeout(function () {
        if (token.counted) return;
        token.counted = true;
        if (!running || session.paused) return;
        altHand = altHand === 'L' ? 'R' : 'L';
        registerRep('key', altHand);
      }, 280);
    });

    window.addEventListener('beforeunload', function () { cleanup(); });
    window.addEventListener('resize', resizeScene);
  }

  function bindHostEvents() {
    offs.keyPulse = api.pet.on('keyPulse', function (evt) {
      if (!evt || !running || session.paused) return;
      // 宿主已统计这次敲键：撤销本地兜底，避免重复计数
      for (let i = 0; i < localQueue.length; i++) {
        if (!localQueue[i].counted) { localQueue[i].counted = true; break; }
      }
      registerRep('key', evt.hand === 'L' ? 'L' : 'R');
    });

    offs.interact = api.pet.on('interact', function (evt) {
      if (!evt || !running || session.paused) return;
      const now = performance.now();
      const zone = evt.zone;
      if (zone === 'tail') {
        if (now - lastModeAt < 700) return;
        lastModeAt = now;
        cycleMode();
        if (liveOn()) {
          safeCall(function () { return api.overlay.spawnVfx({ kind: 'exclamation', x: 0.5, y: 0.3, color: '#f9a8d4' }); });
        }
        return;
      }
      if (zone === 'head' || zone === 'chin' || zone === 'nose' || zone === 'treat') {
        // 摸猫加油：额外加成
        state.muscle = Math.min(MAX_MUSCLE - 1, state.muscle + 3);
        state.totalReps += 1;
        state.interactReps += 1;
        state.todayReps += 1;
        session.reps += 1;
        addLimbMuscle(['fl', 'fr', 'bl', 'br'], 2);
        scene.energy = Math.min(1.6, scene.energy + 0.6);
        session.lastRepAt = now;
        advanceDistance(1.2);
        spawnParticles('heart', 6, scene.catX + (Math.random() - 0.5) * 60, scene.baseline - 96);
        playRepSound();
        scheduleSave();
        updateDock();
        updateHud(true);
        if (liveOn()) {
          safeCall(function () { return api.overlay.spawnVfx({ kind: 'heart', x: 0.5, y: 0.28, color: '#fb7185' }); });
          safeCall(function () { return api.pet.playMotion('celebrate', { facing: 1, progress: 1, intensity: 1.1 }); });
        }
      }
    });

    offs.privacy = api.pet.on('privacyChanged', function (evt) {
      if (!evt) return;
      if (evt.active) {
        session.paused = true;
        clearCursorProp();
        safeCall(function () { return api.pet.clearPose(); });
        safeCall(function () { return api.dock.clear(); });
        safeCall(function () { return api.bubble.dismiss(); });
        void saveNow();
      } else if (running) {
        session.paused = false;
        updateDock();
      }
      updateHud(true);
    });

    offs.petChanged = api.pet.on('pet-changed', function () {
      void refreshKitty();
    });
  }

  /* ---------------- 清理 ---------------- */
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    running = false;
    clearTimeout(saveTimer);
    clearTimeout(bannerTimer);
    void saveNow();
    if (offs.keyPulse) { try { offs.keyPulse(); } catch (_) {} offs.keyPulse = null; }
    if (offs.interact) { try { offs.interact(); } catch (_) {} offs.interact = null; }
    if (offs.privacy) { try { offs.privacy(); } catch (_) {} offs.privacy = null; }
    if (offs.petChanged) { try { offs.petChanged(); } catch (_) {} offs.petChanged = null; }
    clearCursorProp();
    safeCall(function () { return api.pet.clearPose(); });
    safeCall(function () { return api.dock.clear(); });
    safeCall(function () { return api.bubble.dismiss(); });
    if (audioCtx) {
      safeCall(function () { return audioCtx.close(); });
      audioCtx = null;
    }
  }

  /* ---------------- 启动 ---------------- */
  async function boot() {
    await api.ready();
    await loadState();
    resizeScene();
    initClouds();
    // 面板首次布局可能尚未稳定，用 ResizeObserver 保证画布始终与容器同尺寸
    if (canvas && typeof ResizeObserver === 'function') {
      try {
        const ro = new ResizeObserver(function () { resizeScene(); });
        ro.observe(canvas);
      } catch (_) {}
    }
    bindEvents();
    bindHostEvents();
    syncSegs();
    updateKittyCard();
    updateHud(true);
    running = true;
    // 先立刻画一帧，保证窗口打开的第一眼就有完整跑道
    drawScene(0);
    updateDock();
    requestAnimationFrame(frame);
    // 首次进入自动开始训练，窗口一打开就能看到猫在跑
    session.paused = false;
    session.running = true;
    updateHud(true);
    showBanner(modeDef().icon + ' 开练啦！');
    // 猫咪实拍照片在后台补齐（含重试），不阻塞动画
    void refreshKitty();
    if (liveOn()) {
      safeCall(function () {
        return api.bubble.show({
          icon: '🎀',
          title: '软萌健身，开工喵～',
          sub: '敲键盘让猫往前冲 · 摸头加油 · 摸尾巴换动作',
          accent: 'rose',
          ttlMs: 4000,
        });
      });
    }
  }

  void boot().catch(function (err) {
    // 记录到控制台便于排查，同时在窗口里给出可见提示
    try { console.error('[desk-muscle-cat] boot failed:', err); } catch (_) {}
    showFatal(err);
    cleanup();
  });
})();
