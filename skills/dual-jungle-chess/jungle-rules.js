/**
 * 双猫斗兽棋 · 规则引擎 (Jungle Chess / Dou Shou Qi)
 * KCS-DUAL-JUNGLE · MIT
 *
 * 纯函数式棋盘模型：7 列 × 9 行，双方各 8 只兽（象狮虎豹狼狗猫鼠），
 * 双片水域、6 个陷阱、2 个兽穴，含狮虎跳河、鼠入水、陷阱降级、鼠食象等完整规则。
 * 不依赖 DOM / 网络 / 定时器，可独立在 Node 中做单元测试。
 *
 * 棋盘（绝对坐标，y=0 在上）：
 *   y0  ·  ·  ·  B穴 ·  ·  ·
 *   y1  ·  ·  ·  B陷 ·  ·  ·
 *   y2  B  B  B  ·  B  B  B      ← 上方阵营（side 1）
 *   y3  ·  ~  ~  ·  ~  ~  ·
 *   y4  ·  ~  ~  ·  ~  ~  ·
 *   y5  ·  ~  ~  ·  ~  ~  ·
 *   y6  A  A  A  ·  A  A  A      ← 下方阵营（side 0）
 *   y7  ·  ·  ·  A陷 ·  ·  ·
 *   y8  ·  ·  ·  A穴 ·  ·  ·
 */
