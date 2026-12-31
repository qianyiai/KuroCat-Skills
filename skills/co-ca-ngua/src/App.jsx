import { kho } from './kho.js'
// Cờ cá ngựa bản độc lập: màn chọn nhanh (màu, số đối thủ, vật phẩm) rồi vào chơi với máy.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Logo, Immersive, Rules, COL, DARK, SPRITE } from './Ludo.jsx'
import { useLocalGame } from './local.js'
import { useBan, PhongCho } from './choi-chung.jsx'
import { H } from './hinh.js'
import { t, getLang, setLang, langHtml, NGON_NGU } from './i18n.js'
import { unlockSfx, S, startTune } from './sfx.js'

const readNum = (k, d) => { try { const v = kho.getItem(k); return v === null ? d : +v } catch { return d } }
const save = (k, v) => { try { kho.setItem(k, String(v)) } catch {} }

export default function App() {
  const may = useLocalGame() // chơi một mình với máy
  const ban = useBan() // chơi chung trong phòng ghé thăm
  const chung = !!ban.view
  const [manChung, setManChung] = useState(false)
  // Mở trò khi đang ở trong phòng (bạn bè mời, hoặc vừa vào phòng): đưa thẳng tới bàn chung.
  useEffect(() => { if (ban.phong) setManChung(true) }, [ban.phong?.ma, !!ban.phong])
  // Chủ bàn bắt đầu ván chung thì dừng ván chơi với máy.
  useEffect(() => { if (chung && may.view) may.quit() }, [chung])
  const game = chung ? ban : may
  const [seat, setSeat] = useState(() => readNum('ccn-seat', 0))
  const [rivals, setRivals] = useState(() => readNum('ccn-rivals', 3))
  const [items, setItems] = useState(() => readNum('ccn-items', 1) === 1)
  const [quick, setQuick] = useState(() => readNum('ccn-quick', 1) === 1)
  const [showRules, setShowRules] = useState(false)
  const [overShown, setOverShown] = useState(false)
  const [ngu, setNgu] = useState(getLang)
  const doiNgu = (l) => { S.click(); setLang(l); setNgu(l) }
  // Ở trong phòng, KuroCat đặt nút Trò chuyện đè góc trên bên phải: chừa chỗ cho nó.
  useLayoutEffect(() => { document.body.classList.toggle('co-chat', !!ban.phong) }, [!!ban.phong])
  useEffect(() => { document.documentElement.lang = langHtml(); document.title = t('title') }, [ngu])

  // Khung chơi thấp (vd. khung nhúng của cổng game): thu nhỏ cả màn chọn cho vừa chiều cao, không để nút Chơi bị tràn mất.
  const homeRef = useRef(null)
  const atHome = !game.view
  useEffect(() => {
    if (!atHome) return
    const fitHome = () => { const el = homeRef.current; if (!el) return; el.style.zoom = 1; const z = Math.min(1, (window.innerHeight - (ban.phong ? 60 : 28)) / el.offsetHeight, (window.innerWidth - 24) / el.offsetWidth); el.style.zoom = z }
    fitHome(); const id = setTimeout(fitHome, 400)
    // Phòng chờ dài ngắn theo số người: đổi chiều cao thì co lại cho vừa.
    const cao = new MutationObserver(() => requestAnimationFrame(fitHome)); if (homeRef.current) cao.observe(homeRef.current, { childList: true, subtree: true })
    window.addEventListener('resize', fitHome)
    return () => { cao.disconnect(); clearTimeout(id); window.removeEventListener('resize', fitHome) }
  }, [atHome, items, quick, manChung, ngu, !!ban.phong])

  const over = game.view?.over
  // Hết ván: để màn thắng diễn vài giây rồi mới hiện bảng xếp hạng.
  useEffect(() => {
    if (!over) { setOverShown(false); return }
    const id = setTimeout(() => setOverShown(true), 3500)
    return () => clearTimeout(id)
  }, [!!over])

  // Mèo ngoài màn hình ăn mừng khi mình thắng.
  useEffect(() => { if (over && over.winners?.[0] === game.me) globalThis.KuroSkill?.pet?.react('cheer', { durationMs: 4000 })?.catch?.(() => {}) }, [!!over])

  const play = () => { unlockSfx(); S.click(); save('ccn-seat', seat); save('ccn-rivals', rivals); save('ccn-items', items ? 1 : 0); save('ccn-quick', quick ? 1 : 0); startTune(); may.start({ seat, rivals, items, goal: quick ? 1 : 4 }) }
  const again = () => { S.click(); chung ? ban.batDau() : play() }
  const rules = showRules && (
    <div className="qr-back" onClick={() => setShowRules(false)}>
      <section className="card tb-rules imm-rules" onClick={(e) => e.stopPropagation()}>
        <button className="imm-x" onClick={() => setShowRules(false)} aria-label={t('close')}>×</button>
        <Rules />
        <button onClick={() => setShowRules(false)}>{t('gotit')}</button>
      </section>
    </div>
  )

  if (!game.view) {
    return (
      <div className="ccn-home" onPointerDown={unlockSfx}>
        <div className="l3-sky" />
        <div className="ccn-home-in" ref={homeRef}>
          <div className="ccn-ngu" role="group" aria-label={t('set.lang')}>{NGON_NGU.map(([l, ten, ngan]) => <button key={l} title={ten} aria-label={ten} aria-pressed={ngu === l} onClick={() => doiNgu(l)}>{ngan}</button>)}</div>
          <h1 className="ccn-logo"><Logo /></h1>
          {manChung ? <PhongCho ban={ban} onVe={() => setManChung(false)} onLuat={() => setShowRules(true)} /> : <section className="ccn-panel">
            <div className="ccn-label">{t('home.color')}</div>
            <div className="l3-pick-row">
              {[0, 1, 2, 3].map((c) => (
                <button key={c} className={`l3-pick-c ${seat === c ? 'me' : ''}`} style={{ '--c': COL[c], '--d': DARK[c] }} onClick={() => { setSeat(c); S.click() }} aria-pressed={seat === c}>
                  <img src={H(`ngua-${SPRITE[c]}-dr`)} alt="" />
                  <b>{t('color.' + c)}</b>
                </button>
              ))}
            </div>
            <div className="ccn-label">{t('home.rivals')}</div>
            <div className="ccn-seg">
              {[1, 2, 3].map((n) => <button key={n} className={rivals === n ? 'on' : ''} onClick={() => { setRivals(n); S.click() }} aria-pressed={rivals === n}>{n}</button>)}
            </div>
            <div className="ccn-label">{t('home.len')}</div>
            <div className="ccn-seg">
              <button className={quick ? 'on' : ''} onClick={() => { setQuick(true); S.click() }} aria-pressed={quick}>{t('len.quick')}</button>
              <button className={!quick ? 'on' : ''} onClick={() => { setQuick(false); S.click() }} aria-pressed={!quick}>{t('len.classic')}</button>
            </div>
            <p className="ccn-hint">{quick ? t('home.len.quick') : t('home.len.classic')}</p>
            <div className="ccn-label">{t('home.items')}</div>
            <div className="ccn-seg">
              <button className={items ? 'on' : ''} onClick={() => { setItems(true); S.click() }} aria-pressed={items}>{t('on')}</button>
              <button className={!items ? 'on' : ''} onClick={() => { setItems(false); S.click() }} aria-pressed={!items}>{t('off')}</button>
            </div>
            <p className="ccn-hint">{items ? t('home.items.on') : t('home.items.off')}</p>
            <button className="ccn-play" onClick={play}>{t('cc.solo')}</button>
            {ban.co && <button className="ccn-chung" onClick={() => { unlockSfx(); S.click(); setManChung(true) }}>{t('cc.nut')}</button>}
            <button className="ccn-link" onClick={() => setShowRules(true)}>{t('help')}</button>
          </section>}
        </div>
        {rules}
      </div>
    )
  }

  const ranking = over?.ranking || []
  return (
    <div className="mini-page imm imm-ludo">
      <Immersive view={game.view} table={game.table} me={game.me} act={game.act} playing={game.playing}
        onExit={game.quit} openRules={() => setShowRules(true)} hud={chung ? ban.hud : null} onLang={doiNgu} />
      {game.err && <div className="imm-toast">{game.err}</div>}
      {over && overShown && (
        <div className="imm-overlay">
          <section className="card ccn-over">
            <h2>{over.winners?.[0] === game.me ? t('win.you') : t('win.other', { n: over.winners?.[0] })}</h2>
            <div className="ccn-label">{t('rank')}</div>
            <ol className="ccn-rank">
              {ranking.map((n) => { const p = game.view.players.find((x) => x.name === n); return <li key={n}><img src={H(`ngua-${SPRITE[p?.seat ?? 0]}-dr`)} alt="" /><b>{n}</b></li> })}
            </ol>
            <div className="row">
              {!chung || ban.laChu ? <button className="ccn-play small" onClick={again}>{t('again')}</button> : <span className="ccn-hint">{t('cc.chovan')}</span>}
              {(!chung || ban.laChu) && <button onClick={game.quit}>{chung ? t('cc.vecho') : t('tohome')}</button>}
            </div>
          </section>
        </div>
      )}
      {rules}
    </div>
  )
}
