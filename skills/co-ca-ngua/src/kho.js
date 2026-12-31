// Kho nhớ cài đặt: đọc từ kho riêng của KuroCat lúc mở trò, ghi lại (gộp) khi có thay đổi.
const m = new Map(Object.entries(globalThis.__ccnKho || {}))
let hen = 0
const ghi = () => { clearTimeout(hen); hen = setTimeout(() => { try { globalThis.KuroSkill?.storage?.set('cai-dat', Object.fromEntries(m))?.catch?.(() => {}) } catch {} }, 400) }
export const kho = {
  getItem: (k) => (m.has(k) ? m.get(k) : null),
  setItem: (k, v) => { m.set(k, String(v)); ghi() },
}
