/**
 * 四猫麻将 · 4-Cat Mahjong (KCS-CAT-MAHJONG)
 * Official KuroCat Skill · API v3 · MIT License
 *
 * - All 6 Mainstream Modes via window.CatMahjongRules:
 *   1. sichuan (四川血战到底 108张) · 2. xueliu (四川血流成河 108张) · 3. hongzhong (红中赖子 112张)
 *   4. guangdong (广东推倒胡 136张) · 5. riichi (日本立直麻将 136张) · 6. classic (国标大众 136张)
 * - Seamless Solo (1 Human + 3 AI Cats) and 2–4 Cat Visit Co-op (Host-authoritative, unicast private hands)
 * - 100% Stranger-Room Safe: every wire payload uses strictly short ASCII tokens (<=32 chars, <6 digits, zero free text)
 */
(function () {
  'use strict';

  var R = window.CatMahjongRules;
  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;
  if (!R) return;

  var STORE_KEY = 'cat_mahjong_state_v1';
  var CAT_COINS_INITIAL = 10000;
  var CAT_COINS_RELIEF_THRESHOLD = 1000;
  var CAT_COINS_RELIEF_AMOUNT = 1000;
  var TURN_SEC_DISCARD = 20;
  var TURN_SEC_CLAIM = 10;
  var TURN_SEC_DINGQUE = 15;
  var HOST_FALLBACK_GRACE_SEC = 3;
  var AUTOPLAY_ACTION_DELAY_MS = 700;
  var URGENT_THRESHOLD_SEC = 5;
  var WINDS = ['东', '南', '西', '北'];
  var SUIT_FULL = { w: '万', t: '条', b: '筒' };

  var EMOTES = [
    { id: 'peng', label: '碰! 喵~', text: '碰！这张我要喵~', react: 'wave' },
    { id: 'hurry', label: '快出牌喵', text: '快出牌喵，爪子等急啦~', react: 'curious' },
    { id: 'ting', label: '听牌啦~', text: '听牌啦！大家小心点炮喵~', react: 'cheer' },
    { id: 'nice', label: '好牌!', text: '哇，这手牌真漂亮喵！', react: 'happy' },
    { id: 'gg', label: '承让承让', text: '承让承让，再来一把喵~', react: 'purr' },
    { id: 'cry', label: '手气好难', text: '这牌太难打啦喵...', react: 'yawn' }
  ];
  var EMOTE_MAP = Object.create(null);
  for (var ei = 0; ei < EMOTES.length; ei++) EMOTE_MAP[EMOTES[ei].id] = EMOTES[ei];

  var AI_PROFILES = [
    { name: '大橘 AI', breed: 'orange' },
    { name: '奶牛 AI', breed: 'cow' },
    { name: '暹罗 AI', breed: 'siamese' },
    { name: '布偶 AI', breed: 'ragdoll' }
  ];

  // ========================================================================= DOM Helpers

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  // ========================================================================= Procedural WebAudio SFX

  var Sfx = (function () {
    var actx = null;
    var muted = false;

    function ensure() {
      if (muted) return null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!actx) actx = new AC();
        if (actx.state === 'suspended' && actx.resume) actx.resume();
        return actx;
      } catch (e) {
        return null;
      }
    }

    function playClack(pitchScale, vol) {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var scale = pitchScale || 1;
      var gainVal = vol || 0.24;

      // Short ivory click transient
      var len = Math.floor(ctx.sampleRate * 0.028);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.16));
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;

      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950 * scale, now);
      bp.Q.setValueAtTime(2.6, now);

      var ng = ctx.createGain();
      ng.gain.setValueAtTime(gainVal, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);

      // Resonant bamboo/ivory body ping
      var osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 * scale, now);
      osc.frequency.exponentialRampToValueAtTime(340 * scale, now + 0.045);

      var og = ctx.createGain();
      og.gain.setValueAtTime(gainVal * 0.55, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    function playDraw() {
      playClack(1.32, 0.11);
    }

    function playCall() {
      playClack(0.84, 0.3);
      window.setTimeout(function () { playClack(1.06, 0.24); }, 68);
    }

    function playTing() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var notes = [880, 1174.66];
      for (var i = 0; i < notes.length; i++) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.07);
        g.gain.setValueAtTime(0.001, now + i * 0.07);
        g.gain.linearRampToValueAtTime(0.14, now + i * 0.07 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.3);
      }
    }

    function playHu() {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        var t = now + i * 0.075;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      }
    }

    function playTick(secLeft) {
      var ctx = ensure();
      if (!ctx) return;
      var now = ctx.currentTime;
      var freq = secLeft <= 1 ? 1140 : secLeft === 2 ? 1040 : 940;
      var peak = secLeft <= 2 ? 0.11 : 0.085;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + 0.06);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    return {
      isMuted: function () { return muted; },
      setMuted: function (v) { muted = Boolean(v); },
      clack: function () { playClack(1, 0.24); },
      draw: playDraw,
      call: playCall,
      ting: playTing,
      hu: playHu,
      tick: playTick
    };
  })();

  // ========================================================================= Custom Vector Tile Artwork

  var TILE_SVG_CACHE = new Array(34);
  var CN_WAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var HONOR_CHAR = ['東', '南', '西', '北', '中', '發', '白'];

  function bambooStick(x, y, h, color) {
    var mid = y + h / 2;
    return (
      '<g>' +
      '<rect x="' + (x - 3.6) + '" y="' + y + '" width="7.2" height="' + h + '" rx="3.4" fill="' + color + '"/>' +
      '<rect x="' + (x - 4.3) + '" y="' + (mid - 1.3) + '" width="8.6" height="2.6" rx="1.2" fill="' + color + '"/>' +
      '<line x1="' + (x - 1.1) + '" y1="' + (y + 2.4) + '" x2="' + (x - 1.1) + '" y2="' + (y + h - 2.4) + '" stroke="#ffffff" stroke-opacity="0.38" stroke-width="1.3" stroke-linecap="round"/>' +
      '</g>'
    );
  }

  function dotCircle(cx, cy, r, color) {
    var inner = Math.max(2.1, r * 0.44);
    return (
      '<g>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.72) + '" fill="none" stroke="#fff9eb" stroke-width="' + Math.max(1.1, r * 0.17) + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + inner + '" fill="' + color + '" stroke="#fff9eb" stroke-width="0.9"/>' +
      '<circle cx="' + (cx - r * 0.2) + '" cy="' + (cy - r * 0.2) + '" r="' + Math.max(0.9, r * 0.14) + '" fill="#ffffff" opacity="0.75"/>' +
      '</g>'
    );
  }

  function buildTileSvg(id) {
    var GREEN = '#159462';
    var RED = '#D6304A';
    var NAVY = '#2353B5';
    var GOLD = '#E8921B';

    // 0..8: Wan (万)
    if (id < 9) {
      var numChar = CN_WAN[id + 1];
      return (
        '<svg viewBox="0 0 60 80" aria-hidden="true">' +
        '<text x="30" y="33" text-anchor="middle" font-size="27" font-weight="900" fill="#233352" font-family="STKaiti, KaiTi, serif">' + numChar + '</text>' +
        '<text x="30" y="68" text-anchor="middle" font-size="30" font-weight="900" fill="' + RED + '" font-family="STKaiti, KaiTi, serif">萬</text>' +
        '</svg>'
      );
    }

    // 9..17: Tiao (条 / Bamboo)
    if (id < 18) {
      var rank = id - 8;
      var body = '';
      if (rank === 1) {
        // Stylized cute KuroCat-sparrow perched on a bamboo twig (classic 1-Bamboo!)
        body =
          '<path d="M10 66 Q30 58 50 64" stroke="' + GREEN + '" stroke-width="3.8" stroke-linecap="round" fill="none"/>' +
          '<ellipse cx="30" cy="44" rx="14" ry="15" fill="' + GREEN + '"/>' +
          '<ellipse cx="30" cy="48" rx="9" ry="9" fill="#FFF7E4"/>' +
          '<circle cx="30" cy="24" r="10.5" fill="' + GREEN + '"/>' +
          '<path d="M22 18 L20 10 L27 15 Z" fill="' + GREEN + '"/>' +
          '<path d="M38 18 L40 10 L33 15 Z" fill="' + GREEN + '"/>' +
          '<circle cx="26.5" cy="23.5" r="2.3" fill="#FFE066"/>' +
          '<circle cx="33.5" cy="23.5" r="2.3" fill="#FFE066"/>' +
          '<circle cx="26.5" cy="23.5" r="1.1" fill="#1C2434"/>' +
          '<circle cx="33.5" cy="23.5" r="1.1" fill="#1C2434"/>' +
          '<path d="M28 27 L30 30 L32 27 Z" fill="' + RED + '"/>' +
          '<path d="M16 42 Q10 47 16 54" stroke="' + RED + '" stroke-width="3.5" stroke-linecap="round" fill="none"/>' +
          '<path d="M44 42 Q50 47 44 54" stroke="' + RED + '" stroke-width="3.5" stroke-linecap="round" fill="none"/>' +
          '<path d="M25 58 L23 64 M35 58 L37 64" stroke="' + GOLD + '" stroke-width="2.5" stroke-linecap="round"/>';
      } else if (rank === 2) {
        body = bambooStick(30, 12, 24, NAVY) + bambooStick(30, 44, 24, GREEN);
      } else if (rank === 3) {
        body = bambooStick(30, 11, 24, NAVY) + bambooStick(18, 44, 24, GREEN) + bambooStick(42, 44, 24, GREEN);
      } else if (rank === 4) {
        body =
          bambooStick(19, 12, 24, NAVY) + bambooStick(41, 12, 24, GREEN) +
          bambooStick(19, 44, 24, GREEN) + bambooStick(41, 44, 24, NAVY);
      } else if (rank === 5) {
        body =
          bambooStick(16, 12, 23, GREEN) + bambooStick(44, 12, 23, NAVY) +
          bambooStick(30, 29, 22, RED) +
          bambooStick(16, 45, 23, NAVY) + bambooStick(44, 45, 23, GREEN);
      } else if (rank === 6) {
        body =
          bambooStick(15, 12, 24, GREEN) + bambooStick(30, 12, 24, GREEN) + bambooStick(45, 12, 24, GREEN) +
          bambooStick(15, 44, 24, NAVY) + bambooStick(30, 44, 24, NAVY) + bambooStick(45, 44, 24, NAVY);
      } else if (rank === 7) {
        body =
          bambooStick(30, 7, 19, RED) +
          bambooStick(15, 30, 19, GREEN) + bambooStick(30, 30, 19, NAVY) + bambooStick(45, 30, 19, GREEN) +
          bambooStick(15, 53, 19, GREEN) + bambooStick(30, 53, 19, NAVY) + bambooStick(45, 53, 19, GREEN);
      } else if (rank === 8) {
        body =
          bambooStick(14, 10, 23, GREEN) + bambooStick(30, 10, 23, GREEN) + bambooStick(46, 10, 23, GREEN) +
          '<path d="M18 35 L30 46 L42 35" stroke="' + NAVY + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          bambooStick(14, 47, 23, GREEN) + bambooStick(30, 47, 23, GREEN) + bambooStick(46, 47, 23, GREEN);
      } else {
        body =
          bambooStick(15, 8, 19, RED) + bambooStick(30, 8, 19, NAVY) + bambooStick(45, 8, 19, GREEN) +
          bambooStick(15, 30.5, 19, RED) + bambooStick(30, 30.5, 19, NAVY) + bambooStick(45, 30.5, 19, GREEN) +
          bambooStick(15, 53, 19, RED) + bambooStick(30, 53, 19, NAVY) + bambooStick(45, 53, 19, GREEN);
      }
      return '<svg viewBox="0 0 60 80" aria-hidden="true">' + body + '</svg>';
    }

    // 18..26: Bing (筒 / Dots)
    if (id < 27) {
      var bRank = id - 17;
      var dots = '';
      if (bRank === 1) {
        dots =
          '<circle cx="30" cy="40" r="21" fill="' + GREEN + '"/>' +
          '<circle cx="30" cy="40" r="17.5" fill="none" stroke="#fff8e7" stroke-width="2.2" stroke-dasharray="4 3"/>' +
          '<circle cx="30" cy="40" r="13" fill="' + RED + '"/>' +
          '<circle cx="30" cy="40" r="8.2" fill="none" stroke="#fde68a" stroke-width="2"/>' +
          '<circle cx="30" cy="40" r="4" fill="#fde68a"/>';
      } else if (bRank === 2) {
        dots = dotCircle(30, 23, 11.5, GREEN) + dotCircle(30, 57, 11.5, NAVY);
      } else if (bRank === 3) {
        dots = dotCircle(18, 18, 9.5, NAVY) + dotCircle(30, 40, 9.5, RED) + dotCircle(42, 62, 9.5, GREEN);
      } else if (bRank === 4) {
        dots =
          dotCircle(18, 22, 9.6, NAVY) + dotCircle(42, 22, 9.6, GREEN) +
          dotCircle(18, 58, 9.6, GREEN) + dotCircle(42, 58, 9.6, NAVY);
      } else if (bRank === 5) {
        dots =
          dotCircle(17, 19, 8.6, NAVY) + dotCircle(43, 19, 8.6, GREEN) +
          dotCircle(30, 40, 8.8, RED) +
          dotCircle(17, 61, 8.6, GREEN) + dotCircle(43, 61, 8.6, NAVY);
      } else if (bRank === 6) {
        dots =
          dotCircle(19, 17, 8.4, GREEN) + dotCircle(41, 17, 8.4, GREEN) +
          dotCircle(19, 43, 8.4, RED) + dotCircle(41, 43, 8.4, RED) +
          dotCircle(19, 63, 8.4, RED) + dotCircle(41, 63, 8.4, RED);
      } else if (bRank === 7) {
        dots =
          dotCircle(15, 14, 7.2, GREEN) + dotCircle(30, 20, 7.2, GREEN) + dotCircle(45, 26, 7.2, GREEN) +
          dotCircle(19, 45, 8.2, RED) + dotCircle(41, 45, 8.2, RED) +
          dotCircle(19, 64, 8.2, RED) + dotCircle(41, 64, 8.2, RED);
      } else if (bRank === 8) {
        dots =
          dotCircle(19, 14, 7.4, NAVY) + dotCircle(41, 14, 7.4, NAVY) +
          dotCircle(19, 31.5, 7.4, NAVY) + dotCircle(41, 31.5, 7.4, NAVY) +
          dotCircle(19, 48.5, 7.4, NAVY) + dotCircle(41, 48.5, 7.4, NAVY) +
          dotCircle(19, 66, 7.4, NAVY) + dotCircle(41, 66, 7.4, NAVY);
      } else {
        dots =
          dotCircle(14, 16, 7.4, GREEN) + dotCircle(30, 16, 7.4, GREEN) + dotCircle(46, 16, 7.4, GREEN) +
          dotCircle(14, 40, 7.4, RED) + dotCircle(30, 40, 7.4, RED) + dotCircle(46, 40, 7.4, RED) +
          dotCircle(14, 64, 7.4, NAVY) + dotCircle(30, 64, 7.4, NAVY) + dotCircle(46, 64, 7.4, NAVY);
      }
      return '<svg viewBox="0 0 60 80" aria-hidden="true">' + dots + '</svg>';
    }

    // 27..33: Honors (东 南 西 北 中 发 白)
    var hIdx = id - 27;
    if (hIdx === 6) {
      // 白板: Classic ornate azure frame
      return (
        '<svg viewBox="0 0 60 80" aria-hidden="true">' +
        '<rect x="10" y="12" width="40" height="56" rx="5" fill="none" stroke="' + NAVY + '" stroke-width="3.6"/>' +
        '<rect x="15.5" y="17.5" width="29" height="45" rx="2.5" fill="none" stroke="#3b82f6" stroke-width="1.6" stroke-dasharray="5 3"/>' +
        '<circle cx="15.5" cy="17.5" r="2.2" fill="' + NAVY + '"/>' +
        '<circle cx="44.5" cy="17.5" r="2.2" fill="' + NAVY + '"/>' +
        '<circle cx="15.5" cy="62.5" r="2.2" fill="' + NAVY + '"/>' +
        '<circle cx="44.5" cy="62.5" r="2.2" fill="' + NAVY + '"/>' +
        '</svg>'
      );
    }
    var hColor = hIdx === 4 ? RED : hIdx === 5 ? GREEN : NAVY;
    return (
      '<svg viewBox="0 0 60 80" aria-hidden="true">' +
      '<text x="30" y="54" text-anchor="middle" font-size="38" font-weight="900" fill="' + hColor + '" font-family="STKaiti, KaiTi, serif">' +
      HONOR_CHAR[hIdx] +
      '</text>' +
      '</svg>'
    );
  }

  function getTileSvg(id) {
    if (id < 0 || id >= 34) return '';
    if (!TILE_SVG_CACHE[id]) {
      TILE_SVG_CACHE[id] = buildTileSvg(id);
    }
    return TILE_SVG_CACHE[id];
  }

  function createTileNode(id, variantClass) {
    var node = el('div', 'mj-tile ' + (variantClass || ''));
    node.innerHTML = getTileSvg(id);
    node.title = R.getTileLabel(id);
    return node;
  }

  // ========================================================================= Built-in Plump Kawaii Cat Portraits (Option C Pudding Style)

  function getCatPortraitSvg(breed, relSeat) {
    var b = String(breed || 'black').toLowerCase();
    var bgTop = '#E4F3FF';
    var bgBot = '#C5E4FF';
    if (relSeat === 1 || relSeat === 2) {
      bgTop = '#FFECEF';
      bgBot = '#FFD6DF';
    } else if (relSeat === 3) {
      bgTop = '#FFF2DA';
      bgBot = '#FFE0AD';
    }

    var fur = '#2B2F3A';
    var furDark = '#1D2029';
    var eye = '#DDF04A';
    var nose = '#F497B0';
    var mouthStroke = '#9EA6B2';
    var cheek = '#FF94AE';
    var cheekOp = '0.32';
    var extra =
      '<ellipse cx="32" cy="60" rx="20" ry="12" fill="#232730"/>' +
      '<path d="M16 55 Q32 62 48 55" stroke="#E04B5A" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="32" cy="59.6" rx="4.4" ry="2.5" fill="#D5DEE8" stroke="#64748B" stroke-width="0.7"/>' +
      '<path d="M36.3 59.6 L39 57.8 L39 61.4 Z" fill="#94A3B8"/>';

    if (b.indexOf('orange') >= 0 || b.indexOf('ginger') >= 0 || b.indexOf('tabby') >= 0) {
      fur = '#F8AC52';
      furDark = '#E2872D';
      eye = '#5D3A1A';
      nose = '#EC8886';
      mouthStroke = '#8C5328';
      cheek = '#FF867E';
      cheekOp = '0.42';
      extra =
        '<ellipse cx="32" cy="60" rx="21" ry="12" fill="#F29B3F"/>' +
        '<ellipse cx="32" cy="45.5" rx="14" ry="9" fill="#FFF4E0"/>' +
        '<path d="M24 14 Q25.5 21 26.5 23.5 M32 12 L32 23.5 M40 14 Q38.5 21 37.5 23.5" stroke="#C9691B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M10 34 L18 35.5 M10 40 L17 40 M54 34 L46 35.5 M54 40 L47 40" stroke="#C9691B" stroke-width="2.1" stroke-linecap="round"/>';
    } else if (b.indexOf('cow') >= 0 || b.indexOf('tuxedo') >= 0 || b.indexOf('milk') >= 0) {
      fur = '#FFFDF9';
      furDark = '#EAE5DF';
      eye = '#F2B93B';
      nose = '#F28AA4';
      mouthStroke = '#7A6E72';
      cheek = '#FF94AE';
      cheekOp = '0.42';
      extra =
        '<ellipse cx="32" cy="60" rx="21" ry="12" fill="#2A2D36"/>' +
        '<ellipse cx="32" cy="61" rx="10" ry="9" fill="#FFFDF9"/>' +
        '<path d="M8 35 Q10 13 31 13 L30.5 28 Q21 31 8 38 Z" fill="#2A2D36"/>' +
        '<path d="M56 35 Q54 13 33 13 L33.5 28 Q43 31 56 38 Z" fill="#2A2D36"/>';
    } else if (b.indexOf('siamese') >= 0) {
      fur = '#F7EAD8';
      furDark = '#E0C8AC';
      eye = '#4EA8F5';
      nose = '#4A3328';
      mouthStroke = '#6F5243';
      cheek = '#F29DA8';
      cheekOp = '0.28';
      extra =
        '<ellipse cx="32" cy="60" rx="21" ry="12" fill="#ECE0CE"/>' +
        '<ellipse cx="32" cy="38.5" rx="16.5" ry="12.5" fill="#6B4B3B" opacity="0.93"/>';
    } else if (b.indexOf('ragdoll') >= 0 || b.indexOf('white') >= 0) {
      fur = '#FFFDFB';
      furDark = '#E2EAF2';
      eye = '#5EA7F8';
      nose = '#F49BB1';
      mouthStroke = '#8892A2';
      cheek = '#FFA1B7';
      cheekOp = '0.38';
      extra =
        '<ellipse cx="32" cy="60" rx="21" ry="12" fill="#F1F5FA"/>' +
        '<path d="M10 28 Q20 15 30 22 Q19 28 10 34 Z" fill="#C7D2E0" opacity="0.72"/>' +
        '<path d="M54 28 Q44 15 34 22 Q45 28 54 34 Z" fill="#C7D2E0" opacity="0.72"/>';
    }

    var gid = 'cbg_' + (relSeat || 0) + '_' + b.replace(/[^a-z0-9]/g, '');
    return (
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + bgTop + '"/>' +
          '<stop offset="100%" stop-color="' + bgBot + '"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="64" height="64" fill="url(#' + gid + ')"/>' +
      /* Plump kawaii face filling the cat-ear bubble cleanly (outer SVG provides the cat ears!) */
      '<ellipse cx="32" cy="39" rx="24.5" ry="21.5" fill="' + furDark + '"/>' +
      '<ellipse cx="32" cy="37" rx="24" ry="20.5" fill="' + fur + '"/>' +
      extra +
      /* Rosy blushes */
      '<ellipse cx="15.5" cy="43" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="' + cheekOp + '"/>' +
      '<ellipse cx="48.5" cy="43" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="' + cheekOp + '"/>' +
      /* Glossy starry kawaii eyes */
      '<circle cx="21.8" cy="36" r="5.4" fill="' + eye + '"/>' +
      '<circle cx="42.2" cy="36" r="5.4" fill="' + eye + '"/>' +
      '<circle cx="22.0" cy="36" r="3.2" fill="#1A1D26"/>' +
      '<circle cx="42.0" cy="36" r="3.2" fill="#1A1D26"/>' +
      '<circle cx="20.0" cy="33.8" r="1.7" fill="#FFFFFF"/>' +
      '<circle cx="40.0" cy="33.8" r="1.7" fill="#FFFFFF"/>' +
      '<circle cx="23.8" cy="37.8" r="0.8" fill="#FFFFFF" opacity="0.85"/>' +
      '<circle cx="43.8" cy="37.8" r="0.8" fill="#FFFFFF" opacity="0.85"/>' +
      /* Cute nose & smiling :3 mouth */
      '<path d="M29.6 41.2 Q32 39.8 34.4 41.2 Q32 43.9 29.6 41.2 Z" fill="' + nose + '"/>' +
      '<path d="M27.2 44.4 Q29.6 47.4 32 44.2 Q34.4 47.4 36.8 44.4" stroke="' + mouthStroke + '" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }

  // ========================================================================= State

  var memoryStore = {};

  var S = {
    mode: 'classic', // 'sichuan' | 'xueliu' | 'hongzhong' | 'guangdong' | 'riichi' | 'classic'
    roundNo: 1,
    roomRoundSeq: 0,
    dealerSeat: 0,
    phase: 'idle', // 'idle' | 'dingque' | 'play' | 'claim' | 'bugang_claim' | 'end'
    turnSeat: 0,
    wall: [],
    wallCount: 0,
    doraIndicators: [], // Riichi Dora indicator tile IDs (1..4)
    riichiSticks: 0,    // Riichi 1000-pt pot sticks on table
    riichiSelecting: false, // True when local player is picking a discard to declare Riichi
    seats: [], // 4 seats: { idx, isHuman, uid, name, breed, avatar, score, hand, drawnTile, melds, discards, voidSuit, won, huCount, lockedHu, huTiles, riichi, ippatsu, winInfo, roundDelta }
    lastDiscard: null, // { seat, tile }
    pendingClaims: null, // { fromSeat, tile, isQiangGang, optionsBySeat, decisionsBySeat }
    afterGangDraw: false,
    firstTurnFlags: [true, true, true, true],
    dealerFirstDiscard: true,
    winners: [],
    chaDaJiao: null,
    riichiDrawSettle: null,
    selectedHandIdx: -1,
    tingPopoverOpen: false,
    emotePopoverOpen: false,
    chiPickerOpen: false,
    settlePeeking: false,
    nrReqCooldownUntil: 0,
    nrReqResetTimer: null,
    nrPulseTimer: null,

    // Online 2-4 cat room state
    room: null,
    online: false,
    userChoseSolo: false,
    isHost: true,
    mySeat: 0,
    isStandby: false,
    standbyReplaceSeat: -1,
    standbyMembers: [],
    matching: false,
    matchVibe: null,
    aiFallbackEnabled: true,
    recruitOpen: false,
    roomCode: '',
    aiStyle: 'smart', // 'smart' | 'casual'
    selfMeta: { name: '小黑猫', breed: 'black', avatarDataUrl: '' },
    playerId: '',
    catCoins: CAT_COINS_INITIAL,
    catCoinsSynced: false,
    reliefClaiming: false,
    lastWalletPid: '',
    stats: { wins: 0, games: 0, onlineWins: 0, curStreak: 0, bestStreak: 0, bestFan: 0, zimoWins: 0 },
    lbGlobal: false, // false = 🀄 麻将榜 | true = 🪙 全服总榜
    lbScope: 'all', // 'all' | 'online'
    lbMode: 'all', // 'all' | 'sichuan' | 'xueliu' | 'hongzhong' | 'guangdong' | 'riichi' | 'classic'
    lbReqSeq: 0,
    lbRoundSeq: 0,
    lbSubmittedRoundToken: '',
    lbLastSubmit: null,
    stateSeq: 0,
    handRoundNo: 0,
    handRoundSeq: 0,
    hostSessionToken: 'h' + Math.random().toString(36).slice(2, 8),
    knownHostToken: '',
    guestSyncedPub: false,
    guestPendingClaim: null, // { fromSeat, tile, isQiangGang, opts }
    bufferedCopt: null,
    guestSelfActions: null,
    turnBusy: false,
    guestActionInFlight: null,
    lastSentHands: [null, null, null, null],
    wireRetryQueue: [],
    wireRetryTimer: null,
    wireBackoffUntil: 0,
    wireSentTimestamps: [],
    lastWireErrToastAt: 0,

    // Turn Countdown Clock & AFK Auto-Play (托管)
    autoPlayMode: false,
    consecutiveTimeouts: 0,
    playTurnSeq: 0,
    claimSeq: 0,
    turnClockInterval: null,
    turnClockKey: '',
    turnClockKind: '',
    turnClockDurationSec: 0,
    turnClockDeadline: 0,
    turnClockIsLocal: false,
    turnClockSeat: -1,
    turnClockLastTickSec: -1,
    turnClockTimedOut: false,
    lastTimedOutKey: '',
    lastAutoActedKey: '',
    autoPlayTimer: null,
    hostFallbackTimer: null,
    hostFallbackKey: '',

    // Timers & Render Caches
    aiTimer: null,
    healTimer: null,
    guestHiTimer: null,
    guestHiAttempts: 0,
    _healingInvariant: false,
    _tingMapCache: { key: '', map: null },
    _tingWaitsCache: { key: '', waits: null },
    _lastHandRenderKey: '',
    _riverCache: [null, null, null, null],
    _oppRackCache: [null, null, null, null],
    _modeWidgetKey: '',
    flashTimer: null,
    toastTimer: null,
    bubbleTimers: [null, null, null, null]
  };

  function clearAiTimer() {
    if (S.aiTimer) {
      window.clearTimeout(S.aiTimer);
      S.aiTimer = null;
    }
  }

  function clearHealTimer() {
    if (S.healTimer) {
      window.clearTimeout(S.healTimer);
      S.healTimer = null;
    }
  }

  function clearGuestHiTimer() {
    if (S.guestHiTimer) {
      window.clearTimeout(S.guestHiTimer);
      S.guestHiTimer = null;
    }
    S.guestHiAttempts = 0;
  }

  function clearGuestActionInFlight() {
    if (S.guestActionInFlight && S.guestActionInFlight.timer) {
      window.clearTimeout(S.guestActionInFlight.timer);
    }
    S.guestActionInFlight = null;
  }

  function clearWireRetryQueue() {
    if (S.wireRetryTimer) {
      window.clearTimeout(S.wireRetryTimer);
      S.wireRetryTimer = null;
    }
    S.wireRetryQueue = [];
    S.wireBackoffUntil = 0;
    S.wireSentTimestamps = [];
  }

  function invalidateRenderCaches() {
    S._tingMapCache = { key: '', map: null };
    S._tingWaitsCache = { key: '', waits: null };
    S._lastHandRenderKey = '';
    S._riverCache = [null, null, null, null];
    S._oppRackCache = [null, null, null, null];
    S._modeWidgetKey = '';
  }

  function resetLocalSessionBeforeOnlineJoin() {
    clearAiTimer();
    clearHealTimer();
    clearGuestHiTimer();
    clearGuestActionInFlight();
    clearWireRetryQueue();
    resetTurnClockAndAutoPlay();
    S.turnBusy = false;
    S.pendingClaims = null;
    S.guestPendingClaim = null;
    S.bufferedCopt = null;
    S.riichiSelecting = false;
    S.chiPickerOpen = false;
    S.selectedHandIdx = -1;
    S.tingPopoverOpen = false;
    S.emotePopoverOpen = false;
    S.handRoundNo = 0;
    S.handRoundSeq = 0;
    S.guestSyncedPub = false;
    S.knownHostToken = '';
    S.stateSeq = 0;
    S.lastSentHands = [null, null, null, null];
    invalidateRenderCaches();
  }

  function expectedTurnHandLen(st) {
    var mLen = st && Array.isArray(st.melds) ? st.melds.length : 0;
    return (4 - mLen) * 3 + 2;
  }

  function canExecuteActiveTurnAction(seatIdx) {
    if (S.online && !S.isHost) return false;
    if (S.phase !== 'play' || S.turnBusy || S.turnSeat !== seatIdx) return false;
    if (S.seats.length !== 4 || seatIdx < 0 || seatIdx >= 4) return false;
    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st)) return false;
    return st.hand.length === expectedTurnHandLen(st);
  }

  function buildSelfTurnCtx(seatIdx) {
    var st = S.seats[seatIdx];
    var meldsLen = st && Array.isArray(st.melds) ? st.melds.length : 0;
    var firstTurn = S.isHost
      ? Boolean(S.firstTurnFlags[seatIdx])
      : Boolean(st && st.discards.length === 0 && meldsLen === 0);
    var isTianhu = Boolean(st && seatIdx === S.dealerSeat && firstTurn && meldsLen === 0);
    var isDihu = Boolean(
      st && seatIdx !== S.dealerSeat && firstTurn && meldsLen === 0 &&
      S.seats[S.dealerSeat] && S.seats[S.dealerSeat].discards.length <= 1
    );
    return buildModeCtx(seatIdx, {
      isGangShangHua: S.afterGangDraw,
      isTianhu: isTianhu,
      isDihu: isDihu
    });
  }

  function healHostPlayInvariant() {
    if (!S.isHost || S._healingInvariant || S.seats.length !== 4) return;
    if (S.phase === 'idle' || S.phase === 'end' || S.phase === 'dingque') return;

    S._healingInvariant = true;
    try {
      if (S.mode === 'sichuan' && (S.winners.length >= 3 || getActiveSeats().length <= 1)) {
        concludeRound(S.winners.length > 0 ? S.winners[0].seat : (S.dealerSeat + 1) % 4);
        return;
      }

      // Orphaned transition with no pending timer -> advance turn safely
      if (S.phase === 'transition') {
        if (!S.aiTimer) {
          S.turnBusy = false;
          beginTurnDraw(nextActiveSeat(S.turnSeat), false);
        }
        return;
      }

      // Stuck claim/bugang_claim with null pendingClaims -> recover out of claim safely
      if ((S.phase === 'claim' || S.phase === 'bugang_claim') && !S.pendingClaims) {
        S.turnBusy = false;
        var fromSeat = S.lastDiscard && typeof S.lastDiscard.seat === 'number' ? S.lastDiscard.seat : S.turnSeat;
        beginTurnDraw(nextActiveSeat(fromSeat), false);
        return;
      }

      if (S.phase !== 'play' || S.turnBusy) return;

      var seatIdx = S.turnSeat;
      var st = S.seats[seatIdx];
      if (!st || seatLeftTable(st)) {
        if (getActiveSeats().length === 0) {
          finishWallExhaustion();
        } else {
          beginTurnDraw(nextActiveSeat(seatIdx), false);
        }
        return;
      }

      var exp = expectedTurnHandLen(st);
      if (st.hand.length !== exp) {
        if (st.hand.length < exp) {
          var needed = exp - st.hand.length;
          if (S.wall.length === 0) {
            finishWallExhaustion();
            return;
          }
          // Top up any extra missing tiles beyond 1, then run beginTurnDraw cleanly
          while (needed > 1 && S.wall.length > 1) {
            st.hand.push(S.wall.pop());
            needed--;
          }
          st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
          st.handCount = st.hand.length;
          S.wallCount = S.wall.length;
          beginTurnDraw(seatIdx, false);
          return;
        }
        // st.hand.length > exp -> trim surplus tile safely
        while (st.hand.length > exp) {
          st.hand.pop();
        }
        st.handCount = st.hand.length;
        S.lastSentHands[seatIdx] = null;
        hostSyncPrivateHands(seatIdx);
        hostSyncPublicState();
        renderAll();
      }

      // If an AI seat somehow lost its scheduled timer in play phase, re-trigger AI turn
      if (!st.isHuman && !S.aiTimer && st.hand.length === expectedTurnHandLen(st)) {
        var selfOpts = R.getSelfTurnActions(st.hand, st.melds, buildSelfTurnCtx(seatIdx));
        S.aiTimer = window.setTimeout(function () {
          runAiSelfTurn(seatIdx, selfOpts);
        }, getAiDelay());
      }
    } finally {
      S._healingInvariant = false;
    }
  }

  function scheduleHostInvariantCheck() {
    if (!S.isHost || S.seats.length !== 4) {
      clearHealTimer();
      return;
    }
    if (S.phase === 'idle' || S.phase === 'end' || S.phase === 'dingque') {
      clearHealTimer();
      return;
    }
    var needsCheck = false;
    if (S.phase === 'transition' && !S.aiTimer) {
      needsCheck = true;
    } else if ((S.phase === 'claim' || S.phase === 'bugang_claim') && !S.pendingClaims) {
      needsCheck = true;
    } else if (S.phase === 'play' && !S.turnBusy) {
      var st = S.seats[S.turnSeat];
      if (!st || seatLeftTable(st) || st.hand.length !== expectedTurnHandLen(st)) {
        needsCheck = true;
      } else if (!st.isHuman && !S.aiTimer) {
        needsCheck = true;
      }
    }
    if (!needsCheck) {
      clearHealTimer();
      return;
    }
    if (S.healTimer) return;
    S.healTimer = window.setTimeout(function () {
      S.healTimer = null;
      healHostPlayInvariant();
    }, 120);
  }

  // ========================================================================= Turn Countdown Clock, Timeout Auto-Play & AFK 托管

  function clearAutoPlayTimer() {
    if (S.autoPlayTimer) {
      window.clearTimeout(S.autoPlayTimer);
      S.autoPlayTimer = null;
    }
  }

  function clearHostFallbackTimer() {
    if (S.hostFallbackTimer) {
      window.clearTimeout(S.hostFallbackTimer);
      S.hostFallbackTimer = null;
    }
    S.hostFallbackKey = '';
  }

  function stopTurnClock() {
    if (S.turnClockInterval) {
      window.clearInterval(S.turnClockInterval);
      S.turnClockInterval = null;
    }
    clearAutoPlayTimer();
    S.turnClockKey = '';
    S.turnClockKind = '';
    S.turnClockDurationSec = 0;
    S.turnClockDeadline = 0;
    S.turnClockIsLocal = false;
    S.turnClockSeat = -1;
    S.turnClockLastTickSec = -1;
    S.turnClockTimedOut = false;
    renderTurnClockUi();
  }

  function resetTurnClockAndAutoPlay() {
    stopTurnClock();
    clearHostFallbackTimer();
    S.autoPlayMode = false;
    S.consecutiveTimeouts = 0;
    S.lastTimedOutKey = '';
    S.lastAutoActedKey = '';
    var banner = $('mj-autoplay-banner');
    if (banner) banner.classList.add('hidden');
  }

  function pickAutoDiscardTile(seatIdx) {
    var st = S.seats[seatIdx];
    if (!st || !st.hand || st.hand.length === 0) return -1;
    var isHandLocked = (S.mode === 'xueliu' && st.lockedHu) || (S.mode === 'riichi' && st.riichi);
    if (isHandLocked && st.drawnTile !== null && st.hand.lastIndexOf(st.drawnTile) >= 0) {
      return st.drawnTile;
    }
    // Sichuan family (血战 / 血流): prefer discarding a 缺门 tile first!
    if (R.isSichuanFamily(S.mode) && st.voidSuit) {
      if (st.drawnTile !== null && R.isVoidTile(st.drawnTile, S.mode, st.voidSuit) && st.hand.lastIndexOf(st.drawnTile) >= 0) {
        return st.drawnTile;
      }
      for (var vi = st.hand.length - 1; vi >= 0; vi--) {
        if (R.isVoidTile(st.hand[vi], S.mode, st.voidSuit)) {
          return st.hand[vi];
        }
      }
    }
    // Prefer newly drawn tile (avoid throwing away 红中 wildcard in hongzhong mode if non-wildcards exist)
    if (st.drawnTile !== null && st.hand.lastIndexOf(st.drawnTile) >= 0) {
      if (!(S.mode === 'hongzhong' && st.drawnTile === 31)) {
        return st.drawnTile;
      }
    }
    if (S.mode === 'hongzhong') {
      for (var hi = st.hand.length - 1; hi >= 0; hi--) {
        if (st.hand[hi] !== 31) return st.hand[hi];
      }
    }
    return st.hand[st.hand.length - 1];
  }

  function getPlayTurnSignature(seatIdx) {
    var st = S.seats[seatIdx] || { melds: [], discards: [] };
    var wallLeft = S.isHost ? S.wall.length : S.wallCount;
    return S.roundNo + ':' + S.roomRoundSeq + ':' + (S.isHost ? S.playTurnSeq : 0) + ':' +
      seatIdx + ':' + wallLeft + ':' + st.melds.length + ':' + st.discards.length;
  }

  function getDesiredClockSpec() {
    if (S.phase === 'idle' || S.phase === 'end' || S.phase === 'transition' || S.seats.length !== 4) return null;

    if (S.phase === 'dingque') {
      var dqMySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
      if (R.isSichuanFamily(S.mode) && dqMySt && !dqMySt.voidSuit) {
        return {
          key: 'dq:' + S.roundNo + ':' + S.roomRoundSeq + ':' + S.mySeat,
          kind: 'dingque',
          durationSec: TURN_SEC_DINGQUE,
          isLocal: true,
          seatIdx: S.mySeat
        };
      }
      if (S.online) {
        for (var ds = 0; ds < 4; ds++) {
          if (ds !== S.mySeat && S.seats[ds] && S.seats[ds].isHuman && !S.seats[ds].voidSuit) {
            return {
              key: 'rdq:' + S.roundNo + ':' + S.roomRoundSeq,
              kind: 'remote_dingque',
              durationSec: TURN_SEC_DINGQUE,
              isLocal: false,
              seatIdx: ds
            };
          }
        }
      }
      return null;
    }

    if (S.phase === 'claim' || S.phase === 'bugang_claim') {
      var myClaim = getActiveClaimForMe();
      if (myClaim) {
        return {
          key: 'cl:' + S.roundNo + ':' + S.roomRoundSeq + ':' + S.claimSeq + ':' + myClaim.fromSeat + ':' + myClaim.tile,
          kind: 'claim',
          durationSec: TURN_SEC_CLAIM,
          isLocal: true,
          seatIdx: S.mySeat
        };
      }
      if (S.online) {
        if (S.isHost && S.pendingClaims) {
          for (var cs = 0; cs < 4; cs++) {
            if (cs !== S.mySeat && S.seats[cs] && S.seats[cs].isHuman &&
                S.pendingClaims.optionsBySeat[cs] && !S.pendingClaims.decisionsBySeat[cs]) {
              return {
                key: 'rcl:' + S.roundNo + ':' + S.roomRoundSeq + ':' + S.claimSeq,
                kind: 'remote_claim',
                durationSec: TURN_SEC_CLAIM,
                isLocal: false,
                seatIdx: cs
              };
            }
          }
        } else if (!S.isHost) {
          var lastSig = S.lastDiscard
            ? (S.lastDiscard.seat + ':' + S.lastDiscard.tile + ':' + (S.seats[S.lastDiscard.seat] ? S.seats[S.lastDiscard.seat].discards.length : 0))
            : String(S.stateSeq);
          return {
            key: 'rcl:' + S.roundNo + ':' + S.roomRoundSeq + ':' + lastSig,
            kind: 'remote_claim',
            durationSec: TURN_SEC_CLAIM,
            isLocal: false,
            seatIdx: -1
          };
        }
      }
      return null;
    }

    if (S.phase === 'play') {
      if (S.turnBusy) return null;
      var turnSt = S.seats[S.turnSeat];
      if (!turnSt || seatLeftTable(turnSt) || !turnSt.isHuman) return null;

      if (!S.isStandby && S.mySeat >= 0 && S.turnSeat === S.mySeat) {
        var expectedLen = expectedTurnHandLen(turnSt);
        if (turnSt.hand.length !== expectedLen) return null;
        // Skip countdown when Riichi auto-tsumogiri will immediately discard in 560ms
        if (S.mode === 'riichi' && turnSt.riichi) {
          var rOpts = R.getSelfTurnActions(turnSt.hand, turnSt.melds, buildSelfTurnCtx(S.mySeat));
          if (!rOpts.zimo && rOpts.angang.length === 0) return null;
        }
        return {
          key: 'pl:' + getPlayTurnSignature(S.mySeat),
          kind: 'play',
          durationSec: TURN_SEC_DISCARD,
          isLocal: true,
          seatIdx: S.mySeat
        };
      }

      if (S.online && S.turnSeat !== S.mySeat && turnSt.isHuman) {
        if (S.isHost && S.mode === 'riichi' && turnSt.riichi && turnSt.hand.length === expectedTurnHandLen(turnSt)) {
          var rrOpts = R.getSelfTurnActions(turnSt.hand, turnSt.melds, buildSelfTurnCtx(S.turnSeat));
          if (!rrOpts.zimo && rrOpts.angang.length === 0) return null;
        }
        return {
          key: 'rpl:' + getPlayTurnSignature(S.turnSeat),
          kind: 'remote_play',
          durationSec: TURN_SEC_DISCARD,
          isLocal: false,
          seatIdx: S.turnSeat
        };
      }
    }

    return null;
  }

  function getClockRemainingSec() {
    if (!S.turnClockKey || !S.turnClockDeadline) return 0;
    var msLeft = S.turnClockDeadline - Date.now();
    if (msLeft <= 0) return 0;
    return Math.min(S.turnClockDurationSec, Math.ceil(msLeft / 1000));
  }

  function renderTurnClockUi() {
    var clockEl = $('mj-turn-clock');
    var secEl = $('mj-turn-clock-sec');
    var dqClockEl = $('dingque-clock');
    var dqSecEl = $('dingque-clock-sec');
    var compassEl = $('table-compass');

    if (!S.turnClockKey) {
      if (clockEl) {
        clockEl.classList.add('hidden');
        clockEl.classList.remove('is-urgent', 'is-claim', 'is-remote');
      }
      if (dqClockEl) {
        dqClockEl.classList.add('hidden');
        dqClockEl.classList.remove('is-urgent');
      }
      if (compassEl) compassEl.classList.remove('is-urgent-turn');
      return;
    }

    var rem = getClockRemainingSec();
    var text = rem + 's';
    var isUrgent = S.turnClockIsLocal && rem <= URGENT_THRESHOLD_SEC;
    var isClaim = S.turnClockKind === 'claim';
    var isRemote = !S.turnClockIsLocal;

    if (clockEl) {
      clockEl.classList.remove('hidden');
      clockEl.classList.toggle('is-urgent', isUrgent);
      clockEl.classList.toggle('is-claim', isClaim && !isUrgent);
      clockEl.classList.toggle('is-remote', isRemote);
      clockEl.title = isRemote
        ? '等待牌友操作倒计时'
        : (isClaim ? '吃/碰/杠/胡响应倒计时（超时自动过）'
          : S.turnClockKind === 'dingque' ? '定缺倒计时（超时自动选最浅花色）'
          : '出牌倒计时（超时自动打出）');
    }
    if (secEl) secEl.textContent = text;

    if (dqClockEl) {
      var showDqClock = S.turnClockKind === 'dingque';
      dqClockEl.classList.toggle('hidden', !showDqClock);
      dqClockEl.classList.toggle('is-urgent', showDqClock && isUrgent);
      if (dqSecEl && showDqClock) dqSecEl.textContent = text;
    }

    if (compassEl) {
      compassEl.classList.toggle('is-urgent-turn', isUrgent);
    }
  }

  function scheduleAutoPlayAction(expectedKey) {
    clearAutoPlayTimer();
    if (!S.autoPlayMode || !expectedKey || expectedKey === S.lastAutoActedKey) return;
    S.autoPlayTimer = window.setTimeout(function () {
      S.autoPlayTimer = null;
      if (!S.autoPlayMode || S.turnBusy) return;
      if (S.online && !S.isHost && S.guestActionInFlight) return;
      var spec = getDesiredClockSpec();
      if (!spec || !spec.isLocal || spec.key !== expectedKey) return;
      var mySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
      if (!mySt) return;

      S.lastAutoActedKey = expectedKey;
      stopTurnClock();

      if (spec.kind === 'dingque') {
        var suit = R.chooseAiDingque(mySt.hand);
        dispatchMyAction({ a: 'dq', t: suit }, { isAuto: true });
        return;
      }

      if (spec.kind === 'claim') {
        var claim = getActiveClaimForMe();
        if (!claim) return;
        if (claim.opts.hu) {
          dispatchMyAction({ a: 'hu' }, { isAuto: true });
        } else {
          dispatchMyAction({ a: 'pass' }, { isAuto: true });
        }
        return;
      }

      if (spec.kind === 'play') {
        if (mySt.hand.length !== expectedTurnHandLen(mySt)) return;
        var selfOpts = R.getSelfTurnActions(mySt.hand, mySt.melds, buildSelfTurnCtx(S.mySeat));
        if (selfOpts.zimo) {
          dispatchMyAction({ a: 'zimo' }, { isAuto: true });
          return;
        }
        S.riichiSelecting = false;
        var disId = pickAutoDiscardTile(S.mySeat);
        if (disId >= 0) {
          dispatchMyAction({ a: 'dis', t: R.idToCode(disId) }, { isAuto: true });
        }
      }
    }, AUTOPLAY_ACTION_DELAY_MS);
  }

  function handleLocalTimeout() {
    if (S.turnClockTimedOut || S.turnBusy) return;
    if (S.online && !S.isHost && S.guestActionInFlight) return;
    S.turnClockTimedOut = true;
    var spec = getDesiredClockSpec();
    stopTurnClock();
    if (!spec || !spec.isLocal) return;

    var mySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
    if (!mySt) return;

    S.lastTimedOutKey = spec.key;
    S.consecutiveTimeouts = (S.consecutiveTimeouts || 0) + 1;
    var enteredAuto = false;
    if (S.consecutiveTimeouts >= 2 && !S.autoPlayMode) {
      S.autoPlayMode = true;
      enteredAuto = true;
    }

    if (spec.kind === 'dingque') {
      var autoSuit = R.chooseAiDingque(mySt.hand);
      showToast(
        enteredAuto
          ? '🤖 连续超时 2 次，已自动定缺 ' + SUIT_FULL[autoSuit] + ' 并开启托管代打'
          : '⏰ 定缺超时，已自动选择缺 ' + SUIT_FULL[autoSuit],
        2400
      );
      dispatchMyAction({ a: 'dq', t: autoSuit }, { isAuto: true });
      return;
    }

    if (spec.kind === 'claim') {
      showToast(
        enteredAuto
          ? '🤖 连续超时 2 次，已自动过牌并开启托管代打'
          : '⏰ 响应超时，已自动过牌',
        2200
      );
      dispatchMyAction({ a: 'pass' }, { isAuto: true });
      return;
    }

    if (spec.kind === 'play') {
      if (mySt.hand.length !== expectedTurnHandLen(mySt)) return;
      S.riichiSelecting = false;
      var tileId = pickAutoDiscardTile(S.mySeat);
      if (tileId >= 0) {
        showToast(
          enteredAuto
            ? '🤖 连续超时 2 次，已自动出牌并开启托管代打'
            : '⏰ 出牌超时，已自动打出 ' + R.getTileShort(tileId),
          2200
        );
        dispatchMyAction({ a: 'dis', t: R.idToCode(tileId) }, { isAuto: true });
      }
    }
  }

  function onTurnClockTick() {
    if (!S.turnClockKey) {
      stopTurnClock();
      return;
    }
    var rem = getClockRemainingSec();
    renderTurnClockUi();

    if (S.turnClockIsLocal && !S.autoPlayMode && rem > 0 && rem <= URGENT_THRESHOLD_SEC && rem !== S.turnClockLastTickSec) {
      S.turnClockLastTickSec = rem;
      Sfx.tick(rem);
    }

    if (S.turnClockIsLocal && !S.turnBusy && !(S.online && !S.isHost && S.guestActionInFlight) && Date.now() >= S.turnClockDeadline) {
      handleLocalTimeout();
    }
  }

  function syncHostFallbackTimer() {
    if (!S.online || !S.isHost || S.seats.length !== 4 ||
        S.phase === 'idle' || S.phase === 'end' || S.phase === 'transition' || S.turnBusy) {
      clearHostFallbackTimer();
      return;
    }

    var fbKey = '';
    var fbDelayMs = 0;
    var fbKind = '';
    var fbSeat = -1;

    if (S.phase === 'dingque') {
      var waitingRemoteDq = false;
      for (var ds = 0; ds < 4; ds++) {
        if (ds !== S.mySeat && S.seats[ds].isHuman && !S.seats[ds].voidSuit) {
          waitingRemoteDq = true;
          break;
        }
      }
      if (waitingRemoteDq) {
        fbKey = 'hfb:dq:' + S.roundNo + ':' + S.roomRoundSeq;
        fbDelayMs = (TURN_SEC_DINGQUE + HOST_FALLBACK_GRACE_SEC) * 1000;
        fbKind = 'dingque';
      }
    } else if ((S.phase === 'claim' || S.phase === 'bugang_claim') && S.pendingClaims) {
      var waitingRemoteCl = false;
      for (var cs = 0; cs < 4; cs++) {
        if (cs !== S.mySeat && S.seats[cs].isHuman &&
            S.pendingClaims.optionsBySeat[cs] && !S.pendingClaims.decisionsBySeat[cs]) {
          waitingRemoteCl = true;
          break;
        }
      }
      if (waitingRemoteCl) {
        fbKey = 'hfb:cl:' + S.roundNo + ':' + S.roomRoundSeq + ':' + S.claimSeq;
        fbDelayMs = (TURN_SEC_CLAIM + HOST_FALLBACK_GRACE_SEC) * 1000;
        fbKind = 'claim';
      }
    } else if (S.phase === 'play') {
      var ts = S.turnSeat;
      var tSt = S.seats[ts];
      if (ts !== S.mySeat && tSt && tSt.isHuman && !seatLeftTable(tSt)) {
        var expLen = expectedTurnHandLen(tSt);
        if (tSt.hand.length === expLen) {
          fbKey = 'hfb:pl:' + getPlayTurnSignature(ts);
          fbDelayMs = (TURN_SEC_DISCARD + HOST_FALLBACK_GRACE_SEC) * 1000;
          fbKind = 'play';
          fbSeat = ts;
        }
      }
    }

    if (!fbKey) {
      clearHostFallbackTimer();
      return;
    }
    if (fbKey === S.hostFallbackKey && S.hostFallbackTimer) {
      return;
    }

    clearHostFallbackTimer();
    S.hostFallbackKey = fbKey;
    S.hostFallbackTimer = window.setTimeout(function () {
      if (S.hostFallbackKey !== fbKey || !S.online || !S.isHost) return;
      S.hostFallbackTimer = null;
      S.hostFallbackKey = '';

      if (fbKind === 'dingque' && S.phase === 'dingque') {
        var dqSeats = [];
        for (var i = 0; i < 4; i++) {
          if (i !== S.mySeat && S.seats[i].isHuman && !S.seats[i].voidSuit) dqSeats.push(i);
        }
        if (dqSeats.length > 0) {
          showToast('⏰ 牌友定缺超时，房主已自动代选最浅花色', 2200);
          for (var j = 0; j < dqSeats.length; j++) {
            if (S.phase !== 'dingque') break;
            var sIdx = dqSeats[j];
            applyDingque(sIdx, R.chooseAiDingque(S.seats[sIdx].hand));
          }
        }
        return;
      }

      if (fbKind === 'claim' && (S.phase === 'claim' || S.phase === 'bugang_claim') && S.pendingClaims) {
        var clSeats = [];
        for (var k = 0; k < 4; k++) {
          if (k !== S.mySeat && S.seats[k].isHuman &&
              S.pendingClaims.optionsBySeat[k] && !S.pendingClaims.decisionsBySeat[k]) {
            clSeats.push(k);
          }
        }
        if (clSeats.length > 0) {
          showToast('⏰ 牌友响应超时，已自动过牌继续对局', 2200);
          for (var m = 0; m < clSeats.length; m++) {
            if (!S.pendingClaims) break;
            submitClaimDecision(clSeats[m], { action: 'pass' });
          }
        }
        return;
      }

      if (fbKind === 'play' && canExecuteActiveTurnAction(fbSeat)) {
        var stalledSt = S.seats[fbSeat];
        if (!stalledSt || !stalledSt.isHuman || seatLeftTable(stalledSt)) return;
        var tileId = pickAutoDiscardTile(fbSeat);
        if (tileId >= 0) {
          showSeatBubble(fbSeat, '⏰ 超时自动出牌', 1800);
          showToast('⏰ ' + stalledSt.name + ' 出牌超时，已自动代打 ' + R.getTileShort(tileId), 2200);
          executeDiscard(fbSeat, tileId);
        }
      }
    }, fbDelayMs);
  }

  function syncTurnClock() {
    syncHostFallbackTimer();
    scheduleHostInvariantCheck();
    var spec = getDesiredClockSpec();
    if (!spec) {
      if (S.turnClockKey) stopTurnClock();
      else renderTurnClockUi();
      return;
    }

    if (spec.isLocal && spec.key === S.lastTimedOutKey) {
      if (S.turnClockKey) stopTurnClock();
      return;
    }

    if (spec.key !== S.turnClockKey) {
      if (S.turnClockInterval) {
        window.clearInterval(S.turnClockInterval);
        S.turnClockInterval = null;
      }
      clearAutoPlayTimer();
      S.lastTimedOutKey = '';
      S.turnClockKey = spec.key;
      S.turnClockKind = spec.kind;
      S.turnClockDurationSec = spec.durationSec;
      S.turnClockDeadline = Date.now() + spec.durationSec * 1000;
      S.turnClockIsLocal = spec.isLocal;
      S.turnClockSeat = spec.seatIdx;
      S.turnClockLastTickSec = -1;
      S.turnClockTimedOut = false;
      S.turnClockInterval = window.setInterval(onTurnClockTick, 200);
      renderTurnClockUi();
      if (spec.isLocal && S.autoPlayMode) {
        scheduleAutoPlayAction(spec.key);
      }
      return;
    }

    renderTurnClockUi();
    if (spec.isLocal && S.autoPlayMode && !S.autoPlayTimer) {
      scheduleAutoPlayAction(spec.key);
    }
  }

  function setAutoPlayMode(enabled, reason) {
    var next = Boolean(enabled);
    if (next) {
      var mySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
      if (!mySt || seatLeftTable(mySt) || S.phase === 'idle' || S.phase === 'end') return;
      S.autoPlayMode = true;
      S.lastAutoActedKey = '';
      if (reason === 'button') {
        showToast('🤖 已开启托管代打，点「取消托管」或任意手牌随时切回手打', 2300);
      }
    } else {
      clearAutoPlayTimer();
      S.autoPlayMode = false;
      S.consecutiveTimeouts = 0;
      S.lastAutoActedKey = '';
      if (reason === 'button') {
        showToast('🐾 已取消托管，恢复手动操作', 1900);
      } else if (reason === 'manual') {
        showToast('🐾 已退出托管，恢复手动出牌', 1900);
      }
    }
    renderSelfHandAndControls();
    syncTurnClock();
  }

  function onManualPlayerAction() {
    S.consecutiveTimeouts = 0;
    if (S.autoPlayMode) {
      clearAutoPlayTimer();
      S.autoPlayMode = false;
      S.lastAutoActedKey = '';
      showToast('🐾 已退出托管，恢复手动操作', 1800);
    }
  }

  // ========================================================================= Persistence (KuroSkill.storage with fallback)

  function loadStorage() {
    if (SDK && SDK.storage && typeof SDK.storage.get === 'function') {
      return Promise.resolve(SDK.storage.get(STORE_KEY))
        .then(function (val) { return val || null; })
        .catch(function () { return memoryStore[STORE_KEY] || null; });
    }
    return Promise.resolve(memoryStore[STORE_KEY] || null);
  }

  function generateMahjongPlayerId() {
    var hex = '';
    try {
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        var bytes = new Uint8Array(8);
        window.crypto.getRandomValues(bytes);
        for (var i = 0; i < bytes.length; i++) {
          hex += ('0' + bytes[i].toString(16)).slice(-2);
        }
      }
    } catch (e) {
      hex = '';
    }
    while (hex.length < 16) {
      hex += Math.floor(Math.random() * 16).toString(16);
    }
    return 'mj_' + hex.slice(0, 16);
  }

  function isValidPlayerId(id) {
    return typeof id === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(id);
  }

  function getPlayerId() {
    var roomUid = S.room && S.room.self && S.room.self.uid;
    if (isValidPlayerId(roomUid)) return roomUid;
    if (!isValidPlayerId(S.playerId)) {
      S.playerId = generateMahjongPlayerId();
      saveStorage();
    }
    return S.playerId;
  }

  function getLeaderboardSdk() {
    var K = SDK || (typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null);
    return K && K.leaderboard ? K.leaderboard : null;
  }

  function saveStorage() {
    if (!isValidPlayerId(S.playerId)) {
      S.playerId = generateMahjongPlayerId();
    }
    var safeCoins = typeof S.catCoins === 'number' && isFinite(S.catCoins)
      ? Math.max(0, Math.round(S.catCoins))
      : CAT_COINS_INITIAL;
    S.catCoins = safeCoins;
    var payload = {
      mode: S.mode,
      muted: Sfx.isMuted(),
      aiStyle: S.aiStyle,
      aiFallback: Boolean(S.aiFallbackEnabled),
      playerId: S.playerId,
      catCoins: safeCoins,
      stats: {
        playerId: S.playerId,
        wins: S.stats.wins || 0,
        games: S.stats.games || 0,
        onlineWins: S.stats.onlineWins || 0,
        curStreak: S.stats.curStreak || 0,
        bestStreak: S.stats.bestStreak || 0,
        bestFan: S.stats.bestFan || 0,
        zimoWins: S.stats.zimoWins || 0
      }
    };
    memoryStore[STORE_KEY] = payload;
    if (SDK && SDK.storage && typeof SDK.storage.set === 'function') {
      Promise.resolve(SDK.storage.set(STORE_KEY, payload)).catch(function () {});
    }
  }

  // ========================================================================= Unified Cat Coins Wallet & Relief (< 1,000)

  function formatCoins(val) {
    var num = Math.max(0, Math.round(Number(val) || 0));
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatSignedCoins(delta) {
    var num = Math.round(Number(delta) || 0);
    var absStr = String(Math.abs(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return num > 0 ? ('+' + absStr) : num < 0 ? ('-' + absStr) : '+0';
  }

  function extractCoinsNumber(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var candidates = [
      obj.coins,
      obj.balance,
      obj.new_coins,
      obj.cat_coins,
      obj.wallet && obj.wallet.coins,
      obj.wallet && obj.wallet.balance,
      obj.me && obj.me.coins,
      obj.me && obj.me.balance
    ];
    for (var i = 0; i < candidates.length; i++) {
      var v = candidates[i];
      if (typeof v === 'number' && isFinite(v) && v >= 0) {
        return Math.round(v);
      }
    }
    return null;
  }

  function extractDeltaCoinsNumber(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var candidates = [
      obj.delta_coins,
      obj.coins_delta,
      obj.coin_delta,
      obj.deltaCoins,
      obj.coinsDelta,
      obj.earned_coins
    ];
    for (var i = 0; i < candidates.length; i++) {
      var v = candidates[i];
      if (typeof v === 'number' && isFinite(v)) {
        return Math.round(v);
      }
    }
    return null;
  }

  function extractCoinReason(obj) {
    if (!obj || typeof obj !== 'object') return '';
    var raw = obj.coin_reason || (obj.data && obj.data.coin_reason) || '';
    return typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  }

  function extractErrorText(obj) {
    if (!obj || typeof obj !== 'object') return '';
    var raw = obj.error || (obj.data && obj.data.error) || obj.message || '';
    return typeof raw === 'string' ? raw.trim() : '';
  }

  function estimateOfflineCoinDelta(won, isOnline, rawDelta, bestFan, didZimo) {
    if (!isOnline) return 0;
    if (!won && rawDelta === 0) return 0;
    if (won || rawDelta > 0) {
      var baseWin = 350;
      var fanBonus = Math.min(400, Math.max(0, bestFan || 0) * 40);
      var ptBonus = Math.min(450, Math.round(Math.max(0, rawDelta || 0) / 20));
      var zimoBonus = didZimo ? 60 : 0;
      return Math.max(100, Math.min(1200, baseWin + fanBonus + ptBonus + zimoBonus));
    }
    var baseLoss = 200;
    var lossExtra = Math.round(Math.abs(rawDelta || 0) / 25);
    return -Math.max(100, Math.min(600, baseLoss + lossExtra));
  }

  function canClaimRelief() {
    return S.catCoins < CAT_COINS_RELIEF_THRESHOLD;
  }

  function updateCoinsUi() {
    var safeCoins = typeof S.catCoins === 'number' && isFinite(S.catCoins)
      ? Math.max(0, Math.round(S.catCoins))
      : CAT_COINS_INITIAL;
    S.catCoins = safeCoins;
    var low = safeCoins < CAT_COINS_RELIEF_THRESHOLD;

    var valEl = $('coins-value');
    if (valEl) {
      valEl.textContent = formatCoins(safeCoins);
    }
    var pillEl = $('coins-pill');
    if (pillEl) {
      pillEl.classList.toggle('is-low', low);
      pillEl.title = '全服通用猫猫币余额：' + formatCoins(safeCoins) + '（斗地主 / 麻将 / 掼蛋互通 · 本地 ' +
        (S.stats.wins || 0) + '胜/' + (S.stats.games || 0) + '局）';
    }

    var reliefBtn = $('btn-relief');
    if (reliefBtn) {
      reliefBtn.classList.toggle('hidden', !low);
      reliefBtn.disabled = Boolean(S.reliefClaiming);
      reliefBtn.textContent = S.reliefClaiming ? '🎁 领取中…' : '🎁 领1000救济金';
    }

    var topBar = document.querySelector('.top-bar');
    if (topBar) {
      topBar.classList.toggle('has-relief', low);
    }

    var settleReliefBtn = $('btn-settle-relief');
    if (settleReliefBtn) {
      settleReliefBtn.classList.toggle('hidden', !low);
      settleReliefBtn.disabled = Boolean(S.reliefClaiming);
      settleReliefBtn.textContent = S.reliefClaiming ? '🎁 领取中…' : '🎁 领取 1,000 救济金';
    }
  }

  function syncWalletBalance() {
    var pid = getPlayerId();
    S.lastWalletPid = pid;
    var lbSdk = getLeaderboardSdk();
    if (!lbSdk || typeof lbSdk.wallet !== 'function') {
      updateCoinsUi();
      return Promise.resolve({ ok: false, offline: true, coins: S.catCoins });
    }
    var req;
    try {
      req = Promise.resolve(lbSdk.wallet(pid)).catch(function () {
        return { ok: false, offline: true };
      });
    } catch (e) {
      req = Promise.resolve({ ok: false, offline: true });
    }
    return req.then(function (res) {
      if (res && res.ok) {
        var nextCoins = extractCoinsNumber(res);
        if (nextCoins !== null) {
          S.catCoins = nextCoins;
          S.catCoinsSynced = true;
          saveStorage();
          updateCoinsUi();
          if ($('settle-modal') && !$('settle-modal').classList.contains('hidden')) {
            renderSettleLeaderboardBanner();
          }
        }
      }
      return res;
    });
  }

  function claimCatCoinsRelief() {
    if (S.reliefClaiming) return Promise.resolve({ ok: false, busy: true });
    if (!canClaimRelief()) {
      updateCoinsUi();
      showToast('🪙 猫猫币低于 1,000 时才可领取救济金喵~', 2000);
      return Promise.resolve({ ok: false, reason: 'balance_sufficient', coins: S.catCoins });
    }

    S.reliefClaiming = true;
    updateCoinsUi();

    var pid = getPlayerId();
    var myNick = (S.selfMeta && S.selfMeta.name) || '小黑猫';
    var myBreed = (S.selfMeta && S.selfMeta.breed) || 'black';
    var payload = {
      player_id: pid,
      player_name: myNick,
      breed: myBreed
    };

    var lbSdk = getLeaderboardSdk();
    var req;
    if (lbSdk && typeof lbSdk.claimRelief === 'function') {
      try {
        req = Promise.resolve(lbSdk.claimRelief(payload)).catch(function () {
          return { ok: false, offline: true };
        });
      } catch (e) {
        req = Promise.resolve({ ok: false, offline: true });
      }
    } else {
      req = Promise.resolve({ ok: false, offline: true });
    }

    return req.then(function (res) {
      S.reliefClaiming = false;
      var granted = false;

      if (res && res.ok) {
        var nextCoins = extractCoinsNumber(res);
        S.catCoins = nextCoins !== null
          ? nextCoins
          : (Math.max(0, S.catCoins) + CAT_COINS_RELIEF_AMOUNT);
        granted = true;
      } else if (!res || res.offline) {
        if (S.catCoins < CAT_COINS_RELIEF_THRESHOLD) {
          S.catCoins = Math.max(0, S.catCoins) + CAT_COINS_RELIEF_AMOUNT;
          granted = true;
        }
      } else {
        var syncedCoins = extractCoinsNumber(res);
        if (syncedCoins !== null) {
          S.catCoins = syncedCoins;
          saveStorage();
        }
        updateCoinsUi();
        renderSettleLeaderboardBanner();
        showToast((res && (res.error || res.message)) || '当前余额充足或暂不可领取救济金', 2400);
        return res;
      }

      if (granted) {
        saveStorage();
        updateCoinsUi();
        renderSettleLeaderboardBanner();
        Sfx.ting();
        petReact('happy', 2600);
        showToast('🪙 已领取 1,000 猫猫救济金！', 2600);
        if ($('lb-modal') && !$('lb-modal').classList.contains('hidden')) {
          fetchLeaderboard();
        }
        return { ok: true, coins: S.catCoins, granted: CAT_COINS_RELIEF_AMOUNT };
      }

      updateCoinsUi();
      return { ok: false, coins: S.catCoins };
    });
  }

  function viewSeat() {
    return S.isStandby || S.mySeat < 0 ? 0 : S.mySeat;
  }

  function isActiveMultiplayerRound() {
    if (!S.online || !S.room || S.seats.length !== 4) return false;
    return S.phase === 'dingque' || S.phase === 'play' || S.phase === 'claim' ||
      S.phase === 'bugang_claim' || S.phase === 'transition';
  }

  function petReact(action, durationMs) {
    if (SDK && SDK.pet && typeof SDK.pet.react === 'function') {
      Promise.resolve(SDK.pet.react(action, { durationMs: durationMs || 2200 })).catch(function () {});
    }
  }

  // ========================================================================= Toast / Flash / Speech Bubbles

  function clearNrReqUi(resetCooldown) {
    if (S.nrReqResetTimer) {
      window.clearTimeout(S.nrReqResetTimer);
      S.nrReqResetTimer = null;
    }
    if (S.nrPulseTimer) {
      window.clearTimeout(S.nrPulseTimer);
      S.nrPulseTimer = null;
    }
    if (resetCooldown) {
      S.nrReqCooldownUntil = 0;
    }
    var nb = $('btn-settle-next');
    if (nb) nb.classList.remove('is-nudge-pulse');
  }

  function showToast(msg, ms) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    if (S.toastTimer) window.clearTimeout(S.toastTimer);
    S.toastTimer = window.setTimeout(function () {
      t.classList.add('hidden');
    }, ms || 2300);
  }

  function showActionFlash(mainText, subText) {
    var box = $('action-flash');
    var badge = $('action-flash-text');
    var sub = $('action-flash-sub');
    if (!box || !badge) return;
    badge.textContent = mainText;
    if (sub) {
      sub.textContent = subText || '';
      sub.classList.toggle('hidden', !subText);
    }
    box.classList.remove('hidden');
    // Restart animation cleanly
    badge.style.animation = 'none';
    void badge.offsetWidth;
    badge.style.animation = '';
    if (S.flashTimer) window.clearTimeout(S.flashTimer);
    S.flashTimer = window.setTimeout(function () {
      box.classList.add('hidden');
    }, 980);
  }

  function relSeatOf(logicalSeat) {
    return (logicalSeat - viewSeat() + 4) % 4;
  }

  function showSeatBubble(logicalSeat, text, ms) {
    var rel = relSeatOf(logicalSeat);
    var node = $('bubble-' + rel);
    if (!node) return;
    node.textContent = text;
    node.classList.remove('hidden');
    if (S.bubbleTimers[rel]) window.clearTimeout(S.bubbleTimers[rel]);
    S.bubbleTimers[rel] = window.setTimeout(function () {
      node.classList.add('hidden');
    }, ms || 2600);
  }

  // ========================================================================= Roster & Room Sync (1..4 Cats)

  function extractRoomMembers(room) {
    if (!room) return [];
    if (Array.isArray(room.members) && room.members.length > 0) {
      var list = [];
      for (var i = 0; i < room.members.length && list.length < 4; i++) {
        var m = room.members[i];
        if (!m || typeof m !== 'object') continue;
        var isSelfMem = Boolean(m.isSelf) || Boolean(room.self && m.uid && m.uid === room.self.uid);
        var av = typeof m.avatarDataUrl === 'string' && m.avatarDataUrl.indexOf('data:image/') === 0
          ? m.avatarDataUrl
          : (isSelfMem && S.selfMeta.avatarDataUrl && S.selfMeta.avatarDataUrl.indexOf('data:image/') === 0 ? S.selfMeta.avatarDataUrl : '');
        list.push({
          uid: String(m.uid || ('u_' + i)),
          nick: (typeof m.nick === 'string' && m.nick.trim()) || (typeof m.name === 'string' && m.name.trim()) || (isSelfMem ? S.selfMeta.name : '好友猫' + (i + 1)),
          breed: (typeof m.breed === 'string' && m.breed.trim()) || (isSelfMem ? S.selfMeta.breed : 'orange'),
          avatarDataUrl: av,
          isSelf: isSelfMem,
          isHost: Boolean(m.isHost || m.role === 'host')
        });
      }
      list.sort(function (a, b) {
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
      });
      return list;
    }
    var fallback = [];
    if (room.self) {
      var selfAv = typeof room.self.avatarDataUrl === 'string' && room.self.avatarDataUrl.indexOf('data:image/') === 0
        ? room.self.avatarDataUrl
        : S.selfMeta.avatarDataUrl;
      fallback.push({
        uid: String(room.self.uid || 'self'),
        nick: room.self.nick || room.self.name || S.selfMeta.name,
        breed: room.self.breed || S.selfMeta.breed,
        avatarDataUrl: selfAv || '',
        isSelf: true,
        isHost: room.role !== 'guest'
      });
    } else {
      fallback.push({
        uid: 'self',
        nick: S.selfMeta.name,
        breed: S.selfMeta.breed,
        avatarDataUrl: S.selfMeta.avatarDataUrl || '',
        isSelf: true,
        isHost: room.role !== 'guest'
      });
    }
    if (room.peer) {
      var peerAv = typeof room.peer.avatarDataUrl === 'string' && room.peer.avatarDataUrl.indexOf('data:image/') === 0
        ? room.peer.avatarDataUrl
        : '';
      fallback.push({
        uid: String(room.peer.uid || 'peer'),
        nick: room.peer.nick || room.peer.name || '好友猫',
        breed: room.peer.breed || 'orange',
        avatarDataUrl: peerAv,
        isSelf: false,
        isHost: room.role === 'guest'
      });
    }
    if (room.role === 'guest' && fallback.length === 2) {
      fallback = [fallback[1], fallback[0]];
    }
    return fallback;
  }

  function buildSeats(preserveScores) {
    var oldScores = preserveScores && S.seats.length === 4
      ? S.seats.map(function (st) { return st.score; })
      : [25000, 25000, 25000, 25000];
    var oldScoreByUid = Object.create(null);
    if (preserveScores && S.seats.length === 4) {
      for (var os = 0; os < 4; os++) {
        var oSt = S.seats[os];
        if (!oSt) continue;
        if (oSt.origUid) oldScoreByUid[oSt.origUid] = oSt.score;
        if (oSt.uid) oldScoreByUid[oSt.uid] = oSt.score;
      }
    }

    S.standbyMembers = [];
    S.isStandby = false;
    S.standbyReplaceSeat = -1;

    var members = S.online ? extractRoomMembers(S.room) : [];
    var selfUid = S.room && S.room.self ? S.room.self.uid : 'self';
    var nextSeats = [];
    var aiCursor = 0;

    if (!S.online || members.length === 0) {
      S.isHost = S.room ? S.room.role !== 'guest' : true;
      S.mySeat = 0;
      nextSeats.push({
        idx: 0,
        isHuman: true,
        wasHuman: true,
        aiTakeover: false,
        uid: 'self',
        origUid: 'self',
        name: S.selfMeta.name || '小黑猫',
        origName: S.selfMeta.name || '小黑猫',
        breed: S.selfMeta.breed || 'black',
        avatar: S.selfMeta.avatarDataUrl || '',
        score: typeof oldScoreByUid.self === 'number' ? oldScoreByUid.self : oldScores[0]
      });
      for (var i = 1; i < 4; i++) {
        var prof = AI_PROFILES[aiCursor++];
        nextSeats.push({
          idx: i,
          isHuman: false,
          wasHuman: false,
          aiTakeover: false,
          uid: 'ai_' + i,
          origUid: '',
          name: prof.name,
          origName: prof.name,
          breed: prof.breed,
          avatar: '',
          score: oldScores[i]
        });
      }
    } else {
      S.mySeat = 0;
      for (var m = 0; m < 4; m++) {
        if (m < members.length) {
          var mem = members[m];
          var isMe = Boolean(mem.isSelf) || (selfUid && mem.uid === selfUid);
          if (isMe) S.mySeat = m;
          var nm = mem.nick || mem.name || (isMe ? S.selfMeta.name : '好友猫' + (m + 1));
          var memUid = mem.uid || ('u_' + m);
          var keptScore = typeof oldScoreByUid[memUid] === 'number' ? oldScoreByUid[memUid] : oldScores[m];
          nextSeats.push({
            idx: m,
            isHuman: true,
            wasHuman: true,
            aiTakeover: false,
            uid: memUid,
            origUid: memUid,
            name: nm,
            origName: nm,
            breed: mem.breed || (isMe ? S.selfMeta.breed : 'orange'),
            avatar: mem.avatarDataUrl || (isMe ? S.selfMeta.avatarDataUrl : '') || '',
            score: keptScore
          });
        } else {
          var aiProf = AI_PROFILES[aiCursor++];
          nextSeats.push({
            idx: m,
            isHuman: false,
            wasHuman: false,
            aiTakeover: false,
            uid: 'ai_' + m,
            origUid: '',
            name: aiProf.name,
            origName: aiProf.name,
            breed: aiProf.breed,
            avatar: '',
            score: oldScores[m]
          });
        }
      }
      S.isHost = S.room.role !== 'guest';
    }

    for (var k = 0; k < 4; k++) {
      nextSeats[k].hand = [];
      nextSeats[k].handCount = 0;
      nextSeats[k].drawnTile = null;
      nextSeats[k].melds = [];
      nextSeats[k].discards = [];
      nextSeats[k].voidSuit = null;
      nextSeats[k].won = false;
      nextSeats[k].huCount = 0;
      nextSeats[k].lockedHu = false;
      nextSeats[k].huTiles = [];
      nextSeats[k].riichi = false;
      nextSeats[k].ippatsu = false;
      nextSeats[k].winInfo = null;
      nextSeats[k].roundDelta = 0;
    }
    S.seats = nextSeats;
    invalidateRenderCaches();
    updateRoomHud();
  }

  function updateRoomHud() {
    var pill = $('room-status-pill');
    var txt = $('room-status-text');
    var btnMatch = $('btn-match');
    var btnInv = $('btn-invite');
    var humanCount = 0;
    for (var i = 0; i < S.seats.length; i++) {
      if (S.seats[i].isHuman) humanCount++;
    }
    var aiCount = 4 - humanCount;

    if (btnMatch) {
      btnMatch.classList.toggle('hidden', Boolean(S.room));
      btnMatch.classList.toggle('is-matching', S.matching);
      btnMatch.textContent = S.matching ? '⏳ 匹配中…' : '🎲 匹配牌友';
      btnMatch.title = S.matching
        ? '正在匹配在线牌友（点击取消，等待期间可继续单猫练牌）'
        : S.aiFallbackEnabled
          ? '一键匹配在线牌友（8 秒无真人自动 AI 兜底），匹配期间可继续单猫练牌'
          : '一键匹配在线牌友（纯真人等待，不自动 AI 兜底）';
    }
    var aiWrap = $('ai-fallback-wrap');
    var aiChk = $('chk-ai-fallback');
    if (aiWrap && aiChk) {
      aiWrap.classList.toggle('hidden', Boolean(S.room));
      aiWrap.classList.toggle('is-disabled', Boolean(S.matching));
      aiChk.checked = Boolean(S.aiFallbackEnabled);
      aiChk.disabled = Boolean(S.matching);
    }

    if (S.online && S.room) {
      if (pill) pill.classList.add('is-online');
      if (txt) {
        txt.textContent = S.isStandby
          ? '🎉 入房候补观战中'
          : '串门同桌 · ' + humanCount + '真猫' + (aiCount > 0 ? '+' + aiCount + 'AI' : '满员');
      }
      if (btnInv) btnInv.classList.add('hidden');
    } else if (S.room) {
      var memCount = extractRoomMembers(S.room).length;
      if (pill) pill.classList.remove('is-online');
      if (txt) txt.textContent = '串门房 ' + memCount + ' 猫在线';
      if (btnInv) {
        btnInv.classList.remove('hidden');
        btnInv.textContent = '邀请开桌';
      }
    } else {
      if (pill) pill.classList.remove('is-online');
      if (txt) txt.textContent = S.matching ? '匹配排队中 · 可继续练牌' : '单猫练牌 · 1人3AI';
      if (btnInv) btnInv.classList.add('hidden');
    }

    var rec = $('record-chip');
    if (rec) {
      rec.textContent = S.stats.wins + '胜/' + S.stats.games + '局';
    }
    updateCoinsUi();

    renderRoomStrip();
  }

  function renderRoomStrip() {
    var strip = $('room-strip');
    if (!strip) return;
    if (!S.room) {
      strip.classList.add('hidden');
      return;
    }

    var members = extractRoomMembers(S.room);
    var humanSeated = S.online
      ? S.seats.filter(function (st) { return st.isHuman; }).length
      : Math.min(4, members.length);
    var aiSeated = Math.max(0, 4 - humanSeated);
    var takeoverSeats = S.seats.filter(function (st) { return st.aiTakeover; });
    var hasStandby = S.standbyMembers.length > 0 || S.isStandby;
    var showStrip = aiSeated > 0 || hasStandby || takeoverSeats.length > 0 || S.recruitOpen;

    if (!showStrip) {
      strip.classList.add('hidden');
      return;
    }
    strip.classList.remove('hidden');

    var statusEl = $('strip-status');
    var noticeEl = $('strip-notice');
    if (statusEl) {
      if (aiSeated > 0) {
        var gapTxt = aiSeated === 1 ? '（3缺1）' : '（4缺' + aiSeated + '）';
        statusEl.textContent = '🪑 ' + humanSeated + ' 真猫 + ' + aiSeated + ' AI 猫' + gapTxt;
      } else {
        statusEl.textContent = '🪑 4 真猫满桌对局中';
      }
    }

    if (noticeEl) {
      if (S.isStandby) {
        var targetAi = S.seats[S.standbyReplaceSeat];
        var myDispName = (S.selfMeta && S.selfMeta.name) || '';
        var targetAiName =
          targetAi && !targetAi.isHuman && targetAi.name && targetAi.name !== myDispName
            ? targetAi.name
            : 'AI 猫';
        noticeEl.textContent = '🎉 你已入房候补 · 本局结束（或房主重发）自动接替 ' + targetAiName + ' 上桌';
        noticeEl.className = 'strip-notice';
      } else if (S.standbyMembers.length > 0) {
        var firstSb = S.standbyMembers[0];
        var repAi = S.seats[firstSb.replaceSeat];
        noticeEl.textContent = '🎉 ' + firstSb.nick + ' 已入房候补 · 本局结束自动接替 ' + (repAi ? repAi.name : 'AI 猫') + ' 上桌';
        noticeEl.className = 'strip-notice';
      } else if (takeoverSeats.length > 0) {
        var tkNames = takeoverSeats.map(function (st) { return st.origName || st.name; }).join('、');
        noticeEl.textContent = '🤖 ' + tkNames + ' 离线 · AI 托管续打中';
        noticeEl.className = 'strip-notice is-takeover';
      } else {
        noticeEl.className = 'strip-notice hidden';
      }
    }

    var isHost = S.room.role !== 'guest';
    var hasAnyAi = aiSeated > 0;

    var btnRedealNew = $('btn-redeal-new');
    if (btnRedealNew) {
      var showRedealNew = isHost && S.online && isActiveMultiplayerRound() && S.standbyMembers.length > 0;
      btnRedealNew.classList.toggle('hidden', !showRedealNew);
      if (showRedealNew) {
        btnRedealNew.textContent =
          S.standbyMembers.length > 1
            ? '🔄 重发让 ' + S.standbyMembers.length + ' 猫上桌'
            : '🔄 重发让新猫上桌';
      }
    }
    var btnStyle = $('btn-ai-style');
    if (btnStyle) {
      btnStyle.classList.toggle('hidden', !isHost || !hasAnyAi);
      btnStyle.textContent = S.aiStyle === 'casual' ? '🐾 休闲 AI' : '🧠 精明 AI';
    }

    var btnAiFill = $('btn-ai-fill');
    if (btnAiFill) {
      var showFill = isHost && hasAnyAi;
      btnAiFill.classList.toggle('hidden', !showFill);
      if (showFill) {
        var midRound = isActiveMultiplayerRound();
        btnAiFill.classList.toggle('is-active', midRound);
        btnAiFill.textContent = midRound ? '🤖 已补 ' + aiSeated + ' 只 AI' : '🤖 补 AI 开局';
      }
    }

    var codeSuffix = S.roomCode ? ' · 房码 ' + S.roomCode : '';
    var btnRecruit = $('btn-recruit');
    if (btnRecruit) {
      var showRecruit = isHost && (aiSeated > 0 || S.recruitOpen);
      btnRecruit.classList.toggle('hidden', !showRecruit);
      if (showRecruit) {
        btnRecruit.classList.toggle('is-open', S.recruitOpen);
        btnRecruit.textContent = S.recruitOpen ? '📣 招猫中' + codeSuffix : '📣 招真猫补位';
      }
    }

    var guestPill = $('recruit-guest-pill');
    if (guestPill) {
      var showGuestRecruit = !isHost && S.recruitOpen;
      guestPill.classList.toggle('hidden', !showGuestRecruit);
      if (showGuestRecruit) {
        guestPill.textContent = '📣 房主招猫中' + codeSuffix;
      }
    }
  }

  function hostUnicastStandby(uid, replaceSeat) {
    if (!S.online || !S.isHost || !uid) return;
    sendWire({
      k: 'sb',
      r: S.roundNo,
      ai: typeof replaceSeat === 'number' ? replaceSeat : -1
    }, { toUid: uid });
  }

  function reconcileActiveRoundMembers(nextRoom) {
    if (!nextRoom) return;
    if (S.seats.length !== 4) buildSeats(false);
    var members = extractRoomMembers(nextRoom);
    var wasHost = S.isHost;
    S.isHost = nextRoom.role !== 'guest';
    var migratedToHost = !wasHost && S.isHost;

    // Guest -> Host migration (or promoted host lacking authoritative wall/hands):
    // cleanly restart round preserving scores/coins/round counter instead of deadlocking!
    var lacksHostState = S.isHost && isActiveMultiplayerRound() && (
      (S.wall.length === 0 && S.wallCount > 0) ||
      S.seats.some(function (st, idx) {
        return idx !== S.mySeat && st && !seatLeftTable(st) && st.hand.length === 0 && st.handCount > 0;
      })
    );
    if (migratedToHost || lacksHostState) {
      clearAiTimer();
      clearHealTimer();
      clearGuestHiTimer();
      clearGuestActionInFlight();
      clearHostFallbackTimer();
      S.turnBusy = false;
      S.pendingClaims = null;
      S.guestPendingClaim = null;
      S.bufferedCopt = null;
      S.hostSessionToken = 'h' + Math.random().toString(36).slice(2, 8);
      startNewRound(S.mode, true, { keepRoundNo: true });
      showToast('房主已切换，已为你无损重开本局（保留积分）', 3200);
      return;
    }

    // Demoted Host -> Guest mid-round: drop local host timers and sync from new host
    if (wasHost && !S.isHost) {
      resetLocalSessionBeforeOnlineJoin();
      updateRoomHud();
      renderAll();
      startGuestHiWatchdog();
      return;
    }

    var byUid = Object.create(null);
    for (var i = 0; i < members.length; i++) {
      byUid[members[i].uid] = members[i];
    }

    var seatedUids = Object.create(null);
    var takeoverChanged = false;
    var reconnected = [];
    var disconnectedSeats = [];

    for (var s = 0; s < 4; s++) {
      var st = S.seats[s];
      if (!st || !st.wasHuman || !st.origUid) continue;
      seatedUids[st.origUid] = s;
      var found = byUid[st.origUid];
      if (found) {
        st.name = found.nick || st.name;
        st.origName = st.name;
        st.breed = found.breed || st.breed;
        if (found.avatarDataUrl) st.avatar = found.avatarDataUrl;
        if (st.aiTakeover) {
          st.aiTakeover = false;
          st.isHuman = true;
          takeoverChanged = true;
          reconnected.push({ seat: s, uid: found.uid });
          showSeatBubble(s, '🎉 ' + st.name + ' 重连归位！', 2400);
        }
      } else {
        if (st.isHuman || !st.aiTakeover) {
          st.isHuman = false;
          st.aiTakeover = true;
          takeoverChanged = true;
          disconnectedSeats.push(s);
          showSeatBubble(s, '🤖 暂离牌桌，AI 自动托管', 2600);
          showToast('🤖 ' + (st.origName || st.name) + ' 已离线，AI 自动托管续打本局', 2600);
        }
      }
    }

    // Collect available AI seats (native AI first, then takeover AI)
    var availAi = [];
    for (var a1 = 0; a1 < 4; a1++) {
      if (!S.seats[a1].isHuman && !S.seats[a1].aiTakeover) availAi.push(a1);
    }
    for (var a2 = 0; a2 < 4; a2++) {
      if (!S.seats[a2].isHuman && S.seats[a2].aiTakeover) availAi.push(a2);
    }

    var prevSb = Object.create(null);
    for (var p = 0; p < S.standbyMembers.length; p++) prevSb[S.standbyMembers[p].uid] = true;

    var nextStandby = [];
    var newlyJoined = [];
    var aiCur = 0;
    for (var m = 0; m < members.length; m++) {
      var mem = members[m];
      if (typeof seatedUids[mem.uid] === 'number') continue;
      var repSeat = aiCur < availAi.length ? availAi[aiCur++] : -1;
      var item = { uid: mem.uid, nick: mem.nick, breed: mem.breed, replaceSeat: repSeat };
      if (repSeat >= 0) nextStandby.push(item);
      if (!prevSb[mem.uid]) newlyJoined.push(item);
    }
    S.standbyMembers = nextStandby;

    // If host was the ONLY seated human playing a 1-human + AI transition round, immediately
    // redeal a fresh hand so the newcomer joins with fresh tiles (zero AI-hand inheritance, zero wait)!
    var activeHumanSeats = S.seats.filter(function (st) { return st.isHuman; }).length;
    if (S.isHost && activeHumanSeats <= 1 && nextStandby.length > 0 && newlyJoined.length > 0) {
      var joinedNames = newlyJoined.map(function (x) { return x.nick; }).join('、');
      startNewRound(S.mode, true);
      showToast('🎉 真人牌友「' + joinedNames + '」加入，已立刻重发全新真人局！', 3000);
      return;
    }

    for (var nj = 0; nj < newlyJoined.length; nj++) {
      var nc = newlyJoined[nj];
      var repAi = nc.replaceSeat >= 0 ? S.seats[nc.replaceSeat] : null;
      showToast('🎉 ' + nc.nick + ' 已入房候补 · 本局结束自动接替 ' + (repAi ? repAi.name : 'AI 猫') + ' 上桌', 3200);
      if (S.isHost) {
        hostUnicastStandby(nc.uid, nc.replaceSeat);
        hostSyncPublicState(nc.uid);
      }
    }

    if (S.isHost) {
      for (var rc = 0; rc < reconnected.length; rc++) {
        var rcSeat = reconnected[rc].seat;
        var rSt = S.seats[rcSeat];
        S.lastSentHands[rcSeat] = null;
        if (S.phase === 'play' && S.turnSeat === rcSeat && !S.turnBusy) {
          clearAiTimer();
        }
        sendWire({
          k: 'hand',
          r: S.roundNo,
          rsq: S.roomRoundSeq,
          s: rcSeat,
          h: rSt.hand.map(R.idToCode),
          d: rSt.drawnTile !== null ? R.idToCode(rSt.drawnTile) : ''
        }, { toUid: reconnected[rc].uid });
        hostSyncPublicState(reconnected[rc].uid);
      }
      if (takeoverChanged) hostSyncPublicState();

      // Unblock any disconnected seat immediately so the round NEVER freezes!
      for (var d = 0; d < disconnectedSeats.length; d++) {
        unblockTakeoverSeatOnHost(disconnectedSeats[d]);
      }
    }

    updateRoomHud();
    renderAll();
  }

  function seatLeftTable(st) {
    return Boolean(st && st.won && S.mode !== 'xueliu');
  }

  function seatWindOf(logicalSeat) {
    return 27 + ((logicalSeat - S.dealerSeat + 4) % 4);
  }

  function buildModeCtx(seatIdx, extra) {
    var st = S.seats[seatIdx] || {};
    var base = {
      mode: S.mode,
      voidSuit: st.voidSuit || null,
      wallLeft: S.isHost ? S.wall.length : S.wallCount,
      lockedHu: Boolean(st.lockedHu),
      isRiichi: Boolean(st.riichi),
      isIppatsu: Boolean(st.ippatsu),
      ownDiscards: st.discards || [],
      seatWind: seatWindOf(seatIdx),
      roundWind: 27,
      isDealer: seatIdx === S.dealerSeat,
      doraIndicators: S.doraIndicators,
      score: typeof st.score === 'number' ? st.score : 25000,
      drawnTile: st.drawnTile !== null && st.drawnTile !== undefined ? st.drawnTile : -1
    };
    if (extra) {
      for (var k in extra) base[k] = extra[k];
    }
    return base;
  }

  function clearAllIppatsu() {
    for (var i = 0; i < S.seats.length; i++) {
      if (S.seats[i]) S.seats[i].ippatsu = false;
    }
  }

  function maybeFlipKanDora() {
    if (S.mode === 'riichi' && S.doraIndicators.length < 4 && S.wall.length > 4) {
      var nextInd = S.wall.shift();
      if (typeof nextInd === 'number') {
        S.doraIndicators.push(nextInd);
        S.wallCount = S.wall.length;
        showToast('⛩️ 翻开杠宝牌指示：' + R.getTileShort(nextInd) + '（宝牌 ' + R.getTileShort(R.getDoraTile(nextInd)) + '）', 2200);
      }
    }
  }

  function unblockTakeoverSeatOnHost(seatIdx) {
    if (!S.isHost || S.turnBusy || S.seats.length !== 4) return;
    var st = S.seats[seatIdx];
    if (!st || st.isHuman || seatLeftTable(st)) return;

    if (S.phase === 'dingque' && !st.voidSuit) {
      applyDingque(seatIdx, R.chooseAiDingque(st.hand));
      return;
    }

    if ((S.phase === 'claim' || S.phase === 'bugang_claim') &&
        S.pendingClaims &&
        S.pendingClaims.optionsBySeat[seatIdx] &&
        !S.pendingClaims.decisionsBySeat[seatIdx]) {
      var dec = S.pendingClaims.isQiangGang
        ? { action: 'hu' }
        : R.chooseAiClaim(st.hand, st.melds, S.pendingClaims.optionsBySeat[seatIdx], S.pendingClaims.tile, buildModeCtx(seatIdx, {
            visibleCounts: computeVisibleCounts(seatIdx),
            safeTiles: computeSafeTiles(),
            dangerLevel: S.aiStyle === 'casual' ? 0 : computeDangerLevel(seatIdx)
          }));
      submitClaimDecision(seatIdx, dec);
      return;
    }

    if (S.phase === 'play' && S.turnSeat === seatIdx) {
      var expectedDiscardLen = expectedTurnHandLen(st);
      if (st.hand.length === expectedDiscardLen) {
        var selfOpts = R.getSelfTurnActions(st.hand, st.melds, buildSelfTurnCtx(seatIdx));
        clearAiTimer();
        S.aiTimer = window.setTimeout(function () {
          runAiSelfTurn(seatIdx, selfOpts);
        }, getAiDelay());
      }
    }
  }

  // ========================================================================= Co-op Wire Protocol (100% ASCII Stranger-Safe)

  var WIRE_MAX_PER_SEC = 16; // Safe margin below 20 msg/s PLUGIN_RATE_LIMIT

  function isRateLimitError(err) {
    if (!err) return false;
    var txt = typeof err === 'string'
      ? err
      : ((err.code || '') + ' ' + (err.error || '') + ' ' + (err.message || ''));
    return /RATE_LIMIT|429/i.test(txt);
  }

  function pruneWireTimestamps(now) {
    var cutoff = now - 1000;
    while (S.wireSentTimestamps.length > 0 && S.wireSentTimestamps[0] <= cutoff) {
      S.wireSentTimestamps.shift();
    }
  }

  function nextWireSlotDelayMs() {
    var now = Date.now();
    pruneWireTimestamps(now);
    var wait = 0;
    if (now < S.wireBackoffUntil) {
      wait = Math.max(wait, S.wireBackoffUntil - now + 15);
    }
    if (S.wireSentTimestamps.length >= WIRE_MAX_PER_SEC) {
      var slotFreeAt = S.wireSentTimestamps[0] + 1015;
      wait = Math.max(wait, slotFreeAt - now);
    }
    return wait;
  }

  function enqueueWireRetry(payload, opts, attempts) {
    if (!S.online || !payload) return;
    var toUid = opts && opts.toUid ? String(opts.toUid) : '';
    var nextAttempts = attempts || 0;
    if (nextAttempts > 4) return;

    // Deduplicate stale queued broadcast `pub` or same-target `hand` packets
    if (payload.k === 'pub' && !toUid) {
      for (var i = S.wireRetryQueue.length - 1; i >= 0; i--) {
        if (S.wireRetryQueue[i].payload.k === 'pub' && !S.wireRetryQueue[i].toUid) {
          S.wireRetryQueue.splice(i, 1);
        }
      }
    } else if (payload.k === 'hand' && toUid) {
      for (var j = S.wireRetryQueue.length - 1; j >= 0; j--) {
        if (S.wireRetryQueue[j].payload.k === 'hand' && S.wireRetryQueue[j].toUid === toUid) {
          S.wireRetryQueue.splice(j, 1);
        }
      }
    }

    if (S.wireRetryQueue.length >= 32) {
      S.wireRetryQueue.shift();
    }
    S.wireRetryQueue.push({
      payload: payload,
      opts: toUid ? { toUid: toUid } : undefined,
      toUid: toUid,
      attempts: nextAttempts
    });

    var retryDelay = nextAttempts > 0 ? Math.min(800, 120 * Math.pow(2, nextAttempts - 1)) : 65;
    var waitMs = Math.max(retryDelay, nextWireSlotDelayMs());
    scheduleWireRetryDrain(waitMs);
  }

  function scheduleWireRetryDrain(delayMs) {
    if (S.wireRetryTimer) return;
    S.wireRetryTimer = window.setTimeout(function () {
      S.wireRetryTimer = null;
      drainWireRetryQueue();
    }, Math.max(40, delayMs || 65));
  }

  function drainWireRetryQueue() {
    if (!S.online || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') {
      clearWireRetryQueue();
      return;
    }
    if (S.wireRetryQueue.length === 0) return;
    var wait = nextWireSlotDelayMs();
    if (wait > 0) {
      scheduleWireRetryDrain(wait);
      return;
    }
    var item = S.wireRetryQueue.shift();
    S.wireSentTimestamps.push(Date.now());
    dispatchWireNow(item.payload, item.opts, item.attempts);
    if (S.wireRetryQueue.length > 0) {
      scheduleWireRetryDrain(Math.max(65, nextWireSlotDelayMs()));
    }
  }

  function dispatchWireNow(payload, opts, attempts) {
    if (!S.online || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    try {
      var p = opts && opts.toUid
        ? Promise.resolve(SDK.visit.send(payload, { toUid: opts.toUid }))
        : Promise.resolve(SDK.visit.send(payload));
      p.catch(function (err) {
        if (isRateLimitError(err)) {
          S.wireBackoffUntil = Math.max(S.wireBackoffUntil, Date.now() + 140 * Math.pow(2, attempts || 0));
          enqueueWireRetry(payload, opts, (attempts || 0) + 1);
        } else if (err && (attempts || 0) < 1 && (payload.k === 'act' || payload.k === 'pub' || payload.k === 'hand' || payload.k === 'win' || payload.k === 'draw')) {
          enqueueWireRetry(payload, opts, (attempts || 0) + 1);
        }
      });
    } catch (e) {
      if (isRateLimitError(e)) {
        S.wireBackoffUntil = Math.max(S.wireBackoffUntil, Date.now() + 180);
        enqueueWireRetry(payload, opts, (attempts || 0) + 1);
      }
    }
  }

  function sendWire(payload, opts) {
    if (!S.online || !SDK || !SDK.visit || typeof SDK.visit.send !== 'function') return;
    if (S.wireRetryQueue.length > 0 || nextWireSlotDelayMs() > 0) {
      enqueueWireRetry(payload, opts, 0);
      return;
    }
    S.wireSentTimestamps.push(Date.now());
    dispatchWireNow(payload, opts, 0);
  }

  function startGuestHiWatchdog() {
    clearGuestHiTimer();
    if (!S.online || S.isHost) return;
    S.guestSyncedPub = false;
    S.guestHiAttempts = 0;
    function sendHiAttempt() {
      if (!S.online || S.isHost || S.guestSyncedPub) {
        clearGuestHiTimer();
        return;
      }
      S.guestHiAttempts++;
      sendWire({ k: 'hi', r: S.roundNo, s: S.mySeat });
      if (S.guestHiAttempts < 6) {
        S.guestHiTimer = window.setTimeout(sendHiAttempt, 2500);
      } else {
        S.guestHiTimer = null;
      }
    }
    sendHiAttempt();
  }

  function applyHostSeatMap(suList, aiFlags) {
    if (!Array.isArray(suList) || suList.length !== 4) return;
    if (S.seats.length !== 4) buildSeats(false);
    var members = S.room ? extractRoomMembers(S.room) : [];
    var memByUid = Object.create(null);
    for (var m = 0; m < members.length; m++) {
      var mu = String(members[m].uid || '');
      if (mu) {
        memByUid[mu] = members[m];
        memByUid[mu.slice(0, 32)] = members[m];
      }
    }
    var selfUid = S.room && S.room.self && S.room.self.uid ? String(S.room.self.uid) : '';
    var selfUidShort = selfUid.slice(0, 32);
    var foundMySeat = -1;
    var aiCur = 0;
    for (var i = 0; i < 4; i++) {
      var st = S.seats[i];
      var uidStr = typeof suList[i] === 'string' ? suList[i] : '';
      var isAi = Array.isArray(aiFlags) ? Boolean(aiFlags[i]) : (uidStr.indexOf('ai_') === 0 || !uidStr);
      var mem = uidStr ? memByUid[uidStr] : null;
      if (selfUid && (uidStr === selfUid || uidStr === selfUidShort)) {
        foundMySeat = i;
      }
      if (mem) {
        st.uid = mem.uid;
        st.origUid = mem.uid;
        st.wasHuman = true;
        st.name = mem.nick || st.name;
        st.origName = st.name;
        st.breed = mem.breed || st.breed;
        if (mem.avatarDataUrl) st.avatar = mem.avatarDataUrl;
      } else if (uidStr && uidStr.indexOf('ai_') !== 0) {
        st.uid = uidStr;
        st.origUid = uidStr;
        st.wasHuman = true;
      } else if (isAi) {
        var prof = AI_PROFILES[aiCur % AI_PROFILES.length];
        aiCur++;
        st.uid = uidStr || ('ai_' + i);
        st.origUid = '';
        st.wasHuman = false;
        st.name = prof.name;
        st.origName = prof.name;
        st.breed = prof.breed;
        st.avatar = '';
      }
    }
    if (foundMySeat >= 0) {
      S.mySeat = foundMySeat;
      S.isStandby = false;
      S.standbyReplaceSeat = -1;
    }
  }

  function applyGuestCopt(payload) {
    if (!payload || S.isStandby || payload.s !== S.mySeat || payload.r !== S.roundNo) return false;
    if (typeof payload.rsq === 'number' && payload.rsq > 0 && S.roomRoundSeq > 0 && payload.rsq !== S.roomRoundSeq) {
      return false;
    }
    var chiList = (payload.ch || []).map(function (p) {
      return [R.codeToId(p[0]), R.codeToId(p[1])];
    });
    var incomingClaimTile = R.codeToId(payload.t);
    var incomingQg = Boolean(payload.qg);
    var prevClaim = S.guestPendingClaim;
    if (!prevClaim || prevClaim.roundNo !== payload.r || prevClaim.fromSeat !== payload.fr ||
        prevClaim.tile !== incomingClaimTile || prevClaim.isQiangGang !== incomingQg) {
      S.claimSeq++;
    }
    S.guestPendingClaim = {
      roundNo: payload.r,
      fromSeat: payload.fr,
      tile: incomingClaimTile,
      isQiangGang: incomingQg,
      opts: {
        hu: Boolean(payload.hu),
        gang: Boolean(payload.gn),
        peng: Boolean(payload.pg),
        chi: chiList
      }
    };
    return true;
  }

  function encodeMeld(m) {
    var tCode = m.type === 'chi' ? 'c'
      : m.type === 'peng' ? 'p'
      : m.type === 'minggang' ? 'mg'
      : m.type === 'angang' ? 'ag' : 'bg';
    return {
      y: tCode,
      t: (m.tiles || []).map(R.idToCode)
    };
  }

  function decodeMeld(raw) {
    var type = raw.y === 'c' ? 'chi'
      : raw.y === 'p' ? 'peng'
      : raw.y === 'mg' ? 'minggang'
      : raw.y === 'ag' ? 'angang' : 'bugang';
    var tiles = (raw.t || []).map(R.codeToId).filter(function (id) { return id >= 0; });
    return { type: type, tiles: tiles };
  }

  function hostSyncPrivateHands(onlySeatIdx, force) {
    if (!S.online || !S.isHost || S.seats.length !== 4) return;
    var start = typeof onlySeatIdx === 'number' ? onlySeatIdx : 0;
    var end = typeof onlySeatIdx === 'number' ? onlySeatIdx : 3;
    for (var s = start; s <= end; s++) {
      var st = S.seats[s];
      if (!st || !st.isHuman || s === S.mySeat) continue;
      var sig = S.roundNo + '|' + S.roomRoundSeq + '|' + st.hand.join(',') + '|' + (st.drawnTile !== null ? st.drawnTile : '');
      if (!force && S.lastSentHands[s] === sig) continue;
      S.lastSentHands[s] = sig;
      var payload = {
        k: 'hand',
        r: S.roundNo,
        rsq: S.roomRoundSeq,
        s: s,
        h: st.hand.map(R.idToCode),
        d: st.drawnTile !== null ? R.idToCode(st.drawnTile) : ''
      };
      sendWire(payload, { toUid: st.uid });
    }
  }

  function hostSyncPublicState(toUid) {
    if (!S.online || !S.isHost || S.seats.length !== 4) return;
    S.stateSeq++;
    var phaseCode = S.phase === 'dingque' ? 'dq'
      : S.phase === 'claim' ? 'cl'
      : S.phase === 'bugang_claim' ? 'bg'
      : S.phase === 'transition' ? 'tr'
      : S.phase === 'end' ? 'end' : 'pl';

    var pub = {
      k: 'pub',
      r: S.roundNo,
      rsq: S.roomRoundSeq,
      seq: S.stateSeq,
      ht: S.hostSessionToken,
      m: S.mode,
      ph: phaseCode,
      dl: S.dealerSeat,
      tn: S.turnSeat,
      wl: S.wall.length,
      ag: S.afterGangDraw ? 1 : 0,
      di: S.doraIndicators.map(R.idToCode),
      rs: S.riichiSticks,
      ls: S.lastDiscard ? S.lastDiscard.seat : -1,
      lt: S.lastDiscard ? R.idToCode(S.lastDiscard.tile) : '',
      su: S.seats.map(function (st) { return String(st.origUid || st.uid || '').slice(0, 32); }),
      sc: S.seats.map(function (st) { return st.score; }),
      dq: S.seats.map(function (st) { return st.voidSuit || ''; }),
      wn: S.seats.map(function (st) { return st.won ? 1 : 0; }),
      hu: S.seats.map(function (st) { return st.huCount || 0; }),
      lk: S.seats.map(function (st) { return st.lockedHu ? 1 : 0; }),
      rc: S.seats.map(function (st) { return st.riichi ? 1 : 0; }),
      ip: S.seats.map(function (st) { return st.ippatsu ? 1 : 0; }),
      tk: S.seats.map(function (st) { return st.aiTakeover ? 1 : 0; }),
      ai: S.seats.map(function (st) { return st.isHuman ? 0 : 1; }),
      hc: S.seats.map(function (st) { return st.hand.length; }),
      ml: S.seats.map(function (st) { return st.melds.map(encodeMeld); }),
      rv: S.seats.map(function (st) { return st.discards.map(R.idToCode); })
    };
    sendWire(pub, toUid ? { toUid: toUid } : undefined);

    // Send tailored claim hints via unicast to any human peer with a pending claim
    if (S.pendingClaims) {
      for (var s = 0; s < 4; s++) {
        var st = S.seats[s];
        if (!st || !st.isHuman || s === S.mySeat) continue;
        if (toUid && st.uid !== toUid) continue;
        var opt = S.pendingClaims.optionsBySeat[s];
        if (opt && !S.pendingClaims.decisionsBySeat[s]) {
          sendWire({
            k: 'copt',
            r: S.roundNo,
            rsq: S.roomRoundSeq,
            s: s,
            fr: S.pendingClaims.fromSeat,
            t: R.idToCode(S.pendingClaims.tile),
            qg: S.pendingClaims.isQiangGang ? 1 : 0,
            hu: opt.hu ? 1 : 0,
            gn: opt.gang ? 1 : 0,
            pg: opt.peng ? 1 : 0,
            ch: opt.chi.map(function (pair) { return [R.idToCode(pair[0]), R.idToCode(pair[1])]; })
          }, { toUid: st.uid });
        }
      }
    }
  }

  function hostBroadcastWinEvent(winSeat, winInfo, isRoundEnd) {
    if (!S.online || !S.isHost) return;
    var st = S.seats[winSeat];
    var bnCodes = [];
    var bnMask = 0;
    var bnHits = 0;
    if (winInfo.bonus && Array.isArray(winInfo.bonus.tiles)) {
      bnHits = winInfo.bonus.hitCount || 0;
      for (var bi = 0; bi < winInfo.bonus.tiles.length; bi++) {
        bnCodes.push(winInfo.bonus.tiles[bi].code);
        if (winInfo.bonus.tiles[bi].hit) bnMask |= (1 << bi);
      }
    }
    sendWire({
      k: 'win',
      r: S.roundNo,
      rsq: S.roomRoundSeq,
      s: winSeat,
      wt: R.idToCode(winInfo.winTile),
      fr: winInfo.fromSeat,
      zm: winInfo.isZimo ? 1 : 0,
      h: winInfo.hand.map(R.idToCode),
      ml: winInfo.melds.map(encodeMeld),
      fk: winInfo.fanRes.fanKeys,
      ft: winInfo.fanRes.totalFan,
      pts: winInfo.fanRes.points,
      bn: bnCodes,
      bm: bnMask,
      bh: bnHits,
      rp: winInfo.riichiPot || 0,
      hc: st.huCount || 0,
      dt: S.seats.map(function (x) { return x.roundDelta; }),
      sc: S.seats.map(function (x) { return x.score; }),
      end: isRoundEnd ? 1 : 0
    });
  }

  function hostBroadcastRoundEndDraw() {
    if (!S.online || !S.isHost) return;
    var tsList = S.chaDaJiao ? S.chaDaJiao.tingSeats : (S.riichiDrawSettle ? S.riichiDrawSettle.tingSeats : []);
    sendWire({
      k: 'draw',
      r: S.roundNo,
      rsq: S.roomRoundSeq,
      dt: S.seats.map(function (x) { return x.roundDelta; }),
      sc: S.seats.map(function (x) { return x.score; }),
      ts: tsList
    });
  }

  function handleWireMessage(payload, meta) {
    if (!payload || typeof payload !== 'object') return;
    var k = payload.k;

    if (!S.online && S.room && !S.userChoseSolo && (k === 'pub' || k === 'hand' || k === 'sb')) {
      resetLocalSessionBeforeOnlineJoin();
      S.online = true;
      $('invite-banner').classList.add('hidden');
      buildSeats(false);
    }

    if (k === 'em') {
      var emSeat = typeof payload.s === 'number' ? payload.s : -1;
      var emObj = EMOTE_MAP[payload.id];
      if (emSeat >= 0 && emSeat < 4 && emObj) {
        showSeatBubble(emSeat, emObj.text);
        Sfx.draw();
      }
      return;
    }

    if (k === 'nr_req' && S.isHost) {
      if (S.phase === 'end') {
        var reqNick = '牌友猫';
        var reqFromUid = meta && typeof meta.fromUid === 'string' ? meta.fromUid : '';
        var reqSeat = typeof payload.s === 'number' ? payload.s : -1;
        if (reqSeat >= 0 && reqSeat < 4 && S.seats[reqSeat] && S.seats[reqSeat].name) {
          reqNick = S.seats[reqSeat].name;
        } else if (reqFromUid) {
          for (var nsi = 0; nsi < S.seats.length; nsi++) {
            if (S.seats[nsi] && S.seats[nsi].uid === reqFromUid && S.seats[nsi].name) {
              reqNick = S.seats[nsi].name;
              break;
            }
          }
          if (reqNick === '牌友猫' && S.room) {
            var rMems = extractRoomMembers(S.room);
            for (var nmi = 0; nmi < rMems.length; nmi++) {
              if (rMems[nmi].uid === reqFromUid && rMems[nmi].nick) {
                reqNick = rMems[nmi].nick;
                break;
              }
            }
          }
        }
        Sfx.draw();
        showToast('🐾 ' + reqNick + ' 催你开下一局啦！', 2800);
        var hostNextBtn = $('btn-settle-next');
        if (hostNextBtn) {
          hostNextBtn.classList.remove('is-nudge-pulse');
          void hostNextBtn.offsetWidth;
          hostNextBtn.classList.add('is-nudge-pulse');
          if (S.nrPulseTimer) window.clearTimeout(S.nrPulseTimer);
          S.nrPulseTimer = window.setTimeout(function () {
            S.nrPulseTimer = null;
            var nb = $('btn-settle-next');
            if (nb) nb.classList.remove('is-nudge-pulse');
          }, 2600);
        }
      }
      return;
    }

    if (k === 'hi' && S.isHost) {
      if (S.seats.length !== 4) return;
      var fromUid = meta && typeof meta.fromUid === 'string' ? meta.fromUid : '';
      if (fromUid) {
        var seatedIdx = -1;
        for (var hs = 0; hs < 4; hs++) {
          if (S.seats[hs] && S.seats[hs].wasHuman && S.seats[hs].origUid === fromUid) {
            seatedIdx = hs;
            break;
          }
        }
        if (seatedIdx >= 0) {
          var hSt = S.seats[seatedIdx];
          var reclaimedFromTakeover = Boolean(hSt.aiTakeover || !hSt.isHuman);
          if (reclaimedFromTakeover) {
            hSt.aiTakeover = false;
            hSt.isHuman = true;
            // Remove from standby list if mistakenly queued
            S.standbyMembers = S.standbyMembers.filter(function (x) { return x.uid !== fromUid; });
            if (S.phase === 'play' && S.turnSeat === seatedIdx && !S.turnBusy) {
              clearAiTimer();
            }
            showSeatBubble(seatedIdx, '🎉 ' + hSt.name + ' 重连归位！', 2400);
          }
          S.lastSentHands[seatedIdx] = null;
          sendWire({
            k: 'hand',
            r: S.roundNo,
            rsq: S.roomRoundSeq,
            s: seatedIdx,
            h: hSt.hand.map(R.idToCode),
            d: hSt.drawnTile !== null ? R.idToCode(hSt.drawnTile) : ''
          }, { toUid: fromUid });
          if (reclaimedFromTakeover) {
            hostSyncPublicState();
            updateRoomHud();
            renderAll();
          } else {
            hostSyncPublicState(fromUid);
          }
        } else {
          var repIdx = -1;
          for (var si = 0; si < S.standbyMembers.length; si++) {
            if (S.standbyMembers[si].uid === fromUid) {
              repIdx = S.standbyMembers[si].replaceSeat;
              break;
            }
          }
          hostUnicastStandby(fromUid, repIdx);
          hostSyncPublicState(fromUid);
        }
      } else {
        hostSyncPrivateHands(undefined, true);
        for (var sj = 0; sj < S.standbyMembers.length; sj++) {
          hostUnicastStandby(S.standbyMembers[sj].uid, S.standbyMembers[sj].replaceSeat);
        }
        hostSyncPublicState();
      }
      return;
    }

    // Host validates guest actions
    if (k === 'act' && S.isHost) {
      if (S.seats.length !== 4 || payload.r !== S.roundNo) return;
      var actSeat = typeof payload.s === 'number' ? payload.s : -1;
      if (actSeat < 0 || actSeat >= 4) return;
      var seatObj = S.seats[actSeat];
      if (!seatObj || !seatObj.isHuman) return;
      if (meta && meta.fromUid && seatObj.uid && meta.fromUid !== seatObj.uid) {
        return; // Anti-spoof verification on v4 relay
      }
      processPlayerAction(actSeat, payload);
      return;
    }

    // Guest receives standby role notice (unicast from Host)
    if (k === 'sb' && !S.isHost) {
      clearAiTimer();
      clearGuestActionInFlight();
      clearGuestHiTimer();
      S.guestSyncedPub = true;
      S.pendingClaims = null;
      S.turnBusy = false;
      S.bufferedCopt = null;
      resetTurnClockAndAutoPlay();
      S.isStandby = true;
      S.standbyReplaceSeat = typeof payload.ai === 'number' ? payload.ai : -1;
      S.mySeat = -1;
      S.guestPendingClaim = null;
      S.selectedHandIdx = -1;
      updateRoomHud();
      renderAll();
      return;
    }

    // Guest receives private hand (unicast via toUid -> authoritative seat assignment!)
    if (k === 'hand' && !S.isHost) {
      if (typeof payload.s !== 'number' || payload.s < 0 || payload.s >= 4) return;
      if (S.seats.length !== 4) buildSeats(false);
      S.isStandby = false;
      S.standbyReplaceSeat = -1;
      S.mySeat = payload.s;
      S.handRoundNo = payload.r || S.roundNo;
      S.handRoundSeq = typeof payload.rsq === 'number' && payload.rsq > 0 ? Math.floor(payload.rsq) : 0;
      var mySt = S.seats[S.mySeat];
      if (!mySt) return;
      mySt.hand = (payload.h || []).map(R.codeToId).filter(function (id) { return id >= 0; });
      mySt.drawnTile = payload.d ? R.codeToId(payload.d) : null;
      if (mySt.drawnTile < 0) mySt.drawnTile = null;
      mySt.handCount = mySt.hand.length;
      S.selectedHandIdx = -1;
      updateRoomHud();
      renderAll();
      return;
    }

    // Guest receives tailored claim options (buffer if arriving slightly ahead of matching pub!)
    if (k === 'copt' && !S.isHost) {
      var coptRsq = typeof payload.rsq === 'number' && payload.rsq > 0 ? Math.floor(payload.rsq) : 0;
      var isAheadOfPub =
        S.seats.length !== 4 ||
        S.mySeat < 0 ||
        (coptRsq > 0 && coptRsq > S.roomRoundSeq) ||
        (typeof payload.r === 'number' && payload.r > S.roundNo) ||
        (S.phase !== 'claim' && S.phase !== 'bugang_claim');
      if (isAheadOfPub) {
        S.bufferedCopt = { payload: payload, receivedAt: Date.now() };
        return;
      }
      if (applyGuestCopt(payload)) {
        renderAll();
      }
      return;
    }

    // Guest receives public table sync
    if (k === 'pub' && !S.isHost) {
      // Ensure no leftover solo host timers/state can ever fire on Guest
      clearAiTimer();
      clearHealTimer();
      S.pendingClaims = null;
      S.turnBusy = false;
      S.guestSyncedPub = true;
      clearGuestHiTimer();

      var incomingToken = typeof payload.ht === 'string' ? payload.ht : '';
      var hostReloaded = Boolean(incomingToken && S.knownHostToken && incomingToken !== S.knownHostToken);
      if (incomingToken) S.knownHostToken = incomingToken;

      var incomingRsq = typeof payload.rsq === 'number' && payload.rsq > 0 ? Math.floor(payload.rsq) : 0;
      if (
        !hostReloaded &&
        typeof payload.seq === 'number' &&
        payload.r === S.roundNo &&
        (incomingRsq === 0 || incomingRsq === S.roomRoundSeq) &&
        payload.seq < S.stateSeq
      ) {
        return;
      }

      var prevMode = S.mode;
      var nextMode = R.normalizeMode(payload.m);
      var prevSeq = S.stateSeq;
      var isNewRound =
        hostReloaded ||
        (incomingRsq > 0 && incomingRsq !== S.roomRoundSeq) ||
        payload.r !== S.roundNo ||
        nextMode !== prevMode;

      S.roundNo = payload.r;
      if (incomingRsq > 0) {
        S.roomRoundSeq = incomingRsq;
      } else if (isNewRound) {
        S.roomRoundSeq = payload.r || 1;
      }
      S.stateSeq = payload.seq || 0;
      if (isNewRound || S.stateSeq !== prevSeq) {
        clearGuestActionInFlight();
      }
      S.mode = nextMode;
      S.dealerSeat = payload.dl || 0;
      S.turnSeat = payload.tn || 0;
      S.wallCount = payload.wl || 0;
      S.afterGangDraw = Boolean(payload.ag);
      S.doraIndicators = Array.isArray(payload.di)
        ? payload.di.map(R.codeToId).filter(function (id) { return id >= 0; })
        : [];
      S.riichiSticks = typeof payload.rs === 'number' ? payload.rs : 0;
      S.phase = payload.ph === 'dq' ? 'dingque'
        : payload.ph === 'cl' ? 'claim'
        : payload.ph === 'bg' ? 'bugang_claim'
        : payload.ph === 'tr' ? 'transition'
        : payload.ph === 'end' ? 'end' : 'play';
      S.lastDiscard = payload.ls >= 0 && payload.lt
        ? { seat: payload.ls, tile: R.codeToId(payload.lt) }
        : null;

      if (S.seats.length !== 4) buildSeats(false);

      if (isNewRound) {
        resetTurnClockAndAutoPlay();
        var hasFreshHand = !S.isStandby && S.mySeat >= 0 && S.seats[S.mySeat] && (
          incomingRsq > 0
            ? (S.handRoundSeq === incomingRsq)
            : (S.handRoundNo === payload.r && nextMode === prevMode)
        );
        var savedHand = hasFreshHand ? S.seats[S.mySeat].hand.slice() : [];
        var savedDrawn = hasFreshHand ? S.seats[S.mySeat].drawnTile : null;
        var savedSeat = S.mySeat;
        buildSeats(true);
        if (Array.isArray(payload.su) && payload.su.length === 4) {
          applyHostSeatMap(payload.su, payload.ai);
        } else if (hasFreshHand && savedSeat >= 0 && savedSeat < 4) {
          S.mySeat = savedSeat;
        }
        if (hasFreshHand && savedHand.length > 0 && S.mySeat >= 0 && S.seats[S.mySeat]) {
          S.seats[S.mySeat].hand = savedHand;
          S.seats[S.mySeat].drawnTile = savedDrawn;
        }
        S.winners = [];
        S.chaDaJiao = null;
        S.riichiDrawSettle = null;
        S.riichiSelecting = false;
        S.settlePeeking = false;
        S.lbRoundSeq++;
        S.lbSubmittedRoundToken = '';
        S.lbLastSubmit = null;
        clearNrReqUi(true);
        hideModal('settle-modal');
      } else {
        if (Array.isArray(payload.su) && payload.su.length === 4) {
          applyHostSeatMap(payload.su, payload.ai);
        }
        if (S.phase === 'end') {
          resetTurnClockAndAutoPlay();
        }
      }

      if (S.phase !== 'claim' && S.phase !== 'bugang_claim') {
        S.guestPendingClaim = null;
      }

      for (var i = 0; i < 4; i++) {
        var st = S.seats[i];
        if (!st) continue;
        var prevVoid = st.voidSuit;
        if (Array.isArray(payload.sc)) st.score = payload.sc[i];
        if (Array.isArray(payload.dq)) st.voidSuit = payload.dq[i] || null;
        if (i === S.mySeat && st.voidSuit && st.voidSuit !== prevVoid && st.hand.length > 0) {
          st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
        }
        if (Array.isArray(payload.wn)) st.won = Boolean(payload.wn[i]);
        if (Array.isArray(payload.hu)) st.huCount = payload.hu[i] || 0;
        if (Array.isArray(payload.lk)) st.lockedHu = Boolean(payload.lk[i]);
        if (Array.isArray(payload.rc)) st.riichi = Boolean(payload.rc[i]);
        if (Array.isArray(payload.ip)) st.ippatsu = Boolean(payload.ip[i]);
        if (Array.isArray(payload.tk)) st.aiTakeover = Boolean(payload.tk[i]);
        if (Array.isArray(payload.ai)) st.isHuman = !payload.ai[i];
        if (Array.isArray(payload.hc)) st.handCount = payload.hc[i];
        if (Array.isArray(payload.ml)) st.melds = (payload.ml[i] || []).map(decodeMeld);
        if (Array.isArray(payload.rv)) st.discards = (payload.rv[i] || []).map(R.codeToId).filter(function (id) { return id >= 0; });
      }

      // Apply buffered copt if it arrived right before this pub!
      if ((S.phase === 'claim' || S.phase === 'bugang_claim') && S.bufferedCopt) {
        var bufAge = Date.now() - S.bufferedCopt.receivedAt;
        if (bufAge < 15000 && applyGuestCopt(S.bufferedCopt.payload)) {
          S.bufferedCopt = null;
        } else if (bufAge >= 15000 || S.bufferedCopt.payload.r < S.roundNo ||
            (S.bufferedCopt.payload.rsq && S.bufferedCopt.payload.rsq < S.roomRoundSeq)) {
          S.bufferedCopt = null;
        }
      }

      updateRoomHud();
      syncModeTabsUi();
      renderAll();
      return;
    }

    // Guest receives win reveal
    if (k === 'win' && !S.isHost) {
      clearGuestActionInFlight();
      if (S.seats.length !== 4) return;
      var ws = payload.s;
      if (typeof ws !== 'number' || ws < 0 || ws >= 4 || !S.seats[ws]) return;
      var wTile = R.codeToId(payload.wt);
      var fans = (payload.fk || []).map(function (fk) {
        return { key: fk, label: R.FAN_LABELS[fk] || fk, fan: 1 };
      });
      var bnObj = null;
      if (Array.isArray(payload.bn) && payload.bn.length > 0) {
        var bMask = payload.bm || 0;
        bnObj = {
          hitCount: payload.bh || 0,
          tiles: payload.bn.map(function (code, idx) {
            return { tile: R.codeToId(code), code: code, hit: Boolean(bMask & (1 << idx)) };
          })
        };
      }
      var info = {
        seat: ws,
        winTile: wTile,
        fromSeat: payload.fr,
        isZimo: Boolean(payload.zm),
        hand: (payload.h || []).map(R.codeToId),
        melds: (payload.ml || []).map(decodeMeld),
        bonus: bnObj,
        riichiPot: payload.rp || 0,
        huIndex: payload.hc || 1,
        fanRes: { totalFan: payload.ft || 1, fans: fans, points: payload.pts || 100 }
      };
      if (S.mode === 'xueliu') {
        S.seats[ws].huCount = payload.hc || ((S.seats[ws].huCount || 0) + 1);
        S.seats[ws].lockedHu = true;
      } else {
        S.seats[ws].won = true;
      }
      S.seats[ws].winInfo = info;
      for (var j = 0; j < 4; j++) {
        if (Array.isArray(payload.dt)) S.seats[j].roundDelta = payload.dt[j];
        if (Array.isArray(payload.sc)) S.seats[j].score = payload.sc[j];
      }
      S.winners.push(info);
      Sfx.hu();
      var flashMain = info.isZimo
        ? (S.mode === 'xueliu' ? '自摸×' + info.huIndex + '!' : '自摸!')
        : (S.mode === 'riichi' ? '荣和!' : (S.mode === 'xueliu' ? '胡×' + info.huIndex + '!' : '胡!'));
      showActionFlash(flashMain, S.seats[ws].name + ' · ' + info.fanRes.totalFan + '番');
      if (payload.end) {
        if (typeof payload.rsq === 'number' && payload.rsq > 0) {
          S.roomRoundSeq = Math.floor(payload.rsq);
        }
        S.phase = 'end';
        resetTurnClockAndAutoPlay();
        recordLocalResult();
        openSettlementModal();
      }
      renderAll();
      return;
    }

    if (k === 'draw' && !S.isHost) {
      clearGuestActionInFlight();
      if (S.seats.length !== 4) return;
      if (typeof payload.rsq === 'number' && payload.rsq > 0) {
        S.roomRoundSeq = Math.floor(payload.rsq);
      }
      S.phase = 'end';
      resetTurnClockAndAutoPlay();
      for (var d = 0; d < 4; d++) {
        if (Array.isArray(payload.dt)) S.seats[d].roundDelta = payload.dt[d];
        if (Array.isArray(payload.sc)) S.seats[d].score = payload.sc[d];
      }
      if (R.isSichuanFamily(S.mode)) {
        S.chaDaJiao = { tingSeats: payload.ts || [], deltas: payload.dt, details: [] };
      } else if (S.mode === 'riichi') {
        S.riichiDrawSettle = { tingSeats: payload.ts || [], deltas: payload.dt };
      }
      recordLocalResult();
      openSettlementModal();
      renderAll();
    }
  }

  // ========================================================================= Core Authoritative Game Loop (Host / Solo)

  function getActiveSeats() {
    var out = [];
    for (var i = 0; i < 4; i++) {
      if (!seatLeftTable(S.seats[i])) out.push(i);
    }
    return out;
  }

  function nextActiveSeat(fromSeat) {
    for (var step = 1; step <= 4; step++) {
      var cand = (fromSeat + step) % 4;
      if (!seatLeftTable(S.seats[cand])) return cand;
    }
    return fromSeat;
  }

  function computeVisibleCounts(viewerSeat) {
    var counts = new Array(34);
    for (var i = 0; i < 34; i++) counts[i] = 0;
    for (var s = 0; s < 4; s++) {
      var st = S.seats[s];
      for (var d = 0; d < st.discards.length; d++) counts[st.discards[d]]++;
      for (var m = 0; m < st.melds.length; m++) {
        var mt = st.melds[m].tiles;
        for (var j = 0; j < mt.length; j++) counts[mt[j]]++;
      }
      if (Array.isArray(st.huTiles)) {
        for (var ht = 0; ht < st.huTiles.length; ht++) counts[st.huTiles[ht]]++;
      }
    }
    for (var di = 0; di < S.doraIndicators.length; di++) {
      if (S.doraIndicators[di] >= 0 && S.doraIndicators[di] < 34) counts[S.doraIndicators[di]]++;
    }
    if (viewerSeat >= 0 && S.seats[viewerSeat]) {
      var hand = S.seats[viewerSeat].hand;
      for (var h = 0; h < hand.length; h++) counts[hand[h]]++;
    }
    return counts;
  }

  function computeSafeTiles() {
    var safe = Object.create(null);
    for (var s = 0; s < 4; s++) {
      var dis = S.seats[s].discards;
      for (var i = 0; i < dis.length; i++) safe[dis[i]] = true;
    }
    return safe;
  }

  function getAiDelay() {
    var anyHumanActive = false;
    for (var i = 0; i < 4; i++) {
      if (S.seats[i].isHuman && !seatLeftTable(S.seats[i])) anyHumanActive = true;
    }
    return anyHumanActive ? 540 : 240;
  }

  function startNewRound(nextMode, keepScores, opts) {
    clearAiTimer();
    clearHealTimer();
    clearGuestActionInFlight();
    clearGuestHiTimer();
    resetTurnClockAndAutoPlay();
    S.turnBusy = false;
    S.bufferedCopt = null;
    S.lastSentHands = [null, null, null, null];

    var prevMode = S.mode;
    if (nextMode) S.mode = R.normalizeMode(nextMode);
    var modeChanged = prevMode !== S.mode;
    var keepRoundNo = Boolean(opts && opts.keepRoundNo && !modeChanged);
    if (!keepRoundNo) {
      S.roundNo = (keepScores && !modeChanged) ? S.roundNo + 1 : 1;
    }
    S.roomRoundSeq = (Number(S.roomRoundSeq) || 0) + 1;
    if (!keepScores || modeChanged) {
      S.dealerSeat = 0;
      S.riichiSticks = 0;
    }
    if (S.mode !== 'riichi') {
      S.riichiSticks = 0;
    }
    buildSeats(Boolean(keepScores && !modeChanged));

    S.wall = R.createWall(S.mode);
    S.doraIndicators = [];
    if (S.mode === 'riichi' && S.wall.length > 0) {
      S.doraIndicators.push(S.wall.shift()); // Flip 1 initial Dora indicator from tail of wall
    }
    S.wallCount = S.wall.length;
    S.lastDiscard = null;
    S.pendingClaims = null;
    S.guestPendingClaim = null;
    S.afterGangDraw = false;
    S.firstTurnFlags = [true, true, true, true];
    S.dealerFirstDiscard = true;
    S.winners = [];
    S.chaDaJiao = null;
    S.riichiDrawSettle = null;
    S.riichiSelecting = false;
    S.selectedHandIdx = -1;
    S.tingPopoverOpen = false;
    S.emotePopoverOpen = false;
    S.chiPickerOpen = false;
    S.settlePeeking = false;
    S.lbRoundSeq++;
    S.lbSubmittedRoundToken = '';
    S.lbLastSubmit = null;
    clearNrReqUi(true);
    hideModal('settle-modal');
    hideModal('mode-modal');
    $('btn-reopen-settle').classList.add('hidden');

    // Deal 13 tiles to each of the 4 cats
    for (var s = 0; s < 4; s++) {
      var dealt = [];
      for (var c = 0; c < 13; c++) dealt.push(S.wall.pop());
      S.seats[s].hand = R.sortHand(dealt, S.mode, null);
      S.seats[s].handCount = S.seats[s].hand.length;
      S.seats[s].drawnTile = null;
    }
    S.wallCount = S.wall.length;
    S.turnSeat = S.dealerSeat;

    syncModeTabsUi();
    saveStorage();

    if (R.isSichuanFamily(S.mode)) {
      S.phase = 'dingque';
      for (var a = 0; a < 4; a++) {
        if (!S.seats[a].isHuman) {
          S.seats[a].voidSuit = R.chooseAiDingque(S.seats[a].hand);
          S.seats[a].hand = R.sortHand(S.seats[a].hand, S.mode, S.seats[a].voidSuit);
        }
      }
      hostSyncPrivateHands(undefined, true);
      hostSyncPublicState();
      renderAll();
    } else {
      // Coalesce initial deal + dealer draw into a single private-hand + pub sync!
      S.phase = 'play';
      beginTurnDraw(S.dealerSeat, false);
    }
  }

  function applyDingque(seatIdx, suit) {
    if (S.online && !S.isHost) return;
    if (S.phase !== 'dingque' || S.seats.length !== 4) return;
    if (suit !== 'w' && suit !== 't' && suit !== 'b') return;
    var st = S.seats[seatIdx];
    if (!st || st.voidSuit) return;
    st.voidSuit = suit;
    st.hand = R.sortHand(st.hand, S.mode, suit);
    // Guest sorts its own hand locally upon receiving pub.dq, so avoid resending unchanged 13 tiles!
    S.lastSentHands[seatIdx] = S.roundNo + '|' + S.roomRoundSeq + '|' + st.hand.join(',') + '|' + (st.drawnTile !== null ? st.drawnTile : '');
    Sfx.clack();
    showSeatBubble(seatIdx, '定缺 ' + SUIT_FULL[suit] + '！', 1800);

    var allDone = true;
    for (var i = 0; i < 4; i++) {
      if (!S.seats[i].voidSuit) allDone = false;
    }

    if (allDone) {
      // Coalesce final dingque + dealer turn draw into ONE sync burst!
      S.phase = 'play';
      S.turnBusy = false;
      beginTurnDraw(S.dealerSeat, false);
    } else {
      hostSyncPublicState();
      renderAll();
    }
  }

  function beginTurnDraw(seatIdx, isGangReplacement) {
    if (!S.isHost) return;
    if (S.phase === 'end' || S.seats.length !== 4) return;
    clearHealTimer();
    S.turnBusy = false;

    if (S.mode === 'sichuan' && (S.winners.length >= 3 || getActiveSeats().length <= 1)) {
      concludeRound(S.winners.length > 0 ? S.winners[0].seat : (S.dealerSeat + 1) % 4);
      return;
    }

    if (getActiveSeats().length === 0 || S.wall.length === 0) {
      finishWallExhaustion();
      return;
    }

    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st)) {
      beginTurnDraw(nextActiveSeat(seatIdx), false);
      return;
    }

    S.phase = 'play';
    S.turnSeat = seatIdx;
    S.playTurnSeq++;
    S.pendingClaims = null;
    S.afterGangDraw = Boolean(isGangReplacement);
    S.riichiSelecting = false;
    S.selectedHandIdx = -1;
    S.chiPickerOpen = false;

    var drawn = S.wall.pop();
    S.wallCount = S.wall.length;
    st.hand.push(drawn);
    st.drawnTile = drawn;
    st.handCount = st.hand.length;

    Sfx.draw();
    hostSyncPrivateHands();
    hostSyncPublicState();
    renderAll();

    var selfOpts = R.getSelfTurnActions(st.hand, st.melds, buildSelfTurnCtx(seatIdx));

    if (!st.isHuman) {
      clearAiTimer();
      S.aiTimer = window.setTimeout(function () {
        runAiSelfTurn(seatIdx, selfOpts);
      }, getAiDelay());
    } else {
      if (seatIdx === S.mySeat && (selfOpts.zimo || selfOpts.canRiichi)) {
        Sfx.ting();
      }
      // In Riichi: if ANY human player (Host OR Guest!) already declared Riichi and drew a non-winning tile
      // with no legal Ankan, Host auto-tsumogiris smoothly in 560ms instead of stalling Guest for 23s!
      if (S.mode === 'riichi' && st.riichi && !selfOpts.zimo && selfOpts.angang.length === 0) {
        clearAiTimer();
        var autoSeat = seatIdx;
        var autoTile = drawn;
        S.aiTimer = window.setTimeout(function () {
          if (canExecuteActiveTurnAction(autoSeat) &&
              S.seats[autoSeat] && S.seats[autoSeat].riichi &&
              S.seats[autoSeat].drawnTile === autoTile) {
            executeDiscard(autoSeat, autoTile);
          }
        }, 560);
      } else if (seatIdx === S.mySeat && S.mode === 'xueliu' && st.lockedHu && !selfOpts.zimo && selfOpts.angang.length === 0 && selfOpts.bugang.length === 0) {
        // Pre-select the newly drawn tile for quick 1-click discard in locked Xueliu
        S.selectedHandIdx = st.hand.length - 1;
        renderSelfHandAndControls();
      }
    }
  }

  function runAiSelfTurn(seatIdx, selfOpts) {
    if (!canExecuteActiveTurnAction(seatIdx)) return;
    var st = S.seats[seatIdx];
    var ctx = buildModeCtx(seatIdx, {
      visibleCounts: computeVisibleCounts(seatIdx),
      safeTiles: computeSafeTiles(),
      dangerLevel: S.aiStyle === 'casual' ? 0 : computeDangerLevel(seatIdx)
    });
    var decision = R.chooseAiSelfAction(st.hand, st.melds, selfOpts, ctx);

    if (decision.action === 'zimo') {
      executeSelfHu(seatIdx);
      return;
    }
    if (decision.action === 'riichi') {
      executeRiichi(seatIdx, decision.tile);
      return;
    }
    if (decision.action === 'angang') {
      executeAnGang(seatIdx, decision.tile);
      return;
    }
    if (decision.action === 'bugang') {
      executeBuGang(seatIdx, decision.tile);
      return;
    }

    var disTile = R.chooseAiDiscard(st.hand, st.melds, ctx);
    executeDiscard(seatIdx, disTile);
  }

  function computeDangerLevel(selfSeat) {
    var maxMelds = 0;
    var anyRiichi = false;
    for (var s = 0; s < 4; s++) {
      if (s === selfSeat || seatLeftTable(S.seats[s])) continue;
      if (S.seats[s].melds.length > maxMelds) maxMelds = S.seats[s].melds.length;
      if (S.seats[s].riichi) anyRiichi = true;
    }
    if (anyRiichi || S.wall.length < 20) return 2;
    if (maxMelds >= 2) return 1.5;
    return 0;
  }

  function executeRiichi(seatIdx, tileId) {
    if (S.mode !== 'riichi' || !canExecuteActiveTurnAction(seatIdx)) return;
    var st = S.seats[seatIdx];
    if (!st || st.riichi || st.score < 1000 || S.wall.length < 4) return;
    var validDiscards = R.getRiichiDiscardOptions(st.hand, st.melds, buildModeCtx(seatIdx));
    if (validDiscards.indexOf(tileId) < 0) return;

    st.score -= 1000;
    st.roundDelta -= 1000;
    S.riichiSticks++;
    st.riichi = true;
    st.ippatsu = true;
    S.riichiSelecting = false;

    Sfx.ting();
    Sfx.call();
    showActionFlash('立直!', st.name + ' · 供托 1000 点');
    showSeatBubble(seatIdx, '立直！一发必中喵~', 2400);
    if (seatIdx === S.mySeat) petReact('cheer', 2000);

    executeDiscard(seatIdx, tileId, { keepIppatsu: true });
  }

  function executeDiscard(seatIdx, tileId, opts) {
    if (!canExecuteActiveTurnAction(seatIdx)) return;
    var st = S.seats[seatIdx];
    // Enforce locked-hand discard rule in Xueliu & Riichi
    if ((S.mode === 'xueliu' && st.lockedHu) || (S.mode === 'riichi' && st.riichi && !(opts && opts.keepIppatsu))) {
      if (st.drawnTile !== null && tileId !== st.drawnTile) {
        if (seatIdx === S.mySeat) {
          showToast(S.mode === 'xueliu' ? '🌊 血流已胡锁定手牌，只能打出刚摸到的牌喵~' : '⛩️ 立直状态锁定手牌，只能模切刚摸到的牌喵~', 2000);
        }
        return;
      }
    }
    var idx = st.hand.lastIndexOf(tileId);
    if (idx < 0) return;

    // Lock turn immediately before any mutations or delayed transitions
    S.turnBusy = true;
    clearAiTimer();

    st.hand.splice(idx, 1);
    st.drawnTile = null;
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.discards.push(tileId);

    // Clear this seat's own Ippatsu after they complete a subsequent discard
    if (S.mode === 'riichi' && st.riichi && !(opts && opts.keepIppatsu)) {
      st.ippatsu = false;
    }

    var wasDealerFirst = (seatIdx === S.dealerSeat && S.dealerFirstDiscard);
    if (seatIdx === S.dealerSeat) S.dealerFirstDiscard = false;
    S.firstTurnFlags[seatIdx] = false;
    S.afterGangDraw = false;
    S.riichiSelecting = false;
    S.lastDiscard = { seat: seatIdx, tile: tileId, wasDealerFirst: wasDealerFirst };
    S.selectedHandIdx = -1;
    S.chiPickerOpen = false;

    Sfx.clack();

    // Check claims from all other active seats
    var optionsBySeat = Object.create(null);
    var anyClaim = false;
    for (var s = 0; s < 4; s++) {
      if (s === seatIdx || seatLeftTable(S.seats[s])) continue;
      var cOpts = R.getCallOptions(
        S.seats[s].hand,
        S.seats[s].melds,
        tileId,
        seatIdx,
        s,
        S.mode,
        S.seats[s].voidSuit,
        S.wall.length,
        buildModeCtx(s)
      );
      if (cOpts.hu || cOpts.gang || cOpts.peng || cOpts.chi.length > 0) {
        optionsBySeat[s] = cOpts;
        anyClaim = true;
      } else if (S.mode === 'riichi' && s === S.mySeat && cOpts.furitenBlocked) {
        showToast('⛩️ 振听状态无法荣和 ' + R.getTileShort(tileId) + '，需自摸胡牌喵~', 2200);
      } else if (S.mode === 'riichi' && s === S.mySeat && cOpts.noYakuBlocked) {
        showToast('⛩️ 无役无法荣和 ' + R.getTileShort(tileId) + '（需立直/断幺九/役牌等）', 2200);
      }
    }

    if (!anyClaim) {
      S.phase = 'transition';
      hostSyncPrivateHands(seatIdx);
      hostSyncPublicState();
      renderAll();
      clearAiTimer();
      S.aiTimer = window.setTimeout(function () {
        beginTurnDraw(nextActiveSeat(seatIdx), false);
      }, 240);
      return;
    }

    // Enter Claim phase
    S.phase = 'claim';
    S.turnBusy = false;
    S.claimSeq++;
    S.pendingClaims = {
      fromSeat: seatIdx,
      tile: tileId,
      isQiangGang: false,
      wasDealerFirst: wasDealerFirst,
      optionsBySeat: optionsBySeat,
      decisionsBySeat: Object.create(null)
    };

    var waitingHumans = false;
    for (var c = 0; c < 4; c++) {
      if (!optionsBySeat[c]) continue;
      if (!S.seats[c].isHuman) {
        var aiDec = R.chooseAiClaim(
          S.seats[c].hand,
          S.seats[c].melds,
          optionsBySeat[c],
          tileId,
          buildModeCtx(c, {
            visibleCounts: computeVisibleCounts(c),
            safeTiles: computeSafeTiles(),
            dangerLevel: S.aiStyle === 'casual' ? 0 : computeDangerLevel(c)
          })
        );
        if (S.aiStyle === 'casual' && aiDec && (aiDec.action === 'peng' || aiDec.action === 'chi') && Math.random() < 0.35) {
          aiDec = { action: 'pass' };
        }
        S.pendingClaims.decisionsBySeat[c] = aiDec;
      } else {
        waitingHumans = true;
      }
    }

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    if (!waitingHumans) {
      clearAiTimer();
      S.aiTimer = window.setTimeout(resolvePendingClaims, 290);
    } else if (optionsBySeat[S.mySeat] && optionsBySeat[S.mySeat].hu) {
      Sfx.ting();
    }
  }

  function recoverFromFailedClaim(fromSeat) {
    S.pendingClaims = null;
    S.phase = 'transition';
    S.turnBusy = true;
    hostSyncPublicState();
    renderAll();
    clearAiTimer();
    S.aiTimer = window.setTimeout(function () {
      beginTurnDraw(nextActiveSeat(fromSeat), false);
    }, 180);
  }

  function submitClaimDecision(seatIdx, decision) {
    if (S.online && !S.isHost) return;
    if (S.phase !== 'claim' && S.phase !== 'bugang_claim') return;
    if (typeof seatIdx !== 'number' || seatIdx < 0 || seatIdx >= 4) return;
    if (!S.pendingClaims || !S.pendingClaims.optionsBySeat[seatIdx]) return;
    if (S.pendingClaims.decisionsBySeat[seatIdx]) return;

    // Strictly validate decision against legal optionsBySeat[seatIdx]; fallback to 'pass' if invalid/spoofed
    var opt = S.pendingClaims.optionsBySeat[seatIdx];
    var isQg = Boolean(S.pendingClaims.isQiangGang);
    var act = decision && typeof decision.action === 'string' ? decision.action : 'pass';
    var validated = { action: 'pass' };

    if (act === 'hu' && opt.hu) {
      validated = { action: 'hu' };
    } else if (!isQg && act === 'gang' && opt.gang) {
      validated = { action: 'gang' };
    } else if (!isQg && act === 'peng' && opt.peng) {
      validated = { action: 'peng' };
    } else if (!isQg && act === 'chi' && Array.isArray(opt.chi) && opt.chi.length > 0) {
      var rawCombo = decision && Array.isArray(decision.combo) && decision.combo.length === 2 ? decision.combo : null;
      if (rawCombo) {
        var r0 = Number(rawCombo[0]);
        var r1 = Number(rawCombo[1]);
        for (var ci = 0; ci < opt.chi.length; ci++) {
          var pair = opt.chi[ci];
          if ((pair[0] === r0 && pair[1] === r1) || (pair[0] === r1 && pair[1] === r0)) {
            validated = { action: 'chi', combo: [pair[0], pair[1]] };
            break;
          }
        }
      }
    }

    S.pendingClaims.decisionsBySeat[seatIdx] = validated;
    S.chiPickerOpen = false;

    var allDecided = true;
    for (var s = 0; s < 4; s++) {
      if (S.pendingClaims.optionsBySeat[s] && !S.pendingClaims.decisionsBySeat[s]) {
        allDecided = false;
        break;
      }
    }
    if (allDecided) {
      resolvePendingClaims();
    } else {
      renderAll();
    }
  }

  function resolvePendingClaims() {
    if (S.online && !S.isHost) return;
    var pc = S.pendingClaims;
    if (!pc) return;
    S.pendingClaims = null;
    clearAiTimer();

    var fromSeat = pc.fromSeat;
    var tileId = pc.tile;
    var isQiangGang = pc.isQiangGang;

    var huWinners = [];
    for (var step = 1; step <= 3; step++) {
      var s = (fromSeat + step) % 4;
      var dec = pc.decisionsBySeat[s];
      if (dec && dec.action === 'hu') {
        huWinners.push(s);
      }
    }

    if (huWinners.length > 0) {
      // Sichuan & Xueliu: 一炮多响! Other modes: 截胡 (closest seat wins).
      var finalWinners = R.isSichuanFamily(S.mode) ? huWinners : [huWinners[0]];
      executeDiscardHu(finalWinners, fromSeat, tileId, isQiangGang, pc.wasDealerFirst);
      return;
    }

    if (isQiangGang) {
      completeBuGangAfterNoRob(fromSeat, tileId);
      return;
    }

    var gangSeat = -1;
    var pengSeat = -1;
    var chiSeat = -1;
    var chiCombo = null;

    for (var k = 1; k <= 3; k++) {
      var cs = (fromSeat + k) % 4;
      var d = pc.decisionsBySeat[cs];
      if (!d) continue;
      if (d.action === 'gang' && gangSeat < 0) gangSeat = cs;
      else if (d.action === 'peng' && pengSeat < 0) pengSeat = cs;
      else if (d.action === 'chi' && chiSeat < 0) {
        chiSeat = cs;
        chiCombo = d.combo;
      }
    }

    if (gangSeat >= 0) {
      executeMingGang(gangSeat, fromSeat, tileId);
      return;
    }
    if (pengSeat >= 0) {
      executePeng(pengSeat, fromSeat, tileId);
      return;
    }
    if (chiSeat >= 0 && chiCombo) {
      executeChi(chiSeat, fromSeat, tileId, chiCombo);
      return;
    }

    S.phase = 'transition';
    S.turnBusy = true;
    hostSyncPublicState();
    renderAll();
    clearAiTimer();
    S.aiTimer = window.setTimeout(function () {
      beginTurnDraw(nextActiveSeat(fromSeat), false);
    }, 180);
  }

  function popLastDiscard(fromSeat, tileId) {
    var arr = S.seats[fromSeat].discards;
    if (arr.length > 0 && arr[arr.length - 1] === tileId) {
      arr.pop();
    }
    S.lastDiscard = null;
  }

  function executePeng(seatIdx, fromSeat, tileId) {
    if (S.online && !S.isHost) return;
    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st)) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    // Pre-validate 2 copies exist BEFORE mutating hand/melds
    var avail = 0;
    for (var p = 0; p < st.hand.length; p++) {
      if (st.hand[p] === tileId) avail++;
    }
    if (avail < 2) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    var removed = 0;
    for (var i = st.hand.length - 1; i >= 0 && removed < 2; i--) {
      if (st.hand[i] === tileId) {
        st.hand.splice(i, 1);
        removed++;
      }
    }
    popLastDiscard(fromSeat, tileId);
    st.melds.push({ type: 'peng', tiles: [tileId, tileId, tileId], fromSeat: fromSeat });
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.drawnTile = null;
    S.firstTurnFlags[seatIdx] = false;
    S.dealerFirstDiscard = false;
    clearAllIppatsu();

    S.phase = 'play';
    S.turnBusy = false;
    S.turnSeat = seatIdx;
    S.playTurnSeq++;
    Sfx.call();
    showActionFlash('碰!', st.name + ' · ' + R.getTileLabel(tileId));
    showSeatBubble(seatIdx, '碰！' + R.getTileShort(tileId), 1600);
    if (seatIdx === S.mySeat) petReact('wave', 1500);

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    if (!st.isHuman) {
      clearAiTimer();
      S.aiTimer = window.setTimeout(function () {
        if (!canExecuteActiveTurnAction(seatIdx)) return;
        var disTile = R.chooseAiDiscard(st.hand, st.melds, buildModeCtx(seatIdx, {
          visibleCounts: computeVisibleCounts(seatIdx),
          safeTiles: computeSafeTiles(),
          dangerLevel: computeDangerLevel(seatIdx)
        }));
        executeDiscard(seatIdx, disTile);
      }, getAiDelay());
    }
  }

  function executeChi(seatIdx, fromSeat, tileId, combo) {
    if (S.online && !S.isHost) return;
    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st) || !Array.isArray(combo) || combo.length !== 2) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    // Pre-validate both tiles exist in hand BEFORE mutating hand/melds
    var c0 = combo[0];
    var c1 = combo[1];
    var idx0 = st.hand.indexOf(c0);
    var idx1 = c0 === c1 ? st.hand.indexOf(c1, idx0 + 1) : st.hand.indexOf(c1);
    if (idx0 < 0 || idx1 < 0) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    st.hand.splice(Math.max(idx0, idx1), 1);
    st.hand.splice(Math.min(idx0, idx1), 1);

    popLastDiscard(fromSeat, tileId);
    var seq = [c0, c1, tileId].sort(function (a, b) { return a - b; });
    st.melds.push({ type: 'chi', tiles: seq, fromSeat: fromSeat });
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.drawnTile = null;
    S.firstTurnFlags[seatIdx] = false;
    S.dealerFirstDiscard = false;
    clearAllIppatsu();

    S.phase = 'play';
    S.turnBusy = false;
    S.turnSeat = seatIdx;
    S.playTurnSeq++;
    Sfx.call();
    showActionFlash('吃!', st.name + ' · ' + seq.map(R.getTileShort).join(''));
    showSeatBubble(seatIdx, '吃！', 1500);

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    if (!st.isHuman) {
      clearAiTimer();
      S.aiTimer = window.setTimeout(function () {
        if (!canExecuteActiveTurnAction(seatIdx)) return;
        var disTile = R.chooseAiDiscard(st.hand, st.melds, buildModeCtx(seatIdx, {
          visibleCounts: computeVisibleCounts(seatIdx),
          safeTiles: computeSafeTiles(),
          dangerLevel: computeDangerLevel(seatIdx)
        }));
        executeDiscard(seatIdx, disTile);
      }, getAiDelay());
    }
  }

  function applySichuanGangTransfer(gangerSeat, fromSeat, perOpponentAmt, label) {
    if (!R.isSichuanFamily(S.mode)) return;
    var totalGain = 0;
    if (fromSeat >= 0) {
      S.seats[fromSeat].score -= perOpponentAmt;
      S.seats[fromSeat].roundDelta -= perOpponentAmt;
      S.seats[gangerSeat].score += perOpponentAmt;
      S.seats[gangerSeat].roundDelta += perOpponentAmt;
      totalGain = perOpponentAmt;
    } else {
      for (var s = 0; s < 4; s++) {
        if (s === gangerSeat || seatLeftTable(S.seats[s])) continue;
        S.seats[s].score -= perOpponentAmt;
        S.seats[s].roundDelta -= perOpponentAmt;
        totalGain += perOpponentAmt;
      }
      S.seats[gangerSeat].score += totalGain;
      S.seats[gangerSeat].roundDelta += totalGain;
    }
    showToast(S.seats[gangerSeat].name + ' ' + label + ' +' + totalGain + '分', 1800);
  }

  function executeMingGang(seatIdx, fromSeat, tileId) {
    if (S.online && !S.isHost) return;
    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st) || S.wall.length === 0) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    var avail = 0;
    for (var p = 0; p < st.hand.length; p++) {
      if (st.hand[p] === tileId) avail++;
    }
    if (avail < 3) {
      recoverFromFailedClaim(fromSeat);
      return;
    }
    var removed = 0;
    for (var i = st.hand.length - 1; i >= 0 && removed < 3; i--) {
      if (st.hand[i] === tileId) {
        st.hand.splice(i, 1);
        removed++;
      }
    }
    popLastDiscard(fromSeat, tileId);
    st.melds.push({ type: 'minggang', tiles: [tileId, tileId, tileId, tileId], fromSeat: fromSeat });
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.drawnTile = null;
    S.firstTurnFlags[seatIdx] = false;
    S.dealerFirstDiscard = false;
    clearAllIppatsu();
    maybeFlipKanDora();

    S.phase = 'transition';
    S.turnBusy = true;
    S.turnSeat = seatIdx;

    Sfx.call();
    var title = R.isSichuanFamily(S.mode) ? '刮风!' : '明杠!';
    showActionFlash(title, st.name + ' · ' + R.getTileLabel(tileId));
    applySichuanGangTransfer(seatIdx, fromSeat, 100, '刮风(点杠)');
    if (seatIdx === S.mySeat) petReact('cheer', 1800);

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    clearAiTimer();
    S.aiTimer = window.setTimeout(function () {
      beginTurnDraw(seatIdx, true);
    }, 360);
  }

  function executeAnGang(seatIdx, tileId) {
    if (!canExecuteActiveTurnAction(seatIdx)) return;
    if (S.wall.length === 0 || R.isWildcardTile(tileId, S.mode)) return;
    var st = S.seats[seatIdx];
    // Pre-validate 4 copies exist BEFORE mutating st.hand!
    var avail = 0;
    for (var c = 0; c < st.hand.length; c++) {
      if (st.hand[c] === tileId) avail++;
    }
    if (avail < 4) return;

    S.phase = 'transition';
    S.turnBusy = true;
    clearAiTimer();

    var removed = 0;
    for (var i = st.hand.length - 1; i >= 0 && removed < 4; i--) {
      if (st.hand[i] === tileId) {
        st.hand.splice(i, 1);
        removed++;
      }
    }

    st.melds.push({ type: 'angang', tiles: [tileId, tileId, tileId, tileId], fromSeat: seatIdx });
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.drawnTile = null;
    S.firstTurnFlags[seatIdx] = false;
    clearAllIppatsu();
    maybeFlipKanDora();

    Sfx.call();
    var title = R.isSichuanFamily(S.mode) ? '下雨!' : '暗杠!';
    showActionFlash(title, st.name + ' · 暗杠');
    applySichuanGangTransfer(seatIdx, -1, 200, '下雨(暗杠)');
    if (seatIdx === S.mySeat) petReact('cheer', 1800);

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    clearAiTimer();
    S.aiTimer = window.setTimeout(function () {
      beginTurnDraw(seatIdx, true);
    }, 380);
  }

  function executeBuGang(seatIdx, tileId) {
    if (!canExecuteActiveTurnAction(seatIdx)) return;
    if (S.wall.length === 0 || R.isWildcardTile(tileId, S.mode)) return;
    var st = S.seats[seatIdx];
    if (R.isVoidTile(tileId, S.mode, st.voidSuit)) return;
    if (st.hand.indexOf(tileId) < 0) return;

    // Pre-validate matching 'peng' meld exists BEFORE entering bugang_claim
    var hasPengMeld = false;
    for (var m = 0; m < st.melds.length; m++) {
      if (st.melds[m].type === 'peng' && st.melds[m].tiles && st.melds[m].tiles[0] === tileId) {
        hasPengMeld = true;
        break;
      }
    }
    if (!hasPengMeld) return;

    // Check 抢杠胡 (Robbing the Kong) from other active seats
    var optionsBySeat = Object.create(null);
    var anyRob = false;
    for (var s = 0; s < 4; s++) {
      if (s === seatIdx || seatLeftTable(S.seats[s])) continue;
      var robCheck = R.getCallOptions(
        S.seats[s].hand,
        S.seats[s].melds,
        tileId,
        seatIdx,
        s,
        S.mode,
        S.seats[s].voidSuit,
        S.wall.length,
        buildModeCtx(s, { isQiangGang: true })
      );
      if (robCheck.hu) {
        optionsBySeat[s] = { hu: true, gang: false, peng: false, chi: [] };
        anyRob = true;
      }
    }

    if (anyRob) {
      clearAiTimer();
      S.phase = 'bugang_claim';
      S.turnBusy = false;
      S.claimSeq++;
      S.pendingClaims = {
        fromSeat: seatIdx,
        tile: tileId,
        isQiangGang: true,
        wasDealerFirst: false,
        optionsBySeat: optionsBySeat,
        decisionsBySeat: Object.create(null)
      };
      var waitingHuman = false;
      for (var r = 0; r < 4; r++) {
        if (!optionsBySeat[r]) continue;
        if (!S.seats[r].isHuman) {
          S.pendingClaims.decisionsBySeat[r] = { action: 'hu' };
        } else {
          waitingHuman = true;
        }
      }
      hostSyncPublicState();
      renderAll();
      if (!waitingHuman) {
        clearAiTimer();
        S.aiTimer = window.setTimeout(resolvePendingClaims, 260);
      }
      return;
    }

    completeBuGangAfterNoRob(seatIdx, tileId);
  }

  function completeBuGangAfterNoRob(seatIdx, tileId) {
    if (S.online && !S.isHost) return;
    var st = S.seats[seatIdx];
    if (!st || seatLeftTable(st)) {
      recoverFromFailedClaim(seatIdx);
      return;
    }
    var idx = st.hand.indexOf(tileId);
    var pengIdx = -1;
    for (var m = 0; m < st.melds.length; m++) {
      if (st.melds[m].type === 'peng' && st.melds[m].tiles && st.melds[m].tiles[0] === tileId) {
        pengIdx = m;
        break;
      }
    }
    if (idx < 0 || pengIdx < 0 || st.hand.length !== expectedTurnHandLen(st)) {
      // Never stay stuck in 'bugang_claim'! Recover safely.
      if (st.hand.length === expectedTurnHandLen(st)) {
        S.phase = 'play';
        S.turnBusy = false;
        S.turnSeat = seatIdx;
        hostSyncPublicState();
        renderAll();
      } else {
        recoverFromFailedClaim(seatIdx);
      }
      return;
    }

    S.phase = 'transition';
    S.turnBusy = true;
    S.turnSeat = seatIdx;
    clearAiTimer();

    st.hand.splice(idx, 1);
    st.melds[pengIdx].type = 'bugang';
    st.melds[pengIdx].tiles.push(tileId);
    st.hand = R.sortHand(st.hand, S.mode, st.voidSuit);
    st.handCount = st.hand.length;
    st.drawnTile = null;
    clearAllIppatsu();
    maybeFlipKanDora();

    Sfx.call();
    var title = R.isSichuanFamily(S.mode) ? '刮风!' : '补杠!';
    showActionFlash(title, st.name + ' · ' + R.getTileLabel(tileId));
    applySichuanGangTransfer(seatIdx, -1, 100, '刮风(补杠)');

    hostSyncPrivateHands(seatIdx);
    hostSyncPublicState();
    renderAll();

    clearAiTimer();
    S.aiTimer = window.setTimeout(function () {
      beginTurnDraw(seatIdx, true);
    }, 360);
  }

  // ========================================================================= Hu & Settlement (All 6 Modes!)

  function executeSelfHu(seatIdx) {
    if (!canExecuteActiveTurnAction(seatIdx)) return;
    var st = S.seats[seatIdx];
    var winTile = st.drawnTile !== null ? st.drawnTile : st.hand[st.hand.length - 1];
    var selfCtx = buildSelfTurnCtx(seatIdx);
    selfCtx.isZimo = true;
    selfCtx.isHaidi = S.wall.length === 0;
    selfCtx.winTile = winTile;

    var fanRes = R.calcFan(st.hand, st.melds, selfCtx);
    if (!fanRes || !fanRes.valid) return;

    S.turnBusy = true;
    clearAiTimer();

    // 抓鸟 (hongzhong) / 买马 (guangdong) bonus tile flip!
    var bonus = null;
    var bonusMult = 1;
    if (S.mode === 'hongzhong' || S.mode === 'guangdong') {
      bonus = R.drawBonusTiles(S.wall, S.mode, 4);
      S.wallCount = S.wall.length;
      bonusMult = 1 + bonus.hitCount;
    }

    var gained = 0;
    var riichiPot = 0;
    if (S.mode === 'riichi') {
      var isDealer = seatIdx === S.dealerSeat;
      var dealerPay = Math.ceil((fanRes.points / 2) / 100) * 100;
      var childPay = isDealer
        ? Math.ceil((fanRes.points / 3) / 100) * 100
        : Math.ceil((fanRes.points / 4) / 100) * 100;
      for (var rs = 0; rs < 4; rs++) {
        if (rs === seatIdx) continue;
        var payR = (!isDealer && rs === S.dealerSeat) ? dealerPay : childPay;
        S.seats[rs].score -= payR;
        S.seats[rs].roundDelta -= payR;
        gained += payR;
      }
      riichiPot = S.riichiSticks * 1000;
      S.riichiSticks = 0;
      gained += riichiPot;
    } else {
      var perOpp = fanRes.points * bonusMult;
      for (var s = 0; s < 4; s++) {
        if (s === seatIdx || seatLeftTable(S.seats[s])) continue;
        S.seats[s].score -= perOpp;
        S.seats[s].roundDelta -= perOpp;
        gained += perOpp;
      }
    }

    st.score += gained;
    st.roundDelta += gained;

    var displayHand = st.hand.slice();
    var wIdx = displayHand.lastIndexOf(winTile);
    if (wIdx >= 0) displayHand.splice(wIdx, 1);
    var sortedStanding = R.sortHand(displayHand, S.mode, st.voidSuit);

    if (S.mode === 'xueliu') {
      // Continuous Hu! Do NOT leave table; restore standing 13-tile Tenpai hand!
      st.huCount = (st.huCount || 0) + 1;
      st.lockedHu = true;
      st.huTiles.push(winTile);
      st.hand = sortedStanding.slice();
      st.drawnTile = null;
      st.handCount = st.hand.length;
    } else {
      st.won = true;
    }

    var winInfo = {
      seat: seatIdx,
      winTile: winTile,
      fromSeat: seatIdx,
      isZimo: true,
      hand: sortedStanding,
      melds: st.melds.slice(),
      bonus: bonus,
      riichiPot: riichiPot,
      huIndex: st.huCount || 1,
      fanRes: fanRes
    };
    st.winInfo = winInfo;
    S.winners.push(winInfo);

    Sfx.hu();
    var bonusNote = bonus
      ? (S.mode === 'hongzhong'
        ? ' · 中' + bonus.hitCount + '鸟(×' + bonusMult + ')'
        : ' · 中' + bonus.hitCount + '马(×' + bonusMult + ')')
      : '';
    var flashMain = S.mode === 'xueliu' ? '自摸×' + st.huCount + '!' : '自摸!';
    showActionFlash(flashMain, st.name + ' · ' + fanRes.totalFan + '番' + bonusNote + ' (+' + gained + ')');
    showSeatBubble(seatIdx, S.mode === 'xueliu' ? '血流连胡第' + st.huCount + '次喵！' : '自摸胡牌啦喵！', 2500);
    if (seatIdx === S.mySeat) petReact('cheer', 3000);

    var shouldEnd;
    if (S.mode === 'xueliu') {
      shouldEnd = S.wall.length === 0;
    } else if (S.mode === 'sichuan') {
      shouldEnd = S.winners.length >= 3 || getActiveSeats().length <= 1;
    } else {
      shouldEnd = true;
    }

    // In Xueliu wall-0 finish, finishWallExhaustion() will broadcast the authoritative 'draw' end packet
    // (including ChaDaJiao for non-winners), so do NOT also send end:1 on 'win' (prevents double-ending!).
    var xueliuWallZeroEnd = shouldEnd && S.mode === 'xueliu' && S.wall.length === 0;
    hostBroadcastWinEvent(seatIdx, winInfo, shouldEnd && !xueliuWallZeroEnd);

    if (shouldEnd) {
      if (xueliuWallZeroEnd) {
        finishWallExhaustion();
      } else {
        concludeRound(seatIdx);
      }
    } else {
      S.phase = 'transition';
      S.turnBusy = true;
      if (S.mode === 'xueliu') {
        showToast('🌊 ' + st.name + ' 第 ' + st.huCount + ' 次胡牌 (+' + gained + ')！血流继续，牌墙余 ' + S.wall.length + ' 张', 2600);
      } else {
        showToast(st.name + ' 自摸胡牌！血战继续 (' + S.winners.length + '/3)', 2600);
      }
      hostSyncPrivateHands(seatIdx);
      hostSyncPublicState();
      renderAll();
      clearAiTimer();
      S.aiTimer = window.setTimeout(function () {
        beginTurnDraw(nextActiveSeat(seatIdx), false);
      }, 950);
    }
  }

  function executeDiscardHu(winnerSeats, fromSeat, tileId, isQiangGang, wasDealerFirst) {
    if (S.online && !S.isHost) return;
    // Pass 1: strictly pre-validate all winning entries before mutating table state or dereferencing fanRes!
    var validEntries = [];
    for (var vi = 0; vi < winnerSeats.length; vi++) {
      var candSeat = winnerSeats[vi];
      var candSt = S.seats[candSeat];
      if (!candSt || seatLeftTable(candSt)) continue;
      var fullHand = candSt.hand.concat([tileId]);
      var isDihu = wasDealerFirst && S.firstTurnFlags[candSeat] && candSt.melds.length === 0;
      var candFanRes = R.calcFan(fullHand, candSt.melds, buildModeCtx(candSeat, {
        isZimo: false,
        isHaidi: S.wall.length === 0,
        isQiangGang: Boolean(isQiangGang),
        isDihu: isDihu,
        winTile: tileId
      }));
      if (candFanRes && candFanRes.valid) {
        validEntries.push({ seat: candSeat, st: candSt, fanRes: candFanRes });
      }
    }

    if (validEntries.length === 0) {
      if (isQiangGang) {
        completeBuGangAfterNoRob(fromSeat, tileId);
      } else {
        recoverFromFailedClaim(fromSeat);
      }
      return;
    }

    S.turnBusy = true;
    clearAiTimer();

    // Remove claimed tile from discarder/robbed player AFTER confirming at least one valid winner
    if (!isQiangGang) {
      popLastDiscard(fromSeat, tileId);
    } else {
      var fromSt = S.seats[fromSeat];
      if (fromSt) {
        var ri = fromSt.hand.lastIndexOf(tileId);
        if (ri >= 0) fromSt.hand.splice(ri, 1);
        fromSt.drawnTile = null;
        fromSt.hand = R.sortHand(fromSt.hand, S.mode, fromSt.voidSuit);
        fromSt.handCount = fromSt.hand.length;
      }
    }

    var shouldEnd = false;
    var firstWinner = validEntries[0].seat;
    var sharedBonus = null;
    var bonusMult = 1;
    if (S.mode === 'hongzhong' || S.mode === 'guangdong') {
      sharedBonus = R.drawBonusTiles(S.wall, S.mode, 4);
      S.wallCount = S.wall.length;
      bonusMult = 1 + sharedBonus.hitCount;
    }

    var processed = [];
    for (var i = 0; i < validEntries.length; i++) {
      var entry = validEntries[i];
      var ws = entry.seat;
      var st = entry.st;
      var fanRes = entry.fanRes;

      var pay;
      var riichiPot = 0;
      if (S.mode === 'riichi') {
        pay = fanRes.points;
        riichiPot = S.riichiSticks * 1000;
        S.riichiSticks = 0;
      } else if (S.mode === 'classic' || S.mode === 'hongzhong' || S.mode === 'guangdong') {
        pay = fanRes.points * 2 * bonusMult;
      } else {
        pay = fanRes.points;
      }

      S.seats[fromSeat].score -= pay;
      S.seats[fromSeat].roundDelta -= pay;
      st.score += pay + riichiPot;
      st.roundDelta += pay + riichiPot;

      if (S.mode === 'xueliu') {
        st.huCount = (st.huCount || 0) + 1;
        st.lockedHu = true;
        st.huTiles.push(tileId);
      } else {
        st.won = true;
      }

      var winInfo = {
        seat: ws,
        winTile: tileId,
        fromSeat: fromSeat,
        isZimo: false,
        isQiangGang: Boolean(isQiangGang),
        hand: R.sortHand(st.hand, S.mode, st.voidSuit),
        melds: st.melds.slice(),
        bonus: sharedBonus,
        riichiPot: riichiPot,
        huIndex: st.huCount || 1,
        fanRes: fanRes
      };
      st.winInfo = winInfo;
      S.winners.push(winInfo);
      processed.push({ seat: ws, st: st, winInfo: winInfo });

      if (S.mode === 'xueliu') {
        shouldEnd = S.wall.length === 0;
      } else if (S.mode === 'sichuan') {
        shouldEnd = S.winners.length >= 3 || getActiveSeats().length <= 1;
      } else {
        shouldEnd = true;
      }
    }

    var xueliuWallZeroEnd = shouldEnd && S.mode === 'xueliu' && S.wall.length === 0;
    for (var pi = 0; pi < processed.length; pi++) {
      hostBroadcastWinEvent(
        processed[pi].seat,
        processed[pi].winInfo,
        shouldEnd && !xueliuWallZeroEnd && pi === processed.length - 1
      );
    }

    Sfx.hu();
    var multiTitle = processed.length > 1
      ? '一炮' + (processed.length === 2 ? '双响!' : '三响!')
      : (isQiangGang ? '抢杠胡!' : (S.mode === 'riichi' ? '荣和!' : (S.mode === 'xueliu' ? '胡×' + S.seats[firstWinner].huCount + '!' : '胡!')));
    var bonusNote = sharedBonus
      ? (S.mode === 'hongzhong'
        ? ' · 中' + sharedBonus.hitCount + '鸟(×' + bonusMult + ')'
        : ' · 中' + sharedBonus.hitCount + '马(×' + bonusMult + ')')
      : '';
    var subDesc = processed.map(function (p) {
      return p.st.name + ' ' + p.winInfo.fanRes.totalFan + '番';
    }).join(' / ') + bonusNote;
    showActionFlash(multiTitle, subDesc);

    var myWonHere = processed.some(function (p) { return p.seat === S.mySeat; });
    if (myWonHere) {
      petReact('cheer', 3000);
    } else if (fromSeat === S.mySeat) {
      petReact('curious', 2200);
    }

    if (shouldEnd) {
      if (xueliuWallZeroEnd) {
        finishWallExhaustion();
      } else {
        concludeRound(firstWinner);
      }
    } else {
      S.phase = 'transition';
      S.turnBusy = true;
      if (S.mode === 'xueliu') {
        showToast('🌊 ' + subDesc + ' · 血流连胡继续，牌墙余 ' + S.wall.length + ' 张', 2600);
      } else {
        showToast(subDesc + ' · 血战继续 (' + S.winners.length + '/3)', 2600);
      }
      hostSyncPrivateHands(isQiangGang ? fromSeat : undefined);
      hostSyncPublicState();
      renderAll();
      clearAiTimer();
      var lastWinnerSeat = processed[processed.length - 1].seat;
      S.aiTimer = window.setTimeout(function () {
        beginTurnDraw(nextActiveSeat(lastWinnerSeat), false);
      }, 1000);
    }
  }

  function finishWallExhaustion() {
    if (S.online && !S.isHost) return;
    stopTurnClock();
    clearHostFallbackTimer();
    clearHealTimer();
    S.turnBusy = false;
    S.phase = 'end';
    S.pendingClaims = null;
    if (R.isSichuanFamily(S.mode)) {
      S.chaDaJiao = R.settleChaDaJiao(S.seats, S.mode);
      for (var i = 0; i < 4; i++) {
        S.seats[i].score += S.chaDaJiao.deltas[i];
        S.seats[i].roundDelta += S.chaDaJiao.deltas[i];
      }
      var titleDraw = S.mode === 'xueliu' ? '血流终局 · 查大叫' : '荒庄查大叫';
      showActionFlash(titleDraw, S.chaDaJiao.details.length > 0 ? '未胡未听赔付听牌玩家' : (S.winners.length > 0 ? '牌墙摸完，总结算！' : '平安流局'));
    } else if (S.mode === 'riichi') {
      S.riichiDrawSettle = R.settleRiichiDraw(S.seats);
      for (var r = 0; r < 4; r++) {
        S.seats[r].score += S.riichiDrawSettle.deltas[r];
        S.seats[r].roundDelta += S.riichiDrawSettle.deltas[r];
      }
      var tNames = S.riichiDrawSettle.tingSeats.map(function (s) { return S.seats[s].name; }).join('、');
      showActionFlash('荒牌流局', tNames ? '听牌：' + tNames : '全员未听');
    } else {
      showActionFlash('流局', '牌墙摸完，本局平局');
    }
    hostBroadcastRoundEndDraw();
    concludeRound((S.dealerSeat + 1) % 4);
  }

  function concludeRound(nextDealer) {
    if (S.online && !S.isHost) return;
    clearAiTimer();
    clearHealTimer();
    resetTurnClockAndAutoPlay();
    S.turnBusy = false;
    S.phase = 'end';
    S.pendingClaims = null;
    S.guestPendingClaim = null;
    S.riichiSelecting = false;
    S.dealerSeat = nextDealer;
    recordLocalResult();
    hostSyncPublicState();
    renderAll();
    window.setTimeout(openSettlementModal, 620);
  }

  function isRealOnlineMatch() {
    if (!S.online || !S.room || S.room.loopback) return false;
    var humanCount = 0;
    for (var i = 0; i < S.seats.length; i++) {
      if (S.seats[i] && (S.seats[i].isHuman || S.seats[i].wasHuman)) humanCount++;
    }
    return humanCount >= 2;
  }

  function buildOnlineRoundId() {
    var rid =
      (S.room && typeof S.room.roomId === 'string' && S.room.roomId.trim()) ||
      (S.room && typeof S.room.roomCode === 'string' && S.room.roomCode.trim()) ||
      (typeof S.roomCode === 'string' && S.roomCode.trim()) ||
      '';
    if (!rid) return '';
    var cleanRid = rid.replace(/[^A-Za-z0-9_.:-]/g, '_');
    var seq = (typeof S.roomRoundSeq === 'number' && S.roomRoundSeq > 0)
      ? Math.floor(S.roomRoundSeq)
      : Math.max(1, Math.floor(Number(S.roundNo) || 1));
    return cleanRid + ':r' + seq;
  }

  function getMyBestFanThisRound() {
    var best = 0;
    if (S.mySeat < 0) return 0;
    for (var i = 0; i < S.winners.length; i++) {
      var wi = S.winners[i];
      if (wi && wi.seat === S.mySeat && wi.fanRes && typeof wi.fanRes.totalFan === 'number') {
        if (wi.fanRes.totalFan > best) best = wi.fanRes.totalFan;
      }
    }
    return best;
  }

  function getMyZimoThisRound() {
    if (S.mySeat < 0) return false;
    for (var i = 0; i < S.winners.length; i++) {
      var wi = S.winners[i];
      if (wi && wi.seat === S.mySeat && wi.isZimo) return true;
    }
    return false;
  }

  function recordLocalResult() {
    if (S.isStandby || S.mySeat < 0) return;
    var mySt = S.seats[S.mySeat];
    if (!mySt) return;
    var roundToken = S.mode + ':' + S.roundNo + ':' + S.lbRoundSeq;
    if (S.lbSubmittedRoundToken === roundToken) return;
    S.lbSubmittedRoundToken = roundToken;

    var iWon = Boolean(mySt.won || mySt.huCount > 0);
    var realOnline = isRealOnlineMatch();
    var bestFan = getMyBestFanThisRound();
    var didZimo = getMyZimoThisRound();

    S.stats.games = (S.stats.games || 0) + 1;
    if (iWon) {
      S.stats.wins = (S.stats.wins || 0) + 1;
      S.stats.curStreak = (S.stats.curStreak || 0) + 1;
      if (S.stats.curStreak > (S.stats.bestStreak || 0)) {
        S.stats.bestStreak = S.stats.curStreak;
      }
      if (realOnline) {
        S.stats.onlineWins = (S.stats.onlineWins || 0) + 1;
      }
      if (didZimo) {
        S.stats.zimoWins = (S.stats.zimoWins || 0) + 1;
      }
    } else {
      S.stats.curStreak = 0;
    }
    if (bestFan > (S.stats.bestFan || 0)) {
      S.stats.bestFan = bestFan;
    }

    updateRoomHud();
    saveStorage();

    var rawDelta = typeof mySt.roundDelta === 'number' && isFinite(mySt.roundDelta) ? Math.round(mySt.roundDelta) : 0;
    var clampedDelta = Math.max(-50000, Math.min(50000, rawDelta));
    var myNick = (mySt.name && String(mySt.name).trim()) || (S.selfMeta && S.selfMeta.name) || '小黑猫';
    var myBreed = (mySt.breed && String(mySt.breed).trim()) || (S.selfMeta && S.selfMeta.breed) || 'black';

    var submitPayload = {
      mode: S.mode,
      player_id: getPlayerId(),
      player_name: myNick,
      breed: myBreed,
      won: Boolean(iWon),
      is_online: Boolean(realOnline),
      team: 'solo',
      delta_score: clampedDelta,
      highlight: { best_fan: bestFan, zimo: didZimo }
    };
    if (realOnline) {
      var rid = buildOnlineRoundId();
      if (rid) submitPayload.round_id = rid;
    }

    submitRoundLeaderboard(submitPayload);
  }

  function submitRoundLeaderboard(payload) {
    var prevCoins = typeof S.catCoins === 'number' && isFinite(S.catCoins)
      ? Math.max(0, Math.round(S.catCoins))
      : CAT_COINS_INITIAL;
    var isOnline = Boolean(payload && payload.is_online);
    var hl = (payload && payload.highlight) || {};
    var offlineEst = estimateOfflineCoinDelta(
      Boolean(payload && payload.won),
      isOnline,
      Number(payload && payload.delta_score) || 0,
      Number(hl.best_fan) || 0,
      Boolean(hl.zimo)
    );

    function applyOfflineCoins() {
      if (!isOnline) {
        S.catCoins = prevCoins;
        saveStorage();
        updateCoinsUi();
        return { coinDelta: 0, coinsAfter: prevCoins };
      }
      var nextCoins = Math.max(0, prevCoins + offlineEst);
      var appliedDelta = nextCoins - prevCoins;
      S.catCoins = nextCoins;
      saveStorage();
      updateCoinsUi();
      return { coinDelta: appliedDelta, coinsAfter: nextCoins };
    }

    var lbSdk = getLeaderboardSdk();
    if (!lbSdk || typeof lbSdk.submit !== 'function') {
      var offRes = applyOfflineCoins();
      S.lbLastSubmit = {
        loading: false,
        ok: false,
        offline: true,
        isOnline: isOnline,
        coinReason: isOnline ? '' : 'AI_PRACTICE',
        errorText: '',
        coinDelta: offRes.coinDelta,
        coinsAfter: offRes.coinsAfter
      };
      renderSettleLeaderboardBanner();
      return Promise.resolve({ ok: false, offline: true, coins: offRes.coinsAfter, delta_coins: offRes.coinDelta });
    }

    S.lbLastSubmit = {
      loading: true,
      ok: false,
      offline: false,
      isOnline: isOnline,
      coinReason: isOnline ? '' : 'AI_PRACTICE',
      errorText: '',
      coinDelta: 0,
      coinsAfter: prevCoins
    };
    renderSettleLeaderboardBanner();

    var req;
    try {
      req = Promise.resolve(lbSdk.submit(payload)).catch(function () {
        return { ok: false, offline: true };
      });
    } catch (e) {
      req = Promise.resolve({ ok: false, offline: true });
    }

    return req.then(function (res) {
      if (!res || res.offline === true) {
        var offFallback = applyOfflineCoins();
        S.lbLastSubmit = {
          loading: false,
          ok: false,
          offline: true,
          isOnline: isOnline,
          coinReason: isOnline ? '' : 'AI_PRACTICE',
          errorText: '',
          coinDelta: offFallback.coinDelta,
          coinsAfter: offFallback.coinsAfter
        };
      } else if (res.ok === true) {
        var coinReason = extractCoinReason(res);
        if (!isOnline && !coinReason) {
          coinReason = 'AI_PRACTICE';
        }
        var srvCoins = extractCoinsNumber(res);
        var srvDelta = extractDeltaCoinsNumber(res);
        var isZeroReason =
          coinReason === 'AI_PRACTICE' ||
          coinReason === 'COOLDOWN' ||
          coinReason === 'ROOM_COOLDOWN' ||
          coinReason === 'DAILY_CAP' ||
          coinReason === 'SAME_IP_CAP';
        var effDelta;
        if (srvCoins !== null) {
          S.catCoins = srvCoins;
          effDelta = srvDelta !== null ? srvDelta : (srvCoins - prevCoins);
        } else if (srvDelta !== null) {
          S.catCoins = Math.max(0, prevCoins + srvDelta);
          effDelta = S.catCoins - prevCoins;
        } else if (isZeroReason) {
          S.catCoins = prevCoins;
          effDelta = 0;
        } else {
          S.catCoins = Math.max(0, prevCoins + offlineEst);
          effDelta = S.catCoins - prevCoins;
        }
        saveStorage();
        updateCoinsUi();
        S.lbLastSubmit = {
          loading: false,
          ok: true,
          offline: false,
          isOnline: isOnline,
          coinReason: coinReason,
          errorText: '',
          global_rank: res.global_rank,
          total_players: res.total_players,
          rank_score: res.rank_score,
          coins: S.catCoins,
          coinDelta: effDelta,
          coinsAfter: S.catCoins,
          me: res.me || null
        };
      } else {
        var errCoins = extractCoinsNumber(res);
        S.catCoins = errCoins !== null ? errCoins : prevCoins;
        saveStorage();
        updateCoinsUi();
        S.lbLastSubmit = {
          loading: false,
          ok: false,
          offline: false,
          rejected: true,
          isOnline: isOnline,
          coinReason: 'ERROR',
          errorText: extractErrorText(res) || '本局未计入猫猫币',
          coinDelta: 0,
          coinsAfter: S.catCoins
        };
      }
      renderSettleLeaderboardBanner();
      return res;
    });
  }

  function renderSettleLeaderboardBanner() {
    var banner = $('settle-lb-banner');
    var coinsLineEl = $('settle-coins-line');
    var textEl = $('settle-lb-text');
    var reliefBtn = $('btn-settle-relief');
    if (!banner || !textEl) return;

    if (S.isStandby || S.mySeat < 0 || !S.lbLastSubmit) {
      banner.classList.add('hidden');
      return;
    }

    banner.classList.remove('hidden');
    var lowCoins = canClaimRelief();
    if (reliefBtn) {
      reliefBtn.classList.toggle('hidden', !lowCoins);
      reliefBtn.disabled = Boolean(S.reliefClaiming);
      reliefBtn.textContent = S.reliefClaiming ? '🎁 领取中…' : '🎁 领取 1,000 救济金';
    }

    var balStr = formatCoins(S.catCoins);
    var reason = S.lbLastSubmit.coinReason || '';
    if (S.lbLastSubmit.loading) {
      banner.classList.remove('is-online');
      if (coinsLineEl) {
        if (!S.lbLastSubmit.isOnline) {
          coinsLineEl.className = 'settle-coins-line is-ai';
          coinsLineEl.textContent = '🤖 AI 练牌局 · 不计猫猫币（联机对战赢取 🪙）';
        } else {
          coinsLineEl.className = 'settle-coins-line is-even';
          coinsLineEl.textContent = '🪙 正在结算本局猫猫币…';
        }
      }
      textEl.textContent = !S.lbLastSubmit.isOnline ? '🏆 正在同步练习战绩与全服余额…' : '🏆 正在同步全服猫猫币排行…';
      return;
    }

    if (S.lbLastSubmit.rejected || reason === 'ERROR') {
      banner.classList.remove('is-online');
      if (coinsLineEl) {
        coinsLineEl.className = 'settle-coins-line is-warn';
        coinsLineEl.textContent = S.lbLastSubmit.errorText || '本局未计入猫猫币';
      }
      textEl.textContent = '🪙 当前余额 ' + balStr + ' 猫猫币';
      return;
    }

    var delta = typeof S.lbLastSubmit.coinDelta === 'number' && isFinite(S.lbLastSubmit.coinDelta)
      ? S.lbLastSubmit.coinDelta
      : 0;
    if (coinsLineEl) {
      if (reason === 'AI_PRACTICE' || !S.lbLastSubmit.isOnline) {
        coinsLineEl.className = 'settle-coins-line is-ai';
        coinsLineEl.textContent = '🤖 AI 练牌局 · 不计猫猫币（联机对战赢取 🪙）';
      } else if (reason === 'COOLDOWN' || reason === 'ROOM_COOLDOWN') {
        coinsLineEl.className = 'settle-coins-line is-warn';
        coinsLineEl.textContent = '⏱️ 结算间隔过短，本局不计猫猫币 · 余额 ' + balStr;
      } else if (reason === 'DAILY_CAP') {
        coinsLineEl.className = 'settle-coins-line is-warn';
        coinsLineEl.textContent = '🌟 今日净赢已达 15,000 上限 · 余额 ' + balStr;
      } else if (reason === 'SAME_IP_CAP') {
        coinsLineEl.className = 'settle-coins-line is-warn';
        coinsLineEl.textContent = '🏠 同网络今日赢币次数已达上限 · 余额 ' + balStr;
      } else {
        coinsLineEl.className = 'settle-coins-line ' + (delta > 0 ? 'is-gain' : delta < 0 ? 'is-loss' : 'is-even');
        coinsLineEl.textContent = '🪙 ' + formatSignedCoins(delta) + ' 猫猫币 · 余额 ' + balStr;
      }
    }

    if (S.lbLastSubmit.ok) {
      banner.classList.add('is-online');
      var rankVal = S.lbLastSubmit.global_rank || (S.lbLastSubmit.me && (S.lbLastSubmit.me.rank || S.lbLastSubmit.me.global_rank)) || '-';
      var totalTxt = S.lbLastSubmit.total_players > 0 ? ' · 共 ' + S.lbLastSubmit.total_players + ' 位雀神猫' : '';
      textEl.textContent = '🏆 全服第 ' + rankVal + ' 名' + totalTxt + ((reason === 'AI_PRACTICE' || !S.lbLastSubmit.isOnline) ? (' · 余额 ' + balStr) : '');
      return;
    }

    banner.classList.remove('is-online');
    var fanNote = S.stats.bestFan > 0 ? ' · 最高 ' + S.stats.bestFan + '番' : '';
    if (!S.lbLastSubmit.isOnline || reason === 'AI_PRACTICE') {
      textEl.textContent = '🐾 练习战绩已保存 · 余额 ' + balStr + ' · ' + (S.stats.wins || 0) + '胜/' + (S.stats.games || 0) + '局' + fanNote;
    } else {
      textEl.textContent = '🐾 离线本地估算已保存 · 累计 ' + (S.stats.wins || 0) + '胜/' + (S.stats.games || 0) + '局' + fanNote;
    }
  }

  // ========================================================================= Unified Action Router (Human Local or Guest Wire)

  function dispatchMyAction(payload, opts) {
    if (S.isStandby || S.mySeat < 0 || S.seats.length !== 4) return;
    if (!(opts && opts.isAuto)) {
      onManualPlayerAction();
    }
    var act = payload && payload.a;
    var isPlayAct = act === 'dis' || act === 'riichi' || act === 'zimo' || act === 'angang' || act === 'bugang';
    if (S.online && !S.isHost) {
      var actionKey = S.turnClockKey || (S.phase + ':' + S.roundNo + ':' + S.roomRoundSeq + ':' + S.stateSeq + ':' + (act || ''));
      if (S.guestActionInFlight && S.guestActionInFlight.key === actionKey && (Date.now() - S.guestActionInFlight.sentAt) < 2500) {
        return; // Prevent duplicate clicks / Enter spam during in-flight turn action!
      }
      if (isPlayAct) {
        var mySt = S.seats[S.mySeat];
        if (S.phase !== 'play' || S.turnSeat !== S.mySeat || !mySt || mySt.hand.length !== expectedTurnHandLen(mySt)) {
          return;
        }
      }
      clearGuestActionInFlight();
      var sentSeq = S.stateSeq;
      var sentRound = S.roundNo;
      var sentRsq = S.roomRoundSeq;
      var inFlight = {
        key: actionKey,
        act: act,
        isClaim: act === 'hu' || act === 'gang' || act === 'peng' || act === 'chi' || act === 'pass',
        seq: sentSeq,
        roundNo: sentRound,
        rsq: sentRsq,
        sentAt: Date.now(),
        timer: null
      };
      S.guestActionInFlight = inFlight;
      inFlight.timer = window.setTimeout(function () {
        if (S.guestActionInFlight !== inFlight) return;
        S.guestActionInFlight = null;
        if (!S.online || S.isHost) return;
        if (S.roundNo === sentRound && S.roomRoundSeq === sentRsq && S.stateSeq === sentSeq && S.phase !== 'end') {
          if (S.lastTimedOutKey === actionKey) S.lastTimedOutKey = '';
          sendWire({ k: 'hi', r: S.roundNo, s: S.mySeat });
          showToast('⚠️ 操作同步超时，已恢复控制可重试', 2000);
          renderAll();
        }
      }, 2500);

      S.chiPickerOpen = false;
      sendWire(Object.assign({ k: 'act', r: S.roundNo, s: S.mySeat }, payload));
      renderSelfHandAndControls();
      return;
    }

    if (isPlayAct && !canExecuteActiveTurnAction(S.mySeat)) {
      return;
    }
    processPlayerAction(S.mySeat, payload);
  }

  function processPlayerAction(seatIdx, payload) {
    if (S.online && !S.isHost) return;
    if (S.seats.length !== 4 || seatIdx < 0 || seatIdx >= 4) return;
    var act = payload.a;
    if (act === 'dq') {
      applyDingque(seatIdx, payload.t);
      return;
    }
    if (act === 'dis') {
      var tileId = typeof payload.t === 'string' ? R.codeToId(payload.t) : payload.t;
      executeDiscard(seatIdx, tileId);
      return;
    }
    if (act === 'riichi') {
      var rTileId = typeof payload.t === 'string' ? R.codeToId(payload.t) : payload.t;
      executeRiichi(seatIdx, rTileId);
      return;
    }
    if (act === 'zimo') {
      if (canExecuteActiveTurnAction(seatIdx)) executeSelfHu(seatIdx);
      return;
    }
    if (act === 'angang') {
      var agId = typeof payload.t === 'string' ? R.codeToId(payload.t) : payload.t;
      executeAnGang(seatIdx, agId);
      return;
    }
    if (act === 'bugang') {
      var bgId = typeof payload.t === 'string' ? R.codeToId(payload.t) : payload.t;
      executeBuGang(seatIdx, bgId);
      return;
    }
    if (act === 'hu' || act === 'gang' || act === 'peng' || act === 'pass') {
      submitClaimDecision(seatIdx, { action: act });
      return;
    }
    if (act === 'chi') {
      var cArr = Array.isArray(payload.c)
        ? payload.c.map(function (x) { return typeof x === 'string' ? R.codeToId(x) : x; })
        : null;
      submitClaimDecision(seatIdx, { action: 'chi', combo: cArr });
    }
  }

  // ========================================================================= Rendering Engine

  function getActiveClaimForMe() {
    if (S.isStandby || S.mySeat < 0 || S.seats.length !== 4) return null;
    if (S.online && !S.isHost) {
      if (S.guestActionInFlight && S.guestActionInFlight.isClaim && (Date.now() - S.guestActionInFlight.sentAt) < 2500) {
        return null;
      }
      return S.guestPendingClaim;
    }
    if (!S.pendingClaims) return null;
    if (!S.pendingClaims.optionsBySeat[S.mySeat]) return null;
    if (S.pendingClaims.decisionsBySeat[S.mySeat]) return null;
    return {
      fromSeat: S.pendingClaims.fromSeat,
      tile: S.pendingClaims.tile,
      isQiangGang: S.pendingClaims.isQiangGang,
      opts: S.pendingClaims.optionsBySeat[S.mySeat]
    };
  }

  function ensureSeatCardDom(card) {
    if (card._seatRefs) return card._seatRefs;
    card.innerHTML = '';
    var shell = el('div', 'cat-avatar-shell');
    var earSlot = el('div', 'cat-ear-slot');
    var windChip = el('span', 'seat-wind-chip');
    var avWrap = el('div', 'cat-avatar-wrap');
    var imgEl = document.createElement('img');
    imgEl.alt = '';
    imgEl.draggable = false;
    imgEl.className = 'hidden';
    var svgWrap = el('div', 'cat-avatar-svg');
    avWrap.appendChild(imgEl);
    avWrap.appendChild(svgWrap);
    shell.appendChild(earSlot);
    shell.appendChild(windChip);
    shell.appendChild(avWrap);

    var info = el('div', 'cat-info');
    var nameRow = el('div', 'cat-name-row');
    var nameEl = el('span', 'cat-name');
    nameRow.appendChild(nameEl);
    var scoreRow = el('div', 'cat-score-row');
    var scoreEl = el('span', 'cat-score');
    var tagsWrap = el('span', 'cat-tags-wrap');
    scoreRow.appendChild(scoreEl);
    scoreRow.appendChild(tagsWrap);
    info.appendChild(nameRow);
    info.appendChild(scoreRow);

    card.appendChild(shell);
    card.appendChild(info);

    // Single delegated listener bound once per seat card (zero leak across renders!)
    card.addEventListener('click', function (ev) {
      var target = ev && ev.target;
      while (target && target !== card) {
        if (target.getAttribute && target.getAttribute('data-ai-toggle') === '1') {
          if (!S.online || S.isHost) {
            if (ev.stopPropagation) ev.stopPropagation();
            toggleAiStyle();
          }
          return;
        }
        target = target.parentNode;
      }
    });

    card._seatRefs = {
      earSlot: earSlot,
      windChip: windChip,
      imgEl: imgEl,
      svgWrap: svgWrap,
      nameEl: nameEl,
      scoreEl: scoreEl,
      tagsWrap: tagsWrap,
      lastEarKey: null,
      lastWind: null,
      lastHasPhoto: null,
      lastAvatarSrc: '',
      lastPortraitKey: '',
      lastName: null,
      lastScore: null,
      lastTags: null
    };
    return card._seatRefs;
  }

  function renderSeatCard(rel) {
    if (S.seats.length !== 4) return;
    var logicalSeat = (viewSeat() + rel) % 4;
    var st = S.seats[logicalSeat];
    var card = $('seat-card-' + rel);
    if (!card || !st) return;

    var isTurn = (S.phase === 'play' && S.turnSeat === logicalSeat && !seatLeftTable(st));
    card.classList.toggle('is-turn', isTurn);
    card.classList.toggle('is-won', Boolean(seatLeftTable(st) || (S.mode === 'xueliu' && st.huCount > 0)));

    var seatWindIdx = (logicalSeat - S.dealerSeat + 4) % 4;
    var windChar = WINDS[seatWindIdx];

    var hasPhoto = typeof st.avatar === 'string' && st.avatar.indexOf('data:image/') === 0;
    var canToggleAi = !S.online || S.isHost;

    var tags = '';
    if (logicalSeat === S.dealerSeat) tags += '<span class="tag-pill tag-dealer">庄</span>';
    if (R.isSichuanFamily(S.mode) && st.voidSuit) {
      tags += '<span class="tag-pill tag-void">缺' + SUIT_FULL[st.voidSuit] + '</span>';
    }
    if (S.mode === 'xueliu' && st.huCount > 0) {
      tags += '<span class="tag-pill tag-hu-count">🔥 已胡×' + st.huCount + '</span>';
    } else if (S.mode === 'riichi' && st.riichi) {
      tags += '<span class="tag-pill tag-riichi">立直</span>';
      tags += '<span class="riichi-stick-chip" title="已供托立直棒 1000 点"><span class="riichi-stick-dot"></span>1000</span>';
    } else if (seatLeftTable(st)) {
      tags += '<span class="tag-pill tag-won">已胡</span>';
    } else if (st.aiTakeover) {
      tags += '<span class="tag-pill tag-takeover" title="猫友暂离，AI 自动托管本局">🤖 AI托管</span>';
    } else if (!st.isHuman) {
      var aiLabel = S.aiStyle === 'casual' ? '🤖 休闲AI' : '🤖 AI';
      tags += '<span class="tag-pill tag-ai' + (canToggleAi ? ' is-clickable' : '') + '" data-ai-toggle="1" title="' + (canToggleAi ? '点击切换 精明 AI / 休闲 AI' : 'AI 猫补位') + '">' + aiLabel + '</span>';
    }

    var relStr = String(rel);
    if (card.getAttribute('data-rel') !== relStr) {
      card.setAttribute('data-rel', relStr);
    }
    card.classList.toggle('is-photo', hasPhoto);

    var bLower = String(st.breed || 'black').toLowerCase();
    var earFill = '#2B2F3A';
    var earInner = '#F8A9BC';
    if (hasPhoto) {
      earFill = rel === 0 ? '#8AC5FF' : (rel === 3 ? '#FFC66E' : '#FFA6B8');
      earInner = rel === 0 ? '#D8EEFF' : (rel === 3 ? '#FFF0D4' : '#FFE4EB');
    } else if (bLower.indexOf('orange') >= 0 || bLower.indexOf('ginger') >= 0 || bLower.indexOf('tabby') >= 0) {
      earFill = '#F5A046';
      earInner = '#FFC7B2';
    } else if (bLower.indexOf('cow') >= 0 || bLower.indexOf('tuxedo') >= 0 || bLower.indexOf('milk') >= 0) {
      earFill = '#2B2E38';
      earInner = '#F8A9BC';
    } else if (bLower.indexOf('siamese') >= 0) {
      earFill = '#694A39';
      earInner = '#A68068';
    } else if (bLower.indexOf('ragdoll') >= 0 || bLower.indexOf('white') >= 0) {
      earFill = '#F6F8FB';
      earInner = '#F9B3C4';
    }

    var refs = ensureSeatCardDom(card);
    var earKey = hasPhoto ? 'photo' : (earFill + '|' + earInner);
    if (refs.lastEarKey !== earKey) {
      refs.lastEarKey = earKey;
      refs.earSlot.innerHTML = hasPhoto
        ? ''
        : '<svg class="cat-ear-ears" viewBox="0 0 64 26" aria-hidden="true">' +
            '<path d="M6 25 Q4 6 11 4 Q19 5 27 18 Z" fill="' + earFill + '" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M58 25 Q60 6 53 4 Q45 5 37 18 Z" fill="' + earFill + '" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M10 21 Q9.5 10.5 13 9.5 Q18 10.5 22 18 Z" fill="' + earInner + '"/>' +
            '<path d="M54 21 Q54.5 10.5 51 9.5 Q46 10.5 42 18 Z" fill="' + earInner + '"/>' +
          '</svg>';
    }

    if (refs.lastWind !== windChar) {
      refs.lastWind = windChar;
      refs.windChip.textContent = windChar;
    }

    if (hasPhoto) {
      if (refs.lastHasPhoto !== true) {
        refs.lastHasPhoto = true;
        refs.imgEl.classList.remove('hidden');
        refs.svgWrap.classList.add('hidden');
      }
      // Only update base64 data URI when avatar actually changed!
      if (refs.lastAvatarSrc !== st.avatar) {
        refs.lastAvatarSrc = st.avatar;
        refs.imgEl.src = st.avatar;
      }
    } else {
      if (refs.lastHasPhoto !== false) {
        refs.lastHasPhoto = false;
        refs.imgEl.classList.add('hidden');
        refs.svgWrap.classList.remove('hidden');
      }
      var portraitKey = bLower + '|' + rel;
      if (refs.lastPortraitKey !== portraitKey) {
        refs.lastPortraitKey = portraitKey;
        refs.svgWrap.innerHTML = getCatPortraitSvg(st.breed, rel);
      }
    }

    if (refs.lastName !== st.name) {
      refs.lastName = st.name;
      refs.nameEl.textContent = st.name;
    }
    if (refs.lastScore !== st.score) {
      refs.lastScore = st.score;
      refs.scoreEl.textContent = String(st.score);
    }
    if (refs.lastTags !== tags) {
      refs.lastTags = tags;
      refs.tagsWrap.innerHTML = tags;
    }
  }

  function renderOpponentRacks() {
    if (S.seats.length !== 4) return;
    for (var rel = 1; rel <= 3; rel++) {
      var logicalSeat = (viewSeat() + rel) % 4;
      var st = S.seats[logicalSeat];
      var handEl = $('opp-hand-' + rel);
      var meldsEl = $('opp-melds-' + rel);
      if (!handEl || !meldsEl || !st) continue;

      var count = Math.min(14, st.handCount || st.hand.length);
      var meldsSig = st.melds.map(function (m) { return m.type + ':' + m.tiles.join('.'); }).join(';');
      var prevCache = S._oppRackCache[rel];

      if (!prevCache || prevCache.count !== count) {
        handEl.innerHTML = '';
        var cls = rel === 2 ? 'tile-back-top' : 'tile-back-side';
        for (var i = 0; i < count; i++) {
          handEl.appendChild(el('div', cls));
        }
      }

      if (!prevCache || prevCache.meldsSig !== meldsSig) {
        meldsEl.innerHTML = '';
        for (var m = 0; m < st.melds.length; m++) {
          var meld = st.melds[m];
          var grp = el('div', 'meld-group');
          for (var j = 0; j < meld.tiles.length; j++) {
            if (meld.type === 'angang' && (j === 0 || j === 3)) {
              grp.appendChild(el('div', 'mj-tile mj-tile-opp-meld mj-tile-concealed-back'));
            } else {
              grp.appendChild(createTileNode(meld.tiles[j], 'mj-tile-opp-meld'));
            }
          }
          meldsEl.appendChild(grp);
        }
      }

      S._oppRackCache[rel] = { count: count, meldsSig: meldsSig };
    }
  }

  function renderModeTableWidget() {
    var box = $('mode-table-widget');
    if (!box) return;
    var wKey = S.mode + '|' + S.doraIndicators.join(',') + '|' + S.riichiSticks;
    if (S._modeWidgetKey === wKey && box.childNodes && box.childNodes.length > 0) return;
    S._modeWidgetKey = wKey;

    var meta = R.getModeMeta(S.mode);
    box.innerHTML = '';
    box.classList.remove('hidden');

    if (S.mode === 'riichi') {
      var rBox = el('div', 'mtw-riichi-box');
      var metaCol = el('div', 'mtw-riichi-meta');
      metaCol.appendChild(el('div', 'mtw-riichi-title', '⛩️ 宝牌指示'));
      var doraNames = S.doraIndicators.map(function (ind) {
        return R.getTileShort(R.getDoraTile(ind));
      }).join('·');
      metaCol.appendChild(el('div', 'mtw-riichi-dora-name', '宝牌: ' + (doraNames || '-')));
      metaCol.appendChild(el('div', 'mtw-riichi-pot', '🥢 立直棒 × ' + S.riichiSticks));
      rBox.appendChild(metaCol);

      var tilesWrap = el('div', 'mtw-dora-tiles');
      for (var i = 0; i < S.doraIndicators.length; i++) {
        tilesWrap.appendChild(createTileNode(S.doraIndicators[i], 'mj-tile-dora'));
      }
      rBox.appendChild(tilesWrap);
      box.appendChild(rBox);
      return;
    }

    var pill = el('div', 'mtw-pill mtw-' + (meta.theme || 'butter'), meta.bannerText);
    box.appendChild(pill);
  }

  function renderRiversAndCompass() {
    if (S.seats.length !== 4) return;
    var meta = R.getModeMeta(S.mode);
    $('compass-round').textContent = '第' + S.roundNo + '局 · ' + meta.compassLabel;
    $('wall-count').textContent = String(S.isHost ? S.wall.length : S.wallCount);

    var turnSt = S.seats[S.turnSeat];
    var hint = '';
    if (S.phase === 'dingque') hint = '选择定缺中';
    else if (S.phase === 'end') hint = '本局已结束';
    else if (S.phase === 'claim' || S.phase === 'bugang_claim') hint = '等待吃碰杠胡';
    else if (S.phase === 'transition') hint = '牌局流转中';
    else if (!S.isStandby && S.turnSeat === S.mySeat) {
      if (S.riichiSelecting) hint = '选牌宣言立直';
      else hint = '轮到你出牌';
    } else hint = (turnSt ? turnSt.name : '') + '思考中';
    $('compass-turn-hint').textContent = hint;

    renderModeTableWidget();

    for (var rel = 0; rel < 4; rel++) {
      var logicalSeat = (viewSeat() + rel) % 4;
      var windIdx = (logicalSeat - S.dealerSeat + 4) % 4;
      var cw = $('cw-' + rel);
      if (cw) {
        cw.textContent = WINDS[windIdx];
        cw.classList.toggle('active', S.phase === 'play' && S.turnSeat === logicalSeat);
      }

      var riverEl = $('river-' + rel);
      if (!riverEl) continue;
      var dis = S.seats[logicalSeat].discards;
      var latestIdx = (S.lastDiscard && S.lastDiscard.seat === logicalSeat && dis.length > 0)
        ? (dis.length - 1)
        : -1;
      var prev = S._riverCache[rel];
      var children = riverEl.children || riverEl.childNodes;

      // Fast path 1: identical river tiles -> only toggle .is-latest class!
      if (prev && prev.tiles.length === dis.length && children && children.length === dis.length) {
        var sameAll = true;
        for (var si = 0; si < dis.length; si++) {
          if (prev.tiles[si] !== dis[si]) { sameAll = false; break; }
        }
        if (sameAll) {
          if (prev.latestIdx !== latestIdx) {
            if (prev.latestIdx >= 0 && children[prev.latestIdx]) {
              children[prev.latestIdx].classList.remove('is-latest');
            }
            if (latestIdx >= 0 && children[latestIdx]) {
              children[latestIdx].classList.add('is-latest');
            }
            prev.latestIdx = latestIdx;
          }
          continue;
        }
      }

      // Fast path 2: 1 tile appended (standard discard) -> append single tile node!
      if (prev && dis.length === prev.tiles.length + 1 && children && children.length === prev.tiles.length) {
        var prefixOk = true;
        for (var ai = 0; ai < prev.tiles.length; ai++) {
          if (prev.tiles[ai] !== dis[ai]) { prefixOk = false; break; }
        }
        if (prefixOk) {
          if (prev.latestIdx >= 0 && children[prev.latestIdx]) {
            children[prev.latestIdx].classList.remove('is-latest');
          }
          var newNode = createTileNode(dis[dis.length - 1], 'mj-tile-river' + (latestIdx === dis.length - 1 ? ' is-latest' : ''));
          riverEl.appendChild(newNode);
          S._riverCache[rel] = { tiles: dis.slice(), latestIdx: latestIdx };
          continue;
        }
      }

      // Fast path 3: last tile popped (claimed by Peng/Chi/Gang/Hu) -> remove last node!
      if (prev && dis.length === prev.tiles.length - 1 && children && children.length === prev.tiles.length && riverEl.lastChild) {
        var popPrefixOk = true;
        for (var pi = 0; pi < dis.length; pi++) {
          if (prev.tiles[pi] !== dis[pi]) { popPrefixOk = false; break; }
        }
        if (popPrefixOk) {
          riverEl.removeChild(riverEl.lastChild);
          if (latestIdx >= 0 && children[latestIdx]) {
            children[latestIdx].classList.add('is-latest');
          }
          S._riverCache[rel] = { tiles: dis.slice(), latestIdx: latestIdx };
          continue;
        }
      }

      // Fallback: full rebuild (e.g. new round / reconnect jump)
      riverEl.innerHTML = '';
      for (var i = 0; i < dis.length; i++) {
        var isLatest = i === latestIdx;
        var tileNode = createTileNode(dis[i], 'mj-tile-river' + (isLatest ? ' is-latest' : ''));
        riverEl.appendChild(tileNode);
      }
      S._riverCache[rel] = { tiles: dis.slice(), latestIdx: latestIdx };
    }
  }

  function getMemoizedDiscardTingMap(mySt, myCtx) {
    var key = 'm|' + S.mode + '|' + (mySt.voidSuit || '') + '|' + (mySt.riichi ? 1 : 0) + '|' +
      (mySt.lockedHu ? 1 : 0) + '|' + seatWindOf(S.mySeat) + '|' + S.doraIndicators.join(',') + '|' +
      mySt.hand.join(',') + '|' + mySt.melds.map(function (m) { return m.type + ':' + m.tiles.join('.'); }).join(';');
    if (S._tingMapCache && S._tingMapCache.key === key && S._tingMapCache.map) {
      return S._tingMapCache.map;
    }
    var map = R.getDiscardTingMap(mySt.hand, mySt.melds, myCtx);
    S._tingMapCache = { key: key, map: map };
    return map;
  }

  function getMemoizedTingWaits(mySt, myCtx) {
    var key = 'w|' + S.mode + '|' + (mySt.voidSuit || '') + '|' + (mySt.riichi ? 1 : 0) + '|' +
      (mySt.lockedHu ? 1 : 0) + '|' + seatWindOf(S.mySeat) + '|' + S.doraIndicators.join(',') + '|' +
      mySt.hand.join(',') + '|' + mySt.melds.map(function (m) { return m.type + ':' + m.tiles.join('.'); }).join(';');
    if (S._tingWaitsCache && S._tingWaitsCache.key === key && S._tingWaitsCache.waits) {
      return S._tingWaitsCache.waits;
    }
    var waits = R.getTingTiles(mySt.hand, mySt.melds, myCtx);
    S._tingWaitsCache = { key: key, waits: waits };
    return waits;
  }

  function renderSelfHandAndControls() {
    var handEl = $('self-hand');
    var meldsEl = $('self-melds');

    if (S.isStandby || S.mySeat < 0 || S.seats.length !== 4) {
      S._lastHandRenderKey = '';
      handEl.innerHTML = '';
      meldsEl.innerHTML = '';
      var repAi = S.seats[S.standbyReplaceSeat];
      handEl.appendChild(el(
        'div',
        'standby-hand-note',
        '🎉 你已入房候补观战 · 本局结束自动接替 ' + (repAi && !repAi.isHuman ? repAi.name : 'AI 猫') + ' 上桌！'
      ));
      $('btn-ting-hint').classList.add('hidden');
      var fp0 = $('furiten-pill');
      if (fp0) fp0.classList.add('hidden');
      $('ting-popover').classList.add('hidden');
      $('call-bar').classList.add('hidden');
      $('chi-picker').classList.add('hidden');
      var apBtn0 = $('btn-autoplay');
      if (apBtn0) apBtn0.classList.add('hidden');
      var apBan0 = $('mj-autoplay-banner');
      if (apBan0) apBan0.classList.add('hidden');
      var stPill = $('turn-status-pill');
      stPill.classList.remove('hidden');
      stPill.textContent = '👀 实时候补观战中 · 下一局自动上桌';
      return;
    }

    var mySt = S.seats[S.mySeat];
    if (!mySt) return;

    var myCtx = buildModeCtx(S.mySeat);
    var isGuestInFlight = Boolean(S.online && !S.isHost && S.guestActionInFlight && (Date.now() - S.guestActionInFlight.sentAt) < 2500);
    var canDiscard = S.phase === 'play' && !S.turnBusy && !isGuestInFlight &&
      S.turnSeat === S.mySeat && !seatLeftTable(mySt) &&
      mySt.hand.length === expectedTurnHandLen(mySt);
    var isHandLocked = (S.mode === 'xueliu' && mySt.lockedHu) || (S.mode === 'riichi' && mySt.riichi);

    // Memoized Ting hints (avoids recomputing 14x34 solver on tile clicks!)
    var discardTingMap = canDiscard && !isHandLocked
      ? getMemoizedDiscardTingMap(mySt, myCtx)
      : Object.create(null);
    var currentWaits = !canDiscard && !seatLeftTable(mySt) && mySt.hand.length === (4 - mySt.melds.length) * 3 + 1
      ? getMemoizedTingWaits(mySt, myCtx)
      : [];

    var meldsKey = mySt.melds.map(function (m) { return m.type + ':' + m.tiles.join('.'); }).join(';');
    var handRenderKey = [
      S.mySeat,
      S.mode,
      mySt.voidSuit || '',
      mySt.hand.join(','),
      mySt.drawnTile !== null ? mySt.drawnTile : '',
      meldsKey,
      canDiscard ? 1 : 0,
      isHandLocked ? 1 : 0,
      S.riichiSelecting ? 1 : 0
    ].join('|');

    var handChildren = handEl.children || handEl.childNodes;
    if (S._lastHandRenderKey === handRenderKey && handChildren && handChildren.length === mySt.hand.length) {
      // Fast path: ONLY toggle .is-selected in-place without rebuilding 14 SVGs!
      for (var si = 0; si < handChildren.length; si++) {
        var cNode = handChildren[si];
        var itemIdx = typeof cNode._handIdx === 'number' ? cNode._handIdx : si;
        cNode.classList.toggle('is-selected', S.selectedHandIdx === itemIdx);
      }
    } else {
      S._lastHandRenderKey = handRenderKey;
      handEl.innerHTML = '';
      meldsEl.innerHTML = '';

      // Open melds
      for (var m = 0; m < mySt.melds.length; m++) {
        var meld = mySt.melds[m];
        var grp = el('div', 'meld-group');
        for (var j = 0; j < meld.tiles.length; j++) {
          if (meld.type === 'angang' && (j === 0 || j === 3)) {
            grp.appendChild(el('div', 'mj-tile mj-tile-meld mj-tile-concealed-back'));
          } else {
            grp.appendChild(createTileNode(meld.tiles[j], 'mj-tile-meld'));
          }
        }
        meldsEl.appendChild(grp);
      }

      var riichiDiscardSet = Object.create(null);
      if (canDiscard && S.riichiSelecting && S.mode === 'riichi') {
        var rList = R.getRiichiDiscardOptions(mySt.hand, mySt.melds, myCtx);
        for (var rl = 0; rl < rList.length; rl++) riichiDiscardSet[rList[rl]] = true;
      }

      // Separate newly drawn tile to right edge with gap
      var displayList = [];
      var drawnPlaced = false;
      var drawnVal = mySt.drawnTile;
      for (var i = 0; i < mySt.hand.length; i++) {
        if (!drawnPlaced && drawnVal !== null && i === mySt.hand.length - 1 && mySt.hand[i] === drawnVal) {
          drawnPlaced = true;
          displayList.push({ id: mySt.hand[i], idx: i, isDrawn: true });
        } else {
          displayList.push({ id: mySt.hand[i], idx: i, isDrawn: false });
        }
      }

      for (var k = 0; k < displayList.length; k++) {
        (function (item) {
          var isVoid = R.isVoidTile(item.id, S.mode, mySt.voidSuit);
          var isWild = R.isWildcardTile(item.id, S.mode);
          var lockedStanding = isHandLocked && !item.isDrawn;
          var riichiBlocked = S.riichiSelecting && !riichiDiscardSet[item.id];
          var cls = 'mj-tile-hand';
          if (item.isDrawn) cls += ' is-drawn';
          if (isVoid) cls += ' is-void';
          if (isWild) cls += ' is-wildcard';
          if (lockedStanding) cls += ' is-locked-standing';
          if (riichiBlocked) cls += ' is-riichi-blocked';
          if (!canDiscard) cls += ' is-disabled';
          if (S.selectedHandIdx === item.idx) cls += ' is-selected';

          var tileNode = createTileNode(item.id, cls);
          tileNode._handIdx = item.idx;
          if (isVoid) {
            tileNode.appendChild(el('span', 'tile-void-dot', '缺'));
          }
          if (isWild) {
            tileNode.appendChild(el('span', 'tile-wild-tag', '赖'));
          }
          if (canDiscard && S.riichiSelecting && riichiDiscardSet[item.id]) {
            tileNode.appendChild(el('span', 'tile-riichi-flag', '立直'));
          } else if (canDiscard && !isHandLocked && !isWild && discardTingMap[item.id]) {
            tileNode.appendChild(el('span', 'tile-ting-flag', '听'));
          }

          tileNode.addEventListener('click', function () {
            onSelfTileClick(item.idx, item.id, canDiscard, discardTingMap, lockedStanding, riichiBlocked);
          });
          tileNode.addEventListener('dblclick', function () {
            if (!canDiscard || lockedStanding || riichiBlocked) return;
            if (S.riichiSelecting) {
              dispatchMyAction({ a: 'riichi', t: R.idToCode(item.id) });
            } else {
              dispatchMyAction({ a: 'dis', t: R.idToCode(item.id) });
            }
          });
          handEl.appendChild(tileNode);
        })(displayList[k]);
      }
    }

    // Update Ting pill, Furiten chip & popover
    var previewWaits = currentWaits;
    var tingTitle = '当前已听牌，可胡以下牌：';
    if (canDiscard && S.selectedHandIdx >= 0 && S.selectedHandIdx < mySt.hand.length) {
      var selId = mySt.hand[S.selectedHandIdx];
      if (discardTingMap[selId]) {
        previewWaits = discardTingMap[selId];
        tingTitle = '打出 ' + R.getTileLabel(selId) + ' 后可听：';
      }
    }

    // Riichi Furiten indicator
    var furitenEl = $('furiten-pill');
    if (furitenEl) {
      var showFuriten = false;
      if (S.mode === 'riichi' && !seatLeftTable(mySt)) {
        if (currentWaits.length > 0) {
          showFuriten = R.isFuriten(mySt.hand, mySt.melds, mySt.discards, { mode: 'riichi' });
        } else if (canDiscard && S.selectedHandIdx >= 0 && S.selectedHandIdx < mySt.hand.length) {
          var remCheck = mySt.hand.slice();
          remCheck.splice(S.selectedHandIdx, 1);
          showFuriten = R.isFuriten(remCheck, mySt.melds, mySt.discards.concat([mySt.hand[S.selectedHandIdx]]), { mode: 'riichi' });
        }
      }
      furitenEl.classList.toggle('hidden', !showFuriten);
    }

    var tingBtn = $('btn-ting-hint');
    var tingTxt = $('ting-pill-text');
    if (previewWaits.length > 0) {
      var vis = computeVisibleCounts(S.mySeat);
      var totalRem = 0;
      for (var w = 0; w < previewWaits.length; w++) {
        totalRem += Math.max(0, 4 - (vis[previewWaits[w].tile] || 0));
      }
      tingBtn.classList.remove('hidden');
      tingTxt.textContent = '听牌 · 听' + previewWaits.length + '种(余' + totalRem + '张)';
      renderTingPopover(tingTitle, previewWaits, vis);
    } else {
      tingBtn.classList.add('hidden');
      S.tingPopoverOpen = false;
      $('ting-popover').classList.add('hidden');
    }

    renderCallBar(mySt, canDiscard);
  }

  function onSelfTileClick(idx, tileId, canDiscard, discardTingMap, lockedStanding, riichiBlocked) {
    if (S.autoPlayMode) {
      onManualPlayerAction();
      renderSelfHandAndControls();
      syncTurnClock();
      if (!canDiscard) return;
    } else if (S.consecutiveTimeouts > 0) {
      S.consecutiveTimeouts = 0;
    }
    if (!canDiscard) return;
    if (lockedStanding) {
      showToast(S.mode === 'xueliu' ? '🌊 血流已胡锁定手牌，只能打出刚摸到的牌喵~' : '⛩️ 立直状态锁定手牌，只能模切刚摸到的牌喵~', 2000);
      return;
    }
    if (riichiBlocked) {
      showToast('⛩️ 打出这张不能保持听牌，请选择带「立直」标记的牌喵~', 2000);
      return;
    }
    if (S.riichiSelecting) {
      if (S.selectedHandIdx === idx) {
        S.tingPopoverOpen = false;
        dispatchMyAction({ a: 'riichi', t: R.idToCode(tileId) });
        return;
      }
      S.selectedHandIdx = idx;
      S.tingPopoverOpen = Boolean(discardTingMap[tileId]);
      Sfx.draw();
      renderSelfHandAndControls();
      return;
    }
    if (S.selectedHandIdx === idx) {
      S.tingPopoverOpen = false;
      dispatchMyAction({ a: 'dis', t: R.idToCode(tileId) });
      return;
    }
    S.selectedHandIdx = idx;
    S.tingPopoverOpen = Boolean(discardTingMap[tileId]);
    Sfx.draw();
    renderSelfHandAndControls();
  }

  function renderTingPopover(title, waits, visibleCounts) {
    var pop = $('ting-popover');
    if (!S.tingPopoverOpen) {
      pop.classList.add('hidden');
      return;
    }
    pop.classList.remove('hidden');
    pop.innerHTML = '';
    pop.appendChild(el('div', 'ting-pop-title', title));
    var grid = el('div', 'ting-pop-grid');
    for (var i = 0; i < waits.length; i++) {
      var w = waits[i];
      var rem = Math.max(0, 4 - (visibleCounts[w.tile] || 0));
      var card = el('div', 'ting-wait-item');
      card.appendChild(createTileNode(w.tile, 'mj-tile-meld'));
      card.appendChild(el('div', 'ting-wait-meta', '余 ' + rem + ' 张'));
      card.appendChild(el('div', 'ting-wait-fan', w.maxFan > 0 ? (w.maxFan + '番') : '需立直'));
      grid.appendChild(card);
    }
    pop.appendChild(grid);
  }

  function renderAutoPlayUi(mySt, callBarVisible) {
    var toggleBtn = $('btn-autoplay');
    var banner = $('mj-autoplay-banner');
    var statusPill = $('turn-status-pill');
    var canUse = !S.isStandby && S.mySeat >= 0 && mySt && !seatLeftTable(mySt) &&
      S.phase !== 'idle' && S.phase !== 'end';

    if (!canUse) {
      if (toggleBtn) toggleBtn.classList.add('hidden');
      if (banner) banner.classList.add('hidden');
      return;
    }

    if (S.autoPlayMode) {
      if (toggleBtn) toggleBtn.classList.add('hidden');
      if (statusPill) statusPill.classList.add('hidden');
      if (banner) {
        banner.classList.remove('hidden');
        banner.classList.toggle('is-compact', Boolean(callBarVisible));
        var txtEl = banner.querySelector('.autoplay-banner-text');
        if (txtEl) txtEl.textContent = callBarVisible ? '🤖 托管中' : '🤖 托管代打中';
      }
    } else {
      if (toggleBtn) toggleBtn.classList.remove('hidden');
      if (banner) banner.classList.add('hidden');
    }
  }

  function renderCallBar(mySt, canDiscard) {
    var bar = $('call-bar');
    var statusPill = $('turn-status-pill');
    var chiPop = $('chi-picker');
    bar.innerHTML = '';
    chiPop.classList.add('hidden');

    // Case 1: Claiming another cat's discard (or QiangGang)
    var claim = getActiveClaimForMe();
    if (claim) {
      statusPill.classList.add('hidden');
      bar.classList.remove('hidden');

      if (claim.opts.hu) {
        var huBtn = el('button', 'call-btn call-hu');
        huBtn.type = 'button';
        var huTxt = claim.isQiangGang ? '抢杠胡' : (S.mode === 'riichi' ? '荣和' : '胡');
        huBtn.innerHTML = huTxt + ' <kbd>H</kbd>';
        huBtn.addEventListener('click', function () { dispatchMyAction({ a: 'hu' }); });
        bar.appendChild(huBtn);
      }
      if (claim.opts.gang) {
        var gnBtn = el('button', 'call-btn call-gang');
        gnBtn.type = 'button';
        gnBtn.innerHTML = (R.isSichuanFamily(S.mode) ? '刮风杠' : '杠') + ' <kbd>G</kbd>';
        gnBtn.addEventListener('click', function () { dispatchMyAction({ a: 'gang' }); });
        bar.appendChild(gnBtn);
      }
      if (claim.opts.peng) {
        var pgBtn = el('button', 'call-btn call-peng');
        pgBtn.type = 'button';
        pgBtn.innerHTML = '碰 <kbd>P</kbd>';
        pgBtn.addEventListener('click', function () { dispatchMyAction({ a: 'peng' }); });
        bar.appendChild(pgBtn);
      }
      if (claim.opts.chi && claim.opts.chi.length > 0) {
        var chBtn = el('button', 'call-btn call-chi', '吃');
        chBtn.type = 'button';
        chBtn.addEventListener('click', function () {
          onManualPlayerAction();
          if (claim.opts.chi.length === 1) {
            dispatchMyAction({
              a: 'chi',
              c: claim.opts.chi[0].map(R.idToCode)
            });
          } else {
            S.chiPickerOpen = !S.chiPickerOpen;
            renderChiPicker(claim);
          }
        });
        bar.appendChild(chBtn);
        if (S.chiPickerOpen) renderChiPicker(claim);
      }

      var passBtn = el('button', 'call-btn call-pass');
      passBtn.type = 'button';
      passBtn.innerHTML = '过 <kbd>Space</kbd>';
      passBtn.addEventListener('click', function () { dispatchMyAction({ a: 'pass' }); });
      bar.appendChild(passBtn);
      renderAutoPlayUi(mySt, true);
      return;
    }

    // Case 2: Self-turn actions (Zimo / Riichi / AnGang / BuGang)
    if (canDiscard) {
      var selfOpts = R.getSelfTurnActions(mySt.hand, mySt.melds, buildSelfTurnCtx(S.mySeat));
      var hasSpecial = selfOpts.zimo || selfOpts.canRiichi || S.riichiSelecting ||
        selfOpts.angang.length > 0 || selfOpts.bugang.length > 0;
      if (hasSpecial) {
        statusPill.classList.add('hidden');
        bar.classList.remove('hidden');
        if (selfOpts.zimo) {
          var zmBtn = el('button', 'call-btn call-hu');
          zmBtn.type = 'button';
          zmBtn.innerHTML = (S.mode === 'riichi' ? '自摸' : '自摸胡') + ' <kbd>H</kbd>';
          zmBtn.addEventListener('click', function () { dispatchMyAction({ a: 'zimo' }); });
          bar.appendChild(zmBtn);
        }
        if (S.mode === 'riichi' && (selfOpts.canRiichi || S.riichiSelecting)) {
          if (S.riichiSelecting) {
            var cancelR = el('button', 'call-btn call-pass');
            cancelR.type = 'button';
            cancelR.textContent = '取消立直';
            cancelR.addEventListener('click', function () {
              onManualPlayerAction();
              S.riichiSelecting = false;
              S.selectedHandIdx = -1;
              renderSelfHandAndControls();
            });
            bar.appendChild(cancelR);
          } else {
            var rBtn = el('button', 'call-btn call-riichi');
            rBtn.type = 'button';
            rBtn.innerHTML = '立直 <kbd>R</kbd>';
            rBtn.addEventListener('click', function () {
              onManualPlayerAction();
              S.riichiSelecting = true;
              // Pre-select first legal Riichi discard so user can confirm immediately or pick another
              var firstLegal = selfOpts.riichiDiscards[0];
              S.selectedHandIdx = mySt.hand.lastIndexOf(firstLegal);
              showToast('⛩️ 请点击带「立直」标的牌（再点一次宣言立直并供托1000点）', 2600);
              renderSelfHandAndControls();
            });
            bar.appendChild(rBtn);
          }
        }
        if (selfOpts.angang.length > 0) {
          var agTile = selfOpts.angang[0];
          var agBtn = el('button', 'call-btn call-gang');
          agBtn.type = 'button';
          agBtn.textContent = (R.isSichuanFamily(S.mode) ? '下雨暗杠 ' : '暗杠 ') + R.getTileShort(agTile);
          agBtn.addEventListener('click', function () {
            dispatchMyAction({ a: 'angang', t: R.idToCode(agTile) });
          });
          bar.appendChild(agBtn);
        }
        if (selfOpts.bugang.length > 0) {
          var bgTile = selfOpts.bugang[0];
          var bgBtn = el('button', 'call-btn call-gang');
          bgBtn.type = 'button';
          bgBtn.textContent = (R.isSichuanFamily(S.mode) ? '刮风补杠 ' : '补杠 ') + R.getTileShort(bgTile);
          bgBtn.addEventListener('click', function () {
            dispatchMyAction({ a: 'bugang', t: R.idToCode(bgTile) });
          });
          bar.appendChild(bgBtn);
        }
        renderAutoPlayUi(mySt, true);
        return;
      }
    }

    // Case 3: Plain status hint pill
    bar.classList.add('hidden');
    statusPill.classList.remove('hidden');
    if (seatLeftTable(mySt)) {
      statusPill.textContent = S.phase === 'end' ? '你已胡牌结算完成！' : '你已胡牌锁定胜局，观战剩余血战中...';
    } else if (S.phase === 'dingque') {
      statusPill.textContent = mySt.voidSuit ? '已定缺，等待其他猫猫...' : '请在牌桌中央选择定缺花色';
    } else if (S.phase === 'end') {
      statusPill.textContent = '本局已结束，可随时开启新一局';
    } else if (S.online && !S.isHost && S.guestActionInFlight) {
      statusPill.textContent = '操作同步中...';
    } else if (canDiscard) {
      if (S.mode === 'xueliu' && mySt.lockedHu) {
        statusPill.textContent = '🔥 血流已胡×' + mySt.huCount + '！点击右侧摸牌打出，继续连胡';
      } else if (S.mode === 'riichi' && mySt.riichi) {
        statusPill.textContent = '⛩️ 立直中 · 自动模切等待胡牌...';
      } else {
        statusPill.textContent = S.selectedHandIdx >= 0 ? '再点一次打出该牌（或按 Enter）' : '轮到你啦！单击选牌，再点出牌';
      }
    } else {
      var cur = S.seats[S.turnSeat];
      statusPill.textContent = '等待 ' + (cur ? cur.name : '对手') + ' 行动...';
    }
    renderAutoPlayUi(mySt, false);
  }

  function renderChiPicker(claim) {
    var pop = $('chi-picker');
    if (!S.chiPickerOpen || !claim || !claim.opts.chi.length) {
      pop.classList.add('hidden');
      return;
    }
    pop.classList.remove('hidden');
    pop.innerHTML = '';
    for (var i = 0; i < claim.opts.chi.length; i++) {
      (function (pair) {
        var seq = [pair[0], pair[1], claim.tile].sort(function (a, b) { return a - b; });
        var btn = el('button', 'chi-choice-btn');
        btn.type = 'button';
        for (var j = 0; j < seq.length; j++) {
          btn.appendChild(createTileNode(seq[j], 'mj-tile-river'));
        }
        btn.addEventListener('click', function () {
          dispatchMyAction({ a: 'chi', c: pair.map(R.idToCode) });
        });
        pop.appendChild(btn);
      })(claim.opts.chi[i]);
    }
  }

  function renderDingqueOverlay() {
    var ov = $('dingque-overlay');
    var btns = $('dingque-btns');
    var mySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
    if (!R.isSichuanFamily(S.mode) || S.phase !== 'dingque' || !mySt || mySt.voidSuit) {
      ov.classList.add('hidden');
      return;
    }

    var titleEl = $('dingque-title');
    if (titleEl) {
      titleEl.textContent = (S.mode === 'xueliu' ? '🌊 四川血流成河' : '🌶️ 四川血战') + ' · 请选择定缺花色';
    }

    ov.classList.remove('hidden');
    btns.innerHTML = '';
    var rec = R.chooseAiDingque(mySt.hand);
    var suitCounts = { w: 0, t: 0, b: 0 };
    for (var i = 0; i < mySt.hand.length; i++) {
      var s = R.getTileSuit(mySt.hand[i]);
      if (suitCounts[s] !== undefined) suitCounts[s]++;
    }

    var list = [
      { key: 'w', title: '缺 万', color: '#D6304A' },
      { key: 't', title: '缺 条', color: '#159462' },
      { key: 'b', title: '缺 筒', color: '#2663D4' }
    ];
    for (var k = 0; k < list.length; k++) {
      (function (item) {
        var btn = el('button', 'dq-btn dq-suit-' + item.key + (item.key === rec ? ' is-rec' : ''));
        btn.type = 'button';
        if (item.key === rec) {
          btn.appendChild(el('span', 'dq-rec-tag', 'AI推荐'));
        }
        var suitEl = el('span', 'dq-btn-suit', item.title);
        suitEl.style.color = item.color;
        btn.appendChild(suitEl);
        btn.appendChild(el('span', 'dq-btn-count', '手牌 ' + suitCounts[item.key] + ' 张'));
        btn.addEventListener('click', function () {
          dispatchMyAction({ a: 'dq', t: item.key });
        });
        btns.appendChild(btn);
      })(list[k]);
    }
  }

  function renderEmotePopover() {
    var pop = $('emote-popover');
    if (!S.emotePopoverOpen) {
      pop.classList.add('hidden');
      return;
    }
    pop.classList.remove('hidden');
    if (pop.childElementCount === 0) {
      for (var i = 0; i < EMOTES.length; i++) {
        (function (em) {
          var b = el('button', 'emote-opt-btn', em.label);
          b.type = 'button';
          b.addEventListener('click', function () {
            S.emotePopoverOpen = false;
            pop.classList.add('hidden');
            var seatIdx = viewSeat();
            showSeatBubble(seatIdx, em.text);
            petReact(em.react, 1800);
            sendWire({ k: 'em', s: seatIdx, id: em.id });
          });
          pop.appendChild(b);
        })(EMOTES[i]);
      }
    }
  }

  function renderAll() {
    for (var rel = 0; rel < 4; rel++) renderSeatCard(rel);
    renderOpponentRacks();
    renderRiversAndCompass();
    renderSelfHandAndControls();
    renderDingqueOverlay();
    renderEmotePopover();
    syncTurnClock();
  }

  // ========================================================================= Modals (Mode Picker, Settlement & Rules)

  function showModal(id) {
    var m = $(id);
    if (m) m.classList.remove('hidden');
  }

  function hideModal(id) {
    var m = $(id);
    if (m) m.classList.add('hidden');
  }

  function openModePickerModal() {
    var grid = $('mode-grid');
    if (!grid) return;
    grid.innerHTML = '';

    for (var i = 0; i < R.MODE_LIST.length; i++) {
      (function (m) {
        var isActive = S.mode === m.id;
        var card = el('button', 'mode-card mc-' + m.theme + (isActive ? ' is-active' : ''));
        card.type = 'button';
        card.setAttribute('data-mode-id', m.id);

        var top = el('div', 'mc-top');
        var topLeft = el('div', 'mc-top-left');
        topLeft.appendChild(el('span', 'mc-icon-badge', m.icon));
        topLeft.appendChild(el('span', 'mc-count-pill', m.tileCount + '张'));
        top.appendChild(topLeft);
        if (isActive) {
          top.appendChild(el('span', 'mc-active-badge', '✓ 当前'));
        }
        card.appendChild(top);

        card.appendChild(el('div', 'mc-name', m.name));
        card.appendChild(el('div', 'mc-desc', m.desc));

        var tagsRow = el('div', 'mc-tags');
        for (var t = 0; t < m.tags.length; t++) {
          tagsRow.appendChild(el('span', 'mc-tag', m.tags[t]));
        }
        card.appendChild(tagsRow);

        card.addEventListener('click', function () {
          hideModal('mode-modal');
          if (S.online && !S.isHost) {
            showToast('联机模式下由房主切换规则喵~', 2200);
            return;
          }
          if (S.mode !== m.id) {
            startNewRound(m.id, false);
            showToast('已切换至 ' + m.icon + ' ' + m.name + '（' + m.tileCount + '张）！', 2200);
          }
        });

        grid.appendChild(card);
      })(R.MODE_LIST[i]);
    }

    showModal('mode-modal');
  }

  function openSettlementModal() {
    var titleEl = $('settle-title');
    var subEl = $('settle-subtitle');
    var winnersEl = $('settle-winners');
    var scoresEl = $('settle-scores');

    winnersEl.innerHTML = '';
    scoresEl.innerHTML = '';
    $('btn-reopen-settle').classList.add('hidden');

    if (S.winners.length === 0) {
      if (R.isSichuanFamily(S.mode)) {
        titleEl.textContent = (S.mode === 'xueliu' ? '血流成河' : '荒庄流局') + ' · 查大叫';
        subEl.textContent = S.chaDaJiao && S.chaDaJiao.details && S.chaDaJiao.details.length > 0
          ? '已按最大番数结算未听牌对听牌玩家的赔付'
          : '牌墙全部摸完，本局无胡牌';
        var emptyNote = el('div', 'winner-block');
        emptyNote.textContent = S.chaDaJiao
          ? '听牌座位：' + (S.chaDaJiao.tingSeats.length
            ? S.chaDaJiao.tingSeats.map(function (s) { return S.seats[s].name; }).join('、')
            : '无')
          : '换庄进入下一局继续切磋吧喵~';
        winnersEl.appendChild(emptyNote);
      } else if (S.mode === 'riichi') {
        titleEl.textContent = '⛩️ 荒牌流局 · 不听罚符';
        var tSeats = S.riichiDrawSettle ? S.riichiDrawSettle.tingSeats : [];
        subEl.textContent = tSeats.length > 0 && tSeats.length < 4
          ? '未听牌玩家向听牌玩家支付合计 3000 点（场供立直棒保留至下局）'
          : '全员同听或全员未听，场供立直棒保留至下局';
        var rNote = el('div', 'winner-block');
        rNote.textContent = '听牌：' + (tSeats.length ? tSeats.map(function (s) { return S.seats[s].name; }).join('、') : '无') +
          (S.riichiSticks > 0 ? ' · 场上保留立直棒 ×' + S.riichiSticks : '');
        winnersEl.appendChild(rNote);
      } else {
        titleEl.textContent = '本局流局';
        subEl.textContent = '牌墙全部摸完，本局无胡牌';
        var drawNote = el('div', 'winner-block');
        drawNote.textContent = '换庄进入下一局继续切磋吧喵~';
        winnersEl.appendChild(drawNote);
      }
    } else {
      var firstW = S.winners[0];
      if (S.mode === 'xueliu') {
        titleEl.textContent = '🌊 血流成河 · 本局总结算';
        subEl.textContent = '本局共胡牌 ' + S.winners.length + ' 次' +
          (S.chaDaJiao && S.chaDaJiao.details && S.chaDaJiao.details.length > 0 ? ' · 含未胡查大叫' : '');
      } else if (S.mode === 'sichuan') {
        titleEl.textContent = '🌶️ 血战到底 · 本局结算';
        subEl.textContent = '共有 ' + S.winners.length + ' 只猫猫成功胡牌' +
          (S.chaDaJiao && S.chaDaJiao.details && S.chaDaJiao.details.length > 0 ? ' · 含荒庄查大叫' : '');
      } else if (S.mode === 'riichi') {
        var tierPrefix = firstW.fanRes.tier ? firstW.fanRes.tier + ' · ' : '';
        titleEl.textContent = '⛩️ ' + tierPrefix + (firstW.isZimo ? '自摸和了!' : (firstW.isQiangGang ? '抢杠荣和!' : '荣和!'));
        subEl.textContent = S.seats[firstW.seat].name + ' 赢得本局' +
          (!firstW.isZimo ? '（放铳：' + S.seats[firstW.fromSeat].name + '）' : '') +
          (firstW.riichiPot > 0 ? ' · 独吞供托 +' + firstW.riichiPot : '');
      } else {
        var modeMeta = R.getModeMeta(S.mode);
        titleEl.textContent = modeMeta.icon + ' ' + (firstW.isZimo ? '自摸胡牌!' : (firstW.isQiangGang ? '抢杠胡牌!' : '点炮胡牌!'));
        subEl.textContent = S.seats[firstW.seat].name + ' 赢得本局' +
          (!firstW.isZimo ? '（点炮：' + S.seats[firstW.fromSeat].name + '）' : '');
      }

      for (var w = 0; w < S.winners.length; w++) {
        var wi = S.winners[w];
        var wSeat = S.seats[wi.seat];
        var block = el('div', 'winner-block');

        var topRow = el('div', 'winner-top');
        var who = el('div', 'winner-who');
        var how = wi.isZimo
          ? '自摸'
          : (wi.isQiangGang ? '抢杠胡' : (S.mode === 'riichi' ? '荣和 ' : '胡 ') + S.seats[wi.fromSeat].name);
        var xueliuIdx = S.mode === 'xueliu' ? ' [第' + (wi.huIndex || (w + 1)) + '胡]' : '';
        who.textContent = '🏆 ' + wSeat.name + ' · ' + how + xueliuIdx;
        topRow.appendChild(who);
        var scoreSummary = S.mode === 'riichi'
          ? wi.fanRes.totalFan + '番 · ' + (wi.fanRes.tier ? wi.fanRes.tier + ' ' : '') + wi.fanRes.points + '点'
          : wi.fanRes.totalFan + '番 · 基础 ' + wi.fanRes.points;
        topRow.appendChild(el('div', 'winner-fan-total', scoreSummary));
        block.appendChild(topRow);

        var tilesRow = el('div', 'winner-tiles-row');
        for (var m = 0; m < wi.melds.length; m++) {
          var mg = el('div', 'meld-group');
          for (var mt = 0; mt < wi.melds[m].tiles.length; mt++) {
            mg.appendChild(createTileNode(wi.melds[m].tiles[mt], 'mj-tile-meld'));
          }
          tilesRow.appendChild(mg);
        }
        for (var h = 0; h < wi.hand.length; h++) {
          var tCls = 'mj-tile-settle' + (R.isWildcardTile(wi.hand[h], S.mode) ? ' is-wildcard' : '');
          tilesRow.appendChild(createTileNode(wi.hand[h], tCls));
        }
        tilesRow.appendChild(createTileNode(wi.winTile, 'mj-tile-settle is-win-tile'));
        block.appendChild(tilesRow);

        var fanRow = el('div', 'winner-fan-tags');
        for (var f = 0; f < wi.fanRes.fans.length; f++) {
          var fn = wi.fanRes.fans[f];
          fanRow.appendChild(el('span', 'fan-tag', fn.label + ' +' + fn.fan + '番'));
        }
        if (wi.riichiPot > 0) {
          fanRow.appendChild(el('span', 'fan-tag', '立直供托 +' + wi.riichiPot));
        }
        block.appendChild(fanRow);

        // 抓鸟 (hongzhong) / 买马 (guangdong) Visual Bonus Strip!
        if (wi.bonus && wi.bonus.tiles && wi.bonus.tiles.length > 0) {
          var isBird = S.mode === 'hongzhong';
          var mult = 1 + (wi.bonus.hitCount || 0);
          var bStrip = el('div', 'bonus-flip-strip');
          var bInfo = el('div', 'bonus-flip-info');
          bInfo.appendChild(el('div', 'bonus-flip-title',
            (isBird ? '🐦 抓鸟开奖 · 中 ' : '🐎 买马开奖 · 中 ') + wi.bonus.hitCount + (isBird ? ' 鸟' : ' 马') +
            ' (总分 ×' + mult + ')'
          ));
          bInfo.appendChild(el('div', 'bonus-flip-sub',
            isBird ? '中鸟牌：1 / 5 / 9 或 红中' : '中马牌：1 / 5 / 9 或 东 / 红中'
          ));
          bStrip.appendChild(bInfo);

          var bTiles = el('div', 'bonus-flip-tiles');
          for (var bt = 0; bt < wi.bonus.tiles.length; bt++) {
            var item = wi.bonus.tiles[bt];
            var wrap = el('div', 'bonus-tile-wrap ' + (item.hit ? 'is-hit' : 'is-miss'));
            wrap.appendChild(createTileNode(item.tile, 'mj-tile-bonus'));
            wrap.appendChild(el('span', 'bonus-hit-chip', item.hit ? (isBird ? '中鸟!' : '中马!') : '未中'));
            bTiles.appendChild(wrap);
          }
          bStrip.appendChild(bTiles);
          block.appendChild(bStrip);
        }

        winnersEl.appendChild(block);
      }
    }

    for (var s = 0; s < 4; s++) {
      var st = S.seats[s];
      var cell = el('div', 'score-cell' + (s === S.mySeat ? ' is-self' : ''));
      var extraHu = S.mode === 'xueliu' && st.huCount > 0 ? ' 🔥×' + st.huCount : '';
      cell.appendChild(el('div', 'score-cell-name', st.name + (s === S.mySeat ? ' (你)' : '') + extraHu));
      var dStr = st.roundDelta > 0 ? '+' + st.roundDelta : String(st.roundDelta);
      var dCls = st.roundDelta > 0 ? 'delta-pos' : st.roundDelta < 0 ? 'delta-neg' : 'delta-zero';
      cell.appendChild(el('div', 'score-cell-delta ' + dCls, dStr));
      cell.appendChild(el('div', 'score-cell-total', '总分 ' + st.score));
      scoresEl.appendChild(cell);
    }

    var switchBtn = $('btn-settle-switch-mode');
    if (switchBtn) {
      switchBtn.textContent = '切换玩法 (6种)';
    }
    var nextBtn = $('btn-settle-next');
    if (nextBtn) {
      clearNrReqUi(false);
      var isGuestSettle = S.online && !S.isHost;
      var remMs = isGuestSettle ? Math.max(0, (S.nrReqCooldownUntil || 0) - Date.now()) : 0;
      nextBtn.disabled = remMs > 0;
      nextBtn.textContent = isGuestSettle
        ? (remMs > 0
          ? '⏳ 已催房主开下一局…'
          : (S.isStandby ? '🔔 催房主再来一局 (下局上桌)' : '🔔 催房主再来一局'))
        : '再来一局';
      if (remMs > 0) {
        S.nrReqResetTimer = window.setTimeout(function () {
          S.nrReqResetTimer = null;
          var btn = $('btn-settle-next');
          if (btn && S.online && !S.isHost && S.phase === 'end') {
            btn.disabled = false;
            btn.textContent = S.isStandby ? '🔔 催房主再来一局 (下局上桌)' : '🔔 催房主再来一局';
          }
        }, remMs);
      }
    }

    renderSettleLeaderboardBanner();
    showModal('settle-modal');
  }

  // ========================================================================= Option C Global Leaderboard Modal (Unified Cat Coins)

  var LB_MODE_LABELS = {
    all: '全部玩法',
    sichuan: '川麻血战',
    xueliu: '川麻血流',
    hongzhong: '红中赖子',
    guangdong: '广东推倒胡',
    riichi: '日本立直',
    classic: '国标大众'
  };

  function formatWinRatePct(row, scope) {
    if (!row) return 0;
    var g = scope === 'online' && typeof row.online_games === 'number' ? row.online_games : (Number(row.games) || 0);
    var w = scope === 'online' && typeof row.online_wins === 'number' ? row.online_wins : (Number(row.wins) || 0);
    var wr = typeof row.win_rate === 'number' && isFinite(row.win_rate) ? row.win_rate : null;
    if (wr !== null) {
      if (wr > 1) return Math.max(0, Math.min(100, Math.round(wr)));
      if (wr === 1 && g > 0 && w < g) return 1;
      return Math.max(0, Math.min(100, Math.round(wr * 100)));
    }
    return g > 0 ? Math.round((w / g) * 100) : 0;
  }

  function extractItemCoins(row) {
    if (!row) return 0;
    if (typeof row.coins === 'number' && isFinite(row.coins)) return Math.max(0, Math.round(row.coins));
    if (typeof row.balance === 'number' && isFinite(row.balance)) return Math.max(0, Math.round(row.balance));
    if (typeof row.rank_score === 'number' && isFinite(row.rank_score)) return Math.max(0, Math.round(row.rank_score));
    return 0;
  }

  function extractBestFan(row) {
    if (!row) return 0;
    var m = row.best_metric;
    if (typeof m === 'number' && isFinite(m)) return Math.max(0, Math.round(m));
    if (m && typeof m === 'object' && typeof m.best_fan === 'number' && isFinite(m.best_fan)) {
      return Math.max(0, Math.round(m.best_fan));
    }
    if (typeof row.best_fan === 'number' && isFinite(row.best_fan)) return Math.max(0, Math.round(row.best_fan));
    if (typeof row.extra_a === 'number' && isFinite(row.extra_a)) return Math.max(0, Math.round(row.extra_a));
    return 0;
  }

  function extractZimoCount(row) {
    if (!row) return 0;
    if (typeof row.zimo_wins === 'number' && isFinite(row.zimo_wins)) return Math.max(0, Math.round(row.zimo_wins));
    if (typeof row.zimo === 'number' && isFinite(row.zimo)) return Math.max(0, Math.round(row.zimo));
    if (typeof row.extra_b === 'number' && isFinite(row.extra_b)) return Math.max(0, Math.round(row.extra_b));
    if (row.best_metric && typeof row.best_metric === 'object' && typeof row.best_metric.zimo === 'number' && isFinite(row.best_metric.zimo)) {
      return Math.max(0, Math.round(row.best_metric.zimo));
    }
    return 0;
  }

  function buildLbAvatarNode(breed, slotIdx, photoUrl) {
    var wrap = el('span', 'lb-avatar');
    if (typeof photoUrl === 'string' && photoUrl.indexOf('data:image/') === 0) {
      var img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.src = photoUrl;
      wrap.appendChild(img);
    } else {
      wrap.innerHTML = getCatPortraitSvg(breed || 'black', slotIdx % 4);
    }
    return wrap;
  }

  function syncLeaderboardFilterUi() {
    var boardTabs = document.querySelectorAll('#lb-modal .lb-board-tab');
    for (var b = 0; b < boardTabs.length; b++) {
      var isGlobalTab = boardTabs[b].getAttribute('data-board') === 'global';
      var activeBoard = isGlobalTab === Boolean(S.lbGlobal);
      boardTabs[b].classList.toggle('active', activeBoard);
      boardTabs[b].setAttribute('aria-selected', activeBoard ? 'true' : 'false');
    }

    var scopeTabs = document.querySelectorAll('#lb-modal .lb-scope-tab');
    for (var i = 0; i < scopeTabs.length; i++) {
      var activeScope = scopeTabs[i].getAttribute('data-scope') === S.lbScope;
      scopeTabs[i].classList.toggle('active', activeScope);
      scopeTabs[i].setAttribute('aria-selected', activeScope ? 'true' : 'false');
    }

    var modeBar = $('lb-mode-pills');
    var toolbar = document.querySelector('#lb-modal .lb-toolbar');
    if (modeBar) {
      modeBar.classList.toggle('hidden', Boolean(S.lbGlobal));
    }
    if (toolbar) {
      toolbar.classList.toggle('has-modes', !S.lbGlobal);
    }

    var modePills = document.querySelectorAll('#lb-mode-pills .lb-mode-pill');
    for (var j = 0; j < modePills.length; j++) {
      modePills[j].classList.toggle('active', modePills[j].getAttribute('data-mode') === S.lbMode);
    }

    var titleEl = $('lb-title');
    if (titleEl) {
      titleEl.textContent = S.lbGlobal ? '🪙 全服猫猫币总榜' : '🀄 四猫麻将 · 猫猫币排行';
    }
    var headPlayer = $('lb-head-player');
    if (headPlayer) {
      headPlayer.textContent = S.lbGlobal ? '全服猫友' : '雀神猫';
    }
    var headExtra = $('lb-head-extra');
    if (headExtra) {
      headExtra.textContent = S.lbGlobal ? '胜局 / 连胜' : '最高番 / 自摸';
    }
    var lbHeaderWrap = document.querySelector('#lb-modal .lb-header-title-wrap');
    if (lbHeaderWrap) {
      var ruleHint = $('lb-rule-hint');
      if (!ruleHint) {
        ruleHint = el('p', 'lb-rule-hint', '');
        ruleHint.id = 'lb-rule-hint';
        lbHeaderWrap.appendChild(ruleHint);
      }
      ruleHint.textContent = '🪙 联机对战结算猫猫币 · AI 练牌不计币 · 跌破 1,000 可领救济金';
    }
  }

  function renderLeaderboardMeBar(res, mode, scope, isGlobal) {
    var bar = $('lb-me-bar');
    if (!bar) return;
    bar.innerHTML = '';

    var myNick = (S.selfMeta && S.selfMeta.name) || '小黑猫';
    var myBreed = (S.selfMeta && S.selfMeta.breed) || 'black';
    var myPhoto = (S.selfMeta && S.selfMeta.avatarDataUrl) || '';

    var left = el('div', 'lb-me-left');
    left.appendChild(el('span', 'lb-me-label', isGlobal ? '我的全服排名' : '我的麻将排名'));
    left.appendChild(buildLbAvatarNode(myBreed, 0, myPhoto));

    var metrics = el('div', 'lb-me-metrics');
    var displayCoins = S.catCoins;

    if (res && res.ok) {
      var me = res.me || null;
      var totalPlayers = Number(res.total_players) || 0;
      if (me) {
        var rRank = me.rank || me.global_rank || '-';
        var meCoins = extractCoinsNumber(me);
        if (meCoins !== null) displayCoins = meCoins;
        left.appendChild(el('span', 'lb-player-name', me.player_name || myNick));
        left.appendChild(el('span', 'lb-me-rank-pill', '第 ' + rRank + ' 名' + (totalPlayers > 0 ? ' / ' + totalPlayers : '')));

        var mePct = formatWinRatePct(me, scope);
        var meGames = scope === 'online' && typeof me.online_games === 'number' ? me.online_games : (Number(me.games) || 0);
        var meFan = extractBestFan(me);
        var meZimo = extractZimoCount(me);

        var coinChip = el('span', 'lb-me-chip is-coins' + (displayCoins < CAT_COINS_RELIEF_THRESHOLD ? ' is-low' : ''), '🪙 ' + formatCoins(displayCoins));
        metrics.appendChild(coinChip);
        metrics.appendChild(el('span', 'lb-me-chip', mePct + '% · ' + meGames + '局'));
        if (!isGlobal && (meFan > 0 || meZimo > 0)) {
          var hlTxt = (meFan > 0 ? meFan + '番' : '') + (meFan > 0 && meZimo > 0 ? ' · ' : '') + (meZimo > 0 ? '自摸' + meZimo : '');
          metrics.appendChild(el('span', 'lb-me-chip', '🀄 ' + hlTxt));
        }
      } else {
        left.appendChild(el('span', 'lb-player-name', myNick));
        left.appendChild(el('span', 'lb-me-rank-pill', '暂未上榜'));
        var locPct0 = S.stats.games > 0 ? Math.round((S.stats.wins / S.stats.games) * 100) : 0;
        metrics.appendChild(el('span', 'lb-me-chip is-coins' + (displayCoins < CAT_COINS_RELIEF_THRESHOLD ? ' is-low' : ''), '🪙 ' + formatCoins(displayCoins)));
        metrics.appendChild(el('span', 'lb-me-chip', locPct0 + '% · ' + (S.stats.games || 0) + '局'));
      }
    } else {
      left.appendChild(el('span', 'lb-player-name', myNick));
      left.appendChild(el('span', 'lb-me-rank-pill', '离线本地模式'));
      var locGames = Number(S.stats.games) || 0;
      var locWins = Number(S.stats.wins) || 0;
      var locPct = locGames > 0 ? Math.round((locWins / locGames) * 100) : 0;
      metrics.appendChild(el('span', 'lb-me-chip is-coins' + (displayCoins < CAT_COINS_RELIEF_THRESHOLD ? ' is-low' : ''), '🪙 ' + formatCoins(displayCoins)));
      metrics.appendChild(el('span', 'lb-me-chip', locPct + '% · ' + locGames + '局'));
    }

    if (displayCoins < CAT_COINS_RELIEF_THRESHOLD) {
      var meReliefBtn = el('button', 'hud-btn hud-btn-relief lb-me-relief-btn', S.reliefClaiming ? '🎁 领取中…' : '🎁 领1000救济金');
      meReliefBtn.type = 'button';
      meReliefBtn.disabled = Boolean(S.reliefClaiming);
      meReliefBtn.addEventListener('click', function () {
        claimCatCoinsRelief();
      });
      metrics.appendChild(meReliefBtn);
    }

    bar.appendChild(left);
    bar.appendChild(metrics);
  }

  function renderLeaderboardOffline(mode, scope, isGlobal) {
    var subEl = $('lb-subtitle');
    var badgeEl = $('lb-total-badge');
    var listEl = $('lb-list');
    var boardName = isGlobal ? '🪙 全服猫猫币总榜' : ('🀄 麻将榜 · ' + (LB_MODE_LABELS[mode] || '全部玩法'));
    var scopeName = scope === 'online' ? '仅联机' : '全部对局';

    if (subEl) subEl.textContent = boardName + ' · ' + scopeName + ' · 离线本地模式';
    if (badgeEl) badgeEl.textContent = '离线模式';

    if (listEl) {
      listEl.innerHTML = '';
      var box = el('div', 'lb-empty-state');
      box.appendChild(el('div', 'lb-empty-icon', '☁️'));
      box.appendChild(el('div', 'lb-empty-title', '当前为离线本地模式 · 全服猫猫币榜暂不可用'));
      box.appendChild(el('div', 'lb-empty-sub', '连上网络并在 KuroCat 桌面端打开后即可自动同步全服猫猫币总榜与麻将榜，下方已展示你的本地余额与战绩！'));
      listEl.appendChild(box);
    }

    renderLeaderboardMeBar({ ok: false, offline: true }, mode, scope, isGlobal);
  }

  function renderLeaderboardRows(res, mode, scope, isGlobal) {
    var subEl = $('lb-subtitle');
    var badgeEl = $('lb-total-badge');
    var listEl = $('lb-list');
    var modeName = LB_MODE_LABELS[mode] || '全部玩法';
    var scopeName = scope === 'online' ? '🐾 仅联机' : '全部对局';
    var top = Array.isArray(res.top) ? res.top : [];
    var totalPlayers = Number(res.total_players) || top.length;

    if (res.me) {
      var syncedMeCoins = extractCoinsNumber(res.me);
      if (syncedMeCoins !== null && syncedMeCoins !== S.catCoins) {
        S.catCoins = syncedMeCoins;
        saveStorage();
        updateCoinsUi();
      }
    }

    if (subEl) {
      subEl.textContent = isGlobal
        ? ('🪙 全服通用猫猫币总榜（斗地主 / 麻将 / 掼蛋互通） · ' + scopeName + ' · 共 ' + totalPlayers + ' 位猫友')
        : ('🀄 四猫麻将 · ' + modeName + ' · ' + scopeName + ' · 共 ' + totalPlayers + ' 位雀神猫');
    }
    if (badgeEl) {
      badgeEl.textContent = 'Top ' + Math.min(30, top.length) + ' / ' + totalPlayers;
    }

    if (listEl) {
      listEl.innerHTML = '';
      if (top.length === 0) {
        var empty = el('div', 'lb-empty-state');
        empty.appendChild(el('div', 'lb-empty-icon', isGlobal ? '🪙' : '🀄'));
        empty.appendChild(el('div', 'lb-empty-title', isGlobal ? '全服猫猫币总榜暂无上榜记录' : ('《' + modeName + '》暂无上榜雀神猫')));
        empty.appendChild(el('div', 'lb-empty-sub', '完成一局联机对战即可赢取猫猫币率先登顶，快来开牌冲榜喵~'));
        listEl.appendChild(empty);
      } else {
        var myId = getPlayerId();
        var medals = ['🥇', '🥈', '🥉'];
        for (var i = 0; i < top.length && i < 30; i++) {
          var item = top[i] || {};
          var rankNum = Number(item.rank) || (i + 1);
          var isMe = Boolean(item.player_id && item.player_id === myId);
          var rowCls = 'lb-row';
          if (rankNum === 1) rowCls += ' rank-1';
          else if (rankNum === 2) rowCls += ' rank-2';
          else if (rankNum === 3) rowCls += ' rank-3';
          if (isMe) rowCls += ' is-me';

          var row = el('div', rowCls);
          row.setAttribute('role', 'listitem');

          var rankCell = el('span', 'lb-cell-rank', rankNum <= 3 ? medals[rankNum - 1] : ('#' + rankNum));
          row.appendChild(rankCell);

          var playerCell = el('span', 'lb-cell-player');
          var avatarPhoto = isMe ? (S.selfMeta && S.selfMeta.avatarDataUrl) : '';
          playerCell.appendChild(buildLbAvatarNode(item.breed || 'black', i, avatarPhoto));
          playerCell.appendChild(el('span', 'lb-player-name', item.player_name || '神秘雀猫'));
          if (isMe) {
            playerCell.appendChild(el('span', 'lb-me-tag', '我'));
          }
          row.appendChild(playerCell);

          var coinsVal = extractItemCoins(item);
          var scoreCell = el('span', 'lb-cell-score');
          scoreCell.appendChild(el('span', 'lb-coins-badge', '🪙 ' + formatCoins(coinsVal)));
          row.appendChild(scoreCell);

          var winsDisp = scope === 'online' && typeof item.online_wins === 'number'
            ? item.online_wins
            : (Number(item.wins) || 0);
          var gamesDisp = scope === 'online' && typeof item.online_games === 'number'
            ? item.online_games
            : (Number(item.games) || 0);
          var wrPct = formatWinRatePct(item, scope);
          var wrCell = el('span', 'lb-cell-wr', wrPct + '% · ' + gamesDisp + '局');
          wrCell.title = winsDisp + '胜 / ' + gamesDisp + '局' +
            (typeof item.online_wins === 'number' ? '（联机 ' + item.online_wins + '胜）' : '');
          row.appendChild(wrCell);

          var extraCell = el('span', 'lb-cell-extra');
          if (isGlobal) {
            var streakVal = Number(item.best_streak) || 0;
            extraCell.appendChild(el('span', 'lb-zimo-pill', winsDisp + '胜'));
            if (streakVal > 0) {
              extraCell.appendChild(el('span', 'lb-streak-pill', '🔥' + streakVal + '连'));
            }
          } else {
            var fanVal = extractBestFan(item);
            var zimoVal = extractZimoCount(item);
            if (fanVal > 0) {
              extraCell.appendChild(el('span', 'lb-fan-pill', fanVal + '番'));
            }
            if (zimoVal > 0) {
              extraCell.appendChild(el('span', 'lb-zimo-pill', '自摸' + zimoVal));
            }
            if (fanVal <= 0 && zimoVal <= 0) {
              extraCell.appendChild(el('span', 'lb-muted-dash', '-'));
            }
          }
          row.appendChild(extraCell);

          listEl.appendChild(row);
        }
      }
    }

    renderLeaderboardMeBar(res, mode, scope, isGlobal);
  }

  function fetchLeaderboard() {
    var reqSeq = ++S.lbReqSeq;
    var isGlobal = Boolean(S.lbGlobal);
    var mode = S.lbMode;
    var scope = S.lbScope;
    var myId = getPlayerId();
    syncLeaderboardFilterUi();

    var lbSdk = getLeaderboardSdk();
    if (!lbSdk || typeof lbSdk.get !== 'function') {
      renderLeaderboardOffline(mode, scope, isGlobal);
      return Promise.resolve({ ok: false, offline: true });
    }

    var subEl = $('lb-subtitle');
    var listEl = $('lb-list');
    var boardName = isGlobal ? '🪙 全服猫猫币总榜' : ('🀄 麻将榜 · ' + (LB_MODE_LABELS[mode] || '全部玩法'));
    var scopeName = scope === 'online' ? '🐾 仅联机' : '全部';
    if (subEl) subEl.textContent = '正在同步 ' + boardName + ' · ' + scopeName + '…';
    if (listEl) {
      listEl.innerHTML = '';
      var loading = el('div', 'lb-empty-state');
      loading.appendChild(el('div', 'lb-empty-icon', isGlobal ? '🪙' : '🏆'));
      loading.appendChild(el('div', 'lb-empty-title', isGlobal ? '正在加载全服猫猫币总榜…' : '正在加载四猫麻将榜…'));
      listEl.appendChild(loading);
    }

    var query = isGlobal
      ? {
          global: true,
          scope: scope,
          limit: 30,
          playerId: myId,
          player_id: myId
        }
      : {
          global: false,
          mode: mode,
          scope: scope,
          limit: 30,
          playerId: myId,
          player_id: myId
        };

    var req;
    try {
      req = Promise.resolve(lbSdk.get(query)).catch(function () {
        return { ok: false, offline: true };
      });
    } catch (e) {
      req = Promise.resolve({ ok: false, offline: true });
    }

    return req.then(function (res) {
      if (reqSeq !== S.lbReqSeq) return res;
      if (!res || !res.ok) {
        renderLeaderboardOffline(mode, scope, isGlobal);
        return res;
      }
      renderLeaderboardRows(res, mode, scope, isGlobal);
      return res;
    });
  }

  function openLeaderboardModal(initialMode, initialScope, initialGlobal) {
    if (typeof initialGlobal === 'boolean') {
      S.lbGlobal = initialGlobal;
    }
    if (initialMode && (initialMode === 'all' || R.MODES[initialMode])) {
      S.lbMode = initialMode;
    } else if (!S.lbMode || (S.lbMode !== 'all' && !R.MODES[S.lbMode])) {
      S.lbMode = R.MODES[S.mode] ? S.mode : 'all';
    }
    if (initialScope === 'online' || initialScope === 'all') {
      S.lbScope = initialScope;
    } else {
      S.lbScope = 'all';
    }
    syncLeaderboardFilterUi();
    showModal('lb-modal');
    return fetchLeaderboard();
  }

  var RULES_CONTENT = {
    overview:
      '<h3>6 大主流麻将玩法一键切换</h3>' +
      '<ul>' +
      '<li><strong>🌶️ 四川血战到底（108张）</strong>：开局定缺、无吃牌、刮风下雨即时杠分、一炮多响、先胡离场继续打至3家胡或查大叫。</li>' +
      '<li><strong>🌊 四川血流成河（108张）</strong>：开局定缺、无吃牌、胡牌后不离场！锁定手牌接着摸接着胡（🔥 已胡×N），直到牌墙摸空！</li>' +
      '<li><strong>🀄 红中赖子（112张）</strong>：万条筒 + 4张万能红中赖子，可替任意牌组平胡/七对，四红中直接自摸，胡牌翻4张抓鸟（1/5/9或红中=中鸟）。</li>' +
      '<li><strong>🐎 广东推倒胡（136张）</strong>：全牌不可吃，任意合法牌型快速推倒胡，胡牌翻4张买马（1/5/9或东/红中=中马，每中1马加1倍）。</li>' +
      '<li><strong>⛩️ 日本立直麻将（136张）</strong>：雀魂风正统规则！含宝牌指示牌、门清听牌可宣言「立直」供托1000点享一发加成、有役才能胡与振听守卫。</li>' +
      '<li><strong>🎲 国标大众（136张）</strong>：经典吃碰明暗补杠全规则，含七对、龙七对、清一色、大三元、十三幺。</li>' +
      '</ul>',
    sichuan:
      '<h3>🌶️ 四川血战到底（108 张）</h3>' +
      '<ul>' +
      '<li>仅含万 / 条 / 筒 108 张，无字牌、<strong>不可吃牌</strong>。开局每人定缺一门花色，手牌留有缺门不可胡。</li>' +
      '<li><strong>刮风下雨</strong>：点杠立即收放杠方 100 分，补杠收未胡各家 100 分，暗杠收未胡各家 200 分。</li>' +
      '<li><strong>一炮多响 &amp; 3家胡结束</strong>：先胡者离场，其余玩家继续血战至 3 家胡牌或牌墙摸空查大叫。</li>' +
      '</ul>' +
      '<h3>🌊 四川血流成河（108 张 · 胡完接着胡）</h3>' +
      '<ul>' +
      '<li>沿用定缺、刮风下雨、一炮多响；但<strong>胡牌后不离场</strong>，座位亮起 <code>🔥 已胡×N</code> 徽章！</li>' +
      '<li>已胡玩家手牌自动锁定（仅可打出刚摸到的牌、保持听牌的暗杠或再次胡牌），可在一局内连胡 ×2、×3 直至牌墙摸空！</li>' +
      '<li>摸完牌墙后对<strong>仍未胡牌者</strong>执行荒庄查大叫。</li>' +
      '</ul>',
    hongzhong:
      '<h3>🀄 红中赖子（112 张 · 抓鸟）</h3>' +
      '<ul>' +
      '<li>万 / 条 / 筒（108 张）+ 4 张<strong>红中</strong> = 112 张；不可吃牌，红中不可碰杠。</li>' +
      '<li><strong>万能赖子</strong>：手牌中的红中带有金色 <code>赖</code> 角标，可代替任意牌凑齐 4 面子 + 1 将或七对！起手或摸齐<strong>四红中直接自摸胡</strong>（+4 番），无红中硬胡额外 +1 番。</li>' +
      '<li><strong>翻 4 张抓鸟</strong>：胡牌后从牌尾翻开 4 张牌，翻到 <code>1 / 5 / 9</code> 或 <code>红中</code> 即中鸟，每中 1 鸟总分 +1 倍！</li>' +
      '</ul>' +
      '<h3>🐎 广东推倒胡（136 张 · 买马）</h3>' +
      '<ul>' +
      '<li>136 张全牌，<strong>不可吃牌</strong>，支持碰/明暗补杠/抢杠胡，任意合法牌型（含七对/十三幺/清一色/混一色/碰碰胡）皆可推倒胡。</li>' +
      '<li><strong>翻 4 张买马</strong>：胡牌后翻开 4 张马牌，翻到 <code>1 / 5 / 9</code> 或 <code>东 / 红中</code> 即中马，每中 1 马总分 +1 倍！</li>' +
      '</ul>',
    riichi:
      '<h3>⛩️ 日本立直麻将（136 张 · 雀魂风）</h3>' +
      '<ul>' +
      '<li><strong>宝牌指示牌</strong>：牌桌左上角展示宝牌指示牌，其循环下一张即为宝牌（九→一，北→东，白→发→中→白），和牌时每持 1 张宝牌 +1 番（但宝牌不能当作起胡役）。</li>' +
      '<li><strong>立直 &amp; 一发</strong>：门前清听牌、点数 ≥ 1000 且余牌 ≥ 4 时可点 <code>立直 (R)</code> 供托 1000 点锁定手牌，获立直 +1 番；一巡内无人鸣牌即和额外获一发 +1 番！</li>' +
      '<li><strong>有役才胡</strong>：支持立直、一发、门清自摸、断幺九、役牌(中发白/场风东/自风)、平和、一杯口、七对子、对对和、混全带幺九、三色同顺、一气通贯、混一色、清一色、大三元、国士无双、岭上开花、海底/河底、抢杠。</li>' +
      '<li><strong>振听守卫</strong>：若自己打过的牌包含当前听牌，即进入<code>振听</code>状态（不可荣和，仍可自摸）。</li>' +
      '</ul>' +
      '<h3>🎲 国标大众（136 张）</h3>' +
      '<ul>' +
      '<li>完整 34 种牌，吃/碰/明暗补杠/抢杠全开，支持七对、龙七对、清一色、大三元与十三幺，先胡即结算。</li>' +
      '</ul>',
    coop:
      '<h3>匹配、补位 &amp; 操作快捷键</h3>' +
      '<ul>' +
      '<li>未进入串门房时自动开启 <strong>单猫练牌（1 人 + 3 只智能猫 AI）</strong>；点顶部「🎲 匹配牌友」可边打 AI 边排队，成房自动入桌。</li>' +
      '<li>联机房间支持房主一键切换 6 大玩法并全桌同步；3缺1 / 2缺2 支持「🤖 补 AI 开局」与「📣 招真猫补位」，局中掉线自动 AI 托管。</li>' +
      '<li><strong>出牌</strong>：单击选牌（带金标「听」的牌会自动预览听牌与余张），再点一次或双击直接打出。</li>' +
      '<li><strong>倒计时 &amp; 托管</strong>：出牌 <code>20s</code>、吃/碰/杠/胡响应 <code>10s</code>、定缺 <code>15s</code>；最后 5 秒变红脉动提醒。连续超时 2 次或点 <code>🤖 托管</code> 自动进入托管代打（有胡自动胡、余牌自动出），点「取消托管」或手牌立即恢复手打。</li>' +
      '<li><strong>快捷键</strong>：<code>← / →</code> 选牌，<code>Enter</code> 出牌，<code>H</code> 胡/自摸，<code>R</code> 立直，<code>P</code> 碰，<code>G</code> 杠，<code>Space</code> 过。</li>' +
      '</ul>'
  };

  function openRulesModal(tabKey) {
    var defaultTab = 'overview';
    if (S.mode === 'sichuan' || S.mode === 'xueliu') defaultTab = 'sichuan';
    else if (S.mode === 'hongzhong' || S.mode === 'guangdong') defaultTab = 'hongzhong';
    else if (S.mode === 'riichi') defaultTab = 'riichi';
    var key = tabKey || defaultTab;

    var tabs = document.querySelectorAll('.rules-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-rtab') === key);
    }
    var meta = R.getModeMeta(S.mode);
    var activeBanner =
      '<div class="rules-active-banner">' +
        '<div><strong>当前玩法：' + meta.icon + ' ' + meta.name + '（' + meta.tileCount + '张）</strong>' +
        '<div><span>' + meta.desc + '</span></div></div>' +
      '</div>';
    var complianceNote =
      '<div class="rules-compliance-note">' +
        '<strong>🛡️ 绿色休闲合规声明</strong>' +
        '<p>本玩法为纯免费桌面休闲娱乐，<strong>🪙 猫猫币</strong>仅作局内娱乐记分与全服排行展示，<strong>不可充值、不可转让、不可回购或兑换任何现金、实物及虚拟财产</strong>，严禁任何形式的场外交易。倡导健康适度摸鱼，拒绝沉迷。</p>' +
      '</div>';
    $('rules-body').innerHTML = activeBanner + (RULES_CONTENT[key] || RULES_CONTENT.overview) + complianceNote;
    showModal('rules-modal');
  }

  function syncModeTabsUi() {
    var meta = R.getModeMeta(S.mode);
    var iconEl = $('mp-icon');
    var labelEl = $('mp-label');
    var countEl = $('mp-count');
    if (iconEl) iconEl.textContent = meta.icon;
    if (labelEl) labelEl.textContent = meta.shortName;
    if (countEl) countEl.textContent = meta.tileCount + '张';
    renderModeTableWidget();
  }

  function toggleAiStyle() {
    if (S.online && !S.isHost) return;
    S.aiStyle = S.aiStyle === 'smart' ? 'casual' : 'smart';
    saveStorage();
    Sfx.draw();
    showToast(S.aiStyle === 'casual' ? '🐾 已切换为 休闲 AI 牌风' : '🧠 已切换为 精明 AI 牌风', 1800);
    updateRoomHud();
    renderAll();
  }

  function handleRoomChanged(nextRoom) {
    var wasMatching = S.matching;
    var wasHost = S.isHost;
    S.room = nextRoom || null;
    if (S.room) {
      S.matching = false;
      if (typeof S.room.matchOpen === 'boolean') S.recruitOpen = S.room.matchOpen;
      if (typeof S.room.roomCode === 'string') S.roomCode = S.room.roomCode.trim();
      if (S.room.self) {
        if (typeof S.room.self.nick === 'string' && S.room.self.nick.trim()) S.selfMeta.name = S.room.self.nick.trim();
        if (typeof S.room.self.breed === 'string' && S.room.self.breed.trim()) S.selfMeta.breed = S.room.self.breed.trim();
        if (typeof S.room.self.avatarDataUrl === 'string' && S.room.self.avatarDataUrl.indexOf('data:image/') === 0) {
          S.selfMeta.avatarDataUrl = S.room.self.avatarDataUrl;
        }
      }
      if (getPlayerId() !== S.lastWalletPid) {
        syncWalletBalance();
      }
    } else {
      S.recruitOpen = false;
      S.roomCode = '';
    }

    if (!S.room) {
      clearGuestHiTimer();
      clearGuestActionInFlight();
      clearWireRetryQueue();
      clearHealTimer();
      resetTurnClockAndAutoPlay();
      S.standbyMembers = [];
      S.isStandby = false;
      S.standbyReplaceSeat = -1;
      S.bufferedCopt = null;
      $('invite-banner').classList.add('hidden');
      if (S.online) {
        var hostMidRound = S.isHost && isActiveMultiplayerRound();
        S.online = false;
        if (hostMidRound) {
          for (var i = 0; i < 4; i++) {
            if (i !== S.mySeat && S.seats[i] && S.seats[i].isHuman) {
              S.seats[i].isHuman = false;
              S.seats[i].aiTakeover = true;
            }
          }
          showToast('⚡ 已离开串门房间，AI 自动接管完成本局', 2600);
          updateRoomHud();
          renderAll();
          for (var j = 0; j < 4; j++) {
            if (j !== S.mySeat) unblockTakeoverSeatOnHost(j);
          }
          return;
        }
        showToast('串门连接已断开，已切回单猫AI练牌', 2600);
        startNewRound(S.mode, false);
        return;
      }
      updateRoomHud();
      return;
    }

    // Active multiplayer round in progress -> NEVER abort! Handle mid-round join (standby), disconnect (AI takeover), and Host Migration!
    if (S.online && isActiveMultiplayerRound()) {
      reconcileActiveRoundMembers(S.room);
      return;
    }

    // Smoothly transition into multiplayer table on match success / autoJoined / 8s aiBackfill / loopback
    if ((S.room.autoJoined || S.room.aiBackfill || wasMatching || (S.room.loopback && !S.userChoseSolo)) && !S.online) {
      resetLocalSessionBeforeOnlineJoin();
      S.online = true;
      S.userChoseSolo = false;
      buildSeats(false);
      if (S.isHost) {
        startNewRound(S.mode, false);
        var humanCnt = Array.isArray(S.room.members) ? S.room.members.length : 1;
        if (S.room.aiBackfill && humanCnt <= 1) {
          showToast('🤖 暂未匹到牌友，已先由 AI 猫陪打 · 公开招人中，真人匹配会自动顶替上桌！', 3800);
        } else if (wasMatching) {
          showToast('🎉 匹配成功！已入桌开牌', 2400);
        }
      } else {
        renderAll();
        startGuestHiWatchdog();
        if (wasMatching) showToast('🎉 匹配成功！正在同步牌桌…', 2200);
      }
      return;
    }

    updateRoomHud();
    if (S.online) {
      var nextIsHost = S.room.role !== 'guest';
      if (!wasHost && nextIsHost) {
        clearGuestHiTimer();
        clearGuestActionInFlight();
        S.hostSessionToken = 'h' + Math.random().toString(36).slice(2, 8);
      } else if (wasHost && !nextIsHost) {
        resetLocalSessionBeforeOnlineJoin();
      }
      buildSeats(true);
      if (!nextIsHost && S.phase !== 'end') {
        startGuestHiWatchdog();
      }
      if (S.phase === 'end' && !wasHost && S.isHost) {
        clearNrReqUi(true);
        var nextBtn = $('btn-settle-next');
        if (nextBtn) {
          nextBtn.disabled = false;
          nextBtn.textContent = '再来一局';
        }
        showToast('房主已切换，你现在可以点击「再来一局」开牌', 2600);
      }
      renderAll();
    }
  }

  // ========================================================================= Event Binding

  function bindEvents() {
    $('btn-mode-picker').addEventListener('click', function () {
      openModePickerModal();
    });

    $('btn-mode-close').addEventListener('click', function () {
      hideModal('mode-modal');
    });

    $('mode-modal').addEventListener('click', function (ev) {
      if (ev.target === $('mode-modal')) hideModal('mode-modal');
    });

    $('btn-new-round').addEventListener('click', function () {
      if (S.online && !S.isHost) {
        showToast('等待房主开启新一局喵~');
        return;
      }
      startNewRound(S.mode, true);
    });

    $('btn-sound').addEventListener('click', function () {
      var next = !Sfx.isMuted();
      Sfx.setMuted(next);
      $('btn-sound').textContent = next ? '🔇' : '🔊';
      saveStorage();
    });

    $('btn-rules').addEventListener('click', function () { openRulesModal(); });
    $('btn-rules-close').addEventListener('click', function () { hideModal('rules-modal'); });
    $('rules-modal').addEventListener('click', function (ev) {
      if (ev.target === $('rules-modal')) hideModal('rules-modal');
    });

    var btnRelief = $('btn-relief');
    if (btnRelief) {
      btnRelief.addEventListener('click', function () {
        claimCatCoinsRelief();
      });
    }
    var btnSettleRelief = $('btn-settle-relief');
    if (btnSettleRelief) {
      btnSettleRelief.addEventListener('click', function () {
        claimCatCoinsRelief();
      });
    }

    var btnLb = $('btn-lb');
    if (btnLb) {
      btnLb.addEventListener('click', function () {
        Sfx.draw();
        openLeaderboardModal(R.MODES[S.mode] ? S.mode : 'all', S.lbScope, false);
      });
    }
    var btnLbClose = $('btn-lb-close');
    if (btnLbClose) {
      btnLbClose.addEventListener('click', function () { hideModal('lb-modal'); });
    }
    var lbModal = $('lb-modal');
    if (lbModal) {
      lbModal.addEventListener('click', function (ev) {
        if (ev.target === lbModal) hideModal('lb-modal');
      });
    }
    var btnLbRefresh = $('btn-lb-refresh');
    if (btnLbRefresh) {
      btnLbRefresh.addEventListener('click', function () {
        Sfx.draw();
        fetchLeaderboard();
      });
    }
    var lbBoardTabs = document.querySelectorAll('#lb-modal .lb-board-tab');
    for (var bi = 0; bi < lbBoardTabs.length; bi++) {
      lbBoardTabs[bi].addEventListener('click', function () {
        var nextGlobal = this.getAttribute('data-board') === 'global';
        if (S.lbGlobal !== nextGlobal) {
          S.lbGlobal = nextGlobal;
          Sfx.draw();
          fetchLeaderboard();
        }
      });
    }
    var lbScopeTabs = document.querySelectorAll('#lb-modal .lb-scope-tab');
    for (var si = 0; si < lbScopeTabs.length; si++) {
      lbScopeTabs[si].addEventListener('click', function () {
        var nextScope = this.getAttribute('data-scope') === 'online' ? 'online' : 'all';
        if (S.lbScope !== nextScope) {
          S.lbScope = nextScope;
          Sfx.draw();
          fetchLeaderboard();
        }
      });
    }
    var lbModePills = document.querySelectorAll('#lb-mode-pills .lb-mode-pill');
    for (var mi = 0; mi < lbModePills.length; mi++) {
      lbModePills[mi].addEventListener('click', function () {
        var nextMode = this.getAttribute('data-mode') || 'all';
        if (S.lbMode !== nextMode) {
          S.lbMode = nextMode;
          Sfx.draw();
          fetchLeaderboard();
        }
      });
    }
    var btnSettleOpenLb = $('btn-settle-open-lb');
    if (btnSettleOpenLb) {
      btnSettleOpenLb.addEventListener('click', function () {
        Sfx.draw();
        hideModal('settle-modal');
        if (S.phase === 'end') {
          S.settlePeeking = true;
          $('btn-reopen-settle').classList.remove('hidden');
        }
        openLeaderboardModal(S.mode, isRealOnlineMatch() ? 'online' : 'all', false);
      });
    }

    var rTabs = document.querySelectorAll('.rules-tab');
    for (var i = 0; i < rTabs.length; i++) {
      rTabs[i].addEventListener('click', function () {
        openRulesModal(this.getAttribute('data-rtab'));
      });
    }

    $('btn-settle-next').addEventListener('click', function () {
      if (S.online && !S.isHost) {
        var now = Date.now();
        if (now < (S.nrReqCooldownUntil || 0)) return;
        S.nrReqCooldownUntil = now + 2500;
        sendWire({ k: 'nr_req', s: S.mySeat });
        Sfx.draw();
        var nextBtn = $('btn-settle-next');
        if (nextBtn) {
          nextBtn.disabled = true;
          nextBtn.textContent = '⏳ 已催房主开下一局…';
        }
        showToast('已提醒房主再来一局~', 2400);
        if (S.nrReqResetTimer) window.clearTimeout(S.nrReqResetTimer);
        S.nrReqResetTimer = window.setTimeout(function () {
          S.nrReqResetTimer = null;
          var btn = $('btn-settle-next');
          if (btn && S.online && !S.isHost && S.phase === 'end') {
            btn.disabled = false;
            btn.textContent = S.isStandby ? '🔔 催房主再来一局 (下局上桌)' : '🔔 催房主再来一局';
          }
        }, 2500);
        return;
      }
      startNewRound(S.mode, true);
    });

    $('btn-settle-switch-mode').addEventListener('click', function () {
      if (S.online && !S.isHost) {
        showToast('联机模式下由房主切换规则喵~');
        return;
      }
      hideModal('settle-modal');
      openModePickerModal();
    });

    $('btn-settle-peek').addEventListener('click', function () {
      S.settlePeeking = true;
      hideModal('settle-modal');
      $('btn-reopen-settle').classList.remove('hidden');
    });

    $('btn-reopen-settle').addEventListener('click', function () {
      openSettlementModal();
    });

    $('btn-ting-hint').addEventListener('click', function () {
      S.tingPopoverOpen = !S.tingPopoverOpen;
      S.emotePopoverOpen = false;
      renderAll();
    });

    $('btn-emote').addEventListener('click', function (ev) {
      ev.stopPropagation();
      S.emotePopoverOpen = !S.emotePopoverOpen;
      S.tingPopoverOpen = false;
      renderAll();
    });

    document.addEventListener('click', function (ev) {
      if (!S.emotePopoverOpen) return;
      var pop = $('emote-popover');
      var btn = $('btn-emote');
      if (pop && pop.contains(ev.target)) return;
      if (btn && btn.contains(ev.target)) return;
      S.emotePopoverOpen = false;
      if (pop) pop.classList.add('hidden');
    });

    var btnAutoPlay = $('btn-autoplay');
    if (btnAutoPlay) {
      btnAutoPlay.addEventListener('click', function () {
        Sfx.draw();
        setAutoPlayMode(true, 'button');
      });
    }

    var btnCancelAutoPlay = $('btn-cancel-autoplay');
    if (btnCancelAutoPlay) {
      btnCancelAutoPlay.addEventListener('click', function () {
        Sfx.draw();
        setAutoPlayMode(false, 'button');
      });
    }

    var btnMatch = $('btn-match');
    if (btnMatch) {
      btnMatch.addEventListener('click', function () {
        if (S.room) return;
        if (!SDK || !SDK.visit || typeof SDK.visit.startMatch !== 'function') {
          showToast('请右键小猫 → 串门 → 匹配牌友，成房后自动入桌喵~', 3200);
          return;
        }
        if (S.matching) {
          if (typeof SDK.visit.cancelMatch === 'function') {
            Promise.resolve(SDK.visit.cancelMatch())
              .then(function () {
                S.matching = false;
                updateRoomHud();
                showToast('已取消匹配，继续单猫练牌~', 2000);
              })
              .catch(function () {
                S.matching = false;
                updateRoomHud();
              });
          } else {
            S.matching = false;
            updateRoomHud();
          }
          return;
        }
        S.matching = true;
        updateRoomHud();
        var useAiFallback = Boolean(S.aiFallbackEnabled);
        Promise.resolve(SDK.visit.startMatch({ partyMode: 'party', aiFallbackSec: useAiFallback ? 8 : 0 }))
          .then(function (res) {
            if (res && (res.ok || res.matching)) {
              S.matching = true;
              showToast(
                useAiFallback
                  ? '🎲 专属池匹配麻将牌友中（8 秒无真人自动拉 🤖 AI 开打并持续招人）~'
                  : '🎲 纯真人麻将牌友匹配中（已关闭 AI 兜底，等待真人入桌）~',
                3200
              );
            } else {
              S.matching = false;
              showToast('暂时无法发起匹配，可先和 AI 练牌或从右键串门匹配', 2600);
            }
            updateRoomHud();
          })
          .catch(function () {
            S.matching = false;
            updateRoomHud();
            showToast('匹配请求未成功，请检查串门连接', 2400);
          });
      });
    }

    var chkAiFallback = $('chk-ai-fallback');
    if (chkAiFallback) {
      chkAiFallback.addEventListener('change', function () {
        if (S.matching || S.room) return;
        S.aiFallbackEnabled = Boolean(this.checked);
        saveStorage();
        updateRoomHud();
      });
    }

    var btnRedealNew = $('btn-redeal-new');
    if (btnRedealNew) {
      btnRedealNew.addEventListener('click', function () {
        if (!S.room || S.room.role === 'guest' || S.standbyMembers.length === 0) return;
        var names = S.standbyMembers.map(function (x) { return x.nick; }).join('、');
        startNewRound(S.mode, true);
        showToast('🔄 房主重发全新一局！欢迎「' + names + '」直接上桌开打 🎉', 3000);
      });
    }

    var btnAiStyle = $('btn-ai-style');
    if (btnAiStyle) {
      btnAiStyle.addEventListener('click', toggleAiStyle);
    }

    var btnAiFill = $('btn-ai-fill');
    if (btnAiFill) {
      btnAiFill.addEventListener('click', function () {
        if (!S.room || S.room.role === 'guest') return;
        if (isActiveMultiplayerRound()) {
          var aiCnt = S.seats.filter(function (st) { return !st.isHuman; }).length;
          showToast('🤖 当前已由 ' + aiCnt + ' 只 AI 猫补位进行中，新真猫入房下局自动顶替！', 2600);
          return;
        }
        S.online = true;
        S.userChoseSolo = false;
        if (SDK && SDK.visit && typeof SDK.visit.invite === 'function') {
          Promise.resolve(SDK.visit.invite({ g: 'mj', m: S.mode, v: 1 })).catch(function () {});
        }
        startNewRound(S.mode, S.phase === 'end');
        showToast('🤖 已由 AI 补齐空位，发牌开局！', 2400);
      });
    }

    var btnRecruit = $('btn-recruit');
    if (btnRecruit) {
      btnRecruit.addEventListener('click', function () {
        if (!S.room || S.room.role === 'guest') return;
        if (!SDK || !SDK.visit || typeof SDK.visit.recruitRoom !== 'function') {
          showToast('请右键小猫 → 串门房开放招人，或复制房码邀请好友入房喵~', 3200);
          return;
        }
        var nextOpen = !S.recruitOpen;
        Promise.resolve(SDK.visit.recruitRoom(nextOpen))
          .then(function (res) {
            if (res && res.ok) {
              S.recruitOpen = typeof res.matchOpen === 'boolean' ? res.matchOpen : nextOpen;
              if (typeof res.roomCode === 'string' && res.roomCode.trim()) {
                S.roomCode = res.roomCode.trim();
              }
              showToast(
                S.recruitOpen
                  ? '📣 已开启公开招猫' + (S.roomCode ? '（房码 ' + S.roomCode + '）' : '，真猫入房自动候补上桌！')
                  : '已关闭公开招猫',
                2800
              );
            } else {
              showToast('当前暂无法切换招猫状态', 2200);
            }
            updateRoomHud();
          })
          .catch(function () {
            showToast('招猫请求未成功，请稍后再试', 2200);
          });
      });
    }

    $('btn-invite').addEventListener('click', function () {
      if (!SDK || !SDK.visit || !S.room) {
        showToast('先进入 2–4 猫串门房间，就能一键邀好友上桌喵！', 2800);
        return;
      }
      Promise.resolve(SDK.visit.invite({ g: 'mj', m: S.mode, v: 1 }))
        .then(function () {
          S.online = true;
          S.userChoseSolo = false;
          showToast('已向串门房间发送上桌邀请！', 2400);
          buildSeats(false);
          if (S.isHost) startNewRound(S.mode, false);
        })
        .catch(function () {
          showToast('邀请发送失败，请确认仍在串门房间内', 2400);
        });
    });

    $('btn-invite-accept').addEventListener('click', function () {
      $('invite-banner').classList.add('hidden');
      if (SDK && SDK.visit && typeof SDK.visit.acceptInvite === 'function') {
        Promise.resolve(SDK.visit.acceptInvite()).then(function () {
          resetLocalSessionBeforeOnlineJoin();
          S.online = true;
          S.userChoseSolo = false;
          buildSeats(false);
          if (S.isHost) {
            startNewRound(S.mode, false);
          } else {
            renderAll();
            startGuestHiWatchdog();
            showToast('已上桌！等待房主发牌喵~');
          }
        }).catch(function () {});
      }
    });

    $('btn-invite-decline').addEventListener('click', function () {
      $('invite-banner').classList.add('hidden');
      if (SDK && SDK.visit && typeof SDK.visit.declineInvite === 'function') {
        Promise.resolve(SDK.visit.declineInvite()).catch(function () {});
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', function (ev) {
      if (!$('mode-modal').classList.contains('hidden')) {
        if (ev.key === 'Escape') hideModal('mode-modal');
        return;
      }
      if (!$('rules-modal').classList.contains('hidden')) {
        if (ev.key === 'Escape') hideModal('rules-modal');
        return;
      }
      if ($('lb-modal') && !$('lb-modal').classList.contains('hidden')) {
        if (ev.key === 'Escape') hideModal('lb-modal');
        return;
      }
      if (!$('settle-modal').classList.contains('hidden')) return;

      var mySt = !S.isStandby && S.mySeat >= 0 ? S.seats[S.mySeat] : null;
      if (!mySt) return;

      var claim = getActiveClaimForMe();
      if (claim) {
        if (ev.code === 'Space') {
          ev.preventDefault();
          dispatchMyAction({ a: 'pass' });
        } else if ((ev.key === 'h' || ev.key === 'H') && claim.opts.hu) {
          ev.preventDefault();
          dispatchMyAction({ a: 'hu' });
        } else if ((ev.key === 'p' || ev.key === 'P') && claim.opts.peng) {
          ev.preventDefault();
          dispatchMyAction({ a: 'peng' });
        } else if ((ev.key === 'g' || ev.key === 'G') && claim.opts.gang) {
          ev.preventDefault();
          dispatchMyAction({ a: 'gang' });
        }
        return;
      }

      var isGuestBusy = Boolean(S.online && !S.isHost && S.guestActionInFlight && (Date.now() - S.guestActionInFlight.sentAt) < 2500);
      var canDiscard = S.phase === 'play' && !S.turnBusy && !isGuestBusy &&
        S.turnSeat === S.mySeat && !seatLeftTable(mySt) &&
        mySt.hand.length === expectedTurnHandLen(mySt);
      if (!canDiscard) return;

      if (ev.key === 'h' || ev.key === 'H') {
        var selfOpts = R.getSelfTurnActions(mySt.hand, mySt.melds, buildSelfTurnCtx(S.mySeat));
        if (selfOpts.zimo) {
          ev.preventDefault();
          dispatchMyAction({ a: 'zimo' });
        }
      } else if ((ev.key === 'r' || ev.key === 'R') && S.mode === 'riichi') {
        var rOpts = R.getSelfTurnActions(mySt.hand, mySt.melds, buildSelfTurnCtx(S.mySeat));
        if (rOpts.canRiichi) {
          ev.preventDefault();
          onManualPlayerAction();
          S.riichiSelecting = !S.riichiSelecting;
          if (S.riichiSelecting) {
            S.selectedHandIdx = mySt.hand.lastIndexOf(rOpts.riichiDiscards[0]);
          }
          renderSelfHandAndControls();
        }
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        onManualPlayerAction();
        S.selectedHandIdx = S.selectedHandIdx <= 0 ? mySt.hand.length - 1 : S.selectedHandIdx - 1;
        renderSelfHandAndControls();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        onManualPlayerAction();
        S.selectedHandIdx = (S.selectedHandIdx + 1) % mySt.hand.length;
        renderSelfHandAndControls();
      } else if (ev.key === 'Enter' && S.selectedHandIdx >= 0 && S.selectedHandIdx < mySt.hand.length) {
        ev.preventDefault();
        var selTile = mySt.hand[S.selectedHandIdx];
        if (S.riichiSelecting) {
          dispatchMyAction({ a: 'riichi', t: R.idToCode(selTile) });
        } else {
          dispatchMyAction({ a: 'dis', t: R.idToCode(selTile) });
        }
      }
    });
  }

  // ========================================================================= KuroSkill SDK Initialization

  function wireSdkEvents() {
    if (!SDK) return;
    if (SDK.visit && typeof SDK.visit.on === 'function') {
      SDK.visit.on('roomChanged', handleRoomChanged);

      SDK.visit.on('matchState', function (st) {
        if (!st || typeof st !== 'object') return;
        S.matching = Boolean(st.matching);
        S.matchVibe = st.vibe || null;
        updateRoomHud();
      });

      SDK.visit.on('invite', function (ev) {
        if (ev && ev.meta && ev.meta.m && R.MODES[ev.meta.m]) {
          S.mode = ev.meta.m;
          syncModeTabsUi();
        }
        $('invite-banner-text').textContent = '好友邀请你一起打四猫麻将（' + R.getModeMeta(S.mode).name + '）！';
        $('invite-banner').classList.remove('hidden');
        Sfx.ting();
      });

      SDK.visit.on('inviteReply', function (ev) {
        if (ev && ev.accept) {
          var alreadyLive = S.online;
          S.online = true;
          S.userChoseSolo = false;
          if (alreadyLive && isActiveMultiplayerRound() && S.room) {
            reconcileActiveRoundMembers(S.room);
          } else {
            showToast('好友已上桌！马上发牌开局~', 2200);
            buildSeats(false);
            if (S.isHost) startNewRound(S.mode, false);
          }
        } else if (!S.online) {
          showToast('好友暂未上桌，先和AI猫练牌吧~', 2200);
        }
      });

      SDK.visit.on('msg', handleWireMessage);

      SDK.visit.on('error', function (err) {
        if (!S.online) return;
        if (isRateLimitError(err)) {
          S.wireBackoffUntil = Math.max(S.wireBackoffUntil, Date.now() + 260);
          if (S.wireRetryQueue.length > 0) {
            scheduleWireRetryDrain(280);
          } else if (S.isHost && isActiveMultiplayerRound()) {
            // Schedule gentle state resync after rate-limit cooldown
            scheduleWireRetryDrain(320);
          }
          var now = Date.now();
          if (now - S.lastWireErrToastAt > 5000) {
            S.lastWireErrToastAt = now;
            showToast('⏳ 联机消息较频繁，已自动限流重试同步…', 1800);
          }
        } else if (err && !S.isHost && isActiveMultiplayerRound()) {
          var now2 = Date.now();
          if (now2 - S.lastWireErrToastAt > 5000) {
            S.lastWireErrToastAt = now2;
            showToast('⚠️ 联机通道波动，正在自动重同步牌桌…', 2000);
          }
          sendWire({ k: 'hi', r: S.roundNo, s: S.mySeat });
        }
      });

      SDK.visit.on('exit', function () {
        if (S.online) {
          if (S.isHost && isActiveMultiplayerRound() && S.room) {
            reconcileActiveRoundMembers(S.room);
            return;
          }
          S.online = false;
          showToast('好友已离桌，已切回单猫练牌', 2400);
          startNewRound(S.mode, false);
        }
      });
    }

    if (typeof SDK.on === 'function') {
      SDK.on('pet-changed', function (meta) {
        if (meta && typeof meta === 'object') {
          S.selfMeta = {
            name: meta.name || S.selfMeta.name,
            breed: meta.breed || S.selfMeta.breed,
            avatarDataUrl: (typeof meta.avatarDataUrl === 'string' && meta.avatarDataUrl.indexOf('data:image/') === 0)
              ? meta.avatarDataUrl
              : (S.selfMeta.avatarDataUrl || '')
          };
          if (!S.isStandby && S.mySeat >= 0 && S.seats[S.mySeat]) {
            S.seats[S.mySeat].name = S.selfMeta.name;
            S.seats[S.mySeat].origName = S.selfMeta.name;
            S.seats[S.mySeat].breed = S.selfMeta.breed;
            S.seats[S.mySeat].avatar = S.selfMeta.avatarDataUrl;
            renderSeatCard(0);
          }
        }
      });
    }
  }

  function init() {
    bindEvents();
    wireSdkEvents();

    var readyPromise = SDK && typeof SDK.ready === 'function'
      ? Promise.resolve(SDK.ready()).catch(function () { return null; })
      : Promise.resolve(null);

    Promise.all([loadStorage(), readyPromise]).then(function (arr) {
      var saved = arr[0];
      var initData = arr[1];

      if (saved && typeof saved === 'object') {
        if (saved.mode && R.MODES[saved.mode]) S.mode = saved.mode;
        if (saved.aiStyle === 'casual' || saved.aiStyle === 'smart') S.aiStyle = saved.aiStyle;
        if (typeof saved.aiFallback === 'boolean') S.aiFallbackEnabled = saved.aiFallback;
        if (typeof saved.muted === 'boolean') {
          Sfx.setMuted(saved.muted);
          $('btn-sound').textContent = saved.muted ? '🔇' : '🔊';
        }
        var savedPid = saved.playerId || (saved.stats && saved.stats.playerId);
        if (isValidPlayerId(savedPid)) {
          S.playerId = savedPid;
        }
        if (typeof saved.catCoins === 'number' && isFinite(saved.catCoins) && saved.catCoins >= 0) {
          S.catCoins = Math.round(saved.catCoins);
        }
        if (saved.stats && typeof saved.stats.games === 'number') {
          S.stats = {
            wins: saved.stats.wins || 0,
            games: saved.stats.games || 0,
            onlineWins: saved.stats.onlineWins || 0,
            curStreak: saved.stats.curStreak || 0,
            bestStreak: saved.stats.bestStreak || 0,
            bestFan: saved.stats.bestFan || 0,
            zimoWins: saved.stats.zimoWins || 0
          };
        }
      }
      if (!isValidPlayerId(S.playerId)) {
        S.playerId = generateMahjongPlayerId();
      }
      updateCoinsUi();

      if (initData && initData.petMeta) {
        S.selfMeta = {
          name: initData.petMeta.name || '小黑猫',
          breed: initData.petMeta.breed || 'black',
          avatarDataUrl: (typeof initData.petMeta.avatarDataUrl === 'string' && initData.petMeta.avatarDataUrl.indexOf('data:image/') === 0)
            ? initData.petMeta.avatarDataUrl
            : ''
        };
      }
      if (initData && initData.room) {
        S.room = initData.room;
        if (typeof initData.room.matchOpen === 'boolean') S.recruitOpen = initData.room.matchOpen;
        if (typeof initData.room.roomCode === 'string') S.roomCode = initData.room.roomCode.trim();
        if (initData.room.autoJoined) {
          S.online = true;
        }
      }

      if (SDK && SDK.visit && typeof SDK.visit.getMatchState === 'function') {
        Promise.resolve(SDK.visit.getMatchState()).then(function (mst) {
          if (mst && typeof mst === 'object') {
            S.matching = Boolean(mst.matching);
            S.matchVibe = mst.vibe || null;
            updateRoomHud();
          }
        }).catch(function () {});
      }

      if (SDK && SDK.pet && typeof SDK.pet.getMeta === 'function') {
        Promise.resolve(SDK.pet.getMeta()).then(function (fresh) {
          if (fresh && typeof fresh === 'object') {
            S.selfMeta = {
              name: fresh.name || S.selfMeta.name,
              breed: fresh.breed || S.selfMeta.breed,
              avatarDataUrl: (typeof fresh.avatarDataUrl === 'string' && fresh.avatarDataUrl.indexOf('data:image/') === 0)
                ? fresh.avatarDataUrl
                : (S.selfMeta.avatarDataUrl || '')
            };
            if (!S.isStandby && S.mySeat >= 0 && S.seats[S.mySeat]) {
              S.seats[S.mySeat].name = S.selfMeta.name;
              S.seats[S.mySeat].origName = S.selfMeta.name;
              S.seats[S.mySeat].breed = S.selfMeta.breed;
              S.seats[S.mySeat].avatar = S.selfMeta.avatarDataUrl;
              renderSeatCard(0);
            }
          }
        }).catch(function () {});
      }

      if (!S.room && SDK && SDK.visit && typeof SDK.visit.getRoom === 'function') {
        Promise.resolve(SDK.visit.getRoom()).then(function (rm) {
          if (rm) {
            handleRoomChanged(rm);
          }
        }).catch(function () {});
      }

      if (S.online) {
        resetLocalSessionBeforeOnlineJoin();
        buildSeats(false);
        if (S.isHost) {
          startNewRound(S.mode, false);
        } else {
          renderAll();
          startGuestHiWatchdog();
        }
      } else {
        startNewRound(S.mode, false);
      }

      syncWalletBalance();
    });
  }

  window.__catMahjong = {
    getState: function () {
      return {
        mode: S.mode,
        roundNo: S.roundNo,
        roomRoundSeq: S.roomRoundSeq,
        phase: S.phase,
        turnBusy: S.turnBusy,
        turnSeat: S.turnSeat,
        mySeat: S.mySeat,
        wallCount: S.isHost ? S.wall.length : S.wallCount,
        doraIndicators: S.doraIndicators.slice(),
        riichiSticks: S.riichiSticks,
        online: S.online,
        isHost: S.isHost,
        matching: S.matching,
        recruitOpen: S.recruitOpen,
        isStandby: S.isStandby,
        standbyCount: S.standbyMembers.length,
        aiStyle: S.aiStyle,
        catCoins: S.catCoins,
        autoPlayMode: S.autoPlayMode,
        consecutiveTimeouts: S.consecutiveTimeouts,
        turnClockKind: S.turnClockKind,
        turnClockRemaining: S.turnClockKey ? getClockRemainingSec() : 0
      };
    },
    setAutoPlay: function (enabled) { setAutoPlayMode(Boolean(enabled), 'api'); },
    syncClock: syncTurnClock,
    renderClock: renderTurnClockUi,
    handleTimeout: handleLocalTimeout,
    pickAutoDiscard: pickAutoDiscardTile,
    dispatchAction: dispatchMyAction,
    handleRoomChanged: handleRoomChanged,
    handleWireMessage: handleWireMessage,
    submitClaimDecision: submitClaimDecision,
    executeDiscardHu: executeDiscardHu,
    executeDiscard: executeDiscard,
    executePeng: executePeng,
    executeChi: executeChi,
    executeMingGang: executeMingGang,
    executeAnGang: executeAnGang,
    executeBuGang: executeBuGang,
    completeBuGangAfterNoRob: completeBuGangAfterNoRob,
    beginTurnDraw: beginTurnDraw,
    renderRoomStrip: renderRoomStrip,
    healHostPlayInvariant: healHostPlayInvariant,
    resetLocalSessionBeforeOnlineJoin: resetLocalSessionBeforeOnlineJoin,
    switchMode: function (modeId) {
      if (S.online && !S.isHost) return false;
      if (!R.MODES[modeId]) return false;
      startNewRound(modeId, false);
      return true;
    },
    openModePicker: openModePickerModal,
    closeModePicker: function () { hideModal('mode-modal'); },
    openRules: openRulesModal,
    openLeaderboard: openLeaderboardModal,
    closeLeaderboard: function () { hideModal('lb-modal'); },
    getPlayerId: getPlayerId,
    getCoins: function () { return S.catCoins; },
    syncWallet: syncWalletBalance,
    claimRelief: claimCatCoinsRelief,
    updateCoinsUi: updateCoinsUi,
    submitLeaderboard: submitRoundLeaderboard,
    renderSettleLeaderboardBanner: renderSettleLeaderboardBanner,
    _state: S,
    _render: function () { syncModeTabsUi(); updateCoinsUi(); renderAll(); }
  };

  init();
})();
