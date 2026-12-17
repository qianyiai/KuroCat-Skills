(function () {
  'use strict';

  // ---------------- 目的地数据 ----------------
  // 31 个省会城市 + 直辖市；dir/km 是从华东出发的大致方位与距离，只作迷雾线索
  // 词条按 intro → sights → foods → heritage 顺序逐张解锁
  var DEST = [
    { id: 'beijing', zh: '北京', en: 'Beijing', dir: '北', km: 1250, sky: ['#f6d3ae', '#b5544a'], shape: 'palace', gift: '糖葫芦', pal: '小麻雀',
      intro: '宫墙一层层套着，墙外又是另一片城。',
      sights: ['故宫角楼', '长城', '南锣鼓巷'], foods: ['卤煮火烧', '豆汁儿'], heritage: ['景泰蓝制作技艺'] },
    { id: 'tianjin', zh: '天津', en: 'Tianjin', dir: '北', km: 1100, sky: ['#cfe0ef', '#7fa8c9'], shape: 'block', gift: '麻花', pal: '海鸥',
      intro: '早市一过，整座城就慢下来了。',
      sights: ['五大道', '海河', '意式风情街'], foods: ['煎饼果子', '耳朵眼炸糕'], heritage: ['杨柳青木版年画'] },
    { id: 'shijiazhuang', zh: '石家庄', en: 'Shijiazhuang', dir: '西北', km: 1150, sky: ['#efe2c6', '#b8a274'], shape: 'wall', gift: '缸炉烧饼', pal: '燕子',
      intro: '火车拉来的城市，站台比街市还热闹。',
      sights: ['赵州桥', '正定古城', '隆兴寺'], foods: ['缸炉烧饼', '金凤扒鸡'], heritage: ['藁城宫灯'] },
    { id: 'taiyuan', zh: '太原', en: 'Taiyuan', dir: '西北', km: 1250, sky: ['#f3dcc4', '#b98b5f'], shape: 'tower', gift: '老陈醋', pal: '麻雀',
      intro: '醋味在巷子里散不开。',
      sights: ['晋祠', '双塔寺', '蒙山大佛'], foods: ['刀削面', '过油肉'], heritage: ['老陈醋酿制技艺'] },
    { id: 'hohhot', zh: '呼和浩特', en: 'Hohhot', dir: '西北', km: 1650, sky: ['#dfe9cf', '#87a878'], shape: 'plateau', gift: '奶茶', pal: '小羊',
      intro: '风是从草原那头吹过来的。',
      sights: ['大召寺', '五塔寺', '郊外草原'], foods: ['烧麦', '手把肉'], heritage: ['蒙古族长调民歌'] },
    { id: 'shenyang', zh: '沈阳', en: 'Shenyang', dir: '北', km: 1700, sky: ['#e8d9c8', '#9a7f66'], shape: 'palace', gift: '不老林糖', pal: '松鼠',
      intro: '皇城根下，老厂房的烟囱也还立着。',
      sights: ['沈阳故宫', '张氏帅府', '中街'], foods: ['老边饺子', '熏鸡架'], heritage: ['二人转'] },
    { id: 'changchun', zh: '长春', en: 'Changchun', dir: '北', km: 2000, sky: ['#e6eef5', '#9db6cc'], shape: 'snow', gift: '冻梨', pal: '小鹿',
      intro: '电影厂的灯，比路灯亮得早。',
      sights: ['净月潭', '伪满皇宫', '长影旧址'], foods: ['雪衣豆沙', '冻梨'], heritage: ['黄龙戏'] },
    { id: 'harbin', zh: '哈尔滨', en: 'Harbin', dir: '北', km: 2200, sky: ['#dce8f6', '#8aa7c7'], shape: 'snow', gift: '红肠', pal: '雪鸮',
      intro: '雪落下来，把房子盖成了奶油。',
      sights: ['中央大街', '索菲亚教堂', '太阳岛'], foods: ['锅包肉', '马迭尔冰棍'], heritage: ['桦树皮制作技艺'] },
    { id: 'shanghai', zh: '上海', en: 'Shanghai', dir: '北', km: 200, sky: ['#e7dfe9', '#8e7fa0'], shape: 'block', gift: '梨膏糖', pal: '白鸽',
      intro: '弄堂口的风，比外滩还凉快。',
      sights: ['外滩', '武康路', '豫园'], foods: ['生煎', '小笼'], heritage: ['顾绣'] },
    { id: 'nanjing', zh: '南京', en: 'Nanjing', dir: '北', km: 400, sky: ['#f0e6d2', '#a08a6a'], shape: 'wall', gift: '盐水鸭', pal: '喜鹊',
      intro: '梧桐把街遮成一条绿色的拱。',
      sights: ['中山陵', '秦淮河', '明城墙'], foods: ['盐水鸭', '鸭血粉丝汤'], heritage: ['南京云锦木机妆花手工织造技艺'] },
    { id: 'hangzhou', zh: '杭州', en: 'Hangzhou', dir: '西', km: 150, sky: ['#dfeadf', '#7fa98a'], shape: 'bridge', gift: '龙井', pal: '白鹭',
      intro: '一半在西湖里，一半在巷子深处。',
      sights: ['西湖十景', '灵隐寺', '龙井村'], foods: ['片儿川', '定胜糕'], heritage: ['西湖绸伞制作技艺'] },
    { id: 'hefei', zh: '合肥', en: 'Hefei', dir: '西北', km: 500, sky: ['#e9e4ef', '#8f88a8'], shape: 'block', gift: '烘糕', pal: '麻雀',
      intro: '包公祠的荷叶长得比人还高。',
      sights: ['包公园', '逍遥津', '三河古镇'], foods: ['庐州烤鸭', '三河米饺'], heritage: ['庐剧'] },
    { id: 'fuzhou', zh: '福州', en: 'Fuzhou', dir: '西南', km: 600, sky: ['#e7e2d0', '#9c8f6a'], shape: 'tower', gift: '茉莉花茶', pal: '白鹳',
      intro: '榕树的气根垂下来，扫到肩膀。',
      sights: ['三坊七巷', '鼓山', '西湖公园'], foods: ['鱼丸', '锅边糊'], heritage: ['寿山石雕'] },
    { id: 'nanchang', zh: '南昌', en: 'Nanchang', dir: '西', km: 700, sky: ['#f0e3cf', '#ad8f63'], shape: 'tower', gift: '米粉', pal: '江鸥',
      intro: '赣江的水位涨了又退，桥一直亮着。',
      sights: ['滕王阁', '绳金塔', '八一广场'], foods: ['拌粉', '瓦罐汤'], heritage: ['南昌瓷板画'] },
    { id: 'jinan', zh: '济南', en: 'Jinan', dir: '北', km: 900, sky: ['#e3eef0', '#89a9b2'], shape: 'bridge', gift: '甜沫', pal: '小鸭',
      intro: '泉水咕嘟咕嘟，像底下有人在烧水。',
      sights: ['趵突泉', '大明湖', '千佛山'], foods: ['甜沫', '把子肉'], heritage: ['吕剧'] },
    { id: 'zhengzhou', zh: '郑州', en: 'Zhengzhou', dir: '西北', km: 1100, sky: ['#eee6d6', '#a3937a'], shape: 'block', gift: '烩面', pal: '麻雀',
      intro: '铁路从城中间穿过去，夜里也在响。',
      sights: ['二七纪念塔', '河南博物院', '少林寺'], foods: ['烩面', '胡辣汤'], heritage: ['豫剧'] },
    { id: 'wuhan', zh: '武汉', en: 'Wuhan', dir: '西', km: 850, sky: ['#e6e9f2', '#8494b8'], shape: 'bridge', gift: '热干面', pal: '江豚',
      intro: '长江把城分成两半，热气在中间。',
      sights: ['黄鹤楼', '东湖', '汉口江滩'], foods: ['热干面', '豆皮'], heritage: ['汉绣'] },
    { id: 'changsha', zh: '长沙', en: 'Changsha', dir: '西南', km: 1000, sky: ['#f2e3dc', '#b5786a'], shape: 'block', gift: '臭豆腐', pal: '小山雀',
      intro: '夜里十二点，街上还在排队。',
      sights: ['橘子洲', '岳麓山', '坡子街'], foods: ['臭豆腐', '糖油粑粑'], heritage: ['湘绣'] },
    { id: 'guangzhou', zh: '广州', en: 'Guangzhou', dir: '西南', km: 1200, sky: ['#eee6d2', '#a39572'], shape: 'block', gift: '早茶点心', pal: '白鹭',
      intro: '早茶能从早上一直喝到中午。',
      sights: ['陈家祠', '沙面', '珠江边'], foods: ['肠粉', '双皮奶'], heritage: ['广绣'] },
    { id: 'nanning', zh: '南宁', en: 'Nanning', dir: '西南', km: 1500, sky: ['#e2edd8', '#86a871'], shape: 'tower', gift: '老友粉', pal: '白头鹎',
      intro: '绿得看不见马路牙子。',
      sights: ['青秀山', '民歌湖', '三街两巷'], foods: ['老友粉', '酸嘢'], heritage: ['壮锦'] },
    { id: 'haikou', zh: '海口', en: 'Haikou', dir: '西南', km: 1900, sky: ['#e2f0f1', '#7fb0b8'], shape: 'sea', gift: '清补凉', pal: '海鸥',
      intro: '海风把椰子树吹成斜的。',
      sights: ['骑楼老街', '假日海滩', '火山口'], foods: ['清补凉', '海南粉'], heritage: ['琼剧'] },
    { id: 'chongqing', zh: '重庆', en: 'Chongqing', dir: '西南', km: 1600, sky: ['#f1dfd8', '#b06a5e'], shape: 'block', gift: '火锅底料', pal: '山雀',
      intro: '楼是竖着长的，路是绕着修出来的。',
      sights: ['洪崖洞', '长江索道', '磁器口'], foods: ['小面', '酸辣粉'], heritage: ['川江号子'] },
    { id: 'chengdu', zh: '成都', en: 'Chengdu', dir: '西南', km: 1900, sky: ['#e9e4d4', '#9d916f'], shape: 'wall', gift: '盖碗茶', pal: '小熊猫',
      intro: '茶碗盖一磕，一天就过去一半。',
      sights: ['宽窄巷子', '人民公园', '武侯祠'], foods: ['担担面', '龙抄手'], heritage: ['蜀锦织造技艺'] },
    { id: 'guiyang', zh: '贵阳', en: 'Guiyang', dir: '西南', km: 1700, sky: ['#e4ecdc', '#87a174'], shape: 'plateau', gift: '丝娃娃', pal: '白鹭',
      intro: '下雨天比晴天多，伞是随身带的。',
      sights: ['甲秀楼', '黔灵山', '青岩古镇'], foods: ['丝娃娃', '肠旺面'], heritage: ['苗绣'] },
    { id: 'kunming', zh: '昆明', en: 'Kunming', dir: '西南', km: 2200, sky: ['#e8f0e2', '#8fb489'], shape: 'water', gift: '鲜花饼', pal: '红嘴鸥',
      intro: '一年四季都在开花。',
      sights: ['翠湖', '滇池', '斗南花市'], foods: ['鲜花饼', '过桥米线'], heritage: ['滇剧'] },
    { id: 'lhasa', zh: '拉萨', en: 'Lhasa', dir: '西南', km: 3300, sky: ['#e8edf3', '#8f9dbb'], shape: 'palace', gift: '甜茶', pal: '岩羊',
      intro: '太阳很近，云走得很快。',
      sights: ['布达拉宫', '八廓街', '大昭寺'], foods: ['甜茶', '藏面'], heritage: ['唐卡'] },
    { id: 'xian', zh: '西安', en: "Xi'an", dir: '西北', km: 1400, sky: ['#f0e3cd', '#a8834f'], shape: 'wall', gift: '肉夹馍', pal: '麻雀',
      intro: '城墙根下，风把面皮吹凉了。',
      sights: ['古城墙', '大雁塔', '回民街'], foods: ['肉夹馍', '凉皮'], heritage: ['秦腔'] },
    { id: 'lanzhou', zh: '兰州', en: 'Lanzhou', dir: '西北', km: 1900, sky: ['#efe3d4', '#a98a67'], shape: 'bridge', gift: '牛肉面', pal: '河鸥',
      intro: '黄河从城中间过，桥是百年老桥。',
      sights: ['中山桥', '黄河母亲像', '白塔山'], foods: ['牛肉面', '灰豆子'], heritage: ['兰州太平鼓'] },
    { id: 'xining', zh: '西宁', en: 'Xining', dir: '西北', km: 2200, sky: ['#e6ece0', '#8ea483'], shape: 'plateau', gift: '牦牛酸奶', pal: '小牦牛',
      intro: '高原的风把经幡吹得一直响。',
      sights: ['塔尔寺', '东关清真寺', '青海湖'], foods: ['牦牛酸奶', '羊肠面'], heritage: ['土族盘绣'] },
    { id: 'yinchuan', zh: '银川', en: 'Yinchuan', dir: '西北', km: 1800, sky: ['#eae7d8', '#a29b74'], shape: 'plateau', gift: '枸杞', pal: '沙狐',
      intro: '远处的山一直在那里，颜色很淡。',
      sights: ['西夏王陵', '沙湖', '镇北堡'], foods: ['手抓羊肉', '羊杂碎'], heritage: ['贺兰砚制作技艺'] },
    { id: 'urumqi', zh: '乌鲁木齐', en: 'Urumqi', dir: '西北', km: 3800, sky: ['#e7eaf0', '#93a1b7'], shape: 'snow', gift: '葡萄干', pal: '旱獭',
      intro: '天山就在城边上，春天雪水下来。',
      sights: ['大巴扎', '天山天池', '红山公园'], foods: ['大盘鸡', '抓饭'], heritage: ['十二木卡姆'] },
  ];

  var RARITY = {
    common: { zh: '普通', en: 'Common', cls: 'r-common', color: '#b7ae9b' },
    rare: { zh: '少见', en: 'Rare', cls: 'r-rare', color: '#5b86b3' },
    epic: { zh: '稀有', en: 'Epic', cls: 'r-epic', color: '#d2a136' },
    legend: { zh: '传说', en: 'Legend', cls: 'r-legend', color: '#a97cd6' },
  };
  var RARITY_KEYS = ['common', 'rare', 'epic', 'legend'];

  // 1.3.0 彩蛋：每座城的私人视角一句话（不进词条、不影响解锁，纯叙述）
  var CITY_EGG = {
    beijing: '在角楼下数了很久的脊兽，一共九只。',
    tianjin: '白听了一段相声，笑到忘了拍照。',
    shijiazhuang: '在站台上等了一趟它没坐上的车。',
    taiyuan: '被巷子里的醋香熏得打了个喷嚏。',
    hohhot: '躺在草地上听风，风也在听它。',
    shenyang: '跟着大爷在广场上看了半小时秧歌。',
    changchun: '在电影厂门口盯着旧海报看了很久。',
    harbin: '舔了一下铁栏杆，立刻后悔了。',
    shanghai: '在弄堂里被晾衣杆滴了两滴水。',
    nanjing: '梧桐叶落了一身，也没舍得抖。',
    hangzhou: '在断桥上站了很久，没等到雪。',
    hefei: '荷叶大得能当伞撑。',
    fuzhou: '榕树下打盹，被蚊子当成了晚饭。',
    nanchang: '在江边看灯，一直看到灯灭。',
    jinan: '伸手试了试泉水，比想象中暖。',
    zhengzhou: '在站前广场听了半夜的火车声。',
    wuhan: '过江轮渡上，风把它的毛吹成了中分。',
    changsha: '排队买了一串臭豆腐，辣到跳脚。',
    guangzhou: '在茶楼坐了一上午，被续了六次水。',
    nanning: '在骑楼下躲雨，顺便认识了三只猫。',
    haikou: '椰子掉下来的声音把它的魂吓丢一半。',
    chongqing: '爬了三百级台阶，才发现走错了楼。',
    chengdu: '在茶馆的竹椅上瘫了一下午。',
    guiyang: '雨说来就来，它被淋成了落汤猫。',
    kunming: '在花市被花香熏得直打喷嚏。',
    lhasa: '跟着人流绕了一圈，脚步自己就慢了。',
    xian: '在城墙根下啃了一个比脸还大的馍。',
    lanzhou: '蹲在桥头看黄河，看了很久都没动。',
    xining: '风把经幡吹得一直响，它一直抬头。',
    yinchuan: '从沙丘上滚下来，抖了半天耳朵。',
    urumqi: '在大巴扎被人塞了两颗葡萄干试吃。',
  };

  // 路上遇到的事：weight 越大越常见，可携带小物或同伴
  var EGGS = [
    { k: 'postman', w: 8, zh: '帮邮局师傅送了一封信，换来一颗水果糖', x: '一颗水果糖' },
    { k: 'samecat', w: 8, zh: '遇到一只同样在旅行的猫，一起走了两站路', pal: '铃铛猫' },
    { k: 'auntie', w: 7, zh: '街边阿姨硬塞了两个橘子，说猫也得吃水果', x: '两个橘子' },
    { k: 'lost', w: 7, zh: '坐错了一趟车，绕了远路，倒看见没计划看的风景' },
    { k: 'photo', w: 7, zh: '被游客当成景点拍了好几张，它还摆了个姿势' },
    { k: 'nap', w: 6, zh: '在便利店门口的空纸箱里睡了一觉，梦里还在赶路' },
    { k: 'rain', w: 6, zh: '碰上突如其来的雨，躲在屋檐下看了一下午水帘' },
    { k: 'grandma', w: 6, zh: '一位奶奶摸了很久它的头，说像她以前养的那只' },
    { k: 'guard', w: 6, zh: '和小区门口的保安大叔混熟了，准它在值班室蹭暖气' },
    { k: 'kid', w: 6, zh: '小朋友分它半个冰淇淋，代价是当十分钟坐骑' },
    { k: 'oldcard', w: 5, zh: '旧书摊翻出一张几十年前的明信片，摊主送给它', x: '一张旧明信片' },
    { k: 'busker', w: 5, zh: '听街头艺人唱完一首歌，换回一张手写歌单', x: '一张手写歌单' },
    { k: 'stray', w: 5, zh: '把半个面包分给了一只瘸腿的流浪狗', x: '一根蹭来的狗毛' },
    { k: 'reunion', w: 4, zh: '在老街上撞见去年认识的那只猫，对方装作不认识它' },
  ];

  // 路上顺手捡的小东西（背包里单独一格）
  var TRINKETS = [
    { n: '一张地铁票根', w: 7 },
    { n: '一片压干的银杏叶', w: 6 },
    { n: '一小枝干桂花', w: 6 },
    { n: '一根糖葫芦的木签', w: 6 },
    { n: '一块被水磨圆的小石头', w: 6 },
    { n: '一截写废的粉笔头', w: 5 },
    { n: '半张画着地图的便签', w: 5 },
    { n: '一枚磨旧的硬币', w: 4 },
    { n: '庙里求来的一根红绳', w: 4 },
    { n: '一片薄薄的碎瓷', w: 4 },
    { n: '一小把晒干的花瓣', w: 4 },
    { n: '一撮石阶上的青苔', w: 3 },
  ];

  // 出门时段（决定明信片第一句的口气）
  var SLOTS = {
    late: { zh: '后半夜', en: 'Late at night' },
    dawn: { zh: '天没亮', en: 'Before dawn' },
    morning: { zh: '清早', en: 'Early morning' },
    noon: { zh: '正午', en: 'At noon' },
    afternoon: { zh: '午后', en: 'In the afternoon' },
    dusk: { zh: '傍晚', en: 'At dusk' },
    night: { zh: '夜里', en: 'At night' },
    rain: { zh: '下雨的午后', en: 'On a rainy afternoon' },
  };

  // 1.4.0 熟客：同一座城收到第 3 张起，第二行换成「老板还记得它」这类句子
  var CITY_REGULAR = {
    beijing: '糖葫芦摊主认得它，给挑了一串山楂最大的。',
    tianjin: '相声园子的师傅记得它，留了个正对台口的位置。',
    shijiazhuang: '站台卖缸炉烧饼的大姐记得它，多给了一个。',
    taiyuan: '老醋坊的掌柜记得它，让它闻了新开的那缸。',
    hohhot: '奶茶铺的老板娘记得它，加了双份奶皮子。',
    shenyang: '饺子馆的师傅记得它，顺手多送了半笼。',
    changchun: '卖冻梨的老伯记得它，从冰窖里挑了最甜那个。',
    harbin: '红肠铺子的人记得它，切了一小片让它尝。',
    shanghai: '弄堂口的阿姨记得它，说这只猫上次也来躲过雨。',
    nanjing: '盐水鸭的摊主记得它，给它留了一块鸭脯。',
    hangzhou: '面馆老板还记得它，多给了一勺浇头。',
    hefei: '烘糕铺的老两口记得它，塞了一包刚出炉的。',
    fuzhou: '茶铺的人记得它，泡了第二道茉莉花茶给它闻。',
    nanchang: '拌粉摊的阿姨记得它，辣椒只放了一点点。',
    jinan: '泉边打水的大爷记得它，舀了一勺让它喝。',
    zhengzhou: '烩面馆的师傅记得它，面扯得比上次还宽。',
    wuhan: '热干面的摊子记得它，芝麻酱多抹了一层。',
    changsha: '臭豆腐摊的老板记得它，说这猫吃得比人还辣。',
    guangzhou: '茶楼的伙计记得它，推车经过时留了一笼虾饺。',
    nanning: '老友粉的老板记得它，酸笋照旧多放。',
    haikou: '清补凉的摊主记得它，椰奶多加了一勺。',
    chongqing: '小面摊的老板记得它，说这只猫上次被辣哭了。',
    chengdu: '茶馆的伙计记得它，竹椅还留在老位置。',
    guiyang: '丝娃娃的摊主记得它，专门包了一个不辣的。',
    kunming: '花市的老板娘记得它，递了一枝当天最新鲜的。',
    lhasa: '甜茶馆的老板记得它，杯子又给满上了。',
    xian: '肉夹馍的师傅记得它，馍烙得比平时焦一点。',
    lanzhou: '牛肉面馆的人记得它，说这猫每次都要毛细。',
    xining: '酸奶铺的阿姨记得它，多撒了一把白糖。',
    yinchuan: '卖枸杞的大叔记得它，塞了一小袋让它爪着走。',
    urumqi: '大巴扎的摊主记得它，抓饭里多给了一块羊肉。',
  };

  // 1.4.0 公历节日（MM-DD）
  var FEST_FIXED = {
    '01-01': { n: '元旦', l: '新年第一天，它在广场看人放气球。' },
    '02-14': { n: '情人节', l: '街上的花比平时贵了三倍，它只是看看。' },
    '04-01': { n: '愚人节', l: '它被路边一只假猫骗了，绕着转了三圈。' },
    '05-01': { n: '劳动节', l: '大家都放假了，街上比平时热闹。' },
    '05-04': { n: '青年节', l: '广场上全是拍照的年轻人，它混在里头。' },
    '06-01': { n: '儿童节', l: '公园里的气球比它脑袋还大。' },
    '09-10': { n: '教师节', l: '学校门口的花摊生意特别好。' },
    '10-01': { n: '国庆节', l: '街上挂满了旗子，它抬头看了很久。' },
    '11-11': { n: '双十一', l: '快递堆在门口，比它还高。' },
    '12-24': { n: '平安夜', l: '店里在放圣诞歌，它听得很认真。' },
    '12-25': { n: '圣诞节', l: '它捡到一枚别人掉的铃铛，戴了一路。' },
    '12-31': { n: '跨年夜', l: '快十二点了，街上还有人没回家。' },
  };

  // 农历节日按年硬编码（2026—2027 核对过，之后每年补一行即可，表外年份不触发）
  var FEST_LUNAR = {
    '2026-01-26': { n: '腊八', l: '喝了半碗腊八粥，甜得眯起眼。' },
    '2026-02-17': { n: '春节', l: '鞭炮声把它吓得钻进了背包。' },
    '2026-03-03': { n: '元宵节', l: '灯会上有一盏灯是猫的形状。' },
    '2026-06-19': { n: '端午节', l: '闻了一路粽子香，还被人塞了一个。' },
    '2026-08-19': { n: '七夕', l: '桥上看星星的人比星星还多。' },
    '2026-09-25': { n: '中秋节', l: '月亮圆得像一块饼，它盯了很久。' },
    '2026-10-18': { n: '重阳节', l: '跟着老人爬了一段山，走得比谁都慢。' },
    '2027-02-06': { n: '春节', l: '鞭炮声把它吓得钻进了背包。' },
    '2027-02-20': { n: '元宵节', l: '灯会上有一盏灯是猫的形状。' },
    '2027-06-09': { n: '端午节', l: '闻了一路粽子香，还被人塞了一个。' },
    '2027-08-08': { n: '七夕', l: '桥上看星星的人比星星还多。' },
    '2027-09-15': { n: '中秋节', l: '月亮圆得像一块饼，它盯了很久。' },
  };

  // 二十四节气（公历基本固定，按前后一天容错匹配）
  var SOLAR_TERMS = [
    { md: '01-05', n: '小寒', l: '冷得把尾巴卷成了一圈。' },
    { md: '01-20', n: '大寒', l: '哈出来的气在眼前散成一团白。' },
    { md: '02-04', n: '立春', l: '路边的枝头刚冒了一点点绿。' },
    { md: '02-19', n: '雨水', l: '雨丝很细，落在毛上像撒了层碎糖。' },
    { md: '03-05', n: '惊蛰', l: '土里好像有东西在动，它盯了很久。' },
    { md: '03-20', n: '春分', l: '白天和夜晚正好一样长。' },
    { md: '04-05', n: '清明', l: '柳条垂下来，风一吹就荡。' },
    { md: '04-20', n: '谷雨', l: '雨下得勤，石阶上的苔藓发亮。' },
    { md: '05-05', n: '立夏', l: '蝉还没开始叫，天已经闷了。' },
    { md: '05-21', n: '小满', l: '麦子刚灌浆，风里有点甜味。' },
    { md: '06-05', n: '芒种', l: '田里的人弯腰弯了一整天。' },
    { md: '06-21', n: '夏至', l: '白天长得像不会结束。' },
    { md: '07-07', n: '小暑', l: '树荫底下比屋里凉快。' },
    { md: '07-23', n: '大暑', l: '石头烫得它不敢久站。' },
    { md: '08-07', n: '立秋', l: '风里忽然有了一丝凉。' },
    { md: '08-23', n: '处暑', l: '傍晚终于不用再贴着墙根走。' },
    { md: '09-08', n: '白露', l: '清早的草叶上挂着水珠。' },
    { md: '09-23', n: '秋分', l: '昼夜一般长，天蓝得很干净。' },
    { md: '10-08', n: '寒露', l: '露水凉，它把爪子收进了毛里。' },
    { md: '10-23', n: '霜降', l: '清早的地上结了一层白。' },
    { md: '11-07', n: '立冬', l: '街上的人都换上了厚外套。' },
    { md: '11-22', n: '小雪', l: '雪粒子打在伞面上沙沙响。' },
    { md: '12-07', n: '大雪', l: '雪落地没声，路却白了。' },
    { md: '12-22', n: '冬至', l: '这天白天最短，它早点回去了。' },
  ];

  function dayNum(d) {
    return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  }

  // 今天的节日 / 节气，命中返回 {n: 名字, l: 私房话}
  function festivalToday() {
    var d = new Date();
    var iso = todayIso();
    if (FEST_LUNAR[iso]) return FEST_LUNAR[iso];
    var md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (FEST_FIXED[md]) return FEST_FIXED[md];
    var base = dayNum(new Date(d.getFullYear(), 0, 1));
    for (var i = 0; i < SOLAR_TERMS.length; i++) {
      var parts = SOLAR_TERMS[i].md.split('-');
      var term = dayNum(new Date(d.getFullYear(), Number(parts[0]) - 1, Number(parts[1])));
      if (Math.abs(dayNum(d) - term) <= 1 && term >= base - 1) return SOLAR_TERMS[i];
    }
    return null;
  }

  function eggOf(key) {
    if (!key) return null;
    for (var i = 0; i < EGGS.length; i++) if (EGGS[i].k === key) return EGGS[i];
    return null;
  }

  // 同伴成长：累计同行 3 次算「老朋友」
  function palLabel(name) {
    if (!name) return '';
    var n = Number(store.palCount && store.palCount[name]) || 0;
    return n >= 3 ? name + '·' + t().oldPal : name;
  }

  function clipText(s, n) {
    s = String(s == null ? '' : s);
    return s.length <= n ? s : s.slice(0, n - 1) + '…';
  }

  function pickEgg() {
    if (Math.random() < 0.42) return null; // 42% 的旅程什么特别的事都没发生
    var total = 0;
    var i;
    for (i = 0; i < EGGS.length; i++) total += EGGS[i].w;
    var roll = Math.random() * total;
    for (i = 0; i < EGGS.length; i++) {
      roll -= EGGS[i].w;
      if (roll <= 0) return EGGS[i];
    }
    return EGGS[0];
  }

  function pickTrinket() {
    var total = 0;
    var i;
    for (i = 0; i < TRINKETS.length; i++) total += TRINKETS[i].w;
    var roll = Math.random() * total;
    for (i = 0; i < TRINKETS.length; i++) {
      roll -= TRINKETS[i].w;
      if (roll <= 0) return TRINKETS[i].n;
    }
    return TRINKETS[0].n;
  }

  function slotNow() {
    var h = new Date().getHours();
    if (h < 5) return 'late';
    if (h < 8) return 'dawn';
    if (h < 11) return 'morning';
    if (h < 14) return 'noon';
    if (h < 17) return 'afternoon';
    if (h < 20) return 'dusk';
    return 'night';
  }

  var DURATION_STEPS = [30, 40, 50, 60, 70, 80, 90]; // 分钟，10 分钟一档
  var KEYS_PER_TILE = 500; // 500 字符 = 10 分钟一档，3000 字符 = 1 小时
  var TILE_MINUTES = 10;
  var MAX_TILES = 10; // 1.2.0：能量格固定 10 格，不再随剩余时长伸缩
  var MAX_BOOST_PCT = 8;
  var MAX_CARDS = 200;
  var BENTO_CAP = 3;

  var TEXT = {
    zh: {
      title: '猫猫旅行记',
      sub: '放它出去走一趟，它会把明信片寄回来',
      home: '在家',
      away: '旅途中',
      go: '送它出门',
      goBento: '带便当出门',
      boost: '按住加速',
      boostShort: '能量不够，再打几个字',
      boostDone: '顺风了',
      streak: '顺风',
      tabInbox: '信箱',
      tabAlbum: '相册',
      tabBag: '背包',
      bagGift: '特产',
      bagPal: '路上认识的朋友',
      statTrips: '出门次数',
      statCards: '明信片',
      statPlaces: '走过的城市',
      emptyMail: '还没有明信片，先送它出门走一趟吧',
      emptyBag: '背包还是空的',
      saved: '明信片已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      exportNewest: '导出最新一张',
      saveThis: '保存这张明信片',
      copyThis: '复制到剪贴板',
      dateLbl: '寄出于',
      giftLbl: '特产',
      palLbl: '同伴',
      eggLbl: '路上',
      trinketLbl: '小物',
      blockTrinket: '路上捡的小东西',
      none: '—',
      locked: '还没去过',
      lockedEntry: '??',
      unknown: '???',
      clue: '往{dir} · 约 {km} 公里',
      energy: '打字能量',
      energyCan: '可加速 {n} 档 · 约 {m} 分钟',
      energyNone: '可加速 0 档 · 额度已用完',
      energyHint: '今日 {keys} 字 · 已用 {used}',
      energyRule: '500 字 = 10 分钟',
      themeToNight: '切到夜间',
      themeToDay: '切到白天',
      inboxSub: '按时间倒序',
      albumSub: '已收 {a}/{b} 城 · 满堂彩 {c} 座',
      bagSub: '这一册的收成',
      guideTitle: '还没有明信片，先送它出门走一趟',
      guide1k: '送它出门',
      guide1v: '目的地保密，只留一个方向线索',
      guide2k: '照常打字',
      guide2v: '500 字换 10 分钟，按住就能催它回家',
      guide3k: '拆信',
      guide3v: '每张明信片解锁该城一条词条，收齐四档盖满堂彩',
      guideGo: '送它出门',
      blockBook: '这一册',
      blockRar: '收藏进度',
      blockTrail: '最近的足迹',
      trailEmpty: '还没有足迹',
      citiesDone: '{a}/{b} 城',
      fullHouses: '满堂彩 {n} 座',
      bentoSent: '带上了便当，路上说不定能遇上好风景',
      goSent: '它背上小包出门了，目的地保密',
      gotCard: '寄回一张明信片',
      note: '100% 本地离线 · 只读汇总次数 · 不记录你打了什么字',
      cityCount: '已收 {n} 张',
      fullHall: '满堂彩 {a}/4',
      fullDone: '满堂彩 · 四档集齐',
      entryIntro: '简介',
      entrySight: '景点',
      entryFood: '美食',
      entryHeritage: '非遗',
      cardsThis: '这一城的明信片',
      dup: '第 {n} 张',
      bubbleTitle: '猫猫回来了',
      bubbleSub: '从{city}寄来一张{tier}明信片 · 今天第{n}张',
      bubbleAction: '拆信',
      sound: '音效',
      bubbleToggle: '猫头顶气泡',
      dockToggle: '猫旁小条',
      energyUnit: '字符',
      oldPal: '老朋友',
      regularTag: '熟客',
      festTag: '节日',
      palUp: '{name} 同行第三次，成了老朋友',
      palUpSub: '第三次一起走过{city} · 今天第{n}张',
    },
    en: {
      title: 'Cat Travel Notes',
      sub: 'Send it out, and a postcard will come back',
      home: 'At home',
      away: 'Traveling',
      go: 'Send it out',
      goBento: 'Send with bento',
      boost: 'Hold to boost',
      boostShort: 'Not enough energy, type a bit more',
      boostDone: 'Tailwind!',
      streak: 'Tailwind',
      tabInbox: 'Mailbox',
      tabAlbum: 'Album',
      tabBag: 'Bag',
      bagGift: 'Souvenirs',
      bagPal: 'Friends met',
      statTrips: 'Trips',
      statCards: 'Postcards',
      statPlaces: 'Cities',
      emptyMail: 'No postcards yet, send the cat out first',
      emptyBag: 'The bag is still empty',
      saved: 'Postcard saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      exportNewest: 'Export newest',
      saveThis: 'Save this postcard',
      copyThis: 'Copy image',
      dateLbl: 'Sent on',
      giftLbl: 'Souvenir',
      palLbl: 'Companion',
      eggLbl: 'On the way',
      trinketLbl: 'Trinket',
      blockTrinket: 'Small finds',
      none: '—',
      locked: 'Not visited',
      lockedEntry: '??',
      unknown: '???',
      clue: '{km} km to the {dir}',
      energy: 'Typing energy',
      energyCan: '{n} boosts · about {m} min',
      energyNone: 'No boost ready · daily quota used',
      energyHint: '{keys} chars today · {used} used',
      energyRule: '500 chars = 10 min',
      themeToNight: 'Switch to night',
      themeToDay: 'Switch to day',
      inboxSub: 'Newest first',
      albumSub: '{a}/{b} cities · {c} full house',
      bagSub: 'This volume',
      guideTitle: 'No postcards yet, send the cat out first',
      guide1k: 'Send it out',
      guide1v: 'Destination stays secret, only a direction clue',
      guide2k: 'Keep typing',
      guide2v: '500 chars = 10 min, hold to hurry it home',
      guide3k: 'Open the mail',
      guide3v: 'Each postcard unlocks one entry of that city',
      guideGo: 'Send it out',
      blockBook: 'This book',
      blockRar: 'Collection',
      blockTrail: 'Recent steps',
      trailEmpty: 'No steps yet',
      citiesDone: '{a}/{b} cities',
      fullHouses: '{n} full house',
      bentoSent: 'Bento packed, maybe better scenery today',
      goSent: 'Off it goes with a small bag, destination is a secret',
      gotCard: 'mailed a postcard back',
      note: '100% local and offline · aggregate counts only · never records what you type',
      cityCount: '{n} cards',
      fullHall: 'Full house {a}/4',
      fullDone: 'Full house complete',
      entryIntro: 'About',
      entrySight: 'Sights',
      entryFood: 'Food',
      entryHeritage: 'Heritage',
      cardsThis: 'Cards of this city',
      dup: 'No. {n}',
      bubbleTitle: 'Your cat is back',
      bubbleSub: 'A {tier} postcard from {city} · card no.{n} today',
      bubbleAction: 'Open',
      sound: 'Sound',
      bubbleToggle: 'Pet bubble',
      dockToggle: 'Side dock',
      energyUnit: 'chars',
      oldPal: 'old pal',
      regularTag: 'Regular',
      festTag: 'Festival',
      palUp: '{name} has become an old pal',
      palUpSub: 'Third trip together · card no.{n} from {city}',
    },
  };

  var state = {
    lang: 'zh',
    ready: false,
    catSnap: null,
    catImg: null,
    catName: '',
    tab: 'inbox',
    theme: 'day',
    detail: null,
    cityView: null,
    bridgeBubble: true,
    bridgeDock: true,
    sfx: true,
    todayKeys: 0,
    timer: null,
    toastTimer: null,
  };

  var store = {
    v: 2,
    cards: [],
    city: {},
    trip: null,
    bento: 0,
    lastDay: '',
    bag: {},
    pals: [],
    usedKeys: 0,
    energyDay: '',
    stats: { trips: 0, boostTiles: 0 },
    trinkets: {},
    palCount: {},
  };

  // ---------------- 小工具 ----------------

  function t() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, txt) {
    var el = $(id);
    if (el) el.textContent = txt;
  }

  // 1.2.0：昼夜主题，只切 body 上的 data-theme，配色全在 CSS 变量里
  function applyTheme() {
    var b = document.body;
    if (!b) return;
    var night = state.theme === 'night';
    b.setAttribute('data-theme', night ? 'night' : 'day');
    var btn = $('btn-theme');
    if (btn) {
      btn.textContent = night ? '☀' : '☾';
      btn.setAttribute('title', night ? t().themeToDay : t().themeToNight);
      btn.setAttribute('aria-label', night ? t().themeToDay : t().themeToNight);
    }
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function fmt(tpl, map) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return map && map[k] != null ? map[k] : m;
    });
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  function fmtClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    return h + ':' + pad(m) + ':' + pad(r);
  }

  function fmtMin(min) {
    var m = Math.max(0, Math.round(min));
    if (m >= 60) return Math.floor(m / 60) + ' 小时 ' + (m % 60) + ' 分';
    return m + ' 分钟';
  }

  function destById(id) {
    for (var i = 0; i < DEST.length; i++) {
      if (DEST[i].id === id) return DEST[i];
    }
    return DEST[0];
  }

  function rarityOf(key) {
    return RARITY[key] || RARITY.common;
  }

  function rarityLabel(key) {
    var r = rarityOf(key);
    return state.lang === 'zh' ? r.zh : r.en;
  }

  function hashOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pseudo(seed, i) {
    var x = Math.sin(seed * 0.0001 + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function cityOf(id) {
    if (!store.city[id]) store.city[id] = { count: 0, best: '', rar: {}, last: 0 };
    return store.city[id];
  }

  function peekCity(id) {
    return store.city[id] || { count: 0, best: '', rar: {}, last: 0 };
  }

  function obtainedCount() {
    var n = 0;
    Object.keys(store.city).forEach(function (k) {
      if (store.city[k] && store.city[k].count > 0) n++;
    });
    return n;
  }

  function bestCardOf(id) {
    for (var i = store.cards.length - 1; i >= 0; i--) {
      if (store.cards[i].d === id) return store.cards[i];
    }
    var c = peekCity(id);
    if (c.count > 0) {
      return { id: 'syn-' + id, d: id, r: c.best || 'common', t: c.last || Date.now(), g: destById(id).gift, p: '' };
    }
    return null;
  }

  function entriesOf(dest) {
    var out = [{ k: 'intro', v: dest.intro }];
    var i;
    for (i = 0; i < dest.sights.length; i++) out.push({ k: 'sight', v: dest.sights[i] });
    for (i = 0; i < dest.foods.length; i++) out.push({ k: 'food', v: dest.foods[i] });
    for (i = 0; i < dest.heritage.length; i++) out.push({ k: 'heritage', v: dest.heritage[i] });
    return out;
  }

  function unlockedEntries(dest) {
    var c = peekCity(dest.id);
    return Math.min(entriesOf(dest).length, Math.max(0, c.count || 0));
  }

  // ---------------- 桌面桥接 ----------------

  var bridge = {
    bubble: null,
    dock: null,
    supportsCountdown: false,
    supportsProgress: false,
    lastDockKey: '',
    lastProgressBucket: -1,
    init: function (api) {
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') bridge.bubble = api.bubble;
      if (api.dock && typeof api.dock.set === 'function') {
        bridge.dock = api.dock;
        bridge.supportsCountdown = !!api.dock.supportsCountdown;
        bridge.supportsProgress = !!api.dock.supportsProgress;
      }
    },
    clip: function (s, n) {
      s = String(s == null ? '' : s);
      return s.length <= n ? s : s.slice(0, n - 1) + '…';
    },
    say: function (opt) {
      if (!bridge.bubble || !state.bridgeBubble || !opt) return false;
      var ttl = Math.round(Number(opt.ttlMs) || 12000);
      if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
      if (ttl > 60000) ttl = 60000;
      var payload = { title: bridge.clip(opt.title, 72), ttlMs: ttl };
      if (opt.sub) payload.sub = bridge.clip(opt.sub, 84);
      if (opt.icon) payload.icon = opt.icon;
      if (opt.actionLabel) payload.actionLabel = bridge.clip(opt.actionLabel, 16);
      if (opt.accent) payload.accent = opt.accent;
      try {
        bridge.bubble.show(payload);
        return true;
      } catch (e) {
        return false;
      }
    },
    slot: function (opt) {
      if (!bridge.dock || !state.bridgeDock || !opt) return false;
      var progKey = typeof opt.progress === 'number' && isFinite(opt.progress) ? opt.progress.toFixed(2) : '';
      var key = [
        opt.value,
        opt.unit || '',
        opt.badge || '',
        opt.countdownTo || '',
        progKey,
        opt.onFinishBubble ? opt.onFinishBubble.title : '',
      ].join('|');
      if (key === bridge.lastDockKey) return true;
      var payload = { value: bridge.clip(opt.value, 16) };
      if (opt.unit) payload.unit = bridge.clip(opt.unit, 10);
      if (opt.badge) payload.badge = bridge.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = bridge.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      if (bridge.supportsProgress && typeof opt.progress === 'number' && isFinite(opt.progress)) {
        payload.progress = Math.max(0, Math.min(1, opt.progress));
      }
      if (bridge.supportsCountdown && typeof opt.countdownTo === 'number' && opt.countdownTo > 0) {
        payload.countdownTo = opt.countdownTo;
        if (opt.onFinish) payload.onFinish = opt.onFinish;
        if (opt.onFinishBubble) payload.onFinishBubble = opt.onFinishBubble;
        if (opt.onFinishNext) payload.onFinishNext = opt.onFinishNext;
      }
      try {
        bridge.dock.set(payload);
        bridge.lastDockKey = key;
        return true;
      } catch (e) {
        return false;
      }
    },
    clear: function () {
      bridge.lastDockKey = '';
      bridge.lastProgressBucket = -1;
      if (!bridge.dock) return;
      try {
        bridge.dock.clear();
      } catch (e) {}
    },
  };

  function petRemind(text) {
    if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
      try {
        window.KuroSkill.pet.remind(text).then(function () {}).catch(function () {});
      } catch (e) {}
    }
  }

  // ---------------- 音效（WebAudio 现场合成，无外链） ----------------

  var sfx = {
    ctx: null,
    noise: null,
    noiseGain: null,
    ensure: function () {
      if (sfx.ctx) return sfx.ctx;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        sfx.ctx = new AC();
      } catch (e) {
        sfx.ctx = null;
      }
      return sfx.ctx;
    },
    live: function () {
      return !!(state.sfx && sfx.ensure());
    },
    tick: function () {
      if (!sfx.live()) return;
      var ctx = sfx.ctx;
      try {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(720, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(1180, ctx.currentTime + 0.07);
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
        o.connect(g);
        g.connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.12);
      } catch (e) {}
    },
    whoosh: function (on) {
      if (!sfx.live()) return;
      var ctx = sfx.ctx;
      try {
        if (on) {
          if (sfx.noise) return;
          var len = Math.floor(ctx.sampleRate * 1.2);
          var buf = ctx.createBuffer(1, len, ctx.sampleRate);
          var data = buf.getChannelData(0);
          for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
          var src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          var bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(420, ctx.currentTime);
          bp.frequency.linearRampToValueAtTime(1500, ctx.currentTime + 0.9);
          bp.Q.value = 1.1;
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, ctx.currentTime);
          g.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 0.25);
          src.connect(bp);
          bp.connect(g);
          g.connect(ctx.destination);
          src.start();
          sfx.noise = src;
          sfx.noiseGain = g;
        } else if (sfx.noise) {
          var gg = sfx.noiseGain;
          var nn = sfx.noise;
          sfx.noise = null;
          sfx.noiseGain = null;
          try {
            gg.gain.cancelScheduledValues(ctx.currentTime);
            gg.gain.setValueAtTime(gg.gain.value, ctx.currentTime);
            gg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
          } catch (e) {}
          setTimeout(function () {
            try {
              nn.stop();
            } catch (e) {}
          }, 300);
        }
      } catch (e) {}
    },
    chime: function (tier) {
      if (!sfx.live()) return;
      var ctx = sfx.ctx;
      var notes = tier === 'legend' ? [523, 659, 784, 1046] : tier === 'epic' ? [523, 659, 880] : [523, 784];
      try {
        for (var i = 0; i < notes.length; i++) {
          (function (f, idx) {
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            o.type = 'sine';
            o.frequency.value = f;
            var at = ctx.currentTime + idx * 0.13;
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(0.11, at + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
            o.connect(g);
            g.connect(ctx.destination);
            o.start(at);
            o.stop(at + 0.6);
          })(notes[i], i);
        }
      } catch (e) {}
    },
  };

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  // ---------------- 行程 ----------------

  function tripRemainMs() {
    if (!store.trip) return 0;
    return Math.max(0, store.trip.returnAt - Date.now());
  }

  function tripTotalMs() {
    if (!store.trip) return 0;
    return Math.max(1, store.trip.returnAt - store.trip.departAt);
  }

  function tripProgress() {
    if (!store.trip) return 0;
    var used = Date.now() - store.trip.departAt;
    return Math.max(0, Math.min(1, used / tripTotalMs()));
  }

  function isAway() {
    return !!store.trip && tripRemainMs() > 0;
  }

  function availableTiles() {
    var left = Math.max(0, (Number(state.todayKeys) || 0) - (Number(store.usedKeys) || 0));
    return { tiles: Math.floor(left / KEYS_PER_TILE), left: left };
  }

  function pickRare(useBento) {
    var bonus = Math.min(MAX_BOOST_PCT, (Number(store.stats.boostTiles) || 0) * 1);
    if (store.trip && store.trip.streak) bonus = Math.min(MAX_BOOST_PCT, bonus + 5);
    var w = {
      common: useBento ? 45 : 75,
      rare: useBento ? 33 : 20,
      epic: useBento ? 17 : 5,
      legend: useBento ? 5 : 0.001,
    };
    w.legend += bonus * 0.5;
    w.epic += bonus * 0.3;
    w.rare += bonus * 0.2;
    w.common = Math.max(6, w.common - bonus);
    var total = 0;
    var i;
    for (i = 0; i < RARITY_KEYS.length; i++) total += w[RARITY_KEYS[i]];
    var roll = Math.random() * total;
    for (i = 0; i < RARITY_KEYS.length; i++) {
      roll -= w[RARITY_KEYS[i]];
      if (roll <= 0) return RARITY_KEYS[i];
    }
    return 'common';
  }

  function goOut(useBento) {
    if (isAway()) return;
    var dest = DEST[Math.floor(Math.random() * DEST.length)];
    var minutes = DURATION_STEPS[Math.floor(Math.random() * DURATION_STEPS.length)];
    if (useBento && store.bento > 0) store.bento -= 1;
    store.trip = {
      dest: dest.id,
      departAt: Date.now(),
      returnAt: Date.now() + minutes * 60000,
      bento: !!useBento,
      boostTiles: 0,
      streak: false,
    };
    store.stats.trips = (Number(store.stats.trips) || 0) + 1;
    persist();
    render();
    updateDock(true);
    showToast(useBento ? t().bentoSent : t().goSent);
  }

  function revealArrival(card) {
    var box = $('arrive');
    if (!box) return;
    var dest = destById(card.d);
    var nameEl = $('arrive-city');
    var tierEl = $('arrive-tier');
    if (nameEl) nameEl.textContent = dest.zh;
    if (tierEl) tierEl.textContent = rarityLabel(card.r);
    box.className = 'arrive ' + rarityOf(card.r).cls;
    box.hidden = false;
    setTimeout(function () {
      box.hidden = true;
    }, 2200);
  }

  function settleTrip(silent, boosted) {
    if (!store.trip) return null;
    var dest = destById(store.trip.dest);
    var rare = pickRare(!!store.trip.bento);
    // 1.4.0：同一只同伴以前见过，重逢概率翻倍（上限 34%）
    var seen = Number(store.palCount && store.palCount[dest.pal]) || 0;
    var palChance = seen > 0 ? Math.min(0.34, (store.trip.bento ? 0.16 : 0.09) * 2) : store.trip.bento ? 0.16 : 0.09;
    var pal = Math.random() < palChance ? dest.pal : '';
    // 1.3.0 彩蛋：路上遇到的事、顺手捡的小物、出门时段
    var egg = pickEgg();
    var trinket = '';
    if (egg && egg.x) trinket = egg.x;
    else if (Math.random() < 0.55) trinket = pickTrinket();
    var slot = Math.random() < 0.1 ? 'rain' : slotNow();
    if (egg && egg.pal && store.pals.indexOf(egg.pal) < 0) store.pals.push(egg.pal);
    if (egg && egg.pal) store.palCount[egg.pal] = (Number(store.palCount[egg.pal]) || 0) + 1;
    // 1.4.0 节日 / 节气
    var fest = festivalToday();
    var card = {
      id: 'c' + Date.now() + Math.floor(Math.random() * 1000),
      d: dest.id,
      r: rare,
      t: Date.now(),
      g: dest.gift,
      p: pal,
      e: egg ? egg.k : '',
      x: trinket,
      w: slot,
      f: fest ? fest.n : '',
      fl: fest ? fest.l : '',
    };
    store.cards.push(card);
    if (store.cards.length > MAX_CARDS) store.cards = store.cards.slice(store.cards.length - MAX_CARDS);
    if (trinket) store.trinkets[trinket] = (Number(store.trinkets[trinket]) || 0) + 1;
    var c = cityOf(dest.id);
    c.count = (Number(c.count) || 0) + 1;
    c.last = card.t;
    c.rar[rare] = (Number(c.rar[rare]) || 0) + 1;
    if (!c.best || RARITY_KEYS.indexOf(rare) > RARITY_KEYS.indexOf(c.best)) c.best = rare;
    store.bag[dest.gift] = (Number(store.bag[dest.gift]) || 0) + 1;
    if (pal && store.pals.indexOf(pal) < 0) store.pals.push(pal);
    if (pal) store.palCount[pal] = (Number(store.palCount[pal]) || 0) + 1;
    // 熟客：这一城从第 3 张起定格，旧卡片不再变
    card.reg = c.count >= 3 ? 1 : 0;
    store.trip = null;
    persist();
    render();
    updateDock(true);
    sfx.whoosh(false);
    sfx.chime(rare);
    if (!silent) {
      var palUp = pal && Number(store.palCount[pal]) === 3;
      var said = bridge.say({
        title: palUp ? (state.lang === 'zh' ? pal + ' 成了老朋友' : 'Old pal: ' + pal) : t().bubbleTitle,
        sub: palUp
          ? (state.lang === 'zh'
              ? fmt(t().palUpSub, { city: dest.zh, n: c.count })
              : 'Third trip together · card no.' + c.count + ' from ' + dest.en)
          : fmt(t().bubbleSub, { city: dest.zh, tier: rarityLabel(rare), n: c.count }),
        icon: palUp ? '🤝' : '✉️',
        actionLabel: t().bubbleAction,
        accent: palUp ? 'rose' : rare === 'legend' ? 'violet' : rare === 'epic' ? 'amber' : 'lime',
        ttlMs: 14000,
      });
      if (!said) petRemind(dest.zh + ' ' + t().gotCard);
      if (palUp) showToast(fmt(t().palUp, { name: pal }));
      else if (boosted) showToast(t().boostDone);
      revealArrival(card);
    }
    return card;
  }

  function doBoost() {
    if (!isAway()) return false;
    var avail = availableTiles();
    var b = $('btn-boost');
    if (avail.tiles < 1) {
      if (b) {
        b.className = 'btn btn-boost shake';
        setTimeout(function () {
          if (b) b.className = 'btn btn-boost';
        }, 420);
      }
      showToast(t().boostShort);
      return false;
    }
    store.usedKeys = (Number(store.usedKeys) || 0) + KEYS_PER_TILE;
    store.stats.boostTiles = (Number(store.stats.boostTiles) || 0) + 1;
    store.trip.boostTiles = (Number(store.trip.boostTiles) || 0) + 1;
    store.trip.returnAt -= TILE_MINUTES * 60000;
    sfx.tick();
    var body = document.body;
    if (body) {
      body.classList.add('boosting');
      setTimeout(function () {
        body.classList.remove('boosting');
      }, 620);
    }
    if (store.trip.returnAt <= Date.now()) {
      store.trip.returnAt = Date.now();
      settleTrip(false, true);
    } else {
      render();
      updateDock(true);
    }
    persist();
    return true;
  }

  // ---------------- 明信片绘制 ----------------

  var CW = 600;
  var CH = 800;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSkyline(ctx, dest, seed, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, dest.sky[0]);
    g.addColorStop(1, dest.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    ctx.globalAlpha = 0.9;
    ctx.fillStyle = 'rgba(255, 250, 235, 0.92)';
    ctx.beginPath();
    ctx.arc(x + w * 0.76, y + h * 0.2, h * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.72);
    for (var px = x; px <= x + w; px += w / 10) {
      ctx.lineTo(px, y + h * 0.66 + Math.sin((px + (seed % 90)) / 46) * h * 0.05);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    var baseY = y + h * 0.78;
    ctx.fillStyle = 'rgba(52, 44, 36, 0.42)';
    var step = w / 9;
    for (var i = 0; i < 8; i++) {
      var bh = h * (0.08 + pseudo(seed, i) * 0.2);
      ctx.fillRect(x + i * step + step * 0.16, baseY - bh, step * 0.62, bh);
    }
    ctx.fillStyle = 'rgba(38, 32, 26, 0.55)';
    ctx.fillRect(x, baseY, w, y + h - baseY);

    drawLandmark(ctx, dest.shape, x + w / 2, baseY, h, seed);
    ctx.restore();
  }

  function drawLandmark(ctx, shape, cx, by, h, seed) {
    ctx.save();
    ctx.fillStyle = 'rgba(38, 32, 26, 0.86)';
    var u = h / 100;
    if (shape === 'palace') {
      for (var i = 0; i < 3; i++) {
        var pw = (74 - i * 18) * u;
        var py = by - (14 + i * 16) * u;
        ctx.beginPath();
        ctx.moveTo(cx - pw / 2, py);
        ctx.lineTo(cx + pw / 2, py);
        ctx.lineTo(cx + pw / 2 - 7 * u, py - 11 * u);
        ctx.lineTo(cx - pw / 2 + 7 * u, py - 11 * u);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(cx - pw / 2 + 9 * u, py, pw - 18 * u, 12 * u);
      }
      ctx.fillRect(cx - 44 * u, by - 12 * u, 88 * u, 12 * u);
    } else if (shape === 'tower') {
      for (var j = 0; j < 3; j++) {
        var tw = (44 - j * 8) * u;
        var ty = by - (10 + j * 20) * u;
        ctx.fillRect(cx - tw / 2, ty - 16 * u, tw, 16 * u);
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2 - 4 * u, ty - 16 * u);
        ctx.lineTo(cx + tw / 2 + 4 * u, ty - 16 * u);
        ctx.lineTo(cx, ty - 27 * u);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(cx - 30 * u, by - 10 * u, 60 * u, 10 * u);
    } else if (shape === 'wall') {
      ctx.fillRect(cx - 62 * u, by - 30 * u, 124 * u, 30 * u);
      for (var k = 0; k < 6; k++) ctx.fillRect(cx - 62 * u + k * 21 * u, by - 39 * u, 11 * u, 9 * u);
      ctx.fillRect(cx - 14 * u, by - 60 * u, 28 * u, 30 * u);
      ctx.beginPath();
      ctx.moveTo(cx - 21 * u, by - 60 * u);
      ctx.lineTo(cx + 21 * u, by - 60 * u);
      ctx.lineTo(cx, by - 72 * u);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'bridge') {
      ctx.fillRect(cx - 78 * u, by - 11 * u, 156 * u, 6 * u);
      ctx.fillRect(cx - 44 * u, by - 46 * u, 5 * u, 35 * u);
      ctx.fillRect(cx + 39 * u, by - 46 * u, 5 * u, 35 * u);
      ctx.lineWidth = 3 * u;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(cx - 78 * u, by - 11 * u);
      ctx.quadraticCurveTo(cx - 41 * u, by - 4 * u, cx - 41 * u, by - 46 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 41 * u, by - 46 * u);
      ctx.quadraticCurveTo(cx, by - 2 * u, cx + 41 * u, by - 46 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 41 * u, by - 46 * u);
      ctx.quadraticCurveTo(cx + 76 * u, by - 4 * u, cx + 78 * u, by - 11 * u);
      ctx.stroke();
    } else if (shape === 'snow') {
      ctx.beginPath();
      ctx.moveTo(cx - 82 * u, by);
      ctx.lineTo(cx - 26 * u, by - 74 * u);
      ctx.lineTo(cx + 28 * u, by);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 4 * u, by);
      ctx.lineTo(cx + 48 * u, by - 86 * u);
      ctx.lineTo(cx + 96 * u, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.moveTo(cx + 30 * u, by - 56 * u);
      ctx.lineTo(cx + 48 * u, by - 86 * u);
      ctx.lineTo(cx + 66 * u, by - 56 * u);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'sea') {
      ctx.fillRect(cx - 96 * u, by - 4 * u, 192 * u, 4 * u);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (var s = 0; s < 4; s++) ctx.fillRect(cx - (60 + s * 16) * u, by + 6 * u + s * 7 * u, (120 + s * 30) * u, 2 * u);
      ctx.fillStyle = 'rgba(38, 32, 26, 0.86)';
      ctx.fillRect(cx - 46 * u, by - 30 * u, 5 * u, 26 * u);
      ctx.fillRect(cx + 41 * u, by - 30 * u, 5 * u, 26 * u);
    } else if (shape === 'plateau') {
      for (var p = 0; p < 3; p++) {
        var pwd = (86 - p * 24) * u;
        ctx.fillRect(cx - pwd / 2, by - (14 + p * 14) * u, pwd, 14 * u);
      }
      ctx.beginPath();
      ctx.moveTo(cx - 24 * u, by - 56 * u);
      ctx.lineTo(cx, by - 68 * u);
      ctx.lineTo(cx + 24 * u, by - 56 * u);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'water') {
      ctx.fillRect(cx - 96 * u, by - 3 * u, 192 * u, 3 * u);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (var w2 = 0; w2 < 4; w2++) ctx.fillRect(cx - (50 + w2 * 12) * u, by + 7 * u + w2 * 7 * u, (100 - w2 * 14) * u, 2 * u);
      ctx.fillStyle = 'rgba(38, 32, 26, 0.86)';
      ctx.beginPath();
      ctx.moveTo(cx - 40 * u, by - 14 * u);
      ctx.lineTo(cx + 14 * u, by - 14 * u);
      ctx.lineTo(cx + 14 * u, by - 34 * u);
      ctx.closePath();
      ctx.fill();
    } else {
      var hs = [0.5, 0.34, 0.66, 0.42, 0.56];
      for (var b = 0; b < hs.length; b++) {
        var bw = 24 * u;
        ctx.fillRect(cx - 62 * u + b * 26 * u, by - hs[b] * 60 * u, bw, hs[b] * 60 * u);
      }
      ctx.fillRect(cx - 1.5 * u, by - 78 * u, 3 * u, 20 * u);
    }
    ctx.restore();
  }

  function drawCatFallback(ctx, cx, feetY, size) {
    var s = size / 100;
    ctx.save();
    ctx.translate(cx, feetY);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#d8ac7d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(29, -12);
    ctx.quadraticCurveTo(58, -16, 47, -50);
    ctx.stroke();
    ctx.fillStyle = '#e9c39a';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.bezierCurveTo(-36, -44, -24, -64, 0, -64);
    ctx.bezierCurveTo(24, -64, 36, -44, 30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-26, -88);
    ctx.lineTo(-15, -112);
    ctx.lineTo(-3, -92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -88);
    ctx.lineTo(15, -112);
    ctx.lineTo(3, -92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -74, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3b9aa';
    ctx.beginPath();
    ctx.moveTo(-22, -91);
    ctx.lineTo(-15, -104);
    ctx.lineTo(-8, -92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -91);
    ctx.lineTo(15, -104);
    ctx.lineTo(8, -92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2f26';
    ctx.beginPath();
    ctx.arc(-10, -78, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -78, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d98b7d';
    ctx.beginPath();
    ctx.moveTo(-2.6, -68);
    ctx.lineTo(2.6, -68);
    ctx.lineTo(0, -65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a077';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -65);
    ctx.lineTo(0, -62);
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(-5, -59, -8, -62);
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(5, -59, 8, -62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 96, 60, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -69);
    ctx.lineTo(-27, -72);
    ctx.moveTo(-13, -65);
    ctx.lineTo(-26, -64);
    ctx.moveTo(13, -69);
    ctx.lineTo(27, -72);
    ctx.moveTo(13, -65);
    ctx.lineTo(26, -64);
    ctx.stroke();
    ctx.restore();
  }

  function drawBorder(ctx, rarity) {
    var r = rarityOf(rarity);
    ctx.save();
    roundRect(ctx, 12, 12, CW - 24, CH - 24, 26);
    if (rarity === 'legend') {
      var g = ctx.createLinearGradient(12, 12, CW - 12, CH - 12);
      g.addColorStop(0, '#e8798b');
      g.addColorStop(0.35, '#a97cd6');
      g.addColorStop(0.7, '#62c6c0');
      g.addColorStop(1, '#e0b64a');
      ctx.strokeStyle = g;
      ctx.lineWidth = 18;
      ctx.stroke();
      roundRect(ctx, 26, 26, CW - 52, CH - 52, 20);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (rarity === 'epic') {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 16;
      ctx.stroke();
      roundRect(ctx, 28, 28, CW - 56, CH - 56, 20);
      ctx.strokeStyle = 'rgba(255, 240, 205, 0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (rarity === 'rare') {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 12;
      ctx.stroke();
    } else {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCard(canvas, card, w, h) {
    if (!canvas || !card) return;
    var dest = destById(card.d);
    var scale = w / CW;
    canvas.width = Math.round(CW * scale);
    canvas.height = Math.round(CH * scale);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, CW, CH);

    ctx.fillStyle = '#fdfaf3';
    ctx.fillRect(0, 0, CW, CH);

    var seed = hashOf(card.id + card.d);

    // 拍立得相框（轻微倾斜）
    ctx.save();
    ctx.translate(300, 330);
    ctx.rotate(-0.018);
    ctx.fillStyle = 'rgba(120, 96, 60, 0.14)';
    ctx.fillRect(-220, -248, 444, 470);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-224, -256, 444, 470);
    drawSkyline(ctx, dest, seed, -206, -238, 412, 384);

    if (state.catImg) {
      var iw = state.catImg.naturalWidth || state.catImg.width || 0;
      var ih = state.catImg.naturalHeight || state.catImg.height || 0;
      if (iw > 0 && ih > 0) {
        var fit = Math.min(300 / iw, 300 / ih);
        var dw = iw * fit;
        var dh = ih * fit;
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#2a241d';
        ctx.beginPath();
        ctx.ellipse(0, 138, Math.min(120, dw * 0.42), 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.drawImage(state.catImg, -dw / 2, 146 - dh, dw, dh);
      }
    } else {
      drawCatFallback(ctx, 0, 144, 210);
    }

    ctx.fillStyle = 'rgba(60, 52, 40, 0.72)';
    ctx.textAlign = 'left';
    ctx.font = '400 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(dest.zh + ' · ' + dest.en, -206, 186);
    ctx.restore();

    // 城市名与日期
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3d3226';
    ctx.font = '600 46px "PingFang SC", "Microsoft YaHei", serif';
    ctx.fillText(dest.zh, 56, 592);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(120, 96, 60, 0.72)';
    ctx.font = '400 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(fmtDate(card.t), CW - 58, 566);

    // 见闻两行
    ctx.textAlign = 'left';
    ctx.font = '400 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(80, 68, 52, 0.92)';
    var lines = cardLines(card, dest);
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], 58, 628 + i * 28);

    // 元信息
    ctx.font = '400 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(120, 96, 60, 0.85)';
    var meta = (state.lang === 'zh' ? '特产 ' : 'Gift ') + (card.g || t().none);
    if (card.p) meta += (state.lang === 'zh' ? '  ·  同伴 ' : '  ·  with ') + card.p;
    meta += '  ·  ' + dest.dir + ' ' + dest.km + 'km';
    ctx.fillText(meta, 58, 706);

    // 重复收集标记
    var cc = peekCity(card.d);
    if (cc.count > 1) {
      ctx.font = '400 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      var tag = (state.lang === 'zh' ? '第 ' + cc.count + ' 张' : 'No. ' + cc.count) + ' · ' + dest.zh;
      var tw = ctx.measureText(tag).width + 28;
      ctx.fillStyle = '#fff5e5';
      roundRect(ctx, 56, 718, tw, 34, 17);
      ctx.fill();
      ctx.strokeStyle = '#dfb872';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#9a7420';
      ctx.fillText(tag, 70, 740);
    }

    // 稀有度邮戳
    var rc = rarityOf(card.r);
    ctx.save();
    ctx.translate(CW - 92, 118);
    ctx.rotate(-0.16);
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 248, 238, 0.92)';
    ctx.fill();
    ctx.strokeStyle = rc.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = rc.color;
    ctx.font = '600 19px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rarityLabel(card.r), 0, 6);
    ctx.font = '400 10px "PingFang SC", sans-serif';
    ctx.fillText('KCS', 0, 24);
    ctx.restore();

    drawBorder(ctx, card.r);
    ctx.restore();
  }

  function cardLines(card, dest) {
    var zh = state.lang === 'zh';
    var sight = dest.sights[hashOf(card.id) % dest.sights.length] || dest.sights[0];
    var slot = SLOTS[card.w] || SLOTS.morning;
    var head;
    if (zh) head = (card.f ? card.f + '，' : slot.zh) + '在' + sight + '待了很久。';
    else head = 'Spent a long while at ' + sight + '.';

    // 第二行：路上的事 > 节日 / 节气 > 熟客 > 城市专属句 > 稀有度尾巴
    var mid = '';
    var egg = eggOf(card.e);
    if (egg) mid = zh ? egg.zh : '';
    if (!mid && zh && card.fl) mid = card.fl;
    if (!mid && zh && CITY_REGULAR[dest.id]) {
      var isReg = card.reg != null ? !!card.reg : String(cityOf(dest.id).count || 0) >= 3;
      if (isReg) mid = CITY_REGULAR[dest.id];
    }
    if (!mid && zh && CITY_EGG[dest.id]) mid = CITY_EGG[dest.id];
    if (!mid) {
      if (card.r === 'legend') mid = zh ? '今天的光只有这一次。' : 'Only-today light.';
      else if (card.r === 'epic') mid = zh ? '天色刚好，被它赶上了。' : 'Caught the perfect light.';
      else if (card.r === 'rare') mid = zh ? '比想象中安静一些。' : 'Quieter than expected.';
      else mid = zh ? '走走停停，也没做什么正事。' : 'It just wandered, doing nothing in particular.';
    }

    // 第三行：带回来的东西
    var tail;
    if (zh) {
      tail = '带回了' + dest.gift;
      if (card.x) tail += '，还有' + card.x;
      tail += '。';
    } else {
      tail = 'Brought back ' + dest.gift;
      if (card.x) tail += ' and ' + card.x;
      tail += '.';
    }
    if (card.p) {
      tail = zh ? '路上认识了' + palLabel(card.p) + '，' + tail : 'Met a ' + card.p + ', ' + tail;
    }
    return [clipText(head, 30), clipText(mid, 26), clipText(tail, 30)];
  }

  // ---------------- 渲染 ----------------

  function renderStatus() {
    var away = isAway();
    var label = $('state-label');
    var clock = $('countdown');
    var clue = $('clue');
    var goBtn = $('btn-go');
    var bentoBtn = $('btn-go-bento');
    var boostBtn = $('btn-boost');
    var barWrap = $('bar-wrap');
    var energyWrap = $('energy-wrap');

    if (label) {
      label.textContent = away ? t().away : t().home;
      label.className = 'badge ' + (away ? 'is-away' : 'is-home');
    }

    if (away) {
      var dest = destById(store.trip.dest);
      if (clock) clock.textContent = fmtClock(tripRemainMs() / 1000);
      if (clue) clue.textContent = fmt(t().clue, { dir: dest.dir, km: dest.km });
      if (goBtn) goBtn.hidden = true;
      if (bentoBtn) bentoBtn.hidden = true;
      if (boostBtn) boostBtn.hidden = false;
      if (barWrap) barWrap.hidden = false;
      if (energyWrap) energyWrap.hidden = false;
      renderProgress();
      renderEnergy();
    } else {
      if (clock) clock.textContent = obtainedCount() + '/' + DEST.length;
      if (clue) clue.textContent = t().statPlaces;
      if (goBtn) {
        goBtn.hidden = false;
        goBtn.textContent = t().go;
      }
      if (bentoBtn) {
        bentoBtn.hidden = store.bento <= 0;
        bentoBtn.textContent = t().goBento + '（' + store.bento + '）';
      }
      if (boostBtn) boostBtn.hidden = true;
      if (barWrap) barWrap.hidden = true;
      if (energyWrap) energyWrap.hidden = true;
    }
  }

  function renderProgress() {
    if (!store.trip) return;
    var p = tripProgress();
    var fill = $('bar-fill');
    var paw = $('paw');
    var pct = $('pct');
    var remain = $('remain');
    if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
    if (paw) paw.style.left = 'calc(' + (p * 100).toFixed(1) + '% - 11px)';
    if (pct) pct.textContent = Math.round(p * 100) + '%';
    if (remain) remain.textContent = fmtMin(tripRemainMs() / 60000);
  }

  function renderEnergy() {
    var box = $('seg');
    var note = $('energy-note');
    var hint = $('energy-hint');
    if (!box) return;
    var avail = availableTiles();
    var needMin = tripRemainMs() / 60000;
    var needTiles = Math.max(1, Math.ceil(needMin / TILE_MINUTES));
    var lit = Math.min(MAX_TILES, Math.min(avail.tiles, needTiles));
    // 固定 10 格：只在数量不符时重建，避免每秒重排
    if (box.childElementCount !== MAX_TILES) {
      box.textContent = '';
      for (var k = 0; k < MAX_TILES; k++) box.appendChild(document.createElement('i'));
    }
    for (var i = 0; i < box.children.length; i++) {
      box.children[i].className = i < lit ? 'on' : '';
    }
    if (note) {
      note.textContent = lit > 0 ? fmt(t().energyCan, { n: lit, m: lit * TILE_MINUTES }) : t().energyNone;
      note.className = 'energy-note' + (lit > 0 ? ' is-ready' : '');
    }
    if (hint) {
      hint.textContent = fmt(t().energyHint, {
        keys: Number(state.todayKeys) || 0,
        used: Number(store.usedKeys) || 0,
      });
    }
  }

  function renderTabs() {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].className = 'tab' + (tabs[i].getAttribute('data-tab') === state.tab ? ' on' : '');
    }
    var inbox = $('panel-inbox');
    var album = $('panel-album');
    var bag = $('panel-bag');
    if (inbox) inbox.hidden = state.tab !== 'inbox';
    if (album) album.hidden = state.tab !== 'album';
    if (bag) bag.hidden = state.tab !== 'bag';
    setText('tab-inbox-lbl', t().tabInbox);
    setText('tab-album-lbl', t().tabAlbum);
    setText('tab-bag-lbl', t().tabBag);
    setText('tab-inbox', String(store.cards.length));
    setText('tab-album', obtainedCount() + '/' + DEST.length);
    setText('tab-bag', String(Object.keys(store.bag).length));
  }

  function renderInbox() {
    var wrap = $('inbox-body');
    if (!wrap) return;
    wrap.textContent = '';
    setText('inbox-sub', t().inboxSub);
    if (!store.cards.length) {
      var g = document.createElement('div');
      g.className = 'empty-guide';
      var box = document.createElement('div');
      box.className = 'empty-box';
      box.textContent = '✉';
      g.appendChild(box);
      var p = document.createElement('p');
      p.textContent = t().guideTitle;
      g.appendChild(p);
      var steps = [
        [t().guide1k, t().guide1v],
        [t().guide2k, t().guide2v],
        [t().guide3k, t().guide3v],
      ];
      var list = document.createElement('div');
      list.className = 'guide';
      for (var s = 0; s < steps.length; s++) {
        var row = document.createElement('div');
        row.className = 'guide-row';
        var num = document.createElement('b');
        num.textContent = String(s + 1);
        var txt = document.createElement('span');
        var em = document.createElement('em');
        em.textContent = steps[s][0] + '：';
        txt.appendChild(em);
        txt.appendChild(document.createTextNode(steps[s][1]));
        row.appendChild(num);
        row.appendChild(txt);
        list.appendChild(row);
      }
      g.appendChild(list);
      var cta = document.createElement('button');
      cta.className = 'cta';
      cta.textContent = t().guideGo;
      cta.addEventListener('click', function () {
        goOut(false);
      });
      g.appendChild(cta);
      wrap.appendChild(g);
      return;
    }
    var mail = document.createElement('div');
    mail.className = 'mail';
    var items = store.cards.slice(-12).reverse();
    for (var i = 0; i < items.length; i++) {
      (function (card) {
        var dest = destById(card.d);
        var row = document.createElement('div');
        row.className = 'mail-item ' + rarityOf(card.r).cls;
        var cv = document.createElement('canvas');
        cv.width = 78;
        cv.height = 104;
        row.appendChild(cv);
        var meta = document.createElement('div');
        meta.className = 'mail-meta';
        var city = document.createElement('div');
        city.className = 'mail-city';
        city.textContent = dest.zh + ' · ' + rarityLabel(card.r);
        var line = document.createElement('div');
        line.className = 'mail-line';
        line.textContent = cardLines(card, dest).join(' ');
        var date = document.createElement('div');
        date.className = 'mail-date';
        date.textContent = fmtDate(card.t) + ' · ' + card.g;
        meta.appendChild(city);
        meta.appendChild(line);
        meta.appendChild(date);
        row.appendChild(meta);
        if (i === 0 && Date.now() - card.t < 1000 * 60 * 60 * 6) {
          var tag = document.createElement('span');
          tag.className = 'mail-new';
          tag.textContent = 'NEW';
          row.appendChild(tag);
        }
        row.addEventListener('click', function () {
          openDetail(card);
        });
        mail.appendChild(row);
        drawCard(cv, card, 78, 104);
      })(items[i]);
    }
    wrap.appendChild(mail);
  }

  function fullHouseCount() {
    var n = 0;
    Object.keys(store.city).forEach(function (k) {
      var c = store.city[k] || {};
      var got = 0;
      for (var i = 0; i < RARITY_KEYS.length; i++) if (c.rar && c.rar[RARITY_KEYS[i]]) got++;
      if (got >= 4) n++;
    });
    return n;
  }

  function renderAlbum() {
    var wrap = $('album-body');
    if (!wrap) return;
    wrap.textContent = '';
    setText(
      'album-sub',
      fmt(t().albumSub, { a: obtainedCount(), b: DEST.length, c: fullHouseCount() })
    );
    var grid = document.createElement('div');
    grid.className = 'album';
    // 1.2.0：已收集优先，同档按张数多的排前
    var order = DEST.slice().sort(function (x, y) {
      var cx = peekCity(x.id).count || 0;
      var cy = peekCity(y.id).count || 0;
      if ((cx > 0) !== (cy > 0)) return cx > 0 ? -1 : 1;
      if (cx !== cy) return cy - cx;
      return DEST.indexOf(x) - DEST.indexOf(y);
    });
    for (var i = 0; i < order.length; i++) {
      (function (dest) {
        var c = peekCity(dest.id);
        var cell = document.createElement('div');
        cell.className = 'album-cell';
        if (c.count > 0) {
          var card = bestCardOf(dest.id);
          cell.className += ' ' + rarityOf(card.r).cls;
          var cv = document.createElement('canvas');
          cv.width = 78;
          cv.height = 104;
          cell.appendChild(cv);
          drawCard(cv, card, 78, 104);
          var badge = document.createElement('i');
          badge.className = 'album-count';
          badge.textContent = '×' + c.count;
          cell.appendChild(badge);
        } else {
          var ph = document.createElement('div');
          ph.className = 'locked';
          ph.textContent = '?';
          cell.title = t().locked;
          cell.appendChild(ph);
        }
        var name = document.createElement('div');
        name.className = 'album-name' + (c.count > 0 ? '' : ' is-locked');
        name.textContent = dest.zh;
        cell.appendChild(name);
        cell.addEventListener('click', function () {
          openCity(dest);
        });
        grid.appendChild(cell);
      })(order[i]);
    }
    wrap.appendChild(grid);
  }

  function openCity(dest) {
    state.cityView = dest;
    var box = $('city');
    if (!box) return;
    box.hidden = false;
    var c = peekCity(dest.id);
    var nameEl = $('city-name');
    if (nameEl) nameEl.textContent = c.count > 0 ? dest.zh : t().unknown;
    var subEl = $('city-sub');
    if (subEl) subEl.textContent = c.count > 0 ? dest.zh + ' · ' + dest.en : t().locked;
    var countEl = $('city-count');
    if (countEl) countEl.textContent = fmt(t().cityCount, { n: c.count || 0 });
    var fullEl = $('city-full');
    if (fullEl) {
      var got = 0;
      for (var i = 0; i < RARITY_KEYS.length; i++) if (c.rar[RARITY_KEYS[i]]) got++;
      fullEl.textContent = got >= 4 ? t().fullDone : fmt(t().fullHall, { a: got });
      fullEl.className = 'city-full' + (got >= 4 ? ' is-done' : '');
    }

    var slots = $('city-slots');
    if (slots) {
      slots.textContent = '';
      for (var j = 0; j < RARITY_KEYS.length; j++) {
        (function (key) {
          var n = Number(c.rar[key]) || 0;
          var el = document.createElement('div');
          el.className = 'slot ' + rarityOf(key).cls + (n > 0 ? ' got' : ' empty');
          var inner = document.createElement('div');
          inner.className = 'inner';
          inner.textContent = n > 0 ? '✓' : '?';
          var lbl = document.createElement('span');
          lbl.textContent = rarityLabel(key) + (n > 0 ? ' ×' + n : '');
          el.appendChild(inner);
          el.appendChild(lbl);
          slots.appendChild(el);
        })(RARITY_KEYS[j]);
      }
    }

    var list = $('city-entries');
    if (list) {
      list.textContent = '';
      var items = entriesOf(dest);
      var unlocked = unlockedEntries(dest);
      for (var k = 0; k < items.length; k++) {
        var row = document.createElement('div');
        row.className = 'entry' + (k >= unlocked ? ' is-locked' : '');
        var key = document.createElement('span');
        key.className = 'k';
        key.textContent = t()['entry' + items[k].k.charAt(0).toUpperCase() + items[k].k.slice(1)];
        var val = document.createElement('span');
        val.className = 'v';
        val.textContent = k < unlocked ? items[k].v : t().lockedEntry;
        row.appendChild(key);
        row.appendChild(val);
        list.appendChild(row);
      }
    }

    var cardsBtn = $('btn-city-cards');
    if (cardsBtn) {
      cardsBtn.textContent = t().cardsThis + '（' + (c.count || 0) + '）';
      cardsBtn.disabled = !(c.count > 0);
      cardsBtn.onclick = function () {
        var card = bestCardOf(dest.id);
        if (card) openDetail(card);
      };
    }
  }

  function closeCity() {
    var box = $('city');
    if (box) box.hidden = true;
    state.cityView = null;
  }

  function renderBag() {
    var wrap = $('bag-body');
    if (!wrap) return;
    wrap.textContent = '';
    setText('bag-sub', t().bagSub);

    function block(titleText, extraText) {
      var b = document.createElement('div');
      b.className = 'bag-block';
      var h = document.createElement('div');
      h.className = 'bag-title';
      var bb = document.createElement('b');
      bb.textContent = titleText;
      h.appendChild(bb);
      if (extraText) {
        var sp = document.createElement('span');
        sp.textContent = extraText;
        h.appendChild(sp);
      }
      b.appendChild(h);
      return b;
    }

    // 这一册
    var book = block(t().blockBook);
    var sg = document.createElement('div');
    sg.className = 'stat-grid';
    var data = [
      [String(store.stats.trips || 0), t().statTrips],
      [String(store.cards.length), t().statCards],
      [obtainedCount() + '/' + DEST.length, t().statPlaces],
    ];
    for (var i = 0; i < data.length; i++) {
      var cell = document.createElement('div');
      cell.className = 'stat-cell';
      var b = document.createElement('b');
      b.textContent = data[i][0];
      var sp2 = document.createElement('span');
      sp2.textContent = data[i][1];
      cell.appendChild(b);
      cell.appendChild(sp2);
      sg.appendChild(cell);
    }
    book.appendChild(sg);
    wrap.appendChild(book);

    // 收藏进度：四档合计 + 31 城进度
    var rar = block(t().blockRar, fmt(t().fullHouses, { n: fullHouseCount() }));
    var totals = {};
    var j;
    for (j = 0; j < RARITY_KEYS.length; j++) totals[RARITY_KEYS[j]] = 0;
    Object.keys(store.city).forEach(function (k) {
      var c = store.city[k] || {};
      if (!c.rar) return;
      RARITY_KEYS.forEach(function (key) {
        totals[key] += Number(c.rar[key]) || 0;
      });
    });
    var row = document.createElement('div');
    row.className = 'rar-row';
    for (j = 0; j < RARITY_KEYS.length; j++) {
      var key = RARITY_KEYS[j];
      var rc = document.createElement('div');
      rc.className = 'rar-cell ' + rarityOf(key).cls + (totals[key] > 0 ? '' : ' is-zero');
      var num = document.createElement('b');
      num.textContent = String(totals[key]);
      var lb = document.createElement('span');
      lb.textContent = rarityLabel(key);
      rc.appendChild(num);
      rc.appendChild(lb);
      row.appendChild(rc);
    }
    rar.appendChild(row);

    var pct = Math.round((obtainedCount() / DEST.length) * 100);
    var cl = document.createElement('div');
    cl.className = 'citybar-label';
    var clL = document.createElement('span');
    clL.textContent = fmt(t().citiesDone, { a: obtainedCount(), b: DEST.length });
    var clR = document.createElement('span');
    clR.textContent = pct + '%';
    cl.appendChild(clL);
    cl.appendChild(clR);
    rar.appendChild(cl);
    var cb = document.createElement('div');
    cb.className = 'citybar';
    var cbi = document.createElement('i');
    cbi.style.width = pct + '%';
    cb.appendChild(cbi);
    rar.appendChild(cb);
    wrap.appendChild(rar);

    // 特产
    var gifts = Object.keys(store.bag);
    var gblock = block(t().bagGift, String(gifts.length));
    if (!gifts.length) {
      var ge = document.createElement('div');
      ge.className = 'empty';
      ge.textContent = t().emptyBag;
      gblock.appendChild(ge);
    } else {
      var gg = document.createElement('div');
      gg.className = 'bag-grid';
      gifts.sort(function (a, b2) {
        return (store.bag[b2] || 0) - (store.bag[a] || 0);
      });
      for (var k = 0; k < gifts.length; k++) {
        var item = document.createElement('span');
        item.className = 'bag-item';
        item.textContent = gifts[k];
        var bb2 = document.createElement('b');
        bb2.textContent = '×' + store.bag[gifts[k]];
        item.appendChild(bb2);
        gg.appendChild(item);
      }
      gblock.appendChild(gg);
    }
    wrap.appendChild(gblock);

    // 朋友
    var pblock = block(t().bagPal, String(store.pals.length));
    if (!store.pals.length) {
      var pe = document.createElement('div');
      pe.className = 'empty';
      pe.textContent = t().emptyBag;
      pblock.appendChild(pe);
    } else {
      var pg = document.createElement('div');
      pg.className = 'bag-grid';
      for (var m = 0; m < store.pals.length; m++) {
        var pi = document.createElement('span');
        var pc = Number(store.palCount[store.pals[m]]) || 0;
        pi.className = 'bag-item' + (pc >= 3 ? ' is-pal-old' : '');
        pi.textContent = palLabel(store.pals[m]) + (pc ? ' ×' + pc : '');
        pg.appendChild(pi);
      }
      pblock.appendChild(pg);
    }
    wrap.appendChild(pblock);

    // 路上捡的小东西
    var trs = Object.keys(store.trinkets);
    var tblock2 = block(t().blockTrinket, String(trs.length));
    if (!trs.length) {
      var te2 = document.createElement('div');
      te2.className = 'empty';
      te2.textContent = t().emptyBag;
      tblock2.appendChild(te2);
    } else {
      var tg = document.createElement('div');
      tg.className = 'bag-grid';
      trs.sort(function (a, b3) {
        return (store.trinkets[b3] || 0) - (store.trinkets[a] || 0);
      });
      for (var q = 0; q < trs.length; q++) {
        var ti = document.createElement('span');
        ti.className = 'bag-item trinket';
        ti.textContent = trs[q];
        var tb2 = document.createElement('b');
        tb2.textContent = '×' + store.trinkets[trs[q]];
        ti.appendChild(tb2);
        tg.appendChild(ti);
      }
      tblock2.appendChild(tg);
    }
    wrap.appendChild(tblock2);

    // 最近的足迹
    var tblock = block(t().blockTrail);
    var recent = store.cards.slice(-4).reverse();
    if (!recent.length) {
      var te = document.createElement('div');
      te.className = 'empty';
      te.textContent = t().trailEmpty;
      tblock.appendChild(te);
    } else {
      var trail = document.createElement('div');
      trail.className = 'trail';
      for (var n = 0; n < recent.length; n++) {
        var card = recent[n];
        var trow = document.createElement('div');
        trow.className = 'trail-row';
        var dot = document.createElement('i');
        dot.className = 'trail-dot';
        var nameTxt = document.createElement('b');
        nameTxt.textContent = destById(card.d).zh;
        var tierTxt = document.createElement('span');
        tierTxt.textContent = rarityLabel(card.r);
        var dateTxt = document.createElement('span');
        dateTxt.className = 'trail-date';
        dateTxt.textContent = fmtDate(card.t);
        trow.appendChild(dot);
        trow.appendChild(nameTxt);
        trow.appendChild(tierTxt);
        trow.appendChild(dateTxt);
        trail.appendChild(trow);
      }
      tblock.appendChild(trail);
    }
    wrap.appendChild(tblock);
  }

  function render() {
    applyTheme();
    renderStatus();
    renderTabs();
    renderInbox();
    renderAlbum();
    renderBag();
    setText('foot-note', t().note);
    setText('energy-rule', t().energyRule);
    setText('lg-common', rarityLabel('common'));
    setText('lg-rare', rarityLabel('rare'));
    setText('lg-epic', rarityLabel('epic'));
    setText('lg-legend', rarityLabel('legend'));
    var titleEl = $('title');
    if (titleEl) titleEl.textContent = state.catName ? (state.lang === 'zh' ? state.catName + ' 的旅行记' : state.catName + "'s Travel Notes") : t().title;
    var subEl = $('sub');
    if (subEl) subEl.textContent = t().sub;
    var btnPng = $('btn-png');
    if (btnPng) btnPng.textContent = t().exportNewest;
    var boostLbl = $('boost-label');
    if (boostLbl) boostLbl.textContent = t().boost;
    syncBridgeUI();
  }

  function openDetail(card) {
    if (!card) return;
    state.detail = card;
    var dest = destById(card.d);
    var box = $('detail');
    if (!box) return;
    box.hidden = false;
    var name = $('detail-name');
    if (name) name.textContent = dest.zh + ' · ' + dest.en;
    var tier = $('detail-tier');
    if (tier) {
      tier.textContent = rarityLabel(card.r);
      tier.style.color = rarityOf(card.r).color;
    }
    var note = $('detail-note');
    if (note) note.textContent = cardLines(card, dest).join(' ');
    var d1 = $('detail-date');
    if (d1) d1.textContent = fmtDate(card.t);
    var d2 = $('detail-gift');
    if (d2) d2.textContent = card.g || t().none;
    var d3 = $('detail-pal');
    if (d3) {
      if (card.p) {
        var seenN = Number(store.palCount && store.palCount[card.p]) || 0;
        d3.textContent = palLabel(card.p) + (seenN ? ' · 同行 ' + seenN + ' 次' : '');
      } else d3.textContent = t().none;
    }
    var d4 = $('detail-dup');
    if (d4) {
      var cc = peekCity(card.d);
      d4.textContent = cc.count > 1 ? fmt(t().dup, { n: cc.count }) + ' · ' + dest.zh : '';
    }
    var lblDate = $('lbl-detail-date');
    if (lblDate) lblDate.textContent = t().dateLbl;
    var lblGift = $('lbl-detail-gift');
    if (lblGift) lblGift.textContent = t().giftLbl;
    var lblPal = $('lbl-detail-pal');
    if (lblPal) lblPal.textContent = t().palLbl;
    var dEgg = $('detail-egg');
    if (dEgg) {
      var eg = eggOf(card.e);
      var eggTxt = eg ? (state.lang === 'zh' ? eg.zh : eg.k) : '';
      if (!eggTxt && state.lang === 'zh' && card.fl) eggTxt = card.f + '：' + card.fl;
      if (!eggTxt && state.lang === 'zh') eggTxt = CITY_EGG[dest.id] || '';
      dEgg.textContent = eggTxt || t().none;
    }
    var dTrinket = $('detail-trinket');
    if (dTrinket) dTrinket.textContent = card.x || t().none;
    var lblEgg = $('lbl-detail-egg');
    if (lblEgg) lblEgg.textContent = t().eggLbl;
    var lblTrinket = $('lbl-detail-trinket');
    if (lblTrinket) lblTrinket.textContent = t().trinketLbl;
    var btnSave = $('btn-detail-png');
    if (btnSave) btnSave.textContent = t().saveThis;
    var btnCopy = $('btn-detail-copy');
    if (btnCopy) btnCopy.textContent = t().copyThis;
    drawCard($('detail-canvas'), card, 600, 800);
  }

  function closeDetail() {
    var box = $('detail');
    if (box) box.hidden = true;
    state.detail = null;
  }

  function exportCard(card) {
    if (!card) return;
    var api = window.KuroSkill;
    if (!api || !api.image) {
      showToast(t().fail);
      return;
    }
    var cv = document.createElement('canvas');
    drawCard(cv, card, 1200, 1600);
    var dest = destById(card.d);
    var name = 'kurocat-' + dest.id + '-' + fmtDate(card.t).replace(/\./g, '') + '.png';
    var url;
    try {
      url = cv.toDataURL('image/png');
    } catch (e) {
      showToast(t().fail);
      return;
    }
    try {
      api.image
        .savePng(url, name)
        .then(function () {
          showToast(t().saved);
        })
        .catch(function () {
          showToast(t().fail);
        });
    } catch (e) {
      showToast(t().fail);
    }
  }

  function copyCard(card) {
    var api = window.KuroSkill;
    if (!card || !api || !api.image || typeof api.image.copyPng !== 'function') return;
    var cv = document.createElement('canvas');
    drawCard(cv, card, 1200, 1600);
    try {
      api.image
        .copyPng(cv.toDataURL('image/png'))
        .then(function () {
          showToast(t().copied);
        })
        .catch(function () {});
    } catch (e) {}
  }

  // ---------------- 持久化 ----------------

  function persist() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage
        .set('travel', {
          v: 2,
          cards: store.cards,
          city: store.city,
          trip: store.trip,
          bento: store.bento,
          lastDay: store.lastDay,
          bag: store.bag,
          pals: store.pals,
          usedKeys: store.usedKeys,
          energyDay: store.energyDay,
          stats: store.stats,
          trinkets: store.trinkets,
          palCount: store.palCount,
          ui: { bubble: state.bridgeBubble, dock: state.bridgeDock, sfx: state.sfx, tab: state.tab, theme: state.theme },
        })
        .then(function () {})
        .catch(function () {});
    } catch (e) {}
  }

  function applyStored(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (Array.isArray(raw.cards)) {
      store.cards = raw.cards.filter(function (c) {
        return c && typeof c.d === 'string';
      });
    }
    if (raw.city && typeof raw.city === 'object' && Object.keys(raw.city).length) {
      Object.keys(raw.city).forEach(function (k) {
        var v = raw.city[k] || {};
        store.city[k] = { count: Number(v.count) || 0, best: v.best || '', rar: v.rar || {}, last: Number(v.last) || 0 };
      });
    } else {
      // v1 → v2 迁移：从卡片明细回填城市统计
      store.cards.forEach(function (c) {
        var cc = cityOf(c.d);
        cc.count += 1;
        cc.last = Math.max(cc.last || 0, Number(c.t) || 0);
        cc.rar[c.r] = (Number(cc.rar[c.r]) || 0) + 1;
        if (!cc.best || RARITY_KEYS.indexOf(c.r) > RARITY_KEYS.indexOf(cc.best)) cc.best = c.r;
      });
    }
    if (raw.trip && typeof raw.trip === 'object' && typeof raw.trip.dest === 'string') {
      store.trip = {
        dest: raw.trip.dest,
        departAt: Number(raw.trip.departAt) || Date.now(),
        returnAt: Number(raw.trip.returnAt) || Date.now(),
        bento: !!raw.trip.bento,
        boostTiles: Number(raw.trip.boostTiles) || 0,
        streak: !!raw.trip.streak,
      };
    }
    if (typeof raw.bento === 'number') store.bento = Math.min(BENTO_CAP, Math.max(0, Math.floor(raw.bento)));
    if (typeof raw.lastDay === 'string') store.lastDay = raw.lastDay;
    if (raw.bag && typeof raw.bag === 'object') store.bag = raw.bag;
    if (Array.isArray(raw.pals)) {
      store.pals = raw.pals.filter(function (p) {
        return typeof p === 'string';
      });
    }
    if (typeof raw.usedKeys === 'number') store.usedKeys = raw.usedKeys;
    if (typeof raw.energyDay === 'string') store.energyDay = raw.energyDay;
    if (raw.stats && typeof raw.stats === 'object') {
      store.stats.trips = Number(raw.stats.trips) || 0;
      store.stats.boostTiles = Number(raw.stats.boostTiles) || 0;
    }
    if (raw.trinkets && typeof raw.trinkets === 'object') {
      store.trinkets = {};
      Object.keys(raw.trinkets).forEach(function (k) {
        var v = Number(raw.trinkets[k]) || 0;
        if (v > 0) store.trinkets[k] = v;
      });
    }
    if (raw.palCount && typeof raw.palCount === 'object') {
      store.palCount = {};
      Object.keys(raw.palCount).forEach(function (k) {
        var v = Number(raw.palCount[k]) || 0;
        if (v > 0) store.palCount[k] = v;
      });
    } else {
      // 老存档没有同行次数：已有的朋友先按 1 次起算
      store.pals.forEach(function (p) {
        store.palCount[p] = 1;
      });
    }
    if (raw.ui && typeof raw.ui === 'object') {
      if (raw.ui.bubble === false) state.bridgeBubble = false;
      if (raw.ui.dock === false) state.bridgeDock = false;
      if (raw.ui.sfx === false) state.sfx = false;
      if (raw.ui.tab) state.tab = raw.ui.tab;
      if (raw.ui.theme === 'night' || raw.ui.theme === 'day') state.theme = raw.ui.theme;
    }
  }

  function rollDaily() {
    var today = todayIso();
    if (store.lastDay !== today) {
      store.lastDay = today;
      store.bento = Math.min(BENTO_CAP, (Number(store.bento) || 0) + 1);
    }
    if (store.energyDay !== today) {
      store.energyDay = today;
      store.usedKeys = 0;
    }
    persist();
  }

  function fmtClockHM(ts) {
    var dt = new Date(ts);
    var p = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    return p(dt.getHours()) + ':' + p(dt.getMinutes());
  }

  function updateDock(force) {
    if (isAway()) {
      var zh = state.lang === 'zh';
      var prog = tripProgress();
      var progBucket = Math.floor(prog * 20);
      if (!force && bridge.supportsCountdown && (!bridge.supportsProgress || progBucket === bridge.lastProgressBucket)) {
        return;
      }
      bridge.lastProgressBucket = progBucket;
      var opt = {
        value: fmtClock(tripRemainMs() / 1000),
        unit: zh ? '剩' : 'left',
        accent: 'lime',
        tooltip: zh ? '点击回到旅行记' : 'Click to reopen',
        progress: prog,
      };
      if (bridge.supportsCountdown && store.trip && store.trip.returnAt > Date.now()) {
        opt.countdownTo = store.trip.returnAt;
        if (state.bridgeBubble) {
          opt.onFinishBubble = {
            icon: '✉️',
            title: t().bubbleTitle,
            sub: zh ? '带回了一张新明信片，点开拆信吧' : 'Brought back a new postcard — click to open',
            actionLabel: t().bubbleAction,
            accent: 'lime',
            ttlMs: 14000,
          };
        }
        opt.onFinishNext = {
          value: zh ? '到家啦' : 'Back!',
          unit: zh ? '拆信' : 'open',
          accent: 'amber',
          tooltip: zh ? '猫猫回来啦 · 点击拆明信片' : 'Cat is back · Click to open postcard',
        };
      }
      bridge.slot(opt);
    } else {
      bridge.lastProgressBucket = -1;
      var todayFest = festivalToday();
      bridge.slot({
        value: String(obtainedCount()) + '/' + DEST.length,
        unit: state.lang === 'zh' ? '册' : 'cards',
        badge: todayFest
          ? todayFest.n
          : (state.lang === 'zh' ? '便当 ' : 'bento ') + store.bento,
        accent: todayFest ? 'amber' : 'violet',
        tooltip: todayFest
          ? (state.lang === 'zh' ? '今天是' + todayFest.n + '，出门会遇到特别的事' : 'Special day: ' + todayFest.n)
          : state.lang === 'zh'
            ? '去送它出门 · 便当 ' + store.bento
            : 'Send the cat out',
      });
    }
  }

  // ---------------- 长按加速 ----------------

  var press = { holdTimer: null, repeat: null, count: 0, active: false };

  function pressStart(ev) {
    if (!isAway()) return;
    if (ev && ev.preventDefault) ev.preventDefault();
    if (press.active) return;
    press.active = true;
    press.count = 0;
    var b = $('btn-boost');
    if (b) b.className = 'btn btn-boost holding';
    sfx.whoosh(true);
    press.holdTimer = setTimeout(function () {
      if (doBoost()) press.count++;
      press.repeat = setInterval(function () {
        if (!isAway()) {
          pressEnd();
          return;
        }
        if (doBoost()) press.count++;
        if (availableTiles().tiles < 1) pressEnd();
      }, 700);
    }, 350);
  }

  function pressEnd() {
    if (!press.active) return;
    press.active = false;
    if (press.holdTimer) clearTimeout(press.holdTimer);
    if (press.repeat) clearInterval(press.repeat);
    press.holdTimer = null;
    press.repeat = null;
    var b = $('btn-boost');
    if (b) b.className = 'btn btn-boost';
    sfx.whoosh(false);
    if (press.count >= 3 && store.trip && !store.trip.streak) {
      store.trip.streak = true;
      showToast(t().streak + ' · +5%');
      persist();
    }
    press.count = 0;
  }

  // ---------------- 事件 ----------------

  function syncBridgeUI() {
    var b = $('toggle-bubble');
    var k = $('toggle-dock');
    var s = $('toggle-sfx');
    if (b) {
      b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
      b.textContent = t().bubbleToggle;
    }
    if (k) {
      k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
      k.textContent = t().dockToggle;
    }
    if (s) {
      s.className = 'mini' + (state.sfx ? ' is-on' : '');
      s.textContent = t().sound;
    }
  }

  function bind() {
    var themeBtn = $('btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        state.theme = state.theme === 'night' ? 'day' : 'night';
        applyTheme();
        persist();
        sfx.tick();
      });
    }

    var goBtn = $('btn-go');
    if (goBtn) {
      goBtn.addEventListener('click', function () {
        goOut(false);
      });
    }
    var bentoBtn = $('btn-go-bento');
    if (bentoBtn) {
      bentoBtn.addEventListener('click', function () {
        goOut(true);
      });
    }

    var boostBtn = $('btn-boost');
    if (boostBtn) {
      boostBtn.addEventListener('pointerdown', pressStart);
      boostBtn.addEventListener('pointerup', pressEnd);
      boostBtn.addEventListener('pointercancel', pressEnd);
      boostBtn.addEventListener('pointerleave', pressEnd);
    }

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (ev) {
        state.tab = ev.currentTarget.getAttribute('data-tab') || 'inbox';
        render();
        persist();
      });
    }

    var btnPng = $('btn-png');
    if (btnPng) {
      btnPng.addEventListener('click', function () {
        var newest = store.cards[store.cards.length - 1];
        if (!newest) {
          showToast(t().emptyMail);
          return;
        }
        exportCard(newest);
      });
    }

    var dClose = $('detail-close');
    if (dClose) dClose.addEventListener('click', closeDetail);
    var dBox = $('detail');
    if (dBox) {
      dBox.addEventListener('click', function (ev) {
        if (ev.target === dBox) closeDetail();
      });
    }
    var dSave = $('btn-detail-png');
    if (dSave) {
      dSave.addEventListener('click', function () {
        exportCard(state.detail);
      });
    }
    var dCopy = $('btn-detail-copy');
    if (dCopy) {
      dCopy.addEventListener('click', function () {
        copyCard(state.detail);
      });
    }

    var cClose = $('city-close');
    if (cClose) cClose.addEventListener('click', closeCity);
    var cBox = $('city');
    if (cBox) {
      cBox.addEventListener('click', function (ev) {
        if (ev.target === cBox) closeCity();
      });
    }

    var tb = $('toggle-bubble');
    if (tb) {
      tb.addEventListener('click', function () {
        state.bridgeBubble = !state.bridgeBubble;
        if (!state.bridgeBubble && bridge.bubble) {
          try {
            bridge.bubble.dismiss();
          } catch (e) {}
        }
        syncBridgeUI();
        persist();
        if (bridge.supportsCountdown && isAway()) {
          bridge.lastDockKey = '';
          updateDock(true);
        }
      });
    }
    var td = $('toggle-dock');
    if (td) {
      td.addEventListener('click', function () {
        state.bridgeDock = !state.bridgeDock;
        if (!state.bridgeDock) bridge.clear();
        syncBridgeUI();
        persist();
        if (state.bridgeDock) updateDock(true);
      });
    }
    var ts = $('toggle-sfx');
    if (ts) {
      ts.addEventListener('click', function () {
        state.sfx = !state.sfx;
        if (!state.sfx) sfx.whoosh(false);
        else sfx.tick();
        syncBridgeUI();
        persist();
      });
    }
    syncBridgeUI();
  }

  function tick() {
    if (store.trip && tripRemainMs() <= 0) {
      settleTrip(false, false);
      return;
    }
    if (isAway()) {
      renderProgress();
      renderEnergy();
      var clock = $('countdown');
      if (clock) clock.textContent = fmtClock(tripRemainMs() / 1000);
      updateDock();
    }
  }

  function loadCatImage(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl) {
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
      img.src = dataUrl;
    });
  }

  function init() {
    bind();
    render();

    var api = window.KuroSkill;
    if (!api) {
      store.cards = [
        { id: 'd1', d: 'hangzhou', r: 'epic', t: Date.now() - 3600000, g: '龙井', p: '白鹭', e: 'postman', x: '一颗水果糖', w: 'dusk' },
        { id: 'd2', d: 'hangzhou', r: 'common', t: Date.now() - 7200000, g: '龙井', p: '', e: 'auntie', x: '两个橘子', w: 'noon' },
        { id: 'd3', d: 'hangzhou', r: 'rare', t: Date.now() - 86400000, g: '龙井', p: '', e: '', x: '一片压干的银杏叶', w: 'morning' },
        { id: 'd4', d: 'chengdu', r: 'common', t: Date.now() - 172800000, g: '盖碗茶', p: '', e: 'samecat', x: '', w: 'afternoon' },
        { id: 'd5', d: 'lhasa', r: 'legend', t: Date.now() - 259200000, g: '甜茶', p: '岩羊', e: '', x: '一根糖葫芦的木签', w: 'rain' },
        { id: 'd6', d: 'chengdu', r: 'rare', t: Date.now() - 432000000, g: '盖碗茶', p: '', e: '', x: '', w: 'rain', f: '冬至', fl: '这天白天最短，它早点回去了。' },
      ];
      store.cards.forEach(function (c) {
        var cc = cityOf(c.d);
        cc.count += 1;
        cc.last = Math.max(cc.last, c.t);
        cc.rar[c.r] = (cc.rar[c.r] || 0) + 1;
        if (!cc.best || RARITY_KEYS.indexOf(c.r) > RARITY_KEYS.indexOf(cc.best)) cc.best = c.r;
      });
      store.bag = { 龙井: 3, 盖碗茶: 1, 甜茶: 1 };
      store.pals = ['白鹭', '岩羊', '铃铛猫'];
      store.palCount = { 白鹭: 3, 岩羊: 1, 铃铛猫: 2 };
      store.trinkets = { 一颗水果糖: 1, 两个橘子: 1, '一片压干的银杏叶': 1, '一根糖葫芦的木签': 1 };
      store.bento = 2;
      store.stats.trips = 5;
      state.todayKeys = 2140;
      state.ready = true;
      render();
      return;
    }

    bridge.init(api);
    var chain = Promise.resolve();

    chain = chain
      .then(function () {
        if (typeof api.ready !== 'function') return null;
        return api.ready().catch(function () {
          return null;
        });
      })
      .then(function (info) {
        if (info && typeof info.locale === 'string') state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        if (api.pet && typeof api.pet.getMeta === 'function') {
          return api.pet.getMeta().catch(function () {
            return null;
          });
        }
        return null;
      })
      .then(function (meta) {
        if (meta) {
          if (typeof meta.catName === 'string') state.catName = meta.catName;
          if (typeof meta.locale === 'string') state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
      })
      .then(function () {
        if (api.storage && typeof api.storage.get === 'function') {
          return api.storage
            .get('travel')
            .then(function (raw) {
              applyStored(raw);
              syncBridgeUI();
            })
            .catch(function () {});
        }
      })
      .then(function () {
        if (api.activity && typeof api.activity.getDay === 'function') {
          return api.activity
            .getDay(todayIso())
            .then(function (day) {
              if (day) state.todayKeys = Number(day.totalKeys) || 0;
            })
            .catch(function () {});
        }
      })
      .then(function () {
        if (api.pet && typeof api.pet.captureSnapshot === 'function') {
          var shot;
          try {
            shot = api.pet.captureSnapshot({ pose: 'current', width: 512, height: 512 });
          } catch (e) {
            shot = api.pet.captureSnapshot();
          }
          return Promise.resolve(shot)
            .then(function (snap) {
              if (snap && snap.dataUrl) {
                state.catSnap = snap.dataUrl;
                var img = $('cat-snap');
                var fb = $('cat-fallback');
                if (img) {
                  img.src = snap.dataUrl;
                  img.hidden = false;
                }
                if (fb) fb.hidden = true;
                return loadCatImage(snap.dataUrl);
              }
              return null;
            })
            .catch(function () {
              return null;
            });
        }
        return null;
      })
      .then(function (img) {
        if (img) state.catImg = img;
        rollDaily();
        if (store.trip && tripRemainMs() <= 0) settleTrip(false, false);
        if (api.on) {
          try {
            api.on('activity-tick', function (live) {
              if (live && (!live.date || live.date === todayIso())) {
                state.todayKeys = Number(live.totalKeys) || 0;
                if (isAway()) renderEnergy();
              }
            });
            api.on('pet-changed', function () {
              if (!api.pet || typeof api.pet.captureSnapshot !== 'function') return;
              var s2;
              try {
                s2 = api.pet.captureSnapshot({ pose: 'current', width: 512, height: 512 });
              } catch (e) {
                s2 = api.pet.captureSnapshot();
              }
              Promise.resolve(s2)
                .then(function (snap) {
                  if (snap && snap.dataUrl) {
                    return loadCatImage(snap.dataUrl).then(function (im) {
                      if (im) {
                        state.catImg = im;
                        render();
                      }
                    });
                  }
                  return null;
                })
                .catch(function () {});
            });
          } catch (e) {}
        }
        state.ready = true;
        render();
        updateDock();
        if (state.timer) clearInterval(state.timer);
        state.timer = setInterval(tick, 1000);
      });

    chain.catch(function () {
      state.ready = true;
      render();
    });
  }

  function handleWindowUnload() {
    if (!state.bridgeDock || !bridge.dock) return;
    if (isAway() && store.trip && store.trip.returnAt > Date.now()) {
      if (bridge.supportsCountdown) {
        updateDock(true);
      } else {
        var zh = state.lang === 'zh';
        var hm = fmtClockHM(store.trip.returnAt);
        bridge.lastDockKey = '';
        bridge.slot({
          value: hm,
          unit: zh ? '到家' : 'back',
          accent: 'lime',
          tooltip: zh ? '预计 ' + hm + ' 回家 · 点击回到旅行记' : 'Back at ' + hm + ' · Click to reopen',
        });
      }
    }
  }
  window.addEventListener('beforeunload', handleWindowUnload);
  window.addEventListener('pagehide', handleWindowUnload);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();