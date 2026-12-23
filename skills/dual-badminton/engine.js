/* Dual-Cat Badminton
 * MIT License · Copyright (c) 2026 野草
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 * Pure fixed-step authority. A peer's state is never treated as authority.
 */
(function (root) {
  'use strict';
  // Orthographic court: x/y are floor coordinates; z is shuttle height.
  const C = Object.freeze({ w: 840, h: 420, left: 48, right: 792, top: 58, bottom: 362, netX: 420, netHeight: 44, moveSpeed: 520, dashSpeed: 1040, skillCooldown: 10, skillGlow: 0.65, dt: 1 / 120 });
  const PH = Object.freeze({ wait: 0, serve: 1, play: 2, point: 3, end: 4 });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const finite = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  const integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const round = (v) => Math.round(v * 100) / 100;
  function makePlayer(side) {
    const x = side ? 660 : 180;
    return { x, y: 210, target: x, targetY: 210, j: 0, jv: 0, swing: 0, cool: 0, kind: 0, skill: 0, dash: 0 };
  }
  function create(session = 1, match = 1) {
    return { session, match, tick: 0, phase: PH.wait, score: [0, 0], ready: [false, false],
      pause: [false, false], ack: [0, 0], server: 0, rally: 0, best: 0, point: 0,
      winner: -1, cause: 0, timer: 0, event: 0, p: [makePlayer(0), makePlayer(1)],
      b: { x: 222, y: 210, z: 44, vx: 0, vy: 0, vz: 0, last: 0 } };
  }
  function racket(s, side) {
    const p = s.p[side];
    return { x: p.x + (side ? -42 : 42), y: p.y, z: 44 + p.j };
  }
  function placeServe(s) {
    const r = racket(s, s.server);
    s.b = { x: r.x, y: r.y, z: r.z, vx: 0, vy: 0, vz: 0, last: s.server };
  }
  function start(s) {
    s.phase = PH.serve; s.timer = 0; s.ready = [true, true]; s.rally = 0; placeServe(s);
  }
  function setTarget(s, side, x, y = 210) {
    if (side !== 0 && side !== 1 || !Number.isFinite(x) || !Number.isFinite(y)) return;
    s.p[side].target = clamp(x, side ? 486 : 62, side ? 778 : 354);
    s.p[side].targetY = clamp(y, 82, 338);
  }
  function landing(s) {
    const b = s.b;
    const time = Math.max(0, (b.vz + Math.sqrt(b.vz * b.vz + 1800 * Math.max(0, b.z))) / 900);
    return { x: b.x + b.vx * time, y: b.y + b.vy * time, time };
  }
  function rescueTarget(s, side) {
    if((side!==0 && side!==1) || s.phase!==PH.play || s.pause.some(Boolean) || s.b.last===side || s.b.z<=0)return null;
    const floor=landing(s);
    if(!Number.isFinite(floor.x) || !Number.isFinite(floor.y) || floor.x<C.left || floor.x>C.right || floor.y<C.top || floor.y>C.bottom ||
       (side===0 ? floor.x>=C.netX : floor.x<=C.netX))return null;
    // Paw/racket offset keeps the racket at the predicted ground landing.
    return {x:clamp(floor.x+(side?42:-42),side?486:62,side?778:354),y:clamp(floor.y,82,338)};
  }
  // Only the cooldown-limited rescue may teleport; ordinary/power hits never auto-aim.
  function validCommand(c) {
    return Array.isArray(c) && c.length === 3 && integer(c[0],1,2147483647) &&
      (c[1] === 0 || c[1] === 1 || c[1] === 3) &&
      (c[1] === 3 ? integer(c[2],0,1) : c[1] === 1 ? integer(c[2],0,2) : c[2] === 0);
  }
  function scorePoint(s, side, cause) {
    if (s.phase !== PH.play && s.phase !== PH.serve) return;
    s.score[side]++; s.server = side; s.point++; s.cause = cause; s.winner = side;
    s.best = Math.max(s.best, s.rally); s.timer = 0; s.event++;
    s.phase = s.score[side] >= 10 || (s.score[side] >= 7 && s.score[side] - s.score[1 - side] >= 2) ? PH.end : PH.point;
    if (s.phase === PH.end) s.ready = [false, false];
    for (const p of s.p) p.swing = 0;
  }
  function hit(s, side, kind, serving = false) {
    if ((side !== 0 && side !== 1) || !integer(kind,0,2)) return false;
    const p = s.p[side], r = racket(s, side), b = s.b;
    const reach = kind === 1 ? 42 : kind === 2 ? 70 : 56;
    const ceiling = kind === 2 ? 120 : 100;
    if (!serving && (Math.hypot(b.x - r.x, b.y - r.y) > reach || b.z <= 0 || b.z > ceiling)) return false;
    if (!serving && b.last === side) { scorePoint(s, 1 - side, 4); return false; }
    const direction = side ? -1 : 1;
    b.x = clamp(r.x + direction * 12, C.left + 1, C.right - 1);
    b.y = clamp(r.y, C.top + 1, C.bottom - 1);
    b.z = serving ? r.z : Math.max(22, b.z);
    // Place the shuttle at a safe opposite-court target. Lateral position sets the angle.
    // Height uses ballistic flight; gravity never changes the planar y coordinate.
    // Direct actions, no shot menu or jump timing: regular / power / dash rescue.
    // Rescue affects movement; its return stays comfortable. Power flies faster.
    const flight = kind === 1 ? 0.66 : 1.45;
    const lanes = [144, 266, 190, 294, 220];
    const landingX = side ? 168 + (s.rally % 3) * 28 : 672 - (s.rally % 3) * 28;
    const landingY = lanes[(s.rally + s.point + s.match) % lanes.length];
    b.vx = (landingX - b.x) / flight;
    b.vy = (landingY - b.y) / flight;
    b.vz = (450 * flight * flight - b.z) / flight;
    b.last = side; s.rally++; s.event++; s.phase = PH.play; s.timer = 0;
    p.kind = kind; p.cool = Math.max(p.cool, kind === 1 ? 0.56 : 0.3); p.swing = 0; return true;
  }
  // Fixed finite command vocabulary: ready, one catch, explicit pause.
  // Physical input source (mouse/keyboard) is intentionally absent from this protocol.
  function command(s, side, cmd) {
    if (!validCommand(cmd) || (side !== 0 && side !== 1)) return false;
    if (cmd[0] <= s.ack[side]) return false;
    s.ack[side] = cmd[0];
    const p = s.p[side];
    if (cmd[1] === 0 && (s.phase === PH.wait || s.phase === PH.end)) {
      s.ready[side] = true;
      if (s.ready.every(Boolean)) {
        if (s.phase === PH.end) {
          const next = create(s.session, s.match + 1);
          next.ack = s.ack.slice(); next.pause = s.pause.slice(); Object.assign(s, next);
        }
        start(s);
      }
    } else if (cmd[1] === 3) {
      s.pause[side] = cmd[2] === 1;
    } else if (!s.pause.some(Boolean) && (s.phase === PH.serve || s.phase === PH.play)) {
      if (cmd[1] === 1 && p.cool <= 0) {
        if (s.phase === PH.serve && side === s.server) hit(s, side, cmd[2] === 1 ? 1 : 0, true);
        else if (s.phase === PH.play && s.b.last !== side) {
          if (cmd[2] === 2) {
            if (p.skill > 0) return true;
            const destination=rescueTarget(s,side);
            if(!destination)return true;
            setTarget(s,side,destination.x,destination.y);
            p.x=p.target;p.y=p.targetY;
            p.skill = C.skillCooldown; p.dash = 0.32;
          }
          // Short active frames followed by recovery: mashing cannot extend the swing.
          p.kind = cmd[2];
          p.swing = cmd[2] === 1 ? 0.12 : cmd[2] === 2 ? 0.32 : 0.20;
          p.cool = cmd[2] === 1 ? 0.68 : cmd[2] === 2 ? 0.60 : 0.48;
        }
      }
    }
    return true;
  }
  function step(s, dt = C.dt) {
    if (s.pause.some(Boolean) || s.phase === PH.wait || s.phase === PH.end) return;
    s.tick++; s.timer += dt;
    for (const p of s.p) {
      const dx = p.target - p.x, dy = p.targetY - p.y, distance = Math.hypot(dx, dy);
      const speed = p.dash > 0 ? C.dashSpeed : C.moveSpeed;
      const ratio = distance ? Math.min(1, speed * dt / distance) : 0;
      p.x += dx * ratio; p.y += dy * ratio;
      if (p.j > 0 || p.jv > 0) { p.jv -= 1400 * dt; p.j += p.jv * dt; if (p.j <= 0) { p.j = 0; p.jv = 0; } }
      p.swing = Math.max(0, p.swing - dt); p.cool = Math.max(0, p.cool - dt);
      p.skill = Math.max(0, p.skill - dt); p.dash = Math.max(0, p.dash - dt);
    }
    if (s.phase === PH.point) {
      if (s.timer >= 1.3) { s.phase = PH.serve; s.rally = 0; s.timer = 0; placeServe(s); }
      return;
    }
    if (s.phase === PH.serve) {
      placeServe(s);
      if (s.timer > 6) hit(s, s.server, 0, true);
      return;
    }
    const b = s.b, oldX = b.x;
    b.z += b.vz * dt - 450 * dt * dt; b.vz -= 900 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (let side = 0; side < 2; side++) {
      if (s.p[side].swing > 0 && b.last !== side &&
          (side === 0 ? b.x < C.netX : b.x > C.netX) && hit(s, side, s.p[side].kind)) break;
      if (s.phase !== PH.play) return;
    }
    if ((oldX - C.netX) * (b.x - C.netX) <= 0 && Math.abs(b.x - oldX) > 0.001 && b.z <= C.netHeight) {
      scorePoint(s, 1 - b.last, 1); return;
    }
    if (b.x < C.left || b.x > C.right || b.y < C.top || b.y > C.bottom) { scorePoint(s, 1 - b.last, 2); return; }
    if (b.z <= 0) { b.z = 0; scorePoint(s, b.x < C.netX ? 1 : 0, 3); return; }
    if (s.timer > 12) scorePoint(s, 1 - b.last, 2);
  }
  function ai(s, side, dt) {
    const p = s.p[side], b = s.b;
    if (s.phase === PH.serve && s.server === side && s.timer > 0.8) { hit(s, side, 0, true); return; }
    if (s.phase !== PH.play || s.pause.some(Boolean)) return;
    const coming = side ? b.vx > 0 : b.vx < 0;
    let target = side ? 660 : 180, targetY = 210;
    if (coming) {
      const fly = Math.max(0, (b.vz + Math.sqrt(b.vz * b.vz + 1800 * Math.max(0, b.z - 44))) / 900);
      const dt = clamp(fly, 0, 0.6);
      target = b.x + b.vx * dt + (side ? 42 : -42);
      targetY = b.y + b.vy * dt;
    }
    setTarget(s, side, target, targetY);
    const r = racket(s, side);
    // A friendly sparring partner, not an infallible wall: fatigue is deterministic.
    const tired = s.rally > 0 && (s.rally + s.match + s.point + side * 3) % 9 === 0;
    if (coming && !tired && Math.hypot(b.x - r.x, b.y - r.y) < 52 && b.z > 8 && b.z < 95 && p.cool <= 0) {
      p.kind = 0;
      p.swing = Math.max(p.swing, dt * 2);
    }
  }
  function snapshot(s) {
    return {
      m: s.match, k: s.tick, ph: s.phase, sc: s.score.slice(), rd: s.ready.slice(), ps: s.pause.slice(),
      a: s.ack.slice(), sv: s.server, r: s.rally, br: s.best, pt: s.point, win: s.winner,
      why: s.cause, tm: round(s.timer), ev: s.event,
      p: s.p.map(p => [round(p.x), round(p.target), round(p.j), round(p.jv), round(p.swing), round(p.cool), p.kind, round(p.y), round(p.targetY), round(p.skill), round(p.dash)]),
      b: [round(s.b.x), round(s.b.y), round(s.b.vx), round(s.b.vy), s.b.last, round(s.b.z), round(s.b.vz)]
    };
  }
  const keys = ['m','k','ph','sc','rd','ps','a','sv','r','br','pt','win','why','tm','ev','p','b'];
  const pair = (v, check) => Array.isArray(v) && v.length === 2 && v.every(check);
  function validSnapshot(v) {
    return !!v && typeof v === 'object' && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k)) &&
      integer(v.m, 1, 1000000) && integer(v.k, 0, 2147483647) && integer(v.ph, 0, 4) &&
      pair(v.sc, x => integer(x, 0, 10)) && pair(v.rd, x => typeof x === 'boolean') && pair(v.ps, x => typeof x === 'boolean') &&
      pair(v.a, x => integer(x, 0, 2147483647)) && integer(v.sv, 0, 1) && integer(v.win, -1, 1) && integer(v.why, 0, 4) &&
      integer(v.r, 0, 1000000) && integer(v.br, 0, 1000000) && integer(v.pt, 0, 20) && integer(v.ev, 0, 2147483647) && finite(v.tm, 0, 30) &&
      pair(v.p, p => Array.isArray(p) && p.length === 11 && finite(p[0], 62, 778) && finite(p[1], 62, 778) &&
        finite(p[2], 0, 120) && finite(p[3], -600, 510) && finite(p[4], 0, 0.33) && finite(p[5], 0, 0.69) && integer(p[6], 0, 2) &&
        finite(p[7], 82, 338) && finite(p[8], 82, 338) && finite(p[9],0,C.skillCooldown + 0.01) && finite(p[10],0,0.33)) &&
      v.p[0][0] <= 354 && v.p[0][1] <= 354 && v.p[1][0] >= 486 && v.p[1][1] >= 486 &&
      Array.isArray(v.b) && v.b.length === 7 && finite(v.b[0], 0, 840) && finite(v.b[1], 0, 420) &&
      finite(v.b[2], -1600, 1600) && finite(v.b[3], -800, 800) && integer(v.b[4], 0, 1) &&
      finite(v.b[5], -15, 400) && finite(v.b[6], -1000, 700);
  }
  function restore(session, v) {
    if (!validSnapshot(v)) return null;
    return { session, match:v.m, tick:v.k, phase:v.ph, score:v.sc.slice(), ready:v.rd.slice(), pause:v.ps.slice(), ack:v.a.slice(),
      server:v.sv, rally:v.r, best:v.br, point:v.pt, winner:v.win, cause:v.why, timer:v.tm, event:v.ev,
      p:v.p.map(p => ({x:p[0],target:p[1],j:p[2],jv:p[3],swing:p[4],cool:p[5],kind:p[6],y:p[7],targetY:p[8],skill:p[9],dash:p[10]})),
      b:{x:v.b[0],y:v.b[1],vx:v.b[2],vy:v.b[3],last:v.b[4],z:v.b[5],vz:v.b[6]} };
  }
  function packet(session, n, x, cmds, state, y = 210) {
    return { t:'bm', v:6, id:session, n, x:round(x), y:round(y), c:cmds.map(c => c.slice()), s:state ? snapshot(state) : null };
  }
  function validPacket(p) {
    if (!p || typeof p !== 'object' || Object.keys(p).length !== 8 || !['t','v','id','n','x','y','c','s'].every(k => Object.hasOwn(p,k))) return false;
    if (p.t !== 'bm' || p.v !== 6 || !integer(p.id,0,4294967295) || !integer(p.n,1,2147483647) || !finite(p.x,62,778) || !finite(p.y,82,338) ||
        !Array.isArray(p.c) || p.c.length > 8 || !p.c.every(validCommand)) return false;
    for (let i=1;i<p.c.length;i++) if (p.c[i][0] <= p.c[i-1][0]) return false;
    return p.s === null || validSnapshot(p.s);
  }
  class Outbox {
    constructor() { this.reset(); }
    reset() { this.last = -Infinity; this.busy = false; this.epoch = (this.epoch || 0) + 1; }
    async send(now, payload, visitSend) {
      if (this.busy || now - this.last < 80 || !validPacket(payload)) return false;
      if (new TextEncoder().encode(JSON.stringify(payload)).length > 4096) return false;
      this.busy = true; this.last = now; const epoch = this.epoch;
      try { await visitSend(payload); return true; }
      finally { if (this.epoch === epoch) this.busy = false; }
    }
  }
  const api = Object.freeze({ C, PH, create, racket, command, setTarget, landing, rescueTarget, validCommand, hit, start, step, ai, scorePoint, snapshot, validSnapshot, restore, packet, validPacket, Outbox, clamp });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Badminton = api;
})(typeof window !== 'undefined' ? window : globalThis);
