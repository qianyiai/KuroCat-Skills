import { kho } from './kho.js'
// Âm thanh Flappy đua: tự tạo bằng WebAudio (không dùng file âm thanh), kiểu tiếng máy game 8-bit.
let ac = null
let master = null // tiếng hiệu ứng
let musicGain = null // nhạc nền
let muted = (() => { try { return kho.getItem('aecg-fl-mute') === '1' } catch { return false } })()
const readVol = (k, d) => { try { const v = parseFloat(kho.getItem(k)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d } catch { return d } }
let hold = false // cổng game yêu cầu tắt tiếng, hoặc đang chạy quảng cáo
const off = () => muted || hold
let sfxVol = readVol('aecg-sfx-vol', 0.8)
let musicVol = readVol('aecg-bgm-vol', 0.5)
const applyVol = () => {
  if (master) master.gain.value = off() ? 0 : 0.45 * sfxVol
  if (musicGain) musicGain.gain.value = off() ? 0 : 0.6 * musicVol
}

// Gọi trong lúc người dùng chạm / bấm phím (trình duyệt chỉ cho phát tiếng sau thao tác).
export function unlockSfx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ac = new AC()
    master = ac.createGain()
    master.connect(ac.destination)
    musicGain = ac.createGain()
    musicGain.connect(ac.destination)
    applyVol()
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  if (music.el && !music.node) { try { music.node = ac.createMediaElementSource(music.el); music.node.connect(musicGain) } catch {} }
  if (music.want && music.el && music.el.paused) music.el.play().catch(() => {})
}
export const isMuted = () => muted
export function setHold(v) { hold = !!v; applyVol() }
export function setMuted(v) {
  muted = v
  try { kho.setItem('aecg-fl-mute', v ? '1' : '0') } catch {}
  applyVol()
}
export const getVolumes = () => ({ sfx: sfxVol, music: musicVol })
export function setVolumes({ sfx, music: m }) {
  if (sfx !== undefined) { sfxVol = sfx; try { kho.setItem('aecg-sfx-vol', String(sfx)) } catch {} }
  if (m !== undefined) { musicVol = m; try { kho.setItem('aecg-bgm-vol', String(m)) } catch {} }
  applyVol()
}

// Nhạc nền lặp lại: thẻ <audio> đi qua WebAudio để chỉnh được âm lượng cả trên iPhone (iPhone bỏ qua audio.volume).
const music = { el: null, url: '', want: false, node: null }
export function startMusic(url) {
  music.want = true
  if (!music.el || music.url !== url) {
    stopMusic(); music.want = true
    const el = new Audio(url)
    el.loop = true
    el.preload = 'auto'
    music.el = el; music.url = url
    if (ac) { try { music.node = ac.createMediaElementSource(el); music.node.connect(musicGain) } catch {} }
  }
  if (ac && !music.node) { try { music.node = ac.createMediaElementSource(music.el); music.node.connect(musicGain) } catch {} }
  if (ac) music.el.play().catch(() => {})
}
export function stopMusic() {
  music.want = false
  if (music.el) { music.el.pause(); try { music.node?.disconnect() } catch {} }
  music.el = null; music.node = null; music.url = ''
}

// Một nốt: dạng sóng, tần số đầu → cuối, thời gian, âm lượng, trễ.
export function tone(type, f0, f1, dur, vol = 0.5, delay = 0) {
  if (!ac || off()) return
  const t = ac.currentTime + delay
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}
export function noise(dur, vol = 0.5, freq = 1200, delay = 0) {
  if (!ac || off()) return
  const t = ac.currentTime + delay
  const len = Math.ceil(ac.sampleRate * dur)
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ac.createBufferSource()
  src.buffer = buf
  const f = ac.createBiquadFilter()
  f.type = 'lowpass'; f.frequency.value = freq
  const g = ac.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  src.connect(f).connect(g).connect(master)
  src.start(t)
}

export const sfx = {
  flap: () => { tone('square', 320, 620, 0.09, 0.18); noise(0.06, 0.15, 2500) },
  point: () => { tone('square', 988, 988, 0.08, 0.2); tone('square', 1319, 1319, 0.16, 0.2, 0.07) },
  hit: () => { noise(0.18, 0.6, 900); tone('square', 180, 60, 0.18, 0.3) },
  fall: () => tone('triangle', 700, 90, 0.55, 0.35, 0.15),
  beep: () => tone('square', 660, 660, 0.12, 0.2),
  go: () => { tone('square', 880, 880, 0.1, 0.22); tone('square', 1320, 1320, 0.25, 0.22, 0.1) },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.14, 0.2, i * 0.11)),
}

