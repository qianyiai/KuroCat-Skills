(() => {
  'use strict';

  const MAX_PLAYERS = 4;
  const ALLOWED_ANTES = [10, 20, 60, 80, 100];
  const ALLOWED_DENSITIES = ['lg', 'md', 'sm'];
  const WINDOW_SIZE_PRESETS = Object.freeze({
    lg: { width: 920, height: 680 },
    md: { width: 760, height: 560 },
    sm: { width: 540, height: 420 }
  });
  const DEFAULT_CHIPS = 1000;
  const MAX_ROUNDS = 5;
  const MAX_CYCLES = 10;
  const COUNTDOWN_MS = 3000;
  const ANTE_DRAW_MS = 6000;
  const ANTE_DRAW_REVEAL_MS = 1800;
  const ANTE_PICK_MS = 15000;
  const TURN_MS = 20000;
  const ROUND_RESULT_MS = 6000;
  const INVITE_COOLDOWN_MS = 3000;
  const ACTION_DEBOUNCE_MS = 150;
  const MAX_LOGS = 6;
  const MAX_SNAPSHOT_BYTES = 3800;
  const PARTICLE_POOL_SIZE = 24;

  const SUIT_SYMBOLS = ['\u2660', '\u2665', '\u2663', '\u2666'];
  const SUIT_COLORS = ['#1d1815', '#c83e3e', '#1d1815', '#c83e3e'];
  const RANK_LABELS = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const HAND_TYPE_NAMES = { 6: '豹子', 5: '同花顺', 4: '同花', 3: '顺子', 2: '对子', 1: '高牌' };
  const BREED_PALETTE = {
    black: { coat: '#2b2422', earInner: '#d88c8c' },
    'orange-tabby': { coat: '#d9863c', earInner: '#f3b7a0' },
    orange: { coat: '#d9863c', earInner: '#f3b7a0' },
    calico: { coat: '#f2e8da', earInner: '#e6a09a' },
    white: { coat: '#ede6dc', earInner: '#eab1ae' },
    silver: { coat: '#9ea6ad', earInner: '#e0a9ac' },
    siamese: { coat: '#e3d1b7', earInner: '#8c6954' },
    tuxedo: { coat: '#322b29', earInner: '#dc9696' },
    ragdoll: { coat: '#e6ddd2', earInner: '#ddb2ad' },
    'russian-blue': { coat: '#6f7e8e', earInner: '#c599a0' }
  };
  const FALLBACK_COATS = ['#8b5a3c', '#5f7367', '#7b617a', '#b57b4c'];

  // 1. Card Encoding, Hand Evaluation, Comparison & Legal Raise Presets
  const cardToId = (c) => (((c.s | 0) & 3) * 13) + Math.max(0, Math.min(12, (c.r | 0) - 2));
  const idToCard = (id) => {
    const n = Math.max(0, Math.min(51, id | 0));
    return { s: Math.floor(n / 13), r: (n % 13) + 2 };
  };

  function evaluateHand(cards) {
    if (!Array.isArray(cards) || cards.length !== 3) throw new Error('evaluateHand requires 3 cards');
    let [r0, r1, r2] = [cards[0].r | 0, cards[1].r | 0, cards[2].r | 0];
    if (r0 < r1) [r0, r1] = [r1, r0];
    if (r1 < r2) [r1, r2] = [r2, r1];
    if (r0 < r1) [r0, r1] = [r1, r0];
    const isFlush = cards[0].s === cards[1].s && cards[1].s === cards[2].s;
    const isA23 = r0 === 14 && r1 === 3 && r2 === 2;
    const isStraight = (r0 - r1 === 1 && r1 - r2 === 1) || isA23;
    const isTrips = r0 === r1 && r1 === r2;
    const isPair = !isTrips && (r0 === r1 || r1 === r2);
    const handRank = isTrips ? 6 : (isFlush && isStraight ? 5 : (isFlush ? 4 : (isStraight ? 3 : (isPair ? 2 : 1))));
    let k0 = r0, k1 = r1, k2 = r2;
    if (handRank === 2) { [k0, k1, k2] = r0 === r1 ? [r0, r2, 0] : [r1, r0, 0]; }
    else if ((handRank === 5 || handRank === 3) && isA23) { k0 = 3; k1 = 2; k2 = 1; }
    const score = (handRank << 12) | (k0 << 8) | (k1 << 4) | k2;
    return { score, handRank, keys: [k0, k1, k2], typeName: HAND_TYPE_NAMES[handRank] };
  }

  const compareHands = (a, b) => evaluateHand(a).score - evaluateHand(b).score;

  function getLegalRaiseTargets(unitBet, maxUnitBet, chips, seen) {
    const cur = Math.floor(Number(unitBet) || 0);
    const maxU = Math.floor(Number(maxUnitBet) || 0);
    const stack = Math.floor(Number(chips) || 0);
    const mult = seen ? 2 : 1;
    const minNext = cur + 1;
    const upper = Math.min(Math.min(cur * 3, maxU), Math.floor(stack / mult));
    if (cur <= 0 || upper < minNext) return [];
    const uniq = [];
    for (const v of [Math.round(cur * 1.5), cur * 2, upper]) {
      if (Number.isInteger(v) && v >= minNext && v <= upper && !uniq.includes(v)) uniq.push(v);
    }
    if (uniq.length === 1 && upper > minNext) {
      const mid = upper - minNext >= 2 ? Math.floor((minNext + upper) / 2) : minNext;
      if (!uniq.includes(mid)) uniq.push(mid);
    }
    uniq.sort((a, b) => a - b);
    return uniq.length > 3 ? [uniq[0], uniq[Math.floor((uniq.length - 1) / 2)], uniq[uniq.length - 1]] : uniq;
  }

  // Deterministic 50-bit safe integer hash for UID matching without sending UID strings over wire
  function hashUid50(uid) {
    const s = String(uid || '');
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b1;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch + ((i + 1) * 31));
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return ((h1 & 0x3ffffff) * 0x1000000) + (h2 & 0xffffff);
  }

  if (typeof globalThis !== 'undefined' && typeof globalThis.__MEOW_JINHUA_TEST_HOOK__ === 'function') {
    globalThis.__MEOW_JINHUA_TEST_HOOK__({ evaluateHand, compareHands, getLegalRaiseTargets, cardToId, idToCard, hashUid50 });
  }
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.KuroSkill) return;

  // 2. Utilities
  const KS = window.KuroSkill;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const utf8Encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
  const utf8ByteLength = (s) => {
    if (utf8Encoder) return utf8Encoder.encode(s).length;
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      n += c < 0x80 ? 1 : (c < 0x800 ? 2 : (c >= 0xd800 && c <= 0xdbff ? (i++, 4) : 3));
    }
    return n;
  };
  const truncateStr = (s, max) => { const t = String(s || ''); return t.length <= max ? t : t.slice(0, Math.max(0, max - 1)) + '…'; };
  const cloneCard = (c) => ({ r: c.r | 0, s: c.s | 0 });
  const cloneCards = (arr) => Array.isArray(arr) ? arr.map(cloneCard) : [];
  const formatCardText = (c) => c ? (SUIT_SYMBOLS[c.s] || '') + (RANK_LABELS[c.r] || String(c.r)) : '?';
  const isRedSuit = (s) => s === 1 || s === 3;
  const secureRandomInt = (bound) => {
    if (bound <= 1) return 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      const maxValid = 0x100000000 - (0x100000000 % bound);
      do { crypto.getRandomValues(buf); } while (buf[0] >= maxValid);
      return buf[0] % bound;
    }
    return Math.floor(Math.random() * bound);
  };
  const createShuffledDeck = () => {
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) deck.push({ r, s });
    for (let i = deck.length - 1; i > 0; i--) { const j = secureRandomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return deck;
  };
  const getBreedColors = (breed, key) => {
    if (breed && BREED_PALETTE[breed]) return BREED_PALETTE[breed];
    let h = 0;
    for (const ch of String(key || '')) h = ((h << 5) - h + ch.charCodeAt(0)) | 0;
    return { coat: FALLBACK_COATS[Math.abs(h) % FALLBACK_COATS.length], earInner: '#dca09e' };
  };
  const nowMs = () => Date.now();
  const safePetReact = (action, durationMs = 1600) => {
    try { KS.pet?.react?.(action, { durationMs })?.catch?.(() => {}); } catch (_) {}
  };
  const safePetSfx = (sound) => {
    try { KS.pet?.playSfx?.(sound)?.catch?.(() => {}); } catch (_) {}
  };
  const isMatchPlayer = (p) => Boolean(p && !p.spectator && !p.dc);
  const isActiveInRound = (p) => Boolean(p && p.inRound && !p.folded && !p.eliminated);
  const isActionable = (p) => Boolean(isActiveInRound(p) && !p.allIn && p.chips > 0 && !p.dc);

  // 3. DOM Bindings
  const byId = (id) => document.getElementById(id);
  const dom = {
    app: byId('app'), topBar: byId('top-bar'), brandTitle: byId('brand-title'), roomBadge: byId('room-badge'),
    hudPills: byId('hud-pills'), hudRound: byId('hud-round'), hudAnte: byId('hud-ante'),
    hudUnit: byId('hud-unit'), hudCycle: byId('hud-cycle'),
    btnLogToggle: byId('btn-log-toggle'), densitySwitch: byId('density-switch'), btnHelpToggle: byId('btn-help-toggle'),
    stageWrap: byId('stage-wrap'), canvas: byId('table-canvas'),
    toastBanner: byId('toast-banner'), inviteBanner: byId('invite-banner'), inviteText: byId('invite-text'),
    btnInviteAccept: byId('btn-invite-accept'), btnInviteDecline: byId('btn-invite-decline'),
    compareBanner: byId('compare-banner'),
    logDrawer: byId('log-drawer'), btnLogClose: byId('btn-log-close'), logList: byId('log-list'),
    overlayGate: byId('overlay-gate'), gateIcon: byId('gate-icon'), gateTitle: byId('gate-title'),
    gateDesc: byId('gate-desc'), gateHint: byId('gate-hint'), btnGateMatch: byId('btn-gate-match'), btnGateLobby: byId('btn-gate-lobby'),
    overlayLobby: byId('overlay-lobby'), lobbySubtitle: byId('lobby-subtitle'), lobbyRoster: byId('lobby-roster'),
    lobbyStats: byId('lobby-stats'), btnRecruit: byId('btn-recruit'), btnInvite: byId('btn-invite'), btnReady: byId('btn-ready'), btnStart: byId('btn-start'),
    overlayAntePick: byId('overlay-ante-pick'), antePickTitle: byId('ante-pick-title'), antePickDesc: byId('ante-pick-desc'),
    antePickTimerBar: byId('ante-pick-timer-bar'), antePickTimerFill: byId('ante-pick-timer-fill'), antePickButtons: byId('ante-pick-buttons'),
    overlayRoundResult: byId('overlay-round-result'), rrTitle: byId('rr-title'), rrReason: byId('rr-reason'),
    rrWinnerBanner: byId('rr-winner-banner'), rrList: byId('rr-list'), rrCountdown: byId('rr-countdown'), btnNextRound: byId('btn-next-round'),
    overlayMatchResult: byId('overlay-match-result'), mrTitle: byId('mr-title'), mrSubtitle: byId('mr-subtitle'),
    mrPodium: byId('mr-podium'), mrList: byId('mr-list'), btnPlayAgain: byId('btn-play-again'),
    btnBackLobby: byId('btn-back-lobby'), mrGuestWait: byId('mr-guest-wait'),
    rulesModal: byId('rules-modal'), btnRulesClose: byId('btn-rules-close'),
    actionDock: byId('action-dock'), turnStrip: byId('turn-strip'), turnStatusText: byId('turn-status-text'),
    turnTimerWrap: byId('turn-timer-wrap'), turnTimerFill: byId('turn-timer-fill'), turnTimerSec: byId('turn-timer-sec'),
    subPanel: byId('sub-panel'), subPanelLabel: byId('sub-panel-label'), subPanelOptions: byId('sub-panel-options'), btnSubCancel: byId('btn-sub-cancel'),
    actionButtons: byId('action-buttons'), btnDrawCard: byId('btn-draw-card'), btnSee: byId('btn-see'),
    btnCall: byId('btn-call'), btnRaise: byId('btn-raise'), btnCompare: byId('btn-compare'), btnAllIn: byId('btn-allin'), btnFold: byId('btn-fold')
  };

  const clearEl = (el) => {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') el.replaceChildren();
    else while (el.firstChild) el.removeChild(el.firstChild);
  };
  const setHidden = (el, hide) => { if (el?.classList) el.classList[hide ? 'add' : 'remove']('hidden'); };
  const makeMiniCard = (card, faceDown) => {
    const s = document.createElement('span');
    if (faceDown || !card) {
      s.className = 'mini-card back';
      s.textContent = '\u2660';
      s.setAttribute('aria-label', '暗牌');
      return s;
    }
    s.className = 'mini-card ' + (isRedSuit(card.s) ? 'red' : 'black');
    s.textContent = formatCardText(card);
    return s;
  };
  const makeSvg = (tag, attrs) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  };
  const makeTrophySvg = (place) => {
    const [main, rim, base] = [
      ['#f6c453', '#ffe7a3', '#9e6b21'],
      ['#cfd6de', '#f2f6fa', '#6f7985'],
      ['#d28f5e', '#f2c199', '#7d4b2b']
    ][place] || ['#d28f5e', '#f2c199', '#7d4b2b'];
    const svg = makeSvg('svg', { viewBox: '0 0 36 36', width: 28, height: 28, 'aria-hidden': 'true' });
    svg.appendChild(makeSvg('path', { d: 'M10 6h16v9c0 5-3.6 9-8 9s-8-4-8-9V6z', fill: main, stroke: rim, 'stroke-width': 1.4 }));
    svg.appendChild(makeSvg('path', { d: 'M10 9H6c0 5 2 7 4.6 7.4', fill: 'none', stroke: main, 'stroke-width': 2, 'stroke-linecap': 'round' }));
    svg.appendChild(makeSvg('path', { d: 'M26 9h4c0 5-2 7-4.6 7.4', fill: 'none', stroke: main, 'stroke-width': 2, 'stroke-linecap': 'round' }));
    svg.appendChild(makeSvg('rect', { x: 16, y: 24, width: 4, height: 5, fill: main }));
    svg.appendChild(makeSvg('rect', { x: 11, y: 29, width: 14, height: 3.5, rx: 1.5, fill: base }));
    const txt = makeSvg('text', { x: 18, y: 17, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#2a1f18' });
    txt.textContent = String(place + 1);
    svg.appendChild(txt);
    return svg;
  };

  // Avatar image cache (data:image/* only)
  const avatarImageCache = new Map();
  function getAvatarImage(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
    let entry = avatarImageCache.get(dataUrl);
    if (!entry && typeof Image === 'function') {
      const img = new Image();
      entry = { img, ready: false };
      img.onload = () => { entry.ready = true; requestRender(); };
      img.onerror = () => { entry.ready = false; };
      img.src = dataUrl;
      if (avatarImageCache.size > 12) avatarImageCache.clear();
      avatarImageCache.set(dataUrl, entry);
    }
    return entry && entry.ready ? entry.img : null;
  }

  // 4. Room Normalization (Official KuroCat v5.2.8 visit.coop + 2P dev-sandbox fallback)
  let selfProfile = { nick: '小黑猫', breed: 'black', avatarDataUrl: '' };
  let rawRoom = null;
  let roomMembers = []; // Normalized up to MAX_PLAYERS (4): [{ uid, uh, nick, breed, avatarDataUrl, isSelf, isHost }]
  let myUid = '', myUidHash = 0, hostUid = '', hostUidHash = 0, roomCode = '';
  let recruitOpen = false, matching = false, waitingInvite = false;
  let uiDensity = 'md';
  let stats = { matches: 0, wins: 0, roundsWon: 0, bestChips: 0 };
  let rulesOpen = false, logOpen = false, subPanelMode = null;
  let lastInviteAtMs = 0, lastActionAtMs = 0, toastTimer = null, compareBannerTimer = null;
  let lastShownCompareId = 0, recordedMatchResultKey = '', lastRecordedRoundKey = '';
  let privateHandsBySeat = {}, comparedSeatsInRound = {}, anteDrawDeck = [], compareSeq = 0, roundAnchorIndex = 0;
  let myPrivateHand = null, myPrivateHandKey = '', compareReveals = {}, compareRevealsKey = '';
  let hostAborted = false, hasRevokedSession = false, revokedSessionId = 0, revokedSessionEpoch = 0, sessionSeq = 0;
  let stageResizeObserver = null;
  let profileByHash = new Map(); // uh -> { uid, nick, breed, avatarDataUrl }

  function applyPetMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    const nm = (typeof meta.name === 'string' && meta.name.trim()) || (typeof meta.nick === 'string' && meta.nick.trim());
    if (nm) selfProfile.nick = truncateStr(nm, 20);
    if (typeof meta.breed === 'string' && meta.breed.trim()) selfProfile.breed = meta.breed.trim();
    if (typeof meta.avatarDataUrl === 'string' && meta.avatarDataUrl.startsWith('data:image/')) {
      selfProfile.avatarDataUrl = meta.avatarDataUrl;
    }
  }

  function normalizeRoomMembers(r) {
    if (!r || typeof r !== 'object') return [];
    const list = [];
    if (Array.isArray(r.members) && r.members.length > 0) {
      const seenUids = new Set();
      for (let i = 0; i < r.members.length && list.length < MAX_PLAYERS; i++) {
        const m = r.members[i];
        if (!m || typeof m !== 'object') continue;
        const uid = String(m.uid || ('m' + i));
        if (seenUids.has(uid)) continue;
        seenUids.add(uid);
        const isSelfMem = Boolean(m.isSelf || (r.self && r.self.uid && m.uid === r.self.uid));
        const nickRaw = (typeof m.nick === 'string' && m.nick.trim()) || (typeof m.name === 'string' && m.name.trim()) || (isSelfMem ? selfProfile.nick : '猫友' + (i + 1));
        const breedRaw = (typeof m.breed === 'string' && m.breed.trim()) || (isSelfMem ? selfProfile.breed : 'black');
        const avatarRaw = (typeof m.avatarDataUrl === 'string' && m.avatarDataUrl.startsWith('data:image/'))
          ? m.avatarDataUrl
          : (isSelfMem ? selfProfile.avatarDataUrl : '');
        const memIsHost = Boolean(
          m.isHost ||
          m.role === 'host' ||
          (typeof r.hostUid === 'string' && r.hostUid && r.hostUid === uid) ||
          (isSelfMem && r.role === 'host')
        );
        list.push({
          uid,
          uh: hashUid50(uid),
          nick: truncateStr(nickRaw, 20),
          breed: breedRaw,
          avatarDataUrl: avatarRaw,
          isSelf: isSelfMem,
          isHost: memIsHost
        });
      }
      if (!list.some((m) => m.isHost) && list.length > 0) {
        const selfIdx = list.findIndex((m) => m.isSelf);
        if (r.role !== 'guest' && selfIdx >= 0) list[selfIdx].isHost = true;
        else if (r.role === 'guest' && list.length > 1) {
          const other = list.find((m) => !m.isSelf);
          if (other) other.isHost = true;
        } else {
          list[0].isHost = true;
        }
      }
      list.sort((a, b) => {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return a.uid < b.uid ? -1 : (a.uid > b.uid ? 1 : 0);
      });
      return list;
    }

    // 2-player fallback (dev-sandbox / 2P visit.coop without members[])
    const selfIsHost = r.role !== 'guest';
    const selfUidStr = String((r.self && r.self.uid) || (selfIsHost ? 'host' : 'guest'));
    const selfAvatar = (r.self && typeof r.self.avatarDataUrl === 'string' && r.self.avatarDataUrl.startsWith('data:image/'))
      ? r.self.avatarDataUrl
      : selfProfile.avatarDataUrl;
    const selfItem = {
      uid: selfUidStr,
      uh: hashUid50(selfUidStr),
      nick: truncateStr((r.self && (r.self.nick || r.self.name)) || selfProfile.nick, 20),
      breed: (r.self && r.self.breed) || selfProfile.breed,
      avatarDataUrl: selfAvatar,
      isSelf: true,
      isHost: selfIsHost
    };
    const peerItem = r.peer
      ? {
          uid: String(r.peer.uid || (selfIsHost ? 'guest' : 'host')),
          uh: hashUid50(String(r.peer.uid || (selfIsHost ? 'guest' : 'host'))),
          nick: truncateStr(r.peer.nick || r.peer.name || '猫友', 20),
          breed: r.peer.breed || (selfProfile.breed === 'orange-tabby' ? 'calico' : 'orange-tabby'),
          avatarDataUrl: (typeof r.peer.avatarDataUrl === 'string' && r.peer.avatarDataUrl.startsWith('data:image/'))
            ? r.peer.avatarDataUrl
            : '',
          isSelf: false,
          isHost: !selfIsHost
        }
      : null;

    if (selfIsHost) {
      list.push(selfItem);
      if (peerItem && peerItem.uid !== selfItem.uid) list.push(peerItem);
    } else {
      if (peerItem && peerItem.uid !== selfItem.uid) list.push(peerItem);
      list.push(selfItem);
    }
    return list;
  }

  function refreshRoomIdentity(r) {
    rawRoom = r || null;
    if (!rawRoom) {
      roomMembers = [];
      myUid = ''; myUidHash = 0; hostUid = ''; hostUidHash = 0; roomCode = '';
      recruitOpen = false;
      return;
    }
    if (typeof rawRoom.roomCode === 'string') roomCode = rawRoom.roomCode.trim();
    else roomCode = '';
    if (typeof rawRoom.matchOpen === 'boolean') recruitOpen = rawRoom.matchOpen;
    roomMembers = normalizeRoomMembers(rawRoom);
    const selfMem = roomMembers.find((m) => m.isSelf);
    const hostMem = roomMembers.find((m) => m.isHost) || roomMembers[0] || null;
    myUid = selfMem ? selfMem.uid : String((rawRoom.self && rawRoom.self.uid) || '');
    myUidHash = myUid ? hashUid50(myUid) : 0;
    hostUid = hostMem ? hostMem.uid : '';
    hostUidHash = hostUid ? hashUid50(hostUid) : 0;
    for (const m of roomMembers) {
      profileByHash.set(m.uh, { uid: m.uid, nick: m.nick, breed: m.breed, avatarDataUrl: m.avatarDataUrl });
    }
    if (selfMem) {
      selfProfile.nick = selfMem.nick;
      selfProfile.breed = selfMem.breed;
      if (selfMem.avatarDataUrl) selfProfile.avatarDataUrl = selfMem.avatarDataUrl;
    }
  }

  // 5. Runtime State (Seat-Indexed, 100% Pure-ASCII Wire Safe)
  const createSessionIdNum = () => {
    let sid = 0;
    do {
      sessionSeq += 1;
      sid = ((secureRandomInt(0x7fffffff) ^ (sessionSeq * 2654435761)) >>> 0) || 1;
    } while (sid === state.sessionId || sid === revokedSessionId);
    return sid;
  };
  const createEmptyState = () => ({
    sessionId: 0, sessionEpoch: 0,
    matchId: 0, handSeq: 0, stateVersion: 0, phase: 'lobby',
    round: 0, maxRounds: MAX_ROUNDS, ante: 0, unitBet: 0, maxUnitBet: 0,
    pot: 0, cycle: 1, maxCycles: MAX_CYCLES, actedInCycle: [],
    antePickerSeat: -1, currentTurnSeat: -1, startAtMs: 0, phaseEndAtMs: 0, turnEndAtMs: 0,
    allInChallenge: null, anteDraw: null, players: {}, revealedHands: {},
    lastCompare: null, roundSummary: null, logs: []
  });
  let state = createEmptyState();

  const isHost = () => Boolean(rawRoom && myUid && hostUid && myUid === hostUid);
  const hasPlayableRoom = () => Boolean(rawRoom && roomMembers.length >= 2);
  const getHandKey = () => `${state.matchId}:${state.round}:${state.handSeq}`;
  const getMySeat = () => {
    for (const p of Object.values(state.players)) {
      if (p && p.uh === myUidHash && myUidHash !== 0) return p.seatIndex | 0;
    }
    const idx = roomMembers.findIndex((m) => m.isSelf);
    return idx >= 0 ? idx : -1;
  };
  const getSeatPlayer = (seat) => (seat >= 0 ? state.players[seat] || null : null);
  const getPlayerByUid = (uid) => {
    if (!uid) return null;
    const uh = hashUid50(uid);
    for (const p of Object.values(state.players)) {
      if (p && (p.uid === uid || p.uh === uh)) return p;
    }
    return null;
  };
  const getUidForSeat = (seat) => {
    const p = getSeatPlayer(seat);
    if (!p) return '';
    if (p.uid) return p.uid;
    const mem = roomMembers.find((m) => m.uh === p.uh);
    if (mem) return mem.uid;
    const cached = profileByHash.get(p.uh);
    return cached ? cached.uid : '';
  };
  const displayNameBySeat = (seat) => {
    const p = getSeatPlayer(seat);
    if (p) {
      const mem = roomMembers.find((m) => m.uh === p.uh);
      if (mem && mem.nick) return mem.nick;
      const cached = profileByHash.get(p.uh);
      if (cached && cached.nick) return cached.nick;
      if (p.nick) return p.nick;
    }
    return `猫友${(seat | 0) + 1}`;
  };
  const clearLocalPrivateRoundData = () => { myPrivateHand = null; myPrivateHandKey = ''; compareReveals = {}; compareRevealsKey = ''; subPanelMode = null; };

  // Structured pure-ASCII log entry -> localized Chinese text rendered locally!
  // Entry format: [code, seatA, seatB, valA, valB]
  const addLogCode = (code, sA = -1, sB = -1, vA = 0, vB = 0) => {
    if (!Array.isArray(state.logs)) state.logs = [];
    state.logs.push([String(code), sA | 0, sB | 0, vA | 0, vB | 0]);
    while (state.logs.length > MAX_LOGS) state.logs.shift();
  };

  function formatLogEntry(entry) {
    if (!Array.isArray(entry) || !entry.length) return '';
    const [code, sA, sB, vA, vB] = entry;
    const nA = sA >= 0 ? displayNameBySeat(sA) : '';
    const nB = sB >= 0 ? displayNameBySeat(sB) : '';
    switch (code) {
      case 'st_all': return '全员就绪，3 秒后抽牌定底注';
      case 'st_go': return '房主直接开局，3 秒后抽牌定底注';
      case 'ad_1': return '抽牌定注：点数最大者选底注';
      case 'ad_tie': return `最高点平局，第${vA}轮仅平局者重抽`;
      case 'ad_dr': return `${nA} 抽得 ${formatCardText(idToCard(vA))}`;
      case 'ad_win': return `${nA} 点数最大，获得定注权`;
      case 'ad_eq': return `最大点 ${RANK_LABELS[vA] || vA} 平局，即将重抽`;
      case 'ap_wait': return `${nA} 请在 15 秒内选定底注`;
      case 'ap_to': return `定注超时，自动锁定底注 ${vA}`;
      case 'ap_ok': return `${nA} 锁定全场底注 ${vA}`;
      case 'sp_out': return `${nA} 筹码耗尽，转入观战席`;
      case 'rd_go': return `第 ${vA}/${MAX_ROUNDS} 局发牌，底池 ${vB}`;
      case 'cy_cap': return '已达 10 圈封顶，强制开牌结算';
      case 'see': return `${nA} 已看牌`;
      case 'call': return `${nA}${vB ? ' 明跟 ' : ' 闷跟 '}${vA}`;
      case 'raise': return `${nA} 加注至 ${vA}（付${vB}）`;
      case 'cmp': return `${nA} 比牌 ${nB}，${displayNameBySeat(vA)} 胜`;
      case 'ai_ch': return `${nA} 全押火拼 ${vA}！`;
      case 'ai_sd': return `${nA} 全押 ${vA}，直接开牌`;
      case 'ai_sh': return `${nA} 残筹全押 ${vA}`;
      case 'ai_ac': return `${nA} 接下全押跟注 ${vA}`;
      case 'ai_rf': return `差额退回 ${nA} ${vA}`;
      case 'fold': return `${nA}${vA ? ' 超时弃牌' : ' 弃牌'}`;
      case 'wn_1': return `${nA}${vB ? ' [' + (HAND_TYPE_NAMES[vB] || '') + ']' : ''} 赢 ${vA}`;
      case 'wn_tie': return `${vB} 人同点平分底池 ${vA}`;
      case 'mr_end': return '5 局结束，欢迎查看排行榜';
      case 'mr_ch': return '可继续玩家不足 2 人，提前结算';
      case 'mr_lv': return '房间人数不足，本场提前结算';
      case 'lv': return `${nA}${vA ? ' 离开牌桌' : ' 已离房'}`;
      case 'hm_rf': return '房主离房已接管，退回本局筹码重发';
      default: return '';
    }
  }

  const showToast = (text, ms = 2600) => {
    if (!dom.toastBanner) return;
    dom.toastBanner.textContent = String(text || '');
    setHidden(dom.toastBanner, false);
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastTimer = null; setHidden(dom.toastBanner, true); }, ms);
  };
  const showCompareBanner = (text, ms = 2800) => {
    if (!dom.compareBanner) return;
    dom.compareBanner.textContent = String(text || '');
    setHidden(dom.compareBanner, false);
    if (compareBannerTimer !== null) clearTimeout(compareBannerTimer);
    compareBannerTimer = setTimeout(() => { compareBannerTimer = null; setHidden(dom.compareBanner, true); }, ms);
  };

  const getNextSeatIndex = () => {
    const used = new Set(Object.values(state.players).map((p) => p.seatIndex | 0));
    for (let i = 0; i < MAX_PLAYERS; i++) if (!used.has(i)) return i;
    return -1;
  };
  const makePlayerRecord = (m, seatIndex, asSpec) => ({
    seatIndex: seatIndex | 0,
    uid: m.uid || '',
    uh: m.uh || hashUid50(m.uid || ''),
    nick: truncateStr(m.nick || `猫友${(seatIndex | 0) + 1}`, 20),
    breed: m.breed || 'black',
    avatarDataUrl: m.avatarDataUrl || '',
    ready: false, chips: asSpec ? 0 : DEFAULT_CHIPS, wins: 0,
    spectator: Boolean(asSpec), joinedMidMatch: Boolean(asSpec),
    inRound: false, folded: false, eliminated: false, seen: false, allIn: false, roundContrib: 0
  });
  const getSeatSortedPlayers = (fn) => Object.values(state.players).filter((p) => p && (!fn || fn(p))).sort((a, b) => (a.seatIndex | 0) - (b.seatIndex | 0));
  const getActivePlayers = () => getSeatSortedPlayers(isActiveInRound);
  const getActionablePlayers = () => getSeatSortedPlayers(isActionable);
  const getEligiblePlayers = () => getSeatSortedPlayers((p) => isMatchPlayer(p) && p.chips > 0);

  function pruneDepartedSpectators(aliveHashes) {
    for (const [seatKey, p] of Object.entries(state.players)) {
      if (
        p &&
        p.joinedMidMatch === true &&
        !p.inRound &&
        (p.chips | 0) === 0 &&
        (p.wins | 0) === 0 &&
        (p.dc || (aliveHashes && !aliveHashes.has(p.uh)))
      ) {
        delete state.players[seatKey];
      }
    }
  }

  function syncPlayersMetaFromMembers(allowRemoveLobby) {
    const aliveHashes = new Set();
    for (const m of roomMembers) {
      aliveHashes.add(m.uh);
      let ex = null;
      for (const p of Object.values(state.players)) {
        if (p && p.uh === m.uh) { ex = p; break; }
      }
      if (!ex) {
        const seat = getNextSeatIndex();
        if (seat >= 0) state.players[seat] = makePlayerRecord(m, seat, state.phase !== 'lobby');
      } else {
        ex.uid = m.uid;
        ex.nick = m.nick;
        ex.breed = m.breed || ex.breed || 'black';
        if (m.avatarDataUrl) ex.avatarDataUrl = m.avatarDataUrl;
        if (ex.dc) { delete ex.dc; if (state.phase !== 'lobby') ex.spectator = true; }
      }
    }
    pruneDepartedSpectators(aliveHashes);
    if (allowRemoveLobby && state.phase === 'lobby') {
      const prevReadyByHash = new Map();
      for (const p of Object.values(state.players)) if (p) prevReadyByHash.set(p.uh, Boolean(p.ready));
      const rebuilt = {};
      roomMembers.forEach((m, idx) => {
        rebuilt[idx] = { ...makePlayerRecord(m, idx, false), ready: Boolean(prevReadyByHash.get(m.uh)) };
      });
      state.players = rebuilt;
    }
  }

  // 6. Storage Persistence & Native Window Sizing
  function requestWindowResize(width, height) {
    if (!KS.window) return;
    try {
      if (typeof KS.window.setSize === 'function') {
        Promise.resolve(KS.window.setSize({ width, height })).catch(() => {});
      } else if (typeof KS.window.resize === 'function') {
        Promise.resolve(KS.window.resize(width, height)).catch(() => {});
      }
    } catch (_) {}
  }

  function applyDensity(mode, persist, resizeWin = true) {
    const clean = ALLOWED_DENSITIES.includes(mode) ? mode : 'md';
    uiDensity = clean;
    dom.app?.setAttribute('data-density', clean);
    if (dom.densitySwitch) {
      for (const b of dom.densitySwitch.querySelectorAll('[data-density-btn]')) {
        const on = b.getAttribute('data-density-btn') === clean;
        b.classList[on ? 'add' : 'remove']('is-active');
        b.classList[on ? 'add' : 'remove']('active');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    if (resizeWin) {
      const preset = WINDOW_SIZE_PRESETS[clean] || WINDOW_SIZE_PRESETS.md;
      requestWindowResize(preset.width, preset.height);
    }
    resizeCanvas();
    requestRender();
    if (persist) { try { KS.storage?.set?.('ui_density', clean)?.catch?.(() => {}); } catch (_) {} }
  }
  const saveStats = () => {
    try { KS.storage?.set?.('stats_v1', { matches: stats.matches | 0, wins: stats.wins | 0, roundsWon: stats.roundsWon | 0, bestChips: stats.bestChips | 0 })?.catch?.(() => {}); } catch (_) {}
  };
  async function loadPersistedPrefs() {
    try {
      const savedDensity = await KS.storage?.get?.('ui_density');
      const clean = typeof savedDensity === 'string' && ALLOWED_DENSITIES.includes(savedDensity) ? savedDensity : 'md';
      applyDensity(clean, false, clean !== 'md');
      const s = await KS.storage?.get?.('stats_v1');
      if (s && typeof s === 'object') {
        stats.matches = Math.max(0, Math.floor(Number(s.matches) || 0));
        stats.wins = Math.max(0, Math.floor(Number(s.wins) || 0));
        stats.roundsWon = Math.max(0, Math.floor(Number(s.roundsWon) || 0));
        stats.bestChips = Math.max(0, Math.floor(Number(s.bestChips) || 0));
      }
    } catch (_) { applyDensity('md', false, false); }
  }

  // 7. Pure-ASCII Stranger-Safe Wire Transport (< 3800 B target, < 4096 B hard cap)
  function buildWireSnapshot() {
    const now = nowMs();
    let dl = 0, rl = 0;
    if (state.phase === 'countdown') dl = Math.max(0, state.startAtMs - now);
    else if (state.phase === 'ante_draw' && state.anteDraw) {
      dl = Math.max(0, state.phaseEndAtMs - now);
      rl = state.anteDraw.resolveAtMs > 0 ? Math.max(0, state.anteDraw.resolveAtMs - now) : 0;
    } else if (state.phase === 'ante_pick' || state.phase === 'round_result') {
      dl = Math.max(0, state.phaseEndAtMs - now);
    } else if (state.phase === 'playing' && state.turnEndAtMs > 0) {
      dl = Math.max(0, state.turnEndAtMs - now);
    }

    const pl = getSeatSortedPlayers().map((p) => {
      const o = {
        s: p.seatIndex | 0,
        uh: p.uh,
        ch: Math.max(0, p.chips | 0),
        wn: Math.max(0, p.wins | 0)
      };
      if (p.ready) o.rd = 1;
      if (p.spectator) o.sp = 1;
      if (p.joinedMidMatch) o.jm = 1;
      if (p.inRound) o.ir = 1;
      if (p.folded) o.fl = 1;
      if (p.eliminated) o.el = 1;
      if (p.seen) o.sn = 1;
      if (p.allIn) o.ai = 1;
      if (p.roundContrib > 0) o.rc = p.roundContrib | 0;
      if (p.dc) o.dc = 1;
      return o;
    });

    const rh = [];
    if (state.phase === 'round_result' && state.revealedHands) {
      for (const [seatStr, cards] of Object.entries(state.revealedHands)) {
        const s = Number(seatStr);
        const p = state.players[s];
        if (p && !p.folded && Array.isArray(cards) && cards.length === 3) {
          rh.push([s | 0, cardToId(cards[0]), cardToId(cards[1]), cardToId(cards[2])]);
        }
      }
    }

    const snap = {
      t: 'mj_snap',
      v: state.stateVersion | 0,
      sid: state.sessionId | 0,
      ep: Math.max(0, Number(state.sessionEpoch) || 0),
      m: state.matchId | 0,
      h: state.handSeq | 0,
      ph: state.phase,
      r: state.round | 0,
      mr: state.maxRounds | 0,
      an: state.ante | 0,
      ub: state.unitBet | 0,
      mb: state.maxUnitBet | 0,
      pt: Math.max(0, state.pot | 0),
      cy: state.cycle | 0,
      mc: state.maxCycles | 0,
      ac: Array.isArray(state.actedInCycle) ? state.actedInCycle.slice() : [],
      ap: state.antePickerSeat,
      ct: state.currentTurnSeat,
      dl,
      rl,
      al: state.allInChallenge ? { i: state.allInChallenge.initiatorSeat | 0, tg: state.allInChallenge.targetSeat | 0, a: state.allInChallenge.putAmount | 0 } : null,
      ad: state.anteDraw ? {
        tr: state.anteDraw.tieRound | 0,
        ca: state.anteDraw.candidates.slice(),
        dr: Object.entries(state.anteDraw.drawn).map(([s, c]) => [Number(s) | 0, cardToId(c)]),
        w: state.anteDraw.winners.slice()
      } : null,
      pl,
      rh,
      lc: state.lastCompare ? {
        id: state.lastCompare.id | 0,
        i: state.lastCompare.initiatorSeat | 0,
        tg: state.lastCompare.targetSeat | 0,
        w: state.lastCompare.winnerSeat | 0,
        l: state.lastCompare.loserSeat | 0
      } : null,
      rs: state.roundSummary ? {
        re: state.roundSummary.reason,
        pt: state.roundSummary.pot | 0,
        w: state.roundSummary.winnerSeats.slice(),
        sh: Object.entries(state.roundSummary.shares || {}).map(([s, v]) => [Number(s) | 0, v | 0]),
        dt: Object.entries(state.roundSummary.deltas || {}).map(([s, v]) => [Number(s) | 0, v | 0]),
        ht: Object.entries(state.roundSummary.handRanks || {}).map(([s, v]) => [Number(s) | 0, v | 0])
      } : null,
      lg: Array.isArray(state.logs) ? state.logs.slice(-MAX_LOGS) : []
    };

    const over = () => utf8ByteLength(JSON.stringify(snap)) > MAX_SNAPSHOT_BYTES;
    while (snap.lg.length > 0 && over()) snap.lg.shift();
    if (over()) snap.lc = null;
    if (utf8ByteLength(JSON.stringify(snap)) >= 4096) {
      showToast('状态包超出 4096 B 上限，已拦截发送', 3000);
      return null;
    }
    return snap;
  }

  function safeSend(payload, toUid) {
    if (!rawRoom || !KS.visit || typeof KS.visit.send !== 'function') return Promise.resolve(null);
    const onErr = (err) => {
      const m = err?.message || String(err || '');
      if (m && !/NOT_IN_ROOM/i.test(m)) showToast('通信提示：' + truncateStr(m, 28), 2400);
      return null;
    };
    try {
      const p = toUid ? KS.visit.send(payload, { toUid }) : KS.visit.send(payload);
      return p?.catch ? p.catch(onErr) : Promise.resolve(p);
    } catch (err) { return Promise.resolve(onErr(err)); }
  }
  const hostBroadcastSnapshot = (toUid) => {
    if (!isHost()) return;
    const payload = buildWireSnapshot();
    if (!payload) return;
    void safeSend(payload, toUid);
  };
  const sendIntent = (actionCode, extra) => {
    if (!rawRoom) return;
    const mySeat = getMySeat();
    const pkt = Object.assign({ t: 'mj_act', a: actionCode, s: mySeat, uh: myUidHash }, extra || {});
    if (isHost()) handleAuthoritativeIntent(mySeat, pkt);
    else void safeSend(pkt, hostUid || undefined);
  };
  function ensureHostSessionInitialized(broadcastIfCreated) {
    if (!isHost() || state.sessionId) return false;
    state.sessionId = createSessionIdNum();
    state.sessionEpoch = Math.max((state.sessionEpoch || 0) + 1, revokedSessionEpoch + 1, nowMs());
    if (state.stateVersion < 1) state.stateVersion = 1;
    if (broadcastIfCreated) hostBroadcastSnapshot();
    return true;
  }
  const commitHostState = (toUid) => {
    ensureHostSessionInitialized(false);
    state.stateVersion += 1;
    hostBroadcastSnapshot(toUid);
    render();
  };

  // 8. Host-Authoritative 7-Phase State Machine
  function hostStartCountdown() {
    if (!isHost() || !hasPlayableRoom() || (state.phase !== 'lobby' && state.phase !== 'match_result')) return;
    const allReady = roomMembers.length >= 2 && roomMembers.every((m) => {
      const p = getPlayerByUid(m.uid);
      return Boolean(p && p.ready);
    });
    privateHandsBySeat = {}; comparedSeatsInRound = {}; anteDrawDeck = []; clearLocalPrivateRoundData();
    const players = {};
    roomMembers.slice(0, MAX_PLAYERS).forEach((m, i) => { players[i] = makePlayerRecord(m, i, false); });
    Object.assign(state, {
      matchId: (state.matchId | 0) + 1, handSeq: 0, players, round: 0, maxRounds: MAX_ROUNDS,
      ante: 0, unitBet: 0, maxUnitBet: 0, pot: 0, cycle: 1, maxCycles: MAX_CYCLES, actedInCycle: [],
      antePickerSeat: -1, currentTurnSeat: -1, allInChallenge: null, anteDraw: null,
      revealedHands: {}, lastCompare: null, roundSummary: null, logs: [],
      phase: 'countdown', startAtMs: nowMs() + COUNTDOWN_MS, phaseEndAtMs: nowMs() + COUNTDOWN_MS, turnEndAtMs: 0
    });
    roundAnchorIndex = 0;
    addLogCode(allReady ? 'st_all' : 'st_go');
    safePetSfx('chime');
    commitHostState();
  }

  function hostBackToLobby() {
    if (!isHost()) return;
    privateHandsBySeat = {}; comparedSeatsInRound = {}; anteDrawDeck = []; clearLocalPrivateRoundData();
    const prevReadyByHash = new Map();
    for (const p of Object.values(state.players)) if (p) prevReadyByHash.set(p.uh, Boolean(p.ready));
    const players = {};
    roomMembers.slice(0, MAX_PLAYERS).forEach((m, i) => {
      players[i] = { ...makePlayerRecord(m, i, false), ready: Boolean(prevReadyByHash.get(m.uh)) };
    });
    Object.assign(state, createEmptyState(), {
      sessionId: state.sessionId, sessionEpoch: state.sessionEpoch,
      matchId: state.matchId, stateVersion: state.stateVersion, players
    });
    commitHostState();
  }

  function hostEnterAnteDraw(candidateSeats, tieRound = 1) {
    if (!isHost()) return;
    const candidates = candidateSeats.filter((s) => isMatchPlayer(state.players[s]));
    if (candidates.length < 2) {
      if (candidates.length === 1) hostEnterAntePick(candidates[0]);
      else hostBackToLobby();
      return;
    }
    anteDrawDeck = createShuffledDeck();
    state.phase = 'ante_draw';
    state.anteDraw = { tieRound, candidates, drawn: {}, winners: [], resolveAtMs: 0 };
    state.phaseEndAtMs = nowMs() + ANTE_DRAW_MS;
    state.turnEndAtMs = 0;
    addLogCode(tieRound === 1 ? 'ad_1' : 'ad_tie', -1, -1, tieRound);
    commitHostState();
  }

  function hostDrawAnteCardFor(seat, isAuto) {
    const ad = state.anteDraw;
    if (!isHost() || state.phase !== 'ante_draw' || !ad || ad.resolveAtMs > 0 || !ad.candidates.includes(seat) || ad.drawn[seat]) return false;
    if (anteDrawDeck.length === 0) anteDrawDeck = createShuffledDeck();
    const card = anteDrawDeck.pop();
    ad.drawn[seat] = cloneCard(card);
    if (!isAuto) addLogCode('ad_dr', seat, -1, cardToId(card));
    if (ad.candidates.every((cs) => Boolean(ad.drawn[cs]))) hostFinalizeCurrentAnteDraw();
    else if (!isAuto) commitHostState();
    return true;
  }

  function hostFinalizeCurrentAnteDraw() {
    const ad = state.anteDraw;
    if (!ad) return;
    let bestRank = -1, winners = [];
    for (const cs of ad.candidates) {
      const card = ad.drawn[cs];
      if (!card) continue;
      if (card.r > bestRank) { bestRank = card.r; winners = [cs]; }
      else if (card.r === bestRank) winners.push(cs);
    }
    ad.winners = winners;
    ad.resolveAtMs = nowMs() + ANTE_DRAW_REVEAL_MS;
    if (winners.length === 1) addLogCode('ad_win', winners[0]);
    else addLogCode('ad_eq', -1, -1, bestRank);
    commitHostState();
  }

  function hostEnterAntePick(pickerSeat) {
    anteDrawDeck = []; state.anteDraw = null; state.antePickerSeat = pickerSeat;
    state.phase = 'ante_pick'; state.phaseEndAtMs = nowMs() + ANTE_PICK_MS; state.turnEndAtMs = 0;
    addLogCode('ap_wait', pickerSeat);
    commitHostState();
  }

  function hostLockAnteAndStart(anteValue, isTimeout) {
    if (!isHost() || state.phase !== 'ante_pick') return;
    const locked = ALLOWED_ANTES.includes(anteValue) ? anteValue : 10;
    state.ante = locked;
    addLogCode(isTimeout ? 'ap_to' : 'ap_ok', state.antePickerSeat, -1, locked);
    safePetSfx('click');
    hostStartRound(1);
  }

  function hostStartRound(roundNum) {
    if (!isHost()) return;
    for (const p of getSeatSortedPlayers((pl) => !pl.spectator && !pl.dc)) {
      if (p.chips <= 0) { p.spectator = true; addLogCode('sp_out', p.seatIndex); }
    }
    const eligible = getEligiblePlayers();
    if (eligible.length < 2) { hostEnterMatchResult('insufficient_chips'); return; }
    privateHandsBySeat = {}; comparedSeatsInRound = {}; clearLocalPrivateRoundData();
    Object.assign(state, {
      handSeq: (state.handSeq | 0) + 1, round: roundNum, phase: 'playing', pot: 0,
      unitBet: state.ante, maxUnitBet: state.ante * 10, cycle: 1, maxCycles: MAX_CYCLES,
      actedInCycle: [], allInChallenge: null, revealedHands: {}, lastCompare: null, roundSummary: null, anteDraw: null
    });
    for (const p of Object.values(state.players)) Object.assign(p, { inRound: false, folded: false, eliminated: false, seen: false, allIn: false, roundContrib: 0 });
    const deck = createShuffledDeck();
    for (const ep of eligible) {
      const paid = Math.min(ep.chips, state.ante);
      ep.chips -= paid; ep.roundContrib = paid; state.pot += paid;
      Object.assign(ep, { inRound: true, folded: false, eliminated: false, seen: false, allIn: ep.chips === 0 });
      privateHandsBySeat[ep.seatIndex] = [deck.pop(), deck.pop(), deck.pop()];
    }
    let firstSeat = -1;
    if (roundNum === 1 && isActionable(state.players[state.antePickerSeat])) {
      firstSeat = state.antePickerSeat;
      roundAnchorIndex = Math.max(0, eligible.findIndex((p) => p.seatIndex === firstSeat));
    }
    if (firstSeat < 0) {
      const startIdx = (roundAnchorIndex + roundNum - 1) % eligible.length;
      for (let step = 0; step < eligible.length; step++) {
        const cand = eligible[(startIdx + step) % eligible.length];
        if (isActionable(cand)) { firstSeat = cand.seatIndex; break; }
      }
    }
    addLogCode('rd_go', -1, -1, roundNum, state.pot);
    spawnChipBurst(0.5, 0.5, '#f0b86e', 8);
    safePetSfx('notice');
    const actionable = getActionablePlayers();
    if (actionable.length <= 1) { hostRunShowdown('showdown'); return; }
    state.currentTurnSeat = firstSeat >= 0 ? firstSeat : actionable[0].seatIndex;
    state.turnEndAtMs = nowMs() + TURN_MS;
    state.phaseEndAtMs = 0;
    commitHostState();
  }

  function findNextActionableAfter(fromSeat) {
    const ring = getSeatSortedPlayers((p) => p.inRound);
    if (ring.length === 0) return -1;
    const start = ring.findIndex((p) => p.seatIndex === fromSeat);
    for (let step = 1; step <= ring.length; step++) {
      const cand = ring[(start + step + ring.length) % ring.length];
      if (isActionable(cand)) return cand.seatIndex;
    }
    return -1;
  }

  function hostAdvanceTurn(actedSeat) {
    if (!isHost() || state.phase !== 'playing') return;
    if (getActivePlayers().length <= 1) { hostFinishRound('last_standing'); return; }
    if (state.allInChallenge) { state.currentTurnSeat = state.allInChallenge.targetSeat; state.turnEndAtMs = nowMs() + TURN_MS; commitHostState(); return; }
    const actionable = getActionablePlayers();
    if (actionable.length <= 1) { hostRunShowdown('showdown'); return; }
    if (actedSeat >= 0 && isActionable(state.players[actedSeat]) && !state.actedInCycle.includes(actedSeat)) state.actedInCycle.push(actedSeat);
    if (actionable.every((p) => state.actedInCycle.includes(p.seatIndex))) {
      state.cycle += 1; state.actedInCycle = [];
      if (state.cycle > state.maxCycles) { state.cycle = state.maxCycles; addLogCode('cy_cap'); hostRunShowdown('cycle_cap'); return; }
    }
    const nextSeat = findNextActionableAfter(actedSeat >= 0 ? actedSeat : state.currentTurnSeat);
    if (nextSeat < 0) { hostRunShowdown('showdown'); return; }
    state.currentTurnSeat = nextSeat; state.turnEndAtMs = nowMs() + TURN_MS;
    commitHostState();
  }

  function finalizeRound(reason, isShowdown, winners, shares) {
    const winnerSeats = winners.map((p) => p.seatIndex | 0);
    const deltas = {};
    for (const p of Object.values(state.players)) if (p && p.inRound) deltas[p.seatIndex] = (shares[p.seatIndex] || 0) - p.roundContrib;
    const revealed = {}, handRanks = {};
    for (const p of Object.values(state.players)) {
      if (!p?.inRound || p.folded) continue;
      const s = p.seatIndex | 0;
      if ((comparedSeatsInRound[s] || (isShowdown && isActiveInRound(p))) && privateHandsBySeat[s]) {
        revealed[s] = cloneCards(privateHandsBySeat[s]);
        handRanks[s] = evaluateHand(privateHandsBySeat[s]).handRank;
      }
    }
    const pot = state.pot;
    state.revealedHands = revealed;
    state.roundSummary = { reason, pot, winnerSeats, shares, deltas, handRanks };
    state.pot = 0; state.allInChallenge = null; state.currentTurnSeat = -1; state.turnEndAtMs = 0;
    state.phase = 'round_result'; state.phaseEndAtMs = nowMs() + ROUND_RESULT_MS;
    if (isShowdown) {
      if (winners.length === 1) addLogCode('wn_1', winners[0].seatIndex, -1, pot, handRanks[winners[0].seatIndex] || 0);
      else addLogCode('wn_tie', -1, -1, pot, winners.length);
      spawnChipBurst(0.5, 0.5, '#ffd89b', 18);
    } else {
      addLogCode('wn_1', winners[0].seatIndex, -1, pot, 0);
      spawnChipBurst(0.5, 0.5, '#ffd89b', 14);
    }
    commitHostState();
  }

  function hostFinishRound(reason) {
    if (!isHost()) return;
    const active = getActivePlayers();
    if (active.length === 0) { hostEnterMatchResult('empty_pot'); return; }
    if (active.length > 1) { hostRunShowdown(reason || 'showdown'); return; }
    const w = active[0];
    w.chips += state.pot; w.wins += 1;
    finalizeRound(reason || 'last_standing', false, [w], { [w.seatIndex]: state.pot });
  }

  function hostRunShowdown(reason) {
    if (!isHost()) return;
    const active = getActivePlayers();
    if (active.length === 0) { hostEnterMatchResult('empty_pot'); return; }
    if (active.length === 1) { hostFinishRound('last_standing'); return; }
    let maxScore = -1;
    const scoreMap = {};
    for (const p of active) {
      const sc = privateHandsBySeat[p.seatIndex] ? evaluateHand(privateHandsBySeat[p.seatIndex]).score : 0;
      scoreMap[p.seatIndex] = sc;
      if (sc > maxScore) maxScore = sc;
    }
    const winners = active.filter((p) => scoreMap[p.seatIndex] === maxScore).sort((a, b) => (a.seatIndex | 0) - (b.seatIndex | 0));
    const base = Math.floor(state.pot / winners.length), rem = state.pot % winners.length;
    const shares = {};
    winners.forEach((wp, i) => { const g = base + (i < rem ? 1 : 0); wp.chips += g; wp.wins += 1; shares[wp.seatIndex] = g; });
    finalizeRound(reason || 'showdown', true, winners, shares);
  }

  function hostAdvanceAfterRoundResult() {
    if (!isHost() || state.phase !== 'round_result') return;
    if (roomMembers.length < 2) { hostEnterMatchResult('member_left'); return; }
    const eligible = getEligiblePlayers();
    if (state.round >= state.maxRounds || eligible.length < 2) hostEnterMatchResult(state.round >= state.maxRounds ? 'completed' : 'insufficient_chips');
    else hostStartRound(state.round + 1);
  }

  function hostEnterMatchResult(reason) {
    if (!isHost()) return;
    privateHandsBySeat = {}; comparedSeatsInRound = {}; anteDrawDeck = [];
    Object.assign(state, { phase: 'match_result', currentTurnSeat: -1, turnEndAtMs: 0, phaseEndAtMs: 0, allInChallenge: null, pot: 0 });
    addLogCode(reason === 'insufficient_chips' ? 'mr_ch' : (reason === 'member_left' ? 'mr_lv' : 'mr_end'));
    commitHostState();
  }

  function refundVoidedRoundAndRedeal() {
    for (const p of Object.values(state.players)) {
      if (p.roundContrib > 0) { p.chips += p.roundContrib; p.roundContrib = 0; }
      Object.assign(p, { inRound: false, folded: false, eliminated: false, seen: false, allIn: false });
    }
    Object.assign(state, { pot: 0, allInChallenge: null, revealedHands: {}, lastCompare: null });
    privateHandsBySeat = {}; comparedSeatsInRound = {}; clearLocalPrivateRoundData();
    addLogCode('hm_rf');
    if (getEligiblePlayers().length < 2 || roomMembers.length < 2) hostEnterMatchResult('member_left');
    else hostStartRound(Math.max(1, state.round | 0));
  }

  function handlePlayerLeaveOrDisconnect(seat, isExit) {
    const p = state.players[seat];
    if (!p) return;
    if (state.phase === 'lobby') { if (!isExit) delete state.players[seat]; else p.ready = false; return; }
    p.dc = true;
    if (p.joinedMidMatch === true && !p.inRound && (p.chips | 0) === 0 && (p.wins | 0) === 0) {
      pruneDepartedSpectators(null);
      return;
    }
    addLogCode('lv', seat, -1, isExit ? 1 : 0);
    if (state.phase === 'countdown') { if (!hasPlayableRoom()) hostBackToLobby(); return; }
    if (state.phase === 'ante_draw' && state.anteDraw) {
      const idx = state.anteDraw.candidates.indexOf(seat);
      if (idx >= 0) state.anteDraw.candidates.splice(idx, 1);
      delete state.anteDraw.drawn[seat];
      if (state.anteDraw.resolveAtMs === 0) {
        const cands = state.anteDraw.candidates;
        if (cands.length === 1) hostEnterAntePick(cands[0]);
        else if (cands.length === 0) hostBackToLobby();
        else if (cands.every((cs) => Boolean(state.anteDraw.drawn[cs]))) hostFinalizeCurrentAnteDraw();
      }
      return;
    }
    if (state.phase === 'ante_pick') {
      if (!hasPlayableRoom()) hostEnterMatchResult('member_left');
      else if (seat === state.antePickerSeat) hostLockAnteAndStart(10, true);
      return;
    }
    if (state.phase === 'playing') {
      if (isActiveInRound(p)) {
        p.folded = true;
        if (state.allInChallenge && (state.allInChallenge.initiatorSeat === seat || state.allInChallenge.targetSeat === seat)) state.allInChallenge = null;
      }
      if (getActivePlayers().length <= 1) { hostFinishRound('last_standing'); return; }
      if (!hasPlayableRoom()) { hostEnterMatchResult('member_left'); return; }
      if (state.currentTurnSeat === seat) hostAdvanceTurn(seat);
      else if (getActionablePlayers().length <= 1 && !state.allInChallenge) hostRunShowdown('showdown');
    }
  }

  // 9. Host Intent Authentication & Action Execution
  function hostExecuteFold(seat, isTimeout) {
    const p = state.players[seat];
    if (!isActiveInRound(p)) return;
    p.folded = true;
    if (state.allInChallenge && (state.allInChallenge.initiatorSeat === seat || state.allInChallenge.targetSeat === seat)) state.allInChallenge = null;
    addLogCode('fold', seat, -1, isTimeout ? 1 : 0);
    if (getActivePlayers().length <= 1) hostFinishRound('last_standing');
    else hostAdvanceTurn(seat);
  }

  function unicastHandToSeat(seat) {
    const cards = privateHandsBySeat[seat];
    if (!cards || cards.length !== 3) return;
    const mySeat = getMySeat();
    if (seat === mySeat) {
      myPrivateHand = cloneCards(cards);
      myPrivateHandKey = getHandKey();
      return;
    }
    const uid = getUidForSeat(seat);
    void safeSend({
      t: 'mj_hand',
      m: state.matchId | 0,
      r: state.round | 0,
      h: state.handSeq | 0,
      s: seat | 0,
      c: cards.map(cardToId)
    }, uid || undefined);
  }

  function handleAuthoritativeIntent(fromSeat, pkt, fromUidOpt) {
    if (!isHost() || !pkt || typeof pkt !== 'object') return;
    const act = pkt.a;
    const mySeat = getMySeat();

    if (act === 'sync') {
      if (fromSeat === mySeat && !fromUidOpt) return;
      syncPlayersMetaFromMembers(false);
      const targetUid = fromUidOpt || getUidForSeat(fromSeat);
      hostBroadcastSnapshot(targetUid || undefined);
      const pl = fromSeat >= 0 ? state.players[fromSeat] : (fromUidOpt ? getPlayerByUid(fromUidOpt) : null);
      if (state.phase === 'playing' && pl?.seen && privateHandsBySeat[pl.seatIndex]) {
        unicastHandToSeat(pl.seatIndex);
      }
      return;
    }

    const player = getSeatPlayer(fromSeat);
    if (!player) return;

    if (act === 'ready' && state.phase === 'lobby') {
      player.ready = Boolean(pkt.v);
      commitHostState();
      return;
    }
    if (act === 'start_match' || act === 'play_again') { if (fromSeat === mySeat) hostStartCountdown(); return; }
    if (act === 'back_lobby') { if (fromSeat === mySeat) hostBackToLobby(); return; }
    if (act === 'next_round' && state.phase === 'round_result') { if (fromSeat === mySeat) hostAdvanceAfterRoundResult(); return; }
    if (pkt.m !== undefined && pkt.m !== state.matchId) return;
    if (act === 'draw' && state.phase === 'ante_draw') { hostDrawAnteCardFor(fromSeat, false); return; }
    if (act === 'ante' && state.phase === 'ante_pick') {
      if (fromSeat === state.antePickerSeat && typeof pkt.v === 'number' && Number.isInteger(pkt.v) && ALLOWED_ANTES.includes(pkt.v)) {
        hostLockAnteAndStart(pkt.v, false);
      }
      return;
    }
    if (state.phase !== 'playing' || (pkt.r !== undefined && pkt.r !== state.round) || !isActiveInRound(player)) return;

    if (act === 'see') {
      if (player.seen || !privateHandsBySeat[fromSeat]) return;
      player.seen = true;
      addLogCode('see', fromSeat);
      unicastHandToSeat(fromSeat);
      commitHostState();
      return;
    }
    if (state.currentTurnSeat !== fromSeat || !isActionable(player)) return;
    if (act === 'fold') { hostExecuteFold(fromSeat, false); return; }

    if (act === 'call') {
      if (state.allInChallenge) {
        if (state.allInChallenge.targetSeat !== fromSeat) return;
        const init = state.players[state.allInChallenge.initiatorSeat];
        const putAmt = Math.max(0, state.allInChallenge.putAmount | 0);
        const putB = Math.min(player.chips, putAmt);
        player.chips -= putB; player.roundContrib += putB; state.pot += putB;
        if (player.chips === 0) player.allIn = true;
        const excess = Math.max(0, putAmt - putB);
        if (excess > 0 && init) {
          const refund = Math.min(excess, state.pot, init.roundContrib);
          init.chips += refund; init.roundContrib -= refund; state.pot -= refund;
          addLogCode('ai_rf', init.seatIndex, -1, refund);
        }
        state.allInChallenge = null;
        addLogCode('ai_ac', fromSeat, -1, putB);
        spawnChipBurst(0.5, 0.5, '#f0b86e', 12);
        hostRunShowdown('allin_showdown');
        return;
      }
      const cost = player.seen ? state.unitBet * 2 : state.unitBet;
      if (player.chips < cost) return;
      player.chips -= cost; player.roundContrib += cost; state.pot += cost;
      if (player.chips === 0) player.allIn = true;
      addLogCode('call', fromSeat, -1, cost, player.seen ? 1 : 0);
      spawnChipBurst(0.5, 0.5, '#f0b86e', 5);
      hostAdvanceTurn(fromSeat);
      return;
    }

    if (act === 'raise' && !state.allInChallenge) {
      const nextUnit = pkt.v;
      if (typeof nextUnit !== 'number' || !Number.isInteger(nextUnit) || nextUnit <= state.unitBet || nextUnit > Math.min(state.unitBet * 3, state.maxUnitBet)) return;
      const rCost = nextUnit * (player.seen ? 2 : 1);
      if (player.chips < rCost) return;
      player.chips -= rCost; player.roundContrib += rCost; state.pot += rCost; state.unitBet = nextUnit;
      if (player.chips === 0) player.allIn = true;
      addLogCode('raise', fromSeat, -1, nextUnit, rCost);
      spawnChipBurst(0.5, 0.5, '#ffd89b', 8);
      hostAdvanceTurn(fromSeat);
      return;
    }

    if (act === 'cmp' && !state.allInChallenge) {
      const targetSeat = typeof pkt.tg === 'number' && Number.isInteger(pkt.tg) ? pkt.tg : -1;
      const target = targetSeat >= 0 && targetSeat !== fromSeat ? state.players[targetSeat] : null;
      if (!isActiveInRound(target) || !privateHandsBySeat[fromSeat] || !privateHandsBySeat[targetSeat]) return;
      const cCost = Math.min(player.chips, player.seen ? state.unitBet * 2 : state.unitBet);
      player.chips -= cCost; player.roundContrib += cCost; state.pot += cCost;
      if (player.chips === 0) player.allIn = true;
      const cmp = compareHands(privateHandsBySeat[fromSeat], privateHandsBySeat[targetSeat]);
      const winnerSeat = cmp > 0 ? fromSeat : targetSeat;
      const loserSeat = cmp > 0 ? targetSeat : fromSeat;
      state.players[loserSeat].eliminated = true;
      state.players[fromSeat].seen = true;
      state.players[targetSeat].seen = true;
      comparedSeatsInRound[fromSeat] = true;
      comparedSeatsInRound[targetSeat] = true;
      compareSeq += 1;
      state.lastCompare = { id: compareSeq, initiatorSeat: fromSeat, targetSeat, winnerSeat, loserSeat, atMs: nowMs() };
      const cA = cloneCards(privateHandsBySeat[fromSeat]);
      const cB = cloneCards(privateHandsBySeat[targetSeat]);
      const revealPkt = {
        t: 'mj_cmp',
        m: state.matchId | 0,
        r: state.round | 0,
        h: state.handSeq | 0,
        d: compareSeq,
        i: fromSeat | 0,
        tg: targetSeat | 0,
        w: winnerSeat | 0,
        l: loserSeat | 0,
        ca: cA.map(cardToId),
        cb: cB.map(cardToId),
        ra: evaluateHand(cA).handRank,
        rb: evaluateHand(cB).handRank
      };
      if (winnerSeat === mySeat && privateHandsBySeat[mySeat]) {
        myPrivateHand = cloneCards(privateHandsBySeat[mySeat]);
        myPrivateHandKey = getHandKey();
      }
      if (fromSeat === mySeat || targetSeat === mySeat) applyCompareReveal(revealPkt);
      if (fromSeat !== mySeat) void safeSend(revealPkt, getUidForSeat(fromSeat) || undefined);
      if (targetSeat !== mySeat) void safeSend(revealPkt, getUidForSeat(targetSeat) || undefined);
      addLogCode('cmp', fromSeat, targetSeat, winnerSeat);
      spawnChipBurst(0.5, 0.5, '#d94a4a', 10);
      if (getActivePlayers().length === 1) hostFinishRound('last_standing');
      else if (getActionablePlayers().length <= 1) hostRunShowdown('showdown');
      else hostAdvanceTurn(fromSeat);
      return;
    }

    if (act === 'allin' && !state.allInChallenge) {
      const activeNow = getActivePlayers();
      const isHeadsUp = activeNow.length === 2;
      if (!isHeadsUp && player.chips >= (player.seen ? state.unitBet * 2 : state.unitBet)) return;
      const putA = player.chips;
      player.chips = 0; player.roundContrib += putA; state.pot += putA; player.allIn = true;
      if (isHeadsUp) {
        const other = activeNow[0].seatIndex === fromSeat ? activeNow[1] : activeNow[0];
        if (other && other.chips > 0 && !other.allIn) {
          state.allInChallenge = { initiatorSeat: fromSeat, targetSeat: other.seatIndex, putAmount: putA };
          addLogCode('ai_ch', fromSeat, -1, putA);
          spawnChipBurst(0.5, 0.5, '#d94a4a', 14);
          state.currentTurnSeat = other.seatIndex; state.turnEndAtMs = nowMs() + TURN_MS;
          commitHostState();
          return;
        }
        addLogCode('ai_sd', fromSeat, -1, putA);
        hostRunShowdown('allin_showdown');
        return;
      }
      addLogCode('ai_sh', fromSeat, -1, putA);
      spawnChipBurst(0.5, 0.5, '#f0b86e', 10);
      if (getActionablePlayers().length <= 1) hostRunShowdown('showdown');
      else hostAdvanceTurn(fromSeat);
    }
  }

  function applyCompareReveal(pkt) {
    if (!pkt || pkt.m !== state.matchId || pkt.r !== state.round) return;
    if (pkt.h !== undefined && pkt.h !== state.handSeq) return;
    const mySeat = getMySeat();
    if (pkt.i !== mySeat && pkt.tg !== mySeat) return;
    const key = getHandKey();
    if (compareRevealsKey !== key) { compareReveals = {}; compareRevealsKey = key; }
    if (Array.isArray(pkt.ca) && pkt.ca.length === 3) compareReveals[pkt.i] = pkt.ca.map(idToCard);
    if (Array.isArray(pkt.cb) && pkt.cb.length === 3) compareReveals[pkt.tg] = pkt.cb.map(idToCard);
    if (compareReveals[mySeat] && compareReveals[mySeat].length === 3) {
      myPrivateHand = cloneCards(compareReveals[mySeat]);
      myPrivateHandKey = key;
    }
    const wRank = pkt.w === pkt.i ? pkt.ra : pkt.rb;
    const lRank = pkt.l === pkt.i ? pkt.ra : pkt.rb;
    const wType = HAND_TYPE_NAMES[wRank] ? `（${HAND_TYPE_NAMES[wRank]}）` : '';
    const lType = HAND_TYPE_NAMES[lRank] ? `（${HAND_TYPE_NAMES[lRank]}）` : '';
    showCompareBanner(`比牌结果：${displayNameBySeat(pkt.w)}${wType} 胜 ${displayNameBySeat(pkt.l)}${lType}`, 3200);
    requestRender();
  }

  // 10. Official visit.coop Wire & Room Event Handlers
  function resolveIncomingSenderSeat(pkt, fromUid) {
    if (fromUid) {
      const byUid = getPlayerByUid(fromUid);
      if (byUid) return byUid.seatIndex | 0;
    }
    const mySeat = getMySeat();
    if (typeof pkt.uh === 'number' && pkt.uh > 0) {
      for (const p of Object.values(state.players)) {
        if (p && p.uh === pkt.uh && p.seatIndex !== mySeat) return p.seatIndex | 0;
      }
    }
    if (typeof pkt.s === 'number' && Number.isInteger(pkt.s) && pkt.s !== mySeat && state.players[pkt.s]) {
      return pkt.s;
    }
    // 2-player fallback (dev-sandbox omits meta.fromUid)
    const others = getSeatSortedPlayers((p) => p.seatIndex !== mySeat);
    return others.length === 1 ? others[0].seatIndex : -1;
  }

  function onIncomingMsg(rawMsg, meta) {
    if (!rawMsg || typeof rawMsg !== 'object' || !rawRoom) return;
    // Official v5.2.8 visit.coop delivers (payload, meta); defensively unwrap { payload, fromUid } if ever wrapped
    const pkt = (typeof rawMsg.t === 'string') ? rawMsg : (rawMsg.payload && typeof rawMsg.payload === 'object' ? rawMsg.payload : null);
    if (!pkt || typeof pkt.t !== 'string') return;
    const fromUid = (meta && typeof meta.fromUid === 'string' && meta.fromUid)
      || (typeof rawMsg.fromUid === 'string' && rawMsg.fromUid)
      || '';

    if (pkt.t === 'mj_snap') {
      if (isHost()) return;
      if (fromUid && hostUid && fromUid !== hostUid) return;
      if (typeof pkt.v !== 'number') return;
      const incomingSid = pkt.sid | 0;
      const incomingEp = Math.max(0, Number(pkt.ep) || 0);
      let isNewSession = false;
      if (hasRevokedSession) {
        if (!incomingSid || incomingSid === revokedSessionId || incomingEp < revokedSessionEpoch) return;
        isNewSession = true;
        hasRevokedSession = false;
        revokedSessionId = 0;
        hostAborted = false;
        lastShownCompareId = 0;
        clearLocalPrivateRoundData();
      } else if (incomingSid && state.sessionId && incomingSid !== state.sessionId) {
        if (incomingEp < state.sessionEpoch) return;
        isNewSession = true;
        hostAborted = false;
        lastShownCompareId = 0;
        clearLocalPrivateRoundData();
      } else if (incomingSid && !state.sessionId) {
        isNewSession = true;
        hostAborted = false;
        lastShownCompareId = 0;
      } else if (pkt.v < state.stateVersion) {
        return;
      }

      const now = nowMs();
      const prevKey = getHandKey(), prevPhase = state.phase;
      const dl = Math.max(0, Number(pkt.dl) || 0);
      const rl = Math.max(0, Number(pkt.rl) || 0);

      const normalizedPlayers = {};
      if (Array.isArray(pkt.pl)) {
        for (const raw of pkt.pl) {
          if (!raw || typeof raw !== 'object') continue;
          const s = raw.s | 0;
          const uh = Number(raw.uh) || 0;
          const mem = roomMembers.find((m) => m.uh === uh) || profileByHash.get(uh) || null;
          const prev = state.players[s];
          const np = {
            seatIndex: s,
            uid: mem?.uid || prev?.uid || '',
            uh,
            nick: mem?.nick || prev?.nick || `猫友${s + 1}`,
            breed: mem?.breed || prev?.breed || 'black',
            avatarDataUrl: mem?.avatarDataUrl || prev?.avatarDataUrl || '',
            ready: Boolean(raw.rd),
            chips: Math.max(0, raw.ch | 0),
            wins: Math.max(0, raw.wn | 0),
            spectator: Boolean(raw.sp),
            joinedMidMatch: Boolean(raw.jm),
            inRound: Boolean(raw.ir),
            folded: Boolean(raw.fl),
            eliminated: Boolean(raw.el),
            seen: Boolean(raw.sn),
            allIn: Boolean(raw.ai),
            roundContrib: Math.max(0, raw.rc | 0)
          };
          if (raw.dc) np.dc = true;
          normalizedPlayers[s] = np;
        }
      }

      const revealedHands = {};
      if (Array.isArray(pkt.rh)) {
        for (const item of pkt.rh) {
          if (Array.isArray(item) && item.length === 4) {
            revealedHands[item[0] | 0] = [idToCard(item[1]), idToCard(item[2]), idToCard(item[3])];
          }
        }
      }

      let anteDraw = null;
      if (pkt.ad && typeof pkt.ad === 'object') {
        const drawn = {};
        if (Array.isArray(pkt.ad.dr)) {
          for (const pair of pkt.ad.dr) {
            if (Array.isArray(pair) && pair.length === 2) drawn[pair[0] | 0] = idToCard(pair[1]);
          }
        }
        anteDraw = {
          tieRound: pkt.ad.tr | 0,
          candidates: Array.isArray(pkt.ad.ca) ? pkt.ad.ca.slice() : [],
          drawn,
          winners: Array.isArray(pkt.ad.w) ? pkt.ad.w.slice() : [],
          resolveAtMs: rl > 0 ? now + rl : 0
        };
      }

      let roundSummary = null;
      if (pkt.rs && typeof pkt.rs === 'object') {
        const shares = {}, deltas = {}, handRanks = {};
        for (const pair of (pkt.rs.sh || [])) if (Array.isArray(pair)) shares[pair[0] | 0] = pair[1] | 0;
        for (const pair of (pkt.rs.dt || [])) if (Array.isArray(pair)) deltas[pair[0] | 0] = pair[1] | 0;
        for (const pair of (pkt.rs.ht || [])) if (Array.isArray(pair)) handRanks[pair[0] | 0] = pair[1] | 0;
        roundSummary = {
          reason: String(pkt.rs.re || 'showdown'),
          pot: pkt.rs.pt | 0,
          winnerSeats: Array.isArray(pkt.rs.w) ? pkt.rs.w.slice() : [],
          shares, deltas, handRanks
        };
      }

      const lastCompare = pkt.lc && typeof pkt.lc === 'object'
        ? {
            id: pkt.lc.id | 0,
            initiatorSeat: pkt.lc.i | 0,
            targetSeat: pkt.lc.tg | 0,
            winnerSeat: pkt.lc.w | 0,
            loserSeat: pkt.lc.l | 0,
            atMs: (state.lastCompare && state.lastCompare.id === (pkt.lc.id | 0)) ? state.lastCompare.atMs : now
          }
        : null;

      Object.assign(state, {
        sessionId: incomingSid,
        sessionEpoch: incomingEp,
        stateVersion: pkt.v | 0,
        matchId: pkt.m | 0,
        handSeq: pkt.h | 0,
        phase: String(pkt.ph || 'lobby'),
        round: pkt.r | 0,
        maxRounds: pkt.mr || MAX_ROUNDS,
        ante: pkt.an | 0,
        unitBet: pkt.ub | 0,
        maxUnitBet: pkt.mb | 0,
        pot: Math.max(0, pkt.pt | 0),
        cycle: pkt.cy | 0,
        maxCycles: pkt.mc || MAX_CYCLES,
        actedInCycle: Array.isArray(pkt.ac) ? pkt.ac.slice() : [],
        antePickerSeat: typeof pkt.ap === 'number' ? pkt.ap : -1,
        currentTurnSeat: typeof pkt.ct === 'number' ? pkt.ct : -1,
        startAtMs: pkt.ph === 'countdown' ? now + dl : 0,
        phaseEndAtMs: (pkt.ph === 'countdown' || pkt.ph === 'ante_draw' || pkt.ph === 'ante_pick' || pkt.ph === 'round_result') ? now + dl : 0,
        turnEndAtMs: (pkt.ph === 'playing' && dl > 0) ? now + dl : 0,
        allInChallenge: pkt.al ? { initiatorSeat: pkt.al.i | 0, targetSeat: pkt.al.tg | 0, putAmount: pkt.al.a | 0 } : null,
        anteDraw,
        players: normalizedPlayers,
        revealedHands,
        lastCompare,
        roundSummary,
        logs: Array.isArray(pkt.lg) ? pkt.lg.slice(-MAX_LOGS) : []
      });

      if (isNewSession || state.phase !== 'playing' || getHandKey() !== prevKey) clearLocalPrivateRoundData();
      if (prevPhase !== 'playing' && state.phase === 'playing') spawnChipBurst(0.5, 0.5, '#f0b86e', 8);
      render();
      return;
    }

    if (pkt.t === 'mj_hand') {
      if (hasRevokedSession || hostAborted) return;
      if (fromUid && hostUid && fromUid !== hostUid) return;
      if (pkt.m !== state.matchId || pkt.r !== state.round) return;
      if (pkt.h !== undefined && pkt.h !== state.handSeq) return;
      const mySeat = getMySeat();
      if (pkt.s !== mySeat || !Array.isArray(pkt.c) || pkt.c.length !== 3) return;
      myPrivateHand = pkt.c.map(idToCard);
      myPrivateHandKey = getHandKey();
      safePetSfx('click');
      render();
      return;
    }

    if (pkt.t === 'mj_cmp') {
      if (hasRevokedSession || hostAborted) return;
      if (fromUid && hostUid && fromUid !== hostUid) return;
      applyCompareReveal(pkt);
      return;
    }

    if (pkt.t === 'mj_act' && isHost()) {
      const senderSeat = resolveIncomingSenderSeat(pkt, fromUid);
      handleAuthoritativeIntent(senderSeat, pkt, fromUid);
    }
  }

  function onRoomChanged(nextRoom) {
    const prevRoomId = (rawRoom && (rawRoom.roomId || rawRoom.roomCode)) || '';
    const prevHostUid = hostUid;
    const prevMemberHashes = new Set(roomMembers.map((m) => m.uh));
    const hadRoom = Boolean(rawRoom);

    refreshRoomIdentity(nextRoom);
    const nextRoomId = (rawRoom && (rawRoom.roomId || rawRoom.roomCode)) || '';
    const switched = !rawRoom || !hadRoom || (prevRoomId && nextRoomId && prevRoomId !== nextRoomId);

    if (rawRoom) {
      matching = false;
    } else {
      waitingInvite = false;
      setHidden(dom.inviteBanner, true);
    }

    if (switched) {
      hostAborted = false;
      hasRevokedSession = false;
      revokedSessionId = 0;
      revokedSessionEpoch = 0;
      lastShownCompareId = 0;
      state = createEmptyState();
      privateHandsBySeat = {}; comparedSeatsInRound = {}; anteDrawDeck = [];
      clearLocalPrivateRoundData();
      if (!rawRoom) { render(); return; }
      syncPlayersMetaFromMembers(true);
      if (isHost()) {
        ensureHostSessionInitialized(true);
      } else {
        sendIntent('sync');
      }
      render();
      return;
    }

    // Same room: detect member joins, leaves, and host migration!
    const nextMemberHashes = new Set(roomMembers.map((m) => m.uh));
    const departedSeats = [];
    for (const p of Object.values(state.players)) {
      if (p && !p.dc && !nextMemberHashes.has(p.uh)) departedSeats.push(p.seatIndex | 0);
    }
    const joinedNew = roomMembers.some((m) => !prevMemberHashes.has(m.uh));
    const hostChanged = Boolean(prevHostUid && hostUid && prevHostUid !== hostUid);

    if (hostChanged && isHost()) {
      showToast('原房主已离开，你已顺位接管房主', 3200);
      if (hasRevokedSession || hostAborted || state.phase === 'aborted') {
        const nextEpoch = Math.max((state.sessionEpoch || 0) + 1, revokedSessionEpoch + 1, nowMs());
        hasRevokedSession = false;
        revokedSessionId = 0;
        revokedSessionEpoch = 0;
        hostAborted = false;
        lastShownCompareId = 0;
        state.sessionId = createSessionIdNum();
        state.sessionEpoch = nextEpoch;
        syncPlayersMetaFromMembers(true);
        hostBackToLobby();
        return;
      }
      for (const ds of departedSeats) {
        if (state.phase === 'lobby') delete state.players[ds];
        else if (state.players[ds]) { state.players[ds].dc = true; state.players[ds].folded = true; }
      }
      syncPlayersMetaFromMembers(false);
      if (state.phase === 'playing') {
        refundVoidedRoundAndRedeal();
      } else {
        const v = state.stateVersion;
        for (const ds of departedSeats) handlePlayerLeaveOrDisconnect(ds, false);
        if (state.stateVersion === v) commitHostState();
      }
      return;
    }

    if (isHost()) {
      const v = state.stateVersion;
      for (const ds of departedSeats) handlePlayerLeaveOrDisconnect(ds, false);
      syncPlayersMetaFromMembers(true);
      if (state.stateVersion === v && (departedSeats.length > 0 || joinedNew)) {
        commitHostState();
      } else {
        render();
      }
    } else {
      syncPlayersMetaFromMembers(state.phase === 'lobby');
      if (hostChanged) sendIntent('sync');
      render();
    }
  }

  function onPeerExit(ev) {
    if (!rawRoom) return;
    const fromUid = (ev && typeof ev.fromUid === 'string' && ev.fromUid) || '';
    if (isHost()) {
      let targetSeat = -1;
      if (fromUid) {
        const pl = getPlayerByUid(fromUid);
        if (pl) targetSeat = pl.seatIndex | 0;
      } else {
        // 2-player fallback when exit event omits fromUid
        const mySeat = getMySeat();
        const others = getSeatSortedPlayers((p) => p.seatIndex !== mySeat && !p.dc);
        if (others.length === 1) targetSeat = others[0].seatIndex;
      }
      if (targetSeat >= 0) {
        const v = state.stateVersion;
        handlePlayerLeaveOrDisconnect(targetSeat, true);
        if (state.stateVersion === v) commitHostState();
      }
      return;
    }
    const hostExited = !fromUid || fromUid === hostUid;
    if (hostExited && ['countdown', 'ante_draw', 'ante_pick', 'playing', 'round_result'].includes(state.phase)) {
      hasRevokedSession = true;
      revokedSessionId = state.sessionId | 0;
      revokedSessionEpoch = Math.max(revokedSessionEpoch, Number(state.sessionEpoch) || 0);
      hostAborted = true;
      state.phase = 'aborted';
      state.turnEndAtMs = 0;
      state.phaseEndAtMs = 0;
      state.startAtMs = 0;
      state.currentTurnSeat = -1;
      state.allInChallenge = null;
      clearLocalPrivateRoundData();
      render();
    }
  }

  // 11. Clocks & Timers
  let tickIntervalId = null;
  function tickLoop() {
    if (!rawRoom) return;
    const now = nowMs();
    if (isHost()) {
      if (state.phase === 'countdown' && now >= state.startAtMs) {
        hostEnterAnteDraw(getSeatSortedPlayers(isMatchPlayer).map((p) => p.seatIndex | 0), 1);
        return;
      }
      if (state.phase === 'ante_draw' && state.anteDraw) {
        if (state.anteDraw.resolveAtMs > 0 && now >= state.anteDraw.resolveAtMs) {
          if (state.anteDraw.winners.length === 1) hostEnterAntePick(state.anteDraw.winners[0]);
          else hostEnterAnteDraw(state.anteDraw.winners.slice(), (state.anteDraw.tieRound | 0) + 1);
          return;
        }
        if (state.anteDraw.resolveAtMs === 0 && now >= state.phaseEndAtMs) {
          let drew = false;
          for (const cs of state.anteDraw.candidates) if (!state.anteDraw.drawn[cs]) { hostDrawAnteCardFor(cs, true); drew = true; }
          if (drew && state.phase === 'ante_draw' && state.anteDraw?.resolveAtMs === 0) hostFinalizeCurrentAnteDraw();
          return;
        }
      } else if (state.phase === 'ante_pick' && now >= state.phaseEndAtMs) { hostLockAnteAndStart(10, true); return; }
      else if (state.phase === 'playing' && state.currentTurnSeat >= 0 && state.turnEndAtMs > 0 && now >= state.turnEndAtMs) { hostExecuteFold(state.currentTurnSeat, true); return; }
      else if (state.phase === 'round_result' && state.phaseEndAtMs > 0 && now >= state.phaseEndAtMs) { hostAdvanceAfterRoundResult(); return; }
    }
    if (['countdown', 'ante_draw', 'ante_pick', 'playing', 'round_result'].includes(state.phase)) { updateTimersUI(now); requestRender(); }
  }

  function updateTimersUI(now) {
    const mySeat = getMySeat();
    if (state.phase === 'ante_pick' && dom.antePickTimerFill) {
      const left = Math.max(0, state.phaseEndAtMs - now);
      dom.antePickTimerFill.style.width = `${Math.min(100, (left / ANTE_PICK_MS) * 100).toFixed(1)}%`;
      dom.antePickTimerFill.classList?.[left <= 5000 ? 'add' : 'remove']('is-urgent');
      if (dom.antePickDesc) dom.antePickDesc.textContent = `${state.antePickerSeat === mySeat ? '你赢得了定注权' : displayNameBySeat(state.antePickerSeat) + ' 正在选择底注'} · 剩余 ${Math.ceil(left / 1000)} 秒（超时默认 10）`;
    }
    if (state.phase === 'round_result' && dom.rrCountdown) {
      const isFinal = state.round >= state.maxRounds || getEligiblePlayers().length < 2;
      dom.rrCountdown.textContent = `${Math.max(0, Math.ceil((state.phaseEndAtMs - now) / 1000))} 秒后${isFinal ? '进入总结算' : '自动下一局'}`;
    }
    if (state.phase === 'countdown' && dom.turnStatusText) dom.turnStatusText.textContent = `全员同步开局倒计时：${Math.max(0, Math.ceil((state.startAtMs - now) / 1000))} 秒…`;
    if (state.phase === 'playing' && dom.turnTimerFill && dom.turnTimerSec) {
      const left = Math.max(0, state.turnEndAtMs - now);
      dom.turnTimerFill.style.width = `${Math.min(100, (left / TURN_MS) * 100).toFixed(1)}%`;
      dom.turnTimerFill.classList?.[left <= 5000 ? 'add' : 'remove']('is-urgent');
      dom.turnTimerSec.textContent = `${Math.ceil(left / 1000)}s`;
    }
    if (state.phase === 'ante_draw' && dom.turnStatusText && state.anteDraw) {
      const ad = state.anteDraw;
      if (ad.resolveAtMs > 0) dom.turnStatusText.textContent = ad.winners.length === 1 ? `定注权归属：${displayNameBySeat(ad.winners[0])}` : '最高点平局，即将为平局玩家重新抽牌…';
      else dom.turnStatusText.textContent = `${ad.candidates.includes(mySeat) && !ad.drawn[mySeat] ? '请抽牌定注' : '等待抽牌'}（第${ad.tieRound}轮 · ${Math.max(0, Math.ceil((state.phaseEndAtMs - now) / 1000))}s）`;
    }
  }

  // 12. DOM Rendering & Action Controls
  const getMatchRanking = () => getSeatSortedPlayers((p) => !p.joinedMidMatch)
    .sort((a, b) => (b.chips - a.chips) || (b.wins - a.wins) || ((a.seatIndex | 0) - (b.seatIndex | 0)));

  function checkPostStateEffects() {
    const mySeat = getMySeat();
    if (state.lastCompare && state.lastCompare.id > lastShownCompareId) {
      lastShownCompareId = state.lastCompare.id;
      const lc = state.lastCompare;
      if (lc.initiatorSeat !== mySeat && lc.targetSeat !== mySeat) {
        showCompareBanner(`${displayNameBySeat(lc.initiatorSeat)} 与 ${displayNameBySeat(lc.targetSeat)} 比牌，${displayNameBySeat(lc.winnerSeat)} 胜`, 2400);
      }
    }
    if (state.phase === 'round_result' && state.roundSummary) {
      const rk = `${state.sessionId}:${state.matchId}:${state.round}`;
      if (lastRecordedRoundKey !== rk) {
        lastRecordedRoundKey = rk;
        if (state.roundSummary.winnerSeats.includes(mySeat)) { stats.roundsWon += 1; saveStats(); safePetReact('cheer', 2000); safePetSfx('chime'); }
        else if (state.players[mySeat]?.inRound) { safePetReact('curious', 1500); safePetSfx('notice'); }
      }
    }
    const mk = `${state.sessionId}:${state.matchId}`;
    if (state.phase === 'match_result' && state.matchId > 0 && recordedMatchResultKey !== mk) {
      recordedMatchResultKey = mk;
      const me = state.players[mySeat], ranked = getMatchRanking();
      if (me && !me.joinedMidMatch) {
        stats.matches += 1; if (me.chips > stats.bestChips) stats.bestChips = me.chips;
        if (ranked[0]?.seatIndex === mySeat) { stats.wins += 1; safePetReact('cheer', 2800); safePetSfx('meow'); }
        else safePetReact('happy', 1800);
        saveStats();
      }
    }
  }

  function renderSubPanel() {
    if (!dom.subPanel || !dom.subPanelOptions || !dom.subPanelLabel) return;
    const setSubHidden = (hide) => {
      const wasHidden = Boolean(dom.subPanel.classList?.contains?.('hidden'));
      setHidden(dom.subPanel, hide);
      if (wasHidden !== Boolean(hide)) resizeCanvas();
    };
    const mySeat = getMySeat();
    const me = state.players[mySeat];
    if (state.phase !== 'playing' || !subPanelMode || !me || state.currentTurnSeat !== mySeat || !isActionable(me) || state.allInChallenge) {
      subPanelMode = null; setSubHidden(true); return;
    }
    clearEl(dom.subPanelOptions);
    if (subPanelMode === 'raise') {
      const targets = getLegalRaiseTargets(state.unitBet, state.maxUnitBet, me.chips, me.seen);
      if (!targets.length) { subPanelMode = null; setSubHidden(true); return; }
      dom.subPanelLabel.textContent = `选择加注单注（${me.seen ? '看牌 2×' : '闷牌 1×'}）：`;
      for (const tUnit of targets) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'mj-btn mj-btn-sm btn-gold';
        btn.textContent = `加至 ${tUnit}（付${tUnit * (me.seen ? 2 : 1)}）`;
        btn.addEventListener('click', () => {
          if (!debounceOk()) return;
          subPanelMode = null; sendIntent('raise', { m: state.matchId, r: state.round, v: tUnit }); renderSubPanel();
        });
        dom.subPanelOptions.appendChild(btn);
      }
      setSubHidden(false);
      return;
    }
    const opps = getActivePlayers().filter((p) => p.seatIndex !== mySeat);
    if (!opps.length) { subPanelMode = null; setSubHidden(true); return; }
    dom.subPanelLabel.textContent = `选择比牌对象（支付 ${Math.min(me.chips, me.seen ? state.unitBet * 2 : state.unitBet)}，平局后开者胜）：`;
    for (const opp of opps) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mj-btn mj-btn-sm btn-primary';
      btn.textContent = displayNameBySeat(opp.seatIndex) + (opp.allIn ? '（全押）' : '');
      btn.addEventListener('click', () => {
        if (!debounceOk()) return;
        subPanelMode = null; sendIntent('cmp', { m: state.matchId, r: state.round, tg: opp.seatIndex }); renderSubPanel();
      });
      dom.subPanelOptions.appendChild(btn);
    }
    setSubHidden(false);
  }

  function renderDock() {
    const blocked = !rawRoom;
    const mySeat = getMySeat();
    const me = state.players[mySeat], phase = state.phase;
    const hidePlayBtns = (h) => [dom.btnSee, dom.btnCall, dom.btnRaise, dom.btnCompare, dom.btnAllIn, dom.btnFold].forEach((b) => setHidden(b, h));
    setHidden(dom.turnTimerWrap, !(phase === 'playing' && state.currentTurnSeat >= 0));
    if (blocked) {
      if (dom.turnStatusText) dom.turnStatusText.textContent = matching ? '正在匹配 2–4 猫牌友…' : '等待加入串门房间';
      if (dom.turnTimerSec) dom.turnTimerSec.textContent = '--';
      setHidden(dom.btnDrawCard, true); hidePlayBtns(true); setHidden(dom.subPanel, true); return;
    }
    if (phase === 'ante_draw') {
      hidePlayBtns(true); setHidden(dom.subPanel, true); setHidden(dom.btnDrawCard, false);
      const ad = state.anteDraw;
      if (dom.btnDrawCard) {
        dom.btnDrawCard.disabled = !(ad && ad.resolveAtMs === 0 && ad.candidates.includes(mySeat) && !ad.drawn[mySeat]);
        dom.btnDrawCard.textContent = ad?.drawn?.[mySeat] ? `已抽 ${formatCardText(ad.drawn[mySeat])}` : '抽牌定注';
      }
      updateTimersUI(nowMs()); return;
    }
    setHidden(dom.btnDrawCard, true);
    if (phase !== 'playing') {
      const labels = {
        lobby: '大厅准备中', ante_pick: '定注阶段', round_result: '本局结算中',
        match_result: '总榜已出炉', aborted: '房主已关闭喵金花窗口，本局已中止'
      };
      if (dom.turnStatusText && labels[phase]) dom.turnStatusText.textContent = labels[phase];
      if (dom.turnTimerSec) dom.turnTimerSec.textContent = '--';
      hidePlayBtns(true); setHidden(dom.subPanel, true); updateTimersUI(nowMs()); return;
    }
    hidePlayBtns(false);
    const isMyTurn = Boolean(me && state.currentTurnSeat === mySeat && isActionable(me));
    const inCh = Boolean(state.allInChallenge), amTarget = Boolean(inCh && state.allInChallenge.targetSeat === mySeat);
    const active = getActivePlayers();
    if (dom.turnStatusText) {
      dom.turnStatusText.textContent = (!me || me.spectator) ? `观战席 · 当前回合：${displayNameBySeat(state.currentTurnSeat)}`
        : (me.folded ? '已弃牌 · 等待本局结算' : (me.eliminated ? '比牌出局 · 保留筹码下局继续'
        : (amTarget ? '全押火拼！请跟注接战或弃牌' : (isMyTurn ? `轮到你行动（${me.seen ? '已看牌 2×' : '闷牌 1×'}）` : `等待 ${displayNameBySeat(state.currentTurnSeat)} 行动`))));
    }
    const callCost = me ? (inCh ? Math.min(me.chips, state.allInChallenge.putAmount) : (me.seen ? state.unitBet * 2 : state.unitBet)) : 0;
    const isShort = Boolean(me && me.chips < (me.seen ? state.unitBet * 2 : state.unitBet));
    if (dom.btnSee) { dom.btnSee.disabled = !(me && isActiveInRound(me) && !me.seen); dom.btnSee.textContent = me?.seen ? '已看牌' : '看牌'; }
    if (dom.btnCall) { dom.btnCall.disabled = !(isMyTurn && (!inCh ? me.chips >= callCost : amTarget)); dom.btnCall.textContent = `${inCh && amTarget ? '接战' : '跟注'} ${callCost}`; }
    if (dom.btnRaise) { dom.btnRaise.disabled = !(isMyTurn && !inCh && getLegalRaiseTargets(state.unitBet, state.maxUnitBet, me.chips, me.seen).length > 0); }
    if (dom.btnCompare) { dom.btnCompare.disabled = !(isMyTurn && !inCh && active.length >= 2); dom.btnCompare.textContent = `比牌 ${me ? Math.min(me.chips, me.seen ? state.unitBet * 2 : state.unitBet) : 0}`; }
    if (dom.btnAllIn) { dom.btnAllIn.disabled = !(isMyTurn && !inCh && (active.length === 2 || isShort)); dom.btnAllIn.textContent = me ? `全押 ${me.chips}` : '全押'; }
    if (dom.btnFold) dom.btnFold.disabled = !isMyTurn;
    renderSubPanel(); updateTimersUI(nowMs());
  }

  function render() {
    checkPostStateEffects();
    const mySeat = getMySeat();
    dom.app?.setAttribute('data-phase', state.phase || 'lobby');
    if (dom.roomBadge) {
      if (!rawRoom) dom.roomBadge.textContent = matching ? '匹配中…' : '未入房';
      else {
        const codeTag = roomCode ? ` ${roomCode}` : '';
        dom.roomBadge.textContent = `${roomMembers.length}/${MAX_PLAYERS}猫${isHost() ? '·房主' : ''}${codeTag}`;
      }
    }
    if (dom.hudRound) dom.hudRound.textContent = `第 ${state.round || 0}/${state.maxRounds || MAX_ROUNDS} 局`;
    if (dom.hudAnte) dom.hudAnte.textContent = `底注 ${state.ante || '-'}`;
    if (dom.hudUnit) dom.hudUnit.textContent = `单注 ${state.unitBet || '-'}`;
    if (dom.hudCycle) dom.hudCycle.textContent = `圈 ${state.cycle || 0}/${state.maxCycles || MAX_CYCLES}`;
    if (dom.logList) {
      clearEl(dom.logList);
      const logs = Array.isArray(state.logs) ? state.logs : [];
      if (!logs.length) { const li = document.createElement('li'); li.textContent = '暂无牌桌记录'; dom.logList.appendChild(li); }
      else {
        for (let i = logs.length - 1; i >= 0; i--) {
          const text = formatLogEntry(logs[i]);
          if (text) { const li = document.createElement('li'); li.textContent = text; dom.logList.appendChild(li); }
        }
      }
    }
    setHidden(dom.logDrawer, !logOpen); setHidden(dom.rulesModal, !rulesOpen);

    let gated = false;
    if (!rawRoom) {
      gated = true; setHidden(dom.overlayGate, false); setHidden(dom.btnGateLobby, true); setHidden(dom.btnGateMatch, false);
      if (dom.gateIcon) dom.gateIcon.textContent = '\uD83D\uDC3E';
      if (dom.gateTitle) dom.gateTitle.textContent = matching ? '正在匹配牌友…' : '等待加入串门房间';
      if (dom.gateDesc) dom.gateDesc.textContent = '喵金花支持 2–4 猫同房联机，好友房与公开匹配房均可直接开局。';
      if (dom.gateHint) dom.gateHint.textContent = matching ? '匹配成功后将自动入座大厅，请稍候…' : '点击下方「匹配猫友」，或右键桌宠 → 串门拉 1–3 位好友入房。';
      if (dom.btnGateMatch) dom.btnGateMatch.textContent = matching ? '取消匹配' : '匹配猫友';
    } else if (state.phase === 'aborted') {
      gated = true; setHidden(dom.overlayGate, false); setHidden(dom.btnGateLobby, false); setHidden(dom.btnGateMatch, true);
      if (dom.gateIcon) dom.gateIcon.textContent = '\u26A0\uFE0F';
      if (dom.gateTitle) dom.gateTitle.textContent = '本局已中止';
      if (dom.gateDesc) dom.gateDesc.textContent = '房主已关闭游戏窗口（仍在房间内），等待房主重新打开即可自动重连，或先返回大厅。';
      if (dom.gateHint) dom.gateHint.textContent = '若房主离开房间，系统将自动顺位接管房主';
    } else {
      setHidden(dom.btnGateLobby, true);
      setHidden(dom.overlayGate, true);
    }

    setHidden(dom.overlayLobby, gated || state.phase !== 'lobby');
    setHidden(dom.overlayAntePick, gated || state.phase !== 'ante_pick');
    setHidden(dom.overlayRoundResult, gated || state.phase !== 'round_result');
    setHidden(dom.overlayMatchResult, gated || state.phase !== 'match_result');

    if (!gated && state.phase === 'lobby') {
      const cnt = roomMembers.length;
      const seated = getSeatSortedPlayers();
      const readyCnt = seated.filter((p) => p.ready).length;
      const allReady = cnt >= 2 && readyCnt === cnt;
      const codeStr = roomCode ? ` · 房码 ${roomCode}` : '';
      if (dom.lobbySubtitle) dom.lobbySubtitle.textContent = cnt < 2 ? `至少需要 2 只猫才能开局（当前 ${cnt}/${MAX_PLAYERS}）${codeStr}` : `房间 ${cnt}/${MAX_PLAYERS} 猫（已准备 ${readyCnt}/${cnt}）· 5 局定胜负${codeStr}`;
      if (dom.lobbyRoster) {
        clearEl(dom.lobbyRoster);
        for (const p of seated) {
          const li = document.createElement('li');
          const isHostSeat = p.uh === hostUidHash;
          const n = document.createElement('span'); n.textContent = `${isHostSeat ? '👑 ' : ''}${displayNameBySeat(p.seatIndex)}${p.seatIndex === mySeat ? '（我）' : ''}`;
          const tag = document.createElement('span'); tag.className = p.ready ? 'mj-pill badge-emerald' : 'mj-pill badge-muted'; tag.textContent = p.ready ? '已准备' : '未准备';
          li.appendChild(n); li.appendChild(tag); dom.lobbyRoster.appendChild(li);
        }
      }
      if (dom.lobbyStats) dom.lobbyStats.textContent = `战绩：总场 ${stats.matches} · 夺冠 ${stats.wins} · 赢局 ${stats.roundsWon} · 最高筹码 ${stats.bestChips}`;
      if (dom.btnReady) { dom.btnReady.textContent = state.players[mySeat]?.ready ? '取消准备' : '准备'; dom.btnReady.disabled = mySeat < 0; }
      if (dom.btnStart) {
        dom.btnStart.textContent = allReady ? '开始对局' : '直接开局';
        dom.btnStart.disabled = !isHost() || !hasPlayableRoom();
        setHidden(dom.btnStart, !isHost());
      }
      const canRecruit = Boolean(isHost() && KS.visit && typeof KS.visit.recruitRoom === 'function' && (cnt < MAX_PLAYERS || recruitOpen));
      setHidden(dom.btnRecruit, !canRecruit);
      if (dom.btnRecruit) dom.btnRecruit.textContent = recruitOpen ? '关闭招猫' : '公开招猫';
      if (dom.btnInvite) {
        dom.btnInvite.textContent = waitingInvite ? '取消邀请' : '邀请上桌';
        dom.btnInvite.disabled = !waitingInvite && (nowMs() - lastInviteAtMs < INVITE_COOLDOWN_MS);
      }
    } else if (!gated && state.phase === 'ante_pick') {
      const amPicker = state.antePickerSeat === mySeat;
      if (dom.antePickTitle) dom.antePickTitle.textContent = amPicker ? '请选择全场底注（5 局固定）' : `等待 ${displayNameBySeat(state.antePickerSeat)} 选择底注`;
      if (dom.antePickButtons) for (const b of dom.antePickButtons.querySelectorAll('[data-ante]')) b.disabled = !amPicker;
      updateTimersUI(nowMs());
    } else if (!gated && state.phase === 'round_result' && state.roundSummary) {
      const sum = state.roundSummary;
      const reasonMap = { last_standing: '其余玩家弃牌或出局，独赢底池', allin_showdown: '全押火拼开牌结算', cycle_cap: '达到 10 圈封顶，强制开牌结算' };
      if (dom.rrTitle) dom.rrTitle.textContent = `第 ${state.round}/${state.maxRounds} 局结算`;
      if (dom.rrReason) dom.rrReason.textContent = reasonMap[sum.reason] || '开牌比大小结算';
      if (dom.rrWinnerBanner) dom.rrWinnerBanner.textContent = `赢家：${sum.winnerSeats.map(displayNameBySeat).join('、')} · 底池 ${sum.pot}`;
      if (dom.rrList) {
        clearEl(dom.rrList);
        for (const p of getSeatSortedPlayers((pl) => pl.inRound)) {
          const s = p.seatIndex | 0;
          const li = document.createElement('li');
          const won = sum.winnerSeats.includes(s);
          if (won) li.className = 'is-winner'; else if (p.folded) li.className = 'is-folded';
          const left = document.createElement('div'); left.className = 'rr-player-info';
          left.textContent = `${displayNameBySeat(s)}${p.folded ? '（弃牌）' : (p.eliminated ? '（比牌出局）' : (won ? '（赢）' : ''))}`;
          const cardsBox = document.createElement('div'); cardsBox.className = 'mini-card-row';
          const rev = !p.folded && state.revealedHands?.[s];
          if (rev && rev.length === 3) {
            rev.forEach((c) => cardsBox.appendChild(makeMiniCard(c, false)));
            const rankNum = sum.handRanks?.[s] || evaluateHand(rev).handRank;
            if (HAND_TYPE_NAMES[rankNum]) { const tb = document.createElement('span'); tb.className = 'mj-pill badge-gold'; tb.textContent = HAND_TYPE_NAMES[rankNum]; cardsBox.appendChild(tb); }
          } else {
            for (let b = 0; b < 3; b++) cardsBox.appendChild(makeMiniCard(null, true));
            if (p.folded) { const fb = document.createElement('span'); fb.className = 'mj-pill badge-muted'; fb.textContent = '未亮牌'; cardsBox.appendChild(fb); }
          }
          const delta = typeof sum.deltas?.[s] === 'number' ? sum.deltas[s] : 0;
          const dEl = document.createElement('span'); dEl.className = delta > 0 ? 'delta-pos' : (delta < 0 ? 'delta-neg' : 'delta-zero'); dEl.textContent = `${delta >= 0 ? '+' : ''}${delta}`;
          li.appendChild(left); li.appendChild(cardsBox); li.appendChild(dEl); dom.rrList.appendChild(li);
        }
      }
      if (dom.btnNextRound) { setHidden(dom.btnNextRound, !isHost()); dom.btnNextRound.textContent = state.round >= state.maxRounds || getEligiblePlayers().length < 2 ? '查看总榜' : '下一局'; }
      updateTimersUI(nowMs());
    } else if (!gated && state.phase === 'match_result') {
      const ranked = getMatchRanking();
      if (dom.mrTitle) dom.mrTitle.textContent = '本场排行榜（5 局结算）';
      if (dom.mrSubtitle) dom.mrSubtitle.textContent = ranked.length ? `冠军：${displayNameBySeat(ranked[0].seatIndex)}（${ranked[0].chips} 筹码）` : '本场已结束';
      if (dom.mrPodium) {
        clearEl(dom.mrPodium);
        ['podium-gold', 'podium-silver', 'podium-bronze'].slice(0, ranked.length).forEach((cls, i) => {
          const rp = ranked[i], card = document.createElement('div'); card.className = `podium-card ${cls}`;
          card.appendChild(makeTrophySvg(i));
          const n = document.createElement('div'); n.className = 'podium-name'; n.textContent = displayNameBySeat(rp.seatIndex);
          const ch = document.createElement('div'); ch.className = 'podium-chips'; ch.textContent = `${rp.chips} 筹码 · ${rp.wins}胜`;
          card.appendChild(n); card.appendChild(ch); dom.mrPodium.appendChild(card);
        });
      }
      if (dom.mrList) {
        clearEl(dom.mrList);
        ranked.forEach((p, i) => {
          const li = document.createElement('li');
          const r = document.createElement('span'); r.textContent = `#${i + 1} ${displayNameBySeat(p.seatIndex)}${p.seatIndex === mySeat ? '（我）' : ''}`;
          const sc = document.createElement('span'); sc.textContent = `${p.chips} 筹码 · ${p.wins} 胜`;
          li.appendChild(r); li.appendChild(sc); dom.mrList.appendChild(li);
        });
      }
      setHidden(dom.btnPlayAgain, !isHost()); setHidden(dom.btnBackLobby, !isHost()); setHidden(dom.mrGuestWait, isHost());
    }
    renderDock();
    requestRender();
  }

  // 13. Single Canvas 2D Cat-Cafe Poker Table (DPR <= 2, 24-slot particle pool, real avatar + vector fallback)
  const ctx2d = dom.canvas?.getContext?.('2d') || null;
  let canvasW = 700, canvasH = 380, canvasDpr = 1, lastCanvasW = 0, lastCanvasH = 0, lastCanvasDpr = 0, rafId = 0, lastFrameMs = 0;
  const particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, dur: 0.7, color: '#f0b86e', size: 4 }));

  function spawnChipBurst(nx, ny, color, count) {
    let spawned = 0;
    for (const pt of particles) {
      if (spawned >= count) break;
      if (pt.active) continue;
      const ang = (Math.PI * 2 * spawned) / Math.max(1, count) + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      Object.assign(pt, { active: true, x: nx * canvasW, y: ny * canvasH, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20, t: 0, dur: 0.55 + Math.random() * 0.35, color: color || '#f0b86e', size: 3 + Math.random() * 3 });
      spawned++;
    }
    requestRender();
  }

  function resizeCanvas() {
    if (!dom.canvas || !dom.stageWrap) return;
    const rect = dom.stageWrap.getBoundingClientRect();
    canvasW = Math.max(180, Math.floor(rect.width || 700));
    canvasH = Math.max(110, Math.floor(rect.height || 380));
    canvasDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasW !== lastCanvasW || canvasH !== lastCanvasH || canvasDpr !== lastCanvasDpr) {
      lastCanvasW = canvasW;
      lastCanvasH = canvasH;
      lastCanvasDpr = canvasDpr;
      dom.canvas.width = Math.floor(canvasW * canvasDpr);
      dom.canvas.height = Math.floor(canvasH * canvasDpr);
      if (dom.canvas.style) { dom.canvas.style.width = `${canvasW}px`; dom.canvas.style.height = `${canvasH}px`; }
    }
  }

  function requestRender() {
    if (!ctx2d || (typeof document !== 'undefined' && document.hidden) || rafId !== 0) return;
    if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(drawFrame);
    else drawFrame(Date.now());
  }

  const rrect = (c, x, y, w, h, r) => {
    const d = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + w - d, y); c.quadraticCurveTo(x + w, y, x + w, y + d);
    c.lineTo(x + w, y + h - d); c.quadraticCurveTo(x + w, y + h, x + w - d, y + h); c.lineTo(x + d, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - d); c.lineTo(x, y + d); c.quadraticCurveTo(x, y, x + d, y); c.closePath();
  };
  const drawPaw = (c, cx, cy, sz, fill) => {
    c.save(); c.fillStyle = fill;
    c.beginPath(); c.ellipse(cx, cy + sz * 0.22, sz * 0.44, sz * 0.34, 0, 0, Math.PI * 2); c.fill();
    for (const [ox, oy, r] of [[-0.44, -0.22, 0.16], [-0.17, -0.42, 0.17], [0.17, -0.42, 0.17], [0.44, -0.22, 0.16]]) {
      c.beginPath(); c.ellipse(cx + ox * sz, cy + oy * sz, r * sz, r * sz * 1.18, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  };
  const drawAvatar = (c, cx, cy, r, p, isHostSeat, isTurn, frac, dim) => {
    const pal = getBreedColors(p.breed, p.uh);
    const ringOff = r < 15 ? 2.5 : 5;
    const ringW = r < 15 ? 2.6 : 4;
    c.save(); if (dim) c.globalAlpha = 0.52;
    if (isTurn) {
      c.beginPath(); c.arc(cx, cy, r + ringOff, 0, Math.PI * 2); c.strokeStyle = 'rgba(240,184,110,0.22)'; c.lineWidth = ringW; c.stroke();
      c.beginPath(); c.arc(cx, cy, r + ringOff, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, frac));
      c.strokeStyle = frac > 0.35 ? '#3fb984' : (frac > 0.2 ? '#f0b86e' : '#d94a4a'); c.lineWidth = ringW; c.lineCap = 'round'; c.stroke();
    }
    const photo = getAvatarImage(p.avatarDataUrl);
    if (photo) {
      c.save();
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.closePath(); c.clip();
      c.fillStyle = '#241b16'; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      c.drawImage(photo, cx - r, cy - r, r * 2, r * 2);
      c.restore();
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
      c.strokeStyle = isTurn ? '#ffd89b' : 'rgba(240,184,110,0.65)'; c.lineWidth = isTurn ? 2.2 : 1.5; c.stroke();
    } else {
      const ear = (sgn) => {
        c.fillStyle = pal.coat; c.strokeStyle = 'rgba(255,216,155,0.45)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(cx + sgn * r * 0.72, cy - r * 0.32); c.lineTo(cx + sgn * r * 0.85, cy - r * 1.03); c.lineTo(cx + sgn * r * 0.16, cy - r * 0.82); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = pal.earInner;
        c.beginPath(); c.moveTo(cx + sgn * r * 0.62, cy - r * 0.44); c.lineTo(cx + sgn * r * 0.7, cy - r * 0.81); c.lineTo(cx + sgn * r * 0.28, cy - r * 0.76); c.closePath(); c.fill();
      };
      ear(-1); ear(1);
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = pal.coat; c.fill();
      c.strokeStyle = isTurn ? '#ffd89b' : 'rgba(240,184,110,0.55)'; c.lineWidth = isTurn ? 2.2 : 1.5; c.stroke();
      c.fillStyle = '#fff5e4'; c.beginPath(); c.arc(cx - r * 0.32, cy - r * 0.08, r * 0.13, 0, Math.PI * 2); c.arc(cx + r * 0.32, cy - r * 0.08, r * 0.13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1b1411'; c.beginPath(); c.arc(cx - r * 0.32, cy - r * 0.06, r * 0.075, 0, Math.PI * 2); c.arc(cx + r * 0.32, cy - r * 0.06, r * 0.075, 0, Math.PI * 2); c.fill();
      c.fillStyle = pal.earInner; c.beginPath(); c.moveTo(cx - r * 0.1, cy + r * 0.16); c.lineTo(cx + r * 0.1, cy + r * 0.16); c.lineTo(cx, cy + r * 0.28); c.closePath(); c.fill();
    }
    if (isHostSeat) {
      const cw = r * 0.68, top = cy - r * 1.12, peak = r < 15 ? 4 : 6, baseOff = r < 15 ? 5 : 7;
      c.fillStyle = '#f6c453'; c.strokeStyle = '#754e10'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(cx - cw * 0.5, top + baseOff); c.lineTo(cx - cw * 0.56, top - 2); c.lineTo(cx - cw * 0.2, top + 2);
      c.lineTo(cx, top - peak); c.lineTo(cx + cw * 0.2, top + 2); c.lineTo(cx + cw * 0.56, top - 2); c.lineTo(cx + cw * 0.5, top + baseOff); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  };
  const drawCard = (c, cx, cy, w, h, ang, card, down, dim) => {
    c.save(); c.translate(cx, cy); c.rotate(ang); if (dim) c.globalAlpha = 0.45;
    c.fillStyle = 'rgba(0,0,0,0.34)'; rrect(c, -w / 2 + 1.5, -h / 2 + 2, w, h, 4); c.fill();
    rrect(c, -w / 2, -h / 2, w, h, 4);
    if (down || !card) {
      c.fillStyle = '#6c242b'; c.fill(); c.strokeStyle = '#f0b86e'; c.lineWidth = 1.2; c.stroke();
      rrect(c, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 2.5); c.strokeStyle = 'rgba(255,216,155,0.45)'; c.lineWidth = 0.8; c.stroke();
      drawPaw(c, 0, 0, Math.min(w, h) * 0.36, 'rgba(255,216,155,0.72)');
    } else {
      c.fillStyle = '#fbf5e9'; c.fill(); c.strokeStyle = '#d3c2a4'; c.lineWidth = 1; c.stroke();
      c.fillStyle = SUIT_COLORS[card.s] || '#1d1815';
      c.textAlign = 'left'; c.textBaseline = 'top'; c.font = `700 ${Math.max(9, Math.floor(w * 0.31))}px system-ui, sans-serif`;
      c.fillText(RANK_LABELS[card.r] || String(card.r), -w / 2 + 3, -h / 2 + 2.5);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.max(11, Math.floor(w * 0.44))}px system-ui, sans-serif`;
      c.fillText(SUIT_SYMBOLS[card.s] || '', 0, h * 0.12);
    }
    c.restore();
  };

  function computeSeatLayout(ordered, w, h) {
    const cx = w / 2;
    const compactH = h < 230;
    const gap = compactH ? Math.max(3, Math.floor(h * 0.022)) : Math.max(5, Math.min(10, Math.floor(Math.min(w, h) * 0.018)));
    const avR = Math.max(9, Math.min(22, Math.floor(Math.min(w * 0.036, h * 0.062))));
    const tagH = Math.max(20, Math.min(26, Math.floor(avR * 1.45 + 6)));
    const tagW = Math.max(58, Math.min(92, Math.floor(Math.min(w * 0.16, avR * 3.8 + 10))));
    const topAvY = Math.max(avR + (compactH ? 10 : 12), Math.min(34, h * 0.11));
    const botAvY = h - Math.max(avR + (compactH ? 8 : 10), Math.min(34, h * 0.11));
    const hdrHalfH = Math.max(avR, tagH / 2);
    const potPillH = compactH ? 20 : 22;
    const potPillW = Math.min(96, Math.max(72, Math.floor(w * 0.2)));
    const midSpan = Math.max(40, (botAvY - hdrHalfH - gap) - (topAvY + hdrHalfH + gap));
    const maxChByH = Math.floor((midSpan - potPillH - gap * 2 - 4) / 2);
    const rawCw = Math.max(16, Math.min(32, Math.floor(Math.min(w * 0.055, avR * 1.55))));
    const ch = Math.max(18, Math.min(Math.floor(rawCw * 1.4), maxChByH));
    const cw = Math.max(14, Math.min(rawCw, Math.floor(ch / 1.32)));
    const cardStep = Math.max(Math.floor(cw * 0.52), 9);
    const fanDrop = ch < 30 ? 1 : 2;
    const cardAng = ch < 30 ? 0.09 : 0.13;
    const cardHalfW = cardStep + Math.ceil((cw / 2) * Math.cos(cardAng) + (ch / 2) * Math.sin(cardAng));
    const cardHalfH = Math.ceil((cw / 2) * Math.sin(cardAng) + (ch / 2) * Math.cos(cardAng)) + fanDrop;
    const sideHalfW = Math.max(avR, tagW / 2);
    const sideTopExt = avR + (compactH ? 6 : 10);
    const sideBotExt = avR + gap + tagH;
    const sideAvInset = Math.max(sideHalfW + 6, Math.min(w * 0.12, sideHalfW + 40));
    const leftAvX = sideAvInset;
    const rightAvX = w - sideAvInset;
    const leftCardCx = leftAvX + sideHalfW + gap + cardHalfW;
    const rightCardCx = rightAvX - sideHalfW - gap - cardHalfW;

    const slots = [];
    const n = ordered.length;
    const makeTB = (p, zone) => {
      const hdrW = avR * 2 + gap + tagW;
      const avX = cx - hdrW / 2 + avR;
      const avY = zone === 'top' ? topAvY : botAvY;
      const tagX = avX + avR + gap + tagW / 2;
      const cardCy = zone === 'top' ? avY + hdrHalfH + gap + ch / 2 : avY - hdrHalfH - gap - ch / 2;
      return { p, zone, avX, avY, tagX, tagY: avY, cardCx: cx, cardCy };
    };
    const makeSide = (p, zone) => {
      const marginY = compactH ? 6 : 12;
      const target = h * (n === 3 ? 0.36 : 0.44) - (sideBotExt - sideTopExt) / 2;
      const avY = Math.max(marginY + sideTopExt, Math.min(h - marginY - sideBotExt, target));
      const avX = zone === 'left' ? leftAvX : rightAvX;
      const cardCx = zone === 'left' ? leftCardCx : rightCardCx;
      return { p, zone, avX, avY, tagX: avX, tagY: avY + avR + gap + tagH / 2, cardCx, cardCy: avY + Math.max(0, (sideBotExt - sideTopExt) * 0.25) };
    };

    if (n >= 1) slots.push(makeTB(ordered[0], 'bottom'));
    if (n === 2) {
      slots.push(makeTB(ordered[1], 'top'));
    } else if (n === 3) {
      slots.push(makeSide(ordered[1], 'left'));
      slots.push(makeSide(ordered[2], 'right'));
    } else if (n >= 4) {
      slots.push(makeSide(ordered[1], 'left'));
      slots.push(makeTB(ordered[2], 'top'));
      slots.push(makeSide(ordered[3], 'right'));
    }

    const topSlot = slots.find((s) => s.zone === 'top');
    const botSlot = slots.find((s) => s.zone === 'bottom');
    const potTopBound = topSlot ? topSlot.cardCy + cardHalfH + gap : gap;
    const potBotBound = botSlot ? botSlot.cardCy - cardHalfH - gap : h - gap;
    const potCy = (potTopBound + potBotBound) / 2;
    return { slots, avR, tagW, tagH, gap, cw, ch, cardStep, fanDrop, cardAng, compactH, potPillW, potPillH, potTopBound, potBotBound, potCy, leftAvX };
  }

  function drawFrame(ts) {
    rafId = 0; if (!ctx2d) return;
    const now = nowMs(), dt = lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (ts - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = ts;
    const c = ctx2d, w = canvasW, h = canvasH, cx = w / 2, cy = h / 2;
    c.save(); c.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
    const bg = c.createRadialGradient(cx, cy * 0.85, 20, cx, cy, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#32251e'); bg.addColorStop(0.65, '#1d1512'); bg.addColorStop(1, '#120d0b');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);

    const mySeat = getMySeat();
    let ordered = getSeatSortedPlayers((p) => !p.dc || (state.phase === 'round_result' && p.inRound));
    const myIdx = ordered.findIndex((p) => p.seatIndex === mySeat);
    if (myIdx > 0) ordered = ordered.slice(myIdx).concat(ordered.slice(0, myIdx));
    const lay = computeSeatLayout(ordered, w, h);
    const rx = Math.max(84, w / 2 - Math.max(36, lay.leftAvX * 0.72));
    const ry = Math.max(46, h / 2 - Math.max(24, h * 0.14));
    c.beginPath(); c.ellipse(cx, cy + 6, rx + 18, ry + 18, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
    const rail = c.createLinearGradient(cx, cy - ry - 14, cx, cy + ry + 14);
    rail.addColorStop(0, '#6a442d'); rail.addColorStop(0.5, '#432a1d'); rail.addColorStop(1, '#2b1b13');
    c.beginPath(); c.ellipse(cx, cy, rx + 14, ry + 14, 0, 0, Math.PI * 2); c.fillStyle = rail; c.fill();
    c.beginPath(); c.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); c.strokeStyle = '#d9a45b'; c.lineWidth = 2; c.stroke();
    const felt = c.createRadialGradient(cx, cy - ry * 0.25, 16, cx, cy, rx * 1.08);
    felt.addColorStop(0, '#224737'); felt.addColorStop(0.68, '#163126'); felt.addColorStop(1, '#0e2018');
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = felt; c.fill();
    drawPaw(c, cx, cy - 4, Math.min(rx, ry) * 0.42, 'rgba(240,184,110,0.06)');

    if (state.phase === 'countdown') {
      const left = Math.max(0, Math.ceil((state.startAtMs - now) / 1000));
      c.fillStyle = '#ffd89b'; c.font = `800 ${Math.max(24, Math.floor(Math.min(w, h) * 0.14))}px system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(left > 0 ? String(left) : '发牌!', cx, lay.potCy);
    } else if (['playing', 'ante_draw', 'round_result'].includes(state.phase)) {
      const pillY = lay.compactH ? lay.potCy - lay.potPillH / 2 : lay.potCy - lay.potPillH / 2 + 8;
      if (state.pot > 0 && !lay.compactH) {
        const roomAbove = Math.max(0, pillY - lay.potTopBound - 8);
        const maxStacks = Math.min(6, Math.floor(roomAbove / 3.5) + 1);
        const stacks = Math.min(maxStacks, Math.max(1, Math.ceil(state.pot / Math.max(20, (state.ante || 10) * 3))));
        for (let s = 0; s < stacks; s++) {
          c.beginPath(); c.ellipse(cx, pillY - 8 - s * 3.5, 13, 6, 0, 0, Math.PI * 2);
          c.fillStyle = s % 2 === 0 ? '#f0b86e' : '#b8433e'; c.fill(); c.strokeStyle = '#fff0d2'; c.lineWidth = 1; c.stroke();
        }
        drawPaw(c, cx, pillY - 8 - (stacks - 1) * 3.5, 5.8, 'rgba(34,26,22,0.55)');
      }
      rrect(c, cx - lay.potPillW / 2, pillY, lay.potPillW, lay.potPillH, lay.potPillH / 2); c.fillStyle = 'rgba(23,18,16,0.88)'; c.fill();
      c.strokeStyle = 'rgba(240,184,110,0.55)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#ffd89b'; c.font = `700 ${lay.compactH ? 10 : 11}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(state.phase === 'ante_draw' ? '抽牌定注' : `底池 ${state.pot}`, cx, pillY + lay.potPillH / 2 + 0.5);
    }

    const seatMap = {};
    for (const s of lay.slots) seatMap[s.p.seatIndex] = s;

    if (state.lastCompare && now - state.lastCompare.atMs < 2200) {
      const sA = seatMap[state.lastCompare.initiatorSeat], sB = seatMap[state.lastCompare.targetSeat];
      if (sA && sB) {
        c.save(); c.strokeStyle = `rgba(255,198,92,${Math.max(0, 1 - (now - state.lastCompare.atMs) / 2200).toFixed(2)})`;
        c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(sA.avX, sA.avY); c.lineTo(sB.avX, sB.avY); c.stroke(); c.restore();
      }
    }

    const hKey = getHandKey();
    for (const slot of lay.slots) {
      const { p, avX, avY, tagX, tagY, cardCx, cardCy } = slot;
      const seat = p.seatIndex | 0;
      const isTurn = state.phase === 'playing' && state.currentTurnSeat === seat;
      drawAvatar(c, avX, avY, lay.avR, p, Boolean(hostUidHash && p.uh === hostUidHash), isTurn, isTurn ? Math.max(0, Math.min(1, (state.turnEndAtMs - now) / TURN_MS)) : 0, Boolean(p.folded || p.eliminated || p.spectator || p.dc));
      const tag = p.dc ? '掉线' : (p.spectator ? '观战' : ((state.phase === 'playing' || state.phase === 'round_result') ? (p.folded ? '弃牌' : (p.eliminated ? '出局' : (p.allIn ? '全押' : (p.seen ? '看牌' : (p.inRound ? '闷牌' : ''))))) : ''));
      rrect(c, tagX - lay.tagW / 2, tagY - lay.tagH / 2, lay.tagW, lay.tagH, 6);
      c.fillStyle = isTurn ? 'rgba(66,44,24,0.92)' : 'rgba(20,15,13,0.86)'; c.fill();
      c.strokeStyle = isTurn ? '#f0b86e' : 'rgba(240,184,110,0.28)'; c.lineWidth = 1; c.stroke();
      const nickFont = lay.compactH ? 9 : 10;
      const nickLimit = lay.tagW < 66 ? 5 : 6;
      c.fillStyle = '#fbf5e9'; c.font = `700 ${nickFont}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(truncateStr(displayNameBySeat(seat), nickLimit), tagX, tagY - lay.tagH * 0.21);
      c.fillStyle = p.spectator ? '#9f948b' : '#f0b86e'; c.font = `600 ${lay.compactH ? 8 : 9}px system-ui, sans-serif`;
      c.fillText(p.spectator ? '观战席' : `${p.chips}${tag ? '·' + tag : ''}`, tagX, tagY + lay.tagH * 0.23);

      if (state.phase === 'ante_draw' && state.anteDraw?.candidates.includes(seat)) {
        const dc = state.anteDraw.drawn[seat];
        drawCard(c, cardCx, cardCy, lay.cw, lay.ch, 0, dc, !dc, false);
      } else if ((state.phase === 'playing' || state.phase === 'round_result') && p.inRound) {
        const face = (state.phase === 'round_result' && !p.folded && state.revealedHands?.[seat])
          || (state.phase === 'playing' && seat === mySeat && myPrivateHand && myPrivateHandKey === hKey && myPrivateHand)
          || (state.phase === 'playing' && compareRevealsKey === hKey && !p.folded && compareReveals[seat]) || null;
        for (let ci = 0; ci < 3; ci++) {
          drawCard(c, cardCx + (ci - 1) * lay.cardStep, cardCy + Math.abs(ci - 1) * lay.fanDrop, lay.cw, lay.ch, (ci - 1) * lay.cardAng, face ? face[ci] : null, !face, p.folded || p.eliminated);
        }
      }
    }

    let alive = false;
    for (const pt of particles) {
      if (!pt.active) continue;
      pt.t += dt; if (pt.t >= pt.dur) { pt.active = false; continue; }
      alive = true; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 120 * dt;
      c.save(); c.globalAlpha = Math.max(0, 1 - pt.t / pt.dur); c.fillStyle = pt.color;
      c.beginPath(); c.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); c.fill(); c.restore();
    }
    c.restore();
    const activeAnim = alive || ['countdown', 'playing', 'ante_draw'].includes(state.phase) || Boolean(state.lastCompare && now - state.lastCompare.atMs < 2200);
    if (activeAnim && !(typeof document !== 'undefined' && document.hidden) && typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(drawFrame);
  }

  // 14. Events & Bootstrap
  const debounceOk = () => { const t = Date.now(); if (t - lastActionAtMs < ACTION_DEBOUNCE_MS) return false; lastActionAtMs = t; return true; };
  function bindEvents() {
    dom.densitySwitch?.addEventListener('click', (ev) => {
      const t = ev.target?.closest ? ev.target.closest('[data-density-btn]') : ev.target;
      const mode = t?.getAttribute?.('data-density-btn');
      if (mode && ALLOWED_DENSITIES.includes(mode)) applyDensity(mode, true);
    });
    dom.btnLogToggle?.addEventListener('click', () => { logOpen = !logOpen; setHidden(dom.logDrawer, !logOpen); });
    dom.btnLogClose?.addEventListener('click', () => { logOpen = false; setHidden(dom.logDrawer, true); });
    dom.btnHelpToggle?.addEventListener('click', () => { rulesOpen = !rulesOpen; setHidden(dom.rulesModal, !rulesOpen); });
    dom.btnRulesClose?.addEventListener('click', () => { rulesOpen = false; setHidden(dom.rulesModal, true); });

    dom.btnGateMatch?.addEventListener('click', () => {
      if (rawRoom) return;
      if (!KS.visit || typeof KS.visit.startMatch !== 'function') {
        showToast('请右键桌宠 → 串门 → 匹配或邀请好友入房', 2800);
        return;
      }
      if (matching) {
        matching = false;
        render();
        if (typeof KS.visit.cancelMatch === 'function') {
          Promise.resolve(KS.visit.cancelMatch()).catch(() => {});
        }
        showToast('已取消匹配', 1800);
        return;
      }
      matching = true;
      render();
      Promise.resolve(KS.visit.startMatch({ partyMode: 'party', aiFallbackSec: 0 }))
        .then((res) => {
          if (res && (res.ok || res.matching)) {
            matching = true;
            showToast('正在公开匹配 2–4 猫牌友…', 2600);
          } else {
            matching = false;
            showToast('暂时无法发起匹配，请从串门面板重试', 2400);
          }
          render();
        })
        .catch(() => {
          matching = false;
          showToast('匹配请求未成功，请检查串门连接', 2400);
          render();
        });
    });

    dom.btnRecruit?.addEventListener('click', () => {
      if (!rawRoom || !isHost() || !KS.visit || typeof KS.visit.recruitRoom !== 'function') return;
      const nextOpen = !recruitOpen;
      Promise.resolve(KS.visit.recruitRoom(nextOpen))
        .then((res) => {
          if (res && res.ok) {
            recruitOpen = typeof res.matchOpen === 'boolean' ? res.matchOpen : nextOpen;
            if (typeof res.roomCode === 'string' && res.roomCode.trim()) roomCode = res.roomCode.trim();
            showToast(recruitOpen ? ('已开启公开招猫' + (roomCode ? `（房码 ${roomCode}）` : '')) : '已关闭公开招猫', 2400);
            render();
          } else {
            showToast('当前暂无法切换公开招猫', 2000);
          }
        })
        .catch(() => showToast('招猫切换失败，请稍后重试', 2000));
    });

    dom.btnInvite?.addEventListener('click', () => {
      if (!rawRoom || !KS.visit) return;
      if (waitingInvite) {
        waitingInvite = false;
        if (typeof KS.visit.cancelInvite === 'function') Promise.resolve(KS.visit.cancelInvite()).catch(() => {});
        render();
        return;
      }
      if (nowMs() - lastInviteAtMs < INVITE_COOLDOWN_MS) { showToast('邀请冷却中，请稍候再试', 1500); return; }
      lastInviteAtMs = nowMs();
      waitingInvite = true;
      render();
      setTimeout(() => { if (!waitingInvite) render(); }, INVITE_COOLDOWN_MS);
      Promise.resolve(KS.visit.invite({ mode: 'jinhua' }))
        .then(() => showToast('已向房间猫友发出喵金花邀请', 2200))
        .catch((e) => {
          waitingInvite = false;
          showToast('邀请失败：' + truncateStr(e?.message || '未知错误', 24), 2200);
          render();
        });
    });

    dom.btnInviteAccept?.addEventListener('click', () => {
      setHidden(dom.inviteBanner, true);
      if (KS.visit && typeof KS.visit.acceptInvite === 'function') {
        Promise.resolve(KS.visit.acceptInvite())
          .then(() => {
            if (!isHost()) sendIntent('sync');
            else commitHostState();
          })
          .catch(() => {});
      }
    });
    dom.btnInviteDecline?.addEventListener('click', () => {
      setHidden(dom.inviteBanner, true);
      if (KS.visit && typeof KS.visit.declineInvite === 'function') {
        Promise.resolve(KS.visit.declineInvite()).catch(() => {});
      }
    });

    dom.btnReady?.addEventListener('click', () => {
      if (!debounceOk() || !rawRoom) return;
      const mySeat = getMySeat();
      if (mySeat >= 0) sendIntent('ready', { v: state.players[mySeat]?.ready ? 0 : 1 });
    });
    dom.btnStart?.addEventListener('click', () => { if (debounceOk() && isHost()) hostStartCountdown(); });
    dom.antePickButtons?.addEventListener('click', (ev) => {
      if (!debounceOk() || !rawRoom) return;
      const val = parseInt((ev.target?.closest ? ev.target.closest('[data-ante]') : ev.target)?.getAttribute?.('data-ante') || '', 10);
      if (ALLOWED_ANTES.includes(val)) sendIntent('ante', { m: state.matchId, v: val });
    });
    dom.btnNextRound?.addEventListener('click', () => { if (debounceOk() && isHost()) hostAdvanceAfterRoundResult(); });
    dom.btnPlayAgain?.addEventListener('click', () => { if (debounceOk() && isHost()) hostStartCountdown(); });
    dom.btnBackLobby?.addEventListener('click', () => { if (debounceOk() && isHost()) hostBackToLobby(); });
    dom.btnDrawCard?.addEventListener('click', () => { if (debounceOk() && rawRoom) sendIntent('draw', { m: state.matchId }); });
    dom.btnSee?.addEventListener('click', () => { if (debounceOk() && rawRoom) sendIntent('see', { m: state.matchId, r: state.round }); });
    dom.btnCall?.addEventListener('click', () => { if (debounceOk() && rawRoom) { subPanelMode = null; sendIntent('call', { m: state.matchId, r: state.round }); renderSubPanel(); } });
    dom.btnRaise?.addEventListener('click', () => { if (debounceOk() && rawRoom) { subPanelMode = subPanelMode === 'raise' ? null : 'raise'; renderSubPanel(); } });
    dom.btnCompare?.addEventListener('click', () => {
      if (!debounceOk() || !rawRoom) return;
      const mySeat = getMySeat();
      const opps = getActivePlayers().filter((p) => p.seatIndex !== mySeat);
      if (opps.length === 1) { subPanelMode = null; sendIntent('cmp', { m: state.matchId, r: state.round, tg: opps[0].seatIndex }); }
      else subPanelMode = subPanelMode === 'compare' ? null : 'compare';
      renderSubPanel();
    });
    dom.btnAllIn?.addEventListener('click', () => { if (debounceOk() && rawRoom) { subPanelMode = null; sendIntent('allin', { m: state.matchId, r: state.round }); renderSubPanel(); } });
    dom.btnFold?.addEventListener('click', () => { if (debounceOk() && rawRoom) { subPanelMode = null; sendIntent('fold', { m: state.matchId, r: state.round }); renderSubPanel(); } });
    dom.btnSubCancel?.addEventListener('click', () => { subPanelMode = null; renderSubPanel(); });
    dom.btnGateLobby?.addEventListener('click', () => {
      hostAborted = false;
      const keepSessionId = state.sessionId, keepSessionEpoch = state.sessionEpoch, keepVersion = state.stateVersion;
      clearLocalPrivateRoundData();
      Object.assign(state, createEmptyState(), { sessionId: keepSessionId, sessionEpoch: keepSessionEpoch, stateVersion: keepVersion });
      if (rawRoom) syncPlayersMetaFromMembers(true);
      render();
    });

    if (typeof ResizeObserver === 'function' && dom.stageWrap) {
      stageResizeObserver = new ResizeObserver(() => { resizeCanvas(); requestRender(); });
      stageResizeObserver.observe(dom.stageWrap);
    }
    window.addEventListener('resize', () => { resizeCanvas(); requestRender(); });
    document.addEventListener?.('visibilitychange', () => {
      if (document.hidden) { if (rafId !== 0 && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = 0; } }
      else { resizeCanvas(); requestRender(); }
    });
    window.addEventListener('beforeunload', () => {
      if (stageResizeObserver) { stageResizeObserver.disconnect(); stageResizeObserver = null; }
      if (tickIntervalId !== null) { clearInterval(tickIntervalId); tickIntervalId = null; }
      if (rafId !== 0 && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = 0; }
    });
  }

  async function init() {
    bindEvents(); resizeCanvas(); render();

    if (typeof KS.on === 'function') {
      KS.on('pet-changed', (meta) => {
        applyPetMeta(meta);
        if (rawRoom) {
          refreshRoomIdentity(rawRoom);
          syncPlayersMetaFromMembers(false);
          render();
        }
      });
    }

    if (KS.visit?.on) {
      KS.visit.on('msg', onIncomingMsg);
      KS.visit.on('roomChanged', onRoomChanged);
      KS.visit.on('exit', onPeerExit);
      KS.visit.on('invite', () => {
        const peerName = (rawRoom?.peer?.nick) || roomMembers.find((m) => !m.isSelf)?.nick || '猫友';
        if (dom.inviteText) dom.inviteText.textContent = `♠ ${peerName} 邀请你上桌玩喵金花！`;
        setHidden(dom.inviteBanner, false);
        safePetSfx('notice');
      });
      KS.visit.on('inviteReply', (ev) => {
        waitingInvite = false;
        if (ev && ev.accept) {
          showToast('猫友已应邀上桌！', 2000);
          if (isHost()) commitHostState();
        } else {
          showToast('猫友暂时婉拒了邀请', 2000);
        }
        render();
      });
      KS.visit.on('inviteCancel', () => { setHidden(dom.inviteBanner, true); });
      KS.visit.on('matchState', (st) => {
        if (!st || typeof st !== 'object') return;
        matching = Boolean(st.matching);
        render();
      });
      KS.visit.on('error', (err) => showToast('联机提示：' + truncateStr(err?.msg || err?.code || '联机异常', 30), 2600));
    }

    let ctx = null;
    try { ctx = await KS.ready(); } catch (_) { ctx = { room: null }; }
    if (ctx && ctx.petMeta) applyPetMeta(ctx.petMeta);
    try {
      if (KS.pet && typeof KS.pet.getMeta === 'function') {
        const fresh = await KS.pet.getMeta();
        if (fresh) applyPetMeta(fresh);
      }
    } catch (_) {}
    await loadPersistedPrefs();

    try {
      if (KS.visit && typeof KS.visit.getMatchState === 'function') {
        const mst = await KS.visit.getMatchState();
        if (mst && typeof mst === 'object') matching = Boolean(mst.matching);
      }
    } catch (_) {}

    let initRoom = rawRoom || ctx?.room || null;
    if (!initRoom && KS.visit && typeof KS.visit.getRoom === 'function') {
      try { initRoom = await KS.visit.getRoom(); } catch (_) { initRoom = null; }
    }
    if (initRoom && !rawRoom) {
      refreshRoomIdentity(initRoom);
      syncPlayersMetaFromMembers(true);
      if (isHost()) ensureHostSessionInitialized(true);
      else sendIntent('sync');
    }

    tickIntervalId = setInterval(tickLoop, 150);
    render();
  }

  window.__meowJinhua = {
    getState: () => ({
      phase: state.phase,
      round: state.round,
      ante: state.ante,
      unitBet: state.unitBet,
      pot: state.pot,
      cycle: state.cycle,
      mySeat: getMySeat(),
      isHost: isHost(),
      memberCount: roomMembers.length,
      roomCode,
      matching,
      recruitOpen
    })
  };

  void init();
})();
