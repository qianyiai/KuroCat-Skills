// Cờ cá ngựa: 2–4 người, mỗi người 4 quân, đi NGƯỢC chiều kim đồng hồ (theo bàn cờ người dùng thiết kế).
// - Gieo được 1 hoặc 6 mới đưa quân ra ô xuất phát; gieo 1 hoặc 6 (hoặc đá được quân, về đích 1 quân) thì được gieo thêm.
// - Đi hết 56 ô vòng ngoài rồi vào 6 ô đường về chuồng (số 1–6), phải gieo vừa đủ mới về đích (cúp ở giữa).
// - Không được đi vượt qua đầu ngựa khác (kể cả ngựa mình). Đi vừa đúng vào ô có ngựa đối thủ thì đá ngựa đó về chuồng;
//   không được đi vào ô đang có ngựa mình. Ra quân mà ô xuất phát có ngựa đối thủ thì đá luôn.
// Thứ tự chỗ ngồi ngược chiều kim đồng hồ: 0 Đỏ (dưới trái), 1 Xanh dương (dưới phải), 2 Vàng (trên phải), 3 Xanh lá (trên trái).
//
// Chế độ vật phẩm (chủ phòng bật/tắt ở phòng chờ, mặc định bật):
// - Vòng ngoài luôn có vài HỘP QUÀ. Ngựa dừng đúng ô có quà thì nhận 1 vật phẩm ngẫu nhiên (giữ tối đa 2), hộp mọc lại chỗ khác.
// - Tới lượt mình được dùng tối đa 1 vật phẩm (không mất lượt):
//   🎲 Gieo lại (sau khi gieo)   👟 Giày gió +3 bước (trước khi gieo)   🦘 Nhảy rào: đi vượt qua ngựa chắn (trước khi gieo)
//   🛡 Khiên: 1 ngựa mình không bị đá / sét / đổi chỗ trong 3 vòng (tắt khi tới lượt thứ 3 sau đó của mình)
//   ⚡ Sét: 1 ngựa đối thủ bị choáng 2 lượt của chủ nó (ngựa có khiên thì chỉ vỡ khiên)   🔄 Đổi chỗ: hoán đổi 1 ngựa mình với 1 ngựa đối thủ
// - Gieo xong không đi được mà đang có 🎲 thì được chọn dùng Gieo lại hoặc bỏ lượt.
// Nhật ký ghi dạng mã { k: khoá chữ, p: tham số }, mỗi máy tự hiện theo ngôn ngữ của mình (xem hien() ở i18n.js).
const t = (k, p) => (p ? { k, p } : { k })
const log = (s, msg) => { s.log.push(msg); if (s.log.length > 60) s.log.splice(0, s.log.length - 60) }
const itn = (id) => t('item.' + id)

export const COLORS = ['red', 'blue', 'yellow', 'green']
const NAMES = { red: 'Đỏ', green: 'Xanh lá', yellow: 'Vàng', blue: 'Xanh dương' }
const TRACK = 56, LANE = 6
export const FINISH = TRACK + LANE // 0..55 vòng ngoài, 56..61 đường về (số 1–6), 62 = về đích
const LAST = TRACK - 1

const trackIdx = (seat, p) => (seat * 14 + p) % TRACK
const progOf = (seat, cell) => (cell - seat * 14 + TRACK * 2) % TRACK
const LUCKY = (d) => d === 1 || d === 6 // luật Việt: 1 hoặc 6 được ra quân và gieo thêm

export const ITEMS = {
  reroll: { name: 'Gieo lại', icon: '🎲', w: 3 },
  boots: { name: 'Giày gió', icon: '👟', w: 3 },
  jump: { name: 'Nhảy rào', icon: '🦘', w: 2 },
  shield: { name: 'Khiên', icon: '🛡', w: 2 },
  bolt: { name: 'Sét', icon: '⚡', w: 2 },
  swap: { name: 'Đổi chỗ', icon: '🔄', w: 1 },
}
const BOXES = 4, BAG = 2, BOOTS = 3
const SHIELD_ROUNDS = 3 // khiên che bao nhiêu vòng lượt đối thủ
const STUN_TURNS = 2 // ngựa bị sét đánh đứng yên bao nhiêu lượt của chủ nó
const START_CELLS = [0, 14, 28, 42]
const keyOf = (name, k) => `${name}:${k}`