// ----- Cờ cá ngựa (bản độc lập): mọi tiếng động đều tự tạo bằng WebAudio, không dùng file âm thanh nào.
const seq = (notes, type, dur, vol, gap) => notes.forEach((f, i) => tone(type, f, f, dur, vol, i * gap))
export const S = {
  roll: () => { for (let i = 0; i < 9; i++) noise(0.045, 0.32, 2600 + (i % 3) * 700, i * 0.1 + (i % 2) * 0.02) },
  land: () => { tone('triangle', 300, 220, 0.12, 0.3); noise(0.05, 0.3, 1500) },
  step: () => { tone('triangle', 540, 380, 0.06, 0.34); noise(0.03, 0.16, 1900) },
  lane: () => tone('sine', 720, 960, 0.09, 0.3),
  capture: () => { noise(0.22, 0.75, 700); tone('square', 230, 70, 0.24, 0.32); tone('sine', 900, 200, 0.18, 0.2, 0.05) },
  home: () => seq([660, 880, 1100], 'square', 0.12, 0.18, 0.09),
  turn: () => { tone('sine', 880, 880, 0.12, 0.25); tone('sine', 1320, 1320, 0.18, 0.25, 0.12) },
  win: () => seq([523, 659, 784, 1047, 1319], 'square', 0.16, 0.2, 0.12),
  start: () => seq([392, 523, 659, 784], 'triangle', 0.14, 0.28, 0.1),
  gift: () => { seq([660, 880, 1175, 1568], 'sine', 0.16, 0.28, 0.07); noise(0.25, 0.12, 6000, 0.1) },
  bolt: () => { noise(0.38, 0.8, 5200); tone('sawtooth', 1800, 110, 0.32, 0.28); noise(0.5, 0.35, 500, 0.15) },
  boots: () => { noise(0.32, 0.4, 3200); tone('sine', 300, 1300, 0.3, 0.22) },
  jump: () => { tone('sine', 320, 920, 0.17, 0.3); tone('sine', 920, 520, 0.16, 0.24, 0.18) },
  swap: () => { tone('sine', 300, 900, 0.3, 0.25); tone('sine', 900, 300, 0.3, 0.2, 0.05) },
  shield: () => tone('triangle', 520, 1040, 0.25, 0.25),
  click: () => tone('square', 700, 700, 0.04, 0.14),
}

// Nhạc nền tự tạo (không dùng file): vòng 16 ô nhịp C – Am – F – G, tiếng đàn rải nhẹ + bè trầm + giai điệu ngũ cung.
// Lên lịch nốt trước ~0,4 giây bằng đồng hồ của WebAudio nên không lệch nhịp khi trang bận.
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)
const BEAT = 60 / 100 / 2 // một móc đơn ở 100 nhịp/phút
const CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
const MEL_A = [[[0, 76, 2], [2, 79, 2], [4, 84, 3], [7, 81, 1]], [[0, 81, 3], [3, 79, 1], [4, 76, 4]], [[0, 77, 2], [2, 81, 2], [4, 84, 2], [6, 81, 2]], [[0, 79, 3], [3, 74, 1], [4, 79, 2], [6, 83, 2]]]
const MEL_B = [[[0, 84, 2], [2, 79, 2], [4, 76, 2], [6, 79, 2]], [[0, 81, 2], [2, 84, 2], [4, 88, 4]], [[0, 86, 2], [2, 84, 2], [4, 81, 2], [6, 77, 2]], [[0, 79, 2], [2, 83, 2], [4, 86, 3], [7, 83, 1]]]
const SECT = [null, MEL_A, MEL_B, MEL_A]
const tune = { id: 0, step: 0, at: 0 }
function mnote(type, midi, t, dur, vol) {
  const o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.value = hz(midi)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur)
  o.connect(g).connect(musicGain)
  o.start(t); o.stop(t + dur + 0.03)
}
function tuneTick() {
  if (!ac || ac.state !== 'running') return
  if (tune.at < ac.currentTime) tune.at = ac.currentTime + 0.05
  while (tune.at < ac.currentTime + 0.4) {
    const i = tune.step % 8, bar = Math.floor(tune.step / 8) % 16, c = CH[bar % 4], t = tune.at
    if (!off() && musicVol > 0) {
      if (i === 0 || i === 4) mnote('sine', c[0] - 12, t, BEAT * 3.6, 0.2)
      const arp = [c[0] + 12, c[1] + 12, c[2] + 12, c[1] + 12, c[0] + 24, c[1] + 12, c[2] + 12, c[1] + 12]
      mnote('triangle', arp[i], t, BEAT * 0.95, 0.07)
      const mel = SECT[Math.floor(bar / 4)]
      if (mel) for (const [at, m, len] of mel[bar % 4]) if (at === i) { mnote('triangle', m, t, BEAT * len * 0.95, 0.11); mnote('sine', m, t, BEAT * len * 0.95, 0.06) }
    }
    tune.step++; tune.at += BEAT
  }
}
export function startTune() { if (tune.id) return; tune.step = 0; tune.at = 0; tune.id = setInterval(tuneTick, 100) }
export function stopTune() { clearInterval(tune.id); tune.id = 0 }
// Chỉ để chạy thử trên máy: xem nhạc có đang chạy không.
if (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__ccnAudio = () => ({ state: ac ? ac.state : 'none', step: tune.step, on: !!tune.id })
