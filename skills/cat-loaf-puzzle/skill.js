/**
 * Cat Loaf Puzzle - Ultra-Silky 60fps Cozy Sunlit Bedroom Polyomino Cat-Packing Game
 * Engine, Cozy Room Renderer, Disney Spring Physics, Interaction & KuroSkill v2 Integration.
 */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var MAX_DT = 0.05;
  var SUBSTEP_DT = 1 / 120;
  var TOTAL_MAX_STARS = 72;

  // =========================================================================
  // Localization (zh / en)
  // =========================================================================

  var TEXT = {
    zh: {
      appTitle: '猫咪叠叠毯',
      chapterShort: 'Ch.{c}',
      levelHud: 'Ch.{c} · Lv.{id} {title}',
      movesUnit: '{n} 步',
      hintBtn: '提示',
      hintTip: '提示 (H)',
      resetTip: '重置本关 (Backspace)',
      galleryTip: '猫咪图鉴 ({n})',
      muteTip: '切换音效 (M)',
      defaultTip: '左键拖拽猫咪 · 点击/右键/R/滚轮 旋转 90° · 抚摸已放好猫咪听呼噜~',
      pettingTip: '正在抚摸 {name} · 呼噜呼噜~',
      hintActiveTip: '金色虚线框是 {name} 的专属猫窝位置哦~',
      officialTag: 'KuroCat 官方',
      plazaTag: '皮肤广场',
      byAuthor: 'by {author}',
      victoryTitle: '全员团成猫饼啦！',
      victoryFinaleTitle: '猫神皇冠圆满达成！',
      victorySub: '第 {id} 关 · {moves} 步 · 抚摸猫咪听呼噜~',
      replayBtn: '↺ 重玩',
      nextBtn: '下一关 →',
      finaleBtn: '重温第 1 关 ↺',
      levelsTitle: '选择关卡 · 24 关全章',
      levelsSub: '4 大主题猫毯 · 已收集 {stars} / 72 ★',
      chapterProgress: '{stars} / 18 ★',
      levelNum: '第 {id} 关',
      levelLockedHint: '先过第 {prev} 关',
      levelLockedToast: '🔒 需先通关第 {prev} 关，即可解锁第 {id} 关哦~',
      chapterClearedMeta: '已通 {cleared}/{total} 关',
      galleryTitle: 'KuroCat 猫咪图鉴',
      gallerySub: '已遇见 {met} / {total} 只萌猫 · 点击任意猫咪试听专属叫声',
      filterAll: '全部 ({n})',
      filterOfficial: '官方萌猫 (2)',
      filterPlaza: '皮肤广场 Top 20',
      meowBtn: '喵~ 🔊',
      metLabel: '✓ 已遇见',
      unmetLabel: '待遇见',
      dockUnit: '星',
      dockTip: '猫咪叠叠毯 · 已集齐 {stars}/72 ★ · 遇见 {met}/22 只猫',
      chapterClearTitle: '🎉 通关「{chapter}」！',
      chapterClearSub: '猫毯全员团圆啦，已集齐 {stars}/72 ★',
      chapterClearAction: '继续拼猫'
    },
    en: {
      appTitle: 'Cat Loaf Puzzle',
      chapterShort: 'Ch.{c}',
      levelHud: 'Ch.{c} · Lv.{id} {title}',
      movesUnit: '{n} moves',
      hintBtn: 'Hint',
      hintTip: 'Hint (H)',
      resetTip: 'Reset Level',
      galleryTip: 'Cat Gallery ({n})',
      muteTip: 'Toggle Sound (M)',
      defaultTip: 'Drag cats to snuggle · Click / Right-Click / R / Wheel to rotate 90° · Pet placed cats to hear purrs~',
      pettingTip: 'Petting {name} · purr purr~',
      hintActiveTip: 'Golden outline shows where {name} loves to nap~',
      officialTag: 'KuroCat Official',
      plazaTag: 'Skin Plaza',
      byAuthor: 'by {author}',
      victoryTitle: 'Purr-fect Cat Loaf!',
      victoryFinaleTitle: 'Grand Cat-Crown Complete!',
      victorySub: 'Lv.{id} · {moves} moves · Pet cats to hear purrs~',
      replayBtn: '↺ Replay',
      nextBtn: 'Next Level →',
      finaleBtn: 'Play Lv.1 ↺',
      levelsTitle: 'Select Level · 24 Puzzles',
      levelsSub: '4 Cozy Rug Chapters · {stars} / 72 ★ Collected',
      chapterProgress: '{stars} / 18 ★',
      levelNum: 'Level {id}',
      levelLockedHint: 'Clear Lv.{prev}',
      levelLockedToast: '🔒 Clear Level {prev} first to unlock Level {id}~',
      chapterClearedMeta: '{cleared}/{total} cleared',
      galleryTitle: 'KuroCat Gallery',
      gallerySub: 'Met {met} / {total} cats · Click any cat to hear its unique meow',
      filterAll: 'All ({n})',
      filterOfficial: 'Official (2)',
      filterPlaza: 'Skin Plaza Top 20',
      meowBtn: 'Meow~ 🔊',
      metLabel: '✓ Met',
      unmetLabel: 'Unmet',
      dockUnit: '★',
      dockTip: 'Cat Loaf Puzzle · {stars}/72 ★ · {met}/22 cats met',
      chapterClearTitle: '🎉 Cleared "{chapter}"!',
      chapterClearSub: 'All cats snuggled in · {stars}/72 ★ collected',
      chapterClearAction: 'Keep Playing'
    }
  };

  // Chapter rug palettes harmonized with reference_breakdown.md
  var CHAPTER_RUG_PALETTES = [
    {
      // Ch.1 Exact Reference Strawberry-Pink Chevron Rug
      base: '#FAB7C0',
      baseShade: '#EB97A2',
      chevron: '#FDD3D6',
      piping: '#DB6E72',
      stitch: 'rgba(255, 250, 250, 0.72)',
      fringe: '#FCE8ED',
      slotWell: 'rgba(219, 110, 114, 0.14)',
      accent: '#E56B7F',
      tabBg: '#FDE7EC',
      tabBorder: '#E56B7F'
    },
    {
      // Ch.2 Matcha Cream Chevron Rug
      base: '#C4E0BA',
      baseShade: '#A9CB9E',
      chevron: '#DDF0D6',
      piping: '#82AD77',
      stitch: 'rgba(250, 255, 248, 0.74)',
      fringe: '#EDF6E9',
      slotWell: 'rgba(110, 158, 99, 0.14)',
      accent: '#689F60',
      tabBg: '#E7F4E3',
      tabBorder: '#689F60'
    },
    {
      // Ch.3 Sakura Lavender Chevron Rug
      base: '#D7C5F1',
      baseShade: '#BEA8E0',
      chevron: '#EBE1FB',
      piping: '#9E82CA',
      stitch: 'rgba(253, 251, 255, 0.76)',
      fringe: '#F2ECFC',
      slotWell: 'rgba(140, 110, 201, 0.14)',
      accent: '#8C6EC9',
      tabBg: '#EFE7FC',
      tabBorder: '#8C6EC9'
    },
    {
      // Ch.4 Honey Gold Chevron Rug
      base: '#F5D68E',
      baseShade: '#E3BD6B',
      chevron: '#FDEAC0',
      piping: '#C9933B',
      stitch: 'rgba(255, 253, 245, 0.76)',
      fringe: '#FDF4DE',
      slotWell: 'rgba(196, 138, 42, 0.14)',
      accent: '#D48E2A',
      tabBg: '#FBF0D3',
      tabBorder: '#D48E2A'
    }
  ];

  // =========================================================================
  // Utility Helpers
  // =========================================================================

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function safeClamp(v, lo, hi) {
    if (lo > hi) return (lo + hi) * 0.5;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function fmt(tpl, map) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) {
      return map && map[k] != null ? String(map[k]) : '';
    });
  }

  function stepSpring(val, vel, target, k, c, dt) {
    var acc = (target - val) * k - vel * c;
    var nVel = vel + acc * dt;
    var nVal = val + nVel * dt;
    return [nVal, nVel];
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function getSfx() {
    return global.CatLoafSfx || null;
  }

  function getLevelsApi() {
    return global.CatLoafLevels || null;
  }

  function getCatsApi() {
    return global.CatLoafCats || null;
  }

  function getRoster() {
    var api = getCatsApi();
    if (api && Array.isArray(api.ROSTER) && api.ROSTER.length > 0) {
      return api.ROSTER;
    }
    return [];
  }

  function getCatByIndex(idx) {
    var api = getCatsApi();
    if (api && typeof api.getCat === 'function') {
      return api.getCat(idx);
    }
    var roster = getRoster();
    if (roster.length > 0) {
      return roster[((idx % roster.length) + roster.length) % roster.length];
    }
    return {
      index: idx,
      nameZh: '小黑猫',
      nameEn: 'KuroCat',
      official: idx <= 1,
      bodyColor: '#231E19',
      eyeColor: '#F6D04D'
    };
  }

  function getVoiceFor(cat, shapeSize) {
    var api = getCatsApi();
    if (api && typeof api.getVoiceProfile === 'function') {
      try {
        return api.getVoiceProfile(cat, shapeSize);
      } catch (_e) {}
    }
    if (shapeSize <= 1) return 'kitten';
    if (shapeSize <= 3) return 'sweet';
    if (shapeSize >= 5) return 'long';
    return 'plush';
  }

  function extractCatMeta(cat, idx) {
    var c = cat || {};
    var realIdx = c.index != null ? c.index : (typeof c.id === 'number' ? c.id : idx);
    var nameZh = c.nameZh || c.zhName || c.name || c.titleZh || ('猫猫 #' + (realIdx + 1));
    var nameEn = c.nameEn || c.enName || c.titleEn || c.name || ('Cat #' + (realIdx + 1));
    var skinTitleZh = c.skinTitleZh || c.subtitleZh || c.skinNameZh || (c.accessoryLabel && c.accessoryLabel.indexOf('无') !== 0 ? c.accessoryLabel : '');
    var skinTitleEn = c.skinTitleEn || c.subtitleEn || c.skinNameEn || '';
    var author = c.author || c.creator || c.artist || '';
    var code = c.shortCode || c.code || c.skinCode || '';
    var isOfficial = Boolean(c.official || c.isOfficial || c.source === 'official' || realIdx <= 1);
    var swatch = c.furBase || c.bodyColor || c.baseColor || c.coatColor || c.coat || c.fur || c.primary || '#E56B7F';
    if (typeof swatch !== 'string' || swatch.charAt(0) !== '#') {
      swatch = '#E56B7F';
    }
    return {
      index: realIdx,
      nameZh: nameZh,
      nameEn: nameEn,
      skinTitleZh: skinTitleZh,
      skinTitleEn: skinTitleEn,
      author: author,
      code: code,
      isOfficial: isOfficial,
      swatch: swatch,
      likes: c.likes,
      downloads: c.downloads
    };
  }

  // Fallback minimalist cat drawer only used if cats.js is missing during isolated tests
  function fallbackDrawCat(ctx, opts) {
    var shape = opts.rotShape;
    var U = opts.cellSize;
    var ox = -(shape.width * U) * 0.5;
    var oy = -(shape.height * U) * 0.5;
    var fill = (opts.cat && (opts.cat.bodyColor || opts.cat.coat || opts.cat.baseColor)) || '#2b2420';
    ctx.save();
    for (var i = 0; i < shape.cells.length; i++) {
      var cx = ox + shape.cells[i][0] * U + U * 0.06;
      var cy = oy + shape.cells[i][1] * U + U * 0.06;
      drawRoundedRectPath(ctx, cx, cy, U * 0.88, U * 0.88, U * 0.3);
      ctx.fillStyle = fill;
      ctx.fill();
      if (opts.outlineAlpha > 0.02) {
        ctx.strokeStyle = 'rgba(255,255,255,' + clamp(opts.outlineAlpha, 0, 1).toFixed(3) + ')';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (opts.conflictAlpha > 0.02) {
        ctx.fillStyle = 'rgba(214,40,57,' + (opts.conflictAlpha * 0.5).toFixed(3) + ')';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // Application State
  // =========================================================================

  var state = {
    locale: 'zh',
    progress: {
      currentLevelId: 1,
      starsByLevel: {},
      metCats: [0, 1],
      clearedChapters: {},
      muted: false
    },
    level: null,
    chapter: null,
    pieces: [],
    boardOcc: [], // [y][x] = pieceIndex or -1
    interiorHoles: [], // [y][x] = true only for interior '.' holes enclosed by '#'
    moves: 0,
    hasPlacedOnce: false,
    cleared: false,
    victoryElapsed: 0,
    victoryStars: 3,

    // Layout metrics (CSS px)
    viewW: 880,
    viewH: 600,
    dpr: 1,
    cellSize: 84,
    boardX: 240,
    boardY: 130,
    boardW: 336,
    boardH: 336,
    rugRect: { x: 100, y: 90, w: 680, h: 420, r: 36 },
    safeMargins: { top: 66, bottom: 70, side: 18, compact: false },
    isPortrait: false,
    stageScale: 1,

    // Interaction state
    pointerX: 440,
    pointerY: 300,
    pointerDown: false,
    pointerId: null,
    pointerType: 'mouse',
    pressPieceIdx: -1,
    pressStartX: 0,
    pressStartY: 0,
    pressStartTime: 0,
    draggingIdx: -1,
    dragElapsed: 0,
    dragIdleElapsed: 0,
    stretchActive: false,
    grabOffX: 0,
    grabOffY: 0,
    hoveredIdx: -1,
    candidateSnap: null, // { gx, gy, valid, overlaps: [...], insideBoard }
    lastWheelRotateMs: 0,

    // Petting state
    petPieceIdx: -1,
    petRubDist: 0,
    petLastMoveTime: 0,
    petHeartAccum: 0,
    petPurring: false,

    // Hint state
    hintPieceIdx: -1,
    hintPhase: 0,

    // Modal state
    modalOpen: null, // 'levels' | 'gallery' | null
    modalChapterIdx: 0,
    lockToastTimer: null,
    galleryFilter: 'all',

    // Visual & phase-accumulated ambient state
    simTime: 0,
    plantPhase: 0,
    sunShimmerPhase: 0,
    dustMotes: [],
    particles: [],
    spinArcs: [],
    angerSparks: [],
    autoSolveTimers: [],

    // KuroSkill throttling
    lastPetReactMs: 0,
    saveTimer: null
  };

  // Cached static room + rug canvas & reusable sunbeam feather scratch canvas
  var bgCanvas = document.createElement('canvas');
  var bgCtx = bgCanvas.getContext('2d');
  var bgDirty = true;
  var sunCanvas = document.createElement('canvas');
  var sunCtx = sunCanvas.getContext('2d');

  // DOM References
  var dom = {};
  var mainCanvas = null;
  var mainCtx = null;
  var rafId = 0;
  var lastFrameTs = 0;

  function t(key, map) {
    var dict = TEXT[state.locale] || TEXT.zh;
    var val = dict[key] != null ? dict[key] : (TEXT.zh[key] || '');
    return map ? fmt(val, map) : val;
  }

  function isZh() {
    return state.locale === 'zh';
  }

  function levelTitle(lvl) {
    if (!lvl) return '';
    return isZh() ? (lvl.titleZh || lvl.titleEn) : (lvl.titleEn || lvl.titleZh);
  }

  function chapterTitle(ch) {
    if (!ch) return '';
    return isZh() ? (ch.titleZh || ch.titleEn) : (ch.titleEn || ch.titleZh);
  }

  function chapterSubtitle(ch) {
    if (!ch) return '';
    return isZh() ? (ch.subtitleZh || ch.subtitleEn) : (ch.subtitleEn || ch.subtitleZh);
  }

  function catDisplayName(cat, idx) {
    var meta = extractCatMeta(cat, idx);
    return isZh() ? meta.nameZh : meta.nameEn;
  }

  function getTotalStars() {
    var sum = 0;
    var map = state.progress.starsByLevel || {};
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      sum += clamp(Number(map[keys[i]]) || 0, 0, 3);
    }
    return sum;
  }

  function getChapterStars(chapterIdx) {
    var api = getLevelsApi();
    if (!api) return 0;
    var sum = 0;
    var map = state.progress.starsByLevel || {};
    for (var i = 0; i < api.LEVELS.length; i++) {
      var lv = api.LEVELS[i];
      if (lv.chapter === chapterIdx) {
        sum += clamp(Number(map[String(lv.id)]) || 0, 0, 3);
      }
    }
    return sum;
  }

  function getChapterLevels(chapterIdx) {
    var api = getLevelsApi();
    if (!api) return [];
    var out = [];
    for (var i = 0; i < api.LEVELS.length; i++) {
      if (api.LEVELS[i].chapter === chapterIdx) out.push(api.LEVELS[i]);
    }
    return out;
  }

  function getPrevLevelInChapter(levelId) {
    var api = getLevelsApi();
    if (!api) return null;
    var lvl = api.getLevelById(levelId);
    if (!lvl) return null;
    var list = getChapterLevels(lvl.chapter);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === lvl.id) {
        return i > 0 ? list[i - 1] : null;
      }
    }
    return null;
  }

  function isLevelUnlocked(levelId) {
    var api = getLevelsApi();
    if (!api) return true;
    var lvl = api.getLevelById(levelId);
    if (!lvl) return false;
    var prev = getPrevLevelInChapter(lvl.id);
    // The first level of every chapter is always unlocked independently.
    if (!prev) return true;
    var map = state.progress.starsByLevel || {};
    if (Number(map[String(prev.id)]) > 0) return true;
    // Preserve access if this level already had stars saved previously.
    if (Number(map[String(lvl.id)]) > 0) return true;
    return false;
  }

  function getChapterClearedCount(chapterIdx) {
    var list = getChapterLevels(chapterIdx);
    var map = state.progress.starsByLevel || {};
    var count = 0;
    for (var i = 0; i < list.length; i++) {
      if (Number(map[String(list[i].id)]) > 0) count++;
    }
    return count;
  }

  function getHighestUnlockedInChapter(chapterIdx) {
    var list = getChapterLevels(chapterIdx);
    var best = list.length > 0 ? list[0].id : 1;
    for (var i = 0; i < list.length; i++) {
      if (isLevelUnlocked(list[i].id)) best = list[i].id;
    }
    return best;
  }

  function isChapterComplete(chapterIdx) {
    var api = getLevelsApi();
    if (!api) return false;
    var map = state.progress.starsByLevel || {};
    for (var i = 0; i < api.LEVELS.length; i++) {
      var lv = api.LEVELS[i];
      if (lv.chapter === chapterIdx && !(Number(map[String(lv.id)]) > 0)) {
        return false;
      }
    }
    return true;
  }

  function markCatMet(catIndex) {
    var list = state.progress.metCats;
    if (!Array.isArray(list)) {
      list = [0, 1];
      state.progress.metCats = list;
    }
    if (list.indexOf(catIndex) === -1) {
      list.push(catIndex);
      return true;
    }
    return false;
  }

  // =========================================================================
  // KuroSkill v2 Bridge (Safe try/catch + pure in-memory fallback)
  // =========================================================================

  function resolveLocaleFromRaw(raw) {
    var s = String(raw || '').toLowerCase();
    if (!s) return 'zh';
    if (s.indexOf('zh') === 0 || s.indexOf('cn') !== -1 || s.indexOf('tw') !== -1 || s.indexOf('hk') !== -1) {
      return 'zh';
    }
    return 'en';
  }

  function saveProgressSoon() {
    if (state.saveTimer !== null) return;
    state.saveTimer = setTimeout(function () {
      state.saveTimer = null;
      saveProgressNow();
    }, 350);
  }

  function saveProgressNow() {
    if (state.saveTimer !== null) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    try {
      var api = global.KuroSkill;
      if (api && api.storage && typeof api.storage.set === 'function') {
        var p = api.storage.set('progress', state.progress);
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (_e) {}
  }

  function triggerPetReact(action, minIntervalMs) {
    var now = Date.now();
    if (minIntervalMs && now - state.lastPetReactMs < minIntervalMs) return;
    state.lastPetReactMs = now;
    try {
      var api = global.KuroSkill;
      if (api && api.pet && typeof api.pet.react === 'function') {
        var r = api.pet.react(action, { durationMs: action === 'cheer' ? 2200 : 1200 });
        if (r && typeof r.catch === 'function') r.catch(function () {});
      }
    } catch (_e) {}
  }

  function syncDesktopDock() {
    try {
      var api = global.KuroSkill;
      if (!api || !api.dock || typeof api.dock.set !== 'function') return;
      var totalStars = getTotalStars();
      var metCount = Array.isArray(state.progress.metCats) ? state.progress.metCats.length : 2;
      var lvlId = state.level ? state.level.id : 1;
      var payload = {
        value: String(totalStars) + '/' + String(TOTAL_MAX_STARS),
        unit: t('dockUnit').slice(0, 10),
        badge: ('Lv.' + lvlId).slice(0, 12),
        tooltip: t('dockTip', { stars: totalStars, met: metCount }).slice(0, 96),
        accent: 'rose'
      };
      if (api.dock.supportsProgress !== false) {
        payload.progress = clamp(totalStars / TOTAL_MAX_STARS, 0, 1);
      }
      var res = api.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (_e) {}
  }

  function emitChapterBubble(chapterObj) {
    try {
      var api = global.KuroSkill;
      if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
      var res = api.bubble.show({
        icon: '🐱',
        title: t('chapterClearTitle', { chapter: chapterTitle(chapterObj) }).slice(0, 72),
        sub: t('chapterClearSub', { stars: getTotalStars() }).slice(0, 84),
        actionLabel: t('chapterClearAction').slice(0, 18),
        accent: 'amber',
        ttlMs: 9000
      });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (_e) {}
  }

  // =========================================================================
  // Layout & Staging Wing Geometry (Zero-Collision, Zero-Clip Solver)
  // =========================================================================

  function getPlantCornerRect(W, H) {
    var scale = clamp(Math.min(W / 880, H / 600), 0.62, 1.12);
    var potX = W - 36 * scale;
    var potY = H - 34 * scale;
    return {
      left: Math.round(potX - 58 * scale),
      top: Math.round(potY - 56 * scale),
      right: W,
      bottom: H
    };
  }

  function getBoardExclusionRect() {
    return {
      left: state.boardX - 10,
      right: state.boardX + state.boardW + 10,
      top: state.boardY - 10,
      bottom: state.boardY + state.boardH + 10
    };
  }

  function computeLayout() {
    var rect = dom.app.getBoundingClientRect();
    state.viewW = Math.max(320, Math.round(rect.width || global.innerWidth || 880));
    state.viewH = Math.max(320, Math.round(rect.height || global.innerHeight || 600));
    state.dpr = Math.min(2, global.devicePixelRatio || 1);

    if (mainCanvas) {
      mainCanvas.width = Math.round(state.viewW * state.dpr);
      mainCanvas.height = Math.round(state.viewH * state.dpr);
    }

    var lvl = state.level;
    if (!lvl) return;

    var W = state.viewW;
    var H = state.viewH;
    state.isPortrait = W / H < 1.08;

    var compact = H < 520 || W < 700;
    var topSafe = compact ? 54 : 66;
    var bottomSafe = compact ? 58 : 70;
    var sideSafe = compact ? 14 : 18;
    state.safeMargins = { top: topSafe, bottom: bottomSafe, side: sideSafe, compact: compact };

    var availH = Math.max(180, H - topSafe - bottomSafe);
    var availW = Math.max(260, W - sideSafe * 2);

    var U;
    if (!state.isPortrait) {
      var pieceCount = lvl.pieces.length;
      var sideCells = pieceCount >= 9 ? 3.55 : (pieceCount >= 7 ? 3.30 : (pieceCount >= 6 ? 3.10 : 3.05));
      var vPadCells = lvl.rows >= 6 ? 1.10 : (lvl.rows === 5 ? 0.96 : (lvl.rows === 4 ? 1.12 : 1.38));
      var maxUH = availH / (lvl.rows + vPadCells);
      var maxUW = availW / (lvl.cols + sideCells * 2);
      U = Math.floor(Math.min(maxUH, maxUW));
      U = clamp(U, 34, 96);

      state.cellSize = U;
      state.boardW = lvl.cols * U;
      state.boardH = lvl.rows * U;
      state.boardX = Math.round((W - state.boardW) * 0.5);

      // Nudge 6-row levels up by -8px so the bottom victory card clears bottom cats cleanly
      var boardCenterY = topSafe + availH * 0.5 - (lvl.rows >= 6 ? 8 : 0);
      state.boardY = Math.round(safeClamp(boardCenterY - state.boardH * 0.5, topSafe + 4, H - bottomSafe - state.boardH - 4));

      // Reference-faithful rug sizing (~72-78% W, ~70-76% H on Lv.1-12; modest expansion on giant grids)
      // Leaves warm honey-oak planks and corner props visibly framing the cozy bedroom!
      var isGiant = lvl.id >= 20 || lvl.cols >= 7 || lvl.rows >= 6;
      var isMid = !isGiant && (lvl.id >= 13 || lvl.cols >= 6);
      var minRugW = Math.max(state.boardW + Math.round(U * 1.15), Math.round(W * (isGiant ? 0.77 : (isMid ? 0.75 : 0.72))));
      var maxRugW = Math.round(W * (isGiant ? 0.84 : (isMid ? 0.80 : 0.78)));
      var targetRugW = Math.round(Math.max(state.boardW + U * (isGiant ? 2.4 : 3.0), W * (isGiant ? 0.80 : (isMid ? 0.77 : 0.75))));
      var rugW = Math.round(safeClamp(targetRugW, minRugW, Math.max(minRugW, maxRugW)));

      var minRugH = Math.max(state.boardH + Math.round(U * 0.72), Math.round(H * (isGiant ? 0.74 : (isMid ? 0.72 : 0.70))));
      var maxRugH = Math.round(H * (isGiant ? 0.82 : (isMid ? 0.78 : 0.76)));
      var targetRugH = Math.round(Math.max(state.boardH + U * (isGiant ? 0.90 : 1.05), H * (isGiant ? 0.77 : (isMid ? 0.74 : 0.73))));
      var rugH = Math.round(safeClamp(targetRugH, minRugH, Math.max(minRugH, maxRugH)));

      var rugX = Math.round((W - rugW) * 0.5);
      var rugCenterY = state.boardY + state.boardH * 0.5;
      var rugY = Math.round(safeClamp(rugCenterY - rugH * 0.5, 22, H - 22 - rugH));

      state.rugRect = {
        x: rugX,
        y: rugY,
        w: rugW,
        h: rugH,
        r: Math.round(clamp(U * 0.44, 22, 38))
      };
    } else {
      // Portrait / narrow layout: rug in upper 58%, staging tray in lower 42%
      var boardAreaH = availH * 0.56;
      U = Math.floor(Math.min(boardAreaH / (lvl.rows + 0.85), (availW - 20) / (lvl.cols + 1.2)));
      U = clamp(U, 30, 80);

      state.cellSize = U;
      state.boardW = lvl.cols * U;
      state.boardH = lvl.rows * U;
      state.boardX = Math.round((W - state.boardW) * 0.5);
      state.boardY = Math.round(topSafe + Math.max(10, (boardAreaH - state.boardH) * 0.5));

      var pPadX = Math.round(U * 0.62);
      var pPadY = Math.round(U * 0.42);
      state.rugRect = {
        x: Math.max(sideSafe, state.boardX - pPadX),
        y: Math.max(topSafe + 2, state.boardY - pPadY),
        w: Math.min(W - sideSafe * 2, state.boardW + pPadX * 2),
        h: state.boardH + pPadY * 2,
        r: Math.round(clamp(U * 0.38, 18, 32))
      };
    }

    computeStagingHomes(false);
    // Re-sync placed pieces to updated grid coordinates
    for (var i = 0; i < state.pieces.length; i++) {
      var pc = state.pieces[i];
      if (pc.placed) {
        var pos = gridToWorldCenter(pc.gx, pc.gy, pc.rotShape);
        pc.targetX = pos.x;
        pc.targetY = pos.y;
        pc.x = pos.x;
        pc.y = pos.y;
        pc.trailX = pos.x;
        pc.trailY = pos.y;
      } else if (state.draggingIdx !== i) {
        pc.targetX = pc.homeX;
        pc.targetY = pc.homeY;
        if (state.simTime < 0.05) {
          pc.x = pc.homeX;
          pc.y = pc.homeY;
          pc.trailX = pc.homeX;
          pc.trailY = pc.homeY;
        }
      }
    }

    bgDirty = true;
  }

  function gridToWorldCenter(gx, gy, rotShape) {
    var U = state.cellSize;
    return {
      x: state.boardX + (gx + rotShape.width * 0.5) * U,
      y: state.boardY + (gy + rotShape.height * 0.5) * U
    };
  }

  function computeStagingHomes(forceSnapAll) {
    var pieces = state.pieces;
    if (!pieces.length) return;

    var W = state.viewW;
    var H = state.viewH;
    var U = state.cellSize;
    var safe = state.safeMargins || { top: 66, bottom: 70, side: 18, compact: false };
    var topSafe = safe.top;
    var bottomSafe = safe.bottom;
    var sideSafe = safe.side;
    var usableH = Math.max(140, H - topSafe - bottomSafe);
    var boardExcl = getBoardExclusionRect();
    var plantExcl = getPlantCornerRect(W, H);

    function shapeFor(pc) {
      return pc.rotShape || pc.initShape;
    }

    function visualPadFor(scale) {
      return Math.max(4, U * scale * 0.11);
    }

    function gapFor(scale) {
      return Math.max(6, U * scale * 0.14);
    }

    function buildPieceBoxes(scale) {
      var su = U * scale;
      var pad = visualPadFor(scale);
      var out = new Array(pieces.length);
      for (var i = 0; i < pieces.length; i++) {
        var sh = shapeFor(pieces[i]);
        var pw = sh.width * su;
        var ph = sh.height * su;
        out[i] = {
          idx: i,
          pw: pw,
          ph: ph,
          bw: pw + pad * 2,
          bh: ph + pad * 2,
          pad: pad
        };
      }
      return out;
    }

    function shelvesTotalHeight(shelves, gap) {
      var h = 0;
      for (var i = 0; i < shelves.length; i++) {
        if (i > 0) h += gap;
        h += shelves[i].maxH;
      }
      return h;
    }

    function layoutWingShelves(shelves, xMin, xMax, gap, isRightWing, maxUsableH) {
      if (shelves.length === 0) return [];
      var ordered = shelves.slice();
      // Place narrowest shelf at the bottom on the right wing so it clears the monstera pot effortlessly
      if (isRightWing && ordered.length > 1) {
        var minWIdx = 0;
        for (var k = 1; k < ordered.length; k++) {
          if (ordered[k].usedW < ordered[minWIdx].usedW) minWIdx = k;
        }
        if (minWIdx !== ordered.length - 1) {
          var narrow = ordered.splice(minWIdx, 1)[0];
          ordered.push(narrow);
        }
      }

      var totalH = shelvesTotalHeight(ordered, gap);
      if (totalH > maxUsableH) return null;

      var startY = topSafe + (usableH - totalH) * 0.5;
      if (isRightWing && startY + totalH > plantExcl.top) {
        if (topSafe + totalH <= plantExcl.top) {
          startY = Math.min(startY, plantExcl.top - totalH);
        } else {
          startY = topSafe;
        }
      }

      var placed = [];
      var cursorY = startY;
      for (var r = 0; r < ordered.length; r++) {
        var sh = ordered[r];
        var rowTop = cursorY;
        var rowBot = rowTop + sh.maxH;
        var rowXMin = xMin;
        var rowXMax = xMax;

        if (isRightWing && rowBot > plantExcl.top) {
          rowXMax = Math.min(xMax, plantExcl.left - 2);
        }
        var rowAvailW = rowXMax - rowXMin;
        if (sh.usedW > rowAvailW + 0.5) return null;

        var startX = rowXMin + (rowAvailW - sh.usedW) * 0.5;
        var curX = startX;
        for (var j = 0; j < sh.items.length; j++) {
          var box = sh.items[j];
          var cx = safeClamp(curX + box.bw * 0.5, rowXMin + box.bw * 0.5, rowXMax - box.bw * 0.5);
          var cy = safeClamp(rowTop + sh.maxH * 0.5, topSafe + box.bh * 0.5, H - bottomSafe - box.bh * 0.5);
          placed.push({ idx: box.idx, x: cx, y: cy, side: isRightWing ? 'right' : 'left' });
          curX += box.bw + gap;
        }
        cursorY += sh.maxH + gap;
      }
      return placed;
    }

    function tryPackLandscape(scale, allowMultiCol, allowTopBotShelf) {
      var leftMin = sideSafe;
      var leftMax = boardExcl.left;
      var rightMin = boardExcl.right;
      var rightMax = W - sideSafe;
      var leftWingW = leftMax - leftMin;
      var rightWingW = rightMax - rightMin;
      var wingW = Math.min(leftWingW, rightWingW);
      if (wingW < 40) return null;

      var boxes = buildPieceBoxes(scale);
      var gap = gapFor(scale);
      var maxSingleW = allowMultiCol ? wingW * 0.94 : wingW * 0.90;
      for (var b = 0; b < boxes.length; b++) {
        if (boxes[b].bw > maxSingleW) return null;
      }

      // Sort pieces largest height first (tie-break width) for optimal packing balance
      var order = [];
      for (var i = 0; i < boxes.length; i++) order.push(boxes[i]);
      order.sort(function (a, b) {
        if (Math.abs(b.bh - a.bh) > 1) return b.bh - a.bh;
        if (Math.abs(b.bw - a.bw) > 1) return b.bw - a.bw;
        return a.idx - b.idx;
      });

      var topShelfItems = [];
      var botShelfItems = [];
      var wingOrder = order;

      // Optional top/bottom shelf overflow for tiny pieces on super dense or extreme viewports
      if (allowTopBotShelf) {
        var topAvailH = boardExcl.top - topSafe;
        var botAvailH = (H - bottomSafe) - boardExcl.bottom;
        var shelfSpanW = state.boardW;
        var topUsedW = 0;
        var botUsedW = 0;
        var kept = [];
        for (var ti = 0; ti < order.length; ti++) {
          var cand = order[ti];
          var putTop = cand.bh <= topAvailH && (topUsedW === 0 ? cand.bw : topUsedW + gap + cand.bw) <= shelfSpanW;
          var putBot = cand.bh <= botAvailH && (botUsedW === 0 ? cand.bw : botUsedW + gap + cand.bw) <= shelfSpanW;
          if (putTop && topShelfItems.length < 2 && cand.bh <= Math.max(topAvailH, 1)) {
            topShelfItems.push(cand);
            topUsedW = topUsedW === 0 ? cand.bw : topUsedW + gap + cand.bw;
          } else if (putBot && botShelfItems.length < 2 && cand.bh <= Math.max(botAvailH, 1)) {
            botShelfItems.push(cand);
            botUsedW = botUsedW === 0 ? cand.bw : botUsedW + gap + cand.bw;
          } else {
            kept.push(cand);
          }
        }
        wingOrder = kept;
      }

      var leftShelves = [];
      var rightShelves = [];

      function evalAddToWing(shelves, wLimit, box) {
        var curH = shelvesTotalHeight(shelves, gap);
        var bestShelfIdx = -1;
        var bestNewH = curH + (shelves.length > 0 ? gap : 0) + box.bh;

        if (allowMultiCol) {
          for (var si = 0; si < shelves.length; si++) {
            var sh = shelves[si];
            if (sh.items.length >= 2) continue;
            if (sh.usedW + gap + box.bw <= wLimit) {
              var deltaH = Math.max(0, box.bh - sh.maxH);
              var candH = curH + deltaH;
              if (candH < bestNewH - 0.5 || (Math.abs(candH - bestNewH) <= 0.5 && bestShelfIdx === -1)) {
                bestNewH = candH;
                bestShelfIdx = si;
              }
            }
          }
        }
        return { shelfIdx: bestShelfIdx, newH: bestNewH };
      }

      function applyAddToWing(shelves, decision, box) {
        if (decision.shelfIdx >= 0) {
          var sh = shelves[decision.shelfIdx];
          sh.items.push(box);
          sh.usedW += gap + box.bw;
          sh.maxH = Math.max(sh.maxH, box.bh);
        } else {
          shelves.push({ items: [box], usedW: box.bw, maxH: box.bh });
        }
      }

      var leftCount = 0;
      var rightCount = 0;
      for (var k = 0; k < wingOrder.length; k++) {
        var bx = wingOrder[k];
        var dL = evalAddToWing(leftShelves, leftWingW, bx);
        var dR = evalAddToWing(rightShelves, rightWingW, bx);

        // Slightly bias extra pieces to Left Wing because Right Wing has bottom-right plant corner
        var chooseLeft = dL.newH < dR.newH - 1 ||
          (Math.abs(dL.newH - dR.newH) <= 1 && leftCount <= rightCount);
        if (chooseLeft) {
          applyAddToWing(leftShelves, dL, bx);
          leftCount++;
        } else {
          applyAddToWing(rightShelves, dR, bx);
          rightCount++;
        }
      }

      var maxHLimit = usableH * 0.94;
      var placedL = layoutWingShelves(leftShelves, leftMin, leftMax, gap, false, maxHLimit);
      if (!placedL) return null;
      var placedR = layoutWingShelves(rightShelves, rightMin, rightMax, gap, true, maxHLimit);
      if (!placedR) return null;

      var allPlaced = placedL.concat(placedR);

      // Lay out any top/bottom shelf overflow items centered above/below board
      function pushHorizontalShelf(items, yMinBand, yMaxBand, sideTag) {
        if (!items.length) return;
        var sumW = 0;
        for (var i2 = 0; i2 < items.length; i2++) {
          if (i2 > 0) sumW += gap;
          sumW += items[i2].bw;
        }
        var sx = state.boardX + (state.boardW - sumW) * 0.5;
        var cx = sx;
        var midY = (yMinBand + yMaxBand) * 0.5;
        for (var i3 = 0; i3 < items.length; i3++) {
          var it = items[i3];
          allPlaced.push({
            idx: it.idx,
            x: safeClamp(cx + it.bw * 0.5, sideSafe + it.bw * 0.5, W - sideSafe - it.bw * 0.5),
            y: safeClamp(midY, yMinBand + it.bh * 0.5, yMaxBand - it.bh * 0.5),
            side: sideTag
          });
          cx += it.bw + gap;
        }
      }

      pushHorizontalShelf(topShelfItems, topSafe, boardExcl.top, 'top');
      pushHorizontalShelf(botShelfItems, boardExcl.bottom, H - bottomSafe, 'bottom');

      return allPlaced;
    }

    function runRelaxationPasses(scale, sideMap) {
      var su = U * scale;
      var pad = visualPadFor(scale);
      var minSep = Math.max(4, su * 0.08);
      var n = pieces.length;

      for (var pass = 0; pass < 16; pass++) {
        // 1. Pairwise 2D AABB repulsion between all pieces
        for (var i = 0; i < n; i++) {
          var a = pieces[i];
          var shA = shapeFor(a);
          var ahw = shA.width * su * 0.5 + pad + minSep * 0.5;
          var ahh = shA.height * su * 0.5 + pad + minSep * 0.5;
          for (var j = i + 1; j < n; j++) {
            var b = pieces[j];
            var shB = shapeFor(b);
            var bhw = shB.width * su * 0.5 + pad + minSep * 0.5;
            var bhh = shB.height * su * 0.5 + pad + minSep * 0.5;

            var dx = a.homeX - b.homeX;
            var dy = a.homeY - b.homeY;
            var ox = (ahw + bhw) - Math.abs(dx);
            var oy = (ahh + bhh) - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (ox < oy) {
                var sx = dx === 0 ? (i < j ? -1 : 1) : (dx < 0 ? -1 : 1);
                var pushX = ox * 0.52;
                a.homeX += sx * pushX;
                b.homeX -= sx * pushX;
              } else {
                var sy = dy === 0 ? (i < j ? -1 : 1) : (dy < 0 ? -1 : 1);
                var pushY = oy * 0.52;
                a.homeY += sy * pushY;
                b.homeY -= sy * pushY;
              }
            }
          }
        }

        // 2. Hard Board Exclusion + Plant Corner Exclusion + Viewport/HUD Safe Clamp
        for (var m = 0; m < n; m++) {
          var pc = pieces[m];
          var sh = shapeFor(pc);
          var hw = sh.width * su * 0.5 + pad;
          var hh = sh.height * su * 0.5 + pad;
          var tag = sideMap ? sideMap[m] : null;

          // Keep strictly outside puzzle grid exclusion rect [boardX-10, boardX+boardW+10] x [boardY-10, boardY+boardH+10]
          if (tag === 'left') {
            if (pc.homeX + hw > boardExcl.left) pc.homeX = boardExcl.left - hw;
          } else if (tag === 'right') {
            if (pc.homeX - hw < boardExcl.right) pc.homeX = boardExcl.right + hw;
          } else if (tag === 'top') {
            if (pc.homeY + hh > boardExcl.top) pc.homeY = boardExcl.top - hh;
          } else if (tag === 'bottom') {
            if (pc.homeY - hh < boardExcl.bottom) pc.homeY = boardExcl.bottom + hh;
          } else {
            // General 2D AABB board push-out
            var bLeft = boardExcl.left - hw;
            var bRight = boardExcl.right + hw;
            var bTop = boardExcl.top - hh;
            var bBot = boardExcl.bottom + hh;
            if (pc.homeX > bLeft && pc.homeX < bRight && pc.homeY > bTop && pc.homeY < bBot) {
              var dLeft = pc.homeX - bLeft;
              var dRight = bRight - pc.homeX;
              var dTop = pc.homeY - bTop;
              var dBot = bBot - pc.homeY;
              var minD = Math.min(dLeft, dRight, dTop, dBot);
              if (minD === dLeft) pc.homeX = bLeft;
              else if (minD === dRight) pc.homeX = bRight;
              else if (minD === dTop) pc.homeY = bTop;
              else pc.homeY = bBot;
            }
          }

          // Nudge clear of bottom-right small plant corner
          if (!state.isPortrait && pc.homeX + hw > plantExcl.left && pc.homeY + hh > plantExcl.top) {
            var moveUp = (pc.homeY + hh) - plantExcl.top;
            var moveLeft = (pc.homeX + hw) - plantExcl.left;
            if (moveLeft <= moveUp && pc.homeX - moveLeft - hw >= boardExcl.right) {
              pc.homeX = plantExcl.left - hw;
            } else if (pc.homeY - moveUp - hh >= topSafe) {
              pc.homeY = plantExcl.top - hh;
            }
          }

          // Strict viewport + HUD safe clamp (always guarding lo <= hi!)
          var minXBound = sideSafe + hw;
          var maxXBound = W - sideSafe - hw;
          if (tag === 'left') maxXBound = Math.min(maxXBound, boardExcl.left - hw);
          if (tag === 'right') minXBound = Math.max(minXBound, boardExcl.right + hw);

          var minYBound = topSafe + hh;
          var maxYBound = H - bottomSafe - hh;
          if (tag === 'top') maxYBound = Math.min(maxYBound, boardExcl.top - hh);
          if (tag === 'bottom') minYBound = Math.max(minYBound, boardExcl.bottom + hh);

          pc.homeX = safeClamp(pc.homeX, minXBound, maxXBound);
          pc.homeY = safeClamp(pc.homeY, minYBound, maxYBound);
        }
      }
    }

    if (!state.isPortrait) {
      var maxStartScale = pieces.length <= 5 ? 0.92 : (pieces.length <= 6 ? 0.88 : (pieces.length <= 8 ? 0.82 : 0.78));
      var chosenScale = 0.48;
      var chosenSlots = null;

      // Pass 1: Prefer clean airy 1-column per wing if it fits comfortably (>= 0.78)
      for (var s1 = maxStartScale; s1 >= 0.779; s1 -= 0.02) {
        var res1 = tryPackLandscape(s1, false, false);
        if (res1) {
          chosenScale = s1;
          chosenSlots = res1;
          break;
        }
      }

      // Pass 2: Seamless 1-col or 2-col shelf packing from maxStartScale down to 0.48
      if (!chosenSlots) {
        for (var s2 = maxStartScale; s2 >= 0.479; s2 -= 0.02) {
          var resSingle = tryPackLandscape(s2, false, false);
          if (resSingle) {
            chosenScale = s2;
            chosenSlots = resSingle;
            break;
          }
          var resMulti = tryPackLandscape(s2, true, false);
          if (resMulti) {
            chosenScale = s2;
            chosenSlots = resMulti;
            break;
          }
        }
      }

      // Pass 3: Fallback with top/bottom shelf slots & lower scale floor if viewport is extreme
      if (!chosenSlots) {
        for (var s3 = 0.52; s3 >= 0.34; s3 -= 0.02) {
          var resShelf = tryPackLandscape(s3, true, true);
          if (resShelf) {
            chosenScale = s3;
            chosenSlots = resShelf;
            break;
          }
        }
      }

      state.stageScale = clamp(Math.round(chosenScale * 100) / 100, 0.34, 0.94);

      var sideMap = {};
      if (chosenSlots) {
        for (var c = 0; c < chosenSlots.length; c++) {
          var slot = chosenSlots[c];
          pieces[slot.idx].homeX = slot.x;
          pieces[slot.idx].homeY = slot.y;
          sideMap[slot.idx] = slot.side;
        }
      } else {
        // Emergency deterministic placement (should never happen at normal viewports)
        for (var e = 0; e < pieces.length; e++) {
          var isL = e % 2 === 0;
          pieces[e].homeX = isL ? (sideSafe + (boardExcl.left - sideSafe) * 0.5) : (boardExcl.right + (W - sideSafe - boardExcl.right) * 0.5);
          pieces[e].homeY = topSafe + ((Math.floor(e / 2) + 0.5) / Math.ceil(pieces.length / 2)) * usableH;
          sideMap[e] = isL ? 'left' : 'right';
        }
      }

      runRelaxationPasses(state.stageScale, sideMap);

      if (forceSnapAll) {
        for (var f = 0; f < pieces.length; f++) {
          pieces[f].targetX = pieces[f].homeX;
          pieces[f].targetY = pieces[f].homeY;
        }
      }
    } else {
      // Portrait staging tray below the rug (shelf-packed with guaranteed zero overlap)
      var trayTop = Math.max(boardExcl.bottom + 6, state.rugRect.y + state.rugRect.h + 10);
      var trayBottom = H - bottomSafe;
      var trayH = Math.max(88, trayBottom - trayTop);
      var trayW = Math.max(160, W - sideSafe * 2);

      var pScale = 0.44;
      var pRows = null;

      for (var ps = 0.86; ps >= 0.36; ps -= 0.02) {
        var pBoxes = buildPieceBoxes(ps);
        var pGap = gapFor(ps);
        var rows = [];
        var curRow = { items: [], usedW: 0, maxH: 0 };
        var ok = true;
        for (var pi = 0; pi < pBoxes.length; pi++) {
          var pb = pBoxes[pi];
          if (pb.bw > trayW) { ok = false; break; }
          if (curRow.items.length > 0 && curRow.usedW + pGap + pb.bw > trayW) {
            rows.push(curRow);
            curRow = { items: [pb], usedW: pb.bw, maxH: pb.bh };
          } else {
            curRow.usedW = curRow.items.length > 0 ? (curRow.usedW + pGap + pb.bw) : pb.bw;
            curRow.items.push(pb);
            curRow.maxH = Math.max(curRow.maxH, pb.bh);
          }
        }
        if (curRow.items.length > 0) rows.push(curRow);
        if (ok && shelvesTotalHeight(rows, pGap) <= trayH * 0.96) {
          pScale = ps;
          pRows = rows;
          break;
        }
      }

      state.stageScale = clamp(Math.round(pScale * 100) / 100, 0.36, 0.86);
      var pSideMap = {};
      if (pRows) {
        var pGap2 = gapFor(state.stageScale);
        var totalTrayH = shelvesTotalHeight(pRows, pGap2);
        var cyP = trayTop + Math.max(0, (trayH - totalTrayH) * 0.5);
        for (var pr = 0; pr < pRows.length; pr++) {
          var rowObj = pRows[pr];
          var cxP = sideSafe + (trayW - rowObj.usedW) * 0.5;
          for (var pj = 0; pj < rowObj.items.length; pj++) {
            var item = rowObj.items[pj];
            var pc2 = pieces[item.idx];
            pc2.homeX = safeClamp(cxP + item.bw * 0.5, sideSafe + item.bw * 0.5, W - sideSafe - item.bw * 0.5);
            pc2.homeY = safeClamp(cyP + rowObj.maxH * 0.5, trayTop + item.bh * 0.5, trayBottom - item.bh * 0.5);
            pSideMap[item.idx] = 'bottom';
            cxP += item.bw + pGap2;
          }
          cyP += rowObj.maxH + pGap2;
        }
      } else {
        var colsCount = Math.min(pieces.length, Math.max(3, Math.ceil(pieces.length / 2)));
        var rowsCount = Math.ceil(pieces.length / colsCount);
        var slotW = trayW / colsCount;
        var slotH = trayH / Math.max(1, rowsCount);
        for (var idx2 = 0; idx2 < pieces.length; idx2++) {
          var rr = Math.floor(idx2 / colsCount);
          var cc = idx2 % colsCount;
          var rowItems = Math.min(colsCount, pieces.length - rr * colsCount);
          var rowStartX = sideSafe + (trayW - rowItems * slotW) * 0.5;
          pieces[idx2].homeX = rowStartX + (cc + 0.5) * slotW;
          pieces[idx2].homeY = trayTop + (rr + 0.5) * slotH;
          pSideMap[idx2] = 'bottom';
        }
      }

      runRelaxationPasses(state.stageScale, pSideMap);

      if (forceSnapAll) {
        for (var f2 = 0; f2 < pieces.length; f2++) {
          pieces[f2].targetX = pieces[f2].homeX;
          pieces[f2].targetY = pieces[f2].homeY;
        }
      }
    }
  }

  // =========================================================================
  // Level Loading & Board Occupancy Logic
  // =========================================================================

  function createEmptyBoardOcc(cols, rows) {
    var occ = new Array(rows);
    for (var y = 0; y < rows; y++) {
      occ[y] = new Array(cols);
      for (var x = 0; x < cols; x++) {
        occ[y][x] = -1;
      }
    }
    return occ;
  }

  function computeInteriorHoleGrid(lvl) {
    var cols = lvl.cols;
    var rows = lvl.rows;
    var visited = new Array(rows);
    var holes = new Array(rows);
    var y, x;
    for (y = 0; y < rows; y++) {
      visited[y] = new Array(cols);
      holes[y] = new Array(cols);
      for (x = 0; x < cols; x++) {
        visited[y][x] = false;
        holes[y][x] = false;
      }
    }

    // Flood-fill all '.' cells reachable from the outer border of the grid
    var queue = [];
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        var onBorder = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
        if (onBorder && (!lvl.mask[y] || lvl.mask[y][x] !== '#')) {
          visited[y][x] = true;
          queue.push([x, y]);
        }
      }
    }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      for (var d = 0; d < 4; d++) {
        var nx = cur[0] + dirs[d][0];
        var ny = cur[1] + dirs[d][1];
        if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
          if (!lvl.mask[ny] || lvl.mask[ny][nx] !== '#') {
            visited[ny][nx] = true;
            queue.push([nx, ny]);
          }
        }
      }
    }

    // Any remaining unvisited '.' cell is a true interior hole surrounded by '#'
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        if ((!lvl.mask[y] || lvl.mask[y][x] !== '#') && !visited[y][x]) {
          holes[y][x] = true;
        }
      }
    }
    return holes;
  }

  function clearAutoSolveTimers() {
    for (var i = 0; i < state.autoSolveTimers.length; i++) {
      clearTimeout(state.autoSolveTimers[i]);
    }
    state.autoSolveTimers = [];
  }

  function loadLevel(levelId, opts) {
    var api = getLevelsApi();
    if (!api) return;
    clearAutoSolveTimers();

    var sfx = getSfx();
    if (sfx) sfx.stopAll();

    var lvl = api.getLevelById(levelId);
    if ((!opts || !opts.force) && !isLevelUnlocked(lvl.id)) {
      return false;
    }
    var ch = api.CHAPTERS[lvl.chapter] || api.CHAPTERS[0];

    state.level = lvl;
    state.chapter = ch;
    state.progress.currentLevelId = lvl.id;
    state.moves = 0;
    state.hasPlacedOnce = false;
    state.cleared = false;
    state.victoryElapsed = 0;
    state.draggingIdx = -1;
    state.dragElapsed = 0;
    state.dragIdleElapsed = 0;
    state.stretchActive = false;
    state.pressPieceIdx = -1;
    state.hoveredIdx = -1;
    state.candidateSnap = null;
    state.petPieceIdx = -1;
    state.petRubDist = 0;
    state.petPurring = false;
    state.hintPieceIdx = -1;
    state.particles = [];
    state.spinArcs = [];
    state.angerSparks = [];
    state.boardOcc = createEmptyBoardOcc(lvl.cols, lvl.rows);
    state.interiorHoles = computeInteriorHoleGrid(lvl);

    // Record met cats
    var newlyMet = false;
    state.pieces = [];
    for (var i = 0; i < lvl.pieces.length; i++) {
      var spec = lvl.pieces[i];
      var cat = getCatByIndex(spec.catIndex);
      if (markCatMet(spec.catIndex)) newlyMet = true;
      var initRot = ((spec.initRot || 0) % 4 + 4) % 4;
      var rotShape = api.getRotatedShape(spec.shape, initRot);
      var voice = getVoiceFor(cat, rotShape.size);

      state.pieces.push({
        index: i,
        spec: spec,
        cat: cat,
        catIndex: spec.catIndex,
        voice: voice,
        shapeKey: spec.shape,
        prop: spec.prop || 'none',
        rot: initRot,
        rotShape: rotShape,
        initShape: rotShape,
        placed: false,
        gx: 0,
        gy: 0,
        homeX: 0,
        homeY: 0,
        prevState: null,

        // Springs
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        targetX: 0,
        targetY: 0,
        trailX: 0,
        trailY: 0,
        vTrailX: 0,
        vTrailY: 0,
        bendX: 0,
        bendY: 0,
        grabT: 0.5,
        smearAmt: 1,
        vSmear: 0,
        smearAngle: 0,
        lift: 0,
        vLift: 0,
        hoverAmt: 0,
        vHover: 0,
        scale: 1,
        spinAngle: 0,
        vSpin: 0,
        sx: 1,
        sy: 1,
        vsx: 0,
        vsy: 0,

        // Conflict & protest
        conflictAlpha: 0,
        conflictScroll: Math.random() * 40,
        protestTimer: 0,
        protestElapsed: 0,
        protestPhase: 0,
        protestRevertRot: null,
        returningFromConflict: false,
        flusterTimer: 0,
        flusterPhase: 0,

        // Living facial animation (all phase-accumulated!)
        breathPhase: Math.random() * TWO_PI,
        blinkTimer: 1.4 + Math.random() * 3.8,
        blinkElapsed: -1,
        blinkAmt: 0,
        earTimer: 2.5 + Math.random() * 5.5,
        earElapsed: -1,
        earTwitch: 0,
        gazeX: 0,
        gazeY: 0,
        meowOpen: 0,
        purrAmt: 0,
        purrDelay: 0,
        purrVibPhase: Math.random() * TWO_PI,
        zOrder: i
      });
    }

    computeLayout();

    // Cascade playful entrance pop from slightly below home positions
    for (var j = 0; j < state.pieces.length; j++) {
      var p = state.pieces[j];
      p.x = p.homeX;
      p.y = p.homeY + 18 + j * 4;
      p.targetX = p.homeX;
      p.targetY = p.homeY;
      p.trailX = p.x;
      p.trailY = p.y;
      p.sx = 0.88;
      p.sy = 1.12;
      p.scale = state.stageScale;
    }

    bgDirty = true;
    hideVictoryCard();
    updateHudDom();
    updateTipPill();
    if (newlyMet || !(opts && opts.skipSave)) {
      saveProgressSoon();
    }
    syncDesktopDock();
  }

  function rebuildBoardOcc() {
    var lvl = state.level;
    if (!lvl) return;
    state.boardOcc = createEmptyBoardOcc(lvl.cols, lvl.rows);
    for (var i = 0; i < state.pieces.length; i++) {
      var pc = state.pieces[i];
      if (!pc.placed) continue;
      var cells = pc.rotShape.cells;
      for (var c = 0; c < cells.length; c++) {
        var bx = pc.gx + cells[c][0];
        var by = pc.gy + cells[c][1];
        if (bx >= 0 && bx < lvl.cols && by >= 0 && by < lvl.rows) {
          state.boardOcc[by][bx] = i;
        }
      }
    }
  }

  function evaluatePlacement(pieceIdx, rotShape, gx, gy) {
    var lvl = state.level;
    var cells = rotShape.cells;
    var valid = true;
    var anyInsideBoard = false;
    var hitsInteriorHole = false;
    var overlapSet = {};
    var overlaps = [];
    var conflictCells = [];

    for (var i = 0; i < cells.length; i++) {
      var bx = gx + cells[i][0];
      var by = gy + cells[i][1];
      if (bx >= 0 && bx < lvl.cols && by >= 0 && by < lvl.rows) {
        anyInsideBoard = true;
        var maskCh = lvl.mask[by] ? lvl.mask[by][bx] : '.';
        if (maskCh !== '#') {
          valid = false;
          conflictCells.push([bx, by]);
          if (state.interiorHoles[by] && state.interiorHoles[by][bx]) {
            hitsInteriorHole = true;
          }
        } else {
          var occ = state.boardOcc[by][bx];
          if (occ !== -1 && occ !== pieceIdx) {
            valid = false;
            conflictCells.push([bx, by]);
            if (!overlapSet[occ]) {
              overlapSet[occ] = true;
              overlaps.push(occ);
            }
          }
        }
      } else {
        valid = false;
      }
    }

    return {
      gx: gx,
      gy: gy,
      valid: valid,
      insideBoard: anyInsideBoard,
      hitsInteriorHole: hitsInteriorHole,
      overlaps: overlaps,
      conflictCells: conflictCells
    };
  }

  function isDragConflictSnap(pc, cand) {
    if (!pc || !cand || cand.valid) return false;
    if (cand.overlaps && cand.overlaps.length > 0) return true;
    var centerInsideBoard =
      pc.targetX >= state.boardX &&
      pc.targetX <= state.boardX + state.boardW &&
      pc.targetY >= state.boardY &&
      pc.targetY <= state.boardY + state.boardH;
    return centerInsideBoard && !!cand.hitsInteriorHole;
  }

  function checkLevelComplete() {
    var lvl = state.level;
    if (!lvl || state.cleared) return false;
    for (var y = 0; y < lvl.rows; y++) {
      var row = lvl.mask[y];
      for (var x = 0; x < lvl.cols; x++) {
        if (row[x] === '#' && state.boardOcc[y][x] === -1) {
          return false;
        }
      }
    }
    triggerVictory();
    return true;
  }

  function triggerVictory() {
    state.cleared = true;
    state.victoryElapsed = 0;
    state.hintPieceIdx = -1;
    if (dom.btnHint) dom.btnHint.classList.remove('is-active');

    var par = state.level.parMoves || state.pieces.length;
    var stars = state.moves <= par + 2 ? 3 : (state.moves <= par + 6 ? 2 : 1);
    state.victoryStars = stars;

    var prevBest = Number(state.progress.starsByLevel[String(state.level.id)]) || 0;
    if (stars > prevBest) {
      state.progress.starsByLevel[String(state.level.id)] = stars;
    }

    // Stagger happy ^ ^ purr cascade across all placed cats (70ms per cat)
    var sorted = state.pieces.slice().sort(function (a, b) {
      return (a.gy * 10 + a.gx) - (b.gy * 10 + b.gx);
    });
    for (var i = 0; i < sorted.length; i++) {
      var pc = sorted[i];
      pc.purrDelay = i * 0.07;
      pc.sx = 1.09;
      pc.sy = 0.92;
      spawnCelebrationBurst(pc.x, pc.y, 6);
    }

    var sfx = getSfx();
    if (sfx) sfx.playVictory(state.pieces.length);

    triggerPetReact('cheer', 0);

    // Check first-time chapter completion for celebratory desktop bubble
    var chIdx = state.level.chapter;
    if (!state.progress.clearedChapters) state.progress.clearedChapters = {};
    if (isChapterComplete(chIdx) && !state.progress.clearedChapters[String(chIdx)]) {
      state.progress.clearedChapters[String(chIdx)] = true;
      emitChapterBubble(state.chapter);
    }

    saveProgressNow();
    syncDesktopDock();
    updateHudDom();
    showVictoryCard();
  }

  // =========================================================================
  // Particle & Juice Spawners
  // =========================================================================

  function spawnSnapPuffs(piece) {
    var U = state.cellSize;
    var ox = piece.targetX - piece.rotShape.width * U * 0.5;
    var oy = piece.targetY - piece.rotShape.height * U * 0.5;
    var cells = piece.rotShape.cells;
    var palette = ['#FFFDF7', '#FFE5EC', '#FFF0C2', '#FFD6E0'];

    for (var i = 0; i < cells.length; i++) {
      var cx = ox + (cells[i][0] + 0.5) * U;
      var cy = oy + (cells[i][1] + 0.5) * U;
      for (var k = 0; k < 3; k++) {
        var ang = Math.random() * TWO_PI;
        var spd = 28 + Math.random() * 58;
        state.particles.push({
          kind: k === 0 ? 'sparkle' : 'puff',
          x: cx + (Math.random() - 0.5) * U * 0.45,
          y: cy + (Math.random() - 0.5) * U * 0.45,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          size: k === 0 ? (5 + Math.random() * 4) : (4 + Math.random() * 6),
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25,
          color: palette[Math.floor(Math.random() * palette.length)],
          rot: Math.random() * Math.PI
        });
      }
    }
  }

  function spawnPurrHeart(x, y, withNote) {
    var colors = ['#FF7B9C', '#FFA5BC', '#FF8FA8', '#FFD166'];
    state.particles.push({
      kind: withNote ? 'note' : 'heart',
      x: x + (Math.random() - 0.5) * 34,
      y: y - 10 + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 20,
      vy: -(34 + Math.random() * 24),
      size: 8 + Math.random() * 5,
      life: 0,
      maxLife: 1.15 + Math.random() * 0.45,
      color: colors[Math.floor(Math.random() * colors.length)],
      wobblePhase: Math.random() * TWO_PI
    });

    if (Math.random() < 0.42) {
      state.particles.push({
        kind: 'purrRing',
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        size: state.cellSize * 0.35,
        life: 0,
        maxLife: 0.85,
        color: 'rgba(255, 240, 210, 0.7)'
      });
    }
  }

  function spawnCelebrationBurst(x, y, count) {
    var colors = ['#FF7B9C', '#FFD166', '#FFF8E7', '#9AD88B', '#B89CF5', '#FFA8B8'];
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * TWO_PI;
      var spd = 45 + Math.random() * 115;
      state.particles.push({
        kind: i % 3 === 0 ? 'heart' : 'sparkle',
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 6 + Math.random() * 6,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.75,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        wobblePhase: Math.random() * TWO_PI
      });
    }
  }

  function spawnSpinArcs(piece) {
    var r = Math.max(piece.rotShape.width, piece.rotShape.height) * state.cellSize * 0.46;
    for (var i = 0; i < 3; i++) {
      state.spinArcs.push({
        x: piece.x,
        y: piece.y,
        radius: r + i * 7,
        startAngle: i * (TWO_PI / 3) - 0.4,
        span: 0.75 + Math.random() * 0.35,
        life: 0,
        maxLife: 0.21
      });
    }
  }

  function spawnAngerSparkForPiece(piece) {
    var U = state.cellSize;
    var head = piece.rotShape.headCell || [0, 0];
    var ox = piece.x - piece.rotShape.width * U * 0.5;
    var oy = piece.y - piece.rotShape.height * U * 0.5;
    var hx = ox + (head[0] + 0.82) * U;
    var hy = oy + (head[1] + 0.14) * U;
    state.angerSparks.push({
      x: hx,
      y: hy,
      life: 0,
      maxLife: 0.52,
      scale: 0.7 + Math.random() * 0.25
    });
  }

  // =========================================================================
  // Piece Actions (Rotate, Drag, Drop, Conflict Revert, Hint, Reset)
  // =========================================================================

  function bringToFront(pieceIdx) {
    var maxZ = 0;
    for (var i = 0; i < state.pieces.length; i++) {
      if (state.pieces[i].zOrder > maxZ) maxZ = state.pieces[i].zOrder;
    }
    state.pieces[pieceIdx].zOrder = maxZ + 1;
  }

  function rotateDraggedPiece(pieceIdx) {
    var pc = state.pieces[pieceIdx];
    var api = getLevelsApi();
    if (!pc || !api) return;

    pc.rot = (pc.rot + 1) % 4;
    pc.rotShape = api.getRotatedShape(pc.shapeKey, pc.rot);
    pc.spinAngle -= Math.PI * 0.5;
    pc.sx = 1.07;
    pc.sy = 0.94;

    // Rotate grab offset +90 deg CW so cat pivots naturally around pointer
    var newOffX = -state.grabOffY;
    var newOffY = state.grabOffX;
    var halfW = pc.rotShape.width * state.cellSize * 0.46;
    var halfH = pc.rotShape.height * state.cellSize * 0.46;
    state.grabOffX = clamp(newOffX, -halfW, halfW);
    state.grabOffY = clamp(newOffY, -halfH, halfH);
    pc.targetX = state.pointerX - state.grabOffX;
    pc.targetY = state.pointerY - state.grabOffY;

    spawnSpinArcs(pc);
    var sfx = getSfx();
    if (sfx) sfx.playRotate(pc.voice);
    updateDragCandidate();
  }

  function rotateInPlace(pieceIdx) {
    var pc = state.pieces[pieceIdx];
    var api = getLevelsApi();
    if (!pc || !api || pc.protestTimer > 0) return;

    bringToFront(pieceIdx);
    var oldRot = pc.rot;
    var newRot = (oldRot + 1) % 4;
    var newShape = api.getRotatedShape(pc.shapeKey, newRot);

    if (!pc.placed) {
      // Unplaced cat in staging area rotates freely in-place!
      pc.rot = newRot;
      pc.rotShape = newShape;
      pc.spinAngle -= Math.PI * 0.5;
      pc.sx = 1.08;
      pc.sy = 0.93;
      pc.meowOpen = 0.55;

      // Gently keep inside viewport safe margins and outside puzzle grid
      var safe = state.safeMargins || { top: 66, bottom: 70, side: 18 };
      var U = state.cellSize * state.stageScale;
      var pad = Math.max(4, U * 0.11);
      var hw = newShape.width * U * 0.5 + pad;
      var hh = newShape.height * U * 0.5 + pad;
      var bExcl = getBoardExclusionRect();
      var hx = safeClamp(pc.homeX, safe.side + hw, state.viewW - safe.side - hw);
      var hy = safeClamp(pc.homeY, safe.top + hh, state.viewH - safe.bottom - hh);
      if (hx + hw > bExcl.left && hx - hw < bExcl.right && hy + hh > bExcl.top && hy - hh < bExcl.bottom) {
        if (hx < state.boardX + state.boardW * 0.5) hx = safeClamp(bExcl.left - hw, safe.side + hw, state.viewW - safe.side - hw);
        else hx = safeClamp(bExcl.right + hw, safe.side + hw, state.viewW - safe.side - hw);
      }
      pc.homeX = hx;
      pc.homeY = hy;
      pc.targetX = pc.homeX;
      pc.targetY = pc.homeY;

      spawnSpinArcs(pc);
      var sfx = getSfx();
      if (sfx) sfx.playRotate(pc.voice);
      return;
    }

    // Placed cat on board: try rotating cleanly around same center
    var prevGx = pc.gx;
    var prevGy = pc.gy;
    var oldCenterGx = prevGx + pc.rotShape.width * 0.5;
    var oldCenterGy = prevGy + pc.rotShape.height * 0.5;

    // Temporarily vacate current cells to test rotated placement
    pc.placed = false;
    rebuildBoardOcc();

    var baseGx = Math.round(oldCenterGx - newShape.width * 0.5);
    var baseGy = Math.round(oldCenterGy - newShape.height * 0.5);
    var offsets = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
    var chosen = null;

    for (var k = 0; k < offsets.length; k++) {
      var candGx = baseGx + offsets[k][0];
      var candGy = baseGy + offsets[k][1];
      var newCenterGx = candGx + newShape.width * 0.5;
      var newCenterGy = candGy + newShape.height * 0.5;
      if (Math.hypot(newCenterGx - oldCenterGx, newCenterGy - oldCenterGy) > 0.85 && k > 0) {
        continue;
      }
      var res = evaluatePlacement(pieceIdx, newShape, candGx, candGy);
      if (res.valid) {
        chosen = res;
        break;
      }
    }

    if (chosen) {
      pc.rot = newRot;
      pc.rotShape = newShape;
      pc.gx = chosen.gx;
      pc.gy = chosen.gy;
      pc.placed = true;
      rebuildBoardOcc();

      var center = gridToWorldCenter(pc.gx, pc.gy, pc.rotShape);
      pc.targetX = center.x;
      pc.targetY = center.y;
      pc.spinAngle -= Math.PI * 0.5;
      pc.sx = 1.11;
      pc.sy = 0.90;
      state.moves++;
      updateHudDom();

      spawnSpinArcs(pc);
      spawnSnapPuffs(pc);
      var sfx2 = getSfx();
      if (sfx2) sfx2.playRotate(pc.voice);
      checkLevelComplete();
    } else {
      // Conflict! Show reference red-stripe protest + neighbor fluster, then spring back!
      var testRes = evaluatePlacement(pieceIdx, newShape, baseGx, baseGy);
      pc.prevState = {
        placed: true,
        gx: prevGx,
        gy: prevGy,
        rot: oldRot
      };
      pc.rot = newRot;
      pc.rotShape = newShape;
      pc.spinAngle -= Math.PI * 0.5;
      pc.conflictAlpha = 1.0;
      pc.protestTimer = 0.34;
      pc.protestElapsed = 0;
      pc.protestPhase = 0;
      pc.protestRevertRot = oldRot;
      pc.meowOpen = 1.0;

      var attemptPos = gridToWorldCenter(baseGx, baseGy, newShape);
      pc.targetX = attemptPos.x;
      pc.targetY = attemptPos.y;

      spawnSpinArcs(pc);
      // Do NOT spawn extra anger spark on pc itself (cats.js already draws head-locked anger mark);
      // only spawn anger sparks on overlapped neighbor cat(s)!
      for (var o = 0; o < testRes.overlaps.length; o++) {
        var neighbor = state.pieces[testRes.overlaps[o]];
        if (neighbor) {
          neighbor.flusterTimer = 0.48;
          neighbor.flusterPhase = 0;
          spawnAngerSparkForPiece(neighbor);
        }
      }

      var sfx3 = getSfx();
      if (sfx3) sfx3.playConflict(pc.voice);
    }
  }

  function computeGrabT(pc, pointerX, pointerY) {
    if (!pc || !pc.rotShape) return 0.5;
    var spine = pc.rotShape.spineOrder && pc.rotShape.spineOrder.length
      ? pc.rotShape.spineOrder
      : (pc.rotShape.cells || [[0, 0]]);
    var N = spine.length;
    if (N <= 1) return 0.5;

    var U = state.cellSize;
    var sc = pc.placed ? 1.0 : Math.max(0.4, pc.scale);
    var lx = (pointerX - pc.x) / sc;
    var ly = (pointerY - (pc.y - pc.lift * 6)) / sc;
    if (Math.abs(pc.spinAngle) > 0.01) {
      var ca = Math.cos(-pc.spinAngle);
      var sa = Math.sin(-pc.spinAngle);
      var rx = lx * ca - ly * sa;
      var ry = lx * sa + ly * ca;
      lx = rx;
      ly = ry;
    }

    var halfCols = (pc.rotShape.width - 1) * 0.5;
    var halfRows = (pc.rotShape.height - 1) * 0.5;
    var bestDistSq = Infinity;
    var bestT = 0.5;

    for (var i = 0; i < N - 1; i++) {
      var ax = (spine[i][0] - halfCols) * U;
      var ay = (spine[i][1] - halfRows) * U;
      var bx = (spine[i + 1][0] - halfCols) * U;
      var by = (spine[i + 1][1] - halfRows) * U;
      var vx = bx - ax;
      var vy = by - ay;
      var lenSq = vx * vx + vy * vy;
      var u = lenSq > 0.001 ? clamp(((lx - ax) * vx + (ly - ay) * vy) / lenSq, 0, 1) : 0;
      var px = ax + vx * u;
      var py = ay + vy * u;
      var dSq = (lx - px) * (lx - px) + (ly - py) * (ly - py);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = (i + u) / (N - 1);
      }
    }
    return clamp(bestT, 0.08, 0.92);
  }

  function startDraggingPiece(pieceIdx, pointerX, pointerY) {
    var pc = state.pieces[pieceIdx];
    if (!pc || pc.protestTimer > 0) return;

    stopActivePetting();
    bringToFront(pieceIdx);

    // Compute normalized grabT along rotShape.spineOrder before changing placed state
    pc.grabT = computeGrabT(pc, pointerX, pointerY);

    pc.prevState = {
      placed: pc.placed,
      gx: pc.gx,
      gy: pc.gy,
      rot: pc.rot,
      homeX: pc.homeX,
      homeY: pc.homeY
    };

    if (pc.placed) {
      pc.placed = false;
      rebuildBoardOcc();
    }

    // Never teleport! Preserve exact grab offset from current center
    state.grabOffX = clamp(pointerX - pc.x, -pc.rotShape.width * state.cellSize * 0.48, pc.rotShape.width * state.cellSize * 0.48);
    state.grabOffY = clamp(pointerY - pc.y, -pc.rotShape.height * state.cellSize * 0.48, pc.rotShape.height * state.cellSize * 0.48);
    state.draggingIdx = pieceIdx;
    state.dragElapsed = 0;
    state.dragIdleElapsed = 0;
    state.stretchActive = false;

    pc.targetX = pointerX - state.grabOffX;
    pc.targetY = pointerY - state.grabOffY;
    pc.returningFromConflict = false;
    pc.vsx -= 1.1;
    pc.vsy += 1.3;
    pc.meowOpen = 0.95;

    var sfx = getSfx();
    if (sfx) sfx.playPickup(pc.voice);

    if (mainCanvas) {
      mainCanvas.classList.add('is-dragging');
      mainCanvas.classList.remove('is-hovering', 'is-petting');
    }

    updateDragCandidate();
    updateTipPill();
  }

  function updateDragCandidate() {
    if (state.draggingIdx < 0) {
      state.candidateSnap = null;
      return;
    }
    var pc = state.pieces[state.draggingIdx];
    var U = state.cellSize;
    var gx = Math.round((pc.targetX - state.boardX) / U - pc.rotShape.width * 0.5);
    var gy = Math.round((pc.targetY - state.boardY) / U - pc.rotShape.height * 0.5);

    var res = evaluatePlacement(state.draggingIdx, pc.rotShape, gx, gy);

    // Check if center is reasonably near board to treat as an attempted board drop
    var margin = U * 0.42;
    var nearBoard =
      pc.targetX >= state.boardX - margin &&
      pc.targetX <= state.boardX + state.boardW + margin &&
      pc.targetY >= state.boardY - margin &&
      pc.targetY <= state.boardY + state.boardH + margin;

    if (!res.insideBoard && !nearBoard) {
      state.candidateSnap = null;
      return;
    }

    state.candidateSnap = res;

    // Trigger subtle fluster reaction on currently overlapped neighbors
    if (!res.valid && res.overlaps.length > 0) {
      for (var i = 0; i < res.overlaps.length; i++) {
        var nb = state.pieces[res.overlaps[i]];
        if (nb && nb.flusterTimer < 0.14) {
          nb.flusterTimer = 0.22;
        }
      }
    }
  }

  function finishDraggingPiece() {
    var idx = state.draggingIdx;
    if (idx < 0) return;

    var pc = state.pieces[idx];
    var cand = state.candidateSnap;
    state.draggingIdx = -1;
    state.candidateSnap = null;

    var sfx = getSfx();
    if (state.stretchActive && sfx) {
      sfx.stopStretchMeow(85);
    }
    state.stretchActive = false;
    state.dragIdleElapsed = 0;

    if (mainCanvas) {
      mainCanvas.classList.remove('is-dragging');
    }

    if (cand && cand.valid) {
      // Valid Magnetic Snap-In!
      var prev = pc.prevState;
      var changed = !prev || !prev.placed || prev.gx !== cand.gx || prev.gy !== cand.gy || prev.rot !== pc.rot;

      pc.placed = true;
      pc.gx = cand.gx;
      pc.gy = cand.gy;
      pc.conflictAlpha = 0;
      rebuildBoardOcc();

      var pos = gridToWorldCenter(pc.gx, pc.gy, pc.rotShape);
      pc.targetX = pos.x;
      pc.targetY = pos.y;
      pc.sx = 1.13;
      pc.sy = 0.88;
      pc.meowOpen = 0.45;

      if (changed) {
        state.moves++;
      }
      state.hasPlacedOnce = true;

      if (state.hintPieceIdx === idx && pc.gx === pc.spec.solX && pc.gy === pc.spec.solY && pc.rot === pc.spec.solRot) {
        state.hintPieceIdx = -1;
        if (dom.btnHint) dom.btnHint.classList.remove('is-active');
      }

      var placedCount = 0;
      for (var p = 0; p < state.pieces.length; p++) {
        if (state.pieces[p].placed) placedCount++;
      }

      spawnSnapPuffs(pc);
      if (sfx) sfx.playSnapValid(placedCount - 1, pc.voice);
      triggerPetReact('knead', 1800);
      updateHudDom();
      updateTipPill();
      checkLevelComplete();
    } else if (cand && cand.insideBoard) {
      // Invalid Overlap or Partial Off-Rug -> Protest Wiggle then Elastic Return!
      pc.conflictAlpha = 1.0;
      pc.protestTimer = 0.30;
      pc.protestElapsed = 0;
      pc.protestPhase = 0;
      pc.protestRevertRot = null;
      pc.meowOpen = 1.0;

      var dropSpot = gridToWorldCenter(cand.gx, cand.gy, pc.rotShape);
      pc.targetX = lerp(pc.x, dropSpot.x, 0.45);
      pc.targetY = lerp(pc.y, dropSpot.y, 0.45);

      // Do NOT spawn extra anger spark on pc itself (cats.js already draws head-locked anger mark);
      // only spawn anger sparks on overlapped neighbor cat(s)!
      for (var o = 0; o < cand.overlaps.length; o++) {
        var nb = state.pieces[cand.overlaps[o]];
        if (nb) {
          nb.flusterTimer = 0.48;
          nb.flusterPhase = 0;
          spawnAngerSparkForPiece(nb);
        }
      }

      if (sfx) sfx.playConflict(pc.voice);
    } else {
      // Dropped outside the rug in the cozy staging area
      pc.placed = false;
      pc.conflictAlpha = 0;
      var safe2 = state.safeMargins || { top: 66, bottom: 70, side: 18 };
      var U = state.cellSize * state.stageScale;
      var pad2 = Math.max(4, U * 0.11);
      var hw = pc.rotShape.width * U * 0.5 + pad2;
      var hh = pc.rotShape.height * U * 0.5 + pad2;
      var bExcl2 = getBoardExclusionRect();
      var parkX = safeClamp(pc.targetX, safe2.side + hw, state.viewW - safe2.side - hw);
      var parkY = safeClamp(pc.targetY, safe2.top + hh, state.viewH - safe2.bottom - hh);

      // Gentle 2D AABB anti-pileup + board-exclusion nudge against other staged cats
      for (var iter = 0; iter < 6; iter++) {
        for (var j = 0; j < state.pieces.length; j++) {
          if (j === idx || state.pieces[j].placed) continue;
          var other = state.pieces[j];
          var ohw = other.rotShape.width * U * 0.5 + pad2 + 3;
          var ohh = other.rotShape.height * U * 0.5 + pad2 + 3;
          var dx = parkX - other.homeX;
          var dy = parkY - other.homeY;
          var ox = (hw + ohw) - Math.abs(dx);
          var oy = (hh + ohh) - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) parkX += (dx < 0 ? -1 : 1) * ox * 0.65;
            else parkY += (dy < 0 ? -1 : 1) * oy * 0.65;
          }
        }
        // Keep clear of puzzle board rect
        if (parkX + hw > bExcl2.left && parkX - hw < bExcl2.right && parkY + hh > bExcl2.top && parkY - hh < bExcl2.bottom) {
          var dL = parkX - (bExcl2.left - hw);
          var dR = (bExcl2.right + hw) - parkX;
          var dT = parkY - (bExcl2.top - hh);
          var dB = (bExcl2.bottom + hh) - parkY;
          var mD = Math.min(dL, dR, dT, dB);
          if (mD === dL) parkX = bExcl2.left - hw;
          else if (mD === dR) parkX = bExcl2.right + hw;
          else if (mD === dT) parkY = bExcl2.top - hh;
          else parkY = bExcl2.bottom + hh;
        }
        parkX = safeClamp(parkX, safe2.side + hw, state.viewW - safe2.side - hw);
        parkY = safeClamp(parkY, safe2.top + hh, state.viewH - safe2.bottom - hh);
      }

      pc.homeX = parkX;
      pc.homeY = parkY;
      pc.targetX = parkX;
      pc.targetY = parkY;
      pc.sx = 1.08;
      pc.sy = 0.93;
      if (sfx) sfx.playReturnPlop();
    }
  }

  function releaseConflictBackHome(pc) {
    var api = getLevelsApi();
    var prev = pc.prevState;
    pc.returningFromConflict = true;

    if (prev && prev.placed) {
      if (pc.protestRevertRot !== null && api) {
        pc.rot = pc.protestRevertRot;
        pc.rotShape = api.getRotatedShape(pc.shapeKey, pc.rot);
        pc.spinAngle += Math.PI * 0.5;
      } else if (prev.rot !== pc.rot && api) {
        pc.rot = prev.rot;
        pc.rotShape = api.getRotatedShape(pc.shapeKey, pc.rot);
      }
      // Verify old slot is still free (should always be)
      var verify = evaluatePlacement(pc.index, pc.rotShape, prev.gx, prev.gy);
      if (verify.valid) {
        pc.placed = true;
        pc.gx = prev.gx;
        pc.gy = prev.gy;
        rebuildBoardOcc();
        var pos = gridToWorldCenter(pc.gx, pc.gy, pc.rotShape);
        pc.targetX = pos.x;
        pc.targetY = pos.y;
      } else {
        pc.placed = false;
        pc.targetX = pc.homeX;
        pc.targetY = pc.homeY;
      }
    } else {
      pc.placed = false;
      pc.targetX = pc.homeX;
      pc.targetY = pc.homeY;
    }

    pc.protestRevertRot = null;
  }

  function activateHint() {
    if (state.cleared || !state.level) return;
    // Find first piece not yet at its exact solution (or any unplaced piece first)
    var candidate = -1;
    for (var i = 0; i < state.pieces.length; i++) {
      var p = state.pieces[i];
      if (!p.placed) {
        candidate = i;
        break;
      }
    }
    if (candidate === -1) {
      for (var j = 0; j < state.pieces.length; j++) {
        var p2 = state.pieces[j];
        if (p2.gx !== p2.spec.solX || p2.gy !== p2.spec.solY || p2.rot !== p2.spec.solRot) {
          candidate = j;
          break;
        }
      }
    }
    if (candidate === -1) return;

    state.hintPieceIdx = candidate;
    state.hintPhase = 0;
    var pc = state.pieces[candidate];
    bringToFront(candidate);
    pc.sx = 1.12;
    pc.sy = 0.89;
    pc.meowOpen = 0.6;
    spawnSnapPuffs(pc);

    if (dom.btnHint) dom.btnHint.classList.add('is-active');
    var sfx = getSfx();
    if (sfx) sfx.playHintSparkle();
    updateTipPill();
  }

  function resetCurrentLevel() {
    if (!state.level) return;
    var sfx = getSfx();
    if (sfx) sfx.playUiClick();
    loadLevel(state.level.id, { skipSave: true });
  }

  function stopActivePetting() {
    if (state.petPurring) {
      state.petPurring = false;
      var sfx = getSfx();
      if (sfx && !state.cleared) sfx.stopPurr(260);
    }
    state.petPieceIdx = -1;
    state.petRubDist = 0;
  }

  // =========================================================================
  // Exact Polyomino Hit Testing
  // =========================================================================

  function hitTestPieces(px, py) {
    var U = state.cellSize;
    var sorted = state.pieces.slice().sort(function (a, b) {
      return b.zOrder - a.zOrder;
    });

    for (var i = 0; i < sorted.length; i++) {
      var pc = sorted[i];
      if (pc.protestTimer > 0) continue;
      var sc = pc.placed ? 1.0 : pc.scale;
      var dx = (px - pc.x) / Math.max(0.4, sc);
      var dy = (py - (pc.y - pc.lift * 6)) / Math.max(0.4, sc);

      // Inverse spinAngle if currently mid-spin
      if (Math.abs(pc.spinAngle) > 0.01) {
        var ca = Math.cos(-pc.spinAngle);
        var sa = Math.sin(-pc.spinAngle);
        var rx = dx * ca - dy * sa;
        var ry = dx * sa + dy * ca;
        dx = rx;
        dy = ry;
      }

      var halfW = pc.rotShape.width * U * 0.5;
      var halfH = pc.rotShape.height * U * 0.5;
      var lx = dx + halfW;
      var ly = dy + halfH;
      var pad = U * 0.11;

      if (lx < -pad || ly < -pad || lx > halfW * 2 + pad || ly > halfH * 2 + pad) {
        continue;
      }

      var cells = pc.rotShape.cells;
      for (var c = 0; c < cells.length; c++) {
        var cx = cells[c][0] * U;
        var cy = cells[c][1] * U;
        if (lx >= cx - pad && lx <= cx + U + pad && ly >= cy - pad && ly <= cy + U + pad) {
          return pc.index;
        }
      }
    }
    return -1;
  }

  // =========================================================================
  // Pointer, Wheel & Keyboard Event Handling
  // =========================================================================

  function canvasPointFromEvent(e) {
    var rect = mainCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function onPointerDown(e) {
    if (state.modalOpen) return;
    var sfx = getSfx();
    if (sfx) sfx.unlock();

    var pt = canvasPointFromEvent(e);
    state.pointerX = pt.x;
    state.pointerY = pt.y;
    state.pointerType = e.pointerType || 'mouse';

    // Right-click rotates dragged cat or hovered cat in-place
    if (e.button === 2) {
      e.preventDefault();
      if (state.draggingIdx >= 0) {
        rotateDraggedPiece(state.draggingIdx);
      } else {
        var hitR = hitTestPieces(pt.x, pt.y);
        if (hitR >= 0) rotateInPlace(hitR);
      }
      return;
    }

    if (e.button !== 0) return;

    var hit = hitTestPieces(pt.x, pt.y);
    if (hit < 0) return;

    state.pointerDown = true;
    state.pointerId = e.pointerId;
    state.pressPieceIdx = hit;
    state.pressStartX = pt.x;
    state.pressStartY = pt.y;
    state.pressStartTime = performance.now();
    state.hoveredIdx = hit;

    try {
      mainCanvas.setPointerCapture(e.pointerId);
    } catch (_e) {}

    // Subtle press anticipation squash
    var pc = state.pieces[hit];
    if (pc) {
      pc.sx = 1.05;
      pc.sy = 0.96;
    }
  }

  function onPointerMove(e) {
    if (state.modalOpen) return;
    var pt = canvasPointFromEvent(e);
    var moveDist = Math.hypot(pt.x - state.pointerX, pt.y - state.pointerY);
    state.pointerX = pt.x;
    state.pointerY = pt.y;

    // Check promotion from click-hold to active drag
    if (state.pointerDown && state.draggingIdx < 0 && state.pressPieceIdx >= 0) {
      var travel = Math.hypot(pt.x - state.pressStartX, pt.y - state.pressStartY);
      if (travel > 7) {
        startDraggingPiece(state.pressPieceIdx, pt.x, pt.y);
      }
    }

    if (state.draggingIdx >= 0) {
      var pc = state.pieces[state.draggingIdx];
      if (moveDist > 1.5) {
        state.dragIdleElapsed = 0;
      }
      pc.targetX = pt.x - state.grabOffX;
      pc.targetY = pt.y - state.grabOffY;
      updateDragCandidate();
      return;
    }

    // Hover & Belly-Petting detection
    var hit = hitTestPieces(pt.x, pt.y);
    if (hit !== state.hoveredIdx) {
      var prevHover = state.hoveredIdx;
      state.hoveredIdx = hit;

      if (hit >= 0 && hit !== prevHover) {
        var hPc = state.pieces[hit];
        var pitch = 0.88 + (hPc.catIndex % 5) * 0.06;
        var sfx = getSfx();
        if (sfx) sfx.playHover(pitch);
      }

      if (hit !== state.petPieceIdx) {
        stopActivePetting();
      }

      if (mainCanvas) {
        mainCanvas.classList.toggle('is-hovering', hit >= 0);
        mainCanvas.classList.remove('is-petting');
      }
      updateTipPill();
    }

    // Belly petting on placed cats (or any cat during victory!)
    if (hit >= 0 && !state.pointerDown) {
      var targetPc = state.pieces[hit];
      if (targetPc && (targetPc.placed || state.cleared)) {
        if (moveDist > 0.6 && moveDist < 65) {
          state.petRubDist += moveDist;
          state.petLastMoveTime = state.simTime;
          if (state.petRubDist > 36) {
            if (state.petPieceIdx !== hit || !state.petPurring) {
              state.petPieceIdx = hit;
              state.petPurring = true;
              var sfx2 = getSfx();
              if (sfx2 && !state.cleared) {
                sfx2.startPurr(0.65, 1);
              }
              if (mainCanvas) mainCanvas.classList.add('is-petting');
              updateTipPill();
            }
          }
        }
      }
    }
  }

  function onPointerUp(e) {
    if (!state.pointerDown && state.draggingIdx < 0) return;
    if (state.pointerId !== null && e.pointerId !== state.pointerId) return;

    try {
      if (mainCanvas.hasPointerCapture(e.pointerId)) {
        mainCanvas.releasePointerCapture(e.pointerId);
      }
    } catch (_e) {}

    var pt = canvasPointFromEvent(e);
    state.pointerX = pt.x;
    state.pointerY = pt.y;

    if (state.draggingIdx >= 0) {
      finishDraggingPiece();
    } else if (state.pressPieceIdx >= 0) {
      var travel = Math.hypot(pt.x - state.pressStartX, pt.y - state.pressStartY);
      var elapsed = performance.now() - state.pressStartTime;
      if (travel <= 7 && elapsed < 250) {
        rotateInPlace(state.pressPieceIdx);
      }
    }

    state.pointerDown = false;
    state.pointerId = null;
    state.pressPieceIdx = -1;
    updateTipPill();
  }

  function onPointerLeave() {
    if (state.draggingIdx < 0) {
      state.hoveredIdx = -1;
      stopActivePetting();
      if (mainCanvas) mainCanvas.classList.remove('is-hovering', 'is-petting');
      updateTipPill();
    }
  }

  function onWheel(e) {
    if (state.modalOpen) return;
    var now = performance.now();
    if (now - state.lastWheelRotateMs < 95) return;

    if (state.draggingIdx >= 0) {
      e.preventDefault();
      state.lastWheelRotateMs = now;
      rotateDraggedPiece(state.draggingIdx);
    } else if (state.hoveredIdx >= 0) {
      e.preventDefault();
      state.lastWheelRotateMs = now;
      rotateInPlace(state.hoveredIdx);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && state.modalOpen) {
      closeModals();
      return;
    }
    if (state.modalOpen) return;

    var code = e.code || e.key;
    if (code === 'KeyR' || code === 'Space' || e.key === 'r' || e.key === 'R' || e.key === ' ') {
      if (state.draggingIdx >= 0) {
        e.preventDefault();
        rotateDraggedPiece(state.draggingIdx);
      } else if (state.hoveredIdx >= 0) {
        e.preventDefault();
        rotateInPlace(state.hoveredIdx);
      }
    } else if (code === 'KeyH' || e.key === 'h' || e.key === 'H') {
      activateHint();
    } else if (code === 'KeyM' || e.key === 'm' || e.key === 'M') {
      toggleMute();
    }
  }

  // =========================================================================
  // Physics Simulation (Sub-stepped Disney Springs + Phase-Accumulated Motion)
  // =========================================================================

  function stepSimulation(rawDt) {
    var dt = clamp(rawDt, 0.001, MAX_DT);
    state.simTime += dt;

    // Phase-accumulated ambient motion (NEVER elapsed * dynamicFreq!)
    state.plantPhase = (state.plantPhase + dt * 0.35 * TWO_PI) % TWO_PI;
    state.sunShimmerPhase = (state.sunShimmerPhase + dt * 0.12 * TWO_PI) % TWO_PI;
    if (state.hintPieceIdx >= 0) {
      state.hintPhase = (state.hintPhase + dt * 1.4 * TWO_PI) % TWO_PI;
    }
    if (state.cleared) {
      state.victoryElapsed += dt;
    }

    // Hold-to-drag promotion if user holds still > 220ms
    if (state.pointerDown && state.draggingIdx < 0 && state.pressPieceIdx >= 0) {
      if (performance.now() - state.pressStartTime > 220) {
        startDraggingPiece(state.pressPieceIdx, state.pointerX, state.pointerY);
      }
    }

    // Stop petting purr gracefully after pointer rests idle > 0.9s
    if (state.petPurring && !state.cleared) {
      if (state.simTime - state.petLastMoveTime > 0.92) {
        stopActivePetting();
        if (mainCanvas) mainCanvas.classList.remove('is-petting');
        updateTipPill();
      } else {
        state.petHeartAccum += dt;
        if (state.petHeartAccum >= 0.28 && state.petPieceIdx >= 0) {
          state.petHeartAccum = 0;
          var petPc = state.pieces[state.petPieceIdx];
          if (petPc) spawnPurrHeart(petPc.x, petPc.y, Math.random() < 0.28);
        }
      }
    }

    // Victory ambient hearts rising periodically from purring cats
    if (state.cleared && state.pieces.length > 0 && state.victoryElapsed < 14) {
      state.petHeartAccum += dt;
      if (state.petHeartAccum >= 0.36) {
        state.petHeartAccum = 0;
        var randPc = state.pieces[Math.floor(Math.random() * state.pieces.length)];
        if (randPc) spawnPurrHeart(randPc.x, randPc.y, Math.random() < 0.35);
      }
    }

    // Sub-step springs for butter-smooth stability across 60Hz/120Hz/144Hz
    var steps = Math.max(1, Math.ceil(dt / SUBSTEP_DT));
    var h = dt / steps;

    for (var i = 0; i < state.pieces.length; i++) {
      var pc = state.pieces[i];
      var isDragging = state.draggingIdx === i;
      var isHovered = state.hoveredIdx === i && state.draggingIdx < 0;
      var isConflictDrag = isDragging && isDragConflictSnap(pc, state.candidateSnap);
      var isProtesting = pc.protestTimer > 0;
      var isPetted = (state.petPurring && state.petPieceIdx === i) || (state.cleared && state.victoryElapsed >= pc.purrDelay);

      // Update protest countdown
      if (isProtesting) {
        pc.protestTimer -= dt;
        pc.protestElapsed += dt;
        pc.protestPhase = (pc.protestPhase + dt * 13 * TWO_PI) % TWO_PI;
        if (pc.protestTimer <= 0) {
          pc.protestTimer = 0;
          releaseConflictBackHome(pc);
        }
      }

      // Update overlapped neighbor fluster countdown
      if (pc.flusterTimer > 0) {
        pc.flusterTimer = Math.max(0, pc.flusterTimer - dt);
        pc.flusterPhase = (pc.flusterPhase + dt * 18 * TWO_PI) % TWO_PI;
      }

      // Smooth targets
      var targetLift = isDragging ? 1.0 : 0.0;
      var targetHover = (isHovered || isDragging) ? 1.0 : 0.0;
      var targetScale = pc.placed || isDragging || isProtesting ? 1.0 : state.stageScale;
      var targetConflict = (isConflictDrag || isProtesting) ? 1.0 : 0.0;
      var targetPurr = isPetted ? 1.0 : 0.0;

      // Position spring stiffness per state
      var posK = isDragging ? 520 : (pc.returningFromConflict ? 320 : (pc.placed ? 460 : 250));
      var posC = isDragging ? 34 : (pc.returningFromConflict ? 24 : (pc.placed ? 30 : 24));

      for (var s = 0; s < steps; s++) {
        var rx = stepSpring(pc.x, pc.vx, pc.targetX, posK, posC, h);
        pc.x = rx[0];
        pc.vx = rx[1];

        var ry = stepSpring(pc.y, pc.vy, pc.targetY, posK, posC, h);
        pc.y = ry[0];
        pc.vy = ry[1];

        // Secondary elastic trailing point for buttery rubber-hose C-curve & S-whip spine bend!
        var tx = stepSpring(pc.trailX, pc.vTrailX, pc.x, 125, 11, h);
        pc.trailX = tx[0];
        pc.vTrailX = tx[1];

        var ty = stepSpring(pc.trailY, pc.vTrailY, pc.y, 125, 11, h);
        pc.trailY = ty[0];
        pc.vTrailY = ty[1];

        // Pickup lift spring (k=420, c=24)
        var rl = stepSpring(pc.lift, pc.vLift, targetLift, 420, 24, h);
        pc.lift = rl[0];
        pc.vLift = rl[1];

        // Hover outline & micro-lift spring
        var rh = stepSpring(pc.hoverAmt, pc.vHover, targetHover, 360, 26, h);
        pc.hoverAmt = rh[0];
        pc.vHover = rh[1];

        // 90 deg CW overshoot spin spring (k=340, c=21 -> ~165ms, +8 deg overshoot)
        var rs = stepSpring(pc.spinAngle, pc.vSpin, 0, 340, 21, h);
        pc.spinAngle = rs[0];
        pc.vSpin = rs[1];

        // Plush pillow squash & stretch spring (k=360, c=18)
        var rsx = stepSpring(pc.sx, pc.vsx, 1.0, 360, 18, h);
        pc.sx = rsx[0];
        pc.vsx = rsx[1];

        var rsy = stepSpring(pc.sy, pc.vsy, 1.0, 360, 18, h);
        pc.sy = rsy[0];
        pc.vsy = rsy[1];

        // Velocity smear spring
        var spd = Math.hypot(pc.vx, pc.vy);
        var wantSmear = (isDragging || pc.returningFromConflict) ? (1 + clamp(spd / 2600, 0, 0.18)) : 1.0;
        var rsm = stepSpring(pc.smearAmt, pc.vSmear, wantSmear, 280, 22, h);
        pc.smearAmt = rsm[0];
        pc.vSmear = rsm[1];
      }

      pc.scale = lerp(pc.scale, targetScale, clamp(dt * 14, 0, 1));
      pc.conflictAlpha = lerp(pc.conflictAlpha, targetConflict, clamp(dt * 18, 0, 1));
      if (pc.conflictAlpha > 0.01) {
        pc.conflictScroll = (pc.conflictScroll + dt * 36) % 10000;
      }
      pc.purrAmt = lerp(pc.purrAmt, targetPurr, clamp(dt * 7, 0, 1));
      pc.meowOpen = Math.max(0, pc.meowOpen - dt * 2.4);

      // Compute elastic rubber-hose spine bend in pixels (cats.js applies bendX/bendY in px!)
      var lagX = pc.trailX - pc.x;
      var lagY = pc.trailY - pc.y;
      if (Math.abs(pc.spinAngle) > 0.01) {
        var cs = Math.cos(-pc.spinAngle);
        var sn = Math.sin(-pc.spinAngle);
        var rlx = lagX * cs - lagY * sn;
        var rly = lagX * sn + lagY * cs;
        lagX = rlx;
        lagY = rly;
      }
      var maxBendPx = Math.max(30, state.cellSize * 0.68);
      pc.bendX = clamp(lagX * 1.35, -maxBendPx, maxBendPx);
      pc.bendY = clamp(lagY * 1.35, -maxBendPx, maxBendPx);

      var speedNow = Math.hypot(pc.vx, pc.vy);
      if (speedNow > 60) {
        pc.smearAngle = Math.atan2(pc.vy, pc.vx);
      }

      // Check landing after conflict elastic bounce-back
      if (pc.returningFromConflict) {
        var distHome = Math.hypot(pc.targetX - pc.x, pc.targetY - pc.y);
        if (distHome < 9) {
          pc.returningFromConflict = false;
          pc.sx = 1.10;
          pc.sy = 0.91;
          var sfx = getSfx();
          if (sfx) sfx.playReturnPlop();
        }
      }

      // Long-Cat continuous stretchy drag meow (size >= 4)
      // Wait > 0.32s after pickup & require real motion/bend so pickup meow never clashes,
      // and smoothly stop if pointer rests still > 0.35s so it never drones!
      if (isDragging) {
        state.dragElapsed += dt;
        state.dragIdleElapsed += dt;
        var sfx2 = getSfx();
        var speedNorm = clamp(speedNow / 900, 0, 1);
        var bendNorm = clamp(Math.hypot(pc.bendX, pc.bendY) / maxBendPx, 0, 1);
        var isMovingOrBent = speedNorm > 0.14 || bendNorm > 0.20;

        if (isConflictDrag) {
          if (state.stretchActive && sfx2) {
            state.stretchActive = false;
            sfx2.stopStretchMeow(60);
          }
        } else if (pc.rotShape.size >= 4 && sfx2) {
          if (!state.stretchActive) {
            if (state.dragElapsed > 0.32 && state.dragIdleElapsed < 0.12 && isMovingOrBent) {
              state.stretchActive = true;
              sfx2.startStretchMeow(pc.voice);
              sfx2.updateStretchMeow(speedNorm, bendNorm);
              pc.meowOpen = Math.max(pc.meowOpen, 0.25 + speedNorm * 0.55 + bendNorm * 0.35);
            }
          } else if (state.dragIdleElapsed > 0.35) {
            state.stretchActive = false;
            sfx2.stopStretchMeow(110);
          } else {
            sfx2.updateStretchMeow(speedNorm, bendNorm);
            pc.meowOpen = Math.max(pc.meowOpen, 0.22 + speedNorm * 0.55 + bendNorm * 0.35);
          }
        }
      }

      // Phase-accumulated breathing (0.32 Hz idle -> 0.40 Hz purring)
      var breathFreq = lerp(0.32, 0.40, pc.purrAmt);
      pc.breathPhase = (pc.breathPhase + dt * breathFreq * TWO_PI) % TWO_PI;
      pc.purrVibPhase = (pc.purrVibPhase + dt * 28.3 * TWO_PI) % TWO_PI;

      // Organic blinking every 2.6 - 5.5s (115ms blink)
      if (pc.blinkElapsed >= 0) {
        pc.blinkElapsed += dt;
        if (pc.blinkElapsed >= 0.115) {
          pc.blinkElapsed = -1;
          pc.blinkAmt = 0;
        } else {
          pc.blinkAmt = Math.sin((pc.blinkElapsed / 0.115) * Math.PI);
        }
      } else {
        pc.blinkTimer -= dt;
        if (pc.blinkTimer <= 0) {
          pc.blinkElapsed = 0;
          pc.blinkTimer = 2.6 + Math.random() * 2.9;
        }
      }

      // Playful ear twitch every 4 - 9s (140ms flick)
      if (pc.earElapsed >= 0) {
        pc.earElapsed += dt;
        if (pc.earElapsed >= 0.14) {
          pc.earElapsed = -1;
          pc.earTwitch = 0;
        } else {
          pc.earTwitch = Math.sin((pc.earElapsed / 0.14) * Math.PI);
        }
      } else {
        pc.earTimer -= dt;
        if (pc.earTimer <= 0) {
          pc.earElapsed = 0;
          pc.earTimer = 4.0 + Math.random() * 5.0;
        }
      }

      // Smooth eye gaze tracking pointer or drag motion
      var wantGazeX = 0;
      var wantGazeY = 0;
      if (isDragging) {
        wantGazeX = clamp(pc.vx / 480, -1, 1);
        wantGazeY = clamp(pc.vy / 480, -1, 1);
      } else {
        var gdx = state.pointerX - pc.x;
        var gdy = state.pointerY - pc.y;
        var gdist = Math.hypot(gdx, gdy);
        if (gdist < state.cellSize * 4.5 && gdist > 2) {
          var falloff = 1 - gdist / (state.cellSize * 4.5);
          wantGazeX = (gdx / gdist) * falloff * 0.9;
          wantGazeY = (gdy / gdist) * falloff * 0.9;
        }
      }
      pc.gazeX = lerp(pc.gazeX, wantGazeX, clamp(dt * 9, 0, 1));
      pc.gazeY = lerp(pc.gazeY, wantGazeY, clamp(dt * 9, 0, 1));
    }

    // Update particles
    for (var pIdx = state.particles.length - 1; pIdx >= 0; pIdx--) {
      var pt = state.particles[pIdx];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        state.particles.splice(pIdx, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'puff' || pt.kind === 'sparkle') {
        pt.vx *= Math.pow(0.08, dt);
        pt.vy *= Math.pow(0.08, dt);
      } else if (pt.kind === 'heart' || pt.kind === 'note') {
        pt.wobblePhase = (pt.wobblePhase + dt * 3.2 * TWO_PI) % TWO_PI;
        pt.x += Math.sin(pt.wobblePhase) * 14 * dt;
      }
    }

    // Update spin motion arcs
    for (var aIdx = state.spinArcs.length - 1; aIdx >= 0; aIdx--) {
      var arc = state.spinArcs[aIdx];
      arc.life += dt;
      if (arc.life >= arc.maxLife) state.spinArcs.splice(aIdx, 1);
    }

    // Update anger sparks
    for (var sIdx = state.angerSparks.length - 1; sIdx >= 0; sIdx--) {
      var sp = state.angerSparks[sIdx];
      sp.life += dt;
      if (sp.life >= sp.maxLife) state.angerSparks.splice(sIdx, 1);
    }

    // Update drifting golden-hour dust motes along 33 deg sunbeam vector
    var cos33 = Math.cos((180 - 33) * Math.PI / 180);
    var sin33 = Math.sin((180 - 33) * Math.PI / 180);
    for (var dIdx = 0; dIdx < state.dustMotes.length; dIdx++) {
      var mote = state.dustMotes[dIdx];
      mote.phase = (mote.phase + dt * mote.twinkleFreq * TWO_PI) % TWO_PI;
      mote.x += (cos33 * mote.speed + Math.sin(mote.phase) * 3.5) * dt;
      mote.y += (sin33 * mote.speed + Math.cos(mote.phase) * 2.5) * dt;
      if (mote.x < -12 || mote.y > state.viewH + 12) {
        mote.x = state.viewW * (0.18 + Math.random() * 0.95);
        mote.y = -10 - Math.random() * 40;
      }
    }
  }

  // =========================================================================
  // Cozy Sunlit Bedroom & Chevron Rug Renderer (Cached Static Layer + Live FX)
  // =========================================================================

  function initDustMotes() {
    state.dustMotes = [];
    for (var i = 0; i < 20; i++) {
      state.dustMotes.push({
        x: Math.random() * state.viewW,
        y: Math.random() * state.viewH,
        r: 1.2 + Math.random() * 2.0,
        speed: 7 + Math.random() * 11,
        alpha: 0.24 + Math.random() * 0.42,
        phase: Math.random() * TWO_PI,
        twinkleFreq: 0.25 + Math.random() * 0.45
      });
    }
  }

  function rebuildStaticBackdrop() {
    bgDirty = false;
    var W = state.viewW;
    var H = state.viewH;
    var dpr = state.dpr;
    bgCanvas.width = Math.round(W * dpr);
    bgCanvas.height = Math.round(H * dpr);

    var ctx = bgCtx;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Warm Honey-Oak Vertical Hardwood Planks
    drawHardwoodFloor(ctx, W, H);

    // 2. Hand-Painted Cozy Bedroom Perimeter Props (4 corners, clear of center)
    drawBedroomCornerProps(ctx, W, H);

    // 3. Centered Chapter-Themed Woven Chevron Rug
    drawWovenChevronRug(ctx);

    // 4. Crisp Woven-White Grid Slots (only '#' cells in level.mask)
    drawGridSlots(ctx);

    ctx.restore();
  }

  function drawHardwoodFloor(ctx, W, H) {
    var plankPalette = ['#F3AF64', '#E69B56', '#D6854D', '#CE8148', '#E9A25B', '#DA8D51'];
    var basePlankW = clamp(Math.round(W / 16), 44, 68);

    // Warm sunlit diagonal base gradient across whole floor
    var floorGrad = ctx.createLinearGradient(W, 0, 0, H);
    floorGrad.addColorStop(0, '#F3AF64');
    floorGrad.addColorStop(0.55, '#DC8D51');
    floorGrad.addColorStop(1, '#C97B44');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 0, W, H);

    var x = 0;
    var col = 0;
    while (x < W) {
      var pw = basePlankW + ((col * 17) % 11) - 5;
      var colHex = plankPalette[(col * 5 + 1) % plankPalette.length];

      ctx.save();
      ctx.globalAlpha = 0.56;
      ctx.fillStyle = colHex;
      ctx.fillRect(x, 0, pw, H);

      // Subtle warm organic wood-grain lines inside each plank
      ctx.globalAlpha = 0.11;
      ctx.strokeStyle = '#8C481E';
      ctx.lineWidth = 1.2;
      for (var g = 0; g < 3; g++) {
        var gx = x + pw * (0.2 + g * 0.28) + ((col + g) % 3 - 1) * 2;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(
          gx + ((col % 2 === 0 ? 1 : -1) * 4), H * 0.33,
          gx - ((col % 2 === 0 ? 1 : -1) * 3), H * 0.66,
          gx + 1, H
        );
        ctx.stroke();
      }

      // Staggered horizontal plank end-joint
      var jointY = ((col * 137 + 85) % Math.max(180, Math.round(H * 0.85))) + 20;
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = '#A85E2E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, jointY);
      ctx.lineTo(x + pw, jointY);
      ctx.stroke();

      // Vertical plank groove seam + warm highlight lip
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = '#B36734';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();

      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = '#FFF0CC';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 2, H);
      ctx.stroke();

      ctx.restore();
      x += pw;
      col++;
    }

    // Soft warm cocoa corner framing vignette
    var vig = ctx.createRadialGradient(W * 0.56, H * 0.44, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vig.addColorStop(0, 'rgba(255, 244, 194, 0.06)');
    vig.addColorStop(1, 'rgba(104, 48, 22, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBedroomCornerProps(ctx, W, H) {
    var scale = clamp(Math.min(W / 880, H / 600), 0.68, 1.22);

    // --- TOP-LEFT: Cozy Periwinkle Bed Duvet + Crisp Sheet Fold + Pillow ---
    ctx.save();
    ctx.translate(-10 * scale, -12 * scale);
    ctx.scale(scale, scale);

    // Warm drop shadow on floor
    ctx.fillStyle = 'rgba(92, 42, 26, 0.22)';
    drawRoundedRectPath(ctx, -18, -14, 168, 114, 26);
    ctx.fill();

    // Periwinkle/lavender duvet body (#7E86B8)
    var duvetGrad = ctx.createLinearGradient(0, 0, 145, 96);
    duvetGrad.addColorStop(0, '#969ED0');
    duvetGrad.addColorStop(0.55, '#7E86B8');
    duvetGrad.addColorStop(1, '#6870A2');
    drawRoundedRectPath(ctx, -20, -18, 162, 108, 24);
    ctx.fillStyle = duvetGrad;
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Soft diamond quilt stitching
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 252, 255, 0.22)';
    ctx.lineWidth = 1.4;
    for (var q = -40; q < 180; q += 26) {
      ctx.beginPath();
      ctx.moveTo(q, 0);
      ctx.lineTo(q + 90, 90);
      ctx.moveTo(q + 90, 0);
      ctx.lineTo(q, 90);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp cream-white folded sheet cuff
    ctx.beginPath();
    ctx.moveTo(-10, 26);
    ctx.quadraticCurveTo(64, 34, 138, 16);
    ctx.lineTo(142, -16);
    ctx.lineTo(-10, -16);
    ctx.closePath();
    ctx.fillStyle = '#FDF8F0';
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Soft pillow corner tucked on top-left
    drawRoundedRectPath(ctx, -16, -24, 96, 56, 20);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 174, 160, 0.45)';
    ctx.lineWidth = 1.3;
    drawRoundedRectPath(ctx, -10, -18, 84, 44, 15);
    ctx.stroke();
    ctx.restore();

    // --- TOP-CENTER / TOP-RIGHT: Rust-Orange Fringed Runner Rug + Terracotta Succulent Pot ---
    ctx.save();
    ctx.translate(W * 0.56, 0);
    ctx.scale(scale, scale);

    // Runner rug peeking from top wall
    ctx.fillStyle = 'rgba(92, 42, 26, 0.18)';
    drawRoundedRectPath(ctx, -98, -14, 196, 44, 10);
    ctx.fill();

    // Cream fringes along bottom edge of runner
    ctx.strokeStyle = '#F7EAD4';
    ctx.lineWidth = 2.4;
    for (var fx = -90; fx <= 90; fx += 9) {
      ctx.beginPath();
      ctx.moveTo(fx, 24);
      ctx.lineTo(fx, 33);
      ctx.stroke();
    }

    drawRoundedRectPath(ctx, -96, -18, 192, 43, 8);
    ctx.fillStyle = '#D5683F';
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Warm woven cream/ochre stripe detail
    ctx.fillStyle = '#EE9B69';
    ctx.fillRect(-94, 7, 188, 7);
    ctx.fillStyle = '#FAE7C8';
    ctx.fillRect(-94, 15, 188, 3);
    ctx.restore();

    // Small terracotta succulent pot in top-right corner
    ctx.save();
    ctx.translate(W - 44 * scale, 38 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(92, 42, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 26, 24, 0, 0, TWO_PI);
    ctx.fill();

    // Pot rim & soil
    ctx.fillStyle = '#C86341';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5D3A28';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TWO_PI);
    ctx.fill();

    // Rosette succulent petals
    for (var ring = 0; ring < 2; ring++) {
      var petals = ring === 0 ? 8 : 6;
      var len = ring === 0 ? 18 : 11;
      var col = ring === 0 ? '#4B964E' : '#73BF6C';
      for (var p = 0; p < petals; p++) {
        var ang = (p / petals) * TWO_PI + ring * 0.4;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(len * 0.55, 0, len * 0.55, len * 0.34, 0, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = '#335E34';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    // --- BOTTOM-LEFT: Forest-Green Armchair Cushion + Golden Pillow + Honey-Wood Ukulele ---
    ctx.save();
    ctx.translate(0, H);
    ctx.scale(scale, scale);

    // Forest-green armchair cushion corner
    ctx.fillStyle = 'rgba(92, 42, 26, 0.24)';
    drawRoundedRectPath(ctx, -18, -94, 122, 114, 28);
    ctx.fill();

    var chairGrad = ctx.createLinearGradient(0, -90, 96, 10);
    chairGrad.addColorStop(0, '#508C6A');
    chairGrad.addColorStop(1, '#36654B');
    drawRoundedRectPath(ctx, -20, -98, 118, 118, 28);
    ctx.fillStyle = chairGrad;
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Golden-ochre throw pillow resting on armchair
    ctx.save();
    ctx.translate(22, -46);
    ctx.rotate(-0.26);
    drawRoundedRectPath(ctx, -32, -26, 64, 52, 16);
    ctx.fillStyle = '#EBB34C';
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 245, 210, 0.55)';
    ctx.lineWidth = 1.3;
    drawRoundedRectPath(ctx, -25, -19, 50, 38, 12);
    ctx.stroke();
    ctx.restore();

    // Honey-wood Ukulele resting diagonally near bottom-left
    ctx.save();
    ctx.translate(106, -34);
    ctx.rotate(-0.56);

    // Ukulele drop shadow
    ctx.fillStyle = 'rgba(92, 42, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 30, 22, 0, 0, TWO_PI);
    ctx.ellipse(22, 6, 20, 16, 0, 0, TWO_PI);
    ctx.fill();

    // Neck
    drawRoundedRectPath(ctx, 26, -5.5, 52, 11, 4);
    ctx.fillStyle = '#7C4525';
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Headstock
    drawRoundedRectPath(ctx, 73, -8, 18, 16, 4);
    ctx.fillStyle = '#B86A31';
    ctx.fill();
    ctx.stroke();

    // Figure-8 Honey-wood body
    var ukeGrad = ctx.createLinearGradient(-28, -22, 34, 22);
    ukeGrad.addColorStop(0, '#E39F5A');
    ukeGrad.addColorStop(0.55, '#C87A3B');
    ukeGrad.addColorStop(1, '#A65F2A');
    ctx.fillStyle = ukeGrad;
    ctx.beginPath();
    ctx.ellipse(-8, 0, 28, 22, 0, 0, TWO_PI);
    ctx.ellipse(16, 0, 19, 16, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-8, 0, 24, 0.45, TWO_PI - 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, 0, 16.5, -Math.PI + 0.55, Math.PI - 0.55);
    ctx.stroke();

    // Soundhole + rosette
    ctx.fillStyle = '#3B2114';
    ctx.beginPath();
    ctx.arc(11, 0, 7.5, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#F6DFBA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(11, 0, 9.5, 0, TWO_PI);
    ctx.stroke();

    // Bridge & 4 delicate strings
    ctx.fillStyle = '#532D19';
    ctx.fillRect(-16, -7, 5, 14);
    ctx.strokeStyle = 'rgba(255, 246, 226, 0.72)';
    ctx.lineWidth = 0.8;
    for (var st = -3.6; st <= 3.7; st += 2.4) {
      ctx.beginPath();
      ctx.moveTo(-14, st);
      ctx.lineTo(75, st * 0.75);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // --- BOTTOM-RIGHT: Static woven pot base (monstera leaves animate on decor layer below cats!) ---
    ctx.save();
    ctx.translate(W - 36 * scale, H - 34 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(92, 42, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-5, 6, 30, 26, 0, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = '#D89B6A';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#4A2B1C';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5B3A29';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  function drawWovenChevronRug(ctx) {
    var r = state.rugRect;
    var chIdx = state.chapter ? state.chapter.id : 0;
    var pal = CHAPTER_RUG_PALETTES[chIdx] || CHAPTER_RUG_PALETTES[0];

    ctx.save();

    // Warm cocoa-brown rug drop shadow (NEVER cold black!)
    ctx.save();
    ctx.shadowColor = 'rgba(92, 42, 26, 0.26)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = -5;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, r.x, r.y, r.w, r.h, r.r);
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.restore();

    // Short, soft woven wool side fringes on left & right edges of rug
    var fringeStep = Math.max(10, Math.round(state.cellSize * 0.16));
    var fringeLen = clamp(state.cellSize * 0.085, 4.5, 7);
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = pal.fringe;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    for (var fy = r.y + r.r * 0.72; fy <= r.y + r.h - r.r * 0.72; fy += fringeStep) {
      ctx.beginPath();
      ctx.moveTo(r.x - 1, fy);
      ctx.lineTo(r.x - fringeLen, fy + 0.6);
      ctx.moveTo(r.x + r.w + 1, fy);
      ctx.lineTo(r.x + r.w + fringeLen, fy + 0.6);
      ctx.stroke();
    }
    ctx.restore();

    // Clip to rug rounded rectangle
    ctx.save();
    drawRoundedRectPath(ctx, r.x, r.y, r.w, r.h, r.r);
    ctx.clip();

    // Subtle sunlit-to-shaded plush pastel gradient across rug
    var rugGrad = ctx.createLinearGradient(r.x + r.w, r.y, r.x, r.y + r.h);
    rugGrad.addColorStop(0, pal.base);
    rugGrad.addColorStop(0.62, pal.base);
    rugGrad.addColorStop(1, pal.baseShade);
    ctx.fillStyle = rugGrad;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Calm, editorial plush chevron weave: 4-5 broad gentle bands across the rug
    var bandSpacing = Math.max(state.cellSize * 1.15, r.w / 4.8);
    var bandWidth = Math.max(20, Math.min(bandSpacing * 0.38, state.cellSize * 0.44));
    var zigAmp = Math.max(12, Math.min(bandSpacing * 0.17, state.cellSize * 0.24));
    var zigPeriod = Math.max(52, r.h / 4.0);

    ctx.strokeStyle = pal.chevron;
    ctx.lineWidth = bandWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    var centerRugX = r.x + r.w * 0.5;
    var firstBandX = centerRugX - Math.ceil((r.w * 0.5 + bandSpacing) / bandSpacing) * bandSpacing;
    for (var bx = firstBandX; bx <= r.x + r.w + bandSpacing; bx += bandSpacing) {
      var distCenter = Math.abs(bx - centerRugX);
      var wingBlend = clamp((distCenter - state.boardW * 0.34) / Math.max(24, state.boardW * 0.24), 0, 1);
      ctx.globalAlpha = lerp(0.28, 0.62, wingBlend);
      ctx.beginPath();
      var step = 0;
      for (var y = r.y - zigPeriod; y <= r.y + r.h + zigPeriod; y += zigPeriod * 0.5) {
        var xOff = (step % 2 === 0 ? -zigAmp : zigAmp);
        if (step === 0) ctx.moveTo(bx + xOff, y);
        else ctx.lineTo(bx + xOff, y);
        step++;
      }
      ctx.stroke();
    }

    // Ultra-subtle tactile woven yarn micro-grain
    ctx.globalAlpha = 0.045;
    ctx.strokeStyle = '#7A3E2A';
    ctx.lineWidth = 1;
    for (var ty = r.y + 5; ty < r.y + r.h; ty += 6) {
      ctx.beginPath();
      ctx.moveTo(r.x, ty);
      ctx.lineTo(r.x + r.w, ty);
      ctx.stroke();
    }

    // Delicate low-contrast inner stitched seam (plush & editorial, never noisy)
    ctx.globalAlpha = 1;
    var inset = 9;
    drawRoundedRectPath(ctx, r.x + inset, r.y + inset, r.w - inset * 2, r.h - inset * 2, Math.max(8, r.r - 7));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore(); // end rug clip

    // Soft outer stitched piping rim (#DB6E72 on Ch.1)
    drawRoundedRectPath(ctx, r.x, r.y, r.w, r.h, r.r);
    ctx.strokeStyle = pal.piping;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawGridSlots(ctx) {
    var lvl = state.level;
    if (!lvl) return;
    var U = state.cellSize;
    var chIdx = state.chapter ? state.chapter.id : 0;
    var pal = CHAPTER_RUG_PALETTES[chIdx] || CHAPTER_RUG_PALETTES[0];
    var gap = Math.max(2.5, U * 0.06);
    var slotR = Math.max(6, U * 0.13);
    var strokeW = Math.max(1.6, U * 0.028);

    ctx.save();
    // Cozy subtle recessed backdrop behind '#' mask silhouette
    for (var y = 0; y < lvl.rows; y++) {
      for (var x = 0; x < lvl.cols; x++) {
        if (lvl.mask[y][x] !== '#') continue;
        var sx = state.boardX + x * U;
        var sy = state.boardY + y * U;
        drawRoundedRectPath(ctx, sx - 2, sy - 2, U + 4, U + 4, slotR + 3);
        ctx.fillStyle = pal.slotWell;
        ctx.fill();
      }
    }

    // Crisp woven-white individual rounded slots
    for (var y2 = 0; y2 < lvl.rows; y2++) {
      for (var x2 = 0; x2 < lvl.cols; x2++) {
        if (lvl.mask[y2][x2] !== '#') continue;
        var cx = state.boardX + x2 * U + gap * 0.5;
        var cy = state.boardY + y2 * U + gap * 0.5;
        var sw = U - gap;
        drawRoundedRectPath(ctx, cx, cy, sw, sw, slotR);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawAnimatedMonstera(ctx) {
    var W = state.viewW;
    var H = state.viewH;
    var scale = clamp(Math.min(W / 880, H / 600), 0.62, 1.12);
    var sway = Math.sin(state.plantPhase) * 0.045;

    ctx.save();
    ctx.translate(W - 36 * scale, H - 34 * scale);
    ctx.scale(scale, scale);

    var leaves = [
      { ang: -2.42, len: 54, wid: 21, col: '#3E8E41', hi: '#52A452', lag: 0.0 },
      { ang: -1.86, len: 59, wid: 22, col: '#489A4B', hi: '#62B256', lag: 0.6 },
      { ang: -1.26, len: 48, wid: 19, col: '#3A863D', hi: '#54A655', lag: 1.3 },
      { ang: -2.92, len: 45, wid: 18, col: '#4E9F50', hi: '#6ABE60', lag: 2.0 }
    ];

    for (var i = 0; i < leaves.length; i++) {
      var lf = leaves[i];
      var a = lf.ang + Math.sin(state.plantPhase + lf.lag) * 0.045 + sway;

      ctx.save();
      ctx.rotate(a);

      // Leaf drop shadow
      ctx.fillStyle = 'rgba(92, 42, 26, 0.16)';
      ctx.beginPath();
      ctx.ellipse(lf.len * 0.56 - 4, 6, lf.len * 0.48, lf.wid * 0.52, 0, 0, TWO_PI);
      ctx.fill();

      // Stem
      ctx.strokeStyle = '#336D35';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(lf.len * 0.35, 0);
      ctx.stroke();

      // Monstera leaf blade
      var leafGrad = ctx.createLinearGradient(lf.len * 0.18, -lf.wid * 0.5, lf.len, lf.wid * 0.5);
      leafGrad.addColorStop(0, lf.hi);
      leafGrad.addColorStop(1, lf.col);
      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(lf.len * 0.22, 0);
      ctx.bezierCurveTo(lf.len * 0.35, -lf.wid * 0.72, lf.len * 0.85, -lf.wid * 0.62, lf.len, 0);
      ctx.bezierCurveTo(lf.len * 0.85, lf.wid * 0.62, lf.len * 0.35, lf.wid * 0.72, lf.len * 0.22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2B5B2D';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Central vein + monstera ribs
      ctx.strokeStyle = 'rgba(218, 245, 198, 0.52)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(lf.len * 0.26, 0);
      ctx.lineTo(lf.len * 0.88, 0);
      ctx.moveTo(lf.len * 0.48, 0);
      ctx.lineTo(lf.len * 0.62, -lf.wid * 0.32);
      ctx.moveTo(lf.len * 0.52, 0);
      ctx.lineTo(lf.len * 0.66, lf.wid * 0.32);
      ctx.moveTo(lf.len * 0.68, 0);
      ctx.lineTo(lf.len * 0.78, -lf.wid * 0.22);
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  function drawBoardDynamicOverlays(ctx) {
    var U = state.cellSize;
    var gap = Math.max(2.5, U * 0.06);
    var slotR = Math.max(6, U * 0.13);

    // 1. Active Hint Golden Shimmering Solution Outline
    if (state.hintPieceIdx >= 0 && state.hintPieceIdx < state.pieces.length) {
      var hPc = state.pieces[state.hintPieceIdx];
      var api = getLevelsApi();
      if (hPc && api) {
        var solCells = api.getSolutionCells(hPc.spec);
        var pulse = 0.55 + 0.45 * Math.sin(state.hintPhase);
        ctx.save();
        for (var i = 0; i < solCells.length; i++) {
          var cx = state.boardX + solCells[i][0] * U + gap * 0.5;
          var cy = state.boardY + solCells[i][1] * U + gap * 0.5;
          var sw = U - gap;
          drawRoundedRectPath(ctx, cx, cy, sw, sw, slotR);
          ctx.fillStyle = 'rgba(255, 224, 118, ' + (0.20 + pulse * 0.22).toFixed(3) + ')';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 206, 68, ' + (0.68 + pulse * 0.32).toFixed(3) + ')';
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 5]);
          ctx.lineDashOffset = -state.simTime * 22;
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Soft golden ring pulsing around the hinted cat so player spots it immediately
        if (state.draggingIdx !== state.hintPieceIdx) {
          var hr = Math.max(hPc.rotShape.width, hPc.rotShape.height) * U * 0.45 * hPc.scale;
          ctx.beginPath();
          ctx.arc(hPc.x, hPc.y, hr + 4 + pulse * 5, 0, TWO_PI);
          ctx.strokeStyle = 'rgba(255, 212, 82, ' + (0.45 + pulse * 0.4).toFixed(3) + ')';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 2. Magnetic Drag Footprint Preview (white on valid; red ONLY on genuine overlap/interior-hole conflict)
    if (state.draggingIdx >= 0 && state.candidateSnap) {
      var dragPc = state.pieces[state.draggingIdx];
      var cand = state.candidateSnap;
      var showConflictFootprint = isDragConflictSnap(dragPc, cand);
      if (cand.valid || showConflictFootprint) {
        var cells = dragPc.rotShape.cells;
        var lvl = state.level;

        ctx.save();
        for (var c = 0; c < cells.length; c++) {
          var bx = cand.gx + cells[c][0];
          var by = cand.gy + cells[c][1];
          if (bx < 0 || bx >= lvl.cols || by < 0 || by >= lvl.rows) continue;
          var sx = state.boardX + bx * U + gap * 0.5;
          var sy = state.boardY + by * U + gap * 0.5;
          var sw2 = U - gap;
          drawRoundedRectPath(ctx, sx, sy, sw2, sw2, slotR);
          if (cand.valid) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2.6;
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(230, 57, 70, 0.28)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(230, 57, 70, 0.82)';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  }

  function drawAllCats(ctx) {
    var catsApi = getCatsApi();
    var drawFn = (catsApi && typeof catsApi.drawPolyominoCat === 'function')
      ? catsApi.drawPolyominoCat
      : fallbackDrawCat;

    // Sort cleanly: placed first, then staged, then returning, then hovered, then dragged on top
    var ordered = state.pieces.slice().sort(function (a, b) {
      var rankA = a.index === state.draggingIdx ? 500 : (a.protestTimer > 0 || a.returningFromConflict ? 350 : (a.index === state.hoveredIdx ? 250 : (a.placed ? 50 : 120)));
      var rankB = b.index === state.draggingIdx ? 500 : (b.protestTimer > 0 || b.returningFromConflict ? 350 : (b.index === state.hoveredIdx ? 250 : (b.placed ? 50 : 120)));
      if (rankA !== rankB) return rankA - rankB;
      return a.zOrder - b.zOrder;
    });

    for (var i = 0; i < ordered.length; i++) {
      var pc = ordered[i];
      var isDragging = pc.index === state.draggingIdx;

      // Damped horizontal protest wiggle (13 Hz, +-6px)
      var wiggleX = 0;
      if (pc.protestTimer > 0) {
        wiggleX = 6.2 * Math.sin(pc.protestPhase) * Math.exp(-4.5 * pc.protestElapsed);
      } else if (pc.flusterTimer > 0) {
        wiggleX = 2.4 * Math.sin(pc.flusterPhase) * (pc.flusterTimer / 0.48);
      }

      // Mid-spin radial squash (0.92x at 45 deg spin)
      var spinSquash = 1 - 0.08 * Math.sin(Math.min(Math.PI, Math.abs(pc.spinAngle) * 2));

      // Pickup scale (1.0 -> 1.09) + Hover micro-lift (+0.025x)
      var liftScale = 1 + pc.lift * 0.09 + (1 - pc.lift) * pc.hoverAmt * 0.025;
      var baseScale = pc.scale * liftScale * spinSquash;
      var liftOffsetY = -pc.lift * 6.5 - (1 - pc.lift) * pc.hoverAmt * 1.5;

      // Note: cats.js drawPolyominoCat handles living breathing & purr micro-tremor internally
      ctx.save();
      ctx.translate(pc.x + wiggleX, pc.y + liftOffsetY);

      // Area-preserving velocity smear while swinging fast
      if (pc.smearAmt > 1.012 && (isDragging || pc.returningFromConflict)) {
        var sm = pc.smearAmt;
        var sq = 1 / Math.sqrt(sm);
        ctx.rotate(pc.smearAngle);
        ctx.scale(sm, sq);
        ctx.rotate(-pc.smearAngle);
      }

      ctx.rotate(pc.spinAngle);
      ctx.scale(baseScale * pc.sx, baseScale * pc.sy);

      // Call shared cats.js polyomino cat renderer!
      drawFn(ctx, {
        cat: pc.cat,
        rotShape: pc.rotShape,
        cellSize: state.cellSize,
        prop: pc.prop,
        outlineAlpha: clamp(pc.hoverAmt, 0, 1),
        conflictAlpha: clamp(pc.conflictAlpha, 0, 1),
        conflictScroll: pc.conflictScroll,
        bendX: pc.bendX,
        bendY: pc.bendY,
        grabT: pc.grabT,
        breathPhase: pc.breathPhase,
        blinkAmt: clamp(pc.blinkAmt, 0, 1),
        earTwitch: clamp(pc.earTwitch, 0, 1),
        gazeX: pc.gazeX,
        gazeY: pc.gazeY,
        meowOpen: clamp(pc.meowOpen, 0, 1),
        purrAmt: clamp(pc.purrAmt, 0, 1),
        shadowLift: clamp(pc.lift, 0, 1),
        flusterAmt: clamp(pc.flusterTimer / 0.45, 0, 1),
        time: state.simTime
      });

      ctx.restore();
    }
  }

  function drawKineticOverlays(ctx) {
    // 1. Curved pastel motion-line arcs during 90 deg rotation spin
    if (state.spinArcs.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (var i = 0; i < state.spinArcs.length; i++) {
        var arc = state.spinArcs[i];
        var prog = arc.life / arc.maxLife;
        var alpha = (1 - prog) * 0.72;
        var sweep = arc.startAngle + prog * 1.15;
        ctx.strokeStyle = 'rgba(255, 253, 246, ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.8, (1 - prog) * 3.8);
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, arc.radius, sweep, sweep + arc.span * (1 - prog * 0.45));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Particles (puffs, kawaii 4-point sparkles, pastel hearts, music notes, purr rings)
    if (state.particles.length > 0) {
      ctx.save();
      for (var p = 0; p < state.particles.length; p++) {
        var pt = state.particles[p];
        var tNorm = pt.life / pt.maxLife;
        var alpha = tNorm < 0.15 ? (tNorm / 0.15) : (1 - (tNorm - 0.15) / 0.85);
        ctx.globalAlpha = clamp(alpha, 0, 1);

        if (pt.kind === 'puff') {
          var rad = pt.size * (0.65 + tNorm * 0.85);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, TWO_PI);
          ctx.fill();
        } else if (pt.kind === 'sparkle') {
          var sz = pt.size * (1 - tNorm * 0.45);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate((pt.rot || 0) + tNorm * 1.2);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          for (var k = 0; k < 4; k++) {
            var a1 = (k * Math.PI) * 0.5;
            var a2 = a1 + Math.PI * 0.25;
            if (k === 0) ctx.moveTo(Math.cos(a1) * sz, Math.sin(a1) * sz);
            else ctx.lineTo(Math.cos(a1) * sz, Math.sin(a1) * sz);
            ctx.lineTo(Math.cos(a2) * sz * 0.34, Math.sin(a2) * sz * 0.34);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (pt.kind === 'heart') {
          var hs = pt.size * (0.75 + Math.sin(Math.min(Math.PI, tNorm * Math.PI)) * 0.35);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.moveTo(0, hs * 0.38);
          ctx.bezierCurveTo(-hs * 0.9, -hs * 0.25, -hs * 0.55, -hs * 0.95, 0, -hs * 0.32);
          ctx.bezierCurveTo(hs * 0.55, -hs * 0.95, hs * 0.9, -hs * 0.25, 0, hs * 0.38);
          ctx.fill();
          ctx.restore();
        } else if (pt.kind === 'note') {
          ctx.fillStyle = pt.color;
          ctx.font = '700 ' + Math.round(pt.size * 1.4) + 'px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('♪', pt.x, pt.y);
        } else if (pt.kind === 'purrRing') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2.2 * (1 - tNorm);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (0.7 + tNorm * 1.35), 0, TWO_PI);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. Hand-painted Anime Anger-Vein Marks (💢) on conflict / overlapped neighbors
    if (state.angerSparks.length > 0) {
      ctx.save();
      for (var s = 0; s < state.angerSparks.length; s++) {
        var sp = state.angerSparks[s];
        var prog = sp.life / sp.maxLife;
        var pop = prog < 0.2 ? (0.4 + (prog / 0.2) * 0.78) : (1.18 - (prog - 0.2) * 0.28);
        var al = prog > 0.65 ? (1 - (prog - 0.65) / 0.35) : 1;

        ctx.save();
        ctx.translate(sp.x, sp.y - prog * 10);
        ctx.scale(sp.scale * pop, sp.scale * pop);
        ctx.globalAlpha = clamp(al, 0, 1);

        // Crisp white sticker halo behind red anime cross-vein
        drawAngerCross(ctx, '#FFFFFF', 6.4);
        drawAngerCross(ctx, '#E63946', 3.0);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawAngerCross(ctx, color, lineWidth) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var d = 3.2;
    var arm = 8.5;
    for (var q = 0; q < 4; q++) {
      ctx.save();
      ctx.rotate(q * Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(d, -arm);
      ctx.quadraticCurveTo(d + 0.8, -d - 0.8, arm, -d);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // SECRET POLISH LAYER: Two-Layer 33 deg Golden-Hour Window Sunlight + Motes
  // Layer A: Subtle warm diagonal window-mullion shade bands outside panes
  // Layer B: Crisp warm-gold 2x2 window-pane light shafts ('soft-light' center
  //          + 'screen' floor/rug edges so wood & pink glow while black stays rich)
  // =========================================================================

  function drawSunbeamsAndMotes(ctx) {
    var W = state.viewW;
    var H = state.viewH;
    var shimmer = 0.015 * Math.sin(state.sunShimmerPhase);
    var angleRad = 33 * Math.PI / 180;
    var originX = W * 0.72;
    var originY = -H * 0.14;
    var rayLen = Math.hypot(W, H) * 1.38;
    var paneW = W * 0.31;
    var mullion = Math.max(24, W * 0.038);
    var topLen = rayLen * 0.47;
    var botLen = rayLen * 0.56;
    var startX = -paneW * 1.12;

    var shafts = [
      { x: startX, y: 0, w: paneW, h: topLen, wAlpha: 1.00 },
      { x: startX + paneW + mullion, y: 0, w: paneW * 1.08, h: topLen, wAlpha: 1.05 },
      { x: startX, y: topLen + mullion * 1.08, w: paneW, h: botLen, wAlpha: 0.86 },
      { x: startX + paneW + mullion, y: topLen + mullion * 1.08, w: paneW * 1.08, h: botLen, wAlpha: 0.92 }
    ];

    function appendRoundedRectSubpath(x, y, w, h, r) {
      var rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function paintShaftsOn(targetCtx, baseAlpha, featherExpand) {
      for (var i = 0; i < shafts.length; i++) {
        var sh = shafts[i];
        var ex = featherExpand || 0;
        var sx = sh.x - ex;
        var sy = sh.y - ex;
        var sw = sh.w + ex * 2;
        var shH = sh.h + ex * 2;
        var a = clamp((baseAlpha + shimmer) * sh.wAlpha, 0, 0.85);
        var grad = targetCtx.createLinearGradient(sx, sy, sx, sy + shH);
        grad.addColorStop(0, 'rgba(255, 245, 190, ' + a.toFixed(3) + ')');
        grad.addColorStop(0.65, 'rgba(255, 242, 182, ' + (a * 0.72).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255, 236, 168, 0)');
        targetCtx.fillStyle = grad;
        drawRoundedRectPath(targetCtx, sx, sy, sw, shH, 18 + ex * 0.5);
        targetCtx.fill();
      }
    }

    ctx.save();

    // --- LAYER 1: Warm Diagonal Window-Mullion Shade Bands (outside sunlit panes) ---
    ctx.save();
    ctx.translate(originX, originY);
    ctx.rotate(angleRad);
    var big = rayLen * 1.4;
    // Two soft feathered evenodd passes totaling rgba(145, 68, 22, 0.11) outside sunlit panes
    ctx.fillStyle = 'rgba(145, 68, 22, 0.06)';
    ctx.beginPath();
    ctx.rect(-big, -big, big * 2, big * 2);
    for (var s1 = 0; s1 < shafts.length; s1++) {
      appendRoundedRectSubpath(shafts[s1].x - 10, shafts[s1].y - 10, shafts[s1].w + 20, shafts[s1].h + 20, 24);
    }
    ctx.fill('evenodd');

    ctx.fillStyle = 'rgba(145, 68, 22, 0.05)';
    ctx.beginPath();
    ctx.rect(-big, -big, big * 2, big * 2);
    for (var s2 = 0; s2 < shafts.length; s2++) {
      appendRoundedRectSubpath(shafts[s2].x + 2, shafts[s2].y + 2, shafts[s2].w - 4, shafts[s2].h - 4, 16);
    }
    ctx.fill('evenodd');
    ctx.restore();

    // --- LAYER 2A: Rich 'soft-light' 2x2 Window-Pane Shafts over center (rug + cats) ---
    // Preserves deep velvety black coats while making sunlit pink & warm fur glow vividly!
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.translate(originX, originY);
    ctx.rotate(angleRad);
    paintShaftsOn(ctx, 0.18, 14);
    paintShaftsOn(ctx, 0.40, 0);
    ctx.restore();

    // --- LAYER 2B: Seamless Feathered 'screen' Shafts (0.27 on floor/rug edges, gently attenuated over center) ---
    if (sunCtx) {
      var sW = Math.max(64, Math.round(W * 0.5));
      var sH = Math.max(64, Math.round(H * 0.5));
      if (sunCanvas.width !== sW || sunCanvas.height !== sH) {
        sunCanvas.width = sW;
        sunCanvas.height = sH;
      }
      sunCtx.save();
      sunCtx.setTransform(1, 0, 0, 1, 0, 0);
      sunCtx.clearRect(0, 0, sW, sH);
      sunCtx.setTransform(sW / W, 0, 0, sH / H, 0, 0);
      sunCtx.globalCompositeOperation = 'source-over';
      sunCtx.translate(originX, originY);
      sunCtx.rotate(angleRad);
      paintShaftsOn(sunCtx, 0.11, 14);
      paintShaftsOn(sunCtx, 0.27, 0);
      sunCtx.restore();

      // Smooth radial feather over the center board so there is ZERO rectangular seam
      // while black cats in the center keep deep velvety richness and floor/rug wings glow at full 0.27!
      sunCtx.save();
      sunCtx.setTransform(sW / W, 0, 0, sH / H, 0, 0);
      sunCtx.globalCompositeOperation = 'destination-out';
      var bcx = state.boardX + state.boardW * 0.5;
      var bcy = state.boardY + state.boardH * 0.5;
      var innerR = Math.max(40, Math.min(state.boardW, state.boardH) * 0.30);
      var outerR = Math.max(140, Math.max(state.boardW, state.boardH) * 0.78);
      var centerMask = sunCtx.createRadialGradient(bcx, bcy, innerR, bcx, bcy, outerR);
      centerMask.addColorStop(0, 'rgba(0, 0, 0, 0.64)');
      centerMask.addColorStop(0.58, 'rgba(0, 0, 0, 0.34)');
      centerMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sunCtx.fillStyle = centerMask;
      sunCtx.fillRect(0, 0, W, H);
      sunCtx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (sunCtx) {
      ctx.drawImage(sunCanvas, 0, 0, sunCanvas.width, sunCanvas.height, 0, 0, W, H);
    }

    // Soft warm top-right sun glow pool + drifting golden dust motes
    var sunGlow = ctx.createRadialGradient(W * 0.92, -H * 0.05, 10, W * 0.82, H * 0.12, Math.max(W, H) * 0.72);
    sunGlow.addColorStop(0, 'rgba(255, 245, 190, 0.24)');
    sunGlow.addColorStop(0.55, 'rgba(255, 238, 178, 0.08)');
    sunGlow.addColorStop(1, 'rgba(255, 236, 168, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, W, H);

    // Drifting golden dust motes floating lazily inside the sunbeams
    for (var m = 0; m < state.dustMotes.length; m++) {
      var mote = state.dustMotes[m];
      var tw = 0.55 + 0.45 * Math.sin(mote.phase);
      ctx.fillStyle = 'rgba(255, 248, 212, ' + (mote.alpha * tw).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // Master 60fps Render Loop
  // =========================================================================

  function renderFrame() {
    if (!mainCtx) return;
    if (bgDirty) rebuildStaticBackdrop();

    var ctx = mainCtx;
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // Layer 0: Cached Hardwood Floor + Corner Props + Woven Chevron Rug + Grid Slots
    ctx.drawImage(bgCanvas, 0, 0, state.viewW, state.viewH);

    // Layer 1: Gently Swaying Bottom-Right Monstera Plant (decor layer BEHIND playable cats!)
    drawAnimatedMonstera(ctx);

    // Layer 2: Dynamic Hint Highlight & Magnetic Drag Footprint Preview
    drawBoardDynamicOverlays(ctx);

    // Layer 3: Living Polyomino Cats (with Disney spring physics & rubber-hose spine bend)
    drawAllCats(ctx);

    // Layer 4: Particles, Hearts, Spin Motion Arcs & Neighbor Anger Sparks
    drawKineticOverlays(ctx);

    // Layer 5: Two-Layer 33 deg Golden-Hour Window Sunlight Rays + Drifting Dust Motes
    drawSunbeamsAndMotes(ctx);

    ctx.restore();
  }

  function loop(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    var dt = (ts - lastFrameTs) / 1000;
    lastFrameTs = ts;

    stepSimulation(dt);
    renderFrame();

    rafId = global.requestAnimationFrame(loop);
  }

  // =========================================================================
  // Minimal Cozy HUD & Modals DOM Sync
  // =========================================================================

  function updateHudDom() {
    if (!state.level || !state.chapter) return;
    var chIdx = state.chapter.id;
    var pal = CHAPTER_RUG_PALETTES[chIdx] || CHAPTER_RUG_PALETTES[0];
    document.documentElement.style.setProperty('--chapter-color', pal.accent);

    if (dom.chapterDot) dom.chapterDot.style.background = pal.accent;
    if (dom.levelLabel) {
      dom.levelLabel.textContent = t('levelHud', {
        c: chIdx + 1,
        id: state.level.id,
        title: levelTitle(state.level)
      });
    }
    if (dom.starsText) {
      dom.starsText.textContent = String(getTotalStars()) + '/' + String(TOTAL_MAX_STARS);
    }
    if (dom.movesText) {
      dom.movesText.textContent = t('movesUnit', { n: state.moves });
    }
    if (dom.lblHint) dom.lblHint.textContent = t('hintBtn');
    if (dom.btnHint) dom.btnHint.title = t('hintTip');
    if (dom.btnReset) dom.btnReset.title = t('resetTip');

    var totalCats = Math.max(22, getRoster().length);
    if (dom.galleryCount) dom.galleryCount.textContent = String(totalCats);
    if (dom.btnGallery) dom.btnGallery.title = t('galleryTip', { n: totalCats });
    if (dom.btnMute) {
      dom.btnMute.title = t('muteTip');
      dom.btnMute.setAttribute('aria-pressed', state.progress.muted ? 'true' : 'false');
    }
    if (dom.muteIcon) {
      dom.muteIcon.textContent = state.progress.muted ? '🔇' : '🔊';
    }
  }

  function updateTipPill() {
    if (!dom.tipPill || !dom.tipText || !dom.tipDot) return;
    if (state.cleared) {
      dom.tipPill.classList.add('hidden');
      return;
    }
    dom.tipPill.classList.remove('hidden');

    var activeIdx = state.draggingIdx >= 0 ? state.draggingIdx : (state.petPurring ? state.petPieceIdx : state.hoveredIdx);
    if (activeIdx >= 0 && state.pieces[activeIdx]) {
      var pc = state.pieces[activeIdx];
      var meta = extractCatMeta(pc.cat, pc.catIndex);
      var name = isZh() ? meta.nameZh : meta.nameEn;

      dom.tipPill.classList.add('is-cat-badge');
      dom.tipPill.classList.remove('is-soft');
      dom.tipDot.style.background = meta.swatch;

      if (state.petPurring && state.petPieceIdx === activeIdx) {
        dom.tipText.textContent = t('pettingTip', { name: name });
      } else {
        var parts = [name];
        if (meta.isOfficial) {
          parts.push(t('officialTag'));
        } else {
          var sub = isZh() ? meta.skinTitleZh : meta.skinTitleEn;
          if (sub && sub !== name) parts.push(sub);
          if (meta.author) parts.push(t('byAuthor', { author: meta.author }));
          else parts.push(t('plazaTag'));
          if (meta.code) parts.push(meta.code);
        }
        dom.tipText.textContent = parts.join(' · ');
      }
      return;
    }

    dom.tipPill.classList.remove('is-cat-badge');
    dom.tipPill.classList.toggle('is-soft', state.hasPlacedOnce && state.hintPieceIdx < 0);
    var chPal = CHAPTER_RUG_PALETTES[state.chapter ? state.chapter.id : 0] || CHAPTER_RUG_PALETTES[0];
    dom.tipDot.style.background = state.hintPieceIdx >= 0 ? '#E9A326' : chPal.accent;

    if (state.hintPieceIdx >= 0 && state.pieces[state.hintPieceIdx]) {
      var hPc = state.pieces[state.hintPieceIdx];
      dom.tipText.textContent = t('hintActiveTip', { name: catDisplayName(hPc.cat, hPc.catIndex) });
    } else {
      dom.tipText.textContent = t('defaultTip');
    }
  }

  function showVictoryCard() {
    if (!dom.victoryCard || !state.level) return;
    var starStr = '';
    for (var i = 0; i < 3; i++) {
      starStr += (i < state.victoryStars ? '★' : '☆') + (i < 2 ? ' ' : '');
    }
    dom.victoryStars.textContent = starStr;
    dom.victoryTitle.textContent = state.level.id >= 24 ? t('victoryFinaleTitle') : t('victoryTitle');
    dom.victorySub.textContent = t('victorySub', { id: state.level.id, moves: state.moves });
    dom.btnVictoryReplay.textContent = t('replayBtn');
    dom.btnVictoryNext.textContent = state.level.id >= 24 ? t('finaleBtn') : t('nextBtn');
    dom.victoryCard.classList.remove('hidden');
    updateTipPill();
  }

  function hideVictoryCard() {
    if (dom.victoryCard) dom.victoryCard.classList.add('hidden');
  }

  function toggleMute() {
    state.progress.muted = !state.progress.muted;
    var sfx = getSfx();
    if (sfx) {
      sfx.setMuted(state.progress.muted);
      if (!state.progress.muted) sfx.playUiClick();
    }
    updateHudDom();
    saveProgressSoon();
  }

  // ---- 24-Level Chapter Drawer Modal ----

  function openLevelsModal() {
    var sfx = getSfx();
    if (sfx) sfx.playUiClick();
    state.modalOpen = 'levels';
    state.modalChapterIdx = state.chapter ? state.chapter.id : 0;
    renderLevelsModal();
    dom.modalLevels.classList.remove('hidden');
  }

  function renderMiniMaskCanvas(lvl, pal, locked) {
    var cv = document.createElement('canvas');
    cv.width = 44;
    cv.height = 44;
    cv.style.width = '44px';
    cv.style.height = '44px';
    var c = cv.getContext('2d');
    var pad = 6;
    var maxDim = Math.max(lvl.cols, lvl.rows);
    var cell = (44 - pad * 2) / maxDim;
    var ox = (44 - lvl.cols * cell) * 0.5;
    var oy = (44 - lvl.rows * cell) * 0.5;

    for (var y = 0; y < lvl.rows; y++) {
      for (var x = 0; x < lvl.cols; x++) {
        if (lvl.mask[y][x] !== '#') continue;
        drawRoundedRectPath(c, ox + x * cell + 0.8, oy + y * cell + 0.8, cell - 1.6, cell - 1.6, 2.2);
        c.fillStyle = locked ? 'rgba(154, 126, 108, 0.36)' : pal.accent;
        c.fill();
      }
    }
    return cv;
  }

  function clearLockToastTimer() {
    if (state.lockToastTimer !== null) {
      clearTimeout(state.lockToastTimer);
      state.lockToastTimer = null;
    }
  }

  function renderChapterBannerDefault(activeCh, activePal) {
    var chList = getChapterLevels(activeCh.id);
    var clearedCnt = getChapterClearedCount(activeCh.id);
    dom.chapterBanner.classList.remove('is-lock-notice');
    dom.chapterBanner.style.background = activePal.tabBg;
    dom.chapterBanner.innerHTML = '';

    var leftSpan = document.createElement('span');
    leftSpan.textContent = chapterSubtitle(activeCh);
    var rightSpan = document.createElement('span');
    rightSpan.className = 'chapter-banner-meta';
    rightSpan.textContent = t('chapterClearedMeta', { cleared: clearedCnt, total: chList.length || 6 });

    dom.chapterBanner.appendChild(leftSpan);
    dom.chapterBanner.appendChild(rightSpan);
  }

  function showLockedLevelNotice(prevId, targetId, activeCh, activePal) {
    clearLockToastTimer();
    dom.chapterBanner.classList.add('is-lock-notice');
    dom.chapterBanner.style.background = '#ffe9e4';
    dom.chapterBanner.textContent = t('levelLockedToast', { prev: prevId, id: targetId });
    state.lockToastTimer = setTimeout(function () {
      state.lockToastTimer = null;
      if (state.modalOpen === 'levels' && state.modalChapterIdx === activeCh.id) {
        renderChapterBannerDefault(activeCh, activePal);
      }
    }, 2200);
  }

  function renderLevelsModal() {
    var api = getLevelsApi();
    if (!api) return;
    clearLockToastTimer();

    dom.levelsModalTitle.textContent = t('levelsTitle');
    dom.levelsModalSub.textContent = t('levelsSub', { stars: getTotalStars() });

    // Chapter tabs
    dom.chapterTabs.innerHTML = '';
    for (var ci = 0; ci < api.CHAPTERS.length; ci++) {
      var ch = api.CHAPTERS[ci];
      var pal = CHAPTER_RUG_PALETTES[ci] || CHAPTER_RUG_PALETTES[0];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-tab' + (ci === state.modalChapterIdx ? ' active' : '');
      btn.style.setProperty('--tab-bg', pal.tabBg);
      btn.style.setProperty('--tab-border', pal.tabBorder);

      var nameSpan = document.createElement('span');
      nameSpan.textContent = 'Ch.' + (ci + 1) + ' ' + chapterTitle(ch);
      var metaSpan = document.createElement('span');
      metaSpan.className = 'chapter-tab-meta';
      metaSpan.textContent = t('chapterProgress', { stars: getChapterStars(ci) });

      btn.appendChild(nameSpan);
      btn.appendChild(metaSpan);
      (function (chapterIndex) {
        btn.addEventListener('click', function () {
          var sfx = getSfx();
          if (sfx) sfx.playUiClick();
          state.modalChapterIdx = chapterIndex;
          renderLevelsModal();
        });
      })(ci);
      dom.chapterTabs.appendChild(btn);
    }

    var activeCh = api.CHAPTERS[state.modalChapterIdx] || api.CHAPTERS[0];
    var activePal = CHAPTER_RUG_PALETTES[state.modalChapterIdx] || CHAPTER_RUG_PALETTES[0];
    renderChapterBannerDefault(activeCh, activePal);

    // 6 Level Cards (Chapter-independent sequential unlock: 1st level of each chapter is always unlocked)
    dom.levelsGrid.innerHTML = '';
    for (var li = 0; li < api.LEVELS.length; li++) {
      var lvl = api.LEVELS[li];
      if (lvl.chapter !== state.modalChapterIdx) continue;

      var unlocked = isLevelUnlocked(lvl.id);
      var prevLvl = getPrevLevelInChapter(lvl.id);

      var card = document.createElement('button');
      card.type = 'button';
      card.className =
        'level-card' +
        (state.level && state.level.id === lvl.id ? ' is-current' : '') +
        (unlocked ? '' : ' is-locked');
      if (!unlocked) {
        card.setAttribute('aria-disabled', 'true');
      }

      var maskWrap = document.createElement('div');
      maskWrap.className = 'level-mini-mask' + (unlocked ? '' : ' is-locked');
      maskWrap.style.background = unlocked ? activePal.tabBg : 'rgba(226, 212, 198, 0.55)';
      maskWrap.appendChild(renderMiniMaskCanvas(lvl, activePal, !unlocked));
      if (!unlocked) {
        var lockBadge = document.createElement('span');
        lockBadge.className = 'level-lock-badge';
        lockBadge.textContent = '🔒';
        maskWrap.appendChild(lockBadge);
      }

      var body = document.createElement('div');
      body.className = 'level-card-body';

      var numEl = document.createElement('div');
      numEl.className = 'level-card-num';
      numEl.textContent = t('levelNum', { id: lvl.id });

      var titleEl = document.createElement('div');
      titleEl.className = 'level-card-title';
      titleEl.textContent = levelTitle(lvl);

      body.appendChild(numEl);
      body.appendChild(titleEl);

      if (unlocked) {
        var earned = clamp(Number(state.progress.starsByLevel[String(lvl.id)]) || 0, 0, 3);
        var starsEl = document.createElement('div');
        starsEl.className = 'level-card-stars' + (earned === 0 ? ' is-empty' : '');
        starsEl.textContent = (earned >= 1 ? '★' : '☆') + (earned >= 2 ? '★' : '☆') + (earned >= 3 ? '★' : '☆');
        body.appendChild(starsEl);
      } else {
        var lockHintEl = document.createElement('div');
        lockHintEl.className = 'level-card-lock-hint';
        lockHintEl.textContent = t('levelLockedHint', { prev: prevLvl ? prevLvl.id : lvl.id - 1 });
        body.appendChild(lockHintEl);
      }

      card.appendChild(maskWrap);
      card.appendChild(body);

      (function (targetId, isUnl, prevId, cardEl) {
        cardEl.addEventListener('click', function () {
          var sfx = getSfx();
          if (!isUnl) {
            if (sfx) sfx.playReturnPlop();
            cardEl.classList.remove('is-shake');
            void cardEl.offsetWidth;
            cardEl.classList.add('is-shake');
            showLockedLevelNotice(prevId, targetId, activeCh, activePal);
            return;
          }
          if (sfx) sfx.playUiClick();
          closeModals();
          loadLevel(targetId);
        });
      })(lvl.id, unlocked, prevLvl ? prevLvl.id : lvl.id - 1, card);

      dom.levelsGrid.appendChild(card);
    }
  }

  // ---- 22-Cat Collection Gallery Modal ----

  function openGalleryModal() {
    var sfx = getSfx();
    if (sfx) sfx.playUiClick();
    state.modalOpen = 'gallery';
    renderGalleryModal();
    dom.modalGallery.classList.remove('hidden');
  }

  function renderGalleryModal() {
    var catsApi = getCatsApi();
    var roster = getRoster();
    var total = roster.length || 22;
    var metList = Array.isArray(state.progress.metCats) ? state.progress.metCats : [0, 1];

    dom.galleryModalTitle.textContent = t('galleryTitle');
    dom.galleryModalSub.textContent = t('gallerySub', { met: metList.length, total: total });
    dom.tabFilterAll.textContent = t('filterAll', { n: total });
    dom.tabFilterOfficial.textContent = t('filterOfficial');
    dom.tabFilterPlaza.textContent = t('filterPlaza');

    var filterBtns = dom.galleryFilters.querySelectorAll('.filter-tab');
    for (var b = 0; b < filterBtns.length; b++) {
      filterBtns[b].classList.toggle('active', filterBtns[b].getAttribute('data-filter') === state.galleryFilter);
    }

    dom.galleryGrid.innerHTML = '';
    var dpr = state.dpr;

    for (var i = 0; i < total; i++) {
      var cat = roster[i] || getCatByIndex(i);
      var meta = extractCatMeta(cat, i);

      if (state.galleryFilter === 'official' && !meta.isOfficial) continue;
      if (state.galleryFilter === 'plaza' && meta.isOfficial) continue;

      var isMet = metList.indexOf(i) !== -1;

      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'cat-card';

      var badge = document.createElement('span');
      badge.className = 'cat-card-badge' + (meta.isOfficial ? ' is-official' : '');
      badge.textContent = meta.isOfficial ? t('officialTag') : t('plazaTag');
      card.appendChild(badge);

      if (isMet) {
        var metEl = document.createElement('span');
        metEl.className = 'cat-card-met';
        metEl.textContent = '✓';
        metEl.title = t('metLabel');
        card.appendChild(metEl);
      }

      var avatarCv = document.createElement('canvas');
      avatarCv.className = 'cat-avatar-canvas';
      avatarCv.width = Math.round(68 * dpr);
      avatarCv.height = Math.round(68 * dpr);
      var aCtx = avatarCv.getContext('2d');
      aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (catsApi && typeof catsApi.drawCatAvatar === 'function') {
        try {
          catsApi.drawCatAvatar(aCtx, cat, 34, 34, 28, { unlocked: true, showRing: true, purrAmt: 0, time: state.simTime });
        } catch (_e) {}
      } else {
        aCtx.fillStyle = meta.swatch;
        aCtx.beginPath();
        aCtx.arc(34, 34, 24, 0, TWO_PI);
        aCtx.fill();
      }
      card.appendChild(avatarCv);

      var nameEl = document.createElement('div');
      nameEl.className = 'cat-card-name';
      nameEl.textContent = isZh() ? meta.nameZh : meta.nameEn;
      card.appendChild(nameEl);

      var authorEl = document.createElement('div');
      authorEl.className = 'cat-card-author';
      if (meta.isOfficial) {
        authorEl.textContent = isZh() ? 'KuroCat 官方萌猫' : 'Official KuroCat';
      } else {
        authorEl.textContent = meta.author ? t('byAuthor', { author: meta.author }) : (isZh() ? meta.skinTitleZh : meta.skinTitleEn);
      }
      card.appendChild(authorEl);

      var foot = document.createElement('div');
      foot.className = 'cat-card-footer';
      var codeEl = document.createElement('span');
      codeEl.className = 'cat-code-tag';
      codeEl.textContent = meta.code || (meta.isOfficial ? 'OFFICIAL' : ('#' + (i + 1)));
      var meowEl = document.createElement('span');
      meowEl.className = 'cat-meow-tag';
      meowEl.textContent = t('meowBtn');
      foot.appendChild(codeEl);
      foot.appendChild(meowEl);
      card.appendChild(foot);

      (function (catObj, catIdx, cardNode, avCtx) {
        cardNode.addEventListener('click', function () {
          var sfx = getSfx();
          if (sfx) {
            sfx.unlock();
            sfx.playPickup(getVoiceFor(catObj, catIdx === 0 ? 4 : (catIdx % 5) + 1));
          }
          if (catsApi && typeof catsApi.drawCatAvatar === 'function' && avCtx) {
            try {
              avCtx.clearRect(0, 0, 68, 68);
              catsApi.drawCatAvatar(avCtx, catObj, 34, 34, 28, { unlocked: true, showRing: true, purrAmt: 0.95, time: state.simTime });
            } catch (_e) {}
          }
          cardNode.classList.add('is-meowing');
          setTimeout(function () {
            cardNode.classList.remove('is-meowing');
            if (catsApi && typeof catsApi.drawCatAvatar === 'function' && avCtx) {
              try {
                avCtx.clearRect(0, 0, 68, 68);
                catsApi.drawCatAvatar(avCtx, catObj, 34, 34, 28, { unlocked: true, showRing: true, purrAmt: 0, time: state.simTime });
              } catch (_e) {}
            }
          }, 420);
        });
      })(cat, i, card, aCtx);

      dom.galleryGrid.appendChild(card);
    }
  }

  function closeModals() {
    clearLockToastTimer();
    state.modalOpen = null;
    if (dom.modalLevels) dom.modalLevels.classList.add('hidden');
    if (dom.modalGallery) dom.modalGallery.classList.add('hidden');
  }

  // =========================================================================
  // QA & Demo Automation Hook (window.__CAT_LOAF_DEBUG__)
  // =========================================================================

  function solveSinglePiece(idx) {
    var api = getLevelsApi();
    var pc = state.pieces[idx];
    if (!api || !pc || state.cleared) return false;

    // Vacate any pieces currently occupying this piece's target cells
    var solShape = api.getRotatedShape(pc.shapeKey, pc.spec.solRot);
    var solCells = api.getSolutionCells(pc.spec);
    pc.placed = false;
    rebuildBoardOcc();

    for (var i = 0; i < solCells.length; i++) {
      var occ = state.boardOcc[solCells[i][1]] && state.boardOcc[solCells[i][1]][solCells[i][0]];
      if (occ != null && occ >= 0 && occ !== idx) {
        var blocker = state.pieces[occ];
        blocker.placed = false;
        blocker.targetX = blocker.homeX;
        blocker.targetY = blocker.homeY;
      }
    }
    rebuildBoardOcc();

    var rotDelta = ((pc.spec.solRot - pc.rot) % 4 + 4) % 4;
    pc.rot = pc.spec.solRot;
    pc.rotShape = solShape;
    if (rotDelta > 0) pc.spinAngle -= Math.PI * 0.5;
    pc.gx = pc.spec.solX;
    pc.gy = pc.spec.solY;
    pc.placed = true;
    pc.conflictAlpha = 0;
    rebuildBoardOcc();

    var pos = gridToWorldCenter(pc.gx, pc.gy, pc.rotShape);
    pc.targetX = pos.x;
    pc.targetY = pos.y;
    pc.sx = 1.13;
    pc.sy = 0.88;
    pc.meowOpen = 0.5;
    state.moves++;
    state.hasPlacedOnce = true;

    var placedCount = 0;
    for (var p = 0; p < state.pieces.length; p++) {
      if (state.pieces[p].placed) placedCount++;
    }
    spawnSnapPuffs(pc);
    var sfx = getSfx();
    if (sfx) sfx.playSnapValid(placedCount - 1, pc.voice);
    updateHudDom();
    updateTipPill();
    checkLevelComplete();
    return true;
  }

  function installDebugHook() {
    global.__CAT_LOAF_DEBUG__ = {
      getState: function () {
        var placedCount = 0;
        var piecesSummary = [];
        for (var i = 0; i < state.pieces.length; i++) {
          var p = state.pieces[i];
          if (p.placed) placedCount++;
          piecesSummary.push({
            index: p.index,
            shape: p.shapeKey,
            catIndex: p.catIndex,
            catName: catDisplayName(p.cat, p.catIndex),
            placed: p.placed,
            gx: p.gx,
            gy: p.gy,
            rot: p.rot,
            solX: p.spec.solX,
            solY: p.spec.solY,
            solRot: p.spec.solRot,
            x: Math.round(p.x),
            y: Math.round(p.y),
            purrAmt: Number(p.purrAmt.toFixed(2)),
            conflictAlpha: Number(p.conflictAlpha.toFixed(2))
          });
        }
        return {
          levelId: state.level ? state.level.id : 1,
          chapter: state.chapter ? state.chapter.id : 0,
          locale: state.locale,
          moves: state.moves,
          placedCount: placedCount,
          totalPieces: state.pieces.length,
          cleared: state.cleared,
          victoryStars: state.victoryStars,
          totalStars: getTotalStars(),
          metCount: state.progress.metCats.length,
          muted: state.progress.muted,
          hintPieceIdx: state.hintPieceIdx,
          draggingIdx: state.draggingIdx,
          hoveredIdx: state.hoveredIdx,
          petPieceIdx: state.petPieceIdx,
          modalOpen: state.modalOpen,
          pieces: piecesSummary
        };
      },
      loadLevel: function (id, opts) {
        closeModals();
        return loadLevel(Number(id) || 1, opts) !== false;
      },
      isLevelUnlocked: function (id) {
        return isLevelUnlocked(Number(id) || 1);
      },
      autoSolveStep: function () {
        if (state.cleared) return false;
        for (var i = 0; i < state.pieces.length; i++) {
          var p = state.pieces[i];
          if (!p.placed || p.gx !== p.spec.solX || p.gy !== p.spec.solY || p.rot !== p.spec.solRot) {
            return solveSinglePiece(i);
          }
        }
        return false;
      },
      autoSolveAll: function (staggerMs) {
        clearAutoSolveTimers();
        var delay = staggerMs == null ? 160 : Number(staggerMs);
        var todo = [];
        for (var i = 0; i < state.pieces.length; i++) {
          var p = state.pieces[i];
          if (!p.placed || p.gx !== p.spec.solX || p.gy !== p.spec.solY || p.rot !== p.spec.solRot) {
            todo.push(i);
          }
        }
        if (delay <= 0) {
          for (var j = 0; j < todo.length; j++) {
            solveSinglePiece(todo[j]);
            var pc = state.pieces[todo[j]];
            pc.x = pc.targetX;
            pc.y = pc.targetY;
            pc.trailX = pc.x;
            pc.trailY = pc.y;
          }
          return true;
        }
        for (var k = 0; k < todo.length; k++) {
          (function (pIdx, stepIdx) {
            var tid = setTimeout(function () {
              solveSinglePiece(pIdx);
            }, stepIdx * delay);
            state.autoSolveTimers.push(tid);
          })(todo[k], k);
        }
        return true;
      },
      getBoardRect: function () {
        return {
          x: state.boardX,
          y: state.boardY,
          width: state.boardW,
          height: state.boardH,
          cellSize: state.cellSize,
          cols: state.level ? state.level.cols : 0,
          rows: state.level ? state.level.rows : 0,
          rugRect: state.rugRect
        };
      },
      getPieceScreenRect: function (idx) {
        var pc = state.pieces[idx];
        if (!pc) return null;
        var U = state.cellSize * (pc.placed ? 1 : pc.scale);
        var w = pc.rotShape.width * U;
        var h = pc.rotShape.height * U;
        var ox = pc.x - w * 0.5;
        var oy = pc.y - h * 0.5;
        var cellsScreen = [];
        for (var c = 0; c < pc.rotShape.cells.length; c++) {
          cellsScreen.push({
            cx: ox + (pc.rotShape.cells[c][0] + 0.5) * U,
            cy: oy + (pc.rotShape.cells[c][1] + 0.5) * U
          });
        }
        return {
          index: pc.index,
          x: ox,
          y: oy,
          width: w,
          height: h,
          cx: pc.x,
          cy: pc.y,
          placed: pc.placed,
          rot: pc.rot,
          shape: pc.shapeKey,
          catName: catDisplayName(pc.cat, pc.catIndex),
          cellsScreen: cellsScreen
        };
      },
      triggerDemoAction: function (action, payload) {
        if (action === 'hint') {
          activateHint();
        } else if (action === 'reset') {
          resetCurrentLevel();
        } else if (action === 'rotate') {
          rotateInPlace(Number(payload) || 0);
        } else if (action === 'hover') {
          state.hoveredIdx = payload == null ? -1 : Number(payload);
          updateTipPill();
        } else if (action === 'pet') {
          var pIdx = Number(payload) || 0;
          if (state.pieces[pIdx]) {
            state.petPieceIdx = pIdx;
            state.petPurring = true;
            state.petLastMoveTime = state.simTime + 3.0;
            spawnPurrHeart(state.pieces[pIdx].x, state.pieces[pIdx].y, true);
            updateTipPill();
          }
        } else if (action === 'conflict') {
          var cIdx = Number(payload) || 0;
          var pc = state.pieces[cIdx];
          if (pc) {
            pc.prevState = { placed: pc.placed, gx: pc.gx, gy: pc.gy, rot: pc.rot };
            pc.conflictAlpha = 1.0;
            pc.protestTimer = 0.45;
            pc.protestElapsed = 0;
            pc.protestPhase = 0;
            pc.meowOpen = 1.0;
          }
        } else if (action === 'openLevels') {
          openLevelsModal();
        } else if (action === 'openGallery') {
          openGalleryModal();
        } else if (action === 'closeModals') {
          closeModals();
        } else if (action === 'setLocale') {
          state.locale = payload === 'en' ? 'en' : 'zh';
          updateHudDom();
          updateTipPill();
        }
        return true;
      }
    };
  }

  // =========================================================================
  // Bootstrap & Wiring
  // =========================================================================

  function cacheDom() {
    dom.app = document.getElementById('app');
    dom.canvas = document.getElementById('game-canvas');
    dom.btnLevelSelect = document.getElementById('btn-level-select');
    dom.chapterDot = document.getElementById('hud-chapter-dot');
    dom.levelLabel = document.getElementById('hud-level-label');
    dom.starsText = document.getElementById('hud-stars-text');
    dom.movesText = document.getElementById('hud-moves-text');
    dom.btnHint = document.getElementById('btn-hint');
    dom.lblHint = document.getElementById('lbl-hint');
    dom.btnReset = document.getElementById('btn-reset');
    dom.btnGallery = document.getElementById('btn-gallery');
    dom.galleryCount = document.getElementById('hud-gallery-count');
    dom.btnMute = document.getElementById('btn-mute');
    dom.muteIcon = document.getElementById('hud-mute-icon');
    dom.tipPill = document.getElementById('tip-pill');
    dom.tipDot = document.getElementById('tip-dot');
    dom.tipText = document.getElementById('tip-text');
    dom.victoryCard = document.getElementById('victory-card');
    dom.victoryStars = document.getElementById('victory-stars');
    dom.victoryTitle = document.getElementById('victory-title');
    dom.victorySub = document.getElementById('victory-sub');
    dom.btnVictoryReplay = document.getElementById('btn-victory-replay');
    dom.btnVictoryNext = document.getElementById('btn-victory-next');
    dom.modalLevels = document.getElementById('modal-levels');
    dom.levelsModalTitle = document.getElementById('levels-modal-title');
    dom.levelsModalSub = document.getElementById('levels-modal-sub');
    dom.btnCloseLevels = document.getElementById('btn-close-levels');
    dom.chapterTabs = document.getElementById('chapter-tabs');
    dom.chapterBanner = document.getElementById('chapter-banner');
    dom.levelsGrid = document.getElementById('levels-grid');
    dom.modalGallery = document.getElementById('modal-gallery');
    dom.galleryModalTitle = document.getElementById('gallery-modal-title');
    dom.galleryModalSub = document.getElementById('gallery-modal-sub');
    dom.btnCloseGallery = document.getElementById('btn-close-gallery');
    dom.galleryFilters = document.getElementById('gallery-filters');
    dom.tabFilterAll = document.getElementById('tab-filter-all');
    dom.tabFilterOfficial = document.getElementById('tab-filter-official');
    dom.tabFilterPlaza = document.getElementById('tab-filter-plaza');
    dom.galleryGrid = document.getElementById('gallery-grid');

    mainCanvas = dom.canvas;
    mainCtx = mainCanvas ? mainCanvas.getContext('2d') : null;
  }

  function bindEvents() {
    mainCanvas.addEventListener('pointerdown', onPointerDown);
    mainCanvas.addEventListener('pointermove', onPointerMove);
    mainCanvas.addEventListener('pointerup', onPointerUp);
    mainCanvas.addEventListener('pointercancel', onPointerUp);
    mainCanvas.addEventListener('pointerleave', onPointerLeave);
    mainCanvas.addEventListener('wheel', onWheel, { passive: false });
    mainCanvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    global.addEventListener('keydown', onKeyDown);
    global.addEventListener('resize', function () {
      computeLayout();
      renderFrame();
    });
    global.addEventListener('beforeunload', function () {
      saveProgressNow();
      var sfx = getSfx();
      if (sfx) sfx.stopAll();
    });

    // HUD buttons
    dom.btnLevelSelect.addEventListener('click', openLevelsModal);
    dom.btnHint.addEventListener('click', activateHint);
    dom.btnReset.addEventListener('click', resetCurrentLevel);
    dom.btnGallery.addEventListener('click', openGalleryModal);
    dom.btnMute.addEventListener('click', toggleMute);

    // Victory actions
    dom.btnVictoryReplay.addEventListener('click', resetCurrentLevel);
    dom.btnVictoryNext.addEventListener('click', function () {
      var sfx = getSfx();
      if (sfx) sfx.playUiClick();
      var nextId = state.level && state.level.id < 24 ? state.level.id + 1 : 1;
      loadLevel(nextId);
    });

    // Modal close & backdrop click
    dom.btnCloseLevels.addEventListener('click', closeModals);
    dom.btnCloseGallery.addEventListener('click', closeModals);
    dom.modalLevels.addEventListener('click', function (e) {
      if (e.target === dom.modalLevels) closeModals();
    });
    dom.modalGallery.addEventListener('click', function (e) {
      if (e.target === dom.modalGallery) closeModals();
    });

    // Gallery filters
    dom.galleryFilters.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.filter-tab') : null;
      if (!btn) return;
      var filter = btn.getAttribute('data-filter');
      if (!filter) return;
      var sfx = getSfx();
      if (sfx) sfx.playUiClick();
      state.galleryFilter = filter;
      renderGalleryModal();
    });
  }

  async function bootstrap() {
    cacheDom();
    state.locale = resolveLocaleFromRaw(navigator.language || 'zh-CN');

    // Safe KuroSkill v2 initialization
    try {
      var api = global.KuroSkill;
      if (api && typeof api.ready === 'function') {
        var readyInfo = await api.ready();
        if (readyInfo && readyInfo.locale) {
          state.locale = resolveLocaleFromRaw(readyInfo.locale);
        }
      }
      if (api && api.pet && typeof api.pet.getMeta === 'function') {
        var meta = await api.pet.getMeta();
        if (meta && meta.locale) {
          state.locale = resolveLocaleFromRaw(meta.locale);
        }
      }
      if (api && api.storage && typeof api.storage.get === 'function') {
        var saved = await api.storage.get('progress');
        if (saved && typeof saved === 'object') {
          if (typeof saved.currentLevelId === 'number') {
            state.progress.currentLevelId = clamp(Math.round(saved.currentLevelId), 1, 24);
          }
          if (saved.starsByLevel && typeof saved.starsByLevel === 'object') {
            state.progress.starsByLevel = saved.starsByLevel;
          }
          if (Array.isArray(saved.metCats)) {
            state.progress.metCats = saved.metCats.slice();
            markCatMet(0);
            markCatMet(1);
          }
          if (saved.clearedChapters && typeof saved.clearedChapters === 'object') {
            state.progress.clearedChapters = saved.clearedChapters;
          }
          if (typeof saved.muted === 'boolean') {
            state.progress.muted = saved.muted;
          }
        }
      }
    } catch (_e) {}

    var sfx = getSfx();
    if (sfx) sfx.setMuted(state.progress.muted);

    bindEvents();
    installDebugHook();
    initDustMotes();
    var startLevelId = state.progress.currentLevelId || 1;
    if (!isLevelUnlocked(startLevelId)) {
      var lvApi = getLevelsApi();
      var startLvl = lvApi ? lvApi.getLevelById(startLevelId) : null;
      startLevelId = getHighestUnlockedInChapter(startLvl ? startLvl.chapter : 0);
      state.progress.currentLevelId = startLevelId;
    }
    loadLevel(startLevelId, { skipSave: true });

    lastFrameTs = 0;
    rafId = global.requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);
