/*!
 * 四猫飞车 · True 3D 5-Track Spline, Boost Pads, Drift/CWW/WCW Physics & QQ-Speed Item Mode Engine
 * Maps: 《老街喵工地》 / 《喵十一城》 / 《秋喵山》 / 《秋之喵语》 / 《喵华城》
 * KuroCat Official Skill (KCS-CAT-BOX-GP) · MIT License
 *
 * Pure deterministic UMD module (Browser `window.CatBoxGpEngine` + Node CommonJS).
 * Zero network APIs, zero forbidden browser storage, strict phase-accumulated oscillations.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CatBoxGpEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var TAU = Math.PI * 2;
  var MAX_N2O_TANKS = 2;

  // Authentic QQ-Speed arcade speed scale (m/s internal -> display km/h):
  // ~56 m/s -> 228 km/h base cruise, ~74 m/s -> 302 km/h double boost,
  // ~96 m/s -> 392 km/h N2O, ~111-114 m/s -> 453-464 km/h CWW quad super boost!
  var BASE_MAX_SPEED = 56.0;
  var MINI_BOOST_ADD = 13.5;
  var DOUBLE_BOOST_ADD = 21.0;
  var N2O_BOOST_ADD = 38.0;
  var PAD_BOOST_ADD = 38.0;
  var MAGNET_BOOST_ADD = 36.0;
  var WCW_BOOST_ADD = 51.0;
  var CWW_BOOST_ADD = 56.0;
  var SPEED_TO_KMH = 4.08;

  var MAPS = [
    {
      id: 'old-pipe',
      code: 'pipe',
      name: '老街喵工地',
      shortName: '老街喵工地',
      subtitle: '1:1 复刻经典老街工地 · 绿黄猫耳拱门 · 工地飞跃坡与安全喵厂房 · 猫爪集装箱三弯管 · 双弧黄钢猫耳大桥 · 460 km/h 四喷狂飙！',
      difficulty: 3,
      diffText: '★★★☆☆',
      defaultLaps: 3,
      accent: '#38d8ff',
    },
    {
      id: 'city-11',
      code: 'city11',
      name: '喵十一城',
      shortName: '喵十一城',
      subtitle: '经典十一城韵律赛道 · 阳光哥特石砌大道 · 海岸高架长廊 · 双塔城堡拱门 · 猫耳钟楼广场 · 丝滑连续 90° 与 U 弯漂移！',
      difficulty: 3,
      diffText: '★★★☆☆',
      defaultLaps: 3,
      accent: '#fbbf24',
    },
    {
      id: 'akina-meow',
      code: 'akina',
      name: '秋喵山',
      shortName: '秋喵山',
      subtitle: '传奇秋名山 30m 落差峠道 · 藤原喵豆腐店发车 · 猫耳山岳霓虹隧道 · 连续五连发卡弯极限连漂 · 月夜悬崖山谷冲刺！',
      difficulty: 4,
      diffText: '★★★★☆',
      defaultLaps: 3,
      accent: '#ff6b9d',
    },
    {
      id: 'autumn-meow',
      code: 'autumn',
      name: '秋之喵语',
      shortName: '秋之喵语',
      subtitle: '金秋湖畔红叶治愈赛道 · 枫叶林荫大道 · 猫耳木廊桥跨琥珀湖 · 红顶大风车与庄园木屋 · 金色银杏丘陵飞跃坡！',
      difficulty: 2,
      diffText: '★★☆☆☆',
      defaultLaps: 3,
      accent: '#f97316',
    },
    {
      id: 'meow-china',
      code: 'china',
      name: '喵华城',
      shortName: '喵华城',
      subtitle: '朱红金瓦盛世国风赛道 · 猫耳朱红大牌坊 · 汉白玉拱桥跨荷塘 · 宫墙石狮回环与飞檐宝塔 · 红灯笼茶坊集市飞跃冲刺！',
      difficulty: 3,
      diffText: '★★★☆☆',
      defaultLaps: 3,
      accent: '#ef4444',
    },
  ];

  var MAP_BY_ID = {};
  var MAP_BY_CODE = {};
  for (var mi = 0; mi < MAPS.length; mi++) {
    MAP_BY_ID[MAPS[mi].id] = MAPS[mi];
    MAP_BY_CODE[MAPS[mi].code] = MAPS[mi];
  }

  var ITEMS = [
    { id: 'banana', name: '香蕉皮', icon: '🍌', desc: '向身后丢出香蕉皮，踩中的对手打滑减速' },
    { id: 'missile', name: '追踪导弹', icon: '🚀', desc: '锁定前方最近对手自动追踪并炸飞' },
    { id: 'lightning', name: '闪电风暴', icon: '⚡', desc: '雷击前方所有对手并使其触电减速' },
    { id: 'shield', name: '能量喵盾', icon: '🛡️', desc: '开启 6.8 秒护盾，免疫一次导弹、闪电或香蕉皮' },
    { id: 'magnet', name: '吸星磁铁', icon: '🧲', desc: '吸附前方对手，自身大幅提速并拉慢目标' },
    { id: 'nitro', name: '道具氮气', icon: '🔥', desc: '立刻喷射强力氮气加速 3.25 秒' },
  ];

  var ITEM_BY_ID = {};
  for (var iti = 0; iti < ITEMS.length; iti++) {
    ITEM_BY_ID[ITEMS[iti].id] = ITEMS[iti];
  }

  var KARTS = [
    {
      id: 'box_rookie',
      name: '纸箱新手号',
      tag: '初始赠送 · 鱼罐双喷',
      grade: 'B级',
      unlockType: 'free',
      unlockText: '默认解锁',
      glbKey: 'kartBox',
      body: [0.784, 0.580, 0.345],
      trim: [0.949, 0.745, 0.133],
      dark: [0.549, 0.376, 0.196],
      cssMain: '#c89458',
      cssStripe: '#f2be22',
      cssDark: '#8c6032',
      speedMult: 0.99,
      driftChargeMult: 1.04,
      boostMult: 1.00,
      gripMult: 1.03,
      stats: { speed: 84, drift: 88, nitro: 85 },
    },
    {
      id: 'mecha_reno',
      name: '机甲雷诺喵',
      tag: '重装越野 · 蓝火双炮',
      grade: 'A级',
      unlockType: 'top3',
      unlockText: '任意赛道前 3 名解锁',
      glbKey: 'kartReno',
      body: [0.165, 0.282, 0.659],
      trim: [0.690, 0.729, 0.784],
      dark: [0.145, 0.165, 0.204],
      cssMain: '#2a48a8',
      cssStripe: '#30eaff',
      cssDark: '#7a8799',
      speedMult: 1.02,
      driftChargeMult: 1.07,
      boostMult: 1.04,
      gripMult: 1.08,
      stats: { speed: 93, drift: 92, nitro: 94 },
    },
    {
      id: 'apex_aurora',
      name: '黑夜喵神 · 极光S',
      tag: '冠军超跑 · 黄金四喷',
      grade: 'S级',
      unlockType: 'rank1',
      unlockText: '任意赛道第 1 名解锁',
      glbKey: 'kartApex',
      body: [0.361, 0.141, 0.722],
      trim: [0.949, 0.722, 0.157],
      dark: [0.098, 0.110, 0.141],
      cssMain: '#5c24b8',
      cssStripe: '#f2b828',
      cssDark: '#191c24',
      speedMult: 1.045,
      driftChargeMult: 1.11,
      boostMult: 1.07,
      gripMult: 1.09,
      stats: { speed: 99, drift: 98, nitro: 99 },
    },
  ];

  var KART_BY_ID = {};
  for (var ki = 0; ki < KARTS.length; ki++) {
    KART_BY_ID[KARTS[ki].id] = KARTS[ki];
  }

  var AI_DIFFICULTIES = {
    chill: {
      id: 'chill',
      label: '休闲 AI',
      skillMult: 0.80,
      doubleBoostProb: 0.0,
      airBoostProb: 0.25,
      seekPads: false,
      n2oChancePerSec: 0.45,
      startBoostProb: 0.10,
      catchupMax: 0.03,
      paceCap: 0.86,
      leadThreshold: 45,
      leadSlowdown: 0.90,
      kartTierCap: 0,
      shortcutProb: 0.0,
    },
    pro: {
      id: 'pro',
      label: '车神 AI',
      skillMult: 0.90,
      doubleBoostProb: 0.45,
      airBoostProb: 0.65,
      seekPads: true,
      n2oChancePerSec: 1.4,
      startBoostProb: 0.28,
      catchupMax: 0.05,
      paceCap: 0.97,
      leadThreshold: 65,
      leadSlowdown: 0.94,
      kartTierCap: 1,
      shortcutProb: 0.30,
    },
    demon: {
      id: 'demon',
      label: '魔鬼 AI',
      skillMult: 0.99,
      doubleBoostProb: 0.88,
      airBoostProb: 0.95,
      seekPads: true,
      n2oChancePerSec: 4.0,
      startBoostProb: 0.45,
      catchupMax: 0.08,
      paceCap: 1.07,
      leadThreshold: 95,
      leadSlowdown: 0.98,
      kartTierCap: 2,
      shortcutProb: 0.75,
    },
  };

  var AI_PROFILES = [
    { name: '大橘·极光王', breed: 'orange-tabby', kartId: 'apex_aurora', skill: 0.96, laneBias: -2.4 },
    { name: '奶牛·雷诺侠', breed: 'tuxedo', kartId: 'mecha_reno', skill: 0.92, laneBias: 2.2 },
    { name: '暹罗·纸箱鬼', breed: 'siamese', kartId: 'box_rookie', skill: 0.88, laneBias: 0.2 },
  ];

  function resolveAiKartId(profKartId, diffSpec) {
    var cap = diffSpec && typeof diffSpec.kartTierCap === 'number' ? diffSpec.kartTierCap : 2;
    if (cap <= 0) return 'box_rookie';
    if (cap === 1 && profKartId === 'apex_aurora') return 'mecha_reno';
    return profKartId || 'box_rookie';
  }

  var EMOTES = [
    { id: 'drift', icon: '💨', label: '看我贴弯!', bubble: '💨 极速贴弯漂移，丝滑集气!' },
    { id: 'cww', icon: '⚡', label: 'CWW 起飞!', bubble: '⚡ CWW 460km/h 超级四喷起飞!' },
    { id: 'gg', icon: '🏁', label: '服气 GG!', bubble: '🏁 车神过招，痛快 GG!' },
  ];

  /* -------------------------------------------------------------- Helpers */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function speedToKmh(speed) {
    return Math.max(0, Math.round(speed * SPEED_TO_KMH));
  }

  function createRng(seed) {
    var s = (Number(seed) >>> 0) || 0x9e3779b9;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isSafeStrangerToken(str) {
    if (typeof str !== 'string') return false;
    var s = str.trim();
    if (!s) return true;
    if (s.length > 32) return false;
    var digits = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      var ok =
        (c >= 48 && c <= 57) ||
        (c >= 65 && c <= 90) ||
        (c >= 97 && c <= 122) ||
        c === 95 ||
        c === 45 ||
        c === 58 ||
        c === 46;
      if (!ok) return false;
      if (c >= 48 && c <= 57) digits++;
    }
    return digits < 6;
  }

  function forwardDist(fromS, toS, trackLen) {
    var d = (toS - fromS) % trackLen;
    return d < 0 ? d + trackLen : d;
  }

  function signedTrackDelta(fromS, toS, trackLen) {
    var d = (toS - fromS) % trackLen;
    if (d > trackLen * 0.5) d -= trackLen;
    if (d < -trackLen * 0.5) d += trackLen;
    return d;
  }

  function withinSweptS(prevS, curS, targetS, trackLen, radius) {
    if (Math.abs(signedTrackDelta(curS, targetS, trackLen)) < radius) return true;
    var step = forwardDist(prevS, curS, trackLen);
    if (step > 0 && step < trackLen * 0.25) {
      var dFromPrev = signedTrackDelta(prevS, targetS, trackLen);
      if (dFromPrev >= -radius && dFromPrev <= step + radius) return true;
    }
    return false;
  }

  /* --------------------------------------- True 3D Catmull-Rom Track Builder */

  function catmullRom(p0, p1, p2, p3, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  }

  function computeFrenetAndCurvature(samples, stepLen) {
    var sampleCount = samples.length;
    for (var j = 0; j < sampleCount; j++) {
      var prev = samples[(j - 1 + sampleCount) % sampleCount];
      var curr = samples[j];
      var next = samples[(j + 1) % sampleCount];
      var tx = next.x - prev.x;
      var ty = next.y - prev.y;
      var tz = next.z - prev.z;
      var tLen = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;

      // Right = normalize(tangent x worldUp(0,1,0)) => (-tz, 0, tx) normalized.
      // When heading North T = (0, 0, -1), Right = (1, 0, 0) (+X is right).
      var rx2 = -tz;
      var rz2 = tx;
      var rLen = Math.sqrt(rx2 * rx2 + rz2 * rz2) || 1;
      rx2 /= rLen;
      rz2 /= rLen;

      // Orthogonal Up = cross(Right, Tangent)
      var ux = -rz2 * ty;
      var uy = rz2 * tx - rx2 * tz;
      var uz = rx2 * ty;
      var uLen = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= uLen;
      uy /= uLen;
      uz /= uLen;

      curr.tx = tx;
      curr.ty = ty;
      curr.tz = tz;
      curr.rx = rx2;
      curr.ry = 0;
      curr.rz = rz2;
      curr.ux = ux;
      curr.uy = uy;
      curr.uz = uz;
      curr.yaw = Math.atan2(tx, -tz); // 0 heading North (-Z), +PI/2 East (+X), -PI/2 West (-X)
    }

    // Signed horizontal curvature (+ = right turn, - = left turn)
    for (var c = 0; c < sampleCount; c++) {
      var sp = samples[(c - 2 + sampleCount) % sampleCount];
      var sn = samples[(c + 2) % sampleCount];
      var dYaw = sn.yaw - sp.yaw;
      while (dYaw > Math.PI) dYaw -= TAU;
      while (dYaw < -Math.PI) dYaw += TAU;
      samples[c].curvature = dYaw / (4 * stepLen); // rad/meter
    }
  }

  function buildSectionsAndMinimap(samples, secNames) {
    var sampleCount = samples.length;
    var sections = {};
    for (var snIdx = 0; snIdx < secNames.length; snIdx++) {
      sections[secNames[snIdx]] = { startIndex: -1, endIndex: -1, count: 0, startPct: 0, endPct: 0, ranges: [] };
    }
    var curRunSec = null;
    var curRunStart = 0;
    for (var si2 = 0; si2 < sampleCount; si2++) {
      var sName = samples[si2].sec;
      var info = sections[sName];
      if (info) {
        if (info.startIndex === -1) info.startIndex = si2;
        info.endIndex = si2;
        info.count += 1;
      }
      if (sName !== curRunSec) {
        if (curRunSec && sections[curRunSec]) {
          sections[curRunSec].ranges.push({ startIndex: curRunStart, endIndex: si2 - 1 });
        }
        curRunSec = sName;
        curRunStart = si2;
      }
    }
    if (curRunSec && sections[curRunSec]) {
      sections[curRunSec].ranges.push({ startIndex: curRunStart, endIndex: sampleCount - 1 });
    }
    for (var snIdx2 = 0; snIdx2 < secNames.length; snIdx2++) {
      var nm = secNames[snIdx2];
      var inf = sections[nm];
      inf.startPct = inf.startIndex >= 0 ? inf.startIndex / sampleCount : 0;
      inf.endPct = inf.endIndex >= 0 ? (inf.endIndex + 1) / sampleCount : 0;
    }

    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (var m = 0; m < sampleCount; m++) {
      if (samples[m].x < minX) minX = samples[m].x;
      if (samples[m].x > maxX) maxX = samples[m].x;
      if (samples[m].z < minZ) minZ = samples[m].z;
      if (samples[m].z > maxZ) maxZ = samples[m].z;
    }
    var span = Math.max(1, Math.max(maxX - minX, maxZ - minZ));
    var padX = (span - (maxX - minX)) * 0.5;
    var padZ = (span - (maxZ - minZ)) * 0.5;
    var minimap = [];
    for (var mp = 0; mp < sampleCount; mp += 3) {
      minimap.push({
        x: 0.1 + ((samples[mp].x - minX + padX) / span) * 0.8,
        y: 0.1 + ((samples[mp].z - minZ + padZ) / span) * 0.8,
        sec: samples[mp].sec,
      });
    }

    return {
      sections: sections,
      minimap: minimap,
      bounds: { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, span: span, padX: padX, padZ: padZ },
    };
  }

  function buildBoostPads(track, specs) {
    var pads = [];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      var padS = ((sp.pct * track.trackLength) % track.trackLength + track.trackLength) % track.trackLength;
      var fr = sampleTrack(track, padS);
      var clampedLat = clamp(sp.lat || 0, -fr.hw + 2.4, fr.hw - 2.4);
      var wp = trackToWorld(track, padS, clampedLat, 0);
      pads.push({
        id: 'pad_' + i,
        s: padS,
        lat: clampedLat,
        width: 3.4,
        length: 9.0,
        x: wp.x,
        y: wp.y,
        z: wp.z,
        yaw: wp.frame.yaw,
        pitch: Math.asin(clamp(wp.frame.ty, -0.6, 0.6)),
      });
    }
    return pads;
  }

  function buildItemBoxRows(track, pcts) {
    var rows = [];
    for (var i = 0; i < pcts.length; i++) {
      rows.push(((pcts[i] * track.trackLength) % track.trackLength + track.trackLength) % track.trackLength);
    }
    return rows;
  }

  function resampleClosedSpline3D(ctrl, assignSectionFn) {
    var nCtrl = ctrl.length;
    var subSteps = 24;
    var rawPts = [];
    for (var i = 0; i < nCtrl; i++) {
      var p0 = ctrl[(i - 1 + nCtrl) % nCtrl];
      var p1 = ctrl[i];
      var p2 = ctrl[(i + 1) % nCtrl];
      var p3 = ctrl[(i + 2) % nCtrl];
      for (var k = 0; k < subSteps; k++) {
        var t = k / subSteps;
        rawPts.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          y: catmullRom(p0.y || 0, p1.y || 0, p2.y || 0, p3.y || 0, t),
          z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
          hw: lerp(p1.hw, p2.hw, t),
        });
      }
    }

    var cumDist = [0];
    var totalLen = 0;
    for (var ri = 0; ri < rawPts.length; ri++) {
      var a = rawPts[ri];
      var b = rawPts[(ri + 1) % rawPts.length];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var dz = b.z - a.z;
      totalLen += Math.sqrt(dx * dx + dy * dy + dz * dz);
      cumDist.push(totalLen);
    }

    var sampleCount = Math.round(totalLen / 3.0);
    var stepLen = totalLen / sampleCount;
    var samples = [];
    var rCursor = 0;

    for (var si = 0; si < sampleCount; si++) {
      var targetD = si * stepLen;
      while (rCursor < rawPts.length - 1 && cumDist[rCursor + 1] < targetD) {
        rCursor++;
      }
      var d0 = cumDist[rCursor];
      var d1 = cumDist[rCursor + 1];
      var frac = d1 > d0 ? (targetD - d0) / (d1 - d0) : 0;
      var pa = rawPts[rCursor];
      var pb = rawPts[(rCursor + 1) % rawPts.length];
      var pct = targetD / totalLen;

      samples.push({
        s: targetD,
        x: lerp(pa.x, pb.x, frac),
        y: Math.max(0, lerp(pa.y, pb.y, frac)),
        z: lerp(pa.z, pb.z, frac),
        hw: lerp(pa.hw, pb.hw, frac),
        pipe: 0,
        jump: 0,
        sec: assignSectionFn(pct),
      });
    }

    return {
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      totalLen: totalLen,
    };
  }

  function applyJumpCrest(samples, totalLen, jumpIdx, heightAdd, climbLen, dropLen, jumpPower, flyLabel) {
    var sampleCount = samples.length;
    var jumpS = samples[jumpIdx].s;
    var jp = typeof jumpPower === 'number' && jumpPower > 0 ? jumpPower : 1.0;
    for (var ei = 0; ei < sampleCount; ei++) {
      var dJump = signedTrackDelta(jumpS, samples[ei].s, totalLen);
      var yAdd = 0;
      if (dJump >= -climbLen && dJump <= 0) {
        yAdd = heightAdd * smoothstep(-climbLen, 0, dJump);
      } else if (dJump > 0 && dJump <= dropLen) {
        yAdd = heightAdd * (1 - smoothstep(0, dropLen, dJump));
      }
      samples[ei].y += yAdd;
      if (Math.abs(dJump) < 20) {
        var jGauss = Math.exp(-((dJump / 8.8) * (dJump / 8.8)));
        samples[ei].jump = Math.max(samples[ei].jump, jGauss < 0.01 ? 0 : jGauss);
        if (jGauss > 0.35) {
          samples[ei].jumpPower = Math.max(samples[ei].jumpPower || 1.0, jp);
          if (flyLabel) samples[ei].flyLabel = flyLabel;
        }
      }
    }
    samples[jumpIdx].jump = 1.0;
    samples[jumpIdx].jumpPower = Math.max(samples[jumpIdx].jumpPower || 1.0, jp);
    if (flyLabel) samples[jumpIdx].flyLabel = flyLabel;
  }

  function hermite1D(p0, m0, p1, m1, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
  }

  function buildTrackShortcuts(track, cfgs) {
    var samples = track.samples;
    var N = track.sampleCount;
    var shortcuts = [];
    var openings = [];
    var allScSamples = [];

    for (var ci = 0; ci < cfgs.length; ci++) {
      var cfg = cfgs[ci];
      var eIdx = ((Math.round(cfg.entryPct * N) % N) + N) % N;
      var xIdx = ((Math.round(cfg.exitPct * N) % N) + N) % N;
      var ef = samples[eIdx];
      var xf = samples[xIdx];
      var side = cfg.side >= 0 ? 1 : -1;
      var hw = cfg.hw || 4.7;

      var p0x = ef.x + ef.rx * side * (ef.hw - 2.8);
      var p0y = ef.y;
      var p0z = ef.z + ef.rz * side * (ef.hw - 2.8);
      var p1x = xf.x + xf.rx * side * (xf.hw - 2.8);
      var p1y = xf.y;
      var p1z = xf.z + xf.rz * side * (xf.hw - 2.8);

      var chord = Math.hypot(p1x - p0x, p1z - p0z) || 1;
      var chx = (p1x - p0x) / chord;
      var chz = (p1z - p0z) / chord;

      var m0x = ef.tx * 0.42 + chx * 0.58;
      var m0z = ef.tz * 0.42 + chz * 0.58;
      var m0l = Math.hypot(m0x, m0z) || 1;
      m0x = (m0x / m0l) * chord * 0.85;
      m0z = (m0z / m0l) * chord * 0.85;

      var m1x = xf.tx * 0.42 + chx * 0.58;
      var m1z = xf.tz * 0.42 + chz * 0.58;
      var m1l = Math.hypot(m1x, m1z) || 1;
      m1x = (m1x / m1l) * chord * 0.85;
      m1z = (m1z / m1l) * chord * 0.85;

      var raw = [];
      var subN = 48;
      var hump = cfg.humpY || 0;
      for (var k = 0; k <= subN; k++) {
        var t = k / subN;
        raw.push({
          x: hermite1D(p0x, m0x, p1x, m1x, t),
          y: lerp(p0y, p1y, t) + Math.sin(t * Math.PI) * hump,
          z: hermite1D(p0z, m0z, p1z, m1z, t),
        });
      }

      var cum = [0];
      var tot = 0;
      for (var r = 0; r < raw.length - 1; r++) {
        tot += Math.hypot(raw[r + 1].x - raw[r].x, raw[r + 1].y - raw[r].y, raw[r + 1].z - raw[r].z);
        cum.push(tot);
      }

      var scN = Math.max(12, Math.round(tot / 3.0));
      var scStep = tot / scN;
      var scSamples = [];
      var cur = 0;
      for (var si = 0; si <= scN; si++) {
        var td = si * scStep;
        while (cur < raw.length - 2 && cum[cur + 1] < td) cur++;
        var span = cum[cur + 1] - cum[cur];
        var f = span > 0 ? (td - cum[cur]) / span : 0;
        scSamples.push({
          s: td,
          x: lerp(raw[cur].x, raw[cur + 1].x, f),
          y: lerp(raw[cur].y, raw[cur + 1].y, f),
          z: lerp(raw[cur].z, raw[cur + 1].z, f),
          hw: hw,
          pipe: 0,
          jump: 0,
          jumpPower: 1.0,
          curvature: 0,
          sec: 'shortcut',
        });
      }

      for (var j = 0; j < scSamples.length; j++) {
        var prev = scSamples[Math.max(0, j - 1)];
        var next = scSamples[Math.min(scSamples.length - 1, j + 1)];
        var dx = next.x - prev.x;
        var dy = next.y - prev.y;
        var dz = next.z - prev.z;
        var hl = Math.hypot(dx, dz) || 1;
        var l3 = Math.hypot(dx, dy, dz) || 1;
        scSamples[j].tx = dx / l3;
        scSamples[j].ty = dy / l3;
        scSamples[j].tz = dz / l3;
        scSamples[j].rx = -dz / hl;
        scSamples[j].ry = 0;
        scSamples[j].rz = dx / hl;
        scSamples[j].ux = -scSamples[j].tx * scSamples[j].ty;
        scSamples[j].uy = Math.max(0.5, hl / l3);
        scSamples[j].uz = -scSamples[j].tz * scSamples[j].ty;
        scSamples[j].yaw = Math.atan2(dx / hl, -(dz / hl));
      }

      for (var c2 = 0; c2 < scSamples.length; c2++) {
        var pa = scSamples[Math.max(0, c2 - 2)];
        var pb = scSamples[Math.min(scSamples.length - 1, c2 + 2)];
        var dYaw = pb.yaw - pa.yaw;
        while (dYaw > Math.PI) dYaw -= TAU;
        while (dYaw < -Math.PI) dYaw += TAU;
        var spanS = Math.max(scStep, pb.s - pa.s);
        scSamples[c2].curvature = dYaw / spanS;
      }

      var mainArcLen = forwardDist(ef.s, xf.s, track.trackLength);
      var savedMeters = Math.max(10, mainArcLen - tot);

      var b = track.bounds;
      var scMini = [];
      for (var mp = 0; mp < scSamples.length; mp += 2) {
        scMini.push({
          x: 0.1 + ((scSamples[mp].x - b.minX + b.padX) / b.span) * 0.8,
          y: 0.1 + ((scSamples[mp].z - b.minZ + b.padZ) / b.span) * 0.8,
        });
      }
      var lastSc = scSamples[scSamples.length - 1];
      scMini.push({
        x: 0.1 + ((lastSc.x - b.minX + b.padX) / b.span) * 0.8,
        y: 0.1 + ((lastSc.z - b.minZ + b.padZ) / b.span) * 0.8,
      });

      shortcuts.push({
        id: ci,
        label: cfg.label || '⚡ 抄近道!!',
        style: cfg.style || 'stone',
        side: side,
        hw: hw,
        entryIndex: eIdx,
        exitIndex: xIdx,
        entryS: ef.s,
        exitS: xf.s,
        length: tot,
        stepLen: scStep,
        mainArcLen: mainArcLen,
        savedMeters: savedMeters,
        samples: scSamples,
        minimap: scMini,
      });

      openings.push({ centerIdx: eIdx, radius: 7, side: side });
      openings.push({ centerIdx: xIdx, radius: 7, side: side });
      for (var os = 2; os < scSamples.length - 2; os++) {
        allScSamples.push({ x: scSamples[os].x, z: scSamples[os].z, hw: hw + 1.5 });
      }
    }

    track.shortcuts = shortcuts;
    track.shortcutOpenings = openings;
    track.samples._shortcutSamples = allScSamples;
    return shortcuts;
  }

  function isShortcutOpening(track, sampleIdx, side) {
    if (!track || !Array.isArray(track.shortcutOpenings) || !track.shortcutOpenings.length) return false;
    var N = track.sampleCount || (track.samples ? track.samples.length : 1);
    for (var i = 0; i < track.shortcutOpenings.length; i++) {
      var op = track.shortcutOpenings[i];
      if (op.side !== side) continue;
      var d = Math.abs(sampleIdx - op.centerIdx);
      if (Math.min(d, N - d) <= op.radius) return true;
    }
    return false;
  }

  function sampleShortcut(sc, sPos) {
    var clamped = clamp(sPos, 0, sc.length);
    var arr = sc.samples;
    var fIdx = clamped / sc.stepLen;
    var i0 = clamp(Math.floor(fIdx), 0, arr.length - 2);
    var i1 = i0 + 1;
    var t = clamp(fIdx - i0, 0, 1);
    var a = arr[i0];
    var b = arr[i1];
    var dYaw = b.yaw - a.yaw;
    while (dYaw > Math.PI) dYaw -= TAU;
    while (dYaw < -Math.PI) dYaw += TAU;
    return {
      s: clamped,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      z: lerp(a.z, b.z, t),
      tx: lerp(a.tx, b.tx, t),
      ty: lerp(a.ty, b.ty, t),
      tz: lerp(a.tz, b.tz, t),
      rx: lerp(a.rx, b.rx, t),
      ry: 0,
      rz: lerp(a.rz, b.rz, t),
      ux: lerp(a.ux, b.ux, t),
      uy: lerp(a.uy, b.uy, t),
      uz: lerp(a.uz, b.uz, t),
      hw: lerp(a.hw, b.hw, t),
      pipe: 0,
      jump: 0,
      jumpPower: 1.0,
      curvature: lerp(a.curvature, b.curvature, t),
      yaw: a.yaw + dYaw * t,
      sec: 'shortcut',
    };
  }

  function shortcutToWorld(sc, sPos, lateral, yOffset) {
    var fr = sampleShortcut(sc, sPos);
    var u = clamp(lateral, -fr.hw + 0.5, fr.hw - 0.5);
    var h = yOffset || 0;
    return {
      x: fr.x + fr.rx * u + fr.ux * h,
      y: fr.y + fr.uy * h,
      z: fr.z + fr.rz * u + fr.uz * h,
      frame: fr,
      pipeRoll: 0,
      pipeLift: 0,
    };
  }

  function registerFlyJumps(track, defs) {
    var out = [];
    var samples = track.samples;
    var N = track.sampleCount;
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      var tIdx = ((Math.round(d.pct * N) % N) + N) % N;
      var propIdx = (tIdx + (d.propOffset || 9)) % N;
      out.push({
        takeoffIndex: tIdx,
        propIndex: propIdx,
        takeoffS: samples[tIdx].s,
        kind: d.kind,
        label: d.label,
        hint: d.hint || ('🚀 前方高台飞跃 · ' + d.label),
        dropHeight: d.heightAdd || 5.5,
      });
    }
    track.flyJumps = out;
    return out;
  }

  function makeSpanInfo(samples, startIndex, endIndex, fixedY) {
    var first = samples[startIndex];
    var last = samples[endIndex];
    var mid = samples[Math.round((startIndex + endIndex) * 0.5)];
    var dx = last.x - first.x;
    var dz = last.z - first.z;
    return {
      startIndex: startIndex,
      endIndex: endIndex,
      x: (first.x + last.x) * 0.5,
      y: typeof fixedY === 'number' ? fixedY : mid.y,
      z: (first.z + last.z) * 0.5,
      yaw: mid.yaw,
      len: Math.sqrt(dx * dx + dz * dz),
    };
  }

  /**
   * 1. 《老街喵工地》 (Old Street Construction) — 100% intact original spline + boost pads & item box rows.
   */
  function buildOldPipeTrack() {
    var ctrl = [
      // alley_start: dead-straight sunlit old-street boulevard heading North (-Z) along x = 0
      { x: 0, z: 70, hw: 11.2 },
      { x: 0, z: -4, hw: 11.2 },
      { x: 0, z: -78, hw: 11.2 },
      { x: 0, z: -152, hw: 11.4 },

      // construction_jump: sweeping right-hand turn -> yellow hoarding straight + +4.2m jump crest -> factory gate
      { x: 26, z: -218, hw: 11.8 },
      { x: 92, z: -246, hw: 11.6 },
      { x: 164, z: -230, hw: 11.4 },
      { x: 234, z: -206, hw: 11.4 },
      { x: 304, z: -182, hw: 11.6 },
      { x: 374, z: -154, hw: 12.6 },

      // yard_u: wide dusty concrete construction U-turn / sweeping hairpin drift plaza (hw = 13.0)
      { x: 438, z: -108, hw: 13.0 },
      { x: 462, z: -42, hw: 13.0 },
      { x: 434, z: 26, hw: 13.0 },
      { x: 396, z: 92, hw: 12.2 },

      // port_pipes: high-speed straight/gentle sweep flanked by containers + 3-pipe wall aiming into twin_bridge
      { x: 364, z: 164, hw: 11.4 },
      { x: 328, z: 236, hw: 11.4 },
      { x: 274, z: 258, hw: 11.4 },

      // twin_bridge: elevated (y = +3.2m) dead-straight West (-X) span over sparkling turquoise river canal
      { x: 200, z: 258, hw: 11.0 },
      { x: 128, z: 258, hw: 11.0 },

      // alley_curve: sweeping 90-deg old-street shopping alley curving cleanly back into alley_start (x = 0, -Z)
      { x: 56, z: 248, hw: 11.0 },
      { x: 9, z: 202, hw: 11.0 },
      { x: 0, z: 138, hw: 11.2 },
    ];

    var nCtrl = ctrl.length;
    var subSteps = 24;
    var rawPts = [];
    for (var i = 0; i < nCtrl; i++) {
      var p0 = ctrl[(i - 1 + nCtrl) % nCtrl];
      var p1 = ctrl[i];
      var p2 = ctrl[(i + 1) % nCtrl];
      var p3 = ctrl[(i + 2) % nCtrl];
      for (var k = 0; k < subSteps; k++) {
        var t = k / subSteps;
        rawPts.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
          hw: lerp(p1.hw, p2.hw, t),
        });
      }
    }

    var cumDist = [0];
    var totalLen = 0;
    for (var ri = 0; ri < rawPts.length; ri++) {
      var a = rawPts[ri];
      var b = rawPts[(ri + 1) % rawPts.length];
      var dx = b.x - a.x;
      var dz = b.z - a.z;
      totalLen += Math.sqrt(dx * dx + dz * dz);
      cumDist.push(totalLen);
    }

    var sampleCount = Math.round(totalLen / 3.0);
    var stepLen = totalLen / sampleCount;
    var samples = [];
    var rCursor = 0;

    for (var si = 0; si < sampleCount; si++) {
      var targetD = si * stepLen;
      while (rCursor < rawPts.length - 1 && cumDist[rCursor + 1] < targetD) {
        rCursor++;
      }
      var d0 = cumDist[rCursor];
      var d1 = cumDist[rCursor + 1];
      var frac = d1 > d0 ? (targetD - d0) / (d1 - d0) : 0;
      var pa = rawPts[rCursor];
      var pb = rawPts[(rCursor + 1) % rawPts.length];
      var pct = targetD / totalLen;

      var sec = 'alley_start';
      if (pct >= 0.17 && pct < 0.42) sec = 'construction_jump';
      else if (pct >= 0.42 && pct < 0.58) sec = 'yard_u';
      else if (pct >= 0.58 && pct < 0.74) sec = 'port_pipes';
      else if (pct >= 0.74 && pct < 0.83) sec = 'twin_bridge';
      else if (pct >= 0.83 && pct < 0.925) sec = 'alley_curve';

      samples.push({
        s: targetD,
        x: lerp(pa.x, pb.x, frac),
        y: 0,
        z: lerp(pa.z, pb.z, frac),
        hw: lerp(pa.hw, pb.hw, frac),
        pipe: 0,
        jump: 0,
        sec: sec,
      });
    }

    var jumpIdx = Math.round(sampleCount * 0.325) % sampleCount;
    var jumpS = samples[jumpIdx].s;
    var bridgeStartS = totalLen * 0.74;
    var bridgeEndS = totalLen * 0.83;

    for (var ei = 0; ei < sampleCount; ei++) {
      var sPos = samples[ei].s;
      var yJump = 0;
      if (sPos >= jumpS - 56 && sPos <= jumpS) {
        yJump = 4.2 * smoothstep(jumpS - 56, jumpS, sPos);
      } else if (sPos > jumpS && sPos <= jumpS + 38) {
        yJump = 4.2 * (1 - smoothstep(jumpS, jumpS + 38, sPos));
      }

      var jumpVal = 0;
      var dJump = sPos - jumpS;
      if (Math.abs(dJump) < 22) {
        var jGauss = Math.exp(-((dJump / 9.0) * (dJump / 9.0)));
        jumpVal = jGauss < 0.01 ? 0 : jGauss;
      }

      var yBridge = 0;
      if (sPos >= bridgeStartS - 36 && sPos < bridgeStartS) {
        yBridge = 3.2 * smoothstep(bridgeStartS - 36, bridgeStartS, sPos);
      } else if (sPos >= bridgeStartS && sPos <= bridgeEndS) {
        yBridge = 3.2;
      } else if (sPos > bridgeEndS && sPos <= bridgeEndS + 36) {
        yBridge = 3.2 * (1 - smoothstep(bridgeEndS, bridgeEndS + 36, sPos));
      }

      samples[ei].y = Math.max(yJump, yBridge);
      samples[ei].jump = jumpVal;
    }
    samples[jumpIdx].jump = 1.0;

    computeFrenetAndCurvature(samples, stepLen);

    var sm = buildSectionsAndMinimap(samples, [
      'alley_start',
      'construction_jump',
      'yard_u',
      'port_pipes',
      'twin_bridge',
      'alley_curve',
    ]);
    var sections = sm.sections;

    var startS = 54;
    var startIdx = Math.round(startS / stepLen) % sampleCount;
    var archIdx = Math.round((startS + 36) / stepLen) % sampleCount;
    var factoryGateIdx = (jumpIdx + Math.round(30 / stepLen)) % sampleCount;

    var portSec = sections.port_pipes;
    var pipeStep = Math.max(1, Math.round(12 / stepLen));
    var pipeMidIdx = Math.round((portSec.startIndex + portSec.endIndex) * 0.5);
    var pipeWallIndices = [
      clamp(pipeMidIdx - pipeStep, portSec.startIndex, portSec.endIndex),
      clamp(pipeMidIdx, portSec.startIndex, portSec.endIndex),
      clamp(pipeMidIdx + pipeStep, portSec.startIndex, portSec.endIndex),
    ];

    var brSec = sections.twin_bridge;
    var bridgeInfo = makeSpanInfo(samples, brSec.startIndex, brSec.endIndex, 3.2);

    var track = {
      map: MAP_BY_ID['old-pipe'],
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      trackLength: totalLen,
      length: totalLen,
      startS: startS,
      startIndex: startIdx,
      archIndex: archIdx,
      jumpIndex: jumpIdx,
      factoryGateIndex: factoryGateIdx,
      pipeWallIndices: pipeWallIndices,
      bridgeInfo: bridgeInfo,
      bridgeCenter: bridgeInfo,
      sections: sections,
      minimap: sm.minimap,
      bounds: sm.bounds,
    };

    track.boostPads = buildBoostPads(track, [
      { pct: 0.115, lat: 0 },
      { pct: 0.275, lat: 0 },
      { pct: 0.59, lat: -2.0 },
      { pct: 0.685, lat: 2.0 },
      { pct: 0.785, lat: 0 },
    ]);
    track.itemBoxRows = buildItemBoxRows(track, [0.15, 0.44, 0.64, 0.87]);
    return track;
  }

  /**
   * 2. 《喵十一城》 (City 11 Meow) — ~2,170m high-rhythm multi-corner gothic stone coastal circuit.
   * Sections: 'city_start', 'city_coast', 'city_viaduct', 'city_uturn', 'city_plaza'
   */
  function buildCity11Track() {
    var ctrl = [
      // city_start: wide sunlit gothic stone boulevard heading North (-Z)
      { x: 0, y: 0.0, z: 72, hw: 9.4 },
      { x: 0, y: 0.0, z: 0, hw: 9.4 },
      { x: 0, y: 0.0, z: -72, hw: 9.4 },
      { x: 0, y: 0.0, z: -144, hw: 9.6 },

      // city_coast: 90-deg right climb + sunset coastal S-chicane (sea on LEFT / -Z)
      { x: 26, y: 1.8, z: -206, hw: 10.0 },
      { x: 92, y: 3.8, z: -236, hw: 9.8 },
      { x: 162, y: 4.5, z: -236, hw: 9.6 },
      { x: 218, y: 4.5, z: -206, hw: 9.8 },
      { x: 282, y: 4.5, z: -238, hw: 9.8 },
      { x: 356, y: 4.6, z: -236, hw: 9.8 },

      // city_viaduct: elevated gothic stone viaduct heading South (+Z) through twin-tower castle gate
      { x: 420, y: 4.8, z: -194, hw: 9.8 },
      { x: 432, y: 4.8, z: -124, hw: 9.4 },
      { x: 432, y: 4.6, z: -52, hw: 9.4 },

      // city_uturn: classic City-11 rhythmic Z-chicane + 3 continuous 180-deg U-hairpins (hw 10.0-10.2)
      { x: 400, y: 3.2, z: -12, hw: 10.0 },
      { x: 320, y: 2.2, z: -28, hw: 10.2 },
      { x: 248, y: 1.8, z: -74, hw: 10.2 },
      { x: 184, y: 1.5, z: -60, hw: 10.2 },
      { x: 166, y: 1.2, z: -2, hw: 10.2 },
      { x: 224, y: 1.0, z: 36, hw: 10.2 },
      { x: 318, y: 0.8, z: 48, hw: 10.2 },
      { x: 392, y: 0.6, z: 76, hw: 10.2 },
      { x: 398, y: 0.4, z: 138, hw: 10.2 },
      { x: 332, y: 0.2, z: 164, hw: 10.0 },
      { x: 256, y: 0.1, z: 124, hw: 10.2 },
      { x: 188, y: 0.0, z: 152, hw: 10.2 },
      { x: 196, y: 0.0, z: 222, hw: 10.0 },

      // city_plaza: clocktower hairpin + arcade S-bend returning cleanly to city_start (x = 0)
      { x: 150, y: 0.0, z: 266, hw: 9.8 },
      { x: 84, y: 0.0, z: 240, hw: 9.8 },
      { x: 52, y: 0.0, z: 176, hw: 9.8 },
      { x: 10, y: 0.0, z: 138, hw: 9.6 },
    ];

    var res = resampleClosedSpline3D(ctrl, function (pct) {
      if (pct >= 0.13 && pct < 0.33) return 'city_coast';
      if (pct >= 0.33 && pct < 0.43) return 'city_viaduct';
      if (pct >= 0.43 && pct < 0.85) return 'city_uturn';
      if (pct >= 0.85 && pct < 0.96) return 'city_plaza';
      return 'city_start';
    });

    var samples = res.samples;
    var sampleCount = res.sampleCount;
    var stepLen = res.stepLen;
    var totalLen = res.totalLen;

    // Two dramatic elevation-drop fly-over jumps (flying over sunset sailboat cove & elevated canal galleon!)
    var cityJump1 = Math.round(sampleCount * 0.168) % sampleCount;
    var cityJump2 = Math.round(sampleCount * 0.365) % sampleCount;
    applyJumpCrest(samples, totalLen, cityJump1, 5.4, 48, 28, 1.32, '⛵ 飞跃海湾帆船拱门!!');
    applyJumpCrest(samples, totalLen, cityJump2, 5.8, 48, 28, 1.35, '⚓ 飞跃高架帆船运河!!');

    computeFrenetAndCurvature(samples, stepLen);

    var sm = buildSectionsAndMinimap(samples, [
      'city_start',
      'city_coast',
      'city_viaduct',
      'city_uturn',
      'city_plaza',
    ]);
    var sections = sm.sections;

    var startS = 54;
    var startIdx = Math.round(startS / stepLen) % sampleCount;

    var coastSec = sections.city_coast;
    var coastIndices = [];
    for (var ci = coastSec.startIndex; ci <= coastSec.endIndex; ci++) {
      coastIndices.push(ci);
    }
    var coastSpan = makeSpanInfo(samples, coastSec.startIndex, coastSec.endIndex);
    var coastMid = samples[Math.round((coastSec.startIndex + coastSec.endIndex) * 0.5)];
    // Left vector = (-rx, 0, -rz); place open coastal sea generously to the left of city_coast
    var waterInfo = {
      x: coastSpan.x - coastMid.rx * 92,
      y: -1.2,
      z: coastSpan.z - coastMid.rz * 92,
      yaw: coastMid.yaw,
      width: 170,
      length: coastSpan.len + 150,
      len: coastSpan.len + 150,
      side: -1,
      startIndex: coastSec.startIndex,
      endIndex: coastSec.endIndex,
    };

    var viaSec = sections.city_viaduct;
    var castleGateIdx = Math.round((viaSec.startIndex + viaSec.endIndex) * 0.5);

    var plazaSec = sections.city_plaza;
    var clocktowerIdx = Math.round(lerp(plazaSec.startIndex, plazaSec.endIndex, 0.42));
    var arcadeIndices = [];
    for (var ai = plazaSec.startIndex; ai <= plazaSec.endIndex; ai++) {
      arcadeIndices.push(ai);
    }

    var track = {
      map: MAP_BY_ID['city-11'],
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      trackLength: totalLen,
      length: totalLen,
      startS: startS,
      startIndex: startIdx,
      castleGateIndex: castleGateIdx,
      clocktowerIndex: clocktowerIdx,
      jumpIndex: cityJump2,
      coastIndices: coastIndices,
      arcadeIndices: arcadeIndices,
      waterInfo: waterInfo,
      sections: sections,
      minimap: sm.minimap,
      bounds: sm.bounds,
    };

    registerFlyJumps(track, [
      { pct: 0.168, propOffset: 9, kind: 'sailboat_arch', heightAdd: 5.4, label: '⛵ 飞跃海湾帆船拱门!!', hint: '⛵ 前方海湾高台 · 冲刺飞跃帆船拱门！' },
      { pct: 0.365, propOffset: 9, kind: 'sailboat_arch', heightAdd: 5.8, label: '⚓ 飞跃高架帆船运河!!', hint: '⚓ 前方高架断层 · 凌空飞跃帆船运河！' },
    ]);
    buildTrackShortcuts(track, [
      { entryPct: 0.510, exitPct: 0.590, side: -1, hw: 4.8, style: 'stone', label: '⚡ 哥特拱廊近道!!' },
      { entryPct: 0.650, exitPct: 0.730, side: 1, hw: 4.8, style: 'stone', label: '⚡ 东城双U近道!!' },
    ]);
    track.boostPads = buildBoostPads(track, [
      { pct: 0.08, lat: 0 },
      { pct: 0.145, lat: 0 },
      { pct: 0.34, lat: 0 },
      { pct: 0.625, lat: 1.4 },
      { pct: 0.895, lat: 0 },
    ]);
    track.itemBoxRows = buildItemBoxRows(track, [0.105, 0.31, 0.635, 0.88]);
    return track;
  }

  /**
   * 3. 《秋喵山》 (Akina Meow Touge) — ~2,360m technical 30m vertical elevation touge circuit!
   * Summit Fujiwara Meow Tofu Shop -> Glowing Cat-Ear Tunnel -> 5 Deep Downhill Switchbacks -> River S-Curves -> Uphill Switchbacks!
   * Sections: 'akina_start', 'akina_tunnel', 'akina_hairpins', 'akina_valley', 'akina_climb'
   */
  function buildAkinaMeowTrack() {
    var ctrl = [
      // akina_start: summit plateau straight (y = +30m) heading North (-Z) past 藤原喵豆腐店
      { x: -138, y: 30.0, z: -20, hw: 9.6 },
      { x: -138, y: 30.0, z: -86, hw: 9.6 },
      { x: -138, y: 30.0, z: -152, hw: 9.6 },
      { x: -124, y: 29.6, z: -214, hw: 9.6 },

      // akina_tunnel: sweeping northern ridge curve into glowing Cat-Ear Mountain Highway Tunnel
      { x: -68, y: 28.6, z: -256, hw: 9.5 },
      { x: 8, y: 27.4, z: -262, hw: 9.4 },
      { x: 84, y: 26.2, z: -254, hw: 9.5 },
      { x: 152, y: 24.8, z: -244, hw: 9.8 },

      // akina_hairpins: legendary 5 Deep Continuous Downhill Switchbacks (五连发卡弯, hw 10.0-10.4)
      // Hairpin 1 (Right U-turn)
      { x: 214, y: 23.2, z: -220, hw: 10.2 },
      { x: 216, y: 21.6, z: -170, hw: 10.4 },
      { x: 138, y: 20.0, z: -152, hw: 10.0 },
      // Hairpin 2 (Left U-turn)
      { x: 60, y: 18.4, z: -134, hw: 10.2 },
      { x: 58, y: 16.8, z: -84, hw: 10.4 },
      { x: 138, y: 15.2, z: -66, hw: 10.0 },
      // Hairpin 3 (Right U-turn)
      { x: 214, y: 13.6, z: -48, hw: 10.2 },
      { x: 216, y: 12.0, z: 2, hw: 10.4 },
      { x: 138, y: 10.4, z: 20, hw: 10.0 },
      // Hairpin 4 (Left U-turn)
      { x: 60, y: 8.8, z: 38, hw: 10.2 },
      { x: 58, y: 7.2, z: 88, hw: 10.4 },
      { x: 138, y: 5.6, z: 106, hw: 10.0 },
      // Hairpin 5 (Right U-turn exiting into moonlit valley)
      { x: 214, y: 3.8, z: 124, hw: 10.2 },
      { x: 216, y: 2.0, z: 176, hw: 10.4 },
      { x: 156, y: 0.6, z: 216, hw: 10.0 },

      // akina_valley: winding moonlit riverside S-curves (y = 0m) heading West (-X)
      { x: 84, y: 0.0, z: 196, hw: 9.8 },
      { x: 16, y: 0.0, z: 242, hw: 9.8 },
      { x: -58, y: 0.0, z: 256, hw: 9.8 },
      { x: -120, y: 0.0, z: 210, hw: 9.8 },
      { x: -194, y: 1.0, z: 222, hw: 9.8 },

      // akina_climb: technical uphill cedar switchbacks climbing smoothly from y = 2m back to +30m summit
      { x: -264, y: 5.2, z: 192, hw: 10.0 },
      { x: -266, y: 10.2, z: 132, hw: 10.2 },
      { x: -184, y: 15.2, z: 108, hw: 10.0 },
      { x: -126, y: 19.8, z: 92, hw: 10.0 },
      { x: -122, y: 24.4, z: 44, hw: 10.0 },
      { x: -138, y: 28.6, z: 14, hw: 9.6 },
    ];

    var res = resampleClosedSpline3D(ctrl, function (pct) {
      if (pct >= 0.11 && pct < 0.22) return 'akina_tunnel';
      if (pct >= 0.22 && pct < 0.68) return 'akina_hairpins';
      if (pct >= 0.68 && pct < 0.84) return 'akina_valley';
      if (pct >= 0.84 && pct < 0.97) return 'akina_climb';
      return 'akina_start';
    });

    var samples = res.samples;
    var sampleCount = res.sampleCount;
    var stepLen = res.stepLen;
    var totalLen = res.totalLen;

    // Dramatic touge cliff jumps: tunnel-exit ravine jump & moonlit neon mountain railway fly-over!
    var akJump1 = Math.round(sampleCount * 0.195) % sampleCount;
    var akJump2 = Math.round(sampleCount * 0.725) % sampleCount;
    applyJumpCrest(samples, totalLen, akJump1, 5.0, 44, 28, 1.32, '⛰️ 飞跃山涧断崖!!');
    applyJumpCrest(samples, totalLen, akJump2, 6.2, 48, 30, 1.36, '🚄 飞跃月夜铁道!!');

    computeFrenetAndCurvature(samples, stepLen);

    var sm = buildSectionsAndMinimap(samples, [
      'akina_start',
      'akina_tunnel',
      'akina_hairpins',
      'akina_valley',
      'akina_climb',
    ]);
    var sections = sm.sections;

    var startS = 42;
    var startIdx = Math.round(startS / stepLen) % sampleCount;
    var tofuShopIdx = Math.round((startS + 34) / stepLen) % sampleCount;

    var tunSec = sections.akina_tunnel;
    var tunnelStartIdx = tunSec.startIndex;
    var tunnelEndIdx = tunSec.endIndex;

    // Detect exact 5 alternating hairpin apex indices (+, -, +, -, +) inside akina_hairpins
    var hpSec = sections.akina_hairpins;
    var hpSpan = hpSec.endIndex - hpSec.startIndex;
    var hairpinIndices = [];
    var expectedSigns = [1, -1, 1, -1, 1];
    for (var h = 0; h < 5; h++) {
      var winStart = hpSec.startIndex + Math.floor((h / 5) * hpSpan);
      var winEnd = hpSec.startIndex + Math.floor(((h + 1) / 5) * hpSpan);
      var bestIdx = Math.round((winStart + winEnd) * 0.5);
      var bestVal = -Infinity;
      for (var hi = winStart; hi <= winEnd && hi < sampleCount; hi++) {
        var score = samples[hi].curvature * expectedSigns[h];
        if (score > bestVal) {
          bestVal = score;
          bestIdx = hi;
        }
      }
      hairpinIndices.push(bestIdx);
    }

    var track = {
      map: MAP_BY_ID['akina-meow'],
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      trackLength: totalLen,
      length: totalLen,
      startS: startS,
      startIndex: startIdx,
      tofuShopIndex: tofuShopIdx,
      tunnelStartIndex: tunnelStartIdx,
      tunnelEndIndex: tunnelEndIdx,
      hairpinIndices: hairpinIndices,
      jumpIndex: akJump2,
      sections: sections,
      minimap: sm.minimap,
      bounds: sm.bounds,
    };

    registerFlyJumps(track, [
      { pct: 0.195, propOffset: 9, kind: 'ravine_bridge', heightAdd: 5.0, label: '⛰️ 飞跃山涧断崖!!', hint: '⛰️ 前方山崖断层 · 冲出隧道飞跃山涧！' },
      { pct: 0.725, propOffset: 9, kind: 'neon_train', heightAdd: 6.2, label: '🚄 飞跃月夜铁道!!', hint: '🚄 前方月夜高坡 · 凌空飞跃霓虹列车！' },
    ]);
    buildTrackShortcuts(track, [
      { entryPct: 0.320, exitPct: 0.360, side: -1, hw: 4.6, style: 'wood', label: '⚡ 断崖木栈近道!!' },
      { entryPct: 0.495, exitPct: 0.555, side: -1, hw: 4.6, style: 'wood', label: '⚡ 绝壁捷径近道!!' },
    ]);
    track.boostPads = buildBoostPads(track, [
      { pct: 0.065, lat: 0 },
      { pct: 0.17, lat: 0 },
      { pct: 0.455, lat: 0 },
      { pct: 0.70, lat: 0 },
      { pct: 0.915, lat: 1.4 },
    ]);
    track.itemBoxRows = buildItemBoxRows(track, [0.085, 0.38, 0.755, 0.90]);
    return track;
  }

  /**
   * 4. 《秋之喵语》 (Autumn Meow Whisper) — ~2,060m winding lakeside maple & ginkgo hillside circuit.
   * Sections: 'autumn_start', 'autumn_bridge', 'autumn_windmill', 'autumn_forest'
   */
  function buildAutumnMeowTrack() {
    var ctrl = [
      // autumn_start: golden maple boulevard heading North (-Z)
      { x: 0, y: 0.0, z: 78, hw: 10.4 },
      { x: 0, y: 0.0, z: 0, hw: 10.4 },
      { x: 0, y: 0.0, z: -78, hw: 10.4 },
      { x: 0, y: 0.0, z: -156, hw: 10.4 },

      // autumn_bridge: wooden covered cat-ear bridge over amber-turquoise lake
      { x: 34, y: 1.4, z: -224, hw: 10.6 },
      { x: 102, y: 2.8, z: -246, hw: 10.2 },
      { x: 192, y: 2.8, z: -246, hw: 10.2 },
      { x: 282, y: 2.8, z: -246, hw: 10.2 },
      { x: 364, y: 2.2, z: -234, hw: 10.4 },

      // autumn_windmill: lakeside peninsula hairpins & sweeping windmill S-curves
      { x: 438, y: 1.4, z: -190, hw: 10.8 },
      { x: 444, y: 1.0, z: -118, hw: 10.8 },
      { x: 364, y: 0.8, z: -86, hw: 10.8 },
      { x: 278, y: 0.8, z: -72, hw: 10.8 },
      { x: 254, y: 0.8, z: -12, hw: 10.8 },
      { x: 328, y: 1.0, z: 18, hw: 10.8 },
      { x: 422, y: 1.2, z: 22, hw: 10.8 },
      { x: 468, y: 1.4, z: 84, hw: 10.8 },
      { x: 416, y: 1.6, z: 146, hw: 10.8 },
      { x: 332, y: 1.8, z: 118, hw: 10.8 },

      // autumn_forest: golden ginkgo hillside switchback + jump crest + maple S-chicane back to start
      { x: 256, y: 2.6, z: 158, hw: 10.6 },
      { x: 266, y: 3.4, z: 234, hw: 10.6 },
      { x: 202, y: 4.0, z: 276, hw: 10.6 },
      { x: 132, y: 2.6, z: 242, hw: 10.6 },
      { x: 112, y: 1.6, z: 162, hw: 10.6 },
      { x: 54, y: 0.8, z: 148, hw: 10.6 },
      { x: 4, y: 0.0, z: 130, hw: 10.4 },
    ];

    var res = resampleClosedSpline3D(ctrl, function (pct) {
      if (pct >= 0.17 && pct < 0.28) return 'autumn_bridge';
      if (pct >= 0.28 && pct < 0.72) return 'autumn_windmill';
      if (pct >= 0.72 && pct < 0.96) return 'autumn_forest';
      return 'autumn_start';
    });

    var samples = res.samples;
    var sampleCount = res.sampleCount;
    var stepLen = res.stepLen;
    var totalLen = res.totalLen;

    // Two dramatic autumn elevation fly-over jumps: lakeside waterfall boathouse & crimson watermill barn!
    var auJump1 = Math.round(sampleCount * 0.312) % sampleCount;
    var jumpIdx = Math.round(sampleCount * 0.83) % sampleCount;
    applyJumpCrest(samples, totalLen, auJump1, 5.6, 44, 28, 1.32, '🌊 飞跃琥珀溪瀑!!');
    applyJumpCrest(samples, totalLen, jumpIdx, 6.4, 48, 30, 1.36, '🎡 飞跃红枫水车磨坊!!');

    computeFrenetAndCurvature(samples, stepLen);

    var sm = buildSectionsAndMinimap(samples, [
      'autumn_start',
      'autumn_bridge',
      'autumn_windmill',
      'autumn_forest',
    ]);
    var sections = sm.sections;

    var startS = 54;
    var startIdx = Math.round(startS / stepLen) % sampleCount;

    var brSec = sections.autumn_bridge;
    var coveredBridgeInfo = makeSpanInfo(samples, brSec.startIndex, brSec.endIndex, 2.8);

    var wmSec = sections.autumn_windmill;
    var windmillIdx = Math.round(lerp(wmSec.startIndex, wmSec.endIndex, 0.48));

    // Amber-turquoise lake sits cleanly beneath the covered bridge without encroaching on peninsula hairpins
    var lakeInfo = {
      x: coveredBridgeInfo.x,
      y: -0.6,
      z: coveredBridgeInfo.z - 6,
      radiusX: 92,
      radiusZ: 52,
      width: 184,
      length: 104,
      len: 104,
      yaw: coveredBridgeInfo.yaw,
      bridgeStartIndex: brSec.startIndex,
      bridgeEndIndex: brSec.endIndex,
    };

    var track = {
      map: MAP_BY_ID['autumn-meow'],
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      trackLength: totalLen,
      length: totalLen,
      startS: startS,
      startIndex: startIdx,
      coveredBridgeInfo: coveredBridgeInfo,
      lakeInfo: lakeInfo,
      windmillIndex: windmillIdx,
      jumpIndex: jumpIdx,
      sections: sections,
      minimap: sm.minimap,
      bounds: sm.bounds,
    };

    registerFlyJumps(track, [
      { pct: 0.312, propOffset: 9, kind: 'watermill_barn', heightAdd: 5.6, label: '🌊 飞跃琥珀溪瀑!!', hint: '🌊 前方廊桥高台 · 冲刺飞跃琥珀溪瀑！' },
      { pct: 0.830, propOffset: 9, kind: 'watermill_barn', heightAdd: 6.4, label: '🎡 飞跃红枫水车磨坊!!', hint: '🎡 前方银杏高丘 · 凌空飞跃红枫水车磨坊！' },
    ]);
    buildTrackShortcuts(track, [
      { entryPct: 0.480, exitPct: 0.540, side: -1, hw: 4.8, style: 'maple', label: '⚡ 红枫木桥近道!!' },
      { entryPct: 0.600, exitPct: 0.670, side: 1, hw: 4.8, style: 'maple', label: '⚡ 风车湖畔近道!!' },
    ]);
    track.boostPads = buildBoostPads(track, [
      { pct: 0.085, lat: 0 },
      { pct: 0.285, lat: 0 },
      { pct: 0.56, lat: 1.5 },
      { pct: 0.805, lat: 0 },
      { pct: 0.915, lat: -1.4 },
    ]);
    track.itemBoxRows = buildItemBoxRows(track, [0.115, 0.43, 0.72, 0.885]);
    return track;
  }

  /**
   * 5. 《喵华城》 (Meow China Palace) — ~2,180m Nine-Bend Imperial Courtyard & Lantern Market circuit.
   * Sections: 'china_start', 'china_bridge', 'china_palace', 'china_lanterns'
   */
  function buildMeowChinaTrack() {
    var ctrl = [
      // china_start: grand vermilion lantern street heading North (-Z) through Cat-Ear Paifang gate
      { x: 0, y: 0.0, z: 76, hw: 10.2 },
      { x: 0, y: 0.0, z: 0, hw: 10.2 },
      { x: 0, y: 0.0, z: -76, hw: 10.2 },
      { x: 0, y: 0.0, z: -152, hw: 10.2 },

      // china_bridge: carved white marble arch bridge cresting smoothly (+4.2m) over emerald pink-lotus pond
      { x: 28, y: 0.6, z: -218, hw: 10.4 },
      { x: 92, y: 2.2, z: -244, hw: 10.0 },
      { x: 168, y: 4.2, z: -244, hw: 10.0 },
      { x: 244, y: 2.2, z: -244, hw: 10.0 },
      { x: 318, y: 0.8, z: -222, hw: 10.2 },

      // china_palace: Nine-Bend Imperial Courtyard Labyrinth (hairpins + pagoda overlook + inner Z-bends + 2nd paifang)
      { x: 398, y: 1.2, z: -186, hw: 10.4 },
      { x: 416, y: 1.8, z: -116, hw: 10.4 },
      { x: 342, y: 2.4, z: -90, hw: 10.6 },
      { x: 242, y: 2.8, z: -104, hw: 10.6 },
      { x: 170, y: 3.0, z: -72, hw: 10.6 },
      { x: 172, y: 3.0, z: -4, hw: 10.6 },
      { x: 256, y: 2.8, z: 12, hw: 10.6 },
      { x: 356, y: 2.4, z: 12, hw: 10.6 },
      { x: 422, y: 2.0, z: 62, hw: 10.6 },
      { x: 398, y: 1.8, z: 132, hw: 10.6 },
      { x: 318, y: 1.4, z: 124, hw: 10.6 },
      { x: 248, y: 1.2, z: 104, hw: 10.6 },
      { x: 196, y: 1.0, z: 152, hw: 10.6 },
      { x: 242, y: 0.6, z: 222, hw: 10.4 },

      // china_lanterns: red-lantern teahouse market straight + jump crest + final double-90 chicane
      { x: 204, y: 0.2, z: 280, hw: 10.4 },
      { x: 128, y: 0.0, z: 282, hw: 10.4 },
      { x: 96, y: 0.0, z: 212, hw: 10.4 },
      { x: 46, y: 0.0, z: 178, hw: 10.4 },
      { x: 2, y: 0.0, z: 138, hw: 10.2 },
    ];

    var res = resampleClosedSpline3D(ctrl, function (pct) {
      if (pct >= 0.16 && pct < 0.26) return 'china_bridge';
      if (pct >= 0.26 && pct < 0.82) return 'china_palace';
      if (pct >= 0.82 && pct < 0.96) return 'china_lanterns';
      return 'china_start';
    });

    var samples = res.samples;
    var sampleCount = res.sampleCount;
    var stepLen = res.stepLen;
    var totalLen = res.totalLen;

    // Two dramatic imperial elevation fly-over jumps: Dragon Boat Lotus Pond & Jade-Roofed Teahouse Pavilion!
    var chJump1 = Math.round(sampleCount * 0.205) % sampleCount;
    var jumpIdx = Math.round(sampleCount * 0.86) % sampleCount;
    applyJumpCrest(samples, totalLen, chJump1, 4.4, 42, 26, 1.32, '🐉 飞跃荷塘龙舟!!');
    applyJumpCrest(samples, totalLen, jumpIdx, 6.5, 48, 30, 1.36, '🏮 飞跃飞檐茶楼!!');

    computeFrenetAndCurvature(samples, stepLen);

    var sm = buildSectionsAndMinimap(samples, [
      'china_start',
      'china_bridge',
      'china_palace',
      'china_lanterns',
    ]);
    var sections = sm.sections;

    var startS = 54;
    var startIdx = Math.round(startS / stepLen) % sampleCount;
    var paifangIdx = Math.round((startS + 36) / stepLen) % sampleCount;

    var brSec = sections.china_bridge;
    var marbleBridgeInfo = makeSpanInfo(samples, brSec.startIndex, brSec.endIndex);

    var palSec = sections.china_palace;
    var pagodaIdx = Math.round(lerp(palSec.startIndex, palSec.endIndex, 0.52));
    var paifang2Idx = Math.round(lerp(palSec.startIndex, palSec.endIndex, 0.90));

    var pondInfo = {
      x: marbleBridgeInfo.x,
      y: -0.6,
      z: marbleBridgeInfo.z,
      radiusX: 74,
      radiusZ: 46,
      width: 148,
      length: 92,
      len: 92,
      yaw: marbleBridgeInfo.yaw,
      bridgeStartIndex: brSec.startIndex,
      bridgeEndIndex: brSec.endIndex,
    };

    var track = {
      map: MAP_BY_ID['meow-china'],
      samples: samples,
      sampleCount: sampleCount,
      stepLen: stepLen,
      trackLength: totalLen,
      length: totalLen,
      startS: startS,
      startIndex: startIdx,
      paifangIndex: paifangIdx,
      paifang2Index: paifang2Idx,
      marbleBridgeInfo: marbleBridgeInfo,
      pagodaIndex: pagodaIdx,
      pondInfo: pondInfo,
      jumpIndex: jumpIdx,
      sections: sections,
      minimap: sm.minimap,
      bounds: sm.bounds,
    };

    registerFlyJumps(track, [
      { pct: 0.205, propOffset: 8, kind: 'dragon_boat', heightAdd: 4.4, label: '🐉 飞跃荷塘龙舟!!', hint: '🐉 前方白玉高桥 · 冲刺飞跃荷塘龙舟！' },
      { pct: 0.860, propOffset: 9, kind: 'jade_teahouse', heightAdd: 6.5, label: '🏮 飞跃飞檐茶楼!!', hint: '🏮 前方集市高台 · 凌空飞跃琉璃茶楼屋顶！' },
    ]);
    buildTrackShortcuts(track, [
      { entryPct: 0.475, exitPct: 0.535, side: -1, hw: 4.8, style: 'palace', label: '⚡ 御花园月洞近道!!' },
      { entryPct: 0.635, exitPct: 0.695, side: 1, hw: 4.8, style: 'palace', label: '⚡ 南宫灯笼近道!!' },
    ]);
    track.boostPads = buildBoostPads(track, [
      { pct: 0.085, lat: 0 },
      { pct: 0.18, lat: 0 },
      { pct: 0.56, lat: -1.4 },
      { pct: 0.835, lat: 0 },
      { pct: 0.925, lat: 1.4 },
    ]);
    track.itemBoxRows = buildItemBoxRows(track, [0.11, 0.42, 0.72, 0.90]);
    return track;
  }

  function buildTrack(mapId) {
    var spec = MAP_BY_ID[mapId] || MAP_BY_CODE[mapId] || MAPS[0];
    if (spec.id === 'city-11') return buildCity11Track();
    if (spec.id === 'akina-meow') return buildAkinaMeowTrack();
    if (spec.id === 'autumn-meow') return buildAutumnMeowTrack();
    if (spec.id === 'meow-china') return buildMeowChinaTrack();
    return buildOldPipeTrack();
  }

  /**
   * Smoothly interpolates the 3D Frenet frame at any track distance `s` (wrapped to [0, trackLength)).
   */
  function sampleTrack(track, s) {
    var norm = ((s % track.trackLength) + track.trackLength) % track.trackLength;
    var fIdx = norm / track.stepLen;
    var i0 = Math.floor(fIdx) % track.sampleCount;
    var i1 = (i0 + 1) % track.sampleCount;
    var t = fIdx - Math.floor(fIdx);
    var a = track.samples[i0];
    var b = track.samples[i1];

    var dYaw = b.yaw - a.yaw;
    while (dYaw > Math.PI) dYaw -= TAU;
    while (dYaw < -Math.PI) dYaw += TAU;

    return {
      index: i0,
      s: norm,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      z: lerp(a.z, b.z, t),
      tx: lerp(a.tx, b.tx, t),
      ty: lerp(a.ty, b.ty, t),
      tz: lerp(a.tz, b.tz, t),
      rx: lerp(a.rx, b.rx, t),
      ry: 0,
      rz: lerp(a.rz, b.rz, t),
      ux: lerp(a.ux, b.ux, t),
      uy: lerp(a.uy, b.uy, t),
      uz: lerp(a.uz, b.uz, t),
      hw: lerp(a.hw, b.hw, t),
      pipe: lerp(a.pipe, b.pipe, t),
      jump: lerp(a.jump, b.jump, t),
      jumpPower: lerp(a.jumpPower || 1.0, b.jumpPower || 1.0, t),
      flyLabel: t < 0.5 ? (a.flyLabel || '') : (b.flyLabel || ''),
      curvature: lerp(a.curvature, b.curvature, t),
      yaw: a.yaw + dYaw * t,
      sec: t < 0.5 ? a.sec : b.sec,
    };
  }

  /**
   * Converts track-space (s, lateralOffset) into exact 3D world position.
   */
  function trackToWorld(track, s, lateral, yOffset) {
    var fr = sampleTrack(track, s);
    var u = clamp(lateral, -fr.hw + 0.6, fr.hw - 0.6);
    var pipeLift = fr.pipe * (u * u) * 0.045;
    var pipeRoll = -fr.pipe * u * 0.048;
    var h = (yOffset || 0) + pipeLift;
    return {
      x: fr.x + fr.rx * u + fr.ux * h,
      y: fr.y + fr.uy * h,
      z: fr.z + fr.rz * u + fr.uz * h,
      frame: fr,
      pipeRoll: pipeRoll,
      pipeLift: pipeLift,
    };
  }

  function getTrackHint(track, s) {
    var curFr = sampleTrack(track, s);
    var curSec = curFr.sec;
    var totalLen = track.trackLength;
    var mapId = (track.map && track.map.id) || 'old-pipe';

    // Universal QQ-Speed Inner U-Turn Shortcut Ahead Alert!
    if (Array.isArray(track.shortcuts) && track.shortcuts.length > 0) {
      for (var sci = 0; sci < track.shortcuts.length; sci++) {
        var sc = track.shortcuts[sci];
        var dSc = forwardDist(curFr.s, sc.entryS, totalLen);
        if (dSc >= 8 && dSc <= 74) {
          return {
            kind: 'shortcut',
            label: (sc.side > 0 ? '⚡ 右侧内弯近道 ▶ 贴右切入！' : '⚡ 左侧内弯近道 ◀ 贴左切入！'),
          };
        }
      }
    }

    // Universal Elevation Fly-Over Jump Ahead Alert!
    if (Array.isArray(track.flyJumps) && track.flyJumps.length > 0) {
      for (var fji = 0; fji < track.flyJumps.length; fji++) {
        var fj = track.flyJumps[fji];
        var dFj = forwardDist(curFr.s, fj.takeoffS, totalLen);
        if (dFj >= 12 && dFj <= 86) {
          return { kind: 'jump', label: fj.hint || fj.label };
        }
      }
    }

    if (mapId === 'old-pipe') {
      if (typeof track.jumpIndex === 'number' && track.samples[track.jumpIndex]) {
        var dJump = forwardDist(curFr.s, track.samples[track.jumpIndex].s, totalLen);
        if (dJump >= 18 && dJump <= 95) {
          return { kind: 'jump', label: '🏗️ 前方喵工地飞跃坡！' };
        }
      }
      if (typeof track.factoryGateIndex === 'number' && track.samples[track.factoryGateIndex]) {
        var dGate = forwardDist(curFr.s, track.samples[track.factoryGateIndex].s, totalLen);
        if (dGate >= 4 && dGate <= 46) {
          return { kind: 'factory', label: '🏭 前方安全喵厂房门！' };
        }
      }
      var maxAbs0 = 0;
      var dir0 = 0;
      for (var d0 = 24; d0 <= 120; d0 += 12) {
        var fr0 = sampleTrack(track, s + d0);
        if (d0 <= 92 && fr0.sec === 'port_pipes' && curSec !== 'port_pipes') {
          return { kind: 'port', label: '📦 前方猫爪集装箱直道！' };
        }
        if (d0 <= 92 && fr0.sec === 'twin_bridge' && curSec !== 'twin_bridge') {
          return { kind: 'bridge', label: '🌉 前方双弧金桥冲刺！' };
        }
        if (Math.abs(fr0.curvature) > maxAbs0) {
          maxAbs0 = Math.abs(fr0.curvature);
          dir0 = fr0.curvature > 0 ? 1 : -1;
        }
      }
      if (maxAbs0 >= 0.0115) {
        return {
          kind: dir0 > 0 ? 'right' : 'left',
          label: dir0 > 0 ? '▶ 前方急右弯 · Shift 漂移' : '◀ 前方急左弯 · Shift 漂移',
        };
      }
      return null;
    }

    if (mapId === 'city-11') {
      if (typeof track.castleGateIndex === 'number' && track.samples[track.castleGateIndex]) {
        var dCast = forwardDist(curFr.s, track.samples[track.castleGateIndex].s, totalLen);
        if (dCast >= 10 && dCast <= 80) {
          return { kind: 'castle', label: '🏰 前方双塔城堡高架门！' };
        }
      }
      if (typeof track.clocktowerIndex === 'number' && track.samples[track.clocktowerIndex]) {
        var dClk = forwardDist(curFr.s, track.samples[track.clocktowerIndex].s, totalLen);
        if (dClk >= 10 && dClk <= 78) {
          return { kind: 'clocktower', label: '🕰️ 前方猫耳钟楼广场冲刺！' };
        }
      }
      var maxAbs1 = 0;
      var dir1 = 0;
      for (var d1 = 24; d1 <= 110; d1 += 12) {
        var fr1 = sampleTrack(track, s + d1);
        if (d1 <= 84 && fr1.sec === 'city_coast' && curSec !== 'city_coast') {
          return { kind: 'coast', label: '🌊 前方海岸高架长廊 · 贴弯加速！' };
        }
        if (d1 <= 88 && fr1.sec === 'city_uturn' && curSec !== 'city_uturn') {
          return { kind: 'uturn', label: '🔁 前方十一城连续 U 弯 · 准备连漂！' };
        }
        if (Math.abs(fr1.curvature) > maxAbs1) {
          maxAbs1 = Math.abs(fr1.curvature);
          dir1 = fr1.curvature > 0 ? 1 : -1;
        }
      }
      if (maxAbs1 >= 0.0115) {
        return {
          kind: dir1 > 0 ? 'right' : 'left',
          label: dir1 > 0 ? '▶ 前方急右弯 · Shift 漂移' : '◀ 前方急左弯 · Shift 漂移',
        };
      }
      return null;
    }

    if (mapId === 'akina-meow') {
      if (typeof track.tunnelStartIndex === 'number' && track.samples[track.tunnelStartIndex]) {
        var dTun = forwardDist(curFr.s, track.samples[track.tunnelStartIndex].s, totalLen);
        if (dTun >= 12 && dTun <= 84 && curSec !== 'akina_tunnel') {
          return { kind: 'tunnel', label: '🚇 前方猫耳山岳霓虹隧道！' };
        }
      }
      if (Array.isArray(track.hairpinIndices)) {
        for (var hi = 0; hi < track.hairpinIndices.length; hi++) {
          var hpSample = track.samples[track.hairpinIndices[hi]];
          if (!hpSample) continue;
          var dHp = forwardDist(curFr.s, hpSample.s, totalLen);
          if (dHp >= 6 && dHp <= 68) {
            var hpRight = hpSample.curvature >= 0;
            return {
              kind: hpRight ? 'right' : 'left',
              label:
                '⛰️ 五连发卡弯 #' +
                (hi + 1) +
                (hpRight ? ' ▶ 急右发卡 · Shift 漂移！' : ' ◀ 急左发卡 · Shift 漂移！'),
            };
          }
        }
      }
      if (typeof track.tofuShopIndex === 'number' && track.samples[track.tofuShopIndex]) {
        var dTofu = forwardDist(curFr.s, track.samples[track.tofuShopIndex].s, totalLen);
        if (dTofu >= 4 && dTofu <= 56) {
          return { kind: 'tofu', label: '🏮 前方藤原喵豆腐店！' };
        }
      }
      var maxAbs2 = 0;
      var dir2 = 0;
      for (var d2 = 24; d2 <= 108; d2 += 12) {
        var fr2 = sampleTrack(track, s + d2);
        if (d2 <= 84 && fr2.sec === 'akina_valley' && curSec !== 'akina_valley') {
          return { kind: 'valley', label: '🌙 冲出五连弯 · 月夜山谷全速直道！' };
        }
        if (d2 <= 84 && fr2.sec === 'akina_climb' && curSec !== 'akina_climb') {
          return { kind: 'climb', label: '🌲 前方杉木盘山爬坡！' };
        }
        if (Math.abs(fr2.curvature) > maxAbs2) {
          maxAbs2 = Math.abs(fr2.curvature);
          dir2 = fr2.curvature > 0 ? 1 : -1;
        }
      }
      if (maxAbs2 >= 0.0115) {
        return {
          kind: dir2 > 0 ? 'right' : 'left',
          label: dir2 > 0 ? '▶ 前方急右弯 · Shift 漂移' : '◀ 前方急左弯 · Shift 漂移',
        };
      }
      return null;
    }

    if (mapId === 'autumn-meow') {
      if (typeof track.jumpIndex === 'number' && track.samples[track.jumpIndex]) {
        var dAj = forwardDist(curFr.s, track.samples[track.jumpIndex].s, totalLen);
        if (dAj >= 16 && dAj <= 90) {
          return { kind: 'jump', label: '🍁 前方金色银杏丘陵飞跃坡！' };
        }
      }
      if (track.coveredBridgeInfo && track.samples[track.coveredBridgeInfo.startIndex]) {
        var dAb = forwardDist(curFr.s, track.samples[track.coveredBridgeInfo.startIndex].s, totalLen);
        if (dAb >= 10 && dAb <= 86 && curSec !== 'autumn_bridge') {
          return { kind: 'bridge', label: '🌉 前方猫耳木廊桥 · 横跨琥珀湖！' };
        }
      }
      if (typeof track.windmillIndex === 'number' && track.samples[track.windmillIndex]) {
        var dWm = forwardDist(curFr.s, track.samples[track.windmillIndex].s, totalLen);
        if (dWm >= 10 && dWm <= 84) {
          return { kind: 'windmill', label: '🌾 前方红顶猫耳大风车弯道！' };
        }
      }
      var maxAbs3 = 0;
      var dir3 = 0;
      for (var d3 = 24; d3 <= 108; d3 += 12) {
        var fr3 = sampleTrack(track, s + d3);
        if (Math.abs(fr3.curvature) > maxAbs3) {
          maxAbs3 = Math.abs(fr3.curvature);
          dir3 = fr3.curvature > 0 ? 1 : -1;
        }
      }
      if (maxAbs3 >= 0.0115) {
        return {
          kind: dir3 > 0 ? 'right' : 'left',
          label: dir3 > 0 ? '▶ 前方急右弯 · Shift 漂移' : '◀ 前方急左弯 · Shift 漂移',
        };
      }
      return null;
    }

    if (mapId === 'meow-china') {
      if (typeof track.jumpIndex === 'number' && track.samples[track.jumpIndex]) {
        var dCj = forwardDist(curFr.s, track.samples[track.jumpIndex].s, totalLen);
        if (dCj >= 14 && dCj <= 86) {
          return { kind: 'jump', label: '🏮 前方红灯笼茶坊飞跃坡！' };
        }
      }
      if (track.marbleBridgeInfo && track.samples[track.marbleBridgeInfo.startIndex]) {
        var dCb = forwardDist(curFr.s, track.samples[track.marbleBridgeInfo.startIndex].s, totalLen);
        if (dCb >= 10 && dCb <= 86 && curSec !== 'china_bridge') {
          return { kind: 'bridge', label: '🪷 前方汉白玉拱桥跨荷塘！' };
        }
      }
      if (typeof track.pagodaIndex === 'number' && track.samples[track.pagodaIndex]) {
        var dPg = forwardDist(curFr.s, track.samples[track.pagodaIndex].s, totalLen);
        if (dPg >= 10 && dPg <= 84) {
          return { kind: 'pagoda', label: '🗼 前方飞檐宝塔宫墙回环！' };
        }
      }
      if (typeof track.paifangIndex === 'number' && track.samples[track.paifangIndex]) {
        var dPf = forwardDist(curFr.s, track.samples[track.paifangIndex].s, totalLen);
        if (dPf >= 6 && dPf <= 62) {
          return { kind: 'paifang', label: '🏯 前方朱红猫耳大牌坊！' };
        }
      }
      if (typeof track.paifang2Index === 'number' && track.samples[track.paifang2Index]) {
        var dPf2 = forwardDist(curFr.s, track.samples[track.paifang2Index].s, totalLen);
        if (dPf2 >= 8 && dPf2 <= 70) {
          return { kind: 'paifang', label: '🏯 穿过宫墙牌坊 · 进入红灯笼集市！' };
        }
      }
      var maxAbs4 = 0;
      var dir4 = 0;
      for (var d4 = 24; d4 <= 108; d4 += 12) {
        var fr4 = sampleTrack(track, s + d4);
        if (Math.abs(fr4.curvature) > maxAbs4) {
          maxAbs4 = Math.abs(fr4.curvature);
          dir4 = fr4.curvature > 0 ? 1 : -1;
        }
      }
      if (maxAbs4 >= 0.0115) {
        return {
          kind: dir4 > 0 ? 'right' : 'left',
          label: dir4 > 0 ? '▶ 前方急右弯 · Shift 漂移' : '◀ 前方急左弯 · Shift 漂移',
        };
      }
      return null;
    }

    return null;
  }

  /* --------------------------------------------------- Racer & Race State */

  function createRacer(opts) {
    var seat = opts.seat || 0;
    var track = opts.track;
    var gridLat = [-3.4, 3.4, -3.4, 3.4];
    var gridBack = [6, 12, 18, 24];
    var startS = ((track.startS - gridBack[seat % 4]) % track.trackLength + track.trackLength) % track.trackLength;
    var wpos = trackToWorld(track, startS, gridLat[seat % 4], 0);

    return {
      seat: seat,
      uid: opts.uid || 'ai_' + seat,
      name: opts.name || '小黑猫',
      breed: opts.breed || 'black',
      driver: opts.driver || null,
      avatarDataUrl: opts.avatarDataUrl || null,
      kartId: opts.kartId || KARTS[seat % KARTS.length].id,
      isHuman: Boolean(opts.isHuman),
      isLocal: Boolean(opts.isLocal),
      isAi: Boolean(opts.isAi),
      aiProfile: opts.aiProfile || null,
      aiMiniDecision: 0,
      aiAirDecision: 0,
      aiShortcutDecision: 0,
      aiShortcutId: -1,
      shortcutId: -1,
      shortcutS: 0,
      shortcutLat: 0,
      shortcutBaseTotalDist: 0,
      shortcutCooldown: 0,

      // 3D Track kinematics & Jump Physics
      s: startS,
      prevS: startS,
      totalDist: -gridBack[seat % 4],
      lat: gridLat[seat % 4],
      vLat: 0,
      speed: 0,
      airY: 0,
      airVy: 0,
      groundY: wpos.y,
      isAirborne: false,
      airTime: 0,
      worldX: wpos.x,
      worldY: wpos.y,
      worldZ: wpos.z,
      worldYaw: wpos.frame.yaw,
      worldPitch: Math.asin(clamp(wpos.frame.ty, -0.6, 0.6)),
      worldRoll: wpos.pipeRoll,

      lap: 1,
      crossedStart: false,
      lapStartMs: 0,
      bestLapMs: 0,
      finished: false,
      finishMs: 0,
      rank: seat + 1,

      // Authentic QQ-Speed Pro Drift & Boost System
      drifting: false,
      driftDir: 0,
      lastDriftDir: 0,
      driftTime: 0,
      driftTier: 0,        // 1 blue, 2 violet, 3 gold
      driftSlip: 0,        // real slip-angle momentum in radians (-1.02..+1.02 rad ~ 58 deg)
      driftAngle: 0,       // alias of driftSlip for HUD/renderer telemetry
      driftYaw: 0,         // visual 3D chassis yaw in radians (-1.02..+1.02)
      quickExitTimer: 0,   // fast straightening window after cut-drift / quick-exit / drift exit
      cutDriftWindow: 0,   // brief post-release grace window for keyboard shift double-tap cut-drift
      driftGlideTimer: 0,  // QQ-Speed PC quick-tap Shift inertial drift glide carry
      shiftBufferTimer: 0, // 0.16s pre-turn Shift input buffer
      lastShiftHeld: false,
      airBoostUsed: false, // mid-air boost (空喷) flag per jump
      steerVisual: 0,
      n2oCharge: 0,        // 0..100
      n2oTanks: 0,         // 0..2
      miniBoostWindow: 0,
      miniBoostCount: 0,   // remaining manual ↑ mini-boost taps available (0..2)
      miniBoostUsed: 0,    // manual ↑ mini-boost taps already fired in current window (0..2)
      aiFirstMiniDecision: 0,
      boostType: 'none',   // 'none'|'mini'|'double'|'n2o'|'wcw'|'cww'
      boostTimer: 0,
      n2oTimer: 0,
      miniTimer: 0,
      wallGrace: 0,

      // Road Boost Pads & QQ-Speed Item Mode state
      items: [],           // max 2 slots
      shieldTimer: 0,
      spinTimer: 0,
      zapTimer: 0,
      magnetTimer: 0,
      magnetTargetSeat: -1,
      padTimer: 0,
      padCooldown: 0,
      lockedByMissile: false,
      aiItemCooldown: 0,

      // Phase-accumulated animations & telemetry
      wheelPhase: seat * 1.1,
      scarfPhase: seat * 1.7,
      spinPhase: 0,
      peakKmh: 0,
      driftTotalSec: 0,
      cwwCount: 0,
      liveCpm: 0,

      // Render-interpolation scratch fields (for fixed-timestep 60/120/144Hz zero-jitter visuals)
      prevWorldX: wpos.x,
      prevWorldY: wpos.y,
      prevWorldZ: wpos.z,
      prevGroundY: wpos.y,
      prevAirY: 0,
      prevWorldYaw: wpos.frame.yaw,
      prevDriftYaw: 0,
      prevWorldPitch: Math.asin(clamp(wpos.frame.ty, -0.6, 0.6)),
      prevWorldRoll: wpos.pipeRoll,
      renderX: wpos.x,
      renderY: wpos.y,
      renderZ: wpos.z,
      renderGroundY: wpos.y,
      renderAirY: 0,
      renderYaw: wpos.frame.yaw,
      renderDriftYaw: 0,
      renderPitch: Math.asin(clamp(wpos.frame.ty, -0.6, 0.6)),
      renderRoll: wpos.pipeRoll,

      // Adaptive Snapshot Interpolation Buffer + Cubic Hermite Spline + Visual Error Decay state
      remoteTarget: null,
      remoteSnaps: [],
      netClockOffsetMs: null,
      netLastTransitMs: null,
      netJitterMs: 14,
      netSmoothDelayMs: 118,
      netLastRecvMs: 0,
      netSynthTimeMs: 0,
      netInited: false,
      visErrWx: 0,
      visErrWy: 0,
      visErrWz: 0,
    };
  }

  function buildInitialItemBoxes(track) {
    var boxes = [];
    var rows = track.itemBoxRows || [];
    var colFracs = [-0.54, -0.18, 0.18, 0.54];
    for (var r = 0; r < rows.length; r++) {
      var rowS = rows[r];
      var fr = sampleTrack(track, rowS);
      var spread = Math.min(fr.hw - 1.8, 7.2);
      for (var c = 0; c < colFracs.length; c++) {
        var bLat = colFracs[c] * spread;
        var wp = trackToWorld(track, rowS, bLat, 0);
        boxes.push({
          id: 'box_' + r + '_' + c,
          s: rowS,
          lat: bLat,
          x: wp.x,
          y: wp.y,
          z: wp.z,
          yaw: wp.frame.yaw,
          active: true,
          respawnTimer: 0,
        });
      }
    }
    return boxes;
  }

  function createRaceState(opts) {
    var mapId = (opts && opts.mapId) || 'old-pipe';
    var mode = (opts && opts.mode === 'item') ? 'item' : 'speed';
    var track = buildTrack(mapId);
    var laps = clamp((opts && opts.laps) || 3, 1, 5);
    var seed = (opts && opts.seed) || 202604;
    var players = (opts && opts.players) || [
      { seat: 0, uid: 'local', name: '小黑猫', breed: 'black', kartId: 'box_rookie', isHuman: true, isLocal: true, isAi: false },
    ];

    var aiDiffKey = (opts && AI_DIFFICULTIES[opts.aiDifficulty]) ? opts.aiDifficulty : 'chill';
    var aiDiffSpec = AI_DIFFICULTIES[aiDiffKey] || AI_DIFFICULTIES.chill;
    var aiFill = !(opts && opts.aiFill === false);
    var racers = [];
    var aiCursor = 0;
    for (var s = 0; s < 4; s++) {
      var found = null;
      for (var p = 0; p < players.length; p++) {
        if (players[p].seat === s) {
          found = players[p];
          break;
        }
      }
      if (found) {
        var foundProf = found.isAi ? AI_PROFILES[aiCursor++ % AI_PROFILES.length] : null;
        racers.push(createRacer({
          seat: s,
          uid: found.uid,
          name: found.name,
          breed: found.breed,
          driver: found.driver || null,
          avatarDataUrl: found.avatarDataUrl || null,
          kartId: found.isAi
            ? resolveAiKartId(found.kartId || (foundProf && foundProf.kartId), aiDiffSpec)
            : (found.kartId || KARTS[s % KARTS.length].id),
          isHuman: !found.isAi,
          isLocal: Boolean(found.isLocal),
          isAi: Boolean(found.isAi),
          aiProfile: foundProf,
          track: track,
        }));
      } else if (aiFill) {
        var prof = AI_PROFILES[aiCursor++ % AI_PROFILES.length];
        racers.push(createRacer({
          seat: s,
          uid: 'ai_' + s,
          name: prof.name,
          breed: prof.breed,
          driver: null,
          kartId: resolveAiKartId(prof.kartId, aiDiffSpec),
          isHuman: false,
          isLocal: false,
          isAi: true,
          aiProfile: prof,
          track: track,
        }));
      }
    }

    return {
      phase: 'countdown', // 'lobby' | 'countdown' | 'racing' | 'finished'
      mode: mode,         // 'speed' | 'item'
      countdown: 3.1,
      goBannerTimer: 0,
      superStartWindow: 0,
      superStartChecked: false,
      elapsedMs: 0,
      laps: laps,
      track: track,
      racers: racers,
      itemBoxes: mode === 'item' ? buildInitialItemBoxes(track) : [],
      hazards: [],
      projectiles: [],
      lightningFx: [],
      nextEntityId: 1,
      skids: [],          // 3D persistent tire mark ring buffer (max 420, zero-GC)
      skidCursor: 0,
      events: [],
      finishOrder: [],
      rng: createRng(seed ^ 0x5f3759df),
      aiDifficulty: aiDiffKey,
      autoThrottle: opts && typeof opts.autoThrottle === 'boolean' ? opts.autoThrottle : true,
      typingBoostEnabled: opts && typeof opts.typingBoostEnabled === 'boolean' ? opts.typingBoostEnabled : true,
    };
  }

  function pushEvent(state, ev) {
    if (state.events.length < 64) state.events.push(ev);
  }

  function addN2oCharge(state, racer, delta) {
    if (delta <= 0 || state.mode === 'item') return;
    racer.n2oCharge += delta;
    while (racer.n2oCharge >= 100) {
      if (racer.n2oTanks < MAX_N2O_TANKS) {
        racer.n2oCharge -= 100;
        racer.n2oTanks += 1;
        if (racer.isLocal) {
          pushEvent(state, { kind: 'tank_full', seat: racer.seat, tanks: racer.n2oTanks });
        }
      } else {
        racer.n2oCharge = 100;
        break;
      }
    }
  }

  function triggerMiniOrDoubleBoost(state, racer, isDouble) {
    var dur = isDouble ? 1.25 : 0.95;
    if (racer.n2oTimer > 0.05) {
      // N2O already active + mini/double boost:
      // Superimpose CWW/WCW burst speed for miniTimer WITHOUT extending n2oTimer!
      var keepWcw = racer.boostType === 'wcw';
      var superDur = isDouble ? 1.30 : 0.95;
      racer.miniTimer = Math.max(racer.miniTimer, superDur);
      racer.boostType = keepWcw ? 'wcw' : 'cww';
      racer.boostTimer = Math.max(racer.n2oTimer, racer.miniTimer);
      racer.speed = Math.max(racer.speed + 9.0, BASE_MAX_SPEED + 34.0);
      racer.cwwCount += 1;
      pushEvent(state, {
        kind: 'trick',
        seat: racer.seat,
        trick: keepWcw ? 'wcw' : 'cww',
        label: keepWcw
          ? (isDouble ? '⚡ WCW 氮气叠喷!!' : '⚡ WCW 超级喷!!')
          : (isDouble ? '⚡ CWW 四喷狂飙!!' : '⚡ CWW 超级氮气喷!!'),
      });
    } else if (isDouble) {
      racer.miniTimer = Math.max(racer.miniTimer, dur);
      racer.boostType = 'double';
      racer.boostTimer = Math.max(racer.boostTimer, dur);
      racer.speed = Math.max(racer.speed + 7.5, BASE_MAX_SPEED + 12.0);
      pushEvent(state, { kind: 'trick', seat: racer.seat, trick: 'double', label: '🔥 双喷!' });
    } else {
      racer.miniTimer = Math.max(racer.miniTimer, dur);
      racer.boostType = 'mini';
      racer.boostTimer = Math.max(racer.boostTimer, dur);
      racer.speed = Math.max(racer.speed + 4.8, BASE_MAX_SPEED + 4.5);
      pushEvent(state, { kind: 'trick', seat: racer.seat, trick: 'mini', label: '💨 小喷!' });
    }
  }

  function triggerN2o(state, racer) {
    if (racer.n2oTanks <= 0) return false;
    racer.n2oTanks -= 1;
    racer.n2oTimer = 3.25;

    if (racer.miniTimer > 0.05) {
      // Mini/double boost already active BEFORE N2O -> W + C (+ W) = authentic WCW!
      racer.boostType = 'wcw';
      racer.boostTimer = 3.25;
      racer.miniTimer = Math.max(racer.miniTimer, 1.25);
      racer.speed = Math.max(racer.speed + 10.0, BASE_MAX_SPEED + 32.0);
      if (racer.miniBoostCount >= 1) {
        // Keep remaining W window generously open so ↑ + Ctrl + ↑ (WCW) feels effortless!
        racer.miniBoostWindow = Math.max(racer.miniBoostWindow, 1.45);
      } else {
        racer.miniBoostWindow = 0;
      }
      racer.cwwCount += 1;
      pushEvent(state, { kind: 'trick', seat: racer.seat, trick: 'wcw', label: '⚡ WCW 超级喷!!' });
    } else {
      // N2O pressed BEFORE mini boosts (Ctrl + ↑ + ↑ = CWW!)
      racer.boostType = 'n2o';
      racer.boostTimer = 3.25;
      racer.speed = Math.max(racer.speed + 9.5, BASE_MAX_SPEED + 22.0);
      if (racer.miniBoostWindow > 0) {
        racer.miniBoostWindow = Math.max(racer.miniBoostWindow, 1.50);
      }
      pushEvent(state, { kind: 'n2o', seat: racer.seat });
    }
    return true;
  }

  /* --------------------------------------------------- QQ-Speed Item Mode */

  function rollWeightedItem(state, rank) {
    var table;
    if (rank <= 1) {
      table = [
        { id: 'banana', w: 36 },
        { id: 'shield', w: 34 },
        { id: 'nitro', w: 16 },
        { id: 'magnet', w: 8 },
        { id: 'missile', w: 6 },
      ];
    } else if (rank === 2) {
      table = [
        { id: 'missile', w: 24 },
        { id: 'shield', w: 20 },
        { id: 'banana', w: 18 },
        { id: 'magnet', w: 18 },
        { id: 'nitro', w: 14 },
        { id: 'lightning', w: 6 },
      ];
    } else if (rank === 3) {
      table = [
        { id: 'missile', w: 24 },
        { id: 'magnet', w: 24 },
        { id: 'nitro', w: 22 },
        { id: 'lightning', w: 16 },
        { id: 'shield', w: 10 },
        { id: 'banana', w: 4 },
      ];
    } else {
      table = [
        { id: 'lightning', w: 28 },
        { id: 'magnet', w: 24 },
        { id: 'nitro', w: 24 },
        { id: 'missile', w: 18 },
        { id: 'shield', w: 6 },
      ];
    }

    var total = 0;
    for (var i = 0; i < table.length; i++) total += table[i].w;
    var r = state.rng() * total;
    var acc = 0;
    for (var j = 0; j < table.length; j++) {
      acc += table[j].w;
      if (r <= acc) return table[j].id;
    }
    return table[table.length - 1].id;
  }

  function findNearestAhead(state, racer, maxDist) {
    var best = null;
    var bestGap = typeof maxDist === 'number' ? maxDist : Infinity;
    for (var i = 0; i < state.racers.length; i++) {
      var o = state.racers[i];
      if (o.seat === racer.seat || o.finished) continue;
      var gap = o.totalDist - racer.totalDist;
      if (gap > 0 && gap <= bestGap) {
        bestGap = gap;
        best = o;
      }
    }
    return best;
  }

  function useRacerItem(state, racer) {
    if (!racer || racer.finished || !racer.items || racer.items.length === 0) return null;
    var itemId = racer.items.shift();
    var track = state.track;

    if (itemId === 'banana') {
      var dropS = ((racer.s - 3.8) % track.trackLength + track.trackLength) % track.trackLength;
      var bw = trackToWorld(track, dropS, racer.lat, 0);
      state.hazards.push({
        id: 'haz_' + (state.nextEntityId++),
        kind: 'banana',
        ownerSeat: racer.seat,
        s: dropS,
        lat: racer.lat,
        x: bw.x,
        y: bw.y,
        z: bw.z,
        ttl: 26.0,
        graceTimer: 0.45,
      });
      pushEvent(state, { kind: 'item_use', seat: racer.seat, itemId: 'banana', label: '🍌 丢出香蕉皮!' });
    } else if (itemId === 'missile') {
      var target = findNearestAhead(state, racer, Infinity);
      var mS = (racer.s + 2.5) % track.trackLength;
      var mw = trackToWorld(track, mS, racer.lat, 0.85);
      state.projectiles.push({
        id: 'proj_' + (state.nextEntityId++),
        kind: 'missile',
        ownerSeat: racer.seat,
        targetSeat: target ? target.seat : -1,
        s: mS,
        totalDist: racer.totalDist + 2.5,
        lat: racer.lat,
        speed: 138.0,
        x: mw.x,
        y: mw.y,
        z: mw.z,
        yaw: mw.frame.yaw,
        ttl: target ? 6.5 : 3.0,
      });
      if (target) {
        target.lockedByMissile = true;
        pushEvent(state, {
          kind: 'item_use',
          seat: racer.seat,
          itemId: 'missile',
          targetSeat: target.seat,
          label: '🚀 导弹锁定 ' + target.name + '!',
        });
      } else {
        pushEvent(state, {
          kind: 'item_use',
          seat: racer.seat,
          itemId: 'missile',
          targetSeat: -1,
          label: '🚀 发射追踪导弹!',
        });
      }
    } else if (itemId === 'lightning') {
      var victims = [];
      for (var li = 0; li < state.racers.length; li++) {
        var cand = state.racers[li];
        if (cand.seat === racer.seat || cand.finished) continue;
        if (cand.totalDist > racer.totalDist) victims.push(cand);
      }
      if (victims.length === 0) {
        // User is in 1st place: zap all other active racers!
        for (var li2 = 0; li2 < state.racers.length; li2++) {
          var cand2 = state.racers[li2];
          if (cand2.seat !== racer.seat && !cand2.finished) victims.push(cand2);
        }
      }
      pushEvent(state, { kind: 'item_use', seat: racer.seat, itemId: 'lightning', label: '⚡ 召唤闪电风暴!' });
      for (var vi = 0; vi < victims.length; vi++) {
        var v = victims[vi];
        if (v.shieldTimer > 0) {
          v.shieldTimer = 0;
          pushEvent(state, {
            kind: 'shield_block',
            seat: v.seat,
            sourceSeat: racer.seat,
            itemId: 'lightning',
            label: '🛡️ 护盾格挡了闪电!',
          });
        } else {
          v.zapTimer = 1.65;
          v.speed *= 0.55;
          v.drifting = false;
          v.driftDir = 0;
          v.driftTime = 0;
          v.driftTier = 0;
          v.driftSlip = 0;
          v.driftAngle = 0;
          state.lightningFx.push({
            targetSeat: v.seat,
            timer: 0.95,
            x: v.worldX,
            y: v.worldY,
            z: v.worldZ,
          });
          pushEvent(state, {
            kind: 'lightning_hit',
            seat: v.seat,
            sourceSeat: racer.seat,
            label: '⚡ 遭到闪电麻痹!',
          });
        }
      }
    } else if (itemId === 'shield') {
      racer.shieldTimer = 6.8;
      pushEvent(state, { kind: 'item_use', seat: racer.seat, itemId: 'shield', label: '🛡️ 能量喵护盾开启!' });
    } else if (itemId === 'magnet') {
      var magTarget = findNearestAhead(state, racer, 180.0);
      racer.magnetTimer = 3.2;
      racer.magnetTargetSeat = magTarget ? magTarget.seat : -1;
      pushEvent(state, {
        kind: 'item_use',
        seat: racer.seat,
        itemId: 'magnet',
        targetSeat: racer.magnetTargetSeat,
        label: '🧲 磁铁吸星加速!',
      });
    } else if (itemId === 'nitro') {
      racer.n2oTimer = 3.25;
      racer.boostType = 'n2o';
      racer.boostTimer = 3.25;
      pushEvent(state, { kind: 'n2o', seat: racer.seat, itemId: 'nitro' });
    }

    return itemId;
  }

  function stepItemWorldEntities(state, dt) {
    var track = state.track;
    var i, j, r;

    // 1. Item Boxes respawn & pickup (Item Mode)
    if (state.mode === 'item' && state.itemBoxes && state.itemBoxes.length > 0) {
      for (i = 0; i < state.itemBoxes.length; i++) {
        var box = state.itemBoxes[i];
        if (!box.active) {
          box.respawnTimer -= dt;
          if (box.respawnTimer <= 0) {
            box.active = true;
            box.respawnTimer = 0;
          }
          continue;
        }
        for (j = 0; j < state.racers.length; j++) {
          r = state.racers[j];
          if (r.finished || (!r.isLocal && !r.isAi)) continue;
          if (r.airY > 2.6) continue;
          if (
            withinSweptS(r.prevS, r.s, box.s, track.trackLength, 3.6) &&
            Math.abs(r.lat - box.lat) < 2.1
          ) {
            box.active = false;
            box.respawnTimer = 4.5;
            if (r.items.length < 2) {
              var rolled = rollWeightedItem(state, r.rank);
              r.items.push(rolled);
              var iSpec = ITEM_BY_ID[rolled];
              if (r.isAi && r.aiItemCooldown <= 0) {
                r.aiItemCooldown = 1.2 + state.rng() * 1.6;
              }
              pushEvent(state, {
                kind: 'item_pickup',
                seat: r.seat,
                itemId: rolled,
                label: (iSpec ? iSpec.icon + ' 获得 ' + iSpec.name + '!' : rolled),
              });
            }
            break;
          }
        }
      }
    }

    // 2. Hazards (Banana peels) update & collision
    for (i = state.hazards.length - 1; i >= 0; i--) {
      var haz = state.hazards[i];
      haz.ttl -= dt;
      if (haz.graceTimer > 0) haz.graceTimer = Math.max(0, haz.graceTimer - dt);
      if (haz.ttl <= 0) {
        state.hazards.splice(i, 1);
        continue;
      }
      var triggered = false;
      for (j = 0; j < state.racers.length; j++) {
        r = state.racers[j];
        if (r.finished || r.airY > 1.2) continue;
        if (haz.ownerSeat === r.seat && haz.graceTimer > 0) continue;
        if (
          withinSweptS(r.prevS, r.s, haz.s, track.trackLength, 2.6) &&
          Math.abs(r.lat - haz.lat) < 1.85
        ) {
          triggered = true;
          if (r.shieldTimer > 0) {
            r.shieldTimer = 0;
            pushEvent(state, {
              kind: 'shield_block',
              seat: r.seat,
              sourceSeat: haz.ownerSeat,
              itemId: 'banana',
              label: '🛡️ 护盾挡下香蕉皮!',
            });
          } else {
            r.spinTimer = 1.15;
            r.speed *= 0.58;
            r.drifting = false;
            r.driftDir = 0;
            r.driftTime = 0;
            r.driftTier = 0;
            r.driftSlip = 0;
            r.driftAngle = 0;
            pushEvent(state, {
              kind: 'banana_hit',
              seat: r.seat,
              sourceSeat: haz.ownerSeat,
              label: '🍌 踩中香蕉皮打滑!',
            });
          }
          break;
        }
      }
      if (triggered) {
        state.hazards.splice(i, 1);
      }
    }

    // 3. Projectiles (Homing & Straight Missiles) update & hit detection
    for (i = state.projectiles.length - 1; i >= 0; i--) {
      var proj = state.projectiles[i];
      proj.ttl -= dt;
      if (proj.ttl <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }

      var target = proj.targetSeat >= 0 ? state.racers[proj.targetSeat] : null;
      var moveSpeed = proj.speed;
      if (target && !target.finished) {
        moveSpeed = Math.max(proj.speed, target.speed + 42.0);
        proj.lat = lerp(proj.lat, target.lat, Math.min(1, dt * 8.5));
      }

      var ds = moveSpeed * dt;
      proj.totalDist += ds;
      proj.s = (proj.s + ds) % track.trackLength;
      var pw = trackToWorld(track, proj.s, proj.lat, 0.85);
      proj.x = pw.x;
      proj.y = pw.y;
      proj.z = pw.z;
      proj.yaw = pw.frame.yaw;

      var victim = null;
      if (target && !target.finished) {
        var sDelta = Math.abs(signedTrackDelta(proj.s, target.s, track.trackLength));
        if (proj.totalDist >= target.totalDist - 2.2 || (sDelta < 3.6 && Math.abs(proj.lat - target.lat) < 2.6)) {
          victim = target;
        }
      } else {
        for (j = 0; j < state.racers.length; j++) {
          r = state.racers[j];
          if (r.seat === proj.ownerSeat || r.finished) continue;
          if (
            Math.abs(signedTrackDelta(proj.s, r.s, track.trackLength)) < 3.4 &&
            Math.abs(proj.lat - r.lat) < 2.2
          ) {
            victim = r;
            break;
          }
        }
      }

      if (victim) {
        state.projectiles.splice(i, 1);
        if (victim.shieldTimer > 0) {
          victim.shieldTimer = 0;
          pushEvent(state, {
            kind: 'shield_block',
            seat: victim.seat,
            sourceSeat: proj.ownerSeat,
            itemId: 'missile',
            label: '🛡️ 护盾拦截追踪导弹!',
          });
        } else {
          victim.airVy = 9.5;
          victim.isAirborne = true;
          victim.airTime = 0;
          victim.airBoostUsed = true;
          victim.spinTimer = 1.25;
          victim.speed *= 0.55;
          victim.drifting = false;
          victim.driftDir = 0;
          victim.driftTime = 0;
          victim.driftTier = 0;
          victim.driftSlip = 0;
          victim.driftAngle = 0;
          pushEvent(state, {
            kind: 'missile_hit',
            seat: victim.seat,
            sourceSeat: proj.ownerSeat,
            label: '💥 被追踪导弹炸飞!',
          });
        }
      }
    }

    // Recompute exact lockedByMissile flag for HUD warning & AI shield response
    for (j = 0; j < state.racers.length; j++) {
      state.racers[j].lockedByMissile = false;
    }
    for (i = 0; i < state.projectiles.length; i++) {
      var ts = state.projectiles[i].targetSeat;
      if (ts >= 0 && state.racers[ts] && !state.racers[ts].finished) {
        state.racers[ts].lockedByMissile = true;
      }
    }

    // 4. Lightning FX decay & position follow
    for (i = state.lightningFx.length - 1; i >= 0; i--) {
      var fx = state.lightningFx[i];
      fx.timer -= dt;
      if (fx.timer <= 0) {
        state.lightningFx.splice(i, 1);
        continue;
      }
      var fxTarget = state.racers[fx.targetSeat];
      if (fxTarget) {
        fx.x = fxTarget.worldX;
        fx.y = fxTarget.worldY;
        fx.z = fxTarget.worldZ;
      }
    }
  }

  function resetRacerToCenter(state, seat) {
    var r = state && state.racers ? state.racers[seat] : null;
    if (!r || state.phase !== 'racing' || r.finished) return false;
    r.lat = 0;
    r.vLat = 0;
    r.airY = 0;
    r.airVy = 0;
    r.isAirborne = false;
    r.airTime = 0;
    r.drifting = false;
    r.driftDir = 0;
    r.driftTime = 0;
    r.driftTier = 0;
    r.driftSlip = 0;
    r.driftAngle = 0;
    r.driftYaw = 0;
    r.quickExitTimer = 0;
    r.cutDriftWindow = 0;
    r.driftGlideTimer = 0;
    r.shiftBufferTimer = 0;
    r.shortcutId = -1;
    r.shortcutS = 0;
    r.shortcutLat = 0;
    r.shortcutCooldown = 1.2;
    r.airBoostUsed = false;
    r.spinTimer = 0;
    r.speed = Math.max(r.speed * 0.72, BASE_MAX_SPEED * 0.55);
    pushEvent(state, { kind: 'reset', seat: seat });
    return true;
  }

  /* --------------------------------------------------- AI Driving Logic */

  function computeAiControls(state, racer, dt) {
    var track = state.track;
    var frNow = sampleTrack(track, racer.s);
    var frAhead = sampleTrack(track, racer.s + 26);
    var frFar = sampleTrack(track, racer.s + 54);
    var prof = racer.aiProfile || AI_PROFILES[0];
    var diffSpec = AI_DIFFICULTIES[state.aiDifficulty] || AI_DIFFICULTIES.chill;

    var curve = frAhead.curvature * 0.65 + frFar.curvature * 0.35;
    var targetLat = prof.laneBias;
    var aimingShortcut = false;

    // If already inside an inner U-turn shortcut lane, track shortcut centerline smoothly!
    if (racer.shortcutId >= 0 && track.shortcuts && track.shortcuts[racer.shortcutId]) {
      var activeSc = track.shortcuts[racer.shortcutId];
      var scFrNow = sampleShortcut(activeSc, racer.shortcutS);
      var scSteer = clamp(-racer.shortcutLat * 0.45, -0.85, 0.85);
      return {
        throttle: true,
        brake: false,
        steer: scSteer,
        drift: false,
        shiftTap: false,
        n2o: false,
        useItem: false,
        swapItem: false,
        miniTap: false,
        paceMult: prof.skill * diffSpec.skillMult,
      };
    }

    // Difficulty-tiered U-turn shortcut seeking (chill: 0%, pro: 30%, demon: 75%)
    if (
      racer.shortcutCooldown <= 0 &&
      (diffSpec.shortcutProb || 0) > 0 &&
      Array.isArray(track.shortcuts) &&
      track.shortcuts.length > 0
    ) {
      for (var sci = 0; sci < track.shortcuts.length; sci++) {
        var scCand = track.shortcuts[sci];
        var dToSc = forwardDist(racer.s, scCand.entryS, track.trackLength);
        if (dToSc >= 0 && dToSc <= 56) {
          if (racer.aiShortcutId !== scCand.id) {
            racer.aiShortcutId = scCand.id;
            racer.aiShortcutDecision = state.rng() < diffSpec.shortcutProb ? 1 : -1;
          }
          if (racer.aiShortcutDecision === 1) {
            targetLat = scCand.side * (frNow.hw - 2.3);
            aimingShortcut = true;
          }
          break;
        }
      }
      if (!aimingShortcut && racer.aiShortcutId >= 0) {
        var prevSc = track.shortcuts[racer.aiShortcutId];
        if (!prevSc || forwardDist(racer.s, prevSc.entryS, track.trackLength) > 70) {
          racer.aiShortcutId = -1;
          racer.aiShortcutDecision = 0;
        }
      }
    }

    if (!aimingShortcut && Math.abs(curve) > 0.0065) {
      // Hug the apex inside the turn (softer line on chill so AI doesn't run robot-perfect apexes)
      var apexRatio = diffSpec.id === 'chill' ? 0.24 : diffSpec.id === 'pro' ? 0.36 : 0.45;
      targetLat = curve > 0 ? frNow.hw * apexRatio : -frNow.hw * apexRatio;
    } else {
      // Aim for nearby boost pads only on pro / demon difficulties
      if (diffSpec.seekPads) {
        var pads = track.boostPads || [];
        for (var pi = 0; pi < pads.length; pi++) {
          var pd = forwardDist(racer.s, pads[pi].s, track.trackLength);
          if (pd > 6 && pd < 44 && Math.abs(pads[pi].lat - racer.lat) < 6.0) {
            targetLat = pads[pi].lat;
            break;
          }
        }
      }
      // In Item Mode, steer toward active item boxes when inventory has space
      if (state.mode === 'item' && racer.items.length < 2 && state.itemBoxes.length > 0) {
        var bestBoxDist = 48;
        for (var bi = 0; bi < state.itemBoxes.length; bi++) {
          var bx = state.itemBoxes[bi];
          if (!bx.active) continue;
          var bd = forwardDist(racer.s, bx.s, track.trackLength);
          if (bd > 6 && bd < bestBoxDist && Math.abs(bx.lat - racer.lat) < 6.5) {
            bestBoxDist = bd;
            targetLat = bx.lat;
          }
        }
      }
    }

    // Avoid banana hazards directly ahead
    if (state.hazards && state.hazards.length > 0) {
      for (var hi = 0; hi < state.hazards.length; hi++) {
        var hz = state.hazards[hi];
        var hd = forwardDist(racer.s, hz.s, track.trackLength);
        if (hd > 3 && hd < 28 && Math.abs(hz.lat - targetLat) < 2.5) {
          targetLat = hz.lat >= 0 ? hz.lat - 3.6 : hz.lat + 3.6;
        }
      }
    }

    // Gentle pack avoidance
    for (var i = 0; i < state.racers.length; i++) {
      var o = state.racers[i];
      if (o.seat === racer.seat) continue;
      if (Math.abs(o.totalDist - racer.totalDist) < 8 && Math.abs(o.lat - racer.lat) < 2.8) {
        targetLat += racer.lat >= o.lat ? 2.4 : -2.4;
      }
    }
    targetLat = clamp(targetLat, -frNow.hw + 2.4, frNow.hw - 2.4);

    var steer = clamp((targetLat - racer.lat) * (aimingShortcut ? 0.42 : 0.28), -1, 1);
    var wantDrift =
      !aimingShortcut &&
      !racer.isAirborne &&
      racer.spinTimer <= 0 &&
      racer.zapTimer <= 0 &&
      Math.abs(frNow.curvature) > 0.0085 &&
      racer.speed > BASE_MAX_SPEED * 0.68 &&
      Math.abs(racer.lat) < frNow.hw * 0.75;
    if (wantDrift) steer = frNow.curvature > 0 ? 0.85 : -0.85;

    var wantN2o = false;
    var wantUseItem = false;
    var wantSwapItem = false;

    if (state.mode === 'item') {
      if (racer.items.length > 0) {
        if (racer.aiItemCooldown > 0) {
          racer.aiItemCooldown = Math.max(0, racer.aiItemCooldown - dt);
        }
        // Reflexively pop shield if locked by an incoming missile!
        if (racer.lockedByMissile && racer.shieldTimer <= 0) {
          if (racer.items[0] === 'shield') {
            wantUseItem = true;
          } else if (racer.items.length > 1 && racer.items[1] === 'shield') {
            wantSwapItem = true;
          }
        } else if (racer.aiItemCooldown <= 0) {
          var topItem = racer.items[0];
          var rivalAhead = findNearestAhead(state, racer, Infinity);
          var rivalCloseBehind = false;
          for (var cb = 0; cb < state.racers.length; cb++) {
            var ro = state.racers[cb];
            if (ro.seat !== racer.seat && !ro.finished) {
              var behindGap = racer.totalDist - ro.totalDist;
              if (behindGap > 0 && behindGap < 55) {
                rivalCloseBehind = true;
                break;
              }
            }
          }
          if (topItem === 'banana') {
            wantUseItem = racer.rank <= 2 || rivalCloseBehind || state.rng() < 0.04;
          } else if (topItem === 'shield') {
            wantUseItem = racer.shieldTimer <= 0 && (racer.rank <= 2 || rivalCloseBehind || state.rng() < 0.03);
          } else if (topItem === 'missile') {
            wantUseItem = Boolean(rivalAhead) || state.rng() < 0.025;
          } else if (topItem === 'magnet') {
            wantUseItem = Boolean(findNearestAhead(state, racer, 175)) || state.rng() < 0.02;
          } else if (topItem === 'lightning') {
            wantUseItem = Boolean(rivalAhead) || state.rng() < 0.03;
          } else if (topItem === 'nitro') {
            wantUseItem = Math.abs(frAhead.curvature) < 0.008 && racer.n2oTimer <= 0.1;
          }
          if (wantUseItem) {
            racer.aiItemCooldown = 1.2 + state.rng() * 1.6;
          }
        }
      }
    } else {
      var n2oReady =
        racer.n2oTanks > 0 &&
        Math.abs(frAhead.curvature) < 0.007 &&
        racer.n2oTimer <= 0.1 &&
        (diffSpec.id !== 'chill' || racer.miniTimer <= 0.05);
      if (n2oReady) {
        var fireChance = clamp((diffSpec.n2oChancePerSec || 1.2) * dt, 0.01, 1.0);
        wantN2o = state.rng() < fireChance;
      }
    }

    // Two-way fair pacing relative to leading human player (fallback to race leader)
    var refDist = -Infinity;
    for (var hl = 0; hl < state.racers.length; hl++) {
      if (state.racers[hl].isHuman && state.racers[hl].totalDist > refDist) {
        refDist = state.racers[hl].totalDist;
      }
    }
    if (!isFinite(refDist)) {
      refDist = state.racers[0].totalDist;
      for (var l = 1; l < state.racers.length; l++) {
        if (state.racers[l].totalDist > refDist) refDist = state.racers[l].totalDist;
      }
    }
    var paceMult = prof.skill * diffSpec.skillMult;
    var behindHuman = refDist - racer.totalDist;
    var aheadHuman = racer.totalDist - refDist;
    if (behindHuman > 75 && diffSpec.catchupMax > 0) {
      paceMult = Math.min(diffSpec.paceCap || 1.02, paceMult + diffSpec.catchupMax);
    } else if (behindHuman > 38 && diffSpec.catchupMax > 0) {
      paceMult = Math.min(diffSpec.paceCap || 1.02, paceMult + diffSpec.catchupMax * 0.5);
    } else if (aheadHuman > (diffSpec.leadThreshold || 60)) {
      paceMult *= (diffSpec.leadSlowdown || 0.94);
    }

    // Roll per-jump air boost and per-drift double boost ONCE per window (never 60fps spam!)
    var wantAirBoost = false;
    if (racer.isAirborne && racer.airY > 0.45 && !racer.airBoostUsed && racer.spinTimer <= 0) {
      if (racer.aiAirDecision === 0) {
        racer.aiAirDecision = state.rng() < (diffSpec.airBoostProb || 0) ? 1 : -1;
      }
      wantAirBoost = racer.aiAirDecision === 1;
    } else if (!racer.isAirborne) {
      racer.aiAirDecision = 0;
    }

    var wantMiniTap = false;
    if (racer.miniBoostWindow > 0.15 && racer.miniBoostCount >= 2 && racer.miniBoostWindow < 1.52) {
      // 1st manual mini-boost after drift exit (~0.15s human reaction delay)
      if (!racer.aiFirstMiniDecision) {
        var firstProb = state.aiDifficulty === 'demon' ? 1.0 : state.aiDifficulty === 'pro' ? 0.92 : 0.72;
        racer.aiFirstMiniDecision = state.rng() < firstProb ? 1 : -1;
      }
      wantMiniTap = racer.aiFirstMiniDecision === 1;
    } else if (racer.miniBoostWindow > 0.15 && racer.miniBoostCount === 1 && racer.miniBoostWindow < 1.12) {
      // 2nd tap (double boost) or single landing/shortcut mini-boost
      if (racer.aiMiniDecision === 0) {
        var secondProb = racer.miniBoostUsed >= 1 ? (diffSpec.doubleBoostProb || 0) : 0.78;
        racer.aiMiniDecision = state.rng() < secondProb ? 1 : -1;
      }
      wantMiniTap = racer.aiMiniDecision === 1;
    } else if (racer.miniBoostWindow <= 0) {
      racer.aiFirstMiniDecision = 0;
      racer.aiMiniDecision = 0;
    }

    return {
      throttle: true,
      brake: false,
      steer: steer,
      drift: wantDrift,
      shiftTap: false,
      n2o: wantN2o,
      useItem: wantUseItem,
      swapItem: wantSwapItem,
      miniTap: wantAirBoost || wantMiniTap,
      paceMult: paceMult,
    };
  }

  /* --------------------------------------------------- Main 3D Physics Step */

  function stepRacerPhysics(state, racer, ctrl, dt, isMagnetSlowed) {
    var track = state.track;
    var activeShortcut =
      racer.shortcutId >= 0 && track.shortcuts && track.shortcuts[racer.shortcutId]
        ? track.shortcuts[racer.shortcutId]
        : null;
    var fr = activeShortcut ? sampleShortcut(activeShortcut, racer.shortcutS) : sampleTrack(track, racer.s);
    var kSpec = KART_BY_ID[racer.kartId] || KARTS[0];

    if (racer.shortcutCooldown > 0) racer.shortcutCooldown = Math.max(0, racer.shortcutCooldown - dt);
    if (racer.n2oTimer > 0) racer.n2oTimer = Math.max(0, racer.n2oTimer - dt);
    if (racer.miniTimer > 0) racer.miniTimer = Math.max(0, racer.miniTimer - dt);
    if (racer.wallGrace > 0) racer.wallGrace = Math.max(0, racer.wallGrace - dt);
    if (racer.quickExitTimer > 0) racer.quickExitTimer = Math.max(0, racer.quickExitTimer - dt);
    if (racer.cutDriftWindow > 0) racer.cutDriftWindow = Math.max(0, racer.cutDriftWindow - dt);
    if (racer.driftGlideTimer > 0) racer.driftGlideTimer = Math.max(0, racer.driftGlideTimer - dt);
    if (racer.shiftBufferTimer > 0) racer.shiftBufferTimer = Math.max(0, racer.shiftBufferTimer - dt);
    if (racer.padTimer > 0) racer.padTimer = Math.max(0, racer.padTimer - dt);
    if (racer.padCooldown > 0) racer.padCooldown = Math.max(0, racer.padCooldown - dt);
    if (racer.shieldTimer > 0) racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
    if (racer.spinTimer > 0) racer.spinTimer = Math.max(0, racer.spinTimer - dt);
    if (racer.zapTimer > 0) racer.zapTimer = Math.max(0, racer.zapTimer - dt);
    if (racer.magnetTimer > 0) {
      racer.magnetTimer = Math.max(0, racer.magnetTimer - dt);
      if (racer.magnetTimer <= 0) racer.magnetTargetSeat = -1;
    }
    if (racer.boostTimer > 0) {
      racer.boostTimer = Math.max(0, racer.boostTimer - dt);
      if (racer.boostTimer <= 0 && racer.padTimer <= 0) racer.boostType = 'none';
    }
    if (racer.miniBoostWindow > 0) {
      racer.miniBoostWindow = Math.max(0, racer.miniBoostWindow - dt);
      if (racer.miniBoostWindow <= 0) {
        racer.miniBoostCount = 0;
        racer.miniBoostUsed = 0;
      }
    }

    // Remote human interpolation path:
    // Adaptive Snapshot Interpolation Buffer + Track/Shortcut Frenet Cubic Hermite Spline + Visual Error Decay
    if (!racer.isLocal && !racer.isAi) {
      stepRemoteRacer(state, racer, dt);
      return;
    }

    // Item Mode Swap & Use handling (before speed calculation so Nitro/Magnet take instant effect!)
    if (state.mode === 'item' && !racer.finished) {
      if (ctrl.swapItem && racer.items.length >= 2) {
        var tmpItem = racer.items[0];
        racer.items[0] = racer.items[1];
        racer.items[1] = tmpItem;
        pushEvent(state, { kind: 'item_swap', seat: racer.seat, items: racer.items.slice() });
      }
      if ((ctrl.useItem || ctrl.n2o) && racer.items.length > 0) {
        useRacerItem(state, racer);
      }
    }

    // Speed Mode CWW helper: if Ctrl pressed while still drifting (exact frame of drift release),
    // fire N2O BEFORE drift release so `Ctrl + release Shift + ↑` becomes effortless CWW!
    var n2oHandledPreDrift = false;
    if (state.mode !== 'item' && ctrl.n2o && racer.drifting && !racer.finished) {
      triggerN2o(state, racer);
      n2oHandledPreDrift = true;
    }

    // Authentic QQ-Speed PC Pro Drift State Machine:
    // Supports BOTH QQ-Speed quick-tap Shift inertial glide + counter-steer (点按Shift起漂->方向控弧->拉车头出弯)
    // AND classic hold-Shift drift release, plus Cut-Drift (断位双喷), Quick Exit (快速出弯), Air/Landing Boost!
    var disabledControl = racer.spinTimer > 0 || racer.zapTimer > 0;
    var steerInput = clamp(ctrl.steer || 0, -1, 1);
    if (racer.spinTimer > 0) steerInput *= 0.25;
    var isShiftTap = Boolean(ctrl.shiftTap) || (Boolean(ctrl.drift) && !racer.lastShiftHeld);
    if (isShiftTap && !racer.drifting) {
      racer.shiftBufferTimer = 0.16;
    }
    var canDrift = !racer.finished && !racer.isAirborne && !disabledControl && racer.speed > BASE_MAX_SPEED * 0.28;
    var didCutOrQuickExit = false;
    var cutMinSpeed = 0;

    // 1. Cut-Drift (⚡ 断位漂移 / 断位双喷):
    //    (a) While drifting (driftTime >= 0.12), opposite steer + Shift tap
    //    (b) Keyboard release-then-retap Shift during brief slip carry (cutDriftWindow > 0) with opposite steer
    if (
      !racer.finished &&
      !racer.isAirborne &&
      !disabledControl &&
      isShiftTap &&
      ((racer.drifting && racer.driftTime >= 0.12 && steerInput * racer.driftDir < -0.15) ||
        (!racer.drifting &&
          racer.cutDriftWindow > 0 &&
          Math.abs(racer.driftSlip) > 0.06 &&
          steerInput * racer.lastDriftDir < -0.15))
    ) {
      didCutOrQuickExit = true;
      cutMinSpeed = Math.max(racer.speed * 0.98 + 2.5, BASE_MAX_SPEED * 0.96);
      racer.drifting = false;
      racer.driftDir = 0;
      racer.driftTime = 0;
      racer.driftTier = 0;
      racer.cutDriftWindow = 0;
      racer.driftGlideTimer = 0;
      racer.shiftBufferTimer = 0;
      racer.driftSlip *= 0.34;
      racer.vLat *= 0.32;
      racer.quickExitTimer = 0.34;
      // Authentic QQ-Speed PC: cut-drift cleanly straightens and arms 2 manual ↑ boosts (小喷 + 双喷)!
      racer.miniBoostCount = 2;
      racer.miniBoostUsed = 0;
      racer.miniBoostWindow = 1.65;
      var cutChargeScale = (kSpec.driftChargeMult || 1.0) * (racer.n2oTimer > 0 ? 0.62 : 1.0);
      addN2oCharge(state, racer, 9 * cutChargeScale);
      pushEvent(state, { kind: 'trick', seat: racer.seat, trick: 'cut_drift', label: '⚡ 断位就绪 · 按↑双喷!' });
    } else if (
      // 2. Double-tap Shift while straightening -> 💨 快速出弯 (Quick Drift Exit)
      !racer.finished &&
      !racer.isAirborne &&
      !disabledControl &&
      isShiftTap &&
      ((racer.drifting && racer.driftTime >= 0.12 && Boolean(ctrl.shiftTap) && Math.abs(steerInput) <= 0.15) ||
        (!racer.drifting &&
          racer.cutDriftWindow > 0 &&
          Math.abs(racer.driftSlip) > 0.06 &&
          steerInput * racer.lastDriftDir >= -0.15))
    ) {
      didCutOrQuickExit = true;
      cutMinSpeed = Math.max(racer.speed * 0.98 + 2.0, BASE_MAX_SPEED * 0.95);
      racer.drifting = false;
      racer.driftDir = 0;
      racer.driftTime = 0;
      racer.driftTier = 0;
      racer.cutDriftWindow = 0;
      racer.driftGlideTimer = 0;
      racer.shiftBufferTimer = 0;
      racer.driftSlip *= 0.30;
      racer.vLat *= 0.28;
      racer.quickExitTimer = 0.34;
      // Authentic QQ-Speed PC: quick-exit cleanly straightens and arms 2 manual ↑ boosts!
      racer.miniBoostCount = 2;
      racer.miniBoostUsed = 0;
      racer.miniBoostWindow = 1.65;
      pushEvent(state, { kind: 'trick', seat: racer.seat, trick: 'quick_exit', label: '💨 快速出弯 · 按↑双喷!' });
    } else if (canDrift && (ctrl.drift || (!racer.drifting && racer.shiftBufferTimer > 0))) {
      if (!racer.drifting) {
        if (Math.abs(steerInput) > 0.1) {
          racer.drifting = true;
          racer.driftDir = steerInput > 0 ? 1 : -1;
          racer.lastDriftDir = racer.driftDir;
          racer.driftTime = 0;
          racer.driftTier = 1;
          racer.cutDriftWindow = 0;
          racer.driftGlideTimer = 0;
          racer.shiftBufferTimer = 0;
          if (Math.abs(racer.driftSlip) < 0.24) {
            racer.driftSlip = racer.driftDir * 0.24;
          }
        }
      } else {
        racer.driftGlideTimer = 0;
        racer.driftTime += dt;
        racer.driftTotalSec += dt;
        if (racer.driftTime >= 0.95) racer.driftTier = 3;
        else if (racer.driftTime >= 0.42) racer.driftTier = 2;
        else racer.driftTier = 1;

        var driftAlign = steerInput * racer.driftDir;
        if (driftAlign > 0.15) {
          var deepTarget = racer.driftDir * clamp(0.38 + racer.driftTime * 0.18, 0.38, 0.54);
          racer.driftSlip = lerp(racer.driftSlip, deepTarget, Math.min(1, dt * 7.6));
        } else if (driftAlign < -0.15) {
          racer.driftSlip = lerp(racer.driftSlip, racer.driftDir * 0.04, Math.min(1, dt * 11.5));
        } else {
          racer.driftSlip = lerp(racer.driftSlip, racer.driftDir * 0.32, Math.min(1, dt * 6.2));
        }
        racer.driftSlip = clamp(racer.driftSlip, -0.56, 0.56);

        var n2oChargeDamp = racer.n2oTimer > 0 ? 0.62 : 1.0;
        var chargeRate = (racer.driftTier === 3 ? 50 : racer.driftTier === 2 ? 40 : 30) * (kSpec.driftChargeMult || 1.0) * n2oChargeDamp;
        addN2oCharge(state, racer, dt * chargeRate);
      }
    } else if (racer.drifting) {
      // Shift released while drifting:
      // - If quick-tapped Shift (< 0.28s) & still holding inside steer -> QQ-Speed inertial drift glide (up to 0.38s)!
      // - Releasing steer, counter-steering (拉车头), or releasing a held Shift (>= 0.28s) -> crisp straight exit + 小喷/双喷!
      if (
        canDrift &&
        racer.driftGlideTimer <= 0 &&
        racer.driftTime >= 0.04 &&
        racer.driftTime < 0.28 &&
        steerInput * racer.driftDir > 0.2
      ) {
        racer.driftGlideTimer = 0.38;
      }

      if (canDrift && racer.driftGlideTimer > 0 && steerInput * racer.driftDir > 0.2) {
        racer.driftTime += dt;
        racer.driftTotalSec += dt;
        if (racer.driftTime >= 0.95) racer.driftTier = 3;
        else if (racer.driftTime >= 0.42) racer.driftTier = 2;
        else racer.driftTier = 1;
        var glideTarget = racer.driftDir * clamp(0.34 + racer.driftTime * 0.16, 0.34, 0.48);
        racer.driftSlip = lerp(racer.driftSlip, glideTarget, Math.min(1, dt * 7.0));
        var glideDamp = racer.n2oTimer > 0 ? 0.62 : 1.0;
        var glideCharge = (racer.driftTier === 3 ? 48 : racer.driftTier === 2 ? 38 : 28) * (kSpec.driftChargeMult || 1.0) * glideDamp;
        addN2oCharge(state, racer, dt * glideCharge);
      } else {
        // 3. Clean Exit (Shift release / 拉车头 counter-steer / end of quick-tap glide):
        var held = racer.driftTime;
        var exitDir = racer.driftDir;
        racer.drifting = false;
        racer.driftDir = 0;
        racer.driftTime = 0;
        racer.driftTier = 0;
        racer.driftGlideTimer = 0;
        racer.vLat *= 0.36;
        racer.quickExitTimer = Math.max(racer.quickExitTimer, 0.28);
        if (held >= 0.09 && !disabledControl) {
          racer.lastDriftDir = exitDir;
          racer.cutDriftWindow = 0.32;
          if (held < 0.24) {
            var exitDamp = racer.n2oTimer > 0 ? 0.62 : 1.0;
            addN2oCharge(state, racer, 5 * (kSpec.driftChargeMult || 1.0) * exitDamp);
          }
          // Authentic QQ-Speed PC: drift exit does NOT auto-boost — it arms 2 manual ↑ taps (小喷 + 双喷)!
          racer.miniBoostWindow = 1.65;
          racer.miniBoostCount = 2;
          racer.miniBoostUsed = 0;
        }
      }
    }

    // 4. Mid-Air Boost (✈️ 空喷) & Ground Double-Boost / Landing Boost (↑ / W)
    if (
      ctrl.miniTap &&
      racer.isAirborne &&
      racer.airY > 0.35 &&
      !racer.airBoostUsed &&
      !racer.finished &&
      !disabledControl
    ) {
      racer.airBoostUsed = true;
      if (racer.n2oTimer > 0.05) {
        var keepAirWcw = racer.boostType === 'wcw';
        racer.miniTimer = Math.max(racer.miniTimer, 1.25);
        racer.boostType = keepAirWcw ? 'wcw' : 'cww';
        racer.boostTimer = Math.max(racer.n2oTimer, racer.miniTimer);
        racer.cwwCount += 1;
        pushEvent(state, {
          kind: 'trick',
          seat: racer.seat,
          trick: 'air_cww',
          label: '✈️ 空中 CWW 起飞!!',
        });
      } else {
        racer.miniTimer = Math.max(racer.miniTimer, 1.05);
        racer.boostType = 'mini';
        racer.boostTimer = Math.max(racer.boostTimer, 1.05);
        pushEvent(state, {
          kind: 'trick',
          seat: racer.seat,
          trick: 'air_boost',
          label: '✈️ 空喷!',
        });
      }
    } else if (
      ctrl.miniTap &&
      !racer.isAirborne &&
      racer.miniBoostWindow > 0 &&
      racer.miniBoostCount >= 1 &&
      !racer.finished &&
      !disabledControl
    ) {
      var isDoubleTap = racer.miniBoostUsed >= 1;
      racer.miniBoostCount -= 1;
      racer.miniBoostUsed += 1;
      if (racer.miniBoostCount <= 0) {
        racer.miniBoostWindow = 0;
      } else {
        racer.miniBoostWindow = Math.max(racer.miniBoostWindow, 1.45);
      }
      triggerMiniOrDoubleBoost(state, racer, isDoubleTap);
    }

    if (state.mode !== 'item' && ctrl.n2o && !n2oHandledPreDrift && !racer.finished) {
      triggerN2o(state, racer);
    }

    // Glowing Road Boost Pads trigger (ALL 5 maps, BOTH Speed & Item modes!)
    if (!racer.finished && !racer.isAirborne && racer.padCooldown <= 0 && track.boostPads && track.boostPads.length > 0) {
      for (var padI = 0; padI < track.boostPads.length; padI++) {
        var pad = track.boostPads[padI];
        if (
          withinSweptS(racer.prevS, racer.s, pad.s, track.trackLength, 5.0) &&
          Math.abs(racer.lat - pad.lat) < 2.6
        ) {
          racer.padCooldown = 1.2;
          racer.padTimer = 1.65;
          if (racer.boostType === 'none') racer.boostType = 'n2o';
          racer.boostTimer = Math.max(racer.boostTimer, 1.65);
          racer.speed = Math.max(racer.speed + 18.0, BASE_MAX_SPEED + 22.0);
          pushEvent(state, { kind: 'boost_pad', seat: racer.seat });
          break;
        }
      }
    }

    // Compute dynamic target topSpeed & boost state cleanly
    var paceMult = ctrl.paceMult || 1.0;
    var bMult = kSpec.boostMult || 1.0;
    var topSpeed = BASE_MAX_SPEED * paceMult * (kSpec.speedMult || 1.0);

    if (racer.n2oTimer > 0 && racer.miniTimer > 0) {
      var isWcw = racer.boostType === 'wcw';
      topSpeed += (isWcw ? WCW_BOOST_ADD : CWW_BOOST_ADD) * bMult;
      if (!isWcw) racer.boostType = 'cww';
    } else if (racer.n2oTimer > 0) {
      topSpeed += N2O_BOOST_ADD * bMult;
      racer.boostType = 'n2o';
    } else if (racer.boostType === 'double' && racer.boostTimer > 0) {
      topSpeed += DOUBLE_BOOST_ADD * bMult;
    } else if (racer.boostType === 'mini' && racer.boostTimer > 0) {
      topSpeed += MINI_BOOST_ADD * bMult;
    } else if (racer.miniTimer > 0) {
      topSpeed += MINI_BOOST_ADD * bMult;
      if (racer.boostType === 'none') racer.boostType = 'mini';
    }

    // Road Boost Pad surge (stacks cleanly with N2O / CWW, capped at realistic ~498 km/h ceiling!)
    if (racer.padTimer > 0) {
      topSpeed = Math.min(122.0, topSpeed + PAD_BOOST_ADD);
      if (racer.boostType === 'none') racer.boostType = 'n2o';
      if (racer.boostTimer < racer.padTimer) racer.boostTimer = racer.padTimer;
    }

    // Magnet pull surge (+36 m/s bonus speed, capped cleanly)
    if (racer.magnetTimer > 0) {
      topSpeed = Math.min(122.0, topSpeed + MAGNET_BOOST_ADD);
    }

    // Opponent magnet slowdown (-12%)
    if (isMagnetSlowed) {
      topSpeed *= 0.88;
    }

    // Spinout / Lightning debuffs
    if (racer.spinTimer > 0) {
      topSpeed *= 0.56;
    }
    if (racer.zapTimer > 0) {
      topSpeed *= 0.55;
    }

    if (racer.drifting) {
      var isCounterSteer = steerInput * racer.driftDir < -0.15;
      topSpeed *= isCounterSteer ? 0.985 : 0.955;
    }

    // KuroCat typing bonus trickle (damped while N2O is active so tanks don't flood)
    if (racer.isLocal && state.typingBoostEnabled && racer.liveCpm > 12) {
      var cpmNorm = clamp(racer.liveCpm / 360, 0, 1);
      var typingN2oDamp = racer.n2oTimer > 0 ? 0.62 : 1.0;
      addN2oCharge(state, racer, dt * (2.5 + cpmNorm * 6.5) * typingN2oDamp);
      topSpeed += cpmNorm * 3.0;
    }

    if (racer.speed > BASE_MAX_SPEED * 0.68 && racer.n2oTimer <= 0 && !racer.finished) {
      addN2oCharge(state, racer, dt * 2.2);
    }

    // Keep boost thrust seamless during the brief ↑ lift-and-retap for QQ-Speed 双喷 / CWW!
    var boostAutoCarry =
      !ctrl.brake &&
      (racer.miniBoostWindow > 0 ||
        racer.miniTimer > 0 ||
        racer.n2oTimer > 0 ||
        racer.boostTimer > 0 ||
        racer.padTimer > 0);
    var accel = (ctrl.throttle || boostAutoCarry) ? 45.0 : ctrl.brake ? -56.0 : -11.0;
    if (racer.boostType === 'cww' || racer.boostType === 'wcw') {
      accel += 82.0;
    } else if (racer.n2oTimer > 0 || racer.miniTimer > 0 || racer.boostTimer > 0) {
      accel += 62.0;
    }
    if (racer.padTimer > 0) accel += 76.0;
    if (racer.magnetTimer > 0) accel += 58.0;
    if (!racer.isAirborne) {
      accel -= fr.ty * 10.0; // subtle natural slope grade response on mountain & bridge ramps
    }

    var maxPossibleSpeed = Math.max(BASE_MAX_SPEED + CWW_BOOST_ADD + 8.0, topSpeed + 6.0);

    // Integrate forward speed cleanly without artificial overshoot above topSpeed
    if (racer.finished) {
      racer.speed = lerp(racer.speed, BASE_MAX_SPEED * 0.55, dt * 2.4);
    } else if (accel >= 0 && racer.speed <= topSpeed) {
      racer.speed = Math.min(topSpeed, racer.speed + accel * dt);
    } else if (racer.speed > topSpeed) {
      racer.speed = lerp(racer.speed, topSpeed, Math.min(1, dt * 5.2));
    } else {
      racer.speed = Math.max(0, racer.speed + accel * dt);
    }
    if (didCutOrQuickExit && cutMinSpeed > 0) {
      racer.speed = Math.max(racer.speed, cutMinSpeed);
    }
    racer.speed = clamp(racer.speed, 0, maxPossibleSpeed);

    // Crisp slip-angle straightening when not actively drifting
    if (!racer.drifting) {
      var slipRecoverRate = racer.quickExitTimer > 0 ? 18.0 : 9.2;
      racer.driftSlip *= Math.exp(-slipRecoverRate * dt);
      if (Math.abs(racer.driftSlip) < 0.008) racer.driftSlip = 0;
    }
    racer.driftAngle = racer.driftSlip;

    // Lateral velocity & authentic QQ-Speed PC "Glide-Carve-Snap" physics (soft-saturated centrifugal + apex rail cushion!)
    var grip = kSpec.gripMult || 1.0;
    var speedRatio = clamp(racer.speed / BASE_MAX_SPEED, 0.32, 1.85);
    var absCurv = Math.abs(fr.curvature);
    var curveSign = fr.curvature > 0 ? 1 : fr.curvature < 0 ? -1 : 0;

    // Soft-saturated centrifugal force: feels authentic on bends without N2O hairpin wall-catapult!
    var curvePush = (curveSign * 19.5 * Math.tanh(absCurv * 26.0 * Math.pow(speedRatio, 1.18))) / grip;

    var steerSpeed = (racer.isAirborne ? 6.8 : 14.4) * Math.sqrt(grip);
    var desiredVLat = steerInput * steerSpeed + racer.driftSlip * 2.2;

    if (racer.drifting) {
      var slipMag = Math.abs(racer.driftSlip);
      var dAlign = steerInput * racer.driftDir;
      var straightScale = absCurv < 0.004 ? 0.52 : 1.0;
      var maxLatRef = Math.max(4.0, fr.hw - 1.35);
      // Apex rail cushion: near inner curb, smoothly feather inward pull so kart hugs apex like silk!
      var innerRatio = (racer.lat * racer.driftDir) / maxLatRef;
      var apexEase = innerRatio > 0.52 ? clamp(1.0 - (innerRatio - 0.52) * 2.0, 0.20, 1.0) : 1.0;

      if (dAlign > 0.15) {
        // 同向压弯: tight, controllable QQ-Speed apex carving (no wild inner-wall slam!)
        desiredVLat = racer.driftDir * (4.1 + slipMag * 3.8) * straightScale * apexEase;
      } else if (dAlign < -0.15) {
        // 反向拉车头: instant slide arrest & crisp exit widening
        desiredVLat = steerInput * 9.5 + racer.driftDir * (slipMag * 0.85);
      } else {
        // 松方向控弧: calm, predictable drift line modulation
        desiredVLat = racer.driftDir * (1.5 + slipMag * 2.0) * straightScale * apexEase;
      }

      if (curveSign !== 0 && racer.driftDir === curveSign) {
        curvePush *= dAlign > 0.15 ? 0.16 : dAlign < -0.15 ? 0.45 : 0.30;
      } else if (curveSign !== 0) {
        curvePush *= 0.72;
      }
    }

    var pipeGravity = fr.pipe * (activeShortcut ? racer.shortcutLat : racer.lat) * 1.35;
    var latResp = racer.quickExitTimer > 0 ? 16.5 : racer.drifting ? 11.2 : 10.5;
    racer.vLat = lerp(racer.vLat, desiredVLat - curvePush - pipeGravity, Math.min(1, dt * latResp));
    if (activeShortcut) {
      racer.shortcutLat += racer.vLat * dt;
    } else {
      racer.lat += racer.vLat * dt;
    }

    // Check smooth zero-pop entry into an open inner U-turn shortcut portal BEFORE main-road wall clamp!
    if (
      !activeShortcut &&
      racer.shortcutCooldown <= 0 &&
      !racer.finished &&
      !racer.isAirborne &&
      Array.isArray(track.shortcuts) &&
      track.shortcuts.length > 0
    ) {
      for (var sci = 0; sci < track.shortcuts.length; sci++) {
        var scCand = track.shortcuts[sci];
        var dEntry = signedTrackDelta(scCand.entryS, racer.s, track.trackLength);
        if (dEntry >= -3.5 && dEntry <= 12.0 && racer.lat * scCand.side >= fr.hw * 0.28) {
          var curW = trackToWorld(track, racer.s, racer.lat, 0);
          var sc0 = scCand.samples[0];
          var ddx = curW.x - sc0.x;
          var ddz = curW.z - sc0.z;
          var projS = ddx * sc0.tx + ddz * sc0.tz;
          var projLat = ddx * sc0.rx + ddz * sc0.rz;
          activeShortcut = scCand;
          racer.shortcutId = scCand.id;
          racer.shortcutBaseTotalDist = racer.totalDist;
          racer.shortcutS = clamp(projS, 0.2, 10.0);
          racer.shortcutLat = clamp(projLat, -scCand.hw + 1.25, scCand.hw - 1.25);
          racer.vLat *= 0.3;
          fr = sampleShortcut(activeShortcut, racer.shortcutS);
          if (racer.isLocal) {
            pushEvent(state, { kind: 'shortcut_enter', seat: racer.seat, label: scCand.label || '⚡ 切入近道!!' });
          }
          break;
        }
      }
    }

    // Forgiving arcade wall glide with gentle inward cushion (never dead-stops or glues on barrier!)
    var maxLat = activeShortcut ? Math.max(2.6, fr.hw - 1.15) : fr.hw - 1.35;
    var wallDrag = Math.max(0.88, 1 - 0.52 * dt);
    var wallSpeedFloor = ctrl.brake ? 0 : BASE_MAX_SPEED * 0.62;
    var curLat = activeShortcut ? racer.shortcutLat : racer.lat;
    if (curLat < -maxLat) {
      curLat = -maxLat;
      racer.vLat = Math.max(2.2, racer.vLat * -0.25);
      if (racer.speed > wallSpeedFloor) racer.speed = Math.max(wallSpeedFloor, racer.speed * wallDrag);
      if (racer.isLocal && racer.wallGrace <= 0) {
        racer.wallGrace = 0.09;
        pushEvent(state, { kind: 'scrape', seat: racer.seat, side: -1 });
      }
    } else if (curLat > maxLat) {
      curLat = maxLat;
      racer.vLat = Math.min(-2.2, racer.vLat * -0.25);
      if (racer.speed > wallSpeedFloor) racer.speed = Math.max(wallSpeedFloor, racer.speed * wallDrag);
      if (racer.isLocal && racer.wallGrace <= 0) {
        racer.wallGrace = 0.09;
        pushEvent(state, { kind: 'scrape', seat: racer.seat, side: 1 });
      }
    }
    if (activeShortcut) {
      racer.shortcutLat = curLat;
    } else {
      racer.lat = curLat;
    }

    // Visual 3D chassis drift yaw (snappy QQ-Speed slip feel + zero fishtail on exit!)
    if (racer.spinTimer > 0) {
      racer.spinPhase = (racer.spinPhase + dt * 11.5) % TAU;
      var spinYaw = racer.spinPhase;
      if (spinYaw > Math.PI) spinYaw -= TAU;
      racer.driftYaw = spinYaw;
    } else {
      var targetDriftYaw =
        Math.abs(racer.driftSlip) > 0.025 ? racer.driftSlip : clamp(steerInput * 0.13, -0.15, 0.15);
      var yawRate = racer.quickExitTimer > 0 ? 22.0 : 14.0;
      racer.driftYaw = lerp(racer.driftYaw, targetDriftYaw, Math.min(1, dt * yawRate));
    }
    racer.steerVisual = lerp(racer.steerVisual, steerInput, Math.min(1, dt * 11));
    racer.lastShiftHeld = Boolean(ctrl.drift);

    // Advance along 3D track spline (or proportionally faster through inner U-turn shortcut!)
    var prevS = racer.s;
    racer.prevS = prevS;
    var ds = racer.speed * dt;
    if (activeShortcut) {
      racer.shortcutS += ds;
      if (racer.shortcutS >= activeShortcut.length) {
        var scEndW = shortcutToWorld(activeShortcut, activeShortcut.length, racer.shortcutLat, 0);
        var exitFr = sampleTrack(track, activeShortcut.exitS);
        var exDx = scEndW.x - exitFr.x;
        var exDz = scEndW.z - exitFr.z;
        var exProjS = clamp(exDx * exitFr.tx + exDz * exitFr.tz, 0.2, 8);
        var exProjLat = exDx * exitFr.rx + exDz * exitFr.rz;
        var savedM = Math.round(activeShortcut.savedMeters || 50);
        var candExitS = ((activeShortcut.exitS + exProjS) % track.trackLength + track.trackLength) % track.trackLength;
        if (signedTrackDelta(prevS, candExitS, track.trackLength) < 0) {
          candExitS = (prevS + Math.max(0.5, ds)) % track.trackLength;
        }
        racer.s = candExitS;
        racer.totalDist = Math.max(racer.totalDist, racer.shortcutBaseTotalDist + activeShortcut.mainArcLen + exProjS);
        racer.lat = clamp(exProjLat, -exitFr.hw + 1.5, exitFr.hw - 1.5);
        racer.vLat = -activeShortcut.side * 1.0;
        racer.shortcutId = -1;
        racer.shortcutS = 0;
        racer.shortcutLat = 0;
        racer.shortcutCooldown = 2.2;
        activeShortcut = null;
        addN2oCharge(state, racer, 12);
        racer.miniBoostWindow = Math.max(racer.miniBoostWindow, 1.45);
        racer.miniBoostCount = Math.max(racer.miniBoostCount, 1);
        if (racer.miniBoostCount === 1) racer.miniBoostUsed = 0;
        if (racer.isLocal) {
          pushEvent(state, {
            kind: 'trick',
            seat: racer.seat,
            trick: 'shortcut',
            label: '⚡ 完美抄近道!! 省 ' + savedM + 'm',
          });
        }
      } else {
        var scFrac = clamp(racer.shortcutS / activeShortcut.length, 0, 1);
        var mappedAdv = scFrac * activeShortcut.mainArcLen;
        racer.s = (activeShortcut.entryS + mappedAdv) % track.trackLength;
        racer.totalDist = racer.shortcutBaseTotalDist + mappedAdv;
        racer.lat = activeShortcut.side * (sampleTrack(track, racer.s).hw - 2.6);
      }
    } else {
      racer.s = (racer.s + ds) % track.trackLength;
      racer.totalDist += ds;
    }

    var curKmh = speedToKmh(racer.speed);
    if (curKmh > racer.peakKmh) racer.peakKmh = curKmh;

    // Detect crossing start/finish line at track.startS (guard against tiny non-wrap backward steps!)
    var isRealWrap = prevS > racer.s && (prevS - racer.s) > track.trackLength * 0.5;
    var crossedNow =
      (prevS < track.startS && racer.s >= track.startS) ||
      (isRealWrap && (track.startS <= racer.s || track.startS > prevS));
    if (crossedNow) {
      if (!racer.crossedStart) {
        racer.crossedStart = true;
        racer.lapStartMs = state.elapsedMs;
      } else if (
        !racer.finished &&
        state.elapsedMs - racer.lapStartMs > 6000 &&
        racer.totalDist >= racer.lap * track.trackLength * 0.68
      ) {
        var lapMs = state.elapsedMs - racer.lapStartMs;
        if (racer.bestLapMs === 0 || lapMs < racer.bestLapMs) racer.bestLapMs = lapMs;
        racer.lapStartMs = state.elapsedMs;
        if (racer.lap >= state.laps) {
          racer.finished = true;
          racer.finishMs = state.elapsedMs;
          state.finishOrder.push(racer.seat);
          pushEvent(state, { kind: 'finish', seat: racer.seat, rank: state.finishOrder.length, ms: racer.finishMs });
        } else {
          racer.lap += 1;
          pushEvent(state, { kind: 'lap', seat: racer.seat, lap: racer.lap, totalLaps: state.laps, lapMs: lapMs });
        }
      }
    }

    // Sample updated 3D track position & run True 3D Elevation Jump Ramp Physics
    var wpos = activeShortcut
      ? shortcutToWorld(activeShortcut, racer.shortcutS, racer.shortcutLat, 0)
      : trackToWorld(track, racer.s, racer.lat, 0);
    var jumpHere = activeShortcut ? 0 : Math.max(fr.jump, wpos.frame.jump);
    if (!racer.isAirborne && jumpHere > 0.65 && racer.speed > 36.0) {
      var jp = Math.max(fr.jumpPower || 1.0, wpos.frame.jumpPower || 1.0);
      racer.airVy = clamp(racer.speed * 0.148 * jp, 7.4 * jp, 16.5);
      racer.isAirborne = true;
      racer.airTime = 0;
      racer.airBoostUsed = false;
      if (racer.isLocal) {
        pushEvent(state, {
          kind: 'jump',
          seat: racer.seat,
          label: wpos.frame.flyLabel || fr.flyLabel || '',
        });
      }
    }

    if (racer.isAirborne) {
      racer.airTime += dt;
      racer.airY += racer.airVy * dt;
      racer.airVy -= 24.0 * dt;
      if (racer.airY <= 0) {
        var landedTime = racer.airTime;
        racer.airY = 0;
        racer.airVy = 0;
        racer.isAirborne = false;
        racer.airTime = 0;
        racer.airBoostUsed = false;
        if (landedTime > 0.30 && !racer.finished && racer.spinTimer <= 0) {
          racer.miniBoostWindow = Math.max(racer.miniBoostWindow, 1.45);
          racer.miniBoostCount = Math.max(racer.miniBoostCount, 1);
          if (racer.miniBoostCount === 1) racer.miniBoostUsed = 0;
          if (racer.isLocal) {
            pushEvent(state, { kind: 'land_boost', seat: racer.seat, label: '⚡ 落地喷!' });
          }
        }
      }
    }

    // Update exact 3D world coordinates & orientation (pitch nose up on ramp climb & takeoff!)
    racer.groundY = wpos.y;
    racer.worldX = wpos.x;
    racer.worldY = wpos.y + racer.airY;
    racer.worldZ = wpos.z;
    racer.worldYaw = wpos.frame.yaw;
    var basePitch = Math.asin(clamp(wpos.frame.ty, -0.6, 0.6));
    if (racer.isAirborne) {
      racer.worldPitch = clamp(basePitch + clamp(racer.airVy * 0.022, -0.18, 0.24), -0.34, 0.36);
    } else {
      racer.worldPitch = basePitch;
    }
    racer.worldRoll = wpos.pipeRoll + clamp(-racer.steerVisual * 0.055 - clamp(racer.driftYaw, -0.8, 0.8) * 0.08, -0.14, 0.14);

    // Emit persistent 3D black rubber drift tire skid strips via O(1) zero-GC ring buffer (never while airborne!)
    if (racer.drifting && racer.speed > 18 && racer.airY <= 0.18) {
      var prevW = trackToWorld(track, racer.s - Math.max(1.2, ds * 1.15), racer.lat - racer.vLat * dt, 0.05);
      var currW = trackToWorld(track, racer.s, racer.lat, 0.05);
      var totalYaw = racer.worldYaw + racer.driftYaw;
      var rxCar = Math.cos(totalYaw);
      var rzCar = Math.sin(totalYaw);
      var rearOff = 1.1;
      var bx0 = prevW.x - Math.sin(totalYaw) * rearOff;
      var bz0 = prevW.z + Math.cos(totalYaw) * rearOff;
      var bx1 = currW.x - Math.sin(totalYaw) * rearOff;
      var bz1 = currW.z + Math.cos(totalYaw) * rearOff;
      var SKID_CAP = 420;
      for (var wSide = -1; wSide <= 1; wSide += 2) {
        var offW = wSide * 0.85;
        if (state.skids.length < SKID_CAP) {
          state.skids.push({
            x0: bx0 + rxCar * offW,
            y0: prevW.y + 0.05,
            z0: bz0 + rzCar * offW,
            x1: bx1 + rxCar * offW,
            y1: currW.y + 0.05,
            z1: bz1 + rzCar * offW,
            rx: rxCar,
            rz: rzCar,
          });
        } else {
          var slot = state.skids[state.skidCursor];
          slot.x0 = bx0 + rxCar * offW;
          slot.y0 = prevW.y + 0.05;
          slot.z0 = bz0 + rzCar * offW;
          slot.x1 = bx1 + rxCar * offW;
          slot.y1 = currW.y + 0.05;
          slot.z1 = bz1 + rzCar * offW;
          slot.rx = rxCar;
          slot.rz = rzCar;
          state.skidCursor = (state.skidCursor + 1) % SKID_CAP;
        }
      }
    }

    // Phase-accumulated oscillations (ZERO elapsed * dynamicFreq!)
    racer.wheelPhase = (racer.wheelPhase + dt * (4.0 + racer.speed * 0.36)) % TAU;
    racer.scarfPhase = (racer.scarfPhase + dt * (6.5 + racer.speed * 0.16)) % TAU;
  }

  function stepRace(state, dtRaw, localInput) {
    var dt = clamp(dtRaw, 0.001, 0.05);
    var track = state.track;

    if (state.phase === 'countdown') {
      state.countdown -= dt;
      if (state.countdown <= 0.32 && !state.superStartChecked && localInput && (localInput.superTap || localInput.n2o)) {
        state.superStartChecked = true;
        state.superStartWindow = 1;
      }
      if (state.countdown <= 0) {
        state.phase = 'racing';
        state.goBannerTimer = 1.05;
        pushEvent(state, { kind: 'go' });
        for (var i = 0; i < state.racers.length; i++) {
          var r = state.racers[i];
          if (r.isLocal && state.superStartWindow > 0) {
            r.boostType = 'double';
            r.boostTimer = 1.25;
            r.miniTimer = 1.25;
            r.speed = BASE_MAX_SPEED * 0.65;
            addN2oCharge(state, r, 32);
            pushEvent(state, { kind: 'trick', seat: r.seat, trick: 'start', label: '🚀 超级起步!!' });
          } else if (r.isAi) {
            var startDiff = AI_DIFFICULTIES[state.aiDifficulty] || AI_DIFFICULTIES.chill;
            if (state.rng() < (startDiff.startBoostProb || 0.15)) {
              r.speed = BASE_MAX_SPEED * 0.36;
            }
          }
        }
      }
      return state;
    }

    if (state.phase !== 'racing') return state;

    state.elapsedMs += dt * 1000;
    if (state.goBannerTimer > 0) state.goBannerTimer = Math.max(0, state.goBannerTimer - dt);

    // Precompute active magnet slowdown targets before stepping racers
    var magnetSlowed = {};
    for (var ms = 0; ms < state.racers.length; ms++) {
      var mr = state.racers[ms];
      if (mr.magnetTimer > 0 && mr.magnetTargetSeat >= 0) {
        magnetSlowed[mr.magnetTargetSeat] = true;
      }
    }

    for (var ri = 0; ri < state.racers.length; ri++) {
      var racer = state.racers[ri];
      var ctrl;
      if (racer.isLocal) {
        var inp = localInput || {};
        ctrl = {
          throttle: state.autoThrottle ? !inp.brake : Boolean(inp.throttle),
          brake: Boolean(inp.brake),
          steer: inp.steer || 0,
          drift: Boolean(inp.drift),
          shiftTap: Boolean(inp.shiftTap),
          n2o: Boolean(inp.n2o),
          useItem: Boolean(inp.useItem),
          swapItem: Boolean(inp.swapItem),
          miniTap: Boolean(inp.miniTap),
          paceMult: 1.0,
        };
      } else if (racer.isAi) {
        ctrl = computeAiControls(state, racer, dt);
      } else {
        ctrl = {};
      }
      stepRacerPhysics(state, racer, ctrl, dt, Boolean(magnetSlowed[racer.seat]));
    }

    // Step Mystery Item Boxes, Banana Hazards, Homing Missiles & Lightning FX
    stepItemWorldEntities(state, dt);

    // Light kart-to-kart 3D jostling separation (NEVER overwrite authoritative remote human lat!)
    for (var a = 0; a < state.racers.length; a++) {
      for (var b = a + 1; b < state.racers.length; b++) {
        var ra = state.racers[a];
        var rb = state.racers[b];
        var aRemote = !ra.isLocal && !ra.isAi;
        var bRemote = !rb.isLocal && !rb.isAi;
        if (aRemote && bRemote) continue;
        if (Math.abs(ra.totalDist - rb.totalDist) < 3.6 && Math.abs(ra.lat - rb.lat) < 2.2 && Math.abs(ra.airY - rb.airY) < 1.8) {
          var push = ra.lat <= rb.lat ? -0.45 : 0.45;
          if (aRemote) {
            rb.lat -= push * 1.4;
          } else if (bRemote) {
            ra.lat += push * 1.4;
          } else {
            ra.lat += push;
            rb.lat -= push;
          }
        }
      }
    }

    // Live rankings 1..4
    var sorted = state.racers.slice().sort(function (u, v) {
      if (u.finished && v.finished) return u.finishMs - v.finishMs;
      if (u.finished) return -1;
      if (v.finished) return 1;
      return v.totalDist - u.totalDist;
    });
    for (var rk = 0; rk < sorted.length; rk++) sorted[rk].rank = rk + 1;

    var allFinished = state.finishOrder.length >= state.racers.length;
    var localFin = false;
    var localFinAge = 0;
    for (var lf = 0; lf < state.racers.length; lf++) {
      if (state.racers[lf].isLocal && state.racers[lf].finished) {
        localFin = true;
        localFinAge = (state.elapsedMs - state.racers[lf].finishMs) / 1000;
      }
    }
    if (allFinished || (localFin && localFinAge >= 1.5)) {
      for (var fi = 0; fi < sorted.length; fi++) {
        var sr = sorted[fi];
        if (!sr.finished) {
          var rem = Math.max(5, state.laps * track.trackLength - sr.totalDist);
          var estMs = Math.round((rem / Math.max(28, sr.speed || 50)) * 1000);
          sr.finished = true;
          sr.finishMs = state.elapsedMs + estMs;
          state.finishOrder.push(sr.seat);
        }
      }
      state.phase = 'finished';
      pushEvent(state, { kind: 'race_over', order: state.finishOrder.slice() });
    }

    return state;
  }

  /* ------------------------------------ Stranger-Safe Online Wire Helpers */

  function makeGoPacket(mapId, mode, laps, seed, roundNo, aiFill, aiDiff) {
    var mSpec = MAP_BY_ID[mapId] || MAP_BY_CODE[mapId] || MAPS[0];
    var diffKey = AI_DIFFICULTIES[aiDiff] ? aiDiff : 'chill';
    return {
      k: 'go',
      m: mSpec.code,
      md: mode === 'item' ? 'it' : 'sp',
      lp: clamp(laps || 3, 1, 5),
      s: (Number(seed) || 1024) % 99999,
      r: Number(roundNo) || 1,
      af: aiFill === false ? 0 : 1,
      ad: diffKey,
    };
  }

  function makeStatePacket(racer, state) {
    var elapsedMs = state && typeof state.elapsedMs === 'number' ? state.elapsedMs : 0;
    var pkt = {
      k: 'st',
      t: Math.round(elapsedMs),
      d: Math.round(racer.totalDist * 10),
      x: Math.round(racer.lat * 100),
      sp: Math.round(racer.speed * 10),
      vl: Math.round((racer.vLat || 0) * 100),
      av: Math.round((racer.airVy || 0) * 100),
      dr: Math.round(racer.driftYaw * 100),
      dt: racer.driftTier,
      bt: racer.boostType === 'none' ? 'n' : racer.boostType.slice(0, 3),
      lp: racer.lap,
      ay: Math.round((racer.airY || 0) * 100),
    };
    if (typeof racer.shortcutId === 'number' && racer.shortcutId >= 0) {
      pkt.sc = racer.shortcutId;
      pkt.ss = Math.round((racer.shortcutS || 0) * 10);
      pkt.sx = Math.round((racer.shortcutLat || 0) * 100);
    }
    if (racer.shieldTimer > 0) pkt.sh = 1;
    if (racer.spinTimer > 0) pkt.spn = 1;
    if (racer.zapTimer > 0) pkt.zp = 1;
    return pkt;
  }

  function makeFinishPacket(finishMs) {
    return { k: 'fin', ms: Math.round(finishMs || 0) };
  }

  function makeEmotePacket(emoteId) {
    return { k: 'em', id: String(emoteId || 'drift').slice(0, 10) };
  }

  function makeLobbyReadyPacket(ready, kartId) {
    var kt = KART_BY_ID[kartId] ? kartId : KARTS[0].id;
    return {
      k: 'lr',
      r: ready ? 1 : 0,
      kt: String(kt).slice(0, 18),
    };
  }

  function makeLobbyConfigPacket(mapId, mode, laps, aiFill, aiDiff) {
    var mSpec = MAP_BY_ID[mapId] || MAP_BY_CODE[mapId] || MAPS[0];
    var diffKey = AI_DIFFICULTIES[aiDiff] ? aiDiff : 'chill';
    return {
      k: 'lc',
      m: mSpec.code,
      md: mode === 'item' ? 'it' : 'sp',
      lp: clamp(laps || 3, 1, 5),
      af: aiFill === false ? 0 : 1,
      ad: diffKey,
    };
  }

  function makeLobbyBusyPacket(mapId, mode, laps) {
    var mSpec = MAP_BY_ID[mapId] || MAP_BY_CODE[mapId] || MAPS[0];
    return {
      k: 'busy',
      m: mSpec.code,
      md: mode === 'item' ? 'it' : 'sp',
      lp: clamp(laps || 3, 1, 5),
    };
  }

  function decodeBoostCode(code) {
    if (code === 'cww') return 'cww';
    if (code === 'wcw') return 'wcw';
    if (code === 'n2o') return 'n2o';
    if (code === 'dou') return 'double';
    if (code === 'min') return 'mini';
    return 'none';
  }

  function getNetClockMs(state) {
    if (!state) return 0;
    if (state.phase === 'countdown') {
      return -(Number(state.countdown) || 0) * 1000;
    }
    return Number(state.elapsedMs) || 0;
  }

  function lerpAngleRad(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return a + d * t;
  }

  /**
   * Monotonic-safe Cubic Hermite spline evaluation matching both position and tangent velocity (C1 continuous).
   */
  function hermiteEval(p0, v0, p1, v1, dtSec, u, enforceMonotoneForward) {
    var m0 = v0 * dtSec;
    var m1 = v1 * dtSec;
    if (enforceMonotoneForward && p1 >= p0) {
      var span = p1 - p0;
      var maxTan = span * 2.25;
      m0 = clamp(m0, 0, maxTan);
      m1 = clamp(m1, 0, maxTan);
    } else {
      var lim = Math.max(Math.abs(p1 - p0) * 2.4, 2.5);
      m0 = clamp(m0, -lim, lim);
      m1 = clamp(m1, -lim, lim);
    }
    var u2 = u * u;
    var u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * p0 +
      (u3 - 2 * u2 + u) * m0 +
      (-2 * u3 + 3 * u2) * p1 +
      (u3 - u2) * m1
    );
  }

  function evalRemoteWorldPose(track, totalDist, lat, scId, scS, scLat) {
    if (scId >= 0 && track.shortcuts && track.shortcuts[scId]) {
      var sc = track.shortcuts[scId];
      var clampedSs = clamp(scS, 0, sc.length);
      var clampedSx = clamp(scLat, -sc.hw + 0.6, sc.hw - 0.6);
      return shortcutToWorld(sc, clampedSs, clampedSx, 0);
    }
    var s = ((track.startS + totalDist) % track.trackLength + track.trackLength) % track.trackLength;
    return trackToWorld(track, s, lat, 0);
  }

  /**
   * Smoothly steps a remote human racer using:
   * - RFC 3550 adaptive jitter buffer (95..220ms)
   * - Track/Shortcut Frenet-space Cubic Hermite spline interpolation (C1 continuous)
   * - Seamless cross-fade across shortcut entry/exit boundaries
   * - Bounded exponentially-damped extrapolation during packet loss (no hard stop!)
   * - Visual Error Offset Decay (no 45m hard teleport!)
   */
  function stepRemoteRacer(state, racer, dt) {
    var track = state.track;
    var snaps = racer.remoteSnaps;
    if (!snaps || snaps.length === 0) {
      var rwWait = trackToWorld(track, racer.s, racer.lat, 0);
      racer.groundY = rwWait.y;
      racer.worldX = rwWait.x;
      racer.worldY = rwWait.y;
      racer.worldZ = rwWait.z;
      racer.worldYaw = rwWait.frame.yaw;
      racer.worldPitch = Math.asin(clamp(rwWait.frame.ty, -0.6, 0.6));
      racer.worldRoll = rwWait.pipeRoll;
      return;
    }

    var nowMs = getNetClockMs(state);
    var targetDelayMs = clamp(95 + (racer.netJitterMs || 14) * 2.2, 95, 220);
    if (typeof racer.netSmoothDelayMs !== 'number' || !isFinite(racer.netSmoothDelayMs)) {
      racer.netSmoothDelayMs = targetDelayMs;
    } else {
      racer.netSmoothDelayMs += (targetDelayMs - racer.netSmoothDelayMs) * (1 - Math.exp(-dt * 2.4));
    }

    var clockOff = typeof racer.netClockOffsetMs === 'number' ? racer.netClockOffsetMs : 0;
    var estSenderNowMs = nowMs - clockOff;
    var renderT = estSenderNowMs - racer.netSmoothDelayMs;

    var prevWx = racer.worldX;
    var prevWy = racer.worldY;
    var prevWz = racer.worldZ;

    var resDist, resLat, resSpeed, resDriftYaw, resAirY;
    var resDriftTier, resBoostType, resLap, resScId, resScS, resScLat;
    var resShield, resSpin, resZap;
    var newGroundY, newWx, newWy, newWz, newYaw, newPitch, newRoll;

    var firstSnap = snaps[0];
    var lastSnap = snaps[snaps.length - 1];

    if (snaps.length === 1 || renderT <= firstSnap.t) {
      // Early warmup: anchor smoothly on oldest available snapshot
      resDist = firstSnap.totalDist;
      resLat = firstSnap.lat;
      resSpeed = firstSnap.speed;
      resDriftYaw = firstSnap.driftYaw;
      resAirY = firstSnap.airY;
      resDriftTier = firstSnap.driftTier;
      resBoostType = firstSnap.boostType;
      resLap = firstSnap.lap;
      resScId = firstSnap.scId;
      resScS = firstSnap.scS;
      resScLat = firstSnap.scLat;
      resShield = firstSnap.shieldActive;
      resSpin = firstSnap.spinning;
      resZap = firstSnap.zapped;

      var w0 = evalRemoteWorldPose(track, resDist, resLat, resScId, resScS, resScLat);
      newGroundY = w0.y;
      newWx = w0.x;
      newWy = w0.y + resAirY;
      newWz = w0.z;
      newYaw = w0.frame.yaw;
      newPitch = Math.asin(clamp(w0.frame.ty, -0.6, 0.6));
      newRoll = w0.pipeRoll;
    } else if (renderT <= lastSnap.t) {
      // Normal path: locate bracketing snapshots A <= renderT <= B and evaluate Cubic Hermite spline!
      var hi = snaps.length - 1;
      for (var si = 1; si < snaps.length; si++) {
        if (snaps[si].t >= renderT) {
          hi = si;
          break;
        }
      }
      var snapA = snaps[hi - 1];
      var snapB = snaps[hi];
      var dtMs = Math.max(1, snapB.t - snapA.t);
      var dtSec = dtMs / 1000;
      var u = clamp((renderT - snapA.t) / dtMs, 0, 1);

      resDist = hermiteEval(snapA.totalDist, snapA.speed, snapB.totalDist, snapB.speed, dtSec, u, true);
      resLat = clamp(hermiteEval(snapA.lat, snapA.vLat, snapB.lat, snapB.vLat, dtSec, u, false), -14, 14);
      resAirY = clamp(hermiteEval(snapA.airY, snapA.airVy, snapB.airY, snapB.airVy, dtSec, u, false), 0, 14);
      resSpeed = lerp(snapA.speed, snapB.speed, u);
      resDriftYaw = lerpAngleRad(snapA.driftYaw, snapB.driftYaw, u);

      var stateRef = u < 0.5 ? snapA : snapB;
      resDriftTier = stateRef.driftTier;
      resBoostType = stateRef.boostType;
      resLap = Math.max(snapA.lap, snapB.lap);
      resShield = stateRef.shieldActive;
      resSpin = stateRef.spinning;
      resZap = stateRef.zapped;

      if (snapA.scId >= 0 && snapA.scId === snapB.scId) {
        // Both snapshots inside the SAME inner shortcut: Hermite-interpolate directly in shortcut coordinates!
        resScId = snapA.scId;
        resScS = hermiteEval(snapA.scS, snapA.speed, snapB.scS, snapB.speed, dtSec, u, true);
        resScLat = clamp(hermiteEval(snapA.scLat, snapA.vLat, snapB.scLat, snapB.vLat, dtSec, u, false), -10, 10);
        var wSc = evalRemoteWorldPose(track, resDist, resLat, resScId, resScS, resScLat);
        newGroundY = wSc.y;
        newWx = wSc.x;
        newWy = wSc.y + resAirY;
        newWz = wSc.z;
        newYaw = wSc.frame.yaw;
        newPitch = Math.asin(clamp(wSc.frame.ty, -0.6, 0.6));
        newRoll = wSc.pipeRoll;
      } else if (snapA.scId !== snapB.scId) {
        // Entering or exiting a shortcut between A and B: smoothstep cross-fade in 3D world space (ZERO pop!)
        resScId = u < 0.5 ? snapA.scId : snapB.scId;
        resScS = u < 0.5 ? snapA.scS : snapB.scS;
        resScLat = u < 0.5 ? snapA.scLat : snapB.scLat;
        var wStart = evalRemoteWorldPose(track, snapA.totalDist, snapA.lat, snapA.scId, snapA.scS, snapA.scLat);
        var wEnd = evalRemoteWorldPose(track, snapB.totalDist, snapB.lat, snapB.scId, snapB.scS, snapB.scLat);
        var su = u * u * (3 - 2 * u);
        newGroundY = lerp(wStart.y, wEnd.y, su);
        newWx = lerp(wStart.x, wEnd.x, su);
        newWy = newGroundY + resAirY;
        newWz = lerp(wStart.z, wEnd.z, su);
        newYaw = lerpAngleRad(wStart.frame.yaw, wEnd.frame.yaw, su);
        newPitch = lerp(
          Math.asin(clamp(wStart.frame.ty, -0.6, 0.6)),
          Math.asin(clamp(wEnd.frame.ty, -0.6, 0.6)),
          su
        );
        newRoll = lerp(wStart.pipeRoll, wEnd.pipeRoll, su);
      } else {
        // Normal main track Hermite evaluation
        resScId = -1;
        resScS = 0;
        resScLat = 0;
        var wMain = evalRemoteWorldPose(track, resDist, resLat, -1, 0, 0);
        newGroundY = wMain.y;
        newWx = wMain.x;
        newWy = wMain.y + resAirY;
        newWz = wMain.z;
        newYaw = wMain.frame.yaw;
        newPitch = Math.asin(clamp(wMain.frame.ty, -0.6, 0.6));
        newRoll = wMain.pipeRoll;
      }
    } else {
      // Packet loss / TCP stall buffer underrun: bounded exponentially-damped extrapolation (never hard-stops at 300ms!)
      var extraSec = clamp((renderT - lastSnap.t) / 1000, 0, 0.45);
      var dampK = 2.2;
      var effSec = (1 - Math.exp(-dampK * extraSec)) / dampK;
      var speedDecay = Math.exp(-dampK * extraSec);

      resDist = lastSnap.totalDist + lastSnap.speed * effSec;
      resLat = clamp(lastSnap.lat + lastSnap.vLat * Math.min(effSec, 0.14), -14, 14);
      resAirY = clamp(lastSnap.airY + lastSnap.airVy * Math.min(effSec, 0.12) - 12.0 * Math.min(effSec, 0.12) * Math.min(effSec, 0.12), 0, 14);
      resSpeed = lastSnap.speed * speedDecay;
      resDriftYaw = lastSnap.driftYaw;
      resDriftTier = lastSnap.driftTier;
      resBoostType = lastSnap.boostType;
      resLap = lastSnap.lap;
      resShield = lastSnap.shieldActive;
      resSpin = lastSnap.spinning;
      resZap = lastSnap.zapped;

      if (lastSnap.scId >= 0 && track.shortcuts && track.shortcuts[lastSnap.scId]) {
        var scEx = track.shortcuts[lastSnap.scId];
        var predScS = lastSnap.scS + lastSnap.speed * effSec;
        if (predScS <= scEx.length) {
          resScId = lastSnap.scId;
          resScS = predScS;
          resScLat = clamp(lastSnap.scLat + lastSnap.vLat * Math.min(effSec, 0.12), -scEx.hw + 0.8, scEx.hw - 0.8);
        } else {
          resScId = -1;
          resScS = 0;
          resScLat = 0;
        }
      } else {
        resScId = -1;
        resScS = 0;
        resScLat = 0;
      }

      var wEx = evalRemoteWorldPose(track, resDist, resLat, resScId, resScS, resScLat);
      newGroundY = wEx.y;
      newWx = wEx.x;
      newWy = wEx.y + resAirY;
      newWz = wEx.z;
      newYaw = wEx.frame.yaw;
      newPitch = Math.asin(clamp(wEx.frame.ty, -0.6, 0.6));
      newRoll = wEx.pipeRoll;
    }

    // Visual Error Offset Decay: absorb any sudden packet-recovery jump smoothly instead of hard-teleporting!
    var wasInited = Boolean(racer.netInited);
    if (wasInited) {
      var prevTargetWx = prevWx - (racer.visErrWx || 0);
      var prevTargetWy = prevWy - (racer.visErrWy || 0);
      var prevTargetWz = prevWz - (racer.visErrWz || 0);
      var dWx = newWx - prevTargetWx;
      var dWy = newWy - prevTargetWy;
      var dWz = newWz - prevTargetWz;
      var stepDist = Math.hypot(dWx, dWz);
      var maxNatural = Math.max(4.8, Math.max(racer.speed || 0, resSpeed || 0) * dt * 2.4 + 1.6);
      if (stepDist > maxNatural && stepDist < 160) {
        racer.visErrWx = clamp((racer.visErrWx || 0) - dWx, -40, 40);
        racer.visErrWy = clamp((racer.visErrWy || 0) - dWy, -12, 12);
        racer.visErrWz = clamp((racer.visErrWz || 0) - dWz, -40, 40);
      } else if (stepDist >= 160) {
        racer.visErrWx = 0;
        racer.visErrWy = 0;
        racer.visErrWz = 0;
      }
      var errDecay = Math.exp(-dt * 9.5);
      racer.visErrWx *= errDecay;
      racer.visErrWy *= errDecay;
      racer.visErrWz *= errDecay;
      if (Math.abs(racer.visErrWx) < 0.004) racer.visErrWx = 0;
      if (Math.abs(racer.visErrWy) < 0.004) racer.visErrWy = 0;
      if (Math.abs(racer.visErrWz) < 0.004) racer.visErrWz = 0;
    } else {
      racer.netInited = true;
      racer.visErrWx = 0;
      racer.visErrWy = 0;
      racer.visErrWz = 0;
    }

    racer.totalDist = Math.max(0, resDist);
    racer.s = ((track.startS + racer.totalDist) % track.trackLength + track.trackLength) % track.trackLength;
    racer.lat = resLat;
    racer.shortcutId = resScId;
    racer.shortcutS = resScS;
    racer.shortcutLat = resScLat;
    racer.speed = lerp(racer.speed, resSpeed, 1 - Math.exp(-dt * 16));
    racer.driftYaw = lerpAngleRad(racer.driftYaw || 0, resDriftYaw, 1 - Math.exp(-dt * 18));
    racer.driftSlip = racer.driftYaw;
    racer.driftAngle = racer.driftYaw;
    racer.drifting = Math.abs(racer.driftYaw) > 0.16;
    racer.driftTier = resDriftTier || 0;
    racer.boostType = resBoostType || 'none';
    racer.boostTimer = racer.boostType !== 'none' ? 0.25 : 0;
    racer.n2oTimer = (racer.boostType === 'n2o' || racer.boostType === 'cww' || racer.boostType === 'wcw') ? 0.25 : 0;
    racer.miniTimer = (racer.boostType === 'mini' || racer.boostType === 'double' || racer.boostType === 'cww' || racer.boostType === 'wcw') ? 0.25 : 0;
    racer.lap = Math.max(racer.lap, Math.min(state.laps, Math.floor(racer.totalDist / track.trackLength) + 1));
    if (resLap > racer.lap) racer.lap = resLap;
    racer.airY = resAirY;
    racer.isAirborne = resAirY > 0.08;
    racer.shieldTimer = resShield ? 0.5 : 0;
    racer.spinTimer = resSpin ? 0.35 : 0;
    racer.zapTimer = resZap ? 0.35 : 0;

    racer.groundY = newGroundY + (racer.visErrWy || 0);
    racer.worldX = newWx + (racer.visErrWx || 0);
    racer.worldY = newWy + (racer.visErrWy || 0);
    racer.worldZ = newWz + (racer.visErrWz || 0);
    racer.worldYaw = wasInited ? lerpAngleRad(racer.worldYaw, newYaw, 1 - Math.exp(-dt * 24)) : newYaw;
    racer.worldPitch = wasInited ? lerp(racer.worldPitch || 0, newPitch, 1 - Math.exp(-dt * 18)) : newPitch;
    racer.worldRoll = wasInited ? lerp(racer.worldRoll || 0, newRoll, 1 - Math.exp(-dt * 18)) : newRoll;
    racer.wheelPhase = (racer.wheelPhase + dt * (4 + racer.speed * 0.4)) % TAU;
    racer.scarfPhase = (racer.scarfPhase + dt * (6 + racer.speed * 0.15)) % TAU;
  }

  function applyRemoteState(state, seat, pkt) {
    var racer = state.racers[seat];
    if (!racer || racer.isLocal) return;
    var nowMs = getNetClockMs(state);
    if (!Array.isArray(racer.remoteSnaps)) racer.remoteSnaps = [];
    var snaps = racer.remoteSnaps;
    var prev = snaps.length > 0 ? snaps[snaps.length - 1] : null;

    var nextDist = (Number(pkt.d) || 0) / 10;
    var nextLat = clamp((Number(pkt.x) || 0) / 100, -14, 14);
    var nextSpeed = clamp((Number(pkt.sp) || 0) / 10, 0, 165);
    var nextAirY = clamp((Number(pkt.ay) || 0) / 100, 0, 14);
    var hasSenderT = typeof pkt.t === 'number' && isFinite(pkt.t) && pkt.t >= 0;
    var hasVl = typeof pkt.vl === 'number' && isFinite(pkt.vl);
    var hasAv = typeof pkt.av === 'number' && isFinite(pkt.av);
    var nextScId = (typeof pkt.sc === 'number' && isFinite(pkt.sc) && pkt.sc >= 0) ? Math.floor(pkt.sc) : -1;
    var nextScS = nextScId >= 0 ? Math.max(0, (Number(pkt.ss) || 0) / 10) : 0;
    var nextScLat = nextScId >= 0 ? clamp((Number(pkt.sx) || 0) / 100, -10, 10) : 0;

    var senderT;
    if (hasSenderT) {
      senderT = pkt.t;
      var transitMs = nowMs - senderT;
      // Handle race restart or extreme tab-sleep jump cleanly
      if (prev && senderT < 2000 && prev.t > 5000) {
        snaps.length = 0;
        prev = null;
        racer.netClockOffsetMs = transitMs;
        racer.netLastTransitMs = transitMs;
        racer.netJitterMs = 14;
        racer.netInited = false;
      } else if (racer.netClockOffsetMs === null) {
        racer.netClockOffsetMs = transitMs;
        racer.netLastTransitMs = transitMs;
        racer.netJitterMs = 14;
      } else {
        // RFC 3550 EWMA jitter estimation
        var dTransit = Math.abs(transitMs - (racer.netLastTransitMs !== null ? racer.netLastTransitMs : transitMs));
        if (dTransit <= 300) {
          racer.netJitterMs += (dTransit - racer.netJitterMs) * 0.125;
        }
        racer.netLastTransitMs = transitMs;

        // Asymmetric min-delay clock offset tracker:
        // Fast lock when packet arrives sooner (closer to true min latency), gentle drift when delayed!
        var deltaOff = transitMs - racer.netClockOffsetMs;
        if (Math.abs(deltaOff) > 1200) {
          racer.netClockOffsetMs = transitMs;
          snaps.length = 0;
          prev = null;
        } else if (deltaOff < 0) {
          racer.netClockOffsetMs += deltaOff * 0.28;
        } else {
          racer.netClockOffsetMs += deltaOff * 0.018;
        }
      }
    } else {
      // Backward-compatible path for legacy v1.0.2 peers without `pkt.t`
      if (racer.netLastRecvMs > 0) {
        var gapMs = nowMs - racer.netLastRecvMs;
        var legJit = clamp(Math.abs(gapMs - 90), 0, 180);
        racer.netJitterMs += (legJit - racer.netJitterMs) * 0.125;
      }
      senderT = Math.max(nowMs, (racer.netSynthTimeMs || 0) + 18);
      racer.netSynthTimeMs = senderT;
      racer.netClockOffsetMs = 0;
    }
    racer.netLastRecvMs = nowMs;

    var vLat = 0;
    var airVy = 0;
    if (hasVl) {
      vLat = clamp(pkt.vl / 100, -18, 18);
    } else if (prev) {
      var dtSecLeg = (senderT - prev.t) / 1000;
      if (dtSecLeg >= 0.055 && dtSecLeg <= 0.38) {
        vLat = clamp((nextLat - prev.lat) / dtSecLeg, -10, 10);
      }
    }
    if (hasAv) {
      airVy = clamp(pkt.av / 100, -24, 24);
    } else if (prev) {
      var dtSecAir = (senderT - prev.t) / 1000;
      if (dtSecAir >= 0.055 && dtSecAir <= 0.38) {
        airVy = clamp((nextAirY - prev.airY) / dtSecAir, -16, 16);
      }
    }

    var snap = {
      t: senderT,
      recvAtMs: nowMs,
      totalDist: nextDist,
      lat: nextLat,
      speed: nextSpeed,
      vLat: vLat,
      airY: nextAirY,
      airVy: airVy,
      scId: nextScId,
      scS: nextScS,
      scLat: nextScLat,
      driftYaw: clamp((Number(pkt.dr) || 0) / 100, -3.2, 3.2),
      driftTier: clamp(Number(pkt.dt) || 0, 0, 3),
      boostType: decodeBoostCode(pkt.bt),
      lap: clamp(Number(pkt.lp) || 1, 1, state.laps),
      shieldActive: Boolean(pkt.sh),
      spinning: Boolean(pkt.spn),
      zapped: Boolean(pkt.zp),
    };

    // Maintain monotonic timestamp-ordered snapshot ring buffer (drop duplicates & ultra-stale out-of-order)
    if (snaps.length === 0 || senderT > snaps[snaps.length - 1].t) {
      snaps.push(snap);
    } else if (senderT === snaps[snaps.length - 1].t) {
      snaps[snaps.length - 1] = snap;
    } else if (senderT > snaps[0].t) {
      // Out-of-order packet still inside window: binary/linear insert at sorted position
      var insIdx = snaps.length - 1;
      while (insIdx > 0 && snaps[insIdx - 1].t > senderT) insIdx--;
      if (snaps[insIdx].t === senderT) snaps[insIdx] = snap;
      else snaps.splice(insIdx, 0, snap);
    }
    while (snaps.length > 16) snaps.shift();

    racer.remoteTarget = snap;
  }

  function snapshotRacersForRender(state) {
    if (!state || !state.racers) return;
    for (var i = 0; i < state.racers.length; i++) {
      var r = state.racers[i];
      r.prevWorldX = r.worldX;
      r.prevWorldY = r.worldY;
      r.prevWorldZ = r.worldZ;
      r.prevGroundY = r.groundY;
      r.prevAirY = r.airY;
      r.prevWorldYaw = r.worldYaw;
      r.prevDriftYaw = r.driftYaw;
      r.prevWorldPitch = r.worldPitch;
      r.prevWorldRoll = r.worldRoll;
    }
  }

  function interpolateRacersForRender(state, alpha) {
    if (!state || !state.racers) return;
    var a = clamp(alpha, 0, 1);
    for (var i = 0; i < state.racers.length; i++) {
      var r = state.racers[i];
      var jumpCheck = Math.abs(r.worldX - r.prevWorldX) + Math.abs(r.worldZ - r.prevWorldZ);
      if (jumpCheck > 40) {
        r.renderX = r.worldX;
        r.renderY = r.worldY;
        r.renderZ = r.worldZ;
        r.renderGroundY = r.groundY;
        r.renderAirY = r.airY;
        r.renderYaw = r.worldYaw;
        r.renderDriftYaw = r.driftYaw;
        r.renderPitch = r.worldPitch;
        r.renderRoll = r.worldRoll;
      } else {
        r.renderX = lerp(r.prevWorldX, r.worldX, a);
        r.renderY = lerp(r.prevWorldY, r.worldY, a);
        r.renderZ = lerp(r.prevWorldZ, r.worldZ, a);
        r.renderGroundY = lerp(r.prevGroundY, r.groundY, a);
        r.renderAirY = lerp(r.prevAirY, r.airY, a);
        r.renderYaw = lerpAngleRad(r.prevWorldYaw, r.worldYaw, a);
        r.renderDriftYaw = lerpAngleRad(r.prevDriftYaw, r.driftYaw, a);
        r.renderPitch = lerp(r.prevWorldPitch, r.worldPitch, a);
        r.renderRoll = lerp(r.prevWorldRoll, r.worldRoll, a);
      }
    }
  }

  return {
    BASE_MAX_SPEED: BASE_MAX_SPEED,
    MAX_N2O_TANKS: MAX_N2O_TANKS,
    MAPS: MAPS,
    MAP_BY_ID: MAP_BY_ID,
    MAP_BY_CODE: MAP_BY_CODE,
    ITEMS: ITEMS,
    ITEM_BY_ID: ITEM_BY_ID,
    KARTS: KARTS,
    KART_BY_ID: KART_BY_ID,
    AI_DIFFICULTIES: AI_DIFFICULTIES,
    AI_PROFILES: AI_PROFILES,
    EMOTES: EMOTES,
    clamp: clamp,
    lerp: lerp,
    speedToKmh: speedToKmh,
    isSafeStrangerToken: isSafeStrangerToken,
    buildTrack: buildTrack,
    sampleTrack: sampleTrack,
    trackToWorld: trackToWorld,
    sampleShortcut: sampleShortcut,
    shortcutToWorld: shortcutToWorld,
    isShortcutOpening: isShortcutOpening,
    getTrackHint: getTrackHint,
    createRaceState: createRaceState,
    stepRace: stepRace,
    resetRacerToCenter: resetRacerToCenter,
    triggerN2o: triggerN2o,
    useRacerItem: useRacerItem,
    makeGoPacket: makeGoPacket,
    makeStatePacket: makeStatePacket,
    makeFinishPacket: makeFinishPacket,
    makeEmotePacket: makeEmotePacket,
    makeLobbyReadyPacket: makeLobbyReadyPacket,
    makeLobbyConfigPacket: makeLobbyConfigPacket,
    makeLobbyBusyPacket: makeLobbyBusyPacket,
    applyRemoteState: applyRemoteState,
    snapshotRacersForRender: snapshotRacersForRender,
    interpolateRacersForRender: interpolateRacersForRender,
  };
});
