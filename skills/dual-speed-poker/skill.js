// 双猫跑得快 · dual-speed-poker · will刘 · MIT
// 1v1 联机扑克对局：明牌跟牌、炸弹/王炸压场；结构化编码与英文枚举经宿主中继，陌生人房零自由文本。
(function () {
  'use strict';

  var SDK = window.KuroSkill || null;

  var RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  var SUITS = ['♠', '♥', '♦', '♣'];
  var RED_SUITS = { 1: true, 2: true };
  var SMALL_JOKER = 52;
  var BIG_JOKER = 53;
  var STORAGE_KEY = 'speed-poker-stats';

  var PRESETS = {
    hi: { emoji: '👋', label: '打招呼' },
    focus: { emoji: '📚', label: '一起冲' },
    cute: { emoji: '✨', label: '夸可爱' },
    coffee: { emoji: '☕', label: '喝口水' },
    piano: { emoji: '🎹', label: '约弹琴' },
    bye: { emoji: '👋', label: '先撤啦' },
  };

  var state = {
    role: '',
    room: null,
    solo: true,
    freeChat: false,
    phase: 'idle',
    turn: 'self',
    selfHand: [],
    peerHand: [],
    peerCount: 0,
    last: null, // { cards, type, main, len, bySelf }
    selected: {},
    chatLog: [],
    stats: { wins: 0, losses: 0 },
    selfName: '',
    peerName: '',
    pendingInvite: false,
  };

  function $(id) { return document.getElementById(id); }

  // ---------- 牌面编码 ----------
  function isJoker(card) { return card === SMALL_JOKER || card === BIG_JOKER; }
  function rankOf(card) { return Math.floor(card / 4); }
  function suitOf(card) { return card % 4; }
  // 比较权重：普通牌 0..12（3..2），小王 13，大王 14，王最大。
  function strength(card) {
    if (card === BIG_JOKER) return 14;
    if (card === SMALL_JOKER) return 13;
    return rankOf(card);
  }
  function cardIsRed(card) {
    if (card === BIG_JOKER) return true;
    if (card === SMALL_JOKER) return false;
    return !!RED_SUITS[suitOf(card)];
  }
  function cardLabel(card) {
    if (card === BIG_JOKER) return '大王';
    if (card === SMALL_JOKER) return '小王';
    return RANKS[rankOf(card)] + SUITS[suitOf(card)];
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // 自动理牌：按权重升序，同点按花色；王牌排在最后。
  function sortHand(hand) {
    hand.sort(function (a, b) { return strength(a) - strength(b) || suitOf(a) - suitOf(b); });
    return hand;
  }

  // ---------- 牌型识别 ----------
  // 返回 { type, main, len, valid }；无法识别为 null。
  function analyze(cards) {
    if (!cards || cards.length === 0) return null;
    var jokers = cards.filter(isJoker);
    var normal = cards.filter(function (c) { return !isJoker(c); });

    // 双王 = 王炸（最大炸弹）
    if (jokers.length === 2 && normal.length === 0) {
      return { type: 'jokerBomb', main: 14, len: 2, valid: true };
    }
    // 单张王
    if (jokers.length === 1 && normal.length === 0) {
      return { type: 'single', main: strength(cards[0]), len: 1, valid: true };
    }
    // 王不能与普通牌组成对子/三带/顺子等
    if (jokers.length > 0) return null;

    var counts = {};
    var i;
    for (i = 0; i < normal.length; i++) {
      var r = rankOf(normal[i]);
      counts[r] = (counts[r] || 0) + 1;
    }
    var ranks = Object.keys(counts).map(Number);
    var n = normal.length;
    var byCount = { 1: [], 2: [], 3: [], 4: [] };
    ranks.forEach(function (r) { byCount[counts[r]].push(r); });
    var asc = function (a, b) { return a - b; };
    Object.keys(byCount).forEach(function (k) { byCount[k].sort(asc); });

    if (n === 1) return { type: 'single', main: ranks[0], len: 1, valid: true };
    if (n === 2 && counts[ranks[0]] === 2) return { type: 'pair', main: ranks[0], len: 2, valid: true };
    if (n === 3 && counts[ranks[0]] === 3) return { type: 'triple', main: ranks[0], len: 3, valid: true };
    if (n === 4 && counts[ranks[0]] === 4) return { type: 'bomb', main: ranks[0], len: 4, valid: true };

    // 三带一：三张同点 + 一张单牌（末手兼容）
    if (n === 4 && byCount[3].length === 1 && byCount[1].length === 1) {
      return { type: 'triple1', main: byCount[3][0], len: 4, valid: true };
    }
    // 三带二：三张同点 + 一对，或三张同点 + 两张单牌
    if (n === 5 && byCount[3].length === 1) {
      if (byCount[2].length === 1 || byCount[1].length === 2) {
        return { type: 'triple2', main: byCount[3][0], len: 5, valid: true };
      }
    }
    // 顺子：五张及以上全不同点连续，2 不能入顺（rank 12）
    if (byCount[1].length === n && n >= 5) {
      var s = ranks.slice().sort(asc);
      var ok = s[n - 1] < 12;
      for (i = 1; i < n && ok; i++) {
        if (s[i] !== s[i - 1] + 1) ok = false;
      }
      if (ok) return { type: 'straight', main: s[n - 1], len: n, valid: true };
    }
    // 连对（双顺）：三对及以上连续对牌，2 不参与
    if (byCount[2].length >= 3 && byCount[2].length * 2 === n) {
      var p = byCount[2].slice();
      var pok = p[p.length - 1] < 12;
      for (i = 1; i < p.length && pok; i++) {
        if (p[i] !== p[i - 1] + 1) pok = false;
      }
      if (pok) return { type: 'pairSeq', main: p[p.length - 1], len: p.length, valid: true };
    }
    // 飞机（三顺）：两组及以上连续三张，2 不参与
    if (byCount[3].length >= 2 && byCount[3].length * 3 === n) {
      var t = byCount[3].slice();
      var tok = t[t.length - 1] < 12;
      for (i = 1; i < t.length && tok; i++) {
        if (t[i] !== t[i - 1] + 1) tok = false;
      }
      if (tok) return { type: 'tripleSeq', main: t[t.length - 1], len: t.length, valid: true };
    }

    return null;
  }

  // my 能否压过 last；last 为 null 表示自由出牌。
  function canBeat(my, last) {
    if (!my || !my.valid) return false;
    if (!last) return true;
    // 王炸压一切
    if (my.type === 'jokerBomb') return true;
    // 王炸只有更大的王炸能压（本局仅一副双王）
    if (last.type === 'jokerBomb') return false;
    if (last.type === 'bomb') {
      return my.type === 'bomb' && my.main > last.main;
    }
    if (my.type === 'bomb') return true;
    if (my.type !== last.type) return false;
    // 顺子 / 连对 / 飞机：长度（张数或组数）相同才比点数
    if (my.len !== last.len) return false;
    return my.main > last.main;
  }

  // 牌型中文展示名（桌面提示）
  function typeLabel(type) {
    var map = {
      single: '单张', pair: '对子', triple: '三张', triple1: '三带一',
      triple2: '三带二', straight: '顺子', pairSeq: '连对', tripleSeq: '飞机',
      bomb: '炸弹', jokerBomb: '王炸'
    };
    return map[type] || '牌型';
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  // ---------- 安全调用 ----------
  function call(fn) { if (!SDK) return null; try { return fn(); } catch (e) { return null; } }
  function callAsync(fn) {
    if (!SDK) return Promise.resolve(null);
    return Promise.resolve(fn()).catch(function () { return null; });
  }

  // ---------- 持久化 ----------
  async function loadStats() {
    if (!SDK || !SDK.storage) return;
    var saved = await callAsync(function () { return SDK.storage.get(STORAGE_KEY); });
    if (saved && typeof saved === 'object') {
      if (Number.isInteger(saved.wins)) state.stats.wins = saved.wins;
      if (Number.isInteger(saved.losses)) state.stats.losses = saved.losses;
    }
  }

  function saveStats() {
    if (!SDK || !SDK.storage) return;
    callAsync(function () { return SDK.storage.set(STORAGE_KEY, state.stats); });
  }

  // ---------- 发牌 ----------
  function dealCards() {
    var deck = [];
    for (var i = 0; i < 54; i++) deck.push(i);
    deck = shuffle(deck);
    if (state.solo || state.role === 'host') {
      state.selfHand = sortHand(deck.slice(0, 27));
      state.peerHand = sortHand(deck.slice(27, 54));
      state.peerCount = 27;
    } else {
      // guest 手牌由 host 经 deal 消息下发，本地不持整副
      state.selfHand = [];
      state.peerCount = 27;
    }
    state.last = null;
    state.selected = {};
    state.phase = 'playing';
    state.turn = state.role === 'host' ? 'self' : 'peer';
  }

  // ---------- 渲染 ----------
  function selectedCards() {
    return state.selfHand.filter(function (c) { return state.selected[c]; });
  }

  function cardEl(card) {
    var el = document.createElement('div');
    if (isJoker(card)) {
      el.className = 'card joker ' + (cardIsRed(card) ? 'red' : 'black');
      el.dataset.card = card;
      var big = card === BIG_JOKER;
      el.innerHTML =
        '<div class="joker-txt">JOKER</div>' +
        '<div class="joker-sub">' + (big ? '大王' : '小王') + '</div>';
      return el;
    }
    el.className = 'card ' + (cardIsRed(card) ? 'red' : 'black');
    el.dataset.card = card;
    var r = RANKS[rankOf(card)];
    var s = SUITS[suitOf(card)];
    el.innerHTML =
      '<div class="corner tl"><span class="r">' + r + '</span><span class="s">' + s + '</span></div>' +
      '<div class="face">' + s + '</div>' +
      '<div class="corner br"><span class="r">' + r + '</span><span class="s">' + s + '</span></div>';
    return el;
  }

  function renderHand() {
    var box = $('self-hand');
    box.innerHTML = '';
    var n = state.selfHand.length;
    var mid = (n - 1) / 2;
    state.selfHand.forEach(function (card, i) {
      var el = cardEl(card);
      if (state.selected[card]) el.classList.add('selected');
      var off = i - mid;
      var deg = off * 1.6;
      var dy = Math.abs(off) * 1.8;
      el.style.transform = 'rotate(' + deg + 'deg) translateY(' + dy + 'px)';
      el.style.zIndex = 10 + i;
      el.addEventListener('click', function () { toggleSelect(card); });
      box.appendChild(el);
    });
  }

  function renderTable() {
    var box = $('table-play');
    var tip = $('table-tip');
    if (!state.last) {
      box.innerHTML = '<span class="table-hint">自由出牌 · 选择手牌后点「出牌」</span>';
    } else {
      box.innerHTML = '';
      var tag = document.createElement('div');
      tag.className = 'table-type';
      tag.textContent = typeLabel(state.last.type);
      box.appendChild(tag);
      state.last.cards.forEach(function (card) {
        box.appendChild(cardEl(card));
      });
    }
    if (state.phase === 'over') {
      tip.textContent = state.turn === 'self' ? '🏆 你赢了这一局！' : '😿 对手先出完了，再来一局吧。';
    } else if (state.turn === 'self') {
      tip.textContent = state.last ? '轮到你跟牌，压过桌面上的牌。' : '轮到你自由出牌。';
    } else {
      tip.textContent = '等待对手出牌…';
    }
  }

  function renderChat() {
    var log = $('chat-log');
    log.innerHTML = '';
    state.chatLog.forEach(function (m) {
      var b = document.createElement('div');
      b.className = 'bubble ' + (m.who === 'self' ? 'self' : 'peer');
      var who = m.who === 'self' ? '我' : (state.peerName || '对手');
      b.innerHTML = '<span class="who">' + escapeHtml(who) + '</span>' + escapeHtml(m.text);
      log.appendChild(b);
    });
    var row = $('chat-row');
    row.hidden = state.solo || !state.freeChat;
  }

  function renderStatus() {
    var pill = $('status-pill');
    var peerName = $('peer-name');
    var peerCount = $('peer-count');
    var btnInvite = $('btn-invite');
    var btnPlay = $('btn-play');
    var btnPass = $('btn-pass');
    var score = $('score-line');

    score.textContent = '胜 ' + state.stats.wins + ' · 负 ' + state.stats.losses;
    peerCount.textContent = '手牌 ' + state.peerCount;

    if (state.solo) {
      pill.textContent = '🐾 本地陪练';
      pill.classList.remove('live');
      peerName.textContent = '本地 AI';
      btnInvite.disabled = true;
      btnInvite.textContent = '🎮 邀请好友';
    } else {
      pill.textContent = '● 联机 · ' + (state.peerName || '好友');
      pill.classList.add('live');
      peerName.textContent = state.peerName || '串门好友';
      btnInvite.disabled = state.pendingInvite;
      btnInvite.textContent = state.pendingInvite ? '⏳ 等待中' : '🎮 邀请好友';
    }

    var canAct = state.phase === 'playing' && state.turn === 'self';
    btnPlay.disabled = !canAct || selectedCards().length === 0;
    btnPass.disabled = !canAct || !state.last;
  }

  function render() {
    renderHand();
    renderTable();
    renderChat();
    renderStatus();
  }

  // ---------- 交互 ----------
  function toggleSelect(card) {
    if (state.phase !== 'playing' || state.turn !== 'self') return;
    if (state.selected[card]) delete state.selected[card];
    else state.selected[card] = true;
    render();
  }

  function removeFromSelf(cards) {
    var left = state.selfHand.slice();
    cards.forEach(function (c) {
      var idx = left.indexOf(c);
      if (idx !== -1) left.splice(idx, 1);
    });
    state.selfHand = sortHand(left);
  }

  function onPlay() {
    if (state.phase !== 'playing' || state.turn !== 'self') return;
    var cards = selectedCards();
    var my = analyze(cards);
    if (!canBeat(my, state.last)) {
      call(function () { SDK.bubble.show({ icon: '⚠️', title: '牌型不压过桌面', ttlMs: 1800 }); });
      return;
    }
    removeFromSelf(cards);
    state.last = { cards: cards.slice(), type: my.type, main: my.main, len: my.len, bySelf: true };
    state.selected = {};
    state.turn = 'peer';

    sendMsg({ t: 'play', c: cards.slice(), ty: my.type, m: my.main });

    if (state.selfHand.length === 0) {
      sendMsg({ t: 'win' });
      finishGame(true);
      return;
    }
    call(function () { SDK.pet.react('happy', { durationMs: 1200 }); });
    render();
    if (state.solo) scheduleAi();
  }

  function onPass() {
    if (state.phase !== 'playing' || state.turn !== 'self' || !state.last) return;
    var lastBySelf = state.last.bySelf;
    state.last = null;
    state.selected = {};
    state.turn = 'peer';
    sendMsg({ t: 'pass' });
    // 自己出的牌无需自己过牌；对手过牌后回到出牌方自由出
    if (lastBySelf) state.turn = 'self';
    render();
    if (state.solo) scheduleAi();
  }

  function finishGame(selfWon) {
    state.phase = 'over';
    state.turn = selfWon ? 'self' : 'peer';
    if (selfWon) {
      state.stats.wins += 1;
      call(function () { SDK.pet.react('cheer', { durationMs: 1600 }); });
    } else {
      state.stats.losses += 1;
      call(function () { SDK.pet.react('sad', { durationMs: 1600 }); });
    }
    saveStats();
    render();
  }

  // ---------- 联机消息 ----------
  function sendMsg(payload) {
    if (state.solo || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    callAsync(function () { return SDK.visit.send(payload); });
  }

  function handleRemoteMsg(p) {
    if (!p || typeof p !== 'object') return;
    var t = p.t;

    if (t === 'deal') {
      state.selfHand = sortHand((p.h || []).slice());
      state.peerHand = [];
      state.peerCount = 27;
      state.last = null;
      state.phase = 'playing';
      state.turn = 'peer'; // host 先手
      render();
      return;
    }

    if (t === 'chat') {
      var msg = String(p.msg || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (msg) {
        state.chatLog.push({ who: 'peer', text: msg });
        renderChat();
      }
      return;
    }

    if (state.phase !== 'playing') return;

    if (t === 'play') {
      var cards = (p.c || []).slice();
      var analyzed = analyze(cards);
      // 以本地识别结果为准；对端枚举仅作兜底
      state.last = {
        cards: cards,
        type: analyzed ? analyzed.type : p.ty,
        main: analyzed ? analyzed.main : p.m,
        len: analyzed ? analyzed.len : 0,
        bySelf: false
      };
      state.peerCount = Math.max(0, state.peerCount - cards.length);
      state.turn = 'self';
      if (state.peerCount === 0) finishGame(true);
      render();
      return;
    }

    if (t === 'pass') {
      var lastBySelf = state.last ? state.last.bySelf : false;
      state.last = null;
      // 对手过牌：上一手是我方出的，回到我方自由出；否则对手自由出
      state.turn = lastBySelf ? 'self' : 'peer';
      render();
      return;
    }

    if (t === 'win') {
      finishGame(false);
      return;
    }

    if (t === 'again') {
      startMatch();
      return;
    }

    if (t === 'emote') {
      var preset = PRESETS[p.id] || PRESETS.hi;
      call(function () { SDK.bubble.show({ icon: preset.emoji, title: preset.label, ttlMs: 2000 }); });
      return;
    }
  }

  function applyRoom(room) {
    state.room = room;
    if (!room) {
      state.solo = true;
      state.role = '';
      state.freeChat = false;
      return;
    }
    state.solo = false;
    state.role = room.role || '';
    state.freeChat = !!room.freeChatUnlocked;
    if (room.peer && typeof room.peer.nick === 'string' && room.peer.nick.trim()) {
      state.peerName = room.peer.nick.trim();
    }
    if (room.self && typeof room.self.nick === 'string' && room.self.nick.trim()) {
      state.selfName = room.self.nick.trim();
    }
  }

  // ---------- 本地 AI 陪练 ----------
  function aiFindBeat(myHand, last) {
    var groups = {};
    myHand.forEach(function (c) {
      var r = strength(c);
      (groups[r] = groups[r] || []).push(c);
    });
    var ranks = Object.keys(groups).map(Number).sort(function (a, b) { return a - b; });

    if (!last) {
      // 自由出：出最小单张（王留在手里）
      var normal = ranks.filter(function (r) { return r < 13; });
      var first = normal.length ? normal[0] : ranks[0];
      return first != null ? [groups[first][0]] : null;
    }

    var i, g;
    // 同类压牌（单张 / 对子 / 三张 / 三带一 / 三带二）
    for (i = 0; i < ranks.length; i++) {
      g = groups[ranks[i]];
      var r = ranks[i];
      if (r >= 13) continue; // 王牌不主动拆出
      if (r <= last.main) continue;
      if (last.type === 'single' && g.length >= 1) return [g[0]];
      if (last.type === 'pair' && g.length >= 2) return g.slice(0, 2);
      if (last.type === 'triple' && g.length >= 3) return g.slice(0, 3);
      if (last.type === 'triple1' && g.length === 3) {
        var ex = null;
        for (var ri = 0; ri < ranks.length; ri++) {
          if (ranks[ri] !== r && ranks[ri] < 13 && groups[ranks[ri]].length) { ex = groups[ranks[ri]][0]; break; }
        }
        if (ex) return g.concat(ex);
      }
      if (last.type === 'triple2' && g.length === 3) {
        var pair = null;
        for (var pj = 0; pj < ranks.length; pj++) {
          if (ranks[pj] !== r && ranks[pj] < 13 && groups[ranks[pj]].length >= 2) { pair = groups[ranks[pj]].slice(0, 2); break; }
        }
        if (pair) return g.concat(pair);
        var singles = ranks.filter(function (x) { return x !== r && x < 13; }).slice(0, 2).map(function (x) { return groups[x][0]; });
        if (singles.length === 2) return g.concat(singles);
      }
    }
    // 炸弹压场：上家是炸弹需更大炸弹，否则任意炸弹
    for (i = 0; i < ranks.length; i++) {
      g = groups[ranks[i]];
      if (g.length === 4) {
        if (last.type === 'bomb') { if (ranks[i] > last.main) return g.slice(); }
        else return g.slice();
      }
    }
    return null;
  }

  function scheduleAi() {
    if (!state.solo || state.phase !== 'playing' || state.turn !== 'peer') return;
    setTimeout(function () {
      if (state.phase !== 'playing' || state.turn !== 'peer') return;
      var play = aiFindBeat(state.peerHand, state.last);
      if (!play) {
        state.last = null;
        state.turn = 'self';
        render();
        return;
      }
      // 从 peerHand 移除
      var left = state.peerHand.slice();
      play.forEach(function (c) { var idx = left.indexOf(c); if (idx !== -1) left.splice(idx, 1); });
      state.peerHand = sortHand(left);
      state.peerCount = left.length;
      var ai = analyze(play);
      state.last = { cards: play, type: ai.type, main: ai.main, len: ai.len, bySelf: false };
      state.turn = 'self';
      if (state.peerHand.length === 0) finishGame(false);
      render();
    }, 700);
  }

  // ---------- 开局 / 重开 ----------
  function startMatch() {
    state.selected = {};
    if (state.solo) {
      dealCards();
      render();
      return;
    }
    if (state.role === 'host') {
      dealCards();
      // host 保留 selfHand，把对侧 27 张作为 guest 自己的手牌下发
      sendMsg({ t: 'deal', h: state.peerHand.slice() });
      render();
    } else {
      state.phase = 'playing';
      render();
    }
  }

  function onInvite() {
    if (state.solo) return;
    state.pendingInvite = true;
    renderStatus();
    callAsync(function () { return SDK.visit.invite({ mode: 'speed_poker' }); });
  }

  function onEmote(id) {
    var preset = PRESETS[id] || PRESETS.hi;
    if (state.solo) {
      call(function () { SDK.bubble.show({ icon: preset.emoji, title: preset.label, ttlMs: 1800 }); });
      return;
    }
    call(function () { SDK.visit.sendBubble({ presetId: id }); });
  }

  function onSendChat() {
    var inp = $('chat-input');
    var msg = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!msg) return;
    state.chatLog.push({ who: 'self', text: msg });
    sendMsg({ t: 'chat', msg: msg });
    inp.value = '';
    renderChat();
  }

  // ---------- 事件绑定 ----------
  function bindEvents() {
    $('btn-play').addEventListener('click', onPlay);
    $('btn-pass').addEventListener('click', onPass);
    $('btn-invite').addEventListener('click', onInvite);
    $('btn-again').addEventListener('click', function () {
      sendMsg({ t: 'again' });
      startMatch();
    });
    $('btn-chat').addEventListener('click', onSendChat);
    $('chat-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') onSendChat();
    });
    var emotes = document.querySelectorAll('.emote');
    emotes.forEach(function (btn) {
      btn.addEventListener('click', function () { onEmote(btn.dataset.preset); });
    });

    if (!SDK || !SDK.visit) return;

    call(function () {
      SDK.visit.on('roomChanged', function (room) {
        applyRoom(room);
        if (!state.solo && state.phase === 'idle') startMatch();
        render();
      });
    });
    call(function () {
      SDK.visit.on('invite', function () {
        callAsync(function () { return SDK.visit.acceptInvite(); });
      });
    });
    call(function () {
      SDK.visit.on('inviteReply', function (ev) {
        state.pendingInvite = false;
        if (ev && ev.accept) startMatch();
        renderStatus();
      });
    });
    call(function () {
      SDK.visit.on('inviteCancel', function () {
        state.pendingInvite = false;
        renderStatus();
      });
    });
    call(function () {
      SDK.visit.on('msg', handleRemoteMsg);
    });
    call(function () {
      SDK.visit.on('exit', function () {
        state.solo = true;
        state.role = '';
        state.freeChat = false;
        render();
      });
    });
    call(function () {
      SDK.visit.on('error', function () {
        call(function () { SDK.bubble.show({ icon: '⚠️', title: '联机同步提示', ttlMs: 2400 }); });
      });
    });

    window.addEventListener('beforeunload', function () {
      if (!state.solo && SDK.visit) {
        sendMsg({ t: 'exit' });
        callAsync(function () { return SDK.visit.exit('window_closed'); });
      }
    });
  }

  // ---------- 启动 ----------
  async function boot() {
    var init = null;
    try { init = await SDK.ready(); } catch (e) { init = null; }

    if (init && init.petMeta) {
      var meta = init.petMeta;
      if (typeof meta.name === 'string' && meta.name.trim()) state.selfName = meta.name.trim();
    }
    if (init && init.room) applyRoom(init.room);

    await loadStats();
    bindEvents();

    if (!state.solo) {
      var room = await callAsync(function () { return SDK.visit.getRoom(); });
      applyRoom(room);
    }
    startMatch();
    render();
  }

  boot();
})();
