// Nối bàn chơi chung (ban.js) với KuroCat và vẽ màn phòng chờ.
import { useEffect, useMemo, useRef, useState } from 'react'
import { taoBan } from './ban.js'
import { errText, t } from './i18n.js'
import { COL, DARK, SPRITE } from './Ludo.jsx'
import { H } from './hinh.js'
import { kho } from './kho.js'
import { S, unlockSfx, startTune } from './sfx.js'

const V = () => globalThis.KuroSkill?.visit
const MA_LOI = ['NOT_IN_ROOM', 'PLUGIN_RATE_LIMIT', 'PLUGIN_STRANGER_TEXT_BLOCKED', 'DEV_PLUGIN_FRIENDS_ONLY', 'ROOM_CODE_NOT_FOUND', 'ROOM_CODE_EXPIRED', 'ROOM_FULL', 'ROOM_LOCKED', 'ALREADY_IN_ROOM', 'CLIENT_UPDATE_REQUIRED', 'TARGET_BUSY']
const cauLoi = (e) => { const c = String(e?.code || e?.message || e || ''), k = MA_LOI.find((x) => c.includes(x)); return k ? t('loi.' + k) : t('loi.khac', { c: c && `(${c.slice(0, 40)})` }) }

export function useBan() {
  const co = !!V()
  const [, ve] = useState(0)
  const [err, setErr] = useState('')
  const [moi, setMoi] = useState(false) // chủ phòng đang mời mình
  const henLoi = useRef(0)
  const bao = (s) => { setErr(s); clearTimeout(henLoi.current); if (s) henLoi.current = setTimeout(() => setErr(''), 4000) }
  const loiNgam = useRef(0)
  const ban = useMemo(() => taoBan({
    gui: (m, uid) => {
      if (!co) return
      // Gói giữ nhịp lỗi thì chỉ nhắc thưa thưa, gói nước đi lỗi thì nhắc ngay.
      Promise.resolve(uid ? V().send(m, { toUid: uid }) : V().send(m)).catch((e) => { if (m.t === 'a' || Date.now() - loiNgam.current > 30000) { loiNgam.current = Date.now(); bao(cauLoi(e)) } })
    },
    bao: () => ve((x) => x + 1),
  }), [])
  useEffect(() => {
    if (!co) return
    const mau = kho.getItem('ccn-seat'); if (mau !== null) ban.chonMau(+mau)
    const bo = [
      V().on('roomChanged', (r) => { ban.doiPhong(r); if (!r) setMoi(false) }),
      V().on('msg', (m, tu) => ban.nhanTin(m, tu)),
      V().on('invite', () => setMoi(true)), V().on('inviteCancel', () => setMoi(false)),
      V().on('inviteReply', (r) => { if (r && !r.accept) bao(t('cc.chuavao')) }),
      V().on('error', (e) => { if (Date.now() - loiNgam.current > 6000) { loiNgam.current = Date.now(); bao(cauLoi(e)) } }),
    ]
    const dau = globalThis.__ccnPhong
    if (dau) ban.doiPhong(dau); else V().getRoom().then((r) => r && ban.doiPhong(r)).catch(() => {})
    const id = setInterval(ban.nhip, 300)
    const roi = () => ban.roi()
    window.addEventListener('pagehide', roi)
    return () => { clearInterval(id); bo.forEach((f) => typeof f === 'function' && f()); window.removeEventListener('pagehide', roi) }
  }, [])
  const x = ban.xem()
  // Giữ nguyên tham chiếu khi trạng thái không đổi, để hoạt cảnh ngựa không bị tính lại mỗi nhịp.
  const nho = useRef({})
  const khoa = x.view ? JSON.stringify([x.view, x.me]) : ''
  if (nho.current.khoa !== khoa) nho.current = { khoa, view: x.view, table: x.table }
  const lam = (f) => async (...a) => { try { const r = await f(...a); if (r && r.ok === false) bao(cauLoi(r.reason)) ; return r } catch (e) { bao(cauLoi(e)) } }
  const vang = x.view?.players.filter((p) => p.vang).map((p) => p.name) || []
  return {
    ...x, co, err, moi, view: nho.current.view, table: nho.current.table, playing: !!(x.view && !x.view.over),
    act: (a) => { const e = ban.act(a); if (e) bao(errText(e)) },
    quit: () => { if (x.laChu) ban.veCho(); else { ban.roi(); globalThis.KuroSkill?.window?.close?.() } },
    batDau: () => { unlockSfx(); startTune(); ban.batDau() },
    chonMau: (c) => { kho.setItem('ccn-seat', c); ban.chonMau(c) }, datTuyChon: ban.datTuyChon,
    taoPhong: lam(() => V().createLobbyRoom({ capacity: 4, matchOpen: false })), vaoMa: lam((c) => V().joinRoomCode(c)),
    moiBan: lam(() => V().invite({})), nhanMoi: lam(async () => { setMoi(false); return V().acceptInvite() }),
    hud: vang.length ? <div className="cc-vang">{t('cc.dihoi', { n: vang.join(', ') })}</div> : null,
  }
}

const Chon = ({ gt, ds, dat, khoa }) => <div className="ccn-seg">{ds.map(([v, n]) => <button key={v} disabled={khoa} className={gt === v ? 'on' : ''} aria-pressed={gt === v} onClick={() => { S.click(); dat(v) }}>{n}</button>)}</div>