export default {
  name: 'Cờ cá ngựa', min: 2, max: 4, botDelay: 1700, prefs: 4,
  create(names, options = {}, prefs = []) {
    // Màu (= chỗ ngồi) người chơi tự chọn ở phòng chờ; ai chưa chọn (và máy) nhận màu còn trống.
    // 2 người: người chưa chọn ngồi đối diện người kia (mặc định Đỏ – Vàng).
    const seats = names.map((_, i) => (Number.isInteger(prefs[i]) ? prefs[i] : null))
    for (let i = 0; i < seats.length; i++) if (seats[i] !== null && seats.indexOf(seats[i]) !== i) seats[i] = null
    for (let i = 0; i < seats.length; i++) {
      if (seats[i] !== null) continue
      const other = names.length === 2 ? seats[1 - i] : null
      const order = other !== null ? [(other + 2) % 4, 0, 1, 2, 3] : names.length === 2 ? [0, 2, 1, 3] : [0, 1, 2, 3]
      seats[i] = order.find((s) => !seats.includes(s))
    }
    // Lượt đi theo vòng ngược chiều kim đồng hồ (thứ tự chỗ ngồi), bắt đầu từ Đỏ trở đi.
    const players = names.map((n, i) => ({ name: n, seat: seats[i], color: COLORS[seats[i]], pieces: [-1, -1, -1, -1] })).sort((a, b) => a.seat - b.seat)
    const s = {
      players,
      turn: 0, dice: 0, rolls: 0, phase: 'roll', sixes: 0, moved: null, log: [], over: null, finished: [],
      items: options.items !== false,
      goal: [1, 2].includes(options.goal) ? options.goal : 4, // số ngựa phải về đích để thắng (ván nhanh: 1)
      boxes: [], inv: {}, shield: {}, stun: {}, mod: { boots: 0, jump: false }, used: false, turnNo: 0, ev: null, evId: 0,
    }
    for (const p of players) s.inv[p.name] = []
    if (s.goal < 4) for (const p of players) p.pieces[0] = 0 // ván nhanh: mỗi người có sẵn 1 ngựa ở ô xuất phát, khỏi chờ gieo ra quân
    if (s.items) for (let i = 0; i < BOXES; i++) spawnBox(s)
    return s
  },
  act(s, name, a) {
    const p = s.players[s.turn]
    if (p.name !== name) throw new Error('Chưa tới lượt bạn')
    if (a.roll) {
      if (s.phase !== 'roll') throw new Error(s.phase === 'stuck' ? 'Dùng Gieo lại hoặc bỏ lượt' : 'Hãy đi quân')
      s.dice = 1 + Math.floor(Math.random() * 6)
      s.rolls++
      s.roller = name
      s.moved = null
      s.sixes = s.dice === 6 ? s.sixes + 1 : 0
      if (s.sixes === 3) { log(s, t('log.three6', { n: p.name })); return next(s) }
      return afterRoll(s, p)
    }
    if (a.pass) {
      if (s.phase !== 'stuck') throw new Error('Không bỏ lượt lúc này được')
      log(s, t('log.nomove', { n: p.name, d: s.dice }))
      return LUCKY(s.dice) ? (s.phase = 'roll') : next(s)
    }
    if (a.use !== undefined) return useItem(s, p, a)
    if (a.move !== undefined) {
      if (s.phase !== 'move') throw new Error('Hãy gieo xúc xắc')
      const k = Number(a.move)
      const to = moveTarget(s, p, k)
      if (to === null) throw new Error('Quân này không đi được')
      const from = p.pieces[k]
      const boosted = from >= 0 && to - from > s.dice
      p.pieces[k] = to
      s.moved = { name, k, from, to }
      if (boosted) log(s, t('log.boots', { n: p.name, x: to - from - s.dice }))
      s.mod = { boots: 0, jump: false } // Giày gió / Nhảy rào chỉ dùng cho 1 nước đi
      let bonus = LUCKY(s.dice)
      if (to <= LAST) {
        const cell = trackIdx(p.seat, to)
        for (const o of s.players) {
          if (o === p) continue
          o.pieces.forEach((q, i) => {
            if (q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell) { o.pieces[i] = -1; delete s.stun[keyOf(o.name, i)]; bonus = true; log(s, t('log.kick', { n: p.name, o: o.name })) }
          })
        }
        // Hộp quà
        if (s.items && s.boxes.includes(cell)) {
          s.boxes = s.boxes.filter((c) => c !== cell)
          const bag = s.inv[p.name]
          if (bag.length < BAG || s.cheat?.[p.name]) {
            const it = randomItem(s, p)
            bag.push(it)
            event(s, { type: 'gift', by: p.name, item: it, key: keyOf(p.name, k) })
            log(s, t('log.gift', { n: p.name, item: itn(it) }))
          } else log(s, t('log.bagfull', { n: p.name }))
          spawnBox(s)
        }
      }
      if (to === FINISH) {
        log(s, t('log.home1', { n: p.name }))
        if (p.pieces.filter((q) => q === FINISH).length >= (s.goal || 4)) {
          // Bản chơi với máy: ai đủ ngựa về đích trước là thắng và ván kết thúc ngay; những người còn lại xếp hạng theo quãng đường đã đi.
          s.finished.push(p.name)
          if ((s.goal || 4) === 4) log(s, t('log.home4', { n: p.name }))
          const prog = (o) => o.pieces.filter((q) => q === FINISH).length * 1000 + o.pieces.reduce((a, q) => a + Math.max(0, q), 0)
          const left = s.players.filter((o) => o.name !== p.name).sort((a, b) => prog(b) - prog(a))
          s.over = { text: t('log.wins', { n: p.name }), winners: [p.name], ranking: [p.name, ...left.map((o) => o.name)] }
          return
        }
        bonus = true
      }
      if (bonus) { s.phase = 'roll'; return }
      return next(s)
    }
  },
  view(s, name) {
    const me = s.players[s.turn]
    return {
      players: s.players.map((p) => ({ name: p.name, color: p.color, seat: p.seat, pieces: p.pieces, goal: s.goal || 4, done: s.finished.includes(p.name), inv: s.inv?.[p.name] || [] })),
      turn: me.name, dice: s.dice, rollId: s.rolls, roller: s.roller, phase: s.phase, moved: s.moved, log: s.log.slice(-12), over: s.over,
      movable: me.name === name && s.phase === 'move' ? movable(s, me) : [],
      items: !!s.items, boxes: s.boxes || [], used: !!s.used, cheat: !!s.cheat?.[name], mod: s.mod || {}, ev: s.ev,
      shield: Object.keys(s.shield || {}).filter((k) => s.shield[k] > 0), stun: Object.keys(s.stun || {}).filter((k) => s.stun[k]),
    }
  },
  bot(s, name) {
    const p = s.players[s.turn]
    if (p.name !== name || s.over) return null
    const use = s.items && !s.used ? botItem(s, p) : null
    if (use) return use
    if (s.phase === 'stuck') return { pass: true }
    if (s.phase === 'roll') return { roll: true }
    const can = movable(s, p)
    let best = can[0], bestScore = -1e9
    for (const k of can) {
      const from = p.pieces[k], to = moveTarget(s, p, k)
      let sc = to / 10
      if (to === FINISH) sc += 60
      if (from < 0) sc += 40
      if (to > LAST && from <= LAST) sc += 25
      if (to <= LAST) {
        const cell = trackIdx(p.seat, to)
        if (s.players.some((o) => o !== p && o.pieces.some((q) => q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell))) sc += 80
        if (s.items && s.boxes.includes(cell) && s.inv[p.name].length < BAG) sc += 15
      }
      if (sc > bestScore) { bestScore = sc; best = k }
    }
    return { move: best }
  },
}

