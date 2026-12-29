/**
 * 喵喵手账待办 · Meow Stationery Todo (KCS-CAT-TODO)
 * Official KuroCat Skill · API v3 · Option C Hobonichi Dot-Grid & Washi-Tape
 *
 * - 100% Offline CSP Safe (zero external network, zero dynamic code, isolated SDK storage only)
 * - Dynamically renders the user's active KuroCat breed OR Skin Plaza custom cat / 3D character
 *   peeking right over the top border of the stationery notebook card.
 */
(function () {
  'use strict';

  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;
  var STORE_KEY = 'cat_todo_stationery_v1';

  // In-memory fallback ONLY for standalone preview when KuroSkill SDK is not present
  var memStore = Object.create(null);

  // =========================================================================
  // Locales & Copy
  // =========================================================================

  var COPY = {
    zh: {
      tabTitleToday: '今天的手账',
      tabTitlePlanned: '计划清单',
      tabTitleDone: '已完成手账',
      tabToday: '今天',
      tabPlanned: '计划',
      tabDone: '已完成',
      placeholderToday: '写下今天的小事...',
      placeholderPlanned: '写下接下来的计划...',
      companionFmt: '{name}陪你打卡',
      allDoneBanner: '✨ 今日手账全部打卡完成！',
      overdueFmt: '昨日还有 {n} 件未完成 · 可顺延到今天',
      carryOverBtn: '一键顺延到今天',
      streakFmt: '已连续打卡 {d} 天 · 累计 {t} 件',
      clearDone: '一键清理已完成',
      clearConfirm: '再点确认清空',
      donePill: '已完成',
      todayChip: '今天',
      tomorrowChip: '明天',
      pickDateChip: '选日期',
      groupOverdue: '更早逾期',
      groupTomorrow: '明天',
      groupUpcoming: '本周与后续',
      moveToTomorrow: '移到明天计划',
      moveToToday: '移到今天手账',
      editTask: '修改时间与内容',
      saveEdit: '保存',
      cancelEdit: '取消',
      clearTime: '清除提醒时间',
      clickEditTime: '点击修改时间与计划',
      savedEditToast: '✓ 已更新计划与时间',
      deleteTask: '删除这条手账',
      emptyTodayTitle: '今天的手账还空空的',
      emptyTodaySub: '在上方写下一件小事，盖上今天的猫爪章吧',
      emptyPlannedTitle: '还没有安排接下来的计划',
      emptyPlannedSub: '选好明天或未来日期，提前写下安心清单',
      emptyDoneTitle: '还没有盖过猫爪章哦',
      emptyDoneSub: '完成一条待办，就能收获一枚肉垫印章',
      weekdays: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
      calWeekdays: ['一', '二', '三', '四', '五', '六', '日'],
      calMonthFmt: '{y}年{m}月',
      calToggle: '📅 日历',
      calLegAll: '全清金爪',
      calLegPart: '部分打卡',
      calFilterFmt: '查看 {d}',
      calClear: '全部',
      repeatLabel: '🔁 周期',
      repeats: { none: '不重复', daily: '每天', weekdays: '工作日', weekly: '每周' },
      pinnedPill: '★ 置顶',
      pinTask: '置顶为今日最重要',
      unpinTask: '取消置顶',
      openJournalBtn: '打开手账',
      dockAllDone: '今日全清 ✨',
      treatAwardedFmt: '✨ 今日全清！掉落 1 根{flavor}猫条',
      feedTreatBtn: '去喂猫 🐟',
      treatFedToast: '🐟 已拿出{flavor}猫条，去喂桌面小猫吧！',
      treatDemoToast: '🐟 已领 1 根{flavor}猫条（进 KuroCat 客户端自动入袋喂猫）',
      treatFlavors: { chicken: '鸡肉', salmon: '三文鱼', lobster: '龙虾', tuna: '金枪鱼', shrimp: '鲜虾' },
      reminderHitFmt: '⏰ 到点提醒：{title}',
      exportTitle: '导出今日手账',
      copyPosterBtn: '📋 复制手账图',
      savePosterBtn: '💾 保存 PNG',
      exportMdBtn: '📝 导出 Markdown 日报',
      copiedPosterToast: '📋 已复制今日手账长图！',
      savedPosterToast: '💾 已保存今日手账图 PNG',
      exportedMdToast: '📝 已导出今日 Markdown 日报',
      typingStatFmt: '⌨️ 今日敲击 {n} 次',
      tags: {
        work: '工作',
        life: '生活',
        study: '学习',
        expect: '⭐ 期待',
        urgent: '🔥 紧急'
      },
      breedNames: {
        black: '小黑猫',
        orange: '大橘猫',
        white: '小白猫',
        calico: '三花猫',
        cow: '奶牛猫',
        siamese: '暹罗猫',
        ragdoll: '布偶猫',
        british: '英短蓝猫',
        tabby: '狸花猫',
        silver: '银渐层'
      }
    },
    en: {
      tabTitleToday: "Today's Journal",
      tabTitlePlanned: 'Planned Notes',
      tabTitleDone: 'Stamped & Done',
      tabToday: 'Today',
      tabPlanned: 'Planned',
      tabDone: 'Done',
      placeholderToday: "Jot down today's little task...",
      placeholderPlanned: 'Plan something for later...',
      companionFmt: '{name} is cheering you on',
      allDoneBanner: "✨ All of today's journal notes stamped!",
      overdueFmt: '{n} unfinished note(s) from earlier',
      carryOverBtn: 'Move to Today',
      streakFmt: '{d}-day streak · {t} stamped',
      clearDone: 'Clear completed',
      clearConfirm: 'Tap again to clear',
      donePill: 'Done',
      todayChip: 'Today',
      tomorrowChip: 'Tomorrow',
      pickDateChip: 'Date',
      groupOverdue: 'Overdue',
      groupTomorrow: 'Tomorrow',
      groupUpcoming: 'Upcoming',
      moveToTomorrow: 'Move to Tomorrow',
      moveToToday: 'Move to Today',
      editTask: 'Edit time & note',
      saveEdit: 'Save',
      cancelEdit: 'Cancel',
      clearTime: 'Clear reminder time',
      clickEditTime: 'Click to edit time & schedule',
      savedEditToast: '✓ Schedule updated',
      deleteTask: 'Delete note',
      emptyTodayTitle: 'Fresh dot-grid page for today',
      emptyTodaySub: 'Write a quick note above and earn a paw stamp',
      emptyPlannedTitle: 'No upcoming plans yet',
      emptyPlannedSub: 'Schedule notes for tomorrow or later this week',
      emptyDoneTitle: 'No paw stamps collected yet',
      emptyDoneSub: 'Tick off any sticky note to stamp it here',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      calWeekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
      calMonthFmt: '{m} {y}',
      calToggle: '📅 Cal',
      calLegAll: 'All-done gold',
      calLegPart: 'Stamped',
      calFilterFmt: 'Day {d}',
      calClear: 'All',
      repeatLabel: '🔁 Repeat',
      repeats: { none: 'Once', daily: 'Daily', weekdays: 'Weekdays', weekly: 'Weekly' },
      pinnedPill: '★ Top',
      pinTask: 'Pin to top',
      unpinTask: 'Unpin',
      openJournalBtn: 'Open',
      dockAllDone: 'All done ✨',
      treatAwardedFmt: '✨ All done! +1 {flavor} cat treat dropped',
      feedTreatBtn: 'Feed Cat 🐟',
      treatFedToast: '🐟 Feeding {flavor} treat to your desktop cat!',
      treatDemoToast: '🐟 +1 {flavor} treat earned (syncs to bag in KuroCat app)',
      treatFlavors: { chicken: 'Chicken', salmon: 'Salmon', lobster: 'Lobster', tuna: 'Tuna', shrimp: 'Shrimp' },
      reminderHitFmt: '⏰ Reminder: {title}',
      exportTitle: 'Export Daily Journal',
      copyPosterBtn: '📋 Copy Poster',
      savePosterBtn: '💾 Save PNG',
      exportMdBtn: '📝 Export Markdown Report',
      copiedPosterToast: '📋 Daily journal poster copied!',
      savedPosterToast: '💾 Daily journal PNG saved',
      exportedMdToast: '📝 Markdown daily report exported',
      typingStatFmt: '⌨️ {n} keys today',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      tags: {
        work: 'Work',
        life: 'Life',
        study: 'Study',
        expect: '⭐ Looking Forward',
        urgent: '🔥 Urgent'
      },
      breedNames: {
        black: 'KuroCat',
        orange: 'Ginger Cat',
        white: 'Snow Cat',
        calico: 'Calico Cat',
        cow: 'Tuxedo Cat',
        siamese: 'Siamese Cat',
        ragdoll: 'Ragdoll Cat',
        british: 'British Blue',
        tabby: 'Tabby Cat',
        silver: 'Silver Shaded'
      }
    }
  };

  var TAG_ORDER = ['work', 'life', 'study', 'expect', 'urgent'];
  var TAG_DEFAULT_WASHI = {
    work: 'matcha',
    life: 'apricot',
    study: 'sky',
    expect: 'sakura',
    urgent: 'sakura'
  };
  var TAG_DOT_COLOR = {
    work: '#87ab6c',
    life: '#e2ae5c',
    study: '#6ca4d2',
    expect: '#e58899',
    urgent: '#d96b59'
  };
  var WASHI_COLORS = ['matcha', 'apricot', 'sakura', 'sky'];
  var REPEAT_MODES = ['none', 'daily', 'weekdays', 'weekly'];
  var TREAT_FLAVORS = ['chicken', 'salmon', 'lobster'];

  // =========================================================================
  // Built-in Breed Palettes (Authentic KuroCat Plush Mascot Style · 10 Breeds)
  // =========================================================================

  var BREEDS = {
    black: {
      fur: '#16161a',
      sheen: '#2a2a33',
      earInner: '#25252e',
      eye: '#d9f026',
      pupil: '#0c0d10',
      whisker: '#8e919a',
      paw: '#18181b',
      pawSheen: '#2b2b33',
      stroke: '#101014',
      collar: '#df4538',
      bell: '#f5c53b',
      minimalFace: true,
      pattern: 'solid'
    },
    orange: {
      fur: '#e99d4f',
      sheen: '#f6bc76',
      furAccent: '#c47126',
      muzzle: '#fbe9cf',
      earInner: '#d88966',
      eye: '#e0b23c',
      pupil: '#19130d',
      whisker: '#8d6d4f',
      paw: '#e89b4e',
      pawSheen: '#f5be7c',
      stroke: '#cc823a',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'tabby'
    },
    white: {
      fur: '#faf7f1',
      sheen: '#ffffff',
      earInner: '#e9ccd1',
      eye: '#72bee8',
      pupil: '#152230',
      whisker: '#b6a99c',
      paw: '#f8f4ed',
      pawSheen: '#ffffff',
      stroke: '#d8cbb9',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'solid'
    },
    calico: {
      fur: '#faf5eb',
      sheen: '#ffffff',
      patchLeft: '#262426',
      patchRight: '#e79243',
      earInner: '#d7a9ad',
      eye: '#cfe042',
      pupil: '#171614',
      whisker: '#918275',
      paw: '#f8f3e8',
      pawSheen: '#ffffff',
      stroke: '#d2c2ae',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'calico'
    },
    cow: {
      fur: '#1b1b20',
      sheen: '#2e2e37',
      blaze: '#faf8f4',
      earInner: '#2e2e36',
      eye: '#e2d03a',
      pupil: '#0e0e12',
      whisker: '#878992',
      paw: '#faf8f4',
      pawSheen: '#ffffff',
      stroke: '#16161b',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'cow'
    },
    siamese: {
      fur: '#efe3d1',
      sheen: '#faf1e2',
      point: '#46342a',
      earInner: '#5e493e',
      eye: '#58b4f0',
      pupil: '#122233',
      whisker: '#8f7d6e',
      paw: '#48362c',
      pawSheen: '#634d40',
      stroke: '#c8b69f',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'siamese'
    },
    ragdoll: {
      fur: '#fbf8f2',
      sheen: '#ffffff',
      point: '#8a7667',
      earInner: '#c8a9ab',
      eye: '#66bdf2',
      pupil: '#132638',
      whisker: '#b1a396',
      paw: '#fbf8f2',
      pawSheen: '#ffffff',
      stroke: '#d6c8b8',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'ragdoll'
    },
    british: {
      fur: '#6f7b89',
      sheen: '#8894a3',
      earInner: '#5b6572',
      eye: '#e8a238',
      pupil: '#1c150f',
      whisker: '#9ba3ad',
      paw: '#6f7b89',
      pawSheen: '#8b97a6',
      stroke: '#596470',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'solid'
    },
    tabby: {
      fur: '#947d65',
      sheen: '#ad967d',
      furAccent: '#463729',
      muzzle: '#e6d8c5',
      earInner: '#786352',
      eye: '#b8d94c',
      pupil: '#181c12',
      whisker: '#7c6b5c',
      paw: '#947d65',
      pawSheen: '#b09a82',
      stroke: '#6f5c48',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'tabby'
    },
    silver: {
      fur: '#e4e8ee',
      sheen: '#f6f8fb',
      furAccent: '#909aa8',
      earInner: '#c2c7d0',
      eye: '#68c896',
      pupil: '#14261d',
      whisker: '#98a0ab',
      paw: '#e4e8ee',
      pawSheen: '#ffffff',
      stroke: '#b6beca',
      collar: '#df4538',
      bell: '#f5c53b',
      pattern: 'silver'
    }
  };

  // =========================================================================
  // App State
  // =========================================================================

  var state = {
    locale: 'zh',
    tab: 'today', // 'today' | 'planned' | 'done'
    muted: false,
    tasks: [],
    streakDays: 1,
    lastCompletedDay: '',
    totalCompletedEver: 2,
    draftTag: 'work',
    draftWashi: 'matcha',
    draftWashiLocked: false,
    draftDateMode: 'today', // 'today' | 'tomorrow' | 'custom'
    draftCustomDate: '',
    draftTime: '',
    draftRepeat: 'none', // 'none' | 'daily' | 'weekdays' | 'weekly'
    optionsOpen: false,
    confirmClearDone: false,
    editingId: null,
    editDraft: null,
    treatRewardedDays: {},
    dailyHistory: {},
    notifiedToday: {},
    calOpen: true,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    calFilterDay: '',
    exportOpen: false,
    exportPosterDataUrl: '',
    todayKeys: 0,
    dragTaskId: null,
    petMeta: {
      breed: 'black',
      name: '小黑猫',
      characterKind: 'builtin_cat',
      renderMode: '3d',
      avatarDataUrl: '',
      pawDataUrl: ''
    },
    resolvedPortraitUrl: '',
    resolvedPawUrl: '',
    portraitHeightPx: 94,
    portraitShiftXPx: 0,
    portraitShiftYPx: -18,
    pawSpanPx: 72,
    sampledPawPalette: null,
    peekerReady: false,
    portraitSource: 'svg', // 'avatar' | 'snapshot' | 'svg'
    peekerExpression: 'normal' // 'normal' | 'happy'
  };

  var confirmClearTimer = null;
  var peekerAnimTimer = null;
  var toastTimer = null;
  var reminderSyncTimer = null;
  var visualResolveGen = 0;
  var celebrateShownDay = '';
  var lastStampIndexPop = -1;

  function showToast(msg, durMs) {
    var el = document.getElementById('nb-toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.hidden = true;
    }, durMs || 2600);
  }

  function getIsoWeekday(dayKey) {
    var p = String(dayKey || '').split('-');
    var d = p.length === 3 ? new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])) : new Date();
    var wd = d.getDay();
    return wd === 0 ? 7 : wd; // 1=Mon .. 7=Sun (matches Rust skills.rs weekdays!)
  }

  function currentHHMM() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function revealPeekerLayers() {
    state.peekerReady = true;
    var hl = document.getElementById('peeker-head-layer');
    var pl = document.getElementById('peeker-paws-layer');
    if (hl) hl.classList.remove('is-loading');
    if (pl) pl.classList.remove('is-loading');
  }

  // =========================================================================
  // Date Helpers
  // =========================================================================

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toDayKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function getTodayDate() {
    return new Date();
  }

  function getTodayKey() {
    return toDayKey(getTodayDate());
  }

  function addDaysKey(baseKey, offsetDays) {
    var parts = baseKey.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + offsetDays);
    return toDayKey(d);
  }

  function formatHeaderDate(d) {
    var dict = t();
    var wd = dict.weekdays[d.getDay()] || '';
    if (state.locale === 'en') {
      return dict.months[d.getMonth()] + ' ' + d.getDate() + ' · ' + wd;
    }
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + wd;
  }

  function formatShortDate(dayKey) {
    if (!dayKey) return '';
    var today = getTodayKey();
    var tomorrow = addDaysKey(today, 1);
    if (dayKey === today) return t().todayChip;
    if (dayKey === tomorrow) return t().tomorrowChip;
    var parts = dayKey.split('-');
    if (parts.length !== 3) return dayKey;
    var m = Number(parts[1]);
    var day = Number(parts[2]);
    if (state.locale === 'en') {
      return t().months[m - 1] + ' ' + day;
    }
    return m + '月' + day + '日';
  }

  function t() {
    return state.locale === 'en' ? COPY.en : COPY.zh;
  }

  function fmt(str, map) {
    var out = String(str || '');
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        out = out.split('{' + k + '}').join(String(map[k]));
      }
    }
    return out;
  }

  // =========================================================================
  // Offline Synthesized Stationery WebAudio SFX
  // =========================================================================

  var Sfx = (function () {
    var actx = null;

    function ensure() {
      if (state.muted) return null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!actx) actx = new AC();
        if (actx.state === 'suspended' && actx.resume) {
          actx.resume().catch(function () {});
        }
        return actx;
      } catch (_e) {
        return null;
      }
    }

    function playStamp() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;

      // Soft tactile rubber-stamp thump on Hobonichi paper
      var len = Math.floor(ctx.sampleRate * 0.036);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;

      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);

      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      noise.connect(lp);
      lp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);

      // Cozy two-note kalimba chime
      var notes = [659.25, 880.0];
      for (var n = 0; n < notes.length; n++) {
        var start = now + 0.015 + n * 0.06;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[n], start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.11, start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.24);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.26);
      }
    }

    function playUncheck() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.09);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    function playAdd() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.065);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    function playTap() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(610, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.038);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    function playCelebrate() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
      for (var i = 0; i < chord.length; i++) {
        var st = now + i * 0.068;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chord[i], st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.11, st + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0008, st + 0.36);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(st);
        osc.stop(st + 0.38);
      }
    }

    function playPurrChime() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    return {
      stamp: playStamp,
      uncheck: playUncheck,
      add: playAdd,
      tap: playTap,
      celebrate: playCelebrate,
      purr: playPurrChime
    };
  })();

  // =========================================================================
  // Storage (Strictly KuroSkill.storage with in-memory fallback)
  // =========================================================================

  function storageGet(key) {
    if (SDK && SDK.storage && typeof SDK.storage.get === 'function') {
      return SDK.storage.get(key).catch(function () { return null; });
    }
    return Promise.resolve(Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null);
  }

  function storageSet(key, val) {
    memStore[key] = val;
    if (SDK && SDK.storage && typeof SDK.storage.set === 'function') {
      return SDK.storage.set(key, val).catch(function () {});
    }
    return Promise.resolve();
  }

  function saveState() {
    // Keep dailyHistory bounded to last 180 entries
    var hKeys = Object.keys(state.dailyHistory || {}).sort();
    var prunedHist = {};
    var startIdx = Math.max(0, hKeys.length - 180);
    for (var i = startIdx; i < hKeys.length; i++) {
      prunedHist[hKeys[i]] = state.dailyHistory[hKeys[i]];
    }
    var rKeys = Object.keys(state.treatRewardedDays || {}).sort();
    var prunedTreat = {};
    var rStart = Math.max(0, rKeys.length - 60);
    for (var j = rStart; j < rKeys.length; j++) {
      prunedTreat[rKeys[j]] = state.treatRewardedDays[rKeys[j]];
    }
    var payload = {
      v: 2,
      muted: state.muted,
      streakDays: state.streakDays,
      lastCompletedDay: state.lastCompletedDay,
      totalCompletedEver: state.totalCompletedEver,
      treatRewardedDays: prunedTreat,
      dailyHistory: prunedHist,
      tasks: state.tasks.slice(0, 220)
    };
    void storageSet(STORE_KEY, payload);
  }

  function createStarterTasks() {
    var today = getTodayKey();
    var tomorrow = addDaysKey(today, 1);
    var now = Date.now();
    var isoWd = getIsoWeekday(today);
    if (state.locale === 'en') {
      return [
        {
          id: 'seed-1',
          title: 'Organize weekly work checklist',
          tag: 'work',
          washi: 'matcha',
          dueDate: today,
          dueTime: '16:00',
          repeat: 'none',
          pinned: true,
          order: 1,
          done: false,
          completedDate: '',
          createdAt: now - 50000
        },
        {
          id: 'seed-2',
          title: 'Finish saved podcast episode',
          tag: 'life',
          washi: 'apricot',
          dueDate: today,
          dueTime: '',
          repeat: 'none',
          pinned: false,
          order: 2,
          done: false,
          completedDate: '',
          createdAt: now - 40000
        },
        {
          id: 'seed-3',
          title: 'Hotpot dinner with friends tonight',
          tag: 'expect',
          washi: 'sakura',
          dueDate: today,
          dueTime: '',
          repeat: 'none',
          pinned: false,
          order: 3,
          done: false,
          completedDate: '',
          createdAt: now - 30000
        },
        {
          id: 'seed-4',
          title: 'Drink 6 cups of warm water',
          tag: 'life',
          washi: 'sky',
          dueDate: today,
          dueTime: '',
          repeat: 'daily',
          seriesId: 'ser-water',
          repeatStreak: 3,
          repeatWeekday: isoWd,
          pinned: false,
          order: 4,
          done: true,
          completedDate: today,
          createdAt: now - 20000
        },
        {
          id: 'seed-5',
          title: 'Morning stretch for 10 mins',
          tag: 'life',
          washi: 'matcha',
          dueDate: today,
          dueTime: '',
          repeat: 'weekdays',
          seriesId: 'ser-stretch',
          repeatStreak: 2,
          repeatWeekday: isoWd,
          pinned: false,
          order: 5,
          done: true,
          completedDate: today,
          createdAt: now - 15000
        },
        {
          id: 'seed-6',
          title: 'Tidy up desktop folders',
          tag: 'work',
          washi: 'apricot',
          dueDate: tomorrow,
          dueTime: '10:30',
          repeat: 'none',
          pinned: false,
          order: 6,
          done: false,
          completedDate: '',
          createdAt: now - 10000
        }
      ];
    }

    return [
      {
        id: 'seed-1',
        title: '整理本周工作清单',
        tag: 'work',
        washi: 'matcha',
        dueDate: today,
        dueTime: '16:00',
        repeat: 'none',
        pinned: true,
        order: 1,
        done: false,
        completedDate: '',
        createdAt: now - 50000
      },
      {
        id: 'seed-2',
        title: '看完最近收藏的播客',
        tag: 'life',
        washi: 'apricot',
        dueDate: today,
        dueTime: '',
        repeat: 'none',
        pinned: false,
        order: 2,
        done: false,
        completedDate: '',
        createdAt: now - 40000
      },
      {
        id: 'seed-3',
        title: '今晚和朋友去吃火锅',
        tag: 'expect',
        washi: 'sakura',
        dueDate: today,
        dueTime: '',
        repeat: 'none',
        pinned: false,
        order: 3,
        done: false,
        completedDate: '',
        createdAt: now - 30000
      },
      {
        id: 'seed-4',
        title: '喝满 6 杯温水',
        tag: 'life',
        washi: 'sky',
        dueDate: today,
        dueTime: '',
        repeat: 'daily',
        seriesId: 'ser-water',
        repeatStreak: 3,
        repeatWeekday: isoWd,
        pinned: false,
        order: 4,
        done: true,
        completedDate: today,
        createdAt: now - 20000
      },
      {
        id: 'seed-5',
        title: '早起伸懒腰做 10 分钟拉伸',
        tag: 'life',
        washi: 'matcha',
        dueDate: today,
        dueTime: '',
        repeat: 'weekdays',
        seriesId: 'ser-stretch',
        repeatStreak: 2,
        repeatWeekday: isoWd,
        pinned: false,
        order: 5,
        done: true,
        completedDate: today,
        createdAt: now - 15000
      },
      {
        id: 'seed-6',
        title: '整理桌面文件夹与周报素材',
        tag: 'work',
        washi: 'apricot',
        dueDate: tomorrow,
        dueTime: '10:30',
        repeat: 'none',
        pinned: false,
        order: 6,
        done: false,
        completedDate: '',
        createdAt: now - 10000
      }
    ];
  }

  function seedStarterHistory() {
    var today = getTodayKey();
    var d1 = addDaysKey(today, -1);
    var d2 = addDaysKey(today, -2);
    var d3 = addDaysKey(today, -4);
    var hist = {};
    hist[d1] = { done: 4, total: 4, allDone: true };
    hist[d2] = { done: 3, total: 5, allDone: false };
    hist[d3] = { done: 5, total: 5, allDone: true };
    return hist;
  }

  // =========================================================================
  // Top Peeking Character Resolution & Rendering
  // Supports:
  //   1) Built-in cats (10 breeds bespoke SVG OR live avatarDataUrl)
  //   2) Skin Plaza custom cats (avatarDataUrl + real pawDataUrl / matched paws)
  //   3) Skin Plaza 3D / 2D open characters (avatarDataUrl die-cut peeking,
  //      NO synthetic cat ears, real pawDataUrl or clean perched silhouette)
  // =========================================================================

  function normalizeBreed(raw) {
    var key = String(raw || 'black').trim().toLowerCase();
    if (BREEDS[key]) return key;
    if (key.indexOf('orange') >= 0 || key.indexOf('ginger') >= 0) return 'orange';
    if (key.indexOf('white') >= 0) return 'white';
    if (key.indexOf('calico') >= 0) return 'calico';
    if (key.indexOf('cow') >= 0 || key.indexOf('tux') >= 0) return 'cow';
    if (key.indexOf('siam') >= 0) return 'siamese';
    if (key.indexOf('rag') >= 0) return 'ragdoll';
    if (key.indexOf('brit') >= 0 || key.indexOf('blue') >= 0) return 'british';
    if (key.indexOf('tabby') >= 0 || key.indexOf('lihua') >= 0) return 'tabby';
    if (key.indexOf('silver') >= 0 || key.indexOf('chinchilla') >= 0) return 'silver';
    return 'black';
  }

  function isValidImageDataUrl(url) {
    return typeof url === 'string' && url.indexOf('data:image/') === 0 && url.length > 32;
  }

  function isOpenNonCatKind(kind, breed) {
    var k = String(kind || '').toLowerCase();
    if (k === 'glb_3d' || k === 'procedural_3d' || k === 'sprite_2d') return true;
    var b = String(breed || '').toLowerCase();
    if (b === 'naiwa' || b === 'dafeiyu') return true;
    return false;
  }

  // Tightly trim transparent margins, lock horizontal FACE center (immune to tilted hats/crowns!),
  // preserve full crown/hat + red scarf/collar above the paper rim, and measure the exact body width
  // right at the paper rim so the two peeking paws hug the cat's shoulders symmetrically!
  function trimPortraitCanvas(rawDataUrl, openNonCat) {
    return new Promise(function (resolve) {
      var fallback = { url: '', heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: null };
      if (!isValidImageDataUrl(rawDataUrl)) {
        resolve(fallback);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var sw = img.naturalWidth || 0;
          var sh = img.naturalHeight || 0;
          if (sw < 16 || sh < 16) {
            resolve({ url: rawDataUrl, heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: null });
            return;
          }
          var scanScale = Math.min(1, 240 / Math.max(sw, sh));
          var cw = Math.max(24, Math.round(sw * scanScale));
          var ch = Math.max(24, Math.round(sh * scanScale));
          var c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          var ctx = c.getContext('2d');
          if (!ctx) {
            resolve({ url: rawDataUrl, heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: null });
            return;
          }
          ctx.drawImage(img, 0, 0, cw, ch);
          var data = ctx.getImageData(0, 0, cw, ch).data;

          var minX = cw;
          var maxX = -1;
          var minY = ch;
          var maxY = -1;
          var rowMinX = new Int32Array(ch);
          var rowMaxX = new Int32Array(ch);
          var rowWidths = new Int32Array(ch);
          for (var y = 0; y < ch; y++) {
            var row = y * cw * 4;
            var rMin = cw;
            var rMax = -1;
            for (var x = 0; x < cw; x++) {
              if (data[row + x * 4 + 3] > 20) {
                if (x < rMin) rMin = x;
                if (x > rMax) rMax = x;
              }
            }
            rowMinX[y] = rMin;
            rowMaxX[y] = rMax;
            if (rMax >= rMin) {
              rowWidths[y] = rMax - rMin + 1;
              if (rMin < minX) minX = rMin;
              if (rMax > maxX) maxX = rMax;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }

          if (maxX <= minX || maxY <= minY) {
            resolve({ url: rawDataUrl, heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: null });
            return;
          }

          var trimH = maxY - minY + 1;
          var trimW = maxX - minX + 1;

          // Measure true horizontal face center from the mid-cheek band (34%..74% down from top),
          // so asymmetrical tilted hats, bows, or crown gems never shift the face off-center!
          var faceBandStart = minY + Math.round(trimH * 0.34);
          var faceBandEnd = minY + Math.round(trimH * 0.74);
          var midSamples = [];
          for (var fy = faceBandStart; fy <= faceBandEnd; fy++) {
            if (rowWidths[fy] >= Math.max(6, trimW * 0.35)) {
              midSamples.push((rowMinX[fy] + rowMaxX[fy]) * 0.5);
            }
          }
          var boxMidX = (minX + maxX) * 0.5;
          var faceMidX = boxMidX;
          if (midSamples.length > 0) {
            midSamples.sort(function (a, b) { return a - b; });
            faceMidX = midSamples[Math.floor(midSamples.length * 0.5)];
          }

          // Tuck ONLY ~10% of the lower chest edge behind .notebook-card so crowns/hats stay unclipped
          // AND collars/red Christmas scarves sit proudly right on top of the paper rim!
          var tuckFrac = openNonCat ? 0.08 : 0.105;

          // Measure average body width right at the paper rim line so paws hug the shoulders naturally
          var rimY = Math.max(minY, Math.min(maxY, maxY - Math.round(trimH * tuckFrac)));
          var rimWSum = 0;
          var rimWCount = 0;
          var rimR = 0, rimG = 0, rimB = 0, rimPx = 0;
          for (var ry = Math.max(minY, rimY - 4); ry <= Math.min(maxY, rimY + 2); ry++) {
            if (rowWidths[ry] > 4) {
              rimWSum += rowWidths[ry];
              rimWCount++;
              var rowOff = ry * cw * 4;
              var spanStart = rowMinX[ry] + Math.round(rowWidths[ry] * 0.18);
              var spanEnd = rowMaxX[ry] - Math.round(rowWidths[ry] * 0.18);
              for (var rx = spanStart; rx <= spanEnd; rx += 2) {
                if (data[rowOff + rx * 4 + 3] > 200) {
                  rimR += data[rowOff + rx * 4];
                  rimG += data[rowOff + rx * 4 + 1];
                  rimB += data[rowOff + rx * 4 + 2];
                  rimPx++;
                }
              }
            }
          }
          var rimWidthScan = rimWCount > 0 ? (rimWSum / rimWCount) : (trimW * 0.78);
          var rimColor = rimPx > 8
            ? { r: Math.round(rimR / rimPx), g: Math.round(rimG / rimPx), b: Math.round(rimB / rimPx) }
            : null;

          // Crop tightly to opaque silhouette with tiny 2px clean anti-alias margin
          var inv = 1 / scanScale;
          var pad = 2;
          var sx = Math.max(0, Math.floor(minX * inv) - pad);
          var sy = Math.max(0, Math.floor(minY * inv) - pad);
          var ex = Math.min(sw, Math.ceil((maxX + 1) * inv) + pad);
          var ey = Math.min(sh, Math.ceil((maxY + 1) * inv) + pad);
          var cropW = Math.max(16, ex - sx);
          var cropH = Math.max(16, ey - sy);

          var outMax = 320;
          var outScale = Math.min(1, outMax / Math.max(cropW, cropH));
          var outW = Math.max(24, Math.round(cropW * outScale));
          var outH = Math.max(24, Math.round(cropH * outScale));
          var out = document.createElement('canvas');
          out.width = outW;
          out.height = outH;
          var octx = out.getContext('2d');
          if (!octx) {
            resolve({ url: rawDataUrl, heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: rimColor });
            return;
          }
          octx.imageSmoothingEnabled = true;
          octx.imageSmoothingQuality = 'high';
          octx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);

          // In 126px .peeker-head-layer (top: -96px), the card top rim is 30px up from bottom.
          // Keep visible head + crown/hat height <= 84px (leaves 12px clean breathing room at window top)
          // and tuck 10-14px behind the card so the bottom crop line is 100% hidden!
          var visibleTarget = openNonCat ? 82 : 83;
          var desiredH = Math.round(visibleTarget / Math.max(0.78, 1 - tuckFrac));
          var aspect = outW / Math.max(1, outH);
          var maxHByWidth = Math.round(126 / Math.max(0.55, aspect));
          var finalH = Math.max(82, Math.min(100, desiredH, maxHByWidth));
          var tuckPx = Math.max(10, Math.min(16, Math.round(finalH * tuckFrac)));
          if (finalH - tuckPx > 85) {
            tuckPx = finalH - 85;
          }
          var shiftY = Math.max(-24, Math.min(-8, tuckPx - 30));

          var renderedW = finalH * aspect;
          var shiftX = Math.max(-12, Math.min(12, Math.round(((boxMidX - faceMidX) / Math.max(1, trimW)) * renderedW)));
          var rimBodyPx = (rimWidthScan / Math.max(1, trimW)) * renderedW;
          var pawSpanPx = Math.max(56, Math.min(84, Math.round(rimBodyPx * 0.88)));

          resolve({
            url: out.toDataURL('image/png'),
            heightPx: finalH,
            shiftXPx: shiftX,
            shiftYPx: shiftY,
            pawSpanPx: pawSpanPx,
            rimColor: rimColor
          });
        } catch (_err) {
          resolve({ url: rawDataUrl, heightPx: 94, shiftXPx: 0, shiftYPx: -18, pawSpanPx: 72, rimColor: null });
        }
      };
      img.onerror = function () {
        resolve(fallback);
      };
      img.src = rawDataUrl;
    });
  }

  // Crop upper head/bust cleanly if falling back to a full-body captureSnapshot()
  function cropUpperBustFromSnapshot(rawDataUrl) {
    return new Promise(function (resolve) {
      if (!isValidImageDataUrl(rawDataUrl)) {
        resolve('');
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var sw = img.naturalWidth || 0;
          var sh = img.naturalHeight || 0;
          if (sw < 16 || sh < 16) {
            resolve(rawDataUrl);
            return;
          }
          if (sw <= 240 && sh <= 240 && Math.abs(sw - sh) <= 32) {
            resolve(rawDataUrl);
            return;
          }
          var scanScale = Math.min(1, 200 / Math.max(sw, sh));
          var cw = Math.max(24, Math.round(sw * scanScale));
          var ch = Math.max(24, Math.round(sh * scanScale));
          var c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          var ctx = c.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, cw, ch);
          var data = ctx.getImageData(0, 0, cw, ch).data;
          var minX = cw;
          var maxX = -1;
          var minY = ch;
          var maxY = -1;
          for (var y = 0; y < ch; y++) {
            var row = y * cw * 4;
            for (var x = 0; x < cw; x++) {
              if (data[row + x * 4 + 3] > 20) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX <= minX || maxY <= minY) {
            resolve(rawDataUrl);
            return;
          }
          var boxH = maxY - minY + 1;
          var headMaxY = Math.min(maxY, Math.round(minY + boxH * 0.56));
          var hMinX = cw;
          var hMaxX = -1;
          for (var hy = minY; hy <= headMaxY; hy++) {
            var hRow = hy * cw * 4;
            for (var hx = minX; hx <= maxX; hx++) {
              if (data[hRow + hx * 4 + 3] > 20) {
                if (hx < hMinX) hMinX = hx;
                if (hx > hMaxX) hMaxX = hx;
              }
            }
          }
          if (hMaxX <= hMinX) {
            hMinX = minX;
            hMaxX = maxX;
          }
          var inv = 1 / scanScale;
          var pad = Math.round(Math.max(hMaxX - hMinX, headMaxY - minY) * 0.08 * inv);
          var sx = Math.max(0, Math.floor(hMinX * inv) - pad);
          var sy = Math.max(0, Math.floor(minY * inv) - pad);
          var ex = Math.min(sw, Math.ceil((hMaxX + 1) * inv) + pad);
          var ey = Math.min(sh, Math.ceil((headMaxY + 1) * inv));
          var cropW = Math.max(16, ex - sx);
          var cropH = Math.max(16, ey - sy);

          var outSize = 220;
          var outScale = Math.min(outSize / cropW, outSize / cropH);
          var outW = Math.max(24, Math.round(cropW * outScale));
          var outH = Math.max(24, Math.round(cropH * outScale));
          var out = document.createElement('canvas');
          out.width = outW;
          out.height = outH;
          var octx = out.getContext('2d');
          if (!octx) {
            resolve(rawDataUrl);
            return;
          }
          octx.imageSmoothingEnabled = true;
          octx.imageSmoothingQuality = 'high';
          octx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);
          resolve(out.toDataURL('image/png'));
        } catch (_err) {
          resolve(rawDataUrl);
        }
      };
      img.onerror = function () {
        resolve('');
      };
      img.src = rawDataUrl;
    });
  }

  function applyPetMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    if (typeof meta.breed === 'string' && meta.breed.trim()) {
      state.petMeta.breed = meta.breed.trim();
    }
    if (typeof meta.name === 'string' && meta.name.trim()) {
      state.petMeta.name = meta.name.trim();
    } else {
      var nb = normalizeBreed(state.petMeta.breed);
      state.petMeta.name = t().breedNames[nb] || '小黑猫';
    }
    if (typeof meta.characterKind === 'string' && meta.characterKind.trim()) {
      state.petMeta.characterKind = meta.characterKind.trim();
    } else if (state.petMeta.breed === 'naiwa') {
      state.petMeta.characterKind = 'glb_3d';
    } else if (state.petMeta.breed === 'dafeiyu') {
      state.petMeta.characterKind = 'sprite_2d';
    } else if (!BREEDS[String(state.petMeta.breed || '').toLowerCase()]) {
      state.petMeta.characterKind = 'custom_cat';
    } else {
      state.petMeta.characterKind = 'builtin_cat';
    }
    if (typeof meta.renderMode === 'string') {
      state.petMeta.renderMode = meta.renderMode;
    }
    if (isValidImageDataUrl(meta.avatarDataUrl)) {
      state.petMeta.avatarDataUrl = meta.avatarDataUrl;
    } else if (meta.avatarDataUrl === '' || meta.avatarDataUrl === null) {
      state.petMeta.avatarDataUrl = '';
      if (state.portraitSource === 'avatar') {
        state.resolvedPortraitUrl = '';
        state.portraitSource = 'svg';
      }
    }
    if (isValidImageDataUrl(meta.pawDataUrl)) {
      if (meta.pawDataUrl !== state.petMeta.pawDataUrl) {
        state.sampledPawPalette = null;
      }
      state.petMeta.pawDataUrl = meta.pawDataUrl;
    } else if (meta.pawDataUrl === '' || meta.pawDataUrl === null) {
      state.petMeta.pawDataUrl = '';
      state.sampledPawPalette = null;
    }
  }

  function rgbToHex(r, g, b) {
    var clampByte = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    return (
      '#' +
      clampByte(r).toString(16).padStart(2, '0') +
      clampByte(g).toString(16).padStart(2, '0') +
      clampByte(b).toString(16).padStart(2, '0')
    );
  }

  function buildPawPaletteFromRgb(r, g, b) {
    var lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    var fill = rgbToHex(r, g, b);
    var sheen = lum < 0.25
      ? rgbToHex(r + 36, g + 38, b + 46)
      : rgbToHex(r + (255 - r) * 0.55, g + (255 - g) * 0.55, b + (255 - b) * 0.55);
    var stroke = lum < 0.22
      ? rgbToHex(Math.max(8, r * 0.65), Math.max(8, g * 0.65), Math.max(12, b * 0.68))
      : rgbToHex(r * 0.68, g * 0.65, b * 0.61);
    var toe = lum < 0.25
      ? 'rgba(170, 178, 198, 0.24)'
      : 'rgba(122, 98, 78, 0.26)';
    return { fill: fill, sheen: sheen, stroke: stroke, toe: toe };
  }

  // Sample the real paw-tip fur color from KuroCat's live pawDataUrl so our snug peeking paws
  // match every built-in breed AND every Skin Plaza custom cat 1:1 (zero floating black eggs!).
  function samplePawPaletteFromDataUrl(rawDataUrl) {
    return new Promise(function (resolve) {
      if (!isValidImageDataUrl(rawDataUrl)) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var sw = img.naturalWidth || 0;
          var sh = img.naturalHeight || 0;
          if (sw < 8 || sh < 8) {
            resolve(null);
            return;
          }
          var sc = Math.min(1, 96 / Math.max(sw, sh));
          var cw = Math.max(12, Math.round(sw * sc));
          var ch = Math.max(12, Math.round(sh * sc));
          var c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          var ctx = c.getContext('2d');
          if (!ctx) { resolve(null); return; }
          ctx.drawImage(img, 0, 0, cw, ch);
          var data = ctx.getImageData(0, 0, cw, ch).data;
          var minY = ch, maxY = -1;
          for (var y = 0; y < ch; y++) {
            var ro = y * cw * 4;
            for (var x = 0; x < cw; x++) {
              if (data[ro + x * 4 + 3] > 160) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxY <= minY) { resolve(null); return; }
          var spanY = maxY - minY + 1;
          var tipStart = minY + Math.round(spanY * 0.62);
          var tipEnd = maxY - Math.max(1, Math.round(spanY * 0.06));
          var samples = [];
          for (var sy = tipStart; sy <= tipEnd; sy++) {
            var rMin = cw, rMax = -1;
            var off = sy * cw * 4;
            for (var sx = 0; sx < cw; sx++) {
              if (data[off + sx * 4 + 3] > 210) {
                if (sx < rMin) rMin = sx;
                if (sx > rMax) rMax = sx;
              }
            }
            if (rMax - rMin < 4) continue;
            // Sample interior pixels only (skip 2px dark outline ring)
            for (var ix = rMin + 2; ix <= rMax - 2; ix++) {
              var idx = off + ix * 4;
              if (data[idx + 3] > 220) {
                var rr = data[idx], gg = data[idx + 1], bb = data[idx + 2];
                samples.push({ r: rr, g: gg, b: bb, lum: 0.2126 * rr + 0.7152 * gg + 0.0722 * bb });
              }
            }
          }
          if (samples.length < 6) { resolve(null); return; }
          samples.sort(function (a, b) { return a.lum - b.lum; });
          // Pick upper-mid quartile (avoids dark underside shadow while keeping true dark fur dark!)
          var qLo = Math.floor(samples.length * 0.45);
          var qHi = Math.max(qLo + 1, Math.floor(samples.length * 0.82));
          var sr = 0, sg = 0, sb = 0, cnt = 0;
          for (var k = qLo; k < qHi; k++) {
            sr += samples[k].r;
            sg += samples[k].g;
            sb += samples[k].b;
            cnt++;
          }
          resolve(buildPawPaletteFromRgb(sr / cnt, sg / cnt, sb / cnt));
        } catch (_e) {
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = rawDataUrl;
    });
  }

  function applyTrimmedPortrait(trimmed, sourceLabel) {
    if (!trimmed || !isValidImageDataUrl(trimmed.url)) return false;
    state.resolvedPortraitUrl = trimmed.url;
    state.portraitHeightPx = trimmed.heightPx || 94;
    state.portraitShiftXPx = trimmed.shiftXPx || 0;
    state.portraitShiftYPx = typeof trimmed.shiftYPx === 'number' ? trimmed.shiftYPx : -18;
    state.pawSpanPx = trimmed.pawSpanPx || 72;
    state.portraitSource = sourceLabel;
    if (!state.sampledPawPalette && state.petMeta.characterKind === 'custom_cat' && trimmed.rimColor) {
      state.sampledPawPalette = buildPawPaletteFromRgb(
        trimmed.rimColor.r,
        trimmed.rimColor.g,
        trimmed.rimColor.b
      );
    }
    renderPeeker();
    renderHeader();
    revealPeekerLayers();
    return true;
  }

  // Instant 1:1 live desktop pet sync (< 30 ms, ZERO 5s 3D re-bake, ZERO black-cat flash!):
  // 1) Immediately renders init.petMeta.avatarDataUrl from the live GPU scene (exact crowns, scarves, hats, skins!)
  // 2) Simultaneously upgrades in ~15 ms to crisp 360x360 `pose: 'head'` snapshot from the active desktop cat!
  // 3) Samples the real paw tip color from petMeta.pawDataUrl so paws hug the cat's shoulders seamlessly!
  function resolvePetVisuals(skipMetaFetch) {
    var myGen = ++visualResolveGen;
    var metaPromise = (!skipMetaFetch && SDK && SDK.pet && typeof SDK.pet.getMeta === 'function')
      ? SDK.pet.getMeta().then(function (meta) {
          if (myGen !== visualResolveGen) return;
          applyPetMeta(meta);
        }).catch(function () {})
      : Promise.resolve();

    return metaPromise.then(function () {
      if (myGen !== visualResolveGen) return;
      var openNonCat = isOpenNonCatKind(state.petMeta.characterKind, state.petMeta.breed);

      // Sample real paw color in parallel (fast, ~3ms)
      var pawColorPromise = !openNonCat && isValidImageDataUrl(state.petMeta.pawDataUrl)
        ? samplePawPaletteFromDataUrl(state.petMeta.pawDataUrl).then(function (pal) {
            if (myGen !== visualResolveGen) return;
            state.sampledPawPalette = pal;
            if (state.peekerReady) renderPeeker();
          })
        : Promise.resolve().then(function () {
            if (myGen === visualResolveGen) state.sampledPawPalette = null;
          });

      // Stage 1 (INSTANT): Paint live avatarDataUrl immediately if host already provided it on ready()
      var stage1Promise = isValidImageDataUrl(state.petMeta.avatarDataUrl)
        ? trimPortraitCanvas(state.petMeta.avatarDataUrl, openNonCat).then(function (trimmed) {
            if (myGen !== visualResolveGen) return false;
            return applyTrimmedPortrait(trimmed, 'avatar');
          })
        : Promise.resolve(false);

      // Stage 2 (CRISP HD ~15ms): Request live 360x360 front-facing head snapshot (includes crowns, scarves, hats, 2D/3D!)
      var snapFn = null;
      if (SDK && SDK.pet) {
        if (typeof SDK.pet.captureSnapshot === 'function') snapFn = SDK.pet.captureSnapshot;
        else if (typeof SDK.pet.getSnapshot === 'function') snapFn = SDK.pet.getSnapshot;
      }

      var stage2Promise = snapFn
        ? snapFn({ pose: 'head', width: 360, height: 360 })
            .then(function (snap) {
              if (myGen !== visualResolveGen) return false;
              var rawUrl = snap && typeof snap.dataUrl === 'string' ? snap.dataUrl : '';
              if (isValidImageDataUrl(rawUrl)) {
                return trimPortraitCanvas(rawUrl, openNonCat).then(function (trimmed) {
                  if (myGen !== visualResolveGen) return false;
                  return applyTrimmedPortrait(trimmed, 'snapshot');
                });
              }
              return false;
            })
            .catch(function () { return false; })
        : Promise.resolve(false);

      return Promise.all([stage1Promise, stage2Promise, pawColorPromise]).then(function (res) {
        if (myGen !== visualResolveGen) return;
        if (res[0] || res[1]) return;

        // Stage 3 (legacy fallback if pose='head' wasn't supported and no avatarDataUrl): capture 'current'
        if (snapFn) {
          return snapFn({ pose: 'current', width: 360, height: 360 })
            .then(function (snap) {
              if (myGen !== visualResolveGen) return;
              var rawUrl = snap && typeof snap.dataUrl === 'string' ? snap.dataUrl : '';
              if (isValidImageDataUrl(rawUrl)) {
                return cropUpperBustFromSnapshot(rawUrl).then(function (cropped) {
                  if (myGen !== visualResolveGen || !isValidImageDataUrl(cropped)) return;
                  return trimPortraitCanvas(cropped, openNonCat).then(function (trimmed) {
                    if (myGen !== visualResolveGen) return;
                    if (applyTrimmedPortrait(trimmed, 'snapshot')) return;
                    state.resolvedPortraitUrl = '';
                    state.portraitSource = 'svg';
                    renderPeeker();
                    renderHeader();
                    revealPeekerLayers();
                  });
                });
              }
            })
            .catch(function () {})
            .then(function () {
              if (myGen !== visualResolveGen || state.peekerReady) return;
              state.resolvedPortraitUrl = '';
              state.portraitSource = 'svg';
              renderPeeker();
              renderHeader();
              revealPeekerLayers();
            });
        }

        // Standalone browser preview fallback (no KuroCat host)
        state.resolvedPortraitUrl = '';
        state.portraitSource = 'svg';
        renderPeeker();
        renderHeader();
        revealPeekerLayers();
      });
    });
  }

  // Authentic KuroCat plush mascot SVG fallback (matches real KuroCat 3D silhouette:
  // plush matte head, charcoal inner ears, huge tilted chartreuse oval eyes + vertical oval pupils,
  // fine whiskers, iconic red collar + gold bell, NO cartoon pink nose / :3 mouth!)
  function buildBuiltinPeekerSvg(breedId, isHappy) {
    var key = normalizeBreed(breedId);
    var b = BREEDS[key] || BREEDS.black;

    var furMarkings = '';
    if (b.pattern === 'tabby') {
      furMarkings =
        '<path d="M44 26 Q49 32 54 27 Q59 32 64 26" fill="none" stroke="' + b.furAccent + '" stroke-width="2.4" stroke-linecap="round" opacity="0.82"/>' +
        '<path d="M54 24 L54 31" stroke="' + b.furAccent + '" stroke-width="2.1" stroke-linecap="round" opacity="0.78"/>' +
        '<ellipse cx="54" cy="54" rx="14" ry="8" fill="' + b.muzzle + '" opacity="0.86"/>';
    } else if (b.pattern === 'calico') {
      furMarkings =
        '<path d="M23 40 Q24 20 47 21 Q43 36 31 44 Z" fill="' + b.patchLeft + '"/>' +
        '<path d="M85 40 Q84 20 61 21 Q65 36 77 44 Z" fill="' + b.patchRight + '"/>';
    } else if (b.pattern === 'cow') {
      furMarkings =
        '<path d="M54 32 L34 64 L74 64 Z" fill="' + b.blaze + '"/>' +
        '<ellipse cx="54" cy="58" rx="19" ry="10" fill="' + b.blaze + '"/>';
    } else if (b.pattern === 'siamese') {
      furMarkings =
        '<ellipse cx="54" cy="46" rx="22" ry="14.5" fill="' + b.point + '" opacity="0.9"/>';
    } else if (b.pattern === 'ragdoll') {
      furMarkings =
        '<path d="M25 42 Q26 22 49 23 Q45 38 35 48 Z" fill="' + b.point + '" opacity="0.8"/>' +
        '<path d="M83 42 Q82 22 59 23 Q63 38 73 48 Z" fill="' + b.point + '" opacity="0.8"/>';
    } else if (b.pattern === 'silver') {
      furMarkings =
        '<path d="M46 25 Q54 30 62 25" fill="none" stroke="' + b.furAccent + '" stroke-width="1.9" stroke-linecap="round" opacity="0.52"/>';
    }

    var leftEarFill = b.pattern === 'calico' ? b.patchLeft : (b.pattern === 'siamese' || b.pattern === 'ragdoll' ? b.point : b.fur);
    var rightEarFill = b.pattern === 'calico' ? b.patchRight : (b.pattern === 'siamese' || b.pattern === 'ragdoll' ? b.point : b.fur);

    var eyesMarkup = '';
    if (isHappy) {
      var arcColor = (key === 'black' || key === 'cow') ? '#d9f026' : '#3e2d22';
      eyesMarkup =
        '<path d="M32 45 Q40 36 48 45" fill="none" stroke="' + arcColor + '" stroke-width="3.6" stroke-linecap="round"/>' +
        '<path d="M60 45 Q68 36 76 45" fill="none" stroke="' + arcColor + '" stroke-width="3.6" stroke-linecap="round"/>';
    } else {
      eyesMarkup =
        '<g transform="translate(39.5, 44.5) rotate(-9)">' +
          '<ellipse cx="0" cy="0" rx="10.2" ry="8.4" fill="' + b.eye + '"/>' +
          '<ellipse cx="1.2" cy="0.3" rx="4.4" ry="6.5" fill="' + b.pupil + '"/>' +
        '</g>' +
        '<g transform="translate(68.5, 44.5) rotate(9)">' +
          '<ellipse cx="0" cy="0" rx="10.2" ry="8.4" fill="' + b.eye + '"/>' +
          '<ellipse cx="-1.2" cy="0.3" rx="4.4" ry="6.5" fill="' + b.pupil + '"/>' +
        '</g>';
    }

    var collarMarkup =
      '<path d="M23.5 60.5 Q54 71.5 84.5 60.5" fill="none" stroke="' + (b.collar || '#df4538') + '" stroke-width="4.4" stroke-linecap="round"/>' +
      '<ellipse cx="54" cy="69.5" rx="7.2" ry="4.4" fill="#dce3eb" stroke="#9aa5b4" stroke-width="0.9"/>' +
      '<circle cx="65.2" cy="67.5" r="3.4" fill="' + (b.bell || '#f5c53b') + '" stroke="#c7911c" stroke-width="0.75"/>' +
      '<circle cx="64.1" cy="66.4" r="0.95" fill="#fff6c7" opacity="0.85"/>';

    return (
      '<svg class="peeker-svg" viewBox="0 0 108 76" aria-hidden="true">' +
        '<!-- Plush rounded-triangular KuroCat ears (dark charcoal inner shade, NO pink triangles) -->' +
        '<path d="M23 36 Q21 12 28 8 Q34 6 47 22 Z" fill="' + leftEarFill + '" stroke="' + b.stroke + '" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M85 36 Q87 12 80 8 Q74 6 61 22 Z" fill="' + rightEarFill + '" stroke="' + b.stroke + '" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M27.5 31 Q26.5 16.5 30.5 14 Q34 13.5 42 23.5 Z" fill="' + b.earInner + '"/>' +
        '<path d="M80.5 31 Q81.5 16.5 77.5 14 Q74 13.5 66 23.5 Z" fill="' + b.earInner + '"/>' +
        '<!-- Chubby sleek plush head -->' +
        '<path d="M19 67 C17.5 38 28 19.5 54 19.5 C80 19.5 90.5 38 89 67 Z" fill="' + b.fur + '" stroke="' + b.stroke + '" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<!-- Subtle velvet plush sheen highlight on crown -->' +
        '<ellipse cx="48" cy="28" rx="20" ry="7.5" fill="' + (b.sheen || '#2a2a33') + '" opacity="0.34"/>' +
        furMarkings +
        eyesMarkup +
        '<!-- Delicate fine KuroCat whiskers -->' +
        '<path d="M25 53 L10 51.5 M24.5 56.5 L9.5 56.5 M25.5 60 L11.5 61.5" stroke="' + b.whisker + '" stroke-width="1.15" stroke-linecap="round" opacity="0.88"/>' +
        '<path d="M83 53 L98 51.5 M83.5 56.5 L98.5 56.5 M82.5 60 L96.5 61.5" stroke="' + b.whisker + '" stroke-width="1.15" stroke-linecap="round" opacity="0.88"/>' +
        collarMarkup +
      '</svg>'
    );
  }

  function getActivePawPalette() {
    if (state.sampledPawPalette) return state.sampledPawPalette;
    var bKey = normalizeBreed(state.petMeta.breed);
    var bPal = BREEDS[bKey] || BREEDS.black;
    var isCustomNoSample = state.petMeta.characterKind === 'custom_cat' && isValidImageDataUrl(state.resolvedPortraitUrl);
    if (isCustomNoSample) {
      return { fill: '#f8f2e8', sheen: '#ffffff', stroke: '#b8a692', toe: 'rgba(128, 104, 84, 0.25)' };
    }
    var isDark = bKey === 'black' || bKey === 'siamese';
    return {
      fill: bPal.paw,
      sheen: bPal.pawSheen || '#ffffff',
      stroke: bPal.stroke,
      toe: isDark ? 'rgba(170, 178, 198, 0.22)' : 'rgba(120, 96, 76, 0.26)'
    };
  }

  function buildSvgPaw(pal, sideClass) {
    return (
      '<svg class="peeker-paw-svg ' + sideClass + '" viewBox="0 0 30 18" aria-hidden="true">' +
        '<path d="M4.2 10.6 C4.2 5.4 8.8 2.4 15 2.4 C21.2 2.4 25.8 5.4 25.8 10.6 C25.8 14.3 21.8 16.2 15 16.2 C8.2 16.2 4.2 14.3 4.2 10.6 Z" fill="' + pal.fill + '" stroke="' + pal.stroke + '" stroke-width="1.25" stroke-linejoin="round"/>' +
        '<ellipse cx="13.8" cy="6.6" rx="6.6" ry="2.2" fill="' + pal.sheen + '" opacity="0.46"/>' +
        '<path d="M11.6 15.2 L12.0 11.7 M18.4 15.2 L18.0 11.7" stroke="' + pal.toe + '" stroke-width="1.2" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function renderPeeker() {
    var figEl = document.getElementById('peeker-figure');
    var pawsEl = document.getElementById('peeker-paws');
    if (!figEl || !pawsEl) return;

    var kind = state.petMeta.characterKind || 'builtin_cat';
    var openNonCat = isOpenNonCatKind(kind, state.petMeta.breed);
    var hasLiveImg = isValidImageDataUrl(state.resolvedPortraitUrl);

    if (hasLiveImg) {
      var existingImg = figEl.querySelector('.peeker-photo-img');
      if (existingImg) {
        existingImg.alt = state.petMeta.name || 'KuroCat';
        existingImg.style.setProperty('--peeker-h', (state.portraitHeightPx || 94) + 'px');
        existingImg.style.setProperty('--peeker-shift-x', (state.portraitShiftXPx || 0) + 'px');
        existingImg.style.setProperty('--peeker-shift-y', (state.portraitShiftYPx || -18) + 'px');
        if (existingImg.src !== state.resolvedPortraitUrl) {
          existingImg.src = state.resolvedPortraitUrl;
        }
      } else {
        figEl.innerHTML = '';
        var clip = document.createElement('div');
        clip.className = 'peeker-photo-clip';
        var img = document.createElement('img');
        img.className = 'peeker-photo-img' + (openNonCat ? ' is-custom-3d' : '');
        img.alt = state.petMeta.name || 'KuroCat';
        img.draggable = false;
        img.style.setProperty('--peeker-h', (state.portraitHeightPx || 94) + 'px');
        img.style.setProperty('--peeker-shift-x', (state.portraitShiftXPx || 0) + 'px');
        img.style.setProperty('--peeker-shift-y', (state.portraitShiftYPx || -18) + 'px');
        img.src = state.resolvedPortraitUrl;
        clip.appendChild(img);
        figEl.appendChild(clip);
      }
    } else {
      figEl.innerHTML = buildBuiltinPeekerSvg(state.petMeta.breed, state.peekerExpression === 'happy');
    }

    // Symmetrical plush peeking paws hugging the exact shoulder width of the active cat!
    pawsEl.className = 'peeker-paws';
    pawsEl.style.setProperty('--paw-span', (state.pawSpanPx || 72) + 'px');

    if (!openNonCat) {
      var pawPal = getActivePawPalette();
      pawsEl.innerHTML = buildSvgPaw(pawPal, 'is-left') + buildSvgPaw(pawPal, 'is-right');
    } else {
      // Non-cat 3D/2D characters (DaFeiYu, Naiwa, anime GLB, mecha) perch cleanly with soft rim shadow, NO fake cat paws
      pawsEl.classList.add('is-perched');
      pawsEl.innerHTML = '<div class="peeker-perch-rim"></div>';
    }
  }

  // Lightweight damped 2.5D cursor-tracking tilt (0% CPU when mouse settles, zero WebGL overhead!)
  function initPeekerTilt() {
    var tiltEl = document.getElementById('peeker-tilt');
    if (!tiltEl) return;
    var tx = 0, ty = 0, cx = 0, cy = 0;
    var rafId = 0;
    var lastTs = 0;

    function step(ts) {
      var dt = lastTs ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;
      lastTs = ts;
      var k = 1 - Math.exp(-dt * 9.5);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      var rot = (cx * 3.1).toFixed(2);
      var dx = (cx * 2.4).toFixed(2);
      var dy = (cy * 1.2).toFixed(2);
      tiltEl.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + rot + 'deg)';
      if (Math.abs(tx - cx) > 0.004 || Math.abs(ty - cy) > 0.004) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    }

    function wake() {
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    window.addEventListener('pointermove', function (ev) {
      tx = Math.max(-1, Math.min(1, (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1));
      ty = Math.max(-1, Math.min(1, (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1));
      wake();
    });

    window.addEventListener('pointerleave', function () {
      tx = 0;
      ty = 0;
      wake();
    });
  }

  function triggerPeekerMotion(mode) {
    var shell = document.getElementById('notebook-shell');
    if (!shell) return;
    shell.classList.remove('is-happy', 'is-cheer');
    void shell.offsetWidth;
    shell.classList.add(mode === 'cheer' ? 'is-cheer' : 'is-happy');

    if (state.portraitSource === 'svg') {
      state.peekerExpression = 'happy';
      renderPeeker();
    }

    spawnPeekerParticles(mode === 'cheer' ? ['🐾', '✨', '💛'] : ['💛', '✨']);

    if (peekerAnimTimer) window.clearTimeout(peekerAnimTimer);
    peekerAnimTimer = window.setTimeout(function () {
      shell.classList.remove('is-happy', 'is-cheer');
      if (state.peekerExpression !== 'normal') {
        state.peekerExpression = 'normal';
        if (state.portraitSource === 'svg') renderPeeker();
      }
    }, 950);
  }

  function spawnPeekerParticles(glyphs) {
    var host = document.getElementById('peeker-particles');
    if (!host) return;
    for (var i = 0; i < glyphs.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'peeker-spark';
      sp.textContent = glyphs[i];
      var leftPct = 28 + i * 22 + (Math.random() * 8 - 4);
      var dx = (i - (glyphs.length - 1) / 2) * 18;
      sp.style.left = leftPct + '%';
      sp.style.top = '16px';
      sp.style.setProperty('--dx', (dx - 50) + '%');
      sp.style.animationDelay = (i * 0.08) + 's';
      host.appendChild(sp);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1050);
      })(sp);
    }
  }

  function spawnPaperConfetti() {
    var layer = document.getElementById('confetti-layer');
    if (!layer) return;
    var palette = ['#c1daac', '#f3d29c', '#f5bcc5', '#b2d0ea', '#d6a468', '#e99f8c'];
    for (var i = 0; i < 26; i++) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = (6 + Math.random() * 88) + '%';
      piece.style.background = palette[i % palette.length];
      piece.style.setProperty('--tx', Math.round((Math.random() - 0.5) * 86) + 'px');
      piece.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 520) + 'deg');
      piece.style.setProperty('--dur', (1.05 + Math.random() * 0.65).toFixed(2) + 's');
      piece.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
      layer.appendChild(piece);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 2000);
      })(piece);
    }
  }

  function notifyPetReact(action, durationMs) {
    if (!SDK || !SDK.pet || typeof SDK.pet.react !== 'function') return;
    try {
      void SDK.pet.react(action, { durationMs: durationMs || 1800 }).catch(function () {});
    } catch (_e) {
      // ignore if throttled or unavailable
    }
  }

  function syncDockBadge(doneCount, totalCount) {
    if (!SDK || !SDK.dock || typeof SDK.dock.set !== 'function') return;
    try {
      var dict = t();
      var todayItems = getTodayTasks();
      var nextPending = null;
      for (var i = 0; i < todayItems.length; i++) {
        if (!todayItems[i].done) {
          nextPending = todayItems[i];
          break;
        }
      }
      var allDone = totalCount > 0 && doneCount >= totalCount;
      var prog = totalCount > 0 ? Math.min(1, doneCount / totalCount) : 0;
      var badgeStr = allDone
        ? dict.dockAllDone
        : nextPending
          ? nextPending.title.slice(0, 12)
          : dict.tabTitleToday;
      var tip = nextPending
        ? (nextPending.dueTime ? '⏰ ' + nextPending.dueTime + ' · ' : '🐾 ') + nextPending.title
        : dict.allDoneBanner;
      void SDK.dock.set({
        value: doneCount + '/' + totalCount,
        badge: badgeStr,
        tooltip: tip,
        accent: allDone ? 'lime' : 'amber',
        progress: prog
      }).catch(function () {});
    } catch (_e) {
      // ignore
    }
  }

  function sanitizeRuleKey(raw) {
    return String(raw || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 36);
  }

  function scheduleReminderSync() {
    if (reminderSyncTimer) window.clearTimeout(reminderSyncTimer);
    reminderSyncTimer = window.setTimeout(syncHostReminders, 140);
  }

  function syncHostReminders() {
    if (!SDK || !SDK.reminder || typeof SDK.reminder.set !== 'function') return;
    var dict = t();
    var today = getTodayKey();
    var todayIso = getIsoWeekday(today);
    var keepIds = Object.create(null);
    var rules = [];

    var timedItems = [];
    for (var i = 0; i < state.tasks.length; i++) {
      var item = state.tasks[i];
      if (!item || item.done || !item.dueTime || !/^\d{2}:\d{2}$/.test(item.dueTime)) continue;
      var rep = item.repeat || 'none';
      // Only register today's timed tasks OR recurring timed tasks
      if (rep === 'none' && item.dueDate !== today) continue;
      timedItems.push(item);
    }
    timedItems.sort(function (a, b) {
      return a.dueTime < b.dueTime ? -1 : (a.dueTime > b.dueTime ? 1 : 0);
    });

    for (var ti = 0; ti < timedItems.length; ti++) {
      var it = timedItems[ti];
      var repMode = it.repeat || 'none';
      var ruleId = 'todo-' + sanitizeRuleKey(it.id);
      if (!ruleId || keepIds[ruleId]) continue;
      keepIds[ruleId] = true;

      var weekdays = [];
      if (repMode === 'weekdays') weekdays = [1, 2, 3, 4, 5];
      else if (repMode === 'weekly') weekdays = [it.repeatWeekday || getIsoWeekday(it.dueDate || today)];
      else if (repMode === 'none') weekdays = [todayIso];

      rules.push({
        id: ruleId,
        kind: 'daily',
        enabled: true,
        time: it.dueTime,
        weekdays: weekdays,
        title: '⏰ ' + it.title,
        sub: it.dueTime + ' · ' + dict.tabTitleToday,
        icon: '🐾',
        accent: 'amber',
        actionLabel: dict.openJournalBtn,
        ttlMs: 18000,
        reaction: 'wave',
        sfx: 'notice'
      });
      if (rules.length >= 8) break;
    }

    for (var r = 0; r < rules.length; r++) {
      try {
        void SDK.reminder.set(rules[r]).catch(function () {});
      } catch (_e) {
        // ignore
      }
    }

    if (typeof SDK.reminder.list === 'function' && typeof SDK.reminder.remove === 'function') {
      try {
        SDK.reminder.list()
          .then(function (rows) {
            if (!Array.isArray(rows)) return;
            for (var k = 0; k < rows.length; k++) {
              var rid = rows[k] && rows[k].id;
              if (rid && rid.indexOf('todo-') === 0 && !keepIds[rid]) {
                void SDK.reminder.remove(rid).catch(function () {});
              }
            }
          })
          .catch(function () {});
      } catch (_e2) {
        // ignore
      }
    }
  }

  function checkDueRemindersInWindow() {
    var today = getTodayKey();
    var hhmm = currentHHMM();
    var dict = t();
    var todayItems = getTodayTasks();
    for (var i = 0; i < todayItems.length; i++) {
      var item = todayItems[i];
      if (item.done || item.dueTime !== hhmm) continue;
      var dedupKey = today + '|' + item.id + '|' + hhmm;
      if (state.notifiedToday[dedupKey]) continue;
      state.notifiedToday[dedupKey] = true;
      Sfx.add();
      triggerPeekerMotion('happy');
      notifyPetReact('wave', 2200);
      showToast(fmt(dict.reminderHitFmt, { title: item.title }), 4200);
      if (SDK && SDK.bubble && typeof SDK.bubble.show === 'function') {
        try {
          void SDK.bubble.show({
            title: '⏰ ' + item.title,
            sub: hhmm + ' · ' + dict.tabTitleToday,
            icon: '🐾',
            accent: 'amber',
            actionLabel: dict.openJournalBtn,
            ttlMs: 16000
          }).catch(function () {});
        } catch (_e) {
          // ignore
        }
      }
    }
  }

  function doesRepeatMatchDate(repeat, weekday, dayKey) {
    if (repeat === 'daily') return true;
    var iso = getIsoWeekday(dayKey);
    if (repeat === 'weekdays') return iso >= 1 && iso <= 5;
    if (repeat === 'weekly') return iso === (weekday || 1);
    return false;
  }

  function ensureRecurringForToday() {
    var today = getTodayKey();
    var bySeries = Object.create(null);
    var hasTodaySeries = Object.create(null);

    for (var i = 0; i < state.tasks.length; i++) {
      var item = state.tasks[i];
      if (!item || !item.repeat || item.repeat === 'none') continue;
      var sid = item.seriesId || ('ser-' + item.id);
      item.seriesId = sid;
      if (item.dueDate === today) {
        hasTodaySeries[sid] = true;
      }
      if (!bySeries[sid] || (item.dueDate || '') > (bySeries[sid].dueDate || '')) {
        bySeries[sid] = item;
      }
    }

    var spawned = false;
    var minOrder = 1;
    for (var m = 0; m < state.tasks.length; m++) {
      if (typeof state.tasks[m].order === 'number' && state.tasks[m].order < minOrder) {
        minOrder = state.tasks[m].order;
      }
    }

    for (var sidKey in bySeries) {
      if (!Object.prototype.hasOwnProperty.call(bySeries, sidKey)) continue;
      if (hasTodaySeries[sidKey]) continue;
      var tpl = bySeries[sidKey];
      var wd = tpl.repeatWeekday || getIsoWeekday(tpl.dueDate || today);
      if (!doesRepeatMatchDate(tpl.repeat, wd, today)) continue;

      var prevDoneStreak = tpl.done ? Math.max(1, tpl.repeatStreak || 1) : 0;
      minOrder -= 1;
      state.tasks.unshift({
        id: 'rec-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
        title: tpl.title,
        tag: tpl.tag || 'life',
        washi: tpl.washi || 'matcha',
        dueDate: today,
        dueTime: tpl.dueTime || '',
        repeat: tpl.repeat,
        seriesId: sidKey,
        repeatStreak: prevDoneStreak,
        repeatWeekday: wd,
        pinned: Boolean(tpl.pinned),
        order: minOrder,
        done: false,
        completedDate: '',
        createdAt: Date.now()
      });
      spawned = true;
    }

    if (spawned) {
      saveState();
      scheduleReminderSync();
    }
    return spawned;
  }

  function recordTodayHistory() {
    var today = getTodayKey();
    var todayItems = getTodayTasks();
    var total = todayItems.length;
    var done = 0;
    for (var i = 0; i < todayItems.length; i++) {
      if (todayItems[i].done) done++;
    }
    if (total > 0) {
      state.dailyHistory[today] = {
        done: done,
        total: total,
        allDone: done === total
      };
    }
    // Also backfill completed dates from older completed tasks if missing
    for (var j = 0; j < state.tasks.length; j++) {
      var tk = state.tasks[j];
      if (tk.done && tk.completedDate && !state.dailyHistory[tk.completedDate]) {
        state.dailyHistory[tk.completedDate] = { done: 1, total: 1, allDone: true };
      }
    }
  }

  function maybeAwardDailyTreat() {
    var today = getTodayKey();
    if (state.treatRewardedDays[today]) return;
    var flavor = TREAT_FLAVORS[Math.floor(Math.random() * TREAT_FLAVORS.length)];
    state.treatRewardedDays[today] = { flavor: flavor, awardedAt: Date.now() };
    var dict = t();
    var flvLabel = (dict.treatFlavors && dict.treatFlavors[flavor]) || flavor;

    if (SDK && SDK.treat && typeof SDK.treat.add === 'function') {
      try {
        void SDK.treat.add({ flavor: flavor, count: 1 }).catch(function () {});
      } catch (_e) {
        // ignore
      }
      showToast(fmt(dict.treatAwardedFmt, { flavor: flvLabel }), 3600);
    } else {
      showToast(fmt(dict.treatDemoToast, { flavor: flvLabel }), 3600);
    }
  }

  function feedTodayRewardTreat() {
    var today = getTodayKey();
    var info = state.treatRewardedDays[today];
    var flavor = (info && info.flavor) || 'salmon';
    var dict = t();
    var flvLabel = (dict.treatFlavors && dict.treatFlavors[flavor]) || flavor;
    Sfx.purr();
    triggerPeekerMotion('cheer');
    if (SDK && SDK.treat && typeof SDK.treat.startFeeding === 'function') {
      try {
        void SDK.treat.startFeeding(flavor).catch(function () {});
      } catch (_e) {
        // ignore
      }
      showToast(fmt(dict.treatFedToast, { flavor: flvLabel }), 2800);
    } else {
      showToast(fmt(dict.treatDemoToast, { flavor: flvLabel }), 3000);
    }
  }

  // =========================================================================
  // Task Queries & Mutations
  // =========================================================================

  function getTodayTasks() {
    var today = getTodayKey();
    var list = state.tasks.filter(function (item) {
      return item.dueDate === today || (item.done && item.completedDate === today);
    });
    list.sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (!a.done && Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      var oa = typeof a.order === 'number' ? a.order : a.createdAt;
      var ob = typeof b.order === 'number' ? b.order : b.createdAt;
      if (oa !== ob) return oa - ob;
      return a.createdAt - b.createdAt;
    });
    return list;
  }

  function togglePinTask(taskId) {
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].id === taskId) {
        state.tasks[i].pinned = !state.tasks[i].pinned;
        Sfx.tap();
        saveState();
        renderAll();
        return;
      }
    }
  }

  function reorderPendingTask(srcId, targetId) {
    if (!srcId || !targetId || srcId === targetId) return;
    var pending = getTodayTasks().filter(function (x) { return !x.done; });
    var srcIdx = -1;
    var dstIdx = -1;
    for (var i = 0; i < pending.length; i++) {
      if (pending[i].id === srcId) srcIdx = i;
      if (pending[i].id === targetId) dstIdx = i;
    }
    if (srcIdx < 0 || dstIdx < 0 || srcIdx === dstIdx) return;
    var moved = pending.splice(srcIdx, 1)[0];
    // Align pinned status with target group if dragged across pinned boundary
    moved.pinned = Boolean(pending[Math.min(dstIdx, pending.length - 1)] && pending[Math.min(dstIdx, pending.length - 1)].pinned);
    pending.splice(dstIdx, 0, moved);
    for (var k = 0; k < pending.length; k++) {
      pending[k].order = k + 1;
    }
    Sfx.tap();
    saveState();
    renderAll();
  }

  function getOverdueTasks() {
    var today = getTodayKey();
    return state.tasks.filter(function (item) {
      return !item.done && item.dueDate && item.dueDate < today;
    }).sort(function (a, b) {
      return a.dueDate < b.dueDate ? -1 : (a.dueDate > b.dueDate ? 1 : a.createdAt - b.createdAt);
    });
  }

  function getFutureTasks() {
    var today = getTodayKey();
    return state.tasks.filter(function (item) {
      return !item.done && item.dueDate && item.dueDate > today;
    }).sort(function (a, b) {
      if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
      if (a.dueTime && b.dueTime && a.dueTime !== b.dueTime) return a.dueTime < b.dueTime ? -1 : 1;
      return a.createdAt - b.createdAt;
    });
  }

  function getCompletedTasks() {
    return state.tasks.filter(function (item) {
      return item.done;
    }).sort(function (a, b) {
      var da = a.completedDate || a.dueDate || '';
      var db = b.completedDate || b.dueDate || '';
      if (da !== db) return da > db ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }

  function updateStreakOnComplete() {
    var today = getTodayKey();
    var yesterday = addDaysKey(today, -1);
    if (state.lastCompletedDay === today) {
      // Already counted today
      return;
    }
    if (state.lastCompletedDay === yesterday) {
      state.streakDays = Math.max(1, (state.streakDays || 0) + 1);
    } else {
      state.streakDays = 1;
    }
    state.lastCompletedDay = today;
  }

  function addTaskFromDraft() {
    var input = document.getElementById('quick-input');
    if (!input) return;
    var title = input.value.trim();
    if (!title) {
      input.focus();
      return;
    }

    var today = getTodayKey();
    var dueDate = today;
    if (state.draftDateMode === 'tomorrow') {
      dueDate = addDaysKey(today, 1);
    } else if (state.draftDateMode === 'custom' && state.draftCustomDate) {
      dueDate = state.draftCustomDate;
    }

    var minOrder = 1;
    for (var k = 0; k < state.tasks.length; k++) {
      if (typeof state.tasks[k].order === 'number' && state.tasks[k].order < minOrder) {
        minOrder = state.tasks[k].order;
      }
    }

    var repeatMode = REPEAT_MODES.indexOf(state.draftRepeat) >= 0 ? state.draftRepeat : 'none';
    var newId = 't-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
    var item = {
      id: newId,
      title: title,
      tag: state.draftTag,
      washi: state.draftWashi,
      dueDate: dueDate,
      dueTime: state.draftTime || '',
      repeat: repeatMode,
      seriesId: repeatMode !== 'none' ? 'ser-' + newId : '',
      repeatStreak: 0,
      repeatWeekday: getIsoWeekday(dueDate),
      pinned: false,
      order: minOrder - 1,
      done: false,
      completedDate: '',
      createdAt: Date.now(),
      _justAdded: true
    };

    state.tasks.unshift(item);
    input.value = '';
    state.draftTime = '';
    state.draftRepeat = 'none';
    var timeEl = document.getElementById('opt-time-input');
    if (timeEl) timeEl.value = '';

    Sfx.add();
    recordTodayHistory();
    saveState();
    scheduleReminderSync();
    renderAll();

    window.setTimeout(function () {
      delete item._justAdded;
    }, 340);
  }

  function toggleTaskDone(taskId, checkBtnEl) {
    var target = null;
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].id === taskId) {
        target = state.tasks[i];
        break;
      }
    }
    if (!target) return;

    var today = getTodayKey();
    target.done = !target.done;
    if (target.done) {
      target.completedDate = today;
      if (target.repeat && target.repeat !== 'none') {
        target.repeatStreak = Math.max(1, (target.repeatStreak || 0) + 1);
      }
      state.totalCompletedEver = (state.totalCompletedEver || 0) + 1;
      updateStreakOnComplete();
      Sfx.stamp();
      triggerPeekerMotion('cheer');
      notifyPetReact('cheer', 1800);

      if (checkBtnEl) {
        spawnStampMiniBurst(checkBtnEl);
      }

      // Compute newly stamped paw circle index for pop animation
      var todayItems = getTodayTasks();
      var doneCount = 0;
      for (var j = 0; j < todayItems.length; j++) {
        if (todayItems[j].done) doneCount++;
      }
      var filledCircles = computeStampedCircleCount(doneCount, todayItems.length);
      lastStampIndexPop = filledCircles - 1;

      if (todayItems.length > 0 && doneCount === todayItems.length) {
        celebrateShownDay = today;
        Sfx.celebrate();
        spawnPaperConfetti();
        maybeAwardDailyTreat();
      }
    } else {
      target.completedDate = '';
      if (target.repeat && target.repeat !== 'none' && target.repeatStreak > 0) {
        target.repeatStreak = Math.max(0, target.repeatStreak - 1);
      }
      Sfx.uncheck();
      lastStampIndexPop = -1;
    }

    recordTodayHistory();
    saveState();
    scheduleReminderSync();
    renderAll();
  }

  function spawnStampMiniBurst(anchorEl) {
    var bursts = [
      { glyph: '🐾', bx: '-16px', by: '-22px' },
      { glyph: '✨', bx: '18px', by: '-20px' }
    ];
    for (var i = 0; i < bursts.length; i++) {
      var node = document.createElement('span');
      node.className = 'stamp-burst';
      node.textContent = bursts[i].glyph;
      node.style.setProperty('--bx', bursts[i].bx);
      node.style.setProperty('--by', bursts[i].by);
      anchorEl.appendChild(node);
      (function (elNode) {
        window.setTimeout(function () {
          if (elNode.parentNode) elNode.parentNode.removeChild(elNode);
        }, 700);
      })(node);
    }
  }

  function moveTaskDay(taskId) {
    var today = getTodayKey();
    var tomorrow = addDaysKey(today, 1);
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].id === taskId) {
        var item = state.tasks[i];
        item.dueDate = item.dueDate === today ? tomorrow : today;
        Sfx.tap();
        recordTodayHistory();
        saveState();
        scheduleReminderSync();
        renderAll();
        return;
      }
    }
  }

  function deleteTask(taskId) {
    var next = [];
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].id !== taskId) next.push(state.tasks[i]);
    }
    state.tasks = next;
    Sfx.uncheck();
    recordTodayHistory();
    saveState();
    scheduleReminderSync();
    renderAll();
  }

  function carryOverOverdueTasks() {
    var today = getTodayKey();
    var moved = 0;
    for (var i = 0; i < state.tasks.length; i++) {
      if (!state.tasks[i].done && state.tasks[i].dueDate && state.tasks[i].dueDate < today) {
        state.tasks[i].dueDate = today;
        moved++;
      }
    }
    if (moved > 0) {
      Sfx.add();
      triggerPeekerMotion('happy');
      recordTodayHistory();
      saveState();
      scheduleReminderSync();
      renderAll();
    }
  }

  function clearAllCompleted() {
    if (!state.confirmClearDone) {
      state.confirmClearDone = true;
      Sfx.tap();
      renderDoneToolbar();
      if (confirmClearTimer) window.clearTimeout(confirmClearTimer);
      confirmClearTimer = window.setTimeout(function () {
        state.confirmClearDone = false;
        renderDoneToolbar();
      }, 2800);
      return;
    }
    if (confirmClearTimer) window.clearTimeout(confirmClearTimer);
    state.confirmClearDone = false;
    state.tasks = state.tasks.filter(function (item) {
      return !item.done;
    });
    Sfx.uncheck();
    saveState();
    renderAll();
  }

  function openTaskEditor(item, focusField) {
    if (!item) return;
    state.editingId = item.id;
    state.editDraft = {
      title: item.title || '',
      dueDate: item.dueDate || getTodayKey(),
      dueTime: item.dueTime || '',
      repeat: REPEAT_MODES.indexOf(item.repeat) >= 0 ? item.repeat : 'none',
      tag: TAG_ORDER.indexOf(item.tag) >= 0 ? item.tag : 'work',
      washi: WASHI_COLORS.indexOf(item.washi) >= 0 ? item.washi : 'matcha',
      focusField: focusField || 'title'
    };
    Sfx.tap();
    renderTaskList();
  }

  function cancelTaskEditor() {
    state.editingId = null;
    state.editDraft = null;
    renderTaskList();
  }

  function commitTaskEditor(taskId) {
    var draft = state.editDraft;
    state.editingId = null;
    state.editDraft = null;
    if (!draft) {
      renderTaskList();
      return;
    }
    var cleanTitle = String(draft.title || '').trim();
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].id === taskId) {
        var tk = state.tasks[i];
        var oldTime = tk.dueTime || '';
        var oldDate = tk.dueDate || '';
        if (cleanTitle) tk.title = cleanTitle.slice(0, 80);
        if (draft.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate)) {
          tk.dueDate = draft.dueDate;
        }
        tk.dueTime = draft.dueTime && /^\d{2}:\d{2}$/.test(draft.dueTime) ? draft.dueTime : '';
        var nextRep = REPEAT_MODES.indexOf(draft.repeat) >= 0 ? draft.repeat : 'none';
        tk.repeat = nextRep;
        if (nextRep !== 'none') {
          if (!tk.seriesId) tk.seriesId = 'ser-' + tk.id;
          tk.repeatWeekday = getIsoWeekday(tk.dueDate || getTodayKey());
        } else {
          tk.seriesId = '';
          tk.repeatStreak = 0;
        }
        if (TAG_ORDER.indexOf(draft.tag) >= 0) tk.tag = draft.tag;
        if (WASHI_COLORS.indexOf(draft.washi) >= 0) tk.washi = draft.washi;

        // Clear any stale notified key for this task so an edited reminder time fires cleanly
        for (var nk in state.notifiedToday) {
          if (Object.prototype.hasOwnProperty.call(state.notifiedToday, nk) && nk.indexOf('|' + taskId + '|') >= 0) {
            delete state.notifiedToday[nk];
          }
        }
        Sfx.add();
        recordTodayHistory();
        saveState();
        scheduleReminderSync();
        renderAll();
        if (tk.dueTime !== oldTime || tk.dueDate !== oldDate) {
          showToast(t().savedEditToast, 1800);
        }
        return;
      }
    }
    renderAll();
  }

  // =========================================================================
  // SVG Micro-Icons (Pure Inline, Zero External Resources)
  // =========================================================================

  var PAW_STAMP_SVG =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
      '<circle cx="6.2" cy="7.2" r="1.75" fill="currentColor"/>' +
      '<circle cx="10" cy="5.5" r="1.8" fill="currentColor"/>' +
      '<circle cx="13.8" cy="7.2" r="1.75" fill="currentColor"/>' +
      '<path d="M5.8 12.6 C5.8 10.1 7.8 9.2 10 9.2 C12.2 9.2 14.2 10.1 14.2 12.6 C14.2 14.3 12.7 15.1 11.2 14.6 C10.4 14.3 9.6 14.3 8.8 14.6 C7.3 15.1 5.8 14.3 5.8 12.6 Z" fill="currentColor"/>' +
    '</svg>';

  var CHECK_PAW_SVG =
    '<svg class="check-paw-svg" viewBox="0 0 20 20" aria-hidden="true">' +
      '<circle cx="5.9" cy="7.4" r="1.65" fill="currentColor"/>' +
      '<circle cx="9.7" cy="5.6" r="1.75" fill="currentColor"/>' +
      '<circle cx="13.5" cy="7.4" r="1.65" fill="currentColor"/>' +
      '<path d="M5.6 12.5 C5.6 10.2 7.5 9.3 9.7 9.3 C11.9 9.3 13.8 10.2 13.8 12.5 C13.8 14.1 12.3 14.8 10.9 14.3 C10.1 14.0 9.3 14.0 8.5 14.3 C7.1 14.8 5.6 14.1 5.6 12.5 Z" fill="currentColor"/>' +
      '<path d="M13.5 13.5 L15.2 15.2 L18.4 11.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var SFX_ON_SVG =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
      '<path d="M3.8 7.8h3.1l4.1-3.4v11.2l-4.1-3.4H3.8a1 1 0 0 1-1-1V8.8a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M13.8 7.2a3.8 3.8 0 0 1 0 5.6M15.9 5.2a6.4 6.4 0 0 1 0 9.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    '</svg>';

  var SFX_OFF_SVG =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
      '<path d="M3.8 7.8h3.1l4.1-3.4v11.2l-4.1-3.4H3.8a1 1 0 0 1-1-1V8.8a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M13.5 7.5l4 5M17.5 7.5l-4 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>';

  var MOVE_ICON_SVG =
    '<svg viewBox="0 0 18 18" aria-hidden="true">' +
      '<rect x="2.8" y="3.8" width="12.4" height="11.2" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.45"/>' +
      '<path d="M2.8 7.5h12.4M6.2 2.2v2.6M11.8 2.2v2.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>' +
    '</svg>';

  var PIN_ICON_SVG =
    '<svg viewBox="0 0 18 18" aria-hidden="true">' +
      '<path d="M9 2.4l1.95 3.95 4.35.63-3.15 3.07.74 4.33L9 12.33l-3.89 2.05.74-4.33L2.7 6.98l4.35-.63L9 2.4Z" fill="currentColor"/>' +
    '</svg>';

  var EDIT_ICON_SVG =
    '<svg viewBox="0 0 18 18" aria-hidden="true">' +
      '<path d="M12.2 3.2l2.6 2.6-7.9 7.9-3.1.5.5-3.1 7.9-7.9Z" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>' +
    '</svg>';

  var DEL_ICON_SVG =
    '<svg viewBox="0 0 18 18" aria-hidden="true">' +
      '<path d="M5.2 5.2l7.6 7.6M12.8 5.2l-7.6 7.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
    '</svg>';

  function buildEmptySvg() {
    return (
      '<svg class="empty-svg" viewBox="0 0 96 74" aria-hidden="true">' +
        '<rect x="14" y="16" width="68" height="48" rx="10" fill="#f6efe2" stroke="#dfd0ba" stroke-width="1.8"/>' +
        '<rect x="10" y="26" width="8" height="22" rx="1.5" fill="#c2daa9"/>' +
        '<line x1="28" y1="30" x2="68" y2="30" stroke="#dfd0ba" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 4"/>' +
        '<line x1="28" y1="42" x2="58" y2="42" stroke="#dfd0ba" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 4"/>' +
        '<circle cx="67" cy="48" r="10" fill="#fbf2e4" stroke="#c9975f" stroke-width="1.6"/>' +
        '<circle cx="64.2" cy="46.2" r="1.35" fill="#c9975f"/>' +
        '<circle cx="67" cy="44.8" r="1.4" fill="#c9975f"/>' +
        '<circle cx="69.8" cy="46.2" r="1.35" fill="#c9975f"/>' +
        '<ellipse cx="67" cy="49.7" rx="3.1" ry="2.2" fill="#c9975f"/>' +
      '</svg>'
    );
  }

  // =========================================================================
  // Rendering Functions
  // =========================================================================

  function computeStampedCircleCount(doneCount, totalCount) {
    if (totalCount <= 0) return 0;
    if (totalCount <= 5) return Math.min(5, doneCount);
    if (doneCount === 0) return 0;
    if (doneCount >= totalCount) return 5;
    return Math.max(1, Math.min(4, Math.round((doneCount / totalCount) * 5)));
  }

  function renderHeader() {
    var dict = t();
    var titleEl = document.getElementById('nb-title');
    var datePillEl = document.getElementById('date-pill');
    var subEl = document.getElementById('companion-sub');
    var stampsEl = document.getElementById('paw-stamps');
    var fracEl = document.getElementById('progress-fraction');
    var sfxEl = document.getElementById('sfx-btn');

    if (titleEl) {
      titleEl.textContent =
        state.tab === 'planned'
          ? dict.tabTitlePlanned
          : state.tab === 'done'
            ? dict.tabTitleDone
            : dict.tabTitleToday;
    }
    if (datePillEl) {
      datePillEl.textContent = formatHeaderDate(getTodayDate());
    }
    if (subEl) {
      var displayName = state.petMeta.name || dict.breedNames[normalizeBreed(state.petMeta.breed)] || '小黑猫';
      subEl.textContent = fmt(dict.companionFmt, { name: displayName });
    }

    var todayItems = getTodayTasks();
    var doneCount = 0;
    for (var i = 0; i < todayItems.length; i++) {
      if (todayItems[i].done) doneCount++;
    }
    var totalCount = todayItems.length;
    var stampedCircles = computeStampedCircleCount(doneCount, totalCount);

    if (stampsEl) {
      var html = '';
      for (var c = 0; c < 5; c++) {
        var stamped = c < stampedCircles;
        var pop = stamped && c === lastStampIndexPop;
        html +=
          '<span class="paw-dot' +
          (stamped ? ' is-stamped' : '') +
          (pop ? ' is-popping' : '') +
          '">' +
          (stamped ? PAW_STAMP_SVG : '') +
          '</span>';
      }
      stampsEl.innerHTML = html;
      stampsEl.setAttribute('aria-label', doneCount + '/' + totalCount);
    }
    if (fracEl) {
      fracEl.textContent = doneCount + '/' + totalCount;
    }
    if (sfxEl) {
      sfxEl.innerHTML = state.muted ? SFX_OFF_SVG : SFX_ON_SVG;
      sfxEl.classList.toggle('is-muted', state.muted);
    }

    lastStampIndexPop = -1;
    syncDockBadge(doneCount, totalCount);
  }

  function renderBanners() {
    var dict = t();
    var overdueBanner = document.getElementById('overdue-banner');
    var overdueText = document.getElementById('overdue-text');
    var carryBtn = document.getElementById('btn-carry-overdue');
    var celBanner = document.getElementById('celebrate-banner');
    var celText = document.getElementById('celebrate-text');

    var overdue = getOverdueTasks();
    if (overdueBanner && overdueText && carryBtn) {
      var showOverdue = state.tab === 'today' && overdue.length > 0;
      overdueBanner.hidden = !showOverdue;
      if (showOverdue) {
        overdueText.textContent = fmt(dict.overdueFmt, { n: overdue.length });
        carryBtn.textContent = dict.carryOverBtn;
      }
    }

    var todayItems = getTodayTasks();
    var allTodayDone = todayItems.length > 0 && todayItems.every(function (x) { return x.done; });
    var feedBtn = document.getElementById('btn-feed-treat');
    if (celBanner && celText) {
      var showCel = state.tab === 'today' && allTodayDone;
      celBanner.hidden = !showCel;
      if (showCel) {
        var today = getTodayKey();
        var reward = state.treatRewardedDays[today];
        if (reward && reward.flavor) {
          var flvLabel = (dict.treatFlavors && dict.treatFlavors[reward.flavor]) || reward.flavor;
          celText.textContent = fmt(dict.treatAwardedFmt, { flavor: flvLabel });
          if (feedBtn) {
            feedBtn.hidden = false;
            feedBtn.textContent = dict.feedTreatBtn;
          }
        } else {
          celText.textContent = dict.allDoneBanner;
          if (feedBtn) feedBtn.hidden = true;
        }
      }
    }
  }

  function renderQuickAdd() {
    var dict = t();
    var wrap = document.getElementById('quick-add-wrap');
    var input = document.getElementById('quick-input');
    var dot = document.getElementById('tag-cycle-dot');
    var opts = document.getElementById('quick-options');
    var tagsHost = document.getElementById('opt-tags');
    var washisHost = document.getElementById('opt-washis');
    var btnToday = document.getElementById('opt-date-today');
    var btnTomorrow = document.getElementById('opt-date-tomorrow');
    var customWrap = document.getElementById('opt-date-custom-wrap');
    var customLabel = document.getElementById('opt-date-custom-label');

    if (wrap) {
      wrap.hidden = state.tab === 'done';
    }
    if (input) {
      input.placeholder = state.tab === 'planned' ? dict.placeholderPlanned : dict.placeholderToday;
    }
    if (dot) {
      dot.style.backgroundColor = TAG_DOT_COLOR[state.draftTag] || TAG_DOT_COLOR.work;
    }
    if (opts) {
      opts.hidden = !state.optionsOpen;
    }
    if (tagsHost) {
      tagsHost.innerHTML = '';
      for (var i = 0; i < TAG_ORDER.length; i++) {
        (function (tagKey) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'opt-chip' + (state.draftTag === tagKey ? ' is-active' : '');
          btn.textContent = dict.tags[tagKey];
          btn.addEventListener('click', function () {
            state.draftTag = tagKey;
            if (!state.draftWashiLocked) {
              state.draftWashi = TAG_DEFAULT_WASHI[tagKey] || 'matcha';
            }
            Sfx.tap();
            renderQuickAdd();
          });
          tagsHost.appendChild(btn);
        })(TAG_ORDER[i]);
      }
    }
    if (washisHost) {
      washisHost.innerHTML = '';
      for (var w = 0; w < WASHI_COLORS.length; w++) {
        (function (wColor) {
          var sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'washi-swatch is-' + wColor + (state.draftWashi === wColor ? ' is-active' : '');
          sw.setAttribute('aria-label', wColor);
          sw.addEventListener('click', function () {
            state.draftWashi = wColor;
            state.draftWashiLocked = true;
            Sfx.tap();
            renderQuickAdd();
          });
          washisHost.appendChild(sw);
        })(WASHI_COLORS[w]);
      }
    }
    if (btnToday) {
      btnToday.textContent = dict.todayChip;
      btnToday.classList.toggle('is-active', state.draftDateMode === 'today');
    }
    if (btnTomorrow) {
      btnTomorrow.textContent = dict.tomorrowChip;
      btnTomorrow.classList.toggle('is-active', state.draftDateMode === 'tomorrow');
    }
    if (customWrap && customLabel) {
      var isCustom = state.draftDateMode === 'custom' && Boolean(state.draftCustomDate);
      customWrap.classList.toggle('is-active', isCustom);
      customLabel.textContent = isCustom ? formatShortDate(state.draftCustomDate) : dict.pickDateChip;
    }

    var repLabel = document.getElementById('opt-repeat-label');
    if (repLabel) repLabel.textContent = dict.repeatLabel;
    var repHost = document.getElementById('opt-repeats');
    if (repHost) {
      repHost.innerHTML = '';
      for (var r = 0; r < REPEAT_MODES.length; r++) {
        (function (rMode) {
          var rb = document.createElement('button');
          rb.type = 'button';
          rb.className = 'opt-chip' + (state.draftRepeat === rMode ? ' is-active' : '');
          rb.textContent = dict.repeats[rMode];
          rb.addEventListener('click', function () {
            state.draftRepeat = rMode;
            Sfx.tap();
            renderQuickAdd();
          });
          repHost.appendChild(rb);
        })(REPEAT_MODES[r]);
      }
    }
  }

  function renderMonthCalendar() {
    var dict = t();
    var wrap = document.getElementById('month-cal-wrap');
    var toggleBtn = document.getElementById('btn-toggle-cal');
    if (toggleBtn) {
      toggleBtn.textContent = dict.calToggle;
      toggleBtn.classList.toggle('is-open', state.calOpen);
      toggleBtn.setAttribute('aria-expanded', state.calOpen ? 'true' : 'false');
    }
    if (!wrap) return;
    wrap.hidden = state.tab !== 'done' || !state.calOpen;
    if (wrap.hidden) return;

    var year = state.calYear;
    var month = state.calMonth; // 0..11
    var titleEl = document.getElementById('cal-month-title');
    if (titleEl) {
      titleEl.textContent = state.locale === 'en'
        ? fmt(dict.calMonthFmt, { m: dict.months[month], y: year })
        : fmt(dict.calMonthFmt, { y: year, m: month + 1 });
    }

    var wdEl = document.getElementById('cal-weekdays');
    if (wdEl) {
      wdEl.innerHTML = '';
      for (var w = 0; w < 7; w++) {
        var sp = document.createElement('span');
        sp.className = 'cal-wd';
        sp.textContent = dict.calWeekdays[w];
        wdEl.appendChild(sp);
      }
    }

    var grid = document.getElementById('cal-grid');
    if (grid) {
      grid.innerHTML = '';
      var firstDay = new Date(year, month, 1);
      var lead = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
      var daysInMonth = new Date(year, month + 1, 0).getDate();
      var today = getTodayKey();

      for (var b = 0; b < lead; b++) {
        var blank = document.createElement('span');
        blank.className = 'cal-cell is-empty';
        grid.appendChild(blank);
      }

      for (var d = 1; d <= daysInMonth; d++) {
        (function (dayNum) {
          var key = year + '-' + pad2(month + 1) + '-' + pad2(dayNum);
          var rec = state.dailyHistory[key];
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cal-cell';
          if (key === today) btn.classList.add('is-today');
          if (state.calFilterDay === key) btn.classList.add('is-selected');
          if (rec && rec.done > 0) {
            btn.classList.add(rec.allDone ? 'is-all-done' : 'is-partial');
          }
          btn.textContent = String(dayNum);
          if (rec && rec.done > 0) {
            var paw = document.createElement('span');
            paw.className = 'cal-cell-paw';
            paw.textContent = '🐾';
            btn.appendChild(paw);
            btn.title = key + ' · ' + rec.done + '/' + rec.total;
          }
          btn.addEventListener('click', function () {
            state.calFilterDay = state.calFilterDay === key ? '' : key;
            Sfx.tap();
            renderMonthCalendar();
            renderTaskList();
          });
          grid.appendChild(btn);
        })(d);
      }
    }

    var legAll = document.getElementById('cal-leg-all');
    var legPart = document.getElementById('cal-leg-part');
    if (legAll) legAll.textContent = dict.calLegAll;
    if (legPart) legPart.textContent = dict.calLegPart;

    var filterPill = document.getElementById('cal-filter-pill');
    var filterText = document.getElementById('cal-filter-text');
    var filterClear = document.getElementById('cal-filter-clear');
    if (filterPill && filterText && filterClear) {
      filterPill.hidden = !state.calFilterDay;
      if (state.calFilterDay) {
        filterText.textContent = fmt(dict.calFilterFmt, { d: formatShortDate(state.calFilterDay) });
        filterClear.textContent = dict.calClear;
      }
    }
  }

  function renderDoneToolbar() {
    var dict = t();
    var bar = document.getElementById('done-toolbar');
    var streakText = document.getElementById('streak-text');
    var clearBtn = document.getElementById('btn-clear-done');
    if (!bar) return;

    bar.hidden = state.tab !== 'done';
    if (state.tab !== 'done') return;

    var doneItems = getCompletedTasks();
    if (streakText) {
      streakText.textContent = fmt(dict.streakFmt, {
        d: Math.max(1, state.streakDays || 1),
        t: Math.max(doneItems.length, state.totalCompletedEver || 0)
      });
    }
    if (clearBtn) {
      clearBtn.hidden = doneItems.length === 0;
      clearBtn.textContent = state.confirmClearDone ? dict.clearConfirm : dict.clearDone;
      clearBtn.classList.toggle('is-confirm', state.confirmClearDone);
    }
  }

  function buildTaskCard(item, opts) {
    var dict = t();
    var today = getTodayKey();
    var washi = WASHI_COLORS.indexOf(item.washi) >= 0 ? item.washi : 'matcha';

    var card = document.createElement('article');
    var isEditing = state.editingId === item.id && Boolean(state.editDraft);
    var isDraggable = state.tab === 'today' && !item.done && !isEditing;
    var activeWashi = isEditing ? (state.editDraft.washi || washi) : washi;
    card.className =
      'task-card washi-' + activeWashi +
      (item.done ? ' is-done' : '') +
      (!item.done && item.pinned ? ' is-pinned' : '') +
      (isEditing ? ' is-editing' : '') +
      (isDraggable ? ' is-draggable' : '') +
      (item._justAdded ? ' is-entering' : '');
    card.setAttribute('role', 'listitem');
    card.setAttribute('data-task-id', item.id);

    if (isDraggable) {
      card.draggable = true;
      card.addEventListener('dragstart', function (ev) {
        state.dragTaskId = item.id;
        card.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', item.id); } catch (_e) {}
        }
      });
      card.addEventListener('dragover', function (ev) {
        if (!state.dragTaskId || state.dragTaskId === item.id) return;
        ev.preventDefault();
        card.classList.add('is-drag-over');
      });
      card.addEventListener('dragleave', function () {
        card.classList.remove('is-drag-over');
      });
      card.addEventListener('drop', function (ev) {
        ev.preventDefault();
        card.classList.remove('is-drag-over');
        var src = state.dragTaskId || (ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : '');
        state.dragTaskId = null;
        reorderPendingTask(src, item.id);
      });
      card.addEventListener('dragend', function () {
        state.dragTaskId = null;
        card.classList.remove('is-dragging', 'is-drag-over');
      });
    }

    // Left peeking patterned washi-tape strip
    var strip = document.createElement('span');
    strip.className = 'washi-strip';
    strip.setAttribute('aria-hidden', 'true');
    card.appendChild(strip);

    // Full Cozy Inline Task / Schedule / Time Editor
    if (isEditing) {
      var draft = state.editDraft;
      var editor = document.createElement('div');
      editor.className = 'task-editor';

      var editTitle = document.createElement('input');
      editTitle.type = 'text';
      editTitle.className = 'task-edit-input';
      editTitle.maxLength = 80;
      editTitle.value = draft.title;
      editTitle.addEventListener('input', function () {
        draft.title = editTitle.value;
      });
      editTitle.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commitTaskEditor(item.id);
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          cancelTaskEditor();
        }
      });
      editor.appendChild(editTitle);

      // Schedule Row: Date quick chips + Custom Date + Time picker + Clear time
      var schedRow = document.createElement('div');
      schedRow.className = 'task-editor-row';

      var datesGrp = document.createElement('div');
      datesGrp.className = 'opt-dates';
      var tomorrowKey = addDaysKey(today, 1);

      var edTodayBtn = document.createElement('button');
      edTodayBtn.type = 'button';
      edTodayBtn.className = 'opt-chip' + (draft.dueDate === today ? ' is-active' : '');
      edTodayBtn.textContent = dict.todayChip;
      edTodayBtn.addEventListener('click', function () {
        draft.dueDate = today;
        draft.focusField = '';
        Sfx.tap();
        renderTaskList();
      });
      datesGrp.appendChild(edTodayBtn);

      var edTomBtn = document.createElement('button');
      edTomBtn.type = 'button';
      edTomBtn.className = 'opt-chip' + (draft.dueDate === tomorrowKey ? ' is-active' : '');
      edTomBtn.textContent = dict.tomorrowChip;
      edTomBtn.addEventListener('click', function () {
        draft.dueDate = tomorrowKey;
        draft.focusField = '';
        Sfx.tap();
        renderTaskList();
      });
      datesGrp.appendChild(edTomBtn);

      var isCustomDate = Boolean(draft.dueDate && draft.dueDate !== today && draft.dueDate !== tomorrowKey);
      var edDateLbl = document.createElement('label');
      edDateLbl.className = 'opt-chip opt-date-custom-wrap' + (isCustomDate ? ' is-active' : '');
      var edDateTxt = document.createElement('span');
      edDateTxt.textContent = isCustomDate ? formatShortDate(draft.dueDate) : dict.pickDateChip;
      var edDateInp = document.createElement('input');
      edDateInp.type = 'date';
      edDateInp.className = 'opt-date-input';
      edDateInp.value = draft.dueDate || today;
      edDateInp.addEventListener('change', function () {
        if (edDateInp.value) {
          draft.dueDate = edDateInp.value;
          draft.focusField = '';
          Sfx.tap();
          renderTaskList();
        }
      });
      edDateLbl.appendChild(edDateTxt);
      edDateLbl.appendChild(edDateInp);
      datesGrp.appendChild(edDateLbl);
      schedRow.appendChild(datesGrp);

      var timeGrp = document.createElement('div');
      timeGrp.className = 'task-editor-time-group';
      var edTimeWrap = document.createElement('label');
      edTimeWrap.className = 'opt-time-wrap';
      edTimeWrap.innerHTML =
        '<svg class="opt-clock-svg" viewBox="0 0 18 18" aria-hidden="true">' +
          '<circle cx="9" cy="9" r="6.8" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
          '<path d="M9 5.3v4l2.6 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
        '</svg>';
      var edTimeInp = document.createElement('input');
      edTimeInp.type = 'time';
      edTimeInp.className = 'opt-time-input';
      edTimeInp.value = draft.dueTime || '';
      edTimeInp.addEventListener('input', function () {
        draft.dueTime = edTimeInp.value || '';
      });
      edTimeInp.addEventListener('change', function () {
        draft.dueTime = edTimeInp.value || '';
        draft.focusField = '';
        renderTaskList();
      });
      edTimeInp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commitTaskEditor(item.id);
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          cancelTaskEditor();
        }
      });
      edTimeWrap.appendChild(edTimeInp);
      timeGrp.appendChild(edTimeWrap);

      if (draft.dueTime) {
        var clrTimeBtn = document.createElement('button');
        clrTimeBtn.type = 'button';
        clrTimeBtn.className = 'task-time-clear-btn';
        clrTimeBtn.textContent = '×';
        clrTimeBtn.title = dict.clearTime;
        clrTimeBtn.setAttribute('aria-label', dict.clearTime);
        clrTimeBtn.addEventListener('click', function () {
          draft.dueTime = '';
          draft.focusField = '';
          Sfx.tap();
          renderTaskList();
        });
        timeGrp.appendChild(clrTimeBtn);
      }
      schedRow.appendChild(timeGrp);
      editor.appendChild(schedRow);

      // Repeat Row
      var repRow = document.createElement('div');
      repRow.className = 'task-editor-row is-repeat';
      var repLbl = document.createElement('span');
      repLbl.className = 'opt-repeat-label';
      repLbl.textContent = dict.repeatLabel;
      repRow.appendChild(repLbl);
      var repHost = document.createElement('div');
      repHost.className = 'opt-repeats';
      for (var rIdx = 0; rIdx < REPEAT_MODES.length; rIdx++) {
        (function (rm) {
          var rb = document.createElement('button');
          rb.type = 'button';
          rb.className = 'opt-chip' + (draft.repeat === rm ? ' is-active' : '');
          rb.textContent = dict.repeats[rm];
          rb.addEventListener('click', function () {
            draft.repeat = rm;
            draft.focusField = '';
            Sfx.tap();
            renderTaskList();
          });
          repHost.appendChild(rb);
        })(REPEAT_MODES[rIdx]);
      }
      repRow.appendChild(repHost);
      editor.appendChild(repRow);

      // Tag & Washi Color Row
      var tagRow = document.createElement('div');
      tagRow.className = 'task-editor-row';
      var tagsGrp = document.createElement('div');
      tagsGrp.className = 'opt-tags';
      for (var tIdx = 0; tIdx < TAG_ORDER.length; tIdx++) {
        (function (tkKey) {
          var tb = document.createElement('button');
          tb.type = 'button';
          tb.className = 'opt-chip' + (draft.tag === tkKey ? ' is-active' : '');
          tb.textContent = dict.tags[tkKey];
          tb.addEventListener('click', function () {
            draft.tag = tkKey;
            draft.focusField = '';
            Sfx.tap();
            renderTaskList();
          });
          tagsGrp.appendChild(tb);
        })(TAG_ORDER[tIdx]);
      }
      tagRow.appendChild(tagsGrp);

      var washGrp = document.createElement('div');
      washGrp.className = 'opt-washis';
      for (var wIdx = 0; wIdx < WASHI_COLORS.length; wIdx++) {
        (function (wc) {
          var sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'washi-swatch is-' + wc + (draft.washi === wc ? ' is-active' : '');
          sw.setAttribute('aria-label', wc);
          sw.addEventListener('click', function () {
            draft.washi = wc;
            draft.focusField = '';
            Sfx.tap();
            renderTaskList();
          });
          washGrp.appendChild(sw);
        })(WASHI_COLORS[wIdx]);
      }
      tagRow.appendChild(washGrp);
      editor.appendChild(tagRow);

      // Footer Save / Cancel
      var edFoot = document.createElement('div');
      edFoot.className = 'task-editor-footer';
      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'task-ed-btn';
      cancelBtn.textContent = dict.cancelEdit;
      cancelBtn.addEventListener('click', cancelTaskEditor);
      var saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'task-ed-btn is-save';
      saveBtn.textContent = dict.saveEdit;
      saveBtn.addEventListener('click', function () {
        commitTaskEditor(item.id);
      });
      edFoot.appendChild(cancelBtn);
      edFoot.appendChild(saveBtn);
      editor.appendChild(edFoot);

      card.appendChild(editor);

      if (draft.focusField) {
        var wantFocus = draft.focusField;
        draft.focusField = '';
        window.setTimeout(function () {
          if (wantFocus === 'time') {
            edTimeInp.focus();
            if (typeof edTimeInp.showPicker === 'function') {
              try { edTimeInp.showPicker(); } catch (_e) {}
            }
          } else {
            editTitle.focus();
            editTitle.select();
          }
        }, 16);
      }
      return card;
    }

    // Hand-drawn round checkbox -> cat paw stamp
    var checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'check-btn';
    checkBtn.setAttribute('aria-label', item.done ? '取消完成' : '标记完成');
    if (item.done) {
      checkBtn.innerHTML = CHECK_PAW_SVG;
    }
    checkBtn.addEventListener('click', function () {
      toggleTaskDone(item.id, checkBtn);
    });
    card.appendChild(checkBtn);

    // Main title + tag pill
    var main = document.createElement('div');
    main.className = 'task-main';

    var titleNode = document.createElement('div');
    titleNode.className = 'task-title';
    titleNode.textContent = item.title;
    titleNode.title = state.locale === 'en' ? 'Double-click to edit task & time' : '双击修改内容与时间';
    titleNode.addEventListener('dblclick', function () {
      if (!item.done) openTaskEditor(item, 'title');
    });
    main.appendChild(titleNode);

    var pills = document.createElement('div');
    pills.className = 'task-pills';

    var mainPill = document.createElement('span');
    mainPill.className = 'task-pill';
    if (item.done) {
      mainPill.textContent =
        opts && opts.showCompletedDate && item.completedDate && item.completedDate !== today
          ? dict.donePill + ' · ' + formatShortDate(item.completedDate)
          : dict.donePill;
    } else {
      var tagText = dict.tags[item.tag] || dict.tags.life;
      if (item.tag === 'urgent') mainPill.classList.add('is-urgent');
      var parts = [tagText];
      if (opts && opts.showDueDate && item.dueDate) {
        parts.push(formatShortDate(item.dueDate));
      }
      mainPill.textContent = parts.join(' · ');
      mainPill.classList.add('is-editable');
      mainPill.title = dict.clickEditTime;
      mainPill.addEventListener('click', function () {
        openTaskEditor(item, 'title');
      });
    }
    pills.appendChild(mainPill);

    if (!item.done && item.pinned) {
      var pinPill = document.createElement('span');
      pinPill.className = 'task-pill is-pinned-pill';
      pinPill.textContent = dict.pinnedPill;
      pills.appendChild(pinPill);
    }

    if (!item.done && item.dueTime) {
      var remPill = document.createElement('span');
      remPill.className = 'task-pill is-reminder is-editable';
      remPill.textContent = '⏰ ' + item.dueTime;
      remPill.title = dict.clickEditTime;
      remPill.addEventListener('click', function () {
        openTaskEditor(item, 'time');
      });
      pills.appendChild(remPill);
    }

    if (item.repeat && item.repeat !== 'none') {
      var repPill = document.createElement('span');
      repPill.className = 'task-pill is-repeat' + (!item.done ? ' is-editable' : '');
      var rText = '🔁 ' + (dict.repeats[item.repeat] || item.repeat);
      if (item.repeatStreak >= 2) rText += ' · 🔥' + item.repeatStreak;
      repPill.textContent = rText;
      if (!item.done) {
        repPill.title = dict.clickEditTime;
        repPill.addEventListener('click', function () {
          openTaskEditor(item, 'time');
        });
      }
      pills.appendChild(repPill);
    }

    if (!item.done && item.dueDate && item.dueDate < today) {
      var overduePill = document.createElement('span');
      overduePill.className = 'task-pill is-overdue is-editable';
      overduePill.textContent = formatShortDate(item.dueDate);
      overduePill.title = dict.clickEditTime;
      overduePill.addEventListener('click', function () {
        openTaskEditor(item, 'time');
      });
      pills.appendChild(overduePill);
    }

    main.appendChild(pills);
    card.appendChild(main);

    // Hover quick actions (Edit Time/Note / Pin / Move Day / Delete)
    var actions = document.createElement('div');
    actions.className = 'task-actions';

    if (!item.done) {
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-act-btn';
      editBtn.innerHTML = EDIT_ICON_SVG;
      editBtn.title = dict.editTask;
      editBtn.setAttribute('aria-label', dict.editTask);
      editBtn.addEventListener('click', function () {
        openTaskEditor(item, 'time');
      });
      actions.appendChild(editBtn);

      var pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'task-act-btn' + (item.pinned ? ' is-pin-active' : '');
      pinBtn.innerHTML = PIN_ICON_SVG;
      pinBtn.title = item.pinned ? dict.unpinTask : dict.pinTask;
      pinBtn.setAttribute('aria-label', pinBtn.title);
      pinBtn.addEventListener('click', function () {
        togglePinTask(item.id);
      });
      actions.appendChild(pinBtn);

      var moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'task-act-btn';
      moveBtn.innerHTML = MOVE_ICON_SVG;
      moveBtn.title = item.dueDate === today ? dict.moveToTomorrow : dict.moveToToday;
      moveBtn.setAttribute('aria-label', moveBtn.title);
      moveBtn.addEventListener('click', function () {
        moveTaskDay(item.id);
      });
      actions.appendChild(moveBtn);
    }

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-act-btn is-del';
    delBtn.innerHTML = DEL_ICON_SVG;
    delBtn.title = dict.deleteTask;
    delBtn.setAttribute('aria-label', dict.deleteTask);
    delBtn.addEventListener('click', function () {
      deleteTask(item.id);
    });
    actions.appendChild(delBtn);

    card.appendChild(actions);
    return card;
  }

  function appendGroupHeading(container, label, count) {
    var h = document.createElement('div');
    h.className = 'group-heading';
    var left = document.createElement('span');
    left.textContent = label;
    var right = document.createElement('span');
    right.className = 'group-count';
    right.textContent = String(count);
    h.appendChild(left);
    h.appendChild(right);
    container.appendChild(h);
  }

  function renderTaskList() {
    var dict = t();
    var listEl = document.getElementById('task-list');
    var emptyEl = document.getElementById('empty-state');
    if (!listEl || !emptyEl) return;

    listEl.innerHTML = '';

    if (state.tab === 'today') {
      var todayItems = getTodayTasks();
      if (todayItems.length === 0) {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
          buildEmptySvg() +
          '<p class="empty-title">' + dict.emptyTodayTitle + '</p>' +
          '<p class="empty-sub">' + dict.emptyTodaySub + '</p>';
        return;
      }
      emptyEl.hidden = true;
      for (var i = 0; i < todayItems.length; i++) {
        listEl.appendChild(buildTaskCard(todayItems[i], { showDueDate: false }));
      }
      return;
    }

    if (state.tab === 'planned') {
      var overdue = getOverdueTasks();
      var future = getFutureTasks();
      var tomorrowKey = addDaysKey(getTodayKey(), 1);
      var tomorrowItems = [];
      var upcomingItems = [];
      for (var f = 0; f < future.length; f++) {
        if (future[f].dueDate === tomorrowKey) tomorrowItems.push(future[f]);
        else upcomingItems.push(future[f]);
      }

      if (overdue.length === 0 && tomorrowItems.length === 0 && upcomingItems.length === 0) {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
          buildEmptySvg() +
          '<p class="empty-title">' + dict.emptyPlannedTitle + '</p>' +
          '<p class="empty-sub">' + dict.emptyPlannedSub + '</p>';
        return;
      }
      emptyEl.hidden = true;

      if (overdue.length > 0) {
        appendGroupHeading(listEl, dict.groupOverdue, overdue.length);
        for (var o = 0; o < overdue.length; o++) {
          listEl.appendChild(buildTaskCard(overdue[o], { showDueDate: false }));
        }
      }
      if (tomorrowItems.length > 0) {
        appendGroupHeading(listEl, dict.groupTomorrow, tomorrowItems.length);
        for (var tm = 0; tm < tomorrowItems.length; tm++) {
          listEl.appendChild(buildTaskCard(tomorrowItems[tm], { showDueDate: false }));
        }
      }
      if (upcomingItems.length > 0) {
        appendGroupHeading(listEl, dict.groupUpcoming, upcomingItems.length);
        for (var up = 0; up < upcomingItems.length; up++) {
          listEl.appendChild(buildTaskCard(upcomingItems[up], { showDueDate: true }));
        }
      }
      return;
    }

    // Done tab (optionally filtered by clicked calendar day!)
    var completed = getCompletedTasks();
    if (state.calFilterDay) {
      completed = completed.filter(function (x) {
        return (x.completedDate || x.dueDate) === state.calFilterDay;
      });
    }
    if (completed.length === 0) {
      emptyEl.hidden = false;
      emptyEl.innerHTML =
        buildEmptySvg() +
        '<p class="empty-title">' + dict.emptyDoneTitle + '</p>' +
        '<p class="empty-sub">' + dict.emptyDoneSub + '</p>';
      return;
    }
    emptyEl.hidden = true;
    for (var d = 0; d < completed.length; d++) {
      listEl.appendChild(buildTaskCard(completed[d], { showCompletedDate: true }));
    }
  }

  // =========================================================================
  // One-Click Export: High-DPI Hobonichi Poster PNG + Markdown Daily Report
  // =========================================================================

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadImgAsync(src) {
    return new Promise(function (resolve) {
      if (!src) { resolve(null); return; }
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
  }

  function buildPosterDataUrl() {
    var dict = t();
    var todayItems = getTodayTasks().slice(0, 8);
    var doneCount = 0;
    for (var i = 0; i < todayItems.length; i++) {
      if (todayItems[i].done) doneCount++;
    }
    var totalCount = todayItems.length;

    var headSrc = state.resolvedPortraitUrl || '';
    var openNonCat = isOpenNonCatKind(state.petMeta.characterKind, state.petMeta.breed);

    var activityPromise =
      SDK && SDK.activity && typeof SDK.activity.getDay === 'function'
        ? SDK.activity.getDay(null).catch(function () { return null; })
        : Promise.resolve(null);

    return Promise.all([loadImgAsync(headSrc), activityPromise]).then(function (res) {
      var headImg = res[0];
      var act = res[1];
      var keysToday = act && typeof act.totalKeys === 'number' ? act.totalKeys : 0;
      state.todayKeys = keysToday;

      var W = 900;
      var cardX = 56;
      var cardY = 205;
      var cardW = W - cardX * 2;
      var rowH = 104;
      var listTop = cardY + 178;
      var listCount = Math.max(1, todayItems.length);
      var cardH = 196 + listCount * (rowH + 16) + 74;
      var H = cardY + cardH + 48;

      var c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      var ctx = c.getContext('2d');
      if (!ctx) return '';

      // 1. Warm oat-linen outer background
      ctx.fillStyle = '#f3ede2';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(164, 142, 114, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < W; gx += 12) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (var gy = 0; gy < H; gy += 12) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }

      // 2. Live Peeking Cat Head BEHIND notebook card (face-centered, crown/scarf intact!)
      if (headImg) {
        var hh = 196;
        var hw = Math.round(hh * (headImg.naturalWidth / Math.max(1, headImg.naturalHeight)));
        if (hw > 270) {
          hw = 270;
          hh = Math.round(hw * (headImg.naturalHeight / Math.max(1, headImg.naturalWidth)));
        }
        var shiftXPoster = Math.round((state.portraitShiftXPx || 0) * 2.0);
        ctx.save();
        ctx.shadowColor = 'rgba(72, 50, 32, 0.18)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(headImg, Math.round((W - hw) * 0.5) + shiftXPoster, cardY - hh + 24, hw, hh);
        ctx.restore();
      }

      // 3. Hobonichi Dot-Grid Paper Card
      ctx.save();
      ctx.shadowColor = 'rgba(96, 70, 44, 0.14)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
      ctx.fillStyle = '#fcf8f0';
      ctx.fill();
      ctx.restore();

      ctx.save();
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
      ctx.clip();
      ctx.fillStyle = '#e2d4bf';
      for (var dx = cardX + 24; dx < cardX + cardW - 14; dx += 24) {
        for (var dy = cardY + 24; dy < cardY + cardH - 14; dy += 24) {
          ctx.beginPath();
          ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
      ctx.strokeStyle = '#e5d5be';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 4. Snug Color-Matched Plush Cat Paws OVER top border of notebook card
      if (!openNonCat) {
        var pawPal = getActivePawPalette();
        var spanPoster = Math.round((state.pawSpanPx || 72) * 1.9);
        [-1, 1].forEach(function (side) {
          ctx.save();
          ctx.translate(W * 0.5 + side * (spanPoster * 0.5 - 22), cardY + 3);
          ctx.rotate(side * 0.12);
          ctx.shadowColor = 'rgba(64, 44, 28, 0.24)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 4;
          ctx.beginPath();
          ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2);
          ctx.fillStyle = pawPal.fill;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = pawPal.stroke;
          ctx.stroke();
          ctx.shadowColor = 'transparent';
          ctx.beginPath();
          ctx.ellipse(-2, -4, 11, 4, 0, 0, Math.PI * 2);
          ctx.fillStyle = pawPal.sheen;
          ctx.globalAlpha = 0.45;
          ctx.fill();
          ctx.restore();
        });
      }

      // 5. Header title, date pill, companion sub & paw progress circles
      var fontUi = '"PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      ctx.fillStyle = '#543e2d';
      ctx.font = '700 42px ' + fontUi;
      ctx.fillText(dict.tabTitleToday, cardX + 42, cardY + 86);

      var dateText = formatHeaderDate(getTodayDate());
      ctx.font = '600 22px ' + fontUi;
      var dw = ctx.measureText(dateText).width + 34;
      roundRectPath(ctx, cardX + 42, cardY + 104, dw, 38, 19);
      ctx.fillStyle = '#efe4d4';
      ctx.fill();
      ctx.fillStyle = '#6e5541';
      ctx.fillText(dateText, cardX + 59, cardY + 130);

      var subName = state.petMeta.name || dict.breedNames[normalizeBreed(state.petMeta.breed)] || 'KuroCat';
      ctx.fillStyle = '#8a735d';
      ctx.fillText(fmt(dict.companionFmt, { name: subName }), cardX + 42 + dw + 14, cardY + 130);

      // Progress paw circles (top right)
      var filled = computeStampedCircleCount(doneCount, totalCount);
      for (var pc = 0; pc < 5; pc++) {
        var cx = cardX + cardW - 44 - (4 - pc) * 44;
        var cy = cardY + 72;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.fillStyle = pc < filled ? '#f6e7cf' : 'rgba(255,253,248,0.8)';
        ctx.fill();
        ctx.strokeStyle = pc < filled ? '#c58f54' : '#d8c8b3';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        if (pc < filled) {
          ctx.fillStyle = '#b97e42';
          ctx.font = '18px ' + fontUi;
          ctx.fillText('🐾', cx - 10, cy + 7);
        }
      }
      ctx.fillStyle = '#8a735d';
      ctx.font = '700 24px ' + fontUi;
      var fracTxt = doneCount + '/' + totalCount;
      ctx.fillText(fracTxt, cardX + cardW - 44 - ctx.measureText(fracTxt).width, cardY + 130);

      // 6. Sticky-Note Task Cards
      var washiMap = {
        matcha: { bg: '#e7f2de', tape: '#bdd5a8', pillBg: '#d4e5c7', pillInk: '#516444', ring: '#9fb28e' },
        apricot: { bg: '#fef0d8', tape: '#f0cf99', pillBg: '#f4ddb6', pillInk: '#82633a', ring: '#d0b286' },
        sakura: { bg: '#fce5e8', tape: '#f3bac3', pillBg: '#f7cfd6', pillInk: '#91505b', ring: '#d2a2aa' },
        sky: { bg: '#e2eff9', tape: '#b0cde7', pillBg: '#cde0ef', pillInk: '#5d748a', ring: '#9eb9d0' }
      };

      for (var ti = 0; ti < todayItems.length; ti++) {
        var it = todayItems[ti];
        var pal = washiMap[it.washi] || washiMap.matcha;
        var ty = listTop + ti * (rowH + 16);
        var tx = cardX + 44;
        var tw = cardW - 88;

        roundRectPath(ctx, tx, ty, tw, rowH, 22);
        ctx.fillStyle = pal.bg;
        ctx.fill();

        // Left washi tape strip
        roundRectPath(ctx, tx - 10, ty + 18, 20, rowH - 36, 4);
        ctx.fillStyle = pal.tape;
        ctx.fill();

        // Check circle / paw stamp
        ctx.beginPath();
        ctx.arc(tx + 44, ty + 46, 18, 0, Math.PI * 2);
        ctx.fillStyle = it.done ? 'rgba(255,252,246,0.92)' : 'rgba(255,253,248,0.6)';
        ctx.fill();
        ctx.strokeStyle = it.done ? '#aa845c' : pal.ring;
        ctx.lineWidth = 3;
        ctx.stroke();
        if (it.done) {
          ctx.fillStyle = '#a87747';
          ctx.font = '18px ' + fontUi;
          ctx.fillText('🐾', tx + 34, ty + 53);
        }

        // Title
        ctx.font = '600 26px ' + fontUi;
        ctx.fillStyle = it.done ? '#798997' : '#423326';
        var tTitle = it.title.length > 24 ? it.title.slice(0, 24) + '…' : it.title;
        ctx.fillText(tTitle, tx + 80, ty + 48);
        if (it.done) {
          var twTitle = ctx.measureText(tTitle).width;
          ctx.strokeStyle = 'rgba(121,137,151,0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(tx + 80, ty + 39);
          ctx.lineTo(tx + 80 + twTitle, ty + 39);
          ctx.stroke();
        }

        // Meta pill
        var metaStr = it.done
          ? dict.donePill
          : (dict.tags[it.tag] || dict.tags.life) + (it.dueTime ? ' · ⏰ ' + it.dueTime : '') + (it.repeat && it.repeat !== 'none' ? ' · 🔁 ' + dict.repeats[it.repeat] : '');
        ctx.font = '600 19px ' + fontUi;
        var mpw = ctx.measureText(metaStr).width + 26;
        roundRectPath(ctx, tx + 80, ty + 62, mpw, 29, 14);
        ctx.fillStyle = it.done ? 'rgba(188,206,222,0.56)' : pal.pillBg;
        ctx.fill();
        ctx.fillStyle = it.done ? '#697d8e' : pal.pillInk;
        ctx.fillText(metaStr, tx + 93, ty + 83);
      }

      // 7. Footer bar (streak + optional daily keystrokes + KuroCat brand stamp, zero overlap!)
      var footY = cardY + cardH - 28;
      ctx.font = '600 18px ' + fontUi;
      ctx.fillStyle = '#8a735d';
      var footLeft = state.locale === 'en'
        ? '🔥 ' + Math.max(1, state.streakDays || 1) + 'd streak · ' + Math.max(doneCount, state.totalCompletedEver || 0) + ' done'
        : '🔥 连续 ' + Math.max(1, state.streakDays || 1) + ' 天 · 累计 ' + Math.max(doneCount, state.totalCompletedEver || 0) + ' 件';
      if (keysToday > 0) {
        footLeft += (state.locale === 'en' ? '  ·  ⌨️ ' : '  ·  ⌨️ 今日 ') + keysToday.toLocaleString() + (state.locale === 'en' ? ' keys' : ' 次');
      }
      var brand = 'KuroCat · 喵喵手账待办';
      var leftW = ctx.measureText(footLeft).width;
      var brandW = ctx.measureText(brand).width;
      if (leftW + brandW + 32 > cardW - 88) {
        ctx.fillText(footLeft, cardX + 44, footY - 14);
        ctx.fillStyle = '#b09a82';
        ctx.fillText(brand, cardX + cardW - 44 - brandW, footY + 10);
      } else {
        ctx.fillText(footLeft, cardX + 44, footY);
        ctx.fillStyle = '#b09a82';
        ctx.fillText(brand, cardX + cardW - 44 - brandW, footY);
      }

      return c.toDataURL('image/png');
    });
  }

  function openExportModal() {
    var dict = t();
    var modal = document.getElementById('export-modal');
    var imgEl = document.getElementById('poster-preview-img');
    var titleEl = document.getElementById('export-title');
    var copyBtn = document.getElementById('btn-copy-poster');
    var saveBtn = document.getElementById('btn-save-poster');
    var mdBtn = document.getElementById('btn-export-md');
    if (!modal) return;
    if (titleEl) titleEl.textContent = dict.exportTitle;
    if (copyBtn) copyBtn.textContent = dict.copyPosterBtn;
    if (saveBtn) saveBtn.textContent = dict.savePosterBtn;
    if (mdBtn) mdBtn.textContent = dict.exportMdBtn;

    state.exportOpen = true;
    modal.hidden = false;
    Sfx.tap();
    buildPosterDataUrl().then(function (dataUrl) {
      state.exportPosterDataUrl = dataUrl || '';
      if (imgEl && dataUrl) imgEl.src = dataUrl;
    });
  }

  function closeExportModal() {
    var modal = document.getElementById('export-modal');
    state.exportOpen = false;
    if (modal) modal.hidden = true;
  }

  function triggerBrowserDownload(href, filename) {
    var a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function copyPosterImage() {
    var dict = t();
    var url = state.exportPosterDataUrl;
    if (!url) return;
    Sfx.stamp();
    if (SDK && SDK.image && typeof SDK.image.copyPng === 'function') {
      void SDK.image.copyPng(url).then(function () {
        showToast(dict.copiedPosterToast);
      }).catch(function () {
        triggerBrowserDownload(url, 'KuroCat-Todo-' + getTodayKey() + '.png');
        showToast(dict.savedPosterToast);
      });
      return;
    }
    triggerBrowserDownload(url, 'KuroCat-Todo-' + getTodayKey() + '.png');
    showToast(dict.savedPosterToast);
  }

  function savePosterImage() {
    var dict = t();
    var url = state.exportPosterDataUrl;
    if (!url) return;
    var fname = 'KuroCat-Todo-' + getTodayKey() + '.png';
    Sfx.stamp();
    if (SDK && SDK.image && typeof SDK.image.savePng === 'function') {
      void SDK.image.savePng(url, fname).then(function () {
        showToast(dict.savedPosterToast);
      }).catch(function () {
        triggerBrowserDownload(url, fname);
        showToast(dict.savedPosterToast);
      });
      return;
    }
    triggerBrowserDownload(url, fname);
    showToast(dict.savedPosterToast);
  }

  function buildMarkdownReport() {
    var dict = t();
    var today = getTodayKey();
    var todayItems = getTodayTasks();
    var doneItems = todayItems.filter(function (x) { return x.done; });
    var todoItems = todayItems.filter(function (x) { return !x.done; });
    var futureItems = getFutureTasks().slice(0, 8);
    var lines = [];
    lines.push('# 🐾 ' + today + ' ' + dict.tabTitleToday + ' (' + doneItems.length + '/' + todayItems.length + ')');
    lines.push('');
    var metaLine = '> 🔥 ' + fmt(dict.streakFmt, { d: Math.max(1, state.streakDays || 1), t: Math.max(doneItems.length, state.totalCompletedEver || 0) });
    if (state.todayKeys > 0) metaLine += ' · ' + fmt(dict.typingStatFmt, { n: state.todayKeys.toLocaleString() });
    lines.push(metaLine);
    lines.push('');
    lines.push('## ✅ ' + dict.tabDone);
    if (doneItems.length === 0) {
      lines.push('- (none)');
    } else {
      for (var i = 0; i < doneItems.length; i++) {
        var d = doneItems[i];
        var dMeta = d.repeat && d.repeat !== 'none' ? ' (`🔁 ' + dict.repeats[d.repeat] + '`)' : '';
        lines.push('- [x] ' + d.title + dMeta);
      }
    }
    lines.push('');
    lines.push('## ⏳ ' + dict.tabToday);
    if (todoItems.length === 0) {
      lines.push('- ✨ ' + dict.dockAllDone);
    } else {
      for (var j = 0; j < todoItems.length; j++) {
        var p = todoItems[j];
        var pMeta = (p.pinned ? ' ⭐' : '') + (p.dueTime ? ' `⏰ ' + p.dueTime + '`' : '');
        lines.push('- [ ] ' + p.title + pMeta);
      }
    }
    if (futureItems.length > 0) {
      lines.push('');
      lines.push('## 📅 ' + dict.tabPlanned);
      for (var f = 0; f < futureItems.length; f++) {
        lines.push('- [ ] [' + futureItems[f].dueDate + '] ' + futureItems[f].title);
      }
    }
    lines.push('');
    lines.push('---');
    lines.push('_Generated by KuroCat · Meow Stationery Todo_');
    return lines.join('\n');
  }

  function exportMarkdownReport() {
    var dict = t();
    var md = buildMarkdownReport();
    var fname = 'KuroCat-Todo-' + getTodayKey() + '.md';
    Sfx.stamp();
    if (SDK && SDK.file && typeof SDK.file.saveText === 'function') {
      void SDK.file.saveText({
        title: dict.exportMdBtn,
        defaultName: fname,
        extensions: ['md', 'txt'],
        content: md
      }).then(function () {
        showToast(dict.exportedMdToast);
      }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).catch(function () {});
    }
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var objUrl = URL.createObjectURL(blob);
    triggerBrowserDownload(objUrl, fname);
    window.setTimeout(function () { URL.revokeObjectURL(objUrl); }, 2000);
    showToast(dict.exportedMdToast);
  }

  function renderTabs() {
    var dict = t();
    var lblToday = document.getElementById('tab-label-today');
    var lblPlanned = document.getElementById('tab-label-planned');
    var lblDone = document.getElementById('tab-label-done');
    if (lblToday) lblToday.textContent = dict.tabToday;
    if (lblPlanned) lblPlanned.textContent = dict.tabPlanned;
    if (lblDone) lblDone.textContent = dict.tabDone;

    var tabBtns = document.querySelectorAll('.tab-item');
    for (var i = 0; i < tabBtns.length; i++) {
      var btn = tabBtns[i];
      var active = btn.getAttribute('data-tab') === state.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function renderAll() {
    recordTodayHistory();
    renderHeader();
    renderBanners();
    renderQuickAdd();
    renderDoneToolbar();
    renderMonthCalendar();
    renderTaskList();
    renderTabs();
  }

  // =========================================================================
  // Event Binding
  // =========================================================================

  function bindEvents() {
    // Pet the peeking character
    var peeker = document.getElementById('peeker-stage');
    if (peeker) {
      var petAction = function () {
        Sfx.purr();
        triggerPeekerMotion('happy');
        notifyPetReact('happy', 1600);
      };
      peeker.addEventListener('click', petAction);
      peeker.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          petAction();
        }
      });
    }

    // Mute SFX toggle
    var sfxBtn = document.getElementById('sfx-btn');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', function () {
        state.muted = !state.muted;
        if (!state.muted) Sfx.tap();
        saveState();
        renderHeader();
      });
    }

    // Tag cycle button on left of quick-add input
    var tagCycleBtn = document.getElementById('tag-cycle-btn');
    if (tagCycleBtn) {
      tagCycleBtn.addEventListener('click', function () {
        var idx = TAG_ORDER.indexOf(state.draftTag);
        var nextTag = TAG_ORDER[(idx + 1) % TAG_ORDER.length];
        state.draftTag = nextTag;
        if (!state.draftWashiLocked) {
          state.draftWashi = TAG_DEFAULT_WASHI[nextTag] || 'matcha';
        }
        state.optionsOpen = true;
        Sfx.tap();
        renderQuickAdd();
      });
    }

    // Quick-add input & submit
    var quickInput = document.getElementById('quick-input');
    var quickWrap = document.getElementById('quick-add-wrap');
    if (quickInput) {
      quickInput.addEventListener('focus', function () {
        if (!state.optionsOpen) {
          state.optionsOpen = true;
          renderQuickAdd();
        }
      });
      quickInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          addTaskFromDraft();
        } else if (ev.key === 'Escape') {
          state.optionsOpen = false;
          quickInput.blur();
          renderQuickAdd();
        }
      });
    }

    var quickAddBtn = document.getElementById('quick-add-btn');
    if (quickAddBtn) {
      quickAddBtn.addEventListener('click', function () {
        addTaskFromDraft();
      });
    }

    // Close inline options when clicking outside quick-add-wrap
    document.addEventListener('mousedown', function (ev) {
      if (!state.optionsOpen || !quickWrap) return;
      if (!quickWrap.contains(ev.target)) {
        state.optionsOpen = false;
        renderQuickAdd();
      }
    });

    // Date & Time quick selectors
    var btnToday = document.getElementById('opt-date-today');
    var btnTomorrow = document.getElementById('opt-date-tomorrow');
    var dateInput = document.getElementById('opt-date-input');
    var timeInput = document.getElementById('opt-time-input');

    if (btnToday) {
      btnToday.addEventListener('click', function () {
        state.draftDateMode = 'today';
        Sfx.tap();
        renderQuickAdd();
      });
    }
    if (btnTomorrow) {
      btnTomorrow.addEventListener('click', function () {
        state.draftDateMode = 'tomorrow';
        Sfx.tap();
        renderQuickAdd();
      });
    }
    if (dateInput) {
      dateInput.addEventListener('change', function () {
        if (dateInput.value) {
          state.draftDateMode = 'custom';
          state.draftCustomDate = dateInput.value;
          Sfx.tap();
          renderQuickAdd();
        }
      });
    }
    if (timeInput) {
      timeInput.addEventListener('change', function () {
        state.draftTime = timeInput.value || '';
      });
    }

    // Carry-over overdue button
    var carryBtn = document.getElementById('btn-carry-overdue');
    if (carryBtn) {
      carryBtn.addEventListener('click', carryOverOverdueTasks);
    }

    // Clear completed button
    var clearBtn = document.getElementById('btn-clear-done');
    if (clearBtn) {
      clearBtn.addEventListener('click', clearAllCompleted);
    }

    // Feed real cat treat reward button
    var feedBtn = document.getElementById('btn-feed-treat');
    if (feedBtn) {
      feedBtn.addEventListener('click', feedTodayRewardTreat);
    }

    // Monthly Paw Calendar toggle & navigation
    var calToggle = document.getElementById('btn-toggle-cal');
    if (calToggle) {
      calToggle.addEventListener('click', function () {
        state.calOpen = !state.calOpen;
        Sfx.tap();
        renderMonthCalendar();
      });
    }
    var calPrev = document.getElementById('cal-prev');
    if (calPrev) {
      calPrev.addEventListener('click', function () {
        state.calMonth -= 1;
        if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; }
        Sfx.tap();
        renderMonthCalendar();
      });
    }
    var calNext = document.getElementById('cal-next');
    if (calNext) {
      calNext.addEventListener('click', function () {
        state.calMonth += 1;
        if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; }
        Sfx.tap();
        renderMonthCalendar();
      });
    }
    var calClear = document.getElementById('cal-filter-clear');
    if (calClear) {
      calClear.addEventListener('click', function () {
        state.calFilterDay = '';
        Sfx.tap();
        renderMonthCalendar();
        renderTaskList();
      });
    }

    // Export Poster & Markdown Modal
    var exportBtn = document.getElementById('export-btn');
    if (exportBtn) exportBtn.addEventListener('click', openExportModal);
    var exportClose = document.getElementById('export-close');
    if (exportClose) exportClose.addEventListener('click', closeExportModal);
    var exportModal = document.getElementById('export-modal');
    if (exportModal) {
      exportModal.addEventListener('click', function (ev) {
        if (ev.target === exportModal) closeExportModal();
      });
    }
    var copyPosterBtn = document.getElementById('btn-copy-poster');
    if (copyPosterBtn) copyPosterBtn.addEventListener('click', copyPosterImage);
    var savePosterBtn = document.getElementById('btn-save-poster');
    if (savePosterBtn) savePosterBtn.addEventListener('click', savePosterImage);
    var exportMdBtn = document.getElementById('btn-export-md');
    if (exportMdBtn) exportMdBtn.addEventListener('click', exportMarkdownReport);

    // Bottom 3-tab switcher
    var tabBtns = document.querySelectorAll('.tab-item');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var nextTab = btn.getAttribute('data-tab');
          if (!nextTab || nextTab === state.tab) return;
          state.tab = nextTab;
          state.optionsOpen = false;
          state.confirmClearDone = false;
          state.editingId = null;
          state.editDraft = null;
          state.draftDateMode = nextTab === 'planned' ? 'tomorrow' : 'today';
          Sfx.tap();
          renderAll();
        });
      })(tabBtns[i]);
    }
  }

  // =========================================================================
  // Bootstrap
  // =========================================================================

  function bootstrap() {
    bindEvents();
    initPeekerTilt();

    var readyPromise = SDK && typeof SDK.ready === 'function'
      ? SDK.ready().catch(function () { return null; })
      : Promise.resolve(null);

    readyPromise.then(function (init) {
      if (init && typeof init.locale === 'string') {
        state.locale = init.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
      } else if (typeof navigator !== 'undefined' && navigator.language) {
        state.locale = navigator.language.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
      }
      if (init && init.petMeta) {
        applyPetMeta(init.petMeta);
      }

      // Kick off instant live pet resolution immediately in parallel with storage load!
      var visualsPromise = resolvePetVisuals(Boolean(init && init.petMeta));

      // Live skin / accessory switch listener
      if (SDK && SDK.pet && typeof SDK.pet.on === 'function') {
        try {
          SDK.pet.on('pet-changed', function (nextMeta) {
            applyPetMeta(nextMeta);
            void resolvePetVisuals(true);
          });
        } catch (_e) {
          // ignore
        }
      }

      return storageGet(STORE_KEY).then(function (saved) {
        if (saved && typeof saved === 'object' && Array.isArray(saved.tasks)) {
          state.muted = Boolean(saved.muted);
          state.streakDays = typeof saved.streakDays === 'number' ? saved.streakDays : 1;
          state.lastCompletedDay = typeof saved.lastCompletedDay === 'string' ? saved.lastCompletedDay : '';
          state.totalCompletedEver = typeof saved.totalCompletedEver === 'number' ? saved.totalCompletedEver : 0;
          state.treatRewardedDays = saved.treatRewardedDays && typeof saved.treatRewardedDays === 'object' ? saved.treatRewardedDays : {};
          state.dailyHistory = saved.dailyHistory && typeof saved.dailyHistory === 'object' ? saved.dailyHistory : {};
          state.tasks = saved.tasks;
        } else {
          state.tasks = createStarterTasks();
          state.streakDays = 3;
          state.lastCompletedDay = getTodayKey();
          state.totalCompletedEver = 11;
          state.dailyHistory = seedStarterHistory();
          saveState();
        }
        ensureRecurringForToday();
        recordTodayHistory();
        renderAll();
        scheduleReminderSync();

        // Background 20s ticker for in-window due reminders & midnight recurring rollover
        window.setInterval(function () {
          if (ensureRecurringForToday()) {
            renderAll();
          }
          checkDueRemindersInWindow();
        }, 20000);

        return visualsPromise;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
