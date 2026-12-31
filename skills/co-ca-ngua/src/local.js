// Bàn chơi tại chỗ: thay cho máy chủ của bản nhiều người. Toàn bộ ván chạy trong trình duyệt,
// người chơi là "mình" + các máy. Giữ đúng hình dạng dữ liệu (table, view) mà giao diện đang dùng.
import { useCallback, useEffect, useRef, useState } from 'react'
import G from './engine.js'
import { t, errText, hien } from './i18n.js'

const clone = (o) => JSON.parse(JSON.stringify(o))

export function useLocalGame() {
  const g = useRef(null) // { s, me, bots:Set, timer }
  const [view, setView] = useState(null)
  const [table, setTable] = useState(null)
  const [err, setErr] = useState('')
  const errT = useRef(0)

  const push = useCallback(() => {
    const x = g.current
    if (!x) { setView(null); setTable(null); return }
    // Bản sao rời: phần luật sửa thẳng vào mảng quân, giao diện cần dữ liệu mới mỗi lần để nhận ra thay đổi.
    const v = clone(G.view(x.s, x.me))
    v.log = v.log.map(hien)
    if (v.over) v.over.text = hien(v.over.text)
    setView(v)
    setTable({
      players: x.names.map((n, i) => ({ name: n, online: true, bot: x.bots.has(n), pref: x.prefs[i] ?? null, ready: true })),
      host: x.me, started: true, over: x.s.over ? clone(x.s.over) : null, options: x.options, min: G.min, max: G.max, bots: true,
    })
  }, [])

  const schedule = useCallback(() => {
    const x = g.current
    if (!x) return
    clearTimeout(x.timer)
    if (x.s.over) return
    const cur = x.s.players[x.s.turn].name
    if (!x.bots.has(cur)) return
    x.timer = setTimeout(() => {
      const y = g.current
      if (!y || y !== x || y.s.over) return
      let a = null
      try { a = G.bot(y.s, cur) } catch (e) { console.error('bot', e) }
      if (a) { try { G.act(y.s, cur, a) } catch (e) { console.error('bot act', e); try { G.act(y.s, cur, y.s.phase === 'roll' ? { roll: true } : { pass: true }) } catch {} } }
      push()
      schedule()
    }, x.delay)
  }, [push])

  const start = useCallback(({ seat, rivals, items, goal, delay }) => {
    if (g.current) clearTimeout(g.current.timer)
    const me = t('you')
    const botNames = t('bots').slice(0, rivals)
    const names = [me, ...botNames]
    const prefs = [seat]
    const options = { items, goal }
    g.current = { s: G.create(names, options, prefs), me, names, prefs, options, bots: new Set(botNames), timer: 0, delay: delay || G.botDelay }
    push()
    schedule()
  }, [push, schedule])

  const act = useCallback((a) => {
    const x = g.current
    if (!x) return
    try { G.act(x.s, x.me, a) } catch (e) {
      setErr(errText(e.message)); clearTimeout(errT.current); errT.current = setTimeout(() => setErr(''), 3000)
      return
    }
    push()
    schedule()
  }, [push, schedule])

  const quit = useCallback(() => {
    if (g.current) clearTimeout(g.current.timer)
    g.current = null
    push()
  }, [push])

  useEffect(() => () => { if (g.current) clearTimeout(g.current.timer) }, [])

  // Móc thử (chỉ khi chạy trên máy): cho bộ kiểm thử tự động xem và điều khiển ván.
  if (typeof window !== 'undefined' && /^(localhost|127\.)/.test(location.hostname)) {
    window.__ccn = { state: () => g.current?.s, me: () => g.current?.me, act, G, auto: (on) => { const x = g.current; if (!x) return; if (on) x.bots.add(x.me); else x.bots.delete(x.me); schedule() }, speed: (ms) => { if (g.current) { g.current.delay = ms; schedule() } } }
  }

  return { view, table, err, me: g.current?.me, playing: !!(g.current && !g.current.s.over), start, act, quit }
}
