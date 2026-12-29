/**
 * 四猫麻将 · 6 大主流玩法纯规则与 AI 引擎 (CatMahjongRules)
 * UMD 模块：兼容 Node.js 单元测试 (module.exports) 与浏览器沙箱 (window.CatMahjongRules)。
 *
 * 牌面编码（34 种牌，紧凑 ASCII，100% 陌生人房安全）：
 *   0..8   : w1..w9 (万)
 *   9..17  : t1..t9 (条)
 *   18..26 : b1..b9 (筒)
 *   27..33 : e, s, wn, n, z, f, p (东 南 西 北 中 发 白)
 *
 * 支持 6 种主流麻将规则：
 *   1. 'sichuan'   : 🌶️ 四川血战到底（108 张 · 定缺 · 刮风下雨 · 3家胡结束 · 查大叫）
 *   2. 'xueliu'    : 🌊 四川血流成河（108 张 · 定缺 · 胡完不离场继续连胡至牌墙摸完）
 *   3. 'hongzhong' : 🀄 红中赖子（112 张 · 红中万能赖子 · 四红中直胡 · 翻4张抓鸟）
 *   4. 'guangdong' : 🐎 广东推倒胡（136 张 · 不可吃 · 翻4张买马）
 *   5. 'riichi'    : ⛩️ 日本立直麻将（136 张 · 宝牌指示牌 · 立直一发 · 有役才胡 · 振听判定）
 *   6. 'classic'   : 🀄 国标大众（136 张 · 吃碰杠全能 · 七对/龙七对/十三幺）
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CatMahjongRules = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TILE_CODES = [
    'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9',
    't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9',
    'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9',
    'e', 's', 'wn', 'n', 'z', 'f', 'p'
  ];

  var CN_NUMS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var HONOR_LABELS = ['东风', '南风', '西风', '北风', '红中', '发财', '白板'];
  var HONOR_SHORT = ['東', '南', '西', '北', '中', '發', '白'];
  var WIND_LABELS = ['东', '南', '西', '北'];
  var SUIT_NAMES = { w: '万', t: '条', b: '筒', z: '字' };

  var CODE_TO_ID = Object.create(null);
  for (var i = 0; i < TILE_CODES.length; i++) {
    CODE_TO_ID[TILE_CODES[i]] = i;
  }

  var ORPHAN_IDS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  var DRAGON_IDS = [31, 32, 33]; // z (中), f (发), p (白)
  var RED_DRAGON_ID = 31;

  // ========================================================================= 6-Mode Metadata Registry

  var MODE_LIST = [
    {
      id: 'sichuan',
      icon: '🌶️',
      name: '四川血战到底',
      shortName: '四川血战',
      compassLabel: '血战',
      tileCount: 108,
      theme: 'spicy',
      tags: ['定缺一门', '刮风下雨', '3家胡结束'],
      desc: '万条筒108张，开局定缺，先胡离场血战至3家胡或查大叫',
      bannerText: '🌶️ 血战到底 · 定缺刮风下雨',
      hasChi: false,
      hasDingque: true,
      hasWildcard: false,
      hasBirds: false,
      hasHorses: false,
      hasRiichi: false,
      continuousHu: false,
      multiHu: true
    },
    {
      id: 'xueliu',
      icon: '🌊',
      name: '四川血流成河',
      shortName: '血流成河',
      compassLabel: '血流',
      tileCount: 108,
      theme: 'ocean',
      tags: ['胡完连胡', '定缺一门', '摸完牌墙'],
      desc: '胡牌不离场！手牌锁定后继续摸打连胡×2×3，一局胡到爽',
      bannerText: '🌊 血流成河 · 胡完锁牌接着胡',
      hasChi: false,
      hasDingque: true,
      hasWildcard: false,
      hasBirds: false,
      hasHorses: false,
      hasRiichi: false,
      continuousHu: true,
      multiHu: true
    },
    {
      id: 'hongzhong',
      icon: '🀄',
      name: '红中赖子',
      shortName: '红中赖子',
      compassLabel: '红中',
      tileCount: 112,
      theme: 'crimson',
      tags: ['万能红中', '翻4张抓鸟', '4红中秒胡'],
      desc: '108张加4张万能红中赖子，四红中直接胡，胡牌翻4张抓鸟',
      bannerText: '🀄 红中=万能赖子 · 胡牌翻4鸟',
      hasChi: false,
      hasDingque: false,
      hasWildcard: true,
      hasBirds: true,
      hasHorses: false,
      hasRiichi: false,
      continuousHu: false,
      multiHu: false
    },
    {
      id: 'guangdong',
      icon: '🐎',
      name: '广东推倒胡',
      shortName: '广东推倒胡',
      compassLabel: '广东',
      tileCount: 136,
      theme: 'emerald',
      tags: ['不可吃牌', '翻4张买马', '推倒秒胡'],
      desc: '136张全牌不吃牌，任意合法牌型即可推倒胡，翻4张买马加倍',
      bannerText: '🐎 广东推倒胡 · 翻4张买马加倍',
      hasChi: false,
      hasDingque: false,
      hasWildcard: false,
      hasBirds: false,
      hasHorses: true,
      hasRiichi: false,
      continuousHu: false,
      multiHu: false
    },
    {
      id: 'riichi',
      icon: '⛩️',
      name: '日本立直麻将',
      shortName: '日本立直',
      compassLabel: '立直',
      tileCount: 136,
      theme: 'sakura',
      tags: ['立直·一发', '宝牌·有役', '振听守卫'],
      desc: '雀魂风136张正统立直，含宝牌指示牌、门清立直与振听判定',
      bannerText: '⛩️ 日本立直 · 有役才胡防振听',
      hasChi: true,
      hasDingque: false,
      hasWildcard: false,
      hasBirds: false,
      hasHorses: false,
      hasRiichi: true,
      continuousHu: false,
      multiHu: false
    },
    {
      id: 'classic',
      icon: '🎲',
      name: '国标大众',
      shortName: '国标大众',
      compassLabel: '国标',
      tileCount: 136,
      theme: 'butter',
      tags: ['吃碰杠全能', '七对·十三幺', '轻松上手'],
      desc: '经典136张全规则，吃碰明暗补杠全开，支持七对与十三幺',
      bannerText: '🎲 国标大众 · 吃碰杠全规则',
      hasChi: true,
      hasDingque: false,
      hasWildcard: false,
      hasBirds: false,
      hasHorses: false,
      hasRiichi: false,
      continuousHu: false,
      multiHu: false
    }
  ];

  var MODES = Object.create(null);
  for (var mi = 0; mi < MODE_LIST.length; mi++) {
    MODES[MODE_LIST[mi].id] = MODE_LIST[mi];
  }

  function normalizeMode(mode) {
    return (typeof mode === 'string' && MODES[mode]) ? mode : 'classic';
  }

  function getModeMeta(mode) {
    return MODES[normalizeMode(mode)];
  }

  function isSichuanFamily(mode) {
    return mode === 'sichuan' || mode === 'xueliu';
  }

  function isWildcardTile(id, mode) {
    return mode === 'hongzhong' && id === RED_DRAGON_ID;
  }

  var FAN_LABELS = {
    // Classic / Sichuan / Xueliu / Guangdong / Hongzhong
    pinghu: '平胡',
    menqing: '门前清',
    zimo: '自摸',
    gangshangkaihua: '杠上开花',
    haidilaoyue: '海底捞月',
    qiangganghu: '抢杠胡',
    pengpenghu: '碰碰胡',
    hunyise: '混一色',
    qidui: '七对',
    longqidui: '龙七对',
    qingyise: '清一色',
    qingpeng: '清碰',
    qingqidui: '清七对',
    dasanyuan: '大三元',
    xiaosanyuan: '小三元',
    shisanyao: '十三幺',
    gen: '根/杠',
    tianhu: '天胡',
    dihu: '地胡',
    sihongzhong: '四红中',
    wuhongzhong: '无红中硬胡',
    // Riichi Yakus
    riichi: '立直',
    ippatsu: '一发',
    menzentsumo: '门前清自摸和',
    tanyao: '断幺九',
    yakuhai_z: '役牌·中',
    yakuhai_f: '役牌·发',
    yakuhai_p: '役牌·白',
    yakuhai_round: '场风·东',
    yakuhai_seat: '自风',
    pinfu: '平和',
    iipeikou: '一杯口',
    ryanpeikou: '二杯口',
    chiitoitsu: '七对子',
    toitoi: '对对和',
    chanta: '混全带幺九',
    junchan: '纯全带幺九',
    sanshoku: '三色同顺',
    ittsuu: '一气通贯',
    honitsu: '混一色',
    chinitsu: '清一色',
    daisangen: '大三元',
    shousangen: '小三元',
    kokushi: '国士无双',
    rinshan: '岭上开花',
    haitei: '海底摸月',
    houtei: '河底捞鱼',
    chankan: '抢杠',
    tenhou: '天和',
    chiihou: '地和',
    dora: '宝牌'
  };

  function idToCode(id) {
    return id >= 0 && id < 34 ? TILE_CODES[id] : '';
  }

  function codeToId(code) {
    if (typeof code !== 'string') return -1;
    var v = CODE_TO_ID[code];
    return typeof v === 'number' ? v : -1;
  }

  function getTileSuit(id) {
    if (id < 0 || id >= 34) return '';
    if (id < 9) return 'w';
    if (id < 18) return 't';
    if (id < 27) return 'b';
    return 'z';
  }

  function getTileRank(id) {
    if (id < 0 || id >= 27) return 0;
    return (id % 9) + 1;
  }

  function getTileLabel(id) {
    if (id < 0 || id >= 34) return '?';
    if (id < 9) return CN_NUMS[id + 1] + '万';
    if (id < 18) return CN_NUMS[id - 8] + '条';
    if (id < 27) return CN_NUMS[id - 17] + '筒';
    return HONOR_LABELS[id - 27];
  }

  function getTileShort(id) {
    if (id < 0 || id >= 34) return '?';
    if (id < 9) return CN_NUMS[id + 1] + '万';
    if (id < 18) return CN_NUMS[id - 8] + '条';
    if (id < 27) return CN_NUMS[id - 17] + '筒';
    return HONOR_SHORT[id - 27];
  }

  function isVoidTile(id, mode, voidSuit) {
    return isSichuanFamily(mode) && !!voidSuit && getTileSuit(id) === voidSuit;
  }

  function sortHand(hand, mode, voidSuit) {
    var arr = hand.slice();
    var m = normalizeMode(mode);
    arr.sort(function (a, b) {
      // In Hongzhong mode, keep wildcards (红中 = 31) neatly on the far left!
      if (m === 'hongzhong') {
        var aw = a === RED_DRAGON_ID ? 0 : 1;
        var bw = b === RED_DRAGON_ID ? 0 : 1;
        if (aw !== bw) return aw - bw;
      }
      var av = isVoidTile(a, m, voidSuit) ? 1 : 0;
      var bv = isVoidTile(b, m, voidSuit) ? 1 : 0;
      if (av !== bv) return av - bv;
      return a - b;
    });
    return arr;
  }

  function toCounts34(tiles) {
    var counts = new Array(34);
    for (var i = 0; i < 34; i++) counts[i] = 0;
    if (!tiles) return counts;
    for (var j = 0; j < tiles.length; j++) {
      var id = tiles[j];
      if (id >= 0 && id < 34) counts[id]++;
    }
    return counts;
  }

  function createWall(mode, rngFn) {
    var m = normalizeMode(mode);
    var wall = [];
    if (m === 'sichuan' || m === 'xueliu') {
      for (var id1 = 0; id1 < 27; id1++) {
        wall.push(id1, id1, id1, id1);
      }
    } else if (m === 'hongzhong') {
      for (var id2 = 0; id2 < 27; id2++) {
        wall.push(id2, id2, id2, id2);
      }
      wall.push(RED_DRAGON_ID, RED_DRAGON_ID, RED_DRAGON_ID, RED_DRAGON_ID);
    } else {
      for (var id3 = 0; id3 < 34; id3++) {
        wall.push(id3, id3, id3, id3);
      }
    }
    var rand = typeof rngFn === 'function' ? rngFn : Math.random;
    for (var i = wall.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = wall[i];
      wall[i] = wall[j];
      wall[j] = tmp;
    }
    return wall;
  }

  // ========================================================================= Riichi Dora & Bird/Horse Bonus

  function getDoraTile(indicatorId) {
    if (indicatorId < 0 || indicatorId >= 34) return -1;
    if (indicatorId < 9) return (indicatorId + 1) % 9;
    if (indicatorId < 18) return 9 + ((indicatorId - 9 + 1) % 9);
    if (indicatorId < 27) return 18 + ((indicatorId - 18 + 1) % 9);
    if (indicatorId < 31) return 27 + ((indicatorId - 27 + 1) % 4); // 东->南->西->北->东
    // Authentic Riichi dragon cycle: 白(33)->发(32)->中(31)->白(33)
    if (indicatorId === 33) return 32;
    if (indicatorId === 32) return 31;
    return 33;
  }

  function isBonusHit(tileId, mode) {
    if (tileId < 0 || tileId >= 34) return false;
    var is159 = tileId < 27 && ((tileId % 9) === 0 || (tileId % 9) === 4 || (tileId % 9) === 8);
    if (mode === 'hongzhong') {
      return is159 || tileId === RED_DRAGON_ID;
    }
    if (mode === 'guangdong') {
      return is159 || tileId === 27 || tileId === RED_DRAGON_ID; // 1/5/9 or 东/中
    }
    return false;
  }

  function drawBonusTiles(wall, mode, count) {
    var n = typeof count === 'number' ? count : 4;
    var out = [];
    var hits = 0;
    if (!Array.isArray(wall) || (mode !== 'hongzhong' && mode !== 'guangdong')) {
      return { tiles: out, hitCount: 0 };
    }
    for (var i = 0; i < n && wall.length > 0; i++) {
      var t = wall.shift(); // Flip from the tail of the wall
      var hit = isBonusHit(t, mode);
      if (hit) hits++;
      out.push({ tile: t, code: idToCode(t), hit: hit });
    }
    return { tiles: out, hitCount: hits };
  }

  function isTerminalOrHonor(id) {
    if (id >= 27) return true;
    var r = id % 9;
    return r === 0 || r === 8;
  }

  function hasOpenMeldIn(melds) {
    if (!melds || !melds.length) return false;
    for (var i = 0; i < melds.length; i++) {
      if (melds[i].type !== 'angang') return true;
    }
    return false;
  }

  // ========================================================================= Core Hu Solvers (Standard + Wildcard)

  function hasVoidInCounts(counts, voidSuit) {
    if (!voidSuit) return false;
    var start = voidSuit === 'w' ? 0 : voidSuit === 't' ? 9 : voidSuit === 'b' ? 18 : -1;
    if (start < 0) return false;
    for (var i = start; i < start + 9; i++) {
      if (counts[i] > 0) return true;
    }
    return false;
  }

  function hasVoidInMelds(melds, voidSuit) {
    if (!voidSuit || !melds || !melds.length) return false;
    for (var i = 0; i < melds.length; i++) {
      var tiles = melds[i].tiles;
      if (!tiles) continue;
      for (var j = 0; j < tiles.length; j++) {
        if (getTileSuit(tiles[j]) === voidSuit) return true;
      }
    }
    return false;
  }

  function isThirteenOrphans(counts) {
    var pairFound = false;
    var total = 0;
    for (var i = 0; i < 34; i++) total += counts[i];
    if (total !== 14) return false;
    for (var k = 0; k < ORPHAN_IDS.length; k++) {
      var c = counts[ORPHAN_IDS[k]];
      if (c === 0) return false;
      if (c === 2) {
        if (pairFound) return false;
        pairFound = true;
      } else if (c !== 1) {
        return false;
      }
    }
    return pairFound;
  }

  function isSevenPairs(counts) {
    var pairs = 0;
    for (var i = 0; i < 34; i++) {
      var c = counts[i];
      if (c === 0) continue;
      if (c === 2) pairs += 1;
      else if (c === 4) pairs += 2;
      else return false;
    }
    return pairs === 7;
  }

  function isRiichiSevenPairs(counts) {
    var pairs = 0;
    for (var i = 0; i < 34; i++) {
      var c = counts[i];
      if (c === 0) continue;
      if (c === 2) pairs += 1;
      else return false; // Authentic Riichi: 4-of-a-kind does NOT form 2 pairs in Chiitoitsu
    }
    return pairs === 7;
  }

  function isSevenPairsWithWild(counts, wildCount) {
    var total = wildCount;
    var singles = 0;
    for (var i = 0; i < 27; i++) {
      var c = counts[i];
      total += c;
      if (c % 2 === 1) singles++;
    }
    if (total !== 14) return false;
    return wildCount >= singles && ((wildCount - singles) % 2 === 0);
  }

  function canSplitSuitMelds(arr, idx) {
    while (idx < 9 && arr[idx] === 0) idx++;
    if (idx >= 9) return true;
    var c = arr[idx];
    if (c >= 3) {
      arr[idx] -= 3;
      if (canSplitSuitMelds(arr, idx)) {
        arr[idx] += 3;
        return true;
      }
      arr[idx] += 3;
    }
    if (idx <= 6 && arr[idx] >= 1 && arr[idx + 1] >= 1 && arr[idx + 2] >= 1) {
      arr[idx] -= 1;
      arr[idx + 1] -= 1;
      arr[idx + 2] -= 1;
      if (canSplitSuitMelds(arr, idx)) {
        arr[idx] += 1;
        arr[idx + 1] += 1;
        arr[idx + 2] += 1;
        return true;
      }
      arr[idx] += 1;
      arr[idx + 1] += 1;
      arr[idx + 2] += 1;
    }
    return false;
  }

  function canSuitFormMeldsWithPair(counts, start) {
    var arr = [
      counts[start], counts[start + 1], counts[start + 2],
      counts[start + 3], counts[start + 4], counts[start + 5],
      counts[start + 6], counts[start + 7], counts[start + 8]
    ];
    for (var p = 0; p < 9; p++) {
      if (arr[p] >= 2) {
        arr[p] -= 2;
        if (canSplitSuitMelds(arr, 0)) return true;
        arr[p] += 2;
      }
    }
    return false;
  }

  function canSuitFormMeldsOnly(counts, start) {
    var arr = [
      counts[start], counts[start + 1], counts[start + 2],
      counts[start + 3], counts[start + 4], counts[start + 5],
      counts[start + 6], counts[start + 7], counts[start + 8]
    ];
    return canSplitSuitMelds(arr, 0);
  }

  function canStandardHu(counts, meldsCount) {
    var total = 0;
    var sums = [0, 0, 0, 0];
    for (var i = 0; i < 34; i++) {
      var c = counts[i];
      if (c < 0 || c > 4) return false;
      total += c;
      if (i < 9) sums[0] += c;
      else if (i < 18) sums[1] += c;
      else if (i < 27) sums[2] += c;
      else sums[3] += c;
    }
    if (total !== (4 - meldsCount) * 3 + 2) return false;

    var pairGroup = -1;
    for (var g = 0; g < 4; g++) {
      var mod = sums[g] % 3;
      if (mod === 1) return false;
      if (mod === 2) {
        if (pairGroup !== -1) return false;
        pairGroup = g;
      }
    }
    if (pairGroup === -1) return false;

    var honorPairs = 0;
    for (var h = 27; h < 34; h++) {
      var hc = counts[h];
      if (hc === 0 || hc === 3) continue;
      if (hc === 2 && pairGroup === 3) {
        honorPairs++;
        if (honorPairs > 1) return false;
      } else {
        return false;
      }
    }
    if (pairGroup === 3 && honorPairs !== 1) return false;

    for (var s = 0; s < 3; s++) {
      if (sums[s] === 0) continue;
      var start = s * 9;
      if (s === pairGroup) {
        if (!canSuitFormMeldsWithPair(counts, start)) return false;
      } else {
        if (!canSuitFormMeldsOnly(counts, start)) return false;
      }
    }
    return true;
  }

  // Exact minimum-wildcard solver for a single 9-rank suit (supports 0..4 wildcards!)
  function minWildsSuitNoPair(arr, maxBudget) {
    var limit = typeof maxBudget === 'number' ? maxBudget : 4;
    var best = limit + 1;

    function dfs(idx, used) {
      if (used >= best) return;
      while (idx < 9 && arr[idx] === 0) idx++;
      if (idx >= 9) {
        if (used < best) best = used;
        return;
      }
      var c = arr[idx];

      // 1. Triplet at idx
      if (c >= 3) {
        arr[idx] -= 3;
        dfs(idx, used);
        arr[idx] += 3;
      } else if (c === 2 && used + 1 < best) {
        arr[idx] -= 2;
        dfs(idx, used + 1);
        arr[idx] += 2;
      } else if (c === 1 && used + 2 < best) {
        arr[idx] -= 1;
        dfs(idx, used + 2);
        arr[idx] += 1;
      }

      // 2. Forward sequence (idx, idx+1, idx+2)
      if (idx <= 6) {
        var use1 = arr[idx + 1] > 0 ? 1 : 0;
        var use2 = arr[idx + 2] > 0 ? 1 : 0;
        var wCost = (1 - use1) + (1 - use2);
        if (used + wCost < best) {
          arr[idx] -= 1;
          arr[idx + 1] -= use1;
          arr[idx + 2] -= use2;
          dfs(idx, used + wCost);
          arr[idx] += 1;
          arr[idx + 1] += use1;
          arr[idx + 2] += use2;
        }
      }

      // 3. Straddling sequence (idx-1*, idx, idx+1) when idx-1 is 0 (filled by 1 wild) and idx+1 is present!
      // Essential for e.g. 8万 + 9万 + 1 红中 -> 7万* 8万 9万!
      if (idx >= 1 && idx <= 7 && arr[idx + 1] > 0 && used + 1 < best) {
        arr[idx] -= 1;
        arr[idx + 1] -= 1;
        dfs(idx, used + 1);
        arr[idx] += 1;
        arr[idx + 1] += 1;
      }
    }

    dfs(0, 0);
    return best;
  }

  function minWildsSuitWithPair(arr, maxBudget) {
    var limit = typeof maxBudget === 'number' ? maxBudget : 4;
    var best = limit + 1;
    for (var p = 0; p < 9; p++) {
      if (arr[p] >= 2) {
        arr[p] -= 2;
        var need = minWildsSuitNoPair(arr, best - 1);
        arr[p] += 2;
        if (need < best) best = need;
      }
      if (arr[p] >= 1 && best > 1) {
        arr[p] -= 1;
        var need1 = 1 + minWildsSuitNoPair(arr, best - 2);
        arr[p] += 1;
        if (need1 < best) best = need1;
      }
    }
    return best;
  }

  function canStandardHuWithWild(counts, meldsCount) {
    var wildCount = counts[RED_DRAGON_ID];
    var total = wildCount;
    for (var i = 0; i < 27; i++) {
      if (counts[i] < 0 || counts[i] > 4) return false;
      total += counts[i];
    }
    for (var h = 27; h < 34; h++) {
      if (h !== RED_DRAGON_ID && counts[h] > 0) return false;
    }
    if (total !== (4 - meldsCount) * 3 + 2) return false;

    var suits = [
      counts.slice(0, 9),
      counts.slice(9, 18),
      counts.slice(18, 27)
    ];

    var noPair = [
      minWildsSuitNoPair(suits[0], wildCount),
      minWildsSuitNoPair(suits[1], wildCount),
      minWildsSuitNoPair(suits[2], wildCount)
    ];

    // Case 0: Pair formed purely by 2 wildcards
    if (2 + noPair[0] + noPair[1] + noPair[2] <= wildCount) {
      return true;
    }

    // Case 1..3: Pair resides inside suit s
    for (var s = 0; s < 3; s++) {
      var othersNeed = noPair[(s + 1) % 3] + noPair[(s + 2) % 3];
      if (othersNeed > wildCount) continue;
      var remBudget = wildCount - othersNeed;
      var withPair = minWildsSuitWithPair(suits[s], remBudget);
      if (withPair + othersNeed <= wildCount) {
        return true;
      }
    }
    return false;
  }

  function canHuHongzhong(counts, meldsCount) {
    var total = 0;
    for (var i = 0; i < 34; i++) {
      if (counts[i] < 0 || counts[i] > 4) return false;
      if (i >= 27 && i !== RED_DRAGON_ID && counts[i] > 0) return false;
      total += counts[i];
    }
    if (total !== (4 - meldsCount) * 3 + 2) return false;

    // Signature rule: 4 红中 = instant Hu!
    if (counts[RED_DRAGON_ID] === 4) return true;

    if (meldsCount === 0 && isSevenPairsWithWild(counts, counts[RED_DRAGON_ID])) {
      return true;
    }
    return canStandardHuWithWild(counts, meldsCount);
  }

  function canShapeHu(counts, meldsCount, opts) {
    var options = opts || {};
    var mode = normalizeMode(options.mode);
    var voidSuit = options.voidSuit || null;

    var total = 0;
    for (var i = 0; i < 34; i++) {
      if (counts[i] < 0 || counts[i] > 4) return false;
      total += counts[i];
    }
    if (total !== (4 - meldsCount) * 3 + 2) return false;

    if (isSichuanFamily(mode)) {
      for (var h = 27; h < 34; h++) {
        if (counts[h] > 0) return false;
      }
      if (voidSuit && hasVoidInCounts(counts, voidSuit)) return false;
      if (voidSuit && options.melds && hasVoidInMelds(options.melds, voidSuit)) return false;
      if (meldsCount === 0 && isSevenPairs(counts)) return true;
      return canStandardHu(counts, meldsCount);
    }

    if (mode === 'hongzhong') {
      return canHuHongzhong(counts, meldsCount);
    }

    if (mode === 'riichi') {
      if (meldsCount === 0) {
        if (isThirteenOrphans(counts)) return true;
        if (isRiichiSevenPairs(counts)) return true;
      }
      return canStandardHu(counts, meldsCount);
    }

    // classic & guangdong
    if (meldsCount === 0) {
      if (isThirteenOrphans(counts)) return true;
      if (isSevenPairs(counts)) return true;
    }
    return canStandardHu(counts, meldsCount);
  }

  function canHu(countsOrHand, meldsCount, opts) {
    var counts = Array.isArray(countsOrHand) && countsOrHand.length === 34 && typeof countsOrHand[33] === 'number'
      ? countsOrHand
      : toCounts34(countsOrHand);
    var mCount = typeof meldsCount === 'number' ? meldsCount : 0;
    var options = opts || {};
    var mode = normalizeMode(options.mode);

    if (!canShapeHu(counts, mCount, options)) return false;

    // In Riichi mode, must have at least 1 valid Yaku unless ignoreYaku is explicitly set!
    if (mode === 'riichi' && !options.ignoreYaku) {
      var res = calcRiichiFanFromCounts(counts, options.melds || [], options);
      return res.valid;
    }

    return true;
  }

  function canParseAllTriplets(counts, melds) {
    if (melds && melds.length) {
      for (var i = 0; i < melds.length; i++) {
        if (melds[i].type === 'chi') return false;
      }
    }
    var pairCount = 0;
    for (var id = 0; id < 34; id++) {
      var c = counts[id];
      if (c === 0 || c === 3) continue;
      if (c === 2) {
        pairCount++;
        if (pairCount > 1) return false;
      } else {
        return false;
      }
    }
    return pairCount === 1;
  }

  function canParseAllTripletsWithWild(counts, melds) {
    if (melds && melds.length) {
      for (var i = 0; i < melds.length; i++) {
        if (melds[i].type === 'chi') return false;
      }
    }
    var wild = counts[RED_DRAGON_ID];
    // Try every possible pair (real or wild)
    var needTriplets = function (skipId, extraWild) {
      var w = extraWild;
      for (var id = 0; id < 27; id++) {
        var c = counts[id] - (id === skipId ? 2 : 0);
        if (c < 0) return false;
        if (c === 0 || c === 3) continue;
        if (c === 2) w -= 1;
        else if (c === 1) w -= 2;
        else if (c === 4) w -= 2; // 3 + (1 + 2 wilds)
        if (w < 0) return false;
      }
      return w >= 0 && (w % 3 === 0);
    };
    if (wild >= 2 && needTriplets(-1, wild - 2)) return true;
    for (var p = 0; p < 27; p++) {
      if (counts[p] >= 2 && needTriplets(p, wild)) return true;
      if (counts[p] >= 1 && wild >= 1) {
        counts[p] -= 1;
        var ok = needTriplets(-1, wild - 1);
        counts[p] += 1;
        if (ok) return true;
      }
    }
    return false;
  }

  // ========================================================================= Riichi Exact Hand Decomposer & Yaku Engine

  function decomposeSuit(arr, startId, outList) {
    var results = [];
    var current = [];

    function dfs(idx) {
      while (idx < 9 && arr[idx] === 0) idx++;
      if (idx >= 9) {
        results.push(current.slice());
        return;
      }
      if (arr[idx] >= 3) {
        arr[idx] -= 3;
        current.push({ type: 'trip', tiles: [startId + idx, startId + idx, startId + idx], open: false });
        dfs(idx);
        current.pop();
        arr[idx] += 3;
      }
      if (idx <= 6 && arr[idx] >= 1 && arr[idx + 1] >= 1 && arr[idx + 2] >= 1) {
        arr[idx]--; arr[idx + 1]--; arr[idx + 2]--;
        current.push({ type: 'seq', tiles: [startId + idx, startId + idx + 1, startId + idx + 2], open: false });
        dfs(idx);
        current.pop();
        arr[idx]++; arr[idx + 1]++; arr[idx + 2]++;
      }
    }

    dfs(0);
    for (var i = 0; i < results.length; i++) outList.push(results[i]);
  }

  function findStandardDecompositions(counts, safeMelds) {
    var openNorm = [];
    for (var m = 0; m < safeMelds.length; m++) {
      var md = safeMelds[m];
      var tiles = (md.tiles || []).slice().sort(function (a, b) { return a - b; });
      var isOpen = md.type !== 'angang';
      var kind = md.type === 'chi' ? 'seq' : (tiles.length === 4 ? 'quad' : 'trip');
      openNorm.push({ type: kind, tiles: tiles, open: isOpen });
    }

    var decomps = [];
    for (var p = 0; p < 34; p++) {
      if (counts[p] < 2) continue;
      counts[p] -= 2;

      // Verify honors cleanly
      var honorMelds = [];
      var honorsOk = true;
      for (var h = 27; h < 34; h++) {
        if (counts[h] === 0) continue;
        if (counts[h] === 3) {
          honorMelds.push({ type: 'trip', tiles: [h, h, h], open: false });
        } else {
          honorsOk = false;
          break;
        }
      }

      if (honorsOk) {
        var s0 = []; decomposeSuit(counts.slice(0, 9), 0, s0);
        var s1 = []; decomposeSuit(counts.slice(9, 18), 9, s1);
        var s2 = []; decomposeSuit(counts.slice(18, 27), 18, s2);
        if (s0.length > 0 && s1.length > 0 && s2.length > 0) {
          for (var a = 0; a < s0.length; a++) {
            for (var b = 0; b < s1.length; b++) {
              for (var c = 0; c < s2.length; c++) {
                var allM = openNorm.concat(honorMelds, s0[a], s1[b], s2[c]);
                if (allM.length === 4) {
                  decomps.push({ pair: p, melds: allM });
                }
              }
            }
          }
        }
      }

      counts[p] += 2;
    }
    return decomps;
  }

  function countDoraInHand(totalCounts, doraIndicators) {
    if (!Array.isArray(doraIndicators) || doraIndicators.length === 0) return 0;
    var sum = 0;
    for (var i = 0; i < doraIndicators.length; i++) {
      var dTile = getDoraTile(doraIndicators[i]);
      if (dTile >= 0 && dTile < 34) {
        sum += totalCounts[dTile] || 0;
      }
    }
    return sum;
  }

  function riichiPointsFromHan(totalHan, isDealer) {
    var base = 1000;
    var tier = '';
    if (totalHan >= 13) { base = 32000; tier = '役满'; }
    else if (totalHan >= 11) { base = 24000; tier = '三倍满'; }
    else if (totalHan >= 8) { base = 16000; tier = '倍满'; }
    else if (totalHan >= 6) { base = 12000; tier = '跳满'; }
    else if (totalHan === 5) { base = 8000; tier = '满贯'; }
    else if (totalHan === 4) { base = 7700; tier = ''; }
    else if (totalHan === 3) { base = 3900; tier = ''; }
    else if (totalHan === 2) { base = 2000; tier = ''; }
    else { base = 1000; tier = ''; }

    var pts = isDealer ? Math.ceil((base * 1.5) / 100) * 100 : base;
    return { points: pts, tier: tier };
  }

  function calcRiichiFanFromCounts(counts, safeMelds, context) {
    var ctx = context || {};
    var hasOpen = hasOpenMeldIn(safeMelds);
    var isZimo = Boolean(ctx.isZimo);
    var isRiichi = Boolean(ctx.isRiichi);
    var isIppatsu = Boolean(ctx.isIppatsu);
    var roundWind = typeof ctx.roundWind === 'number' ? ctx.roundWind : 27; // 东=27
    var seatWind = typeof ctx.seatWind === 'number'
      ? (ctx.seatWind >= 27 ? ctx.seatWind : 27 + (ctx.seatWind % 4))
      : 27;
    var winTile = typeof ctx.winTile === 'number' ? ctx.winTile : -1;
    var isDealer = Boolean(ctx.isDealer) || seatWind === 27;

    var totalCounts = counts.slice();
    for (var m = 0; m < safeMelds.length; m++) {
      var mt = safeMelds[m].tiles || [];
      for (var j = 0; j < mt.length; j++) {
        if (mt[j] >= 0 && mt[j] < 34) totalCounts[mt[j]]++;
      }
    }

    var suitSet = {};
    var suitCount = 0;
    var hasHonors = false;
    var allSimples = true;
    for (var id = 0; id < 34; id++) {
      if (totalCounts[id] > 0) {
        if (isTerminalOrHonor(id)) allSimples = false;
        var s = getTileSuit(id);
        if (s === 'z') hasHonors = true;
        else if (!suitSet[s]) { suitSet[s] = true; suitCount++; }
      }
    }
    var isChinitsu = suitCount === 1 && !hasHonors;
    var isHonitsu = suitCount === 1 && hasHonors;
    var doraCount = countDoraInHand(totalCounts, ctx.doraIndicators);

    function addSituational(fans) {
      if (ctx.isTianhu) fans.push({ key: 'tenhou', label: FAN_LABELS.tenhou, fan: 13 });
      else if (ctx.isDihu) fans.push({ key: 'chiihou', label: FAN_LABELS.chiihou, fan: 13 });
      if (isRiichi) fans.push({ key: 'riichi', label: FAN_LABELS.riichi, fan: 1 });
      if (isRiichi && isIppatsu) fans.push({ key: 'ippatsu', label: FAN_LABELS.ippatsu, fan: 1 });
      if (!hasOpen && isZimo) fans.push({ key: 'menzentsumo', label: FAN_LABELS.menzentsumo, fan: 1 });
      if (ctx.isGangShangHua) fans.push({ key: 'rinshan', label: FAN_LABELS.rinshan, fan: 1 });
      if (ctx.isHaidi) {
        fans.push({
          key: isZimo ? 'haitei' : 'houtei',
          label: isZimo ? FAN_LABELS.haitei : FAN_LABELS.houtei,
          fan: 1
        });
      }
      if (ctx.isQiangGang) fans.push({ key: 'chankan', label: FAN_LABELS.chankan, fan: 1 });
    }

    var candidates = [];

    // Candidate 1: Kokushi Musou (国士无双 / 十三幺)
    if (safeMelds.length === 0 && isThirteenOrphans(counts)) {
      var kFans = [{ key: 'kokushi', label: FAN_LABELS.kokushi, fan: 13 }];
      if (ctx.isTianhu) kFans.push({ key: 'tenhou', label: FAN_LABELS.tenhou, fan: 13 });
      else if (ctx.isDihu) kFans.push({ key: 'chiihou', label: FAN_LABELS.chiihou, fan: 13 });
      candidates.push(kFans);
    }

    // Candidate 2: Chiitoitsu (七对子)
    if (safeMelds.length === 0 && isRiichiSevenPairs(counts)) {
      var cFans = [];
      addSituational(cFans);
      cFans.push({ key: 'chiitoitsu', label: FAN_LABELS.chiitoitsu, fan: 2 });
      if (allSimples) cFans.push({ key: 'tanyao', label: FAN_LABELS.tanyao, fan: 1 });
      if (isChinitsu) cFans.push({ key: 'chinitsu', label: FAN_LABELS.chinitsu, fan: 6 });
      else if (isHonitsu) cFans.push({ key: 'honitsu', label: FAN_LABELS.honitsu, fan: 3 });
      candidates.push(cFans);
    }

    // Candidate 3..N: Standard 4-Meld + 1-Pair Decompositions
    var decomps = findStandardDecompositions(counts, safeMelds);
    for (var di = 0; di < decomps.length; di++) {
      var dec = decomps[di];
      var fans = [];
      addSituational(fans);

      if (allSimples) {
        fans.push({ key: 'tanyao', label: FAN_LABELS.tanyao, fan: 1 });
      }

      var seqMelds = [];
      var tripMelds = [];
      var dragonTrips = 0;
      var hasRoundWindTrip = false;
      var hasSeatWindTrip = false;
      var allGroupsHaveTermOrHonor = isTerminalOrHonor(dec.pair);
      var anyHonorInDecomp = dec.pair >= 27;

      for (var mi = 0; mi < dec.melds.length; mi++) {
        var md = dec.melds[mi];
        if (md.type === 'seq') {
          seqMelds.push(md);
          if (!isTerminalOrHonor(md.tiles[0]) && !isTerminalOrHonor(md.tiles[2])) {
            allGroupsHaveTermOrHonor = false;
          }
        } else {
          tripMelds.push(md);
          var tid = md.tiles[0];
          if (!isTerminalOrHonor(tid)) allGroupsHaveTermOrHonor = false;
          if (tid >= 27) anyHonorInDecomp = true;
          if (tid === 31 || tid === 32 || tid === 33) dragonTrips++;
          if (tid === roundWind) hasRoundWindTrip = true;
          if (tid === seatWind) hasSeatWindTrip = true;
        }
      }

      // Yakuhai (役牌)
      if (dragonTrips === 3) {
        fans.push({ key: 'daisangen', label: FAN_LABELS.daisangen, fan: 13 });
      } else {
        for (var ti = 0; ti < tripMelds.length; ti++) {
          var t0 = tripMelds[ti].tiles[0];
          if (t0 === 31) fans.push({ key: 'yakuhai_z', label: FAN_LABELS.yakuhai_z, fan: 1 });
          else if (t0 === 32) fans.push({ key: 'yakuhai_f', label: FAN_LABELS.yakuhai_f, fan: 1 });
          else if (t0 === 33) fans.push({ key: 'yakuhai_p', label: FAN_LABELS.yakuhai_p, fan: 1 });
        }
        if (dragonTrips === 2 && (dec.pair === 31 || dec.pair === 32 || dec.pair === 33)) {
          fans.push({ key: 'shousangen', label: FAN_LABELS.shousangen, fan: 2 });
        }
      }
      if (hasRoundWindTrip) {
        fans.push({ key: 'yakuhai_round', label: FAN_LABELS.yakuhai_round, fan: 1 });
      }
      if (hasSeatWindTrip) {
        var swLabel = '自风·' + (WIND_LABELS[seatWind - 27] || '东');
        fans.push({ key: 'yakuhai_seat', label: swLabel, fan: 1 });
      }

      // Pinfu (平和): closed + 4 sequences + non-value pair + Ryanmen wait
      if (!hasOpen && seqMelds.length === 4) {
        var pairIsValue = dec.pair === 31 || dec.pair === 32 || dec.pair === 33 ||
          dec.pair === roundWind || dec.pair === seatWind;
        if (!pairIsValue) {
          var ryanmenOk = false;
          if (winTile < 0) {
            ryanmenOk = true;
          } else {
            for (var si = 0; si < seqMelds.length; si++) {
              var a = seqMelds[si].tiles[0];
              var rank0 = getTileRank(a);
              if (winTile === a && rank0 <= 6) { ryanmenOk = true; break; }
              if (winTile === a + 2 && rank0 >= 2) { ryanmenOk = true; break; }
            }
          }
          if (ryanmenOk) {
            fans.push({ key: 'pinfu', label: FAN_LABELS.pinfu, fan: 1 });
          }
        }
      }

      // Iipeikou / Ryanpeikou (一杯口 / 二杯口)
      if (!hasOpen && seqMelds.length >= 2) {
        var seqCountMap = Object.create(null);
        for (var q = 0; q < seqMelds.length; q++) {
          var sk = seqMelds[q].tiles[0];
          seqCountMap[sk] = (seqCountMap[sk] || 0) + 1;
        }
        var doubleSeqs = 0;
        for (var key in seqCountMap) {
          doubleSeqs += Math.floor(seqCountMap[key] / 2);
        }
        if (doubleSeqs >= 2) {
          fans.push({ key: 'ryanpeikou', label: FAN_LABELS.ryanpeikou, fan: 3 });
        } else if (doubleSeqs === 1) {
          fans.push({ key: 'iipeikou', label: FAN_LABELS.iipeikou, fan: 1 });
        }
      }

      // Toitoi (对对和)
      if (tripMelds.length === 4) {
        fans.push({ key: 'toitoi', label: FAN_LABELS.toitoi, fan: 2 });
      }

      // Chanta / Junchan (混全带幺九 / 纯全带幺九)
      if (seqMelds.length >= 1 && allGroupsHaveTermOrHonor) {
        if (anyHonorInDecomp) {
          fans.push({ key: 'chanta', label: FAN_LABELS.chanta, fan: hasOpen ? 1 : 2 });
        } else {
          fans.push({ key: 'junchan', label: FAN_LABELS.junchan, fan: hasOpen ? 2 : 3 });
        }
      }

      // Sanshoku Doujun (三色同顺)
      if (seqMelds.length >= 3) {
        var byRank = Object.create(null);
        for (var sq = 0; sq < seqMelds.length; sq++) {
          var st0 = seqMelds[sq].tiles[0];
          var suitIdx = Math.floor(st0 / 9);
          var rk = st0 % 9;
          if (!byRank[rk]) byRank[rk] = 0;
          byRank[rk] |= (1 << suitIdx);
        }
        for (var rKey in byRank) {
          if (byRank[rKey] === 7) {
            fans.push({ key: 'sanshoku', label: FAN_LABELS.sanshoku, fan: hasOpen ? 1 : 2 });
            break;
          }
        }
      }

      // Ittsuu (一气通贯)
      if (seqMelds.length >= 3) {
        var suitMask = [0, 0, 0];
        for (var it = 0; it < seqMelds.length; it++) {
          var it0 = seqMelds[it].tiles[0];
          var su = Math.floor(it0 / 9);
          var rk2 = it0 % 9;
          if (rk2 === 0) suitMask[su] |= 1;
          else if (rk2 === 3) suitMask[su] |= 2;
          else if (rk2 === 6) suitMask[su] |= 4;
        }
        if (suitMask[0] === 7 || suitMask[1] === 7 || suitMask[2] === 7) {
          fans.push({ key: 'ittsuu', label: FAN_LABELS.ittsuu, fan: hasOpen ? 1 : 2 });
        }
      }

      // Chinitsu / Honitsu (清一色 / 混一色)
      if (isChinitsu) {
        fans.push({ key: 'chinitsu', label: FAN_LABELS.chinitsu, fan: hasOpen ? 5 : 6 });
      } else if (isHonitsu) {
        fans.push({ key: 'honitsu', label: FAN_LABELS.honitsu, fan: hasOpen ? 2 : 3 });
      }

      candidates.push(fans);
    }

    // Pick decomposition with the highest Yaku Han
    var bestYakuFans = null;
    var bestYakuHan = 0;
    for (var ci = 0; ci < candidates.length; ci++) {
      var list = candidates[ci];
      var sum = 0;
      for (var fi = 0; fi < list.length; fi++) sum += list[fi].fan;
      if (sum > bestYakuHan) {
        bestYakuHan = sum;
        bestYakuFans = list;
      }
    }

    // Yaku required! (Dora alone CANNOT satisfy the 1-Yaku requirement)
    if (!bestYakuFans || bestYakuHan <= 0) {
      return {
        valid: false,
        noYaku: true,
        totalFan: 0,
        yakuFan: 0,
        doraCount: doraCount,
        fans: [],
        fanKeys: [],
        points: 0,
        tier: ''
      };
    }

    var finalFans = bestYakuFans.slice();
    var isYakuman = bestYakuHan >= 13;
    if (!isYakuman && doraCount > 0) {
      finalFans.push({
        key: 'dora',
        label: doraCount > 1 ? '宝牌×' + doraCount : '宝牌',
        fan: doraCount
      });
    }

    var totalFan = 0;
    var fanKeys = [];
    for (var ff = 0; ff < finalFans.length; ff++) {
      totalFan += finalFans[ff].fan;
      fanKeys.push(finalFans[ff].key);
    }

    var scored = riichiPointsFromHan(totalFan, isDealer);
    return {
      valid: true,
      noYaku: false,
      totalFan: totalFan,
      yakuFan: bestYakuHan,
      doraCount: doraCount,
      fans: finalFans,
      fanKeys: fanKeys,
      points: scored.points,
      tier: scored.tier,
      gangCount: safeMelds.filter(function (x) { return x.type === 'minggang' || x.type === 'angang' || x.type === 'bugang'; }).length
    };
  }

  // ========================================================================= Unified Fan Calculator (All 6 Modes)

  function calcFan(hand14, melds, ctx) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var context = ctx || {};
    var mode = normalizeMode(context.mode);
    var voidSuit = context.voidSuit || null;
    var counts = toCounts34(hand14);

    if (!canShapeHu(counts, safeMelds.length, { mode: mode, voidSuit: voidSuit, melds: safeMelds })) {
      return { valid: false, totalFan: 0, fans: [], fanKeys: [], points: 0 };
    }

    // Riichi has its own authentic Yaku & Dora scoring system
    if (mode === 'riichi') {
      return calcRiichiFanFromCounts(counts, safeMelds, context);
    }

    // Aggregate all tiles (concealed + melds)
    var totalCounts = counts.slice();
    var gangCount = 0;
    var hasOpenMeld = false;
    for (var m = 0; m < safeMelds.length; m++) {
      var meld = safeMelds[m];
      if (meld.type !== 'angang') hasOpenMeld = true;
      if (meld.type === 'minggang' || meld.type === 'angang' || meld.type === 'bugang') {
        gangCount++;
      }
      var mt = meld.tiles || [];
      for (var j = 0; j < mt.length; j++) {
        if (mt[j] >= 0 && mt[j] < 34) totalCounts[mt[j]]++;
      }
    }

    var wildCount = mode === 'hongzhong' ? counts[RED_DRAGON_ID] : 0;
    var suitSet = {};
    var suitCount = 0;
    var hasHonors = false;
    var totalQuads = 0;
    var handQuads = 0;
    for (var id = 0; id < 34; id++) {
      if (mode === 'hongzhong' && id === RED_DRAGON_ID) continue; // Wildcard doesn't break Qingyise
      if (counts[id] === 4) handQuads++;
      if (totalCounts[id] > 0) {
        var s = getTileSuit(id);
        if (s === 'z') {
          hasHonors = true;
        } else if (!suitSet[s]) {
          suitSet[s] = true;
          suitCount++;
        }
        if (totalCounts[id] >= 4) totalQuads++;
      }
    }

    var isQingyise = suitCount === 1 && !hasHonors;
    var isHunyise = suitCount === 1 && hasHonors;
    var is13Orphans = (mode === 'classic' || mode === 'guangdong') && safeMelds.length === 0 && isThirteenOrphans(counts);
    var is4Red = mode === 'hongzhong' && wildCount === 4;
    var is7Pairs = safeMelds.length === 0 && (
      mode === 'hongzhong' ? isSevenPairsWithWild(counts, wildCount) : isSevenPairs(counts)
    );
    var isStdHu = mode === 'hongzhong'
      ? canStandardHuWithWild(counts, safeMelds.length)
      : canStandardHu(counts, safeMelds.length);
    var isPengPeng = isStdHu && (
      mode === 'hongzhong'
        ? canParseAllTripletsWithWild(counts, safeMelds)
        : canParseAllTriplets(counts, safeMelds)
    );

    var fans = [];
    function addFan(key, fan, customLabel) {
      fans.push({
        key: key,
        label: customLabel || FAN_LABELS[key] || key,
        fan: fan
      });
    }

    var hasPattern = false;
    var usedGenCount = 0;

    if (is4Red) {
      addFan('sihongzhong', 4);
      hasPattern = true;
    } else if (is13Orphans) {
      addFan('shisanyao', 8);
      hasPattern = true;
    } else if (is7Pairs) {
      if (isQingyise) {
        addFan('qingqidui', 6);
      } else if (handQuads >= 1) {
        addFan('longqidui', 4);
        usedGenCount = 1;
        if (isHunyise) addFan('hunyise', 2);
      } else {
        addFan('qidui', 2);
        if (isHunyise) addFan('hunyise', 2);
      }
      hasPattern = true;
    } else {
      if (isQingyise && isPengPeng) {
        addFan('qingpeng', 6);
        hasPattern = true;
      } else if (isQingyise) {
        addFan('qingyise', 4);
        hasPattern = true;
      } else if (isPengPeng) {
        addFan('pengpenghu', 2);
        if (isHunyise) addFan('hunyise', 2);
        hasPattern = true;
      } else if (isHunyise) {
        addFan('hunyise', 2);
        hasPattern = true;
      }

      if (mode === 'classic' || mode === 'guangdong') {
        var dTrip = 0;
        var dPair = 0;
        for (var d = 0; d < DRAGON_IDS.length; d++) {
          var dc = totalCounts[DRAGON_IDS[d]];
          if (dc >= 3) dTrip++;
          else if (dc === 2) dPair++;
        }
        if (dTrip === 3) {
          addFan('dasanyuan', 4);
          hasPattern = true;
        } else if (dTrip === 2 && dPair === 1) {
          addFan('xiaosanyuan', 3);
          hasPattern = true;
        }
      }

      if (!hasOpenMeld && !is13Orphans) {
        addFan('menqing', 1);
        hasPattern = true;
      }
    }

    if (mode === 'hongzhong' && wildCount === 0) {
      addFan('wuhongzhong', 1);
      hasPattern = true;
    }

    var extraGen = Math.max(0, totalQuads - usedGenCount);
    if (extraGen > 0) {
      addFan('gen', extraGen, extraGen > 1 ? '根/杠×' + extraGen : '根/杠');
      hasPattern = true;
    }

    if (context.isTianhu) {
      addFan('tianhu', 6);
      hasPattern = true;
    } else if (context.isDihu) {
      addFan('dihu', 6);
      hasPattern = true;
    }
    if (context.isZimo) addFan('zimo', 1);
    if (context.isGangShangHua) addFan('gangshangkaihua', 1);
    if (context.isHaidi) addFan('haidilaoyue', 1);
    if (context.isQiangGang) addFan('qiangganghu', 1);

    if (!hasPattern && fans.length === 0) {
      addFan('pinghu', 1);
    } else if (!hasPattern) {
      fans.unshift({ key: 'pinghu', label: FAN_LABELS.pinghu, fan: 1 });
    }

    var totalFan = 0;
    var fanKeys = [];
    for (var f = 0; f < fans.length; f++) {
      totalFan += fans[f].fan;
      fanKeys.push(fans[f].key);
    }
    totalFan = Math.max(1, totalFan);

    var baseUnit = 100;
    var exp = Math.min(totalFan - 1, 7);
    var points = baseUnit * Math.pow(2, exp);

    return {
      valid: true,
      totalFan: totalFan,
      fans: fans,
      fanKeys: fanKeys,
      points: points,
      gangCount: gangCount
    };
  }

  // ========================================================================= Ting & Furiten Solver

  function getCandidateTileIds(mode, voidSuit) {
    var m = normalizeMode(mode);
    var out = [];
    if (isSichuanFamily(m)) {
      for (var i = 0; i < 27; i++) {
        if (voidSuit && getTileSuit(i) === voidSuit) continue;
        out.push(i);
      }
      return out;
    }
    if (m === 'hongzhong') {
      for (var j = 0; j < 27; j++) out.push(j);
      out.push(RED_DRAGON_ID);
      return out;
    }
    for (var k = 0; k < 34; k++) out.push(k);
    return out;
  }

  function getTingTiles(hand13, melds, opts) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var options = opts || {};
    var mode = normalizeMode(options.mode);
    var voidSuit = options.voidSuit || null;
    var expectedLen = (4 - safeMelds.length) * 3 + 1;
    if (!hand13 || hand13.length !== expectedLen) return [];

    var counts = toCounts34(hand13);
    if (isSichuanFamily(mode) && voidSuit && hasVoidInCounts(counts, voidSuit)) {
      return [];
    }
    if (isSichuanFamily(mode) && voidSuit && hasVoidInMelds(safeMelds, voidSuit)) {
      return [];
    }

    var candidates = getCandidateTileIds(mode, voidSuit);
    var results = [];
    for (var idx = 0; idx < candidates.length; idx++) {
      var tile = candidates[idx];
      if (counts[tile] >= 4) continue;
      counts[tile]++;
      if (canShapeHu(counts, safeMelds.length, { mode: mode, voidSuit: voidSuit, melds: safeMelds })) {
        var hand14 = hand13.concat([tile]);
        if (mode === 'riichi') {
          var ronRes = calcRiichiFanFromCounts(counts, safeMelds, {
            isZimo: false,
            isRiichi: Boolean(options.isRiichi || options.forRiichi),
            isIppatsu: Boolean(options.isIppatsu),
            seatWind: options.seatWind,
            roundWind: options.roundWind,
            doraIndicators: options.doraIndicators,
            winTile: tile
          });
          var tsumoRes = calcRiichiFanFromCounts(counts, safeMelds, {
            isZimo: true,
            isRiichi: Boolean(options.isRiichi || options.forRiichi),
            isIppatsu: Boolean(options.isIppatsu),
            seatWind: options.seatWind,
            roundWind: options.roundWind,
            doraIndicators: options.doraIndicators,
            winTile: tile
          });
          var bestRes = ronRes.valid ? ronRes : tsumoRes;
          results.push({
            tile: tile,
            code: idToCode(tile),
            maxFan: bestRes.valid ? bestRes.totalFan : 0,
            hasYakuOnRon: ronRes.valid,
            hasYakuOnTsumo: tsumoRes.valid,
            fanLabels: bestRes.valid ? bestRes.fans.map(function (x) { return x.label; }) : ['无役(需立直/自摸)']
          });
        } else {
          var res = calcFan(hand14, safeMelds, {
            mode: mode,
            voidSuit: voidSuit,
            isZimo: false,
            winTile: tile
          });
          results.push({
            tile: tile,
            code: idToCode(tile),
            maxFan: res.totalFan,
            fanLabels: res.fans.map(function (x) { return x.label; })
          });
        }
      }
      counts[tile]--;
    }
    return results;
  }

  function isFuriten(hand13, melds, ownDiscards, opts) {
    var options = opts || {};
    if (normalizeMode(options.mode || 'riichi') !== 'riichi') return false;
    if (!Array.isArray(ownDiscards) || ownDiscards.length === 0) return false;
    var waits = getTingTiles(hand13, melds, Object.assign({}, options, { mode: 'riichi' }));
    if (waits.length === 0) return false;
    var disSet = Object.create(null);
    for (var i = 0; i < ownDiscards.length; i++) disSet[ownDiscards[i]] = true;
    for (var w = 0; w < waits.length; w++) {
      if (disSet[waits[w].tile]) return true;
    }
    return false;
  }

  function getDiscardTingMap(hand14, melds, opts) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var expectedLen = (4 - safeMelds.length) * 3 + 2;
    var out = Object.create(null);
    if (!hand14 || hand14.length !== expectedLen) return out;

    var seen = Object.create(null);
    for (var i = 0; i < hand14.length; i++) {
      var candidate = hand14[i];
      if (seen[candidate]) continue;
      seen[candidate] = true;
      var rem = hand14.slice();
      rem.splice(i, 1);
      var waits = getTingTiles(rem, safeMelds, opts);
      if (waits.length > 0) {
        out[candidate] = waits;
      }
    }
    return out;
  }

  function getRiichiDiscardOptions(hand14, melds, opts) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var options = opts || {};
    if (normalizeMode(options.mode || 'riichi') !== 'riichi') return [];
    if (options.isRiichi) return [];
    if (hasOpenMeldIn(safeMelds)) return [];
    if (typeof options.score === 'number' && options.score < 1000) return [];
    if (typeof options.wallLeft === 'number' && options.wallLeft < 4) return [];

    var expectedLen = (4 - safeMelds.length) * 3 + 2;
    if (!hand14 || hand14.length !== expectedLen) return [];

    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < hand14.length; i++) {
      var tile = hand14[i];
      if (seen[tile]) continue;
      seen[tile] = true;
      var rem = hand14.slice();
      rem.splice(i, 1);
      var waits = getTingTiles(rem, safeMelds, Object.assign({}, options, { mode: 'riichi', forRiichi: true }));
      if (waits.length > 0) {
        out.push(tile);
      }
    }
    return out;
  }

  // ========================================================================= Legal Calls & Self Actions

  function getCallOptions(hand, melds, discardTile, fromSeat, mySeat, mode, voidSuit, wallLeft, extraOpts) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var mMode = normalizeMode(mode);
    var meta = getModeMeta(mMode);
    var extra = extraOpts || {};
    var counts = toCounts34(hand);
    var remWall = typeof wallLeft === 'number' ? wallLeft : 1;

    var res = {
      hu: false,
      gang: false,
      peng: false,
      chi: [],
      furitenBlocked: false,
      noYakuBlocked: false
    };

    if (discardTile < 0 || discardTile >= 34) return res;
    if (isSichuanFamily(mMode) && discardTile >= 27) return res;
    if (mMode === 'hongzhong' && discardTile >= 27 && discardTile !== RED_DRAGON_ID) return res;

    // 1. Hu check
    if (counts[discardTile] < 4) {
      counts[discardTile]++;
      if (mMode === 'riichi') {
        if (canShapeHu(counts, safeMelds.length, { mode: 'riichi', melds: safeMelds })) {
          var fur = isFuriten(hand, safeMelds, extra.ownDiscards || [], { mode: 'riichi' });
          if (fur) {
            res.furitenBlocked = true;
            res.hu = false;
          } else {
            var rCheck = calcRiichiFanFromCounts(counts, safeMelds, {
              isZimo: false,
              isRiichi: Boolean(extra.isRiichi),
              isIppatsu: Boolean(extra.isIppatsu),
              isQiangGang: Boolean(extra.isQiangGang),
              isHaidi: remWall === 0,
              seatWind: extra.seatWind,
              roundWind: extra.roundWind,
              doraIndicators: extra.doraIndicators,
              winTile: discardTile
            });
            if (rCheck.valid) {
              res.hu = true;
            } else {
              res.noYakuBlocked = true;
            }
          }
        }
      } else {
        res.hu = canShapeHu(counts, safeMelds.length, { mode: mMode, voidSuit: voidSuit || null, melds: safeMelds });
      }
      counts[discardTile]--;
    }

    // Locked hand (xueliu after first Hu OR riichi after Riichi declaration) -> ONLY Hu is legal!
    if ((mMode === 'xueliu' && extra.lockedHu) || (mMode === 'riichi' && extra.isRiichi)) {
      return res;
    }

    // In Sichuan/Xueliu do not Peng/Gang void suit; in Hongzhong never Peng/Gang wildcard 红中
    var blockedByVoid = isVoidTile(discardTile, mMode, voidSuit);
    var blockedWild = isWildcardTile(discardTile, mMode);

    // 2. Minggang (Point Kong)
    if (!blockedByVoid && !blockedWild && counts[discardTile] >= 3 && remWall > 0) {
      res.gang = true;
    }

    // 3. Peng
    if (!blockedByVoid && !blockedWild && counts[discardTile] >= 2) {
      res.peng = true;
    }

    // 4. Chi (classic & riichi ONLY, from left neighbor)
    if (meta.hasChi && ((fromSeat + 1) % 4 === mySeat) && discardTile < 27) {
      var rank = getTileRank(discardTile);
      if (rank >= 3 && counts[discardTile - 2] >= 1 && counts[discardTile - 1] >= 1) {
        res.chi.push([discardTile - 2, discardTile - 1]);
      }
      if (rank >= 2 && rank <= 8 && counts[discardTile - 1] >= 1 && counts[discardTile + 1] >= 1) {
        res.chi.push([discardTile - 1, discardTile + 1]);
      }
      if (rank <= 7 && counts[discardTile + 1] >= 1 && counts[discardTile + 2] >= 1) {
        res.chi.push([discardTile + 1, discardTile + 2]);
      }
    }

    return res;
  }

  function sameWaitSet(waitsA, waitsB) {
    if (waitsA.length !== waitsB.length) return false;
    for (var i = 0; i < waitsA.length; i++) {
      if (waitsA[i].tile !== waitsB[i].tile) return false;
    }
    return true;
  }

  function getSelfTurnActions(hand14, melds, opts) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var expectedLen = (4 - safeMelds.length) * 3 + 2;
    if (!Array.isArray(hand14) || hand14.length !== expectedLen) {
      return {
        zimo: false,
        angang: [],
        bugang: [],
        riichiDiscards: [],
        canRiichi: false
      };
    }
    var options = opts || {};
    var mode = normalizeMode(options.mode);
    var voidSuit = options.voidSuit || null;
    var wallLeft = typeof options.wallLeft === 'number' ? options.wallLeft : 1;
    var counts = toCounts34(hand14);

    var zimo = false;
    if (mode === 'riichi') {
      if (canShapeHu(counts, safeMelds.length, { mode: 'riichi', melds: safeMelds })) {
        var rRes = calcRiichiFanFromCounts(counts, safeMelds, {
          isZimo: true,
          isRiichi: Boolean(options.isRiichi),
          isIppatsu: Boolean(options.isIppatsu),
          isGangShangHua: Boolean(options.isGangShangHua),
          isHaidi: wallLeft === 0,
          isTianhu: Boolean(options.isTianhu),
          isDihu: Boolean(options.isDihu),
          seatWind: options.seatWind,
          roundWind: options.roundWind,
          doraIndicators: options.doraIndicators,
          winTile: typeof options.drawnTile === 'number' ? options.drawnTile : -1
        });
        zimo = rRes.valid;
      }
    } else {
      zimo = canShapeHu(counts, safeMelds.length, { mode: mode, voidSuit: voidSuit, melds: safeMelds });
    }

    var angang = [];
    var bugang = [];
    var isLockedXueliu = mode === 'xueliu' && Boolean(options.lockedHu);
    var isRiichiLocked = mode === 'riichi' && Boolean(options.isRiichi);

    if (wallLeft > 0) {
      var candIds = getCandidateTileIds(mode, voidSuit);
      for (var idx = 0; idx < candIds.length; idx++) {
        var id = candIds[idx];
        if (isWildcardTile(id, mode)) continue; // Never AnGang 红中 in hongzhong mode!
        if (counts[id] === 4) {
          if (isLockedXueliu) {
            // Only allow AnGang if removing the 4 copies + adding angang meld STILL stays in Tenpai!
            var remH = hand14.filter(function (x) { return x !== id; });
            var nextM = safeMelds.concat([{ type: 'angang', tiles: [id, id, id, id] }]);
            var waitsAfter = getTingTiles(remH, nextM, { mode: 'xueliu', voidSuit: voidSuit });
            if (waitsAfter.length > 0) angang.push(id);
          } else if (isRiichiLocked) {
            // In Riichi, concealed kong after Riichi only allowed on drawn tile if waits stay identical
            if (typeof options.drawnTile === 'number' && id === options.drawnTile) {
              var beforeH = hand14.slice();
              var di = beforeH.lastIndexOf(options.drawnTile);
              if (di >= 0) beforeH.splice(di, 1);
              var waitsBefore = getTingTiles(beforeH, safeMelds, { mode: 'riichi', isRiichi: true });
              var remR = hand14.filter(function (x) { return x !== id; });
              var nextMR = safeMelds.concat([{ type: 'angang', tiles: [id, id, id, id] }]);
              var waitsAfterR = getTingTiles(remR, nextMR, { mode: 'riichi', isRiichi: true });
              if (waitsAfterR.length > 0 && sameWaitSet(waitsBefore, waitsAfterR)) {
                angang.push(id);
              }
            }
          } else {
            angang.push(id);
          }
        }
      }

      if (!isRiichiLocked) {
        for (var m = 0; m < safeMelds.length; m++) {
          if (safeMelds[m].type === 'peng' && safeMelds[m].tiles && safeMelds[m].tiles.length > 0) {
            var pt = safeMelds[m].tiles[0];
            if (isVoidTile(pt, mode, voidSuit) || isWildcardTile(pt, mode)) continue;
            if (counts[pt] >= 1) {
              if (isLockedXueliu) {
                if (typeof options.drawnTile === 'number' && pt === options.drawnTile) {
                  var remB = hand14.slice();
                  var bi = remB.lastIndexOf(pt);
                  if (bi >= 0) remB.splice(bi, 1);
                  if (getTingTiles(remB, safeMelds, { mode: 'xueliu', voidSuit: voidSuit }).length > 0) {
                    bugang.push(pt);
                  }
                }
              } else {
                bugang.push(pt);
              }
            }
          }
        }
      }
    }

    var riichiDiscards = mode === 'riichi'
      ? getRiichiDiscardOptions(hand14, safeMelds, options)
      : [];

    return {
      zimo: zimo,
      angang: angang,
      bugang: bugang,
      riichiDiscards: riichiDiscards,
      canRiichi: riichiDiscards.length > 0
    };
  }

  // ========================================================================= Smart Cat AI (6-Mode Aware)

  function chooseAiDingque(hand13) {
    var counts = toCounts34(hand13);
    var suits = [
      { key: 'w', start: 0 },
      { key: 't', start: 9 },
      { key: 'b', start: 18 }
    ];
    var bestSuit = 'w';
    var lowestScore = Infinity;

    for (var s = 0; s < suits.length; s++) {
      var st = suits[s].start;
      var score = 0;
      for (var i = 0; i < 9; i++) {
        var c = counts[st + i];
        if (c === 0) continue;
        score += c * 10;
        if (c === 2) score += 7;
        if (c >= 3) score += 18;
        if (i < 8 && counts[st + i + 1] > 0) score += 5;
        if (i < 7 && counts[st + i + 2] > 0) score += 2.5;
        if (i >= 2 && i <= 6) score += c * 1.2;
      }
      if (score < lowestScore) {
        lowestScore = score;
        bestSuit = suits[s].key;
      }
    }
    return bestSuit;
  }

  function scoreSuitShape(arr) {
    var bestMelds = 0;
    var bestProtos = 0;
    var bestWeight = -1;

    function dfs(idx, melds, protos) {
      while (idx < 9 && arr[idx] === 0) idx++;
      if (idx >= 9) {
        var w = melds * 30 + protos * 11;
        if (w > bestWeight) {
          bestWeight = w;
          bestMelds = melds;
          bestProtos = protos;
        }
        return;
      }
      var acted = false;
      if (arr[idx] >= 3) {
        arr[idx] -= 3;
        dfs(idx, melds + 1, protos);
        arr[idx] += 3;
        acted = true;
      }
      if (idx <= 6 && arr[idx] >= 1 && arr[idx + 1] >= 1 && arr[idx + 2] >= 1) {
        arr[idx]--; arr[idx + 1]--; arr[idx + 2]--;
        dfs(idx, melds + 1, protos);
        arr[idx]++; arr[idx + 1]++; arr[idx + 2]++;
        acted = true;
      }
      if (arr[idx] >= 2) {
        arr[idx] -= 2;
        dfs(idx, melds, protos + 1);
        arr[idx] += 2;
        acted = true;
      }
      if (idx <= 7 && arr[idx] >= 1 && arr[idx + 1] >= 1) {
        arr[idx]--; arr[idx + 1]--;
        dfs(idx, melds, protos + 1);
        arr[idx]++; arr[idx + 1]++;
        acted = true;
      }
      if (idx <= 6 && arr[idx] >= 1 && arr[idx + 2] >= 1) {
        arr[idx]--; arr[idx + 2]--;
        dfs(idx, melds, protos + 1);
        arr[idx]++; arr[idx + 2]++;
        acted = true;
      }
      if (!acted || arr[idx] === 1) {
        var saved = arr[idx];
        arr[idx] = 0;
        dfs(idx + 1, melds, protos);
        arr[idx] = saved;
      }
    }
    dfs(0, 0, 0);
    return { melds: bestMelds, protos: bestProtos };
  }

  function evaluateHand13(hand13, melds, ctx) {
    var safeMelds = Array.isArray(melds) ? melds : [];
    var context = ctx || {};
    var mode = normalizeMode(context.mode);
    var voidSuit = context.voidSuit || null;
    var visible = context.visibleCounts || null;
    var counts = toCounts34(hand13);

    // 1. Check Ting first — huge priority!
    var waits = getTingTiles(hand13, safeMelds, {
      mode: mode,
      voidSuit: voidSuit,
      isRiichi: Boolean(context.isRiichi),
      seatWind: context.seatWind,
      roundWind: context.roundWind,
      doraIndicators: context.doraIndicators
    });
    if (waits.length > 0) {
      var liveOuts = 0;
      var bestFan = 1;
      var yakuWaits = 0;
      for (var w = 0; w < waits.length; w++) {
        var rem = visible ? Math.max(0, 4 - (visible[waits[w].tile] || 0)) : 3;
        liveOuts += rem;
        if (waits[w].maxFan > bestFan) bestFan = waits[w].maxFan;
        if (mode !== 'riichi' || waits[w].hasYakuOnRon || waits[w].hasYakuOnTsumo) yakuWaits++;
      }
      // In Riichi, avoid Furiten or zero-yaku open Ting if another Ting exists
      var riichiBonus = 0;
      if (mode === 'riichi') {
        if (yakuWaits > 0) riichiBonus += 450;
        if (isFuriten(hand13, safeMelds, context.ownDiscards || [], { mode: 'riichi' })) riichiBonus -= 400;
      }
      return 10000 + liveOuts * 180 + waits.length * 60 + bestFan * 95 + riichiBonus;
    }

    // 2. Standard meld/proto structure score
    var totalMelds = safeMelds.length;
    var totalProtos = 0;
    var pairs = 0;
    for (var s = 0; s < 3; s++) {
      var st = s * 9;
      var sub = [
        counts[st], counts[st + 1], counts[st + 2],
        counts[st + 3], counts[st + 4], counts[st + 5],
        counts[st + 6], counts[st + 7], counts[st + 8]
      ];
      var res = scoreSuitShape(sub);
      totalMelds += res.melds;
      totalProtos += res.protos;
    }
    for (var h = 27; h < 34; h++) {
      if (mode === 'hongzhong' && h === RED_DRAGON_ID) continue;
      if (counts[h] >= 3) totalMelds++;
      else if (counts[h] === 2) { totalProtos++; pairs++; }
    }
    for (var id = 0; id < 27; id++) {
      if (counts[id] >= 2) pairs++;
    }

    var cappedProtos = Math.min(totalProtos, Math.max(0, 5 - totalMelds));
    var score = totalMelds * 260 + cappedProtos * 92 + (pairs > 0 ? 45 : 0);

    // Huge value for keeping 红中 wildcards in hongzhong mode!
    if (mode === 'hongzhong' && counts[RED_DRAGON_ID] > 0) {
      score += counts[RED_DRAGON_ID] * 420;
    }

    // Dora value in Riichi mode
    if (mode === 'riichi' && Array.isArray(context.doraIndicators)) {
      var doraHeld = countDoraInHand(counts, context.doraIndicators);
      score += doraHeld * 55;
    }

    // Seven pairs potential when no open melds
    if (safeMelds.length === 0) {
      var pairSlots = 0;
      for (var p = 0; p < 34; p++) {
        if (mode === 'hongzhong' && p === RED_DRAGON_ID) continue;
        if (counts[p] >= 2) pairSlots++;
        if (mode !== 'riichi' && counts[p] === 4) pairSlots++;
      }
      if (mode === 'hongzhong') pairSlots += counts[RED_DRAGON_ID];
      if (pairSlots >= 4) {
        score = Math.max(score, pairSlots * 185 + 120);
      }
    }

    // Suit concentration bonus
    var suitTotals = { w: 0, t: 0, b: 0 };
    for (var t = 0; t < hand13.length; t++) {
      var su = getTileSuit(hand13[t]);
      if (su !== 'z') suitTotals[su]++;
    }
    for (var m = 0; m < safeMelds.length; m++) {
      var mt = safeMelds[m].tiles || [];
      if (mt.length > 0) {
        var ms = getTileSuit(mt[0]);
        if (ms !== 'z') suitTotals[ms] += 3;
      }
    }
    var maxSuit = Math.max(suitTotals.w, suitTotals.t, suitTotals.b);
    if (maxSuit >= 9) score += (maxSuit - 8) * 38;

    // Shape connectivity & center-tile value
    for (var k = 0; k < 34; k++) {
      var c = counts[k];
      if (c === 0) continue;
      if (mode === 'hongzhong' && k === RED_DRAGON_ID) continue;
      if (k >= 27) {
        if (c === 1) score -= 24;
        else if (c === 2 && (k >= 31 || k === 27 || k === context.seatWind)) score += 20;
      } else {
        var r = getTileRank(k);
        var hasNear = (r > 1 && counts[k - 1] > 0) || (r < 9 && counts[k + 1] > 0);
        if (c === 1 && !hasNear) {
          score -= (r === 1 || r === 9) ? 18 : 6;
        }
        if (r >= 3 && r <= 7) score += c * 4;
      }
    }

    return score;
  }

  function chooseAiDiscard(hand14, melds, ctx) {
    var context = ctx || {};
    var mode = normalizeMode(context.mode);
    var voidSuit = context.voidSuit || null;
    var safeSet = context.safeTiles || null;
    var dangerLevel = context.dangerLevel || 0;

    if (!hand14 || hand14.length === 0) return -1;

    // Locked hand in Xueliu or Riichi -> must discard drawnTile!
    if ((mode === 'xueliu' && context.lockedHu) || (mode === 'riichi' && context.isRiichi)) {
      if (typeof context.drawnTile === 'number' && hand14.indexOf(context.drawnTile) >= 0) {
        return context.drawnTile;
      }
      return hand14[hand14.length - 1];
    }

    var candidates = [];
    var seen = Object.create(null);

    // 1. Sichuan / Xueliu strict priority: discard void-suit tiles first
    if (isSichuanFamily(mode) && voidSuit) {
      for (var v = 0; v < hand14.length; v++) {
        if (getTileSuit(hand14[v]) === voidSuit && !seen[hand14[v]]) {
          seen[hand14[v]] = true;
          candidates.push(hand14[v]);
        }
      }
    }

    // 2. Hongzhong strict protection: NEVER discard 红中 (31) if any non-wildcard exists!
    if (candidates.length === 0 && mode === 'hongzhong') {
      for (var hz = 0; hz < hand14.length; hz++) {
        if (hand14[hz] !== RED_DRAGON_ID && !seen[hand14[hz]]) {
          seen[hand14[hz]] = true;
          candidates.push(hand14[hz]);
        }
      }
    }

    if (candidates.length === 0) {
      for (var i = 0; i < hand14.length; i++) {
        if (!seen[hand14[i]]) {
          seen[hand14[i]] = true;
          candidates.push(hand14[i]);
        }
      }
    }

    var bestTile = candidates[0];
    var bestScore = -Infinity;

    for (var c = 0; c < candidates.length; c++) {
      var tile = candidates[c];
      var rem = hand14.slice();
      var idx = rem.indexOf(tile);
      rem.splice(idx, 1);

      var val = evaluateHand13(rem, melds, context);

      if (dangerLevel > 0 && safeSet && safeSet[tile]) {
        val += dangerLevel * 28;
      }
      if (mode === 'hongzhong' && tile === RED_DRAGON_ID) {
        val -= 99999; // Absolute safeguard
      }
      if (tile >= 27 && !isWildcardTile(tile, mode)) val += 3;
      else if (tile < 27) {
        var r = getTileRank(tile);
        if (r === 1 || r === 9) val += 2;
      }

      if (val > bestScore) {
        bestScore = val;
        bestTile = tile;
      }
    }

    return bestTile;
  }

  function chooseAiClaim(hand13, melds, options, discardTile, ctx) {
    var context = ctx || {};
    var mode = normalizeMode(context.mode);
    var safeMelds = Array.isArray(melds) ? melds : [];

    // 1. Always Hu!
    if (options.hu) {
      return { action: 'hu' };
    }

    // In Riichi, avoid opening a closed hand unless gaining a clear Yakuhai / Tanyao / Flush Yaku
    var isRiichiClosed = mode === 'riichi' && !hasOpenMeldIn(safeMelds);
    var isRiichiValueHonor = mode === 'riichi' && (
      discardTile === 31 || discardTile === 32 || discardTile === 33 ||
      discardTile === 27 || discardTile === context.seatWind
    );

    var baseScore = evaluateHand13(hand13, safeMelds, context);

    // 2. Minggang (Point Kong)
    if (options.gang) {
      if (isRiichiClosed && !isRiichiValueHonor) {
        // Preserve Menzenchin for Riichi!
      } else {
        var afterGang = hand13.slice();
        for (var g = 0; g < 3; g++) {
          var gi = afterGang.indexOf(discardTile);
          if (gi >= 0) afterGang.splice(gi, 1);
        }
        var gangMelds = safeMelds.concat([{ type: 'minggang', tiles: [discardTile, discardTile, discardTile, discardTile] }]);
        if (isSichuanFamily(mode) || baseScore < 10000 || getTingTiles(afterGang, gangMelds, context).length > 0) {
          return { action: 'gang' };
        }
      }
    }

    // 3. Peng
    if (options.peng) {
      if (isRiichiClosed && !isRiichiValueHonor) {
        // Only open closed Riichi hand on non-Yakuhai if hand is pure Tanyao and already strong
        var allSimplesHand = !isTerminalOrHonor(discardTile);
        for (var ts = 0; ts < hand13.length && allSimplesHand; ts++) {
          if (isTerminalOrHonor(hand13[ts])) allSimplesHand = false;
        }
        if (!allSimplesHand) {
          return { action: 'pass' };
        }
      }
      var afterPeng = hand13.slice();
      for (var p = 0; p < 2; p++) {
        var pi = afterPeng.indexOf(discardTile);
        if (pi >= 0) afterPeng.splice(pi, 1);
      }
      var pengMelds = safeMelds.concat([{ type: 'peng', tiles: [discardTile, discardTile, discardTile] }]);
      var bestDis = chooseAiDiscard(afterPeng, pengMelds, context);
      var remAfterDis = afterPeng.slice();
      var di = remAfterDis.indexOf(bestDis);
      if (di >= 0) remAfterDis.splice(di, 1);
      var pengScore = evaluateHand13(remAfterDis, pengMelds, context);

      var isDragon = discardTile >= 31;
      if (isRiichiValueHonor || (mode !== 'riichi' && isDragon) || pengScore >= baseScore + (mode === 'riichi' ? 140 : 65)) {
        return { action: 'peng' };
      }
    }

    // 4. Chi (classic & riichi only)
    if (options.chi && options.chi.length > 0) {
      if (isRiichiClosed) {
        // In Riichi, keep hand closed for Riichi/Pinfu/Tsumo unless already open!
        return { action: 'pass' };
      }
      var bestCombo = null;
      var bestChiScore = baseScore + 115;
      for (var ci = 0; ci < options.chi.length; ci++) {
        var combo = options.chi[ci];
        var afterChi = hand13.slice();
        var i0 = afterChi.indexOf(combo[0]);
        if (i0 < 0) continue;
        afterChi.splice(i0, 1);
        var i1 = afterChi.indexOf(combo[1]);
        if (i1 < 0) continue;
        afterChi.splice(i1, 1);

        var seq = [combo[0], combo[1], discardTile].sort(function (a, b) { return a - b; });
        var chiMelds = safeMelds.concat([{ type: 'chi', tiles: seq }]);
        var cDis = chooseAiDiscard(afterChi, chiMelds, context);
        var remChi = afterChi.slice();
        var cdi = remChi.indexOf(cDis);
        if (cdi >= 0) remChi.splice(cdi, 1);
        var chiScore = evaluateHand13(remChi, chiMelds, context);
        if (chiScore > bestChiScore) {
          bestChiScore = chiScore;
          bestCombo = combo;
        }
      }
      if (bestCombo) {
        return { action: 'chi', combo: bestCombo };
      }
    }

    return { action: 'pass' };
  }

  function chooseAiSelfAction(hand14, melds, selfOpts, ctx) {
    if (selfOpts.zimo) return { action: 'zimo' };
    var context = ctx || {};
    var mode = normalizeMode(context.mode);
    var safeMelds = Array.isArray(melds) ? melds : [];

    // In Riichi: declare Riichi whenever eligible! Pick the Riichi discard with the best wait count!
    if (mode === 'riichi' && selfOpts.canRiichi && selfOpts.riichiDiscards && selfOpts.riichiDiscards.length > 0) {
      var bestR = selfOpts.riichiDiscards[0];
      var bestRScore = -Infinity;
      for (var i = 0; i < selfOpts.riichiDiscards.length; i++) {
        var cand = selfOpts.riichiDiscards[i];
        var rem = hand14.slice();
        var idx = rem.indexOf(cand);
        if (idx >= 0) rem.splice(idx, 1);
        var sc = evaluateHand13(rem, safeMelds, Object.assign({}, context, { isRiichi: true }));
        if (sc > bestRScore) {
          bestRScore = sc;
          bestR = cand;
        }
      }
      return { action: 'riichi', tile: bestR };
    }

    if (selfOpts.angang && selfOpts.angang.length > 0) {
      return { action: 'angang', tile: selfOpts.angang[0] };
    }
    if (selfOpts.bugang && selfOpts.bugang.length > 0) {
      var wallLeft = typeof context.wallLeft === 'number' ? context.wallLeft : 20;
      if (isSichuanFamily(mode) || wallLeft > 12) {
        return { action: 'bugang', tile: selfOpts.bugang[0] };
      }
    }
    return { action: 'discard' };
  }

  // ========================================================================= Wall-Exhaustion Settlement

  function settleChaDaJiao(seats, mode) {
    var m = normalizeMode(mode);
    var deltas = [0, 0, 0, 0];
    var details = [];
    if (!isSichuanFamily(m)) return { deltas: deltas, details: details, tingSeats: [], nonTingSeats: [] };

    var active = [];
    for (var s = 0; s < 4; s++) {
      var hasWon = m === 'xueliu' ? (seats[s].huCount > 0 || seats[s].won) : Boolean(seats[s].won);
      if (!hasWon) active.push(s);
    }
    if (active.length < 2) return { deltas: deltas, details: details, tingSeats: [], nonTingSeats: [] };

    var tingInfo = [];
    var nonTing = [];
    for (var i = 0; i < active.length; i++) {
      var seatIdx = active[i];
      var st = seats[seatIdx];
      var waits = getTingTiles(st.hand, st.melds, { mode: m, voidSuit: st.voidSuit });
      if (waits.length > 0) {
        var maxFan = 1;
        for (var w = 0; w < waits.length; w++) {
          if (waits[w].maxFan > maxFan) maxFan = waits[w].maxFan;
        }
        var pts = 100 * Math.pow(2, Math.min(maxFan - 1, 7));
        tingInfo.push({ seat: seatIdx, maxFan: maxFan, points: pts, waits: waits });
      } else {
        nonTing.push(seatIdx);
      }
    }

    if (tingInfo.length > 0 && nonTing.length > 0) {
      for (var t = 0; t < tingInfo.length; t++) {
        var ti = tingInfo[t];
        for (var n = 0; n < nonTing.length; n++) {
          var loser = nonTing[n];
          deltas[loser] -= ti.points;
          deltas[ti.seat] += ti.points;
          details.push({
            from: loser,
            to: ti.seat,
            fan: ti.maxFan,
            points: ti.points
          });
        }
      }
    }

    return {
      deltas: deltas,
      details: details,
      tingSeats: tingInfo.map(function (x) { return x.seat; }),
      nonTingSeats: nonTing
    };
  }

  function settleRiichiDraw(seats) {
    var deltas = [0, 0, 0, 0];
    var tingSeats = [];
    var nonTingSeats = [];
    for (var s = 0; s < 4; s++) {
      var st = seats[s];
      var waits = getTingTiles(st.hand, st.melds, { mode: 'riichi', isRiichi: Boolean(st.riichi) });
      if (waits.length > 0) tingSeats.push(s);
      else nonTingSeats.push(s);
    }
    if (tingSeats.length > 0 && tingSeats.length < 4) {
      var gain = Math.round(3000 / tingSeats.length);
      var loss = Math.round(3000 / nonTingSeats.length);
      for (var t = 0; t < tingSeats.length; t++) deltas[tingSeats[t]] = gain;
      for (var n = 0; n < nonTingSeats.length; n++) deltas[nonTingSeats[n]] = -loss;
    }
    return {
      deltas: deltas,
      details: [],
      tingSeats: tingSeats,
      nonTingSeats: nonTingSeats
    };
  }

  return {
    TILE_CODES: TILE_CODES,
    SUIT_NAMES: SUIT_NAMES,
    FAN_LABELS: FAN_LABELS,
    MODE_LIST: MODE_LIST,
    MODES: MODES,
    RED_DRAGON_ID: RED_DRAGON_ID,
    normalizeMode: normalizeMode,
    getModeMeta: getModeMeta,
    isSichuanFamily: isSichuanFamily,
    isWildcardTile: isWildcardTile,
    idToCode: idToCode,
    codeToId: codeToId,
    getTileSuit: getTileSuit,
    getTileRank: getTileRank,
    getTileLabel: getTileLabel,
    getTileShort: getTileShort,
    isVoidTile: isVoidTile,
    sortHand: sortHand,
    toCounts34: toCounts34,
    createWall: createWall,
    getDoraTile: getDoraTile,
    isBonusHit: isBonusHit,
    drawBonusTiles: drawBonusTiles,
    canShapeHu: canShapeHu,
    canHu: canHu,
    isSevenPairs: isSevenPairs,
    isRiichiSevenPairs: isRiichiSevenPairs,
    isSevenPairsWithWild: isSevenPairsWithWild,
    isThirteenOrphans: isThirteenOrphans,
    canParseAllTriplets: canParseAllTriplets,
    findStandardDecompositions: findStandardDecompositions,
    calcFan: calcFan,
    getTingTiles: getTingTiles,
    isFuriten: isFuriten,
    getDiscardTingMap: getDiscardTingMap,
    getRiichiDiscardOptions: getRiichiDiscardOptions,
    getCallOptions: getCallOptions,
    getSelfTurnActions: getSelfTurnActions,
    chooseAiDingque: chooseAiDingque,
    chooseAiDiscard: chooseAiDiscard,
    chooseAiClaim: chooseAiClaim,
    chooseAiSelfAction: chooseAiSelfAction,
    settleChaDaJiao: settleChaDaJiao,
    settleRiichiDraw: settleRiichiDraw
  };
});
