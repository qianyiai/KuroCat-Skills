// 双猫跑得快 · dual-speed-poker · will刘 · MIT
// 1v1 联机扑克对局：明牌跟牌、炸弹压场；结构化编码与英文枚举经宿主中继，陌生人房零自由文本。
(function () {
  'use strict';

  var SDK = window.KuroSkill || null;

  var RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  var SUITS = ['♠', '♥', '♦', '♣'];
  var RED_SUITS = { 1: true, 2: true };
  var STORAGE_KEY = 'speed-poker-stats';

  var state = {
    role: '',
    room: null,
    solo: true,
    phase: 'idle',
    turn: 'self',
    selfHand: [],
    peerHand: [],
    peerCount: 0,
    last: null, // { cards, type, main, bySelf }
    selected: {},
    stats: { wins: 0, losses: 0 },
    selfName: '',
    peerName: '',
    pendingInvite: false,
  };

  function $(id) { return document.getElementById(id); }

  // ---------- 牌面编码 ----------
  function rankOf(card) { return Math.floor(card / 4); }
  function suitOf(card) { return card % 4; }
  function cardLabel(card) { return RANKS[rankOf(card)] + SUITS[suitOf(card)]; }
  function cardIsRed(card) { return !!RED_SUITS[suitOf(card)]; }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function sortHand(hand) {
    hand.sort(function (a, b) { return rankOf(a) - rankOf(b) || suitOf(a) - suitOf(b); });
    return hand;
  }

  // ---------- 牌型识别 ----------
  // 返回 { type, main, valid }；无法识别为 null。
  function analyze(cards) {
    if (!cards || cards.length === 0) return null;
    var counts = {};
    var i, c;
    for (i = 0; i < cards.length; i++) {
      var r = rankOf(cards[i]);
      counts[r] = (counts[r] || 0) + 1;
    }
    var ranks = Object.keys(counts).map(Number);
    var n = cards.length;
    var freq = [];
    for (var k in counts) freq.push(counts[k]);

    if (n === 1) return { type: 'single', main: ranks[0], valid: true };

    if (n === 2 && freq[0] === 2) return { type: 'pair', main: ranks[0], valid: true };

    if (n === 3 && freq[0] === 3) return { type: 'triple', main: ranks[0], valid: true };

    if (n === 4 && freq[0] === 4) return { type: 'bomb', main: ranks[0], valid: true };

    // 三带一：三张同点 + 一张单牌
    if (n === 4 && freq.indexOf(3) !== -1 && freq.indexOf(1) !== -1) {
      for (var r3 in counts) {
        if (counts[r3] === 3) return { type: 'triple1', main: Number(r3), valid: true };
      }
    }

    // 五张顺子：五个不同点连续，不含 2（rank 12）
    if (n === 5 && ranks.length === 5) {
      var sorted = ranks.slice().sort(function (a, b) { return a - b; });
      var ok = sorted[4] < 12;
      for (i = 1; i < 5 && ok; i++) {
        if (sorted[i] !== sorted[i - 1] + 1) ok = false;
      }
      if (ok) return { type: 'straight', main: sorted[4], valid: true };
    }

    return null;
  }

  // my 能否压过 last；last 为 null 表示自由出牌。
  function canBeat(my, last) {
    if (!my || !my.valid) return false;
    if (!last) return true;
    if (last.type === 'bomb') {
      return my.type === 'bomb' && my.main > last.main;
    }
    if (my.type === 'bomb') return true;
    return my.type === last.type && my.main > last.main;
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
    var deck = shuffle([]);
    for (var i = 0; i < 52; i++) deck.push(i);
    deck = shuffle(deck);
    if (state.solo || state.role === 'host') {
      state.selfHand = sortHand(deck.slice(0, 26));
      state.peerHand = sortHand(deck.slice(26, 52));
      state.peerCount = 26;
    } else {
      // guest 手牌由 host 经 deal 消息下发，本地不持整副
      state.selfHand = [];
      state.peerCount = 26;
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

  function renderHand() {
    var box = $('self-hand');
    box.innerHTML = '';
    state.selfHand.forEach(function (card) {
      var el = document.createElement('div');
      el.className = 'card' + (cardIsRed(card) ? ' red' : ' black') + (state.selected[card] ? ' selected' : '');
      el.dataset.card = card;
      el.innerHTML = '<span class="rank">' + RANKS[rankOf(card)] + '</span><span class="suit">' + SUITS[suitOf(card)] + '</span>';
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
      state.last.cards.forEach(function (card) {
        var el = document.createElement('div');
        el.className = 'card' + (cardIsRed(card) ? ' red' : ' black');
        el.innerHTML = '<span class="rank">' + RANKS[rankOf(card)] + '</span><span class="suit">' + SUITS[suitOf(card)] + '</span>';
        box.appendChild(el);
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
    state.selfHand = left;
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
    state.last = { cards: cards.slice(), type: my.type, main: my.main, bySelf: true };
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
      state.peerCount = 26;
      state.last = null;
      state.phase = 'playing';
      state.turn = 'peer'; // host 先手
      render();
      return;
    }

    if (state.phase !== 'playing') return;

    if (t === 'play') {
      var cards = (p.c || []).slice();
      state.peerCount = Math.max(0, state.peerCount - cards.length);
      state.last = { cards: cards, type: p.ty, main: p.m, bySelf: false };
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
      call(function () { SDK.bubble.show({ icon: presetEmoji(p.id), title: '', ttlMs: 2000 }); });
      return;
    }
  }

  function presetEmoji(id) {
    var map = { hi: '👋', focus: '🎯', cute: '🥰', coffee: '☕', piano: '🎹', bye: '👋' };
    return map[id] || '🐾';
  }

  function applyRoom(room) {
    state.room = room;
    if (!room) {
      state.solo = true;
      state.role = '';
      return;
    }
    state.solo = false;
    state.role = room.role || '';
    if (room.peer && typeof room.peer.nick === 'string' && room.peer.nick.trim()) {
      state.peerName = room.peer.nick.trim();
    }
    if (room.self && typeof room.self.nick === 'string' && room.self.nick.trim()) {
      state.selfName = room.self.nick.trim();
    }
  }

  // ---------- 本地 AI 陪练 ----------
  function aiFindBeat(myHand, last) {
    // 按点数从小到大找一手可压的牌
    var groups = {};
    myHand.forEach(function (c) {
      var r = rankOf(c);
      (groups[r] = groups[r] || []).push(c);
    });
    var ranks = Object.keys(groups).map(Number).sort(function (a, b) { return a - b; });

    if (!last) {
      // 自由出：出最小单张
      if (ranks.length) return [groups[ranks[0]][0]];
      return null;
    }

    // 炸弹优先在最后处理
    var i, g;
    for (i = 0; i < ranks.length; i++) {
      g = groups[ranks[i]];
      if (g.length === 3 && last.type !== 'bomb') {
        var extra = null;
        for (var ri = 0; ri < ranks.length; ri++) {
          if (ranks[ri] !== ranks[i] && groups[ranks[ri]].length) { extra = groups[ranks[ri]][0]; break; }
        }
        if (extra && ranks[i] > last.main) return g.concat(extra);
      }
    }
    // 对子 / 三张 / 单张
    for (i = 0; i < ranks.length; i++) {
      g = groups[ranks[i]];
      if (last.type === 'pair' && g.length >= 2 && ranks[i] > last.main) return g.slice(0, 2);
      if (last.type === 'single' && g.length >= 1 && ranks[i] > last.main) return [g[0]];
      if (last.type === 'triple' && g.length >= 3 && ranks[i] > last.main) return g.slice(0, 3);
    }
    // 炸弹压场
    for (i = 0; i < ranks.length; i++) {
      g = groups[ranks[i]];
      if (g.length === 4) return g.slice();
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
      state.peerHand = left;
      state.peerCount = left.length;
      var ai = analyze(play);
      state.last = { cards: play, type: ai.type, main: ai.main, bySelf: false };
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
      // host 保留 selfHand，把对侧 26 张作为 guest 自己的手牌下发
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
    if (state.solo) {
      call(function () { SDK.bubble.show({ icon: presetEmoji(id), title: '', ttlMs: 1800 }); });
      return;
    }
    call(function () { SDK.visit.sendBubble({ presetId: id }); });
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
