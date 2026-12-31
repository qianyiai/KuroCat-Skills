import { H, NGUA } from './hinh.js'
import { kho } from './kho.js'
// Cờ cá ngựa v2 (thử): bàn cờ 3D thật vẽ bằng three.js (WebGL), học cách làm của Hearthlight:
// - mọi thứ là khối 3D (bàn có độ dày, ngựa đúc khối, xúc xắc lăn thật), có ánh sáng và bóng đổ;
// - chất liệu kiểu hoạt hình (toon, 3 nấc sáng) + viền đen quanh ngựa / xúc xắc;
// - chế độ "pixel": vẽ ở độ phân giải thấp rồi phóng to giữ cạnh vuông → nhẹ máy và ra chất pixel art.
// Luật, nút ĐỔ, thẻ người chơi, âm thanh… vẫn là của Ludo.jsx; ở đây chỉ thay phần bàn cờ.
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { posOf, COL, DARK, FINISH } from './Ludo.jsx'

const S = 10 // cạnh bàn (đơn vị 3D)
const TOP = 0.02 // mặt bàn
const toWorld = ([x, y]) => [(x / 100 - 0.5) * S, (y / 100 - 0.5) * S]
const HOP_MS = 250
// Mức chất lượng bàn 3D: độ nét tối đa theo mức (0 = nét nhất). Mức 3 tắt bóng đổ.
// Độ nét theo mức: không hạ dưới 1.5 nữa (1x trên màn điện thoại nhìn răng cưa rõ); mức cuối chỉ tắt bóng đổ.
const Q_PR = [2, 1.75, 1.5, 1.5]
let quality = (() => { try { return Math.min(3, Math.max(0, Number(kho.getItem('aecg-ludo-q2')) || 0)) } catch { return 0 } })()
const KICK_HIT = 570 // cú nhảy-sút: mốc chân sút trúng (khớp KICK_HIT ở Ludo.jsx)
const KICK_HOP_MS = 750 // cả cú nhảy-sút tới lúc đứng lại
// Cỡ ngựa: đế mô hình bán kính ~0.25 (mô hình cao 1), ô tròn trên bàn rộng ~0.5 đơn vị → giữ 1:1 cho đế vừa khít 1 ô.
const HS = 1.0
const THIN = 1 // giữ đúng tỉ lệ mô hình (không ép mỏng, đế phải tròn)

// ---------- Chất liệu hoạt hình: 3 nấc sáng, cạnh vuông.
let gradTex = null
function toonGrad() {
  if (gradTex) return gradTex
  gradTex = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat)
  gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter
  gradTex.needsUpdate = true
  return gradTex
}
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: toonGrad(), ...extra })
// Viền: bản sao mặt sau, phóng to chút, màu tối (kiểu "inverted hull").
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2a1a12, side: THREE.BackSide })
function withOutline(mesh, k = 1.06) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat)
  o.scale.setScalar(k)
  o.position.copy(mesh.position); o.rotation.copy(mesh.rotation)
  return o
}

// ---------- Ngựa: mô hình con mã người dùng gửi (Horse.3MF → public./ludo/3d/ngua-3mf.bin, giảm còn ~5k mặt, đứng theo trục y,
// đế ở y=0, cao 1, mũi hướng -x). File: 2 số đếm (đỉnh, mặt) rồi float32 toạ độ, uint16 chỉ số.
let knightGeo = null, knightFlat = null // mịn (cho viền) + gãy theo cạnh (cho thân: mặt phẳng ra mảng màu phẳng)
// ?v=: đổi số mỗi khi thay mô hình (Cloudflare giữ file cũ tới 4 giờ).
let knightP = null
export const loadKnight = () => (knightP ||= Promise.resolve(NGUA()).then((buf) => {
  const [nv, nf] = new Uint32Array(buf, 0, 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, 8 + nv * 12, nf * 3), 1))
  g.computeVertexNormals()
  knightGeo = g
  knightFlat = toCreasedNormals(g, THREE.MathUtils.degToRad(35))
}).catch(() => {}))

// Mô hình gốc đầy đủ chi tiết (Horse.3MF không giảm, ~50k mặt, 600 KB): bản KuroCat dùng chung mô hình 15k mặt cho gọn.
let knightGoc = null
export const loadKnightGoc = () => knightGoc ? Promise.resolve(knightGoc) : Promise.resolve(NGUA()).then((buf) => {
  const [nv, nf] = new Uint32Array(buf, 0, 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, 8 + nv * 12, nf * 3), 1))
  knightGoc = toCreasedNormals(g, THREE.MathUtils.degToRad(30))
  return knightGoc
})

