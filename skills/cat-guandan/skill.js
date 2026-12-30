/**
 * 4-Cat Guandan (四猫掼蛋 · KCS-CAT-GUANDAN)
 * Official KuroCat Skills API v3 (`visit.coop`, `pet.meta`, `pet.react`, `storage.local`)
 *
 * Features:
 * - Authentic 108-card 2v2 Guandan powered by CatGuandanRules
 * - Vertical-column 27-card hand layout with Rank & Bomb-Left sort modes
 * - Click, drag-sweep, column-badge selection, right-click clear & keyboard shortcuts
 * - 2v2 Smart Cooperative AI + 2-4 Cat Online Co-op (host-unicast private hands, 100% stranger-safe wire tokens)
 * - Procedural WebAudio SFX & live KuroCat avatar integration
 */
(function () {
  'use strict';

  var R = window.CatGuandanRules;
  if (!R) {
    throw new Error('CatGuandanRules not loaded');
  }

  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;
  var STORAGE_KEY = 'cat_guandan_stats_v1';
  var INITIAL_CAT_COINS = 10000;
  var RELIEF_THRESHOLD = 1000;
  var RELIEF_AMOUNT = 1000;
  var TURN_PLAY_SEC = 25;
  var TURN_TRIBUTE_SEC = 15;
  var HOST_REMOTE_GRACE_SEC = 3;
  var AUTO_PLAY_DELAY_MS = 800;
  var CONSECUTIVE_TIMEOUT_AUTO_THRESHOLD = 2;

  // Preset stranger-safe ASCII emote dictionary (only short ASCII `id` goes over the wire)
  var EMOTES = {
    pass_ok: { id: 'pass_ok', text: '🐾 顺走，队友冲！' },
    bomb: { id: 'bomb', text: '💣 别客气，炸他！' },
    hurry: { id: 'hurry', text: '⏱️ 快出牌喵~' },
    gg: { id: 'gg', text: '✨ 配合默契！' },
  };

  var BREED_PALETTES = {
    black: { fur: '#2B2D38', furHi: '#424554', ear: '#FFAEBE', eye: '#A9DF52', nose: '#FF8DA6', stroke: '#1E2028', blush: '#FF88A4', collar: '#EE4B62', bell: '#D8E3EE' },
    'orange-tabby': { fur: '#F5A64B', furHi: '#FFD08A', ear: '#FFC4BE', eye: '#432B1A', nose: '#F07E8F', stroke: '#A65B1E', stripe: '#D67422', blush: '#FF989E', belly: '#FFF2DC' },
    white: { fur: '#FAF6F0', furHi: '#FFFFFF', ear: '#FFC4CF', eye: '#59A6F5', nose: '#F593A5', stroke: '#B8A89A', blush: '#FFB0C0', mask: '#FFFFFF' },
    tuxedo: { fur: '#333642', furHi: '#4B4F5E', ear: '#FFBAC6', eye: '#EAB63E', nose: '#F590A2', stroke: '#23252E', mask: '#FFFFFF', blush: '#FF9FB2' },
    calico: { fur: '#FFFBF3', furHi: '#FFFFFF', ear: '#FFC2CA', eye: '#7CC95B', nose: '#F290A2', stroke: '#9C826E', mask: '#F49D4C', blush: '#FFA6B6' },
    siamese: { fur: '#F5EAD8', furHi: '#FFF9EF', ear: '#8E6F5E', eye: '#54B0F8', nose: '#5C4033', stroke: '#7D5E4C', mask: '#6E5040', blush: '#F4A6B4' },
    ragdoll: { fur: '#FAF3EA', furHi: '#FFFFFF', ear: '#F7C2CC', eye: '#60B8FF', nose: '#F294A6', stroke: '#9B897C', mask: '#BDA899', blush: '#FFAEC0' },
    dafeiyu: { fur: '#4B82CF', furHi: '#7DB2F7', ear: '#AEE1FF', eye: '#2C4D7E', nose: '#FF7C9C', stroke: '#2D548E', blush: '#FFA2BC', belly: '#E8F6FF' },
    naiwa: { fur: '#F9E063', furHi: '#FFF2A6', ear: '#FFF6C9', eye: '#4F5A68', nose: '#E59B2C', stroke: '#A87D1D', blush: '#FFA89A', belly: '#FFFBE2' },
  };

  var AI_PROFILES = [
    { nick: '小黑猫', breed: 'black' },
    { nick: '奶牛猫', breed: 'tuxedo' },
    { nick: '白团子', breed: 'white' },
    { nick: '大橘猫', breed: 'orange-tabby' },
  ];

  // =========================================================================
  // PROCEDURAL WEBAUDIO SFX ENGINE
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
      } catch (_e) {
        // ignore autoplay lock until next gesture
      }
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type, gainVal, delay) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainVal || 0.12, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playSfx(kind) {
    if (soundMuted) return;
    if (kind === 'flick') {
      playTone(680, 420, 0.05, 'triangle', 0.07, 0);
    } else if (kind === 'play') {
      playTone(340, 520, 0.07, 'triangle', 0.11, 0);
      playTone(540, 680, 0.06, 'sine', 0.08, 0.04);
    } else if (kind === 'pass') {
      playTone(230, 165, 0.09, 'sine', 0.09, 0);
    } else if (kind === 'bomb') {
      playTone(135, 38, 0.36, 'sawtooth', 0.2, 0);
      playTone(280, 95, 0.26, 'triangle', 0.14, 0.03);
      playTone(740, 1180, 0.2, 'sine', 0.1, 0.09);
    } else if (kind === 'sf') {
      var notesSf = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notesSf.length; i++) {
        playTone(notesSf[i], notesSf[i] * 1.03, 0.16, 'triangle', 0.11, i * 0.055);
      }
    } else if (kind === 'king') {
      playTone(110, 45, 0.45, 'sawtooth', 0.22, 0);
      playTone(523.25, 523.25, 0.28, 'triangle', 0.14, 0.05);
      playTone(659.25, 659.25, 0.28, 'triangle', 0.13, 0.12);
      playTone(783.99, 1046.5, 0.36, 'triangle', 0.15, 0.2);
    } else if (kind === 'wind') {
      playTone(380, 860, 0.26, 'sine', 0.1, 0);
      playTone(580, 1120, 0.22, 'triangle', 0.08, 0.08);
    } else if (kind === 'tribute') {
      playTone(587.3, 880, 0.14, 'triangle', 0.1, 0);
      playTone(880, 1174.6, 0.16, 'sine', 0.09, 0.09);
    } else if (kind === 'win') {
      var notesW = [523.25, 659.25, 783.99, 1046.5];
      for (var w = 0; w < notesW.length; w++) {
        playTone(notesW[w], notesW[w], 0.22, 'triangle', 0.12, w * 0.09);
      }
    } else if (kind === 'lose') {
      playTone(440, 392, 0.18, 'sine', 0.09, 0);
      playTone(349.2, 293.7, 0.26, 'sine', 0.09, 0.16);
    } else if (kind === 'tick') {
      playTone(880, 720, 0.055, 'sine', 0.08, 0);
      playTone(1174.6, 1046.5, 0.045, 'triangle', 0.045, 0.03);
    }
  }

  // =========================================================================
  // KAWAII PLUMP TOYBOX SVG CAT PORTRAITS & RAINBOW-CAT CARD BACKS
  // =========================================================================

  function buildCatAvatarSvg(breedId, isAlly) {
    var p = BREED_PALETTES[breedId] || BREED_PALETTES.black;
    var bgTop = isAlly === false ? '#FFF3F6' : '#EFF8FF';
    var bgBot = isAlly === false ? '#FFD9E2' : '#CFE9FF';
    var stripeMarkup = p.stripe
      ? '<path d="M26 20 Q28 24 27 27 M32 18 L32 26 M38 20 Q36 24 37 27" stroke="' +
        p.stripe +
        '" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
        '<path d="M13 38 L19 39 M14 43 L19 43 M51 38 L45 39 M50 43 L45 43" stroke="' +
        p.stripe +
        '" stroke-width="2" stroke-linecap="round"/>'
      : '';
    var tuxedoMask =
      breedId === 'tuxedo'
        ? '<path d="M29 22 Q32 34 24 38 Q16 42 18 52 Q32 58 46 52 Q48 42 40 38 Q32 34 35 22 Z" fill="#FFFFFF" opacity="0.96"/>'
        : breedId === 'siamese'
          ? '<ellipse cx="32" cy="40" rx="14" ry="11" fill="' + p.mask + '" opacity="0.88"/>'
          : p.mask && breedId !== 'white'
            ? '<path d="M15 24 Q25 20 29 31 Q22 36 14 34 Z" fill="' + p.mask + '" opacity="0.88"/>'
            : '';
    var bellyMarkup =
      '<path d="M18 55 Q32 49 46 55 L48 64 L16 64 Z" fill="' +
      (p.belly || p.fur) +
      '" stroke="' +
      p.stroke +
      '" stroke-width="1.6"/>';
    var collarMarkup = p.collar
      ? '<path d="M21 53 Q32 57.5 43 53" fill="none" stroke="' +
        p.collar +
        '" stroke-width="3.6" stroke-linecap="round"/>' +
        '<ellipse cx="32" cy="58.5" rx="4.2" ry="2.4" fill="' +
        (p.bell || '#DCE6F2') +
        '" stroke="' +
        p.stroke +
        '" stroke-width="1"/>' +
        '<polygon points="36.2,58.5 39,56.6 39,60.4" fill="' +
        (p.bell || '#DCE6F2') +
        '" stroke="' +
        p.stroke +
        '" stroke-width="0.8"/>'
      : '';
    var muzzleFill = breedId === 'black' ? p.furHi : breedId === 'siamese' ? '#583E30' : '#FFFFFF';
    var muzzleOpacity = breedId === 'black' ? '0.45' : '0.88';
    var gidSuffix = (isAlly === false ? '_e' : '_a');
    return (
      '<svg viewBox="0 0 64 64">' +
      '<defs>' +
      '<linearGradient id="bg_' + breedId + gidSuffix + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + bgTop + '"/>' +
      '<stop offset="100%" stop-color="' + bgBot + '"/>' +
      '</linearGradient>' +
      '<radialGradient id="fur_' + breedId + gidSuffix + '" cx="44%" cy="32%" r="68%">' +
      '<stop offset="0%" stop-color="' + (p.furHi || p.fur) + '"/>' +
      '<stop offset="100%" stop-color="' + p.fur + '"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect width="64" height="64" fill="url(#bg_' + breedId + gidSuffix + ')"/>' +
      bellyMarkup +
      '<path d="M13 38 C11 26 11 16 14 13 C17 11 24 16 27 20 Q32 18.5 37 20 C40 16 47 11 50 13 C53 16 53 26 51 38 C51 50 43 56 32 56 C21 56 13 50 13 38 Z" fill="url(#fur_' +
      breedId +
      gidSuffix +
      ')" stroke="' +
      p.stroke +
      '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M15.5 17 C17.5 16 21.5 18.5 23 22 L16.5 26 C15 22.5 14.8 18.5 15.5 17 Z" fill="' + p.ear + '"/>' +
      '<path d="M48.5 17 C46.5 16 42.5 18.5 41 22 L47.5 26 C49 22.5 49.2 18.5 48.5 17 Z" fill="' + p.ear + '"/>' +
      tuxedoMask +
      stripeMarkup +
      '<ellipse cx="28.6" cy="43.8" rx="4.4" ry="3.3" fill="' + muzzleFill + '" opacity="' + muzzleOpacity + '"/>' +
      '<ellipse cx="35.4" cy="43.8" rx="4.4" ry="3.3" fill="' + muzzleFill + '" opacity="' + muzzleOpacity + '"/>' +
      '<ellipse cx="19.5" cy="42.5" rx="4" ry="2.2" fill="' + (p.blush || '#FF9EB0') + '" opacity="0.55"/>' +
      '<ellipse cx="44.5" cy="42.5" rx="4" ry="2.2" fill="' + (p.blush || '#FF9EB0') + '" opacity="0.55"/>' +
      '<circle cx="23.5" cy="36.2" r="4.8" fill="' + p.eye + '"/>' +
      '<circle cx="40.5" cy="36.2" r="4.8" fill="' + p.eye + '"/>' +
      '<circle cx="23.6" cy="36.3" r="3.1" fill="#1C1921"/>' +
      '<circle cx="40.6" cy="36.3" r="3.1" fill="#1C1921"/>' +
      '<circle cx="22.1" cy="34.5" r="1.5" fill="#FFFFFF"/>' +
      '<circle cx="39.1" cy="34.5" r="1.5" fill="#FFFFFF"/>' +
      '<circle cx="25.1" cy="37.8" r="0.8" fill="#FFFFFF" opacity="0.9"/>' +
      '<circle cx="42.1" cy="37.8" r="0.8" fill="#FFFFFF" opacity="0.9"/>' +
      '<path d="M30.1 40.3 Q32 39.2 33.9 40.3 Q32 42.6 30.1 40.3 Z" fill="' + p.nose + '"/>' +
      '<path d="M27.6 44.3 Q29.8 46.6 32 44.1 Q34.2 46.6 36.4 44.3" fill="none" stroke="' + p.stroke + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M9 39 L15.5 40 M9.5 44 L16 43.8 M55 39 L48.5 40 M54.5 44 L48 43.8" stroke="' + p.stroke + '" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>' +
      collarMarkup +
      '</svg>'
    );
  }

  function buildRainbowCardBacksHtml(count, maxCards) {
    if (!count || count <= 0) return '';
    var showN = Math.max(1, Math.min(maxCards || 6, Math.ceil(count / 4)));
    var catSvg =
      '<svg class="gd-mini-back-cat" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M5 13 L4.5 6 L10 9.5 Q12 8.6 14 9.5 L19.5 6 L19 13 Q19 19 12 19.5 Q5 19 5 13 Z" fill="#FFFFFF" opacity="0.94"/>' +
      '<circle cx="9.6" cy="13.2" r="1" fill="#F08AA4"/>' +
      '<circle cx="14.4" cy="13.2" r="1" fill="#F08AA4"/>' +
      '<path d="M10.8 15.2 Q12 16.4 13.2 15.2" fill="none" stroke="#F08AA4" stroke-width="1.1" stroke-linecap="round"/>' +
      '</svg>';
    var html = '';
    for (var i = 0; i < showN; i++) {
      var isFront = i === showN - 1;
      html += '<span class="gd-mini-back"><span class="gd-mini-back-inner">' + (isFront ? catSvg : '') + '</span></span>';
    }
    return html;
  }

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================

  var dom = {
    app: document.getElementById('gd-app'),
    topbar: document.querySelector('.gd-topbar'),
    scoreRed: document.getElementById('gd-score-red'),
    scoreBlue: document.getElementById('gd-score-blue'),
    levelRed: document.getElementById('gd-level-red'),
    levelBlue: document.getElementById('gd-level-blue'),
    dealerRed: document.getElementById('gd-dealer-red'),
    dealerBlue: document.getElementById('gd-dealer-blue'),
    roundTag: document.getElementById('gd-round-tag'),
    curLevel: document.getElementById('gd-cur-level'),
    curWild: document.getElementById('gd-cur-wild'),
    roomPill: document.getElementById('gd-room-pill'),
    btnMatch: document.getElementById('gd-btn-match'),
    aiFallbackWrap: document.getElementById('gd-ai-fallback-wrap'),
    aiFallbackChk: document.getElementById('gd-chk-ai-fallback'),
    btnPairMode: document.getElementById('gd-btn-pair-mode'),
    btnInvite: document.getElementById('gd-btn-invite'),
    btnSolo: document.getElementById('gd-btn-solo'),
    coinPill: document.getElementById('gd-coin-pill'),
    coinVal: document.getElementById('gd-coin-val'),
    btnRelief: document.getElementById('gd-btn-relief'),
    btnTribute: document.getElementById('gd-btn-tribute'),
    btnLb: document.getElementById('gd-btn-lb'),
    btnSortTop: document.getElementById('gd-btn-sort-top'),
    btnRules: document.getElementById('gd-btn-rules'),
    btnMute: document.getElementById('gd-btn-mute'),
    btnRestart: document.getElementById('gd-btn-restart'),
    roomStrip: document.getElementById('gd-room-strip'),
    stripStatus: document.getElementById('gd-strip-status'),
    stripNotice: document.getElementById('gd-strip-notice'),
    btnRedealNew: document.getElementById('gd-btn-redeal-new'),
    btnAiStyle: document.getElementById('gd-btn-ai-style'),
    btnAiFill: document.getElementById('gd-btn-ai-fill'),
    btnRecruit: document.getElementById('gd-btn-recruit'),
    recruitGuestPill: document.getElementById('gd-recruit-guest-pill'),
    inviteBanner: document.getElementById('gd-invite-banner'),
    inviteText: document.getElementById('gd-invite-text'),
    inviteAccept: document.getElementById('gd-invite-accept'),
    inviteDecline: document.getElementById('gd-invite-decline'),
    turnBanner: document.getElementById('gd-turn-banner'),
    turnClock: document.getElementById('gd-turn-clock'),
    turnClockSec: document.getElementById('gd-turn-clock-sec'),
    tributeBar: document.getElementById('gd-tribute-bar'),
    tributeMsg: document.getElementById('gd-tribute-msg'),
    btnTributeConfirm: document.getElementById('gd-btn-tribute-confirm'),
    autoBanner: document.getElementById('gd-auto-banner'),
    btnAutoCancel: document.getElementById('gd-btn-auto-cancel'),
    vfxBanner: document.getElementById('gd-vfx-banner'),
    vfxIcon: document.getElementById('gd-vfx-icon'),
    vfxText: document.getElementById('gd-vfx-text'),
    toast: document.getElementById('gd-toast'),
    actionDock: document.querySelector('.gd-action-dock'),
    emoteWrap: document.getElementById('gd-emote-wrap'),
    btnEmoteToggle: document.getElementById('gd-btn-emote-toggle'),
    emotesBox: document.getElementById('gd-emotes'),
    statsMini: document.getElementById('gd-stats-mini'),
    btnSort: document.getElementById('gd-btn-sort'),
    btnAuto: document.getElementById('gd-btn-auto'),
    btnSf: document.getElementById('gd-btn-sf'),
    btnClear: document.getElementById('gd-btn-clear'),
    btnHint: document.getElementById('gd-btn-hint'),
    btnPass: document.getElementById('gd-btn-pass'),
    btnPlay: document.getElementById('gd-btn-play'),
    handTray: document.getElementById('gd-hand-tray'),
    handColumns: document.getElementById('gd-hand-columns'),
    settlementModal: document.getElementById('gd-settlement-modal'),
    settleBadge: document.getElementById('gd-settle-badge'),
    settleTitle: document.getElementById('gd-settle-title'),
    settleSub: document.getElementById('gd-settle-sub'),
    settleRanks: document.getElementById('gd-settle-ranks'),
    settleTributeNote: document.getElementById('gd-settle-tribute-note'),
    settleCoinBox: document.getElementById('gd-settle-coin-box'),
    settleCoinDelta: document.getElementById('gd-settle-coin-delta'),
    settleReliefBtn: document.getElementById('gd-settle-relief-btn'),
    settleLbBanner: document.getElementById('gd-settle-lb-banner'),
    settleLbText: document.getElementById('gd-settle-lb-text'),
    btnNextRound: document.getElementById('gd-btn-next-round'),
    btnNewSeason: document.getElementById('gd-btn-new-season'),
    rulesModal: document.getElementById('gd-rules-modal'),
    rulesClose: document.getElementById('gd-rules-close'),
    lbModal: document.getElementById('gd-lb-modal'),
    lbTitle: document.getElementById('gd-lb-title'),
    lbClose: document.getElementById('gd-lb-close'),
    lbRefresh: document.getElementById('gd-lb-refresh'),
    lbSourcePill: document.getElementById('gd-lb-source-pill'),
    lbBoardGlobal: document.getElementById('gd-lb-board-global'),
    lbBoardGame: document.getElementById('gd-lb-board-game'),
    lbTabAll: document.getElementById('gd-lb-tab-all'),
    lbTabOnline: document.getElementById('gd-lb-tab-online'),
    lbColMetric: document.getElementById('gd-lb-col-metric'),
    lbList: document.getElementById('gd-lb-list'),
    lbMyBar: document.getElementById('gd-lb-my-bar'),
    lbReliefBtn: document.getElementById('gd-lb-relief-btn'),
    lbMyContent: document.getElementById('gd-lb-my-content'),
    seats: {
      0: document.getElementById('gd-seat-v0'),
      1: document.getElementById('gd-seat-v1'),
      2: document.getElementById('gd-seat-v2'),
      3: document.getElementById('gd-seat-v3'),
    },
    played: {
      0: document.getElementById('gd-played-v0'),
      1: document.getElementById('gd-played-v1'),
      2: document.getElementById('gd-played-v2'),
      3: document.getElementById('gd-played-v3'),
    },
  };

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================

  var selfProfile = {
    uid: 'self',
    nick: '小黑猫',
    breed: 'black',
    avatarDataUrl: '',
  };

  var stats = {
    playerId: '',
    catCoins: INITIAL_CAT_COINS,
    wins: 0,
    losses: 0,
    cups: 0,
    doubleDowns: 0,
    bestLevel: 2,
    rankScore: 1000,
    currentStreak: 0,
    bestStreak: 0,
    onlineWins: 0,
    onlineGames: 0,
    muted: false,
    tributeEnabled: true,
    sortMode: 'rank',
    aiStyle: 'smart', // 'smart' | 'casual'
  };

  var net = {
    room: null,
    live: false,
    waitingInvite: false,
    userChoseSolo: false,
    isHost: true,
    pairMode: 'coop', // 'coop' (0+2) or 'versus' (0 vs 1) in 2-player rooms
    mySeat: 0, // 0..3 for players; -1 for mid-round standby spectator
    isStandby: false,
    standbyReplaceSeat: -1,
    standbyMembers: [], // [{ uid, nick, breed, replaceSeat }]
    members: [], // normalized [{ uid, nick, breed, avatarDataUrl, isSelf, isHost }]
    seatHumanIndex: [0, -1, -1, -1], // maps seat 0..3 -> index in net.members, or -1 for AI
    actionSeq: 0,
    handRoundNo: 0,
    matching: false,
    matchVibe: null,
    aiFallbackEnabled: true,
    recruitOpen: false,
    roomCode: '',
    syncRetryTimer: null,
    syncRetryCount: 0,
  };

  var seatProfiles = [
    { nick: '小黑猫', origNick: '小黑猫', breed: 'black', avatarDataUrl: '', isHuman: true, wasHuman: true, aiTakeover: false, uid: 'self', origUid: 'self' },
    { nick: '奶牛猫', origNick: '奶牛猫', breed: 'tuxedo', avatarDataUrl: '', isHuman: false, wasHuman: false, aiTakeover: false, uid: '', origUid: '' },
    { nick: '白团子', origNick: '白团子', breed: 'white', avatarDataUrl: '', isHuman: false, wasHuman: false, aiTakeover: false, uid: '', origUid: '' },
    { nick: '大橘猫', origNick: '大橘猫', breed: 'orange-tabby', avatarDataUrl: '', isHuman: false, wasHuman: false, aiTakeover: false, uid: '', origUid: '' },
  ];

  var match = {
    seasonNo: 1,
    roundNo: 1,
    teamLevels: [2, 2], // [Red Team, Blue Team]
    aceFails: [0, 0], // consecutive failed A-level attempts per team (3 -> demote to 2)
    dealerTeam: 0,
    tributeEnabled: true,
    prevFinishOrder: null,
    phase: 'play', // 'tribute_pay' | 'tribute_return' | 'play' | 'settlement'
    tributeState: null,
    round: null, // CatGuandanRules round state
    lastOutcome: null,
    turnEpoch: 0,
    // Client-side helper counts when non-host guest (guest only holds own hand + others' counts)
    remoteHandCounts: [27, 27, 27, 27],
  };

  var ui = {
    sortMode: 'rank', // 'rank' | 'bomb'
    aiStyle: 'smart', // 'smart' | 'casual'
    lbBoard: 'global', // 'global' (🪙 全服总榜) | 'game' (♠️ 掼蛋榜)
    lbScope: 'all', // 'all' | 'online'
    lbLoading: false,
    lbLastSeq: 0,
    reliefClaiming: false,
    lastSettleCoinDelta: 0,
    lastSettleCoinReason: '',
    lastSettleCoinError: '',
    lastSettleWon: true,
    selected: {}, // cardId -> true
    hintCache: [],
    hintIndex: 0,
    sfCache: [],
    sfIndex: 0,
    dragActive: false,
    dragSelectState: true,
    autoPlayMode: false,
    consecutiveTimeouts: 0,
    autoPlayTimer: null,
    autoPlayScheduledKey: '',
    aiTimer: null,
    vfxTimer: null,
    toastTimer: null,
    speechTimers: {},
    nrReqCooldownUntil: 0,
    nrReqResetTimer: null,
    nsReqCooldownUntil: 0,
  };

  var turnTimer = {
    intervalId: null,
    key: '',
    seat: -1,
    phase: '',
    isLocal: false,
    durationSec: TURN_PLAY_SEC,
    startedAt: 0,
    deadlineMs: 0,
    hostFallbackMs: 0,
    lastTickSec: -1,
    localTriggered: false,
    hostFallbackTriggered: false,
    remoteTributeStarts: {},
  };

  // =========================================================================
  // STORAGE & DESKTOP REACTIONS
  // =========================================================================

  function saveStats() {
    stats.muted = soundMuted;
    stats.tributeEnabled = match.tributeEnabled;
    stats.sortMode = ui.sortMode;
    stats.aiStyle = ui.aiStyle;
    stats.aiFallback = Boolean(net.aiFallbackEnabled);
    renderStatsMini();
    if (!SDK || !SDK.storage || typeof SDK.storage.set !== 'function') return;
    try {
      Promise.resolve(SDK.storage.set(STORAGE_KEY, Object.assign({}, stats))).catch(function () {});
    } catch (_e) {
      // ignore
    }
  }

  function isActiveMultiplayerRound() {
    if (!net.live || !net.room || !match.round || match.round.roundOver) return false;
    return match.phase === 'tribute_pay' || match.phase === 'tribute_return' || match.phase === 'play';
  }

  function triggerPetReaction(action, durationMs) {
    if (!SDK || !SDK.pet || typeof SDK.pet.react !== 'function') return;
    try {
      Promise.resolve(SDK.pet.react(action, { durationMs: durationMs || 2400 })).catch(function () {});
    } catch (_e) {
      // ignore
    }
  }

  // =========================================================================
  // VISUAL SEAT MAPPING (Rotates so mySeat is always Bottom vpos=0)
  // =========================================================================

  function viewBaseSeat() {
    return net.isStandby || net.mySeat < 0 ? 0 : net.mySeat;
  }

  function seatToVpos(seat) {
    return (seat - viewBaseSeat() + 4) % 4;
  }

  function vposToSeat(vpos) {
    return (viewBaseSeat() + vpos) % 4;
  }

  function getSeatHandCount(seat) {
    if (!match.round) return 0;
    if (net.live && !net.isHost && (net.isStandby || seat !== net.mySeat)) {
      return match.remoteHandCounts[seat] || 0;
    }
    return match.round.hands[seat] ? match.round.hands[seat].length : 0;
  }

  function getMyHand() {
    if (!match.round || net.isStandby || net.mySeat < 0) return [];
    return match.round.hands[net.mySeat] || [];
  }

  // =========================================================================
  // VFX BANNERS & SPEECH BUBBLES
  // =========================================================================

  function showVfx(icon, text, styleClass, durationMs) {
    if (ui.vfxTimer) {
      clearTimeout(ui.vfxTimer);
      ui.vfxTimer = null;
    }
    dom.vfxIcon.textContent = icon;
    dom.vfxText.textContent = text;
    dom.vfxBanner.className = 'gd-vfx-banner' + (styleClass ? ' ' + styleClass : '');
    // Force animation restart cleanly
    void dom.vfxBanner.offsetWidth;
    ui.vfxTimer = setTimeout(function () {
      dom.vfxBanner.classList.add('hidden');
      ui.vfxTimer = null;
    }, durationMs || 1500);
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

  function showSeatSpeech(seat, text, durationMs) {
    var vpos = seatToVpos(seat);
    var seatEl = dom.seats[vpos];
    if (!seatEl) return;
    var bubble = seatEl.querySelector('[data-slot="speech"]');
    if (!bubble) return;
    if (ui.speechTimers[vpos]) {
      clearTimeout(ui.speechTimers[vpos]);
    }
    bubble.textContent = text;
    bubble.classList.remove('hidden');
    ui.speechTimers[vpos] = setTimeout(function () {
      bubble.classList.add('hidden');
      delete ui.speechTimers[vpos];
    }, durationMs || 2400);
  }

  // =========================================================================
  // ONLINE ROOM NORMALIZATION & STRANGER-SAFE WIRE RELAY
  // =========================================================================

  function normalizeRoomMembers(room) {
    if (!room) return [];
    var list = [];
    if (Array.isArray(room.members) && room.members.length > 0) {
      for (var i = 0; i < room.members.length && list.length < 4; i++) {
        var m = room.members[i];
        if (!m || typeof m !== 'object') continue;
        var isSelfMem = Boolean(m.isSelf || (room.self && m.uid === room.self.uid));
        var mAv =
          typeof m.avatarDataUrl === 'string' && m.avatarDataUrl.indexOf('data:image/') === 0
            ? m.avatarDataUrl
            : isSelfMem
              ? selfProfile.avatarDataUrl
              : '';
        list.push({
          uid: String(m.uid || ('m' + i)),
          nick: (typeof m.nick === 'string' && m.nick.trim()) || (isSelfMem ? selfProfile.nick : '猫咪' + (i + 1)),
          breed: (typeof m.breed === 'string' && m.breed.trim()) || (isSelfMem ? selfProfile.breed : AI_PROFILES[i % 4].breed),
          avatarDataUrl: mAv,
          isSelf: isSelfMem,
          isHost: Boolean(m.isHost || m.role === 'host'),
        });
      }
      // Guarantee deterministic host-first order
      list.sort(function (a, b) {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
      });
      return list;
    }

    // Legacy 2-player VisitRoomSnapshot fallback (`room.self` + `room.peer`)
    var selfIsHost = room.role !== 'guest';
    var selfItem = {
      uid: String((room.self && room.self.uid) || (selfIsHost ? 'host' : 'guest')),
      nick: (room.self && room.self.nick) || selfProfile.nick,
      breed: (room.self && room.self.breed) || selfProfile.breed,
      avatarDataUrl: (room.self && typeof room.self.avatarDataUrl === 'string' && room.self.avatarDataUrl.indexOf('data:image/') === 0)
        ? room.self.avatarDataUrl
        : selfProfile.avatarDataUrl,
      isSelf: true,
      isHost: selfIsHost,
    };
    var peerItem = room.peer
      ? {
          uid: String(room.peer.uid || (selfIsHost ? 'guest' : 'host')),
          nick: room.peer.nick || '好友猫',
          breed: room.peer.breed || (selfProfile.breed === 'orange-tabby' ? 'ragdoll' : 'orange-tabby'),
          avatarDataUrl: typeof room.peer.avatarDataUrl === 'string' && room.peer.avatarDataUrl.indexOf('data:image/') === 0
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
      net.members = net.room ? normalizeRoomMembers(net.room) : [];
      net.seatHumanIndex = [0, -1, -1, -1];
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
      var aiIdx = 1;
      for (var s = 1; s < 4; s++) {
        var prof = AI_PROFILES[s];
        if (usedBreeds[prof.breed]) {
          prof = AI_PROFILES[(s + aiIdx) % 4];
          aiIdx++;
        }
        usedBreeds[prof.breed] = true;
        var aiNm = prof.nick + ' AI';
        seatProfiles[s] = {
          nick: aiNm,
          origNick: aiNm,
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

    var seatMap = [-1, -1, -1, -1];
    if (members.length === 1) {
      seatMap[0] = 0;
    } else if (members.length === 2) {
      seatMap[0] = 0;
      if (net.pairMode === 'versus') {
        seatMap[1] = 1;
      } else {
        seatMap[2] = 1; // Default: 2 human cats as Red Team teammates vs 2 AI Blue Team!
      }
    } else if (members.length === 3) {
      seatMap[0] = 0;
      seatMap[1] = 1;
      seatMap[2] = 2;
    } else if (members.length >= 4) {
      seatMap[0] = 0;
      seatMap[1] = 1;
      seatMap[2] = 2;
      seatMap[3] = 3;
    }
    net.seatHumanIndex = seatMap;

    var mySeatFound = 0;
    for (var si = 0; si < 4; si++) {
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
        var fallback = AI_PROFILES[si];
        if (usedBreeds[fallback.breed]) {
          fallback = { nick: '布偶猫', breed: 'ragdoll' };
        }
        usedBreeds[fallback.breed] = true;
        var fbNm = fallback.nick + ' AI';
        seatProfiles[si] = {
          nick: fbNm,
          origNick: fbNm,
          breed: fallback.breed,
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
  }

  function buildHostStatePacket() {
    var lpCards = [];
    if (
      match.round &&
      match.round.lastPlaySeat >= 0 &&
      match.round.trickDisplays &&
      match.round.trickDisplays[match.round.lastPlaySeat] &&
      Array.isArray(match.round.trickDisplays[match.round.lastPlaySeat].cards)
    ) {
      lpCards = match.round.trickDisplays[match.round.lastPlaySeat].cards.slice();
    }
    return {
      t: 'v_gd_st',
      sn: match.seasonNo,
      r: match.roundNo,
      lv: match.round.level,
      la: match.teamLevels[0],
      lb: match.teamLevels[1],
      af: [match.aceFails[0] || 0, match.aceFails[1] || 0],
      dt: match.dealerTeam,
      tu: match.round.turn,
      ph: match.phase,
      pm: net.pairMode,
      tr: match.tributeEnabled ? 1 : 0,
      sm: net.seatHumanIndex.slice(),
      tk: [
        seatProfiles[0].aiTakeover ? 1 : 0,
        seatProfiles[1].aiTakeover ? 1 : 0,
        seatProfiles[2].aiTakeover ? 1 : 0,
        seatProfiles[3].aiTakeover ? 1 : 0,
      ],
      ai: [
        seatProfiles[0].isHuman ? 0 : 1,
        seatProfiles[1].isHuman ? 0 : 1,
        seatProfiles[2].isHuman ? 0 : 1,
        seatProfiles[3].isHuman ? 0 : 1,
      ],
      hc: [
        match.round.hands[0].length,
        match.round.hands[1].length,
        match.round.hands[2].length,
        match.round.hands[3].length,
      ],
      fo: match.round.finishOrder ? match.round.finishOrder.slice() : [],
      lp: lpCards,
      lps: match.round.lastPlaySeat,
      ak: match.tributeState && match.tributeState.antiTribute ? 1 : 0,
      tp: match.tributeState ? match.tributeState.pendingPay.slice() : [],
      trp: match.tributeState ? match.tributeState.pendingReturn.slice() : [],
    };
  }

  function broadcastHostTakeoverFlags() {
    if (!net.live || !net.isHost) return;
    sendVisitPayload({
      t: 'v_gd_tk',
      r: match.roundNo,
      tk: [
        seatProfiles[0].aiTakeover ? 1 : 0,
        seatProfiles[1].aiTakeover ? 1 : 0,
        seatProfiles[2].aiTakeover ? 1 : 0,
        seatProfiles[3].aiTakeover ? 1 : 0,
      ],
      ai: [
        seatProfiles[0].isHuman ? 0 : 1,
        seatProfiles[1].isHuman ? 0 : 1,
        seatProfiles[2].isHuman ? 0 : 1,
        seatProfiles[3].isHuman ? 0 : 1,
      ],
    });
  }

  function unicastStandbyPacket(uid, replaceSeat) {
    if (!net.live || !net.isHost || !uid) return;
    sendVisitPayload(
      {
        t: 'v_gd_sb',
        r: match.roundNo,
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
    sendVisitPayload({ t: 'v_gd_syn' });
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
        sendVisitPayload({ t: 'v_gd_syn' });
        scheduleNext();
      }, 2500);
    };
    scheduleNext();
  }

  function reconcileActiveRoundMembers(nextRoom) {
    var members = normalizeRoomMembers(nextRoom);
    var wasHost = net.isHost;
    var nowHost = nextRoom.role !== 'guest';
    net.members = members;
    net.isHost = nowHost;

    // P0 Host Migration recovery: a Guest promoted to Host never held remote seats' private hands.
    // Cleanly deal a fresh round preserving current team levels, aceFails, scores, and coins.
    var otherSeatsHaveEmptyHands = false;
    if (match.round && Array.isArray(match.round.hands)) {
      var finishOrder = Array.isArray(match.round.finishOrder) ? match.round.finishOrder : [];
      for (var hs = 0; hs < 4; hs++) {
        if (hs === net.mySeat) continue;
        if (finishOrder.indexOf(hs) >= 0) continue;
        if (!Array.isArray(match.round.hands[hs]) || match.round.hands[hs].length === 0) {
          otherSeatsHaveEmptyHands = true;
          break;
        }
      }
    }
    if (nowHost && (!wasHost || otherSeatsHaveEmptyHands)) {
      clearSyncRetry();
      startRound();
      showToast('房主已切换，已为你无损重开本局（保留级数与积分）', 3200);
      showVfx('🔄', '房主已切换，已为你无损重开本局（保留级数与积分）', 'wind', 3000);
      return;
    }

    var byUid = {};
    for (var i = 0; i < members.length; i++) byUid[members[i].uid] = members[i];

    var seatedUids = {};
    var needTkSync = false;
    var needAiUnblock = false;
    var reconnected = [];

    for (var s = 0; s < 4; s++) {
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
          needAiUnblock = true;
          showSeatSpeech(s, '🤖 ' + (sp.origNick || sp.nick) + ' 离房，AI 自动托管续打', 2600);
        }
      }
    }

    // Available AI seats (native AI first, then takeover AI)
    var availAi = [];
    for (var a1 = 0; a1 < 4; a1++) {
      if (!seatProfiles[a1].isHuman && !seatProfiles[a1].aiTakeover) availAi.push(a1);
    }
    for (var a2 = 0; a2 < 4; a2++) {
      if (!seatProfiles[a2].isHuman && seatProfiles[a2].aiTakeover) availAi.push(a2);
    }

    var prevSb = {};
    for (var p = 0; p < net.standbyMembers.length; p++) prevSb[net.standbyMembers[p].uid] = true;

    var nextStandby = [];
    var newlyJoined = [];
    var aiCur = 0;
    for (var m = 0; m < members.length; m++) {
      var mem = members[m];
      if (typeof seatedUids[mem.uid] === 'number') continue;
      var repSeat = aiCur < availAi.length ? availAi[aiCur++] : -1;
      var entry = { uid: mem.uid, nick: mem.nick, breed: mem.breed, replaceSeat: repSeat };
      if (repSeat >= 0) nextStandby.push(entry);
      if (!prevSb[mem.uid]) newlyJoined.push(entry);
    }
    net.standbyMembers = nextStandby;

    // If host was the ONLY seated human playing a 1-human + AI transition round, immediately
    // redeal a fresh hand so the newcomer joins with fresh cards (zero AI-hand inheritance, zero wait)!
    var activeHumanSeats = seatProfiles.filter(function (p) { return p.isHuman; }).length;
    if (net.isHost && activeHumanSeats <= 1 && nextStandby.length > 0 && newlyJoined.length > 0) {
      var joinedNames = newlyJoined.map(function (x) { return x.nick; }).join('、');
      startNextRound();
      showVfx('🎉', '真人牌友「' + joinedNames + '」加入，立刻重发全新真人局！', 'wind', 2800);
      return;
    }

    for (var nj = 0; nj < newlyJoined.length; nj++) {
      var nc = newlyJoined[nj];
      var repAi = nc.replaceSeat >= 0 ? seatProfiles[nc.replaceSeat] : null;
      showVfx('🎉', nc.nick + ' 入房候补，下局接替 ' + (repAi ? repAi.nick : 'AI'), 'wind', 2200);
      if (net.isHost && match.round) {
        unicastStandbyPacket(nc.uid, nc.replaceSeat);
        sendVisitPayload(buildHostStatePacket(), nc.uid);
      }
    }

    if (net.isHost && match.round) {
      for (var rc = 0; rc < reconnected.length; rc++) {
        var rItem = reconnected[rc];
        sendVisitPayload(
          {
            t: 'v_gd_h',
            r: match.roundNo,
            s: rItem.seat,
            c: match.round.hands[rItem.seat].slice(),
          },
          rItem.uid,
        );
        sendVisitPayload(buildHostStatePacket(), rItem.uid);
      }
      if (needTkSync) broadcastHostTakeoverFlags();
      var curTurnSeat = match.round.turn;
      var curTurnIsAi =
        (match.phase === 'play' &&
          curTurnSeat >= 0 &&
          curTurnSeat < 4 &&
          seatProfiles[curTurnSeat] &&
          !seatProfiles[curTurnSeat].isHuman) ||
        (match.phase === 'tribute_pay' &&
          match.tributeState &&
          Array.isArray(match.tributeState.pendingPay) &&
          match.tributeState.pendingPay.some(function (ps) {
            return seatProfiles[ps] && !seatProfiles[ps].isHuman;
          })) ||
        (match.phase === 'tribute_return' &&
          match.tributeState &&
          Array.isArray(match.tributeState.pendingReturn) &&
          match.tributeState.pendingReturn.some(function (rs) {
            return seatProfiles[rs] && !seatProfiles[rs].isHuman;
          }));
      if (needAiUnblock || curTurnIsAi) scheduleAiIfNeeded();
      syncTurnTimer();
    }
  }

  function sendVisitPayload(payload, toUid) {
    if (!net.live || !net.room || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') {
      return;
    }
    try {
      var promise = toUid ? SDK.visit.send(payload, { toUid: toUid }) : SDK.visit.send(payload);
      Promise.resolve(promise).catch(function (err) {
        var detail = (err && (err.msg || err.message || err.code)) || '';
        if (detail && (!payload || payload.t !== 'v_gd_syn')) {
          showToast('⚠️ 同步受限：' + detail, 2600);
        }
      });
    } catch (_e) {
      // ignore relay error
    }
  }

  function broadcastHostRoundStart() {
    if (!net.live || !net.isHost || !match.round) return;
    // Unicast private hands to each remote human peer ONLY via { toUid }!
    for (var s = 0; s < 4; s++) {
      if (s === net.mySeat) continue;
      if (seatProfiles[s].isHuman && seatProfiles[s].uid) {
        sendVisitPayload(
          {
            t: 'v_gd_h',
            r: match.roundNo,
            s: s,
            c: match.round.hands[s].slice(),
          },
          seatProfiles[s].uid,
        );
      }
    }
    for (var sb = 0; sb < net.standbyMembers.length; sb++) {
      unicastStandbyPacket(net.standbyMembers[sb].uid, net.standbyMembers[sb].replaceSeat);
    }
    // Broadcast public round header (100% pure ASCII tokens + integers, zero UIDs!)
    sendVisitPayload(buildHostStatePacket());
  }

  function broadcastHostAction(seat, action, cards, extra) {
    if (!net.live || !net.isHost || !match.round) return;
    net.actionSeq += 1;
    var pkt = {
      t: 'v_gd_act',
      r: match.roundNo,
      q: net.actionSeq,
      s: seat,
      a: action,
      nt: match.round.turn,
      jf: extra && extra.jiefeng ? 1 : 0,
      tw: extra && extra.trickWon ? 1 : 0,
      ro: match.round.roundOver ? 1 : 0,
      fo: match.round.finishOrder.slice(),
      hc: [
        match.round.hands[0].length,
        match.round.hands[1].length,
        match.round.hands[2].length,
        match.round.hands[3].length,
      ],
    };
    if (cards && cards.length > 0) pkt.c = cards.slice();
    sendVisitPayload(pkt);
  }

  function broadcastHostTributeSync(stageEv) {
    if (!net.live || !net.isHost || !match.round) return;
    // Update each human peer's hand privately after card exchange
    for (var s = 0; s < 4; s++) {
      if (s === net.mySeat) continue;
      if (seatProfiles[s].isHuman && seatProfiles[s].uid) {
        sendVisitPayload(
          {
            t: 'v_gd_h',
            r: match.roundNo,
            s: s,
            c: match.round.hands[s].slice(),
          },
          seatProfiles[s].uid,
        );
      }
    }
    sendVisitPayload({
      t: 'v_gd_tact',
      r: match.roundNo,
      ph: match.phase,
      tu: match.round.turn,
      ev: stageEv || 'step',
      tp: match.tributeState ? match.tributeState.pendingPay.slice() : [],
      trp: match.tributeState ? match.tributeState.pendingReturn.slice() : [],
      hc: [
        match.round.hands[0].length,
        match.round.hands[1].length,
        match.round.hands[2].length,
        match.round.hands[3].length,
      ],
    });
  }

  function handleRemoteMessage(msg, meta) {
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
    if (msg.t.indexOf('v_gd_') !== 0) return;

    // Auto-enter live mode if receiving a live game packet in an active room
    if (!net.live && net.room && msg.t !== 'v_gd_ex') {
      net.live = true;
      net.waitingInvite = false;
      net.userChoseSolo = false;
      dom.inviteBanner.classList.add('hidden');
      assignSeatsFromRoom();
      renderRoomControls();
    }

    if (msg.t === 'v_gd_em') {
      var em = EMOTES[msg.id];
      if (em && typeof msg.s === 'number' && msg.s >= 0 && msg.s < 4) {
        showSeatSpeech(msg.s, em.text, 2400);
        playSfx('flick');
      }
      return;
    }

    if (msg.t === 'v_gd_ex') {
      if (net.live && net.isHost && typeof msg.s === 'number' && msg.s >= 0 && msg.s < 4 && msg.s !== net.mySeat && isActiveMultiplayerRound()) {
        seatProfiles[msg.s].isHuman = false;
        seatProfiles[msg.s].aiTakeover = true;
        showSeatSpeech(msg.s, '🤖 暂离牌桌，AI 接管续打', 2600);
        broadcastHostTakeoverFlags();
        renderAll();
        scheduleAiIfNeeded();
        syncTurnTimer();
      } else if (net.live && !net.isHost) {
        clearSyncRetry();
        net.live = false;
        clearTurnTimer(false);
        resetAutoPlayState();
        assignSeatsFromRoom();
        showSeatSpeech(viewBaseSeat(), '🐾 房主离桌，已切回单人 AI 练习', 2800);
        startNewSeason();
      }
      return;
    }

    // Host receives Guest play/pass/tribute/sync requests
    if (net.isHost) {
      if (msg.t === 'v_gd_req' && msg.r === match.roundNo && match.phase === 'play') {
        var reqSeat = typeof msg.s === 'number' ? msg.s : -1;
        if (reqSeat < 0 || reqSeat > 3 || reqSeat !== match.round.turn || !seatProfiles[reqSeat].isHuman) return;
        if (msg.a === 'play' && Array.isArray(msg.c)) {
          executePlay(reqSeat, msg.c);
        } else if (msg.a === 'pass') {
          executePass(reqSeat);
        }
      } else if (msg.t === 'v_gd_treq' && msg.r === match.roundNo) {
        var tSeat = typeof msg.s === 'number' ? msg.s : -1;
        if (tSeat < 0 || tSeat > 3 || !seatProfiles[tSeat].isHuman) return;
        if (msg.a === 'trib' && typeof msg.c === 'string') {
          executeTributePay(tSeat, msg.c);
        } else if (msg.a === 'ret' && typeof msg.c === 'string') {
          executeTributeReturn(tSeat, msg.c);
        }
      } else if (msg.t === 'v_gd_nr') {
        if (match.phase === 'settlement') {
          startNextRound();
        } else {
          showToast('🐾 ' + resolvePeerNick(meta && meta.fromUid) + ' 想继续下一局', 2400);
        }
      } else if (msg.t === 'v_gd_ns_req') {
        showToast('🐾 ' + resolvePeerNick(meta && meta.fromUid) + ' 申请重开新赛季', 2800);
      } else if (msg.t === 'v_gd_syn') {
        if (!match.round) {
          startRound();
          return;
        }
        var fromUid = meta && typeof meta.fromUid === 'string' ? meta.fromUid : '';
        if (fromUid) {
          var seatedMatch = -1;
          for (var sx = 0; sx < 4; sx++) {
            if (seatProfiles[sx].wasHuman && seatProfiles[sx].origUid === fromUid && seatProfiles[sx].isHuman) {
              seatedMatch = sx;
              break;
            }
          }
          if (seatedMatch >= 0) {
            sendVisitPayload({ t: 'v_gd_h', r: match.roundNo, s: seatedMatch, c: match.round.hands[seatedMatch].slice() }, fromUid);
            sendVisitPayload(buildHostStatePacket(), fromUid);
          } else {
            var repIdx = -1;
            for (var sb = 0; sb < net.standbyMembers.length; sb++) {
              if (net.standbyMembers[sb].uid === fromUid) {
                repIdx = net.standbyMembers[sb].replaceSeat;
                break;
              }
            }
            unicastStandbyPacket(fromUid, repIdx);
            sendVisitPayload(buildHostStatePacket(), fromUid);
          }
        } else {
          broadcastHostRoundStart();
        }
      }
      return;
    }

    // Guest receives standby notice (unicast from Host)
    if (msg.t === 'v_gd_sb') {
      clearSyncRetry();
      net.isStandby = true;
      net.standbyReplaceSeat = typeof msg.ai === 'number' ? msg.ai : -1;
      net.mySeat = -1;
      clearSelection();
      clearTurnTimer(false);
      resetAutoPlayState();
      renderAll();
      syncTurnTimer();
      return;
    }

    // Guest receives lightweight AI takeover flags mid-round without clearing selection
    if (msg.t === 'v_gd_tk' && msg.r === match.roundNo) {
      if (Array.isArray(msg.tk)) {
        for (var ti = 0; ti < 4; ti++) {
          if (!seatProfiles[ti]) continue;
          seatProfiles[ti].aiTakeover = Boolean(msg.tk[ti]);
          if (Array.isArray(msg.ai)) seatProfiles[ti].isHuman = !msg.ai[ti];
        }
      }
      renderTopBar();
      renderSeats();
      syncTurnTimer();
      return;
    }

    // Guest receives private hand unicast from Host (authoritative seat assignment!)
    if (msg.t === 'v_gd_h') {
      if (typeof msg.s === 'number' && msg.s >= 0 && msg.s <= 3 && Array.isArray(msg.c)) {
        net.mySeat = msg.s;
        net.isStandby = false;
        net.standbyReplaceSeat = -1;
        net.handRoundNo = msg.r || match.roundNo;
        if (!match.round) {
          match.round = R.createRoundState({ level: 2, hands: [[], [], [], []], leadSeat: 0 });
        }
        match.round.hands[msg.s] = msg.c.slice();
        match.remoteHandCounts[msg.s] = msg.c.length;
        clearSelection();
        renderAll();
        syncTurnTimer();
      }
      return;
    }

    // Guest receives authoritative round start / sync from Host
    if (msg.t === 'v_gd_st') {
      clearSyncRetry();
      clearAiTimer();
      if (ui.nrReqResetTimer) {
        clearTimeout(ui.nrReqResetTimer);
        ui.nrReqResetTimer = null;
      }
      ui.nrReqCooldownUntil = 0;
      ui.nsReqCooldownUntil = 0;
      if (dom.btnNextRound) {
        dom.btnNextRound.disabled = false;
        if (dom.btnNextRound.dataset.baseLabel) {
          dom.btnNextRound.textContent = dom.btnNextRound.dataset.baseLabel;
        }
      }
      dom.settlementModal.classList.add('hidden');
      var incomingSeason = typeof msg.sn === 'number' && msg.sn >= 1 ? Math.floor(msg.sn) : 1;
      var isFreshRound =
        msg.r !== match.roundNo ||
        incomingSeason !== match.seasonNo ||
        match.phase === 'settlement' ||
        !match.round;
      match.seasonNo = incomingSeason;
      match.roundNo = msg.r || 1;
      if (isFreshRound) {
        clearTurnTimer(false);
        resetAutoPlayState();
        ui.lastSettleCoinDelta = 0;
        ui.lastSettleCoinReason = '';
        ui.lastSettleCoinError = '';
      }
      match.turnEpoch += 1;
      match.teamLevels = [msg.la || 2, msg.lb || 2];
      match.aceFails = Array.isArray(msg.af) && msg.af.length === 2
        ? [Math.max(0, Number(msg.af[0]) || 0), Math.max(0, Number(msg.af[1]) || 0)]
        : [0, 0];
      match.dealerTeam = msg.dt === 1 ? 1 : 0;
      match.tributeEnabled = msg.tr !== 0;
      net.pairMode = msg.pm === 'versus' ? 'versus' : 'coop';

      var keepStandby = !isFreshRound && net.isStandby;
      var prevRep = net.standbyReplaceSeat;
      var prevMySeat = net.mySeat;
      if (isFreshRound || !net.members.length) {
        assignSeatsFromRoom();
      }
      if (keepStandby) {
        net.isStandby = true;
        net.standbyReplaceSeat = prevRep;
        net.mySeat = -1;
      } else if (!isFreshRound && prevMySeat >= 0 && prevMySeat <= 3) {
        net.mySeat = prevMySeat;
      }

      if (Array.isArray(msg.tk)) {
        for (var t2 = 0; t2 < 4; t2++) {
          if (seatProfiles[t2]) seatProfiles[t2].aiTakeover = Boolean(msg.tk[t2]);
        }
      }
      if (Array.isArray(msg.ai)) {
        for (var a2 = 0; a2 < 4; a2++) {
          if (seatProfiles[a2]) seatProfiles[a2].isHuman = !msg.ai[a2];
        }
      }

      var existingMyHand =
        net.handRoundNo === match.roundNo && !net.isStandby && net.mySeat >= 0 && match.round && match.round.hands[net.mySeat]
          ? match.round.hands[net.mySeat].slice()
          : [];
      match.round = R.createRoundState({
        level: msg.lv || 2,
        hands: [[], [], [], []],
        leadSeat: typeof msg.tu === 'number' ? msg.tu : 0,
      });
      if (!net.isStandby && net.mySeat >= 0) {
        match.round.hands[net.mySeat] = existingMyHand;
      }
      if (Array.isArray(msg.fo)) {
        match.round.finishOrder = msg.fo.slice();
      }
      if (Array.isArray(msg.lp) && msg.lp.length > 0 && typeof msg.lps === 'number' && msg.lps >= 0 && msg.lps < 4) {
        var lpCombo = R.classifyCombo(msg.lp, match.round.level);
        match.round.lastPlaySeat = msg.lps;
        match.round.lastPlayCombo = lpCombo;
        match.round.trickDisplays[msg.lps] = { kind: 'play', cards: msg.lp.slice(), combo: lpCombo };
      }
      match.remoteHandCounts = Array.isArray(msg.hc) ? msg.hc.slice() : [27, 27, 27, 27];
      match.phase = msg.ph || 'play';
      match.tributeState = {
        phase: match.phase,
        antiTribute: msg.ak === 1,
        pendingPay: Array.isArray(msg.tp) ? msg.tp.slice() : [],
        pendingReturn: Array.isArray(msg.trp) ? msg.trp.slice() : [],
        level: match.round.level,
      };
      clearSelection();
      if (msg.ak === 1) {
        showVfx('🛡️', '抗贡成功！双大王免贡', 'wind', 2000);
        playSfx('tribute');
      }
      renderAll();
      syncTurnTimer();
      return;
    }

    // Guest receives authoritative tribute phase update from Host
    if (msg.t === 'v_gd_tact' && msg.r === match.roundNo) {
      match.phase = msg.ph || 'play';
      if (match.round && typeof msg.tu === 'number') {
        match.round.turn = msg.tu;
      }
      if (Array.isArray(msg.hc)) {
        match.remoteHandCounts = msg.hc.slice();
      }
      if (match.tributeState) {
        match.tributeState.phase = match.phase;
        match.tributeState.pendingPay = Array.isArray(msg.tp) ? msg.tp.slice() : [];
        match.tributeState.pendingReturn = Array.isArray(msg.trp) ? msg.trp.slice() : [];
      }
      if (msg.ev === 'done' || msg.ev === 'return') {
        match.turnEpoch += 1;
      }
      clearSelection();
      if (msg.ev === 'done') {
        showVfx('🎁', '进还贡完成！开打', 'wind', 1500);
        playSfx('tribute');
      }
      renderAll();
      syncTurnTimer();
      return;
    }

    // Guest receives authoritative play/pass action from Host
    if (msg.t === 'v_gd_act' && msg.r === match.roundNo && match.round) {
      var actSeat = msg.s;
      if (Array.isArray(msg.hc)) {
        match.remoteHandCounts = msg.hc.slice();
      }
      if (msg.a === 'play' && Array.isArray(msg.c)) {
        var prev = match.round.lastPlaySeat === actSeat ? null : match.round.lastPlayCombo;
        var combo = R.resolvePlayAgainst(msg.c, prev, match.round.level) || R.classifyCombo(msg.c, match.round.level);
        if (!prev) match.round.trickDisplays = [null, null, null, null];
        match.round.trickDisplays[actSeat] = { kind: 'play', cards: msg.c.slice(), combo: combo };
        match.round.lastPlaySeat = actSeat;
        match.round.lastPlayCombo = combo;
        if (actSeat === net.mySeat) {
          var rm = {};
          for (var i = 0; i < msg.c.length; i++) rm[msg.c[i]] = true;
          match.round.hands[net.mySeat] = match.round.hands[net.mySeat].filter(function (id) { return !rm[id]; });
          clearSelection();
        }
        announcePlayVfx(actSeat, combo);
      } else if (msg.a === 'pass') {
        match.round.trickDisplays[actSeat] = { kind: 'pass' };
        playSfx('pass');
      }

      if (msg.jf === 1) {
        match.round.lastPlaySeat = -1;
        match.round.lastPlayCombo = null;
        match.round.trickDisplays = [null, null, null, null];
        showVfx('🌬️', seatProfiles[msg.nt].nick + ' 接风！', 'wind', 1800);
        playSfx('wind');
      } else if (msg.tw === 1) {
        match.round.lastPlaySeat = -1;
        match.round.lastPlayCombo = null;
        match.round.trickDisplays = [null, null, null, null];
      }

      match.round.turn = msg.nt;
      match.turnEpoch += 1;
      if (Array.isArray(msg.fo)) {
        match.round.finishOrder = msg.fo.slice();
      }
      if (msg.ro === 1) {
        match.round.roundOver = true;
        handleRoundSettlement();
      } else {
        renderAll();
        syncTurnTimer();
      }
    }
  }

  // =========================================================================
  // TURN COUNTDOWN CLOCK, TIMEOUT AUTO-PLAY, HOST FALLBACK & AFK 托管
  // =========================================================================

  function getAllHandCounts() {
    return [0, 1, 2, 3].map(getSeatHandCount);
  }

  function pickSmallestFreeLead(hand, level, seat) {
    if (!Array.isArray(hand) || hand.length === 0) return null;
    var chosen = R.chooseAiPlay({
      seat: seat,
      hand: hand,
      level: level,
      lastPlaySeat: -1,
      lastPlayCombo: null,
      handCounts: getAllHandCounts(),
    });
    if (chosen && chosen.length > 0) return chosen;
    var sorted = R.sortCardIdsDesc(hand, level);
    return sorted.length > 0 ? [sorted[sorted.length - 1]] : null;
  }

  function pickSmallestReturnCard(hand, level) {
    var valid = R.getValidReturnCards(hand, level);
    if (!valid || valid.length === 0) return null;
    if (valid.length === 1) return valid[0];
    var sorted = valid.slice().sort(function (a, b) {
      return R.getCardPower(a, level) - R.getCardPower(b, level);
    });
    return sorted[0];
  }

  function clearAutoPlayTimer() {
    if (ui.autoPlayTimer) {
      clearTimeout(ui.autoPlayTimer);
      ui.autoPlayTimer = null;
    }
    ui.autoPlayScheduledKey = '';
  }

  function getTurnClockRemainingSec() {
    if (!turnTimer.key || !turnTimer.deadlineMs) return 0;
    return Math.max(0, Math.ceil((turnTimer.deadlineMs - Date.now()) / 1000));
  }

  function renderTurnClockDisplay() {
    if (!dom.turnClock || !dom.turnClockSec) return;
    if (!turnTimer.key || !turnTimer.deadlineMs) {
      dom.turnClock.classList.add('hidden');
      dom.turnClock.classList.remove('is-urgent', 'is-remote');
      return;
    }
    var remSec = getTurnClockRemainingSec();
    dom.turnClockSec.textContent = remSec + 's';
    dom.turnClock.classList.remove('hidden');
    dom.turnClock.classList.toggle('is-remote', !turnTimer.isLocal);
    dom.turnClock.classList.toggle('is-urgent', remSec <= 5);
  }

  function renderAutoPlayUI() {
    var canPlay = !net.isStandby && net.mySeat >= 0 && match.phase !== 'settlement';
    var isActive = Boolean(ui.autoPlayMode) && canPlay;
    if (dom.autoBanner) {
      dom.autoBanner.classList.toggle('hidden', !isActive);
    }
    if (dom.app) {
      dom.app.classList.toggle('has-auto-banner', isActive);
    }
    if (dom.btnAuto) {
      dom.btnAuto.disabled = !canPlay;
      dom.btnAuto.classList.toggle('is-active', isActive);
      dom.btnAuto.textContent = isActive ? '🤖 托管中' : '🤖 托管';
      dom.btnAuto.title = isActive ? '托管代打中（点击取消托管）' : '开启自动托管代打';
    }
  }

  function clearTurnTimer(keepRemoteTribute) {
    if (turnTimer.intervalId) {
      clearInterval(turnTimer.intervalId);
      turnTimer.intervalId = null;
    }
    turnTimer.key = '';
    turnTimer.seat = -1;
    turnTimer.phase = '';
    turnTimer.isLocal = false;
    turnTimer.startedAt = 0;
    turnTimer.deadlineMs = 0;
    turnTimer.hostFallbackMs = 0;
    turnTimer.lastTickSec = -1;
    turnTimer.localTriggered = false;
    turnTimer.hostFallbackTriggered = false;
    if (!keepRemoteTribute) {
      turnTimer.remoteTributeStarts = {};
    }
    renderTurnClockDisplay();
  }

  function resetAutoPlayState() {
    clearAutoPlayTimer();
    ui.autoPlayMode = false;
    ui.consecutiveTimeouts = 0;
    renderAutoPlayUI();
  }

  function enterAutoPlayMode(reason, opts) {
    if (net.isStandby || net.mySeat < 0 || match.phase === 'settlement') return;
    var skipSchedule = Boolean(opts && opts.skipSchedule);
    if (ui.autoPlayMode) {
      renderAutoPlayUI();
      if (!skipSchedule) scheduleAutoPlayIfNeeded();
      return;
    }
    ui.autoPlayMode = true;
    renderAutoPlayUI();
    if (reason === 'timeout') {
      showSeatSpeech(net.mySeat, '🤖 连续超时2次，已自动托管', 2800);
    } else {
      playSfx('flick');
      showSeatSpeech(net.mySeat, '🤖 已开启托管代打', 2200);
    }
    if (!skipSchedule) {
      scheduleAutoPlayIfNeeded();
    }
  }

  function exitAutoPlayMode(reason) {
    var wasAuto = ui.autoPlayMode;
    clearAutoPlayTimer();
    ui.autoPlayMode = false;
    ui.consecutiveTimeouts = 0;
    if (wasAuto) {
      renderAutoPlayUI();
      if (reason === 'manual') {
        playSfx('flick');
        showSeatSpeech(net.mySeat, '🐾 已取消托管，恢复手动', 2000);
      } else if (reason === 'interact') {
        showSeatSpeech(net.mySeat, '🐾 已退出托管，恢复手动', 1800);
      }
    }
  }

  function computeActiveHumanTurn() {
    if (!match.round || match.round.roundOver || match.phase === 'settlement') return null;

    if (match.phase === 'play') {
      var seat = match.round.turn;
      if (seat < 0 || seat > 3) return null;
      if (!seatProfiles[seat] || !seatProfiles[seat].isHuman) return null;
      var isLocal = !net.isStandby && net.mySeat >= 0 && seat === net.mySeat;
      return {
        key: 'play:' + match.seasonNo + ':' + match.roundNo + ':' + match.turnEpoch + ':' + seat,
        seat: seat,
        phase: 'play',
        isLocal: isLocal,
        durationSec: TURN_PLAY_SEC,
      };
    }

    if ((match.phase === 'tribute_pay' || match.phase === 'tribute_return') && match.tributeState) {
      var pending =
        match.phase === 'tribute_pay'
          ? match.tributeState.pendingPay || []
          : match.tributeState.pendingReturn || [];
      if (!net.isStandby && net.mySeat >= 0 && pending.indexOf(net.mySeat) >= 0) {
        return {
          key: 'trib:' + match.seasonNo + ':' + match.roundNo + ':' + match.phase + ':' + net.mySeat,
          seat: net.mySeat,
          phase: match.phase,
          isLocal: true,
          durationSec: TURN_TRIBUTE_SEC,
        };
      }
      for (var i = 0; i < pending.length; i++) {
        var ps = pending[i];
        if (seatProfiles[ps] && seatProfiles[ps].isHuman) {
          return {
            key: 'trib:' + match.seasonNo + ':' + match.roundNo + ':' + match.phase + ':' + ps,
            seat: ps,
            phase: match.phase,
            isLocal: false,
            durationSec: TURN_TRIBUTE_SEC,
          };
        }
      }
      return null;
    }

    return null;
  }

  function syncRemoteTributeTrackers(now) {
    if (!net.live || !net.isHost || !match.tributeState) return;
    if (match.phase !== 'tribute_pay' && match.phase !== 'tribute_return') {
      turnTimer.remoteTributeStarts = {};
      return;
    }
    var pending =
      match.phase === 'tribute_pay'
        ? match.tributeState.pendingPay || []
        : match.tributeState.pendingReturn || [];
    var activeKeys = {};
    for (var i = 0; i < pending.length; i++) {
      var s = pending[i];
      if (s === net.mySeat) continue;
      if (!seatProfiles[s] || !seatProfiles[s].isHuman) continue;
      var k = 'trib:' + match.seasonNo + ':' + match.roundNo + ':' + match.phase + ':' + s;
      activeKeys[k] = true;
      if (!turnTimer.remoteTributeStarts[k]) {
        turnTimer.remoteTributeStarts[k] = {
          seat: s,
          phase: match.phase,
          startedAt: now,
          deadlineMs: now + TURN_TRIBUTE_SEC * 1000,
          fallbackMs: now + (TURN_TRIBUTE_SEC + HOST_REMOTE_GRACE_SEC) * 1000,
          triggered: false,
        };
      }
    }
    var keys = Object.keys(turnTimer.remoteTributeStarts);
    for (var j = 0; j < keys.length; j++) {
      if (!activeKeys[keys[j]]) delete turnTimer.remoteTributeStarts[keys[j]];
    }
  }

  function executeAutoPlayActionForLocal() {
    if (net.isStandby || net.mySeat < 0 || !match.round || match.round.roundOver) return;
    var seat = net.mySeat;
    var hand = getMyHand();
    if (hand.length === 0) return;
    var lv = match.round.level;

    if (match.phase === 'play' && match.round.turn === seat) {
      var chosen = R.chooseAiPlay({
        seat: seat,
        hand: hand,
        level: lv,
        lastPlaySeat: match.round.lastPlaySeat,
        lastPlayCombo: match.round.lastPlayCombo,
        handCounts: getAllHandCounts(),
      });
      if (chosen && chosen.length > 0) {
        executePlay(seat, chosen);
      } else if (!match.round.lastPlayCombo || match.round.lastPlaySeat === seat) {
        var fb = pickSmallestFreeLead(hand, lv, seat);
        if (fb && fb.length > 0) executePlay(seat, fb);
      } else {
        executePass(seat);
      }
      return;
    }

    if (match.phase === 'tribute_pay' && match.tributeState && match.tributeState.pendingPay.indexOf(seat) >= 0) {
      var tCard = R.chooseAiTribute(hand, lv) || R.getValidTributeCards(hand, lv)[0];
      if (tCard) executeTributePay(seat, tCard);
      return;
    }

    if (match.phase === 'tribute_return' && match.tributeState && match.tributeState.pendingReturn.indexOf(seat) >= 0) {
      var rCard = R.chooseAiReturnTribute(hand, lv) || pickSmallestReturnCard(hand, lv);
      if (rCard) executeTributeReturn(seat, rCard);
    }
  }

  function executeTimeoutActionForSeat(seat, phase, opts) {
    if (!match.round || match.round.roundOver) return;
    var hand = match.round.hands[seat] || [];
    if (hand.length === 0) return;
    var lv = match.round.level;
    var silentSpeech = Boolean(opts && opts.silentSpeech);

    if (phase === 'play' && match.phase === 'play' && match.round.turn === seat) {
      var isFreeLead = !match.round.lastPlayCombo || match.round.lastPlaySeat === seat;
      if (isFreeLead) {
        var leadCards = pickSmallestFreeLead(hand, lv, seat);
        if (leadCards && leadCards.length > 0) {
          if (!silentSpeech) showSeatSpeech(seat, '⏰ 超时自动出牌', 2200);
          executePlay(seat, leadCards);
        }
      } else {
        if (!silentSpeech) showSeatSpeech(seat, '⏰ 超时自动不出', 2200);
        executePass(seat);
      }
      return;
    }

    if (phase === 'tribute_pay' && match.phase === 'tribute_pay' && match.tributeState && match.tributeState.pendingPay.indexOf(seat) >= 0) {
      var tCard = R.chooseAiTribute(hand, lv) || R.getValidTributeCards(hand, lv)[0];
      if (tCard) {
        if (!silentSpeech) showSeatSpeech(seat, '⏰ 超时自动进贡', 2200);
        executeTributePay(seat, tCard);
      }
      return;
    }

    if (phase === 'tribute_return' && match.phase === 'tribute_return' && match.tributeState && match.tributeState.pendingReturn.indexOf(seat) >= 0) {
      var rCard = pickSmallestReturnCard(hand, lv);
      if (rCard) {
        if (!silentSpeech) showSeatSpeech(seat, '⏰ 超时自动还贡', 2200);
        executeTributeReturn(seat, rCard);
      }
    }
  }

  function scheduleAutoPlayIfNeeded() {
    if (!ui.autoPlayMode) return;
    if (!turnTimer.key || !turnTimer.isLocal) return;
    if (net.isStandby || net.mySeat < 0 || !match.round || match.round.roundOver) return;
    if (getMyHand().length === 0) return;
    if (ui.autoPlayScheduledKey === turnTimer.key) return;

    clearAutoPlayTimer();
    var expectedKey = turnTimer.key;
    ui.autoPlayScheduledKey = expectedKey;
    ui.autoPlayTimer = setTimeout(function () {
      ui.autoPlayTimer = null;
      if (!ui.autoPlayMode || turnTimer.key !== expectedKey || !turnTimer.isLocal) return;
      executeAutoPlayActionForLocal();
    }, AUTO_PLAY_DELAY_MS);
  }

  function tickTurnTimer() {
    if (!turnTimer.key || !match.round || match.round.roundOver || match.phase === 'settlement') {
      clearTurnTimer(false);
      return;
    }

    var now = Date.now();
    var remMs = Math.max(0, turnTimer.deadlineMs - now);
    var remSec = Math.ceil(remMs / 1000);
    renderTurnClockDisplay();

    if (
      turnTimer.isLocal &&
      !ui.autoPlayMode &&
      remSec <= 5 &&
      remSec >= 1 &&
      remSec !== turnTimer.lastTickSec
    ) {
      turnTimer.lastTickSec = remSec;
      playSfx('tick');
    }

    // 1. Local human timeout at deadlineMs
    if (turnTimer.isLocal && remMs <= 0 && !turnTimer.localTriggered) {
      turnTimer.localTriggered = true;
      ui.autoPlayScheduledKey = turnTimer.key;
      var enteredAutoNow = false;
      if (!ui.autoPlayMode) {
        ui.consecutiveTimeouts += 1;
        if (ui.consecutiveTimeouts >= CONSECUTIVE_TIMEOUT_AUTO_THRESHOLD) {
          enteredAutoNow = true;
          enterAutoPlayMode('timeout', { skipSchedule: true });
        }
      }
      executeTimeoutActionForSeat(turnTimer.seat, turnTimer.phase, { silentSpeech: enteredAutoNow });
      return;
    }

    // 2. Online Host Safety Fallback for stalled remote human seats (duration + 3s)
    if (net.live && net.isHost) {
      if (!turnTimer.isLocal && turnTimer.phase === 'play' && now >= turnTimer.hostFallbackMs && !turnTimer.hostFallbackTriggered) {
        turnTimer.hostFallbackTriggered = true;
        executeTimeoutActionForSeat(turnTimer.seat, 'play');
        return;
      }
      if (match.phase === 'tribute_pay' || match.phase === 'tribute_return') {
        var rKeys = Object.keys(turnTimer.remoteTributeStarts);
        for (var i = 0; i < rKeys.length; i++) {
          var entry = turnTimer.remoteTributeStarts[rKeys[i]];
          if (entry && !entry.triggered && now >= entry.fallbackMs) {
            entry.triggered = true;
            executeTimeoutActionForSeat(entry.seat, entry.phase);
            return;
          }
        }
      }
    }
  }

  function syncTurnTimer() {
    var now = Date.now();
    syncRemoteTributeTrackers(now);
    var target = computeActiveHumanTurn();
    if (!target) {
      clearTurnTimer(false);
      clearAutoPlayTimer();
      renderAutoPlayUI();
      return;
    }

    if (turnTimer.key !== target.key) {
      clearAutoPlayTimer();
      var reused = !target.isLocal && turnTimer.remoteTributeStarts[target.key];
      var startedAt = reused ? reused.startedAt : now;
      var deadlineMs = reused ? reused.deadlineMs : startedAt + target.durationSec * 1000;
      var fallbackMs = reused ? reused.fallbackMs : startedAt + (target.durationSec + HOST_REMOTE_GRACE_SEC) * 1000;

      turnTimer.key = target.key;
      turnTimer.seat = target.seat;
      turnTimer.phase = target.phase;
      turnTimer.isLocal = target.isLocal;
      turnTimer.durationSec = target.durationSec;
      turnTimer.startedAt = startedAt;
      turnTimer.deadlineMs = deadlineMs;
      turnTimer.hostFallbackMs = fallbackMs;
      turnTimer.lastTickSec = -1;
      turnTimer.localTriggered = false;
      turnTimer.hostFallbackTriggered = false;
    }

    if (!turnTimer.intervalId) {
      turnTimer.intervalId = setInterval(tickTurnTimer, 200);
    }

    renderTurnClockDisplay();
    renderAutoPlayUI();
    scheduleAutoPlayIfNeeded();
  }

  // =========================================================================
  // CORE GAME LOOP (ROUND START, TRIBUTE, PLAY, PASS, SETTLEMENT, AI)
  // =========================================================================

  function clearAiTimer() {
    if (ui.aiTimer) {
      clearTimeout(ui.aiTimer);
      ui.aiTimer = null;
    }
  }

  function clearSelection() {
    ui.selected = {};
    ui.hintCache = [];
    ui.hintIndex = 0;
    ui.sfCache = [];
    ui.sfIndex = 0;
  }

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

  function startNewSeason() {
    if (net.live && !net.isHost) {
      var nowNs = Date.now();
      if (nowNs < (ui.nsReqCooldownUntil || 0)) {
        showToast('已向房主申请重开新赛季，请稍候…', 1800);
        return;
      }
      ui.nsReqCooldownUntil = nowNs + 2500;
      sendVisitPayload({ t: 'v_gd_ns_req' });
      showToast('已向房主申请重开新赛季 (打2)', 2600);
      return;
    }
    if (ui.nrReqResetTimer) {
      clearTimeout(ui.nrReqResetTimer);
      ui.nrReqResetTimer = null;
    }
    ui.nrReqCooldownUntil = 0;
    ui.nsReqCooldownUntil = 0;
    clearAiTimer();
    dom.settlementModal.classList.add('hidden');
    if (match.round || match.lastOutcome) {
      match.seasonNo = Math.max(1, Math.floor(Number(match.seasonNo) || 1)) + 1;
    }
    match.roundNo = 1;
    match.teamLevels = [2, 2];
    match.aceFails = [0, 0];
    match.dealerTeam = 0;
    match.prevFinishOrder = null;
    match.lastOutcome = null;
    startRound();
  }

  function startNextRound() {
    if (net.live && !net.isHost) {
      var nowNr = Date.now();
      if (nowNr < (ui.nrReqCooldownUntil || 0)) return;
      ui.nrReqCooldownUntil = nowNr + 2500;
      sendVisitPayload({ t: 'v_gd_nr', r: match.roundNo + 1 });
      showToast('已请求房主继续下一局…', 2400);
      if (dom.btnNextRound) {
        var baseLbl = dom.btnNextRound.dataset.baseLabel || dom.btnNextRound.textContent || '继续下一局';
        dom.btnNextRound.dataset.baseLabel = baseLbl;
        dom.btnNextRound.disabled = true;
        dom.btnNextRound.textContent = '⏳ 已催房主发牌…';
      }
      if (ui.nrReqResetTimer) clearTimeout(ui.nrReqResetTimer);
      ui.nrReqResetTimer = setTimeout(function () {
        ui.nrReqResetTimer = null;
        if (dom.btnNextRound && net.live && !net.isHost && match.phase === 'settlement') {
          dom.btnNextRound.disabled = false;
          dom.btnNextRound.textContent = dom.btnNextRound.dataset.baseLabel || '继续下一局';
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
    dom.settlementModal.classList.add('hidden');
    if (match.lastOutcome && match.lastOutcome.matchWinnerTeam >= 0) {
      startNewSeason();
      return;
    }
    match.roundNo += 1;
    startRound();
  }

  function startRound() {
    clearSyncRetry();
    clearAiTimer();
    clearTurnTimer(false);
    resetAutoPlayState();
    clearSelection();
    assignSeatsFromRoom();
    match.turnEpoch += 1;

    var roundLevel = match.teamLevels[match.dealerTeam];
    var hands = R.dealHands();
    var tState = R.initTributePhase(hands, match.prevFinishOrder, roundLevel, match.tributeEnabled);

    match.tributeState = tState;
    match.phase = tState.phase;
    match.round = R.createRoundState({
      level: roundLevel,
      hands: hands,
      leadSeat: tState.leadSeat,
    });
    match.remoteHandCounts = [27, 27, 27, 27];
    net.actionSeq = 0;
    ui.lastSettleCoinDelta = 0;
    ui.lastSettleCoinReason = '';
    ui.lastSettleCoinError = '';

    if (tState.antiTribute) {
      showVfx('🛡️', '双大王抗贡成功！免进贡', 'wind', 2100);
      playSfx('tribute');
    } else if (tState.phase === 'tribute_pay') {
      showVfx('🎁', tState.tributeType === 'double' ? '双下进贡阶段' : '单下进贡阶段', 'wind', 1600);
      playSfx('tribute');
    }

    if (net.live && net.isHost) {
      broadcastHostRoundStart();
    }

    renderAll();
    scheduleAiIfNeeded();
    syncTurnTimer();
  }

  function announcePlayVfx(seat, combo) {
    if (!combo) return;
    if (combo.type === 'JOKER_BOMB') {
      showVfx('👑', '天王炸！！', '', 1900);
      playSfx('king');
      if (R.teamOf(seat) === R.teamOf(net.mySeat)) triggerPetReaction('happy', 2600);
    } else if (combo.type === 'STRAIGHT_FLUSH') {
      showVfx('🌈', '同花顺！', 'sf', 1700);
      playSfx('sf');
      if (R.teamOf(seat) === R.teamOf(net.mySeat)) triggerPetReaction('happy', 2200);
    } else if (combo.type === 'BOMB') {
      showVfx('💣', combo.count + ' 炸！', '', 1500);
      playSfx('bomb');
    } else {
      playSfx('play');
    }
  }

  function executeTributePay(seat, cardId) {
    if (match.phase !== 'tribute_pay' || !match.tributeState) return;
    if (net.live && !net.isHost) {
      sendVisitPayload({ t: 'v_gd_treq', r: match.roundNo, s: seat, a: 'trib', c: cardId });
      return;
    }
    var res = R.applyTributePay(match.tributeState, match.round.hands, seat, cardId);
    if (!res.ok) return;
    playSfx('tribute');
    showSeatSpeech(seat, '🎁 进贡 ' + R.parseCard(cardId).label, 2200);
    if (res.stageChanged) {
      match.phase = 'tribute_return';
      match.turnEpoch += 1;
      clearSelection();
      if (net.live && net.isHost) broadcastHostTributeSync('return');
    } else if (net.live && net.isHost) {
      broadcastHostTributeSync('pay');
    }
    renderAll();
    scheduleAiIfNeeded();
    syncTurnTimer();
  }

  function executeTributeReturn(seat, cardId) {
    if (match.phase !== 'tribute_return' || !match.tributeState) return;
    if (net.live && !net.isHost) {
      sendVisitPayload({ t: 'v_gd_treq', r: match.roundNo, s: seat, a: 'ret', c: cardId });
      return;
    }
    var res = R.applyTributeReturn(match.tributeState, match.round.hands, seat, cardId);
    if (!res.ok) return;
    playSfx('tribute');
    showSeatSpeech(seat, '🎁 还贡 ' + R.parseCard(cardId).label, 2200);
    if (res.completed) {
      match.phase = 'play';
      match.round.turn = res.leadSeat;
      match.turnEpoch += 1;
      clearSelection();
      showVfx('✨', '进还贡完成！' + seatProfiles[res.leadSeat].nick + ' 先出', 'wind', 1600);
      if (net.live && net.isHost) broadcastHostTributeSync('done');
    } else if (net.live && net.isHost) {
      broadcastHostTributeSync('return');
    }
    renderAll();
    scheduleAiIfNeeded();
    syncTurnTimer();
  }

  function executePlay(seat, cardIds) {
    if (match.phase !== 'play' || !match.round || match.round.roundOver) return;
    if (net.live && !net.isHost) {
      sendVisitPayload({ t: 'v_gd_req', r: match.roundNo, s: seat, a: 'play', c: cardIds.slice() });
      return;
    }
    var res = R.applyPlayAction(match.round, seat, cardIds);
    if (!res.ok) return;
    match.turnEpoch += 1;

    if (seat === net.mySeat) {
      clearSelection();
    } else {
      ui.hintCache = [];
      ui.hintIndex = 0;
    }

    announcePlayVfx(seat, res.combo);

    if (res.finishedNow && !res.roundOver) {
      var rankIdx = match.round.finishOrder.length;
      var medalTxt = rankIdx === 1 ? '🥇 抢下头游！' : rankIdx === 2 ? '🥈 拿下二游！' : '🥉 三游出完！';
      showSeatSpeech(seat, medalTxt, 2600);
    } else if (!res.finishedNow && match.round.hands[seat].length <= 2) {
      showSeatSpeech(seat, match.round.hands[seat].length === 1 ? '⚠️ 报单啦！' : '⚠️ 报双啦！', 2200);
    }

    if (net.live && net.isHost) {
      broadcastHostAction(seat, 'play', cardIds, {});
    }

    if (res.roundOver) {
      handleRoundSettlement();
    } else {
      renderAll();
      scheduleAiIfNeeded();
      syncTurnTimer();
    }
  }

  function executePass(seat) {
    if (match.phase !== 'play' || !match.round || match.round.roundOver) return;
    if (net.live && !net.isHost) {
      sendVisitPayload({ t: 'v_gd_req', r: match.roundNo, s: seat, a: 'pass' });
      return;
    }
    var res = R.applyPassAction(match.round, seat);
    if (!res.ok) return;
    match.turnEpoch += 1;

    if (seat === net.mySeat) {
      clearSelection();
    } else {
      ui.hintCache = [];
      ui.hintIndex = 0;
    }

    if (res.jiefeng) {
      showVfx('🌬️', seatProfiles[res.windSeat].nick + ' 接风！', 'wind', 1800);
      playSfx('wind');
    } else {
      playSfx('pass');
    }

    if (net.live && net.isHost) {
      broadcastHostAction(seat, 'pass', null, { jiefeng: res.jiefeng, trickWon: res.trickWon });
    }

    renderAll();
    scheduleAiIfNeeded();
    syncTurnTimer();
  }

  function handleRoundSettlement() {
    clearAiTimer();
    clearTurnTimer(false);
    clearAutoPlayTimer();
    match.phase = 'settlement';
    renderAutoPlayUI();
    var fo = match.round.finishOrder.slice();
    var outcome = R.computeRoundOutcome(fo, match.teamLevels, match.dealerTeam, match.aceFails);
    match.lastOutcome = outcome;
    match.teamLevels = outcome.nextTeamLevels.slice();
    match.aceFails = Array.isArray(outcome.nextAceFails) ? outcome.nextAceFails.slice() : [0, 0];
    match.dealerTeam = outcome.nextDealerTeam;
    match.prevFinishOrder = fo;

    var myTeam = R.teamOf(viewBaseSeat());
    var shouldSubmitLb = !net.isStandby && net.mySeat >= 0;
    var iWon = false;
    var isRealOnline = false;
    var deltaScore = 0;
    var localCoinDelta = 0;
    var prevCoins = getCatCoins();

    if (shouldSubmitLb) {
      iWon = outcome.winnerTeam === myTeam;
      isRealOnline = isRealOnlineRound();
      deltaScore = computeGuandanScoreDelta(outcome, myTeam, iWon, isRealOnline);
      localCoinDelta = computeGuandanCoinDelta(outcome, myTeam, iWon, isRealOnline);

      if (iWon) {
        stats.wins += 1;
        stats.currentStreak += 1;
        if (stats.currentStreak > stats.bestStreak) stats.bestStreak = stats.currentStreak;
        if (outcome.winType === 'double') stats.doubleDowns += 1;
        if (outcome.matchWinnerTeam === myTeam) stats.cups += 1;
        if (isRealOnline) stats.onlineWins += 1;
        playSfx('win');
        triggerPetReaction('happy', 3200);
      } else {
        stats.losses += 1;
        stats.currentStreak = 0;
        playSfx('lose');
        triggerPetReaction('curious', 2200);
      }
      if (isRealOnline) stats.onlineGames += 1;
      if (outcome.nextTeamLevels[myTeam] > stats.bestLevel) {
        stats.bestLevel = outcome.nextTeamLevels[myTeam];
      }
      stats.rankScore = Math.max(0, (Number(stats.rankScore) || 1000) + deltaScore);
      ui.lastSettleWon = iWon;
      if (!isRealOnline) {
        ui.lastSettleCoinDelta = 0;
        ui.lastSettleCoinReason = 'AI_PRACTICE';
        ui.lastSettleCoinError = '';
        saveStats();
      } else if (SDK && SDK.leaderboard && typeof SDK.leaderboard.submit === 'function') {
        ui.lastSettleCoinDelta = 0;
        ui.lastSettleCoinReason = 'PENDING';
        ui.lastSettleCoinError = '';
        saveStats();
      } else {
        stats.catCoins = Math.max(0, prevCoins + localCoinDelta);
        ui.lastSettleCoinDelta = stats.catCoins - prevCoins;
        ui.lastSettleCoinReason = '';
        ui.lastSettleCoinError = '';
        saveStats();
      }
    } else {
      playSfx('win');
    }

    renderAll();
    renderSettlementModal(fo, outcome, myTeam, shouldSubmitLb);
    if (shouldSubmitLb) {
      submitRoundToLeaderboard(outcome, myTeam, iWon, isRealOnline, deltaScore, localCoinDelta, prevCoins);
    } else if (dom.settleLbBanner) {
      dom.settleLbBanner.classList.add('hidden');
    }
  }

  function scheduleAiIfNeeded() {
    clearAiTimer();
    if (net.live && !net.isHost) return; // Host runs AI seats
    if (!match.round || match.round.roundOver) return;

    if (match.phase === 'tribute_pay' && match.tributeState) {
      var aiPayer = -1;
      for (var pi = 0; pi < match.tributeState.pendingPay.length; pi++) {
        var ps = match.tributeState.pendingPay[pi];
        if (!seatProfiles[ps].isHuman) {
          aiPayer = ps;
          break;
        }
      }
      if (aiPayer >= 0) {
        ui.aiTimer = setTimeout(function () {
          var card = R.chooseAiTribute(match.round.hands[aiPayer], match.round.level);
          executeTributePay(aiPayer, card);
        }, 560);
      }
      return;
    }

    if (match.phase === 'tribute_return' && match.tributeState) {
      var aiReceiver = -1;
      for (var ri = 0; ri < match.tributeState.pendingReturn.length; ri++) {
        var rs = match.tributeState.pendingReturn[ri];
        if (!seatProfiles[rs].isHuman) {
          aiReceiver = rs;
          break;
        }
      }
      if (aiReceiver >= 0) {
        ui.aiTimer = setTimeout(function () {
          var card = R.chooseAiReturnTribute(match.round.hands[aiReceiver], match.round.level);
          executeTributeReturn(aiReceiver, card);
        }, 560);
      }
      return;
    }

    if (match.phase === 'play') {
      var turnSeat = match.round.turn;
      if (turnSeat < 0 || turnSeat > 3) return;
      if (seatProfiles[turnSeat].isHuman) return;

      var myHandLen = !net.isStandby && net.mySeat >= 0 && match.round.hands[net.mySeat]
        ? match.round.hands[net.mySeat].length
        : 10;
      var delay = myHandLen === 0 ? 420 : 620;
      ui.aiTimer = setTimeout(function () {
        if (match.phase !== 'play' || !match.round || match.round.turn !== turnSeat) return;
        var counts = [
          match.round.hands[0].length,
          match.round.hands[1].length,
          match.round.hands[2].length,
          match.round.hands[3].length,
        ];
        var chosen = R.chooseAiPlay({
          seat: turnSeat,
          hand: match.round.hands[turnSeat],
          level: match.round.level,
          lastPlaySeat: match.round.lastPlaySeat,
          lastPlayCombo: match.round.lastPlayCombo,
          handCounts: counts,
        });
        if (ui.aiStyle === 'casual' && chosen && chosen.length > 0 && Math.random() < 0.24) {
          var prevForAi = match.round.lastPlaySeat === turnSeat ? null : match.round.lastPlayCombo;
          var alts = R.findBeatingMoves(match.round.hands[turnSeat], prevForAi, match.round.level).filter(function (mv) {
            return !mv.combo || mv.combo.bombTier === 0;
          });
          if (alts.length > 1) {
            var altPick = alts[Math.floor(Math.random() * Math.min(3, alts.length))];
            if (altPick && altPick.cards && altPick.cards.length > 0) {
              chosen = altPick.cards;
            }
          }
        }
        if (chosen && chosen.length > 0) {
          executePlay(turnSeat, chosen);
        } else {
          executePass(turnSeat);
        }
      }, delay);
    }
  }

  // =========================================================================
  // RENDERING
  // =========================================================================

  function renderStatsMini() {
    if (dom.statsMini) {
      dom.statsMini.textContent = stats.wins + '胜 ' + stats.losses + '负' + (stats.cups > 0 ? ' · 🏆' + stats.cups : '');
    }
    if (dom.btnMute) {
      dom.btnMute.classList.toggle('is-muted', Boolean(soundMuted));
      dom.btnMute.title = soundMuted ? '已静音（点击开启音效）' : '音效开启中（点击静音）';
    }
    if (dom.btnTribute) {
      dom.btnTribute.textContent = match.tributeEnabled ? '进贡:开' : '进贡:关';
      dom.btnTribute.classList.toggle('active', match.tributeEnabled);
    }
    renderWalletUI();
  }

  function renderTopBar() {
    var lvRed = R.formatRank(match.teamLevels[0]);
    var lvBlue = R.formatRank(match.teamLevels[1]);
    var curLv = match.round ? R.formatRank(match.round.level) : lvRed;
    var myTeam = R.teamOf(viewBaseSeat());

    dom.levelRed.textContent = '打' + lvRed;
    dom.levelBlue.textContent = '打' + lvBlue;
    dom.scoreRed.title =
      match.teamLevels[0] >= 14 && match.aceFails[0] > 0
        ? (myTeam === 0 ? '我方' : '对方') + '打A（已失利 ' + match.aceFails[0] + '/3，满3次退回打2）'
        : (myTeam === 0 ? '我方' : '对方') + '当前级数';
    dom.scoreBlue.title =
      match.teamLevels[1] >= 14 && match.aceFails[1] > 0
        ? (myTeam === 1 ? '我方' : '对方') + '打A（已失利 ' + match.aceFails[1] + '/3，满3次退回打2）'
        : (myTeam === 1 ? '我方' : '对方') + '当前级数';
    dom.scoreRed.classList.toggle('is-dealer', match.dealerTeam === 0);
    dom.scoreBlue.classList.toggle('is-dealer', match.dealerTeam === 1);
    dom.scoreRed.classList.toggle('is-ally-score', myTeam === 0);
    dom.scoreRed.classList.toggle('is-enemy-score', myTeam !== 0);
    dom.scoreBlue.classList.toggle('is-ally-score', myTeam === 1);
    dom.scoreBlue.classList.toggle('is-enemy-score', myTeam !== 1);
    var redName = dom.scoreRed.querySelector('.gd-team-name');
    var blueName = dom.scoreBlue.querySelector('.gd-team-name');
    if (redName) redName.textContent = myTeam === 0 ? '我方' : '对方';
    if (blueName) blueName.textContent = myTeam === 1 ? '我方' : '对方';
    dom.dealerRed.classList.toggle('hidden', match.dealerTeam !== 0);
    dom.dealerBlue.classList.toggle('hidden', match.dealerTeam !== 1);

    dom.roundTag.textContent = '第' + match.roundNo + '局';
    dom.curLevel.textContent = curLv;
    dom.curWild.textContent = curLv;

    renderRoomControls();
    renderStatsMini();
  }

  function renderRoomControls() {
    var inRoom = Boolean(net.room);
    var humanCount = net.live
      ? seatProfiles.filter(function (p) { return p.isHuman; }).length
      : inRoom
        ? Math.min(4, normalizeRoomMembers(net.room).length)
        : 1;

    if (dom.btnMatch) {
      dom.btnMatch.classList.toggle('hidden', inRoom);
      dom.btnMatch.classList.toggle('is-matching', net.matching);
      dom.btnMatch.textContent = net.matching ? '⏳ 匹配中…' : '🎲 匹配牌友';
      dom.btnMatch.title = net.matching
        ? '正在匹配在线牌友（点击取消，等待期间可继续单人练牌）'
        : net.aiFallbackEnabled
          ? '一键匹配在线牌友（8 秒无真人自动 AI 兜底），匹配期间可继续单人练牌'
          : '一键匹配在线牌友（纯真人等待，不自动 AI 兜底）';
    }
    if (dom.aiFallbackWrap && dom.aiFallbackChk) {
      dom.aiFallbackWrap.classList.toggle('hidden', inRoom);
      dom.aiFallbackWrap.classList.toggle('is-disabled', Boolean(net.matching));
      dom.aiFallbackChk.checked = Boolean(net.aiFallbackEnabled);
      dom.aiFallbackChk.disabled = Boolean(net.matching);
    }

    if (net.live && inRoom) {
      dom.roomPill.textContent = net.isStandby
        ? '🎉 入房候补中'
        : humanCount >= 4
          ? '● 4猫真人联机'
          : '● ' + humanCount + '真猫+' + (4 - humanCount) + 'AI';
      dom.roomPill.className = 'gd-room-pill online';
    } else if (net.waitingInvite && inRoom) {
      dom.roomPill.textContent = '⏳ 邀请中…';
      dom.roomPill.className = 'gd-room-pill';
    } else if (inRoom) {
      dom.roomPill.textContent = '🟢 房间 ' + humanCount + ' 猫';
      dom.roomPill.className = 'gd-room-pill online';
    } else {
      dom.roomPill.textContent = net.matching ? '匹配排队中' : '单人 2v2';
      dom.roomPill.className = 'gd-room-pill solo';
    }

    dom.btnInvite.classList.toggle('hidden', !inRoom || net.live);
    dom.btnInvite.textContent = net.waitingInvite ? '⏳ 取消' : '🎮 邀请';

    dom.btnSolo.classList.toggle('hidden', !net.live);

    var showPairToggle = net.live && net.isHost && net.members.length === 2;
    dom.btnPairMode.classList.toggle('hidden', !showPairToggle);
    dom.btnPairMode.textContent = net.pairMode === 'coop' ? '🤝 同队' : '⚔️ 对决';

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
      : Math.min(4, members.length);
    var aiSeated = Math.max(0, 4 - humanSeated);
    var takeoverSeats = seatProfiles.filter(function (p) { return p.aiTakeover; });
    var hasStandby = net.standbyMembers.length > 0 || net.isStandby;
    var showStrip = aiSeated > 0 || hasStandby || takeoverSeats.length > 0 || net.recruitOpen;

    if (!showStrip) {
      dom.roomStrip.classList.add('hidden');
      return;
    }
    dom.roomStrip.classList.remove('hidden');

    if (aiSeated > 0) {
      var gapTxt = aiSeated === 1 ? '（3缺1）' : '（4缺' + aiSeated + '）';
      dom.stripStatus.textContent = '🪑 ' + humanSeated + ' 真猫 + ' + aiSeated + ' AI 猫' + gapTxt;
    } else {
      dom.stripStatus.textContent = '🪑 4 真猫满桌对局中';
    }

    if (net.isStandby) {
      var repProf = seatProfiles[net.standbyReplaceSeat];
      var repProfName =
        repProf && repProf.isAI && repProf.nick && repProf.nick !== selfProfile.nick
          ? repProf.nick
          : 'AI 猫';
      dom.stripNotice.textContent =
        '🎉 你已入房候补 · 本局结束（或房主重发）自动接替 ' + repProfName + ' 上桌';
      dom.stripNotice.className = 'gd-strip-notice';
    } else if (net.standbyMembers.length > 0) {
      var firstSb = net.standbyMembers[0];
      var repAi = seatProfiles[firstSb.replaceSeat];
      dom.stripNotice.textContent =
        '🎉 ' + firstSb.nick + ' 已入房候补 · 本局结束自动接替 ' + (repAi ? repAi.nick : 'AI 猫') + ' 上桌';
      dom.stripNotice.className = 'gd-strip-notice';
    } else if (takeoverSeats.length > 0) {
      var tkNames = takeoverSeats.map(function (p) { return p.origNick || p.nick; }).join('、');
      dom.stripNotice.textContent = '🤖 ' + tkNames + ' 离线 · AI 托管续打中';
      dom.stripNotice.className = 'gd-strip-notice is-takeover';
    } else {
      dom.stripNotice.className = 'gd-strip-notice hidden';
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
      var showFill = isHost && hasAnyAi;
      dom.btnAiFill.classList.toggle('hidden', !showFill);
      if (showFill) {
        var midRound = isActiveMultiplayerRound();
        dom.btnAiFill.classList.toggle('is-active', midRound);
        dom.btnAiFill.textContent = midRound ? '🤖 已补 ' + aiSeated + ' 只 AI' : '🤖 补 AI 开局';
      }
    }

    var codeSuffix = net.roomCode ? ' · 房码 ' + net.roomCode : '';
    if (dom.btnRecruit) {
      var showRecruit = isHost && (aiSeated > 0 || net.recruitOpen);
      dom.btnRecruit.classList.toggle('hidden', !showRecruit);
      if (showRecruit) {
        dom.btnRecruit.classList.toggle('is-open', net.recruitOpen);
        dom.btnRecruit.textContent = net.recruitOpen ? '📣 招猫中' + codeSuffix : '📣 招真猫补位';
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

  function renderSeats() {
    var medalLabels = ['🥇头游', '🥈二游', '🥉三游', '末游'];
    var myTeam = R.teamOf(viewBaseSeat());
    var canToggleAi = !net.live || net.isHost;

    for (var vpos = 0; vpos < 4; vpos++) {
      var seat = vposToSeat(vpos);
      var prof = seatProfiles[seat];
      var el = dom.seats[vpos];
      if (!el || !prof) continue;

      var team = R.teamOf(seat);
      var isMyTeam = team === myTeam;
      var count = getSeatHandCount(seat);
      var finishIdx = match.round ? match.round.finishOrder.indexOf(seat) : -1;
      var isTurn =
        match.phase === 'play' &&
        match.round &&
        !match.round.roundOver &&
        match.round.turn === seat;

      el.classList.toggle('is-turn', Boolean(isTurn));
      el.classList.toggle('is-finished', finishIdx >= 0);
      el.classList.toggle('is-ally', Boolean(isMyTeam));
      el.classList.toggle('is-enemy', !isMyTeam);

      var avatarSlot = el.querySelector('[data-slot="avatar"]');
      if (avatarSlot) {
        var hasPhoto = typeof prof.avatarDataUrl === 'string' && prof.avatarDataUrl.indexOf('data:image/') === 0;
        el.classList.toggle('is-photo', hasPhoto);
        var avatarKey = hasPhoto
          ? 'img:' + prof.avatarDataUrl.length + ':' + prof.avatarDataUrl.slice(-24)
          : 'svg:' + prof.breed + ':' + (isMyTeam ? 'a' : 'e');
        if (avatarSlot.dataset.key !== avatarKey) {
          avatarSlot.dataset.key = avatarKey;
          if (hasPhoto) {
            avatarSlot.innerHTML = '<img alt="' + escapeHtml(prof.nick) + '" draggable="false" />';
            avatarSlot.firstChild.src = prof.avatarDataUrl;
          } else {
            avatarSlot.innerHTML = buildCatAvatarSvg(prof.breed, isMyTeam);
          }
        }
      }

      var nameEl = el.querySelector('[data-slot="name"]');
      if (nameEl) {
        var displayName = !prof.isHuman ? String(prof.nick || '').replace(/\s+AI$/i, '') : prof.nick;
        nameEl.textContent = displayName;
      }

      var aiBadgeEl = el.querySelector('[data-slot="aibadge"]');
      if (aiBadgeEl) {
        if (prof.aiTakeover) {
          aiBadgeEl.textContent = 'AI托管';
          aiBadgeEl.className = 'gd-ai-badge is-takeover';
          aiBadgeEl.title = '猫友暂离，AI 自动托管本局';
        } else if (!prof.isHuman) {
          aiBadgeEl.textContent = ui.aiStyle === 'casual' ? '休闲AI' : 'AI';
          aiBadgeEl.className = 'gd-ai-badge' + (canToggleAi ? ' is-clickable' : '');
          aiBadgeEl.title = canToggleAi ? '点击切换 精明 AI / 休闲 AI' : 'AI 猫补位';
        } else {
          aiBadgeEl.className = 'gd-ai-badge hidden';
        }
      }

      var tagEl = el.querySelector('[data-slot="tag"]');
      if (tagEl) {
        var isTopTeammate = vpos === 2 && isMyTeam;
        var roleText = !net.isStandby && vpos === 0 ? '我' : isMyTeam ? '队友' : '对手';
        tagEl.textContent = roleText;
        tagEl.className =
          'gd-seat-tag ' + (team === 0 ? 'team-red' : 'team-blue') + (isTopTeammate ? '' : ' hidden');
      }

      var countEl = el.querySelector('[data-slot="count"]');
      if (countEl) {
        if (count === 0) {
          countEl.textContent = '已出完';
          countEl.className = 'gd-count-pill';
        } else if (count === 1) {
          countEl.textContent = '报单 1张';
          countEl.className = 'gd-count-pill warn';
        } else if (count === 2) {
          countEl.textContent = '报双 2张';
          countEl.className = 'gd-count-pill warn';
        } else if (count <= 3) {
          countEl.textContent = '剩' + count + '张';
          countEl.className = 'gd-count-pill warn';
        } else {
          countEl.textContent = count + '张';
          countEl.className = 'gd-count-pill';
        }
      }

      var cardBackSlot = el.querySelector('[data-slot="cardback"]');
      if (cardBackSlot) {
        var maxFan = vpos === 2 ? 7 : 3;
        var fanKey = count > 0 ? Math.min(maxFan, Math.ceil(count / 4)) + ':' + maxFan : '0';
        if (cardBackSlot.dataset.fanKey !== fanKey) {
          cardBackSlot.dataset.fanKey = fanKey;
          cardBackSlot.innerHTML = buildRainbowCardBacksHtml(count, maxFan);
        }
      }

      var medalEl = el.querySelector('[data-slot="medal"]');
      if (medalEl) {
        if (finishIdx >= 0) {
          medalEl.textContent = medalLabels[finishIdx] || '';
          medalEl.classList.remove('hidden');
        } else {
          medalEl.classList.add('hidden');
        }
      }
    }
  }

  function suitColorClass(card) {
    if (card.isJoker) return card.jokerKind === 'r' ? 'suit-rjoker' : 'suit-bjoker';
    return card.isRed ? 'suit-red' : 'suit-black';
  }

  function renderMiniCardHtml(cardId, level) {
    var c = R.parseCard(cardId);
    if (!c) return '';
    var wild = R.isWildcard(c, level);
    var isLv = !c.isJoker && c.rank === level;
    var cls = 'gd-mini-card' + (wild ? ' is-wild' : isLv ? ' is-level' : '');
    var colCls = suitColorClass(c);
    var rankTxt = c.isJoker ? (c.jokerKind === 'r' ? '大' : '小') : R.formatRank(c.rank);
    var suitTxt = c.isJoker ? '王' : R.SUIT_SYMBOL[c.suit];
    var centerTxt = c.isJoker ? (c.jokerKind === 'r' ? '👑' : '🃏') : R.SUIT_SYMBOL[c.suit];
    var badge = wild ? '<span class="gd-mini-badge">配</span>' : '';
    return (
      '<div class="' + cls + '">' +
      badge +
      '<div class="gd-mini-idx ' + colCls + '"><span>' + rankTxt + '</span><span>' + suitTxt + '</span></div>' +
      '<div class="gd-mini-suit-big ' + colCls + '">' + centerTxt + '</div>' +
      '</div>'
    );
  }

  function renderPlayedZones() {
    if (!match.round) return;
    var lv = match.round.level;
    for (var vpos = 0; vpos < 4; vpos++) {
      var seat = vposToSeat(vpos);
      var zone = dom.played[vpos];
      if (!zone) continue;
      var disp = match.round.trickDisplays[seat];
      if (!disp) {
        zone.innerHTML = '';
        continue;
      }
      if (disp.kind === 'pass') {
        zone.innerHTML = '<div class="gd-pass-chip">不出</div>';
        continue;
      }
      var ordered = R.sortCardIdsDesc(disp.cards, lv);
      var html = '<div class="gd-played-fan">';
      for (var i = 0; i < ordered.length; i++) {
        html += renderMiniCardHtml(ordered[i], lv);
      }
      html += '</div>';
      if (disp.combo) {
        var isBomb = disp.combo.bombTier > 0;
        html += '<div class="gd-played-label' + (isBomb ? ' bomb' : '') + '">' + escapeHtml(disp.combo.label) + '</div>';
      }
      zone.innerHTML = html;
    }
  }

  function renderCenterHub() {
    if (!match.round) return;
    var tState = match.tributeState;

    if (match.phase === 'tribute_pay' && tState) {
      var needMePay = tState.pendingPay.indexOf(net.mySeat) >= 0;
      dom.turnBanner.textContent = '🎁 进贡阶段 · ' + (tState.tributeType === 'double' ? '双下双贡' : '单下进贡');
      dom.turnBanner.className = 'gd-turn-banner' + (needMePay ? ' my-turn' : '');
      dom.tributeBar.classList.remove('hidden');
      if (needMePay) {
        var selArr = getSelectedCardIds();
        var validPay = R.getValidTributeCards(getMyHand(), match.round.level);
        var okSel = selArr.length === 1 && validPay.indexOf(selArr[0]) >= 0;
        dom.tributeMsg.textContent = '🎁 请从高亮牌中选择 1 张最大非逢人配手牌进贡';
        dom.btnTributeConfirm.textContent = '确认进贡';
        dom.btnTributeConfirm.disabled = !okSel;
        dom.btnTributeConfirm.classList.remove('hidden');
      } else {
        dom.tributeMsg.textContent = '⏳ 等待进贡方选择进贡牌…';
        dom.btnTributeConfirm.classList.add('hidden');
      }
      return;
    }

    if (match.phase === 'tribute_return' && tState) {
      var needMeRet = tState.pendingReturn.indexOf(net.mySeat) >= 0;
      dom.turnBanner.textContent = '🎁 还贡阶段';
      dom.turnBanner.className = 'gd-turn-banner' + (needMeRet ? ' my-turn' : '');
      dom.tributeBar.classList.remove('hidden');
      if (needMeRet) {
        var selR = getSelectedCardIds();
        var validRet = R.getValidReturnCards(getMyHand(), match.round.level);
        var okRet = selR.length === 1 && validRet.indexOf(selR[0]) >= 0;
        dom.tributeMsg.textContent = '🎁 你已收到贡牌！请从高亮的 ≤10 非级牌中选 1 张还贡';
        dom.btnTributeConfirm.textContent = '确认还贡';
        dom.btnTributeConfirm.disabled = !okRet;
        dom.btnTributeConfirm.classList.remove('hidden');
      } else {
        dom.tributeMsg.textContent = '⏳ 等待受贡方还贡…';
        dom.btnTributeConfirm.classList.add('hidden');
      }
      return;
    }

    dom.tributeBar.classList.add('hidden');

    if (match.round.roundOver) {
      dom.turnBanner.textContent = '🏆 本局结束';
      dom.turnBanner.className = 'gd-turn-banner';
      return;
    }

    var turnSeat = match.round.turn;
    var isMyTurn = !net.isStandby && net.mySeat >= 0 && turnSeat === net.mySeat;
    var isFreeLead = !match.round.lastPlayCombo || match.round.lastPlaySeat === turnSeat;
    var leadDesc = '';
    if (!isFreeLead && match.round.lastPlaySeat >= 0) {
      var holder = seatProfiles[match.round.lastPlaySeat];
      var isMate = R.teamOf(match.round.lastPlaySeat) === R.teamOf(viewBaseSeat());
      var tag = !net.isStandby && match.round.lastPlaySeat === net.mySeat ? '我' : isMate ? '队友' : holder.nick;
      leadDesc = ' · 桌主 ' + tag + ' (' + match.round.lastPlayCombo.label + ')';
    }

    if (isMyTurn) {
      dom.turnBanner.textContent = isFreeLead ? '✨ 轮到你自由出牌！' : '👉 轮到你出牌' + leadDesc;
      dom.turnBanner.className = 'gd-turn-banner my-turn';
    } else {
      var who = seatProfiles[turnSeat] ? seatProfiles[turnSeat].nick : '对手';
      dom.turnBanner.textContent = '⏳ ' + who + ' 思考中…' + leadDesc;
      dom.turnBanner.className = 'gd-turn-banner';
    }
  }

  function getSelectedCardIds() {
    var hand = getMyHand();
    var out = [];
    for (var i = 0; i < hand.length; i++) {
      if (ui.selected[hand[i]]) out.push(hand[i]);
    }
    return out;
  }

  function getStraightFlushMoves() {
    if (!match.round || net.isStandby || net.mySeat < 0) return [];
    var hand = getMyHand();
    if (!hand || hand.length < 5) return [];
    var moves = R.findBeatingMoves(hand, null, match.round.level);
    var out = [];
    var seen = {};
    for (var i = 0; i < moves.length; i++) {
      var mv = moves[i];
      if (!mv || !mv.combo || mv.combo.type !== 'STRAIGHT_FLUSH') continue;
      var sig = mv.cards.slice().sort().join(',');
      if (!seen[sig]) {
        seen[sig] = true;
        out.push(mv);
      }
    }
    return out;
  }

  function renderActionButtons() {
    dom.btnSort.textContent = ui.sortMode === 'bomb' ? '炸弹排' : '理牌';
    dom.btnSort.classList.toggle('bomb-mode', ui.sortMode === 'bomb');
    if (dom.btnSortTop) {
      dom.btnSortTop.classList.toggle('bomb-mode', ui.sortMode === 'bomb');
      dom.btnSortTop.title =
        ui.sortMode === 'bomb' ? '当前：炸弹/同花顺置左（点击切回点数理牌）' : '当前：按点数竖列（点击切换炸弹置左理牌）';
    }

    var selIds = getSelectedCardIds();
    dom.btnClear.classList.toggle('hidden', selIds.length === 0);

    var isPlayPhase = match.phase === 'play' && match.round && !match.round.roundOver;
    var isMyTurn = !net.isStandby && net.mySeat >= 0 && isPlayPhase && match.round.turn === net.mySeat;
    var prevCombo =
      isPlayPhase && match.round.lastPlaySeat !== net.mySeat ? match.round.lastPlayCombo : null;

    if (dom.btnSf) {
      var sfs = isPlayPhase && !net.isStandby && net.mySeat >= 0 ? getStraightFlushMoves() : [];
      dom.btnSf.disabled = !isPlayPhase || net.isStandby || net.mySeat < 0 || getMyHand().length < 5;
      dom.btnSf.classList.toggle('has-sf', sfs.length > 0);
      dom.btnSf.textContent = sfs.length > 0 ? '同花顺' : '同花顺';
      dom.btnSf.title =
        sfs.length > 0
          ? '手牌含 ' + sfs.length + ' 组同花顺，点击一键选中'
          : '一键查找手牌中的同花顺';
    }

    dom.btnHint.disabled = !isMyTurn;
    dom.btnPass.disabled = !isMyTurn || !prevCombo;

    if (!isMyTurn) {
      dom.btnPlay.disabled = true;
      dom.btnPlay.textContent = match.phase === 'play' ? '等待出牌' : '选贡中';
      dom.btnPlay.classList.remove('is-bomb');
      return;
    }

    if (selIds.length === 0) {
      dom.btnPlay.disabled = true;
      dom.btnPlay.textContent = '出牌';
      dom.btnPlay.classList.remove('is-bomb');
      return;
    }

    var beating = R.resolvePlayAgainst(selIds, prevCombo, match.round.level);
    if (beating) {
      dom.btnPlay.disabled = false;
      var icon =
        beating.type === 'JOKER_BOMB'
          ? '👑 '
          : beating.type === 'STRAIGHT_FLUSH'
            ? '🌈 '
            : beating.bombTier > 0
              ? '💥 '
              : '';
      dom.btnPlay.textContent = '出牌 · ' + icon + beating.label;
      dom.btnPlay.classList.toggle('is-bomb', beating.bombTier > 0);
      return;
    }

    var anyCombo = R.classifyCombo(selIds, match.round.level);
    dom.btnPlay.disabled = true;
    dom.btnPlay.classList.remove('is-bomb');
    dom.btnPlay.textContent = anyCombo ? '打不过 · ' + anyCombo.label : '牌型不合法';
  }

  function renderHandTray() {
    var container = dom.handColumns;
    if (!match.round) {
      container.innerHTML = '';
      return;
    }

    if (net.isStandby || net.mySeat < 0) {
      var repAi = seatProfiles[net.standbyReplaceSeat];
      var repAiName = repAi && repAi.isAI ? repAi.nick : 'AI 猫';
      container.innerHTML =
        '<div class="gd-hand-empty">🎉 你已入房候补观战 · 本局结束自动接替 ' +
        escapeHtml(repAiName) +
        ' 上桌，随时可发快捷表情加油！</div>';
      return;
    }

    var hand = getMyHand();
    if (hand.length === 0) {
      container.innerHTML = '<div class="gd-hand-empty">🎉 你已出完手牌，观战队友冲刺中…</div>';
      return;
    }

    var lv = match.round.level;
    var columns = R.groupHandForDisplay(hand, lv, ui.sortMode);

    // Determine tribute eligibility highlight when user must pick a tribute/return card
    var tributeEligibleMap = null;
    if (match.phase === 'tribute_pay' && match.tributeState && match.tributeState.pendingPay.indexOf(net.mySeat) >= 0) {
      tributeEligibleMap = {};
      var vp = R.getValidTributeCards(hand, lv);
      for (var vi = 0; vi < vp.length; vi++) tributeEligibleMap[vp[vi]] = true;
    } else if (match.phase === 'tribute_return' && match.tributeState && match.tributeState.pendingReturn.indexOf(net.mySeat) >= 0) {
      tributeEligibleMap = {};
      var vr = R.getValidReturnCards(hand, lv);
      for (var vj = 0; vj < vr.length; vj++) tributeEligibleMap[vr[vj]] = true;
    }

    // Dynamic responsive sizing so all columns & vertical stacks NEVER clip or scroll
    var isShortVp = (window.innerHeight || 700) <= 480;
    var trayRect = dom.handTray.getBoundingClientRect();
    var availW = Math.max(320, (trayRect.width || 940) - (isShortVp ? 14 : 22));
    var availH = Math.max(
      isShortVp ? 92 : 148,
      (trayRect.height || (isShortVp ? 108 : 196)) - (isShortVp ? 8 : 14),
    );
    var colCount = columns.length;
    var gap = isShortVp
      ? (colCount >= 13 ? 2 : 3)
      : (colCount >= 14 ? 3 : colCount >= 12 ? 4 : 5);
    var cardW = Math.floor((availW - (colCount - 1) * gap) / colCount);
    cardW = Math.max(isShortVp ? 36 : 42, Math.min(isShortVp ? 48 : 58, cardW));
    var cardH = isShortVp
      ? (availH < 118 ? 44 : 48)
      : (availH < 170 ? 64 : 74);

    container.style.setProperty('--card-w', cardW + 'px');
    container.style.setProperty('--card-h', cardH + 'px');
    container.style.gap = gap + 'px';

    var frag = document.createDocumentFragment();

    for (var ci = 0; ci < columns.length; ci++) {
      var col = columns[ci];
      var colEl = document.createElement('div');
      colEl.className = 'gd-col';

      var badgeHeight = 0;
      if (col.comboBadge) {
        var badgeBtn = document.createElement('button');
        badgeBtn.type = 'button';
        badgeBtn.className =
          'gd-col-badge' + (col.isBombCol ? ' bomb' : col.isWildCol ? ' wild' : '');
        badgeBtn.textContent = col.comboBadge;
        badgeBtn.title = '点击整列全选/取消';
        badgeBtn.dataset.colIndex = String(ci);
        (function (colCards) {
          badgeBtn.addEventListener('click', function () {
            toggleColumnSelection(colCards);
          });
        })(col.cards);
        colEl.appendChild(badgeBtn);
        badgeHeight = isShortVp ? 14 : 22;
      }

      // Vertical stack step calculation guarantees even 8-card bomb fits inside tray height
      var n = col.cards.length;
      var liftHeadroom = isShortVp ? 6 : 14;
      var maxStackH = Math.max(cardH, availH - badgeHeight - liftHeadroom);
      var maxStep = isShortVp ? 16 : 24;
      var minStep = isShortVp ? 10 : 11;
      var step = n <= 1 ? 0 : Math.min(maxStep, Math.floor((maxStackH - cardH) / (n - 1)));
      if (n > 1 && step < minStep) step = minStep;
      var stackH = cardH + (n - 1) * step;

      var stackEl = document.createElement('div');
      stackEl.className = 'gd-col-stack';
      stackEl.style.height = stackH + 'px';

      for (var k = 0; k < n; k++) {
        var cardId = col.cards[k];
        var c = R.parseCard(cardId);
        var isWild = R.isWildcard(c, lv);
        var isLv = !c.isJoker && c.rank === lv;
        var isSel = Boolean(ui.selected[cardId]);

        var cardEl = document.createElement('div');
        var cls = 'gd-card';
        if (isWild) cls += ' is-wild';
        else if (isLv) cls += ' is-level';
        if (isSel) cls += ' is-selected';

        if (tributeEligibleMap) {
          if (tributeEligibleMap[cardId]) cls += ' is-tribute-eligible';
          else cls += ' is-dimmed';
        }

        cardEl.className = cls;
        cardEl.style.top = k * step + 'px';
        cardEl.style.zIndex = String(k + 1);
        cardEl.dataset.cardId = cardId;

        var colCls = suitColorClass(c);
        var cornerHtml = '';
        if (c.isJoker) {
          cornerHtml = '<span class="gd-card-corner joker ' + colCls + '">' + (c.jokerKind === 'r' ? '大王' : '小王') + '</span>';
        } else {
          cornerHtml =
            '<span class="gd-card-corner ' + colCls + '">' +
            '<span>' + R.formatRank(c.rank) + '</span>' +
            '<span class="gd-card-suit-sm">' + R.SUIT_SYMBOL[c.suit] + '</span>' +
            '</span>';
        }

        var gemHtml = '';
        if (isWild) {
          gemHtml = '<span class="gd-card-gem wild">配</span>';
        } else if (isLv) {
          gemHtml = '<span class="gd-card-gem level">级</span>';
        }

        var centerHtml = '';
        var footHtml = '';
        if (k === n - 1) {
          if (c.isJoker) {
            centerHtml = '<div class="gd-card-center joker ' + colCls + '">' + (c.jokerKind === 'r' ? '👑' : '🃏') + '</div>';
          } else {
            centerHtml = '<div class="gd-card-center ' + colCls + '">' + R.SUIT_SYMBOL[c.suit] + '</div>';
            footHtml = '<span class="gd-card-foot-idx ' + colCls + '">' + R.formatRank(c.rank) + '</span>';
          }
        }

        cardEl.innerHTML = '<div class="gd-card-head">' + cornerHtml + gemHtml + '</div>' + centerHtml + footHtml;
        stackEl.appendChild(cardEl);
      }

      colEl.appendChild(stackEl);
      frag.appendChild(colEl);
    }

    container.innerHTML = '';
    container.appendChild(frag);
  }

  function renderSettlementCoinBox(showBox) {
    if (!dom.settleCoinBox || !dom.settleCoinDelta) return;
    if (showBox === false) {
      dom.settleCoinBox.classList.add('hidden');
      return;
    }
    dom.settleCoinBox.classList.remove('hidden');
    var reason = ui.lastSettleCoinReason || '';
    var bal = getCatCoins();
    var balStr = formatNumberCommas(bal);
    dom.settleCoinBox.classList.remove('is-win', 'is-lose', 'is-neutral', 'is-warn');

    if (reason === 'AI_PRACTICE') {
      dom.settleCoinDelta.textContent = '🤖 AI 练牌局 · 不计猫猫币（联机对战赢取 🪙）';
      dom.settleCoinBox.classList.add('is-neutral');
    } else if (reason === 'PENDING') {
      dom.settleCoinDelta.textContent = '🪙 正在结算本局猫猫币…';
      dom.settleCoinBox.classList.add('is-neutral');
    } else if (reason === 'COOLDOWN' || reason === 'ROOM_COOLDOWN') {
      dom.settleCoinDelta.textContent = '⏱️ 结算间隔过短，本局不计猫猫币 · 余额 ' + balStr;
      dom.settleCoinBox.classList.add('is-warn');
    } else if (reason === 'DAILY_CAP') {
      dom.settleCoinDelta.textContent = '🌟 今日净赢已达 15,000 上限 · 余额 ' + balStr;
      dom.settleCoinBox.classList.add('is-warn');
    } else if (reason === 'SAME_IP_CAP') {
      dom.settleCoinDelta.textContent = '🏠 同网络今日赢币次数已达上限 · 余额 ' + balStr;
      dom.settleCoinBox.classList.add('is-warn');
    } else if (reason === 'ERROR') {
      dom.settleCoinDelta.textContent = ui.lastSettleCoinError || '本局未计入猫猫币';
      dom.settleCoinBox.classList.add('is-warn');
    } else {
      var delta = Math.round(Number(ui.lastSettleCoinDelta) || 0);
      var sign = delta >= 0 ? '+' : '-';
      dom.settleCoinDelta.textContent =
        '🪙 ' + sign + formatNumberCommas(Math.abs(delta)) + ' 猫猫币 · 余额 ' + balStr;
      dom.settleCoinBox.classList.add(delta >= 0 ? 'is-win' : 'is-lose');
    }

    if (dom.settleReliefBtn) {
      dom.settleReliefBtn.classList.toggle('hidden', !canClaimRelief());
      dom.settleReliefBtn.disabled = Boolean(ui.reliefClaiming);
    }
  }

  function renderSettlementModal(finishOrder, outcome, myTeam, showCoins) {
    var myWin = outcome.winnerTeam === myTeam;
    var winTeamName = myWin ? '我方' : '对方';
    dom.settleBadge.textContent = outcome.matchWinnerTeam >= 0 ? '🏆 冠军诞生 · ' + winTeamName : winTeamName + '获胜';
    dom.settleBadge.className = 'gd-settle-badge' + (myWin ? '' : ' blue');

    if (outcome.matchWinnerTeam >= 0) {
      dom.settleTitle.textContent = myWin ? '🏆 成功过A夺冠！' : '对方成功过A夺冠，下季再战！';
      dom.settleSub.textContent = '本局 ' + outcome.winTitle + ' · 捧起四猫冠军杯！';
      dom.btnNextRound.textContent = '开启新赛季 (打2)';
    } else if (outcome.aceDemoted && outcome.aceDemotedTeam === outcome.winnerTeam) {
      dom.settleTitle.textContent = '💥 连续3次打A不过 · 退回打2';
      dom.settleSub.textContent = winTeamName + '打A末游拖累满3次：打 A → 退回打 2';
      dom.btnNextRound.textContent = '继续下一局 (打 ' + R.formatRank(outcome.nextRoundLevel) + ')';
    } else if (outcome.aceStalled) {
      var failCnt = outcome.nextAceFails ? outcome.nextAceFails[outcome.winnerTeam] : 1;
      dom.settleTitle.textContent = '⚠️ 队友末游未过A · 续打A (' + failCnt + '/3)';
      dom.settleSub.textContent = winTeamName + '须队友非末游方可过A（连续3次不过将退回打2）';
      dom.btnNextRound.textContent = '继续下一局 (续打 A)';
    } else {
      dom.settleTitle.textContent = (myWin ? '🎉 ' : '🐾 ') + outcome.winTitle;
      var subText =
        outcome.prevWinLevel >= 14
          ? winTeamName + '夺得庄权 · 下局继续打 A'
          : winTeamName +
            '升级：打 ' +
            R.formatRank(outcome.prevWinLevel) +
            ' → 打 ' +
            R.formatRank(outcome.nextWinLevel);
      if (outcome.aceDemoted && outcome.aceDemotedTeam >= 0 && outcome.aceDemotedTeam !== outcome.winnerTeam) {
        var demotedName = outcome.aceDemotedTeam === myTeam ? '我方' : '对方';
        subText += ' · 💥 ' + demotedName + '连续3次打A不过退回打2';
      } else if (
        outcome.prevDealerTeam !== outcome.winnerTeam &&
        outcome.nextAceFails &&
        outcome.nextAceFails[outcome.prevDealerTeam] > 0
      ) {
        var failedDealerName = outcome.prevDealerTeam === myTeam ? '我方' : '对方';
        subText += '（' + failedDealerName + '打A未过 ' + outcome.nextAceFails[outcome.prevDealerTeam] + '/3）';
      }
      dom.settleSub.textContent = subText;
      dom.btnNextRound.textContent = '继续下一局 (打 ' + R.formatRank(outcome.nextRoundLevel) + ')';
    }

    var rankIcons = ['🥇 头游', '🥈 二游', '🥉 三游', '4️⃣ 末游'];
    var rowsHtml = '';
    for (var i = 0; i < finishOrder.length; i++) {
      var s = finishOrder[i];
      var p = seatProfiles[s];
      var tm = R.teamOf(s);
      var isAllyRow = tm === myTeam;
      rowsHtml +=
        '<div class="gd-settle-row">' +
        '<span class="gd-settle-rank-tag">' + rankIcons[i] + '</span>' +
        '<span class="gd-settle-name">' + escapeHtml(p.nick) + '</span>' +
        '<span class="gd-seat-tag ' + (isAllyRow ? 'team-red' : 'team-blue') + '">' + (isAllyRow ? '我方' : '对方') + '</span>' +
        '</div>';
    }
    dom.settleRanks.innerHTML = rowsHtml;

    if (!match.tributeEnabled || outcome.tributeType === 'none') {
      dom.settleTributeNote.textContent = '下局规则：免进贡，由头游 ' + seatProfiles[finishOrder[0]].nick + ' 直接先出';
    } else if (outcome.tributeType === 'double') {
      dom.settleTributeNote.textContent = '下局规则：双下双进贡（同大按逆时针头游下家先出；双大王可抗贡）';
    } else {
      dom.settleTributeNote.textContent = '下局规则：单下末游进贡给头游（若末游持双大王则抗贡成功）';
    }

    renderSettlementCoinBox(showCoins !== false);
    if (dom.btnNextRound) {
      if (ui.nrReqResetTimer) {
        clearTimeout(ui.nrReqResetTimer);
        ui.nrReqResetTimer = null;
      }
      var nextBaseLabel = dom.btnNextRound.textContent || '继续下一局';
      dom.btnNextRound.dataset.baseLabel = nextBaseLabel;
      var remNr = (net.live && !net.isHost) ? Math.max(0, (ui.nrReqCooldownUntil || 0) - Date.now()) : 0;
      dom.btnNextRound.disabled = remNr > 0;
      if (remNr > 0) {
        dom.btnNextRound.textContent = '⏳ 已催房主发牌…';
        ui.nrReqResetTimer = setTimeout(function () {
          ui.nrReqResetTimer = null;
          if (dom.btnNextRound && net.live && !net.isHost && match.phase === 'settlement') {
            dom.btnNextRound.disabled = false;
            dom.btnNextRound.textContent = dom.btnNextRound.dataset.baseLabel || '继续下一局';
          }
        }, remNr);
      }
    }
    dom.settlementModal.classList.remove('hidden');
  }

  // =========================================================================
  // CAT COINS WALLET, CONDITIONAL RELIEF (< 1000) & GLOBAL LEADERBOARD
  // =========================================================================

  var VALID_PLAYER_ID_RE = /^[A-Za-z0-9_-]{6,64}$/;

  function getCatCoins() {
    var val = Number(stats.catCoins);
    if (!Number.isFinite(val)) return INITIAL_CAT_COINS;
    return Math.max(0, Math.round(val));
  }

  function setCatCoins(nextCoins) {
    if (typeof nextCoins !== 'number' || !Number.isFinite(nextCoins)) return;
    stats.catCoins = Math.max(0, Math.round(nextCoins));
    renderWalletUI();
  }

  function canClaimRelief() {
    return getCatCoins() < RELIEF_THRESHOLD;
  }

  function renderWalletUI() {
    var bal = getCatCoins();
    var showRelief = bal < RELIEF_THRESHOLD;
    if (dom.coinVal) {
      dom.coinVal.textContent = formatNumberCommas(bal);
    }
    if (dom.coinPill) {
      dom.coinPill.classList.toggle('is-low', showRelief);
      dom.coinPill.title = showRelief
        ? '当前猫猫币余额 ' + formatNumberCommas(bal) + '（低于 1,000 可领取 1,000 救济金）'
        : '全服通用猫猫币余额 ' + formatNumberCommas(bal) + '（点击查看猫猫币排行榜）';
    }
    if (dom.btnRelief) {
      dom.btnRelief.classList.toggle('hidden', !showRelief);
      dom.btnRelief.disabled = Boolean(ui.reliefClaiming);
    }
    if (dom.topbar) {
      dom.topbar.classList.toggle('has-relief', showRelief);
    }
    if (dom.settleReliefBtn) {
      dom.settleReliefBtn.classList.toggle('hidden', !showRelief);
      dom.settleReliefBtn.disabled = Boolean(ui.reliefClaiming);
    }
    if (dom.lbReliefBtn) {
      dom.lbReliefBtn.classList.toggle('hidden', !showRelief);
      dom.lbReliefBtn.disabled = Boolean(ui.reliefClaiming);
    }
    if (dom.settlementModal && !dom.settlementModal.classList.contains('hidden')) {
      renderSettlementCoinBox(!net.isStandby && net.mySeat >= 0);
    }
  }

  function extractCoinsFromPayload(res) {
    if (!res || typeof res !== 'object') return null;
    var p = res.data && typeof res.data === 'object' ? res.data : res;
    var w = p.wallet && typeof p.wallet === 'object' ? p.wallet : null;
    var me = p.my_rank || p.myRank || p.entry || p.me || null;
    var candidates = [
      p.coins,
      p.cat_coins,
      p.catCoins,
      p.balance,
      w && w.coins,
      w && w.cat_coins,
      w && w.balance,
      me && me.coins,
      me && me.cat_coins,
      me && me.balance,
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (typeof candidates[i] === 'number' && Number.isFinite(candidates[i])) {
        return Math.max(0, Math.round(candidates[i]));
      }
    }
    return null;
  }

  function extractDeltaCoinsFromPayload(res) {
    if (!res || typeof res !== 'object') return null;
    var p = res.data && typeof res.data === 'object' ? res.data : res;
    var candidates = [p.delta_coins, p.deltaCoins, p.coin_delta, p.coinDelta, p.delta, p.delta_rank];
    for (var i = 0; i < candidates.length; i++) {
      if (typeof candidates[i] === 'number' && Number.isFinite(candidates[i])) {
        return Math.round(candidates[i]);
      }
    }
    return null;
  }

  function extractCoinReasonFromPayload(res) {
    if (!res || typeof res !== 'object') return '';
    var p = res.data && typeof res.data === 'object' ? res.data : res;
    var raw = res.coin_reason || p.coin_reason || '';
    return typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  }

  function extractErrorFromPayload(res) {
    if (!res || typeof res !== 'object') return '';
    var p = res.data && typeof res.data === 'object' ? res.data : res;
    var raw = res.error || p.error || res.message || p.message || '';
    return typeof raw === 'string' ? raw.trim() : '';
  }

  function syncWalletOnBoot() {
    renderWalletUI();
    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.wallet !== 'function') {
      return Promise.resolve(getCatCoins());
    }
    var myPid = getLeaderboardPlayerId();
    return Promise.resolve(SDK.leaderboard.wallet(myPid))
      .then(function (res) {
        if (!res || res.ok === false || res.offline === true) return getCatCoins();
        var liveCoins = extractCoinsFromPayload(res);
        if (liveCoins !== null) {
          setCatCoins(liveCoins);
          saveStats();
        }
        return getCatCoins();
      })
      .catch(function () {
        return getCatCoins();
      });
  }

  function finishReliefClaim(nextBalance) {
    setCatCoins(nextBalance);
    saveStats();
    playSfx('tribute');
    triggerPetReaction('happy', 2600);
    showToast('🪙 已领取 1,000 猫猫救济金！', 2800);
    if (dom.lbModal && !dom.lbModal.classList.contains('hidden')) {
      loadLeaderboard(ui.lbBoard, ui.lbScope);
    }
  }

  function handleClaimRelief() {
    if (ui.reliefClaiming) return;
    if (!canClaimRelief()) {
      renderWalletUI();
      return;
    }

    var curCoins = getCatCoins();
    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.claimRelief !== 'function') {
      finishReliefClaim(curCoins + RELIEF_AMOUNT);
      return;
    }

    ui.reliefClaiming = true;
    renderWalletUI();

    var myPid = getLeaderboardPlayerId();
    var myNick = String(selfProfile.nick || '小黑猫').trim().slice(0, 24) || '小黑猫';
    var myBreed = String(selfProfile.breed || 'black').trim().slice(0, 32) || 'black';

    Promise.resolve(
      SDK.leaderboard.claimRelief({
        player_id: myPid,
        player_name: myNick,
        breed: myBreed,
      }),
    )
      .then(function (res) {
        ui.reliefClaiming = false;
        if (res && res.ok === true) {
          var liveCoins = extractCoinsFromPayload(res);
          finishReliefClaim(liveCoins !== null ? liveCoins : curCoins + RELIEF_AMOUNT);
          return;
        }
        if (!res || res.offline === true) {
          if (getCatCoins() < RELIEF_THRESHOLD) {
            finishReliefClaim(getCatCoins() + RELIEF_AMOUNT);
            return;
          }
          renderWalletUI();
          return;
        }
        var syncedCoins = extractCoinsFromPayload(res);
        if (syncedCoins !== null) {
          setCatCoins(syncedCoins);
          saveStats();
        } else {
          renderWalletUI();
        }
        if (res && (res.error || res.message)) {
          showToast('🐾 ' + String(res.error || res.message), 2400);
        }
      })
      .catch(function () {
        ui.reliefClaiming = false;
        if (getCatCoins() < RELIEF_THRESHOLD) {
          finishReliefClaim(getCatCoins() + RELIEF_AMOUNT);
        } else {
          renderWalletUI();
        }
      });
  }

  function generateRandomHex(len) {
    var out = '';
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      var bytes = new Uint8Array(Math.ceil(len / 2));
      window.crypto.getRandomValues(bytes);
      for (var i = 0; i < bytes.length; i++) {
        out += ('0' + bytes[i].toString(16)).slice(-2);
      }
      return out.slice(0, len);
    }
    var chars = '0123456789abcdef';
    for (var j = 0; j < len; j++) {
      out += chars[Math.floor(Math.random() * 16)];
    }
    return out;
  }

  function getLeaderboardPlayerId() {
    var roomUid = net.room && net.room.self && typeof net.room.self.uid === 'string'
      ? net.room.self.uid.trim()
      : '';
    if (VALID_PLAYER_ID_RE.test(roomUid)) {
      return roomUid;
    }
    if (typeof stats.playerId === 'string' && VALID_PLAYER_ID_RE.test(stats.playerId)) {
      return stats.playerId;
    }
    stats.playerId = 'gd_' + generateRandomHex(16);
    saveStats();
    return stats.playerId;
  }

  function isRealOnlineRound() {
    if (!net.live || !net.room || net.room.loopback) return false;
    var humanCnt = 0;
    for (var s = 0; s < 4; s++) {
      if (seatProfiles[s] && (seatProfiles[s].isHuman || seatProfiles[s].wasHuman)) {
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
    var rNo = Math.max(1, Math.floor(Number(match.roundNo) || 1));
    var sNo = Math.max(1, Math.floor(Number(match.seasonNo) || 1));
    return sNo > 1 ? cleanRid + ':s' + sNo + 'r' + rNo : cleanRid + ':r' + rNo;
  }

  function computeGuandanScoreDelta(outcome, myTeam, iWon, isRealOnline) {
    var delta = 0;
    if (iWon) {
      if (outcome.winType === 'double') delta = 45;
      else if (outcome.winType === 'single') delta = 30;
      else if (outcome.aceDemoted && outcome.aceDemotedTeam === myTeam) delta = 0;
      else if (outcome.aceStalled) delta = 10;
      else delta = 18;
      if (outcome.matchWinnerTeam === myTeam) delta += 35;
      if (isRealOnline) delta += 10;
    } else {
      if (outcome.winType === 'double') delta = -28;
      else if (outcome.winType === 'single') delta = -18;
      else delta = -10;
      if (outcome.aceDemoted && outcome.aceDemotedTeam === myTeam) delta -= 12;
    }
    return Math.max(-60, Math.min(120, Math.round(delta)));
  }

  function computeGuandanCoinDelta(outcome, myTeam, iWon, isRealOnline) {
    if (!isRealOnline) return 0;
    var isDouble = outcome.winType === 'double';
    var passedAce = outcome.matchWinnerTeam === myTeam;
    if (iWon) {
      return Math.min(1200, 360 + (isDouble ? 260 : 0) + (passedAce ? 450 : 0));
    }
    return -(isDouble ? 360 : 200);
  }

  function formatNumberCommas(n) {
    var num = Math.round(Number(n) || 0);
    var neg = num < 0;
    var absStr = String(Math.abs(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return neg ? '-' + absStr : absStr;
  }

  function formatWinRate(wins, games, rawRate) {
    if (typeof rawRate === 'number' && Number.isFinite(rawRate)) {
      var pct = rawRate > 0 && rawRate <= 1 ? Math.round(rawRate * 100) : Math.round(rawRate);
      return Math.max(0, Math.min(100, pct)) + '%';
    }
    if (!games || games <= 0) return '0%';
    return Math.round((Math.max(0, wins) / games) * 100) + '%';
  }

  function formatBestMetric(entry, isGlobalBoard) {
    if (!entry) return '—';
    var bm = entry.best_metric !== undefined ? entry.best_metric : entry.bestMetric;
    if (typeof bm === 'string' && bm.trim()) return bm.trim();
    var obj = bm && typeof bm === 'object' ? bm : entry.highlight && typeof entry.highlight === 'object' ? entry.highlight : null;
    if (obj) {
      var parts = [];
      var pa = Number(obj.passed_ace || obj.passedAce || obj.cups || 0);
      var dd = Number(obj.double_down || obj.doubleDown || obj.double_downs || 0);
      var lv = Number(obj.level_reached || obj.levelReached || 0);
      if (pa > 0) parts.push('过A×' + pa);
      if (dd > 0) parts.push('双下×' + dd);
      if (parts.length === 0 && lv >= 2) parts.push('最高打' + R.formatRank(Math.min(14, lv)));
      if (parts.length > 0) return parts.join(' · ');
    }
    var paTop = Number(entry.passed_ace || entry.cups || entry.extra_a || 0);
    var ddTop = Number(entry.double_down || entry.double_downs || entry.extra_b || 0);
    if (!isGlobalBoard && (paTop > 0 || ddTop > 0)) {
      var p2 = [];
      if (paTop > 0) p2.push('过A×' + paTop);
      if (ddTop > 0) p2.push('双下×' + ddTop);
      return p2.join(' · ');
    }
    if (isGlobalBoard) {
      var gParts = [];
      if (entry.best_streak > 0) gParts.push('🔥' + entry.best_streak + '连胜');
      if (paTop > 0) gParts.push('过A×' + paTop);
      else if (ddTop > 0) gParts.push('双下×' + ddTop);
      if (gParts.length > 0) return gParts.join(' · ');
      if (typeof entry.net_coins === 'number' && Number.isFinite(entry.net_coins) && entry.net_coins !== 0) {
        return (entry.net_coins > 0 ? '+' : '') + formatNumberCommas(entry.net_coins) + ' 净盈';
      }
      return entry.games > 0 ? entry.wins + '胜/' + entry.games + '局' : '新晋猫手';
    }
    if (typeof bm === 'number' && Number.isFinite(bm) && bm > 0) {
      return '🏆×' + Math.round(bm);
    }
    if (entry.best_streak > 0) return '🔥 ' + entry.best_streak + '连胜';
    return '—';
  }

  function normalizeLeaderboardEntry(raw, idx, myPlayerId) {
    if (!raw || typeof raw !== 'object') return null;
    var pid = String(raw.player_id || raw.playerId || '');
    var isSelf = Boolean(raw.is_self || raw.isSelf || (myPlayerId && pid && pid === myPlayerId));
    var wins = Math.max(0, Math.floor(Number(raw.wins) || 0));
    var games = Math.max(wins, Math.floor(Number(raw.games || raw.total_games || raw.matches) || 0));
    if (games === 0 && typeof raw.losses === 'number') {
      games = wins + Math.max(0, Math.floor(raw.losses));
    }
    var onlineWins = Math.max(0, Math.floor(Number(raw.online_wins || raw.onlineWins) || 0));
    var onlineGames = Math.max(
      onlineWins,
      Math.floor(Number(raw.online_games || raw.onlineGames || raw.online_matches || raw.onlineMatches) || 0),
    );
    var rawCoins =
      raw.coins !== undefined && raw.coins !== null
        ? raw.coins
        : raw.cat_coins !== undefined && raw.cat_coins !== null
          ? raw.cat_coins
          : raw.catCoins !== undefined && raw.catCoins !== null
            ? raw.catCoins
            : raw.rank_score !== undefined
              ? raw.rank_score
              : raw.rankScore !== undefined
                ? raw.rankScore
                : raw.score;
    var rawName = String(raw.player_name || raw.playerName || raw.nick || raw.name || '').trim();
    var displayName = rawName || (isSelf ? String(selfProfile.nick || '小黑猫').trim() : '匿名猫猫');
    return {
      rank: Number(raw.rank) > 0 ? Math.floor(Number(raw.rank)) : Number(raw.global_rank) > 0 ? Math.floor(Number(raw.global_rank)) : idx >= 0 ? idx + 1 : 0,
      player_id: pid,
      player_name: displayName.slice(0, 24),
      breed: String(raw.breed || (isSelf ? selfProfile.breed : 'black') || 'black'),
      coins: Math.max(0, Math.round(Number(rawCoins) || 0)),
      net_coins: typeof raw.net_coins === 'number' && Number.isFinite(raw.net_coins) ? Math.round(raw.net_coins) : null,
      rank_score: Math.round(Number(raw.rank_score !== undefined ? raw.rank_score : raw.rankScore !== undefined ? raw.rankScore : rawCoins) || 0),
      wins: wins,
      games: games,
      online_wins: onlineWins,
      online_games: onlineGames,
      win_rate: typeof raw.win_rate === 'number' ? raw.win_rate : typeof raw.winRate === 'number' ? raw.winRate : null,
      best_streak: Math.max(0, Math.floor(Number(raw.best_streak !== undefined ? raw.best_streak : raw.bestStreak !== undefined ? raw.bestStreak : raw.max_streak) || 0)),
      best_metric: raw.best_metric !== undefined ? raw.best_metric : raw.bestMetric !== undefined ? raw.bestMetric : raw.highlight,
      passed_ace: raw.passed_ace,
      double_down: raw.double_down,
      extra_a: raw.extra_a,
      extra_b: raw.extra_b,
      is_self: isSelf,
    };
  }

  function buildLocalLeaderboardEntry(scope) {
    var isOnlineScope = scope === 'online';
    var wins = isOnlineScope ? stats.onlineWins : stats.wins;
    var games = isOnlineScope ? stats.onlineGames : stats.wins + stats.losses;
    return {
      rank: 0,
      player_id: getLeaderboardPlayerId(),
      player_name: String(selfProfile.nick || '小黑猫').slice(0, 24),
      breed: String(selfProfile.breed || 'black'),
      coins: getCatCoins(),
      rank_score: Math.round(Number(stats.rankScore) || 1000),
      wins: wins,
      games: games,
      win_rate: games > 0 ? Math.round((wins / games) * 100) : 0,
      best_streak: Math.max(0, Math.floor(Number(stats.bestStreak) || 0)),
      best_metric: {
        passed_ace: stats.cups || 0,
        double_down: stats.doubleDowns || 0,
        level_reached: stats.bestLevel || 2,
      },
      is_self: true,
    };
  }

  function renderLeaderboardRowHtml(item, isGlobalBoard) {
    var medalHtml =
      item.rank === 1
        ? '<span class="gd-lb-rank">🥇</span>'
        : item.rank === 2
          ? '<span class="gd-lb-rank">🥈</span>'
          : item.rank === 3
            ? '<span class="gd-lb-rank">🥉</span>'
            : '<span class="gd-lb-rank"><span class="gd-lb-rank-num">#' + item.rank + '</span></span>';
    var rankCls = item.rank <= 3 ? ' rank-' + item.rank : '';
    var selfCls = item.is_self ? ' is-self' : '';
    var meTag = item.is_self ? '<span class="gd-lb-me-tag">我</span>' : '';
    var coinVal = item.coins !== undefined && item.coins !== null ? item.coins : item.rank_score;
    var dispGames = ui.lbScope === 'online' && item.online_games > 0 ? item.online_games : item.games;
    var dispWins = ui.lbScope === 'online' && item.online_games > 0 ? item.online_wins : item.wins;
    var wrStr = formatWinRate(dispWins, dispGames, item.win_rate);
    var metricTxt = formatBestMetric(item, isGlobalBoard);

    return (
      '<div class="gd-lb-row' + rankCls + selfCls + '">' +
      medalHtml +
      '<div class="gd-lb-player">' +
      '<span class="gd-lb-mini-avatar">' + buildCatAvatarSvg(item.breed, true) + '</span>' +
      '<span class="gd-lb-name">' + escapeHtml(item.player_name) + '</span>' +
      meTag +
      '</div>' +
      '<div class="gd-lb-score">🪙 ' + formatNumberCommas(coinVal) + '</div>' +
      '<div class="gd-lb-wr"><span class="gd-lb-wr-pct">' + wrStr + '</span> · ' + dispGames + '局</div>' +
      '<div class="gd-lb-metric"><span class="gd-lb-metric-pill" title="' + escapeHtml(metricTxt) + '">' + escapeHtml(metricTxt) + '</span></div>' +
      '</div>'
    );
  }

  function renderLeaderboardMyBar(myItem, isOnlineLive, totalPlayers) {
    if (!dom.lbMyBar || !dom.lbMyContent) return;
    var isGlobalBoard = ui.lbBoard === 'global';
    dom.lbMyBar.classList.toggle('is-offline', !isOnlineLive);
    var labelEl = dom.lbMyBar.querySelector('.gd-lb-my-label');
    if (labelEl) {
      var boardName = isGlobalBoard ? '全服猫猫币排名' : '四猫掼蛋排名';
      if (isOnlineLive) {
        labelEl.textContent =
          totalPlayers > 0
            ? '我的' + boardName + '（共 ' + formatNumberCommas(totalPlayers) + ' 位猫猫牌手）'
            : '我的' + boardName;
      } else {
        labelEl.textContent = '我的本地战绩（离线模式 · 联网后自动同步全服榜）';
      }
    }

    if (dom.lbReliefBtn) {
      dom.lbReliefBtn.classList.toggle('hidden', !canClaimRelief());
      dom.lbReliefBtn.disabled = Boolean(ui.reliefClaiming);
    }

    var rankBadge = isOnlineLive
      ? myItem.rank > 0
        ? '第 #' + myItem.rank + ' 名'
        : '暂未上榜'
      : '本地记录';
    var myCoins = isOnlineLive && typeof myItem.coins === 'number' ? myItem.coins : getCatCoins();
    var myDispGames = ui.lbScope === 'online' && myItem.online_games > 0 ? myItem.online_games : myItem.games;
    var myDispWins = ui.lbScope === 'online' && myItem.online_games > 0 ? myItem.online_wins : myItem.wins;
    var wrStr = formatWinRate(myDispWins, myDispGames, myItem.win_rate);
    var metricTxt = formatBestMetric(myItem, isGlobalBoard);

    dom.lbMyContent.innerHTML =
      '<span class="gd-lb-my-rank">' + escapeHtml(rankBadge) + '</span>' +
      '<div class="gd-lb-player">' +
      '<span class="gd-lb-mini-avatar">' + buildCatAvatarSvg(myItem.breed, true) + '</span>' +
      '<span class="gd-lb-name">' + escapeHtml(myItem.player_name) + '</span>' +
      '<span class="gd-lb-me-tag">我</span>' +
      '</div>' +
      '<div class="gd-lb-score">🪙 ' + formatNumberCommas(myCoins) + '</div>' +
      '<div class="gd-lb-wr"><span class="gd-lb-wr-pct">' + wrStr + '</span> · ' + myDispGames + '局</div>' +
      '<div class="gd-lb-metric"><span class="gd-lb-metric-pill" title="' + escapeHtml(metricTxt) + '">' + escapeHtml(metricTxt) + '</span></div>';
  }

  function renderLeaderboardTabs() {
    var isGlobal = ui.lbBoard === 'global';
    if (dom.lbTitle) {
      dom.lbTitle.textContent = isGlobal ? '🏆 全服猫猫币总榜' : '🏆 四猫掼蛋风云榜';
    }
    if (dom.lbColMetric) {
      dom.lbColMetric.textContent = isGlobal ? '🔥 连胜 / 亮点' : '🏆 过A/双下';
    }
    if (dom.lbBoardGlobal) {
      dom.lbBoardGlobal.classList.toggle('active', isGlobal);
      dom.lbBoardGlobal.setAttribute('aria-selected', isGlobal ? 'true' : 'false');
    }
    if (dom.lbBoardGame) {
      dom.lbBoardGame.classList.toggle('active', !isGlobal);
      dom.lbBoardGame.setAttribute('aria-selected', !isGlobal ? 'true' : 'false');
    }
    if (dom.lbTabAll) {
      var isAll = ui.lbScope === 'all';
      dom.lbTabAll.classList.toggle('active', isAll);
      dom.lbTabAll.setAttribute('aria-selected', isAll ? 'true' : 'false');
    }
    if (dom.lbTabOnline) {
      var isOn = ui.lbScope === 'online';
      dom.lbTabOnline.classList.toggle('active', isOn);
      dom.lbTabOnline.setAttribute('aria-selected', isOn ? 'true' : 'false');
    }
    if (dom.lbModal) {
      var lbCard = dom.lbModal.querySelector('.gd-modal-card.leaderboard');
      if (lbCard) {
        var ruleHint = document.getElementById('gd-lb-rule-hint');
        if (!ruleHint) {
          ruleHint = document.createElement('div');
          ruleHint.id = 'gd-lb-rule-hint';
          ruleHint.className = 'gd-lb-rule-hint';
          var controlsEl = lbCard.querySelector('.gd-lb-controls');
          if (controlsEl) {
            lbCard.insertBefore(ruleHint, controlsEl);
          }
        }
        ruleHint.textContent = '🪙 联机对战结算猫猫币 · AI 练牌不计币 · 跌破 1,000 可领救济金';
      }
    }
  }

  function renderLeaderboardOfflineFallback(scope, reasonText) {
    var localEntry = buildLocalLeaderboardEntry(scope);
    if (dom.lbSourcePill) {
      dom.lbSourcePill.textContent = '🐾 离线本地';
      dom.lbSourcePill.className = 'gd-lb-source-pill offline';
    }
    if (dom.lbList) {
      dom.lbList.innerHTML =
        '<div class="gd-lb-empty">' +
        '<div>🍮 ' + escapeHtml(reasonText || '暂未连接到全服排行榜') + '</div>' +
        '<div class="gd-lb-empty-sub">当前展示本地猫猫币与战绩记录，联网打开牌桌后会自动同步全服排行！</div>' +
        '</div>';
    }
    renderLeaderboardMyBar(localEntry, false, 0);
  }

  function loadLeaderboard(board, scope) {
    if (board === 'global' || board === 'game') {
      ui.lbBoard = board;
    } else if (board === 'all' || board === 'online') {
      scope = board;
    }
    if (scope === 'all' || scope === 'online') {
      ui.lbScope = scope;
    }
    var isGlobal = ui.lbBoard === 'global';
    renderLeaderboardTabs();
    var reqSeq = ++ui.lbLastSeq;
    var myPid = getLeaderboardPlayerId();

    if (dom.lbSourcePill) {
      dom.lbSourcePill.textContent = '⏳ 同步中…';
      dom.lbSourcePill.className = 'gd-lb-source-pill';
    }
    if (dom.lbList) {
      dom.lbList.innerHTML =
        '<div class="gd-lb-empty">🐾 正在加载' + (isGlobal ? '全服猫猫币总榜' : '四猫掼蛋风云榜') + '…</div>';
    }
    renderLeaderboardMyBar(buildLocalLeaderboardEntry(ui.lbScope), false, 0);

    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.get !== 'function') {
      renderLeaderboardOfflineFallback(ui.lbScope, '当前为单机离线环境');
      return;
    }

    ui.lbLoading = true;
    Promise.resolve(
      SDK.leaderboard.get({
        global: isGlobal,
        mode: isGlobal ? 'all' : 'standard',
        scope: ui.lbScope,
        playerId: myPid,
        player_id: myPid,
        limit: 30,
      }),
    )
      .then(function (res) {
        if (reqSeq !== ui.lbLastSeq) return;
        ui.lbLoading = false;
        if (!res || res.ok === false || res.offline === true) {
          renderLeaderboardOfflineFallback(ui.lbScope, '暂时无法拉取全服榜单');
          return;
        }
        var payload = res.data && typeof res.data === 'object' && !Array.isArray(res.data) ? res.data : res;
        var rawList = Array.isArray(payload.top)
          ? payload.top
          : Array.isArray(payload.entries)
            ? payload.entries
            : Array.isArray(payload.items)
              ? payload.items
              : Array.isArray(payload.rows)
                ? payload.rows
                : Array.isArray(payload.list)
                  ? payload.list
                  : Array.isArray(payload)
                    ? payload
                    : [];

        var entries = [];
        var selfInList = null;
        for (var i = 0; i < rawList.length && entries.length < 30; i++) {
          var norm = normalizeLeaderboardEntry(rawList[i], i, myPid);
          if (!norm) continue;
          if (norm.is_self) selfInList = norm;
          entries.push(norm);
        }

        if (dom.lbSourcePill) {
          var tagPrefix = isGlobal ? '🪙 全服' : '♠️ 掼蛋';
          dom.lbSourcePill.textContent = ui.lbScope === 'online' ? tagPrefix + '·仅联机' : tagPrefix + '实时';
          dom.lbSourcePill.className = 'gd-lb-source-pill';
        }

        if (dom.lbList) {
          if (entries.length === 0) {
            dom.lbList.innerHTML =
              '<div class="gd-lb-empty">' +
              '<div>🏆 ' + (ui.lbScope === 'online' ? '联机榜暂无人登榜' : isGlobal ? '全服猫猫币总榜虚位以待' : '掼蛋榜虚位以待') + '</div>' +
              '<div class="gd-lb-empty-sub">完成一局联机掼蛋赢取猫猫币，即可冲击榜首！</div>' +
              '</div>';
          } else {
            var html = '';
            for (var j = 0; j < entries.length; j++) {
              html += renderLeaderboardRowHtml(entries[j], isGlobal);
            }
            dom.lbList.innerHTML = html;
          }
        }

        var rawMy = payload.my_rank || payload.myRank || payload.me || payload.self || null;
        var myEntry = rawMy
          ? normalizeLeaderboardEntry(rawMy, -1, myPid)
          : selfInList || buildLocalLeaderboardEntry(ui.lbScope);
        if (rawMy && (rawMy.rank === null || rawMy.rank === undefined || Number(rawMy.rank) <= 0)) {
          myEntry.rank = 0;
        }
        myEntry.is_self = true;

        var liveWalletCoins = extractCoinsFromPayload(payload);
        if (liveWalletCoins !== null) {
          setCatCoins(liveWalletCoins);
          saveStats();
          myEntry.coins = liveWalletCoins;
        } else if (rawMy && (rawMy.coins !== undefined || rawMy.cat_coins !== undefined)) {
          setCatCoins(myEntry.coins);
          saveStats();
        }

        var totalPlayers = Math.max(
          entries.length,
          Math.floor(Number(payload.total_players || payload.totalPlayers || payload.total || (rawMy && rawMy.total) || 0)),
        );
        renderLeaderboardMyBar(myEntry, true, totalPlayers);
      })
      .catch(function () {
        if (reqSeq !== ui.lbLastSeq) return;
        ui.lbLoading = false;
        renderLeaderboardOfflineFallback(ui.lbScope, '网络暂不可用，已切换本地战绩');
      });
  }

  function openLeaderboardModal(boardOrScope, scope) {
    if (!dom.lbModal) return;
    dom.lbModal.classList.remove('hidden');
    if (boardOrScope === 'global' || boardOrScope === 'game') {
      loadLeaderboard(boardOrScope, scope || ui.lbScope || 'all');
    } else if (boardOrScope === 'all' || boardOrScope === 'online') {
      loadLeaderboard(ui.lbBoard || 'global', boardOrScope);
    } else {
      loadLeaderboard(ui.lbBoard || 'global', ui.lbScope || 'all');
    }
  }

  function closeLeaderboardModal() {
    if (!dom.lbModal) return;
    dom.lbModal.classList.add('hidden');
  }

  function submitRoundToLeaderboard(outcome, myTeam, iWon, isRealOnline, deltaScore, localCoinDelta, prevCoins) {
    var onlineFlag = Boolean(isRealOnline);
    var mySeatIdx = net.mySeat >= 0 ? net.mySeat : viewBaseSeat();
    var teamName = mySeatIdx % 2 === 0 ? 'teamA' : 'teamB';

    function applyOfflineFallback(suffixText) {
      if (!onlineFlag) {
        ui.lastSettleCoinDelta = 0;
        ui.lastSettleCoinReason = 'AI_PRACTICE';
        ui.lastSettleCoinError = '';
        renderSettlementCoinBox(true);
        if (dom.settleLbBanner && dom.settleLbText) {
          dom.settleLbBanner.classList.remove('hidden');
          dom.settleLbText.textContent =
            '🐾 练习战绩已保存 · 🪙 余额 ' + formatNumberCommas(getCatCoins()) + ' · 连胜 ' + stats.currentStreak;
        }
        return;
      }
      var nextCoins = Math.max(0, prevCoins + localCoinDelta);
      setCatCoins(nextCoins);
      ui.lastSettleCoinDelta = nextCoins - prevCoins;
      ui.lastSettleCoinReason = '';
      ui.lastSettleCoinError = '';
      saveStats();
      renderSettlementCoinBox(true);
      var offSign = ui.lastSettleCoinDelta >= 0 ? '+' : '-';
      if (dom.settleLbBanner && dom.settleLbText) {
        dom.settleLbBanner.classList.remove('hidden');
        dom.settleLbText.textContent =
          '🪙 猫猫币 ' +
          formatNumberCommas(getCatCoins()) +
          ' (' +
          offSign +
          formatNumberCommas(Math.abs(ui.lastSettleCoinDelta)) +
          ') · ' +
          (suffixText || '联网后同步全服榜');
      }
    }

    if (dom.settleLbBanner && dom.settleLbText) {
      dom.settleLbBanner.classList.remove('hidden');
      dom.settleLbText.textContent = onlineFlag ? '正在同步全服猫猫币排行…' : '正在同步练习战绩与全服余额…';
    }

    if (!SDK || !SDK.leaderboard || typeof SDK.leaderboard.submit !== 'function') {
      applyOfflineFallback('连胜 ' + stats.currentStreak);
      return;
    }

    var myPid = getLeaderboardPlayerId();
    var myNick = String(selfProfile.nick || '小黑猫').trim().slice(0, 24) || '小黑猫';
    var myBreed = String(selfProfile.breed || 'black').trim().slice(0, 32) || 'black';

    var submitPayload = {
      mode: 'standard',
      player_id: myPid,
      player_name: myNick,
      breed: myBreed,
      won: Boolean(iWon),
      is_online: onlineFlag,
      team: teamName,
      delta_score: deltaScore,
      delta_coins: onlineFlag ? localCoinDelta : 0,
      highlight: {
        double_down: outcome.winType === 'double' ? 1 : 0,
        passed_ace: outcome.matchWinnerTeam === myTeam ? 1 : 0,
        level_reached: outcome.nextTeamLevels[myTeam],
      },
    };
    if (onlineFlag) {
      var rid = buildOnlineRoundId();
      if (rid) submitPayload.round_id = rid;
    }

    Promise.resolve(SDK.leaderboard.submit(submitPayload))
      .then(function (res) {
        if (!res || res.offline === true) {
          applyOfflineFallback('联网后同步全服榜');
          return;
        }
        if (res.ok === false) {
          var errCoins = extractCoinsFromPayload(res);
          setCatCoins(errCoins !== null ? errCoins : prevCoins);
          ui.lastSettleCoinDelta = 0;
          ui.lastSettleCoinReason = 'ERROR';
          ui.lastSettleCoinError = extractErrorFromPayload(res) || '本局未计入猫猫币';
          saveStats();
          renderSettlementCoinBox(true);
          if (dom.settleLbText) {
            dom.settleLbText.textContent = '🪙 当前余额 ' + formatNumberCommas(getCatCoins()) + ' · 点击查看全服榜';
          }
          return;
        }

        var payload = res.data && typeof res.data === 'object' ? res.data : res;
        var meObj = payload.my_rank || payload.myRank || payload.me || payload.entry || payload;
        var liveRank = Number(meObj.rank || payload.rank || payload.global_rank || meObj.global_rank || 0);
        var liveScore = Number(
          meObj.rank_score !== undefined
            ? meObj.rank_score
            : meObj.rankScore !== undefined
              ? meObj.rankScore
              : stats.rankScore,
        );
        if (Number.isFinite(liveScore) && liveScore >= 0) {
          stats.rankScore = Math.round(liveScore);
        }

        var coinReason = extractCoinReasonFromPayload(res);
        if (!onlineFlag && !coinReason) {
          coinReason = 'AI_PRACTICE';
        }
        var isZeroReason =
          coinReason === 'AI_PRACTICE' ||
          coinReason === 'COOLDOWN' ||
          coinReason === 'ROOM_COOLDOWN' ||
          coinReason === 'DAILY_CAP' ||
          coinReason === 'SAME_IP_CAP';

        var liveCoins = extractCoinsFromPayload(payload);
        var liveCoinDelta = extractDeltaCoinsFromPayload(payload);
        if (liveCoins !== null) {
          setCatCoins(liveCoins);
          ui.lastSettleCoinDelta = liveCoinDelta !== null ? liveCoinDelta : liveCoins - prevCoins;
        } else if (liveCoinDelta !== null) {
          var nextC = Math.max(0, prevCoins + liveCoinDelta);
          setCatCoins(nextC);
          ui.lastSettleCoinDelta = nextC - prevCoins;
        } else if (isZeroReason) {
          setCatCoins(prevCoins);
          ui.lastSettleCoinDelta = 0;
        } else {
          var fbCoins = Math.max(0, prevCoins + localCoinDelta);
          setCatCoins(fbCoins);
          ui.lastSettleCoinDelta = fbCoins - prevCoins;
        }

        ui.lastSettleCoinReason = coinReason;
        ui.lastSettleCoinError = '';
        saveStats();
        renderSettlementCoinBox(true);

        if (!dom.settleLbText) return;
        if (isZeroReason) {
          if (liveRank > 0) {
            dom.settleLbText.textContent =
              '全服排行第 #' + liveRank + ' 名 · 🪙 余额 ' + formatNumberCommas(getCatCoins());
          } else {
            dom.settleLbText.textContent =
              '战绩已同步全服榜 · 🪙 余额 ' + formatNumberCommas(getCatCoins());
          }
          return;
        }

        var finalDelta = Math.round(Number(ui.lastSettleCoinDelta) || 0);
        var finalSign = finalDelta >= 0 ? '+' : '-';
        if (liveRank > 0) {
          dom.settleLbText.textContent =
            '全服排行第 #' +
            liveRank +
            ' 名 · 🪙 ' +
            formatNumberCommas(getCatCoins()) +
            ' (' +
            finalSign +
            formatNumberCommas(Math.abs(finalDelta)) +
            ')';
        } else {
          dom.settleLbText.textContent =
            '战绩已同步全服榜 · 🪙 ' +
            formatNumberCommas(getCatCoins()) +
            ' (' +
            finalSign +
            formatNumberCommas(Math.abs(finalDelta)) +
            ')';
        }
      })
      .catch(function () {
        applyOfflineFallback('离线战绩已保存');
      });
  }

  function renderAll() {
    renderTopBar();
    renderSeats();
    renderPlayedZones();
    renderCenterHub();
    renderActionButtons();
    renderAutoPlayUI();
    renderTurnClockDisplay();
    renderHandTray();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // HAND SELECTION & USER ACTIONS
  // =========================================================================

  function setCardSelected(cardId, val) {
    if (!cardId || net.isStandby || net.mySeat < 0) return;
    if (ui.autoPlayMode) exitAutoPlayMode('interact');
    // In tribute phase, allow selecting ONLY 1 eligible card!
    if (match.phase === 'tribute_pay' || match.phase === 'tribute_return') {
      var hand = getMyHand();
      var validList =
        match.phase === 'tribute_pay'
          ? R.getValidTributeCards(hand, match.round.level)
          : R.getValidReturnCards(hand, match.round.level);
      if (validList.indexOf(cardId) < 0) return;
      ui.selected = {};
      if (val) ui.selected[cardId] = true;
      playSfx('flick');
      renderCenterHub();
      renderHandTray();
      return;
    }

    if (val) ui.selected[cardId] = true;
    else delete ui.selected[cardId];
    playSfx('flick');
    renderActionButtons();
    // Toggle selection class in-place so active touch pointers keep capture during swipe-select!
    var existing = dom.handColumns.querySelector('.gd-card[data-card-id="' + cardId + '"]');
    if (existing) {
      existing.classList.toggle('is-selected', Boolean(val));
    } else {
      renderHandTray();
    }
  }

  function toggleColumnSelection(colCards) {
    if (match.phase !== 'play') return;
    if (ui.autoPlayMode) exitAutoPlayMode('interact');
    var allSel = true;
    for (var i = 0; i < colCards.length; i++) {
      if (!ui.selected[colCards[i]]) {
        allSel = false;
        break;
      }
    }
    for (var j = 0; j < colCards.length; j++) {
      if (allSel) delete ui.selected[colCards[j]];
      else ui.selected[colCards[j]] = true;
    }
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  }

  function handleSfClick() {
    if (net.isStandby || net.mySeat < 0 || match.phase !== 'play' || !match.round || match.round.roundOver) return;
    if (ui.autoPlayMode) exitAutoPlayMode('interact');
    var sfs = getStraightFlushMoves();
    if (sfs.length === 0) {
      showSeatSpeech(net.mySeat, '🐾 当前手牌暂无同花顺喵~', 2000);
      playSfx('pass');
      return;
    }
    var pick = sfs[ui.sfIndex % sfs.length];
    ui.sfIndex = (ui.sfIndex + 1) % sfs.length;
    ui.selected = {};
    for (var i = 0; i < pick.cards.length; i++) {
      ui.selected[pick.cards[i]] = true;
    }
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  }

  function handleHintClick() {
    if (net.isStandby || net.mySeat < 0 || match.phase !== 'play' || !match.round || match.round.turn !== net.mySeat) return;
    if (ui.autoPlayMode) exitAutoPlayMode('interact');
    var hand = getMyHand();
    var prevCombo = match.round.lastPlaySeat === net.mySeat ? null : match.round.lastPlayCombo;

    if (ui.hintCache.length === 0) {
      ui.hintCache = R.findBeatingMoves(hand, prevCombo, match.round.level);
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
    for (var i = 0; i < pick.cards.length; i++) {
      ui.selected[pick.cards[i]] = true;
    }
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  }

  function handlePlayClick() {
    if (net.isStandby || net.mySeat < 0 || match.phase !== 'play' || !match.round || match.round.turn !== net.mySeat) return;
    var selIds = getSelectedCardIds();
    if (selIds.length === 0) return;
    var prevCombo = match.round.lastPlaySeat === net.mySeat ? null : match.round.lastPlayCombo;
    var valid = R.resolvePlayAgainst(selIds, prevCombo, match.round.level);
    if (!valid) return;
    exitAutoPlayMode('interact');
    executePlay(net.mySeat, selIds);
  }

  function handlePassClick() {
    if (net.isStandby || net.mySeat < 0 || match.phase !== 'play' || !match.round || match.round.turn !== net.mySeat) return;
    if (!match.round.lastPlayCombo || match.round.lastPlaySeat === net.mySeat) return;
    exitAutoPlayMode('interact');
    executePass(net.mySeat);
  }

  function handleTributeConfirmClick() {
    if (net.isStandby || net.mySeat < 0) return;
    var sel = getSelectedCardIds();
    if (sel.length !== 1) return;
    exitAutoPlayMode('interact');
    if (match.phase === 'tribute_pay') {
      executeTributePay(net.mySeat, sel[0]);
    } else if (match.phase === 'tribute_return') {
      executeTributeReturn(net.mySeat, sel[0]);
    }
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================

  dom.handColumns.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0) return;
    var cardEl = ev.target.closest('.gd-card');
    if (!cardEl) return;
    var cardId = cardEl.dataset.cardId;
    if (!cardId) return;
    if (ev.pointerType === 'touch') {
      ev.preventDefault();
    }
    ui.dragActive = true;
    ui.dragPointerId = ev.pointerId;
    ui.dragLastCardId = cardId;
    ui.dragSelectState = !ui.selected[cardId];
    setCardSelected(cardId, ui.dragSelectState);
  });

  function applyGuandanDragSelectAtCard(cardEl) {
    if (!cardEl) return;
    var cardId = cardEl.dataset.cardId;
    if (!cardId || cardId === ui.dragLastCardId) return;
    ui.dragLastCardId = cardId;
    if (Boolean(ui.selected[cardId]) !== ui.dragSelectState) {
      setCardSelected(cardId, ui.dragSelectState);
    }
  }

  dom.handColumns.addEventListener('pointerover', function (ev) {
    if (!ui.dragActive || match.phase !== 'play') return;
    if (ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    applyGuandanDragSelectAtCard(ev.target.closest('.gd-card'));
  });

  window.addEventListener('pointermove', function (ev) {
    if (!ui.dragActive || match.phase !== 'play') return;
    if (ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    if (ev.pointerType === 'touch') {
      ev.preventDefault();
    }
    var hit = document.elementFromPoint(ev.clientX, ev.clientY);
    var cardEl = hit && hit.closest ? hit.closest('.gd-card') : null;
    if (cardEl && dom.handColumns.contains(cardEl)) {
      applyGuandanDragSelectAtCard(cardEl);
    }
  });

  function endGuandanHandDrag(ev) {
    if (!ui.dragActive) return;
    if (ev && ui.dragPointerId != null && ev.pointerId !== ui.dragPointerId) return;
    ui.dragActive = false;
    ui.dragPointerId = null;
    ui.dragLastCardId = null;
  }

  window.addEventListener('pointerup', endGuandanHandDrag);
  window.addEventListener('pointercancel', endGuandanHandDrag);

  dom.handTray.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    if (Object.keys(ui.selected).length > 0) {
      clearSelection();
      playSfx('flick');
      renderActionButtons();
      renderHandTray();
    }
  });

  dom.btnSort.addEventListener('click', function () {
    ui.sortMode = ui.sortMode === 'rank' ? 'bomb' : 'rank';
    saveStats();
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  });

  if (dom.btnSortTop) {
    dom.btnSortTop.addEventListener('click', function () {
      dom.btnSort.click();
    });
  }

  if (dom.btnSf) {
    dom.btnSf.addEventListener('click', handleSfClick);
  }

  if (dom.btnAuto) {
    dom.btnAuto.addEventListener('click', function () {
      if (ui.autoPlayMode) exitAutoPlayMode('manual');
      else enterAutoPlayMode('manual');
    });
  }

  if (dom.btnAutoCancel) {
    dom.btnAutoCancel.addEventListener('click', function () {
      exitAutoPlayMode('manual');
    });
  }

  dom.btnClear.addEventListener('click', function () {
    clearSelection();
    playSfx('flick');
    renderActionButtons();
    renderHandTray();
  });

  dom.btnHint.addEventListener('click', handleHintClick);
  dom.btnPass.addEventListener('click', handlePassClick);
  dom.btnPlay.addEventListener('click', handlePlayClick);
  dom.btnTributeConfirm.addEventListener('click', handleTributeConfirmClick);

  dom.btnTribute.addEventListener('click', function () {
    match.tributeEnabled = !match.tributeEnabled;
    saveStats();
    showSeatSpeech(net.mySeat, match.tributeEnabled ? '🎁 已开启进贡/还贡/抗贡' : '⚡ 已关闭进贡，下局头游直接先出', 2200);
  });

  dom.btnMute.addEventListener('click', function () {
    soundMuted = !soundMuted;
    saveStats();
  });

  dom.btnRestart.addEventListener('click', function () {
    startNewSeason();
  });

  dom.btnNextRound.addEventListener('click', startNextRound);
  dom.btnNewSeason.addEventListener('click', startNewSeason);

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
      openLeaderboardModal('global', ui.lbScope);
    });
  }
  if (dom.btnRelief) {
    dom.btnRelief.addEventListener('click', handleClaimRelief);
  }
  if (dom.settleReliefBtn) {
    dom.settleReliefBtn.addEventListener('click', handleClaimRelief);
  }
  if (dom.lbReliefBtn) {
    dom.lbReliefBtn.addEventListener('click', handleClaimRelief);
  }

  if (dom.btnLb) {
    dom.btnLb.addEventListener('click', function () {
      playSfx('flick');
      openLeaderboardModal(ui.lbBoard, ui.lbScope);
    });
  }
  if (dom.settleLbBanner) {
    dom.settleLbBanner.addEventListener('click', function () {
      playSfx('flick');
      openLeaderboardModal(ui.lbBoard, ui.lbScope);
    });
  }
  if (dom.lbClose) {
    dom.lbClose.addEventListener('click', closeLeaderboardModal);
  }
  if (dom.lbRefresh) {
    dom.lbRefresh.addEventListener('click', function () {
      playSfx('flick');
      loadLeaderboard(ui.lbBoard, ui.lbScope);
    });
  }
  if (dom.lbModal) {
    dom.lbModal.addEventListener('click', function (ev) {
      if (ev.target === dom.lbModal) closeLeaderboardModal();
    });
  }
  if (dom.lbBoardGlobal) {
    dom.lbBoardGlobal.addEventListener('click', function () {
      if (ui.lbBoard === 'global' && !ui.lbLoading) return;
      playSfx('flick');
      loadLeaderboard('global', ui.lbScope);
    });
  }
  if (dom.lbBoardGame) {
    dom.lbBoardGame.addEventListener('click', function () {
      if (ui.lbBoard === 'game' && !ui.lbLoading) return;
      playSfx('flick');
      loadLeaderboard('game', ui.lbScope);
    });
  }
  if (dom.lbTabAll) {
    dom.lbTabAll.addEventListener('click', function () {
      if (ui.lbScope === 'all' && !ui.lbLoading) return;
      playSfx('flick');
      loadLeaderboard(ui.lbBoard, 'all');
    });
  }
  if (dom.lbTabOnline) {
    dom.lbTabOnline.addEventListener('click', function () {
      if (ui.lbScope === 'online' && !ui.lbLoading) return;
      playSfx('flick');
      loadLeaderboard(ui.lbBoard, 'online');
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

  // Emote buttons
  var emoteBtns = document.querySelectorAll('.gd-emote-btn');
  for (var eb = 0; eb < emoteBtns.length; eb++) {
    emoteBtns[eb].addEventListener('click', function () {
      var id = this.dataset.emote;
      var em = EMOTES[id];
      if (!em) return;
      closeEmotePopover();
      var sIdx = viewBaseSeat();
      showSeatSpeech(sIdx, em.text, 2200);
      playSfx('flick');
      if (net.live) {
        sendVisitPayload({ t: 'v_gd_em', s: sIdx, id: em.id });
      }
    });
  }

  // Matchmaking / AI Fill / Recruit / AI Style handlers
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

  for (var aSeatV = 0; aSeatV < 4; aSeatV++) {
    var sRoot = dom.seats[aSeatV];
    if (!sRoot) continue;
    var bNode = sRoot.querySelector('[data-slot="aibadge"]');
    if (bNode) {
      bNode.addEventListener('click', function () {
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
              renderRoomControls();
              showSeatSpeech(viewBaseSeat(), '已取消匹配，继续单人练牌~', 2000);
            })
            .catch(function () {
              net.matching = false;
              renderRoomControls();
            });
        } else {
          net.matching = false;
          renderRoomControls();
        }
        return;
      }
      net.matching = true;
      renderRoomControls();
      var useAiFallback = Boolean(net.aiFallbackEnabled);
      Promise.resolve(SDK.visit.startMatch({ partyMode: 'party', aiFallbackSec: useAiFallback ? 8 : 0 }))
        .then(function (res) {
          if (res && (res.ok || res.matching)) {
            net.matching = true;
            showSeatSpeech(
              viewBaseSeat(),
              useAiFallback
                ? '🎲 专属池匹配掼蛋牌友中（8 秒无真人自动拉 🤖 AI 开打并持续招人）~'
                : '🎲 纯真人掼蛋牌友匹配中（已关闭 AI 兜底，等待真人入桌）~',
              3200
            );
          } else {
            net.matching = false;
            showSeatSpeech(viewBaseSeat(), '😅 暂时无法发起匹配，可先和 AI 练牌或从右键串门匹配', 2600);
          }
          renderRoomControls();
        })
        .catch(function () {
          net.matching = false;
          renderRoomControls();
          showSeatSpeech(viewBaseSeat(), '😅 匹配请求未成功，请检查串门连接', 2400);
        });
    });
  }

  if (dom.aiFallbackChk) {
    dom.aiFallbackChk.addEventListener('change', function () {
      if (net.matching || net.room) return;
      net.aiFallbackEnabled = Boolean(this.checked);
      saveStats();
      renderRoomControls();
    });
  }

  if (dom.btnRedealNew) {
    dom.btnRedealNew.addEventListener('click', function () {
      if (!net.room || net.room.role === 'guest' || net.standbyMembers.length === 0) return;
      var names = net.standbyMembers.map(function (x) { return x.nick; }).join('、');
      startNextRound();
      showVfx('🔄', '房主重发全新一局！欢迎「' + names + '」直接上桌开打 🎉', 'wind', 2800);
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
        Promise.resolve(SDK.visit.invite({ mode: 'guandan108' })).catch(function () {});
      }
      if (match.phase === 'settlement') startNextRound();
      else startNewSeason();
      showSeatSpeech(viewBaseSeat(), '🤖 已由 AI 补齐空位，发牌开局！', 2400);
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
          renderRoomControls();
        })
        .catch(function () {
          showSeatSpeech(viewBaseSeat(), '😅 招猫请求未成功，请稍后再试', 2200);
        });
    });
  }

  // Online room buttons
  dom.btnPairMode.addEventListener('click', function () {
    if (!net.live || !net.isHost) return;
    net.pairMode = net.pairMode === 'coop' ? 'versus' : 'coop';
    showSeatSpeech(net.mySeat, net.pairMode === 'coop' ? '🤝 切换为并肩同队开局！' : '⚔️ 切换为隔桌对决开局！', 2200);
    startNewSeason();
  });

  dom.btnInvite.addEventListener('click', function () {
    if (!net.room || !SDK || !SDK.visit) return;
    if (net.waitingInvite) {
      net.waitingInvite = false;
      Promise.resolve(SDK.visit.cancelInvite()).catch(function () {});
      renderRoomControls();
      return;
    }
    net.waitingInvite = true;
    net.userChoseSolo = false;
    renderRoomControls();
    Promise.resolve(SDK.visit.invite({ mode: 'guandan108' }))
      .then(function () {
        showSeatSpeech(net.mySeat, '🎮 已发出四猫掼蛋邀请，等待猫友上桌…', 2800);
      })
      .catch(function () {
        net.waitingInvite = false;
        renderRoomControls();
      });
  });

  dom.btnSolo.addEventListener('click', function () {
    clearSyncRetry();
    net.userChoseSolo = true;
    clearTurnTimer(false);
    resetAutoPlayState();
    if (net.live) {
      sendVisitPayload({ t: 'v_gd_ex', s: net.mySeat });
      if (SDK && SDK.visit) Promise.resolve(SDK.visit.exit('solo')).catch(function () {});
    }
    if (net.room && net.room.roomMode === 'game_lobby' && SDK && SDK.visit && typeof SDK.visit.leaveLobby === 'function') {
      Promise.resolve(SDK.visit.leaveLobby()).catch(function () {});
    }
    net.live = false;
    net.waitingInvite = false;
    startNewSeason();
  });

  dom.inviteAccept.addEventListener('click', function () {
    dom.inviteBanner.classList.add('hidden');
    if (!SDK || !SDK.visit || !net.room) return;
    Promise.resolve(SDK.visit.acceptInvite())
      .then(function () {
        net.live = true;
        net.waitingInvite = false;
        net.userChoseSolo = false;
        clearTurnTimer(false);
        resetAutoPlayState();
        assignSeatsFromRoom();
        if (net.isHost) startNewSeason();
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

  // Keyboard shortcuts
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
    }
  });

  window.addEventListener('resize', function () {
    renderHandTray();
  });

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
    var prevRoomKey = net.room ? String(net.room.roomId || net.room.roomCode || 'room') : '';
    var nextRoomKey = nextRoom ? String(nextRoom.roomId || nextRoom.roomCode || 'room') : '';
    var roomChangedIdentity = prevRoomKey !== nextRoomKey;
    var wasMatching = net.matching;
    net.room = nextRoom || null;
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

    if (!net.room) {
      clearSyncRetry();
      net.waitingInvite = false;
      net.standbyMembers = [];
      net.isStandby = false;
      net.standbyReplaceSeat = -1;
      dom.inviteBanner.classList.add('hidden');
      if (net.live) {
        var hostMidRound = net.isHost && isActiveMultiplayerRound();
        net.live = false;
        if (hostMidRound) {
          for (var rs = 0; rs < 4; rs++) {
            if (rs !== net.mySeat && seatProfiles[rs].isHuman) {
              seatProfiles[rs].isHuman = false;
              seatProfiles[rs].aiTakeover = true;
            }
          }
          showSeatSpeech(viewBaseSeat(), '⚡ 已离开串门房间，AI 自动接管完成本局', 2600);
          renderAll();
          scheduleAiIfNeeded();
          syncTurnTimer();
          return;
        }
        clearTurnTimer(false);
        resetAutoPlayState();
        assignSeatsFromRoom();
        showSeatSpeech(0, '⚡ 已离开串门房间，已切回单人 AI 练习', 2600);
        startNewSeason();
        return;
      }
      if (roomChangedIdentity) {
        clearTurnTimer(false);
        resetAutoPlayState();
      }
      renderAll();
      syncTurnTimer();
      return;
    }

    // Active multiplayer round in progress -> NEVER wipe/abort! Handle mid-round join (standby) & disconnect (AI takeover)!
    if (net.live && isActiveMultiplayerRound()) {
      reconcileActiveRoundMembers(net.room);
      renderAll();
      syncTurnTimer();
      return;
    }

    // Guest promoted to Host while waiting for initial deal before Host state arrived
    if (net.live && !prevWasHost && net.room.role !== 'guest' && match.phase !== 'settlement') {
      clearSyncRetry();
      net.isHost = true;
      startRound();
      showToast('房主已切换，已为你无损重开本局（保留级数与积分）', 3200);
      return;
    }

    if ((net.room.autoJoined || net.room.aiBackfill || wasMatching || (net.room.loopback && !net.userChoseSolo)) && !net.live) {
      net.live = true;
      net.waitingInvite = false;
      net.userChoseSolo = false;
      clearTurnTimer(false);
      resetAutoPlayState();
      assignSeatsFromRoom();
      if (net.isHost) {
        match.seasonNo = 1;
        match.round = null;
        match.lastOutcome = null;
        startNewSeason();
        var humanCnt = Array.isArray(net.room.members) ? net.room.members.length : 1;
        if (net.room.aiBackfill && humanCnt <= 1) {
          showSeatSpeech(viewBaseSeat(), '🤖 暂未匹到牌友，已先由 AI 猫陪打 · 公开招人中，真人匹配会自动顶替上桌！', 3800);
        } else if (wasMatching) {
          showSeatSpeech(viewBaseSeat(), '🎉 匹配成功！已入桌开牌', 2400);
        }
      } else {
        requestGuestSyncWithRetry();
        renderAll();
      }
      return;
    }

    if (roomChangedIdentity) {
      clearTurnTimer(false);
      resetAutoPlayState();
    }
    assignSeatsFromRoom();
    renderAll();
    syncTurnTimer();
  }

  async function boot() {
    if (!SDK) {
      startNewSeason();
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
        if (isActiveMultiplayerRound()) {
          if (!net.isStandby && net.mySeat >= 0 && seatProfiles[net.mySeat]) {
            seatProfiles[net.mySeat].nick = selfProfile.nick;
            seatProfiles[net.mySeat].origNick = selfProfile.nick;
            seatProfiles[net.mySeat].breed = selfProfile.breed;
            if (selfProfile.avatarDataUrl) seatProfiles[net.mySeat].avatarDataUrl = selfProfile.avatarDataUrl;
          }
        } else {
          assignSeatsFromRoom();
        }
        renderSeats();
      });
    }

    if (SDK.visit && typeof SDK.visit.on === 'function') {
      SDK.visit.on('roomChanged', handleRoomUpdate);
      SDK.visit.on('matchState', function (st) {
        if (!st || typeof st !== 'object') return;
        net.matching = Boolean(st.matching);
        net.matchVibe = st.vibe || null;
        renderRoomControls();
      });
      SDK.visit.on('invite', function () {
        var peerName = (net.room && net.room.peer && net.room.peer.nick) || '猫友';
        dom.inviteText.textContent = '🎮 ' + peerName + ' 邀请你上桌打四猫掼蛋！';
        dom.inviteBanner.classList.remove('hidden');
        playSfx('tribute');
      });
      SDK.visit.on('inviteReply', function (ev) {
        net.waitingInvite = false;
        if (ev && ev.accept && net.room) {
          var alreadyLive = net.live;
          net.live = true;
          if (alreadyLive && isActiveMultiplayerRound()) {
            reconcileActiveRoundMembers(net.room);
            renderAll();
            syncTurnTimer();
          } else {
            clearTurnTimer(false);
            resetAutoPlayState();
            assignSeatsFromRoom();
            showSeatSpeech(viewBaseSeat(), '🎉 猫友已上桌，正式开打！', 2400);
            if (net.isHost) startNewSeason();
            else {
              requestGuestSyncWithRetry();
              renderAll();
            }
          }
        } else if (!net.live) {
          renderRoomControls();
          showSeatSpeech(viewBaseSeat(), '😅 猫友暂时没空，先和 AI 练两把吧', 2400);
        }
      });
      SDK.visit.on('inviteCancel', function () {
        dom.inviteBanner.classList.add('hidden');
      });
      SDK.visit.on('msg', handleRemoteMessage);
      SDK.visit.on('error', function (err) {
        var code = err && err.code ? String(err.code) : '';
        var detail = (err && (err.msg || err.message || err.code)) || '联机发送受限，请稍后重试';
        if (code === 'MATCH_TOO_FAST' || code === 'CLIENT_UPDATE_REQUIRED') {
          net.matching = false;
          renderRoomControls();
        }
        showToast('⚠️ ' + detail, 2800);
      });
      SDK.visit.on('exit', function () {
        if (net.live) {
          if (net.isHost && isActiveMultiplayerRound() && net.room) {
            reconcileActiveRoundMembers(net.room);
            renderAll();
            syncTurnTimer();
            return;
          }
          clearSyncRetry();
          net.live = false;
          clearTurnTimer(false);
          resetAutoPlayState();
          assignSeatsFromRoom();
          showSeatSpeech(viewBaseSeat(), '🚪 猫友离开牌桌，AI 自动接管', 2400);
          renderAll();
          scheduleAiIfNeeded();
          syncTurnTimer();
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
    } catch (_e) {
      // ignore
    }

    try {
      if (SDK.storage && typeof SDK.storage.get === 'function') {
        var saved = await SDK.storage.get(STORAGE_KEY);
        if (saved && typeof saved === 'object') {
          if (typeof saved.playerId === 'string' && VALID_PLAYER_ID_RE.test(saved.playerId)) {
            stats.playerId = saved.playerId;
          }
          if (typeof saved.catCoins === 'number' && Number.isFinite(saved.catCoins) && saved.catCoins >= 0) {
            stats.catCoins = Math.round(saved.catCoins);
          }
          if (typeof saved.wins === 'number') stats.wins = saved.wins;
          if (typeof saved.losses === 'number') stats.losses = saved.losses;
          if (typeof saved.cups === 'number') stats.cups = saved.cups;
          if (typeof saved.doubleDowns === 'number') stats.doubleDowns = saved.doubleDowns;
          if (typeof saved.bestLevel === 'number') stats.bestLevel = saved.bestLevel;
          if (typeof saved.rankScore === 'number') stats.rankScore = saved.rankScore;
          if (typeof saved.currentStreak === 'number') stats.currentStreak = saved.currentStreak;
          if (typeof saved.bestStreak === 'number') stats.bestStreak = saved.bestStreak;
          if (typeof saved.onlineWins === 'number') stats.onlineWins = saved.onlineWins;
          if (typeof saved.onlineGames === 'number') stats.onlineGames = saved.onlineGames;
          if (typeof saved.muted === 'boolean') soundMuted = saved.muted;
          if (typeof saved.tributeEnabled === 'boolean') match.tributeEnabled = saved.tributeEnabled;
          if (saved.sortMode === 'bomb' || saved.sortMode === 'rank') ui.sortMode = saved.sortMode;
          if (saved.aiStyle === 'casual' || saved.aiStyle === 'smart') ui.aiStyle = saved.aiStyle;
          if (typeof saved.aiFallback === 'boolean') net.aiFallbackEnabled = saved.aiFallback;
        }
        getLeaderboardPlayerId();
      }
    } catch (_e) {
      // ignore
    }

    try {
      if (SDK.visit && typeof SDK.visit.getMatchState === 'function') {
        var mst = await SDK.visit.getMatchState();
        if (mst && typeof mst === 'object') {
          net.matching = Boolean(mst.matching);
          net.matchVibe = mst.vibe || null;
        }
      }
    } catch (_e) {
      // ignore
    }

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
      if (!match.round && (!net.live || net.isHost)) startNewSeason();
    } else {
      startNewSeason();
    }
    void syncWalletOnBoot();
  }

  // Expose lightweight read-only telemetry hook for automated layout/gameplay tests
  window.__catGuandan = {
    getState: function () {
      return {
        roundNo: match.roundNo,
        phase: match.phase,
        level: match.round ? match.round.level : 2,
        teamLevels: match.teamLevels.slice(),
        aceFails: match.aceFails.slice(),
        turn: match.round ? match.round.turn : -1,
        mySeat: net.mySeat,
        isHost: net.isHost,
        live: net.live,
        matching: net.matching,
        recruitOpen: net.recruitOpen,
        isStandby: net.isStandby,
        standbyCount: net.standbyMembers.length,
        aiStyle: ui.aiStyle,
        handCounts: [0, 1, 2, 3].map(getSeatHandCount),
        sortMode: ui.sortMode,
        selectedCount: getSelectedCardIds().length,
        playerId: getLeaderboardPlayerId(),
        catCoins: getCatCoins(),
        canClaimRelief: canClaimRelief(),
        lbBoard: ui.lbBoard,
        lbScope: ui.lbScope,
        autoPlayMode: ui.autoPlayMode,
        consecutiveTimeouts: ui.consecutiveTimeouts,
        turnClockRemainingSec: getTurnClockRemainingSec(),
        turnClockVisible: Boolean(dom.turnClock && !dom.turnClock.classList.contains('hidden')),
        turnClockUrgent: Boolean(dom.turnClock && dom.turnClock.classList.contains('is-urgent')),
      };
    },
    openLeaderboard: function (boardOrScope, scope) {
      openLeaderboardModal(boardOrScope, scope);
    },
    syncWallet: function () {
      return syncWalletOnBoot();
    },
  };

  void boot();
})();
