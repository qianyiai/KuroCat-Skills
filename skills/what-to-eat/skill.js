/* 今天吃什么 · 转盘（KCS-WHAT-TO-EAT）
 * KuroCat 桌宠技能 · MIT License · 作者：栗子
 *
 * 纯本地离线运行：
 * - 不发起任何网络请求，菜单选项与今日结果只写入宿主 storage.local 隔离存储；
 * - 不申请任何敏感权限（仅 storage.local），不读取按键、窗口或剪贴板内容；
 * - 转动完全由本地 requestAnimationFrame 驱动，结算后把结果同步到猫旁铭牌。
 */
(function () {
  'use strict';

  var STORE_KEY = 'what-to-eat-v1';
  var TAU = Math.PI * 2;
  var MIN_OPTIONS = 2;
  var MAX_OPTIONS = 24;
  var MAX_LEN = 16;
  var DEFAULTS = ['麦当劳', '肯德基', '台湾卤肉饭', '兰州拉面', '扬州炒饭', '水果沙拉', '寿司日料', '拼好饭', '泡面'];
  var PALETTE = ['#BB6B4E', '#BE8F4F', '#76927C', '#AA6666', '#627B98', '#9D8F53', '#C17E51', '#5D8A85', '#97667D', '#839168', '#B5965F', '#A4765E'];

  /* ------------------------------------------------------------------ 文案 */

  var TEXTS = {
    zh: {
      windowTitle: '今天吃什么 · 转盘',
      brand: '今天吃什么',
      brandSub: '选择困难？转一下就好',
      demoPill: '示例预览',
      gearAria: '编辑菜单',
      wheelHint: '轻轻一点转盘，也能开转',
      idleKicker: '今天吃点啥？',
      idleName: '交给转盘决定',
      idleSub: '{n} 个选项 · 点「开始转」随机挑一个',
      spinningKicker: '正在为今天做决定…',
      spinningName: '转啊转…',
      spinningSub: '命运正在慢慢减速…',
      doneKicker: '今天就吃',
      doneSub: '已同步到猫旁铭牌 · 不满意就再转一次',
      spin: '开始转',
      spinAgain: '再转一次',
      spinningBtn: '转啊转…',
      srSpinning: '转盘转动中',
      srResult: '结果：今天吃 {name}',
      optionCount: '{n} 个选项',
      sheetTitle: '我的菜单',
      sheetSub: '填你想吃的，每项一个格子，2–24 个',
      addOption: '添加选项',
      resetDefaults: '恢复默认 9 项',
      btnCancel: '取消',
      btnSave: '保存菜单',
      closeAria: '关闭',
      placeholderOpt: '例如：麻辣烫',
      ariaOpt: '选项 {i}',
      ariaDel: '删除选项 {i}',
      counter: '{n} / {max}',
      footNote: '纯本地离线 · 菜单只存本机',
      dockIdleValue: '今日吃什么',
      dockIdleUnit: '点开',
      dockIdleTip: '今天吃什么 · 点开转盘选一个',
      dockDoneValue: '{name}',
      dockDoneTip: '今天吃{name} · 点开再转一次',
      warnMin: '至少保留 2 个有效选项（空白行会被忽略）',
      warnMax: '最多 24 个选项',
      savedToast: '菜单已更新，转盘已刷新',
      dedupeToast: '已自动去掉 {n} 个重复选项',
      resetToast: '已填回默认 9 项，记得保存',
      maxReached: '最多 24 个选项',
    },
    en: {
      windowTitle: 'What to Eat? · Wheel',
      brand: 'What to Eat?',
      brandSub: "Can't decide? Give it a spin",
      demoPill: 'Demo preview',
      gearAria: 'Edit menu',
      wheelHint: 'Tap the wheel to spin too',
      idleKicker: "What's for today?",
      idleName: 'Let the wheel decide',
      idleSub: '{n} options · hit "Spin" to pick one',
      spinningKicker: 'Deciding for you…',
      spinningName: 'Spinning…',
      spinningSub: 'Slowing down…',
      doneKicker: 'Today you eat',
      doneSub: 'Dock synced · spin again anytime',
      spin: 'Spin',
      spinAgain: 'Spin again',
      spinningBtn: 'Spinning…',
      srSpinning: 'Wheel spinning',
      srResult: 'Result: {name}',
      optionCount: '{n} options',
      sheetTitle: 'My menu',
      sheetSub: 'One dish per slot, 2–24 options',
      addOption: 'Add option',
      resetDefaults: 'Reset to 9 defaults',
      btnCancel: 'Cancel',
      btnSave: 'Save menu',
      closeAria: 'Close',
      placeholderOpt: 'e.g. Hot pot',
      ariaOpt: 'Option {i}',
      ariaDel: 'Remove option {i}',
      counter: '{n} / {max}',
      footNote: 'Local & offline · saved on this device only',
      dockIdleValue: 'What to eat?',
      dockIdleUnit: 'Spin',
      dockIdleTip: 'What to eat today? Open the wheel to pick one',
      dockDoneValue: '{name}',
      dockDoneTip: 'Today: {name} · open to spin again',
      warnMin: 'Keep at least 2 valid options (blank rows are ignored)',
      warnMax: 'Up to 24 options',
      savedToast: 'Menu updated, wheel refreshed',
      dedupeToast: 'Removed {n} duplicate option(s)',
      resetToast: '9 defaults filled in — remember to save',
      maxReached: 'Up to 24 options',
    },
  };

  /* ------------------------------------------------------------------ 状态 */

  var state = {
    host: false,
    demo: false,
    lang: 'zh',
    options: DEFAULTS.slice(),
    last: null,
    rot: 0,
    size: 0,
    dpr: 1,
    spinning: false,
    spinRaf: 0,
    reduceMotion: false,
    sheetOpen: false,
    draft: [],
    layoutRaf: 0,
    toastTimer: 0,
    toastHide: 0,
    dockSig: '',
    winIdx: -1,
  };

  function $(id) {
    return document.getElementById(id);
  }

  function t(key, vars) {
    var dict = TEXTS[state.lang] || TEXTS.zh;
    var str = typeof dict[key] === 'string' ? dict[key] : key;
    if (vars) {
      str = str.replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
      });
    }
    return str;
  }

  function norm(a) {
    var r = a % TAU;
    return r < 0 ? r + TAU : r;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /* ------------------------------------------------------------------ 数据 */

  function sanitizeOptions(input) {
    if (!Array.isArray(input)) return [];
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < input.length && out.length < MAX_OPTIONS; i++) {
      if (typeof input[i] !== 'string') continue;
      var v = input[i].replace(/\s+/g, ' ').trim();
      if (!v) continue;
      if (v.length > MAX_LEN) v = v.slice(0, MAX_LEN);
      if (seen[v]) continue;
      seen[v] = true;
      out.push(v);
    }
    return out;
  }

  function normalizeData(raw) {
    var opts = raw && Array.isArray(raw.options) ? sanitizeOptions(raw.options) : [];
    if (opts.length < MIN_OPTIONS) opts = DEFAULTS.slice();
    var last = null;
    if (raw && raw.last && typeof raw.last.name === 'string' && typeof raw.last.date === 'string') {
      var nm = raw.last.name.trim();
      if (opts.indexOf(nm) >= 0) last = { name: nm, date: raw.last.date };
    }
    return { options: opts, last: last };
  }

  function dockName(name) {
    var s = String(name || '');
    return s.length > 11 ? s.slice(0, 10) + '…' : s;
  }

  /* ------------------------------------------------------------------ 语言 */

  function applyLang(init) {
    var loc = '';
    if (init && typeof init.locale === 'string') loc = init.locale.toLowerCase();
    state.lang = loc && loc.indexOf('zh') !== 0 ? 'en' : 'zh';
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('windowTitle');
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      var val = t(key);
      if (typeof val === 'string') nodes[i].textContent = val;
    }
    var arias = document.querySelectorAll('[data-i18n-aria]');
    for (var j = 0; j < arias.length; j++) {
      var ak = arias[j].getAttribute('data-i18n-aria');
      arias[j].setAttribute('aria-label', t(ak));
    }
  }

  /* ------------------------------------------------------------------ 转盘绘制 */

  function fitLabel(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1) {
      s = s.slice(0, -1);
      if (ctx.measureText(s + '…').width <= maxW) return s + '…';
    }
    return s;
  }

  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var v = parseInt(h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  /* amt > 0 提亮，amt < 0 压暗 */
  function shade(hex, amt) {
    var c = hexToRgb(hex);
    var out = [];
    for (var i = 0; i < 3; i++) {
      var v = c[i];
      v = amt >= 0 ? v + (255 - v) * amt : v * (1 + amt);
      out.push(Math.max(0, Math.min(255, Math.round(v))));
    }
    return 'rgb(' + out[0] + ',' + out[1] + ',' + out[2] + ')';
  }

  /* 今日结果落在第几格（-1 表示还没有结果或正在转动） */
  function syncWinIdx() {
    var i = state.last ? state.options.indexOf(state.last.name) : -1;
    state.winIdx = i >= 0 ? i : -1;
  }

  /* 轮毂中央：一只冒热气的小碗（静态，不随转盘旋转） */
  function drawHubBowl(ctx, cx, cy, s, lw) {
    ctx.save();
    ctx.translate(cx, cy - s * 0.14);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(244, 237, 225, 0.94)';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.lineTo(s, 0);
    ctx.bezierCurveTo(s, s * 0.72, s * 0.48, s * 0.98, 0, s * 0.98);
    ctx.bezierCurveTo(-s * 0.48, s * 0.98, -s, s * 0.72, -s, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, s * 1.14);
    ctx.lineTo(s * 0.34, s * 1.14);
    ctx.stroke();
    for (var i = -1; i <= 1; i += 2) {
      var x = i * s * 0.32;
      ctx.beginPath();
      ctx.moveTo(x, -s * 0.28);
      ctx.bezierCurveTo(x - s * 0.2, -s * 0.46, x + s * 0.2, -s * 0.62, x, -s * 0.84);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWheel() {
    var cv = $('wheel');
    if (!cv) return;
    var size = state.size;
    if (!size || size < 40) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var dpr = state.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2;
    var cy = size / 2;
    var outer = cx - 2.5;
    var bezel = Math.max(12, size * 0.05);
    var r = outer - bezel;
    var opts = state.options;
    var n = opts.length || 1;
    var seg = TAU / n;
    var rot = state.rot;
    var px = Math.max(0.75, size / 420);

    // —— 表圈：深色漆面 + 斜向金属光
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, TAU);
    var lacquer = ctx.createLinearGradient(cx - outer, cy - outer, cx + outer, cy + outer);
    lacquer.addColorStop(0, '#2E241B');
    lacquer.addColorStop(0.5, '#1A1511');
    lacquer.addColorStop(1, '#0F0C0A');
    ctx.fillStyle = lacquer;
    ctx.fill();

    // 表圈内侧压暗，形成台阶
    ctx.beginPath();
    ctx.arc(cx, cy, r + bezel * 0.24, 0, TAU);
    ctx.lineWidth = bezel * 0.48;
    ctx.strokeStyle = 'rgba(8, 5, 3, 0.38)';
    ctx.stroke();

    // 表圈刻度：每格 8 道，格界处为长刻度（与铜钉对齐）
    var perSeg = Math.max(6, Math.min(36, Math.round(72 / n)));
    var ticks = n * perSeg;
    ctx.lineCap = 'butt';
    for (var k = 0; k < ticks; k++) {
      var ta = rot + (k / ticks) * TAU - Math.PI / 2;
      var major = k % perSeg === 0;
      var t0 = outer - bezel * (major ? 0.84 : 0.62);
      var t1 = outer - bezel * 0.26;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ta) * t0, cy + Math.sin(ta) * t0);
      ctx.lineTo(cx + Math.cos(ta) * t1, cy + Math.sin(ta) * t1);
      ctx.lineWidth = major ? px * 1.6 : px;
      ctx.strokeStyle = major ? 'rgba(231, 196, 141, 0.46)' : 'rgba(244, 237, 225, 0.15)';
      ctx.stroke();
    }

    // —— 扇区：径向渐变（近心压暗、近缘提亮）
    for (var i = 0; i < n; i++) {
      var a0 = rot + i * seg - Math.PI / 2;
      var a1 = a0 + seg;
      var base = PALETTE[i % PALETTE.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      var fill = ctx.createRadialGradient(cx, cy, r * 0.16, cx, cy, r);
      fill.addColorStop(0, shade(base, -0.30));
      fill.addColorStop(0.58, base);
      fill.addColorStop(1, shade(base, 0.10));
      ctx.fillStyle = fill;
      ctx.fill();
    }

    // 结算后：其余分格压暗、命中格提亮并加一道象牙白弧
    if (!state.spinning && state.winIdx >= 0 && state.winIdx < n) {
      for (var w = 0; w < n; w++) {
        if (w === state.winIdx) continue;
        var wa = rot + w * seg - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, wa, wa + seg);
        ctx.closePath();
        ctx.fillStyle = 'rgba(12, 8, 5, 0.24)';
        ctx.fill();
      }
      var w0 = rot + state.winIdx * seg - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, w0, w0 + seg);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 249, 240, 0.10)';
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();

    // 外缘双细环
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.93, 0, TAU);
    ctx.lineWidth = px * 1.2;
    ctx.strokeStyle = 'rgba(255, 249, 240, 0.24)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.905, 0, TAU);
    ctx.lineWidth = px;
    ctx.strokeStyle = 'rgba(12, 8, 5, 0.22)';
    ctx.stroke();

    if (!state.spinning && state.winIdx >= 0 && state.winIdx < n) {
      var wa2 = rot + state.winIdx * seg - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r - Math.max(3, size * 0.012), wa2 + 0.03, wa2 + seg - 0.03);
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2.2, size * 0.009);
      ctx.strokeStyle = 'rgba(255, 249, 240, 0.62)';
      ctx.stroke();
      ctx.lineCap = 'butt';
    }

    // 顶部柔光 + 底部压暗
    var gloss = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.44, r * 0.04, cx, cy, r * 1.04);
    gloss.addColorStop(0, 'rgba(255, 248, 235, 0.17)');
    gloss.addColorStop(0.42, 'rgba(255, 248, 235, 0.03)');
    gloss.addColorStop(1, 'rgba(255, 248, 235, 0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    var shadeG = ctx.createLinearGradient(0, cy + r * 0.1, 0, cy + r);
    shadeG.addColorStop(0, 'rgba(12, 8, 5, 0)');
    shadeG.addColorStop(1, 'rgba(12, 8, 5, 0.24)');
    ctx.fillStyle = shadeG;
    ctx.fillRect(cx - r, cy, r * 2, r);
    ctx.restore();

    // 深色分隔线 + 刻线旁一线高光
    for (var s2 = 0; s2 < n; s2++) {
      var sa = rot + s2 * seg - Math.PI / 2;
      var cs = Math.cos(sa);
      var sn = Math.sin(sa);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cs * r, cy + sn * r);
      ctx.lineWidth = Math.max(2, size * 0.0085);
      ctx.strokeStyle = '#141110';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - sn * 1.5, cy + cs * 1.5);
      ctx.lineTo(cx + cs * r - sn * 1.5, cy + sn * r + cs * 1.5);
      ctx.lineWidth = px;
      ctx.strokeStyle = 'rgba(255, 249, 240, 0.14)';
      ctx.stroke();
    }

    // 分格文字（象牙白，带极轻投影）
    var baseFont = n <= 6 ? 17 : n <= 9 ? 15.5 : n <= 12 ? 14 : n <= 16 ? 12.5 : 11;
    var fontPx = Math.max(9.5, baseFont * (size / 330));
    var labelR = r * 0.63;
    var maxW = r * 0.56;
    for (var j = 0; j < n; j++) {
      var mid = rot + (j + 0.5) * seg - Math.PI / 2;
      var nm = norm(mid);
      var flip = nm > Math.PI * 0.5 && nm < Math.PI * 1.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid + (flip ? Math.PI : 0));
      ctx.font = '700 ' + fontPx.toFixed(1) + 'px "Noto Sans SC","Source Han Sans SC",sans-serif';
      try {
        ctx.letterSpacing = (fontPx * 0.05).toFixed(2) + 'px';
      } catch (e) {}
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF9F0';
      ctx.shadowColor = 'rgba(18, 10, 5, 0.5)';
      ctx.shadowBlur = Math.max(2, size * 0.009);
      ctx.shadowOffsetY = 1;
      var label = fitLabel(ctx, opts[j], maxW);
      ctx.fillText(label, flip ? -labelR : labelR, 0);
      ctx.restore();
    }

    // —— 铜钉（格界处，随转盘一起转，拨动指针）
    var pegR = Math.max(2.4, bezel * 0.2);
    for (var p = 0; p < n; p++) {
      var pa = rot + p * seg - Math.PI / 2;
      var pr = outer - bezel * 0.52;
      var x = cx + Math.cos(pa) * pr;
      var y = cy + Math.sin(pa) * pr;
      ctx.beginPath();
      ctx.arc(x, y, pegR, 0, TAU);
      var pg = ctx.createRadialGradient(x - pegR * 0.35, y - pegR * 0.4, pegR * 0.08, x, y, pegR);
      pg.addColorStop(0, '#F8E7C4');
      pg.addColorStop(0.55, '#D9A05B');
      pg.addColorStop(1, '#8A5B26');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.lineWidth = px;
      ctx.strokeStyle = 'rgba(10, 7, 5, 0.6)';
      ctx.stroke();
    }

    // 表圈铜线
    ctx.beginPath();
    ctx.arc(cx, cy, outer - 0.9, 0, TAU);
    ctx.lineWidth = Math.max(1.4, size * 0.005);
    ctx.strokeStyle = 'rgba(217, 160, 91, 0.72)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.1, 0, TAU);
    ctx.lineWidth = Math.max(1, px);
    ctx.strokeStyle = 'rgba(217, 160, 91, 0.42)';
    ctx.stroke();

    // —— 轮毂：铜环 + 墨色内盘 + 钉圈 + 热气小碗
    var hubR = Math.max(21, size * 0.108);
    var hs = ctx.createRadialGradient(cx, cy, hubR * 0.92, cx, cy, hubR * 1.34);
    hs.addColorStop(0, 'rgba(8, 5, 3, 0.58)');
    hs.addColorStop(1, 'rgba(8, 5, 3, 0)');
    ctx.beginPath();
    ctx.arc(cx, cy, hubR * 1.34, 0, TAU);
    ctx.fillStyle = hs;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, TAU);
    var ring = ctx.createLinearGradient(cx - hubR, cy - hubR, cx + hubR, cy + hubR);
    ring.addColorStop(0, '#F2D9AB');
    ring.addColorStop(0.5, '#D9A05B');
    ring.addColorStop(1, '#8A5B26');
    ctx.fillStyle = ring;
    ctx.fill();

    var inner = hubR * 0.82;
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, TAU);
    var face = ctx.createRadialGradient(cx - inner * 0.3, cy - inner * 0.36, inner * 0.08, cx, cy, inner);
    face.addColorStop(0, '#2C231C');
    face.addColorStop(1, '#120E0C');
    ctx.fillStyle = face;
    ctx.fill();
    ctx.lineWidth = px;
    ctx.strokeStyle = 'rgba(10, 7, 5, 0.72)';
    ctx.stroke();

    var studs = 12;
    for (var q = 0; q < studs; q++) {
      var qa = (q / studs) * TAU - Math.PI / 2;
      var qr = hubR * 0.66;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(qa) * qr, cy + Math.sin(qa) * qr, Math.max(0.9, hubR * 0.034), 0, TAU);
      ctx.fillStyle = 'rgba(217, 160, 91, 0.78)';
      ctx.fill();
    }

    drawHubBowl(ctx, cx, cy, hubR * 0.29, Math.max(1.25, hubR * 0.05));
  }

  /* 指针（拨片）：绕顶部轴心摆动 */
  function setPointer(deg, springy) {
    var p = document.querySelector('.pointer');
    if (!p) return;
    p.style.transition = springy ? 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none';
    p.style.transform = 'translateX(-50%) rotate(' + deg.toFixed(2) + 'deg)';
  }

  /* 结算时从轮毂迸出一圈铜金小点 */
  function burst() {
    if (state.reduceMotion) return;
    var stage = $('wheel-stage');
    if (!stage) return;
    var host = stage.querySelector('.burst');
    if (!host) {
      host = document.createElement('div');
      host.className = 'burst';
      host.setAttribute('aria-hidden', 'true');
      stage.appendChild(host);
    }
    host.textContent = '';
    var count = 14;
    var span = state.size || 300;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('i');
      var a = (i / count) * TAU + (Math.random() - 0.5) * 0.3;
      var d = span * (0.33 + Math.random() * 0.2);
      dot.style.setProperty('--tx', (Math.cos(a) * d).toFixed(1) + 'px');
      dot.style.setProperty('--ty', (Math.sin(a) * d).toFixed(1) + 'px');
      dot.style.background = i % 3 === 0 ? '#F1E5D0' : i % 3 === 1 ? '#D9A05B' : PALETTE[i % PALETTE.length];
      dot.style.animationDelay = (i % 4) * 26 + 'ms';
      host.appendChild(dot);
    }
    setTimeout(function () {
      if (host) host.textContent = '';
    }, 1000);
  }

  function layoutWheel() {
    var wrap = $('wheel-wrap');
    var stage = $('wheel-stage');
    var cv = $('wheel');
    if (!wrap || !stage || !cv) return;
    var rw = wrap.clientWidth;
    var rh = wrap.clientHeight;
    var avail = Math.min(rw, rh > 100 ? rh : rw, 368);
    if (!isFinite(avail) || avail < 80) avail = Math.min(rw || 320, 320);
    var size = Math.floor(avail);
    state.size = size;
    state.dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    stage.style.width = size + 'px';
    stage.style.height = size + 'px';
    cv.width = Math.round(size * state.dpr);
    cv.height = Math.round(size * state.dpr);
    cv.style.width = size + 'px';
    cv.style.height = size + 'px';
    drawWheel();
  }

  function scheduleLayout() {
    if (state.layoutRaf) return;
    state.layoutRaf = requestAnimationFrame(function () {
      state.layoutRaf = 0;
      layoutWheel();
    });
  }

  /* ------------------------------------------------------------------ 结果与铭牌 */

  function paintResult() {
    var card = $('result-card');
    if (!card) return;
    var kicker = $('result-kicker');
    var badge = $('result-badge');
    var name = $('result-name');
    var sub = $('result-sub');
    var sr = $('wheel-sr');
    card.classList.remove('pop');

    if (state.spinning) {
      card.dataset.state = 'spinning';
      card.dataset.long = '0';
      kicker.textContent = t('spinningKicker');
      if (badge) badge.hidden = true;
      name.textContent = t('spinningName');
      sub.textContent = t('spinningSub');
      if (sr) sr.textContent = t('srSpinning');
    } else if (state.last) {
      card.dataset.state = 'done';
      var nm = state.last.name;
      card.dataset.long = nm.length > 7 ? '1' : '0';
      kicker.textContent = t('doneKicker');
      if (badge) badge.hidden = false;
      name.textContent = nm;
      sub.textContent = t('doneSub');
      if (sr) sr.textContent = t('srResult', { name: nm });
    } else {
      card.dataset.state = 'idle';
      card.dataset.long = '0';
      kicker.textContent = t('idleKicker');
      if (badge) badge.hidden = true;
      name.textContent = t('idleName');
      sub.textContent = t('idleSub', { n: state.options.length });
      if (sr) sr.textContent = '';
    }
  }

  function popResult() {
    var card = $('result-card');
    if (!card) return;
    card.classList.remove('pop');
    void card.offsetWidth;
    card.classList.add('pop');
  }

  function updateSpinUI() {
    var btn = $('btn-spin');
    var label = $('btn-spin-label');
    var stage = $('wheel-stage');
    var gear = $('btn-gear');
    if (btn) btn.disabled = state.spinning;
    if (btn) btn.classList.toggle('is-spinning', state.spinning);
    if (stage) stage.classList.toggle('is-spinning', state.spinning);
    if (gear) gear.disabled = state.spinning;
    if (label) {
      label.textContent = state.spinning ? t('spinningBtn') : state.last ? t('spinAgain') : t('spin');
    }
  }

  function paintDock() {
    if (!state.host || !window.KuroSkill || !window.KuroSkill.dock || typeof window.KuroSkill.dock.set !== 'function') return;
    var payload;
    if (state.last) {
      var nm = dockName(state.last.name);
      payload = {
        value: t('dockDoneValue', { name: nm }),
        accent: 'amber',
        tooltip: t('dockDoneTip', { name: state.last.name }),
      };
    } else {
      payload = {
        value: t('dockIdleValue'),
        unit: t('dockIdleUnit'),
        accent: 'violet',
        tooltip: t('dockIdleTip'),
      };
    }
    var sig = JSON.stringify(payload);
    if (sig === state.dockSig) return;
    state.dockSig = sig;
    try {
      var p = window.KuroSkill.dock.set(payload);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function renderStatic() {
    var n = state.options.length;
    var count = $('count-pill');
    if (count) count.textContent = t('optionCount', { n: n });
    var footRight = $('foot-right');
    if (footRight) footRight.textContent = t('optionCount', { n: n });
  }

  function persist() {
    if (!state.host || !window.KuroSkill || !window.KuroSkill.storage || typeof window.KuroSkill.storage.set !== 'function') {
      return Promise.resolve();
    }
    var data = {
      options: state.options.slice(),
      last: state.last ? { name: state.last.name, date: state.last.date } : null,
    };
    try {
      return Promise.resolve(window.KuroSkill.storage.set(STORE_KEY, data)).catch(function () {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    if (state.toastHide) clearTimeout(state.toastHide);
    el.textContent = msg;
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('show');
    state.toastTimer = setTimeout(function () {
      state.toastTimer = 0;
      el.classList.remove('show');
      state.toastHide = setTimeout(function () {
        state.toastHide = 0;
        el.hidden = true;
      }, 220);
    }, 1900);
  }

  /* ------------------------------------------------------------------ 转动逻辑 */

  function launchDropletFlight(fromEl, toEl, onArrive) {
    if (state.reduceMotion || !fromEl || !toEl) return;
    var a = fromEl.getBoundingClientRect();
    var b = toEl.getBoundingClientRect();
    var x0 = a.left + a.width * 0.5;
    var y0 = a.top + a.height * 0.5;
    var x1 = b.left + b.width * 0.5;
    var y1 = b.top + b.height * 0.5;
    // 抛物线控制点：从按钮向上抛起，落进转盘
    var cx = (x0 + x1) * 0.5 - 26;
    var cy = Math.min(y0, y1) - 84;
    var drop = document.createElement('div');
    drop.className = 'fly-bead';
    drop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(drop);
    var dur = 380;
    var t0 = performance.now();
    function tick(now) {
      var raw = Math.min(1, (now - t0) / dur);
      var u = 1 - Math.pow(1 - raw, 3);
      var inv = 1 - u;
      var x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
      var y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
      var stretch = 1 + Math.sin(raw * Math.PI) * 0.55;
      var angle = Math.atan2(y1 - y0, x1 - x0);
      drop.style.transform = 'translate3d(' + (x - 9).toFixed(2) + 'px,' + (y - 9).toFixed(2) + 'px,0) rotate(' + angle.toFixed(3) + 'rad) scaleX(' + stretch.toFixed(2) + ') scaleY(' + (1 / Math.sqrt(stretch)).toFixed(2) + ')';
      if (raw < 1) {
        requestAnimationFrame(tick);
      } else {
        drop.remove();
        if (onArrive) onArrive();
      }
    }
    requestAnimationFrame(tick);
  }

  function easeOutQuart(x) {
    var y = 1 - x;
    return 1 - y * y * y * y;
  }

  function spin(fromWheel) {
    if (state.spinning) return;
    var opts = state.options;
    var n = opts.length;
    if (n < MIN_OPTIONS) {
      openSheet();
      return;
    }
    var seg = TAU / n;
    var idx = Math.floor(Math.random() * n);
    if (idx >= n) idx = n - 1;
    var jitter = (Math.random() - 0.5) * 0.5 * seg;
    var targetMod = norm(-(idx * seg + seg / 2 + jitter));
    var cur = state.rot;
    var turns = 4 + Math.floor(Math.random() * 2);
    var delta = norm(targetMod - norm(cur));
    var finalRot = cur + turns * TAU + delta;
    var duration = state.reduceMotion ? 620 : 3600 + Math.random() * 450;
    var startRot = cur;
    var startTs = 0;

    state.spinning = true;
    state.winIdx = -1;
    updateSpinUI();
    paintResult();
    drawWheel();
    if (!fromWheel) {
      launchDropletFlight($('btn-spin'), $('wheel-stage'), function () {
        var stage = $('wheel-stage');
        if (!stage) return;
        stage.classList.remove('is-hit');
        void stage.offsetWidth;
        stage.classList.add('is-hit');
      });
    }

    var prevRot = cur;
    if (!state.reduceMotion) setPointer(0, false);

    function frame(now) {
      if (!startTs) startTs = now;
      var p = Math.min(1, (now - startTs) / duration);
      var e = easeOutQuart(p);
      state.rot = startRot + (finalRot - startRot) * e;
      drawWheel();
      if (!state.reduceMotion) {
        // 铜钉掠过指针：先被顶开，再弹回
        var sp = Math.abs(state.rot - prevRot);
        prevRot = state.rot;
        var f = ((state.rot / seg) % 1 + 1) % 1;
        var push = f < 0.2 ? 1 - f / 0.2 : f > 0.82 ? (f - 0.82) / 0.18 : 0;
        var amp = Math.min(1, sp / 0.018);
        setPointer(-13 * push * amp, false);
      }
      if (p < 1) {
        state.spinRaf = requestAnimationFrame(frame);
      } else {
        state.spinRaf = 0;
        state.rot = norm(finalRot);
        state.spinning = false;
        settle(idx);
      }
    }
    state.spinRaf = requestAnimationFrame(frame);
  }

  function settle(idx) {
    var name = state.options[idx];
    state.last = { name: name, date: dateKey(new Date()) };
    syncWinIdx();
    drawWheel();
    setPointer(0, !state.reduceMotion);
    burst();
    updateSpinUI();
    paintResult();
    popResult();
    paintDock();
    persist();
  }

  /* ------------------------------------------------------------------ 菜单抽屉 */

  function clearWarn() {
    var w = $('sheet-warn');
    if (!w) return;
    w.hidden = true;
    w.textContent = '';
  }

  function showWarn(msg) {
    var w = $('sheet-warn');
    if (!w) return;
    w.textContent = msg;
    w.hidden = false;
  }

  function renderOptList() {
    var list = $('opt-list');
    if (!list) return;
    list.innerHTML = '';
    var n = state.draft.length;
    for (var i = 0; i < n; i++) {
      (function (idx) {
        var row = document.createElement('div');
        row.className = 'opt-row';
        row.dataset.i = String(idx);

        var dot = document.createElement('span');
        dot.className = 'opt-dot';
        dot.style.background = PALETTE[idx % PALETTE.length];
        dot.setAttribute('aria-hidden', 'true');

        var inp = document.createElement('input');
        inp.className = 'opt-input';
        inp.type = 'text';
        inp.maxLength = MAX_LEN;
        inp.autocomplete = 'off';
        inp.spellcheck = false;
        inp.value = state.draft[idx];
        inp.placeholder = t('placeholderOpt');
        inp.setAttribute('aria-label', t('ariaOpt', { i: idx + 1 }));
        inp.addEventListener('input', function (ev) {
          state.draft[idx] = ev.target.value;
          clearWarn();
        });
        inp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            var add = $('btn-add');
            if (add && !add.disabled) add.click();
          }
        });

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'opt-del';
        del.disabled = n <= MIN_OPTIONS;
        del.setAttribute('aria-label', t('ariaDel', { i: idx + 1 }));
        del.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
        del.addEventListener('click', function () {
          if (state.draft.length <= MIN_OPTIONS) return;
          state.draft.splice(idx, 1);
          clearWarn();
          renderOptList();
        });

        row.appendChild(dot);
        row.appendChild(inp);
        row.appendChild(del);
        list.appendChild(row);
      })(i);
    }
    var add = $('btn-add');
    if (add) add.disabled = n >= MAX_OPTIONS;
    var counter = $('opt-counter');
    if (counter) counter.textContent = t('counter', { n: n, max: MAX_OPTIONS });
  }

  function openSheet() {
    if (state.spinning) return;
    state.sheetOpen = true;
    state.draft = state.options.slice();
    clearWarn();
    renderOptList();
    var mask = $('sheet-mask');
    var sheet = $('sheet');
    var app = $('app');
    var gear = $('btn-gear');
    if (!mask || !sheet) return;
    mask.hidden = false;
    if (app) app.classList.add('is-sheet-open');
    var sr = sheet.getBoundingClientRect();
    var gr = gear ? gear.getBoundingClientRect() : null;
    sheet.classList.remove('is-open');
    if (gr && sr.width > 0 && sr.height > 0) {
      var sx = gr.width / sr.width;
      var sy = gr.height / sr.height;
      var dx = gr.left - sr.left;
      var dy = gr.top - sr.top;
      sheet.style.transition = 'none';
      sheet.style.transformOrigin = 'top left';
      sheet.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    }
    void sheet.offsetWidth;
    mask.classList.add('show');
    requestAnimationFrame(function () {
      sheet.style.transition = 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1)';
      sheet.style.transform = 'translate3d(0,0,0) scale(1,1)';
      sheet.classList.add('is-open');
      try {
        sheet.focus({ preventScroll: true });
      } catch (e) {
        try {
          sheet.focus();
        } catch (e2) {}
      }
    });
  }

  function closeSheet() {
    if (!state.sheetOpen) return;
    state.sheetOpen = false;
    var mask = $('sheet-mask');
    var sheet = $('sheet');
    var app = $('app');
    var gear = $('btn-gear');
    if (app) app.classList.remove('is-sheet-open');
    if (mask) mask.classList.remove('show');
    if (sheet) {
      sheet.classList.remove('is-open');
      var sr = sheet.getBoundingClientRect();
      var gr = gear ? gear.getBoundingClientRect() : null;
      if (gr && sr.width > 0 && sr.height > 0) {
        var sx = gr.width / sr.width;
        var sy = gr.height / sr.height;
        var dx = gr.left - sr.left;
        var dy = gr.top - sr.top;
        sheet.style.transition = 'transform 200ms cubic-bezier(0.32, 0, 0.22, 1)';
        sheet.style.transformOrigin = 'top left';
        sheet.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
      }
    }
    if (mask) {
      setTimeout(function () {
        if (state.sheetOpen) return;
        mask.hidden = true;
        if (sheet) {
          sheet.style.transition = '';
          sheet.style.transform = '';
          sheet.style.transformOrigin = '';
        }
      }, 215);
    }
    if (gear) {
      try {
        gear.focus({ preventScroll: true });
      } catch (e) {}
    }
  }

  function addOption() {
    if (state.draft.length >= MAX_OPTIONS) {
      showWarn(t('maxReached'));
      return;
    }
    state.draft.push('');
    clearWarn();
    renderOptList();
    var list = $('opt-list');
    if (!list) return;
    var rows = list.querySelectorAll('.opt-row');
    var lastRow = rows[rows.length - 1];
    if (lastRow) {
      var inp = lastRow.querySelector('.opt-input');
      if (inp) {
        inp.focus();
        try {
          inp.scrollIntoView({ block: 'nearest' });
        } catch (e) {}
      }
    }
  }

  function resetDrafts() {
    state.draft = DEFAULTS.slice();
    clearWarn();
    renderOptList();
    showToast(t('resetToast'));
  }

  function collectDraft() {
    var out = [];
    var seen = Object.create(null);
    var dup = 0;
    for (var i = 0; i < state.draft.length; i++) {
      var v = String(state.draft[i] || '').replace(/\s+/g, ' ').trim();
      if (!v) continue;
      if (v.length > MAX_LEN) v = v.slice(0, MAX_LEN);
      if (seen[v]) {
        dup++;
        continue;
      }
      seen[v] = true;
      out.push(v);
    }
    if (out.length < MIN_OPTIONS) return { err: t('warnMin') };
    if (out.length > MAX_OPTIONS) return { err: t('warnMax') };
    return { options: out, dup: dup };
  }

  function saveSheet() {
    var c = collectDraft();
    if (c.err) {
      showWarn(c.err);
      return;
    }
    state.options = c.options;
    if (state.last && state.options.indexOf(state.last.name) < 0) state.last = null;
    syncWinIdx();
    var n = state.options.length;
    var seg = TAU / n;
    if (state.last) {
      var idx = state.options.indexOf(state.last.name);
      state.rot = norm(-(idx * seg + seg / 2));
    } else {
      state.rot = norm(-(seg / 2));
    }
    closeSheet();
    renderStatic();
    updateSpinUI();
    paintResult();
    drawWheel();
    paintDock();
    persist();
    if (c.dup > 0) showToast(t('dedupeToast', { n: c.dup }));
    else showToast(t('savedToast'));
  }

  /* ------------------------------------------------------------------ 事件与启动 */

  function bindEvents() {
    var spinBtn = $('btn-spin');
    if (spinBtn) spinBtn.addEventListener('click', function (ev) {
      spin(false);
      // 鼠标点完就交出焦点：窗口虽然在前台，但别的应用里敲空格/回车不该再触发转动
      if (ev && ev.detail > 0) spinBtn.blur();
    });
    var canvas = $('wheel');
    if (canvas) {
      canvas.addEventListener('click', function () {
        if (!state.spinning) spin(true);
        var act = document.activeElement;
        if (act && act !== document.body && typeof act.blur === 'function') act.blur();
      });
    }
    var gear = $('btn-gear');
    if (gear) gear.addEventListener('click', openSheet);
    var closeBtn = $('btn-close');
    if (closeBtn) closeBtn.addEventListener('click', closeSheet);
    var cancelBtn = $('btn-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', closeSheet);
    var mask = $('sheet-mask');
    if (mask) {
      mask.addEventListener('click', function (ev) {
        if (ev.target === mask) closeSheet();
      });
    }
    var saveBtn = $('btn-save');
    if (saveBtn) saveBtn.addEventListener('click', saveSheet);
    var addBtn = $('btn-add');
    if (addBtn) addBtn.addEventListener('click', addOption);
    var resetBtn = $('btn-reset');
    if (resetBtn) resetBtn.addEventListener('click', resetDrafts);

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.sheetOpen) {
        ev.preventDefault();
        closeSheet();
      }
    });

    window.addEventListener('resize', scheduleLayout);
    if (typeof ResizeObserver === 'function') {
      var wrap = $('wheel-wrap');
      if (wrap) {
        try {
          var ro = new ResizeObserver(scheduleLayout);
          ro.observe(wrap);
        } catch (e) {}
      }
    }
  }

  function setupWithData(data) {
    state.options = data.options;
    state.last = data.last;
    syncWinIdx();
    var n = state.options.length;
    var seg = TAU / n;
    if (state.last) {
      var idx = state.options.indexOf(state.last.name);
      state.rot = norm(-(idx * seg + seg / 2));
    } else {
      state.rot = norm(-(seg / 2));
    }
    state.dockSig = '';
    renderStatic();
    updateSpinUI();
    paintResult();
    layoutWheel();
    paintDock();
  }

  function startDemo() {
    state.host = false;
    state.demo = true;
    applyLang(null);
    var pill = $('demo-pill');
    if (pill) pill.hidden = false;
    setupWithData(normalizeData(null));
  }

  function boot() {
    bindEvents();
    try {
      state.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      state.reduceMotion = false;
    }
    if (!window.KuroSkill) {
      startDemo();
      return;
    }
    state.host = true;
    var initObj = null;
    var readyP;
    try {
      readyP = typeof window.KuroSkill.ready === 'function' ? window.KuroSkill.ready() : Promise.resolve({});
    } catch (e) {
      readyP = Promise.resolve({});
    }
    Promise.resolve(readyP)
      .then(function (init) {
        initObj = init;
        applyLang(init);
        var st = window.KuroSkill.storage;
        if (!st || typeof st.get !== 'function') return null;
        try {
          return Promise.resolve(st.get(STORE_KEY)).catch(function () {
            return null;
          });
        } catch (e) {
          return null;
        }
      })
      .then(function (saved) {
        if (typeof saved === 'string') {
          try {
            saved = JSON.parse(saved);
          } catch (e) {
            saved = null;
          }
        }
        var data = normalizeData(saved);
        var stale = false;
        if (data.last && data.last.date !== dateKey(new Date())) {
          data.last = null;
          stale = true;
        }
        setupWithData(data);
        if (stale) persist();
      })
      .catch(function () {
        applyLang(initObj);
        setupWithData(normalizeData(null));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
