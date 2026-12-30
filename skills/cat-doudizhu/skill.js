/**
 * 3-Cat Dou Dizhu (三猫斗地主 · KCS-CAT-DOUDIZHU)
 * Official KuroCat Skills API v3 (`visit.coop`, `pet.meta`, `pet.react`, `storage.local`)
 *
 * - Complete 54-card rules & cooperative peasant AI via `window.CatDoudizhuRules`
 * - Supports Solo (1 human + 2 AI), 2-Cat (+1 AI), 3-Cat Full Live Match, and 4-Cat Room (4th spectates)
 * - Host-authoritative private hand unicast (`{ toUid }`) + 100% stranger-safe pure ASCII wire tokens
 */
(function () {
  'use strict';

  var R = window.CatDoudizhuRules;
  if (!R) {
    throw new Error('CatDoudizhuRules not loaded');
  }

  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;
  var STORAGE_KEY = 'cat_doudizhu_stats_v1';
  var INITIAL_CAT_COINS = 10000;
  var RELIEF_THRESHOLD = 1000;
  var RELIEF_AMOUNT = 1000;
  var BID_TURN_SECONDS = 15;
  var PLAY_TURN_SECONDS = 25;
  var REMOTE_TIMEOUT_GRACE_SECONDS = 3;
  var AUTO_PLAY_DELAY_MS = 800;
  var AFK_TIMEOUT_THRESHOLD = 2;
  var CLOCK_RING_CIRCUMFERENCE = 59.69;

  var EMOTES = {
    hurry: { id: 'hurry', text: '⏱️ 快出牌喵~' },
    bomb: { id: 'bomb', text: '💣 炸他！翻倍！' },
    coop: { id: 'coop', text: '🤝 队友稳住配合！' },
    gg: { id: 'gg', text: '✨ 这手打得漂亮！' },
  };

  var BREED_PALETTES = {
    black: {
      fur: '#3A3A44', furHi: '#52525F', ear: '#F7AFC0', eye: '#DCEB4E', nose: '#FF86A6',
      stroke: '#25252D', collar: '#EE5B6A', charm: '#CBE5FA',
    },
    'orange-tabby': {
      fur: '#F7AD58', furHi: '#FFC87F', ear: '#F9B9BC', eye: '#E39B2B', nose: '#F38297',
      stroke: '#9B561B', stripe: '#D67322', muzzle: '#FFF2DC',
    },
    white: {
      fur: '#FFFDF9', furHi: '#FFFFFF', ear: '#FFBBC8', eye: '#5DB5FF', nose: '#FF90A7',
      stroke: '#968270',
    },
    tuxedo: {
      fur: '#3D404B', furHi: '#555968', ear: '#F6B6C2', eye: '#F2C94C', nose: '#FF8EA6',
      stroke: '#272932', tuxedoMask: '#FFFDF9',
    },
    calico: {
      fur: '#FFF9F0', furHi: '#FFFFFF', ear: '#F7B7C0', eye: '#9ED654', nose: '#F58DA2',
      stroke: '#7E6452', patchL: '#F29A49', patchR: '#6B4C3E',
    },
    siamese: {
      fur: '#F8EDDC', furHi: '#FFF7EA', ear: '#6D4F3E', eye: '#59B7FA', nose: '#4C3629',
      stroke: '#6A4E3D', siameseMask: '#6C4F3E',
    },
    ragdoll: {
      fur: '#FDF8F1', furHi: '#FFFFFF', ear: '#D2BCAE', eye: '#69C2FF', nose: '#F393A7',
      stroke: '#877265', ragMask: '#BFA99A',
    },
    dafeiyu: {
      fur: '#5897E2', furHi: '#85BEFF', ear: '#A9E2FF', eye: '#415578', nose: '#FF80A0',
      stroke: '#2F5C99', muzzle: '#E2F6FF',
    },
    naiwa: {
      fur: '#FFE266', furHi: '#FFF2A6', ear: '#FFF6C8', eye: '#445368', nose: '#E29E1C',
      stroke: '#9C741A', muzzle: '#FFFBEA',
    },
  };

  var AI_PROFILES = [
    { nick: '小黑猫', breed: 'black' },
    { nick: '大橘猫', breed: 'orange-tabby' },
    { nick: '三花猫', breed: 'calico' },
    { nick: '布偶猫', breed: 'ragdoll' },
  ];

  // =========================================================================
  // PROCEDURAL WEBAUDIO SFX ENGINE (Clean .disconnect() on every ended node)
  // =========================================================================

  var audioCtx = null;
  var soundMuted = false;

  function ensureAudio() {
    if (soundMuted) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      try {
        audioCtx = new Ctx();
      } catch (_e) {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      try {
        audioCtx.resume();
      } catch (_e) {}
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type, gainVal, delay) {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal || 0.11, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = function () {
        try { osc.disconnect(); } catch (_e) {}
        try { gain.disconnect(); } catch (_e) {}
      };
      osc.start(t0);
      osc.stop(t0 + duration + 0.025);
    } catch (_e) {}
  }

  function playSfx(kind) {
    if (soundMuted) return;
    if (kind === 'flick') {
      playTone(690, 440, 0.045, 'triangle', 0.07, 0);
    } else if (kind === 'bid') {
      playTone(480, 660, 0.09, 'triangle', 0.1, 0);
    } else if (kind === 'crown') {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.11, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.11, 0.08);
      playTone(783.99, 1046.5, 0.22, 'triangle', 0.13, 0.16);
    } else if (kind === 'play') {
      playTone(350, 540, 0.065, 'triangle', 0.11, 0);
      playTone(560, 700, 0.055, 'sine', 0.08, 0.035);
    } else if (kind === 'pass') {
      playTone(230, 160, 0.085, 'sine', 0.085, 0);
    } else if (kind === 'alarm') {
      playTone(880, 740, 0.11, 'square', 0.055, 0);
      playTone(880, 740, 0.11, 'square', 0.055, 0.13);
    } else if (kind === 'bomb') {
      playTone(135, 38, 0.34, 'sawtooth', 0.18, 0);
      playTone(300, 100, 0.24, 'triangle', 0.13, 0.03);
      playTone(760, 1180, 0.18, 'sine', 0.09, 0.08);
    } else if (kind === 'rocket') {
      playTone(110, 42, 0.42, 'sawtooth', 0.2, 0);
      playTone(523.25, 783.99, 0.2, 'triangle', 0.13, 0.06);
      playTone(783.99, 1318.5, 0.3, 'triangle', 0.14, 0.16);
    } else if (kind === 'win') {
      var notesW = [523.25, 659.25, 783.99, 1046.5];
      for (var w = 0; w < notesW.length; w++) {
        playTone(notesW[w], notesW[w], 0.22, 'triangle', 0.12, w * 0.09);
      }
    } else if (kind === 'lose') {
      playTone(440, 392, 0.18, 'sine', 0.09, 0);
      playTone(349.2, 293.7, 0.26, 'sine', 0.09, 0.15);
    } else if (kind === 'coin') {
      playTone(880, 1174.7, 0.11, 'triangle', 0.11, 0);
      playTone(1174.7, 1568, 0.19, 'triangle', 0.12, 0.08);
    } else if (kind === 'tick') {
      playTone(980, 560, 0.048, 'triangle', 0.075, 0);
      playTone(1480, 920, 0.022, 'sine', 0.035, 0.004);
    }
  }

  function buildCatAvatarSvg(breedId) {
    var p = BREED_PALETTES[breedId] || BREED_PALETTES.black;
    var markings = '';
    if (p.patchL) {
      markings +=
        '<path d="M12 31 Q13 18 25 22 Q29 29 20 38 Q13 38 12 31 Z" fill="' + p.patchL + '"/>' +
        '<path d="M52 31 Q51 18 39 22 Q36 30 44 38 Q51 38 52 31 Z" fill="' + p.patchR + '"/>';
    }
    if (p.tuxedoMask) {
      markings +=
        '<path d="M32 23 L27 36 Q19 39 17 47 Q22 55 32 55 Q42 55 47 47 Q45 39 37 36 Z" fill="' + p.tuxedoMask + '"/>';
    }
    if (p.siameseMask) {
      markings +=
        '<ellipse cx="32" cy="40" rx="14.5" ry="11.2" fill="' + p.siameseMask + '" opacity="0.88"/>';
    }
    if (p.ragMask) {
      markings +=
        '<path d="M15 26 Q24 23 28 32 Q22 39 14 37 Z" fill="' + p.ragMask + '" opacity="0.58"/>' +
        '<path d="M49 26 Q40 23 36 32 Q42 39 50 37 Z" fill="' + p.ragMask + '" opacity="0.58"/>';
    }
    if (p.muzzle) {
      markings +=
        '<ellipse cx="32" cy="45.5" rx="13.5" ry="8.5" fill="' + p.muzzle + '" opacity="0.92"/>';
    }
    if (p.stripe) {
      markings +=
        '<path d="M25 21 L27 27 M32 19.5 L32 26.5 M39 21 L37 27" stroke="' + p.stripe + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M13 37 L18 38 M12.5 42 L17.5 42 M51 37 L46 38 M51.5 42 L46.5 42" stroke="' + p.stripe + '" stroke-width="1.9" stroke-linecap="round" opacity="0.72"/>';
    }
    var collarMarkup = p.collar
      ? '<path d="M19 52 Q32 57.5 45 52" fill="none" stroke="' + p.collar + '" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="32" cy="56.5" rx="5.2" ry="3.2" fill="' + p.charm + '" stroke="#5D748B" stroke-width="1"/>' +
        '<polygon points="37,56.5 40.5,54.2 40.5,58.8" fill="' + p.charm + '" stroke="#5D748B" stroke-width="0.9"/>'
      : '';
    var mouthStroke = p.siameseMask ? '#2B1B12' : p.stroke;
    return (
      '<svg viewBox="0 0 64 64">' +
      /* Plump Kawaii Cat Head & Ears */
      '<path d="M12 36 C11 27 11 15 15 13 C19 11 25 18 27 21 Q32 19.5 37 21 C39 18 45 11 49 13 C53 15 53 27 52 36 C54 49 45 56 32 56 C19 56 10 49 12 36 Z" fill="' +
      p.fur + '" stroke="' + p.stroke + '" stroke-width="2.1" stroke-linejoin="round"/>' +
      /* Soft top sheen */
      '<ellipse cx="32" cy="25" rx="11" ry="4" fill="' + (p.furHi || p.fur) + '" opacity="0.45"/>' +
      /* Inner pastel ears */
      '<path d="M15.5 16.5 L23 22 L16 27.5 Z" fill="' + p.ear + '"/>' +
      '<path d="M48.5 16.5 L41 22 L48 27.5 Z" fill="' + p.ear + '"/>' +
      markings +
      /* Soft rosy cheeks */
      '<ellipse cx="18.2" cy="43.5" rx="4.2" ry="2.5" fill="#FF92A8" opacity="0.44"/>' +
      '<ellipse cx="45.8" cy="43.5" rx="4.2" ry="2.5" fill="#FF92A8" opacity="0.44"/>' +
      /* Big glossy kawaii eyes */
      '<circle cx="23.5" cy="36.5" r="4.8" fill="' + p.eye + '" stroke="' + p.stroke + '" stroke-width="1"/>' +
      '<circle cx="40.5" cy="36.5" r="4.8" fill="' + p.eye + '" stroke="' + p.stroke + '" stroke-width="1"/>' +
      '<circle cx="23.7" cy="36.7" r="3.1" fill="#1F1B24"/>' +
      '<circle cx="40.7" cy="36.7" r="3.1" fill="#1F1B24"/>' +
      '<circle cx="22.1" cy="34.9" r="1.5" fill="#FFFFFF"/>' +
      '<circle cx="39.1" cy="34.9" r="1.5" fill="#FFFFFF"/>' +
      '<circle cx="25.1" cy="38.2" r="0.7" fill="#FFFFFF"/>' +
      '<circle cx="42.1" cy="38.2" r="0.7" fill="#FFFFFF"/>' +
      /* Cute triangle nose & w-mouth */
      '<polygon points="32,41 29.4,43.4 34.6,43.4" fill="' + p.nose + '"/>' +
      '<path d="M27.2 45.6 Q29.6 48.2 32 45.8 Q34.4 48.2 36.8 45.6" fill="none" stroke="' + mouthStroke + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      /* Delicate whiskers */
      '<path d="M8.5 40.5 L14.5 41.8 M8.5 45 L14.5 44.5 M55.5 40.5 L49.5 41.8 M55.5 45 L49.5 44.5" stroke="' + p.stroke + '" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>' +
      collarMarkup +
      '</svg>'
    );
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================

  var dom = {
    app: document.getElementById('ddz-app'),
    topbar: document.getElementById('ddz-topbar'),
    roundPill: document.getElementById('ddz-round-pill'),
    basePill: document.getElementById('ddz-base-pill'),
    multPill: document.getElementById('ddz-mult-pill'),
    coinPill: document.getElementById('ddz-coin-pill'),
    coinVal: document.getElementById('ddz-coin-val'),
    btnRelief: document.getElementById('ddz-btn-relief'),
    kittyLbl: document.getElementById('ddz-kitty-lbl'),
    kittyCards: document.getElementById('ddz-kitty-cards'),
    roomPill: document.getElementById('ddz-room-pill'),
    btnMatch: document.getElementById('ddz-btn-match'),
    aiFallbackWrap: document.getElementById('ddz-ai-fallback-wrap'),
    aiFallbackChk: document.getElementById('ddz-chk-ai-fallback'),
    btnInvite: document.getElementById('ddz-btn-invite'),
    btnSolo: document.getElementById('ddz-btn-solo'),
    btnLb: document.getElementById('ddz-btn-lb'),
    btnRules: document.getElementById('ddz-btn-rules'),
    btnFourColor: document.getElementById('ddz-btn-fourcolor'),
    btnMute: document.getElementById('ddz-btn-mute'),
    btnRestart: document.getElementById('ddz-btn-restart'),
    roomStrip: document.getElementById('ddz-room-strip'),
    stripStatus: document.getElementById('ddz-strip-status'),
    stripNotice: document.getElementById('ddz-strip-notice'),
    btnRedealNew: document.getElementById('ddz-btn-redeal-new'),
    btnAiStyle: document.getElementById('ddz-btn-ai-style'),
    btnAiFill: document.getElementById('ddz-btn-ai-fill'),
    btnRecruit: document.getElementById('ddz-btn-recruit'),
    recruitGuestPill: document.getElementById('ddz-recruit-guest-pill'),
    inviteBanner: document.getElementById('ddz-invite-banner'),
    inviteText: document.getElementById('ddz-invite-text'),
    inviteAccept: document.getElementById('ddz-invite-accept'),
    inviteDecline: document.getElementById('ddz-invite-decline'),
    turnBanner: document.getElementById('ddz-turn-banner'),
    turnClock: document.getElementById('ddz-turn-clock'),
    turnClockFill: document.getElementById('ddz-turn-clock-fill'),
    turnClockArc: document.getElementById('ddz-turn-clock-arc'),
    turnClockVal: document.getElementById('ddz-turn-clock-val'),
    afkBanner: document.getElementById('ddz-afk-banner'),
    btnCancelAfk: document.getElementById('ddz-btn-cancel-afk'),
    btnAfk: document.getElementById('ddz-btn-afk'),
    bidBar: document.getElementById('ddz-bid-bar'),
    bidBtns: [
      document.getElementById('ddz-bid-0'),
      document.getElementById('ddz-bid-1'),
      document.getElementById('ddz-bid-2'),
      document.getElementById('ddz-bid-3'),
    ],
    vfxBanner: document.getElementById('ddz-vfx-banner'),
    vfxIcon: document.getElementById('ddz-vfx-icon'),
    vfxText: document.getElementById('ddz-vfx-text'),
    spectatorPill: document.getElementById('ddz-spectator-pill'),
    actionDock: document.querySelector('.ddz-action-dock'),
    emoteWrap: document.getElementById('ddz-emote-wrap'),
    btnEmoteToggle: document.getElementById('ddz-btn-emote-toggle'),
    emotesBox: document.getElementById('ddz-emotes'),
    statsMini: document.getElementById('ddz-stats-mini'),
    btnLayout: document.getElementById('ddz-btn-layout'),
    btnSort: document.getElementById('ddz-btn-sort'),
    btnClear: document.getElementById('ddz-btn-clear'),
    btnHint: document.getElementById('ddz-btn-hint'),
    btnPass: document.getElementById('ddz-btn-pass'),
    btnPlay: document.getElementById('ddz-btn-play'),
    handTray: document.getElementById('ddz-hand-tray'),
    handFan: document.getElementById('ddz-hand-fan'),
    settlementModal: document.getElementById('ddz-settlement-modal'),
    settleBadge: document.getElementById('ddz-settle-badge'),
    settleTitle: document.getElementById('ddz-settle-title'),
    settleSub: document.getElementById('ddz-settle-sub'),
    settleRows: document.getElementById('ddz-settle-rows'),
    settleCoins: document.getElementById('ddz-settle-coins'),
    settleCoinsText: document.getElementById('ddz-settle-coins-text'),
    settleReliefWrap: document.getElementById('ddz-settle-relief-wrap'),
    settleReliefBtn: document.getElementById('ddz-settle-relief-btn'),
    settleLb: document.getElementById('ddz-settle-lb'),
    settleLbText: document.getElementById('ddz-settle-lb-text'),
    settleLbOpen: document.getElementById('ddz-settle-lb-open'),
    btnNextRound: document.getElementById('ddz-btn-next-round'),
    btnCloseSettle: document.getElementById('ddz-btn-close-settle'),
    rulesModal: document.getElementById('ddz-rules-modal'),
    rulesClose: document.getElementById('ddz-rules-close'),
    lbModal: document.getElementById('ddz-lb-modal'),
    lbMeta: document.getElementById('ddz-lb-meta'),
    lbRefresh: document.getElementById('ddz-lb-refresh'),
    lbClose: document.getElementById('ddz-lb-close'),
    lbBoardGlobal: document.getElementById('ddz-lb-board-global'),
    lbBoardGame: document.getElementById('ddz-lb-board-game'),
    lbTabAll: document.getElementById('ddz-lb-tab-all'),
    lbTabOnline: document.getElementById('ddz-lb-tab-online'),
    lbColHl: document.getElementById('ddz-lb-col-hl'),
    lbList: document.getElementById('ddz-lb-list'),
    lbMe: document.getElementById('ddz-lb-me'),
    lbMeAvatar: document.getElementById('ddz-lb-me-avatar'),
    lbMeLabel: document.getElementById('ddz-lb-me-label'),
    lbMeName: document.getElementById('ddz-lb-me-name'),
    lbMeStats: document.getElementById('ddz-lb-me-stats'),
    lbReliefBtn: document.getElementById('ddz-lb-relief-btn'),
    toast: document.getElementById('ddz-toast'),
    seats: {
      0: document.getElementById('ddz-seat-v0'),
      1: document.getElementById('ddz-seat-v1'),
      2: document.getElementById('ddz-seat-v2'),
    },
    played: {
      0: document.getElementById('ddz-played-v0'),
      1: document.getElementById('ddz-played-v1'),
      2: document.getElementById('ddz-played-v2'),
    },
  };

  // =========================================================================
  // STATE
  // =========================================================================

  var selfProfile = {
    uid: 'self',
    nick: '小黑猫',
    breed: 'black',
    avatarDataUrl: '',
  };

  var stats = {
    playerId: '',
    wins: 0,
    losses: 0,
    fish: 0,
    catCoins: INITIAL_CAT_COINS,
    streak: 0,
    bestStreak: 0,
    springs: 0,
    bombs: 0,
    onlineWins: 0,
    muted: false,
    sortMode: 'rank',
    layoutMode: 'fan', // 'fan' (1-row wide / auto 2-row narrow) | 'stacks' (same-rank vertical columns)
    fourColor: true,
    aiStyle: 'smart', // 'smart' | 'casual'
  };

  var walletState = {
    coins: INITIAL_CAT_COINS,
    synced: false,
    claiming: false,
    syncSeq: 0,
    lastSyncedPid: '',
    lastCoinDelta: 0,
    lastCoinReason: '',
    lastCoinError: '',
    hasSettlementCoins: false,
  };

  var lbState = {
    open: false,
    board: 'global', // 'global' (🪙 全服总榜) | 'game' (🃏 斗地主榜)
    scope: 'all', // 'all' (全部) | 'online' (仅联机)
    loading: false,
    offline: false,
    totalPlayers: 0,
    top: [],
    me: null,
    requestSeq: 0,
  };

  var net = {
    room: null,
    live: false,
    waitingInvite: false,
    userChoseSolo: false,
    isHost: true,
    mySeat: 0, // 0, 1, 2 for players; -1 if 4th cat spectating or mid-round standby
    isSpectator: false,
    isStandby: false,
    standbyReplaceSeat: -1,
    standbyMembers: [], // [{ uid, nick, breed, replaceSeat }]
    members: [],
    seatHumanIndex: [0, -1, -1],
    actionSeq: 0,
    matching: false,
    matchVibe: null,
    aiFallbackEnabled: true,
    recruitOpen: false,
    roomCode: '',
    syncRetryTimer: null,
    syncRetryCount: 0,
    actionInFlight: false,
    actionInFlightTimer: null,
  };

  var seatProfiles = [
    { nick: '小黑猫', origNick: '小黑猫', breed: 'black', avatarDataUrl: '', isHuman: true, wasHuman: true, aiTakeover: false, uid: 'self', origUid: 'self' },
    { nick: '大橘猫 AI', origNick: '大橘猫 AI', breed: 'orange-tabby', avatarDataUrl: '', isHuman: false, wasHuman: false, aiTakeover: false, uid: '', origUid: '' },
    { nick: '三花猫 AI', origNick: '三花猫 AI', breed: 'calico', avatarDataUrl: '', isHuman: false, wasHuman: false, aiTakeover: false, uid: '', origUid: '' },
  ];

  var game = {
    roundNo: 1,
    phase: 'bidding', // 'bidding' | 'playing' | 'settlement'
    hands: [[], [], []],
    remoteCounts: [17, 17, 17],
    kitty: [],
    kittyRevealed: false,
    turn: 0,
    bidFirstSeat: 0,
    bidCount: 0,
    maxBid: 0,
    maxBidSeat: -1,
    bids: [-1, -1, -1], // -1 = not yet, 0 = pass, 1..3 = score
    landlordSeat: -1,
    baseCall: 1,
    multiplier: 1,
    lastPlay: null,
    lastPlaySeat: -1,
    passStreak: 0,
    tableSlots: [null, null, null], // { type: 'play'|'pass'|'bid', cards?:[], label?:string, bid?:number }
    playCounts: [0, 0, 0],
    winnerSeat: -1,
    springBonus: '', // '' | 'spring' | 'anti-spring'
    roundBombCount: 0,
    roundSubmitted: false,
    turnSerial: 0,
    redealing: false,
  };

  var turnClock = {
    intervalId: null,
    remoteTimerId: null,
    autoPlayTimerId: null,
    active: false,
    seat: -1,
    phase: '',
    roundNo: 0,
    turnSerial: -1,
    durationSec: 0,
    deadlineMs: 0,
    remainingSec: 0,
    lastTickSec: -1,
    timeoutFired: false,
    autoPlayFiredSerial: -1,
  };

  var afk = {
    autoPlayMode: false,
    consecutiveTimeouts: 0,
    lastRoomKey: 'solo',
  };

  var ui = {
    sortMode: 'rank',
    layoutMode: 'fan',
    fourColor: true,
    aiStyle: 'smart',
    selected: {},
    hintCache: [],
    hintIndex: 0,
    dragActive: false,
    dragSelectState: true,
    aiTimer: null,
    vfxTimer: null,
    toastTimer: null,
    speechTimers: {},
    nrReqCooldownUntil: 0,
    nrReqResetTimer: null,
  };

  // =========================================================================
  // HELPERS
  // =========================================================================

  function generateRandomPlayerId() {
    var hex = '';
    if (typeof window.crypto !== 'undefined' && typeof window.crypto.getRandomValues === 'function') {
      var buf = new Uint8Array(8);
      window.crypto.getRandomValues(buf);
      for (var i = 0; i < buf.length; i++) {
        hex += ('0' + buf[i].toString(16)).slice(-2);
      }
    } else {
      for (var j = 0; j < 16; j++) {
        hex += Math.floor(Math.random() * 16).toString(16);
      }
    }
    return 'ddz_' + hex;
  }

  function isValidPlayerId(val) {
    return typeof val === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(val);
  }

  function ensureLocalPlayerId() {
    if (!isValidPlayerId(stats.playerId)) {
      stats.playerId = generateRandomPlayerId();
    }
    return stats.playerId;
  }

  function getActivePlayerId() {
    var roomUid =
      net.room && net.room.self && typeof net.room.self.uid === 'string'
        ? net.room.self.uid.trim()
        : '';
    if (isValidPlayerId(roomUid)) {
      return roomUid;
    }
    return ensureLocalPlayerId();
  }

  function isRealOnlineMatch() {
    if (!net.live || !net.room || net.room.loopback) return false;
    var humanCnt = 0;
    for (var i = 0; i < 3; i++) {
      if (seatProfiles[i] && (seatProfiles[i].wasHuman || seatProfiles[i].isHuman)) {
        humanCnt += 1;
      }
    }
    return humanCnt >= 2;
  }

  function buildOnlineRoundId() {
    var rid =
      (net.room && typeof net.room.roomId === 'string' && net.room.roomId.trim()) ||
      (net.room && typeof net.room.roomCode === 'string' && net.room.roomCode.trim()) ||
      (typeof net.roomCode === 'string' && net.roomCode.trim()) ||
      '';
    if (!rid) return '';
    var cleanRid = rid.replace(/[^A-Za-z0-9_.:-]/g, '_');
    return cleanRid + ':r' + Math.max(1, Math.floor(Number(game.roundNo) || 1));
  }

  function formatWinRatePct(wins, games, rawWinRate) {
    var w = Number(wins) || 0;
    var g = Number(games) || 0;
    if (typeof rawWinRate === 'number' && isFinite(rawWinRate) && rawWinRate >= 0) {
      if (rawWinRate > 1) {
        return Math.min(100, Math.round(rawWinRate)) + '%';
      }
      if (rawWinRate === 1 && g > 0 && w < g) {
        return '1%';
      }
      return Math.min(100, Math.round(rawWinRate * 100)) + '%';
    }
    if (g > 0) {
      return Math.min(100, Math.round((w / g) * 100)) + '%';
    }
    return '0%';
  }

  function formatCoins(val) {
    var num = Math.round(Number(val) || 0);
    var neg = num < 0;
    var s = String(Math.abs(num));
    var out = '';
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 === 0) out += ',';
      out += s.charAt(i);
    }
    return (neg ? '-' : '') + out;
  }

  function isReliefEligible() {
    return walletState.coins < RELIEF_THRESHOLD;
  }

  function extractCoinsFromRes(res) {
    if (!res || typeof res !== 'object') return null;
    if (typeof res.coins === 'number' && isFinite(res.coins)) return Math.max(0, Math.round(res.coins));
    if (res.wallet && typeof res.wallet.coins === 'number' && isFinite(res.wallet.coins)) {
      return Math.max(0, Math.round(res.wallet.coins));
    }
    if (typeof res.balance === 'number' && isFinite(res.balance)) return Math.max(0, Math.round(res.balance));
    if (res.me && typeof res.me.coins === 'number' && isFinite(res.me.coins)) {
      return Math.max(0, Math.round(res.me.coins));
    }
    return null;
  }

  function extractCoinDeltaFromRes(res) {
    if (!res || typeof res !== 'object') return null;
    if (typeof res.coin_delta === 'number' && isFinite(res.coin_delta)) return Math.round(res.coin_delta);
    if (typeof res.delta_coins === 'number' && isFinite(res.delta_coins)) return Math.round(res.delta_coins);
    if (typeof res.coins_delta === 'number' && isFinite(res.coins_delta)) return Math.round(res.coins_delta);
    if (typeof res.delta_coin === 'number' && isFinite(res.delta_coin)) return Math.round(res.delta_coin);
    if (res.wallet && typeof res.wallet.delta === 'number' && isFinite(res.wallet.delta)) {
      return Math.round(res.wallet.delta);
    }
    return null;
  }

  function extractCoinReasonFromRes(res) {
    if (!res || typeof res !== 'object') return '';
    var raw = res.coin_reason || (res.data && res.data.coin_reason) || '';
    return typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  }

  function extractErrorFromRes(res) {
    if (!res || typeof res !== 'object') return '';
    var raw = res.error || (res.data && res.data.error) || res.message || '';
    return typeof raw === 'string' ? raw.trim() : '';
  }

  function estimateLocalCoinDelta(iWon, delta, isOnline, springBonus, bombCount) {
    if (!isOnline) return 0;
    var raw = Math.round(Math.abs(Number(delta) || 0) * 20);
    if (iWon) {
      var gain = raw + 60 + (springBonus ? 120 : 0) + (Number(bombCount) || 0) * 40;
      return Math.max(80, Math.min(2000, gain));
    }
    var loss = raw + 40;
    return -Math.max(60, Math.min(1500, loss));
  }

  function showToast(text, durationMs) {
    if (!dom.toast) return;
    if (ui.toastTimer) {
      clearTimeout(ui.toastTimer);
      ui.toastTimer = null;
    }
    dom.toast.textContent = text;
    dom.toast.classList.remove('hidden');
    void dom.toast.offsetWidth;
    ui.toastTimer = setTimeout(function () {
      dom.toast.classList.add('hidden');
      ui.toastTimer = null;
    }, durationMs || 2600);
  }

  function renderWalletUI(animatePop) {
    var coins = Math.max(0, Math.round(Number(walletState.coins) || 0));
    var showRelief = coins < RELIEF_THRESHOLD;

    if (dom.coinVal) {
      dom.coinVal.textContent = formatCoins(coins);
    }
    if (dom.coinPill) {
      dom.coinPill.classList.toggle('is-low', showRelief);
      if (animatePop) {
        dom.coinPill.classList.remove('pop');
        void dom.coinPill.offsetWidth;
        dom.coinPill.classList.add('pop');
      }
    }
    if (dom.topbar) {
      dom.topbar.classList.toggle('has-relief', showRelief);
    }
    if (dom.btnRelief) {
      dom.btnRelief.classList.toggle('hidden', !showRelief);
      dom.btnRelief.disabled = Boolean(walletState.claiming);
    }
    if (dom.lbReliefBtn) {
      dom.lbReliefBtn.classList.toggle('hidden', !showRelief);
      dom.lbReliefBtn.disabled = Boolean(walletState.claiming);
    }
    if (dom.settleReliefWrap) {
      dom.settleReliefWrap.classList.toggle('hidden', !showRelief || net.isSpectator);
    }
    if (dom.settleReliefBtn) {
      dom.settleReliefBtn.disabled = Boolean(walletState.claiming);
    }
  }

  function renderSettlementWalletUi() {
    if (dom.settleCoins && dom.settleCoinsText) {
      if (!net.isSpectator && walletState.hasSettlementCoins) {
        var reason = walletState.lastCoinReason || '';
        var balStr = formatCoins(walletState.coins);
        if (reason === 'AI_PRACTICE') {
          dom.settleCoinsText.textContent = '🤖 AI 练牌局 · 不计猫猫币（联机对战赢取 🪙）';
          dom.settleCoins.className = 'ddz-settle-coins is-neutral';
        } else if (reason === 'PENDING') {
          dom.settleCoinsText.textContent = '🪙 正在结算本局猫猫币…';
          dom.settleCoins.className = 'ddz-settle-coins is-neutral';
        } else if (reason === 'COOLDOWN' || reason === 'ROOM_COOLDOWN') {
          dom.settleCoinsText.textContent = '⏱️ 结算间隔过短，本局不计猫猫币 · 余额 ' + balStr;
          dom.settleCoins.className = 'ddz-settle-coins is-warn';
        } else if (reason === 'DAILY_CAP') {
          dom.settleCoinsText.textContent = '🌟 今日净赢已达 15,000 上限 · 余额 ' + balStr;
          dom.settleCoins.className = 'ddz-settle-coins is-warn';
        } else if (reason === 'SAME_IP_CAP') {
          dom.settleCoinsText.textContent = '🏠 同网络今日赢币次数已达上限 · 余额 ' + balStr;
          dom.settleCoins.className = 'ddz-settle-coins is-warn';
        } else if (reason === 'ERROR') {
          dom.settleCoinsText.textContent = walletState.lastCoinError || '本局未计入猫猫币';
          dom.settleCoins.className = 'ddz-settle-coins is-warn';
        } else {
          var d = Math.round(Number(walletState.lastCoinDelta) || 0);
          var sign = d >= 0 ? '+' : '-';
          dom.settleCoinsText.textContent =
            '🪙 ' + sign + formatCoins(Math.abs(d)) + ' 猫猫币 · 余额 ' + balStr;
          dom.settleCoins.className = 'ddz-settle-coins ' + (d >= 0 ? 'is-pos' : 'is-neg');
        }
      } else {
        dom.settleCoins.className = 'ddz-settle-coins hidden';
      }
    }
    var showRelief = !net.isSpectator && isReliefEligible();
    if (dom.settleReliefWrap) {
      dom.settleReliefWrap.classList.toggle('hidden', !showRelief);
    }
    if (dom.settleReliefBtn) {
      dom.settleReliefBtn.disabled = Boolean(walletState.claiming);
    }
  }

  function setCatCoins(nextCoins, opts) {
    var parsed = Math.max(0, Math.round(Number(nextCoins) || 0));
    var prev = walletState.coins;
    walletState.coins = parsed;
    stats.catCoins = parsed;
    if (!opts || opts.save !== false) {
      saveStats();
    }
    renderWalletUI(Boolean(opts && opts.animate && parsed !== prev));
    if (dom.settlementModal && !dom.settlementModal.classList.contains('hidden')) {
      renderSettlementWalletUi();
    }
    if (lbState.open && (!opts || opts.refreshLbUi !== false)) {
      renderLeaderboardModal();
    }
  }

  function syncWalletFromSdk(force) {
    var pid = getActivePlayerId();
    if (!force && walletState.synced && walletState.lastSyncedPid === pid) {
      return Promise.resolve(walletState.coins);
    }
    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.wallet !== 'function') {
      renderWalletUI(false);
      return Promise.resolve(walletState.coins);
    }
    var seq = ++walletState.syncSeq;
    try {
      return Promise.resolve(SDK.leaderboard.wallet(pid))
        .then(function (res) {
          if (seq !== walletState.syncSeq) return walletState.coins;
          if (res && res.ok) {
            var syncedCoins = extractCoinsFromRes(res);
            if (syncedCoins !== null) {
              walletState.synced = true;
              walletState.lastSyncedPid = pid;
              setCatCoins(syncedCoins, { animate: false });
            }
          }
          return walletState.coins;
        })
        .catch(function () {
          return walletState.coins;
        });
    } catch (_e) {
      return Promise.resolve(walletState.coins);
    }
  }

  function handleClaimRelief() {
    if (walletState.claiming || !isReliefEligible()) {
      renderWalletUI(false);
      return Promise.resolve(false);
    }
    walletState.claiming = true;
    renderWalletUI(false);

    function finishSuccess(finalCoins) {
      setCatCoins(finalCoins, { animate: true });
      playSfx('coin');
      triggerPetReaction('happy', 2600);
      showToast('🪙 已领取 1,000 猫猫救济金！', 2800);
      if (lbState.open) {
        loadLeaderboard(lbState.board, lbState.scope);
      }
      return true;
    }

    function finishOfflineFallback() {
      if (!isReliefEligible()) return false;
      return finishSuccess(walletState.coins + RELIEF_AMOUNT);
    }

    var done = function (ok) {
      walletState.claiming = false;
      renderWalletUI(false);
      if (dom.settlementModal && !dom.settlementModal.classList.contains('hidden')) {
        renderSettlementWalletUi();
      }
      return ok;
    };

    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.claimRelief !== 'function') {
      return Promise.resolve(done(finishOfflineFallback()));
    }

    var payload = {
      player_id: getActivePlayerId(),
      player_name: selfProfile.nick || '小黑猫',
      breed: selfProfile.breed || 'black',
    };

    try {
      return Promise.resolve(SDK.leaderboard.claimRelief(payload))
        .then(function (res) {
          if (res && res.ok) {
            var nextCoins = extractCoinsFromRes(res);
            var granted = nextCoins !== null ? nextCoins : walletState.coins + RELIEF_AMOUNT;
            return done(finishSuccess(granted));
          }
          if (!res || res.offline) {
            return done(finishOfflineFallback());
          }
          var serverCoins = extractCoinsFromRes(res);
          if (serverCoins !== null) {
            setCatCoins(serverCoins, { animate: false });
          }
          showToast(
            (typeof res.error === 'string' && res.error) || '余额低于 1,000 猫猫币时才可领取救济金喵~',
            2600,
          );
          return done(false);
        })
        .catch(function () {
          return done(finishOfflineFallback());
        });
    } catch (_e) {
      return Promise.resolve(done(finishOfflineFallback()));
    }
  }

  function saveStats() {
    ensureLocalPlayerId();
    stats.catCoins = Math.max(0, Math.round(Number(walletState.coins) || 0));
    stats.muted = soundMuted;
    stats.sortMode = ui.sortMode;
    stats.layoutMode = ui.layoutMode;
    stats.fourColor = ui.fourColor;
    stats.aiStyle = ui.aiStyle;
    stats.aiFallback = Boolean(net.aiFallbackEnabled);
    renderStatsMini();
    if (!SDK || !SDK.storage || typeof SDK.storage.set !== 'function') return;
    try {
      Promise.resolve(SDK.storage.set(STORAGE_KEY, Object.assign({}, stats))).catch(function () {});
    } catch (_e) {}
  }

  function isActiveMultiplayerRound() {
    if (!net.live || !net.room) return false;
    if (game.phase !== 'bidding' && game.phase !== 'playing') return false;
    return (
      game.hands[0].length > 0 ||
      game.hands[1].length > 0 ||
      game.hands[2].length > 0 ||
      game.remoteCounts[0] > 0 ||
      game.remoteCounts[1] > 0 ||
      game.remoteCounts[2] > 0
    );
  }

  function triggerPetReaction(action, durationMs) {
    if (!SDK || !SDK.pet || typeof SDK.pet.react !== 'function') return;
    try {
      Promise.resolve(SDK.pet.react(action, { durationMs: durationMs || 2400 })).catch(function () {});
    } catch (_e) {}
  }

  function viewBaseSeat() {
    return net.mySeat >= 0 ? net.mySeat : 0;
  }

  function seatToVpos(seat) {
    return (seat - viewBaseSeat() + 3) % 3;
  }

  function vposToSeat(vpos) {
    return (viewBaseSeat() + vpos) % 3;
  }

  function getSeatHandCount(seat) {
    if (net.live && !net.isHost && seat !== net.mySeat) {
      return game.remoteCounts[seat] || 0;
    }
    return game.hands[seat] ? game.hands[seat].length : 0;
  }

  function getMyHand() {
    if (net.mySeat < 0) return [];
    return game.hands[net.mySeat] || [];
  }

  function getSelectedCardIds() {
    var hand = getMyHand();
    var out = [];
    for (var i = 0; i < hand.length; i++) {
      if (ui.selected[hand[i]]) out.push(hand[i]);
    }
    return out;
  }

  function clearSelection() {
    ui.selected = {};
    ui.hintCache = [];
    ui.hintIndex = 0;
  }

  function clearAiTimer() {
    if (ui.aiTimer !== null) {
      clearTimeout(ui.aiTimer);
      ui.aiTimer = null;
    }
  }

  // =========================================================================
  // TURN COUNTDOWN CLOCK (15s BID / 25s PLAY) + TIMEOUT & AFK 托管
  // =========================================================================

  function clearAutoPlayTimer() {
    if (turnClock.autoPlayTimerId !== null) {
      clearTimeout(turnClock.autoPlayTimerId);
      turnClock.autoPlayTimerId = null;
    }
  }

  function clearRemoteTimeoutTimer() {
    if (turnClock.remoteTimerId !== null) {
      clearTimeout(turnClock.remoteTimerId);
      turnClock.remoteTimerId = null;
    }
  }

  function stopTurnClock() {
    if (turnClock.intervalId !== null) {
      clearInterval(turnClock.intervalId);
      turnClock.intervalId = null;
    }
    clearRemoteTimeoutTimer();
    clearAutoPlayTimer();
    turnClock.active = false;
    turnClock.seat = -1;
    turnClock.phase = '';
    turnClock.roundNo = 0;
    turnClock.turnSerial = -1;
    turnClock.durationSec = 0;
    turnClock.deadlineMs = 0;
    turnClock.remainingSec = 0;
    turnClock.lastTickSec = -1;
    turnClock.timeoutFired = false;
    turnClock.autoPlayFiredSerial = -1;
    renderTurnClockUI();
  }

  function resetAfkState() {
    clearAutoPlayTimer();
    afk.autoPlayMode = false;
    afk.consecutiveTimeouts = 0;
    turnClock.autoPlayFiredSerial = -1;
    renderAfkUI();
  }

  function getCurrentRoomKey() {
    if (!net.room) return 'solo';
    var rid =
      (typeof net.room.roomId === 'string' && net.room.roomId.trim()) ||
      (typeof net.room.roomCode === 'string' && net.room.roomCode.trim()) ||
      '';
    return 'room:' + (rid || 'default');
  }

  function pickSmallestLegalPlay(handIds) {
    if (!Array.isArray(handIds) || handIds.length === 0) return [];
    var sorted = R.sortCardIds(handIds, 'rank');
    if (sorted.length > 0) {
      var smallestId = sorted[sorted.length - 1];
      if (R.resolvePlayAgainst([smallestId], null)) {
        return [smallestId];
      }
    }
    var moves = R.generateLegalMoves(handIds, null);
    if (moves && moves.length > 0 && moves[0].cardIds && moves[0].cardIds.length > 0) {
      return moves[0].cardIds;
    }
    return [handIds[0]];
  }

  function pickSmartAutoPlay(seat) {
    var handIds = seat === net.mySeat ? getMyHand() : (game.hands[seat] || []);
    if (!handIds || handIds.length === 0) return { action: 'pass', cardIds: [] };
    var prevPlay = game.lastPlaySeat === seat ? null : game.lastPlay;
    var res = R.decideAiPlay({
      seat: seat,
      handIds: handIds,
      prevPlay: prevPlay,
      lastPlaySeat: game.lastPlaySeat,
      landlordSeat: game.landlordSeat,
      handCounts: [getSeatHandCount(0), getSeatHandCount(1), getSeatHandCount(2)],
    });
    if (res && res.action === 'play' && Array.isArray(res.cardIds) && res.cardIds.length > 0) {
      if (R.resolvePlayAgainst(res.cardIds, prevPlay)) {
        return { action: 'play', cardIds: res.cardIds };
      }
    }
    if (!prevPlay) {
      return { action: 'play', cardIds: pickSmallestLegalPlay(handIds) };
    }
    return { action: 'pass', cardIds: [] };
  }

  function renderAfkUI() {
    var isPlayer = !net.isSpectator && !net.isStandby && net.mySeat >= 0;
    var inActiveRound = game.phase === 'bidding' || game.phase === 'playing';
    if (dom.btnAfk) {
      dom.btnAfk.classList.toggle('hidden', !isPlayer);
      dom.btnAfk.classList.toggle('is-active', Boolean(afk.autoPlayMode));
      dom.btnAfk.textContent = afk.autoPlayMode ? '🤖 托管中' : '🤖 托管';
      dom.btnAfk.title = afk.autoPlayMode
        ? '点击取消 AI 托管代打'
        : '开启 AI 托管代打（连续 2 次超时也会自动开启）';
    }
    if (dom.afkBanner) {
      dom.afkBanner.classList.toggle('hidden', !(isPlayer && inActiveRound && afk.autoPlayMode));
    }
  }

  function setAutoPlayMode(enabled, notify) {
    var next = Boolean(enabled);
    if (next && (net.isSpectator || net.isStandby || net.mySeat < 0)) return;
    afk.autoPlayMode = next;
    if (!next) {
      afk.consecutiveTimeouts = 0;
      clearAutoPlayTimer();
      turnClock.autoPlayFiredSerial = -1;
    }
    renderAfkUI();
    if (notify) {
      playSfx('flick');
      showToast(
        next ? '🤖 已开启托管代打，轮到你时自动出牌' : '🐾 已取消托管，恢复手动出牌',
        2100,
      );
    }
    if (next) {
      scheduleAutoPlayIfNeeded();
    }
  }

  function onManualPlayerAction(silent) {
    afk.consecutiveTimeouts = 0;
    if (afk.autoPlayMode) {
      afk.autoPlayMode = false;
      clearAutoPlayTimer();
      turnClock.autoPlayFiredSerial = -1;
      renderAfkUI();
      if (!silent) {
        showToast('🐾 已取消托管，恢复手动出牌', 1900);
      }
    }
  }

  function renderTurnClockUI() {
    var active = Boolean(turnClock.active && turnClock.durationSec > 0);
    var remainSec = active ? Math.max(0, turnClock.remainingSec) : 0;
    var isUrgent = active && remainSec <= 5;
    var remainMs = active ? Math.max(0, turnClock.deadlineMs - Date.now()) : 0;
    var pct = active ? Math.max(0, Math.min(1, remainMs / (turnClock.durationSec * 1000))) : 0;

    if (dom.turnClock) {
      dom.turnClock.classList.toggle('hidden', !active);
      dom.turnClock.classList.toggle('is-urgent', isUrgent);
    }
    if (dom.turnClockVal && active) {
      dom.turnClockVal.textContent = remainSec + 's';
    }
    if (dom.turnClockFill && active) {
      dom.turnClockFill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    }
    if (dom.turnClockArc && active) {
      var offset = CLOCK_RING_CIRCUMFERENCE * (1 - pct);
      dom.turnClockArc.style.strokeDashoffset = offset.toFixed(2);
    }

    // Remote human opponent seat badge glow
    for (var vpos = 1; vpos <= 2; vpos++) {
      var seatEl = dom.seats[vpos];
      if (!seatEl) continue;
      var seatClockEl = seatEl.querySelector('[data-slot="clock"]');
      if (!seatClockEl) continue;
      var seat = vposToSeat(vpos);
      var prof = seatProfiles[seat];
      var showOnSeat = Boolean(
        active &&
        seat === turnClock.seat &&
        seat !== net.mySeat &&
        prof &&
        prof.isHuman,
      );
      seatClockEl.classList.toggle('hidden', !showOnSeat);
      seatClockEl.classList.toggle('is-urgent', showOnSeat && isUrgent);
      if (showOnSeat) {
        seatClockEl.textContent = '⏰ ' + remainSec + 's';
      }
    }
  }

  function handleLocalTurnTimeout(snapRound, snapPhase, snapSeat, snapSerial) {
    if (
      game.roundNo !== snapRound ||
      game.phase !== snapPhase ||
      game.turn !== snapSeat ||
      game.turnSerial !== snapSerial ||
      game.redealing ||
      net.isSpectator ||
      net.isStandby ||
      snapSeat !== net.mySeat
    ) {
      return;
    }

    afk.consecutiveTimeouts += 1;
    turnClock.autoPlayFiredSerial = snapSerial;
    var enteredAfk = false;
    if (!afk.autoPlayMode && afk.consecutiveTimeouts >= AFK_TIMEOUT_THRESHOLD) {
      afk.autoPlayMode = true;
      enteredAfk = true;
      renderAfkUI();
      showToast('🤖 连续 2 次超时，已自动开启托管代打喵~', 2800);
    }

    if (snapPhase === 'bidding') {
      showSeatSpeech(snapSeat, enteredAfk ? '🤖 超时自动不叫 · 已托管' : '⏰ 超时自动不叫', 2000);
      executeBid(snapSeat, 0);
      return;
    }

    if (snapPhase === 'playing') {
      var prevPlay = game.lastPlaySeat === snapSeat ? null : game.lastPlay;
      if (!prevPlay) {
        var hand = getMyHand();
        var autoCards = pickSmallestLegalPlay(hand);
        if (autoCards.length > 0) {
          showSeatSpeech(snapSeat, enteredAfk ? '🤖 超时自动出牌 · 已托管' : '⏰ 超时自动出最小牌', 2000);
          executePlay(snapSeat, autoCards);
        }
      } else {
        showSeatSpeech(snapSeat, enteredAfk ? '🤖 超时自动不出 · 已托管' : '⏰ 超时自动不出', 2000);
        executePass(snapSeat);
      }
    }
  }

  function handleRemoteHostTimeout(snapRound, snapPhase, snapSeat, snapSerial) {
    if (
      !net.live ||
      !net.isHost ||
      game.roundNo !== snapRound ||
      game.phase !== snapPhase ||
      game.turn !== snapSeat ||
      game.turnSerial !== snapSerial ||
      game.redealing ||
      snapSeat === net.mySeat ||
      !seatProfiles[snapSeat] ||
      !seatProfiles[snapSeat].isHuman
    ) {
      return;
    }

    if (snapPhase === 'bidding') {
      showSeatSpeech(snapSeat, '⏰ 超时自动不叫', 2000);
      executeBid(snapSeat, 0);
      return;
    }

    if (snapPhase === 'playing') {
      var prevPlay = game.lastPlaySeat === snapSeat ? null : game.lastPlay;
      if (!prevPlay) {
        var autoCards = pickSmallestLegalPlay(game.hands[snapSeat]);
        if (autoCards.length > 0) {
          showSeatSpeech(snapSeat, '⏰ 超时自动出牌', 2000);
          executePlay(snapSeat, autoCards);
        }
      } else {
        showSeatSpeech(snapSeat, '⏰ 超时自动不出', 2000);
        executePass(snapSeat);
      }
    }
  }

  function scheduleAutoPlayIfNeeded() {
    clearAutoPlayTimer();
    if (!afk.autoPlayMode) return;
    if (net.isSpectator || net.isStandby || net.mySeat < 0) return;
    if (game.redealing || (game.phase !== 'bidding' && game.phase !== 'playing')) return;
    if (game.turn !== net.mySeat) return;
    if (turnClock.autoPlayFiredSerial === game.turnSerial) return;
    if (game.phase === 'playing' && getMyHand().length === 0) return;

    var snapRound = game.roundNo;
    var snapPhase = game.phase;
    var snapSeat = game.turn;
    var snapSerial = game.turnSerial;

    turnClock.autoPlayTimerId = setTimeout(function () {
      turnClock.autoPlayTimerId = null;
      if (
        !afk.autoPlayMode ||
        game.redealing ||
        game.roundNo !== snapRound ||
        game.phase !== snapPhase ||
        game.turn !== snapSeat ||
        game.turnSerial !== snapSerial ||
        net.isSpectator ||
        net.isStandby ||
        snapSeat !== net.mySeat
      ) {
        return;
      }
      turnClock.autoPlayFiredSerial = snapSerial;
      if (snapPhase === 'bidding') {
        showSeatSpeech(snapSeat, '🤖 托管：不叫', 1600);
        executeBid(snapSeat, 0);
      } else if (snapPhase === 'playing') {
        var pick = pickSmartAutoPlay(snapSeat);
        if (pick.action === 'play' && pick.cardIds.length > 0) {
          executePlay(snapSeat, pick.cardIds);
        } else {
          executePass(snapSeat);
        }
      }
    }, AUTO_PLAY_DELAY_MS);
  }

  function tickTurnClock() {
    if (!turnClock.active) return;
    var remainMs = Math.max(0, turnClock.deadlineMs - Date.now());
    var nextSec = Math.ceil(remainMs / 1000);
    turnClock.remainingSec = nextSec;

    var isMyTurn = !net.isSpectator && !net.isStandby && turnClock.seat === net.mySeat;
    if (isMyTurn && nextSec >= 1 && nextSec <= 5 && nextSec !== turnClock.lastTickSec) {
      turnClock.lastTickSec = nextSec;
      playSfx('tick');
    }

    renderTurnClockUI();

    if (remainMs <= 0 && !turnClock.timeoutFired) {
      if (isMyTurn) {
        turnClock.timeoutFired = true;
        if (turnClock.intervalId !== null) {
          clearInterval(turnClock.intervalId);
          turnClock.intervalId = null;
        }
        handleLocalTurnTimeout(
          turnClock.roundNo,
          turnClock.phase,
          turnClock.seat,
          turnClock.turnSerial,
        );
      } else if (net.live && net.isHost) {
        if (Date.now() >= turnClock.deadlineMs + REMOTE_TIMEOUT_GRACE_SECONDS * 1000) {
          turnClock.timeoutFired = true;
          clearRemoteTimeoutTimer();
          if (turnClock.intervalId !== null) {
            clearInterval(turnClock.intervalId);
            turnClock.intervalId = null;
          }
          handleRemoteHostTimeout(
            turnClock.roundNo,
            turnClock.phase,
            turnClock.seat,
            turnClock.turnSerial,
          );
        }
      } else {
        turnClock.timeoutFired = true;
        if (turnClock.intervalId !== null) {
          clearInterval(turnClock.intervalId);
          turnClock.intervalId = null;
        }
      }
    }
  }

  function syncTurnClock() {
    var inPhase = (game.phase === 'bidding' || game.phase === 'playing') && !game.redealing;
    var curSeat = game.turn;
    var prof = curSeat >= 0 && curSeat <= 2 ? seatProfiles[curSeat] : null;
    var shouldRun = Boolean(inPhase && prof && prof.isHuman);

    if (!shouldRun) {
      if (turnClock.active || turnClock.remoteTimerId !== null || turnClock.autoPlayTimerId !== null) {
        stopTurnClock();
      } else {
        renderTurnClockUI();
      }
      return;
    }

    var sameTurn =
      turnClock.active &&
      turnClock.roundNo === game.roundNo &&
      turnClock.phase === game.phase &&
      turnClock.seat === curSeat &&
      turnClock.turnSerial === game.turnSerial;

    if (sameTurn) {
      renderTurnClockUI();
      if (afk.autoPlayMode && turnClock.autoPlayTimerId === null) {
        scheduleAutoPlayIfNeeded();
      }
      return;
    }

    // Start fresh turn countdown
    stopTurnClock();
    var dur = game.phase === 'bidding' ? BID_TURN_SECONDS : PLAY_TURN_SECONDS;
    turnClock.active = true;
    turnClock.seat = curSeat;
    turnClock.phase = game.phase;
    turnClock.roundNo = game.roundNo;
    turnClock.turnSerial = game.turnSerial;
    turnClock.durationSec = dur;
    turnClock.deadlineMs = Date.now() + dur * 1000;
    turnClock.remainingSec = dur;
    turnClock.lastTickSec = -1;
    turnClock.timeoutFired = false;

    turnClock.intervalId = setInterval(tickTurnClock, 150);

    // Host grace fallback for remote human guests (duration + 3s) so online table can NEVER deadlock
    if (net.live && net.isHost && curSeat !== net.mySeat && prof.isHuman) {
      var snapR = game.roundNo;
      var snapP = game.phase;
      var snapS = curSeat;
      var snapSerial = game.turnSerial;
      turnClock.remoteTimerId = setTimeout(function () {
        turnClock.remoteTimerId = null;
        handleRemoteHostTimeout(snapR, snapP, snapS, snapSerial);
      }, (dur + REMOTE_TIMEOUT_GRACE_SECONDS) * 1000);
    }

    renderTurnClockUI();
    scheduleAutoPlayIfNeeded();
  }

  function showVfx(icon, text, styleClass, durationMs) {
    if (ui.vfxTimer) {
      clearTimeout(ui.vfxTimer);
      ui.vfxTimer = null;
    }
    dom.vfxIcon.textContent = icon;
    dom.vfxText.textContent = text;
    dom.vfxBanner.className = 'ddz-vfx-banner' + (styleClass ? ' ' + styleClass : '');
    void dom.vfxBanner.offsetWidth;
    ui.vfxTimer = setTimeout(function () {
      dom.vfxBanner.classList.add('hidden');
      ui.vfxTimer = null;
    }, durationMs || 1450);
  }

  function showSeatSpeech(seat, text, durationMs) {
    if (seat < 0 || seat > 2) return;
    var vpos = seatToVpos(seat);
    var seatEl = dom.seats[vpos];
    if (!seatEl) return;
    var bubble = seatEl.querySelector('[data-slot="speech"]');
    if (!bubble) return;
    if (ui.speechTimers[vpos]) clearTimeout(ui.speechTimers[vpos]);
    bubble.textContent = text;
    bubble.classList.remove('hidden');
    ui.speechTimers[vpos] = setTimeout(function () {
      bubble.classList.add('hidden');
      delete ui.speechTimers[vpos];
    }, durationMs || 2200);
  }

  function popMultiplierChip() {
    dom.multPill.classList.remove('pop');
    void dom.multPill.offsetWidth;
    dom.multPill.classList.add('pop');
  }

  // =========================================================================
  // ONLINE ROOM NORMALIZATION & STRANGER-SAFE RELAY
  // =========================================================================

  function normalizeRoomMembers(room) {
    if (!room) return [];
    var list = [];
    if (Array.isArray(room.members) && room.members.length > 0) {
      for (var i = 0; i < room.members.length && list.length < 4; i++) {
        var m = room.members[i];
        if (!m || typeof m !== 'object') continue;
        var isSelfMem = Boolean(m.isSelf || (room.self && m.uid === room.self.uid));
        var mAvatar =
          typeof m.avatarDataUrl === 'string' && m.avatarDataUrl.indexOf('data:image/') === 0
            ? m.avatarDataUrl
            : isSelfMem
              ? selfProfile.avatarDataUrl
              : '';
        list.push({
          uid: String(m.uid || 'm' + i),
          nick: (typeof m.nick === 'string' && m.nick.trim()) || (isSelfMem ? selfProfile.nick : '猫咪' + (i + 1)),
          breed: (typeof m.breed === 'string' && m.breed.trim()) || (isSelfMem ? selfProfile.breed : AI_PROFILES[i % 4].breed),
          avatarDataUrl: mAvatar,
          isSelf: isSelfMem,
          isHost: Boolean(m.isHost || m.role === 'host'),
        });
      }
      list.sort(function (a, b) {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
      });
      return list;
    }

    var selfIsHost = room.role !== 'guest';
    var selfItem = {
      uid: String((room.self && room.self.uid) || (selfIsHost ? 'host' : 'guest')),
      nick: (room.self && room.self.nick) || selfProfile.nick,
      breed: (room.self && room.self.breed) || selfProfile.breed,
      avatarDataUrl:
        room.self && typeof room.self.avatarDataUrl === 'string' && room.self.avatarDataUrl.indexOf('data:image/') === 0
          ? room.self.avatarDataUrl
          : selfProfile.avatarDataUrl,
      isSelf: true,
      isHost: selfIsHost,
    };
    var peerItem = room.peer
      ? {
          uid: String(room.peer.uid || (selfIsHost ? 'guest' : 'host')),
          nick: room.peer.nick || '好友猫',
          breed: room.peer.breed || (selfProfile.breed === 'orange-tabby' ? 'calico' : 'orange-tabby'),
          avatarDataUrl:
            typeof room.peer.avatarDataUrl === 'string' && room.peer.avatarDataUrl.indexOf('data:image/') === 0
              ? room.peer.avatarDataUrl
              : '',
          isSelf: false,
          isHost: !selfIsHost,
        }
      : null;

    if (selfIsHost) {
      list.push(selfItem);
      if (peerItem) list.push(peerItem);
    } else {
      if (peerItem) list.push(peerItem);
      list.push(selfItem);
    }
    return list;
  }

  function assignSeatsFromRoom() {
    var usedBreeds = {};
    net.standbyMembers = [];
    net.isStandby = false;
    net.standbyReplaceSeat = -1;

    if (!net.live || !net.room) {
      net.isHost = net.room ? net.room.role !== 'guest' : true;
      net.mySeat = 0;
      net.isSpectator = false;
      net.members = net.room ? normalizeRoomMembers(net.room) : [];
      net.seatHumanIndex = [0, -1, -1];
      usedBreeds[selfProfile.breed] = true;
      seatProfiles[0] = {
        nick: selfProfile.nick,
        origNick: selfProfile.nick,
        breed: selfProfile.breed,
        avatarDataUrl: selfProfile.avatarDataUrl,
        isHuman: true,
        wasHuman: true,
        aiTakeover: false,
        uid: 'self',
        origUid: 'self',
      };
      var aiCursor = 1;
      for (var s = 1; s < 3; s++) {
        var prof = AI_PROFILES[aiCursor % AI_PROFILES.length];
        while (usedBreeds[prof.breed] && aiCursor < 8) {
          aiCursor++;
          prof = AI_PROFILES[aiCursor % AI_PROFILES.length];
        }
        aiCursor++;
        usedBreeds[prof.breed] = true;
        var aiName = prof.nick + ' AI';
        seatProfiles[s] = {
          nick: aiName,
          origNick: aiName,
          breed: prof.breed,
          avatarDataUrl: '',
          isHuman: false,
          wasHuman: false,
          aiTakeover: false,
          uid: '',
          origUid: '',
        };
      }
      return;
    }

    var members = normalizeRoomMembers(net.room);
    net.members = members;
    net.isHost = net.room.role !== 'guest';

    var seatMap = [-1, -1, -1];
    for (var mi = 0; mi < Math.min(3, members.length); mi++) {
      seatMap[mi] = mi;
    }
    net.seatHumanIndex = seatMap;

    var mySeatFound = -1;
    for (var si = 0; si < 3; si++) {
      var mIdx = seatMap[si];
      if (mIdx >= 0 && members[mIdx]) {
        var mem = members[mIdx];
        usedBreeds[mem.breed] = true;
        seatProfiles[si] = {
          nick: mem.nick,
          origNick: mem.nick,
          breed: mem.breed,
          avatarDataUrl: mem.avatarDataUrl,
          isHuman: true,
          wasHuman: true,
          aiTakeover: false,
          uid: mem.uid,
          origUid: mem.uid,
        };
        if (mem.isSelf) mySeatFound = si;
      } else {
        var fb = AI_PROFILES[(si + 1) % AI_PROFILES.length];
        if (usedBreeds[fb.breed]) fb = { nick: '布偶猫', breed: 'ragdoll' };
        usedBreeds[fb.breed] = true;
        var fbName = fb.nick + ' AI';
        seatProfiles[si] = {
          nick: fbName,
          origNick: fbName,
          breed: fb.breed,
          avatarDataUrl: '',
          isHuman: false,
          wasHuman: false,
          aiTakeover: false,
          uid: '',
          origUid: '',
        };
      }
    }
    net.mySeat = mySeatFound;
    net.isSpectator = mySeatFound < 0;
  }

  function buildHostStatePacket() {
    return {
      t: 'v_ddz_st',
      r: game.roundNo,
      ph: game.phase,
      tu: game.turn,
      bf: game.bidFirstSeat,
      mb: game.maxBid,
      mh: game.maxBidSeat,
      ll: game.landlordSeat,
      bc: game.baseCall,
      bm: game.multiplier,
      kt: game.kittyRevealed ? game.kitty.slice() : [],
      hc: [game.hands[0].length, game.hands[1].length, game.hands[2].length],
      sm: net.seatHumanIndex.slice(),
      tk: [
        seatProfiles[0].aiTakeover ? 1 : 0,
        seatProfiles[1].aiTakeover ? 1 : 0,
        seatProfiles[2].aiTakeover ? 1 : 0,
      ],
      ai: [
        seatProfiles[0].isHuman ? 0 : 1,
        seatProfiles[1].isHuman ? 0 : 1,
        seatProfiles[2].isHuman ? 0 : 1,
      ],
      lp: game.lastPlay && Array.isArray(game.lastPlay.cardIds) ? game.lastPlay.cardIds.slice() : [],
      lps: game.lastPlaySeat,
    };
  }

  function broadcastHostTakeoverFlags() {
    if (!net.live || !net.isHost) return;
    sendVisitPayload({
      t: 'v_ddz_tk',
      r: game.roundNo,
      tk: [
        seatProfiles[0].aiTakeover ? 1 : 0,
        seatProfiles[1].aiTakeover ? 1 : 0,
        seatProfiles[2].aiTakeover ? 1 : 0,
      ],
      ai: [
        seatProfiles[0].isHuman ? 0 : 1,
        seatProfiles[1].isHuman ? 0 : 1,
        seatProfiles[2].isHuman ? 0 : 1,
      ],
    });
  }

  function unicastStandbyPacket(uid, replaceSeat) {
    if (!net.live || !net.isHost || !uid) return;
    sendVisitPayload(
      {
        t: 'v_ddz_sb',
        r: game.roundNo,
        ai: typeof replaceSeat === 'number' ? replaceSeat : -1,
      },
      uid,
    );
  }

  function clearSyncRetry() {
    if (net.syncRetryTimer) {
      clearTimeout(net.syncRetryTimer);
      net.syncRetryTimer = null;
    }
    net.syncRetryCount = 0;
  }

  function requestGuestSyncWithRetry() {
    clearSyncRetry();
    if (!net.live || net.isHost || !net.room) return;
    sendVisitPayload({ t: 'v_ddz_syn', s: net.mySeat });
    var scheduleNext = function () {
      if (!net.live || net.isHost || !net.room) {
        clearSyncRetry();
        return;
      }
      if (net.syncRetryCount >= 6) {
        clearSyncRetry();
        return;
      }
      net.syncRetryTimer = setTimeout(function () {
        net.syncRetryTimer = null;
        if (!net.live || net.isHost || !net.room) {
          clearSyncRetry();
          return;
        }
        net.syncRetryCount += 1;
        sendVisitPayload({ t: 'v_ddz_syn', s: net.mySeat });
        scheduleNext();
      }, 2500);
    };
    scheduleNext();
  }

  function clearActionInFlight() {
    if (net.actionInFlightTimer) {
      clearTimeout(net.actionInFlightTimer);
      net.actionInFlightTimer = null;
    }
    net.actionInFlight = false;
  }

  function beginActionInFlight() {
    net.actionInFlight = true;
    if (net.actionInFlightTimer) {
      clearTimeout(net.actionInFlightTimer);
    }
    net.actionInFlightTimer = setTimeout(function () {
      net.actionInFlightTimer = null;
      if (net.actionInFlight) {
        net.actionInFlight = false;
        renderCenterHub();
        renderActionButtons();
      }
    }, 2500);
    renderCenterHub();
    renderActionButtons();
  }

  function reconcileActiveRoundMembers(nextRoom) {
    var members = normalizeRoomMembers(nextRoom);
    var wasHost = net.isHost;
    var nowHost = nextRoom.role !== 'guest';
    net.members = members;
    net.isHost = nowHost;

    // P0 Host Migration recovery: a Guest promoted to Host never held other seats' private hands.
    // Cleanly restart the round preserving existing match scores, coins, and round counter.
    var otherSeatsHaveEmptyHands = false;
    for (var hs = 0; hs < 3; hs++) {
      if (hs === net.mySeat) continue;
      if (!Array.isArray(game.hands[hs]) || game.hands[hs].length === 0) {
        otherSeatsHaveEmptyHands = true;
        break;
      }
    }
    if (nowHost && (!wasHost || otherSeatsHaveEmptyHands)) {
      clearSyncRetry();
      clearActionInFlight();
      startNewRound(false);
      showToast('房主已切换，已为你无损重开本局（保留积分）', 3200);
      showVfx('🔄', '房主已切换，已为你无损重开本局（保留积分）', 'combo', 3000);
      return;
    }

    var byUid = {};
    for (var i = 0; i < members.length; i++) {
      byUid[members[i].uid] = members[i];
    }

    var seatedUids = {};
    var needTkSync = false;
    var needAiUnblock = false;
    var reconnected = [];

    for (var s = 0; s < 3; s++) {
      var sp = seatProfiles[s];
      if (!sp || !sp.wasHuman || !sp.origUid) continue;
      seatedUids[sp.origUid] = s;
      var found = byUid[sp.origUid];
      if (found) {
        sp.nick = found.nick;
        sp.origNick = found.nick;
        sp.breed = found.breed;
        if (found.avatarDataUrl) sp.avatarDataUrl = found.avatarDataUrl;
        if (sp.aiTakeover) {
          sp.aiTakeover = false;
          sp.isHuman = true;
          needTkSync = true;
          reconnected.push({ seat: s, uid: found.uid });
          showSeatSpeech(s, '🎉 ' + sp.nick + ' 重连归位！', 2400);
        }
      } else {
        if (sp.isHuman || !sp.aiTakeover) {
          sp.isHuman = false;
          sp.aiTakeover = true;
          needTkSync = true;
          showSeatSpeech(s, '🤖 ' + (sp.origNick || sp.nick) + ' 离房，AI 自动托管续打', 2600);
          if (net.isHost && game.turn === s) {
            needAiUnblock = true;
          }
        }
      }
    }

    // Build list of available AI seats (prefer native AI before takeover AI)
    var availAiSeats = [];
    for (var a1 = 0; a1 < 3; a1++) {
      if (!seatProfiles[a1].isHuman && !seatProfiles[a1].aiTakeover) availAiSeats.push(a1);
    }
    for (var a2 = 0; a2 < 3; a2++) {
      if (!seatProfiles[a2].isHuman && seatProfiles[a2].aiTakeover) availAiSeats.push(a2);
    }

    var prevStandbySet = {};
    for (var ps = 0; ps < net.standbyMembers.length; ps++) {
      prevStandbySet[net.standbyMembers[ps].uid] = true;
    }

    var nextStandby = [];
    var newlyJoined = [];
    var aiCursor = 0;
    for (var m = 0; m < members.length; m++) {
      var mem = members[m];
      if (typeof seatedUids[mem.uid] === 'number') continue;
      var repSeat = aiCursor < availAiSeats.length ? availAiSeats[aiCursor++] : -1;
      var entry = {
        uid: mem.uid,
        nick: mem.nick,
        breed: mem.breed,
        replaceSeat: repSeat,
      };
      if (repSeat >= 0) {
        nextStandby.push(entry);
      }
      if (!prevStandbySet[mem.uid]) {
        newlyJoined.push(entry);
      }
    }
    net.standbyMembers = nextStandby;

    // If host was the ONLY seated human playing a 1-human + AI transition round, immediately
    // redeal a fresh hand so the newcomer joins with fresh cards (zero AI-hand inheritance, zero wait)!
    var activeHumanSeats = seatProfiles.filter(function (p) { return p.isHuman; }).length;
    if (net.isHost && activeHumanSeats <= 1 && nextStandby.length > 0 && newlyJoined.length > 0) {
      var joinedNames = newlyJoined.map(function (x) { return x.nick; }).join('、');
      startNewRound(true);
      showVfx('🎉', '真人牌友「' + joinedNames + '」加入，立刻重发全新真人局！', 'combo', 2800);
      return;
    }

    // Notify host + existing players & send live state to newly joined standby/spectator cats
    for (var nj = 0; nj < newlyJoined.length; nj++) {
      var newcomer = newlyJoined[nj];
      if (newcomer.replaceSeat >= 0) {
        var targetAi = seatProfiles[newcomer.replaceSeat];
        showVfx('🎉', newcomer.nick + ' 入房候补，下局接替 ' + (targetAi ? targetAi.nick : 'AI'), 'combo', 2200);
      }
      if (net.isHost) {
        unicastStandbyPacket(newcomer.uid, newcomer.replaceSeat);
        sendVisitPayload(buildHostStatePacket(), newcomer.uid);
      }
    }

    if (net.isHost) {
      for (var rc = 0; rc < reconnected.length; rc++) {
        var rItem = reconnected[rc];
        sendVisitPayload(
          {
            t: 'v_ddz_h',
            r: game.roundNo,
            s: rItem.seat,
            c: game.hands[rItem.seat].slice(),
          },
          rItem.uid,
        );
        sendVisitPayload(buildHostStatePacket(), rItem.uid);
      }
      if (needTkSync) broadcastHostTakeoverFlags();
      var curTurnProf = game.turn >= 0 && game.turn <= 2 ? seatProfiles[game.turn] : null;
      if (needAiUnblock || (curTurnProf && !curTurnProf.isHuman)) {
        scheduleAiIfNeeded();
      }
    }
  }

  function sendVisitPayload(payload, toUid) {
    if (!net.live || !net.room || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    try {
      var p = toUid ? SDK.visit.send(payload, { toUid: toUid }) : SDK.visit.send(payload);
      Promise.resolve(p).catch(function (err) {
        clearActionInFlight();
        var detail = (err && (err.msg || err.message || err.code)) || '';
        if (detail && (!payload || payload.t !== 'v_ddz_syn')) {
          showToast('⚠️ 同步受限：' + detail, 2600);
        }
        renderCenterHub();
        renderActionButtons();
      });
    } catch (_e) {
      clearActionInFlight();
    }
  }

  function unicastHandsFromHost() {
    if (!net.live || !net.isHost) return;
    for (var s = 0; s < 3; s++) {
      if (s === net.mySeat) continue;
      if (seatProfiles[s].isHuman && seatProfiles[s].uid) {
        sendVisitPayload(
          {
            t: 'v_ddz_h',
            r: game.roundNo,
            s: s,
            c: game.hands[s].slice(),
          },
          seatProfiles[s].uid,
        );
      }
    }
  }

  function broadcastHostRoundState() {
    if (!net.live || !net.isHost) return;
    unicastHandsFromHost();
    for (var sb = 0; sb < net.standbyMembers.length; sb++) {
      unicastStandbyPacket(net.standbyMembers[sb].uid, net.standbyMembers[sb].replaceSeat);
    }
    sendVisitPayload(buildHostStatePacket());
  }

  function broadcastHostBid(seat, bid, crownedLandlord) {
    if (!net.live || !net.isHost) return;
    if (crownedLandlord) {
      unicastHandsFromHost();
    }
    net.actionSeq += 1;
    sendVisitPayload({
      t: 'v_ddz_bid',
      r: game.roundNo,
      q: net.actionSeq,
      s: seat,
      b: bid,
      tu: game.turn,
      mb: game.maxBid,
      mh: game.maxBidSeat,
      ph: game.phase,
      ll: game.landlordSeat,
      bc: game.baseCall,
      bm: game.multiplier,
      kt: game.kittyRevealed ? game.kitty.slice() : [],
      hc: [game.hands[0].length, game.hands[1].length, game.hands[2].length],
    });
  }

  function broadcastHostPlay(seat, action, cards) {
    if (!net.live || !net.isHost) return;
    net.actionSeq += 1;
    var pkt = {
      t: 'v_ddz_act',
      r: game.roundNo,
      q: net.actionSeq,
      s: seat,
      a: action,
      nt: game.turn,
      bm: game.multiplier,
      lps: game.lastPlaySeat,
      hc: [game.hands[0].length, game.hands[1].length, game.hands[2].length],
      ro: game.phase === 'settlement' ? 1 : 0,
      w: game.winnerSeat,
      sp: game.springBonus || '',
    };
    if (cards && cards.length > 0) pkt.c = cards.slice();
    sendVisitPayload(pkt);
  }

  // =========================================================================
  // GAME ENGINE TRANSITIONS (Host Authoritative)
  // =========================================================================

  function resolvePeerNick(fromUid) {
    if (fromUid) {
      for (var i = 0; i < seatProfiles.length; i++) {
        var sp = seatProfiles[i];
        if (sp && (sp.origUid === fromUid || sp.uid === fromUid) && sp.nick) {
          return sp.nick;
        }
      }
      if (net.room) {
        var mems = normalizeRoomMembers(net.room);
        for (var j = 0; j < mems.length; j++) {
          if (mems[j].uid === fromUid && mems[j].nick) return mems[j].nick;
        }
      }
    }
    return '牌友猫';
  }

  function closeEmotePopover() {
    if (dom.emotesBox) dom.emotesBox.classList.remove('is-popover-open');
    if (dom.btnEmoteToggle) {
      dom.btnEmoteToggle.classList.remove('is-open');
      dom.btnEmoteToggle.setAttribute('aria-expanded', 'false');
    }
    if (dom.actionDock) dom.actionDock.classList.remove('has-emote-popover');
  }

  function startNewRound(incrementRound) {
    if (net.live && !net.isHost) {
      var now = Date.now();
      if (now < (ui.nrReqCooldownUntil || 0)) return;
      ui.nrReqCooldownUntil = now + 2500;
      sendVisitPayload({ t: 'v_ddz_nr' });
      showToast('已请求房主再来一局，等待发牌…', 2400);
      if (dom.btnNextRound) {
        dom.btnNextRound.disabled = true;
        dom.btnNextRound.textContent = '⏳ 已催房主开下一局…';
      }
      if (ui.nrReqResetTimer) clearTimeout(ui.nrReqResetTimer);
      ui.nrReqResetTimer = setTimeout(function () {
        ui.nrReqResetTimer = null;
        if (dom.btnNextRound && net.live && !net.isHost && game.phase === 'settlement') {
          dom.btnNextRound.disabled = false;
          dom.btnNextRound.textContent = '🔔 再来一局';
        }
      }, 2500);
      return;
    }

    if (ui.nrReqResetTimer) {
      clearTimeout(ui.nrReqResetTimer);
      ui.nrReqResetTimer = null;
    }
    ui.nrReqCooldownUntil = 0;
    clearAiTimer();
    clearActionInFlight();
    stopTurnClock();
    resetAfkState();
    dom.settlementModal.classList.add('hidden');
    if (incrementRound) game.roundNo += 1;

    clearSyncRetry();

    // Re-seat from latest room members on new round so standby real cats automatically take over AI seats!
    assignSeatsFromRoom();

    var dealt = R.dealNewRound();
    game.phase = 'bidding';
    game.redealing = false;
    game.turnSerial += 1;
    game.hands = dealt.hands;
    game.remoteCounts = [17, 17, 17];
    game.kitty = dealt.kitty;
    game.kittyRevealed = false;
    game.bidFirstSeat = (game.roundNo - 1) % 3;
    game.turn = game.bidFirstSeat;
    game.bidCount = 0;
    game.maxBid = 0;
    game.maxBidSeat = -1;
    game.bids = [-1, -1, -1];
    game.landlordSeat = -1;
    game.baseCall = 1;
    game.multiplier = 1;
    game.lastPlay = null;
    game.lastPlaySeat = -1;
    game.passStreak = 0;
    game.tableSlots = [null, null, null];
    game.playCounts = [0, 0, 0];
    game.winnerSeat = -1;
    game.springBonus = '';
    game.roundBombCount = 0;
    game.roundSubmitted = false;
    walletState.lastCoinDelta = 0;
    walletState.lastCoinReason = '';
    walletState.lastCoinError = '';
    walletState.hasSettlementCoins = false;
    if (dom.settleCoins) dom.settleCoins.classList.add('hidden');
    if (dom.settleReliefWrap) dom.settleReliefWrap.classList.add('hidden');
    if (dom.settleLb) dom.settleLb.classList.add('hidden');

    clearSelection();
    playSfx('flick');
    broadcastHostRoundState();
    renderAll();
    scheduleAiIfNeeded();
  }

  function finalizeLandlord(landlordSeat, callScore) {
    game.landlordSeat = landlordSeat;
    game.baseCall = Math.max(1, callScore);
    game.multiplier = 1;
    game.kittyRevealed = true;
    game.hands[landlordSeat] = R.sortCardIds(game.hands[landlordSeat].concat(game.kitty), ui.sortMode);
    game.remoteCounts = [game.hands[0].length, game.hands[1].length, game.hands[2].length];
    game.phase = 'playing';
    game.turn = landlordSeat;
    game.lastPlay = null;
    game.lastPlaySeat = -1;
    game.passStreak = 0;
    game.tableSlots = [null, null, null];
    playSfx('crown');
    showVfx('👑', seatProfiles[landlordSeat].nick + ' 成为地主！', 'combo', 1500);
    if (landlordSeat === net.mySeat) {
      triggerPetReaction('cheer', 2200);
    }
  }

  function executeBid(seat, rawBid) {
    if (game.phase !== 'bidding' || seat !== game.turn) return;
    var bid = Math.max(0, Math.min(3, Math.floor(Number(rawBid) || 0)));
    if (bid > 0 && bid <= game.maxBid) return;

    if (net.live && !net.isHost) {
      if (net.actionInFlight) return;
      beginActionInFlight();
      sendVisitPayload({ t: 'v_ddz_breq', r: game.roundNo, s: seat, b: bid });
      return;
    }

    game.bids[seat] = bid;
    game.bidCount += 1;
    game.tableSlots[seat] = { type: 'bid', bid: bid };
    if (bid > game.maxBid) {
      game.maxBid = bid;
      game.maxBidSeat = seat;
    }

    playSfx(bid > 0 ? 'bid' : 'pass');
    showSeatSpeech(seat, bid === 0 ? '不叫~' : bid === 3 ? '👑 3分！抢地主！' : '叫 ' + bid + ' 分！', 1800);

    var crowned = false;
    if (bid === 3) {
      finalizeLandlord(seat, 3);
      crowned = true;
    } else if (game.bidCount >= 3) {
      if (game.maxBidSeat >= 0) {
        finalizeLandlord(game.maxBidSeat, game.maxBid);
        crowned = true;
      } else {
        // All 3 passed -> auto re-deal cleanly!
        game.redealing = true;
        stopTurnClock();
        showVfx('🔄', '三家都不叫，重新发牌！', 'combo', 1300);
        clearAiTimer();
        ui.aiTimer = setTimeout(function () {
          ui.aiTimer = null;
          startNewRound(false);
        }, 1150);
        broadcastHostBid(seat, bid, false);
        renderAll();
        return;
      }
    } else {
      game.turn = (seat + 1) % 3;
    }

    game.turnSerial += 1;
    broadcastHostBid(seat, bid, crowned);
    clearSelection();
    renderAll();
    scheduleAiIfNeeded();
  }

  function applyPlayEffects(seat, play, remainCount) {
    if (play.type === 'ROCKET') {
      playSfx('rocket');
      showVfx('🚀', '王炸！！倍数 ×2', 'rocket', 1600);
      popMultiplierChip();
      triggerPetReaction('cheer', 2600);
    } else if (play.type === 'BOMB') {
      playSfx('bomb');
      showVfx('💣', R.describePlay(play) + '！倍数 ×2', '', 1500);
      popMultiplierChip();
      triggerPetReaction('cheer', 2400);
    } else if (play.type.indexOf('AIRPLANE') === 0) {
      playSfx('play');
      showVfx('✈️', R.describePlay(play) + '！', 'combo', 1300);
    } else if (play.type === 'STRAIGHT' || play.type === 'DOUBLE_STRAIGHT') {
      playSfx('play');
      showVfx('🌈', R.describePlay(play) + '！', 'combo', 1200);
    } else {
      playSfx('play');
    }

    if (remainCount === 1) {
      playSfx('alarm');
      showSeatSpeech(seat, '⚠️ 我就剩最后 1 张啦！', 2200);
    } else if (remainCount === 2) {
      showSeatSpeech(seat, '⚠️ 报双！只剩 2 张！', 2000);
    }
  }

  function executePlay(seat, cardIds) {
    if (game.phase !== 'playing' || seat !== game.turn) return;
    if (!Array.isArray(cardIds) || cardIds.length === 0) return;

    var prevPlay = game.lastPlaySeat === seat ? null : game.lastPlay;
    var play = R.resolvePlayAgainst(cardIds, prevPlay);
    if (!play) return;

    if (net.live && !net.isHost) {
      if (net.actionInFlight) return;
      beginActionInFlight();
      sendVisitPayload({ t: 'v_ddz_preq', r: game.roundNo, s: seat, a: 'play', c: cardIds.slice() });
      return;
    }

    // Verify all cards belong to seat's hand
    var handSet = {};
    for (var hi = 0; hi < game.hands[seat].length; hi++) handSet[game.hands[seat][hi]] = true;
    for (var ci = 0; ci < cardIds.length; ci++) {
      if (!handSet[cardIds[ci]]) return;
    }

    var used = {};
    for (var ui2 = 0; ui2 < cardIds.length; ui2++) used[cardIds[ui2]] = true;
    game.hands[seat] = game.hands[seat].filter(function (id) {
      return !used[id];
    });
    game.remoteCounts[seat] = game.hands[seat].length;

    if (game.lastPlaySeat === seat || game.lastPlaySeat < 0) {
      game.tableSlots = [null, null, null];
    }
    var sortedPlayed = R.sortCardIds(cardIds);
    game.tableSlots[seat] = { type: 'play', cards: sortedPlayed, label: R.describePlay(play) };
    game.lastPlay = play;
    game.lastPlaySeat = seat;
    game.passStreak = 0;
    game.playCounts[seat] += 1;

    if (play.type === 'BOMB' || play.type === 'ROCKET') {
      game.multiplier *= 2;
      game.roundBombCount += 1;
    }

    var remLen = game.hands[seat].length;
    applyPlayEffects(seat, play, remLen);

    if (remLen === 0) {
      game.turnSerial += 1;
      finishRound(seat);
      broadcastHostPlay(seat, 'play', sortedPlayed);
      clearSelection();
      renderAll();
      return;
    }

    game.turn = (seat + 1) % 3;
    game.turnSerial += 1;
    broadcastHostPlay(seat, 'play', sortedPlayed);
    clearSelection();
    renderAll();
    scheduleAiIfNeeded();
  }

  function executePass(seat) {
    if (game.phase !== 'playing' || seat !== game.turn) return;
    if (!game.lastPlay || game.lastPlaySeat === seat) return;

    if (net.live && !net.isHost) {
      if (net.actionInFlight) return;
      beginActionInFlight();
      sendVisitPayload({ t: 'v_ddz_preq', r: game.roundNo, s: seat, a: 'pass' });
      return;
    }

    game.tableSlots[seat] = { type: 'pass' };
    game.passStreak += 1;
    playSfx('pass');

    var nextSeat = (seat + 1) % 3;
    if (game.passStreak >= 2 || nextSeat === game.lastPlaySeat) {
      game.lastPlay = null;
      game.lastPlaySeat = -1;
      game.passStreak = 0;
      game.tableSlots = [null, null, null];
    }
    game.turn = nextSeat;
    game.turnSerial += 1;

    broadcastHostPlay(seat, 'pass', null);
    clearSelection();
    renderAll();
    scheduleAiIfNeeded();
  }

  function finishRound(winnerSeat, remoteSpring) {
    clearAiTimer();
    stopTurnClock();
    game.phase = 'settlement';
    game.winnerSeat = winnerSeat;

    var landlordWon = winnerSeat === game.landlordSeat;
    if (typeof remoteSpring === 'string') {
      game.springBonus = remoteSpring;
    } else {
      var spring = '';
      if (landlordWon) {
        var peasantPlays = 0;
        for (var s = 0; s < 3; s++) {
          if (s !== game.landlordSeat) peasantPlays += game.playCounts[s];
        }
        if (peasantPlays === 0) {
          spring = 'spring';
          game.multiplier *= 2;
        }
      } else if (game.playCounts[game.landlordSeat] <= 1) {
        spring = 'anti-spring';
        game.multiplier *= 2;
      }
      game.springBonus = spring;
    }

    if (game.springBonus) {
      showVfx('🌸', game.springBonus === 'spring' ? '春天！！倍数 ×2' : '反春天！！倍数 ×2', 'spring', 1900);
    }

    var unitScore = game.baseCall * game.multiplier;
    var myWon = false;
    var myDelta = 0;
    var myOnline = false;
    var myAmLandlord = false;
    var hasPlayerResult = false;
    var preMatchCoins = walletState.coins;
    if (!net.isSpectator && net.mySeat >= 0) {
      var iAmLandlord = net.mySeat === game.landlordSeat;
      var iWon = landlordWon ? iAmLandlord : !iAmLandlord;
      var delta = iAmLandlord ? (iWon ? unitScore * 2 : -unitScore * 2) : iWon ? unitScore : -unitScore;
      myWon = iWon;
      myDelta = delta;
      myAmLandlord = iAmLandlord;
      hasPlayerResult = true;
      var onlineRound = isRealOnlineMatch();
      myOnline = onlineRound;
      if (iWon) {
        stats.wins += 1;
        stats.streak += 1;
        if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
        if (game.springBonus) stats.springs += 1;
        if (onlineRound) stats.onlineWins += 1;
        playSfx('win');
        triggerPetReaction('cheer', 3200);
      } else {
        stats.losses += 1;
        stats.streak = 0;
        playSfx('lose');
      }
      stats.bombs = (Number(stats.bombs) || 0) + (game.roundBombCount || 0);
      stats.fish += delta;

      if (!onlineRound) {
        walletState.lastCoinDelta = 0;
        walletState.lastCoinReason = 'AI_PRACTICE';
        walletState.lastCoinError = '';
        walletState.hasSettlementCoins = true;
        saveStats();
      } else if (SDK && SDK.leaderboard && typeof SDK.leaderboard.submit === 'function') {
        walletState.lastCoinDelta = 0;
        walletState.lastCoinReason = 'PENDING';
        walletState.lastCoinError = '';
        walletState.hasSettlementCoins = true;
        saveStats();
      } else {
        var estCoinDelta = estimateLocalCoinDelta(iWon, delta, true, game.springBonus, game.roundBombCount);
        var estCoinsAfter = Math.max(0, preMatchCoins + estCoinDelta);
        walletState.lastCoinDelta = estCoinsAfter - preMatchCoins;
        walletState.lastCoinReason = '';
        walletState.lastCoinError = '';
        walletState.hasSettlementCoins = true;
        setCatCoins(estCoinsAfter, { animate: true, save: false });
        saveStats();
      }
    } else {
      walletState.lastCoinDelta = 0;
      walletState.lastCoinReason = '';
      walletState.lastCoinError = '';
      walletState.hasSettlementCoins = false;
      playSfx('win');
    }

    renderSettlementModal();
    if (hasPlayerResult) {
      submitRoundToLeaderboard(myWon, myDelta, preMatchCoins, myOnline, myAmLandlord);
    }
  }

  function scheduleAiIfNeeded() {
    clearAiTimer();
    if (net.live && !net.isHost) return;
    if (game.phase !== 'bidding' && game.phase !== 'playing') return;
    var curSeat = game.turn;
    if (curSeat < 0 || curSeat > 2) return;
    if (seatProfiles[curSeat].isHuman) return;

    ui.aiTimer = setTimeout(function () {
      ui.aiTimer = null;
      if (game.turn !== curSeat) return;
      if (game.phase === 'bidding') {
        var bid = R.decideAiBid(game.hands[curSeat], game.maxBid);
        if (ui.aiStyle === 'casual' && bid > 0 && Math.random() < 0.32) {
          bid = bid > 1 && game.maxBid < bid - 1 ? bid - 1 : 0;
        }
        executeBid(curSeat, bid);
      } else if (game.phase === 'playing') {
        var prevPlay = game.lastPlaySeat === curSeat ? null : game.lastPlay;
        var res = R.decideAiPlay({
          seat: curSeat,
          handIds: game.hands[curSeat],
          prevPlay: prevPlay,
          lastPlaySeat: game.lastPlaySeat,
          landlordSeat: game.landlordSeat,
          handCounts: [game.hands[0].length, game.hands[1].length, game.hands[2].length],
        });
        if (ui.aiStyle === 'casual' && res.action === 'play' && Math.random() < 0.24) {
          var alts = R.generateLegalMoves(game.hands[curSeat], prevPlay).filter(function (mv) {
            return mv.play && mv.play.type !== 'BOMB' && mv.play.type !== 'ROCKET';
          });
          if (alts.length > 1) {
            var altPick = alts[Math.floor(Math.random() * Math.min(3, alts.length))];
            if (altPick && altPick.cardIds && altPick.cardIds.length > 0) {
              res = { action: 'play', cardIds: altPick.cardIds };
            }
          }
        }
        if (res.action === 'play' && res.cardIds && res.cardIds.length > 0) {
          executePlay(curSeat, res.cardIds);
        } else {
          executePass(curSeat);
        }
      }
    }, 680);
  }

  // =========================================================================
  // REMOTE MESSAGE HANDLER
  // =========================================================================

  function handleRemoteMessage(msg, meta) {
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
    if (msg.t.indexOf('v_ddz_') !== 0) return;

    if (!net.live && net.room && msg.t !== 'v_ddz_ex') {
      net.live = true;
      net.waitingInvite = false;
      net.userChoseSolo = false;
      dom.inviteBanner.classList.add('hidden');
      assignSeatsFromRoom();
      renderTopBar();
    }

    if (msg.t === 'v_ddz_em') {
      var em = EMOTES[msg.id];
      if (em && typeof msg.s === 'number' && msg.s >= 0 && msg.s <= 2) {
        showSeatSpeech(msg.s, em.text, 2200);
        playSfx('flick');
      }
      return;
    }

    if (msg.t === 'v_ddz_ex') {
      if (net.live && net.isHost && typeof msg.s === 'number' && msg.s >= 0 && msg.s <= 2 && msg.s !== net.mySeat) {
        seatProfiles[msg.s].isHuman = false;
        seatProfiles[msg.s].aiTakeover = true;
        showSeatSpeech(msg.s, '🤖 暂离牌桌，AI 接管续打', 2400);
        broadcastHostTakeoverFlags();
        renderAll();
        scheduleAiIfNeeded();
      } else if (net.live && !net.isHost) {
        clearSyncRetry();
        clearActionInFlight();
        net.live = false;
        assignSeatsFromRoom();
        showSeatSpeech(viewBaseSeat(), '🚪 房主离开牌桌，已切回单人练习', 2600);
        startNewRound(false);
      }
      return;
    }

    // Host processes Guest requests
    if (net.isHost) {
      if (msg.t === 'v_ddz_breq' && msg.r === game.roundNo && game.phase === 'bidding') {
        var bs = typeof msg.s === 'number' ? msg.s : -1;
        if (bs === game.turn && seatProfiles[bs] && seatProfiles[bs].isHuman) {
          executeBid(bs, msg.b);
        }
      } else if (msg.t === 'v_ddz_preq' && msg.r === game.roundNo && game.phase === 'playing') {
        var ps = typeof msg.s === 'number' ? msg.s : -1;
        if (ps === game.turn && seatProfiles[ps] && seatProfiles[ps].isHuman) {
          if (msg.a === 'play' && Array.isArray(msg.c)) executePlay(ps, msg.c);
          else if (msg.a === 'pass') executePass(ps);
        }
      } else if (msg.t === 'v_ddz_nr') {
        if (game.phase !== 'settlement') {
          showToast('🐾 ' + resolvePeerNick(meta && meta.fromUid) + ' 想重新发牌', 2400);
        } else {
          startNewRound(true);
        }
      } else if (msg.t === 'v_ddz_syn') {
        if (game.hands[0].length === 0) {
          startNewRound(false);
          return;
        }
        var reqUid = meta && typeof meta.fromUid === 'string' ? meta.fromUid : '';
        if (reqUid) {
          var seatedMatch = -1;
          for (var sx = 0; sx < 3; sx++) {
            if (seatProfiles[sx].wasHuman && seatProfiles[sx].origUid === reqUid && seatProfiles[sx].isHuman) {
              seatedMatch = sx;
              break;
            }
          }
          if (seatedMatch >= 0) {
            sendVisitPayload({ t: 'v_ddz_h', r: game.roundNo, s: seatedMatch, c: game.hands[seatedMatch].slice() }, reqUid);
            sendVisitPayload(buildHostStatePacket(), reqUid);
          } else {
            var repSeat = -1;
            for (var sb = 0; sb < net.standbyMembers.length; sb++) {
              if (net.standbyMembers[sb].uid === reqUid) {
                repSeat = net.standbyMembers[sb].replaceSeat;
                break;
              }
            }
            unicastStandbyPacket(reqUid, repSeat);
            sendVisitPayload(buildHostStatePacket(), reqUid);
          }
        } else {
          broadcastHostRoundState();
        }
      }
      return;
    }

    // Guest receives standby / spectator role notice (unicast from Host)
    if (msg.t === 'v_ddz_sb') {
      clearSyncRetry();
      clearActionInFlight();
      var rep = typeof msg.ai === 'number' ? msg.ai : -1;
      net.isSpectator = true;
      net.isStandby = rep >= 0;
      net.standbyReplaceSeat = rep;
      net.mySeat = -1;
      clearSelection();
      renderAll();
      return;
    }

    // Guest receives lightweight AI takeover flags mid-round without clearing selection
    if (msg.t === 'v_ddz_tk' && msg.r === game.roundNo) {
      if (Array.isArray(msg.tk)) {
        for (var ti = 0; ti < 3; ti++) {
          if (!seatProfiles[ti]) continue;
          seatProfiles[ti].aiTakeover = Boolean(msg.tk[ti]);
          if (Array.isArray(msg.ai)) seatProfiles[ti].isHuman = !msg.ai[ti];
        }
      }
      renderTopBar();
      renderSeats();
      syncTurnClock();
      return;
    }

    // Guest receives private hand unicast from Host (authoritative seat assignment!)
    if (msg.t === 'v_ddz_h') {
      if (typeof msg.s === 'number' && msg.s >= 0 && msg.s <= 2 && Array.isArray(msg.c)) {
        net.mySeat = msg.s;
        net.isSpectator = false;
        net.isStandby = false;
        net.standbyReplaceSeat = -1;
        game.hands[msg.s] = R.sortCardIds(msg.c, ui.sortMode);
        game.remoteCounts[msg.s] = game.hands[msg.s].length;
        clearSelection();
        renderAll();
      }
      return;
    }

    // Guest receives authoritative round start / sync
    if (msg.t === 'v_ddz_st') {
      clearSyncRetry();
      clearActionInFlight();
      clearAiTimer();
      if (ui.nrReqResetTimer) {
        clearTimeout(ui.nrReqResetTimer);
        ui.nrReqResetTimer = null;
      }
      ui.nrReqCooldownUntil = 0;
      if (dom.btnNextRound) {
        dom.btnNextRound.disabled = false;
        dom.btnNextRound.textContent = net.live && !net.isHost ? '🔔 再来一局' : '🃏 再来一局';
      }
      dom.settlementModal.classList.add('hidden');
      var isFreshRound = msg.r !== game.roundNo || game.phase === 'settlement';
      var prevPhase = game.phase;
      var prevTurn = game.turn;
      game.redealing = false;
      game.roundNo = msg.r || 1;
      game.phase = msg.ph || 'bidding';
      game.turn = typeof msg.tu === 'number' ? msg.tu : 0;
      if (isFreshRound) {
        stopTurnClock();
        resetAfkState();
        game.turnSerial += 1;
      } else if (prevPhase !== game.phase || prevTurn !== game.turn) {
        game.turnSerial += 1;
      }
      game.bidFirstSeat = typeof msg.bf === 'number' ? msg.bf : 0;
      game.maxBid = msg.mb || 0;
      game.maxBidSeat = typeof msg.mh === 'number' ? msg.mh : -1;
      game.landlordSeat = typeof msg.ll === 'number' ? msg.ll : -1;
      game.baseCall = msg.bc || 1;
      game.multiplier = msg.bm || 1;
      game.kitty = Array.isArray(msg.kt) ? msg.kt.slice() : [];
      game.kittyRevealed = game.kitty.length === 3;
      game.remoteCounts = Array.isArray(msg.hc) ? msg.hc.slice() : [17, 17, 17];
      game.lastPlay = Array.isArray(msg.lp) && msg.lp.length > 0 ? R.analyzePlay(msg.lp) : null;
      game.lastPlaySeat = typeof msg.lps === 'number' ? msg.lps : -1;
      game.passStreak = 0;
      game.tableSlots = [null, null, null];
      if (game.lastPlay && game.lastPlaySeat >= 0 && game.lastPlaySeat <= 2) {
        game.tableSlots[game.lastPlaySeat] = {
          type: 'play',
          cards: R.sortCardIds(msg.lp),
          label: R.describePlay(game.lastPlay),
        };
      }
      game.bids = [-1, -1, -1];
      game.winnerSeat = -1;
      game.springBonus = '';
      if (isFreshRound) {
        game.roundBombCount = 0;
        game.roundSubmitted = false;
        walletState.lastCoinDelta = 0;
        walletState.lastCoinReason = '';
        walletState.lastCoinError = '';
        walletState.hasSettlementCoins = false;
        if (dom.settleCoins) dom.settleCoins.classList.add('hidden');
        if (dom.settleReliefWrap) dom.settleReliefWrap.classList.add('hidden');
        if (dom.settleLb) dom.settleLb.classList.add('hidden');
      }
      var keepStandby = !isFreshRound && (net.isStandby || net.isSpectator);
      var prevRep = net.standbyReplaceSeat;
      var prevMySeat = net.mySeat;
      if (isFreshRound || !net.members.length) {
        assignSeatsFromRoom();
      }
      if (keepStandby) {
        net.isSpectator = true;
        net.isStandby = prevRep >= 0;
        net.standbyReplaceSeat = prevRep;
        net.mySeat = -1;
      } else if (!isFreshRound && prevMySeat >= 0 && prevMySeat <= 2) {
        net.mySeat = prevMySeat;
      }
      if (Array.isArray(msg.tk)) {
        for (var k2 = 0; k2 < 3; k2++) {
          if (seatProfiles[k2]) seatProfiles[k2].aiTakeover = Boolean(msg.tk[k2]);
        }
      }
      if (Array.isArray(msg.ai)) {
        for (var k3 = 0; k3 < 3; k3++) {
          if (seatProfiles[k3]) seatProfiles[k3].isHuman = !msg.ai[k3];
        }
      }
      clearSelection();
      playSfx('flick');
      renderAll();
      return;
    }

    // Guest receives authoritative bid
    if (msg.t === 'v_ddz_bid' && msg.r === game.roundNo) {
      clearActionInFlight();
      var bSeat = msg.s;
      var bVal = msg.b || 0;
      game.bids[bSeat] = bVal;
      game.tableSlots[bSeat] = { type: 'bid', bid: bVal };
      game.maxBid = msg.mb || 0;
      game.maxBidSeat = typeof msg.mh === 'number' ? msg.mh : -1;
      game.turn = typeof msg.tu === 'number' ? msg.tu : game.turn;
      game.baseCall = msg.bc || game.baseCall;
      game.multiplier = msg.bm || game.multiplier;
      if (Array.isArray(msg.hc)) game.remoteCounts = msg.hc.slice();
      showSeatSpeech(bSeat, bVal === 0 ? '不叫~' : bVal === 3 ? '👑 3分！抢地主！' : '叫 ' + bVal + ' 分！', 1800);
      playSfx(bVal > 0 ? 'bid' : 'pass');

      if (msg.ph === 'playing' && game.phase !== 'playing') {
        game.phase = 'playing';
        game.landlordSeat = typeof msg.ll === 'number' ? msg.ll : 0;
        game.kitty = Array.isArray(msg.kt) ? msg.kt.slice() : [];
        game.kittyRevealed = game.kitty.length === 3;
        game.tableSlots = [null, null, null];
        game.lastPlay = null;
        game.lastPlaySeat = -1;
        playSfx('crown');
        showVfx('👑', seatProfiles[game.landlordSeat].nick + ' 成为地主！', 'combo', 1500);
      } else if (msg.ph === 'bidding' && msg.tu === bSeat && bVal === 0) {
        game.redealing = true;
        stopTurnClock();
      }
      game.turnSerial += 1;
      renderAll();
      return;
    }

    // Guest receives authoritative play/pass
    if (msg.t === 'v_ddz_act' && msg.r === game.roundNo) {
      clearActionInFlight();
      var aSeat = msg.s;
      if (Array.isArray(msg.hc)) game.remoteCounts = msg.hc.slice();
      game.multiplier = msg.bm || game.multiplier;
      game.turn = typeof msg.nt === 'number' ? msg.nt : game.turn;
      game.turnSerial += 1;

      if (msg.a === 'play' && Array.isArray(msg.c)) {
        if (game.lastPlaySeat === aSeat || game.lastPlaySeat < 0) {
          game.tableSlots = [null, null, null];
        }
        var playedCards = R.sortCardIds(msg.c);
        var prevForCheck = game.lastPlaySeat === aSeat ? null : game.lastPlay;
        var parsedPlay = R.analyzePlay(playedCards, prevForCheck);
        if (aSeat === net.mySeat) {
          var rm = {};
          for (var ri = 0; ri < playedCards.length; ri++) rm[playedCards[ri]] = true;
          game.hands[net.mySeat] = game.hands[net.mySeat].filter(function (id) {
            return !rm[id];
          });
          clearSelection();
        }
        game.tableSlots[aSeat] = {
          type: 'play',
          cards: playedCards,
          label: parsedPlay ? R.describePlay(parsedPlay) : '',
        };
        game.lastPlay = parsedPlay;
        game.lastPlaySeat = typeof msg.lps === 'number' ? msg.lps : aSeat;
        if (parsedPlay && (parsedPlay.type === 'BOMB' || parsedPlay.type === 'ROCKET')) {
          game.roundBombCount += 1;
        }
        if (parsedPlay) applyPlayEffects(aSeat, parsedPlay, game.remoteCounts[aSeat]);
      } else {
        game.tableSlots[aSeat] = { type: 'pass' };
        playSfx('pass');
        if (msg.lps < 0) {
          game.lastPlay = null;
          game.lastPlaySeat = -1;
          game.tableSlots = [null, null, null];
        }
      }

      if (msg.ro === 1 && typeof msg.w === 'number' && msg.w >= 0) {
        finishRound(msg.w, typeof msg.sp === 'string' ? msg.sp : '');
      }
      renderAll();
    }
  }

  // =========================================================================
  // RENDERING (Crisp Vector Playing Cards + Auto-Legible Hand Layouts)
  // =========================================================================

  var SUIT_SVG_PATHS = {
    H: 'M50 90C22 68 5 51 5 31 5 16 16 6 30 6c9 0 16 5 20 13 4-8 11-13 20-13 14 0 25 10 25 25 0 20-17 37-45 59z',
    D: 'M50 4c11 17 24 31 38 46-14 15-27 29-38 46C39 79 26 65 12 50 26 35 39 21 50 4z',
    S: 'M50 4c13 19 42 33 42 56 0 14-10 22-22 22-8 0-14-4-17-10 1 10 5 17 13 22H34c8-5 12-12 13-22-3 6-9 10-17 10C18 82 8 74 8 60 8 37 37 23 50 4z',
    C: 'M50 8a19 19 0 0 1 15 30.6A19 19 0 1 1 55.5 70c1.3 10 5 18.5 13.5 24H31c8.5-5.5 12.2-14 13.5-24A19 19 0 1 1 35 38.6 19 19 0 0 1 50 8z',
  };

  function buildSuitSvg(suitCode) {
    var d = SUIT_SVG_PATHS[suitCode];
    if (!d) return '';
    return '<svg class="ddz-suit-svg" viewBox="0 0 100 100" aria-hidden="true"><path d="' + d + '" fill="currentColor"/></svg>';
  }

  function buildCourtSvg(rank) {
    if (rank === 13) {
      // King: Cross Crown
      return (
        '<svg class="ddz-suit-svg" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">' +
        '<path d="M47 4h6v7h7v6h-7v7h-6v-7h-7v-6h7z"/>' +
        '<path d="M15 74 9 33l21 17 20-26 20 26 21-17-6 41z"/>' +
        '<circle cx="9" cy="29" r="5"/><circle cx="91" cy="29" r="5"/>' +
        '<rect x="15" y="78" width="70" height="10" rx="3"/>' +
        '<circle cx="50" cy="60" r="5.2" fill="var(--card-face)"/>' +
        '<circle cx="31" cy="64" r="3" fill="var(--card-face)"/>' +
        '<circle cx="69" cy="64" r="3" fill="var(--card-face)"/>' +
        '</svg>'
      );
    }
    if (rank === 12) {
      // Queen: Pearl Tiara
      return (
        '<svg class="ddz-suit-svg" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">' +
        '<path d="M13 74c0-13 2-26 5-36l15 17 17-21 17 21 15-17c3 10 5 23 5 36z"/>' +
        '<circle cx="18" cy="31" r="6"/><circle cx="50" cy="25" r="7"/><circle cx="82" cy="31" r="6"/>' +
        '<rect x="13" y="78" width="74" height="10" rx="5"/>' +
        '<circle cx="50" cy="60" r="5.2" fill="var(--card-face)"/>' +
        '<circle cx="28" cy="83" r="2.4" fill="var(--card-face)"/>' +
        '<circle cx="50" cy="83" r="2.4" fill="var(--card-face)"/>' +
        '<circle cx="72" cy="83" r="2.4" fill="var(--card-face)"/>' +
        '</svg>'
      );
    }
    // Jack: Cavalier Plumed Cap
    return (
      '<svg class="ddz-suit-svg" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">' +
      '<path d="M62 16c16 2 28 12 29 26-10-4-19-3-28 2 2-10 1-19-1-28z"/>' +
      '<path d="M18 68c4-22 18-36 37-36 16 0 28 12 31 36z"/>' +
      '<ellipse cx="50" cy="74" rx="40" ry="10"/>' +
      '<rect x="24" y="59" width="52" height="5" rx="2.5" fill="var(--card-face)"/>' +
      '</svg>'
    );
  }

  function buildJokerSvg(isBig) {
    return (
      '<svg class="ddz-suit-svg" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">' +
      '<path d="M14 70C12 46 20 26 36 22c-6 10-4 22 4 30 2-15 6-27 10-34 4 7 8 19 10 34 8-8 10-20 4-30 16 4 24 24 22 48z"/>' +
      '<circle cx="18" cy="24" r="6"/><circle cx="50" cy="14" r="7"/><circle cx="82" cy="24" r="6"/>' +
      '<rect x="14" y="74" width="72" height="11" rx="5.5"/>' +
      (isBig
        ? '<path d="M50 48l3.5 7 7.5 1-5.5 5.3 1.4 7.5L50 65.2 43.1 68.8l1.4-7.5-5.5-5.3 7.5-1z" fill="var(--card-face)"/>'
        : '<circle cx="38" cy="59" r="4" fill="var(--card-face)"/><circle cx="62" cy="59" r="4" fill="var(--card-face)"/>') +
      '</svg>'
    );
  }

  function renderCardHtml(cardId, isSelected, inlineStyle) {
    var c = R.parseCardId(cardId);
    if (!c) return '';
    var cls = 'ddz-card';
    if (c.rank === 17) cls += ' joker-big';
    else if (c.rank === 16) cls += ' joker-small';
    else if (c.color === 'red') cls += ' red';
    if (isSelected) cls += ' selected';
    var styleAttr = inlineStyle ? ' style="' + inlineStyle + '"' : '';
    var isJoker = c.rank >= 16;
    var rankCls = 'ddz-card-rank' + (isJoker ? ' joker-txt' : c.rank === 10 ? ' is-ten' : '');
    var cornerHtml = isJoker
      ? '<span class="' + rankCls + '">' + c.label + '</span>'
      : '<span class="' + rankCls + '">' + c.label + '</span><span class="ddz-card-suit-sm">' + buildSuitSvg(c.suit) + '</span>';

    var artCls = 'ddz-card-art';
    var artHtml = '';
    if (isJoker) {
      artCls += ' is-joker';
      artHtml = buildJokerSvg(c.rank === 17);
    } else if (c.rank >= 11 && c.rank <= 13) {
      artCls += ' is-court';
      artHtml = buildCourtSvg(c.rank);
    } else {
      if (c.rank === 14) artCls += ' is-ace';
      artHtml = buildSuitSvg(c.suit);
    }

    return (
      '<div class="' + cls + '" data-card-id="' + c.id + '" data-suit="' + c.suit + '"' + styleAttr + '>' +
      '<div class="ddz-card-corner">' + cornerHtml + '</div>' +
      '<div class="' + artCls + '">' + artHtml + '</div>' +
      '</div>'
    );
  }

  function renderTopBar() {
    if (dom.app) dom.app.classList.toggle('four-color', ui.fourColor);
    dom.roundPill.textContent = '第 ' + game.roundNo + ' 局';
    dom.basePill.textContent = '底分 ' + game.baseCall;
    dom.multPill.textContent = '倍数 ×' + game.multiplier;
    renderWalletUI(false);
    dom.btnMute.textContent = soundMuted ? '🔇' : '🔊';
    if (dom.btnFourColor) {
      dom.btnFourColor.textContent = ui.fourColor ? '四色✓' : '双色';
      dom.btnFourColor.classList.toggle('accent', ui.fourColor);
    }

    // Kitty
    dom.kittyLbl.textContent = game.kittyRevealed ? '底牌(明)' : '底牌';
    var kittyHtml = '';
    for (var i = 0; i < 3; i++) {
      if (game.kittyRevealed && game.kitty[i]) {
        var kc = R.parseCardId(game.kitty[i]);
        if (kc) {
          var kIcon = kc.rank >= 16 ? (kc.rank === 17 ? '👑' : '🃏') : buildSuitSvg(kc.suit);
          kittyHtml +=
            '<div class="ddz-kitty-mini' + (kc.color === 'red' ? ' red' : '') + '" data-suit="' + kc.suit + '">' +
            '<span>' + (kc.rank >= 16 ? kc.label.charAt(0) : kc.label) + '</span>' +
            '<span>' + kIcon + '</span></div>';
          continue;
        }
      }
      kittyHtml +=
        '<div class="ddz-kitty-mini back">' +
        '<svg class="ddz-kitty-cat-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M6 18 L5 7 L12 11 Q16 9.5 20 11 L27 7 L26 18 Q26 26 16 26 Q6 26 6 18 Z" fill="#FFFDF9" stroke="#F0A8B8" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<circle cx="12.5" cy="17.5" r="1.4" fill="#6B4A3C"/>' +
        '<circle cx="19.5" cy="17.5" r="1.4" fill="#6B4A3C"/>' +
        '<circle cx="16" cy="20" r="1.2" fill="#FF8DA6"/>' +
        '</svg></div>';
    }
    dom.kittyCards.innerHTML = kittyHtml;

    // Room status pill & buttons
    if (dom.btnMatch) {
      var showMatchBtn = !net.room;
      dom.btnMatch.classList.toggle('hidden', !showMatchBtn);
      dom.btnMatch.classList.toggle('is-matching', net.matching);
      dom.btnMatch.textContent = net.matching ? '⏳ 匹配中…' : '🎲 匹配牌友';
      dom.btnMatch.title = net.matching
        ? '正在匹配在线牌友（点击取消，等待期间可继续单猫练牌）'
        : net.aiFallbackEnabled
          ? '一键匹配在线牌友（8 秒无真人自动 AI 兜底），匹配期间可继续单猫练牌'
          : '一键匹配在线牌友（纯真人等待，不自动 AI 兜底）';
    }
    if (dom.aiFallbackWrap && dom.aiFallbackChk) {
      dom.aiFallbackWrap.classList.toggle('hidden', Boolean(net.room));
      dom.aiFallbackWrap.classList.toggle('is-disabled', Boolean(net.matching));
      dom.aiFallbackChk.checked = Boolean(net.aiFallbackEnabled);
      dom.aiFallbackChk.disabled = Boolean(net.matching);
    }

    if (net.live && net.room) {
      var humanCnt = seatProfiles.filter(function (p) { return p.isHuman; }).length;
      dom.roomPill.className = 'ddz-room-pill live';
      dom.roomPill.textContent = net.isStandby
        ? '🎉 入房候补中'
        : net.isSpectator
          ? '👀 4猫房观战中'
          : humanCnt >= 3
            ? '🟢 3猫真人联机'
            : '🟢 ' + humanCnt + '真猫+' + (3 - humanCnt) + 'AI';
      dom.btnInvite.classList.add('hidden');
      dom.btnSolo.classList.remove('hidden');
    } else if (net.room) {
      var memCnt = normalizeRoomMembers(net.room).length;
      dom.roomPill.className = 'ddz-room-pill ready';
      dom.roomPill.textContent = '房间 ' + memCnt + ' 猫在线';
      dom.btnInvite.classList.remove('hidden');
      dom.btnInvite.textContent = net.waitingInvite ? '⏳ 取消邀请' : '🎮 邀上桌';
      dom.btnSolo.classList.add('hidden');
    } else {
      dom.roomPill.className = 'ddz-room-pill solo';
      dom.roomPill.textContent = net.matching ? '匹配排队中' : '单猫练牌';
      dom.btnInvite.classList.add('hidden');
      dom.btnSolo.classList.add('hidden');
    }

    if (net.isStandby) {
      var targetAi = seatProfiles[net.standbyReplaceSeat];
      var targetAiName = targetAi && targetAi.isAI ? targetAi.nick : 'AI 猫';
      dom.spectatorPill.textContent =
        '🎉 已入房候补观战 · 本局结束自动接替 ' + targetAiName + ' 上桌';
      dom.spectatorPill.classList.remove('hidden');
    } else if (net.isSpectator) {
      dom.spectatorPill.textContent = '👀 4 猫房观战席 · 正在实时观战三猫对局';
      dom.spectatorPill.classList.remove('hidden');
    } else {
      dom.spectatorPill.classList.add('hidden');
    }

    renderRoomStrip();
  }

  function renderRoomStrip() {
    if (!dom.roomStrip) return;
    if (!net.room) {
      dom.roomStrip.classList.add('hidden');
      return;
    }

    var members = normalizeRoomMembers(net.room);
    var humanSeated = net.live
      ? seatProfiles.filter(function (p) { return p.isHuman; }).length
      : Math.min(3, members.length);
    var aiSeated = Math.max(0, 3 - humanSeated);
    var takeoverSeats = seatProfiles.filter(function (p) { return p.aiTakeover; });
    var hasStandby = net.standbyMembers.length > 0 || net.isStandby;
    var showStrip = aiSeated > 0 || hasStandby || takeoverSeats.length > 0 || net.recruitOpen;

    if (!showStrip) {
      dom.roomStrip.classList.add('hidden');
      return;
    }
    dom.roomStrip.classList.remove('hidden');

    // Left status text
    if (aiSeated > 0) {
      var gapTxt = aiSeated === 1 ? '（2缺1）' : '（3缺' + aiSeated + '）';
      dom.stripStatus.textContent =
        '🪑 ' + humanSeated + ' 真猫 + ' + aiSeated + ' AI 猫' + gapTxt;
    } else {
      dom.stripStatus.textContent = '🪑 3 真猫满座对局中';
    }

    // Notice pill (Standby newcomer or Disconnect AI Takeover)
    if (net.isStandby) {
      var repProf = seatProfiles[net.standbyReplaceSeat];
      var repProfName =
        repProf && repProf.isAI && repProf.nick && repProf.nick !== selfProfile.nick
          ? repProf.nick
          : 'AI 猫';
      dom.stripNotice.textContent =
        '🎉 你已入房候补 · 本局结束（或房主重发）自动接替 ' + repProfName + ' 上桌';
      dom.stripNotice.className = 'ddz-strip-notice';
    } else if (net.standbyMembers.length > 0) {
      var firstSb = net.standbyMembers[0];
      var repAi = seatProfiles[firstSb.replaceSeat];
      dom.stripNotice.textContent =
        '🎉 ' + firstSb.nick + ' 已入房候补 · 本局结束自动接替 ' + (repAi ? repAi.nick : 'AI 猫') + ' 上桌';
      dom.stripNotice.className = 'ddz-strip-notice';
    } else if (takeoverSeats.length > 0) {
      var tkNames = takeoverSeats.map(function (p) { return p.origNick || p.nick; }).join('、');
      dom.stripNotice.textContent = '🤖 ' + tkNames + ' 离线 · AI 托管续打中';
      dom.stripNotice.className = 'ddz-strip-notice is-takeover';
    } else {
      dom.stripNotice.className = 'ddz-strip-notice hidden';
    }

    var isHost = net.room.role !== 'guest';
    var hasAnyAi = aiSeated > 0;

    if (dom.btnRedealNew) {
      var showRedealNew = isHost && net.live && isActiveMultiplayerRound() && net.standbyMembers.length > 0;
      dom.btnRedealNew.classList.toggle('hidden', !showRedealNew);
      if (showRedealNew) {
        dom.btnRedealNew.textContent =
          net.standbyMembers.length > 1
            ? '🔄 重发让 ' + net.standbyMembers.length + ' 猫上桌'
            : '🔄 重发让新猫上桌';
      }
    }

    if (dom.btnAiStyle) {
      dom.btnAiStyle.classList.toggle('hidden', !isHost || !hasAnyAi);
      dom.btnAiStyle.textContent = ui.aiStyle === 'casual' ? '🐾 休闲 AI' : '🧠 精明 AI';
    }

    if (dom.btnAiFill) {
      var showAiFill = isHost && hasAnyAi;
      dom.btnAiFill.classList.toggle('hidden', !showAiFill);
      if (showAiFill) {
        var liveMidRound = isActiveMultiplayerRound();
        dom.btnAiFill.classList.toggle('is-active', liveMidRound);
        dom.btnAiFill.textContent = liveMidRound
          ? '🤖 已补 ' + aiSeated + ' 只 AI'
          : '🤖 补 AI 开局';
      }
    }

    var codeSuffix = net.roomCode ? ' · 房码 ' + net.roomCode : '';
    if (dom.btnRecruit) {
      var showRecruit = isHost && (aiSeated > 0 || net.recruitOpen);
      dom.btnRecruit.classList.toggle('hidden', !showRecruit);
      if (showRecruit) {
        dom.btnRecruit.classList.toggle('is-open', net.recruitOpen);
        dom.btnRecruit.textContent = net.recruitOpen
          ? '📣 招猫中' + codeSuffix
          : '📣 招真猫补位';
      }
    }

    if (dom.recruitGuestPill) {
      var showGuestRecruit = !isHost && net.recruitOpen;
      dom.recruitGuestPill.classList.toggle('hidden', !showGuestRecruit);
      if (showGuestRecruit) {
        dom.recruitGuestPill.textContent = '📣 房主招猫中' + codeSuffix;
      }
    }
  }

  function renderStatsMini() {
    dom.statsMini.textContent = stats.wins + '胜 ' + stats.losses + '负 · 🐟' + stats.fish;
  }

  function renderSeats() {
    for (var vpos = 0; vpos < 3; vpos++) {
      var seat = vposToSeat(vpos);
      var el = dom.seats[vpos];
      var prof = seatProfiles[seat];
      if (!el || !prof) continue;

      var isTurn = (game.phase === 'bidding' || game.phase === 'playing') && game.turn === seat;
      el.classList.toggle('is-turn', isTurn);
      el.classList.toggle('is-landlord', game.landlordSeat === seat);
      el.classList.toggle('is-peasant', game.landlordSeat >= 0 && game.landlordSeat !== seat);
      el.classList.toggle('is-self', seat === net.mySeat);
      el.classList.toggle('is-opponent', seat !== net.mySeat);

      var avEl = el.querySelector('[data-slot="avatar"]');
      if (avEl) {
        var hasPhoto = typeof prof.avatarDataUrl === 'string' && prof.avatarDataUrl.indexOf('data:image/') === 0;
        el.classList.toggle('is-photo', hasPhoto);
        var key = hasPhoto ? 'img:' + prof.avatarDataUrl.length + ':' + prof.avatarDataUrl.slice(-24) : 'svg:' + prof.breed;
        if (avEl.dataset.avKey !== key) {
          avEl.dataset.avKey = key;
          avEl.innerHTML = hasPhoto
            ? '<img src="' + escapeHtml(prof.avatarDataUrl) + '" alt="" draggable="false"/>'
            : buildCatAvatarSvg(prof.breed);
        }
      }

      var nameEl = el.querySelector('[data-slot="name"]');
      if (nameEl) nameEl.textContent = prof.nick;

      var aiBadgeEl = el.querySelector('[data-slot="aibadge"]');
      if (aiBadgeEl) {
        var canToggleStyle = !net.live || net.isHost;
        if (prof.aiTakeover) {
          aiBadgeEl.textContent = '🤖 AI托管';
          aiBadgeEl.className = 'ddz-ai-badge is-takeover';
          aiBadgeEl.title = '猫友暂离，AI 自动托管本局';
        } else if (!prof.isHuman) {
          aiBadgeEl.textContent = ui.aiStyle === 'casual' ? '🤖 休闲AI' : '🤖 AI';
          aiBadgeEl.className = 'ddz-ai-badge' + (canToggleStyle ? ' is-clickable' : '');
          aiBadgeEl.title = canToggleStyle ? '点击切换 精明 AI / 休闲 AI' : 'AI 猫补位';
        } else {
          aiBadgeEl.className = 'ddz-ai-badge hidden';
        }
      }

      var crownEl = el.querySelector('[data-slot="crown"]');
      if (crownEl) crownEl.classList.toggle('hidden', game.landlordSeat !== seat);

      var roleEl = el.querySelector('[data-slot="role"]');
      if (roleEl) {
        if (game.landlordSeat < 0) {
          roleEl.className = 'ddz-role-tag';
          roleEl.textContent = seat === net.mySeat ? '我 · 待叫分' : prof.isHuman ? '猫友' : 'AI';
        } else if (game.landlordSeat === seat) {
          roleEl.className = 'ddz-role-tag landlord';
          roleEl.textContent = seat === net.mySeat ? '👑 地主(我)' : '👑 地主';
        } else {
          roleEl.className = 'ddz-role-tag peasant';
          roleEl.textContent = seat === net.mySeat ? '🌾 农民(我)' : '🌾 农民';
        }
      }

      var cnt = getSeatHandCount(seat);
      var cntEl = el.querySelector('[data-slot="count"]');
      if (cntEl) cntEl.textContent = cnt + ' 张';

      var alarmEl = el.querySelector('[data-slot="alarm"]');
      if (alarmEl) {
        var showAlarm = game.phase === 'playing' && cnt > 0 && cnt <= 2;
        alarmEl.classList.toggle('hidden', !showAlarm);
        if (showAlarm) alarmEl.textContent = cnt === 1 ? '⚠️ 报单!' : '⚠️ 报双!';
      }
    }
  }

  function renderPlayedZones() {
    for (var vpos = 0; vpos < 3; vpos++) {
      var seat = vposToSeat(vpos);
      var zone = dom.played[vpos];
      if (!zone) continue;
      var slot = game.tableSlots[seat];
      if (!slot) {
        zone.innerHTML = '';
        continue;
      }
      if (slot.type === 'bid') {
        zone.innerHTML =
          slot.bid === 0
            ? '<span class="ddz-pass-pill">不叫</span>'
            : '<span class="ddz-bid-tag">叫 ' + slot.bid + ' 分</span>';
      } else if (slot.type === 'pass') {
        zone.innerHTML = '<span class="ddz-pass-pill">不出</span>';
      } else if (slot.type === 'play' && Array.isArray(slot.cards)) {
        var html = '<div class="ddz-played-fan">';
        for (var i = 0; i < slot.cards.length; i++) {
          html += renderCardHtml(slot.cards[i], false);
        }
        html += '</div>';
        zone.innerHTML = html;
      }
    }
  }

  function renderCenterHub() {
    var curProf = seatProfiles[game.turn] || seatProfiles[0];
    var isMyTurn = !net.isSpectator && game.turn === net.mySeat;

    if (game.phase === 'bidding') {
      dom.turnBanner.textContent = isMyTurn
        ? '📣 轮到你叫地主！（当前最高 ' + game.maxBid + ' 分）'
        : '📣 等待 ' + curProf.nick + ' 叫地主…';
      dom.bidBar.classList.toggle('hidden', !isMyTurn);
      if (isMyTurn) {
        var bidBusy = Boolean(net.actionInFlight);
        dom.bidBtns[0].disabled = bidBusy;
        dom.bidBtns[1].disabled = bidBusy || game.maxBid >= 1;
        dom.bidBtns[2].disabled = bidBusy || game.maxBid >= 2;
        dom.bidBtns[3].disabled = bidBusy || game.maxBid >= 3;
      }
    } else if (game.phase === 'playing') {
      dom.bidBar.classList.add('hidden');
      if (isMyTurn) {
        var freeLead = !game.lastPlay || game.lastPlaySeat === net.mySeat;
        dom.turnBanner.textContent = freeLead
          ? '✨ 轮到你自由出牌！'
          : '🔥 轮到你接牌（压过：' + R.describePlay(game.lastPlay) + '）';
      } else {
        dom.turnBanner.textContent = '⏳ 等待 ' + curProf.nick + ' 出牌…';
      }
    } else {
      dom.bidBar.classList.add('hidden');
      dom.turnBanner.textContent = '🏆 本局已结束';
    }
  }

  function renderActionButtons() {
    if (dom.btnLayout) {
      dom.btnLayout.textContent = ui.layoutMode === 'stacks' ? '排列:叠列' : '排列:展开';
    }
    dom.btnSort.textContent = ui.sortMode === 'bomb' ? '理牌:炸弹' : '理牌:点数';
    var sel = getSelectedCardIds();
    dom.btnClear.classList.toggle('hidden', sel.length === 0);

    var canAct = !net.isSpectator && !net.actionInFlight && game.phase === 'playing' && game.turn === net.mySeat;
    var prevPlay = game.lastPlaySeat === net.mySeat ? null : game.lastPlay;
    var resolved = canAct && sel.length > 0 ? R.resolvePlayAgainst(sel, prevPlay) : null;

    dom.btnHint.disabled = !canAct;
    dom.btnPass.disabled = !canAct || !prevPlay;
    dom.btnPlay.disabled = !canAct || !resolved;
    dom.btnPlay.textContent = resolved ? '出牌 · ' + R.describePlay(resolved) : '出牌';
  }

  function renderHandTray() {
    dom.handTray.classList.remove('mode-two-row', 'mode-stacks');
    if (net.isStandby) {
      var targetAi = seatProfiles[net.standbyReplaceSeat];
      var targetAiName = targetAi && targetAi.isAI ? targetAi.nick : 'AI 猫';
      dom.handFan.innerHTML =
        '<div class="ddz-hand-notice">🎉 你已入房候补观战 · 本局结束自动接替 ' +
        escapeHtml(targetAiName) +
        ' 上桌，随时可发快捷表情加油！</div>';
      return;
    }
    if (net.isSpectator) {
      dom.handFan.innerHTML = '<div class="ddz-hand-notice">👀 你正在 4 猫房观战席实时观看牌局，随时可发快捷表情加油！</div>';
      return;
    }
    var rawHand = getMyHand();
    var sorted = R.sortCardIds(rawHand, ui.sortMode);
    if (sorted.length === 0) {
      dom.handFan.innerHTML = '';
      return;
    }

    var trayW = Math.max(300, (dom.handTray.clientWidth || 760) - 20);

    // Mode 1: Same-rank vertical stacks (DeskPark-style, super clear for pairs/triples/bombs!)
    if (ui.layoutMode === 'stacks') {
      dom.handTray.classList.add('mode-stacks');
      var cols = [];
      var rankToCol = {};
      for (var si = 0; si < sorted.length; si++) {
        var sc = R.parseCardId(sorted[si]);
        var rk = sc ? sc.rank : si;
        if (typeof rankToCol[rk] !== 'number') {
          rankToCol[rk] = cols.length;
          cols.push([]);
        }
        cols[rankToCol[rk]].push(sorted[si]);
      }
      var colCount = cols.length;
      var isShortVp = (window.innerHeight || 680) <= 480;
      var cardW = isShortVp ? ((window.innerHeight || 680) <= 385 ? 46 : 50) : trayW < 520 ? 54 : 68;
      var cardH = Math.round(cardW * 1.42);
      var maxColStep = Math.round(cardW * 0.88);
      var minColStep = Math.round(cardW * 0.44);
      var colStep =
        colCount <= 1
          ? 0
          : Math.max(minColStep, Math.min(maxColStep, Math.floor((trayW - cardW) / (colCount - 1))));
      var totalW = colCount <= 1 ? cardW : colStep * (colCount - 1) + cardW;
      var vStep = isShortVp
        ? Math.max(11, Math.round(cardH * 0.19))
        : Math.max(18, Math.round(cardH * 0.24));
      var tallest = 1;
      for (var ci = 0; ci < cols.length; ci++) {
        if (cols[ci].length > tallest) tallest = cols[ci].length;
      }
      var stageH = cardH + (tallest - 1) * vStep;
      var sHtml = '<div class="ddz-hand-stacks" style="width:' + totalW + 'px;height:' + stageH + 'px">';
      for (var cIdx = 0; cIdx < cols.length; cIdx++) {
        var col = cols[cIdx];
        for (var j = 0; j < col.length; j++) {
          var cid = col[j];
          var x = cIdx * colStep;
          var y = (tallest - col.length + j) * vStep;
          var z = cIdx * 10 + j + 1;
          var st = '--cw:' + cardW + 'px;left:' + x + 'px;top:' + y + 'px;z-index:' + z;
          sHtml += renderCardHtml(cid, Boolean(ui.selected[cid]), st);
        }
      }
      sHtml += '</div>';
      dom.handFan.innerHTML = sHtml;
      return;
    }

    // Mode 2: Fan layout with guaranteed minimum exposed index strip (auto-splits into 2 crisp staggered rows on narrow viewports!)
    var isShortFanVp = (window.innerHeight || 680) <= 480;
    var wideCardW = isShortFanVp
      ? ((window.innerHeight || 680) <= 385 ? 48 : 52)
      : trayW >= 720
        ? 74
        : trayW >= 540
          ? 64
          : 58;
    var minExposedStep = Math.ceil(wideCardW * 0.41); // >= 24..31px so rank "10"/"K"/"Q" + suit SVG are 100% unclipped!
    var singleRowStep =
      sorted.length <= 1 ? wideCardW : Math.floor((trayW - wideCardW) / (sorted.length - 1));

    if (sorted.length <= 1 || singleRowStep >= minExposedStep) {
      var step = sorted.length <= 1 ? wideCardW : Math.min(Math.round(wideCardW * 0.56), singleRowStep);
      var overlap = step - wideCardW;
      var rowHtml = '<div class="ddz-hand-row">';
      for (var i = 0; i < sorted.length; i++) {
        var st1 = '--cw:' + wideCardW + 'px;' + (i === 0 ? '' : 'margin-left:' + overlap + 'px;');
        rowHtml += renderCardHtml(sorted[i], Boolean(ui.selected[sorted[i]]), st1);
      }
      rowHtml += '</div>';
      dom.handFan.innerHTML = rowHtml;
      return;
    }

    // Narrow viewport with large hand (e.g. 17–20 cards in 400px 3-column lab):
    // Auto-split into 2 balanced staggered rows so EVERY card exposes >= 32px of crisp corner index!
    dom.handTray.classList.add('mode-two-row');
    var compactW = trayW < 440 ? 56 : 62;
    var compactH = Math.round(compactW * 1.42);
    var topCount = Math.ceil(sorted.length / 2);
    var topCards = sorted.slice(0, topCount);
    var botCards = sorted.slice(topCount);

    function renderRow(cards, rowCls, extraStyle) {
      var n = cards.length;
      var rStep =
        n <= 1
          ? compactW
          : Math.min(
              Math.round(compactW * 0.62),
              Math.max(Math.ceil(compactW * 0.44), Math.floor((trayW - compactW) / (n - 1))),
            );
      var rOverlap = rStep - compactW;
      var out = '<div class="ddz-hand-row ' + rowCls + '"' + (extraStyle ? ' style="' + extraStyle + '"' : '') + '>';
      for (var ri = 0; ri < n; ri++) {
        var cStyle = '--cw:' + compactW + 'px;' + (ri === 0 ? '' : 'margin-left:' + rOverlap + 'px;');
        out += renderCardHtml(cards[ri], Boolean(ui.selected[cards[ri]]), cStyle);
      }
      out += '</div>';
      return out;
    }

    var rowPullUp = -Math.round(compactH * 0.36);
    dom.handFan.innerHTML =
      renderRow(topCards, 'row-top', '') +
      renderRow(botCards, 'row-bottom', 'margin-top:' + rowPullUp + 'px');
  }

  function renderSettlementModal() {
    var landlordWon = game.winnerSeat === game.landlordSeat;
    var iAmLandlord = !net.isSpectator && net.mySeat === game.landlordSeat;
    var iWon = net.isSpectator ? true : landlordWon ? iAmLandlord : !iAmLandlord;
    var unitScore = game.baseCall * game.multiplier;

    dom.settleBadge.textContent = net.isSpectator ? '观战结束' : iWon ? '🎉 胜利' : '😅 惜败';
    dom.settleBadge.className = 'ddz-settle-badge' + (!iWon ? ' lose' : '');
    dom.settleTitle.textContent = landlordWon
      ? '👑 地主 ' + seatProfiles[game.landlordSeat].nick + ' 获胜！'
      : '🌾 农民阵营大胜！';
    var springTxt =
      game.springBonus === 'spring'
        ? ' · 🌸 春天 ×2'
        : game.springBonus === 'anti-spring'
          ? ' · 🌸 反春天 ×2'
          : '';
    dom.settleSub.textContent = '底分 ' + game.baseCall + ' × 倍数 ' + game.multiplier + ' = ' + unitScore + ' 🐟' + springTxt;

    var rows = '';
    for (var s = 0; s < 3; s++) {
      var isLL = s === game.landlordSeat;
      var won = landlordWon ? isLL : !isLL;
      var delta = isLL ? (won ? unitScore * 2 : -unitScore * 2) : won ? unitScore : -unitScore;
      rows +=
        '<div class="ddz-settle-row">' +
        '<span>' + (isLL ? '👑 地主 · ' : '🌾 农民 · ') + escapeHtml(seatProfiles[s].nick) + (s === net.mySeat ? ' (我)' : '') + '</span>' +
        '<span>余 ' + getSeatHandCount(s) + ' 张</span>' +
        '<span class="ddz-settle-score ' + (delta >= 0 ? 'pos' : 'neg') + '">' + (delta >= 0 ? '+' : '') + delta + ' 🐟</span>' +
        '</div>';
    }
    dom.settleRows.innerHTML = rows;
    renderSettlementWalletUi();
    if (dom.settleLb) dom.settleLb.classList.add('hidden');
    if (dom.btnNextRound) {
      if (ui.nrReqResetTimer) {
        clearTimeout(ui.nrReqResetTimer);
        ui.nrReqResetTimer = null;
      }
      var isGuestSettle = net.live && !net.isHost;
      var remMs = isGuestSettle ? Math.max(0, (ui.nrReqCooldownUntil || 0) - Date.now()) : 0;
      dom.btnNextRound.disabled = remMs > 0;
      dom.btnNextRound.textContent = isGuestSettle
        ? (remMs > 0 ? '⏳ 已催房主开下一局…' : '🔔 再来一局')
        : '🃏 再来一局';
      if (remMs > 0) {
        ui.nrReqResetTimer = setTimeout(function () {
          ui.nrReqResetTimer = null;
          if (dom.btnNextRound && net.live && !net.isHost && game.phase === 'settlement') {
            dom.btnNextRound.disabled = false;
            dom.btnNextRound.textContent = '🔔 再来一局';
          }
        }, remMs);
      }
    }
    dom.settlementModal.classList.remove('hidden');
  }

  // =========================================================================
  // GLOBAL LEADERBOARD (UNIFIED CAT COINS 🪙 — STRICTLY OFFLINE CSP)
  // =========================================================================

  function renderLbAvatarHtml(breed, isMe) {
    if (isMe && selfProfile.avatarDataUrl && selfProfile.avatarDataUrl.indexOf('data:image/') === 0) {
      return '<img src="' + escapeHtml(selfProfile.avatarDataUrl) + '" alt="" draggable="false"/>';
    }
    return buildCatAvatarSvg(breed || 'black');
  }

  function renderLeaderboardModal() {
    if (!dom.lbModal) return;
    var isGlobal = lbState.board !== 'game';
    var isAllScope = lbState.scope !== 'online';

    if (dom.lbBoardGlobal) {
      dom.lbBoardGlobal.classList.toggle('is-active', isGlobal);
      dom.lbBoardGlobal.setAttribute('aria-selected', isGlobal ? 'true' : 'false');
    }
    if (dom.lbBoardGame) {
      dom.lbBoardGame.classList.toggle('is-active', !isGlobal);
      dom.lbBoardGame.setAttribute('aria-selected', !isGlobal ? 'true' : 'false');
    }
    if (dom.lbTabAll) {
      dom.lbTabAll.classList.toggle('is-active', isAllScope);
      dom.lbTabAll.setAttribute('aria-selected', isAllScope ? 'true' : 'false');
    }
    if (dom.lbTabOnline) {
      dom.lbTabOnline.classList.toggle('is-active', !isAllScope);
      dom.lbTabOnline.setAttribute('aria-selected', !isAllScope ? 'true' : 'false');
    }
    if (dom.lbColHl) {
      dom.lbColHl.textContent = isGlobal ? '净赚 / 连胜' : '🌸春天 · 💣炸弹';
    }
    if (dom.lbMeLabel) {
      dom.lbMeLabel.textContent = isGlobal ? '我的全服总榜排名' : '我的斗地主排名';
    }

    if (dom.lbMeta) {
      var boardTitle = isGlobal ? '全服猫猫币总榜' : '三猫斗地主榜';
      var scopeTitle = isAllScope ? '全部' : '仅联机';
      if (lbState.loading) {
        dom.lbMeta.textContent = boardTitle + '（' + scopeTitle + '）· 同步中…';
      } else if (lbState.offline) {
        dom.lbMeta.textContent = boardTitle + '（' + scopeTitle + '）· 离线预览模式';
      } else if (lbState.totalPlayers > 0) {
        dom.lbMeta.textContent =
          boardTitle + '（' + scopeTitle + '）· 共 ' + formatCoins(lbState.totalPlayers) + ' 只牌友猫';
      } else {
        dom.lbMeta.textContent = boardTitle + '（' + scopeTitle + '）· Top 30';
      }
    }

    var lbCard = dom.lbModal.querySelector('.ddz-modal-card.leaderboard');
    if (lbCard) {
      var ruleHint = document.getElementById('ddz-lb-rule-hint');
      if (!ruleHint) {
        ruleHint = document.createElement('div');
        ruleHint.id = 'ddz-lb-rule-hint';
        ruleHint.className = 'ddz-lb-rule-hint';
        var controlsEl = lbCard.querySelector('.ddz-lb-controls');
        if (controlsEl) {
          lbCard.insertBefore(ruleHint, controlsEl);
        }
      }
      ruleHint.textContent = '🪙 联机对战结算猫猫币 · AI 练牌不计币 · 跌破 1,000 可领救济金';
    }

    var myId = getActivePlayerId();
    if (dom.lbList) {
      if (lbState.loading) {
        dom.lbList.innerHTML = '<div class="ddz-lb-state">🐾 正在拉取猫猫币排行，请稍候…</div>';
      } else if (lbState.offline) {
        dom.lbList.innerHTML =
          '<div class="ddz-lb-state">🐾 当前处于离线 / 预览模式，暂未连接全服榜单。<br/>你的本地 🪙 猫猫币余额与战绩已安全保存，联网对局后自动同步上榜！</div>';
      } else if (!Array.isArray(lbState.top) || lbState.top.length === 0) {
        dom.lbList.innerHTML =
          '<div class="ddz-lb-state">🃏 榜单虚位以待！<br/>完成一局联机斗地主即可赢取 🪙 猫猫币抢占全服第 1 名 👑</div>';
      } else {
        var rowsHtml = '';
        for (var i = 0; i < lbState.top.length; i++) {
          var item = lbState.top[i] || {};
          var rankNum = typeof item.rank === 'number' && item.rank > 0 ? item.rank : i + 1;
          var isMe = Boolean(item.player_id && item.player_id === myId);
          var rowCls = 'ddz-lb-row';
          if (rankNum === 1) rowCls += ' is-top1';
          else if (rankNum === 2) rowCls += ' is-top2';
          else if (rankNum === 3) rowCls += ' is-top3';
          if (isMe) rowCls += ' is-me';

          var rankBadge =
            rankNum === 1
              ? '<span class="ddz-lb-medal">🥇</span>'
              : rankNum === 2
                ? '<span class="ddz-lb-medal">🥈</span>'
                : rankNum === 3
                  ? '<span class="ddz-lb-medal">🥉</span>'
                  : '<span class="ddz-lb-rank-num">#' + rankNum + '</span>';

          var dispCoins =
            typeof item.coins === 'number' && isFinite(item.coins)
              ? Math.max(0, Math.round(item.coins))
              : typeof item.rank_score === 'number' && isFinite(item.rank_score)
                ? Math.max(0, Math.round(item.rank_score))
                : INITIAL_CAT_COINS;

          var dispWins =
            !isAllScope && typeof item.online_wins === 'number'
              ? item.online_wins
              : Number(item.wins) || 0;
          var dispGames =
            !isAllScope && typeof item.online_games === 'number'
              ? item.online_games
              : Number(item.games) || 0;
          var dispRate = formatWinRatePct(dispWins, dispGames, item.win_rate);
          var dispStreak = Number(item.best_streak) || 0;
          var dispSpring =
            typeof item.springs === 'number'
              ? item.springs
              : typeof item.extra_a === 'number'
                ? item.extra_a
                : Number(item.best_metric) || 0;
          var dispBombs =
            typeof item.bombs === 'number'
              ? item.bombs
              : typeof item.extra_b === 'number'
                ? item.extra_b
                : 0;
          var dispNet =
            typeof item.net_coins === 'number' && isFinite(item.net_coins)
              ? Math.round(item.net_coins)
              : typeof item.total_delta === 'number' && isFinite(item.total_delta)
                ? Math.round(item.total_delta)
                : dispCoins - INITIAL_CAT_COINS;
          var dispName = (typeof item.player_name === 'string' && item.player_name.trim()) || '神秘猫友';

          var hlHtml = '';
          if (isGlobal) {
            hlHtml =
              '<span class="ddz-lb-hl-tag ' + (dispNet >= 0 ? 'net-pos' : 'net-neg') + '">净' +
              (dispNet >= 0 ? '+' : '-') + formatCoins(Math.abs(dispNet)) +
              '</span>' +
              (dispStreak > 0 ? '<span class="ddz-lb-hl-tag streak">🔥' + dispStreak + '</span>' : '');
          } else {
            hlHtml =
              '<span class="ddz-lb-hl-tag spring">🌸' + dispSpring + '</span>' +
              '<span class="ddz-lb-hl-tag bomb">💣' + dispBombs + '</span>';
          }

          rowsHtml +=
            '<div class="' + rowCls + '">' +
            '<div class="ddz-lb-rank-cell">' + rankBadge + '</div>' +
            '<div class="ddz-lb-player-cell">' +
            '<div class="ddz-lb-mini-avatar">' + renderLbAvatarHtml(item.breed, isMe) + '</div>' +
            '<span class="ddz-lb-player-name">' + escapeHtml(dispName) + '</span>' +
            (isMe ? '<span class="ddz-lb-me-tag">我</span>' : '') +
            '</div>' +
            '<div class="ddz-lb-score-cell"><span class="ddz-lb-score-pill">🪙 ' + formatCoins(dispCoins) + '</span></div>' +
            '<div class="ddz-lb-win-cell">' + dispRate + ' · ' + dispGames + '局</div>' +
            '<div class="ddz-lb-hl-cell">' + hlHtml + '</div>' +
            '</div>';
        }
        dom.lbList.innerHTML = rowsHtml;
      }
    }

    // Pinned bottom "我的排名" footer card (rank + 🪙 coins + win rate + conditional < 1000 relief button)
    if (dom.lbMeAvatar) {
      dom.lbMeAvatar.innerHTML = renderLbAvatarHtml(selfProfile.breed, true);
    }
    if (dom.lbMeName) {
      dom.lbMeName.textContent = selfProfile.nick || '小黑猫';
    }
    if (dom.lbMe) {
      dom.lbMe.classList.toggle('is-offline', Boolean(lbState.offline));
    }
    if (dom.lbMeStats) {
      var localGames = (stats.wins || 0) + (stats.losses || 0);
      var localRate = formatWinRatePct(stats.wins, localGames);
      if (lbState.loading) {
        dom.lbMeStats.innerHTML =
          '<span class="ddz-lb-me-chip coins">🪙 ' + formatCoins(walletState.coins) + '</span>' +
          '<span class="ddz-lb-me-chip">同步排名中…</span>';
      } else if (!lbState.offline && lbState.me && typeof lbState.me.global_rank === 'number' && lbState.me.global_rank > 0) {
        var me = lbState.me;
        var meWins = !isAllScope && typeof me.online_wins === 'number' ? me.online_wins : Number(me.wins) || 0;
        var meGames = !isAllScope && typeof me.online_games === 'number' ? me.online_games : Number(me.games) || 0;
        var meRate = formatWinRatePct(meWins, meGames, me.win_rate);
        var meCoins =
          typeof me.coins === 'number' && isFinite(me.coins)
            ? Math.max(0, Math.round(me.coins))
            : walletState.coins;
        dom.lbMeStats.innerHTML =
          '<span class="ddz-lb-me-rank">第 ' + me.global_rank + ' 名</span>' +
          '<span class="ddz-lb-me-chip coins">🪙 ' + formatCoins(meCoins) + '</span>' +
          '<span class="ddz-lb-me-chip">' + meRate + ' · ' + meGames + '局</span>';
      } else if (!lbState.offline) {
        dom.lbMeStats.innerHTML =
          '<span class="ddz-lb-me-rank">暂未上榜</span>' +
          '<span class="ddz-lb-me-chip coins">🪙 ' + formatCoins(walletState.coins) + '</span>' +
          '<span class="ddz-lb-me-chip">' + localRate + ' · ' + localGames + '局</span>';
      } else {
        dom.lbMeStats.innerHTML =
          '<span class="ddz-lb-me-rank">本地战绩</span>' +
          '<span class="ddz-lb-me-chip coins">🪙 ' + formatCoins(walletState.coins) + '</span>' +
          '<span class="ddz-lb-me-chip">' + stats.wins + '胜 ' + stats.losses + '负 · ' + localRate + '</span>';
      }
    }
    if (dom.lbReliefBtn) {
      dom.lbReliefBtn.classList.toggle('hidden', !isReliefEligible());
      dom.lbReliefBtn.disabled = Boolean(walletState.claiming);
    }
  }

  function loadLeaderboard(boardOrScope, maybeScope) {
    if (boardOrScope === 'global' || boardOrScope === 'game') {
      lbState.board = boardOrScope;
      if (maybeScope === 'all' || maybeScope === 'online') {
        lbState.scope = maybeScope;
      }
    } else if (boardOrScope === 'all' || boardOrScope === 'online') {
      lbState.scope = boardOrScope;
    } else if (maybeScope === 'all' || maybeScope === 'online') {
      lbState.scope = maybeScope;
    }

    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.get !== 'function') {
      lbState.loading = false;
      lbState.offline = true;
      lbState.top = [];
      lbState.me = null;
      renderLeaderboardModal();
      return;
    }

    var reqId = ++lbState.requestSeq;
    lbState.loading = true;
    lbState.offline = false;
    renderLeaderboardModal();

    var pid = getActivePlayerId();
    var isGlobal = lbState.board !== 'game';
    try {
      Promise.resolve(
        SDK.leaderboard.get({
          global: isGlobal,
          mode: isGlobal ? 'all' : 'standard',
          scope: lbState.scope,
          limit: 30,
          playerId: pid,
          player_id: pid,
        }),
      )
        .then(function (res) {
          if (reqId !== lbState.requestSeq) return;
          lbState.loading = false;
          if (res && res.ok) {
            lbState.offline = false;
            lbState.top = Array.isArray(res.top) ? res.top.slice(0, 30) : [];
            lbState.totalPlayers =
              typeof res.total_players === 'number' ? res.total_players : lbState.top.length;
            lbState.me = res.me && typeof res.me === 'object' ? res.me : null;
            var syncedCoins = extractCoinsFromRes(res);
            if (syncedCoins !== null) {
              walletState.synced = true;
              walletState.lastSyncedPid = pid;
              setCatCoins(syncedCoins, { animate: false, refreshLbUi: false });
            }
          } else {
            lbState.offline = true;
            lbState.top = [];
            lbState.me = null;
          }
          renderLeaderboardModal();
        })
        .catch(function () {
          if (reqId !== lbState.requestSeq) return;
          lbState.loading = false;
          lbState.offline = true;
          lbState.top = [];
          lbState.me = null;
          renderLeaderboardModal();
        });
    } catch (_e) {
      if (reqId !== lbState.requestSeq) return;
      lbState.loading = false;
      lbState.offline = true;
      lbState.top = [];
      lbState.me = null;
      renderLeaderboardModal();
    }
  }

  function openLeaderboardModal(boardOrScope, maybeScope) {
    if (!dom.lbModal) return;
    lbState.open = true;
    dom.lbModal.classList.remove('hidden');
    if (boardOrScope === 'global' || boardOrScope === 'game') {
      loadLeaderboard(boardOrScope, maybeScope || lbState.scope || 'all');
    } else if (boardOrScope === 'all' || boardOrScope === 'online') {
      loadLeaderboard(lbState.board || 'global', boardOrScope);
    } else {
      loadLeaderboard(lbState.board || 'global', lbState.scope || 'all');
    }
  }

  function closeLeaderboardModal() {
    if (!dom.lbModal) return;
    lbState.open = false;
    dom.lbModal.classList.add('hidden');
  }

  function submitRoundToLeaderboard(iWon, delta, preMatchCoins, isRealOnline, iAmLandlord) {
    if (net.isSpectator || net.mySeat < 0 || game.roundSubmitted) return;
    game.roundSubmitted = true;
    if (dom.settleLb) dom.settleLb.classList.add('hidden');
    var onlineFlag = typeof isRealOnline === 'boolean' ? isRealOnline : isRealOnlineMatch();
    var landlordFlag = typeof iAmLandlord === 'boolean' ? iAmLandlord : net.mySeat === game.landlordSeat;
    var baseCoins = typeof preMatchCoins === 'number' && isFinite(preMatchCoins) ? preMatchCoins : walletState.coins;
    var clampedDelta = Math.max(-200, Math.min(200, Math.round(Number(delta) || 0)));

    function applyOfflineFallback() {
      if (!onlineFlag) {
        walletState.lastCoinDelta = 0;
        walletState.lastCoinReason = 'AI_PRACTICE';
        walletState.lastCoinError = '';
        walletState.hasSettlementCoins = true;
        renderSettlementWalletUi();
        return;
      }
      var estDelta = estimateLocalCoinDelta(iWon, clampedDelta, true, game.springBonus, game.roundBombCount);
      var nextCoins = Math.max(0, baseCoins + estDelta);
      walletState.lastCoinDelta = nextCoins - baseCoins;
      walletState.lastCoinReason = '';
      walletState.lastCoinError = '';
      walletState.hasSettlementCoins = true;
      setCatCoins(nextCoins, { animate: walletState.lastCoinDelta !== 0 });
    }

    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.submit !== 'function') {
      applyOfflineFallback();
      return;
    }

    var payload = {
      mode: 'standard',
      player_id: getActivePlayerId(),
      player_name: selfProfile.nick || '小黑猫',
      breed: selfProfile.breed || 'black',
      won: Boolean(iWon),
      is_online: onlineFlag,
      team: landlordFlag ? 'landlord' : 'farmers',
      delta_score: clampedDelta,
      highlight: {
        spring: game.springBonus ? 1 : 0,
        bombs: game.roundBombCount || 0,
      },
    };
    if (onlineFlag) {
      var rid = buildOnlineRoundId();
      if (rid) payload.round_id = rid;
    }

    try {
      Promise.resolve(SDK.leaderboard.submit(payload))
        .then(function (res) {
          if (!res || res.offline === true) {
            applyOfflineFallback();
            return;
          }
          if (res.ok !== true) {
            var errCoins = extractCoinsFromRes(res);
            walletState.lastCoinDelta = 0;
            walletState.lastCoinReason = 'ERROR';
            walletState.lastCoinError = extractErrorFromRes(res) || '本局未计入猫猫币';
            walletState.hasSettlementCoins = true;
            if (errCoins !== null) {
              walletState.synced = true;
              walletState.lastSyncedPid = payload.player_id;
              setCatCoins(errCoins, { animate: false });
            } else {
              setCatCoins(baseCoins, { animate: false });
            }
            if (dom.settleLb) dom.settleLb.classList.add('hidden');
            return;
          }

          var coinReason = extractCoinReasonFromRes(res);
          if (!onlineFlag && !coinReason) {
            coinReason = 'AI_PRACTICE';
          }
          var serverCoins = extractCoinsFromRes(res);
          var serverCoinDelta = extractCoinDeltaFromRes(res);
          walletState.lastCoinReason = coinReason;
          walletState.lastCoinError = '';
          walletState.hasSettlementCoins = true;

          if (serverCoins !== null) {
            walletState.synced = true;
            walletState.lastSyncedPid = payload.player_id;
            walletState.lastCoinDelta =
              serverCoinDelta !== null ? serverCoinDelta : serverCoins - baseCoins;
            setCatCoins(serverCoins, { animate: walletState.lastCoinDelta !== 0 });
          } else if (serverCoinDelta !== null) {
            var nextC = Math.max(0, baseCoins + serverCoinDelta);
            walletState.lastCoinDelta = nextC - baseCoins;
            setCatCoins(nextC, { animate: walletState.lastCoinDelta !== 0 });
          } else {
            walletState.lastCoinDelta = 0;
            renderSettlementWalletUi();
          }

          var globalRank =
            typeof res.global_rank === 'number'
              ? res.global_rank
              : res.me && typeof res.me.global_rank === 'number'
                ? res.me.global_rank
                : null;
          if (res.me && typeof res.me === 'object') {
            lbState.me = res.me;
          }
          if (typeof res.total_players === 'number') {
            lbState.totalPlayers = res.total_players;
          }
          if (Array.isArray(res.top) && lbState.scope === 'all' && lbState.board === 'game') {
            lbState.top = res.top.slice(0, 30);
          }
          if (globalRank !== null && dom.settleLb && dom.settleLbText) {
            dom.settleLbText.textContent =
              '🏆 全服第 ' + globalRank + ' 名 · 🪙 ' + formatCoins(walletState.coins) + ' 猫猫币';
            dom.settleLb.classList.remove('hidden');
          }
          if (lbState.open) {
            renderLeaderboardModal();
          }
        })
        .catch(function () {
          applyOfflineFallback();
        });
    } catch (_e) {
      applyOfflineFallback();
    }
  }

  function renderAll() {
    renderTopBar();
    renderStatsMini();
    renderSeats();
    renderPlayedZones();
    renderCenterHub();
    renderActionButtons();
    renderAfkUI();
    renderHandTray();
    syncTurnClock();
  }

  // =========================================================================
  // INTERACTIONS & EVENTS
  // =========================================================================

  function setCardSelected(cardId, val) {
    if (!cardId || net.isSpectator) return;
    if (val) ui.selected[cardId] = true;
    else delete ui.selected[cardId];
    playSfx('flick');
    renderActionButtons();
    // Toggle selection class in-place so active touch pointers keep capture during swipe-select!
    var existing = dom.handFan.querySelector('.ddz-card[data-card-id="' + cardId + '"]');
    if (existing) {
      existing.classList.toggle('selected', Boolean(val));
    } else {
      renderHandTray();
    }
  }

  function handleHintClick() {
    if (net.isSpectator || game.phase !== 'playing' || game.turn !== net.mySeat) return;
    onManualPlayerAction(false);
    var hand = getMyHand();
    var prevPlay = game.lastPlaySeat === net.mySeat ? null : game.lastPlay;
    if (ui.hintCache.length === 0) {
      ui.hintCache = R.generateLegalMoves(hand, prevPlay);
      ui.hintIndex = 0;
    }
    if (ui.hintCache.length === 0) {
      showSeatSpeech(net.mySeat, '😅 没有大过上家的牌，请点不出', 2000);
      playSfx('pass');
      return;
    }
    var pick = ui.hintCache[ui.hintIndex % ui.hintCache.length];
    ui.hintIndex = (ui.hintIndex + 1) % ui.hintCache.length;
    ui.selected = {};
    for (var i = 0; i < pick.cardIds.length; i++) ui.selected[pick.cardIds[i]] = true;
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  }

  function handlePlayClick() {
    if (net.isSpectator || net.actionInFlight || game.phase !== 'playing' || game.turn !== net.mySeat) return;
    var sel = getSelectedCardIds();
    if (sel.length === 0) return;
    onManualPlayerAction(false);
    executePlay(net.mySeat, sel);
  }

  function handlePassClick() {
    if (net.isSpectator || net.actionInFlight || game.phase !== 'playing' || game.turn !== net.mySeat) return;
    onManualPlayerAction(false);
    executePass(net.mySeat);
  }

  dom.handFan.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0 || net.isSpectator) return;
    var cardEl = ev.target.closest('.ddz-card');
    if (!cardEl) return;
    var cid = cardEl.dataset.cardId;
    if (!cid) return;
    if (ev.pointerType === 'touch') {
      ev.preventDefault();
    }
    onManualPlayerAction(false);
    ui.dragActive = true;
    ui.dragPointerId = ev.pointerId;
    ui.dragLastCardId = cid;
    ui.dragSelectState = !ui.selected[cid];
    setCardSelected(cid, ui.dragSelectState);
  });

  function applyDragSelectAtCard(cardEl) {
    if (!cardEl) return;
    var cid = cardEl.dataset.cardId;
    if (!cid || cid === ui.dragLastCardId) return;
    ui.dragLastCardId = cid;
    if (Boolean(ui.selected[cid]) !== ui.dragSelectState) {
      setCardSelected(cid, ui.dragSelectState);
    }
  }

  dom.handFan.addEventListener('pointerover', function (ev) {
    if (!ui.dragActive || net.isSpectator) return;
    if (ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    applyDragSelectAtCard(ev.target.closest('.ddz-card'));
  });

  window.addEventListener('pointermove', function (ev) {
    if (!ui.dragActive || net.isSpectator) return;
    if (ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    if (ev.pointerType === 'touch') {
      ev.preventDefault();
    }
    var hit = document.elementFromPoint(ev.clientX, ev.clientY);
    var cardEl = hit && hit.closest ? hit.closest('.ddz-card') : null;
    if (cardEl && dom.handFan.contains(cardEl)) {
      applyDragSelectAtCard(cardEl);
    }
  });

  function endHandDrag(ev) {
    if (!ui.dragActive) return;
    if (ev && ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    ui.dragActive = false;
    ui.dragPointerId = null;
    ui.dragLastCardId = null;
  }

  window.addEventListener('pointerup', endHandDrag);
  window.addEventListener('pointercancel', endHandDrag);

  dom.handTray.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    if (Object.keys(ui.selected).length > 0) {
      clearSelection();
      playSfx('flick');
      renderActionButtons();
      renderHandTray();
    }
  });

  for (var bi = 0; bi < dom.bidBtns.length; bi++) {
    dom.bidBtns[bi].addEventListener('click', function () {
      var val = Number(this.dataset.bid);
      if (!net.isSpectator && !net.actionInFlight) {
        onManualPlayerAction(false);
        executeBid(net.mySeat, val);
      }
    });
  }

  if (dom.btnAfk) {
    dom.btnAfk.addEventListener('click', function () {
      if (net.isSpectator || net.isStandby) return;
      setAutoPlayMode(!afk.autoPlayMode, true);
    });
  }

  if (dom.btnCancelAfk) {
    dom.btnCancelAfk.addEventListener('click', function () {
      setAutoPlayMode(false, true);
    });
  }

  if (dom.btnLayout) {
    dom.btnLayout.addEventListener('click', function () {
      ui.layoutMode = ui.layoutMode === 'fan' ? 'stacks' : 'fan';
      saveStats();
      playSfx('flick');
      renderActionButtons();
      renderHandTray();
    });
  }

  if (dom.btnFourColor) {
    dom.btnFourColor.addEventListener('click', function () {
      ui.fourColor = !ui.fourColor;
      saveStats();
      playSfx('flick');
      renderTopBar();
    });
  }

  dom.btnSort.addEventListener('click', function () {
    ui.sortMode = ui.sortMode === 'rank' ? 'bomb' : 'rank';
    saveStats();
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  });

  dom.btnClear.addEventListener('click', function () {
    clearSelection();
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  });

  dom.btnHint.addEventListener('click', handleHintClick);
  dom.btnPass.addEventListener('click', handlePassClick);
  dom.btnPlay.addEventListener('click', handlePlayClick);

  dom.btnMute.addEventListener('click', function () {
    soundMuted = !soundMuted;
    saveStats();
    renderTopBar();
  });

  dom.btnRestart.addEventListener('click', function () {
    if (net.live && !net.isHost) {
      if (game.phase === 'settlement') {
        startNewRound(true);
      } else {
        var now = Date.now();
        if (now < (ui.nrReqCooldownUntil || 0)) {
          showToast('已提醒房主，请稍候…', 1800);
          return;
        }
        ui.nrReqCooldownUntil = now + 2500;
        sendVisitPayload({ t: 'v_ddz_nr' });
        showToast('已请求房主重新发牌，联机对局由房主控制重开~', 2400);
      }
      return;
    }
    startNewRound(true);
  });

  dom.btnNextRound.addEventListener('click', function () {
    startNewRound(true);
  });

  dom.btnCloseSettle.addEventListener('click', function () {
    dom.settlementModal.classList.add('hidden');
  });

  dom.btnRules.addEventListener('click', function () {
    dom.rulesModal.classList.remove('hidden');
  });
  dom.rulesClose.addEventListener('click', function () {
    dom.rulesModal.classList.add('hidden');
  });
  dom.rulesModal.addEventListener('click', function (ev) {
    if (ev.target === dom.rulesModal) dom.rulesModal.classList.add('hidden');
  });

  if (dom.coinPill) {
    dom.coinPill.addEventListener('click', function () {
      playSfx('flick');
      openLeaderboardModal('global', lbState.scope);
    });
  }
  if (dom.btnRelief) {
    dom.btnRelief.addEventListener('click', function () {
      void handleClaimRelief();
    });
  }
  if (dom.settleReliefBtn) {
    dom.settleReliefBtn.addEventListener('click', function () {
      void handleClaimRelief();
    });
  }
  if (dom.lbReliefBtn) {
    dom.lbReliefBtn.addEventListener('click', function () {
      void handleClaimRelief();
    });
  }

  if (dom.btnLb) {
    dom.btnLb.addEventListener('click', function () {
      playSfx('flick');
      openLeaderboardModal(lbState.board, lbState.scope);
    });
  }
  if (dom.lbClose) {
    dom.lbClose.addEventListener('click', closeLeaderboardModal);
  }
  if (dom.lbModal) {
    dom.lbModal.addEventListener('click', function (ev) {
      if (ev.target === dom.lbModal) closeLeaderboardModal();
    });
  }
  if (dom.lbRefresh) {
    dom.lbRefresh.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard(lbState.board, lbState.scope);
    });
  }
  if (dom.lbBoardGlobal) {
    dom.lbBoardGlobal.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard('global', lbState.scope);
    });
  }
  if (dom.lbBoardGame) {
    dom.lbBoardGame.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard('game', lbState.scope);
    });
  }
  if (dom.lbTabAll) {
    dom.lbTabAll.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard(lbState.board, 'all');
    });
  }
  if (dom.lbTabOnline) {
    dom.lbTabOnline.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard(lbState.board, 'online');
    });
  }
  if (dom.settleLbOpen) {
    dom.settleLbOpen.addEventListener('click', function () {
      playSfx('flick');
      dom.settlementModal.classList.add('hidden');
      openLeaderboardModal('global', 'all');
    });
  }

  if (dom.btnEmoteToggle && dom.emotesBox) {
    dom.btnEmoteToggle.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var nextOpen = !dom.emotesBox.classList.contains('is-popover-open');
      dom.emotesBox.classList.toggle('is-popover-open', nextOpen);
      dom.btnEmoteToggle.classList.toggle('is-open', nextOpen);
      dom.btnEmoteToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      if (dom.actionDock) dom.actionDock.classList.toggle('has-emote-popover', nextOpen);
    });
    document.addEventListener('click', function (ev) {
      if (!dom.emotesBox.classList.contains('is-popover-open')) return;
      if (dom.emoteWrap && dom.emoteWrap.contains(ev.target)) return;
      closeEmotePopover();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && dom.emotesBox.classList.contains('is-popover-open')) {
        closeEmotePopover();
      }
    });
  }

  var emoteBtns = document.querySelectorAll('.ddz-emote-btn');
  for (var ei = 0; ei < emoteBtns.length; ei++) {
    emoteBtns[ei].addEventListener('click', function () {
      var id = this.dataset.emote;
      var em = EMOTES[id];
      if (!em) return;
      closeEmotePopover();
      var s = viewBaseSeat();
      showSeatSpeech(s, em.text, 2200);
      playSfx('flick');
      if (net.live) sendVisitPayload({ t: 'v_ddz_em', s: s, id: em.id });
    });
  }

  // Matchmaking / Recruit / AI Fill / AI Style handlers
  function toggleAiStyle() {
    if (net.live && !net.isHost) return;
    ui.aiStyle = ui.aiStyle === 'smart' ? 'casual' : 'smart';
    saveStats();
    playSfx('flick');
    showSeatSpeech(viewBaseSeat(), ui.aiStyle === 'casual' ? '🐾 已切换为 休闲 AI 牌风' : '🧠 已切换为 精明 AI 牌风', 2000);
    renderTopBar();
    renderSeats();
  }

  if (dom.btnAiStyle) {
    dom.btnAiStyle.addEventListener('click', toggleAiStyle);
  }

  for (var aSeatV = 0; aSeatV < 3; aSeatV++) {
    var seatRoot = dom.seats[aSeatV];
    if (!seatRoot) continue;
    var badgeNode = seatRoot.querySelector('[data-slot="aibadge"]');
    if (badgeNode) {
      badgeNode.addEventListener('click', function () {
        if (!this.classList.contains('is-clickable')) return;
        toggleAiStyle();
      });
    }
  }

  if (dom.btnMatch) {
    dom.btnMatch.addEventListener('click', function () {
      if (net.room) return;
      if (!SDK || !SDK.visit || typeof SDK.visit.startMatch !== 'function') {
        showSeatSpeech(viewBaseSeat(), '🐾 请右键小猫 → 串门 → 匹配牌友，成房后自动入桌喵~', 3200);
        return;
      }
      if (net.matching) {
        if (typeof SDK.visit.cancelMatch === 'function') {
          Promise.resolve(SDK.visit.cancelMatch())
            .then(function () {
              net.matching = false;
              renderTopBar();
              showSeatSpeech(viewBaseSeat(), '已取消匹配，继续单猫练牌~', 2000);
            })
            .catch(function () {
              net.matching = false;
              renderTopBar();
            });
        } else {
          net.matching = false;
          renderTopBar();
        }
        return;
      }
      net.matching = true;
      renderTopBar();
      var useAiFallback = Boolean(net.aiFallbackEnabled);
      Promise.resolve(SDK.visit.startMatch({ partyMode: 'trio', aiFallbackSec: useAiFallback ? 8 : 0 }))
        .then(function (res) {
          if (res && (res.ok || res.matching)) {
            net.matching = true;
            showSeatSpeech(
              viewBaseSeat(),
              useAiFallback
                ? '🎲 专属池匹配牌友中（8 秒无真人自动拉 🤖 AI 开打并持续招人）~'
                : '🎲 纯真人牌友匹配中（已关闭 AI 兜底，等待真人入桌）~',
              3200
            );
          } else {
            net.matching = false;
            showSeatSpeech(viewBaseSeat(), '😅 暂时无法发起匹配，可先和 AI 练牌或从右键串门匹配', 2600);
          }
          renderTopBar();
        })
        .catch(function () {
          net.matching = false;
          renderTopBar();
          showSeatSpeech(viewBaseSeat(), '😅 匹配请求未成功，请检查串门连接', 2400);
        });
    });
  }

  if (dom.aiFallbackChk) {
    dom.aiFallbackChk.addEventListener('change', function () {
      if (net.matching || net.room) return;
      net.aiFallbackEnabled = Boolean(this.checked);
      saveStats();
      renderTopBar();
    });
  }

  if (dom.btnRedealNew) {
    dom.btnRedealNew.addEventListener('click', function () {
      if (!net.room || net.room.role === 'guest' || net.standbyMembers.length === 0) return;
      var names = net.standbyMembers.map(function (x) { return x.nick; }).join('、');
      startNewRound(true);
      showVfx('🔄', '房主重发全新一局！欢迎「' + names + '」直接上桌开打 🎉', 'combo', 2800);
    });
  }

  if (dom.btnAiFill) {
    dom.btnAiFill.addEventListener('click', function () {
      if (!net.room || net.room.role === 'guest') return;
      if (isActiveMultiplayerRound()) {
        var aiCnt = seatProfiles.filter(function (p) { return !p.isHuman; }).length;
        showSeatSpeech(viewBaseSeat(), '🤖 当前已由 ' + aiCnt + ' 只 AI 补位开打中，新真猫入房下局自动顶替！', 2600);
        return;
      }
      net.live = true;
      net.waitingInvite = false;
      net.userChoseSolo = false;
      if (SDK && SDK.visit && typeof SDK.visit.invite === 'function') {
        Promise.resolve(SDK.visit.invite({ mode: 'doudizhu54' })).catch(function () {});
      }
      startNewRound(game.phase === 'settlement');
      showSeatSpeech(viewBaseSeat(), '🤖 已由 AI 补齐空位，发牌开打！', 2400);
    });
  }

  if (dom.btnRecruit) {
    dom.btnRecruit.addEventListener('click', function () {
      if (!net.room || net.room.role === 'guest') return;
      if (!SDK || !SDK.visit || typeof SDK.visit.recruitRoom !== 'function') {
        showSeatSpeech(viewBaseSeat(), '📣 请右键小猫 → 串门房开放招人，或复制房码邀好友入房喵~', 3200);
        return;
      }
      var nextOpen = !net.recruitOpen;
      Promise.resolve(SDK.visit.recruitRoom(nextOpen))
        .then(function (res) {
          if (res && res.ok) {
            net.recruitOpen = typeof res.matchOpen === 'boolean' ? res.matchOpen : nextOpen;
            if (typeof res.roomCode === 'string' && res.roomCode.trim()) {
              net.roomCode = res.roomCode.trim();
            }
            showSeatSpeech(
              viewBaseSeat(),
              net.recruitOpen
                ? '📣 已开启公开招猫' + (net.roomCode ? '（房码 ' + net.roomCode + '）' : '，真猫入房自动候补上桌！')
                : '已关闭公开招猫',
              2800,
            );
          } else {
            showSeatSpeech(viewBaseSeat(), '😅 当前暂无法切换招猫状态', 2200);
          }
          renderTopBar();
        })
        .catch(function () {
          showSeatSpeech(viewBaseSeat(), '😅 招猫请求未成功，请稍后再试', 2200);
        });
    });
  }

  dom.btnInvite.addEventListener('click', function () {
    if (!net.room || !SDK || !SDK.visit) return;
    if (net.waitingInvite) {
      net.waitingInvite = false;
      Promise.resolve(SDK.visit.cancelInvite()).catch(function () {});
      renderTopBar();
      return;
    }
    net.waitingInvite = true;
    net.userChoseSolo = false;
    renderTopBar();
    Promise.resolve(SDK.visit.invite({ mode: 'doudizhu54' }))
      .then(function () {
        showSeatSpeech(viewBaseSeat(), '🃏 已发出三猫斗地主邀请，等待猫友上桌…', 2600);
      })
      .catch(function () {
        net.waitingInvite = false;
        renderTopBar();
      });
  });

  dom.btnSolo.addEventListener('click', function () {
    clearSyncRetry();
    clearActionInFlight();
    net.userChoseSolo = true;
    if (net.live) {
      sendVisitPayload({ t: 'v_ddz_ex', s: net.mySeat });
      if (SDK && SDK.visit) Promise.resolve(SDK.visit.exit('solo')).catch(function () {});
    }
    if (net.room && net.room.roomMode === 'game_lobby' && SDK && SDK.visit && typeof SDK.visit.leaveLobby === 'function') {
      Promise.resolve(SDK.visit.leaveLobby()).catch(function () {});
    }
    net.live = false;
    net.waitingInvite = false;
    assignSeatsFromRoom();
    startNewRound(true);
  });

  dom.inviteAccept.addEventListener('click', function () {
    dom.inviteBanner.classList.add('hidden');
    if (!SDK || !SDK.visit || !net.room) return;
    Promise.resolve(SDK.visit.acceptInvite())
      .then(function () {
        net.live = true;
        net.waitingInvite = false;
        net.userChoseSolo = false;
        assignSeatsFromRoom();
        if (net.isHost) startNewRound(true);
        else {
          requestGuestSyncWithRetry();
          renderAll();
        }
      })
      .catch(function () {});
  });

  dom.inviteDecline.addEventListener('click', function () {
    dom.inviteBanner.classList.add('hidden');
    if (SDK && SDK.visit) Promise.resolve(SDK.visit.declineInvite()).catch(function () {});
  });

  window.addEventListener('keydown', function (ev) {
    if (dom.lbModal && !dom.lbModal.classList.contains('hidden')) {
      if (ev.key === 'Escape') closeLeaderboardModal();
      return;
    }
    if (!dom.rulesModal.classList.contains('hidden')) {
      if (ev.key === 'Escape') dom.rulesModal.classList.add('hidden');
      return;
    }
    if (!dom.settlementModal.classList.contains('hidden')) return;
    if (ev.code === 'Space') {
      ev.preventDefault();
      handlePlayClick();
    } else if (ev.key === 'h' || ev.key === 'H') {
      handleHintClick();
    } else if (ev.key === 'p' || ev.key === 'P') {
      handlePassClick();
    } else if (ev.key === 's' || ev.key === 'S') {
      dom.btnSort.click();
    } else if ((ev.key === 'l' || ev.key === 'L') && dom.btnLayout) {
      dom.btnLayout.click();
    }
  });

  window.addEventListener('resize', function () {
    renderHandTray();
  });
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(function () {
      renderHandTray();
    }).observe(dom.handTray);
  }

  // =========================================================================
  // KUROSKILL HOST BRIDGE & BOOT
  // =========================================================================

  function applyPetMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    if (typeof meta.name === 'string' && meta.name.trim()) selfProfile.nick = meta.name.trim();
    if (typeof meta.breed === 'string' && meta.breed.trim()) selfProfile.breed = meta.breed.trim();
    if (typeof meta.avatarDataUrl === 'string' && meta.avatarDataUrl.indexOf('data:image/') === 0) {
      selfProfile.avatarDataUrl = meta.avatarDataUrl;
    }
  }

  function handleRoomUpdate(nextRoom) {
    var prevWasHost = net.isHost;
    var wasMatching = net.matching;
    net.room = nextRoom || null;
    var nextRoomKey = getCurrentRoomKey();
    if (nextRoomKey !== afk.lastRoomKey) {
      afk.lastRoomKey = nextRoomKey;
      resetAfkState();
    }
    if (net.room) {
      net.matching = false;
      if (typeof net.room.matchOpen === 'boolean') net.recruitOpen = net.room.matchOpen;
      if (typeof net.room.roomCode === 'string') net.roomCode = net.room.roomCode.trim();
      if (net.room.self) {
        if (typeof net.room.self.nick === 'string' && net.room.self.nick.trim()) selfProfile.nick = net.room.self.nick.trim();
        if (typeof net.room.self.breed === 'string' && net.room.self.breed.trim()) selfProfile.breed = net.room.self.breed.trim();
        if (typeof net.room.self.avatarDataUrl === 'string' && net.room.self.avatarDataUrl.indexOf('data:image/') === 0) {
          selfProfile.avatarDataUrl = net.room.self.avatarDataUrl;
        }
      }
    } else {
      net.recruitOpen = false;
      net.roomCode = '';
    }

    if (getActivePlayerId() !== walletState.lastSyncedPid) {
      void syncWalletFromSdk(false);
    }

    if (!net.room) {
      clearSyncRetry();
      clearActionInFlight();
      net.waitingInvite = false;
      net.standbyMembers = [];
      net.isStandby = false;
      net.standbyReplaceSeat = -1;
      dom.inviteBanner.classList.add('hidden');
      if (net.live) {
        var hostMidRound = net.isHost && isActiveMultiplayerRound();
        net.live = false;
        if (hostMidRound) {
          for (var rs = 0; rs < 3; rs++) {
            if (rs !== net.mySeat && seatProfiles[rs].isHuman) {
              seatProfiles[rs].isHuman = false;
              seatProfiles[rs].aiTakeover = true;
            }
          }
          showSeatSpeech(viewBaseSeat(), '⚡ 已离开串门房间，AI 接管续打完成本局', 2600);
          renderAll();
          scheduleAiIfNeeded();
          return;
        }
        assignSeatsFromRoom();
        showSeatSpeech(0, '⚡ 已离开串门房间，已切回单猫 AI 练牌', 2400);
        startNewRound(false);
        return;
      }
      renderAll();
      return;
    }

    // Active multiplayer round in progress: NEVER wipe/abort! Gracefully handle mid-round join (standby) & disconnect (AI takeover)!
    if (net.live && isActiveMultiplayerRound()) {
      reconcileActiveRoundMembers(net.room);
      renderAll();
      return;
    }

    // Guest promoted to Host while waiting for initial deal before any cards arrived
    if (net.live && !prevWasHost && net.room.role !== 'guest' && game.phase !== 'settlement') {
      clearSyncRetry();
      clearActionInFlight();
      net.isHost = true;
      startNewRound(false);
      showToast('房主已切换，已为你无损重开本局（保留积分）', 3200);
      return;
    }

    if ((net.room.autoJoined || net.room.aiBackfill || wasMatching || (net.room.loopback && !net.userChoseSolo)) && !net.live) {
      net.live = true;
      net.waitingInvite = false;
      net.userChoseSolo = false;
      assignSeatsFromRoom();
      if (net.isHost) {
        startNewRound(false);
        var humanCnt = Array.isArray(net.room.members) ? net.room.members.length : 1;
        if (net.room.aiBackfill && humanCnt <= 1) {
          showSeatSpeech(viewBaseSeat(), '🤖 暂未匹到牌友，已先由 AI 猫陪打 · 公开招人中，真人匹配会自动顶替上桌！', 3800);
        } else if (wasMatching) {
          showSeatSpeech(viewBaseSeat(), '🎉 匹配成功！已入桌发牌', 2400);
        }
      } else {
        requestGuestSyncWithRetry();
        renderAll();
      }
      return;
    }

    assignSeatsFromRoom();
    renderAll();
  }

  async function boot() {
    if (!SDK) {
      ensureLocalPlayerId();
      assignSeatsFromRoom();
      startNewRound(false);
      return;
    }

    if (typeof SDK.on === 'function') {
      SDK.on('pet-changed', function (meta) {
        applyPetMeta(meta);
        if (net.room && net.room.self) {
          net.room.self.nick = selfProfile.nick;
          net.room.self.breed = selfProfile.breed;
          if (selfProfile.avatarDataUrl) net.room.self.avatarDataUrl = selfProfile.avatarDataUrl;
        }
        if (net.room && Array.isArray(net.room.members)) {
          for (var mi = 0; mi < net.room.members.length; mi++) {
            var m = net.room.members[mi];
            if (m && (m.isSelf || (net.room.self && m.uid === net.room.self.uid))) {
              if (selfProfile.avatarDataUrl) m.avatarDataUrl = selfProfile.avatarDataUrl;
            }
          }
        }
        if (isActiveMultiplayerRound()) {
          if (net.mySeat >= 0 && seatProfiles[net.mySeat]) {
            seatProfiles[net.mySeat].nick = selfProfile.nick;
            seatProfiles[net.mySeat].origNick = selfProfile.nick;
            seatProfiles[net.mySeat].breed = selfProfile.breed;
            if (selfProfile.avatarDataUrl) seatProfiles[net.mySeat].avatarDataUrl = selfProfile.avatarDataUrl;
          }
        } else {
          assignSeatsFromRoom();
        }
        renderSeats();
        if (lbState.open) renderLeaderboardModal();
      });
    }

    if (SDK.visit && typeof SDK.visit.on === 'function') {
      SDK.visit.on('roomChanged', handleRoomUpdate);
      SDK.visit.on('matchState', function (st) {
        if (!st || typeof st !== 'object') return;
        net.matching = Boolean(st.matching);
        net.matchVibe = st.vibe || null;
        renderTopBar();
      });
      SDK.visit.on('invite', function () {
        var peerName = (net.room && net.room.peer && net.room.peer.nick) || '猫友';
        dom.inviteText.textContent = '🃏 ' + peerName + ' 邀请你上桌打三猫斗地主！';
        dom.inviteBanner.classList.remove('hidden');
        playSfx('bid');
      });
      SDK.visit.on('inviteReply', function (ev) {
        net.waitingInvite = false;
        if (ev && ev.accept && net.room) {
          var alreadyLive = net.live;
          net.live = true;
          if (!alreadyLive) {
            assignSeatsFromRoom();
            if (net.isHost) {
              showSeatSpeech(net.mySeat, '🎉 猫友已上桌，发牌开打！', 2400);
              startNewRound(true);
            } else {
              requestGuestSyncWithRetry();
              renderAll();
            }
          } else if (isActiveMultiplayerRound()) {
            // Preserve mid-round state & seat newcomer as standby cleanly!
            reconcileActiveRoundMembers(net.room);
            renderAll();
          } else {
            assignSeatsFromRoom();
            if (net.isHost) startNewRound(true);
            else renderAll();
          }
        } else if (!net.live) {
          renderTopBar();
          showSeatSpeech(viewBaseSeat(), '😅 猫友暂时没空，先和 AI 练两把吧', 2200);
        }
      });
      SDK.visit.on('inviteCancel', function () {
        dom.inviteBanner.classList.add('hidden');
      });
      SDK.visit.on('msg', handleRemoteMessage);
      SDK.visit.on('error', function (err) {
        clearActionInFlight();
        var code = err && err.code ? String(err.code) : '';
        var detail = (err && (err.msg || err.message || err.code)) || '联机发送受限，请稍后重试';
        if (code === 'MATCH_TOO_FAST' || code === 'CLIENT_UPDATE_REQUIRED') {
          net.matching = false;
          renderTopBar();
        }
        showToast('⚠️ ' + detail, 2800);
        renderCenterHub();
        renderActionButtons();
      });
      SDK.visit.on('exit', function () {
        if (net.live && !net.isHost) {
          clearSyncRetry();
          clearActionInFlight();
          net.live = false;
          assignSeatsFromRoom();
          showSeatSpeech(0, '🚪 牌局已切换为单人 AI 接管', 2400);
          renderAll();
          scheduleAiIfNeeded();
        }
      });
    }

    var init = null;
    try {
      init = await SDK.ready();
    } catch (_e) {
      init = null;
    }
    if (init && init.petMeta) applyPetMeta(init.petMeta);
    try {
      if (SDK.pet && typeof SDK.pet.getMeta === 'function') {
        var fresh = await SDK.pet.getMeta();
        if (fresh) applyPetMeta(fresh);
      }
    } catch (_e) {}

    var needSavePlayerId = false;
    try {
      if (SDK.storage && typeof SDK.storage.get === 'function') {
        var saved = await SDK.storage.get(STORAGE_KEY);
        if (saved && typeof saved === 'object') {
          if (isValidPlayerId(saved.playerId)) stats.playerId = saved.playerId;
          if (typeof saved.wins === 'number') stats.wins = saved.wins;
          if (typeof saved.losses === 'number') stats.losses = saved.losses;
          if (typeof saved.fish === 'number') stats.fish = saved.fish;
          if (typeof saved.catCoins === 'number' && isFinite(saved.catCoins) && saved.catCoins >= 0) {
            stats.catCoins = Math.round(saved.catCoins);
            walletState.coins = stats.catCoins;
          }
          if (typeof saved.streak === 'number') stats.streak = saved.streak;
          if (typeof saved.bestStreak === 'number') stats.bestStreak = saved.bestStreak;
          if (typeof saved.springs === 'number') stats.springs = saved.springs;
          if (typeof saved.bombs === 'number') stats.bombs = saved.bombs;
          if (typeof saved.onlineWins === 'number') stats.onlineWins = saved.onlineWins;
          if (typeof saved.muted === 'boolean') soundMuted = saved.muted;
          if (saved.sortMode === 'bomb' || saved.sortMode === 'rank') ui.sortMode = saved.sortMode;
          if (saved.layoutMode === 'stacks' || saved.layoutMode === 'fan') ui.layoutMode = saved.layoutMode;
          if (typeof saved.fourColor === 'boolean') ui.fourColor = saved.fourColor;
          if (saved.aiStyle === 'casual' || saved.aiStyle === 'smart') ui.aiStyle = saved.aiStyle;
          if (typeof saved.aiFallback === 'boolean') net.aiFallbackEnabled = saved.aiFallback;
        }
      }
    } catch (_e) {}
    if (!isValidPlayerId(stats.playerId)) {
      ensureLocalPlayerId();
      needSavePlayerId = true;
    }
    if (needSavePlayerId) {
      saveStats();
    }

    try {
      if (SDK.visit && typeof SDK.visit.getMatchState === 'function') {
        var mst = await SDK.visit.getMatchState();
        if (mst && typeof mst === 'object') {
          net.matching = Boolean(mst.matching);
          net.matchVibe = mst.vibe || null;
        }
      }
    } catch (_e) {}

    var room = (init && init.room) || net.room || null;
    if (!room && SDK.visit && typeof SDK.visit.getRoom === 'function') {
      try {
        room = await SDK.visit.getRoom();
      } catch (_e) {
        room = null;
      }
    }

    if (room) {
      handleRoomUpdate(room);
      if (game.hands[0].length === 0 && (!net.live || net.isHost)) startNewRound(false);
    } else {
      assignSeatsFromRoom();
      startNewRound(false);
    }
    void syncWalletFromSdk(true);
  }

  window.__catDoudizhu = {
    getState: function () {
      return {
        roundNo: game.roundNo,
        phase: game.phase,
        turn: game.turn,
        mySeat: net.mySeat,
        isHost: net.isHost,
        live: net.live,
        matching: net.matching,
        recruitOpen: net.recruitOpen,
        isStandby: net.isStandby,
        standbyCount: net.standbyMembers.length,
        aiStyle: ui.aiStyle,
        landlordSeat: game.landlordSeat,
        baseCall: game.baseCall,
        multiplier: game.multiplier,
        handCounts: [0, 1, 2].map(getSeatHandCount),
        myHandCount: getMyHand().length,
        winnerSeat: game.winnerSeat,
        roundBombCount: game.roundBombCount,
        playerId: getActivePlayerId(),
        catCoins: walletState.coins,
        reliefEligible: isReliefEligible(),
        turnClockActive: turnClock.active,
        turnClockRemaining: turnClock.remainingSec,
        turnClockDuration: turnClock.durationSec,
        turnClockUrgent: Boolean(turnClock.active && turnClock.remainingSec <= 5),
        autoPlayMode: afk.autoPlayMode,
        consecutiveTimeouts: afk.consecutiveTimeouts,
      };
    },
    syncWallet: function () {
      return syncWalletFromSdk(true);
    },
    openLeaderboard: openLeaderboardModal,
    closeLeaderboard: closeLeaderboardModal,
  };

  void boot();
})();