export function PhongCho({ ban, onVe, onLuat }) {
  const [ma, setMa] = useState('')
  const [dang, setDang] = useState('') // đang tạo / vào phòng
  const [daMoi, setDaMoi] = useState(false)
  useEffect(() => { if (ban.phong) setDang('') }, [!!ban.phong])
  useEffect(() => { if (!dang) return; const id = setTimeout(() => setDang(''), 12000); return () => clearTimeout(id) }, [dang])
  useEffect(() => { if (ban.err) setDang('') }, [ban.err])
  const p = ban.phong, o = ban.tuyChon
  const loi = ban.err || (ban.thongBao && t(ban.thongBao))
  const vao = () => { if (!ma.trim() || dang) return; S.click(); setDang('vao'); ban.vaoMa(ma.trim().toUpperCase()) }
  if (!p) return (
    <section className="ccn-panel cc">
      <h2>{t('cc.nut')}</h2>
      <p className="ccn-hint">{t('cc.hint')}</p>
      <button className="ccn-play" disabled={!!dang} onClick={() => { S.click(); setDang('tao'); ban.taoPhong() }}>{dang === 'tao' ? t('cc.dangtao') : t('cc.tao')}</button>
      {/* Không dùng <form>: khung cách ly của KuroCat chặn gửi biểu mẫu */}
      <div className="cc-ma">
        <input value={ma} onChange={(e) => setMa(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) vao() }} placeholder={t('cc.mavd')} aria-label={t('cc.ma')} maxLength={12} spellCheck={false} />
        <button disabled={!ma.trim() || !!dang} onClick={vao}>{dang === 'vao' ? t('cc.dangvao') : t('cc.vao')}</button>
      </div>
      <p className="ccn-hint">{t('cc.goicua')}</p>
      {loi && <p className="cc-loi" role="alert">{loi}</p>}
      <button className="ccn-link" onClick={onVe}>{t('cc.lui')}</button>
    </section>
  )
  const minh = p.tv.find((m) => m.minh), sanSang = p.tv.filter((m) => m.coMat).length
  const tong = Math.max(2, sanSang, o?.may || 2)
  return (
    <section className="ccn-panel cc">
      <h2>{t('cc.phong')} {p.ma && <small>{p.ma}</small>}</h2>
      <ul className="cc-ds">
        {p.tv.map((m) => (
          <li key={m.uid} className={m.coMat ? '' : 'mo'}>
            <span className="cc-anh" style={{ '--c': m.mau >= 0 ? COL[m.mau] : '#5c6bb5' }}>{m.avatar ? <img src={m.avatar} alt="" /> : <img src={H(`ngua-${SPRITE[m.mau >= 0 ? m.mau : m.ghe % 4]}-dr`)} alt="" />}</span>
            <b>{m.minh ? t('cc.ban', { n: m.nick }) : m.nick}</b><i>{m.chu ? t('cc.chu') : m.coMat ? t('cc.ss') : t('cc.chuamo')}</i>
          </li>
        ))}
      </ul>
      {ban.moi && !ban.laChu && <button className="ccn-play small" onClick={() => { S.click(); ban.nhanMoi() }}>{t('cc.nhan')}</button>}
      <div className="ccn-label">{t('cc.mau')}</div>
      <div className="cc-mau">{[0, 1, 2, 3].map((c) => { const ai = p.tv.find((m) => m.mau === c && !m.minh && m.coMat); return <button key={c} disabled={!!ai} title={ai ? t('cc.dachon', { n: ai.nick }) : t('color.' + c)} aria-label={t('color.' + c)} aria-pressed={ban.mauMinh === c && minh?.mau === c} style={{ '--c': COL[c], '--d': DARK[c] }} onClick={() => { S.click(); ban.chonMau(c) }}><img src={H(`ngua-${SPRITE[c]}-dr`)} alt="" /></button> })}</div>
      {o && <>
        <div className="ccn-label">{t('home.len')}</div>
        <Chon gt={o.go} khoa={!ban.laChu} dat={(go) => ban.datTuyChon({ go })} ds={[[1, t('len.quick')], [4, t('len.classic')]]} />
        <div className="ccn-label">{t('home.items')}</div>
        <Chon gt={o.it} khoa={!ban.laChu} dat={(it) => ban.datTuyChon({ it })} ds={[[1, t('on')], [0, t('off')]]} />
        <div className="ccn-label">{t('cc.so')}</div>
        <Chon gt={tong} khoa={!ban.laChu} dat={(may) => ban.datTuyChon({ may })} ds={[2, 3, 4].filter((n) => n >= Math.max(2, sanSang)).map((n) => [n, n])} />
        <p className="ccn-hint">{tong > sanSang ? t('cc.comay', { a: sanSang, b: tong - sanSang }) : t('cc.khongmay', { a: sanSang })}</p>
      </>}
      {ban.laChu ? <>
        <button className="ccn-play" onClick={() => { S.click(); ban.batDau() }}>{t('cc.batdau')}</button>
        {p.tv.length > sanSang && <button className="ccn-link" onClick={() => { S.click(); setDaMoi(true); ban.moiBan() }}>{daMoi ? t('cc.moilai') : t('cc.moi')}</button>}
      </> : <p className="cc-cho">{ban.chuDaMo ? t('cc.chobd') : t('cc.chomo')}</p>}
      {loi && <p className="cc-loi" role="alert">{loi}</p>}
      <div className="cc-duoi"><button className="ccn-link" onClick={onVe}>{t('cc.solo')}</button><button className="ccn-link" onClick={onLuat}>{t('help')}</button></div>
    </section>
  )
}
