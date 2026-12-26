/**
 * 双猫斗兽棋 · Dual-Cat Jungle Chess (KCS-DUAL-JUNGLE)
 * Author: 百里 · License: MIT
 *
 * 运行于 KuroCat 强隔离 iframe 沙箱（sandbox="allow-scripts"，无 allow-same-origin），
 * 仅声明 4 项最小权限：visit.coop / pet.meta / pet.react / storage.local。
 *
 * 设计要点
 * - 零外网：不用任何网络 API、不用外链资源、不写浏览器原生存储，全部走宿主桥。
 * - 零自由文本：联机只发结构化数字与短 ASCII 枚举，陌生人房 100% 通过安全审查。
 * - 双猫同框：读取双方真实 avatarDataUrl / pawDataUrl，落子时从各自方向伸爪压子。
 * - 单人兜底：不在串门房间时自动进入与猫 AI 的练爪模式，随时可切回联机。
 */
(function () {
  'use strict';

  var R = window.JungleRules;
  if (!R) return;

  var COLS = R.COLS;
  var ROWS = R.ROWS;
  var TAU = Math.PI * 2;
  var noop = function () {};

  var EMOTES = {
    hi: { text: '👋 请多指教喵~', preset: 'hi', react: 'wave' },
    think: { text: '🤔 让猫想一想…', preset: 'focus', react: 'curious' },
    nice: { text: '✨ 这步真漂亮！', preset: 'cute', react: 'cheer' },
    gg: { text: '🐾 承让承让~', preset: 'bye', react: 'happy' },
  };

  var STORE_STATS = 'dj_stats_v1';
  var STORE_PREFS = 'dj_prefs_v1';

  var S = {
    dom: {},
    geo: null,
    game: null,
    mode: 'solo',
    mySide: 0,
    host: true,
    room: null,
    meta: null,
    skillId: '',
    sel: null,
    hints: [],
    hover: null,
    anims: [],
    pawAnims: [],
    sprites: {},
    stats: { w: 0, l: 0, d: 0 },
    sound: true,
    level: 'normal',
    thinking: false,
    resultCounted: false,
    seq: 0,
    wave: 0,
    lastTs: 0,
    lastSync: 0,
    lastErr: 0,
    asks: null,
    bound: [],
    sdk: null,
    visitBound: false,
    round: 0,
    booted: false,
    ack: false,
    hand: 0,
    joinedAt: 0,
    lastNet: 0,
    lastEmote: 0,
  };

  /* ---------------------------------------------------------------- utils */

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function easeOut(k) {
    return 1 - Math.pow(1 - k, 3);
  }

  function easeIn(k) {
    return k * k * k;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /* ---------------------------------------------------------------- audio */

  var AC = null;
  var noiseBuf = null;

  function ac() {
    if (!S.sound) return null;
    if (!AC) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        AC = new Ctor();
      } catch (e) {
        return null;
      }
    }
    if (AC.state === 'suspended') {
      try {
        AC.resume();
      } catch (e) {
        return null;
      }
    }
    return AC;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    var a = ac();
    if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var o = a.createOscillator();
    var g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain === undefined ? 0.13 : gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, freq) {
    var a = ac();
    if (!a) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.5), a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var src = a.createBufferSource();
    src.buffer = noiseBuf;
    var bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq || 1200;
    bp.Q.value = 0.9;
    var g = a.createGain();
    var t0 = a.currentTime;
    g.gain.setValueAtTime(gain === undefined ? 0.1 : gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(a.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function sfx(name) {
    if (!S.sound) return;
    if (name === 'pick') tone(880, 0.05, 'sine', 0.05);
    else if (name === 'place') {
      tone(420, 0.09, 'triangle', 0.1, 300);
      noise(0.05, 0.05, 2400);
    } else if (name === 'capture') {
      tone(190, 0.18, 'square', 0.09, 90);
      noise(0.16, 0.11, 700);
    } else if (name === 'jump') {
      tone(320, 0.16, 'sine', 0.08, 820);
      noise(0.1, 0.04, 1800);
    } else if (name === 'splash') {
      noise(0.2, 0.09, 1100);
    } else if (name === 'win') {
      tone(523.25, 0.14, 'triangle', 0.12, 0, 0);
      tone(659.25, 0.14, 'triangle', 0.12, 0, 0.12);
      tone(783.99, 0.16, 'triangle', 0.12, 0, 0.24);
      tone(1046.5, 0.3, 'triangle', 0.12, 0, 0.38);
    } else if (name === 'lose') {
      tone(392, 0.2, 'sine', 0.1, 300, 0);
      tone(311, 0.26, 'sine', 0.1, 240, 0.16);
    } else if (name === 'draw') {
      tone(440, 0.18, 'sine', 0.09);
      tone(440, 0.22, 'sine', 0.09, 0, 0.2);
    }
  }

  /* --------------------------------------------------------------- bridge */

  function sdk() {
    return S.sdk;
  }

  function call(ns, method) {
    var args = Array.prototype.slice.call(arguments, 2);
    var K = sdk();
    if (!K || !K[ns] || typeof K[ns][method] !== 'function') return Promise.resolve(null);
    try {
      var out = K[ns][method].apply(K[ns], args);
      return out && typeof out.then === 'function' ? out : Promise.resolve(out);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function react(action) {
    call('pet', 'react', action).catch(noop);
  }

  function sound(name) {
    call('pet', 'playSfx', name).catch(noop);
  }

  function send(payload) {
    if (S.mode !== 'duo') return Promise.resolve(false);
    return call('visit', 'send', payload).then(
      function () {
        return true;
      },
      function (err) {
        noteLinkError(err);
        return false;
      }
    );
  }

  function noteLinkError(err) {
    var msg = String((err && err.message) || err || '');
    var now = Date.now();
    if (now - S.lastErr < 2500) return;
    S.lastErr = now;
    if (msg.indexOf('STRANGER') >= 0) toast('消息被陌生人房安全策略拦下了');
    else if (msg.indexOf('RATE') >= 0) toast('手速太快，稍等半秒喵');
    else if (msg.indexOf('TOO_LARGE') >= 0) toast('同步包超限了');
    else if (msg.indexOf('NOT_IN_ROOM') >= 0) switchToSolo('已不在串门房间');
    else if (msg.indexOf('Permission') >= 0) toast('缺少联机权限，已保持单人模式');
  }

  /* ------------------------------------------------------------ persisting */

  function loadPrefs() {
    call('storage', 'get', STORE_STATS).then(function (v) {
      if (v && typeof v === 'object') {
        S.stats.w = Number(v.w) || 0;
        S.stats.l = Number(v.l) || 0;
        S.stats.d = Number(v.d) || 0;
      }
      updateRecord();
    }).catch(noop);
    call('storage', 'get', STORE_PREFS).then(function (v) {
      if (!v || typeof v !== 'object') return;
      if (typeof v.sound === 'boolean') {
        S.sound = v.sound;
        updateSoundBtn();
      }
      if (v.level === 'easy' || v.level === 'normal' || v.level === 'hard') {
        S.level = v.level;
        updateLevelBtn();
      }
    }).catch(noop);
  }

  function saveStats() {
    call('storage', 'set', STORE_STATS, { w: S.stats.w, l: S.stats.l, d: S.stats.d }).catch(noop);
  }

  function savePrefs() {
    call('storage', 'set', STORE_PREFS, { sound: S.sound, level: S.level }).catch(noop);
  }

  /* ------------------------------------------------------------- geometry */

  function toView(x, y) {
    return S.mySide === 1 ? { x: COLS - 1 - x, y: ROWS - 1 - y } : { x: x, y: y };
  }

  function fromView(vx, vy) {
    return S.mySide === 1 ? { x: COLS - 1 - vx, y: ROWS - 1 - vy } : { x: vx, y: vy };
  }

  function center(x, y) {
    var g = S.geo;
    var v = toView(x, y);
    return { x: g.ox + (v.x + 0.5) * g.tile, y: g.oy + (v.y + 0.5) * g.tile };
  }

  function resize() {
    var stage = S.dom.stage;
    if (!stage) return;
    var rect = stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(120, Math.floor(rect.width));
    var h = Math.max(160, Math.floor(rect.height));
    var tile = Math.floor(Math.min((w - 8) / COLS, (h - 8) / ROWS));
    tile = Math.max(20, tile);
    var bw = tile * COLS;
    var bh = tile * ROWS;
    S.geo = {
      w: w,
      h: h,
      dpr: dpr,
      tile: tile,
      bw: bw,
      bh: bh,
      ox: Math.round((w - bw) / 2),
      oy: Math.round((h - bh) / 2),
    };
    [S.dom.board, S.dom.paw].forEach(function (c) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = w + 'px';
      c.style.height = h + 'px';
    });
    if (S.game) repaint();
  }

  /* --------------------------------------------------------------- sprites */

  function spriteFor(url) {
    if (!url || typeof url !== 'string' || url.indexOf('data:image/') !== 0) return null;
    var hit = S.sprites[url];
    if (!hit) {
      var img = new Image();
      hit = S.sprites[url] = { img: img, ready: false };
      img.onload = function () {
        hit.ready = true;
      };
      img.onerror = function () {
        hit.ready = false;
      };
      img.src = url;
    }
    return hit.ready && hit.img.naturalWidth > 0 ? hit.img : null;
  }

  function pawUrl(side) {
    if (side === S.mySide) {
      return (S.room && S.room.self && S.room.self.pawDataUrl) || (S.meta && S.meta.pawDataUrl) || '';
    }
    return (S.room && S.room.peer && S.room.peer.pawDataUrl) || '';
  }

  function avatarUrl(side) {
    if (side === S.mySide) {
      return (S.room && S.room.self && S.room.self.avatarDataUrl) || (S.meta && S.meta.avatarDataUrl) || '';
    }
    return (S.room && S.room.peer && S.room.peer.avatarDataUrl) || '';
  }

  function preloadSprites() {
    [pawUrl(0), pawUrl(1), avatarUrl(0), avatarUrl(1)].forEach(function (u) {
      spriteFor(u);
    });
  }

  /* ----------------------------------------------------------- game core */

  function resetRoundUi() {
    S.round += 1;
    S.sel = null;
    S.hints = [];
    S.anims.length = 0;
    S.pawAnims.length = 0;
    S.resultCounted = false;
    hideNode(S.dom.result);
  }

  function newRound(flip) {
    if (flip) S.mySide = 1 - S.mySide;
    R.resetGame(S.game);
    resetRoundUi();
    updateAll();
    if (S.mode === 'solo') {
      if (S.game.side !== S.mySide) aiTurn();
    } else if (S.host) {
      sendInit();
    }
  }

  function select(x, y) {
    var g = S.game;
    var p = g.board[R.idx(x, y)];
    if (!p || R.sideOf(p) !== S.mySide) return;
    S.sel = { x: x, y: y };
    S.hints = R.movesFrom(g, x, y);
    if (!S.hints.length) {
      toast('这只兽暂时被堵住了');
      S.sel = null;
    } else {
      sfx('pick');
    }
  }

  function tap(x, y) {
    var g = S.game;
    if (g.result) {
      showResult(g.result);
      return;
    }
    if (S.mode === 'duo' && g.side !== S.mySide) {
      toast('等对手落爪…', 1100);
      return;
    }
    if (S.thinking) return;

    var p = g.board[R.idx(x, y)];
    if (S.sel) {
      for (var i = 0; i < S.hints.length; i++) {
        var m = S.hints[i];
        if (m.tx === x && m.ty === y) {
          play({ fx: S.sel.x, fy: S.sel.y, tx: x, ty: y });
          return;
        }
      }
      if (p && R.sideOf(p) === S.mySide) {
        select(x, y);
        return;
      }
      if (p) toast('那是对手的兽');
      S.sel = null;
      S.hints = [];
      return;
    }
    if (p && R.sideOf(p) === S.mySide) select(x, y);
    else if (p) toast('还没轮到你，或这不是你的兽');
  }

  function play(mv) {
    var g = S.game;
    if (g.result) return false;
    if (S.mode === 'duo' && g.side !== S.mySide) return false;
    var res = R.apply(g, mv);
    if (!res.ok) {
      toast('这一步不合规矩');
      return false;
    }
    S.sel = null;
    S.hints = [];
    afterMove(res, true);
    if (S.mode === 'duo') {
      S.seq = (S.seq + 1) % 100000;
      S.lastNet = Date.now();
      send({
        t: 'mv',
        f: [mv.fx, mv.fy],
        to: [mv.tx, mv.ty],
        s: res.mover,
        n: g.ply,
        h: R.hashGame(g),
      }).then(function (sentOk) {
        // 本地已落子但包被拦下或中继抖动：立刻要全量状态，避免两端长期分叉
        if (!sentOk && S.mode === 'duo') requestSync('dropped', true);
      });
    }
    if (g.result) finish(g.result);
    else if (S.mode === 'solo') aiTurn();
    return true;
  }

  function afterMove(res, local) {
    var g = S.game;
    var last = g.last;
    S.anims.push({
      kind: 'move',
      t0: performance.now(),
      dur: last.jump ? 340 : 240,
      fx: last.fx,
      fy: last.fy,
      tx: last.tx,
      ty: last.ty,
      p: g.board[R.idx(last.tx, last.ty)],
      jump: last.jump,
    });
    S.pawAnims.push({
      t0: performance.now() + 40,
      dur: 460,
      side: last.side,
      x: last.tx,
      y: last.ty,
    });
    if (res.cap) {
      S.anims.push({
        kind: 'pop',
        t0: performance.now() + 120,
        dur: 320,
        x: last.tx,
        y: last.ty,
        p: res.cap,
      });
      sfx('capture');
    } else if (last.jump) {
      sfx('jump');
    } else if (R.isWater(last.tx, last.ty)) {
      sfx('splash');
    } else {
      sfx('place');
    }
    if (last.side === S.mySide && !local) {
      // 对手猫已经落爪（本机视角的对手）
      toast(peerName() + ' 落爪了', 900);
    }
    updateAll();
  }

  function aiTurn() {
    if (S.mode !== 'solo' || S.game.result) return;
    if (S.game.side === S.mySide) return;
    if (S.thinking) return;
    S.thinking = true;
    updateWait();
    window.setTimeout(function () {
      if (S.mode !== 'solo') {
        S.thinking = false;
        updateWait();
        return;
      }
      var mv = R.think(S.game, S.game.side, { level: S.level });
      S.thinking = false;
      updateWait();
      if (!mv) return;
      var res = R.apply(S.game, mv);
      if (!res.ok) return;
      afterMove(res, false);
      if (S.game.result) finish(S.game.result);
      else if (S.game.side !== S.mySide) aiTurn();
    }, 210);
  }

  function finish(result) {
    updateAll();
    if (S.resultCounted) return;
    S.resultCounted = true;
    var token = S.round;
    if (result.winner === null) S.stats.d += 1;
    else if (result.winner === S.mySide) S.stats.w += 1;
    else S.stats.l += 1;
    saveStats();
    updateRecord();

    if (result.winner === S.mySide) {
      sfx('win');
      react('cheer');
      sound('meow');
    } else if (result.winner === null) {
      sfx('draw');
      react('slow_blink');
    } else {
      sfx('lose');
      react('doze');
    }
    window.setTimeout(function () {
      if (token !== S.round) return;
      showResult(result);
    }, 620);
  }

  function reasonText(result) {
    if (!result) return '';
    if (result.winner === null) {
      return result.reason === 'repetition' ? '同一局面出现三次，判和。' : '连续 60 回合没吃到子，判和。';
    }
    if (result.reason === 'den') return '有兽踩进了对方兽穴，一爪定胜负。';
    if (result.reason === 'wipe') return '对方全军覆没。';
    if (result.reason === 'stale') return '对方无子可动，只能干瞪眼。';
    if (result.reason === 'resign') return '对方认输了。';
    return '';
  }

  function showResult(result) {
    var icon = '🤝';
    var title = '和棋';
    if (result.winner === S.mySide) {
      icon = '🏆';
      title = '你赢了！';
    } else if (result.winner !== null) {
      icon = '😿';
      title = '这局输了…';
    }
    S.dom.resultIcon.textContent = icon;
    S.dom.resultTitle.textContent = title;
    S.dom.resultText.textContent = reasonText(result);
    S.dom.result.hidden = false;
    S.dom.resultAgain.textContent = S.mode === 'duo' ? '请求再来一局' : '再来一局';
  }

  /* ------------------------------------------------------------ net proto */

  function peerName() {
    if (S.room && S.room.peer && S.room.peer.nick) return S.room.peer.nick;
    return S.mode === 'duo' ? '对手' : '猫 AI';
  }

  // 陌生人房单个字符串上限 32 字符：棋盘串按 21 字符切片成数组传递
  var BOARD_CHUNK = 21;

  function packBoard(board) {
    var s = R.encodeBoard(board);
    var out = [];
    for (var i = 0; i < s.length; i += BOARD_CHUNK) out.push(s.slice(i, i + BOARD_CHUNK));
    return out;
  }

  function unpackBoard(v) {
    if (typeof v === 'string') return R.decodeBoard(v);
    if (!v || typeof v.length !== 'number' || v.length > 8) return null;
    var s = '';
    for (var i = 0; i < v.length; i++) {
      if (typeof v[i] !== 'string') return null;
      s += v[i];
    }
    return R.decodeBoard(s);
  }

  function sendInit() {
    var g = S.game;
    S.ack = true; // 房主权威，不等回执
    send({ t: 'ini', p: S.mySide, b: packBoard(g.board), s: g.side, n: g.ply });
  }

  function sendState() {
    var g = S.game;
    send({ t: 'st', b: packBoard(g.board), s: g.side, n: g.ply, c: g.noCap });
  }

  function requestSync(why, quiet) {
    var now = Date.now();
    if (!quiet) toast(why === 'hash' ? '棋盘出现分歧，正在重新对齐…' : '正在和对手对齐棋盘…');
    if (now - S.lastSync < 1500) {
      // 节流窗口内不丢请求：等窗口过期后再补一次
      window.setTimeout(function () {
        requestSync(why, true);
      }, 1200);
      return;
    }
    S.lastSync = now;
    send({ t: 'rs' });
  }

  function applyRemoteState(m) {
    var board = unpackBoard(m.b);
    if (!board) return false;
    S.round += 1;
    S.game.board = board;
    S.game.side = m.s === 1 ? 1 : 0;
    S.game.ply = Number(m.n) || 0;
    S.game.noCap = Number(m.c) || 0;
    S.game.last = null;
    S.game.result = null;
    S.game.hist.length = 0;
    S.game.reps = {};
    S.sel = null;
    S.hints = [];
    S.anims.length = 0;
    S.pawAnims.length = 0;
    S.resultCounted = false;
    S.ack = true;
    S.lastNet = Date.now();
    hideNode(S.dom.result);
    updateAll();
    return true;
  }

  function onMsg(msg) {
    if (!msg || typeof msg !== 'object') return;
    var t = msg.t;
    if (t === 'mv') {
      var g = S.game;
      if (g.result) return;
      if (g.side === S.mySide) {
        requestSync('turn');
        return;
      }
      if (!Array.isArray(msg.f) || !Array.isArray(msg.to)) return;
      var res = R.apply(g, { fx: msg.f[0], fy: msg.f[1], tx: msg.to[0], ty: msg.to[1] });
      if (!res.ok) {
        requestSync('illegal');
        return;
      }
      afterMove(res, false);
      S.lastNet = Date.now();
      if (typeof msg.h === 'number' && R.hashGame(g) !== msg.h) {
        requestSync('hash');
        return;
      }
      if (g.result) finish(g.result);
      return;
    }
    if (t === 'ini') {
      if (S.host) return; // ini 只由房主广播
      if (Number(msg.n) < S.game.ply) return; // 迟到的旧开局包，忽略
      if (typeof msg.p === 'number') S.mySide = 1 - msg.p;
      if (applyRemoteState(msg)) toast('对手开局啦：你执' + (S.mySide === 0 ? '先手' : '后手'), 2400);
      return;
    }
    if (t === 'hello') {
      if (S.host) sendInit();
      else sendState();
      return;
    }
    if (t === 'rs') {
      sendState();
      return;
    }
    if (t === 'st') {
      // 已分胜负后迟到的旧同步包，不能把结果冲掉
      if (S.game.result && Number(msg.n) <= S.game.ply) return;
      applyRemoteState(msg);
      toast('棋盘已对齐');
      return;
    }
    if (t === 'e') {
      showEmote(msg.id, false);
      return;
    }
    if (t === 'u') {
      onUndoMsg(msg);
      return;
    }
    if (t === 'm') {
      onRematchMsg(msg);
      return;
    }
    if (t === 'r') {
      finish({ winner: 1 - S.mySide, reason: 'resign' });
      return;
    }
    if (t === 'x') {
      switchToSolo('对手离开了这局');
    }
  }

  function onUndoMsg(m) {
    if (m.a === 'q') {
      var need = clamp(Number(m.n) || 1, 1, 2);
      if (!S.game.hist.length) return;
      ask({
        title: '对手想悔棋',
        text: '对手请求回退 ' + need + ' 步，同意吗？',
        ok: '同意',
        cancel: '不许',
        onOk: function () {
          hideAsk();
          send({ t: 'u', a: 'y', n: need });
          if (R.undo(S.game, need) !== need) requestSync('undo', true);
          S.sel = null;
          S.hints = [];
          S.resultCounted = false;
          updateAll();
          toast('已回退 ' + need + ' 步');
        },
        onCancel: function () {
          hideAsk();
          send({ t: 'u', a: 'n' });
        },
      });
      return;
    }
    if (m.a === 'y') {
      var n = clamp(Number(m.n) || 1, 1, 2);
      if (R.undo(S.game, n) !== n) requestSync('undo', true);
      S.sel = null;
      S.hints = [];
      S.resultCounted = false;
      hideNode(S.dom.result);
      updateAll();
      toast('对手同意，已回退 ' + n + ' 步');
      return;
    }
    if (m.a === 'n') toast('对手不同意悔棋');
  }

  function onRematchMsg(m) {
    if (m.a === 'q') {
      ask({
        title: '对手想再来一局',
        text: '接受后双方交换先后手，重新摆阵。',
        ok: '再来',
        cancel: '歇会儿',
        onOk: function () {
          hideAsk();
          send({ t: 'm', a: 'y' });
          newRound(true);
          toast('新的一局开始了');
        },
        onCancel: function () {
          hideAsk();
          send({ t: 'm', a: 'n' });
        },
      });
      return;
    }
    if (m.a === 'y') {
      newRound(true);
      toast('对手接受了，交换先后手再战');
      return;
    }
    if (m.a === 'n') toast('对手想先歇一会儿');
  }

  function switchToSolo(note) {
    S.mode = 'solo';
    S.room = null;
    S.mySide = 0;
    S.host = true;
    S.ack = false;
    S.hand = 0;
    S.lastNet = 0;
    R.resetGame(S.game);
    resetRoundUi();
    updateAll();
    if (note) toast(note + '，已切回单人练爪', 2600);
  }

  function applyRoom(room) {
    if (!room) {
      if (S.mode === 'duo') switchToSolo('对手离开了串门房间');
      return;
    }
    var fresh = S.mode !== 'duo' || !S.room || S.room.roomId !== room.roomId;
    S.room = room;
    S.mode = 'duo';
    S.host = room.role !== 'guest';
    if (!fresh) {
      updateAll();
      preloadSprites();
      return;
    }
    S.mySide = S.host ? 0 : 1;
    S.ack = false;
    S.hand = 0;
    S.joinedAt = Date.now();
    S.lastNet = Date.now();
    R.resetGame(S.game);
    resetRoundUi();
    preloadSprites();
    updateAll();
    if (S.host) sendInit();
    else send({ t: 'hello' });
    toast(S.host ? '联机对局就绪：你先手' : '已加入联机：对手先手', 2600);
  }

  function onInvite(payload) {
    if (!payload) return;
    if (payload.pluginId && S.skillId && payload.pluginId !== S.skillId) return;
    if (S.asks) return;
    ask({
      title: '联机邀请',
      text: '有只猫邀请你一起玩「双猫斗兽棋」，接受后双方会各自伸爪落子。',
      ok: '接受',
      cancel: '婉拒',
      onOk: function () {
        hideAsk();
        call('visit', 'acceptInvite').catch(noop);
      },
      onCancel: function () {
        hideAsk();
        call('visit', 'declineInvite').catch(noop);
      },
    });
  }

  function onInviteReply(payload) {
    if (!payload) return;
    if (payload.accept !== true) {
      toast('对方婉拒了这局邀请');
      return;
    }
    if (!S.room) return;
    S.mode = 'duo';
    S.mySide = S.host ? 0 : 1;
    R.resetGame(S.game);
    resetRoundUi();
    updateAll();
    if (S.host) sendInit();
    toast('对手来了，开局！');
  }

  function invitePeer() {
    if (S.mode === 'duo') {
      requestSync('manual');
      return;
    }
    if (!S.room) {
      toast('先让好友串门到你的房间，再点这里邀请喵~', 3200);
      return;
    }
    call('visit', 'invite', { t: 'dj', v: 1 }).then(
      function () {
        toast('邀请已发出；对方没装的话会自动弹出一键安装卡片', 3200);
      },
      function (err) {
        noteLinkError(err);
      }
    );
  }

  /* -------------------------------------------------------------- emotes */

  function showEmote(id, local) {
    var e = EMOTES[id];
    if (!e) return;
    if (local) {
      var now = Date.now();
      if (now - S.lastEmote < 400) return; // 连点节流，别撞上 20 Hz 令牌桶
      S.lastEmote = now;
    }
    toast((local ? '' : peerName() + '：') + e.text, 2000);
    if (local) {
      react(e.react);
      if (S.mode === 'duo') {
        send({ t: 'e', id: id });
        call('visit', 'sendBubble', { presetId: e.preset }).catch(noop);
      }
    } else {
      react('curious');
      if (navigator.vibrate) {
        try {
          navigator.vibrate(12);
        } catch (err) {
          noop();
        }
      }
    }
  }

  /* ----------------------------------------------------------------- DOM */

  function hideNode(n) {
    if (n) n.hidden = true;
  }

  function showNode(n) {
    if (n) n.hidden = false;
  }

  var toastTimer = 0;

  function toast(text, ms) {
    if (!S.dom.toast) return;
    S.dom.toast.textContent = text;
    S.dom.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      S.dom.toast.hidden = true;
    }, ms || 1900);
  }

  function ask(opts) {
    S.asks = opts;
    S.dom.askTitle.textContent = opts.title || '提示';
    S.dom.askText.textContent = opts.text || '';
    S.dom.askOk.textContent = opts.ok || '确定';
    S.dom.askCancel.textContent = opts.cancel || '取消';
    S.dom.ask.hidden = false;
  }

  function hideAsk() {
    S.asks = null;
    hideNode(S.dom.ask);
  }

  function updateRecord() {
    if (!S.dom.record) return;
    S.dom.record.textContent = '胜 ' + S.stats.w + ' · 负 ' + S.stats.l + ' · 和 ' + S.stats.d;
  }

  function updateSoundBtn() {
    if (!S.dom.sound) return;
    S.dom.sound.textContent = S.sound ? '🔊' : '🔇';
    S.dom.sound.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
  }

  // 三档难度：只看单人模式；联机时谁都不该替对手决定难度
  var LEVEL_META = {
    easy: { icon: '🐣', label: '简单', note: '会走神，偶尔送子' },
    normal: { icon: '🐯', label: '中等', note: '正常对弈，偶尔露破绽' },
    hard: { icon: '🔥', label: '地狱', note: '全力搜算，会堵路、会关门' },
  };
  var LEVEL_ORDER = ['easy', 'normal', 'hard'];

  function updateLevelBtn() {
    var btn = S.dom.level;
    if (!btn) return;
    var meta = LEVEL_META[S.level] || LEVEL_META.normal;
    btn.textContent = meta.icon + ' ' + meta.label;
    btn.setAttribute('data-level', S.level);
    btn.setAttribute('title', 'AI 难度 · ' + meta.note + '（单人练爪时生效，点一下换一档）');
  }

  function cycleLevel() {
    var at = LEVEL_ORDER.indexOf(S.level);
    S.level = LEVEL_ORDER[(at + 1) % LEVEL_ORDER.length];
    updateLevelBtn();
    updateSeats();
    savePrefs();
    var meta = LEVEL_META[S.level];
    if (S.mode !== 'solo') toast('难度已切到「' + meta.label + '」，联机时不生效', 1600);
    else toast('AI 难度：' + meta.label + ' · ' + meta.note, 1800);
    if (S.sound) sfx('pick');
  }

  function setAvatar(img, fb, url) {
    if (url && url.indexOf('data:image/') === 0) {
      img.src = url;
      img.hidden = false;
      fb.hidden = true;
      img.onerror = function () {
        img.hidden = true;
        fb.hidden = false;
      };
    } else {
      img.hidden = true;
      img.removeAttribute('src');
      fb.hidden = false;
    }
  }

  function missingRanks(side) {
    var present = {};
    for (var i = 0; i < R.N; i++) {
      var p = S.game.board[i];
      if (p && R.sideOf(p) === side) present[R.rankOf(p)] = true;
    }
    var out = [];
    for (var r = R.ELEPHANT; r >= R.RAT; r--) {
      if (!present[r]) out.push(r);
    }
    return out;
  }

  function renderTaken(node, side) {
    if (!node) return;
    var list = missingRanks(side);
    if (!list.length) {
      node.textContent = '';
      return;
    }
    var html = '';
    for (var i = 0; i < list.length; i++) html += '<i>' + R.RANK_NAME[list[i]] + '</i>';
    node.innerHTML = html;
  }

  function updateSeats() {
    var g = S.game;
    var dom = S.dom;
    var peerActive = g.side !== S.mySide && !g.result;
    var selfActive = g.side === S.mySide && !g.result;

    dom.seatPeer.classList.toggle('is-active', peerActive);
    dom.seatSelf.classList.toggle('is-active', selfActive);

    setAvatar(dom.peerAvatar, dom.peerFallback, avatarUrl(1 - S.mySide));
    setAvatar(dom.selfAvatar, dom.selfFallback, avatarUrl(S.mySide));

    dom.peerName.textContent = S.mode === 'duo' ? peerName() : '猫 AI 托管';
    dom.selfName.textContent = (S.meta && S.meta.name) || (S.room && S.room.self && S.room.self.nick) || '本喵';

    var myTurnText = S.mySide === 0 ? '先手' : '后手';
    if (S.mode === 'duo') {
      var fs = S.room ? S.room.friendState : '';
      var fsText =
        fs === 'friends'
          ? '已互关 · 自由气泡已解锁'
          : fs === 'received'
          ? '想加你好友'
          : fs === 'sent'
          ? '好友申请已发出'
          : '陌生人房 · 只传结构化数据';
      dom.peerNote.textContent = fsText;
      dom.selfNote.textContent = '我 · ' + myTurnText + ' · 联机对局';
    } else {
      var lvNow = LEVEL_META[S.level] || LEVEL_META.normal;
      dom.peerNote.textContent = lvNow.icon + ' ' + lvNow.label + '档 · ' + lvNow.note;
      dom.selfNote.textContent = '我 · ' + myTurnText + ' · 单人练爪';
    }

    renderTaken(dom.peerTaken, 1 - S.mySide);
    renderTaken(dom.selfTaken, S.mySide);

    var fs2 = S.mode === 'duo' && S.room ? S.room.friendState : '';
    if (fs2 === 'none' || fs2 === 'received') {
      showNode(dom.friend);
      dom.friend.textContent = fs2 === 'received' ? '同意好友' : '加好友';
    } else {
      hideNode(dom.friend);
    }
  }

  function updateWait() {
    var g = S.game;
    var waiting = !g.result && g.side !== S.mySide;
    if (waiting) {
      S.dom.waitText.textContent = S.mode === 'solo' ? '猫 AI 正在算计…' : '等待对手落爪…';
      showNode(S.dom.wait);
    } else {
      hideNode(S.dom.wait);
    }
  }

  function updateButtons() {
    var dom = S.dom;
    var duo = S.mode === 'duo';
    dom.invite.textContent = duo ? '⟳ 同步棋盘' : '🎮 邀请好友';
    dom.invite.classList.toggle('dj-btn-primary', true);
    dom.undo.disabled = !!S.game.result || S.game.ply === 0;
    dom.resign.disabled = !!S.game.result;
    if (duo) dom.again.textContent = '🔄 换先再战';
    else dom.again.textContent = '🔄 再来';
  }

  function updateMode() {
    var pill = S.dom.modePill;
    pill.textContent = S.mode === 'duo' ? '联机对局' : '单人练爪';
    pill.classList.toggle('is-duo', S.mode === 'duo');
    pill.classList.toggle('is-solo', S.mode !== 'duo');
  }

  function updateAll() {
    updateMode();
    updateSeats();
    updateRecord();
    updateButtons();
    updateWait();
  }

  /* --------------------------------------------------------------- drawing */

  var boardCtx = null;
  var pawCtx = null;

  var rafPending = 0;
  var lastPaint = 0;
  var watchTimer = 0;

  // 只落笔、不排下一帧，便于被节流时手动补画一帧
  function paint(ts) {
    if (!S.lastTs) S.lastTs = ts;
    var dt = Math.min(80, ts - S.lastTs) / 1000;
    S.lastTs = ts;
    S.wave = (S.wave + dt * 1.5) % TAU;
    lastPaint = performance.now();

    if (S.geo && boardCtx && pawCtx) {
      var g = S.geo;
      boardCtx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      boardCtx.clearRect(0, 0, g.w, g.h);
      drawBoard(boardCtx);
      drawHighlights(boardCtx, ts);
      drawPieces(boardCtx, ts);
      drawAnims(boardCtx, ts);
      drawPaws(ts);
    }
  }

  function repaint() {
    try {
      paint(performance.now());
    } catch (err) {
      noop();
    }
  }

  function drawFrame(ts) {
    rafPending = 0;
    paint(ts);
    rafPending = window.requestAnimationFrame(drawFrame);
  }

  // 面板被遮挡、窗口最小化或 iframe 不可见时浏览器会暂停 rAF，
  // 用低频定时器兜底补一帧，保证棋盘不会一直空白。
  function startWatchdog() {
    if (watchTimer) return;
    watchTimer = window.setInterval(function () {
      if (performance.now() - lastPaint < 600) return;
      repaint();
    }, 500);
  }

  /* 棋盘：草地 + 沙径 + 水域 + 木桩陷阱 + 兽穴盾牌 */

  var GRASS_A = '#98d869';
  var GRASS_B = '#6cb03f';
  var SEAM = '#4f7d38';

  // 沙色通路：水域两侧与中央通道所在的行
  function isSandCell(x, y) {
    return y >= 3 && y <= 5 && (x === 0 || x === 3 || x === 6);
  }

  function cellBox(x, y) {
    var g = S.geo;
    var v = toView(x, y);
    var gap = Math.max(1, g.tile * 0.055);
    return {
      x: g.ox + v.x * g.tile + gap,
      y: g.oy + v.y * g.tile + gap,
      w: g.tile - gap * 2,
      h: g.tile - gap * 2,
      cx: g.ox + (v.x + 0.5) * g.tile,
      cy: g.oy + (v.y + 0.5) * g.tile,
    };
  }

  function drawBoard(ctx) {
    var g = S.geo;
    var tile = g.tile;
    var x;
    var y;

    // 竹木外框
    ctx.save();
    ctx.shadowColor = 'rgba(24,40,18,0.5)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 7;
    roundRect(ctx, g.ox - 10, g.oy - 10, g.bw + 20, g.bh + 20, 22);
    var fr = ctx.createLinearGradient(g.ox, g.oy - 10, g.ox, g.oy + g.bh + 10);
    fr.addColorStop(0, '#e9c288');
    fr.addColorStop(0.48, '#d3a05a');
    fr.addColorStop(1, '#b47f3c');
    ctx.fillStyle = fr;
    ctx.fill();
    ctx.restore();

    // 框内侧收边
    roundRect(ctx, g.ox - 6, g.oy - 6, g.bw + 12, g.bh + 12, 18);
    ctx.strokeStyle = 'rgba(104,64,24,0.42)';
    ctx.lineWidth = Math.max(1, tile * 0.05);
    ctx.stroke();

    // 草地缝
    roundRect(ctx, g.ox - 3, g.oy - 3, g.bw + 6, g.bh + 6, 14);
    ctx.fillStyle = SEAM;
    ctx.fill();

    // 地表
    for (y = 0; y < ROWS; y++) {
      for (x = 0; x < COLS; x++) {
        var idx = R.idx(x, y);
        var cell = R.CELL[idx];
        if (cell === R.WATER) continue;
        var b = cellBox(x, y);
        var sand = isSandCell(x, y) || cell === R.DEN;
        roundRect(ctx, b.x, b.y, b.w, b.h, tile * 0.16);
        if (sand) ctx.fillStyle = (x + y) % 2 === 0 ? '#e9cda4' : '#e0c093';
        else ctx.fillStyle = (x + y) % 2 === 0 ? GRASS_A : GRASS_B;
        ctx.fill();

        ctx.save();
        roundRect(ctx, b.x, b.y, b.w, b.h, tile * 0.16);
        ctx.clip();
        var hi = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        hi.addColorStop(0, 'rgba(255,255,255,0.26)');
        hi.addColorStop(0.42, 'rgba(255,255,255,0)');
        hi.addColorStop(1, 'rgba(0,0,0,0.08)');
        ctx.fillStyle = hi;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.restore();

        if (!sand && (x * 5 + y * 3) % 7 === 0) drawTuft(ctx, b.cx, b.cy + tile * 0.12, tile * 0.2);
      }
    }

    drawWater(ctx);
    drawDens(ctx);

    for (y = 0; y < ROWS; y++) {
      for (x = 0; x < COLS; x++) {
        if (R.CELL[R.idx(x, y)] !== R.TRAP) continue;
        var tb = cellBox(x, y);
        drawLog(ctx, tb.cx, tb.cy, tile * 0.36);
      }
    }
  }

  function drawTuft(ctx, cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = 'rgba(50,102,38,0.5)';
    ctx.lineWidth = Math.max(1.2, r * 0.28);
    ctx.lineCap = 'round';
    var blades = [-0.78, 0, 0.78];
    for (var i = 0; i < blades.length; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + blades[i] * r * 0.5, cy + r * 0.5);
      ctx.quadraticCurveTo(cx + blades[i] * r, cy - r * 0.1, cx + blades[i] * r * 0.72, cy - r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWater(ctx) {
    var g = S.geo;
    var tile = g.tile;
    var gap = Math.max(1, tile * 0.055);
    var groups = [1, 4];
    for (var gi = 0; gi < groups.length; gi++) {
      var x = g.ox + groups[gi] * tile + gap;
      var y = g.oy + 3 * tile + gap;
      var w = tile * 2 - gap * 2;
      var h = tile * 3 - gap * 2;

      roundRect(ctx, x, y, w, h, tile * 0.2);
      var wg = ctx.createLinearGradient(x, y, x, y + h);
      wg.addColorStop(0, '#5fd0ee');
      wg.addColorStop(0.5, '#2ba0da');
      wg.addColorStop(1, '#1777b3');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(12,64,96,0.55)';
      ctx.lineWidth = Math.max(1, tile * 0.06);
      ctx.stroke();

      ctx.save();
      roundRect(ctx, x, y, w, h, tile * 0.2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.26)';
      ctx.lineWidth = Math.max(1.2, tile * 0.085);
      for (var i = 0; i < 5; i++) {
        var bx = x + (w * (i + 0.5)) / 5;
        ctx.beginPath();
        for (var sy = 0; sy <= h; sy += 8) {
          var px = bx + Math.sin(sy / (tile * 0.72) + S.wave + i * 0.9) * tile * 0.055;
          if (sy === 0) ctx.moveTo(px, y + sy);
          else ctx.lineTo(px, y + sy);
        }
        ctx.stroke();
      }
      var gl = ctx.createLinearGradient(x, y, x, y + tile * 0.4);
      gl.addColorStop(0, 'rgba(255,255,255,0.18)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(x, y, w, tile * 0.4);
      ctx.restore();
    }
  }

  function hexPath(ctx, cx, cy, r, squash) {
    ctx.beginPath();
    for (var k = 0; k < 6; k++) {
      var a = (Math.PI / 3) * k;
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r * squash;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawFang(ctx, x, y, w, h, dir) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x - w * 0.14, y + dir * h * 0.62, x + w * 0.04, y + dir * h);
    ctx.quadraticCurveTo(x + w * 0.2, y + dir * h * 0.5, x + w / 2, y);
    ctx.closePath();
    ctx.fillStyle = '#fbf6e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(108,92,64,0.4)';
    ctx.lineWidth = Math.max(0.8, w * 0.12);
    ctx.stroke();
  }

  function drawDen(ctx, cx, cy, r, mine, dir) {
    ctx.save();
    ctx.shadowColor = 'rgba(16,44,30,0.35)';
    ctx.shadowBlur = Math.max(3, r * 0.5);
    ctx.shadowOffsetY = r * 0.14;
    hexPath(ctx, cx, cy, r, 0.94);
    var dg = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    dg.addColorStop(0, mine ? '#5cc6da' : '#63cfe0');
    dg.addColorStop(0.55, mine ? '#3a9fb6' : '#42a9bf');
    dg.addColorStop(1, mine ? '#1f7086' : '#287d93');
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.restore();

    hexPath(ctx, cx, cy, r, 0.94);
    ctx.strokeStyle = 'rgba(8,56,70,0.62)';
    ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.stroke();

    hexPath(ctx, cx, cy, r * 0.66, 0.94);
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.19, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();

    drawFang(ctx, cx - r * 0.44, cy - dir * r * 0.82, r * 0.38, r * 0.56, dir);
    drawFang(ctx, cx + r * 0.44, cy - dir * r * 0.82, r * 0.38, r * 0.56, dir);
  }

  function drawDens(ctx) {
    var g = S.geo;
    var tile = g.tile;
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var idx = R.idx(x, y);
        if (R.CELL[idx] !== R.DEN) continue;
        var b = cellBox(x, y);
        var dir = b.cy < g.oy + g.bh / 2 ? -1 : 1;
        drawDen(ctx, b.cx, b.cy, tile * 0.46, R.OWNER[idx] === S.mySide, dir);
      }
    }
  }

  function drawLog(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.14, r * 1.0, r * 0.9, 0, 0, TAU);
    ctx.fillStyle = 'rgba(38,30,14,0.22)';
    ctx.fill();

    var lg = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.36, r * 0.12, cx, cy, r);
    lg.addColorStop(0, '#e3b478');
    lg.addColorStop(1, '#b07c42');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(102,64,24,0.8)';
    ctx.lineWidth = Math.max(1, r * 0.11);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(112,72,28,0.5)';
    ctx.lineWidth = Math.max(0.8, r * 0.055);
    for (var i = 0; i < 6; i++) {
      var a = (TAU * i) / 6 + 0.42;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.18, cy + Math.sin(a) * r * 0.18);
      ctx.lineTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawPawGlyph(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.22, r * 0.72, r * 0.6, 0, 0, TAU);
    ctx.fill();
    for (var i = 0; i < 4; i++) {
      var a = -Math.PI * 0.82 + (i * Math.PI * 0.54) / 2.6;
      var ox = Math.cos(a) * r * 0.78;
      var oy = Math.sin(a) * r * 0.78 - r * 0.34;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r * 0.2, 0, TAU);
      ctx.fill();
    }
  }

  /* ------------------------------------------------------- 卡通动物棋子 */

  var FUR = {
    1: { main: '#b4bac4', dark: '#8d95a2', light: '#eef1f5', inner: '#efa2b2' },
    2: { main: '#dcc6a1', dark: '#ac9678', light: '#f8eed9', inner: '#f2a3ad' },
    3: { main: '#d9954f', dark: '#b5752f', light: '#f7e6cd', inner: '#e8848a' },
    4: { main: '#929dab', dark: '#6f7a88', light: '#e9eef4', inner: '#cf818d' },
    5: { main: '#eeb43a', dark: '#cf9220', light: '#fdf2d2', inner: '#e99086' },
    6: { main: '#f09a31', dark: '#cf7718', light: '#fdf0da', inner: '#e99086' },
    7: { main: '#f0ab49', dark: '#cd8224', light: '#fdf0d9', inner: '#e79a86' },
    8: { main: '#8ba1bc', dark: '#6e86a1', light: '#e8eef6', inner: '#cf9aa4' },
  };

  function circleFill(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function earCircle(ctx, x, y, r, fur, inner) {
    circleFill(ctx, x, y, r, fur);
    circleFill(ctx, x, y, r * 0.52, inner);
  }

  function earTri(ctx, x, y, s, fur) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y + s * 0.46);
    ctx.quadraticCurveTo(x, y - s * 0.7, x + s * 0.5, y + s * 0.46);
    ctx.closePath();
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.24, y + s * 0.28);
    ctx.quadraticCurveTo(x, y - s * 0.26, x + s * 0.24, y + s * 0.28);
    ctx.closePath();
    ctx.fillStyle = 'rgba(244,168,178,0.82)';
    ctx.fill();
  }

  /* --- 耳朵与毛型小件 --- */

  function pointedEar(ctx, x, y, s, fur, inner, tilt, wide) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(wide || 1, 1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.54, s * 0.46);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.52, s * 0.02, -s * 0.88);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.46, s * 0.56, s * 0.44);
    ctx.closePath();
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, s * 0.26);
    ctx.quadraticCurveTo(-s * 0.1, -s * 0.22, s * 0.02, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s * 0.29, s * 0.24);
    ctx.closePath();
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.restore();
  }

  function floppyEar(ctx, x, y, s, fur, inner, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.27, s * 0.52, 0, 0, TAU);
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.strokeStyle = 'rgba(64,40,14,0.4)';
    ctx.lineWidth = Math.max(0.8, s * 0.07);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 0.02, s * 0.06, s * 0.13, s * 0.32, 0, 0, TAU);
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.restore();
  }

  function ruffSpike(ctx, x, y, w, h, dir) {
    ctx.beginPath();
    ctx.moveTo(x, y - h * 0.5);
    ctx.lineTo(x + dir * w, y);
    ctx.lineTo(x, y + h * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  function drawFace(ctx, cx, cy, s, rank) {
    var c = FUR[rank] || FUR[1];
    var i;
    var e;

    var hx = s * 0.9;
    var hy = s * 0.84;
    if (rank === 2) { hx = s * 0.86; hy = s * 0.8; }
    else if (rank === 3) { hx = s * 0.94; hy = s * 0.8; }
    else if (rank === 4) { hx = s * 0.84; hy = s * 0.88; }

    /* ---------- 耳朵（先画在脸盘后面） ---------- */
    if (rank === 1) {
      earCircle(ctx, cx - s * 0.74, cy - s * 0.56, s * 0.42, c.dark, c.inner);
      earCircle(ctx, cx + s * 0.74, cy - s * 0.56, s * 0.42, c.dark, c.inner);
    } else if (rank === 2) {
      pointedEar(ctx, cx - s * 0.54, cy - s * 0.44, s * 0.98, c.dark, 'rgba(246,166,178,0.92)', -0.26, 1);
      pointedEar(ctx, cx + s * 0.54, cy - s * 0.44, s * 0.98, c.dark, 'rgba(246,166,178,0.92)', 0.26, 1);
    } else if (rank === 3) {
      floppyEar(ctx, cx - s * 0.84, cy + s * 0.02, s * 1.16, '#8a5620', 'rgba(240,206,168,0.4)', -0.24);
      floppyEar(ctx, cx + s * 0.84, cy + s * 0.02, s * 1.16, '#8a5620', 'rgba(240,206,168,0.4)', 0.24);
    } else if (rank === 4) {
      pointedEar(ctx, cx - s * 0.48, cy - s * 0.5, s * 0.9, c.dark, 'rgba(238,242,248,0.8)', -0.12, 1.4);
      pointedEar(ctx, cx + s * 0.48, cy - s * 0.5, s * 0.9, c.dark, 'rgba(238,242,248,0.8)', 0.12, 1.4);
    } else if (rank === 5 || rank === 6) {
      earCircle(ctx, cx - s * 0.64, cy - s * 0.54, s * 0.34, c.dark, 'rgba(252,238,214,0.9)');
      earCircle(ctx, cx + s * 0.64, cy - s * 0.54, s * 0.34, c.dark, 'rgba(252,238,214,0.9)');
    } else if (rank === 7) {
      for (i = 0; i < 12; i++) {
        e = (TAU * i) / 12;
        circleFill(ctx, cx + Math.cos(e) * s * 0.78, cy + Math.sin(e) * s * 0.78, s * 0.3, '#b8631c');
      }
      circleFill(ctx, cx, cy, s * 0.88, '#e0973f');
    } else if (rank === 8) {
      ctx.beginPath();
      ctx.ellipse(cx - s * 0.72, cy + s * 0.02, s * 0.38, s * 0.54, -0.18, 0, TAU);
      ctx.fillStyle = '#a9bed7';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + s * 0.72, cy + s * 0.02, s * 0.38, s * 0.54, 0.18, 0, TAU);
      ctx.fill();
    }

    /* ---------- 狼的颊部尖毛 ---------- */
    if (rank === 4) {
      ctx.fillStyle = '#7c8a9c';
      ruffSpike(ctx, cx - s * 0.9, cy - s * 0.08, s * 0.46, s * 0.5, -1);
      ruffSpike(ctx, cx - s * 0.84, cy + s * 0.34, s * 0.38, s * 0.44, -1);
      ruffSpike(ctx, cx + s * 0.9, cy - s * 0.08, s * 0.46, s * 0.5, 1);
      ruffSpike(ctx, cx + s * 0.84, cy + s * 0.34, s * 0.38, s * 0.44, 1);
    }

    /* ---------- 脸盘 ---------- */
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.04, hx, hy, 0, 0, TAU);
    ctx.fillStyle = c.main;
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,50,30,0.16)';
    ctx.lineWidth = Math.max(0.8, s * 0.05);
    ctx.stroke();

    /* ---------- 面部小花纹 ---------- */
    if (rank === 6) {
      ctx.save();
      ctx.strokeStyle = 'rgba(122,58,12,0.72)';
      ctx.lineWidth = Math.max(1, s * 0.14);
      ctx.lineCap = 'round';
      var stripes = [
        [-0.44, -0.5, -0.12, -0.34],
        [0.44, -0.5, 0.12, -0.34],
        [-0.66, 0.06, -0.38, 0.1],
        [0.66, 0.06, 0.38, 0.1],
        [-0.06, -0.66, 0.06, -0.44],
      ];
      for (i = 0; i < stripes.length; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + stripes[i][0] * s, cy + stripes[i][1] * s);
        ctx.lineTo(cx + stripes[i][2] * s, cy + stripes[i][3] * s);
        ctx.stroke();
      }
      ctx.restore();
    } else if (rank === 5) {
      var spots = [
        [-0.46, -0.38, 0.085],
        [0.46, -0.38, 0.085],
        [-0.16, -0.56, 0.07],
        [0.18, -0.56, 0.07],
        [-0.66, -0.08, 0.06],
        [0.66, -0.08, 0.06],
      ];
      for (i = 0; i < spots.length; i++) {
        circleFill(ctx, cx + spots[i][0] * s, cy + spots[i][1] * s, spots[i][2] * s, 'rgba(122,80,22,0.55)');
      }
    } else if (rank === 2) {
      // 猫：额头 M 纹 + 两颊虎斑 + 浅色口鼻圈
      ctx.save();
      ctx.strokeStyle = 'rgba(126,100,70,0.62)';
      ctx.lineWidth = Math.max(1, s * 0.1);
      ctx.lineCap = 'round';
      for (i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * s * 0.26, cy - s * 0.62);
        ctx.lineTo(cx + i * s * 0.3, cy - s * 0.34);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(126,100,70,0.5)';
      for (i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.moveTo(cx + i * s * 0.54, cy - s * 0.2);
        ctx.quadraticCurveTo(cx + i * s * 0.78, cy - s * 0.04, cx + i * s * 0.64, cy + s * 0.16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + i * s * 0.5, cy + s * 0.06);
        ctx.quadraticCurveTo(cx + i * s * 0.74, cy + s * 0.2, cx + i * s * 0.58, cy + s * 0.38);
        ctx.stroke();
      }
      ctx.restore();
      circleFill(ctx, cx, cy + s * 0.4, s * 0.44, c.light);
    } else if (rank === 3) {
      // 狗：一边眼罩 + 大浅色吻部
      circleFill(ctx, cx - s * 0.42, cy - s * 0.14, s * 0.36, 'rgba(112,62,20,0.6)');
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.44, s * 0.54, s * 0.36, 0, 0, TAU);
      ctx.fillStyle = c.light;
      ctx.fill();
    } else if (rank === 4) {
      // 狼：上半脸压深 + 浅色长吻
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.04, hx, hy, 0, 0, TAU);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(cx, cy - s * 0.56, s * 1.04, s * 0.64, 0, 0, TAU);
      ctx.fillStyle = 'rgba(78,90,104,0.62)';
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.54, s * 0.36, s * 0.32, 0, 0, TAU);
      ctx.fillStyle = '#e9eef4';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,251,255,0.45)';
      ctx.lineWidth = Math.max(0.8, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.04);
      ctx.lineTo(cx, cy + s * 0.24);
      ctx.stroke();
    } else if (rank === 7) {
      circleFill(ctx, cx, cy + s * 0.04, s * 0.74, '#f3b357');
    }

    /* ---------- 眼睛 ---------- */
    var eyeX = s * 0.36;
    var eyeY = cy - s * 0.14;
    var eyeR = Math.max(1, s * 0.15);

    if (rank === 2) {
      for (i = -1; i <= 1; i += 2) {
        ctx.save();
        ctx.translate(cx + i * eyeX, eyeY);
        ctx.rotate(i * 0.18);
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeR * 1.2, eyeR * 1.16, 0, 0, TAU);
        ctx.fillStyle = '#e5b45c';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeR * 0.38, eyeR * 0.98, 0, 0, TAU);
        ctx.fillStyle = '#231f1c';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(eyeR * 0.5, -eyeR * 0.46, eyeR * 0.3, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    } else if (rank === 4) {
      for (i = -1; i <= 1; i += 2) {
        ctx.save();
        ctx.translate(cx + i * eyeX, eyeY);
        ctx.rotate(i * 0.26);
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeR * 1.24, eyeR * 0.82, 0, 0, TAU);
        ctx.fillStyle = '#2a2b33';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(eyeR * 0.34, -eyeR * 0.3, eyeR * 0.26, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#2c2a2e';
      ctx.beginPath();
      ctx.ellipse(cx - eyeX, eyeY, eyeR, eyeR * 1.2, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + eyeX, eyeY, eyeR, eyeR * 1.2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(cx - eyeX + eyeR * 0.3, eyeY - eyeR * 0.5, eyeR * 0.38, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + eyeX + eyeR * 0.3, eyeY - eyeR * 0.5, eyeR * 0.38, 0, TAU);
      ctx.fill();
    }

    /* ---------- 眉毛 ---------- */
    if (rank === 4 || rank === 6) {
      ctx.strokeStyle = rank === 4 ? 'rgba(44,56,70,0.85)' : 'rgba(84,46,16,0.7)';
      ctx.lineWidth = Math.max(1, s * 0.095);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - eyeX - s * 0.2, eyeY - s * 0.32);
      ctx.lineTo(cx - eyeX + s * 0.14, eyeY - s * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + eyeX + s * 0.2, eyeY - s * 0.32);
      ctx.lineTo(cx + eyeX - s * 0.14, eyeY - s * 0.18);
      ctx.stroke();
    }

    /* ---------- 口鼻 ---------- */
    if (rank === 8) {
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = Math.max(2, s * 0.34);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.14);
      ctx.quadraticCurveTo(cx + s * 0.04, cy + s * 0.72, cx - s * 0.24, cy + s * 0.94);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(1, s * 0.1);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.04, cy + s * 0.2);
      ctx.quadraticCurveTo(cx - s * 0.02, cy + s * 0.66, cx - s * 0.22, cy + s * 0.88);
      ctx.stroke();
      ctx.strokeStyle = '#fbf5e4';
      ctx.lineWidth = Math.max(1, s * 0.12);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy + s * 0.4);
      ctx.lineTo(cx - s * 0.44, cy + s * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.3, cy + s * 0.4);
      ctx.lineTo(cx + s * 0.44, cy + s * 0.62);
      ctx.stroke();
      return;
    }

    if (rank === 2) {
      // 猫：小三角粉鼻 + w 形嘴 + 白胡须
      circleFill(ctx, cx - s * 0.27, cy + s * 0.38, s * 0.18, c.light);
      circleFill(ctx, cx + s * 0.27, cy + s * 0.38, s * 0.18, c.light);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.12, cy + s * 0.28);
      ctx.lineTo(cx + s * 0.12, cy + s * 0.28);
      ctx.lineTo(cx, cy + s * 0.44);
      ctx.closePath();
      ctx.fillStyle = '#e26f88';
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,66,50,0.62)';
      ctx.lineWidth = Math.max(0.9, s * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.44);
      ctx.quadraticCurveTo(cx - s * 0.07, cy + s * 0.56, cx - s * 0.18, cy + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.44);
      ctx.quadraticCurveTo(cx + s * 0.07, cy + s * 0.56, cx + s * 0.18, cy + s * 0.5);
      ctx.stroke();
      for (i = -1; i <= 1; i++) {
        ctx.strokeStyle = 'rgba(88,70,52,0.55)';
        ctx.lineWidth = Math.max(0.8, s * 0.05);
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.34, cy + s * 0.36 + i * s * 0.07);
        ctx.lineTo(cx - s * 0.96, cy + s * 0.22 + i * s * 0.16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + s * 0.34, cy + s * 0.36 + i * s * 0.07);
        ctx.lineTo(cx + s * 0.96, cy + s * 0.22 + i * s * 0.16);
        ctx.stroke();
      }
      return;
    }

    if (rank === 3) {
      // 狗：大黑鼻 + 张嘴吐舌头
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.26, s * 0.21, s * 0.15, 0, 0, TAU);
      ctx.fillStyle = '#3b2d26';
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,62,44,0.6)';
      ctx.lineWidth = Math.max(0.9, s * 0.06);
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.4);
      ctx.lineTo(cx, cy + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.5);
      ctx.quadraticCurveTo(cx - s * 0.11, cy + s * 0.58, cx - s * 0.2, cy + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.5);
      ctx.quadraticCurveTo(cx + s * 0.11, cy + s * 0.58, cx + s * 0.2, cy + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.16, cy + s * 0.54);
      ctx.quadraticCurveTo(cx, cy + s * 0.94, cx + s * 0.16, cy + s * 0.54);
      ctx.closePath();
      ctx.fillStyle = '#f07280';
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,60,72,0.4)';
      ctx.lineWidth = Math.max(0.6, s * 0.035);
      ctx.stroke();
      return;
    }

    if (rank === 4) {
      // 狼：长吻 + 黑鼻 + 獠牙
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.26, s * 0.17, s * 0.13, 0, 0, TAU);
      ctx.fillStyle = '#24242c';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56,60,74,0.7)';
      ctx.lineWidth = Math.max(0.9, s * 0.06);
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.39);
      ctx.lineTo(cx, cy + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.22, cy + s * 0.5);
      ctx.quadraticCurveTo(cx, cy + s * 0.6, cx + s * 0.22, cy + s * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#fdfaf2';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.17, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.08, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.125, cy + s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.08, cy + s * 0.5);
      ctx.lineTo(cx + s * 0.17, cy + s * 0.5);
      ctx.lineTo(cx + s * 0.125, cy + s * 0.72);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // 鼠 / 豹 / 虎 / 狮：浅色口鼻 + 深色鼻头
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.42, s * 0.44, s * 0.3, 0, 0, TAU);
    ctx.fillStyle = c.light;
    ctx.fill();

    if (rank === 1) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.32, s * 0.15, s * 0.11, 0, 0, TAU);
      ctx.fillStyle = '#f0a0ae';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.34, s * 0.15, s * 0.11, 0, 0, TAU);
      ctx.fillStyle = '#493a33';
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(72,56,44,0.55)';
    ctx.lineWidth = Math.max(0.8, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.44);
    ctx.lineTo(cx, cy + s * 0.56);
    ctx.stroke();

    if (rank === 1 || rank === 5 || rank === 6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = Math.max(0.7, s * 0.04);
      for (var w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.32, cy + s * 0.4 + w * s * 0.05);
        ctx.lineTo(cx - s * 0.88, cy + s * 0.3 + w * s * 0.13);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + s * 0.32, cy + s * 0.4 + w * s * 0.05);
        ctx.lineTo(cx + s * 0.88, cy + s * 0.3 + w * s * 0.13);
        ctx.stroke();
      }
    }
  }

  function drawPiece(ctx, cx, cy, r, p, opts) {
    if (!p) return;
    var side = R.sideOf(p);
    var rank = R.rankOf(p);
    var scale = (opts && opts.scale) || 1;
    var alpha = opts && opts.alpha !== undefined ? opts.alpha : 1;
    r *= scale;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 落地影
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.24, r * 0.9, r * 0.55, 0, 0, TAU);
    ctx.fillStyle = 'rgba(26,44,16,0.3)';
    ctx.fill();

    // 阵营色底盘 + 奶油内圈
    var warm = side === S.mySide;
    var rg = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    if (warm) {
      rg.addColorStop(0, '#ffc47f');
      rg.addColorStop(0.55, '#f58322');
      rg.addColorStop(1, '#cc4c07');
    } else {
      rg.addColorStop(0, '#8fe3fb');
      rg.addColorStop(0.55, '#2fa8e0');
      rg.addColorStop(1, '#0b6499');
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = rg;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, TAU);
    ctx.fillStyle = '#fdf8ec';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,40,0.18)';
    ctx.lineWidth = Math.max(1, r * 0.045);
    ctx.stroke();

    drawFace(ctx, cx, cy + r * 0.02, r * 0.62, rank);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = 'rgba(56,32,10,0.38)';
    ctx.lineWidth = Math.max(1, r * 0.055);
    ctx.stroke();

    // 顶部高光
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, Math.PI * 1.1, Math.PI * 1.56);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.stroke();

    // 踩对方陷阱提示
    if (opts && opts.ax !== undefined && opts.ax >= 0) {
      var cellIdx = R.idx(opts.ax, opts.ay);
      if (R.CELL[cellIdx] === R.TRAP && R.OWNER[cellIdx] !== side) {
        ctx.setLineDash([r * 0.22, r * 0.16]);
        ctx.strokeStyle = 'rgba(255,86,72,0.9)';
        ctx.lineWidth = Math.max(1.2, r * 0.1);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.08, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  function drawHighlights(ctx, ts) {
    var g = S.geo;
    var gs = S.game;
    if (!gs) return;

    // 上一步
    if (gs.last) {
      var a = center(gs.last.fx, gs.last.fy);
      var b = center(gs.last.tx, gs.last.ty);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = Math.max(1.4, g.tile * 0.045);
      ctx.setLineDash([g.tile * 0.16, g.tile * 0.14]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // 选中
    if (S.sel) {
      var c = center(S.sel.x, S.sel.y);
      var pulse = 0.5 + 0.5 * Math.sin(ts / 260);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,231,150,' + (0.6 + pulse * 0.35) + ')';
      ctx.lineWidth = Math.max(2, g.tile * 0.07);
      ctx.beginPath();
      ctx.arc(c.x, c.y, g.tile * 0.46, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 可落点
    for (var i = 0; i < S.hints.length; i++) {
      var m = S.hints[i];
      var p = center(m.tx, m.ty);
      if (m.capt) {
        ctx.save();
        ctx.strokeStyle = 'rgba(232,86,72,0.82)';
        ctx.lineWidth = Math.max(1.6, g.tile * 0.05);
        ctx.beginPath();
        ctx.arc(p.x, p.y, g.tile * 0.45, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else {
        var rad = g.tile * (0.13 + 0.015 * Math.sin(ts / 300 + i));
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, TAU);
        ctx.fillStyle = 'rgba(34,68,26,0.55)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.62, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fill();
      }
    }
  }

  function activeMoveTargets() {
    var hide = {};
    var now = performance.now();
    for (var i = 0; i < S.anims.length; i++) {
      var a = S.anims[i];
      if (a.kind === 'move' && now - a.t0 < a.dur) hide[a.tx + ',' + a.ty] = true;
    }
    return hide;
  }

  function drawPieces(ctx, ts) {
    var g = S.geo;
    var hide = activeMoveTargets();
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var p = S.game.board[R.idx(x, y)];
        if (!p) continue;
        if (hide[x + ',' + y]) continue;
        var c = center(x, y);
        drawPiece(ctx, c.x, c.y, g.tile * 0.43, p, { ax: x, ay: y });
      }
    }
  }

  function drawAnims(ctx, ts) {
    var g = S.geo;
    for (var i = S.anims.length - 1; i >= 0; i--) {
      var a = S.anims[i];
      var k = (ts - a.t0) / a.dur;
      if (k < 0) continue;
      if (k >= 1) {
        S.anims.splice(i, 1);
        continue;
      }
      if (a.kind === 'move') {
        var from = center(a.fx, a.fy);
        var to = center(a.tx, a.ty);
        var e = easeOut(k);
        var x = from.x + (to.x - from.x) * e;
        var y = from.y + (to.y - from.y) * e;
        if (a.jump) y -= Math.sin(Math.PI * k) * g.tile * 0.42;
        drawPiece(ctx, x, y, g.tile * 0.43, a.p, { scale: 1 + Math.sin(Math.PI * k) * 0.08 });
      } else if (a.kind === 'pop') {
        var cp = center(a.x, a.y);
        drawPiece(ctx, cp.x, cp.y, g.tile * 0.43, a.p, {
          scale: 1 + k * 0.5,
          alpha: 1 - k,
        });
      }
    }
  }

  function drawPaws(ts) {
    var g = S.geo;
    pawCtx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    pawCtx.clearRect(0, 0, g.w, g.h);
    for (var i = S.pawAnims.length - 1; i >= 0; i--) {
      var a = S.pawAnims[i];
      var k = (ts - a.t0) / a.dur;
      if (k < 0) continue;
      if (k >= 1) {
        S.pawAnims.splice(i, 1);
        continue;
      }
      var target = center(a.x, a.y);
      var mine = a.side === S.mySide;
      var startY = mine ? g.h + g.tile * 1.1 : -g.tile * 1.1;
      var press = k < 0.62 ? easeOut(k / 0.62) : 1;
      var y = startY + (target.y - startY) * press;
      var lift = k > 0.8 ? easeIn((k - 0.8) / 0.2) : 0;
      y -= lift * g.tile * 1.5;
      var alpha = 1 - lift;

      var img = spriteFor(pawUrl(a.side));
      pawCtx.save();
      pawCtx.globalAlpha = alpha;
      pawCtx.translate(target.x, y);
      if (mine) pawCtx.rotate(Math.PI);
      if (img) {
        var h = g.tile * 2.05;
        var w = h * (img.naturalWidth / img.naturalHeight);
        pawCtx.drawImage(img, -w / 2, -h * 0.7, w, h);
      } else {
        var col = mine ? 'rgba(224,90,64,0.92)' : 'rgba(44,127,140,0.92)';
        // 无贴图时：一条渐隐的前肢 + 一枚爪印；前肢朝自己那一侧的屏幕边缘
        var dir = mine ? -1 : 1;
        var arm = pawCtx.createLinearGradient(0, 0, 0, dir * g.tile * 1.25);
        arm.addColorStop(0, col);
        arm.addColorStop(1, 'rgba(20,16,14,0)');
        pawCtx.fillStyle = arm;
        pawCtx.beginPath();
        pawCtx.moveTo(-g.tile * 0.2, 0);
        pawCtx.lineTo(g.tile * 0.2, 0);
        pawCtx.lineTo(g.tile * 0.13 * dir, g.tile * 1.2 * dir);
        pawCtx.lineTo(-g.tile * 0.13 * dir, g.tile * 1.2 * dir);
        pawCtx.closePath();
        pawCtx.fill();
        drawPawGlyph(pawCtx, 0, 0, g.tile * 0.34, col);
      }
      pawCtx.restore();
    }
  }

  /* ---------------------------------------------------------------- input */

  function pointerCell(ev) {
    var g = S.geo;
    if (!g) return null;
    var rect = S.dom.board.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;
    var vx = Math.floor((px - g.ox) / g.tile);
    var vy = Math.floor((py - g.oy) / g.tile);
    if (vx < 0 || vy < 0 || vx >= COLS || vy >= ROWS) return null;
    return fromView(vx, vy);
  }

  /* ----------------------------------------------------------------- boot */

  function cacheDom() {
    var d = S.dom;
    d.stage = $('dj-stage');
    d.board = $('dj-board');
    d.paw = $('dj-paw');
    d.toast = $('dj-toast');
    d.wait = $('dj-wait');
    d.waitText = $('dj-wait-text');
    d.modePill = $('dj-mode-pill');
    d.record = $('dj-record');
    d.clear = $('dj-clear');
    d.sound = $('dj-sound');
    d.level = $('dj-level');
    d.help = $('dj-help');
    d.seatPeer = $('dj-seat-peer');
    d.seatSelf = $('dj-seat-self');
    d.peerAvatar = $('dj-peer-avatar');
    d.peerFallback = $('dj-peer-fallback');
    d.peerName = $('dj-peer-name');
    d.peerNote = $('dj-peer-note');
    d.peerTaken = $('dj-peer-taken');
    d.selfAvatar = $('dj-self-avatar');
    d.selfFallback = $('dj-self-fallback');
    d.selfName = $('dj-self-name');
    d.selfNote = $('dj-self-note');
    d.selfTaken = $('dj-self-taken');
    d.friend = $('dj-friend');
    d.emotes = $('dj-emotes');
    d.invite = $('dj-invite');
    d.undo = $('dj-undo');
    d.again = $('dj-again');
    d.resign = $('dj-resign');
    d.ask = $('dj-ask');
    d.askTitle = $('dj-ask-title');
    d.askText = $('dj-ask-text');
    d.askOk = $('dj-ask-ok');
    d.askCancel = $('dj-ask-cancel');
    d.result = $('dj-result');
    d.resultIcon = $('dj-result-icon');
    d.resultTitle = $('dj-result-title');
    d.resultText = $('dj-result-text');
    d.resultAgain = $('dj-result-again');
    d.resultClose = $('dj-result-close');
    d.sheet = $('dj-sheet');
    boardCtx = d.board.getContext('2d');
    pawCtx = d.paw.getContext('2d');
  }

  function bindUi() {
    var d = S.dom;

    d.board.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var cell = pointerCell(ev);
      if (cell) tap(cell.x, cell.y);
      else {
        S.sel = null;
        S.hints = [];
      }
    });

    d.board.addEventListener('pointermove', function (ev) {
      var cell = pointerCell(ev);
      S.hover = cell;
      d.board.style.cursor = cell ? 'pointer' : 'default';
    });

    d.board.addEventListener('pointerleave', function () {
      S.hover = null;
    });

    d.emotes.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-emote]') : null;
      if (!btn) return;
      showEmote(btn.getAttribute('data-emote'), true);
    });

    d.invite.addEventListener('click', invitePeer);

    d.undo.addEventListener('click', function () {
      if (S.game.result) return toast('这局已经结束，直接再来一局吧');
      if (S.mode === 'solo') {
        var n = S.game.side === S.mySide ? 2 : 1;
        n = Math.min(n, S.game.hist.length);
        if (!n) return toast('还没落子呢');
        R.undo(S.game, n);
        S.sel = null;
        S.hints = [];
        updateAll();
        if (S.game.side !== S.mySide) aiTurn();
        toast('回退 ' + n + ' 步');
        return;
      }
      var need = Math.min(S.game.side === S.mySide ? 2 : 1, S.game.hist.length);
      if (!need) return toast('还没落子呢');
      send({ t: 'u', a: 'q', n: need });
      toast('已向对手发出悔棋请求…');
    });

    d.again.addEventListener('click', function () {
      if (S.mode === 'solo') {
        newRound(false);
        toast('新的一局，请落爪');
      } else {
        send({ t: 'm', a: 'q' });
        toast('已请求换先再战…');
      }
    });

    d.resign.addEventListener('click', function () {
      ask({
        title: '要认输吗？',
        text: '认输会记一场败局，桌面上的猫会有点蔫。',
        ok: '认输',
        cancel: '再撑撑',
        onOk: function () {
          hideAsk();
          if (S.mode === 'duo') send({ t: 'r' });
          finish({ winner: 1 - S.mySide, reason: 'resign' });
        },
        onCancel: hideAsk,
      });
    });

    d.friend.addEventListener('click', function () {
      if (!S.room) return;
      if (S.room.friendState === 'received') call('visit', 'acceptFriend').catch(noteLinkError);
      else call('visit', 'requestFriend').catch(noteLinkError);
    });

    d.sound.addEventListener('click', function () {
      S.sound = !S.sound;
      updateSoundBtn();
      savePrefs();
      if (S.sound) sfx('pick');
    });

    if (d.level) {
      d.level.addEventListener('click', cycleLevel);
    }

    d.help.addEventListener('click', function () {
      showNode(d.sheet);
    });
    $('dj-sheet-close').addEventListener('click', function () {
      hideNode(d.sheet);
    });
    if (d.clear) {
      d.clear.addEventListener('click', function () {
        S.stats = { w: 0, l: 0, d: 0 };
        call('storage', 'remove', STORE_STATS).catch(noop);
        updateRecord();
        toast('本机战绩已清空', 1800);
      });
    }
    $('dj-sheet-ok').addEventListener('click', function () {
      hideNode(d.sheet);
    });

    d.askOk.addEventListener('click', function () {
      var a = S.asks;
      if (a && typeof a.onOk === 'function') a.onOk();
      else hideAsk();
    });
    d.askCancel.addEventListener('click', function () {
      var a = S.asks;
      if (a && typeof a.onCancel === 'function') a.onCancel();
      else hideAsk();
    });

    d.resultAgain.addEventListener('click', function () {
      hideNode(d.result);
      S.dom.resultAgain.blur();
      if (S.mode === 'duo') {
        send({ t: 'm', a: 'q' });
        toast('已请求再来一局…');
      } else {
        newRound(false);
      }
    });
    d.resultClose.addEventListener('click', function () {
      hideNode(d.result);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!d.sheet.hidden) {
        hideNode(d.sheet);
        return;
      }
      if (!d.result.hidden) {
        hideNode(d.result);
        return;
      }
      if (!d.ask.hidden) {
        hideAsk();
        return;
      }
      S.sel = null;
      S.hints = [];
    });

    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () {
        resize();
      });
      ro.observe(d.stage);
      S.bound.push(function () {
        if (ro) ro.disconnect();
      });
    } else {
      window.addEventListener('resize', resize);
    }
  }

  function bindVisit() {
    var K = sdk();
    if (!K || !K.visit || typeof K.visit.on !== 'function') return;
    if (S.visitBound) return;
    S.visitBound = true;
    var pairs = [
      ['roomChanged', applyRoom],
      ['msg', onMsg],
      ['invite', onInvite],
      ['inviteReply', onInviteReply],
      ['inviteCancel', function () {
        hideAsk();
        toast('对方收回邀请');
      }],
      ['exit', function () {
        if (S.mode === 'duo') switchToSolo('对手离开了这局');
      }],
      ['error', function (err) {
        noteLinkError(err);
      }],
    ];
    pairs.forEach(function (pair) {
      try {
        var off = K.visit.on(pair[0], function (payload) {
          try {
            pair[1](payload);
          } catch (err) {
            noop();
          }
        });
        if (typeof off === 'function') S.bound.push(off);
      } catch (err) {
        noop();
      }
    });
  }

  var netTimer = 0;

  // 握手重试与静默自愈：丢包时不会出现「一端空棋盘」或两端各下一盘
  function netTick() {
    if (S.mode !== 'duo' || !S.sdk) return;
    var now = Date.now();
    if (!S.ack) {
      if (now - S.joinedAt > 2400 && S.hand < 4) {
        S.hand += 1;
        if (S.host) sendInit();
        else send({ t: 'hello' });
      }
      return;
    }
    if (S.game.result) return;
    if (S.game.side !== S.mySide && now - S.lastNet > 20000) requestSync('idle', true);
  }

  function startNetTick() {
    if (netTimer) return;
    netTimer = window.setInterval(netTick, 3000);
  }

  function boot() {
    cacheDom();
    if (!S.dom.board || boardCtx === null) return;
    S.sdk = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;
    S.game = R.createGame();
    bindUi();
    resize();
    updateAll();
    updateSoundBtn();
    updateLevelBtn();
    loadPrefs();
    // 先同步落第一帧，再接入动画循环（iframe 被节流时首帧也不会空白）
    paint(performance.now());
    rafPending = window.requestAnimationFrame(drawFrame);
    startWatchdog();
    startNetTick();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        resize();
        repaint();
      }
    });

    if (!S.sdk) {
      toast('独立预览：联机功能需要在 KuroCat 客户端里使用', 3600);
      S.booted = true;
      return;
    }

    // 宿主桥就绪后再绑定联机事件
    Promise.resolve()
      .then(function () {
        return S.sdk.ready();
      })
      .then(function (init) {
        S.booted = true;
        if (init && init.skill) S.skillId = init.skill.id || '';
        if (init && init.petMeta) S.meta = init.petMeta;
        bindVisit();
        preloadSprites();
        updateAll();
        if (S.sdk.pet && S.sdk.pet.getMeta) {
          Promise.resolve(S.sdk.pet.getMeta()).then(function (m) {
            if (m) {
              S.meta = m;
              preloadSprites();
              updateSeats();
            }
          }).catch(noop);
        }
        var room = (init && init.room) || null;
        if (room) applyRoom(room);
        else if (S.sdk.visit && S.sdk.visit.getRoom) {
          Promise.resolve(S.sdk.visit.getRoom()).then(function (r) {
            if (r) applyRoom(r);
          }).catch(noop);
        }
      })
      .catch(function () {
        S.booted = true;
        toast('没连上 KuroCat 宿主，已进入单人练爪', 3200);
      });

    window.addEventListener('beforeunload', function () {
      if (watchTimer) window.clearInterval(watchTimer);
      if (netTimer) window.clearInterval(netTimer);
      for (var i = 0; i < S.bound.length; i++) {
        try {
          S.bound[i]();
        } catch (err) {
          noop();
        }
      }
      if (S.mode === 'duo') {
        try {
          S.sdk.visit.exit('dj_bye');
        } catch (err) {
          noop();
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
