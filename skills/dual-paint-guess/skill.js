(function () {
  'use strict';

  // ===========================================================================
  // 1. WORD BANK (48 numbered entries, zero free text over the wire)
  // ===========================================================================

  var WORDS = [
    { e: '🐟', zh: '小鱼', en: 'fish' },
    { e: '🍎', zh: '苹果', en: 'apple' },
    { e: '🌙', zh: '月亮', en: 'moon' },
    { e: '⭐', zh: '星星', en: 'star' },
    { e: '☀️', zh: '太阳', en: 'sun' },
    { e: '🌈', zh: '彩虹', en: 'rainbow' },
    { e: '☁️', zh: '云朵', en: 'cloud' },
    { e: '🌳', zh: '大树', en: 'tree' },
    { e: '🌸', zh: '花朵', en: 'flower' },
    { e: '🍄', zh: '蘑菇', en: 'mushroom' },
    { e: '🏠', zh: '房子', en: 'house' },
    { e: '🚗', zh: '汽车', en: 'car' },
    { e: '🚀', zh: '火箭', en: 'rocket' },
    { e: '✈️', zh: '飞机', en: 'plane' },
    { e: '⛵', zh: '帆船', en: 'sailboat' },
    { e: '🚲', zh: '自行车', en: 'bike' },
    { e: '🐱', zh: '小猫', en: 'cat' },
    { e: '🐶', zh: '小狗', en: 'dog' },
    { e: '🐰', zh: '兔子', en: 'rabbit' },
    { e: '🐼', zh: '熊猫', en: 'panda' },
    { e: '🦋', zh: '蝴蝶', en: 'butterfly' },
    { e: '🐝', zh: '蜜蜂', en: 'bee' },
    { e: '🐢', zh: '乌龟', en: 'turtle' },
    { e: '🐧', zh: '企鹅', en: 'penguin' },
    { e: '🍉', zh: '西瓜', en: 'watermelon' },
    { e: '🍌', zh: '香蕉', en: 'banana' },
    { e: '🍓', zh: '草莓', en: 'strawberry' },
    { e: '🍰', zh: '蛋糕', en: 'cake' },
    { e: '🍦', zh: '冰淇淋', en: 'icecream' },
    { e: '🍔', zh: '汉堡', en: 'burger' },
    { e: '🍜', zh: '面条', en: 'noodles' },
    { e: '☕', zh: '咖啡', en: 'coffee' },
    { e: '🎈', zh: '气球', en: 'balloon' },
    { e: '🎁', zh: '礼物', en: 'gift' },
    { e: '🎂', zh: '生日蛋糕', en: 'birthday cake' },
    { e: '🎸', zh: '吉他', en: 'guitar' },
    { e: '🎹', zh: '钢琴', en: 'piano' },
    { e: '⚽', zh: '足球', en: 'football' },
    { e: '🏀', zh: '篮球', en: 'basketball' },
    { e: '🏆', zh: '奖杯', en: 'trophy' },
    { e: '☂️', zh: '雨伞', en: 'umbrella' },
    { e: '🕯️', zh: '蜡烛', en: 'candle' },
    { e: '🎩', zh: '帽子', en: 'hat' },
    { e: '👓', zh: '眼镜', en: 'glasses' },
    { e: '🐾', zh: '猫爪', en: 'paw print' },
    { e: '🧶', zh: '毛线球', en: 'yarn ball' },
    { e: '☃️', zh: '雪人', en: 'snowman' },
    { e: '🔔', zh: '铃铛', en: 'bell' },
  ];

  var PALETTE = ['#2b2438', '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
  var BRUSH_SIZES = [3, 6, 11];
  var EMOTE_ITEMS = [
    { id: 'hi', label: '👋 打招呼' },
    { id: 'cute', label: '✨ 好可爱' },
    { id: 'coffee', label: '☕ 歇一下' },
    { id: 'bye', label: '👋 先撤啦' },
  ];
  var COMBO_MAX_POINTS = 12;
  var STROKE_HZ = 20;
  var STROKE_INTERVAL_MS = 1000 / STROKE_HZ;
  var ROUND_LIMIT_MS = 180000;
  var STATS_KEY = 'dual_paint_guess_stats_v1';
  var PAW_ANIM_MS = 520;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function round3(v) {
    return Math.round(v * 1000) / 1000;
  }

  function nowMs() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatTime(ms) {
    var sec = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function safeWordText(idx, field) {
    var w = WORDS[idx];
    if (!w) return '???';
    return field === 'en' ? w.en : w.zh;
  }

  function buildChoices(correctId, count) {
    var set = [correctId];
    var guard = 0;
    while (set.length < count && guard < 200) {
      guard += 1;
      var pick = Math.floor(Math.random() * WORDS.length);
      if (set.indexOf(pick) === -1) set.push(pick);
    }
    for (var i = set.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = set[i];
      set[i] = set[j];
      set[j] = t;
    }
    return set;
  }

  // ===========================================================================
  // 2. WEB AUDIO (pencil scratch + chimes, fully synthesized offline)
  // ===========================================================================

  function createPaintAudio(isMuted) {
    var ctx = null;

    function ensureCtx() {
      if (isMuted()) return null;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!ctx && typeof Ctor === 'function') {
        try {
          ctx = new Ctor();
        } catch (_e) {
          return null;
        }
      }
      if (ctx && ctx.state === 'suspended') {
        try {
          Promise.resolve(ctx.resume()).catch(function () {});
        } catch (_e) {
          // ignore
        }
      }
      return ctx;
    }

    function tone(freq, startAt, dur, type, vol) {
      var ac = ensureCtx();
      if (!ac) return;
      var t0 = ac.currentTime + startAt;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function playScratch() {
      var ac = ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 + Math.random() * 180, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.055);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    function playCheer() {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i * 0.075, 0.34, 'sine', 0.15);
      }
    }

    function playWrong() {
      tone(240, 0, 0.16, 'triangle', 0.13);
      tone(180, 0.09, 0.2, 'triangle', 0.1);
    }

    function playNotice() {
      tone(700, 0, 0.1, 'sine', 0.11);
      tone(920, 0.07, 0.14, 'sine', 0.1);
    }

    function playPick() {
      tone(884, 0, 0.12, 'sine', 0.1);
    }

    function dispose() {
      if (ctx) {
        try {
          Promise.resolve(ctx.close()).catch(function () {});
        } catch (_e) {
          // ignore
        }
        ctx = null;
      }
    }

    return {
      playScratch: playScratch,
      playCheer: playCheer,
      playWrong: playWrong,
      playNotice: playNotice,
      playPick: playPick,
      dispose: dispose,
    };
  }

  // ===========================================================================
  // 3. SPRITE HELPERS (real 2D/3D avatar & paw sprites from the host)
  // ===========================================================================

  var pawSpriteCache = {};
  var avatarSpriteCache = {};

  function isImageDataUrl(v) {
    return typeof v === 'string' && v.indexOf('data:image/') === 0;
  }

  function loadAvatarSprite(url) {
    if (!isImageDataUrl(url)) return null;
    var entry = avatarSpriteCache[url];
    if (!entry) {
      var img = new Image();
      img.onload = function () {
        entry.ready = true;
      };
      img.src = url;
      entry = { img: img, ready: false };
      avatarSpriteCache[url] = entry;
    }
    return entry.ready && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  function loadPawSprite(url) {
    if (!isImageDataUrl(url)) return null;
    var entry = pawSpriteCache[url];
    if (!entry) {
      var img = new Image();
      img.onload = function () {
        entry.ready = true;
      };
      img.src = url;
      entry = { img: img, ready: false };
      pawSpriteCache[url] = entry;
    }
    return entry.ready && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  // ===========================================================================
  // 4. GAME MODULE FACTORY
  // ===========================================================================

  function createPaintModule() {
    var mounted = false;
    var rootEl = null;
    var cfg = null;
    var audio = null;
    var resizeObs = null;

    var canvas = null;
    var ctx = null;
    var pawLayer = null;
    var pawCtx = null;
    var dpr = 1;
    var cssW = 360;
    var cssH = 360;

    // Round state
    var roundSeq = 1;
    var phase = 'idle'; // 'idle' | 'picking' | 'drawing' | 'ended'
    var artistIsSelf = true;
    var wordIdx = 0;
    var choices = [];
    var roundDeadline = 0;
    var roundTimer = null;

    var strokes = [];
    var liveStroke = null;
    var strokesDirty = false;
    var boardVersion = 0;
    var strokeHandlersBound = false;
    var activePointerId = null;

    // Drawing tools
    var activeColor = PALETTE[0];
    var activeSizeIdx = 1;

    // Guessing
    var guessPickedIdx = -1;
    var guessWrongIds = {};
    var guessState = 'none'; // 'none' | 'wrong' | 'right'
    var guessMsg = '';
    var revealedWord = true;
    var resultInfo = null;
    var waitingPeer = false;
    var waitingInvited = false;

    // Paw animation overlay
    var pawAnim = null;

    // Outgoing stroke streaming (20 Hz)
    var pendingPackets = [];
    var flushTimer = null;
    var lastFlushAt = 0;

    // Path instrumentation for solo AI
    var aiPath = [];
    var aiStrokeTargetCount = 0;
    var aiEvalTimer = null;

    // Moods & bubbles
    var selfMood = 'normal';
    var peerMood = 'normal';
    var selfMoodTimer = null;
    var peerMoodTimer = null;
    var selfBubbleTimer = null;
    var peerBubbleTimer = null;

    // DOM refs
    var el = {};

    function safeSend(payload) {
      if (!cfg || typeof cfg.sendRelay !== 'function') return;
      try {
        cfg.sendRelay(payload);
      } catch (_e) {
        // ignore
      }
    }

    function playNotice() {
      if (audio) audio.playNotice();
    }

    // ---------- canvas sizing ----------

    function syncCanvasSize() {
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(120, Math.round(rect.width));
      var h = Math.max(120, Math.round(rect.height));
      var nextDpr = Math.min(2, window.devicePixelRatio || 1);
      if (w === cssW && h === cssH && nextDpr === dpr) return;
      cssW = w;
      cssH = h;
      dpr = nextDpr;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (pawLayer) {
        pawLayer.width = Math.round(cssW * dpr);
        pawLayer.height = Math.round(cssH * dpr);
      }
      strokesDirty = true;
      renderCanvasFrame();
    }

    function layoutCanvas() {
      syncCanvasSize();
    }

    // ---------- stroke rendering ----------

    function strokeStyleFor(item) {
      return {
        color: item.c,
        size: clamp(Number(item.s) || 1, 1, 3),
      };
    }

    function drawSegment(g, item, from, to, widthScale) {
      var st = strokeStyleFor(item);
      var w = BRUSH_SIZES[st.size - 1] * (widthScale || 1);
      g.strokeStyle = st.color;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(from.x * cssW, from.y * cssH);
      g.lineTo(to.x * cssW, to.y * cssH);
      g.stroke();
    }

    function drawDot(g, item, pt) {
      var st = strokeStyleFor(item);
      var r = (BRUSH_SIZES[st.size - 1] * 0.5) || 1.5;
      g.fillStyle = st.color;
      g.beginPath();
      g.arc(pt.x * cssW, pt.y * cssH, r, 0, Math.PI * 2);
      g.fill();
    }

    function redrawBoard() {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = '#fffdfb';
      ctx.fillRect(0, 0, cssW, cssH);

      for (var i = 0; i < strokes.length; i++) {
        var s = strokes[i];
        if (!s.pts || !s.pts.length) continue;
        if (s.pts.length === 1) {
          drawDot(ctx, s, s.pts[0]);
          continue;
        }
        for (var j = 1; j < s.pts.length; j++) {
          drawSegment(ctx, s, s.pts[j - 1], s.pts[j], 1);
        }
      }

      if (liveStroke && liveStroke.pts.length) {
        if (liveStroke.pts.length === 1) {
          drawDot(ctx, liveStroke, liveStroke.pts[0]);
        } else {
          for (var k = 1; k < liveStroke.pts.length; k++) {
            drawSegment(ctx, liveStroke, liveStroke.pts[k - 1], liveStroke.pts[k], 1);
          }
        }
      }
    }

    function startPawAnim(isSelf) {
      pawAnim = { isSelf: Boolean(isSelf), start: nowMs() };
    }

    function drawPawOverlay() {
      if (!pawCtx || !pawLayer) return;
      pawCtx.setTransform(1, 0, 0, 1, 0, 0);
      pawCtx.clearRect(0, 0, pawLayer.width, pawLayer.height);
      if (!pawAnim) return;
      var elapsed = nowMs() - pawAnim.start;
      if (elapsed >= PAW_ANIM_MS) {
        pawAnim = null;
        return;
      }
      var u = clamp(elapsed / PAW_ANIM_MS, 0, 1);
      var enter = Math.sin(clamp(u / 0.35, 0, 1) * Math.PI * 0.5);
      var leave = u > 0.62 ? (u - 0.62) / 0.38 : 0;
      var alpha = Math.min(enter, 1) * (1 - leave);
      var fromX = pawAnim.isSelf ? -70 : cssW + 70;
      var toX = pawAnim.isSelf ? cssW * 0.42 : cssW * 0.58;
      var px = fromX + (toX - fromX) * enter + (pawAnim.isSelf ? -50 : 50) * leave;
      var py = cssH - 34 - Math.sin(u * Math.PI) * 16;

      var url = pawAnim.isSelf ? (cfg && cfg.hostPawDataUrl) : (cfg && cfg.peerPawDataUrl);
      var sprite = loadPawSprite(url);
      pawCtx.save();
      pawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pawCtx.globalAlpha = clamp(alpha, 0, 1);
      if (sprite) {
        var side = 82;
        pawCtx.translate(px, py);
        if (!pawAnim.isSelf) pawCtx.scale(-1, 1);
        pawCtx.drawImage(sprite, -side * 0.5, -side * 0.62, side, side * 1.18);
      } else {
        var col = pawAnim.isSelf ? '#ff8fb5' : '#8ea4ff';
        pawCtx.fillStyle = col;
        pawCtx.beginPath();
        pawCtx.ellipse(px, py, 26, 18, -0.4, 0, Math.PI * 2);
        pawCtx.fill();
        pawCtx.beginPath();
        pawCtx.arc(px + (pawAnim.isSelf ? 22 : -22), py - 6, 11, 0, Math.PI * 2);
        pawCtx.fill();
      }
      pawCtx.restore();
    }

    function renderCanvasFrame() {
      if (strokesDirty) {
        strokesDirty = false;
        redrawBoard();
      }
      drawPawOverlay();
    }

    // ---------- guess word masking ----------

    function maskedLabel(idx) {
      var w = WORDS[idx];
      if (!w) return '? ? ?';
      var n = Math.max(2, w.zh.length);
      var out = [];
      for (var i = 0; i < n; i++) out.push('?');
      return out.join(' ');
    }

    // ---------- round lifecycle ----------

    function clearRoundTimers() {
      if (roundTimer) {
        clearInterval(roundTimer);
        roundTimer = null;
      }
      if (aiEvalTimer) {
        clearTimeout(aiEvalTimer);
        aiEvalTimer = null;
      }
    }

    function clearTransientRoundState() {
      clearRoundTimers();
      strokes = [];
      liveStroke = null;
      activePointerId = null;
      strokesDirty = true;
      boardVersion = 0;
      guessPickedIdx = -1;
      guessWrongIds = {};
      guessState = 'none';
      guessMsg = '';
      revealedWord = true;
      resultInfo = null;
      aiPath = [];
      aiStrokeTargetCount = 0;
      pendingPackets = [];
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      // Immediately wipe both canvases so a new round never inherits old strokes
      renderCanvasFrame();
    }

    function stopDrawingStream() {
      pendingPackets = [];
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      liveStroke = null;
      activePointerId = null;
    }

    function startRoundClock() {
      roundDeadline = nowMs() + ROUND_LIMIT_MS;
      if (roundTimer) clearInterval(roundTimer);
      roundTimer = setInterval(function () {
        if (!mounted || phase !== 'drawing') return;
        if (nowMs() >= roundDeadline) {
          if (artistIsSelf && !isSoloMode()) {
            // The artist (either host or guest) ends the round and tells the guesser
            safeSend({ t: 'pg_skip', r: roundSeq });
          }
          finishRound(0, -1, 0);
        } else {
          renderClockOnly();
        }
      }, 500);
    }

    function renderClockOnly() {
      if (!el.clock) return;
      if (phase !== 'drawing') {
        el.clock.textContent = '';
        return;
      }
      el.clock.textContent = '⏱ ' + formatTime(roundDeadline - nowMs());
    }

    function beginRound(artistSelf, nextWordIdx2, nextRound) {
      clearTransientRoundState();
      phase = 'drawing';
      artistIsSelf = Boolean(artistSelf);
      wordIdx = clamp(Number(nextWordIdx2) || 0, 0, WORDS.length - 1);
      if (typeof nextRound === 'number' && nextRound > 0) roundSeq = nextRound;
      revealedWord = artistIsSelf;
      activePointerId = null;
      render();
      startRoundClock();
      if (!artistIsSelf) {
        // Guesser gets the artist-chosen 3 numbered options (synced via pg_d.g)
        if (!Array.isArray(choices) || choices.length !== 3) choices = buildChoices(wordIdx, 3);
        if (choices.indexOf(wordIdx) === -1) choices = buildChoices(wordIdx, 3);
        render();
      }
      if (isSoloMode()) {
        scheduleSoloAi();
      }
      playNotice();
    }

    function scheduleSoloAi() {
      // Solo fallback: the "AI cat" scribbles an abstract path while the user guesses
      if (!isSoloMode()) return;
      if (artistIsSelf) return;
      aiPath = [];
      aiStrokeTargetCount = 4;
      var aiColor = PALETTE[(roundSeq + 2) % PALETTE.length];
      var aiSize = 1 + (roundSeq % 2);
      var step = 0;
      var totalSteps = 20;
      aiEvalTimer = setInterval(function () {
        if (!mounted || phase !== 'drawing' || artistIsSelf) return;
        step += 1;
        if (step > totalSteps) {
          clearInterval(aiEvalTimer);
          aiEvalTimer = null;
          return;
        }
        var t = step / totalSteps;
        var n = WORDS.length;
        var seedAngle = ((wordIdx + 1) * 1.7 + t * Math.PI * 2.1);
        var r = 0.16 + 0.07 * Math.sin(t * Math.PI * 3);
        var p = {
          x: clamp(0.5 + Math.cos(seedAngle) * r * 1.3, 0.08, 0.92),
          y: clamp(0.5 + Math.sin(seedAngle) * r, 0.08, 0.92),
        };
        if (step % 5 === 1) {
          strokes.push({ c: aiColor, s: aiSize, pts: [p] });
        } else {
          var last = strokes[strokes.length - 1];
          if (last) last.pts.push(p);
        }
        aiPath.push(p);
        strokesDirty = true;
        renderCanvasFrame();
        if (n <= 0) return;
      }, 45);
    }

    function finishRound(guessedRight, guessedWordIdx, guesserElapsedMs) {
      if (phase === 'ended' && resultInfo) return;
      clearRoundTimers();
      stopDrawingStream();
      phase = 'ended';
      revealedWord = true;
      var correct = guessedRight === 1;
      var points = correct ? Math.max(1, COMBO_MAX_POINTS - Math.floor(guesserElapsedMs / 15000)) : 0;
      resultInfo = {
        correct: correct,
        wordIdx: wordIdx,
        points: points,
        by: artistIsSelf ? 'peer' : 'self',
      };
      nextArtistIsSelf = !artistIsSelf;
      nextWordIdx = Math.floor(Math.random() * WORDS.length);
      if (correct) {
        // Both cats (local + the peer's cat on their side) celebrate at the same moment
        startPawAnim(true);
        setMood('self', 'happy', 2600);
        setMood('peer', 'happy', 2600);
        showBubble('self', '🎉 猜对啦，双猫欢呼！', 2600);
        showBubble('peer', '🎉 猜对啦，喵~', 2600);
        if (cfg && typeof cfg.onRoundResult === 'function') cfg.onRoundResult('right');
        if (audio) audio.playCheer();
      } else {
        if (cfg && typeof cfg.onRoundResult === 'function') cfg.onRoundResult('wrong');
        if (audio) audio.playWrong();
      }
      render();
    }

    function handleRoundWin(payload) {
      if (phase === 'ended') return;
      var elapsed = Number(payload.t2 != null ? payload.t2 : payload.t) || 0;
      finishRound(1, wordIdx, elapsed);
    }

    function giveUpRound() {
      if (phase !== 'drawing' || !artistIsSelf) return;
      if (isSoloMode()) {
        finishRound(0, -1, 0);
        return;
      }
      // Tell the guesser the round ended; both sides switch artist for the next round
      safeSend({ t: 'pg_skip', r: roundSeq });
      finishRound(0, -1, 0);
    }

    var nextArtistIsSelf = true;
    var nextWordIdx = 0;

    function nextRoundAfterEnd() {
      if (phase !== 'ended') return;
      var nextWord = nextWordIdx;
      if (isSoloMode()) {
        beginRound(nextArtistIsSelf, nextWord, roundSeq + 1);
        return;
      }
      roundSeq += 1;
      var actorIsNextArtist = nextArtistIsSelf;
      safeSend({ t: 'pg_next', r: roundSeq, t3: actorIsNextArtist ? 1 : 0 });
      if (actorIsNextArtist) {
        offerPickChoices(nextWord);
      } else {
        clearTransientRoundState();
        phase = 'idle';
        revealedWord = false;
        render();
      }
    }

    function offerPickChoices(correctWord) {
      clearTransientRoundState();
      phase = 'picking';
      artistIsSelf = true;
      choices = buildChoices(correctWord, 3);
      wordIdx = correctWord;
      revealedWord = true;
      render();
      playPickSound();
    }

    function playPickSound() {
      if (audio) audio.playPick();
    }

    function pickWord(choiceIdx) {
      if (phase !== 'picking' || !artistIsSelf) return;
      var w = choices[choiceIdx];
      if (typeof w !== 'number') return;
      var pickedChoices = choices.slice();
      wordIdx = w;
      if (isSoloMode()) {
        beginRound(true, wordIdx, roundSeq + 1);
        return;
      }
      roundSeq += 1;
      var cFlag = cfg && cfg.role === 'host' ? 1 : 0;
      beginRound(true, wordIdx, roundSeq);
      safeSend({ t: 'pg_d', r: roundSeq, w: wordIdx, c: cFlag, g: pickedChoices });
    }

    function isSoloMode() {
      return !cfg || typeof cfg.sendRelay !== 'function';
    }

    // ---------- 20 Hz stroke streaming ----------

    function localToNorm(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
      var y = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
      return { x: clamp(round3(x), 0, 1), y: clamp(round3(y), 0, 1) };
    }

    function enqueuePacket(pkt) {
      if (isSoloMode()) return;
      pendingPackets.push(pkt);
      if (pendingPackets.length > 48) pendingPackets.splice(0, pendingPackets.length - 48);
      scheduleFlush();
    }

    function scheduleFlush() {
      if (flushTimer) return;
      var wait = Math.max(0, STROKE_INTERVAL_MS - (nowMs() - lastFlushAt));
      flushTimer = setTimeout(flushPackets, wait);
    }

    function flushPackets() {
      flushTimer = null;
      if (!mounted || isSoloMode()) {
        pendingPackets = [];
        return;
      }
      while (pendingPackets.length) {
        var room = pendingPackets.length > 8 ? 8 : pendingPackets.length;
        var batch = pendingPackets.splice(0, room);
        lastFlushAt = nowMs();
        try {
          safeSend({ t: 'pg_s', r: roundSeq, v: boardVersion, b: batch });
        } catch (_e) {
          // drop on error
        }
        if (pendingPackets.length) {
          flushTimer = setTimeout(flushPackets, STROKE_INTERVAL_MS);
          return;
        }
      }
    }

    // ---------- pointer input ----------

    function onPointerDown(ev) {
      if (phase !== 'drawing' || !artistIsSelf || !canvas) return;
      if (ev.button != null && ev.button !== 0 && ev.pointerType === 'mouse') return;
      activePointerId = ev.pointerId;
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (_e) {
        // ignore
      }
      var p = localToNorm(ev.clientX, ev.clientY);
      liveStroke = { c: activeColor, s: activeSizeIdx + 1, pts: [p] };
      strokesDirty = true;
      enqueuePacket({ k: 'b', z: activeSizeIdx + 1, h: activeColor.replace('#', ''), x: p.x, y: p.y });
      renderCanvasFrame();
      if (audio) audio.playScratch();
      ev.preventDefault();
    }

    function onPointerMove(ev) {
      if (!liveStroke || ev.pointerId !== activePointerId) return;
      if (phase !== 'drawing' || !artistIsSelf) return;
      var p = localToNorm(ev.clientX, ev.clientY);
      var last = liveStroke.pts[liveStroke.pts.length - 1];
      if (last && Math.abs(last.x - p.x) < 0.0015 && Math.abs(last.y - p.y) < 0.0015) return;
      liveStroke.pts.push(p);
      strokesDirty = true;
      enqueuePacket({ k: 'm', x: p.x, y: p.y });
      renderCanvasFrame();
      ev.preventDefault();
    }

    function onPointerUp(ev) {
      if (!liveStroke || ev.pointerId !== activePointerId) return;
      activePointerId = null;
      strokes.push(liveStroke);
      liveStroke = null;
      strokesDirty = true;
      enqueuePacket({ k: 'e' });
      renderCanvasFrame();
      if (ev && ev.preventDefault) ev.preventDefault();
    }

    function bindCanvasEvents() {
      if (strokeHandlersBound || !canvas) return;
      strokeHandlersBound = true;
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('pointerleave', function (ev) {
        if (liveStroke && ev.pointerId === activePointerId && !canvas.hasPointerCapture(ev.pointerId)) {
          onPointerUp(ev);
        }
      });
    }

    // ---------- remote stroke application ----------

    function normalizeHex(raw) {
      if (typeof raw !== 'string') return '';
      var clean = raw.replace(/[^0-9a-fA-F]/g, '');
      return clean.length === 6 ? '#' + clean : '';
    }

    function openRemoteStroke(pkt, at) {
      var hex = normalizeHex(pkt.h != null ? pkt.h : pkt.hex);
      if (!hex) return false;
      var s = {
        c: hex,
        s: clamp(Number(pkt.z != null ? pkt.z : pkt.c) || 1, 1, 3),
        pts: [{ x: clamp(Number(pkt.x) || 0, 0, 1), y: clamp(Number(pkt.y) || 0, 0, 1) }],
        at: at,
      };
      strokes.push(s);
      return true;
    }

    function extendRemoteStroke(pkt, at) {
      var s = strokes[strokes.length - 1];
      var changed = false;
      var k = pkt && pkt.k ? String(pkt.k).charAt(0) : '';
      if (k === 'b') return openRemoteStroke(pkt, at);
      if (k === 'm' && s && s.pts) {
        s.pts.push({ x: clamp(Number(pkt.x) || 0, 0, 1), y: clamp(Number(pkt.y) || 0, 0, 1) });
        return true;
      }
      if (k === 'e' && s) {
        s.endAt = at;
        return true;
      }
      return changed;
    }

    function applyRemoteBatch(pkt) {
      if (!pkt || typeof pkt !== 'object') return;
      var at = nowMs();
      var r = Number(pkt.r);
      if (r && r !== roundSeq) return;
      if (pkt.v != null && Number(pkt.v) < boardVersion) return;
      var applied = false;
      if (Array.isArray(pkt.b)) {
        for (var i = 0; i < pkt.b.length; i++) {
          var item = pkt.b[i];
          if (!item || typeof item !== 'object') continue;
          if (extendRemoteStroke(item, at)) applied = true;
        }
      } else {
        applied = extendRemoteStroke(pkt, at);
      }
      if (!applied) return;
      strokesDirty = true;
      renderCanvasFrame();
      if (audio && Math.random() < 0.3) {
        // moderate rate to avoid audio noise
        audio.playScratch();
      }
    }

    // Full-board snapshot (used after the artist clears or undoes a stroke).
    // Format: { t: 'pg_c', r, n, s: [{ h: 'rrggbb', z: size, p: [x2, y2, x2, y2, ...] }, ...] }
    function applyBoardSnapshot(msg) {
      if (!Array.isArray(msg.s)) {
        // Empty board (clear)
        strokes = [];
        liveStroke = null;
        strokesDirty = true;
        renderCanvasFrame();
        return;
      }
      var rebuilt = [];
      for (var i = 0; i < msg.s.length; i++) {
        var item = msg.s[i];
        if (!item || typeof item !== 'object') continue;
        var hex = typeof item.h === 'string' ? '#' + item.h.replace(/[^0-9a-fA-F]/g, '') : '';
        if (!hex || hex.length !== 7) continue;
        var flat = Array.isArray(item.p) ? item.p : [];
        var pts = [];
        for (var j = 0; j + 1 < flat.length; j += 2) {
          var fx = Number(flat[j]);
          var fy = Number(flat[j + 1]);
          if (Number.isFinite(fx) && Number.isFinite(fy)) {
            pts.push({ x: clamp(fx / 100, 0, 1), y: clamp(fy / 100, 0, 1) });
          }
        }
        if (!pts.length) continue;
        rebuilt.push({ c: hex, s: clamp(Number(item.z) || 1, 1, 3), pts: pts });
      }
      strokes = rebuilt;
      liveStroke = null;
      strokesDirty = true;
      renderCanvasFrame();
    }

    // ---------- guessing ----------

    function submitGuess(choiceIdx) {
      if (phase !== 'drawing' || artistIsSelf) return;
      if (guessState === 'right') return;
      var pickedWord = choices[choiceIdx];
      if (typeof pickedWord !== 'number') return;
      if (guessWrongIds[pickedWord]) return;
      var elapsed = Math.max(0, ROUND_LIMIT_MS - (roundDeadline - nowMs()));
      if (isSoloMode()) {
        if (pickedWord === wordIdx) {
          finishRound(1, wordIdx, elapsed);
        } else {
          guessWrongIds[pickedWord] = true;
          guessState = 'wrong';
          guessMsg = '再想想，不是这个哦~';
          if (audio) audio.playWrong();
          render();
        }
        return;
      }
      safeSend({ t: 'pg_g', r: roundSeq, w: pickedWord, t2: Math.round(elapsed) });
      guessState = 'none';
      guessMsg = '已提交答案，等待画手揭晓…';
      render();
    }

    // ---------- remote relay ----------

    function handleStart(payload) {
      if (payload && typeof payload.r === 'number') roundSeq = payload.r;
      if (isSoloMode()) {
        // Solo fallback: start directly as the artist
        offerPickChoices(Math.floor(Math.random() * WORDS.length));
        return;
      }
      if (cfg && cfg.role === 'host') {
        // The host is the artist for the first round and picks 1 of 3
        offerPickChoices(Math.floor(Math.random() * WORDS.length));
      } else {
        // Guest waits for the host's pg_d (word id + 3 guess options)
        clearTransientRoundState();
        phase = 'idle';
        revealedWord = false;
        artistIsSelf = false;
        choices = [];
        render();
        playNotice();
      }
    }

    function handleRemoteRelay(msg) {
      if (!mounted || !msg || typeof msg !== 'object') return;
      var t = String(msg.t || '');

      if (t === 'pg_start') {
        handleStart(msg);
        return;
      }

      if (t === 'pg_d') {
        var dRound = Number(msg.r) || roundSeq;
        if (typeof msg.w !== 'number' || msg.w < 0 || msg.w >= WORDS.length) return;
        if (msg.c === 1 || msg.c === 0) {
          if (dRound !== roundSeq && phase === 'drawing' && artistIsSelf) {
            // stale duplicate of our own pick
            return;
          }
          // The peer picked a word: the SENDER is the artist and WE are the guesser.
          roundSeq = dRound;
          var syncedChoices = null;
          if (Array.isArray(msg.g) && msg.g.length === 3) {
            syncedChoices = msg.g.map(function (v) {
              return clamp(Number(v) || 0, 0, WORDS.length - 1);
            });
          }
          beginRound(false, msg.w, roundSeq);
          if (syncedChoices) {
            choices = syncedChoices;
            render();
          }
        }
        safeSend({ t: 'pg_a', r: roundSeq, ok: 1 });
        return;
      }

      if (t === 'pg_a') {
        return;
      }

      if (t === 'pg_s') {
        if (phase !== 'drawing') return;
        if (Number(msg.r) && Number(msg.r) !== roundSeq) return;
        if (msg.v != null && Number(msg.v) < boardVersion) return;
        applyRemoteBatch(msg);
        return;
      }

      if (t === 'pg_c') {
        // Artist cleared or rewound the board: rebuild from the synced snapshot
        if (phase !== 'drawing' || artistIsSelf) return;
        if (Number(msg.r) && Number(msg.r) !== roundSeq) return;
        var snapV = msg.v != null ? Number(msg.v) : null;
        if (snapV != null && snapV < boardVersion) return;
        if (snapV != null) boardVersion = snapV;
        applyBoardSnapshot(msg);
        return;
      }

      if (t === 'pg_g') {
        // Artist receives the guess
        if (phase !== 'drawing' || !artistIsSelf) return;
        if (Number(msg.r) && Number(msg.r) !== roundSeq) return;
        var guessed = Number(msg.w);
        if (guessed === wordIdx) {
          safeSend({ t: 'pg_y', r: roundSeq, t2: Number(msg.t2) || 0 });
          handleRoundWin({ t2: Number(msg.t2) || 0 });
        } else {
          safeSend({ t: 'pg_n', r: roundSeq, w: guessed });
        }
        return;
      }

      if (t === 'pg_y') {
        // Correct guess broadcast: both cats cheer together
        if (phase === 'drawing' || phase === 'ended') {
          handleRoundWin({ t2: Number(msg.t2) || 0 });
        }
        return;
      }

      if (t === 'pg_skip') {
        // Artist gave up (or timed out): the round ends for the guesser too
        if (Number(msg.r) && Number(msg.r) !== roundSeq) return;
        if (phase === 'drawing') finishRound(0, -1, 0);
        return;
      }

      if (t === 'pg_n') {
        if (phase !== 'drawing' || artistIsSelf) return;
        var wrongWord = Number(msg.w);
        if (typeof wrongWord === 'number') guessWrongIds[wrongWord] = true;
        guessState = 'wrong';
        guessMsg = '画手说不是这个哦，再猜猜~';
        if (cfg && typeof cfg.onRoundResult === 'function') cfg.onRoundResult('wrong');
        if (audio) audio.playWrong();
        render();
        return;
      }

      if (t === 'pg_em') {
        var emId = String(msg.id || '');
        var emo = { hi: '👋', cute: '✨', coffee: '☕', bye: '👋' };
        if (emo[emId]) showBubble('peer', '对手：' + emo[emId] + ' ' + emLabel(emId), 2400);
        return;
      }

      if (t === 'pg_next') {
        // Peer pressed "next round": roundSeq and actor flag are authoritative
        roundSeq = Math.max(roundSeq, Number(msg.r) || roundSeq + 1);
        var actorIsArtist = Boolean(msg.t3);
        if (!mounted || isSoloMode()) return;
        nextArtistIsSelf = actorIsArtist;
        nextWordIdx = Math.floor(Math.random() * WORDS.length);
        if (actorIsArtist) {
          // Peer is the next artist and will send pg_d
          clearTransientRoundState();
          phase = 'idle';
          revealedWord = false;
          render();
        } else {
          offerPickChoices(nextWordIdx);
        }
        return;
      }

      if (t === 'pg_exit') {
        detachLive('🚪 好友已结束本次双猫你画我猜~');
        if (cfg && typeof cfg.onPeerExited === 'function') cfg.onPeerExited();
        return;
      }
    }

    function emLabel(id) {
      if (id === 'hi') return '哈喽！';
      if (id === 'cute') return '画得好可爱！';
      if (id === 'coffee') return '歇一下喝口水~';
      return '先撤啦~';
    }

    // ---------- participant & UI state ----------

    function showBubble(who, text, ms) {
      var bubbleEl = who === 'self' ? el.selfBubble : el.peerBubble;
      if (!bubbleEl) return;
      bubbleEl.textContent = text;
      bubbleEl.classList.add('show');
      var timerKey = who === 'self' ? 'selfBubbleTimer' : 'peerBubbleTimer';
      if (selfBubbleTimer && who === 'self') clearTimeout(selfBubbleTimer);
      if (peerBubbleTimer && who === 'peer') clearTimeout(peerBubbleTimer);
      var timer = setTimeout(function () {
        bubbleEl.classList.remove('show');
      }, ms || 2400);
      if (timerKey === 'selfBubbleTimer') selfBubbleTimer = timer;
      else peerBubbleTimer = timer;
    }

    function setMood(who, mood, durationMs) {
      var avEl = who === 'self' ? el.selfAvatar : el.peerAvatar;
      if (!avEl) return;
      avEl.classList.toggle('mood-happy', mood === 'happy');
      if (who === 'self') {
        selfMood = mood;
        if (selfMoodTimer) clearTimeout(selfMoodTimer);
        if (durationMs) {
          selfMoodTimer = setTimeout(function () {
            avEl.classList.remove('mood-happy');
            selfMood = 'normal';
          }, durationMs);
        }
      } else {
        peerMood = mood;
        if (peerMoodTimer) clearTimeout(peerMoodTimer);
        if (durationMs) {
          peerMoodTimer = setTimeout(function () {
            avEl.classList.remove('mood-happy');
            peerMood = 'normal';
          }, durationMs);
        }
      }
    }

    function applyAvatar(avEl, url, breed) {
      if (!avEl) return;
      var sprite = loadAvatarSprite(url);
      var existingImg = avEl.querySelector('img');
      if (sprite && existingImg) {
        if (existingImg.src !== url) existingImg.src = url;
        return;
      }
      var fallback = avEl.querySelector('.pg-avatar-fallback');
      if (sprite) {
        if (fallback) fallback.remove();
        existingImg = document.createElement('img');
        existingImg.alt = '';
        existingImg.src = url;
        avEl.appendChild(existingImg);
        return;
      }
      if (existingImg) existingImg.remove();
      if (!fallback) {
        fallback = document.createElement('span');
        fallback.className = 'pg-avatar-fallback';
        fallback.textContent = breed === 'black' ? '🐈‍⬛' : '🐈';
        avEl.appendChild(fallback);
      }
    }

    function updateParticipants(patch) {
      if (!patch) return;
      if (typeof patch.hostAvatarDataUrl === 'string' && cfg) cfg.hostAvatarDataUrl = patch.hostAvatarDataUrl;
      if (typeof patch.hostPawDataUrl === 'string' && cfg) cfg.hostPawDataUrl = patch.hostPawDataUrl;
      if (typeof patch.waitingInvited === 'boolean') waitingInvited = patch.waitingInvited;
      if (typeof patch.waitingPeer === 'boolean') waitingPeer = patch.waitingPeer;
      if (typeof patch.selfNick === 'string' && cfg) cfg.hostNick = patch.selfNick;
      if (typeof patch.selfBreed === 'string' && cfg) cfg.hostBreed = patch.selfBreed;
      if (typeof patch.peerNick === 'string' && cfg) cfg.peerNick = patch.peerNick;
      if (typeof patch.peerBreed === 'string' && cfg) cfg.peerBreed = patch.peerBreed;
      if (typeof patch.peerAvatarDataUrl === 'string' && cfg) cfg.peerAvatarDataUrl = patch.peerAvatarDataUrl;
      if (typeof patch.peerPawDataUrl === 'string' && cfg) cfg.peerPawDataUrl = patch.peerPawDataUrl;
      if (patch.room && typeof patch.room === 'object' && cfg) cfg.room = patch.room;
      if (mounted) render();
    }

    // ---------- render ----------

    function isMyTurnToGuess() {
      return phase === 'drawing' && !artistIsSelf;
    }

    function roleLabel(who) {
      if (cfg && cfg.waitingPeer) return who === 'self' ? '等待中' : '等待加入';
      if (phase === 'picking') return who === 'self' ? '🎨 正在选词' : '✏️ 准备中';
      if (phase === 'drawing') {
        var artistSelf = artistIsSelf;
        if (who === 'self') {
          if (isSoloMode()) return artistSelf ? '✏️ 你来画' : '🤖 AI 陪画中';
          return artistSelf ? '✏️ 画手' : '🔍 猜手';
        }
        if (isSoloMode()) return '🤖 AI 小猫';
        return artistSelf ? '🔍 猜手' : '✏️ 画手';
      }
      if (phase === 'ended') return '🎉 回合结束';
      return who === 'self' ? '🎨 待开局' : '🐾 待开局';
    }

    function render() {
      if (!mounted || !rootEl) return;
      el.selfNick.textContent = (cfg && cfg.hostNick) || '我';
      el.peerNick.textContent = (cfg && cfg.peerNick) || '好友猫';
      el.selfRole.textContent = roleLabel('self');
      el.peerRole.textContent = roleLabel('peer');
      el.selfPlayer.classList.toggle('is-turn', phase === 'drawing' && artistIsSelf);
      el.peerPlayer.classList.toggle('is-turn', phase === 'drawing' && !artistIsSelf);
      el.roundNum.textContent = '#' + roundSeq;

      applyAvatar(el.selfAvatar, cfg && cfg.hostAvatarDataUrl, cfg && cfg.hostBreed);
      applyAvatar(el.peerAvatar, cfg && cfg.peerAvatarDataUrl, cfg && cfg.peerBreed);

      // Word display: the guesser never sees the answer until the round ends
      if (phase === 'picking' && artistIsSelf) {
        el.wordName.textContent = '请从右边选一个词';
        el.wordEmoji.textContent = '🤔';
        el.wordNote.textContent = '只有你看得到题目，对方看不到哦~';
      } else if (phase === 'ended' && resultInfo) {
        el.wordEmoji.textContent = WORDS[wordIdx] ? WORDS[wordIdx].e : '🎨';
        el.wordName.textContent = safeWordText(wordIdx, 'zh');
        el.wordNote.textContent = '答案是「' + safeWordText(wordIdx, 'zh') + '」';
      } else if (artistIsSelf && phase === 'drawing') {
        el.wordEmoji.textContent = WORDS[wordIdx] ? WORDS[wordIdx].e : '🎨';
        el.wordName.textContent = safeWordText(wordIdx, 'zh');
        el.wordNote.textContent = '你是画手：用画笔让对面的猫猜到它！';
      } else {
        el.wordEmoji.textContent = '❓';
        el.wordName.textContent = '? ? ?';
        el.wordNote.textContent =
          phase === 'drawing' ? '画手正在作画，点击右边的编号来猜！' : '等待画手开始作画…';
      }

      // Clock
      renderClockOnly();

      // Side panel content by phase
      renderBoardInteraction();
      renderSidePanel();
      // Keep the canvas in sync even when only DOM state changed (e.g. next round)
      if (strokesDirty) renderCanvasFrame();
    }

    function renderBoardInteraction() {
      if (!canvas) return;
      canvas.classList.toggle('viewing', !(phase === 'drawing' && artistIsSelf));
    }

    function renderSidePanel() {
      var toolsVisible = phase === 'drawing' && artistIsSelf && !(cfg && cfg.waitingPeer);
      var pickVisible = phase === 'picking' && artistIsSelf;
      var guessVisible = phase === 'drawing' && !artistIsSelf && !(cfg && cfg.waitingPeer);
      el.toolsCard.classList.toggle('hidden', !toolsVisible);
      el.pickCard.classList.toggle('hidden', !pickVisible);
      el.guessCard.classList.toggle('hidden', !guessVisible);
      el.turnCard.classList.toggle('hidden', toolsVisible || pickVisible || guessVisible);

      if (toolsVisible) {
        // highlight active palette/size
        var swatches = el.swatches.querySelectorAll('.pg-swatch');
        for (var i = 0; i < swatches.length; i++) {
          swatches[i].classList.toggle('active', swatches[i].dataset.color === activeColor);
        }
        var sizeBtns = el.sizes.querySelectorAll('.pg-size-btn');
        for (var j = 0; j < sizeBtns.length; j++) {
          sizeBtns[j].classList.toggle('active', Number(sizeBtns[j].dataset.size) === activeSizeIdx);
        }
      }

      if (pickVisible) {
        renderPickChoices();
      }
      if (guessVisible) {
        renderGuessChoices();
      }
      if (!toolsVisible && !pickVisible && !guessVisible) {
        // turn card text
        if (phase === 'ended' && resultInfo) {
          el.turnTitle.textContent = resultInfo.correct ? '🎉 猜对啦！' : '⏰ 回合结束';
          el.turnSub.textContent = resultInfo.correct
            ? '答案是「' + safeWordText(wordIdx, 'zh') + '」，双猫一起欢呼！'
            : '答案是「' + safeWordText(wordIdx, 'zh') + '」，下一局继续加油~';
        } else if (phase === 'idle') {
          el.turnTitle.textContent = cfg && cfg.waitingPeer ? '等待对方加入画板…' : '等待画手选词…';
          el.turnSub.textContent = cfg && cfg.waitingPeer ? '邀请已发出，对方加入后立刻开局' : '很快就要开始啦';
        } else {
          el.turnTitle.textContent = '准备开始';
          el.turnSub.textContent = '';
        }
      }

      // Result overlay
      if (phase === 'ended' && resultInfo) {
        el.result.classList.remove('hidden');
        el.resultEmoji.textContent = resultInfo.correct ? '🎉' : '⏰';
        el.resultTitle.textContent = resultInfo.correct
          ? (artistIsSelf ? '对方猜对啦！' : '你猜对啦！') + ' +' + resultInfo.points + ' 分'
          : '本回合超时';
        el.resultSub.textContent = '答案是「' + safeWordText(wordIdx, 'zh') + '」' + (resultInfo.correct ? '，双猫同步欢呼！' : '');
        el.resultNextBtn.disabled = false;
        el.resultNextBtn.textContent = isSoloMode() ? '🤖 再来一局' : '➡️ 下一局';
      } else {
        el.result.classList.add('hidden');
      }

      // Waiting overlay
      if (cfg && cfg.waitingPeer) {
        el.waiting.classList.remove('hidden');
        el.waitingTitle.textContent = (cfg.peerNick || '好友猫') + ' 还没加入…';
        el.waitingSub.textContent = waitingInvited ? '已发出邀请，等待对方接受（未安装会自动提示一键安装）' : '等待对方进入串门房间';
      } else {
        el.waiting.classList.add('hidden');
      }

      // Friend & chat visibility
      updateFriendUi();
    }

    function renderPickChoices() {
      el.pickList.innerHTML = '';
      for (var i = 0; i < choices.length; i++) {
        (function (idx) {
          var w = WORDS[choices[idx]];
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pg-choice-btn';
          btn.innerHTML =
            '<span class="pg-choice-num">' + (idx + 1) + '</span><span>' + escapeHtml(w ? w.e : '?') + '</span>';
          btn.addEventListener('click', function () {
            pickWord(idx);
          });
          el.pickList.appendChild(btn);
        })(i);
      }
    }

    function renderGuessChoices() {
      el.guessList.innerHTML = '';
      for (var i = 0; i < choices.length; i++) {
        (function (idx) {
          var wId = choices[idx];
          var w = WORDS[wId];
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pg-choice-btn';
          if (guessWrongIds[wId]) btn.classList.add('wrong');
          if (guessState === 'right' && wId === wordIdx) btn.classList.add('right');
          btn.disabled = Boolean(guessWrongIds[wId]) || guessState === 'right';
          btn.innerHTML =
            '<span class="pg-choice-num">' + (idx + 1) + '</span><span>' + escapeHtml(w ? w.zh : '?') + '</span>';
          btn.addEventListener('click', function () {
            submitGuess(idx);
          });
          el.guessList.appendChild(btn);
        })(i);
      }
      el.guessMsg.textContent = guessMsg || '';
    }

    function updateFriendUi() {
      if (!el.friendBtn) return;
      var room = cfg && cfg.room;
      if (!room) {
        el.friendBtn.textContent = '加好友解锁自由聊天';
        el.friendBtn.disabled = true;
        el.chatRow.classList.add('hidden');
        return;
      }
      if (room.freeChatUnlocked) {
        el.friendBtn.textContent = '已互为好友 💬';
        el.friendBtn.disabled = true;
        el.chatRow.classList.remove('hidden');
      } else {
        el.chatRow.classList.add('hidden');
        var fs = room.friendState || 'none';
        if (fs === 'received') {
          el.friendBtn.textContent = '同意对方好友申请';
          el.friendBtn.disabled = false;
        } else if (fs === 'sent') {
          el.friendBtn.textContent = '已发送好友申请…';
          el.friendBtn.disabled = true;
        } else if (fs === 'declined') {
          el.friendBtn.textContent = '对方婉拒了好友申请';
          el.friendBtn.disabled = true;
        } else {
          el.friendBtn.textContent = '加好友解锁自由聊天';
          el.friendBtn.disabled = false;
        }
      }
    }

    // ---------- DOM build ----------

    function paintSwatch(node, color) {
      node.style.backgroundColor = color;
    }

    function paintDot(node, px) {
      node.style.width = px + 'px';
      node.style.height = px + 'px';
    }

    function buildDom() {
      rootEl = document.createElement('div');
      rootEl.className = 'pg-root';
      rootEl.innerHTML =
        '<section class="pg-players">' +
        '  <div class="pg-player self" id="pg-self-player">' +
        '    <div class="pg-avatar" id="pg-self-avatar"></div>' +
        '    <div class="pg-pinfo"><div class="pg-pname" id="pg-self-nick">我</div><div class="pg-prole" id="pg-self-role">🎨 待开局</div></div>' +
        '    <div class="pg-bubble" id="pg-self-bubble"></div>' +
        '  </div>' +
        '  <div class="pg-round-mid"><div class="pg-round-num" id="pg-round-num">#1</div><div class="pg-round-sub" id="pg-clock"></div></div>' +
        '  <div class="pg-player peer" id="pg-peer-player">' +
        '    <div class="pg-avatar" id="pg-peer-avatar"></div>' +
        '    <div class="pg-pinfo"><div class="pg-pname" id="pg-peer-nick">好友猫</div><div class="pg-prole" id="pg-peer-role">🐾 待开局</div></div>' +
        '    <div class="pg-bubble" id="pg-peer-bubble"></div>' +
        '  </div>' +
        '</section>' +
        '<div class="pg-stage">' +
        '  <div class="pg-board-wrap">' +
        '    <canvas class="pg-canvas" id="pg-canvas"></canvas>' +
        '    <canvas class="pg-paw-layer" id="pg-paw-layer"></canvas>' +
        '    <div class="pg-waiting hidden" id="pg-waiting">' +
        '      <div class="pg-waiting-emoji">🎨</div>' +
        '      <div class="pg-waiting-title" id="pg-waiting-title">等待对方加入…</div>' +
        '      <div class="pg-waiting-sub" id="pg-waiting-sub"></div>' +
        '    </div>' +
        '    <div class="pg-result hidden" id="pg-result">' +
        '      <div class="pg-result-card">' +
        '        <div class="pg-result-emoji" id="pg-result-emoji">🎉</div>' +
        '        <div class="pg-result-title" id="pg-result-title">猜对啦！</div>' +
        '        <div class="pg-result-sub" id="pg-result-sub"></div>' +
        '        <div class="pg-result-actions">' +
        '          <button type="button" class="pg-btn primary" id="pg-result-next">下一局</button>' +
        '        </div>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '  <aside class="pg-side">' +
        '    <div class="pg-card">' +
        '      <div class="pg-card-title">🏷️ 题目</div>' +
        '      <div class="pg-word-line"><span class="pg-word-emoji" id="pg-word-emoji">🎨</span><span class="pg-word-name" id="pg-word-name">准备开始</span></div>' +
        '      <div class="pg-word-note" id="pg-word-note"></div>' +
        '    </div>' +
        '    <div class="pg-card hidden" id="pg-tools-card">' +
        '      <div class="pg-card-title">🖌️ 画笔</div>' +
        '      <div class="pg-swatches" id="pg-swatches"></div>' +
        '      <div class="pg-size-row" id="pg-sizes"></div>' +
        '      <div class="pg-btn-row mt5">' +
        '        <button type="button" class="pg-btn" id="pg-btn-undo">↩️ 撤销</button>' +
        '        <button type="button" class="pg-btn danger" id="pg-btn-clear">🧽 清空</button>' +
        '      </div>' +
        '      <button type="button" class="pg-btn full mt5" id="pg-btn-giveup">⏭️ 放弃本回合</button>' +
        '    </div>' +
        '    <div class="pg-card hidden" id="pg-pick-card">' +
        '      <div class="pg-card-title">🎲 选一个词来画</div>' +
        '      <div class="pg-choice-list" id="pg-pick-list"></div>' +
        '    </div>' +
        '    <div class="pg-card hidden" id="pg-guess-card">' +
        '      <div class="pg-card-title">🔍 猜猜画的是什么</div>' +
        '      <div class="pg-choice-list" id="pg-guess-list"></div>' +
        '      <div class="pg-guess-msg" id="pg-guess-msg"></div>' +
        '    </div>' +
        '    <div class="pg-card hidden" id="pg-turn-card">' +
        '      <div class="pg-card-title" id="pg-turn-title">准备开始</div>' +
        '      <div class="pg-word-note" id="pg-turn-sub"></div>' +
        '      <button type="button" class="pg-btn full hidden mt5" id="pg-btn-start">🎨 来一局</button>' +
        '    </div>' +
        '    <div class="pg-card">' +
        '      <div class="pg-card-title">🐾 猫语气泡</div>' +
        '      <div class="pg-emotes" id="pg-emotes"></div>' +
        '      <div class="pg-friend-row mt5">' +
        '        <button type="button" class="pg-friend-btn" id="pg-friend-btn">加好友解锁自由聊天</button>' +
        '      </div>' +
        '      <div class="pg-chat-row hidden" id="pg-chat-row">' +
        '        <input type="text" class="pg-chat-input" id="pg-chat-input" maxlength="80" placeholder="说点什么喵~" />' +
        '        <button type="button" class="pg-chat-send" id="pg-chat-send">发送</button>' +
        '      </div>' +
        '    </div>' +
        '  </aside>' +
        '</div>';
      cfgMount.textContent = '';
      cfgMount.appendChild(rootEl);

      el.selfPlayer = rootEl.querySelector('#pg-self-player');
      el.peerPlayer = rootEl.querySelector('#pg-peer-player');
      el.selfAvatar = rootEl.querySelector('#pg-self-avatar');
      el.peerAvatar = rootEl.querySelector('#pg-peer-avatar');
      el.selfNick = rootEl.querySelector('#pg-self-nick');
      el.peerNick = rootEl.querySelector('#pg-peer-nick');
      el.selfRole = rootEl.querySelector('#pg-self-role');
      el.peerRole = rootEl.querySelector('#pg-peer-role');
      el.selfBubble = rootEl.querySelector('#pg-self-bubble');
      el.peerBubble = rootEl.querySelector('#pg-peer-bubble');
      el.roundNum = rootEl.querySelector('#pg-round-num');
      el.clock = rootEl.querySelector('#pg-clock');
      canvas = rootEl.querySelector('#pg-canvas');
      ctx = canvas.getContext('2d');
      pawLayer = rootEl.querySelector('#pg-paw-layer');
      pawCtx = pawLayer.getContext('2d');
      el.waiting = rootEl.querySelector('#pg-waiting');
      el.waitingTitle = rootEl.querySelector('#pg-waiting-title');
      el.waitingSub = rootEl.querySelector('#pg-waiting-sub');
      el.result = rootEl.querySelector('#pg-result');
      el.resultEmoji = rootEl.querySelector('#pg-result-emoji');
      el.resultTitle = rootEl.querySelector('#pg-result-title');
      el.resultSub = rootEl.querySelector('#pg-result-sub');
      el.resultNextBtn = rootEl.querySelector('#pg-result-next');
      el.wordEmoji = rootEl.querySelector('#pg-word-emoji');
      el.wordName = rootEl.querySelector('#pg-word-name');
      el.wordNote = rootEl.querySelector('#pg-word-note');
      el.toolsCard = rootEl.querySelector('#pg-tools-card');
      el.pickCard = rootEl.querySelector('#pg-pick-card');
      el.guessCard = rootEl.querySelector('#pg-guess-card');
      el.turnCard = rootEl.querySelector('#pg-turn-card');
      el.turnTitle = rootEl.querySelector('#pg-turn-title');
      el.turnSub = rootEl.querySelector('#pg-turn-sub');
      el.swatches = rootEl.querySelector('#pg-swatches');
      el.sizes = rootEl.querySelector('#pg-sizes');
      el.pickList = rootEl.querySelector('#pg-pick-list');
      el.guessList = rootEl.querySelector('#pg-guess-list');
      el.guessMsg = rootEl.querySelector('#pg-guess-msg');
      el.emotes = rootEl.querySelector('#pg-emotes');
      el.friendBtn = rootEl.querySelector('#pg-friend-btn');
      el.chatRow = rootEl.querySelector('#pg-chat-row');
      el.chatInput = rootEl.querySelector('#pg-chat-input');
      el.chatSend = rootEl.querySelector('#pg-chat-send');

      // palette
      for (var i = 0; i < PALETTE.length; i++) {
        (function (color) {
          var sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'pg-swatch';
          sw.dataset.color = color;
          sw.title = color;
          paintSwatch(sw, color);
          sw.addEventListener('click', function () {
            activeColor = color;
            render();
          });
          el.swatches.appendChild(sw);
        })(PALETTE[i]);
      }

      // sizes
      for (var s = 0; s < BRUSH_SIZES.length; s++) {
        (function (sizeIdx) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'pg-size-btn';
          b.dataset.size = String(sizeIdx);
          var dot = document.createElement('span');
          dot.className = 'pg-size-dot';
          var px = BRUSH_SIZES[sizeIdx] + 4;
          paintDot(dot, px);
          b.appendChild(dot);
          b.addEventListener('click', function () {
            activeSizeIdx = sizeIdx;
            render();
          });
          el.sizes.appendChild(b);
        })(s);
      }

      // emotes
      for (var e = 0; e < EMOTE_ITEMS.length; e++) {
        (function (item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pg-emote-btn';
          btn.textContent = item.label;
          btn.addEventListener('click', function () {
            sendEmote(item.id);
          });
          el.emotes.appendChild(btn);
        })(EMOTE_ITEMS[e]);
      }

      rootEl.querySelector('#pg-btn-undo').addEventListener('click', undoStroke);
      rootEl.querySelector('#pg-btn-clear').addEventListener('click', clearBoard);
      rootEl.querySelector('#pg-btn-giveup').addEventListener('click', giveUpRound);
      el.resultNextBtn.addEventListener('click', nextRoundAfterEnd);
      el.friendBtn.addEventListener('click', handleFriendClick);
      el.chatSend.addEventListener('click', sendCustomChat);
      el.chatInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') sendCustomChat();
      });

      bindCanvasEvents();
    }

    function undoStroke() {
      if (phase !== 'drawing' || !artistIsSelf || !strokes.length) return;
      if (isSoloMode()) {
        strokes.pop();
        strokesDirty = true;
        renderCanvasFrame();
        return;
      }
      // Drop the in-progress stroke, pop the last committed one and re-send the board so the peer matches
      liveStroke = null;
      activePointerId = null;
      strokes.pop();
      strokesDirty = true;
      renderCanvasFrame();
      syncFullBoard();
    }

    function clearBoard() {
      if (phase !== 'drawing' || !artistIsSelf) return;
      strokes = [];
      liveStroke = null;
      activePointerId = null;
      strokesDirty = true;
      renderCanvasFrame();
      if (!isSoloMode()) syncFullBoard();
    }

    function syncFullBoard() {
      // Drop any queued incremental strokes so they can never land after the snapshot
      pendingPackets = [];
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      boardVersion += 1;
      if (!strokes.length) {
        safeSend({ t: 'pg_c', r: roundSeq, v: boardVersion, s: [] });
        return;
      }
      var packed = [];
      for (var i = 0; i < strokes.length; i++) {
        var s = strokes[i];
        var flat = [];
        for (var j = 0; j < s.pts.length; j++) {
          flat.push(Math.round(s.pts[j].x * 100), Math.round(s.pts[j].y * 100));
          if (flat.length >= 180) break;
        }
        packed.push({ h: String(s.c).replace('#', ''), z: s.s, p: flat });
      }
      // Snapshots are standalone packets (never batched into pg_s stroke batches)
      safeSend({ t: 'pg_c', r: roundSeq, v: boardVersion, s: packed });
    }

    function sendEmote(id) {
      var emo = { hi: '👋', cute: '✨', coffee: '☕', bye: '👋' };
      showBubble('self', emo[id] + ' ' + emLabel(id), 2000);
      if (!isSoloMode()) safeSend({ t: 'pg_em', id: id });
      if (cfg && cfg.onEmote) cfg.onEmote(id);
    }

    function handleFriendClick() {
      var room = cfg && cfg.room;
      if (!room || !cfg || typeof cfg.requestFriend !== 'function') return;
      if (room.freeChatUnlocked) return;
      if (room.friendState === 'received' && typeof cfg.acceptFriend === 'function') {
        Promise.resolve(cfg.acceptFriend()).catch(function () {});
      } else if ((room.friendState || 'none') === 'none') {
        Promise.resolve(cfg.requestFriend()).catch(function () {});
      }
    }

    function sendCustomChat() {
      var room = cfg && cfg.room;
      if (!cfg || !room || !room.freeChatUnlocked) return;
      var text = (el.chatInput.value || '').trim();
      if (!text) return;
      el.chatInput.value = '';
      if (typeof cfg.sendBubbleText === 'function') {
        Promise.resolve(cfg.sendBubbleText(text.slice(0, 80))).catch(function () {});
      }
      showBubble('self', '💬 ' + text.slice(0, 80), 2600);
    }

    // ---------- mount / unmount ----------

    function mount(target, config) {
      unmount();
      if (!target) return;
      cfg = config || {};
      cfgMount = target;
      mounted = true;
      phase = 'idle';
      roundSeq = 1;
      artistIsSelf = true;
      strokes = [];
      liveStroke = null;
      revealedWord = true;
      waitingPeer = Boolean(cfg.waitingPeer);
      waitingInvited = Boolean(cfg.waitingInvited);
      audio = createPaintAudio(function () {
        return Boolean(cfg && typeof cfg.isSoundMuted === 'function' && cfg.isSoundMuted());
      });
      buildDom();
      if (typeof ResizeObserver === 'function') {
        resizeObs = new ResizeObserver(function () {
          if (mounted) {
            layoutCanvas();
          }
        });
        resizeObs.observe(rootEl);
      }
      // Defer sizing until layout has settled, then retry once on next frame
      setTimeout(function () {
        if (!mounted) return;
        layoutCanvas();
        render();
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(function () {
            if (mounted) layoutCanvas();
          });
        }
      }, 0);
      // Best-effort immediate sizing so the first paint is already correct
      layoutCanvas();
      render();
    }

    function unmount() {
      if (!mounted && !rootEl) return;
      clearTransientRoundState();
      clearRoundTimers();
      if (resizeObs) {
        try {
          resizeObs.disconnect();
        } catch (_e) {
          // ignore
        }
        resizeObs = null;
      }
      if (selfMoodTimer) clearTimeout(selfMoodTimer);
      if (peerMoodTimer) clearTimeout(peerMoodTimer);
      if (selfBubbleTimer) clearTimeout(selfBubbleTimer);
      if (peerBubbleTimer) clearTimeout(peerBubbleTimer);
      selfMoodTimer = peerMoodTimer = selfBubbleTimer = peerBubbleTimer = null;
      if (audio) {
        audio.dispose();
        audio = null;
      }
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      mounted = false;
      rootEl = null;
      el = {};
      canvas = null;
      ctx = null;
      pawLayer = null;
      pawCtx = null;
      strokeHandlersBound = false;
      activePointerId = null;
      pawAnim = null;
    }

    function detachLive(reasonText) {
      waitingPeer = true;
      waitingInvited = false;
      if (cfg) cfg.waitingPeer = true;
      if (reasonText) showBubble('self', reasonText, 2600);
      render();
    }

    return {
      mount: mount,
      unmount: unmount,
      handleRemoteRelay: handleRemoteRelay,
      updateParticipants: updateParticipants,
      detachLive: detachLive,
      notifyBubble: showBubble,
      playNoticeSound: playNotice,
      layoutBoardBox: layoutCanvas,
      startRound: beginRound,
      handleStart: handleStart,
    };
  }

  var cfgMount = null;

  // ===========================================================================
  // 5. KUROCAT SKILLS API V3 BRIDGE
  // ===========================================================================

  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;

  var mountEl = document.getElementById('pg-mount');
  var livePillEl = document.getElementById('pg-live-pill');
  var statsPillEl = document.getElementById('pg-stats-pill');
  var btnInviteEl = document.getElementById('pg-btn-invite');
  var btnSoloEl = document.getElementById('pg-btn-solo');
  var btnMuteEl = document.getElementById('pg-btn-mute');
  var inviteBannerEl = document.getElementById('pg-invite-banner');
  var inviteTextEl = document.getElementById('pg-invite-text');
  var inviteAcceptEl = document.getElementById('pg-invite-accept');
  var inviteDeclineEl = document.getElementById('pg-invite-decline');

  var mod = createPaintModule();
  var hostNick = '小黑猫';
  var hostBreed = 'black';
  var hostAvatarDataUrl = '';
  var hostPawDataUrl = '';
  var currentRoom = null;
  var liveCoop = false;
  var waitingMode = false;
  var waitingInvite = false;
  var userChoseSolo = false;
  var soundMuted = false;
  var stats = { right: 0, wrong: 0 };

  function renderStatsPill() {
    if (statsPillEl) statsPillEl.textContent = '对 ' + stats.right + ' · 错 ' + stats.wrong;
    if (btnMuteEl) {
      btnMuteEl.textContent = soundMuted ? '🔇' : '🔊';
      btnMuteEl.title = soundMuted ? '音效已静音（点击开启）' : '点击静音音效';
    }
  }

  function saveStats() {
    renderStatsPill();
    if (!SDK || !SDK.storage || typeof SDK.storage.set !== 'function') return;
    try {
      Promise.resolve(SDK.storage.set(STATS_KEY, { right: stats.right, wrong: stats.wrong, muted: soundMuted })).catch(
        function () {},
      );
    } catch (_e) {
      // ignore
    }
  }

  function triggerCheerReaction() {
    try {
      if (!SDK) return;
      if (SDK.pet && typeof SDK.pet.react === 'function') {
        Promise.resolve(SDK.pet.react('cheer', { durationMs: 3000 })).catch(function () {});
      }
      if (SDK.pet && typeof SDK.pet.playSfx === 'function') {
        Promise.resolve(SDK.pet.playSfx('chime')).catch(function () {});
      }
      if (SDK.bubble && typeof SDK.bubble.show === 'function') {
        Promise.resolve(
          SDK.bubble.show({
            icon: '🎨',
            title: '🎉 猜对啦，双猫欢呼！',
            sub: liveCoop ? '双猫你画我猜 · 联机猜画成功' : '双猫你画我猜 · 单人猜画成功',
            accent: 'pink',
            ttlMs: 4200,
          }),
        ).catch(function () {});
      }
    } catch (_e) {
      // ignore host bridge errors
    }
  }

  function onRoundResult(kind) {
    if (kind === 'right') {
      stats.right += 1;
      saveStats();
      triggerCheerReaction();
    } else if (kind === 'wrong') {
      stats.wrong += 1;
      saveStats();
      try {
        if (SDK && SDK.pet && typeof SDK.pet.react === 'function') {
          Promise.resolve(SDK.pet.react('curious', { durationMs: 1800 })).catch(function () {});
        }
      } catch (_e) {
        // ignore
      }
    }
  }

  function sendVisitPayload(payload) {
    if (!liveCoop || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    try {
      Promise.resolve(SDK.visit.send(payload)).catch(function (err) {
        if (payload && payload.t === 'pg_s') {
          if (err && err.message) {
            mod.notifyBubble('self', '⚠️ 同步受限：' + err.message, 2400);
          }
          return;
        }
        mod.notifyBubble('self', '⚠️ 同步受限：' + (err && err.message ? err.message : '发送失败'), 2800);
      });
    } catch (_e) {
      // ignore
    }
  }

  function buildRoomConfig(room, isLive) {
    return {
      role: room && room.role === 'guest' ? 'guest' : 'host',
      room: room || null,
      hostNick: hostNick,
      hostBreed: hostBreed,
      hostAvatarDataUrl: hostAvatarDataUrl,
      hostPawDataUrl: hostPawDataUrl,
      peerNick: (room && room.peer && room.peer.nick) || '好友猫',
      peerBreed: (room && room.peer && room.peer.breed) || (hostBreed === 'orange-tabby' ? 'black' : 'orange-tabby'),
      peerAvatarDataUrl: room && room.peer && isImageDataUrl(room.peer.avatarDataUrl) ? room.peer.avatarDataUrl : '',
      peerPawDataUrl: room && room.peer && isImageDataUrl(room.peer.pawDataUrl) ? room.peer.pawDataUrl : '',
      sendRelay: isLive ? sendVisitPayload : null,
      sendBubbleText: function (text) {
        if (SDK && SDK.visit && typeof SDK.visit.sendBubble === 'function') {
          return SDK.visit.sendBubble({ text: text });
        }
        return Promise.resolve({ ok: false });
      },
      requestFriend: function () {
        if (SDK && SDK.visit && typeof SDK.visit.requestFriend === 'function') return SDK.visit.requestFriend();
        return Promise.resolve({ ok: false });
      },
      acceptFriend: function () {
        if (SDK && SDK.visit && typeof SDK.visit.acceptFriend === 'function') return SDK.visit.acceptFriend();
        return Promise.resolve({ ok: false });
      },
      celebrate: function () {
        if (SDK && SDK.visit && typeof SDK.visit.playPeerMotion === 'function' && liveCoop) {
          // optional; requires pet.pose which is not granted, so guarded by capability check only
        }
      },
      waitingPeer: false,
      waitingInvited: false,
      isSoundMuted: function () {
        return soundMuted;
      },
      onRoundResult: onRoundResult,
      onEmote: function (id) {
        if (SDK && SDK.visit && typeof SDK.visit.sendBubble === 'function') {
          var map = { hi: 'hi', cute: 'cute', coffee: 'coffee', bye: 'bye' };
          if (map[id]) Promise.resolve(SDK.visit.sendBubble({ presetId: map[id] })).catch(function () {});
        }
      },
      onPeerExited: function () {
        liveCoop = false;
        waitingMode = false;
        waitingInvite = false;
        syncBridgeUi();
      },
    };
  }

  function syncBridgeUi() {
    var peerLabel = (currentRoom && currentRoom.peer && currentRoom.peer.nick) || '好友';
    if (livePillEl) {
      if (liveCoop && currentRoom) {
        livePillEl.textContent = '● 联机中 · ' + peerLabel;
        livePillEl.classList.remove('demo');
      } else if (waitingInvite && currentRoom) {
        livePillEl.textContent = '⏳ 等待 ' + peerLabel + ' 加入…';
        livePillEl.classList.add('demo');
      } else if (waitingMode && currentRoom) {
        livePillEl.textContent = '🟢 联机就绪 · ' + peerLabel;
        livePillEl.classList.remove('demo');
      } else {
        livePillEl.textContent = '🐾 单人 AI 陪画';
        livePillEl.classList.add('demo');
      }
    }

    if (btnInviteEl) {
      btnInviteEl.classList.toggle('hidden', liveCoop);
      btnInviteEl.disabled = !currentRoom;
      btnInviteEl.classList.toggle('waiting', waitingInvite);
      if (!currentRoom) {
        btnInviteEl.textContent = '🎨 邀请好友画猜';
        btnInviteEl.title = '请先进入串门房间再邀请好友一起画';
      } else if (waitingInvite) {
        btnInviteEl.textContent = '⏳ 取消邀请';
        btnInviteEl.title = '点击取消本次联机邀请';
      } else {
        btnInviteEl.textContent = '🎨 邀请好友画猜';
        btnInviteEl.title = '向当前串门好友发送双猫你画我猜邀请（对方未安装也能一键安全加入）';
      }
    }

    if (btnSoloEl) btnSoloEl.classList.toggle('hidden', !(liveCoop || waitingMode));
    renderStatsPill();
  }

  function mountSoloMode() {
    liveCoop = false;
    waitingMode = false;
    waitingInvite = false;
    if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
    mod.mount(mountEl, buildRoomConfig(null, false));
    syncBridgeUi();
  }

  function mountWaitingMode(room, invited) {
    if (!room) {
      mountSoloMode();
      return;
    }
    currentRoom = room;
    liveCoop = false;
    waitingMode = true;
    waitingInvite = Boolean(invited);
    userChoseSolo = false;
    var config = buildRoomConfig(room, false);
    config.waitingPeer = true;
    config.waitingInvited = Boolean(invited);
    mod.mount(mountEl, config);
    syncBridgeUi();
  }

  function mountLiveMode(room) {
    if (!room) {
      mountSoloMode();
      return;
    }
    currentRoom = room;
    liveCoop = true;
    waitingMode = false;
    waitingInvite = false;
    userChoseSolo = false;
    if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
    mod.mount(mountEl, buildRoomConfig(room, true));
    syncBridgeUi();
  }

  // ---------- bridge button bindings ----------

  if (btnInviteEl) {
    btnInviteEl.addEventListener('click', function () {
      if (!currentRoom || !SDK || !SDK.visit) {
        mod.notifyBubble('self', '请先进入串门房间再邀请好友哦~', 2400);
        return;
      }
      if (waitingInvite) {
        waitingInvite = false;
        if (waitingMode) {
          mod.updateParticipants({ waitingInvited: false });
        }
        syncBridgeUi();
        Promise.resolve(SDK.visit.cancelInvite()).catch(function () {});
        mod.notifyBubble('self', '已取消联机邀请', 2000);
        return;
      }
      userChoseSolo = false;
      if (!waitingMode) {
        mountWaitingMode(currentRoom, true);
      } else {
        waitingInvite = true;
        mod.updateParticipants({ waitingInvited: true });
        syncBridgeUi();
      }
      Promise.resolve(SDK.visit.invite({ mode: 'paintguess' }))
        .then(function () {
          mod.notifyBubble('self', '🎨 已向好友发送你画我猜邀请，等待加入…', 3000);
        })
        .catch(function (err) {
          waitingInvite = false;
          if (waitingMode) {
            mod.updateParticipants({ waitingInvited: false });
          }
          syncBridgeUi();
          mod.notifyBubble('self', '⚠️ 邀请失败：' + (err && err.message ? err.message : String(err)), 3200);
        });
    });
  }

  if (btnSoloEl) {
    btnSoloEl.addEventListener('click', function () {
      userChoseSolo = true;
      if (waitingInvite && currentRoom && SDK && SDK.visit) {
        Promise.resolve(SDK.visit.cancelInvite()).catch(function () {});
      }
      if (liveCoop && currentRoom && SDK && SDK.visit) {
        sendVisitPayload({ t: 'pg_exit' });
        Promise.resolve(SDK.visit.exit('solo_switch')).catch(function () {});
      }
      mountSoloMode();
      mod.notifyBubble('self', '🤖 已切回单人 AI 陪画模式', 2200);
    });
  }

  if (btnMuteEl) {
    btnMuteEl.addEventListener('click', function () {
      soundMuted = !soundMuted;
      saveStats();
    });
  }

  if (inviteAcceptEl) {
    inviteAcceptEl.addEventListener('click', function () {
      if (!SDK || !SDK.visit) {
        if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
        return;
      }
      if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
      // Accept may arrive before our roomChanged snapshot: refresh the room first
      var readyRoom = Promise.resolve(SDK.visit.acceptInvite()).then(function () {
        if (currentRoom) return currentRoom;
        if (typeof SDK.visit.getRoom === 'function') {
          return Promise.resolve(SDK.visit.getRoom()).catch(function () {
            return null;
          });
        }
        return null;
      });
      readyRoom
        .then(function (room) {
          if (room) {
            currentRoom = room;
            adoptSelfFromRoom(room);
            mountLiveMode(room);
          } else if (currentRoom) {
            mountLiveMode(currentRoom);
          } else {
            mountWaitingMode(null, false);
          }
          mod.notifyBubble('self', '🎨 已接受邀请，双猫你画我猜开局！', 2600);
        })
        .catch(function (err) {
          mod.notifyBubble('self', '⚠️ 加入失败：' + (err && err.message ? err.message : String(err)), 3000);
        });
    });
  }

  if (inviteDeclineEl) {
    inviteDeclineEl.addEventListener('click', function () {
      if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
      if (SDK && SDK.visit) {
        Promise.resolve(SDK.visit.declineInvite()).catch(function () {});
      }
    });
  }

  window.addEventListener('resize', function () {
    mod.layoutBoardBox();
  });

  function adoptSelfFromRoom(room) {
    if (!room || !room.self) return;
    if (typeof room.self.nick === 'string' && room.self.nick.trim()) hostNick = room.self.nick.trim();
    if (typeof room.self.breed === 'string' && room.self.breed.trim()) hostBreed = room.self.breed.trim();
    if (isImageDataUrl(room.self.avatarDataUrl)) hostAvatarDataUrl = room.self.avatarDataUrl;
    if (isImageDataUrl(room.self.pawDataUrl)) hostPawDataUrl = room.self.pawDataUrl;
  }

  function handleRoomUpdate(nextRoom) {
    var prevRoomId = currentRoom ? currentRoom.roomId : '';
    currentRoom = nextRoom || null;
    adoptSelfFromRoom(currentRoom);

    if (!currentRoom) {
      waitingInvite = false;
      if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
      if (liveCoop) {
        liveCoop = false;
        mod.detachLive('⚡ 好友已离开串门房间，画板已保留');
        syncBridgeUi();
      } else if (waitingMode) {
        mountSoloMode();
        mod.notifyBubble('self', '⚡ 好友已离开串门房间，已切回单人 AI 陪画', 2600);
      } else {
        mod.updateParticipants({
          room: null,
          selfNick: hostNick,
          selfBreed: hostBreed,
          hostAvatarDataUrl: hostAvatarDataUrl,
          hostPawDataUrl: hostPawDataUrl,
        });
        syncBridgeUi();
      }
      return;
    }

    var nextPeerAvatar = currentRoom.peer && isImageDataUrl(currentRoom.peer.avatarDataUrl) ? currentRoom.peer.avatarDataUrl : '';
    var nextPeerPaw = currentRoom.peer && isImageDataUrl(currentRoom.peer.pawDataUrl) ? currentRoom.peer.pawDataUrl : '';

    if ((currentRoom.autoJoined || (currentRoom.loopback && !userChoseSolo)) && !liveCoop) {
      mountLiveMode(currentRoom);
      if (currentRoom.autoJoined) {
        mod.notifyBubble('self', '🎨 已自动加入双猫你画我猜联机！', 2800);
      }
      if (currentRoom.loopback) {
        // Loopback dual-window: host announces pg_start so both sides know the roles
        if (currentRoom.role === 'host') {
          sendVisitPayload({ t: 'pg_start', r: 1 });
        }
        setTimeout(function () {
          if (liveCoop) mod.handleStart({ t: 'pg_start', r: 1 });
        }, 120);
      }
      return;
    }

    if (liveCoop) {
      if (prevRoomId && prevRoomId !== currentRoom.roomId) {
        mountLiveMode(currentRoom);
        return;
      }
      mod.updateParticipants({
        room: currentRoom,
        selfNick: hostNick,
        selfBreed: hostBreed,
        hostAvatarDataUrl: hostAvatarDataUrl,
        hostPawDataUrl: hostPawDataUrl,
        peerNick: (currentRoom.peer && currentRoom.peer.nick) || '好友猫',
        peerBreed: (currentRoom.peer && currentRoom.peer.breed) || 'orange-tabby',
        peerAvatarDataUrl: nextPeerAvatar,
        peerPawDataUrl: nextPeerPaw,
      });
      syncBridgeUi();
      return;
    }

    if (currentRoom.inviting) {
      userChoseSolo = false;
      if (!waitingMode || (prevRoomId && prevRoomId !== currentRoom.roomId)) {
        mountWaitingMode(currentRoom, true);
      } else {
        waitingInvite = true;
        mod.updateParticipants({
          room: currentRoom,
          selfNick: hostNick,
          selfBreed: hostBreed,
          hostAvatarDataUrl: hostAvatarDataUrl,
          hostPawDataUrl: hostPawDataUrl,
          peerNick: (currentRoom.peer && currentRoom.peer.nick) || '好友猫',
          peerBreed: (currentRoom.peer && currentRoom.peer.breed) || 'orange-tabby',
          peerAvatarDataUrl: nextPeerAvatar,
          peerPawDataUrl: nextPeerPaw,
          waitingInvited: true,
        });
        syncBridgeUi();
      }
      return;
    }

    if (!userChoseSolo) {
      if (!waitingMode || (prevRoomId && prevRoomId !== currentRoom.roomId)) {
        mountWaitingMode(currentRoom, waitingInvite);
        return;
      }
      mod.updateParticipants({
        room: currentRoom,
        selfNick: hostNick,
        selfBreed: hostBreed,
        hostAvatarDataUrl: hostAvatarDataUrl,
        hostPawDataUrl: hostPawDataUrl,
        peerNick: (currentRoom.peer && currentRoom.peer.nick) || '好友猫',
        peerBreed: (currentRoom.peer && currentRoom.peer.breed) || 'orange-tabby',
        peerAvatarDataUrl: nextPeerAvatar,
        peerPawDataUrl: nextPeerPaw,
        waitingInvited: waitingInvite,
      });
    } else {
      mod.updateParticipants({
        room: currentRoom,
        selfNick: hostNick,
        selfBreed: hostBreed,
        hostAvatarDataUrl: hostAvatarDataUrl,
        hostPawDataUrl: hostPawDataUrl,
      });
    }
    syncBridgeUi();
  }

  // ===========================================================================
  // 6. BOOT
  // ===========================================================================

  async function boot() {
    if (!SDK) {
      mountSoloMode();
      return;
    }

    if (typeof SDK.on === 'function') {
      SDK.on('pet-changed', function (meta) {
        if (!meta || typeof meta !== 'object') return;
        if (typeof meta.name === 'string' && meta.name.trim()) hostNick = meta.name.trim();
        if (typeof meta.breed === 'string' && meta.breed.trim()) hostBreed = meta.breed.trim();
        if (isImageDataUrl(meta.avatarDataUrl)) hostAvatarDataUrl = meta.avatarDataUrl;
        if (isImageDataUrl(meta.pawDataUrl)) hostPawDataUrl = meta.pawDataUrl;
        mod.updateParticipants({
          selfNick: hostNick,
          selfBreed: hostBreed,
          hostAvatarDataUrl: hostAvatarDataUrl,
          hostPawDataUrl: hostPawDataUrl,
        });
      });
    }

    if (SDK.visit && typeof SDK.visit.on === 'function') {
      SDK.visit.on('roomChanged', function (nextRoom) {
        handleRoomUpdate(nextRoom);
      });

      SDK.visit.on('invite', function () {
        var peerName = (currentRoom && currentRoom.peer && currentRoom.peer.nick) || '好友';
        if (inviteTextEl) inviteTextEl.textContent = '🎨 ' + peerName + ' 邀请你来一局双猫你画我猜！';
        if (inviteBannerEl) inviteBannerEl.classList.remove('hidden');
        mod.playNoticeSound();
      });

      SDK.visit.on('inviteReply', function (ev) {
        waitingInvite = false;
        if (ev && ev.accept && currentRoom) {
          mountLiveMode(currentRoom);
          mod.notifyBubble('self', '🎉 好友已接受邀请，开始双猫你画我猜！', 2800);
          try {
            if (SDK.pet && typeof SDK.pet.react === 'function') {
              Promise.resolve(SDK.pet.react('happy', { durationMs: 2000 })).catch(function () {});
            }
          } catch (_e) {
            // ignore
          }
          sendVisitPayload({ t: 'pg_start', r: 1 });
          setTimeout(function () {
            if (liveCoop) mod.handleStart({ t: 'pg_start', r: 1 });
          }, 80);
        } else {
          if (waitingMode) mod.updateParticipants({ waitingInvited: false });
          syncBridgeUi();
          mod.notifyBubble('self', '😅 好友暂时婉拒了你画我猜邀请', 2600);
        }
      });

      SDK.visit.on('inviteCancel', function () {
        if (inviteBannerEl) inviteBannerEl.classList.add('hidden');
        mod.notifyBubble('peer', '好友取消了你画我猜邀请', 2400);
      });

      SDK.visit.on('msg', function (payload) {
        if (!payload || typeof payload !== 'object') return;
        var t = typeof payload.t === 'string' ? payload.t : '';
        var isGamePacket = t.indexOf('pg_') === 0;
        if (!liveCoop && isGamePacket) {
          if (currentRoom) {
            mountLiveMode(currentRoom);
            mod.handleRemoteRelay(payload);
            return;
          }
          // Room snapshot missing yet: fetch it, then enter live and replay this packet
          if (typeof SDK.visit.getRoom === 'function') {
            Promise.resolve(SDK.visit.getRoom())
              .then(function (room) {
                if (room) {
                  currentRoom = room;
                  adoptSelfFromRoom(room);
                  mountLiveMode(room);
                }
                if (liveCoop) mod.handleRemoteRelay(payload);
              })
              .catch(function () {});
            return;
          }
        }
        if (liveCoop) mod.handleRemoteRelay(payload);
      });

      SDK.visit.on('exit', function () {
        if (liveCoop) {
          liveCoop = false;
          waitingInvite = false;
          mod.detachLive('🚪 好友退出了双猫你画我猜窗口，画板已保留');
          syncBridgeUi();
        }
      });

      SDK.visit.on('error', function (err) {
        if (waitingInvite) {
          waitingInvite = false;
          if (waitingMode) mod.updateParticipants({ waitingInvited: false });
          syncBridgeUi();
        }
        var detail = (err && (err.msg || err.code)) || '联机同步提示';
        mod.notifyBubble('self', '⚠️ ' + detail, 3200);
      });
    }

    var init = null;
    try {
      init = await SDK.ready();
    } catch (_e) {
      init = null;
    }

    var meta = (init && init.petMeta) || null;
    try {
      if (SDK.pet && typeof SDK.pet.getMeta === 'function') {
        var freshMeta = await SDK.pet.getMeta();
        if (freshMeta) meta = freshMeta;
      }
    } catch (_e) {
      // fallback to init.petMeta or defaults
    }

    if (meta && typeof meta === 'object') {
      if (typeof meta.name === 'string' && meta.name.trim()) hostNick = meta.name.trim();
      if (typeof meta.breed === 'string' && meta.breed.trim()) hostBreed = meta.breed.trim();
      if (isImageDataUrl(meta.avatarDataUrl)) hostAvatarDataUrl = meta.avatarDataUrl;
      if (isImageDataUrl(meta.pawDataUrl)) hostPawDataUrl = meta.pawDataUrl;
    }

    try {
      if (SDK.storage && typeof SDK.storage.get === 'function') {
        var saved = await SDK.storage.get(STATS_KEY);
        if (saved && typeof saved === 'object') {
          if (typeof saved.right === 'number' && Number.isFinite(saved.right)) stats.right = saved.right;
          if (typeof saved.wrong === 'number' && Number.isFinite(saved.wrong)) stats.wrong = saved.wrong;
          if (typeof saved.muted === 'boolean') soundMuted = saved.muted;
        }
      }
    } catch (_e) {
      // ignore storage load error
    }
    renderStatsPill();

    var room = (init && init.room) || currentRoom || null;
    if (!room && SDK.visit && typeof SDK.visit.getRoom === 'function') {
      try {
        room = await SDK.visit.getRoom();
      } catch (_e) {
        room = null;
      }
    }
    currentRoom = room || null;
    adoptSelfFromRoom(currentRoom);

    if (currentRoom && (currentRoom.autoJoined || currentRoom.loopback)) {
      mountLiveMode(currentRoom);
      if (currentRoom.autoJoined) {
        mod.notifyBubble('self', '🎨 已自动加入双猫你画我猜联机！', 2800);
      }
      if (currentRoom.loopback) {
        setTimeout(function () {
          if (liveCoop) mod.handleStart({ t: 'pg_start', r: 1 });
        }, 120);
      }
    } else if (currentRoom) {
      mountWaitingMode(currentRoom, Boolean(currentRoom.inviting));
      if (currentRoom.inviting) {
        mod.notifyBubble('self', '🎨 已发出联机邀请，等待对方加入…', 3200);
      }
    } else {
      mountSoloMode();
    }
  }

  void boot();
})();
