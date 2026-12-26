/* ============================================================
 * 猫咪种田 · Cat Farm  (KCS-CAT-FARM)
 * ------------------------------------------------------------
 * 纯离线沙箱技能：零网络请求、零按键内容记录。
 * 生长养分来自宿主 Rust 内核聚合的「每小时按键次数」，
 * 只读取总数，不接触任何字符、密码框或窗口标题。
 * 全部逻辑明文可读，MIT License，作者：IOoOI
 * ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
   * 0. 常量与数值平衡
   * -------------------------------------------------------- */

  var VERSION = '1.0.7';
  var SAVE_KEY = 'catFarmState';
  var SAVE_BUDGET = 60 * 1024;
  var FIELD_COUNT = 12;
  var PAGE_SIZE = 6;
  var FREE_PLOTS = 3;
  var POLL_MS = 2000;
  var WATER_LIMIT = 3;
  var WATER_RATIO = 0.09;

  /* 第 1–3 块免费；第 4 块起用金币解锁（共 12 块，分两页）
   * 解锁曲线按「约一个月集齐」设计：合计 2,430 G，
   * 以日均 7,000 键、平均 80–90 G/天估算约 27–30 天；第 4 块约 1 天、第 5 块约 2 天 */
  var PLOT_COSTS = [0, 0, 0, 40, 80, 140, 200, 280, 340, 400, 450, 500];

  /* 无级生长节奏：need = 基础键数 × paceMul
   * 0.5× = 最快（悠闲），1.0× = 标准，4.0× = 最耐玩（肝帝） */
  var PACE_MIN = 0.5;
  var PACE_MAX = 4.0;
  var PACE_STEP = 0.05;

  /* 田地档位：按累计收获次数解锁
   * 门槛从 6 / 18 / 40 提到 15 / 50 / 125，阻止只刷低级作物几天就开完商店 */
  var TIERS = [
    { id: 1, nick: '入门', en: 'Starter', unlock: 0 },
    { id: 2, nick: '时令', en: 'Seasonal', unlock: 15 },
    { id: 3, nick: '精细', en: 'Premium', unlock: 50 },
    { id: 4, nick: '珍稀', en: 'Rare', unlock: 125 }
  ];
  var LEGACY_TIER_UNLOCK = [0, 6, 18, 40];

  /* 18 种作物 · 4 档
   * seed  = 种子售价（金币）
   * lb    = 一茬产量（斤）
   * price = 收购价（金币/斤），参考现实菜市场零售价
   * need  = 「标准」节奏下成熟所需键入次数
   *
   * 设计逻辑（按真实节奏 ≈1000 键/小时校准）：
   *   种子价 = max(原价, 单茬毛收入 × 30%)，按「能赚多少」定价，避免高收益作物用极低种子价套利
   *   同键数收益随档位阶梯上升：入门 ≈6 G/千键 → 时令 ≈8 → 精细 ≈10 → 珍稀 ≈13
   *   入门一茬 42–66 分钟，时令 1.5–2.3 小时，精细 2.6–3.5 小时，珍稀 3.8–4.7 小时
   *   同档内单茬净赚大体随键数上升，但「每千键收益」基本持平，不存在明显吃亏的作物
   */
  var CROPS = [
    { id: 'baicai', zh: '小白菜', tw: '小白菜', en: 'Pak Choi', emoji: '🥬', tier: 1, seed: 2, lb: 4, price: 1.5, need: 700 },
    { id: 'tudou', zh: '土豆', tw: '馬鈴薯', en: 'Potato', emoji: '🥔', tier: 1, seed: 3, lb: 3, price: 2.5, need: 800 },
    { id: 'xiaomai', zh: '小麦', tw: '小麥', en: 'Wheat', emoji: '🌾', tier: 1, seed: 5, lb: 3, price: 3.5, need: 900 },
    { id: 'yumi', zh: '玉米', tw: '玉米', en: 'Corn', emoji: '🌽', tier: 1, seed: 3, lb: 3, price: 3, need: 1000 },
    { id: 'hongshu', zh: '红薯', tw: '番薯', en: 'Sweet Potato', emoji: '🍠', tier: 1, seed: 3, lb: 4, price: 2.5, need: 1100 },

    { id: 'huluobo', zh: '胡萝卜', tw: '紅蘿蔔', en: 'Carrot', emoji: '🥕', tier: 2, seed: 5, lb: 4, price: 4, need: 1500 },
    { id: 'huanggua', zh: '黄瓜', tw: '黃瓜', en: 'Cucumber', emoji: '🥒', tier: 2, seed: 6, lb: 5, price: 4, need: 1700 },
    { id: 'lajiao', zh: '辣椒', tw: '辣椒', en: 'Chili', emoji: '🌶️', tier: 2, seed: 7, lb: 3, price: 8, need: 1900 },
    { id: 'fanqie', zh: '番茄', tw: '番茄', en: 'Tomato', emoji: '🍅', tier: 2, seed: 8, lb: 5, price: 5, need: 2100 },
    { id: 'qiezi', zh: '茄子', tw: '茄子', en: 'Eggplant', emoji: '🍆', tier: 2, seed: 7, lb: 5, price: 4.5, need: 2300 },

    { id: 'nangua', zh: '南瓜', tw: '南瓜', en: 'Pumpkin', emoji: '🎃', tier: 3, seed: 11, lb: 14, price: 2.5, need: 2600 },
    { id: 'xianggu', zh: '香菇', tw: '香菇', en: 'Shiitake', emoji: '🍄', tier: 3, seed: 14, lb: 4, price: 12, need: 2900 },
    { id: 'caomei', zh: '草莓', tw: '草莓', en: 'Strawberry', emoji: '🍓', tier: 3, seed: 14, lb: 4, price: 12, need: 3200 },
    { id: 'xigua', zh: '西瓜', tw: '西瓜', en: 'Watermelon', emoji: '🍉', tier: 3, seed: 14, lb: 16, price: 3, need: 3500 },

    { id: 'putao', zh: '葡萄', tw: '葡萄', en: 'Grape', emoji: '🍇', tier: 4, seed: 23, lb: 5, price: 15, need: 3800 },
    { id: 'mangguo', zh: '芒果', tw: '芒果', en: 'Mango', emoji: '🥭', tier: 4, seed: 22, lb: 6, price: 12, need: 4100 },
    { id: 'boluo', zh: '菠萝', tw: '鳳梨', en: 'Pineapple', emoji: '🍍', tier: 4, seed: 24, lb: 9, price: 9, need: 4400 },
    { id: 'chelizi', zh: '车厘子', tw: '車厘子', en: 'Cherry', emoji: '🍒', tier: 4, seed: 27, lb: 3, price: 30, need: 4700 }
  ];

  // Append only. Earlier clients identify the original crops by their array indices.
  var CROSSES = [
    ['xiaomai','yumi','goldcorn'],
    ['tudou','hongshu','moonroot'],
    ['fanqie','lajiao','rubypepper'],
    ['caomei','xigua','starberry']
  ];
  var SEASONS = ['frost','sakura','lotus','maple'];
  CROPS.push(
    {id:'goldcorn',zh:'蜜金玉米',tw:'蜜金玉米',en:'Honey Corn',emoji:'🌽',tier:2,level:6,seed:0,lb:4,price:4,need:2100},
    {id:'moonroot',zh:'月光薯',tw:'月光薯',en:'Moon Tuber',emoji:'🍠',tier:2,level:6,seed:0,lb:4,price:6,need:2600},
    {id:'rubypepper',zh:'红宝椒',tw:'紅寶椒',en:'Ruby Pepper',emoji:'🌶️',tier:2,level:6,seed:0,lb:4,price:8,need:3200},
    {id:'starberry',zh:'星莓',tw:'星莓',en:'Starberry',emoji:'🍓',tier:3,level:6,seed:0,lb:5,price:8,need:3700},
    {id:'frost',zh:'冰晶萝卜',tw:'冰晶蘿蔔',en:'Frost Radish',emoji:'❄️',tier:2,level:10,seed:10,lb:5,price:7,need:2400},
    {id:'sakura',zh:'樱花豆',tw:'櫻花豆',en:'Cherry Bean',emoji:'🌸',tier:2,level:10,seed:8,lb:4,price:7,need:1950},
    {id:'lotus',zh:'莲蓬',tw:'蓮蓬',en:'Lotus Pod',emoji:'🪷',tier:2,level:10,seed:9,lb:4,price:8,need:2200},
    {id:'maple',zh:'枫糖瓜',tw:'楓糖瓜',en:'Maple Squash',emoji:'🍁',tier:2,level:10,seed:12,lb:7,price:6,need:2850}
  );
  var CROP_MAP = {};
  for (var ci = 0; ci < CROPS.length; ci++) {
    CROP_MAP[CROPS[ci].id] = CROPS[ci];
  }
  var CROP_INDEX = {};
  for (var cj = 0; cj < CROPS.length; cj++) {
    CROP_INDEX[CROPS[cj].id] = cj;
  }
  var VISIT_STEAL_RATE = 0.1;

  /* 内置手绘小黑猫：抓不到用户猫咪时兜底，也用于纯浏览器预览 */
  var FALLBACK_CAT_SVG =
    '<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse cx="120" cy="228" rx="66" ry="9" fill="rgba(60,45,30,0.16)"/>' +
    '<path d="M168 196c26-6 42-28 34-48-4-10-14-14-22-9-7 4-9 13-5 20 3 6 10 8 16 6" fill="none" stroke="#37324a" stroke-width="13" stroke-linecap="round"/>' +
    '<ellipse cx="120" cy="166" rx="54" ry="60" fill="#37324a"/>' +
    '<ellipse cx="120" cy="150" rx="30" ry="40" fill="#f4ecdb"/>' +
    '<ellipse cx="96" cy="208" rx="17" ry="10" fill="#f4ecdb"/>' +
    '<ellipse cx="144" cy="208" rx="17" ry="10" fill="#f4ecdb"/>' +
    '<path d="M80 72 74 34l34 18z" fill="#37324a"/>' +
    '<path d="M160 72l6-38-34 18z" fill="#37324a"/>' +
    '<path d="M84 64l-4-22 20 11z" fill="#e8a0a8"/>' +
    '<path d="M156 64l4-22-20 11z" fill="#e8a0a8"/>' +
    '<circle cx="120" cy="96" r="50" fill="#3b3652"/>' +
    '<ellipse cx="101" cy="94" rx="10" ry="12" fill="#f7d774"/>' +
    '<ellipse cx="139" cy="94" rx="10" ry="12" fill="#f7d774"/>' +
    '<ellipse cx="101" cy="95" rx="3.6" ry="9" fill="#241f33"/>' +
    '<ellipse cx="139" cy="95" rx="3.6" ry="9" fill="#241f33"/>' +
    '<circle cx="103" cy="90" r="2.6" fill="#fffdf4"/>' +
    '<circle cx="141" cy="90" r="2.6" fill="#fffdf4"/>' +
    '<ellipse cx="120" cy="116" rx="16" ry="11" fill="#f4ecdb"/>' +
    '<path d="M120 110l-6 5h12z" fill="#e08b9b"/>' +
    '<path d="M120 116v5M120 121c-2 3-6 3-8 0M120 121c2 3 6 3 8 0" stroke="#6b5b46" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M92 112l-24-5M92 120l-24 4M148 112l24-5M148 120l24 4" stroke="#efe6d4" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>' +
    '</svg>';

  /* ----------------------------------------------------------
   * 1. 文案（zh-CN / zh-TW / en-US，其余语言回落到 en-US）
   * -------------------------------------------------------- */

  var STRINGS = {
    'zh-CN': {
      title: '猫咪种田',
      farmSuffix: '的农场',
      todayKeys: '今日全田键入',
      fieldRemaining: '全田还差 {n} 键',
      dockMatureUnit: '块',
      dockMatureBadge: '可收',
      dockKeysPrefix: '还差 ',
      dockKeysUnit: '键',
      dockEmptyValue: '空地',
      dockMatureTip: '有 {n} 块成熟，点击打开农场收获',
      dockKeysTip: '最快可收：{name} 还差 {n} 键；全田还差 {sum} 键',
      dockEmptyTip: '田里还没有作物，点击打开农场播种',
      dockPestValue: '有虫',
      dockPestTip: '田里有虫，点击打开农场捉虫',
      matureBubbleTitle: '「{name}」成熟啦！',
      matureBubbleMultiTitle: '有 {n} 块作物成熟了！',
      matureBubbleSub: '回农场收获吧',
      visitTitle: '串门农场',
      visitLiveTitle: '串门农场 · 联机中',
      visitPeerFallback: '串门好友',
      visitHostUnsupported: '需要 KuroCat 5.2.7+ 的串门联机支持',
      visitOfflineTitle: '还没有进入串门房间',
      visitOfflineDesc: '请先在 KuroCat 主界面进入好友或陌生人的串门房间，再回来打开「串门农场」邀请 TA 一起经营。',
      visitRefresh: '刷新房间',
      visitInvite: '邀请 {name} 一起经营农场',
      visitInviteWaiting: '等待 {name} 接受邀请…',
      visitCancelInvite: '取消邀请',
      visitIncoming: '{name} 邀请你一起经营农场',
      visitAccept: '接受',
      visitDecline: '谢绝',
      visitExit: '退出联机',
      visitJoined: '已和 {name} 一起经营农场',
      visitPeerLeft: '好友离开了农场',
      visitInviteDeclined: '好友谢绝了邀请',
      visitInviteCancelled: '对方取消了邀请',
      visitInviteFailed: '邀请失败，请确认仍在串门房间',
      visitFriendAdd: '加为好友',
      visitFriendSent: '好友申请已发送',
      visitFriendAccept: '同意好友申请',
      visitFriendDecline: '拒绝',
      visitFriendFriends: '已互为好友',
      visitFriendDeclined: '对方拒绝了申请',
      visitFriendDeclinedByMe: '已拒绝好友申请',
      visitFriendAgain: '再次申请',
      visitFriendSuccess: '你们已成为好友',
      visitFriendError: '好友操作失败',
      visitPeerFarm: '好友的农场',
      visitNoPeerFarm: '等待好友同步农场…',
      visitMature: '可偷',
      visitGrowing: '生长中',
      visitEmptyPlot: '空地',
      visitStolen: '已偷过',
      visitSteal: '偷菜',
      visitStealing: '正在偷…',
      visitNeedFriend: '成为好友后才能偷菜',
      visitGiftNote: '偷菜是好友间的小彩蛋：每块成熟田可偷一次，系统给偷菜者少量金币，不扣好友收成。',
      visitPrivacy: '联机只通过 KuroCat 的串门中继同步当前房间；沙箱内没有直接网络请求。',
      visitStealOk: '从好友农场偷到 {name}，+{n} G',
      visitStealGone: '手慢了，这块作物已经被收走',
      visitStealTaken: '这块已经有好朋友偷过啦',
      visitStealNeedFriend: '先和 TA 成为好友，才能偷菜',
      visitStealTimeout: '好友没有回应，稍后再试',
      visitStealOwnerToast: '好友顺手偷走了 {name} 的一点收成（你的收获不变）',
      visitOwnerWait: '等好友通过串门一起进入农场…',
      todayInputs: '今日全田输入',
      fieldRemainingInput: '全田还差 {n} 次输入',
      growingTipInput: '还差 {n} 次输入，继续加油',
      dockInputUnit: '次输入',
      dockInputTip: '最快可收：{name} 还差 {n} 次输入；全田还差 {sum} 次输入',
      statLineInput: '收获 {n} 茬 · 今日 {keys} 次输入 · Lv.{lv}',
      clickGrowthTitle: '鼠标点击也推进成长',
      clickGrowthOn: '计入点击',
      clickGrowthOff: '仅键盘',
      clickGrowthNote: '开启后，今日每次鼠标点击会和键盘键入一样，作为 1 次输入平分给正在生长的田；关闭时只计算键盘键入。切换只影响之后的新增输入，不会把今天更早的点击一次性补算。',
      growNoteInput: '今日输入按每 1 次平分给所有生长中的田（鼠标点击开关见上），需要更多输入的作物会更晚熟；浇水每次 +9%，每个阶段 1 次，每块田最多 3 次。',
      clickStats: '今日：{keys} 次键盘 + {clicks} 次点击',
      clickGrowthOnToast: '已开启：鼠标点击也会推进作物成长',
      clickGrowthOffToast: '已关闭：只有键盘键入推进作物成长',
      checkin: '签到',
      checkinReady: '可领',
      checkinBadgeDone: '已签',
      checkinGain: '签到成功，获得 {n} 金币！',
      checkinDone: '今天已经签到过了，明天再来吧',
      checkinReadyTip: '每日签到：随机领取 2–5 金币',
      checkinDoneTip: '今天已签到，明天可再领取',
      growing: '生长中',
      harvested: '累计收获',
      income: '总收入',
      shop: '农场商店',
      bag: '背包',
      card: '收成卡',
      settings: '设置',
      close: '关闭',
      paceFast: '悠闲',
      paceStd: '标准',
      paceSlow: '肝帝',
      harvestAll: '一键收获',
      empty: '空地',
      emptyHint: '点一下，种点什么',
      statusGrowing: '生长中',
      statusMature: '可收获',
      statusPest: '生虫了',
      statusSprout: '发芽',
      plotNo: '第 {n} 块',
      keysLeft: '本块剩余进度 {n}',
      water: '浇水',
      waterTitle: '浇水催熟 9%（每阶段 1 次）',
      waterStageDone: '本阶段已经浇过水了，等它长到下一阶段再浇。',
      waterStageDoneShort: '已浇',
      waterFullShort: '浇满',
      sellTag: '卖 {n} G',
      shopTitle: '农场商店',
      bagTitle: '背包',
      seedsTab: '种子',
      stockTab: '仓库',
      stockTitle: '仓库',
      stockHint: '收获的作物会先放进仓库；可手动卖出，也可以切成自动卖出。',
      stockEmpty: '仓库还是空的，去田里收获吧',
      autoSell: '自动卖出',
      manualSell: '手动卖出',
      sellModeHint: '自动卖出：成熟收获直接换金币；手动卖出：先入库，需要在这里卖出。',
      sellOne: '卖出',
      sellAll: '全部卖出',
      sellAllValue: '全部卖出 +{n} G',
      stockUnit: '{lb} 斤/份',
      stockMeta: '×{n} · 共 {gold} G',
      storedToast: '{name} 已入库（{lb} 斤）',
      harvestedAllStock: '一键收获 {n} 茬，已入库',
      harvestStore: '收获入库',
      harvestSell: '收获 +{n} G',
      soldToast: '卖出 {name} ×{n} 份，+{gold} G',
      soldAllToast: '仓库已清空，+{n} G',
      autoSellOn: '已开启自动卖出：收获直接换金币',
      autoSellOff: '已切换为手动卖出：收获会先入库',
      settingsTitle: '农场设置',
      plantTitle: '第 {n} 块田 · 选种子',
      cardTitle: '农场收成卡',
      buy: '买种子',
      bought: '买到 {name} ×1',
      notEnoughGold: '金币不够，先去仓库卖点收成吧',
      locked: '未解锁',
      lockedHint: '累计收获 {n} 次后解锁「{tier}」档',
      lockedPlot: '未解锁',
      unlock: '解锁',
      unlockOrder: '需按顺序 · 先解第 {n} 块',
      unlockNeedGold: '还差 {n} G 才能解锁这块地',
      unlockDone: '解锁了第 {n} 块地！',
      pageLabel: '第 {n} 页',
      onlyInClient: '此功能仅在 KuroCat 客户端内可用',
      needKeys: '约 {n} 键成熟',
      sellFor: '卖出 {n} G',
      net: '净赚 {n} G',
      plant: '种下',
      planted: '种下 {name}，接着敲键盘吧',
      matureTip: '「{name}」熟了，可以收获了',
      growingTip: '还差 {n} 键，继续敲',
      waterDone: '浇水成功，{name} 长得更快了',
      waterFull: '这块田一共只能浇 3 次，已经浇满啦',
      pestFirst: '先点 🐛 把虫捉掉再浇水',
      pestCaught: '抓到一只虫！作物恢复生长',
      pestSpawn: '有块田生虫了，点 🐛 捉掉它',
      harvestedToast: '卖出 {name} {lb} 斤，+{n} G',
      harvestedAll: '一键收获，+{n} G',
      noSeeds: '背包里没有可种的种子',
      bagEmpty: '背包空空，先去商店买种子',
      save: '保存 PNG',
      copy: '复制 PNG',
      cardSaved: '收成卡已保存',
      cardCopied: '收成卡已复制，去粘贴吧',
      cardFailed: '导出失败，请重试',
      noExport: '当前客户端不支持导出图片',
      reset: '清空农场',
      resetConfirm: '再点一次确认清空',
      resetDone: '农场已清空，重新开始',
      source: '查看开源代码',
      privacy: '单人玩法本地离线运行：只读取每小时按键/点击次数，不记录按键内容；联机只经 KuroCat 串门中继。',
      language: '语言',
      langAuto: '自动',
      langZh: '简体',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: '生长节奏',
      paceNote: '拖动滑块无级调节：0.5× 最快、1× 标准、4× 最耐玩；换档时当前作物进度百分比保持不变。',
      growNote: '今日键数按每键平分给所有生长中的田，需要更多键数的作物会更晚熟；浇水每次 +9%，每个阶段 1 次，每块田最多 3 次。',
      reminderTitle: '下班提醒',
      reminderDesc: '在客户端「互动 → 技能」里开启下班时间提醒后，到点小猫会提醒你回农场收菜。',
      cardHint: '分享桌宠、12 块田、收获图鉴、等级解锁进度和奇遇次数。',
      paused: '暂停生长',
      totalEarned: '总收入 {n} G',
      account: '{days} 天 · 收获 {n} 茬',
      statLine: '收获 {n} 茬 · 今日 {keys} 键 · Lv.{lv}',
      catTalk: ['喵～该浇水啦', '这块田我守着', '熟了熟了，快收', '（蹲在田埂上发呆）', '小鱼干有着落了'],
    },
    'zh-TW': {
      title: '貓咪種田',
      farmSuffix: '的農場',
      todayKeys: '今日全田鍵入',
      fieldRemaining: '全田還差 {n} 鍵',
      dockMatureUnit: '塊',
      dockMatureBadge: '可收',
      dockKeysPrefix: '還差 ',
      dockKeysUnit: '鍵',
      dockEmptyValue: '空地',
      dockMatureTip: '有 {n} 塊成熟，點擊開啟農場收成',
      dockKeysTip: '最快可收：{name} 還差 {n} 鍵；全田還差 {sum} 鍵',
      dockEmptyTip: '田裡還沒有作物，點擊開啟農場播種',
      dockPestValue: '有蟲',
      dockPestTip: '田裡有蟲，點擊開啟農場捉蟲',
      matureBubbleTitle: '「{name}」成熟啦！',
      matureBubbleMultiTitle: '有 {n} 塊作物成熟了！',
      matureBubbleSub: '回農場收成吧',
      visitTitle: '串門農場',
      visitLiveTitle: '串門農場 · 聯機中',
      visitPeerFallback: '串門好友',
      visitHostUnsupported: '需要 KuroCat 5.2.7+ 的串門聯機支援',
      visitOfflineTitle: '還沒有進入串門房間',
      visitOfflineDesc: '請先在 KuroCat 主介面進入好友或陌生人的串門房間，再回來打開「串門農場」邀請 TA 一起經營。',
      visitRefresh: '重新整理房間',
      visitInvite: '邀請 {name} 一起經營農場',
      visitInviteWaiting: '等待 {name} 接受邀請…',
      visitCancelInvite: '取消邀請',
      visitIncoming: '{name} 邀請你一起經營農場',
      visitAccept: '接受',
      visitDecline: '謝絕',
      visitExit: '退出聯機',
      visitJoined: '已和 {name} 一起經營農場',
      visitPeerLeft: '好友離開了農場',
      visitInviteDeclined: '好友謝絕了邀請',
      visitInviteCancelled: '對方取消了邀請',
      visitInviteFailed: '邀請失敗，請確認仍在串門房間',
      visitFriendAdd: '加為好友',
      visitFriendSent: '好友申請已送出',
      visitFriendAccept: '同意好友申請',
      visitFriendDecline: '拒絕',
      visitFriendFriends: '已互為好友',
      visitFriendDeclined: '對方拒絕了申請',
      visitFriendDeclinedByMe: '已拒絕好友申請',
      visitFriendAgain: '再次申請',
      visitFriendSuccess: '你們已成為好友',
      visitFriendError: '好友操作失敗',
      visitPeerFarm: '好友的農場',
      visitNoPeerFarm: '等待好友同步農場…',
      visitMature: '可偷',
      visitGrowing: '生長中',
      visitEmptyPlot: '空地',
      visitStolen: '已偷過',
      visitSteal: '偷菜',
      visitStealing: '正在偷…',
      visitNeedFriend: '成為好友後才能偷菜',
      visitGiftNote: '偷菜是好友間的小彩蛋：每塊成熟田可偷一次，系統給偷菜者少量金幣，不扣好友收成。',
      visitPrivacy: '聯機只透過 KuroCat 的串門中繼同步目前房間；沙盒內沒有直接網路請求。',
      visitStealOk: '從好友農場偷到 {name}，+{n} G',
      visitStealGone: '手慢了，這塊作物已經被收走',
      visitStealTaken: '這塊已經有好朋友偷過啦',
      visitStealNeedFriend: '先和 TA 成為好友，才能偷菜',
      visitStealTimeout: '好友沒有回應，稍後再試',
      visitStealOwnerToast: '好友順手偷走了 {name} 的一點收成（你的收成不變）',
      visitOwnerWait: '等好友透過串門一起進入農場…',
      todayInputs: '今日全田輸入',
      fieldRemainingInput: '全田還差 {n} 次輸入',
      growingTipInput: '還差 {n} 次輸入，繼續加油',
      dockInputUnit: '次輸入',
      dockInputTip: '最快可收：{name} 還差 {n} 次輸入；全田還差 {sum} 次輸入',
      statLineInput: '收成 {n} 茬 · 今日 {keys} 次輸入 · Lv.{lv}',
      clickGrowthTitle: '滑鼠點擊也推進成長',
      clickGrowthOn: '計入點擊',
      clickGrowthOff: '僅鍵盤',
      clickGrowthNote: '開啟後，今日每次滑鼠點擊會和鍵盤鍵入一樣，作為 1 次輸入平分給正在生長的田；關閉時只計算鍵盤鍵入。切換只影響之後的新增輸入，不會把今天更早的點擊一次性補算。',
      growNoteInput: '今日輸入按每 1 次平分給所有生長中的田（滑鼠點擊開關見上），需要更多輸入的作物會更晚熟；澆水每次 +9%，每個階段 1 次，每塊田最多 3 次。',
      clickStats: '今日：{keys} 次鍵盤 + {clicks} 次點擊',
      clickGrowthOnToast: '已開啟：滑鼠點擊也會推進作物成長',
      clickGrowthOffToast: '已關閉：只有鍵盤鍵入推進作物成長',
      checkin: '簽到',
      checkinReady: '可領',
      checkinBadgeDone: '已簽',
      checkinGain: '簽到成功，獲得 {n} 金幣！',
      checkinDone: '今天已經簽到過了，明天再來吧',
      checkinReadyTip: '每日簽到：隨機領取 2–5 金幣',
      checkinDoneTip: '今天已簽到，明天可再領取',
      growing: '生長中',
      harvested: '累計收成',
      income: '總收入',
      shop: '農場商店',
      bag: '背包',
      card: '收成卡',
      settings: '設定',
      close: '關閉',
      paceFast: '悠閒',
      paceStd: '標準',
      paceSlow: '爆肝',
      harvestAll: '一鍵收成',
      empty: '空地',
      emptyHint: '點一下，種點什麼',
      statusGrowing: '生長中',
      statusMature: '可收成',
      statusPest: '長蟲了',
      statusSprout: '發芽',
      plotNo: '第 {n} 塊',
      keysLeft: '本塊剩餘進度 {n}',
      water: '澆水',
      waterTitle: '澆水催熟 9%（每階段 1 次）',
      waterStageDone: '本階段已經澆過水了，等它長到下一階段再澆。',
      waterStageDoneShort: '已澆',
      waterFullShort: '澆滿',
      sellTag: '賣 {n} G',
      shopTitle: '農場商店',
      bagTitle: '背包',
      seedsTab: '種子',
      stockTab: '倉庫',
      stockTitle: '倉庫',
      stockHint: '收成的作物會先放進倉庫；可手動賣出，也可以切成自動賣出。',
      stockEmpty: '倉庫還是空的，去田裡收成吧',
      autoSell: '自動賣出',
      manualSell: '手動賣出',
      sellModeHint: '自動賣出：成熟收成直接換金幣；手動賣出：先入庫，需要在這裡賣出。',
      sellOne: '賣出',
      sellAll: '全部賣出',
      sellAllValue: '全部賣出 +{n} G',
      stockUnit: '{lb} 斤/份',
      stockMeta: '×{n} · 共 {gold} G',
      storedToast: '{name} 已入庫（{lb} 斤）',
      harvestedAllStock: '一鍵收成 {n} 茬，已入庫',
      harvestStore: '收成入庫',
      harvestSell: '收成 +{n} G',
      soldToast: '賣出 {name} ×{n} 份，+{gold} G',
      soldAllToast: '倉庫已清空，+{n} G',
      autoSellOn: '已開啟自動賣出：收成直接換金幣',
      autoSellOff: '已切換為手動賣出：收成會先入庫',
      settingsTitle: '農場設定',
      plantTitle: '第 {n} 塊田 · 選種子',
      cardTitle: '農場收成卡',
      buy: '買種子',
      bought: '買到 {name} ×1',
      notEnoughGold: '金幣不夠，先去倉庫賣點收成吧',
      locked: '未解鎖',
      lockedHint: '累計收成 {n} 次後解鎖「{tier}」檔',
      lockedPlot: '未解鎖',
      unlock: '解鎖',
      unlockOrder: '需按順序 · 先解第 {n} 塊',
      unlockNeedGold: '還差 {n} G 才能解鎖這塊地',
      unlockDone: '解鎖了第 {n} 塊地！',
      pageLabel: '第 {n} 頁',
      onlyInClient: '此功能僅在 KuroCat 客戶端內可用',
      needKeys: '約 {n} 鍵成熟',
      sellFor: '賣出 {n} G',
      net: '淨賺 {n} G',
      plant: '種下',
      planted: '種下 {name}，接著敲鍵盤吧',
      matureTip: '「{name}」熟了，可以收成了',
      growingTip: '還差 {n} 鍵，繼續敲',
      waterDone: '澆水成功，{name} 長得更快了',
      waterFull: '這塊田一共只能澆 3 次，已經澆滿啦',
      pestFirst: '先點 🐛 把蟲捉掉再澆水',
      pestCaught: '抓到一隻蟲！作物恢復生長',
      pestSpawn: '有塊田長蟲了，點 🐛 捉掉它',
      harvestedToast: '賣出 {name} {lb} 斤，+{n} G',
      harvestedAll: '一鍵收成，+{n} G',
      noSeeds: '背包裡沒有可種的種子',
      bagEmpty: '背包空空，先去商店買種子',
      save: '儲存 PNG',
      copy: '複製 PNG',
      cardSaved: '收成卡已儲存',
      cardCopied: '收成卡已複製，去貼上吧',
      cardFailed: '匯出失敗，請重試',
      noExport: '目前客戶端不支援匯出圖片',
      reset: '清空農場',
      resetConfirm: '再點一次確認清空',
      resetDone: '農場已清空，重新開始',
      source: '查看開源程式碼',
      privacy: '單人玩法本地離線運行：只讀取每小時按鍵/點擊次數，不記錄按鍵內容；聯機只經 KuroCat 串門中繼。',
      language: '語言',
      langAuto: '自動',
      langZh: '簡體',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: '生長節奏',
      paceNote: '拖動滑桿無級調節：0.5× 最快、1× 標準、4× 最耐玩；換檔時作物進度百分比保持不變。',
      growNote: '今日鍵數按每鍵平分給所有生長中的田，需要更多鍵數的作物會更晚熟；澆水每次 +9%，每個階段 1 次，每塊田最多 3 次。',
      reminderTitle: '下班提醒',
      reminderDesc: '在客戶端「互動 → 技能」開啟下班時間提醒後，到點小貓會提醒你回農場收菜。',
      cardHint: '分享桌寵、12 塊田、收穫圖鑑、等級解鎖進度和奇遇次數。',
      paused: '暫停生長',
      totalEarned: '總收入 {n} G',
      account: '{days} 天 · 收成 {n} 茬',
      statLine: '收成 {n} 茬 · 今日 {keys} 鍵 · Lv.{lv}',
      catTalk: ['喵～該澆水啦', '這塊田我守著', '熟了熟了，快收', '（蹲在田埂上發呆）', '小魚乾有著落了'],
    },
    'en-US': {
      title: 'Cat Farm',
      farmSuffix: "'s farm",
      todayKeys: 'Farm keys today',
      fieldRemaining: '{n} keys to finish all',
      dockMatureUnit: 'plots',
      dockMatureBadge: 'ready',
      dockKeysPrefix: '',
      dockKeysUnit: 'keys left',
      dockEmptyValue: 'Empty',
      dockMatureTip: '{n} ripe — open the farm to harvest',
      dockKeysTip: 'Next: {name} in {n} keys; {sum} keys for the whole farm',
      dockEmptyTip: 'No crops yet — open the farm to plant',
      dockPestValue: 'Pests',
      dockPestTip: 'Pests in the field — open the farm to catch them',
      matureBubbleTitle: '{name} is ripe!',
      matureBubbleMultiTitle: '{n} crops are ripe!',
      matureBubbleSub: 'Back to the farm to harvest',
      visitTitle: 'Neighbor Farm',
      visitLiveTitle: 'Neighbor Farm · live',
      visitPeerFallback: 'Visit friend',
      visitHostUnsupported: 'Needs KuroCat 5.2.7+ Visit co-op support',
      visitOfflineTitle: 'Not in a Visit room yet',
      visitOfflineDesc: 'Open a Visit room from KuroCat first (friend or stranger), then come back and invite them to run the farms together.',
      visitRefresh: 'Refresh room',
      visitInvite: 'Invite {name} to farm together',
      visitInviteWaiting: 'Waiting for {name} to accept…',
      visitCancelInvite: 'Cancel invite',
      visitIncoming: '{name} invites you to farm together',
      visitAccept: 'Accept',
      visitDecline: 'Decline',
      visitExit: 'Leave co-op',
      visitJoined: 'Now farming with {name}',
      visitPeerLeft: 'Your friend left the farm',
      visitInviteDeclined: 'Your friend declined the invite',
      visitInviteCancelled: 'The invite was cancelled',
      visitInviteFailed: 'Invite failed — make sure you are still in the Visit room',
      visitFriendAdd: 'Add friend',
      visitFriendSent: 'Friend request sent',
      visitFriendAccept: 'Accept friend',
      visitFriendDecline: 'Decline',
      visitFriendFriends: 'Friends',
      visitFriendDeclined: 'Request declined',
      visitFriendDeclinedByMe: 'Friend request declined',
      visitFriendAgain: 'Request again',
      visitFriendSuccess: 'You are now friends',
      visitFriendError: 'Friend action failed',
      visitPeerFarm: "Friend's farm",
      visitNoPeerFarm: 'Waiting for their farm snapshot…',
      visitMature: 'Steal',
      visitGrowing: 'Growing',
      visitEmptyPlot: 'Empty',
      visitStolen: 'Already stolen',
      visitSteal: 'Steal',
      visitStealing: 'Stealing…',
      visitNeedFriend: 'Become friends before stealing',
      visitGiftNote: 'Friend prank: each ripe plot can be stolen once; the thief gets a little gold from the system and the owner keeps their harvest.',
      visitPrivacy: 'Co-op only uses KuroCat Visit relay for the current room; the sandbox itself never calls the network.',
      visitStealOk: 'Stole {name} from your friend: +{n} G',
      visitStealGone: 'Too slow — that crop is gone',
      visitStealTaken: 'This plot was already stolen by a friend',
      visitStealNeedFriend: 'Become friends first to steal',
      visitStealTimeout: 'No reply from your friend — try again later',
      visitStealOwnerToast: 'A friend stole a little of {name} (your harvest is unchanged)',
      visitOwnerWait: 'Waiting for your friend to join the farm through Visit…',
      todayInputs: 'Farm inputs today',
      fieldRemainingInput: '{n} inputs to finish all',
      growingTipInput: '{n} inputs to go, keep going',
      dockInputUnit: 'inputs left',
      dockInputTip: 'Next: {name} in {n} inputs; {sum} inputs for the whole farm',
      statLineInput: '{n} harvests · {keys} inputs today · Lv.{lv}',
      clickGrowthTitle: 'Mouse clicks also grow crops',
      clickGrowthOn: 'Include clicks',
      clickGrowthOff: 'Keyboard only',
      clickGrowthNote: 'When on, each daily mouse click counts as one input, just like a keypress, and is split evenly across growing plots. When off, only keyboard input counts. The switch affects new inputs only; earlier clicks are not backfilled.',
      growNoteInput: 'Each input is split evenly across all growing plots (see the mouse-click switch above), so crops that need more inputs ripen later; watering adds 9% once per stage, up to 3 per plot.',
      clickStats: 'Today: {keys} keys + {clicks} clicks',
      clickGrowthOnToast: 'On: mouse clicks also grow your crops',
      clickGrowthOffToast: 'Off: only keyboard input grows your crops',
      checkin: 'Check in',
      checkinReady: 'Ready',
      checkinBadgeDone: 'Done',
      checkinGain: 'Checked in! +{n} G',
      checkinDone: 'Already checked in today — come back tomorrow',
      checkinReadyTip: 'Daily check-in: claim 2–5 gold at random',
      checkinDoneTip: 'Already checked in today — claim again tomorrow',
      growing: 'Growing',
      harvested: 'Harvests',
      income: 'Earned',
      shop: 'Farm Shop',
      bag: 'Bag',
      card: 'Harvest Card',
      settings: 'Settings',
      close: 'Close',
      paceFast: 'Chill',
      paceStd: 'Standard',
      paceSlow: 'Grind',
      harvestAll: 'Harvest all',
      empty: 'Empty plot',
      emptyHint: 'Tap to plant something',
      statusGrowing: 'Growing',
      statusMature: 'Ripe',
      statusPest: 'Pests!',
      statusSprout: 'Sprout',
      plotNo: 'Plot {n}',
      keysLeft: '{n} progress left',
      water: 'Water',
      waterTitle: 'Water for +9% growth (once per stage)',
      waterStageDone: 'Already watered this stage — wait for the next stage.',
      waterStageDoneShort: 'Watered',
      waterFullShort: 'Full',
      sellTag: 'Sell {n} G',
      shopTitle: 'Farm Shop',
      bagTitle: 'Bag',
      seedsTab: 'Seeds',
      stockTab: 'Storage',
      stockTitle: 'Storage',
      stockHint: 'Harvests go to storage first. Sell them here, or switch to auto-sell.',
      stockEmpty: 'Storage is empty — go harvest something',
      autoSell: 'Auto-sell',
      manualSell: 'Manual sell',
      sellModeHint: 'Auto-sell: ripe harvests turn into gold instantly. Manual: harvests go to storage and you sell them here.',
      sellOne: 'Sell',
      sellAll: 'Sell all',
      sellAllValue: 'Sell all +{n} G',
      stockUnit: '{lb} lb/batch',
      stockMeta: '×{n} · {gold} G total',
      storedToast: '{name} stored ({lb} lb)',
      harvestedAllStock: 'Harvested {n} batches into storage',
      harvestStore: 'Store',
      harvestSell: 'Harvest +{n} G',
      soldToast: 'Sold {name} ×{n} for +{gold} G',
      soldAllToast: 'Storage cleared, +{n} G',
      autoSellOn: 'Auto-sell on: harvests turn into gold',
      autoSellOff: 'Manual sell on: harvests go to storage',
      settingsTitle: 'Farm Settings',
      plantTitle: 'Plot {n} · pick a seed',
      cardTitle: 'Harvest Card',
      buy: 'Buy',
      bought: 'Bought {name} ×1',
      notEnoughGold: 'Not enough gold — sell some produce in storage first',
      locked: 'Locked',
      lockedHint: 'Harvest {n} times to unlock {tier}',
      lockedPlot: 'Locked',
      unlock: 'Unlock',
      unlockOrder: 'In order · unlock plot {n} first',
      unlockNeedGold: '{n} more G needed to unlock this plot',
      unlockDone: 'Plot {n} unlocked!',
      pageLabel: 'Page {n}',
      onlyInClient: 'Available only inside the KuroCat client',
      needKeys: '~{n} keys to ripen',
      sellFor: 'Sells for {n} G',
      net: 'Net +{n} G',
      plant: 'Plant',
      planted: 'Planted {name} — keep typing!',
      matureTip: '{name} is ripe — ready to harvest',
      growingTip: '{n} keys to go, keep typing',
      waterDone: 'Watered! {name} grows faster',
      waterFull: 'This plot can only be watered 3 times in total — already full',
      pestFirst: 'Shoo the 🐛 first, then water',
      pestCaught: 'Pest caught! Growth resumes',
      pestSpawn: 'Pests appeared — tap the 🐛',
      harvestedToast: 'Sold {name} {lb} lb for +{n} G',
      harvestedAll: 'Harvested all, +{n} G',
      noSeeds: 'No seeds in your bag',
      bagEmpty: 'Bag is empty — visit the seed shop',
      save: 'Save PNG',
      copy: 'Copy PNG',
      cardSaved: 'Harvest card saved',
      cardCopied: 'Harvest card copied',
      cardFailed: 'Export failed, please retry',
      noExport: 'This client cannot export images',
      reset: 'Reset farm',
      resetConfirm: 'Tap again to confirm',
      resetDone: 'Farm reset — fresh start',
      source: 'View source',
      privacy: 'Single-player runs locally & offline: only hourly key/click counts are read, never key contents; co-op only uses the KuroCat Visit relay.',
      language: 'Language',
      langAuto: 'Auto',
      langZh: '简体',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: 'Growth pace',
      paceNote: 'Drag for continuous pace: 0.5× fastest, 1× standard, 4× hardest; current crop progress stays the same percentage.',
      growNote: 'Each key is split evenly across all growing plots, so crops that need more keys ripen later; watering adds +9%, once per stage, up to 3 times per plot.',
      reminderTitle: 'Clock-out reminder',
      reminderDesc: 'Enable a clock-out time in Interact → Skills and your cat will nudge you back to harvest.',
      cardHint: 'Share your pet, 12 plots, collection, level unlocks and event counts.',
      paused: 'Paused',
      totalEarned: 'Earned {n} G',
      account: '{days} days · {n} harvests',
      statLine: '{n} harvests · {keys} keys today · Lv.{lv}',
      catTalk: ['Meow~ time to water', 'I am guarding this row', 'Ripe! Harvest me', '(sitting on the ridge, doing nothing)', 'Fish treats secured!']
    }
  };

  var LOCALE = 'zh-CN';
  var IS_EN = false;

  function resolveLocale(raw) {
    var s = String(raw || '').toLowerCase();
    if (s.indexOf('zh-tw') === 0 || s.indexOf('zh-hk') === 0 || s.indexOf('zh-hant') === 0) return 'zh-TW';
    if (s.indexOf('zh') === 0) return 'zh-CN';
    if (s.indexOf('en') === 0) return 'en-US';
    return 'en-US';
  }

  function browserLang() {
    try {
      if (typeof navigator === 'undefined') return '';
      return (navigator.languages && navigator.languages[0]) || navigator.language || '';
    } catch (err) {
      return '';
    }
  }

  /* 语言优先级：技能内手动选择 > 宿主/浏览器语言 > 兜底简体中文 */
  function pickLocale(hostLocale) {
    if (state.lang && state.lang !== 'auto') return state.lang;
    var raw = hostLocale || browserLang();
    if (!raw) return 'zh-CN';
    return resolveLocale(raw);
  }

  function pack(key, vars) {
    var table = STRINGS[LOCALE] || STRINGS['en-US'];
    var text = table[key];
    if (text === undefined) text = STRINGS['en-US'][key];
    if (text === undefined) text = STRINGS['zh-CN'][key];
    if (text === undefined) return '';
    /* 数组（如猫咪台词）原样返回，其余做占位符替换 */
    if (typeof text !== 'string') return text;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        text = text.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return text;
  }

  function cropName(crop) {
    if (!crop) return '';
    if (LOCALE === 'zh-TW') return crop.tw || crop.zh;
    if (LOCALE === 'zh-CN') return crop.zh;
    return crop.en;
  }

  /* @crop-icons:start
   * 18 种作物的阶段性矢量图标（苗 / 叶藤 / 花，0–99.9% 进度）
   * 100% 成熟不在这里绘制：由 cropIconHtml() 回落到 emoji 果实。
   * 所有图形共用一个 48×48 画布，土面固定在 y=42.5，植物放在 .ico-plant 组里。
   */
  function icoF(n) {
    return Math.round(n * 10) / 10;
  }

  function icoStroke(d, color, w) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 1.8) +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  function icoShape(d, fill, stroke, sw) {
    return '<path d="' + d + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 0.8) + '"' : '') +
      ' stroke-linejoin="round"/>';
  }

  /* 叶片：从叶柄 (x,y) 向 rot 方向伸出，len 为叶长、w 为半宽 */
  function icoLeaf(x, y, len, w, rot, fill, stroke) {
    var d = 'M0,0C' + icoF(len * 0.26) + ',' + icoF(-w) + ' ' + icoF(len * 0.76) + ',' + icoF(-w) +
      ' ' + icoF(len) + ',0C' + icoF(len * 0.76) + ',' + icoF(w) + ' ' + icoF(len * 0.26) + ',' + icoF(w) + ' 0,0Z';
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">' +
      '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.3)', 0.75) +
      icoStroke('M1,0L' + icoF(len * 0.78) + ',0', 'rgba(255,255,255,.42)', 0.65) +
      '</g></g>';
  }

  /* 椭圆叶（菜心、子叶、茄叶） */
  function icoOval(cx, cy, rx, ry, rot, fill, stroke) {
    return '<g transform="translate(' + icoF(cx) + ',' + icoF(cy) + ') rotate(' + icoF(rot || 0) + ')">' +
      '<g class="ico-leaf"><ellipse cx="0" cy="0" rx="' + icoF(rx) + '" ry="' + icoF(ry) + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width=".75"' : '') + '/></g></g>';
  }

  /* 草叶 / 剑叶：从 (x,y) 向上长，dx 为横向偏移，h 为高度 */
  function icoBlade(x, y, dx, h, bend, fill, stroke) {
    var tx = x + dx;
    var ty = y - h;
    var d = 'M' + icoF(x - 1.6) + ',' + icoF(y) +
      'Q' + icoF(x + bend) + ',' + icoF(y - h * 0.58) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'Q' + icoF(x + bend + (dx >= 0 ? 1.4 : -1.4)) + ',' + icoF(y - h * 0.62) + ' ' + icoF(x + 1.6) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.2)', 0.55) + '</g>';
  }

  /* 宽基剑叶（菠萝冠叶）：比草叶更硬、更宽 */
  function icoSword(x, y, dx, h, fill, stroke) {
    var tx = x + dx;
    var ty = y - h;
    var d = 'M' + icoF(x - 3.1) + ',' + icoF(y) +
      'Q' + icoF(x + dx * 0.18) + ',' + icoF(y - h * 0.58) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'Q' + icoF(x + dx * 0.58) + ',' + icoF(y - h * 0.48) + ' ' + icoF(x + 3.1) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.24)', 0.55) +
      icoStroke('M' + icoF(x) + ',' + icoF(y - 1) + 'L' + icoF(x + dx * 0.72) + ',' + icoF(y - h * 0.78), 'rgba(255,255,255,.24)', 0.5) + '</g>';
  }

  /* 羽状叶（胡萝卜）：主脉 + 4 对小叶 */
  function icoFern(x, y, rot, len, fill, stroke) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L' + icoF(len) + ',0', stroke, 1);
    for (var i = 1; i <= 4; i++) {
      var px = len * i / 5;
      var w = len * 0.17 * (1 - i * 0.08);
      out += '<g class="ico-leaf"><ellipse cx="' + icoF(px) + '" cy="' + icoF(-w) + '" rx="' + icoF(w * 1.25) +
        '" ry="' + icoF(w * 0.52) + '" transform="rotate(-30 ' + icoF(px) + ' ' + icoF(-w) + ')" fill="' + fill + '"/></g>';
      out += '<g class="ico-leaf"><ellipse cx="' + icoF(px) + '" cy="' + icoF(w) + '" rx="' + icoF(w * 1.25) +
        '" ry="' + icoF(w * 0.52) + '" transform="rotate(30 ' + icoF(px) + ' ' + icoF(w) + ')" fill="' + fill + '"/></g>';
    }
    out += icoLeaf(len, 0, len * 0.2, len * 0.07, 0, fill);
    return out + '</g>';
  }

  /* 掌状叶（葡萄、黄瓜、南瓜、西瓜）：lobes 个指状裂片 */
  function icoPalm(x, y, r, rot, fill, stroke, lobes, spread) {
    lobes = lobes || 5;
    spread = spread || 112;
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    for (var i = 0; i < lobes; i++) {
      var ang = -spread / 2 + (spread / (lobes - 1)) * i;
      out += '<g class="ico-leaf"><ellipse cx="0" cy="' + icoF(-r * 0.5) + '" rx="' + icoF(r * (lobes > 5 ? 0.19 : 0.27)) +
        '" ry="' + icoF(r * 0.6) + '" transform="rotate(' + icoF(ang) + ')" fill="' + fill + '"' +
        (stroke ? ' stroke="' + stroke + '" stroke-width=".55"' : '') + '/></g>';
    }
    out += icoStroke('M0,0L0,' + icoF(-r * 0.78), 'rgba(40,66,28,.3)', 0.75);
    for (var k = -2; k <= 2; k++) {
      if (!k) continue;
      out += icoStroke('M0,0L' + icoF(k * r * 0.24) + ',' + icoF(-r * 0.6), 'rgba(40,66,28,.2)', 0.5);
    }
    return out + '</g>';
  }

  /* 五瓣花（圆瓣，用于土豆、黄瓜、草莓等） */
  function icoFlower5(x, y, r, petal, center, rot) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-flower">';
    for (var i = 0; i < 5; i++) {
      out += '<ellipse cx="0" cy="' + icoF(-r * 0.58) + '" rx="' + icoF(r * 0.4) + '" ry="' + icoF(r * 0.62) +
        '" fill="' + petal + '" transform="rotate(' + (i * 72) + ')"/>';
    }
    out += '<circle cx="0" cy="0" r="' + icoF(r * 0.27) + '" fill="' + center + '"/></g></g>';
    return out;
  }

  /* 尖瓣花（番茄、辣椒、茄子、车厘子） */
  function icoStar(x, y, r, fill, center, petals, rot) {
    petals = petals || 5;
    var petal = 'M0,0C' + icoF(-r * 0.3) + ',' + icoF(-r * 0.35) + ' ' + icoF(-r * 0.42) + ',' + icoF(-r * 0.8) + ' 0,' + icoF(-r) +
      'C' + icoF(r * 0.42) + ',' + icoF(-r * 0.8) + ' ' + icoF(r * 0.3) + ',' + icoF(-r * 0.35) + ' 0,0Z';
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-flower">';
    for (var i = 0; i < petals; i++) {
      out += '<path d="' + petal + '" fill="' + fill + '" transform="rotate(' + icoF((360 / petals) * i) + ')"/>';
    }
    out += '<circle cx="0" cy="0" r="' + icoF(r * 0.27) + '" fill="' + center + '"/></g></g>';
    return out;
  }

  /* 喇叭花（红薯、南瓜） */
  function icoTrumpet(x, y, s, fill, inner) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (s || 1) + ')"><g class="ico-flower">';
    out += icoShape('M-1,0C-1.6,-2.6-4,-5.4-6,-8C-3.4,-7.2-1.8,-6.8 0,-6.8C1.8,-6.8 3.4,-7.2 6,-8C4,-5.4 1.6,-2.6 1,0Z',
      fill, 'rgba(120,80,20,.22)', 0.5);
    out += icoShape('M-6,-8C-4,-10.6-2,-11.6 0,-11.6C2,-11.6 4,-10.6 6,-8C3.6,-9 1.8,-9.4 0,-9.4C-1.8,-9.4-3.6,-9-6,-8Z',
      inner || fill, null, 0);
    out += '<circle cx="0" cy="-2.6" r="1.2" fill="#f4cf5e"/>';
    return out + '</g></g>';
  }

  /* 卷须 */
  function icoTendril(x, y, dir, color) {
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (dir || 1) + ',1)">' +
      icoStroke('M0,0C4.6,0 6.4,-4.2 3.6,-5.4C1.2,-6.4-0.4,-3.2 1.6,-2.4', color || 'rgba(86,120,56,.8)', 1.1) + '</g>';
  }

  /* 复叶（土豆、番茄）：一根叶轴 + 3 对小叶 + 顶叶 */
  function icoCompound(x, y, rot, len, fill, stem, serrated) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L' + icoF(len) + ',0', stem, 1.1);
    for (var i = 1; i <= 3; i++) {
      var px = len * i / 4;
      var s = 1 - i * 0.1;
      var leafFn = serrated ? icoSerrated : icoLeaf;
      out += leafFn(px, 0, len * 0.34 * s, len * 0.15 * s, -58, fill);
      out += leafFn(px, 0, len * 0.34 * s, len * 0.15 * s, 58, fill);
    }
    out += icoLeaf(len, 0, len * 0.36, len * 0.16, 0, fill);
    return out + '</g>';
  }

  /* 边缘带缺刻的叶（番茄、草莓、车厘子） */
  function icoSerrated(x, y, len, w, rot, fill, stroke) {
    var k = len / 7.4;
    var d = 'M0,0C' + icoF(2 * k) + ',' + icoF(-w * 0.55) + ' ' + icoF(4.4 * k) + ',' + icoF(-w * 1.08) + ' ' + icoF(7 * k) + ',' + icoF(-w * 0.95) +
      'C' + icoF(5.8 * k) + ',' + icoF(-w * 0.52) + ' ' + icoF(5.8 * k) + ',' + icoF(-w * 0.18) + ' ' + icoF(7.4 * k) + ',0' +
      'C' + icoF(5.8 * k) + ',' + icoF(w * 0.18) + ' ' + icoF(5.8 * k) + ',' + icoF(w * 0.52) + ' ' + icoF(7 * k) + ',' + icoF(w * 0.95) +
      'C' + icoF(4.4 * k) + ',' + icoF(w * 1.08) + ' ' + icoF(2 * k) + ',' + icoF(w * 0.55) + ' 0,0Z';
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">' +
      '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.3)', 0.7) +
      icoStroke('M1,0L' + icoF(len * 0.8) + ',0', 'rgba(255,255,255,.35)', 0.6) + '</g></g>';
  }

  /* 宽卵形叶（茄子、白菜帮） */
  function icoWide(x, y, rx, ry, rot, fill, stroke) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-leaf">';
    out += icoShape('M0,' + icoF(-ry) +
      'C' + icoF(rx * 0.5) + ',' + icoF(-ry * 1.04) + ' ' + icoF(rx * 0.92) + ',' + icoF(-ry * 0.72) + ' ' + icoF(rx * 0.94) + ',' + icoF(-ry * 0.2) +
      'C' + icoF(rx * 1.05) + ',' + icoF(ry * 0.15) + ' ' + icoF(rx * 0.6) + ',' + icoF(ry * 0.62) + ' 0,' + icoF(ry) +
      'C' + icoF(-rx * 0.6) + ',' + icoF(ry * 0.62) + ' ' + icoF(-rx * 1.05) + ',' + icoF(ry * 0.15) + ' ' + icoF(-rx * 0.94) + ',' + icoF(-ry * 0.2) +
      'C' + icoF(-rx * 0.92) + ',' + icoF(-ry * 0.72) + ' ' + icoF(-rx * 0.5) + ',' + icoF(-ry * 1.04) + ' 0,' + icoF(-ry) + 'Z',
      fill, stroke || 'rgba(56,82,38,.3)', 0.7);
    out += icoStroke('M0,' + icoF(ry * 0.85) + 'L0,' + icoF(-ry * 0.75), 'rgba(255,255,255,.32)', 0.65);
    return out + '</g></g>';
  }

  /* 波浪边圆叶：用于包心白菜的俯视叶层，叶缘一圈小起伏 */
  function icoWavy(cx, cy, r, amp, lobes, fill, stroke, sw) {
    var d = '';
    for (var i = 0; i <= 48; i++) {
      var a = -Math.PI / 2 + (i * Math.PI * 2) / 48;
      var rr = r + amp * Math.cos(lobes * a);
      d += (i === 0 ? 'M' : 'L') + icoF(cx + Math.cos(a) * rr) + ',' + icoF(cy + Math.sin(a) * rr);
    }
    return icoShape(d + 'Z', fill, stroke || 'rgba(56,82,38,.3)', sw || 0.8);
  }

  /* 麦穗 */
  function icoEar(x, y, h, fill, awn) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ')"><g class="ico-leaf">';
    out += icoShape('M0,0C3,-' + icoF(h * 0.18) + ' 3,-' + icoF(h * 0.82) + ' 0,-' + icoF(h) +
      'C-3,-' + icoF(h * 0.82) + ' -3,-' + icoF(h * 0.18) + ' 0,0Z', fill, 'rgba(140,110,40,.35)', 0.55);
    for (var k = 0; k < 2; k++) {
      var yy = -h * 0.28 - k * h * 0.26;
      out += icoStroke('M-2.2,' + icoF(yy) + 'L-4.6,' + icoF(yy - 1.4), awn, 0.7);
      out += icoStroke('M2.2,' + icoF(yy) + 'L4.6,' + icoF(yy - 1.4), awn, 0.7);
    }
    out += icoStroke('M0,' + icoF(-h) + 'L0,' + icoF(-h - 2.8), awn, 0.75);
    return out + '</g></g>';
  }

  /* 香菇 */
  function icoShroom(x, y, s, cap, stem, open) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (s || 1) + ')"><g class="ico-leaf">';
    out += icoShape('M-2,0C-2.5,-4-2.3,-8.4 0,-9.2C2.3,-8.4 2.5,-4 2,0Z', stem, 'rgba(150,120,80,.4)', 0.5);
    if (open) {
      out += icoShape('M-8.6,-9.4C-5.8,-12.8 5.8,-12.8 8.6,-9.4C6.4,-7.2-6.4,-7.2-8.6,-9.4Z', cap, 'rgba(90,56,32,.5)', 0.6);
      out += icoStroke('M-5.4,-8.2L-5.8,-9.6M-2.8,-8.2L-3,-9.8M0,-8.2L0,-10M2.8,-8.2L3,-9.8M5.4,-8.2L5.8,-9.6', 'rgba(255,244,220,.6)', 0.55);
      out += icoShape('M-6.8,-9C-3.4,-7.8 3.4,-7.8 6.8,-9C5,-7.2 2.6,-6.4 0,-6.4C-2.6,-6.4-5,-7.2-6.8,-9Z', '#e8d4b0', null, 0);
    } else {
      out += icoShape('M-7,-9.2C-6,-14 -3,-16 0,-16C3,-16 6,-14 7,-9.2C4.4,-7.4-4.4,-7.4-7,-9.2Z', cap, 'rgba(90,56,32,.5)', 0.6);
      out += icoStroke('M-4.6,-11.6L-3.4,-13.4M0,-12.6L0,-14.8M4.2,-12L3.2,-13.8', 'rgba(255,244,220,.55)', 0.55);
    }
    return out + '</g></g>';
  }

  /* 草莓三出复叶 */
  function icoTrifoliate(x, y, rot, size, fill, stem) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L0,' + icoF(-size * 0.55), stem, 0.9);
    out += icoSerrated(0, -size * 0.55, size * 0.46, size * 0.18, -90, fill);
    out += icoSerrated(0, -size * 0.5, size * 0.4, size * 0.16, -138, fill);
    out += icoSerrated(0, -size * 0.5, size * 0.4, size * 0.16, -42, fill);
    return out + '</g>';
  }

  /* ---------- 各作物调色板与阶段名 ---------- */
  var CROP_ART = {
    baicai: { draw: drawBaicai, stages: ['菜苗', '长叶', '包心'], leaf: '#8cc45f', light: '#b9df8c', dark: '#5c8a3d', stem: '#6f9e4a' },
    tudou: { draw: drawTudou, stages: ['种薯发芽', '茎叶', '小花'], leaf: '#6f9e4f', light: '#9ec477', dark: '#4e7336', stem: '#5d8a3c', skin: '#c9a06a', shade: '#9a7445' },
    xiaomai: { draw: drawXiaomai, stages: ['分蘖', '拔节', '抽穗'], leaf: '#86b45c', light: '#a9ce7e', dark: '#5e8a3d', stem: '#6f9e4a', ear: '#e0b84e', awn: '#b8993f' },
    yumi: { draw: drawYumi, stages: ['单苗', '拔节', '抽雄'], leaf: '#7fae55', light: '#a5c97c', dark: '#547d37', stem: '#5f8c3f', tassel: '#c9b765' },
    hongshu: { draw: drawHongshu, stages: ['薯块发芽', '匍匐藤', '喇叭花'], leaf: '#6f9e4f', light: '#a3c77a', dark: '#4e7336', stem: '#5b7f3d', skin: '#b96b58', shade: '#8e4c3d', flower: '#b985c1' },
    huluobo: { draw: drawHuluobo, stages: ['苗', '羽状叶', '根肩膨大'], leaf: '#79a94f', light: '#a9cd7e', dark: '#578136', stem: '#5f8c3f', skin: '#e88b3a', shade: '#c46f26' },
    huanggua: { draw: drawHuanggua, stages: ['苗', '抽藤', '开花'], leaf: '#6fa54a', light: '#9cc472', dark: '#4f7f33', stem: '#5b8a3c', flower: '#f5d34e', fruit: '#6fae55' },
    lajiao: { draw: drawLajiao, stages: ['苗', '分枝', '开花'], leaf: '#6a9c4a', light: '#98c072', dark: '#4b7532', stem: '#557f38', flower: '#f7f3e2' },
    fanqie: { draw: drawFanqie, stages: ['苗', '复叶', '开花'], leaf: '#6a9c4a', light: '#99c173', dark: '#4b7532', stem: '#557f38', flower: '#f5cf45' },
    qiezi: { draw: drawQiezi, stages: ['苗', '大叶', '开花'], leaf: '#5f8f4a', light: '#8fb873', dark: '#436b32', stem: '#7a6a8f', flower: '#b48fd0' },
    nangua: { draw: drawNangua, stages: ['苗', '爬藤', '开花'], leaf: '#6a9c4a', light: '#97bf70', dark: '#4b7532', stem: '#5b8a3c', flower: '#f2b93c', fruit: '#8fbf5a' },
    xianggu: { draw: drawXianggu, stages: ['菌丝菇蕾', '菌盖展开', '开伞'], cap: '#a9744f', cap2: '#8a5a3a', stem: '#efe2c8', log: '#9a774f' },
    caomei: { draw: drawCaomei, stages: ['苗', '三出叶', '开花'], leaf: '#5f9448', light: '#8fbb6b', dark: '#426b31', stem: '#557f38', flower: '#fffdf5', berry: '#cfe3a8' },
    xigua: { draw: drawXigua, stages: ['苗', '爬藤', '开花'], leaf: '#6a9c4a', light: '#98c071', dark: '#4b7532', stem: '#5b8a3c', flower: '#f4d35e', fruit: '#4f9d5a' },
    putao: { draw: drawPutao, stages: ['扦插苗', '攀架藤', '花序'], leaf: '#5f9448', light: '#8fbb6b', dark: '#426b31', stem: '#4f7f33', wood: '#9a774f', flower: '#c9d78a' },
    mangguo: { draw: drawMangguo, stages: ['苗', '新叶', '花序'], leaf: '#4f8a44', light: '#79ab62', dark: '#386630', stem: '#557f38', wood: '#9a774f', flower: '#e9d78a' },
    boluo: { draw: drawBoluo, stages: ['冠芽', '冠叶展开', '花序'], leaf: '#6fa54a', light: '#a3c77a', dark: '#4f7f33', stem: '#5b8a3c', flower: '#c96f7a' },
    chelizi: { draw: drawChelizi, stages: ['苗', '新叶', '开花'], leaf: '#4f8a44', light: '#7cae65', dark: '#386630', stem: '#557f38', wood: '#9a774f', flower: '#f6e6ea' }
  };

  function stageOf(ratio) {
    if (ratio < 1 / 3) return 0;
    if (ratio < 2 / 3) return 1;
    return 2;
  }

  function cropIconSvg(crop, ratio) {
    var art = crop && CROP_ART[crop.id];
    if (!art) return '';
    var stage = stageOf(typeof ratio === 'number' ? ratio : 0);
    var body = art.draw(stage, art);
    /* 苗期放大一点，让 40px 田块里也看得清；土面不参与缩放 */
    var scale = stage === 0 ? 1.48 : stage === 1 ? 1.32 : 1.18;
    return '<svg class="crop-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<ellipse class="ico-soil-shadow" cx="24" cy="44" rx="12.6" ry="2.7" fill="#c9a97a" opacity=".8"/>' +
      '<ellipse class="ico-soil-top" cx="24" cy="43.1" rx="10.9" ry="1.9" fill="#a9865c" opacity=".85"/>' +
      '<g transform="translate(24 43) scale(' + scale + ') translate(-24 -43)"><g class="ico-plant">' + body + '</g></g></svg>';
  }

  /* 四季和杂交品种沿用亲本的茎叶结构，以花色、果实和叶色区分。 */
  function lotusGrowth(stage) {
    var y = [32, 25, 19][stage];
    var out = icoStroke('M24 43Q21 35 24 ' + y, '#427958', 2) +
      icoOval(20, 39, 9, 3.5, -8, '#76b489', '#397857');
    if (!stage) return out + icoLeaf(24, y, 8, 4, -145, '#95d49c', '#3e8258');
    out += icoOval(31, 36, 9, 4, 5, '#4b9d74', '#357657') +
      icoStroke('M31 36l6 -1M20 39l-6 -1', '#b3e4a9', 1);
    return out + icoShape('M24 '+(y+6)+'Q15 '+y+' 24 '+(y-9)+'Q33 '+y+' 24 '+(y+6)+'Z', '#ffb6c8','#bc678d') +
      (stage===2 ? icoShape('M24 26Q14 26 12 15Q22 16 24 24Q27 16 36 15Q34 27 24 26Z','#eb76a0','#bd4f79') : '');
  }

  CROP_ART.frost = Object.assign({}, CROP_ART.huluobo, {leaf:'#62b1b6',light:'#b1ece0',skin:'#bce8ff',shade:'#619ac6'});
  CROP_ART.sakura = Object.assign({}, CROP_ART.huanggua, {flower:'#fa7aa5',fruit:'#f6becc'});
  CROP_ART.lotus = {draw:lotusGrowth};
  CROP_ART.maple = Object.assign({}, CROP_ART.nangua, {leaf:'#ac9041',light:'#e4c45c',flower:'#ee8334'});
  CROP_ART.goldcorn = Object.assign({}, CROP_ART.yumi, {light:'#c7d957',tassel:'#ed9824'});
  CROP_ART.moonroot = Object.assign({}, CROP_ART.hongshu, {skin:'#a986d2',shade:'#685092',flower:'#9967d9'});
  CROP_ART.rubypepper = Object.assign({}, CROP_ART.lajiao, {flower:'#fb486a',stem:'#874652'});
  CROP_ART.starberry = Object.assign({}, CROP_ART.caomei, {flower:'#f5bc3b',berry:'#ef6a80'});

  function specialFruit(id) {
    var out = '', i;
    switch (id) {
      case 'frost':
        out = icoLeaf(23,17,18,6,-145,'#66b5b6') + icoLeaf(25,17,17,6,-38,'#65c9af') + icoLeaf(24,17,15,5,-90,'#99decb') +
          icoShape('M24 15Q44 13 34 32L23 44L17 37Q-1 14 24 15Z','#89caeb','#498bb8',1.6) +
          icoShape('M24 16L32 21L23 41L13 23Z','#cff3ff') +
          icoStroke('M22 19V32M16 22L28 29M16 29L28 22','#fff',2);
        break;
      case 'sakura':
        out = icoShape('M8 40C10 28 22 10 35 11C44 11 41 26 32 30Q21 42 8 40Z','#ec88a4','#ad496a',1.6) +
          icoStroke('M12 37Q23 33 35 17','#a64360',6) +
          icoLeaf(30,12,15,6,-30,'#75a551') + icoFlower5(22,11,8,'#fb9fbc','#ffe6a0');
        for (i=0;i<3;i++) out+=icoOval(16+i*7,33-i*6,4,4,0,'#ffe3d7','#c66587');
        break;
      case 'lotus':
        out = icoStroke('M25 26Q20 36 27 43','#558748',4) + icoLeaf(24,39,19,7,-153,'#68aa69') +
          icoShape('M6 17Q12 34 23 35Q35 35 42 17Z','#6ca94b','#447b45',1.5) +
          icoOval(24,16,18,11,0,'#c5e378','#548144');
        [[15,13],[24,11],[33,13],[19,20],[29,20]].forEach(function(p){
          out+=icoOval(p[0],p[1],3.3,3,0,'#568442')+icoOval(p[0],p[1]-1,2,1.7,0,'#f9ebb4');
        });
        break;
      case 'maple':
        out = icoStroke('M23 18Q19 11 27 6','#7b6333',4) +
          icoOval(24,28,20,14,0,'#ed7928','#a95028') + icoOval(24,28,13,15,0,'#ffab31','#bb6327') +
          icoOval(24,28,6,15,0,'#ffca56','#d17924') + icoStroke('M20 22Q19 24 19 27','#fff1a1',2) +
          icoShape('M27 15L25 6L30 9L34 2L36 9L42 7L39 13L44 15L33 18L28 16Z','#c34424','#95331a');
        break;
      case 'goldcorn':
        out = icoOval(24,23,12,19,0,'#e9991e','#b06b20');
        for (i=0;i<15;i++) out+=icoOval(18+i%3*6,10+Math.floor(i/3)*6,2.6,2.8,0,i%3===0?'#fff29c':'#ffda51');
        out += icoShape('M24 44Q6 39 5 20Q22 27 24 39Q29 24 42 18Q41 38 24 44Z','#82b64e','#4a8738',1.4) +
          icoStroke('M23 41Q15 29 10 26M27 41Q32 31 38 26','#c6e975',1.6);
        break;
      case 'moonroot':
        out = icoShape('M4 40Q10 31 11 23C15 6 29 12 41 5Q46 23 33 35Q21 46 4 40Z','#9e70c8','#75458d',1.5) +
          icoStroke('M15 24Q18 17 25 17','#dcb3ed',3) +
          icoShape('M31 19A9 9 0 1 0 35 32Q22 31 31 19Z','#fff2bf') +
          icoStroke('M13 35l3 1M36 13l1 2','#67377a',2);
        break;
      case 'rubypepper':
        out = icoShape('M23 13C11 5 4 17 10 31L13 40L20 43L24 40L30 43L37 37L41 19Q37 6 23 13Z','#d93148','#98273e',1.5) +
          icoShape('M16 16L24 12L32 17L29 35L23 40L17 33Z','#fc5855') +
          icoShape('M10 20L16 16L13 30Z M17 17L23 14L18 25Z','#ffa48a') +
          icoStroke('M23 14Q22 7 29 5','#458149',4) +
          icoShape('M11 14Q25 5 37 15L27 14L24 19L20 14Z','#7db847','#4c7c3b');
        break;
      case 'starberry':
        out = icoShape('M24 44C14 41 1 22 10 14Q15 8 24 12Q37 7 41 17C44 27 31 43 24 44Z','#ee4770','#af3050',1.4) +
          icoShape('M10 14L17 8L14 5L22 8L26 3L29 8L38 6L34 11L39 15L28 13L24 18L20 13Z','#74ad42','#4a8434') +
          icoShape('M24 18L27 24L34 25L29 30L30 37L24 33L18 37L19 30L14 25L21 24Z','#ffe994','#de872b') +
          icoStroke('M13 19l1 1M35 20l-1 1M24 38v1','#ffebac',2.5);
        break;
      default: return '';
    }
    return '<svg class="crop-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + out + '</svg>';
  }

  function cropIconHtml(crop, ratio, mature) {
    if (!crop) return '';
    if (mature || ratio >= 1) {
      var fruit = specialFruit(crop.id);
      if (fruit) return fruit;
      return '<span class="plot-crop-emoji">' + crop.emoji + '</span>';
    }
    var svg = cropIconSvg(crop, ratio);
    return svg || '<span class="plot-crop-emoji">' + crop.emoji + '</span>';
  }

  /* ---------- 01 小白菜：菜苗 → 长叶 → 包心（两个半重叠椭圆） ---------- */
  function drawBaicai(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 1.8) +
        icoOval(22, 32.6, 4.6, 3.2, -24, a.light, a.dark) +
        icoOval(26, 32.6, 4.6, 3.2, 24, a.light, a.dark);
    }
    if (stage === 1) {
      var out = icoStroke('M24,42L24,36', a.stem, 2);
      var fan = [[24, 41, 14, 4.6, -166, 0], [24, 41, 14, 4.6, -14, 0], [24, 39, 13, 4.3, -138, 1],
        [24, 39, 13, 4.3, -42, 1], [24, 37, 11, 3.8, -108, 0], [24, 37, 11, 3.8, -72, 0]];
      for (var i = 0; i < fan.length; i++) {
        out += icoLeaf(fan[i][0], fan[i][1], fan[i][2], fan[i][3], fan[i][4], fan[i][5] ? a.light : a.leaf, a.dark);
      }
      return out;
    }
    /* 包心：俯视的菜头，波浪叶缘一层层收进中心，配两片外翻菜叶，不用椭圆 */
    var head = icoStroke('M24,42L24,38.2', a.stem, 2.1);
    head += icoLeaf(19.8, 40, 9.4, 3.7, -156, a.leaf, a.dark) +
      icoLeaf(28.2, 40, 9.4, 3.7, -24, a.leaf, a.dark);
    head += icoWavy(24, 29, 9.6, 0.62, 7, a.leaf, a.dark, 1);
    head += icoWavy(24.2, 28.6, 6.9, 0.5, 6, '#a9d07a', a.dark, 0.85);
    head += icoWavy(23.8, 29, 4.3, 0.36, 5, '#cfe8a6', a.dark, 0.75);
    head += icoWavy(24, 29, 2.3, 0.22, 4, '#edf8d8', a.dark, 0.55);
    head += icoStroke('M20.2,24.4C19.4,26.2 19.4,28.2 20,30M28.2,23.6C29.2,25.4 29.4,27.4 28.8,29.4', 'rgba(65,100,40,.32)', 0.55) +
      icoStroke('M21.2,32.8C22.4,33.8 23.8,34.2 25.2,34', 'rgba(255,255,255,.22)', 0.5);
    return head;
  }

  /* ---------- 02 土豆：种薯发芽 → 茎叶 → 小花 ---------- */
  function icoTudouPlant(a) {
    var out = icoStroke('M24,42L24,24', a.stem, 2.2);
    out += icoCompound(24, 36, -38, 10, a.leaf, a.stem);
    out += icoCompound(24, 31, 36, 11, a.leaf, a.stem);
    out += icoCompound(24, 27, -62, 8, a.light, a.stem);
    out += icoLeaf(24, 24, 8, 3.2, -96, a.leaf, a.dark);
    return out;
  }
  function drawTudou(stage, a) {
    if (stage === 0) {
      return '<ellipse cx="24" cy="40.4" rx="7.2" ry="3.8" fill="' + a.skin + '" stroke="' + a.shade + '" stroke-width=".9"/>' +
        '<ellipse cx="24" cy="41.8" rx="5.6" ry="1.5" fill="' + a.shade + '" opacity=".45"/>' +
        '<circle cx="21.4" cy="39.5" r=".8" fill="' + a.shade + '" opacity=".75"/>' +
        '<circle cx="26.2" cy="40.6" r=".7" fill="' + a.shade + '" opacity=".7"/>' +
        icoStroke('M22,37.6C20.4,35.4 20,32.8 19.4,30.2', '#8fae63', 1.5) +
        icoStroke('M26,37.8C27.2,35.4 27,33.2 27.4,31', '#9a8bb5', 1.4) +
        icoLeaf(19.4, 30.2, 6.2, 2.5, -142, a.light, a.dark) +
        icoLeaf(19.4, 30.2, 5.4, 2.2, -34, a.light, a.dark) +
        icoLeaf(27.4, 31, 5.6, 2.2, -128, a.light, a.dark);
    }
    var out = icoTudouPlant(a);
    if (stage === 2) {
      out += icoFlower5(18.2, 20.4, 5, '#f1e6f7', '#f2cd5e') +
        icoFlower5(29.6, 18, 4.4, '#e3d2ee', '#f2cd5e') +
        '<circle cx="23.6" cy="17.2" r="1.8" fill="#d9c7e8"/>' +
        icoStroke('M23.8,43.4C22.6,42.2 21.6,42.2 20.8,42.8M24.2,43.4C25.4,42.1 26.6,42.1 27.4,42.7', 'rgba(122,92,58,.55)', 0.8);
    }
    return out;
  }

  /* ---------- 03 小麦：分蘖 → 拔节 → 抽穗 ---------- */
  function icoWheatStems(a, tall) {
    var out = '';
    var n = tall ? 3 : 4;
    for (var i = 0; i < n; i++) {
      var x = 24 + (i - (n - 1) / 2) * 3.5;
      var top = tall ? 15 + (i % 2) * 1.6 : 24 + (i % 2) * 1.6;
      out += icoStroke('M' + icoF(x) + ',42Q' + icoF(x + (i - (n - 1) / 2) * 1.1) + ',' + icoF((42 + top) / 2) + ' ' + icoF(x) + ',' + icoF(top), a.stem, 1.5);
      if (!tall) {
        out += icoStroke('M' + icoF(x - 1.5) + ',34L' + icoF(x + 1.5) + ',34', a.dark, 0.65);
        out += icoStroke('M' + icoF(x - 1.5) + ',29L' + icoF(x + 1.5) + ',29', a.dark, 0.65);
        out += icoBlade(x, 36, i < 2 ? -7 : 7, 9, i < 2 ? -3 : 3, a.light);
        out += icoBlade(x, 31, i < 2 ? 7 : -7, 8, i < 2 ? 3 : -3, a.leaf);
      } else {
        out += icoBlade(x, 31 + i * 2, i % 2 ? 6 : -6, 8, i % 2 ? 3 : -3, a.light);
      }
    }
    return out;
  }
  function drawXiaomai(stage, a) {
    if (stage === 0) {
      var out = '';
      var spec = [[-9, 14, -4, 0], [-5, 17, -2, 1], [0, 16, 0, 0], [5, 18, 2, 1], [9, 14, 4, 0]];
      for (var i = 0; i < spec.length; i++) {
        out += icoBlade(24, 42, spec[i][0], spec[i][1], spec[i][2], spec[i][3] ? a.light : a.leaf);
      }
      return out;
    }
    var stems = icoWheatStems(a, stage === 2);
    if (stage === 2) {
      for (var k = 0; k < 3; k++) {
        var x = 24 + (k - 1) * 3.5;
        var top = 15 + (k % 2) * 1.6;
        stems += icoEar(x, top + 1, 10, a.ear, a.awn);
      }
    }
    return stems;
  }

  /* ---------- 04 玉米：单苗 → 拔节 → 抽雄 ---------- */
  function icoCornStalk(a) {
    var out = icoStroke('M24,42L24,15', a.stem, 2.5);
    var spec = [[38, -1, 13], [34, 1, 14], [29, -1, 12], [24, 1, 10], [20, -1, 8]];
    for (var i = 0; i < spec.length; i++) {
      out += icoStrap(24, spec[i][0], spec[i][1], spec[i][2], 3.4, i % 2 ? a.light : a.leaf);
      out += icoStroke('M' + (spec[i][1] < 0 ? 21.8 : 26.2) + ',' + (spec[i][0] - 0.2) + 'L' + (spec[i][1] < 0 ? 18.4 : 29.6) + ',' + (spec[i][0] + 0.6), a.dark, 0.65);
    }
    return out;
  }
  function icoStrap(x, y, dir, len, w, fill) {
    var tx = x + dir * len;
    var ty = y - len * 0.86;
    var d = 'M' + icoF(x - 2) + ',' + icoF(y) +
      'C' + icoF(x + dir * len * 0.15) + ',' + icoF(y - len * 0.5) + ' ' + icoF(x + dir * len * 0.6) + ',' + icoF(y - len * 0.86) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'C' + icoF(x + dir * len * 0.56) + ',' + icoF(y - len * 0.55) + ' ' + icoF(x + dir * len * 0.24) + ',' + icoF(y - len * 0.2) + ' ' + icoF(x + 2) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, 'rgba(56,82,38,.26)', 0.6) + '</g>';
  }
  function drawYumi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 2.4) +
        icoStrap(24, 37, -1, 13, 5, a.leaf) + icoStrap(24, 37, 1, 13, 5, a.light) +
        icoLeaf(24, 34, 6, 2.2, -88, a.light, a.dark);
    }
    var out = icoCornStalk(a);
    if (stage === 2) {
      out += icoStroke('M24,15L24,7', a.stem, 1.5);
      out += icoStroke('M24,9C22,7 20,5.4 18.6,4.2M24,9C23.4,6.6 22.6,4.8 22,3.2M24,9L24,2.4M24,9C24.6,6.6 25.4,4.8 26,3.2M24,9C26,7 28,5.4 29.4,4.2', a.tassel, 1.15);
      out += '<circle cx="18.4" cy="4" r="1" fill="#d8c477"/><circle cx="22" cy="3" r="1" fill="#d8c477"/>' +
        '<circle cx="24" cy="2.2" r="1" fill="#d8c477"/><circle cx="26" cy="3" r="1" fill="#d8c477"/><circle cx="29.6" cy="4" r="1" fill="#d8c477"/>';
      out += icoOval(28.4, 29.6, 2.4, 5.2, 14, '#b7d18a', a.dark) +
        icoStroke('M27.8,24.8C27.2,23.4 27,22.4 27.2,21.6M29,24.8C29.4,23.4 29.8,22.4 30.2,21.6', '#c9a96a', 0.8);
    }
    return out;
  }

  /* ---------- 05 红薯：薯块发芽 → 匍匐藤 → 喇叭花 ---------- */
  function icoHongshuVine(a) {
    var out = icoStroke('M11,41C15,36 19,39 24,38.6C29,38.2 33,36 37,32.4', a.stem, 1.9);
    out += icoStroke('M15,38.4L13.4,35.4M20.6,38.4L20.8,34.4M28.8,38.6L28.6,36.6M34.4,34.2L34.6,31.6', a.stem, 0.9);
    out += icoHeart(13.4, 35.4, 7.4, 158, a.leaf, a.dark) +
      icoHeart(20.8, 34.4, 7.8, 198, a.light, a.dark) +
      icoHeart(28.6, 36.6, 7.4, 164, a.leaf, a.dark) +
      icoHeart(34.6, 31.6, 6.4, 204, a.light, a.dark);
    out += icoStroke('M18,39.6L17.6,42.2M26,38.4L26.2,42.2M32,36.2L32.4,42', 'rgba(120,82,52,.55)', 0.8);
    out += icoTendril(23.4, 38.2, 1, 'rgba(86,120,56,.7)');
    return out;
  }
  function icoHeart(x, y, s, rot, fill, stroke) {
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ') scale(' + (s / 6) + ')">' +
      '<g class="ico-leaf">' + icoShape('M0,0C-3,-3 -6,-1 -6,2C-6,6 -2,8 0,10C2,8 6,6 6,2C6,-1 3,-3 0,0Z',
        fill, stroke || 'rgba(56,82,38,.3)', 0.75) +
      icoStroke('M0,1L0,7.4', 'rgba(255,255,255,.35)', 0.6) + '</g></g>';
  }
  function drawHongshu(stage, a) {
    if (stage === 0) {
      return icoShape('M14.8,39.4C15.4,37.4 18.8,36.6 22.2,36.8C26.4,37.1 30.4,37.8 31.6,39.4C32.6,40.8 30.4,42.4 26.8,42.8C22.8,43.2 18.4,42.8 16,41.8C15,41.4 14.6,40.6 14.8,39.4Z', a.skin, a.shade, 0.9) +
        icoStroke('M16.6,39C19.4,38.2 23,38 26.4,38.4', 'rgba(255,220,200,.45)', 0.8) +
        icoStroke('M20,40.8C22,40.4 24.4,40.4 26.4,40.8M18.4,42C21,42.2 23.6,42.2 25.8,41.9', 'rgba(110,60,46,.28)', 0.6) +
        icoStroke('M14.6,40.4C13.4,40.8 12.6,41.4 12.2,42M31.6,39.8C32.8,40.2 33.6,40.8 34,41.4', 'rgba(120,82,52,.55)', 0.7) +
        icoStroke('M21.4,37C20,34.8 19.8,32.6 19.6,30.8', a.stem, 1.5) +
        icoStroke('M25,37C26.4,35.2 26.8,33.8 26.8,32.4', a.stem, 1.2) +
        icoHeart(19.6, 30.8, 5.6, 166, a.leaf, a.dark) +
        icoHeart(26.8, 32.4, 4.4, 204, a.light, a.dark);
    }
    var out = icoHongshuVine(a);
    if (stage === 2) {
      out += icoTrumpet(18, 32.4, 1.05, a.flower, '#dcc0e2') +
        icoTrumpet(31.6, 29.8, 0.92, a.flower, '#dcc0e2') +
        icoOval(24.6, 29.6, 1.3, 2.4, 24, '#c6a3cf', null);
      out += icoHeart(24, 34.2, 5, 30, a.leaf, a.dark);
    }
    return out;
  }

  /* ---------- 06 胡萝卜：苗 → 羽状叶 → 根肩膨大 ---------- */
  function drawHuluobo(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.6) +
        icoFern(24, 35, -122, 10, a.light, a.stem) +
        icoFern(24, 35, -58, 10, a.light, a.stem) +
        icoLeaf(24, 35, 6, 2, -90, a.leaf, a.dark);
    }
    var out = icoStroke('M24,42L24,38', a.stem, 1.8);
    var fan = [[-150, 14], [-122, 13], [-90, 12], [-58, 13], [-30, 14]];
    for (var i = 0; i < fan.length; i++) {
      out += icoFern(24, 39, fan[i][0], fan[i][1], i % 2 ? a.light : a.leaf, a.stem);
    }
    if (stage === 2) {
      out += '<path d="M18.4,40.4C18.4,38.8 20.8,38 24,38C27.2,38 29.6,38.8 29.6,40.4C29.6,42.4 27.2,43.6 24,43.6C20.8,43.6 18.4,42.4 18.4,40.4Z" fill="' + a.skin + '" stroke="' + a.shade + '" stroke-width=".8"/>' +
        icoStroke('M20.2,39.6C22,40.2 26,40.2 27.8,39.6M20.8,41.4C22.4,41.9 25.6,41.9 27.2,41.4', a.shade, 0.7);
    }
    return out;
  }

  /* ---------- 07 黄瓜：苗 → 抽藤 → 开花 ---------- */
  function icoCucumberVine(a) {
    var out = icoStroke('M14,42C16,35 22,37 25,30C27,25 31,26 34,21', a.stem, 1.9);
    out += icoPalm(15.4, 35.6, 6.6, -38, a.leaf, a.dark) +
      icoPalm(24.4, 32.4, 6.4, 26, a.light, a.dark) +
      icoPalm(33.8, 23.2, 5.4, -22, a.leaf, a.dark);
    out += icoTendril(20.2, 36.4, 1, 'rgba(86,120,56,.75)') +
      icoTendril(30.4, 27.4, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawHuanggua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.8) +
        icoOval(21.4, 33.2, 4.4, 3.4, -22, a.light, a.dark) +
        icoOval(26.6, 33.2, 4.4, 3.4, 22, a.light, a.dark);
    }
    var out = icoCucumberVine(a);
    if (stage === 2) {
      out += icoFlower5(35.2, 19.4, 4.8, a.flower, '#e8a83c') +
        icoFlower5(24.6, 28.2, 4.1, a.flower, '#e8a83c') +
        icoOval(35.6, 32.4, 2.1, 5.2, 10, a.fruit, '#3f7030') +
        '<circle cx="35" cy="30.8" r=".55" fill="#d7e8b8"/><circle cx="36.2" cy="32.6" r=".55" fill="#d7e8b8"/><circle cx="35.2" cy="34.4" r=".55" fill="#d7e8b8"/>';
    }
    return out;
  }

  /* ---------- 08 辣椒：苗 → 分枝 → 开花 ---------- */
  function icoPepperBush(a) {
    var out = icoStroke('M24,42L24,27', a.stem, 2);
    out += icoStroke('M24,34C21.4,30.6 19.4,28.2 17.2,25.6M24,31C26.8,28.2 28.8,26.2 30.8,23.4', a.stem, 1.5);
    out += icoLeaf(17.2, 25.6, 8.4, 2.6, -132, a.leaf, a.dark) +
      icoLeaf(17.4, 27.6, 7, 2.2, -174, a.light, a.dark) +
      icoLeaf(30.8, 23.4, 8, 2.5, -48, a.leaf, a.dark) +
      icoLeaf(30.4, 25.4, 6.6, 2.1, -6, a.light, a.dark) +
      icoLeaf(24, 27, 7.6, 2.4, -92, a.leaf, a.dark) +
      icoLeaf(22, 31, 6.2, 2, -156, a.light, a.dark);
    return out;
  }
  function drawLajiao(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoLeaf(23.4, 34, 8.6, 2.9, -148, a.light, a.dark) +
        icoLeaf(24.6, 34, 8.6, 2.9, -32, a.light, a.dark);
    }
    var out = icoPepperBush(a);
    if (stage === 2) {
      out += icoStar(17.6, 22.4, 5.2, a.flower, '#e8c95a', 5) +
        icoStar(30.6, 20.6, 4.8, a.flower, '#e8c95a', 5) +
        icoShape('M32.2,28.8C36.4,29.6 38.4,34.2 35.8,38.6C34.2,41.2 31.4,38.6 31.8,35C32,32.4 31.8,30.6 32.2,28.8Z', '#a9d45f', '#3f6a2b', 0.9) +
        icoStroke('M33.6,31.4C34.8,33.4 34.6,36 33.4,37.8', 'rgba(255,255,255,.45)', 0.7) +
        icoStar(32.2, 28.6, 2.6, a.leaf, a.dark, 5);
    }
    return out;
  }

  /* ---------- 09 番茄：苗 → 复叶 → 开花 ---------- */
  function icoTomatoPlant(a) {
    var out = icoStroke('M24,42L24,22', a.stem, 2.1);
    out += icoCompound(24, 36, -32, 10, a.leaf, a.stem, true) +
      icoCompound(24, 31, 32, 10, a.light, a.stem, true) +
      icoCompound(24, 26, -52, 8.4, a.leaf, a.stem, true);
    out += icoLeaf(21.6, 39.4, 7.2, 2.8, -152, a.light, a.dark) +
      icoLeaf(26.4, 39.4, 7.2, 2.8, -28, a.leaf, a.dark);
    out += icoLeaf(24, 22, 7.4, 2.8, -96, a.light, a.dark);
    return out;
  }
  function drawFanqie(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoSerrated(23.4, 34, 8, 3.1, -150, a.light, a.dark) +
        icoSerrated(24.6, 34, 8, 3.1, -30, a.light, a.dark);
    }
    var out = icoTomatoPlant(a);
    if (stage === 2) {
      out += icoStroke('M24,23C27,21 30,20.4 32.4,20', a.stem, 1.1);
      out += icoStar(26.6, 20.2, 4.2, a.flower, '#e8a83c', 5) +
        icoStar(31, 18.4, 3.9, a.flower, '#e8a83c', 5) +
        icoStar(34.6, 19.8, 3.5, a.flower, '#e8a83c', 5) +
        '<circle cx="32.6" cy="27" r="3.3" fill="#a9cc74" stroke="' + a.dark + '" stroke-width=".7"/>' +
        '<circle cx="29.4" cy="30.2" r="2.6" fill="#bcd98a" stroke="' + a.dark + '" stroke-width=".7"/>' +
        icoStar(32.6, 23.8, 2, a.leaf, a.dark, 5);
    }
    return out;
  }

  /* ---------- 10 茄子：苗 → 大叶 → 开花 ---------- */
  function drawQiezi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoOval(22, 33.6, 4.4, 3.6, -24, a.light, a.dark) +
        icoOval(26, 33.6, 4.4, 3.6, 24, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,24', a.stem, 2.2);
    out += icoWide(15.8, 31.8, 6.6, 4.8, -24, a.leaf, a.dark) +
      icoWide(32, 28.4, 6.4, 4.6, 26, a.light, a.dark) +
      icoWide(18.8, 24, 5.6, 4.2, -40, a.light, a.dark) +
      icoWide(29.2, 21.8, 5.4, 4, 36, a.leaf, a.dark) +
      icoLeaf(24, 24, 5.8, 2.4, -92, a.leaf, a.dark);
    if (stage === 2) {
      out += icoStar(17.4, 20.2, 4.4, a.flower, '#e8c95a', 6) +
        icoStar(30, 17.6, 4, a.flower, '#e8c95a', 6) +
        icoOval(33.4, 32.2, 3.2, 5.6, 10, '#7a4a8f', '#5f3572') +
        icoStar(32.8, 27, 2.5, '#6f9e4f', '#4e7336', 5);
    }
    return out;
  }

  /* ---------- 11 南瓜：苗 → 爬藤 → 开花 ---------- */
  function icoPumpkinVine(a) {
    var out = icoStroke('M11,41.4C17,35.6 23,39.6 29,37.8C33,36.6 36,34 38,31', a.stem, 2);
    out += icoPalm(16.4, 35, 7.4, -26, a.leaf, a.dark) +
      icoPalm(27.2, 36.4, 7, 18, a.light, a.dark) +
      icoPalm(36.4, 32.2, 5.4, -14, a.leaf, a.dark);
    out += icoTendril(22, 38.4, 1, 'rgba(86,120,56,.75)') +
      icoTendril(33, 34.4, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawNangua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 2) +
        icoOval(19.6, 33.4, 4.8, 4.2, -18, a.light, a.dark) +
        icoOval(28.4, 33.4, 4.8, 4.2, 18, a.light, a.dark) +
        icoLeaf(24, 35, 4.6, 2, -90, a.leaf, a.dark);
    }
    var out = icoPumpkinVine(a);
    if (stage === 2) {
      out += icoTrumpet(18.4, 29.2, 1.25, a.flower, '#f7d878') +
        icoTrumpet(31.4, 27.2, 0.95, a.flower, '#f7d878');
      out += '<ellipse cx="36.2" cy="38.4" rx="4.5" ry="3.4" fill="' + a.fruit + '" stroke="#4f7f33" stroke-width=".7"/>' +
        icoStroke('M34.2,35.6C34.6,38 34.6,40 34.4,41.2M36.2,35.2L36.2,41.6M38.2,35.8C37.8,38 37.8,40 38,41.2', '#4f7f33', 0.65);
    }
    return out;
  }

  /* ---------- 12 香菇：菌丝菇蕾 → 菌盖展开 → 开伞 ---------- */
  function drawXianggu(stage, a) {
    if (stage === 0) {
      var out = '<ellipse cx="24" cy="41" rx="10.2" ry="2.9" fill="' + a.log + '" opacity=".85"/>' +
        '<ellipse cx="24" cy="40.4" rx="8.4" ry="2" fill="#b08a5e" opacity=".6"/>';
      out += icoStroke('M17,40C19,37.6 21,38.8 22,40M31,40C29,37.4 27,38.8 26,40M20,42C22,40.6 24,41.6 25,42.4', 'rgba(255,248,232,.8)', 0.8);
      out += '<circle cx="19.6" cy="38.6" r="1.7" fill="' + a.cap2 + '"/><circle cx="27.4" cy="38.2" r="1.4" fill="' + a.cap2 + '"/>' +
        icoStroke('M19.6,40L19.6,39.4M27.4,39.4L27.4,38.8', a.stem, 1);
      return out;
    }
    var out = '<ellipse cx="24" cy="41.2" rx="10" ry="2.2" fill="' + a.log + '" opacity=".55"/>';
    if (stage === 1) {
      out += icoShroom(20.6, 40.6, 1.05, a.cap, a.stem, false) +
        icoShroom(28.4, 40.8, 0.85, a.cap2, a.stem, false);
    } else {
      out += icoShroom(19.4, 40.6, 1.12, a.cap, a.stem, true) +
        icoShroom(26.6, 40.8, 0.95, a.cap2, a.stem, true) +
        icoShroom(31.6, 41, 0.68, a.cap, a.stem, false);
    }
    return out;
  }

  /* ---------- 13 草莓：苗 → 三出叶 → 开花 ---------- */
  function drawCaomei(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.6) +
        icoSerrated(23.3, 34, 8, 3, -148, a.light, a.dark) +
        icoSerrated(24.7, 34, 8, 3, -32, a.light, a.dark);
    }
    var out = icoTrifoliate(24, 41, 0, 15, a.leaf, a.stem) +
      icoTrifoliate(24, 41, -54, 13, a.light, a.stem) +
      icoTrifoliate(24, 41, 54, 13, a.light, a.stem);
    if (stage === 2) {
      out += icoStroke('M22,34C20.6,31.4 20,29.2 20,27.4M26,34C27.4,31.8 28,30 28,28.4', a.stem, 0.9);
      out += icoFlower5(19.6, 26.4, 4.4, a.flower, '#f2cc55') +
        icoFlower5(28.8, 27.4, 4, a.flower, '#f2cc55');
      out += icoShape('M21.4,34.4C21.4,37.8 22.6,40.4 24,41.8C25.4,40.4 26.6,37.8 26.6,34.4C25,33.8 23,33.8 21.4,34.4Z', a.berry, '#8fae63', 0.6) +
        icoShape('M22.2,38.8C22.8,40.2 23.4,41.2 24,41.8C24.6,41.2 25.2,40.2 25.8,38.8C24.6,38.4 23.4,38.4 22.2,38.8Z', '#f6c9c2', null, 0) +
        icoStar(24, 34.4, 2, a.leaf, a.dark, 5) +
        '<circle cx="23" cy="36.6" r=".5" fill="#fffdf4"/><circle cx="25" cy="37.4" r=".5" fill="#fffdf4"/><circle cx="23.8" cy="39.4" r=".5" fill="#fffdf4"/>';
    }
    return out;
  }

  /* ---------- 14 西瓜：苗 → 爬藤 → 开花 ---------- */
  function icoWatermelonVine(a) {
    var out = icoStroke('M10.6,41.4C16,35.8 22,39.8 27.6,38.2C32.4,36.8 35.6,33.6 38,30.6', a.stem, 2);
    out += icoPalm(15.6, 35.2, 7, -30, a.leaf, a.dark, 7) +
      icoPalm(26.4, 36.6, 7, 16, a.light, a.dark, 7) +
      icoPalm(35.6, 31.6, 5.4, -18, a.leaf, a.dark, 7);
    out += icoTendril(21, 38.2, 1, 'rgba(86,120,56,.75)') +
      icoTendril(32, 34, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawXigua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.8) +
        icoOval(20.8, 33.2, 4.8, 3.8, -22, a.light, a.dark) +
        icoOval(27.2, 33.2, 4.8, 3.8, 22, a.light, a.dark);
    }
    var out = icoWatermelonVine(a);
    if (stage === 2) {
      out += icoFlower5(24.2, 29, 4.4, a.flower, '#e8a83c') +
        icoFlower5(33, 27.4, 3.6, a.flower, '#e8a83c');
      out += '<circle cx="35.4" cy="38" r="4.4" fill="' + a.fruit + '" stroke="#2f7a3f" stroke-width=".7"/>' +
        icoStroke('M32.2,35.6C34.4,37 36.8,39 37.8,41M31.6,38.8C33.6,39.4 35.6,40.8 36.6,42.2', '#2f7a3f', 0.8);
    }
    return out;
  }

  /* ---------- 15 葡萄：扦插苗 → 攀架藤 → 花序 ---------- */
  function drawPutao(stage, a) {
    if (stage === 0) {
      return icoStroke('M18.6,42.4L26.2,30.8', a.wood, 2.6) +
        '<circle cx="26.2" cy="30.8" r="1.1" fill="#6f5334"/>' +
        icoStroke('M26.2,30.8C27.6,28.4 28.8,26.6 30.4,24.8', a.stem, 1.4) +
        icoPalm(30.4, 24.8, 6.2, -40, a.leaf, a.dark, 5) +
        icoTendril(28.4, 27.6, 1, 'rgba(86,120,56,.75)');
    }
    var out = icoStroke('M16,42L16,10', a.wood, 1.8) +
      icoStroke('M34,42L34,10', a.wood, 1.8) +
      icoStroke('M14,16.4L36,16.4', a.wood, 1.1) +
      icoStroke('M16.4,42C21.4,38 18.4,33.6 23.6,30.6C28.8,27.6 25.6,22.6 30.4,20.4C33.2,19 34,17.8 34,16.2', a.stem, 1.6);
    out += icoPalm(18.8, 27.6, 6.8, -66, a.leaf, a.dark, 5) +
      icoPalm(27.4, 24.4, 6.6, 28, a.light, a.dark, 5) +
      icoPalm(33, 19.8, 5.2, -30, a.leaf, a.dark, 5);
    out += icoTendril(22.8, 30.2, 1, 'rgba(86,120,56,.75)') +
      icoTendril(30.6, 23.2, -1, 'rgba(86,120,56,.75)');
    if (stage === 2) {
      out += icoStroke('M24.6,29.6C25,27.2 24.6,25.6 24,24', a.stem, 0.9) +
        icoStroke('M31.2,22.4C30.8,20.8 30.4,19.6 30,18.8', a.stem, 0.9);
      out += '<circle cx="24" cy="23.4" r="1.2" fill="' + a.flower + '"/><circle cx="22.4" cy="24.4" r="1.1" fill="#d8e2a0"/><circle cx="25.4" cy="24.6" r="1.1" fill="#d8e2a0"/>' +
        '<circle cx="30" cy="18" r="1.1" fill="' + a.flower + '"/><circle cx="28.6" cy="19.2" r="1" fill="#d8e2a0"/><circle cx="31.2" cy="19.4" r="1" fill="#d8e2a0"/>';
    }
    return out;
  }

  /* ---------- 16 芒果：苗 → 新叶 → 花序 ---------- */
  function drawMangguo(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 1.8) +
        icoLeaf(23.2, 34, 11, 2.7, -138, a.light, a.dark) +
        icoLeaf(24.8, 34, 11, 2.7, -42, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,23', a.wood, 2.4) +
      icoStroke('M24,29C20.8,26.4 18.8,24.4 17.4,21.8M24,26.4C27,24.4 29,22.6 30.6,20.4', a.wood, 1.3);
    out += icoLeaf(17.4, 21.8, 11, 3, -142, a.leaf, a.dark) +
      icoLeaf(18.4, 24, 10, 2.8, -188, a.light, a.dark) +
      icoLeaf(30.6, 20.4, 11, 3, -38, a.leaf, a.dark) +
      icoLeaf(29.4, 23, 9.4, 2.6, 8, a.light, a.dark) +
      icoLeaf(24, 23, 9, 2.7, -92, a.leaf, a.dark) +
      icoLeaf(21, 28.6, 7.6, 2.4, -148, a.light, a.dark) +
      icoLeaf(27.4, 28.2, 7.2, 2.3, -28, a.leaf, a.dark);
    if (stage === 2) {
      out += icoStroke('M24,23C22.6,19.8 21.2,17.4 19.4,15.4M24,23L24,14.4M24,23C25.6,19.8 27,17.6 28.8,15.8', a.stem, 0.85);
      out += '<circle cx="19.2" cy="15.2" r="1.4" fill="' + a.flower + '"/><circle cx="21.4" cy="17.2" r="1.25" fill="#f2e6b8"/><circle cx="24" cy="14.2" r="1.45" fill="' + a.flower + '"/>' +
        '<circle cx="24" cy="17" r="1.25" fill="#f2e6b8"/><circle cx="26.6" cy="17.2" r="1.25" fill="#f2e6b8"/><circle cx="29" cy="15.6" r="1.4" fill="' + a.flower + '"/><circle cx="28.8" cy="18.4" r="1.2" fill="#f2e6b8"/>' +
        '<circle cx="21.6" cy="19.4" r="1.15" fill="#f2e6b8"/><circle cx="26.8" cy="19.4" r="1.15" fill="#f2e6b8"/>';
    }
    return out;
  }

  /* ---------- 17 菠萝：冠芽 → 冠叶展开 → 花序（无树干） ---------- */
  function drawBoluo(stage, a) {
    if (stage === 0) {
      var out = icoStroke('M24,42L24,36.4', a.stem, 1.8);
      var spec = [[-7, 10, 0], [-3, 12, 1], [3, 12, 0], [7, 10, 1]];
      for (var i = 0; i < spec.length; i++) {
        out += icoSword(24, 41, spec[i][0], spec[i][1], spec[i][2] ? a.light : a.leaf);
      }
      out += icoSword(24, 40.6, 0, 9, '#c96f7a');
      return out;
    }
    var out = icoStroke('M24,42L24,38', a.stem, 1.8);
    var fan = [[-15, 16], [-11, 18], [-6, 17], [0, 19], [6, 17], [11, 18], [15, 16]];
    for (var k = 0; k < fan.length; k++) {
      out += icoSword(24, 41.6, fan[k][0], fan[k][1], k % 2 ? a.light : a.leaf);
    }
    out += icoSword(24, 41.2, -5, 13, a.leaf) +
      icoSword(24, 41.2, 0, 14.4, a.light) +
      icoSword(24, 41.2, 5, 13, a.leaf);
    if (stage === 2) {
      out += icoStroke('M24,37.8L24,25', a.stem, 1.6) +
        icoShape('M24,27.6C20.6,25.6 19.4,22 20.8,18.8C22.4,20.2 23.4,21.6 24,23.2C24.6,21.6 25.6,20.2 27.2,18.8C28.6,22 27.4,25.6 24,27.6Z', a.flower, '#9a4f59', 0.6) +
        '<circle cx="21.8" cy="20.8" r="1.1" fill="#8a5fa8"/><circle cx="26.2" cy="20.8" r="1.1" fill="#8a5fa8"/>' +
        '<circle cx="24" cy="18.4" r="1.2" fill="#8a5fa8"/>';
    }
    return out;
  }

  /* ---------- 18 车厘子：苗 → 新叶 → 开花 ---------- */
  function drawChelizi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoOval(21.8, 33.8, 4.4, 3.2, -26, a.light, a.dark) +
        icoOval(26.2, 33.8, 4.4, 3.2, 26, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,25', a.wood, 2.1) +
      icoStroke('M24,32C21,29.4 19,27.4 17.6,25M24,28.4C27,26 29,24.2 30.8,22.2', a.wood, 1.2);
    out += icoSerrated(17.6, 25, 8.6, 3.2, -138, a.leaf, a.dark) +
      icoSerrated(18.8, 27.4, 7.4, 2.8, -182, a.light, a.dark) +
      icoSerrated(30.8, 22.2, 8.4, 3.1, -44, a.leaf, a.dark) +
      icoSerrated(29.6, 24.8, 7.2, 2.7, 4, a.light, a.dark) +
      icoSerrated(24, 25, 7.4, 2.8, -92, a.leaf, a.dark);
    if (stage === 2) {
      out += icoFlower5(18.2, 21.2, 4.8, '#f9dfe6', '#c94f63') +
        icoFlower5(24.6, 19.2, 4.6, '#fbe8ec', '#c94f63') +
        icoFlower5(30.6, 18, 4.2, '#f9dfe6', '#c94f63') +
        '<circle cx="27.4" cy="21.8" r="1.3" fill="#e8b7c2"/>';
    }
    return out;
  }
  /* @crop-icons:end */

  function tierName(tier) {
    return LOCALE.indexOf('zh') === 0 ? tier.nick : tier.en;
  }

  /* ----------------------------------------------------------
   * 2. 工具函数
   * -------------------------------------------------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatNum(n) {
    var v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  /* SVG 元素没有 hidden 这个 DOM 属性，统一用 attribute 控制显隐 */
  function setHidden(el, shouldHide) {
    if (!el) return;
    if (shouldHide) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function needOf(crop) {
    var mul = state.paceMul || 1;
    return Math.max(60, Math.round(crop.need * mul));
  }

  function sellValue(crop) {
    return Math.round(crop.lb * crop.price);
  }

  // Index order matches the 18 original network crop IDs. A stride of seven
  // visits every slot once per 18 days, including at least one starter daily.
  function quoteDelta(crop, date) {
    var index = CROP_INDEX[crop.id];
    if (levelOf() < 3 || !(index >= 0 && index < 18)) return 0;
    var day = Date.parse((date || todayIso()) + 'T00:00:00Z') / 86400000;
    var slot = ((index - day * 7) % 18 + 18) % 18;
    var sign = slot === 0 || slot === 8 || slot === 15 ? 1 :
      slot === 4 || slot === 12 ? -1 : 0;
    return sign * clamp(Math.round((sellValue(crop) - crop.seed) / 10), 1, 3);
  }

  function salePrice(crop, date) {
    return sellValue(crop) + quoteDelta(crop, date);
  }

  function priceMark(crop, date) {
    var d = quoteDelta(crop, date);
    if (!d) return '';
    return ' <b style="color:' + (d > 0 ? '#287348' : '#a5472c') + '">' +
      (d > 0 ? '↑' : '↓') + Math.abs(d) + ' G</b>';
  }

  function quoteHtml() {
    var date = todayIso();
    var title = '📈 ' + tr('每日行情','Daily market','每日行情');
    if (levelOf() < 3) return '<div class="market-note">🔒 Lv.3 · ' + title + '</div>';
    var html = '<section class="market-note"><b>' + title + ' · ' + date + '</b><p>' +
      tr('每日零点三涨两跌，按卖出当天每份价格结算。其余作物维持原价。','Three rise and two fall at midnight. Each portion sells at the price on sale day. Other prices stay fixed.','每日零點三漲兩跌，按賣出當天每份價格結算。其餘作物維持原價。') + '</p>';
    CROPS.slice(0,18).filter(function(c){return quoteDelta(c,date);})
      .sort(function(a,b){return quoteDelta(b,date)-quoteDelta(a,date);})
      .forEach(function(c){
        html += '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>' +
          c.emoji + ' ' + cropName(c) + '</span><span>' + sellValue(c) + ' → <b>' +
          salePrice(c,date) + ' G</b> ' + priceMark(c,date) + '</span></div>';
      });
    return html + '</section>';
  }

  // Native disabled controls do not dispatch clicks. These remain focusable
  // for an explanation. bindEvents intercepts activation before action handlers.
  function blockedHint(reason) {
    return reason ? ' aria-disabled="true" data-hint title="' + escapeHtml(reason) + '"' : '';
  }

  function itemHint(owned, qty, cost) {
    if (owned + qty > ITEM_LIMIT) {
      var left = ITEM_LIMIT - owned;
      return left ? tr('库存即将满，最多还能买 ', 'Space left for ', '庫存即將滿，最多還能買 ') + left +
        tr(' 份', ' units', ' 份') : tr('库存已满，用掉一些再买吧', 'Inventory full. Use some first.', '庫存已滿，用掉一些再買吧');
    }
    return cost > state.gold ? pack('notEnoughGold') : '';
  }

  function seedHint(c) {
    if (c.level) {
      if (!availableSeed(c)) return tr('达到 ', 'Unlocks at level ', '達到 ') + c.level + tr(' 级才能解锁哦', '', ' 級才能解鎖喔');
      if (SEASONS.indexOf(c.id) < 0) return tr('这种种子需要杂交获得', 'Breed this seed from its parents.', '這種種子需要雜交獲得');
      if (c.id !== seasonCrop()) return tr('请等到对应季节再来购买', 'Only sold in season.', '請等到對應季節再來購買');
      if (gardenToday().bought >= 3) return tr('今天已买满 3 颗限定种子，明天再来吧', 'All 3 seasonal seeds bought today. Try tomorrow.', '今天已買滿 3 顆限定種子，明天再來吧');
    } else if (!tierUnlocked(tierOf(c))) {
      return pack('lockedHint', { n: tierOf(c).unlock, tier: tierName(tierOf(c)) });
    }
    if ((state.bag[c.id] || 0) >= 9998) return tr('这种种子已满，先播种吧', 'Seed storage full. Plant some first.', '這種種子已滿，先播種吧');
    return state.gold < c.seed ? pack('notEnoughGold') : '';
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    setHidden(el, false);
    el.classList.remove('is-out');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () {
        if (el.classList.contains('is-out')) setHidden(el, true);
      }, 220);
    }, 2100);
  }

  function flyCoins(x, y, value) {
    var layer = $('fly-layer');
    if (!layer) return;
    var el = document.createElement('span');
    el.className = 'coin-fly';
    el.textContent = '+' + value + ' G';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1100);
  }

  /* ----------------------------------------------------------
   * 3. 状态与持久化
   * -------------------------------------------------------- */

  function emptyField() {
    return { cropId: null, g: 0, w: 0, ws: 0, stolen: false, pest: false, t: 0 };
  }

  function emptyFields(count) {
    var list = [];
    for (var i = 0; i < count; i++) list.push(emptyField());
    return list;
  }

  /* 农场手账：本地日期决定天气和订单。收藏和印章不兑换金币。 */
  // Choose one route per local day. Only successful actions after enrollment count.
  function cleanQuest(q) {
    q=q||{};
    return {
      day: typeof q.day==='string' ? q.day : '',
      route: clamp(q.route|0,0,3), progress:clamp(q.progress|0,0,4),
      seen:(q.seen|0)&0x3ffffff, worn:clamp(q.worn|0,0,3),
      wins:[0,1,2].map(function(i){return clamp((q.wins||[])[i]|0,0,9999);})
    };
  }

  function questDay() {
    var q=state.journal.quest, date=todayIso();
    if(q.day<date) {
      q.day=date;
      q.route=q.progress=q.seen=0;
    }
    return q;
  }

  function routes() {
    return [
      ['🌱','🌳','🌸',tr('播种 3 种作物','Plant 3 varieties','播種 3 種作物'),3],
      ['🫧','🌧️','🌈',tr('成功浇水 4 次','Water 4 times','成功澆水 4 次'),4],
      ['🧺','🍯','🏆',tr('收获 2 种作物','Harvest 2 varieties','收穫 2 種作物'),2]
    ];
  }

  function crest(q,id) {
    var n=q.wins[id-1];
    return n ? routes()[id-1][n>=7?2:n>=3?1:0] : '';
  }

  function advanceQuest(id,c) {
    var q=questDay();
    if(q.route!==id) return;
    var goal=routes()[id-1][4];
    if(q.progress>=goal) return;
    if(id!==2) {
      var bit=1<<CROPS.indexOf(c);
      if(q.seen & bit) return;
      q.seen|=bit;
    }
    if(++q.progress===goal) {
      q.wins[id-1]++;
      q.worn=id;
      setTimeout(function(){
        if (state.journal.quest===q) toast(crest(q,id)+tr(' 委托完成 · 已佩戴徽章',' Quest complete · badge equipped',' 委託完成 · 已佩戴徽章'));
      },3500);
    }
  }

  function questHtml() {
    var q=questDay();
    return '<section class="quests"><b>'+tr('每日委托 · 三选一','Daily quest · pick one','每日委託 · 三選一')+'</b><p>'+
      tr('接取后开始计数，午夜刷新。每条路线累计完成 1、3、7 天升级徽章，点徽章可佩戴。','Progress starts on selection. Resets at midnight. Complete each route on 1, 3 and 7 days to upgrade its badge. Tap to wear.','接取後開始計數，午夜刷新。每條路線累計完成 1、3、7 天升級徽章，點徽章可佩戴。')+'</p>'+
      routes().map(function(row,i){
        var id=i+1, badge=crest(q,id);
        return '<div><button data-journal="wear'+id+'" aria-pressed="'+(q.worn===id)+'" '+blockedHint(!badge && tr('先完成一次这条委托，再佩戴徽章吧', 'Complete this quest once to unlock the badge.', '先完成一次這條委託，再佩戴徽章吧'))+'>'+(badge||row[0])+' ×'+q.wins[i]+'</button><b>'+row[3]+'</b>'+
          (q.route ? (q.route===id ? '<strong>'+(q.progress>=row[4]?'✅ ': '')+q.progress+'/'+row[4]+'</strong>' : '—') :
          '<button data-journal="take'+id+'">'+tr('接取','Start')+'</button>')+'</div>';
      }).join('')+'</section>';
  }

  function gardenState(raw) {
    raw=raw||{};
    return {
      day: typeof raw.day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day) ? raw.day : '',
      bought:clamp(raw.bought|0,0,3), bred:clamp(raw.bred|0,0,2),
      misses:CROSSES.map(function(_,i){return clamp((raw.misses||[])[i]|0,0,2);}),
      finds:CROSSES.map(function(_,i){return clamp((raw.finds||[])[i]|0,0,99999);}),
      border:SEASONS.indexOf(raw.border)>=0 ? raw.border : ''
    };
  }

  function gardenToday() {
    var g=state.garden, day=todayIso();
    if (g.day<day) { g.day=day; g.bought=g.bred=0; }
    return g;
  }

  function availableSeed(c) {
    return c.level ? levelOf()>=c.level : tierUnlocked(tierOf(c));
  }

  function seasonCrop() { return SEASONS[journalDay().season]; }

  function adjacentPlots(a,b) {
    if (Math.floor(a/PAGE_SIZE)!==Math.floor(b/PAGE_SIZE)) return false;
    var cols=window.matchMedia && window.matchMedia('(min-width: 700px)').matches ? 3 : 2;
    return Math.abs(a-b)===cols || (Math.abs(a-b)===1 && Math.floor(a/cols)===Math.floor(b/cols));
  }

  function breedingPair(index) {
    var f=state.fields[index];
    if (!f || !f.cropId || f.pest || f.pollinated || levelOf()<6 || gardenToday().bred>=2) return null;
    for(var i=0;i<state.plotsUnlocked;i++) {
      var other=state.fields[i];
      if (!adjacentPlots(index,i) || !other.cropId || other.pollinated || other.pest ||
          other.g<needOf(CROP_MAP[other.cropId])*0.5) continue;
      for(var n=0;n<CROSSES.length;n++) {
        var pair=CROSSES[n];
        if ((pair[0]===f.cropId && pair[1]===other.cropId || pair[1]===f.cropId && pair[0]===other.cropId)
            && (state.bag[pair[2]]||0)<9998) return {neighbor:i,recipe:n};
      }
    }
    return null;
  }

  function crossAtHarvest(index) {
    var match=breedingPair(index);
    if (!match) return;
    var g=gardenToday(), n=match.recipe, child=CROP_MAP[CROSSES[n][2]];
    state.fields[match.neighbor].pollinated=true;
    state.fields[index].pollinated=true;
    var success=g.misses[n]>=2 || Math.random()<0.35;
    if(success) {
      state.bag[child.id]=(state.bag[child.id]||0)+1;
      g.misses[n]=0;
      g.finds[n]++;
      g.bred++;
    } else g.misses[n]++;
    var msg=success ? '🧬 '+cropName(child)+tr('种子 +1',' seed +1','種子 +1') :
      cropName(child)+tr(' · 杂交未成功 ',' · Miss ',' · 雜交未成功 ')+g.misses[n]+'/2';
    setTimeout(function(){ if(state.garden===g) toast(msg); }, success?1600:1100);
  }

  function featureTabs(tabs) {
    var labels=[tr('手账','Log','手帳'),tr('行情','Market'),tr('杂交','Cross','雜交'),tr('四季','Seasons')];
    tabs.innerHTML=labels.map(function(label,i){
      return '<button class="tier-tab'+(i===gardenTab?' is-active':'')+'" data-garden="'+i+'">'+label+'</button>';
    }).join('');
  }
  var gardenTab=0;

  function unlockNote(lv,name) {
    var left=Math.max(0,(lv-1)*5-state.harvested);
    return '<div class="garden-head"><b>'+name+'</b><strong>'+(left?'🔒 ':'✓ ')+'Lv.'+lv+'</strong></div>'+
      (left ? '<p>'+tr('再收获 ','Harvest ','再收穫 ')+left+tr(' 茬解锁',' more to unlock',' 茬解鎖')+'</p>' : '');
  }

  function gardenOverview() {
    return '<section class="garden overview"><b>'+tr('农场成长','Farm milestones','農場成長')+' · Lv.'+levelOf()+'</b><div>'+
      [3,6,10].map(function(lv,i){
        return '<button data-garden="'+(i+1)+'">'+(levelOf()>=lv?'✓':'🔒')+' Lv.'+lv+'<br>'+
          [tr('每日行情','Market'),tr('作物杂交','Crosses','作物雜交'),tr('四季限定','Seasons')][i]+'</button>';
      }).join('')+'</div></section>';
  }

  function nurseryHtml() {
    var g=gardenToday();
    return '<section class="garden">'+unlockNote(6,tr('🧬 杂交图谱','🧬 Crossbreeding','🧬 雜交圖譜'))+
      '<p>'+tr('同页上下或左右相邻。收获一方时，另一方须健康且进度达到 50%。每株只配对一次。','Plant side by side vertically or horizontally on one page. Harvest one when the healthy partner is at least 50% grown. Each plant pairs once.','同頁上下或左右相鄰。收穫一方時，另一方須健康且進度達到 50%。每株只配對一次。')+'</p><b>'+
      tr('成功率 35% · 第三次必得 · 今日 ','35% · Guaranteed by third try · Today ','成功率 35% · 第三次必得 · 今日 ')+g.bred+'/2</b>'+
      CROSSES.map(function(r,i){
        var c=CROP_MAP[r[2]], a=CROP_MAP[r[0]], b=CROP_MAP[r[1]];
        return '<div class="garden-row">'+cropIconHtml(c,1,true)+'<div><b>'+cropName(c)+' · '+sellValue(c)+' G</b><br>'+
          cropName(a)+' × '+cropName(b)+'<br><small>'+tr('已获 ','Bred ','已獲 ')+g.finds[i]+tr(' · 距保底 ',' · Guaranteed in ',' · 距保底 ')+(3-g.misses[i])+
          (!tierUnlocked(tierOf(b))?' · 🔒 '+tierName(tierOf(b)):'')+'</small></div></div>';
      }).join('')+'<p>'+tr('每日最多获得 2 颗，自动入种子仓库。保底按配方分别累计，跨日保留。多个邻居按地块编号从小到大配对。','Up to 2 seeds daily, stored automatically. Misses carry over per recipe. Lowest eligible plot number first.','每日最多獲得 2 顆，自動入種子倉庫。保底按配方分別累計，跨日保留。多個鄰居按地塊編號從小到大配對。')+'</p></section>';
  }

  function seasonsHtml() {
    var now=seasonCrop(), g=gardenToday();
    return '<section class="garden">'+unlockNote(10,tr('四季限定','Seasonal seeds'))+
      '<p>'+tr('按本地月份轮换，每天限购 3 颗。种子可跨季播种。收获后永久解锁对应的田园花边。','Local calendar. Buy up to 3 daily and plant anytime. Harvest to unlock a lasting garden border.','按本地月份輪換，每天限購 3 顆。種子可跨季播種。收穫後永久解鎖對應的田園花邊。')+'</p>'+
      SEASONS.map(function(id,i){
        var c=CROP_MAP[id], active=id===now, unlocked=levelOf()>=10;
        return '<div class="garden-row'+(active?' in-season':'')+'">'+cropIconHtml(c,1,true)+'<div><b>'+
          cropName(c)+' · '+['12–02','03–05','06–08','09–11'][i]+tr(' 月',' mo.',' 月')+'</b><br>'+
          tr('种子 ','Seed ','種子 ')+c.seed+' G · '+tr('售价 ','Sale ','售價 ')+sellValue(c)+' G<br><small>'+pack('needKeys',{n:needOf(c)})+'</small></div><aside>'+
          (active?'<button data-buy="'+id+'" '+blockedHint(seedHint(c))+'>'+pack('buy')+' '+g.bought+'/3</button>':'')+
          (unlocked && state.journal.book[id]?'<button data-border="'+id+'">'+(g.border===id?tr('收起','Hide'):tr('换花边','Equip','換花邊'))+'</button>':'')+
          '</aside></div>';
      }).join('')+'</section>';
  }

  function cleanJournal(raw) {
    var r = raw || {};
    var book = {};
    CROPS.forEach(function (c) {
      var found = r.book && r.book[c.id];
      if (found === 1 || found === 2) book[c.id] = found;
    });
    return {
      day: typeof r.day === 'string' ? r.day : '',
      quest: cleanQuest(r.quest), book: book, stamps: clamp(Math.floor(Number(r.stamps) || 0), 0, 99999),
      delivered: !!r.delivered, care: clamp(Math.floor(Number(r.care) || 0), 0, 3),
      auto: r.auto !== false
    };
  }

  function journalDay() {
    var j = state.journal;
    var date = todayIso();
    if (j.day !== date) {
      j.day = date;
      j.delivered = false;
      j.care = 0;
    }
    // Use the local calendar date as a stable seed, unaffected by daylight saving.
    var d = Date.parse(date + 'T00:00:00Z') / 86400000;
    var season = Math.floor((Number(date.slice(5, 7)) % 12) / 3);
    var rain = (d * 17 + Math.floor(d / 5)) % 11 < [5, 4, 3, 2][season];
    var snow = rain && !season;
    return {
      season: season,
      icon: snow ? '❄️' : rain ? '🌧️' : d % 3 ? '☀️' : '⛅',
      limit: 1 + (rain && !snow ? 1 : 0) + (j.delivered ? 1 : 0),
      order: CROPS[(d * 3 + Math.floor(d / 7)) % 5],
      guest: ['🐰', '🐿️', '🦊', '🐻', '🐹', '🦔'][Math.floor(Math.abs(Math.sin(d * 73)) * 9931) % 6]
    };
  }

  function skyLabel() {
    var day = journalDay();
    return day.icon + ' ' + tr(['冬','春','夏','秋'][day.season], ['Winter','Spring','Summer','Fall'][day.season]);
  }

  function onPlant(f) {
    advanceQuest(1,CROP_MAP[f.cropId]);
    f.rare = Math.random() < 0.05;
    if (f.rare) catSay(tr('✨ 发光的小苗！', '✨ A glowing sprout!', '✨ 發光的小苗！'));
  }

  function onPicked(crop, f) {
    advanceQuest(3,crop);
    var day = journalDay();
    var j = state.journal;
    j.book[crop.id] = f.rare ? 2 : (j.book[crop.id] || 1);
    if (!j.delivered && crop.id === day.order.id) {
      j.delivered = true;
      j.stamps += 1;
      catSay(day.guest + tr(' 订单完成，印章 +1', ' Order complete! +1 stamp', ' 訂單完成，印章 +1'));
      return true;
    }
  }

  function journalAction(action) {
    var q=questDay(), id=Number(action.slice(-1));
    if (action==='auto') state.journal.auto=!state.journal.auto;
    else if (/^take[123]$/.test(action) && !q.route) q.route=id;
    else if (/^wear[123]$/.test(action) && crest(q,id)) q.worn=q.worn===id?0:id;
    else return;
    persist();
    render();
  }

  function careTick() {
    if (document.hidden || state.sheet || state.busy || !state.journal.auto) return;
    var day = journalDay();
    var j = state.journal;
    if (j.care >= day.limit) return;
    var i = state.fields.findIndex(function (f) { return f.pest && isGrowing(f); });
    var pest = i >= 0;
    if (!pest) {
      i = state.fields.findIndex(function (f) {
        return isGrowing(f) && f.w < WATER_LIMIT && !(f.ws & (1 << stageOf(f.g / needOf(CROP_MAP[f.cropId]))));
      });
    }
    if (i < 0) return;
    j.care += 1;
    if (pest) catchPest(i);
    else waterField(i);
    catSay((pest ? '🐛 ' : '💧 ') + tr('帮你照料了 ', 'Tended plot ', '幫你照料了 ') + '#' + (i + 1));
  }

  function journalHtml() {
    var day = journalDay();
    var j = state.journal;
    var count = Object.keys(j.book).length;
    var rare = 0;
    var cells = CROPS.map(function (c) {
      var found = j.book[c.id];
      if (found === 2) rare += 1;
      return '<span class="' + (found === 2 ? 'golden' : found ? 'found' : '') + '">' +
        (found ? c.emoji : '·') + ' ' + cropName(c) + (found === 2 ? '✨' : '') + '</span>';
    }).join('');
    var awards = [
      [CROPS.slice(18,22).every(function(c){return !!j.book[c.id];}),tr('育种家','Breeder','育種家')],
      [SEASONS.every(function(id){return !!j.book[id];}),tr('四季花园','Four seasons','四季花園')],
      [count >= 1, tr('初收', 'First crop')],
      [rare >= 1, tr('星光', 'Starlight')],
      [j.stamps >= 7, tr('熟客', 'Regular')],
      [CROPS.slice(0,18).every(function(c){return !!j.book[c.id];}), tr('大丰收', 'Full basket', '大豐收')]
    ].map(function (a) { return (a[0] ? '🏅' : '🔒') + a[1]; }).join(' · ');
    return '<section class="farm-log"><div><b>' + skyLabel() + ' · Lv.' + levelOf() + ' · ' +
      (j.delivered ? tr('😻 开心', '😻 Happy', '😻 開心') : tr('😺 悠闲', '😺 Relaxed', '😺 悠閒')) +
      '</b><button type="button" data-journal="auto" aria-pressed="' + j.auto + '">' +
      tr('猫咪照料 ', 'Cat care ', '貓咪照料 ') + (j.auto ? tr('开', 'On', '開') : tr('关', 'Off', '關')) + '</button></div>' +
      '<p>' + tr('今日照料 ', 'Care today ') + j.care + '/' + day.limit +
      tr(' · 优先驱虫，浇水共用阶段次数。雨天、完成订单各多一次。', ' · Pests first. Uses normal watering slots. +1 for rain and +1 for the order.', ' · 優先驅蟲，澆水共用階段次數。雨天、完成訂單各多一次。') +
      '</p>' + questHtml() + levelJournal() + '<div><b>' + day.guest + tr(' 今日订单', ' Daily order', ' 今日訂單') + '</b><span>📮 ×' + j.stamps + '</span></div><p>' +
      (j.delivered ? '✅ ' : '') + tr('收获 ', 'Harvest ', '收穫 ') + day.order.emoji + cropName(day.order) +
      tr(' 一次，自动盖章，收成照常保留。', ' once for a stamp. Keep the harvest.', ' 一次，自動蓋章，收成照常保留。') +
      '</p><b>' + tr('收获图鉴 ', 'Collection ', '收穫圖鑑 ') + count + '/' + CROPS.length + ' · ✨ ' + rare +
      '</b><p>' + awards + '</p><div class="log-book">' + cells + '</div><p>' +
      tr('播种时有 5% 概率出现星光变异，仅供收藏。集满 7 枚印章解锁熟客。', '5% chance of a cosmetic star variant at planting. Seven stamps unlock Regular.', '播種時有 5% 機率出現星光變異，僅供收藏。集滿 7 枚印章解鎖熟客。') + '</p></section>';
  }
  // The caller accounts for daily item limits and saves only a successful use.
  function useExtra(id) {
    if (id === 'lucky') {
      if (grantGift(false, true)) return true;
      toast(tr('请先腾出化肥或种子空间', 'Make room for fertilizer or seeds first', '請先騰出化肥或種子空間'));
      return false;
    }
    var fields = state.fields.slice(0, state.plotsUnlocked);
    if (id === 'spray') {
      var pests = fields.filter(function (f) { return f.pest && f.cropId; });
      if (!pests.length) {
        toast(tr('田里没有害虫', 'No pests on the farm', '田裡沒有害蟲'));
        return false;
      }
      pests.forEach(function (f) { f.pest = false; });
      toast('🐞 ' + tr('已清除虫害，地块数 ', 'Plots cleared of pests: ', '已清除蟲害，地塊數 ') + pests.length);
      return true;
    }
    if (id === 'star') {
      var crops = fields.filter(function (f) { return isGrowing(f) && !f.rare; });
      if (!crops.length) {
        toast(tr('需要生长中的普通作物', 'A growing non-star crop is needed', '需要生長中的普通作物'));
        return false;
      }
      var missing = crops.filter(function (f) { return state.journal.book[f.cropId] !== 2; });
      var choices = missing.length ? missing : crops;
      var chosen = choices[Math.floor(Math.random() * choices.length)];
      chosen.rare = true;
      toast('✨ #' + (fields.indexOf(chosen) + 1) + ' ' + cropName(CROP_MAP[chosen.cropId]) +
        tr(' · 收获后点亮星光图鉴', ' · Harvest to collect this star', ' · 收穫後點亮星光圖鑑'));
      return true;
    }
    return false;
  }

  // 两类免费奇遇各限一次，奇遇铃使用独立的道具额度。
  function cleanGifts(raw) {
    var g = raw || {};
    var log = (Array.isArray(g.log) ? g.log : []).slice(0, 8).filter(function (row) {
      return row && typeof row.at === 'string' && /^\d{2}-\d{2} \d{2}:\d{2}$/.test(row.at) &&
        Number.isInteger(row.story) && row.story >= 0 && row.story < 9 &&
        Number.isInteger(row.seed) && row.seed >= -1 && row.seed < 5;
    }).map(function (row) { return {at:row.at, story:row.story, seed:row.seed}; });
    return {
      date: typeof g.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.date) ? g.date : '',
      ticks: clamp(Math.floor(Number(g.ticks) || 0), 0, 180),
      digs: clamp(Math.floor(Number(g.digs) || 0), 0, 6),
      // An old save contains at most eight events. Carry them forward once.
      total: Number.isSafeInteger(g.total) ? Math.max(log.length,g.total) : log.length,
      legacy: g.legacy===true || (!Number.isSafeInteger(g.total) && log.length>0),
      found: !!g.found, received: !!g.received, log: log
    };
  }

  function giftDay() {
    var g = state.gifts;
    if (g.date < todayIso()) {
      g.date = todayIso();
      g.ticks = g.digs = 0;
      g.found = g.received = false;
    }
    return g;
  }

  function giftText(row) {
    var stories = [
      tr('🪏 挖到小宝箱', '🪏 Buried treasure', '🪏 挖到小寶箱'),
      tr('🐭 田鼠留下的包裹', '🐭 Field mouse parcel'),
      tr('🏺 泥土里的陶罐', '🏺 Hidden clay jar', '🏺 泥土裡的陶罐'),
      tr('💌 好心人的赠礼', '💌 A kind stranger', '💌 好心人的贈禮'),
      tr('🐦 麻雀捎来小袋子', '🐦 Sparrow delivery', '🐦 麻雀捎來小袋子'),
      tr('🎈 气球飘来礼物', '🎈 Balloon drop', '🎈 氣球飄來禮物'),
      tr('🍀 刺猬推来小车', '🍀 Hedgehog cart', '🍀 刺蝟推來小車'),
      tr('🍀 松鼠打开树洞', '🍀 Squirrel stash', '🍀 松鼠打開樹洞'),
      tr('🍀 萤火虫照亮彩蛋', '🍀 Firefly surprise', '🍀 螢火蟲照亮彩蛋')
    ];
    return stories[row.story] + ' · ' + (row.seed < 0 ? tr('化肥 +2', 'Fertilizer +2') :
      cropName(CROPS[row.seed]) + tr('种子 +1', ' seed +1', '種子 +1'));
  }

  function grantGift(dig, lucky) {
    var g = giftDay();
    if (!lucky && (dig ? g.found : g.received)) return false;
    var seed = -1;
    var choices = [0,1,2,3,4].filter(function (i) { return (state.bag[CROPS[i].id] || 0) < 9998; });
    if (state.fertilizer <= ITEM_LIMIT-2 && (!choices.length || Math.random() < 0.5)) {
      state.fertilizer += 2;
    } else {
      if (!choices.length) return false;
      seed = choices[Math.floor(Math.random() * choices.length)];
      var id = CROPS[seed].id;
      state.bag[id] = (state.bag[id] || 0) + 1;
    }
    if (!lucky) {
      if (dig) g.found = true;
      else g.received = true;
    }
    var now = new Date();
    var row = {at: todayIso().slice(5) + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()),
      story: (lucky ? 6 : dig ? 0 : 3) + Math.floor(Math.random() * 3), seed: seed};
    g.total++;
    g.log.unshift(row);
    g.log.length = Math.min(g.log.length, 8);
    // 留出收获提示的时间，不在收获结算中途保存。
    setTimeout(function () {
      if (state.gifts === g) toast(giftText(row));
    }, dig ? 2200 : 0);
    return true;
  }

  // harvest() 最后一次性保存整笔结算。
  function digGift(crop) {
    var g = giftDay();
    if (!crop || g.found) return;
    g.digs = Math.min(6, g.digs + 1);
    if (g.digs === 6 || Math.random() < 0.2) grantGift(true);
  }

  function giftTick() {
    if (document.hidden || state.busy) return;
    var g = giftDay();
    if (g.received) return;
    g.ticks = Math.min(180, g.ticks + 1);
    if (g.ticks >= 45 && (g.ticks === 180 || Math.random() < 0.015) && grantGift(false)) {
      persist();
      render();
    } else if (g.ticks % 9 === 0 && g.ticks < 180) saveSoon();
  }

  function giftLog() {
    var g = giftDay();
    return '<section class="gift-log"><b>' + tr('田间奇遇', 'Lucky finds', '田間奇遇') + '</b><p>' +
      (g.found ? '✅ ' : '🪏 ') + tr('收获挖宝', 'Dig', '收穫挖寶') + ' · ' +
      (g.received ? '✅ ' : '💌 ') + tr('在线赠礼', 'Visitor', '在線贈禮') + '</p><p>' +
      tr('每天各一次。收获有 20% 概率挖宝，最晚第 6 茬。窗口可见约 5–20 分钟，随机收到一份礼物。',
        'Once each per day. Dig chance 20% per harvest, guaranteed by #6. A visitor arrives after about 5–20 minutes with the window visible.',
        '每天各一次。收穫有 20% 機率挖寶，最晚第 6 茬。視窗可見約 5–20 分鐘，隨機收到一份禮物。') +
      '</p><p>' + tr('🍀 奇遇铃每天可额外触发一次独立奇遇。', '🍀 The Lucky bell adds one extra encounter per day.', '🍀 奇遇鈴每天可額外觸發一次獨立奇遇。') +
      '</p>' + g.log.map(function (row) {
        return '<div><time>' + row.at + '</time> ' + giftText(row) + '</div>';
      }).join('') + '</section>';
  }

  // Keep the free palette independent of purchased courtyard decorations.
  function skinHtml() {
    var labels = [
      tr('原野', 'Meadow'), tr('樱吹雪', 'Sakura', '櫻吹雪'),
      tr('薄荷湾', 'Mint Bay', '薄荷灣'), tr('蜜糖山', 'Honey'), tr('紫藤夜', 'Wisteria')
    ];
    var title = tr('农场配色', 'Farm colors', '農場配色');
    return '<section class="skin-panel"><strong>' + title + '</strong><small>' +
      tr('免费 · 可搭配装饰', 'Free · Mix with decor', '免費 · 可搭配裝飾') +
      '</small><div class="skin-options" role="group" aria-label="' + title + '">' +
      labels.map(function (label, n) {
        return '<button type="button" data-skin="' + n + '" aria-pressed="' + ((state.skin || 0) === n) +
          '"><span aria-hidden="true"></span>' + label + '</button>';
      }).join('') + '</div></section>';
  }

  function applySkin() {
    $('app').dataset.farmSkin = state.skin || 0;
  }

  function skinAction(n) {
    if (!Number.isInteger(n) || n < 0 || n > 4 || state.skin === n) return;
    state.skin = n;
    persist();
    render();
    var selected = document.querySelector('.skin-options [aria-pressed="true"]');
    if (selected) selected.focus({ preventScroll: true });
  }


  // The same self-contained SVG is used for the inventory and native cursor.
  // A permanent store, not a source of new growth. The daily intake limit
  // prevents cycling a small tank repeatedly. Spending never refills its quota.
  var VAULT_SIZE = [0,600,1200,2400];
  var VAULT_PRICE = [60,90,150];
  function cleanVault(raw) {
    raw=raw||{};
    var level=clamp(raw.level|0,0,3), cap=VAULT_SIZE[level];
    return {level:level, keys:clamp(raw.keys|0,0,cap),
      day:typeof raw.day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day)?raw.day:'',
      intake:clamp(raw.intake|0,0,cap)};
  }

  function vaultToday() {
    var v=state.vault, day=todayIso();
    if(v.day<day){v.day=day;v.intake=0;}
    return v;
  }

  function allPlantedRipe() {
    return countMature()>0 && countGrowing()===0;
  }

  function storeOverflow(keys) {
    if(!state.vault.level || keys<=0 || !allPlantedRipe()) return 0;
    var v=vaultToday(), cap=VAULT_SIZE[v.level];
    var saved=Math.min(keys,cap-v.keys,cap-v.intake);
    v.keys+=saved;
    v.intake+=saved;
    return saved;
  }

  function vaultAction(action) {
    var v=vaultToday(), price=VAULT_PRICE[v.level];
    if(state.sheet==='shop' && state.shopTier===5 && action==='buy'+v.level && price) {
      if(state.gold<price) return toast(pack('notEnoughGold'));
      state.gold-=price;
      v.level++;
      state.bagTab='tools';
      toast(tr('储键罐已启用 · ','Key jar ready · ','儲鍵罐已啟用 · ')+VAULT_SIZE[v.level]);
    } else if(state.sheet==='bag' && state.bagTab==='tools' && v.level && (action==='100'||action==='all')) {
      var n=Math.min(v.keys,action==='100'?100:v.keys,remainingKeysAll());
      if(!n) return;
      var ripe=countMature();
      if(!feedFarm(n)) return;
      v.keys-=n;
      if(countMature()===ripe) toast(tr('已释放 ','Released ','已釋放 ')+n+tr(' 键',' keys',' 鍵'));
    } else return;
    persist();
    render();
  }

  function vaultHtml(shop) {
    var v=vaultToday(), cap=VAULT_SIZE[v.level], price=VAULT_PRICE[v.level];
    if(!shop && !cap) return '';
    var title=tr('储键罐','Key jar','儲鍵罐');
    var html='<section class="key-jar"><div><b>🫙 '+title+' · '+tr('永久','Permanent')+'</b><strong>'+
      (cap?v.keys+' / '+cap:tr('自动储存','Auto-save','自動儲存'))+'</strong></div>';
    if(cap) html+='<progress max="'+cap+'" value="'+v.keys+'"></progress><small>'+
      tr('今日还可存入 ','Daily intake left ','今日還可存入 ')+(cap-v.intake)+tr(' 键 · 余额跨日保留',' keys · balance carries over',' 鍵 · 餘額跨日保留')+'</small>';
    if(shop) {
      html+='<p>'+tr('所有已种作物成熟后，自动存入多余键入。每天最多存一罐，空田、鼠标和双倍加成都不计。到道具仓库释放。','After all planted crops ripen, save surplus keystrokes up to one jar daily. No empty farms, clicks or boosts. Release in Items.','所有已種作物成熟後，自動存入多餘鍵入。每天最多存一罐，空田、滑鼠和雙倍加成都不計。到道具倉庫釋放。')+'</p>';
      if(price) html+='<button data-vault="buy'+v.level+'" '+blockedHint(state.gold < price && pack('notEnoughGold'))+'>'+
        (cap?tr('扩容至 ','Upgrade to ','擴容至 '):tr('购买 ','Buy ','購買 '))+VAULT_SIZE[v.level+1]+tr(' 键',' keys',' 鍵')+' · '+price+' G</button>';
    } else {
      var usable=Math.min(v.keys,remainingKeysAll());
      var unavailable = !v.keys ? tr('储键罐还是空的，全部成熟后会自动存入', 'Jar empty. Extra keys are saved once all crops ripen.', '儲鍵罐還是空的，全部成熟後會自動存入') :
        !usable ? (countGrowing() ? pack('pestFirst') : tr('先种下需要生长的作物吧', 'Plant a crop first.', '先種下需要生長的作物吧')) : '';
      html+='<p>'+tr('平分给生长中且无虫的作物。只扣需要的键数，不消耗双倍卡。','Shared across healthy growing crops. Unused keys stay. No double charges spent.','平分給生長中且無蟲的作物。只扣需要的鍵數，不消耗雙倍卡。')+'</p><div>'+
        '<button data-vault="100" '+blockedHint(unavailable || (usable < 100 && tr('可用不足 100 键，请点「释放可用」', 'Fewer than 100 keys usable. Choose Use available.', '可用不足 100 鍵，請點「釋放可用」')))+'>'+tr('释放 100 键','Use 100','釋放 100 鍵')+'</button>'+
        '<button data-vault="all" '+blockedHint(unavailable)+'>'+tr('释放可用 ','Use available ','釋放可用 ')+usable+'</button></div>';
    }
    return html+'</section>';
  }

  var ITEM_LIMIT=999;
  function cleanKit(raw) {
    raw = raw || {};
    var items = raw.items || {};
    var prefs=raw.auto || {};
    var kit = {items:{}, used:{}, auto:{spray:prefs.spray===true,double:prefs.double===true}, boost:clamp(raw.boost|0,0,200)};
    ['yield','double','lucky','spray','star'].forEach(function(id){
      kit.items[id] = clamp(items[id]|0,0,ITEM_LIMIT);
      var date = raw.used && raw.used[id];
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) kit.used[id]=date;
    });
    return kit;
  }

  function kitCount() {
    return Object.keys(state.kit.items).reduce(function(n,id){return n+state.kit.items[id];},state.fertilizer);
  }

  function kitCatalog() {
    return {
      yield: [packet('yield'),tr('增产肥','Yield fertilizer','增產肥'),1,
        tr('拿起点田，多收一份。与速效肥二选一，每天限一块田。','Pick a plot for an extra harvest portion. Replaces speed fertilizer. One plot daily.','拿起點田，多收一份。與速效肥二選一，每天限一塊田。')],
      double: ['⚡',tr('双倍键数卡','Double keys','雙倍鍵數卡'),10,
        tr('接下来 200 次有效键入双倍生长，空田不扣，不含鼠标。','Double growth for 200 active keystrokes. Idle plots and clicks do not count.','接下來 200 次有效鍵入雙倍生長，空田不扣，不含滑鼠。')],
      lucky: ['🍀',tr('奇遇铃','Lucky bell','奇遇鈴'),3,
        tr('额外触发一次奇遇，获得速效肥或入门种子。','Extra event with fertilizer or a starter seed.','額外觸發一次奇遇，獲得速效肥或入門種子。')],
      spray: ['🐞',tr('瓢虫小队','Ladybug squad','瓢蟲小隊'),2,
        tr('清除两页全部虫害，没有虫害不消耗。','Clear pests on both pages. Only used if needed.','清除兩頁全部蟲害，沒有蟲害不消耗。')],
      star: ['🌠',tr('星光露','Star dew','星光露'),9,
        tr('随机一株生长中的作物变异，优先补图鉴，收获时登记。','Turn one growing crop into a star variant. Missing entries first. Harvest to record.','隨機一株生長中的作物變異，優先補圖鑑，收穫時登記。')]
    };
  }

  function kitUsed(id) { return id!=='spray' && state.kit.used[id] >= todayIso(); }

  // One extra portion, with a bounded daily margin of 1–7 G.
  function yieldCost(c) {
    var value = sellValue(c);
    return value - Math.max(1,Math.floor((value-c.seed)*0.12));
  }

  function autoControl(id) {
    var on=state.kit.auto[id], n=state.kit.items[id];
    var hint=id==='spray' ?
      tr('有虫即用 1 队，清除两页虫害','Use one squad per infestation','有蟲即用 1 隊，清除兩頁蟲害') :
      tr('有效键入时开卡，每天最多 1 张','First active keystroke, one card daily','有效鍵入時開卡，每天最多 1 張');
    if (on && !n) hint=tr('库存用完，补货后自动生效','Out of stock. Resumes on restock.','庫存用完，補貨後自動生效');
    if (on && id==='double' && kitUsed(id)) hint=tr('今天已开卡，明日再检查','Used today. Resumes tomorrow.','今天已開卡，明日再檢查');
    return '<button class="auto-tool" data-auto-kit="'+id+'" role="switch" aria-checked="'+on+'"><span>'+hint+
      '</span><strong>'+tr('自动','Auto','自動')+' · '+(on?tr('开','On','開'):tr('关','Off','關'))+'</strong></button>';
  }

  function kitRows(shop) {
    var cat=kitCatalog(), items=state.kit.items;
    var html='<div class="market-note">'+tr('每种可存 999 份。瓢虫按需使用，其余助手每天各一次。','Store 999 each. Ladybugs as needed, other helpers once daily.','每種可存 999 份。瓢蟲按需使用，其餘助手每天各一次。')+'</div>';
    Object.keys(cat).forEach(function(id){
      var row=cat[id], n=items[id], name=row[1]+' ×'+n, desc=row[3];
      if (shop) {
        if (id==='yield') desc+=' '+tr('每份 1 G，用 5–83 份，按原价多赚 1–7 G，另计行情。','1 G each. Spend 5–83 for 1–7 G extra before price changes.','每份 1 G，用 5–83 份，按原價多賺 1–7 G，另計行情。');
        html+='<div class="kit"><span class="helper-icon">'+row[0]+'</span><span><b>'+name+'</b><small>'+desc+'</small></span></div><div class="kit-buy">';
        var amounts=id==='yield'?[1,10,50]:[1,5,10];
        amounts.forEach(function(q){
          var cost=q*row[2];
          html+='<button class="buy-btn" data-item="kit-'+id+'-'+q+'"'+blockedHint(itemHint(n,q,cost))+'>×'+q+' · '+cost+' G</button>';
        });
        html+='</div>';
      } else {
        var active=id==='double' && state.kit.boost;
        var label=active?'×2 · '+active:kitUsed(id)?tr('明日','Tomorrow'):!n?tr('补货','Shop','補貨'):id==='yield'?tr('拿起','Pick up'):tr('使用','Use');
        html+='<button class="kit helper" data-kit="'+id+'"'+blockedHint(active ? tr('双倍加成还剩 ', 'Double keys remaining: ', '雙倍加成還剩 ') + active + tr(' 次，用完才能再开', '. Finish these first.', ' 次，用完才能再開') :
          kitUsed(id) && tr('今天已使用过，明天再来吧', 'Used today. Try again tomorrow.', '今天已使用過，明天再來吧'))+'><span class="helper-icon">'+row[0]+'</span><span><b>'+name+'</b><small>'+desc+'</small></span><strong>'+label+'</strong></button>';
        if(id==='spray'||id==='double') html+=autoControl(id);
      }
    });
    return html;
  }

  // Automatic and manual use share stock and daily guards. Only a deliberate
  // press on an empty item can open the shop. No automatic purchases.
  function consumeHelper(id) {
    var kit=state.kit;
    if (!kit.items[id] || kitUsed(id)) return false;
    if (id==='double') {
      if (kit.boost) return false;
      kit.boost=200;
      toast(tr('双倍键入已开启 · 200 次','Double keys active · 200','雙倍鍵入已開啟 · 200 次'));
    } else if (!useExtra(id)) return false;
    kit.items[id]--;
    if(id!=='spray') kit.used[id]=todayIso();
    return true;
  }

  function autoLadybugs() {
    return state.kit.auto.spray && state.kit.items.spray>0 &&
      state.fields.some(function(f){return f.cropId && f.pest;}) && consumeHelper('spray');
  }

  function toggleAutoKit(id) {
    if(state.bagTab!=='tools' || (id!=='spray' && id!=='double')) return;
    state.kit.auto[id]=!state.kit.auto[id];
    if(id==='spray') autoLadybugs();
    persist();
    render();
  }

  function useKit(id) {
    var kit=state.kit;
    if (!Object.prototype.hasOwnProperty.call(kit.items,id) || kitUsed(id)) return;
    if (!kit.items[id]) { state.shopTier=5; openSheet('shop'); return; }
    if (id==='yield') return hold(id);
    if(!consumeHelper(id)) return;
    persist();
    render();
  }

  function canYield(f) {
    return isGrowing(f) && !f.pest && !f.fed && !kitUsed('yield');
  }

  function applyYield(f) {
    if (!canYield(f)) return toast(tr('请选择健康、生长中且未施肥的作物','Select a healthy, growing, unfed crop','請選擇健康、生長中且未施肥的作物'));
    var c=CROP_MAP[f.cropId], cost=yieldCost(c);
    if (state.kit.items.yield<cost) return toast(tr('增产肥不足，需要 ','Need yield fertilizer ×','增產肥不足，需要 ')+cost);
    state.kit.items.yield-=cost;
    state.kit.used.yield=todayIso();
    f.fed=true;
    f.bumper=true;
    persist();
    render();
    toast(cropName(c)+tr(' · 收获时产量 ×2',' · Double yield at harvest',' · 收穫時產量 ×2'));
  }

  var held = '';
  function packet(id) {
    var fertilizer = id === 'fertilizer' || id === 'yield';
    var color = id === 'yield' ? '#bb6118' : fertilizer ? '#367b61' : ['#e19345','#b85d45','#9575be','#d15b81'][CROP_MAP[id].tier-1];
    var shape = fertilizer ?
      '<path fill="#e5c693" d="M15 4Q22 8 33 4L29 14Q43 24 41 40Q38 46 24 45Q8 46 6 40Q5 26 18 14Z"/><path fill="#fff1cc" d="M17 14L22 8L27 14Q13 30 13 42L8 39Q8 24 17 14Z" stroke="none"/><path d="M15 14H32" stroke="#90492f" stroke-width="4"/>' :
      '<path fill="#fff3ce" d="M6 5H42V43H6Z"/><path d="M7 10H41M7 38H41" stroke-dasharray="3 2"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 48 48" aria-hidden="true">' +
      '<g stroke="#543c2d" stroke-width="2" stroke-linejoin="round">' + shape +
      '<circle cx="24" cy="28" r="12" fill="'+color+'" stroke="#fff6d6"/>' +
      (id === 'yield' ? '<path d="M17 26l6 6m0-6l-6 6m10-6q5-6 6 0l-6 7h6" fill="none" stroke="#fff6d6" stroke-width="2.4"/>' : fertilizer ? '<path d="M24 35V26Q15 27 16 21Q23 20 24 26Q26 19 32 21Q32 28 24 28" fill="#deed89" stroke="#fff7cb"/><path d="M17 34Q24 31 31 34" fill="none" stroke="#ffdaa2"/>' :
      '<ellipse cx="24" cy="28" rx="5" ry="8" fill="#fce9a9" transform="rotate(35 24 28)"/><path d="M21 31Q21 26 26 24" stroke="#ad723d" fill="none"/>') +
      '</g></svg>';
  }

  function toolName() { return tr('速效化肥','Fertilizer','速效化肥'); }

  function hold(id) {
    if (id === 'yield') {
      if (kitUsed(id) || !state.kit.items.yield) return;
    } else if (id === 'fertilizer') {
      if (daily().feeds >= 3 || !state.fertilizer) return;
    } else if (id) {
      var crop = CROP_MAP[id];
      if (!crop || !state.bag[id]) return toast(pack('noSeeds'));
      if (!availableSeed(crop)) return toast(seedHint(crop));
    }
    if (id) { closeSheet(); setHidden($('toast'), true); }
    held = id;
    renderFields();
  }

  function syncHeld() {
    if (held && !(held === 'yield' ? state.kit.items.yield : held === 'fertilizer' ? state.fertilizer : state.bag[held])) held = '';
    var id = held;
    var app = $('app'), cancel = $('put-away');
    app.classList.toggle('carrying', !!held && !state.sheet);
    cancel.hidden = !held || !!state.sheet;
    if (id) {
      var svg = packet(id);
      app.style.setProperty('--hand', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 21 24, crosshair');
      cancel.innerHTML = svg + (id === 'yield' ? tr('增产肥','Yield fertilizer','增產肥')+' ×'+state.kit.items.yield : id === 'fertilizer' ? toolName() + ' ×' + state.fertilizer : cropName(CROP_MAP[id]) + ' ×' + state.bag[id]) +
        (id==='yield' ? tr(' · 每日一次　× 放下',' · Daily　× Put down',' · 每日一次　× 放下') : tr(' · 连续使用　× 放下',' · Select plots　× Put down',' · 連續使用　× 放下'));
    }
  }

  function useHeld(i) {
    var f = state.fields[i];
    if (!f || i < 0 || i >= state.plotsUnlocked) return toast(tr('请选择已解锁的田地','Select an unlocked plot'));
    if (held === 'yield') {
      if (kitUsed('yield')) return toast(tr('今天已增产，明天再来','Already used today','今天已增產，明天再來'));
      return applyYield(f);
    }
    if (held !== 'fertilizer') {
      if (f.cropId) return toast(tr('请点空地播种','Select an empty plot','請點空地播種'));
      var id = held;
      if (!id || !state.bag[id]) return hold('');
      plantSeed(i, id);
      return;
    }
    if (daily().feeds >= 3) return toast(tr('今日已施肥 3 次，明天再来','Daily limit reached. Try tomorrow.','今日已施肥 3 次，明天再來'));
    if (!canFeed(f)) return toast(tr('需健康、未施肥且进度 ≤80% 的作物','Choose a healthy, unfed crop at ≤80%'));
    var c = CROP_MAP[f.cropId], plan = feedPlan(c), units = plan.units;
    if (units > state.fertilizer) return toast(tr('化肥不足，需要 ','Need fertilizer ×','化肥不足，需要 ') + units);
    state.fertilizer -= units;
    f.g += needOf(c) * plan.points / 100;
    f.fed = true;
    daily().feeds++;
    persist();
    render();
    toast(cropName(c) + ' +' + plan.points + '% · ' + toolName() + ' −' + units);
  }

  function suppliesHtml() {
    var limit = daily().feeds >= 3;
    return '<button class="kit" data-hold="fertilizer" ' + blockedHint(limit ? tr('今日已施肥 3 次，明天再来', 'Daily limit reached. Try tomorrow.', '今日已施肥 3 次，明天再來') :
      !state.fertilizer && tr('速效化肥用完了，去商店补货吧', 'Out of fertilizer. Restock in the shop.', '速效化肥用完了，去商店補貨吧')) + '>' +
      packet('fertilizer') + '<span><b>' + toolName() + ' ×' + state.fertilizer + '</b><small>' +
      tr('今日已用 ','Used today ') + daily().feeds + '/3 · ' +
      (limit ? tr('明天再来','Try tomorrow') : state.fertilizer ? tr('拿起后可连续施肥，点「放下」结束','Select plots until empty or put down') : tr('到商店购买','Buy in shop')) +
      '</small></span><strong>' + tr('拿起','Pick up') + '</strong></button>' +
      '<p class="shop-meta">' + tr('每茬一次。田地显示化肥用量和进度加成，灰色田地不可用。','Once per crop. Plots show cost and progress gain. Grey plots unavailable.','每茬一次。田地顯示化肥用量和進度加成，灰色田地不可用。') +
      '</p><button class="tier-tab" data-supply-shop>' + tr('去商店补货','Restock','去商店補貨') + '</button>' + vaultHtml(false) + kitRows(false) + skinHtml();
  }


  function freshState() {
    return {
      v: 1, dockMode: 'crop',
      vault:cleanVault(), garden: gardenState(), kit: cleanKit(), drawnCat: false, gold: 20, fertilizer: 0, skin: 0, gifts: cleanGifts(),
      journal: cleanJournal({}),
      owned: 0, theme: 0, soil: 0, dayLimits: null,
      paceMul: 1,
      lang: 'auto',
      plotsUnlocked: FREE_PLOTS,
      page: 0,
      bag: { baicai: 3, tudou: 2, xiaomai: 1 },
      stock: {},
      autoSell: false,
      fields: emptyFields(FIELD_COUNT),
      harvested: 0, rewardLevel: 1,
      tierFloor: 1,
      earned: 0,
      lastKeys: 0,
      lastClicks: 0,
      includeClicks: false,
      lastCheckin: '',
      lastDate: '',
      startedAt: Date.now()
    };
  }

  var state = freshState();
  state.todayKeys = 0;
  state.todayClicks = 0;
  state.sheet = '';
  state.plantIndex = -1;
  state.bagTab = 'seeds';
  state.toastTimer = null;
  state.saveTimer = null;
  var hostBridgeReady = false;
  var hostDockSig = '';
  var lastMatureBubbleAt = 0;
  var visit = {
    room: null,
    live: false,
    waitingInvite: false,
    invited: false,
    peerFarm: null,
    seq: 0,
    reqSeq: 0,
    pendingSteal: null,
    pendingTimer: null,
    lastSyncSig: '',
    lastSyncAt: 0
  };
  state.resetArm = 0;
  state.catTimer = null;
  state.catSayTimer = null;
  state.busy = false;

  var storageApi = null;
  var HOST_LOCALE = '';

  function getStorage() {
    var ks = window.KuroSkill;
    if (!ks || !ks.storage || typeof ks.storage.get !== 'function') return null;
    return ks.storage;
  }

  function sanitizeBag(raw, stock) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (k) {
      if (!CROP_MAP[k]) return;
      var n = Math.floor(Number(raw[k]) || 0);
      if (n > 0 && n < (stock ? 99999999 : 9999)) out[k] = n;
    });
    return out;
  }

  function waterBitCount(mask) {
    var n = 0;
    for (var i = 0; i < 3; i++) {
      if (mask & (1 << i)) n++;
    }
    return n;
  }

  function sanitizeFields(raw) {
    var out = [];
    for (var i = 0; i < FIELD_COUNT; i++) {
      var src = raw && raw[i] ? raw[i] : null;
      var f = emptyField();
      if (src && CROP_MAP[src.cropId]) {
        f.cropId = src.cropId;
        f.g = Math.max(0, Number(src.g) || 0);
        var oldW = clamp(Math.floor(Number(src.w) || 0), 0, WATER_LIMIT);
        var hasWs = src.ws !== undefined && src.ws !== null && isFinite(Number(src.ws));
        var mask = hasWs ? (Math.floor(Number(src.ws)) & 7) : 0;
        if (!hasWs) {
          /* 旧存档没有按阶段记录：把已经用掉的次数映射到前面的阶段，最多仍为 3 次 */
          for (var wi = 0; wi < oldW; wi++) mask |= (1 << wi);
        }
        f.ws = mask & 7;
        f.w = waterBitCount(f.ws);
        f.stolen = !!src.stolen;
        f.pendingRipe=src.pendingRipe===true;
        f.pollinated = !!src.pollinated;
        f.bumper = !!src.bumper;
        f.fed = !!src.fed || f.bumper;
        f.rare = !!src.rare;
        f.pest = !!src.pest;
        f.t = Math.floor(Number(src.t) || 0);
      }
      out.push(f);
    }
    return out;
  }

  function normalizeState(raw) {
    var s = freshState();
    if (!raw || typeof raw !== 'object') return s;
    if(['all','first','crop'].indexOf(raw.dockMode)>=0) s.dockMode=raw.dockMode;
    if (typeof raw.gold === 'number') s.gold = clamp(Math.floor(raw.gold), 0, 99999999);
    if (typeof raw.paceMul === 'number') {
      s.paceMul = clamp(Math.round(raw.paceMul * 100) / 100, PACE_MIN, PACE_MAX);
    } else if (raw.pace === 'chill') {
      s.paceMul = 0.6;
    } else if (raw.pace === 'grind') {
      s.paceMul = 1.45;
    }
    if (raw.lang === 'auto' || raw.lang === 'zh-CN' || raw.lang === 'zh-TW' || raw.lang === 'en-US') s.lang = raw.lang;
    if (typeof raw.plotsUnlocked === 'number') {
      s.plotsUnlocked = clamp(Math.floor(raw.plotsUnlocked), FREE_PLOTS, FIELD_COUNT);
    }
    if (typeof raw.page === 'number') s.page = clamp(Math.floor(raw.page), 0, Math.ceil(FIELD_COUNT / PAGE_SIZE) - 1);
    if (s.page > 0 && s.plotsUnlocked < s.page * PAGE_SIZE) s.page = 0;
    s.gifts = cleanGifts(raw.gifts);
    s.vault=cleanVault(raw.vault);
    s.garden = gardenState(raw.garden);
    s.kit = cleanKit(raw.kit);
    s.fertilizer = clamp(raw.fertilizer|0,0,ITEM_LIMIT);
    s.skin = clamp(raw.skin|0,0,4);
    s.drawnCat = raw.drawnCat === true;
    s.journal = cleanJournal(raw.journal || {});
    s.owned = raw.owned & 14;
    s.theme = [1,2,3].indexOf(raw.theme) >= 0 && (s.owned & (1 << raw.theme)) ? raw.theme : 0;
    s.soil = raw.soil & ((1 << s.plotsUnlocked)-1);
    var limits = raw.dayLimits;
    if (limits && typeof limits.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(limits.date)) {
      s.dayLimits = { date: limits.date, feeds: clamp(limits.feeds|0,0,3), steals: clamp(limits.steals|0,0,3) };
    }
    s.bag = sanitizeBag(raw.bag);
    s.stock = sanitizeBag(raw.stock, true);
    s.autoSell = !!raw.autoSell;
    s.fields = sanitizeFields(raw.fields);
    /* 未解锁的地块不允许带作物（旧存档/异常数据兜底） */
    for (var i = s.plotsUnlocked; i < FIELD_COUNT; i++) s.fields[i] = emptyField();
    if (typeof raw.harvested === 'number') s.harvested = clamp(Math.floor(raw.harvested), 0, 9999999);
    if (typeof raw.tierFloor === 'number') {
      s.tierFloor = clamp(Math.floor(raw.tierFloor), 1, TIERS.length);
    } else {
      /* 旧存档没有记录已解锁档位：按旧门槛 6 / 18 / 40 保留玩家已经开过的商店档 */
      s.tierFloor = 1;
      for (var ft = 1; ft < LEGACY_TIER_UNLOCK.length; ft++) {
        if (s.harvested >= LEGACY_TIER_UNLOCK[ft]) s.tierFloor = ft + 1;
      }
    }
    for (var tt = 1; tt < TIERS.length; tt++) {
      if (s.harvested >= TIERS[tt].unlock) s.tierFloor = Math.max(s.tierFloor, tt + 1);
    }
    if (typeof raw.earned === 'number') s.earned = clamp(Math.floor(raw.earned), 0, 999999999);
    if (typeof raw.lastKeys === 'number') s.lastKeys = Math.max(0, Math.floor(raw.lastKeys));
    if (typeof raw.lastClicks === 'number') s.lastClicks = Math.max(0, Math.floor(raw.lastClicks));
    s.includeClicks = !!raw.includeClicks;
    if (typeof raw.lastCheckin === 'string') s.lastCheckin = raw.lastCheckin;
    if (typeof raw.lastDate === 'string') s.lastDate = raw.lastDate;
    if (typeof raw.startedAt === 'number' && raw.startedAt > 0) s.startedAt = raw.startedAt;
    s.rewardLevel = Number.isInteger(raw.rewardLevel) ? clamp(raw.rewardLevel, 1, levelOf(s)) : 1;
    claimLevels(s);
    return s;
  }

  function serialize() {
    return {
      dockMode: state.dockMode,
      v: 1,
      vault:state.vault, garden:state.garden, kit: state.kit, gifts: state.gifts, fertilizer: state.fertilizer, skin: state.skin,
      drawnCat: state.drawnCat, journal: state.journal, owned: state.owned, theme: state.theme, soil: state.soil,
      dayLimits: state.dayLimits,
      gold: state.gold,
      paceMul: state.paceMul,
      lang: state.lang,
      plotsUnlocked: state.plotsUnlocked,
      page: state.page,
      bag: state.bag,
      stock: state.stock,
      autoSell: !!state.autoSell,
      fields: state.fields.map(function (f) {
        return {
          cropId: f.cropId,
          g: f.g,
          w: f.w,
          ws: f.ws,
          pendingRipe:!!f.pendingRipe, pollinated:!!f.pollinated, bumper: !!f.bumper, fed: !!f.fed, rare: !!f.rare, stolen: !!f.stolen,
          pest: f.pest,
          t: f.t
        };
      }),
      harvested: state.harvested, rewardLevel: state.rewardLevel,
      tierFloor: state.tierFloor || 1,
      earned: state.earned,
      lastKeys: state.lastKeys,
      lastClicks: state.lastClicks,
      includeClicks: !!state.includeClicks,
      lastCheckin: state.lastCheckin || '',
      lastDate: state.lastDate,
      startedAt: state.startedAt
    };
  }

  var writable = false, writing = false, queued = null;
  var backupKey = SAVE_KEY + 'Backup';

  function saveNotice(text) {
    $('save-status').textContent = text;
    $('save-status').hidden = !text;
  }

  function saveSoon() {
    if (!state.saveTimer) state.saveTimer = setTimeout(persist, 600);
  }

  function persist() {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    if (!writable) return;
    var json = JSON.stringify(serialize());
    if (json.length > SAVE_BUDGET) return saveNotice(tr('存档过大，未保存','Save too large'));
    queued = JSON.parse(json);
    drainWrites();
  }

  // Coalesce while an earlier write is in flight. Never let an older snapshot win.
  async function drainWrites() {
    if (writing) return;
    writing = true;
    while (queued) {
      var payload = queued;
      queued = null;
      try {
        if (await storageApi.set(SAVE_KEY, payload) === false) throw Error();
        saveNotice('');
      } catch (_) {
        saveNotice(tr('保存失败 · 点击重试','Save failed · retry','儲存失敗 · 點擊重試'));
        continue;
      }
      try {
        if (await storageApi.set(backupKey, payload) === false) throw Error();
      } catch (_) {
        saveNotice(tr('已保存，备份失败 · 点击重试','Saved, backup failed · retry'));
      }
    }
    writing = false;
  }

  function validSave(raw) {
    return raw && Number.isFinite(raw.gold) && Array.isArray(raw.fields) &&
      raw.fields.length >= 6 && raw.fields.every(function (f) {
        return f && (!f.cropId || Object.prototype.hasOwnProperty.call(CROP_MAP,f.cropId));
      });
  }

  async function loadState() {
    if (!storageApi) return saveNotice(tr('本次为临时体验，进度不会保存','Temporary session · progress will not be saved'));
    try {
      var raw = await storageApi.get(SAVE_KEY);
      if (!validSave(raw)) {
        var backup = await storageApi.get(backupKey);
        if (validSave(backup)) {
          raw = backup;
          toast(tr('已从备份恢复农场','Restored farm from backup'));
        } else if (raw != null || backup != null) throw Error();
      }
      if (raw) Object.assign(state, normalizeState(raw));
      writable = true;
      // Checkpoint retroactive rewards and their watermark in one snapshot.
      if (raw && state.rewardLevel > (raw.rewardLevel || 1)) persist();
    } catch (_) {
      saveNotice(tr('读档失败，已暂停写入，请重新打开','Load failed · writes paused, reopen the farm'));
      $('app').inert = true;
      throw Error('Storage unavailable');
    }
  }

  function isGrowing(f) {
    if (!f || !f.cropId) return false;
    return f.g < needOf(CROP_MAP[f.cropId]);
  }

  function countGrowing() {
    var n = 0;
    for (var i = 0; i < state.fields.length; i++) {
      if (isGrowing(state.fields[i])) n++;
    }
    return n;
  }

  function countMature() {
    var n = 0;
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (f.cropId && f.g >= needOf(CROP_MAP[f.cropId])) n++;
    }
    return n;
  }

  function remainingKeysAll() {
    var total = 0;
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (!f.cropId || f.pest) continue;
      var need = needOf(CROP_MAP[f.cropId]);
      if (f.g < need) total += need - f.g;
    }
    return Math.ceil(Math.max(0,total-1e-6));
  }

  function dockModes() {
    return [
      ['all',tr('全田成熟键数','Whole farm','全田成熟鍵數')],
      ['first',tr('最低成熟键数','First harvest','最低成熟鍵數')],
      ['crop',tr('最快成熟作物键数','First crop + keys','最快成熟作物鍵數')]
    ];
  }

  // feedFarm divides growth across every healthy crop until the first
  // one fills up. Round only after summing the shares, including both pages.
  function dockEstimate() {
    var next=null, active=0, blocked=0, total=0, full=0;
    state.fields.forEach(function(f){
      if (!isGrowing(f)) return;
      if (f.pest) {blocked++;return;}
      var c=CROP_MAP[f.cropId], need=needOf(c), rem=need-f.g;
      active++;
      total+=rem;
      full+=need;
      if(!next || rem<next.rem) next={crop:c,f:f,need:need,rem:rem};
    });
    if (!next) return {blocked:blocked,active:0};
    var boost=state.kit.boost;
    if(!boost && state.kit.auto.double && state.kit.items.double && !kitUsed('double')) boost=200;
    function keys(amount) {
      var n=Math.max(1,Math.ceil(amount-1e-6));
      return n-Math.min(boost,Math.floor(n/2));
    }
    return {next:next,active:active,blocked:blocked,first:keys(next.rem*active),
      all:keys(total),progress:1-total/full,boost:boost};
  }

  function dockPayload() {
    var d=dockEstimate(), ripe=countMature(), next=d.next, mode=state.dockMode;
    var ready=pack('dockMatureTip',{n:ripe});
    if (!next) {
      if (ripe) return {value:String(ripe), unit:pack('dockMatureUnit'), badge:pack('dockMatureBadge'),
        accent:'amber',tooltip:ready+(d.blocked?' · '+pack('dockPestTip'):''),progress:1};
      return d.blocked ? {value:pack('dockPestValue'),accent:'amber',tooltip:pack('dockPestTip')} :
        {value:pack('dockEmptyValue'),accent:'lime',tooltip:pack('dockEmptyTip')};
    }
    var whole=mode==='all', name=cropName(next.crop), n=whole?d.all:d.first;
    var text=pack(state.includeClicks && !d.boost?'dockInputTip':'dockKeysTip',
      {name:name,n:formatNum(d.first),sum:formatNum(d.all)});
    if(d.blocked) text+=tr(' · 虫害田暂停，未计入',' · Pests paused, excluded',' · 蟲害田暫停，未計入');
    if(d.boost) text+=tr(' · 按键盘输入估算',' · Keyboard estimate',' · 按鍵盤輸入估算');
    return {
      value:(mode==='crop'?name+' ':pack('dockKeysPrefix'))+formatNum(n),
      unit:pack(state.includeClicks && !d.boost?'dockInputUnit':'dockKeysUnit'),
      badge:ripe?ripe+' '+pack('dockMatureBadge'):whole?tr('全田','All'):tr('最快','First'),
      accent:ripe?'amber':'lime',
      tooltip:(ripe?ready+' · ':'')+text,
      progress:clamp(whole?d.progress:next.f.g/next.need,0,1)
    };
  }

  function dockSettings() {
    var payload=dockPayload();
    var html='<div class="setting-block" id="dock-settings"><div class="setting-title">'+
      tr('🌾 铭牌提醒格式','🌾 Dock display','🌾 銘牌提醒格式')+'</div><div class="setting-actions">';
    dockModes().forEach(function(row){
      var selected=state.dockMode===row[0];
      html+='<button class="tier-tab'+(selected?' is-active':'')+'" data-dock-mode="'+row[0]+'" aria-pressed="'+selected+'">'+row[1]+'</button>';
    });
    html+='</div><div class="dock-sample">'+escapeHtml([payload.badge,payload.value,payload.unit].filter(Boolean).join(' · '))+'</div>'+
      '<div class="setting-desc">'+tr('全田显示全部健康作物成熟所需输入。最低显示首次收获所需输入，最快还会标出作物名。均按两页平分计算，虫害田暂停，双倍卡按键盘估算。','All counts every growing crop. First shows inputs until the first harvest. First crop adds its name. Both pages share input. Pests pause growth. Boosts assume typing.','全田顯示全部健康作物成熟所需輸入。最低顯示首次收穫所需輸入，最快還會標出作物名。均按兩頁平分計算，蟲害田暫停，雙倍卡按鍵盤估算。')+'</div>';
    html+='</div><div class="setting-block" id="background-guide"><div class="setting-title">💡 '+
      backgroundTitle()+'</div><div class="setting-desc">'+backgroundHelp()+'</div>';
    return html+'</div>';
  }

  function backgroundTitle(){
    return tr('后台运行与成熟提醒','Background and harvest alerts','背景執行與成熟提醒');
  }
  function backgroundHelp(){
    return tr('想让小猫及时提醒你收菜吗？点「－」最小化，动画暂停，作物继续生长，成熟时会提醒你。点「×」关闭后，铭牌保留最后进度，提醒暂停。重开会补算当日输入，已成熟的作物会一起提醒。鼠标点击按成长开关计入。',
      'Use − to minimize. Animations pause while growth and alerts continue. Closing with × freezes the last count and stops alerts. Reopen to count today’s missed inputs and receive a combined harvest alert. Clicks count when enabled.',
      '想讓小貓及時提醒你收菜嗎？點「－」最小化，動畫暫停，作物繼續生長，成熟時會提醒你。點「×」關閉後，銘牌保留最後進度，提醒暫停。重開會補算當日輸入，已成熟的作物會一起提醒。滑鼠點擊依成長開關計入。')+
      (window.KuroSkill && window.KuroSkill.dock && window.KuroSkill.dock.supportsLiveRate ?
        tr('停止同步约 20 秒后会标注暂停更新。',' After about 20 seconds without sync the dock shows Paused.','停止同步約 20 秒後會標示暫停更新。') :
        tr('旧版客户端可能只保留数值。',' Older clients may only retain the count.','舊版用戶端可能只保留數值。'));
  }

  var leavingFarm=false, lastDockWrite=0;
  function pausedDock(payload){
    return Object.assign({},payload,{
      badge:tr('暂停更新','Paused','暫停更新'),
      tooltip:tr('暂停更新，打开农场补算当日输入','Paused. Open farm to sync today','暫停更新，開啟農場補算當日輸入')+' · '+payload.tooltip
    });
  }
  // A zero rate freezes the count. Only the host changes the badge on expiry.
  // This also works if destroying the webview drops our final pagehide message.
  function armDockPause(payload,now){
    var parts=/^(.*?)([0-9][0-9,]*)$/.exec(payload.value);
    if(!parts) return;
    var prefix=parts[1].trim(), count=Number(parts[2].replace(/,/g,''));
    if(prefix.length>6){
      if(!countMature()) payload.badge=prefix.slice(0,12);
      prefix='';
    }
    payload.onFinishNext=pausedDock(payload);
    payload.onFinish='keep';
    payload.liveRate={baseValue:count,ratePerSec:0,decimals:0,prefix:prefix,
      startedAt:now,endAt:now+20000,progressBase:payload.progress};
  }

  function syncHostDock() {
    if (!hostBridgeReady || leavingFarm) return;
    var ks=window.KuroSkill;
    if(!ks || !ks.dock || typeof ks.dock.set!=='function') return;
    var payload=dockPayload();
    if(!ks.dock.supportsProgress) delete payload.progress;
    var sig = [
      payload.value,
      payload.unit || '',
      payload.badge || '',
      payload.accent || '',
      payload.tooltip || '',
      typeof payload.progress === 'number' ? payload.progress.toFixed(3) : '',
      LOCALE
    ].join('|');
    var now=Date.now(), lease=ks.dock.supportsLiveRate && /[0-9]$/.test(payload.value);
    if (sig === hostDockSig && (!lease || now-lastDockWrite<7000)) return;
    if(lease) armDockPause(payload,now);
    lastDockWrite=now;
    hostDockSig = sig;
    try {
      var res = ks.dock.set(payload);
      Promise.resolve(res).then(function(reply){
        if ((reply===false || (reply && reply.ok===false)) && hostDockSig===sig) hostDockSig='';
      },function(){if(hostDockSig===sig) hostDockSig='';});
    } catch (e) {
      hostDockSig = '';
    }
  }

  // Batch close finishes. Keep the marker on the crop itself so a harvest,
  // replant or reset cannot leave a stale pending notice on the same tile.
  var matureTimer=null, bubbleVisibleUntil=0;
  function pendingMature() {
    return state.fields.filter(function(f){
      return f.pendingRipe && f.cropId && !isGrowing(f);
    });
  }

  function queueMature(delay) {
    if(!hostBridgeReady || matureTimer!==null || !pendingMature().length) return;
    matureTimer=setTimeout(flushMature,Math.max(delay,lastMatureBubbleAt+900-Date.now()));
  }

  function flushMature() {
    matureTimer=null;
    var batch=pendingMature(), ks=window.KuroSkill;
    if(!batch.length) return;
    var api=ks && ks.bubble;
    var crop=CROP_MAP[batch[0].cropId], n=batch.length;
    var plots=batch.map(function(f){return state.fields.indexOf(f)+1;}).join(', ');
    var payload={
      title:n>1?pack('matureBubbleMultiTitle',{n:n}):pack('matureBubbleTitle',{name:cropName(crop)}),
      sub:tr('地块 ','Plots ','地塊 ')+plots+' · '+pack('matureBubbleSub'),
      icon:n>1?'🌾':crop.emoji, accent:'amber', ttlMs:12000
    };
    lastMatureBubbleAt=Date.now();
    batch.forEach(function(f){f.pendingRipe=false;});
    function failed(){
      batch.forEach(function(f){
        if(!f.ripeRetried){f.ripeRetried=true;f.pendingRipe=true;}
      });
      saveSoon();
      queueMature(1500);
    }
    if(!api || typeof api.show!=='function') {saveSoon();return;}
    try {
      Promise.resolve(api.show(payload)).then(function(res){
        if(res===false || (res && res.ok===false)) return failed();
        bubbleVisibleUntil=Date.now()+payload.ttlMs;
        clearHarvestedBubble();
        saveSoon();
      },failed);
    } catch(e){failed();}
  }

  function clearHarvestedBubble() {
    if(!bubbleVisibleUntil || countMature()) return;
    var api=window.KuroSkill && window.KuroSkill.bubble;
    if(Date.now()<bubbleVisibleUntil && api && typeof api.dismiss==='function') {
      try { Promise.resolve(api.dismiss()).catch(function(){}); } catch(e){}
    }
    bubbleVisibleUntil=0;
  }

  function notifyHostMature(fields) {
    if(!fields.length) return;
    toast(fields.length>1 ? pack('matureBubbleMultiTitle',{n:fields.length}) :
      pack('matureTip',{name:cropName(CROP_MAP[fields[0].cropId])}));
    catSay(pack('catTalk')[2] || '');
    fields.forEach(function(f){f.pendingRipe=true;});
    if(document.hidden && hostBridgeReady && !matureTimer) flushMature();
    else queueMature(350);
  }

  /* 每次键入平分给所有生长中的田：每块各得 1/块数；
   * 需要键数更多的作物会更晚熟；某块先熟后，后续键入继续平分给剩下的田。 */
  function feedFarm(delta) {
    if (!delta || delta <= 0) return false;
    var active = [];
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (!f.cropId || f.pest) continue;
      var crop = CROP_MAP[f.cropId];
      var need = needOf(crop);
      if (f.g >= need) continue;
      active.push({ f: f, need: need });
    }
    if (!active.length) return false;

    var newlyRipe = [];
    var remaining = delta;
    var EPS = 1e-6;
    while (remaining > EPS && active.length) {
      var minCap = Infinity;
      for (var a = 0; a < active.length; a++) {
        var cap = active[a].need - active[a].f.g;
        if (cap < minCap) minCap = cap;
      }
      if (!isFinite(minCap) || minCap <= EPS) {
        var cleaned = [];
        for (var c = 0; c < active.length; c++) {
          if (active[c].f.g >= active[c].need - EPS) {
            active[c].f.g = active[c].need;
            newlyRipe.push(active[c].f);
          } else {
            cleaned.push(active[c]);
          }
        }
        active = cleaned;
        continue;
      }
      var n = active.length;
      var per = remaining / n;
      var add = Math.min(per, minCap);
      for (var b = 0; b < active.length; b++) {
        active[b].f.g = Math.min(active[b].need, active[b].f.g + add);
      }
      remaining -= add * n;
      var still = [];
      for (var d = 0; d < active.length; d++) {
        if (active[d].f.g >= active[d].need - EPS) {
          active[d].f.g = active[d].need;
          newlyRipe.push(active[d].f);
        } else {
          still.push(active[d]);
        }
      }
      active = still;
      if (per <= minCap) remaining = 0;
    }

    if (newlyRipe.length) {
      notifyHostMature(newlyRipe);
    }
    return true;
  }

  function maybeSpawnPest() {
    var hasPest = false;
    for (var i = 0; i < state.fields.length; i++) {
      if (state.fields[i].pest) hasPest = true;
    }
    if (hasPest) return;
    if (Math.random() > 0.006) return;
    var candidates = [];
    for (var j = 0; j < state.fields.length; j++) {
      var f = state.fields[j];
      if (!f.cropId || f.pest) continue;
      var need = needOf(CROP_MAP[f.cropId]);
      if (state.soil & (1 << j)) continue;
      if (f.g < need * 0.08 || f.g >= need) continue;
      candidates.push(f);
    }
    if (!candidates.length) return;
    var pick = candidates[Math.floor(Math.random() * candidates.length)];
    pick.pest = true;
    if(!autoLadybugs()) toast(pack('pestSpawn'));
    saveSoon();
  }

  /* 把宿主给的今日总数换算成增量；键盘始终计入，鼠标点击由开关决定 */
  function applyDay(day) {
    if (!day) return false;
    var keys = Math.max(0, Math.floor(Number(day.totalKeys) || 0));
    var clicks = Math.max(0, Math.floor(Number(day.totalClicks) || 0));
    if (!Number.isSafeInteger(keys) || !Number.isSafeInteger(clicks)) return false;
    var today = typeof day.date === 'string' && day.date ? day.date : todayIso();

    /* 首次使用只记录基准，不把「安装前」的历史键入 / 点击一次性灌进田里 */
    if (!state.lastDate) {
      state.todayClicks=clicks;
      state.todayKeys=keys+(state.includeClicks?clicks:0);
      state.lastDate = today;
      state.lastKeys = keys;
      state.lastClicks = clicks;
      saveSoon();
      return false;
    }

    if (today < state.lastDate) return false;
    if (state.lastDate !== today) {
      state.lastDate = today;
      state.lastKeys = 0;
      state.lastClicks = 0;
    }
    // Late polling responses must not credit the same inputs a second time.
    keys = Math.max(keys, state.lastKeys);
    clicks = Math.max(clicks, state.lastClicks);

    state.todayClicks = clicks;
    state.todayKeys = keys + (state.includeClicks ? clicks : 0);
    var deltaKeys = keys - state.lastKeys;
    var deltaClicks = clicks - state.lastClicks;
    state.lastKeys = keys;
    state.lastClicks = clicks;

    var delta = deltaKeys + (state.includeClicks ? deltaClicks : 0);
    if (delta <= 0) return false;

    // Only paired keyboard growth consumes charges. Preserve unused boosts across idle periods.
    // Attribute growth to keyboard first. Only real leftover keys are bankable.
    var need = remainingKeysAll();
    if (state.kit.auto.double && deltaKeys>0 && need>=2 && !state.kit.boost) consumeHelper('double');
    var extra = Math.min(deltaKeys,state.kit.boost,Math.floor(need/2));
    var grew = feedFarm(delta + extra);
    if (grew) state.kit.boost -= extra;
    if (grew) maybeSpawnPest();
    var stored=storeOverflow(deltaKeys-Math.max(0,need-extra));
    saveSoon();
    return grew || stored>0;
  }

  var lastTickAt=0, pollSequence=0;
  function receiveActivity(day) {
    if(!day || !Number.isFinite(Number(day.totalKeys))) return;
    var oldDate=state.lastDate;
    var changed=applyDay(day);
    if(document.hidden) {
      syncHostDock();
      if(changed || oldDate!==state.lastDate) persist();
    } else if(changed || oldDate!==state.lastDate) render();
    else renderHud();
  }

  // Poll only when the host hasn't pushed a recent daily counter. Never
  // block activity-tick on pet snapshots, social APIs or a stuck poll.
  function refreshDay(force) {
    var ks=window.KuroSkill;
    if(!ks || !ks.activity || typeof ks.activity.getDay!=='function') {
      syncHostDock();
      return;
    }
    if(!force && Date.now()-lastTickAt<POLL_MS) return;
    if(!force && state.busy) return;
    var seq=++pollSequence, date=todayIso();
    state.busy=true;
    var timeout=setTimeout(function(){ if(seq===pollSequence) state.busy=false; },5000);
    Promise.resolve().then(function(){return ks.activity.getDay(date);}).then(function(day){
      if(seq!==pollSequence || !day || date!==todayIso()) return;
      receiveActivity(day);
    }).catch(function(){syncHostDock();}).finally(function(){
      clearTimeout(timeout);
      if(seq===pollSequence) state.busy=false;
    });
  }

  function startActivitySync() {
    var ks=window.KuroSkill;
    if(ks && typeof ks.on==='function') {
      ks.on('activity-tick',function(day){
        if(!day || day.totalKeys==null) { refreshDay(); return; }
        lastTickAt=Date.now();
        receiveActivity(day);
      });
    }
    refreshDay(true);
    setInterval(function(){
      if(leavingFarm) return;
      if(Date.now()-lastDockWrite>=7000) syncHostDock();
      refreshDay();
    },POLL_MS);
    function pauseArt(){
      document.documentElement.classList.toggle('farm-hidden',document.hidden);
    }
    pauseArt();
    document.addEventListener('visibilitychange',pauseArt);
    window.addEventListener('focus',function(){hostDockSig='';syncHostDock();refreshDay(true);});
    document.addEventListener('visibilitychange',function(){
      hostDockSig='';
      if(!document.hidden){render();refreshDay(true);}
      else {
        if(matureTimer!==null){clearTimeout(matureTimer);flushMature();}
        syncHostDock();
        persist();
      }
    });
    window.addEventListener('pagehide',function(){
      leavingFarm=true;
      persist();
      if(!ks || !ks.dock || typeof ks.dock.set!=='function') return;
      var snapshot=pausedDock(dockPayload());
      if(!ks.dock.supportsProgress) delete snapshot.progress;
      try {Promise.resolve(ks.dock.set(snapshot)).catch(function(){});} catch(_){}
    });
    window.addEventListener('pageshow',function(){
      if(!leavingFarm) return;
      leavingFarm=false;hostDockSig='';pauseArt();render();refreshDay(true);
    });
  }

  /* ----------------------------------------------------------
   * 5. 农事操作
   * -------------------------------------------------------- */

  function tierUnlocked(tier) {
    return tier.id <= (state.tierFloor || 1) || state.harvested >= tier.unlock;
  }

  function syncTierFloor() {
    for (var i = 1; i < TIERS.length; i++) {
      if (state.harvested >= TIERS[i].unlock) {
        state.tierFloor = Math.max(state.tierFloor || 1, i + 1);
      }
    }
  }

  function tierOf(crop) {
    return TIERS[crop.tier - 1];
  }

  function bagCount() {
    var n = 0;
    Object.keys(state.bag).forEach(function (k) {
      n += state.bag[k] || 0;
    });
    return n;
  }

  function stockCount() {
    var n = 0;
    Object.keys(state.stock).forEach(function (k) {
      n += state.stock[k] || 0;
    });
    return n;
  }

  function stockValue() {
    var n = 0, date = todayIso();
    Object.keys(state.stock).forEach(function (k) {
      var crop = CROP_MAP[k];
      if (crop) n += salePrice(crop,date) * (state.stock[k] || 0);
    });
    return n;
  }

  function addStock(cropId, n) {
    if (!CROP_MAP[cropId]) return;
    state.stock[cropId] = (state.stock[cropId] || 0) + (n || 1);
  }

  function sellStock(cropId) {
    var crop = CROP_MAP[cropId];
    var n = state.stock[cropId] || 0;
    if (!crop || n <= 0) return 0;
    var value = salePrice(crop);
    state.stock[cropId] = n - 1;
    if (state.stock[cropId] <= 0) delete state.stock[cropId];
    state.gold += value;
    state.earned += value;
    toast(pack('soldToast', { name: cropName(crop), n: 1, gold: value }));
    persist();
    render();
    return value;
  }

  function sellAllStock() {
    var total = 0, date = todayIso();
    var count = 0;
    Object.keys(state.stock).forEach(function (id) {
      var crop = CROP_MAP[id];
      var n = state.stock[id] || 0;
      if (!crop || n <= 0) return;
      total += salePrice(crop,date) * n;
      count += n;
      delete state.stock[id];
    });
    if (!count) {
      toast(pack('stockEmpty'));
      return;
    }
    state.gold += total;
    state.earned += total;
    toast(pack('soldAllToast', { n: total }));
    persist();
    render();
  }

  function setSellMode(auto) {
    auto = !!auto;
    if (state.autoSell === auto) return;
    state.autoSell = auto;
    toast(pack(auto ? 'autoSellOn' : 'autoSellOff'));
    persist();
    render();
  }

  function buySeed(cropId) {
    var crop = CROP_MAP[cropId];
    if (!crop) return;
    var reason = seedHint(crop);
    if (reason) return toast(reason);
    if (crop.level) gardenToday().bought++;
    state.gold -= crop.seed;
    state.bag[cropId] = (state.bag[cropId] || 0) + 1;
    toast(pack('bought', { name: cropName(crop) }));
    persist();
    render();
  }

  function plantSeed(index, cropId) {
    var crop = CROP_MAP[cropId];
    var f = state.fields[index];
    if (!crop || !f || f.cropId || index>=state.plotsUnlocked || !availableSeed(crop)) return;
    if (!state.bag[cropId] || state.bag[cropId] <= 0) return;
    state.bag[cropId] -= 1;
    if (state.bag[cropId] <= 0) delete state.bag[cropId];
    state.fields[index] = { cropId: cropId, g: 0, w: 0, ws: 0, stolen: false, pest: false, t: Date.now() };
    closeSheet();
    toast(pack('planted', { name: cropName(crop) }));
    catSay(pack('catTalk')[1] || '');
    onPlant(state.fields[index]);
    persist();
    render();
  }

  function spawnWaterFx(index) {
    var layer = $('fly-layer');
    var app = $('app');
    var plot = document.querySelector('.plot[data-index="' + index + '"]');
    if (!layer || !app || !plot) return;
    var pr = plot.getBoundingClientRect();
    var ar = app.getBoundingClientRect();
    var wrap = document.createElement('div');
    wrap.className = 'fx-water';
    wrap.style.left = Math.round(pr.left - ar.left + pr.width / 2) + 'px';
    wrap.style.top = Math.round(pr.top - ar.top + 16) + 'px';
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += '<i class="fx-drop" style="--dx:' + ((i - 2) * 13) + 'px;animation-delay:' + (i * 0.055).toFixed(2) + 's"></i>';
    }
    html += '<i class="fx-ring" style="animation-delay:.12s"></i>' +
      '<i class="fx-ring fx-ring-b" style="animation-delay:.27s"></i>';
    wrap.innerHTML = html;
    layer.appendChild(wrap);
    setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }, 1050);
  }

  function spawnPestFx(index) {
    var layer = $('fly-layer');
    var app = $('app');
    var plot = document.querySelector('.plot[data-index="' + index + '"]');
    if (!layer || !app || !plot) return;
    var btn = plot.querySelector('.pest-btn');
    var r = btn ? btn.getBoundingClientRect() : plot.getBoundingClientRect();
    var ar = app.getBoundingClientRect();
    var el = document.createElement('span');
    el.className = 'fx-bug';
    el.textContent = '🐛';
    el.style.left = Math.round(r.left - ar.left + r.width / 2 - 13) + 'px';
    el.style.top = Math.round(r.top - ar.top - 8) + 'px';
    layer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1150);
  }

  function waterField(index) {
    var f = state.fields[index];
    if (!f || !f.cropId) return;
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.g >= need) {
      toast(pack('matureTip', { name: cropName(crop) }));
      return;
    }
    if (f.pest) {
      toast(pack('pestFirst'));
      return;
    }
    if (f.w >= WATER_LIMIT) {
      toast(pack('waterFull'));
      return;
    }
    var stage = stageOf(clamp(f.g / need, 0, 0.999999));
    var bit = 1 << stage;
    if (f.ws & bit) {
      toast(pack('waterStageDone'));
      return;
    }
    /* 浇水免费：每次 +9%，每个生长阶段只能浇 1 次，每茬最多 3 次 */
    advanceQuest(2,crop);
    f.w += 1;
    f.ws = (f.ws || 0) | bit;
    f.g = Math.min(need, f.g + need * WATER_RATIO);
    spawnWaterFx(index);
    if (f.g >= need) {
      notifyHostMature([f]);
    } else {
      toast(pack('waterDone', { name: cropName(crop) }));
    }
    persist();
    render();
  }

  function catchPest(index) {
    var f = state.fields[index];
    if (!f || !f.pest) return;
    spawnPestFx(index);
    f.pest = false;
    toast(pack('pestCaught'));
    persist();
    render();
  }

  function harvest(index, fromBatch) {
    var f = state.fields[index];
    if (!f || !f.cropId) return 0;
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.g < need) {
      toast(pack(state.includeClicks ? 'growingTipInput' : 'growingTip', { n: formatNum(Math.ceil(need - f.g)) }));
      return 0;
    }
    crossAtHarvest(index);
    var portions = f.bumper ? 2 : 1;
    var value = salePrice(crop) * portions;
    var previousLevel = state.rewardLevel;
    state.harvested += 1;
    claimLevels(state);
    var completed = onPicked(crop, f);
    digGift(crop);
    syncTierFloor();
    state.fields[index] = emptyField();
    clearHarvestedBubble();

    if (state.autoSell) {
      state.gold += value;
      state.earned += value;
      if (!fromBatch) {
        var el = document.querySelector('.plot[data-index="' + index + '"]');
        if (el) {
          var appEl = $('app');
          var ar = appEl ? appEl.getBoundingClientRect() : null;
          var r = el.getBoundingClientRect();
          if (ar) flyCoins(r.left - ar.left + r.width / 2 - 18, r.top - ar.top + 10, value);
        }
        toast(pack('harvestedToast', { name: cropName(crop), lb: crop.lb * portions, n: value }) + levelNotice(previousLevel));
        if (!completed) catSay(pack('catTalk')[4] || '');
      }
      persist();
      return value;
    }

    addStock(crop.id, portions);
    if (!fromBatch) {
      toast(pack('storedToast', { name: cropName(crop), lb: crop.lb * portions }) + levelNotice(previousLevel));
      if (!completed) catSay(tr('收好啦，去仓库看看吧！','Stored in the barn!','收好啦，去倉庫看看吧！'));
    }
    persist();
    return 0;
  }

  function harvestAll() {
    var previousLevel = state.rewardLevel;
    var total = 0;
    var count = 0;
    for (var i = 0; i < state.fields.length; i++) {
      if (!state.fields[i].cropId) continue;
      var crop = CROP_MAP[state.fields[i].cropId];
      if (state.fields[i].g >= needOf(crop)) {
        count += state.fields[i].bumper ? 2 : 1;
        total += harvest(i, true);
      }
    }
    if (!count) return;
    toast((state.autoSell
      ? pack('harvestedAll', { n: total })
      : pack('harvestedAllStock', { n: count })) + levelNotice(previousLevel));
    render();
  }

  /* 用金币解锁下一块地：必须按顺序，第 4 块起收费 */
  function unlockPlot(index) {
    if (index !== state.plotsUnlocked) {
      toast(pack('unlockOrder', { n: state.plotsUnlocked + 1 }));
      return;
    }
    var cost = PLOT_COSTS[index] || 0;
    if (state.gold < cost) {
      toast(pack('unlockNeedGold', { n: formatNum(cost - state.gold) }));
      return;
    }
    state.gold -= cost;
    state.plotsUnlocked = Math.min(FIELD_COUNT, index + 1);
    /* 解锁的是下一页第一块时自动翻页，省得再点一次 */
    var nextPage = Math.floor(index / PAGE_SIZE);
    if (nextPage !== state.page) state.page = nextPage;
    toast(pack('unlockDone', { n: index + 1 }));
    catSay(pack('catTalk')[1] || '');
    persist();
    render();
  }

  /* 滑块换档：按「当前进度百分比」等比换算已投入键数。
   * 50% 的番茄拖到任何倍率都还是 50%，既不会被瞬间催熟，也不会倒退。 */
  function scaleFieldProgress(nextMul) {
    var prev = state.paceMul || 1;
    if (nextMul === prev) return;

    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (!f.cropId) continue;
      var crop = CROP_MAP[f.cropId];
      var progress = Math.min(1, f.g / needOf(crop));
      f.g = progress * Math.max(60, Math.round(crop.need * nextMul));
    }
    state.paceMul = nextMul;
  }

  /* 拖动中：只刷新数值与田地，不重建设置面板（否则滑块会丢焦点） */
  function setPacePreview(mul) {
    var next = clamp(Math.round(mul / PACE_STEP) * PACE_STEP, PACE_MIN, PACE_MAX);
    next = Math.round(next * 100) / 100;
    if (next === state.paceMul) return;
    scaleFieldProgress(next);
    var now = $('pace-value');
    if (now) now.textContent = next.toFixed(2) + '×';
    var sliderVal = $('pace-now');
    if (sliderVal) sliderVal.textContent = next.toFixed(2) + '×';
    renderFields();
    renderHud();
  }

  /* 松手后：落盘并整体刷新（含动态生成的设置面板） */
  function commitPace(mul) {
    setPacePreview(mul);
    persist();
    render();
  }

  /* 语言切换：宿主给的是系统语言，若与客户端界面不一致，用户可在这里强制指定 */
  function setLang(lang) {
    var allowed = { 'auto': 1, 'zh-CN': 1, 'zh-TW': 1, 'en-US': 1 };
    if (!allowed[lang] || state.lang === lang) return;
    state.lang = lang;
    LOCALE = pickLocale(HOST_LOCALE);
    IS_EN = LOCALE === 'en-US';
    applyLocale();
    render();
    persist();
    toast(pack('language') + ' · ' +
      pack(lang === 'auto' ? 'langAuto' : lang === 'zh-CN' ? 'langZh' : lang === 'zh-TW' ? 'langZhTw' : 'langEn'));
  }

  function setIncludeClicks(on) {
    var next = !!on;
    if (state.includeClicks === next) return;
    state.includeClicks = next;
    if (next) state.lastClicks = Math.max(state.lastClicks || 0, state.todayClicks || 0);
    state.todayKeys = (state.lastKeys || 0) + (next ? (state.lastClicks || 0) : 0);
    persist();
    applyLocale();
    render();
    toast(pack(next ? 'clickGrowthOnToast' : 'clickGrowthOffToast'));
  }

  function isCheckedInToday() {
    return state.lastCheckin === todayIso();
  }

  function syncCheckinUi() {
    var btn = $('btn-checkin');
    if (!btn) return;
    var done = isCheckedInToday();
    btn.classList.toggle('is-done', done);
    var badge = $('checkin-badge');
    if (badge) badge.textContent = pack(done ? 'checkinBadgeDone' : 'checkinReady');
    btn.setAttribute('title', pack(done ? 'checkinDoneTip' : 'checkinReadyTip'));
    btn.setAttribute('aria-label', pack('checkin'));
  }

  function claimDailyCheckin() {
    var today = todayIso();
    if (state.lastCheckin === today) {
      toast(pack('checkinDone'));
      syncCheckinUi();
      return 0;
    }
    var reward = 2 + Math.floor(Math.random() * 4);
    state.lastCheckin = today;
    state.gold += reward;
    state.earned += reward;
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    persist();
    render();
    syncCheckinUi();
    toast(pack('checkinGain', { n: reward }));
    return reward;
  }

  function resetFarm() {
    var now = Date.now();
    if (now - state.resetArm > 3200) {
      state.resetArm = now;
      toast(pack('resetConfirm'));
      return;
    }
    state.resetArm = 0;
    var keepKeys = state.lastKeys;
    var keepClicks = state.lastClicks;
    var keepTodayClicks = state.todayClicks;
    var keepIncludeClicks = state.includeClicks;
    var keepCheckin = state.lastCheckin;
    var keepDate = state.lastDate;
    var keepPetName = state.petName;
    var keepPetBreed = state.petBreed;
    var keepDrawn = state.drawnCat;
    var keepPetImg = state.petImg;
    var keepGifts = state.gifts;
    var garden = gardenToday();
    var keepUsed = state.kit.used;
    var keepLimits = daily();
    clearTimeout(state.saveTimer);
    var patrol = state.catTimer;
    state = freshState();
    clearHarvestedBubble();
    state.catTimer = patrol;
    state.gifts = keepGifts;
    state.garden.day=garden.day; state.garden.bought=garden.bought; state.garden.bred=garden.bred;
    state.kit.used = keepUsed;
    state.dayLimits = keepLimits;
    state.lastKeys = keepKeys;
    state.lastClicks = keepClicks;
    state.lastDate = keepDate;
    state.todayClicks = keepTodayClicks;
    state.includeClicks = keepIncludeClicks;
    state.lastCheckin = keepCheckin;
    state.todayKeys = keepKeys + (keepIncludeClicks ? keepClicks : 0);
    state.petName = keepPetName;
    state.petBreed = keepPetBreed;
    state.drawnCat = keepDrawn;
    state.petImg = keepPetImg;
    state.sheet = '';
    state.plantIndex = -1;
    state.bagTab = 'seeds';
    state.resetArm = 0;
    state.busy = false;
    persist();
    closeSheet();
    render();
    toast(pack('resetDone'));
  }

  /* ----------------------------------------------------------
   * 6. 渲染
   * -------------------------------------------------------- */

  function levelOf(s) {
    return clamp(1 + Math.floor((s || state).harvested / 5), 1, 99);
  }

  function levelGifts(lv) {
    var seed = ['tudou', 'xiaomai', 'yumi', 'hongshu'][(lv - 2) % 4];
    var gifts = [{ id: seed, count: 1 }];
    if (lv % 5 === 0) gifts.push({ id: 'double', count: 1 });
    if (lv % 20 === 0 || lv === 99) gifts.push({ id: 'yield', count: 6 });
    return gifts;
  }

  function claimLevels(s) {
    var target = levelOf(s);
    while (s.rewardLevel < target) {
      levelGifts(++s.rewardLevel).forEach(function (gift) {
        var seed = CROP_MAP[gift.id];
        var store = seed ? s.bag : s.kit.items;
        var owned = store[gift.id] || 0;
        var added = Math.min(gift.count, (seed ? 9998 : ITEM_LIMIT) - owned);
        store[gift.id] = owned + added;
        s.gold += gift.count - added;
      });
    }
  }

  function levelGiftText(lv) {
    return levelGifts(lv).map(function (gift) {
      var name = gift.id === 'double' ? tr('双倍键数卡', 'Double keys', '雙倍鍵數卡') :
        gift.id === 'yield' ? tr('增产肥', 'Yield fertilizer', '增產肥') :
        cropName(CROP_MAP[gift.id]) + tr('种子', ' seed', '種子');
      return name + ' ×' + gift.count;
    }).join(' · ');
  }

  function levelNotice(previous) {
    if (state.rewardLevel <= previous) return '';
    return ' · 🎁 Lv.' + state.rewardLevel + ' ' + tr('奖励已发到背包', 'Rewards added', '獎勵已發到背包');
  }

  function levelJournal() {
    var lv = state.rewardLevel;
    var next = lv < 99 ? tr('再收 ', 'Harvest ', '再收 ') + (5 - state.harvested % 5) +
      tr(' 茬升至 ', ' more for ', ' 茬升至 ') + 'Lv.' + (lv + 1) + ' · ' + levelGiftText(lv + 1) :
      tr('已达最高等级', 'Max level reached', '已達最高等級');
    return '<b>🎁 ' + tr('升级奖励', 'Level rewards', '升級獎勵') + '</b><p>' +
      (lv > 1 ? tr('已发至 ', 'Awarded through ', '已發至 ') + 'Lv.' + lv + ' · ' + levelGiftText(lv) + '<br>' : '') +
      next + '<br>' +
      tr('每级送种子，逢 5 级加送双倍键数卡，逢 20 级和满级加送 6 份增产肥。超出背包上限的每份折 1 G。',
         'Seeds every level, Double keys every 5 levels and 6 Yield fertilizer every 20 levels and at Lv.99. Overflow pays 1 G per unit.',
         '每級送種子，逢 5 級加送雙倍鍵數卡，逢 20 級和滿級加送 6 份增產肥。超出背包上限的每份折 1 G。') + '</p>';
  }

  function plotStatus(f) {
    if (!f.cropId) return '';
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.pest) return 'pest';
    if (f.g >= need) return 'mature';
    return 'growing';
  }

  function lockedPlotHtml(i) {
    var cost = PLOT_COSTS[i] || 0;
    var isNext = i === state.plotsUnlocked;
    var affordable = state.gold >= cost;
    var html = '<div class="plot is-locked" data-lock="' + i + '">';
    html += '<div class="plot-head"><span class="plot-no">' + pack('plotNo', { n: i + 1 }) + '</span>';
    html += '<span class="plot-badge badge-locked">' + pack('lockedPlot') + '</span></div>';
    html += '<div class="plot-locked"><span class="lock-icon" aria-hidden="true">🔒</span>';
    if (isNext) {
      html += '<button type="button" class="unlock-btn' + (affordable ? '' : ' is-disabled') + '" data-unlock="' + i + '">' +
        pack('unlock') + ' ' + formatNum(cost) + ' G</button>';
    } else {
      html += '<span class="unlock-hint">' + pack('unlockOrder', { n: state.plotsUnlocked + 1 }) + '</span>';
    }
    html += '</div></div>';
    return html;
  }

  function renderPageTabs() {
    var box = $('page-tabs');
    if (!box) return;
    var pages = Math.ceil(FIELD_COUNT / PAGE_SIZE);
    var html = '';
    for (var p = 0; p < pages; p++) {
      var firstIndex = p * PAGE_SIZE;
      var reachable = p === 0 || state.plotsUnlocked >= firstIndex;
      html += '<button type="button" class="page-tab' + (state.page === p ? ' is-active' : '') +
        (reachable ? '' : ' is-locked') +
        '" data-page="' + p + '" title="' + pack('pageLabel', { n: p + 1 }) + '">' +
        (reachable ? '' : '🔒 ') + pack('pageLabel', { n: p + 1 }) + '</button>';
    }
    box.innerHTML = html;
  }

  function renderFields() {
    syncHeld();
    var grid = $('field-grid');
    if (!grid) return;
    renderPageTabs();
    var html = '';
    var start = state.page * PAGE_SIZE;
    var end = Math.min(start + PAGE_SIZE, FIELD_COUNT);
    for (var i = start; i < end; i++) {
      if (i >= state.plotsUnlocked) {
        html += lockedPlotHtml(i);
        continue;
      }
      var f = state.fields[i] || emptyField();
      var status = plotStatus(f);
      var cls = 'plot';
      var crop = f.cropId ? CROP_MAP[f.cropId] : null;
      if (!crop) cls += ' is-empty';
      if (status === 'growing') cls += ' is-growing';
      if (status === 'mature') cls += ' is-mature';
      if (status === 'pest') cls += ' is-pest';

      html += '<div class="' + cls + '" data-index="' + i + '" role="button" tabindex="0">';
      html += '<div class="plot-head"><span class="plot-no">' + pack('plotNo', { n: i + 1 }) + '</span>';
      if (crop) {
        var badge = pack('statusSprout');
        if (status === 'mature') badge = pack('statusMature');
        else if (status === 'pest') badge = pack('statusPest');
        else if (f.g > needOf(crop) * 0.35) badge = pack('statusGrowing');
        if (status==='mature' && breedingPair(i)) badge='🧬 '+badge;
        html += '<span class="plot-badge">' + (f.rare ? '✨' : '') + (f.bumper ? '×2 ' : f.fed ? '🌿' : '') + badge + '</span>';
      } else {
        html += '<span class="plot-badge badge-empty">' + pack('empty') + '</span>';
      }
      html += '</div>';

      if (!crop) {
        html += '<div class="plot-empty"><span class="plot-plus">＋</span><small>' + pack('emptyHint') + '</small></div>';
      } else {
        var need = needOf(crop);
        var pct = clamp(Math.floor((f.g / need) * 100), 0, 100);
        html += '<div class="plot-body">';
        html += '<div class="plot-crop">' + cropIconHtml(crop, f.g / need, status === 'mature') + '</div>';
        html += '<div class="plot-info">';
        html += '<div class="plot-name">' + cropName(crop) + '<small>' + (f.bumper ? 2 : 1) * crop.lb + (LOCALE.indexOf('zh') === 0 ? ' 斤' : ' lb') + '</small>' +
          (status === 'mature' ? '' : '<span class="plot-pct">' + pct + '%</span>') + '</div>';
        html += '<span class="plot-bar"><i style="width:' + pct + '%"></i></span>';
        html += '<div class="plot-meta">';
        if (status === 'mature') {
          html += '<span>' + pack('sellFor', { n: salePrice(crop) * (f.bumper ? 2 : 1) }) + '</span>';
        } else if (status === 'pest') {
          html += '<b>' + pack('paused') + '</b>';
        } else {
          html += '<span>' + pack('keysLeft', { n: formatNum(Math.ceil(need - f.g)) }) + '</span>';
        }
        html += '</div></div></div>';
        if (status === 'mature') {
          html += '<button type="button" class="harvest-btn" data-harvest="' + i + '">' +
            (state.autoSell ? pack('harvestSell', { n: salePrice(crop) * (f.bumper ? 2 : 1) }) : pack('harvestStore')) + '</button>';
        } else if (status === 'pest') {
          html += '<button type="button" class="pest-btn" data-pest="' + i + '" title="catch">🐛</button>';
        } else {
          var stageNow = stageOf(clamp(f.g / need, 0, 0.999999));
          var stageWatered = !!((f.ws || 0) & (1 << stageNow));
          var full = f.w >= WATER_LIMIT;
          var disabled = full || stageWatered;
          var wLabel = full ? pack('waterFullShort') : (stageWatered ? pack('waterStageDoneShort') : pack('water'));
          var wTitle = full ? pack('waterFull') : (stageWatered ? pack('waterStageDone') : pack('waterTitle'));
          html += '<button type="button" class="water-btn' + (disabled ? ' is-disabled' : '') +
            '" data-water="' + i + '" title="' + wTitle + '">💧 ' + wLabel + '</button>';
        }
      }
      html += '</div>';
    }
    if (grid._farmMarkup !== html) {
      grid.innerHTML = html;
      grid._farmMarkup = html;
    }
    grid.querySelectorAll('.plot').forEach(function (tile) {
      var f = state.fields[Number(tile.dataset.index)];
      if (held === 'yield') {
        var cost = canYield(f) ? yieldCost(CROP_MAP[f.cropId]) : 0;
        tile.classList.toggle('eligible', cost > 0 && cost <= state.kit.items.yield);
        if (cost) tile.dataset.units = tr('增产肥','Yield','增產肥')+' ×'+cost+' → '+tr('产量','Yield','產量')+' ×2';
        else delete tile.dataset.units;
        return;
      }
      var feed = held === 'fertilizer';
      var plan = feed && canFeed(f) ? feedPlan(CROP_MAP[f.cropId]) : null;
      var units = plan ? plan.units : 0;
      tile.classList.toggle('eligible', !!held && !!f && (feed ? units > 0 && units <= state.fertilizer : !f.cropId));
      if (plan) tile.dataset.units = tr('化肥','Fert.','化肥') + ' ×' + units + '  →  +' + plan.points + '%';
      else delete tile.dataset.units;
    });
  }

  function renderHud() {
    var goldEl = $('gold-val');
    if (goldEl) goldEl.textContent = formatNum(state.gold);
    var today = $('today-keys');
    if (today) today.textContent = formatNum(state.todayKeys);
    var todayLabel = $('lbl-today');
    if (todayLabel) todayLabel.textContent = state.kit.boost ? '⚡ ×2 · '+state.kit.boost : pack(state.includeClicks ? 'todayInputs' : 'todayKeys');
    var growing = $('growing-count');
    if (growing) growing.textContent = String(countGrowing());
    var hc = $('harvest-count');
    if (hc) hc.textContent = String(state.harvested);
    var earned = $('gold-earned');
    if (earned) earned.textContent = formatNum(state.earned);
    var lvl = $('farm-level');
    if (lvl) lvl.textContent = 'Lv.' + levelOf();
    var bag = $('bag-count');
    if (bag) bag.textContent = String(bagCount() + stockCount() + kitCount());

    var all = $('btn-harvest-all');
    if (all) {
      var ripe = countMature();
      setHidden(all, false);
      all.setAttribute('aria-disabled',String(ripe===0));
      all.title = ripe ? '' : tr('还没有成熟作物，等成熟后再来收获吧', 'No ripe crops yet.', '還沒有成熟作物，等成熟後再來收穫吧');
      all.classList.toggle('is-disabled', ripe === 0);
    }

    var rem = $('farm-remaining');
    if (rem) {
      var left = remainingKeysAll();
      if (left > 0) {
        rem.textContent = pack(state.includeClicks ? 'fieldRemainingInput' : 'fieldRemaining', { n: formatNum(left) });
        setHidden(rem, false);
      } else if (state.vault.level && (state.vault.keys || allPlantedRipe())) {
        rem.textContent=tr('储键 ','Jar ','儲鍵 ')+state.vault.keys+'/'+VAULT_SIZE[state.vault.level];
        setHidden(rem,false);
      } else {
        rem.textContent = '';
        setHidden(rem, true);
      }
    }

    var paceVal = $('pace-value');
    if (paceVal) paceVal.textContent = state.paceMul.toFixed(2) + '×';

    syncHostDock();
    syncCheckinUi();
    if (visit.live) sendFarmSnapshot(false);
  }

  var BREED_NAMES = {
    black: ['小黑猫', 'Black cat'],
    white: ['白猫', 'White cat'],
    'orange-tabby': ['橘猫', 'Orange tabby'],
    ragdoll: ['布偶猫', 'Ragdoll'],
    orange: ['橘猫', 'Ginger cat'],
    ginger: ['橘猫', 'Ginger cat'],
    gray: ['灰猫', 'Gray cat'],
    grey: ['灰猫', 'Gray cat'],
    calico: ['三花', 'Calico'],
    tuxedo: ['奶牛猫', 'Tuxedo'],
    siamese: ['暹罗', 'Siamese'],
    cream: ['奶油猫', 'Cream cat'],
    brown: ['棕猫', 'Brown cat']
  };

  function breedLabel() {
    var raw = String(state.petBreed || '').toLowerCase();
    var hit = BREED_NAMES[raw];
    if (hit) return LOCALE.indexOf('zh') === 0 ? hit[0] : hit[1];
    if (!raw) return IS_EN ? 'KuroCat' : '小黑猫';
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  function renderPet() {
    var img = $('pet-img');
    var fb = $('pet-fallback');
    var nameEl = $('pet-name');
    var breedEl = $('pet-breed');
    if (nameEl) nameEl.textContent = state.petName || 'KuroCat';
    if (breedEl) breedEl.textContent = breedLabel();

    if (img && state.petImg) {
      img.src = state.petImg;
      setHidden(img, false);
      setHidden(fb, true);
    } else {
      setHidden(img, true);
      setHidden(fb, false);

    }
  }

  function render() {
    applySkin();
    decorate();
    renderHud();
    renderFields();
    renderPet();
    if (state.sheet) renderSheet();
  }

  /* ----------------------------------------------------------
   * 6b. 串门联机：好友农场、偷菜与好友申请
   * -------------------------------------------------------- */

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function visitApi() {
    var ks = window.KuroSkill;
    return ks && ks.visit && typeof ks.visit.send === 'function' ? ks.visit : null;
  }

  function isVisitFriend() {
    return !!(visit.room && (visit.room.freeChatUnlocked === true || (visit.room.freeChatUnlocked == null && visit.room.friendState === 'friends')));
  }

  function visitPeerName() {
    return (visit.room && visit.room.peer && visit.room.peer.nick) || pack('visitPeerFallback');
  }

  function clearPendingSteal() {
    if (visit.pendingTimer) {
      clearTimeout(visit.pendingTimer);
      visit.pendingTimer = null;
    }
    visit.pendingSteal = null;
  }

  function stealReward(crop) {
    return Math.max(1, Math.round(sellValue(crop) * VISIT_STEAL_RATE));
  }

  // 1.0.3 只读取前四项。新增可浇阶段与本次串门的作物编号，不发送播种时间。
  var visitCrops = new WeakMap();
  var cropSerial = Math.floor(Math.random() * 1000000000);
  var peerSeq = 0;
  var syncTimer = null;
  var STEAL_LIMIT = 3;

  function cropSerialOf(f) {
    if (!visitCrops.has(f)) visitCrops.set(f, ++cropSerial);
    return visitCrops.get(f);
  }

  function waterStage(f) {
    if (!isGrowing(f) || f.pest || f.w >= WATER_LIMIT) return 0;
    var stage = stageOf(clamp(f.g / needOf(CROP_MAP[f.cropId]), 0, 0.999999));
    return (f.ws & (1 << stage)) ? 0 : stage + 1;
  }

  function buildFarmSnapshot() {
    return state.fields.map(function (f) {
      if (!f || !f.cropId) return [-1, 0, 0, 0];
      var crop = CROP_MAP[f.cropId];
      if (!crop) return [-1, 0, 0, 0];
      var need = needOf(crop);
      var pct = clamp(Math.floor((f.g / need) * 100), 0, 100);
      return [CROP_INDEX[f.cropId], pct, f.g >= need ? 1 : 0, f.stolen ? 1 : 0, waterStage(f), cropSerialOf(f)];
    });
  }

  function sendVisitPayload(payload, onError) {
    var api = visitApi();
    if (!api || !visit.room || !visit.live) return;
    try {
      var res = api.send(payload);
      if (res && typeof res.catch === 'function') res.catch(onError || function () {});
    } catch (e) { if (onError) onError(); }
  }

  function sendFarmSnapshot(force) {
    var api = visitApi();
    if (!api || !visit.room || !visit.live) return;
    var now = Date.now();
    var wait = 1200 - (now - visit.lastSyncAt);
    if (!force && wait > 0) {
      // 节流窗口内的最后一次浇水、收获等操作也要同步。
      if (!syncTimer) syncTimer = setTimeout(function () {
        syncTimer = null;
        sendFarmSnapshot(false);
      }, wait);
      return;
    }
    clearTimeout(syncTimer);
    syncTimer = null;
    var data = buildFarmSnapshot();
    var sig = JSON.stringify(data);
    if (!force && sig === visit.lastSyncSig) return;
    visit.lastSyncSig = sig;
    visit.lastSyncAt = now;
    visit.seq += 1;
    sendVisitPayload({ t: 'f_sync', v: 1, s: visit.seq, p: data }, function () {
      if (visit.lastSyncSig === sig) visit.lastSyncSig = '';
    });
  }

  function syncVisitChrome() {
    var btn = $('btn-visit');
    if (!btn) return;
    btn.classList.toggle('is-live', !!visit.live);
    btn.classList.toggle('has-invite', !!visit.invited);
    btn.setAttribute('aria-label', pack('visitTitle'));
    btn.setAttribute('title', visit.live ? pack('visitLiveTitle') : pack('visitTitle'));
  }

  function enterVisitLive() {
    if (!visit.room || visit.live) return;
    visit.live = true;
    peerSeq = 0;
    visitCrops = new WeakMap();
    visit.reqSeq = Math.floor(Math.random() * 1000000000);
    visit.waitingInvite = false;
    visit.invited = false;
    visit.peerFarm = null;
    visit.lastSyncSig = '';
    visit.lastSyncAt = 0;
    clearPendingSteal();
    sendFarmSnapshot(true);
    syncVisitChrome();
    if (state.sheet === 'visit') renderSheet();
  }

  function leaveVisitLive(reason) {
    var api = visitApi();
    if (api && visit.room && typeof api.exit === 'function') {
      try {
        var res = api.exit(reason || 'farm_exit');
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
    visit.live = false;
    visit.waitingInvite = false;
    visit.invited = false;
    visit.peerFarm = null;
    visit.lastSyncSig = '';
    clearPendingSteal();
    syncVisitChrome();
    if (state.sheet === 'visit') renderSheet();
  }

  function handleVisitRoom(nextRoom) {
    var prevId = visit.room && visit.room.roomId;
    visit.room = nextRoom || null;
    if (!isVisitFriend()) clearPendingSteal();
    if (!visit.room) {
      visit.live = false;
      visit.waitingInvite = false;
      visit.invited = false;
      visit.peerFarm = null;
      visit.lastSyncSig = '';
      clearPendingSteal();
    } else {
      if (prevId && visit.room.roomId && prevId !== visit.room.roomId) {
        visit.live = false;
        visit.peerFarm = null;
        visit.lastSyncSig = '';
        clearPendingSteal();
      }
      if (visit.room.inviting) visit.waitingInvite = true;
      if (visit.room.autoJoined || visit.room.loopback) enterVisitLive();
    }
    syncVisitChrome();
    if (state.sheet === 'visit') renderSheet();
  }

  function refreshVisitRoom() {
    var api = visitApi();
    if (!api || typeof api.getRoom !== 'function') {
      syncVisitChrome();
      if (state.sheet === 'visit') renderSheet();
      return Promise.resolve(null);
    }
    try {
      return Promise.resolve(api.getRoom()).then(function (room) {
        handleVisitRoom(room);
        return room;
      }).catch(function () {
        syncVisitChrome();
        if (state.sheet === 'visit') renderSheet();
        return null;
      });
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  function sendVisitInvite() {
    var api = visitApi();
    if (!api || !visit.room) {
      toast(pack('visitOfflineTitle'));
      return;
    }
    if (visit.waitingInvite) {
      if (typeof api.cancelInvite === 'function') {
        try { Promise.resolve(api.cancelInvite()).catch(function () {}); } catch (e) {}
      }
      visit.waitingInvite = false;
      if (state.sheet === 'visit') renderSheet();
      return;
    }
    visit.waitingInvite = true;
    try {
      Promise.resolve(api.invite({ v: 1, m: 'farm' })).catch(function () {
        visit.waitingInvite = false;
        toast(pack('visitInviteFailed'));
        if (state.sheet === 'visit') renderSheet();
      });
    } catch (e) {
      visit.waitingInvite = false;
      toast(pack('visitInviteFailed'));
    }
    if (state.sheet === 'visit') renderSheet();
  }

  function acceptVisitInvite() {
    var api = visitApi();
    if (!api || !visit.room) return;
    visit.invited = false;
    try {
      var res = api.acceptInvite();
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
    enterVisitLive();
    if (state.sheet === 'visit') renderSheet();
  }

  function declineVisitInvite() {
    var api = visitApi();
    visit.invited = false;
    if (api && visit.room) {
      try {
        var res = api.declineInvite();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
    if (state.sheet === 'visit') renderSheet();
  }

  function visitFriendAction(method) {
    var api = visitApi();
    if (!api || !visit.room || typeof api[method] !== 'function') return;
    try {
      var res = api[method]();
      Promise.resolve(res).then(function () {
        toast(pack(method === 'requestFriend' ? 'visitFriendSent' : (method === 'acceptFriend' ? 'visitFriendSuccess' : 'visitFriendDeclinedByMe')));
        return refreshVisitRoom();
      }).catch(function () {
        toast(pack('visitFriendError'));
        refreshVisitRoom();
      });
    } catch (e) {
      toast(pack('visitFriendError'));
    }
  }

  function sendStealNo(q, i, reason) {
    sendVisitPayload({ t: 'f_no', i: i, q: q, r: reason });
  }

  function handleFarmRequest(payload) {
    var i = payload.i;
    var q = payload.q;
    if (!isFinite(i) || Math.floor(i) !== i || i < 0 || i >= state.fields.length) return;
    if (!isFinite(q) || Math.floor(q) !== q) return;
    if (!isVisitFriend()) {
      sendStealNo(q, i, 'friend');
      return;
    }
    var f = state.fields[i];
    var crop = f && f.cropId ? CROP_MAP[f.cropId] : null;
    if (!crop || (payload.k !== undefined && payload.k !== cropSerialOf(f))) {
      sendStealNo(q, i, 'gone');
      return;
    }
    if (payload.t === 'f_water') {
      if (payload.k !== cropSerialOf(f) || !payload.w || payload.w !== waterStage(f)) {
        sendStealNo(q, i, 'gone');
        return;
      }
      waterField(i);
      sendVisitPayload({ t: 'f_wet', q: q, i: i, k: payload.k });
      sendFarmSnapshot(false);
      toast(tr('好友帮你浇了水 💧', 'Your friend watered a crop 💧', '好友幫你澆了水 💧'));
      return;
    }
    if (f.g < needOf(crop)) {
      sendStealNo(q, i, 'gone');
      return;
    }
    if (f.stolen) {
      sendStealNo(q, i, 'taken');
      return;
    }
    f.stolen = true;
    var reward = stealReward(crop);
    persist();
    render();
    sendVisitPayload({ t: 'f_ok', i: i, q: q, c: CROP_INDEX[f.cropId], g: reward });
    toast(pack('visitStealOwnerToast', { name: cropName(crop), n: reward }));
  }

  function handleFarmMessage(payload) {
    if (!payload || typeof payload !== 'object') return;
    var t = payload.t;
    if (!visit.room || !visit.live) return;
    if (t === 'f_sync') {
      if (!Array.isArray(payload.p) || payload.p.length !== FIELD_COUNT) return;
      if (!Number.isSafeInteger(payload.s) || payload.s <= peerSeq) return;
      peerSeq = payload.s;
      var plots = [];
      for (var i = 0; i < FIELD_COUNT; i++) {
        var row = payload.p[i];
        if (!Array.isArray(row) || row.length < 3) {
          plots.push([-1, 0, 0, 0]);
          continue;
        }
        var idx = Number(row[0]);
        if (!isFinite(idx) || Math.floor(idx) !== idx || idx < -1 || idx >= CROPS.length) idx = -1;
        plots.push([
          idx,
          clamp(Math.floor(Number(row[1]) || 0), 0, 100),
          row[2] ? 1 : 0,
          row[3] ? 1 : 0,
          Number.isInteger(row[4]) && row[4] >= 1 && row[4] <= 3 ? row[4] : 0,
          Number.isSafeInteger(row[5]) && row[5] > 0 ? row[5] : 0
        ]);
      }
      visit.peerFarm = plots;
      if (state.sheet === 'visit') renderSheet();
      return;
    }
    if (t === 'f_steal' || t === 'f_water') {
      handleFarmRequest(payload);
      return;
    }

    // 不采信对端传入的奖励数。回执须匹配当前请求、操作类型和发起时的作物。
    var req = visit.pendingSteal;
    if (!req || payload.q !== req.q || payload.i !== req.i || !isVisitFriend()) return;
    var row = visit.peerFarm && visit.peerFarm[req.i];
    var sameCrop = row && row[0] === req.c && row[5] === req.k;
    if (t === 'f_no') {
      clearPendingSteal();
      var reason = payload.r;
      toast(req.water ? tr('田地状态已变化', 'Plot changed', '田地狀態已變化') :
        pack(reason === 'taken' ? 'visitStealTaken' : (reason === 'friend' ? 'visitStealNeedFriend' : 'visitStealGone')));
    } else if (req.water && t === 'f_wet' && payload.k === req.k) {
      clearPendingSteal();
      if (sameCrop && row[4] === req.water) row[4] = 0;
      toast(tr('已帮好友浇水 💧', 'Watered for a friend 💧', '已幫好友澆水 💧'));
    } else if (!req.water && t === 'f_ok' && payload.c === req.c) {
      clearPendingSteal();
      if (sameCrop) row[3] = 1;
      if (daily().steals < STEAL_LIMIT) {
        var gold = stealReward(CROPS[req.c]);
        daily().steals += 1;
        state.gold += gold;
        state.earned += gold;
        persist();
        toast(pack('visitStealOk', { name: cropName(CROPS[req.c]), n: gold }));
        render();
        return;
      }
    } else return;
    if (state.sheet === 'visit') renderSheet();
  }

  function requestSteal(index, water) {
    var i = Number(index);
    if (!visit.live || !visit.room || visit.pendingSteal) return;
    if (!isVisitFriend()) return toast(pack('visitNeedFriend'));
    var row = visit.peerFarm && visit.peerFarm[i];
    if (!row || row[0] < 0) return;
    if (water) {
      if (row[2] || !row[4] || !row[5]) return;
    } else if (!row[2] || row[3] || daily().steals >= STEAL_LIMIT) return;
    var q = ++visit.reqSeq;
    visit.pendingSteal = { q: q, i: i, c: row[0], k: row[5], water: water ? row[4] : 0 };
    visit.pendingTimer = setTimeout(function () {
      if (visit.pendingSteal && visit.pendingSteal.q === q) {
        clearPendingSteal();
        toast(water ? tr('浇水请求超时', 'Watering timed out', '澆水請求逾時') : pack('visitStealTimeout'));
        if (state.sheet === 'visit') renderSheet();
      }
    }, 5000);
    var msg = { t: water ? 'f_water' : 'f_steal', i: i, q: q };
    if (row[5]) msg.k = row[5];
    if (water) msg.w = row[4];
    sendVisitPayload(msg);
    if (state.sheet === 'visit') renderSheet();
  }

  function initVisitBridge() {
    var api = visitApi();
    if (!api || typeof api.on !== 'function') return;
    $('sheet').addEventListener('click', function (event) {
      var button = event.target.closest('[data-visit-water]');
      if (button) requestSteal(button.getAttribute('data-visit-water'), true);
    });
    api.on('roomChanged', function (nextRoom) {
      handleVisitRoom(nextRoom);
    });
    api.on('invite', function () {
      visit.invited = true;
      toast(pack('visitIncoming', { name: visitPeerName() }));
      syncVisitChrome();
      if (state.sheet === 'visit') renderSheet();
    });
    api.on('inviteReply', function (ev) {
      visit.waitingInvite = false;
      if (ev && ev.accept) {
        enterVisitLive();
      } else {
        toast(pack('visitInviteDeclined'));
        if (state.sheet === 'visit') renderSheet();
      }
    });
    api.on('inviteCancel', function () {
      visit.invited = false;
      toast(pack('visitInviteCancelled'));
      syncVisitChrome();
      if (state.sheet === 'visit') renderSheet();
    });
    api.on('msg', function (payload) {
      handleFarmMessage(payload);
    });
    api.on('exit', function () {
      if (!visit.live) return;
      visit.live = false;
      visit.peerFarm = null;
      visit.lastSyncSig = '';
      clearPendingSteal();
      toast(pack('visitPeerLeft'));
      syncVisitChrome();
      if (state.sheet === 'visit') renderSheet();
    });
    api.on('error', function () {
      if (visit.waitingInvite) {
        visit.waitingInvite = false;
        toast(pack('visitInviteFailed'));
        if (state.sheet === 'visit') renderSheet();
      }
    });
  }

  /* ----------------------------------------------------------
   * 7. 抽屉：商店 / 背包 / 种植 / 设置 / 收成卡
   * -------------------------------------------------------- */

  function openSheet(mode, index) {
    if (mode==='journal') gardenTab=0;
    if (state.sheet !== mode) $('sheet-body').scrollTop = 0;
    state.sheet = mode;
    if (held) syncHeld();
    state.plantIndex = typeof index === 'number' ? index : -1;
    var sheet = $('sheet');
    if (!sheet) return;
    setHidden(sheet, false);
    renderSheet();
  }

  function closeSheet() {
    var sheet = $('sheet');
    if (sheet) setHidden(sheet, true);
    state.sheet = '';
    state.plantIndex = -1;
    state.cardDataUrl = '';
    if (held) syncHeld();
    yardCat.resume();
  }

  function setSheetTitle(text) {
    var el = $('sheet-title');
    if (el) el.textContent = text;
    var gold = $('sheet-gold');
    if (gold) gold.textContent = '🪙 ' + formatNum(state.gold);
  }

  function renderSheet() {
    var body = $('sheet-body');
    var tabs = $('tier-tabs');
    if (!body || !tabs) return;
    if (state.sheet === 'history') {
      renderHistory(body,tabs);
    } else if (state.sheet === 'guide') {
      renderGuide(body,tabs);
    } else if (state.sheet === 'shop') {
      setSheetTitle(pack('shopTitle'));
      renderShopTabs(tabs);
      renderShop(body);
    } else if (state.sheet === 'journal') {
      setSheetTitle(tr('农场手账','Farm journal','農場手帳'));
      featureTabs(tabs);
      body.innerHTML = gardenTab===1 ? '<div class="garden prices">'+quoteHtml()+'</div>' :
        gardenTab===2 ? nurseryHtml() : gardenTab===3 ? seasonsHtml() : gardenOverview()+giftLog()+journalHtml();
    } else if (state.sheet === 'bag') {
      setSheetTitle(pack('bagTitle'));
      tabs.innerHTML = '';
      renderBag(body);
    } else if (state.sheet === 'plant') {
      setSheetTitle(pack('plantTitle', { n: state.plantIndex + 1 }));
      tabs.innerHTML = '';
      renderPlantList(body);
    } else if (state.sheet === 'settings') {
      setSheetTitle(pack('settingsTitle'));
      tabs.innerHTML = '';
      renderSettings(body);
    } else if (state.sheet === 'visit') {
      setSheetTitle(pack('visitTitle'));
      tabs.innerHTML = '';
      renderVisitSheet(body);
    } else if (state.sheet === 'card') {
      setSheetTitle(pack('cardTitle'));
      tabs.innerHTML = '';
      renderCard(body);
    }
  }

  function renderVisitSheet(body) {
    var api = visitApi();
    var html = '';
    if (!api) {
      body.innerHTML = '<div class="visit-card visit-offline"><div class="visit-empty-title">' +
        pack('visitHostUnsupported') + '</div></div>';
      return;
    }
    if (!visit.room) {
      html += '<div class="visit-card visit-offline">';
      html += '<div class="visit-empty-title">' + pack('visitOfflineTitle') + '</div>';
      html += '<div class="visit-desc">' + pack('visitOfflineDesc') + '</div>';
      html += '<button type="button" class="visit-btn primary" data-visit-refresh>' + pack('visitRefresh') + '</button>';
      html += '</div>';
      html += '<div class="visit-note">' + pack('visitPrivacy') + '</div>';
      body.innerHTML = html;
      return;
    }
    var room = visit.room;
    var name = escapeHtml(visitPeerName());
    var fs = room.friendState || (isVisitFriend() ? 'friends' : 'none');
    html += '<div class="visit-card">';
    html += '<div class="visit-peer-row"><span class="visit-avatar" aria-hidden="true">🐱</span>' +
      '<div class="visit-peer-text"><b>' + name + '</b><span class="visit-sub">' +
      (visit.live ? pack('visitLiveTitle') : (visit.waitingInvite ? pack('visitInviteWaiting', { name: name }) : pack('visitTitle'))) +
      '</span></div></div>';
    html += '<div class="visit-friend-row">';
    if (isVisitFriend()) {
      html += '<span class="visit-friend-ok">👫 ' + pack('visitFriendFriends') + '</span>';
    } else if (fs === 'sent') {
      html += '<span class="visit-friend-note">⏳ ' + pack('visitFriendSent') + '</span>';
    } else if (fs === 'received') {
      html += '<button type="button" class="visit-btn small primary" data-visit-action="acceptFriend">' + pack('visitFriendAccept') + '</button>' +
        '<button type="button" class="visit-btn small" data-visit-action="declineFriend">' + pack('visitFriendDecline') + '</button>';
    } else if (fs === 'declined') {
      html += '<span class="visit-friend-note">' + pack('visitFriendDeclined') + '</span>' +
        '<button type="button" class="visit-btn small" data-visit-action="requestFriend">' + pack('visitFriendAgain') + '</button>';
    } else {
      html += '<button type="button" class="visit-btn small primary" data-visit-action="requestFriend">' + pack('visitFriendAdd') + '</button>';
    }
    html += '</div>';
    if (visit.invited) {
      html += '<div class="visit-invite-banner"><span>' + pack('visitIncoming', { name: name }) + '</span>' +
        '<div class="visit-invite-actions"><button type="button" class="visit-btn small primary" data-visit-accept>' + pack('visitAccept') + '</button>' +
        '<button type="button" class="visit-btn small" data-visit-decline>' + pack('visitDecline') + '</button></div></div>';
    }
    if (!visit.live) {
      if (visit.waitingInvite) {
        html += '<div class="visit-waiting">⏳ ' + pack('visitInviteWaiting', { name: name }) + '</div>' +
          '<button type="button" class="visit-btn" data-visit-invite>' + pack('visitCancelInvite') + '</button>';
      } else {
        html += '<button type="button" class="visit-btn primary" data-visit-invite>' + pack('visitInvite', { name: name }) + '</button>';
      }
      html += '<div class="visit-desc">' + pack('visitOwnerWait') + '</div>';
    } else {
      html += '<button type="button" class="visit-btn" data-visit-exit>' + pack('visitExit') + '</button>';
      html += '<div class="visit-section-title">🌾 ' + pack('visitPeerFarm') + '</div>';
      if (isVisitFriend()) {
        html += '<div class="visit-note">' +
          tr('今日偷菜 ', 'Steals today ', '今日偷菜 ') + daily().steals + '/' + STEAL_LIMIT +
          tr(' · 帮浇水与主人共用阶段次数', ' · Water once per stage, shared with the owner', ' · 幫澆水與主人共用階段次數') + '</div>';
      }
      if (!visit.peerFarm) {
        html += '<div class="visit-desc">' + pack('visitNoPeerFarm') + '</div>';
      } else {
        html += '<div class="visit-farm-grid">';
        for (var i = 0; i < FIELD_COUNT; i++) {
          var row = visit.peerFarm[i];
          var crop = row && row[0] >= 0 && row[0] < CROPS.length ? CROPS[row[0]] : null;
          if (!crop) {
            html += '<div class="visit-plot is-empty"><span class="visit-empty">' + pack('visitEmptyPlot') + '</span></div>';
            continue;
          }
          var mature = !!row[2];
          var stolen = !!row[3];
          html += '<div class="visit-plot' + (mature ? ' is-mature' : '') + (stolen ? ' is-stolen' : '') + '">' +
            '<div class="visit-plot-top"><span class="visit-emoji">' + crop.emoji + '</span><b>' + escapeHtml(cropName(crop)) + '</b></div>' +
            '<div class="visit-plot-meta">' + clamp(row[1], 0, 100) + '%</div>';
          if (mature) {
            if (stolen) {
              html += '<span class="visit-tag">' + pack('visitStolen') + '</span>';
            } else if (!isVisitFriend()) {
              html += '<span class="visit-tag">' + pack('visitNeedFriend') + '</span>';
            } else if (daily().steals >= STEAL_LIMIT) {
              html += '<span class="visit-tag">' + tr('今日已满', 'Daily limit', '今日已滿') + '</span>';
            } else if (visit.pendingSteal && visit.pendingSteal.i === i) {
              html += '<span class="visit-tag">' + pack('visitStealing') + '</span>';
            } else {
              html += '<button type="button" class="visit-steal" data-visit-steal="' + i + '"' + blockedHint(visit.pendingSteal && tr('正在等待好友农场回复，请稍候', 'Waiting for the other farm to reply.', '正在等待好友農場回覆，請稍候')) + '>' + pack('visitSteal') + '</button>';
            }
          } else if (isVisitFriend() && row[4] && row[5]) {
            html += '<button type="button" class="visit-steal" data-visit-water="' + i + '"' +
              blockedHint(visit.pendingSteal && tr('正在等待好友农场回复，请稍候', 'Waiting for the other farm to reply.', '正在等待好友農場回覆，請稍候')) + '>💧 ' +
              (visit.pendingSteal && visit.pendingSteal.i === i ? '…' : tr('帮浇水', 'Water', '幫澆水')) + '</button>';
          } else {
            html += '<span class="visit-tag">' + pack('visitGrowing') + '</span>';
          }
          html += '</div>';
        }
        html += '</div>';
      }
      html += '<div class="visit-note">' + pack(isVisitFriend() ? 'visitGiftNote' : 'visitNeedFriend') + '</div>';
    }
    html += '</div>';
    html += '<div class="visit-note">' + pack('visitPrivacy') + '</div>';
    body.innerHTML = html;
  }

  function tr(zh, en, tw) {
    return LOCALE === 'zh-TW' ? (tw || zh) : LOCALE === 'zh-CN' ? zh : en;
  }

  function daily() {
    var day = todayIso();
    if (!state.dayLimits || state.dayLimits.date < day)
      state.dayLimits = { date: day, feeds: 0, steals: 0 };
    return state.dayLimits;
  }

  function ornaments() {
    return [
      ['🌷', tr('郁金香花径','Tulip path','鬱金香花徑'), 35, '#f9e6df'],
      ['🏮', tr('暖光灯会','Lantern fair','暖光燈會'), 80, '#ffe7bd'],
      ['🌙', tr('星月花园','Moon garden','星月花園'), 150, '#cddaff']
    ];
  }

  function decorate() {
    var deco = ornaments()[state.theme - 1];
    var stage = $('farm-stage');
    stage.style.setProperty('--sky', deco ? deco[3] : '#eef8e2');
    var symbol = deco ? deco[0] : '';
    var quest=questDay(), badge=crest(quest,quest.worn);
    $('trim').textContent = symbol ? symbol+' · '+(badge||'✧')+' · '+symbol : badge;
    var edge=state.garden.border;
    stage.dataset.border=levelOf()>=10 && state.journal.book[edge] ? edge : '';
    stage.dataset.theme = state.theme;
    stage.dataset.sky = journalDay().icon;
    $('weather').textContent = skyLabel() + tr(' · 手账', ' · Log', ' · 手帳') +
      (quest.route ? ' '+quest.progress+'/'+routes()[quest.route-1][4] : '');
  }

  // Price in whole 1 G units. After three free waterings at least 73% of
  // growth remains. Budget 70% so buying speed cannot raise gold per input.
  function feedPlan(c) {
    var net = sellValue(c) - c.seed;
    var units = Math.ceil(net / 8);
    return { units: units, points: Math.floor(70 * units / net) };
  }

  function canFeed(f) {
    return isGrowing(f) && !f.pest && !f.fed && f.g <= needOf(CROP_MAP[f.cropId]) * 0.8
      && daily().feeds < 3;
  }

  function marketAction(key) {
    var parts = key.split('-'), i = Number(parts[1]), cost = 0, f = state.fields[i];
    if (parts[0] === 'kit') {
      var catalog=kitCatalog(), id=parts[1], qty=Number(parts[2]);
      if (!Object.prototype.hasOwnProperty.call(catalog,id) ||
          (id==='yield' ? [1,10,50].indexOf(qty)<0 : [1,5,10].indexOf(qty)<0) || state.kit.items[id]+qty>ITEM_LIMIT) return;
      cost=qty*catalog[id][2];
      if (cost>state.gold) return toast(pack('notEnoughGold'));
      state.kit.items[id]+=qty;
      state.bagTab='tools';
      if(id!=='spray' || !autoLadybugs()) toast(catalog[id][1]+' +'+qty);
    } else if (parts[0] === 'theme') {
      var d = ornaments()[i - 1];
      if (!d) return;
      if (!(state.owned & (1 << i))) cost = d[2];
      if (cost > state.gold) return toast(pack('notEnoughGold'));
      state.owned |= 1 << i;
      state.theme = state.theme === i ? 0 : i;
    } else if (parts[0] === 'supply') {
      if ([1,5,10].indexOf(i) < 0 || state.fertilizer + i > ITEM_LIMIT) return;
      cost = i;
      if (cost > state.gold) return toast(pack('notEnoughGold'));
      state.fertilizer += i;
      state.bagTab = 'tools';
      toast(tr('已放入道具仓库 +','Stored +','已放入道具倉庫 +') + i);
    } else if (parts[0] === 'soil') {
      if (!f || i >= state.plotsUnlocked || state.soil & (1 << i)) return;
      cost = 60;
      if (cost > state.gold) return toast(pack('notEnoughGold'));
      state.soil |= 1 << i;
      f.pest = false;
    } else return;
    state.gold -= cost;
    persist();
    render();
  }

  function marketRow(icon, name, hint, key, label, reason) {
    return '<div class="shop-row"><span class="shop-emoji">' + icon +
      '</span><div class="shop-info"><div class="shop-name">' + escapeHtml(name) +
      '</div><div class="shop-meta">' + hint + '</div></div><button class="buy-btn" data-item="' +
      key + '"' + blockedHint(reason) + '>' + label + '</button></div>';
  }

  function marketHtml() {
    var html = '<div class="market-note">' + tr('化肥存入背包 → 道具，拿起后可连续点田使用。每茬一次，每日最多三次。','Pick up fertilizer in Bag → Items, then select plots. Once per crop, three daily.','化肥存入背包 → 道具，拿起後可連續點田使用。每茬一次，每日最多三次。') +
      '<br>' + tr('健康作物进度 ≤80% 时可用。按品种消耗 1–8 份，进度 +8% 至 +17%。','Healthy crops at ≤80% gain 8–17 percentage points for 1–8 units depending on crop.','健康作物進度 ≤80% 時可用。按品種消耗 1–8 份，進度 +8% 至 +17%。') + '</div>';
    html += '<div class="kit">' + packet('fertilizer') + '<span><b>' + toolName() + ' · 1 G / '+tr('份','unit') + '</b><small>' +
      tr('库存 ','In bag ','庫存 ') + state.fertilizer + '/'+ITEM_LIMIT+'</small></span></div><div class="kit-buy">';
    [1,5,10].forEach(function (n) {
      html += '<button class="buy-btn" data-item="supply-' + n + '"' + blockedHint(itemHint(state.fertilizer, n, n)) +
        '>' + pack('buy') + ' ×' + n + ' · ' + n + ' G</button>';
    });
    html += '</div>';
    html += vaultHtml(true) + kitRows(true);
    html += '<div class="market-note">' + tr('庭院装饰 · 永久拥有，可自由切换','Decor · permanent, switch freely','庭院裝飾 · 永久擁有，可自由切換') + '</div>';
    ornaments().forEach(function (item, idx) {
      var i = idx+1, owned = state.owned & (1 << i);
      html += marketRow(item[0], item[1], '', 'theme-' + i, owned ?
        (state.theme === i ? tr('收起','Remove') : tr('布置','Equip')) : item[2] + ' G', !owned && state.gold < item[2] && pack('notEnoughGold'));
    });
    html += '<div class="market-note">' + tr('改良土壤 · 永久防虫，每块田一次','Soil upgrade · permanent pest protection per plot','改良土壤 · 永久防蟲，每塊田一次') + '</div>';
    for (var i=0; i<state.plotsUnlocked; i++) {
      var done = state.soil & (1 << i);
      html += marketRow('🌱', pack('plotNo',{n:i+1}), '', 'soil-'+i, done ? '✓' : '60 G', done ? tr('这块田已经永久防虫啦', 'This plot is already pest-proof.', '這塊田已經永久防蟲啦') : state.gold < 60 && pack('notEnoughGold'));
    }
    return html;
  }

  function renderShopTabs(tabs) {
    var html = '';
    for (var i = 0; i < TIERS.length; i++) {
      var tier = TIERS[i];
      var locked = !tierUnlocked(tier);
      var label = locked
        ? tierName(tier) + ' ' + Math.min(state.harvested, tier.unlock) + '/' + tier.unlock
        : tierName(tier);
      html += '<button type="button" class="tier-tab' +
        (state.shopTier === tier.id ? ' is-active' : '') +
        (locked ? ' is-locked' : '') +
        '" data-tier="' + tier.id + '"' +
        (locked ? ' title="' + pack('lockedHint', { n: tier.unlock, tier: tierName(tier) }) + '"' : '') +
        '>' + label + '</button>';
    }
    tabs.innerHTML = '<button class="tier-tab' + (state.shopTier === 5 ? ' is-active' : '') +
      '" data-tier="5">' + tr('道具','Items') + '</button>' + '<button class="tier-tab'+(state.shopTier===6?' is-active':'')+'" data-tier="6">'+tr('四季','Seasons')+'</button>' + html;
  }

  function renderShop(body) {
    if (state.shopTier === 6) { body.innerHTML=seasonsHtml(); return; }
    if (state.shopTier === 5) { body.innerHTML = marketHtml(); return; }
    var tier = TIERS[(state.shopTier || 1) - 1] || TIERS[0];
    if (!tierUnlocked(tier)) {
      body.innerHTML = '<div class="empty-hint">' + pack('lockedHint', { n: tier.unlock, tier: tierName(tier) }) + '</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < CROPS.length; i++) {
      var c = CROPS[i];
      if (c.level || c.tier !== tier.id) continue;
      var reason = seedHint(c);
      var net = salePrice(c) - c.seed;
      html += '<div class="shop-row">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<div class="shop-info">';
      html += '<div class="shop-name">' + cropName(c) + '<small>' + tierName(tier) + '</small></div>';
      html += '<div class="shop-meta">' +
        '🌱 ' + c.seed + ' G · ' + c.lb + (LOCALE.indexOf('zh') === 0 ? ' 斤' : ' lb') +
        ' · ' + pack('sellFor', { n: salePrice(c) }) + priceMark(c) +
        ' · <span class="net">' + pack('net', { n: net }) + '</span><br>' +
        pack('needKeys', { n: needOf(c) }) +
        '</div>';
      html += '</div>';
      html += '<button type="button" class="buy-btn" data-buy="' + c.id + '"' + blockedHint(reason) + '>' + pack('buy') + '</button>';
      html += '</div>';
    }
    body.innerHTML = html || '<div class="empty-hint">' + pack('empty') + '</div>';
  }

  function sellModeButtons() {
    return '<div class="sell-mode">' +
      '<button type="button" class="sell-mode-btn' + (state.autoSell ? '' : ' is-active') + '" data-sellmode="manual">' + pack('manualSell') + '</button>' +
      '<button type="button" class="sell-mode-btn' + (state.autoSell ? ' is-active' : '') + '" data-sellmode="auto">' + pack('autoSell') + '</button>' +
      '</div>';
  }

  function renderStock() {
    var ids = [];
    for (var i = 0; i < CROPS.length; i++) {
      if (state.stock[CROPS[i].id] > 0) ids.push(CROPS[i].id);
    }
    var html = '<div class="stock-head">' + sellModeButtons() + '</div>';
    html += '<div class="stock-hint">' + pack('stockHint') + '</div>';
    if (levelOf() >= 3) html += '<div class="stock-hint">' + tr('按出售当天价格结算。涨跌标记表示每份与原价的差额。','Sale-day prices apply. Arrows show change per portion.','按出售當天價格結算。漲跌標記表示每份與原價的差額。') + '</div>';
    if (!ids.length) {
      return html + '<div class="empty-hint">' + pack('stockEmpty') + '</div>';
    }
    html += '<div class="stock-list">';
    for (var k = 0; k < ids.length; k++) {
      var c = CROP_MAP[ids[k]];
      var n = state.stock[c.id];
      var unit = salePrice(c);
      html += '<div class="stock-row">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<div class="stock-info">';
      html += '<div class="stock-name">' + cropName(c) + '<small>' + pack('stockUnit', { lb: c.lb }) + '</small></div>';
      html += '<div class="stock-meta">' + pack('stockMeta', { n: formatNum(n), gold: formatNum(unit * n) }) + priceMark(c) + '</div>';
      html += '</div>';
      html += '<button type="button" class="sell-btn" data-sell="' + c.id + '">' +
        pack('sellOne') + ' +' + formatNum(unit) + ' G</button>';
      html += '</div>';
    }
    html += '</div>';
    html += '<button type="button" class="sell-all-btn" data-sellall="1">' +
      pack('sellAllValue', { n: formatNum(stockValue()) }) + '</button>';
    return html;
  }

  function renderBag(body) {
    if (state.bagTab !== 'stock' && state.bagTab !== 'tools') state.bagTab = 'seeds';
    var seedTotal = bagCount();
    var inStock = stockCount();
    var html = '<div class="bag-tabs">' +
      '<button type="button" class="bag-tab' + (state.bagTab === 'seeds' ? ' is-active' : '') + '" data-bagtab="seeds">🌱 ' +
      pack('seedsTab') + ' <b>' + seedTotal + '</b></button>' +
      '<button type="button" class="bag-tab' + (state.bagTab === 'tools' ? ' is-active' : '') + '" data-bagtab="tools">' +
      tr('道具仓库','Items','道具倉庫') + ' <b>' + kitCount() + '</b></button>' +
      '<button type="button" class="bag-tab' + (state.bagTab === 'stock' ? ' is-active' : '') + '" data-bagtab="stock">📦 ' +
      pack('stockTab') + ' <b>' + inStock + '</b></button>' +
      '</div>';

    if (state.bagTab === 'tools') { body.innerHTML = html + suppliesHtml(); return; }
    if (state.bagTab === 'stock') {
      body.innerHTML = html + renderStock();
      return;
    }

    var ids = Object.keys(state.bag).filter(function (id) {
      return CROP_MAP[id] && state.bag[id] > 0;
    });
    if (!ids.length) {
      body.innerHTML = html + '<div class="empty-hint">' + pack('bagEmpty') + '</div>';
      return;
    }
    html += '<div class="bag-grid">';
    for (var i = 0; i < ids.length; i++) {
      var c = CROP_MAP[ids[i]];
      html += '<button data-hold="' + c.id + '" class="bag-chip">' + packet(c.id) + '<span class="bag-emoji">' + c.emoji + '</span>' +
        '<span>' + cropName(c) + '</span><b>×' + state.bag[ids[i]] + '</b></button>';
    }
    html += '</div>';
    html += '<div class="empty-hint">' + tr('拿起种子可连续点空地播种。用完自动放下，也可点「放下」、右键或按 Esc。','Select seeds and click empty plots until depleted. Put down with the button, right-click or Esc.','拿起種子可連續點空地播種。用完自動放下，也可點「放下」、右鍵或按 Esc。') + '</div>';
    body.innerHTML = html;
  }

  function renderPlantList(body) {
    var index = state.plantIndex;
    var f = state.fields[index];
    if (!f || f.cropId) {
      body.innerHTML = '<div class="empty-hint">' + pack('emptyHint') + '</div>';
      return;
    }
    var ids = Object.keys(state.bag).filter(function (id) {
      return CROP_MAP[id] && state.bag[id] > 0 && availableSeed(CROP_MAP[id]);
    });
    if (!ids.length) {
      body.innerHTML = '<div class="empty-hint">' + pack('noSeeds') + '</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < ids.length; i++) {
      var c = CROP_MAP[ids[i]];
      html += '<button type="button" class="plant-row" data-plant="' + c.id + '">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<span class="plant-main">';
      html += '<span class="plant-title">' + cropName(c) + ' ×' + state.bag[ids[i]] + '</span>';
      html += '<span class="plant-sub">' + pack('needKeys', { n: needOf(c) }) + ' · ' + pack('sellFor', { n: salePrice(c) }) + priceMark(c) + '</span>';
      html += '</span>';
      html += '<span class="plant-go">' + pack('plant') + '</span>';
      html += '</button>';
    }
    body.innerHTML = html;
  }

  // Review all three languages and add a release note before bumping this version.
  var GUIDE_VERSION = '1.0.7';

  // Prepend new releases. Keep historical entries and revise unpublished ones in place.
  var RELEASE_HISTORY = [
    {
      version: '1.0.7',
      title: ['实时铭牌、收成卡与田埂小猫','Live dock, cards and cats','即時銘牌、收成卡與田埂小貓'],
      changes: [
        ['默认显示最快成熟的作物和剩余输入。最小化暂停动画，关闭暂停提醒，重开补算当日输入。','The default dock names the first crop. Minimize to pause animation. Closing suspends alerts until today’s inputs sync on reopen.','預設顯示最快成熟的作物和剩餘輸入。最小化暫停動畫，關閉暫停提醒，重開補算當日輸入。'],
        ['铭牌可显示全田、最低或最快作物所需键数，按两页田地实际分摊计算。窗口最小化时继续同步成熟提醒。','Three dock formats account for shared growth. Harvest alerts keep updating while minimized.','銘牌可顯示全田、最低或最快作物所需鍵數，按兩頁田地實際分攤計算。視窗最小化時繼續同步成熟提醒。'],
        ['锁定田地和暂不可用的按钮会说明原因。功能说明新增等级与解锁表。','Locked plots and unavailable buttons explain why. Added a level guide.','鎖定田地和暫不可用的按鈕會說明原因。功能說明新增等級與解鎖表。'],
        ['收成卡新增图鉴、等级、解锁进度和奇遇统计。','Cards now show collections, level, unlocks and encounters.','收成卡新增圖鑑、等級、解鎖進度和奇遇統計。'],
        ['「我的桌宠」按品种和毛色绘制，新增逗猫棒和陪坐动作，移除田埂上的键盘。','My pet uses breed and coat colors with wand play and cozy sitting. No keyboard in the yard.','「我的桌寵」依品種和毛色繪製，新增逗貓棒和陪坐動作，移除田埂上的鍵盤。']
      ]
    },
    {
      version: '1.0.6',
      title: ['每日行情、作物杂交与四季限定','Markets, crosses and seasons','每日行情、作物雜交與四季限定'],
      changes: [
        ['消耗品可累计至 999 份，支持批量购买。瓢虫小队和双倍键数卡可单独开启自动使用。','Stack up to 999 consumables per type, buy in bulk and opt into automatic Ladybugs or Double keys.','消耗品可累計至 999 份，支援批量購買。瓢蟲小隊和雙倍鍵數卡可單獨開啟自動使用。'],
        ['新增永久储键罐。全部作物成熟后自动保存多余键入。修复连续成熟漏报、多块只报一块和入库后仍催收的问题。','New permanent Key jar for overflow. Fixed missed, incomplete and stale ripeness notices.','新增永久儲鍵罐。全部作物成熟後自動保存多餘鍵入。修復連續成熟漏報、多塊只報一塊和入庫後仍催收的問題。'],
        ['Lv.3 开启每日行情，18 种基础作物每天三涨两跌，按卖出时的价格结算。','Lv.3 unlocks daily prices. Three rise and two fall. Sale day sets the price.','Lv.3 開啟每日行情，18 種基礎作物每天三漲兩跌，按賣出時的價格結算。'],
        ['Lv.6 解锁四组杂交配方，收获相邻亲本可获得新品种。','Lv.6 unlocks four crosses from neighboring parent crops.','Lv.6 解鎖四組雜交配方，收穫相鄰親本可獲得新品種。'],
        ['Lv.10 解锁四季限定种子与花边。图鉴扩展到 26 种，新增育种家和四季花园成就。','Lv.10 unlocks seasonal seeds and borders. Collect 26 crops and two new awards.','Lv.10 解鎖四季限定種子與花邊。圖鑑擴展到 26 種，新增育種家和四季花園成就。']
      ]
    },
    {
      version: '1.0.5',
      title: ['动态小猫与操作说明','Animated cats and help','動態小貓與操作說明'],
      changes: [
        ['新增增产肥、双倍键数卡、奇遇铃、瓢虫小队和星光露。手账可接每日委托、佩戴徽章和查看升级奖励。','Five new items, daily quests, wearable badges and level rewards. See the journal.','新增增產肥、雙倍鍵數卡、奇遇鈴、瓢蟲小隊和星光露。手帳可接每日委託、佩戴徽章和查看升級獎勵。'],
        ['在设置中选择「我的桌宠」或「手绘小猫」。点田埂上的猫可随机换动作。','Choose My pet or Animated cat in Settings. Tap the cat to change its action.','在設定中選擇「我的桌寵」或「手繪小貓」。點田埂上的貓可隨機換動作。'],
        ['手绘猫新增追蝶、趴睡、舔爪、挠痒等七种动作，重画了身体和四肢。','The redrawn cat has seven actions, including chasing butterflies, napping, grooming and scratching.','手繪貓新增追蝶、趴睡、舔爪、搔癢等七種動作，重畫了身體和四肢。'],
        ['化肥用量与加成按作物调整。拿起化肥即可在田里预览用量和加成，小白菜 1 份加 17 个百分点。','Fertilizer costs and boosts vary by crop. Pick it up to preview both on plots. Pak Choi gains 17 percentage points for 1 unit.','化肥用量與加成依作物調整。拿起化肥即可在田裡預覽用量和加成，小白菜 1 份加 17 個百分點。'],
        ['设置新增可搜索的「功能操作说明」和按版本查看的「版本更新记录」。','Settings now includes a searchable guide and release history.','設定新增可搜尋的「功能操作說明」和按版本查看的「版本更新紀錄」。']
      ]
    },
    {
      version: '1.0.4',
      title: ['道具仓库与农场手账','Items and farm journal','道具倉庫與農場手帳'],
      changes: [
        ['从背包拿起种子或化肥，可跨页连续播种或施肥。用完自动放下，也可手动放下。新增土壤改良、庭院装饰和五种配色。','Use seeds or fertilizer across plots and pages until empty or put down. Added soil upgrades, decor and five palettes.','從背包拿起種子或化肥，可跨頁連續播種或施肥。用完自動放下，也可手動放下。新增土壤改良、庭院裝飾和五種配色。'],
        ['手账加入天气、访客订单、星光图鉴、成就与猫咪照料。收获挖宝和在线赠礼每天各一次。','Added weather, orders, star variants, achievements and cat care. Find treasure and receive a gift once each day.','手帳加入天氣、訪客訂單、星光圖鑑、成就與貓咪照料。收穫挖寶和線上贈禮每天各一次。'],
        ['好友可帮浇水，偷菜奖励每天最多三次。新增本地备份与保存失败重试。','Friends can water crops. Steal rewards are limited to three per day. Added local backup and save retries.','好友可幫澆水，偷菜獎勵每天最多三次。新增本機備份與儲存失敗重試。']
      ]
    },
    {
      version: '1.0.3',
      title: ['成长规则与好友串门','Growth and visits','成長規則與好友串門'],
      changes: [
        ['按键平分给生长中的田地，浇水改为每阶段一次。调整种子售价与商店解锁门槛。','Inputs are shared evenly. Water once per stage. Updated seed prices and shop unlocks.','按鍵平分給生長中的田地，澆水改為每階段一次。調整種子售價與商店解鎖門檻。'],
        ['新增鼠标点击成长开关、每日签到、桌宠铭牌和成熟气泡提醒。','Added optional click growth, daily check-in, a pet status badge and harvest alerts.','新增滑鼠點擊成長開關、每日簽到、桌寵銘牌和成熟氣泡提醒。'],
        ['可在 KuroCat 串门房间邀请对方、加好友、查看农场和偷菜。','Invite visitors, add friends, view farms and steal crops in KuroCat visit rooms.','可在 KuroCat 串門房間邀請對方、加好友、查看農場和偷菜。']
      ]
    }
  ];

  function historyTitle() {
    return tr('版本更新记录','Release history','版本更新紀錄');
  }

  function renderHistory(body,tabs) {
    setSheetTitle(historyTitle());
    if (body.querySelector('.release-history')) return;
    tabs.innerHTML = '<button class="tier-tab" data-guide-back>‹ ' + tr('返回设置','Settings','返回設定') + '</button>';
    function localized(words) { return escapeHtml(tr.apply(null,words)); }
    body.innerHTML = '<div class="farm-guide release-history">' + RELEASE_HISTORY.map(function(release,i) {
      return '<details' + (i===0?' open':'') + '><summary><span>v' + escapeHtml(release.version) +
        '</span>' + localized(release.title) + '</summary><ul>' + release.changes.map(function(item) {
          return '<li>' + localized(item) + '</li>';
        }).join('') + '</ul></details>';
    }).join('') + '</div>';
  }

  function guideTitle() {
    return tr('功能操作说明', 'How to play', '功能操作說明');
  }

  function guideTopics() {
    return [
      [tr('铭牌格式与后台提醒','Dock formats and alerts','銘牌格式與背景提醒'),
       tr('设置 → 铭牌提醒格式。全田显示全部健康作物成熟所需输入，最低显示首次可收所需输入，最快再标出作物名。三块各差 100 键时须输入 300 键。虫害田暂停，双倍卡按键盘估算。最小化窗口可保持同步，完全关闭会停止提醒，重开只补算当日输入。','Settings → Dock display. All counts every healthy crop, First counts input until the first harvest, First crop also names it. Three plots needing 100 each take 300 inputs. Pest plots pause. Boost estimates assume typing. Minimize to keep running. Closing stops alerts. Reopen to sync today’s inputs.','設定 → 銘牌提醒格式。全田顯示全部健康作物成熟所需輸入，最低顯示首次可收所需輸入，最快再標出作物名。三塊各差 100 鍵時須輸入 300 鍵。蟲害田暫停，雙倍卡按鍵盤估算。最小化視窗可保持同步，完全關閉會停止提醒，重開只補算當日輸入。')],
      [backgroundTitle(),backgroundHelp()],
      [tr('等级说明与解锁条件','Levels and unlocks','等級說明與解鎖條件'),
       tr('从 Lv.1 开始，每收获 5 茬升一级，490 茬满级 Lv.99。增产仍算一茬。Lv.3（10 茬）开行情，Lv.6（25 茬）开杂交，Lv.10（45 茬）开四季。商店时令、精细、珍稀分别需 15、50、125 茬。每级送种子，每 5 级送双倍卡，每 20 级及满级送 6 份增产肥。点天气看下级奖励。','Start at Lv.1. Every 5 harvests gain one level, capped at Lv.99 after 490 harvests. Double yield counts once. Market opens at 10, crosses at 25 and seasons at 45 harvests. Shop tiers unlock at 15, 50 and 125. Seeds each level, Double keys every 5 levels and 6 Yield fertilizer every 20 levels and at Lv.99. See the log for your next reward.','從 Lv.1 開始，每收穫 5 茬升一級，490 茬滿級 Lv.99。增產仍算一茬。Lv.3（10 茬）開行情，Lv.6（25 茬）開雜交，Lv.10（45 茬）開四季。商店時令、精細、珍稀分別需 15、50、125 茬。每級送種子，每 5 級送雙倍卡，每 20 級及滿級送 6 份增產肥。點天氣看下級獎勵。')],
      [tr('新版收成卡与奇遇统计','Cards and encounter counts','新版收成卡與奇遇統計'),
       tr('点底栏收成卡，查看 12 块田、26 种图鉴、星光收藏、等级解锁进度及今日和累计奇遇，可保存或复制。旧存档仅保留最近 8 条奇遇，累计从保留记录开始统计。','Open the card in the bottom bar to view 12 plots, 26 crops, stars, level unlocks and daily and total encounters. Save or copy it. Old saves contribute only the last 8 recorded events.','點底欄收成卡，查看 12 塊田、26 種圖鑑、星光收藏、等級解鎖進度及今日和累計奇遇，可儲存或複製。舊存檔僅保留最近 8 條奇遇，累計從保留記錄開始統計。')],
      [tr('道具累计与自动使用','Item stacks and automatic use','道具累計與自動使用'),
       tr('消耗品每种最多存 999 份，跨天保留。打开背包 → 道具仓库，在瓢虫小队、双倍键数卡下方分别开启自动使用。默认关闭，不自动花金币。开启瓢虫时若已有虫害会立即用 1 队，清除两页虫害，之后每次出现虫害再用 1 队。双倍卡在有作物可加速且有新键入时开启，每天最多 1 张，余额不叠加。缺货暂停，补货后恢复。',
       'Store up to 999 of each consumable across days. In Bag → Items enable each switch separately. Both start off and never buy items. Ladybugs use one squad to clear both pages on each infestation, including existing pests. Double keys starts on a growth-eligible keystroke, once daily without stacking. Empty items resume on restock.',
       '消耗品每種最多存 999 份，跨天保留。打開背包 → 道具倉庫，在瓢蟲小隊、雙倍鍵數卡下方分別開啟自動使用。預設關閉，不自動花金幣。開啟瓢蟲時若已有蟲害會立即用 1 隊，清除兩頁蟲害，之後每次出現蟲害再用 1 隊。雙倍卡在有作物可加速且有新鍵入時開啟，每天最多 1 張，餘額不疊加。缺貨暫停，補貨後恢復。')],
      [tr('储键罐与成熟提醒','Key jar and harvest alerts','儲鍵罐與成熟提醒'),
       tr('商店 → 道具花 60 G 购买储键罐，容量 600 键。另花 90 G、150 G 依次扩至 1200、2400 键。两页至少种一块且全部成熟时，自动存入多余键盘输入，鼠标和加成不计。每天最多存一罐，余额跨日。重新播种后到背包 → 道具仓库，释放 100 键或全部可用键数，按需扣除。短时间成熟会合并提醒，桌宠铭牌显示可收数量。','Shop → Items. Buy a 600-key jar for 60 G. Upgrade to 1200 for 90 G, then 2400 for 150 G. All planted crops on both pages must be ripe. Only real excess keystrokes count. One jar per day, balance carries over. After planting, use 100 or all usable keys in Bag → Items. Nearby harvest alerts are grouped.','商店 → 道具花 60 G 購買儲鍵罐，容量 600 鍵。另花 90 G、150 G 依次擴至 1200、2400 鍵。兩頁至少種一塊且全部成熟時，自動存入多餘鍵盤輸入，滑鼠和加成不計。每天最多存一罐，餘額跨日。重新播種後到背包 → 道具倉庫，釋放 100 鍵或全部可用鍵數，按需扣除。短時間成熟會合併提醒，桌寵銘牌顯示可收數量。')],
      [tr('Lv.3 · 每日行情','Lv.3 · Daily market','Lv.3 · 每日行情'),
       tr('点天气 → 行情。每天本地零点，18 种基础作物中有 3 种涨价、2 种降价，每份变动 1～3 G。手动出售按卖出日结算，自动出售按收获时结算。种子、肥料、好友奖励和特殊作物不跟涨跌。','Weather → Market. At local midnight three of 18 basics rise and two fall by 1–3 G. Stored crops use the sale day, auto sales use harvest time. Seeds, fertilizer, friend rewards and special crops stay fixed.','點天氣 → 行情。每天本地零點，18 種基礎作物中有 3 種漲價、2 種降價，每份變動 1～3 G。手動出售按賣出日結算，自動出售按收穫時結算。種子、肥料、好友獎勵和特殊作物不跟漲跌。')],
      [tr('Lv.6 · 杂交育种','Lv.6 · Crossbreeding','Lv.6 · 雜交育種'),
       tr('手账 → 杂交查看配方。同页上下左右相邻，另一株健康且进度至少 50%，收获带 🧬 的成熟田即可尝试。每株只参与一次，成功率 35%，同配方连续失败两次后必得。每天最多获得两颗种子。','Log → Cross. Harvest a 🧬 crop beside a healthy matching parent at least 50% grown. Same page, no diagonals. Each plant pairs once. 35% chance, guaranteed after two misses per recipe. Two seeds a day.','手帳 → 雜交查看配方。同頁上下左右相鄰，另一株健康且進度至少 50%，收穫帶 🧬 的成熟田即可嘗試。每株只參與一次，成功率 35%，同配方連續失敗兩次後必得。每天最多獲得兩顆種子。')],
      [tr('Lv.10 · 四季限定','Lv.10 · Seasonal seeds','Lv.10 · 四季限定'),
       tr('手账或商店 → 四季。春季 3～5 月，夏季 6～8 月，秋季 9～11 月，冬季 12～2 月。每日限购当季种子 3 颗，换季后仍可播种。收获后回四季页启用花边。','Open Seasons in Log or Shop. Spring starts in March, summer in June, autumn in September and winter in December. Buy up to three in-season seeds daily. Plant anytime. Harvest to unlock matching borders.','手帳或商店 → 四季。春季 3～5 月，夏季 6～8 月，秋季 9～11 月，冬季 12～2 月。每日限購當季種子 3 顆，換季後仍可播種。收穫後回四季頁啟用花邊。')],
      [tr('田埂小猫','Farm cat','田埂小貓'),
       tr('设置 → 田埂小猫。「我的桌宠」按品种和毛色重绘，不显示键盘，还会盯着逗猫棒蓄力扑击、安静陪坐。自定义外观仅近似取色，配饰不随身。两种模式都会追蝶、散步、打盹、舔爪、挠痒和伸懒腰。点猫换动作。系统开启减少动态效果时，点击才播放。',
          'Settings → Farm cat. My pet uses a keyboard-free illustration inspired by breed and coat. It tracks and pounces on a wand and sits beside you. Custom colors are approximate and accessories are omitted. Both modes walk, chase butterflies, nap, groom, scratch and stretch. Tap to change actions. Reduced motion requires a tap.',
          '設定 → 田埂小貓。「我的桌寵」依品種和毛色重繪，不顯示鍵盤，還會盯著逗貓棒蓄力撲擊、安靜陪坐。自訂外觀僅近似取色，配飾不隨身。兩種模式都會追蝶、散步、打盹、舔爪、搔癢和伸懶腰。點貓換動作。系統開啟減少動態效果時，點擊才播放。')],
      [tr('增产肥与双倍键数卡','Yield fertilizer and Double keys','增產肥與雙倍鍵數卡'),
       tr('商店买入后到背包 → 道具仓库使用，每种每天一次。拿起增产肥点健康、生长中且未施肥的田，消耗 5～83 份，每份 1 G。收获多一份，等级和挖宝只计一茬。双倍键数卡让接下来 200 次有效键入双倍生长，鼠标不加倍，空田和虫害停长时保留余额，跨日有效。','Shop → Bag → Items. Each once daily. Use 5–83 units at 1 G each on a growing, healthy, unfed crop for an extra portion. Counts as one harvest. Double keys doubles growth for 200 active keystrokes. Clicks excluded. Unused charges carry over.','商店買入後到背包 → 道具倉庫使用，每種每天一次。拿起增產肥點健康、生長中且未施肥的田，消耗 5～83 份，每份 1 G。收穫多一份，等級和挖寶只計一茬。雙倍鍵數卡讓接下來 200 次有效鍵入雙倍生長，滑鼠不加倍，空田和蟲害停長時保留餘額，跨日有效。')],
      [tr('奇遇铃、瓢虫小队与星光露','Lucky bell, Ladybug squad and Star dew','奇遇鈴、瓢蟲小隊與星光露'),
       tr('奇遇铃和星光露每天各一次。奇遇铃增加一次独立奇遇，不占用免费机会。瓢虫小队清除全场虫害。星光露随机让一株生长中的普通作物变异，优先补缺，收获后记入图鉴。没有有效目标不扣道具。','Bell and dew once daily. Ring for an extra event, clear all pests or turn a random growing crop into a star variant. Missing entries take priority. Harvest to register. No valid target costs nothing.','奇遇鈴和星光露每天各一次。奇遇鈴增加一次獨立奇遇，不占用免費機會。瓢蟲小隊清除全場蟲害。星光露隨機讓一株生長中的普通作物變異，優先補缺，收穫後記入圖鑑。沒有有效目標不扣道具。')],
      [tr('每日委托、徽章和升级奖励','Quests, badges and level rewards','每日委託、徽章和升級獎勵'),
       tr('点天气打开手账，每天选一条路线，接取后计数。播种和收获要求不同品种，浇水含猫咪和好友帮助。各路线完成 1、3、7 天解锁三阶徽章，可切换或摘下。每收 5 茬升一级，送种子，逢 5 级加送双倍键数卡，逢 20 级和 99 级再送增产肥 6 份。老存档自动补发。','Open the weather journal and choose a route daily. Plant or harvest different varieties, or water with friends and your cat. Badge tiers unlock at 1, 3 and 7 completions. Every 5 harvests earn a level and seed. Every fifth level adds Double keys. Every 20th and Lv.99 add 6 Yield fertilizer. Old saves catch up automatically.','點天氣打開手帳，每天選一條路線，接取後計數。播種和收穫要求不同品種，澆水含貓咪和好友幫助。各路線完成 1、3、7 天解鎖三階徽章，可切換或摘下。每收 5 茬升一級，送種子，逢 5 級加送雙倍鍵數卡，逢 20 級和 99 級再送增產肥 6 份。舊存檔自動補發。')],
      [tr('第一次播种与开地','Planting and plots','第一次播種與開地'),
       tr('点空地选种子，或从「背包 → 种子」拿起种子，连续点击绿框空地。底部显示余量，翻页或种满也会继续拿着。用完自动放下，或按 Esc、点右键或底部「放下」。前三块田免费，点锁定田地依次用金币解锁，共两页 12 块。',
          'Choose a seed on an empty plot, or pick it up in Bag → Seeds and click green plots across pages. The count appears below. Keep planting until empty or use Esc, right-click or Put down. The first three plots are free. Unlock the remaining plots in order with gold. There are 12 on two pages.',
          '點空地選種子，或從「背包 → 種子」拿起種子，連續點擊綠框空地。底部顯示餘量，翻頁或種滿也會繼續拿著。用完自動放下，或按 Esc、點右鍵或底部「放下」。前三塊田免費，點鎖定田地依序用金幣解鎖，共兩頁 12 塊。')],
      [tr('生长速度与鼠标点击','Growth and clicks','生長速度與滑鼠點擊'),
       tr('新增按键平分给生长中且无虫的作物。设置中开启「计入点击」后，新点击也算一次输入。生长节奏越小，成熟所需输入越少。调节时保留当前百分比。',
          'New keystrokes are shared across healthy growing crops. Enable clicks in Settings to count future clicks too. A lower pace requires fewer inputs. Changing pace keeps the current percentage.',
          '新增按鍵平分給生長中且無蟲的作物。設定中開啟「計入點擊」後，新點擊也算一次輸入。生長節奏越小，成熟所需輸入越少。調整時保留目前百分比。')],
      [tr('浇水、驱虫与改良土壤','Water, pests and soil','澆水、驅蟲與改良土壤'),
       tr('苗、叶、花三个阶段各可免费浇一次，每次加 9 个百分点。遇虫先点虫子恢复生长。商店 → 道具中花 60 G 改良一块田，可立即除虫并持续防虫。',
          'Water once in each of three growth stages for +9 percentage points each time. Tap pests to resume growth. In Shop → Items, spend 60 G per plot to clear pests and prevent them on future crops.',
          '苗、葉、花三個階段各可免費澆一次，每次加 9 個百分點。遇蟲先點蟲子恢復生長。商店 → 道具中花 60 G 改良一塊田，可立即除蟲並持續防蟲。')],
      [tr('化肥怎么买、怎么用？','Buying and using fertilizer','化肥怎麼買、怎麼用？'),
       tr('农场商店 → 道具购买，1 G 一份，最多存 999 份。在「背包 → 道具仓库」拿起化肥，可跨页连续施肥。用完自动放下，达到每日上限或暂无合适田地时仍可点底部「放下」。田地标出用量与加成，按品种消耗 1～8 份，增加 8～17 个百分点。小白菜用 1 份，进度从 30% 升至 47%，原价卖出扣除种子和肥料后净赚 3 G。仅限进度 ≤80% 的健康作物，每茬一次，每天全场最多三次。',
          'Buy in Shop → Items for 1 G per unit, up to 999. Pick up fertilizer in Bag → Items. Keep it across pages until empty or put down, even at the daily limit. Plots show cost (1–8 units) and gain (8–17 percentage points). One unit takes Pak Choi from 30% to 47%, leaving 3 G at base price after seed and fertilizer. Healthy crops at 80% or less only. Once per crop, three times per day across the farm.',
          '農場商店 → 道具購買，1 G 一份，最多存 999 份。在「背包 → 道具倉庫」拿起化肥，可跨頁連續施肥。用完自動放下，達到每日上限或暫無合適田地時仍可點底部「放下」。田地標出用量與加成，依品種消耗 1～8 份，增加 8～17 個百分點。小白菜用 1 份，進度從 30% 升至 47%，原價賣出扣除種子和肥料後淨賺 3 G。僅限進度 ≤80% 的健康作物，每茬一次，每天全場最多三次。')],
      [tr('收获、卖出与解锁种子','Harvest, sell and unlock seeds','收穫、賣出與解鎖種子'),
       tr('点成熟田或「一键收获」。手动模式在「背包 → 仓库」卖出，自动模式收获时直接换金币。累计收获 15、50、125 次依次解锁时令、精细和珍稀种子。点底栏「收成卡」可保存或复制图片。',
          'Tap a ripe plot or harvest all. Sell in Bag → Storage, or enable auto-sell to earn gold immediately. Harvest 15, 50 and 125 times for new seed tiers. Use the harvest card to save or copy a picture.',
          '點成熟田或「一鍵收穫」。手動模式在「背包 → 倉庫」賣出，自動模式收穫時直接換金幣。累計收穫 15、50、125 次依序解鎖時令、精細和珍稀種子。點底欄「收成卡」可儲存或複製圖片。')],
      [tr('手账、订单与猫咪照料','Journal, orders and care','手帳、訂單與貓咪照料'),
       tr('点左上角天气打开手账。收获订单作物自动盖章，收成保留。猫咪默认每天照料一次，优先驱虫，雨天和完成订单各多一次。可在手账关闭照料。播种有 5% 概率出现星光变异，收获后点亮图鉴。',
          'Tap the weather to open the journal. Harvest the requested crop for a stamp and keep the crop. The cat helps once daily, pests first. Rain and a completed order each add one turn. Toggle care here. Star variants have a 5% chance at planting and enter the collection at harvest.',
          '點左上角天氣打開手帳。收穫訂單作物自動蓋章，收成保留。貓咪預設每天照料一次，優先驅蟲，雨天和完成訂單各多一次。可在手帳關閉照料。播種有 5% 機率出現星光變異，收穫後點亮圖鑑。')],
      [tr('签到、挖宝与赠礼','Check-in, treasures and gifts','簽到、挖寶與贈禮'),
       tr('每日点签到领 2～5 G。收获有 20% 概率挖宝，最晚第六茬触发。窗口累计可见约 5～20 分钟可收到礼物。两类奇遇每天各一次，每次得化肥两份或入门种子一颗，记录见手账。',
          'Check in daily for 2–5 G. Treasure has a 20% chance per harvest, guaranteed by the sixth. A gift arrives after about 5–20 visible minutes. Each event occurs once daily and gives two fertilizer units or one starter seed. See the journal for details.',
          '每日點簽到領 2～5 G。收穫有 20% 機率挖寶，最晚第六茬觸發。視窗累計可見約 5～20 分鐘可收到禮物。兩類奇遇每天各一次，每次得化肥兩份或入門種子一顆，紀錄見手帳。')],
      [tr('配色与庭院装饰','Colors and decor','配色與庭院裝飾'),
       tr('背包 → 道具仓库可免费换色。商店 → 道具可购买郁金香花径、暖光灯会或星月花园。已购装饰可收起和重复布置，不增加产量。',
          'Change colors for free in Bag → Items. Buy tulips, lanterns or the moon garden in Shop → Items. Equip or remove owned decor freely. Decor does not affect yield.',
          '背包 → 道具倉庫可免費換色。商店 → 道具可購買鬱金香花徑、暖光燈會或星月花園。已購裝飾可收起和重複布置，不增加產量。')],
      [tr('串门、帮浇水与偷菜','Visiting, watering and stealing','串門、幫澆水與偷菜'),
       tr('先进入 KuroCat 串门房间，再点农场右上角好友按钮邀请对方。成为好友后可帮浇水，与主人和猫咪共用阶段次数。每块成熟田每茬可偷一次，每天最多领三次奖励，主人不损失收成。',
          'Enter a KuroCat visit room, then invite the other player via the friends button. Friends can water using the same stage allowance as the owner and cat. Steal once per ripe crop, up to three rewards a day. The owner keeps the harvest.',
          '先進入 KuroCat 串門房間，再點農場右上角好友按鈕邀請對方。成為好友後可幫澆水，與主人和貓咪共用階段次數。每塊成熟田每茬可偷一次，每天最多領三次獎勵，主人不損失收成。')],
      [tr('保存失败与重置风险','Save errors and reset','儲存失敗與重設風險'),
       tr('进度自动保存在本机。写入失败时点提示重试。读档失败时请保留原数据，重新打开技能。重置农场会清空田地、金币和已购道具，卸载技能会删除本地存档。更新前请勿卸载。',
          'Progress saves locally. Tap a write error to retry. If loading fails, keep the data and reopen the skill. Reset clears the farm, gold and purchases. Uninstalling deletes local saves. Keep the skill installed when updating.',
          '進度自動儲存在本機。寫入失敗時點提示重試。讀檔失敗時請保留原資料，重新開啟技能。重設農場會清空田地、金幣和已購道具，解除安裝會刪除本機存檔。更新前請勿解除安裝。')]
    ];
  }

  function renderGuide(body,tabs) {
    setSheetTitle(guideTitle());
    if (body.querySelector('.farm-guide')) return; // Keep reading position during activity ticks.
    tabs.innerHTML = '<button class="tier-tab" data-guide-back>‹ ' + tr('返回设置','Settings','返回設定') +
      '</button><input type="search" id="guide-search" aria-label="' + guideTitle() + '" placeholder="' +
      tr('搜索玩法，如化肥、串门','Search topics','搜尋玩法，如化肥、串門') + '">';
    body.innerHTML = '<div class="farm-guide">' + guideTopics().map(function(row,i) {
      return '<details' + (i===0?' open':'') + '><summary><span>' + (i===0?'v'+GUIDE_VERSION:String(i).padStart(2,'0')) +
        '</span>' + escapeHtml(row[0]) + '</summary><p>' + escapeHtml(row[1]) + '</p></details>';
    }).join('') + '<p id="guide-none" hidden>' + tr('没找到相关说明，试试其他关键词。','No results. Try another word.','找不到相關說明，試試其他關鍵字。') + '</p></div>';
    $('guide-search').addEventListener('input',function(){
      var q=this.value.trim().toLowerCase(), hits=0;
      body.querySelectorAll('details').forEach(function(d,i){
        d.hidden = !d.textContent.toLowerCase().includes(q);
        d.open = q ? !d.hidden : i===0;
        if (!d.hidden) hits++;
      });
      $('guide-none').hidden=hits>0;
      body.scrollTop=0;
    });
  }

  function renderSettings(body) {
    var langHtml = '';
    [['auto', 'langAuto'], ['zh-CN', 'langZh'], ['zh-TW', 'langZhTw'], ['en-US', 'langEn']].forEach(function (pair) {
      langHtml += '<button type="button" class="tier-tab' + (state.lang === pair[0] ? ' is-active' : '') +
        '" data-lang="' + pair[0] + '">' + pack(pair[1]) + '</button>';
    });
    var paceNow = state.paceMul.toFixed(2) + '×';
    var html = '<button class="guide-entry" data-guide><strong>📖　' + guideTitle() +
      '</strong><span>v' + GUIDE_VERSION + '　›</span></button>' +
      '<button class="guide-entry history-entry" data-history><strong>📋　' + historyTitle() +
      '</strong><span>v' + RELEASE_HISTORY[0].version + '　›</span></button>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🌏 ' + pack('language') + '</div>';
    html += '<div class="setting-actions" style="margin-top:0">' + langHtml + '</div>';
    html += '</div>'+dockSettings();

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🐾 ' + tr('田埂小猫','Farm cat','田埂小貓') + '</div>' +
      '<div class="setting-actions">' + [tr('我的桌宠','My pet','我的桌寵'),tr('手绘小猫','Animated cat','手繪小貓')].map(function(label,i) {
        var active = !!state.drawnCat === !!i;
        return '<button class="tier-tab' + (active?' is-active':'') + '" data-actor="'+i+'" aria-pressed="'+active+'">'+label+'</button>';
      }).join('') + '</div><div class="setting-desc">' +
      tr('「我的桌宠」按品种和毛色重绘，新增逗猫棒与陪坐。自定义外观仅近似取色，不含配饰。点猫换动作。','My pet matches breed and coat, with wand play and cozy sitting. Custom colors are approximate. No accessories. Tap to switch actions.','「我的桌寵」依品種和毛色重繪，新增逗貓棒與陪坐。自訂外觀僅近似取色，不含配飾。點貓換動作。') +
      '</div></div><div class="setting-block">';
    html += '<div class="setting-title">📦 ' + pack('stockTitle') + '</div>';
    html += sellModeButtons();
    html += '<div class="setting-desc" style="margin-top:6px">' + pack('sellModeHint') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🌾 ' + pack('paceTitle') +
      '<span class="pace-now" id="pace-now">' + paceNow + '</span></div>';
    html += '<input class="pace-slider" id="pace-slider" type="range" min="' + PACE_MIN + '" max="' + PACE_MAX +
      '" step="' + PACE_STEP + '" value="' + state.paceMul + '" aria-label="' + pack('paceTitle') + '">';
    html += '<div class="pace-scale"><span>' + pack('paceFast') + ' ' + PACE_MIN + '×</span>' +
      '<span>' + pack('paceStd') + ' 1×</span>' +
      '<span>' + pack('paceSlow') + ' ' + PACE_MAX + '×</span></div>';
    html += '<div class="setting-desc" style="margin-top:6px">' + pack('paceNote') + '</div>';
    html += '<div class="setting-desc" style="margin-top:4px">' + pack(state.includeClicks ? 'growNoteInput' : 'growNote') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🖱️ ' + pack('clickGrowthTitle') + '</div>';
    html += '<div class="sell-mode">' +
      '<button type="button" class="sell-mode-btn' + (state.includeClicks ? '' : ' is-active') + '" data-include-clicks="off" aria-pressed="' + (!state.includeClicks) + '">' + pack('clickGrowthOff') + '</button>' +
      '<button type="button" class="sell-mode-btn' + (state.includeClicks ? ' is-active' : '') + '" data-include-clicks="on" aria-pressed="' + state.includeClicks + '">' + pack('clickGrowthOn') + '</button>' +
      '</div>';
    html += '<div class="setting-desc" style="margin-top:6px">' + pack('clickGrowthNote') + '</div>';
    html += '<div class="setting-desc" style="margin-top:4px">' + pack('clickStats', {
      keys: formatNum(state.lastKeys),
      clicks: formatNum(state.todayClicks)
    }) + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🌾 '+tr('成熟提醒','Harvest alerts','成熟提醒')+'</div><div class="setting-desc">'+
      tr('成熟时自动提醒，连续成熟合并显示地块编号。桌宠铭牌显示可收数量。','Automatic grouped alerts show plot numbers. The dock counts ripe crops.','成熟時自動提醒，連續成熟合併顯示地塊編號。桌寵銘牌顯示可收數量。')+'</div></div><div class="setting-block">';
    html += '<div class="setting-title">⏰ ' + pack('reminderTitle') + '</div>';
    html += '<div class="setting-desc">' + pack('reminderDesc') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🖼️ ' + pack('card') + '</div>';
    html += '<div class="setting-desc">' + pack('cardHint') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-actions" style="margin-top:0">';
    html += '<button type="button" class="setting-btn" data-source="1">' + pack('source') + '</button>';
    html += '<button type="button" class="setting-btn danger" data-reset="1">' + pack('reset') + '</button>';
    html += '</div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🔒</span><span>' + pack('privacy') + '</span></div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🐾</span><span>KCS-CAT-FARM · v' + VERSION + ' · MIT</span></div>';
    html += '</div>';
    body.innerHTML = html;
  }

  function renderCard(body) {
    var url = state.cardDataUrl || '';
    var html = '';
    html += '<div class="card-preview-wrap">';
    if (url) {
      html += '<img class="card-preview" src="' + url + '" alt="harvest card" />';
    } else {
      html += '<div class="empty-hint">' + pack('cardTitle') + '…</div>';
    }
    html += '</div>';
    html += '<div class="setting-actions">';
    html += '<button type="button" class="setting-btn" data-card-save="1">' + pack('save') + '</button>';
    html += '<button type="button" class="setting-btn" data-card-copy="1">' + pack('copy') + '</button>';
    html += '</div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🔒</span><span>' + pack('privacy') + '</span></div>';
    body.innerHTML = html;
  }

  /* ----------------------------------------------------------
   * 8. 收成卡（Canvas 1080×1540）
   * -------------------------------------------------------- */

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('image'));
      };
      img.src = src;
    });
  }

  // Paint all state-dependent values synchronously, then composite the local artwork.
  function buildCard() {
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1540;
    var ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve('');
    var dark='#25473b', green='#48825c', muted='#706b5b', amber='#a5641c', ivory='#fffdf6';
    var pictures=[];
    function block(x,y,w,h,r,color) {
      ctx.fillStyle=color;
      roundRect(ctx,x,y,w,h,r);
      ctx.fill();
    }
    function text(value,x,y,size,color,max,align) {
      ctx.textAlign=align||'left';
      ctx.fillStyle=color;
      ctx.font='700 '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(String(value),x,y,max);
    }
    function bar(x,y,w,h,progress,color) {
      block(x,y,w,h,h/2,'#e3e5d6');
      if(progress>0) block(x,y,w*clamp(progress,0,1),h,h/2,color);
    }
    function svgUrl(svg) {
      return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    }
    function picture(url,x,y,size,opacity,fallback) {
      var work=loadImage(url);
      if(fallback) work=work.catch(function(){return loadImage(fallback);});
      pictures.push(work.then(function(img) {
        var ratio=Math.min(size/img.width,size/img.height);
        var w=img.width*ratio,h=img.height*ratio;
        ctx.save();
        ctx.globalAlpha=opacity;
        ctx.drawImage(img,x-w/2,y-h/2,w,h);
        ctx.restore();
      }).catch(function(){}));
    }
    var date=todayIso(), lv=levelOf(), book=state.journal.book, g=giftDay();
    var seen=Object.keys(book), rare=seen.filter(function(k){return book[k]===2;}).length;
    var encounters=g.date===date ? Number(g.found)+Number(g.received) : 0;
    if(state.kit.used.lucky===date) encounters++;
    var special=CROPS.slice(18);
    var count=function(list){return list.filter(function(c){return !!book[c.id];}).length;};
    var hybrids=count(special.slice(0,4)), seasonal=count(special.slice(4));
    var features=[
      [3,tr('每日行情','Market')],
      [6,tr('作物杂交','Crosses','作物雜交')],
      [10,tr('四季限定','Seasons')]
    ];
    var seedTiers=TIERS.filter(tierUnlocked).length;
    var grad=ctx.createLinearGradient(0,0,980,1540);
    grad.addColorStop(0,'#fff3d7');
    grad.addColorStop(1,'#e2eedb');
    block(0,0,1080,1540,0,grad);
    block(28,28,1024,258,40,dark);
    text('KUROCAT    /    '+pack('cardTitle'),74,88,29,'#f4cd84',640);
    text((state.petName||'KuroCat')+pack('farmSuffix'),72,163,58,ivory,650);
    text(date+'    ·    '+skyLabel(),74,223,30,'#dbeccf',630);
    block(763,45,224,224,112,'#ffe3a9');
    var fallback=svgUrl(FALLBACK_CAT_SVG);
    picture(state.petImg||fallback,875,158,204,1,state.petImg?fallback:null);

    function heading(label,right,y) {
      text(label,50,y,35,dark,420);
      text(right,1030,y,26,green,536,'right');
    }
    function metric(i,label,value,color) {
      var x=28+i*259;
      block(x,306,247,128,25,ivory);
      text(label,x+123,352,25,muted,218,'center');
      text(value,x+123,404,38,color,216,'center');
    }
    metric(0,tr('持有金币','Balance','持有金幣'),formatNum(state.gold)+' G',amber);
    metric(1,tr('累计收获','Harvests','累計收穫'),formatNum(state.harvested),dark);
    metric(2,state.includeClicks?tr('今日输入','Inputs today','今日輸入'):tr('今日键入','Keys today','今日鍵入'),formatNum(state.todayKeys),dark);
    metric(3,tr('今日奇遇','Events today'),encounters,green);

    block(28,458,1024,240,32,ivory);
    text('Lv.'+lv,65,525,44,dark,155);
    text(lv===99 ? tr('已满级','Max level','已滿級') :
      tr('再收 ','Harvest ','再收 ')+(5-state.harvested%5)+tr(' 茬升至 ',' more for ',' 茬升至 ')+'Lv.'+(lv+1),245,515,27,dark,390);
    bar(245,532,385,12,lv===99 ? 1 : state.harvested%5/5,green);
    text(tr('种子档位 ','Seed tiers ','種子檔位 ')+seedTiers+'/'+TIERS.length,1007,521,27,amber,310,'right');
    features.forEach(function(entry,i){
      var unlocked=lv>=entry[0], x=60+i*325;
      block(x,573,310,91,18,unlocked?'#e2efdb':'#f2eee2');
      text('Lv.'+entry[0]+'  '+entry[1],x+155,611,26,unlocked?dark:muted,297,'center');
      text(unlocked?tr('已解锁','Unlocked','已解鎖'):tr('还差 ','Need ','還差 ')+
        ((entry[0]-1)*5-state.harvested)+tr(' 茬',' harvests'),x+155,644,22,unlocked?green:muted,280,'center');
    });

    heading(tr('收获图鉴','Collection','收穫圖鑑')+'   '+seen.length+'/'+CROPS.length,
      tr('星光品种 ','Star variants ','星光品種 ')+rare+'    ·    '+tr('订单印章 ','Stamps ','訂單印章 ')+formatNum(state.journal.stamps),758);
    [hybrids,seasonal].forEach(function(n,i){
      var x=28+519*i;
      block(x,783,505,186,26,ivory);
      text(i?tr('四季限定','Seasonal'):tr('杂交品种','Hybrids','雜交品種'),x+26,827,28,dark,240);
      var title=i?tr('四季花园','Four seasons','四季花園'):tr('育种家','Breeder','育種家');
      text(n===4?'★ '+title:n+'/4',x+478,827,25,n===4?amber:green,207,'right');
    });
    special.forEach(function(c,i){
      var x=101+(i%4)*119+(i>=4?519:0);
      picture(svgUrl(specialFruit(c.id)),x,879,78,book[c.id]?1:0.23);
      text(cropName(c),x,944,22,book[c.id]?dark:'#8b8779',109,'center');
    });

    heading(tr('田地近况','My plots','田地近況'),tr('已开地 ','Open ','已開地 ')+state.plotsUnlocked+'/'+FIELD_COUNT+
      '    ·    '+pack('statusMature')+' '+countMature(),1030);
    state.fields.forEach(function(f,i){
      var x=28+(i%4)*259,y=1053+Math.floor(i/4)*102;
      var locked=i>=state.plotsUnlocked, c=locked?null:CROP_MAP[f.cropId];
      var ratio=c?clamp(f.g/needOf(c),0,1):0;
      block(x,y,247,91,19,locked?'#eeeadd':ratio>=1?'#ffedc1':ivory);
      text('#'+(i+1),x+15,y+36,21,muted,48);
      text(locked?pack('lockedPlot'):c?cropName(c):pack('empty'),x+226,y+36,25,c?dark:muted,159,'right');
      if(c) {
        bar(x+16,y+60,132,11,ratio,f.pest?'#c26147':ratio>=1?'#dc9c3c':green);
        text(f.pest?pack('statusPest'):Math.floor(ratio*100)+'%',x+227,y+73,22,f.pest?'#a4412b':dark,74,'right');
      } else text(locked?'–':'+',x+124,y+75,30,muted,60,'center');
    });

    text(pack('totalEarned',{n:formatNum(state.earned)}),47,1408,28,dark,488);
    text(tr('累计记录奇遇 ','Recorded events ','累計記錄奇遇 ')+formatNum(g.total),1033,1408,28,dark,485,'right');
    text(g.legacy?tr('累计次数包含旧存档保留的奇遇，最多补入 8 条。','Earlier saves count only the last 8 retained events plus new ones.','累計次數包含舊存檔保留的奇遇，最多補入 8 條。'):
      tr('浅色图标表示尚未收获的品种。','Faded crops have not been harvested yet.','淺色圖標表示尚未收穫的品種。'),47,1456,23,muted,982);
    text('KuroCat   /   KCS-CAT-FARM   ·   v'+VERSION,47,1503,22,green,985);
    return Promise.all(pictures).then(function(){return canvas.toDataURL('image/png');});
  }

  function openCardSheet() {
    openSheet('card');
    var body = $('sheet-body');
    if (body) body.innerHTML = '<div class="empty-hint">' + pack('cardTitle') + '…</div>';
    buildCard().then(function (url) {
      state.cardDataUrl = url;
      if (state.sheet === 'card') renderSheet();
    }).catch(function () {
      toast(pack('cardFailed'));
    });
  }

  function exportCard(kind) {
    var ks = window.KuroSkill;
    if (!ks || !ks.image) {
      toast(pack('noExport'));
      return;
    }
    var url = state.cardDataUrl;
    var work = url ? Promise.resolve(url) : buildCard();
    Promise.resolve(work).then(function (dataUrl) {
      state.cardDataUrl = dataUrl;
      if (kind === 'copy') {
        if (typeof ks.image.copyPng !== 'function') {
          toast(pack('noExport'));
          return null;
        }
        return Promise.resolve(ks.image.copyPng(dataUrl)).then(function () {
          toast(pack('cardCopied'));
        });
      }
      if (typeof ks.image.savePng !== 'function') {
        toast(pack('noExport'));
        return null;
      }
      var fname = 'KuroCat-Farm-' + todayIso() + '.png';
      return Promise.resolve(ks.image.savePng(dataUrl, fname)).then(function () {
        toast(pack('cardSaved'));
      });
    }).catch(function () {
      toast(pack('cardFailed'));
    });
  }

  /* ----------------------------------------------------------
   * 9. 猫咪演员（纯 CSS/JS 动画，无额外权限）
   * -------------------------------------------------------- */

  function catSay(text) {
    if (!text) return;
    var bubble = $('cat-bubble');
    if (!bubble) return;
    bubble.textContent = text;
    setHidden(bubble, false);
    if (state.catSayTimer) clearTimeout(state.catSayTimer);
    state.catSayTimer = setTimeout(function () {
      setHidden(bubble, true);
    }, 2600);
  }

  // Local farm animation. No pose calls to the desktop pet.
  var customCoat = null, petRevision = 0;
  var yardCat = (function () {
    var canvas, ctx, actor, frame, last, layout, reduced;
    var time = 0.6, elapsed = 0, action = 'watch', duration = 2.2;
    var position = 0.48, origin = position, destination = position, facing = 1;
    var actions = [], manual = false;
    var lengths = { chase: 5.3, sleep: 8, lick: 4.6, scratch: 4.1, walk: 4.7, stretch: 3.8, watch: 2.5, wand: 5.4, sit: 6.4 };
    var palettes = {
      black: ['#37334c','#242238','#ffdf81'], tuxedo: ['#302d3e','#1e1c30','#9ae2b1'],
      white: ['#fffaf3','#c9bcbc','#8aceda'], gray: ['#858798','#5e6073','#fad579'],
      orange: ['#f5ad5d','#b9683b','#add878'], calico: ['#fff2d9','#453844','#adce79'],
      cream: ['#f6dcab','#cc955f','#93c6cb'], brown: ['#986445','#653928','#ffdc85'],
      siamese: ['#e3c6a7','#614b4c','#8ad9ff'], ragdoll: ['#fff5eb','#90807c','#89cefa']
    };
    function ease(v) { v = clamp(v,0,1); return v*v*(3-2*v); }
    function oval(x,y,w,h,color,angle) {
      ctx.beginPath(); ctx.ellipse(x,y,w,h,angle || 0,0,Math.PI*2);
      ctx.fillStyle = color; ctx.fill();
    }
    function line(color,width,x,y,a,b,u,v) {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(a,b,u,v);
      ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
    }
    function butterfly(x,y,scale) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(0.26*Math.sin(time*7));
      ctx.scale(scale,scale);
      var flap = 0.64 + 0.34*Math.sin(time*29);
      for (var side=-1; side<=1; side+=2) {
        ctx.save(); ctx.scale(side*flap,1);
        oval(6,-4,6,9,'#713e6b',0.73);
        oval(6,-4,4.8,7.3,'#ff967b',0.73);
        oval(5,4,5,4.7,'#ab4d78');
        oval(5,4,3.6,3.3,'#ffcee0');
        oval(9,-7,1.7,1.9,'#fff9ae');
        line('#523457',1,-0.5,-3,1,-8,4,-9);
        ctx.restore();
      }
      oval(0,0,1.8,6,'#523457');
      ctx.restore();
    }

    // Keep equipment out of the yard. Host snapshots contain a whole scene,
    // so both modes animate a local skeleton instead of moving a bitmap.
    var coats = {
      black:['#24242a','#14141a','#d3ef5b'], tuxedo:['#262832','#171923','#9ed165'],
      orange:['#f1a355','#be6725','#ffdc71'], siamese:['#f1e6d1','#62473d','#79d3fb'],
      ragdoll:['#faf2e4','#917d74','#85ceff'], calico:['#fffcf6','#463a3e','#a6d06c']
    };
    function wandToy(x,y,amount) {
      ctx.save();ctx.globalAlpha=amount;
      line('#74442e',3.2,68,-75,63,-93,47,-106);
      line('#f0b065',1.4,68,-75,63,-93,47,-106);
      line('#5f5247',1,47,-106,(x+47)/2+6,y-22,x,y);
      ctx.translate(x,y);ctx.rotate(.38*Math.sin(time*8));
      oval(3,7,4,10,'#cc4664',-.38);oval(-4,6,3,9,'#489b85',.44);
      line('#f8d993',1,0,0,1,7,6,15);
      oval(0,0,5.5,5.5,'#a3622d');oval(0,0,4.4,4.4,'#ffda5b');
      oval(-1,-2,1.6,1.4,'#fffceb');
      ctx.restore();
    }
    function draw(p) {
      var breed = String(state.petBreed || '').toLowerCase();
      var key = ({'orange-tabby':'orange', ginger:'orange', grey:'gray'})[breed] || breed;
      var pet=!state.drawnCat;
      var colors = Object.prototype.hasOwnProperty.call(palettes,key) ? palettes[key] : palettes.black;
      if(pet) {
        if(Object.prototype.hasOwnProperty.call(coats,key)) colors=coats[key];
        else if(customCoat) colors=customCoat;
      }
      var fur=colors[0], dark=colors[1], eye=colors[2], cream='#fff4dd', ink='#282137';
      var active = ease(p*6)*ease((1-p)*6);
      var wand=action==='wand'?active:0, sit=action==='sit'?active:0;
      // Two feints: track the lure, compress the hindquarters, then spring.
      var beat=(p*2)%1;
      var stalk=wand*ease((beat-.24)/.21)*ease((.53-beat)/.08);
      var leap=wand*Math.max(0,1-Math.pow((beat-.59)/.125,2));
      var reach=wand*ease((beat-.45)/.10)*ease((.78-beat)/.16);
      var toyX=44+10*Math.cos(beat*2*Math.PI)+9*reach;
      var toyY=-62+12*Math.sin(beat*2*Math.PI)-11*reach;
      var nod=sit*Math.sin(time*2.3);
      var chase = action==='chase', walk=action==='walk';
      var sleep=action==='sleep'?active:0, lick=action==='lick'?active:0;
      var scratch=action==='scratch'?active:0, stretch=action==='stretch'?active:0;
      var run = chase ? ease((p-.19)*10)*ease((.84-p)*9) : walk ? active : 0;
      var crouch = chase ? ease((p-.08)*10)*ease((.30-p)*17) : 0;
      var jump = chase ? Math.max(0,1-Math.pow((p-.64)/.115,2)) : 0;
      var stride=(position-origin)*layout.span/layout.scale*0.18;
      var breath=Math.sin(time*2.6), lap=Math.sin(elapsed*10), kick=Math.sin(elapsed*23);
      var bob=run*Math.abs(Math.sin(stride*.84))*1.55;
      var headX=3+18*run+10*sleep+19*stretch-2*scratch+wand*(toyX-31)*.24+5*leap+3*nod;
      var headY=-51+28*sleep+24*stretch+9*crouch+5*lick+lap*lick*1.6+
        5*scratch-5*jump+breath*.8+9*run+stalk*10-leap*5+2*nod;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(canvas.width/220,canvas.height/124);
      ctx.translate(110,117); ctx.scale(facing,1); ctx.lineCap='round';
      oval(0,-1,30+7*sleep-7*jump,4,'rgba(67,43,36,.17)');
      if (chase && active>0) {
        var fly=51+10*Math.sin(elapsed*4)+13*ease((p-.72)*5)-2*jump;
        butterfly(fly,-70-11*Math.sin(elapsed*5)-16*jump,active);
      }
      if(wand) wandToy(toyX,toyY,wand);
      if(sit) {
        ctx.save();ctx.globalAlpha=sit*(.5+.5*Math.sin(time*3));
        ctx.translate(31,-75-5*Math.sin(time*1.7));
        ctx.beginPath();ctx.moveTo(0,5);
        ctx.bezierCurveTo(-17,-6,-3,-10,0,-4);
        ctx.bezierCurveTo(5,-12,15,-4,0,5);
        ctx.fillStyle='#db6478';ctx.fill();ctx.restore();
      }
      ctx.translate(0,-bob-17*jump-16*leap);
      drawBody();
      function drawBody() {
        // The back and belly share a continuous contour. Interpolate the pelvis
        // and shoulder independently so the cat can bow without lifting its feet.
        var moving=run*(1-jump), rest=1-run;
        var hipX=-9-10*run-10*stretch-6*sleep+stalk*Math.sin(time*28)*2;
        var hipY=-16-9*run-13*stretch+2*sleep+6*jump;
        var shoulderX=3+11*run+12*stretch+6*sleep+leap*6+nod*2;
        var shoulderY=-28+4*run+15*stretch+14*sleep+8*crouch-7*jump+stalk*9-leap*6;
        var base=5+bob, arch=breath*.6;
        var stroke=key==='black'||key==='tuxedo'?'#211f35':dark;
        var sock=pet && key==='black'?fur:key==='white'?'#fffdf9':cream;
        var phase=Math.abs(stride)*.84;
        function fill(color,outline) {
          ctx.closePath(); ctx.fillStyle=color; ctx.fill();
          if (outline) { ctx.lineWidth=1.35; ctx.strokeStyle=outline; ctx.stroke(); }
        }
        function tail(width,color) {
          var wave=Math.sin(time*2.7)*(4-3*sleep)+stalk*6*Math.sin(time*14)+sit*5*Math.sin(time*1.8);
          var start=hipX-8;
          ctx.beginPath();ctx.moveTo(start,hipY+4);
          var high=run+stretch;
          var tipY=-30-18*high+23*sleep+breath*2;
          var tipX=-36+wave-13*high-13*sleep;
          ctx.bezierCurveTo(start-20,hipY+16-14*high-9*sleep,
            tipX-12,tipY+22-21*sleep,tipX-9,tipY+7-6*sleep);
          ctx.bezierCurveTo(tipX-8,tipY+1,tipX-5,tipY-2,tipX,tipY);
          ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
        }
        var fluffy=pet && key==='ragdoll';
        tail(fluffy?16:11,stroke);tail(fluffy?13:8.5,pet && (fluffy||key==='siamese')?dark:fur);
        function mitten(x,y,angle,far) {
          ctx.save();ctx.translate(x,y);ctx.rotate(angle);
          oval(0,0,6.1,4.6,stroke);
          oval(0,-.3,5.3,3.95,far?'#dfd3bd':sock);
          line('#c3a992',.7,1,1,1.4,2,1.2,3.1);
          line('#c3a992',.7,3.4,.5,3.7,1.6,3.4,2.4);
          ctx.restore();
        }
        var foregroundPaw=null;
        function leg(ax,ay,kx,ky,px,py,far,angle,raised) {
          line(stroke,11,ax,ay,kx,ky,px-1,py-1);
          line(far?dark:fur,8.5,ax,ay,kx,ky,px-1,py-1);
          if (raised) foregroundPaw={x:px,y:py,angle:angle};
          else mitten(px,py,angle||0,far);
        }
        // Diagonal pairs move together. Ground contact cancels the torso bob.
        function feet(near) {
          var side=near?1:-1;
          // Linear support phase limits sliding while the other paw swings forward.
          var swing=side*Math.asin(.98*Math.sin(phase))*6.8*moving;
          var lift=side*Math.cos(phase)*moving;
          var frontX=shoulderX-side*6+3+swing+stretch*23+sleep*14+jump*(near?39:24);
          var frontY=-base-7*Math.max(0,lift)-jump*(near?32:24);
          var backX=hipX-3-side*2-swing-(near?20:9)*jump-2*stretch;
          var backY=-base-7*Math.max(0,-lift)-8*jump;
          if (!near) {
            leg(hipX,hipY,hipX+4,-13,backX,backY,true);
            leg(shoulderX+6,shoulderY,shoulderX+9,-12-13*jump,frontX,frontY,true);
          } else {
            if (run<1) {
              ctx.save(); ctx.globalAlpha=1-run;
              mitten(frontX+12-2*swing,-base-7*Math.max(0,-lift),0,true);
              ctx.restore();
            }
            // A folded hind leg becomes a running hock or reaches up to scratch.
            var kneeX=hipX+3+2*run, kneeY=hipY+3;
            oval(hipX-2,hipY,12.8,12.9,fur);
            line(stroke,1.35,hipX-7,hipY-8,kneeX+8,hipY-10,kneeX+6,kneeY+3);
            var ankleX=backX-6*rest-3*run;
            var ankleY=backY-3;
            var rub=6*kick*scratch;
            var px=backX+scratch*(-23-backX);
            var py=backY+scratch*(-38-backY)+rub;
            if (sleep<.98) {
              ctx.save();ctx.globalAlpha=1-ease(sleep*2);
              leg(kneeX-2,kneeY,ankleX-18*scratch,ankleY-6*scratch,px,py,false,-scratch*.85,scratch>.5);
              ctx.restore();
            }
            var pawX=frontX+(headX+2-frontX)*lick;
            var pawY=frontY+(-26-frontY+lap*1.3)*lick;
            pawX+=(toyX-2-pawX)*reach;
            pawY+=(toyY+16*leap+10-pawY)*reach;
            leg(shoulderX-4,shoulderY+6,shoulderX-4+10*stretch+16*jump-3*lick,
              shoulderY+14-12*jump-9*stretch-6*sleep-15*reach,pawX,pawY,false,-.34*lick-.4*jump-.55*reach,lick>.45||reach>.45);
          }
        }
        feet(false);
        var left=hipX-15, right=shoulderX+13;
        var belly=-2-11*run-8*stretch-2*sleep;
        ctx.beginPath();ctx.moveTo(left,hipY);
        ctx.bezierCurveTo(left-1,hipY-17,hipX+2,hipY-17+arch,shoulderX-5,shoulderY-13+arch);
        ctx.bezierCurveTo(right,shoulderY-15,right+3,shoulderY+3,right-1,shoulderY+8);
        ctx.bezierCurveTo(right-6,belly+3,hipX+5,belly-1,hipX,belly);
        ctx.bezierCurveTo(left+4,belly,left,hipY+9,left,hipY);
        fill(fur,stroke);
        ctx.save();ctx.clip();
        if (key==='orange'||key==='gray'||key==='calico') {
          for(var marking=0;marking<3;marking++){
            oval(hipX+marking*6,hipY-14,2.3,7,marking===2&&key==='calico'?'#e79845':dark,-.32);
          }
        }
        // A short bib sits above the paws, leaving the belly unbroken.
        ctx.beginPath();ctx.moveTo(shoulderX-9,shoulderY-5);
        ctx.quadraticCurveTo(shoulderX-10,shoulderY+7,shoulderX,shoulderY+12);
        ctx.quadraticCurveTo(shoulderX+10,shoulderY+6,shoulderX+9,shoulderY-5);
        fill(pet && key==='black'?fur:cream);ctx.restore();
        feet(true);
        ctx.save(); ctx.translate(headX,headY);
        ctx.rotate(.08*Math.sin(time*1.9)+scratch*(.26+.035*kick)+lick*.13-.2*jump-.11*run+.16*nod-.15*wand);
        for (var s=-1;s<=1;s+=2) {
          ctx.save(); ctx.scale(s,1);ctx.translate(14,-11);
          ctx.rotate(.08+.13*Math.pow(Math.max(0,Math.cos(time*3+s)),14)+.32*sleep);
          ctx.beginPath();ctx.moveTo(-11,-3);ctx.quadraticCurveTo(9,-24,10,-16);
          ctx.lineTo(9,10);ctx.closePath();ctx.fillStyle=dark;ctx.fill();
          line('#ee9a9d',3,0,-4,5,-10,6,-10);ctx.restore();
        }
        var face=key==='siamese'?dark:fur;
        oval(0,0,25.6,21.8,stroke);
        oval(0,0,24.5,20.7,face);
        if (key==='calico'||key==='ragdoll') {
          oval(-11,-9,10,10,dark);oval(12,-10,9,9,key==='calico'?'#df924a':dark);
        }
        if (key==='orange'||key==='gray') {
          for (var stripe=-1;stripe<=1;stripe++) line(dark,3,stripe*8,-18,stripe*6,-14,stripe*5,-10);
        }
        if(pet && key==='tuxedo') {
          ctx.beginPath();ctx.moveTo(0,-10);
          ctx.quadraticCurveTo(-3,3,-16,13);ctx.quadraticCurveTo(0,28,16,13);
          ctx.quadraticCurveTo(3,3,0,-10);fill(cream);
        }
        var close=Math.max(sleep,lick,scratch,stretch,sit*ease((Math.sin(time*2.3)-.32)*2.4),Math.pow(Math.max(0,Math.cos(time*2.3)),110));
        for (var e=-1;e<=1;e+=2) {
          var x=e*10+run*3;
          if (close>.62) line(face===fur && ['white','cream','calico','orange','ragdoll'].includes(key)?ink:cream,2.1,x-4,1,x,4,x+4,1);
          else {
            var open=1-close;
            oval(x,0,5.2,6.4*open,eye);
            oval(x+(chase?1.8:Math.sin(time*1.6))+wand*1.65,chase?-1:-wand*open,2.8+wand*.75,5.2*open,ink);
            oval(x+1,-2*open,1.45,1.45*open,'white');
          }
          oval(e*16,7,3.5,1.6,'#f3a8a1');
          line('#a09292',1,e*17,10,e*22,9,e*27,8);
        }
        var muzzle=pet && key==='black'?'#47434c':cream;
        oval(-2,10,5.8,4.8,muzzle);oval(4,10,5.8,4.8,muzzle);
        oval(1,7,2.4,1.65,'#b76870');
        line(ink,1.2,-3.5,10, -1.8,13.2,1,9.6);
        line(ink,1.2,1,9.6,3.8,13.2,5.5,10);
        if (lick>.2) oval(2,13,2.8,2.4+2*(1+lap), '#ff8293');
        ctx.restore();
        // The raised paw passes in front of the cheek as it approaches the face.
        if (foregroundPaw) mitten(foregroundPaw.x,foregroundPaw.y,foregroundPaw.angle,false);
      }
      if (sleep>.3) {
        ctx.scale(facing,1);ctx.fillStyle='#5d527f';ctx.font='bold 16px sans-serif';
        for(var i=0;i<2;i++){
          var phase=(time*.52+i*.5)%1;
          ctx.globalAlpha=Math.sin(phase*Math.PI)*sleep;
          ctx.fillText('z',26+phase*8,-51-phase*22);
        }
      }
      ctx.restore();
    }

    function resize() {
      if (!canvas) return;
      var stage=$('farm-stage'), grid=$('field-grid');
      var top=grid.offsetTop+grid.offsetHeight, width=stage.clientWidth;
      var space=stage.clientHeight-top;
      var scale=Math.max(.25,Math.min(space/125,width/430,1.22));
      var pad=scale*80;
      layout={scale:scale,span:Math.max(0,width-pad*2),pad:pad,width:width};
      actor.style.width=100*scale+'px';actor.style.height=86*scale+'px';
      actor.style.top=(top+space*.53-43*scale)+'px';
      canvas.width=Math.ceil(220*scale*2);canvas.height=Math.ceil(124*scale*2);
      paint();
    }
    function paint() {
      var x=layout.pad+position*layout.span;
      actor.style.left=x+'px';
      $('cat-bubble').style.left=50*layout.scale+clamp(0,88-x,layout.width-88-x)+'px';
      draw(elapsed/duration);
    }
    function reset() {
      if (!canvas) return;
      actions=[]; elapsed=0; duration=lengths.watch;
      actor.dataset.action=action='watch';
      actor.dataset.model=state.drawnCat?'drawn':'pet';
      manual=false;
      paint(); resume();
    }
    function nextAction() {
      if (!actions.length) {
        actions=['chase','lick','scratch','walk','stretch','sleep','watch'];
        if(!state.drawnCat) actions.push('wand','sit');
        for (var i=actions.length-1;i>0;i--) {
          var j=Math.floor(Math.random()*(i+1)), temp=actions[i];
          actions[i]=actions[j]; actions[j]=temp;
        }
        if (actions[0]===action) actions.reverse();
      }
      action=actions.shift();
      origin=position;
      if(action==='wand'||action==='sit') facing=position>.5?-1:1;
      if (action==='walk'||action==='chase') {
        facing=position > .5 ? -1 : 1;
        destination=facing > 0 ? .78+Math.random()*.2 : .02+Math.random()*.2;
      }
      elapsed=0;duration=lengths[action];
      actor.dataset.action=action;
    }
    function tick(now) {
      frame=0;
      if (document.hidden||state.sheet||(reduced.matches&&!manual)) { last=0;return; }
      var dt=last?now-last:0;
      if (!last || dt>=(action==='sleep'?80:32)) {
        last=now;
        elapsed+=Math.min(dt,100)/1000;
        time+=Math.min(dt,100)/1000;
        if (elapsed>=duration) {
          if (reduced.matches) { manual=false; elapsed=duration; if (action==='walk'||action==='chase') position=destination; paint();return; }
          nextAction();
        }
        var p=elapsed/duration;
        if(action==='walk'||action==='chase') {
          var progress=action==='walk'?ease(p):ease((p-.2)/.63);
          position=origin+(destination-origin)*progress;
        }
        paint();
      }
      frame=requestAnimationFrame(tick);
    }
    function resume() {
      if(document.hidden){
        if(frame) cancelAnimationFrame(frame);
        frame=0;last=0;return;
      }
      if (canvas&&!frame) {last=0; frame=requestAnimationFrame(tick);}
    }
    function start() {
      actor=$('cat-actor');canvas=$('yard-canvas');ctx=canvas.getContext('2d');
      reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      actor.setAttribute('aria-label',tr('摸摸小猫，换个动作','Pet the cat for another action','摸摸小貓，換個動作'));
      actor.title=actor.getAttribute('aria-label');
      actor.dataset.action=action;
      actor.dataset.model=state.drawnCat?'drawn':'pet';
      actor.addEventListener('click',function(){
        if (held) return;
        nextAction();manual=true;paint();resume();
      });
      document.addEventListener('visibilitychange',resume);
      reduced.addEventListener('change',resume);
      var observer=new ResizeObserver(resize);
      observer.observe($('farm-stage')); observer.observe($('field-grid'));
      resize();resume();
    }
    return {start:start,resize:resize,resume:resume,reset:reset};
  })();

  function startCat() {
    yardCat.start();
    var displayedDate=todayIso();
    state.catTimer = setInterval(function () {
      if (document.hidden) return;
      if (displayedDate!==todayIso()) {
        displayedDate=todayIso();
        render();
      }
      giftTick();
      careTick();
    }, 6800);
  }

  /* ----------------------------------------------------------
   * 10. 事件绑定
   * -------------------------------------------------------- */

  function plotIndexOf(el) {
    var plot = el.closest ? el.closest('.plot') : null;
    if (!plot) return -1;
    if (!plot.hasAttribute('data-index')) return -1;
    var idx = Number(plot.getAttribute('data-index'));
    return isNaN(idx) ? -1 : idx;
  }

  function bindEvents() {
    $('toast').setAttribute('role','status');
    $('app').addEventListener('click', function(ev) {
      var button = ev.target.closest('button[data-hint]');
      if (!button) return;
      ev.preventDefault();
      ev.stopPropagation();
      toast(button.title);
    }, true);
    $('put-away').addEventListener('click', function () { hold(''); });
    document.addEventListener('contextmenu', function (e) {
      if (held) { e.preventDefault(); hold(''); }
    });
    $('sheet-body').addEventListener('click', function (e) {
      if (state.sheet !== 'bag') return;
      var btn = e.target.closest('[data-auto-kit],[data-kit],[data-hold],[data-skin],[data-supply-shop]');
      if (!btn) return;
      if (btn.dataset.autoKit) toggleAutoKit(btn.dataset.autoKit);
      else if (btn.dataset.kit) useKit(btn.dataset.kit);
      else if (btn.dataset.hold) hold(btn.dataset.hold);
      else if (btn.hasAttribute('data-skin')) skinAction(Number(btn.dataset.skin));
      else { state.shopTier = 5; openSheet('shop'); }
    });
    $('save-status').addEventListener('click', persist);
    $('weather').addEventListener('click', function () { openSheet('journal'); });
    $('sheet-body').addEventListener('click', function (event) {
      var el = event.target.closest('[data-item],[data-journal]');
      if (!el) return;
      if (state.sheet === 'journal') journalAction(el.dataset.journal);
      else if (state.sheet === 'shop') marketAction(el.dataset.item);
    });
    var grid = $('field-grid');
    if (grid) {
      grid.addEventListener('click', function (ev) {
        var target = ev.target;
        var locked = target.closest('[data-lock]');
        if (locked) {
          var index = Number(locked.dataset.lock);
          // A stray tap on a locked tile must never spend coins or hit plot 0.
          if (!held && target.closest('[data-unlock]')) return unlockPlot(index);
          if (index !== state.plotsUnlocked) return toast(pack('unlockOrder', { n: state.plotsUnlocked + 1 }));
          if (held) return toast(tr('请先放下手中物品再解锁田地', 'Put down the held item before unlocking.', '請先放下手中物品再解鎖田地'));
          var cost = PLOT_COSTS[index];
          if (state.gold < cost) return toast(pack('unlockNeedGold', { n: formatNum(cost-state.gold) }));
          return toast(tr('点「解锁」开垦这块田，需要 ', 'Tap Unlock to open this plot for ', '點「解鎖」開墾這塊田，需要 ') + cost + ' G');
        }
        if (held) {
          var tile = target.closest('.plot');
          if (tile) useHeld(tile.hasAttribute('data-index') ? Number(tile.dataset.index) : -1);
          return;
        }
        var harvestBtn = target.closest ? target.closest('[data-harvest]') : null;
        if (harvestBtn) {
          ev.stopPropagation();
          harvest(Number(harvestBtn.getAttribute('data-harvest')), false);
          render();
          return;
        }
        var waterBtn = target.closest ? target.closest('[data-water]') : null;
        if (waterBtn) {
          ev.stopPropagation();
          waterField(Number(waterBtn.getAttribute('data-water')));
          return;
        }
        var pestBtn = target.closest ? target.closest('[data-pest]') : null;
        if (pestBtn) {
          ev.stopPropagation();
          catchPest(Number(pestBtn.getAttribute('data-pest')));
          return;
        }
        var idx = plotIndexOf(target);
        if (idx < 0 || idx >= state.plotsUnlocked) return;
        var f = state.fields[idx];
        if (!f || !f.cropId) {
          openSheet('plant', idx);
        } else if (f.g >= needOf(CROP_MAP[f.cropId])) {
          harvest(idx, false);
          render();
        } else if (f.pest) {
          catchPest(idx);
        } else {
          var need = needOf(CROP_MAP[f.cropId]);
          toast(pack(state.includeClicks ? 'growingTipInput' : 'growingTip', { n: formatNum(Math.ceil(need - f.g)) }));
        }
      });
    }

    var pageTabs = $('page-tabs');
    if (pageTabs) {
      pageTabs.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-page]') : null;
        if (!btn) return;
        var p = Number(btn.getAttribute('data-page'));
        if (isNaN(p) || p === state.page) return;
        if (p > 0 && state.plotsUnlocked < p * PAGE_SIZE) {
          toast(tr('先解锁前 ', 'Unlock the first ', '先解鎖前 ') + (p*PAGE_SIZE) +
            tr(' 块田才能翻页哦', ' plots to turn the page.', ' 塊田才能翻頁喔'));
          return;
        }
        state.page = p;
        saveSoon();
        renderFields();
        renderHud();
        yardCat.resize();
        toast(pack('pageLabel', { n: p + 1 }));
      });
    }

    var pacePill = $('pace-pill');
    if (pacePill) pacePill.addEventListener('click', function () {
      openSheet('settings');
    });

    /* 滑块是动态渲染的，用事件委托：拖动实时预览，松手落盘 */
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (!t || t.id !== 'pace-slider') return;
      setPacePreview(parseFloat(t.value));
    });
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (!t || t.id !== 'pace-slider') return;
      commitPace(parseFloat(t.value));
    });

    var all = $('btn-harvest-all');
    if (all) all.addEventListener('click', function () {
      if (!countMature()) return toast(all.title);
      harvestAll();
    });

    var shopBtn = $('btn-shop');
    if (shopBtn) shopBtn.addEventListener('click', function () {
      state.shopTier = state.shopTier || 1;
      openSheet('shop');
    });
    var bagBtn = $('btn-bag');
    if (bagBtn) bagBtn.addEventListener('click', function () {
      openSheet('bag');
    });
    var cardBtn = $('btn-card');
    if (cardBtn) cardBtn.addEventListener('click', openCardSheet);
    var setBtn = $('btn-settings');
    if (setBtn) setBtn.addEventListener('click', function () {
      openSheet('settings');
    });
    var visitBtn = $('btn-visit');
    if (visitBtn) visitBtn.addEventListener('click', function () {
      openSheet('visit');
      refreshVisitRoom();
    });
    var checkinBtn = $('btn-checkin');
    if (checkinBtn) checkinBtn.addEventListener('click', claimDailyCheckin);

    var close = $('sheet-close');
    if (close) close.addEventListener('click', closeSheet);
    var mask = $('sheet-mask');
    if (mask) mask.addEventListener('click', closeSheet);

    var sheet = $('sheet');
    if (sheet) {
      sheet.addEventListener('click', function (ev) {
        var t = ev.target;
        var jar=t.closest('[data-vault]');
        if(jar){vaultAction(jar.dataset.vault);return;}
        var tab=t.closest('[data-garden]'), border=t.closest('[data-border]');
        if (tab && state.sheet==='journal') {
          gardenTab=Number(tab.dataset.garden);
          $('sheet-body').scrollTop=0;
          renderSheet();
          return;
        }
        if (border) {
          var key=border.dataset.border;
          if (levelOf()>=10 && SEASONS.indexOf(key)>=0 && state.journal.book[key]) {
            state.garden.border=state.garden.border===key?'':key;
            persist();
            render();
          }
          return;
        }
        if (t.closest('[data-history]')) { openSheet('history'); return; }
        if (t.closest('[data-guide]')) { openSheet('guide'); return; }
        if (t.closest('[data-guide-back]')) { openSheet('settings'); return; }
        if (t.closest && t.closest('[data-visit-refresh]')) {
          refreshVisitRoom();
          return;
        }
        if (t.closest && t.closest('[data-visit-invite]')) {
          sendVisitInvite();
          return;
        }
        if (t.closest && t.closest('[data-visit-accept]')) {
          acceptVisitInvite();
          return;
        }
        if (t.closest && t.closest('[data-visit-decline]')) {
          declineVisitInvite();
          return;
        }
        if (t.closest && t.closest('[data-visit-exit]')) {
          leaveVisitLive('farm_exit');
          return;
        }
        var visitFriendBtn = t.closest ? t.closest('[data-visit-action]') : null;
        if (visitFriendBtn) {
          visitFriendAction(visitFriendBtn.getAttribute('data-visit-action'));
          return;
        }
        var visitStealBtn = t.closest ? t.closest('[data-visit-steal]') : null;
        if (visitStealBtn) {
          requestSteal(Number(visitStealBtn.getAttribute('data-visit-steal')));
          return;
        }
        var clickGrowthBtn = t.closest ? t.closest('[data-include-clicks]') : null;
        if (clickGrowthBtn) {
          setIncludeClicks(clickGrowthBtn.getAttribute('data-include-clicks') === 'on');
          return;
        }
        var bagTab = t.closest ? t.closest('[data-bagtab]') : null;
        if (bagTab) {
          state.bagTab = bagTab.dataset.bagtab;
          renderBag($('sheet-body'));
          return;
        }
        var sellMode = t.closest ? t.closest('[data-sellmode]') : null;
        if (sellMode) {
          setSellMode(sellMode.getAttribute('data-sellmode') === 'auto');
          return;
        }
        var sellBtn = t.closest ? t.closest('[data-sell]') : null;
        if (sellBtn) {
          sellStock(sellBtn.getAttribute('data-sell'));
          return;
        }
        if (t.closest && t.closest('[data-sellall]')) {
          sellAllStock();
          return;
        }
        var tierBtn = t.closest ? t.closest('[data-tier]') : null;
        if (tierBtn) {
          var id = Number(tierBtn.getAttribute('data-tier'));
          var tierDef = TIERS[id - 1];
          if (id === 5 || id===6 || (tierDef && tierUnlocked(tierDef))) {
            state.shopTier = id;
            renderSheet();
          } else if (tierDef) {
            /* 锁着的档位点一下也要有反馈，不能像死按钮 */
            toast(pack('lockedHint', { n: tierDef.unlock, tier: tierName(tierDef) }));
          }
          return;
        }
        var buyBtn = t.closest ? t.closest('[data-buy]') : null;
        if (buyBtn) {
          buySeed(buyBtn.getAttribute('data-buy'));
          return;
        }
        var plantBtn = t.closest ? t.closest('[data-plant]') : null;
        if (plantBtn) {
          plantSeed(state.plantIndex, plantBtn.getAttribute('data-plant'));
          return;
        }
        var modeBtn = t.closest('[data-actor]');
        if (modeBtn) {
          state.drawnCat = modeBtn.dataset.actor === '1';
          yardCat.reset();
          persist();
          renderSheet();
          return;
        }
        var dockButton=t.closest('[data-dock-mode]');
        if(dockButton && state.sheet==='settings'){
          state.dockMode=dockButton.dataset.dockMode;
          persist();
          syncHostDock();
          renderSheet();
          return;
        }
        var langBtn = t.closest ? t.closest('[data-lang]') : null;
        if (langBtn) {
          setLang(langBtn.getAttribute('data-lang'));
          renderSheet();
          return;
        }
        if (t.closest && t.closest('[data-reset]')) {
          resetFarm();
          return;
        }
        if (t.closest && t.closest('[data-source]')) {
          var ks = window.KuroSkill;
          if (ks && ks.window && typeof ks.window.openSource === 'function') {
            Promise.resolve(ks.window.openSource()).then(function () {
              toast(pack('source'));
            }).catch(function () {
              toast(pack('onlyInClient'));
            });
          } else {
            toast(pack('onlyInClient'));
          }
          return;
        }
        if (t.closest && t.closest('[data-card-save]')) {
          exportCard('save');
          return;
        }
        if (t.closest && t.closest('[data-card-copy]')) {
          exportCard('copy');
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (state.sheet==='guide'||state.sheet==='history') { openSheet('settings'); return; }
      if (state.sheet) return closeSheet();
      if (held) hold('');
    });
  }

  /* ----------------------------------------------------------
   * 11. 启动
   * -------------------------------------------------------- */

  function applyLocale() {
    document.documentElement.lang = LOCALE;
    document.title = pack('title') + ' · KuroCat';

    var owner = $('pet-owner');
    if (owner) owner.textContent = pack('farmSuffix');

    var map = {
      'lbl-today': 'todayKeys',
      'lbl-growing': 'growing',
      'lbl-harvest': 'harvested',
      'lbl-gold-earned': 'income'
    };
    Object.keys(map).forEach(function (id) {
      var el = $(id);
      if (el) el.textContent = pack(map[id]);
    });

    var buttons = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < buttons.length; i++) {
      var key = buttons[i].getAttribute('data-i18n');
      var text = pack(key);
      if (text) buttons[i].textContent = text;
    }

    var paceValue = $('pace-value');
    if (paceValue) paceValue.textContent = state.paceMul.toFixed(2) + '×';

    var all = $('btn-harvest-all');
    if (all) all.textContent = pack('harvestAll');

    var settingsBtn = $('btn-settings');
    if (settingsBtn) settingsBtn.setAttribute('aria-label', pack('settings'));
    var closeBtn = $('sheet-close');
    if (closeBtn) closeBtn.setAttribute('aria-label', pack('close'));
    syncVisitChrome();
  }

  function refreshPet() {
    var ks = window.KuroSkill;
    if (!ks || !ks.pet) return Promise.resolve();
    var revision=++petRevision, tasks=[];
    state.petImg='';
    customCoat=null;
    if (typeof ks.pet.getMeta === 'function') {
      tasks.push(Promise.resolve().then(function(){ return ks.pet.getMeta(); }).then(function (meta) {
        if (!meta || revision !== petRevision) return;
        if (meta.name) state.petName = meta.name;
        if (meta.breed) state.petBreed = meta.breed;
        renderPet();
      }).catch(function () {}));
    }
    // Keep a single current snapshot for the avatar and harvest card. For
    // custom cats sample only opaque upper pixels, away from desk peripherals.
    function sampleCoat(image) {
      var tile=document.createElement('canvas');
      tile.width=tile.height=32;
      var g=tile.getContext('2d');
      g.drawImage(image,0,0,32,32);
      var data=g.getImageData(6,4,20,12).data;
      var buckets={}, winner;
      for(var i=0;i<data.length;i+=4) {
        if(data[i+3]<205) continue;
        var key=(data[i]>>5)*64+(data[i+1]>>5)*8+(data[i+2]>>5);
        var entry=buckets[key] || (buckets[key]=[0,0,0,0]);
        entry[0]++;
        for(var c=0;c<3;c++) entry[c+1]+=data[i+c];
        if(!winner||entry[0]>winner[0]) winner=entry;
      }
      if(!winner || winner[0]<8) return null;
      function tint(scale) {
        return 'rgb('+winner.slice(1).map(function(x){return Math.round(x/winner[0]*scale);}).join(',')+')';
      }
      return [tint(1),tint(.62),'#ffe18e'];
    }
    if (typeof ks.pet.captureSnapshot === 'function') {
      tasks.push(Promise.resolve().then(function(){
        return ks.pet.captureSnapshot({pose:'current',width:640,height:640});
      }).then(async function(snap){
        if (!snap || !snap.dataUrl || revision!==petRevision) return;
        var image=await loadImage(snap.dataUrl);
        if (revision!==petRevision) return;
        state.petImg=snap.dataUrl;
        if(snap.breed) state.petBreed=snap.breed;
        customCoat=sampleCoat(image);
      }).catch(function(){}));
    }
    return Promise.all(tasks).then(function(){
      if(revision!==petRevision) return;
      renderPet();
      yardCat.reset();
      if(state.sheet==='settings') renderSheet();
    });
  }

  function mountFallbackCat() {
    var slots = ['pet-fallback'];
    for (var i = 0; i < slots.length; i++) {
      var el = $(slots[i]);
      if (el && !el.firstChild) el.innerHTML = FALLBACK_CAT_SVG;
    }
  }

  function boot() {
    mountFallbackCat();
    applyLocale();

    storageApi = getStorage();
    $('app').inert = true;

    var readyTask = Promise.resolve({});
    var ks = window.KuroSkill;
    if (ks && typeof ks.ready === 'function') {
      readyTask = Promise.resolve(ks.ready()).catch(function () {
        return {};
      });
    }

    readyTask.then(function (init) {
      var loc = (init && init.locale) || (init && init.petMeta && init.petMeta.locale) || '';
      HOST_LOCALE = loc;
      LOCALE = pickLocale(loc);
      IS_EN = LOCALE === 'en-US';
      applyLocale();
      if (init && init.petMeta) {
        if (typeof init.petMeta.name === 'string' && init.petMeta.name) state.petName = init.petMeta.name;
        if (typeof init.petMeta.breed === 'string' && init.petMeta.breed) state.petBreed = init.petMeta.breed;
      }
      return loadState();
    }).then(function () {
      $('app').inert = false;
      try { initVisitBridge(); } catch (_) { visit.live = false; }
      hostBridgeReady = true;
      queueMature(350);
      LOCALE = pickLocale(HOST_LOCALE);
      IS_EN = LOCALE === 'en-US';
      applyLocale();
      if(writable && autoLadybugs()) persist();
      render();
      startActivitySync();
      startCat();
      if (window.KuroSkill && typeof window.KuroSkill.on === 'function') {
        window.KuroSkill.on('pet-changed', function () { refreshPet(); });
      }
      window.addEventListener('resize',function(){yardCat.resize(); renderFields();});
      Promise.resolve().then(refreshPet).catch(function(){});
      Promise.resolve().then(refreshVisitRoom).catch(function(){});
    }).catch(function () {
      render();
    });

    bindEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