function afterRoll(s, p) {
  const can = movable(s, p)
  if (can.length) { s.phase = 'move'; return }
  // Không đi được: đang giữ 🎲 Gieo lại (và chưa dùng vật phẩm lượt này) thì cho chọn dùng hoặc bỏ lượt.
  if (s.items && !s.used && s.inv[p.name].includes('reroll')) { s.phase = 'stuck'; return }
  log(s, t('log.nomove', { n: p.name, d: s.dice }))
  return LUCKY(s.dice) ? (s.phase = 'roll') : next(s)
}

const shielded = (s, name, k) => (s.shield?.[keyOf(name, k)] || 0) > 0
const stunned = (s, name, k) => !!s.stun?.[keyOf(name, k)]
function event(s, e) { s.evId = (s.evId || 0) + 1; s.ev = { id: s.evId, ...e } }

// Ô vòng ngoài (số ô chung trên bàn) đang có ngựa nào không: trả về { o: chủ, k } của ngựa đứng đó (hoặc null).
function pieceAt(s, cell) {
  for (const o of s.players) for (let k = 0; k < 4; k++) { const q = o.pieces[k]; if (q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell) return { o, k } }
  return null
}
const ownerAt = (s, cell) => pieceAt(s, cell)?.o || null

// Ô đến của quân k với số xúc xắc hiện tại (tính cả Giày gió / Nhảy rào), hoặc null nếu không đi được.
function moveTarget(s, p, k) {
  const q = p.pieces[k]
  if (q === FINISH || stunned(s, p.name, k)) return null
  if (q < 0) {
    // Ra quân: cần 1 hoặc 6, ô xuất phát không được có ngựa mình hay ngựa đối thủ đang có khiên.
    if (!LUCKY(s.dice)) return null
    const at = pieceAt(s, trackIdx(p.seat, 0))
    if (at && (at.o === p || shielded(s, at.o.name, at.k))) return null
    return 0
  }
  const tries = s.mod?.boots ? [s.dice + s.mod.boots, s.dice] : [s.dice]
  for (const step of tries) {
    let to = q + step
    if (to > FINISH) { if (s.goal < 4 && q > LAST) to = FINISH; else continue } // ván nhanh: đã vào đường về thì gieo dư vẫn về đích
    let ok = true
    // Các ô đi ngang qua (trừ ô đến) phải trống — trừ khi có Nhảy rào (vẫn không nhảy qua ngựa mình trên đường 1–6).
    for (let x = q + 1; x < to && ok; x++) {
      if (x <= LAST) { if (!s.mod?.jump && ownerAt(s, trackIdx(p.seat, x))) ok = false } else if (p.pieces.includes(x)) ok = false
    }
    if (!ok) continue
    // Ô đến: không được có ngựa mình hay ngựa đối thủ đang có khiên (đích ở giữa thì chứa được nhiều ngựa).
    if (to <= LAST) {
      const at = pieceAt(s, trackIdx(p.seat, to))
      if (at && (at.o === p || shielded(s, at.o.name, at.k))) continue
    } else if (to < FINISH && p.pieces.includes(to)) continue
    return to
  }
  return null
}
function movable(s, p) {
  const out = []
  for (let k = 0; k < 4; k++) if (moveTarget(s, p, k) !== null) out.push(k)
  return out
}

