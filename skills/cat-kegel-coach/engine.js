/* 猫咪提肛提醒 · 纯规则引擎 · MIT
 * 只计算按钮 / 空格的配合时机，不检测也不推断真实身体动作。
 * 同时支持浏览器沙箱与 Node.js 单元测试，无第三方依赖。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KegelCoachEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULTS = Object.freeze({
    reps: 8,
    readyMs: 2400,
    contractMs: 3000,
    relaxMs: 4000,
  });

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const validMs = (value, fallback) => Number.isFinite(value) && value > 0 ? value : fallback;

  function createSession(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const reps = Number.isSafeInteger(opts.reps) ? clamp(opts.reps, 4, 12) : DEFAULTS.reps;
    return {
      phase: 'ready',
      rep: 0,
      reps,
      readyMs: validMs(opts.readyMs, DEFAULTS.readyMs),
      contractMs: validMs(opts.contractMs, DEFAULTS.contractMs),
      relaxMs: validMs(opts.relaxMs, DEFAULTS.relaxMs),
      scoreInput: opts.scoreInput !== false,
      phaseMs: 0,
      phaseHeldMs: 0,
      contractHeldMs: 0,
      held: false,
      scores: [],
    };
  }

  function setHeld(session, held) {
    if (!session || session.phase === 'done') return;
    session.held = held === true;
  }

  function scoreRep(contractHeldMs, relaxHeldMs, contractMs, relaxMs) {
    const holdRatio = clamp(contractHeldMs / contractMs, 0, 1);
    const releaseRatio = clamp(1 - relaxHeldMs / relaxMs, 0, 1);
    const score = Math.round(100 * (holdRatio * 0.65 + releaseRatio * 0.35));
    return {
      score,
      rating: score >= 90 ? 'perfect' : score >= 70 ? 'good' : 'gentle',
      holdRatio,
      releaseRatio,
    };
  }

  function averageScore(session) {
    if (session && session.scoreInput === false) return null;
    if (!session || !session.scores.length) return 0;
    return Math.round(session.scores.reduce((sum, item) => sum + item.score, 0) / session.scores.length);
  }

  // 可一次推进任意时长；跨阶段时不会丢掉边界后的剩余毫秒。
  function advance(session, elapsedMs) {
    const events = [];
    if (!session || session.phase === 'done' || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return events;
    let left = elapsedMs;
    let guard = session.reps * 3 + 4;

    while (left > 0 && session.phase !== 'done' && guard-- > 0) {
      const duration = session.phase === 'ready'
        ? session.readyMs
        : session.phase === 'contract' ? session.contractMs : session.relaxMs;
      const step = Math.min(left, Math.max(0, duration - session.phaseMs));
      if (session.scoreInput && (session.phase === 'contract' || session.phase === 'relax') && session.held) {
        session.phaseHeldMs += step;
      }
      session.phaseMs += step;
      left -= step;
      if (session.phaseMs + 0.0001 < duration) break;

      if (session.phase === 'ready') {
        session.phase = 'contract';
        session.phaseMs = 0;
        session.phaseHeldMs = 0;
        events.push({ type: 'phase', phase: 'contract', rep: session.rep + 1 });
      } else if (session.phase === 'contract') {
        session.contractHeldMs = session.phaseHeldMs;
        session.phase = 'relax';
        session.phaseMs = 0;
        session.phaseHeldMs = 0;
        events.push({ type: 'phase', phase: 'relax', rep: session.rep + 1 });
      } else {
        const result = session.scoreInput
          ? scoreRep(session.contractHeldMs, session.phaseHeldMs, session.contractMs, session.relaxMs)
          : { score: null, rating: 'free', holdRatio: 0, releaseRatio: 0 };
        const item = {
          rep: session.rep + 1,
          score: result.score,
          rating: result.rating,
          holdRatio: result.holdRatio,
          releaseRatio: result.releaseRatio,
        };
        session.scores.push(item);
        session.rep += 1;
        events.push({ type: 'rep', ...item });

        if (session.rep >= session.reps) {
          session.phase = 'done';
          session.phaseMs = 0;
          session.phaseHeldMs = 0;
          session.held = false;
          events.push({ type: 'complete', average: averageScore(session), reps: session.reps });
        } else {
          session.phase = 'contract';
          session.phaseMs = 0;
          session.phaseHeldMs = 0;
          events.push({ type: 'phase', phase: 'contract', rep: session.rep + 1 });
        }
      }
    }
    return events;
  }

  return { DEFAULTS, createSession, setHeld, advance, scoreRep, averageScore };
});
