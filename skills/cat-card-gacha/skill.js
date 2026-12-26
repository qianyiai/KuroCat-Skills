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

  // 每张卡的加成系数（per × 稀有度系数 × 1次生效）
  // per 精确校准：每个系列「抽满该系全部卡」时加成恰好 = cap
  //   per = cap / Σ(稀有度系数 × 该稀有度卡数)
  //   普通=1 稀有=4 史诗=12 传说=40
  // 现在每个系列的稀有度组合完全一致：普通30 + 稀有15 + 史诗4 + 传说1
  //   系数和 = 30×1 + 15×4 + 4×12 + 1×40 = 178
  // 玩家必须集齐该系才能吃满，中途不会提前溢出
  var SERIES_COEF_SUM = 178;

  var EFFECT_DEF = {
    input:     { label: '输入倍率', desc: '按键产出',      per: 1.0 / 178,    cap: 1.0 },
    click:     { label: '点击倍率', desc: '点击产出',      per: 10.0 / 178,   cap: 10.0 },
    burst:     { label: '暴击概率', desc: '触发暴击的概率', per: 0.33 / 178,  cap: 0.33 },
    total:     { label: '总倍率',   desc: '全部产出',      per: 1.0 / 178,    cap: 1.0 },
    luck:      { label: '幸运倍率', desc: '提高获得新卡的概率', per: 1.0 / 178, cap: 1.0 },
    idle:      { label: '挂机倍率', desc: '离线产出',      per: 1.0 / 178,    cap: 1.0 },
    discount:  { label: '抽卡折扣', desc: '降低抽卡成本',  per: 0.5 / 178,    cap: 0.5 },
    freebie:   { label: '重复返还', desc: '重复卡返还',    per: 0.8 / 178,    cap: 0.8 },
    combo:     { label: '暴击倍率', desc: '提升暴击倍数',  per: 0.9 / 178,    cap: 0.9 },
    refund:    { label: '抽卡返利', desc: '抽卡时按概率返还部分成本', per: 0.33 / 178, cap: 0.33 }
  };

  // 稀有度 -> 卡牌强度系数（影响每级加成与基础值）
  // 稀有度系数（影响单卡每级加成）：普通1 稀有4 史诗12 传说40
  var RARITY_MULT = { common: 1, rare: 4, epic: 12, legendary: 40 };

  /* 稀有度按「系列内变体序号」分配，而不是按全局索引连续切分。
   * 旧做法（idx<300 普通、<450 稀有…）会让传说卡全部集中在最后一个系列（天气），
   * 史诗集中在后半段几个系列，导致各系列强度严重失衡（天气总系数是最低系列的 4.3 倍）。
   *
   * 每个系列 50 张（10 组 × 5 变体档），按下列规则分配，10 个系列完全一致：
   *   tier 0-2（30 张）→ 普通
   *   tier 3  （10 张）→ 稀有
   *   tier 4  （10 张）→ 前 4 张史诗、第 5 张传说、其余 5 张稀有
   * 全局合计：普通 300、稀有 150、史诗 40、传说 10。
   */
  /* 每个系列里「最压轴」的物件组，其最高档变体作为该系唯一的传说卡。
   * 让传说卡落在玩家认知里最有分量的物件上，而不是机械地取第 5 组。
   * 史诗卡则从同系列剩余组中挑 4 个高档物件（gi 靠后的优先）。
   */
  var LEGENDARY_GROUP = {
    keyboard: 8,   // 客制化键盘（透明键盘）
    mouse:    5,   // 轨迹球鼠标（专业轨迹球）
    coffee:   5,   // V60手冲（法压壶咖啡）
    snack:    1,   // 牛奶巧克力（手工巧克力）
    drink:    4,   // 清香乌龙（铁观音）
    cat:      5,   // 缅因猫（红虎斑缅因）
    desk:     1,   // 24寸显示器（曲面显示器）
    tool:     8,   // 小号裁纸刀（美工刀）
    toy:      8,   // 迷你爬架（靠墙爬架）
    weather:  9    // 微虹（天光）
  };

  // 史诗卡所在的组（每系列 4 个，排除传说组）
  var EPIC_GROUPS = {
    keyboard: [9, 6, 7, 3],
    mouse:    [9, 4, 6, 8],
    coffee:   [9, 8, 3, 7],
    snack:    [7, 9, 6, 5],
    drink:    [0, 1, 3, 7],
    cat:      [2, 3, 9, 4],
    desk:     [2, 7, 8, 9],
    tool:     [4, 2, 3, 7],
    toy:      [9, 1, 2, 7],
    weather:  [2, 5, 3, 4]
  };

  var EPIC_IN_TOP_TIER = 4;    // 保留：tier 4 档里前 4 个物件为史诗
  var LEGENDARY_AT_GI = 4;     // 保留：tier 4 档里第 5 个物件（gi=4）为传说

  function rarityOfCard(tier, gi, seriesId) {
    if (tier < 3) return 'common';          // tier 0-2
    if (tier === 3) return 'rare';          // tier 3

    // tier 4（最高档变体）：只有被指定的组才是史诗/传说，其余仍为稀有
    var legendGi = LEGENDARY_GROUP[seriesId];
    var epicList = EPIC_GROUPS[seriesId] || [];
    if (gi === legendGi) return 'legendary';
    if (epicList.indexOf(gi) >= 0) return 'epic';
    return 'rare';
  }

  /* 每个物件组的专属 emoji。
   * 旧做法整系列共用 s.i，导致 50 张卡长得一模一样、看图分不出卡。
   * 现按「物件组」逐步配图标，同组内的 5 个真实变体（青轴/红轴…）共用一个能代表该物件的图标。
   * 顺序与 SERIES[n].g 一一对应，每个系列 10 个，共 100 个。
   */
  var ICONS_BY_SERIES = {
    // 键盘（🎛️ 轴体开关 / ✨ 轻薄 / 🔢 键数 / 🎮 电竞）
    keyboard: ['⌨️','🎛️','⚡','🔢','✨','📶','🕰️','🧩','🎨','🎮'],
    // 鼠标（✈️ 轻盈 / 🤲 掌托）
    mouse:    ['🖱️','📶','🖐️','🤫','🎮','🔮','✈️','🤲','🔀','🧲'],
    // 咖啡
    coffee:   ['🧊','🌿','🍫','☁️','❄️','⏳','🥃','🌾','🥥','🌸'],
    // 零食
    snack:    ['🥔','🍫','🍪','🍬','🥜','🍭','🍘','🍮','☁️','🥠'],
    // 饮品（🥤 奶茶 / 🍶 豆浆等）
    drink:    ['🥤','🥤','💧','🍋','🍵','🍶','🥣','🥥','💦','🏔️'],
    // 猫咪
    cat:      ['🐱','🐯','🤍','💙','🐈‍⬛','🦁','🐈','🐾','🐄','🌺'],
    // 桌面（🌿 盆栽）
    desk:     ['💡','🖥️','💻','🟫','📦','🖊️','📝','🌿','🌀','💨'],
    // 工具
    tool:     ['🗒️','📎','🗜️','🎗️','✂️','📏','🧽','🖍️','🔪','🕳️'],
    // 玩具（🗼 通天爬架）
    toy:      ['🧶','🔴','🎣','🐾','📦','🔔','🧵','🏰','🗼','🛏️'],
    // 天气
    weather:  ['☀️','🌧️','❄️','🌫️','🍃','⚡','☁️','🧊','💧','🌈']
  };

  // 取出某系列某物件组的图标；表未覆盖时回落到系列图标
  function iconOf(seriesId, gi, fallback) {
    var arr = ICONS_BY_SERIES[seriesId];
    if (arr && arr[gi]) return arr[gi];
    return fallback;
  }

  /* 每个物件组的趣味文案（与 ICONS_BY_SERIES 的索引一一对应）。
   * 描述的是该物件的「性格」，抽到时会显示在卡面名字下方。
   */
  var FLAVOR_BY_SERIES = {
    keyboard: [
      '按下去有塑料回弹声的入门款',
      '段落感清晰，室友的噩梦',
      '键程绵密，打字像踩在云上',
      '短小精悍，桌面立刻腾出半米',
      '薄得像片饼干，敲它像敲桌面',
      '一根线都嫌多余',
      '每敲一下都有打字机的穿越感',
      '左右手分开，肩膀终于不酸了',
      '自己焊的轴，自己上的漆',
      '灯效全开，像在开演唱会'
    ],
    mouse: [
      '线材缠成一团也照样好用',
      '少一根线，桌面清爽一分',
      '手腕终于不用拧着了',
      '点它一声不响，适合深夜',
      '甩枪快准狠的那种',
      '拇指拨球，鼠标原地不动',
      '轻到几乎没有重量',
      '手掌有地方放，久用不累',
      '三台设备来回跳，一键切换',
      '没有滚轮，滚动靠手势'
    ],
    coffee: [
      '冰块遇上浓缩，夏天的救星',
      '香草味先甜，咖啡味后到',
      '巧克力压住了苦味',
      '奶泡厚到能立住勺子',
      '冷泡十二小时，只为一杯顺口',
      '手冲壶绕圈的那一刻最治愈',
      '三十毫升，喝完精神一整天',
      '燕麦奶的清香，乳糖不耐也能喝',
      '椰香混着咖啡，像在度假',
      '桂花香一飘，秋天就来了'
    ],
    snack: [
      '拆开就没停过的那种',
      '苦得刚刚好，回甘很长',
      '咔嚓一声，办公室警报解除',
      'Q 弹的口感，一颗接一颗',
      '一把坚果，假装很养生',
      '酸酸甜甜，嚼着上瘾',
      '咸香酥脆，配茶正好',
      '焦糖在舌头上化开',
      '棉花一样化在嘴里',
      '卷得紧实，咬下去掉渣'
    ],
    drink: [
      '珍珠沉底，吸管一戳全涌上来',
      '气泡冲鼻那一瞬间最爽',
      '气泡细密，喝起来不呛',
      '手打过的柠檬才够香',
      '茶汤清亮，回甘很久',
      '现磨的豆香，早上第一口',
      '酸得刚好，配水果更香',
      '椰香浓到像在喝奶',
      '气泡水加柠檬，零负担',
      '清冽得能尝出山的味道'
    ],
    cat: [
      '一天到晚想着吃的橘色胖子',
      '野性有余，撒娇不足',
      '毛软声甜，抱起来就不想放',
      '圆脸厚毛，看着就很贵',
      '重点色脸，天生自带眼线',
      '大到像只小狮子',
      '没毛但很暖，冬天抱着正合适',
      '耳朵折下来，看着就很委屈',
      '黑白配色，永远像穿了礼服',
      '三种颜色凑在一起就是它'
    ],
    desk: [
      '夹在桌沿，光只照在键盘上',
      '一整块面板，桌面瞬间高级',
      '笔记本抬高，脖子就舒服了',
      '垫子够大，鼠标才有地方跑',
      '桌面清爽，心情也跟着清爽',
      '笔都立起来，桌面就不乱',
      '随手一撕，记下马上忘的事',
      '一抹绿色，眼睛能歇一会儿',
      '夏天就靠它续命',
      '雾气一飘，空气都变柔和了'
    ],
    tool: [
      '颜色够亮，贴哪儿都显眼',
      '银光一闪，纸张就整齐了',
      '压一下就钉好，不用锤子',
      '啪一声撕开，最解压的声音',
      '剪纸的手感，小时候就练过',
      '量得准，画得直',
      '擦得干净，纸面不起毛',
      '划过重点，复习才有方向',
      '刀片一推，包装立刻打开',
      '打孔打得整齐，归档方便'
    ],
    toy: [
      '滚到沙发底下就再也找不回',
      '红点一晃，猫就疯了',
      '羽毛一晃，猫就跳起来',
      '抓得稀烂也舍不得换',
      '纸箱永远比猫窝有吸引力',
      '铃铛一响，猫就冲过来',
      '长杆一挥，猫能飞起来',
      '钻进去就不出来',
      '从地板一路爬到天花板',
      '团成一团睡一整晚'
    ],
    weather: [
      '阳光斜进来，影子拉得很长',
      '雨点很小，落在窗上没声音',
      '第一场雪，猫会趴在窗边看',
      '雾把楼都藏起来了',
      '风一吹，窗帘就飘起来',
      '雷声很远，雨还没到',
      '云很薄，天是淡蓝色的',
      '窗上结了一层薄薄的霜',
      '叶子上挂着几颗露珠',
      '雨停后那道弧，只有几分钟'
    ]
  };

  // 取卡牌文案：按系列 + 物件组索引
  function flavorOf(seriesId, gi) {
    var arr = FLAVOR_BY_SERIES[seriesId];
    if (arr && arr[gi]) return arr[gi];
    return '';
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
      var rarity = rarityOfCard(tier, gi, s.id);
      var pad = idx % 100;
      var idNum = String(Math.floor(idx / 100)) + (pad < 10 ? '0' : '') + String(pad);
      list.push({
        id: 'c' + idNum,
        name: nm,
        icon: iconOf(s.id, gi, s.i),
        flavor: flavorOf(s.id, gi),
        rarity: rarity,
        series: s.n,
        seriesId: s.id,
        effect: s.e,
        tier: tier,
        gi: gi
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
  var RARITY_RANK = { common: 0, rare: 1, epic: 2, legendary: 3 };

  /* 碎片兑换：重复抽到一张卡按稀有度得 1 / 2 / 3 / 4 枚碎片；
   * 用碎片可兑换指定稀有度的「未收集新卡」，避免兑换到重复卡白浪费。
   * 档位递增：普通 10 / 稀有 20 / 史诗 40 / 传说 80。
   */
  var SHARD_GAIN = { common: 1, rare: 2, epic: 3, legendary: 4 };
  var SHARD_COST = { common: 10, rare: 20, epic: 40, legendary: 80 };
  var SHARD_ORDER = ['common', 'rare', 'epic', 'legendary'];

  var BASE_COST = 100;
  // 暴击 / 返利的基础值（即使没有任何卡也生效）
  var CRIT_BASE_CHANCE = 0.01;   // 基础暴击概率 1%
  var CRIT_BASE_MULT = 1.1;      // 基础暴击倍率 1.1x
  var REFUND_BASE_RATE = 0.01;   // 基础返利比例 1%

  var COST_K = 4.627;    // 成本增长系数（满价 10000，折扣 50% 后 = 5000）
  // 史诗保底：连续 20 抽未出史诗及以上时，下一抽必定出史诗及以上
  var PITY_EPIC_LIMIT = 20;

  /* ==================== 节日彩蛋（独立卡池）====================
   * 纯本地按日期触发：每个节日当天首次抽卡，必出对应节日卡，且全额返还成本。
   * 节日卡不进 500 张图鉴分母、不分稀有度、不参与保底与成本成长。
   *
   * 日期来源：
   *   - 公历节日：固定月-日
   *   - 农历节日：2025–2030 年公历日期表（纯本地无法算农历，逐年写死）
   * 领取记录存 state.festivals['YYYY-MM-DD'] = true，同一天只能领一次。
   */
  var FESTIVALS = [
    // id, 名称, 公历月-日 or 农历表 key, 卡名, 图标, 奖励, 10 条祝福语（每次随机抽一条）
    { id: 'newyear', name: '元旦', md: '01-01', card: '新年猫咪', icon: '🎆',
      reward: { coins: 11, dynamicYear: true, shards: 11 },
      wishes: [
        '新的一年，猫爪轻敲，好运打开。',
        '旧年翻篇，新年开机，猫在键盘上等你。',
        '元旦第一天，先摸摸猫，再干活。',
        '新年第一天，愿你有猫有闲有钱。',
        '一年之计在于元旦，一喵之计在于吃。',
        '日历翻到新的一页，猫还是那只猫。',
        '新年快乐，愿你的猫不再打翻水杯。',
        '新的一年，猫毛仍满天，笑声也一样。',
        '元旦宜：睡觉、摸猫、发呆、抽卡。',
        '愿新年每个清晨，都有猫在床边。'
      ] },
    { id: 'valentine', name: '情人节', md: '02-14', card: '心动猫猫', icon: '💝',
      reward: { coins: 1314, extraCoins: 520 },
      wishes: [
        '愿你的猫和喜欢的人，都在身边。',
        '情人节快乐，先爱自己，再爱猫。',
        '有一人心动，有一猫相陪，就够了。',
        '愿所有喜欢，都有回应。',
        '1314 的承诺，先对猫说一遍。',
        '巧克力的甜，不如猫蹭你一下。',
        '情人节宜：表白、抱猫、吃甜的。',
        '愿你的心动，不必等待。',
        '今天不说情话，就摸摸猫的头。',
        '爱意萌动，猫也知心。'
      ] },
    { id: 'spring', name: '春节', lunar: 'chunjie', card: '福猫临门', icon: '🧧',
      reward: { coins: 8888, shards: 88 },
      wishes: [
        '喵喵招财，岁岁平安。',
        '新春大吉，猫肥家润。',
        '福猫临门，万事顺意。',
        '过年好！红包归你，猫条归我。',
        '新年新气象，猫也换新毛。',
        '爆竹声中一岁除，猫在沙发打呼噜。',
        '愿你新的一年，猫粮管够，好运管够。',
        '春节快乐，愿家人与猫都健康。',
        '恭喜发财，猫爪捏出好彩头。',
        '新的一年，日子像猫肚皮一样软。'
      ] },
    { id: 'prank', name: '愚人节', md: '04-01', card: '捣蛋猫猫', icon: '🤡',
      reward: null,   // 愚人节：什么都不送，因为你被整啦
      wishes: [
        '今天不许严肃，只许开心。',
        '愚人节快乐——等等，你被整了！',
        '今天说的每句话，请自动倒着听。',
        '猫说：我平时不爱捣蛋，这句是假的。',
        '愚人节彩蛋？什么奖励也没有，惊喜吧！',
        '今天不上当的人，才是真正的聪明人。',
        '猫偷偷把你鼠标挪了五毫米。',
        '愚人节限定：今天的猫格外乖（骗你的）。',
        '被整到就笑一笑，反正明天不是愚人节。',
        '愿你的生活，少一点套路，多一点猫。'
      ] },
    { id: 'dragon', name: '端午', lunar: 'duanwu', card: '粽子猫咪', icon: '🫔',
      reward: { coins: 5000 },
      wishes: [
        '粽叶清香，猫也安康。',
        '端午安康，愿你被粽子和猫包围。',
        '龙舟划得快，猫在岸边看热闹。',
        '端午吃粽子，甜咸都快乐。',
        '五月初五，挂艾插蒲，猫在身边。',
        '愿你的日子，像粽子一样包得紧紧实实。',
        '端午安康，猫也平安。',
        '粽香四溢的时候，猫先闻到了。',
        '吃粽不忘挂艾，摸猫不忘加餐。',
        '端午到，愿烦恼随水流走。'
      ] },
    { id: 'children', name: '儿童节', md: '06-01', card: '童趣猫猫', icon: '🎈',
      reward: { shards: 61 },
      wishes: [
        '永远保有捏猫的游戏心。',
        '儿童节快乐，愿你也像猫一样简单快乐。',
        '今天可以名正言顺地幼稚。',
        '愿你心里住着一只永远长不大的小猫。',
        '气球、糖果和猫，童年的三件套。',
        '大人也要有糖吃，也要有猫抱。',
        '愿你的童心，比猫的好奇心还持久。',
        '六一快乐，今天不想长大。',
        '猫也会撒娇，今天的你也要。',
        '愿你眼里永远有光，怀里永远有猫。'
      ] },
    { id: 'qixi', name: '七夕', lunar: 'qixi', card: '鹊桥猫猫', icon: '💫',
      reward: { coins: 777, shards: 7 },
      wishes: [
        '搭一座桥，让想念的人不再远。',
        '七夕快乐，愿有情人终成眷属。',
        '鹊桥之上，星河为证。',
        '愿你今年七夕，有人陪，有猫撸。',
        '牛郎织女一年一见，你的猫天天见。',
        '七夕宜：看星星、喂猫、许愿。',
        '星河滚烫，不及猫爪温暖。',
        '愿所有等待，都有团圆。',
        '七月初七，抬头看天，低头看猫。',
        '两情若是久长时，又岂在朝朝暮暮。'
      ] },
    { id: 'midautumn', name: '中秋', lunar: 'zhongqiu', card: '月饼猫咪', icon: '🥮',
      reward: { shards: 101 },
      wishes: [
        '月圆猫圆，人也在团圆。',
        '中秋快乐，愿你人月两团圆。',
        '月饼甜不甜不知道，猫肯定馋了。',
        '举头望明月，低头撸猫咪。',
        '八月十五月儿圆，猫在窗边看月亮。',
        '愿你的日子，像满月一样圆满。',
        '中秋赏月，别忘了给猫也分一口。',
        '月是故乡明，猫是自家亲。',
        '月饼有五仁，猫有猫条。',
        '中秋夜，人月两团圆，猫也凑个热闹。'
      ] },
    { id: 'halloween', name: '万圣节', md: '10-31', card: '南瓜猫猫', icon: '🎃',
      reward: { coins: 1031 },
      wishes: [
        '不给猫条就捣蛋！',
        '万圣节快乐，愿你的猫扮鬼也可爱。',
        '南瓜灯亮了，猫的影子也变长了。',
        'Trick or treat——猫选择了 treat。',
        '今晚的猫，比鬼还吓人（可爱那种）。',
        '万圣夜，让猫替你去讨糖。',
        '戴上南瓜帽的猫，依然很高冷。',
        '愿你的日子，惊吓少一点，惊喜多一点。',
        '幽灵很可怕，但猫半夜跑酷更可怕。',
        '万圣节宜：扮鬼、发糖、吓猫。'
      ] },
    { id: 'christmas', name: '圣诞', md: '12-25', card: '圣诞猫咪', icon: '🎄',
      reward: { coins: 1225 },
      wishes: [
        '下雪的日子，猫在壁炉边等你。',
        '圣诞快乐，愿你安康喜乐。',
        '圣诞树下，猫比礼物更让人心动。',
        'Jingle bells，猫铃铛也响了。',
        '愿你收到的最好的礼物，是一只愿意陪你的猫。',
        '平安夜平安，圣诞夜快乐。',
        '圣诞老人的袋子里，装满了猫条。',
        '愿你今年的圣诞，有雪、有猫、有热可可。',
        '圣诞快乐！记得给猫也挂只袜子。',
        '雪落无声，猫在窗边看一整晚。'
      ] }
  ];

  // 农历节日年份表（公历日期，2025–2035；2031+ 按标准农历位表推算）
  var LUNAR_FESTIVAL_DATES = {
    chunjie: { 2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03',
               2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' },
    duanwu:  { 2025: '05-31', 2026: '06-19', 2027: '06-09', 2028: '05-28', 2029: '06-16', 2030: '06-05',
               2031: '06-24', 2032: '06-12', 2033: '06-01', 2034: '06-20', 2035: '06-10' },
    qixi:    { 2025: '08-29', 2026: '08-19', 2027: '08-08', 2028: '08-26', 2029: '08-16', 2030: '08-05',
               2031: '08-24', 2032: '08-12', 2033: '08-01', 2034: '08-20', 2035: '08-10' },
    zhongqiu:{ 2025: '10-06', 2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12',
               2031: '10-01', 2032: '09-19', 2033: '09-08', 2034: '09-27', 2035: '09-16' }
  };

  /* 返回今天的节日定义（若有），否则返回 null */
  function todayFestival() {
    var d = new Date();
    var y = d.getFullYear();
    var md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (var i = 0; i < FESTIVALS.length; i++) {
      var f = FESTIVALS[i];
      if (f.md === md) return f;
      if (f.lunar) {
        var table = LUNAR_FESTIVAL_DATES[f.lunar];
        if (table && table[y] === md) return f;
      }
    }
    return null;
  }

  /* 节日彩蛋是否待领取：今天是节日 且 今天还没领过 */
  function festivalAvailable() {
    var f = todayFestival();
    if (!f) return null;
    var key = todayStr();
    if (state.festivals[key]) return null;
    return { festival: f, key: key };
  }

  /* 计算并发放节日奖励（不受暴击影响），返回展示用明细列表。
   * 奖励说明：
   *   - coins: 固定猫爪币
   *   - dynamicYear: 元旦额外送「当年份」猫爪币（如 2027 年送 2027 币）
   *   - extraCoins: 额外零散猫爪币（情人节 520，与 1314 分开显示）
   *   - shards: 碎片
   *   - null: 愚人节，什么都不送
   */
  function grantFestivalReward(festival) {
    var r = festival.reward;
    var parts = [];

    if (!r) {
      parts.push({ kind: 'none', text: '今天没有奖励——因为你被整啦！ 🤡' });
      return parts;
    }

    if (r.coins) {
      state.coins += r.coins;
      parts.push({ kind: 'coins', text: '+' + fmt(r.coins) + ' 猫爪币' });
    }

    if (r.dynamicYear) {
      var yearCoins = new Date().getFullYear();
      state.coins += yearCoins;
      parts.push({ kind: 'coins', text: '+' + fmt(yearCoins) + ' 猫爪币（' + yearCoins + ' 年份）' });
    }

    if (r.extraCoins) {
      state.coins += r.extraCoins;
      // 与主币分开显示（情人节 1314 + 520 分开写）
      parts.push({ kind: 'coins', text: '+' + fmt(r.extraCoins) + ' 猫爪币' });
    }

    if (r.shards) {
      state.shards += r.shards;
      parts.push({ kind: 'shards', text: '+' + fmt(r.shards) + ' 碎片' });
    }

    return parts;
  }

  /* 从节日祝福语里随机抽一条 */
  function pickFestivalWish(festival) {
    var arr = festival.wishes;
    if (!arr || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* 领取节日卡：记档 + 发放奖励 + 随机选一条祝福语。
   * 返回 { festival, wish, rewardParts }，供调用方走展示流程。
   */
  function claimFestival(festival, key) {
    state.festivals[key] = true;
    state.festivalCards[festival.id] = true;
    var rewardParts = grantFestivalReward(festival);
    var wish = pickFestivalWish(festival);
    saveProgress();
    return { festival: festival, wish: wish, rewardParts: rewardParts };
  }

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
    epicPity: 0,       // 连续未出史诗及以上的抽数（满 20 下一抽必出史诗及以上）
    cards: {},
    shards: 0,        // 重复卡转成的碎片
    maxMulti: 0,      // 历史最大连抽发数
    shardExchanged: false, // 是否用过碎片兑换
    achievements: {}, // 已解锁成就 id -> true
    festivals: {},    // 已领取的节日彩蛋：'YYYY-MM-DD' -> true
    festivalCards: {}, // 已获得的节日卡：festival.id -> true（永久收藏）
    lang: 'zh',
    catMeta: null,
    live: false,
    busy: false,
    page: 0,          // 当前页（0 基）
    filter: 'all'     // 当前筛选：'all' / 系列名 / 'rarity:common' 等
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
      epicPity: state.epicPity,
      cards: state.cards,
      shards: state.shards,
      maxMulti: state.maxMulti,
      shardExchanged: state.shardExchanged,
      achievements: state.achievements,
      festivals: state.festivals,
      festivalCards: state.festivalCards,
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
    if (typeof raw.epicPity === 'number' && raw.epicPity >= 0) state.epicPity = Math.floor(raw.epicPity);
    else if (typeof raw.pityCounter === 'number' && raw.pityCounter >= 0) state.epicPity = Math.floor(raw.pityCounter);
    if (typeof raw.shards === 'number' && raw.shards >= 0) state.shards = Math.floor(raw.shards);
    if (typeof raw.maxMulti === 'number' && raw.maxMulti >= 0) state.maxMulti = Math.floor(raw.maxMulti);
    if (raw.shardExchanged) state.shardExchanged = true;
    if (raw.achievements && typeof raw.achievements === 'object') {
      state.achievements = {};
      for (var aid in raw.achievements) {
        if (Object.prototype.hasOwnProperty.call(raw.achievements, aid) && raw.achievements[aid]) {
          state.achievements[aid] = true;
        }
      }
    }
    if (raw.festivals && typeof raw.festivals === 'object') {
      state.festivals = {};
      for (var fid in raw.festivals) {
        if (Object.prototype.hasOwnProperty.call(raw.festivals, fid) && raw.festivals[fid]) {
          state.festivals[fid] = true;
        }
      }
    }
    if (raw.festivalCards && typeof raw.festivalCards === 'object') {
      state.festivalCards = {};
      for (var fcid in raw.festivalCards) {
        if (Object.prototype.hasOwnProperty.call(raw.festivalCards, fcid) && raw.festivalCards[fcid]) {
          state.festivalCards[fcid] = true;
        }
      }
    }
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

    checkAchievements();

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
   * 保底：连续 PITY_EPIC_LIMIT 抽未出史诗及以上 → 只在史诗/传说池里抽。
   */
  function rollCard() {
    // 史诗保底：「连续 20 抽未出史诗及以上，下一抽必定史诗及以上」
    // epicPity 记录连续未出史诗的抽数；到 20 时触发（即第 21 抽强制）。
    var useEpicPity = state.epicPity >= PITY_EPIC_LIMIT;

    var pool;
    if (useEpicPity) {
      pool = CARDS.filter(function (c) { return c.rarity === 'epic' || c.rarity === 'legendary'; });
    } else {
      pool = CARDS;
    }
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

  // 概率公示用：当前实时各稀有度占比 + 抽到 NEW（未收集）的总概率
  function currentRarityOdds() {
    var useEpicPity = state.epicPity >= PITY_EPIC_LIMIT;
    var pool = useEpicPity
      ? CARDS.filter(function (c) { return c.rarity === 'epic' || c.rarity === 'legendary'; })
      : CARDS;
    if (pool.length === 0) pool = CARDS;
    var sum = { common: 0, rare: 0, epic: 0, legendary: 0 };
    var total = 0;
    var fresh = 0;
    var luckBonus = effectBonus('luck');
    for (var i = 0; i < pool.length; i++) {
      var w = cardWeight(pool[i], luckBonus);
      sum[pool[i].rarity] += w;
      total += w;
      if (!state.cards[pool[i].id]) fresh += w;
    }
    var out = {};
    for (var k in sum) out[k] = total > 0 ? (sum[k] / total * 100) : 0;
    out.newPct = total > 0 ? (fresh / total * 100) : 0;
    return out;
  }

  /**
   * 单抽核心逻辑（不负责 UI 展示，不改扣费）
   * 调用前必须先扣 cost（由调用方决定用哪个价）
   * 返回 { card, isDup, newCount, weight, returnCoins, refundCoins }
   */
  function drawOne(cost) {
    var card = rollCard();
    var rarity = card.rarity;

    // 史诗保底计数：只有史诗 / 传说才重置
    if (rarity === 'epic' || rarity === 'legendary') {
      state.epicPity = 0;
    } else {
      state.epicPity += 1;
    }

    state.drawCount += 1;

    // ===== 重复物件机制 =====
    var gotCount = state.cards[card.id] || 0;
    var isDup = gotCount > 0;
    var returnCoins = 0;
    var newCount = gotCount + 1;
    var weight = 1;
    var shardGain = 0;

    state.cards[card.id] = newCount;

    if (!isDup) {
      // 首次获得：提升后续抽卡成本
      growCostOnNew(card.rarity);
    } else {
      weight = Math.pow(0.5, newCount - 1);
      var returnRate = 1 - weight;
      var freebieMul = multOf('freebie');
      returnCoins = Math.floor(cost * returnRate * freebieMul * 0.5);
      if (returnCoins > 0) state.coins += returnCoins;
      // 重复卡按稀有度产出碎片：普通1 / 稀有2 / 史诗3 / 传说4
      shardGain = SHARD_GAIN[rarity] || 1;
      state.shards += shardGain;
    }

    // ===== 天气系：抽卡返利 =====
    var refundChance = CRIT_BASE_CHANCE + effectBonus('burst');
    var refundRate = REFUND_BASE_RATE + effectBonus('refund');
    var refundCoins = 0;
    if (Math.random() < refundChance) {
      refundCoins = Math.floor(cost * refundRate);
      if (refundCoins > 0) state.coins += refundCoins;
    }

    return {
      card: card,
      isDup: isDup,
      newCount: newCount,
      weight: weight,
      returnCoins: returnCoins,
      refundCoins: refundCoins,
      shardGain: shardGain,
      cost: cost
    };
  }

  /* ========== 单抽 ========== */
  function doDraw() {
    if (state.busy) return;

    var cost = currentCost();
    if (state.coins < cost) return;

    // ===== 节日彩蛋：当天首次抽卡 → 必出节日卡 + 全额返还本次成本 =====
    var fest = festivalAvailable();
    if (fest) {
      state.busy = true;
      state.coins -= cost;
      var claim1 = claimFestival(fest.festival, fest.key);
      state.coins += cost;               // 全额返还
      state.drawCount += 1;

      hideMulti();
      showFestivalResult(claim1, function () { state.busy = false; });

      checkAchievements();
      saveProgress();
      renderAll();
      if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderTabs(); renderCollection(); }
      return;
    }

    if (packTimer) { clearTimeout(packTimer); packTimer = null; }
    if (multiTimer) { clearTimeout(multiTimer); multiTimer = null; }
    state.busy = true;
    state.coins -= cost;

    // 记录抽卡前各系列的集齐状态，抽完用于识别新成就
    var doneBefore = snapshotSeriesDone();

    var r = drawOne(cost);

    checkSeriesComplete(doneBefore, [r]);

    checkAchievements();

    if (r.refundCoins > 0) showRefund(r.refundCoins);

    hideMulti();
    // busy 保持到动画播完：否则下一次点击会重入并重置动画，导致上一次的结果被覆盖
    showResult(r.card, r.isDup, r.newCount, r.weight, r.returnCoins, function () {
      state.busy = false;
    });

    saveProgress();
    renderAll();
    if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderTabs(); renderCollection(); }
  }

  /* ========== 10 连抽 ==========
   * 报价：假设全 NEW、无折扣，按当前 drawCount 起连续 10 发的总价
   * 结算：按顺序真实抽，每发用当时的真实价格（含折扣、costMul 增长）
   *       重复卡会返还（不受暴击影响）
   * 差价：报价 - 实付，退还玩家
   */
  var MULTI_MAX = 10;
  var MULTI_MIN = 2;   // 少于 2 发就走单抽

  // 估算报价：假设全 NEW（每次抽卡都触发 costMul 增长）
  // 折扣按当前值计入：折扣只来自已收集的桌面卡，多抽中即使抽到新桌面卡也只会让
  // 后续更便宜，用当前折扣报价仍是安全上界，且避免满折扣时报价虚高一倍
  function quoteMultiCost(n) {
    var mul = state.costMul;
    var disc = effectBonus('discount');
    var total = 0;
    for (var i = 0; i < n; i++) {
      total += Math.max(10, Math.round(BASE_COST * mul * (1 - disc)));
      // 按最坏情况估算：全抽到增长最快的稀有度
      mul *= (1 + WORST_NEW_GROWTH);
    }
    return total;
  }

  // 按当前金币最多能连抽几发（最坏情况：全 NEW、不享受本次新抽到的折扣）
  // 返回 { n, cost }：n 为可抽发数（上限 MULTI_MAX），cost 为这 n 发的报价
  function planMulti() {
    var mul = state.costMul;
    var disc = effectBonus('discount');
    var coins = state.coins;
    var spent = 0;
    var n = 0;
    for (var i = 0; i < MULTI_MAX; i++) {
      var next = Math.max(10, Math.round(BASE_COST * mul * (1 - disc)));
      if (spent + next > coins) break;
      spent += next;
      n += 1;
      mul *= (1 + WORST_NEW_GROWTH);
    }
    return { n: n, cost: spent };
  }

  // 单次 NEW 的最大 costMul 增长（按卡池稀有度分布取最大）
  // 必须用最大值而非平均值：报价要保证 ≥ 实付，否则玩家付了 10 连只抽到 9 张
  var WORST_NEW_GROWTH = (function () {
    var maxGrowth = 0;
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      var rarity = RARITY_TABLE[i].rarity;
      var w = RARITY_TABLE[i].weight;
      var n = 0;
      for (var j = 0; j < CARDS.length; j++) {
        if (CARDS[j].rarity === rarity) n++;
      }
      if (n <= 0) continue;
      var singleProb = (w / 1000) / n;
      var g = singleProb * COST_K;
      if (g > maxGrowth) maxGrowth = g;
    }
    return maxGrowth;
  })();

  function doDrawN() {
    if (state.busy) return;

    // 发数按当前金币动态决定（最坏情况全 NEW 报价）
    var plan = planMulti();
    if (plan.n < MULTI_MIN) return;

    var quote = plan.cost;

    // ===== 节日彩蛋：当天首次抽卡（连抽也一样） → 只抽 1 张节日卡，全额返还 =====
    var fest = festivalAvailable();
    if (fest) {
      state.busy = true;
      hideMulti();
      state.coins -= quote;
      var claim2 = claimFestival(fest.festival, fest.key);
      state.coins += quote;              // 连抽成本全额返还
      state.drawCount += 1;

      showFestivalResult(claim2, function () { state.busy = false; });

      checkAchievements();
      saveProgress();
      renderAll();
      if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderTabs(); renderCollection(); }
      return;
    }

    if (packTimer) { clearTimeout(packTimer); packTimer = null; }
    if (multiTimer) { clearTimeout(multiTimer); multiTimer = null; }
    state.busy = true;
    hideMulti();

    // 先按报价预扣（最坏情况：全 NEW、按当前折扣）
    // 循环内逐发按当时的真实价格累计实付，结束时退还差价 → 净扣 = 实付
    state.coins -= quote;

    var results = [];
    var actualPaid = 0;
    var weatherRefund = 0;

    // 记录抽卡前各系列的集齐状态，抽完用于识别新成就
    var doneBefore = snapshotSeriesDone();

    for (var i = 0; i < plan.n; i++) {
      // 每发都重新取价：中途抽到桌面卡会让折扣上升，后续发数自动变便宜
      var cost = currentCost();
      // 实付不能超过预扣额（理论上不该发生，因为报价已按最坏情况估）
      if (actualPaid + cost > quote) break;
      actualPaid += cost;
      var rN = drawOne(cost);
      weatherRefund += rN.refundCoins;
      results.push(rN);
    }

    // 退还差价：报价 - 实付（不受暴击影响）
    var refundDiff = quote - actualPaid;
    if (refundDiff > 0) {
      state.coins += refundDiff;
    }

    checkSeriesComplete(doneBefore, results);

    // 记录历史最大连抽发数（用于成就）
    if (results.length > state.maxMulti) state.maxMulti = results.length;

    checkAchievements();

    if (weatherRefund > 0) showRefund(weatherRefund);

    showMulti(results, {
      quote: quote,
      paid: actualPaid,
      refund: refundDiff,
      drawCount: results.length
    });

    saveProgress();
    renderAll();
    if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderTabs(); renderCollection(); }

    // 锁到最后一格入场动画播完，避免下一次点击把网格中途重置
    var gridMs = results.length * 55 + 340;
    multiTimer = setTimeout(function () { multiTimer = null; state.busy = false; }, gridMs);
  }

  /* ==================== 渲染 ==================== */
  /* 常驻状态槽：暴击 / 返利
   * 位置固定，未触发显示灰色「未触发」，触发时原地高亮并停留数秒后复位。
   * 不再是临时 toast —— 那样会在币面板下方新增一行，导致界面跳动。
   */
  var refundTimer = null;
  var critTimer = null;

  function setStatChip(chipId, valId, text, hit) {
    var chip = $(chipId);
    var val = $(valId);
    if (!chip || !val) return;
    val.textContent = text;
    chip.classList.remove('hit');
    if (!hit) return;
    // 强制重排后重新加类，确保连续触发也能重播动画
    void chip.offsetWidth;
    chip.classList.add('hit');
  }

  // 抽卡返利：显示金额，2.6s 后回到未触发
  function showRefund(amount) {
    setStatChip('stat-refund', 'stat-refund-val', '+' + fmt(amount), true);
    if (refundTimer) clearTimeout(refundTimer);
    refundTimer = setTimeout(function () {
      setStatChip('stat-refund', 'stat-refund-val', '未触发', false);
    }, 2600);
  }

  // 暴击：显示倍率，2.6s 后回到未触发
  function showCrit(mul) {
    setStatChip('stat-crit', 'stat-crit-val', '×' + mul.toFixed(1), true);
    if (critTimer) clearTimeout(critTimer);
    critTimer = setTimeout(function () {
      setStatChip('stat-crit', 'stat-crit-val', '未触发', false);
    }, 2600);
  }

  /* ========== 系列集齐成就 ==========
   * 在技能窗口内用横幅提示，不依赖宿主 API。
   * 每次抽卡后调用，对比本次新收集的卡是否让某系列刚刚集齐。
   */
  var achvTimer = null;

  function seriesIcon(def) {
    // 用该系列第一个物件的图标做徽章
    for (var i = 0; i < CARDS.length; i++) {
      if (CARDS[i].seriesId === def) return CARDS[i].icon;
    }
    return '🏆';
  }

  function showAchievement(icon, text) {
    var banner = $('achv-banner');
    if (!banner) return;
    $('achv-icon').textContent = icon;
    $('achv-text').textContent = text;
    banner.hidden = false;
    // 重播入场动画
    banner.style.animation = 'none';
    void banner.offsetHeight;
    banner.style.animation = '';
    if (achvTimer) clearTimeout(achvTimer);
    achvTimer = setTimeout(function () { banner.hidden = true; }, 4200);
  }

  // 记录「抽卡前各系列是否已集齐」，用于识别本次抽卡新达成的成就
  function snapshotSeriesDone() {
    var map = {};
    for (var i = 0; i < SERIES.length; i++) {
      var s = SERIES[i];
      map[s.id] = seriesProgress(s.n).done;
    }
    return map;
  }

  // 对比抽卡前后的状态，只提示「本次刚刚集齐」的系列
  function checkSeriesComplete(before, results) {
    var hit = {};
    for (var i = 0; i < results.length; i++) {
      var c = results[i].card;
      if (!c) continue;
      var sid = c.seriesId;
      if (before[sid] || hit[sid]) continue;      // 抽之前就集齐过，不重复提示
      var prog = seriesProgress(c.series);
      if (prog.done) {
        hit[sid] = true;
        showAchievement(seriesIcon(sid), c.series + '系集齐！' + prog.owned + ' / ' + prog.total);
      }
    }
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

    renderPity();
  }

  /* 史诗保底进度条
   * epicPity = 连续未出史诗及以上的抽数（0..20）
   * 满 20 时下一抽必出史诗及以上 → 显示「下一抽必出史诗」并变金色
   */
  function renderPity() {
    var row = $('pity-row');
    if (!row) return;
    var p = Math.min(state.epicPity, PITY_EPIC_LIMIT);
    var left = PITY_EPIC_LIMIT - p;
    var fill = $('pity-fill');
    var val = $('pity-val');

    if (fill) fill.style.width = (p / PITY_EPIC_LIMIT * 100) + '%';

    var ready = p >= PITY_EPIC_LIMIT;
    row.classList.toggle('ready', ready);
    if (val) {
      val.textContent = ready ? '下一抽必出史诗' : '还差 ' + left + ' 抽';
    }
  }

  function renderDrawButton() {
    var btn = $('btn-draw');
    var btn10 = $('btn-draw10');
    var cost = currentCost();

    $('val-cost').textContent = fmt(cost);
    btn.disabled = state.coins < cost;

    var plan = planMulti();

    if (btn10) {
      // 发数随金币动态变化：够 10 发显示 10 连，否则 9/8/…/2 连
      if (plan.n >= MULTI_MIN) {
        $('draw10-main').textContent = plan.n + ' 连';
        $('draw10-sub').textContent = fmt(plan.cost) + ' 币';
        btn10.disabled = false;
        btn10.classList.remove('is-locked');
      } else {
        // 不足两发：置灰
        $('draw10-main').textContent = '连抽';
        $('draw10-sub').textContent = '不足 ' + MULTI_MIN + ' 发';
        btn10.disabled = true;
        btn10.classList.add('is-locked');
      }
    }

    // 多抽结果面板展开时不覆盖提示
    if (!$('multi').hidden) return;

    if (plan.n < MULTI_MIN) {
      // 连抽不足两发时，提示差多少能开连抽
      var need2 = quoteMultiCost(MULTI_MIN);
      var gap = need2 - state.coins;
      $('draw-hint').textContent = state.coins < cost
        ? '还差 ' + fmt(cost - state.coins) + ' 币'
        : (gap > 0 ? '连抽需 ' + fmt(need2) + ' 币，还差 ' + fmt(gap) : '抽到新卡会提升成本');
    } else if (state.coins < cost) {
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

  /* ==================== 成就徽章墙 ====================
   * 成就状态存 state.achievements（id -> true）。
   * 每次抽卡 / 兑换 / 结算后调用 checkAchievements()，新解锁的立即生效。
   */
  var ACHIEVEMENTS = [
    { id: 'first_draw',  icon: '🎴', name: '第一次抽卡', desc: '完成第 1 次抽卡' },
    { id: 'draw_100',    icon: '📚', name: '小收藏家',   desc: '累计抽卡 100 次' },
    { id: 'draw_1000',   icon: '🏛️', name: '资深收藏家', desc: '累计抽卡 1000 次' },
    { id: 'first_rare',  icon: '⭐', name: '初见稀有',   desc: '获得第 1 张稀有卡' },
    { id: 'first_epic',  icon: '💎', name: '史诗时刻',   desc: '获得第 1 张史诗卡' },
    { id: 'first_legendary', icon: '👑', name: '传说降临', desc: '获得第 1 张传说卡' },
    { id: 'ten_draw',    icon: '🎰', name: '十连体验',   desc: '完成一次 10 连抽' },
    { id: 'collect_50',  icon: '🗂️', name: '半百收藏',   desc: '收集 50 张不同卡牌' },
    { id: 'collect_200', icon: '🏆', name: '两百达成',   desc: '收集 200 张不同卡牌' },
    { id: 'series_1',    icon: '📗', name: '首个集齐',   desc: '集齐任意 1 个系列' },
    { id: 'series_5',    icon: '📘', name: '半数集齐',   desc: '集齐 5 个系列' },
    { id: 'series_all',  icon: '📙', name: '全图鉴大师', desc: '集齐全部 10 个系列' },
    { id: 'shard_first', icon: '🔮', name: '碎片收集者', desc: '首次用碎片兑换一张卡' },
    { id: 'keys_10000',  icon: '⌨️', name: '万键达成',   desc: '累计按键 10,000 次' }
  ];

  function checkAchievements() {
    var before = Object.keys(state.achievements).length;
    var owned = ownedCount();

    // 已集齐的系列数
    var seriesDone = 0;
    for (var i = 0; i < SERIES.length; i++) {
      if (seriesProgress(SERIES[i].n).done) seriesDone++;
    }

    var hasRare = false, hasEpic = false, hasLegend = false;
    for (var id in state.cards) {
      if (!Object.prototype.hasOwnProperty.call(state.cards, id)) continue;
      var c = CARD_MAP[id];
      if (!c) continue;
      if (c.rarity === 'rare') hasRare = true;
      else if (c.rarity === 'epic') hasEpic = true;
      else if (c.rarity === 'legendary') hasLegend = true;
    }

    var checks = {
      first_draw:   state.drawCount >= 1,
      draw_100:     state.drawCount >= 100,
      draw_1000:    state.drawCount >= 1000,
      first_rare:   hasRare,
      first_epic:   hasEpic,
      first_legendary: hasLegend,
      ten_draw:     state.maxMulti >= 10,
      collect_50:   owned >= 50,
      collect_200:  owned >= 200,
      series_1:     seriesDone >= 1,
      series_5:     seriesDone >= 5,
      series_all:   seriesDone >= 10,
      shard_first:  !!state.shardExchanged,
      keys_10000:   state.totalKeysAll >= 10000
    };

    for (var k in checks) {
      if (checks[k] && !state.achievements[k]) {
        state.achievements[k] = true;
      }
    }

    // 有新解锁就存盘
    if (Object.keys(state.achievements).length > before) {
      saveProgress();
    }
    renderAchievements();
  }

  function renderAchievements() {
    var el = $('achievements-list');
    if (!el) return;

    var unlocked = 0;
    for (var k in state.achievements) {
      if (state.achievements[k]) unlocked++;
    }
    var head = $('achv-count');
    if (head) head.textContent = unlocked + ' / ' + ACHIEVEMENTS.length;

    el.innerHTML = '';
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      var got = !!state.achievements[a.id];
      var row = document.createElement('div');
      row.className = 'achv-row' + (got ? ' unlocked' : ' locked');
      row.innerHTML =
        '<span class="achv-row-icon">' + (got ? a.icon : '🔒') + '</span>' +
        '<span class="achv-row-body"><b>' + a.name + '</b><i>' + a.desc + '</i></span>';
      el.appendChild(row);
    }
  }

  function openAchievements() {
    openModal('成就徽章墙', 
      '<div class="achv-head">已解锁 <b id="achv-count">0 / ' + ACHIEVEMENTS.length + '</b></div>' +
      '<div class="achv-list" id="achievements-list"></div>');
    renderAchievements();
  }

  var PAGE_SIZE = 24;

  // 当前筛选后的卡牌列表：支持系列筛选、稀有度筛选，按稀有度顺序排列
  function filteredCards() {
    var list;
    if (state.filter === 'all') {
      list = CARDS.slice();
    } else if (state.filter.indexOf('rarity:') === 0) {
      var rarity = state.filter.slice(7);
      list = CARDS.filter(function (c) { return c.rarity === rarity; });
    } else {
      list = CARDS.filter(function (c) { return c.series === state.filter; });
    }
    list.sort(function (a, b) {
      var ra = RARITY_RANK[a.rarity] || 0;
      var rb = RARITY_RANK[b.rarity] || 0;
      if (ra !== rb) return ra - rb;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    return list;
  }

  // 稀有度收集进度（图鉴稀有度筛选徽章）
  function rarityProgress(rarity) {
    var owned = 0, total = 0;
    for (var i = 0; i < CARDS.length; i++) {
      if (CARDS[i].rarity !== rarity) continue;
      total++;
      if (state.cards[CARDS[i].id]) owned++;
    }
    return { owned: owned, total: total, done: total > 0 && owned === total };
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

  /* 某系列已收集 / 总数 */
  function seriesProgress(seriesName) {
    var owned = 0, total = 0;
    for (var i = 0; i < CARDS.length; i++) {
      if (CARDS[i].series !== seriesName) continue;
      total++;
      if (state.cards[CARDS[i].id]) owned++;
    }
    return { owned: owned, total: total, done: total > 0 && owned === total };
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

    // 稀有度筛选标签：显示收集进度（已收/总数）
    for (var r = 0; r < SHARD_ORDER.length; r++) {
      var rar = SHARD_ORDER[r];
      var rProg = rarityProgress(rar);
      var rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'tab-chip tab-rarity r-' + rar +
                     (state.filter === 'rarity:' + rar ? ' active' : '') +
                     (rProg.done ? ' series-done' : '');
      rb.appendChild(document.createTextNode(RARITY_LABEL[rar]));
      var rBadge = document.createElement('span');
      rBadge.className = 'tab-badge' + (rProg.done ? ' done' : '');
      rBadge.textContent = rProg.done ? '✓' : (rProg.owned + '/' + rProg.total);
      rb.appendChild(rBadge);
      rb.title = RARITY_LABEL[rar] + '收集 ' + rProg.owned + '/' + rProg.total +
        (rProg.done ? '（已集齐）' : '，还差 ' + (rProg.total - rProg.owned) + ' 张');
      (function (rarityName) {
        rb.addEventListener('click', function () {
          state.filter = 'rarity:' + rarityName;
          state.page = 0;
          renderTabs();
          renderCollection();
        });
      })(rar);
      el.appendChild(rb);
    }

    for (var i = 0; i < SERIES_NAMES.length; i++) {
      var nm = SERIES_NAMES[i];
      var prog = seriesProgress(nm);

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab-chip' + (state.filter === nm ? ' active' : '') +
                    (prog.done ? ' series-done' : '');
      b.appendChild(document.createTextNode(nm));

      // 进度徽章：集齐后显示 ✓，否则显示 已收/总数
      var badge = document.createElement('span');
      badge.className = 'tab-badge' + (prog.done ? ' done' : '');
      badge.textContent = prog.done ? '✓' : (prog.owned + '/' + prog.total);
      b.appendChild(badge);

      // 用 IIFE 捕获当前系列名，避免 var 循环闭包导致所有标签都取到最后一轮的值
      (function (seriesName) {
        b.addEventListener('click', function () {
          state.filter = seriesName;
          state.page = 0;
          renderTabs();
          renderCollection();
        });
      })(nm);
      el.appendChild(b);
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

      // 图鉴单张加成：显示这张卡加成的具体效果与数值
      var cdef = EFFECT_DEF[card.effect];
      if (cdef) {
        var eff = document.createElement('div');
        eff.className = 'card-eff';
        eff.textContent = cdef.label + ' +' + (cdef.per * RARITY_MULT[card.rarity] * 100).toFixed(2) + '%';
        cell.appendChild(eff);
      }

      if (level > 0) {
        var lv = document.createElement('div');
        lv.className = 'card-lv';
        lv.textContent = '抽到了' + level + '次';
        cell.appendChild(lv);

        // 已收集的卡可点开查看详情（主要是那句文案）
        // 用 IIFE 捕获当前的 card / level，避免 var 循环闭包导致点击时取到最后一轮的值
        cell.classList.add('tappable');
        (function (c, lvl) {
          cell.addEventListener('click', function () {
            showCardDetail(c, lvl);
          });
        })(card, level);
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
    var freshSpan = document.createElement('span');
    freshSpan.className = 'legend-fresh';
    freshSpan.textContent = 'NEW ' + odds.newPct.toFixed(1) + '%';
    el.appendChild(freshSpan);
  }

  function renderAll() {
    renderWallet();
    renderDrawButton();
    renderBadge();
    renderCollection();
    renderShardBar();
  }

  /* ==================== 碎片兑换 ==================== */
  // 某稀有度里尚未收集的卡
  function unownedOf(rarity) {
    var out = [];
    for (var i = 0; i < CARDS.length; i++) {
      if (CARDS[i].rarity === rarity && !state.cards[CARDS[i].id]) out.push(CARDS[i]);
    }
    return out;
  }

  // 兑换：从指定稀有度的「未收集」卡池里按动态权重抽一张新卡
  // 视作一次 0 成本抽卡：计入抽卡次数与保底计数，抽到 New 照常抬高抽卡成本
  // 该稀有度已全部收集时不可兑换（不会抽到重复卡）
  function exchangeShard(rarity) {
    var cost = SHARD_COST[rarity];
    if (!cost) return;
    if (state.shards < cost) return;

    // 只从未收集池里抽：该稀有度已集齐则不可兑换
    var pool = unownedOf(rarity);
    if (pool.length === 0) return;

    var doneBefore = snapshotSeriesDone();
    state.shards -= cost;

    // 未收集卡按动态权重随机抽一张（抽到的一定是 NEW 卡）
    var luckBonus = effectBonus('luck');
    var total = 0;
    var weights = [];
    for (var i = 0; i < pool.length; i++) {
      var w = cardWeight(pool[i], luckBonus);
      weights.push(w);
      total += w;
    }
    var pick = pool[0];
    if (total > 0) {
      var x = Math.random() * total;
      var acc = 0;
      for (var j = 0; j < pool.length; j++) {
        acc += weights[j];
        if (x < acc) { pick = pool[j]; break; }
      }
    }

    // 视作一次 0 成本抽卡：计入抽卡次数、保底计数，抽到 New 抬高后续抽卡成本
    state.cards[pick.id] = 1;
    state.drawCount += 1;
    if (pick.rarity === 'epic' || pick.rarity === 'legendary') {
      state.epicPity = 0;
    } else {
      state.epicPity += 1;
    }
    growCostOnNew(pick.rarity);
    state.shardExchanged = true;
    checkSeriesComplete(doneBefore, [{ card: pick }]);

    saveProgress();
    renderAll();
    checkAchievements();
    if (!$('sheet').hidden) { renderLegend(); renderBonusPanel(); renderTabs(); renderCollection(); }

    // 用详情弹窗展示兑换结果
    showCardDetail(pick, 1, '碎片兑换 · NEW');
    renderShardBar();
  }

  // 图鉴顶部碎片条：当前碎片 + 兑换按钮（按稀有度）
  function renderShardBar() {
    var bar = $('shard-bar');
    if (!bar) return;

    var html = '<span class="shard-count">🔮 碎片 <b>' + state.shards + '</b></span>';
    html += '<span class="shard-btns">';
    for (var i = 0; i < SHARD_ORDER.length; i++) {
      var r = SHARD_ORDER[i];
      var cost = SHARD_COST[r];
      var left = unownedOf(r).length;
      var can = state.shards >= cost && left > 0;
      html += '<button type="button" class="shard-btn r-' + r + (can ? '' : ' is-disabled') +
        '" data-rarity="' + r + '"' + (can ? '' : ' disabled') +
        ' title="消耗 ' + cost + ' 碎片兑换一张未收集的' + RARITY_LABEL[r] + '卡（剩 ' + left + ' 张未收集，视作一次 0 成本抽卡）">' +
        RARITY_LABEL[r] + ' ' + cost + '</button>';
    }
    html += '</span>';
    bar.innerHTML = html;

    // 绑定兑换按钮
    var btns = bar.querySelectorAll('.shard-btn');
    for (var j = 0; j < btns.length; j++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          exchangeShard(btn.getAttribute('data-rarity'));
        });
      })(btns[j]);
    }
  }

  /* ========== 10 连结果展示 ========== */
  function showMulti(results, summary) {
    var box = $('multi');
    var grid = $('multi-grid');
    var pack = $('pack');
    var idle = $('idle');

    if (idle) idle.hidden = true;
    if (pack) pack.hidden = true;     // 多抽不播单张动画，改用网格
    box.hidden = false;

    grid.innerHTML = '';

    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      var card = r.card;

      var cell = document.createElement('div');
      cell.className = 'multi-cell r-' + card.rarity;
      cell.style.animationDelay = (i * 55) + 'ms';

      var icon = document.createElement('div');
      icon.className = 'multi-icon';
      icon.textContent = card.icon;
      cell.appendChild(icon);

      var name = document.createElement('div');
      name.className = 'multi-name';
      name.textContent = card.name;
      cell.appendChild(name);

      // 重复标记：写明「第 N 次抽到」，避免被误读为本次连抽拿到了 N 张
      if (r.isDup) {
        var dup = document.createElement('div');
        dup.className = 'multi-dup';
        dup.textContent = '第' + r.newCount + '次';
        cell.appendChild(dup);
      } else {
        // 新卡：右上角斜标签
        var tag = document.createElement('div');
        tag.className = 'new-tag';
        cell.appendChild(tag);
      }

      grid.appendChild(cell);
    }

    // 结算摘要（写进按钮下方提示区）
    var hint = $('draw-hint');
    if (hint) {
      var parts = [];
      parts.push('抽了 ' + summary.drawCount + ' 张');
      if (summary.refund > 0) {
        parts.push('退还 ' + fmt(summary.refund) + ' 币');
      }
      hint.textContent = parts.join(' · ');
    }
  }

  function hideMulti() {
    var box = $('multi');
    if (box) box.hidden = true;
  }

  /* ========== 抽卡开箱动画 ========== */
  // 稀有度配置：颜色 / 翻转时长 / 是否闪光 / 粒子数
  var RARITY_FX = {
    common:    { glow: 'rgba(150,160,175,0.75)', burst: 'rgba(200,210,225,0.85)', flip: 520, shake: false, flash: false, parts: 0,  cls: '' },
    rare:      { glow: 'rgba(91,155,213,0.85)',  burst: 'rgba(120,185,245,0.95)', flip: 620, shake: false, flash: false, parts: 8,  cls: 'glow-rare' },
    epic:      { glow: 'rgba(176,106,214,0.95)', burst: 'rgba(205,140,240,1)',    flip: 740, shake: true,  flash: false, parts: 14, cls: 'glow-epic' },
    legendary: { glow: 'rgba(255,200,70,1)',     burst: 'rgba(255,235,140,1)',    flip: 880, shake: true,  flash: true,  parts: 22, cls: 'glow-legendary' }
  };

  // 生成粒子（从中心向外飞散）
  function spawnParticles(container, count, color) {
    container.innerHTML = '';
    if (count <= 0) return;
    for (var i = 0; i < count; i++) {
      var p = document.createElement('div');
      p.className = 'pt';
      var ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      var dist = 55 + Math.random() * 75;
      var size = 4 + Math.random() * 6;
      p.style.width = size + 'px';
      p.style.height = size + 'px';
      p.style.background = color;
      p.style.boxShadow = '0 0 10px ' + color;
      container.appendChild(p);
      // 用 CSS transition 做抛物线飞出
      (function (el, a, d) {
        requestAnimationFrame(function () {
          el.style.transition = 'transform 0.75s cubic-bezier(0.2,0.8,0.4,1), opacity 0.75s ease-out';
          el.style.transform = 'translate(' + (Math.cos(a) * d) + 'px,' + (Math.sin(a) * d - 18) + 'px) scale(0.2)';
          el.style.opacity = '0';
        });
      })(p, ang, dist);
      // 初始可见
      p.style.opacity = '1';
    }
  }

  var packTimer = null;
  var multiTimer = null;

  function showResult(card, isDup, gotCount, weight, returnCoins, onDone) {
    var pack = $('pack');
    var inner = $('pack-inner');
    var front = $('result');
    var back = $('pack-back');
    var burst = $('pack-burst');
    var parts = $('pack-particles');
    var idle = $('idle');

    if (idle) idle.hidden = true;

    var fx = RARITY_FX[card.rarity] || RARITY_FX.common;

    // --- 重置状态 ---
    if (packTimer) { clearTimeout(packTimer); packTimer = null; }

    // 关键：重置时必须临时禁用过渡，否则 remove('flipped') 会触发反向动画
    // （卡片从 180° 转回 0°，期间把上一次的结果露出来，玩家会提前看到答案）
    inner.style.transition = 'none';
    inner.classList.remove('flipped');
    // 强制重排，让「未翻转」状态立即生效并落地
    void inner.offsetWidth;
    // 恢复过渡，后续翻转才有动画
    inner.style.transition = '';

    pack.hidden = false;
    // 保留稀有度类，让边框立即按稀有度着色（光晕仍在揭晓阶段再加）
    front.className = 'pack-face pack-front pick r-' + card.rarity;
    burst.classList.remove('fire');
    parts.innerHTML = '';

    // 卡背颜色跟随稀有度
    back.style.setProperty('--glow', fx.glow);
    burst.style.setProperty('--burst', fx.burst);

    // --- 填入卡面内容（此时不可见，等翻转后显示）---
    var rarityEl = $('result-rarity');
    rarityEl.textContent = RARITY_LABEL[card.rarity] || card.rarity;
    rarityEl.className = 'pick-rarity r-' + card.rarity;

    $('result-icon').textContent = card.icon;
    $('result-name').textContent = card.name;

    var flavorEl = $('result-flavor');
    if (flavorEl) flavorEl.textContent = card.flavor || '';

    var def = EFFECT_DEF[card.effect];
    var perPct = (def.per * RARITY_MULT[card.rarity] * 100).toFixed(2);
    $('result-effect').textContent = def.label + ' +' + perPct + '% / 张';

    var dupEl = $('result-dup');
    if (isDup) {
      dupEl.hidden = false;
      var weightPct = Math.round(weight * 100);
      dupEl.innerHTML =
        '第 <b>' + gotCount + '</b> 次抽到 · 权重 ' + weightPct + '%' +
        (returnCoins > 0 ? ' · 返还 <b>' + fmt(returnCoins) + '</b> 币' : '');
    } else {
      dupEl.hidden = true;
    }

    // NEW 斜角标签（新卡才显示）
    var oldTag = front.querySelector('.new-tag');
    if (oldTag) oldTag.parentNode.removeChild(oldTag);
    if (!isDup) {
      var nt = document.createElement('div');
      nt.className = 'new-tag';
      front.appendChild(nt);
    }

    // --- 阶段 1：卡背停留（稀有度越高，悬念越久）---
    var suspense = card.rarity === 'legendary' ? 620
                 : card.rarity === 'epic'      ? 480
                 : card.rarity === 'rare'      ? 340
                 : 200;

    packTimer = setTimeout(function () {
      // --- 阶段 2：翻转 ---
      inner.classList.add('flipped');

      packTimer = setTimeout(function () {
        // --- 阶段 3：揭晓特效 ---
        burst.classList.add('fire');
        spawnParticles(parts, fx.parts, fx.burst);

        // 边框发光
        if (fx.cls) front.classList.add(fx.cls);

        // 震动
        if (fx.shake) {
          pack.classList.add('shake');
          setTimeout(function () { pack.classList.remove('shake'); }, 460);
        }

        // 传说：全屏闪光
        if (fx.flash) {
          var flash = document.createElement('div');
          flash.className = 'screen-flash fire';
          document.body.appendChild(flash);
          setTimeout(function () {
            if (flash.parentNode) flash.parentNode.removeChild(flash);
          }, 900);
        }

        // 揭晓特效播完后通知调用方（用于解除输入锁）
        // 粒子/光晕仍会继续收敛，但此时结果已完全可见，可以接受下一次操作
        if (fx.parts > 0 || fx.flash) {
          packTimer = setTimeout(function () {
            packTimer = null;
            if (onDone) onDone();
          }, 620);
        } else {
          packTimer = null;
          if (onDone) onDone();
        }
      }, fx.flip);
    }, suspense);
  }

  /* ==================== 节日彩蛋展示 ====================
   * 特效层（下雪 / 彩带 / 落叶 / 烟花…按节日切换）+ 可翻开的贺卡。
   * 全程本地 DOM/CSS，无外部资源，结束即移除节点。
   */
  var festParticleTimer = null;

  // 每个节日的特效配置：css 类名 + 粒子字符/颜色
  var FESTIVAL_FX = {
    newyear:   { cls: 'fx-firework',  ch: '✨', color: '#ffd76a' },
    valentine: { cls: 'fx-hearts',    ch: '💗', color: '#ff8fb0' },
    spring:    { cls: 'fx-lantern',   ch: '🏮', color: '#e2453d' },
    dragon:    { cls: 'fx-leaf',      ch: '🍃', color: '#5faa4e' },
    children:  { cls: 'fx-balloon',   ch: '🎈', color: '#ff9ec7' },
    qixi:      { cls: 'fx-stars',     ch: '✦',  color: '#ffd9a0' },
    midautumn: { cls: 'fx-moon',      ch: '🌕', color: '#ffe9a8' },
    prank:     { cls: 'fx-confetti',  ch: '🎉', color: '#ffb84d' },
    halloween: { cls: 'fx-ghost',     ch: '👻', color: '#d98cff' },
    christmas: { cls: 'fx-snow',      ch: '❄',  color: '#ffffff' }
  };

  // 生成节日特效粒子（一次性节点，动画完自动清空）
  function startFestivalFx(festival) {
    var layer = $('fest-fx');
    if (!layer) return;
    layer.innerHTML = '';
    layer.className = 'fest-fx ' + ((FESTIVAL_FX[festival.id] && FESTIVAL_FX[festival.id].cls) || '');

    var cfg = FESTIVAL_FX[festival.id] || { ch: '✨', color: '#ffd76a' };
    var count = festival.id === 'christmas' ? 36 : 26;

    for (var i = 0; i < count; i++) {
      var p = document.createElement('span');
      p.className = 'fest-pt';
      // 下雪/落叶/金币等从上方飘落；彩带从上方散落
      p.textContent = cfg.ch;
      p.style.left = (Math.random() * 100) + '%';
      p.style.fontSize = (9 + Math.random() * 10) + 'px';
      p.style.color = cfg.color;
      p.style.animationDelay = (Math.random() * 2.2) + 's';
      p.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
      p.addEventListener('animationend', function () {
        this.setAttribute('data-done', '1');
      });
      layer.appendChild(p);
    }

    // 持续补粒子直到关闭（避免一次性动画放完后画面静止）
    if (festParticleTimer) clearInterval(festParticleTimer);
    festParticleTimer = setInterval(function () {
      var fx = $('fest-fx');
      if (!fx || $('fest-layer').hidden) { clearInterval(festParticleTimer); festParticleTimer = null; return; }
      // 移除已完成动画的节点
      var kids = fx.querySelectorAll('.fest-pt');
      for (var k = 0; k < kids.length; k++) {
        if (kids[k].getAttribute('data-done') === '1' && kids[k].parentNode) {
          kids[k].parentNode.removeChild(kids[k]);
        }
      }
      var np = document.createElement('span');
      np.className = 'fest-pt';
      np.textContent = cfg.ch;
      np.style.left = (Math.random() * 100) + '%';
      np.style.fontSize = (9 + Math.random() * 10) + 'px';
      np.style.color = cfg.color;
      np.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
      np.addEventListener('animationend', function () {
        this.setAttribute('data-done', '1');
      });
      fx.appendChild(np);
    }, 420);
  }

  function stopFestivalFx() {
    if (festParticleTimer) { clearInterval(festParticleTimer); festParticleTimer = null; }
    var layer = $('fest-fx');
    if (layer) layer.innerHTML = '';
  }

  /* 展示节日贺卡（封面可点开看内页） */
  function showFestivalResult(claim, onClose) {
    var layer = $('fest-layer');
    if (!layer) return;
    var festival = claim.festival;
    var wish = claim.wish || '';

    // 填内容（贺卡分封面 / 内页）
    $('fest-card-icon').textContent = festival.icon;
    $('fest-card-title').textContent = festival.name;
    $('fest-card-inside-icon').textContent = festival.icon;
    $('fest-card-inside-title').textContent = festival.card;
    $('fest-card-wish').textContent = wish;

    // 奖励明细（每项单独一行，如 1314 与 520 分开显示）
    var rewardEl = $('fest-card-reward');
    if (rewardEl) {
      var parts = claim.rewardParts || [];
      rewardEl.innerHTML = '';
      for (var pi = 0; pi < parts.length; pi++) {
        var row = document.createElement('div');
        row.className = 'fest-reward-line fest-reward-' + parts[pi].kind;
        row.textContent = parts[pi].text;
        rewardEl.appendChild(row);
      }
      rewardEl.hidden = parts.length === 0;
    }

    $('fest-card-note').textContent = '今天是「' + festival.name + '」——抽卡成本已全额返还。';

    var card = $('fest-card');
    card.classList.remove('opened');
    layer.hidden = false;

    startFestivalFx(festival);

    // 封面点击 → 翻开贺卡（用 addEventListener，不用内联事件属性，避免触发安全审计）
    var cover = $('fest-card-cover');
    var flip = function () {
      card.classList.add('opened');
    };
    cover.addEventListener('click', flip);

    // 关闭
    var closed = false;
    var btn = $('btn-fest-close');
    var close = function () {
      if (closed) return;
      closed = true;
      layer.hidden = true;
      stopFestivalFx();
      cover.removeEventListener('click', flip);
      if (btn) btn.removeEventListener('click', close);
      if (onClose) onClose();
    };
    if (btn) btn.addEventListener('click', close);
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

  /* 卡牌详情：展示图标、稀有度、文案、效果与重复次数 */
  function showCardDetail(card, level, source) {
    var def = EFFECT_DEF[card.effect];
    var perPct = (def.per * RARITY_MULT[card.rarity] * 100).toFixed(2);

    var html =
      (source ? '<div class="detail-source">' + source + '</div>' : '') +
      '<div class="detail-head">' +
        '<span class="detail-icon r-' + card.rarity + '">' + card.icon + '</span>' +
        '<span class="pick-rarity r-' + card.rarity + '">' + (RARITY_LABEL[card.rarity] || card.rarity) + '</span>' +
      '</div>' +
      '<div class="detail-name">' + card.name + '</div>' +
      (card.flavor ? '<div class="detail-flavor">' + card.flavor + '</div>' : '') +
      '<div class="detail-rows">' +
        '<div class="detail-row"><span>所属系列</span><b>' + card.series + '</b></div>' +
        '<div class="detail-row"><span>单张加成</span><b>' + def.label + ' +' + perPct + '%</b></div>' +
        '<div class="detail-row"><span>已抽到</span><b>' + level + ' 次</b></div>' +
      '</div>' +
      '<div class="note-text">同一张卡只生效一次，重复获得只返还猫爪币，不会叠加加成。</div>';

    openModal(source ? '碎片兑换' : '卡牌详情', html);
  }

  function showRates() {
    var odds = currentRarityOdds();
    var rows = '';
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      var it = RARITY_TABLE[i];
      rows += '<div class="rate-row"><span class="rate-key">' + RARITY_LABEL[it.rarity] +
        '</span><span class="rate-val">' + odds[it.rarity].toFixed(2) + '%</span></div>';
    }
    rows += '<div class="rate-row rate-row-new"><span class="rate-key">抽到 NEW（未收集）</span>' +
      '<span class="rate-val">' + odds.newPct.toFixed(2) + '%</span></div>';
    rows += '<div class="note-text">' +
      '以上为<b>当前实时概率</b>，会随你的收集进度变化。<br>' +
      '<b>抽到 NEW</b>：下一抽抽到尚未收集卡牌的总概率（受幸运倍率影响，随未收集卡减少而下降）。<br>' +
      '<br>' +
      '<b>动态权重</b>：每张卡独立计算权重。<b>每重复抽到一次，该卡权重就再减半</b>' +
      '（第 1 次重复剩 50%，第 2 次剩 25%，第 3 次剩 12.5%……持续递减）。' +
      '所以越接近集齐，未收集的卡越容易出（含传说）。<br>' +
      '<br>' +
      '<b>保底（史诗）</b>：连续 ' + PITY_EPIC_LIMIT + ' 抽未出史诗及以上，下一抽必定史诗及以上。<br>' +
      '<br>' +
      '<b>重复卡</b>：重复获得返还猫爪币，并按稀有度给 1 / 2 / 3 / 4 枚碎片（普通/稀有/史诗/传说），不叠加加成。<br>' +
      '<b>碎片兑换</b>：10 / 20 / 40 / 80 碎片可兑换一张对应稀有度（普通 / 稀有 / 史诗 / 传说）的未收集新卡，视作一次 0 成本抽卡；计入抽卡次数与保底计数，抽到新卡会提高抽卡成本；该稀有度已集齐后不可兑换。<br>' +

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
        state.epicPity = 0;
        state.shards = 0;
        state.maxMulti = 0;
        state.shardExchanged = false;
        state.achievements = {};
        state.festivals = {};
        state.festivalCards = {};
        state.cards = {};
        state.todayDate = todayStr();
        state.lastIdleAt = Date.now();    // 重置挂机计时，避免补发离线收益
        state.page = 0;
        state.filter = 'all';
        state.busy = false;
        if (packTimer) { clearTimeout(packTimer); packTimer = null; }
        if (multiTimer) { clearTimeout(multiTimer); multiTimer = null; }
        saveProgress();
        renderAll();
        $('pack').hidden = true;
        hideMulti();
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

    var draw10Btn = $('btn-draw10');
    if (draw10Btn) draw10Btn.addEventListener('click', function () { doDrawN(); });

    var multiClose = $('btn-multi-close');
    if (multiClose) multiClose.addEventListener('click', function () {
      hideMulti();
      var idle = $('idle');
      if (idle) idle.hidden = false;
      renderDrawButton();
    });

    var openBtn = $('btn-open-cards');
    if (openBtn) openBtn.addEventListener('click', function () {
      renderLegend();
      renderShardBar();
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

    var achvBtn = $('btn-achievements');
    if (achvBtn) achvBtn.addEventListener('click', openAchievements);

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
      renderTabs();
      renderAll();
      checkAchievements();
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
