import { H } from './hinh.js'
import { kho } from './kho.js'
// Cờ cá ngựa (giao diện theo thiết kế của người dùng): bàn nghiêng 3D xoay hình thoi, màu của mình luôn ở dưới,
// quân ngựa đứng, đi từng ô; xúc xắc 3D lăn ở giữa; nút ĐỔ bật ra giữa màn hình khi tới lượt.
import { createPortal } from 'react-dom'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { unlockSfx, isMuted, setMuted, getVolumes, setVolumes, S } from './sfx.js'
import { t, getLang, NGON_NGU } from './i18n.js'

// Bàn cờ là ảnh người dùng thiết kế (public./ludo/ban-co-3.webp, nhìn từ trên xuống, 900x900).
// Toạ độ các ô đo trên ảnh gốc 1024px rồi đổi ra % của ảnh đã cắt. Ô giữa (cúp) rộng gấp đôi ô thường.
const GX = (c) => (c <= 6 ? 114 + 52.3 * c : c === 7 ? 506 : 582 + 52.7 * (c - 8))
const GY = (r) => (r <= 6 ? 125 + 52.4 * r : r === 7 ? 513 : 586 + 53 * (r - 8))
const PX = (x) => ((x - 58) / 906) * 100
const PY = (y) => ((y - 64) / 900) * 100
const cell = ([c, r]) => [PX(GX(c)), PY(GY(r))]

// 56 ô vòng ngoài theo chiều NGƯỢC kim đồng hồ, bắt đầu từ ô xuất phát của Đỏ (cột, hàng).
const TRACK = [
  ...[0, 1, 2, 3, 4, 5, 6].map((x) => [x, 8]), ...[9, 10, 11, 12, 13, 14].map((y) => [6, y]), [7, 14],
  ...[14, 13, 12, 11, 10, 9].map((y) => [8, y]), ...[8, 9, 10, 11, 12, 13, 14].map((x) => [x, 8]), [14, 7],
  ...[14, 13, 12, 11, 10, 9, 8].map((x) => [x, 6]), ...[5, 4, 3, 2, 1, 0].map((y) => [8, y]), [7, 0],
  ...[0, 1, 2, 3, 4, 5].map((y) => [6, y]), ...[6, 5, 4, 3, 2, 1, 0].map((x) => [x, 6]), [0, 7],
].map(cell)
// Đường về chuồng số 1–6 của từng chỗ ngồi: 0 Đỏ (trái), 1 Xanh dương (dưới), 2 Vàng (phải), 3 Xanh lá (trên).
const HOME = [
  [1, 2, 3, 4, 5, 6].map((x) => [x, 7]),
  [13, 12, 11, 10, 9, 8].map((y) => [7, y]),
  [13, 12, 11, 10, 9, 8].map((x) => [x, 7]),
  [1, 2, 3, 4, 5, 6].map((y) => [7, y]),
].map((l) => l.map(cell))
const YARD = [[238, 780], [775, 780], [775, 242], [238, 242]].map(([x, y]) => [PX(x), PY(y)])
const FIN = [[-2.4, 0], [0, 2.4], [2.4, 0], [0, -2.4]].map(([dx, dy]) => [PX(506) + dx, PY(513) + dy])
export const COL = ['#e5383b', '#1e7ae0', '#f5b800', '#2fb344']
export const DARK = ['#9d0208', '#0d4ea6', '#b07d00', '#1b7a2c']
const LIGHT = ['#ffd6d6', '#d0ebff', '#fff3bf', '#d3f9d8']
const TILT = 52
// Chiều cao hình ngựa (% ô quân, khớp .l3-stand height) và tâm đế ngựa nằm cách đáy hình 11.8% chiều cao (đo trên bộ ngựa mới).
const HORSE_H = 205
const SPRITE = ['red', 'blue', 'yellow', 'green']
const STEP_MS = 280
const KICK_HIT = 570 // từ lúc bắt đầu cú nhảy-sút tới lúc chân sút trúng (khớp KICK_HIT ở Ludo3D)
export const LAST = 55, FINISH = 62
// Hướng nhìn trên màn hình khi đi từ ô a sang ô b (bàn đã xoay angle độ).
function facing(a, b, angle, prev) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return prev
  const r = (angle * Math.PI) / 180
  const sx = dx * Math.cos(r) - dy * Math.sin(r), sy = dx * Math.sin(r) + dy * Math.cos(r)
  if (Math.abs(sx) < 0.05) return sy > 0 ? (prev?.[1] === 'r' ? 'dr' : 'dl') : (prev?.[1] === 'r' ? 'ur' : 'ul')
  return (sy > 0.05 ? 'd' : sy < -0.05 ? 'u' : (prev?.[0] || 'd')) + (sx < 0 ? 'l' : 'r')
}

// Vị trí (% bàn cờ) của quân thứ k khi đang ở tiến độ p.
export function posOf(seat, p, k) {
  if (p < 0) return YARD[seat] // trong chuồng: 1 ngựa đại diện ở giữa
  if (p <= LAST) return TRACK[(seat * 14 + p) % 56]
  if (p < FINISH) return HOME[seat][p - LAST - 1]
  return FIN[seat]
}

// Vật phẩm (khớp server/mini/games/ludo.js). need: cần chọn mục tiêu — 'own' ngựa mình, 'foe' ngựa đối thủ (ở vòng ngoài).
export const ITEMS = {
  reroll: { when: 'move' },
  boots: { when: 'roll' },
  jump: { when: 'roll' },
  shield: { when: 'any', need: ['own'] },
  bolt: { when: 'any', need: ['foe'] },
  swap: { when: 'any', need: ['own', 'foe'] },
}
const itName = (id) => t('item.' + id)
const itTip = (id) => t('tip.' + id)