function spawnBox(s) {
  const busy = new Set([...s.boxes, ...START_CELLS])
  for (const o of s.players) for (const q of o.pieces) if (q >= 0 && q <= LAST) busy.add(trackIdx(o.seat, q))
  const free = []
  for (let c = 0; c < TRACK; c++) if (!busy.has(c) && !s.boxes.some((b) => Math.abs(b - c) < 3)) free.push(c)
  if (free.length) s.boxes.push(free[Math.floor(Math.random() * free.length)])
}
// Vật phẩm ngẫu nhiên; người đang thua (ít tiến độ nhất) dễ ra món tấn công hơn, người dẫn đầu dễ ra món phòng thủ hơn.
function randomItem(s, p) {
  const prog = (o) => o.pieces.reduce((t, q) => t + q + 1, 0)
  const sorted = [...s.players].sort((a, b) => prog(b) - prog(a))
  const lead = sorted[0] === p, last = sorted[sorted.length - 1] === p
  const w = Object.entries(ITEMS).map(([id, it]) => [id, it.w * (last && (id === 'bolt' || id === 'swap') ? 2 : 1) * (lead && (id === 'shield' || id === 'reroll') ? 2 : 1)])
  let r = Math.random() * w.reduce((t, [, x]) => t + x, 0)
  for (const [id, x] of w) { if ((r -= x) <= 0) return id }
  return 'reroll'
}

