(function () {
  'use strict';

  var STORE_KEY = 'typing-overdrive';
  var BOOK_MAX_DAYS = 120;
  var SUSTAIN_MS = 3000;          // 超过阈值并连续稳住 3 秒才算一次暴走
  var EXIT_RATIO = 0.85;          // 回落到阈值 85% 以下才退出，避免临界抖动反复计数
  var ENTRY_COOLDOWN_MS = 8000;   // 退出暴走后 8 秒内不再次计数
  var RECORD_MIN_CPM = 60;
  var RECORD_BUBBLE_GAP_MS = 60000;
  var DEFAULT_THRESHOLD = 240;
  var THRESHOLD_MIN = 120;
  var THRESHOLD_MAX = 480;
  var THRESHOLD_STEP = 20;
  var QUOTE_GAP_MS = 12000;
  var SAVE_GAP_MS = 8000;
  var ACCENTS = { cool: 'sky', steady: 'lime', warm: 'amber', prep: 'rose', overdrive: 'rose' };

  var TEXT = {
    'zh-CN': {
      appTitle: '火力全开',
      statusConnecting: '连接中…',
      statusLive: '监控中',
      statusOverdrive: '暴走中！',
      statusDemo: '演示模式',
      unit: '键 / 分',
      unitShort: '键/分',
      tier: { cool: '冷却中', steady: '平稳', warm: '预热', prep: '暴走预备', overdrive: '暴走中' },
      burstChip: '今日暴走 ×{n}',
      meterTitle: '暴走进度',
      meterTarget: '阈值 {n} 键/分',
      overdrivePrep: '再稳 {x} 秒，进入暴走！',
      overdriveActive: '暴走中 · 已持续 {x} 秒',
      overdriveCool: '休整中 · {x} 秒后可再次暴走',
      lblBursts: '今日暴走',
      lblPeak: '今日峰值',
      lblBest: '历史峰值',
      lblLongest: '最长暴走',
      secs: '{n} 秒',
      saveBtn: '保存分享图',
      copyBtn: '复制战绩',
      dockOn: 'Dock 开',
      dockOff: 'Dock 关',
      refreshTitle: '重新抓拍我的猫',
      privacy: '🔒 本地脱敏读数 · 零按键内容 · 零联网',
      quotes: [
        '键盘不是敌人，别把它敲穿。',
        '手速一飙，猫都跟不上你的连击。',
        '暴走之前，先让手腕喘口气。',
        '稳住三秒，猫就为你欢呼。',
        '今天的峰值，猫和你一起盯着。'
      ],
      toastSaved: '已保存分享图',
      toastCopied: '已复制战绩',
      toastFail: '导出失败，请重试',
      toastHostOnly: '复制功能需在 KuroCat 中运行',
      toastDemo: '演示模式：未连接 KuroCat，本地模拟手速',
      bubbleBurstTitle: '🔥 手速暴走！',
      bubbleBurstSub: '{cpm} 键/分 · 今日第 {n} 次',
      bubbleRecordTitle: '🏆 手速新纪录！',
      bubbleRecordSub: '{cpm} 键/分',
      dockTooltip: '手速暴走 · 阈值 {n} 键/分 · 今日暴走 {b} 次',
      cardTitle: '火力全开 · 手速暴走',
      cardSub: '{date} · 暴走阈值 {thr} 键/分',
      cardPeak: '今日峰值',
      cardBursts: '暴走次数',
      cardLongest: '最长暴走',
      cardBest: '历史峰值',
      cardNoCat: '你的猫',
      cardFooter: 'KuroCat Skills · MIT'
    },
    'zh-TW': {
      appTitle: '火力全開',
      statusConnecting: '連線中…',
      statusLive: '監控中',
      statusOverdrive: '暴走中！',
      statusDemo: '示範模式',
      unit: '鍵 / 分',
      unitShort: '鍵/分',
      tier: { cool: '冷卻中', steady: '平穩', warm: '預熱', prep: '暴走預備', overdrive: '暴走中' },
      burstChip: '今日暴走 ×{n}',
      meterTitle: '暴走進度',
      meterTarget: '門檻 {n} 鍵/分',
      overdrivePrep: '再穩 {x} 秒，進入暴走！',
      overdriveActive: '暴走中 · 已持續 {x} 秒',
      overdriveCool: '休整中 · {x} 秒後可再次暴走',
      lblBursts: '今日暴走',
      lblPeak: '今日峰值',
      lblBest: '歷史峰值',
      lblLongest: '最長暴走',
      secs: '{n} 秒',
      saveBtn: '儲存分享圖',
      copyBtn: '複製戰績',
      dockOn: 'Dock 開',
      dockOff: 'Dock 關',
      refreshTitle: '重新抓拍我的貓',
      privacy: '🔒 本機脫敏讀數 · 零按鍵內容 · 零連網',
      quotes: [
        '鍵盤不是敵人，別把它敲穿。',
        '手速一飆，貓都跟不上你的連擊。',
        '暴走之前，先讓手腕喘口氣。',
        '穩住三秒，貓就為你歡呼。',
        '今天的峰值，貓和你一起盯著。'
      ],
      toastSaved: '已儲存分享圖',
      toastCopied: '已複製戰績',
      toastFail: '匯出失敗，請重試',
      toastHostOnly: '複製功能需在 KuroCat 中執行',
      toastDemo: '示範模式：未連接 KuroCat，本機模擬手速',
      bubbleBurstTitle: '🔥 手速暴走！',
      bubbleBurstSub: '{cpm} 鍵/分 · 今日第 {n} 次',
      bubbleRecordTitle: '🏆 手速新紀錄！',
      bubbleRecordSub: '{cpm} 鍵/分',
      dockTooltip: '手速暴走 · 門檻 {n} 鍵/分 · 今日暴走 {b} 次',
      cardTitle: '火力全開 · 手速暴走',
      cardSub: '{date} · 暴走門檻 {thr} 鍵/分',
      cardPeak: '今日峰值',
      cardBursts: '暴走次數',
      cardLongest: '最長暴走',
      cardBest: '歷史峰值',
      cardNoCat: '你的貓',
      cardFooter: 'KuroCat Skills · MIT'
    },
    'en-US': {
      appTitle: 'Typing Overdrive',
      statusConnecting: 'Connecting…',
      statusLive: 'Live',
      statusOverdrive: 'OVERDRIVE!',
      statusDemo: 'Demo mode',
      unit: 'keys / min',
      unitShort: 'CPM',
      tier: { cool: 'Cooling', steady: 'Steady', warm: 'Warming up', prep: 'Pre-overdrive', overdrive: 'Overdrive' },
      burstChip: 'Bursts today ×{n}',
      meterTitle: 'Overdrive progress',
      meterTarget: 'Threshold {n} CPM',
      overdrivePrep: 'Hold {x}s more to enter Overdrive!',
      overdriveActive: 'Overdrive · {x}s and counting',
      overdriveCool: 'Recharging · next burst in {x}s',
      lblBursts: 'Bursts today',
      lblPeak: 'Peak today',
      lblBest: 'All-time peak',
      lblLongest: 'Longest burst',
      secs: '{n}s',
      saveBtn: 'Save share card',
      copyBtn: 'Copy card',
      dockOn: 'Dock on',
      dockOff: 'Dock off',
      refreshTitle: 'Refresh cat snapshot',
      privacy: '🔒 De-identified local reads · no keystrokes · no network',
      quotes: [
        'Your keyboard is not the enemy — do not drill through it.',
        'When your CPM spikes, even the cat cannot keep up.',
        'Before Overdrive, let your wrists take a breath.',
        'Hold three seconds and the cat cheers for you.',
        'The cat is watching today\'s peak right beside you.'
      ],
      toastSaved: 'Share card saved',
      toastCopied: 'Card copied',
      toastFail: 'Export failed, please try again',
      toastHostOnly: 'Copying is available inside KuroCat only',
      toastDemo: 'Demo mode: KuroCat not connected, simulating typing speed',
      bubbleBurstTitle: '🔥 Overdrive!',
      bubbleBurstSub: '{cpm} CPM · burst #{n} today',
      bubbleRecordTitle: '🏆 New typing record!',
      bubbleRecordSub: '{cpm} CPM',
      dockTooltip: 'Typing Overdrive · threshold {n} CPM · {b} bursts today',
      cardTitle: 'Typing Overdrive',
      cardSub: '{date} · Overdrive threshold {thr} CPM',
      cardPeak: 'Peak today',
      cardBursts: 'Bursts',
      cardLongest: 'Longest burst',
      cardBest: 'All-time peak',
      cardNoCat: 'Your cat',
      cardFooter: 'KuroCat Skills · MIT'
    },
    'ja-JP': {
      appTitle: 'オーバードライブ',
      statusConnecting: '接続中…',
      statusLive: '計測中',
      statusOverdrive: '暴走中！',
      statusDemo: 'デモモード',
      unit: 'キー / 分',
      unitShort: 'キー/分',
      tier: { cool: 'クール', steady: '安定', warm: 'ウォーム', prep: '暴走直前', overdrive: '暴走中' },
      burstChip: '今日の暴走 ×{n}',
      meterTitle: '暴走ゲージ',
      meterTarget: 'しきい値 {n} キー/分',
      overdrivePrep: 'あと {x} 秒キープで暴走！',
      overdriveActive: '暴走中 · {x} 秒継続',
      overdriveCool: 'クールダウン · {x} 秒後に再暴走',
      lblBursts: '今日の暴走',
      lblPeak: '今日のピーク',
      lblBest: '歴代ピーク',
      lblLongest: '最長暴走',
      secs: '{n} 秒',
      saveBtn: '共有カードを保存',
      copyBtn: '戦績をコピー',
      dockOn: 'Dock ON',
      dockOff: 'Dock OFF',
      refreshTitle: '猫を撮り直す',
      privacy: '🔒 匿名化されたローカル数値のみ · キー内容なし · 通信なし',
      quotes: [
        'キーボードは敵じゃない、叩き壊さないで。',
        '手が加速すると、猫も追いつけない。',
        'ブレーキは手首のため。暴走の前にひと休み。',
        '3 秒キープで、猫が暴走を祝ってくれる。',
        '今日の手速、猫と一緒に見届けよう。'
      ],
      toastSaved: '共有カードを保存しました',
      toastCopied: '戦績をコピーしました',
      toastFail: '書き出しに失敗しました。再試行してください',
      toastHostOnly: 'コピーは KuroCat 内で使えます',
      toastDemo: 'デモモード：KuroCat 未接続、手速をシミュレート中',
      bubbleBurstTitle: '🔥 手速暴走！',
      bubbleBurstSub: '{cpm} キー/分 · 今日 {n} 回目',
      bubbleRecordTitle: '🏆 手速新記録！',
      bubbleRecordSub: '{cpm} キー/分',
      dockTooltip: '手速暴走 · しきい値 {n} キー/分 · 今日の暴走 {b} 回',
      cardTitle: 'タイピング・オーバードライブ',
      cardSub: '{date} · 暴走しきい値 {thr} キー/分',
      cardPeak: '今日のピーク',
      cardBursts: '暴走回数',
      cardLongest: '最長暴走',
      cardBest: '歴代ピーク',
      cardNoCat: 'あなたの猫',
      cardFooter: 'KuroCat Skills · MIT'
    },
    'ko-KR': {
      appTitle: '타이핑 오버드라이브',
      statusConnecting: '연결 중…',
      statusLive: '측정 중',
      statusOverdrive: '폭주 중!',
      statusDemo: '데모 모드',
      unit: '키 / 분',
      unitShort: '키/분',
      tier: { cool: '쿨링', steady: '안정', warm: '예열', prep: '폭주 직전', overdrive: '폭주 중' },
      burstChip: '오늘 폭주 ×{n}',
      meterTitle: '폭주 게이지',
      meterTarget: '기준선 {n} 키/분',
      overdrivePrep: '{x}초만 더 유지하면 폭주!',
      overdriveActive: '폭주 중 · {x}초 경과',
      overdriveCool: '휴식 중 · {x}초 뒤 재폭주',
      lblBursts: '오늘 폭주',
      lblPeak: '오늘 최고치',
      lblBest: '역대 최고치',
      lblLongest: '최장 폭주',
      secs: '{n}초',
      saveBtn: '공유 카드 저장',
      copyBtn: '전적 복사',
      dockOn: 'Dock 켜기',
      dockOff: 'Dock 끄기',
      refreshTitle: '고양이 다시 촬영',
      privacy: '🔒 비식별 로컬 수치만 · 키 내용 없음 · 네트워크 없음',
      quotes: [
        '키보드는 적이 아니에요, 부수지 마세요.',
        '손이 빨라지면 고양이도 따라오지 못해요.',
        '폭주 전에 손목에게도 휴식을 주세요.',
        '3초만 버티면 고양이가 폭주를 축하해요.',
        '오늘의 타속, 고양이와 함께 지켜봐요.'
      ],
      toastSaved: '공유 카드를 저장했습니다',
      toastCopied: '전적을 복사했습니다',
      toastFail: '내보내기 실패, 다시 시도하세요',
      toastHostOnly: '복사는 KuroCat 안에서만 가능합니다',
      toastDemo: '데모 모드: KuroCat 미연결, 타속 시뮬레이션 중',
      bubbleBurstTitle: '🔥 타속 폭주!',
      bubbleBurstSub: '{cpm} 키/분 · 오늘 {n}번째',
      bubbleRecordTitle: '🏆 타속 신기록!',
      bubbleRecordSub: '{cpm} 키/분',
      dockTooltip: '타이핑 오버드라이브 · 기준선 {n} 키/분 · 오늘 폭주 {b}회',
      cardTitle: '타이핑 오버드라이브',
      cardSub: '{date} · 폭주 기준선 {thr} 키/분',
      cardPeak: '오늘 최고치',
      cardBursts: '폭주 횟수',
      cardLongest: '최장 폭주',
      cardBest: '역대 최고치',
      cardNoCat: '당신의 고양이',
      cardFooter: 'KuroCat Skills · MIT'
    }
  };

  var state = {
    ready: false,
    host: false,
    demo: false,
    demoStart: 0,
    lang: 'zh-CN',
    cpm: 0,
    threshold: DEFAULT_THRESHOLD,
    dockOn: true,
    dockVisible: false,
    lastDockKey: '',
    overdrive: false,
    overSince: 0,
    burstStartedAt: 0,
    nextEntryAt: 0,
    lastRecordBubbleAt: 0,
    dayKey: '',
    today: null,
    best: { cpm: 0, date: '' },
    catSnap: '',
    dirty: false,
    lastPersistAt: 0,
    quoteIdx: 0,
    quoteAt: 0,
    timer: null
  };

  var book = { v: 1, days: {}, best: state.best, threshold: DEFAULT_THRESHOLD, dockOn: true };

  /* ================= 基础工具 ================= */

  function api() { return window.KuroSkill || null; }
  function $(id) { return document.getElementById(id); }

  function on(id, handler) {
    var el = $(id);
    if (el) el.addEventListener('click', handler);
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function clip(s, n) {
    s = String(s == null ? '' : s);
    if (s.length <= n) return s;
    return s.slice(0, n - 1) + '…';
  }

  function tr(key) {
    var pack = TEXT[state.lang] || TEXT['zh-CN'];
    var v = pack[key];
    if (v == null) v = TEXT['zh-CN'][key];
    return v;
  }

  function fmtTpl(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) {
      return map && map[k] != null ? map[k] : '';
    });
  }

  function tierText(tier) {
    var map = tr('tier') || {};
    return map[tier] || tier;
  }

  function secsText(n) {
    return fmtTpl(tr('secs'), { n: n });
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function fmt(n) {
    var s = String(Math.round(Number(n) || 0));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function clampThreshold(v) {
    if (!isFinite(v)) return DEFAULT_THRESHOLD;
    v = Math.round(v / THRESHOLD_STEP) * THRESHOLD_STEP;
    if (v < THRESHOLD_MIN) v = THRESHOLD_MIN;
    if (v > THRESHOLD_MAX) v = THRESHOLD_MAX;
    return v;
  }

  function detectLang(init) {
    var raw = String((init && (init.locale || init.lang)) || '').toLowerCase();
    if (!raw) return 'zh-CN';
    if (raw.indexOf('zh-tw') === 0 || raw.indexOf('zh-hk') === 0 || raw.indexOf('zh-hant') >= 0) return 'zh-TW';
    if (raw.indexOf('ja') === 0) return 'ja-JP';
    if (raw.indexOf('ko') === 0) return 'ko-KR';
    if (raw.indexOf('en') === 0) return 'en-US';
    return 'zh-CN';
  }

  function showToast(msg, isError) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('error', !!isError);
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  /* ================= 数据账本 ================= */

  function todayBursts() {
    return state.today ? Number(state.today.bursts) || 0 : 0;
  }

  function markDirty() { state.dirty = true; }

  function ensureDay() {
    var key = todayStr();
    if (state.dayKey === key && state.today) return;
    if (state.overdrive) exitOverdrive(Date.now());
    state.dayKey = key;
    if (!book.days[key] || typeof book.days[key] !== 'object') {
      book.days[key] = { bursts: 0, peak: 0, longestMs: 0 };
    }
    var day = book.days[key];
    if (typeof day.bursts !== 'number') day.bursts = 0;
    if (typeof day.peak !== 'number') day.peak = 0;
    if (typeof day.longestMs !== 'number') day.longestMs = 0;
    state.today = day;
    pruneBook();
  }

  function pruneBook() {
    var keys = Object.keys(book.days);
    if (keys.length <= BOOK_MAX_DAYS) return;
    keys.sort();
    while (keys.length > BOOK_MAX_DAYS) {
      var oldest = keys.shift();
      if (oldest !== state.dayKey) delete book.days[oldest];
      else break;
    }
  }

  function loadBook() {
    var k = api();
    if (!k || !k.storage || typeof k.storage.get !== 'function') return Promise.resolve();
    try {
      return k.storage.get(STORE_KEY).then(function (data) {
        if (!data || typeof data !== 'object') return;
        if (data.days && typeof data.days === 'object') book.days = data.days;
        if (data.best && isFinite(Number(data.best.cpm)) && Number(data.best.cpm) > 0) {
          state.best.cpm = Number(data.best.cpm);
          state.best.date = String(data.best.date || '');
        }
        if (data.threshold != null) state.threshold = clampThreshold(Number(data.threshold));
        state.dockOn = data.dockOn !== false;
      }).catch(function () {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  function persist() {
    var k = api();
    if (!k || !k.storage || typeof k.storage.set !== 'function') return;
    book.best = state.best;
    book.threshold = state.threshold;
    book.dockOn = state.dockOn;
    try {
      var res = k.storage.set(STORE_KEY, book);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function saveBookTick(now) {
    if (!state.dirty) return;
    if (now - state.lastPersistAt < SAVE_GAP_MS) return;
    state.dirty = false;
    state.lastPersistAt = now;
    persist();
  }

  /* ================= 桌面联动桥接 ================= */

  function say(opt) {
    var k = api();
    if (!k || !k.bubble || typeof k.bubble.show !== 'function' || !opt) return;
    var ttl = Math.round(Number(opt.ttlMs) || 8000);
    if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
    if (ttl > 60000) ttl = 60000;
    var payload = { title: clip(opt.title, 72), ttlMs: ttl };
    if (opt.sub) payload.sub = clip(opt.sub, 84);
    if (opt.icon) payload.icon = opt.icon;
    if (opt.accent) payload.accent = opt.accent;
    try {
      var res = k.bubble.show(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function react(action) {
    var k = api();
    if (!k || !k.pet || typeof k.pet.react !== 'function') return;
    try {
      var res = k.pet.react(action, {});
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function sfx(name) {
    var k = api();
    if (!k || !k.pet || typeof k.pet.playSfx !== 'function') return;
    try {
      var res = k.pet.playSfx(name);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function syncDockBtn() {
    var btn = $('btn-dock');
    if (btn) btn.classList.toggle('on', state.dockOn);
    setText('lbl-dock', state.dockOn ? tr('dockOn') : tr('dockOff'));
  }

  function syncDock(force) {
    var k = api();
    if (!k || !k.dock || typeof k.dock.set !== 'function') return;
    if (!state.dockOn) {
      if (state.dockVisible) {
        try {
          if (typeof k.dock.clear === 'function') {
            var c = k.dock.clear();
            if (c && typeof c.catch === 'function') c.catch(function () {});
          }
        } catch (e) {}
        state.dockVisible = false;
        state.lastDockKey = '';
      }
      return;
    }
    var cpmNow = Math.round(state.cpm);
    var tier = tierKey(state.cpm);
    var pct = state.threshold > 0 ? Math.max(0, Math.min(1, state.cpm / state.threshold)) : 0;
    var value = fmt(cpmNow);
    var badge = tierText(tier);
    var key = value + '|' + badge + '|' + Math.round(pct * 24) + '|' + state.threshold;
    if (!force && key === state.lastDockKey) return;
    var payload = {
      value: value,
      unit: tr('unitShort'),
      badge: badge,
      tooltip: fmtTpl(tr('dockTooltip'), { n: state.threshold, b: todayBursts() }),
      accent: ACCENTS[tier] || 'sky'
    };
    if (k.dock.supportsProgress) payload.progress = pct;
    try {
      var res = k.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
      state.lastDockKey = key;
      state.dockVisible = true;
    } catch (e) {}
  }

  function captureCat() {
    var k = api();
    if (!k || !k.pet || typeof k.pet.captureSnapshot !== 'function') return;
    try {
      var p = k.pet.captureSnapshot();
      if (!p || typeof p.then !== 'function') return;
      p.then(function (snap) {
        var url = typeof snap === 'string' ? snap : (snap && typeof snap.dataUrl === 'string' ? snap.dataUrl : '');
        if (!url || url.indexOf('data:image') !== 0) return;
        state.catSnap = url;
        var img = $('cat-img');
        var fb = $('cat-fallback');
        if (img) {
          img.src = url;
          img.classList.remove('hidden');
        }
        if (fb) fb.classList.add('hidden');
      }).catch(function () {});
    } catch (e) {}
  }

  /* ================= 暴走状态机 ================= */

  function tierKey(cpm) {
    if (state.overdrive) return 'overdrive';
    if (cpm >= state.threshold) return 'prep';
    if (cpm >= state.threshold * 0.7) return 'warm';
    if (cpm >= state.threshold * 0.35) return 'steady';
    return 'cool';
  }

  function enterOverdrive(now) {
    state.overdrive = true;
    state.burstStartedAt = now;
    state.overSince = 0;
    var day = state.today;
    var bursts = 1;
    if (day) {
      day.bursts = (Number(day.bursts) || 0) + 1;
      bursts = day.bursts;
      if (Math.round(state.cpm) > day.peak) day.peak = Math.round(state.cpm);
    }
    markDirty();
    say({
      title: tr('bubbleBurstTitle'),
      sub: fmtTpl(tr('bubbleBurstSub'), { cpm: fmt(state.cpm), n: bursts }),
      icon: '🔥',
      accent: 'rose',
      ttlMs: 9000
    });
    react('cheer');
    sfx('alert');
  }

  function exitOverdrive(now) {
    if (!state.overdrive) return;
    var dur = Math.max(0, now - state.burstStartedAt);
    if (state.today && dur > state.today.longestMs) {
      state.today.longestMs = Math.round(dur);
    }
    state.overdrive = false;
    state.burstStartedAt = 0;
    state.nextEntryAt = now + ENTRY_COOLDOWN_MS;
    markDirty();
  }

  function maybeRecord(cpm, now) {
    if (cpm < RECORD_MIN_CPM) return;
    if (cpm <= state.best.cpm) return;
    var prev = state.best.cpm;
    var strong = prev <= 0 || cpm >= prev * 1.05 || cpm >= prev + 20;
    state.best.cpm = Math.round(cpm);
    state.best.date = state.dayKey || todayStr();
    markDirty();
    if (!strong) return;
    if (now - state.lastRecordBubbleAt < RECORD_BUBBLE_GAP_MS) return;
    state.lastRecordBubbleAt = now;
    say({
      title: tr('bubbleRecordTitle'),
      sub: fmtTpl(tr('bubbleRecordSub'), { cpm: fmt(state.best.cpm) }),
      icon: '🏆',
      accent: 'amber',
      ttlMs: 7000
    });
    react('cheer');
    sfx('chime');
  }

  function applyLive(live, now) {
    var cpm = live ? Number(live.cpm) : 0;
    if (!isFinite(cpm) || cpm < 0) cpm = 0;
    state.cpm = cpm;
    if (state.today && cpm > state.today.peak) {
      state.today.peak = Math.round(cpm);
      markDirty();
    }
    maybeRecord(cpm, now);
    if (state.overdrive) {
      if (cpm < state.threshold * EXIT_RATIO) exitOverdrive(now);
    } else if (cpm >= state.threshold) {
      if (now >= state.nextEntryAt) {
        if (!state.overSince) state.overSince = now;
        if (now - state.overSince >= SUSTAIN_MS) enterOverdrive(now);
      }
    } else {
      state.overSince = 0;
    }
  }

  function demoTickCpm(now) {
    var t = (now - state.demoStart) / 1000;
    var phase = t % 30;
    var cpm;
    if (phase < 12) cpm = 60 + phase * 22;
    else if (phase < 17) cpm = 340;
    else if (phase < 23) cpm = 340 - (phase - 17) * 24;
    else cpm = Math.max(40, 196 - (phase - 23) * 24);
    return Math.max(0, Math.round(cpm));
  }

  /* ================= 界面渲染 ================= */

  function renderStatus() {
    var pill = $('status-pill');
    if (!pill) return;
    var text, cls;
    if (state.demo) {
      text = tr('statusDemo');
      cls = 'offline';
    } else if (!state.ready) {
      text = tr('statusConnecting');
      cls = 'connecting';
    } else if (state.overdrive) {
      text = tr('statusOverdrive');
      cls = 'overdrive';
    } else {
      text = tr('statusLive');
      cls = 'live';
    }
    pill.className = 'status-pill ' + cls;
    pill.textContent = text;
  }

  function syncThresholdUI() {
    var slider = $('thr-slider');
    if (slider) slider.value = String(state.threshold);
    setText('meter-target', fmtTpl(tr('meterTarget'), { n: state.threshold }));
  }

  function applyI18n() {
    document.title = 'KuroCat · ' + tr('appTitle');
    setText('app-title', tr('appTitle'));
    setText('val-unit', tr('unit'));
    setText('meter-title', tr('meterTitle'));
    setText('lbl-bursts', tr('lblBursts'));
    setText('lbl-peak', tr('lblPeak'));
    setText('lbl-best', tr('lblBest'));
    setText('lbl-longest', tr('lblLongest'));
    setText('lbl-save', tr('saveBtn'));
    setText('lbl-copy', tr('copyBtn'));
    setText('privacy-pill', tr('privacy'));
    var refresh = $('btn-refresh-cat');
    if (refresh) refresh.title = tr('refreshTitle');
    syncDockBtn();
    state.quoteIdx = 0;
    state.quoteAt = 0;
    rotateQuote(Date.now(), true);
    renderStatus();
  }

  function rotateQuote(now, force) {
    var qs = tr('quotes');
    if (!qs || !qs.length) return;
    if (!force && now - state.quoteAt < QUOTE_GAP_MS) return;
    state.quoteAt = now;
    var idx = state.quoteIdx % qs.length;
    setText('quote-text', qs[idx]);
    state.quoteIdx = (idx + 1) % qs.length;
  }

  function render() {
    renderStatus();
    var now = Date.now();
    var cpm = Math.max(0, Number(state.cpm) || 0);
    setText('val-cpm', fmt(Math.round(cpm)));
    setText('val-unit', tr('unit'));

    var tier = tierKey(cpm);
    var chip = $('tier-chip');
    if (chip) {
      chip.className = 'tier-chip tier-' + tier;
      chip.textContent = tierText(tier);
    }
    setText('burst-chip', fmtTpl(tr('burstChip'), { n: todayBursts() }));

    var pct = state.threshold > 0 ? Math.max(0, Math.min(1, cpm / state.threshold)) : 0;
    var fill = $('meter-fill');
    if (fill) {
      fill.style.width = (pct * 100).toFixed(1) + '%';
      fill.classList.toggle('hot', !!state.overdrive || cpm >= state.threshold);
    }
    setText('meter-target', fmtTpl(tr('meterTarget'), { n: state.threshold }));

    var label = '';
    if (state.overdrive) {
      label = fmtTpl(tr('overdriveActive'), { x: ((now - state.burstStartedAt) / 1000).toFixed(1) });
    } else if (cpm >= state.threshold && state.overSince) {
      label = fmtTpl(tr('overdrivePrep'), { x: Math.max(0, (SUSTAIN_MS - (now - state.overSince)) / 1000).toFixed(1) });
    } else if (now < state.nextEntryAt) {
      label = fmtTpl(tr('overdriveCool'), { x: Math.ceil((state.nextEntryAt - now) / 1000) });
    }
    setText('overdrive-label', label);

    var day = state.today || {};
    var liveMs = state.overdrive ? Math.max(0, now - state.burstStartedAt) : 0;
    var longest = Math.max(Number(day.longestMs) || 0, liveMs);
    setText('val-bursts', fmt(Number(day.bursts) || 0));
    setText('val-peak', fmt(Number(day.peak) || 0));
    setText('val-best', fmt(state.best && state.best.cpm ? state.best.cpm : 0));
    setText('val-longest', secsText(Math.round(longest / 1000)));

    var shell = $('app-shell');
    if (shell) {
      shell.classList.toggle('is-overdrive', !!state.overdrive);
      shell.classList.toggle('is-prep', !state.overdrive && cpm >= state.threshold);
    }
  }

  /* ================= 分享图导出 ================= */

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [];
    var line = '';
    var chars = String(text || '').split('');
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        var sp = line.lastIndexOf(' ');
        if (sp > 0 && /[A-Za-z0-9]/.test(ch)) {
          lines.push(line.slice(0, sp));
          line = line.slice(sp + 1) + ch;
        } else {
          lines.push(line);
          line = ch === ' ' ? '' : ch;
        }
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawCat(ctx, img, x, y, w, h, r) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    if (img) {
      var iw = img.naturalWidth || img.width || 1;
      var ih = img.naturalHeight || img.height || 1;
      var scale = Math.max(w / iw, h / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#fff1ec';
      ctx.fillRect(x, y, w, h);
      ctx.font = '120px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🐱', x + w / 2, y + h / 2 + 6);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }

  async function buildCard() {
    var W = 1080;
    var H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');
    var img = await loadImage(state.catSnap);
    var day = state.today || {};
    var now = Date.now();
    var longestMs = Math.max(Number(day.longestMs) || 0, state.overdrive ? now - state.burstStartedAt : 0);
    var font = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffaf6');
    bg.addColorStop(0.55, '#ffece7');
    bg.addColorStop(1, '#ffd9da');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 30;
    for (var i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W - 380 + i * 78, -40);
      ctx.lineTo(W + 40, 420 - i * 70);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#26141a';
    ctx.font = '800 68px ' + font;
    ctx.fillText(tr('cardTitle'), 80, 148);
    ctx.fillStyle = '#9a6a72';
    ctx.font = '500 30px ' + font;
    ctx.fillText(fmtTpl(tr('cardSub'), { date: state.dayKey || todayStr(), thr: state.threshold }), 82, 206);

    roundRectPath(ctx, 80, 260, 610, 320, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.strokeStyle = '#f3c1bd';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#96626c';
    ctx.font = '600 32px ' + font;
    ctx.fillText(tr('cardPeak'), 126, 336);
    ctx.fillStyle = '#e11d48';
    ctx.font = '900 158px ' + font;
    ctx.fillText(fmt(Math.round(Number(day.peak) || 0)), 118, 488);
    ctx.fillStyle = '#6b444c';
    ctx.font = '600 34px ' + font;
    ctx.fillText(tr('unitShort'), 128, 548);

    roundRectPath(ctx, 716, 260, 284, 320, 40);
    ctx.fillStyle = '#fff1ec';
    ctx.fill();
    ctx.strokeStyle = '#f3c1bd';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawCat(ctx, img, 720, 264, 276, 312, 36);

    var stats = [
      { label: tr('cardBursts'), value: fmt(Number(day.bursts) || 0), accent: true },
      { label: tr('cardLongest'), value: secsText(Math.round(longestMs / 1000)), accent: false },
      { label: tr('cardBest'), value: fmt(state.best && state.best.cpm ? state.best.cpm : 0), accent: false }
    ];
    var cardW = 288;
    var cardGap = 28;
    for (var s = 0; s < stats.length; s++) {
      var x = 80 + s * (cardW + cardGap);
      roundRectPath(ctx, x, 630, cardW, 230, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fill();
      ctx.strokeStyle = '#f3c1bd';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#96626c';
      ctx.font = '600 28px ' + font;
      ctx.fillText(stats[s].label, x + 34, 694);
      ctx.fillStyle = stats[s].accent ? '#e11d48' : '#26141a';
      ctx.font = '800 76px ' + font;
      ctx.fillText(stats[s].value, x + 30, 800);
    }

    roundRectPath(ctx, 80, 910, 920, 300, 36);
    ctx.fillStyle = 'rgba(225,29,72,0.08)';
    ctx.fill();
    var qEl = $('quote-text');
    var qText = qEl && qEl.textContent ? qEl.textContent : tr('quotes')[0];
    ctx.fillStyle = '#7d3644';
    ctx.font = '600 40px ' + font;
    var lines = wrapLines(ctx, qText, 840);
    for (var li = 0; li < Math.min(lines.length, 3); li++) {
      ctx.fillText(lines[li], 126, 1010 + li * 62);
    }

    ctx.fillStyle = '#96626c';
    ctx.font = '500 30px ' + font;
    ctx.fillText(fmtTpl(tr('meterTarget'), { n: state.threshold }), 84, 1282);
    ctx.fillStyle = '#ab8188';
    ctx.font = '500 26px ' + font;
    ctx.fillText(tr('cardFooter'), 80, 1372);

    return cv.toDataURL('image/png');
  }

  function fileName() {
    return 'kurocat-overdrive-' + (state.dayKey || todayStr()) + '.png';
  }

  function onSave() {
    buildCard().then(function (dataUrl) {
      var k = api();
      if (k && k.image && typeof k.image.savePng === 'function') {
        return k.image.savePng(dataUrl, fileName()).then(function () {
          showToast(tr('toastSaved'));
        });
      }
      // 演示模式：直接用浏览器下载
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(tr('toastSaved'));
    }).catch(function () {
      showToast(tr('toastFail'), true);
    });
  }

  function onCopy() {
    var k = api();
    if (!k || !k.image || typeof k.image.copyPng !== 'function') {
      showToast(tr('toastHostOnly'), true);
      return;
    }
    buildCard().then(function (dataUrl) {
      return k.image.copyPng(dataUrl).then(function () {
        showToast(tr('toastCopied'));
      });
    }).catch(function () {
      showToast(tr('toastFail'), true);
    });
  }

  /* ================= 交互 ================= */

  function setThreshold(v) {
    var next = clampThreshold(Number(v));
    if (next === state.threshold) {
      syncThresholdUI();
      return;
    }
    state.threshold = next;
    state.overSince = 0;
    if (state.overdrive && state.cpm < next * EXIT_RATIO) exitOverdrive(Date.now());
    markDirty();
    syncThresholdUI();
    render();
    syncDock(true);
  }

  function toggleDock() {
    state.dockOn = !state.dockOn;
    markDirty();
    syncDockBtn();
    syncDock(true);
  }

  function bindEvents() {
    on('btn-save', onSave);
    on('btn-copy', onCopy);
    on('btn-dock', toggleDock);
    on('btn-refresh-cat', captureCat);
    on('btn-thr-down', function () { setThreshold(state.threshold - THRESHOLD_STEP); });
    on('btn-thr-up', function () { setThreshold(state.threshold + THRESHOLD_STEP); });
    var slider = $('thr-slider');
    if (slider) {
      slider.addEventListener('input', function () { setThreshold(Number(slider.value)); });
    }
  }

  /* ================= 生命周期 ================= */

  function afterLive(now) {
    render();
    syncDock(false);
    saveBookTick(now);
    rotateQuote(now);
  }

  function tick() {
    var now = Date.now();
    ensureDay();
    if (state.demo) {
      applyLive({ cpm: demoTickCpm(now) }, now);
      afterLive(now);
      return;
    }
    var k = api();
    if (k && k.activity && typeof k.activity.getLiveState === 'function') {
      try {
        var p = k.activity.getLiveState();
        if (p && typeof p.then === 'function') {
          p.then(function (live) {
            var t = Date.now();
            applyLive(live, t);
            afterLive(t);
          }).catch(function () { afterLive(Date.now()); });
          return;
        }
      } catch (e) {}
    }
    afterLive(now);
  }

  function startTicker() {
    if (state.timer) clearInterval(state.timer);
    tick();
    state.timer = setInterval(tick, 1000);
  }

  function startDemo() {
    state.demo = true;
    state.host = false;
    state.ready = true;
    state.demoStart = Date.now();
    ensureDay();
    applyI18n();
    syncThresholdUI();
    render();
    showToast(tr('toastDemo'));
    startTicker();
  }

  function bootstrap() {
    bindEvents();
    var ks = api();
    if (!ks) {
      startDemo();
      return;
    }
    state.host = true;
    var ready;
    try {
      ready = typeof ks.ready === 'function' ? ks.ready() : {};
    } catch (e) {
      ready = {};
    }
    Promise.resolve(ready).then(function (init) {
      state.lang = detectLang(init);
      return loadBook();
    }).then(function () {
      state.ready = true;
      ensureDay();
      applyI18n();
      syncThresholdUI();
      render();
      syncDock(true);
      captureCat();
      if (typeof ks.on === 'function') {
        try {
          ks.on('pet-changed', function () { captureCat(); });
        } catch (e) {}
      }
      startTicker();
    }).catch(function () {
      startDemo();
    });
  }

  function handleUnload() {
    if (state.dirty) {
      state.dirty = false;
      persist();
    }
  }

  window.addEventListener('beforeunload', handleUnload);
  window.addEventListener('pagehide', handleUnload);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