// "3D giả 2D": màu phẳng 3 nấc + chấm bóng sáng cắt gắt (nhựa bóng) + vệt sáng mép, giống ảnh ngựa vẽ tay.
function cartoonMat(color) {
  const m = toon(color)
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec3 N = normalize(normal), V = normalize(vViewPosition);
        vec3 L = normalize(vec3(-0.35, 0.75, 0.55));
        float sp = pow(max(dot(reflect(-L, N), V), 0.0), 18.0);
        outgoingLight += vec3(1.0) * smoothstep(0.5, 0.56, sp) * 0.7; // chấm bóng trắng
        float rim = 1.0 - max(dot(N, V), 0.0);
        outgoingLight += diffuseColor.rgb * smoothstep(0.8, 0.84, rim) * 0.3; // vệt sáng mép
      }
      #include <opaque_fragment>`)
  }
  return m
}
// Viền: đẩy mặt sau ra theo pháp tuyến (dày đều mọi chỗ), màu đậm cùng tông với quân như viền tranh 2D.
function outlineFor(geo, color, thick) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    // Lùi nét viền ra sau theo chiều sâu để không đâm xuyên lên mặt ngựa (mô hình có nhiều tam giác dài mảnh).
    polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6,
    uniforms: { c: { value: new THREE.Color(color) }, t: { value: thick } },
    vertexShader: 'uniform float t; void main(){ vec3 p = position + normal * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }',
  })
  return new THREE.Mesh(geo, m)
}
// ---------- Kiểu "vẽ tay" (giống phim hoạt hình vẽ cọ): sáng ấm như nắng chiều, bóng ngả xanh tím lạnh, ranh giới sáng tối
// loang theo nét cọ (nhiễu), vân cọ mờ trên mặt, viền sáng cam ở mép như ngược nắng. Ánh sáng tự tính trong shader.
const NOISE = `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`
function paintMat(color) {
  const glow = new THREE.Color(0, 0, 0)
  const m = new THREE.ShaderMaterial({
    uniforms: { base: { value: new THREE.Color(color) }, glow: { value: glow } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: NOISE + `
      uniform vec3 base; uniform vec3 glow;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), V = normalize(vV);
        vec3 L = normalize(vec3(-0.45, 0.7, 0.55));
        float brush = n3(vP * vec3(14.0, 3.5, 14.0)) * 0.65 + n3(vP * 9.0) * 0.35;      // vân cọ: vệt dài chạy dọc thân
        float d = dot(N, L) + (brush - 0.5) * 0.22;                                  // ranh giới sáng tối loang nét cọ
        float lit = smoothstep(-0.05, 0.12, d);
        vec3 shade = base * vec3(0.42, 0.45, 0.68) + vec3(0.03, 0.02, 0.08);        // bóng: lạnh, ngả tím
        vec3 light = base * vec3(1.12, 1.0, 0.86) + vec3(0.06, 0.03, 0.0);           // sáng: ấm như nắng chiều
        vec3 col = mix(shade, light, lit);
        col *= 0.96 + (brush - 0.5) * 0.12;                                          // vệt cọ nhẹ
        float sp = pow(max(dot(reflect(-L, N), V), 0.0), 14.0);
        col += vec3(1.0, 0.95, 0.85) * smoothstep(0.45, 0.6, sp + (brush - 0.5) * 0.3) * 0.45; // vệt sáng loang
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col += vec3(1.0, 0.62, 0.28) * smoothstep(0.35, 0.6, rim) * 0.55 * (1.0 - lit * 0.5); // viền ngược nắng cam
        gl_FragColor = vec4(col + glow, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  m.emissive = glow // để phần nhún / sáng khi đi được dùng chung với kiểu cũ
  return m
}
// Nét viền vẽ tay: dày mỏng không đều theo nhiễu, màu nâu sẫm pha màu quân.
function paintOutline(geo, color, thick) {
  const c = new THREE.Color(color).multiplyScalar(0.35).lerp(new THREE.Color(0x2b1a12), 0.5)
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    // Lùi nét viền ra sau theo chiều sâu để không đâm xuyên lên mặt ngựa (mô hình có nhiều tam giác dài mảnh).
    polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6,
    uniforms: { c: { value: c }, t: { value: thick } },
    vertexShader: NOISE + 'uniform float t; void main(){ float w = 0.6 + 0.8 * n3(position * 6.0); vec3 p = position + normal * t * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }',
  })
  return new THREE.Mesh(geo, m)
}

// style: 'toon' (nhựa bóng hoạt hình, mặc định) | 'paint' (vẽ tay)
// style 'plain': mô hình gốc + màu + ánh sáng thật như quân cờ nhựa, không viền (cần loadKnightGoc() xong trước).
export function makeHorse(seat, style = 'toon') {
  const g = new THREE.Group()
  const paint = style === 'paint', plain = style === 'plain' && knightGoc
  const mat = plain ? new THREE.MeshPhysicalMaterial({ color: COL[seat], roughness: 0.45, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.12 }) : paint ? paintMat(COL[seat]) : cartoonMat(COL[seat])
  const body = new THREE.Mesh(plain ? knightGoc : knightFlat, mat)
  body.castShadow = true
  body.receiveShadow = !!plain
  g.add(body)
  if (!plain) g.add(paint ? paintOutline(knightGeo, COL[seat], 0.015) : outlineFor(knightGeo, DARK[seat], 0.016))
  // Vòng sáng dưới chân khi ngựa đi được.
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 32), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.01
  ring.visible = false
  g.add(ring)
  // Vùng chạm rộng hơn hình ngựa cho dễ bấm trên điện thoại.
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 10), new THREE.MeshBasicMaterial({ visible: false }))
  hit.position.y = 0.5
  g.add(hit)
  g.userData = { ring, hit, mat }
  g.scale.set(HS, HS, HS * THIN)
  return g
}

// ---------- Xúc xắc: khối bo góc, 6 mặt vẽ chấm (1 và 4 chấm đỏ, còn lại xanh như xúc xắc của bạn).
const FACE_OF = { 1: 2, 6: 3, 3: 0, 4: 1, 2: 4, 5: 5 } // số → mặt của BoxGeometry (+x,-x,+y,-y,+z,-z)
const UP_Q = {
  1: new THREE.Quaternion(),
  6: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI),
  2: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
  5: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
  3: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2),
  4: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
}
function pipTexture(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')
  x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, 128, 128)
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n]
  x.fillStyle = n === 1 || n === 4 ? '#d62828' : '#1c4fd1'
  for (const [px, py] of P) { x.beginPath(); x.arc(px, py, n === 1 ? 20 : 12, 0, Math.PI * 2); x.fill() }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function makeDice() {
  const geo = new RoundedBoxGeometry(1.15, 1.15, 1.15, 4, 0.18)
  const mats = []
  for (const [n, f] of Object.entries(FACE_OF)) mats[f] = toon(0xffffff, { map: pipTexture(+n) })
  const m = new THREE.Mesh(geo, mats)
  m.castShadow = true
  const g = new THREE.Group()
  g.add(m, withOutline(m, 1.07))
  g.userData.cube = m
  return g
}

// ---------- Hộp quà: khối bo góc tím, ruy băng vàng chéo 2 chiều, nơ trên nắp, dấu "?" sáng 4 mặt. Xoay + lơ lửng.
function qTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')
  x.fillStyle = '#7b3fe4'; x.fillRect(0, 0, 128, 128)
  x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = -128; i < 128; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 10, 0); x.lineTo(i + 138, 128); x.lineTo(i + 128, 128); x.fill() }
  x.fillStyle = '#ffd43b'; x.fillRect(54, 0, 20, 128)
  x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'
  x.lineWidth = 8; x.strokeStyle = '#4c1d95'; x.strokeText('?', 64, 68); x.fillStyle = '#fff'; x.fillText('?', 64, 68)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
let qTex = null
function makeGift() {
  qTex ||= qTexture()
  const g = new THREE.Group()
  const sideMat = new THREE.MeshPhysicalMaterial({ map: qTex, roughness: 0.35, clearcoat: 0.6, emissive: 0x3b0f8a, emissiveIntensity: 0.25 })
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.36, 0.42, 3, 0.05), sideMat)
  body.castShadow = true
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.1, 0.47, 3, 0.04), new THREE.MeshPhysicalMaterial({ color: 0x9b5cff, roughness: 0.3, clearcoat: 0.7 }))
  lid.position.y = 0.21; lid.castShadow = true
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xffc928, roughness: 0.25, metalness: 0.3, clearcoat: 0.8, emissive: 0x6b4a00, emissiveIntensity: 0.3 })
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.12, 0.09), gold); r1.position.y = 0.21
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.49), gold); r2.position.y = 0.21
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 16), gold); bowL.position.set(-0.06, 0.31, 0); bowL.rotation.set(0, Math.PI / 2, 0.6)
  const bowR = bowL.clone(); bowR.position.x = 0.06; bowR.rotation.z = -0.6
  g.add(body, lid, r1, r2, bowL, bowR)
  // Quầng sáng dưới hộp
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.35, depthWrite: false }))
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.012
  const holder = new THREE.Group(); holder.add(g, glow)
  holder.userData = { box: g, glow }
  return holder
}
// Bong bóng khiên (trong suốt, viền sáng) và vòng sao choáng.
const shieldMat = new THREE.ShaderMaterial({
  // Khiên kiểu tổ ong: kính mờ phủ lưới lục giác, viền fresnel xanh ngọc sáng, vệt sáng chạy dọc lưới theo nhịp.
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { t: { value: 0 } },
  vertexShader: `
    varying vec3 vN; varying vec3 vV; varying vec3 vL;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = normalize(position);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float t;
    varying vec3 vN; varying vec3 vV; varying vec3 vL;
    // Khoảng cách tới tâm ô lục giác (lưới lục giác dạng "nhọn trên")
    float hexD(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x); }
    void main(){
      vec3 N = normalize(vN), V = normalize(vV);
      float facing = abs(dot(N, V));
      float fres = pow(1.0 - facing, 2.4);
      // Toạ độ trên mặt cầu → lưới lục giác
      vec2 uv = vec2(atan(vL.z, vL.x) / 6.2831853 * 14.0, acos(clamp(vL.y, -1.0, 1.0)) / 3.1415926 * 7.5);
      vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
      vec2 a = mod(uv, r) - h, b = mod(uv - h, r) - h;
      vec2 g = dot(a, a) < dot(b, b) ? a : b;
      float d = hexD(g);
      float line = smoothstep(0.40, 0.47, d);                 // viền ô

      float inner = smoothstep(0.47, 0.40, d) * smoothstep(0.30, 0.40, d); // mép trong ô (sáng nhẹ)
      float pole = smoothstep(0.93, 0.72, abs(vL.y));     // 2 đỉnh cầu ô bị dồn lại: cho lưới mờ dần
      line *= pole; inner *= pole;
      // Vệt sáng chạy từ dưới lên
      float wave = smoothstep(0.18, 0.0, abs(fract(vL.y * 0.5 + 0.5 - t * 0.35) - 0.5));
      vec3 glass = vec3(0.78, 0.84, 0.92);
      vec3 col = glass * 0.55;
      col = mix(col, vec3(0.86, 0.97, 1.0), line * 0.6);      // viền ô trắng xanh trong suốt
      col += vec3(0.65, 0.95, 1.0) * inner * 0.25;
      col += vec3(0.55, 1.0, 0.95) * line * wave * 0.9;      // lưới loé sáng theo vệt chạy
      col += vec3(0.75, 1.0, 0.98) * fres * 1.2;             // viền ngoài xanh ngọc
      float spec = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.8, 0.5)), N), V), 0.0), 40.0);
      col += vec3(1.0) * spec * 0.8;                          // bóng kính
      float alpha = 0.08 + line * 0.14 + inner * 0.03 + fres * 0.75 + wave * line * 0.45 + spec * 0.5;
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
    }`,
})
function makeStars() {
  const g = new THREE.Group()
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d')
  // Ngôi sao vàng viền cam (vẽ tay, không dùng emoji để máy nào cũng giống nhau)
  x.beginPath()
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = -Math.PI / 2 + (i * Math.PI) / 5; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r) }
  x.closePath(); x.fillStyle = '#ffe066'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#e8590c'; x.stroke()
  const tex = new THREE.CanvasTexture(c)
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }))
    sp.scale.setScalar(0.34)
    sp.userData.a = (i / 3) * Math.PI * 2
    g.add(sp)
  }
  return g
}

// ---------- VFX sét (người dùng làm trong AE): 12 khung 488x1000 ghép lưới 4x3 (public./ludo/vfx/set.webp), chân sét ở đáy khung.
// Các khung 5, 7, 8, 10 để trống sẵn cho sét chớp tắt. Phát 20 hình/giây, hoà sáng cộng thêm.
const BOLT_FPS = 20, BOLT_FRAMES = 12
const BOLT_LIT = [1, 1, 1, 1, 1, 0, 1, 0, 0, 0.6, 0, 0.5] // độ sáng đèn theo từng khung
const BOLT_FLASH = { 0: 0.85, 1: 0.35, 2: 0.7, 4: 0.5, 6: 0.75, 9: 0.3 } // chớp trắng toàn màn hình (chớp chớp)
let boltTex = null
const loadBoltTex = () => {
  if (boltTex) return boltTex
  boltTex = new THREE.TextureLoader().load(H('set'))
  boltTex.colorSpace = THREE.SRGBColorSpace
  boltTex.repeat.set(1 / 4, 1 / 3)
  return boltTex
}

// ---------- Hào quang chọn ngựa (kiểu vòng ma pháp): vòng sáng trên mặt bàn + cột sáng dựng đứng có vệt + hạt sáng bay lên.
// Lõi trắng, toả màu: xanh lá = ngựa mình (đi được / chọn / đã chọn), đỏ = chọn ngựa đối thủ.
const AURA = { can: new THREE.Color(0x2bf06a), own: new THREE.Color(0x2bf06a), foe: new THREE.Color(0xff3b3b), picked: new THREE.Color(0x2bf06a) }
let streakTex = null
function streakTexture() {
  if (streakTex) return streakTex
  // Vệt sáng dọc: điểm ảnh nào cũng trắng, chỉ khác độ trong, để lọc ảnh không lẫn viền đen.
  const W = 16, H = 64, data = new Uint8Array(W * H * 4)
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const dx = (xx + 0.5 - W / 2) / 3.5, dy = (y + 0.5 - H / 2) / 30, d = Math.sqrt(dx * dx + dy * dy)
    const i = (y * W + xx) * 4
    data[i] = data[i + 1] = data[i + 2] = 255
    data[i + 3] = Math.round(255 * Math.max(0, 1 - d) ** 1.5)
  }
  streakTex = new THREE.DataTexture(data, W, H); streakTex.needsUpdate = true; streakTex.magFilter = THREE.LinearFilter; streakTex.minFilter = THREE.LinearFilter
  return streakTex
}
function makeAura() {
  const g = new THREE.Group()
  const col = { value: new THREE.Color(0xffffff) }, t = { value: 0 }
  // Vòng ma pháp: lõi sáng + 2 vòng mảnh có vạch xoay ngược nhau
  // Trộn màu thường (không cộng sáng) để vẫn nổi trên mặt bàn màu sáng.
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.7, 72, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: col, t },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float pulse = 0.8 + 0.2 * sin(t * 6.0);
        float core = smoothstep(0.045, 0.0, abs(r - 0.4));
        float glow = smoothstep(0.28, 0.0, abs(r - 0.4)) * 0.8 * pulse;
        float inner = smoothstep(0.4, 0.05, r) * 0.3 * pulse;
        float al = clamp(core + glow + inner, 0.0, 1.0);
        // lõi trắng, càng ra xa càng ngả sang màu toả
        vec3 rgb = mix(c, vec3(1.0), clamp(core * 1.2 + inner * 0.8, 0.0, 1.0));
        gl_FragColor = vec4(rgb, al);
      }`,
  }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02
  // Cột sáng: ống hở, mờ dần lên trên, có vệt dọc chạy
  // Chỉ vẽ mặt trong của ống (nửa phía sau ngựa) để ngựa không bị ám màu cột sáng.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 2.2, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { c: col, t },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vU;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        float col = floor(vU.x * 48.0);
        float s = h(col) * 0.7 + 0.3;
        float flow = 0.6 + 0.4 * sin(vU.y * 9.0 - t * (3.0 + h(col + 7.0) * 3.0) + h(col) * 6.28);
        float fade = pow(1.0 - vU.y, 1.8);
        float v = fade * s * flow * 0.75;
        gl_FragColor = vec4(mix(c, vec3(1.0), 0.45 + 0.35 * flow * s), v);
      }`,
  }))
  beam.position.y = 1.1
  // Hạt sáng (vệt dài) bay lên
  const N = 14, pos = new Float32Array(N * 3), seed = []
  for (let i = 0; i < N; i++) seed.push([Math.random() * Math.PI * 2, 0.15 + Math.random() * 0.3, Math.random(), 0.6 + Math.random() * 0.8])
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.3, map: streakTexture(), transparent: true, depthWrite: false, color: 0xffffff, toneMapped: false }))
  g.add(ring, beam, pts)
  g.userData = {
    update(now, color, strong) {
      t.value = now / 1000
      // Shader tự viết không tự đổi hệ màu: đổi sang sRGB để màu tươi như đã chọn (không thì bị tối, đục).
      col.value.copy(color).convertLinearToSRGB()
      pts.material.color.copy(color).lerp(new THREE.Color(1, 1, 1), 0.5)
      for (let i = 0; i < N; i++) {
        const [a, r, ph, sp] = seed[i], y = ((now / 1000) * sp * 0.6 + ph) % 1
        pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.1 + y * 2.2; pos[i * 3 + 2] = Math.sin(a) * r
      }
      pg.attributes.position.needsUpdate = true
      pts.material.opacity = strong ? 1 : 0.8
      const k = strong ? 1.1 : 1
      g.scale.set(k, 1, k)
    },
  }
  return g
}

// ---------- Bàn: mặt là ảnh bàn cờ của bạn, bên dưới là khối gỗ bo góc có độ dày.
function makeBoard() {
  const g = new THREE.Group()
  const tex = new THREE.TextureLoader().load(H('ban-co-3'))
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const top = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 }))
  top.rotation.x = -Math.PI / 2
  top.position.y = TOP
  top.receiveShadow = true
  const r = 0.38, w = S - 0.04
  const sh = new THREE.Shape()
  sh.moveTo(-w / 2 + r, -w / 2); sh.lineTo(w / 2 - r, -w / 2); sh.quadraticCurveTo(w / 2, -w / 2, w / 2, -w / 2 + r)
  sh.lineTo(w / 2, w / 2 - r); sh.quadraticCurveTo(w / 2, w / 2, w / 2 - r, w / 2); sh.lineTo(-w / 2 + r, w / 2)
  sh.quadraticCurveTo(-w / 2, w / 2, -w / 2, w / 2 - r); sh.lineTo(-w / 2, -w / 2 + r); sh.quadraticCurveTo(-w / 2, -w / 2, -w / 2 + r, -w / 2)
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false, curveSegments: 6 }), toon(0x8b4a1f))
  slab.rotation.x = Math.PI / 2
  slab.position.y = 0
  slab.castShadow = true
  g.add(top, slab)
  return g
}

export default function Board3D(props) {
  const wrapRef = useRef(null)
  const api = useRef({})
  const live = useRef(props)
  live.current = { ...props, api: api.current }
  // Đổi góc nhìn hoặc bấm "Về góc nhìn ban đầu" trong Cài đặt.
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } api.current.reset?.(props.view) }, [props.view, props.resetKey])

  useEffect(() => {
    const wrap = wrapRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const canvas = renderer.domElement
    canvas.className = 'l4-canvas'
    wrap.prepend(canvas)

    const scene = new THREE.Scene()
    // Phản chiếu môi trường cho ngựa nhựa (mô hình gốc) bóng loáng như thật.
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.3
    loadKnightGoc().then(() => prewarm()).catch(() => {})
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120)
    // Ánh sáng có tương phản cho ngựa ra khối: đèn trời nhẹ (mặt dưới tối), đèn chính chiếu xiên từ bên trái phía trước,
    // đèn ngược phía sau làm sáng viền ngựa. (Mặt bàn được bù sáng riêng ở makeBoard để không bị tối đi.)
    scene.add(new THREE.HemisphereLight(0xfff3dd, 0x2e2648, 0.45))
    const rim = new THREE.DirectionalLight(0xffe7c4, 1.8)
    rim.position.set(7, 6, -10)
    scene.add(rim)
    const sun = new THREE.DirectionalLight(0xfff1d6, 3.2)
    sun.position.set(-10, 11, 6)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
    sun.shadow.bias = -0.0006
    scene.add(sun)
    // Mặt đất vô hình chỉ để hứng bóng của cả bàn (bàn như đang lơ lửng trên mây).
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -1.6
    ground.receiveShadow = true
    scene.add(ground)

    const board = makeBoard()
    scene.add(board) // bàn + ngựa xoay theo chỗ ngồi của mình
    const gifts = new Map() // ô -> hộp quà
    const bolts = [] // sét đang phát: { sprite, t0 }
    loadBoltTex()
    // Đèn sét có sẵn từ đầu (tắt). Thêm đèn giữa trận làm máy phải dựng lại shader mọi vật → khựng, mất hiệu ứng lần đầu.
    const boltLight = new THREE.PointLight(0xa8dcff, 0, 9, 1.4)
    boltLight.position.set(0, -5, 0)
    const bubbles = new Map() // key ngựa -> bong bóng khiên
    const starsOf = new Map() // key ngựa -> vòng sao choáng
    const auras = new Map() // key ngựa -> hào quang chọn
    const dice = makeDice()
    scene.add(boltLight)
    // Dựng sẵn shader của mọi thứ sẽ xuất hiện giữa trận (ngựa 4 màu, hộp quà, khiên, sao choáng, tấm sét, xúc xắc)
    // để lần đầu dùng vật phẩm không bị khựng.
    let warmed = false
    const prewarm = () => {
      if (warmed || !knightGoc) return
      warmed = true
      const g = new THREE.Group()
      for (let seat = 0; seat < 4; seat++) { const h = makeHorse(seat, 'plain'); h.position.x = seat; g.add(h) }
      g.add(makeGift(), new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), shieldMat), makeStars(), makeAura())
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadBoltTex(), transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }))
      g.add(sp)
      g.position.set(0, 0.5, 0)
      scene.add(g)
      try { renderer.compile(scene, camera); renderer.initTexture(loadBoltTex()); if (qTex) renderer.initTexture(qTex) } catch {}
      scene.remove(g)
    }
    dice.visible = false
    scene.add(dice)

    const pieces = new Map() // key -> { g, from, to, t0, dur, arc, spin, last }
    const badges = new Map() // seat -> HTML element "×N"
    const badgeLayer = wrap.querySelector('.l4-badges')
    const fxLayer = wrap.querySelector('.l4-fx')

    // ---------- Kích thước + camera vừa khít bàn (dọc / ngang).
    let W = 1, H = 1, areaH = 1, areaCy = 0
    // Góc nhìn: xoay quanh bàn (az), độ nghiêng (el), phóng to (zoom). "want" là đích, "cam" đuổi theo cho mượt.
    const VIEW_EL = { tilt: 46, top: 89 }
    // Nhìn từ trên: xoay thêm 45° cho bàn thành hình vuông ngay ngắn (chuồng mình ở góc dưới trái như ảnh bàn gốc).
    const VIEW_AZ = { tilt: 0, top: Math.PI / 4 }
    const want = { az: VIEW_AZ[live.current.view] || 0, el: VIEW_EL[live.current.view] || 46, zoom: 1 }
    const cam = { ...want }
    live.current.api.reset = (view) => { want.az = VIEW_AZ[view] || 0; want.el = VIEW_EL[view] || 46; want.zoom = 1 }
    // Đặt camera theo góc (az: xoay quanh bàn, el: độ nghiêng) ở khoảng cách d, nhìn vào tâm bàn.
    const setCam = (az, elDeg, d) => {
      const el = THREE.MathUtils.degToRad(elDeg)
      camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d)
      const top = elDeg > 80
      camera.up.set(top ? -Math.sin(az) : 0, top ? 0 : 1, top ? -Math.cos(az) : 0)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
    }
    // Đo thật: chiếu 4 góc bàn (cả mặt bàn lẫn tầm cao ngựa) lên màn hình, chỉnh khoảng cách cho bàn vừa khít khoảng trống
    // giữa thẻ người chơi trên / dưới, rồi dời hình cho tâm bàn nằm giữa khoảng trống đó.
    let fits = { tilt: { d: 20, oy: 0 }, top: { d: 24, oy: 0 } }
    const fitView = (az, elDeg, wFrac) => {
      board.rotation.y = (-live.current.angle * Math.PI) / 180
      board.updateMatrixWorld()
      const pts = []
      for (const x of [-S / 2, S / 2]) for (const z of [-S / 2, S / 2]) for (const y of [0, 1.1]) pts.push(new THREE.Vector3(x, y, z).applyMatrix4(board.matrixWorld))
      camera.clearViewOffset()
      let d = 20, box = null
      for (let it = 0; it < 6; it++) {
        setCam(az, elDeg, d)
        camera.updateProjectionMatrix()
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, b0 = 1e9, b1 = -1e9
        for (const p of pts) {
          const v = p.clone().project(camera)
          const px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
          if (p.y < 0.5) { b0 = Math.min(b0, py); b1 = Math.max(b1, py) } // chỉ mép bàn: dùng để căn giữa
        }
        box = { x0, x1, y0, y1, b0, b1 }
        d *= Math.max((x1 - x0) / (W * wFrac), (y1 - y0) / (areaH * 0.95))
      }
      return { d, oy: (box.b0 + box.b1) / 2 - areaCy }
    }
    const placeCamera = () => {
      const k = Math.max(0, Math.min(1, (cam.el - 46) / 43))
      const d = (fits.tilt.d * (1 - k) + fits.top.d * k) * cam.zoom
      const oy = fits.tilt.oy * (1 - k) + fits.top.oy * k
      setCam(cam.az, cam.el, d)
      camera.setViewOffset(W, H, 0, oy, W, H)
      camera.updateProjectionMatrix()
    }
    let lastFitKey = '', lastSizeKey = ''
    const fit = () => {
      W = Math.max(1, wrap.clientWidth); H = Math.max(1, wrap.clientHeight)
      const px = live.current.pixel
      // Pixel: chiều ngang vẽ thật ~360 điểm ảnh rồi phóng to; mịn: theo màn hình (tối đa 2x).
      // Chỉ đặt lại cỡ canvas khi thật sự đổi: đặt lại là xoá và cấp lại bộ đệm vẽ, gây khựng (hàm này chạy mỗi giây).
      const pr = px ? Math.min(1, 360 / W) : Math.min(window.devicePixelRatio || 1, Q_PR[quality])
      const sizeKey = `${W}x${H}@${pr}`
      if (sizeKey !== lastSizeKey) { lastSizeKey = sizeKey; renderer.setPixelRatio(pr); renderer.setSize(W, H, false) }
      canvas.classList.toggle('px', !!px)
      camera.aspect = W / H
      // Khoảng trống dọc để đặt bàn: từ đáy thẻ người chơi (và logo) phía trên tới đỉnh thẻ phía dưới.
      const rects = (sel) => [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0)
      const wr = wrap.getBoundingClientRect()
      const tops = rects('.l3-pc.tl .l3-pc-plate, .l3-pc.tr .l3-pc-plate, .l3-title'), bots = rects('.l3-pc.bl .l3-pc-av, .l3-pc.br .l3-pc-av')
      // Màn ngang rộng (máy tính): thẻ người chơi nằm ở 4 góc, không chắn bàn, nên bàn được cao gần hết màn hình (chỉ chừa logo).
      const wide = W / H >= 1.6 && H >= 340
      const y0 = Math.max(wr.top + 8, ...(wide ? rects('.l3-title') : tops).map((r) => r.bottom)) - wr.top
      const y1 = (wide ? wr.bottom - 10 : Math.min(wr.bottom - 8, ...bots.map((r) => r.top))) - wr.top
      areaH = Math.max(H * 0.4, y1 - y0)
      areaCy = y1 > y0 ? (y0 + y1) / 2 : H / 2
      const key = `${W}x${H}|${Math.round(areaH)}|${Math.round(areaCy)}|${live.current.angle}`
      if (key === lastFitKey) return
      lastFitKey = key
      // Màn dọc: bàn hình thoi được tràn ra 2 bên một chút (cắt bớt 2 góc trái phải) cho to; nhìn từ trên thì vừa khít.
      fits = { tilt: fitView(0, 46, 0.96), top: fitView(Math.PI / 4, 89, 0.98) }
      placeCamera()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(wrap)
    fit()
    // Thẻ người chơi hiện / đổi cỡ sau khi vào trận: đo lại vài lần.
    const refit = setInterval(fit, 1000)
    let lastPixel = live.current.pixel

    // ---------- Chạm chọn ngựa + xoay / phóng to bàn.
    // 1 ngón (hoặc giữ chuột trái) kéo = xoay bàn và đổi độ nghiêng; 2 ngón chụm / mở = phóng to; lăn chuột = phóng to.
    // Chạm nhẹ không kéo = chọn ngựa. Khoá xoay thì chỉ còn chọn ngựa.
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
    const pick = (e) => {
      const r = canvas.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const A = live.current.aim
      if (A) {
        const list = [...pieces.entries()].filter(([k, p]) => p.g.visible && A.ok(k))
        const h = ray.intersectObjects(list.map(([, p]) => p.g.userData.hit), false)[0]
        if (h) A.pick(list.find(([, p]) => p.g.userData.hit === h.object)[0])
        return
      }
      const hits = [...pieces.values()].filter((p) => p.g.visible && p.mk !== undefined).map((p) => p.g.userData.hit)
      const h = ray.intersectObjects(hits, false)[0]
      if (h) { const p = [...pieces.values()].find((x) => x.g.userData.hit === h.object); live.current.onMove(p.mk) }
    }
    const ptrs = new Map()
    let moved = 0, pinch0 = 0, zoom0 = 1
    const clampWant = () => {
      want.el = Math.max(22, Math.min(89, want.el))
      want.zoom = Math.max(0.45, Math.min(1.6, want.zoom))
    }
    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (ptrs.size === 1) moved = 0
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = want.zoom; moved = 99 }
      try { canvas.setPointerCapture(e.pointerId) } catch {}
    }
    const onMovePtr = (e) => {
      const p = ptrs.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.x = e.clientX; p.y = e.clientY
      if (live.current.locked) return
      if (ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch0 > 0) want.zoom = zoom0 * (pinch0 / Math.max(20, d))
      } else {
        moved += Math.abs(dx) + Math.abs(dy)
        if (moved < 6) return
        want.az -= dx * 0.009
        want.el += dy * 0.25
      }
      clampWant()
    }
    const onUp = (e) => {
      if (!ptrs.has(e.pointerId)) return
      if (ptrs.size === 1 && moved < 6) pick(e)
      ptrs.delete(e.pointerId)
      if (ptrs.size < 2) pinch0 = 0
    }
    const onWheel = (e) => {
      if (live.current.locked) return
      e.preventDefault()
      want.zoom *= Math.exp(e.deltaY * 0.0012)
      clampWant()
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMovePtr)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    // (thử tự động) chọn con ngựa đầu tiên đang đi được
    window.__l4pick = () => { const p = [...pieces.values()].find((x) => x.g.visible && x.mk !== undefined); if (p) live.current.onMove(p.mk); return !!p }

    // ---------- Xúc xắc ném từ cạnh trái qua giữa bàn, nảy vài cái rồi nằm đúng mặt.
    let thrown = null // { id, t0, value, q0, spinAxis, endQ }
    const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3()
    const startThrow = (id, value) => {
      const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2)
      const endQ = yaw.multiply(UP_Q[value] || UP_Q[1])
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize()
      const land = [0, 0] // luôn đáp ở cúp giữa bàn
      thrown = { id, t0: performance.now(), value, endQ, land, start: right.clone().multiplyScalar(-S * 1.0).setY(2.4), axis: new THREE.Vector3(Math.random() - 0.5, 0.3, Math.random() - 0.5).normalize() }
    }

    // ---------- Vụ nổ khi đá ngựa (lớp 2D trên bàn, vị trí chiếu từ 3D).
    const project = (obj, dy = 0.7) => {
      obj.getWorldPosition(tmpV); tmpV.y += dy
      tmpV.project(camera)
      return [(tmpV.x * 0.5 + 0.5) * W, (-tmpV.y * 0.5 + 0.5) * H]
    }
    const burst = (g) => {
      const [x, y] = project(g, 0.6)
      const d = document.createElement('div')
      d.className = 'l3-burst'; d.style.left = `${x}px`; d.style.top = `${y}px`
      d.innerHTML = '<i></i><span>💥</span>'
      fxLayer.appendChild(d)
      setTimeout(() => d.remove(), 900)
    }

    // ---------- Ngựa bị đá: bản sao bay văng lăn lộn, nảy trên bàn, nằm nghiêng rồi mờ dần; văng ra khỏi bàn thì rơi mất.
    const ghosts = []
    const LAUNCH_MS = KICK_HIT // ngựa bị đá văng ra đúng lúc chân sút trúng
    const spawnGhost = (it, seat, fwd, now) => {
      const g = makeHorse(seat, 'plain')
      g.userData.ring.visible = false
      g.rotation.order = 'YXZ'
      g.rotation.y = it.g.rotation.y
      const m = g.userData.mat
      m.transparent = true
      g.position.set(it.g.position.x + fwd[0] * 0.12, TOP, it.g.position.z + fwd[1] * 0.12)
      board.add(g)
      const side = (Math.random() - 0.5) * 0.45
      const sp = 3.4 + Math.random() * 1.0
      ghosts.push({
        g, m, t0: now, last: now, state: 'wait', bounces: 0,
        v: [(fwd[0] + -fwd[1] * side) * sp, 6.2 + Math.random() * 1.0, (fwd[1] + fwd[0] * side) * sp],
        // Lộn nhào mạnh: xoay nhanh quanh cả 3 trục.
        w: [(Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 8), (Math.random() - 0.5) * 12, (Math.random() < 0.5 ? -1 : 1) * (13 + Math.random() * 8)],
      })
    }
    const angDiff = (a, target) => Math.atan2(Math.sin(target - a), Math.cos(target - a)) // góc ngắn nhất từ a tới target
    const updateGhosts = (now) => {
      const half = S / 2 - 0.15
      for (let i = ghosts.length - 1; i >= 0; i--) {
        const o = ghosts[i], g = o.g
        const dt = Math.min(0.05, (now - o.last) / 1000); o.last = now
        let gone = false
        if (o.state === 'wait') {
          // Đứng chịu trận chờ cú sút, hơi run.
          g.rotation.z = Math.sin(now / 28) * 0.08
          if (now - o.t0 >= LAUNCH_MS) { o.state = 'fly'; burst(g) }
        } else if (o.state === 'fly' || o.state === 'fall') {
          o.v[1] -= 22 * dt
          g.position.x += o.v[0] * dt; g.position.y += o.v[1] * dt; g.position.z += o.v[2] * dt
          g.rotation.x += o.w[0] * dt; g.rotation.y += o.w[1] * dt; g.rotation.z += o.w[2] * dt
          const out = Math.abs(g.position.x) > half || Math.abs(g.position.z) > half
          if (o.state === 'fly' && out && g.position.y < 1.2) o.state = 'fall'
          if (o.state === 'fly' && g.position.y <= TOP + 0.2 && o.v[1] < 0) {
            // Nảy trên bàn, mỗi lần nảy yếu đi; nảy 2 lần hoặc hết đà thì nằm xuống.
            o.bounces++
            g.position.y = TOP + 0.2
            o.v[1] = -o.v[1] * 0.45; o.v[0] *= 0.62; o.v[2] *= 0.62
            o.w = o.w.map((x) => x * 0.7)
            if (o.bounces >= 3 || o.v[1] < 1.0) {
              o.state = 'lie'; o.lieT = now
              o.side = Math.abs(angDiff(g.rotation.x, Math.PI / 2)) < Math.abs(angDiff(g.rotation.x, -Math.PI / 2)) ? Math.PI / 2 : -Math.PI / 2
            }
          }
          if (o.state === 'fall') {
            // Rơi khỏi mép bàn: rơi tiếp xuống dưới, mờ dần rồi mất.
            if (g.position.y < -0.5) o.m.opacity = Math.max(0, 1 + (g.position.y + 0.5) / 3)
            if (g.position.y < -4) gone = true
          }
        } else if (o.state === 'lie') {
          // Nằm dài trên bàn: trượt nốt rồi dừng, xoay về tư thế nằm nghiêng.
          g.position.x += o.v[0] * dt; g.position.z += o.v[2] * dt
          o.v[0] *= Math.pow(0.02, dt); o.v[2] *= Math.pow(0.02, dt)
          const k = Math.min(1, dt * 14)
          g.rotation.x += angDiff(g.rotation.x, o.side) * k
          g.rotation.z += angDiff(g.rotation.z, 0) * k
          g.position.y += (TOP + 0.22 - g.position.y) * k
          const lt = now - o.lieT
          // Nằm dài ~1 giây cho thấy rõ rồi mới mờ dần.
          if (lt > 1000) o.m.opacity = Math.max(0, 1 - (lt - 1000) / 600)
          if (lt > 1600) gone = true
        }
        if (gone) { board.remove(g); ghosts.splice(i, 1) }
      }
    }

    // ---------- Vòng vẽ.
    let raf = 0, prevKick = {}, lastEvId = live.current.ev ? live.current.ev.id : 'none' // sự kiện có sẵn lúc mở bàn thì không phát lại
    // iPhone đôi khi ngừng gọi requestAnimationFrame (hay gặp khi trang đang dùng micro / voice) tới khi có thao tác
    // hệ thống như kéo thanh điều khiển: bàn cờ đứng hình dù ván vẫn chạy. Có đồng hồ dự phòng tự vẽ tiếp khi
    // quá 120ms không có khung hình nào.
    let lastFrame = performance.now()
    // Máy yếu (tụt dưới ~24 khung/giây vài giây liền): hạ dần độ nét và bóng đổ, nhớ mức này cho lần sau trên máy đó.
    let ema = 16, lastRaf = 0, evalAt = performance.now() + 3000, smoothFor = 0, raised = false
    const applyQuality = () => {
      lastSizeKey = ''
      fit()
      sun.castShadow = quality < 3
      if (quality >= 2 && sun.shadow.mapSize.x > 512) { sun.shadow.mapSize.set(512, 512); sun.shadow.map?.dispose(); sun.shadow.map = null }
    }
    applyQuality()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (lastRaf) { const d = now - lastRaf; if (d < 250) ema = ema * 0.92 + d * 0.08 }
      lastRaf = now
      if (now > evalAt) {
        evalAt = now + 2000
        // iPhone ở chế độ Nguồn điện thấp tự khoá 30 khung/giây (~33ms): đó không phải máy yếu, không hạ độ nét vì thế.
        if (ema > 42 && quality < Q_PR.length - 1) {
          quality++
          try { kho.setItem('aecg-ludo-q2', String(quality)) } catch {}
          applyQuality()
          ema = 16; evalAt = now + 3000; smoothFor = 0
        } else if (ema < 36 && quality > 0 && !raised) {
          // Mượt đủ 10 giây liền thì thử nâng lại 1 mức (mỗi lần mở bàn chỉ nâng 1 lần, tránh lên xuống liên tục).
          smoothFor += 2000
          if (smoothFor >= 10000) {
            quality--; raised = true; smoothFor = 0
            try { kho.setItem('aecg-ludo-q2', String(quality)) } catch {}
            applyQuality()
          }
        } else smoothFor = 0
      }
      tick(now)
    }
    // Chỉ vẽ thay khi khung hình ngừng hẳn (không chen vào lúc máy chỉ chậm, kẻo càng nặng thêm).
    const watchdog = setInterval(() => {
      const t = performance.now()
      if (document.visibilityState === 'visible' && t - lastFrame > 400) tick(t)
    }, 100)
    const tick = (now) => {
      lastFrame = performance.now()
      const P = live.current
      if (P.pixel !== lastPixel) { lastPixel = P.pixel; fit() }
      board.rotation.y = (-P.angle * Math.PI) / 180
      if (Math.abs(cam.az - want.az) + Math.abs(cam.el - want.el) + Math.abs(cam.zoom - want.zoom) > 1e-4) {
        cam.az += (want.az - cam.az) * 0.2; cam.el += (want.el - cam.el) * 0.2; cam.zoom += (want.zoom - cam.zoom) * 0.2
        placeCamera()
      }

      // Ngựa
      const seen = new Set()
      const yardCount = {}
      for (const p of P.players) {
        const shownOf = (k) => P.disp[`${p.name}:${k}`] ?? p.pieces[k]
        const yard = [0, 1, 2, 3].filter((k) => shownOf(k) < 0)
        // Con đứng trong chuồng: ưu tiên con đang nằm sẵn (không phải con vừa bị đá còn đang bay về), để chuồng không trống.
        const yardRep = yard.find((k) => !P.kick[`${p.name}:${k}`]) ?? yard[0]
        yardCount[p.seat] = yard.length
        const yardCan = P.showMovable && p.name === P.me ? yard.find((k) => P.movable.includes(k)) : undefined
        p.pieces.forEach((q, k) => {
          const key = `${p.name}:${k}`
          const shown = shownOf(k)
          const inYard = shown < 0
          const kickSt = P.kick[key]
          let it = pieces.get(key)
          if (!it && !knightGoc) return // đợi tải xong mô hình ngựa
          // Đổi màu (chọn màu ở phòng chờ / ván mới) thì dựng lại ngựa đúng màu.
          if (it && it.seat !== p.seat) { board.remove(it.g); pieces.delete(key); it = null }
          if (!it) { it = { g: makeHorse(p.seat, 'plain'), last: null, seat: p.seat }; board.add(it.g); pieces.set(key, it) }
          seen.add(key)
          // Đang bị đá: ngựa thật ẩn đi (bản sao bay văng thay), hiện lại trong chuồng khi xong cảnh đá.
          it.g.visible = !(inYard && k !== yardRep) && shown !== undefined && kickSt !== 'hit' && kickSt !== 'fly'
          const mk = inYard ? yardCan : k
          const can = P.showMovable && p.name === P.me && mk !== undefined && P.movable.includes(mk)
          it.mk = can ? mk : undefined
          // Đích hiện tại; đổi ô thì bắt đầu một cú nhảy (về chuồng: bay vòng cung xa + xoay).
          const [tx, tz] = toWorld(posOf(p.seat, shown, k))
          const sig = `${shown}`
          if (it.last === null) { it.g.position.set(tx, TOP, tz); it.last = sig; it.from = [tx, tz]; it.to = [tx, tz]; it.t0 = 0; it.dur = 1 }
          else if (it.last !== sig) {
            const home = shown < 0
            it.from = [it.g.position.x, it.g.position.z]; it.to = [tx, tz]; it.t0 = now
            const far = !home && Math.hypot(tx - it.from[0], tz - it.from[1]) > 1.2 // đổi chỗ: bay vòng cung
            it.dur = home ? 1000 : far ? 900 : HOP_MS; it.arc = home ? 3.2 : far ? 2.4 : 0.42; it.spin = home ? Math.PI * 4 : far ? Math.PI * 2 : 0
            // Nhảy vào ô có ngựa đối phương (kể cả vừa ra chuồng nhảy xa tới ô xuất phát): thay bằng cú nhảy-sút.
            it.kickHop = !home && kickSt === 'kick'
            if (it.kickHop) { it.dur = KICK_HOP_MS; it.arc = 0; it.kickH = far ? 1.7 : 1 }
            it.last = sig
          }
          const t = Math.min(1, (now - it.t0) / it.dur)
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
          it.g.position.x = it.from[0] + (it.to[0] - it.from[0]) * e
          it.g.position.z = it.from[1] + (it.to[1] - it.from[1]) * e
          let y = TOP + Math.sin(Math.PI * t) * (it.arc || 0)
          if (can) y += 0.08 + Math.abs(Math.sin(now / 220)) * 0.16 // nhún nhún mời bấm
          it.g.position.y = y
          // Hướng mặt: đang nhảy nhìn theo hướng nhảy, đứng yên nhìn về ô kế tiếp.
          const look = (a, b) => { const [ax, az] = toWorld(posOf(p.seat, a, k)), [bx, bz] = toWorld(posOf(p.seat, b, k)); return Math.hypot(bx - ax, bz - az) > 1e-3 ? Math.atan2(bz - az, -(bx - ax)) : null }
          let want = shown < 0 ? look(-1, 0) : shown >= FINISH ? look(shown - 1, shown) : t < 1 ? Math.atan2(it.to[1] - it.from[1], -(it.to[0] - it.from[0])) : look(shown, shown + 1)
          if (want == null) want = it.g.rotation.y
          let dr = want - it.g.rotation.y
          dr = Math.atan2(Math.sin(dr), Math.cos(dr))
          it.g.rotation.y += dr * 0.25
          if (it.spin && t < 1) it.g.rotation.y += it.spin * 0.016
          // Ngựa đá: cú nhảy-sút (KICK_HOP_MS) từ ô trước sang ô đối phương. Nửa đường đầu bật lên, giữa đường khựng lại
          // gồng chậm: đầu chúi tới trước, đuôi cong ra sau (như kéo máy bắn đá), rồi bật ngược lại sút dứt khoát, đáp và đứng lại.
          if (kickSt === 'kick' || (it.kickHop && t < 1)) {
            if (kickSt === 'kick' && prevKick[key] !== 'kick') it.kickT0 = now
            const hop = it.kickHop && it.t0 >= (it.kickT0 || 0) - 50
            const kt = now - (hop ? it.t0 : it.kickT0)
            const [ax, az] = hop ? it.from : it.to, [bx, bz] = it.to
            let f, h, tilt
            if (kt < 180) { const u = kt / 180; f = 0.5 * (1 - (1 - u) ** 2); h = 0.6 * Math.sin((u * Math.PI) / 2); tilt = 0.15 * u }
            else if (kt < KICK_HIT - 50) { const u = (kt - 180) / (KICK_HIT - 230), e = 1 - (1 - u) ** 3; f = 0.5 + 0.05 * e; h = 0.6 + 0.14 * e; tilt = 0.15 + 0.75 * e }
            else if (kt < KICK_HIT + 20) { const u = (kt - KICK_HIT + 50) / 70; f = 0.55 + 0.45 * u * u; h = 0.74 - 0.62 * u * u; tilt = 0.9 - 1.65 * u }
            else { const u = Math.min(1, (kt - KICK_HIT - 20) / 160); f = 1; h = 0.12 * (1 - u); tilt = -0.75 * (1 - u) }
            it.g.position.x = ax + (bx - ax) * f
            it.g.position.z = az + (bz - az) * f
            it.g.position.y = TOP + h * (hop ? it.kickH || 1 : 1)
            // rotation.z dương là chúi đầu tới trước, đuôi cong ra sau (mũi ngựa hướng -x của mô hình): lấy đà dương, sút thì bật ngược lại.
            it.g.rotation.z = tilt
          } else it.g.rotation.z *= 0.8
          // Bị đá: tạo bản sao bay văng theo hướng ngựa đá đang nhìn.
          if (kickSt === 'hit' && prevKick[key] !== 'hit') {
            const atk = Object.keys(P.kick).find((x) => P.kick[x] === 'kick')
            const ai = atk && pieces.get(atk)
            let fwd
            // Hướng sút = hướng bước nhảy cuối của ngựa đá (đứng yên thì theo hướng mặt).
            // Hướng sút: từ ngựa đá (đang lấy đà ở ô trước) tới ngựa bị đá; trùng chỗ thì theo bước nhảy cuối.
            const dx = ai ? it.g.position.x - ai.g.position.x : 0, dz = ai ? it.g.position.z - ai.g.position.z : 0, dl = Math.hypot(dx, dz)
            const hx = ai ? ai.to[0] - ai.from[0] : 0, hz = ai ? ai.to[1] - ai.from[1] : 0, hl = Math.hypot(hx, hz)
            if (ai && dl > 0.15) fwd = [dx / dl, dz / dl]
            else if (ai && hl > 0.05) fwd = [hx / hl, hz / hl]
            else if (ai) fwd = [-Math.cos(ai.g.rotation.y), Math.sin(ai.g.rotation.y)]
            else { const l = Math.hypot(it.g.position.x, it.g.position.z) || 1; fwd = [it.g.position.x / l, it.g.position.z / l] }
            spawnGhost(it, p.seat, fwd, now)
          }
          let sc = HS
          // Về đích: tới cúp thì nảy lên rồi thu nhỏ biến mất (số ngựa về đích đã hiện trên thẻ người chơi).
          if (shown >= FINISH) {
            if (it.finT == null) it.finT = it.t0 + it.dur
            const ft = (now - it.finT) / 700
            if (ft > 0) { sc *= Math.max(0, 1 - ft); it.g.position.y += Math.sin(Math.min(1, ft) * Math.PI) * 0.6; it.g.rotation.y += 0.15 }
            if (ft >= 1) it.g.visible = false
          } else it.finT = null
          it.g.scale.set(sc, sc, sc * THIN)
          const target = !!P.aim && P.aim.ok(key)
          const picked = !!P.aim && (P.aim.picked || []).includes(key)
          it.g.userData.ring.visible = false
          const auraCol = picked ? AURA.picked : target ? (P.aim.kind === 'own' ? AURA.own : AURA.foe) : can ? AURA.can : null
          let au = auras.get(key)
          if (auraCol && it.g.visible) {
            if (!au) { au = makeAura(); auras.set(key, au); board.add(au) }
            au.position.set(it.g.position.x, TOP, it.g.position.z)
            au.userData.update(now, auraCol, picked || target)
          } else if (au) { board.remove(au); auras.delete(key) }
          // Choáng: ngựa xám tối lại.
          const isStun = P.stun.includes(key)
          it.g.userData.mat.emissive.setRGB(can ? 0.18 + 0.12 * Math.sin(now / 200) : target ? 0.12 + 0.1 * Math.sin(now / 150) : 0, can ? 0.14 : 0, 0)
          it.g.userData.mat.color.set(isStun ? '#7d7d86' : COL[p.seat])
          // Khiên: bong bóng quanh ngựa
          let bub = bubbles.get(key)
          if (P.shield.includes(key) && it.g.visible) {
            if (!bub) { bub = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), shieldMat); bubbles.set(key, bub); board.add(bub) }
            bub.position.set(it.g.position.x, it.g.position.y + 0.5, it.g.position.z)
          } else if (bub) { board.remove(bub); bubbles.delete(key) }
          // Choáng: sao quay trên đầu
          let st = starsOf.get(key)
          if (isStun && it.g.visible) {
            if (!st) { st = makeStars(); starsOf.set(key, st); board.add(st) }
            st.position.set(it.g.position.x, it.g.position.y + 1.25, it.g.position.z)
            st.children.forEach((c) => { const a = c.userData.a + now / 400; c.position.set(Math.cos(a) * 0.38, Math.sin(now / 300 + c.userData.a) * 0.06, Math.sin(a) * 0.38) })
          } else if (st) { board.remove(st); starsOf.delete(key) }
        })
      }
      prevKick = { ...P.kick }
      updateGhosts(now)
      for (const [key, it] of pieces) if (!seen.has(key)) { board.remove(it.g); pieces.delete(key) }

      // Sét đang phát
      let flash = 0, boltLit = 0
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]
        if (b.t0 === null) b.t0 = now // tính giờ từ khung đầu tiên đã vẽ (lần đầu nạp ảnh lên GPU có thể khựng, không để sét chạy hết khi chưa kịp hiện)
        const f = Math.floor(((now - b.t0) / 1000) * BOLT_FPS)
        if (f >= BOLT_FRAMES) { scene.remove(b.sprite); b.sprite.material.map.dispose(); b.sprite.material.dispose(); bolts.splice(i, 1); continue }
        b.sprite.material.map.offset.set((f % 4) / 4, 1 - (Math.floor(f / 4) + 1) / 3)
        boltLit = Math.max(boltLit, 26 * BOLT_LIT[f])
        flash = Math.max(flash, BOLT_FLASH[f] || 0)
      }
      wrap.style.setProperty('--flash', flash)
      boltLight.intensity = boltLit

      // Hộp quà trên các ô
      shieldMat.uniforms.t.value = now / 1000
      const wantBoxes = new Set(P.boxes || [])
      for (const c of wantBoxes) if (!gifts.has(c)) {
        const gft = makeGift(); const [gx, gz] = toWorld(posOf(0, c, 0))
        gft.position.set(gx, TOP, gz); gft.userData.born = now; gifts.set(c, gft); board.add(gft)
      }
      for (const [c, gft] of gifts) if (!wantBoxes.has(c)) { board.remove(gft); gifts.delete(c) }
      for (const [c, gft] of gifts) {
        const b = gft.userData.box, grow = Math.min(1, (now - gft.userData.born) / 400)
        b.position.y = 0.32 + Math.sin(now / 450 + c) * 0.07
        b.rotation.y = now / 900 + c
        b.scale.setScalar(grow * (1 + 0.04 * Math.sin(now / 200 + c)))
        gft.userData.glow.material.opacity = 0.25 + 0.15 * Math.sin(now / 300 + c)
      }
      // Sét đánh: chớp sáng + tia sét 2D ở chỗ ngựa bị đánh
      if (P.ev && P.ev.id !== lastEvId) {
        if (P.ev.type === 'use' && P.ev.item === 'bolt' && pieces.get(P.ev.key)) {
          const target = pieces.get(P.ev.key).g.getWorldPosition(new THREE.Vector3())
          const tex = loadBoltTex().clone()
          tex.needsUpdate = true
          tex.offset.set(0, 2 / 3) // khung đầu tiên
          const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }))
          sprite.center.set(0.5, 0.03) // chân sét cắm đúng vào ngựa
          const H = 4.6
          sprite.scale.set(H * 0.488, H, 1)
          sprite.position.set(target.x, TOP, target.z)
          sprite.renderOrder = 10
          boltLight.position.set(target.x, 1.6, target.z)
          scene.add(sprite)
          bolts.push({ sprite, t0: null })
        }
        lastEvId = P.ev.id
      }

      // Nhãn ×N trên chuồng (2D, chiếu từ 3D).
      for (const p of P.players) {
        const n = yardCount[p.seat]
        let b = badges.get(p.seat)
        if (!b) { b = document.createElement('b'); b.className = 'l3-count'; b.style.background = COL[p.seat]; badgeLayer.appendChild(b); badges.set(p.seat, b) }
        if (n > 1) {
          const rep = [...pieces.entries()].find(([k, it]) => k.startsWith(`${p.name}:`) && it.g.visible && (P.disp[k] ?? p.pieces[+k.split(':')[1]]) < 0)
          if (rep) { const [x, y1] = project(rep[1].g, 1.4), [, y0] = project(rep[1].g, 0); const y = Math.min(y1, y0 - 34) /* nhìn từ trên thì đẩy nhãn lên khỏi che ngựa */; // chỉ ghi DOM khi đổi để khỏi dàn trang lại mỗi khung hình
            const L = `${Math.round(x)}px`, T = `${Math.round(y)}px`, txt = `×${n}`
            if (b.style.left !== L) b.style.left = L
            if (b.style.top !== T) b.style.top = T
            if (b.textContent !== txt) b.textContent = txt
            if (b.style.display) b.style.display = ''
          } else if (b.style.display !== 'none') b.style.display = 'none'
        } else if (b.style.display !== 'none') b.style.display = 'none'
      }
      for (const [seat, b] of badges) if (!P.players.some((p) => p.seat === seat)) { b.remove(); badges.delete(seat) }

      // Xúc xắc
      // Xúc xắc lăn ngay lúc mình bấm ĐỔ (P.thr.pending, chưa có kết quả): ném với mặt tạm, có kết quả thì đổi mặt dừng;
      // máy chủ trả lời chậm thì cho lăn lơ lửng gần đáp (giữ t ≤ 0.7) tới khi có kết quả.
      const pending = !!P.thr?.pending
      const show = P.thr && (P.dice > 0 || pending) && (P.flying || P.holding)
      if (show && (!thrown || thrown.id !== P.thr.id)) startThrow(P.thr.id, P.dice || 1 + Math.floor(Math.random() * 6))
      if (show && thrown && !pending && P.dice > 0 && thrown.value !== P.dice) {
        thrown.value = P.dice
        thrown.endQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2).multiply(UP_Q[P.dice] || UP_Q[1])
      }
      if (show && thrown && pending && now - thrown.t0 > 1100 * 0.7) thrown.t0 = now - 1100 * 0.7
      dice.visible = !!show && !!thrown
      if (dice.visible) {
        const T = 1100, t = Math.min(1, (now - thrown.t0) / T)
        const ex = 1 - Math.pow(1 - t, 2.2)
        dice.position.x = thrown.start.x * (1 - ex) + thrown.land[0] * ex
        dice.position.z = thrown.start.z * (1 - ex) + thrown.land[1] * ex
        // Nảy 3 lần, mỗi lần thấp dần.
        const bounces = [[0, 0.42, 2.4], [0.42, 0.72, 0.9], [0.72, 0.9, 0.35], [0.9, 1, 0.1]]
        let by = 0
        for (const [a, b, hgt] of bounces) if (t >= a && t <= b) { const u = (t - a) / (b - a); by = a === 0 ? thrown.start.y * (1 - u) + Math.sin(Math.PI * u) * 0.6 : Math.sin(Math.PI * u) * hgt }
        dice.position.y = TOP + 0.58 + by
        if (t < 0.8) { tmpQ.setFromAxisAngle(thrown.axis, 0.32 * (1 - t)); dice.quaternion.premultiply(tmpQ) } else dice.quaternion.slerp(thrown.endQ, 0.25)
        if (t >= 1) dice.quaternion.copy(thrown.endQ)
      }

      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      clearInterval(watchdog)
      ro.disconnect()
      clearInterval(refit)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMovePtr)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
      renderer.dispose()
      canvas.remove()
      for (const b of badges.values()) b.remove()
    }
  }, [])

  return (
    <div className={`l4 ${props.locked ? 'locked' : ''}`} ref={wrapRef}>
      <div className="l4-badges" />
      <div className="l4-fx" />
    </div>
  )
}
