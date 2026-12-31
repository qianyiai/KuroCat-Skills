(() => {
  'use strict';

  const SDK = window.KuroSkill || null;
  const VISIT = SDK && SDK.visit ? SDK.visit : null;
  const $ = (id) => document.getElementById(id);

  // ---------- Canvas Setup (560 x 300 logical, 1120 x 600 physical) ----------
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stroke integer encoding:
  // style * UNIT + y * 561 + x
  // style: 0 = continue stroke, 1..24 = 8 colors x 3 widths, 25 = eraser
  const UNIT = 170000;
  const WIDTHS = [3, 6, 11];
  const MAX_POINTS = 10000;
  const CHUNK_SIZE = 120; // <= 120 ints (~960 bytes JSON), safe under 4KB limit

  // ---------- Constants ----------
  const CLASSIC_PICK_MS = 10000;
  const CLASSIC_DRAW_MS = 60000;
  const RELAY_WORD_MS = 20000;
  const RELAY_DRAW_MS = 45000;
  const RELAY_GUESS_MS = 25000;
  const SOLO_DRAW_MS = 45000;
  const REVEAL_MS = 3200;
  const MAX_TRIES = 3;

  // ---------- App State ----------
  const prefs = { bestSolo: 0, bestCoop: 0, sound: true };
  let petMeta = {};
  let room = null;
  let matching = false;
  let recruitOpen = false;
  let seats = []; // [{ uid, nick, breed, avatarDataUrl, pawDataUrl, isSelf, isHost, score, status, guessed, rank, triesLeft }]
  let mySeat = 0;

  let playMode = 'classic'; // 'classic' | 'relay'
  let wordMode = 0; // 0 = wordbank, 1 = friend free text
  let phase = 'lobby'; // 'lobby' | 'pad' | 'solo' | 'pick' | 'play' | 'reveal' | 'podium' | 'relay_word' | 'relay_draw' | 'relay_guess' | 'relay_showcase'

  // Drawing state
  let inkIdx = 0;
  let widthIdx = 1;
  let isEraser = false;
  let pointerId = null;
  let lastPtTime = 0;
  let path = []; // integer array of encoded points
  let canvasVer = 0;
  let sentIdx = 0;
  let drawFrom = null;
  let lastFlushAt = 0;
  let pawHideAt = 0;

  // Classic round state
  let roundIdx = 0;
  let totalRounds = 4;
  let artistSeat = 0;
  let usedWordIds = new Set();
  let currentCat = 0;
  let currentChoices = []; // 12 word indices
  let currentAnswerIdx = -1; // host/artist known
  let currentCustomWord = ''; // friend free mode only
  let currentIsFreeWord = false;
  let myPickOpts = [];
  let myGuessed = false;
  let myTriesLeft = MAX_TRIES;
  let myWrongWords = new Set();
  let guessOrderCount = 0;
  let usingTypeInput = false;

  // Relay (Gartic Phone) state
  let relaySteps = 4;
  let relayStep = 0;
  let relaySubmitted = false;
  let relayPromptWordIdx = -1;
  let relayPromptText = '';
  let relayGuessChoices = [];
  let relayBooks = []; // host authoritative: books[ownerIdx] = { owner, entries: [{ type:'word'|'draw', by, wordIdx, text, strokes }] }
  let relayIncomingChunks = {}; // key -> { total, parts: [] }
  let relayPendingReceive = null; // guest receiving strokes for current guess step
  let relayShowcaseBooks = []; // synced books for showcase
  let showcaseBookIdx = 0;
  let showcaseReacts = {}; // bookIdx -> { laugh, art, soul }
  let relayHostSubmissions = new Map(); // step -> Map<seatIdx, entry>

  // Solo state
  let soloOrder = [];
  let soloCursor = 0;
  let soloScore = 0;
  let soloSketch = null;
  let soloAnimFrame = 0;
  let soloAnimPts = [];
  let soloAnimIdx = 0;
  let soloAnimLast = 0;

  // Timers
  let timerEndAt = 0;
  let revealNextAt = 0;
  let toastTimer = null;
  let audioCtx = null;

  // ---------- Utilities ----------
  function nowMs() {
    return performance.now();
  }
  function isOnline() {
    return !!room && seats.length >= 2;
  }
  function isHost() {
    if (!room) return true;
    return room.role !== 'guest';
  }
  function isFreeUnlocked() {
    return isOnline() && room.freeChatUnlocked === true;
  }
  function safeImg(s) {
    return typeof s === 'string' && /^data:image\/(png|webp|jpeg);base64,/i.test(s) ? s : '';
  }
  function safeText(s, maxLen = 24) {
    return String(s || '')
      .replace(/[\u0000-\u001f\u007f-\u009f]/gu, '')
      .trim()
      .slice(0, maxLen);
  }
  function clampInt(n, min, max) {
    return Math.max(min, Math.min(max, Math.round(n)));
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }
  function toast(msg, ms = 2200) {
    clearTimeout(toastTimer);
    $('toast').textContent = msg;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => {
      $('toast').hidden = true;
    }, ms);
  }
  function savePrefs() {
    if (SDK && SDK.storage) {
      SDK.storage.set('quad_sketch_v1', { ...prefs }).catch(() => {});
    }
  }
  function playTone(freq, dur = 0.11, type = 'triangle', vol = 0.12) {
    if (!prefs.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // ignore audio context errors
    }
  }
  function playSfx(kind) {
    if (!prefs.sound) return;
    if (kind === 'correct') {
      playTone(587, 0.1, 'triangle', 0.14);
      setTimeout(() => playTone(880, 0.16, 'triangle', 0.14), 90);
      if (SDK && SDK.pet) SDK.pet.react('cheer').catch(() => {});
    } else if (kind === 'wrong') {
      playTone(230, 0.14, 'sawtooth', 0.08);
    } else if (kind === 'start') {
      playTone(523, 0.09, 'triangle', 0.11);
      setTimeout(() => playTone(659, 0.12, 'triangle', 0.11), 85);
    } else if (kind === 'tick') {
      playTone(740, 0.05, 'sine', 0.07);
    } else if (kind === 'finish') {
      playTone(523, 0.1, 'triangle', 0.12);
      setTimeout(() => playTone(659, 0.1, 'triangle', 0.12), 100);
      setTimeout(() => playTone(784, 0.18, 'triangle', 0.14), 200);
      if (SDK && SDK.pet) SDK.pet.react('happy').catch(() => {});
    }
  }

  // ---------- Visit Wire Helper ----------
  function sendWire(payload, toUid) {
    if (!isOnline() || !VISIT || typeof VISIT.send !== 'function') return;
    try {
      const p = toUid ? VISIT.send(payload, { toUid }) : VISIT.send(payload);
      Promise.resolve(p).catch(() => {});
    } catch {
      // ignore
    }
  }

  function sendChunkedStrokes(msgType, metaFields, strokesArr, toUid) {
    const compact = compressStrokes(strokesArr, 260);
    const total = Math.max(1, Math.ceil(compact.length / CHUNK_SIZE));
    for (let c = 0; c < total; c++) {
      const slice = compact.slice(c * CHUNK_SIZE, (c + 1) * CHUNK_SIZE);
      sendWire({ t: msgType, ...metaFields, ci: c, cn: total, p: slice }, toUid);
    }
  }

  // Downsample stroke array while keeping all stroke-start headers (style > 0)
  function compressStrokes(arr, maxLen) {
    if (!Array.isArray(arr) || arr.length <= maxLen) return Array.isArray(arr) ? arr.slice() : [];
    const out = [];
    const ratio = arr.length / maxLen;
    let acc = 0;
    for (let i = 0; i < arr.length; i++) {
      const pt = arr[i];
      const style = Math.floor(pt / UNIT);
      const isLastOfStroke = i === arr.length - 1 || Math.floor(arr[i + 1] / UNIT) > 0;
      if (style > 0 || isLastOfStroke) {
        out.push(pt);
        acc = 0;
      } else {
        acc += 1;
        if (acc >= ratio) {
          out.push(pt);
          acc -= ratio;
        }
      }
    }
    return out;
  }

  // ---------- Canvas Drawing Engine ----------
  function clearCanvasOnly() {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, 560, 300);
    ctx.restore();
    drawFrom = null;
  }

  function resetBoard() {
    path = [];
    sentIdx = 0;
    canvasVer += 1;
    clearCanvasOnly();
    $('tip').hidden = true;
    $('paw').hidden = true;
  }

  function validEncodedPt(n) {
    return Number.isSafeInteger(n) && n >= 0 && n < 26 * UNIT && n % UNIT < 561 * 301;
  }

  function applyEncodedPoint(n, targetCtx, showCursor) {
    if (!validEncodedPt(n)) return;
    const style = Math.floor(n / UNIT);
    const rem = n % UNIT;
    const x = rem % 561;
    const y = Math.floor(rem / 561);
    if (style > 0) {
      const er = style === 25;
      const col = er ? '#000000' : PALETTE[(style - 1) % PALETTE.length];
      const w = er ? 24 : WIDTHS[Math.floor((style - 1) / PALETTE.length) % WIDTHS.length];
      targetCtx.globalCompositeOperation = er ? 'destination-out' : 'source-over';
      targetCtx.strokeStyle = col;
      targetCtx.lineWidth = w;
      if (showCursor) syncTipVisual(col, er);
      drawFrom = { x, y };
      targetCtx.beginPath();
      targetCtx.moveTo(x, y);
      targetCtx.lineTo(x + 0.1, y + 0.1);
      targetCtx.stroke();
    } else if (drawFrom) {
      targetCtx.beginPath();
      targetCtx.moveTo(drawFrom.x, drawFrom.y);
      targetCtx.lineTo(x, y);
      targetCtx.stroke();
      drawFrom = { x, y };
    }
    if (showCursor) moveCursorVisual(x, y);
  }

  function replayStrokesOnCanvas(arr, targetCanvas) {
    const c = targetCanvas.getContext('2d');
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    const sx = targetCanvas.width / 560;
    const sy = targetCanvas.height / 300;
    c.scale(sx, sy);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    let prev = null;
    for (let i = 0; i < arr.length; i++) {
      const n = arr[i];
      if (!validEncodedPt(n)) continue;
      const style = Math.floor(n / UNIT);
      const rem = n % UNIT;
      const x = rem % 561;
      const y = Math.floor(rem / 561);
      if (style > 0) {
        const er = style === 25;
        c.globalCompositeOperation = er ? 'destination-out' : 'source-over';
        c.strokeStyle = er ? '#000' : PALETTE[(style - 1) % PALETTE.length];
        c.lineWidth = er ? 24 : WIDTHS[Math.floor((style - 1) / PALETTE.length) % WIDTHS.length];
        prev = { x, y };
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 0.1, y + 0.1);
        c.stroke();
      } else if (prev) {
        c.beginPath();
        c.moveTo(prev.x, prev.y);
        c.lineTo(x, y);
        c.stroke();
        prev = { x, y };
      }
    }
    c.restore();
  }

  function redrawMainFromPath() {
    clearCanvasOnly();
    for (let i = 0; i < path.length; i++) {
      applyEncodedPoint(path[i], ctx, false);
    }
  }

  function syncTipVisual(col, er) {
    $('tipPencil').hidden = er;
    $('tipEraser').hidden = !er;
    if (!er) {
      $('tipLead').setAttribute('fill', col);
      $('tipBody').setAttribute('fill', col === PALETTE[0] ? '#ffce54' : col);
    }
  }

  function updateActivePawSrc() {
    let pawUrl = '';
    if (phase === 'pad' || phase === 'relay_draw') {
      pawUrl = safeImg(seats[mySeat]?.pawDataUrl || petMeta.pawDataUrl);
    } else if (phase === 'play' && seats[artistSeat]) {
      pawUrl = safeImg(seats[artistSeat].pawDataUrl);
    }
    const pawEl = $('paw');
    if (pawUrl) {
      pawEl.src = pawUrl;
    } else {
      pawEl.removeAttribute('src');
      pawEl.hidden = true;
    }
  }

  function moveCursorVisual(x, y) {
    const rect = canvas.getBoundingClientRect();
    const wrapRect = $('boardWrap').getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Compute actual drawn area inside object-fit: contain
    const scale = Math.min(rect.width / 560, rect.height / 300);
    const drawW = 560 * scale;
    const drawH = 300 * scale;
    const offX = rect.left - wrapRect.left + (rect.width - drawW) / 2;
    const offY = rect.top - wrapRect.top + (rect.height - drawH) / 2;
    const px = offX + x * scale;
    const py = offY + y * scale;

    $('tip').hidden = false;
    $('tip').style.left = px + 'px';
    $('tip').style.top = py + 'px';
    if ($('paw').hasAttribute('src')) {
      $('paw').hidden = false;
      $('paw').style.left = px + 8 + 'px';
      $('paw').style.top = py + 2 + 'px';
    }
    pawHideAt = nowMs() + 450;
  }

  function canDrawNow() {
    if (phase === 'pad') return true;
    if (phase === 'play' && mySeat === artistSeat) return true;
    if (phase === 'relay_draw' && !relaySubmitted) return true;
    return false;
  }

  function clientToLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 560, rect.height / 300);
    const drawW = 560 * scale;
    const drawH = 300 * scale;
    const offX = rect.left + (rect.width - drawW) / 2;
    const offY = rect.top + (rect.height - drawH) / 2;
    return {
      x: clampInt((ev.clientX - offX) / scale, 0, 560),
      y: clampInt((ev.clientY - offY) / scale, 0, 300),
    };
  }

  function encodeStyle() {
    return isEraser ? 25 : widthIdx * PALETTE.length + inkIdx + 1;
  }

  function pushPoint(x, y, isStart) {
    if (path.length >= MAX_POINTS) return;
    const encoded = (isStart ? encodeStyle() : 0) * UNIT + y * 561 + x;
    path.push(encoded);
    applyEncodedPoint(encoded, ctx, true);
  }

  function flushLiveStrokes(force) {
    if (phase !== 'play' || mySeat !== artistSeat || !isOnline()) return;
    if (sentIdx >= path.length) return;
    const t = nowMs();
    if (!force && t - lastFlushAt < 70) return;
    lastFlushAt = t;
    while (sentIdx < path.length) {
      const slice = path.slice(sentIdx, sentIdx + CHUNK_SIZE);
      sendWire({ t: 'dr', r: roundIdx, v: canvasVer, i: sentIdx, p: slice });
      sentIdx += slice.length;
      if (!force) break;
    }
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (!canDrawNow() || pointerId !== null) return;
    pointerId = ev.pointerId;
    canvas.setPointerCapture(pointerId);
    const pt = clientToLogical(ev);
    lastPtTime = nowMs();
    pushPoint(pt.x, pt.y, true);
    flushLiveStrokes(false);
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pointerId || !canDrawNow()) return;
    const t = nowMs();
    if (t - lastPtTime < 14) return;
    lastPtTime = t;
    const pt = clientToLogical(ev);
    pushPoint(pt.x, pt.y, false);
    flushLiveStrokes(false);
  });

  function endStroke(ev) {
    if (ev.pointerId !== pointerId) return;
    pointerId = null;
    drawFrom = null;
    flushLiveStrokes(true);
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  function undoStroke() {
    if (!canDrawNow() || path.length === 0) return;
    let cut = path.length - 1;
    while (cut > 0 && Math.floor(path[cut] / UNIT) === 0) cut--;
    path = path.slice(0, cut);
    canvasVer += 1;
    sentIdx = path.length;
    redrawMainFromPath();
    if (phase === 'play' && mySeat === artistSeat && isOnline()) {
      sendChunkedStrokes('cl', { r: roundIdx, v: canvasVer }, path);
    }
  }

  function clearBoardByUser() {
    if (!canDrawNow()) return;
    resetBoard();
    if (phase === 'play' && mySeat === artistSeat && isOnline()) {
      sendWire({ t: 'cl', r: roundIdx, v: canvasVer, ci: 0, cn: 1, p: [] });
    }
  }

  // ---------- Room & Seats Extraction (1..4 Cats) ----------
  function rebuildSeats(r) {
    const prevScores = new Map(seats.map((s) => [s.uid, s.score || 0]));
    if (!r) {
      const myName = safeText(petMeta.name || '小黑猫', 16);
      seats = [
        {
          uid: 'self',
          nick: myName,
          breed: petMeta.breed || 'black',
          avatarDataUrl: safeImg(petMeta.avatarDataUrl),
          pawDataUrl: safeImg(petMeta.pawDataUrl),
          isSelf: true,
          isHost: true,
          score: soloScore,
          status: '单人练手',
          guessed: false,
          rank: 0,
          triesLeft: MAX_TRIES,
        },
      ];
      mySeat = 0;
      return;
    }

    const list = [];
    if (Array.isArray(r.members) && r.members.length > 0) {
      for (let i = 0; i < r.members.length && list.length < 4; i++) {
        const m = r.members[i];
        if (!m || typeof m !== 'object') continue;
        const isSelfMem = Boolean(m.isSelf) || Boolean(r.self && m.uid && m.uid === r.self.uid);
        list.push({
          uid: String(m.uid || 'u_' + i),
          nick: safeText(m.nick || m.name || (isSelfMem ? petMeta.name || '小黑猫' : '猫友' + (i + 1)), 16),
          breed: String(m.breed || ''),
          avatarDataUrl: safeImg(m.avatarDataUrl) || (isSelfMem ? safeImg(petMeta.avatarDataUrl) : ''),
          pawDataUrl: safeImg(m.pawDataUrl) || (isSelfMem ? safeImg(petMeta.pawDataUrl) : ''),
          isSelf: isSelfMem,
          isHost: Boolean(m.isHost || m.role === 'host'),
          score: prevScores.get(String(m.uid || 'u_' + i)) || 0,
          status: '待机',
          guessed: false,
          rank: 0,
          triesLeft: MAX_TRIES,
        });
      }
      list.sort((a, b) => {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
      });
    } else {
      // Fallback 2-player snapshot (room.self + room.peer)
      const selfObj = r.self || {};
      const peerObj = r.peer || {};
      const selfEntry = {
        uid: String(selfObj.uid || 'self'),
        nick: safeText(selfObj.nick || selfObj.name || petMeta.name || '小黑猫', 16),
        breed: String(selfObj.breed || petMeta.breed || ''),
        avatarDataUrl: safeImg(selfObj.avatarDataUrl) || safeImg(petMeta.avatarDataUrl),
        pawDataUrl: safeImg(selfObj.pawDataUrl) || safeImg(petMeta.pawDataUrl),
        isSelf: true,
        isHost: r.role !== 'guest',
        score: prevScores.get(String(selfObj.uid || 'self')) || 0,
        status: '待机',
        guessed: false,
        rank: 0,
        triesLeft: MAX_TRIES,
      };
      const peerEntry = {
        uid: String(peerObj.uid || 'peer'),
        nick: safeText(peerObj.nick || peerObj.name || '伙伴猫', 16),
        breed: String(peerObj.breed || ''),
        avatarDataUrl: safeImg(peerObj.avatarDataUrl),
        pawDataUrl: safeImg(peerObj.pawDataUrl),
        isSelf: false,
        isHost: r.role === 'guest',
        score: prevScores.get(String(peerObj.uid || 'peer')) || 0,
        status: '待机',
        guessed: false,
        rank: 0,
        triesLeft: MAX_TRIES,
      };
      list.push(selfEntry.isHost ? selfEntry : peerEntry);
      list.push(selfEntry.isHost ? peerEntry : selfEntry);
    }

    seats = list;
    mySeat = Math.max(0, seats.findIndex((s) => s.isSelf));
  }

  function renderSeatsBar() {
    const bar = $('seatsBar');
    bar.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const s = seats[i];
      const card = document.createElement('div');
      card.className = 'seat-card';
      if (!s) {
        card.classList.add('empty');
        card.innerHTML = `
          <div class="seat-avatar"><svg viewBox="0 0 60 60"><use href="#cat-${i}"/></svg></div>
          <div class="seat-info">
            <div class="seat-name-row"><span class="seat-name">空座位 ${i + 1}</span></div>
            <span class="seat-role">${isOnline() ? '等待猫友加入…' : '联机可容 4 猫'}</span>
          </div>`;
      } else {
        if (s.isSelf) card.classList.add('self');
        if ((phase === 'play' || phase === 'pick') && i === artistSeat) card.classList.add('artist');
        if (s.guessed) card.classList.add('guessed');
        const avatarHtml = s.avatarDataUrl
          ? `<img src="${s.avatarDataUrl}" alt=""/>`
          : `<svg viewBox="0 0 60 60"><use href="#cat-${i}"/></svg>`;
        const hostMark = s.isHost && isOnline() ? '👑' : '';
        const meMark = s.isSelf ? '·我' : '';
        card.innerHTML = `
          <div class="seat-avatar">${avatarHtml}</div>
          <div class="seat-info">
            <div class="seat-name-row">
              <span class="seat-name">${hostMark}${escapeHtml(s.nick)}${meMark}</span>
              <span class="seat-score">${s.score}分</span>
            </div>
            <span class="seat-role">${escapeHtml(s.status || '准备中')}</span>
          </div>`;
      }
      bar.appendChild(card);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Word Helpers ----------
  function pickThreeCandidateWords() {
    const byDiff = { 1: [], 2: [], 3: [] };
    for (let i = 0; i < WORD_BANK.length; i++) {
      if (!usedWordIds.has(i)) byDiff[WORD_BANK[i][2]].push(i);
    }
    if (byDiff[1].length < 2 || byDiff[2].length < 1 || byDiff[3].length < 1) {
      usedWordIds.clear();
      return pickThreeCandidateWords();
    }
    const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const w1 = pickOne(byDiff[1]);
    const w2 = pickOne(byDiff[2]);
    const w3 = pickOne(byDiff[3]);
    return [w1, w2, w3];
  }

  function buildTwelveChoices(answerWordIdx) {
    const cat = WORD_BANK[answerWordIdx][1];
    const pool = [];
    for (let i = 0; i < WORD_BANK.length; i++) {
      if (i !== answerWordIdx && WORD_BANK[i][1] === cat) pool.push(i);
    }
    const distractors = shuffle(pool).slice(0, 11);
    return shuffle([answerWordIdx, ...distractors]);
  }

  // ---------- UI Sync ----------
  function updateHeader() {
    const badge = $('roomBadge');
    if (isOnline()) {
      badge.textContent = `联机 ${seats.length}/4 猫${isFreeUnlocked() ? ' · 好友房' : ''}`;
      badge.className = 'badge live';
    } else if (matching) {
      badge.textContent = '派对匹配中…';
      badge.className = 'badge matching';
    } else {
      badge.textContent = `单人练习 · 最高 ${prefs.bestSolo}分`;
      badge.className = 'badge';
    }

    $('matchBtn').hidden = isOnline();
    $('matchBtn').textContent = matching ? '⏹ 取消匹配' : '🎲 派对匹配';
    $('matchBtn').classList.toggle('active', matching);

    $('recruitBtn').hidden = !isOnline() || !isHost() || seats.length >= 4;
    $('recruitBtn').textContent = recruitOpen ? '📣 招人中' : '📣 招人';
    $('recruitBtn').classList.toggle('active', recruitOpen);

    $('inviteBtn').hidden = !isOnline();
    $('bubbleBtn').hidden = !isOnline();

    $('soundBtn').innerHTML = `<svg><use href="#${prefs.sound ? 'ic-audio' : 'ic-mute'}"/></svg>`;
  }

  function updateControlsVisibility() {
    const inLobby = phase === 'lobby';
    const inPad = phase === 'pad';
    const drawable = canDrawNow();

    canvas.classList.toggle('drawable', drawable);
    $('lobbyControls').hidden = !inLobby && !inPad;
    $('playModeSwitch').hidden = !inLobby || !isOnline();
    $('wordModeSwitch').hidden = !inLobby || !isOnline();

    $('btnModeClassic').setAttribute('aria-pressed', String(playMode === 'classic'));
    $('btnModeRelay').setAttribute('aria-pressed', String(playMode === 'relay'));
    $('btnWordBank').setAttribute('aria-pressed', String(wordMode === 0));
    $('btnWordFree').setAttribute('aria-pressed', String(wordMode === 1));

    $('btnModeClassic').disabled = isOnline() && !isHost();
    $('btnModeRelay').disabled = isOnline() && !isHost();
    $('btnWordBank').disabled = isOnline() && !isHost();
    $('btnWordFree').disabled = isOnline() && !isHost();

    if (inPad) {
      $('primaryBtn').hidden = true;
      $('secondaryBtn').hidden = false;
      $('secondaryBtn').textContent = '返回大厅';
    } else if (inLobby) {
      $('primaryBtn').hidden = false;
      $('secondaryBtn').hidden = false;
      $('secondaryBtn').textContent = '自由画板';
      if (isOnline()) {
        $('primaryBtn').textContent = isHost()
          ? playMode === 'classic'
            ? `开始抢答 (${seats.length}猫)`
            : `开始接龙 (${seats.length}猫)`
          : '等待房主开局…';
        $('primaryBtn').disabled = !isHost();
      } else {
        $('primaryBtn').textContent = '单人简笔画猜图';
        $('primaryBtn').disabled = false;
      }
    }

    $('drawTools').hidden = !drawable;
    $('submitDrawBtn').hidden = phase !== 'relay_draw' || relaySubmitted;

    const showGuess =
      phase === 'solo' ||
      (phase === 'play' && mySeat !== artistSeat) ||
      (phase === 'relay_guess' && !relaySubmitted);
    $('guessArea').hidden = !showGuess;

    const isFreeNow =
      (phase === 'play' && (currentIsFreeWord || usingTypeInput)) ||
      (phase === 'relay_guess' && wordMode === 1 && isFreeUnlocked()) ||
      (phase === 'solo' && usingTypeInput);

    $('choicesGrid').hidden = !showGuess || isFreeNow;
    $('freeGuessRow').hidden = !showGuess || !isFreeNow;
    $('backChoicesBtn').hidden = !(
      (phase === 'play' && !currentIsFreeWord && usingTypeInput) ||
      (phase === 'solo' && usingTypeInput)
    );

    const canSwitchToType =
      (phase === 'play' && !currentIsFreeWord && isFreeUnlocked() && !usingTypeInput) ||
      (phase === 'solo' && !usingTypeInput);
    $('guessMetaRow').hidden = !showGuess || (phase === 'relay_guess');
    $('switchTypeBtn').hidden = !canSwitchToType;
    if (phase === 'play' || phase === 'solo') {
      $('triesText').textContent = myGuessed
        ? '✅ 已猜中！等待其他猫友…'
        : `剩余猜测机会：${myTriesLeft} / ${MAX_TRIES}`;
    }

    $('pickOverlay').hidden = !(
      (phase === 'pick' && mySeat === artistSeat) ||
      (phase === 'relay_word' && !relaySubmitted)
    );
    $('relayShowcase').hidden = phase !== 'relay_showcase';
    $('podiumOverlay').hidden = phase !== 'podium';

    updateActivePawSrc();
  }

  function renderChoicesGrid(wordIdList, onSelect) {
    const grid = $('choicesGrid');
    grid.innerHTML = '';
    for (let i = 0; i < wordIdList.length; i++) {
      const wid = wordIdList[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = DICTIONARY[wid] || '?';
      if (myWrongWords.has(wid)) {
        btn.classList.add('wrong');
        btn.disabled = true;
      }
      if (myGuessed || myTriesLeft <= 0) {
        btn.disabled = true;
      }
      btn.addEventListener('click', () => onSelect(wid, btn));
      grid.appendChild(btn);
    }
  }

  function openPickOverlay(titleText, opts, allowFreeCustom, onPickWord, onPickCustom) {
    $('pickTitle').textContent = titleText;
    const box = $('pickCards');
    box.innerHTML = '';
    const diffNames = { 1: '简单', 2: '常规', 3: '脑洞 +10分' };
    for (let i = 0; i < opts.length; i++) {
      const wid = opts[i];
      const info = WORD_BANK[wid];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pick-card';
      card.innerHTML = `
        <span class="pick-word">${escapeHtml(info[0])}</span>
        <span class="pick-tag ${info[2] === 3 ? 'hard' : ''}">${CATEGORIES[info[1]]} · ${diffNames[info[2]]}</span>`;
      card.addEventListener('click', () => onPickWord(wid));
      box.appendChild(card);
    }
    const showCustom = allowFreeCustom && isFreeUnlocked();
    $('customWordRow').hidden = !showCustom;
    $('customWordInput').value = '';
    $('customWordBtn').onclick = () => {
      const val = safeText($('customWordInput').value, 16);
      if (!val) {
        toast('请先输入自定义题目喵~');
        return;
      }
      onPickCustom(val);
    };
  }

  // ---------- Lobby ----------
  function enterLobby() {
    phase = 'lobby';
    stopSoloAnim();
    timerEndAt = 0;
    revealNextAt = 0;
    $('roundBadge').hidden = true;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = true;
    $('revealBanner').hidden = true;
    resetBoard();
    drawCover(ctx);
    for (let i = 0; i < seats.length; i++) {
      seats[i].status = isOnline() ? '等待开局' : '单人练手';
      seats[i].guessed = false;
      seats[i].rank = 0;
    }
    $('statusTitle').textContent = isOnline()
      ? playMode === 'classic'
        ? '⚡ 经典轮流抢答大厅'
        : '🔗 画图传话接龙大厅'
      : '🎨 四猫你画我猜 · 单人练手';
    $('statusSub').textContent = isOnline()
      ? isHost()
        ? '你是房主：可切换玩法或直接开始（2–4 猫均可开局）'
        : '等待房主选择模式并开局…'
      : '单人可猜 20 幅逐笔简笔画，或点「派对匹配」约 2–4 只猫同房！';
    renderSeatsBar();
    updateHeader();
    updateControlsVisibility();
  }

  // =========================================================================
  // MODE 1: CLASSIC 4-PLAYER RUSH (Host Authoritative)
  // =========================================================================
  function hostStartClassicMatch() {
    if (!isOnline() || !isHost()) return;
    usedWordIds.clear();
    for (let i = 0; i < seats.length; i++) {
      seats[i].score = 0;
      seats[i].guessed = false;
      seats[i].rank = 0;
    }
    totalRounds = seats.length === 2 ? 4 : seats.length;
    roundIdx = 0;
    hostStartClassicPick(0);
  }

  function hostStartClassicPick(rIdx) {
    roundIdx = rIdx;
    artistSeat = rIdx % seats.length;
    const opts = pickThreeCandidateWords();
    currentAnswerIdx = -1;
    currentCustomWord = '';
    currentIsFreeWord = false;
    guessOrderCount = 0;

    // Broadcast pick phase (no word secrets)
    sendWire({
      t: 'cs',
      p: 'pick',
      r: roundIdx,
      tr: totalRounds,
      a: artistSeat,
      wm: wordMode,
      ms: CLASSIC_PICK_MS,
      sc: seats.map((s) => s.score),
    });

    // Unicast 3 word options ONLY to the artist (anti-cheat)
    if (artistSeat === mySeat) {
      applyClassicPickPhase(roundIdx, totalRounds, artistSeat, CLASSIC_PICK_MS, seats.map((s) => s.score));
      receiveArtistPickOptions(roundIdx, opts);
    } else {
      applyClassicPickPhase(roundIdx, totalRounds, artistSeat, CLASSIC_PICK_MS, seats.map((s) => s.score));
      sendWire({ t: 'pk', r: roundIdx, o: opts }, seats[artistSeat].uid);
    }
  }

  function applyClassicPickPhase(rIdx, tr, aSeat, ms, scores) {
    phase = 'pick';
    roundIdx = rIdx;
    totalRounds = tr;
    artistSeat = aSeat;
    myPickOpts = [];
    myGuessed = false;
    myTriesLeft = MAX_TRIES;
    myWrongWords.clear();
    usingTypeInput = false;
    resetBoard();
    $('revealBanner').hidden = true;
    timerEndAt = nowMs() + ms;

    for (let i = 0; i < seats.length; i++) {
      if (Array.isArray(scores) && typeof scores[i] === 'number') seats[i].score = scores[i];
      seats[i].guessed = false;
      seats[i].rank = 0;
      seats[i].triesLeft = MAX_TRIES;
      seats[i].status = i === artistSeat ? '🎨 挑词中…' : '⏳ 等画手挑词';
    }

    $('roundBadge').textContent = `第 ${roundIdx + 1} / ${totalRounds} 回合`;
    $('roundBadge').hidden = false;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = false;
    $('statusTitle').textContent =
      mySeat === artistSeat
        ? '轮到你当画手啦！快挑一个词'
        : `画手 ${seats[artistSeat]?.nick || '猫友'} 正在挑词…`;
    $('statusSub').textContent = '10 秒内未选将自动随机出题';
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('start');
  }

  function receiveArtistPickOptions(rIdx, opts) {
    if (phase !== 'pick' || rIdx !== roundIdx || mySeat !== artistSeat) return;
    myPickOpts = opts;
    openPickOverlay(
      `第 ${roundIdx + 1} / ${totalRounds} 回合 · 请挑一个词来画`,
      opts,
      wordMode === 1,
      (wid) => submitArtistWordChoice(wid, ''),
      (customTxt) => submitArtistWordChoice(-1, customTxt)
    );
    updateControlsVisibility();
  }

  function submitArtistWordChoice(wid, customTxt) {
    if (phase !== 'pick' || mySeat !== artistSeat) return;
    if (isHost()) {
      hostBeginClassicPlay(wid, customTxt);
    } else {
      const payload = { t: 'ch', r: roundIdx, w: wid };
      if (customTxt && isFreeUnlocked()) payload.cw = customTxt;
      sendWire(payload, seats[0].uid);
    }
    $('pickOverlay').hidden = true;
  }

  function hostBeginClassicPlay(wid, customTxt) {
    if (phase !== 'pick') return;
    const isFree = Boolean(customTxt && isFreeUnlocked());
    let chosenWid = wid;
    if (!isFree) {
      if (!Number.isInteger(chosenWid) || chosenWid < 0 || chosenWid >= WORD_BANK.length) {
        chosenWid = myPickOpts[0] !== undefined ? myPickOpts[0] : Math.floor(Math.random() * WORD_BANK.length);
      }
      usedWordIds.add(chosenWid);
      currentAnswerIdx = chosenWid;
      currentCustomWord = '';
      currentIsFreeWord = false;
      currentCat = WORD_BANK[chosenWid][1];
      currentChoices = buildTwelveChoices(chosenWid);
    } else {
      currentAnswerIdx = -1;
      currentCustomWord = safeText(customTxt, 16);
      currentIsFreeWord = true;
      currentCat = 0;
      currentChoices = [];
    }

    // Broadcast play phase WITHOUT leaking answer index!
    sendWire({
      t: 'cs',
      p: 'play',
      r: roundIdx,
      tr: totalRounds,
      a: artistSeat,
      c: currentCat,
      ch: currentChoices,
      fm: currentIsFreeWord ? 1 : 0,
      ms: CLASSIC_DRAW_MS,
    });

    // Unicast answer confirmation to artist
    if (artistSeat !== mySeat) {
      const ansPayload = { t: 'an', r: roundIdx, w: currentAnswerIdx };
      if (currentIsFreeWord && isFreeUnlocked()) ansPayload.cw = currentCustomWord;
      sendWire(ansPayload, seats[artistSeat].uid);
    }

    applyClassicPlayPhase(
      roundIdx,
      totalRounds,
      artistSeat,
      currentCat,
      currentChoices,
      currentIsFreeWord,
      CLASSIC_DRAW_MS
    );
    if (artistSeat === mySeat) {
      showArtistPromptBanner();
    }
  }

  function showArtistPromptBanner() {
    const label = currentIsFreeWord ? currentCustomWord : DICTIONARY[currentAnswerIdx] || '';
    $('promptBanner').textContent = `🎨 你要画：${label}`;
    $('promptBanner').hidden = false;
  }

  function applyClassicPlayPhase(rIdx, tr, aSeat, catIdx, choices, isFree, ms) {
    phase = 'play';
    roundIdx = rIdx;
    totalRounds = tr;
    artistSeat = aSeat;
    currentCat = catIdx;
    currentChoices = Array.isArray(choices) ? choices : [];
    currentIsFreeWord = Boolean(isFree);
    myGuessed = false;
    myTriesLeft = MAX_TRIES;
    myWrongWords.clear();
    usingTypeInput = currentIsFreeWord;
    resetBoard();
    timerEndAt = nowMs() + ms;

    for (let i = 0; i < seats.length; i++) {
      seats[i].guessed = false;
      seats[i].rank = 0;
      seats[i].triesLeft = MAX_TRIES;
      seats[i].status = i === artistSeat ? '🎨 执笔作画中' : '🤔 猜词中…';
    }

    $('roundBadge').textContent = `第 ${roundIdx + 1} / ${totalRounds} 回合`;
    $('roundBadge').hidden = false;
    $('timerBadge').hidden = false;

    if (mySeat === artistSeat) {
      showArtistPromptBanner();
      $('statusTitle').textContent = '你是本回合画手！快画给猫友猜';
      $('statusSub').textContent = '每有 1 只猫猜中 +15 分，全员猜中额外 +10 分';
    } else {
      $('promptBanner').textContent = currentIsFreeWord
        ? '✏️ 好友自由题 · 输入猜词'
        : `主题：${CATEGORIES[currentCat] || '精选'}`;
      $('promptBanner').hidden = false;
      $('statusTitle').textContent = `快看 ${seats[artistSeat]?.nick || '画手'} 在画什么！`;
      $('statusSub').textContent = '越早猜中得分越高（第1名 +30 / 第2名 +20 / 第3名 +10）';
      renderChoicesGrid(currentChoices, (wid) => submitClassicChoiceGuess(wid));
    }
    $('guessInput').value = '';
    renderSeatsBar();
    updateControlsVisibility();
  }

  function submitClassicChoiceGuess(wid) {
    if (phase !== 'play' || mySeat === artistSeat || myGuessed || myTriesLeft <= 0) return;
    if (myWrongWords.has(wid)) return;
    if (isHost()) {
      hostEvaluateClassicGuess(mySeat, wid, '');
    } else {
      sendWire({ t: 'gs', r: roundIdx, wi: wid }, seats[0].uid);
    }
  }

  function submitClassicTextGuess() {
    if (phase !== 'play' || mySeat === artistSeat || myGuessed || myTriesLeft <= 0) return;
    if (!isFreeUnlocked()) {
      toast('陌生人房仅支持 12 选 1，互加好友后可打字猜词');
      return;
    }
    const txt = safeText($('guessInput').value, 24);
    if (!txt) return;
    $('guessInput').value = '';
    if (isHost()) {
      hostEvaluateClassicGuess(mySeat, -1, txt);
    } else {
      sendWire({ t: 'gt', r: roundIdx, txt }, seats[0].uid);
    }
  }

  function hostEvaluateClassicGuess(seatIdx, wid, txt) {
    if (phase !== 'play' || seatIdx === artistSeat) return;
    const s = seats[seatIdx];
    if (!s || s.guessed || s.triesLeft <= 0) return;

    let hit = false;
    if (currentIsFreeWord) {
      hit = isGuessMatch(txt, currentCustomWord);
    } else if (wid >= 0) {
      hit = wid === currentAnswerIdx;
    } else if (txt) {
      hit = isGuessMatch(txt, DICTIONARY[currentAnswerIdx]);
    }

    if (hit) {
      guessOrderCount += 1;
      const rank = guessOrderCount;
      const remSec = Math.max(0, Math.ceil((timerEndAt - nowMs()) / 1000));
      const rankBonus = rank === 1 ? 30 : rank === 2 ? 20 : 10;
      const hardBonus = !currentIsFreeWord && WORD_BANK[currentAnswerIdx][2] === 3 ? 10 : 0;
      const earned = remSec + rankBonus + hardBonus;
      s.score += earned;
      s.guessed = true;
      s.rank = rank;
      s.status = `✅ 第${rank}猜中 +${earned}`;

      const guessersTotal = seats.length - 1;
      let artistBonus = 15;
      if (guessOrderCount >= guessersTotal) artistBonus += 10;
      seats[artistSeat].score += artistBonus;

      const scores = seats.map((x) => x.score);
      sendWire({ t: 'ok', r: roundIdx, s: seatIdx, rk: rank, pt: earned, ap: artistBonus, sc: scores });
      applyClassicGuessHit(seatIdx, rank, earned, scores);

      // Check if all guessers done
      const allDone = seats.every((x, idx) => idx === artistSeat || x.guessed || x.triesLeft <= 0);
      if (allDone) {
        hostFinishClassicRound();
      }
    } else {
      s.triesLeft = Math.max(0, s.triesLeft - 1);
      if (s.triesLeft === 0) s.status = '❌ 机会用完';
      if (seatIdx === mySeat) {
        applyClassicGuessMiss(wid, s.triesLeft);
      } else {
        sendWire({ t: 'no', r: roundIdx, wi: wid, tl: s.triesLeft }, s.uid);
      }
      renderSeatsBar();
      const allDone = seats.every((x, idx) => idx === artistSeat || x.guessed || x.triesLeft <= 0);
      if (allDone) {
        hostFinishClassicRound();
      }
    }
  }

  function applyClassicGuessHit(seatIdx, rank, earned, scores) {
    if (Array.isArray(scores)) {
      for (let i = 0; i < seats.length; i++) {
        if (typeof scores[i] === 'number') seats[i].score = scores[i];
      }
    }
    if (seats[seatIdx]) {
      seats[seatIdx].guessed = true;
      seats[seatIdx].rank = rank;
      seats[seatIdx].status = `✅ 第${rank}猜中 +${earned}`;
    }
    if (seatIdx === mySeat) {
      myGuessed = true;
      playSfx('correct');
      toast(`🎉 太棒了！第 ${rank} 位猜中，获得 +${earned} 分！`, 2600);
      renderChoicesGrid(currentChoices, () => {});
    } else {
      playTone(660, 0.08, 'triangle', 0.1);
      toast(`🎉 ${seats[seatIdx]?.nick || '猫友'} 第 ${rank} 位猜中 (+${earned}分)`);
    }
    renderSeatsBar();
    updateControlsVisibility();
  }

  function applyClassicGuessMiss(wid, triesLeft) {
    myTriesLeft = triesLeft;
    if (wid >= 0) myWrongWords.add(wid);
    playSfx('wrong');
    toast(triesLeft > 0 ? `不对哦，还剩 ${triesLeft} 次机会` : '本回合机会用完啦，看看大家怎么猜~');
    renderChoicesGrid(currentChoices, (w) => submitClassicChoiceGuess(w));
    updateControlsVisibility();
  }

  function hostFinishClassicRound() {
    if (phase !== 'play') return;
    const scores = seats.map((s) => s.score);
    const payload = { t: 'rv', r: roundIdx, w: currentAnswerIdx, sc: scores };
    if (currentIsFreeWord && isFreeUnlocked()) payload.cw = currentCustomWord;
    sendWire(payload);
    applyClassicReveal(currentAnswerIdx, currentCustomWord, scores);
  }

  function applyClassicReveal(ansIdx, customTxt, scores) {
    phase = 'reveal';
    timerEndAt = 0;
    revealNextAt = nowMs() + REVEAL_MS;
    if (Array.isArray(scores)) {
      for (let i = 0; i < seats.length; i++) {
        if (typeof scores[i] === 'number') seats[i].score = scores[i];
      }
    }
    const label = customTxt || (ansIdx >= 0 ? DICTIONARY[ansIdx] : '未知');
    $('revealBanner').textContent = `🎯 本回合答案：${label}`;
    $('revealBanner').hidden = false;
    $('timerBadge').hidden = true;
    $('statusTitle').textContent = `答案揭晓：${label}`;
    $('statusSub').textContent =
      roundIdx + 1 < totalRounds ? '即将进入下一回合…' : '全部回合结束，正在统计领奖台…';
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('finish');
  }

  function showPodium(scores) {
    phase = 'podium';
    timerEndAt = 0;
    revealNextAt = 0;
    $('revealBanner').hidden = true;
    $('roundBadge').hidden = true;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = true;

    if (Array.isArray(scores)) {
      for (let i = 0; i < seats.length; i++) {
        if (typeof scores[i] === 'number') seats[i].score = scores[i];
      }
    }
    const myFinal = seats[mySeat]?.score || 0;
    if (myFinal > prefs.bestCoop) {
      prefs.bestCoop = myFinal;
      savePrefs();
    }

    const sorted = seats
      .map((s, idx) => ({ ...s, idx }))
      .sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉', '🐾'];
    const list = $('podiumList');
    list.innerHTML = '';
    sorted.forEach((s, r) => {
      const row = document.createElement('div');
      row.className = 'podium-row' + (r === 0 ? ' top1' : '');
      row.innerHTML = `
        <span class="podium-rank">${medals[r] || '🐾'}</span>
        <b>${escapeHtml(s.nick)}${s.isSelf ? ' · 我' : ''}</b>
        <span class="podium-pts">${s.score} 分</span>`;
      list.appendChild(row);
    });
    $('podiumAgainBtn').hidden = !isHost();
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('finish');
  }

  // =========================================================================
  // MODE 2: DRAWING RELAY (Gartic Phone Style, 2-4 Cats)
  // =========================================================================
  function hostStartRelayMatch() {
    if (!isOnline() || !isHost()) return;
    const n = seats.length;
    relaySteps = n === 2 ? 3 : n; // 2P: word->draw->guess; 3P: word->draw->guess; 4P: word->draw->guess->draw
    relayStep = 0;
    relayBooks = [];
    for (let i = 0; i < n; i++) {
      relayBooks.push({ owner: i, entries: [] });
    }
    relayHostSubmissions.clear();
    relayHostSubmissions.set(0, new Map());

    // Send step 0 (each player picks a starting word for their own book)
    sendWire({ t: 'rg', st: 0, ts: relaySteps, wm: wordMode, ms: RELAY_WORD_MS });
    for (let i = 0; i < n; i++) {
      const opts = pickThreeCandidateWords();
      if (i === mySeat) {
        applyRelayStep0(relaySteps, RELAY_WORD_MS);
        showRelayWordPicker(opts);
      } else {
        sendWire({ t: 'rpo', st: 0, o: opts }, seats[i].uid);
      }
    }
  }

  function applyRelayStep0(totalSt, ms) {
    phase = 'relay_word';
    relaySteps = totalSt;
    relayStep = 0;
    relaySubmitted = false;
    resetBoard();
    $('revealBanner').hidden = true;
    timerEndAt = nowMs() + ms;
    for (let i = 0; i < seats.length; i++) {
      seats[i].status = '📝 出词中…';
      seats[i].guessed = false;
    }
    $('roundBadge').textContent = `接龙第 1 / ${relaySteps} 棒 · 出词`;
    $('roundBadge').hidden = false;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = false;
    $('statusTitle').textContent = '🔗 传话接龙第 1 棒：选一个起始词';
    $('statusSub').textContent = '下一位猫友将根据你的词来画画！';
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('start');
  }

  function showRelayWordPicker(opts) {
    myPickOpts = opts;
    openPickOverlay(
      '🔗 传话接龙 · 为你的画册选一个起始词',
      opts,
      wordMode === 1,
      (wid) => submitRelayWord(wid, ''),
      (customTxt) => submitRelayWord(-1, customTxt)
    );
    updateControlsVisibility();
  }

  function submitRelayWord(wid, customTxt) {
    if (phase !== 'relay_word' || relaySubmitted) return;
    relaySubmitted = true;
    $('pickOverlay').hidden = true;
    seats[mySeat].status = '✔️ 已出词';
    renderSeatsBar();
    toast('已提交起始词，等待其他猫友…');
    if (isHost()) {
      hostRecordRelaySubmission(0, mySeat, {
        type: 'word',
        by: mySeat,
        wordIdx: wid,
        text: customTxt && isFreeUnlocked() ? safeText(customTxt, 16) : '',
      });
    } else {
      const p = { t: 'rsub', st: 0, w: wid };
      if (customTxt && isFreeUnlocked()) p.cw = safeText(customTxt, 16);
      sendWire(p, seats[0].uid);
    }
  }

  function submitRelayDrawing() {
    if (phase !== 'relay_draw' || relaySubmitted) return;
    relaySubmitted = true;
    seats[mySeat].status = '✔️ 已交画';
    renderSeatsBar();
    updateControlsVisibility();
    toast('画作已提交！等待其他猫友完成…');
    const compact = compressStrokes(path, 260);
    if (isHost()) {
      hostRecordRelaySubmission(relayStep, mySeat, {
        type: 'draw',
        by: mySeat,
        strokes: compact,
      });
    } else {
      sendChunkedStrokes('rdsub', { st: relayStep }, compact, seats[0].uid);
    }
  }

  function submitRelayGuess(wid, customTxt) {
    if (phase !== 'relay_guess' || relaySubmitted) return;
    relaySubmitted = true;
    seats[mySeat].status = '✔️ 已猜词';
    renderSeatsBar();
    updateControlsVisibility();
    toast('猜测已提交！等待其他猫友…');
    if (isHost()) {
      hostRecordRelaySubmission(relayStep, mySeat, {
        type: 'word',
        by: mySeat,
        wordIdx: wid,
        text: customTxt && isFreeUnlocked() ? safeText(customTxt, 20) : '',
      });
    } else {
      const p = { t: 'rsub', st: relayStep, w: wid };
      if (customTxt && isFreeUnlocked()) p.cw = safeText(customTxt, 20);
      sendWire(p, seats[0].uid);
    }
  }

  function hostRecordRelaySubmission(step, seatIdx, entry) {
    if (step !== relayStep) return;
    if (!relayHostSubmissions.has(step)) relayHostSubmissions.set(step, new Map());
    const map = relayHostSubmissions.get(step);
    if (map.has(seatIdx)) return;
    map.set(seatIdx, entry);

    const n = seats.length;
    const bookOwner = (seatIdx - step + n * 4) % n;
    relayBooks[bookOwner].entries[step] = entry;

    sendWire({ t: 'rprog', st: step, s: seatIdx });
    if (seats[seatIdx]) seats[seatIdx].status = '✔️ 已提交';
    renderSeatsBar();

    if (map.size >= n) {
      hostAdvanceRelayStep();
    }
  }

  function hostForceFinishRelayStep() {
    const n = seats.length;
    if (!relayHostSubmissions.has(relayStep)) relayHostSubmissions.set(relayStep, new Map());
    const map = relayHostSubmissions.get(relayStep);
    for (let i = 0; i < n; i++) {
      if (map.has(i)) continue;
      if (relayStep === 0) {
        const randW = Math.floor(Math.random() * WORD_BANK.length);
        hostRecordRelaySubmission(0, i, { type: 'word', by: i, wordIdx: randW, text: '' });
      } else if (relayStep % 2 === 1) {
        hostRecordRelaySubmission(relayStep, i, { type: 'draw', by: i, strokes: [] });
      } else {
        const randW = Math.floor(Math.random() * WORD_BANK.length);
        hostRecordRelaySubmission(relayStep, i, { type: 'word', by: i, wordIdx: randW, text: '' });
      }
    }
  }

  function hostAdvanceRelayStep() {
    const nextStep = relayStep + 1;
    const n = seats.length;
    if (nextStep >= relaySteps) {
      hostBroadcastRelayShowcase();
      return;
    }

    relayStep = nextStep;
    relayHostSubmissions.set(relayStep, new Map());
    const isDrawStep = relayStep % 2 === 1;
    const ms = isDrawStep ? RELAY_DRAW_MS : RELAY_GUESS_MS;

    sendWire({ t: 'rg', st: relayStep, ts: relaySteps, wm: wordMode, ms });

    for (let seatIdx = 0; seatIdx < n; seatIdx++) {
      const bookOwner = (seatIdx - relayStep + n * 4) % n;
      const prevEntry = relayBooks[bookOwner].entries[relayStep - 1];
      if (isDrawStep) {
        const wid = prevEntry && Number.isInteger(prevEntry.wordIdx) ? prevEntry.wordIdx : 0;
        const txt = prevEntry && prevEntry.text ? prevEntry.text : '';
        if (seatIdx === mySeat) {
          applyRelayDrawStep(relayStep, relaySteps, ms, wid, txt);
        } else {
          const p = { t: 'rtd', st: relayStep, w: wid };
          if (txt && isFreeUnlocked()) p.cw = txt;
          sendWire(p, seats[seatIdx].uid);
        }
      } else {
        // Guess step: send previous strokes + 12 choices (derived from the word at step - 2)
        const originWordEntry = relayBooks[bookOwner].entries[relayStep - 2];
        const baseWid =
          originWordEntry && Number.isInteger(originWordEntry.wordIdx) && originWordEntry.wordIdx >= 0
            ? originWordEntry.wordIdx
            : Math.floor(Math.random() * WORD_BANK.length);
        const choices = buildTwelveChoices(baseWid);
        const strokes = (prevEntry && prevEntry.strokes) || [];
        if (seatIdx === mySeat) {
          applyRelayGuessStep(relayStep, relaySteps, ms, choices, strokes);
        } else {
          sendWire({ t: 'rtg', st: relayStep, ch: choices }, seats[seatIdx].uid);
          sendChunkedStrokes('rtgs', { st: relayStep }, strokes, seats[seatIdx].uid);
        }
      }
    }
  }

  function applyRelayDrawStep(step, totalSt, ms, wid, txt) {
    phase = 'relay_draw';
    relayStep = step;
    relaySteps = totalSt;
    relaySubmitted = false;
    relayPromptWordIdx = wid;
    relayPromptText = txt || (wid >= 0 ? DICTIONARY[wid] : '自由画');
    resetBoard();
    timerEndAt = nowMs() + ms;
    for (let i = 0; i < seats.length; i++) seats[i].status = '✏️ 同步作画中';
    $('roundBadge').textContent = `接龙第 ${step + 1} / ${totalSt} 棒 · 画图`;
    $('promptBanner').textContent = `🎨 请画：${relayPromptText}`;
    $('promptBanner').hidden = false;
    $('timerBadge').hidden = false;
    $('statusTitle').textContent = `画给下一位猫友猜：「${relayPromptText}」`;
    $('statusSub').textContent = '画完点右下角「画好了 ✓」提前提交';
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('start');
  }

  function applyRelayGuessStep(step, totalSt, ms, choices, strokes) {
    phase = 'relay_guess';
    relayStep = step;
    relaySteps = totalSt;
    relaySubmitted = false;
    relayGuessChoices = Array.isArray(choices) ? choices : [];
    myGuessed = false;
    myTriesLeft = 1;
    myWrongWords.clear();
    resetBoard();
    path = Array.isArray(strokes) ? strokes.slice() : [];
    redrawMainFromPath();
    timerEndAt = nowMs() + ms;
    for (let i = 0; i < seats.length; i++) seats[i].status = '🤔 看图猜词中';
    $('roundBadge').textContent = `接龙第 ${step + 1} / ${totalSt} 棒 · 猜词`;
    $('promptBanner').textContent = '🔍 根据上一棒的画作猜词！';
    $('promptBanner').hidden = false;
    $('timerBadge').hidden = false;
    $('statusTitle').textContent = '猜猜上一位猫友画的是什么？';
    $('statusSub').textContent =
      wordMode === 1 && isFreeUnlocked() ? '输入你觉得最像的词并提交' : '从 12 个选项中选一个提交';
    renderChoicesGrid(relayGuessChoices, (wid) => submitRelayGuess(wid, ''));
    $('guessInput').value = '';
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('start');
  }

  function hostBroadcastRelayShowcase() {
    relayShowcaseBooks = relayBooks.map((b) => ({
      owner: b.owner,
      entries: b.entries.slice(),
    }));
    showcaseReacts = {};
    const n = relayShowcaseBooks.length;
    sendWire({ t: 'rsh0', nb: n, ns: relaySteps });
    for (let b = 0; b < n; b++) {
      const book = relayShowcaseBooks[b];
      for (let s = 0; s < book.entries.length; s++) {
        const e = book.entries[s];
        if (!e) continue;
        if (e.type === 'word') {
          const p = { t: 'rshw', b, s, by: e.by, w: e.wordIdx };
          if (e.text && isFreeUnlocked()) p.cw = e.text;
          sendWire(p);
        } else {
          sendChunkedStrokes('rshd', { b, s, by: e.by }, e.strokes || []);
        }
      }
    }
    sendWire({ t: 'rsh1' });
    openRelayShowcase();
  }

  function openRelayShowcase() {
    phase = 'relay_showcase';
    timerEndAt = 0;
    showcaseBookIdx = 0;
    $('roundBadge').hidden = true;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = true;
    $('statusTitle').textContent = '📖 传话接龙画册展台';
    $('statusSub').textContent = '翻阅每一本画册的爆笑演变过程，给喜欢的作品点赞！';
    renderShowcaseBook();
    updateControlsVisibility();
    playSfx('finish');
  }

  function renderShowcaseBook() {
    const total = relayShowcaseBooks.length;
    if (total === 0) return;
    showcaseBookIdx = (showcaseBookIdx + total) % total;
    const book = relayShowcaseBooks[showcaseBookIdx];
    const ownerName = seats[book.owner]?.nick || `猫友${book.owner + 1}`;
    $('showcaseTitle').textContent = `📖 ${ownerName} 的画册 (${showcaseBookIdx + 1} / ${total})`;

    const chain = $('showcaseChain');
    chain.innerHTML = '';
    const entries = book.entries || [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e) continue;
      const author = seats[e.by]?.nick || `猫友${e.by + 1}`;
      const item = document.createElement('div');
      item.className = 'chain-item';
      const roleLabel = i === 0 ? '📝 起始词' : e.type === 'draw' ? '🎨 灵魂画作' : '💡 猜词结果';
      item.innerHTML = `<div class="chain-meta"><span>第 ${i + 1} 棒 · ${roleLabel}</span><span>by ${escapeHtml(author)}</span></div>`;
      if (e.type === 'word') {
        const wEl = document.createElement('div');
        wEl.className = 'chain-word';
        wEl.textContent = e.text || (e.wordIdx >= 0 ? DICTIONARY[e.wordIdx] : '（空）');
        item.appendChild(wEl);
      } else {
        const mini = document.createElement('canvas');
        mini.width = 560;
        mini.height = 300;
        mini.className = 'chain-canvas';
        replayStrokesOnCanvas(e.strokes || [], mini);
        item.appendChild(mini);
      }
      chain.appendChild(item);
    }

    const r = showcaseReacts[showcaseBookIdx] || { laugh: 0, art: 0, soul: 0 };
    $('rc-laugh').textContent = String(r.laugh);
    $('rc-art').textContent = String(r.art);
    $('rc-soul').textContent = String(r.soul);
  }

  // =========================================================================
  // SOLO MODE (20 Animated Sketches + Free Drawing Pad)
  // =========================================================================
  function startSoloMode() {
    phase = 'solo';
    soloScore = 0;
    soloOrder = shuffle(SOLO_SKETCHES.map((_, i) => i));
    soloCursor = 0;
    nextSoloSketch();
  }

  function nextSoloSketch() {
    if (soloCursor >= soloOrder.length) {
      soloOrder = shuffle(SOLO_SKETCHES.map((_, i) => i));
      soloCursor = 0;
    }
    soloSketch = SOLO_SKETCHES[soloOrder[soloCursor++]];
    currentAnswerIdx = soloSketch.wordIdx;
    currentCat = WORD_BANK[currentAnswerIdx][1];
    currentChoices = buildTwelveChoices(currentAnswerIdx);
    myGuessed = false;
    myTriesLeft = MAX_TRIES;
    myWrongWords.clear();
    usingTypeInput = false;
    resetBoard();
    timerEndAt = nowMs() + SOLO_DRAW_MS;

    // Flatten sketch strokes into encoded points for animated playback
    soloAnimPts = [];
    for (let s = 0; s < soloSketch.strokes.length; s++) {
      const st = soloSketch.strokes[s];
      const wIdx = st.w <= 4 ? 0 : st.w <= 6 ? 1 : 2;
      const styleCode = wIdx * PALETTE.length + (st.c % PALETTE.length) + 1;
      for (let k = 0; k < st.p.length; k++) {
        const [x, y] = st.p[k];
        soloAnimPts.push((k === 0 ? styleCode : 0) * UNIT + clampInt(y, 0, 300) * 561 + clampInt(x, 0, 560));
      }
    }
    soloAnimIdx = 0;
    soloAnimLast = nowMs();

    seats[0].score = soloScore;
    seats[0].status = `连猜中 · 最高 ${prefs.bestSolo}`;
    $('roundBadge').textContent = `单人猜图 · 已得 ${soloScore} 分`;
    $('roundBadge').hidden = false;
    $('promptBanner').textContent = `主题：${CATEGORIES[currentCat]}`;
    $('promptBanner').hidden = false;
    $('timerBadge').hidden = false;
    $('revealBanner').hidden = true;
    $('statusTitle').textContent = '猜猜小猫正在画什么？';
    $('statusSub').textContent = '支持 12 选 1 或切换手输（含同义词匹配）';
    renderChoicesGrid(currentChoices, (wid) => evaluateSoloGuess(wid, ''));
    renderSeatsBar();
    updateControlsVisibility();
    playSfx('start');
  }

  function stopSoloAnim() {
    if (soloAnimFrame) {
      cancelAnimationFrame(soloAnimFrame);
      soloAnimFrame = 0;
    }
  }

  function evaluateSoloGuess(wid, txt) {
    if (phase !== 'solo' || myGuessed || myTriesLeft <= 0) return;
    const hit = wid >= 0 ? wid === currentAnswerIdx : isGuessMatch(txt, DICTIONARY[currentAnswerIdx]);
    if (hit) {
      const remSec = Math.max(0, Math.ceil((timerEndAt - nowMs()) / 1000));
      const earned = remSec + (myTriesLeft === 3 ? 25 : myTriesLeft === 2 ? 15 : 8);
      soloScore += earned;
      if (soloScore > prefs.bestSolo) {
        prefs.bestSolo = soloScore;
        savePrefs();
      }
      myGuessed = true;
      seats[0].score = soloScore;
      playSfx('correct');
      $('revealBanner').textContent = `🎉 猜对了！「${DICTIONARY[currentAnswerIdx]}」+${earned} 分`;
      $('revealBanner').hidden = false;
      renderSeatsBar();
      updateHeader();
      revealNextAt = nowMs() + 2000;
      timerEndAt = 0;
    } else {
      myTriesLeft -= 1;
      if (wid >= 0) myWrongWords.add(wid);
      playSfx('wrong');
      if (myTriesLeft <= 0) {
        $('revealBanner').textContent = `答案是「${DICTIONARY[currentAnswerIdx]}」，下一题加油！`;
        $('revealBanner').hidden = false;
        revealNextAt = nowMs() + 2200;
        timerEndAt = 0;
      } else {
        toast(`不对哦，还剩 ${myTriesLeft} 次机会`);
      }
      renderChoicesGrid(currentChoices, (w) => evaluateSoloGuess(w, ''));
      updateControlsVisibility();
    }
  }

  function enterFreePad() {
    phase = 'pad';
    stopSoloAnim();
    timerEndAt = 0;
    $('roundBadge').hidden = true;
    $('promptBanner').hidden = true;
    $('timerBadge').hidden = true;
    $('revealBanner').hidden = true;
    resetBoard();
    $('statusTitle').textContent = '🎨 自由画板模式';
    $('statusSub').textContent = '8 色画笔 + 真实猫爪随心涂鸦，点右侧「返回大厅」退出';
    updateControlsVisibility();
  }

  // =========================================================================
  // Incoming Network Messages
  // =========================================================================
  function seatIndexByUid(uid) {
    if (!uid) return -1;
    return seats.findIndex((s) => s.uid === uid);
  }

  function onVisitMessage(payload, meta) {
    if (!payload || typeof payload !== 'object' || typeof payload.t !== 'string') return;
    const fromSeat = meta && meta.fromUid ? seatIndexByUid(meta.fromUid) : -1;
    const t = payload.t;

    // Mode sync from host
    if (t === 'md') {
      if (payload.pm === 'classic' || payload.pm === 'relay') playMode = payload.pm;
      if (payload.wm === 0 || payload.wm === 1) wordMode = payload.wm;
      if (phase === 'lobby') enterLobby();
      return;
    }

    // Classic state transitions
    if (t === 'cs') {
      if (payload.p === 'pick') {
        if (payload.wm === 0 || payload.wm === 1) wordMode = payload.wm;
        applyClassicPickPhase(payload.r, payload.tr, payload.a, payload.ms || CLASSIC_PICK_MS, payload.sc);
      } else if (payload.p === 'play') {
        applyClassicPlayPhase(
          payload.r,
          payload.tr,
          payload.a,
          payload.c || 0,
          payload.ch || [],
          payload.fm === 1,
          payload.ms || CLASSIC_DRAW_MS
        );
      } else if (payload.p === 'podium') {
        showPodium(payload.sc);
      } else if (payload.p === 'lobby') {
        enterLobby();
      }
      return;
    }

    // Unicast pick options to artist
    if (t === 'pk' && Array.isArray(payload.o)) {
      receiveArtistPickOptions(payload.r, payload.o);
      return;
    }

    // Artist choice sent to host
    if (t === 'ch' && isHost() && phase === 'pick' && payload.r === roundIdx) {
      if (fromSeat === artistSeat || seats.length === 2) {
        hostBeginClassicPlay(payload.w, payload.cw || '');
      }
      return;
    }

    // Answer confirmation to artist
    if (t === 'an' && payload.r === roundIdx && mySeat === artistSeat) {
      currentAnswerIdx = typeof payload.w === 'number' ? payload.w : -1;
      currentCustomWord = payload.cw || '';
      currentIsFreeWord = Boolean(payload.cw);
      showArtistPromptBanner();
      return;
    }

    // Live drawing strokes (classic)
    if (t === 'dr' && phase === 'play' && payload.r === roundIdx && mySeat !== artistSeat) {
      if (payload.v < canvasVer) return;
      if (payload.v > canvasVer) {
        canvasVer = payload.v;
        path = [];
        clearCanvasOnly();
      }
      const pts = Array.isArray(payload.p) ? payload.p : [];
      for (let i = 0; i < pts.length; i++) {
        const idx = payload.i + i;
        if (idx >= path.length) {
          path.push(pts[i]);
          applyEncodedPoint(pts[i], ctx, true);
        }
      }
      return;
    }

    // Clear / undo full sync (classic)
    if (t === 'cl' && phase === 'play' && payload.r === roundIdx && mySeat !== artistSeat) {
      const key = `cl_${payload.r}_${payload.v}`;
      if (!relayIncomingChunks[key]) relayIncomingChunks[key] = { total: payload.cn || 1, parts: [] };
      relayIncomingChunks[key].parts[payload.ci || 0] = Array.isArray(payload.p) ? payload.p : [];
      const rec = relayIncomingChunks[key];
      let readyCount = 0;
      for (let k = 0; k < rec.total; k++) if (rec.parts[k]) readyCount++;
      if (readyCount === rec.total) {
        canvasVer = payload.v;
        path = rec.parts.flat();
        redrawMainFromPath();
        delete relayIncomingChunks[key];
      }
      return;
    }

    // Guess submitted to host
    if ((t === 'gs' || t === 'gt') && isHost() && phase === 'play' && payload.r === roundIdx) {
      const guesser = fromSeat >= 0 ? fromSeat : 1 - mySeat;
      hostEvaluateClassicGuess(guesser, t === 'gs' ? payload.wi : -1, t === 'gt' ? payload.txt : '');
      return;
    }

    // Guess hit / miss / reveal
    if (t === 'ok' && payload.r === roundIdx) {
      applyClassicGuessHit(payload.s, payload.rk, payload.pt, payload.sc);
      return;
    }
    if (t === 'no' && payload.r === roundIdx) {
      applyClassicGuessMiss(payload.wi, payload.tl);
      return;
    }
    if (t === 'rv' && payload.r === roundIdx) {
      applyClassicReveal(payload.w, payload.cw || '', payload.sc);
      return;
    }

    // ---------- Relay Messages ----------
    if (t === 'rg') {
      if (payload.wm === 0 || payload.wm === 1) wordMode = payload.wm;
      if (payload.st === 0) {
        applyRelayStep0(payload.ts, payload.ms || RELAY_WORD_MS);
      } else {
        relayStep = payload.st;
        relaySteps = payload.ts;
        timerEndAt = nowMs() + (payload.ms || RELAY_DRAW_MS);
      }
      return;
    }
    if (t === 'rpo' && Array.isArray(payload.o)) {
      showRelayWordPicker(payload.o);
      return;
    }
    if (t === 'rtd') {
      applyRelayDrawStep(payload.st, relaySteps, Math.max(5000, timerEndAt - nowMs()), payload.w, payload.cw || '');
      return;
    }
    if (t === 'rtg') {
      relayPendingReceive = { st: payload.st, choices: payload.ch || [], parts: [], total: 1 };
      return;
    }
    if (t === 'rtgs') {
      if (!relayPendingReceive || relayPendingReceive.st !== payload.st) {
        relayPendingReceive = { st: payload.st, choices: [], parts: [], total: payload.cn || 1 };
      }
      relayPendingReceive.total = payload.cn || 1;
      relayPendingReceive.parts[payload.ci || 0] = Array.isArray(payload.p) ? payload.p : [];
      let done = 0;
      for (let k = 0; k < relayPendingReceive.total; k++) if (relayPendingReceive.parts[k]) done++;
      if (done === relayPendingReceive.total) {
        const strokes = relayPendingReceive.parts.flat();
        applyRelayGuessStep(
          payload.st,
          relaySteps,
          Math.max(5000, timerEndAt - nowMs()),
          relayPendingReceive.choices,
          strokes
        );
        relayPendingReceive = null;
      }
      return;
    }
    if (t === 'rsub' && isHost()) {
      const sIdx = fromSeat >= 0 ? fromSeat : 1 - mySeat;
      hostRecordRelaySubmission(payload.st, sIdx, {
        type: 'word',
        by: sIdx,
        wordIdx: typeof payload.w === 'number' ? payload.w : -1,
        text: payload.cw && isFreeUnlocked() ? safeText(payload.cw, 20) : '',
      });
      return;
    }
    if (t === 'rdsub' && isHost()) {
      const sIdx = fromSeat >= 0 ? fromSeat : 1 - mySeat;
      const key = `rd_${payload.st}_${sIdx}`;
      if (!relayIncomingChunks[key]) relayIncomingChunks[key] = { total: payload.cn || 1, parts: [] };
      relayIncomingChunks[key].parts[payload.ci || 0] = Array.isArray(payload.p) ? payload.p : [];
      const rec = relayIncomingChunks[key];
      let done = 0;
      for (let k = 0; k < rec.total; k++) if (rec.parts[k]) done++;
      if (done === rec.total) {
        const strokes = rec.parts.flat();
        delete relayIncomingChunks[key];
        hostRecordRelaySubmission(payload.st, sIdx, { type: 'draw', by: sIdx, strokes });
      }
      return;
    }
    if (t === 'rprog') {
      if (seats[payload.s]) seats[payload.s].status = '✔️ 已提交';
      renderSeatsBar();
      return;
    }

    // Relay showcase sync
    if (t === 'rsh0') {
      relayShowcaseBooks = [];
      showcaseReacts = {};
      for (let b = 0; b < (payload.nb || 0); b++) {
        relayShowcaseBooks.push({ owner: b, entries: [] });
      }
      return;
    }
    if (t === 'rshw') {
      if (relayShowcaseBooks[payload.b]) {
        relayShowcaseBooks[payload.b].entries[payload.s] = {
          type: 'word',
          by: payload.by,
          wordIdx: payload.w,
          text: payload.cw || '',
        };
      }
      return;
    }
    if (t === 'rshd') {
      const key = `sh_${payload.b}_${payload.s}`;
      if (!relayIncomingChunks[key]) relayIncomingChunks[key] = { total: payload.cn || 1, parts: [] };
      relayIncomingChunks[key].parts[payload.ci || 0] = Array.isArray(payload.p) ? payload.p : [];
      const rec = relayIncomingChunks[key];
      let done = 0;
      for (let k = 0; k < rec.total; k++) if (rec.parts[k]) done++;
      if (done === rec.total) {
        if (relayShowcaseBooks[payload.b]) {
          relayShowcaseBooks[payload.b].entries[payload.s] = {
            type: 'draw',
            by: payload.by,
            strokes: rec.parts.flat(),
          };
        }
        delete relayIncomingChunks[key];
      }
      return;
    }
    if (t === 'rsh1') {
      openRelayShowcase();
      return;
    }
    if (t === 'rrc') {
      const b = payload.b;
      const k = payload.k;
      if (k === 'laugh' || k === 'art' || k === 'soul') {
        if (!showcaseReacts[b]) showcaseReacts[b] = { laugh: 0, art: 0, soul: 0 };
        showcaseReacts[b][k] += 1;
        if (phase === 'relay_showcase' && b === showcaseBookIdx) renderShowcaseBook();
      }
    }
  }

  // ---------- Main Animation & Timer Loop ----------
  let lastUrgentSec = -1;
  function tick() {
    const t = nowMs();

    // Hide paw & pencil tip after idle
    if (pawHideAt && t > pawHideAt) {
      pawHideAt = 0;
      $('tip').hidden = true;
      $('paw').hidden = true;
    }

    // Countdown timer
    if (timerEndAt > 0) {
      const remMs = Math.max(0, timerEndAt - t);
      const sec = Math.ceil(remMs / 1000);
      $('timerBadge').textContent = `${sec}s`;
      $('timerBadge').classList.toggle('urgent', sec <= 10 && sec > 0);
      if (phase === 'pick' || phase === 'relay_word') {
        $('pickClock').textContent = `${sec}s`;
      }
      if (sec <= 5 && sec > 0 && sec !== lastUrgentSec) {
        lastUrgentSec = sec;
        playSfx('tick');
      }
      if (remMs <= 0) {
        timerEndAt = 0;
        lastUrgentSec = -1;
        handleTimerExpired();
      }
    }

    // Reveal auto-advance
    if (revealNextAt > 0 && t >= revealNextAt) {
      revealNextAt = 0;
      if (phase === 'reveal' && isHost()) {
        if (roundIdx + 1 < totalRounds) {
          hostStartClassicPick(roundIdx + 1);
        } else {
          const scores = seats.map((s) => s.score);
          sendWire({ t: 'cs', p: 'podium', sc: scores });
          showPodium(scores);
        }
      } else if (phase === 'solo') {
        nextSoloSketch();
      }
    }

    // Solo animated sketch playback
    if (phase === 'solo' && soloAnimIdx < soloAnimPts.length && t - soloAnimLast >= 36) {
      soloAnimLast = t;
      applyEncodedPoint(soloAnimPts[soloAnimIdx++], ctx, true);
    }

    requestAnimationFrame(tick);
  }

  function handleTimerExpired() {
    if (phase === 'pick' && isHost()) {
      const fallback = myPickOpts[0] !== undefined ? myPickOpts[0] : Math.floor(Math.random() * WORD_BANK.length);
      hostBeginClassicPlay(fallback, '');
    } else if (phase === 'play' && isHost()) {
      hostFinishClassicRound();
    } else if (phase === 'solo') {
      $('revealBanner').textContent = `时间到！答案是「${DICTIONARY[currentAnswerIdx]}」`;
      $('revealBanner').hidden = false;
      revealNextAt = nowMs() + 2200;
    } else if (phase === 'relay_word' || phase === 'relay_draw' || phase === 'relay_guess') {
      if (!relaySubmitted) {
        if (phase === 'relay_word') submitRelayWord(myPickOpts[0] ?? 0, '');
        else if (phase === 'relay_draw') submitRelayDrawing();
        else if (phase === 'relay_guess') submitRelayGuess(relayGuessChoices[0] ?? 0, '');
      }
      if (isHost()) {
        setTimeout(() => hostForceFinishRelayStep(), 400);
      }
    }
  }

  // ---------- UI Event Bindings ----------
  function initPaletteUI() {
    const box = $('colors');
    box.innerHTML = '';
    PALETTE.forEach((col, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch' + (i === 0 ? ' active' : '');
      btn.style.background = col;
      btn.title = '切换画笔颜色';
      btn.addEventListener('click', () => {
        inkIdx = i;
        isEraser = false;
        $('eraserBtn').classList.remove('active');
        box.querySelectorAll('.swatch').forEach((el, idx) => el.classList.toggle('active', idx === i));
        syncTipVisual(col, false);
      });
      box.appendChild(btn);
    });
    updateWidthDot();
  }

  function updateWidthDot() {
    const d = [6, 10, 15][widthIdx];
    $('widthDot').style.width = d + 'px';
    $('widthDot').style.height = d + 'px';
  }

  function bindEvents() {
    $('widthBtn').addEventListener('click', () => {
      widthIdx = (widthIdx + 1) % WIDTHS.length;
      isEraser = false;
      $('eraserBtn').classList.remove('active');
      updateWidthDot();
    });
    $('eraserBtn').addEventListener('click', () => {
      isEraser = !isEraser;
      $('eraserBtn').classList.toggle('active', isEraser);
    });
    $('undoBtn').addEventListener('click', undoStroke);
    $('clearBtn').addEventListener('click', clearBoardByUser);
    $('submitDrawBtn').addEventListener('click', submitRelayDrawing);

    $('btnModeClassic').addEventListener('click', () => {
      if (isOnline() && !isHost()) return;
      playMode = 'classic';
      sendWire({ t: 'md', pm: playMode, wm: wordMode });
      enterLobby();
    });
    $('btnModeRelay').addEventListener('click', () => {
      if (isOnline() && !isHost()) return;
      playMode = 'relay';
      sendWire({ t: 'md', pm: playMode, wm: wordMode });
      enterLobby();
    });
    $('btnWordBank').addEventListener('click', () => {
      if (isOnline() && !isHost()) return;
      wordMode = 0;
      sendWire({ t: 'md', pm: playMode, wm: wordMode });
      enterLobby();
    });
    $('btnWordFree').addEventListener('click', () => {
      if (isOnline() && !isHost()) return;
      if (!isFreeUnlocked()) {
        toast('自由模式仅互加好友后解锁（陌生人房严禁自由文本）', 2800);
        return;
      }
      wordMode = 1;
      sendWire({ t: 'md', pm: playMode, wm: wordMode });
      enterLobby();
    });

    $('primaryBtn').addEventListener('click', () => {
      if (isOnline()) {
        if (!isHost()) return;
        if (playMode === 'classic') hostStartClassicMatch();
        else hostStartRelayMatch();
      } else {
        startSoloMode();
      }
    });
    $('secondaryBtn').addEventListener('click', () => {
      if (phase === 'pad') enterLobby();
      else enterFreePad();
    });

    $('submitGuessBtn').addEventListener('click', () => {
      const txt = safeText($('guessInput').value, 24);
      if (!txt) return;
      if (phase === 'solo') {
        $('guessInput').value = '';
        evaluateSoloGuess(-1, txt);
      } else if (phase === 'play') {
        submitClassicTextGuess();
      } else if (phase === 'relay_guess') {
        $('guessInput').value = '';
        submitRelayGuess(-1, txt);
      }
    });
    $('guessInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('submitGuessBtn').click();
    });
    $('switchTypeBtn').addEventListener('click', () => {
      usingTypeInput = true;
      updateControlsVisibility();
      $('guessInput').focus();
    });
    $('backChoicesBtn').addEventListener('click', () => {
      usingTypeInput = false;
      updateControlsVisibility();
    });

    // Showcase controls
    $('prevBookBtn').addEventListener('click', () => {
      showcaseBookIdx -= 1;
      renderShowcaseBook();
    });
    $('nextBookBtn').addEventListener('click', () => {
      showcaseBookIdx += 1;
      renderShowcaseBook();
    });
    $('showcaseDoneBtn').addEventListener('click', () => {
      if (isOnline() && isHost()) sendWire({ t: 'cs', p: 'lobby' });
      enterLobby();
    });
    document.querySelectorAll('.react-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.react;
        if (!showcaseReacts[showcaseBookIdx]) showcaseReacts[showcaseBookIdx] = { laugh: 0, art: 0, soul: 0 };
        showcaseReacts[showcaseBookIdx][k] += 1;
        renderShowcaseBook();
        playTone(680, 0.08, 'sine', 0.09);
        sendWire({ t: 'rrc', b: showcaseBookIdx, k });
      });
    });

    // Podium controls
    $('podiumAgainBtn').addEventListener('click', () => {
      if (isHost()) hostStartClassicMatch();
    });
    $('podiumLobbyBtn').addEventListener('click', () => {
      if (isOnline() && isHost()) sendWire({ t: 'cs', p: 'lobby' });
      enterLobby();
    });

    // Header actions
    $('soundBtn').addEventListener('click', () => {
      prefs.sound = !prefs.sound;
      savePrefs();
      updateHeader();
    });
    $('helpBtn').addEventListener('click', () => $('rulesDialog').showModal());
    $('closeRulesBtn').addEventListener('click', () => $('rulesDialog').close());

    $('matchBtn').addEventListener('click', () => {
      if (!VISIT || typeof VISIT.startMatch !== 'function') {
        toast('请右键小猫 → 串门 → 邀请好友或派对匹配，成房后自动入桌喵~', 3000);
        return;
      }
      if (matching) {
        if (typeof VISIT.cancelMatch === 'function') {
          Promise.resolve(VISIT.cancelMatch()).finally(() => {
            matching = false;
            updateHeader();
            toast('已取消派对匹配');
          });
        } else {
          matching = false;
          updateHeader();
        }
        return;
      }
      matching = true;
      updateHeader();
      Promise.resolve(VISIT.startMatch({ partyMode: 'party', aiFallbackSec: 0 }))
        .then((res) => {
          if (res && (res.ok || res.matching)) {
            toast('🎲 正在匹配 2–4 猫画友，成房后自动开桌！', 3000);
          } else {
            matching = false;
            updateHeader();
            toast('暂时无法发起匹配，可右键小猫 → 串门手动组房');
          }
        })
        .catch(() => {
          matching = false;
          updateHeader();
          toast('匹配请求未成功，请检查串门连接');
        });
    });

    $('recruitBtn').addEventListener('click', () => {
      if (!VISIT || typeof VISIT.recruitRoom !== 'function') {
        toast('请右键小猫 → 串门房开放招人或分享房码喵~');
        return;
      }
      const nextOpen = !recruitOpen;
      Promise.resolve(VISIT.recruitRoom(nextOpen))
        .then((res) => {
          if (res && res.ok) {
            recruitOpen = typeof res.matchOpen === 'boolean' ? res.matchOpen : nextOpen;
            updateHeader();
            toast(recruitOpen ? '📣 已开启公开招人，等待更多猫友入房！' : '已关闭公开招人');
          }
        })
        .catch(() => toast('招人状态切换失败'));
    });

    $('inviteBtn').addEventListener('click', () => {
      if (!VISIT || typeof VISIT.invite !== 'function') return;
      Promise.resolve(VISIT.invite({ g: 'qs', pm: playMode, v: 1 }))
        .then(() => toast('📨 已向房内猫友发送《四猫你画我猜》邀请！'))
        .catch(() => toast('邀请发送失败'));
    });

    $('bubbleBtn').addEventListener('click', async () => {
      const bar = $('bubbleBar');
      if (!bar.hidden) {
        bar.hidden = true;
        return;
      }
      bar.innerHTML = '';
      let presets = [];
      if (VISIT && typeof VISIT.getPresets === 'function') {
        try {
          presets = (await VISIT.getPresets()) || [];
        } catch {
          presets = [];
        }
      }
      if (!presets.length) {
        presets = [
          { id: 'hi', emoji: '👋', shortLabel: '打招呼' },
          { id: 'cute', emoji: '🐾', shortLabel: '画得可爱' },
          { id: 'focus', emoji: '🎨', shortLabel: '认真作画' },
          { id: 'coffee', emoji: '☕', shortLabel: '歇一歇' },
        ];
      }
      presets.forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bubble-opt';
        b.textContent = `${p.emoji || ''} ${p.shortLabel || p.id}`;
        b.addEventListener('click', () => {
          bar.hidden = true;
          if (VISIT && typeof VISIT.sendBubble === 'function') {
            Promise.resolve(VISIT.sendBubble({ presetId: p.id })).catch(() => {});
          }
        });
        bar.appendChild(b);
      });
      bar.hidden = false;
    });
  }

  // ---------- Bootstrap ----------
  async function init() {
    initPaletteUI();
    bindEvents();

    if (SDK) {
      try {
        const readyInfo = await SDK.ready();
        if (readyInfo && readyInfo.petMeta) petMeta = readyInfo.petMeta;
        if (readyInfo && readyInfo.room) room = readyInfo.room;
      } catch {
        // standalone browser fallback
      }
      if (SDK.storage) {
        try {
          const saved = await SDK.storage.get('quad_sketch_v1');
          if (saved && typeof saved === 'object') {
            if (typeof saved.bestSolo === 'number') prefs.bestSolo = saved.bestSolo;
            if (typeof saved.bestCoop === 'number') prefs.bestCoop = saved.bestCoop;
            if (typeof saved.sound === 'boolean') prefs.sound = saved.sound;
          }
        } catch {
          // ignore
        }
      }
      if (SDK.pet && typeof SDK.pet.on === 'function') {
        SDK.pet.on('pet-changed', (meta) => {
          if (meta) {
            petMeta = meta;
            rebuildSeats(room);
            renderSeatsBar();
            updateActivePawSrc();
          }
        });
      }
      if (VISIT && typeof VISIT.on === 'function') {
        VISIT.on('roomChanged', (nextRoom) => {
          const prevCount = seats.length;
          room = nextRoom || null;
          if (room) matching = false;
          if (!room) recruitOpen = false;
          rebuildSeats(room);
          if (!isFreeUnlocked() && wordMode === 1) wordMode = 0;
          if (!room && phase !== 'lobby' && phase !== 'solo' && phase !== 'pad') {
            toast('联机房间已断开，已返回大厅');
            enterLobby();
          } else {
            if (room && seats.length > prevCount) {
              toast(`🐾 猫友加入！当前共 ${seats.length} 只猫在房内`);
            }
            renderSeatsBar();
            updateHeader();
            updateControlsVisibility();
          }
        });
        VISIT.on('msg', onVisitMessage);
        VISIT.on('invite', () => {
          toast('📨 收到《四猫你画我猜》联机邀请！');
        });
      }
    }

    rebuildSeats(room);
    enterLobby();
    requestAnimationFrame(tick);
  }

  init();
})();
