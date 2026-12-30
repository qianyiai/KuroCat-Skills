(function () {
  'use strict';

  const PREF_KEY = 'sync_meow_prefs_v1';
  const STATS_KEY = 'sync_meow_stats_v1';
  const DEFAULT_PREFS = Object.freeze({
    wordLength: 2,
    roundSeconds: 60,
    maxFailures: 10,
    sound: true,
  });
  const LIMITS = Object.freeze({
    wordLength: [1, 6],
    roundSeconds: [10, 180],
    maxFailures: [1, 20],
  });
  const REVEAL_DELAY_MS = 2500;

  const PRESET_LISTS = Object.freeze({
    1: ['风', '月', '雨', '云', '猫', '糖', '梦', '灯', '星', '海', '春', '花', '茶', '雪', '光', '橘'],
    2: ['苹果', '月亮', '猫咪', '咖啡', '星星', '下雨', '拥抱', '晚风', '糖果', '云朵', '橘子', '海浪', '灯泡', '面包', '耳机', '春天'],
    3: ['冰淇淋', '棉花糖', '小太阳', '猫薄荷', '纸飞机', '爆米花', '柠檬茶', '泡泡糖', '小夜灯', '万花筒', '热可可', '云朵机'],
    4: ['奶油蛋糕', '宇宙飞船', '薄荷汽水', '小熊饼干', '夏夜晚风', '月亮邮局', '猫咪电台', '云朵沙发', '橘子果冻', '海盐奶盖', '星河旅馆', '热乎被窝'],
    5: ['草莓奶油糖', '月亮上的猫', '海盐冰淇淋', '夏天橘子水', '银河邮递员', '薄荷巧克力', '云朵棉花糖', '热乎乎的猫'],
    6: ['一只橘色小猫', '冰箱里的月亮', '海边的冰淇淋', '云朵味的晚风', '屋顶上的橘猫', '夏夜里的汽水'],
  });

  const PRESET_BANK = [];
  const PRESET_BY_ID = new Map();
  Object.keys(PRESET_LISTS)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((len) => {
      PRESET_LISTS[len].forEach((word) => {
        const item = Object.freeze({ id: PRESET_BANK.length, len, word });
        PRESET_BANK.push(item);
        PRESET_BY_ID.set(item.id, item);
      });
    });

  function byId(id) {
    return document.getElementById(id);
  }

  const UI_IDS = [
    'app', 'modePill', 'btnInvite', 'btnMute', 'inviteBanner', 'btnAcceptInvite', 'btnDeclineInvite',
    'matchup', 'selfCard', 'selfFallback', 'selfAvatar', 'selfName', 'selfRole', 'selfSpeech',
    'timerText', 'roundText', 'syncLabel', 'peerCard', 'peerFallback', 'peerAvatar', 'peerName',
    'peerRole', 'peerSpeech', 'failureText', 'failureTrack', 'modeLabel', 'modeHint', 'lobbyPanel',
    'tabOnline', 'tabLocal', 'roomLine', 'roomDot', 'roomText', 'btnFriend', 'setupGrid', 'inpLength',
    'inpSeconds', 'inpFailures', 'setupSummary', 'strangerNote', 'btnStart', 'lobbyStats', 'playPanel',
    'playEyebrow', 'playTitle', 'lockChip', 'playHint', 'customInputWrap', 'wordInput', 'charCount',
    'bankWrap', 'bankLengthTag', 'bankGrid', 'btnSubmitWord', 'btnAbort', 'waitLine', 'revealPanel',
    'revealRound', 'revealTitle', 'revealSub', 'revealSelfWord', 'revealPeerWord', 'nextLine', 'finishPanel',
    'finishEmblem', 'finishEyebrow', 'finishTitle', 'finishSub', 'finishRounds', 'finishFails', 'finishTime',
    'btnAgain', 'btnLobby', 'handoffOverlay', 'handoffTitle', 'btnHandoffDone', 'fxLayer', 'toast',
  ];
  const ui = {};
  UI_IDS.forEach((id) => {
    ui[id] = byId(id);
  });
  ui.timerOrbit = ui.timerText ? ui.timerText.closest('.timer-orbit') : null;
  ui.timerUnit = ui.timerText ? ui.timerText.nextElementSibling : null;

  const state = {
    sdk: null,
    selfMeta: {},
    room: null,
    playMode: 'local',
    phase: 'lobby',
    session: 0,
    round: 0,
    failures: 0,
    totalMs: 0,
    wordLength: DEFAULT_PREFS.wordLength,
    roundSeconds: DEFAULT_PREFS.roundSeconds,
    maxFailures: DEFAULT_PREFS.maxFailures,
    deadlineAt: 0,
    remainingMs: DEFAULT_PREFS.roundSeconds * 1000,
    tickTimer: 0,
    nextTimer: 0,
    sendInFlight: false,
    roundExpired: false,
    pendingForceFinalize: false,
    finalizing: false,
    selfWord: '',
    peerWord: '',
    selfSubmitted: false,
    peerSubmitted: false,
    draft: '',
    selectedPresetId: null,
    localTurn: 0,
    localWords: ['', ''],
    handoffPaused: false,
    result: null,
    invitePending: false,
    busy: false,
    gameRecorded: false,
    againRequested: false,
    prefs: { ...DEFAULT_PREFS },
    stats: { games: 0, wins: 0 },
    lastDockSecond: -1,
    toastTimer: 0,
    fxTimer: 0,
  };

  function clampInt(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
  }

  function normalizePrefs(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      wordLength: clampInt(src.wordLength, LIMITS.wordLength[0], LIMITS.wordLength[1], DEFAULT_PREFS.wordLength),
      roundSeconds: clampInt(src.roundSeconds, LIMITS.roundSeconds[0], LIMITS.roundSeconds[1], DEFAULT_PREFS.roundSeconds),
      maxFailures: clampInt(src.maxFailures, LIMITS.maxFailures[0], LIMITS.maxFailures[1], DEFAULT_PREFS.maxFailures),
      sound: typeof src.sound === 'boolean' ? src.sound : DEFAULT_PREFS.sound,
    };
  }

  function normalizeStats(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      games: clampInt(src.games, 0, 1000000, 0),
      wins: clampInt(src.wins, 0, 1000000, 0),
    };
  }

  function normalizeConfig(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const l = Number(raw.l);
    const s = Number(raw.s);
    const f = Number(raw.f);
    if (!Number.isInteger(l) || l < LIMITS.wordLength[0] || l > LIMITS.wordLength[1]) return null;
    if (!Number.isInteger(s) || s < LIMITS.roundSeconds[0] || s > LIMITS.roundSeconds[1]) return null;
    if (!Number.isInteger(f) || f < LIMITS.maxFailures[0] || f > LIMITS.maxFailures[1]) return null;
    return { wordLength: l, roundSeconds: s, maxFailures: f };
  }

  function makeSession() {
    return Math.floor(Date.now() % 1000000000) || 1;
  }

  function charLength(value) {
    return Array.from(String(value || '')).length;
  }

  function normalizeWord(raw, expectedLength) {
    const word = String(raw || '').trim();
    if (charLength(word) !== expectedLength) return '';
    if (!/^[\u3400-\u4DBF\u4E00-\u9FFF\u{20000}-\u{2FA1F}]+$/u.test(word)) return '';
    return word;
  }

  function safeImageUrl(raw) {
    if (typeof raw !== 'string') return '';
    const url = raw.trim();
    return /^data:image\/(?:png|jpe?g|webp|svg\+xml);/i.test(url) ? url : '';
  }

  function setCatImage(img, fallback, url) {
    const safe = safeImageUrl(url);
    if (!safe) {
      img.hidden = true;
      img.removeAttribute('src');
      fallback.hidden = false;
      return;
    }
    img.onerror = function () {
      img.hidden = true;
      img.removeAttribute('src');
      fallback.hidden = false;
    };
    img.src = safe;
    img.hidden = false;
    fallback.hidden = true;
  }

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function formatClock(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }

  function formatDuration(ms) {
    const sec = Math.max(0, Math.round(ms / 1000));
    if (sec < 60) return sec + ' 秒';
    return Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒';
  }

  function isOnline() {
    return state.playMode === 'online';
  }

  function isHost() {
    return !isOnline() || (state.room && state.room.role === 'host');
  }

  function isGuest() {
    return isOnline() && state.room && state.room.role === 'guest';
  }

  function isStrangerRoom() {
    return isOnline() && state.room && state.room.freeChatUnlocked !== true;
  }

  function roomLabel() {
    if (!state.room) return '';
    const selfName = (state.room.self && state.room.self.nick) || '你';
    const peerName = (state.room.peer && state.room.peer.nick) || '好友';
    return selfName + ' ↔ ' + peerName;
  }

  function callSafe(fn) {
    try {
      const result = fn();
      if (result && typeof result.catch === 'function') result.catch(function () {});
      return result;
    } catch (error) {
      return null;
    }
  }

  async function callSafeAsync(fn) {
    try {
      return await fn();
    } catch (error) {
      return null;
    }
  }

  function showToast(message, duration) {
    if (!ui.toast) return;
    window.clearTimeout(state.toastTimer);
    ui.toast.textContent = String(message || '');
    ui.toast.classList.add('show');
    state.toastTimer = window.setTimeout(function () {
      ui.toast.classList.remove('show');
    }, typeof duration === 'number' ? duration : 2600);
  }

  function playPetSfx(name) {
    if (!state.sdk || !state.prefs.sound) return;
    callSafe(function () {
      return state.sdk.pet.playSfx(name);
    });
  }

  function petReact(action, durationMs) {
    if (!state.sdk) return;
    callSafe(function () {
      return state.sdk.pet.react(action, { durationMs: durationMs });
    });
  }

  function hostBubble(payload) {
    if (!state.sdk) return;
    callSafe(function () {
      return state.sdk.bubble.show(payload);
    });
  }

  function clearDock() {
    if (!state.sdk) return;
    state.lastDockSecond = -1;
    callSafe(function () {
      return state.sdk.dock.clear();
    });
  }

  function updateDock(force) {
    if (!state.sdk || state.phase !== 'playing') return;
    if (state.handoffPaused) {
      if (!force && state.lastDockSecond === -2) return;
      state.lastDockSecond = -2;
      callSafe(function () {
        return state.sdk.dock.set({
          value: '交接中',
          badge: '玩家 B',
          accent: 'amber',
        });
      });
      return;
    }
    const sec = Math.max(0, Math.ceil(state.remainingMs / 1000));
    if (!force && sec === state.lastDockSecond) return;
    state.lastDockSecond = sec;
    callSafe(function () {
      return state.sdk.dock.set({
        value: formatClock(state.remainingMs),
        badge: '第 ' + state.round + ' 轮 · 失败 ' + state.failures + '/' + state.maxFailures,
        accent: 'amber',
        progress: Math.max(0, Math.min(1, state.remainingMs / (state.roundSeconds * 1000))),
        countdownTo: Date.now() + state.remainingMs,
      });
    });
  }
  async function loadPersistedState() {
    if (!state.sdk) return;
    const rawPrefs = await callSafeAsync(function () {
      return state.sdk.storage.get(PREF_KEY);
    });
    const rawStats = await callSafeAsync(function () {
      return state.sdk.storage.get(STATS_KEY);
    });
    state.prefs = normalizePrefs(rawPrefs);
    state.stats = normalizeStats(rawStats);
  }

  function persistPrefs() {
    if (!state.sdk) return;
    callSafe(function () {
      return state.sdk.storage.set(PREF_KEY, {
        wordLength: state.prefs.wordLength,
        roundSeconds: state.prefs.roundSeconds,
        maxFailures: state.prefs.maxFailures,
        sound: state.prefs.sound,
      });
    });
  }

  function persistStats() {
    if (!state.sdk) return;
    callSafe(function () {
      return state.sdk.storage.set(STATS_KEY, {
        games: state.stats.games,
        wins: state.stats.wins,
      });
    });
  }

  function syncPrefsInputs() {
    ui.inpLength.value = String(state.prefs.wordLength);
    ui.inpSeconds.value = String(state.prefs.roundSeconds);
    ui.inpFailures.value = String(state.prefs.maxFailures);
    ui.btnMute.textContent = state.prefs.sound ? '🔊' : '🔇';
    ui.btnMute.setAttribute('aria-label', state.prefs.sound ? '关闭音效' : '开启音效');
    ui.btnMute.title = state.prefs.sound ? '音效：开' : '音效：关';
  }

  function readPrefsInputs() {
    const next = normalizePrefs({
      wordLength: ui.inpLength.value,
      roundSeconds: ui.inpSeconds.value,
      maxFailures: ui.inpFailures.value,
      sound: state.prefs.sound,
    });
    state.prefs = next;
    syncPrefsInputs();
    persistPrefs();
    renderSetupSummary();
  }

  function canEditSetup() {
    if (state.phase !== 'lobby') return false;
    if (!isOnline()) return true;
    return Boolean(state.room && state.room.role === 'host');
  }

  function renderSetupSummary() {
    ui.setupSummary.textContent =
      '每轮 ' + state.prefs.wordLength + ' 个汉字 · 限时 ' + state.prefs.roundSeconds + ' 秒 · 失败上限 ' + state.prefs.maxFailures + ' 次';
  }

  function renderFailureTrack(failures, maximum) {
    const count = Math.max(1, maximum || 1);
    const active = Math.max(0, Math.min(count, failures || 0));
    ui.failureText.textContent = active + ' / ' + count;
    ui.failureTrack.setAttribute('aria-valuemax', String(count));
    ui.failureTrack.setAttribute('aria-valuenow', String(active));
    if (Number(ui.failureTrack.dataset.count) !== count) {
      ui.failureTrack.dataset.count = String(count);
      ui.failureTrack.textContent = '';
      for (let i = 0; i < count; i += 1) {
        const seg = document.createElement('span');
        seg.className = 'failure-seg';
        ui.failureTrack.appendChild(seg);
      }
    }
    Array.from(ui.failureTrack.children).forEach(function (seg, index) {
      seg.classList.toggle('on', index < active);
    });
  }

  function setPhase(phase) {
    state.phase = phase;
    ui.lobbyPanel.hidden = phase !== 'lobby';
    ui.playPanel.hidden = phase !== 'playing';
    ui.revealPanel.hidden = phase !== 'reveal';
    ui.finishPanel.hidden = phase !== 'finished';
    if (phase !== 'playing') {
      ui.handoffOverlay.hidden = true;
    }
    if (phase !== 'lobby') {
      state.invitePending = false;
      ui.inviteBanner.hidden = true;
    }
  }

  function participantView() {
    if (isOnline() && state.room) {
      const self = state.room.self || {};
      const peer = state.room.peer || {};
      return {
        selfName: self.nick || state.selfMeta.name || '你',
        peerName: peer.nick || '好友',
        selfRole: state.room.role === 'host' ? '房主' : '访客',
        peerRole: state.room.role === 'host' ? '访客' : '房主',
        selfAvatar: self.avatarDataUrl || state.selfMeta.avatarDataUrl,
        peerAvatar: peer.avatarDataUrl,
        selfPaw: self.pawDataUrl || state.selfMeta.pawDataUrl,
        peerPaw: peer.pawDataUrl,
      };
    }
    return {
      selfName: '玩家 A',
      peerName: '玩家 B',
      selfRole: '本地轮流',
      peerRole: '本地轮流',
      selfAvatar: '',
      peerAvatar: '',
      selfPaw: '',
      peerPaw: '',
    };
  }

  function renderParticipants() {
    const view = participantView();
    ui.selfName.textContent = view.selfName;
    ui.peerName.textContent = view.peerName;
    ui.selfRole.textContent = view.selfRole;
    ui.peerRole.textContent = view.peerRole;
    setCatImage(ui.selfAvatar, ui.selfFallback, view.selfAvatar);
    setCatImage(ui.peerAvatar, ui.peerFallback, view.peerAvatar);
    state.participantCache = view;
  }

  function renderModeControls() {
    const online = isOnline();
    const hasRoom = Boolean(state.room);
    const host = Boolean(hasRoom && state.room.role === 'host');
    const editable = canEditSetup();

    ui.tabOnline.classList.toggle('active', online);
    ui.tabLocal.classList.toggle('active', !online);
    ui.tabOnline.setAttribute('aria-selected', String(online));
    ui.tabLocal.setAttribute('aria-selected', String(!online));

    ui.modePill.textContent = online ? '双猫联机' : '本地双人';
    ui.modePill.classList.toggle('offline', online && !hasRoom);

    ui.modeLabel.textContent = online
      ? (hasRoom ? '双猫联机 · ' + (host ? '房主' : '访客') : '双猫联机')
      : '本地双人';
    ui.modeHint.textContent = online
      ? (hasRoom
          ? (state.room.freeChatUnlocked ? '好友房 · 可自定义词' : '陌生人房 · 仅预设词库')
          : '请先进入同一串门房间')
      : '轮流藏词，屏幕会遮挡';

    ui.roomDot.classList.toggle('online', online && hasRoom);
    ui.roomDot.classList.toggle('friend', online && hasRoom && state.room.freeChatUnlocked === true);
    if (!online) {
      ui.roomText.textContent = '本地轮流模式不需要串门房间';
    } else if (hasRoom) {
      ui.roomText.textContent = roomLabel() + ' · ' + (state.room.freeChatUnlocked ? '好友房，自定义词已解锁' : '陌生人房，仅本地词库 ID');
    } else {
      ui.roomText.textContent = '当前未进入串门房间，请先和好友进入同一个串门房间';
    }

    const friendButtonVisible = online && hasRoom && state.phase === 'lobby';
    ui.btnFriend.hidden = !friendButtonVisible;
    if (friendButtonVisible) {
      const room = state.room;
      if (room.freeChatUnlocked) {
        ui.btnFriend.textContent = '已互加好友 ✓';
        ui.btnFriend.disabled = true;
      } else if (room.friendState === 'sent') {
        ui.btnFriend.textContent = '好友申请已发送';
        ui.btnFriend.disabled = true;
      } else if (room.friendState === 'received') {
        ui.btnFriend.textContent = '同意对方好友申请';
        ui.btnFriend.disabled = false;
      } else if (room.friendState === 'declined') {
        ui.btnFriend.textContent = '重新申请好友';
        ui.btnFriend.disabled = false;
      } else {
        ui.btnFriend.textContent = '加好友解锁自由词';
        ui.btnFriend.disabled = false;
      }
    }

    ui.strangerNote.hidden = !(online && hasRoom && !state.room.freeChatUnlocked && state.phase === 'lobby');
    ui.setupGrid.classList.toggle('disabled', !editable);
    Array.from(ui.setupGrid.querySelectorAll('input, button')).forEach(function (control) {
      control.disabled = !editable;
    });

    let startLabel = '开始本地双人';
    let startDisabled = state.busy;
    if (online) {
      if (!hasRoom) {
        startLabel = '请先进入串门房间';
        startDisabled = true;
      } else if (!host) {
        startLabel = '等待房主开始';
        startDisabled = true;
      } else {
        startLabel = '开始双猫联机';
      }
    }
    ui.btnStart.textContent = startLabel;
    ui.btnStart.disabled = startDisabled;

    ui.btnInvite.disabled = state.phase !== 'lobby' || !hasRoom;
    ui.btnInvite.title = hasRoom ? '邀请当前串门好友一起玩' : '请先和好友进入同一个串门房间';
    ui.lobbyStats.textContent = '本机已玩 ' + state.stats.games + ' 局 · 同频通关 ' + state.stats.wins + ' 次';
  }

  function setTimerDisplay(text, percent, unit) {
    ui.timerText.textContent = String(text);
    if (ui.timerUnit) ui.timerUnit.textContent = unit || '';
    if (ui.timerOrbit) {
      const p = Math.max(0, Math.min(100, Number(percent) || 0));
      ui.timerOrbit.style.setProperty('--timer-p', String(p));
    }
  }

  function clearTimerNodes() {
    if (state.tickTimer) {
      window.clearInterval(state.tickTimer);
      state.tickTimer = 0;
    }
    if (state.nextTimer) {
      window.clearTimeout(state.nextTimer);
      state.nextTimer = 0;
    }
    if (ui.timerOrbit) ui.timerOrbit.classList.remove('low');
  }

  function renderLobby() {
    clearTimerNodes();
    setPhase('lobby');
    ui.matchup.classList.remove('win', 'lose', 'mismatch');
    ui.selfCard.className = 'cat-card cat-self';
    ui.peerCard.className = 'cat-card cat-peer';
    ui.selfSpeech.textContent = '藏好一个词…';
    ui.peerSpeech.textContent = '等对方藏词…';
    ui.roundText.textContent = '准备开始';
    ui.syncLabel.textContent = '一起同频';
    ui.inpLength.value = String(state.prefs.wordLength);
    ui.inpSeconds.value = String(state.prefs.roundSeconds);
    ui.inpFailures.value = String(state.prefs.maxFailures);
    ui.btnMute.textContent = state.prefs.sound ? '🔊' : '🔇';
    renderSetupSummary();
    renderFailureTrack(0, state.prefs.maxFailures);
    setTimerDisplay(state.prefs.roundSeconds, 100, '秒');
    renderParticipants();
    renderModeControls();
    clearDock();
  }

  function renderBank() {
    const lenKey = String(state.wordLength);
    if (ui.bankGrid.dataset.len !== lenKey) {
      ui.bankGrid.dataset.len = lenKey;
      ui.bankGrid.textContent = '';
      PRESET_BANK.filter(function (item) {
        return item.len === state.wordLength;
      }).forEach(function (item) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bank-word';
        button.dataset.preset = String(item.id);
        button.setAttribute('role', 'option');
        button.textContent = item.word;
        ui.bankGrid.appendChild(button);
      });
    }
    const selected = Number.isInteger(state.selectedPresetId) ? state.selectedPresetId : null;
    Array.from(ui.bankGrid.children).forEach(function (button) {
      const on = selected !== null && Number(button.dataset.preset) === selected;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-selected', String(on));
      button.disabled = state.selfSubmitted || state.roundExpired || state.phase !== 'playing';
    });
  }

  function renderInputControls() {
    const customAllowed = !isOnline() || !isStrangerRoom();
    const showBank = !customAllowed;
    const currentPlayer = state.localTurn === 0 ? '玩家 A' : '玩家 B';
    const inputLocked = state.selfSubmitted || state.roundExpired;

    if (isOnline()) {
      if (state.roundExpired && !state.selfSubmitted) {
        ui.playTitle.textContent = '时间到，等待揭晓';
      } else if (state.selfSubmitted) {
        ui.playTitle.textContent = '你的词已经藏好';
      } else if (state.peerSubmitted) {
        ui.playTitle.textContent = '轮到你了，对方已藏好';
      } else {
        ui.playTitle.textContent = '轮到你藏词';
      }
    } else {
      ui.playTitle.textContent = state.selfSubmitted ? '等待亮词' : currentPlayer + ' 藏词';
    }

    ui.playEyebrow.textContent = '第 ' + state.round + ' 轮 · 失败 ' + state.failures + '/' + state.maxFailures;
    ui.playHint.textContent = state.roundExpired
      ? '时间到，本轮已停止接收新提交，等待同时亮词。'
      : (showBank
          ? '陌生人房仅可选用本地预设词库；本轮需要 ' + state.wordLength + ' 字词。'
          : (isOnline()
              ? '输入恰好 ' + state.wordLength + ' 个汉字，提交前对方看不到。'
              : '输入恰好 ' + state.wordLength + ' 个汉字，提交后会把屏幕遮住交给对方。'));

    ui.customInputWrap.hidden = showBank;
    ui.bankWrap.hidden = !showBank;
    ui.lockChip.textContent = state.selfSubmitted ? '已锁定' : (state.roundExpired ? '时间到' : '未锁定');
    ui.lockChip.classList.toggle('locked', state.selfSubmitted);
    ui.lockChip.classList.toggle('time-up', !state.selfSubmitted && state.roundExpired);

    if (showBank) {
      ui.bankLengthTag.textContent = state.wordLength + ' 字词';
      if (!presetStillValid()) state.selectedPresetId = null;
      renderBank();
    } else {
      ui.wordInput.disabled = inputLocked;
      ui.wordInput.placeholder = state.selfSubmitted
        ? '已藏好，等待亮词'
        : (state.roundExpired ? '时间到，等待结果' : '输入 ' + state.wordLength + ' 个汉字');
      if (inputLocked) {
        ui.wordInput.value = '';
      } else if (ui.wordInput.value !== state.draft) {
        ui.wordInput.value = state.draft;
      }
      ui.charCount.textContent = charLength(inputLocked ? '' : state.draft) + ' / ' + state.wordLength;
    }

    const missingPreset = showBank && state.selectedPresetId === null;
    ui.btnSubmitWord.disabled = inputLocked || state.busy || missingPreset;
    if (state.selfSubmitted) {
      ui.btnSubmitWord.textContent = '已藏好，等对方亮词';
    } else if (state.roundExpired) {
      ui.btnSubmitWord.textContent = '时间到';
    } else if (isOnline()) {
      ui.btnSubmitWord.textContent = showBank ? '藏好选中的词' : '藏好这个词';
    } else {
      ui.btnSubmitWord.textContent = state.localTurn === 0 ? '藏好并交给玩家 B' : '藏好并亮相';
    }

    if (isOnline()) {
      if (state.roundExpired) {
        ui.waitLine.textContent = '时间到，正在结算本轮…';
      } else if (state.selfSubmitted && state.peerSubmitted) {
        ui.waitLine.textContent = '双方都藏好了，正在揭晓…';
      } else if (state.selfSubmitted) {
        ui.waitLine.textContent = '你已锁定，等待对方或倒计时结束…';
      } else if (state.peerSubmitted) {
        ui.waitLine.textContent = '对方已藏好，就差你啦。';
      } else {
        ui.waitLine.textContent = '对方还在想…';
      }
    } else {
      ui.waitLine.textContent = state.localTurn === 0
        ? '玩家 A 输入后，屏幕会遮住并交给玩家 B。'
        : '玩家 B 输入后立即同时亮词。';
    }
  }

  function presetStillValid() {
    if (!Number.isInteger(state.selectedPresetId)) return false;
    const item = PRESET_BY_ID.get(state.selectedPresetId);
    return Boolean(item && item.len === state.wordLength);
  }

  function playSpeechView() {
    if (isOnline()) {
      return {
        self: state.selfSubmitted ? '已藏好 ✓' : (state.roundExpired ? '没来得及提交' : '正在想…'),
        peer: state.peerSubmitted ? '对方已藏好 ✓' : (state.roundExpired ? '没来得及提交' : '还在想…'),
      };
    }
    if (state.handoffPaused) {
      return { self: '玩家 A 已藏好 ✓', peer: '等待玩家 B 接手…' };
    }
    if (state.localTurn === 1) {
      return { self: '玩家 A 已藏好 ✓', peer: '正在想…' };
    }
    return { self: '正在想…', peer: '等玩家 A 藏好…' };
  }

  function renderPlaySpeech() {
    const speech = playSpeechView();
    ui.selfSpeech.textContent = speech.self;
    ui.peerSpeech.textContent = speech.peer;
  }

  function renderPlaying() {
    setPhase('playing');
    renderParticipants();
    renderModeControls();
    renderFailureTrack(state.failures, state.maxFailures);
    renderInputControls();
    ui.matchup.classList.remove('win', 'lose', 'mismatch');
    ui.selfCard.classList.toggle('is-thinking', !state.selfSubmitted && !state.roundExpired);
    ui.selfCard.classList.toggle('is-locked', state.selfSubmitted);
    ui.peerCard.classList.toggle('is-thinking', !state.peerSubmitted && !state.roundExpired);
    ui.peerCard.classList.toggle('is-locked', state.peerSubmitted);
    renderPlaySpeech();
    ui.roundText.textContent = '第 ' + state.round + ' 轮';
    ui.syncLabel.textContent = '等待同时亮词';
    if (ui.timerOrbit) ui.timerOrbit.classList.toggle('low', state.remainingMs <= 10000);
    setTimerDisplay(Math.max(0, Math.ceil(state.remainingMs / 1000)), (state.remainingMs / (state.roundSeconds * 1000)) * 100, '秒');
    updateDock(true);
  }

  function renderReveal() {
    clearTimerNodes();
    setPhase('reveal');
    const result = state.result || { selfWord: '', peerWord: '', failures: state.failures };
    renderFailureTrack(state.failures, state.maxFailures);
    const selfWord = result.selfWord || '未提交';
    const peerWord = result.peerWord || '未提交';
    const bothMissing = !result.selfWord && !result.peerWord;
    const oneMissing = !result.selfWord !== !result.peerWord;

    ui.revealRound.textContent = '第 ' + state.round + ' 轮结果';
    ui.revealTitle.textContent = bothMissing ? '两个人都慢半拍…' : (oneMissing ? '有人慢了半拍…' : '差一点点…');
    ui.revealSub.textContent = '两词没有完全一致，默契 -1';
    ui.revealSelfWord.textContent = selfWord;
    ui.revealPeerWord.textContent = peerWord;
    ui.nextLine.textContent = isHost() ? '下一轮马上开始…' : '等待下一轮开始…';

    ui.matchup.classList.remove('win', 'lose');
    ui.matchup.classList.add('mismatch');
    ui.selfCard.classList.remove('is-thinking', 'is-locked', 'is-win', 'is-lose');
    ui.peerCard.classList.remove('is-thinking', 'is-locked', 'is-win', 'is-lose');
    ui.selfSpeech.textContent = selfWord;
    ui.peerSpeech.textContent = peerWord;
    ui.roundText.textContent = '第 ' + state.round + ' 轮 · 差一点';
    ui.syncLabel.textContent = '下一轮准备';
    setTimerDisplay('…', 0, '刻');
    if (ui.timerOrbit) ui.timerOrbit.classList.remove('low');
    state.lastDockSecond = -3;
    callSafe(function () {
      return state.sdk.dock.set({
        value: '差一点',
        badge: '第 ' + state.round + ' 轮 · 下一轮准备中',
        accent: 'violet',
        progress: 0,
      });
    });
  }

  function renderFinish(type) {
    clearTimerNodes();
    setPhase('finished');
    const win = type === 1;
    const result = state.result || { selfWord: '', peerWord: '' };
    const selfWord = result.selfWord || '未提交';
    const peerWord = result.peerWord || '未提交';

    ui.finishPanel.classList.toggle('lose', !win);
    ui.finishEmblem.textContent = win ? '✨' : '🌧️';
    ui.finishEyebrow.textContent = win ? '默契通关' : '本局结束';
    ui.finishTitle.textContent = win ? '同频成功！' : '这次没同频';
    ui.finishSub.textContent = win ? '两只猫猫击掌啦，今天的默契满分。' : '雨停后，再一起试一次吧。';
    ui.finishRounds.textContent = String(state.round);
    ui.finishFails.textContent = state.failures + '/' + state.maxFailures;
    ui.finishTime.textContent = formatDuration(state.totalMs);
    ui.btnAgain.textContent = isGuest() ? '邀请房主再来一局' : '再来一局';

    ui.matchup.classList.remove('win', 'lose', 'mismatch');
    ui.matchup.classList.add(win ? 'win' : 'lose');
    ui.selfCard.classList.remove('is-thinking', 'is-locked', 'is-lose', 'is-win');
    ui.peerCard.classList.remove('is-thinking', 'is-locked', 'is-lose', 'is-win');
    ui.selfCard.classList.add(win ? 'is-win' : 'is-lose');
    ui.peerCard.classList.add(win ? 'is-win' : 'is-lose');
    ui.selfSpeech.textContent = selfWord;
    ui.peerSpeech.textContent = peerWord;
    ui.roundText.textContent = '共 ' + state.round + ' 轮';
    ui.syncLabel.textContent = win ? '同频成功' : '下次再同频';
    renderFailureTrack(state.failures, state.maxFailures);
    setTimerDisplay(win ? '✓' : '雨', win ? 100 : 8, '');
    if (ui.timerOrbit) ui.timerOrbit.classList.remove('low');
    clearDock();
  }

  function clearFx() {
    window.clearTimeout(state.fxTimer);
    ui.fxLayer.textContent = '';
  }

  function spawnConfetti() {
    const colors = ['#ff8a73', '#67d8b8', '#ffd36e', '#bdaef5', '#9bb8df', '#fffdf8'];
    for (let i = 0; i < 46; i += 1) {
      const bit = document.createElement('i');
      bit.className = 'confetti';
      bit.style.left = (4 + Math.random() * 92).toFixed(2) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty('--dx', ((Math.random() - 0.5) * 180).toFixed(1) + 'px');
      bit.style.setProperty('--rot', Math.round(Math.random() * 900 - 450) + 'deg');
      bit.style.setProperty('--dur', (1.7 + Math.random() * 1.1).toFixed(2) + 's');
      bit.style.setProperty('--delay', (Math.random() * 0.32).toFixed(2) + 's');
      ui.fxLayer.appendChild(bit);
    }
  }

  function spawnRain() {
    const cloud = document.createElement('div');
    cloud.className = 'rain-cloud';
    cloud.textContent = '🌧️';
    ui.fxLayer.appendChild(cloud);
    for (let i = 0; i < 26; i += 1) {
      const drop = document.createElement('i');
      drop.className = 'rain-drop';
      drop.style.left = (7 + Math.random() * 86).toFixed(2) + '%';
      drop.style.setProperty('--dur', (0.75 + Math.random() * 0.65).toFixed(2) + 's');
      drop.style.setProperty('--delay', (Math.random() * 0.75).toFixed(2) + 's');
      ui.fxLayer.appendChild(drop);
    }
  }

  function makePawNode(side, url) {
    const node = document.createElement('div');
    node.className = 'paw-half ' + side;
    const safe = safeImageUrl(url);
    if (safe) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = safe;
      image.onerror = function () {
        node.textContent = '🐾';
      };
      node.appendChild(image);
    } else {
      node.textContent = '🐾';
    }
    return node;
  }

  function spawnPawClash() {
    const cache = state.participantCache || participantView();
    const clash = document.createElement('div');
    clash.className = 'paw-clash';
    clash.appendChild(makePawNode('left', cache.selfPaw));
    clash.appendChild(makePawNode('right', cache.peerPaw));
    ui.fxLayer.appendChild(clash);
  }

  function triggerWinEffects() {
    clearFx();
    spawnConfetti();
    spawnPawClash();
    state.fxTimer = window.setTimeout(clearFx, 4600);
    petReact('cheer', 2600);
    playPetSfx('chime');
    hostBubble({
      icon: '🐾',
      title: '同频成功！',
      sub: '两只猫猫击掌啦',
      accent: 'amber',
      ttlMs: 6500,
    });
  }

  function triggerLoseEffects() {
    clearFx();
    spawnRain();
    state.fxTimer = window.setTimeout(clearFx, 4800);
    petReact('yawn', 2400);
    playPetSfx('notice');
    hostBubble({
      icon: '🌧️',
      title: '这次没同频',
      sub: '雨停后再来一局吧',
      accent: 'violet',
      ttlMs: 6500,
    });
  }
  function currentRemaining() {
    if (state.handoffPaused) return Math.max(0, state.remainingMs);
    if (state.deadlineAt > 0) return Math.max(0, state.deadlineAt - Date.now());
    return Math.max(0, state.remainingMs);
  }

  function refreshPlayStageFlags() {
    const selfThinking = !isOnline() ? state.localTurn === 0 : true;
    ui.selfCard.classList.toggle('is-thinking', !state.selfSubmitted && !state.roundExpired && selfThinking);
    ui.selfCard.classList.toggle('is-locked', state.selfSubmitted);
    ui.peerCard.classList.toggle('is-thinking', !state.peerSubmitted && !state.roundExpired);
    ui.peerCard.classList.toggle('is-locked', state.peerSubmitted);
    renderPlaySpeech();
    ui.roundText.textContent = '第 ' + state.round + ' 轮';
    ui.syncLabel.textContent = '等待同时亮词';
  }

  function updateTimerUI(remaining) {
    const total = Math.max(1, state.roundSeconds * 1000);
    const pct = (Math.max(0, remaining) / total) * 100;
    setTimerDisplay(Math.max(0, Math.ceil(remaining / 1000)), pct, '秒');
    if (ui.timerOrbit) {
      ui.timerOrbit.classList.toggle('low', state.phase === 'playing' && remaining > 0 && remaining <= 10000 && !state.handoffPaused);
    }
    updateDock(false);
  }

  function startTimer(milliseconds) {
    clearTimerNodes();
    state.remainingMs = Math.max(0, milliseconds);
    state.deadlineAt = Date.now() + state.remainingMs;
    state.tickTimer = window.setInterval(tickTimer, 100);
    tickTimer();
  }

  function tickTimer() {
    if (state.phase !== 'playing' || state.handoffPaused) return;
    const remaining = Math.max(0, state.deadlineAt - Date.now());
    state.remainingMs = remaining;
    updateTimerUI(remaining);
    if (remaining <= 0) {
      if (state.tickTimer) {
        window.clearInterval(state.tickTimer);
        state.tickTimer = 0;
      }
      handleRoundTimeout();
    }
  }

  function pauseTimerForHandoff() {
    if (state.tickTimer) {
      window.clearInterval(state.tickTimer);
      state.tickTimer = 0;
    }
    state.remainingMs = currentRemaining();
    state.deadlineAt = 0;
    state.handoffPaused = true;
    updateTimerUI(state.remainingMs);
    updateDock(true);
  }

  function resumeTimerAfterHandoff() {
    state.handoffPaused = false;
    state.deadlineAt = Date.now() + Math.max(0, state.remainingMs);
    if (state.tickTimer) window.clearInterval(state.tickTimer);
    state.tickTimer = window.setInterval(tickTimer, 100);
    tickTimer();
  }

  function handleRoundTimeout() {
    if (state.phase !== 'playing' || state.roundExpired) return;
    state.roundExpired = true;
    if (!isOnline()) {
      settleLocalRound(true);
      return;
    }
    refreshPlayStageFlags();
    renderInputControls();
    if (isHost()) {
      requestHostFinalize(true);
    } else {
      ui.waitLine.textContent = '时间到，等待房主揭晓结果…';
    }
  }

  function beginRound(roundNumber, failures, totalMs) {
    clearTimerNodes();
    clearFx();
    callSafe(function () {
      return state.sdk.bubble.dismiss();
    });
    state.round = roundNumber;
    state.failures = failures;
    state.totalMs = Math.max(0, Number(totalMs) || 0);
    state.selfWord = '';
    state.peerWord = '';
    state.selfSubmitted = false;
    state.peerSubmitted = false;
    state.draft = '';
    state.selectedPresetId = null;
    state.localTurn = 0;
    state.localWords = ['', ''];
    state.handoffPaused = false;
    state.result = null;
    state.remainingMs = state.roundSeconds * 1000;
    state.deadlineAt = 0;
    state.sendInFlight = false;
    state.roundExpired = false;
    state.pendingForceFinalize = false;
    state.finalizing = false;
    state.againRequested = false;
    ui.wordInput.value = '';
    ui.btnAgain.disabled = false;
    renderPlaying();
    startTimer(state.roundSeconds * 1000);
  }

  function startLocalGame() {
    if (state.phase !== 'lobby' || state.busy) return;
    readPrefsInputs();
    state.playMode = 'local';
    state.session = makeSession();
    state.wordLength = state.prefs.wordLength;
    state.roundSeconds = state.prefs.roundSeconds;
    state.maxFailures = state.prefs.maxFailures;
    state.totalMs = 0;
    state.gameRecorded = false;
    beginRound(1, 0, 0);
  }

  async function launchOnlineAsHost(config) {
    if (!isOnline() || !state.room || state.room.role !== 'host') return false;
    const normalized = normalizeConfig({
      l: config.wordLength,
      s: config.roundSeconds,
      f: config.maxFailures,
    });
    if (!normalized) {
      showToast('设置超出范围，请检查大厅参数');
      return false;
    }
    state.busy = true;
    state.wordLength = normalized.wordLength;
    state.roundSeconds = normalized.roundSeconds;
    state.maxFailures = normalized.maxFailures;
    state.session = makeSession();
    state.totalMs = 0;
    state.gameRecorded = false;
    state.againRequested = false;
    try {
      await state.sdk.visit.send({
        t: 'start',
        s: state.session,
        c: {
          l: state.wordLength,
          s: state.roundSeconds,
          f: state.maxFailures,
        },
      });
    } catch (error) {
      state.busy = false;
      showToast('开始失败，请确认仍在串门房间');
      return false;
    }
    state.busy = false;
    beginRound(1, 0, 0);
    return true;
  }

  async function startOnlineGameFromLobby() {
    if (state.phase !== 'lobby' || state.busy) return;
    if (!isOnline() || !state.room || state.room.role !== 'host') {
      showToast('请先进入串门房间并由房主开始');
      return;
    }
    readPrefsInputs();
    await launchOnlineAsHost({
      wordLength: state.prefs.wordLength,
      roundSeconds: state.prefs.roundSeconds,
      maxFailures: state.prefs.maxFailures,
    });
  }

  function handleLocalSubmit() {
    if (state.phase !== 'playing' || state.handoffPaused) return;
    const word = normalizeWord(ui.wordInput.value, state.wordLength);
    if (!word) {
      showToast('请输入恰好 ' + state.wordLength + ' 个汉字');
      ui.wordInput.focus();
      return;
    }
    if (state.localTurn === 0) {
      state.localWords[0] = word;
      state.localTurn = 1;
      state.draft = '';
      ui.wordInput.value = '';
      pauseTimerForHandoff();
      refreshPlayStageFlags();
      ui.handoffTitle.textContent = '玩家 A 已经藏好词';
      ui.btnHandoffDone.textContent = '我是玩家 B，开始藏词';
      ui.handoffOverlay.hidden = false;
      window.setTimeout(function () {
        ui.btnHandoffDone.focus();
      }, 30);
      return;
    }
    state.localWords[1] = word;
    state.draft = '';
    ui.wordInput.value = '';
    settleLocalRound(false);
  }

  function handleHandoffDone() {
    if (state.phase !== 'playing' || !state.handoffPaused) return;
    ui.handoffOverlay.hidden = true;
    state.handoffPaused = false;
    state.draft = '';
    ui.wordInput.value = '';
    renderInputControls();
    refreshPlayStageFlags();
    resumeTimerAfterHandoff();
    window.setTimeout(function () {
      if (state.phase === 'playing' && !state.selfSubmitted) ui.wordInput.focus();
    }, 30);
  }

  function settleLocalRound() {
    if (state.phase !== 'playing') return;
    const selfWord = state.localWords[0] || '';
    const peerWord = state.localWords[1] || '';
    const hit = Boolean(selfWord && peerWord && selfWord === peerWord);
    const failures = state.failures + (hit ? 0 : 1);
    const ended = hit ? 1 : (failures >= state.maxFailures ? 2 : 0);
    const elapsed = Math.max(0, state.roundSeconds * 1000 - currentRemaining());
    const totalMs = state.totalMs + elapsed;
    applyRoundResult({
      hit: hit,
      ended: ended,
      failures: failures,
      totalMs: totalMs,
      selfWord: selfWord,
      peerWord: peerWord,
    });
  }

  function requestHostFinalize(force) {
    if (!isHost() || state.phase !== 'playing' || state.finalizing) return;
    if (state.sendInFlight) {
      if (force) state.pendingForceFinalize = true;
      return;
    }
    hostFinalizeRound(Boolean(force));
  }

  function hostFinalizeRound(force) {
    if (!isHost() || state.phase !== 'playing' || state.finalizing) return;
    if (!force && !(state.selfSubmitted && state.peerSubmitted)) return;
    state.finalizing = true;
    state.pendingForceFinalize = false;

    const selfWord = state.selfSubmitted ? state.selfWord : '';
    const peerWord = state.peerSubmitted ? state.peerWord : '';
    const hit = Boolean(selfWord && peerWord && selfWord === peerWord);
    const failures = state.failures + (hit ? 0 : 1);
    const ended = hit ? 1 : (failures >= state.maxFailures ? 2 : 0);
    const elapsed = Math.max(0, state.roundSeconds * 1000 - currentRemaining());
    const totalMs = state.totalMs + elapsed;
    const result = {
      hit: hit,
      ended: ended,
      failures: failures,
      totalMs: totalMs,
      selfWord: selfWord,
      peerWord: peerWord,
    };

    if (isOnline()) {
      callSafe(function () {
        return state.sdk.visit.send({
          t: 'res',
          s: state.session,
          r: state.round,
          h: hit ? 1 : 0,
          f: failures,
          e: ended,
          ms: totalMs,
        });
      });
    }
    applyRoundResult(result);
    state.finalizing = false;
  }

  function applyRoundResult(result) {
    state.result = result;
    state.failures = result.failures;
    state.totalMs = result.totalMs;
    state.finalizing = false;
    state.pendingForceFinalize = false;

    if (result.ended === 1) {
      finalizeGame(1);
      return;
    }
    if (result.ended === 2) {
      finalizeGame(2);
      return;
    }

    renderReveal();
    if (isHost()) {
      if (state.nextTimer) window.clearTimeout(state.nextTimer);
      state.nextTimer = window.setTimeout(function () {
        state.nextTimer = 0;
        advanceRound();
      }, REVEAL_DELAY_MS);
    }
  }

  function advanceRound() {
    if (state.phase !== 'reveal' || !isHost()) return;
    const nextRound = state.round + 1;
    if (isOnline()) {
      callSafe(function () {
        return state.sdk.visit.send({
          t: 'go',
          s: state.session,
          r: nextRound,
          f: state.failures,
          ms: state.totalMs,
        });
      });
    }
    beginRound(nextRound, state.failures, state.totalMs);
  }

  function finalizeGame(type) {
    state.result.ended = type;
    if (!state.gameRecorded) {
      state.stats.games += 1;
      if (type === 1) state.stats.wins += 1;
      state.gameRecorded = true;
      persistStats();
    }
    renderFinish(type);
    if (type === 1) {
      triggerWinEffects();
    } else {
      triggerLoseEffects();
    }
  }

  function releaseEffectsAndHud() {
    clearTimerNodes();
    clearFx();
    clearDock();
    callSafe(function () {
      return state.sdk.bubble.dismiss();
    });
  }

  function returnToLobby(notifyPeer) {
    if (notifyPeer && isOnline() && state.room) {
      callSafe(function () {
        return state.sdk.visit.send({ t: 'bye', s: state.session });
      });
    }
    releaseEffectsAndHud();
    state.result = null;
    state.selfWord = '';
    state.peerWord = '';
    state.selfSubmitted = false;
    state.peerSubmitted = false;
    state.draft = '';
    state.selectedPresetId = null;
    state.handoffPaused = false;
    state.roundExpired = false;
    state.pendingForceFinalize = false;
    state.sendInFlight = false;
    state.finalizing = false;
    state.invitePending = false;
    ui.inviteBanner.hidden = true;
    state.busy = false;
    state.againRequested = false;
    state.round = 0;
    state.totalMs = 0;
    state.remainingMs = state.prefs.roundSeconds * 1000;
    ui.btnAgain.disabled = false;
    if (isOnline() && !state.room) state.playMode = 'local';
    renderLobby();
  }

  function handleAbort() {
    if (state.phase === 'lobby') return;
    const online = isOnline();
    returnToLobby(online);
    showToast(online ? '已结束本局并通知对方' : '已结束本地对局');
  }

  async function handleAgainClick() {
    if (state.phase !== 'finished' || state.busy) return;
    if (isGuest()) {
      if (state.againRequested) return;
      state.againRequested = true;
      ui.btnAgain.disabled = true;
      try {
        await state.sdk.visit.send({ t: 'again', s: state.session });
        showToast('已告诉房主，等待新一局');
      } catch (error) {
        state.againRequested = false;
        ui.btnAgain.disabled = false;
        showToast('请求发送失败，请重试');
      }
      return;
    }
    if (isOnline()) {
      await launchOnlineAsHost({
        wordLength: state.wordLength,
        roundSeconds: state.roundSeconds,
        maxFailures: state.maxFailures,
      });
      return;
    }
    state.playMode = 'local';
    state.session = makeSession();
    state.totalMs = 0;
    state.gameRecorded = false;
    beginRound(1, 0, 0);
  }

  function handleHandoffNextRoundClick() {
    if (state.phase !== 'finished') return;
    returnToLobby(isOnline());
  }

  async function handleOnlineSubmit() {
    if (state.phase !== 'playing' || !isOnline() || !state.room || state.selfSubmitted || state.sendInFlight || state.roundExpired) return;
    const stranger = isStrangerRoom();
    let word = '';
    let packet = null;

    if (stranger) {
      if (!presetStillValid()) {
        showToast('请先从本地词库里选一个词');
        return;
      }
      const item = PRESET_BY_ID.get(state.selectedPresetId);
      word = item.word;
      packet = { t: 'w', s: state.session, r: state.round, p: item.id };
    } else {
      word = normalizeWord(ui.wordInput.value, state.wordLength);
      if (!word) {
        showToast('请输入恰好 ' + state.wordLength + ' 个汉字');
        ui.wordInput.focus();
        return;
      }
      packet = { t: 'w', s: state.session, r: state.round, x: word };
    }

    const submittedSession = state.session;
    const submittedRound = state.round;
    state.selfWord = word;
    state.selfSubmitted = true;
    state.draft = '';
    state.sendInFlight = true;
    refreshPlayStageFlags();
    renderInputControls();

    try {
      await state.sdk.visit.send(packet);
      if (state.phase === 'playing' && state.session === submittedSession && state.round === submittedRound) {
        refreshPlayStageFlags();
        renderInputControls();
      }
    } catch (error) {
      if (state.phase === 'playing' && state.session === submittedSession && state.round === submittedRound && !state.finalizing) {
        state.selfSubmitted = false;
        state.selfWord = '';
        state.draft = stranger ? '' : word;
        showToast('提交失败，请重试');
        refreshPlayStageFlags();
        renderInputControls();
      }
    } finally {
      if (state.phase !== 'playing' || state.session !== submittedSession || state.round !== submittedRound) return;
      state.sendInFlight = false;
      const forced = state.pendingForceFinalize;
      state.pendingForceFinalize = false;
      if (isHost()) {
        if (forced) {
          hostFinalizeRound(true);
        } else if (state.selfSubmitted && state.peerSubmitted) {
          hostFinalizeRound(false);
        }
      }
    }
  }

  function handleStartMessage(message) {
    if (!isRoomGuest()) return;
    const config = normalizeConfig(message.c);
    if (!Number.isInteger(message.s) || message.s <= 0 || !config) return;
    state.busy = false;
    state.playMode = 'online';
    state.session = message.s;
    state.wordLength = config.wordLength;
    state.roundSeconds = config.roundSeconds;
    state.maxFailures = config.maxFailures;
    state.totalMs = 0;
    state.gameRecorded = false;
    beginRound(1, 0, 0);
  }

  function handleWordMessage(message) {
    if (!isOnline() || !state.room) return;
    if (state.phase !== 'playing' || state.roundExpired || message.s !== state.session || message.r !== state.round) return;
    if (state.peerSubmitted) return;
    let word = '';
    if (Number.isInteger(message.p)) {
      const item = PRESET_BY_ID.get(message.p);
      if (!item || item.len !== state.wordLength) return;
      word = item.word;
    } else if (typeof message.x === 'string') {
      if (!state.room || state.room.freeChatUnlocked !== true) return;
      word = normalizeWord(message.x, state.wordLength);
      if (!word) return;
    } else {
      return;
    }
    state.peerWord = word;
    state.peerSubmitted = true;
    refreshPlayStageFlags();
    renderInputControls();
    if (isHost()) requestHostFinalize(false);
  }

  function handleResultMessage(message) {
    if (!isRoomGuest() || !isOnline() || state.phase !== 'playing') return;
    if (message.s !== state.session || message.r !== state.round) return;
    if (message.h !== 0 && message.h !== 1) return;
    if (!Number.isInteger(message.f) || message.f < 0 || message.f > state.maxFailures) return;
    if (message.e !== 0 && message.e !== 1 && message.e !== 2) return;
    if (!Number.isFinite(Number(message.ms)) || Number(message.ms) < 0) return;
    applyRoundResult({
      hit: message.h === 1,
      ended: message.e,
      failures: message.f,
      totalMs: Math.max(0, Number(message.ms)),
      selfWord: state.selfSubmitted ? state.selfWord : '',
      peerWord: state.peerSubmitted ? state.peerWord : '',
    });
  }

  function handleGoMessage(message) {
    if (!isRoomGuest() || !isOnline() || state.phase !== 'reveal') return;
    if (message.s !== state.session || message.r !== state.round + 1) return;
    if (!Number.isInteger(message.f) || message.f < 0 || message.f > state.maxFailures) return;
    if (!Number.isFinite(Number(message.ms)) || Number(message.ms) < 0) return;
    beginRound(message.r, message.f, Math.max(0, Number(message.ms)));
  }

  function handleVisitMessage(message) {
    if (!message || typeof message !== 'object') return;
    switch (message.t) {
      case 'start':
        handleStartMessage(message);
        break;
      case 'w':
        handleWordMessage(message);
        break;
      case 'res':
        handleResultMessage(message);
        break;
      case 'go':
        handleGoMessage(message);
        break;
      case 'again':
        if (isOnline() && state.room && state.room.role === 'host' && state.phase === 'finished' && message.s === state.session) {
          showToast('对方想再来一局，马上开始');
          void launchOnlineAsHost({
            wordLength: state.wordLength,
            roundSeconds: state.roundSeconds,
            maxFailures: state.maxFailures,
          });
        }
        break;
      case 'bye':
        if (isOnline() && state.phase !== 'lobby' && message.s === state.session) {
          returnToLobby(false);
          showToast('对方结束了本局');
        }
        break;
      default:
        break;
    }
  }
  function isRoomGuest() {
    return Boolean(state.room && state.room.role === 'guest');
  }

  async function inviteCurrentFriend() {
    if (!state.room) {
      showToast('请先和好友进入同一个串门房间');
      return;
    }
    if (state.phase !== 'lobby') {
      showToast('请先结束当前对局');
      return;
    }
    ui.btnInvite.disabled = true;
    try {
      await state.sdk.visit.invite({ t: 'inv', v: 1 });
      showToast('邀请已发出，等好友接受');
    } catch (error) {
      showToast('邀请发送失败，请确认仍在串门房间');
    } finally {
      renderModeControls();
    }
  }

  function showInviteBanner(payload) {
    if (payload && payload.pluginId && payload.pluginId !== 'sync-meow') return;
    if (state.phase !== 'lobby') return;
    state.invitePending = true;
    ui.inviteBanner.hidden = false;
    showToast('收到《同频喵语》邀请', 1800);
  }

  async function acceptInvite() {
    if (!state.invitePending || state.phase !== 'lobby' || !state.room) {
      state.invitePending = false;
      ui.inviteBanner.hidden = true;
      return;
    }
    try {
      await state.sdk.visit.acceptInvite();
      state.invitePending = false;
      ui.inviteBanner.hidden = true;
      if (state.room && state.phase === 'lobby') state.playMode = 'online';
      renderLobby();
      showToast('已接受邀请，等房主开始');
    } catch (error) {
      showToast('接受邀请失败，请确认仍在串门房间');
    }
  }

  async function declineInvite() {
    if (state.phase !== 'lobby') {
      state.invitePending = false;
      ui.inviteBanner.hidden = true;
      return;
    }
    state.invitePending = false;
    ui.inviteBanner.hidden = true;
    try {
      await state.sdk.visit.declineInvite();
      showToast('已谢绝本次邀请');
    } catch (error) {
      showToast('操作失败');
    }
  }

  async function handleFriendButton() {
    if (!state.room) return;
    try {
      if (state.room.friendState === 'received') {
        await state.sdk.visit.acceptFriend();
        showToast('已互加好友，自定义词已解锁');
      } else if (state.room.friendState === 'none' || state.room.friendState === 'declined') {
        await state.sdk.visit.requestFriend();
        showToast('好友申请已发送');
      }
    } catch (error) {
      showToast('好友操作失败，请确认仍在串门房间');
    }
    renderLobby();
  }

  function handleRoomChanged(nextRoom) {
    const previous = state.room;
    const previousId = previous && previous.roomId;
    const nextId = nextRoom && nextRoom.roomId;
    state.room = nextRoom || null;
    if (!nextRoom || previousId !== nextId) {
      state.invitePending = false;
      ui.inviteBanner.hidden = true;
    }

    if (state.playMode === 'online' && state.phase !== 'lobby' && previousId !== nextId) {
      const lostRoom = !nextRoom || previousId !== nextId;
      if (lostRoom) {
        returnToLobby(false);
        showToast(nextRoom ? '串门房间已变化，本局已结束' : '已离开串门房间，本局已结束');
        return;
      }
    }

    if (!nextRoom && state.playMode === 'online' && state.phase === 'lobby') {
      state.playMode = 'local';
    } else if (nextRoom && !previous && state.phase === 'lobby' && state.playMode === 'local') {
      state.playMode = 'online';
    }

    if (state.phase === 'lobby') {
      renderLobby();
    } else {
      renderParticipants();
      refreshPlayStageFlags();
      renderInputControls();
    }
  }

  function handlePetChanged(meta) {
    if (!meta || typeof meta !== 'object') return;
    state.selfMeta = Object.assign({}, state.selfMeta, meta);
    if (state.room && state.room.self) {
      state.room = Object.assign({}, state.room, {
        self: Object.assign({}, state.room.self, meta),
      });
    }
    renderParticipants();
  }

  function handleVisitExit() {
    if (state.playMode === 'online' && state.phase !== 'lobby') {
      returnToLobby(false);
      showToast('好友退出了本局');
    } else {
      showToast('对方离开了串门房间');
    }
  }

  function handleVisitError() {
    showToast('联机连接异常，请检查串门状态');
  }

  function handleBankClick(event) {
    const button = event.target && event.target.closest ? event.target.closest('.bank-word') : null;
    if (!button || state.phase !== 'playing' || state.selfSubmitted || state.roundExpired) return;
    const id = Number(button.dataset.preset);
    const item = PRESET_BY_ID.get(id);
    if (!item || item.len !== state.wordLength) return;
    state.selectedPresetId = id;
    renderInputControls();
  }

  function adjustStepper(targetId, delta) {
    if (!canEditSetup()) return;
    const input = byId(targetId);
    if (!input) return;
    const limits = targetId === 'inpLength'
      ? LIMITS.wordLength
      : (targetId === 'inpSeconds' ? LIMITS.roundSeconds : LIMITS.maxFailures);
    input.value = String(clampInt(Number(input.value) + delta, limits[0], limits[1], Number(input.value) || limits[0]));
    readPrefsInputs();
    renderFailureTrack(0, state.prefs.maxFailures);
    setTimerDisplay(state.prefs.roundSeconds, 100, '秒');
  }

  function handleWordInput(event) {
    if (state.roundExpired || (isOnline() && isStrangerRoom())) return;
    state.draft = ui.wordInput.value;
    ui.charCount.textContent = charLength(state.draft) + ' / ' + state.wordLength;
  }

  function handleWordKeydown(event) {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if (isOnline()) {
      void handleOnlineSubmit();
    } else {
      handleLocalSubmit();
    }
  }

  function bindUiEvents() {
    ui.tabOnline.addEventListener('click', function () {
      if (state.phase !== 'lobby') return;
      state.playMode = 'online';
      renderLobby();
    });
    ui.tabLocal.addEventListener('click', function () {
      if (state.phase !== 'lobby') return;
      state.playMode = 'local';
      renderLobby();
    });

    [ui.inpLength, ui.inpSeconds, ui.inpFailures].forEach(function (input) {
      input.addEventListener('change', function () {
        if (!canEditSetup()) {
          syncPrefsInputs();
          return;
        }
        readPrefsInputs();
        renderFailureTrack(0, state.prefs.maxFailures);
        setTimerDisplay(state.prefs.roundSeconds, 100, '秒');
      });
    });

    Array.from(ui.setupGrid.querySelectorAll('[data-step]')).forEach(function (button) {
      button.addEventListener('click', function () {
        adjustStepper(button.dataset.target, Number(button.dataset.step) || 0);
      });
    });

    ui.btnMute.addEventListener('click', function () {
      state.prefs.sound = !state.prefs.sound;
      syncPrefsInputs();
      persistPrefs();
    });

    ui.btnStart.addEventListener('click', function () {
      if (state.playMode === 'local') {
        startLocalGame();
      } else {
        void startOnlineGameFromLobby();
      }
    });

    ui.btnInvite.addEventListener('click', function () {
      void inviteCurrentFriend();
    });
    ui.btnAcceptInvite.addEventListener('click', function () {
      void acceptInvite();
    });
    ui.btnDeclineInvite.addEventListener('click', function () {
      void declineInvite();
    });
    ui.btnFriend.addEventListener('click', function () {
      void handleFriendButton();
    });

    ui.wordInput.addEventListener('input', handleWordInput);
    ui.wordInput.addEventListener('keydown', handleWordKeydown);
    ui.bankGrid.addEventListener('click', handleBankClick);

    ui.btnSubmitWord.addEventListener('click', function () {
      if (state.busy) return;
      if (state.playMode === 'online') {
        void handleOnlineSubmit();
      } else {
        handleLocalSubmit();
      }
    });
    ui.btnAbort.addEventListener('click', handleAbort);
    ui.btnHandoffDone.addEventListener('click', handleHandoffDone);
    ui.btnAgain.addEventListener('click', function () {
      void handleAgainClick();
    });
    ui.btnLobby.addEventListener('click', handleHandoffNextRoundClick);
  }

  function subscribeSdkEvents() {
    if (!state.sdk) return;
    if (state.sdk.visit && typeof state.sdk.visit.on === 'function') {
      state.sdk.visit.on('roomChanged', handleRoomChanged);
      state.sdk.visit.on('invite', showInviteBanner);
      state.sdk.visit.on('inviteReply', function (payload) {
        if (payload && payload.pluginId && payload.pluginId !== 'sync-meow') return;
        if (payload && payload.accept) {
          showToast('好友已接受邀请，可以开始双猫联机啦');
        } else {
          showToast('好友暂时不能来一局');
        }
      });
      state.sdk.visit.on('inviteCancel', function (payload) {
        if (payload && payload.pluginId && payload.pluginId !== 'sync-meow') return;
        state.invitePending = false;
        ui.inviteBanner.hidden = true;
        showToast('好友取消了邀请');
      });
      state.sdk.visit.on('msg', handleVisitMessage);
      state.sdk.visit.on('exit', handleVisitExit);
      state.sdk.visit.on('error', handleVisitError);
    }
    if (state.sdk.pet && typeof state.sdk.pet.on === 'function') {
      state.sdk.pet.on('pet-changed', handlePetChanged);
    } else if (typeof state.sdk.on === 'function') {
      state.sdk.on('pet-changed', handlePetChanged);
    }
  }

  async function init() {
    const sdk = window.KuroSkill;
    state.sdk = sdk || null;
    if (!sdk) {
      state.prefs = { ...DEFAULT_PREFS };
      state.stats = { games: 0, wins: 0 };
      state.playMode = 'local';
      bindUiEvents();
      renderLobby();
      showToast('未检测到 KuroCat 宿主，已进入本地演示模式');
      return;
    }

    try {
      const ready = await sdk.ready();
      state.selfMeta = (ready && ready.petMeta) || (await callSafeAsync(function () {
        return sdk.pet.getMeta();
      })) || {};
      state.room = (ready && ready.room) || (await callSafeAsync(function () {
        return sdk.visit.getRoom();
      })) || null;
      await loadPersistedState();
      state.playMode = state.room ? 'online' : 'local';
      state.wordLength = state.prefs.wordLength;
      state.roundSeconds = state.prefs.roundSeconds;
      state.maxFailures = state.prefs.maxFailures;
      bindUiEvents();
      subscribeSdkEvents();
      renderLobby();
    } catch (error) {
      showToast('初始化失败，已切换本地模式');
      state.prefs = normalizePrefs(state.prefs);
      state.playMode = 'local';
      bindUiEvents();
      renderLobby();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    void init();
  }
})();