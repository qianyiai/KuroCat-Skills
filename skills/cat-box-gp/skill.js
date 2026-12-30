/*!
 * 猫猫飞车 3D · 经典五大喵化赛道 — Frontend Controller, QQ Speed PC Controls,
 * Live 3D Garage Showroom, Universal Custom Driver Cockpit, Item Mode HUD & Cloud Leaderboard
 * KuroCat Official Skill (KCS-CAT-BOX-GP) · MIT License
 */
(function () {
  'use strict';

  var E = window.CatBoxGpEngine;
  var G3D = window.CatBoxGp3D;
  if (!E || !G3D) return;

  var TAU = Math.PI * 2;
  var PROFILE_STORE_KEY = 'cat_box_gp_3d_v8_profile';
  var LEGACY_STORE_KEY = 'cat_box_gp_3d_v4_records';
  var IDB_NAME = 'kurocat_gp_v8';
  var IDB_STORE = 'kv';
  var SEAT_COLORS = ['#ff3848', '#38d8ff', '#ffbb38', '#c682ff'];

  var MAP_META = {
    'old-pipe': {
      orig: '原版《老街工地》',
      bar: 'linear-gradient(90deg, #22c55e 0%, #facc15 52%, #38bdf8 100%)',
      jumpLabel: '🚀 工地飞跃！',
    },
    'city-11': {
      orig: '原版《十一城》',
      bar: 'linear-gradient(90deg, #fbbf24 0%, #38bdf8 55%, #3b82f6 100%)',
      jumpLabel: '🚀 海岸腾空飞跃！',
    },
    'akina-meow': {
      orig: '原版《秋名山》',
      bar: 'linear-gradient(90deg, #312e81 0%, #ec4899 54%, #fb7185 100%)',
      jumpLabel: '🚀 峠道凌空飞跃！',
    },
    'autumn-meow': {
      orig: '原版《秋之物语》',
      bar: 'linear-gradient(90deg, #ea580c 0%, #f59e0b 52%, #fde047 100%)',
      jumpLabel: '🍁 银杏丘陵飞跃！',
    },
    'meow-china': {
      orig: '原版《中国城》',
      bar: 'linear-gradient(90deg, #dc2626 0%, #f59e0b 55%, #fde047 100%)',
      jumpLabel: '🏮 集市红灯笼飞跃！',
    },
  };

  var GARAGE_BREEDS = [
    { id: 'black', label: '小黑猫', fur: '#1a1e28', inner: '#f094ad', eye: '#34e6b8', scarf: '#e41c24' },
    { id: 'orange-tabby', label: '大橘猫', fur: '#eb8029', inner: '#faa39e', eye: '#42db70', scarf: '#2886f2' },
    { id: 'tuxedo', label: '奶牛猫', fur: '#e6ebf7', inner: '#f59ebd', eye: '#38d6fa', scarf: '#ff9624' },
    { id: 'siamese', label: '暹罗猫', fur: '#d9bd94', inner: '#cc8a94', eye: '#3dc2fa', scarf: '#22c55e' },
    { id: 'white', label: '纯白猫', fur: '#f0f2fa', inner: '#faa8c2', eye: '#4de0fa', scarf: '#e63946' },
    { id: 'calico', label: '三花猫', fur: '#ebd9bd', inner: '#f5a3b3', eye: '#f5bd33', scarf: '#8b5cf6' },
    { id: 'british-shorthair', label: '英短蓝', fur: '#758599', inner: '#eba8b8', eye: '#f5bd2e', scarf: '#f59e0b' },
    { id: 'ragdoll', label: '布偶猫', fur: '#ebe0d1', inner: '#f2adc2', eye: '#33c2ff', scarf: '#ec4899' },
  ];

  var BUILTIN_CAT_BREEDS = {
    black: true,
    'orange-tabby': true,
    ginger: true,
    garfield: true,
    tabby: true,
    tuxedo: true,
    cow: true,
    bicolor: true,
    siamese: true,
    ragdoll: true,
    white: true,
    calico: true,
    'british-shorthair': true,
    'russian-blue': true,
    'fan-blue-cat': true,
  };

  var BREED_MINI = {
    black: { fur: '#2a3147', inner: '#4f5a78', scarf: '#e63946' },
    'orange-tabby': { fur: '#f29238', inner: '#ffd1a3', scarf: '#2886f2' },
    ginger: { fur: '#f29238', inner: '#ffd1a3', scarf: '#2886f2' },
    garfield: { fur: '#f29238', inner: '#ffd1a3', scarf: '#2886f2' },
    tabby: { fur: '#b09272', inner: '#e2c4a6', scarf: '#2886f2' },
    tuxedo: { fur: '#e9eef8', inner: '#ffc4cf', scarf: '#ff9624' },
    cow: { fur: '#e9eef8', inner: '#ffc4cf', scarf: '#ff9624' },
    bicolor: { fur: '#e9eef8', inner: '#ffc4cf', scarf: '#ff9624' },
    siamese: { fur: '#e2c9aa', inner: '#664a3e', scarf: '#22c55e' },
    white: { fur: '#f1f5fc', inner: '#ffc0cb', scarf: '#e63946' },
    calico: { fur: '#f6ebd8', inner: '#f09c42', scarf: '#8b5cf6' },
    'british-shorthair': { fur: '#758599', inner: '#eba8b8', scarf: '#f59e0b' },
    'russian-blue': { fur: '#62748f', inner: '#e0a2b2', scarf: '#38bdf8' },
    ragdoll: { fur: '#ebe0d1', inner: '#f2adc2', scarf: '#ec4899' },
    'fan-blue-cat': { fur: '#529ee8', inner: '#f8a8c4', scarf: '#fbbf24' },
  };

  var CAMERA_LABELS = [
    '📷 QQ 经典近视',
    '📷 宽阔追尾视野',
    '📷 车手座舱前侧特写',
  ];

  /* Deterministic peripheral radial speed-line descriptors (zero per-frame allocations) */
  var SPEED_LINES = (function () {
    var list = [];
    var count = 46;
    for (var i = 0; i < count; i++) {
      var golden = ((i * 0.61803398875) % 1);
      var angle = (i / count) * TAU + (golden - 0.5) * 0.09;
      list.push({
        angle: angle,
        offset: golden,
        innerFrac: 0.34 + ((i * 37) % 13) * 0.011,
        lenFrac: 0.16 + ((i * 53) % 11) * 0.016,
        width: 1.15 + ((i * 19) % 5) * 0.45,
        warmBias: (i % 3) === 0 ? 1 : 0,
      });
    }
    return list;
  })();

  /* AAA Motorsport WebAudio Engine (with safe no-op fallback) */
  var Audio = (window.CatBoxGpAudio && typeof window.CatBoxGpAudio.play === 'function')
    ? window.CatBoxGpAudio
    : {
        setEnabled: function () {},
        isEnabled: function () { return false; },
        setBgmEnabled: function () {},
        isBgmEnabled: function () { return false; },
        play: function () {},
        updateContinuous: function () {},
        tickBgm: function () {},
        unlock: function () { return false; },
        resumePendingRadio: function () { return false; },
        getRadioTracks: function () { return []; },
        getRadioState: function () { return { index: 0, track: null, playing: false, synthFallback: false, loading: false, volume: 0.56, hasHostMedia: false, localCount: 0, error: '', tracks: [] }; },
        isRadioSynthPreview: function () { return false; },
        getRadioSynthMapId: function () { return 'old-pipe'; },
        playRadioTrack: function () { return Promise.resolve(false); },
        playRadioForMap: function () { return Promise.resolve(false); },
        nextRadioTrack: function () { return Promise.resolve(false); },
        prevRadioTrack: function () { return Promise.resolve(false); },
        setRadioVolume: function () {},
        addLocalTracks: function () { return 0; },
        onRadioChange: function () { return function () {}; },
      };

  var audioUnlocked = false;
  function unlockAudioOnce(ev) {
    var skipResume = Boolean(
      ev &&
      ev.target &&
      typeof ev.target.closest === 'function' &&
      ev.target.closest('#car-radio-bar, #btn-bgm, #btn-sound')
    );
    if (!audioUnlocked) {
      audioUnlocked = true;
      try {
        if (typeof Audio.unlock === 'function') Audio.unlock();
      } catch (e) {}
    }
    if (!skipResume) {
      try {
        if (typeof Audio.resumePendingRadio === 'function') Audio.resumePendingRadio();
      } catch (e) {}
    }
  }

  /* ------------------------------------------------------------- Utilities */

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function formatQqTime(ms) {
    var safe = Math.max(0, Math.round(ms || 0));
    var mins = Math.floor(safe / 60000);
    var secs = Math.floor((safe % 60000) / 1000);
    var cs = Math.floor((safe % 1000) / 10);
    return (
      (mins < 10 ? '0' : '') +
      mins +
      "'" +
      (secs < 10 ? '0' : '') +
      secs +
      '"' +
      (cs < 10 ? '0' : '') +
      cs
    );
  }

  function rankOrd(r) {
    if (r === 1) return 'ST';
    if (r === 2) return 'ND';
    if (r === 3) return 'RD';
    return 'TH';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function generatePlayerId() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    var out = 'gp_';
    var bytes = null;
    try {
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
      }
    } catch (e) {
      bytes = null;
    }
    for (var i = 0; i < 16; i++) {
      var idx = bytes ? (bytes[i] % chars.length) : Math.floor(Math.random() * chars.length);
      out += chars.charAt(idx);
    }
    return out;
  }

  function sanitizePlayerName(raw) {
    var s = String(raw || '').replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '');
    s = s.replace(/https?:\/\/\S+/gi, '').replace(/www\.\S+/gi, '').trim();
    if (!s) return '小黑猫';
    return s.slice(0, 20);
  }

  function isValidHex(val) {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
  }

  function isEditableActive() {
    var el = document.activeElement;
    if (!el) return false;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    return Boolean(el.isContentEditable);
  }

  function getMapSpec(mapId) {
    return E.MAP_BY_ID[mapId] || E.MAP_BY_CODE[mapId] || E.MAPS[0];
  }

  function getBreedPreset(breedId) {
    for (var i = 0; i < GARAGE_BREEDS.length; i++) {
      if (GARAGE_BREEDS[i].id === breedId) return GARAGE_BREEDS[i];
    }
    return GARAGE_BREEDS[0];
  }

  function bucketKey(mapId, mode, laps) {
    return String(mapId || 'old-pipe') + '|' + (mode === 'item' ? 'item' : 'speed') + '|' + clamp(Number(laps) || 3, 1, 5);
  }

  function ensureTrackMapId(track, fallbackMapId) {
    if (track && !track.mapId) {
      track.mapId = (track.map && track.map.id) || fallbackMapId || 'old-pipe';
    }
    return track;
  }

  /* --------------------------------------------------- Mini Avatar Builders */

  function buildMiniCatSvg(breed, size, customFurHex, customScarfHex) {
    var p = BREED_MINI[breed] || BREED_MINI.black;
    var fur = isValidHex(customFurHex) ? customFurHex : p.fur;
    var scarf = isValidHex(customScarfHex) ? customScarfHex : p.scarf;
    var sz = size || 20;
    return (
      '<svg viewBox="0 0 40 40" width="' +
      sz +
      '" height="' +
      sz +
      '" aria-hidden="true">' +
      /* Cute Cat Head + Pointed Ears */
      '<path d="M7.5 18.5 Q6.2 7.5 9.5 4.8 Q12 4 15.8 11.2 Q20 9.6 24.2 11.2 Q28 4 30.5 4.8 Q33.8 7.5 32.5 18.5 Q34.2 26 29.8 31.4 Q25.6 35.4 20 35.4 Q14.4 35.4 10.2 31.4 Q5.8 26 7.5 18.5 Z" fill="' +
      fur +
      '" stroke="#10172b" stroke-width="2.2"/>' +
      /* Inner Ears */
      '<path d="M10.2 9.4 L13.8 13.2 L9.4 15.2 Z" fill="' +
      p.inner +
      '" opacity="0.85"/>' +
      '<path d="M29.8 9.4 L26.2 13.2 L30.6 15.2 Z" fill="' +
      p.inner +
      '" opacity="0.85"/>' +
      /* Racing Goggles perched on forehead */
      '<rect x="9.5" y="13.2" width="21" height="3.2" rx="1.6" fill="#202a40"/>' +
      '<ellipse cx="14.6" cy="14.6" rx="4.5" ry="3.2" fill="#ffd94a" stroke="#10172b" stroke-width="1.5"/>' +
      '<ellipse cx="25.4" cy="14.6" rx="4.5" ry="3.2" fill="#ffd94a" stroke="#10172b" stroke-width="1.5"/>' +
      '<ellipse cx="14.6" cy="14.6" rx="2.8" ry="1.9" fill="#32ccff"/>' +
      '<ellipse cx="25.4" cy="14.6" rx="2.8" ry="1.9" fill="#32ccff"/>' +
      /* Sparkling Eyes + Cute Nose */
      '<circle cx="14.6" cy="23.8" r="2.4" fill="#10172b"/>' +
      '<circle cx="25.4" cy="23.8" r="2.4" fill="#10172b"/>' +
      '<circle cx="13.8" cy="22.9" r="0.9" fill="#ffffff"/>' +
      '<circle cx="24.6" cy="22.9" r="0.9" fill="#ffffff"/>' +
      '<path d="M18.6 26.8 L21.4 26.8 L20 28.4 Z" fill="#ff8ea4"/>' +
      /* Racing Scarf Collar */
      '<path d="M10.5 32.5 Q20 36.2 29.5 32.5 L28.2 37.2 Q20 39.2 11.8 37.2 Z" fill="' +
      scarf +
      '" stroke="#10172b" stroke-width="1.2"/>' +
      '</svg>'
    );
  }

  function buildMiniHumanSvg(style, size, hairHex, scarfHex) {
    var isBoy = style === 'boy';
    var hair = isValidHex(hairHex) ? hairHex : (isBoy ? '#2e8ff5' : '#ff6b9d');
    var scarf = isValidHex(scarfHex) ? scarfHex : '#e41c24';
    var sz = size || 20;
    var topGear = isBoy
      ? '<rect x="10" y="12.5" width="20" height="4.2" rx="2.1" fill="#1b263b" stroke="#ffd548" stroke-width="1.2"/><rect x="12" y="13.6" width="16" height="2" rx="1" fill="#38e4ff"/>'
      : '<path d="M8 14 L11.5 6.5 L15.5 12 Z" fill="#202a40" stroke="#ffd548" stroke-width="1.2"/><path d="M32 14 L28.5 6.5 L24.5 12 Z" fill="#202a40" stroke="#ffd548" stroke-width="1.2"/>';
    var twinTails = isBoy
      ? ''
      : '<circle cx="7" cy="24" r="4.5" fill="' + hair + '" stroke="#10172b" stroke-width="1.5"/><circle cx="33" cy="24" r="4.5" fill="' + hair + '" stroke="#10172b" stroke-width="1.5"/>';
    return (
      '<svg viewBox="0 0 40 40" width="' +
      sz +
      '" height="' +
      sz +
      '" aria-hidden="true">' +
      twinTails +
      '<circle cx="20" cy="20" r="12.5" fill="#ffe1ca" stroke="#10172b" stroke-width="2"/>' +
      '<path d="M7.5 20 Q8 8.5 20 8 Q32 8.5 32.5 20 Q28 14.5 20 15.5 Q12 14.5 7.5 20 Z" fill="' +
      hair +
      '" stroke="#10172b" stroke-width="1.6"/>' +
      topGear +
      '<circle cx="15" cy="23" r="2.1" fill="#10172b"/>' +
      '<circle cx="25" cy="23" r="2.1" fill="#10172b"/>' +
      '<circle cx="14.3" cy="22.3" r="0.8" fill="#ffffff"/>' +
      '<circle cx="24.3" cy="22.3" r="0.8" fill="#ffffff"/>' +
      '<path d="M17.5 27.6 Q20 29.8 22.5 27.6" fill="none" stroke="#c85a68" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M10.5 32.2 Q20 35.8 29.5 32.2 L28.2 37.5 Q20 39.2 11.8 37.5 Z" fill="' +
      scarf +
      '" stroke="#10172b" stroke-width="1.2"/>' +
      '</svg>'
    );
  }

  function validAvatarUrl(url) {
    return typeof url === 'string' && url.indexOf('data:image/') === 0 ? url : null;
  }

  function getSelfPortraitUrl(roomMemberAvatar) {
    // Prefer host-cropped head-only portrait (zero keyboard!) unless user explicitly uploaded a custom photo
    var manualPhoto = S.driver && S.driver.manualUpload ? validAvatarUrl(S.driver.avatarDataUrl) : null;
    return (
      manualPhoto ||
      validAvatarUrl(roomMemberAvatar) ||
      validAvatarUrl(S.room && S.room.self && S.room.self.avatarDataUrl) ||
      validAvatarUrl(S.meta && S.meta.avatarDataUrl) ||
      validAvatarUrl(S.driver && S.driver.avatarDataUrl)
    );
  }

  function renderDriverAvatarHtml(driverObj, breedFallback, size) {
    var sz = size || 20;
    var imgUrl =
      validAvatarUrl(driverObj && driverObj.avatarDataUrl) ||
      (driverObj === S.driver && (!S.hasCustomDriver || driverObj.mode === 'avatar3d' || driverObj.mode === 'glb3d')
        ? getSelfPortraitUrl(null)
        : null);
    if (imgUrl && (!driverObj || driverObj.mode !== 'human3d')) {
      return '<img src="' + escapeHtml(imgUrl) + '" alt="" />';
    }
    if (driverObj && driverObj.mode === 'human3d') {
      return buildMiniHumanSvg(driverObj.humanStyle, sz, driverObj.hairHex, driverObj.scarfHex);
    }
    var breed = (driverObj && driverObj.breed) || breedFallback || 'black';
    var furHex = driverObj ? driverObj.furHex : '';
    var scarfHex = driverObj ? driverObj.scarfHex : '';
    return buildMiniCatSvg(breed, sz, furHex, scarfHex);
  }

  /* --------------------------------------------------- Global App State */

  var S = {
    sdk: null,
    meta: { name: '小黑猫', breed: 'black', avatarDataUrl: null },
    playerId: generatePlayerId(),
    playerName: '小黑猫',
    hasCustomName: false,
    hasCustomDriver: false,
    vpW: 0,
    vpH: 0,
    lastResizeMs: 0,
    canvasSizedOnce: false,
    lobbyRenderAccDt: 0,
    speedLineCleared: false,

    room: null,
    online: false,
    inLobbyRoom: false,
    isHost: true,
    localSeat: 0,
    myUid: '',
    roundNo: 1,
    rematchCooldownUntil: 0,
    rematchResetTimer: null,
    rematchPulseTimer: null,
    radioToastTimer: 0,
    matching: false,
    matchStartedAtMs: 0,
    matchAiFallbackSec: 8,
    aiFallbackEnabled: true,
    roomAiFill: true,
    localReady: false,
    peerReadyByUid: {},
    peerKartByUid: {},
    onlineAutoStartAtMs: 0,
    onlineAutoStartKind: '',
    onlineNoticeMsg: '',
    onlineNoticeKind: 'info',
    onlineRoomBusy: false,
    raceParticipantUids: [],
    newcomerBannerUid: '',
    newcomerBannerName: '',
    lastRoomId: '',
    lastMemberCount: 0,
    onlineTickUiMs: 0,

    selectedMapId: 'city-11',
    selectedMode: 'speed',
    selectedKartId: 'box_rookie',
    previewKartId: '',
    customBodyHex: '',
    customTrimHex: '',
    selectedLaps: 3,
    aiDifficulty: 'chill',
    autoThrottle: false, // Authentic QQ Speed PC manual throttle by default!
    typingBoost: true,

    driver: {
      mode: 'cat3d', // 'cat3d' | 'glb3d' | 'human3d' | 'avatar3d'
      breed: 'black',
      furHex: '',
      eyeHex: '',
      scarfHex: '#e41c24',
      humanStyle: 'girl',
      hairHex: '#ff6b9d',
      avatarDataUrl: null,
      customSkin: null,
      headTopProcedural3d: null,
      headTopScale: 1,
      customModel: null,
      customModelLabel: '',
      customModelFlipY: false,
    },

    lobbyOpen: true,
    lobbyTab: 'race', // 'race' | 'online' | 'garage' | 'cloud'
    garageAutoSpin: true,
    garageDragging: false,
    garagePointerId: null,
    garageLastX: 0,
    cloudReqSeq: 0,
    hostPlatform: '',
    touchUiActive: false,
    touchUiOverride: null, // null = auto detect, true/false = manual toggle
    seenTouchPointer: false,
    touchPointers: { steer: null, drift: null, brake: null },

    records: {
      bestMs: 0,
      wins: 0,
      podiums: 0,
      races: 0,
      totalCww: 0,
      highestKmh: 0,
      unlockedKarts: ['box_rookie'],
      localBestByMap: {},
    },

    race: null,
    renderer: null,
    keys: { left: false, right: false, up: false, down: false, drift: false, ctrl: false },
    pendingN2o: false,
    pendingUseItem: false,
    pendingSwapItem: false,
    pendingShiftTap: false,
    pendingMiniTap: false,
    pendingSuperTap: false,

    fxPhase: 0,
    speedLinePhase: 0,
    speedLineAlpha: 0,
    speedoPulsePhase: 0,
    trickTimer: 0,
    feedTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    lastCountdownNum: 4,
    lastTs: 0,
    physAcc: 0,
    lastNetSendMs: 0,
    lastNetSig: '',
    emaFrameMs: 16.6,
    drsScale: 1.0,
    drsBloomOn: true,
    lastDrsAdjustMs: 0,
    minimapBgCache: null,
    speedoBgCache: null,
    speedVigCache: null,
    lastCpmPollMs: 0,
    lastBoardMs: 0,
    hudBoardCache: null,
    lastScrapeMs: 0,
    lastMissileWarnMs: 0,
    resetFlashTimer: 0,
    camFlashTimer: 0,
    liveCpm: 0,
    saveTimer: 0,
    userTouched: false,
  };

  /* --------------------------------------- SDK & IndexedDB Persistence */

  function callSdk(ns, method) {
    var args = Array.prototype.slice.call(arguments, 2);
    var K = S.sdk;
    if (!K) return Promise.resolve(null);
    if (ns === 'ready' && typeof K.ready === 'function') {
      try {
        var r0 = K.ready.apply(K, args);
        return r0 && typeof r0.then === 'function' ? r0 : Promise.resolve(r0);
      } catch (e0) {
        return Promise.resolve(null);
      }
    }
    if (!K[ns] || typeof K[ns][method] !== 'function') return Promise.resolve(null);
    try {
      var res = K[ns][method].apply(K[ns], args);
      return res && typeof res.then === 'function' ? res : Promise.resolve(res);
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  var idbPromise = null;
  function openIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(function (resolve) {
      try {
        if (typeof window === 'undefined' || !window.indexedDB) {
          resolve(null);
          return;
        }
        var req = window.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          try {
            var db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          } catch (e) {}
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  function idbGet(key) {
    return openIdb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readonly');
          var req = tx.objectStore(IDB_STORE).get(key);
          req.onsuccess = function () { resolve(req.result !== undefined ? req.result : null); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function idbSet(key, val) {
    return openIdb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readwrite');
          var req = tx.objectStore(IDB_STORE).put(val, key);
          req.onsuccess = function () { resolve(true); };
          req.onerror = function () { resolve(false); };
        } catch (e) {
          resolve(false);
        }
      });
    });
  }

  function storeGet(key) {
    if (S.sdk && S.sdk.storage && typeof S.sdk.storage.get === 'function') {
      return callSdk('storage', 'get', key).then(function (val) {
        if (val !== null && val !== undefined) return val;
        return idbGet(key);
      });
    }
    return idbGet(key);
  }

  function storeSet(key, val) {
    if (S.sdk && S.sdk.storage && typeof S.sdk.storage.set === 'function') {
      return callSdk('storage', 'set', key, val).then(function () {
        return idbSet(key, val);
      });
    }
    return idbSet(key, val);
  }

  function cloneDriver(src, forPersist) {
    var d = src || S.driver;
    var mode = d.mode === 'human3d' || d.mode === 'avatar3d' || d.mode === 'glb3d' ? d.mode : 'cat3d';
    var out = {
      mode: mode,
      breed: d.breed || 'black',
      furHex: isValidHex(d.furHex) ? d.furHex : '',
      eyeHex: isValidHex(d.eyeHex) ? d.eyeHex : '',
      scarfHex: isValidHex(d.scarfHex) ? d.scarfHex : '#e41c24',
      humanStyle: d.humanStyle === 'boy' ? 'boy' : 'girl',
      hairHex: isValidHex(d.hairHex) ? d.hairHex : (d.humanStyle === 'boy' ? '#2e8ff5' : '#ff6b9d'),
      avatarDataUrl: typeof d.avatarDataUrl === 'string' && d.avatarDataUrl.indexOf('data:image/') === 0 ? d.avatarDataUrl : null,
      manualUpload: Boolean(d.manualUpload),
      customSkin: d.customSkin && typeof d.customSkin === 'object' ? d.customSkin : null,
      headTopProcedural3d: d.headTopProcedural3d && typeof d.headTopProcedural3d === 'object' ? d.headTopProcedural3d : null,
      headTopScale: typeof d.headTopScale === 'number' ? d.headTopScale : 1,
      customModel: null,
      customModelLabel: typeof d.customModelLabel === 'string' ? d.customModelLabel.slice(0, 48) : '',
      customModelFlipY: Boolean(d.customModelFlipY),
    };
    if (!forPersist && d.customModel && typeof d.customModel === 'object') {
      out.customModel = d.customModel;
    } else if (forPersist && d.customModel && d.customModel.kind === 'procedural_3d') {
      // Lightweight procedural_3d specs (~5KB JSON) persist cleanly; heavy GLB meshes reload fresh from host!
      out.customModel = d.customModel;
    } else if (forPersist && mode === 'glb3d') {
      out.mode = 'cat3d';
    }
    return out;
  }

  function buildProfileSnapshot() {
    return {
      playerId: S.playerId,
      playerName: S.playerName,
      hasCustomName: Boolean(S.hasCustomName),
      hasCustomDriver: Boolean(S.hasCustomDriver),
      selectedMapId: S.selectedMapId,
      selectedMode: S.selectedMode,
      selectedKartId: S.selectedKartId,
      customBodyHex: S.customBodyHex,
      customTrimHex: S.customTrimHex,
      selectedLaps: S.selectedLaps,
      aiDifficulty: S.aiDifficulty,
      autoThrottle: S.autoThrottle,
      typingBoost: S.typingBoost,
      aiFallbackEnabled: S.aiFallbackEnabled,
      driver: cloneDriver(S.driver, true),
      records: S.records,
    };
  }

  function saveProfileNow() {
    if (S.saveTimer) {
      clearTimeout(S.saveTimer);
      S.saveTimer = 0;
    }
    return storeSet(PROFILE_STORE_KEY, buildProfileSnapshot());
  }

  function scheduleSaveProfile() {
    if (S.saveTimer) clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(function () {
      S.saveTimer = 0;
      storeSet(PROFILE_STORE_KEY, buildProfileSnapshot());
    }, 240);
  }

  function isKartUnlocked(kartId) {
    var spec = E.KART_BY_ID[kartId];
    if (!spec) return false;
    if (!spec.unlockType || spec.unlockType === 'free') return true;
    var list = (S.records && Array.isArray(S.records.unlockedKarts)) ? S.records.unlockedKarts : [];
    if (list.indexOf(kartId) >= 0) return true;
    if (spec.unlockType === 'top3' && ((S.records.podiums || 0) > 0 || (S.records.wins || 0) > 0)) return true;
    if (spec.unlockType === 'rank1' && (S.records.wins || 0) > 0) return true;
    return false;
  }

  function ensureEquippedKartUnlocked() {
    if (!E.KART_BY_ID[S.selectedKartId] || !isKartUnlocked(S.selectedKartId)) {
      S.selectedKartId = 'box_rookie';
    }
    return S.selectedKartId;
  }

  function grantKartUnlocksForRank(rank) {
    if (!S.records) S.records = { unlockedKarts: ['box_rookie'] };
    if (!Array.isArray(S.records.unlockedKarts)) S.records.unlockedKarts = ['box_rookie'];
    if (S.records.unlockedKarts.indexOf('box_rookie') < 0) S.records.unlockedKarts.push('box_rookie');
    var newly = [];
    for (var i = 0; i < E.KARTS.length; i++) {
      var kt = E.KARTS[i];
      var meets =
        (kt.unlockType === 'top3' && rank <= 3) ||
        (kt.unlockType === 'rank1' && rank === 1);
      if (meets && S.records.unlockedKarts.indexOf(kt.id) < 0) {
        S.records.unlockedKarts.push(kt.id);
        newly.push(kt);
      }
    }
    return newly;
  }

  function loadPersistedProfile() {
    return storeGet(PROFILE_STORE_KEY).then(function (data) {
      if (S.userTouched) return false;
      if (data && typeof data === 'object') {
        if (typeof data.playerId === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(data.playerId)) {
          S.playerId = data.playerId;
        }
        if (typeof data.playerName === 'string' && data.playerName.trim()) {
          S.playerName = sanitizePlayerName(data.playerName);
        }
        if (typeof data.hasCustomName === 'boolean') S.hasCustomName = data.hasCustomName;
        // Driver always mirrors the user's current active desktop typing character!
        S.hasCustomDriver = false;
        if (data.selectedMapId && E.MAP_BY_ID[data.selectedMapId]) S.selectedMapId = data.selectedMapId;
        if (data.selectedMode === 'item' || data.selectedMode === 'speed') S.selectedMode = data.selectedMode;
        if (isValidHex(data.customBodyHex)) S.customBodyHex = data.customBodyHex;
        if (isValidHex(data.customTrimHex)) S.customTrimHex = data.customTrimHex;
        if (data.selectedLaps) S.selectedLaps = clamp(Number(data.selectedLaps) || 3, 1, 5);
        if (data.aiDifficulty && E.AI_DIFFICULTIES[data.aiDifficulty]) S.aiDifficulty = data.aiDifficulty;
        if (typeof data.autoThrottle === 'boolean') S.autoThrottle = data.autoThrottle;
        if (typeof data.typingBoost === 'boolean') S.typingBoost = data.typingBoost;
        if (typeof data.aiFallbackEnabled === 'boolean') S.aiFallbackEnabled = data.aiFallbackEnabled;
        if (data.records && typeof data.records === 'object') {
          var savedUnlocked = Array.isArray(data.records.unlockedKarts)
            ? data.records.unlockedKarts.filter(function (id) { return Boolean(E.KART_BY_ID[id]); })
            : [];
          if (savedUnlocked.indexOf('box_rookie') < 0) savedUnlocked.unshift('box_rookie');
          S.records = {
            bestMs: Number(data.records.bestMs) || 0,
            wins: Number(data.records.wins) || 0,
            podiums: Number(data.records.podiums) || 0,
            races: Number(data.records.races) || 0,
            totalCww: Number(data.records.totalCww) || 0,
            highestKmh: Number(data.records.highestKmh) || 0,
            unlockedKarts: savedUnlocked,
            localBestByMap:
              data.records.localBestByMap && typeof data.records.localBestByMap === 'object'
                ? data.records.localBestByMap
                : {},
          };
        }
        if (data.selectedKartId && E.KART_BY_ID[data.selectedKartId] && isKartUnlocked(data.selectedKartId)) {
          S.selectedKartId = data.selectedKartId;
        } else {
          S.selectedKartId = 'box_rookie';
        }
        ensureEquippedKartUnlocked();
        return true;
      }
      // Migrate legacy v4 records if present
      return storeGet(LEGACY_STORE_KEY).then(function (old) {
        if (old && typeof old === 'object') {
          S.records.bestMs = Number(old.bestMs) || 0;
          S.records.wins = Number(old.wins) || 0;
          S.records.races = Number(old.races) || 0;
          if (S.records.bestMs > 0) {
            S.records.localBestByMap['old-pipe|speed|3'] = {
              bestTotalMs: S.records.bestMs,
              bestLapMs: Math.round(S.records.bestMs / 3),
              peakKmh: 420,
              kartId: 'box_rookie',
              updatedAt: Date.now(),
            };
          }
        }
        saveProfileNow();
        return false;
      });
    });
  }

  function getCurrentLocalBestMs() {
    var key = bucketKey(S.selectedMapId, S.selectedMode, S.selectedLaps);
    var rec = S.records.localBestByMap && S.records.localBestByMap[key];
    if (rec && rec.bestTotalMs > 0) return rec.bestTotalMs;
    if (S.selectedMapId === 'old-pipe' && S.selectedMode === 'speed' && S.selectedLaps === 3 && S.records.bestMs > 0) {
      return S.records.bestMs;
    }
    return 0;
  }

  function updateBestDisplay() {
    var ms = getCurrentLocalBestMs();
    var txt = ms > 0 ? formatQqTime(ms) : "--'--\"--";
    var hb = $('hud-best');
    var lb = $('lobby-rec-badge');
    if (hb) hb.textContent = txt;
    if (lb) lb.textContent = '最佳 ' + txt;
  }

  /* ------------------------------------------------ Host SDK Cloud Leaderboard API */

  function getLeaderboardSdk() {
    var K = S.sdk || (typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null);
    return K && K.leaderboard ? K.leaderboard : null;
  }

  function submitCloudRecord(recordPayload, isLocalNewPb) {
    var banner = $('podium-cloud-banner');
    var lbSdk = getLeaderboardSdk();
    if (!lbSdk || typeof lbSdk.gpSubmit !== 'function') {
      if (banner) {
        banner.className = 'podium-cloud-banner';
        banner.textContent = isLocalNewPb
          ? '☁️ 离线本地纪录模式 · 本地新纪录已保存'
          : '☁️ 离线本地纪录模式 · 本地纪录已保存';
      }
      return Promise.resolve({ ok: false, offline: true });
    }
    if (banner) {
      banner.className = 'podium-cloud-banner';
      banner.textContent = '☁️ 正在上传最佳圈速至云端排行榜…';
    }
    var req;
    try {
      req = Promise.resolve(lbSdk.gpSubmit(recordPayload)).catch(function () {
        return { ok: false, offline: true };
      });
    } catch (e) {
      req = Promise.resolve({ ok: false, offline: true });
    }
    return req.then(function (res) {
      if (!banner) return res;
      if (res && res.ok) {
        banner.className = 'podium-cloud-banner is-ok';
        var rankTxt = '全球第 ' + res.global_rank + ' / ' + res.total_players + ' 名';
        if (res.is_new_pb) {
          banner.textContent = '✅ 已同步云端 · 🎉 刷新个人最佳 · ' + rankTxt;
        } else if (res.personal_best && res.personal_best.best_total_ms) {
          banner.textContent =
            '✅ 已同步云端 · 个人最佳 ' + formatQqTime(res.personal_best.best_total_ms) + ' · ' + rankTxt;
        } else {
          banner.textContent = '✅ 已同步云端 · ' + rankTxt;
        }
      } else {
        banner.className = 'podium-cloud-banner';
        banner.textContent = isLocalNewPb
          ? '☁️ 离线本地纪录模式 · 本地新纪录已保存'
          : '☁️ 离线本地纪录模式 · 本地纪录已保存';
      }
      return res;
    });
  }

  function renderLocalCloudFallback(mapId, mode, laps) {
    var mapSpec = getMapSpec(mapId);
    var statusEl = $('cloud-status-line');
    var statsEl = $('cloud-my-stats');
    var listEl = $('cloud-lb-list');
    var key = bucketKey(mapId, mode, laps);
    var locRec = S.records.localBestByMap && S.records.localBestByMap[key];

    if (statusEl) {
      statusEl.textContent = '☁️ 离线本地纪录模式 · ' + mapSpec.name + '（连接 kurocat.org 后自动同步全球榜）';
    }
    if (statsEl) {
      statsEl.textContent =
        '本地累计 ' +
        S.records.races +
        ' 局 · ' +
        S.records.wins +
        ' 冠 · ' +
        S.records.totalCww +
        ' 次 CWW' +
        (locRec ? ' · 本图最佳 ' + formatQqTime(locRec.bestTotalMs) : '');
    }
    if (!listEl) return;
    if (locRec && locRec.bestTotalMs > 0) {
      var kt = E.KART_BY_ID[locRec.kartId] || E.KARTS[0];
      listEl.innerHTML =
        '<div class="cloud-row is-head"><span>#</span><span>车手</span><span>战车</span><span>总用时</span><span>最快圈</span><span>极速</span></div>' +
        '<div class="cloud-row is-me">' +
        '<span>🥇</span>' +
        '<span>' + escapeHtml(S.playerName) + ' (本地)</span>' +
        '<span>' + escapeHtml(kt.name.split('·')[0]) + '</span>' +
        '<span>' + formatQqTime(locRec.bestTotalMs) + '</span>' +
        '<span>' + formatQqTime(locRec.bestLapMs || Math.round(locRec.bestTotalMs / laps)) + '</span>' +
        '<span>' + (locRec.peakKmh || 0) + '</span>' +
        '</div>';
    } else {
      listEl.innerHTML =
        '<div class="cloud-row"><span style="grid-column:1 / -1;text-align:center;color:#9ecbff;">🏁 离线本地模式：完成一局《' +
        escapeHtml(mapSpec.name) +
        '》即可记录本地圈速！</span></div>';
    }
  }

  function fetchCloudLeaderboard() {
    var mapSel = $('cloud-map-sel');
    var modeSel = $('cloud-mode-sel');
    var lapsSel = $('cloud-laps-sel');
    var mapId = (mapSel && mapSel.value) || S.selectedMapId;
    var mode = (modeSel && modeSel.value) || S.selectedMode;
    var laps = clamp(Number(lapsSel && lapsSel.value) || S.selectedLaps, 1, 5);
    var mapSpec = getMapSpec(mapId);

    var reqId = ++S.cloudReqSeq;
    var lbSdk = getLeaderboardSdk();
    if (!lbSdk || typeof lbSdk.gpGet !== 'function') {
      renderLocalCloudFallback(mapId, mode, laps);
      return Promise.resolve({ ok: false, offline: true });
    }

    var statusEl = $('cloud-status-line');
    if (statusEl) statusEl.textContent = '☁️ 正在同步《' + mapSpec.name + '》云端车神榜…';

    var req;
    try {
      req = Promise.resolve(
        lbSdk.gpGet({
          map_id: mapId,
          mode: mode,
          laps: laps,
          player_id: S.playerId,
          limit: 20,
        })
      ).catch(function () {
        return { ok: false, offline: true };
      });
    } catch (e) {
      req = Promise.resolve({ ok: false, offline: true });
    }

    return req.then(function (res) {
      if (reqId !== S.cloudReqSeq) return;
      if (!res || !res.ok) {
        renderLocalCloudFallback(mapId, mode, laps);
        return;
      }

      var statsEl = $('cloud-my-stats');
      var listEl = $('cloud-lb-list');
      var prof = res.profile;
      var me = res.me;

      if (statusEl) {
        statusEl.textContent =
          '☁️ 云端圈速榜 · ' +
          mapSpec.name +
          ' · ' +
          (mode === 'item' ? '道具赛' : '竞速赛') +
          ' ' +
          laps +
          '圈 · 共 ' +
          (res.total_players || 0) +
          ' 位车手';
      }

      if (statsEl) {
        var races = prof ? prof.total_races : S.records.races;
        var wins = prof ? prof.total_wins : S.records.wins;
        var cww = prof ? prof.total_cww : S.records.totalCww;
        var myTxt = '累计 ' + races + ' 局 · ' + wins + ' 冠 · ' + cww + ' 次 CWW';
        if (me && me.best_total_ms) {
          myTxt += ' · 本图最佳 ' + formatQqTime(me.best_total_ms) + ' (#' + me.global_rank + ')';
        }
        statsEl.textContent = myTxt;
      }

      if (!listEl) return;
      var top = Array.isArray(res.top) ? res.top : [];
      if (top.length === 0) {
        listEl.innerHTML =
          '<div class="cloud-row"><span style="grid-column:1 / -1;text-align:center;color:#9ecbff;">🏁 《' +
          escapeHtml(mapSpec.name) +
          '》该组别暂无上榜成绩，立即发车争夺全球第 1！</span></div>';
        return;
      }

      var medals = ['🥇', '🥈', '🥉'];
      var html =
        '<div class="cloud-row is-head"><span>名次</span><span>车手</span><span>战车</span><span>总用时</span><span>最快圈</span><span>极速</span></div>';
      for (var i = 0; i < top.length; i++) {
        var row = top[i];
        var isMe = row.player_id === S.playerId;
        var kt = E.KART_BY_ID[row.kart_id] || E.KARTS[0];
        var dIcon = row.driver_mode === 'human3d' ? '🧑' : row.driver_mode === 'avatar3d' ? '🖼️' : '🐱';
        html +=
          '<div class="cloud-row' +
          (isMe ? ' is-me' : '') +
          '">' +
          '<span>' + (medals[row.rank - 1] || ('#' + row.rank)) + '</span>' +
          '<span>' + dIcon + ' ' + escapeHtml(row.player_name) + (isMe ? ' (你)' : '') + '</span>' +
          '<span>' + escapeHtml(kt.name.split('·')[0]) + '</span>' +
          '<span>' + formatQqTime(row.best_total_ms) + '</span>' +
          '<span>' + formatQqTime(row.best_lap_ms) + '</span>' +
          '<span>' + (row.peak_kmh || 0) + '</span>' +
          '</div>';
      }
      listEl.innerHTML = html;
    });
  }

  /* --------------------------------------------------- Online Room Sync */

  function extractMembers(room) {
    if (!room) return [];
    if (Array.isArray(room.members) && room.members.length > 0) return room.members.slice(0, 4);
    var arr = [];
    if (room.self) {
      arr.push({
        seat: room.role === 'guest' ? 1 : 0,
        uid: room.self.uid || 'self',
        nick: room.self.nick || S.playerName || S.meta.name,
        breed: room.self.breed || S.driver.breed || S.meta.breed,
        isSelf: true,
        isHost: room.role !== 'guest',
      });
    }
    if (room.peer) {
      arr.push({
        seat: room.role === 'guest' ? 0 : 1,
        uid: room.peer.uid || 'peer',
        nick: room.peer.nick || '好友猫',
        breed: room.peer.breed || 'orange-tabby',
        isSelf: false,
        isHost: room.role === 'guest',
      });
    }
    arr.sort(function (a, b) { return (a.seat || 0) - (b.seat || 0); });
    return arr;
  }

  function copyTextSafe(text) {
    var val = String(text || '').trim();
    if (!val) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(val).then(
        function () { return true; },
        function () { return fallbackCopyText(val); }
      );
    }
    return Promise.resolve(fallbackCopyText(val));
  }

  function fallbackCopyText(val) {
    try {
      var ta = document.createElement('textarea');
      ta.value = val;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  function normalizeRoomCodeInput(raw) {
    var s = String(raw || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
    if (!s) return '';
    if (/^[A-Z0-9]{4}$/.test(s)) return 'KCR-' + s;
    if (/^KCR[A-Z0-9]{4}$/.test(s)) return 'KCR-' + s.slice(3);
    return s;
  }

  function buildBreedCatAvatarSvg(breed) {
    var b = BREED_MINI[breed] || BREED_MINI.black;
    return (
      '<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">' +
      '<polygon points="14,27 19,10 30,21" fill="' + b.fur + '" stroke="#0d162c" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="50,27 45,10 34,21" fill="' + b.fur + '" stroke="#0d162c" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="18,24 21,15 27,21" fill="' + b.inner + '"/>' +
      '<polygon points="46,24 43,15 37,21" fill="' + b.inner + '"/>' +
      '<ellipse cx="32" cy="36" rx="19" ry="16" fill="' + b.fur + '" stroke="#0d162c" stroke-width="2.2"/>' +
      '<circle cx="25" cy="34" r="3.1" fill="#34f5c5"/><circle cx="39" cy="34" r="3.1" fill="#34f5c5"/>' +
      '<circle cx="26" cy="33" r="1.1" fill="#ffffff"/><circle cx="40" cy="33" r="1.1" fill="#ffffff"/>' +
      '<path d="M29,40 Q32,43 35,40" fill="none" stroke="' + b.inner + '" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="17" y="48" width="30" height="7" rx="3.5" fill="' + b.scarf + '" stroke="#0d162c" stroke-width="1.6"/>' +
      '</svg>'
    );
  }

  function setOnlineNotice(msg, kind) {
    S.onlineNoticeMsg = msg || '';
    S.onlineNoticeKind = kind || 'info';
    renderOnlineNoticeOnly();
  }

  function clearOnlineAutoStart() {
    S.onlineAutoStartAtMs = 0;
    S.onlineAutoStartKind = '';
  }

  function broadcastLobbyReady() {
    if (!S.online) return;
    sendNet(E.makeLobbyReadyPacket(S.localReady, S.selectedKartId));
  }

  function broadcastLobbyConfig() {
    if (!S.online || !S.isHost) return;
    sendNet(
      E.makeLobbyConfigPacket(
        S.selectedMapId,
        S.selectedMode,
        S.selectedLaps,
        S.roomAiFill,
        S.aiDifficulty
      )
    );
  }

  function showHudNewcomerStrip(uid, name) {
    S.newcomerBannerUid = uid || '';
    S.newcomerBannerName = name || '新车手';
    var strip = $('hud-newcomer-strip');
    var txt = $('hud-newcomer-text');
    var restartBtn = $('btn-hud-newcomer-restart');
    if (!strip || !txt) return;
    txt.textContent = S.isHost
      ? '🐱 新车手「' + S.newcomerBannerName + '」加入车房！'
      : '🐱 新车手「' + S.newcomerBannerName + '」已进车房，等待房主拉车~';
    if (restartBtn) restartBtn.hidden = !S.isHost;
    strip.hidden = false;
  }

  function hideHudNewcomerStrip() {
    S.newcomerBannerUid = '';
    S.newcomerBannerName = '';
    if ($('hud-newcomer-strip')) $('hud-newcomer-strip').hidden = true;
  }

  function evaluateAllReadyCountdown() {
    if (!S.inLobbyRoom || !S.lobbyOpen || !S.online || S.onlineRoomBusy) {
      if (S.onlineAutoStartKind === 'all_ready') clearOnlineAutoStart();
      return;
    }
    var members = extractMembers(S.room);
    var guestCount = 0;
    var readyGuests = 0;
    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      if (m.isHost) continue;
      guestCount += 1;
      var isReady = m.isSelf ? S.localReady : Boolean(S.peerReadyByUid[m.uid]);
      if (isReady) readyGuests += 1;
    }
    if (guestCount > 0 && readyGuests === guestCount) {
      if (S.onlineAutoStartKind !== 'all_ready') {
        S.onlineAutoStartKind = 'all_ready';
        S.onlineAutoStartAtMs = Date.now() + 3000;
        Audio.play('click');
      }
    } else if (S.onlineAutoStartKind === 'all_ready') {
      clearOnlineAutoStart();
    }
  }

  function syncMatchState(ms) {
    var nextMatching = Boolean(ms && ms.matching);
    var wasMatching = S.matching;
    S.matching = nextMatching;
    if (nextMatching) {
      var started = Number(ms && ms.startedAtMs);
      if (Number.isFinite(started) && started > 0) {
        S.matchStartedAtMs = started;
      } else if (!wasMatching || !S.matchStartedAtMs) {
        S.matchStartedAtMs = Date.now();
      }
      if (S.onlineNoticeKind === 'error') {
        S.onlineNoticeMsg = '';
        S.onlineNoticeKind = 'info';
      }
    } else {
      S.matchStartedAtMs = 0;
    }
    updateOnlineTabBadge();
    renderOnlinePane();
    updateStartCtaSub();
  }

  function updateOnlineTabBadge() {
    var badge = $('online-tab-badge');
    if (!badge) return;
    if (S.matching) {
      badge.textContent = '匹配中';
      badge.className = 'tab-live-badge is-matching';
      badge.hidden = false;
    } else if (S.inLobbyRoom && S.room) {
      var members = extractMembers(S.room);
      var cap = S.room.capacity || 4;
      badge.textContent = members.length + '/' + cap;
      badge.className = 'tab-live-badge';
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  function syncRoomState(room) {
    var prevRoomId = S.lastRoomId;
    var prevCount = S.lastMemberCount;
    S.room = room || null;
    var members = extractMembers(room);
    var isGameLobby = Boolean(room && room.roomMode === 'game_lobby');
    S.inLobbyRoom = Boolean(room && (isGameLobby || members.length >= 2));
    S.online = Boolean(room && members.length >= 2);
    var localSeat = 0;
    var selfMemberHost = null;
    var selfUid = (room && room.self && room.self.uid) || '';
    var aliveUids = {};
    for (var i = 0; i < members.length; i++) {
      if (members[i].isSelf) {
        localSeat = i;
        if (members[i].uid) selfUid = members[i].uid;
        if (typeof members[i].isHost === 'boolean') selfMemberHost = members[i].isHost;
      }
      if (members[i].uid) aliveUids[members[i].uid] = true;
    }
    S.myUid = selfUid || S.playerId || '';
    if (!S.inLobbyRoom) {
      S.isHost = true;
    } else if (selfMemberHost !== null) {
      S.isHost = selfMemberHost;
    } else if (members.length === 1 && isGameLobby) {
      S.isHost = true;
    } else {
      S.isHost = room.role !== 'guest';
    }
    S.localSeat = localSeat;

    // Prune stale ready/kart state for departed members
    var pKeys = Object.keys(S.peerReadyByUid);
    for (var pi = 0; pi < pKeys.length; pi++) {
      if (!aliveUids[pKeys[pi]]) delete S.peerReadyByUid[pKeys[pi]];
    }
    var kKeys = Object.keys(S.peerKartByUid);
    for (var ki = 0; ki < kKeys.length; ki++) {
      if (!aliveUids[kKeys[ki]]) delete S.peerKartByUid[kKeys[ki]];
    }

    var nextRoomId = (room && room.roomId) || '';
    var enteredNewRoom = Boolean(S.inLobbyRoom && nextRoomId && nextRoomId !== prevRoomId);
    var memberJoined = Boolean(S.inLobbyRoom && !enteredNewRoom && members.length > prevCount);
    var inActiveRace = Boolean(!S.lobbyOpen && S.race && (S.race.phase === 'racing' || S.race.phase === 'countdown'));

    if (!S.inLobbyRoom) {
      S.localReady = false;
      S.peerReadyByUid = {};
      S.peerKartByUid = {};
      S.onlineRoomBusy = false;
      clearOnlineAutoStart();
      hideHudNewcomerStrip();
    } else if (enteredNewRoom) {
      S.matching = false;
      S.matchStartedAtMs = 0;
      S.localReady = false;
      S.peerReadyByUid = {};
      S.peerKartByUid = {};
      S.onlineRoomBusy = false;
      S.onlineNoticeMsg = '';
      S.onlineNoticeKind = 'info';
      clearOnlineAutoStart();
      hideHudNewcomerStrip();

      if (isGameLobby && S.lobbyOpen && S.lobbyTab !== 'online') {
        setLobbyTab('online');
      }

      if (isGameLobby && room.aiBackfill && members.length === 1 && S.lobbyOpen) {
        S.onlineAutoStartKind = 'ai_backfill';
        S.onlineAutoStartAtMs = Date.now() + 2600;
      }

      if (S.online) {
        broadcastLobbyReady();
        if (S.isHost && S.lobbyOpen) broadcastLobbyConfig();
      }
    } else if (memberJoined) {
      if (S.onlineAutoStartKind === 'ai_backfill' || S.onlineAutoStartKind === 'all_ready') {
        clearOnlineAutoStart();
      }
      broadcastLobbyReady();
      if (S.isHost) {
        if (inActiveRace) {
          sendNet(E.makeLobbyBusyPacket(S.selectedMapId, S.selectedMode, S.selectedLaps));
        } else {
          broadcastLobbyConfig();
        }
      }
      if (inActiveRace) {
        for (var ni = 0; ni < members.length; ni++) {
          var nm = members[ni];
          if (nm.uid && S.raceParticipantUids.indexOf(nm.uid) < 0) {
            showHudNewcomerStrip(nm.uid, nm.nick || '新车手');
            Audio.play('notice');
            break;
          }
        }
      } else {
        setOnlineNotice('🎉 新车手加入车房（' + members.length + '/' + (room.capacity || 4) + '）！', 'info');
      }
    }

    S.lastRoomId = S.inLobbyRoom ? nextRoomId : '';
    S.lastMemberCount = S.inLobbyRoom ? members.length : 0;

    evaluateAllReadyCountdown();

    if ($('btn-invite')) $('btn-invite').hidden = !S.online;
    if ($('btn-lobby-invite')) $('btn-lobby-invite').hidden = !S.online;
    var subEl = $('lobby-room-sub');
    if (subEl) {
      if (S.inLobbyRoom && room) {
        var codePart = room.roomCode ? ' · 房码 ' + room.roomCode : '';
        subEl.textContent =
          '🌐 联机车房（' + members.length + '/' + (room.capacity || 4) + ' 猫' + codePart +
          (S.roomAiFill ? '）· 空位由 AI 车神补齐，房主可调模式/赛道/圈数/AI！' : '）· 纯真猫对战（已关闭 AI 补位），房主可随时调整规则！');
      } else if (S.matching) {
        subEl.textContent = S.aiFallbackEnabled
          ? '🔍 正在匹配猫猫飞车联机对手（8 秒无真猫自动 AI 兜底，真人随时补位）…'
          : '🔍 正在匹配猫猫飞车联机对手（纯真猫等待，不自动 AI 兜底）…';
      } else {
        subEl.textContent = '👤 单机畅玩 1+3 AI 或点「🌐 联机匹配」2–4 猫同飙（独立匹配池 · 不传猫上桌面）！';
      }
    }

    updateOnlineTabBadge();
    renderOnlinePane();
    updateStartCtaSub();
  }

  function buildPlayersRoster() {
    var players = [];
    var drv = cloneDriver(S.driver);
    var localDisplayName = S.playerName || S.meta.name || '小黑猫';
    if (S.online && S.room) {
      var members = extractMembers(S.room);
      for (var i = 0; i < members.length && i < 4; i++) {
        var m = members[i];
        var isLocal = Boolean(m.isSelf || i === S.localSeat);
        var remoteKart = (m.uid && S.peerKartByUid[m.uid] && E.KART_BY_ID[S.peerKartByUid[m.uid]])
          ? S.peerKartByUid[m.uid]
          : E.KARTS[i % E.KARTS.length].id;
        players.push({
          seat: i,
          uid: m.uid || ('m' + i),
          name: isLocal ? (m.nick || localDisplayName) : (m.nick || '好友猫'),
          breed: isLocal ? drv.breed : (m.breed || 'orange-tabby'),
          driver: isLocal ? drv : null,
          avatarDataUrl: isLocal ? drv.avatarDataUrl : (m.avatarDataUrl || null),
          kartId: isLocal ? S.selectedKartId : remoteKart,
          isHuman: true,
          isLocal: isLocal,
          isAi: false,
        });
      }
    } else {
      players.push({
        seat: 0,
        uid: 'local',
        name: localDisplayName,
        breed: drv.breed,
        driver: drv,
        avatarDataUrl: drv.avatarDataUrl,
        kartId: S.selectedKartId,
        isHuman: true,
        isLocal: true,
        isAi: false,
      });
    }
    return players;
  }

  function sendNet(payload) {
    if (!S.online) return;
    callSdk('visit', 'send', payload);
  }

  function getLocalRacer() {
    if (!S.race || !S.race.racers) return null;
    for (var i = 0; i < S.race.racers.length; i++) {
      if (S.race.racers[i].isLocal) return S.race.racers[i];
    }
    return S.race.racers[0];
  }

  function applyLocalCustomToRace() {
    var local = getLocalRacer();
    if (!local) return;
    ensureEquippedKartUnlocked();
    var showKartId = (S.lobbyOpen && S.lobbyTab === 'garage' && S.previewKartId && E.KART_BY_ID[S.previewKartId])
      ? S.previewKartId
      : S.selectedKartId;
    var isPreviewLocked = showKartId !== S.selectedKartId;
    local.name = S.playerName || S.meta.name || '小黑猫';
    local.kartId = showKartId;
    local.customBodyHex = isPreviewLocked ? '' : (S.customBodyHex || '');
    local.customTrimHex = isPreviewLocked ? '' : (S.customTrimHex || '');
    local.breed = S.driver.breed || S.meta.breed || 'black';
    local.driver = cloneDriver(S.driver);
    local.avatarDataUrl = getSelfPortraitUrl(null) || null;
  }

  function snapLocalToGarageShowroom() {
    if (!S.race || !S.race.track) return;
    var local = getLocalRacer();
    if (!local) return;
    var trk = S.race.track;
    var startSample = trk.samples[trk.startIndex] || trk.samples[0];
    local.s = startSample ? startSample.s : trk.startS;
    local.lat = 0;
    local.speed = 0;
    local.driftYaw = 0;
    local.driftSlip = 0;
    local.driftAngle = 0;
    local.drifting = false;
    local.driftTier = 0;
    local.steerVisual = 0;
    local.airY = 0;
    local.isAirborne = false;
    var wp = E.trackToWorld(trk, local.s, 0, 0);
    local.groundY = wp.y;
    local.worldX = wp.x;
    local.worldY = wp.y;
    local.worldZ = wp.z;
    local.worldYaw = wp.frame.yaw;
    local.worldPitch = 0;
    local.worldRoll = 0;
    applyLocalCustomToRace();
  }

  /* --------------------------------------------------- Race Lifecycle */

  function ensureRenderer(track) {
    ensureTrackMapId(track, S.selectedMapId);
    if (!S.renderer) {
      var canvas = $('gp-canvas');
      S.renderer = G3D.createRenderer(canvas, track, E.KARTS);
    } else if (S.renderer.getMapId() !== track.mapId) {
      S.renderer.setTrack(track);
    }
  }

  function detectTouchUi() {
    if (S.touchUiOverride !== null) return Boolean(S.touchUiOverride);
    if (S.hostPlatform === 'android' || S.hostPlatform === 'ios') return true;
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony/i.test(ua)) return true;
    var coarse = false;
    var anyCoarse = false;
    var fineHover = false;
    try {
      if (window.matchMedia) {
        coarse = window.matchMedia('(pointer: coarse)').matches;
        anyCoarse = window.matchMedia('(any-pointer: coarse)').matches;
        fineHover = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
      }
    } catch (e) {}
    var hasTouch = ('ontouchstart' in window) || ((navigator.maxTouchPoints || 0) > 0);
    var w = S.vpW || window.innerWidth || 960;
    var h = S.vpH || window.innerHeight || 620;
    var isCompactLandscapePhone = h <= 520 && w <= 1024;
    if (coarse) return true;
    if (S.seenTouchPointer) return true;
    if ((hasTouch || anyCoarse) && (!fineHover || isCompactLandscapePhone)) return true;
    return false;
  }

  function releaseAllTouchControls() {
    S.touchPointers.steer = null;
    S.touchPointers.drift = null;
    S.touchPointers.brake = null;
    S.keys.left = false;
    S.keys.right = false;
    S.keys.down = false;
    S.keys.drift = false;
    var ids = [
      'touch-left',
      'touch-right',
      'touch-drift',
      'touch-mini',
      'touch-n2o',
      'touch-brake',
      'touch-swap',
      'touch-reset',
    ];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) el.classList.remove('is-pressed');
    }
  }

  function syncTouchUiState() {
    var nextActive = detectTouchUi();
    S.touchUiActive = nextActive;
    var app = $('gp-app');
    if (app) app.classList.toggle('is-touch-ui', nextActive);

    var toggleBtn = $('btn-touch-toggle');
    if (toggleBtn) {
      var showToggle = nextActive || S.touchUiOverride !== null;
      toggleBtn.hidden = !showToggle;
      toggleBtn.classList.toggle('is-on', nextActive);
      toggleBtn.setAttribute('aria-pressed', String(nextActive));
    }

    var tlTip = $('tl-tip');
    if (tlTip) {
      tlTip.innerHTML = nextActive ? '亮绿点 🔥小喷 超级起步' : '亮绿按 <kbd>↑</kbd> 超级起步';
    }

    var gshPill = document.querySelector('#garage-stage-hint .gsh-pill');
    if (gshPill) {
      gshPill.textContent = nextActive
        ? '👆 左侧单指拖动 360° 观赏 3D 战车'
        : '🖱️ 左侧拖动 360° 旋转观赏 3D 战车与座舱车手';
    }

    if (!nextActive) {
      releaseAllTouchControls();
      if ($('touch-controls')) $('touch-controls').hidden = true;
    }

    if (typeof syncSettingsUi === 'function') {
      syncSettingsUi();
    }
  }

  function updateTouchControlsHud(local, isItemMode, canAirBoost, showMiniPrompt) {
    var wrap = $('touch-controls');
    if (!wrap) return;

    var modalBlocking = Boolean(
      ($('podium-overlay') && !$('podium-overlay').hidden) ||
      ($('help-overlay') && !$('help-overlay').hidden)
    );
    var shouldShow = Boolean(
      S.touchUiActive &&
      S.race &&
      (S.race.phase === 'countdown' || S.race.phase === 'racing') &&
      !S.lobbyOpen &&
      !modalBlocking
    );

    if (!shouldShow) {
      if (!wrap.hidden) {
        wrap.hidden = true;
        releaseAllTouchControls();
      }
      return;
    }

    if (wrap.hidden) wrap.hidden = false;

    // Drift glowing aura synced to actual drift state
    var driftBtn = $('touch-drift');
    if (driftBtn) {
      driftBtn.classList.toggle('is-drifting', Boolean(local.drifting || S.keys.drift));
    }

    // Mini-Boost / Double-Boost / Air-Boost / Super-Start dynamic gold pulse
    var isSuperStartReady = Boolean(
      (S.race.phase === 'countdown' && S.race.countdown <= 0.55) ||
      (S.race.phase === 'racing' && S.race.goBannerTimer > 0.72 && !S.race.superStartChecked)
    );
    var cwwReady = Boolean(showMiniPrompt && !isItemMode && (local.n2oTimer > 0.05 || local.n2oTanks >= 1));
    var miniActive = Boolean(canAirBoost || showMiniPrompt || isSuperStartReady);

    var miniBtn = $('touch-mini');
    var miniIco = $('touch-mini-ico');
    var miniLbl = $('touch-mini-lbl');
    if (miniBtn) {
      miniBtn.classList.toggle('is-ready', miniActive);
      miniBtn.classList.toggle('is-cww', cwwReady);
      miniBtn.classList.toggle('is-idle', !miniActive);
    }
    if (miniIco && miniLbl) {
      if (canAirBoost) {
        miniIco.textContent = '✈️';
        miniLbl.textContent = '空喷!';
      } else if (isSuperStartReady) {
        miniIco.textContent = '🚀';
        miniLbl.textContent = '起步!';
      } else if (showMiniPrompt && local.n2oTimer > 0.05) {
        miniIco.textContent = '⚡';
        miniLbl.textContent = 'CWW!';
      } else if (showMiniPrompt && local.miniBoostUsed >= 1) {
        miniIco.textContent = '🔥';
        miniLbl.textContent = '双喷!';
      } else if (showMiniPrompt) {
        miniIco.textContent = '🔥';
        miniLbl.textContent = '小喷!';
      } else {
        miniIco.textContent = '🔥';
        miniLbl.textContent = '小喷';
      }
    }

    // N2O / Item Use button + Item Swap button
    var n2oBtn = $('touch-n2o');
    var n2oIco = $('touch-n2o-ico');
    var n2oLbl = $('touch-n2o-lbl');
    var n2oBadge = $('touch-n2o-badge');
    var swapBtn = $('touch-swap');
    var swapIco = $('touch-swap-ico');

    if (isItemMode) {
      var items = local.items || [];
      var sp0 = items[0] ? E.ITEM_BY_ID[items[0]] : null;
      var sp1 = items[1] ? E.ITEM_BY_ID[items[1]] : null;
      if (n2oBtn) {
        n2oBtn.classList.add('is-item-mode');
        n2oBtn.classList.toggle('is-ready', Boolean(sp0));
        n2oBtn.classList.remove('is-boosting');
        n2oBtn.classList.toggle('is-idle', !sp0);
      }
      if (n2oIco) n2oIco.textContent = sp0 ? sp0.icon : '🎁';
      if (n2oLbl) n2oLbl.textContent = sp0 ? sp0.name : '道具';
      if (n2oBadge) {
        n2oBadge.hidden = items.length < 2;
        if (items.length >= 2) n2oBadge.textContent = String(items.length);
      }
      if (swapBtn) {
        swapBtn.hidden = !sp1;
        if (swapIco) swapIco.textContent = sp1 ? sp1.icon : '⇄';
      }
    } else {
      var tanks = local.n2oTanks || 0;
      var activeBoost = Boolean(local.n2oTimer > 0 || local.boostType === 'cww' || local.boostType === 'wcw');
      if (n2oBtn) {
        n2oBtn.classList.remove('is-item-mode');
        n2oBtn.classList.toggle('is-ready', tanks >= 1 && !activeBoost);
        n2oBtn.classList.toggle('is-boosting', activeBoost);
        n2oBtn.classList.toggle('is-idle', tanks <= 0 && !activeBoost);
      }
      if (n2oIco) n2oIco.textContent = '⚡';
      if (n2oLbl) n2oLbl.textContent = 'N₂O';
      if (n2oBadge) {
        n2oBadge.hidden = tanks <= 0;
        if (tanks > 0) n2oBadge.textContent = String(tanks);
      }
      if (swapBtn) swapBtn.hidden = true;
    }
  }

  function clearHeldKeys() {
    releaseAllTouchControls();
    S.keys.up = false;
    S.keys.ctrl = false;
  }

  function startNewRace(opts) {
    var mapId = (opts && opts.mapId && E.MAP_BY_ID[opts.mapId]) ? opts.mapId : S.selectedMapId;
    var mode = (opts && (opts.mode === 'item' || opts.mode === 'speed')) ? opts.mode : S.selectedMode;
    var laps = (opts && opts.laps) || S.selectedLaps || 3;
    var seed = (opts && opts.seed) || ((Date.now() % 89999) + 10000);
    var broadcast = opts && opts.broadcast;

    ensureEquippedKartUnlocked();
    S.previewKartId = '';
    S.selectedMapId = mapId;
    S.selectedMode = mode;
    S.selectedLaps = clamp(Number(laps) || 3, 1, 5);
    S.lobbyOpen = false;
    S.trickTimer = 0;
    S.comboCount = 0;
    S.comboTimer = 0;
    if (typeof Audio.playRadioForMap === 'function') {
      Audio.playRadioForMap(mapId, false);
    }
    S.shakeTimer = 0;
    S.speedLineAlpha = 0;
    S.lastCountdownNum = 4;
    S.pendingN2o = false;
    S.pendingUseItem = false;
    S.pendingSwapItem = false;
    S.pendingShiftTap = false;
    S.pendingMiniTap = false;
    S.pendingSuperTap = false;
    clearOnlineAutoStart();
    S.onlineRoomBusy = false;
    S.localReady = false;
    S.peerReadyByUid = {};
    hideHudNewcomerStrip();

    var roster = buildPlayersRoster();
    S.raceParticipantUids = [];
    for (var rpi = 0; rpi < roster.length; rpi++) {
      if (roster[rpi].isHuman && roster[rpi].uid) {
        S.raceParticipantUids.push(roster[rpi].uid);
      }
    }

    var useAiFill = S.inLobbyRoom
      ? (opts && typeof opts.aiFill === 'boolean' ? opts.aiFill : S.roomAiFill)
      : true;
    var useAiDiff = (opts && opts.aiDifficulty && E.AI_DIFFICULTIES[opts.aiDifficulty])
      ? opts.aiDifficulty
      : S.aiDifficulty;

    S.race = E.createRaceState({
      mapId: S.selectedMapId,
      mode: S.selectedMode,
      laps: S.selectedLaps,
      seed: seed,
      players: roster,
      aiFill: useAiFill,
      aiDifficulty: useAiDiff,
      autoThrottle: S.autoThrottle,
      typingBoostEnabled: S.typingBoost,
    });
    ensureTrackMapId(S.race.track, S.selectedMapId);
    S.physAcc = 0;
    S.lastNetSig = '';
    S.minimapBgCache = null;
    applyLocalCustomToRace();
    ensureRenderer(S.race.track);
    if (S.renderer) {
      S.renderer.setGarageView(false);
      S.renderer.resetCamera();
    }

    var mapSpec = getMapSpec(S.selectedMapId);
    if ($('minimap-caption')) $('minimap-caption').textContent = mapSpec.shortName || mapSpec.name;
    updateBestDisplay();

    $('lobby-overlay').classList.remove('is-garage-mode');
    $('lobby-overlay').hidden = true;
    $('garage-stage-hint').hidden = true;
    $('podium-overlay').hidden = true;
    resetPodiumAgainBtn(true);
    $('help-overlay').hidden = true;
    $('trick-banner').hidden = true;
    $('missile-warn').hidden = true;
    setFeed(
      '🏁 ' +
        mapSpec.name +
        ' · ' +
        (S.touchUiActive
          ? (S.selectedMode === 'item'
              ? '道具赛：左拇指滑动转向 · 右拇指漂移/放道具！'
              : '自动油门已开 · 亮绿灯点🔥起步 · 右拇指漂移/CWW四喷！')
          : (S.selectedMode === 'item'
              ? '道具赛：Ctrl 放道具 / Alt 换槽！'
              : '亮绿灯按 ↑ 超级起步 · Ctrl 释放 N2O！')),
      3.0
    );

    if (broadcast && S.online && S.isHost) {
      S.roundNo += 1;
      sendNet(
        E.makeGoPacket(
          S.selectedMapId,
          S.selectedMode,
          S.selectedLaps,
          seed,
          S.roundNo,
          useAiFill,
          useAiDiff
        )
      );
    }
  }

  function startFlyoverBackdrop() {
    S.race = E.createRaceState({
      mapId: S.selectedMapId,
      mode: S.selectedMode,
      laps: S.selectedLaps,
      seed: 202604,
      players: buildPlayersRoster(),
      aiDifficulty: S.aiDifficulty,
      autoThrottle: true,
      typingBoostEnabled: false,
    });
    S.race.phase = 'lobby';
    ensureTrackMapId(S.race.track, S.selectedMapId);
    S.physAcc = 0;
    S.lastNetSig = '';
    S.minimapBgCache = null;
    applyLocalCustomToRace();
    ensureRenderer(S.race.track);
    var mapSpec = getMapSpec(S.selectedMapId);
    if ($('minimap-caption')) $('minimap-caption').textContent = mapSpec.shortName || mapSpec.name;
    if (S.lobbyTab === 'garage') {
      snapLocalToGarageShowroom();
      if (S.renderer) S.renderer.setGarageView(true);
    } else if (S.renderer) {
      S.renderer.setGarageView(false);
      S.renderer.resetCamera();
    }
  }

  function openLobby(targetTab) {
    S.lobbyOpen = true;
    S.trickTimer = 0;
    S.speedLineAlpha = 0;
    clearHeldKeys();
    if ($('touch-controls')) $('touch-controls').hidden = true;
    clearFeed();
    $('trick-banner').hidden = true;
    $('missile-warn').hidden = true;
    $('podium-overlay').hidden = true;
    $('help-overlay').hidden = true;
    $('lobby-overlay').hidden = false;
    Audio.updateContinuous(false, 0, false, 0, 'none', false);
    if (!(Audio.isRadioSynthPreview && Audio.isRadioSynthPreview())) {
      Audio.tickBgm(0, false, false, S.selectedMapId);
    }

    if (!S.race || S.race.phase !== 'lobby' || (S.race.track && S.race.track.mapId !== S.selectedMapId)) {
      startFlyoverBackdrop();
    }
    hideHudNewcomerStrip();
    var nextTab = (targetTab === 'online' || targetTab === 'garage' || targetTab === 'cloud' || targetTab === 'race')
      ? targetTab
      : S.lobbyTab;
    setLobbyTab(nextTab || 'race');
  }

  function clearFeed() {
    S.feedTimer = 0;
    var el = $('hud-feed');
    if (el) {
      el.hidden = true;
      el.classList.remove('is-fading');
    }
  }

  function setFeed(text, duration) {
    var el = $('hud-feed');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('is-fading');
    el.hidden = false;
    S.feedTimer = typeof duration === 'number' && duration > 0 ? duration : 3.0;
  }

  function showRadioToast(text, durationMs) {
    var el = $('hud-radio-toast');
    if (!el || !text) return;
    el.textContent = text;
    el.hidden = false;
    if (S.radioToastTimer) clearTimeout(S.radioToastTimer);
    S.radioToastTimer = setTimeout(function () {
      S.radioToastTimer = 0;
      var node = $('hud-radio-toast');
      if (node) node.hidden = true;
    }, durationMs || 3800);
  }

  function resetPodiumAgainBtn(resetCooldown) {
    if (S.rematchResetTimer) {
      clearTimeout(S.rematchResetTimer);
      S.rematchResetTimer = null;
    }
    if (S.rematchPulseTimer) {
      clearTimeout(S.rematchPulseTimer);
      S.rematchPulseTimer = null;
    }
    if (resetCooldown) {
      S.rematchCooldownUntil = 0;
    }
    var btn = $('btn-podium-again');
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🏁 再飚一局';
      btn.classList.remove('is-nudge-pulse');
    }
  }

  function showTrick(label, variant) {
    var isSubtle = variant === 'subtle' || variant === 'subtle-gold';
    var isCww = variant === true || variant === 'cww';
    S.trickTimer = isSubtle ? 1.05 : 1.28;
    var el = $('trick-banner');
    if (!el) return;
    el.textContent = label;
    var cls = 'trick-banner';
    if (isCww) cls += ' is-cww';
    else if (variant === 'subtle') cls += ' is-subtle';
    else if (variant === 'subtle-gold') cls += ' is-subtle-gold';
    el.className = cls;
    el.hidden = false;
  }

  function cycleCameraWithToast() {
    if (!S.renderer) return 0;
    var mode = S.renderer.cycleCameraMode();
    S.camFlashTimer = 0.28;
    Audio.play('click');
    setFeed(CAMERA_LABELS[mode] || CAMERA_LABELS[0], 2.0);
    return mode;
  }

  /* ------------------------------------------- 3-Tab Lobby & 3D Garage UI */

  function updateGarageCamButtons(activeKey) {
    if ($('btn-gcam-front')) $('btn-gcam-front').classList.toggle('is-on', activeKey === 'front');
    if ($('btn-gcam-rear')) $('btn-gcam-rear').classList.toggle('is-on', activeKey === 'rear');
    if ($('btn-gcam-spin')) $('btn-gcam-spin').classList.toggle('is-on', activeKey === 'spin');
  }

  function setLobbyTab(tabName) {
    var tab = (tabName === 'online' || tabName === 'garage' || tabName === 'cloud') ? tabName : 'race';
    S.lobbyTab = tab;

    if ($('tab-race')) $('tab-race').classList.toggle('is-active', tab === 'race');
    if ($('tab-online')) $('tab-online').classList.toggle('is-active', tab === 'online');
    if ($('tab-garage')) $('tab-garage').classList.toggle('is-active', tab === 'garage');
    if ($('tab-cloud')) $('tab-cloud').classList.toggle('is-active', tab === 'cloud');

    if ($('pane-race')) $('pane-race').hidden = tab !== 'race';
    if ($('pane-online')) $('pane-online').hidden = tab !== 'online';
    if ($('pane-garage')) $('pane-garage').hidden = tab !== 'garage';
    if ($('pane-cloud')) $('pane-cloud').hidden = tab !== 'cloud';
    if ($('launch-foot')) $('launch-foot').hidden = tab === 'online';

    var isGarage = tab === 'garage';
    $('lobby-overlay').classList.toggle('is-garage-mode', isGarage);
    if ($('garage-stage-hint')) $('garage-stage-hint').hidden = !isGarage;

    if (isGarage) {
      if (!S.race || S.race.phase !== 'lobby') {
        startFlyoverBackdrop();
      }
      snapLocalToGarageShowroom();
      if (S.renderer) S.renderer.setGarageView(true);
      S.garageAutoSpin = true;
      updateGarageCamButtons('spin');
      renderGarageAll();
    } else {
      S.previewKartId = '';
      applyLocalCustomToRace();
      if (S.renderer) {
        S.renderer.setGarageView(false);
        S.renderer.resetCamera();
      }
      if (tab === 'race') {
        renderMapGrid();
        renderLoadoutSummary();
        updateStartCtaSub();
        updateBestDisplay();
      } else if (tab === 'online') {
        renderOnlinePane();
      } else if (tab === 'cloud') {
        if ($('cloud-nick-input')) $('cloud-nick-input').value = S.playerName;
        if ($('cloud-map-sel')) $('cloud-map-sel').value = S.selectedMapId;
        if ($('cloud-mode-sel')) $('cloud-mode-sel').value = S.selectedMode;
        if ($('cloud-laps-sel')) $('cloud-laps-sel').value = String(S.selectedLaps);
        fetchCloudLeaderboard();
      }
    }
  }

  function renderOnlineNoticeOnly() {
    var bar = $('online-notice-bar');
    var txt = $('online-notice-text');
    var pWrap = $('online-match-progress-wrap');
    var pFill = $('online-match-progress-fill');
    if (!bar || !txt) return;

    bar.classList.remove('is-error', 'is-countdown');
    if (S.matching) {
      var elapsedSec = S.matchStartedAtMs ? Math.max(0, (Date.now() - S.matchStartedAtMs) / 1000) : 0;
      var mapSpec = getMapSpec(S.selectedMapId);
      if (S.aiFallbackEnabled) {
        var remSec = Math.max(0, Math.ceil(S.matchAiFallbackSec - elapsedSec));
        var pct = clamp((elapsedSec / Math.max(1, S.matchAiFallbackSec)) * 100, 4, 100);
        txt.textContent =
          remSec > 0
            ? '🔍 正在为《' + mapSpec.name + '》匹配飙车喵友… 还剩 ' + remSec + 's 无真猫将自动 AI 兜底开跑！'
            : '🤖 正在分配 AI 车神兜底并保持公开招猫，随时准备发车…';
        if ($('online-matching-label')) {
          $('online-matching-label').textContent =
            remSec > 0
              ? '🔍 寻找飙车喵友中… ' + remSec + 's 后自动 AI 兜底'
              : '🤖 正在开启 1+3 AI 招猫车房…';
        }
        if (pWrap) pWrap.hidden = false;
        if (pFill) pFill.style.width = pct.toFixed(1) + '%';
      } else {
        var waitSec = Math.floor(elapsedSec);
        txt.textContent =
          '🔍 正在为《' + mapSpec.name + '》纯真猫匹配中（已等待 ' + waitSec + 's · 已关闭 AI 兜底）…';
        if ($('online-matching-label')) {
          $('online-matching-label').textContent =
            '🔍 纯真猫匹配等待中… 已等待 ' + waitSec + 's（不自动 AI 兜底）';
        }
        if (pWrap) pWrap.hidden = true;
      }
      return;
    }

    if (pWrap) pWrap.hidden = true;

    if (S.onlineAutoStartAtMs > 0) {
      var leftSec = Math.max(1, Math.ceil((S.onlineAutoStartAtMs - Date.now()) / 1000));
      bar.classList.add('is-countdown');
      if (S.onlineAutoStartKind === 'ai_backfill') {
        txt.textContent =
          '🤖 8s 暂未匹到真猫，AI 车神已就位！' + leftSec + 's 后自动发车（公开招猫中，真猫随时补位）';
      } else {
        txt.textContent = '⚡ 全员准备就绪！' + leftSec + ' 秒后自动点火发车！';
      }
      return;
    }

    if (S.onlineNoticeMsg) {
      if (S.onlineNoticeKind === 'error') bar.classList.add('is-error');
      txt.textContent = S.onlineNoticeMsg;
      return;
    }

    if (S.onlineRoomBusy && S.inLobbyRoom && !S.isHost) {
      bar.classList.add('is-countdown');
      txt.textContent = '🏁 当前车房正在比赛中 · 请先点击「✅ 准备发车」，等房主重开或下局即刻上车！';
      return;
    }

    if (S.inLobbyRoom && S.room) {
      var members = extractMembers(S.room);
      if (S.isHost) {
        txt.textContent = S.room.roomCode
          ? '👑 你是房主 · 上方可随时改模式/赛道/圈数/AI，点「🏁 立即发车」开跑，或复制房码 ' + S.room.roomCode + ' 拉好友！'
          : '👑 你是房主 · 上方可随时改模式/赛道/圈数/AI，选好后点「🏁 立即发车」！';
      } else {
        txt.textContent = S.localReady
          ? '✅ 你已准备就绪！所有车手准备后 3 秒自动发车，或等待房主直接发车~'
          : '🐱 已进入联机车房（' + members.length + '/' + (S.room.capacity || 4) + '）· 点击下方「✅ 准备发车」即可！';
      }
      return;
    }

    txt.textContent = S.aiFallbackEnabled
      ? '🏎️ 独立猫猫飞车匹配池 · 不传猫上桌面 · 8 秒无真猫自动 AI 兜底，真人随时补位！'
      : '🏎️ 独立猫猫飞车匹配池 · 已关闭 AI 兜底 · 仅匹配真人猫友后入房发车！';
  }

  function renderOnlinePane() {
    var modeSel = $('online-mode-sel');
    var mapSel = $('online-map-sel');
    var lapsSel = $('online-laps-sel');
    var canEditCfg = !S.inLobbyRoom || S.isHost;
    if (modeSel) {
      modeSel.value = S.selectedMode;
      modeSel.disabled = !canEditCfg;
    }
    if (mapSel) {
      if (mapSel.options.length !== E.MAPS.length) {
        mapSel.innerHTML = '';
        for (var mi = 0; mi < E.MAPS.length; mi++) {
          var opt = document.createElement('option');
          opt.value = E.MAPS[mi].id;
          opt.textContent = E.MAPS[mi].name;
          mapSel.appendChild(opt);
        }
      }
      mapSel.value = S.selectedMapId;
      mapSel.disabled = !canEditCfg;
    }
    if (lapsSel) {
      lapsSel.value = String(S.selectedLaps);
      lapsSel.disabled = !canEditCfg;
    }
    var aiChk = $('chk-online-ai-fallback');
    var aiWrap = $('online-ai-fallback-wrap');
    var aiLbl = $('online-ai-chk-label');
    var aiDiffSel = $('online-ai-diff-sel');
    var aiChkLocked = S.inLobbyRoom ? !S.isHost : Boolean(S.matching);
    if (aiChk) {
      aiChk.checked = S.inLobbyRoom ? Boolean(S.roomAiFill) : Boolean(S.aiFallbackEnabled);
      aiChk.disabled = aiChkLocked;
    }
    if (aiLbl) {
      aiLbl.textContent = S.inLobbyRoom ? '空位补AI' : '8s AI兜底';
    }
    if (aiWrap) {
      aiWrap.classList.toggle('is-disabled', aiChkLocked);
      aiWrap.title = S.inLobbyRoom
        ? '房主可开关空位是否由 AI 车神补齐（取消勾选即纯真猫同飙）'
        : '勾选后匹配满 8 秒无真猫自动由 AI 车神兜底并持续招猫；取消勾选则一直等待真猫加入';
    }
    if (aiDiffSel) {
      aiDiffSel.value = S.aiDifficulty || 'chill';
      aiDiffSel.disabled = !canEditCfg || (S.inLobbyRoom && !S.roomAiFill);
    }
    if ($('online-match-btn-sub')) {
      $('online-match-btn-sub').textContent = S.aiFallbackEnabled
        ? '2–4 猫同飙 · 8s AI 兜底'
        : '2–4 猫同飙 · 仅等真猫';
    }

    var members = S.inLobbyRoom && S.room ? extractMembers(S.room) : [];
    var cap = (S.room && S.room.capacity) || 4;
    var statusPill = $('online-status-pill');
    if (statusPill) {
      statusPill.classList.remove('is-matching', 'is-live');
      if (S.matching) {
        statusPill.classList.add('is-matching');
        statusPill.textContent = '🔍 匹配中 · 猫猫飞车池';
      } else if (S.inLobbyRoom && S.room) {
        statusPill.classList.add('is-live');
        if (S.room.roomMode === 'desk') {
          statusPill.textContent = '🐾 串门同房 ' + members.length + '/' + cap;
        } else if (S.room.matchOpen) {
          statusPill.textContent = '🏁 招猫中 ' + members.length + '/' + cap;
        } else {
          statusPill.textContent = '🔑 车房 ' + members.length + '/' + cap;
        }
      } else {
        statusPill.textContent = '🟢 待机 · 随时匹配';
      }
    }

    var codeBtn = $('btn-online-code-copy');
    var codeVal = $('online-room-code-val');
    if (codeBtn && codeVal) {
      var code = S.inLobbyRoom && S.room && S.room.roomCode ? S.room.roomCode : '';
      codeBtn.hidden = !code;
      if (code) codeVal.textContent = code;
    }

    // Build 4-Slot Starting Grid (1P - 4P)
    var grid = $('online-grid-4');
    if (grid) {
      var html = '';
      var localName = S.playerName || S.meta.name || '小黑猫';
      var localKartSpec = E.KART_BY_ID[S.selectedKartId] || E.KARTS[0];
      var aiList = E.AI_PROFILES || [];
      var aiCursor = 0;

      for (var slot = 0; slot < 4; slot++) {
        var seatColor = SEAT_COLORS[slot] || '#38d8ff';
        if (S.inLobbyRoom && slot < members.length) {
          var m = members[slot];
          var isSelf = Boolean(m.isSelf || slot === S.localSeat);
          var isHostSlot = Boolean(m.isHost);
          var isReady = isHostSlot || (isSelf ? S.localReady : Boolean(S.peerReadyByUid[m.uid]));
          var kId = isSelf
            ? S.selectedKartId
            : (m.uid && S.peerKartByUid[m.uid] && E.KART_BY_ID[S.peerKartByUid[m.uid]])
              ? S.peerKartByUid[m.uid]
              : E.KARTS[slot % E.KARTS.length].id;
          var kSpec = E.KART_BY_ID[kId] || E.KARTS[0];
          var avaUrl = isSelf
            ? getSelfPortraitUrl(m.avatarDataUrl)
            : validAvatarUrl(m.avatarDataUrl);
          var avaHtml = avaUrl
            ? '<img src="' + escapeHtml(avaUrl) + '" alt="" />'
            : buildBreedCatAvatarSvg(isSelf ? (S.driver.breed || m.breed) : m.breed);
          var cardCls = 'oslot-card' + (isSelf ? ' is-self' : '') + (isReady && !isHostSlot ? ' is-ready' : '');
          var roleCls = isHostSlot ? 'oslot-role is-host' : (isReady ? 'oslot-role is-ready' : 'oslot-role');
          var roleTxt = isHostSlot ? '👑 房主' : (isReady ? '✅ 已准备' : '⏳ 未准备');
          var footCls = isHostSlot ? 'oslot-foot is-ok' : (isReady ? 'oslot-foot is-ok' : 'oslot-foot is-wait');
          var footTxt = isHostSlot ? '👑 随时发车' : (isReady ? '✅ 准备就绪' : '⏳ 等待准备');
          var dispName = (isSelf ? (m.nick || localName) : (m.nick || '猫猫车手')) + (isSelf ? ' (你)' : '');

          html +=
            '<div class="' + cardCls + '" data-slot="' + slot + '">' +
            '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">' + (slot + 1) + 'P</span>' +
            '<span class="' + roleCls + '">' + roleTxt + '</span></div>' +
            '<div class="oslot-ava-wrap">' + avaHtml + '</div>' +
            '<div class="oslot-name">' + escapeHtml(dispName) + '</div>' +
            '<div class="oslot-kart">' + escapeHtml(kSpec.grade + ' · ' + kSpec.name.split('·')[0]) + '</div>' +
            '<div class="' + footCls + '">' + footTxt + '</div>' +
            '</div>';
        } else if (!S.inLobbyRoom && slot === 0) {
          // Idle or Matching: 1P is always local player
          var selfAvaUrl = getSelfPortraitUrl(null);
          var selfAva = selfAvaUrl
            ? '<img src="' + escapeHtml(selfAvaUrl) + '" alt="" />'
            : buildBreedCatAvatarSvg(S.driver.breed || S.meta.breed || 'black');
          html +=
            '<div class="oslot-card is-self" data-slot="0">' +
            '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">1P</span>' +
            '<span class="oslot-role is-host">' + (S.matching ? '🔍 匹配中' : '👑 队长') + '</span></div>' +
            '<div class="oslot-ava-wrap">' + selfAva + '</div>' +
            '<div class="oslot-name">' + escapeHtml(localName + ' (你)') + '</div>' +
            '<div class="oslot-kart">' + escapeHtml(localKartSpec.grade + ' · ' + localKartSpec.name.split('·')[0]) + '</div>' +
            '<div class="oslot-foot is-ok">' + (S.matching ? '🔍 等待猫友入位' : '🏎️ 车手就绪') + '</div>' +
            '</div>';
        } else if (S.matching) {
          // Matching: 2P-4P pulsing search cards
          html +=
            '<div class="oslot-card is-searching" data-slot="' + slot + '">' +
            '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">' + (slot + 1) + 'P</span>' +
            '<span class="oslot-role">🔍 搜寻中</span></div>' +
            '<div class="oslot-ava-wrap"><span class="oslot-radar-ring"></span><span class="oslot-ava-emoji">🐾</span></div>' +
            '<div class="oslot-name">正在寻找猫友…</div>' +
            '<div class="oslot-kart">猫猫飞车专属池</div>' +
            '<div class="oslot-foot is-wait">' + (S.aiFallbackEnabled ? '8s 自动 AI 兜底' : '等待真人猫友') + '</div>' +
            '</div>';
        } else if (S.inLobbyRoom) {
          // In Room empty slot: AI backfill or pure human open seat
          var aiProf = aiList[aiCursor % Math.max(1, aiList.length)] || { name: 'AI 车神', breed: 'orange-tabby' };
          aiCursor += 1;
          var isRecruiting = Boolean(S.room && S.room.matchOpen);
          var clickable = Boolean(S.room && S.room.roomCode);
          if (S.roomAiFill) {
            html +=
              '<div class="oslot-card ' + (isRecruiting ? 'is-ai' : 'is-empty') + '" data-slot="' + slot + '" data-copy-code="' + (clickable ? '1' : '0') + '">' +
              '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">' + (slot + 1) + 'P</span>' +
              '<span class="oslot-role is-ai">' + (isRecruiting ? '📣 招猫/AI' : '🤖 AI 补位') + '</span></div>' +
              '<div class="oslot-ava-wrap">' + (isRecruiting ? '<span class="oslot-radar-ring"></span>' : '') + buildBreedCatAvatarSvg(aiProf.breed) + '</div>' +
              '<div class="oslot-name">' + escapeHtml(aiProf.name) + '</div>' +
              '<div class="oslot-kart">' + (clickable ? '📋 点此复制房码' : '发车自动补 AI') + '</div>' +
              '<div class="oslot-foot is-ai">' + (isRecruiting ? '真猫随时空降替换' : '空位由 AI 补齐') + '</div>' +
              '</div>';
          } else {
            html +=
              '<div class="oslot-card is-empty" data-slot="' + slot + '" data-copy-code="' + (clickable ? '1' : '0') + '">' +
              '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">' + (slot + 1) + 'P</span>' +
              '<span class="oslot-role">' + (isRecruiting ? '📣 招真猫' : '＋ 空车位') + '</span></div>' +
              '<div class="oslot-ava-wrap"><span class="oslot-ava-emoji">🐾</span></div>' +
              '<div class="oslot-name">等待真猫加入</div>' +
              '<div class="oslot-kart">' + (clickable ? '📋 点此复制房码' : '已关闭 AI 补位') + '</div>' +
              '<div class="oslot-foot">不补 AI · 纯真人</div>' +
              '</div>';
          }
        } else {
          // Idle: preview 2P-4P open matchmaking slots
          var idleAi = aiList[aiCursor % Math.max(1, aiList.length)] || { name: '等待真猫 / AI', breed: 'calico' };
          aiCursor += 1;
          html +=
            '<div class="oslot-card is-empty" data-slot="' + slot + '" data-quick-match="1">' +
            '<div class="oslot-head"><span class="oslot-seat" style="background:' + seatColor + '">' + (slot + 1) + 'P</span>' +
            '<span class="oslot-role">＋ 空车位</span></div>' +
            '<div class="oslot-ava-wrap">' + buildBreedCatAvatarSvg(idleAi.breed) + '</div>' +
            '<div class="oslot-name">等待联机猫友</div>' +
            '<div class="oslot-kart">缺席由 ' + escapeHtml(idleAi.name) + ' 补位</div>' +
            '<div class="oslot-foot">点下方一键匹配 / 建房</div>' +
            '</div>';
        }
      }
      grid.innerHTML = html;
    }

    // Context-aware bottom action row
    var actIdle = $('online-act-idle');
    var actMatch = $('online-act-matching');
    var actHost = $('online-act-host');
    var actGuest = $('online-act-guest');
    if (actIdle) actIdle.hidden = S.matching || S.inLobbyRoom;
    if (actMatch) actMatch.hidden = !S.matching || S.inLobbyRoom;
    if (actHost) actHost.hidden = !S.inLobbyRoom || !S.isHost;
    if (actGuest) actGuest.hidden = !S.inLobbyRoom || S.isHost;

    if (S.inLobbyRoom && S.isHost) {
      var mapSpec = getMapSpec(S.selectedMapId);
      var aiFillCount = S.roomAiFill ? Math.max(0, 4 - members.length) : 0;
      var compTxt = aiFillCount > 0
        ? members.length + ' 真猫 + ' + aiFillCount + ' AI'
        : members.length >= 4
          ? '4 猫满员同飙'
          : members.length === 1
            ? '1 真猫单人练图'
            : members.length + ' 真猫纯对战';
      if ($('online-host-start-sub')) {
        $('online-host-start-sub').textContent = compTxt + ' · ' + mapSpec.name;
      }
      var recBtn = $('btn-online-recruit');
      if (recBtn) {
        var isOpen = Boolean(S.room && S.room.matchOpen);
        var isDeskRoom = Boolean(S.room && S.room.roomMode === 'desk');
        recBtn.hidden = isDeskRoom && (S.room.capacity || 2) < 3;
        recBtn.classList.toggle('is-on', isOpen);
        recBtn.setAttribute('aria-pressed', String(isOpen));
        recBtn.textContent = isOpen ? '📣 公开招猫：开' : '📣 公开招猫：关';
      }
      var holdBtn = $('btn-online-hold-auto');
      if (holdBtn) {
        holdBtn.hidden = S.onlineAutoStartKind !== 'ai_backfill' || S.onlineAutoStartAtMs <= 0;
      }
      var leaveHostBtn = $('btn-online-host-leave');
      if (leaveHostBtn) {
        leaveHostBtn.textContent = (S.room && S.room.roomMode === 'desk') ? '📣 邀友进游戏' : '🚪 退出车房';
      }
    }

    if (S.inLobbyRoom && !S.isHost) {
      var readyBtn = $('btn-online-guest-ready');
      if (readyBtn) {
        readyBtn.classList.toggle('is-ready', S.localReady);
        readyBtn.textContent = S.localReady ? '⏸ 取消准备' : '✅ 准备发车';
      }
      var leaveGuestBtn = $('btn-online-guest-leave');
      if (leaveGuestBtn) {
        leaveGuestBtn.hidden = Boolean(S.room && S.room.roomMode === 'desk');
      }
    }

    renderOnlineNoticeOnly();
  }

  function updateStartCtaSub() {
    var mapSpec = getMapSpec(S.selectedMapId);
    var modeTxt = S.selectedMode === 'item' ? '道具赛' : '竞速赛';
    if ($('start-btn-main')) {
      $('start-btn-main').textContent = S.online
        ? (S.isHost ? '🏁 车房发车' : '🌐 回车房准备')
        : '🚀 单人发车';
    }
    if ($('start-btn-sub')) {
      $('start-btn-sub').textContent = S.online
        ? mapSpec.name + ' · 联机 ' + modeTxt
        : mapSpec.name + ' · 1+3 AI ' + modeTxt;
    }
    if ($('quick-match-sub')) {
      if (S.matching) {
        $('quick-match-sub').textContent = '🔍 正在匹配中… 点此查看';
      } else if (S.inLobbyRoom && S.room) {
        var members = extractMembers(S.room);
        $('quick-match-sub').textContent = '车房 ' + members.length + '/' + (S.room.capacity || 4) + ' · 点此管理';
      } else {
        $('quick-match-sub').textContent = S.aiFallbackEnabled
          ? '2–4 猫联机 · 8s AI兜底'
          : '2–4 猫联机 · 仅等真猫';
      }
    }
    if ($('minimap-caption')) $('minimap-caption').textContent = mapSpec.shortName || mapSpec.name;
    if ($('hud-mode-tag')) {
      $('hud-mode-tag').textContent = S.selectedMode === 'item' ? '道具' : '竞速';
      $('hud-mode-tag').classList.toggle('is-item', S.selectedMode === 'item');
    }
    if ($('kh-n2o-lbl')) $('kh-n2o-lbl').textContent = S.selectedMode === 'item' ? '道具' : '大喷';
    if ($('btn-n2o')) $('btn-n2o').hidden = S.selectedMode === 'item';
    if ($('hud-item-strip')) $('hud-item-strip').hidden = S.selectedMode !== 'item';
  }

  function renderMapGrid() {
    var grid = $('map-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < E.MAPS.length; i++) {
      var m = E.MAPS[i];
      var meta = MAP_META[m.id] || { orig: '经典赛道', bar: m.accent || '#38d8ff' };
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-card' + (S.selectedMapId === m.id ? ' is-selected' : '');
      btn.dataset.mapId = m.id;
      btn.title = m.subtitle || m.name;
      btn.innerHTML =
        '<span class="map-banner-bar" style="background:' + meta.bar + '"></span>' +
        '<span class="map-card-name">' + escapeHtml(m.name) + '</span>' +
        '<span class="map-card-orig">' + escapeHtml(meta.orig) + '</span>' +
        '<span class="map-card-stars">' + escapeHtml(m.diffText || '★★★☆☆') + '</span>';
      grid.appendChild(btn);
    }
  }

  function buildKartStatsHtml(kartSpec) {
    var st = (kartSpec && kartSpec.stats) || { speed: 92, drift: 92, nitro: 92 };
    return (
      '<div class="kstat-row"><span>极速</span><div class="kstat-track"><div class="kstat-fill" style="width:' +
      st.speed +
      '%"></div></div><span>' +
      st.speed +
      '</span></div>' +
      '<div class="kstat-row"><span>漂移</span><div class="kstat-track"><div class="kstat-fill" style="width:' +
      st.drift +
      '%"></div></div><span>' +
      st.drift +
      '</span></div>' +
      '<div class="kstat-row"><span>氮气</span><div class="kstat-track"><div class="kstat-fill" style="width:' +
      st.nitro +
      '%"></div></div><span>' +
      st.nitro +
      '</span></div>'
    );
  }

  function getDriverSummaryLabel() {
    if (S.driver.mode === 'glb3d') {
      return S.driver.customModelLabel
        ? ('3D 模型 · ' + S.driver.customModelLabel)
        : '皮肤广场 GLB / 3D 模型';
    }
    if (S.driver.mode === 'avatar3d') {
      return S.meta.name ? ('桌面角色 · ' + S.meta.name) : '当前桌面角色';
    }
    if (S.driver.mode === 'human3d') {
      return S.driver.humanStyle === 'boy' ? '3D 少年车神' : '3D 少女车手';
    }
    if (S.driver.customSkin && S.driver.customSkin.name) {
      return '3D 自定义猫 · ' + S.driver.customSkin.name;
    }
    var bp = getBreedPreset(S.driver.breed);
    return '3D ' + bp.label + '车手';
  }

  function renderLoadoutSummary() {
    var sel = E.KART_BY_ID[S.selectedKartId] || E.KARTS[0];
    if ($('sum-driver-ava')) {
      $('sum-driver-ava').innerHTML = renderDriverAvatarHtml(S.driver, S.driver.breed, 32);
    }
    if ($('sum-kart-name')) $('sum-kart-name').textContent = sel.name;
    if ($('sum-driver-name')) $('sum-driver-name').textContent = S.playerName || S.meta.name || '小黑猫';
    if ($('sum-kart-meta')) {
      $('sum-kart-meta').textContent = sel.grade + ' ' + sel.tag + ' · ' + getDriverSummaryLabel();
    }
    if ($('race-kart-stats')) $('race-kart-stats').innerHTML = buildKartStatsHtml(sel);
  }

  function renderLobbyKarts() {
    ensureEquippedKartUnlocked();
    var viewKartId = (S.previewKartId && E.KART_BY_ID[S.previewKartId]) ? S.previewKartId : S.selectedKartId;
    var grid = $('kart-grid');
    if (grid) {
      grid.innerHTML = '';
      for (var i = 0; i < E.KARTS.length; i++) {
        var kt = E.KARTS[i];
        var unlocked = isKartUnlocked(kt.id);
        var isEquipped = S.selectedKartId === kt.id && unlocked;
        var isPreviewing = viewKartId === kt.id;
        var gradeCls = kt.grade === 'S级' ? 'grade-s' : kt.grade === 'A级' ? 'grade-a' : 'grade-b';
        var statusTxt = isEquipped
          ? '✅ 已装备'
          : unlocked
            ? '✅ 已解锁'
            : ('🔒 ' + (kt.unlockType === 'rank1' ? '第1名解锁' : '前3名解锁'));
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'kart-card' +
          (unlocked ? ' is-unlocked' : ' is-locked') +
          (isEquipped ? ' is-selected' : '') +
          (!unlocked && isPreviewing ? ' is-previewing' : '');
        btn.dataset.kartId = kt.id;
        btn.innerHTML =
          '<span class="kart-swatch" style="background:linear-gradient(90deg,' +
          kt.cssMain +
          ' 0%,' +
          kt.cssStripe +
          ' 55%,' +
          kt.cssDark +
          ' 100%)"></span>' +
          '<span class="kart-grade-pill ' + gradeCls + '">' + escapeHtml(kt.grade) + '</span>' +
          '<span class="kart-name">' +
          escapeHtml(kt.name) +
          '</span>' +
          '<span class="kart-lock-tag">' +
          escapeHtml(statusTxt) +
          '</span>';
        grid.appendChild(btn);
      }
    }

    var viewSpec = E.KART_BY_ID[viewKartId] || E.KARTS[0];
    var viewUnlocked = isKartUnlocked(viewSpec.id);
    var bar = $('kart-unlock-bar');
    if (bar) {
      bar.hidden = false;
      bar.className = 'kart-unlock-bar' + (viewUnlocked ? '' : ' is-locked-bar');
      bar.textContent = viewUnlocked
        ? ('✅ ' + viewSpec.name + '（' + viewSpec.grade + ' · ' + viewSpec.tag + '）已装备，可直接发车！')
        : ('🔒 正在 3D 观赏【' + viewSpec.name + '】· 解锁条件：' + viewSpec.unlockText + '（发车将使用已装备战车）');
    }

    if ($('kart-stat-panel')) $('kart-stat-panel').innerHTML = buildKartStatsHtml(viewSpec);
    var sel = E.KART_BY_ID[S.selectedKartId] || E.KARTS[0];
    if ($('paint-body')) $('paint-body').value = isValidHex(S.customBodyHex) ? S.customBodyHex : sel.cssMain;
    if ($('paint-trim')) $('paint-trim').value = isValidHex(S.customTrimHex) ? S.customTrimHex : sel.cssStripe;
    renderLoadoutSummary();
  }

  function renderBreedGrid() {
    var grid = $('breed-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < GARAGE_BREEDS.length; i++) {
      var b = GARAGE_BREEDS[i];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'breed-btn' + (S.driver.breed === b.id ? ' is-active' : '');
      btn.dataset.breed = b.id;
      btn.innerHTML = '<span class="breed-dot" style="background:' + b.fur + '"></span><span>' + escapeHtml(b.label) + '</span>';
      grid.appendChild(btn);
    }
  }

  function renderDriverCustomizer() {
    var mode = S.driver.mode || 'cat3d';
    var modeBtns = $('driver-mode-seg') ? $('driver-mode-seg').querySelectorAll('.seg-btn') : [];
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].classList.toggle('is-active', modeBtns[i].dataset.dmode === mode);
    }
    if ($('drv-panel-cat')) $('drv-panel-cat').hidden = mode !== 'cat3d';
    if ($('drv-panel-glb')) $('drv-panel-glb').hidden = mode !== 'glb3d';
    if ($('drv-panel-human')) $('drv-panel-human').hidden = mode !== 'human3d';
    if ($('drv-panel-avatar')) $('drv-panel-avatar').hidden = mode !== 'avatar3d';

    var glbBox = $('glb-status-box');
    if (glbBox) {
      if (S.driver.customModel) {
        var mLbl = S.driver.customModelLabel || (S.driver.customModel.kind === 'procedural_3d' ? '3D积木角色' : '3D GLB模型');
        glbBox.innerHTML = '<div style="font-size:11px;font-weight:900;color:#7ef6ff;text-align:center;padding:4px;line-height:1.25;">🎭<br/>' + escapeHtml(mLbl.slice(0, 14)) + '</div>';
      } else {
        glbBox.textContent = '未加载';
      }
    }

    renderBreedGrid();
    var bp = getBreedPreset(S.driver.breed);
    if ($('cat-fur-col')) $('cat-fur-col').value = isValidHex(S.driver.furHex) ? S.driver.furHex : bp.fur;
    if ($('cat-eye-col')) $('cat-eye-col').value = isValidHex(S.driver.eyeHex) ? S.driver.eyeHex : bp.eye;
    if ($('cat-scarf-col')) $('cat-scarf-col').value = isValidHex(S.driver.scarfHex) ? S.driver.scarfHex : bp.scarf;

    var hBtns = $('human-style-seg') ? $('human-style-seg').querySelectorAll('.style-card') : [];
    for (var j = 0; j < hBtns.length; j++) {
      hBtns[j].classList.toggle('is-active', hBtns[j].dataset.hstyle === S.driver.humanStyle);
    }
    if ($('human-hair-col')) {
      $('human-hair-col').value = isValidHex(S.driver.hairHex)
        ? S.driver.hairHex
        : (S.driver.humanStyle === 'boy' ? '#2e8ff5' : '#ff6b9d');
    }
    if ($('human-scarf-col')) {
      $('human-scarf-col').value = isValidHex(S.driver.scarfHex) ? S.driver.scarfHex : '#e41c24';
    }

    var prev = $('avatar-preview-box');
    if (prev) {
      if (S.driver.avatarDataUrl) {
        prev.innerHTML = '<img src="' + escapeHtml(S.driver.avatarDataUrl) + '" alt="自定义车手" />';
      } else {
        prev.textContent = '未选择';
      }
    }
  }

  function renderGarageAll() {
    renderLobbyKarts();
    renderDriverCustomizer();
    applyLocalCustomToRace();
  }

  function syncSettingsUi() {
    var modeBtns = $('mode-seg') ? $('mode-seg').querySelectorAll('.mode-btn') : [];
    for (var m = 0; m < modeBtns.length; m++) {
      modeBtns[m].classList.toggle('is-active', modeBtns[m].dataset.mode === S.selectedMode);
    }
    var lapBtns = $('lap-seg') ? $('lap-seg').querySelectorAll('.seg-btn') : [];
    for (var l = 0; l < lapBtns.length; l++) {
      lapBtns[l].classList.toggle('is-active', Number(lapBtns[l].dataset.laps) === S.selectedLaps);
    }
    var aiBtns = $('ai-seg') ? $('ai-seg').querySelectorAll('.seg-btn') : [];
    for (var a = 0; a < aiBtns.length; a++) {
      aiBtns[a].classList.toggle('is-active', aiBtns[a].dataset.ai === S.aiDifficulty);
    }
    var gasBtn = $('opt-auto-gas');
    if (gasBtn) {
      var effectiveAutoGas = S.touchUiActive || S.autoThrottle;
      gasBtn.classList.toggle('is-on', effectiveAutoGas);
      gasBtn.setAttribute('aria-pressed', String(effectiveAutoGas));
      gasBtn.textContent = S.touchUiActive
        ? '✓ 触控自动油门'
        : (S.autoThrottle ? '✓ 自动油门' : '🎮 端游手动油门');
    }
    var typeBtn = $('opt-typing-n2o');
    if (typeBtn) {
      typeBtn.classList.toggle('is-on', S.typingBoost);
      typeBtn.setAttribute('aria-pressed', String(S.typingBoost));
    }
    if ($('cloud-nick-input')) $('cloud-nick-input').value = S.playerName;
    updateStartCtaSub();
    updateBestDisplay();
  }

  function selectMap(mapId, silent) {
    var spec = getMapSpec(mapId);
    if (!spec) return;
    S.selectedMapId = spec.id;
    if (!silent) Audio.play('click');
    renderMapGrid();
    updateStartCtaSub();
    updateBestDisplay();

    // Immediately switch live 3D flyover / garage showroom track!
    startFlyoverBackdrop();
    if (S.renderer && S.race) {
      ensureTrackMapId(S.race.track, S.selectedMapId);
      if (S.renderer.getMapId() !== S.race.track.mapId) {
        S.renderer.setTrack(S.race.track);
      }
      if (S.lobbyTab === 'garage') {
        snapLocalToGarageShowroom();
        S.renderer.setGarageView(true);
      } else {
        S.renderer.resetCamera();
      }
    }
    scheduleSaveProfile();
    if (!silent) {
      broadcastLobbyConfig();
      if (S.lobbyTab === 'online') renderOnlinePane();
    }
  }

  function selectMode(mode, silent) {
    S.selectedMode = mode === 'item' ? 'item' : 'speed';
    if (!silent) Audio.play('click');
    syncSettingsUi();
    if (S.race && S.race.phase === 'lobby') {
      S.race.mode = S.selectedMode;
    }
    scheduleSaveProfile();
    if (!silent) {
      broadcastLobbyConfig();
      if (S.lobbyTab === 'online') renderOnlinePane();
    }
  }

  function populateCloudMapSelect() {
    var sel = $('cloud-map-sel');
    if (!sel) return;
    sel.innerHTML = '';
    for (var i = 0; i < E.MAPS.length; i++) {
      var opt = document.createElement('option');
      opt.value = E.MAPS[i].id;
      opt.textContent = E.MAPS[i].name;
      sel.appendChild(opt);
    }
    sel.value = S.selectedMapId;
  }

  /* ------------------------------------- Custom Image Downscale & Capture */

  function downscaleImageDataUrl(dataUrl, maxDim) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width || 256;
          var h = img.naturalHeight || img.height || 256;
          var limit = maxDim || 512;
          if (w <= limit && h <= limit) {
            resolve(dataUrl);
            return;
          }
          var ratio = Math.min(limit / w, limit / h);
          var tw = Math.max(32, Math.round(w * ratio));
          var th = Math.max(32, Math.round(h * ratio));
          var c = document.createElement('canvas');
          c.width = tw;
          c.height = th;
          var ctx = c.getContext('2d');
          ctx.clearRect(0, 0, tw, th);
          ctx.drawImage(img, 0, 0, tw, th);
          resolve(c.toDataURL('image/png'));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = dataUrl;
    });
  }

  function extractSnapshotUrl(res) {
    if (!res) return null;
    if (typeof res === 'string' && res.indexOf('data:image/') === 0) return res;
    if (typeof res === 'object') {
      var cand = res.headDataUrl || res.dataUrl || res.data_url || res.url || res.image || null;
      if (typeof cand === 'string' && cand.indexOf('data:image/') === 0) return cand;
    }
    return null;
  }

  function ensureOnlineSelfPortrait(forceRefresh) {
    if (!forceRefresh && validAvatarUrl(S.meta && S.meta.avatarDataUrl)) {
      return Promise.resolve(S.meta.avatarDataUrl);
    }
    return callSdk('pet', 'captureSnapshot', { pose: 'head', width: 256, height: 256 }).then(function (snap) {
      var url = extractSnapshotUrl(snap);
      if (!url) return S.meta.avatarDataUrl || null;
      S.meta.avatarDataUrl = url;
      renderOnlinePane();
      renderLoadoutSummary();
      return url;
    }).catch(function () {
      return S.meta.avatarDataUrl || null;
    });
  }

  function captureDesktopPetAvatar(silent) {
    return callSdk('pet', 'captureSnapshot', { pose: 'head', width: 256, height: 256 }).then(function (snap) {
      var url = extractSnapshotUrl(snap) || (S.meta.avatarDataUrl && S.meta.avatarDataUrl.indexOf('data:image/') === 0 ? S.meta.avatarDataUrl : null);
      if (!url) {
        if (!silent) setFeed('📸 未检测到 KuroCat 宿主桌面皮肤，可点击上方按钮上传任意图片！', 3.0);
        return null;
      }
      return downscaleImageDataUrl(url, 256).then(function (cleanUrl) {
        if (!cleanUrl) return null;
        S.driver.mode = 'avatar3d';
        S.driver.avatarDataUrl = cleanUrl;
        S.driver.manualUpload = false;
        renderGarageAll();
        renderOnlinePane();
        if (!silent) {
          Audio.play('item_pickup');
          setFeed('📸 已抓拍 KuroCat 桌面头部特写并坐进 3D 驾驶舱！', 2.6);
        }
        return cleanUrl;
      });
    });
  }

  function rgbToHexStr(r, g, b) {
    function h(n) { var s = Math.max(0, Math.min(255, Math.round(n))).toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + h(r) + h(g) + h(b);
  }

  function extractCatPaletteFromAvatar(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || typeof Image === 'undefined') { resolve(null); return; }
      var img = new Image();
      img.onload = function () {
        try {
          var W = 40, H = 40;
          var c = document.createElement('canvas');
          c.width = W; c.height = H;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, W, H);
          var px = ctx.getImageData(0, 0, W, H).data;
          c.width = 0; c.height = 0;

          // 1. Sample head/body dominant fur color (upper-middle region, skipping near-transparent pixels)
          var furBuckets = {};
          var scarfR = 0, scarfG = 0, scarfB = 0, scarfW = 0;
          for (var y = 6; y < 36; y++) {
            for (var x = 8; x < 32; x++) {
              var i = (y * W + x) * 4;
              var a = px[i + 3];
              if (a < 180) continue;
              var r = px[i], g = px[i + 1], b = px[i + 2];
              var maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
              var sat = maxC > 0 ? (maxC - minC) / maxC : 0;

              // Lower neck region vibrant pixels = scarf / collar color (e.g. red Christmas scarf!)
              if (y >= 22 && sat > 0.36 && maxC > 70) {
                var wgt = sat * (maxC / 255);
                scarfR += r * wgt; scarfG += g * wgt; scarfB += b * wgt; scarfW += wgt;
                continue;
              }
              // Head/face fur region (y: 6..24) — skip very saturated collar/hat accents
              if (y <= 24 && sat < 0.55) {
                var kr = r >> 5, kg = g >> 5, kb = b >> 5;
                var key = (kr << 6) | (kg << 3) | kb;
                var bk = furBuckets[key];
                if (!bk) bk = furBuckets[key] = { r: 0, g: 0, b: 0, n: 0 };
                bk.r += r; bk.g += g; bk.b += b; bk.n += 1;
              }
            }
          }
          var best = null;
          var keys = Object.keys(furBuckets);
          for (var ki = 0; ki < keys.length; ki++) {
            var bObj = furBuckets[keys[ki]];
            if (!best || bObj.n > best.n) best = bObj;
          }
          var furHex = best && best.n >= 6 ? rgbToHexStr(best.r / best.n, best.g / best.n, best.b / best.n) : '';
          var scarfHex = scarfW >= 1.8 ? rgbToHexStr(scarfR / scarfW, scarfG / scarfW, scarfB / scarfW) : '';
          resolve({ furHex: furHex, scarfHex: scarfHex });
        } catch (_e) {
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = dataUrl;
    });
  }

  function decodeDataUrlToArrayBuffer(dataUrl) {
    if (typeof dataUrl !== 'string') return null;
    var comma = dataUrl.indexOf(',');
    if (comma < 0) return null;
    var bin = atob(dataUrl.slice(comma + 1));
    var buf = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return buf.buffer;
  }

  function applyResolvedCharacterModel(model, isAutoInit) {
    if (!model || !model.kind) return false;
    if (!model || !model.kind) return false;

    if (model.kind === 'baked_3d' && Array.isArray(model.meshes) && model.meshes.length > 0) {
      var bKey = 'baked|' + (model.breed || 'glb') + '|' + Date.now();
      S.driver.mode = 'glb3d';
      S.driver.customModel = Object.assign({ key: bKey }, model);
      S.driver.customModelLabel = model.name || '皮肤广场 3D GLB';
      S.driver.customSkin = null;
      renderGarageAll();
      applyLocalCustomToRace();
      if (!isAutoInit) {
        Audio.play('item_pickup');
        setFeed('🎭 已同步当前角色「' + S.driver.customModelLabel + '」坐进驾驶舱！', 2.6);
      }
      return true;
    }

    if (model.kind === 'procedural_3d' && model.procedural3d && Array.isArray(model.procedural3d.primitives)) {
      var pKey = 'proc3d|' + (model.breed || 'p3') + '|' + model.procedural3d.primitives.length;
      S.driver.mode = 'glb3d';
      S.driver.customModel = { kind: 'procedural_3d', key: pKey, procedural3d: model.procedural3d };
      S.driver.customModelLabel = model.name || '皮肤广场 3D 积木角色';
      S.driver.customSkin = null;
      renderGarageAll();
      applyLocalCustomToRace();
      if (!isAutoInit) {
        Audio.play('item_pickup');
        setFeed('🎭 已同步当前角色「' + S.driver.customModelLabel + '」坐进驾驶舱！', 2.6);
      }
      return true;
    }

    if (model.kind === 'custom_cat' && model.skin) {
      var sk = model.skin;
      S.driver.mode = 'cat3d';
      S.driver.breed = 'white';
      S.driver.customSkin = sk;
      S.driver.headTopProcedural3d = model.headTopProcedural3d || null;
      S.driver.headTopScale = typeof model.headTopScale === 'number' ? model.headTopScale : 1;
      S.driver.customModel = null;
      S.driver.customModelLabel = '';
      S.driver.furHex = isValidHex(sk.furColor) ? sk.furColor : '';
      S.driver.eyeHex = isValidHex(sk.eyeColorTop) ? sk.eyeColorTop : '';
      if (isValidHex(model.scarfHex)) S.driver.scarfHex = model.scarfHex;
      else if (isValidHex(sk.accentColor)) S.driver.scarfHex = sk.accentColor;
      renderGarageAll();
      applyLocalCustomToRace();
      if (!isAutoInit) {
        Audio.play('item_pickup');
        setFeed('🐱 已同步当前桌面角色「' + (sk.name || model.name || '自定义猫') + '」', 2.4);
      }
      return true;
    }

    if (model.kind === 'sprite_2d') {
      var spUrl = (model.avatarDataUrl && model.avatarDataUrl.indexOf('data:image/') === 0)
        ? model.avatarDataUrl
        : (S.meta.avatarDataUrl && S.meta.avatarDataUrl.indexOf('data:image/') === 0 ? S.meta.avatarDataUrl : null);
      if (spUrl) {
        S.driver.mode = 'avatar3d';
        S.driver.avatarDataUrl = spUrl;
        S.driver.customSkin = null;
        S.driver.customModel = null;
        renderGarageAll();
        applyLocalCustomToRace();
        if (!isAutoInit) {
          Audio.play('item_pickup');
          setFeed('🖼️ 已同步当前 2D 桌面角色坐进驾驶舱！', 2.4);
        }
        return true;
      }
      return captureDesktopPetAvatar(isAutoInit).then(function (u) { return Boolean(u); });
    }

    return false;
  }

  function importLocalGlbOrSkinFile(file) {
    if (!file) return;
    var fname = String(file.name || '').toLowerCase();
    var label = String(file.name || '3D模型').replace(/\.(glb|kcskin|json)$/i, '').slice(0, 24);
    var reader = new FileReader();

    if (fname.endsWith('.glb')) {
      reader.onload = function () {
        try {
          if (!G3D || typeof G3D.parseGlbBuffer !== 'function') throw new Error('GLB 解析器未就绪');
          var baked = G3D.parseGlbBuffer(reader.result);
          baked.name = label;
          baked.breed = 'local_glb';
          applyResolvedCharacterModel(baked, false);
        } catch (err) {
          setFeed('⚠️ GLB 导入失败：' + (err && err.message ? err.message : String(err)), 4.0);
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // .kcskin / Skin Plaza JSON package!
    reader.onload = function () {
      try {
        var pkg = JSON.parse(String(reader.result || '{}'));
        var pkgName = pkg.title || pkg.name || (pkg.skin && pkg.skin.name) || label;
        if (pkg.glb3d && pkg.glb3d.dataUrl) {
          var ab = decodeDataUrlToArrayBuffer(pkg.glb3d.dataUrl);
          if (!ab) throw new Error('皮肤包内 GLB 数据无效');
          var baked2 = G3D.parseGlbBuffer(ab);
          baked2.name = pkgName;
          baked2.breed = pkg.id || 'kcskin_glb';
          applyResolvedCharacterModel(baked2, false);
        } else if (pkg.procedural3d && Array.isArray(pkg.procedural3d.primitives) && pkg.procedural3d.primitives.length > 0) {
          applyResolvedCharacterModel({
            kind: 'procedural_3d',
            breed: pkg.id || 'kcskin_p3',
            name: pkgName,
            procedural3d: pkg.procedural3d,
          }, false);
        } else if (pkg.sprite2d && pkg.sprite2d.layers && pkg.sprite2d.layers.base && pkg.sprite2d.layers.base.dataUrl) {
          applyResolvedCharacterModel({
            kind: 'sprite_2d',
            breed: pkg.id || 'kcskin_s2',
            name: pkgName,
            avatarDataUrl: pkg.sprite2d.layers.base.dataUrl,
          }, false);
        } else if (pkg.skin && typeof pkg.skin === 'object') {
          var htAcc = pkg.accessories && pkg.accessories.communitySlotAccessories && pkg.accessories.communitySlotAccessories.headTop;
          var htProc = htAcc && htAcc.spec && htAcc.spec.mode === 'procedural_3d' && htAcc.spec.procedural3d ? htAcc.spec.procedural3d : null;
          var htScale = pkg.accessories && pkg.accessories.transforms && pkg.accessories.transforms.headTop && pkg.accessories.transforms.headTop.scale;
          applyResolvedCharacterModel({
            kind: 'custom_cat',
            breed: pkg.id || 'kcskin_cat',
            name: pkgName,
            skin: pkg.skin,
            scarfHex: (pkg.accessories && pkg.accessories.neckColor) || pkg.skin.accentColor,
            headTopProcedural3d: htProc,
            headTopScale: htScale || 1,
          }, false);
        } else if (pkg.furColor) {
          applyResolvedCharacterModel({
            kind: 'custom_cat',
            breed: pkg.id || 'custom_cat',
            name: pkgName,
            skin: pkg,
            scarfHex: pkg.accentColor,
          }, false);
        } else {
          throw new Error('未识别的 .kcskin / JSON 皮肤结构');
        }
      } catch (err) {
        setFeed('⚠️ 皮肤包导入失败：' + (err && err.message ? err.message : String(err)), 4.0);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function syncFromDesktopPet(isAutoInit) {
    // 1. Prefer KuroCat Host True-3D Character Bridge (`pet.getCharacterModel`) — works automatically for
    //    Skin Plaza GLB 3D characters, Procedural 3D characters, Naiwa 3D, Custom/MCP Cats (full patterns & spots), and 2D Sprites!
    if (S.sdk && S.sdk.pet && typeof S.sdk.pet.getCharacterModel === 'function') {
      return callSdk('pet', 'getCharacterModel', { pose: 'seated_driver' }).then(function (model) {
        if (model && model.kind && model.kind !== 'builtin_cat') {
          return applyResolvedCharacterModel(model, isAutoInit);
        }
        return syncFromDesktopPetLegacy(isAutoInit);
      }).catch(function () {
        return syncFromDesktopPetLegacy(isAutoInit);
      });
    }
    return syncFromDesktopPetLegacy(isAutoInit);
  }

  function syncFromDesktopPetLegacy(isAutoInit) {
    var breed = String(S.meta.breed || 'black').trim();
    var isBuiltin = Boolean(BUILTIN_CAT_BREEDS[breed]);

    if (breed === 'dafeiyu') {
      return captureDesktopPetAvatar(isAutoInit);
    }

    if (!isBuiltin) {
      var applyCustom3DCat = function (pal) {
        S.driver.mode = 'cat3d';
        S.driver.breed = 'white';
        S.driver.customSkin = null;
        S.driver.customModel = null;
        S.driver.furHex = (pal && isValidHex(pal.furHex)) ? pal.furHex : '#efeae2';
        S.driver.eyeHex = '';
        if (pal && isValidHex(pal.scarfHex)) {
          S.driver.scarfHex = pal.scarfHex;
        }
        renderGarageAll();
        applyLocalCustomToRace();
      };

      if (S.meta.avatarDataUrl && S.meta.avatarDataUrl.indexOf('data:image/') === 0) {
        return extractCatPaletteFromAvatar(S.meta.avatarDataUrl).then(applyCustom3DCat);
      }
      applyCustom3DCat(null);
      return Promise.resolve(null);
    }

    // Standard built-in cat breed -> true sculpted 3D Pixar cat!
    S.driver.mode = 'cat3d';
    S.driver.breed = breed;
    S.driver.customSkin = null;
    S.driver.customModel = null;
    S.driver.furHex = '';
    S.driver.eyeHex = '';
    renderGarageAll();
    applyLocalCustomToRace();
    return Promise.resolve(null);
  }

  /* --------------------------------------------------- Podium Finish Modal */

  function showPodiumModal() {
    if (!S.race) return;
    clearFeed();
    clearHeldKeys();
    Audio.updateContinuous(false, 0, false, 0, 'none', false);
    Audio.tickBgm(0, false, false, S.selectedMapId);

    var local = getLocalRacer();
    var sorted = S.race.racers.slice().sort(function (a, b) { return a.rank - b.rank; });
    var medals = ['🥇', '🥈', '🥉', '4️⃣'];
    var mapSpec = getMapSpec(S.race.track && S.race.track.map ? S.race.track.map.id : S.selectedMapId);
    var mode = S.race.mode || S.selectedMode;
    var laps = S.race.laps || S.selectedLaps;

    var totalMs = Math.max(1000, Math.round((local && local.finishMs) || S.race.elapsedMs || 0));
    var bestLapMs =
      local && local.bestLapMs > 0
        ? Math.min(Math.round(local.bestLapMs), totalMs)
        : Math.round(totalMs / Math.max(1, laps));
    var peakKmh = Math.round(clamp((local && local.peakKmh) || 80, 80, 580));
    var rank = clamp((local && local.rank) || 1, 1, 4);
    var cwwCount = clamp((local && local.cwwCount) || 0, 0, 200);

    S.records.races += 1;
    if (rank <= 3) S.records.podiums = (S.records.podiums || 0) + 1;
    if (rank === 1) S.records.wins += 1;
    var newlyUnlockedKarts = grantKartUnlocksForRank(rank);
    S.records.totalCww += cwwCount;
    if (peakKmh > S.records.highestKmh) S.records.highestKmh = peakKmh;

    var key = bucketKey(mapSpec.id, mode, laps);
    if (!S.records.localBestByMap) S.records.localBestByMap = {};
    var prevRec = S.records.localBestByMap[key];
    var isNewRec = !prevRec || !prevRec.bestTotalMs || totalMs < prevRec.bestTotalMs;
    S.records.localBestByMap[key] = {
      bestTotalMs: isNewRec ? totalMs : prevRec.bestTotalMs,
      bestLapMs: prevRec && prevRec.bestLapMs ? Math.min(prevRec.bestLapMs, bestLapMs) : bestLapMs,
      peakKmh: prevRec && prevRec.peakKmh ? Math.max(prevRec.peakKmh, peakKmh) : peakKmh,
      kartId: isNewRec ? (local ? local.kartId : S.selectedKartId) : prevRec.kartId,
      updatedAt: Date.now(),
    };
    if (mapSpec.id === 'old-pipe' && mode === 'speed' && laps === 3) {
      if (!S.records.bestMs || totalMs < S.records.bestMs) S.records.bestMs = totalMs;
    }
    saveProfileNow();
    updateBestDisplay();

    if (rank === 1) {
      Audio.play('win');
      callSdk('pet', 'react', 'cheer');
    } else {
      callSdk('pet', 'react', 'happy');
    }

    $('podium-trophy').textContent = rank === 1 ? '🏆' : rank === 2 ? '🥈' : '🏁';
    $('podium-grade').textContent =
      rank === 1 && (cwwCount >= 2 || isNewRec)
        ? 'S+'
        : rank === 1
          ? 'S'
          : rank === 2
            ? 'A'
            : 'B';
    $('podium-title').textContent =
      '第 ' +
      rank +
      ' 名 · ' +
      (isNewRec ? '刷新《' + mapSpec.name + '》纪录!! 🎉' : rank === 1 ? mapSpec.name + '车神！' : '精彩完赛！');
    $('podium-sub').textContent = mapSpec.name + ' · ' + laps + ' 圈' + (mode === 'item' ? '道具赛' : '竞速赛');

    var html = '';
    for (var i = 0; i < sorted.length; i++) {
      var r = sorted[i];
      html +=
        '<div class="podium-row' +
        (r.isLocal ? ' is-local' : '') +
        '"><span class="podium-medal">' +
        (medals[i] || i + 1) +
        '</span><span class="podium-rname">' +
        escapeHtml(r.name) +
        (r.isLocal ? ' (你)' : '') +
        '</span><span class="podium-rtime">' +
        formatQqTime(r.finishMs) +
        '</span></div>';
    }
    $('podium-list').innerHTML = html;

    $('podium-stats').innerHTML =
      '<div class="pstat-box"><div class="pstat-val">' +
      peakKmh +
      ' km/h</div><div class="pstat-lbl">最高极速</div></div>' +
      '<div class="pstat-box"><div class="pstat-val">' +
      (local ? local.driftTotalSec.toFixed(1) : '0.0') +
      ' s</div><div class="pstat-lbl">累计漂移</div></div>' +
      '<div class="pstat-box"><div class="pstat-val">' +
      cwwCount +
      ' 次</div><div class="pstat-lbl">WCW/CWW 超级喷</div></div>';

    var unlockBanner = $('podium-unlock-banner');
    if (unlockBanner) {
      if (newlyUnlockedKarts.length > 0) {
        var topNew = newlyUnlockedKarts[newlyUnlockedKarts.length - 1];
        var names = newlyUnlockedKarts.map(function (k) { return k.name + '(' + k.grade + ')'; }).join('、');
        unlockBanner.hidden = false;
        unlockBanner.innerHTML =
          '<span>🎉 恭喜解锁新战车：' + escapeHtml(names) + '！</span>' +
          '<button id="btn-podium-equip-new" class="podium-unlock-btn" type="button" data-kart-id="' + escapeHtml(topNew.id) + '">🏎️ 立即装备</button>';
        var eqBtn = $('btn-podium-equip-new');
        if (eqBtn) {
          eqBtn.addEventListener('click', function () {
            var targetId = eqBtn.dataset.kartId;
            if (targetId && E.KART_BY_ID[targetId] && isKartUnlocked(targetId)) {
              S.selectedKartId = targetId;
              S.previewKartId = '';
              S.customBodyHex = '';
              S.customTrimHex = '';
              Audio.play('win');
              saveProfileNow();
              renderLobbyKarts();
              applyLocalCustomToRace();
              eqBtn.textContent = '✅ 已装备 ' + E.KART_BY_ID[targetId].name;
              eqBtn.disabled = true;
            }
          });
        }
      } else {
        unlockBanner.hidden = true;
        unlockBanner.innerHTML = '';
      }
    }

    resetPodiumAgainBtn(false);
    $('podium-overlay').hidden = false;

    // Automatically upload completed race record to Cloud Leaderboard (within anti-cheat bounds!)
    var minValidMs = laps * 10500;
    if (totalMs >= minValidMs && bestLapMs >= 10500) {
      submitCloudRecord(
        {
          player_id: S.playerId,
          player_name: sanitizePlayerName(S.playerName || S.meta.name || '小黑猫'),
          breed: (S.driver && S.driver.breed) || S.meta.breed || 'black',
          driver_mode: (S.driver && S.driver.mode) || 'cat3d',
          map_id: mapSpec.id,
          mode: mode,
          laps: laps,
          total_ms: totalMs,
          best_lap_ms: Math.min(bestLapMs, totalMs),
          kart_id: (local && local.kartId) || S.selectedKartId,
          peak_kmh: peakKmh,
          rank: rank,
          cww_count: cwwCount,
        },
        isNewRec
      );
    } else if ($('podium-cloud-banner')) {
      $('podium-cloud-banner').className = 'podium-cloud-banner';
      $('podium-cloud-banner').textContent = '☁️ 本地纪录已保存';
    }
  }

  /* ------------------- Dynamic Peripheral Radial Speed-Lines Overlay (Zero-GC Cached) */

  function getSpeedVigCanvas(isSuperGold) {
    if (!S.speedVigCache) S.speedVigCache = {};
    var key = isSuperGold ? 'gold' : 'cyan';
    if (S.speedVigCache[key]) return S.speedVigCache[key];
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var g = c.getContext('2d');
    if (g) {
      var vig = g.createRadialGradient(128, 128, 105, 128, 128, 188);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, isSuperGold ? 'rgba(255, 206, 82, 0.14)' : 'rgba(42, 224, 255, 0.13)');
      g.fillStyle = vig;
      g.fillRect(0, 0, 256, 256);
    }
    S.speedVigCache[key] = c;
    return c;
  }

  function renderSpeedLines(dt, local) {
    var canvas = $('speed-lines');
    if (!canvas) return;

    var isRacing = Boolean(S.race && S.race.phase === 'racing' && !S.lobbyOpen && local);
    var kmh = isRacing ? E.speedToKmh(local.speed) : 0;
    var targetAlpha = kmh > 330 ? clamp((kmh - 330) / 96, 0, 1) : 0;
    S.speedLineAlpha = lerp(S.speedLineAlpha, targetAlpha, 1 - Math.exp(-dt * 8.0));

    if (S.speedLineAlpha < 0.015) {
      if (!S.speedLineCleared) {
        var c0 = canvas.getContext('2d');
        if (c0) c0.clearRect(0, 0, canvas.width, canvas.height);
        S.speedLineCleared = true;
      }
      return;
    }
    S.speedLineCleared = false;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = Math.max(320, Math.round(S.vpW || window.innerWidth || 960));
    var H = Math.max(240, Math.round(S.vpH || window.innerHeight || 540));
    // Half-resolution backing buffer for crisp soft speed streaks with 4x lower 2D compositor fill cost!
    var targetW = Math.min(960, Math.max(320, Math.round(W * 0.65)));
    var targetH = Math.min(540, Math.max(240, Math.round(H * 0.65)));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    var sx = targetW / W;
    var sy = targetH / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Strict phase accumulation (ZERO elapsed * dynamicFreq!)
    var streakSpeed = 2.6 + clamp((kmh - 330) / 110, 0, 1.5) * 2.4;
    S.speedLinePhase = (S.speedLinePhase + dt * streakSpeed) % 1;

    var isSuperGold =
      kmh >= 400 ||
      (local && (local.boostType === 'cww' || local.boostType === 'wcw'));

    var cx = W * 0.5;
    var cy = H * 0.5;
    var diag = Math.sqrt(cx * cx + cy * cy);

    // Subtle corner aura glow from pre-baked 256x256 offscreen sprite (ZERO per-frame gradient allocation!)
    if (S.speedLineAlpha > 0.25) {
      ctx.save();
      ctx.globalAlpha = S.speedLineAlpha;
      ctx.drawImage(getSpeedVigCanvas(isSuperGold), 0, 0, W, H);
      ctx.restore();
    }

    // Zero-gradient 2-segment tapered strokes (eliminates 46 createLinearGradient calls/frame!)
    ctx.lineCap = 'round';
    var tailColorWarm = isSuperGold ? '#ffd452' : '#d7fcff';
    var tailColorCool = isSuperGold ? '#fffce8' : '#40e0ff';
    var tipColor = isSuperGold ? '#ffffff' : '#ebfeff';

    for (var i = 0; i < SPEED_LINES.length; i++) {
      var ln = SPEED_LINES[i];
      var prog = (S.speedLinePhase + ln.offset) % 1;
      var env = Math.sin(prog * Math.PI);
      var alpha = S.speedLineAlpha * env * (isSuperGold ? 0.62 : 0.48);
      if (alpha < 0.03) continue;

      var rStart = diag * (ln.innerFrac + prog * 0.24);
      var segLen = diag * (ln.lenFrac * (0.75 + S.speedLineAlpha * 0.65));
      var rMid = rStart + segLen * 0.55;
      var rEnd = rStart + segLen;
      var cosA = Math.cos(ln.angle);
      var sinA = Math.sin(ln.angle);
      var x0 = cx + cosA * rStart;
      var y0 = cy + sinA * rStart;
      var xm = cx + cosA * rMid;
      var ym = cy + sinA * rMid;
      var x1 = cx + cosA * rEnd;
      var y1 = cy + sinA * rEnd;
      var lw = ln.width * (0.85 + S.speedLineAlpha * 0.55);

      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = ln.warmBias ? tailColorWarm : tailColorCool;
      ctx.lineWidth = lw * 0.72;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xm, ym);
      ctx.stroke();

      ctx.globalAlpha = Math.min(1, alpha * 1.05);
      ctx.strokeStyle = tipColor;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(xm, ym);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------- Exact Minimap & Cat-Eared Black-Chrome Speedometer HUD (Offscreen Static Cached!) */

  function getMinimapStaticCanvas(track, W, H, dpr) {
    var mapKey = ((track.map && track.map.id) || S.selectedMapId || 'm') + '|' + Math.round(W * dpr) + 'x' + Math.round(H * dpr);
    if (S.minimapBgCache && S.minimapBgCache.key === mapKey) {
      return S.minimapBgCache.canvas;
    }
    var off = document.createElement('canvas');
    off.width = Math.round(W * dpr);
    off.height = Math.round(H * dpr);
    var ctx = off.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var pts = track.minimap;
      var b = track.bounds;

      // Bake the entire glowing white track loop + shortcuts + start stripe ONCE per map!
      ctx.save();
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var x = pts[i].x * W;
        var y = pts[i].y * H;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = 'rgba(10, 18, 36, 0.32)';
      ctx.lineWidth = 9.0;
      ctx.stroke();

      ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.lineWidth = 6.6;
      ctx.stroke();

      ctx.shadowColor = 'rgba(232, 248, 255, 0.96)';
      ctx.shadowBlur = 3.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.97)';
      ctx.lineWidth = 4.6;
      ctx.stroke();

      var scs = track.shortcuts;
      if (Array.isArray(scs) && scs.length > 0) {
        ctx.setLineDash([3.5, 2.5]);
        ctx.shadowColor = 'rgba(255, 212, 64, 0.92)';
        ctx.shadowBlur = 4;
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 2.6;
        for (var sci = 0; sci < scs.length; sci++) {
          var sp = scs[sci].minimap;
          if (!sp || sp.length < 2) continue;
          ctx.beginPath();
          for (var spj = 0; spj < sp.length; spj++) {
            var sx = sp[spj].x * W;
            var sy = sp[spj].y * H;
            if (spj === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      ctx.restore();

      var stW = E.trackToWorld(track, track.startS, 0, 0);
      var stX = (0.1 + ((stW.x - b.minX + b.padX) / b.span) * 0.8) * W;
      var stY = (0.1 + ((stW.z - b.minZ + b.padZ) / b.span) * 0.8) * H;
      var rxN = stW.frame ? stW.frame.rx : 1;
      var rzN = stW.frame ? stW.frame.rz : 0;
      var rLen = Math.hypot(rxN, rzN) || 1;
      rxN /= rLen;
      rzN /= rLen;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(12, 18, 34, 0.72)';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(stX - rxN * 4.5, stY - rzN * 4.5);
      ctx.lineTo(stX + rxN * 4.5, stY + rzN * 4.5);
      ctx.stroke();
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(stX - rxN * 4.2, stY - rzN * 4.2);
      ctx.lineTo(stX + rxN * 4.2, stY + rzN * 4.2);
      ctx.stroke();
      ctx.restore();
    }
    S.minimapBgCache = { key: mapKey, canvas: off };
    return off;
  }

  function renderMinimap() {
    if (!S.race) return;
    var canvas = $('gp-minimap');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = 136;
    var H = 136;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var pw = Math.round(W * dpr);
    var ph = Math.round(H * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1 single drawImage blit of pre-baked static track + shortcuts + finish line!
    var bgCanvas = getMinimapStaticCanvas(S.race.track, W, H, dpr);
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    var b = S.race.track.bounds;
    var invSpan = 0.8 / b.span;

    // Draw rival dots first so player crimson marker stays cleanly on top (ZERO shadowBlur/gradients per frame!)
    var localRacer = null;
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    for (var ri = S.race.racers.length - 1; ri >= 0; ri--) {
      var r = S.race.racers[ri];
      if (r.isLocal) {
        localRacer = r;
        continue;
      }
      var rWx = typeof r.renderX === 'number' ? r.renderX : r.worldX;
      var rWz = typeof r.renderZ === 'number' ? r.renderZ : r.worldZ;
      var rx = (0.1 + (rWx - b.minX + b.padX) * invSpan) * W;
      var ry = (0.1 + (rWz - b.minZ + b.padZ) * invSpan) * H;
      ctx.beginPath();
      ctx.arc(rx, ry, 3.6, 0, TAU);
      ctx.fillStyle = SEAT_COLORS[r.seat % 4];
      ctx.fill();
      ctx.stroke();
    }

    // Vivid crimson player dot with luminous layered halo (zero shadowBlur!)
    if (localRacer) {
      var lWx = typeof localRacer.renderX === 'number' ? localRacer.renderX : localRacer.worldX;
      var lWz = typeof localRacer.renderZ === 'number' ? localRacer.renderZ : localRacer.worldZ;
      var px = (0.1 + (lWx - b.minX + b.padX) * invSpan) * W;
      var py = (0.1 + (lWz - b.minZ + b.padZ) * invSpan) * H;

      ctx.fillStyle = 'rgba(255, 56, 74, 0.24)';
      ctx.beginPath();
      ctx.arc(px, py, 9.6, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 6.1, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(12, 18, 36, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = '#ff1e34';
      ctx.beginPath();
      ctx.arc(px, py, 4.4, 0, TAU);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(px - 1.3, py - 1.4, 1.15, 0, TAU);
      ctx.fill();
    }
  }

  function traceShieldPath(ctx, cx, cy, w, h) {
    var hw = w * 0.5;
    var hh = h * 0.5;
    var cut = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - hw + cut, cy - hh);
    ctx.lineTo(cx + hw - cut, cy - hh);
    ctx.lineTo(cx + hw, cy - hh + cut);
    ctx.lineTo(cx + hw - 1.5, cy + hh - 6);
    ctx.quadraticCurveTo(cx + hw - 2.5, cy + hh - 1.5, cx, cy + hh + 2);
    ctx.quadraticCurveTo(cx - hw + 2.5, cy + hh - 1.5, cx - hw + 1.5, cy + hh - 6);
    ctx.lineTo(cx - hw, cy - hh + cut);
    ctx.closePath();
  }

  function drawMetallicCatEar(ctx, cx, cy, side) {
    // Sculpted metallic chrome cat ear perched smoothly atop left/right tachometer bezel (exact concept_05)
    ctx.save();

    // Outer beveled chrome ear shell (tucks cleanly into circular bezel r=70)
    ctx.beginPath();
    ctx.moveTo(cx + side * 62, cy - 30);
    ctx.quadraticCurveTo(cx + side * 67, cy - 64, cx + side * 57, cy - 86);
    ctx.quadraticCurveTo(cx + side * 52, cy - 95, cx + side * 43, cy - 90);
    ctx.quadraticCurveTo(cx + side * 26, cy - 80, cx + side * 14, cy - 66);
    ctx.lineTo(cx + side * 44, cy - 22);
    ctx.closePath();

    var earGrad = ctx.createLinearGradient(
      cx + side * 58,
      cy - 94,
      cx + side * 24,
      cy - 36
    );
    earGrad.addColorStop(0, '#f6faff');
    earGrad.addColorStop(0.24, '#bcc9de');
    earGrad.addColorStop(0.54, '#4d586d');
    earGrad.addColorStop(0.84, '#242c3a');
    earGrad.addColorStop(1, '#0e131d');
    ctx.fillStyle = earGrad;
    ctx.fill();

    // Crisp dark perimeter + bright top chrome bevel highlight
    ctx.strokeStyle = 'rgba(7, 10, 18, 0.94)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + side * 61.5, cy - 39);
    ctx.quadraticCurveTo(cx + side * 64.5, cy - 65, cx + side * 55, cy - 84.5);
    ctx.quadraticCurveTo(cx + side * 51, cy - 92, cx + side * 43.5, cy - 87.5);
    ctx.quadraticCurveTo(cx + side * 29, cy - 79, cx + side * 19, cy - 68.5);
    ctx.strokeStyle = 'rgba(246, 252, 255, 0.84)';
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // Recessed inner dark-titanium ear hollow (entirely above R_OUT=70 with crisp chrome lip!)
    ctx.beginPath();
    ctx.moveTo(cx + side * 59, cy - 47);
    ctx.quadraticCurveTo(cx + side * 59.5, cy - 66, cx + side * 52, cy - 80);
    ctx.quadraticCurveTo(cx + side * 48.5, cy - 84.5, cx + side * 43.5, cy - 81.5);
    ctx.quadraticCurveTo(cx + side * 32, cy - 75, cx + side * 24, cy - 71);
    ctx.quadraticCurveTo(cx + side * 44, cy - 62, cx + side * 59, cy - 47);
    ctx.closePath();

    var innerGrad = ctx.createLinearGradient(
      cx + side * 52,
      cy - 82,
      cx + side * 36,
      cy - 50
    );
    innerGrad.addColorStop(0, '#384357');
    innerGrad.addColorStop(0.46, '#181f2c');
    innerGrad.addColorStop(1, '#080c14');
    ctx.fillStyle = innerGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(6, 9, 15, 0.94)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle specular metallic sheen inside ear hollow
    ctx.beginPath();
    ctx.moveTo(cx + side * 55.5, cy - 54);
    ctx.quadraticCurveTo(cx + side * 55.5, cy - 68, cx + side * 49.5, cy - 77.5);
    ctx.strokeStyle = 'rgba(188, 208, 234, 0.36)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.restore();
  }

  function getSpeedoStaticCache(LW, LH, dpr, liveCtx) {
    var key = Math.round(LW * dpr) + 'x' + Math.round(LH * dpr);
    if (S.speedoBgCache && S.speedoBgCache.key === key) {
      return S.speedoBgCache;
    }
    var off = document.createElement('canvas');
    off.width = Math.round(LW * dpr);
    off.height = Math.round(LH * dpr);
    var ctx = off.getContext('2d');
    var cx = LW * 0.5;
    var cy = 106;
    var R_OUT = 70;
    var R_IN = 62;
    var R_ARC = 50;
    var startA = Math.PI * 0.98;
    var endA = Math.PI * 2.02;
    var sweep = endA - startA;
    var maxDial = 400;

    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 1. Sculpted Metallic Chrome Cat Ears
      drawMetallicCatEar(ctx, cx, cy, -1);
      drawMetallicCatEar(ctx, cx, cy, 1);

      // 2. Outer Brushed Black-Chrome Circular Bezel
      var rimGrad = ctx.createLinearGradient(cx - 26, cy - R_OUT, cx + 26, cy + R_OUT);
      rimGrad.addColorStop(0, '#eef5ff');
      rimGrad.addColorStop(0.18, '#b2c0d6');
      rimGrad.addColorStop(0.46, '#394356');
      rimGrad.addColorStop(0.76, '#58647a');
      rimGrad.addColorStop(1, '#121824');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R_OUT, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(6, 10, 18, 0.94)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, R_OUT - 2.2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, R_OUT - 2.2, Math.PI * 0.12, Math.PI * 0.88);
      ctx.strokeStyle = 'rgba(182, 212, 244, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, R_IN + 2.2, 0, TAU);
      ctx.fillStyle = '#070a12';
      ctx.fill();

      // 3. Glossy Dark-Carbon Inner Dial Face + Stripes + Glass + Static Arc Base + Ticks + Numerals
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R_IN, 0, TAU);
      ctx.clip();

      var faceGrad = ctx.createRadialGradient(cx, cy - 26, 6, cx, cy, R_IN + 4);
      faceGrad.addColorStop(0, '#2a3345');
      faceGrad.addColorStop(0.54, '#131824');
      faceGrad.addColorStop(1, '#060910');
      ctx.fillStyle = faceGrad;
      ctx.fillRect(cx - R_IN, cy - R_IN, R_IN * 2, R_IN * 2);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
      ctx.lineWidth = 1;
      for (var d = -R_IN * 2; d <= R_IN * 2; d += 5) {
        ctx.beginPath();
        ctx.moveTo(cx - R_IN + d, cy - R_IN);
        ctx.lineTo(cx - R_IN + d + R_IN, cy + R_IN);
        ctx.stroke();
      }

      var glassGrad = ctx.createLinearGradient(cx, cy - R_IN, cx, cy - 2);
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      glassGrad.addColorStop(0.55, 'rgba(210, 232, 255, 0.04)');
      glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 29, R_IN * 0.88, R_IN * 0.56, 0, 0, TAU);
      ctx.fill();

      var baseArcGrad = ctx.createLinearGradient(cx - R_ARC, cy, cx + R_ARC, cy);
      baseArcGrad.addColorStop(0, '#2de860');
      baseArcGrad.addColorStop(0.38, '#a6f232');
      baseArcGrad.addColorStop(0.66, '#ffd22e');
      baseArcGrad.addColorStop(0.86, '#ff861c');
      baseArcGrad.addColorStop(1, '#ff3c1c');

      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, R_ARC, startA, endA);
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = baseArcGrad;
      ctx.lineWidth = 8.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R_ARC, startA, endA);
      ctx.stroke();
      ctx.restore();

      // Static Tick Marks & Speed Numerals (0, 100, 200, 300) + KM/H label
      for (var t = 0; t <= 16; t++) {
        var tf = t / 16;
        var ta = startA + sweep * tf;
        var isMajor = (t % 4) === 0;
        var isMid = (t % 2) === 0;
        var rOuter = R_ARC + 6.2;
        var rInner = isMajor ? R_ARC - 5.2 : isMid ? R_ARC - 2.0 : R_ARC + 0.5;
        ctx.strokeStyle =
          tf >= 0.75
            ? (isMajor ? '#ff8b66' : 'rgba(255, 128, 86, 0.65)')
            : (isMajor ? '#ffffff' : 'rgba(220, 234, 255, 0.55)');
        ctx.lineWidth = isMajor ? 1.95 : isMid ? 1.2 : 0.9;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ta) * rInner, cy + Math.sin(ta) * rInner);
        ctx.lineTo(cx + Math.cos(ta) * rOuter, cy + Math.sin(ta) * rOuter);
        ctx.stroke();
      }

      ctx.font = 'italic 800 9.5px -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var labels = [
        { v: 0, dx: 4, dy: 0 },
        { v: 100, dx: 2, dy: 2 },
        { v: 200, dx: 0, dy: 2 },
        { v: 300, dx: -2, dy: 2 },
      ];
      for (var li = 0; li < labels.length; li++) {
        var lb = labels[li];
        var la = startA + (lb.v / maxDial) * sweep;
        var lx = cx + Math.cos(la) * (R_ARC - 16) + lb.dx;
        var ly = cy + Math.sin(la) * (R_ARC - 16) + lb.dy;
        ctx.fillStyle = lb.v >= 300 ? '#ffd8a8' : '#edf5ff';
        ctx.fillText(String(lb.v), lx, ly);
      }

      ctx.fillStyle = 'rgba(214, 230, 252, 0.88)';
      ctx.font = '800 9.5px -apple-system, "Segoe UI", sans-serif';
      ctx.fillText('KM/H', cx, cy + 45);
      ctx.restore();
    }

    // Pre-build reusable gradients bound to liveCtx (ZERO per-frame gradient allocations!)
    var badgeCx = cx;
    var badgeCy = cy + R_OUT - 1;
    var arcGrad = liveCtx.createLinearGradient(cx - R_ARC, cy, cx + R_ARC, cy);
    arcGrad.addColorStop(0, '#2de860');
    arcGrad.addColorStop(0.38, '#a6f232');
    arcGrad.addColorStop(0.66, '#ffd22e');
    arcGrad.addColorStop(0.86, '#ff861c');
    arcGrad.addColorStop(1, '#ff3c1c');

    var wedgeGradStd = liveCtx.createRadialGradient(cx, cy, 8, cx, cy, R_ARC + 2);
    wedgeGradStd.addColorStop(0, 'rgba(255, 198, 42, 0.02)');
    wedgeGradStd.addColorStop(0.5, 'rgba(255, 168, 32, 0.28)');
    wedgeGradStd.addColorStop(1, 'rgba(255, 96, 24, 0.52)');

    var wedgeGradCww = liveCtx.createRadialGradient(cx, cy, 8, cx, cy, R_ARC + 2);
    wedgeGradCww.addColorStop(0, 'rgba(255, 198, 42, 0.02)');
    wedgeGradCww.addColorStop(0.5, 'rgba(255, 214, 72, 0.36)');
    wedgeGradCww.addColorStop(1, 'rgba(255, 96, 24, 0.52)');

    var needleGrad = liveCtx.createLinearGradient(-6, 0, R_ARC + 4, 0);
    needleGrad.addColorStop(0, '#a81818');
    needleGrad.addColorStop(0.32, '#ff3a28');
    needleGrad.addColorStop(0.76, '#ffcb38');
    needleGrad.addColorStop(1, '#fffbe6');

    var hubGrad = liveCtx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
    hubGrad.addColorStop(0, '#dce6f6');
    hubGrad.addColorStop(0.45, '#59667d');
    hubGrad.addColorStop(1, '#121824');

    var shieldRimSup = liveCtx.createLinearGradient(badgeCx, badgeCy - 14, badgeCx, badgeCy + 14);
    shieldRimSup.addColorStop(0, '#fff9c4');
    shieldRimSup.addColorStop(0.42, '#f2c144');
    shieldRimSup.addColorStop(0.75, '#7c5818');
    shieldRimSup.addColorStop(1, '#e8c468');

    var shieldRimStd = liveCtx.createLinearGradient(badgeCx, badgeCy - 14, badgeCx, badgeCy + 14);
    shieldRimStd.addColorStop(0, '#eef5ff');
    shieldRimStd.addColorStop(0.45, '#92a2bc');
    shieldRimStd.addColorStop(0.78, '#384358');
    shieldRimStd.addColorStop(1, '#bccbe0');

    var plateGrad = liveCtx.createLinearGradient(badgeCx, badgeCy - 10, badgeCx, badgeCy + 10);
    plateGrad.addColorStop(0, '#2a3346');
    plateGrad.addColorStop(0.48, '#121723');
    plateGrad.addColorStop(1, '#080c14');

    var sGrad = liveCtx.createLinearGradient(badgeCx, badgeCy - 8, badgeCx, badgeCy + 8);
    sGrad.addColorStop(0, '#fffce0');
    sGrad.addColorStop(0.52, '#ffd440');
    sGrad.addColorStop(1, '#ff8e14');

    S.speedoBgCache = {
      key: key,
      canvas: off,
      arcGrad: arcGrad,
      wedgeGradStd: wedgeGradStd,
      wedgeGradCww: wedgeGradCww,
      needleGrad: needleGrad,
      hubGrad: hubGrad,
      shieldRimSup: shieldRimSup,
      shieldRimStd: shieldRimStd,
      plateGrad: plateGrad,
      sGrad: sGrad,
    };
    return S.speedoBgCache;
  }

  function drawSpeedometer() {
    if (!S.race) return;
    var local = getLocalRacer();
    if (!local) return;
    var canvas = $('gp-speedo');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var LW = 186;
    var LH = 196;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var pw = Math.round(LW * dpr);
    var ph = Math.round(LH * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    var cache = getSpeedoStaticCache(LW, LH, dpr, ctx);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LW, LH);
    // 1 single drawImage blit for chrome cat ears, bezel, carbon dial, ticks, and numerals!
    ctx.drawImage(cache.canvas, 0, 0, LW, LH);

    var cx = LW * 0.5;
    var cy = 106;
    var R_OUT = 70;
    var R_ARC = 50;

    var kmh = E.speedToKmh(local.speed);
    var maxDial = 400;
    var frac = clamp(kmh / maxDial, 0, 1);
    var isN2o = local.n2oTimer > 0 || (local.padTimer || 0) > 0;
    var isCww = local.boostType === 'cww' || local.boostType === 'wcw';
    var isSuperGear = isN2o || isCww || kmh >= 360;
    var pulse = 0.5 + 0.5 * Math.sin(S.speedoPulsePhase);

    var startA = Math.PI * 0.98;
    var endA = Math.PI * 2.02;
    var sweep = endA - startA;
    var needleA = startA + sweep * frac;

    // Dynamic Speed Arc & High-Speed Wedge
    ctx.lineCap = 'butt';
    if (frac > 0.005) {
      ctx.globalAlpha = 0.28 + (isSuperGear ? 0.14 * pulse : 0);
      ctx.strokeStyle = cache.arcGrad;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, R_ARC, startA, needleA);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = cache.arcGrad;
      ctx.lineWidth = 8.8;
      ctx.beginPath();
      ctx.arc(cx, cy, R_ARC, startA, needleA);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(cx, cy, R_ARC + 3.2, startA, needleA);
      ctx.stroke();
    }

    if (frac > 0.55) {
      var trailSpan = Math.min(0.46, (frac - 0.5) * 0.92);
      var trailStart = Math.max(startA, needleA - trailSpan);
      ctx.fillStyle = isCww ? cache.wedgeGradCww : cache.wedgeGradStd;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R_ARC - 4, trailStart, needleA);
      ctx.closePath();
      ctx.fill();
    }

    // Sharp Glowing Crimson-Gold Speed Needle (layered glow, ZERO shadowBlur!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleA);
    ctx.fillStyle = isSuperGear ? 'rgba(255, 196, 48, 0.26)' : 'rgba(255, 72, 48, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-8, -4.6);
    ctx.lineTo(R_ARC + 4.5, -2.1);
    ctx.lineTo(R_ARC + 4.5, 2.1);
    ctx.lineTo(-8, 4.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = cache.needleGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -2.5);
    ctx.lineTo(R_ARC + 3.5, -0.7);
    ctx.lineTo(R_ARC + 3.5, 0.7);
    ctx.lineTo(-8, 2.5);
    ctx.closePath();
    ctx.fill();

    if (isN2o || isCww || kmh >= 340) {
      ctx.strokeStyle = isCww ? '#fff8cc' : '#b8f6ff';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(R_ARC + 3.5, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Metallic Pivot Hub
    ctx.fillStyle = cache.hubGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#070a10';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#141b28';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.4, 0, TAU);
    ctx.fill();

    // Bold Italic Digital Speed Readout (zero shadowBlur!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 30px -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = isCww
      ? 'rgba(255, 212, 64, 0.32)'
      : isN2o
        ? 'rgba(64, 232, 255, 0.28)'
        : 'rgba(184, 224, 255, 0.18)';
    ctx.fillText(String(kmh), cx - 1, cy + 29.5);
    ctx.fillStyle = isCww ? '#fff4a8' : '#ffffff';
    ctx.fillText(String(kmh), cx - 1, cy + 28);

    // Glossy Beveled Metallic Gear Shield Badge at Bottom Rim
    var badgeCx = cx;
    var badgeCy = cy + R_OUT - 1;
    var badgeW = 35;
    var badgeH = 25;
    var gearText = isSuperGear ? 'S' : String(clamp(Math.floor(kmh / 62) + 1, 1, 6));

    if (isSuperGear) {
      traceShieldPath(ctx, badgeCx, badgeCy, badgeW + 5, badgeH + 5);
      ctx.fillStyle = 'rgba(255, 198, 42, ' + (0.24 + 0.12 * pulse).toFixed(2) + ')';
      ctx.fill();
    }

    traceShieldPath(ctx, badgeCx, badgeCy, badgeW, badgeH);
    ctx.fillStyle = isSuperGear ? cache.shieldRimSup : cache.shieldRimStd;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    traceShieldPath(ctx, badgeCx, badgeCy, badgeW - 6.5, badgeH - 6.5);
    ctx.fillStyle = cache.plateGrad;
    ctx.fill();

    ctx.font = 'italic 900 16px -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = isSuperGear ? cache.sGrad : '#edf5ff';
    ctx.fillText(gearText, badgeCx - 0.5, badgeCy + 1);
  }

  function computeRosterPipsState(racer, isLocal) {
    var filled = 0;
    var pipClass = 'is-green';
    var boosting = racer.n2oTimer > 0 || racer.boostTimer > 0 || (racer.padTimer || 0) > 0;
    var isSuper = racer.boostType === 'cww' || racer.boostType === 'wcw';
    if (isSuper) {
      filled = 5;
      pipClass = 'is-gold';
    } else if (boosting) {
      filled = 5;
      pipClass = 'is-cyan';
    } else if (isLocal) {
      filled = clamp(Math.round((racer.n2oCharge / 100) * 3) + (racer.n2oTanks * 2), 1, 5);
      pipClass = 'is-green';
    } else {
      var spdFrac = clamp(E.speedToKmh(racer.speed) / 300, 0, 1);
      filled = clamp(Math.round(spdFrac * 4) + (racer.drifting ? 1 : 0), 1, 5);
      pipClass = racer.rank === 1 ? 'is-green' : 'is-red';
    }
    return { filled: filled, pipClass: pipClass };
  }

  function renderRosterPips(racer, isLocal) {
    var st = computeRosterPipsState(racer, isLocal);
    var out = '<span class="roster-pips">';
    for (var p = 0; p < 5; p++) {
      out += '<i class="r-pip' + (p < st.filled ? ' ' + st.pipClass : '') + '"></i>';
    }
    out += '</span>';
    return out;
  }

  function syncRosterAvatarSlot(slotEl, driverObj, breedFallback, size, avatarFallback) {
    if (!slotEl) return;
    var sz = size || 20;
    var imgUrl =
      validAvatarUrl(driverObj && driverObj.avatarDataUrl) ||
      validAvatarUrl(avatarFallback) ||
      (driverObj === S.driver && (!S.hasCustomDriver || driverObj.mode === 'avatar3d' || driverObj.mode === 'glb3d')
        ? getSelfPortraitUrl(null)
        : null);
    if (imgUrl && (!driverObj || driverObj.mode !== 'human3d')) {
      if (slotEl._avaKind === 'img' && slotEl._avaImg && slotEl._avaImg.parentNode === slotEl) {
        if (slotEl._avaSrc !== imgUrl) {
          slotEl._avaImg.src = imgUrl;
          slotEl._avaSrc = imgUrl;
        }
        return;
      }
      var img = document.createElement('img');
      img.alt = '';
      img.src = imgUrl;
      slotEl.textContent = '';
      slotEl.appendChild(img);
      slotEl._avaKind = 'img';
      slotEl._avaSrc = imgUrl;
      slotEl._avaKey = '';
      slotEl._avaImg = img;
      return;
    }
    var svgKey;
    var svgHtml;
    if (driverObj && driverObj.mode === 'human3d') {
      svgKey = 'h:' + sz + ':' + (driverObj.humanStyle || '') + ':' + (driverObj.hairHex || '') + ':' + (driverObj.scarfHex || '');
      if (slotEl._avaKind === 'svg' && slotEl._avaKey === svgKey) return;
      svgHtml = buildMiniHumanSvg(driverObj.humanStyle, sz, driverObj.hairHex, driverObj.scarfHex);
    } else {
      var breed = (driverObj && driverObj.breed) || breedFallback || 'black';
      var furHex = driverObj ? driverObj.furHex || '' : '';
      var scarfHex = driverObj ? driverObj.scarfHex || '' : '';
      svgKey = 'c:' + sz + ':' + breed + ':' + furHex + ':' + scarfHex;
      if (slotEl._avaKind === 'svg' && slotEl._avaKey === svgKey) return;
      svgHtml = buildMiniCatSvg(breed, sz, furHex, scarfHex);
    }
    slotEl.innerHTML = svgHtml;
    slotEl._avaKind = 'svg';
    slotEl._avaKey = svgKey;
    slotEl._avaSrc = '';
    slotEl._avaImg = null;
  }

  function updateHudBoardDom(local, kmh) {
    var boardEl = $('hud-board');
    if (!boardEl || !S.race || !Array.isArray(S.race.racers) || S.race.racers.length === 0) return;

    var cache = S.hudBoardCache;
    if (!cache || cache.el !== boardEl || boardEl.firstElementChild !== cache.heroEl) {
      var heroEl = document.createElement('div');
      heroEl.className = 'roster-hero';
      var heroAva = document.createElement('span');
      heroAva.className = 'roster-hero-ava';
      var heroMeta = document.createElement('div');
      heroMeta.className = 'roster-hero-meta';
      var heroName = document.createElement('span');
      heroName.className = 'roster-hero-name';
      var heroTag = document.createElement('span');
      heroTag.className = 'roster-hero-tag';
      heroMeta.appendChild(heroName);
      heroMeta.appendChild(heroTag);
      heroEl.appendChild(heroAva);
      heroEl.appendChild(heroMeta);

      boardEl.textContent = '';
      boardEl.appendChild(heroEl);

      cache = {
        el: boardEl,
        heroEl: heroEl,
        heroAva: heroAva,
        heroName: heroName,
        heroTag: heroTag,
        rowsByKey: Object.create(null),
      };
      S.hudBoardCache = cache;
    }

    var selKart = E.KART_BY_ID[local.kartId] || E.KARTS[0];
    syncRosterAvatarSlot(cache.heroAva, local.driver, local.breed, 30, local.avatarDataUrl);
    var localName = String(local.name || '');
    if (cache.heroName.textContent !== localName) cache.heroName.textContent = localName;
    var tagText = selKart.grade + ' · ' + kmh + ' KM/H';
    if (cache.heroTag.textContent !== tagText) cache.heroTag.textContent = tagText;

    var sorted = S.race.racers.slice().sort(function (a, b) { return a.rank - b.rank; });
    var leaderDist = sorted[0].totalDist;
    var activeKeys = Object.create(null);

    for (var i = 0; i < sorted.length; i++) {
      var r = sorted[i];
      var key = String(r.uid || ('seat_' + r.seat)) + ':' + String(r.seat);
      activeKeys[key] = true;

      var entry = cache.rowsByKey[key];
      if (!entry) {
        var rowEl = document.createElement('div');
        rowEl.className = 'roster-row';
        var avaEl = document.createElement('span');
        avaEl.className = 'roster-ava';
        var nameEl = document.createElement('span');
        nameEl.className = 'roster-name';
        var pipsWrap = document.createElement('span');
        pipsWrap.className = 'roster-pips';
        var pips = [];
        for (var pInit = 0; pInit < 5; pInit++) {
          var pipEl = document.createElement('i');
          pipEl.className = 'r-pip';
          pipsWrap.appendChild(pipEl);
          pips.push(pipEl);
        }
        var gapEl = document.createElement('span');
        gapEl.className = 'roster-gap';
        rowEl.appendChild(avaEl);
        rowEl.appendChild(nameEl);
        rowEl.appendChild(pipsWrap);
        rowEl.appendChild(gapEl);
        entry = {
          rowEl: rowEl,
          avaEl: avaEl,
          nameEl: nameEl,
          pips: pips,
          gapEl: gapEl,
        };
        cache.rowsByKey[key] = entry;
      }

      entry.rowEl.classList.toggle('is-local', Boolean(r.isLocal));
      syncRosterAvatarSlot(entry.avaEl, r.driver, r.breed, 17, r.avatarDataUrl);
      var rName = String(r.name || '');
      if (entry.nameEl.textContent !== rName) entry.nameEl.textContent = rName;

      var pipState = computeRosterPipsState(r, r.isLocal);
      for (var p = 0; p < 5; p++) {
        var pipCls = p < pipState.filled ? 'r-pip ' + pipState.pipClass : 'r-pip';
        if (entry.pips[p].className !== pipCls) entry.pips[p].className = pipCls;
      }

      var gapM = Math.max(0, Math.round(leaderDist - r.totalDist));
      var gapText = i === 0 ? '1ST' : '-' + gapM + 'm';
      if (entry.gapEl.textContent !== gapText) entry.gapEl.textContent = gapText;

      var expectedChild = boardEl.children[i + 1] || null;
      if (expectedChild !== entry.rowEl) {
        boardEl.insertBefore(entry.rowEl, expectedChild);
      }
    }

    var existingKeys = Object.keys(cache.rowsByKey);
    for (var ek = 0; ek < existingKeys.length; ek++) {
      var k = existingKeys[ek];
      if (!activeKeys[k]) {
        var stale = cache.rowsByKey[k];
        if (stale && stale.rowEl && stale.rowEl.parentNode === boardEl) {
          boardEl.removeChild(stale.rowEl);
        }
        delete cache.rowsByKey[k];
      }
    }
  }

  function updateHudDom(nowMs) {
    if (!S.race) return;
    var local = getLocalRacer();
    if (!local) return;
    var kmh = E.speedToKmh(local.speed);
    var isItemMode = S.race.mode === 'item';

    $('hud-rank-num').textContent = String(local.rank);
    $('hud-rank-ord').textContent = rankOrd(local.rank);
    $('hud-lap').textContent = local.lap + '/' + S.race.laps;
    $('hud-timer').textContent = formatQqTime(S.race.elapsedMs);

    if ($('hud-mode-tag')) {
      $('hud-mode-tag').textContent = isItemMode ? '道具' : '竞速';
      $('hud-mode-tag').classList.toggle('is-item', isItemMode);
    }

    // Speed Mode N2O Cards vs Item Mode Dual Battle Slots
    $('btn-n2o').hidden = isItemMode;
    $('hud-item-strip').hidden = !isItemMode;

    if (isItemMode) {
      var items = local.items || [];
      var sp0 = items[0] ? E.ITEM_BY_ID[items[0]] : null;
      var sp1 = items[1] ? E.ITEM_BY_ID[items[1]] : null;
      if ($('item-slot-0')) $('item-slot-0').classList.toggle('has-item', Boolean(sp0));
      if ($('item-icon-0')) $('item-icon-0').textContent = sp0 ? sp0.icon : '🎁';
      if ($('item-name-0')) $('item-name-0').textContent = sp0 ? sp0.name : '空位';
      if ($('item-slot-1')) $('item-slot-1').classList.toggle('has-item', Boolean(sp1));
      if ($('item-icon-1')) $('item-icon-1').textContent = sp1 ? sp1.icon : '·';
      if ($('item-name-1')) $('item-name-1').textContent = sp1 ? sp1.name : '副槽';
    } else {
      var activeBoost = local.n2oTimer > 0 || local.boostType === 'cww' || local.boostType === 'wcw';
      var t0 = $('tank-0');
      var t1 = $('tank-1');
      var has0 = local.n2oTanks >= 1;
      var has1 = local.n2oTanks >= 2;
      t0.classList.toggle('is-full', has0);
      t0.classList.toggle('is-ready', has0);
      t0.classList.toggle('is-boosting', activeBoost);
      t1.classList.toggle('is-full', has1);
      t1.classList.toggle('is-ready', has1);
      t1.classList.toggle('is-boosting', activeBoost && has1);
    }

    // Missile Lock-on HUD Alert
    var lockedWarn = Boolean(S.race.phase === 'racing' && !S.lobbyOpen && local.lockedByMissile);
    if ($('missile-warn')) $('missile-warn').hidden = !lockedWarn;
    if (lockedWarn && nowMs - S.lastMissileWarnMs > 560) {
      S.lastMissileWarnMs = nowMs;
      Audio.play('missile_lock');
    }

    // Bottom-Center Brushed-Chrome Electric-Cyan N2O Liquid Bar
    var fillEl = $('n2o-fill');
    fillEl.style.width = clamp(local.n2oCharge, 0, 100).toFixed(1) + '%';
    fillEl.classList.toggle(
      'is-gold',
      (local.drifting && local.driftTier === 3) || local.boostType === 'cww' || local.boostType === 'wcw'
    );

    // Manual Mini-Boost / Double-Boost / Air-Boost prompt above Speedometer
    var canAirBoost = local.isAirborne && local.airY > 0.35 && !local.airBoostUsed && S.race.phase === 'racing';
    var showMiniPrompt = local.miniBoostWindow > 0 && local.miniBoostCount >= 1 && !local.isAirborne && S.race.phase === 'racing';
    var showBoostBtn = canAirBoost || showMiniPrompt;
    var miniBtn = $('btn-mini-boost');
    if (miniBtn) {
      miniBtn.hidden = !showBoostBtn;
      if (canAirBoost) {
        miniBtn.innerHTML = '✈️ 按 <kbd>↑</kbd> 触发空喷!';
      } else if (showMiniPrompt) {
        miniBtn.innerHTML = local.miniBoostUsed >= 1
          ? '🔥 再按 <kbd>↑</kbd> 触发双喷!'
          : '💨 按 <kbd>↑</kbd> 触发小喷!';
      }
    }

    // Authentic QQ Speed PC Bottom Key-Hint LEDs
    if ($('kh-left')) $('kh-left').classList.toggle('is-lit', S.keys.left);
    if ($('kh-right')) $('kh-right').classList.toggle('is-lit', S.keys.right);
    if ($('kh-up')) $('kh-up').classList.toggle('is-lit', S.keys.up || showBoostBtn || local.miniTimer > 0);
    if ($('kh-down')) $('kh-down').classList.toggle('is-lit', S.keys.down);
    if ($('kh-drift')) $('kh-drift').classList.toggle('is-lit', S.keys.drift || local.drifting);
    if ($('kh-n2o')) {
      $('kh-n2o').classList.toggle(
        'is-lit',
        S.keys.ctrl || local.n2oTimer > 0 || (local.padTimer || 0) > 0 || (local.shieldTimer || 0) > 0 || (local.magnetTimer || 0) > 0
      );
    }
    if ($('kh-n2o-lbl')) $('kh-n2o-lbl').textContent = isItemMode ? '道具' : '大喷';
    if ($('kh-reset')) $('kh-reset').classList.toggle('is-lit', S.resetFlashTimer > 0);
    if ($('kh-cam')) $('kh-cam').classList.toggle('is-lit', S.camFlashTimer > 0);

    // QQ-Speed Mobile Dual-Thumb Touch Controls State Sync
    updateTouchControlsHud(local, isItemMode, canAirBoost, showMiniPrompt);

    // Traffic Lights & Countdown
    var cdEl = $('countdown-el');
    var tlWrap = $('traffic-lights');
    var l0 = $('tl-0'), l1 = $('tl-1'), l2 = $('tl-2');
    if (S.race.phase === 'countdown') {
      var num = Math.ceil(S.race.countdown);
      cdEl.hidden = false;
      cdEl.classList.remove('is-go');
      cdEl.textContent = num >= 1 ? String(num) : 'GO!';
      tlWrap.hidden = false;
      l0.className = 'tl-lamp' + (num <= 3 ? ' is-red' : '');
      l1.className = 'tl-lamp' + (num <= 2 ? ' is-amber' : '');
      l2.className = 'tl-lamp' + (num <= 1 ? ' is-amber' : '');
      if (num < S.lastCountdownNum && num >= 1) {
        S.lastCountdownNum = num;
        Audio.play('beep');
      }
    } else if (S.race.goBannerTimer > 0) {
      cdEl.hidden = false;
      cdEl.classList.add('is-go');
      cdEl.textContent = 'GO!';
      tlWrap.hidden = false;
      l0.className = 'tl-lamp is-green';
      l1.className = 'tl-lamp is-green';
      l2.className = 'tl-lamp is-green';
    } else {
      cdEl.hidden = true;
      tlWrap.hidden = true;
    }

    // Lookahead Turn / Landmark Alert across ALL 5 Maps
    var hintEl = $('hud-turn-hint');
    if (S.race.phase === 'racing' && !S.lobbyOpen) {
      var hint = E.getTrackHint(S.race.track, local.s);
      if (hint) {
        hintEl.hidden = false;
        hintEl.textContent = hint.label;
        var isLandmark = hint.kind !== 'left' && hint.kind !== 'right';
        hintEl.className = 'turn-hint-pill' + (isLandmark ? ' is-pipe' : '');
      } else {
        hintEl.hidden = true;
      }
    } else {
      hintEl.hidden = true;
    }

    // Combo badge
    var comboEl = $('combo-pill');
    if (S.comboCount >= 2 && S.comboTimer > 0 && S.race.phase === 'racing') {
      comboEl.hidden = false;
      comboEl.textContent = '🔥 ' + S.comboCount + 'x 连喷节奏!';
    } else {
      comboEl.hidden = true;
    }

    // Top-Left Translucent Dark-Glass Roster refresh every 150ms (in-place keyed DOM updates, zero <img> thrash)
    if (nowMs - S.lastBoardMs > 150) {
      S.lastBoardMs = nowMs;
      updateHudBoardDom(local, kmh);
    }
  }

  /* --------------------------------------------------- Main Game Loop */

  function drainRaceEvents() {
    if (!S.race || S.race.events.length === 0) return;
    var local = getLocalRacer();
    if (!local) return;
    var mapMeta = MAP_META[S.selectedMapId] || MAP_META['old-pipe'];
    var evs = S.race.events.splice(0, S.race.events.length);

    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i];
      var isLocalEv = ev.seat === undefined || ev.seat === local.seat;

      if (ev.kind === 'go') {
        Audio.play('go');
        if (S.feedTimer > 0.5) S.feedTimer = 0.5;
      } else if (ev.kind === 'shortcut_enter' && isLocalEv) {
        Audio.play('boost_pad');
        showTrick(ev.label || '⚡ 切入近道!!', 'subtle-gold');
      } else if (ev.kind === 'jump' && isLocalEv) {
        Audio.play('jump');
        showTrick(ev.label || mapMeta.jumpLabel || '🚀 腾空飞跃！', 'subtle-gold');
      } else if (ev.kind === 'land_boost' && isLocalEv) {
        Audio.play('land_boost');
        showTrick('⚡ 落地小喷就绪！', 'subtle-gold');
      } else if (ev.kind === 'boost_pad' && isLocalEv) {
        Audio.play('boost_pad');
        showTrick('⚡ 加速带冲刺!', 'subtle-gold');
        S.shakeTimer = 0.12;
        S.shakeMag = 0.12;
      } else if (ev.kind === 'reset' && isLocalEv) {
        S.resetFlashTimer = 0.32;
        Audio.play('tank');
        showTrick('🔄 赛道一键复位!', 'subtle');
      } else if (ev.kind === 'scrape' && isLocalEv) {
        var nowS = performance.now();
        if (nowS - S.lastScrapeMs > 180) {
          S.lastScrapeMs = nowS;
          Audio.play('scrape');
          S.shakeTimer = 0.08;
          S.shakeMag = 0.12;
        }
      } else if (ev.kind === 'tank_full' && isLocalEv) {
        Audio.play('tank');
        setFeed('⚡ 氮气集满！按 Ctrl 释放 N2O 大喷', 2.4);
      } else if (ev.kind === 'item_pickup' && isLocalEv) {
        Audio.play('item_pickup');
        setFeed(ev.label || '🎁 获得道具！按 Ctrl 释放', 2.0);
      } else if (ev.kind === 'item_swap' && isLocalEv) {
        Audio.play('click');
      } else if (ev.kind === 'item_use' && isLocalEv) {
        if (ev.itemId === 'banana') Audio.play('banana_drop');
        else if (ev.itemId === 'missile') Audio.play('missile_fire');
        else if (ev.itemId === 'lightning') Audio.play('lightning');
        else if (ev.itemId === 'shield') Audio.play('shield_on');
        else if (ev.itemId === 'magnet') Audio.play('magnet');
        else if (ev.itemId === 'nitro') Audio.play('n2o');
        if (ev.label) showTrick(ev.label, 'subtle');
      } else if (ev.kind === 'banana_hit' && isLocalEv) {
        Audio.play('banana_hit');
        showTrick('🍌 踩到香蕉皮打滑!', false);
        S.shakeTimer = 0.22;
        S.shakeMag = 0.22;
      } else if (ev.kind === 'missile_hit' && isLocalEv) {
        Audio.play('missile_hit');
        showTrick('🚀 被喵导弹轰飞!', false);
        S.shakeTimer = 0.28;
        S.shakeMag = 0.28;
      } else if (ev.kind === 'lightning_hit' && isLocalEv) {
        Audio.play('lightning');
        showTrick('⚡ 遭闪电雷击!', false);
        S.shakeTimer = 0.26;
        S.shakeMag = 0.24;
      } else if (ev.kind === 'shield_block' && isLocalEv) {
        Audio.play('shield_block');
        showTrick('🛡️ 护盾完美格挡!', 'subtle-gold');
      } else if (ev.kind === 'trick' && isLocalEv) {
        var tr = ev.trick || '';
        S.comboCount = S.comboTimer > 0 ? Math.min(9, S.comboCount + 1) : 1;
        S.comboTimer = 4.0;
        if (tr === 'cut_drift') {
          showTrick(ev.label || '⚡ 断位就绪 · 按↑双喷!', 'subtle-gold');
        } else if (tr === 'quick_exit') {
          showTrick(ev.label || '💨 快速出弯 · 按↑双喷!', 'subtle');
        } else if (tr === 'air_boost') {
          showTrick(ev.label || '✈️ 空喷!', 'subtle');
          Audio.play('air_boost');
        } else if (tr === 'air_cww') {
          showTrick(ev.label || '✈️ 空中 CWW 起飞!!', 'cww');
          Audio.play('cww');
          S.shakeTimer = 0.22;
          S.shakeMag = 0.22;
          callSdk('pet', 'react', 'cheer');
        } else if (tr === 'cww' || tr === 'wcw') {
          showTrick(ev.label, 'cww');
          Audio.play('cww');
          S.shakeTimer = 0.2;
          S.shakeMag = 0.2;
          callSdk('pet', 'react', 'cheer');
        } else if (tr === 'shortcut') {
          showTrick(ev.label || '⚡ 完美抄近道!!', 'cww');
          Audio.play('item_pickup');
          S.shakeTimer = 0.14;
          S.shakeMag = 0.14;
          callSdk('pet', 'react', 'cheer');
        } else if (tr === 'double' || tr === 'start') {
          showTrick(ev.label, false);
          Audio.play('double');
        } else {
          showTrick(ev.label, 'subtle');
          Audio.play('mini');
        }
      } else if (ev.kind === 'n2o' && isLocalEv) {
        showTrick('🔵 N2O 氮气大喷!!', false);
        S.shakeTimer = 0.14;
        S.shakeMag = 0.14;
        Audio.play('n2o');
      } else if (ev.kind === 'lap' && isLocalEv) {
        Audio.play('lap');
        showTrick(
          ev.lap === ev.totalLaps ? '🔥 最后一圈 FINAL LAP!' : '🏁 第 ' + ev.lap + ' 圈 · ' + formatQqTime(ev.lapMs),
          false
        );
      } else if (ev.kind === 'finish' && isLocalEv) {
        Audio.play('win');
        if (S.online) sendNet(E.makeFinishPacket(ev.ms));
      } else if (ev.kind === 'race_over') {
        showPodiumModal();
      }
    }
  }

  function tick(ts) {
    requestAnimationFrame(tick);
    if (!S.lastTs) S.lastTs = ts;
    var rawFrameMs = ts - S.lastTs;
    var dt = clamp(rawFrameMs / 1000, 0.001, 0.05);
    S.lastTs = ts;

    // EWMA Dynamic Resolution Scaling (DRS) + Auto-Bloom Hysteresis during live racing
    if (S.race && S.race.phase === 'racing' && !S.lobbyOpen && rawFrameMs > 4 && rawFrameMs < 120) {
      S.emaFrameMs += (rawFrameMs - S.emaFrameMs) * 0.08;
      if (ts - S.lastDrsAdjustMs > 1250) {
        if (S.emaFrameMs > 23.0) {
          S.lastDrsAdjustMs = ts;
          if (S.drsBloomOn) {
            S.drsBloomOn = false;
            if (S.renderer && S.renderer.setBloomEnabled) S.renderer.setBloomEnabled(false);
          } else if (S.drsScale > 0.86) {
            S.drsScale = 0.85;
          } else if (S.drsScale > 0.73) {
            S.drsScale = 0.72;
          }
        } else if (S.emaFrameMs < 14.2) {
          S.lastDrsAdjustMs = ts;
          if (S.drsScale < 0.84) {
            S.drsScale = 0.85;
          } else if (S.drsScale < 0.99) {
            S.drsScale = 1.0;
          } else if (!S.drsBloomOn) {
            S.drsBloomOn = true;
            if (S.renderer && S.renderer.setBloomEnabled) S.renderer.setBloomEnabled(true);
          }
        }
      }
    }

    var canvas = $('gp-canvas');
    var cssW = Math.max(320, Math.round(S.vpW || window.innerWidth || 960));
    var cssH = Math.max(240, Math.round(S.vpH || window.innerHeight || 540));
    var isMobilePerf = Boolean(
      S.touchUiActive ||
      (cssW <= 960 && cssH <= 520) ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
    );
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    // Cap WebGL backing buffer cleanly (1080p desktop, lean 1440x810 budget on mobile phones + adaptive DRS!)
    var MAX_W = isMobilePerf ? 1440 : 1920;
    var MAX_H = isMobilePerf ? 810 : 1080;
    var MAX_PX = MAX_W * MAX_H;
    var baseScale = Math.min(dpr, MAX_W / cssW, MAX_H / cssH, Math.sqrt(MAX_PX / Math.max(1, cssW * cssH)));
    var scale = baseScale * (S.drsScale || 1.0);
    var cw = Math.max(320, Math.round(cssW * scale));
    var ch = Math.max(240, Math.round(cssH * scale));
    if ((canvas.width !== cw || canvas.height !== ch) && (!S.canvasSizedOnce || ts - S.lastResizeMs >= 90)) {
      canvas.width = cw;
      canvas.height = ch;
      S.canvasSizedOnce = true;
    }

    // Strict phase-accumulated oscillations
    S.fxPhase = (S.fxPhase + dt * 4.5) % 10000;
    S.speedoPulsePhase = (S.speedoPulsePhase + dt * 6.2) % TAU;

    if (S.typingBoost && ts - S.lastCpmPollMs > 450) {
      S.lastCpmPollMs = ts;
      callSdk('activity', 'getLiveState').then(function (st) {
        if (!st || typeof st !== 'object') return;
        S.liveCpm = Number(st.cpm) || 0;
        var local = getLocalRacer();
        if (local) local.liveCpm = S.liveCpm;
      });
    }

    if (S.race) {
      var local = getLocalRacer();

      if (S.race.phase === 'lobby') {
        if (S.lobbyOpen && (S.matching || S.onlineAutoStartAtMs > 0) && ts - S.onlineTickUiMs > 180) {
          S.onlineTickUiMs = ts;
          renderOnlineNoticeOnly();
          if (S.onlineAutoStartAtMs > 0 && Date.now() >= S.onlineAutoStartAtMs) {
            var shouldFire = S.isHost;
            clearOnlineAutoStart();
            if (shouldFire) {
              startNewRace({
                mapId: S.selectedMapId,
                mode: S.selectedMode,
                laps: S.selectedLaps,
                broadcast: true,
              });
              return;
            }
          }
        }
        if (Audio.isRadioSynthPreview && Audio.isRadioSynthPreview()) {
          Audio.tickBgm(
            dt,
            true,
            false,
            (Audio.getRadioSynthMapId && Audio.getRadioSynthMapId()) || S.selectedMapId
          );
        }
        if (S.lobbyTab === 'garage') {
          // Keep hero kart stationary on start grid for interactive 360-degree 3D showroom
          snapLocalToGarageShowroom();
        } else if (local) {
          // Smooth live 3D camera flyover gliding through selected map!
          local.s = (local.s + 38 * dt) % S.race.track.trackLength;
          var fw = E.trackToWorld(S.race.track, local.s, 0, 0);
          local.groundY = fw.y;
          local.worldX = fw.x;
          local.worldY = fw.y;
          local.worldZ = fw.z;
          local.worldYaw = fw.frame.yaw;
          local.driftYaw = 0;
        }
        S.physAcc = 0;
        if (E.snapshotRacersForRender && E.interpolateRacersForRender) {
          E.snapshotRacersForRender(S.race);
          E.interpolateRacersForRender(S.race, 1);
        }
      } else if (S.race.phase === 'countdown' || S.race.phase === 'racing') {
        var steer = (S.keys.right ? 1 : 0) - (S.keys.left ? 1 : 0);
        // QQ Speed Mobile Auto-Throttle: on touch UI, automatically supply forward gas while racing unless braking!
        var autoTouchGas = Boolean(S.touchUiActive && S.race.phase === 'racing' && !S.keys.down);
        var inp = {
          throttle: S.keys.up || autoTouchGas,
          brake: S.keys.down,
          steer: steer,
          drift: S.keys.drift,
          shiftTap: S.pendingShiftTap,
          n2o: S.pendingN2o,
          useItem: S.pendingUseItem,
          swapItem: S.pendingSwapItem,
          miniTap: S.pendingMiniTap,
          superTap: S.pendingSuperTap,
        };
        S.pendingShiftTap = false;
        S.pendingN2o = false;
        S.pendingUseItem = false;
        S.pendingSwapItem = false;
        S.pendingMiniTap = false;
        S.pendingSuperTap = false;

        // Glenn Fiedler Fixed-Timestep Accumulator (60 Hz) + Render Alpha Interpolation!
        var FIXED_DT = 1 / 60;
        S.physAcc = Math.min((S.physAcc || 0) + dt, FIXED_DT * 3.5);
        var stepped = 0;
        while (S.physAcc >= FIXED_DT) {
          if (E.snapshotRacersForRender) E.snapshotRacersForRender(S.race);
          E.stepRace(S.race, FIXED_DT, inp);
          inp.shiftTap = false;
          inp.n2o = false;
          inp.useItem = false;
          inp.swapItem = false;
          inp.miniTap = false;
          inp.superTap = false;
          S.physAcc -= FIXED_DT;
          stepped++;
        }
        if (stepped === 0 && (inp.shiftTap || inp.n2o || inp.useItem || inp.swapItem || inp.miniTap || inp.superTap)) {
          // Preserve unconsumed one-shot taps across ultra-high-refresh (120/144Hz) sub-frames!
          S.pendingShiftTap = S.pendingShiftTap || inp.shiftTap;
          S.pendingN2o = S.pendingN2o || inp.n2o;
          S.pendingUseItem = S.pendingUseItem || inp.useItem;
          S.pendingSwapItem = S.pendingSwapItem || inp.swapItem;
          S.pendingMiniTap = S.pendingMiniTap || inp.miniTap;
          S.pendingSuperTap = S.pendingSuperTap || inp.superTap;
        }
        if (E.interpolateRacersForRender) {
          E.interpolateRacersForRender(S.race, clamp(S.physAcc / FIXED_DT, 0, 1));
        }
        drainRaceEvents();

        var isRacing = S.race.phase === 'racing' && !S.lobbyOpen;
        var kmhNow = local ? E.speedToKmh(local.speed) : 0;
        Audio.updateContinuous(
          isRacing,
          kmhNow,
          Boolean(local && local.drifting),
          local ? local.driftTier : 0,
          local ? local.boostType : 'none',
          Boolean(local && local.isAirborne)
        );
        Audio.tickBgm(
          dt,
          isRacing && Boolean(local && !local.finished),
          Boolean(local && local.lap >= S.race.laps && S.race.laps > 1),
          S.selectedMapId
        );

        // 16 Hz (62ms) compact state broadcast + immediate trigger on shortcut/air/boost transitions!
        if (S.online && isRacing && local) {
          var netSig =
            (local.shortcutId >= 0 ? 's' + local.shortcutId : 'm') +
            '|' + (local.isAirborne ? '1' : '0') +
            '|' + (local.boostType || 'n') +
            '|' + (local.spinTimer > 0 ? 'p' : '');
          var elapsedSend = ts - S.lastNetSendMs;
          var urgentChange = netSig !== S.lastNetSig && elapsedSend >= 28;
          if (elapsedSend >= 62 || urgentChange) {
            S.lastNetSendMs = ts;
            S.lastNetSig = netSig;
            sendNet(E.makeStatePacket(local, S.race));
          }
        }
      } else {
        S.physAcc = 0;
        if (E.snapshotRacersForRender && E.interpolateRacersForRender) {
          E.snapshotRacersForRender(S.race);
          E.interpolateRacersForRender(S.race, 1);
        }
      }

      if (S.trickTimer > 0) {
        S.trickTimer -= dt;
        if (S.trickTimer <= 0 && $('trick-banner')) $('trick-banner').hidden = true;
      }
      if (S.resetFlashTimer > 0) S.resetFlashTimer = Math.max(0, S.resetFlashTimer - dt);
      if (S.camFlashTimer > 0) S.camFlashTimer = Math.max(0, S.camFlashTimer - dt);
      var feedEl = $('hud-feed');
      if (S.feedTimer > 0) {
        S.feedTimer = Math.max(0, S.feedTimer - dt);
        if (feedEl) {
          if (S.feedTimer <= 0) {
            feedEl.hidden = true;
            feedEl.classList.remove('is-fading');
          } else if (S.feedTimer <= 0.45) {
            feedEl.classList.add('is-fading');
          } else {
            feedEl.classList.remove('is-fading');
          }
        }
      } else if (feedEl && !feedEl.hidden) {
        feedEl.hidden = true;
        feedEl.classList.remove('is-fading');
      }
      if (S.comboTimer > 0) {
        S.comboTimer -= dt;
        if (S.comboTimer <= 0) S.comboCount = 0;
      }
      var shakeOff = null;
      if (S.shakeTimer > 0) {
        S.shakeTimer = Math.max(0, S.shakeTimer - dt);
        shakeOff = { x: (Math.random() - 0.5) * 2 * S.shakeMag, y: (Math.random() - 0.5) * 2 * S.shakeMag };
      }

      var isIdleLobbyFly = Boolean(S.race.phase === 'lobby' && S.lobbyOpen && S.lobbyTab !== 'garage');
      var shouldRender3d = true;
      var renderDt = dt;
      if (isIdleLobbyFly) {
        S.lobbyRenderAccDt += dt;
        if (S.lobbyRenderAccDt < 0.032) {
          shouldRender3d = false;
        } else {
          renderDt = Math.min(0.06, S.lobbyRenderAccDt);
          S.lobbyRenderAccDt = 0;
        }
      } else {
        S.lobbyRenderAccDt = 0;
      }

      if (shouldRender3d && S.renderer && local) {
        S.renderer.render(S.race, local, renderDt, S.fxPhase, E.KART_BY_ID, shakeOff);
      }
      renderSpeedLines(dt, local);
      if (S.race.phase !== 'lobby') {
        renderMinimap();
        drawSpeedometer();
      }
      updateHudDom(ts);
    }
  }

  /* --------------------------------------------------- Online Message Rx */

  function handleIncomingWire(payload, meta) {
    if (!payload || typeof payload !== 'object') return;
    var k = payload.k;
    var fromUid = (meta && meta.fromUid) || '';

    if (payload.t === 'bgp_rematch_req' || k === 'bgp_rematch_req') {
      if (S.isHost) {
        var reqUid = fromUid || (typeof payload.fromUid === 'string' ? payload.fromUid : '');
        var reqNick = '车友猫';
        if (reqUid && S.room) {
          var rm = extractMembers(S.room);
          for (var rmi = 0; rmi < rm.length; rmi++) {
            if (rm[rmi].uid === reqUid && rm[rmi].nick) {
              reqNick = rm[rmi].nick;
              break;
            }
          }
        }
        if (reqNick === '车友猫' && reqUid && S.race && S.race.racers) {
          for (var rri = 0; rri < S.race.racers.length; rri++) {
            if (S.race.racers[rri].uid === reqUid && S.race.racers[rri].name) {
              reqNick = S.race.racers[rri].name;
              break;
            }
          }
        }
        Audio.play('click');
        showRadioToast('🐾 ' + reqNick + ' 催你再飚一局！', 3200);
        var hostAgainBtn = $('btn-podium-again');
        if (hostAgainBtn) {
          hostAgainBtn.classList.remove('is-nudge-pulse');
          void hostAgainBtn.offsetWidth;
          hostAgainBtn.classList.add('is-nudge-pulse');
          if (S.rematchPulseTimer) clearTimeout(S.rematchPulseTimer);
          S.rematchPulseTimer = setTimeout(function () {
            S.rematchPulseTimer = null;
            var b = $('btn-podium-again');
            if (b) b.classList.remove('is-nudge-pulse');
          }, 2600);
        }
      }
      return;
    }

    if (k === 'go') {
      var mapSpec = getMapSpec(payload.m);
      var mode = payload.md === 'it' ? 'item' : 'speed';
      var goAiFill = payload.af === 0 ? false : true;
      var goAiDiff = (typeof payload.ad === 'string' && E.AI_DIFFICULTIES[payload.ad]) ? payload.ad : S.aiDifficulty;
      S.roomAiFill = goAiFill;
      S.aiDifficulty = goAiDiff;
      clearOnlineAutoStart();
      S.onlineRoomBusy = false;
      startNewRace({
        mapId: mapSpec.id,
        mode: mode,
        laps: clamp(Number(payload.lp) || 3, 1, 5),
        seed: Number(payload.s) || 202604,
        aiFill: goAiFill,
        aiDifficulty: goAiDiff,
        broadcast: false,
      });
      return;
    }
    if (k === 'lr') {
      if (fromUid) {
        S.peerReadyByUid[fromUid] = Boolean(payload.r);
        if (typeof payload.kt === 'string' && E.KART_BY_ID[payload.kt]) {
          S.peerKartByUid[fromUid] = payload.kt;
        }
        evaluateAllReadyCountdown();
        if (S.lobbyTab === 'online') renderOnlinePane();
      }
      return;
    }
    if (k === 'lc') {
      if (!S.isHost) {
        var cfgMap = getMapSpec(payload.m);
        var cfgMode = payload.md === 'it' ? 'item' : 'speed';
        var cfgLaps = clamp(Number(payload.lp) || 3, 1, 5);
        S.selectedLaps = cfgLaps;
        if (payload.af === 0 || payload.af === 1) S.roomAiFill = payload.af === 1;
        if (typeof payload.ad === 'string' && E.AI_DIFFICULTIES[payload.ad]) S.aiDifficulty = payload.ad;
        selectMode(cfgMode, true);
        if (cfgMap && cfgMap.id !== S.selectedMapId) {
          selectMap(cfgMap.id, true);
        } else {
          syncSettingsUi();
        }
        if (S.lobbyTab === 'online') renderOnlinePane();
      }
      return;
    }
    if (k === 'busy') {
      if (!S.isHost && S.lobbyOpen) {
        S.onlineRoomBusy = true;
        var bMap = getMapSpec(payload.m);
        if (bMap && bMap.id !== S.selectedMapId) selectMap(bMap.id, true);
        selectMode(payload.md === 'it' ? 'item' : 'speed', true);
        S.selectedLaps = clamp(Number(payload.lp) || 3, 1, 5);
        syncSettingsUi();
        renderOnlinePane();
      }
      return;
    }
    if (k === 'st' && S.lobbyOpen && S.inLobbyRoom && !S.isHost) {
      if (!S.onlineRoomBusy) {
        S.onlineRoomBusy = true;
        renderOnlinePane();
      }
      return;
    }
    if (!S.race) return;
    var seatIdx = -1;
    if (fromUid) {
      for (var i = 0; i < S.race.racers.length; i++) {
        if (S.race.racers[i].uid === fromUid) { seatIdx = i; break; }
      }
    }
    if (seatIdx < 0 && meta && typeof meta.fromSeat === 'number' && meta.fromSeat >= 0 && meta.fromSeat < 4) {
      seatIdx = meta.fromSeat;
    }
    if (seatIdx < 0) return;
    if (k === 'st') E.applyRemoteState(S.race, seatIdx, payload);
    else if (k === 'fin') {
      var r = S.race.racers[seatIdx];
      if (r && !r.finished) {
        r.finished = true;
        r.finishMs = Number(payload.ms) || S.race.elapsedMs;
        S.race.finishOrder.push(seatIdx);
      }
    }
  }

  /* --------------------------------------------------- Controls & Events */

  function bindTouchControls() {
    var wrap = $('touch-controls');
    if (wrap) {
      wrap.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      // Prevent Android WebView edge-swipe/scroll/zoom gestures from cancelling active multi-touch pointers
      var preventTouchDefault = function (ev) {
        if (ev.target && ev.target !== wrap) {
          ev.preventDefault();
        }
      };
      wrap.addEventListener('touchstart', preventTouchDefault, { passive: false });
      wrap.addEventListener('touchmove', preventTouchDefault, { passive: false });
    }

    // 1. Unified Multi-Touch Slide-Track Steering Pad (Left Thumb slides Left <-> Right seamlessly!)
    var steerPad = $('touch-steer-pad');
    var leftBtn = $('touch-left');
    var rightBtn = $('touch-right');

    function applySteerClientX(clientX) {
      if (!steerPad) return;
      var rect = steerPad.getBoundingClientRect();
      var mid = rect.left + rect.width * 0.5;
      var goLeft = clientX < mid;
      S.keys.left = goLeft;
      S.keys.right = !goLeft;
      if (leftBtn) leftBtn.classList.toggle('is-pressed', goLeft);
      if (rightBtn) rightBtn.classList.toggle('is-pressed', !goLeft);
    }

    function releaseSteer(ev) {
      if (S.touchPointers.steer === null) return;
      if (ev && typeof ev.pointerId === 'number' && ev.pointerId !== S.touchPointers.steer) return;
      S.touchPointers.steer = null;
      S.keys.left = false;
      S.keys.right = false;
      if (leftBtn) leftBtn.classList.remove('is-pressed');
      if (rightBtn) rightBtn.classList.remove('is-pressed');
    }

    if (steerPad) {
      steerPad.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        unlockAudioOnce(ev);
        S.touchPointers.steer = ev.pointerId;
        if (typeof ev.pointerId === 'number' && steerPad.setPointerCapture) {
          try { steerPad.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        applySteerClientX(ev.clientX);
      });
      steerPad.addEventListener('pointermove', function (ev) {
        if (S.touchPointers.steer === null || ev.pointerId !== S.touchPointers.steer) return;
        ev.preventDefault();
        applySteerClientX(ev.clientX);
      });
      steerPad.addEventListener('pointerup', releaseSteer);
      steerPad.addEventListener('pointercancel', releaseSteer);
      steerPad.addEventListener('lostpointercapture', releaseSteer);
    }

    // 2. Drift Button (Hold + Tap -> S.keys.drift & S.pendingShiftTap, independent multi-touch pointer!)
    var driftBtn = $('touch-drift');
    function releaseDrift(ev) {
      if (S.touchPointers.drift === null) return;
      if (ev && typeof ev.pointerId === 'number' && ev.pointerId !== S.touchPointers.drift) return;
      S.touchPointers.drift = null;
      S.keys.drift = false;
      if (driftBtn) driftBtn.classList.remove('is-pressed');
    }
    if (driftBtn) {
      driftBtn.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        unlockAudioOnce(ev);
        S.touchPointers.drift = ev.pointerId;
        if (typeof ev.pointerId === 'number' && driftBtn.setPointerCapture) {
          try { driftBtn.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        S.keys.drift = true;
        S.pendingShiftTap = true;
        driftBtn.classList.add('is-pressed');
      });
      driftBtn.addEventListener('pointerup', releaseDrift);
      driftBtn.addEventListener('pointercancel', releaseDrift);
      driftBtn.addEventListener('lostpointercapture', releaseDrift);
    }

    // 3. Brake Button (Hold -> S.keys.down, pauses auto-throttle while held)
    var brakeBtn = $('touch-brake');
    function releaseBrake(ev) {
      if (S.touchPointers.brake === null) return;
      if (ev && typeof ev.pointerId === 'number' && ev.pointerId !== S.touchPointers.brake) return;
      S.touchPointers.brake = null;
      S.keys.down = false;
      if (brakeBtn) brakeBtn.classList.remove('is-pressed');
    }
    if (brakeBtn) {
      brakeBtn.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        unlockAudioOnce(ev);
        S.touchPointers.brake = ev.pointerId;
        if (typeof ev.pointerId === 'number' && brakeBtn.setPointerCapture) {
          try { brakeBtn.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        S.keys.down = true;
        brakeBtn.classList.add('is-pressed');
      });
      brakeBtn.addEventListener('pointerup', releaseBrake);
      brakeBtn.addEventListener('pointercancel', releaseBrake);
      brakeBtn.addEventListener('lostpointercapture', releaseBrake);
    }

    // Window-level multi-touch tracking/release fallback (protects against WebView pointer-capture quirks)
    window.addEventListener('pointermove', function (ev) {
      if (S.touchPointers.steer !== null && ev.pointerId === S.touchPointers.steer) {
        applySteerClientX(ev.clientX);
      }
    }, { passive: true });
    var onWindowPointerEnd = function (ev) {
      releaseSteer(ev);
      releaseDrift(ev);
      releaseBrake(ev);
    };
    window.addEventListener('pointerup', onWindowPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onWindowPointerEnd, { passive: true });

    // 4. Instant Tap Buttons (Zero 300ms click latency for crisp 双喷 / CWW / 超级起步!)
    function bindInstantTap(id, handler) {
      var el = $(id);
      if (!el) return;
      var activePid = null;
      var clearPress = function (ev) {
        if (activePid !== null && ev && typeof ev.pointerId === 'number' && ev.pointerId !== activePid) return;
        activePid = null;
        el.classList.remove('is-pressed');
      };
      el.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        unlockAudioOnce(ev);
        activePid = ev.pointerId;
        el.classList.add('is-pressed');
        handler();
      });
      el.addEventListener('pointerup', clearPress);
      el.addEventListener('pointercancel', clearPress);
      el.addEventListener('pointerleave', clearPress);
    }

    bindInstantTap('touch-mini', function () {
      S.pendingMiniTap = true;
      S.pendingSuperTap = true;
    });

    bindInstantTap('touch-n2o', function () {
      S.pendingN2o = true;
      S.pendingUseItem = true;
      S.pendingSuperTap = true;
    });

    bindInstantTap('touch-swap', function () {
      S.pendingSwapItem = true;
    });

    bindInstantTap('touch-reset', function () {
      if (S.race && S.race.phase === 'racing' && !S.lobbyOpen) {
        S.resetFlashTimer = 0.35;
        var loc = getLocalRacer();
        if (loc) E.resetRacerToCenter(S.race, loc.seat);
      }
    });

    // Optional Manual Touch Toggle in Top-Right Toolbar (only revealed on touch/coarse devices)
    if ($('btn-touch-toggle')) {
      $('btn-touch-toggle').addEventListener('click', function () {
        Audio.play('click');
        S.touchUiOverride = !S.touchUiActive;
        syncTouchUiState();
        updateHudDom(performance.now());
      });
    }
  }

  function bindUi() {
    window.addEventListener('pointerdown', function (ev) {
      unlockAudioOnce(ev);
      if (ev && ev.pointerType === 'touch' && !S.seenTouchPointer) {
        S.seenTouchPointer = true;
        syncTouchUiState();
      }
    }, { passive: true });
    window.addEventListener('touchstart', function () {
      if (!S.seenTouchPointer) {
        S.seenTouchPointer = true;
        syncTouchUiState();
      }
    }, { passive: true });
    window.addEventListener('click', unlockAudioOnce, { passive: true });

    window.addEventListener('keydown', function (ev) {
      unlockAudioOnce(ev);
      unlockAudioOnce();
      if (isEditableActive()) return;

      var code = ev.code;
      var inActiveRace = Boolean(S.race && (S.race.phase === 'racing' || S.race.phase === 'countdown') && !S.lobbyOpen);

      if (code === 'ArrowLeft' || code === 'KeyA') {
        S.keys.left = true;
        ev.preventDefault();
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        S.keys.right = true;
        ev.preventDefault();
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        if (!ev.repeat && !S.keys.up) {
          S.pendingMiniTap = true;
          S.pendingSuperTap = true;
        }
        S.keys.up = true;
        ev.preventDefault();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        S.keys.down = true;
        ev.preventDefault();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') {
        if (!ev.repeat && !S.keys.drift) {
          S.pendingShiftTap = true;
        }
        S.keys.drift = true;
        ev.preventDefault();
      } else if (code === 'ControlLeft' || code === 'ControlRight') {
        // Authentic QQ Speed PC Primary N2O / Item Key!
        ev.preventDefault();
        S.keys.ctrl = true;
        if (!ev.repeat) {
          S.pendingN2o = true;
          S.pendingUseItem = true;
          S.pendingSuperTap = true;
        }
      } else if ((code === 'Space' || code === 'KeyK') && inActiveRace) {
        // Optional convenience trigger during active race (never intercepts lobby buttons!)
        ev.preventDefault();
        if (!ev.repeat) {
          S.pendingN2o = true;
          S.pendingUseItem = true;
          S.pendingSuperTap = true;
        }
      } else if (code === 'AltLeft' || code === 'AltRight' || code === 'KeyE') {
        ev.preventDefault();
        if (!ev.repeat) {
          S.pendingSwapItem = true;
        }
      } else if (code === 'KeyR' && S.race && S.race.phase === 'racing' && !S.lobbyOpen) {
        // Guard Ctrl+R as well so resetting track never refreshes the browser!
        ev.preventDefault();
        if (!ev.repeat) {
          var loc = getLocalRacer();
          if (loc) E.resetRacerToCenter(S.race, loc.seat);
        }
      } else if (code === 'KeyV' && !S.lobbyOpen && S.renderer) {
        ev.preventDefault();
        if (!ev.repeat) cycleCameraWithToast();
      } else if (code === 'KeyM') {
        var tagM = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tagM !== 'INPUT' && tagM !== 'TEXTAREA' && tagM !== 'SELECT') {
          ev.preventDefault();
          if (!ev.repeat && typeof Audio.nextRadioTrack === 'function') {
            unlockAudioOnce();
            Audio.nextRadioTrack(true);
          }
        }
      }
    });

    window.addEventListener('keyup', function (ev) {
      var code = ev.code;
      if (code === 'ArrowLeft' || code === 'KeyA') S.keys.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') S.keys.right = false;
      else if (code === 'ArrowUp' || code === 'KeyW') S.keys.up = false;
      else if (code === 'ArrowDown' || code === 'KeyS') S.keys.down = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') S.keys.drift = false;
      else if (code === 'ControlLeft' || code === 'ControlRight') S.keys.ctrl = false;
    });

    window.addEventListener('blur', clearHeldKeys);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearHeldKeys();
    });

    // Live 3D Showroom Interactive Mouse & Single-Finger Touch Drag Orbit on #gp-canvas
    var canvas = $('gp-canvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', function (ev) {
        if (!S.lobbyOpen || S.lobbyTab !== 'garage') return;
        if (S.garageDragging && S.garagePointerId !== null) return;
        S.garageDragging = true;
        S.garagePointerId = ev.pointerId;
        S.garageLastX = ev.clientX;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        }
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (!S.garageDragging || !S.renderer) return;
        if (S.garagePointerId !== null && ev.pointerId !== S.garagePointerId) return;
        var dx = ev.clientX - S.garageLastX;
        S.garageLastX = ev.clientX;
        S.renderer.nudgeGarageYaw(dx * 0.012);
        S.garageAutoSpin = false;
        updateGarageCamButtons('');
      });
      var endDrag = function (ev) {
        if (ev && S.garagePointerId !== null && typeof ev.pointerId === 'number' && ev.pointerId !== S.garagePointerId) {
          return;
        }
        S.garageDragging = false;
        S.garagePointerId = null;
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);
    }

    // 3D Garage Quick Camera Buttons
    if ($('btn-gcam-front')) {
      $('btn-gcam-front').addEventListener('click', function () {
        if (S.renderer) S.renderer.setGarageView(true, 2.62);
        S.garageAutoSpin = false;
        updateGarageCamButtons('front');
        Audio.play('click');
      });
    }
    if ($('btn-gcam-rear')) {
      $('btn-gcam-rear').addEventListener('click', function () {
        if (S.renderer) S.renderer.setGarageView(true, 0.56);
        S.garageAutoSpin = false;
        updateGarageCamButtons('rear');
        Audio.play('click');
      });
    }
    if ($('btn-gcam-spin')) {
      $('btn-gcam-spin').addEventListener('click', function () {
        if (S.renderer) S.renderer.setGarageView(true);
        S.garageAutoSpin = true;
        updateGarageCamButtons('spin');
        Audio.play('click');
      });
    }

    // 4-Tab Lobby Navigation
    var tabIds = ['tab-race', 'tab-online', 'tab-garage', 'tab-cloud'];
    for (var ti = 0; ti < tabIds.length; ti++) {
      var tBtn = $(tabIds[ti]);
      if (tBtn) {
        tBtn.addEventListener('click', function () {
          Audio.play('click');
          setLobbyTab(this.dataset.tab || 'race');
        });
      }
    }
    if ($('btn-open-garage')) {
      $('btn-open-garage').addEventListener('click', function () {
        Audio.play('click');
        setLobbyTab('garage');
      });
    }

    // Online Matchmaking Tab Controls
    function startOnlineMatchmaking() {
      Audio.play('click');
      if (!S.sdk || !S.sdk.visit || typeof S.sdk.visit.startMatch !== 'function') {
        setOnlineNotice('⚠️ 当前处于离线预览模式，请在 KuroCat 桌面端内点击联机匹配！', 'error');
        return;
      }
      S.matching = true;
      S.matchStartedAtMs = Date.now();
      setOnlineNotice('', 'info');
      updateOnlineTabBadge();
      renderOnlinePane();
      callSdk('visit', 'startMatch', {
        partyMode: 'party',
        roomMode: 'game_lobby',
        aiFallbackSec: S.aiFallbackEnabled ? S.matchAiFallbackSec : 0,
      }).then(function (res) {
        if (res && res.ok === false) {
          S.matching = false;
          S.matchStartedAtMs = 0;
          setOnlineNotice('⚠️ 暂时无法发起匹配：' + (res.reason || '请稍后重试'), 'error');
          updateOnlineTabBadge();
          renderOnlinePane();
        }
      });
    }

    function createOnlineLobbyRoom() {
      Audio.play('click');
      if (!S.sdk || !S.sdk.visit || typeof S.sdk.visit.createLobbyRoom !== 'function') {
        setOnlineNotice('⚠️ 当前处于离线预览模式，请在 KuroCat 桌面端内创建联机车房！', 'error');
        return;
      }
      setOnlineNotice('⏳ 正在创建 4 猫联机车房并生成房间码…', 'info');
      callSdk('visit', 'createLobbyRoom', { capacity: 4, matchOpen: false });
    }

    function submitJoinRoomCode() {
      Audio.play('click');
      var inp = $('online-code-input');
      var code = normalizeRoomCodeInput(inp ? inp.value : '');
      if (!/^KCR-[A-Z0-9]{4}$/.test(code)) {
        setOnlineNotice('⚠️ 请输入正确的 4 位房间码（例如 KCR-7M9P 或直接输入 7M9P）', 'error');
        if (inp) inp.focus();
        return;
      }
      if (inp) inp.value = code;
      if (!S.sdk || !S.sdk.visit || typeof S.sdk.visit.joinRoomCode !== 'function') {
        setOnlineNotice('⚠️ 当前处于离线预览模式，请在 KuroCat 桌面端内输入房码加入！', 'error');
        return;
      }
      setOnlineNotice('🚪 正在凭房码 ' + code + ' 加入车房…', 'info');
      callSdk('visit', 'joinRoomCode', code);
    }

    if ($('online-mode-sel')) {
      $('online-mode-sel').addEventListener('change', function () {
        if (S.inLobbyRoom && !S.isHost) return;
        S.userTouched = true;
        selectMode(this.value);
      });
    }
    if ($('online-map-sel')) {
      $('online-map-sel').addEventListener('change', function () {
        if (S.inLobbyRoom && !S.isHost) return;
        S.userTouched = true;
        selectMap(this.value);
      });
    }
    if ($('online-laps-sel')) {
      $('online-laps-sel').addEventListener('change', function () {
        if (S.inLobbyRoom && !S.isHost) return;
        S.selectedLaps = clamp(Number(this.value) || 3, 1, 5);
        Audio.play('click');
        syncSettingsUi();
        scheduleSaveProfile();
        broadcastLobbyConfig();
        renderOnlinePane();
      });
    }
    if ($('chk-online-ai-fallback')) {
      $('chk-online-ai-fallback').addEventListener('change', function () {
        if (S.inLobbyRoom) {
          if (!S.isHost) return;
          S.roomAiFill = Boolean(this.checked);
          Audio.play('click');
          broadcastLobbyConfig();
          renderOnlinePane();
          updateStartCtaSub();
          return;
        }
        if (S.matching) return;
        S.aiFallbackEnabled = Boolean(this.checked);
        Audio.play('click');
        scheduleSaveProfile();
        renderOnlinePane();
        updateStartCtaSub();
      });
    }
    if ($('online-ai-diff-sel')) {
      $('online-ai-diff-sel').addEventListener('change', function () {
        if (S.inLobbyRoom && !S.isHost) return;
        var nextDiff = this.value;
        if (!E.AI_DIFFICULTIES[nextDiff]) return;
        S.aiDifficulty = nextDiff;
        Audio.play('click');
        syncSettingsUi();
        scheduleSaveProfile();
        broadcastLobbyConfig();
        renderOnlinePane();
      });
    }
    if ($('btn-online-code-copy')) {
      $('btn-online-code-copy').addEventListener('click', function () {
        var code = S.room && S.room.roomCode ? S.room.roomCode : '';
        if (!code) return;
        Audio.play('click');
        copyTextSafe(code).then(function () {
          var ico = $('online-code-copy-ico');
          if (ico) ico.textContent = '✅';
          setOnlineNotice('📋 房码 ' + code + ' 已复制！发给猫友输入即可直进车房！', 'info');
          setTimeout(function () {
            if ($('online-code-copy-ico')) $('online-code-copy-ico').textContent = '📋';
          }, 1800);
        });
      });
    }
    if ($('online-grid-4')) {
      $('online-grid-4').addEventListener('click', function (ev) {
        var card = ev.target.closest('.oslot-card');
        if (!card) return;
        if (card.dataset.copyCode === '1' && S.room && S.room.roomCode) {
          $('btn-online-code-copy').click();
        } else if (card.dataset.quickMatch === '1' && !S.inLobbyRoom && !S.matching) {
          startOnlineMatchmaking();
        }
      });
    }
    if ($('btn-online-match')) $('btn-online-match').addEventListener('click', startOnlineMatchmaking);
    if ($('btn-online-create')) $('btn-online-create').addEventListener('click', createOnlineLobbyRoom);
    if ($('btn-online-join')) $('btn-online-join').addEventListener('click', submitJoinRoomCode);
    if ($('online-code-input')) {
      $('online-code-input').addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          submitJoinRoomCode();
        }
      });
    }
    if ($('btn-online-cancel')) {
      $('btn-online-cancel').addEventListener('click', function () {
        Audio.play('click');
        S.matching = false;
        S.matchStartedAtMs = 0;
        callSdk('visit', 'cancelMatch');
        setOnlineNotice('已取消匹配，随时可以重新发车~', 'info');
        updateOnlineTabBadge();
        renderOnlinePane();
        updateStartCtaSub();
      });
    }
    if ($('btn-online-host-start')) {
      $('btn-online-host-start').addEventListener('click', function () {
        Audio.play('click');
        startNewRace({ mapId: S.selectedMapId, mode: S.selectedMode, laps: S.selectedLaps, broadcast: true });
      });
    }
    if ($('btn-online-hold-auto')) {
      $('btn-online-hold-auto').addEventListener('click', function () {
        Audio.play('click');
        clearOnlineAutoStart();
        setOnlineNotice('⏸ 已暂停自动发车，随时可复制房码拉好友或点「🏁 立即发车」~', 'info');
        renderOnlinePane();
      });
    }
    if ($('btn-online-recruit')) {
      $('btn-online-recruit').addEventListener('click', function () {
        if (!S.inLobbyRoom || !S.isHost || !S.room) return;
        Audio.play('click');
        var nextOpen = !Boolean(S.room.matchOpen);
        S.room.matchOpen = nextOpen;
        callSdk('visit', 'recruitRoom', nextOpen);
        setOnlineNotice(
          nextOpen
            ? '📣 已开启公开招猫，匹配中的真猫随时可空降补位！'
            : '🔒 已关闭公开招猫，仅凭房码可加入本车房。',
          'info'
        );
        renderOnlinePane();
      });
    }
    if ($('btn-online-host-leave')) {
      $('btn-online-host-leave').addEventListener('click', function () {
        Audio.play('click');
        if (S.room && S.room.roomMode === 'desk') {
          var spec = getMapSpec(S.selectedMapId);
          callSdk('visit', 'invite', { g: 'gp4', m: spec.code });
          setOnlineNotice('📣 已向串门房内的好友发送《' + spec.name + '》飙车邀请！', 'info');
          return;
        }
        clearOnlineAutoStart();
        callSdk('visit', 'leaveLobby');
        setOnlineNotice('🚪 已退出联机车房', 'info');
      });
    }
    if ($('btn-online-guest-ready')) {
      $('btn-online-guest-ready').addEventListener('click', function () {
        if (!S.inLobbyRoom || S.isHost) return;
        Audio.play('click');
        S.localReady = !S.localReady;
        broadcastLobbyReady();
        evaluateAllReadyCountdown();
        renderOnlinePane();
      });
    }
    if ($('btn-online-guest-leave')) {
      $('btn-online-guest-leave').addEventListener('click', function () {
        Audio.play('click');
        clearOnlineAutoStart();
        callSdk('visit', 'leaveLobby');
        setOnlineNotice('🚪 已退出联机车房', 'info');
      });
    }
    if ($('btn-quick-match')) {
      $('btn-quick-match').addEventListener('click', function () {
        Audio.play('click');
        setLobbyTab('online');
        if (!S.inLobbyRoom && !S.matching && S.sdk && S.sdk.visit && typeof S.sdk.visit.startMatch === 'function') {
          startOnlineMatchmaking();
        }
      });
    }
    if ($('btn-hud-newcomer-restart')) {
      $('btn-hud-newcomer-restart').addEventListener('click', function () {
        Audio.play('click');
        hideHudNewcomerStrip();
        startNewRace({ mapId: S.selectedMapId, mode: S.selectedMode, laps: S.selectedLaps, broadcast: true });
      });
    }
    if ($('btn-hud-newcomer-dismiss')) {
      $('btn-hud-newcomer-dismiss').addEventListener('click', function () {
        Audio.play('click');
        hideHudNewcomerStrip();
      });
    }

    // 5-Map Selector
    if ($('map-grid')) {
      $('map-grid').addEventListener('click', function (ev) {
        var card = ev.target.closest('.map-card');
        if (!card || !card.dataset.mapId) return;
        S.userTouched = true;
        selectMap(card.dataset.mapId);
      });
    }

    // Speed vs Item Mode Switch
    if ($('mode-seg')) {
      $('mode-seg').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.mode-btn');
        if (!btn || !btn.dataset.mode) return;
        S.userTouched = true;
        selectMode(btn.dataset.mode);
      });
    }

    // 3-Tier Distinct 3D Kart Garage Selector (Free Starter / Top-3 A-Tier / Rank-1 S-Tier!)
    if ($('kart-grid')) {
      $('kart-grid').addEventListener('click', function (ev) {
        var card = ev.target.closest('.kart-card');
        if (!card || !card.dataset.kartId) return;
        var kId = card.dataset.kartId;
        var spec = E.KART_BY_ID[kId];
        if (!spec) return;
        S.userTouched = true;
        Audio.play('click');
        if (isKartUnlocked(kId)) {
          S.selectedKartId = kId;
          S.previewKartId = '';
          S.customBodyHex = '';
          S.customTrimHex = '';
          renderLobbyKarts();
          applyLocalCustomToRace();
          scheduleSaveProfile();
          broadcastLobbyReady();
        } else {
          // Allow 360° 3D showroom preview of locked karts while explaining unlock requirement!
          S.previewKartId = kId;
          renderLobbyKarts();
          applyLocalCustomToRace();
          setFeed('🔒 ' + spec.name + '：' + spec.unlockText + '（可拖动 360° 预览）', 2.8);
        }
      });
    }

    // Custom Kart Paint Pickers
    if ($('paint-body')) {
      $('paint-body').addEventListener('input', function () {
        S.customBodyHex = this.value;
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }
    if ($('paint-trim')) {
      $('paint-trim').addEventListener('input', function () {
        S.customTrimHex = this.value;
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }
    if ($('btn-paint-reset')) {
      $('btn-paint-reset').addEventListener('click', function () {
        S.customBodyHex = '';
        S.customTrimHex = '';
        Audio.play('click');
        renderLobbyKarts();
        applyLocalCustomToRace();
        saveProfileNow();
      });
    }

    // Universal 3-Mode Driver Customizer
    if ($('driver-mode-seg')) {
      $('driver-mode-seg').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.seg-btn');
        if (!btn || !btn.dataset.dmode) return;
        S.driver.mode = btn.dataset.dmode;
        S.hasCustomDriver = true;
        Audio.play('click');
        renderDriverCustomizer();
        renderLoadoutSummary();
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }

    if ($('breed-grid')) {
      $('breed-grid').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.breed-btn');
        if (!btn || !btn.dataset.breed) return;
        S.driver.mode = 'cat3d';
        S.driver.breed = btn.dataset.breed;
        S.driver.furHex = '';
        S.driver.eyeHex = '';
        S.hasCustomDriver = true;
        Audio.play('click');
        renderDriverCustomizer();
        renderLoadoutSummary();
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }

    if ($('cat-fur-col')) {
      $('cat-fur-col').addEventListener('input', function () {
        S.driver.furHex = this.value;
        S.hasCustomDriver = true;
        applyLocalCustomToRace();
        renderLoadoutSummary();
        scheduleSaveProfile();
      });
    }
    if ($('cat-eye-col')) {
      $('cat-eye-col').addEventListener('input', function () {
        S.driver.eyeHex = this.value;
        S.hasCustomDriver = true;
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }
    if ($('cat-scarf-col')) {
      $('cat-scarf-col').addEventListener('input', function () {
        S.driver.scarfHex = this.value;
        if ($('human-scarf-col')) $('human-scarf-col').value = this.value;
        S.hasCustomDriver = true;
        applyLocalCustomToRace();
        renderLoadoutSummary();
        scheduleSaveProfile();
      });
    }
    if ($('btn-sync-desk-cat')) {
      $('btn-sync-desk-cat').addEventListener('click', function () {
        Audio.play('click');
        S.hasCustomDriver = false;
        syncFromDesktopPet(false);
      });
    }

    if ($('btn-upload-glb') && $('driver-glb-input')) {
      $('btn-upload-glb').addEventListener('click', function () {
        $('driver-glb-input').click();
      });
      $('driver-glb-input').addEventListener('change', function () {
        var file = this.files && this.files[0];
        this.value = '';
        if (!file) return;
        importLocalGlbOrSkinFile(file);
      });
    }
    if ($('btn-sync-desk-3d')) {
      $('btn-sync-desk-3d').addEventListener('click', function () {
        Audio.play('click');
        S.hasCustomDriver = false;
        syncFromDesktopPet(false);
      });
    }
    if ($('btn-flip-glb')) {
      $('btn-flip-glb').addEventListener('click', function () {
        Audio.play('click');
        S.driver.customModelFlipY = !S.driver.customModelFlipY;
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }

    if ($('human-style-seg')) {
      $('human-style-seg').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.style-card');
        if (!btn || !btn.dataset.hstyle) return;
        S.driver.mode = 'human3d';
        S.driver.humanStyle = btn.dataset.hstyle === 'boy' ? 'boy' : 'girl';
        S.driver.hairHex = S.driver.humanStyle === 'boy' ? '#2e8ff5' : '#ff6b9d';
        S.hasCustomDriver = true;
        Audio.play('click');
        renderDriverCustomizer();
        renderLoadoutSummary();
        applyLocalCustomToRace();
        scheduleSaveProfile();
      });
    }
    if ($('human-hair-col')) {
      $('human-hair-col').addEventListener('input', function () {
        S.driver.hairHex = this.value;
        S.hasCustomDriver = true;
        applyLocalCustomToRace();
        renderLoadoutSummary();
        scheduleSaveProfile();
      });
    }
    if ($('human-scarf-col')) {
      $('human-scarf-col').addEventListener('input', function () {
        S.driver.scarfHex = this.value;
        if ($('cat-scarf-col')) $('cat-scarf-col').value = this.value;
        S.hasCustomDriver = true;
        applyLocalCustomToRace();
        renderLoadoutSummary();
        scheduleSaveProfile();
      });
    }

    if ($('btn-upload-avatar') && $('driver-file-input')) {
      $('btn-upload-avatar').addEventListener('click', function () {
        $('driver-file-input').click();
      });
      $('driver-file-input').addEventListener('change', function () {
        var file = this.files && this.files[0];
        this.value = '';
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var rawUrl = typeof reader.result === 'string' ? reader.result : null;
          if (!rawUrl || rawUrl.indexOf('data:image/') !== 0) return;
          downscaleImageDataUrl(rawUrl, 512).then(function (cleanUrl) {
            if (!cleanUrl) return;
            S.driver.mode = 'avatar3d';
            S.driver.avatarDataUrl = cleanUrl;
            S.driver.manualUpload = true;
            S.hasCustomDriver = true;
            Audio.play('item_pickup');
            renderGarageAll();
            renderOnlinePane();
            saveProfileNow();
            setFeed('🖼️ 已将自定义角色图片立体化坐进 3D 驾驶舱！', 2.6);
          });
        };
        reader.readAsDataURL(file);
      });
    }
    if ($('btn-capture-desk')) {
      $('btn-capture-desk').addEventListener('click', function () {
        Audio.play('click');
        captureDesktopPetAvatar(false);
      });
    }

    // Settings (Laps / AI / Throttle / Typing Boost)
    if ($('lap-seg')) {
      $('lap-seg').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.seg-btn');
        if (!btn) return;
        S.selectedLaps = clamp(Number(btn.dataset.laps) || 3, 1, 5);
        Audio.play('click');
        syncSettingsUi();
        scheduleSaveProfile();
        broadcastLobbyConfig();
      });
    }
    if ($('ai-seg')) {
      $('ai-seg').addEventListener('click', function (ev) {
        var btn = ev.target.closest('.seg-btn');
        if (!btn) return;
        S.aiDifficulty = btn.dataset.ai || 'pro';
        Audio.play('click');
        syncSettingsUi();
        scheduleSaveProfile();
      });
    }
    if ($('opt-auto-gas')) {
      $('opt-auto-gas').addEventListener('click', function () {
        S.autoThrottle = !S.autoThrottle;
        Audio.play('click');
        syncSettingsUi();
        if (S.race) S.race.autoThrottle = S.autoThrottle;
        scheduleSaveProfile();
      });
    }
    if ($('opt-typing-n2o')) {
      $('opt-typing-n2o').addEventListener('click', function () {
        S.typingBoost = !S.typingBoost;
        Audio.play('click');
        syncSettingsUi();
        if (S.race) S.race.typingBoostEnabled = S.typingBoost;
        scheduleSaveProfile();
      });
    }

    // Cloud Leaderboard Controls
    if ($('cloud-nick-input')) {
      var commitNick = function () {
        var cleaned = sanitizePlayerName($('cloud-nick-input').value);
        $('cloud-nick-input').value = cleaned;
        S.playerName = cleaned;
        S.hasCustomName = true;
        applyLocalCustomToRace();
        renderLoadoutSummary();
        saveProfileNow();
      };
      $('cloud-nick-input').addEventListener('change', commitNick);
      $('cloud-nick-input').addEventListener('blur', commitNick);
      $('cloud-nick-input').addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          commitNick();
          this.blur();
        }
      });
    }
    if ($('cloud-map-sel')) $('cloud-map-sel').addEventListener('change', fetchCloudLeaderboard);
    if ($('cloud-mode-sel')) $('cloud-mode-sel').addEventListener('change', fetchCloudLeaderboard);
    if ($('cloud-laps-sel')) $('cloud-laps-sel').addEventListener('change', fetchCloudLeaderboard);
    if ($('btn-cloud-refresh')) {
      $('btn-cloud-refresh').addEventListener('click', function () {
        Audio.play('click');
        fetchCloudLeaderboard();
      });
    }

    // Launch, HUD Toolbar & Modal Buttons
    $('btn-start-race').addEventListener('click', function () {
      Audio.play('click');
      if (S.online && !S.isHost) {
        setLobbyTab('online');
        setOnlineNotice('🐱 你当前是车房成员，请点「✅ 准备发车」等待房主发车~', 'info');
        return;
      }
      startNewRace({ mapId: S.selectedMapId, mode: S.selectedMode, laps: S.selectedLaps, broadcast: true });
    });
    $('btn-lobby').addEventListener('click', function () {
      Audio.play('click');
      openLobby(S.inLobbyRoom ? 'online' : 'garage');
    });
    if ($('btn-cam')) {
      $('btn-cam').addEventListener('click', cycleCameraWithToast);
    }
    $('btn-restart').addEventListener('click', function () {
      Audio.play('click');
      if (S.online && !S.isHost) {
        showRadioToast('联机比赛中由房主控制重开，可按 R 复位赛车~', 2600);
        return;
      }
      startNewRace({ mapId: S.selectedMapId, mode: S.selectedMode, laps: S.selectedLaps, broadcast: true });
    });
    $('btn-podium-lobby').addEventListener('click', function () {
      Audio.play('click');
      openLobby(S.inLobbyRoom ? 'online' : 'garage');
    });
    if ($('btn-podium-cloud')) {
      $('btn-podium-cloud').addEventListener('click', function () {
        Audio.play('click');
        openLobby('cloud');
      });
    }
    $('btn-podium-again').addEventListener('click', function () {
      Audio.play('click');
      if (S.online && !S.isHost) {
        var now = Date.now();
        if (now < (S.rematchCooldownUntil || 0)) return;
        S.rematchCooldownUntil = now + 2500;
        sendNet({ t: 'bgp_rematch_req', fromUid: S.myUid });
        var btn = $('btn-podium-again');
        if (btn) {
          btn.disabled = true;
          btn.textContent = '⏳ 已催房主再飚一局…';
        }
        showRadioToast('已通知房主准备再飚一局~', 2600);
        if (S.rematchResetTimer) clearTimeout(S.rematchResetTimer);
        S.rematchResetTimer = setTimeout(function () {
          S.rematchResetTimer = null;
          var b = $('btn-podium-again');
          if (b && S.online && !S.isHost) {
            b.disabled = false;
            b.textContent = '🏁 再飚一局';
          }
        }, 2500);
        return;
      }
      startNewRace({ mapId: S.selectedMapId, mode: S.selectedMode, laps: S.selectedLaps, broadcast: true });
    });

    $('btn-bgm').addEventListener('click', function () {
      var next = !Audio.isBgmEnabled();
      Audio.setBgmEnabled(next);
      this.classList.toggle('is-on', next);
      this.setAttribute('aria-pressed', String(next));
      this.textContent = next ? '🎵' : '🔇';
      if (next && typeof Audio.playRadioForMap === 'function') {
        unlockAudioOnce();
        Audio.playRadioForMap(S.selectedMapId, false);
      }
    });

    function syncRadioUi(st) {
      var sel = $('radio-track-select');
      var playBtn = $('btn-radio-play');
      var statusTag = $('radio-status-tag');
      var list = (st && st.tracks) || (typeof Audio.getRadioTracks === 'function' ? Audio.getRadioTracks() : []);
      if (sel && list.length) {
        if (sel.options.length !== list.length) {
          sel.innerHTML = '';
          for (var ri = 0; ri < list.length; ri++) {
            var opt = document.createElement('option');
            opt.value = String(ri);
            opt.textContent = (list[ri].local ? '📂 ' : '🎵 ') + list[ri].title + ' · ' + list[ri].tag;
            sel.appendChild(opt);
          }
        }
        sel.value = String(st ? st.index : 0);
      }
      if (playBtn && st) {
        playBtn.textContent = st.loading ? '⏳' : (st.playing ? '⏸' : '▶');
      }
      if (statusTag && st) {
        if (st.loading) {
          statusTag.textContent = '缓存中…';
        } else if (st.playing && st.synthFallback) {
          statusTag.textContent = '内置电音播放中';
        } else if (st.playing && st.track) {
          statusTag.textContent = st.track.local ? '本地播放中' : '原声播放中';
        } else if (st.localCount > 0) {
          statusTag.textContent = '已导入 ' + st.localCount + ' 首';
        } else if (st.hasHostMedia) {
          statusTag.textContent = '5 首原声就绪';
        } else {
          statusTag.textContent = '内置电音/可导歌';
        }
      }
      if (st && st.reason === 'synth') {
        showRadioToast('♪ 当前客户端未支持云端原声缓存，已播放内置电音（可「📂 导入歌单」或换新版听 5 首原声）');
      } else if (st && st.track && (st.reason === 'track' || (st.reason === 'play' && !S.lobbyOpen))) {
        showRadioToast('♪ 正在播放：' + st.track.title + ' · ' + st.track.tag);
      }
    }

    if (typeof Audio.onRadioChange === 'function') {
      Audio.onRadioChange(syncRadioUi);
    }
    syncRadioUi(typeof Audio.getRadioState === 'function' ? Audio.getRadioState() : null);

    if ($('btn-bgm-next')) {
      $('btn-bgm-next').addEventListener('click', function () {
        unlockAudioOnce();
        if (!Audio.isBgmEnabled()) {
          Audio.setBgmEnabled(true);
          $('btn-bgm').classList.add('is-on');
          $('btn-bgm').textContent = '🎵';
        }
        Audio.nextRadioTrack(true);
      });
    }
    if ($('btn-radio-prev')) {
      $('btn-radio-prev').addEventListener('click', function () {
        unlockAudioOnce();
        if (!Audio.isBgmEnabled()) {
          Audio.setBgmEnabled(true);
          $('btn-bgm').classList.add('is-on');
          $('btn-bgm').textContent = '🎵';
        }
        Audio.prevRadioTrack(true);
      });
    }
    if ($('btn-radio-next')) {
      $('btn-radio-next').addEventListener('click', function () {
        unlockAudioOnce();
        if (!Audio.isBgmEnabled()) {
          Audio.setBgmEnabled(true);
          $('btn-bgm').classList.add('is-on');
          $('btn-bgm').textContent = '🎵';
        }
        Audio.nextRadioTrack(true);
      });
    }
    if ($('btn-radio-play')) {
      $('btn-radio-play').addEventListener('click', function () {
        unlockAudioOnce();
        var st = Audio.getRadioState();
        if (st && st.playing && Audio.isBgmEnabled()) {
          Audio.setBgmEnabled(false);
          $('btn-bgm').classList.remove('is-on');
          $('btn-bgm').textContent = '🔇';
        } else {
          Audio.setBgmEnabled(true);
          $('btn-bgm').classList.add('is-on');
          $('btn-bgm').textContent = '🎵';
          Audio.playRadioTrack(st ? st.index : 0, { userAction: true });
        }
      });
    }
    if ($('radio-track-select')) {
      $('radio-track-select').addEventListener('change', function () {
        unlockAudioOnce();
        if (!Audio.isBgmEnabled()) {
          Audio.setBgmEnabled(true);
          $('btn-bgm').classList.add('is-on');
          $('btn-bgm').textContent = '🎵';
        }
        Audio.playRadioTrack(Number(this.value) || 0, { userAction: true });
      });
    }
    if ($('radio-vol')) {
      $('radio-vol').addEventListener('input', function () {
        Audio.setRadioVolume((Number(this.value) || 0) / 100);
      });
    }
    if ($('btn-radio-import') && $('radio-file-input')) {
      $('btn-radio-import').addEventListener('click', function () {
        $('radio-file-input').click();
      });
      $('radio-file-input').addEventListener('change', function () {
        if (this.files && this.files.length) {
          unlockAudioOnce();
          var n = Audio.addLocalTracks(this.files);
          if (n > 0) {
            showRadioToast('📂 已导入 ' + n + ' 首本地歌曲到车载电台!');
          }
          this.value = '';
        }
      });
    }

    $('btn-sound').addEventListener('click', function () {
      var next = !Audio.isEnabled();
      Audio.setEnabled(next);
      this.textContent = next ? '🔊' : '🔇';
      this.setAttribute('aria-pressed', String(next));
    });

    $('btn-help').addEventListener('click', function () {
      releaseAllTouchControls();
      $('help-overlay').hidden = false;
    });
    $('btn-help-close').addEventListener('click', function () { $('help-overlay').hidden = true; });
    $('btn-help-ok').addEventListener('click', function () { $('help-overlay').hidden = true; });

    bindTouchControls();

    $('btn-n2o').addEventListener('click', function () {
      S.pendingN2o = true;
      S.pendingSuperTap = true;
    });
    $('btn-mini-boost').addEventListener('click', function () {
      S.pendingMiniTap = true;
      S.pendingSuperTap = true;
    });
    if ($('item-slot-0')) {
      $('item-slot-0').addEventListener('click', function () { S.pendingUseItem = true; });
    }
    if ($('item-slot-1')) {
      $('item-slot-1').addEventListener('click', function () { S.pendingSwapItem = true; });
    }

    function sendInvite() {
      if (!S.online) return;
      var spec = getMapSpec(S.selectedMapId);
      callSdk('visit', 'invite', { g: 'gp4', m: spec.code });
      setFeed('📣 已向串门房间好友发送《' + spec.name + ' 3D》飙车邀请！');
    }
    if ($('btn-invite')) $('btn-invite').addEventListener('click', sendInvite);
    if ($('btn-lobby-invite')) $('btn-lobby-invite').addEventListener('click', sendInvite);

    S.vpW = Math.max(320, Math.round(window.innerWidth || 960));
    S.vpH = Math.max(240, Math.round(window.innerHeight || 540));
    function onViewportChange() {
      S.vpW = Math.max(320, Math.round(window.innerWidth || 960));
      S.vpH = Math.max(240, Math.round(window.innerHeight || 540));
      S.lastResizeMs = performance.now();
      syncTouchUiState();
    }
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('orientationchange', onViewportChange, { passive: true });
    try {
      if (window.matchMedia) {
        var coarseMq = window.matchMedia('(pointer: coarse)');
        if (coarseMq && typeof coarseMq.addEventListener === 'function') {
          coarseMq.addEventListener('change', syncTouchUiState);
        } else if (coarseMq && typeof coarseMq.addListener === 'function') {
          coarseMq.addListener(syncTouchUiState);
        }
      }
    } catch (e) {}
  }

  /* ----------------------------------------------------------- Bootstrap */

  function bootstrap() {
    S.sdk = window.KuroSkill || null;
    populateCloudMapSelect();
    bindUi();
    syncTouchUiState();
    renderMapGrid();
    renderGarageAll();
    syncSettingsUi();
    startFlyoverBackdrop();
    setLobbyTab('race');
    requestAnimationFrame(tick);

    // Auto-play car radio music as soon as the player enters the game
    if (typeof Audio.playRadioTrack === 'function' && Audio.isEnabled() && Audio.isBgmEnabled()) {
      Audio.playRadioTrack(0, { userAction: false, autoStart: true });
    }

    loadPersistedProfile().then(function (loaded) {
      if (loaded && !S.userTouched) {
        renderMapGrid();
        renderGarageAll();
        syncSettingsUi();
        if (S.lobbyOpen) {
          startFlyoverBackdrop();
          setLobbyTab(S.lobbyTab);
        }
      }

      if (S.sdk) {
        callSdk('ready').then(function (info) {
          if (info && typeof info.platform === 'string') {
            S.hostPlatform = info.platform.trim().toLowerCase();
            syncTouchUiState();
          }
          if (info && info.petMeta) {
            S.meta = {
              name: sanitizePlayerName(info.petMeta.name || '小黑猫'),
              breed: info.petMeta.breed || 'black',
              avatarDataUrl: info.petMeta.avatarDataUrl || null,
            };
            if (!S.hasCustomName) {
              S.playerName = S.meta.name;
              if ($('cloud-nick-input')) $('cloud-nick-input').value = S.playerName;
            }
            syncFromDesktopPet(true);
            ensureOnlineSelfPortrait(true);
          }
          if (info && info.room) syncRoomState(info.room);
        });
        if (typeof S.sdk.on === 'function') {
          S.sdk.on('pet-changed', function (nextMeta) {
            if (!nextMeta || typeof nextMeta !== 'object') return;
            S.meta = {
              name: sanitizePlayerName(nextMeta.name || S.meta.name || '小黑猫'),
              breed: nextMeta.breed || S.meta.breed || 'black',
              avatarDataUrl: nextMeta.avatarDataUrl || S.meta.avatarDataUrl || null,
            };
            if (!S.hasCustomName) {
              S.playerName = S.meta.name;
              if ($('cloud-nick-input')) $('cloud-nick-input').value = S.playerName;
            }
            syncFromDesktopPet(true);
            ensureOnlineSelfPortrait(true);
            renderOnlinePane();
          });
        }
        if (S.sdk.visit && typeof S.sdk.visit.on === 'function') {
          S.sdk.visit.on('roomChanged', syncRoomState);
          S.sdk.visit.on('matchState', syncMatchState);
          S.sdk.visit.on('msg', handleIncomingWire);
          S.sdk.visit.on('error', function (err) {
            var code = err && err.code ? String(err.code) : '';
            var msg = (err && err.msg) || '联机操作失败，请稍后重试';
            if (code === 'MATCH_TOO_FAST' || code === 'CLIENT_UPDATE_REQUIRED') {
              S.matching = false;
              S.matchStartedAtMs = 0;
              updateOnlineTabBadge();
            }
            setOnlineNotice('⚠️ ' + msg, 'error');
            renderOnlinePane();
          });
          S.sdk.visit.on('invite', function () {
            setFeed('🏎️ 好友邀请一起飚《猫猫飞车 3D》！');
          });
          if (typeof S.sdk.visit.getMatchState === 'function') {
            callSdk('visit', 'getMatchState').then(function (ms) {
              if (ms && typeof ms === 'object') syncMatchState(ms);
            });
          }
        }
      }
    });
  }

  /* ------------------------------------ Rich Playwright QA Verification API */

  window.__catBoxGpTest = {
    startRaceAt: function (sPos, opts) {
      S.userTouched = true;
      var o = opts || {};
      if (o.mapId && E.MAP_BY_ID[o.mapId]) S.selectedMapId = o.mapId;
      if (o.mode === 'item' || o.mode === 'speed') S.selectedMode = o.mode;
      if (o.kartId && E.KART_BY_ID[o.kartId]) S.selectedKartId = o.kartId;
      if (o.customBodyHex !== undefined) S.customBodyHex = isValidHex(o.customBodyHex) ? o.customBodyHex : '';
      if (o.customTrimHex !== undefined) S.customTrimHex = isValidHex(o.customTrimHex) ? o.customTrimHex : '';
      if (o.driver && typeof o.driver === 'object') {
        S.driver = cloneDriver(Object.assign({}, S.driver, o.driver));
      }

      startNewRace({
        mapId: S.selectedMapId,
        mode: S.selectedMode,
        laps: o.laps || 3,
        seed: o.seed || 202604,
        broadcast: false,
      });
      clearFeed();
      S.race.phase = 'racing';
      S.race.countdown = 0;
      S.race.goBannerTimer = 0;

      var l = getLocalRacer();
      var trk = S.race.track;
      l.s = ((sPos % trk.trackLength) + trk.trackLength) % trk.trackLength;
      l.prevS = l.s;
      l.lat = o.lat || 0;
      l.speed = o.speed !== undefined ? o.speed : 96;
      l.n2oTanks = o.tanks !== undefined ? o.tanks : 2;
      l.n2oCharge = o.charge !== undefined ? o.charge : 78;
      if (Array.isArray(o.items)) l.items = o.items.slice(0, 2);
      if (o.shieldTimer) l.shieldTimer = o.shieldTimer;
      if (o.lockedByMissile !== undefined) l.lockedByMissile = Boolean(o.lockedByMissile);
      if (o.driftDir) {
        l.drifting = true;
        l.driftDir = o.driftDir;
        l.driftTime = 1.1;
        l.driftTier = 3;
        l.driftSlip = o.driftDir * 0.62;
        l.driftAngle = l.driftSlip;
        l.driftYaw = o.driftDir * 0.62;
      }
      if (o.boostType) {
        l.boostType = o.boostType;
        l.boostTimer = 2.0;
        if (o.boostType === 'n2o' || o.boostType === 'cww' || o.boostType === 'wcw') l.n2oTimer = 2.0;
        if (o.boostType === 'cww' || o.boostType === 'wcw') l.miniTimer = 1.4;
      }
      applyLocalCustomToRace();

      var wp = E.trackToWorld(trk, l.s, l.lat, 0);
      l.groundY = wp.y;
      l.worldX = wp.x;
      l.worldY = wp.y + (o.airY || 0);
      l.worldZ = wp.z;
      l.worldYaw = wp.frame.yaw;
      l.worldPitch = Math.asin(clamp(wp.frame.ty, -0.6, 0.6));
      l.worldRoll = wp.pipeRoll;

      for (var i = 1; i < S.race.racers.length; i++) {
        var r = S.race.racers[i];
        r.s = (l.s + i * 16) % trk.trackLength;
        r.prevS = r.s;
        r.lat = i % 2 === 0 ? -3.2 : 3.2;
        r.speed = 64;
        var rw = E.trackToWorld(trk, r.s, r.lat, 0);
        r.groundY = rw.y;
        r.worldX = rw.x;
        r.worldY = rw.y;
        r.worldZ = rw.z;
        r.worldYaw = rw.frame.yaw;
      }

      if (S.renderer) {
        S.renderer.resetCamera();
        if (typeof o.cameraMode === 'number') S.renderer.setCameraMode(o.cameraMode);
      }
      S.lastBoardMs = 0;
      updateHudDom(performance.now());
    },

    setMap: function (mapId) {
      S.userTouched = true;
      selectMap(mapId, true);
      return S.selectedMapId;
    },

    setMode: function (mode) {
      S.userTouched = true;
      selectMode(mode, true);
      return S.selectedMode;
    },

    openGarage: function (opts) {
      S.userTouched = true;
      var o = opts || {};
      if (o.mapId && E.MAP_BY_ID[o.mapId]) S.selectedMapId = o.mapId;
      if (o.kartId && E.KART_BY_ID[o.kartId]) S.selectedKartId = o.kartId;
      if (o.bodyHex !== undefined) S.customBodyHex = isValidHex(o.bodyHex) ? o.bodyHex : '';
      if (o.trimHex !== undefined) S.customTrimHex = isValidHex(o.trimHex) ? o.trimHex : '';
      if (o.driver && typeof o.driver === 'object') {
        S.driver = cloneDriver(Object.assign({}, S.driver, o.driver));
      }
      openLobby('garage');
      if (S.renderer && typeof o.yawOffset === 'number') {
        S.renderer.setGarageView(true, o.yawOffset);
        S.garageAutoSpin = false;
        updateGarageCamButtons('');
      }
      return S.driver;
    },

    setDriver: function (driverObj) {
      S.userTouched = true;
      if (driverObj && typeof driverObj === 'object') {
        S.driver = cloneDriver(Object.assign({}, S.driver, driverObj));
        S.hasCustomDriver = true;
        renderGarageAll();
        S.lastBoardMs = 0;
        updateHudDom(performance.now());
      }
      return cloneDriver(S.driver);
    },

    setKart: function (kartId, bodyHex, trimHex) {
      S.userTouched = true;
      if (kartId && E.KART_BY_ID[kartId]) S.selectedKartId = kartId;
      if (bodyHex !== undefined) S.customBodyHex = isValidHex(bodyHex) ? bodyHex : '';
      if (trimHex !== undefined) S.customTrimHex = isValidHex(trimHex) ? trimHex : '';
      renderLobbyKarts();
      applyLocalCustomToRace();
      return { kartId: S.selectedKartId, customBodyHex: S.customBodyHex, customTrimHex: S.customTrimHex };
    },

    setCharacterModel: function (modelObj) {
      S.userTouched = true;
      S.hasCustomDriver = true;
      return applyResolvedCharacterModel(modelObj, false);
    },

    parseGlbBase64: function (b64, name, optSpec) {
      S.userTouched = true;
      S.hasCustomDriver = true;
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var baked = G3D.parseGlbBuffer(bytes.buffer, optSpec);
      baked.name = name || 'GLB 3D';
      baked.breed = 'test_glb';
      return applyResolvedCharacterModel(baked, false);
    },

    setOnlineMockState: function (opts) {
      var o = opts || {};
      if (o.tab) setLobbyTab(o.tab);
      if (o.room !== undefined) {
        syncRoomState(o.room);
      }
      if (o.matchState !== undefined) {
        syncMatchState(o.matchState);
      }
      if (o.peerReady && typeof o.peerReady === 'object') {
        S.peerReadyByUid = Object.assign({}, o.peerReady);
      }
      if (o.peerKart && typeof o.peerKart === 'object') {
        S.peerKartByUid = Object.assign({}, o.peerKart);
      }
      if (o.localReady !== undefined) S.localReady = Boolean(o.localReady);
      if (o.notice !== undefined) setOnlineNotice(o.notice, o.noticeKind || 'info');
      if (o.newcomer) showHudNewcomerStrip('mock_new', o.newcomer);
      evaluateAllReadyCountdown();
      renderOnlinePane();
      return {
        lobbyTab: S.lobbyTab,
        matching: S.matching,
        inLobbyRoom: S.inLobbyRoom,
        online: S.online,
        isHost: S.isHost,
        roomCode: S.room && S.room.roomCode,
      };
    },

    setTouchUi: function (val) {
      S.touchUiOverride = (val === null || val === undefined) ? null : Boolean(val);
      syncTouchUiState();
      updateHudDom(performance.now());
      return S.touchUiActive;
    },

    getTouchDebug: function () {
      return {
        touchUiActive: S.touchUiActive,
        hostPlatform: S.hostPlatform,
        keys: Object.assign({}, S.keys),
        touchPointers: Object.assign({}, S.touchPointers),
        racePhase: S.race ? S.race.phase : null,
        lobbyOpen: S.lobbyOpen,
      };
    },

    getState: function () { return S.race; },
    getRenderer: function () { return S.renderer; },
  };

  function bootWhenAssetsReady() {
    var mp = typeof window !== 'undefined' ? window.__CAT_GP_MESHES_PROMISE__ : null;
    if (mp && typeof mp.then === 'function') {
      mp.then(bootstrap, bootstrap);
    } else {
      bootstrap();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootWhenAssetsReady);
  } else {
    bootWhenAssetsReady();
  }
})();
