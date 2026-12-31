// Bàn chơi chung qua phòng ghé thăm của KuroCat (không đụng tới giao diện, để kiểm thử riêng được).
// Chủ phòng giữ ván thật và gieo xúc xắc; người khác chỉ gửi nước đi, nhận lại trạng thái.
// Trong gói tin chỉ dùng mã ghế p0..p3, không gửi tên hay câu chữ: tên lấy từ danh sách phòng trên từng máy.
import G from './engine.js'
import { t, hien } from './i18n.js'

export const NHIP = 2500 // cứ bấy lâu gửi lại trạng thái một lần, lỡ rớt gói thì tự khớp lại
export const HET_GIO = 45000 // tới lượt mà không đi thì máy đi hộ
export const VANG = 70000 // không thấy tín hiệu bấy lâu thì coi như vắng (cửa sổ ẩn bị hãm giờ tới 60 giây)
const MA = /^p[0-3]$/
const clone = (o) => JSON.parse(JSON.stringify(o))

// Đổi mọi mã ghế trong trạng thái (kể cả dạng "p1:2" và trong câu nhật ký) thành tên hiển thị.
export function doiTen(v, ten) {
  if (typeof v === 'string') return v.replace(/\bp[0-3]\b/g, (m) => ten[m] || m)
  if (Array.isArray(v)) return v.map((x) => doiTen(x, ten))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, doiTen(x, ten)]))
  return v
}
const nguoc = (a, ten) => {
  const r = { ...a }
  for (const k of ['target', 'target2']) if (typeof r[k] === 'string') {
    const i = r[k].lastIndexOf(':'), id = Object.keys(ten).find((x) => ten[x] === r[k].slice(0, i))
    r[k] = `${id}${r[k].slice(i)}`
  }
  return r
}

// Danh sách người trong phòng, gộp các kiểu dữ liệu khác nhau của app.
export function thanhVien(room) {
  if (!room) return []
  const self = room.self || {}, peer = room.peer || {}
  const chu = room.hostUid || (room.role === 'host' ? self.uid : peer.uid)
  const ds = Array.isArray(room.members) && room.members.length ? room.members : [self, peer].filter((x) => x.uid)
  return ds.filter((m) => m && m.uid).map((m, i) => {
    const them = m.uid === self.uid ? self : m.uid === peer.uid ? peer : {}
    return {
      uid: m.uid, ghe: Number.isInteger(m.seat) ? m.seat : i, nick: String(m.nick || them.nick || t('cc.meo')).replace(/:/g, ' ').slice(0, 24),
      avatar: m.avatarDataUrl || them.avatarDataUrl || '', chu: m.uid === chu, minh: m.uid === (room.selfUid || self.uid),
    }
  })
}

