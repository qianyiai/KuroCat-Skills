/* 喵译气泡 (KCS-MEOW-TRANSLATE) · MIT · 纯本地离线，零网络请求
 * 选词桥接：技能没有系统剪贴板/选区读取权限，只接收你亲手粘贴、拖入或键入到自己输入框的英文。
 */
(function () {
  'use strict';

  var W = 400, H = 470;
  var app = document.getElementById('app');
  var host = window.KuroSkill || null;
  var Eng = window.MeowEngine || null;

  function $(id) { return document.getElementById(id); }
  function fit() {
    var s = Math.min(1, innerWidth / W, innerHeight / H);
    app.style.transform = s < 1 ? 'scale(' + s + ')' : '';
  }
  window.addEventListener('resize', fit);

  function ask(fn) {
    if (!host) return Promise.resolve(null);
    try { return Promise.resolve(fn(host)).catch(function () { return null; }); } catch (_) { return Promise.resolve(null); }
  }

  /* ---------- 文案：zh / en / ja，按宿主 locale 选择，缺省英文 ---------- */
  var LANGS = {
    zh: {
      title: '喵译',
      dictLoading: '离线词典 · 加载中',
      dictReady: '离线词典 {n} 万条',
      phraseTag: '短语',
      dictFail: '离线词典加载失败',
      placeholder: '选中英文 Ctrl+C，在这里 Ctrl+V 或直接输入',
      go: '译',
      hint: '也可以把选中的英文直接拖进卡片',
      steps: [
        '在任意软件里选中英文，按 Ctrl+C',
        '点这里按 Ctrl+V，或把选中的英文拖进卡片',
        '也可以直接输入英文单词或短句，回车翻译'
      ],
      pasteBtn: '📋 粘贴并翻译',
      clearInput: '清空',
      needText: '先选中或输入英文喵~',
      noEnglish: '没有检测到英文单词',
      loading: '离线词典还在加载，稍等一下喵',
      pasteHint: '点一下输入框，再按 Ctrl+V 粘贴英文',
      copied: '已复制译文',
      copyFail: '复制失败，请手动选择文字复制',
      notFound: '离线词典未收录这个词',
      notFoundTip: '试试原形、更短的词，或拆成单个单词查询',
      suggest: '你是不是想查：',
      speak: '朗读',
      copy: '复制译文',
      starAdd: '收藏',
      starDel: '取消收藏',
      noVoice: '未检测到本地英语语音，可在系统语音设置里安装',
      sentenceTitle: '逐词直译',
      literal: '直译：',
      lemmaPrefix: '原形',
      phraseHits: '短语：',
      tabHistory: '最近',
      tabStars: '收藏',
      clearList: '清空',
      listEmptyHistory: '译过的词会留在这里',
      listEmptyStars: '点词条旁的 ☆ 收藏常查的词',
      busy: '先忙',
      paused: '卡片已收起，小猫回到原位。',
      pausedPrivacy: '已进入隐私保护，卡片暂时收起。',
      resume: '继续翻译',
      note: '纯本地离线词典 · 零网络 · 不读取按键内容',
      sleepHint: '把鼠标停在这里，或摸摸小猫唤醒',
      dropText: '松手翻译这段英文',
      starAdded: '已收藏',
      starRemoved: '已取消收藏',
      cleared: '已清空'
    },
    en: {
      title: 'Meow Translate',
      dictLoading: 'Offline dictionary · loading',
      dictReady: '{k}k entries',
      phraseTag: 'phrase',
      dictFail: 'Dictionary failed to load',
      placeholder: 'Select English, Ctrl+C, then Ctrl+V here or type',
      go: 'Go',
      hint: 'You can also drag selected English onto this card',
      steps: [
        'Select English in any app and press Ctrl+C',
        'Click the box above and press Ctrl+V here, or drag the text in',
        'Or type an English word or short sentence and press Enter'
      ],
      pasteBtn: '📋 Paste & translate',
      clearInput: 'Clear',
      needText: 'Select or type some English first',
      noEnglish: 'No English words found',
      loading: 'The offline dictionary is still loading',
      pasteHint: 'Click the input box, then press Ctrl+V to paste English',
      copied: 'Translation copied',
      copyFail: 'Copy failed — select the text and copy manually',
      notFound: 'Not found in the offline dictionary',
      notFoundTip: 'Try the base form, a shorter word, or look up single words',
      suggest: 'Did you mean:',
      speak: 'Speak',
      copy: 'Copy translation',
      starAdd: 'Save',
      starDel: 'Unsave',
      noVoice: 'No local English voice found — install one in system speech settings',
      sentenceTitle: 'Word-by-word',
      literal: 'Literal: ',
      lemmaPrefix: 'base',
      phraseHits: 'Phrases: ',
      tabHistory: 'Recent',
      tabStars: 'Saved',
      clearList: 'Clear',
      listEmptyHistory: 'Looked-up words show up here',
      listEmptyStars: 'Tap ☆ beside an entry to save it here',
      busy: 'Step away',
      paused: 'The card is tucked away and your cat is back in place.',
      pausedPrivacy: 'Privacy mode is on — the card is hidden for now.',
      resume: 'Resume translating',
      note: 'Offline dictionary · zero network · no keystrokes read',
      sleepHint: 'Rest the pointer here, or pet the cat to wake',
      dropText: 'Drop to translate',
      starAdded: 'Saved',
      starRemoved: 'Removed',
      cleared: 'Cleared'
    }
  };
  LANGS.ja = {
    title: 'にゃんこ翻訳',
    dictLoading: '辞書 · 読み込み中',
    dictReady: '辞書 {n}万',
    phraseTag: '熟語',
    dictFail: '辞書の読み込みに失敗しました',
    placeholder: '英語を選んで Ctrl+C、ここで Ctrl+V または入力',
    go: '訳',
    hint: '選んだ英文をそのままカードへドラッグしても OK',
    steps: [
      'アプリで英語を選び Ctrl+C を押します',
      '上の入力欄をクリックして Ctrl+V、またはカードへドラッグ',
      '英単語や短い文を入力して Enter でも翻訳できます'
    ],
    pasteBtn: '📋 貼り付けて翻訳',
    clearInput: 'クリア',
    needText: '先に英語を選ぶか入力してください',
    noEnglish: '英語の単語が見つかりません',
    loading: '辞書をまだ読み込んでいます',
    pasteHint: '入力欄をクリックしてから Ctrl+V で貼り付け',
    copied: '訳文をコピーしました',
    copyFail: 'コピーできませんでした。手動で選択してコピーしてください',
    notFound: '辞書にこの語は見つかりません',
    notFoundTip: '原形や短い語、単語ごとに分けて検索してみてください',
    suggest: 'もしかして：',
    speak: '読み上げ',
    copy: '訳文をコピー',
    starAdd: 'お気に入り',
    starDel: 'お気に入り解除',
    noVoice: 'ローカルの英語音声が見つかりません。システムの音声設定で追加してください',
    sentenceTitle: '語ごとの直訳',
    literal: '直訳：',
    lemmaPrefix: '原形',
    phraseHits: '熟語：',
    tabHistory: '最近',
    tabStars: 'お気に入り',
    clearList: '消去',
    listEmptyHistory: '調べた語がここに残ります',
    listEmptyStars: '語の横の ☆ でお気に入り登録',
    busy: '離席中',
    paused: 'カードをたたみ、ねこは元の位置に戻りました。',
    pausedPrivacy: 'プライバシー保護中のためカードをたたみました。',
    resume: '翻訳を再開',
    note: '完全ローカル辞書 · 通信ゼロ · キー入力は読みません',
    sleepHint: 'ここにカーソルを置くか、ねこをなでて起動',
    dropText: '離すと翻訳します',
    starAdded: 'お気に入りに追加',
    starRemoved: 'お気に入りから削除',
    cleared: '消去しました'
  };
  var TEXT = LANGS.en;
  function setLocale(locale) {
    var lang = String(locale || '').slice(0, 2).toLowerCase();
    TEXT = LANGS[lang] || LANGS.en;
    app.classList.toggle('is-en', lang !== 'zh');
    app.classList.toggle('is-ja', lang === 'ja');
  }

  /* ---------- 词典 ---------- */
  var dictReady = false, dictFailed = false, dictInfo = null;

  function renderDictTag() {
    var el = $('dict-tag');
    if (!el) return;
    if (dictReady && dictInfo) {
      var total = dictInfo.words + dictInfo.phrases;
      var n = (total / 10000).toFixed(1);
      var k = String(Math.round(total / 1000));
      el.textContent = TEXT.dictReady.replace('{n}', n).replace('{k}', k);
    } else if (dictFailed) {
      el.textContent = TEXT.dictFail;
    } else {
      el.textContent = TEXT.dictLoading;
    }
  }

  function loadDictionary() {
    if (!Eng || !window.MEOW_TRANSLATE_DICT) {
      dictFailed = true; renderDictTag();
      return Promise.resolve(null);
    }
    return Eng.load(window.MEOW_TRANSLATE_DICT).then(function (info) {
      dictReady = true; dictFailed = false; dictInfo = info;
      renderDictTag();
      return info;
    }).catch(function () {
      dictFailed = true; renderDictTag();
      return null;
    });
  }

  /* ---------- 本机存储 ---------- */
  var STORE_KEY = 'meow-translate-v1';
  var state = { history: [], stars: [] };
  var saveTimer = 0;

  function safeItem(x) {
    if (!x || typeof x !== 'object') return null;
    var w = typeof x.w === 'string' ? x.w.trim().slice(0, 300) : '';
    if (!w) return null;
    return { w: w, t: typeof x.t === 'string' ? x.t.slice(0, 120) : '', ts: Number(x.ts) || 0 };
  }
  function normalizeState(raw) {
    var out = { history: [], stars: [] };
    if (!raw || typeof raw !== 'object') return out;
    if (Array.isArray(raw.history)) out.history = raw.history.map(safeItem).filter(Boolean).slice(0, 40);
    if (Array.isArray(raw.stars)) out.stars = raw.stars.map(safeItem).filter(Boolean).slice(0, 120);
    return out;
  }
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    var data = {
      history: state.history.slice(0, 40),
      stars: state.stars.slice(0, 120)
    };
    ask(function (k) { return k.storage.set(STORE_KEY, data); });
  }
  function saveSoon() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = 0; saveNow(); }, 350);
  }
  function loadState() {
    return ask(function (k) { return k.storage.get(STORE_KEY); }).then(function (raw) {
      state = normalizeState(raw);
      renderList();
      updateStarButton();
    });
  }
  function isStarred(w) {
    var k = String(w || '').toLowerCase();
    for (var i = 0; i < state.stars.length; i++) {
      if (String(state.stars[i].w).toLowerCase() === k) return true;
    }
    return false;
  }

  /* ---------- 视图 ---------- */
  var tab = 'history';
  var lastResult = null;
  var toastTimer = 0;

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastTimer = 0; el.hidden = true; }, 2300);
  }
  function announce(msg) {
    var el = $('live');
    if (el) el.textContent = msg || '';
  }

  function renderStatic() {
    $('brand-title').textContent = TEXT.title;
    $('q').placeholder = TEXT.placeholder;
    $('btn-go').textContent = TEXT.go;
    $('hint-line').textContent = TEXT.hint;
    $('btn-paste').textContent = TEXT.pasteBtn;
    $('btn-clear-input').textContent = TEXT.clearInput;
    $('btn-speak').textContent = '🔊';
    $('btn-speak').title = TEXT.speak;
    $('btn-copy').textContent = '⧉';
    $('btn-copy').title = TEXT.copy;
    $('btn-star').title = TEXT.starAdd;
    $('btn-busy').textContent = TEXT.busy;
    $('btn-clear-list').textContent = TEXT.clearList;
    $('note-line').textContent = TEXT.note;
    $('return-text').textContent = TEXT.sleepHint;
    $('drop-text').textContent = TEXT.dropText;
    $('paused-text').textContent = TEXT.paused;
    $('btn-resume').textContent = TEXT.resume;

    var steps = $('steps-list');
    steps.textContent = '';
    for (var i = 0; i < TEXT.steps.length; i++) {
      var li = document.createElement('li');
      var num = document.createElement('span');
      num.className = 'step-num';
      num.textContent = String(i + 1);
      var txt = document.createElement('span');
      txt.textContent = TEXT.steps[i];
      li.appendChild(num);
      li.appendChild(txt);
      steps.appendChild(li);
    }
    renderDictTag();
    renderList();
    updateStarButton();
    if (!suspended && lastResult) renderResult(lastResult);
  }

  function renderList() {
    var list = $('view-list');
    if (!list) return;
    list.textContent = '';
    $('tab-history').textContent = TEXT.tabHistory + (state.history.length ? ' ' + state.history.length : '');
    $('tab-stars').textContent = TEXT.tabStars + (state.stars.length ? ' ' + state.stars.length : '');
    $('tab-history').classList.toggle('on', tab === 'history');
    $('tab-stars').classList.toggle('on', tab === 'stars');
    var items = tab === 'stars' ? state.stars : state.history;
    if (!items.length) {
      $('btn-clear-list').hidden = true;
      var e = document.createElement('div');
      e.className = 'list-empty';
      e.textContent = tab === 'stars' ? TEXT.listEmptyStars : TEXT.listEmptyHistory;
      list.appendChild(e);
      return;
    }
    $('btn-clear-list').hidden = false;
    items.slice(0, 40).forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'list-item';
      var w = document.createElement('span');
      w.className = 'li-word';
      w.textContent = item.w;
      var g = document.createElement('span');
      g.className = 'li-gloss';
      g.textContent = item.t || '';
      var star = document.createElement('button');
      star.type = 'button';
      var on = isStarred(item.w);
      star.className = 'li-star' + (on ? '' : ' off');
      star.textContent = on ? '★' : '☆';
      star.title = on ? TEXT.starDel : TEXT.starAdd;
      star.addEventListener('click', function (ev) {
        ev.stopPropagation();
        toggleStarFor(item.w, item.t);
      });
      row.addEventListener('click', function () {
        if (suspended || privacy) return;
        $('q').value = item.w;
        doTranslate(item.w, {});
      });
      row.appendChild(w);
      row.appendChild(g);
      row.appendChild(star);
      list.appendChild(row);
    });
  }

  function showEmpty() {
    $('view-empty').hidden = false;
    $('view-result').hidden = true;
  }
  function showResult() {
    $('view-empty').hidden = true;
    $('view-result').hidden = false;
  }

  function updateStarButton() {
    var btn = $('btn-star');
    if (!btn) return;
    if (!lastResult || lastResult.kind === 'unknown' || lastResult.kind === 'empty') {
      btn.style.visibility = 'hidden';
      return;
    }
    btn.style.visibility = '';
    var on = isStarred(lastResult.input);
    btn.textContent = on ? '★' : '☆';
    btn.classList.toggle('on', on);
    btn.title = on ? TEXT.starDel : TEXT.starAdd;
  }

  function renderResult(res) {
    var view = $('view-result');
    var wordEl = $('res-word');
    var metaEl = $('res-meta');
    var transEl = $('res-trans');
    var chipsEl = $('res-chips');
    var noteEl = $('res-note');

    view.classList.toggle('is-sentence', res.kind === 'sentence');
    wordEl.textContent = res.kind === 'sentence' ? TEXT.sentenceTitle
      : (res.kind === 'unknown' ? res.word : (res.lemma ? res.input : res.word));

    metaEl.textContent = '';
    metaEl.hidden = true;
    if (res.kind === 'word' || res.kind === 'phrase') {
      if (res.ph) {
        var ph = document.createElement('span');
        ph.className = 'phon';
        ph.textContent = '/' + res.ph + '/';
        metaEl.appendChild(ph);
      }
      if (res.lemma) {
        var lb = document.createElement('span');
        lb.className = 'badge warm';
        lb.textContent = TEXT.lemmaPrefix + ' · ' + res.word;
        metaEl.appendChild(lb);
      }
      if (res.kind === 'phrase') {
        var pb = document.createElement('span');
        pb.className = 'badge';
        pb.textContent = TEXT.phraseTag;
        metaEl.appendChild(pb);
      }
      metaEl.hidden = !metaEl.firstChild;
    }

    transEl.textContent = '';
    chipsEl.textContent = '';
    chipsEl.hidden = true;
    noteEl.hidden = true;
    noteEl.textContent = '';

    if (res.kind === 'word' || res.kind === 'phrase') {
      res.lines.forEach(function (line) {
        var d = document.createElement('div');
        var m = line.match(/^((?:[a-z]+\.)(?:\s*&\s*[a-z]+\.)*)\s*(.*)$/i);
        if (m && m[2]) {
          d.className = 'tr-line';
          var p = document.createElement('span');
          p.className = 'pos';
          p.textContent = m[1].replace(/\s+/g, ' ');
          var t = document.createElement('span');
          t.className = 'tr-text';
          t.textContent = m[2];
          d.appendChild(p);
          d.appendChild(t);
        } else {
          d.className = 'tr-line gloss-main';
          d.textContent = line;
        }
        transEl.appendChild(d);
      });
    } else if (res.kind === 'sentence') {
      var g = document.createElement('div');
      g.className = 'gloss-main';
      g.textContent = TEXT.literal + res.summary;
      transEl.appendChild(g);
      chipsEl.hidden = !res.tokens.length;
      res.tokens.forEach(function (tok) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (tok.phrase ? ' phrase' : '') + (tok.found ? '' : ' miss');
        btn.disabled = !tok.found;
        var b = document.createElement('b');
        b.textContent = tok.t;
        var i = document.createElement('i');
        i.textContent = tok.found ? tok.gloss : '?';
        btn.appendChild(b);
        btn.appendChild(i);
        if (tok.found) {
          btn.addEventListener('click', function () {
            $('q').value = tok.t;
            doTranslate(tok.t, {});
          });
        }
        chipsEl.appendChild(btn);
      });
      var phrases = res.tokens.filter(function (t) { return t.phrase && t.full; });
      if (phrases.length) {
        noteEl.hidden = false;
        noteEl.textContent = TEXT.phraseHits + phrases.map(function (t) { return t.t + ' = ' + t.full; }).join('；');
      }
    } else {
      var msg = document.createElement('div');
      msg.className = 'gloss-main';
      msg.textContent = TEXT.notFound;
      transEl.appendChild(msg);
      noteEl.hidden = false;
      noteEl.textContent = TEXT.notFoundTip;
      if (res.suggestions && res.suggestions.length) {
        chipsEl.hidden = false;
        res.suggestions.forEach(function (sw) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'chip';
          var sbw = document.createElement('b');
          sbw.textContent = sw;
          sb.appendChild(sbw);
          sb.addEventListener('click', function () {
            $('q').value = sw;
            doTranslate(sw, {});
          });
          chipsEl.appendChild(sb);
        });
      }
    }

    $('btn-speak').disabled = !(res.kind === 'word' || res.kind === 'phrase');
    $('btn-copy').disabled = res.kind === 'unknown';
    updateStarButton();
  }

  /* ---------- 翻译主流程 ---------- */
  function doTranslate(raw, opts) {
    opts = opts || {};
    if (suspended || privacy) return;
    if (!Eng) { toast(TEXT.loading); return; }
    var text = Eng.normalizeInput(raw);
    if (!text) { toast(TEXT.needText); return; }
    if (!/[A-Za-z]/.test(text)) { toast(TEXT.noEnglish); return; }
    if (!dictReady) {
      toast(dictFailed ? TEXT.dictFail : TEXT.loading);
      return;
    }
    var res;
    try { res = Eng.translate(text); } catch (_) { return; }
    if (!res || res.kind === 'empty') { toast(TEXT.needText); return; }

    lastResult = res;
    $('q').value = res.input;
    showResult();
    renderResult(res);
    if (res.kind !== 'unknown') pushHistory(res);
    tab = 'history';
    renderList();
    bubbleShow(res);
    reactForResult(res);
    announce(res.kind === 'sentence' ? (TEXT.literal + res.summary) : (res.word + ' ' + res.gloss));
    resetIdle();
  }

  function historyItem(res) {
    var shown = res.kind === 'sentence' ? res.summary : res.gloss;
    return { w: res.input.slice(0, 300), t: String(shown || '').slice(0, 110), ts: Date.now() };
  }
  function pushHistory(res) {
    var it = historyItem(res);
    var key = it.w.toLowerCase();
    state.history = state.history.filter(function (x) { return String(x.w).toLowerCase() !== key; });
    state.history.unshift(it);
    if (state.history.length > 40) state.history.length = 40;
    saveSoon();
  }
  function toggleStar(res) {
    if (!res || res.kind === 'unknown' || res.kind === 'empty') return;
    var k = String(res.input || '').toLowerCase();
    if (!k) return;
    if (isStarred(res.input)) {
      state.stars = state.stars.filter(function (x) { return String(x.w).toLowerCase() !== k; });
      toast(TEXT.starRemoved);
    } else {
      var shown = res.kind === 'sentence' ? res.summary : res.gloss;
      state.stars.unshift({ w: res.input.slice(0, 300), t: String(shown || '').slice(0, 110), ts: Date.now() });
      if (state.stars.length > 120) state.stars.length = 120;
      toast(TEXT.starAdded);
    }
    saveSoon();
    updateStarButton();
    renderList();
  }
  function toggleStarFor(w, t) {
    toggleStar({ input: w, kind: 'word', gloss: t || '', summary: t || '' });
  }

  function speakCurrent() {
    if (!lastResult) return;
    var text = lastResult.kind === 'sentence' ? lastResult.input : (lastResult.lemma ? lastResult.input : lastResult.word);
    speak(text);
  }
  function copyCurrent() {
    if (!lastResult) return;
    var res = lastResult;
    var text = '';
    if (res.kind === 'word' || res.kind === 'phrase') {
      text = (res.lemma ? res.input + ' → ' + res.word : res.word);
      if (res.ph) text += ' /' + res.ph + '/';
      if (res.lines.length) text += '\n' + res.lines.join('\n');
    } else if (res.kind === 'sentence') {
      text = res.input + '\n' + TEXT.literal + res.summary;
      var phrases = res.tokens.filter(function (t) { return t.phrase && t.full; });
      if (phrases.length) text += '\n' + TEXT.phraseHits + phrases.map(function (t) { return t.t + ' = ' + t.full; }).join('；');
    }
    if (text) copyText(text);
  }

  function bubbleShow(res) {
    if (suspended || privacy) return;
    var icon = '📖', title = '', sub = '', accent = 'amber';
    var clip = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
    if (res.kind === 'word' || res.kind === 'phrase') {
      title = clip(res.lemma ? res.input + ' → ' + res.word : res.word, 42);
      sub = clip(res.gloss || (res.lines[0] || ''), 96);
    } else if (res.kind === 'sentence') {
      icon = '📝';
      title = clip(res.input, 44);
      sub = clip(TEXT.literal + res.summary, 96);
    } else {
      icon = '🐾';
      accent = 'violet';
      title = clip(res.input, 42);
      sub = TEXT.notFound;
    }
    ask(function (k) {
      return k.bubble.show({ icon: icon, title: title, sub: sub, accent: accent, ttlMs: 6000 });
    });
  }

  /* ---------- 朗读 / 复制 ---------- */
  var voices = [];
  function loadVoices() {
    try { voices = window.speechSynthesis ? (window.speechSynthesis.getVoices() || []) : []; } catch (_) { voices = []; }
  }
  function pickEnVoice() {
    loadVoices();
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v && v.localService === true && /^en/i.test(v.lang || '')) return v;
    }
    return null;
  }
  function speak(text) {
    text = String(text || '').trim();
    if (!text) return;
    if (!window.speechSynthesis) { toast(TEXT.noVoice); return; }
    var v = pickEnVoice();
    if (!v) { toast(TEXT.noVoice); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.voice = v;
      u.lang = v.lang || 'en-US';
      u.rate = 0.95;
      u.pitch = 1;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (_) { toast(TEXT.noVoice); }
  }
  function copyText(text) {
    text = String(text || '');
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(TEXT.copied);
      }, function () {
        legacyCopy(text);
      });
    } else {
      legacyCopy(text);
    }
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    var ok = false;
    try { ta.select(); ok = document.execCommand('copy'); } catch (_) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? TEXT.copied : TEXT.copyFail);
    focusInput(false);
  }

  /* ---------- 剪贴板桥接（只在你点按钮 / 摸猫时尝试一次，绝不轮询） ---------- */
  function readClipboardText() {
    return new Promise(function (resolve, reject) {
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
          reject(new Error('NO_CLIPBOARD'));
          return;
        }
        resolve(navigator.clipboard.readText());
      } catch (err) { reject(err); }
    });
  }
  function tryClipboardAndTranslate() {
    if (suspended || privacy) return;
    readClipboardText().then(function (text) {
      var t = String(text || '').trim();
      if (t && /[A-Za-z]/.test(t)) {
        $('q').value = t.slice(0, 600);
        doTranslate(t, {});
      } else {
        focusInput(true);
        toast(TEXT.pasteHint);
      }
    }).catch(function () {
      focusInput(true);
      toast(TEXT.pasteHint);
    });
  }
  function focusInput(selectAll) {
    var q = $('q');
    try { window.focus(); } catch (_) {}
    try {
      q.focus({ preventScroll: true });
      if (selectAll) q.select();
    } catch (_) {
      try { q.focus(); } catch (__) {}
    }
  }

  /* ---------- 舞台定位与跟随 ---------- */
  var GAP = 8;
  var rect = null, lastWin = null, side = 1, pollTimer = 0, polling = false, lastScreen = null;
  var suspended = true, privacy = false, resuming = false;
  var busy = false, idleTimer = 0, dwellSince = 0;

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
    x = clampX(x);
    y = clampY(y);
    if (catOverlap(cardBox(x, y), st) > 0) {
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

  function insideCard(st) {
    if (!rect) return false;
    return st.cursorX >= rect.x + 8 && st.cursorX <= rect.x + W - 8 &&
      st.cursorY >= rect.y + 8 && st.cursorY <= rect.y + H - 8;
  }
  function setReturnBar(p) {
    var bar = $('return-bar');
    if (bar) bar.style.transform = 'scaleX(' + p + ')';
  }
  function dwell(st) {
    if (!rect) return;
    var inside = st.cursorX >= rect.x + 16 && st.cursorX <= rect.x + 280 &&
      st.cursorY >= rect.y + 16 && st.cursorY <= rect.y + 78;
    if (!inside) { dwellSince = 0; setReturnBar(0); return; }
    var now = performance.now();
    if (!dwellSince) dwellSince = now;
    var p = Math.min(1, (now - dwellSince) / 650);
    setReturnBar(p);
    if (p >= 1) setBusy(false);
  }
  function poll() {
    if (polling || suspended) return;
    polling = true;
    ask(function (k) { return k.stage.getScreenState(); }).then(function (st) {
      polling = false;
      if (!st || suspended) return;
      lastScreen = st;
      if (!rect) return;
      if (lastWin && (Math.abs(st.winX - lastWin.x) > 4 || Math.abs(st.winY - lastWin.y) > 4)) {
        place(st);
      }
      lastWin = { x: st.winX, y: st.winY };
      if (busy) dwell(st);
      else if (insideCard(st)) resetIdle();
    });
  }

  function resetIdle() {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (busy || suspended || privacy) return;
    idleTimer = setTimeout(function () {
      idleTimer = 0;
      if (busy || suspended || privacy) return;
      if (lastScreen && insideCard(lastScreen)) { resetIdle(); return; }
      setBusy(true);
    }, 18000);
  }

  function setBusy(on) {
    if (suspended || busy === on) return Promise.resolve(null);
    busy = on;
    dwellSince = 0;
    setReturnBar(0);
    app.classList.toggle('is-sleep', on);
    $('return-hint').hidden = !on;
    if (on) {
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      stopLoop();
      saveNow();
      ask(function (k) { return k.pet.clearPose(); });
      setCursorProp(false);
      return ask(function (k) { return k.stage.setClickThrough(true); });
    }
    lastTs = 0;
    startLoop();
    setCursorProp(true);
    resetIdle();
    ask(function (k) { return k.stage.setClickThrough(false); });
    return Promise.resolve(true);
  }

  /* ---------- 猫猫姿态 / 光标挂件 / 特效 ---------- */
  var CURSOR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<circle cx="27" cy="27" r="14" fill="#fbf4e8" stroke="#2c718c" stroke-width="4"/>' +
    '<path d="M37 37 53 53" fill="none" stroke="#2c718c" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="22" cy="24" r="2.2" fill="#2c718c"/><circle cx="31" cy="24" r="2.2" fill="#2c718c"/>' +
    '<path d="M23 31q4 3 8 0" fill="none" stroke="#2c718c" stroke-width="2.4" stroke-linecap="round"/></svg>';

  function setCursorProp(on) {
    if (!on) return ask(function (k) { return k.overlay.clearCursorProp(); });
    return ask(function (k) {
      return k.overlay.setCursorProp({
        style: 'custom',
        imageDataUrl: 'data:image/svg+xml;utf8,' + encodeURIComponent(CURSOR_SVG),
        size: 0.95,
        physics: 'fixed',
        color: '#2c718c'
      });
    });
  }

  var loopTimer = 0, lastTs = 0, phase = 0, mood = null, paw = null;

  function startLoop() { if (!loopTimer) loopTimer = setInterval(tick, 120); }
  function stopLoop() { if (loopTimer) { clearInterval(loopTimer); loopTimer = 0; } }
  function setMood(kind, ms) { mood = { kind: kind, until: performance.now() + ms }; }

  function tick() {
    if (suspended || busy) return;
    var now = performance.now();
    var dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
    lastTs = now;
    phase = (phase + dt * 5.0) % (Math.PI * 2);

    if (mood && now > mood.until) { mood = null; ask(function (k) { return k.pet.clearPose(); }); }
    if (paw && now > paw.until) paw = null;

    var pose = { weight: 1 };
    if (mood && mood.kind === 'happy') {
      pose.catchHappy = 0.9;
      pose.earPerk = 0.45;
      pose.squash = 0.08 + Math.sin(phase) * 0.035;
      pose.tailUpright = 0.85;
      pose.rootOffsetY = 0.05;
    } else if (mood && mood.kind === 'purr') {
      pose.catchHappy = 0.95;
      pose.squash = 0.12 + Math.sin(phase) * 0.03;
      pose.tailUpright = 0.9;
      pose.rumpWiggleX = Math.sin(phase) * 0.15;
    } else if (mood && mood.kind === 'hmm') {
      pose.headPitch = -0.28;
      pose.airplaneEars = 0.55;
      pose.earPerk = 0.05;
      pose.rootRoll = 0.09;
    } else if (paw) {
      pose.pawActive = true;
      pose.earPerk = 0.34;
      pose.pawLX = paw.left ? -0.22 : 0.05; pose.pawLY = paw.left ? 0.55 : 0.14;
      pose.pawRX = paw.left ? 0.06 : 0.22; pose.pawRY = paw.left ? 0.14 : 0.55;
    } else {
      pose.earPerk = 0.18;
    }
    ask(function (k) { return k.pet.setPose(pose); });

    if (!mood) {
      var nx = side > 0 ? 0.55 : -0.55;
      var ny = 0.15;
      if (lastScreen && rect) {
        var cx = rect.x + W * 0.5;
        var cy = rect.y + 150;
        nx = Math.max(-1, Math.min(1, (lastScreen.cursorX - cx) / 360));
        ny = Math.max(-1, Math.min(1, -(lastScreen.cursorY - cy) / 300));
      }
      ask(function (k) { return k.pet.setLookAt(nx, ny); });
    }
  }

  function reactForResult(res) {
    if (suspended || busy) return;
    if (res.kind === 'unknown') {
      setMood('hmm', 1000);
      ask(function (k) { return k.pet.playMotion('skid', { facing: -side, progress: 0.4 }); });
      ask(function (k) { return k.overlay.spawnVfx({ kind: 'question', x: 0.5, y: 0.26, color: '#e8a13a' }); });
    } else {
      setMood('happy', 1500);
      ask(function (k) { return k.pet.playMotion('watch', { facing: side, progress: 0.45, intensity: 0.85 }); });
      ask(function (k) { return k.overlay.spawnVfx({ kind: 'spark', x: 0.5, y: 0.24, color: '#5fb3cf' }); });
    }
  }
  function reactPurr() {
    if (suspended || busy) return;
    setMood('purr', 900);
    ask(function (k) { return k.overlay.spawnVfx({ kind: 'heart', x: 0.5, y: 0.3, color: '#ef8b74' }); });
  }

  /* ---------- 收起 / 恢复 ---------- */
  function showMain() {
    $('card-main').hidden = false;
    $('card-paused').hidden = true;
    $('return-hint').hidden = !busy;
  }
  function showPaused() {
    $('card-main').hidden = true;
    $('card-paused').hidden = false;
    $('return-hint').hidden = true;
    $('drop-mask').hidden = true;
    $('paused-text').textContent = privacy ? TEXT.pausedPrivacy : TEXT.paused;
    $('btn-resume').textContent = TEXT.resume;
    try { $('btn-resume').focus({ preventScroll: true }); } catch (_) {}
  }
  function clearSensitiveView() {
    $('q').value = '';
    lastResult = null;
    showEmpty();
    ask(function (k) { return k.bubble.dismiss(); });
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
  }
  function suspend() {
    if (!suspended) {
      suspended = true;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      stopLoop();
      mood = null; paw = null; lastTs = 0; dwellSince = 0;
      if (busy) {
        busy = false;
        app.classList.remove('is-sleep');
        $('return-hint').hidden = true;
      }
      saveNow();
      ask(function (k) { return k.pet.clearPose(); });
      setCursorProp(false);
      ask(function (k) { return k.stage.release(); });
    }
    app.classList.toggle('is-private', privacy);
    showPaused();
  }
  function resume() {
    if (!suspended || privacy || resuming) return;
    resuming = true;
    ask(function (k) { return k.stage.acquire({ restoreOnRelease: true }); }).then(function () {
      return ask(function (k) { return k.stage.getScreenState(); });
    }).then(function (st) {
      resuming = false;
      if (privacy) { ask(function (k) { return k.stage.release(); }); return; }
      if (st) {
        side = 1;
        place(st);
        lastWin = { x: st.winX, y: st.winY };
        lastScreen = st;
      }
      suspended = false;
      app.classList.remove('is-private');
      if (!pollTimer) pollTimer = setInterval(poll, 250);
      startLoop();
      showMain();
      ask(function (k) { return k.stage.setClickThrough(false); });
      setCursorProp(true);
      resetIdle();
      focusInput(false);
    });
  }

  /* ---------- 事件订阅 ---------- */
  function wakeByPet() {
    if (suspended || privacy) return;
    reactPurr();
    tryClipboardAndTranslate();
  }
  function subscribe() {
    ask(function (k) {
      return k.on('stageReleased', function () { suspend(); });
    });
    ask(function (k) {
      return k.pet.on('privacyChanged', function (e) {
        var active = Boolean(e && e.active);
        privacy = active;
        if (privacy) clearSensitiveView();
        if (privacy || suspended) suspend();
      });
    });
    ask(function (k) {
      return k.pet.on('interact', function () {
        if (suspended || privacy) return;
        if (busy) {
          setBusy(false).then(function () { wakeByPet(); });
        } else {
          wakeByPet();
        }
      });
    });
    ask(function (k) {
      return k.pet.on('keyPulse', function (e) {
        if (suspended || busy || privacy || mood) return;
        paw = { left: Boolean(e && e.hand === 'L'), until: performance.now() + 180 };
      });
    });
  }

  /* ---------- UI 绑定 ---------- */
  function bindUI() {
    var q = $('q');
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        doTranslate(q.value, {});
      } else if (e.key === 'Escape') {
        e.preventDefault();
        q.blur();
      }
    });
    q.addEventListener('paste', function () {
      setTimeout(function () {
        if (q.value && q.value.trim()) doTranslate(q.value, {});
      }, 0);
    });
    q.addEventListener('input', function () {
      resetIdle();
      if (!q.value.trim()) {
        lastResult = null;
        showEmpty();
      }
    });
    q.addEventListener('focus', function () {
      if (q.value) setTimeout(function () { if (document.activeElement === q) q.select(); }, 0);
    });
    q.addEventListener('keydown', function () { resetIdle(); });

    $('btn-go').addEventListener('click', function () {
      if (suspended || privacy) return;
      doTranslate(q.value, {});
    });
    $('btn-paste').addEventListener('click', function () {
      if (suspended || privacy) return;
      tryClipboardAndTranslate();
    });
    $('btn-clear-input').addEventListener('click', function () {
      if (suspended || privacy) return;
      q.value = '';
      lastResult = null;
      showEmpty();
      focusInput(false);
      resetIdle();
    });
    $('btn-speak').addEventListener('click', function () { speakCurrent(); });
    $('btn-copy').addEventListener('click', function () { copyCurrent(); });
    $('btn-star').addEventListener('click', function () { toggleStar(lastResult); });
    $('btn-busy').addEventListener('click', function () { setBusy(true); });
    $('btn-resume').addEventListener('click', function () { resume(); });
    $('btn-clear-list').addEventListener('click', function () {
      if (tab === 'history') state.history = [];
      else state.stars = [];
      saveNow();
      renderList();
      updateStarButton();
      toast(TEXT.cleared);
    });
    ['tab-history', 'tab-stars'].forEach(function (id) {
      $(id).addEventListener('click', function () {
        if (suspended || privacy) return;
        tab = $(id).getAttribute('data-tab');
        renderList();
        resetIdle();
      });
    });
    $('card-main').addEventListener('click', function (e) {
      if (suspended || privacy || busy) return;
      if (e.target.closest && e.target.closest('button, input, .list-item')) return;
      focusInput(false);
    });

    // 拖入选中的英文直接翻译
    ['dragenter', 'dragover'].forEach(function (ev) {
      app.addEventListener(ev, function (e) {
        e.preventDefault();
        if (e.dataTransfer) { try { e.dataTransfer.dropEffect = 'copy'; } catch (_) {} }
        if (!suspended && !privacy && !busy) $('drop-mask').hidden = false;
      });
    });
    app.addEventListener('dragleave', function (e) {
      if (!e.relatedTarget || !app.contains(e.relatedTarget)) $('drop-mask').hidden = true;
    });
    app.addEventListener('drop', function (e) {
      e.preventDefault();
      $('drop-mask').hidden = true;
      if (suspended || privacy || busy) return;
      var dt = e.dataTransfer;
      var text = dt ? (dt.getData('text/plain') || dt.getData('text')) : '';
      if (text && text.trim()) {
        $('q').value = text.slice(0, 600);
        doTranslate(text, {});
      } else {
        toast(TEXT.needText);
      }
    });
    window.addEventListener('beforeunload', function () {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      stopLoop();
      saveNow();
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
      ask(function (k) { return k.pet.clearPose(); });
      setCursorProp(false);
    });
    if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
      try { window.speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (_) {}
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    fit();
    bindUI();
    setLocale('en');
    renderStatic();
    loadState();
    var readyPromise = (host && typeof host.ready === 'function')
      ? Promise.resolve(host.ready()).catch(function () { return null; })
      : Promise.resolve(null);
    readyPromise.then(function (initInfo) {
      if (initInfo && initInfo.locale) setLocale(initInfo.locale);
      renderStatic();
      loadDictionary();
      subscribe();
      resume();
    });
  }

  boot();
})();
