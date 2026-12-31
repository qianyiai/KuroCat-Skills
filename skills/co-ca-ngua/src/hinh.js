// Hình và mô hình ngựa lấy từ images.js (window.CCN_IMAGES, window.CCN_HORSE).
const bang = window.CCN_IMAGES
export const H = (ten) => bang[ten] || (console.warn('thiếu hình', ten), '')
let buf = null
export const NGUA = () => {
  if (buf) return buf
  const s = atob(window.CCN_HORSE), a = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i)
  return (buf = a.buffer)
}