// Icon vật phẩm người dùng vẽ (public./ludo/items/<id>.webp)
const itemImg = (id) => H('items/' + id)
if (typeof window !== 'undefined') for (const id of ['reroll', 'boots', 'jump', 'shield', 'bolt', 'swap']) { const i = new Image(); i.src = itemImg(id) }
const ItemIcon = ({ id, className }) => <img className={className || 'l3-ii'} src={itemImg(id)} alt={ITEMS[id] ? itName(id) : ''} draggable="false" />

const sfx = S

function Horse({ color, dark, flat }) {
  const id = `g${color.slice(1)}${flat ? 'f' : ''}`
  return (
    <svg viewBox="0 0 60 84" className="l3-horse-svg">
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={flat ? 0 : 0.55} /><stop offset=".35" stopColor={color} /><stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {!flat && <ellipse cx="30" cy="79" rx="21" ry="5" fill="rgba(0,0,0,.35)" />}
      {!flat && <path d="M10 78c0-4 3-7 8-8h24c5 1 8 4 8 8z" fill={`url(#${id})`} stroke={dark} strokeWidth="2" />}
      {!flat && <path d="M15 70c1-3 3-5 6-6h18c3 1 5 3 6 6z" fill={`url(#${id})`} stroke={dark} strokeWidth="2" />}
      <path d="M17 64h28l-3-9c5-5 8-12 6-21l-3-12c-2-8-8-13-16-14l-3-6-3 7c-6 3-10 8-13 14l-6 11c-2 4 1 7 4 6l8-2 5-5c1 5-2 10-6 15l-3 7z"
        fill={flat ? color : `url(#${id})`} opacity={flat ? 0.28 : 1} stroke={flat ? 'none' : dark} strokeWidth="2.2" strokeLinejoin="round" />
      {!flat && <path d="M23 16c-4 3-7 7-9 12" stroke="rgba(255,255,255,.6)" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {!flat && <circle cx="27" cy="19" r="2.2" fill={dark} />}
      {!flat && <path d="M30 9c3 1 7 4 9 8" stroke={dark} strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  )
}

function _MiniDie({ n, blue }) {
  const pips = { 3: [0, 4, 8], 5: [0, 2, 4, 6, 8] }[n]
  return <i className={`l3-mini-die ${blue ? 'blue' : ''}`}>{Array.from({ length: 9 }, (_, i) => <b key={i} className={pips.includes(i) ? 'on' : ''} />)}</i>
}

// Xúc xắc dùng 6 hình người dùng vẽ (mặt trên = số ra được). Lúc lăn đổi mặt liên tục + xoay.
const DICE_IMG = (n) => ''
function DiceImg({ value, rolling }) {
  const [f, setF] = useState(value || 1)
  useEffect(() => {
    if (!rolling) return
    const t = setInterval(() => setF((x) => (x % 6) + 1 + (Math.random() < 0.5 ? 1 : 0) || 1), 85)
    return () => clearInterval(t)
  }, [rolling])
  const n = rolling ? ((f - 1) % 6) + 1 : value
  return <img className={`l3-dimg ${rolling ? 'rolling' : 'still'}`} src={DICE_IMG(n)} alt={`${value}`} draggable="false" />
}

function Dice({ value, rolling, size = 74 }) {
  const rot = { 1: 'rotateX(0deg) rotateY(0deg)', 2: 'rotateY(-90deg)', 3: 'rotateX(-90deg)', 4: 'rotateX(90deg)', 5: 'rotateY(90deg)', 6: 'rotateY(180deg)' }
  const pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
  const faces = [[1, 'translateZ(var(--h))'], [6, 'rotateY(180deg) translateZ(var(--h))'], [2, 'rotateY(90deg) translateZ(var(--h))'], [5, 'rotateY(-90deg) translateZ(var(--h))'], [3, 'rotateX(90deg) translateZ(var(--h))'], [4, 'rotateX(-90deg) translateZ(var(--h))']]
  return (
    <div className="l3-dice" style={{ '--s': `${size}px`, '--h': `${size / 2}px` }}>
      <div className={`l3-cube ${rolling ? 'rolling' : ''}`} style={rolling ? undefined : { transform: `rotateX(-24deg) rotateY(-34deg) ${rot[value] || rot[1]}` }}>
        {faces.map(([n, tr]) => (
          <div key={n} className="l3-face" style={{ transform: tr }}>
            {Array.from({ length: 9 }, (_, i) => <i key={i} className={pips[n].includes(i) ? (n === 1 ? 'on red' : 'on') : ''} />)}
          </div>
        ))}
      </div>
    </div>
  )
}

// Bàn 3D thật (mặc định) tải riêng khi bật, để ai không dùng thì không phải tải three.js.
const Board3D = lazy(() => import('./Ludo3D.jsx'))
const readFlag = (k, d) => { try { const v = kho.getItem(k); return v === null ? d : v === '1' } catch { return d } }
const saveFlag = (k, v) => { try { kho.setItem(k, v ? '1' : '0') } catch {} }

// Tên trò: tiếng Việt và tiếng Anh có logo vẽ sẵn, tiếng Trung viết bằng chữ.
export const Logo = () => (getLang() === 'zh' ? <span className="ccn-title-zh">赛马棋 <em>3D</em></span> : <img src={H(getLang() === 'vi' ? 'logo-3d' : 'logo-3d-en')} alt={t('title')} />)

export function Immersive({ view, table, me, act, playing, onExit, openRules, emotes = [], hud, onLang }) {
  const [muted, setMutedUI] = useState(isMuted)
  const [emoOpen, setEmoOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [vols, setVols] = useState(getVolumes)
  // Bàn 3D luôn bật, không kiểu pixel (bàn 2.5D cũ vẫn giữ trong code phòng khi cần quay lại).
  const v2 = true, pixel = false
  // Góc nhìn bàn 3D (chỉnh trong Cài đặt): khoá xoay, nghiêng / từ trên, về góc ban đầu.
  const [locked, setLocked] = useState(() => readFlag('aecg-ludo-lock', false))
  const [camView, setCamView] = useState(() => { try { return kho.getItem('aecg-ludo-view') || 'tilt' } catch { return 'tilt' } })
  const [resetKey, setResetKey] = useState(0)
  // Voice theo bàn: mặc định bật khi vào phòng, tắt trong Cài đặt (nhớ trên máy).
  const tv = { on: false, talking: new Set(), inVoice: new Set(), muted: true }
  const [aim, setAim] = useState(null) // đang chọn mục tiêu cho vật phẩm: { idx, id, picks: [key] }
  const changeVol = (k, v) => { setVolumes({ [k]: v }); setVols(getVolumes()); unlockSfx() }
  const players = view?.players || table?.players.map((p, i, all) => ({ name: p.name, seat: p.pref ?? (all.length === 2 ? [0, 2][i] : i), pieces: [-1, -1, -1, -1] })) || []
  const mine = players.find((p) => p.name === me)
  const mySeat = mine?.seat ?? 0
  const angle = -45 + 90 * mySeat
  // Mép đáy hình ngựa đang ở tâm ô, còn tâm đế cao hơn ~7% chiều cao hình. Dời ngựa trên mặt bàn về phía người xem
  // (hướng "xuống" trên màn hình) một đoạn tương ứng để tâm đế trùng tâm ô mà không chui xuống dưới mặt bàn.
  // Hướng mặt ngựa luôn suy ra từ vị trí trên đường đi (không phụ thuộc lịch sử, tải lại trang vẫn đúng):
  // đang nhảy thì nhìn theo bước vừa nhảy, đứng yên thì nhìn về ô sẽ đi tiếp, trong chuồng thì nhìn về ô xuất phát.
  const faceOf = (seat, p, k, moving) => {
    const dir = (a, b) => facing(posOf(seat, a, k), posOf(seat, b, k), angle, 'dl')
    if (p < 0) return dir(-1, 0)
    if (p >= FINISH || (moving && p > 0)) return dir(p - 1, p)
    return dir(p, p + 1)
  }
  const BASE_SHIFT = (0.118 * HORSE_H) / Math.cos((TILT * Math.PI) / 180) // % kích thước ô quân
  const BASE_OX = BASE_SHIFT * Math.sin((angle * Math.PI) / 180), BASE_OY = BASE_SHIFT * Math.cos((angle * Math.PI) / 180)

  // ----- Xúc xắc: ném từ góc người gieo ra bàn (2.5D), lăn ~1.1s, dừng đúng mặt 1 giây rồi ngựa mới đi.
  const slotOf = (p) => (p.name === me ? 'bl' : ['bl', 'br', 'tr', 'tl'][(p.seat - mySeat + 4) % 4])
  const FROM = { bl: [-1, 1], tl: [-1, -1], tr: [1, -1], br: [1, 1] }
  const [thr, setThr] = useState(null) // { id, from, land, phase: 'fly' | 'land' }
  const holdUntil = useRef(0)
  const [, setTick] = useState(0)
  const lastRoll = useRef(null)
  const preRoll = useRef(0) // lúc mình bấm ĐỔ (xúc xắc lăn ngay, không đợi máy chủ trả lời)
  const preRollGiveUp = useRef(0)
  useEffect(() => {
    if (!view) return
    if (lastRoll.current === null) { lastRoll.current = view.rollId; return }
    if (view.rollId === lastRoll.current) return
    lastRoll.current = view.rollId
    // Mình vừa bấm ĐỔ và xúc xắc đã lăn sẵn (xem roll()): giữ nguyên cú ném, chỉ chốt mặt và cho đáp sớm nhất có thể.
    if (preRoll.current && view.roller === me) {
      const elapsed = Date.now() - preRoll.current
      preRoll.current = 0
      clearTimeout(preRollGiveUp.current)
      const landIn = Math.max(300, 1100 - elapsed)
      setThr((x) => x && { ...x, pending: false })
      holdUntil.current = Date.now() + landIn + 1000
      const t1 = setTimeout(() => { setThr((x) => x && { ...x, phase: 'land' }); sfx.land() }, landIn)
      const t2 = setTimeout(() => setTick((x) => x + 1), landIn + 1050)
      return () => { clearTimeout(t1); clearTimeout(t2) }
    }
    const roller = players.find((p) => p.name === view.roller)
    const from = FROM[roller ? slotOf(roller) : 'bl']
    // Đo tâm thật của bàn cờ trên màn hình (chỗ cúp) để xúc xắc đáp đúng giữa bàn trên mọi cỡ màn hình.
    const sr = stageRef.current?.getBoundingClientRect(), bb = boardRef.current?.getBoundingClientRect()
    const land = sr && bb ? [Math.round(bb.left + bb.width / 2 - sr.left), Math.round(bb.top + bb.height / 2 - sr.top) - 14] : [sr ? sr.width / 2 : 0, sr ? sr.height * 0.46 : 0]
    setThr({ id: view.rollId, from, land, phase: 'fly' })
    sfx.roll()
    holdUntil.current = Date.now() + 2100
    const t1 = setTimeout(() => { setThr((x) => x && { ...x, phase: 'land' }); sfx.land() }, 1100)
    const t2 = setTimeout(() => setTick((x) => x + 1), 2150)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [view?.rollId])
  const flying = thr?.phase === 'fly'
  const holding = flying || Date.now() < holdUntil.current
  const rolling = holding

  // ----- Quân đi từng ô: vị trí hiển thị tiến dần tới vị trí thật.
  const [disp, setDisp] = useState({})
  const face = useRef({})
  const target = useMemo(() => {
    const m = {}
    for (const p of players) p.pieces.forEach((q, k) => { m[`${p.name}:${k}`] = q })
    return m
  }, [view])
  // ----- Cảnh đá ngựa: ngựa đá lấy đà rồi sút (kick) → ngựa bị đá văng lăn lộn, nằm dài rồi mờ (hit/fly, vẽ ở bàn 3D).
  const [kick, setKick] = useState({}) // key -> 'kick' | 'hit' | 'fly'
  const kickRef = useRef({})
  const pendingKick = useRef(null) // ngựa đang lấy đà đá (đợi bước nhảy cuối)
  const [bursts, setBursts] = useState([])
  const stageRef = useRef(null)
  const boardRef = useRef(null)
  // Ngựa đá nhảy từ ô trước sang ô đối phương: giữa đường khựng lại gồng người ra sau (chậm, như máy bắn đá),
  // rồi sút mạnh dứt khoát; bàn 3D cho ngựa bị đá văng ra ở mốc KICK_HIT. Không biết ai đá thì diễn luôn tại chỗ.
  const startKick = (victims, atk = null, land = null) => {
    if (!atk) atk = view?.moved ? `${view.moved.name}:${view.moved.k}` : null
    const st = {}
    for (const v of victims) { kickRef.current[v] = 'hit'; st[v] = 'hit' }
    if (atk) st[atk] = 'kick'
    setKick((k) => ({ ...k, ...st }))
    if (land !== null) setDisp((d) => ({ ...d, [atk]: land })) // bắt đầu cú nhảy-sút
    setTimeout(() => sfx.capture(), KICK_HIT)
    setTimeout(() => {
      setDisp((d) => { const n = { ...d }; for (const v of victims) n[v] = -1; return n })
      setKick((k) => { const n = { ...k }; for (const v of victims) n[v] = 'fly'; if (atk) delete n[atk]; return n })
      pendingKick.current = null
    }, KICK_HIT + 250)
    setTimeout(() => {
      setKick((k) => { const n = { ...k }; for (const v of victims) delete n[v]; return n })
      for (const v of victims) delete kickRef.current[v]
    }, KICK_HIT + 1500) // ngựa bị đá vẫn nằm trên bàn mờ dần sau mốc này (bàn 3D tự lo), ván chơi đi tiếp được
  }
  const kicking = Object.keys(kick).length > 0 || Object.keys(target).some((k) => target[k] < 0 && disp[k] >= 0)
  const stepping = kicking || Object.keys(target).some((k) => disp[k] !== undefined && target[k] > disp[k] && disp[k] >= 0)
  useEffect(() => {
    const t = setTimeout(() => {
      setDisp((d) => {
        const n = { ...d }
        let moving = false
        for (const k of Object.keys(target)) {
          const want = target[k], cur = n[k]
          if (cur === undefined) { n[k] = want; continue }
          const [pn, kk] = k.split(':')
          const seat = players.find((p) => p.name === pn)?.seat ?? 0
          const turnTo = (from, to) => { face.current[k] = facing(posOf(seat, from, +kk), posOf(seat, to, +kk), angle, face.current[k]) }
          // Bước nhảy cuối vào ô có ngựa đối phương sắp bị đá: thay bằng cú nhảy-sút (xem startKick).
          const next = want > cur && cur >= 0 ? cur + 1 : want === 0 && cur < 0 ? 0 : null
          if (next !== null && next === want && view?.moved && k === `${view.moved.name}:${view.moved.k}`) {
            if (pendingKick.current === k) { moving = true; continue }
            const dest = posOf(seat, want, +kk)
            const victims = Object.keys(target).filter((v) => {
              if (v === k || target[v] >= 0 || n[v] === undefined || n[v] < 0 || kickRef.current[v]) return false
              const [vn, vk] = v.split(':')
              const vs = players.find((p) => p.name === vn)?.seat ?? 0
              const pos = posOf(vs, n[v], +vk)
              return Math.abs(pos[0] - dest[0]) + Math.abs(pos[1] - dest[1]) < 0.5
            })
            if (victims.length) {
              turnTo(cur, want)
              pendingKick.current = k
              moving = true
              setTimeout(() => startKick(victims, k, want), 0)
              continue
            }
          }
          if (want > cur && cur >= 0) { turnTo(cur, cur + 1); n[k] = cur + 1; moving = true; if (n[k] === FINISH) sfx.home(); else if (n[k] > LAST) sfx.lane(); else sfx.step() }
          else if (want === 0 && cur < 0) { turnTo(cur, 0); n[k] = 0; moving = true; sfx.step() }
          else if (want >= 0 && cur >= 0 && want < cur) { n[k] = want } // bị kéo lùi / đổi chỗ: bay thẳng tới
        }
        // Bị đá về chuồng: đợi quân kia đi xong mới diễn cảnh đá (xem startKick).
        if (!moving) {
          const victims = Object.keys(target).filter((k) => target[k] < 0 && n[k] >= 0 && !kickRef.current[k])
          if (victims.length) setTimeout(() => startKick(victims), 0)
        }
        for (const k of Object.keys(n)) if (!(k in target)) delete n[k]
        // Không đổi gì thì giữ nguyên (không bắt cả giao diện vẽ lại mỗi 0.28 giây cho máy yếu đỡ nặng).
        const same = Object.keys(n).length === Object.keys(d).length && Object.keys(n).every((k) => n[k] === d[k])
        return same ? d : n
      })
    }, Math.max(0, holdUntil.current - Date.now()) + STEP_MS)
    return () => clearTimeout(t)
  }, [target, disp, thr])

  // ----- Chuông báo tới lượt mình, nhạc thắng.
  const myTurn = playing && view?.turn === me
  const rerollSel = aim?.id === 'reroll' && myTurn && (view.phase === 'move' || view.phase === 'stuck') && !rolling && !stepping
  const canRoll = (myTurn && view.phase === 'roll' && !rolling && !stepping) || rerollSel
  useEffect(() => { if (canRoll) sfx.turn() }, [canRoll, view?.rollId])
  useEffect(() => { if (view?.over) sfx.win() }, [!!view?.over])
  // Tiếng vào trận khi ván bắt đầu; mở khoá âm thanh ngay từ lần chạm đầu tiên (kể cả nút Bắt đầu ở phòng chờ).
  useEffect(() => { window.addEventListener('pointerdown', unlockSfx); return () => window.removeEventListener('pointerdown', unlockSfx) }, [])
  // Nhạc nền chỉ phát khi đang trong trận (phòng chờ thì im), về phòng chờ hoặc rời trang thì tắt.
  const wasPlaying = useRef(false)
  useEffect(() => { if (playing && !wasPlaying.current) sfx.start(); wasPlaying.current = !!playing }, [playing])

  // Bấm ĐỔ: hạt sao / chấm / tia sáng toả ra từ tâm nút (vẽ ở lớp riêng vì nút biến mất ngay sau khi bấm).
  const [sparks, setSparks] = useState([])
  const roll = (e) => {
    unlockSfx()
    const sr = stageRef.current?.getBoundingClientRect(), br = e?.currentTarget?.getBoundingClientRect()
    if (sr && br) {
      const COLS = ['#ffe066', '#ffd43b', '#ff922b', '#fff', '#ffa94d', '#fff3bf']
      const id = Math.random()
      const parts = Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3, d = 70 + Math.random() * 90
        return { dx: Math.cos(a) * d, dy: Math.sin(a) * d - 20, c: COLS[i % COLS.length], k: ['★', '●', '✦', '▬'][i % 4], s: 0.7 + Math.random() * 0.8, r: Math.round(a * 57.3) }
      })
      const b = { id, x: br.left - sr.left + br.width / 2, y: br.top - sr.top + br.height / 2, parts }
      setSparks((l) => [...l, b])
      setTimeout(() => setSparks((l) => l.filter((x) => x.id !== id)), 900)
    }
    if (aim && aim.id === 'reroll') { act({ use: aim.idx }); setAim(null); startPreRoll(); return }
    if (aim && (aim.id === 'boots' || aim.id === 'jump')) { act({ use: aim.idx }); setAim(null) }
    act({ roll: true })
    startPreRoll()
  }
  // Xúc xắc lăn ngay lúc bấm (mạng qua đường hầm mất ~0.2–0.5 giây mới có kết quả); có kết quả thì mới chốt mặt.
  const startPreRoll = () => {
    preRoll.current = Date.now()
    setThr({ id: `pre${Date.now()}`, from: FROM.bl, land: [0, 0], phase: 'fly', pending: true })
    sfx.roll()
    holdUntil.current = Date.now() + 4000
    clearTimeout(preRollGiveUp.current)
    // Máy chủ không nhận (lỗi mạng...) thì thôi, cất xúc xắc.
    preRollGiveUp.current = setTimeout(() => { if (preRoll.current) { preRoll.current = 0; setThr(null); holdUntil.current = 0; setTick((x) => x + 1) } }, 3000)
  }
  const showMovable = myTurn && view.phase === 'move' && !rolling && !stepping && !aim

  // ----- Vật phẩm
  const myBag = mine?.inv || []
  const canUseNow = (id) => {
    if (!view?.items || !myTurn || view.used || rolling || stepping) return false
    // Chưa có ngựa ra khỏi chuồng thì chỉ Gieo lại dùng được.
    if (id !== 'reroll' && !(mine?.pieces || []).some((q) => q >= 0 && q < FINISH)) return false
    const w = ITEMS[id]?.when
    return w === 'roll' ? view.phase === 'roll' : w === 'move' ? view.phase === 'move' || view.phase === 'stuck' : view.phase === 'roll' || view.phase === 'move'
  }
  const onTrackKey = (key) => { const [n, k] = [key.slice(0, key.lastIndexOf(':')), +key.slice(key.lastIndexOf(':') + 1)]; const p = players.find((x) => x.name === n); const q = p?.pieces[k]; return { p, k, ok: q >= 0 && q <= LAST } }
  const startUse = (idx) => {
    unlockSfx()
    const id = myBag[idx], it = ITEMS[id]
    if (aim?.idx === idx) { setAim(null); return } // bấm lại lần nữa: bỏ chọn
    if (!it || !canUseNow(id)) return
    // Chọn món (viền vàng sáng). Món cần mục tiêu: chạm ngựa trên bàn. Giày gió / Nhảy rào: dùng khi bấm ĐỔ.
    // Gieo lại: nút ĐỔ hiện lại, bấm là gieo lại.
    setAim({ idx, id, picks: [] })
  }
  // Chạm ngựa khi đang chọn mục tiêu
  const aimOk = (key) => {
    if (!aim) return false
    const t = onTrackKey(key)
    if (!t.ok) return false
    const want = ITEMS[aim.id].need[aim.picks.length]
    if (want === 'own') return t.p?.name === me
    return t.p && t.p.name !== me && (aim.id === 'bolt' || !(view.shield || []).includes(key))
  }
  const aimPick = (key) => {
    if (!aimOk(key)) return
    const picks = [...aim.picks, key]
    if (picks.length < ITEMS[aim.id].need.length) { setAim({ ...aim, picks }); return }
    act({ use: aim.idx, target: picks[0], target2: picks[1] })
    setAim(null)
  }
  useEffect(() => { if (!myTurn) setAim(null) }, [myTurn])
  // Sự kiện vật phẩm (nhặt quà / dùng món): âm thanh + chữ nổi lên ở thẻ người chơi.
  const [pops, setPops] = useState([])
  const lastEv = useRef(null)
  useEffect(() => {
    if (!view) return
    const ev = view.ev
    // Lần đầu thấy ván: ghi nhớ sự kiện đang có (vào giữa ván thì không phát lại); ván mới chưa có sự kiện thì sự kiện đầu tiên vẫn phát.
    if (lastEv.current === null) { lastEv.current = ev ? ev.id : 'none'; return }
    if (!ev || ev.id === lastEv.current) return
    lastEv.current = ev.id
    // Nhặt quà: đợi ngựa bước tới đúng ô hộp quà rồi mới báo.
    if (ev.type === 'gift' && stepping) { pendingGift.current = ev; return }
    fireEv(ev)
  }, [!!view, view?.ev?.id])
  const pendingGift = useRef(null)
  useEffect(() => {
    if (stepping || !pendingGift.current) return
    const ev = pendingGift.current
    pendingGift.current = null
    fireEv(ev)
  }, [stepping])
  // Hộp quà vừa bị nhặt vẫn nằm trên bàn tới khi ngựa bước tới.
  const lastBoxes = useRef([])
  const boxesNow = view?.items ? view.boxes || [] : []
  if (!stepping) lastBoxes.current = boxesNow
  const boxesShown = stepping ? [...new Set([...boxesNow, ...lastBoxes.current])] : boxesNow
  function fireEv(ev) {
    const it = ITEMS[ev.item]
    if (!it) return
    if (ev.type === 'gift') sfx.gift(); else if (sfx[ev.item]) sfx[ev.item](); else sfx.shield()
    const pop = { id: Math.random(), name: ev.by, item: ev.item, text: ev.broke ? t('pop.broke') : t(ev.type === 'gift' ? 'pop.gift' : 'pop.use', { item: itName(ev.item) }), gift: ev.type === 'gift' }
    setPops((l) => [...l.slice(-4), pop])
    setTimeout(() => setPops((l) => l.filter((x) => x !== pop)), 2200)
    // Đổi chỗ: 2 con ngựa bay thẳng tới chỗ mới (không bước từng ô)
    if (ev.item === 'swap' && ev.key && ev.key2) setDisp((d) => ({ ...d, [ev.key]: target[ev.key], [ev.key2]: target[ev.key2] }))
  }

  // Thẻ người chơi: mình ở dưới trái, người khác theo thứ tự chỗ ngồi.
  const others = players.filter((p) => p.name !== me)
  const voiceOf = (n) => !tv.on ? null : tv.talking.has(n) ? 'talk' : n === me && tv.muted ? 'mute' : tv.inVoice.has(n) ? 'on' : null
  const total = (p) => p.pieces.reduce((s, q) => s + Math.max(0, q + 1), 0) / (63 * 4)

  return (
    <div className="l3" onPointerDown={unlockSfx}>
      <div className="l3-sky" />
      <header className="l3-top">
        <button className="l3-btn" onClick={onExit}><img src={H('nut-thoat')} alt="" />{t('btn.exit')}</button>
        <div className="l3-sp" />
        <div className="l3-menu-wrap">
          <button className="l3-btn" onClick={() => setMenu((v) => !v)}><img src={H('nut-caidat')} alt="" />{t('btn.settings')}</button>
          {menu && (
            <div className="l3-menu" onClick={() => setMenu(false)}>
              <div className="l3-vol" onClick={(e) => e.stopPropagation()}>
                <label>{t('set.sfx')} <b>{Math.round(vols.sfx * 100)}%</b>
                  <input type="range" min="0" max="1" step="0.05" value={vols.sfx} onChange={(e) => { changeVol('sfx', +e.target.value); sfx.step() }} />
                </label>
                <label>{t('set.music')} <b>{Math.round(vols.music * 100)}%</b>
                  <input type="range" min="0" max="1" step="0.05" value={vols.music} onChange={(e) => changeVol('music', +e.target.value)} />
                </label>
              </div>
              <button onClick={() => { setLocked(!locked); saveFlag('aecg-ludo-lock', !locked) }}>{t('set.lock')}: <b>{locked ? t('on') : t('off')}</b></button>
              <button onClick={() => { const v = camView === 'top' ? 'tilt' : 'top'; setCamView(v); try { kho.setItem('aecg-ludo-view', v) } catch {} }}>{t('set.view')}: <b>{camView === 'top' ? t('set.view.top') : t('set.view.tilt')}</b></button>
              <button onClick={() => setResetKey((k) => k + 1)}>{t('set.reset')}</button>
              <button onClick={(e) => { e.stopPropagation(); const i = NGON_NGU.findIndex((x) => x[0] === getLang()); onLang(NGON_NGU[(i + 1) % NGON_NGU.length][0]) }}>{t('set.lang')}: <b>{NGON_NGU.find((x) => x[0] === getLang())[1]}</b></button>
              <button onClick={onExit}>{t('tohome')}</button>
            </div>
          )}
        </div>
        <button className={`l3-btn ${muted ? 'off' : ''}`} onClick={() => { unlockSfx(); setMuted(!muted); setMutedUI(!muted) }}><img src={H('nut-amthanh')} alt="" />{t('btn.sound')}</button>
        <button className="l3-btn" onClick={openRules}><img src={H('nut-trogiup')} alt="" />{t('btn.help')}</button>
      </header>
      <h1 className="l3-title"><Logo /></h1>
      {/* Luôn giữ chỗ cho dòng thông báo để màn hình không bị nhích lên xuống mỗi lần gieo */}
      <div className="l3-ticker-slot">
        {/* Chỉ hiện (rồi tự mờ đi) khi có câu mới; gieo xúc xắc không làm câu cũ hiện lại. */}
        {view?.log?.length > 0 && <div className="l3-ticker" key={view.log[view.log.length - 1]}>{view.log[view.log.length - 1]}</div>}
      </div>

      <div className={`l3-stage ${v2 ? 'v2' : ''}`} ref={stageRef}>
        {v2 && (
          <Suspense fallback={<div className="l4-load">{t('loading')}</div>}>
            <Board3D players={players} disp={disp} kick={kick} me={me} angle={angle} pixel={pixel} locked={locked} view={camView} resetKey={resetKey}
              showMovable={showMovable} movable={view?.movable || []} onMove={(mk) => act({ move: mk })}
              boxes={boxesShown} shield={view?.shield || []} stun={view?.stun || []} ev={view?.ev}
              aim={aim && ITEMS[aim.id].need ? { ok: aimOk, pick: aimPick, kind: ITEMS[aim.id].need[aim.picks.length], picked: aim.picks } : null}
              thr={thr} dice={thr?.pending ? 0 : view?.dice || 0} flying={flying} holding={holding} />
          </Suspense>
        )}
        {!v2 && <div className="l3-board" ref={boardRef} style={{ transform: `rotateX(${TILT}deg) rotateZ(${angle}deg)` }}>
          <img className="l3-board-img" src={H('ban-co-3')} alt="" draggable="false" />
          {players.map((p) => {
            // Ngựa còn trong chuồng chỉ vẽ 1 con đại diện ở giữa chuồng (kèm số còn lại); ra hết thì không vẽ.
            const shownOf = (k) => disp[`${p.name}:${k}`] ?? p.pieces[k]
            const yard = [0, 1, 2, 3].filter((k) => shownOf(k) < 0)
            const yardCan = showMovable && p.name === me ? yard.find((k) => view.movable.includes(k)) : undefined
            return p.pieces.map((q, k) => {
              const key = `${p.name}:${k}`
              const shown = shownOf(k)
              const inYard = shown < 0
              if (inYard && k !== yard[0] && kick[key] !== 'fly') return null
              const [x, y] = posOf(p.seat, shown, k)
              const mk = inYard ? yardCan : k
              const can = showMovable && p.name === me && mk !== undefined && view.movable.includes(mk)
              const hop = shown !== q && shown >= 0 && q >= 0
              return [
                <button key={key} data-key={key} className={`l3-piece ${can ? 'can' : ''} ${hop && !kick[key] ? 'hop' : ''} ${kick[key] || ''}`} disabled={!can} onClick={() => act({ move: mk })}
                  data-yard={inYard && k === yard[0] && yard.length > 1 ? yard.length : undefined} data-col={COL[p.seat]}
                  style={{ left: `${x}%`, top: `${y}%`, zIndex: Math.round(x + y), transform: `translate(-50%, -50%) translateZ(3px) translate(${BASE_OX}%, ${BASE_OY}%)` }}>
                  <div className="l3-stand" style={{ transform: `rotateZ(${-angle}deg) rotateX(${-TILT}deg)` }}>
                    <img className="l3-horse-img" src="" alt="" draggable="false" />
                  </div>
                </button>,
              ]
            })
          })}
        </div>}

        <div className="l3-sparks">{sparks.map((b) => (
          <div key={b.id} className="l3-spark-src" style={{ left: b.x, top: b.y }}>
            <i className="l3-spark-ring" />
            {b.parts.map((p, i) => <span key={i} style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--s': p.s, '--r': `${p.r}deg`, color: p.c }}>{p.k}</span>)}
          </div>
        ))}</div>
        <div className="l3-bursts">{bursts.map((b) => <div key={b.id} className="l3-burst" style={{ left: b.x, top: b.y }}><i /><span /></div>)}</div>
        {!v2 && <YardBadges dep={`${view?.rollId}|${JSON.stringify(disp)}|${JSON.stringify(kick)}|${angle}`} />}
        {/* Xúc xắc ném ra bàn */}
        {!v2 && view && thr && view.dice > 0 && (flying || holding) && (
          <div className={`l3-throw ${flying ? 'fly' : 'landed'}`} data-hold={holdUntil.current} key={thr.id}
            style={{ '--fx': thr.from[0], '--fy': thr.from[1], '--lx': `${thr.land[0]}px`, '--ly': `${thr.land[1]}px` }}>
            <div className="l3-throw-shadow" />
            <DiceImg value={view.dice} rolling={flying} />
          </div>
        )}
        {/* Nút ĐỔ bật ra giữa khi tới lượt mình */}
        {/* Gắn thẳng vào body: trên iPhone, nút fixed nằm trong khung trang đôi khi bị Safari vẽ thiếu (mất nửa dưới). */}
        {canRoll && createPortal(
          <div className="l3-float"><button className="l3-roll" onClick={roll} aria-label={t('roll')}>{getLang() === 'zh' ? <span className="l3-roll-chu">掷骰</span> : <img src={H(getLang() === 'vi' ? 'nut-do-3' : 'nut-do-3-en')} alt="" />}</button></div>,
          document.body,
        )}

        {myTurn && view.phase === 'stuck' && !rolling && !stepping && aim?.id !== 'reroll' && (
          <div className="l3-stuck" ref={(el) => {
            // Đặt bảng ngay trên hàng vật phẩm để không đè nút ĐỔ.
            const bag = el && document.querySelector('.l3-bag')
            if (bag) el.style.setProperty('--bag-top', `${Math.round(window.innerHeight - bag.getBoundingClientRect().top)}px`)
          }}>
            <div>{t('stuck', { d: view.dice })}</div>
            <div className="row">
              <button className="primary" onClick={() => { unlockSfx(); setAim(null); act({ use: myBag.indexOf('reroll') }) }}>{t('stuck.reroll')}</button>
              <button onClick={() => act({ pass: true })}>{t('stuck.pass')}</button>
            </div>
          </div>
        )}
        {/* Chỉ hiện lúc tới lượt mình và chỉ món dùng được ngay; lúc khác ẩn hẳn, số món đang cầm xem ở thẻ của mình. */}
        {view?.items && mine && myTurn && myBag.some((id) => canUseNow(id)) && (
          <div className={`l3-bag on ${view.phase === 'roll' ? '' : 'thap'}`}>
            {myBag.map((id, i) => canUseNow(id) && (
              <button key={i} className={`l3-item ${aim?.idx === i ? 'aiming' : ''}`} onClick={() => (aim?.idx === i ? setAim(null) : startUse(i))} title={`${itName(id)}: ${itTip(id)}`}>
                <ItemIcon id={id} className="l3-item-img" />
              </button>
            ))}
          </div>
        )}
        <div className="l3-pops">{pops.map((x) => <div key={x.id} className={`l3-pop ${x.gift ? 'gift' : ''}`}><ItemIcon id={x.item} className="l3-pop-img" /><span><b>{x.name}</b> {x.text}</span></div>)}</div>
        {view?.over && <div className="l3-win">{view.over.winners?.[0] === me ? t('win.you') : view.over.text}</div>}
      </div>

      {hud}
      {/* Thẻ người chơi */}
      {mine && <PlayerCard p={mine} turn={view?.turn === me && playing} slot="bl" me emotes={emotes} total={total(mine)} voice={voiceOf(me)} face={SPRITE[mine.seat]} />}
      {others.map((p) => <PlayerCard key={p.name} p={p} turn={view?.turn === p.name && playing} slot={mine ? slotOf(p) : ['tl', 'tr', 'br', 'bl'][others.indexOf(p)]} emotes={emotes} total={total(p)} bot={table?.players.find((x) => x.name === p.name)?.bot} face={p.name === me ? null : SPRITE[p.seat]} voice={voiceOf(p.name)} />)}

    </div>
  )
}

// Nhãn "×3" của chuồng vẽ ở lớp 2D phía trên bàn (đặt trong bàn 3D thì Chrome vẽ mất hình ngựa).
function YardBadges({ dep }) {
  const ref = useRef(null)
  const [list, setList] = useState([])
  useEffect(() => {
    const measure = () => {
      const stage = ref.current?.parentElement
      if (!stage) return
      const sr = stage.getBoundingClientRect()
      setList([...stage.querySelectorAll('.l3-piece[data-yard]')].map((b) => {
        const r = b.querySelector('img').getBoundingClientRect()
        return { n: b.dataset.yard, c: b.dataset.col, x: r.left - sr.left + r.width * 0.5, y: r.top - sr.top - 8 }
      }))
    }
    measure()
    const ts = [400, 900, 1600].map((ms) => setTimeout(measure, ms)) // đợi bàn xoay / ngựa đi / văng về chuồng xong
    window.addEventListener('resize', measure)
    return () => { ts.forEach(clearTimeout); window.removeEventListener('resize', measure) }
  }, [dep])
  return <div ref={ref} className="l3-badges">{list.map((b, i) => <b key={i} className="l3-count" style={{ left: b.x, top: b.y, background: b.c }}>×{b.n}</b>)}</div>
}

// Khung người chơi (theo thiết kế của người dùng): avatar tròn có cung vàng tiến độ + viền màu người chơi,
// bên dưới là bảng bo tròn có tên chữ tròn viền đậm và thanh tiến độ.
function PlayerCard({ p, turn, slot, me, emotes, total, bot, voice, face }) {
  const mine = emotes.filter((e) => e.name === p.name)
  const done = p.pieces.filter((q) => q === FINISH).length
  return (
    <div className={`l3-pc ${slot} ${turn ? 'turn' : ''} ${me ? 'me' : ''}`} style={{ '--c': COL[p.seat], '--d': DARK[p.seat], '--l': LIGHT[p.seat], '--p': `${Math.round(total * 360)}deg` }}>
      <div className="l3-pc-av">
        <div className="l3-pc-ring">
          <div className="l3-pc-face"><img className={p.avatar ? 'ccn-face meo' : 'ccn-face'} src={p.avatar || H(`ngua-${SPRITE[p.seat]}-dr`)} alt="" draggable="false" /></div>
        </div>
      </div>
      <div className="l3-pc-plate">
        <b className="l3-pc-name" title={p.name}>{p.name}</b>
        <div className="l3-pc-bar"><i style={{ width: `${Math.max(4, Math.round(total * 100))}%` }} /><span>{done}/{p.goal || 4}</span></div>
      </div>
      {/* Số món đang cầm */}
      {p.inv?.length > 0 && <div className="l3-pc-gift" title={p.inv.map((id) => itName(id)).join(', ')}><img className="ccn-gift" src={H('items/reroll')} alt="" />{p.inv.length}</div>}
      {turn && <div className="l3-pc-turn">{t('turn')}</div>}
      {voice && <div className={`l3-pc-voice ${voice === 'talk' ? 'talk' : ''}`} title={voice === 'talk' ? 'Đang nói' : 'Đang ở trong voice'}>{voice === 'talk' ? '🔊' : voice === 'mute' ? '🔇' : '🎧'}</div>}
      <div className="l3-bubbles">{mine.map((e) => <span key={e.id}>{e.e}</span>)}</div>
    </div>
  )
}

export function Rules() {
  return (
    <>
      <h3>{t('title')}</h3>
      <ol>
        {t('rules').map((r, i) => (
          <li key={i}>
            <span dangerouslySetInnerHTML={{ __html: r }} />
            {i === 6 && (
              <div className="l3-help-items">
                {Object.entries(ITEMS).map(([id, it]) => (
                  <div key={id}><img src={itemImg(id)} alt="" /><span><b>{itName(id)}</b> {itTip(id)} {it.need ? t('how.need') : it.when === 'roll' ? t('how.roll') : t('how.move')}</span></div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="muted">{t('rules.cam')}</p>
        <p className="muted">{t('rules.free')}</p>
    </>
  )
}
export { SPRITE }