export function taoBan({ gui, bao, gio = Date.now }) {
  let room = null, tv = [], minh = null, laChu = false, chuUid = ''
  let mau = null // màu mình muốn
  let phongCho = { it: 1, go: 1, may: 2 } // vật phẩm, số ngựa phải về, số người chơi tối thiểu (máy lấp chỗ trống)
  let coMat = new Map() // uid -> { luc, mau } (chủ phòng theo dõi)
  let van = null // chủ phòng: { g, s, ghe: [{ id, uid, may, vang }], q, tu, luot }
  let nhan = null // khách: gói trạng thái mới nhất { g, q, ghe, v, luc }
  let cho = null // khách: gói phòng chờ mới nhất
  let soDi = 0
  const phien = Math.floor(gio() % 90000)
  const daNhan = new Map() // uid -> { k, n } chống nhận trùng nước đi
  let guiCuoi = -1e9, ngheChu = gio(), soVan = 0, thongBao = ''

  const uidCuaGhe = (gh) => tv.find((m) => m.ghe === gh)?.uid || null
  const gheCuaUid = (u) => tv.find((m) => m.uid === u)?.ghe ?? -1
  const tim = (u) => tv.find((m) => m.uid === u)
  const coMatKhong = (u) => u === minh?.uid || (!!tim(u) && coMat.has(u) && gio() - coMat.get(u).luc < VANG)

  // ---- Chủ phòng gửi
  function goiVan() {
    const s = van.s
    const v = G.view(s, s.players[s.turn].name)
    v.log = v.log.slice(-1)
    delete v.cheat
    if (v.over) v.over = { winners: v.over.winners, ranking: v.over.ranking }
    return { t: 's', g: van.g, q: van.q, p: van.ghe.map((x) => [x.id, x.uid ? gheCuaUid(x.uid) : -1, x.vang ? 1 : 0]), v }
  }
  const goiCho = () => ({ t: 'l', ...phongCho, m: tv.filter((m) => coMatKhong(m.uid)).map((m) => [m.ghe, mauCua(m.uid)]) })
  const phat = (uid) => { if (!laChu) return; if (!uid) guiCuoi = gio(); gui(van ? goiVan() : goiCho(), uid) }

  // Màu: ai chọn trước được trước, trùng thì để trống (vào ván tự nhận màu còn lại).
  function mauCua(uid) {
    const lay = new Set()
    for (const m of tv) {
      if (!coMatKhong(m.uid)) continue
      let c = m.uid === minh.uid ? mau : coMat.get(m.uid)?.mau
      if (!(c >= 0 && c <= 3) || lay.has(c)) c = -1
      if (m.uid === uid) return c
      if (c >= 0) lay.add(c)
    }
    return -1
  }

  function batDau() {
    if (!laChu) return false
    const nguoi = tv.filter((m) => coMatKhong(m.uid)).slice(0, 4)
    const tong = Math.max(2, nguoi.length, Math.min(4, phongCho.may))
    const ghe = Array.from({ length: tong }, (_, i) => ({ id: `p${i}`, uid: nguoi[i]?.uid || null, vang: false }))
    const uu = ghe.map((x) => { const c = x.uid ? mauCua(x.uid) : -1; return c >= 0 ? c : null })
    const s = G.create(ghe.map((x) => x.id), { items: !!phongCho.it, goal: phongCho.go }, uu)
    van = { g: ++soVan + (gio() % 1000) * 100, s, ghe, q: 1, tu: gio(), luot: s.turnNo, mayDi: gio(), hetGio: false }
    daNhan.clear(); phat(); bao()
    return true
  }

  function ghiNhan(laNguoi) {
    van.q++
    if (van.s.turnNo !== van.luot) { van.luot = van.s.turnNo; van.hetGio = false; van.tu = gio() } else if (laNguoi) van.tu = gio()
    van.mayDi = gio()
    phat(); bao()
  }

  function di(uid, a) {
    if (!van || van.s.over) return 'Ván đã xong'
    const x = van.ghe.find((y) => y.uid === uid)
    if (!x) return 'Bạn không ở trong ván này'
    x.vang = false
    try { G.act(van.s, x.id, a) } catch (e) { return e.message }
    ghiNhan(true)
    return ''
  }

  function mayDi() {
    const s = van.s, id = s.players[s.turn].name
    let a = null
    try { a = G.bot(s, id) } catch { /* lùi về nước đơn giản bên dưới */ }
    try { G.act(s, id, a) } catch { try { G.act(s, id, s.phase === 'roll' ? { roll: true } : s.phase === 'stuck' ? { pass: true } : { move: G.view(s, id).movable[0] }) } catch { return } }
    ghiNhan(false)
  }

  // Gọi đều đặn (mỗi ~300 ms) và mỗi khi có tin tới.
  function nhip() {
    const n = gio()
    if (!room || !minh) return
    if (laChu) {
      if (van) {
        for (const x of van.ghe) if (x.uid && !x.vang && !coMatKhong(x.uid)) { x.vang = true; van.q++; bao() }
        const s = van.s
        if (!s.over) {
          const x = van.ghe.find((y) => y.id === s.players[s.turn].name)
          if (!van.hetGio && x.uid && n - van.tu > HET_GIO) van.hetGio = true
          if ((!x.uid || x.vang || van.hetGio) && n - van.mayDi >= G.botDelay) mayDi()
        }
      }
      if (n - guiCuoi >= NHIP) phat()
    } else {
      if (n - guiCuoi >= NHIP) chao()
      if (nhan && n - ngheChu > VANG) { nhan = null; cho = null; thongBao = 'tb.matchu'; bao() }
    }
  }
  const chao = () => { guiCuoi = gio(); gui({ t: 'h', c: mau ?? -1, g: nhan?.g || 0, q: nhan?.q || 0 }, chuUid) }

  function nhanTin(m, tu) {
    if (!m || typeof m !== 'object' || !room) return
    const uid = tu?.fromUid || (tv.length === 2 ? tv.find((x) => !x.minh)?.uid : '')
    if (!uid || uid === minh?.uid || !tim(uid)) return
    if (laChu) {
      if (m.t === 'b') { coMat.delete(uid); nhip(); phat(); bao(); return }
      if (m.t !== 'h' && m.t !== 'a') return
      const cu = coMat.get(uid)
      coMat.set(uid, { luc: gio(), mau: m.t === 'h' ? m.c : cu?.mau ?? -1 })
      if (m.t === 'h') {
        const x = van?.ghe.find((y) => y.uid === uid)
        if (x?.vang) { x.vang = false; ghiNhan(true) } else if (van ? m.g !== van.g || m.q !== van.q : !cu || cu.mau !== m.c) { van ? phat(uid) : phat() }
        if (!cu || cu.mau !== m.c) bao()
      } else if (van && m.g === van.g && m.a && typeof m.a === 'object') {
        const d = daNhan.get(uid)
        if (d && d.k === m.k && m.n <= d.n) return
        daNhan.set(uid, { k: m.k, n: m.n })
        const a = {}
        if (m.a.roll) a.roll = true
        else if (m.a.pass) a.pass = true
        else if (Number.isInteger(m.a.move)) a.move = m.a.move
        else if (Number.isInteger(m.a.use)) { a.use = m.a.use; for (const k of ['target', 'target2']) if (/^p[0-3]:[0-3]$/.test(m.a[k] || '')) a[k] = m.a[k] } else return
        if (di(uid, a)) phat(uid) // nước không hợp lệ: gửi lại trạng thái đúng cho người đó
      }
      return
    }
    if (uid !== chuUid) return // chỉ tin chủ phòng
    if (m.t === 'l') { ngheChu = gio(); nhan = null; cho = m; thongBao = ''; bao() }
    if (m.t === 's' && m.v && Array.isArray(m.p)) {
      ngheChu = gio(); thongBao = ''
      if (nhan && nhan.g === m.g && m.q <= nhan.q) return
      if (!m.v.players?.every((p) => MA.test(p.name) && p.pieces?.length === 4)) return
      nhan = m; bao()
    }
  }

  function doiPhong(r) {
    const cuPhong = room?.roomId, cuChu = chuUid
    room = r || null
    tv = thanhVien(room)
    minh = tv.find((m) => m.minh) || null
    chuUid = tv.find((m) => m.chu)?.uid || ''
    laChu = !!minh && minh.uid === chuUid
    if (!room || room.roomId !== cuPhong || cuChu !== chuUid) {
      const dangChoi = !!(van || nhan)
      van = null; nhan = null; cho = null; coMat = new Map(); guiCuoi = -1e9; ngheChu = gio()
      thongBao = dangChoi ? (room ? 'tb.churoi' : 'tb.roi') : ''
    }
    nhip(); bao()
  }

  function xem() {
    const goi = laChu ? van && clone(goiVan()) : nhan && clone(nhan)
    const kq = {
      phong: room && { ma: room.roomCode || '', tv: tv.map((m) => ({ ...m, coMat: laChu ? coMatKhong(m.uid) : m.minh || m.chu || !!cho?.m?.some((x) => x[0] === m.ghe) || !!nhan, mau: laChu ? mauCua(m.uid) : cho?.m?.find((x) => x[0] === m.ghe)?.[1] ?? (m.minh ? mau ?? -1 : -1) })) },
      laChu, chuDaMo: laChu || !!cho || !!nhan, tuyChon: laChu ? phongCho : cho ? { it: cho.it, go: cho.go, may: cho.may } : null, thongBao, view: null, table: null, me: null, mauMinh: mau,
    }
    if (!goi) return kq
    const ten = {}, dung = new Set(), may = [...t('bots')]
    for (const [id, gh] of goi.p) {
      const uid = gh >= 0 ? uidCuaGhe(gh) : null, m = uid && tim(uid)
      let n = m ? (m.minh ? t('you') : m.nick) : gh >= 0 ? t('cc.daroi') : may.shift()
      const goc = n; for (let i = 2; dung.has(n); i++) n = `${goc} ${i}`
      dung.add(n); ten[id] = n
      if (m?.minh) kq.me = n
    }
    kq.ten = ten
    const v = doiTen(goi.v, ten)
    v.log = (v.log || []).map(hien)
    for (const p of v.players) {
      const g = goi.p.find((x) => ten[x[0]] === p.name)
      const m = g[1] >= 0 && tim(uidCuaGhe(g[1]))
      if (m?.avatar) p.avatar = m.avatar
      p.vang = !!g[2]
    }
    if (v.turn !== kq.me) v.movable = []
    if (v.over) v.over.text = t('win.other', { n: v.over.winners[0] })
    kq.view = v; kq.g = goi.g
    kq.table = { players: v.players.map((p) => ({ name: p.name, bot: goi.p.find((x) => ten[x[0]] === p.name)[1] < 0 })), started: true, over: v.over }
    return kq
  }

  return {
    doiPhong, nhanTin, nhip, xem, batDau,
    act(a) {
      const x = xem()
      if (!x.view) return ''
      const b = nguoc(a, x.ten)
      if (laChu) return di(minh.uid, b)
      gui({ t: 'a', g: nhan.g, k: phien, n: ++soDi, a: b }, chuUid)
      return ''
    },
    chonMau(c) { mau = c; if (laChu) phat(); else if (room) chao(); bao() },
    datTuyChon(o) { if (!laChu || van) return; phongCho = { ...phongCho, ...o }; phat(); bao() },
    veCho() { if (!laChu) return; van = null; phat(); bao() }, // chủ phòng: xong ván, về phòng chờ
    roi() { if (room && !laChu) gui({ t: 'b' }, chuUid) },
    _van: () => van,
  }
}
