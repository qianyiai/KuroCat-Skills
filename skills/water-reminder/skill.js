(function () {
  'use strict';

  var STORE_KEY = 'hydro.v1';
  var MAX_HISTORY_DAYS = 95;
  var RING_LEN = 326.7;
  var QUIET_START_HOUR = 23;
  var QUIET_END_HOUR = 8;
  var MIN_CONFIRM_MS = 900;
  var MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;
  // 到点后如果一直没打卡，就按这个间隔反复催，直到喝了或达标。
  // 只是让提醒"别错过"，不进账本、不影响计时基准。5 分钟 = 气泡消失后
  // 还有几分钟安静，不至于变成骚扰。
  var RENUDGE_MS = 5 * 60 * 1000;
  // 宿主托管提醒（KuroCat v5.2.5 / Skill API v2）：关窗后由宿主按 interval 规则在桌宠头顶气泡催水。
  // 窗口开着时：到点那一次交给宿主响，窗口这边只做卡内动画；5 分钟追催仍由卡内发。
  var HOST_RULE_ID = 'water-nudge';
  var HOST_FRESH_MS = 75 * 1000;

  // 心跳：每 60 秒落一次盘，用来判断"上次窗口是不是被关掉了"。
  // 只写一个时间戳，不动账本，也不影响计时。
  var HEARTBEAT_MS = 60 * 1000;
  var GAP_MIN_MS = 15 * 60 * 1000;
  // 历史区间：7 天用柱状，30/90 天用热力格，27 格一行也塞得下。
  var HISTORY_RANGES = [7, 30, 90];
  // 徽章是按「本地已有记录」推出来的，解锁时间落盘后就一直留着：
  // 断签、清空某天、换目标都不会把已经拿到的徽章收回去。
  var BADGE_ORDER = [
    'first', 'goal', 'dawn', 'night', 'sip', 's3',
    's7', 's30', 'weekend', 'cups100', 'quiet', 'steady'
  ];
  // 这两枚达成前不显示真身，只在墙上留一个问号
  var SECRET_BADGES = ['quiet', 'steady'];
  var ARM_MS = 2600;

  var I18N = {
    zh: {
      appName: '猫猫催水',
      addCup: '干了一杯 {n} ml',
      addHalf: '只抿一口',
      undo: '这杯不算',
      remindTitle: '猫猫催水',
      remindOff: '猫猫不催了',
      remindQuiet: '猫猫也睡了',
      remindQuietMeta: '08:00 再催',
      remindDue: '猫猫来催了',
      remindDueMeta: '杯子空着呢',
      remindMet: '猫猫下班了',
      remindMetMeta: '明天再催你',
      remindNext: '{m} 分钟后',
      hostRemindTitle: '该喝水啦',
      hostRemindSub: '{ml} / {goal} ml · 点开记一杯',
      hostRemindAction: '记一杯',
      dockUnit: '杯',
      dockDue: '该喝了',
      dockMet: '达标',
      intervalFmt: '{n} 分钟',
      intervalLabel: '多久催一次',
      detailsTitle: '今天的账本',
      detailsEmpty: '杯子干净得像新的',
      detailsFmt: '{n} 次 · {ml} ml',
      detailsNote: '关窗后由宿主在桌宠头顶继续催 · 23:00–08:00 静音',
      remindOffArm: '关了就不催了。再点一次真关。',
      gapNotice: '窗口关了 {m} 分钟，猫猫在窗外也喊过你了',
      streakFmt: '连喝 {n} 天，猫猫服气',
      streakZero: '今天还没喝够',
      cupsFmt: '{d} / {t} 杯',
      cupNote: '一杯 {n} ml',
      timelineTitle: '今天几点喝的',
      timelineEmpty: '杯子一天没动，猫猫都替你渴',
      timelineSpan: '{a} → {b}',
      timelineOne: '{t}',
      historyTitleFmt: '最近 {n} 天',
      historyAvgFmt: '日均 {ml} ml',
      rangeFmt: '{n} 天',
      heatLess: '少',
      badgeShort: '徽章',
      badgeWall: '猫猫的徽章',
      badgeCount: '{n} / {t}',
      badgeLocked: '还没解锁',
      badgeUnlockedAt: '{d} 解锁',
      badgeNew: '解锁徽章 · {name}',
      badgePoster: '徽章 {n} / {t}',
      badgeList: {
        first: { name: '第一口', cond: '记下第一次喝水', emoji: '🐾' },
        goal: { name: '达标日', cond: '一天喝够目标', emoji: '🎯' },
        dawn: { name: '早起一口', cond: '09:00 前喝下第一口', emoji: '🌅' },
        night: { name: '夜猫补水', cond: '22:00 后还记得喝水', emoji: '🌙' },
        sip: { name: '小口慢饮', cond: '「只抿一口」累计 20 次', emoji: '🍵' },
        s3: { name: '连喝三天', cond: '连续 3 天达标', emoji: '🔥' },
        s7: { name: '一周不断', cond: '连续 7 天达标', emoji: '🏆' },
        s30: { name: '不断一月', cond: '连续 30 天达标', emoji: '👑' },
        weekend: { name: '周末也喝', cond: '周末在家也记了一笔', emoji: '🏖' },
        cups100: { name: '一百杯', cond: '累计喝满 100 杯', emoji: '💯' },
        quiet: { name: '猫猫没催过你', cond: '连续 5 天都赶在到点前主动喝', emoji: '🤫' },
        steady: { name: '一整天匀速', cond: '单日 4 次以上，间隔都不超过 3 小时', emoji: '⏳' }
      },
      badgeSecret: '隐藏徽章',
      badgeSecretCond: '达成后揭晓',
      gapTip: '点一下补记',
      pickHint: '补几杯？',
      pickDone: '好了',
      weekendCups: '{n} 杯',
      weekendDone: '{d}补了 {n} 杯',
      weekendCleared: '{d}的补记清掉了',
      dowLabels: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
      privacy: '🔒 只记喝水 · 不联网 · 不看你键盘',
      copy: '复制战绩图',
      save: '保存战绩图到桌面',
      copied: '战绩图复制好了，去群里显摆吧',
      saved: '存好了：{path}',
      copyFail: '没复制成，再点一次？',
      saveFail: '没存成，再点一次？',
      undoOk: '这杯不算，记错了',
      undoEmpty: '没东西可撤，先喝一口',
      resetOk: '今天重新开始',
      clearOk: '账本清空了，猫猫失忆了',
      goalLabel: '一天喝够',
      cupLabel: '一杯多少',
      resetToday: '今天重来',
      clearHistory: '全清了',
      resetArm: '再点一下确认',
      clearArm: '再点一下确认',
      armHint: '{s} 秒内再点一次',
      settingsTitle: '猫猫的规矩',
      backToMain: '回到主界面',
      goalMet: '今日达标，猫猫原地转圈 🎉',
      sipLine: '咕嘟——猫猫看着呢',
      demoNote: '这是示例数据，装上桌面端就能看见自家猫',
      posterTitle: '猫猫的补水报告',
      posterLocal: 'KuroCat · 只记在本地 · 不联网',
      weekdays: ['日', '一', '二', '三', '四', '五', '六'],
      quoteGoal: [
        '今天的水分，够猫猫羡慕一整晚。',
        '满格收工，猫猫批准你摸鱼。',
        '喝够了，猫都想跟你换身体。',
        '目标达成，猫猫今天无话可说。',
        '这一整天的水，喝得很体面。',
        '喝完收工，猫猫给你让出键盘。'
      ],
      quoteLate: [
        '下午三点了杯子还满着，猫猫已经翻白眼。',
        '这个点才喝第一口，猫猫替你着急。',
        '水没喝上，白眼先翻完了。',
        '拖到下午，进度条还在装死。',
        '再晚点，今天就只能算半场。',
        '一天过去大半，杯子才刚开口。'
      ],
      quoteEmpty: [
        '杯子空的，猫猫的眼神也是空的。',
        '一口没喝，猫猫表示：你在逗我？',
        '这只杯子今天唯一的用途是占地方。',
        '一天没动，杯子都快不认识你了。',
        '杯子干干净净，猫猫很不高兴。',
        '铁打的杯子，流水的一天。'
      ],
      quoteGood: [
        '喝得不急不慢，猫猫勉强认可。',
        '节奏在线，猫猫尾巴跟着打拍子。',
        '照这个速度，今天能体面收场。',
        '喝得挺稳，猫猫挑不出毛病。',
        '细水长流，猫猫点头。',
        '保持这个速度，猫猫就不唠叨了。'
      ],
      quoteNight: [
        '这个点就别灌了，明早猫猫再催。',
        '夜深了，杯子放下，人也放下。',
        '猫已经睡了，你也该睡了。',
        '今天到此为止，明天重新开始。',
        '睡前别喝水，猫猫不想半夜叫你。',
        '灯关了，杯子也歇了。'
      ],
      bubbles: {
        start: [
          '杯子从早上坐到现在，比猫还稳',
          '猫猫都喝了三轮，你还没动杯子',
          '先喝一口，猫猫就让你继续敲',
          '水杯在这儿，你看它一眼行吗',
          '猫猫盯着杯子，杯子盯着你',
          '开工到现在，杯子还是满的',
          '猫猫把爪子搭在杯子上，等你表态',
          '这杯水在等你，别让它等太久'
        ],
        low: [
          '才喝这么点，猫猫都替你渴',
          '键盘敲得飞起，水一口没动',
          '杯子轻得能飘起来，端起来喝',
          '猫猫把水推过来了，就一口',
          '再不动杯子，猫猫要踩键盘了',
          '喝两口就想跑？猫猫记着呢',
          '杯子还剩大半，猫猫叹了口气',
          '别光敲字，手上也进点水'
        ],
        mid: [
          '喝到一半了，猫猫尾巴开始摇',
          '节奏对了，猫猫给你鼓个掌',
          '进度条动了，猫猫不翻白眼了',
          '就差一点，别在终点前摆烂',
          '过半了，猫猫开始给你加油',
          '一半了，剩下的猫猫陪你喝',
          '走到一半，别在这儿停下'
        ],
        met: [
          '达标！今天的水够养一条鱼',
          '水喝够了，猫猫赏你一个头锤',
          '满格！猫猫今天不催你了',
          '今日收工，猫猫先去睡了',
          '喝满了，猫猫把水壶收起来了',
          '今天的水够了，猫猫很满意',
          '目标达成，猫猫趴下晒肚皮'
        ],
        due: [
          '喵——杯子空了，续上',
          '猫猫把杯子推到你手边了',
          '再拖下去，猫猫要拆键盘了',
          '该喝水了，别装没看见猫',
          '时间到了，杯子还空着',
          '猫猫敲了敲杯子，提醒你一下',
          '一口水，两秒钟，猫猫等着'
        ],
        night: [
          '这个点喝水，明天眼睛会肿',
          '猫猫已经窝好了，你也别灌了',
          '夜里不催水，只催你睡觉',
          '杯子先放下，明天再补',
          '猫都睡了，你也快点',
          '半夜这杯水，留给明天'
        ]
      }
    },
    en: {
      appName: 'Sip & Purr',
      addCup: 'Down {n} ml',
      addHalf: 'Just a sip',
      undo: 'That did not count',
      remindTitle: 'Cat on duty',
      remindOff: 'Cat is napping',
      remindQuiet: 'Cat is asleep too',
      remindQuietMeta: 'back at 08:00',
      remindDue: 'Cat says sip',
      remindDueMeta: 'cup is empty',
      remindMet: 'Cat is off duty',
      remindMetMeta: 'back tomorrow',
      remindNext: 'in {m} min',
      hostRemindTitle: 'Time for a sip',
      hostRemindSub: '{ml} / {goal} ml · open to log a glass',
      hostRemindAction: 'Log a glass',
      dockUnit: 'cups',
      dockDue: 'time to sip',
      dockMet: 'goal met',
      intervalFmt: '{n} min',
      intervalLabel: 'Nudge every',
      detailsTitle: 'Today\u2019s ledger',
      detailsEmpty: 'Cup is untouched, like new',
      detailsFmt: '{n} sips · {ml} ml',
      detailsNote: 'Host keeps nudging from the cat once the card closes · quiet 23:00–08:00',
      remindOffArm: 'Nudges stop here. Tap again to really turn off.',
      gapNotice: 'Window was closed for {m} min — the cat also nudged you from outside',
      streakFmt: '{n}-day streak — cat approves',
      streakZero: 'Not enough yet today',
      cupsFmt: '{d} / {t} cups',
      cupNote: '{n} ml a cup',
      timelineTitle: 'When you sipped',
      timelineEmpty: 'The cup has not moved all day. The cat is judging.',
      timelineSpan: '{a} → {b}',
      timelineOne: '{t}',
      historyTitleFmt: 'Last {n} days',
      historyAvgFmt: '{ml} ml a day',
      rangeFmt: '{n}d',
      heatLess: 'less',
      badgeShort: 'Badges',
      badgeWall: "Cat's badges",
      badgeCount: '{n} / {t}',
      badgeLocked: 'Still locked',
      badgeUnlockedAt: 'unlocked {d}',
      badgeNew: 'Badge unlocked · {name}',
      badgePoster: 'Badges {n} / {t}',
      badgeList: {
        first: { name: 'First Sip', cond: 'Log your very first glass', emoji: '🐾' },
        goal: { name: 'Goal Day', cond: 'Hit your daily goal', emoji: '🎯' },
        dawn: { name: 'Early Sip', cond: 'First sip before 09:00', emoji: '🌅' },
        night: { name: 'Night Cat', cond: 'Still sipping after 22:00', emoji: '🌙' },
        sip: { name: 'Slow Sipper', cond: '20 little sips in total', emoji: '🍵' },
        s3: { name: '3-Day Run', cond: '3 days in a row on goal', emoji: '🔥' },
        s7: { name: 'Full Week', cond: '7 days in a row on goal', emoji: '🏆' },
        s30: { name: 'Whole Month', cond: '30 days in a row on goal', emoji: '👑' },
        weekend: { name: 'Weekend Sip', cond: 'Logged a glass at home', emoji: '🏖' },
        cups100: { name: 'Hundred Cups', cond: '100 glasses in total', emoji: '💯' },
        quiet: { name: 'No Nags Needed', cond: 'Drank ahead of the timer 5 days straight', emoji: '🤫' },
        steady: { name: 'Even Pace', cond: '4+ glasses a day, never over 3h apart', emoji: '⏳' }
      },
      badgeSecret: 'Hidden badge',
      badgeSecretCond: 'Revealed once earned',
      gapTip: 'Tap to backfill',
      pickHint: 'How many cups?',
      pickDone: 'Done',
      weekendCups: '{n} cup',
      weekendDone: 'Backfilled {d}: {n} cup',
      weekendCleared: 'Cleared the backfill for {d}',
      dowLabels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      privacy: '🔒 Water logs only · No network · No keystrokes',
      copy: 'Copy score card',
      save: 'Save to desktop',
      copied: 'Score card copied — go show it off',
      saved: 'Saved: {path}',
      copyFail: 'Did not copy. Try again?',
      saveFail: 'Did not save. Try again?',
      undoOk: 'That sip did not count',
      undoEmpty: 'Nothing to undo — take a sip first',
      resetOk: 'Today starts over',
      clearOk: 'Ledger wiped. The cat forgot everything.',
      goalLabel: 'Daily target',
      cupLabel: 'Cup size',
      resetToday: 'Restart today',
      clearHistory: 'Wipe it all',
      resetArm: 'Tap again',
      clearArm: 'Tap again',
      armHint: 'Tap again within {s}s',
      settingsTitle: 'House rules',
      backToMain: 'Back to card',
      goalMet: 'Goal hit — the cat is spinning 🎉',
      sipLine: 'Glug. The cat is watching.',
      demoNote: 'Sample data — install the desktop app to see your own cat',
      posterTitle: 'The Cat\u2019s Hydration Report',
      posterLocal: 'KuroCat · logs stay local · no network',
      weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      quoteGoal: [
        'Hydrated enough to make a cat jealous.',
        'Full bar. The cat approves an afternoon of slacking.',
        'Enough water to trade bodies with a cat.',
        'Goal reached. The cat has nothing to add.',
        'A whole day of water, done properly.',
        'Finished. The cat hands back the keyboard.'
      ],
      quoteLate: [
        '3 p.m. and the cup is still full. The cat is done with you.',
        'First sip this late? The cat is worried.',
        'No water, all side-eye.',
        'Delayed to the afternoon, the bar is still fake.',
        'Any later and today only counts half.',
        'Most of the day gone, cup just opened.'
      ],
      quoteEmpty: [
        'Empty cup, empty stare.',
        'Not one sip. The cat says: seriously?',
        'This cup is furniture today.',
        'Untouched all day. The cup barely knows you.',
        'Spotless cup. Unhappy cat.',
        'Iron cup, running day.'
      ],
      quoteGood: [
        'Steady sipping. The cat reluctantly approves.',
        'Good rhythm — tail is keeping time.',
        'At this pace, today ends with dignity.',
        'Consistent. The cat finds no fault.',
        'Slow and steady. The cat nods.',
        'Keep this up and the nagging stops.'
      ],
      quoteNight: [
        'Stop chugging. The cat will nag you at dawn.',
        'It is late. Put the cup down, and yourself too.',
        'The cat is asleep. You should be too.',
        'That is it for today. Start again tomorrow.',
        'No water before bed. The cat will not wake you.',
        'Lights off. The cup rests too.'
      ],
      bubbles: {
        start: [
          'That cup has not moved since morning',
          'The cat is on round three. You? Zero.',
          'One sip and the cat lets you keep typing',
          'The cup is right there. Look at it.',
          'Cat stares at cup. Cup stares at you.',
          'Still full since you sat down',
          'The cat has a paw on the cup, waiting',
          'This water is waiting. Do not keep it long.'
        ],
        low: [
          'Barely a sip. The cat is thirsty for you',
          'Keys are flying, water is not',
          'The cup is so light it could float',
          'The cat pushed the water over. One sip.',
          'Two sips and you run? The cat remembers.',
          'Still mostly full. The cat sighed.',
          'Type less, drink more.'
        ],
        mid: [
          'Halfway there — tail is wagging',
          'Good rhythm. The cat claps once.',
          'The bar moved. The cat stopped judging.',
          'Almost there. Do not slack at the finish.',
          'Past the middle. The cat starts cheering.',
          'Half done. Finish it with the cat.'
        ],
        met: [
          'Goal hit — enough water to raise a fish',
          'Fully hydrated. Head-bump earned.',
          'Full bar. The cat will not nag today.',
          'Day done. The cat is off to nap.',
          'Full glass. The cat put the bottle away.',
          'Enough water. The cat is satisfied.',
          'Goal reached. The cat rolls over.'
        ],
        due: [
          'Meow — cup is empty, refill it',
          'The cat pushed the cup to your hand',
          'Keep stalling and the keyboard gets it',
          'Time to sip. Do not pretend you cannot see the cat.',
          'Time is up and the cup is still empty',
          'The cat tapped the cup as a reminder',
          'One sip, two seconds. The cat is waiting.'
        ],
        night: [
          'Water this late and your eyes will pay',
          'The cat is curled up. Do not chug.',
          'No water nagging at night — only sleep nagging',
          'Put the cup down. Refill tomorrow.',
          'The cat sleeps. You should too.',
          'Save that glass for tomorrow'
        ]
      }
    }
  };

  var GOAL_PRESETS = [1200, 1600, 2000, 2500, 3000];
  var CUP_PRESETS = [150, 200, 250, 300];
  var INTERVAL_PRESETS = [30, 45, 60, 90];

  var state = {
    lang: 'zh',
    host: false,
    prefs: { goalMl: 2000, cupMl: 250, reminderEnabled: true, intervalMin: 45, historyRange: 7 },
    days: {},
    today: '',
    startedAt: Date.now(),
    lastActionAt: Date.now(),
    lastNudgeAt: 0,
    hbAt: 0,
    catUrl: '',
    petMeta: null,
    view: 'main',
    toastTimer: null,
    tickTimer: null,
    sipTimer: null,
    armKey: '',
    armAt: 0,
    armTimer: null,
    lastBubble: '',
    badges: {},
    badgeSel: '',
    badgePulse: '',
    pickKey: '',
    trackFrom: '',
    hostSig: '',
    hostRuleOn: false,
    hostFiredAt: 0
  };

  function $(id) {
    return document.getElementById(id);
  }

  function dict() {
    return I18N[state.lang] || I18N.zh;
  }

  function fmt(tpl, map) {
    var out = tpl;
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        out = out.split('{' + k + '}').join(String(map[k]));
      }
    }
    return out;
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function num(n) {
    var v = Math.max(0, Math.round(Number(n) || 0));
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function shiftKey(key, delta) {
    var p = key.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + delta);
    return dateKey(d);
  }

  function clockHM(d) {
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function weekdayOf(key) {
    var p = String(key || '').split('-');
    if (p.length !== 3) return -1;
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
  }

  // 徽章上的日期只要「月-日」，年份在徽章语境里没人关心
  function shortDate(key) {
    var p = String(key || '').split('-');
    return p.length === 3 ? p[1] + '-' + p[2] : String(key || '');
  }

  function goalMl() {
    return clamp(Number(state.prefs.goalMl) || 2000, 500, 6000);
  }

  function cupMl() {
    return clamp(Number(state.prefs.cupMl) || 250, 50, 1000);
  }

  function cupCount() {
    return clamp(Math.round(goalMl() / cupMl()), 1, 24);
  }

  function ensureDay() {
    if (!state.days[state.today] || typeof state.days[state.today] !== 'object') {
      state.days[state.today] = { ml: 0, log: [] };
    }
    var d = state.days[state.today];
    if (!Array.isArray(d.log)) d.log = [];
    d.ml = Math.max(0, Number(d.ml) || 0);
    return d;
  }

  function pruneDays() {
    var keys = Object.keys(state.days).sort();
    var limit = MAX_HISTORY_DAYS;
    while (keys.length > limit) {
      var drop = keys.shift();
      delete state.days[drop];
    }
    // 旧日期的逐条流水没人看，只留总量：90 天账本也不会撑大存储文件。
    var cut = shiftKey(state.today, -31);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k < cut && state.days[k]) state.days[k].log = [];
    }
  }

  /* ---------- storage ---------- */

  function loadStore() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return Promise.resolve(null);
    return window.KuroSkill.storage.get(STORE_KEY).catch(function () {
      return null;
    });
  }

  function saveStore() {
    pruneDays();
    if (!window.KuroSkill || !window.KuroSkill.storage) return Promise.resolve();
    return window.KuroSkill.storage
      .set(STORE_KEY, {
        prefs: state.prefs,
        days: state.days,
        badges: state.badges,
        trackFrom: state.trackFrom,
        lastActionAt: Math.round(state.lastActionAt || 0),
        hbAt: Math.round(state.hbAt || 0)
      })
      .catch(function () {});
  }

  function applyStore(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (raw.prefs && typeof raw.prefs === 'object') {
      state.prefs = {
        goalMl: clamp(Number(raw.prefs.goalMl) || 2000, 500, 6000),
        cupMl: clamp(Number(raw.prefs.cupMl) || 250, 50, 1000),
        reminderEnabled: raw.prefs.reminderEnabled !== false,
        intervalMin: clamp(Number(raw.prefs.intervalMin) || 45, 10, 240),
        historyRange: HISTORY_RANGES.indexOf(Number(raw.prefs.historyRange)) >= 0 ? Number(raw.prefs.historyRange) : 7
      };
    }
    if (raw.days && typeof raw.days === 'object') {
      var clean = {};
      var keys = Object.keys(raw.days);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
        var d = raw.days[k];
        if (!d || typeof d !== 'object') continue;
        var log = [];
        if (Array.isArray(d.log)) {
          for (var j = 0; j < d.log.length; j++) {
            var entry = d.log[j];
            if (!entry || typeof entry !== 'object') continue;
            log.push({ t: String(entry.t || '--:--').slice(0, 5), ml: clamp(Number(entry.ml) || 0, 0, 3000) });
          }
        }
        clean[k] = {
          ml: clamp(Number(d.ml) || 0, 0, 20000),
          log: log.slice(-40),
          nudge: clamp(Number(d.nudge) || 0, 0, 999)
        };
      }
      state.days = clean;
    }
    var savedAt = Number(raw.lastActionAt);
    if (Number.isFinite(savedAt) && savedAt > 0) {
      state.lastActionAt = clamp(savedAt, Date.now() - MAX_STALE_MS, Date.now());
    }
    var hb = Number(raw.hbAt);
    state.hbAt = Number.isFinite(hb) && hb > 0 ? clamp(hb, Date.now() - 30 * 24 * 3600 * 1000, Date.now()) : 0;
    var tf = String(raw.trackFrom || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(tf)) state.trackFrom = tf;
    if (raw.badges && typeof raw.badges === 'object') {
      var keep = {};
      for (var b = 0; b < BADGE_ORDER.length; b++) {
        var bid = BADGE_ORDER[b];
        var when = raw.badges[bid];
        if (typeof when === 'string' && when) keep[bid] = when.slice(0, 10);
      }
      state.badges = keep;
    }
  }

  /* ---------- rendering ---------- */

  function renderHeader() {
    var d = dict();
    $('brand-name').textContent = d.appName;
    $('today-date').textContent = state.today;
    $('lbl-add-cup').textContent = fmt(d.addCup, { n: cupMl() });
    $('lbl-add-half').textContent = d.addHalf;
    $('lbl-undo').textContent = d.undo;
    $('lbl-details').textContent = d.detailsTitle;
    $('lbl-interval').textContent = d.intervalLabel;
    $('remind-hint').textContent = d.detailsNote;
    $('lbl-timeline').textContent = d.timelineTitle;
    $('lbl-copy').textContent = d.copy;
    $('lbl-save').textContent = d.save;
    $('privacy-pill').textContent = d.privacy;
    $('lbl-settings').textContent = d.settingsTitle;
    $('lbl-goal').textContent = d.goalLabel;
    $('lbl-cup').textContent = d.cupLabel;
    $('lbl-reset-today').textContent = d.resetToday;
    $('lbl-clear-history').textContent = d.clearHistory;
    $('cups-note').textContent = fmt(d.cupNote, { n: cupMl() });
    $('btn-settings').setAttribute('aria-label', d.settingsTitle);
  }

  function renderCups() {
    var row = $('cups-row');
    var total = cupCount();
    var ml = ensureDay().ml;
    row.style.setProperty('--cup-count', String(total));
    row.innerHTML = '';
    for (var i = 0; i < total; i++) {
      var rest = ml - i * cupMl();
      var ratio = clamp(rest / cupMl(), 0, 1);
      var cup = document.createElement('div');
      cup.className = 'cup';
      if (ratio >= 1) cup.className += ' full';
      else if (ratio > 0) cup.className += ' current';
      var fill = document.createElement('div');
      fill.className = 'cup-fill';
      fill.style.height = Math.round(ratio * 88) + '%';
      cup.appendChild(fill);
      if (ratio > 0 && ratio < 1) {
        var wave = document.createElement('div');
        wave.className = 'cup-wave';
        wave.style.bottom = Math.round(ratio * 88) + '%';
        cup.appendChild(wave);
      }
      cup.title = num(Math.min(Math.max(rest, 0), cupMl())) + ' / ' + cupMl() + ' ml';
      row.appendChild(cup);
    }
    $('cups-count').textContent = fmt(dict().cupsFmt, {
      d: Math.floor(ml / cupMl()),
      t: total
    });
  }

  function renderRing() {
    var day = ensureDay();
    var goal = goalMl();
    var pct = clamp(day.ml / goal, 0, 1);
    $('ring-bar').style.strokeDashoffset = String(RING_LEN * (1 - pct));
    var water = $('ring-water');
    $('rw-body').style.height = Math.round(pct * 100) + '%';
    if (water) water.style.setProperty('--level', Math.round(pct * 100) + '%');
    var cup = $('cup-water');
    if (cup) cup.style.height = Math.round(pct * 92) + '%';
    var catCup = $('cat-cup');
    if (catCup) catCup.classList.toggle('done', pct >= 1);
    $('ring-pct').textContent = Math.round(pct * 100) + '%';
    $('ring-sub').textContent = num(day.ml) + ' / ' + num(goal) + ' ml';
    var streak = computeStreak();
    var chip = $('streak-chip');
    chip.textContent = streak > 0 ? fmt(dict().streakFmt, { n: streak }) : dict().streakZero;
    chip.className = 'streak-chip' + (streak > 0 ? '' : ' idle');
  }

  function isWeekendKey(key) {
    var dow = weekdayOf(key);
    return dow === 0 || dow === 6;
  }

  // 连喝天数：周末如果整天没记录，当休息日跳过（既不计数，也不断签）
  function computeStreak() {
    var goal = goalMl();
    var key = state.today;
    var count = 0;
    var guard = MAX_HISTORY_DAYS * 2;
    for (var i = 0; i < guard; i++) {
      var d = state.days[key];
      var ml = d ? Number(d.ml) || 0 : 0;
      if (ml >= goal) {
        count++;
      } else if (isWeekendKey(key) && ml === 0) {
        // 休息日：跳过
      } else if (key === state.today) {
        // 今天还没喝够，从昨天接着数
      } else {
        break;
      }
      key = shiftKey(key, -1);
    }
    return count;
  }

  // 候选里先剔掉上一条，再从剩下的随机；只有一条时才允许重复。
  // 「不腻」靠的是池子够大 + 严格不连击，而不是多摇几次骰子。
  function pickFresh(pool, key) {
    if (!pool || !pool.length) return '';
    var last = state[key];
    var cands = pool.filter(function (x) { return x !== last; });
    var arr = cands.length ? cands : pool;
    var line = arr[Math.floor(Math.random() * arr.length)];
    state[key] = line;
    return line;
  }

  function pickBubble() {
    var b = dict().bubbles;
    var day = ensureDay();
    var pct = day.ml / goalMl();
    var hour = new Date().getHours();
    var pool;
    if (pct >= 1) pool = b.met;
    else if (hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR) pool = b.night;
    else if (isOverdue()) pool = b.due;
    else if (pct < 0.34) pool = b.low;
    else if (pct >= 0.6) pool = b.mid;
    else pool = b.start;
    return pickFresh(pool, 'lastBubble');
  }

  function renderBubble(force) {
    var el = $('cat-bubble');
    if (!force && el.dataset.locked === '1') return;
    el.textContent = pickBubble();
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function renderTimeline() {
    var wrap = $('timeline-dots');
    var d = dict();
    var log = ensureDay().log;
    wrap.innerHTML = '';
    if (!log.length) {
      var empty = document.createElement('span');
      empty.className = 'tl-empty';
      empty.textContent = d.timelineEmpty;
      wrap.appendChild(empty);
      $('timeline-sum').textContent = '--';
      return;
    }
    var list = log.slice(-12);
    for (var i = 0; i < list.length; i++) {
      var item = document.createElement('div');
      item.className = 'tl-item';
      var dot = document.createElement('span');
      // 圆点大小按这一口的量分三档，扫一眼就知道哪次是整杯、哪次只是抿一口。
      var ml = Number(list[i].ml) || 0;
      dot.className = 'tl-dot' + (ml > cupMl() ? ' big' : ml < cupMl() * 0.6 ? ' small' : '');
      var time = document.createElement('span');
      time.className = 'tl-time';
      time.textContent = list[i].t;
      var amount = document.createElement('span');
      amount.className = 'tl-ml';
      amount.textContent = num(ml) + 'ml';
      item.title = list[i].t + ' · ' + num(ml) + ' ml';
      item.appendChild(dot);
      item.appendChild(time);
      item.appendChild(amount);
      wrap.appendChild(item);
    }
    // 次数和总量在上面那行已经写过一次，这里只说时间段，不再重复"共 N 次"。
    var first = log[0].t;
    var last = log[log.length - 1].t;
    $('timeline-sum').textContent =
      log.length > 1 ? fmt(d.timelineSpan, { a: first, b: last }) : fmt(d.timelineOne, { t: first });
  }

  function historyRange() {
    var n = Number(state.prefs.historyRange);
    return HISTORY_RANGES.indexOf(n) >= 0 ? n : 7;
  }

  function dayMl(key) {
    return state.days[key] ? Number(state.days[key].ml) || 0 : 0;
  }

  // 最近 7 天照数，但横轴从周六起排：六 日 一 二 三 四 五。
  // 滚动 7 天正好把七个星期各含一次，所以轮转一下周末就在最左边，
  // 既不用把还没到的日子画成空槽，也不会少算一天。
  function weekOrder(keys) {
    var at = -1;
    for (var i = 0; i < keys.length; i++) {
      if (weekdayOf(keys[i]) === 6) {
        at = i;
        break;
      }
    }
    if (at <= 0) return keys;
    return keys.slice(at).concat(keys.slice(0, at));
  }

  function renderHistory() {
    var d = dict();
    var range = historyRange();
    var goal = goalMl();
    var wrap = $('history-bars');
    var keys = [];
    var sum = 0;
    for (var i = range - 1; i >= 0; i--) keys.push(shiftKey(state.today, -i));
    if (range === 7) keys = weekOrder(keys);
    for (var k0 = 0; k0 < keys.length; k0++) sum += dayMl(keys[k0]);
    var denom = range > 0 ? range : 1;
    wrap.innerHTML = '';
    wrap.className = range === 7 ? 'history-bars' : 'history-bars is-line';
    if (range === 7) {
      var gaps = renderHistoryBars(wrap, keys, goal, d);
      renderGapPick(wrap, gaps);
    } else {
      // 30 / 90 天是折线图，柱子上没有可点的位置，补记入口只在 7 天视图里给
      state.pickKey = '';
      renderHistoryLine(wrap, keys, goal, d);
    }

    $('lbl-history').textContent = fmt(d.historyTitleFmt, { n: range });
    // 空白天按 0 摊进分母，这样"最近 90 天平均"说的就是真实日均。
    $('history-avg').textContent = fmt(d.historyAvgFmt, { n: denom, ml: num(sum / denom) });
    renderRangeChips();
  }

  function renderHistoryBars(wrap, keys, goal, d) {
    var gaps = gapDays(keys);
    for (var j = 0; j < keys.length; j++) {
      var key = keys[j];
      var ml = dayMl(key);
      var isGap = gaps[key] !== undefined;
      var col = document.createElement('div');
      col.className = 'hb-col' + (isGap ? ' is-gap' : '');
      var barWrap = document.createElement('div');
      barWrap.className = 'hb-bar-wrap';
      var bar = document.createElement('div');
      var h = clamp(ml / goal, 0, 1) * 100;
      bar.className = 'hb-bar' + (ml >= goal ? ' met' : '') + (key === state.today ? ' today' : '');
      bar.style.height = Math.max(4, h) + '%';
      bar.title = key + ' · ' + num(ml) + ' ml';
      var goalLine = document.createElement('div');
      goalLine.className = 'hb-goal-line';
      goalLine.style.bottom = '100%';
      barWrap.appendChild(goalLine);
      barWrap.appendChild(bar);
      var label = document.createElement('span');
      var p = key.split('-');
      var dow = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
      label.className = 'hb-label' + (key === state.today ? ' today' : '');
      label.textContent = d.weekdays[dow];
      col.appendChild(barWrap);
      col.appendChild(label);
      if (isGap) {
        // 空着的周末：柱子上方挂一个小 ＋，整列都能点，点了就地换成杯条
        var plus = document.createElement('span');
        plus.className = 'hb-plus';
        plus.textContent = '+';
        col.appendChild(plus);
        col.title = key + ' · ' + d.gapTip;
        col.setAttribute('role', 'button');
        col.setAttribute('tabindex', '0');
        col.setAttribute('aria-label', d.dowLabels[weekdayOf(key)] + ' ' + d.gapTip);
        (function (k) {
          col.addEventListener('click', function () {
            state.pickKey = k;
            renderHistory();
          });
          col.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              state.pickKey = k;
              renderHistory();
            }
          });
        })(key);
      }
      wrap.appendChild(col);
    }
    return gaps;
  }

  // 30 / 90 天柱子太密，换一条面积折线：横轴铺满，一眼看趋势和断档。
  function renderHistoryLine(wrap, keys, goal, d) {
    var W = 480;
    var H = 92;
    var padX = 3;
    var padTop = 9;
    var padBottom = 7;
    var baseY = H - padBottom;
    var innerH = baseY - padTop;
    var maxV = goal;
    var mls = [];
    for (var i = 0; i < keys.length; i++) {
      var v = dayMl(keys[i]);
      mls.push(v);
      if (v > maxV) maxV = v;
    }
    var stepX = keys.length > 1 ? (W - padX * 2) / (keys.length - 1) : 0;
    var xs = [];
    var ys = [];
    for (var j = 0; j < mls.length; j++) {
      xs.push(padX + stepX * j);
      ys.push(padTop + innerH - (mls[j] / maxV) * innerH);
    }
    // 用二次贝塞尔穿过每段中点：90 天的日波动不至于变成尖齿状的心电图。
    var head = 'M' + xs[0].toFixed(1) + ',' + ys[0].toFixed(1);
    for (var k = 1; k < xs.length - 1; k++) {
      var mx = ((xs[k] + xs[k + 1]) / 2).toFixed(1);
      var my = ((ys[k] + ys[k + 1]) / 2).toFixed(1);
      head += 'Q' + xs[k].toFixed(1) + ',' + ys[k].toFixed(1) + ' ' + mx + ',' + my;
    }
    var lastX = xs[xs.length - 1].toFixed(1);
    head += 'L' + lastX + ',' + ys[ys.length - 1].toFixed(1);
    var areaD = head + 'L' + lastX + ',' + baseY + 'L' + padX + ',' + baseY + 'Z';
    var goalY = (padTop + innerH - (goal / maxV) * innerH).toFixed(1);
    var svg =
      '<svg class="hist-line" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" ' +
      'role="img" aria-label="' + (d.historyTitleFmt || '').replace('{n}', keys.length) + '">' +
      '<defs><linearGradient id="hl-grad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#6bb8e6" stop-opacity="0.32" />' +
      '<stop offset="100%" stop-color="#6bb8e6" stop-opacity="0.02" />' +
      '</linearGradient></defs>' +
      '<line class="hl-goal" x1="' + padX + '" x2="' + (W - padX) + '" y1="' + goalY + '" y2="' + goalY + '" />' +
      '<path class="hl-area" d="' + areaD + '" />' +
      '<path class="hl-line" d="' + head + '" />' +
      '<line class="hl-now" x1="' + lastX + '" x2="' + lastX + '" y1="' + padTop + '" y2="' + baseY + '" />' +
      '</svg>';
    wrap.innerHTML = svg;
  }

  function renderRangeChips() {
    var wrap = $('range-chips');
    if (!wrap) return;
    var d = dict();
    var cur = historyRange();
    wrap.innerHTML = '';
    for (var i = 0; i < HISTORY_RANGES.length; i++) {
      (function (n) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'range-chip' + (n === cur ? ' active' : '');
        btn.textContent = fmt(d.rangeFmt, { n: n });
        btn.addEventListener('click', function () {
          if (historyRange() === n) return;
          state.prefs.historyRange = n;
          saveStore();
          renderHistory();
        });
        wrap.appendChild(btn);
      })(HISTORY_RANGES[i]);
    }
  }

  /* ---------- badges ---------- */

  // 全部徽章都从「本地已有记录」现算，不另存计数器；
  // 一旦达成，解锁日期写进 state.badges 并落盘，之后断签也不会被收回。
  function minutesOf(t) {
    if (!/^\d{2}:\d{2}$/.test(t)) return -1;
    return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  }

  function badgeStats() {
    var goal = goalMl();
    var cup = cupMl();
    var keys = Object.keys(state.days).sort();
    var daysLogged = 0;
    var totalMl = 0;
    var halves = 0;
    var dawn = false;
    var night = false;
    var weekend = false;
    var steady = false;
    var goalDay = false;
    var run = 0;
    var best = 0;
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var day = state.days[key] || {};
      var ml = Number(day.ml) || 0;
      totalMl += ml;
      if (ml > 0) {
        daysLogged++;
        if (isWeekendKey(key)) weekend = true;
      }
      if (ml >= goal) {
        goalDay = true;
        run++;
        if (run > best) best = run;
      } else if (isWeekendKey(key) && ml === 0) {
        // 休息日不算断
      } else {
        run = 0;
      }
      var log = Array.isArray(day.log) ? day.log : [];
      var mins = [];
      for (var j = 0; j < log.length; j++) {
        var t = String(log[j].t || '');
        var amt = Number(log[j].ml) || 0;
        var m = minutesOf(t);
        if (m < 0) continue;
        mins.push(m);
        if (m < 9 * 60) dawn = true;
        if (m >= 22 * 60) night = true;
        if (amt > 0 && amt < cup * 0.7) halves++;
      }
      // 匀速：一天 4 次以上，相邻两次不超过 3 小时，且喝到一半目标
      if (!steady && mins.length >= 4 && ml >= goal / 2) {
        mins.sort(function (a, b) {
          return a - b;
        });
        var even = true;
        for (var k = 1; k < mins.length; k++) {
          if (mins[k] - mins[k - 1] > 180) {
            even = false;
            break;
          }
        }
        if (even) steady = true;
      }
    }

    // 「猫猫没催过你」：只统计开始记录徽章之后的日子，避免把旧数据算进来
    var quietRun = 0;
    if (state.trackFrom) {
      var qk = state.today;
      for (var q = 0; q < 14 && quietRun < 5; q++) {
        if (qk < state.trackFrom) break;
        var qd = state.days[qk];
        var qml = qd ? Number(qd.ml) || 0 : 0;
        if (qml <= 0) {
          if (isWeekendKey(qk)) {
            qk = shiftKey(qk, -1);
            continue;
          }
          if (qk === state.today) {
            qk = shiftKey(qk, -1);
            continue;
          }
          break;
        }
        if (Number(qd.nudge) > 0) break;
        quietRun++;
        qk = shiftKey(qk, -1);
      }
    }

    // 连续天数取「历史最长」和「当前连喝」里大的那个：今天还没喝，也不该把三连弄丢
    var streaked = Math.max(best, computeStreak());
    return {
      first: daysLogged > 0,
      goal: goalDay,
      dawn: dawn,
      night: night,
      sip: halves >= 20,
      s3: streaked >= 3,
      s7: streaked >= 7,
      s30: streaked >= 30,
      weekend: weekend,
      cups100: Math.round(totalMl / cup) >= 100,
      quiet: quietRun >= 5,
      steady: steady
    };
  }

  function badgeCountOn() {
    var n = 0;
    for (var i = 0; i < BADGE_ORDER.length; i++) {
      if (state.badges[BADGE_ORDER[i]]) n++;
    }
    return n;
  }

  // 返回这次新拿到的徽章 id（可能一次好几枚）；toast 由调用方决定报不报，
  // 免得跟「今日达标」抢同一行提示。
  function evaluateBadges() {
    var hit = badgeStats();
    var fresh = [];
    for (var i = 0; i < BADGE_ORDER.length; i++) {
      var id = BADGE_ORDER[i];
      if (hit[id] && !state.badges[id]) {
        state.badges[id] = state.today;
        fresh.push(id);
      }
    }
    if (fresh.length) saveStore();
    return fresh;
  }

  function isSecretBadge(id) {
    return SECRET_BADGES.indexOf(id) >= 0 && !state.badges[id];
  }

  // 墙上一共摆 12 枚：两枚隐藏章未解锁时是问号，解锁当天才露真身
  function wallBadges() {
    return BADGE_ORDER.slice();
  }

  // 一枚圆章；没解锁的只把字形压成淡剪影，底座还在
  function sealEl(id, kind) {
    var d = dict();
    var meta = d.badgeList[id] || { emoji: '🏅' };
    var when = state.badges[id];
    var secret = isSecretBadge(id);
    var seal = document.createElement('span');
    seal.className = 'badge-seal ' + kind + (when ? ' is-on' : ' is-off');
    if (secret) seal.classList.add('is-secret');
    var glyph = document.createElement('span');
    glyph.className = 'seal-glyph';
    glyph.textContent = secret ? '?' : meta.emoji;
    seal.appendChild(glyph);
    return seal;
  }

  function badgeTip(id) {
    var d = dict();
    var meta = d.badgeList[id] || { name: id, cond: '' };
    var when = state.badges[id];
    if (isSecretBadge(id)) return d.badgeSecret + ' · ' + d.badgeSecretCond;
    return meta.name + ' · ' + (when ? fmt(d.badgeUnlockedAt, { d: shortDate(when) }) : d.badgeLocked);
  }

  // 7 天图上空着的周末能就地补记：只认已经过完的周六 / 周日，
  // 整天没有真实打卡（或记录全是补记）才给入口，有真实记录的不动它
  function gapDays(keys) {
    var out = {};
    if (!keys) keys = [];
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      // 今天还没过完，未来的日子更不用补
      if (key >= state.today) continue;
      var dow = weekdayOf(key);
      if (dow !== 6 && dow !== 0) continue;
      var day = state.days[key];
      var ml = day ? Number(day.ml) || 0 : 0;
      var logs = day && Array.isArray(day.log) ? day.log : [];
      var onlyBackfill = true;
      for (var j = 0; j < logs.length; j++) {
        if (!logs[j] || String(logs[j].t) !== '--:--') onlyBackfill = false;
      }
      if (ml > 0 && !onlyBackfill) continue;
      out[key] = Math.round(ml / cupMl());
    }
    return out;
  }

  // 把某天直接设成 n 杯：先清掉旧的补记再按杯重写，0 杯等于把这天整条删掉
  function setGapCups(key, cups) {
    var n = clamp(Math.round(Number(cups) || 0), 0, cupCount());
    var amount = cupMl();
    if (n === 0) {
      delete state.days[key];
    } else {
      var log = [];
      for (var i = 0; i < n; i++) log.push({ t: '--:--', ml: amount });
      state.days[key] = { ml: n * amount, log: log };
    }
    saveStore();
    var fresh = evaluateBadges();
    if (fresh.length) {
      state.badgeSel = fresh[fresh.length - 1];
      state.badgePulse = fresh[fresh.length - 1];
    }
    renderAll();
    var d = dict();
    var dow = d.dowLabels[weekdayOf(key)];
    showToast(n === 0 ? fmt(d.weekendCleared, { d: dow }) : fmt(d.weekendDone, { d: dow, n: n }));
  }

  // 点了空着的柱子，整块图暂时换成一条杯条：点第几格就是几杯，
  // 点最后一格减一杯，清到 0 就撤掉。这片区域本来就有，不再多占版面
  function renderGapPick(wrap, gaps) {
    if (!state.pickKey || gaps[state.pickKey] === undefined) {
      state.pickKey = '';
      return;
    }
    var d = dict();
    var key = state.pickKey;
    var cups = gaps[key];
    var total = cupCount();

    var box = document.createElement('div');
    box.className = 'hb-pick';

    var lab = document.createElement('span');
    lab.className = 'pick-label';
    lab.textContent = d.dowLabels[weekdayOf(key)] + ' ' + key.slice(5) + ' · ' + d.pickHint;

    var rail = document.createElement('div');
    rail.className = 'pick-cups';
    for (var n = 1; n <= total; n++) {
      (function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pick-cup' + (v <= cups ? ' is-on' : '');
        var tip = fmt(d.weekendCups, { n: v });
        b.title = tip;
        b.setAttribute('aria-label', lab.textContent + ' ' + tip);
        b.addEventListener('click', function () {
          setGapCups(key, cups === v ? v - 1 : v);
        });
        rail.appendChild(b);
      })(n);
    }
    // 悬停预览：前面的格子先亮起来，点下去就是几杯
    (function () {
      var segs = rail.children;
      function preview(k) {
        for (var s = 0; s < segs.length; s++) {
          if (s < k) segs[s].classList.add('is-preview');
          else segs[s].classList.remove('is-preview');
        }
      }
      for (var s2 = 0; s2 < segs.length; s2++) {
        (function (idx, el) {
          el.addEventListener('mouseenter', function () {
            preview(idx + 1);
          });
        })(s2, segs[s2]);
      }
      rail.addEventListener('mouseleave', function () {
        preview(0);
      });
    })();

    var num = document.createElement('span');
    num.className = 'pick-num' + (cups ? ' is-set' : '');
    num.textContent = fmt(d.weekendCups, { n: cups });

    var done = document.createElement('button');
    done.type = 'button';
    done.className = 'pick-done';
    done.textContent = d.pickDone;
    done.addEventListener('click', function () {
      state.pickKey = '';
      renderHistory();
    });

    var row = document.createElement('div');
    row.className = 'pick-row';
    row.appendChild(rail);
    row.appendChild(num);
    row.appendChild(done);

    box.appendChild(lab);
    box.appendChild(row);
    wrap.appendChild(box);
  }

  function renderBadges() {
    var d = dict();
    var strip = $('badge-strip');
    var wall = $('badge-wall');
    var total = BADGE_ORDER.length;
    var show = wallBadges();
    // 没选中时默认落在最近拿到的那枚上；一枚都没有就先展示第一枚的目标
    if (!state.badgeSel || !d.badgeList[state.badgeSel]) {
      state.badgeSel = '';
      for (var i = show.length - 1; i >= 0; i--) {
        if (state.badges[show[i]]) {
          state.badgeSel = show[i];
          break;
        }
      }
      if (!state.badgeSel) state.badgeSel = show[0];
    }
    var text = fmt(d.badgeCount, { n: badgeCountOn(), t: total });
    if ($('badge-rail-count')) $('badge-rail-count').textContent = text;
    if ($('badge-wall-count')) $('badge-wall-count').textContent = text;
    if ($('lbl-badges')) $('lbl-badges').textContent = d.badgeShort;
    if ($('lbl-badges-wall')) $('lbl-badges-wall').textContent = d.badgeWall;
    if ($('btn-badges')) $('btn-badges').setAttribute('aria-label', d.badgeWall);

    if (strip) {
      strip.innerHTML = '';
      for (var s = 0; s < show.length; s++) strip.appendChild(sealEl(show[s], 'rail'));
    }
    if (wall) {
      wall.innerHTML = '';
      var n = show.length;
      for (var w = 0; w < n; w++) {
        (function (id) {
          var seal = sealEl(id, 'wall');
          seal.dataset.badge = id;
          seal.title = badgeTip(id);
          if (id === state.badgeSel) seal.classList.add('is-sel');
          if (id === state.badgePulse) seal.classList.add('is-new');
          seal.addEventListener('click', function () {
            state.badgeSel = id;
            state.badgePulse = '';
            renderBadges();
          });
          wall.appendChild(seal);
        })(show[w]);
      }
    }
    var cap = $('badge-caption');
    if (cap && isSecretBadge(state.badgeSel)) {
      cap.textContent = d.badgeSecret + ' · ' + d.badgeSecretCond;
      cap.classList.add('is-locked');
    } else if (cap) {
      var meta = d.badgeList[state.badgeSel] || {};
      var when = state.badges[state.badgeSel];
      cap.textContent =
        (meta.name || '') +
        ' · ' +
        (meta.cond || '') +
        ' · ' +
        (when ? fmt(d.badgeUnlockedAt, { d: shortDate(when) }) : d.badgeLocked);
      cap.classList.toggle('is-locked', !when);
    }
    state.badgePulse = '';
  }


  function renderReminder() {
    syncHostReminder();
    var d = dict();
    var enabled = !!state.prefs.reminderEnabled;
    $('chk-remind').checked = enabled;

    var chips = $('interval-chips');
    for (var i = 0; i < chips.children.length; i++) {
      chips.children[i].disabled = !enabled;
      chips.children[i].className =
        'chip' + (Number(chips.children[i].dataset.min) === state.prefs.intervalMin ? ' active' : '');
    }

    var row = document.querySelector('.remind-row');
    var title = $('lbl-remind-title');
    var meta = $('remind-meta');
    if (row) row.classList.remove('idle', 'due');

    if (!enabled) {
      title.textContent = d.remindOff;
      meta.textContent = '';
      if (row) row.classList.add('idle');
      return;
    }
    if (ensureDay().ml >= goalMl()) {
      title.textContent = d.remindMet;
      meta.textContent = d.remindMetMeta;
      if (row) row.classList.add('idle');
      return;
    }
    if (isQuietHour()) {
      title.textContent = d.remindQuiet;
      meta.textContent = d.remindQuietMeta;
      if (row) row.classList.add('idle');
      return;
    }
    var left = nextDueAt() - Date.now();
    if (left <= 0) {
      title.textContent = d.remindDue;
      meta.textContent = d.remindDueMeta;
      if (row) row.classList.add('due');
    } else {
      title.textContent = d.remindTitle;
      meta.textContent = fmt(d.remindNext, { m: Math.max(1, Math.round(left / 60000)) });
    }
  }

  function renderDetailsSub() {
    var day = ensureDay();
    var el = $('details-sub');
    if (!day.log.length) {
      el.textContent = dict().detailsEmpty;
      return;
    }
    el.textContent = fmt(dict().detailsFmt, { n: day.log.length, ml: num(day.ml) });
  }

  function renderSettingsChips() {
    var goalWrap = $('goal-chips');
    var cupWrap = $('cup-chips');
    var intWrap = $('interval-chips');
    goalWrap.innerHTML = '';
    cupWrap.innerHTML = '';
    intWrap.innerHTML = '';

    for (var k = 0; k < INTERVAL_PRESETS.length; k++) {
      (function (mins) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (state.prefs.intervalMin === mins ? ' active' : '');
        btn.dataset.min = String(mins);
        btn.textContent = fmt(dict().intervalFmt, { n: mins });
        btn.addEventListener('click', function () {
          state.prefs.intervalMin = mins;
          state.lastActionAt = Date.now();
          saveStore();
          renderReminder();
        });
        intWrap.appendChild(btn);
      })(INTERVAL_PRESETS[k]);
    }

    for (var i = 0; i < GOAL_PRESETS.length; i++) {
      (function (v) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (goalMl() === v ? ' active' : '');
        btn.textContent = v + ' ml';
        btn.addEventListener('click', function () {
          state.prefs.goalMl = v;
          saveStore();
          renderAll();
        });
        goalWrap.appendChild(btn);
      })(GOAL_PRESETS[i]);
    }

    for (var j = 0; j < CUP_PRESETS.length; j++) {
      (function (v) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (cupMl() === v ? ' active' : '');
        btn.textContent = v + ' ml';
        btn.addEventListener('click', function () {
          state.prefs.cupMl = v;
          saveStore();
          renderAll();
        });
        cupWrap.appendChild(btn);
      })(CUP_PRESETS[j]);
    }
  }

  function renderCat() {
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (state.catUrl) {
      var petName = state.petMeta && state.petMeta.name ? String(state.petMeta.name) : 'KuroCat';
      img.src = state.catUrl;
      img.alt = petName + ' · KuroCat';
      img.hidden = false;
      fb.hidden = true;
    } else {
      img.hidden = true;
      fb.hidden = false;
    }
  }

  function renderAll() {
    renderHeader();
    renderCups();
    renderRing();
    renderBubble(false);
    renderTimeline();
    renderHistory();
    renderSettingsChips();
    evaluateBadges();
    renderBadges();
    renderReminder();
    renderDetailsSub();
    renderCat();
    $('btn-undo').disabled = ensureDay().log.length === 0;
    $('details').hidden = state.view !== 'ledger';
    var card = document.querySelector('.hydro-card');
    if (card) card.classList.toggle('details-open', state.view !== 'main');
    $('btn-details').setAttribute('aria-expanded', state.view === 'ledger' ? 'true' : 'false');
    renderGearButton();
    syncDock();
  }

  // 右上角那颗按钮：主视图是齿轮，详情页变返回箭头。位置和尺寸不变，点一下就轮换。
  function renderGearButton() {
    var gear = $('btn-settings');
    if (!gear) return;
    var d = dict();
    var back = state.view !== 'main';
    gear.classList.toggle('is-back', back);
    gear.textContent = back ? '\u2039' : '\u2699';
    gear.setAttribute('aria-label', back ? d.backToMain : d.settingsTitle);
    gear.setAttribute('aria-expanded', back ? 'true' : 'false');
    gear.title = back ? d.backToMain : d.settingsTitle;
  }

  /* ---------- reminder timing ---------- */

  function isQuietHour() {
    var h = new Date().getHours();
    return h >= QUIET_START_HOUR || h < QUIET_END_HOUR;
  }

  function isOverdue() {
    return state.prefs.reminderEnabled && !isQuietHour() && Date.now() >= nextDueAt();
  }

  function nextDueAt() {
    return state.lastActionAt + clamp(Number(state.prefs.intervalMin) || 45, 10, 240) * 60000;
  }

  function tick() {
    var now = Date.now();
    refreshHostFired();
    if (
      state.prefs.reminderEnabled &&
      ensureDay().ml < goalMl() &&
      !isQuietHour() &&
      now >= nextDueAt() &&
      now - (state.lastNudgeAt || 0) >= RENUDGE_MS
    ) {
      // 宿主规则在附近（刚响过或马上要响）时，头顶气泡让给宿主，窗口这边只做卡内动画；
      // 没响的 5 分钟追催仍由卡内补一个头顶气泡。
      fireNudge(!hostWillOrDidFire(now));
      // 只记"这次催过"，不动 lastActionAt：没喝就一直算超时，
      // 每 5 分钟再催一次，直到真的打卡（以前的写法一催就把计时推后一整轮，
      // 等于催完就放你走了）。
      state.lastNudgeAt = now;
      saveStore();
    }
    renderReminder();
    syncDock();
    beat();
  }

  // 心跳只为回答一个问题：上次窗口是不是被关掉了。写盘频率 1 分钟一次，
  // 和账本同一个文件，但只多一个时间戳。
  function beat() {
    var now = Date.now();
    if (now - (state.hbAt || 0) < HEARTBEAT_MS) return;
    state.hbAt = now;
    saveStore();
  }

  // 关窗后重新打开：如果正好是"该催没催"的那一段，说一句实话，别装作没事。
  function checkGap() {
    if (!state.hbAt || !state.prefs.reminderEnabled) return;
    // 宿主托管提醒生效期间，关窗后猫猫仍在外面按时催过，不再说"喊不动你"
    if (hostReminderApi()) return;
    var gap = Date.now() - state.hbAt;
    if (gap < GAP_MIN_MS) return;
    if (Date.now() < nextDueAt()) return;
    showToast(fmt(dict().gapNotice, { m: Math.round(gap / 60000) }));
  }

  /* ---------- host-managed reminder (Skill API v2, v5.2.5+) ---------- */

  function hostReminderApi() {
    var ks = window.KuroSkill;
    if (!ks || !ks.reminder || typeof ks.reminder.set !== 'function') return null;
    return ks.reminder;
  }

  function hhmmNow() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function hostIntervalMin() {
    return clamp(Number(state.prefs.intervalMin) || 45, 10, 240);
  }

  // 达标后让宿主静默到次日 08:00。静默起点取今天最后一次打卡的时间，落盘后保持稳定，
  // 避免每过一分钟就重写一次规则（upsert 对相同日程不会重置 lastFiredAt）。
  function metQuietStart() {
    var day = ensureDay();
    if (day.log && day.log.length) {
      var last = day.log[day.log.length - 1].t;
      if (/^\d{2}:\d{2}$/.test(last)) return last;
    }
    return hhmmNow();
  }

  function hostRuleSpec() {
    if (!state.prefs.reminderEnabled) return null;
    var d = dict();
    var goal = goalMl();
    var ml = ensureDay().ml;
    var met = ml >= goal;
    return {
      id: HOST_RULE_ID,
      kind: 'interval',
      enabled: true,
      intervalMinutes: hostIntervalMin(),
      quietStart: met ? metQuietStart() : pad2(QUIET_START_HOUR) + ':00',
      quietEnd: pad2(QUIET_END_HOUR) + ':00',
      title: d.hostRemindTitle,
      sub: fmt(d.hostRemindSub, { ml: num(ml), goal: num(goal) }),
      icon: '\uD83D\uDCA7',
      accent: 'violet',
      actionLabel: d.hostRemindAction,
      ttlMs: 14000,
      reaction: 'curious',
      sfx: 'notice'
    };
  }

  // 把当前状态同步成宿主的一条 interval 规则：
  // 关闭提醒 → 删除规则；正常 → 23:00–08:00 静默、按饮水间隔提醒；
  // 今日达标 → 规则静默窗改成「末次打卡 → 次日 08:00」，当晚不催，次日 08:00 恢复。
  // 每次需要重锚（打卡/撤销/改间隔/改目标）都 remove + set：宿主对相同日程的 upsert
  // 不会重置 lastFiredAt，只有新建规则才会把下一次提醒锚在"现在 + 间隔"。
  function syncHostReminder() {
    var rem = hostReminderApi();
    if (!rem) return;
    var desired = null;
    try { desired = hostRuleSpec(); } catch (e) { desired = null; }
    var sig = '';
    try { sig = desired ? JSON.stringify(desired) : 'off'; } catch (e) { sig = ''; }
    if (!sig || sig === state.hostSig) return;
    state.hostSig = sig;
    try {
      if (!desired) {
        state.hostRuleOn = false;
        var r0 = rem.remove(HOST_RULE_ID);
        if (r0 && typeof r0.catch === 'function') {
          r0.catch(function () { state.hostSig = ''; });
        }
        return;
      }
      state.hostRuleOn = true;
      // 新建规则的 last_fired_at = 当前时间，本地同步记下，用来估算下一次宿主触发时刻
      state.hostFiredAt = Date.now();
      var r1 = rem.remove(HOST_RULE_ID);
      var chain = r1 && typeof r1.then === 'function'
        ? r1.then(function () { return rem.set(desired); })
        : rem.set(desired);
      if (chain && typeof chain.catch === 'function') {
        chain.catch(function () {
          state.hostSig = '';
          state.hostRuleOn = false;
        });
      }
    } catch (e) {
      state.hostSig = '';
      state.hostRuleOn = false;
    }
  }

  function refreshHostFired() {
    var rem = hostReminderApi();
    if (!rem || typeof rem.list !== 'function') return;
    try {
      var p = rem.list();
      if (!p || typeof p.then !== 'function') return;
      p.then(function (rules) {
        if (!Array.isArray(rules)) return;
        var found = null;
        for (var i = 0; i < rules.length; i++) {
          if (rules[i] && rules[i].id === HOST_RULE_ID) { found = rules[i]; break; }
        }
        if (!found) {
          if (state.hostRuleOn) {
            state.hostRuleOn = false;
            state.hostSig = '';
          }
          return;
        }
        state.hostRuleOn = true;
        var at = Number(found.lastFiredAt) || 0;
        if (at > 0 && at * 1000 > state.hostFiredAt) state.hostFiredAt = at * 1000;
      }).catch(function () {});
    } catch (e) {}
  }

  // 宿主在附近（刚响过或马上要响）时，窗口这边不重复发头顶气泡。
  function hostWillOrDidFire(now) {
    if (!hostReminderApi() || !state.hostRuleOn) return false;
    if (state.hostFiredAt && now - state.hostFiredAt < HOST_FRESH_MS) return true;
    if (!state.hostFiredAt) return false;
    var expected = state.hostFiredAt + hostIntervalMin() * 60000;
    return now >= expected - 3000 && now <= expected + 25000;
  }

  var dockSig = '';

  function syncDock() {
    var ks = window.KuroSkill;
    if (!ks || !ks.dock || typeof ks.dock.set !== 'function') return;
    var d = dict();
    var goal = goalMl();
    var ml = ensureDay().ml;
    var total = cupCount();
    var filled = Math.min(total, Math.floor(ml / cupMl()));
    var met = ml >= goal;
    var overdue = !met && !!state.prefs.reminderEnabled && !isQuietHour() && Date.now() >= nextDueAt();
    var badge = met ? d.dockMet || '' : overdue ? d.dockDue || '' : '';
    var accent = met ? 'lime' : overdue ? 'amber' : 'violet';
    var tip = num(ml) + ' / ' + num(goal) + ' ml';
    var progress = Math.round(clamp(goal > 0 ? ml / goal : 0, 0, 1) * 1000) / 1000;
    var sig = filled + '/' + total + '|' + badge + '|' + accent + '|' + tip + '|' + progress;
    if (sig === dockSig) return;
    dockSig = sig;
    try {
      var res = ks.dock.set({
        value: filled + '/' + total,
        unit: d.dockUnit || '',
        badge: badge,
        accent: accent,
        tooltip: tip,
        progress: progress
      });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function dismissSkillBubble() {
    var ks = window.KuroSkill;
    if (!ks || !ks.bubble || typeof ks.bubble.dismiss !== 'function') return;
    try {
      var res = ks.bubble.dismiss();
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function skillBubble(title) {
    if (!title) return;
    var ks = window.KuroSkill;
    if (!ks || !ks.bubble || typeof ks.bubble.show !== 'function') return;
    try {
      var res = ks.bubble.show({
        title: title,
        sub: num(ensureDay().ml) + ' / ' + num(goalMl()) + ' ml',
        icon: '\uD83D\uDCA7',
        accent: 'violet',
        ttlMs: 60000
      });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function fireNudge(showTopBubble) {
    var day = ensureDay();
    day.nudge = (Number(day.nudge) || 0) + 1;
    saveStore();
    var el = $('cat-bubble');
    el.dataset.locked = '1';
    el.textContent = pickBubble();
    if (showTopBubble !== false) skillBubble(el.textContent);
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    var card = document.querySelector('.hydro-card');
    card.classList.add('nudge');
    var ring = document.querySelector('.ring-wrap');
    if (ring) {
      ring.classList.remove('pulse');
      void ring.offsetWidth;
      ring.classList.add('pulse');
    }
    window.setTimeout(function () {
      card.classList.remove('nudge');
      el.dataset.locked = '0';
    }, 4200);
  }

  /* ---------- drinking animation ---------- */

  function markPour(beforeMl) {
    var row = $('cups-row');
    if (!row || !row.children.length) return;
    var idx = clamp(Math.floor(beforeMl / cupMl()), 0, row.children.length - 1);
    var cup = row.children[idx] || row.lastElementChild;
    if (!cup) return;
    cup.classList.add('pour');
    window.setTimeout(function () {
      cup.classList.remove('pour');
    }, 1000);
  }

  function floatPlus(amount) {
    var row = document.querySelector('.quick-row');
    if (!row) return;
    var pill = document.createElement('span');
    pill.className = 'sip-plus';
    pill.textContent = '+' + num(amount) + ' ml';
    row.appendChild(pill);
    window.setTimeout(function () {
      if (pill.parentNode) pill.parentNode.removeChild(pill);
    }, 1100);
  }

  function replay(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function playSip(amount, beforeMl, metNow) {
    var visual = document.querySelector('.cat-visual');
    var bubble = $('cat-bubble');
    var ringWrap = document.querySelector('.ring-wrap');
    var rwBody = $('rw-body');
    var water = $('ring-water');
    var pctEl = $('ring-pct');

    replay(visual, 'sip');
    replay(ringWrap, 'pulse');
    replay(pctEl, 'pop');
    replay(rwBody, 'spill');
    replay(water, 'splash');
    markPour(beforeMl);
    floatPlus(amount);

    if (bubble) {
      bubble.dataset.locked = '1';
      bubble.textContent = metNow ? dict().goalMet : dict().sipLine;
      replay(bubble, 'pop');
    }

    if (state.sipTimer) window.clearTimeout(state.sipTimer);
    state.sipTimer = window.setTimeout(function () {
      if (visual) visual.classList.remove('sip');
      if (ringWrap) ringWrap.classList.remove('pulse');
      if (pctEl) pctEl.classList.remove('pop');
      if (rwBody) rwBody.classList.remove('spill');
      if (water) water.classList.remove('splash');
      if (bubble) bubble.dataset.locked = '0';
      renderBubble(true);
    }, 1500);
  }

  /* ---------- actions ---------- */

  function celebrate() {
    var card = document.querySelector('.hydro-card');
    card.classList.add('celebrate');
    window.setTimeout(function () {
      card.classList.remove('celebrate');
    }, 1200);
  }

  function addDrink(ml) {
    var amount = clamp(Math.round(Number(ml) || 0), 1, 3000);
    var day = ensureDay();
    var before = day.ml;
    var goal = goalMl();
    day.ml = Math.min(20000, day.ml + amount);
    day.log.push({ t: clockHM(new Date()), ml: amount });
    if (day.log.length > 40) day.log = day.log.slice(-40);
    state.lastActionAt = Date.now();
    state.lastNudgeAt = 0;
    dismissSkillBubble();
    saveStore();
    var freshBadges = evaluateBadges();
    if (freshBadges.length) {
      var pick = freshBadges[freshBadges.length - 1];
      state.badgeSel = pick;
      state.badgePulse = pick;
    }
    renderAll();
    var metNow = before < goal && day.ml >= goal;
    playSip(amount, before, metNow);
    if (metNow) {
      showToast(dict().goalMet);
      celebrate();
      captureCat('happy');
    } else if (freshBadges.length) {
      var d0 = dict();
      showToast(fmt(d0.badgeNew, { name: (d0.badgeList[state.badgeSel] || {}).name || '' }));
    }
  }

  function undo() {
    var day = ensureDay();
    if (!day.log.length) {
      showToast(dict().undoEmpty);
      return;
    }
    var last = day.log.pop();
    day.ml = Math.max(0, day.ml - (Number(last.ml) || 0));
    saveStore();
    renderAll();
    showToast(dict().undoOk);
  }

  // 轻量二次确认：不弹模态框，按钮自己变成"再点一下确认"，
  // 2.6 秒内再点才执行，超时自己复原。不打断视线，也不会点错就没了。
  function disarmActions() {
    if (state.armTimer) {
      window.clearTimeout(state.armTimer);
      state.armTimer = null;
    }
    state.armKey = '';
    var map = { 'btn-reset-today': 'resetToday', 'btn-clear-history': 'clearHistory' };
    for (var id in map) {
      if (!Object.prototype.hasOwnProperty.call(map, id)) continue;
      var btn = $(id);
      if (!btn) continue;
      btn.classList.remove('armed');
      var sp = btn.querySelector('span');
      if (sp) sp.textContent = dict()[map[id]];
    }
    var sw = document.querySelector('.remind-row .switch');
    if (sw) sw.classList.remove('armed');
  }

  function armSwitch() {
    // 同一时刻只允许一个"待确认"：点了别的按钮，这边先复原。
    disarmActions();
    state.armKey = 'remind-off';
    state.armAt = Date.now();
    showToast(dict().remindOffArm);
    var sw = document.querySelector('.remind-row .switch');
    if (sw) {
      sw.classList.remove('armed');
      void sw.offsetWidth;
      sw.classList.add('armed');
    }
    state.armTimer = window.setTimeout(disarmActions, ARM_MS);
  }

  function armThen(btn, key, armText, run) {
    var now = Date.now();
    if (state.armKey === key && now - state.armAt < ARM_MS) {
      disarmActions();
      run();
      return;
    }
    disarmActions();
    state.armKey = key;
    state.armAt = now;
    btn.classList.add('armed');
    var sp = btn.querySelector('span') || btn;
    sp.textContent = armText;
    showToast(fmt(dict().armHint, { s: Math.round(ARM_MS / 1000) }));
    state.armTimer = window.setTimeout(disarmActions, ARM_MS);
  }

  function resetToday(btn) {
    armThen(btn, 'reset', dict().resetArm, function () {
      state.days[state.today] = { ml: 0, log: [] };
      saveStore();
      renderAll();
      showToast(dict().resetOk);
    });
  }

  function clearHistory(btn) {
    armThen(btn, 'clear', dict().clearArm, function () {
      state.days = {};
      state.days[state.today] = { ml: 0, log: [] };
      saveStore();
      renderAll();
      showToast(dict().clearOk);
    });
  }

  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('show');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      el.classList.remove('show');
      window.setTimeout(function () {
        el.hidden = true;
      }, 240);
    }, 2400);
  }

  /* ---------- cat snapshot ---------- */

  /* ---------- 抓拍裁剪：只留猫，去掉桌面键盘/鼠标 ---------- */

  function shotAlphaProfile(px, W, H) {
    var rows = new Array(H);
    for (var y = 0; y < H; y++) {
      var n = 0;
      var base = y * W * 4;
      for (var x = 0; x < W; x += 2) {
        if (px[base + x * 4 + 3] > 24) n++;
      }
      rows[y] = n * 2;
    }
    return rows;
  }

  // 宿主抓拍的是整块桌面场景（猫 + 键鼠）。键盘是一条贴底、接近满宽的横带，
  // 这里按 alpha 行宽找这条横带并裁掉；找不到就不裁，宁可保留也不切猫脚。
  function cropCatShot(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || String(dataUrl).indexOf('data:image') !== 0) {
        resolve(dataUrl);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth;
          var H = img.naturalHeight;
          if (!W || !H || H < 80) {
            resolve(dataUrl);
            return;
          }
          var canvas = document.createElement('canvas');
          canvas.width = W;
          canvas.height = H;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0);
          var rows = shotAlphaProfile(ctx.getImageData(0, 0, W, H).data, W, H);

          var bottom = H - 1;
          while (bottom > 0 && rows[bottom] < W * 0.02) bottom--;

          var cut = bottom + 1;
          var limit = Math.floor(H * 0.62);
          var firstWide = -1;
          var lastWide = -1;
          var wideRows = 0;
          for (var y = bottom; y >= limit; y--) {
            if (rows[y] >= W * 0.72) {
              if (firstWide < 0) firstWide = y;
              lastWide = y;
              wideRows++;
            }
          }
          var need = Math.max(10, Math.round(H * 0.05));
          var contiguous = firstWide > 0 && lastWide > 0 && firstWide - lastWide <= wideRows * 1.8;
          if (wideRows >= need && contiguous && lastWide > H * 0.35) {
            cut = lastWide + 1 - Math.round(H * 0.02);
          }

          if (cut >= H - 2 || cut < H * 0.3) {
            resolve(dataUrl);
            return;
          }
          var out = document.createElement('canvas');
          out.width = W;
          out.height = cut;
          var octx = out.getContext('2d');
          if (!octx) {
            resolve(dataUrl);
            return;
          }
          octx.drawImage(img, 0, 0, W, cut, 0, 0, W, cut);
          resolve(out.toDataURL('image/png'));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  }

  function captureCat(pose) {
    if (!window.KuroSkill || !window.KuroSkill.pet) return Promise.resolve();
    return window.KuroSkill.pet
      .captureSnapshot({ pose: pose || 'current', width: 640, height: 480 })
      .then(function (res) {
        if (!res || !res.dataUrl) return null;
        return cropCatShot(res.dataUrl).then(function (url) {
          state.catUrl = url || res.dataUrl;
          renderCat();
        });
      })
      .catch(function () {});
  }

  /* ---------- poster ---------- */

  function roundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function posterQuote() {
    var d = dict();
    var day = ensureDay();
    if (day.ml >= goalMl()) return pickFresh(d.quoteGoal, 'lastQuote');
    var hour = new Date().getHours();
    if (hour >= QUIET_START_HOUR) return pickFresh(d.quoteNight, 'lastQuote');
    if (hour >= 15 && day.ml / goalMl() < 0.4) return pickFresh(d.quoteLate, 'lastQuote');
    if (day.ml === 0) return pickFresh(d.quoteEmpty, 'lastQuote');
    return pickFresh(d.quoteGood, 'lastQuote');
  }

  function drawCatCup(ctx, cx, bottom, w, h, pct) {
    var top = bottom - h;
    var topW = w / 2;
    var botW = (w * 0.86) / 2;

    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(cx - topW, top);
      ctx.lineTo(cx + topW, top);
      ctx.lineTo(cx + botW, bottom - 12);
      ctx.quadraticCurveTo(cx + botW, bottom, cx + botW - 10, bottom);
      ctx.lineTo(cx - botW + 10, bottom);
      ctx.quadraticCurveTo(cx - botW, bottom, cx - botW, bottom - 12);
      ctx.closePath();
    }

    ctx.save();
    bodyPath();
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fill();

    var level = Math.max(0.05, Math.min(1, pct)) * 0.9;
    var wh = h * level;
    ctx.save();
    bodyPath();
    ctx.clip();
    var grad = ctx.createLinearGradient(0, bottom - wh, 0, bottom);
    grad.addColorStop(0, '#9adcf7');
    grad.addColorStop(1, '#4fa9e4');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - w, bottom - wh, w * 2, wh);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(cx - w, bottom - wh, w * 2, 4);
    ctx.restore();

    bodyPath();
    ctx.strokeStyle = 'rgba(92,160,205,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, top, topW, 7, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(92,160,205,0.42)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 吸管
    ctx.beginPath();
    ctx.strokeStyle = '#f2a860';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.moveTo(cx + 4, bottom - h * 0.5);
    ctx.lineTo(cx + 20, top - 16);
    ctx.stroke();

    // 玻璃高光
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(cx - topW + 12, top + 16, 7, h - 46);
    ctx.restore();
  }

  function drawCupsPoster(ctx, x, y, w, total, ml) {
    var gap = 10;
    var cell = (w - gap * (total - 1)) / total;
        var h = 86;
        for (var i = 0; i < total; i++) {
          var rest = clamp(ml - i * cupMl(), 0, cupMl());
          var ratio = rest / cupMl();
          var cx = x + i * (cell + gap);
          roundRect(ctx, cx, y, cell, h, 10);
          ctx.fillStyle = '#f4f9fd';
          ctx.fill();
          ctx.strokeStyle = ratio >= 1 ? 'rgba(63,159,224,0.65)' : 'rgba(63,159,224,0.22)';
          ctx.lineWidth = 2;
          ctx.stroke();
          if (ratio > 0) {
            ctx.save();
            roundRect(ctx, cx, y, cell, h, 10);
            ctx.clip();
            var fh = h * ratio * 0.88;
            var grad = ctx.createLinearGradient(0, y + h - fh, 0, y + h);
            grad.addColorStop(0, '#8fd5f6');
            grad.addColorStop(1, '#4fa9e4');
            ctx.fillStyle = grad;
            ctx.fillRect(cx, y + h - fh, cell, fh);
            ctx.restore();
          }
        }
  }

  // 战绩图上的徽章架：亮的是拿到手的，暗的是还没解锁的；秘密章不露格子
  function drawBadgeShelf(ctx, x, y, w, d, unlockedN) {
    var total = BADGE_ORDER.length;
    var show = wallBadges();
    var n = show.length;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3c4c5c';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(d.badgeWall, x, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2b83c2';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(fmt(d.badgeCount, { n: unlockedN, t: total }), x + w, y + 2);

    // 12 枚一行：52px 章 + 14px 间距 = 778，卡内宽 848，两边各留 35
    var size = 52;
    var gap = 14;
    var rowW = n * size + (n - 1) * gap;
    var sx = x + (w - rowW) / 2;
    var sy = y + 40;
    for (var i = 0; i < n; i++) {
      var id = show[i];
      var meta = d.badgeList[id] || { emoji: '🏅' };
      var on = !!state.badges[id];
      var face = isSecretBadge(id) ? '?' : meta.emoji;
      var cx = sx + i * (size + gap) + size / 2;
      var cy = sy + size / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
      if (on) {
        var g = ctx.createLinearGradient(cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#cfe9fb');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(63,159,224,0.5)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([]);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#f4f8fb';
        ctx.fill();
        ctx.strokeStyle = 'rgba(63,159,224,0.22)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.save();
      // 没解锁的压成浅灰剪影，跟界面里那排淡章子对得上
      ctx.globalAlpha = on ? 1 : 0.2;
      if (!on) ctx.filter = 'grayscale(1) brightness(0)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = Math.round(size * 0.5) + 'px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(face, cx, cy + 2);
      ctx.restore();
    }
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    return sy + size;
  }

  function buildPoster() {
    var d = dict();
    var day = ensureDay();
    var goal = goalMl();
    var pct = clamp(day.ml / goal, 0, 1);
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, '#f2f9fd');
    bg.addColorStop(1, '#e6f2fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(160, 120, 20, 160, 120, 460);
    glow.addColorStop(0, 'rgba(111,199,240,0.24)');
    glow.addColorStop(1, 'rgba(111,199,240,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    roundRect(ctx, 60, 60, W - 120, H - 120, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(63,159,224,0.20)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#2b83c2';
    ctx.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('KuroCat', 116, 116);

    ctx.fillStyle = '#71828f';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.today, W - 116, 120);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1b2733';
    ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(d.posterTitle, 116, 186);

    // big progress numbers
    ctx.fillStyle = '#2b83c2';
    ctx.font = '800 108px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(Math.round(pct * 100) + '%', 116, 356);

    ctx.fillStyle = '#3c4c5c';
    ctx.font = '700 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(num(day.ml) + ' / ' + num(goal) + ' ml', 116, 400);

    // streak pill
    var streak = computeStreak();
    var streakText = streak > 0 ? fmt(d.streakFmt, { n: streak }) : d.streakZero;
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    var pillW = ctx.measureText(streakText).width + 52;
    roundRect(ctx, W - 116 - pillW, 300, pillW, 54, 27);
    ctx.fillStyle = streak > 0 ? 'rgba(47,184,156,0.14)' : '#f2f6fa';
    ctx.fill();
    ctx.fillStyle = streak > 0 ? '#2fb89c' : '#71828f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(streakText, W - 116 - pillW / 2, 327);

    // cups
    drawCupsPoster(ctx, 116, 440, W - 232, cupCount(), day.ml);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#71828f';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(fmt(d.cupsFmt, { d: Math.floor(day.ml / cupMl()), t: cupCount() }), 116, 544);

    // cat hero area
    var catY = 570;
    var catH = 310;
    ctx.save();
    ctx.fillStyle = 'rgba(63,159,224,0.10)';
    ctx.beginPath();
    ctx.ellipse(W / 2, catY + catH - 10, 220, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return loadImage(state.catUrl).then(function (catImg) {
      if (catImg && catImg.naturalWidth > 0) {
        var scale = Math.min((W - 300) / catImg.naturalWidth, catH / catImg.naturalHeight);
        var dw = catImg.naturalWidth * scale;
        var dh = catImg.naturalHeight * scale;
        var catTop = catY + (catH - dh) / 2;
        ctx.drawImage(catImg, (W - dw) / 2, catTop, dw, dh);
        // 杯子跟着猫的显示尺寸走，别用固定像素：猫大杯子大，比例才不会失衡
        var cupH = Math.round(dh * 0.30);
        var cupW = Math.round(cupH * 0.74);
        drawCatCup(ctx, W / 2, catTop + dh - Math.round(dh * 0.02), cupW, cupH, pct);
      } else {
        ctx.fillStyle = '#9fb2c2';
        ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.appName + ' · KuroCat', W / 2, catY + catH / 2);
      }

      // 7-day chart
      var chX = 116;
      var chY = 888;
      var chW = W - 232;
      var chH = 242;
      roundRect(ctx, chX, chY, chW, chH, 26);
      ctx.fillStyle = '#f7fbfe';
      ctx.fill();
      ctx.strokeStyle = 'rgba(63,159,224,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();

      var barAreaY = chY + 44;
      var barAreaH = 138;
      var barW = 52;
      var step = chW / 7;
      var goal = goalMl();
      // 和卡里的 7 天图一样从周六起排，战绩图与界面顺序保持一致
      var weekKeys = weekOrder(
        (function () {
          var ks = [];
          for (var n = 6; n >= 0; n--) ks.push(shiftKey(state.today, -n));
          return ks;
        })(),
      );
      for (var i = 0; i < 7; i++) {
        var key = weekKeys[i];
        var ml = state.days[key] ? Number(state.days[key].ml) || 0 : 0;
        var ratio = clamp(ml / goal, 0, 1);
        var bh = Math.max(6, ratio * barAreaH);
        var bx = chX + step * i + (step - barW) / 2;
        var by = barAreaY + barAreaH - bh;
        roundRect(ctx, bx, by, barW, bh, 12);
        var bgrad = ctx.createLinearGradient(0, by, 0, by + bh);
        if (ml >= goal) {
          bgrad.addColorStop(0, '#63d6bb');
          bgrad.addColorStop(1, '#2fb89c');
        } else {
          bgrad.addColorStop(0, '#a9dcf5');
          bgrad.addColorStop(1, '#6bb8e6');
        }
        ctx.fillStyle = bgrad;
        ctx.fill();
        ctx.fillStyle = '#8798a6';
        ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        var p = key.split('-');
        var dow = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
        ctx.fillText(d.weekdays[dow], chX + step * i + step / 2, barAreaY + barAreaH + 12);
      }

      // badges
      drawBadgeShelf(ctx, chX, 1160, chW, d, badgeCountOn());

      // quote
      ctx.fillStyle = '#5c6f7f';
      ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(posterQuote(), W / 2, 1302);

      ctx.fillStyle = '#9fb2c2';
      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(d.posterLocal, W / 2, 1346);

      return canvas.toDataURL('image/png');
    });
  }

  /* ---------- events ---------- */

  function bindEvents() {
    $('btn-add-cup').addEventListener('click', function () {
      addDrink(cupMl());
    });

    $('btn-add-half').addEventListener('click', function () {
      addDrink(Math.max(1, Math.round(cupMl() / 2)));
    });

    $('btn-undo').addEventListener('click', undo);

    $('chk-remind').addEventListener('change', function (ev) {
      if (!ev.target.checked) {
        var armed = state.armKey === 'remind-off' && Date.now() - state.armAt < ARM_MS;
        if (!armed) {
          // 关提醒是"以后再也不催"，比清账本更容易后悔：先回弹，第二次才真关。
          ev.target.checked = true;
          armSwitch();
          return;
        }
      }
      disarmActions();
      state.prefs.reminderEnabled = !!ev.target.checked;
      state.lastActionAt = Date.now();
      state.lastNudgeAt = 0;
      if (!state.prefs.reminderEnabled) dismissSkillBubble();
      saveStore();
      renderReminder();
      syncDock();
    });

    $('btn-settings').addEventListener('click', function () {
      state.view = state.view === 'main' ? 'ledger' : 'main';
      renderAll();
    });

    $('btn-details').addEventListener('click', function () {
      state.view = 'ledger';
      renderAll();
    });

    // 主视图的徽章条：整条就是入口，点进去把账本里的徽章墙带到眼前
    var railBtn = $('btn-badges');
    if (railBtn) {
      railBtn.addEventListener('click', function () {
        state.view = 'ledger';
        renderAll();
        var wall = $('badge-wall');
        if (wall && wall.scrollIntoView) wall.scrollIntoView({ block: 'nearest' });
      });
    }

    $('btn-reset-today').addEventListener('click', function () {
      resetToday(this);
    });
    $('btn-clear-history').addEventListener('click', function () {
      clearHistory(this);
    });

    $('cat-bubble').addEventListener('click', function () {
      var el = $('cat-bubble');
      el.dataset.locked = '0';
      renderBubble(true);
    });

    $('btn-copy').addEventListener('click', function () {
      var d = dict();
      buildPoster()
        .then(function (dataUrl) {
          if (!window.KuroSkill || !window.KuroSkill.image) {
            showToast(d.copyFail);
            return null;
          }
          return window.KuroSkill.image.copyPng(dataUrl).then(function () {
            showToast(d.copied);
          });
        })
        .catch(function () {
          showToast(dict().copyFail);
        });
    });

    $('btn-save').addEventListener('click', function () {
      buildPoster()
        .then(function (dataUrl) {
          if (!window.KuroSkill || !window.KuroSkill.image) {
            showToast(dict().saveFail);
            return null;
          }
          var fname = 'KuroCat-Water-' + state.today + '.png';
          return window.KuroSkill.image.savePng(dataUrl, fname).then(function (res) {
            if (res && res.path) {
              showToast(fmt(dict().saved, { path: res.path }));
            } else {
              showToast(dict().saved.replace('{path}', fname));
            }
          });
        })
        .catch(function () {
          showToast(dict().saveFail);
        });
    });

    window.addEventListener('beforeunload', function () {
      if (state.tickTimer) window.clearInterval(state.tickTimer);
    });
  }

  function fallbackCatSvg() {
    var wrap = $('cat-fallback');
    if (!wrap) return;
    wrap.innerHTML =
      '<svg viewBox="0 0 200 150" width="200" height="150" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="100" cy="141" rx="46" ry="7" fill="#dbe8f2"/>' +
      '<path d="M142 116c20-4 24-20 16-32" stroke="#262a33" stroke-width="11" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="106" rx="36" ry="31" fill="#262a33"/>' +
      '<path d="M74 84C74 60 84 48 100 48c16 0 26 12 26 36 0 20-10 30-26 30S74 104 74 84Z" fill="#262a33"/>' +
      '<path d="M78 62 70 34c-1-4 3-6 6-4l16 12Z" fill="#262a33"/>' +
      '<path d="M122 62 130 34c1-4-3-6-6-4l-16 12Z" fill="#262a33"/>' +
      '<path d="M79 52 74 38l9 7Z" fill="#e58fa4" opacity="0.55"/>' +
      '<path d="M121 52 126 38l-9 7Z" fill="#e58fa4" opacity="0.55"/>' +
      '<ellipse cx="90" cy="80" rx="7.5" ry="8.5" fill="#c8f538"/>' +
      '<ellipse cx="110" cy="80" rx="7.5" ry="8.5" fill="#c8f538"/>' +
      '<ellipse cx="90" cy="80" rx="3.4" ry="6" fill="#12151a"/>' +
      '<ellipse cx="110" cy="80" rx="3.4" ry="6" fill="#12151a"/>' +
      '<circle cx="91.6" cy="77" r="1.5" fill="#ffffff" opacity="0.9"/>' +
      '<circle cx="111.6" cy="77" r="1.5" fill="#ffffff" opacity="0.9"/>' +
      '<path d="M96 92h8l-4 4z" fill="#e58fa4"/>' +
      '<path d="M100 96v3M100 99c-1.5 2-4 2-5 .5M100 99c1.5 2 4 2 5 .5" stroke="#7d8a96" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M78 86h-9M78 91h-9M122 86h9M122 91h9" stroke="#8b98a4" stroke-width="1.3" stroke-linecap="round"/>' +
      '<ellipse cx="80" cy="132" rx="11" ry="7" fill="#262a33"/>' +
      '<ellipse cx="120" cy="132" rx="11" ry="7" fill="#262a33"/>' +
      '<rect x="76" y="98" width="48" height="42" rx="7" fill="#ffffff" stroke="#c9e2f2" stroke-width="2"/>' +
      '<path d="M78 118h44v18a6 6 0 0 1-6 6H84a6 6 0 0 1-6-6z" fill="#8fd5f6"/>' +
      '<path d="M124 108c6 0 9 3 9 8s-3 8-9 8" stroke="#c9e2f2" stroke-width="2.4"/>' +
      '<path d="M78 118h44" stroke="#ffffff" stroke-width="1.6" opacity="0.8"/>' +
      '<path d="M86 92h20" stroke="#e6eff7" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
  }

  function detectLang(init) {
    var loc = '';
    if (init && typeof init.locale === 'string') loc = init.locale;
    else if (navigator && navigator.language) loc = navigator.language;
    return String(loc || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function seedDemo() {
    var keys = [];
    for (var i = 6; i >= 0; i--) keys.push(shiftKey(state.today, -i));
    var samples = [1700, 2250, 1400, 2000, 1850, 2400];
    for (var j = 0; j < keys.length; j++) {
      var ml = j === keys.length - 1 ? 1020 : samples[j % samples.length];
      var log = [];
      var parts = j === keys.length - 1 ? 4 : 8;
      for (var k = 0; k < parts; k++) {
        var hour = 9 + k * 2;
        var mm = (k * 17) % 60;
        log.push({ t: pad2(Math.min(22, hour)) + ':' + pad2(mm), ml: k === parts - 1 && j === keys.length - 1 ? 30 : 250 });
      }
      state.days[keys[j]] = { ml: ml, log: log };
    }
    state.days[state.today] = {
      ml: 1020,
      log: [
        { t: '08:42', ml: 250 },
        { t: '10:15', ml: 250 },
        { t: '13:06', ml: 250 },
        { t: '15:48', ml: 270 }
      ]
    };
  }

  function bootstrap() {
    state.today = todayKey();
    fallbackCatSvg();
    bindEvents();

    if (!window.KuroSkill) {
      state.lang = detectLang(null);
      if (!state.trackFrom) state.trackFrom = state.today;
      seedDemo();
      renderAll();
      window.setTimeout(function () {
        showToast(dict().demoNote);
      }, 700);
      return;
    }

    state.host = true;
    window.KuroSkill.ready()
      .then(function (init) {
        state.lang = detectLang(init);
        if (init && init.petMeta) state.petMeta = init.petMeta;
        return loadStore();
      })
      .then(function (raw) {
        applyStore(raw);
        if (!state.trackFrom) state.trackFrom = state.today;
        ensureDay();
        renderAll();
        return captureCat('current');
      })
      .then(function () {
        renderBubble(true);
        if (!state.lastActionAt) state.lastActionAt = Date.now();
        if (state.tickTimer) window.clearInterval(state.tickTimer);
        state.tickTimer = window.setInterval(tick, 20000);
        // 先看上次断在哪，再开始新心跳，否则 gap 会被这一次 tick 抹平。
        checkGap();
        tick();
        renderReminder();
        if (window.KuroSkill.on) {
          window.KuroSkill.on('pet-changed', function () {
            captureCat('current');
          });
        }
      })
      .catch(function () {
        renderAll();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
