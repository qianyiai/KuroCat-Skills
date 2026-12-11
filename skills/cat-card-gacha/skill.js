/**
 * Cat Card Gacha — KCS-CAT-GACHA
 * 打字赚猫爪币 → 抽卡 → 卡牌加成反哺产能
 *
 * 隐私：仅调用 KuroSkill.activity.getDay() 读取脱敏后的每小时按键总次数，
 *      绝不接触按键内容；进度只写入 KuroSkill.storage 隔离存储。
 * 离线：零网络请求，无任何外部资源。
 */
(function () {
  'use strict';

  // ==================== 卡牌数据（500 张）====================
  // 10 系列 × 10 物件 × 5 真实变体，每个变体都有明确的现实原型
  // 每个系列对应一种加成效果，见 EFFECT_DEF
  var SERIES = [
    { id: 'keyboard', n: '键盘', i: '⌨️', e: 'input', g: [
      ['薄膜键盘', '超薄薄膜键盘', '无线薄膜键盘', '防水薄膜键盘', '静音薄膜键盘'],
      ['青轴机械键盘', '红轴机械键盘', '茶轴机械键盘', '银轴机械键盘', '静音红轴键盘'],
      ['入门静电容', '全键静电容', '无线静电容', '35g静电容', '静音静电容'],
      ['61键机械键盘', '68键机械键盘', '87键机械键盘', '104键机械键盘', '98键机械键盘'],
      ['矮轴键盘', '超薄矮轴键盘', '无线矮轴键盘', '铝合金矮轴', '静音矮轴键盘'],
      ['双模键盘', '三模键盘', '蓝牙键盘', '2.4G键盘', '多设备键盘'],
      ['复古打字机键盘', '圆键帽键盘', '木质键盘', '蒸汽朋克键盘', '古董打字机'],
      ['分体键盘', '左右分离键盘', '人体工学键盘', '分体无线键盘', '可调角度键盘'],
      ['客制化键盘', '热插拔键盘', '铝坨坨键盘', '亚克力键盘', '透明键盘'],
      ['游戏机械键盘', '光轴键盘', '磁轴键盘', '快速触发键盘', '电竞键盘']
    ] },
    { id: 'mouse', n: '鼠标', i: '🖱️', e: 'click', g: [
      ['有线鼠标', '高配有线鼠标', '编织线鼠标', '长线鼠标', '军工有线鼠标'],
      ['无线鼠标', '2.4G无线鼠标', '蓝牙鼠标', '双模无线鼠标', '多设备鼠标'],
      ['垂直鼠标', '人体工学鼠标', '侧握鼠标', '竖握鼠标', '医疗级垂直鼠标'],
      ['办公鼠标', '静音鼠标', '轻音鼠标', '图书馆静音鼠标', '无声鼠标'],
      ['游戏鼠标', '轻量游戏鼠标', '高DPI游戏鼠标', '无线游戏鼠标', '电竞鼠标'],
      ['轨迹球鼠标', '拇指轨迹球', '食指轨迹球', '无线轨迹球', '专业轨迹球'],
      ['超轻鼠标', '打孔轻量鼠标', '蜂窝轻量鼠标', '碳纤维鼠标', '49g轻量鼠标'],
      ['掌托鼠标', '工学侧握鼠标', '工学竖握鼠标', '无线工学鼠标', '护腕鼠标'],
      ['三模鼠标', '无缝切换鼠标', '跨设备鼠标', '全能双模鼠标', '四设备鼠标'],
      ['电磁鼠标', '无滚轮鼠标', '光学鼠标', '激光鼠标', '蓝光鼠标']
    ] },
    { id: 'coffee', n: '咖啡', i: '☕', e: 'burst', g: [
      ['冰美式', '热美式', '双份美式', '手冲美式', '浓缩美式'],
      ['香草拿铁', '焦糖拿铁', '榛果拿铁', '肉桂拿铁', '绵云拿铁'],
      ['经典摩卡', '白摩卡', '薄荷摩卡', '黑巧摩卡', '榛果摩卡'],
      ['干卡布奇诺', '湿卡布奇诺', '双份卡布', '肉桂卡布', '可可卡布'],
      ['冷萃咖啡', '12小时冷萃', '24小时冷萃', '气泡冷萃', '氮气冷萃'],
      ['V60手冲', '蛋糕杯手冲', '爱乐压', '虹吸壶咖啡', '法压壶咖啡'],
      ['单份浓缩', '双份浓缩', 'Ristretto', 'Lungo', '美式浓缩'],
      ['燕麦拿铁', '丝滑燕麦拿铁', '黑糖燕麦拿铁', '冰燕麦拿铁', '热燕麦拿铁'],
      ['生椰拿铁', '厚椰生椰拿铁', '冰博克生椰', '椰云拿铁', '椰香拿铁'],
      ['桂花拿铁', '蜜香桂花拿铁', '金桂拿铁', '秋日桂花拿铁', '桂花美式']
    ] },
    { id: 'snack', n: '零食', i: '🍪', e: 'total', g: [
      ['原味薯片', '番茄薯片', '烤肉薯片', '海盐薯片', '黄瓜薯片'],
      ['牛奶巧克力', '黑巧克力', '松露巧克力', '夹心巧克力', '手工巧克力'],
      ['苏打饼干', '曲奇饼干', '威化饼干', '夹心饼干', '动物饼干'],
      ['果味果冻', '乳酸果冻', '果汁果冻', '椰果果冻', '布丁果冻'],
      ['每日坚果', '混合坚果', '原味坚果', '烘焙坚果', '什锦坚果'],
      ['水果软糖', '酸味软糖', '夹心软糖', '造型软糖', '橡皮软糖'],
      ['原味海苔', '芝麻海苔', '辣味海苔', '夹心海苔', '脆烤海苔'],
      ['鸡蛋布丁', '焦糖布丁', '抹茶布丁', '芝士布丁', '芒果布丁'],
      ['原味棉花糖', '水果棉花糖', '夹心棉花糖', '烤棉花糖', '大号棉花糖'],
      ['原味蛋卷', '芝麻蛋卷', '椰香蛋卷', '夹心蛋卷', '手工蛋卷']
    ] },
    { id: 'drink', n: '饮品', i: '🥤', e: 'luck', g: [
      ['珍珠奶茶', '波霸奶茶', '芋泥奶茶', '芝士奶茶', '黑糖奶茶'],
      ['冰镇可乐', '零度可乐', '樱桃可乐', '香草可乐', '大瓶可乐'],
      ['原味气泡水', '柠檬气泡水', '白桃气泡水', '青柠气泡水', '冰镇气泡水'],
      ['冰柠檬茶', '蜜柠檬茶', '手打柠檬茶', '鸭屎香柠檬茶', '柠檬红茶'],
      ['清香乌龙', '焙火乌龙', '冻顶乌龙', '大红袍乌龙', '铁观音'],
      ['原味豆浆', '黑豆浆', '红枣豆浆', '咸豆浆', '现磨豆浆'],
      ['原味酸奶', '希腊酸奶', '果粒酸奶', '老酸奶', '无糖酸奶'],
      ['原味椰汁', '生椰椰汁', '厚椰椰汁', '冰镇椰汁', '椰奶'],
      ['原味苏打水', '柠檬苏打水', '薄荷苏打水', '冰镇苏打水', '气泡苏打'],
      ['山泉水', '天然矿泉水', '气泡矿泉水', '冰川水', '碱性水']
    ] },
    { id: 'cat', n: '猫咪', i: '🐱', e: 'idle', g: [
      ['橘猫', '大橘猫', '加菲猫', '胖橘猫', '长毛橘猫'],
      ['狸花猫', '虎斑狸花', '野性狸花', '长毛狸花', '黑狸花'],
      ['布偶猫', '双色布偶', '海豹布偶', '蓝双布偶', '重点色布偶'],
      ['英短蓝猫', '银渐层英短', '金渐层英短', '蓝白英短', '乳色英短'],
      ['暹罗猫', '海豹暹罗', '蓝眼暹罗', '巧克力暹罗', '重点色暹罗'],
      ['缅因猫', '棕虎斑缅因', '黑烟缅因', '银虎斑缅因', '红虎斑缅因'],
      ['无毛猫', '蓝眼无毛猫', '精灵无毛猫', '双色无毛猫', '白无毛猫'],
      ['折耳猫', '银渐层折耳', '蓝折耳', '双色折耳', '立耳折耳'],
      ['奶牛猫', '黑白奶牛', '燕尾奶牛', '大花奶牛', '长毛奶牛'],
      ['三花猫', '经典三花', '双色三花', '玳瑁三花', '长毛三花']
    ] },
    { id: 'desk', n: '桌面', i: '🖥️', e: 'discount', g: [
      ['夹式台灯', '护眼台灯', '折叠台灯', '无线台灯', '显示器挂灯'],
      ['24寸显示器', '27寸显示器', '32寸显示器', '4K显示器', '曲面显示器'],
      ['笔记本支架', '显示器支架', '铝合金支架', '升降支架', '气动支架'],
      ['小号鼠标垫', '中号鼠标垫', '超大鼠标垫', '皮革鼠标垫', '桌垫'],
      ['桌面收纳盒', '多层收纳盒', '抽屉收纳盒', '亚克力收纳盒', '笔筒收纳'],
      ['简约笔筒', '旋转笔筒', '多格笔筒', '木质笔筒', '金属笔筒'],
      ['方形便签', '长条便签', '透明便签', '彩色便签', '磁吸便签'],
      ['小盆绿萝', '水培绿萝', '垂吊绿萝', '大叶绿萝', '多肉盆栽'],
      ['桌面小风扇', 'USB小风扇', '静音小风扇', '无线小风扇', '涡轮风扇'],
      ['迷你加湿器', '静音加湿器', '香薰加湿器', '大容量加湿器', '冷雾加湿器']
    ] },
    { id: 'tool', n: '工具', i: '📎', e: 'freebie', g: [
      ['方形便利贴', '长条便利贴', '透明便利贴', '荧光便利贴', '箭头便利贴'],
      ['银色回形针', '彩色回形针', '大号回形针', '异形回形针', '包胶回形针'],
      ['迷你订书机', '标准订书机', '重型订书机', '电动订书机', '省力订书机'],
      ['透明胶带', '纸胶带', '双面胶带', '布基胶带', '和纸胶带'],
      ['小剪刀', '办公剪刀', '裁缝剪刀', '花边剪刀', '安全剪刀'],
      ['15cm直尺', '20cm直尺', '30cm直尺', '钢直尺', '软卷尺'],
      ['普通橡皮', '美术橡皮', '可塑橡皮', '电动橡皮', '素描橡皮'],
      ['单色荧光笔', '多色荧光笔', '马克笔', '双头荧光笔', '水彩笔'],
      ['小号裁纸刀', '大号裁纸刀', '安全裁纸刀', '电动裁纸刀', '美工刀'],
      ['单孔打孔机', '双孔打孔机', '三孔打孔机', '重型打孔机', '迷你打孔机']
    ] },
    { id: 'toy', n: '玩具', i: '🧶', e: 'combo', g: [
      ['小毛线球', '彩色毛线球', '铃铛毛线球', '大毛线球', '羊毛线球'],
      ['红光激光笔', '绿光激光笔', '蓝光激光笔', '多彩激光笔', '自动激光笔'],
      ['羽毛逗猫棒', '铃铛逗猫棒', '鱼形逗猫棒', '伸缩逗猫棒', '长杆逗猫棒'],
      ['小抓板', '瓦楞抓板', '立式抓板', '沙发抓板', '斜面抓板'],
      ['小纸箱', '快递纸箱', '双层纸箱', '大号纸箱', '猫窝纸箱'],
      ['单铃铛球', '双铃铛球', '彩虹铃铛球', '电动铃铛球', '薄荷铃铛球'],
      ['短羽毛棒', '长羽毛棒', '大羽毛棒', '旋转羽毛棒', '替换头羽毛棒'],
      ['短隧道', '折叠隧道', '三通隧道', '长隧道', '猫道隧道'],
      ['迷你爬架', '单层爬架', '多层爬架', '通天爬架', '靠墙爬架'],
      ['圆猫窝', '半包猫窝', '太空猫窝', '加热猫窝', '藤编猫窝']
    ] },
    { id: 'weather', n: '天气', i: '🌤️', e: 'refund', g: [
      ['清晨晴', '上午晴', '正午晴', '午后晴', '傍晚晴'],
      ['毛毛雨', '小雨', '中雨', '雷阵雨', '暴雨'],
      ['初雪', '小雪', '中雪', '大雪', '暴雪'],
      ['晨雾', '山雾', '浓雾', '平流雾', '雾凇'],
      ['微风', '和风', '清风', '强风', '大风'],
      ['远雷', '春雷', '惊雷', '霹雳', '雷暴'],
      ['薄云', '浮云', '层云', '积云', '乌云'],
      ['薄霜', '白霜', '浓霜', '霜冻', '雾霜'],
      ['晨露', '清露', '露珠', '露水', '雨水'],
      ['微虹', '双虹', '彩虹', '霓虹', '天光']
    ] },
  ];

  // 加成效果定义：每种效果的实际含义与每级数值
  // 数值刻意压低：500 张卡如果每张都加 2%，全收集后会爆炸式膨胀
  // 现设计：普通卡每级 +0.1%，全 500 张满级总加成约 +150%，属于长线收集
  // 每张卡的加成系数（per × 稀有度系数 × 1次生效）
  // 数值按「满收集 ≈ cap 95%」反推，每个系列都有实感
  var EFFECT_DEF = {
    input:     { label: '输入倍率', desc: '按键产出',      per: 0.00864, cap: 1.0 },
    click:     { label: '点击倍率', desc: '点击产出',      per: 0.086364, cap: 10.0 },
    burst:     { label: '暴击概率', desc: '触发暴击的概率', per: 0.00285, cap: 0.33 },
    total:     { label: '总倍率',   desc: '全部产出',      per: 0.00864, cap: 1.0 },
    luck:      { label: '幸运倍率', desc: '提高获得新卡的概率', per: 0.008636, cap: 1.0 },
    idle:      { label: '挂机倍率', desc: '离线产出',      per: 0.00500, cap: 1.0 },
    discount:  { label: '抽卡折扣', desc: '降低抽卡成本',  per: 0.01000, cap: 0.5 },
    freebie:   { label: '重复返还', desc: '重复卡返还',    per: 0.00400, cap: 0.8 },
    combo:     { label: '暴击倍率', desc: '提升暴击倍数',  per: 0.0045, cap: 0.9 },
    refund:    { label: '抽卡返利', desc: '抽卡时按概率返还部分成本', per: 0.000667, cap: 0.33 }
  };

  // 稀有度 -> 卡牌强度系数（影响每级加成与基础值）
  // 稀有度系数（影响单卡每级加成）：普通1 稀有4 史诗12 传说40
  var RARITY_MULT = { common: 1, rare: 4, epic: 12, legendary: 40 };

  function rarityOfIndex(idx) {
    if (idx < 300) return 'common';
    if (idx < 450) return 'rare';
    if (idx < 490) return 'epic';
    return 'legendary';
  }

  var CARDS = (function () {
    var list = [];
    for (var idx = 0; idx < 500; idx++) {
      var tier = Math.floor(idx / 100);   // 0..4
      var pos = idx % 100;                // 0..99 物件序号
      var s = SERIES[0], gi = 0;
      for (var si = 0; si < SERIES.length; si++) {
        if (pos < SERIES[si].g.length) { s = SERIES[si]; gi = pos; break; }
        pos -= SERIES[si].g.length;
      }
      var nm = s.g[gi][tier];
      var rarity = rarityOfIndex(idx);
      var pad = idx % 100;
      var idNum = String(Math.floor(idx / 100)) + (pad < 10 ? '0' : '') + String(pad);
      list.push({
        id: 'c' + idNum,
        name: nm,
        icon: s.i,
        rarity: rarity,
        series: s.n,
        seriesId: s.id,
        effect: s.e,
        tier: tier
      });
    }
    return list;
  })();

  var CARD_MAP = {};
  for (var ci = 0; ci < CARDS.length; ci++) CARD_MAP[CARDS[ci].id] = CARDS[ci];

  var SERIES_NAMES = SERIES.map(function (s) { return s.n; });

  // 稀有度权重（总计 1000）
  // 抽取权重（总计 1000）—— 按「体感」而非卡池数量分配
  var RARITY_TABLE = [
    { rarity: 'common',    weight: 680 },
    { rarity: 'rare',      weight: 250 },
    { rarity: 'epic',      weight: 62  },
    { rarity: 'legendary', weight: 8   }
  ];

  var RARITY_LABEL = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };

  var BASE_COST = 100;
  // 暴击 / 返利的基础值（即使没有任何卡也生效）
  var CRIT_BASE_CHANCE = 0.01;   // 基础暴击概率 1%
  var CRIT_BASE_MULT = 1.1;      // 基础暴击倍率 1.1x
  var REFUND_BASE_RATE = 0.01;   // 基础返利比例 1%

  var COST_K = 4.627;    // 成本增长系数（满价 10000，折扣 50% 后 = 5000）
  var PITY_LIMIT = 20;

  /* ==================== 主题色（按品种映射）==================== */
  var THEMES = {
    'sakura-cat':      { bg: '#fdf2f5', surface: '#ffffff', primary: '#f07a9c', accent: '#ffc9d9', text: '#4a2b35', dim: '#9c7a85', line: '#f5dde5' },
    'midnight-cat':    { bg: '#f2f1f8', surface: '#ffffff', primary: '#7a6bc8', accent: '#cfc6f0', text: '#2b2740', dim: '#7d7699', line: '#e4dffa' },
    'nightclub-cat':   { bg: '#fdf8f0', surface: '#ffffff', primary: '#c9982e', accent: '#ffd24a', text: '#2b2418', dim: '#8a7f66', line: '#f0e6cf' },
    'cyberpunk-neon':  { bg: '#f2f7f9', surface: '#ffffff', primary: '#05a8bb', accent: '#9bffe8', text: '#1a2b30', dim: '#6b8288', line: '#dcf0f4' },
    'obsidian-gold':   { bg: '#f7f5f2', surface: '#ffffff', primary: '#b8912e', accent: '#e8b858', text: '#2b2620', dim: '#8a8073', line: '#ece5d9' },
    'forest-cat':      { bg: '#f4f7f2', surface: '#ffffff', primary: '#5b8a52', accent: '#a8e86b', text: '#22301f', dim: '#75866f', line: '#dfe9da' },
    'sand-cat':        { bg: '#faf6ef', surface: '#ffffff', primary: '#c99a4a', accent: '#e8c88a', text: '#3d3223', dim: '#8f8270', line: '#efe6d4' },
    'zcode-blue':      { bg: '#f2f7fd', surface: '#ffffff', primary: '#4a90d9', accent: '#a8d4f5', text: '#1f2e3d', dim: '#6f8296', line: '#dbe9f7' },
    'shiba-inu':       { bg: '#fdf6ef', surface: '#ffffff', primary: '#d9934a', accent: '#f5cf9a', text: '#3d2d1f', dim: '#8f7a63', line: '#f0e2cf' },
    'void-black':      { bg: '#f4f4f5', surface: '#ffffff', primary: '#4a4a52', accent: '#b8b8c0', text: '#202024', dim: '#80808a', line: '#e2e2e6' },
    'jazz-bar-cat':    { bg: '#fbf5f0', surface: '#ffffff', primary: '#9c5a3c', accent: '#e0b088', text: '#3a2218', dim: '#8f7666', line: '#f0e2d6' },
    'naiwa':           { bg: '#fdf9e8', surface: '#ffffff', primary: '#d9b824', accent: '#f8df49', text: '#3d3520', dim: '#8f8460', line: '#f0ead0' },
    'dafeiyu':         { bg: '#f2f6fc', surface: '#ffffff', primary: '#3b6ea8', accent: '#8ab6e0', text: '#1c2c3d', dim: '#6f8199', line: '#dbe6f2' },
    'black':           { bg: '#f5f4f3', surface: '#ffffff', primary: '#3a3a3c', accent: '#a0a0a4', text: '#1e1e20', dim: '#7a7a7e', line: '#e2e1e0' },
    'default':         { bg: '#fdf6f0', surface: '#ffffff', primary: '#ff9a76', accent: '#ffd6a5', text: '#3d2b23', dim: '#8a7568', line: '#f0e2d8' }
  };

  var STORAGE_KEY = 'gacha-progress-v1';

  /* ==================== 状态 ==================== */
  var state = {
    coins: 0,
    lastKeys: 0,
    lastClicks: 0,
    lastIdleAt: 0,
    pollTimer: null,
    todayDate: '',
    totalKeysAll: 0,
    drawCount: 0,
    costMul: 1,
    pityCounter: 0,
    cards: {},
    lang: 'zh',
    catMeta: null,
    live: false,
    busy: false,
    page: 0,          // 当前页（0 基）
    filter: 'all'     // 当前分类
  };

  /* ==================== 工具 ==================== */
  function $(id) { return document.getElementById(id); }

  function fmt(n) {
    return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  // 抽卡成本（受 discount 效果影响）
  function currentCost() {
    // 成本 = 基础 × 累积倍率（只有抽到 NEW 才提升）
    var base = BASE_COST * state.costMul;
    // 折扣来自桌面系卡牌的实际加成（cap 50%）
    var disc = effectBonus('discount');
    return Math.max(10, Math.round(base * (1 - disc)));
  }

  // 抽到 NEW 时的成本增长：1 + (该稀有度单卡概率 × 2)
  // 单卡概率 = 该稀有度权重 / 1000 / 该稀有度卡数
  // 卡片越多（普通 300 张）涨得越慢，卡片越少（传说 10 张）几乎不涨
  function growCostOnNew(rarity) {
    var w = 0, n = 0;
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      if (RARITY_TABLE[i].rarity === rarity) { w = RARITY_TABLE[i].weight; break; }
    }
    for (var j = 0; j < CARDS.length; j++) {
      if (CARDS[j].rarity === rarity) n++;
    }
    if (n <= 0) return;
    var singleProb = (w / 1000) / n;
    // COST_K 校准：抽满 500 张时原价 = 10000，折扣 50% 后 = 5000
    state.costMul *= (1 + singleProb * COST_K);
  }

  // 计算某一类效果的总加成（返回小数，如 0.35 = +35%）
  // 单张卡贡献 = EFFECT_DEF[effect].per * RARITY_MULT[rarity] * 等级
  function effectBonus(effectId) {
    var sum = 0;
    for (var id in state.cards) {
      if (!Object.prototype.hasOwnProperty.call(state.cards, id)) continue;
      var card = CARD_MAP[id];
      if (!card || card.effect !== effectId) continue;
      var def = EFFECT_DEF[effectId];
      // 重复抽到不叠加：每张卡只生效一次（不管抽到几次）
      sum += def.per * RARITY_MULT[card.rarity];
    }
    var defObj = EFFECT_DEF[effectId];
    var cap = (defObj && defObj.cap !== undefined) ? defObj.cap : 1;
    var result = Math.min(sum, cap);
    // 工具系（重复返还）额外硬封顶：倍率最高 1.8（即 +80%）
    if (effectId === 'freebie') result = Math.min(result, 0.8);
    return result;
  }

  // 猫咪系：基础挂机产出（猫爪币/秒），不受倍率影响；再乘挂机倍率
  // 每张猫卡提供基础 rate + 一部分挂机倍率，避免"只抽到倍率等于空抽"
  function idleBasePerSec() {
    var sum = 0;
    for (var id in state.cards) {
      if (!Object.prototype.hasOwnProperty.call(state.cards, id)) continue;
      var card = CARD_MAP[id];
      if (!card || card.effect !== 'idle') continue;
      // 基础值（币/秒）：普通 0.0037，稀有 0.015，史诗 0.045
      // 满收集合计 0.712/s，乘挂机倍率 +95% 后 = 1.389/s = 5,000 币/小时
      // 即：满收集后约 1 小时能抽一次（最后一抽 5000）
      // 重复抽到不叠加，每张卡只算一次
      var baseByRarity = { common: 0.0037, rare: 0.015, epic: 0.045, legendary: 0.15 };
      sum += (baseByRarity[card.rarity] || 0.0037);
    }
    return sum;
  }

  // 猫咪系：挂机倍率（受 cap 限制），乘在基础值上
  function idleRatePerSec() {
    return idleBasePerSec() * multOf('idle');
  }

  // 各效果的当前倍率（1 + 加成）
  function multOf(effectId) { return 1 + effectBonus(effectId); }

  // 综合产出倍率 = 总倍率
  function totalMultiplier() {
    return multOf('total');
  }

  function hexToRgba(hex, alpha) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var num = parseInt(h, 16);
    return 'rgba(' + ((num >> 16) & 255) + ',' + ((num >> 8) & 255) + ',' + (num & 255) + ',' + alpha + ')';
  }

  /* ==================== 主题 ==================== */
  function applyTheme(breed) {
    var t = THEMES[breed] || THEMES['default'];
    var r = document.documentElement.style;
    r.setProperty('--c-bg', t.bg);
    r.setProperty('--c-surface', t.surface);
    r.setProperty('--c-primary', t.primary);
    r.setProperty('--c-primary-dim', t.accent);
    r.setProperty('--c-accent', t.accent);
    r.setProperty('--c-text', t.text);
    r.setProperty('--c-text-dim', t.dim);
    r.setProperty('--c-line', t.line);
    r.setProperty('--c-shadow', hexToRgba(t.primary, 0.16));
  }

  /* ==================== 存读档 ==================== */
  function saveProgress() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    window.KuroSkill.storage.set(STORAGE_KEY, {
      coins: state.coins,
      lastKeys: state.lastKeys,
      lastClicks: state.lastClicks,
      todayDate: state.todayDate,
      totalKeysAll: state.totalKeysAll,
      drawCount: state.drawCount,
      costMul: state.costMul,
      pityCounter: state.pityCounter,
      cards: state.cards,
      lastIdleAt: state.lastIdleAt
    }).catch(function () {});
  }

  function loadProgress(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (typeof raw.coins === 'number' && raw.coins >= 0) state.coins = raw.coins;
    if (typeof raw.lastKeys === 'number' && raw.lastKeys >= 0) state.lastKeys = raw.lastKeys;
    if (typeof raw.lastClicks === 'number' && raw.lastClicks >= 0) state.lastClicks = raw.lastClicks;
    if (typeof raw.todayDate === 'string') state.todayDate = raw.todayDate;
    if (typeof raw.totalKeysAll === 'number' && raw.totalKeysAll >= 0) state.totalKeysAll = raw.totalKeysAll;
    if (typeof raw.drawCount === 'number' && raw.drawCount >= 0) state.drawCount = raw.drawCount;
    if (typeof raw.costMul === 'number' && raw.costMul >= 1) state.costMul = raw.costMul;
    if (typeof raw.pityCounter === 'number' && raw.pityCounter >= 0) state.pityCounter = raw.pityCounter;
    if (typeof raw.lastIdleAt === 'number' && raw.lastIdleAt > 0) state.lastIdleAt = raw.lastIdleAt;
    if (raw.cards && typeof raw.cards === 'object') {
      state.cards = {};
      for (var id in raw.cards) {
        if (!Object.prototype.hasOwnProperty.call(raw.cards, id)) continue;
        if (CARD_MAP[id] && typeof raw.cards[id] === 'number') {
          state.cards[id] = Math.max(1, Math.floor(raw.cards[id]));
        }
      }
    }
  }

  /* ==================== 产币结算 ==================== */
  /**
   * 根据今日按键/点击增量结算猫爪币。
   * 加成链：
   *   按键部分 = 增量 × (1 + input加成) × 总倍率 × 时段倍率
   *   点击部分 = 点击增量 × (1 + click加成) × 总倍率 × 时段倍率
   *   爆发（咖啡系）= 有概率整笔双倍
   *   连击（玩具系）= 本次增量较大时额外加成
   */
  function settle(dayTotalKeys, dayTotalClicks) {
    var today = todayStr();

    // ===== 跨天 / 首次使用处理 =====
    // 首次使用（没存过日期）：基线从 0 起，今天的打字量照常结算（今天的努力算数）
    // 跨天（存的是旧日期）：基线设为「今天当前累计」，跳过本次结算
    //   —— 否则昨天的累计会被当成今天增量，重复发币（这就是之前多出 1.7 万的原因）
    if (!state.todayDate) {
      state.todayDate = today;
      state.lastKeys = 0;
      state.lastClicks = 0;
    } else if (state.todayDate !== today) {
      state.todayDate = today;
      state.lastKeys = Number(dayTotalKeys) || 0;
      state.lastClicks = Number(dayTotalClicks) || 0;
      return;
    }

    var totalKeys = Number(dayTotalKeys) || 0;
    var totalClicks = Number(dayTotalClicks) || 0;
    if (totalKeys < state.lastKeys) state.lastKeys = 0;
    if (totalClicks < state.lastClicks) state.lastClicks = 0;

    var dKeys = totalKeys - state.lastKeys;
    var dClicks = totalClicks - state.lastClicks;
    if (dKeys < 0) dKeys = 0;
    if (dClicks < 0) dClicks = 0;
    if (dKeys === 0 && dClicks === 0) {
      state.lastKeys = totalKeys;
      state.lastClicks = totalClicks;
      return;
    }

    var base = dKeys * multOf('input') + dClicks * multOf('click');
    var gained = base * totalMultiplier();

    // ===== 暴击机制 =====
    // 暴击概率 = 基础 1% + 咖啡系加成（满收集上限 33%）
    // 暴击倍率 = 基础 1.1x + 玩具系加成（满收集 2.0x）
    // 两张卡系是搭配关系：咖啡给概率，玩具给倍率
    var critChance = CRIT_BASE_CHANCE + effectBonus('burst');
    if (Math.random() < critChance) {
      var critMul = CRIT_BASE_MULT + effectBonus('combo');
      gained *= critMul;
      showCrit(critMul);
    }

    gained = Math.floor(gained);

    state.coins += gained;
    state.totalKeysAll += dKeys;
    state.lastKeys = totalKeys;
    state.lastClicks = totalClicks;

  }

  /* ==================== 挂机产出 ==================== */
  // 按经过的真实秒数补发挂机收益
  // 收益 = 基础值/秒 × 挂机倍率 × 总倍率
  function applyIdleIncome() {
    var rate = idleRatePerSec();
    if (rate <= 0) return 0;

    var now = Date.now();
    if (!state.lastIdleAt) {
      state.lastIdleAt = now;
      return 0;
    }

    var sec = (now - state.lastIdleAt) / 1000;
    if (sec > 3600) sec = 3600;    // 单次最多补 1 小时
    if (sec < 1) return 0;

    var gained = Math.floor(rate * totalMultiplier() * sec);
    state.lastIdleAt = now;
    if (gained > 0) {
      state.coins += gained;
      saveProgress();
      renderAll();
    }
    return gained;
  }

  /* ==================== 抽卡 ==================== */
  // ==================== 抽卡（动态权重）====================
  // 每张卡独立权重，已抽到的卡权重降至 0.5 倍
  // 这样越接近集齐，未收集的卡相对概率越高，避免传说卡永远抽不到
  var DUP_WEIGHT_DECAY = 0.5;

  // 每张卡的静态基础权重（按稀有度总额均分到该稀有度的每张卡）
  var BASE_CARD_WEIGHT = (function () {
    var map = {};
    for (var r = 0; r < RARITY_TABLE.length; r++) {
      var rarity = RARITY_TABLE[r].rarity;
      var w = RARITY_TABLE[r].weight;
      var n = 0;
      for (var i2 = 0; i2 < CARDS.length; i2++) {
        if (CARDS[i2].rarity === rarity) n++;
      }
      var perCard = n > 0 ? w / n : 0;
      for (var i3 = 0; i3 < CARDS.length; i3++) {
        if (CARDS[i3].rarity === rarity) map[CARDS[i3].id] = perCard;
      }
    }
    return map;
  })();

  // 每张卡的当前有效权重
  // - 已抽到的卡：权重 × 0.5^已抽次数（逐次减半，让未收集的相对更容易出）
  // - 未收集的卡：权重 × (1 + 幸运倍率)（饮品系加成，提高抽到 NEW 的概率）
  function cardWeight(card, luckBonus) {
    var base = BASE_CARD_WEIGHT[card.id] || 0;
    var owned = state.cards[card.id] || 0;
    if (owned <= 0) {
      // 未收集：幸运加成只作用于 NEW 卡
      return base * (1 + (luckBonus || 0));
    }
    return base * Math.pow(DUP_WEIGHT_DECAY, owned);
  }

  /**
   * 按动态权重抽一张卡。
   * 保底：连续 PITY_LIMIT 抽未出稀有以上时，只在稀有/史诗/传说池里抽。
   */
  function rollCard() {
    var usePity = state.pityCounter >= PITY_LIMIT - 1;
    var pool = usePity
      ? CARDS.filter(function (c) { return c.rarity !== 'common'; })
      : CARDS;
    if (pool.length === 0) pool = CARDS;

    // 幸运加成只算一次（避免每张卡都遍历）
    var luckBonus = effectBonus('luck');
    var total = 0;
    var weights = [];
    for (var i = 0; i < pool.length; i++) {
      var w = cardWeight(pool[i], luckBonus);
      weights.push(w);
      total += w;
    }
    if (total <= 0) return pool[0];

    var x = Math.random() * total;
    var acc = 0;
    for (var j = 0; j < pool.length; j++) {
      acc += weights[j];
      if (x < acc) return pool[j];
    }
    return pool[pool.length - 1];
  }

  // 概率公示用：当前实时各稀有度占比
  function currentRarityOdds() {
    var sum = { common: 0, rare: 0, epic: 0, legendary: 0 };
    var total = 0;
    for (var i = 0; i < CARDS.length; i++) {
      var w = cardWeight(CARDS[i]);
      sum[CARDS[i].rarity] += w;
      total += w;
    }
    var out = {};
    for (var k in sum) out[k] = total > 0 ? (sum[k] / total * 100) : 0;
    return out;
  }

  function doDraw() {
    if (state.busy) return;

    var cost = currentCost();
    if (state.coins < cost) return;

    state.busy = true;
    state.coins -= cost;

    state.drawCount += 1;

    var card = rollCard();
    var rarity = card.rarity;

    if (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary') {
      state.pityCounter = 0;
    } else {
      state.pityCounter += 1;
    }

    // ===== 重复物件机制 =====
    // 第 N 次抽到同一物件：权重降为 0.5^(N-1)
    // 返还 = 当次成本 × (1 - 权重) × 工具返还倍率 × 0.5
    var gotCount = state.cards[card.id] || 0;   // 已抽到次数
    var isDup = gotCount > 0;
    var returnCoins = 0;
    var newCount = gotCount + 1;
    var weight = 1;

    state.cards[card.id] = newCount;

    if (!isDup) {
      // 首次获得：提升后续抽卡成本（防后期套利）
      growCostOnNew(card.rarity);
    }

    if (isDup) {
      // 第 newCount 次抽到 -> 权重 0.5^(newCount-1)
      weight = Math.pow(0.5, newCount - 1);
      var returnRate = 1 - weight;                       // 返还比例
      var freebieMul = multOf('freebie');                // 工具系：重复返还倍率
      // 返还基于「当次抽卡的实际成本」，再打 5 折
      // 工具倍率封顶 1.8，最高返还比例 = 1.0 × 1.8 × 0.5 = 90% < 100%，天然不可套利
      returnCoins = Math.floor(cost * returnRate * freebieMul * 0.5);
      if (returnCoins > 0) state.coins += returnCoins;
    }

    // ===== 天气系：抽卡返利 =====
    // 触发概率 = 暴击概率（基础 1% + 咖啡系，上限 33%）
    // 返还比例 = 基础 1% + 天气系加成（上限 33%）
    var refundChance = CRIT_BASE_CHANCE + effectBonus('burst');
    var refundRate = REFUND_BASE_RATE + effectBonus('refund');
    var refundCoins = 0;
    if (Math.random() < refundChance) {
      refundCoins = Math.floor(cost * refundRate);
      if (refundCoins > 0) {
        state.coins += refundCoins;
        showRefund(refundCoins);
      }
    }

    showResult(card, isDup, newCount, weight, returnCoins);
    saveProgress();
    renderAll();
    if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderCollection(); }

    state.busy = false;
  }

  /* ==================== 渲染 ==================== */
  var refundTimer = null;
  // 抽卡返利提示
  function showRefund(amount) {
    var el = $('crit-toast');
    if (!el) return;
    el.textContent = '抽卡返利 +' + fmt(amount) + ' 币';
    el.classList.remove('is-crit');
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = '';
    if (refundTimer) clearTimeout(refundTimer);
    refundTimer = setTimeout(function () { el.hidden = true; }, 1800);
  }

  var critTimer = null;
  // 暴击提示：短暂显示 "暴击 ×2.5"
  function showCrit(mul) {
    var el = $('crit-toast');
    if (!el) return;
    // 每次都重建内容（避免被返利提示覆盖后找不到子元素）
    el.textContent = '暴击 ×' + mul.toFixed(1);
    el.classList.add('is-crit');
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = '';
    if (critTimer) clearTimeout(critTimer);
    critTimer = setTimeout(function () { el.hidden = true; }, 1600);
  }

  function renderWallet() {
    $('val-coin').textContent = fmt(state.coins);
    // 总倍率用百分比显示（+8.3%），比 ×1.083 更直观，小数值也不丢
    var mult = totalMultiplier();
    var bonusPct = (mult - 1) * 100;
    $('val-rate').textContent = (bonusPct >= 0 ? '+' : '') + bonusPct.toFixed(1) + '%';

    var idleEl = $('val-idle');
    if (idleEl) {
      var perSec = idleRatePerSec() * totalMultiplier();
      if (perSec <= 0) {
        idleEl.textContent = '0/s';
      } else if (perSec < 1) {
        idleEl.textContent = perSec.toFixed(2) + '/s';
      } else {
        idleEl.textContent = perSec.toFixed(1) + '/s';
      }
    }
  }

  function renderDrawButton() {
    var btn = $('btn-draw');
    var cost = currentCost();

    $('draw-main').textContent = '抽 卡';
    $('val-cost').textContent = fmt(cost);
    btn.disabled = state.coins < cost;

    if (state.coins < cost) {
      $('draw-hint').textContent = '还差 ' + fmt(cost - state.coins) + ' 币';
    } else {
      $('draw-hint').textContent = '抽到新卡会提升成本';
    }
  }

  function ownedCount() {
    var n = 0;
    for (var id in state.cards) {
      if (Object.prototype.hasOwnProperty.call(state.cards, id)) n += 1;
    }
    return n;
  }

  function renderBadge() {
    $('owned-badge').textContent = String(ownedCount());
  }

  var PAGE_SIZE = 24;

  // 当前筛选后的卡牌列表
  function filteredCards() {
    if (state.filter === 'all') return CARDS;
    return CARDS.filter(function (c) { return c.series === state.filter; });
  }

  // 图鉴收集计数（按当前筛选）
  function filteredOwned(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      if (state.cards[list[i].id]) n += 1;
    }
    return n;
  }

  // 加成总览（每系列一条）
  function renderBonusPanel() {
    var el = $('bonus-panel');
    el.innerHTML = '';
    var keys = Object.keys(EFFECT_DEF);
    var maxShow = 0.5;   // 进度条 100% 对应 50% 加成
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var def = EFFECT_DEF[k];
      var bonus = effectBonus(k);
      var pct = (bonus * 100).toFixed(1);

      var row = document.createElement('div');
      row.className = 'bonus-row';

      var nm = document.createElement('span');
      nm.className = 'bonus-name';
      nm.textContent = def.label;
      row.appendChild(nm);

      var bar = document.createElement('div');
      bar.className = 'bonus-bar';
      var fill = document.createElement('div');
      fill.className = 'bonus-fill';
      fill.style.width = Math.min(100, (bonus / maxShow) * 100) + '%';
      bar.appendChild(fill);
      row.appendChild(bar);

      var val = document.createElement('span');
      val.className = 'bonus-val' + (bonus <= 0 ? ' zero' : '');
      val.textContent = '+' + pct + '%';
      row.appendChild(val);

      el.appendChild(row);
    }
  }

  function renderTabs() {
    var el = $('sheet-tabs');
    el.innerHTML = '';

    function mk(label, value) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab-chip' + (state.filter === value ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', function () {
        state.filter = value;
        state.page = 0;
        renderTabs();
        renderCollection();
      });
      el.appendChild(b);
    }

    mk('全部', 'all');
    for (var i = 0; i < SERIES_NAMES.length; i++) {
      mk(SERIES_NAMES[i], SERIES_NAMES[i]);
    }
  }

  function renderCollection() {
    var grid = $('card-grid');
    var list = filteredCards();
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

    if (state.page >= totalPages) state.page = totalPages - 1;
    if (state.page < 0) state.page = 0;

    var from = state.page * PAGE_SIZE;
    var slice = list.slice(from, from + PAGE_SIZE);

    grid.innerHTML = '';

    for (var i = 0; i < slice.length; i++) {
      var card = slice[i];
      var level = state.cards[card.id] || 0;

      var cell = document.createElement('div');
      cell.className = 'card-cell r-' + card.rarity + (level > 0 ? ' owned' : ' locked');

      var icon = document.createElement('div');
      icon.className = 'card-icon';
      icon.textContent = level > 0 ? card.icon : '❔';
      cell.appendChild(icon);

      var name = document.createElement('div');
      name.className = 'card-name';
      name.textContent = level > 0 ? card.name : '???';
      cell.appendChild(name);

      if (level > 0) {
        var lv = document.createElement('div');
        lv.className = 'card-lv';
        lv.textContent = '×' + level;
        cell.appendChild(lv);
      }
      grid.appendChild(cell);
    }

    // 分页信息
    $('page-cur').textContent = String(state.page + 1);
    $('page-total').textContent = String(totalPages);
    $('btn-prev-page').disabled = state.page <= 0;
    $('btn-next-page').disabled = state.page >= totalPages - 1;

    // 收集计数（当前筛选）
    $('sheet-owned').textContent = String(filteredOwned(list));
    $('sheet-total').textContent = String(list.length);
  }

  function renderLegend() {
    var el = $('sheet-legend');
    el.innerHTML = '';
    // 用实时概率（随收集进度变化），而不是固定的初始权重
    var odds = currentRarityOdds();
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      var it = RARITY_TABLE[i];
      var span = document.createElement('span');
      var dot = document.createElement('i');
      dot.className = 'legend-dot r-' + it.rarity;
      span.appendChild(dot);
      span.appendChild(document.createTextNode(
        RARITY_LABEL[it.rarity] + ' ' + odds[it.rarity].toFixed(1) + '%'
      ));
      el.appendChild(span);
    }
  }

  function renderAll() {
    renderWallet();
    renderDrawButton();
    renderBadge();
    renderCollection();
  }

  function showResult(card, isDup, gotCount, weight, returnCoins) {
    var box = $('result');
    box.hidden = false;
    var idle = $('idle');
    if (idle) idle.hidden = true;
    box.style.borderColor = 'var(--c-primary)';

    var rarityEl = $('result-rarity');
    rarityEl.textContent = RARITY_LABEL[card.rarity] || card.rarity;
    rarityEl.className = 'pick-rarity r-' + card.rarity;

    $('result-icon').textContent = card.icon;
    $('result-name').textContent = card.name;

    var def = EFFECT_DEF[card.effect];
    var perPct = (def.per * RARITY_MULT[card.rarity] * 100).toFixed(2);
    $('result-effect').textContent = def.label + ' +' + perPct + '% / 张';

    var dupEl = $('result-dup');
    if (isDup) {
      dupEl.hidden = false;
      // 第 N 次抽到 · 权重 XX% · 返还 N 币
      var weightPct = Math.round(weight * 100);
      dupEl.innerHTML =
        '第 <b>' + gotCount + '</b> 次抽到 · 权重 ' + weightPct + '%' +
        (returnCoins > 0 ? ' · 返还 <b>' + fmt(returnCoins) + '</b> 币' : '');
    } else {
      dupEl.hidden = true;
    }

    var cardEl = $('result');
    cardEl.style.animation = 'none';
    void cardEl.offsetHeight;
    cardEl.style.animation = '';
  }

  /* ==================== 面板 / 弹窗 ==================== */
  function openSheet() {
    $('sheet-mask').hidden = false;
    $('sheet').hidden = false;
  }
  function closeSheet() {
    $('sheet-mask').hidden = true;
    $('sheet').hidden = true;
  }

  function openModal(title, html) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal').hidden = false;
  }
  function closeModal() { $('modal').hidden = true; }

  function showRates() {
    var odds = currentRarityOdds();
    var rows = '';
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      var it = RARITY_TABLE[i];
      rows += '<div class="rate-row"><span class="rate-key">' + RARITY_LABEL[it.rarity] +
        '</span><span class="rate-val">' + odds[it.rarity].toFixed(2) + '%</span></div>';
    }
    rows += '<div class="note-text">' +
      '以上为<b>当前实时概率</b>，会随你的收集进度变化。<br>' +
      '<br>' +
      '<b>动态权重</b>：每张卡独立计算权重，<b>已抽到的卡权重降为 50%</b>，' +
      '所以越接近集齐，未收集的卡越容易出（含传说）。<br>' +
      '<br>' +
      '保底：连续 ' + PITY_LIMIT + ' 抽未出稀有以上，下一抽必定稀有以上。<br>' +

      '所有概率在本地计算，无服务端参与。' +
      '</div>';
    openModal('概率公示', rows);
  }

  function confirmReset() {
    openModal('重置进度',
      '<p>清空所有猫爪币与卡牌收藏？</p>' +
      '<p class="note-text" style="border:none;padding:0;margin-top:6px">不可撤销，仅影响本机存档。</p>' +
      '<div class="reset-actions">' +
      '<button type="button" class="reset-btn" id="btn-cancel-reset">取消</button>' +
      '<button type="button" class="reset-btn danger" id="btn-do-reset">确定重置</button>' +
      '</div>');

    var cancel = $('btn-cancel-reset');
    var confirm = $('btn-do-reset');
    if (cancel) cancel.addEventListener('click', closeModal);
    if (confirm) confirm.addEventListener('click', function () {
      // 先取当前今日累计值，作为新的结算基线
      // 否则 lastKeys 归零后，下一轮轮询会把今天已打的全部按键当成增量再发一遍币
      function finishReset(baseKeys, baseClicks) {
        state.coins = 0;
        state.lastKeys = baseKeys;        // 基线 = 当前已打数量（从现在开始算）
        state.lastClicks = baseClicks;
        state.totalKeysAll = 0;
        state.drawCount = 0;
        state.costMul = 1;
        state.pityCounter = 0;
        state.cards = {};
        state.todayDate = todayStr();
        state.lastIdleAt = Date.now();    // 重置挂机计时，避免补发离线收益
        state.page = 0;
        state.filter = 'all';
        saveProgress();
        renderAll();
        $('result').hidden = true;
        var idleEl = $('idle');
        if (idleEl) idleEl.hidden = false;
        closeModal();
      }

      if (window.KuroSkill && window.KuroSkill.activity) {
        window.KuroSkill.activity.getDay(todayStr())
          .then(function (day) {
            var k = (day && typeof day.totalKeys === 'number') ? day.totalKeys : 0;
            var c = 0;
            if (day && Array.isArray(day.hourlyClicks)) {
              for (var i = 0; i < day.hourlyClicks.length; i++) {
                c += Number(day.hourlyClicks[i]) || 0;
              }
            }
            finishReset(k, c);
          })
          .catch(function () { finishReset(0, 0); });
      } else {
        finishReset(0, 0);
      }
    });
  }

  /* ==================== 猫咪 ==================== */
  function loadCatSnapshot() {
    if (!window.KuroSkill || !window.KuroSkill.pet || !window.KuroSkill.pet.captureSnapshot) {
      return Promise.resolve();
    }
    return window.KuroSkill.pet.captureSnapshot({ pose: 'current', width: 240, height: 240 })
      .then(function (res) {
        if (res && res.dataUrl) {
          var img = $('cat-img');
          img.src = res.dataUrl;
          img.classList.remove('hidden');
          var fb = $('cat-fallback');
          if (fb) fb.classList.add('hidden');
        }
      })
      .catch(function () {});
  }

  /* ==================== 启动 ==================== */
  function bindEvents() {
    var drawBtn = $('btn-draw');
    if (drawBtn) drawBtn.addEventListener('click', doDraw);

    var openBtn = $('btn-open-cards');
    if (openBtn) openBtn.addEventListener('click', function () {
      renderLegend();
      renderBonusPanel();
      renderTabs();
      renderCollection();
      openSheet();
    });

    var prevBtn = $('btn-prev-page');
    if (prevBtn) prevBtn.addEventListener('click', function () {
      if (state.page > 0) { state.page -= 1; renderCollection(); }
    });
    var nextBtn = $('btn-next-page');
    if (nextBtn) nextBtn.addEventListener('click', function () {
      // 显式检查上限，不依赖 renderCollection 的兜底
      var totalPages = Math.max(1, Math.ceil(filteredCards().length / PAGE_SIZE));
      if (state.page < totalPages - 1) {
        state.page += 1;
        renderCollection();
      }
    });

    var closeBtn = $('btn-close-cards');
    if (closeBtn) closeBtn.addEventListener('click', closeSheet);

    var mask = $('sheet-mask');
    if (mask) mask.addEventListener('click', closeSheet);

    var ratesBtn = $('btn-rates');
    if (ratesBtn) ratesBtn.addEventListener('click', showRates);

    var resetBtn = $('btn-reset');
    if (resetBtn) resetBtn.addEventListener('click', confirmReset);

    var modalClose = $('btn-modal-close');
    if (modalClose) modalClose.addEventListener('click', closeModal);

    var modal = $('modal');
    if (modal) modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
        closeSheet();
      }
    });
  }

  function refreshFromHost() {
    if (!window.KuroSkill || !window.KuroSkill.activity) return Promise.resolve();
    // 永远查「今天」的数据，不能用存档里的旧日期（否则跨天后会读到昨天数据）
    return window.KuroSkill.activity.getDay(todayStr())
      .then(function (day) {
        if (day && typeof day.totalKeys === 'number') {
          var ck = 0;
          if (Array.isArray(day.hourlyClicks)) {
            for (var hi = 0; hi < day.hourlyClicks.length; hi++) ck += Number(day.hourlyClicks[hi]) || 0;
          }
          settle(day.totalKeys, ck);
          saveProgress();
          renderAll();
        }
      })
      .catch(function () {});
  }

  function boot() {
    bindEvents();
    renderLegend();
    renderTabs();
    renderAll();

    if (!window.KuroSkill) {
      state.live = false;
      return;
    }
    state.live = true;

    window.KuroSkill.ready().then(function (init) {
      if (init) {
        if (init.locale) {
          state.lang = String(init.locale).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (init.petMeta) {
          state.catMeta = init.petMeta;
          applyTheme(init.petMeta.breed);
        }
      }
      return window.KuroSkill.storage.get(STORAGE_KEY).catch(function () { return null; });
    }).then(function (raw) {
      loadProgress(raw);
      state.todayDate = state.todayDate || todayStr();
      renderAll();
      return refreshFromHost();
    }).then(function () {
      return loadCatSnapshot();
    }).catch(function () {});

    // ===== 实时同步：每 3 秒轮询（不依赖宿主是否推 activity-tick）=====
    if (state.pollTimer) clearInterval(state.pollTimer);
    state.pollTimer = setInterval(function () {
      if (document.hidden) return;
      refreshFromHost().then(function () {
        applyIdleIncome();
      }).catch(function () {});
    }, 3000);

    if (window.KuroSkill.on) {
      try {
        window.KuroSkill.on('activity-tick', function (day) {
          if (day && typeof day.totalKeys === 'number') {
            var ck2 = 0;
            if (Array.isArray(day.hourlyClicks)) {
              for (var hj = 0; hj < day.hourlyClicks.length; hj++) ck2 += Number(day.hourlyClicks[hj]) || 0;
            }
            settle(day.totalKeys, ck2);
              saveProgress();
            renderAll();
          }
        });
      } catch (e) { /* 宿主不支持时忽略 */ }

      try {
        window.KuroSkill.on('pet-changed', function (meta) {
          if (meta) {
            state.catMeta = meta;
            applyTheme(meta.breed);
            loadCatSnapshot();
          }
        });
      } catch (e) { /* 同上 */ }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
