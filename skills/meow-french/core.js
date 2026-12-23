/* 喵语法语 · 纯逻辑（浏览器与 node 双用） */
(function (root) {
  'use strict';

  var LEVELS = ['a1', 'a2', 'b1', 'b2'];
  var CATS = ['quotidien', 'nourriture', 'couleurs', 'voyage', 'etudes', 'examen'];
  var KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var KEEP_DAYS = 180;

  function wordId(fr) {
    return String(fr == null ? '' : fr)
      .trim()
      .replace(/[\u2019\u02BC`]/g, "'")
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function normalizeAnswer(text, strict) {
    var s = String(text == null ? '' : text)
      .trim()
      .replace(/[\u2019\u02BC`]/g, "'")
      .replace(/\s+/g, ' ')
      .toLowerCase();
    if (strict) return s;
    return s
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function isCorrect(input, target, strict) {
    return normalizeAnswer(input, strict) === normalizeAnswer(target, strict);
  }

  function letterCount(s) {
    return String(s).replace(/[^a-zà-ÿœæ]/gi, '').length;
  }

  function hintText(target, ipa, level) {
    var t = String(target == null ? '' : target);
    if (level >= 3) return t;
    if (level === 2) return String(ipa || '') + ' · ' + t.slice(0, 2) + '…';
    return t.slice(0, 1) + '…（' + letterCount(t) + ' 个字母）';
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey(date) {
    var d = date instanceof Date ? date : new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function keyToDate(key) {
    var p = String(key).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function dayKeyOffset(key, days) {
    var d = keyToDate(key);
    d.setDate(d.getDate() + days);
    return todayKey(d);
  }

  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor((rng ? rng() : Math.random()) * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildQueue(o) {
    var bank = o.bank || [];
    var level = LEVELS.indexOf(o.level) >= 0 ? o.level : 'a1';
    var cat = o.cat === 'all' || CATS.indexOf(o.cat) >= 0 ? o.cat : 'all';
    var goal = Math.max(1, Math.min(50, Math.floor(o.goal || 10)));
    var learned = o.learned || {};
    var pool = [];
    for (var i = 0; i < bank.length; i++) {
      var e = bank[i];
      if (e[4] !== level) continue;
      if (cat !== 'all' && e[3] !== cat) continue;
      pool.push(e);
    }
    var fresh = [];
    for (var k = 0; k < pool.length; k++) {
      if (!learned[wordId(pool[k][0])]) fresh.push(wordId(pool[k][0]));
    }
    var picked = shuffle(fresh, o.rng).slice(0, goal);
    return { ids: picked, short: Math.max(0, goal - picked.length) };
  }

  function buildReviewQueue(ids, rng) {
    var seen = {};
    var out = [];
    (ids || []).forEach(function (raw) {
      var id = wordId(raw);
      if (id && !seen[id]) { seen[id] = true; out.push(id); }
    });
    return shuffle(out, rng);
  }

  function streakOf(days, key) {
    var d = key;
    if (!(days[d] && days[d].done)) d = dayKeyOffset(key, -1);
    var n = 0;
    while (days[d] && days[d].done) { n++; d = dayKeyOffset(d, -1); }
    return n;
  }

  function accuracyOf(day) {
    if (!day) return null;
    var total = (day.r || 0) + (day.w || 0);
    return total > 0 ? day.r / total : null;
  }

  function masteredIds(words) {
    var out = [];
    Object.keys(words || {}).forEach(function (id) {
      if (words[id] && words[id].r >= 2) out.push(id);
    });
    return out;
  }

  function masteredByCat(words, bank) {
    var byId = {};
    (bank || []).forEach(function (e) {
      var id = wordId(e[0]);
      (byId[id] = byId[id] || []).push(e[3]);
    });
    var out = {};
    CATS.forEach(function (c) { out[c] = 0; });
    masteredIds(words).forEach(function (id) {
      (byId[id] || []).forEach(function (c) { out[c] = (out[c] || 0) + 1; });
    });
    return out;
  }

  function defaultState() {
    return { v: 1, goal: 10, level: 'a1', cat: 'all', strict: false, voice: true, days: {}, words: {}, cur: null };
  }

  function isCount(n) { return typeof n === 'number' && isFinite(n) && n >= 0; }

  function validateState(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;
    if (isCount(raw.goal)) s.goal = Math.max(1, Math.min(50, Math.floor(raw.goal)));
    if (LEVELS.indexOf(raw.level) >= 0) s.level = raw.level;
    if (raw.cat === 'all' || CATS.indexOf(raw.cat) >= 0) s.cat = raw.cat;
    if (typeof raw.strict === 'boolean') s.strict = raw.strict;
    if (typeof raw.voice === 'boolean') s.voice = raw.voice;

    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach(function (k) {
        var d = raw.days[k];
        if (!KEY_RE.test(k) || !d || typeof d !== 'object') return;
        var ids = Array.isArray(d.ids) ? d.ids.filter(function (x) { return typeof x === 'string'; }).slice(0, 200) : [];
        s.days[k] = {
          g: isCount(d.g) ? Math.floor(d.g) : s.goal,
          ids: ids,
          r: isCount(d.r) ? Math.floor(d.r) : 0,
          w: isCount(d.w) ? Math.floor(d.w) : 0,
          done: d.done === true
        };
      });
      var keys = Object.keys(s.days).sort();
      while (keys.length > KEEP_DAYS) delete s.days[keys.shift()];
    }

    if (raw.words && typeof raw.words === 'object') {
      Object.keys(raw.words).forEach(function (id) {
        var w = raw.words[id];
        if (!w || typeof w !== 'object' || !isCount(w.r) || !isCount(w.w)) return;
        s.words[id] = { r: Math.floor(w.r), w: Math.floor(w.w), t: isCount(w.t) ? Math.floor(w.t) : 0 };
      });
    }

    var c = raw.cur;
    if (c && typeof c === 'object' && KEY_RE.test(c.d) && Array.isArray(c.q)) {
      s.cur = {
        d: c.d,
        q: c.q.filter(function (x) { return typeof x === 'string'; }).slice(0, 200),
        i: isCount(c.i) ? Math.floor(c.i) : 0,
        rv: c.rv === true,
        hints: isCount(c.hints) ? Math.min(3, Math.floor(c.hints)) : 0
      };
    }
    return s;
  }

  function byteLength(obj) {
    return new TextEncoder().encode(JSON.stringify(obj)).length;
  }

  function trimState(state, maxBytes) {
    if (byteLength(state) <= maxBytes) return state;
    var probe = JSON.parse(JSON.stringify(state));
    probe.days = {};
    if (byteLength(probe) > maxBytes) return state; // 删光日期也达标不了，原样返回
    var keys = Object.keys(state.days).sort();
    while (byteLength(state) > maxBytes && keys.length) delete state.days[keys.shift()];
    return state;
  }

  var CORE = {
    LEVELS: LEVELS, CATS: CATS,
    wordId: wordId, normalizeAnswer: normalizeAnswer, isCorrect: isCorrect, letterCount: letterCount, hintText: hintText,
    todayKey: todayKey, dayKeyOffset: dayKeyOffset,
    buildQueue: buildQueue, buildReviewQueue: buildReviewQueue,
    streakOf: streakOf, accuracyOf: accuracyOf,
    masteredIds: masteredIds, masteredByCat: masteredByCat,
    defaultState: defaultState, validateState: validateState, trimState: trimState
  };

  root.MEOW_FRENCH_CORE = CORE;
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
