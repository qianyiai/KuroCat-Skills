/* 喵语法语 (KCS-MEOW-FRENCH) · MIT · 纯本地离线，零网络请求 */
(function () {
  'use strict';

  var W = 400, H = 452;
  var app = document.getElementById('app');

  function fit() {
    var s = Math.min(1, innerWidth / W, innerHeight / H);
    app.style.transform = s < 1 ? 'scale(' + s + ')' : '';
  }
  window.addEventListener('resize', fit);
  fit();

  function $(id) { return document.getElementById(id); }

  /* ---------- 文案：zh / en 两套，按宿主 locale 前两位选择，缺省英文 ---------- */
  var TEXT = {
    zh: {
      title: '喵语法语',
      goal: '每日目标', goal5: '5 个', goal10: '10 个', goalCustom: '自定义',
      level: '难度', a1: '入门 A1', a2: '初级 A2', b1: '中级 B1', b2: '进阶 B2',
      cat: '领域', all: '全部', quotidien: '日常生活', nourriture: '食物饮品', couleurs: '颜色形状',
      voyage: '旅行交通', etudes: '学习工作', examen: '考级核心',
      voice: '语音朗读', strict: '严格重音',
      start: '开始今日目标', progress: '{i} / {n}', modeNew: '新词', modeReview: '回顾昨天',
      hint: '提示', speak: '朗读', busy: '先忙',
      note: '点猫猫可以朗读当前单词',
      noteNoVoice: '未检测到本地法语语音包 · 可结合音标拼写',
      zhLabel: '听发音 · 拼写法文', cue: '点猫或点「朗读」听发音，拼出法语词',
      cueNoVoice: '系统未安装本地法语语音 · 可点「提示」看音标拼写',
      noVoice: '未检测到本地法语语音包，可在系统「语音」设置安装',
      hint1: '{c}…（{n} 个字母）',
      hint2: '前两个字母：{s}…', hint3: '已亮出答案 · 本轮末尾再考一次',
      sum: '今日 {x}/{g} · 累计 {t} 词 · 连续 {s} 天', recent30: '近 30 天打卡',
      typeHere: '拼出你听到的法语词，回车提交',
      correct: 'Bravo !', wrong: '再试一次喵', streak3: '连对 3 个',
      resTitle: '今日结算', today: '今日完成', acc: '正确率', streak: '连续天数', total: '累计词汇量',
      mastered: '各领域已掌握', review: '回顾昨天 {n} 词', extra: '加练一组', newGoal: '开始新目标',
      paused: '卡片已收起，猫猫回到原位。', resume: '继续学习',
      back: '把鼠标停在这里，或摸摸猫，卡片就回来',
      short: '本组词库只有 {n} 个词', empty: '这一档的词都学完了，换个难度或领域试试',
      noYesterday: '昨天没有学习记录'
    },
    en: {
      title: 'Meow French',
      goal: 'Daily goal', goal5: '5 words', goal10: '10 words', goalCustom: 'Custom',
      level: 'Level', a1: 'A1 Starter', a2: 'A2 Basic', b1: 'B1 Inter.', b2: 'B2 Upper',
      cat: 'Topic', all: 'All', quotidien: 'Daily life', nourriture: 'Food & drink', couleurs: 'Colours & shapes',
      voyage: 'Travel', etudes: 'Study & work', examen: 'Exam core',
      voice: 'Speak words', strict: 'Strict accents',
      start: 'Start today\'s goal', progress: '{i} / {n}', modeNew: 'New', modeReview: 'Yesterday',
      hint: 'Hint', speak: 'Speak', busy: 'Busy',
      note: 'Pet the cat to hear the current word',
      noteNoVoice: 'No local French OS voice · use Hint for IPA',
      zhLabel: 'Listen & spell', cue: 'Pet the cat or tap Speak, then spell the word',
      cueNoVoice: 'No local French voice installed · tap Hint for IPA',
      noVoice: 'No local French voice found — install one in OS Speech settings',
      hint1: '{c}… ({n} letters)',
      hint2: 'Starts with {s}…', hint3: 'Answer shown · repeats later in this set',
      sum: 'Today {x}/{g} · Total {t} · Streak {s}', recent30: 'Last 30 days',
      typeHere: 'Type the French word, press Enter',
      correct: 'Bravo !', wrong: 'Try again', streak3: '3 in a row',
      resTitle: 'Today', today: 'Done today', acc: 'Accuracy', streak: 'Streak', total: 'Words learned',
      mastered: 'Mastered by topic', review: 'Review {n} from yesterday', extra: 'One more set', newGoal: 'New goal',
      paused: 'The card is tucked away and the cat is back in place.', resume: 'Resume',
      back: 'Rest the pointer here, or pet the cat, to bring the card back',
      short: 'Only {n} words left in this set', empty: 'This set is finished — try another level or topic',
      noYesterday: 'Nothing was studied yesterday'
    }
  };
  var LANGS = TEXT;          // 语言表本身；TEXT 之后指向当前语言
  TEXT = LANGS.en;
  function setLocale(locale) {
    var lang = String(locale || '').slice(0, 2).toLowerCase();
    TEXT = LANGS[lang] || LANGS.en;
    app.classList.toggle('is-en', lang !== 'zh');
  }

  /* ---------- 词库与宿主 ---------- */
  var CORE = window.MEOW_FRENCH_CORE;
  var BANK = window.MEOW_FRENCH_WORDS || [];
  var BANK_BY_ID = {};
  BANK.forEach(function (e) { BANK_BY_ID[CORE.wordId(e[0])] = e; });

  var host = window.KuroSkill || null;
  function ask(fn) {
    if (!host) return Promise.resolve(null);
    try { return Promise.resolve(fn(host)).catch(function () { return null; }); }
    catch (_) { return Promise.resolve(null); }
  }

  /* ---------- 状态 ---------- */
  var state = CORE.defaultState();
  var mode = 'setup';
  var queue = [];
  var idx = 0;
  var hints = 0;
  var review = false;
  var customGoal = false;   // 设置卡上是否选中了「自定义」目标
  var waiting = false;      // 答对后等待切到下一词的停留期
  var nextTimer = 0;
  var revealedOk = false;   // 当前词刚答对，亮出原词与音标奖励确认
  var streak = 0;           // 连对计数（只在本轮会话里有效，不入库）

  function cancelPendingNext() {
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
    waiting = false;
  }

  function showCard(name) {
    ['setup', 'learn', 'result', 'paused'].forEach(function (n) {
      document.getElementById('card-' + n).hidden = n !== name;
    });
    mode = name === 'paused' ? mode : name;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
    var t = $('toast');
    if (t) { t.hidden = true; t.textContent = ''; }
  }

  function focusInput() {
    var el = document.getElementById('learn-input');
    if (el && !el.hidden) el.focus({ preventScroll: true });
  }

  // 可见提示条（屏幕阅读器仍走 #live）：显示约 2.2 秒，重复触发时重置计时
  var toastTimer = 0;
  function toast(text) {
    $('live').textContent = text;
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastTimer = 0;
      el.hidden = true;
      el.textContent = '';
    }, 2200);
  }

  // 队列里的词可能来自旧存档，索引也可能越界，取不到就返回 null
  function currentEntry() {
    return BANK_BY_ID[queue[idx]] || null;
  }

  /* ---------- 渲染 ---------- */
  function clampGoal(raw) {
    var n = Math.floor(Number(raw));
    if (!isFinite(n)) return state.goal;
    return Math.max(1, Math.min(50, n));
  }

  function makeChip(attr, value, label, on) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (on ? ' on' : '');
    b.setAttribute(attr, value);
    b.textContent = label;
    return b;
  }

  function renderSetup() {
    $('setup-title').textContent = TEXT.title;
    $('label-goal').textContent = TEXT.goal;
    $('label-level').textContent = TEXT.level;
    $('label-cat').textContent = TEXT.cat;

    var goalRow = $('goal-row');
    goalRow.setAttribute('aria-label', TEXT.goal);
    Array.prototype.forEach.call(goalRow.querySelectorAll('.chip'), function (chip) {
      var v = chip.getAttribute('data-goal');
      chip.textContent = v === '5' ? TEXT.goal5 : v === '10' ? TEXT.goal10 : TEXT.goalCustom;
      chip.classList.toggle('on', v === 'custom' ? customGoal : !customGoal && Number(v) === state.goal);
    });
    var goalInput = $('goal-input');
    goalInput.hidden = !customGoal;
    if (customGoal) goalInput.value = String(state.goal);

    var levelRow = $('level-row');
    levelRow.setAttribute('aria-label', TEXT.level);
    levelRow.textContent = '';
    CORE.LEVELS.forEach(function (lv) {
      levelRow.appendChild(makeChip('data-level', lv, TEXT[lv], lv === state.level));
    });

    var catRow = $('cat-row');
    catRow.setAttribute('aria-label', TEXT.cat);
    catRow.textContent = '';
    ['all'].concat(CORE.CATS).forEach(function (c) {
      catRow.appendChild(makeChip('data-cat', c, TEXT[c], c === state.cat));
    });

    $('opt-voice').checked = state.voice;
    $('opt-voice-text').textContent = TEXT.voice;
    $('opt-strict').checked = state.strict;
    $('opt-strict-text').textContent = TEXT.strict;
    $('btn-start').textContent = TEXT.start;
    var today = CORE.todayKey(new Date());
    var day = state.days[today];
    $('setup-summary').textContent = TEXT.sum
      .replace('{x}', String(day ? day.ids.length : 0))
      .replace('{g}', String(state.goal))
      .replace('{t}', String(Object.keys(state.words).length))
      .replace('{s}', String(CORE.streakOf(state.days, today)));
    syncReviewButton($('setup-btns'), $('btn-start'));
  }

  // 原词只在提示 3 级或答对瞬间亮出；2 级先亮 IPA；提示条高度固定不跳动
  function renderAnswerState() {
    var e = currentEntry();
    var revealFull = Boolean(e) && (hints >= 3 || revealedOk);
    var showIpa = Boolean(e) && !revealFull && hints >= 2;
    var box = $('learn-answer');
    $('learn-cue').hidden = revealFull || showIpa;
    $('learn-word').hidden = !revealFull;
    $('learn-ipa').hidden = !(revealFull || showIpa);
    box.classList.toggle('is-revealed', revealFull);
    box.classList.toggle('is-ipa', showIpa);
    box.classList.toggle('is-right', revealFull && revealedOk);
    $('learn-input').classList.toggle('is-ok', revealedOk);

    var text = '';
    if (e && !revealedOk) {
      if (hints === 1) {
        text = TEXT.hint1
          .replace('{c}', e[0].slice(0, 1))
          .replace('{n}', String(CORE.letterCount(e[0])));
      } else if (hints === 2) text = TEXT.hint2.replace('{s}', e[0].slice(0, 2));
      else if (hints >= 3) text = TEXT.hint3;
    }
    $('learn-hint').textContent = text;
    $('learn-hint').title = text;
  }

  function renderProgress() {
    $('learn-progress').textContent = TEXT.progress
      .replace('{i}', String(idx + 1)).replace('{n}', String(queue.length));
    $('learn-pbar').style.width = Math.round((idx + 1) / Math.max(1, queue.length) * 100) + '%';
  }

  function renderLearn() {
    var e = currentEntry();
    if (!e) { nextWord(); return; }
    revealedOk = false;
    renderProgress();
    $('learn-mode').textContent = review ? TEXT.modeReview : TEXT.modeNew;
    $('learn-zh-label').textContent = TEXT.zhLabel;
    $('learn-zh').textContent = e[2];
    $('learn-zh').title = e[2];
    $('learn-word').textContent = e[0];
    $('learn-ipa').textContent = '/' + e[1] + '/';
    var hasLocalVoice = Boolean(frVoice || (frVoice = pickVoice()));
    $('learn-cue').textContent = (!state.voice || hasLocalVoice) ? TEXT.cue : TEXT.cueNoVoice;
    renderAnswerState();
    var input = $('learn-input');
    input.disabled = false;
    input.value = '';
    input.placeholder = TEXT.typeHere;
    $('btn-hint').textContent = TEXT.hint;
    $('btn-speak').textContent = TEXT.speak;
    $('btn-busy').textContent = TEXT.busy;
    $('learn-note').textContent = (!state.voice || hasLocalVoice) ? TEXT.note : TEXT.noteNoVoice;
    focusInput();
    newWordCue();
  }

  // 「回顾昨天」入口：结算卡与设置卡共用同一个按钮节点
  function syncReviewButton(parent, before) {
    var y = CORE.dayKeyOffset(CORE.todayKey(new Date()), -1);
    var ids = state.days[y] ? state.days[y].ids : [];
    var btn = $('btn-review');
    btn.hidden = !ids.length;
    btn.textContent = TEXT.review.replace('{n}', String(ids.length));
    parent.insertBefore(btn, before || null);
  }

  function renderResult() {
    var today = CORE.todayKey(new Date());
    var day = state.days[today];

    $('res-title').textContent = TEXT.resTitle;
    $('res-today-label').textContent = TEXT.today;
    $('res-today').textContent = (day ? day.ids.length : 0) + ' / ' + (day ? day.g : state.goal);
    $('res-acc-label').textContent = TEXT.acc;
    var acc = CORE.accuracyOf(day);
    $('res-acc').textContent = acc === null ? '—' : Math.round(acc * 100) + '%';
    $('res-streak-label').textContent = TEXT.streak;
    $('res-streak').textContent = String(CORE.streakOf(state.days, today));
    $('res-total-label').textContent = TEXT.total;
    $('res-total').textContent = String(Object.keys(state.words).length);

    $('cal-label').textContent = TEXT.recent30;
    var cal = $('res-cal');
    cal.textContent = '';
    for (var i = 29; i >= 0; i--) {
      var key = CORE.dayKeyOffset(today, -i);
      var cell = document.createElement('i');
      var d = state.days[key];
      if (d && d.done) cell.className = 'on';
      cal.appendChild(cell);
    }

    var cats = $('res-cats');
    cats.setAttribute('aria-label', TEXT.mastered);
    cats.textContent = '';
    var mastered = CORE.masteredByCat(state.words, BANK);
    CORE.CATS.forEach(function (c) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      name.textContent = TEXT[c];
      var num = document.createElement('b');
      num.textContent = String(mastered[c] || 0);
      li.appendChild(name);
      li.appendChild(num);
      cats.appendChild(li);
    });

    $('btn-extra').textContent = TEXT.extra;
    $('btn-new-goal').textContent = TEXT.newGoal;
    syncReviewButton($('card-result').querySelector('.foot'), $('btn-extra'));
  }

  function renderStatic() {
    $('paused-text').textContent = TEXT.paused;
    $('btn-resume').textContent = TEXT.resume;
    $('return-text').textContent = TEXT.back;
  }

  /* ---------- 答题闭环 ---------- */
  function persistCur() {
    state.cur = { d: CORE.todayKey(new Date()), q: queue.slice(), i: idx, rv: review, hints: hints };
    saveSoon();
  }

  function finishQueue() {
    if (!review) dayOf(CORE.todayKey(new Date())).done = true;   // 回顾不结算今日目标
    state.cur = null;
    saveNow();
    setCursorProp(false);
    sfx('done');
    showCard('result');
    renderResult();
    if (!review) {
      ask(function (k) { return k.bubble.show({ icon: '🎉', title: TEXT.correct, sub: TEXT.today, accent: 'amber', ttlMs: 3000 }); });
    }
  }

  function streak3() {
    ask(function (k) { return k.pet.playMotion('catch'); });
    spaVfx('star');
    ask(function (k) { return k.bubble.show({ icon: '🎉', title: TEXT.correct, sub: TEXT.streak3, accent: 'amber', ttlMs: 2500 }); });
  }

  function submitAnswer() {
    if (waiting) return;
    var input = $('learn-input');
    if (!input.value.trim()) return;
    var e = currentEntry();
    if (!e) return;

    var ok = CORE.isCorrect(input.value, e[0], state.strict);
    recordAnswer(queue[idx], ok);
    if (ok) {
      toast(TEXT.correct);
      celebrate();
      sfx('right');
      streak++;
      if (streak % 3 === 0) streak3();
      hints = 0;
      revealedOk = true;
      input.value = e[0];
      input.disabled = true;
      renderAnswerState();
      idx++;
      persistCur();
      waiting = true;
      nextTimer = setTimeout(function () {
        nextTimer = 0;
        waiting = false;
        if (!suspended && mode === 'learn') nextWord();
      }, 1100);
      return;
    }

    streak = 0;
    toast(TEXT.wrong);
    sulk();
    sfx('wrong');
    applyHintLevel();
  }

  // 升到 3 级时停在当前词亮出完整答案，并把该词追加到队尾重考（每次停留只入队一次）
  function applyHintLevel() {
    var prev = hints;
    hints = Math.min(3, hints + 1);
    if (hints === 3 && prev < 3 && queue[idx]) queue.push(queue[idx]);
    renderAnswerState();
    renderProgress();
    persistCur();
  }

  function nextWord() {
    while (idx < queue.length && !BANK_BY_ID[queue[idx]]) idx++;
    if (idx >= queue.length) { finishQueue(); return; }
    renderLearn();
  }

  function startGoal() {
    cancelPendingNext();
    var r = CORE.buildQueue({ bank: BANK, learned: state.words, level: state.level, cat: state.cat, goal: state.goal });
    if (!r.ids.length) { toast(TEXT.empty); return; }
    if (r.short > 0) toast(TEXT.short.replace('{n}', String(r.ids.length)));
    queue = r.ids; idx = 0; hints = 0; review = false; streak = 0;
    persistCur();
    showCard('learn');
    renderLearn();
    setCursorProp(true);
  }

  function startReview() {
    cancelPendingNext();
    var y = CORE.dayKeyOffset(CORE.todayKey(new Date()), -1);
    var ids = state.days[y] ? state.days[y].ids : [];
    if (!ids.length) { toast(TEXT.noYesterday); return; }
    queue = CORE.buildReviewQueue(ids); idx = 0; hints = 0; review = true; streak = 0;
    persistCur();
    showCard('learn');
    renderLearn();
    setCursorProp(true);
  }

  // 今天有没走完的队列就接着学；词库里已不存在的 id、空队列、游标越界的旧存档一律丢弃，回设置卡
  function restoreCur() {
    var c = state.cur;
    if (!c) return;
    var q = [], i = 0;
    for (var k = 0; k < c.q.length; k++) {
      if (!BANK_BY_ID[c.q[k]]) continue;      // 词库已经不含这个词，直接丢掉
      if (k < c.i) i++;                      // 丢掉已答过的词时游标跟着前移
      q.push(c.q[k]);
    }
    if (!q.length || i >= q.length) { state.cur = null; saveSoon(); return; }
    queue = q; idx = i; review = c.rv; hints = c.hints; streak = 0;
    showCard('learn');
    renderLearn();
    setCursorProp(true);
  }

  /* ---------- 存档 ---------- */
  var STORE_KEY = 'meow-french-v1';
  var saveTimer = 0;

  function saveNow() {
    clearTimeout(saveTimer); saveTimer = 0;
    var data = CORE.trimState(state, 400 * 1024);
    ask(function (k) { return k.storage.set(STORE_KEY, data); });
  }
  function saveSoon() {
    if (!saveTimer) saveTimer = setTimeout(saveNow, 400);
  }
  function loadState() {
    return ask(function (k) { return k.storage.get(STORE_KEY); }).then(function (raw) {
      state = CORE.validateState(raw);
      var today = CORE.todayKey(new Date());
      if (!state.cur || state.cur.d !== today) state.cur = null;
      customGoal = state.goal !== 5 && state.goal !== 10;
    });
  }

  /* ---------- 每日记录与答题记账 ---------- */
  function dayOf(key) {
    if (!state.days[key]) state.days[key] = { g: state.goal, ids: [], r: 0, w: 0, done: false };
    return state.days[key];
  }

  function recordAnswer(id, ok) {
    var w = state.words[id] || (state.words[id] = { r: 0, w: 0, t: 0 });
    if (ok) w.r++; else w.w++;
    w.t = Date.now();
    if (!review) {          // 回顾只更新单词统计，不动今日正确率与今日新词
      var day = dayOf(CORE.todayKey(new Date()));
      if (ok) { day.r++; if (day.ids.indexOf(id) < 0) day.ids.push(id); }
      else day.w++;
    }
    saveSoon();
  }

  /* ---------- 舞台定位与跟随 ---------- */
  var GAP = 8;
  var rect = null, lastWin = null, side = 1, pollTimer = 0, polling = false;

  function cardBox(x, y) {
    return { l: x + 8, r: x + W - 8, t: y + 8, b: y + H - 8 };
  }

  function catOverlap(b, st) {
    var w = Math.min(b.r, st.winX + st.winW) - Math.max(b.l, st.winX);
    var h = Math.min(b.b, st.winY + st.winH) - Math.max(b.t, st.winY);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function place(st) {
    var roomR = st.monitorRight - (st.winX + st.winW);
    var roomL = st.winX - st.monitorLeft;
    var need = W + GAP;
    if (side > 0 && roomR < need) side = roomL > roomR ? -1 : 1;
    if (side < 0 && roomL < need) side = roomR >= roomL ? 1 : -1;
    var x = side > 0 ? st.winX + st.winW + GAP : st.winX - need;
    var y = st.winY + st.winH - H;
    var clampX = function (v) { return Math.round(Math.max(st.monitorLeft, Math.min(st.monitorRight - W, v))); };
    var clampY = function (v) { return Math.round(Math.max(st.monitorTop, Math.min(st.monitorBottom - H, v))); };
    x = clampX(x); y = clampY(y);
    if (catOverlap(cardBox(x, y, side), st) > 0) {
      // 窄屏/显示器边缘放不下整窗时，在上下左右候选里挑不压猫（或压猫面积最小）的位置
      var cx = Math.round(st.winX + st.winW * 0.5 - W * 0.5);
      var cands = [
        [st.winX + st.winW + GAP, y, 1],
        [st.winX - need, y, -1],
        [cx, st.winY - H - GAP, 1],
        [cx, st.winY + st.winH + GAP, 1],
        [cx, st.winY - H - GAP, -1],
        [cx, st.winY + st.winH + GAP, -1]
      ];
      var bestScore = catOverlap(cardBox(x, y), st) * 1000;
      for (var i = 0; i < cands.length; i++) {
        var cxp = clampX(cands[i][0]), cyp = clampY(cands[i][1]), sp = cands[i][2];
        var score = catOverlap(cardBox(cxp, cyp), st) * 1000 + (sp === side ? 0 : 1);
        if (score < bestScore) { bestScore = score; x = cxp; y = cyp; side = sp; }
      }
    }
    rect = { x: x, y: y, width: W, height: H };
    return ask(function (k) { return k.stage.setOverlayBounds(rect); });
  }

  function poll() {
    if (polling || suspended) return;
    polling = true;
    ask(function (k) { return k.stage.getScreenState(); }).then(function (st) {
      if (st && !suspended) {
        var far = function (a) { return Math.abs(a.x - st.winX) > 4 || Math.abs(a.y - st.winY) > 4; };
        if (rect && lastWin && !far(lastWin) && rect.anchor && far(rect.anchor)) {
          place(st).then(function () { if (rect) rect.anchor = { x: st.winX, y: st.winY }; });
        }
        lastWin = { x: st.winX, y: st.winY };
        if (busy) dwell(st);
      }
      polling = false;
    });
  }

  /* ---------- 先忙（穿透 + 停留恢复） ---------- */
  var busy = false, dwellSince = 0;

  function setBusy(on) {
    if (busy === on) return;
    busy = on;
    dwellSince = 0;
    document.getElementById('return-bar').style.transform = 'scaleX(0)';
    app.classList.toggle('is-busy', on);
    document.getElementById('return-hint').hidden = !on;
    if (on) {
      stopLoop();
      ask(function (k) { return k.pet.clearPose(); });
      ask(function (k) { return k.overlay.clearCursorProp(); });
      saveNow();
    } else if (!suspended) {
      startLoop();
      if (mode === 'learn') setCursorProp(true);
      focusInput();
    }
    return ask(function (k) { return k.stage.setClickThrough(on); });
  }

  function dwell(st) {
    if (!rect) return;
    var inside = st.cursorX >= rect.x + 16 && st.cursorX <= rect.x + 262 &&
      st.cursorY >= rect.y + 16 && st.cursorY <= rect.y + 70;
    if (!inside) { dwellSince = 0; document.getElementById('return-bar').style.transform = 'scaleX(0)'; return; }
    var now = performance.now();
    if (!dwellSince) dwellSince = now;
    var p = Math.min(1, (now - dwellSince) / 1000);
    document.getElementById('return-bar').style.transform = 'scaleX(' + p + ')';
    if (p >= 1) setBusy(false);
  }

  /* ---------- 帧循环与猫的动作 ---------- */
  var loopTimer = 0, lastTs = 0, phase = 0, mood = null, paw = null;

  function startLoop() {
    if (loopTimer) return;
    loopTimer = setInterval(tick, 120);
  }
  function stopLoop() {
    clearInterval(loopTimer);
    loopTimer = 0;
  }

  function tick() {
    if (suspended || busy) return;
    var now = performance.now();
    var dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
    lastTs = now;
    phase = (phase + dt * 6.0) % (Math.PI * 2);

    if (mood && now > mood.until) { mood = null; ask(function (k) { return k.pet.clearPose(); }); }
    if (paw && now > paw.until) paw = null;

    var pose = { weight: 1 };
    if (mood && mood.kind === 'coquetry') {
      pose.catchHappy = 1;
      pose.torsoRumpLift = 0.4;
      pose.rumpWiggleX = Math.sin(phase) * 0.3;
      pose.tailUpright = 1;
      pose.pawActive = true;
      pose.pawLX = -0.25; pose.pawLY = 0.6;
      pose.pawRX = 0.3; pose.pawRY = 0.7;
    } else if (mood && mood.kind === 'sulk') {
      pose.rootRoll = mood.roll;
      pose.headPitch = -0.3;
      pose.airplaneEars = 0.6;
    } else if (mood && mood.kind === 'purr') {
      pose.catchHappy = 0.9;
      pose.squash = 0.12;
    } else if (paw) {
      pose.pawActive = true;
      pose.pawLX = paw.left ? -0.2 : 0.05; pose.pawLY = paw.left ? 0.55 : 0.15;
      pose.pawRX = paw.left ? 0.05 : 0.2; pose.pawRY = paw.left ? 0.15 : 0.55;
    } else {
      pose.earPerk = 0.2;
    }
    ask(function (k) { return k.pet.setPose(pose); });

    if (!mood) {
      ask(function (k) { return k.stage.getScreenState(); }).then(function (st) {
        if (suspended || busy) return;
        if (!st) { lookAtCard(); return; }      // 拿不到屏幕状态：退回朝卡片看
        if (!rect) return;
        var cx = rect.x + W * 0.5;
        var cy = rect.y + 200;
        var nx = Math.max(-1, Math.min(1, (st.cursorX - cx) / 320));
        var ny = Math.max(-1, Math.min(1, -(st.cursorY - cy) / 260));
        ask(function (k) { return k.pet.setLookAt(nx, ny); });
      });
    }
  }

  // 朝卡片方向看：卡片贴在猫猫右边（side > 0）就看右，贴左边就看左
  function lookAtCard() {
    ask(function (k) { return k.pet.setLookAt(side > 0 ? 1 : -1, 0); });
  }

  // 规格 §7：出新词时看一眼卡片、耳朵竖一下（一次性，下一帧即被帧循环接管）
  function newWordCue() {
    if (suspended || busy) return;
    lookAtCard();
    ask(function (k) { return k.pet.setPose({ weight: 1, earPerk: 0.4 }); });
  }

  function setMood(kind, ms) { mood = { kind: kind, until: performance.now() + ms }; }

  function celebrate() {
    ask(function (k) { return k.pet.playMotion('celebrate'); });
    setMood('coquetry', 1200);
    ask(function (k) { return k.overlay.spawnVfx({ kind: 'heart', x: 0.5, y: 0.3, color: '#fb7185' }); });
  }
  var sulkSign = 1;
  function sulk() {
    ask(function (k) { return k.pet.playMotion('skid'); });
    sulkSign = -sulkSign;          // 规格：rootRoll 每次换边（±0.22）
    setMood('sulk', 600);
    mood.roll = 0.22 * sulkSign;
    ask(function (k) { return k.overlay.spawnVfx({ kind: 'question', x: 0.5, y: 0.28, color: '#fbbf24' }); });
  }
  function purr() {
    setMood('purr', 700);
    ask(function (k) { return k.overlay.spawnVfx({ kind: 'heart', x: 0.5, y: 0.32, color: '#fb7185' }); });
  }
  function pawTap(hand) {
    paw = { left: hand === 'L', until: performance.now() + 180 };
  }
  function spaVfx(kind) {
    return ask(function (k) { return k.overlay.spawnVfx({ kind: kind, x: 0.5, y: 0.25, color: '#f2b134' }); });
  }

  /* ---------- 光标道具 ---------- */
  var CROISSANT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<path d="M8 40c6-16 20-24 34-22 8 1 14 6 14 12 0 5-5 8-10 7-6-1-9 3-14 6-8 5-19 4-24-3z" fill="#f59e0b" stroke="#78350f" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M20 30c4 3 6 8 6 13M32 24c4 4 6 9 5 15" fill="none" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/></svg>';

  function setCursorProp(on) {
    if (!on) return ask(function (k) { return k.overlay.clearCursorProp(); });
    return ask(function (k) {
      return k.overlay.setCursorProp({
        style: 'custom',
        imageDataUrl: 'data:image/svg+xml;utf8,' + encodeURIComponent(CROISSANT),
        size: 1.0,
        physics: 'fixed',
        color: '#f59e0b'
      });
    });
  }

  /* ---------- 事件订阅与挂起恢复 ---------- */
  var suspended = true, privacy = false, resuming = false;

  function suspend() {
    cancelPendingNext();
    if (!suspended) {
      suspended = true;
      clearInterval(pollTimer); pollTimer = 0;
      stopLoop();
      mood = null; paw = null;
      if (busy) setBusy(false);
      saveNow();
      if (audio) audio.suspend().catch(function () {});
      ask(function (k) { return k.pet.clearPose(); });
      ask(function (k) { return k.overlay.clearCursorProp(); });
      ask(function (k) { return k.stage.release(); });
    }
    app.classList.toggle('is-private', privacy);
    showCard('paused');
  }

  function resume() {
    if (!suspended || privacy || resuming) return;
    resuming = true;
    ask(function (k) { return k.stage.acquire({ restoreOnRelease: true }); }).then(function () {
      return ask(function (k) { return k.stage.getScreenState(); });
    }).then(function (st) {
      resuming = false;
      if (privacy) { ask(function (k) { return k.stage.release(); }); return; }
      if (st) { place(st).then(function () { if (rect) rect.anchor = { x: st.winX, y: st.winY }; }); lastWin = null; }
      suspended = false;
      if (audio) audio.resume().catch(function () {});
      app.classList.remove('is-private');
      pollTimer = setInterval(poll, 250);
      startLoop();
      showCard(mode);
      if (mode === 'learn') {
        setCursorProp(true);
        if (revealedOk) nextWord();
        else newWordCue();
      }   // 补回光标道具和新词提示（含读档续学首词）
      focusInput();
    });
  }

  function subscribe() {
    ask(function (k) { return k.on('stageReleased', suspend); });
    ask(function (k) {
      return k.pet.on('privacyChanged', function (e) {
        privacy = Boolean(e && e.active);
        if (privacy || suspended) suspend();
      });
    });
    ask(function (k) {
      return k.pet.on('interact', function () {
        if (busy) { setBusy(false); return; }
        if (!suspended && !privacy) { speakCurrent(true); purr(); }
      });
    });
    ask(function (k) {
      return k.pet.on('keyPulse', function (e) {
        if (!suspended && !busy) pawTap(e && e.hand);
      });
    });
  }

  /* ---------- 发音：只用系统本地法语语音 ---------- */
  var frVoice = null;
  function pickVoice() {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v && v.localService === true && /^fr/i.test(v.lang || '')) return v;
    }
    return null;
  }
  function speak(text, manual) {
    if (!state.voice || !text) return;
    if (!window.speechSynthesis) {
      if (manual) toast(TEXT.noVoice);
      return;
    }
    try {
      if (!frVoice) frVoice = pickVoice();
      if (!frVoice) {
        if (manual) toast(TEXT.noVoice);
        return;
      }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.voice = frVoice;
      u.lang = 'fr-FR';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch (_) {
      if (manual) toast(TEXT.noVoice);
    }
  }
  function speakCurrent(manual) {
    var e = currentEntry();
    if (e) speak(e[0], manual);
  }

  /* ---------- 音效：WebAudio 本地合成 ---------- */
  var audio = null;
  function ensureAudio() {
    if (audio) return audio;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { audio = new Ctx(); } catch (_) { audio = null; }
    return audio;
  }
  function tone(freq, at, dur, type) {
    var ctx = audio;
    if (!ctx) return;
    var now = ctx.currentTime + at;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  function sfx(name) {
    var ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    if (name === 'right') { tone(659.25, 0, 0.16); tone(880, 0.09, 0.22); }
    else if (name === 'wrong') { tone(196, 0, 0.2, 'sine'); }
    else if (name === 'done') { tone(523.25, 0, 0.14); tone(659.25, 0.1, 0.14); tone(783.99, 0.2, 0.14); tone(1046.5, 0.3, 0.3); }
  }

  /* ---------- 重音键 ---------- */
  var ACCENTS = ['é', 'è', 'ê', 'à', 'â', 'ç', 'ù', 'û', 'î', 'ô', 'œ', 'ë', 'ï'];

  function insertChar(ch) {
    var el = $('learn-input');
    var start = el.selectionStart, end = el.selectionEnd;
    if (typeof start !== 'number' || typeof end !== 'number') { start = end = el.value.length; }
    el.value = el.value.slice(0, start) + ch + el.value.slice(end);
    el.setSelectionRange(start + ch.length, start + ch.length);
    focusInput();
  }

  function buildAccents() {
    var box = $('accents');
    ACCENTS.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-ch', ch);
      b.textContent = ch;
      box.appendChild(b);
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) insertChar(b.getAttribute('data-ch'));
    });
  }

  /* ---------- 事件绑定 ---------- */
  function onChip(rowId, attr, apply) {
    $(rowId).addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      apply(chip.getAttribute(attr));
      renderSetup();
    });
  }

  onChip('goal-row', 'data-goal', function (v) {
    if (v === 'custom') { customGoal = true; return; }
    customGoal = false;
    state.goal = Number(v);
  });
  onChip('level-row', 'data-level', function (v) { state.level = v; });
  onChip('cat-row', 'data-cat', function (v) { state.cat = v; });

  $('goal-input').addEventListener('change', function (e) { state.goal = clampGoal(e.target.value); });
  $('opt-voice').addEventListener('change', function (e) { state.voice = e.target.checked; });
  $('opt-strict').addEventListener('change', function (e) { state.strict = e.target.checked; });

  $('btn-start').addEventListener('click', function () {
    if (customGoal) state.goal = clampGoal($('goal-input').value);
    startGoal();
  });

  $('learn-input').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing) return;   // 输入法组字中的回车不算提交
    e.preventDefault();
    submitAnswer();
  });

  $('btn-hint').addEventListener('click', function () {
    if (waiting) return;
    applyHintLevel();
    focusInput();
  });
  $('btn-speak').addEventListener('click', function () { speakCurrent(true); focusInput(); });
  $('btn-busy').addEventListener('click', function () { setBusy(true); });
  $('btn-resume').addEventListener('click', function () { resume(); });
  $('btn-review').addEventListener('click', function () { startReview(); });
  $('btn-extra').addEventListener('click', function () { startGoal(); });
  $('btn-new-goal').addEventListener('click', function () {
    cancelPendingNext();
    setCursorProp(false);
    showCard('setup');
    renderSetup();
  });

  /* ---------- 启动 ---------- */
  buildAccents();
  frVoice = pickVoice();
  if (window.speechSynthesis && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = function () {
      frVoice = pickVoice();
      if (mode === 'learn' && frVoice) {
        $('learn-cue').textContent = TEXT.cue;
        $('learn-note').textContent = TEXT.note;
      }
    };
  }
  window.addEventListener('pagehide', function () { if (!suspended) saveNow(); });
  ask(function (k) { return k.ready(); }).then(function (init) {
    setLocale(init && init.locale);
    subscribe();
    return loadState();
  }).then(function () {
    renderStatic();
    renderSetup();
    showCard('setup');
    restoreCur();
    resume();
  });
})();