// Ngựa đang ở vòng ngoài (đối tượng của khiên / sét / đổi chỗ).
const parseKey = (s, key) => {
  const i = String(key || '').lastIndexOf(':')
  const o = s.players.find((x) => x.name === String(key).slice(0, i)), k = Number(String(key).slice(i + 1))
  return o && k >= 0 && k < 4 ? { o, k, q: o.pieces[k] } : null
}
const onTrack = (t) => t && t.q >= 0 && t.q <= LAST

function useItem(s, p, a) {
  if (!s.items) throw new Error('Ván này không bật vật phẩm')
  if (s.used) throw new Error('Mỗi lượt chỉ dùng 1 vật phẩm')
  // Chưa có ngựa nào ra khỏi chuồng thì chưa dùng vật phẩm (trừ Gieo lại: để gieo lại tìm số ra quân).
  const out = p.pieces.some((q) => q >= 0 && q < FINISH)
  const bag = s.inv[p.name]
  const idx = Number(a.use)
  const id = bag[idx]
  if (!id) throw new Error('Không có vật phẩm này')
  const it = ITEMS[id]
  if (!out && id !== 'reroll') throw new Error('Cần có ngựa ra khỏi chuồng mới dùng được vật phẩm')
  const done = (e, msg) => { bag.splice(idx, 1); s.used = true; event(s, { type: 'use', by: p.name, item: id, ...e }); log(s, msg ? [t('log.use', { n: p.name, item: itn(id) }), msg] : t('log.use', { n: p.name, item: itn(id) })) }
  if (id === 'reroll') {
    if (s.phase !== 'move' && s.phase !== 'stuck') throw new Error('Gieo xúc xắc trước rồi mới gieo lại được')
    done({}, t('log.u.reroll', { d: s.dice }))
    s.dice = 1 + Math.floor(Math.random() * 6)
    s.rolls++
    s.roller = p.name
    s.moved = null
    return afterRoll(s, p)
  }
  if (id === 'boots' || id === 'jump') {
    if (s.phase !== 'roll') throw new Error('Dùng trước khi gieo xúc xắc')
    if (id === 'boots') s.mod.boots = BOOTS; else s.mod.jump = true
    return done({}, id === 'boots' ? t('log.u.boots', { x: BOOTS }) : t('log.u.jump'))
  }
  // Khiên / Sét / Đổi chỗ thay cho lần đi: dùng xong là hết lượt.
  if (s.phase !== 'roll' && s.phase !== 'move') throw new Error('Chưa dùng được lúc này')
  const tg = parseKey(s, a.target)
  if (id === 'shield') {
    if (!tg || tg.o !== p || !onTrack(tg)) throw new Error('Chọn 1 ngựa của bạn đang ở vòng ngoài')
    s.shield[keyOf(p.name, tg.k)] = SHIELD_ROUNDS
    done({ key: keyOf(p.name, tg.k) }, t('log.u.shield'))
    return next(s)
  }
  if (id === 'bolt') {
    if (!tg || tg.o === p || !onTrack(tg)) throw new Error('Chọn 1 ngựa đối thủ đang ở vòng ngoài')
    const key = keyOf(tg.o.name, tg.k)
    // Ngựa có khiên: sét chỉ phá khiên, ngựa không bị choáng.
    if (shielded(s, tg.o.name, tg.k)) {
      delete s.shield[key]
      done({ key, victim: tg.o.name, broke: true }, t('log.u.broke', { o: tg.o.name }))
      return next(s)
    }
    s.stun[key] = STUN_TURNS
    done({ key, victim: tg.o.name }, t('log.u.bolt', { o: tg.o.name, x: STUN_TURNS }))
    return next(s)
  }
  if (id === 'swap') {
    const t2 = parseKey(s, a.target2)
    if (!tg || tg.o !== p || !onTrack(tg)) throw new Error('Chọn 1 ngựa của bạn đang ở vòng ngoài')
    if (!t2 || t2.o === p || !onTrack(t2)) throw new Error('Chọn 1 ngựa đối thủ đang ở vòng ngoài')
    if (shielded(s, t2.o.name, t2.k)) throw new Error('Ngựa đó đang có khiên')
    const cellA = trackIdx(p.seat, tg.q), cellB = trackIdx(t2.o.seat, t2.q)
    p.pieces[tg.k] = progOf(p.seat, cellB)
    t2.o.pieces[t2.k] = progOf(t2.o.seat, cellA)
    done({ key: keyOf(p.name, tg.k), key2: keyOf(t2.o.name, t2.k), victim: t2.o.name }, t('log.u.swap', { o: t2.o.name }))
    return next(s)
  }
  throw new Error('Vật phẩm chưa hỗ trợ')
}

