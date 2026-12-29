/* node --test skills/cat-kegel-coach/engine.test.js */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('./engine.js');

function fixture(options) {
  return Engine.createSession({ reps: 4, readyMs: 100, contractMs: 200, relaxMs: 300, ...options });
}

test('默认一轮 8 次，节奏为收紧 3 秒、放松 4 秒', () => {
  const session = Engine.createSession();
  assert.equal(session.reps, 8);
  assert.equal(session.contractMs, 3000);
  assert.equal(session.relaxMs, 4000);
  assert.equal(session.phase, 'ready');
});

test('非法次数被限制在 4–12 次', () => {
  assert.equal(Engine.createSession({ reps: 1 }).reps, 4);
  assert.equal(Engine.createSession({ reps: 99 }).reps, 12);
  assert.equal(Engine.createSession({ reps: NaN }).reps, 8);
});

test('完整按住收紧阶段并在放松阶段松开得到 100 分', () => {
  const session = fixture();
  const events = Engine.advance(session, 100);
  assert.deepEqual(events, [{ type: 'phase', phase: 'contract', rep: 1 }]);
  Engine.setHeld(session, true);
  Engine.advance(session, 200);
  Engine.setHeld(session, false);
  const relaxed = Engine.advance(session, 300);
  assert.equal(relaxed[0].type, 'rep');
  assert.equal(relaxed[0].score, 100);
  assert.equal(relaxed[0].rating, 'perfect');
});

test('一直按住不会拿满分，放松阶段同样重要', () => {
  const session = fixture();
  Engine.advance(session, 100);
  Engine.setHeld(session, true);
  const events = Engine.advance(session, 500);
  const rep = events.find((event) => event.type === 'rep');
  assert.equal(rep.score, 65);
  assert.equal(rep.rating, 'gentle');
});

test('完全不按也不会得到负分，只得到温和鼓励', () => {
  const session = fixture();
  const events = Engine.advance(session, 600);
  const rep = events.find((event) => event.type === 'rep');
  assert.equal(rep.score, 35);
  assert.equal(rep.rating, 'gentle');
});

test('一次大步长可跨越多个阶段且事件顺序完整', () => {
  const session = fixture({ reps: 4 });
  const events = Engine.advance(session, 100 + 4 * 500);
  assert.equal(session.phase, 'done');
  assert.equal(session.scores.length, 4);
  assert.equal(events.filter((event) => event.type === 'rep').length, 4);
  assert.equal(events.at(-1).type, 'complete');
  assert.equal(events.at(-1).average, 35);
});

test('跨阶段的大步长正确累计边界两侧的按住时间', () => {
  const session = fixture();
  Engine.advance(session, 100);
  Engine.setHeld(session, true);
  // 收紧阶段全程按住，跨边界后的 50ms 也计入放松阶段按住时长。
  Engine.advance(session, 250);
  assert.equal(session.phase, 'relax');
  assert.equal(session.contractHeldMs, 200);
  assert.equal(session.phaseHeldMs, 50);
  Engine.setHeld(session, false);
  const done = Engine.advance(session, 250);
  assert.equal(done[0].score, 94);
});

test('无效时长和完成后的推进均无副作用', () => {
  const session = fixture();
  for (const value of [0, -1, NaN, Infinity]) assert.deepEqual(Engine.advance(session, value), []);
  Engine.advance(session, 2100);
  const snapshot = JSON.stringify(session);
  assert.deepEqual(Engine.advance(session, 9999), []);
  assert.equal(JSON.stringify(session), snapshot);
});

test('平均分四舍五入且空轮次为 0', () => {
  const session = fixture();
  assert.equal(Engine.averageScore(session), 0);
  session.scores = [{ score: 91 }, { score: 92 }];
  assert.equal(Engine.averageScore(session), 92);
});

test('免按键纯跟练自动完成且不产生默契分', () => {
  const session = fixture({ scoreInput: false });
  const events = Engine.advance(session, 100 + 4 * 500);
  assert.equal(session.phase, 'done');
  assert.equal(session.scores.length, 4);
  assert.ok(session.scores.every((item) => item.score === null && item.rating === 'free'));
  assert.equal(events.at(-1).average, null);
  assert.equal(Engine.averageScore(session), null);
});

test('免按键模式即使按住也不会误算输入分', () => {
  const session = fixture({ scoreInput: false });
  Engine.advance(session, 100);
  Engine.setHeld(session, true);
  const events = Engine.advance(session, 500);
  assert.equal(session.contractHeldMs, 0);
  assert.equal(events.find((event) => event.type === 'rep').score, null);
});