(function (root) {
  'use strict';

  var COLS = 7;
  var ROWS = 9;
  var N = COLS * ROWS;

  var RAT = 1;
  var CAT = 2;
  var DOG = 3;
  var WOLF = 4;
  var LEOPARD = 5;
  var TIGER = 6;
  var LION = 7;
  var ELEPHANT = 8;

  var LAND = 0;
  var WATER = 1;
  var TRAP = 2;
  var DEN = 3;

  var RANK_NAME = ['', '鼠', '猫', '狗', '狼', '豹', '虎', '狮', '象'];
  var RANK_EN = ['', 'Rat', 'Cat', 'Dog', 'Wolf', 'Leopard', 'Tiger', 'Lion', 'Elephant'];

  // 地形表：CELL 记录地貌，OWNER 记录陷阱 / 兽穴归属（-1 为无）
  var CELL = new Uint8Array(N);
  var OWNER = new Int8Array(N);
  for (var oi = 0; oi < N; oi++) OWNER[oi] = -1;

  // 双片水域：列 1-2 与 4-5，行 3-5
  for (var wy = 3; wy <= 5; wy++) {
    CELL[wy * COLS + 1] = WATER;
    CELL[wy * COLS + 2] = WATER;
    CELL[wy * COLS + 4] = WATER;
    CELL[wy * COLS + 5] = WATER;
  }
  // 兽穴：上方 (3,0) 属 side 1，下方 (3,8) 属 side 0
  CELL[0 * COLS + 3] = DEN;
  OWNER[0 * COLS + 3] = 1;
  CELL[8 * COLS + 3] = DEN;
  OWNER[8 * COLS + 3] = 0;

  // 陷阱：围绕各自兽穴
  var TRAPS = [
    [2, 0, 1],
    [4, 0, 1],
    [3, 1, 1],
    [2, 8, 0],
    [4, 8, 0],
    [3, 7, 0],
  ];
  for (var ti = 0; ti < TRAPS.length; ti++) {
    var tx = TRAPS[ti][0];
    var ty = TRAPS[ti][1];
    CELL[ty * COLS + tx] = TRAP;
    OWNER[ty * COLS + tx] = TRAPS[ti][2];
  }

  // 初始摆位（官方 180° 中心对称布局）
  var INIT = [
    // side 0 · 下方
    [0, 6, 0, ELEPHANT],
    [2, 6, 0, WOLF],
    [4, 6, 0, LEOPARD],
    [6, 6, 0, RAT],
    [1, 7, 0, CAT],
    [5, 7, 0, DOG],
    [0, 8, 0, TIGER],
    [6, 8, 0, LION],
    // side 1 · 上方
    [6, 2, 1, ELEPHANT],
    [4, 2, 1, WOLF],
    [2, 2, 1, LEOPARD],
    [0, 2, 1, RAT],
    [5, 1, 1, CAT],
    [1, 1, 1, DOG],
    [6, 0, 1, TIGER],
    [0, 0, 1, LION],
  ];

  var DIRS = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  var DRAW_NO_CAPTURE_PLIES = 120; // 60 回合无吃子判和
  var DRAW_REPEAT_COUNT = 3;

  function idx(x, y) {
    return y * COLS + x;
  }

  function inBoard(x, y) {
    return x >= 0 && x < COLS && y >= 0 && y < ROWS;
  }

  function rankOf(p) {
    return p > 0 ? p : -p;
  }

  function sideOf(p) {
    return p > 0 ? 0 : 1;
  }

  function signed(side, rank) {
    return side === 0 ? rank : -rank;
  }

  function isWater(x, y) {
    return CELL[idx(x, y)] === WATER;
  }

  function isDen(x, y) {
    return CELL[idx(x, y)] === DEN;
  }

  function denOf(side) {
    return side === 0 ? { x: 3, y: 8 } : { x: 3, y: 0 };
  }

  /* ------------------------------------------------------------------ *
   * 棋盘状态
   * ------------------------------------------------------------------ */

  function emptyBoard() {
    return new Int8Array(N);
  }

  function initialBoard() {
    var b = emptyBoard();
    for (var i = 0; i < INIT.length; i++) {
      var it = INIT[i];
      b[idx(it[0], it[1])] = signed(it[2], it[3]);
    }
    return b;
  }

  function createGame() {
    var g = {
      board: initialBoard(),
      side: 0,
      ply: 0,
      noCap: 0,
      last: null,
      result: null,
      reps: {},
      hist: [],
    };
    g.reps[positionKey(g.board, g.side)] = 1;
    return g;
  }

  function resetGame(g) {
    var fresh = createGame();
    g.board = fresh.board;
    g.side = fresh.side;
    g.ply = fresh.ply;
    g.noCap = fresh.noCap;
    g.last = fresh.last;
    g.result = fresh.result;
    g.reps = fresh.reps;
    g.hist = fresh.hist;
    return g;
  }

  function cloneGame(g) {
    return {
      board: g.board.slice(),
      side: g.side,
      ply: g.ply,
      noCap: g.noCap,
      last: g.last ? { fx: g.last.fx, fy: g.last.fy, tx: g.last.tx, ty: g.last.ty, cap: g.last.cap, jump: g.last.jump, side: g.last.side } : null,
      result: g.result,
      reps: Object.assign({}, g.reps),
      hist: [],
    };
  }

  function positionKey(board, side) {
    return encodeBoard(board) + (side === 0 ? 'W' : 'B');
  }

  /* ------------------------------------------------------------------ *
   * 吃子判定
   * ------------------------------------------------------------------ */

  function canCaptureAt(board, fx, fy, tx, ty) {
    var fi = idx(fx, fy);
    var tii = idx(tx, ty);
    var att = board[fi];
    var def = board[tii];
    if (!att || !def) return false;
    var aSide = sideOf(att);
    var dSide = sideOf(def);
    if (aSide === dSide) return false;

    var aCell = CELL[fi];
    var dCell = CELL[tii];
    // 水陆不能互攻：陆上动物抓不到水里的鼠，水里的鼠也抓不到岸上的
    if ((aCell === WATER) !== (dCell === WATER)) return false;

    var aRank = rankOf(att);
    var dRank = rankOf(def);
    var aTrapped = aCell === TRAP && OWNER[fi] !== aSide;
    var dTrapped = dCell === TRAP && OWNER[tii] !== dSide;
    if (aTrapped) return false; // 踩在对方陷阱里毫无战力
    if (dTrapped) return true; // 对方踩了我方陷阱，随便吃

    if (aRank === RAT && dRank === ELEPHANT) return true; // 鼠食象
    if (aRank === ELEPHANT && dRank === RAT) return false; // 象不食鼠
    if (aRank === dRank) return true; // 同级可互吃：进攻方前进并吃掉对方，双方不会同时消失
    return aRank > dRank;
  }

  /* ------------------------------------------------------------------ *
   * 合法着法生成
   * ------------------------------------------------------------------ */

  function addPieceMoves(board, side, x, y, out) {
    var fi = idx(x, y);
    var p = board[fi];
    if (!p) return;
    var rank = rankOf(p);
    var d;

    for (d = 0; d < 4; d++) {
      var dx = DIRS[d][0];
      var dy = DIRS[d][1];
      var nx = x + dx;
      var ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      var ni = idx(nx, ny);
      if (CELL[ni] === WATER && rank !== RAT) continue; // 只有鼠能下水
      if (CELL[ni] === DEN && OWNER[ni] === side) continue; // 不能进自家兽穴
      var t = board[ni];
      if (t && sideOf(t) === side) continue;
      if (t && !canCaptureAt(board, x, y, nx, ny)) continue;
      out.push({ fx: x, fy: y, tx: nx, ty: ny, jump: false, capt: t });
    }

    // 狮虎跳河
    if (rank === LION || rank === TIGER) {
      for (d = 0; d < 4; d++) {
        var jx = DIRS[d][0];
        var jy = DIRS[d][1];
        var ax = x + jx;
        var ay = y + jy;
        if (!inBoard(ax, ay) || CELL[idx(ax, ay)] !== WATER) continue; // 必须紧邻水域
        var px = ax;
        var py = ay;
        var blocked = false;
        while (inBoard(px, py) && CELL[idx(px, py)] === WATER) {
          if (board[idx(px, py)] !== 0) {
            blocked = true; // 水中有鼠挡路
            break;
          }
          px += jx;
          py += jy;
        }
        if (blocked || !inBoard(px, py)) continue;
        var li = idx(px, py);
        if (CELL[li] === DEN && OWNER[li] === side) continue;
        var lt = board[li];
        if (lt && sideOf(lt) === side) continue;
        if (lt && !canCaptureAt(board, x, y, px, py)) continue;
        out.push({ fx: x, fy: y, tx: px, ty: py, jump: true, capt: lt });
      }
    }
  }

  function genMoves(board, side) {
    var out = [];
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var p = board[idx(x, y)];
        if (!p || sideOf(p) !== side) continue;
        addPieceMoves(board, side, x, y, out);
      }
    }
    return out;
  }

  function movesFor(g, side) {
    if (g.result) return [];
    return genMoves(g.board, side === undefined ? g.side : side);
  }

  function movesFrom(g, x, y) {
    var p = g.board[idx(x, y)];
    if (!p) return [];
    var all = genMoves(g.board, sideOf(p));
    return all.filter(function (m) {
      return m.fx === x && m.fy === y;
    });
  }

  function findMove(g, fx, fy, tx, ty) {
    var list = genMoves(g.board, g.side);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.fx === fx && m.fy === fy && m.tx === tx && m.ty === ty) return m;
    }
    return null;
  }

  /* ------------------------------------------------------------------ *
   * 落子
   * ------------------------------------------------------------------ */

  function apply(g, mv) {
    if (!mv) return { ok: false, reason: 'bad-move' };
    if (g.result) return { ok: false, reason: 'game-over' };
    var p = g.board[idx(mv.fx, mv.fy)];
    if (!p) return { ok: false, reason: 'empty' };
    if (sideOf(p) !== g.side) return { ok: false, reason: 'not-your-side' };
    var legal = findMove(g, mv.fx, mv.fy, mv.tx, mv.ty);
    if (!legal) return { ok: false, reason: 'illegal' };

    g.hist.push({
      board: g.board.slice(),
      side: g.side,
      ply: g.ply,
      noCap: g.noCap,
      last: g.last,
      result: g.result,
      reps: Object.assign({}, g.reps),
    });

    var mover = g.side;
    var cap = g.board[idx(mv.tx, mv.ty)];
    g.board[idx(mv.tx, mv.ty)] = p;
    g.board[idx(mv.fx, mv.fy)] = 0;
    g.ply += 1;
    g.noCap = cap ? 0 : g.noCap + 1;
    g.last = {
      fx: mv.fx,
      fy: mv.fy,
      tx: mv.tx,
      ty: mv.ty,
      cap: cap,
      jump: !!legal.jump,
      side: mover,
      rank: rankOf(p),
    };
    g.side = 1 - mover;

    var result = null;
    var tIdx = idx(mv.tx, mv.ty);
    if (CELL[tIdx] === DEN && OWNER[tIdx] !== mover) {
      result = { winner: mover, reason: 'den' };
    } else if (genMoves(g.board, g.side).length === 0) {
      result = { winner: mover, reason: cap ? 'wipe' : 'stale' };
    }

    if (!result) {
      var key = positionKey(g.board, g.side);
      g.reps[key] = (g.reps[key] || 0) + 1;
      if (g.reps[key] >= DRAW_REPEAT_COUNT) {
        result = { winner: null, reason: 'repetition' };
      } else if (g.noCap >= DRAW_NO_CAPTURE_PLIES) {
        result = { winner: null, reason: 'nocap' };
      }
    }

    g.result = result;
    return {
      ok: true,
      cap: cap,
      jump: !!legal.jump,
      mover: mover,
      result: result,
      win: !!result && result.winner === mover,
    };
  }

  function undo(g, plies) {
    var n = plies || 1;
    var done = 0;
    for (var i = 0; i < n; i++) {
      var snap = g.hist.pop();
      if (!snap) break;
      g.board = snap.board;
      g.side = snap.side;
      g.ply = snap.ply;
      g.noCap = snap.noCap;
      g.last = snap.last;
      g.result = snap.result;
      g.reps = snap.reps;
      done += 1;
    }
    return done;
  }

  /* ------------------------------------------------------------------ *
   * 传输编码（零数字 · 零自由文本，陌生人房安全）
   * ------------------------------------------------------------------ */

  // 空 = '.'，side 0 = 'A'..'H'（象狮虎豹狼狗猫鼠 → H..A），side 1 = 'a'..'h'
  function encodeBoard(board) {
    var s = '';
    for (var i = 0; i < N; i++) {
      var p = board[i];
      if (!p) s += '.';
      else if (p > 0) s += String.fromCharCode(64 + p);
      else s += String.fromCharCode(96 - p);
    }
    return s;
  }

  function decodeBoard(str) {
    if (typeof str !== 'string' || str.length !== N) return null;
    var b = emptyBoard();
    for (var i = 0; i < N; i++) {
      var c = str.charCodeAt(i);
      if (c === 46) continue; // '.'
      if (c >= 65 && c <= 72) b[i] = c - 64;
      else if (c >= 97 && c <= 104) b[i] = -(c - 96);
      else return null;
    }
    return b;
  }

  function hashGame(g) {
    var s = encodeBoard(g.board) + (g.side === 0 ? 'W' : 'B');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function countPieces(board, side) {
    var n = 0;
    for (var i = 0; i < N; i++) {
      var p = board[i];
      if (p && sideOf(p) === side) n += 1;
    }
    return n;
  }

  /* ------------------------------------------------------------------ *
   * 局面评估与 AI
   * ------------------------------------------------------------------ */

  var VALUE = [0, 340, 300, 400, 470, 600, 790, 900, 1000];
  var DEN_CELL = [idx(3, 8), idx(3, 0)]; // [side 0 的穴(下方), side 1 的穴(上方)]

  /**
   * 距离图：DIST[rank][denSide][cell] = 该兽种从「denSide 的兽穴」走到该格的最少步数。
   * 地形是静态的，开局算一次就够。兽的移动规则对称，所以「兽走向穴的距离」
   * 等价于「从穴走回兽的距离」，直接拿来当防守 / 进攻的度量。
   */
  var DIST = (function () {
    function walkable(rank, x, y) {
      var c = CELL[idx(x, y)];
      if (c === WATER && rank !== RAT) return false;
      return true;
    }

    function build(rank, denSide) {
      var dist = new Int16Array(N);
      for (var i = 0; i < N; i++) dist[i] = -1;
      var start = DEN_CELL[denSide];
      dist[start] = 0;
      var queue = [start];
      var head = 0;
      while (head < queue.length) {
        var cur = queue[head++];
        var cx = cur % COLS;
        var cy = (cur - cx) / COLS;
        var next = dist[cur] + 1;
        var k, nx, ny, ni;
        for (k = 0; k < 4; k++) {
          nx = cx + DIRS[k][0];
          ny = cy + DIRS[k][1];
          if (!inBoard(nx, ny) || !walkable(rank, nx, ny)) continue;
          ni = idx(nx, ny);
          if (dist[ni] !== -1) continue;
          dist[ni] = next;
          queue.push(ni);
        }
        // 狮虎可以整片跳过水域
        if (rank === LION || rank === TIGER) {
          for (k = 0; k < 4; k++) {
            var ax = cx + DIRS[k][0];
            var ay = cy + DIRS[k][1];
            if (!inBoard(ax, ay) || CELL[idx(ax, ay)] !== WATER) continue;
            var px = ax;
            var py = ay;
            while (inBoard(px, py) && CELL[idx(px, py)] === WATER) {
              px += DIRS[k][0];
              py += DIRS[k][1];
            }
            if (!inBoard(px, py) || !walkable(rank, px, py)) continue;
            ni = idx(px, py);
            if (dist[ni] !== -1) continue;
            dist[ni] = next;
            queue.push(ni);
          }
        }
      }
      return dist;
    }

    var table = [];
    for (var r = 0; r <= ELEPHANT; r++) {
      table[r] = r === 0 ? [null, null] : [build(r, 0), build(r, 1)];
    }
    return table;
  })();

  // 敌兽逼近自家兽穴的威胁权重（下标 = 剩余步数）。1 步意味着下一手就进穴。
  var THREAT = [0, 3000, 900, 260, 80];

  function evalFor(board, side) {
    var opp = 1 - side;
    var score = 0;
    var i, p, s, other, r;
    var count = [0, 0];
    var ratAlive = [false, false];

    for (i = 0; i < N; i++) {
      p = board[i];
      if (!p) continue;
      s = sideOf(p);
      count[s] += 1;
      if (rankOf(p) === RAT) ratAlive[s] = true;
    }
    if (!count[opp]) return 900000;
    if (!count[side]) return -900000;

    for (i = 0; i < N; i++) {
      p = board[i];
      if (!p) continue;
      s = sideOf(p);
      other = 1 - s;
      r = rankOf(p);
      var v = VALUE[r];
      var cell = CELL[i];

      if (cell === TRAP) {
        if (OWNER[i] !== s) v -= 560; // 踩在敌方陷阱里战力归零，随时被白吃
        else v += 70; // 守在自家陷阱里，敌人踩进来反而送
      }
      if (r === ELEPHANT && ratAlive[other]) v -= 100; // 象怕敌鼠（双方对称）
      if (r === RAT && cell === WATER) v += 55; // 水里的鼠是活侦察

      // 进攻距离与穴口威胁（双方对称，确保严格零和）
      var toOpp = DIST[r][other][i];
      if (toOpp > 0) {
        v += Math.max(0, 7 - toOpp) * 26;
        if (toOpp < THREAT.length) v += THREAT[toOpp];
      }
      // 回防：守在自家穴口附近是有价值的
      var toHome = DIST[r][s][i];
      if (toHome > 0 && toHome <= 2) v += 45;

      if (s === side) score += v;
      else score -= v;
    }

    return score;
  }

  function simApply(board, side, m) {
    var nb = board.slice();
    var p = nb[idx(m.fx, m.fy)];
    var cap = nb[idx(m.tx, m.ty)];
    nb[idx(m.tx, m.ty)] = p;
    nb[idx(m.fx, m.fy)] = 0;
    var den = isDen(m.tx, m.ty) && OWNER[idx(m.tx, m.ty)] !== side;
    return { board: nb, cap: cap, win: den };
  }

  function moveKey(m) {
    return ((m.fx * 9 + m.fy) * 9 + m.tx) * 9 + m.ty;
  }

  function orderMoves(moves, board, ctx, ply) {
    var killer = ctx ? ctx.killers[ply] : null;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var sc = 0;
      // 自家的穴进不去（genMoves 已排除），所以目标格是穴就等于「一步定胜负」
      if (isDen(m.tx, m.ty)) sc += 90000;
      if (m.capt) {
        sc += 1000 + VALUE[rankOf(m.capt)] * 4 - VALUE[rankOf(board[idx(m.fx, m.fy)])];
      }
      if (m.jump) sc += 30;
      if (killer) {
        var k = moveKey(m);
        if (killer[0] === k) sc += 4000;
        else if (killer[1] === k) sc += 2500;
      }
      if (ctx) sc += ctx.hist[moveKey(m)] || 0;
      m._s = sc;
    }
    moves.sort(function (a, b) {
      return b._s - a._s;
    });
    return moves;
  }

  /**
   * 静态搜索：只把「吃子」继续搜完，避免在吃子中途被截断导致算漏一手反吃。
   */
  function quiesce(board, side, alpha, beta, ctx, ply, qd) {
    ctx.nodes += 1;
    if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
      ctx.timeout = true;
      return 0;
    }
    var stand = evalFor(board, side);
    var bestVal = stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd <= 0) return bestVal;

    var all = genMoves(board, side);
    var caps = [];
    for (var i = 0; i < all.length; i++) {
      var m = all[i];
      if (isDen(m.tx, m.ty) && OWNER[idx(m.tx, m.ty)] !== side) return 900000 - ply;
      if (m.capt) caps.push(m);
    }
    if (!caps.length) return bestVal;
    caps.sort(function (a, b) {
      return VALUE[rankOf(b.capt)] - VALUE[rankOf(a.capt)];
    });

    for (var j = 0; j < caps.length; j++) {
      var sim = simApply(board, side, caps[j]);
      var val = -quiesce(sim.board, 1 - side, -beta, -alpha, ctx, ply + 1, qd - 1);
      if (ctx.timeout) return bestVal;
      if (val > bestVal) bestVal = val;
      if (val >= beta) return bestVal;
      if (val > alpha) alpha = val;
    }
    return bestVal;
  }

  function negamax(board, side, depth, alpha, beta, ctx, ply) {
    ctx.nodes += 1;
    if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
      ctx.timeout = true;
      return 0;
    }

    var alphaOrig = alpha;
    var key = encodeBoard(board) + (side === 0 ? 'w' : 'b');
    var hit = ctx.tt.get(key);
    var ttMove = -1;
    if (hit) {
      ttMove = hit.move;
      if (hit.depth >= depth) {
        var hitScore = hit.score;
        if (hitScore > 800000) hitScore -= ply;
        else if (hitScore < -800000) hitScore += ply;
        if (hit.flag === 0) return hitScore;
        if (hit.flag === 1) {
          if (hitScore > alpha) alpha = hitScore;
        } else if (hit.flag === 2) {
          if (hitScore < beta) beta = hitScore;
        }
        if (alpha >= beta) return hitScore;
      }
    }

    var moves = genMoves(board, side);
    if (!moves.length) return -900000 + ply;

    // 能一步进穴就直接赢，不必再展开
    for (var q = 0; q < moves.length; q++) {
      var mq = moves[q];
      if (isDen(mq.tx, mq.ty) && OWNER[idx(mq.tx, mq.ty)] !== side) return 900000 - ply;
    }

    if (depth <= 0) return quiesce(board, side, alpha, beta, ctx, ply, 4);

    orderMoves(moves, board, ctx, ply);
    if (ttMove >= 0) {
      for (var t = 1; t < moves.length; t++) {
        if (moveKey(moves[t]) === ttMove) {
          var hitMove = moves[t];
          moves.splice(t, 1);
          moves.unshift(hitMove);
          break;
        }
      }
    }

    var best = -Infinity;
    var bestMove = null;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var sim = simApply(board, side, m);
      var val = -negamax(sim.board, 1 - side, depth - 1, -beta, -alpha, ctx, ply + 1);
      if (ctx.timeout) return best === -Infinity ? 0 : best;
      if (val > best) {
        best = val;
        bestMove = m;
      }
      if (best > alpha) alpha = best;
      if (alpha >= beta) {
        var mk = moveKey(m);
        var ks = ctx.killers[ply] || (ctx.killers[ply] = [-1, -1]);
        if (ks[0] !== mk) {
          ks[1] = ks[0];
          ks[0] = mk;
        }
        ctx.hist[mk] = (ctx.hist[mk] || 0) + depth * depth;
        break;
      }
    }

    if (!ctx.timeout) {
      var flag = best <= alphaOrig ? 2 : (best >= beta ? 1 : 0);
      var storeScore = best;
      if (storeScore > 800000) storeScore += ply;
      else if (storeScore < -800000) storeScore -= ply;
      ctx.tt.set(key, {
        depth: depth,
        score: storeScore,
        flag: flag,
        move: bestMove ? moveKey(bestMove) : -1,
      });
    }
    return best;
  }

  // 三档难度：easy 会犯小错、normal 有点人味、hard 全力算
  var LEVELS = {
    easy: { maxDepth: 2, timeMs: 140, noise: 130, blunder: 0.16 },
    normal: { maxDepth: 5, timeMs: 480, noise: 18, blunder: 0.02 },
    hard: { maxDepth: 8, timeMs: 750, noise: 0, blunder: 0 },
  };

  /**
   * 计算 AI 的一步棋。
   * opts: { level: 'easy'|'normal'|'hard', maxDepth, timeMs, jitter, blunder }
   * 显式给的 maxDepth / timeMs 优先于难度预设，方便单测与调试。
   */
  function think(g, side, opts) {
    opts = opts || {};
    var preset = LEVELS[opts.level] || LEVELS.hard;
    var maxDepth = opts.maxDepth || preset.maxDepth;
    var timeMs = opts.timeMs || preset.timeMs;
    var noise = opts.jitter !== undefined ? opts.jitter : preset.noise;
    var blunder = opts.blunder !== undefined ? opts.blunder : preset.blunder;

    var board = g.board;
    var root = genMoves(board, side);
    if (!root.length) return null;

    // 一步入穴直接走
    for (var i0 = 0; i0 < root.length; i0++) {
      var m0 = root[i0];
      if (isDen(m0.tx, m0.ty) && OWNER[idx(m0.tx, m0.ty)] !== side) {
        return { fx: m0.fx, fy: m0.fy, tx: m0.tx, ty: m0.ty, jump: !!m0.jump };
      }
    }

    orderMoves(root, board, null, 0);

    var ctx = {
      nodes: 0,
      timeout: false,
      deadline: Date.now() + timeMs,
      tt: new Map(),
      killers: [],
      hist: {},
    };

    var best = root[0];
    var line = [{ m: root[0], val: 0 }];

    for (var d = 1; d <= maxDepth; d++) {
      var alpha = -Infinity;
      var beta = Infinity;
      var localBest = null;
      var localScore = -Infinity;
      var round = [];
      var aborted = false;

      for (var i = 0; i < root.length; i++) {
        var m = root[i];
        var sim = simApply(board, side, m);
        var val;
        if (sim.win) {
          val = 899999;
        } else {
          var cut = (noise > 0 || blunder > 0) && alpha > -800000 ? alpha - noise - 1 : alpha;
          val = -negamax(sim.board, 1 - side, d - 1, -beta, -cut, ctx, 1);
          if (ctx.timeout) {
            aborted = true;
            break;
          }
        }
        round.push({ m: m, val: val });
        if (val > localScore) {
          localScore = val;
          localBest = m;
        }
        if (val > alpha) alpha = val;
      }

      if (!aborted && localBest) {
        best = localBest;
        line = round;
        var at = root.indexOf(localBest);
        if (at > 0) {
          root.splice(at, 1);
          root.unshift(localBest);
        }
      }
      if (aborted || localScore >= 899990) break;
      if (Date.now() > ctx.deadline) break;
    }

    var chosen = best;
    if (line.length > 1 && (noise > 0 || blunder > 0)) {
      var top = -Infinity;
      for (var a = 0; a < line.length; a++) {
        if (line[a].val > top) top = line[a].val;
      }
      var pool = line.filter(function (x) {
        return x.val >= top - noise;
      });
      if (pool.length > 1) {
        var roll = Math.random();
        if (blunder > 0 && roll < blunder) {
          var worse = pool.filter(function (x) {
            return x.val < top;
          });
          if (worse.length) chosen = worse[Math.floor(Math.random() * worse.length)].m;
        } else if (noise > 0) {
          chosen = pool[Math.floor(Math.random() * pool.length)].m;
        }
      }
    }

    return { fx: chosen.fx, fy: chosen.fy, tx: chosen.tx, ty: chosen.ty, jump: !!chosen.jump };
  }

  root.JungleRules = {
    COLS: COLS,
    ROWS: ROWS,
    N: N,
    RAT: RAT,
    CAT: CAT,
    DOG: DOG,
    WOLF: WOLF,
    LEOPARD: LEOPARD,
    TIGER: TIGER,
    LION: LION,
    ELEPHANT: ELEPHANT,
    LAND: LAND,
    WATER: WATER,
    TRAP: TRAP,
    DEN: DEN,
    CELL: CELL,
    OWNER: OWNER,
    RANK_NAME: RANK_NAME,
    RANK_EN: RANK_EN,
    INIT: INIT,
    idx: idx,
    inBoard: inBoard,
    rankOf: rankOf,
    sideOf: sideOf,
    denOf: denOf,
    isWater: isWater,
    isDen: isDen,
    createGame: createGame,
    resetGame: resetGame,
    cloneGame: cloneGame,
    genMoves: genMoves,
    movesFor: movesFor,
    movesFrom: movesFrom,
    findMove: findMove,
    canCaptureAt: canCaptureAt,
    apply: apply,
    undo: undo,
    encodeBoard: encodeBoard,
    decodeBoard: decodeBoard,
    hashGame: hashGame,
    countPieces: countPieces,
    initialBoard: initialBoard,
    think: think,
    evaluate: evalFor,
    LEVELS: LEVELS,
    distanceToDen: function (rank, denSide) {
      return DIST[rank] ? DIST[rank][denSide] : null;
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