// Máy dùng vật phẩm: đơn giản nhưng có lý.
function botItem(s, p) {
  const bag = s.inv[p.name]
  if (!bag.length) return null
  const at = (id) => bag.indexOf(id)
  const mine = [0, 1, 2, 3].filter((k) => p.pieces[k] >= 0 && p.pieces[k] <= LAST)
  const foes = []
  for (const o of s.players) if (o !== p) for (let k = 0; k < 4; k++) if (o.pieces[k] >= 0 && o.pieces[k] <= LAST && !shielded(s, o.name, k)) foes.push({ o, k, q: o.pieces[k] })
  if (s.phase === 'stuck' && at('reroll') >= 0) return { use: at('reroll') }
  if (!p.pieces.some((q) => q >= 0 && q < FINISH)) return null
  if (s.phase === 'move' && at('reroll') >= 0 && s.dice <= 2 && !LUCKY(s.dice) && Math.random() < 0.5) return { use: at('reroll') }
  if (s.phase !== 'roll') return null
  if (at('bolt') >= 0 && foes.length) {
    const f = foes.sort((a, b) => b.q - a.q)[0]
    if (f.q > 20) return { use: at('bolt'), target: keyOf(f.o.name, f.k) }
  }
  if (at('swap') >= 0 && mine.length && foes.length) {
    let best = null
    for (const k of mine) for (const f of foes) {
      const gain = progOf(p.seat, trackIdx(f.o.seat, f.q)) - p.pieces[k]
      if (gain > 12 && (!best || gain > best.gain)) best = { k, f, gain }
    }
    if (best) return { use: at('swap'), target: keyOf(p.name, best.k), target2: keyOf(best.f.o.name, best.f.k) }
  }
  if (at('shield') >= 0 && mine.length) {
    const k = mine.sort((a, b) => p.pieces[b] - p.pieces[a])[0]
    const cell = trackIdx(p.seat, p.pieces[k])
    const danger = foes.some((f) => { const d = (cell - trackIdx(f.o.seat, f.q) + TRACK) % TRACK; return d >= 1 && d <= 6 })
    if (danger && !shielded(s, p.name, k)) return { use: at('shield'), target: keyOf(p.name, k) }
  }
  if (at('boots') >= 0 && mine.length) return { use: at('boots') }
  if (at('jump') >= 0 && mine.some((k) => { for (let x = 1; x <= 6; x++) if (ownerAt(s, trackIdx(p.seat, p.pieces[k] + x))) return true; return false })) return { use: at('jump') }
  return null
}

function next(s) {
  // Hết lượt: ngựa bị choáng của người vừa đi bớt 1 lượt choáng; xoá Giày gió / Nhảy rào chưa dùng.
  const cur = s.players[s.turn]
  // Choáng: mỗi lượt của chủ ngựa trôi qua là bớt 1; hết thì đi lại được.
  if (s.stun) for (let k = 0; k < 4; k++) { const key = keyOf(cur.name, k); if (s.stun[key] && (s.stun[key] === true || --s.stun[key] <= 0)) delete s.stun[key] }
  s.turnNo = (s.turnNo || 0) + 1
  s.mod = { boots: 0, jump: false }
  s.used = false
  do { s.turn = (s.turn + 1) % s.players.length } while (s.finished.includes(s.players[s.turn].name))
  // Khiên: mỗi lần tới lượt chủ ngựa là bớt 1 vòng; hết vòng thì tắt (che trọn SHIELD_ROUNDS vòng lượt của đối thủ).
  const now = s.players[s.turn].name
  if (s.shield) for (const k of Object.keys(s.shield)) if (k.slice(0, k.lastIndexOf(':')) === now && --s.shield[k] <= 0) delete s.shield[k]
  s.phase = 'roll'; s.sixes = 0
}
export { NAMES as COLOR_NAMES }
