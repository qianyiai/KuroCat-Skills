/* 喵译气泡 · 离线英汉词典引擎（无 DOM、无网络、零外链）
 * 词典数据来自 ECDICT（MIT），以 gzip + base64 内联在 dict.js 中，启动时用浏览器内置
 * DecompressionStream 解压到内存。本文件只做查词、词形还原与逐词直译，不接触宿主或网络。
 */
(function (root) {
  'use strict';

  var POS_RE = /^(?:n|v|vt|vi|adj|a|ad|adv|prep|conj|pron|num|int|interj|art|aux|abbr|pl|na|modal)\.(?:\s*&\s*[a-z]+\.)*\s*/i;
  var MAX_INPUT = 600;

  var store = {
    map: new Map(),
    forms: new Map(),
    ready: false,
    words: 0,
    phrases: 0,
    formsCount: 0,
  };

  function decodeBase64(b64) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function inflateGzip(bytes) {
    if (typeof DecompressionStream === 'undefined' || typeof Blob === 'undefined') {
      return Promise.reject(new Error('NO_DECOMPRESSION'));
    }
    var ds = new DecompressionStream('gzip');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    var reader = stream.getReader();
    var chunks = [];
    var total = 0;

    function pump() {
      return reader.read().then(function (r) {
        if (r.done) {
          var out = new Uint8Array(total);
          var off = 0;
          for (var i = 0; i < chunks.length; i++) {
            out.set(chunks[i], off);
            off += chunks[i].length;
          }
          return new TextDecoder('utf-8').decode(out);
        }
        chunks.push(r.value);
        total += r.value.length;
        return pump();
      });
    }
    return pump();
  }

  function parseText(text) {
    store.map = new Map();
    store.forms = new Map();
    var lines = text.split('\n');
    var words = 0, phrases = 0, forms = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!line) continue;
      var p = line.split('\t');
      if (p[0] === 'w') {
        var w = p[1] || '';
        var key = w.toLowerCase();
        if (!key) continue;
        var isPhrase = key.indexOf(' ') >= 0;
        // 单词第 3 列是音标；短语第 3 列是核心标记（'c' = 可在句内匹配的熟语）
        store.map.set(key, { w: w, ph: isPhrase ? '' : (p[2] || ''), tr: p[3] || '', core: isPhrase ? p[2] === 'c' : true });
        if (isPhrase) phrases++; else words++;
      } else if (p[0] === 'i') {
        if (p[1] && p[2]) {
          store.forms.set(p[1], p[2]);
          forms++;
        }
      }
    }
    store.words = words;
    store.phrases = phrases;
    store.formsCount = forms;
    store.ready = true;
    return { words: words, phrases: phrases, forms: forms };
  }

  function load(encoded) {
    if (store.ready) {
      return Promise.resolve({ words: store.words, phrases: store.phrases, forms: store.formsCount });
    }
    if (!encoded || !encoded.data) return Promise.reject(new Error('NO_DATA'));
    return inflateGzip(decodeBase64(encoded.data)).then(parseText);
  }

  function isReady() { return store.ready; }
  function stats() {
    return { ready: store.ready, words: store.words, phrases: store.phrases, forms: store.formsCount };
  }

  /* ---------- 释义处理 ---------- */
  function trLines(entry) {
    if (!entry || !entry.tr) return [];
    return entry.tr.split('¦').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function stripPos(s) {
    return String(s || '').replace(POS_RE, '').trim();
  }

  // 取最靠前的一两条简明中文义项，用于气泡 / 词条 chip / 列表摘要
  function topGloss(entry, maxSenses) {
    if (!entry) return '';
    var lines = trLines(entry);
    if (!lines.length) return '';
    var first = stripPos(lines[0]);
    var senses = first.split(/[,，;；]/).map(function (s) { return s.trim(); }).filter(function (s) {
      return s && !/^\[/.test(s);
    });
    if (!senses.length) senses = [first];
    var n = maxSenses || 2;
    var out = senses.slice(0, n).join('；');
    return out.length > 48 ? out.slice(0, 47) + '…' : out;
  }

  /* ---------- 词形还原 ---------- */
  function stemCandidates(w) {
    var out = [];
    function add(s) {
      if (s && s.length >= 2 && s !== w && out.indexOf(s) < 0) out.push(s);
    }
    if (w.length < 3) return out;
    if (w.slice(-2) === "'s") add(w.slice(0, -2));
    if (w.slice(-2) === "s'") add(w.slice(0, -2));
    if (w.slice(-3) === 'ies') add(w.slice(0, -3) + 'y');
    if (w.slice(-2) === 'es') add(w.slice(0, -2));
    if (w.slice(-1) === 's') add(w.slice(0, -1));
    if (w.slice(-3) === 'ied') add(w.slice(0, -3) + 'y');
    if (w.slice(-2) === 'ed') {
      add(w.slice(0, -2));
      add(w.slice(0, -1));
      var b = w.slice(0, -2);
      if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) add(b.slice(0, -1));
    }
    if (w.slice(-3) === 'ing') {
      add(w.slice(0, -3));
      add(w.slice(0, -3) + 'e');
      var c = w.slice(0, -3);
      if (c.length > 2 && c[c.length - 1] === c[c.length - 2]) add(c.slice(0, -1));
    }
    if (w.slice(-3) === 'ier') add(w.slice(0, -3) + 'y');
    if (w.slice(-4) === 'iest') add(w.slice(0, -4) + 'y');
    if (w.slice(-2) === 'er') add(w.slice(0, -2));
    if (w.slice(-3) === 'est') add(w.slice(0, -3));
    if (w.slice(-2) === 'ly') add(w.slice(0, -2));
    return out;
  }

  // 判断一条释义是不是「只是词形说明」（如“go的过去式”“pl. 孩子”“be的现在式第三人称”）
  var INFLECTION_NOTE_RE = /(?:的过去式|的过去分词|的现在分词|的复数|的第一人称|的第二人称|的单数|的第三人称|的现在式|的现在时|的变形|的原型|的缩写|^pl\.|^abbr\.|\(=\s*[a-z])/i;
  function isInflectionNote(tr) {
    return INFLECTION_NOTE_RE.test(String(tr || ''));
  }

  // 返回 { entry, lemma }：lemma 为 null 表示直接命中词头；否则为还原出的原形
  function lookupBase(key) {
    var ex = store.map.get(key);
    if (ex) {
      // 像 went / is / children 这类词条，词典里只写了“XX的过去式/复数”，
      // 优先转到原形词条，给出真正可用的中文释义。
      if (isInflectionNote(ex.tr)) {
        var bf = store.forms.get(key);
        if (bf) {
          var be = store.map.get(bf);
          if (be) return { entry: be, lemma: bf };
        }
      }
      return { entry: ex, lemma: null };
    }
    var f = store.forms.get(key);
    if (f) {
      var fe = store.map.get(f);
      if (fe) return { entry: fe, lemma: f };
    }
    var cands = stemCandidates(key);
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var e = store.map.get(c);
      if (e && c.indexOf(' ') < 0) return { entry: e, lemma: c };
      var cf = store.forms.get(c);
      if (cf) {
        var ce = store.map.get(cf);
        if (ce) return { entry: ce, lemma: cf };
      }
    }
    return null;
  }

  /* ---------- 输入清洗 ---------- */
  function normalizeInput(raw) {
    var s = String(raw == null ? '' : raw)
      .replace(/[\u0000-\u001f\u007f\u200b-\u200d\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (s.length > MAX_INPUT) s = s.slice(0, MAX_INPUT);
    s = s.replace(/^[\s"'“”‘’(\[【「『]+/, '').replace(/[\s"'“”‘’)\]】」』.,;:!?。，；：！？]+$/, '').trim();
    s = s.replace(/[’‘`´]/g, "'");
    return s;
  }

  function emptyResult(input) {
    return {
      input: input || '',
      kind: 'empty',
      word: '',
      ph: '',
      lines: [],
      gloss: '',
      lemma: null,
      tokens: [],
      summary: '',
      suggestions: [],
      foundCount: 0,
      totalCount: 0,
    };
  }

  /* ---------- 查词 / 翻译 ---------- */
  function translate(raw) {
    var input = normalizeInput(raw);
    var base = emptyResult(input);
    if (!input || !/[A-Za-z]/.test(input)) return base;
    var key = input.toLowerCase().replace(/\s+/g, ' ');

    // 1) 整条命中（短语或单词）
    var exact = store.map.get(key);
    if (exact && key.indexOf(' ') >= 0) {
      base.kind = 'phrase';
      base.word = exact.w;
      base.ph = '';
      base.lines = trLines(exact);
      base.gloss = topGloss(exact, 3);
      base.summary = base.gloss;
      return base;
    }
    if (exact) {
      var useExact = exact;
      var exactLemma = null;
      // is / children / studies 这类词条只写了词形说明，优先转到原形词条
      if (isInflectionNote(exact.tr)) {
        var bf = store.forms.get(key);
        if (bf) {
          var be = store.map.get(bf);
          if (be) { useExact = be; exactLemma = bf; }
        }
      }
      base.kind = 'word';
      base.word = useExact.w;
      base.ph = useExact.ph;
      base.lines = trLines(useExact);
      base.gloss = topGloss(useExact, 3);
      base.summary = base.gloss;
      base.lemma = exactLemma;
      return base;
    }

    // 2) 单词：词形还原 / 屈折映射 / 去后缀
    if (key.indexOf(' ') < 0 && key.indexOf('-') < 0) {
      var r = lookupBase(key);
      if (r) {
        base.kind = 'word';
        base.word = r.entry.w;
        base.ph = r.entry.ph;
        base.lines = trLines(r.entry);
        base.gloss = topGloss(r.entry, 3);
        base.summary = base.gloss;
        base.lemma = r.lemma;
        return base;
      }
      if (key.length >= 3) {
        var sug = [];
        store.map.forEach(function (v, k) {
          if (sug.length < 4 && k !== key && k.indexOf(key) === 0 && k.indexOf(' ') < 0) sug.push(v.w);
        });
        base.suggestions = sug;
      }
      base.kind = 'unknown';
      base.word = input;
      return base;
    }

    // 3) 多词 / 连字符：短语优先的逐词直译
    var toks = input.match(/[A-Za-z]+(?:'[A-Za-z]+)*/g) || [];
    if (!toks.length) {
      base.kind = 'unknown';
      base.word = input;
      return base;
    }
    var tokens = [];
    var i = 0;
    while (i < toks.length) {
      var matched = false;
      for (var len = Math.min(5, toks.length - i); len >= 2; len--) {
        var phraseKey = toks.slice(i, i + len).join(' ').toLowerCase();
        var pe = store.map.get(phraseKey);
        if (pe && pe.core && phraseKey.indexOf(' ') >= 0) {
          tokens.push({
            t: toks.slice(i, i + len).join(' '),
            gloss: topGloss(pe, 1),
            full: topGloss(pe, 2),
            found: true,
            phrase: true,
            lemma: '',
          });
          i += len;
          matched = true;
          break;
        }
      }
      if (matched) continue;
      var tok = toks[i];
      var rr = lookupBase(tok.toLowerCase());
      if (rr) {
        tokens.push({
          t: tok,
          gloss: topGloss(rr.entry, 1),
          full: topGloss(rr.entry, 2),
          found: true,
          phrase: false,
          lemma: rr.lemma || '',
        });
      } else {
        tokens.push({ t: tok, gloss: '', full: '', found: false, phrase: false, lemma: '' });
      }
      i++;
    }
    var foundCount = 0;
    for (var j = 0; j < tokens.length; j++) if (tokens[j].found) foundCount++;
    base.tokens = tokens;
    base.foundCount = foundCount;
    base.totalCount = tokens.length;
    base.word = input;
    base.summary = tokens.map(function (t) { return t.found ? t.gloss : '?'; }).join(' · ');
    base.gloss = base.summary;
    base.kind = foundCount ? 'sentence' : 'unknown';
    return base;
  }

  function isEnglish(raw) {
    var s = normalizeInput(raw);
    return /[A-Za-z]/.test(s);
  }

  root.MeowEngine = {
    load: load,
    translate: translate,
    normalizeInput: normalizeInput,
    isEnglish: isEnglish,
    isReady: isReady,
    stats: stats,
    stripPos: stripPos,
    _parseText: parseText,
  };
})(typeof window !== 'undefined' ? window : globalThis);
