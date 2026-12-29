/*!
 * 四猫飞车 · AAA Three.js PBR, Soft Shadows, HDR Sky IBL, Bloom & Volumetric VFX Renderer
 * Official KuroCat Skill (KCS-CAT-BOX-GP) · 《老街喵工地》 (Old Street Cat Site) · MIT License
 *
 * Offline Three.js r188 engine featuring:
 * - Equirectangular painterly sky panorama + PMREM HDR IBL reflections
 * - Follow-camera 2048x2048 PCFSoftShadowMap afternoon sun + dynamic exhaust PointLight
 * - Multi-pass EffectComposer: RenderPass -> UnrealBloomPass -> Radial Speed Blur -> OutputPass (ACES)
 * - Runtime Sobel tangent-space normal maps & composited Nano Banana HD architecture/road textures
 * - True 3D UV-mapped European old-street cat boutiques (awnings, roof tiles, glowing windows, neon signs)
 * - All 6 iconic landmarks: Green-Yellow Cat-Ear Arch, Safety Cat Factory Gate & Cranes, Ferris Wheel,
 *   Cat-Paw Containers + 32-seg Curved Steel Pipes with Cat-Ear Collars, 48-seg Twin Golden Cat-Ear Bridge
 * - 21k-tri S-Class Super-Kart + 9k-tri velvet-fur KuroCat + Quad Volumetric Plasma / Rainbow CWW VFX
 */
(function (root, factory) {
  var api = factory();
  if (root) root.CatBoxGp3D = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var TAU = Math.PI * 2;
  // Warm golden summer afternoon sun direction: normalize(-0.48, 0.72, -0.50)
  var SUN_X = -0.4803;
  var SUN_Y = 0.7204;
  var SUN_Z = -0.5003;

  // Exact QUAD exhaust nozzle coordinates of procedural `superkart` (fallback)
  var QUAD_NOZZLES = [
    { x: -0.66, y: 0.98, z: 1.74, dx: -0.06, dy: 0.04, dz: 0.997, upper: true, side: -1 },
    { x:  0.66, y: 0.98, z: 1.74, dx:  0.06, dy: 0.04, dz: 0.997, upper: true, side:  1 },
    { x: -0.49, y: 0.43, z: 1.84, dx: -0.04, dy: 0.02, dz: 0.999, upper: false, side: -1 },
    { x:  0.49, y: 0.43, z: 1.84, dx:  0.04, dy: 0.02, dz: 0.999, upper: false, side:  1 },
  ];

  // Exact per-kart Blender 5.3 exhaust nozzle tips & jet directions (world-scaled 1.06x)
  var NOZZLES_BY_KART = {
    box_rookie: [
      { x: -0.3114, y: 0.7089, z: 1.5788, dx: -0.1563, dy: 0.2586, dz: 0.9533, upper: true, side: -1, wScale: 0.88, sparkStyle: 'ember' },
      { x:  0.3114, y: 0.7089, z: 1.5788, dx:  0.1563, dy: 0.2586, dz: 0.9533, upper: true, side:  1, wScale: 0.88, sparkStyle: 'ember' },
    ],
    mecha_reno: [
      { x: -0.3763, y: 1.0066, z: 1.6565, dx:  0.0000, dy: 0.1305, dz: 0.9914, upper: true,  side: -1, wScale: 1.32 },
      { x:  0.3763, y: 1.0066, z: 1.6565, dx:  0.0000, dy: 0.1305, dz: 0.9914, upper: true,  side:  1, wScale: 1.32 },
      { x: -0.4771, y: 0.6493, z: 1.6857, dx: -0.3152, dy: 0.0788, dz: 0.9457, upper: false, side: -1, wScale: 0.70 },
      { x:  0.4771, y: 0.6493, z: 1.6857, dx:  0.3152, dy: 0.0788, dz: 0.9457, upper: false, side:  1, wScale: 0.70 },
    ],
    apex_aurora: [
      { x: -0.6784, y: 0.4770, z: 1.7808, dx: -0.1539, dy: 0.0770, dz: 0.9851, upper: true,  side: -1, wScale: 0.96 },
      { x: -0.4664, y: 0.4431, z: 1.8232, dx: -0.0877, dy: 0.0672, dz: 0.9939, upper: false, side: -1, wScale: 0.96 },
      { x:  0.4664, y: 0.4431, z: 1.8232, dx:  0.0877, dy: 0.0672, dz: 0.9939, upper: false, side:  1, wScale: 0.96 },
      { x:  0.6784, y: 0.4770, z: 1.7808, dx:  0.1539, dy: 0.0770, dz: 0.9851, upper: true,  side:  1, wScale: 0.96 },
    ],
  };
  var QUAD_NOZZLES_GLB = NOZZLES_BY_KART.apex_aurora;

  var BREED_PALETTE = {
    black:               { fur: [0.068, 0.075, 0.098], sheen: [0.42, 0.48, 0.64], inner: [0.94, 0.58, 0.68], eye: [0.20, 0.90, 0.72] },
    'orange-tabby':      { fur: [0.92, 0.50, 0.16], sheen: [1.00, 0.80, 0.52], inner: [0.98, 0.64, 0.62], eye: [0.26, 0.86, 0.44] },
    ginger:              { fur: [0.94, 0.54, 0.18], sheen: [1.00, 0.82, 0.54], inner: [0.98, 0.66, 0.64], eye: [0.28, 0.88, 0.46] },
    garfield:            { fur: [0.95, 0.52, 0.14], sheen: [1.00, 0.82, 0.52], inner: [0.98, 0.64, 0.60], eye: [0.26, 0.86, 0.44] },
    tabby:               { fur: [0.68, 0.56, 0.44], sheen: [0.88, 0.80, 0.70], inner: [0.94, 0.64, 0.68], eye: [0.34, 0.88, 0.46] },
    tuxedo:              { fur: [0.90, 0.92, 0.97], sheen: [1.00, 1.00, 1.00], inner: [0.96, 0.62, 0.74], eye: [0.22, 0.84, 0.98] },
    cow:                 { fur: [0.92, 0.94, 0.98], sheen: [1.00, 1.00, 1.00], inner: [0.96, 0.62, 0.74], eye: [0.24, 0.86, 0.98] },
    bicolor:             { fur: [0.88, 0.90, 0.95], sheen: [0.98, 0.98, 1.00], inner: [0.96, 0.64, 0.74], eye: [0.26, 0.86, 0.98] },
    siamese:             { fur: [0.85, 0.74, 0.58], sheen: [0.96, 0.88, 0.76], inner: [0.80, 0.54, 0.58], eye: [0.24, 0.76, 0.98] },
    ragdoll:             { fur: [0.92, 0.88, 0.82], sheen: [1.00, 0.98, 0.95], inner: [0.95, 0.68, 0.76], eye: [0.20, 0.76, 1.00] },
    white:               { fur: [0.94, 0.95, 0.98], sheen: [1.00, 0.98, 0.96], inner: [0.98, 0.66, 0.76], eye: [0.30, 0.88, 0.98] },
    calico:              { fur: [0.92, 0.85, 0.74], sheen: [0.98, 0.92, 0.78], inner: [0.96, 0.64, 0.70], eye: [0.96, 0.74, 0.20] },
    'british-shorthair': { fur: [0.46, 0.52, 0.60], sheen: [0.76, 0.82, 0.90], inner: [0.92, 0.66, 0.72], eye: [0.96, 0.74, 0.18] },
    'russian-blue':      { fur: [0.38, 0.45, 0.56], sheen: [0.72, 0.80, 0.92], inner: [0.88, 0.64, 0.70], eye: [0.26, 0.92, 0.58] },
    'fan-blue-cat':      { fur: [0.32, 0.62, 0.92], sheen: [0.72, 0.88, 1.00], inner: [0.98, 0.66, 0.78], eye: [0.98, 0.82, 0.24] },
  };

  function parseHexRgb01(hex) {
    if (typeof hex !== 'string') return null;
    var s = hex.trim().replace(/^#/, '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
    return [
      parseInt(s.slice(0, 2), 16) / 255,
      parseInt(s.slice(2, 4), 16) / 255,
      parseInt(s.slice(4, 6), 16) / 255,
    ];
  }

  /* --------------------------------------------------- Math & Color Helpers */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function srgbToLin(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function makeSrgbColor(THREE, rgb) {
    var col = new THREE.Color();
    col.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);
    return col;
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function makeScaledCanvas(w, h, scale) {
    var sc = scale || 0.5;
    var c = document.createElement('canvas');
    c.width = Math.max(64, Math.round(w * sc));
    c.height = Math.max(64, Math.round(h * sc));
    var ctx = c.getContext('2d');
    if (ctx) ctx.scale(sc, sc);
    return c;
  }

  function poly2D(ctx, pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function ell2D(ctx, x, y, rx, ry, fill, stroke, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function roundRect2D(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad); ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad); ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawPawPrint2D(ctx, cx, cy, r, fillStyle) {
    ctx.save();
    ell2D(ctx, cx, cy + r * 0.24, r * 0.56, r * 0.44, fillStyle);
    var toes = [
      [-0.58, -0.22, 0.22, -0.25],
      [-0.21, -0.49, 0.24, -0.08],
      [ 0.21, -0.49, 0.24,  0.08],
      [ 0.58, -0.22, 0.22,  0.25],
    ];
    for (var i = 0; i < 4; i++) {
      ell2D(ctx, cx + toes[i][0] * r, cy + toes[i][1] * r, toes[i][2] * r * 0.92, toes[i][2] * r * 1.12, fillStyle, null, toes[i][3]);
    }
    ctx.restore();
  }

  function drawBronzeManhole2D(ctx, cx, cy, r) {
    ctx.save();
    ell2D(ctx, cx, cy, r + 6, r + 6, 'rgba(28,22,18,0.72)');
    var mg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    mg.addColorStop(0, '#ae8664');
    mg.addColorStop(0.45, '#7f5e44');
    mg.addColorStop(1, '#4b3525');
    ell2D(ctx, cx, cy, r, r, mg);
    ctx.lineWidth = 4;
    ell2D(ctx, cx, cy, r * 0.85, r * 0.85, null, 'rgba(38,24,14,0.78)');
    ctx.lineWidth = 2.5;
    ell2D(ctx, cx, cy, r * 0.74, r * 0.74, null, 'rgba(226,192,154,0.44)');
    ctx.strokeStyle = 'rgba(42,28,18,0.58)';
    ctx.lineWidth = 3;
    for (var k = 0; k < 16; k++) {
      var a = (k / 16) * TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75);
      ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
      ctx.stroke();
    }
    drawPawPrint2D(ctx, cx + 2.5, cy + 3.0, r * 0.48, 'rgba(34,21,12,0.68)');
    drawPawPrint2D(ctx, cx, cy, r * 0.48, '#ba916c');
    ctx.restore();
  }

  function drawSunburst2D(ctx, cx, cy, radius, numRays, colA, colB) {
    for (var i = 0; i < numRays; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, (i / numRays) * TAU, ((i + 0.5) / numRays) * TAU);
      ctx.closePath();
      ctx.fill();
    }
  }

  function tileImage2D(ctx, img, w, h, repsX, repsY) {
    var tw = w / repsX;
    var th = h / repsY;
    for (var y = 0; y < repsY; y++) {
      for (var x = 0; x < repsX; x++) {
        ctx.drawImage(img, x * tw, y * th, tw + 0.5, th + 0.5);
      }
    }
  }

  /* --------------------------------------------------- Runtime Sobel Normal Maps */

  function computeSobelRgba(srcCanvasOrImg, strength, size, outRgba) {
    var tmp = makeCanvas(size, size);
    var tctx = tmp.getContext('2d');
    tctx.drawImage(srcCanvasOrImg, 0, 0, size, size);
    var px = tctx.getImageData(0, 0, size, size).data;
    tmp.width = 0;
    tmp.height = 0;
    var lum = new Float32Array(size * size);
    for (var i = 0, p = 0; i < lum.length; i++, p += 4) {
      lum[i] = (px[p] * 0.299 + px[p + 1] * 0.587 + px[p + 2] * 0.114) / 255.0;
    }

    var rgba = outRgba || new Uint8Array(size * size * 4);
    var mask = size - 1;
    var isPow2 = (size & mask) === 0;

    function sampleL(x, y) {
      var wx = isPow2 ? (x & mask) : ((x % size) + size) % size;
      var wy = isPow2 ? (y & mask) : ((y % size) + size) % size;
      return lum[wy * size + wx];
    }

    // Store row y from top-down canvas row (size - 1 - y) so DataTexture (flipY=false)
    // matches CanvasTexture (flipY=true) pixel-for-pixel in OpenGL tangent space (+X right, +Y up).
    for (var y = 0; y < size; y++) {
      var cy = size - 1 - y;
      for (var x = 0; x < size; x++) {
        var tl = sampleL(x - 1, cy - 1);
        var tc = sampleL(x,     cy - 1);
        var tr = sampleL(x + 1, cy - 1);
        var ml = sampleL(x - 1, cy);
        var mr = sampleL(x + 1, cy);
        var bl = sampleL(x - 1, cy + 1);
        var bc = sampleL(x,     cy + 1);
        var br = sampleL(x + 1, cy + 1);

        var dX = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
        var dY = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

        var nx = -dX * strength;
        var ny =  dY * strength;
        var nz = 1.0;
        var inv = 1.0 / (Math.hypot(nx, ny, nz) || 1.0);
        var idx = (y * size + x) * 4;
        rgba[idx]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
        rgba[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
        rgba[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
        rgba[idx + 3] = 255;
      }
    }
    return rgba;
  }

  function buildSobelNormalTexture(THREE, srcCanvasOrImg, strength, size, repeatX, repeatY, maxAniso) {
    var capped = Math.min(size || 192, 192);
    var rgba = computeSobelRgba(srcCanvasOrImg, strength, capped);
    var tex = new THREE.DataTexture(rgba, capped, capped, THREE.RGBAFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.flipY = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = maxAniso || 4;
    tex.needsUpdate = true;
    return tex;
  }

  function updateSobelNormalTexture(tex, srcCanvasOrImg, strength) {
    var size = tex.image.width;
    computeSobelRgba(srcCanvasOrImg, strength, size, tex.image.data);
    tex.needsUpdate = true;
  }

  /* --------------------------------------------------- Procedural & HD Texture Suite */

  function configureColorTex(THREE, tex, repeat, maxAniso, repeatX, repeatY) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = maxAniso || 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createTextureSuite(THREE, maxAniso, onSkyLoaded) {
    var hdLib = (typeof window !== 'undefined' && window.CAT_GP_TEXTURES_HD) || {};
    var hdImgs = {};
    var hdListeners = {};

    function onHdReady(key, cb) {
      if (hdImgs[key]) { cb(hdImgs[key]); return; }
      if (!hdListeners[key]) hdListeners[key] = [];
      hdListeners[key].push(cb);
    }

    // 1. Road Alley (512x512 backing via 0.5x scaled canvas — 4x lower RAM!)
    var roadAlleyC = makeScaledCanvas(1024, 1024, 0.5);
    function drawRoadAlley(img) {
      var ctx = roadAlleyC.getContext('2d'), w = 1024, h = 1024;
      if (img) {
        tileImage2D(ctx, img, w, h, 2, 2);
        // Subtle sunlit warm cohesion tint
        ctx.fillStyle = 'rgba(218, 206, 188, 0.09)';
        ctx.fillRect(0, 0, w, h);
      } else {
        var g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#6a6359'); g.addColorStop(0.5, '#91897e'); g.addColorStop(1, '#6a6359');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
      // Subtle outer curb shadow + dual tire rubber grooves
      var edgeG = ctx.createLinearGradient(0, 0, w, 0);
      edgeG.addColorStop(0, 'rgba(30,26,22,0.28)');
      edgeG.addColorStop(0.07, 'rgba(30,26,22,0)');
      edgeG.addColorStop(0.93, 'rgba(30,26,22,0)');
      edgeG.addColorStop(1, 'rgba(30,26,22,0.28)');
      ctx.fillStyle = edgeG; ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(26,24,22,0.14)';
      ctx.fillRect(w * 0.22, 0, w * 0.14, h);
      ctx.fillRect(w * 0.64, 0, w * 0.14, h);

      // Crisp golden-yellow outer curb lines (concept_02 & concept_05!)
      ctx.fillStyle = 'rgba(244, 192, 46, 0.88)';
      ctx.fillRect(w * 0.030, 0, 18, h);
      ctx.fillRect(w * 0.952, 0, 18, h);

      // Clean white dashed center lane line
      ctx.fillStyle = 'rgba(250, 246, 238, 0.80)';
      ctx.fillRect(w * 0.492, 48, 18, 224);
      ctx.fillRect(w * 0.492, 560, 18, 224);

      // Detailed embossed bronze cat-paw manhole covers (concept_02 & concept_05!)
      drawBronzeManhole2D(ctx, w * 0.18, h * 0.30, 66);
      drawBronzeManhole2D(ctx, w * 0.81, h * 0.76, 62);
    }
    drawRoadAlley(null);
    var roadAlleyTex = configureColorTex(THREE, new THREE.CanvasTexture(roadAlleyC), true, maxAniso);
    var roadAlleyNorm = buildSobelNormalTexture(THREE, roadAlleyC, 2.2, 512, 1, 1, maxAniso);
    onHdReady('asphalt', function (img) {
      drawRoadAlley(img);
      roadAlleyTex.needsUpdate = true;
      updateSobelNormalTexture(roadAlleyNorm, roadAlleyC, 2.2);
    });

    // 2. Road Concrete (512x512 backing via 0.5x scaled canvas)
    var roadConcC = makeScaledCanvas(1024, 1024, 0.5);
    function drawRoadConcrete(img) {
      var ctx = roadConcC.getContext('2d'), w = 1024, h = 1024;
      if (img) {
        tileImage2D(ctx, img, w, h, 2, 2);
        ctx.fillStyle = 'rgba(224, 210, 190, 0.24)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#bcb0a0'; ctx.fillRect(0, 0, w, h);
      }
      // Slab joints & tire dust grooves
      ctx.fillStyle = 'rgba(62,54,44,0.11)';
      ctx.fillRect(w * 0.22, 0, w * 0.15, h);
      ctx.fillRect(w * 0.63, 0, w * 0.15, h);
      ctx.fillStyle = 'rgba(54,48,40,0.28)';
      ctx.fillRect(0, 0, w, 6);
      ctx.fillRect(0, h * 0.5, w, 5);
      ctx.fillRect(w * 0.5 - 2, 0, 4, h);
      // Outer painted edge lines
      ctx.fillStyle = 'rgba(250,247,238,0.58)';
      ctx.fillRect(w * 0.044, 0, 16, h);
      ctx.fillRect(w * 0.940, 0, 16, h);
      // Crisp White Painted Cat-Paw Directional Forward Arrow (Canvas UP = UV v=1 = Track Forward!)
      poly2D(ctx, [[512, 348], [634, 496], [562, 496], [562, 892], [462, 892], [462, 496], [390, 496]], 'rgba(252,250,244,0.86)');
      drawPawPrint2D(ctx, 512, 202, 106, 'rgba(252,250,244,0.88)');
    }
    drawRoadConcrete(null);
    var roadConcTex = configureColorTex(THREE, new THREE.CanvasTexture(roadConcC), true, maxAniso);
    var roadConcNorm = buildSobelNormalTexture(THREE, roadConcC, 1.9, 512, 1, 1, maxAniso);
    onHdReady('concrete', function (img) {
      drawRoadConcrete(img);
      roadConcTex.needsUpdate = true;
      updateSobelNormalTexture(roadConcNorm, roadConcC, 1.9);
    });

    // 3. Checkered Start / Finish Line Strip (512x256 backing)
    var startRoadC = makeScaledCanvas(1024, 512, 0.5);
    function drawStartRoad(img) {
      var ctx = startRoadC.getContext('2d'), w = 1024, h = 512;
      if (img) {
        tileImage2D(ctx, img, w, h, 2, 1);
      } else {
        ctx.fillStyle = '#8b8378'; ctx.fillRect(0, 0, w, h);
      }
      var cols = 16, cw = w / cols;
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(252,250,245,0.94)' : 'rgba(22,27,38,0.92)';
          ctx.fillRect(c * cw, h * 0.30 + r * 64, cw, 64);
        }
      }
      ctx.fillStyle = '#f8ca36';
      ctx.fillRect(0, h * 0.30 - 16, w, 16);
      ctx.fillRect(0, h * 0.30 + 192, w, 16);
      drawPawPrint2D(ctx, w * 0.25, h * 0.14, 34, 'rgba(255,216,68,0.86)');
      drawPawPrint2D(ctx, w * 0.75, h * 0.14, 34, 'rgba(255,216,68,0.86)');
    }
    drawStartRoad(null);
    var startRoadTex = configureColorTex(THREE, new THREE.CanvasTexture(startRoadC), true, maxAniso);
    var startRoadNorm = buildSobelNormalTexture(THREE, startRoadC, 1.6, 256, 1, 1, maxAniso);
    onHdReady('asphalt', function (img) {
      drawStartRoad(img);
      startRoadTex.needsUpdate = true;
      updateSobelNormalTexture(startRoadNorm, startRoadC, 1.6);
    });

    // 4. Cobblestone Sidewalk (384x384 backing)
    var cobbleC = makeScaledCanvas(768, 768, 0.5);
    function drawCobble(img) {
      var ctx = cobbleC.getContext('2d'), w = 768, h = 768;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#aea494'; ctx.fillRect(0, 0, w, h);
      }
      // Subtle sunlit stone curb border along both edges
      ctx.fillStyle = 'rgba(232, 224, 208, 0.72)';
      ctx.fillRect(0, 0, 26, h);
      ctx.fillRect(w - 26, 0, 26, h);
    }
    drawCobble(null);
    var cobbleTex = configureColorTex(THREE, new THREE.CanvasTexture(cobbleC), true, maxAniso);
    var cobbleNorm = buildSobelNormalTexture(THREE, cobbleC, 2.6, 384, 1, 1, maxAniso);
    onHdReady('cobble', function (img) {
      drawCobble(img);
      cobbleTex.needsUpdate = true;
      updateSobelNormalTexture(cobbleNorm, cobbleC, 2.6);
    });

    // 5. Yellow Corrugated Construction Hoarding (384x256 backing)
    var hoardC = makeScaledCanvas(768, 512, 0.5);
    function drawHoarding(img) {
      var ctx = hoardC.getContext('2d'), w = 768, h = 512;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
        ctx.globalCompositeOperation = 'multiply';
        var yg = ctx.createLinearGradient(0, 0, 0, h);
        yg.addColorStop(0, '#f8cc36');
        yg.addColorStop(0.55, '#ebb724');
        yg.addColorStop(1, '#c89216');
        ctx.fillStyle = yg;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(255, 220, 72, 0.26)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#ebb724'; ctx.fillRect(0, 0, w, h);
        for (var x = 0; x < w; x += 24) {
          ctx.fillStyle = 'rgba(255,248,195,0.34)'; ctx.fillRect(x, 0, 8, h);
          ctx.fillStyle = 'rgba(116,76,12,0.30)'; ctx.fillRect(x + 12, 0, 8, h);
        }
      }
      // Top steel coping rail
      ctx.fillStyle = '#59616c'; ctx.fillRect(0, 0, w, 22);
      ctx.fillStyle = '#383e46'; ctx.fillRect(0, 22, w, 6);

      // Crisp Black Cat-Paw Warning Triangles (concept_03!)
      ctx.lineWidth = 8; ctx.lineJoin = 'round';
      for (var ti = 0; ti < 2; ti++) {
        var tx = ti === 0 ? 192 : 576;
        poly2D(ctx, [[tx, 54], [tx + 68, 188], [tx - 68, 188]], null, 'rgba(22,25,32,0.88)');
        drawPawPrint2D(ctx, tx, 142, 28, 'rgba(22,25,32,0.88)');
      }

      // Blue Steel Rectangular Guardrail Frame Band + subtle wire mesh inside frame (concept_03!)
      ctx.strokeStyle = '#245d9c'; ctx.lineWidth = 14;
      ctx.strokeRect(18, 218, 348, 152);
      ctx.strokeRect(402, 218, 348, 152);
      ctx.strokeStyle = '#60a6ee'; ctx.lineWidth = 4;
      ctx.strokeRect(15, 215, 354, 158);
      ctx.strokeRect(399, 215, 354, 158);
      ctx.strokeStyle = 'rgba(32,54,78,0.30)'; ctx.lineWidth = 2;
      for (var gx = 28; gx < w - 24; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, 226); ctx.lineTo(gx + 26, 362);
        ctx.moveTo(gx + 26, 226); ctx.lineTo(gx, 362);
        ctx.stroke();
      }

      // Diagonal Black-Yellow Hazard Curb Stripes + Bottom Red-White Strip
      var chevTop = h - 108, chevBot = h - 24;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, chevTop, w, chevBot - chevTop); ctx.clip();
      ctx.fillStyle = '#f4c024'; ctx.fillRect(0, chevTop, w, chevBot - chevTop);
      for (var sx = -128; sx < w + 128; sx += 64) {
        poly2D(ctx, [[sx, chevBot], [sx + 32, chevBot], [sx + 72, chevTop], [sx + 40, chevTop]], '#1a1e26');
      }
      ctx.restore();
      ctx.fillStyle = '#2a2e36'; ctx.fillRect(0, chevTop - 4, w, 6);
      for (var rc = 0; rc < w; rc += 64) {
        ctx.fillStyle = (rc / 64) % 2 === 0 ? '#d82e28' : '#f6f5ef';
        ctx.fillRect(rc, chevBot, 64, 24);
      }
    }
    drawHoarding(null);
    var hoardTex = configureColorTex(THREE, new THREE.CanvasTexture(hoardC), true, maxAniso);
    var hoardNorm = buildSobelNormalTexture(THREE, hoardC, 2.4, 384, 1, 1, maxAniso);
    onHdReady('corrugated', function (img) {
      drawHoarding(img);
      hoardTex.needsUpdate = true;
      updateSobelNormalTexture(hoardNorm, hoardC, 2.4);
    });

    // 6. Alpha-Cutout Diamond Chainlink Wire Mesh (256x256 — exact concept_03!)
    var wireC = makeCanvas(256, 256);
    (function () {
      var ctx = wireC.getContext('2d'), w = 256, h = 256;
      ctx.clearRect(0, 0, w, h);
      for (var pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? 'rgba(42,52,66,0.90)' : 'rgba(232,240,248,0.98)';
        ctx.lineWidth = pass === 0 ? 5.2 : 2.8;
        for (var i = -h; i < w + h; i += 32) {
          ctx.beginPath();
          ctx.moveTo(i, 16); ctx.lineTo(i + h, h + 16);
          ctx.moveTo(i, h); ctx.lineTo(i + h, 0);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#b4c2d0'; ctx.fillRect(0, 12, w, 12);
      ctx.fillStyle = '#f0f6fc'; ctx.fillRect(0, 12, w, 4);
      ctx.fillStyle = '#626f80'; ctx.fillRect(0, 22, w, 3);
      ctx.fillStyle = '#aebbc8'; ctx.fillRect(0, h * 0.52, w, 6);
      ctx.fillStyle = '#8692a2'; ctx.fillRect(0, h - 10, w, 10);
      ctx.fillStyle = '#9aa8b8'; ctx.fillRect(w - 14, 0, 14, h);
      ctx.fillStyle = '#e6eff8'; ctx.fillRect(w - 12, 0, 4, h);
      ctx.fillStyle = '#566272'; ctx.fillRect(w - 3, 0, 3, h);
    })();
    var wireTex = configureColorTex(THREE, new THREE.CanvasTexture(wireC), true, maxAniso);

    // 7. Three Distinct Corrugated Cat-Paw Shipping Containers (Teal, Brick-Red, Tangerine-Orange) + Shared Sobel Normal!
    var containerNormC = makeCanvas(512, 256);
    function drawContainerNormBase(img) {
      var ctx = containerNormC.getContext('2d');
      if (img) {
        ctx.drawImage(img, 0, 0, 512, 256);
      } else {
        ctx.fillStyle = '#b0b0b0'; ctx.fillRect(0, 0, 512, 256);
        for (var x = 14; x < 498; x += 20) {
          ctx.fillStyle = '#e8e8e8'; ctx.fillRect(x, 14, 7, 228);
          ctx.fillStyle = '#686868'; ctx.fillRect(x + 8, 14, 7, 228);
        }
      }
      ctx.strokeStyle = '#484848'; ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 498, 242);
    }
    drawContainerNormBase(null);
    var containerNorm = buildSobelNormalTexture(THREE, containerNormC, 2.8, 256, 1, 1, maxAniso);

    var containerSpecs = [
      { key: 'teal',   hex: '#1c6d6b', shade: 'rgba(10,42,44,0.48)',  hi: 'rgba(130,224,220,0.22)', code: 'CAT-01' },
      { key: 'red',    hex: '#9b281e', shade: 'rgba(58,12,8,0.50)',   hi: 'rgba(245,140,120,0.22)', code: 'CAT-02' },
      { key: 'orange', hex: '#cb5f18', shade: 'rgba(84,32,6,0.48)',   hi: 'rgba(255,204,116,0.24)', code: 'CAT-03' },
    ];
    var containerCanvases = [];
    var containerTexList = [];
    function drawContainerFace(idx, img) {
      var sp = containerSpecs[idx];
      var c = containerCanvases[idx];
      var ctx = c.getContext('2d'), w = 768, h = 384;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = sp.hex;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = sp.hex;
        ctx.globalAlpha = 0.24;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1.0;
      } else {
        ctx.fillStyle = sp.hex; ctx.fillRect(0, 0, w, h);
        for (var x = 20; x < w - 20; x += 28) {
          ctx.fillStyle = sp.hi; ctx.fillRect(x, 20, 10, h - 40);
          ctx.fillStyle = sp.shade; ctx.fillRect(x + 12, 20, 10, h - 40);
        }
      }
      // Heavy steel perimeter rails & corner castings
      ctx.fillStyle = sp.shade;
      ctx.fillRect(0, 0, w, 24); ctx.fillRect(0, h - 24, w, 24);
      ctx.fillRect(0, 0, 22, h); ctx.fillRect(w - 22, 0, 22, h);
      ctx.fillStyle = sp.hi;
      ctx.fillRect(22, 6, w - 44, 5); ctx.fillRect(22, h - 22, w - 44, 4);
      ctx.fillStyle = 'rgba(18,22,28,0.48)';
      ctx.fillRect(4, 4, 26, 26); ctx.fillRect(w - 30, 4, 26, 26);
      ctx.fillRect(4, h - 30, 26, 26); ctx.fillRect(w - 30, h - 30, 26, 26);

      // Bold Crisp White Cat-Paw Shipping Emblem (aspect-compensated for 3:1 container wall -> 100% round!)
      ctx.save();
      ctx.translate(222, 192);
      ctx.scale(0.66, 1.0);
      ctx.lineWidth = 14;
      ell2D(ctx, 0, 0, 112, 112, null, 'rgba(248,250,252,0.90)');
      drawPawPrint2D(ctx, 0, 0, 88, 'rgba(248,250,252,0.92)');
      ctx.restore();

      // Industrial stencil markings
      ctx.fillStyle = 'rgba(250,252,255,0.82)';
      ctx.font = 'bold 42px monospace';
      ctx.fillText(sp.code, 486, 102);
      ctx.fillRect(486, 120, 176, 8);
      ctx.fillRect(486, 142, 118, 6);
    }
    for (var ci = 0; ci < 3; ci++) {
      var cc = makeScaledCanvas(768, 384, 0.5);
      containerCanvases.push(cc);
      drawContainerFace(ci, null);
      containerTexList.push(configureColorTex(THREE, new THREE.CanvasTexture(cc), false, maxAniso));
    }
    onHdReady('corrugated', function (img) {
      drawContainerNormBase(img);
      updateSobelNormalTexture(containerNorm, containerNormC, 2.8);
      for (var k = 0; k < 3; k++) {
        drawContainerFace(k, img);
        containerTexList[k].needsUpdate = true;
      }
    });

    // 8. 3-Pipe Concrete Factory Wall + Oxidized Verdigris-Green Copper Coping (384x384 backing)
    var pipeWallC = makeScaledCanvas(768, 768, 0.5);
    function drawPipeWall(img) {
      var ctx = pipeWallC.getContext('2d'), w = 768, h = 768;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
        ctx.fillStyle = 'rgba(210, 202, 190, 0.14)';
        ctx.fillRect(0, 168, w, h - 168);
      } else {
        var g = ctx.createLinearGradient(0, 168, 0, h);
        g.addColorStop(0, '#c6bfb2'); g.addColorStop(0.55, '#b2aba0'); g.addColorStop(1, '#7d766b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
      // Subtle weathered concrete seams & drip streaks
      for (var st = 0; st < 28; st++) {
        ctx.fillStyle = 'rgba(62,58,48,0.09)';
        ctx.fillRect((st * 67 + 18) % w, 168, 8 + (st % 5) * 3, 95 + (st % 4) * 52);
      }
      ctx.fillStyle = 'rgba(46,42,36,0.26)';
      for (var px = 0; px < w; px += 192) ctx.fillRect(px, 168, 4, h - 168);
      ctx.fillRect(0, 440, w, 4);
      ctx.fillRect(0, 696, w, 8);
      // Top sandstone parapet cap + Oxidized Verdigris-Green Copper Coping Band!
      ctx.fillStyle = '#ddd6ca'; ctx.fillRect(0, 0, w, 28);
      ctx.fillStyle = '#9c9589'; ctx.fillRect(0, 28, w, 8);
      var cg = ctx.createLinearGradient(0, 36, 0, 160);
      cg.addColorStop(0, '#88bca4'); cg.addColorStop(0.55, '#689e88'); cg.addColorStop(1, '#497866');
      ctx.fillStyle = cg; ctx.fillRect(0, 36, w, 124);
      ctx.fillStyle = 'rgba(30,54,44,0.36)';
      for (var cx = 0; cx < w; cx += 96) ctx.fillRect(cx, 36, 4, 124);
      // Patina mottling on copper
      for (var m = 0; m < 40; m++) {
        ctx.fillStyle = m % 2 === 0 ? 'rgba(154,212,188,0.16)' : 'rgba(42,74,60,0.16)';
        ctx.fillRect((m * 43) % w, 40 + (m * 29) % 108, 22, 14);
      }
      ctx.fillStyle = '#d6d0c4'; ctx.fillRect(0, 156, w, 14);
      ctx.fillStyle = 'rgba(34,30,26,0.32)'; ctx.fillRect(0, 170, w, 16);
    }
    drawPipeWall(null);
    var pipeWallTex = configureColorTex(THREE, new THREE.CanvasTexture(pipeWallC), true, maxAniso);
    var pipeWallNorm = buildSobelNormalTexture(THREE, pipeWallC, 2.2, 384, 1, 1, maxAniso);
    onHdReady('concrete', function (img) {
      drawPipeWall(img);
      pipeWallTex.needsUpdate = true;
      updateSobelNormalTexture(pipeWallNorm, pipeWallC, 2.2);
    });

    // 9. Concrete Yard Graffiti Wall (384x384 backing)
    var yardWallC = makeScaledCanvas(768, 768, 0.5);
    function drawYardWall(img) {
      var ctx = yardWallC.getContext('2d'), w = 768, h = 768;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#ada69c'; ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = 'rgba(40,36,32,0.22)';
      ctx.fillRect(0, 56, w, 7);
      ctx.fillRect(0, h * 0.56, w, 5);
      // Bold red spray-painted cat-head street graffiti
      ctx.strokeStyle = 'rgba(206, 46, 36, 0.62)';
      ctx.lineWidth = 14;
      ell2D(ctx, 384, 412, 108, 108, null, 'rgba(206, 46, 36, 0.62)');
      ctx.beginPath();
      ctx.moveTo(292, 344); ctx.lineTo(278, 250); ctx.lineTo(350, 308);
      ctx.moveTo(476, 344); ctx.lineTo(490, 250); ctx.lineTo(418, 308);
      ctx.stroke();
      drawPawPrint2D(ctx, 384, 422, 62, 'rgba(206, 46, 36, 0.50)');
    }
    drawYardWall(null);
    var yardWallTex = configureColorTex(THREE, new THREE.CanvasTexture(yardWallC), true, maxAniso);
    var yardWallNorm = buildSobelNormalTexture(THREE, yardWallC, 2.0, 384, 1, 1, maxAniso);
    onHdReady('concrete', function (img) {
      drawYardWall(img);
      yardWallTex.needsUpdate = true;
      updateSobelNormalTexture(yardWallNorm, yardWallC, 2.0);
    });

    // 10. Composited Arch Banner (512x128 backing)
    var bannerArchC = makeScaledCanvas(1024, 256, 0.5);
    function drawBannerArch(img) {
      var ctx = bannerArchC.getContext('2d'), w = 1024, h = 256;
      ctx.fillStyle = '#7e9cb8'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#243446'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.save();
      ctx.beginPath(); ctx.rect(16, 14, w - 32, h - 28); ctx.clip();
      var bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 24, w * 0.5, h * 0.52, 540);
      bg.addColorStop(0, '#fff7b8'); bg.addColorStop(0.55, '#ffd440'); bg.addColorStop(1, '#ed8f16');
      ctx.fillStyle = bg; ctx.fillRect(16, 14, w - 32, h - 28);
      drawSunburst2D(ctx, w * 0.5, h * 0.54, 580, 26, 'rgba(255,246,184,0.62)', 'rgba(255,156,22,0.26)');
      // Dynamic racing swooshes across outer wings
      poly2D(ctx, [[16, 198], [w - 16, 86], [w - 16, 128], [16, 234]], 'rgba(255,96,32,0.24)');
      poly2D(ctx, [[16, 76], [w - 16, 22], [w - 16, 48], [16, 108]], 'rgba(42,164,246,0.22)');
      drawPawPrint2D(ctx, 132, 128, 38, 'rgba(255,250,214,0.44)');
      drawPawPrint2D(ctx, 892, 128, 38, 'rgba(255,250,214,0.44)');
      if (img) {
        // Draw crisp Nano Banana Cat-Racer banner at pleasing aspect inside sunburst frame with smooth wing blend
        var drawW = 468, drawH = 228;
        var dx = (w - drawW) * 0.5, dy = (h - drawH) * 0.5;
        ctx.drawImage(img, 24, 18, img.width - 48, img.height - 36, dx, dy, drawW, drawH);
        // Feather left/right seams seamlessly into sunburst
        var fadeL = ctx.createLinearGradient(dx, 0, dx + 46, 0);
        fadeL.addColorStop(0, 'rgba(255,212,64,0.92)'); fadeL.addColorStop(1, 'rgba(255,212,64,0)');
        ctx.fillStyle = fadeL; ctx.fillRect(dx, dy, 46, drawH);
        var fadeR = ctx.createLinearGradient(dx + drawW - 46, 0, dx + drawW, 0);
        fadeR.addColorStop(0, 'rgba(255,212,64,0)'); fadeR.addColorStop(1, 'rgba(255,212,64,0.92)');
        ctx.fillStyle = fadeR; ctx.fillRect(dx + drawW - 46, dy, 46, drawH);
      }
      // Crisp twinkling corner stars
      var stars = [[74, 60, 14], [244, 54, 11], [780, 54, 11], [950, 62, 14], [954, 192, 12], [70, 192, 12]];
      for (var st = 0; st < stars.length; st++) {
        var sx = stars[st][0], sy = stars[st][1], sr = stars[st][2], d = sr * 0.28;
        poly2D(ctx, [[sx, sy - sr], [sx + d, sy - d], [sx + sr, sy], [sx + d, sy + d], [sx, sy + sr], [sx - d, sy + d], [sx - sr, sy], [sx - d, sy - d]], '#fffef4');
      }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.strokeRect(18, 16, w - 36, h - 32);
      ctx.restore();
    }
    drawBannerArch(null);
    var bannerArchTex = configureColorTex(THREE, new THREE.CanvasTexture(bannerArchC), false, maxAniso);
    onHdReady('bannerArch', function (img) {
      drawBannerArch(img);
      bannerArchTex.needsUpdate = true;
    });

    // 11. Composited Factory Overpass Banner (512x160 backing)
    var bannerFactoryC = makeScaledCanvas(1024, 320, 0.5);
    function drawBannerFactory(img) {
      var ctx = bannerFactoryC.getContext('2d'), w = 1024, h = 320;
      var bg = ctx.createRadialGradient(w * 0.5, h * 0.54, 24, w * 0.5, h * 0.54, 480);
      bg.addColorStop(0, '#fff2a0'); bg.addColorStop(0.55, '#ffc636'); bg.addColorStop(1, '#e68c16');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      drawSunburst2D(ctx, w * 0.5, h * 0.54, 540, 22, 'rgba(255,244,178,0.52)', 'rgba(232,130,18,0.22)');

      if (img) {
        // Crop interior sunburst + Safety Hardhat Cat + twin orange cones cleanly (excluding original thin borders)
        var sx0 = img.width * 0.115, sw = img.width * 0.77;
        var drawW = 636, drawH = h - 22;
        var dx = (w - drawW) * 0.5;
        ctx.drawImage(img, sx0, 0, sw, img.height, dx, 11, drawW, drawH);
        var fL = ctx.createLinearGradient(dx, 0, dx + 38, 0);
        fL.addColorStop(0, 'rgba(252,196,52,0.88)'); fL.addColorStop(1, 'rgba(252,196,52,0)');
        ctx.fillStyle = fL; ctx.fillRect(dx, 11, 38, drawH);
        var fR = ctx.createLinearGradient(dx + drawW - 38, 0, dx + drawW, 0);
        fR.addColorStop(0, 'rgba(252,196,52,0)'); fR.addColorStop(1, 'rgba(252,196,52,0.88)');
        ctx.fillStyle = fR; ctx.fillRect(dx + drawW - 38, 11, 38, drawH);
      }

      // Bold continuous diagonal black-orange safety hazard flanks (matching concept_03!)
      function drawHazardBand(x0, bw) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, 0, bw, h); ctx.clip();
        ctx.fillStyle = '#f59c1a'; ctx.fillRect(x0, 0, bw, h);
        for (var y = -160; y < h + 160; y += 54) {
          poly2D(ctx, [[x0, y], [x0 + bw, y + 48], [x0 + bw, y + 76], [x0, y + 28]], '#1e222b');
        }
        ctx.restore();
        ctx.fillStyle = '#222630';
        ctx.fillRect(x0 === 0 ? bw : x0 - 8, 0, 8, h);
      }
      drawHazardBand(0, 128);
      drawHazardBand(w - 128, 128);
      ctx.fillStyle = '#222630';
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, h - 12, w, 12);
    }
    drawBannerFactory(null);
    var bannerFactoryTex = configureColorTex(THREE, new THREE.CanvasTexture(bannerFactoryC), false, maxAniso);
    onHdReady('bannerFactory', function (img) {
      drawBannerFactory(img);
      bannerFactoryTex.needsUpdate = true;
    });

    // 12. Boutique Shop Facades: 384x384 backing + 256x256 Emissive (4x lower RAM!)
    var shopCafeC = makeScaledCanvas(768, 768, 0.5);
    var shopCafeEmissC = makeScaledCanvas(512, 512, 0.5);
    function drawShopCafe(img) {
      var ctx = shopCafeC.getContext('2d');
      if (img) ctx.drawImage(img, 0, 0, 768, 768);
      else { ctx.fillStyle = '#e5cf9c'; ctx.fillRect(0, 0, 768, 768); }
      var ectx = shopCafeEmissC.getContext('2d');
      ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, 512, 512);
      if (img) {
        // Warm glowing pastry café display windows (lower half storefront panes!)
        ectx.save();
        ectx.beginPath();
        ectx.rect(52, 298, 294, 148);
        ectx.rect(374, 314, 86, 86);
        ectx.clip();
        ectx.drawImage(img, 0, 0, 512, 512);
        ectx.globalCompositeOperation = 'multiply';
        ectx.fillStyle = '#ffbe58';
        ectx.fillRect(0, 0, 512, 512);
        ectx.restore();
      }
    }
    drawShopCafe(null);
    var shopCafeTex = configureColorTex(THREE, new THREE.CanvasTexture(shopCafeC), false, maxAniso);
    var shopCafeNorm = buildSobelNormalTexture(THREE, shopCafeC, 2.0, 384, 1, 1, maxAniso);
    var shopCafeEmiss = configureColorTex(THREE, new THREE.CanvasTexture(shopCafeEmissC), false, 2);
    onHdReady('shopCafe', function (img) {
      drawShopCafe(img);
      shopCafeTex.needsUpdate = true;
      shopCafeEmiss.needsUpdate = true;
      updateSobelNormalTexture(shopCafeNorm, shopCafeC, 2.0);
    });

    var shopBakeryC = makeScaledCanvas(768, 768, 0.5);
    var shopBakeryEmissC = makeScaledCanvas(512, 512, 0.5);
    function drawShopBakery(img) {
      var ctx = shopBakeryC.getContext('2d');
      if (img) ctx.drawImage(img, 0, 0, 768, 768);
      else { ctx.fillStyle = '#df9e82'; ctx.fillRect(0, 0, 768, 768); }
      var ectx = shopBakeryEmissC.getContext('2d');
      ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, 512, 512);
      if (img) {
        ectx.save();
        ectx.beginPath();
        ectx.rect(36, 294, 152, 132);
        ectx.rect(324, 294, 152, 132);
        ectx.rect(220, 316, 72, 74);
        ectx.clip();
        ectx.drawImage(img, 0, 0, 512, 512);
        ectx.globalCompositeOperation = 'multiply';
        ectx.fillStyle = '#ffc260';
        ectx.fillRect(0, 0, 512, 512);
        ectx.restore();
      }
    }
    drawShopBakery(null);
    var shopBakeryTex = configureColorTex(THREE, new THREE.CanvasTexture(shopBakeryC), false, maxAniso);
    var shopBakeryNorm = buildSobelNormalTexture(THREE, shopBakeryC, 2.0, 384, 1, 1, maxAniso);
    var shopBakeryEmiss = configureColorTex(THREE, new THREE.CanvasTexture(shopBakeryEmissC), false, 2);
    onHdReady('shopBakery', function (img) {
      drawShopBakery(img);
      shopBakeryTex.needsUpdate = true;
      shopBakeryEmiss.needsUpdate = true;
      updateSobelNormalTexture(shopBakeryNorm, shopBakeryC, 2.0);
    });

    // 13. Mediterranean Terracotta Roof Tiles (256x256 backing)
    var roofC = makeScaledCanvas(512, 512, 0.5);
    function drawRoofTiles(img) {
      var ctx = roofC.getContext('2d');
      if (img) ctx.drawImage(img, 0, 0, 512, 512);
      else { ctx.fillStyle = '#c45c3c'; ctx.fillRect(0, 0, 512, 512); }
    }
    drawRoofTiles(null);
    var roofTex = configureColorTex(THREE, new THREE.CanvasTexture(roofC), true, maxAniso, 2.2, 1.4);
    var roofNorm = buildSobelNormalTexture(THREE, roofC, 2.6, 256, 2.2, 1.4, maxAniso);
    onHdReady('roofTiles', function (img) {
      drawRoofTiles(img);
      roofTex.needsUpdate = true;
      updateSobelNormalTexture(roofNorm, roofC, 2.6);
    });

    // 14. Striped Scalloped Café Awning Textures (3 European boutique palettes: Terracotta, Emerald-Teal, Coral-Red!)
    function makeAwningPair(colA, colB) {
      var stripeC = makeCanvas(256, 256);
      var ctx = stripeC.getContext('2d');
      var stripes = 8, sw = 256 / stripes;
      for (var i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colA : colB;
        ctx.fillRect(i * sw, 0, sw + 0.5, 256);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(i * sw, 0, 2, 256);
      }
      var shade = ctx.createLinearGradient(0, 0, 0, 256);
      shade.addColorStop(0, 'rgba(30,22,16,0.18)');
      shade.addColorStop(0.25, 'rgba(255,255,255,0.05)');
      shade.addColorStop(1, 'rgba(20,14,10,0.14)');
      ctx.fillStyle = shade; ctx.fillRect(0, 0, 256, 256);

      var valC = makeCanvas(256, 128);
      var vctx = valC.getContext('2d');
      vctx.clearRect(0, 0, 256, 128);
      for (var j = 0; j < stripes; j++) {
        var x0 = j * sw;
        vctx.fillStyle = j % 2 === 0 ? colA : colB;
        vctx.beginPath();
        vctx.moveTo(x0, 0);
        vctx.lineTo(x0 + sw, 0);
        vctx.lineTo(x0 + sw, 78);
        vctx.arc(x0 + sw * 0.5, 78, sw * 0.5, 0, Math.PI, false);
        vctx.closePath();
        vctx.fill();
        vctx.strokeStyle = 'rgba(255,250,240,0.45)';
        vctx.lineWidth = 2;
        vctx.beginPath();
        vctx.arc(x0 + sw * 0.5, 78, sw * 0.44, 0.15, Math.PI - 0.15, false);
        vctx.stroke();
      }
      return {
        top: configureColorTex(THREE, new THREE.CanvasTexture(stripeC), true, maxAniso, 2.0, 1.0),
        valance: configureColorTex(THREE, new THREE.CanvasTexture(valC), true, maxAniso, 2.0, 1.0),
      };
    }
    var awnings = [
      makeAwningPair('#d96844', '#fbf3e4'),
      makeAwningPair('#2e8c7a', '#f8f3e6'),
      makeAwningPair('#cf423c', '#faf2e6'),
    ];

    // 15. Boutique Glowing Cat-Ear Neon Street Signs (4 crisp individual 256x256 alpha-cutout signs: CAT CAFE / PAWS / MIUMIU / TORI — concept_05!)
    function makeBoutiqueSignTex(idx) {
      var c = makeCanvas(256, 256);
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (idx === 0) {
        ctx.lineWidth = 7;
        poly2D(ctx, [[42, 74], [54, 16], [100, 62]], '#eb9228', '#4a2810');
        poly2D(ctx, [[214, 74], [202, 16], [156, 62]], '#eb9228', '#4a2810');
        poly2D(ctx, [[52, 66], [60, 30], [88, 60]], '#ffd47e');
        poly2D(ctx, [[204, 66], [196, 30], [168, 60]], '#ffd47e');
        var g0 = ctx.createLinearGradient(0, 56, 0, 214);
        g0.addColorStop(0, '#ffae3c'); g0.addColorStop(1, '#d86d16');
        ctx.fillStyle = g0; ctx.strokeStyle = '#4a2810';
        roundRect2D(ctx, 14, 56, 228, 156, 44); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fff6de'; ctx.lineWidth = 5;
        roundRect2D(ctx, 24, 66, 208, 136, 36); ctx.stroke();
        ctx.fillStyle = '#fffbf2'; ctx.font = '900 44px "Arial Black", "Segoe UI", sans-serif';
        ctx.fillText('CAT CAFE', 128, 128);
        drawPawPrint2D(ctx, 128, 174, 16, '#fff2c4');
      } else if (idx === 1) {
        var g1 = ctx.createLinearGradient(0, 48, 0, 212);
        g1.addColorStop(0, '#7ed66c'); g1.addColorStop(1, '#399948');
        ctx.fillStyle = g1; ctx.strokeStyle = '#1e4824'; ctx.lineWidth = 7;
        roundRect2D(ctx, 14, 52, 228, 156, 34); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ecffdc'; ctx.lineWidth = 5;
        roundRect2D(ctx, 24, 62, 208, 136, 26); ctx.stroke();
        drawPawPrint2D(ctx, 48, 130, 18, '#fff8aa');
        drawPawPrint2D(ctx, 208, 130, 18, '#fff8aa');
        ctx.fillStyle = '#ffffff'; ctx.font = '900 50px "Arial Black", "Segoe UI", sans-serif';
        ctx.fillText('PAWS', 128, 132);
      } else if (idx === 2) {
        ctx.fillStyle = '#faf0dc'; ctx.strokeStyle = '#7c4832'; ctx.lineWidth = 7;
        roundRect2D(ctx, 14, 34, 228, 114, 24); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b4482e'; ctx.font = '900 44px "Arial Black", "Segoe UI", sans-serif';
        ctx.fillText('MIUMIU', 128, 92);
        ctx.fillStyle = '#2284cc'; ctx.strokeStyle = '#163450'; ctx.lineWidth = 6;
        roundRect2D(ctx, 54, 154, 148, 74, 22); ctx.fill(); ctx.stroke();
        ell2D(ctx, 102, 191, 12, 12, '#62f0ff');
        ell2D(ctx, 154, 191, 12, 12, '#62f0ff');
        ell2D(ctx, 102, 189, 5, 5, '#ffffff');
        ell2D(ctx, 154, 189, 5, 5, '#ffffff');
      } else {
        var g3 = ctx.createLinearGradient(0, 48, 0, 212);
        g3.addColorStop(0, '#ef8660'); g3.addColorStop(1, '#c44e32');
        ctx.fillStyle = g3; ctx.strokeStyle = '#582016'; ctx.lineWidth = 7;
        roundRect2D(ctx, 16, 48, 224, 160, 28); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fff4e2'; ctx.lineWidth = 5;
        roundRect2D(ctx, 26, 58, 204, 140, 20); ctx.stroke();
        ctx.fillStyle = '#fffaf2'; ctx.font = '900 58px "Arial Black", "Segoe UI", sans-serif';
        ctx.fillText('TORI', 128, 122);
        ctx.fillStyle = '#ffdc9c'; ctx.fillRect(62, 168, 132, 8);
      }
      return configureColorTex(THREE, new THREE.CanvasTexture(c), false, maxAniso);
    }
    var signTexList = [makeBoutiqueSignTex(0), makeBoutiqueSignTex(1), makeBoutiqueSignTex(2), makeBoutiqueSignTex(3)];

    // 16. Carved Wooden Hanging Cat-Head Medallion Sign (256x256 alpha-cutout — exact concept_01!)
    var catHangC = makeCanvas(256, 256);
    (function () {
      var ctx = catHangC.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = '#9a6842'; ctx.strokeStyle = '#4c2e18'; ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(46, 114);
      ctx.quadraticCurveTo(38, 42, 62, 28);
      ctx.quadraticCurveTo(84, 24, 104, 68);
      ctx.quadraticCurveTo(128, 60, 152, 68);
      ctx.quadraticCurveTo(172, 24, 194, 28);
      ctx.quadraticCurveTo(218, 42, 210, 114);
      ctx.quadraticCurveTo(222, 180, 182, 216);
      ctx.quadraticCurveTo(128, 244, 74, 216);
      ctx.quadraticCurveTo(34, 180, 46, 114);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Carved cute face relief
      ell2D(ctx, 96, 134, 11, 13, '#4a2c16');
      ell2D(ctx, 160, 134, 11, 13, '#4a2c16');
      poly2D(ctx, [[120, 150], [136, 150], [128, 160]], '#5e381e');
      ctx.strokeStyle = '#4a2c16'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(118, 164, 11, 0.15, Math.PI - 0.15);
      ctx.arc(138, 164, 11, 0.15, Math.PI - 0.15);
      ctx.stroke();
    })();
    var catHangTex = configureColorTex(THREE, new THREE.CanvasTexture(catHangC), false, maxAniso);

    // 17. Sparkling Animated Turquoise Canal Water Diffuse + Normal Map!
    var waterDiffC = makeCanvas(256, 256);
    var waterH = makeCanvas(256, 256);
    (function () {
      var dctx = waterDiffC.getContext('2d'), did = dctx.createImageData(256, 256), dd = did.data;
      var ctx = waterH.getContext('2d'), w = 256, h = 256;
      var id = ctx.createImageData(w, h), d = id.data;
      for (var y = 0; y < h; y++) {
        var v = (y / h) * TAU;
        for (var x = 0; x < w; x++) {
          var u = (x / w) * TAU;
          var val =
            Math.sin(u * 2 + v * 1) * 0.28 +
            Math.cos(u * 3 - v * 2) * 0.22 +
            Math.sin(u * 5 + v * 4) * 0.18 +
            Math.cos(u * 7 - v * 6) * 0.14 +
            Math.sin(u * 11 + v * 9) * 0.10 +
            Math.cos(u * 1 - v * 8) * 0.08;
          var nrm = val * 0.5 + 0.5;
          var b = clamp(Math.round(nrm * 255), 0, 255);
          var idx = (y * w + x) * 4;
          d[idx] = b; d[idx + 1] = b; d[idx + 2] = b; d[idx + 3] = 255;
          // Rich Mediterranean turquoise-azure caustics with bright sun crests
          var crest = Math.pow(clamp((nrm - 0.52) / 0.48, 0, 1), 2.2);
          dd[idx]     = clamp(Math.round(14 + nrm * 36 + crest * 110), 0, 255);
          dd[idx + 1] = clamp(Math.round(118 + nrm * 58 + crest * 85), 0, 255);
          dd[idx + 2] = clamp(Math.round(158 + nrm * 54 + crest * 55), 0, 255);
          dd[idx + 3] = 255;
        }
      }
      ctx.putImageData(id, 0, 0);
      dctx.putImageData(did, 0, 0);
    })();
    var waterDiffTex = configureColorTex(THREE, new THREE.CanvasTexture(waterDiffC), true, maxAniso, 14, 5);
    var waterNormalTex = buildSobelNormalTexture(THREE, waterH, 2.2, 256, 16, 6, maxAniso);

    // 18. Procedural Diagonal Twill Carbon-Fiber Weave (128x128 + Sobel Normal for superkart carbon diffuser!)
    var carbonC = makeCanvas(128, 128);
    (function () {
      var ctx = carbonC.getContext('2d');
      ctx.fillStyle = '#1b1f28'; ctx.fillRect(0, 0, 128, 128);
      var cell = 8;
      for (var y = 0; y < 128; y += cell) {
        for (var x = 0; x < 128; x += cell) {
          var phase = ((x / cell) + (y / cell)) & 3;
          ctx.fillStyle = phase < 2 ? '#2e3444' : '#14171f';
          ctx.fillRect(x, y, cell, cell);
          ctx.fillStyle = phase === 0 ? 'rgba(180,196,225,0.22)' : 'rgba(0,0,0,0.24)';
          ctx.fillRect(x, y, cell, 2);
        }
      }
    })();
    var carbonTex = configureColorTex(THREE, new THREE.CanvasTexture(carbonC), true, maxAniso, 6, 6);
    var carbonNorm = buildSobelNormalTexture(THREE, carbonC, 2.2, 128, 6, 6, maxAniso);

    // 19. Crisp Volumetric Plasma Flame Sprite Texture (256x256 RGBA — sleek razor-sharp plasma beam with crackling edge wisps!)
    var plasmaC = makeCanvas(256, 256);
    (function () {
      var ctx = plasmaC.getContext('2d'), w = 256, h = 256;
      ctx.clearRect(0, 0, w, h);
      for (var y = 0; y < h; y++) {
        var t = y / (h - 1); // 0 = tip (v=1), 1 = nozzle base (v=0)
        var tail = 1.0 - t;  // 0 = nozzle base, 1 = tail tip
        var envLen = Math.sin(Math.min(1, tail * 7.5) * Math.PI * 0.5) * Math.pow(1.0 - tail, 0.88);
        var halfW = (0.11 + 0.26 * (1.0 - tail * 0.65)) * w;
        var wave = Math.sin(tail * 34.0) * 5.0 * tail + Math.cos(tail * 57.0) * 3.0 * tail;
        var cx = w * 0.5 + wave;
        var grad = ctx.createLinearGradient(cx - halfW, y, cx + halfW, y);
        var aOut = clamp(envLen * 0.88, 0, 1);
        var aMid = clamp(envLen * 1.0, 0, 1);
        grad.addColorStop(0.0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.28, 'rgba(255,255,255,' + (aOut * 0.42).toFixed(3) + ')');
        grad.addColorStop(0.5, 'rgba(255,255,255,' + aMid.toFixed(3) + ')');
        grad.addColorStop(0.72, 'rgba(255,255,255,' + (aOut * 0.42).toFixed(3) + ')');
        grad.addColorStop(1.0, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, w, 1.5);
      }
      // Crisp electric plasma tongues crackling outward along edges (concept_02 & concept_05!)
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineCap = 'round';
      for (var k = 0; k < 16; k++) {
        var sideS = k % 2 === 0 ? -1 : 1;
        var wy = 26 + (k * 13.5) % 202;
        var wt = 1.0 - wy / 255;
        var wx0 = 128 + sideS * (16 + (1.0 - wt) * 16);
        var wx1 = wx0 + sideS * (20 + (k % 3) * 10) * (1.0 - wt * 0.4);
        ctx.lineWidth = 2.6 * (1.0 - wt * 0.5);
        ctx.beginPath();
        ctx.moveTo(wx0, wy + 12);
        ctx.lineTo((wx0 + wx1) * 0.5 + sideS * 5, wy + 2);
        ctx.lineTo(wx1, wy - 10);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    })();
    var plasmaTex = new THREE.CanvasTexture(plasmaC);
    plasmaTex.wrapS = THREE.ClampToEdgeWrapping;
    plasmaTex.wrapT = THREE.ClampToEdgeWrapping;
    plasmaTex.needsUpdate = true;

    // 20. Soft Cloud Smoke Puff Texture (128x128)
    var smokeC = makeCanvas(128, 128);
    (function () {
      var ctx = smokeC.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);
      var puffs = [[64, 64, 52, 0.72], [46, 56, 36, 0.45], [82, 58, 34, 0.45], [64, 44, 34, 0.40]];
      for (var i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        var g = ctx.createRadialGradient(p[0], p[1], 4, p[0], p[1], p[2]);
        g.addColorStop(0, 'rgba(255,252,244,' + p[3] + ')');
        g.addColorStop(0.55, 'rgba(242,236,226,' + (p[3] * 0.48) + ')');
        g.addColorStop(1, 'rgba(242,236,226,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
      }
    })();
    var smokeTex = configureColorTex(THREE, new THREE.CanvasTexture(smokeC), false, 2);

    // 21. Grounded Elliptical Contact Shadow Texture (128x128)
    var shadowC = makeCanvas(128, 128);
    (function () {
      var ctx = shadowC.getContext('2d');
      var g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      g.addColorStop(0.0, 'rgba(10,14,26,0.84)');
      g.addColorStop(0.55, 'rgba(12,16,30,0.46)');
      g.addColorStop(1.0, 'rgba(12,16,30,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    })();
    var shadowTex = new THREE.CanvasTexture(shadowC);
    shadowTex.needsUpdate = true;

    // 22. Treaded Tire Skid Mark Texture (128x128)
    var skidC = makeCanvas(128, 128);
    (function () {
      var ctx = skidC.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);
      var g = ctx.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0.0, 'rgba(16,14,14,0)');
      g.addColorStop(0.14, 'rgba(18,16,16,0.72)');
      g.addColorStop(0.32, 'rgba(14,12,12,0.88)');
      g.addColorStop(0.45, 'rgba(20,18,18,0.28)');
      g.addColorStop(0.55, 'rgba(20,18,18,0.28)');
      g.addColorStop(0.68, 'rgba(14,12,12,0.88)');
      g.addColorStop(0.86, 'rgba(18,16,16,0.72)');
      g.addColorStop(1.0, 'rgba(16,14,14,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      // Tire tread chevron notches
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 4;
      for (var y = 0; y < 128; y += 16) {
        ctx.beginPath();
        ctx.moveTo(12, y); ctx.lineTo(58, y + 6);
        ctx.moveTo(116, y); ctx.lineTo(70, y + 6);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    })();
    var skidTex = new THREE.CanvasTexture(skidC);
    skidTex.wrapS = THREE.ClampToEdgeWrapping;
    skidTex.wrapT = THREE.RepeatWrapping;
    skidTex.needsUpdate = true;

    // 23. Distant Sunlit Pastel Port-Town Hillside Skyline Facade (256x256)
    var skylineC = makeCanvas(256, 256);
    (function () {
      var ctx = skylineC.getContext('2d');
      var g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#dbd2be'); g.addColorStop(0.55, '#cac8c4'); g.addColorStop(1, '#a6b4c6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(248,250,255,0.44)';
      for (var ry = 20; ry < 240; ry += 22) {
        for (var rx = 14; rx < 242; rx += 28) ctx.fillRect(rx, ry, 16, 12);
      }
      ctx.fillStyle = 'rgba(196,98,64,0.58)';
      ctx.fillRect(0, 0, 256, 14);
    })();
    var skylineTex = configureColorTex(THREE, new THREE.CanvasTexture(skylineC), true, maxAniso);

    // Kick off async decoding of all 10 offline Nano Banana data-URI JPEGs immediately!
    var hdKeys = Object.keys(hdLib);
    for (var hi = 0; hi < hdKeys.length; hi++) {
      (function (key, uri) {
        if (!uri || typeof uri !== 'string') return;
        var img = new Image();
        img.onload = function () {
          hdImgs[key] = img;
          if (key === 'sky' && onSkyLoaded) onSkyLoaded(img);
          var cbs = hdListeners[key];
          if (cbs) {
            for (var c = 0; c < cbs.length; c++) cbs[c](img);
            hdListeners[key] = null;
          }
        };
        img.src = uri;
      })(hdKeys[hi], hdLib[hdKeys[hi]]);
    }

    return {
      roadAlleyTex: roadAlleyTex, roadAlleyNorm: roadAlleyNorm,
      roadConcTex: roadConcTex, roadConcNorm: roadConcNorm,
      startRoadTex: startRoadTex, startRoadNorm: startRoadNorm,
      cobbleTex: cobbleTex, cobbleNorm: cobbleNorm,
      hoardTex: hoardTex, hoardNorm: hoardNorm,
      wireTex: wireTex,
      containerTexList: containerTexList, containerNorm: containerNorm,
      pipeWallTex: pipeWallTex, pipeWallNorm: pipeWallNorm,
      yardWallTex: yardWallTex, yardWallNorm: yardWallNorm,
      bannerArchTex: bannerArchTex, bannerFactoryTex: bannerFactoryTex,
      shopCafeTex: shopCafeTex, shopCafeNorm: shopCafeNorm, shopCafeEmiss: shopCafeEmiss,
      shopBakeryTex: shopBakeryTex, shopBakeryNorm: shopBakeryNorm, shopBakeryEmiss: shopBakeryEmiss,
      roofTex: roofTex, roofNorm: roofNorm,
      awnings: awnings,
      signTexList: signTexList,
      catHangTex: catHangTex,
      waterDiffTex: waterDiffTex,
      waterNormalTex: waterNormalTex,
      carbonTex: carbonTex, carbonNorm: carbonNorm,
      plasmaTex: plasmaTex, smokeTex: smokeTex, shadowTex: shadowTex, skidTex: skidTex,
      skylineTex: skylineTex,
    };
  }

  /* --------------------------------------------------- Sculta Quantized Mesh Loader */

  function b64ToBytes(b64) {
    var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function decodeScultaGeometry(THREE, src, addBoxUv) {
    var pB = b64ToBytes(src.p), nB = b64ToBytes(src.n), iB = b64ToBytes(src.i);
    var qPos = new Int16Array(pB.buffer, pB.byteOffset, pB.byteLength / 2);
    var qNorm = new Int8Array(nB.buffer, nB.byteOffset, nB.byteLength);
    var idx = new Uint16Array(iB.buffer, iB.byteOffset, iB.byteLength / 2);
    var vc = qPos.length / 3;
    var posF = new Float32Array(vc * 3);
    var normF = new Float32Array(vc * 3);
    var uvF = addBoxUv ? new Float32Array(vc * 2) : null;
    var min = src.min, ext = src.ext;

    for (var v = 0; v < vc; v++) {
      var vi = v * 3;
      var px = min[0] + ((qPos[vi]     / 32767.0) * 0.5 + 0.5) * ext[0];
      var py = min[1] + ((qPos[vi + 1] / 32767.0) * 0.5 + 0.5) * ext[1];
      var pz = min[2] + ((qPos[vi + 2] / 32767.0) * 0.5 + 0.5) * ext[2];
      posF[vi] = px; posF[vi + 1] = py; posF[vi + 2] = pz;

      var nx = qNorm[vi] / 127.0, ny = qNorm[vi + 1] / 127.0, nz = qNorm[vi + 2] / 127.0;
      var nl = Math.hypot(nx, ny, nz) || 1.0;
      nx /= nl; ny /= nl; nz /= nl;
      normF[vi] = nx; normF[vi + 1] = ny; normF[vi + 2] = nz;

      if (uvF) {
        var ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        if (ay >= ax && ay >= az) { uvF[v * 2] = px * 0.85; uvF[v * 2 + 1] = pz * 0.85; }
        else if (ax >= az)        { uvF[v * 2] = pz * 0.85; uvF[v * 2 + 1] = py * 0.85; }
        else                      { uvF[v * 2] = px * 0.85; uvF[v * 2 + 1] = py * 0.85; }
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posF, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normF, 3));
    if (uvF) geo.setAttribute('uv', new THREE.BufferAttribute(uvF, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    for (var pi = 0; pi < src.parts.length; pi++) {
      geo.addGroup(src.parts[pi].o, src.parts[pi].n, pi);
    }
    geo.computeBoundingSphere();
    return geo;
  }

  function makeScultaStaticMaterials(THREE, src) {
    var mats = [];
    for (var i = 0; i < src.parts.length; i++) {
      var pt = src.parts[i];
      var col = makeSrgbColor(THREE, pt.c);
      var met = clamp(pt.pbr[0], 0, 1);
      var rough = clamp(pt.pbr[1], 0.08, 0.96);
      var emis = Math.max(0, pt.pbr[2]);
      var m;
      if (pt.mat === 'sky_glass') {
        m = new THREE.MeshPhysicalMaterial({
          color: col,
          metalness: 0.25,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.45,
        });
      } else if (pt.mat === 'yellow_steel' || pt.mat === 'paint_orange' || pt.mat === 'pipe_green') {
        m = new THREE.MeshPhysicalMaterial({
          color: col,
          metalness: Math.max(0.32, met),
          roughness: Math.min(0.42, rough),
          clearcoat: 0.38,
          clearcoatRoughness: 0.22,
          envMapIntensity: 0.95,
        });
      } else if (emis > 0.2) {
        m = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col.clone(),
          emissiveIntensity: emis * 1.9,
          roughness: 0.14,
          metalness: 0.08,
        });
      } else {
        m = new THREE.MeshStandardMaterial({
          color: col,
          metalness: met,
          roughness: rough,
          envMapIntensity: 0.72,
        });
      }
      mats.push(m);
    }
    return mats;
  }

  /* --------------------------------------------------- Geometry Batch Builder */

  function createGeoBuilder() {
    return { pos: [], norm: [], uv: [], col: [] };
  }

  function pushTriBuilder(b, p0, p1, p2, n0, n1, n2, uv0, uv1, uv2, c0, c1, c2) {
    b.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    b.norm.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
    b.uv.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
    if (c0) {
      b.col.push(
        srgbToLin(c0[0]), srgbToLin(c0[1]), srgbToLin(c0[2]),
        srgbToLin(c1[0]), srgbToLin(c1[1]), srgbToLin(c1[2]),
        srgbToLin(c2[0]), srgbToLin(c2[1]), srgbToLin(c2[2])
      );
    } else {
      b.col.push(1, 1, 1, 1, 1, 1, 1, 1, 1);
    }
  }

  function pushQuadBuilder(b, p0, p1, p2, p3, uv0, uv1, uv2, uv3, c0, c1, c2, c3, customNorm) {
    var n = customNorm;
    if (!n) {
      var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
      var bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
      var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      var nl = Math.hypot(nx, ny, nz) || 1;
      n = [nx / nl, ny / nl, nz / nl];
    }
    pushTriBuilder(b, p0, p1, p2, n, n, n, uv0, uv1, uv2, c0, c1, c2);
    pushTriBuilder(b, p0, p2, p3, n, n, n, uv0, uv2, uv3, c0, c2, c3);
  }

  function pushOrientedBoxBuilder(b, cx, cy, cz, rx, rz, fx, fz, w, h, d, colSrgb, uvScale) {
    var hw = w * 0.5, hh = h * 0.5, hd = d * 0.5, us = uvScale || 1;
    var cT = colSrgb || [1, 1, 1];
    var cB = [cT[0] * 0.84, cT[1] * 0.83, cT[2] * 0.86];
    function pt(sx, sy, sz) {
      return [cx + rx * (sx * hw) + fx * (sz * hd), cy + sy * hh, cz + rz * (sx * hw) + fz * (sz * hd)];
    }
    var p000 = pt(-1, -1, -1), p100 = pt(1, -1, -1), p110 = pt(1, 1, -1), p010 = pt(-1, 1, -1);
    var p001 = pt(-1, -1,  1), p101 = pt(1, -1,  1), p111 = pt(1, 1,  1), p011 = pt(-1, 1,  1);
    // All outward CCW faces for left-handed (rx, +Y, fx) basis where fx = -Z forward (bottom v=0, top v=us)
    pushQuadBuilder(b, p101, p001, p011, p111, [0, 0], [us, 0], [us, us], [0, us], cB, cB, cT, cT);
    pushQuadBuilder(b, p000, p100, p110, p010, [0, 0], [us, 0], [us, us], [0, us], cB, cB, cT, cT);
    pushQuadBuilder(b, p001, p000, p010, p011, [0, 0], [us, 0], [us, us], [0, us], cB, cB, cT, cT);
    pushQuadBuilder(b, p100, p101, p111, p110, [0, 0], [us, 0], [us, us], [0, us], cB, cB, cT, cT);
    pushQuadBuilder(b, p010, p110, p111, p011, [0, 0], [1, 0], [1, 1], [0, 1], cT, cT, cT, cT, [0, 1, 0]);
  }

  function finalizeBuilderMesh(THREE, b, material, castShadow, receiveShadow) {
    if (!b || b.pos.length === 0) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    b.pos.length = 0;
    b.norm.length = 0;
    b.uv.length = 0;
    b.col.length = 0;
    geo.computeBoundingSphere();
    var mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = Boolean(castShadow);
    mesh.receiveShadow = Boolean(receiveShadow);
    return mesh;
  }

  function appendGeoToBuilder(THREE, target, geo, matrix) {
    var src = geo.index ? geo.toNonIndexed() : geo;
    var pos = src.attributes.position;
    var norm = src.attributes.normal;
    var uv = src.attributes.uv;
    var vCount = pos.count;
    var m = matrix.elements;
    var nm = new THREE.Matrix3().getNormalMatrix(matrix).elements;
    for (var i = 0; i < vCount; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      target.pos.push(
        m[0] * x + m[4] * y + m[8]  * z + m[12],
        m[1] * x + m[5] * y + m[9]  * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14]
      );
      var nx = norm ? norm.getX(i) : 0;
      var ny = norm ? norm.getY(i) : 1;
      var nz = norm ? norm.getZ(i) : 0;
      var tnx = nm[0] * nx + nm[3] * ny + nm[6] * nz;
      var tny = nm[1] * nx + nm[4] * ny + nm[7] * nz;
      var tnz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
      var nl = Math.hypot(tnx, tny, tnz) || 1;
      target.norm.push(tnx / nl, tny / nl, tnz / nl);
      target.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      target.col.push(1, 1, 1);
    }
    if (src !== geo) src.dispose();
  }

  /* --------------------------------------------------- UE5 Architectural Builders */

  /**
   * Merged-by-Material Builder for True 3D UV-Mapped European Old-Street Cat Boutique Buildings
   * (concept_01, concept_02, concept_05!):
   * - Local +Z faces the street; bottom rests at y = 0.
   * - Merges all ~80 old-street boutiques into ~18 shared-material PBR meshes (12x fewer draw calls!)
   * - Front wall UV-mapped 1:1 with Nano Banana `shopCafe` or `shopBakery` + Sobel Normal Map + glowing pastry windows
   * - 3D sandstone cornice + 3D angled scalloped striped café awnings casting real shadows
   * - 3D pitched terracotta clay barrel-tile gable roofs + eaves + brick chimneys
   * - Wrought-iron brackets + hanging carved wooden cat-head signs & glowing boutique neon cat signs!
   */
  function createBoutiqueBatcher(THREE, tex) {
    var W = 10.6, H = 9.8, D = 7.4;
    var facadeGeo = new THREE.PlaneGeometry(W, H);
    var bodyGeo = new THREE.BoxGeometry(W, H, D);
    var plinthGeo = new THREE.BoxGeometry(W + 0.16, 0.72, D + 0.16);
    var corniceGeo = new THREE.BoxGeometry(W + 0.28, 0.34, 0.44);
    var topCorniceGeo = new THREE.BoxGeometry(W + 0.34, 0.30, D + 0.38);
    var awningSlopeGeo = new THREE.PlaneGeometry(W - 0.45, 2.38);
    var awningValGeo = new THREE.PlaneGeometry(W - 0.45, 0.46);
    var ironRodGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.35, 6);
    var roofSlopeGeo = new THREE.BoxGeometry(W + 0.96, 0.22, 5.25);
    var chimneyGeo = new THREE.BoxGeometry(1.15, 2.6, 1.15);
    var chimneyCapGeo = new THREE.BoxGeometry(1.38, 0.20, 1.38);
    var hangSignGeo = new THREE.PlaneGeometry(1.45, 1.45);
    var bracketBarGeo = new THREE.BoxGeometry(0.10, 0.10, 1.85);
    var neonSignGeo = new THREE.PlaneGeometry(4.1, 2.85);

    var gableShape = new THREE.Shape();
    gableShape.moveTo(-D * 0.5, 0);
    gableShape.lineTo(D * 0.5, 0);
    gableShape.lineTo(0, 3.25);
    gableShape.closePath();
    var gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: W, bevelEnabled: false });
    gableGeo.rotateY(Math.PI * 0.5);
    gableGeo.translate(-W * 0.5, H, 0);

    var bCafeFacade = createGeoBuilder();
    var bBakeryFacade = createGeoBuilder();
    var bStucco = [createGeoBuilder(), createGeoBuilder(), createGeoBuilder(), createGeoBuilder()];
    var bStone = createGeoBuilder();
    var bPlinth = createGeoBuilder();
    var bIron = createGeoBuilder();
    var bRoof = createGeoBuilder();
    var bAwningTop = [createGeoBuilder(), createGeoBuilder(), createGeoBuilder()];
    var bAwningVal = [createGeoBuilder(), createGeoBuilder(), createGeoBuilder()];
    var bHangSign = createGeoBuilder();
    var bNeonSign = [createGeoBuilder(), createGeoBuilder(), createGeoBuilder(), createGeoBuilder()];

    var pitchAng = Math.atan2(3.25, D * 0.5);
    var mBase = new THREE.Matrix4();
    var mLocal = new THREE.Matrix4();
    var mFull = new THREE.Matrix4();
    var mScale = new THREE.Matrix4();
    var mRot = new THREE.Matrix4();

    function pushPart(target, geo, lx, ly, lz, rx, ry, rz) {
      mLocal.makeTranslation(lx, ly, lz);
      if (rx) mLocal.multiply(mRot.makeRotationX(rx));
      if (ry) mLocal.multiply(mRot.makeRotationY(ry));
      if (rz) mLocal.multiply(mRot.makeRotationZ(rz));
      mFull.copy(mBase).multiply(mLocal);
      appendGeoToBuilder(THREE, target, geo, mFull);
    }

    function addBoutique(isCafe, variantIdx, signIdx, x, y, z, yaw, sx, sy, sz) {
      mBase.makeRotationY(-yaw);
      mBase.setPosition(x, y, z);
      mBase.multiply(mScale.makeScale(sx, sy, sz));

      var stIdx = (isCafe ? 0 : 1) + (variantIdx % 2) * 2;
      pushPart(bStucco[stIdx], bodyGeo, 0, H * 0.5, 0);
      pushPart(isCafe ? bCafeFacade : bBakeryFacade, facadeGeo, 0, H * 0.5, D * 0.5 + 0.03);
      pushPart(bPlinth, plinthGeo, 0, 0.36, 0);
      pushPart(bStone, corniceGeo, 0, 4.92, D * 0.5 + 0.16);
      pushPart(bStone, topCorniceGeo, 0, H - 0.10, 0);

      // 3D Angled Scalloped Striped Café Awning casting real shadows over cobblestone sidewalk!
      var awIdx = ((isCafe ? 0 : 1) + (variantIdx % 3 === 2 ? 1 : 0)) % 3;
      pushPart(bAwningTop[awIdx], awningSlopeGeo, 0, 4.38, D * 0.5 + 1.06, -Math.PI * 0.5 + 0.40, 0, 0);
      pushPart(bAwningVal[awIdx], awningValGeo, 0, 3.69, D * 0.5 + 2.15);
      for (var br = -1; br <= 1; br += 2) {
        pushPart(bIron, ironRodGeo, br * (W * 0.45), 3.74, D * 0.5 + 1.08, Math.PI * 0.5 + 0.22, 0, 0);
      }

      // 3D Pitched Terracotta Barrel-Tile Gable Roof + Chimney
      pushPart(bStucco[stIdx], gableGeo, 0, 0, 0);
      pushPart(bRoof, roofSlopeGeo, 0, H + 1.56, 2.02, pitchAng, 0, 0);
      pushPart(bRoof, roofSlopeGeo, 0, H + 1.56, -2.02, -pitchAng, 0, 0);
      var chimX = (variantIdx % 2 === 0 ? -1 : 1) * 3.1;
      pushPart(bPlinth, chimneyGeo, chimX, H + 2.35, -1.2);
      pushPart(bStone, chimneyCapGeo, chimX, H + 3.65, -1.2);

      // Glowing Boutique Neon Sign (concept_05) or Carved Wooden Hanging Cat-Head Sign (concept_01)
      if (signIdx >= 0) {
        pushPart(bNeonSign[signIdx % 4], neonSignGeo, 0, 6.28, D * 0.5 + 0.56);
      } else {
        var hSide = variantIdx % 2 === 0 ? -1 : 1;
        pushPart(bIron, bracketBarGeo, hSide * 4.55, 6.35, D * 0.5 + 0.92);
        pushPart(bHangSign, hangSignGeo, hSide * 4.55, 5.56, D * 0.5 + 1.18, 0, Math.PI * 0.5, 0);
      }
    }

    function finalizeInto(parentGroup) {
      var cafeFacadeMat = new THREE.MeshStandardMaterial({
        map: tex.shopCafeTex,
        normalMap: tex.shopCafeNorm,
        normalScale: new THREE.Vector2(0.75, 0.75),
        emissiveMap: tex.shopCafeEmiss,
        emissive: new THREE.Color(0xffca6c),
        emissiveIntensity: 0.42,
        roughness: 0.78,
        metalness: 0.04,
        envMapIntensity: 0.55,
      });
      var bakeryFacadeMat = new THREE.MeshStandardMaterial({
        map: tex.shopBakeryTex,
        normalMap: tex.shopBakeryNorm,
        normalScale: new THREE.Vector2(0.75, 0.75),
        emissiveMap: tex.shopBakeryEmiss,
        emissive: new THREE.Color(0xffc668),
        emissiveIntensity: 0.42,
        roughness: 0.78,
        metalness: 0.04,
        envMapIntensity: 0.55,
      });
      var stuccoHex = [0xe6d3a8, 0xdfa082, 0xebd8b8, 0xd9b394];
      var stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9d1c2, roughness: 0.84, metalness: 0.02 });
      var brickPlinthMat = new THREE.MeshStandardMaterial({ color: 0x9b5a44, roughness: 0.88, metalness: 0.02 });
      var ironMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.42, metalness: 0.78 });
      var roofMat = new THREE.MeshStandardMaterial({
        map: tex.roofTex,
        normalMap: tex.roofNorm,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.74,
        metalness: 0.05,
      });
      var hangSignMat = new THREE.MeshStandardMaterial({
        map: tex.catHangTex,
        alphaTest: 0.4,
        roughness: 0.68,
        metalness: 0.06,
        side: THREE.DoubleSide,
      });

      function pushM(b, mat, castSh, recvSh) {
        var m = finalizeBuilderMesh(THREE, b, mat, castSh, recvSh);
        if (m) parentGroup.add(m);
      }

      pushM(bCafeFacade, cafeFacadeMat, false, true);
      pushM(bBakeryFacade, bakeryFacadeMat, false, true);
      for (var s = 0; s < 4; s++) {
        pushM(bStucco[s], new THREE.MeshStandardMaterial({ color: stuccoHex[s], roughness: 0.86, metalness: 0.02 }), true, true);
      }
      pushM(bStone, stoneMat, true, true);
      pushM(bPlinth, brickPlinthMat, true, true);
      pushM(bIron, ironMat, false, true);
      pushM(bRoof, roofMat, true, true);
      for (var a = 0; a < 3; a++) {
        pushM(bAwningTop[a], new THREE.MeshStandardMaterial({ map: tex.awnings[a].top, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide }), true, true);
        pushM(bAwningVal[a], new THREE.MeshStandardMaterial({ map: tex.awnings[a].valance, alphaTest: 0.4, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide }), true, false);
      }
      pushM(bHangSign, hangSignMat, true, true);
      for (var n = 0; n < 4; n++) {
        pushM(bNeonSign[n], new THREE.MeshStandardMaterial({
          map: tex.signTexList[n],
          emissiveMap: tex.signTexList[n],
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.16,
          alphaTest: 0.42,
          roughness: 0.46,
          metalness: 0.08,
          side: THREE.DoubleSide,
        }), false, false);
      }

      facadeGeo.dispose(); bodyGeo.dispose(); plinthGeo.dispose(); corniceGeo.dispose();
      topCorniceGeo.dispose(); awningSlopeGeo.dispose(); awningValGeo.dispose();
      ironRodGeo.dispose(); roofSlopeGeo.dispose(); chimneyGeo.dispose();
      chimneyCapGeo.dispose(); hangSignGeo.dispose(); bracketBarGeo.dispose();
      neonSignGeo.dispose(); gableGeo.dispose();
    }

    return { addBoutique: addBoutique, finalizeInto: finalizeInto };
  }

  /**
   * Builds 3x Giant Smooth 32-Segment Procedural Curved Steel Pipes + Sculpted Cat-Ear Riveted Wall Collars
   * PLUS a decorative circular Cat-Ear louver vent flange on the concrete factory wall (`concept_04`!).
   */
  function buildPortPipesLandmark(THREE, samples, pipeWallIndices, N) {
    var pipeSteelBuilder = createGeoBuilder();
    var collarDarkBuilder = createGeoBuilder();
    var mat4 = new THREE.Matrix4();
    var tmpM = new THREE.Matrix4();

    // Smooth 32-segment elbow pipe curve in local unit space (+Z protrudes LEFT from wall toward road!)
    var elbowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.65, -0.10),
      new THREE.Vector3(0, 5.65,  1.25),
      new THREE.Vector3(0, 5.55,  2.28),
      new THREE.Vector3(0, 4.95,  3.10),
      new THREE.Vector3(0, 3.92,  3.48),
      new THREE.Vector3(0, 2.10,  3.52),
      new THREE.Vector3(0, 0.00,  3.52),
    ]);
    var tubeGeo = new THREE.TubeGeometry(elbowCurve, 32, 0.92, 20, false);

    // Pipe joint riveted flange collars
    var collarPlateGeo = new THREE.CylinderGeometry(2.15, 2.22, 0.28, 28);
    collarPlateGeo.rotateX(Math.PI * 0.5);

    var innerHubGeo = new THREE.CylinderGeometry(1.22, 1.30, 0.44, 24);
    innerHubGeo.rotateX(Math.PI * 0.5);

    var pipeBandGeo = new THREE.CylinderGeometry(1.06, 1.06, 0.32, 22);
    var baseFlangeGeo = new THREE.CylinderGeometry(1.24, 1.36, 0.36, 22);
    var rivetGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 8);
    rivetGeo.rotateX(Math.PI * 0.5);

    // Sculpted beveled Cat-Ear Collar ears (exact `concept_04`!)
    var earShape = new THREE.Shape();
    earShape.moveTo(-0.78, 0);
    earShape.lineTo( 0.78, 0);
    earShape.lineTo( 0.08, 1.55);
    earShape.quadraticCurveTo(0, 1.68, -0.08, 1.55);
    earShape.closePath();
    var earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    earGeo.translate(0, 0, -0.04);

    var earInnerShape = new THREE.Shape();
    earInnerShape.moveTo(-0.46, 0.14);
    earInnerShape.lineTo( 0.46, 0.14);
    earInnerShape.lineTo( 0.0,  1.16);
    earInnerShape.closePath();
    var earInnerGeo = new THREE.ExtrudeGeometry(earInnerShape, { depth: 0.10, bevelEnabled: false });
    earInnerGeo.translate(0, 0, 0.20);

    var louverBarGeo = new THREE.BoxGeometry(2.1, 0.14, 0.16);

    function addUnitAt(fr, isDecorativeVent) {
      var pwDist = fr.hw + 5.10;
      var ux = fr.x + fr.rx * pwDist;
      var uy = fr.y + 0.36;
      var uz = fr.z + fr.rz * pwDist;
      var unitYaw = fr.yaw + Math.PI * 0.5; // local +Z points LEFT toward road center!
      mat4.makeRotationY(-unitYaw);
      mat4.setPosition(ux, uy, uz);

      // Circular riveted Cat-Ear steel wall collar plate at y = 5.65
      tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 5.65, 0.12));
      appendGeoToBuilder(THREE, pipeSteelBuilder, collarPlateGeo, tmpM);

      // 12 protruding perimeter bolts around collar plate
      for (var bi = 0; bi < 12; bi++) {
        var ang = (bi / 12) * TAU;
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(Math.cos(ang) * 1.84, 5.65 + Math.sin(ang) * 1.84, 0.26));
        appendGeoToBuilder(THREE, collarDarkBuilder, rivetGeo, tmpM);
      }

      // Twin sculpted beveled Cat-Ears crowning the circular wall collar!
      for (var es = -1; es <= 1; es += 2) {
        var earM = new THREE.Matrix4()
          .makeTranslation(es * 1.24, 7.12, 0.08)
          .multiply(new THREE.Matrix4().makeRotationZ(-es * 0.44));
        tmpM.copy(mat4).multiply(earM);
        appendGeoToBuilder(THREE, pipeSteelBuilder, earGeo, tmpM);
        appendGeoToBuilder(THREE, collarDarkBuilder, earInnerGeo, tmpM);
      }

      if (isDecorativeVent) {
        // Decorative cat-ear circular louvered industrial vent (far right of `concept_04`!)
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 5.65, 0.18));
        appendGeoToBuilder(THREE, collarDarkBuilder, innerHubGeo, tmpM);
        for (var lv = -3; lv <= 3; lv++) {
          tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 5.65 + lv * 0.26, 0.36));
          appendGeoToBuilder(THREE, pipeSteelBuilder, louverBarGeo, tmpM);
        }
      } else {
        // Smooth 32-segment curved steel pipe + bolted joint rings + plinth base flange!
        appendGeoToBuilder(THREE, pipeSteelBuilder, tubeGeo, mat4);

        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 5.65, 0.32));
        appendGeoToBuilder(THREE, collarDarkBuilder, innerHubGeo, tmpM);

        // Horizontal flange ring near collar
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 5.65, 1.48).multiply(new THREE.Matrix4().makeRotationX(Math.PI * 0.5)));
        appendGeoToBuilder(THREE, collarDarkBuilder, pipeBandGeo, tmpM);

        // Diagonal 45° elbow joint ring
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 4.92, 3.06).multiply(new THREE.Matrix4().makeRotationX(Math.PI * 0.24)));
        appendGeoToBuilder(THREE, collarDarkBuilder, pipeBandGeo, tmpM);

        // Mid vertical shaft flange ring
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 2.38, 3.52));
        appendGeoToBuilder(THREE, collarDarkBuilder, pipeBandGeo, tmpM);

        // Heavy bolted plinth floor collar
        tmpM.copy(mat4).multiply(new THREE.Matrix4().makeTranslation(0, 0.18, 3.52));
        appendGeoToBuilder(THREE, collarDarkBuilder, baseFlangeGeo, tmpM);
      }
    }

    for (var i = 0; i < pipeWallIndices.length; i++) {
      var pFr = samples[pipeWallIndices[i]];
      if (pFr && (pFr.pipe || 0) <= 0.25) addUnitAt(pFr, false);
    }
    // Add 1 extra decorative circular Cat-Ear vent flange just before the first pipe (exact `concept_04`!)
    if (pipeWallIndices.length > 0) {
      var ventIdx = (pipeWallIndices[0] - 4 + N) % N;
      var vFr = samples[ventIdx];
      if (vFr && vFr.sec === 'port_pipes') addUnitAt(vFr, true);
    }

    tubeGeo.dispose(); collarPlateGeo.dispose(); innerHubGeo.dispose();
    pipeBandGeo.dispose(); baseFlangeGeo.dispose(); rivetGeo.dispose();
    earGeo.dispose(); earInnerGeo.dispose(); louverBarGeo.dispose();

    var grp = new THREE.Group();
    var steelMat = new THREE.MeshPhysicalMaterial({
      color: 0x767c82,
      metalness: 0.62,
      roughness: 0.38,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.58,
    });
    var darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x393e46,
      metalness: 0.74,
      roughness: 0.40,
      envMapIntensity: 0.58,
    });
    var mPipe = finalizeBuilderMesh(THREE, pipeSteelBuilder, steelMat, true, true);
    var mCollar = finalizeBuilderMesh(THREE, collarDarkBuilder, darkSteelMat, true, true);
    if (mPipe) grp.add(mPipe);
    if (mCollar) grp.add(mCollar);
    return grp;
  }

  /**
   * Builds the BUTTERY-SMOOTH Spline-Following Twin Parabolic Golden Cat-Ear Steel X-Truss Bridge
   * spanning `twin_bridge` over the sparkling turquoise river canal (`concept_04`!).
   * - Extrudes continuous spline-following concrete walkway aprons & parapets along EVERY frame step
   *   (`inner curb >= fr.hw + 0.34m`, flush deck apron at `fr.hw` -> ZERO water sliver & ZERO lane intrusion!).
   * - Samples parabolic steel arch tubes, diagonal X-truss braces, vertical suspenders, Cat-Ears, and
   *   buttress piers/caps directly along actual spline frames strictly OUTSIDE the road corridor, trimmed
   *   safely inside `twin_bridge` so zero pier or arch clips into `alley_curve` boutiques!
   */
  function buildGoldenCatBridge(THREE, samples, secBridge, brInfo) {
    if (!brInfo || secBridge.length === 0) return null;
    var yellowBuilder = createGeoBuilder();
    var earInnerBuilder = createGeoBuilder();
    var concreteBuilder = createGeoBuilder();
    var N = samples.length;

    var brLen = brInfo.len || (secBridge.length * 3.0) || 96;
    var numSpans = Math.max(1, Math.min(3, Math.round(brLen / 48)));

    function sampleBridgeFrame(fPos) {
      var clamped = clamp(fPos, 0, secBridge.length);
      var k0 = Math.min(secBridge.length - 1, Math.floor(clamped));
      var t = clamped - k0;
      var idxA = secBridge[k0];
      var idxB = (idxA + 1) % N;
      var a = samples[idxA], b = samples[idxB];
      var rx = a.rx + (b.rx - a.rx) * t;
      var rz = a.rz + (b.rz - a.rz) * t;
      var rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen; rz /= rLen;
      var tx = a.tx + (b.tx - a.tx) * t;
      var tz = a.tz + (b.tz - a.tz) * t;
      var tLen = Math.hypot(tx, tz) || 1;
      tx /= tLen; tz /= tLen;
      var dYaw = b.yaw - a.yaw;
      while (dYaw > Math.PI) dYaw -= TAU;
      while (dYaw < -Math.PI) dYaw += TAU;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        hw: a.hw + (b.hw - a.hw) * t,
        rx: rx, rz: rz,
        tx: tx, tz: tz,
        yaw: a.yaw + dYaw * t,
      };
    }

    function bridgeArr(fr, side, latOff, dy) {
      var u = side * (fr.hw + latOff);
      return [fr.x + fr.rx * u, fr.y + dy, fr.z + fr.rz * u];
    }

    function bridgeVec(fr, side, latOff, dy) {
      var u = side * (fr.hw + latOff);
      return new THREE.Vector3(fr.x + fr.rx * u, fr.y + dy, fr.z + fr.rz * u);
    }

    // 1. Continuous Spline-Following Concrete Bridge Parapet Curbs + Flush Deck Apron + Outer Fascia Skirt
    var cParTop = [0.92, 0.90, 0.86];
    var cParMid = [0.84, 0.82, 0.78];
    var cParBot = [0.66, 0.64, 0.60];
    var cApron = [0.80, 0.78, 0.74];
    var parInFoot = 0.34;
    var parInTop = 0.38;
    var parOut = 1.88;
    var parH = 1.18;
    var deckDrop = -1.45;

    for (var k = 0; k < secBridge.length; k++) {
      var fr0 = samples[secBridge[k]];
      var fr1 = samples[(secBridge[k] + 1) % N];
      for (var pSide = -1; pSide <= 1; pSide += 2) {
        var a0 = bridgeArr(fr0, pSide, 0.00, 0.00), a1 = bridgeArr(fr1, pSide, 0.00, 0.00);
        var b0 = bridgeArr(fr0, pSide, parInFoot, 0.00), b1 = bridgeArr(fr1, pSide, parInFoot, 0.00);
        var c0 = bridgeArr(fr0, pSide, parInTop, parH), c1 = bridgeArr(fr1, pSide, parInTop, parH);
        var d0 = bridgeArr(fr0, pSide, parOut, parH), d1 = bridgeArr(fr1, pSide, parOut, parH);
        var e0 = bridgeArr(fr0, pSide, parOut, deckDrop), e1 = bridgeArr(fr1, pSide, parOut, deckDrop);
        var f0 = bridgeArr(fr0, pSide, 0.00, deckDrop), f1 = bridgeArr(fr1, pSide, 0.00, deckDrop);
        var g0 = bridgeArr(fr0, pSide, parOut, 0.00), g1 = bridgeArr(fr1, pSide, parOut, 0.00);

        if (pSide < 0) {
          // Flush apron (+Y), inner parapet face (+Right), top parapet cap (+Y), outer fascia (-Right)
          pushQuadBuilder(concreteBuilder, b0, a0, a1, b1, [0, 0], [1, 0], [1, 1], [0, 1], cApron, cApron, cApron, cApron, [0, 1, 0]);
          pushQuadBuilder(concreteBuilder, b0, b1, c1, c0, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParTop, cParTop);
          pushQuadBuilder(concreteBuilder, d0, c0, c1, d1, [0, 0], [1, 0], [1, 1], [0, 1], cParTop, cParTop, cParTop, cParTop, [0, 1, 0]);
          pushQuadBuilder(concreteBuilder, e1, e0, d0, d1, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
          if (k === 0) {
            pushQuadBuilder(concreteBuilder, e0, f0, a0, g0, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
            pushQuadBuilder(concreteBuilder, g0, b0, c0, d0, [0, 0], [1, 0], [1, 1], [0, 1], cParMid, cParMid, cParTop, cParTop);
          }
          if (k === secBridge.length - 1) {
            pushQuadBuilder(concreteBuilder, f1, e1, g1, a1, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
            pushQuadBuilder(concreteBuilder, b1, g1, d1, c1, [0, 0], [1, 0], [1, 1], [0, 1], cParMid, cParMid, cParTop, cParTop);
          }
        } else {
          // Flush apron (+Y), inner parapet face (-Right), top parapet cap (+Y), outer fascia (+Right)
          pushQuadBuilder(concreteBuilder, a0, b0, b1, a1, [0, 0], [1, 0], [1, 1], [0, 1], cApron, cApron, cApron, cApron, [0, 1, 0]);
          pushQuadBuilder(concreteBuilder, b1, b0, c0, c1, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParTop, cParTop);
          pushQuadBuilder(concreteBuilder, c0, d0, d1, c1, [0, 0], [1, 0], [1, 1], [0, 1], cParTop, cParTop, cParTop, cParTop, [0, 1, 0]);
          pushQuadBuilder(concreteBuilder, e0, e1, d1, d0, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
          if (k === 0) {
            pushQuadBuilder(concreteBuilder, f0, e0, g0, a0, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
            pushQuadBuilder(concreteBuilder, b0, g0, d0, c0, [0, 0], [1, 0], [1, 1], [0, 1], cParMid, cParMid, cParTop, cParTop);
          }
          if (k === secBridge.length - 1) {
            pushQuadBuilder(concreteBuilder, e1, f1, a1, g1, [0, 0], [1, 0], [1, 1], [0, 1], cParBot, cParBot, cParMid, cParMid);
            pushQuadBuilder(concreteBuilder, g1, b1, c1, d1, [0, 0], [1, 0], [1, 1], [0, 1], cParMid, cParMid, cParTop, cParTop);
          }
        }
      }
    }

    // Reusable sculpted beveled golden Cat-Ear geometry crowning each arch apex!
    var earOutShape = new THREE.Shape();
    earOutShape.moveTo(-1.35, 0);
    earOutShape.lineTo( 1.35, 0);
    earOutShape.lineTo( 0.14, 3.10);
    earOutShape.quadraticCurveTo(0, 3.38, -0.14, 3.10);
    earOutShape.closePath();
    var earOutGeo = new THREE.ExtrudeGeometry(earOutShape, {
      depth: 1.16,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 2,
    });
    earOutGeo.translate(0, 0, -0.58);
    // Rotate so ear lies along arch truss plane (YZ) with stout 1.16m box-girder thickness!
    earOutGeo.rotateY(Math.PI * 0.5);

    var earInShape = new THREE.Shape();
    earInShape.moveTo(-0.78, 0.36);
    earInShape.lineTo( 0.78, 0.36);
    earInShape.lineTo( 0.0,  2.22);
    earInShape.closePath();
    var earInGeo = new THREE.ExtrudeGeometry(earInShape, { depth: 1.30, bevelEnabled: false });
    earInGeo.translate(0, 0, -0.65);
    earInGeo.rotateY(Math.PI * 0.5);

    var unitCyl = new THREE.CylinderGeometry(1, 1, 1, 8);
    var pierGeo = new THREE.BoxGeometry(2.1, 8.6, 3.2);
    var pierCapGeo = new THREE.BoxGeometry(2.4, 0.96, 3.8);
    var upVec = new THREE.Vector3(0, 1, 0);
    var identMat = new THREE.Matrix4();

    function addWorldStrut(target, pA, pB, radius) {
      var dir = new THREE.Vector3().subVectors(pB, pA);
      var len = dir.length();
      if (len < 0.05) return;
      var mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      var q = new THREE.Quaternion().setFromUnitVectors(upVec, dir.normalize());
      var m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(radius, len, radius));
      appendGeoToBuilder(THREE, target, unitCyl, m);
    }

    var apexOuterH = 14.4;
    var apexInnerH = 11.7;
    var archLat = 1.18; // centered cleanly on [0.38..1.88] concrete parapet; inner face >= hw + 0.76m everywhere!
    var fStart = Math.min(1.0, secBridge.length * 0.1);
    var fEnd = Math.max(fStart + 4.0, secBridge.length - 2.5); // stops well before alley_curve boutiques!

    // 2. Spline-Sampled Parabolic Golden Steel Arch Chords, X-Truss Diagonals, Suspenders & Cat-Ears
    for (var spI = 0; spI < numSpans; spI++) {
      var spF0 = fStart + (spI / numSpans) * (fEnd - fStart);
      var spF1 = fStart + ((spI + 1) / numSpans) * (fEnd - fStart);
      var spMid = (spF0 + spF1) * 0.5;
      var midFr = sampleBridgeFrame(spMid);

      for (var side = -1; side <= 1; side += 2) {
        var outerPts = [], innerPts = [];
        var segSamples = 24;
        for (var ks = 0; ks <= segSamples; ks++) {
          var ts = ks / segSamples;
          var u = ts * 2.0 - 1.0; // -1..+1
          var parab = 1.0 - u * u;
          var frO = sampleBridgeFrame(spF0 + (spF1 - spF0) * ts);
          var frI = sampleBridgeFrame(spF0 + (spF1 - spF0) * (0.03 + ts * 0.94));
          outerPts.push(bridgeVec(frO, side, archLat, 0.72 + parab * apexOuterH));
          innerPts.push(bridgeVec(frI, side, archLat, 0.52 + parab * apexInnerH));
        }

        var outerTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerPts), 48, 0.42, 12, false);
        var innerTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerPts), 48, 0.34, 12, false);
        appendGeoToBuilder(THREE, yellowBuilder, outerTube, identMat);
        appendGeoToBuilder(THREE, yellowBuilder, innerTube, identMat);
        outerTube.dispose();
        innerTube.dispose();

        // Crisp Diagonal X-Truss Cross-Bracing + Radial Web Posts + Vertical Suspender Rods!
        var bays = 16;
        for (var bi = 0; bi < bays; bi++) {
          var t0 = bi / bays, t1 = (bi + 1) / bays;
          var u0 = t0 * 2.0 - 1.0, u1 = t1 * 2.0 - 1.0;
          var p0 = 1.0 - u0 * u0, p1 = 1.0 - u1 * u1;
          var frO0 = sampleBridgeFrame(spF0 + (spF1 - spF0) * t0);
          var frO1 = sampleBridgeFrame(spF0 + (spF1 - spF0) * t1);
          var frI0 = sampleBridgeFrame(spF0 + (spF1 - spF0) * (0.03 + t0 * 0.94));
          var frI1 = sampleBridgeFrame(spF0 + (spF1 - spF0) * (0.03 + t1 * 0.94));
          var oA = bridgeVec(frO0, side, archLat, 0.72 + p0 * apexOuterH);
          var oB = bridgeVec(frO1, side, archLat, 0.72 + p1 * apexOuterH);
          var iA = bridgeVec(frI0, side, archLat, 0.52 + p0 * apexInnerH);
          var iB = bridgeVec(frI1, side, archLat, 0.52 + p1 * apexInnerH);

          addWorldStrut(yellowBuilder, oA, iB, 0.14);
          addWorldStrut(yellowBuilder, iA, oB, 0.14);
          if (bi > 0) addWorldStrut(yellowBuilder, oA, iA, 0.15);
          if (bi >= 2 && bi <= bays - 2 && bi % 2 === 0) {
            addWorldStrut(yellowBuilder, iA, bridgeVec(frI0, side, archLat, 1.08), 0.10);
          }
        }

        // Sculpted Beveled Golden Cat-Ears Crowning Each Arch Apex (strictly outside road at y ~ 17.5m!)
        var apexPos = bridgeVec(midFr, side, archLat, 0.72 + apexOuterH - 0.10);
        var apexMat = new THREE.Matrix4().makeRotationY(-midFr.yaw);
        apexMat.setPosition(apexPos.x, apexPos.y, apexPos.z);
        for (var earDir = -1; earDir <= 1; earDir += 2) {
          var earM = new THREE.Matrix4()
            .makeTranslation(0, 0, earDir * 1.95)
            .multiply(new THREE.Matrix4().makeRotationX(earDir * 0.24));
          var fullM = new THREE.Matrix4().copy(apexMat).multiply(earM);
          appendGeoToBuilder(THREE, yellowBuilder, earOutGeo, fullM);
          appendGeoToBuilder(THREE, earInnerBuilder, earInGeo, fullM);
        }
      }
    }

    // 3. Concrete Buttress Piers & Pier Caps Strictly Outside Road Corridor (inner face >= fr.hw + 0.45m!)
    for (var pi = 0; pi <= numSpans; pi++) {
      var fPier = fStart + (pi / numSpans) * (fEnd - fStart);
      var pFr = sampleBridgeFrame(fPier);
      var pierBaseMat = new THREE.Matrix4().makeRotationY(-pFr.yaw);
      pierBaseMat.setPosition(pFr.x, pFr.y, pFr.z);
      for (var prSide = -1; prSide <= 1; prSide += 2) {
        var pierX = prSide * (pFr.hw + 1.72);
        var capX = prSide * (pFr.hw + 1.65);
        var pM = new THREE.Matrix4().copy(pierBaseMat).multiply(new THREE.Matrix4().makeTranslation(pierX, -3.6, 0));
        appendGeoToBuilder(THREE, concreteBuilder, pierGeo, pM);
        var cM = new THREE.Matrix4().copy(pierBaseMat).multiply(new THREE.Matrix4().makeTranslation(capX, 1.02, 0));
        appendGeoToBuilder(THREE, concreteBuilder, pierCapGeo, cM);
      }
    }

    earOutGeo.dispose(); earInGeo.dispose(); unitCyl.dispose();
    pierGeo.dispose(); pierCapGeo.dispose();

    var grp = new THREE.Group();
    var goldenSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0xeca410,
      metalness: 0.44,
      roughness: 0.30,
      clearcoat: 0.40,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.68,
    });
    var goldenDarkMat = new THREE.MeshStandardMaterial({
      color: 0xa66e08,
      metalness: 0.48,
      roughness: 0.44,
    });
    var bridgeConcMat = new THREE.MeshStandardMaterial({
      color: 0x9c968b,
      roughness: 0.88,
      metalness: 0.04,
    });
    var mGold = finalizeBuilderMesh(THREE, yellowBuilder, goldenSteelMat, true, true);
    var mEarIn = finalizeBuilderMesh(THREE, earInnerBuilder, goldenDarkMat, false, true);
    var mConc = finalizeBuilderMesh(THREE, concreteBuilder, bridgeConcMat, true, true);
    if (mGold) grp.add(mGold);
    if (mEarIn) grp.add(mEarIn);
    if (mConc) grp.add(mConc);
    return grp;
  }

  /* --------------------------------------------------- Track World Construction */

  function normSec(s) {
    if (s === 'alley_start' || s === 'alley') return 'alley_start';
    if (s === 'alley_curve') return 'alley_curve';
    if (s === 'construction_jump' || s === 'construction') return 'construction_jump';
    if (s === 'yard_u' || s === 'yard') return 'yard_u';
    if (s === 'port_pipes' || s === 'pipe') return 'port_pipes';
    if (s === 'twin_bridge' || s === 'bridge') return 'twin_bridge';
    return 'alley_start';
  }

  function findSecIndices(samples, target) {
    var list = [];
    for (var i = 0; i < samples.length; i++) if (normSec(samples[i].sec) === target) list.push(i);
    return list;
  }

  function circDist(a, b, N) {
    var d = Math.abs(a - b) % N;
    return d > N * 0.5 ? N - d : d;
  }

  function buildWorldScene(THREE, scene, track, tex, scultaStatic) {
    var worldGroup = new THREE.Group();
    scene.add(worldGroup);

    var bRoadAlley = createGeoBuilder();
    var bRoadConcrete = createGeoBuilder();
    var bStartRoad = createGeoBuilder();
    var bSidewalk = createGeoBuilder();
    var bHoard = createGeoBuilder();
    var bWireFence = createGeoBuilder();
    var bPipeWall = createGeoBuilder();
    var bYardWall = createGeoBuilder();
    var bContainers = [createGeoBuilder(), createGeoBuilder(), createGeoBuilder()];
    var bSkyline = createGeoBuilder();
    var bColor = createGeoBuilder();
    var bWater = createGeoBuilder();

    var samples = track.samples, N = track.sampleCount;
    var startIdx = typeof track.startIndex === 'number'
      ? ((Math.round(track.startIndex) % N) + N) % N
      : Math.round(track.startS / track.stepLen) % N;
    var secConst = findSecIndices(samples, 'construction_jump');
    var secYard = findSecIndices(samples, 'yard_u');
    var secPort = findSecIndices(samples, 'port_pipes');
    var secBridge = findSecIndices(samples, 'twin_bridge');

    var archIdx = typeof track.archIndex === 'number'
      ? ((Math.round(track.archIndex) % N) + N) % N
      : (startIdx + Math.round(36 / track.stepLen)) % N;
    var factoryGateIdx = typeof track.factoryGateIndex === 'number'
      ? ((Math.round(track.factoryGateIndex) % N) + N) % N
      : secConst.length > 0 ? secConst[Math.floor(secConst.length * 0.68)] : (startIdx + Math.round(N * 0.24)) % N;
    var jumpIdx = typeof track.jumpIndex === 'number'
      ? ((Math.round(track.jumpIndex) % N) + N) % N
      : secConst.length > 0 ? secConst[Math.floor(secConst.length * 0.42)] : -1;

    var pipeWallIndices = [];
    if (Array.isArray(track.pipeWallIndices) && track.pipeWallIndices.length > 0) {
      for (var pwi = 0; pwi < track.pipeWallIndices.length; pwi++) {
        pipeWallIndices.push(((Math.round(track.pipeWallIndices[pwi]) % N) + N) % N);
      }
    } else if (secPort.length >= 6) {
      pipeWallIndices.push(
        secPort[Math.floor(secPort.length * 0.28)],
        secPort[Math.floor(secPort.length * 0.50)],
        secPort[Math.floor(secPort.length * 0.72)]
      );
    }

    function addScultaProp(assetKey, x, y, z, yaw, sx, sy, sz, castShad) {
      var asset = scultaStatic[assetKey];
      if (!asset) return null;
      var mesh = new THREE.Mesh(asset.geo, asset.mats);
      mesh.position.set(x, y, z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.set(0, -yaw, 0);
      mesh.scale.set(sx, sy, sz);
      mesh.castShadow = castShad !== false;
      mesh.receiveShadow = true;
      mesh.userData.sharedGlb = true;
      worldGroup.add(mesh);
      return mesh;
    }

    // 1. Warm Sunlit Urban Ground Plane (far below track)
    var minTrackY = 0;
    for (var my = 0; my < N; my++) if (samples[my].y < minTrackY) minTrackY = samples[my].y;
    var groundBaseY = minTrackY - 7.5;
    pushQuadBuilder(
      bColor,
      [-650, groundBaseY, 850], [850, groundBaseY, 850], [850, groundBaseY, -650], [-650, groundBaseY, -650],
      [0, 0], [1, 0], [1, 1], [0, 1],
      [0.64, 0.62, 0.55], [0.64, 0.62, 0.55], [0.64, 0.62, 0.55], [0.64, 0.62, 0.55],
      [0, 1, 0]
    );

    // 2. Sparkling Sunlit Turquoise River Canal beneath Twin-Arch Bridge
    var brInfo = track.bridgeInfo || null;
    if (!brInfo && secBridge.length > 0) {
      var bmFr = samples[secBridge[Math.floor(secBridge.length * 0.5)]];
      brInfo = { x: bmFr.x, y: bmFr.y, z: bmFr.z, yaw: bmFr.yaw, len: Math.max(38, secBridge.length * track.stepLen) };
    }
    if (brInfo) {
      var brFx = Math.sin(brInfo.yaw), brFz = -Math.cos(brInfo.yaw);
      var brRx = Math.cos(brInfo.yaw), brRz = Math.sin(brInfo.yaw);
      var rivHL = 240, rivHW = Math.max(26, Math.min(76, (brInfo.len || 48) * 0.46)), rivY = brInfo.y - 5.1;
      function rivPt(sr, sf) { return [brInfo.x + brRx * sr + brFx * sf, rivY, brInfo.z + brRz * sr + brFz * sf]; }
      // Upward-facing CCW water quad (for brFx = forward -Z: -rivHW is +Z near, +rivHW is -Z far -> (+X)x(-Z)=+Y!)
      pushQuadBuilder(
        bWater,
        rivPt(-rivHL, -rivHW), rivPt(rivHL, -rivHW), rivPt(rivHL, rivHW), rivPt(-rivHL, rivHW),
        [0, 0], [1, 0], [1, 1], [0, 1],
        [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1],
        [0, 1, 0]
      );
      var bankSpan = rivHL - 20;
      for (var bankSide = -1; bankSide <= 1; bankSide += 2) {
        var bOff = bankSide * (rivHW + 1.6);
        for (var lr = -1; lr <= 1; lr += 2) {
          var bMidR = lr * (20 + bankSpan * 0.5);
          pushOrientedBoxBuilder(
            bColor,
            brInfo.x + brRx * bMidR + brFx * bOff, rivY + 1.8, brInfo.z + brRz * bMidR + brFz * bOff,
            brRx, brRz, brFx, brFz, bankSpan, 3.6, 3.2, [0.68, 0.65, 0.59], 1
          );
        }
        for (var bt = -6; bt <= 6; bt++) {
          if (Math.abs(bt) <= 2) continue;
          var tOffR = bt * 22 + (bankSide > 0 ? 5 : -5), tOffF = bankSide * (rivHW + 9.2);
          var txT = brInfo.x + brRx * tOffR + brFx * tOffF, tzT = brInfo.z + brRz * tOffR + brFz * tOffF;
          var clearOfRoad = true;
          for (var chk = 0; chk < N; chk += 3) {
            if (Math.hypot(txT - samples[chk].x, tzT - samples[chk].z) < samples[chk].hw + 6.5) { clearOfRoad = false; break; }
          }
          if (!clearOfRoad) continue;
          var tSc = 1.65 + ((Math.abs(bt) * 3 + (bankSide > 0 ? 1 : 0)) % 4) * 0.22;
          addScultaProp('tree', txT, rivY + 3.4, tzT, bt * 1.3 + bankSide, tSc, tSc, tSc, true);
        }
      }
    }

    // 3. True 3D Extruded Spline Track Ribbon + Section Walls, Sidewalks, Hoarding & Containers
    function slicePoint(fr, uNorm) {
      var u = uNorm * fr.hw;
      var pl = (fr.pipe || 0) * (u * u) * 0.045;
      return [fr.x + fr.rx * u + fr.ux * pl, fr.y + fr.uy * pl, fr.z + fr.rz * u + fr.uz * pl];
    }

    function pushContainerUnit(bTarget, cx, baseY, cz, rx, rz, fx, fz, width, height, length) {
      var hw = width * 0.5, hl = length * 0.5;
      function pt(sx, sy, sz) {
        return [cx + rx * (sx * hw) + fx * (sz * hl), baseY + sy * height, cz + rz * (sx * hw) + fz * (sz * hl)];
      }
      var p000 = pt(-1, 0, -1), p100 = pt(1, 0, -1), p110 = pt(1, 1, -1), p010 = pt(-1, 1, -1);
      var p001 = pt(-1, 0,  1), p101 = pt(1, 0,  1), p111 = pt(1, 1,  1), p011 = pt(-1, 1,  1);
      var cTop = [1, 1, 1], cBot = [0.80, 0.79, 0.82];
      // Long sides (+X and -X) show full crisp Cat-Paw Shipping Emblem (v=0 bottom, v=1 top!)
      pushQuadBuilder(bTarget, p100, p101, p111, p110, [0, 0], [1, 0], [1, 1], [0, 1], cBot, cBot, cTop, cTop);
      pushQuadBuilder(bTarget, p001, p000, p010, p011, [0, 0], [1, 0], [1, 1], [0, 1], cBot, cBot, cTop, cTop);
      // Front (+fx), Back (-fx) ends & Roof (+Y) with exact outward CCW winding!
      pushQuadBuilder(bTarget, p101, p001, p011, p111, [0.58, 0.05], [0.95, 0.05], [0.95, 0.95], [0.58, 0.95], cBot, cBot, cTop, cTop);
      pushQuadBuilder(bTarget, p000, p100, p110, p010, [0.58, 0.05], [0.95, 0.05], [0.95, 0.95], [0.58, 0.95], cBot, cBot, cTop, cTop);
      pushQuadBuilder(bTarget, p010, p110, p111, p011, [0.58, 0.05], [0.95, 0.05], [0.95, 0.95], [0.58, 0.95], cTop, cTop, cTop, cTop, [0, 1, 0]);
    }

    var boutiques = createBoutiqueBatcher(THREE, tex);
    var cWallTop = [1, 1, 1], cWallBot = [0.82, 0.81, 0.84];
    var cRoadEdge = [0.90, 0.89, 0.91], cRoadMid = [1, 1, 1];

    for (var i = 0; i < N; i++) {
      var fr0 = samples[i], fr1 = samples[(i + 1) % N];
      var sec0 = normSec(fr0.sec);
      // Increasing v forward -> Canvas UP (v=1 in Three.js flipY=true) points FORWARD along track!
      var v0 = i * 0.14, v1 = (i + 1) * 0.14;
      var isStartBand = i === startIdx;
      var isAlley = sec0 === 'alley_start' || sec0 === 'alley_curve';
      var roadTarget = isStartBand ? bStartRoad : isAlley ? bRoadAlley : bRoadConcrete;

      for (var cs = 0; cs < 8; cs++) {
        var uA = -1 + (cs * 2) / 8, uB = -1 + ((cs + 1) * 2) / 8;
        var vS0 = isStartBand ? 0 : v0;
        var vS1 = isStartBand ? 1 : v1;
        var roadN = [(fr0.ux + fr1.ux) * 0.5, (fr0.uy + fr1.uy) * 0.5, (fr0.uz + fr1.uz) * 0.5];
        pushQuadBuilder(
          roadTarget,
          slicePoint(fr0, uA), slicePoint(fr0, uB), slicePoint(fr1, uB), slicePoint(fr1, uA),
          [cs / 8, vS0], [(cs + 1) / 8, vS0], [(cs + 1) / 8, vS1], [cs / 8, vS1],
          cs === 0 ? cRoadEdge : cRoadMid,
          cs === 7 ? cRoadEdge : cRoadMid,
          cs === 7 ? cRoadEdge : cRoadMid,
          cs === 0 ? cRoadEdge : cRoadMid,
          roadN
        );
      }

      // Highlighted yellow-white continuous sloped launch curb strips STRICTLY OUTSIDE drivable lane on jump ramp!
      if (jumpIdx >= 0 && circDist(i, jumpIdx, N) <= 2) {
        var jIsStart = i === (jumpIdx - 2 + N) % N;
        var jIsEnd = i === (jumpIdx + 2) % N;
        var jH0 = jIsStart ? 0.06 : 0.30;
        var jH1 = jIsEnd ? 0.06 : 0.30;
        var jColTop = i % 2 === 0 ? [1.0, 0.84, 0.16] : [0.96, 0.96, 0.98];
        var jColBot = [jColTop[0] * 0.82, jColTop[1] * 0.82, jColTop[2] * 0.84];
        for (var jSide = -1; jSide <= 1; jSide += 2) {
          var jIn0 = jSide * (fr0.hw + 0.12), jIn1 = jSide * (fr1.hw + 0.12);
          var jIt0 = jSide * (fr0.hw + 0.16), jIt1 = jSide * (fr1.hw + 0.16);
          var jOt0 = jSide * (fr0.hw + 0.78), jOt1 = jSide * (fr1.hw + 0.78);
          var jOb0 = jSide * (fr0.hw + 0.82), jOb1 = jSide * (fr1.hw + 0.82);
          var jib0 = [fr0.x + fr0.rx * jIn0, fr0.y, fr0.z + fr0.rz * jIn0];
          var jib1 = [fr1.x + fr1.rx * jIn1, fr1.y, fr1.z + fr1.rz * jIn1];
          var jit0 = [fr0.x + fr0.rx * jIt0, fr0.y + jH0, fr0.z + fr0.rz * jIt0];
          var jit1 = [fr1.x + fr1.rx * jIt1, fr1.y + jH1, fr1.z + fr1.rz * jIt1];
          var jot0 = [fr0.x + fr0.rx * jOt0, fr0.y + jH0, fr0.z + fr0.rz * jOt0];
          var jot1 = [fr1.x + fr1.rx * jOt1, fr1.y + jH1, fr1.z + fr1.rz * jOt1];
          var job0 = [fr0.x + fr0.rx * jOb0, fr0.y, fr0.z + fr0.rz * jOb0];
          var job1 = [fr1.x + fr1.rx * jOb1, fr1.y, fr1.z + fr1.rz * jOb1];
          if (jSide < 0) {
            pushQuadBuilder(bColor, jot0, jit0, jit1, jot1, [0, 0], [1, 0], [1, 1], [0, 1], jColTop, jColTop, jColTop, jColTop);
            pushQuadBuilder(bColor, jib0, jib1, jit1, jit0, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            pushQuadBuilder(bColor, job1, job0, jot0, jot1, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            if (jIsStart) pushQuadBuilder(bColor, job0, jib0, jit0, jot0, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            if (jIsEnd) pushQuadBuilder(bColor, jib1, job1, jot1, jit1, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
          } else {
            pushQuadBuilder(bColor, jit0, jot0, jot1, jit1, [0, 0], [1, 0], [1, 1], [0, 1], jColTop, jColTop, jColTop, jColTop);
            pushQuadBuilder(bColor, jib1, jib0, jit0, jit1, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            pushQuadBuilder(bColor, job0, job1, jot1, jot0, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            if (jIsStart) pushQuadBuilder(bColor, jib0, job0, jot0, jit0, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
            if (jIsEnd) pushQuadBuilder(bColor, job1, jib1, jit1, jot1, [0, 0], [1, 0], [1, 1], [0, 1], jColBot, jColBot, jColTop, jColTop);
          }
        }
      }

      // 4. Continuous Side Architecture per Section
      if (isAlley) {
        for (var aSide = -1; aSide <= 1; aSide += 2) {
          var ae0 = slicePoint(fr0, aSide), ae1 = slicePoint(fr1, aSide);
          var st0 = [ae0[0], ae0[1] + 0.34, ae0[2]], st1 = [ae1[0], ae1[1] + 0.34, ae1[2]];
          var so0 = [ae0[0] + fr0.rx * aSide * 5.2, ae0[1] + 0.34, ae0[2] + fr0.rz * aSide * 5.2];
          var so1 = [ae1[0] + fr1.rx * aSide * 5.2, ae1[1] + 0.34, ae1[2] + fr1.rz * aSide * 5.2];
          var cT = [0.90, 0.87, 0.82], cB = [0.66, 0.63, 0.59];
          if (aSide < 0) {
            // Left curb riser faces +Right; sidewalk top faces +Up
            pushQuadBuilder(bColor, ae0, ae1, st1, st0, [0, 0], [1, 0], [1, 1], [0, 1], cB, cB, cT, cT);
            pushQuadBuilder(bSidewalk, so0, st0, st1, so1, [0, v0 * 2.2], [1.6, v0 * 2.2], [1.6, v1 * 2.2], [0, v1 * 2.2], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [0, 1, 0]);
          } else {
            // Right curb riser faces -Right; sidewalk top faces +Up
            pushQuadBuilder(bColor, ae1, ae0, st0, st1, [0, 0], [1, 0], [1, 1], [0, 1], cB, cB, cT, cT);
            pushQuadBuilder(bSidewalk, st0, so0, so1, st1, [0, v0 * 2.2], [1.6, v0 * 2.2], [1.6, v1 * 2.2], [0, v1 * 2.2], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [0, 1, 0]);
          }
        }
      } else if (sec0 === 'twin_bridge') {
        for (var bSide = -1; bSide <= 1; bSide += 2) {
          var be0 = slicePoint(fr0, bSide), be1 = slicePoint(fr1, bSide);
          var bd0 = [be0[0], be0[1] - 1.45, be0[2]], bd1 = [be1[0], be1[1] - 1.45, be1[2]];
          if (bSide < 0) pushQuadBuilder(bColor, bd1, bd0, be0, be1, [0, 0], [1, 0], [1, 1], [0, 1], [0.54, 0.53, 0.51], [0.54, 0.53, 0.51], [0.64, 0.62, 0.59], [0.64, 0.62, 0.59]);
          else pushQuadBuilder(bColor, bd0, bd1, be1, be0, [0, 0], [1, 0], [1, 1], [0, 1], [0.54, 0.53, 0.51], [0.54, 0.53, 0.51], [0.64, 0.62, 0.59], [0.64, 0.62, 0.59]);
        }
      } else if (sec0 === 'construction_jump') {
        // Continuous concrete shoulder [hw..hw+1.25m] + Yellow Corrugated Hoarding + Chainlink Wire Mesh! (concept_03!)
        var cShldW = 1.25;
        var hoardH = 3.25, wireH = 2.45;
        var uT0 = i * 0.42, uT1 = (i + 1) * 0.42, wT0 = i * 1.22, wT1 = (i + 1) * 1.22;
        var inFactoryGate = i === factoryGateIdx || i === (factoryGateIdx - 1 + N) % N;
        var cShldCol = [0.76, 0.74, 0.70];
        var cEmbTop = [0.64, 0.62, 0.58], cEmbBot = [0.48, 0.47, 0.44];
        for (var cSide = -1; cSide <= 1; cSide += 2) {
          var ce0 = slicePoint(fr0, cSide), ce1 = slicePoint(fr1, cSide);
          var hb0 = [ce0[0] + fr0.rx * cSide * cShldW, ce0[1], ce0[2] + fr0.rz * cSide * cShldW];
          var hb1 = [ce1[0] + fr1.rx * cSide * cShldW, ce1[1], ce1[2] + fr1.rz * cSide * cShldW];
          var emb0 = [hb0[0], hb0[1] - 4.6, hb0[2]], emb1 = [hb1[0], hb1[1] - 4.6, hb1[2]];
          if (cSide < 0) {
            pushQuadBuilder(bColor, hb0, ce0, ce1, hb1, [0, 0], [1, 0], [1, 1], [0, 1], cShldCol, cShldCol, cShldCol, cShldCol, [0, 1, 0]);
            pushQuadBuilder(bColor, emb1, emb0, hb0, hb1, [0, 0], [1, 0], [1, 1], [0, 1], cEmbBot, cEmbBot, cEmbTop, cEmbTop);
          } else {
            pushQuadBuilder(bColor, ce0, hb0, hb1, ce1, [0, 0], [1, 0], [1, 1], [0, 1], cShldCol, cShldCol, cShldCol, cShldCol, [0, 1, 0]);
            pushQuadBuilder(bColor, emb0, emb1, hb1, hb0, [0, 0], [1, 0], [1, 1], [0, 1], cEmbBot, cEmbBot, cEmbTop, cEmbTop);
          }
          if (!inFactoryGate) {
            var ht0 = [hb0[0], hb0[1] + hoardH, hb0[2]], ht1 = [hb1[0], hb1[1] + hoardH, hb1[2]];
            var wt0 = [ht0[0], ht0[1] + wireH, ht0[2]], wt1 = [ht1[0], ht1[1] + wireH, ht1[2]];
            var cap0 = [ht0[0] + fr0.rx * cSide * 0.45, ht0[1], ht0[2] + fr0.rz * cSide * 0.45];
            var cap1 = [ht1[0] + fr1.rx * cSide * 0.45, ht1[1], ht1[2] + fr1.rz * cSide * 0.45];
            if (cSide < 0) {
              // Left wall faces +Right (toward road): bottom v=0, top v=1!
              pushQuadBuilder(bHoard, hb0, hb1, ht1, ht0, [uT0, 0], [uT1, 0], [uT1, 1], [uT0, 1], cWallBot, cWallBot, cWallTop, cWallTop);
              pushQuadBuilder(bColor, cap0, ht0, ht1, cap1, [0, 0], [1, 0], [1, 1], [0, 1], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0, 1, 0]);
              pushQuadBuilder(bWireFence, ht0, ht1, wt1, wt0, [wT0, 0], [wT1, 0], [wT1, 1], [wT0, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]);
            } else {
              // Right wall faces -Right (toward road): bottom v=0, top v=1!
              pushQuadBuilder(bHoard, hb1, hb0, ht0, ht1, [uT1, 0], [uT0, 0], [uT0, 1], [uT1, 1], cWallBot, cWallBot, cWallTop, cWallTop);
              pushQuadBuilder(bColor, ht0, cap0, cap1, ht1, [0, 0], [1, 0], [1, 1], [0, 1], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0.58, 0.62, 0.66], [0, 1, 0]);
              pushQuadBuilder(bWireFence, ht1, ht0, wt0, wt1, [wT1, 0], [wT0, 0], [wT0, 1], [wT1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]);
            }
            if (i % 3 === 0 && circDist(i, factoryGateIdx, N) > 1) {
              pushOrientedBoxBuilder(
                bColor,
                hb0[0] + fr0.rx * cSide * 0.08, hb0[1] + (hoardH + wireH) * 0.5, hb0[2] + fr0.rz * cSide * 0.08,
                fr0.rx, fr0.rz, fr0.tx, fr0.tz, 0.22, hoardH + wireH + 0.08, 0.22, [0.34, 0.39, 0.46], 1
              );
            }
          }
        }
      } else if (sec0 === 'port_pipes') {
        // Right side: Concrete Plinth + Tall Concrete 3-Pipe Industrial Wall with Verdigris Copper Coping! (concept_04!)
        var re0 = slicePoint(fr0, 1), re1 = slicePoint(fr1, 1);
        var pt0 = [re0[0], re0[1] + 0.38, re0[2]], pt1 = [re1[0], re1[1] + 0.38, re1[2]];
        var po0 = [re0[0] + fr0.rx * 5.15, re0[1] + 0.38, re0[2] + fr0.rz * 5.15];
        var po1 = [re1[0] + fr1.rx * 5.15, re1[1] + 0.38, re1[2] + fr1.rz * 5.15];
        pushQuadBuilder(bColor, re1, re0, pt0, pt1, [0, 0], [1, 0], [1, 1], [0, 1], [0.66, 0.64, 0.60], [0.66, 0.64, 0.60], [0.88, 0.86, 0.82], [0.88, 0.86, 0.82]);
        pushQuadBuilder(bColor, pt0, po0, po1, pt1, [0, 0], [1, 0], [1, 1], [0, 1], [0.84, 0.82, 0.77], [0.84, 0.82, 0.77], [0.84, 0.82, 0.77], [0.84, 0.82, 0.77], [0, 1, 0]);

        var nearBridgeEnd = false;
        for (var nbd = 1; nbd <= 5; nbd++) if (normSec(samples[(i + nbd) % N].sec) === 'twin_bridge') { nearBridgeEnd = true; break; }
        if (!nearBridgeEnd) {
          var pwt0 = [po0[0], po0[1] + 10.8, po0[2]], pwt1 = [po1[0], po1[1] + 10.8, po1[2]];
          var pwr0 = [pwt0[0] + fr0.rx * 8.5, pwt0[1], pwt0[2] + fr0.rz * 8.5];
          var pwr1 = [pwt1[0] + fr1.rx * 8.5, pwt1[1], pwt1[2] + fr1.rz * 8.5];
          var pwu0 = i * 0.28, pwu1 = (i + 1) * 0.28;
          // Right wall faces -Right (toward road): bottom v=0, top v=1!
          pushQuadBuilder(bPipeWall, po1, po0, pwt0, pwt1, [pwu1, 0], [pwu0, 0], [pwu0, 1], [pwu1, 1], cWallBot, cWallBot, cWallTop, cWallTop);
          pushQuadBuilder(bColor, pwt0, pwr0, pwr1, pwt1, [0, 0], [1, 0], [1, 1], [0, 1], [0.76, 0.75, 0.72], [0.76, 0.75, 0.72], [0.76, 0.75, 0.72], [0.76, 0.75, 0.72], [0, 1, 0]);
        }

        // Left side: Low Black-Yellow Chevron Curb Bumper in front of Stacked Shipping Containers!
        var le0 = slicePoint(fr0, -1), le1 = slicePoint(fr1, -1);
        var lt0 = [le0[0] - fr0.rx * 0.25, le0[1] + 0.92, le0[2] - fr0.rz * 0.25];
        var lt1 = [le1[0] - fr1.rx * 0.25, le1[1] + 0.92, le1[2] - fr1.rz * 0.25];
        var lo0 = [lt0[0] - fr0.rx * 0.85, lt0[1], lt0[2] - fr0.rz * 0.85];
        var lo1 = [lt1[0] - fr1.rx * 0.85, lt1[1], lt1[2] - fr1.rz * 0.85];
        var chC = i % 2 === 0 ? [0.95, 0.76, 0.14] : [0.16, 0.18, 0.22];
        var chB = [chC[0] * 0.78, chC[1] * 0.78, chC[2] * 0.78];
        pushQuadBuilder(bColor, le0, le1, lt1, lt0, [0, 0], [1, 0], [1, 1], [0, 1], chB, chB, chC, chC);
        pushQuadBuilder(bColor, lo0, lt0, lt1, lo1, [0, 0], [1, 0], [1, 1], [0, 1], [0.74, 0.72, 0.68], [0.74, 0.72, 0.68], [0.74, 0.72, 0.68], [0.74, 0.72, 0.68], [0, 1, 0]);
      } else {
        // Yard Hairpin Concrete Shoulder [hw..hw+1.25m] + Graffiti Retaining Walls + Handrails
        var yT0 = i * 0.45, yT1 = (i + 1) * 0.45;
        var yShldW = 1.25;
        var yShldCol = [0.78, 0.76, 0.72];
        for (var ySide = -1; ySide <= 1; ySide += 2) {
          var ye0 = slicePoint(fr0, ySide), ye1 = slicePoint(fr1, ySide);
          var yb0 = [ye0[0] + fr0.rx * ySide * yShldW, ye0[1], ye0[2] + fr0.rz * ySide * yShldW];
          var yb1 = [ye1[0] + fr1.rx * ySide * yShldW, ye1[1], ye1[2] + fr1.rz * ySide * yShldW];
          var yt0 = [yb0[0], yb0[1] + 3.85, yb0[2]], yt1 = [yb1[0], yb1[1] + 3.85, yb1[2]];
          var yo0 = [yb0[0] + fr0.rx * ySide * 1.15, yb0[1] + 3.85, yb0[2] + fr0.rz * ySide * 1.15];
          var yo1 = [yb1[0] + fr1.rx * ySide * 1.15, yb1[1] + 3.85, yb1[2] + fr1.rz * ySide * 1.15];
          if (ySide < 0) {
            pushQuadBuilder(bColor, yb0, ye0, ye1, yb1, [0, 0], [1, 0], [1, 1], [0, 1], yShldCol, yShldCol, yShldCol, yShldCol, [0, 1, 0]);
            pushQuadBuilder(bYardWall, yb0, yb1, yt1, yt0, [yT0, 0], [yT1, 0], [yT1, 1], [yT0, 1], cWallBot, cWallBot, cWallTop, cWallTop);
            pushQuadBuilder(bColor, yo0, yt0, yt1, yo1, [0, 0], [1, 0], [1, 1], [0, 1], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0, 1, 0]);
          } else {
            pushQuadBuilder(bColor, ye0, yb0, yb1, ye1, [0, 0], [1, 0], [1, 1], [0, 1], yShldCol, yShldCol, yShldCol, yShldCol, [0, 1, 0]);
            pushQuadBuilder(bYardWall, yb1, yb0, yt0, yt1, [yT1, 0], [yT0, 0], [yT0, 1], [yT1, 1], cWallBot, cWallBot, cWallTop, cWallTop);
            pushQuadBuilder(bColor, yt0, yo0, yo1, yt1, [0, 0], [1, 0], [1, 1], [0, 1], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0.84, 0.82, 0.78], [0, 1, 0]);
          }
          var r0 = [yb0[0] + fr0.rx * ySide * 0.22, yb0[1] + 4.90, yb0[2] + fr0.rz * ySide * 0.22];
          var r1 = [yb1[0] + fr1.rx * ySide * 0.22, yb1[1] + 4.90, yb1[2] + fr1.rz * ySide * 0.22];
          pushOrientedBoxBuilder(
            bColor,
            (r0[0] + r1[0]) * 0.5, (r0[1] + r1[1]) * 0.5, (r0[2] + r1[2]) * 0.5,
            fr0.rx, fr0.rz, fr0.tx, fr0.tz, 0.14, 0.14, track.stepLen * 1.02, [0.54, 0.62, 0.68], 1
          );
          if (i % 3 === 0) {
            pushOrientedBoxBuilder(bColor, r0[0], yb0[1] + 4.41, r0[2], fr0.rx, fr0.rz, fr0.tx, fr0.tz, 0.16, 1.18, 0.16, [0.46, 0.54, 0.60], 1);
          }
        }
      }

      // 5. True 3D UV-Mapped European Old-Street Cat Boutique Buildings along BOTH sides of Alley!
      if (isAlley && i % 4 === 0 && circDist(i, startIdx, N) > 1 && circDist(i, archIdx, N) > 1) {
        var nearArch = circDist(i, archIdx, N) === 2;
        var bScaleX = nearArch ? 0.88 : 1.04;
        for (var sSide = -1; sSide <= 1; sSide += 2) {
          var isCafe = ((i / 4) + (sSide > 0 ? 1 : 0)) % 2 === 0;
          var distOut = fr0.hw + 8.35; // front facade at hw + 4.65m right along sidewalk edge, awning projects cleanly over sidewalk!
          // Building local +Z faces toward the road!
          // With rotation.y = -yaw: local +Z = (-sin(yaw), 0, cos(yaw)).
          // For left side (sSide = -1), we want +Z to point +Right = (cos(fr.yaw), 0, sin(fr.yaw)) -> yaw = fr.yaw - PI/2!
          // For right side (sSide = +1), we want +Z to point -Right = (-cos(fr.yaw), 0, -sin(fr.yaw)) -> yaw = fr.yaw + PI/2!
          var bYaw = fr0.yaw + (sSide < 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
          var hasNeon = ((i / 4 + (sSide > 0 ? 1 : 0)) % 2 === 0);
          var signIdx = hasNeon ? ((Math.floor(i / 4) + (sSide > 0 ? 2 : 0)) % 4) : -1;
          var hScale = 1.0 + (((i * 3 + (sSide > 0 ? 2 : 0)) % 3) - 1) * 0.06;
          boutiques.addBoutique(
            isCafe, (i / 4) + (sSide > 0 ? 1 : 0), signIdx,
            fr0.x + fr0.rx * sSide * distOut, fr0.y + 0.34, fr0.z + fr0.rz * sSide * distOut,
            bYaw, bScaleX, hScale, 1.0
          );
        }
      }

      // 6. Stacked Corrugated Cat-Paw Shipping Containers along Left of `port_pipes`! (exact concept_04!)
      if (sec0 === 'port_pipes' && i % 5 === 1) {
        var cColor = Math.floor(i / 5) % 3, cDistL = fr0.hw + 3.65;
        pushContainerUnit(bContainers[cColor], fr0.x - fr0.rx * cDistL, fr0.y, fr0.z - fr0.rz * cDistL, fr0.rx, fr0.rz, fr0.tx, fr0.tz, 4.4, 3.85, 11.8);
        if (Math.floor(i / 5) % 2 === 1) {
          pushContainerUnit(bContainers[(cColor + 2) % 3], fr0.x - fr0.rx * (cDistL + 0.35), fr0.y + 3.85, fr0.z - fr0.rz * (cDistL + 0.35), fr0.rx, fr0.rz, fr0.tx, fr0.tz, 4.3, 3.75, 11.4);
        }
      }

      // 2-High Orange-over-Teal Container Stack on Right right before Twin Bridge! (exact concept_04!)
      if (sec0 === 'port_pipes' && normSec(samples[(i + 3) % N].sec) === 'twin_bridge' && normSec(samples[(i + 2) % N].sec) !== 'twin_bridge') {
        var cDistR = fr0.hw + 4.4;
        pushContainerUnit(bContainers[0], fr0.x + fr0.rx * cDistR, fr0.y, fr0.z + fr0.rz * cDistR, fr0.rx, fr0.rz, fr0.tx, fr0.tz, 4.6, 3.9, 12.0);
        pushContainerUnit(bContainers[2], fr0.x + fr0.rx * cDistR, fr0.y + 3.9, fr0.z + fr0.rz * cDistR, fr0.rx, fr0.rz, fr0.tx, fr0.tz, 4.5, 3.8, 11.8);
      }

      // Red-White Chevron Arrow Crash Barriers on Outer Curves (strictly outside road & never overlapping port_pipes bumper)!
      if (sec0 !== 'twin_bridge' && Math.abs(fr0.curvature) > (sec0 === 'yard_u' ? 0.0055 : 0.0095) && i % 2 === 0) {
        var outerS = fr0.curvature > 0 ? -1 : 1;
        if (!(sec0 === 'port_pipes' && outerS < 0)) {
          var cbDist = fr0.hw + (isAlley ? 0.68 : 0.65);
          var cbY = isAlley ? fr0.y + 0.34 : fr0.y;
          addScultaProp('chevronBarrier', fr0.x + fr0.rx * outerS * cbDist, cbY, fr0.z + fr0.rz * outerS * cbDist, fr0.yaw + (outerS < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 1.24, 1.15, 1.15, true);
        }
      }

      // Vintage Curved Cat-Ear Streetlamps along Alley & Yard
      if ((isAlley || sec0 === 'yard_u') && i % 7 === 3 && circDist(i, archIdx, N) > 2) {
        for (var lSide = -1; lSide <= 1; lSide += 2) {
          var lDist = fr0.hw + (isAlley ? 0.92 : 1.82);
          addScultaProp('lamp', fr0.x + fr0.rx * lSide * lDist, fr0.y + (isAlley ? 0.34 : 3.85), fr0.z + fr0.rz * lSide * lDist, fr0.yaw + (lSide < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 1.15, 1.15, 1.15, true);
        }
      }

      // Wooden Crates, Oil Drums & Trees
      if (isAlley && i % 10 === 5 && circDist(i, archIdx, N) > 2) {
        var crS = i % 20 === 5 ? -1 : 1, crD = fr0.hw + 1.68;
        addScultaProp('crates', fr0.x + fr0.rx * crS * crD, fr0.y + 0.34, fr0.z + fr0.rz * crS * crD, fr0.yaw + crS * 0.4, 1.06, 1.06, 1.06, true);
      }
      if ((sec0 === 'yard_u' && i % 6 === 2) || (isAlley && i % 11 === 2)) {
        var tS = i % 2 === 0 ? -1 : 1, tD = fr0.hw + (isAlley ? 15.8 : 5.8), tSc = 1.45 + ((i * 7) % 5) * 0.16;
        addScultaProp('tree', fr0.x + fr0.rx * tS * tD, fr0.y, fr0.z + fr0.rz * tS * tD, i * 1.1, tSc, tSc, tSc, true);
      }
    }

    boutiques.finalizeInto(worldGroup);

    // 7. ALL 6 ICONIC HERO LANDMARKS!

    // LANDMARK 1: Curved Green-Yellow Cat-Ear Archway (`greenArch`) + Double-Sided Nano Banana `bannerArch` (`concept_02`!)
    var archFr = samples[archIdx];
    var archSx = (archFr.hw + 0.72) / 8.23, archSy = 1.24, archSz = 1.24;
    var archMesh = addScultaProp('greenArch', archFr.x, archFr.y, archFr.z, archFr.yaw, archSx, archSy, archSz, true);
    if (archMesh) {
      var archBannerMat = new THREE.MeshStandardMaterial({
        map: tex.bannerArchTex,
        emissiveMap: tex.bannerArchTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.14,
        roughness: 0.48,
        metalness: 0.08,
      });
      var abGeo = new THREE.PlaneGeometry(13.3, 2.52);
      var abFront = new THREE.Mesh(abGeo, archBannerMat);
      abFront.position.set(0, 6.85, 0.25);
      abFront.castShadow = true;
      archMesh.add(abFront);
      var abBack = new THREE.Mesh(abGeo, archBannerMat);
      abBack.position.set(0, 6.85, -0.25);
      abBack.rotation.y = Math.PI;
      abBack.castShadow = true;
      archMesh.add(abBack);
    }

    // LANDMARK 2: Factory Overpass Gate (`factoryGate`) + Double-Sided Nano Banana `bannerFactory` + 2x Tower `crane`s (`concept_03`!)
    var gateFr = samples[factoryGateIdx];
    var gateSx = (gateFr.hw + 0.72) / 9.07, gateSy = 1.26, gateSz = 1.24;
    var gateMesh = addScultaProp('factoryGate', gateFr.x, gateFr.y, gateFr.z, gateFr.yaw, gateSx, gateSy, gateSz, true);
    if (gateMesh) {
      var facBannerMat = new THREE.MeshStandardMaterial({
        map: tex.bannerFactoryTex,
        emissiveMap: tex.bannerFactoryTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.12,
        roughness: 0.50,
        metalness: 0.06,
      });
      var fbGeo = new THREE.PlaneGeometry(10.42, 3.22);
      var fbFront = new THREE.Mesh(fbGeo, facBannerMat);
      fbFront.position.set(0, 8.25, 3.09);
      fbFront.castShadow = true;
      gateMesh.add(fbFront);
      var fbBack = new THREE.Mesh(fbGeo, facBannerMat);
      fbBack.position.set(0, 8.25, -3.09);
      fbBack.rotation.y = Math.PI;
      fbBack.castShadow = true;
      gateMesh.add(fbBack);
    }
    if (secConst.length > 0) {
      var crFrA = samples[secConst[Math.floor(secConst.length * 0.24)]];
      var crFrB = samples[secConst[Math.floor(secConst.length * 0.66)]];
      addScultaProp('crane', crFrA.x - crFrA.rx * (crFrA.hw + 14.5), crFrA.y - 0.5, crFrA.z - crFrA.rz * (crFrA.hw + 14.5), crFrA.yaw + 0.42, 1.32, 1.32, 1.32, true);
      addScultaProp('crane', crFrB.x + crFrB.rx * (crFrB.hw + 15.5), crFrB.y - 0.5, crFrB.z + crFrB.rz * (crFrB.hw + 15.5), crFrB.yaw - 2.35, 1.36, 1.36, 1.36, true);
    }

    // LANDMARK 3: Giant Cat-Hub `ferrisWheel` towering behind `yard_u` Hairpin!
    if (secYard.length > 0) {
      var fwFr = samples[secYard[Math.floor(secYard.length * 0.52)]];
      var fwSide = fwFr.curvature >= 0 ? -1 : 1, fwDist = fwFr.hw + 36.0;
      addScultaProp('ferrisWheel', fwFr.x + fwFr.rx * fwSide * fwDist, fwFr.y - 1.0, fwFr.z + fwFr.rz * fwSide * fwDist, fwFr.yaw + (fwSide < 0 ? 0.45 : -0.45), 1.48, 1.48, 1.48, true);
    }

    // LANDMARK 4: 3x Giant Smooth 32-Segment Procedural Curved Steel Pipes + Cat-Ear Bolted Collars! (`concept_04`!)
    var pipesGrp = buildPortPipesLandmark(THREE, samples, pipeWallIndices, N);
    if (pipesGrp) worldGroup.add(pipesGrp);

    // LANDMARK 5: Buttery-Smooth 48-Segment Procedural Three.js Twin Parabolic Golden Cat-Ear Steel X-Truss Bridge! (`concept_04`!)
    var bridgeGrp = buildGoldenCatBridge(THREE, samples, secBridge, brInfo);
    if (bridgeGrp) worldGroup.add(bridgeGrp);

    // 8. Distant Sunlit Pastel Mediterranean/Port Hillside Skyline
    var bnd = track.bounds || { minX: -120, maxX: 380, minZ: -280, maxZ: 340 };
    var midX = (bnd.minX + bnd.maxX) * 0.5, midZ = (bnd.minZ + bnd.maxZ) * 0.5;
    var radX = Math.max(240, (bnd.maxX - bnd.minX) * 0.68 + 135);
    var radZ = Math.max(240, (bnd.maxZ - bnd.minZ) * 0.68 + 135);
    var skyPal = [[1, 0.96, 0.90], [0.95, 0.97, 1], [1, 0.92, 0.86], [0.94, 0.99, 0.96]];
    for (var sk = 0; sk < 14; sk++) {
      var ang = (sk / 14) * TAU + 0.22;
      var sx2 = midX + Math.cos(ang) * radX, sz2 = midZ + Math.sin(ang) * radZ;
      var bw = 38 + (sk % 3) * 10, bh = 58 + ((sk * 7) % 5) * 12, bd = 36 + ((sk + 1) % 3) * 8, sc = skyPal[sk % 4];
      pushOrientedBoxBuilder(bSkyline, sx2, groundBaseY + bh * 0.5, sz2, 1, 0, 0, -1, bw, bh, bd, sc, 2);
      pushOrientedBoxBuilder(bSkyline, sx2, groundBaseY + bh + 6, sz2, 1, 0, 0, -1, bw * 0.62, 12, bd * 0.62, sc, 1);
    }

    // 9. Upload Merged Static World PBR Meshes with Sobel Normal Maps & Shadows!
    var roadAlleyMat = new THREE.MeshStandardMaterial({
      color: 0x8e8a83,
      map: tex.roadAlleyTex,
      normalMap: tex.roadAlleyNorm,
      normalScale: new THREE.Vector2(0.84, 0.84),
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.26,
    });
    var roadConcMat = new THREE.MeshStandardMaterial({
      color: 0xc2bab0,
      map: tex.roadConcTex,
      normalMap: tex.roadConcNorm,
      normalScale: new THREE.Vector2(0.74, 0.74),
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: 0.22,
    });
    var startRoadMat = new THREE.MeshStandardMaterial({
      color: 0xa49f98,
      map: tex.startRoadTex,
      normalMap: tex.startRoadNorm,
      normalScale: new THREE.Vector2(0.68, 0.68),
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.05,
      envMapIntensity: 0.30,
    });
    var sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0xd6cfc4,
      map: tex.cobbleTex,
      normalMap: tex.cobbleNorm,
      normalScale: new THREE.Vector2(0.92, 0.92),
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });
    var hoardMat = new THREE.MeshStandardMaterial({
      map: tex.hoardTex,
      normalMap: tex.hoardNorm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.28,
      envMapIntensity: 0.52,
    });
    var wireMat = new THREE.MeshStandardMaterial({
      map: tex.wireTex,
      alphaTest: 0.38,
      roughness: 0.36,
      metalness: 0.65,
      side: THREE.DoubleSide,
    });
    var pipeWallMat = new THREE.MeshStandardMaterial({
      color: 0xd2cbc0,
      map: tex.pipeWallTex,
      normalMap: tex.pipeWallNorm,
      normalScale: new THREE.Vector2(0.88, 0.88),
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.06,
      envMapIntensity: 0.32,
    });
    var yardWallMat = new THREE.MeshStandardMaterial({
      color: 0xd0c9be,
      map: tex.yardWallTex,
      normalMap: tex.yardWallNorm,
      normalScale: new THREE.Vector2(0.80, 0.80),
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });
    var containerMats = tex.containerTexList.map(function (cTex) {
      return new THREE.MeshStandardMaterial({
        map: cTex,
        normalMap: tex.containerNorm,
        normalScale: new THREE.Vector2(1.02, 1.02),
        vertexColors: true,
        roughness: 0.54,
        metalness: 0.34,
        envMapIntensity: 0.56,
      });
    });
    var colorMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.05,
      envMapIntensity: 0.28,
    });
    var skylineMat = new THREE.MeshStandardMaterial({
      map: tex.skylineTex,
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02,
      envMapIntensity: 0.24,
    });
    var waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x1698c4,
      map: tex.waterDiffTex,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.28,
      clearcoatRoughness: 0.22,
      normalMap: tex.waterNormalTex,
      normalScale: new THREE.Vector2(0.88, 0.88),
      envMapIntensity: 0.36,
    });

    function addBuilt(b, mat, castShad, recvShad) {
      var m = finalizeBuilderMesh(THREE, b, mat, castShad, recvShad);
      if (m) worldGroup.add(m);
      return m;
    }

    addBuilt(bRoadAlley, roadAlleyMat, false, true);
    addBuilt(bRoadConcrete, roadConcMat, false, true);
    addBuilt(bStartRoad, startRoadMat, false, true);
    addBuilt(bSidewalk, sidewalkMat, false, true);
    addBuilt(bHoard, hoardMat, true, true);
    addBuilt(bWireFence, wireMat, false, false);
    addBuilt(bPipeWall, pipeWallMat, true, true);
    addBuilt(bYardWall, yardWallMat, true, true);
    for (var cm = 0; cm < 3; cm++) addBuilt(bContainers[cm], containerMats[cm], true, true);
    addBuilt(bColor, colorMat, true, true);
    addBuilt(bSkyline, skylineMat, false, false);
    addBuilt(bWater, waterMat, false, true);
    return {
      group: worldGroup,
      theme: {
        skyKey: 'sky',
        bgHex: 0x52a8f6,
        bgIntensity: 0.98,
        envIntensity: 0.48,
        fogHex: 0x8bc6f2,
        fogDensity: 0.00054,
        hemiSky: 0x78b8fa,
        hemiGround: 0x624630,
        hemiIntensity: 0.46,
        sunHex: 0xffefc4,
        sunIntensity: 3.15,
        sunDir: [SUN_X, SUN_Y, SUN_Z],
        exposure: 0.95,
        bloomStrength: 0.17,
        bloomRadius: 0.24,
        bloomThreshold: 1.38,
      },
      animate: null,
    };
  }

  /* --------------------------------------------------- Universal Custom Drivers (3D Human + 3D Avatar Cutout) */

  function buildHumanDriverRig(THREE) {
    var grp = new THREE.Group();
    grp.visible = false;

    var skinMat = new THREE.MeshPhysicalMaterial({ color: 0xffdfc8, roughness: 0.62, metalness: 0.0, sheen: 0.35, sheenColor: new THREE.Color(0xffeae0) });
    var hairMat = new THREE.MeshPhysicalMaterial({ color: 0xff6b9d, roughness: 0.44, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.28 });
    var suitMat = new THREE.MeshPhysicalMaterial({ color: 0x1b2438, roughness: 0.38, metalness: 0.28, clearcoat: 0.40 });
    var accentMat = new THREE.MeshStandardMaterial({ color: 0xffc832, metalness: 0.85, roughness: 0.20 });
    var gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.46, metalness: 0.04 });
    var scarfMat = new THREE.MeshPhysicalMaterial({ color: 0xe62028, roughness: 0.56, sheen: 0.65, sheenColor: new THREE.Color(0xff8086) });
    var visorMat = new THREE.MeshPhysicalMaterial({ color: 0x26c6ff, metalness: 0.45, roughness: 0.08, clearcoat: 1.0 });
    var eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a2644, roughness: 0.12 });
    var hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var blushMat = new THREE.MeshBasicMaterial({ color: 0xff8ea4, transparent: true, opacity: 0.55 });

    function addM(geo, mat, px, py, pz, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(px || 0, py || 0, pz || 0);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy !== undefined ? sy : sx, sz !== undefined ? sz : sx);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
      return m;
    }

    // Racing Jacket Torso + Collar + Golden Cat-Paw Back Crest + Arms Gripping Wheel
    addM(new THREE.CylinderGeometry(0.32, 0.38, 0.66, 18), suitMat, 0, 0.96, 0.14);
    addM(new THREE.CylinderGeometry(0.24, 0.29, 0.14, 16), accentMat, 0, 1.30, 0.13);
    addM(new THREE.CircleGeometry(0.14, 16), accentMat, 0, 1.02, 0.50);
    // Left & Right Sleeves reaching forward to steering wheel (-Z)
    addM(new THREE.CapsuleGeometry(0.11, 0.44, 8, 12), suitMat, -0.34, 1.04, -0.14, 1.25, 0, 0.24);
    addM(new THREE.CapsuleGeometry(0.11, 0.44, 8, 12), suitMat,  0.34, 1.04, -0.14, 1.25, 0, -0.24);
    addM(new THREE.SphereGeometry(0.125, 14, 12), gloveMat, -0.26, 1.02, -0.44);
    addM(new THREE.SphereGeometry(0.125, 14, 12), gloveMat,  0.26, 1.02, -0.44);

    // Fluttering 3D Crimson Racing Scarf Tail
    addM(new THREE.TorusGeometry(0.26, 0.085, 10, 22), scarfMat, 0, 1.28, 0.12, Math.PI * 0.5, 0, 0);
    var scarfTail = addM(new THREE.BoxGeometry(0.24, 0.07, 0.72), scarfMat, -0.16, 1.26, 0.54, 0.14, -0.32, 0.08);
    var scarfTail2 = addM(new THREE.BoxGeometry(0.18, 0.055, 0.52), scarfMat, -0.34, 1.22, 0.88, 0.20, -0.46, 0.12);

    // Sculpted Pixar-Chibi Human Head + Expressive Eyes (facing -Z forward!)
    addM(new THREE.SphereGeometry(0.42, 24, 20), skinMat, 0, 1.66, 0.08, 0, 0, 0, 1.02, 0.98, 1.0);
    // Cute Anime Eyes & Glossy Highlights on Front (-Z)
    addM(new THREE.SphereGeometry(0.068, 12, 10), eyeMat, -0.15, 1.66, -0.30, 0, 0, 0, 1.0, 1.18, 0.55);
    addM(new THREE.SphereGeometry(0.068, 12, 10), eyeMat,  0.15, 1.66, -0.30, 0, 0, 0, 1.0, 1.18, 0.55);
    addM(new THREE.SphereGeometry(0.024, 8, 8), hiMat, -0.17, 1.69, -0.34);
    addM(new THREE.SphereGeometry(0.024, 8, 8), hiMat,  0.13, 1.69, -0.34);
    addM(new THREE.CircleGeometry(0.055, 10), blushMat, -0.24, 1.58, -0.31, 0, Math.PI, 0);
    addM(new THREE.CircleGeometry(0.055, 10), blushMat,  0.24, 1.58, -0.31, 0, Math.PI, 0);

    // Sculpted Hair Crown (tilted back so warm peach face & eyes are 100% uncovered!) + Back Hair + Cute Bangs
    addM(new THREE.SphereGeometry(0.455, 24, 18, 0, TAU, 0, Math.PI * 0.56), hairMat, 0, 1.71, 0.13, 0.34, 0, 0);
    addM(new THREE.SphereGeometry(0.415, 20, 16), hairMat, 0, 1.65, 0.22, 0, 0, 0, 1.02, 0.96, 0.88);
    // Front Bang Locks framing forehead cleanly above eyes
    addM(new THREE.ConeGeometry(0.11, 0.24, 10), hairMat, -0.17, 1.90, -0.24, 2.55, 0, 0.28);
    addM(new THREE.ConeGeometry(0.12, 0.26, 10), hairMat,  0.00, 1.92, -0.26, 2.50, 0, 0.0);
    addM(new THREE.ConeGeometry(0.11, 0.24, 10), hairMat,  0.17, 1.90, -0.24, 2.55, 0, -0.28);

    // Girl Twin-Tails + Cat-Ear Racing Headset (toggled by style === 'girl')
    var girlExtras = new THREE.Group();
    grp.add(girlExtras);
    var ptL = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.56, 8, 14), hairMat);
    ptL.position.set(-0.46, 1.52, 0.32); ptL.rotation.set(0.45, 0, 0.42); ptL.castShadow = true; girlExtras.add(ptL);
    var ptR = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.56, 8, 14), hairMat);
    ptR.position.set( 0.46, 1.52, 0.32); ptR.rotation.set(0.45, 0, -0.42); ptR.castShadow = true; girlExtras.add(ptR);
    var tieL = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.036, 8, 16), accentMat);
    tieL.position.set(-0.40, 1.74, 0.22); tieL.rotation.set(0.3, 0.5, 0.4); girlExtras.add(tieL);
    var tieR = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.036, 8, 16), accentMat);
    tieR.position.set( 0.40, 1.74, 0.22); tieR.rotation.set(0.3, -0.5, -0.4); girlExtras.add(tieR);
    // Cute Cat-Ear Racing Headphones!
    var hb = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.042, 8, 22, Math.PI), suitMat);
    hb.position.set(0, 1.66, 0.10); girlExtras.add(hb);
    var earConeL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), accentMat);
    earConeL.position.set(-0.24, 2.16, 0.10); earConeL.rotation.z = 0.32; girlExtras.add(earConeL);
    var earConeR = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), accentMat);
    earConeR.position.set( 0.24, 2.16, 0.10); earConeR.rotation.z = -0.32; girlExtras.add(earConeR);

    // Boy Spiky Hair + Brass Aviator Racing Goggles (toggled by style === 'boy')
    var boyExtras = new THREE.Group();
    grp.add(boyExtras);
    var spikes = [[-0.22, 2.08, 0.08, 0.35, 0, 0.55], [0, 2.16, 0.02, 0.25, 0, 0], [0.22, 2.08, 0.08, 0.35, 0, -0.55], [-0.14, 1.98, 0.38, -0.65, 0, 0.28], [0.14, 1.98, 0.38, -0.65, 0, -0.28]];
    for (var si = 0; si < spikes.length; si++) {
      var sp = spikes[si];
      var sm = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 10), hairMat);
      sm.position.set(sp[0], sp[1], sp[2]); sm.rotation.set(sp[3], sp[4], sp[5]); sm.castShadow = true;
      boyExtras.add(sm);
    }
    var gStrap = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 24), new THREE.MeshStandardMaterial({ color: 0x4b2a14, roughness: 0.55 }));
    gStrap.position.set(0, 1.84, 0.08); gStrap.rotation.x = Math.PI * 0.5 - 0.12; boyExtras.add(gStrap);
    var gRimL = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 18), accentMat);
    gRimL.position.set(-0.15, 1.88, -0.34); boyExtras.add(gRimL);
    var gRimR = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 18), accentMat);
    gRimR.position.set( 0.15, 1.88, -0.34); boyExtras.add(gRimR);
    var gLensL = new THREE.Mesh(new THREE.CircleGeometry(0.105, 16), visorMat);
    gLensL.position.set(-0.15, 1.88, -0.36); gLensL.rotation.y = Math.PI; boyExtras.add(gLensL);
    var gLensR = new THREE.Mesh(new THREE.CircleGeometry(0.105, 16), visorMat);
    gLensR.position.set( 0.15, 1.88, -0.36); gLensR.rotation.y = Math.PI; boyExtras.add(gLensR);
    var gBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), accentMat);
    gBuckle.position.set(0, 1.80, 0.53); boyExtras.add(gBuckle);

    return {
      group: grp,
      hairMat: hairMat,
      suitMat: suitMat,
      scarfMat: scarfMat,
      skinMat: skinMat,
      girlExtras: girlExtras,
      boyExtras: boyExtras,
      scarfTail: scarfTail,
      scarfTail2: scarfTail2,
    };
  }

  /**
   * Smart Client-Side Custom Character / Custom Cat Avatar Processor:
   * - Accepts transparent PNGs (KuroCat `pet.captureSnapshot`, Skin Plaza cats, Naiwa Frog, anime cutouts!)
   * - Automatically soft-keys uniform solid backgrounds on uploaded JPG/PNG photos, OR wraps complex photos
   *   in a clean sculpted sticker silhouette with a crisp glossy white contour edge!
   * - Produces both full-color crisp character texture AND soft-shaded volumetric extrusion edge texture.
   */
  function processCustomAvatarImage(THREE, img) {
    var S = 384;
    var work = makeCanvas(S, S);
    var wctx = work.getContext('2d');
    var iw = img.naturalWidth || img.width || 256;
    var ih = img.naturalHeight || img.height || 256;
    var scale = Math.min(S / iw, S / ih);
    var dw = Math.round(iw * scale), dh = Math.round(ih * scale);
    var ox = Math.floor((S - dw) * 0.5), oy = Math.floor((S - dh) * 0.5);
    wctx.clearRect(0, 0, S, S);
    wctx.drawImage(img, ox, oy, dw, dh);

    var id = wctx.getImageData(0, 0, S, S);
    var d = id.data;
    var transpCount = 0;
    for (var p = 3; p < d.length; p += 16) {
      if (d[p] < 220) transpCount++;
    }
    var hasAlpha = transpCount > (S * S) * 0.015;

    if (!hasAlpha) {
      // Sample 4 corners inside drawn rect to detect uniform solid background (e.g., white/green/solid photo studio!)
      var cPts = [
        [ox + 2, oy + 2],
        [ox + dw - 3, oy + 2],
        [ox + 2, oy + dh - 3],
        [ox + dw - 3, oy + dh - 3],
      ];
      var bgR = 0, bgG = 0, bgB = 0;
      for (var cp = 0; cp < 4; cp++) {
        var ci = (cPts[cp][1] * S + cPts[cp][0]) * 4;
        bgR += d[ci]; bgG += d[ci + 1]; bgB += d[ci + 2];
      }
      bgR /= 4; bgG /= 4; bgB /= 4;
      var cornerDiff = 0;
      for (var cp2 = 0; cp2 < 4; cp2++) {
        var ci2 = (cPts[cp2][1] * S + cPts[cp2][0]) * 4;
        cornerDiff += Math.abs(d[ci2] - bgR) + Math.abs(d[ci2 + 1] - bgG) + Math.abs(d[ci2 + 2] - bgB);
      }

      if (cornerDiff < 140) {
        // Flood-fill BFS from outer border to cleanly remove uniform background without eating interior eyes/clothes!
        var visited = new Uint8Array(S * S);
        var q = new Int32Array(S * S);
        var qh = 0, qt = 0;
        function tryPush(x, y) {
          var idx = y * S + x;
          if (visited[idx]) return;
          var pi = idx * 4;
          var dist = Math.abs(d[pi] - bgR) + Math.abs(d[pi + 1] - bgG) + Math.abs(d[pi + 2] - bgB);
          if (dist < 78) {
            visited[idx] = 1;
            q[qt++] = idx;
          }
        }
        for (var bx = ox; bx < ox + dw; bx++) { tryPush(bx, oy); tryPush(bx, oy + dh - 1); }
        for (var by = oy; by < oy + dh; by++) { tryPush(ox, by); tryPush(ox + dw - 1, by); }
        while (qh < qt) {
          var cur = q[qh++];
          var cx = cur % S, cy = (cur - cx) / S;
          d[cur * 4 + 3] = 0;
          if (cx > ox) tryPush(cx - 1, cy);
          if (cx < ox + dw - 1) tryPush(cx + 1, cy);
          if (cy > oy) tryPush(cx, cy - 1);
          if (cy < oy + dh - 1) tryPush(cx, cy + 1);
        }
        wctx.putImageData(id, 0, 0);
      } else {
        // Complex full-bleed photo -> clean circular medallion mask so it sits neatly like a glossy cockpit figure!
        wctx.globalCompositeOperation = 'destination-in';
        wctx.beginPath();
        wctx.arc(S * 0.5, S * 0.5, Math.min(dw, dh) * 0.46, 0, TAU);
        wctx.closePath();
        wctx.fillStyle = '#ffffff';
        wctx.fill();
        wctx.globalCompositeOperation = 'source-over';
        id = wctx.getImageData(0, 0, S, S);
        d = id.data;
      }
    }

    // Find tight non-transparent bounding box for perfect cockpit centering & scale!
    var minX = S, minY = S, maxX = 0, maxY = 0;
    var sumR = 0, sumG = 0, sumB = 0, sumN = 0;
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var pi3 = (y * S + x) * 4;
        if (d[pi3 + 3] > 32) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          if ((x & 3) === 0 && (y & 3) === 0) {
            sumR += d[pi3]; sumG += d[pi3 + 1]; sumB += d[pi3 + 2]; sumN++;
          }
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      minX = ox; minY = oy; maxX = ox + dw - 1; maxY = oy + dh - 1;
    }

    var bw = Math.max(16, maxX - minX + 1), bh = Math.max(16, maxY - minY + 1);
    var outFront = makeCanvas(S, S);
    var fctx = outFront.getContext('2d');
    var pad = 26;
    var sc = Math.min((S - pad * 2) / bw, (S - pad * 2) / bh);
    var fw = Math.round(bw * sc), fh = Math.round(bh * sc);
    var fx = Math.floor((S - fw) * 0.5), fy = Math.floor(S - pad - fh);

    // Subtle crisp glossy sticker-rim contour (helps custom characters pop cleanly against any sky or road!)
    fctx.save();
    fctx.shadowColor = 'rgba(255, 250, 238, 0.92)';
    fctx.shadowBlur = 7;
    for (var ring = 0; ring < 8; ring++) {
      var ra = (ring / 8) * TAU;
      fctx.drawImage(work, minX, minY, bw, bh, fx + Math.cos(ra) * 3.5, fy + Math.sin(ra) * 3.5, fw, fh);
    }
    fctx.restore();
    fctx.drawImage(work, minX, minY, bw, bh, fx, fy, fw, fh);

    // Volumetric 3D side-edge slice canvas (warm shaded tint of silhouette for physical plush/acrylic depth!)
    var outEdge = makeCanvas(S, S);
    var ectx = outEdge.getContext('2d');
    ectx.drawImage(outFront, 0, 0);
    ectx.globalCompositeOperation = 'source-in';
    var avgR = sumN > 0 ? Math.round((sumR / sumN) * 0.72 + 52) : 220;
    var avgG = sumN > 0 ? Math.round((sumG / sumN) * 0.72 + 52) : 226;
    var avgB = sumN > 0 ? Math.round((sumB / sumN) * 0.72 + 58) : 238;
    ectx.fillStyle = 'rgb(' + avgR + ',' + avgG + ',' + avgB + ')';
    ectx.fillRect(0, 0, S, S);
    ectx.globalCompositeOperation = 'source-over';

    var frontTex = new THREE.CanvasTexture(outFront);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.needsUpdate = true;

    var edgeTex = new THREE.CanvasTexture(outEdge);
    edgeTex.colorSpace = THREE.SRGBColorSpace;
    edgeTex.needsUpdate = true;

    return { frontTex: frontTex, edgeTex: edgeTex };
  }

  function buildAvatarDriverRig(THREE) {
    var grp = new THREE.Group();
    grp.visible = false;

    // Seated 3D Racing Torso + Gloved Hands Holding Steering Wheel + Fluttering 3D Crimson Scarf!
    var suitMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2234, roughness: 0.40, metalness: 0.25 });
    var gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.45 });
    var scarfMat = new THREE.MeshPhysicalMaterial({ color: 0xe62028, roughness: 0.56, sheen: 0.65, sheenColor: new THREE.Color(0xff8086) });

    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.44, 16), suitMat);
    torso.position.set(0, 0.84, 0.14); torso.castShadow = true; grp.add(torso);
    var armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 6, 10), suitMat);
    armL.position.set(-0.32, 0.96, -0.14); armL.rotation.set(1.24, 0, 0.24); armL.castShadow = true; grp.add(armL);
    var armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 6, 10), suitMat);
    armR.position.set( 0.32, 0.96, -0.14); armR.rotation.set(1.24, 0, -0.24); armR.castShadow = true; grp.add(armR);
    var glvL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gloveMat);
    glvL.position.set(-0.26, 0.98, -0.42); grp.add(glvL);
    var glvR = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gloveMat);
    glvR.position.set( 0.26, 0.98, -0.42); grp.add(glvR);
    var scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 8, 20), scarfMat);
    scarfRing.position.set(0, 1.06, 0.12); scarfRing.rotation.x = Math.PI * 0.5; grp.add(scarfRing);
    var scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.68), scarfMat);
    scarfTail.position.set(-0.18, 1.08, 0.54); scarfTail.rotation.set(0.12, -0.34, 0.08); scarfTail.castShadow = true; grp.add(scarfTail);

    // 6-Layer Volumetric 3D Extruded Custom Character Standee Seated Right Above Shoulders!
    var bustGeo = new THREE.PlaneGeometry(1.36, 1.36);
    var frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      alphaTest: 0.32,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    var edgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      alphaTest: 0.32,
      roughness: 0.52,
      metalness: 0.10,
      side: THREE.DoubleSide,
    });

    var bustGroup = new THREE.Group();
    bustGroup.position.set(0, 1.66, 0.12);
    grp.add(bustGroup);

    // Rear-facing crisp view (visible in classic rear-chase camera!)
    var rearMesh = new THREE.Mesh(bustGeo, frontMat);
    rearMesh.position.z = 0.078;
    rearMesh.castShadow = true;
    bustGroup.add(rearMesh);

    // 4 volumetric physical thickness edge slices between rear and front!
    var sliceZs = [0.046, 0.015, -0.015, -0.046];
    for (var si = 0; si < sliceZs.length; si++) {
      var sl = new THREE.Mesh(bustGeo, edgeMat);
      sl.position.z = sliceZs[si];
      bustGroup.add(sl);
    }

    // Front-facing crisp view (visible in 3D Garage turntable & Front-3/4 Cockpit Camera!)
    var frontMesh = new THREE.Mesh(bustGeo, frontMat);
    frontMesh.position.z = -0.078;
    frontMesh.rotation.y = Math.PI;
    frontMesh.castShadow = true;
    bustGroup.add(frontMesh);

    var stateObj = {
      group: grp,
      bustGroup: bustGroup,
      frontMat: frontMat,
      edgeMat: edgeMat,
      scarfMat: scarfMat,
      scarfTail: scarfTail,
      lastUrl: '',
      frontTex: null,
      edgeTex: null,
      applyUrl: function (dataUrl) {
        if (!dataUrl || dataUrl === stateObj.lastUrl) return;
        stateObj.lastUrl = dataUrl;
        var img = new Image();
        img.onload = function () {
          if (stateObj.lastUrl !== dataUrl) return;
          var built = processCustomAvatarImage(THREE, img);
          if (stateObj.frontTex) stateObj.frontTex.dispose();
          if (stateObj.edgeTex) stateObj.edgeTex.dispose();
          stateObj.frontTex = built.frontTex;
          stateObj.edgeTex = built.edgeTex;
          frontMat.map = built.frontTex;
          frontMat.needsUpdate = true;
          edgeMat.map = built.edgeTex;
          edgeMat.needsUpdate = true;
        };
        img.src = dataUrl;
      },
    };
    return stateObj;
  }

  /* ----------------------------- Offline GLB Parser + True 3D Custom Model & Custom Cat Coat Engine */

  function uint8ToBase64(bytes) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
    }
    return btoa(bin);
  }

  /**
   * Compact Zero-Dependency Offline glTF 2.0 Binary (.glb) Parser:
   * - Parses local .glb files with ZERO network calls & ZERO external loaders (100% strict-CSP safe!)
   * - Decodes node hierarchy transforms, POSITION/NORMAL/TEXCOORD_0/indices (incl. KHR_mesh_quantization),
   *   PBR colors, and embedded PNG/JPEG/WebP textures, auto-seating the 3D character into the kart cockpit facing -Z.
   */
  function parseGlbBufferToBaked3D(arrayBuffer, optSpec) {
    if (!arrayBuffer || arrayBuffer.byteLength < 20) throw new Error('无效的 .glb 文件');
    var dv = new DataView(arrayBuffer);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('文件头不是标准 glTF Binary (.glb)');
    var pos = 12;
    var gltf = null;
    var binStart = 0;
    var binLen = 0;
    while (pos + 8 <= arrayBuffer.byteLength) {
      var cLen = dv.getUint32(pos, true);
      var cType = dv.getUint32(pos + 4, true);
      pos += 8;
      if (cType === 0x4e4f534a) {
        var dec = new TextDecoder('utf-8');
        gltf = JSON.parse(dec.decode(new Uint8Array(arrayBuffer, pos, cLen)));
      } else if (cType === 0x004e4942) {
        binStart = pos;
        binLen = cLen;
      }
      pos += cLen;
    }
    if (!gltf || !Array.isArray(gltf.meshes) || gltf.meshes.length === 0) {
      throw new Error('GLB 中未找到可用 3D 网格');
    }
    var reqExt = Array.isArray(gltf.extensionsRequired) ? gltf.extensionsRequired : [];
    for (var re = 0; re < reqExt.length; re++) {
      if (reqExt[re] === 'EXT_meshopt_compression' || reqExt[re] === 'KHR_draco_mesh_compression') {
        throw new Error('该 GLB 启用了 Meshopt/Draco 压缩，请从 KuroCat 桌面端自动同步或导出未压缩 GLB');
      }
    }

    var T = typeof window !== 'undefined' ? window.THREE : null;
    if (!T) throw new Error('Three.js 尚未初始化');

    var COMP_SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    var TYPE_NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

    function readAccessor(accIdx) {
      var acc = gltf.accessors && gltf.accessors[accIdx];
      if (!acc || acc.bufferView === undefined) return null;
      var bv = gltf.bufferViews[acc.bufferView];
      if (!bv) return null;
      var cType = acc.componentType;
      var cSize = COMP_SIZE[cType] || 4;
      var nComp = TYPE_NUM[acc.type] || 1;
      var stride = bv.byteStride || (cSize * nComp);
      var base = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
      var count = acc.count || 0;
      var norm = Boolean(acc.normalized);
      var out = cType === 5125 && nComp === 1 ? new Uint32Array(count) : new Float32Array(count * nComp);
      for (var i = 0; i < count; i++) {
        var off = base + i * stride;
        for (var c = 0; c < nComp; c++) {
          var p = off + c * cSize;
          if (p + cSize > binStart + binLen) break;
          var v = 0;
          if (cType === 5126) v = dv.getFloat32(p, true);
          else if (cType === 5123) v = dv.getUint16(p, true) / (norm ? 65535 : 1);
          else if (cType === 5125) v = dv.getUint32(p, true);
          else if (cType === 5122) v = norm ? Math.max(dv.getInt16(p, true) / 32767, -1) : dv.getInt16(p, true);
          else if (cType === 5121) v = dv.getUint8(p) / (norm ? 255 : 1);
          else if (cType === 5120) v = norm ? Math.max(dv.getInt8(p) / 127, -1) : dv.getInt8(p);
          out[i * nComp + c] = v;
        }
      }
      return out;
    }

    // Extract embedded glTF textures as compact data URLs
    var textures = [];
    var texIndexMap = {};
    var gltfTextures = Array.isArray(gltf.textures) ? gltf.textures : [];
    var gltfImages = Array.isArray(gltf.images) ? gltf.images : [];
    function getTexIdx(gltfTexIdx) {
      if (gltfTexIdx === undefined || gltfTexIdx === null) return -1;
      if (texIndexMap[gltfTexIdx] !== undefined) return texIndexMap[gltfTexIdx];
      var tObj = gltfTextures[gltfTexIdx];
      var imgSrcIdx = tObj ? (tObj.source !== undefined ? tObj.source : (tObj.extensions && tObj.extensions.EXT_texture_webp ? tObj.extensions.EXT_texture_webp.source : undefined)) : undefined;
      var imgObj = imgSrcIdx !== undefined ? gltfImages[imgSrcIdx] : null;
      if (!imgObj) { texIndexMap[gltfTexIdx] = -1; return -1; }
      var dataUrl = null;
      if (typeof imgObj.uri === 'string' && imgObj.uri.indexOf('data:image/') === 0) {
        dataUrl = imgObj.uri;
      } else if (imgObj.bufferView !== undefined && gltf.bufferViews && gltf.bufferViews[imgObj.bufferView]) {
        var bv = gltf.bufferViews[imgObj.bufferView];
        var off = binStart + (bv.byteOffset || 0);
        var len = bv.byteLength || 0;
        if (len > 0 && off + len <= arrayBuffer.byteLength) {
          var mime = imgObj.mimeType || 'image/png';
          dataUrl = 'data:' + mime + ';base64,' + uint8ToBase64(new Uint8Array(arrayBuffer, off, len));
        }
      }
      if (!dataUrl) { texIndexMap[gltfTexIdx] = -1; return -1; }
      var outIdx = textures.length;
      textures.push(dataUrl);
      texIndexMap[gltfTexIdx] = outIdx;
      return outIdx;
    }

    // Traverse scene nodes & collect world-transformed primitives
    var rawPrims = [];
    var minX = Infinity, minY = Infinity, minZ = Infinity;
    var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    var nodes = Array.isArray(gltf.nodes) ? gltf.nodes : [];
    var mats = Array.isArray(gltf.materials) ? gltf.materials : [];
    var tmpV = new T.Vector3();
    var tmpN = new T.Vector3();
    var tmpM = new T.Matrix4();
    var tmpQ = new T.Quaternion();
    var tmpS = new T.Vector3();
    var tmpP = new T.Vector3();
    var tmpNm = new T.Matrix3();

    function visitNode(nIdx, parentMat) {
      var nd = nodes[nIdx];
      if (!nd) return;
      var localM = new T.Matrix4();
      if (Array.isArray(nd.matrix) && nd.matrix.length === 16) {
        localM.fromArray(nd.matrix);
      } else {
        tmpP.set(nd.translation ? nd.translation[0] : 0, nd.translation ? nd.translation[1] : 0, nd.translation ? nd.translation[2] : 0);
        tmpQ.set(nd.rotation ? nd.rotation[0] : 0, nd.rotation ? nd.rotation[1] : 0, nd.rotation ? nd.rotation[2] : 0, nd.rotation ? nd.rotation[3] : 1);
        tmpS.set(nd.scale ? nd.scale[0] : 1, nd.scale ? nd.scale[1] : 1, nd.scale ? nd.scale[2] : 1);
        localM.compose(tmpP, tmpQ, tmpS);
      }
      var worldM = new T.Matrix4().multiplyMatrices(parentMat, localM);

      if (nd.mesh !== undefined && gltf.meshes[nd.mesh]) {
        var meshDef = gltf.meshes[nd.mesh];
        var prims = Array.isArray(meshDef.primitives) ? meshDef.primitives : [];
        tmpNm.getNormalMatrix(worldM);
        for (var pi = 0; pi < prims.length; pi++) {
          var pr = prims[pi];
          if (pr.mode !== undefined && pr.mode !== 4) continue; // TRIANGLES only
          var posArr = pr.attributes && pr.attributes.POSITION !== undefined ? readAccessor(pr.attributes.POSITION) : null;
          if (!posArr || posArr.length < 9) continue;
          var normArr = pr.attributes.NORMAL !== undefined ? readAccessor(pr.attributes.NORMAL) : null;
          var uvArr = pr.attributes.TEXCOORD_0 !== undefined ? readAccessor(pr.attributes.TEXCOORD_0) : null;
          var colAccIdx = pr.attributes.COLOR_0;
          var colArr = null;
          if (colAccIdx !== undefined) {
            var colRaw = readAccessor(colAccIdx);
            var colAcc = gltf.accessors && gltf.accessors[colAccIdx];
            var colComp = colAcc && colAcc.type === 'VEC4' ? 4 : 3;
            if (colRaw && colRaw.length >= vCount * colComp) {
              colArr = new Float32Array(vCount * 3);
              for (var ci0 = 0; ci0 < vCount; ci0++) {
                colArr[ci0 * 3] = colRaw[ci0 * colComp];
                colArr[ci0 * 3 + 1] = colRaw[ci0 * colComp + 1];
                colArr[ci0 * 3 + 2] = colRaw[ci0 * colComp + 2];
              }
            }
          }
          var idxRaw = pr.indices !== undefined ? readAccessor(pr.indices) : null;
          var vCount = Math.floor(posArr.length / 3);
          if (colAccIdx !== undefined && !colArr) {
            var colRaw2 = readAccessor(colAccIdx);
            var colAcc2 = gltf.accessors && gltf.accessors[colAccIdx];
            var colComp2 = colAcc2 && colAcc2.type === 'VEC4' ? 4 : 3;
            if (colRaw2 && colRaw2.length >= vCount * colComp2) {
              colArr = new Float32Array(vCount * 3);
              for (var ci2 = 0; ci2 < vCount; ci2++) {
                colArr[ci2 * 3] = colRaw2[ci2 * colComp2];
                colArr[ci2 * 3 + 1] = colRaw2[ci2 * colComp2 + 1];
                colArr[ci2 * 3 + 2] = colRaw2[ci2 * colComp2 + 2];
              }
            }
          }
          var wPos = new Float32Array(vCount * 3);
          var wNorm = new Float32Array(vCount * 3);
          for (var vi = 0; vi < vCount; vi++) {
            tmpV.set(posArr[vi * 3], posArr[vi * 3 + 1], posArr[vi * 3 + 2]).applyMatrix4(worldM);
            wPos[vi * 3] = tmpV.x; wPos[vi * 3 + 1] = tmpV.y; wPos[vi * 3 + 2] = tmpV.z;
            if (tmpV.x < minX) minX = tmpV.x; if (tmpV.x > maxX) maxX = tmpV.x;
            if (tmpV.y < minY) minY = tmpV.y; if (tmpV.y > maxY) maxY = tmpV.y;
            if (tmpV.z < minZ) minZ = tmpV.z; if (tmpV.z > maxZ) maxZ = tmpV.z;
            if (normArr && normArr.length >= (vi + 1) * 3) {
              tmpN.set(normArr[vi * 3], normArr[vi * 3 + 1], normArr[vi * 3 + 2]).applyMatrix3(tmpNm).normalize();
            } else {
              tmpN.set(0, 1, 0);
            }
            wNorm[vi * 3] = tmpN.x; wNorm[vi * 3 + 1] = tmpN.y; wNorm[vi * 3 + 2] = tmpN.z;
          }
          var indices = null;
          if (idxRaw) {
            indices = idxRaw instanceof Uint32Array ? idxRaw : new Uint32Array(idxRaw.length);
            if (!(idxRaw instanceof Uint32Array)) {
              for (var ii = 0; ii < idxRaw.length; ii++) indices[ii] = idxRaw[ii] >>> 0;
            }
          }
          var mDef = pr.material !== undefined ? mats[pr.material] : null;
          var pbr = (mDef && mDef.pbrMetallicRoughness) || {};
          var bf = Array.isArray(pbr.baseColorFactor) ? pbr.baseColorFactor : [1, 1, 1, 1];
          var cObj = new T.Color().setRGB(bf[0], bf[1], bf[2]);
          var ef = Array.isArray(mDef && mDef.emissiveFactor) ? mDef.emissiveFactor : [0, 0, 0];
          var eObj = new T.Color().setRGB(ef[0], ef[1], ef[2]);
          var isUnlit = Boolean(mDef && mDef.extensions && mDef.extensions.KHR_materials_unlit);
          rawPrims.push({
            positions: wPos,
            normals: wNorm,
            uvs: uvArr || null,
            colors: colArr || null,
            indices: indices,
            colorHex: cObj.getHex(),
            emissiveHex: eObj.getHex(),
            emissiveIntensity: (ef[0] + ef[1] + ef[2]) > 0.01 ? 0.65 : 0,
            roughness: typeof pbr.roughnessFactor === 'number' ? clamp(pbr.roughnessFactor, 0.28, 0.95) : 0.65,
            metalness: typeof pbr.metallicFactor === 'number' ? clamp(pbr.metallicFactor, 0, 0.85) : 0.08,
            opacity: typeof bf[3] === 'number' ? clamp(bf[3], 0.1, 1) : 1,
            alphaTest: mDef && mDef.alphaMode === 'MASK' ? (typeof mDef.alphaCutoff === 'number' ? mDef.alphaCutoff : 0.45) : 0,
            doubleSide: Boolean(mDef && mDef.doubleSided),
            unlit: isUnlit,
            texIdx: pbr.baseColorTexture ? getTexIdx(pbr.baseColorTexture.index) : -1,
          });
        }
      }
      if (Array.isArray(nd.children)) {
        for (var ci = 0; ci < nd.children.length; ci++) visitNode(nd.children[ci], worldM);
      }
    }

    var sceneDef = Array.isArray(gltf.scenes) ? gltf.scenes[gltf.scene || 0] : null;
    var rootNodes = (sceneDef && Array.isArray(sceneDef.nodes)) ? sceneDef.nodes : [];
    var ident = new T.Matrix4();
    for (var rn = 0; rn < rootNodes.length; rn++) visitNode(rootNodes[rn], ident);
    if (rawPrims.length === 0 || !isFinite(minY)) throw new Error('GLB 场景中无可见三角面');

    // Normalize bounding box & seat cleanly into kart cockpit facing -Z (wing-safe vertical priority)!
    var sx = Math.max(0.001, maxX - minX);
    var sy = Math.max(0.001, maxY - minY);
    var sz = Math.max(0.001, maxZ - minZ);
    var cx = (minX + maxX) * 0.5;
    var cz = (minZ + maxZ) * 0.5;
    var spec = optSpec || {};
    var userScale = clamp(Number(spec.scale || 1) || 1, 0.55, 1.9);
    var tallStanding = (sy / Math.max(0.01, Math.max(sx, sz))) > 1.72;
    var targetH = tallStanding ? clamp(1.66 * Math.pow(userScale, 0.25), 1.38, 1.92) : clamp(1.26 * Math.pow(userScale, 0.22), 1.08, 1.48);
    var sc = targetH / sy;
    var maxHoriz = Math.max(sx, sz);
    if (maxHoriz * sc > 2.55) sc = 2.55 / maxHoriz;
    var seatFloorY = (tallStanding ? 0.14 : 0.44) + clamp(Number(spec.offsetY || 0) || 0, -0.35, 0.35) * 0.25;
    var clipMinY = tallStanding ? 0.24 : -10;
    var rotY = Math.PI + clamp(Number(spec.facingYaw || 0) || 0, -TAU, TAU);

    tmpM.identity();
    var mT = new T.Matrix4().makeTranslation(-cx, -minY, -cz);
    var mS = new T.Matrix4().makeScale(sc, sc, sc);
    var mR = new T.Matrix4().makeRotationY(rotY);
    var mSeat = new T.Matrix4().makeTranslation(0, seatFloorY, 0.10);
    tmpM.multiplyMatrices(mSeat, mR).multiply(mS).multiply(mT);
    tmpNm.getNormalMatrix(tmpM);

    var outMeshes = [];
    for (var mi = 0; mi < rawPrims.length; mi++) {
      var rp = rawPrims[mi];
      var vc = Math.floor(rp.positions.length / 3);
      for (var k = 0; k < vc; k++) {
        tmpV.set(rp.positions[k * 3], rp.positions[k * 3 + 1], rp.positions[k * 3 + 2]).applyMatrix4(tmpM);
        rp.positions[k * 3] = tmpV.x; rp.positions[k * 3 + 1] = tmpV.y; rp.positions[k * 3 + 2] = tmpV.z;
        tmpN.set(rp.normals[k * 3], rp.normals[k * 3 + 1], rp.normals[k * 3 + 2]).applyMatrix3(tmpNm).normalize();
        rp.normals[k * 3] = tmpN.x; rp.normals[k * 3 + 1] = tmpN.y; rp.normals[k * 3 + 2] = tmpN.z;
      }
      if (tallStanding) {
        var srcIdx = rp.indices;
        var triCnt = srcIdx ? srcIdx.length : vc;
        var kept = [];
        for (var ti = 0; ti + 2 < triCnt; ti += 3) {
          var a = srcIdx ? srcIdx[ti] : ti;
          var b = srcIdx ? srcIdx[ti + 1] : ti + 1;
          var c = srcIdx ? srcIdx[ti + 2] : ti + 2;
          if (rp.positions[a * 3 + 1] < clipMinY && rp.positions[b * 3 + 1] < clipMinY && rp.positions[c * 3 + 1] < clipMinY) continue;
          kept.push(a, b, c);
        }
        if (kept.length < 3) continue;
        rp.indices = new Uint32Array(kept);
      }
      outMeshes.push(rp);
    }
    return { kind: 'baked_3d', sourceKind: 'glb_3d', meshes: outMeshes, textures: textures };
  }

  /**
   * Builds a True 3D Custom Character Driver Rig seated inside the kart cockpit:
   * - Supports `baked_3d` (Skin Plaza GLB / Naiwa GLB / local imported .glb!)
   * - Supports `procedural_3d` (Skin Plaza 3D block characters with full primitive + from/to/radius parity!)
   */
  function buildCustomModelDriverRig(THREE) {
    var grp = new THREE.Group();
    grp.visible = false;
    var holder = new THREE.Group();
    grp.add(holder);

    var ownedDisposables = { geos: [], mats: [], texs: [] };
    var modelGen = 0;

    function clearModel() {
      modelGen++;
      while (holder.children.length > 0) holder.remove(holder.children[0]);
      for (var i = 0; i < ownedDisposables.geos.length; i++) ownedDisposables.geos[i].dispose();
      for (var j = 0; j < ownedDisposables.mats.length; j++) ownedDisposables.mats[j].dispose();
      for (var k = 0; k < ownedDisposables.texs.length; k++) ownedDisposables.texs[k].dispose();
      ownedDisposables.geos = [];
      ownedDisposables.mats = [];
      ownedDisposables.texs = [];
    }

    function applyBaked3D(baked) {
      clearModel();
      if (!baked || !Array.isArray(baked.meshes) || baked.meshes.length === 0) return;

      // Decode deduplicated texture data URLs into fresh 256px CanvasTextures (never resize an already-uploaded GPU texture!)
      var texBindings = [];
      var rawTexs = Array.isArray(baked.textures) ? baked.textures : [];
      for (var ti = 0; ti < rawTexs.length; ti++) {
        texBindings[ti] = { tex: null, mats: [] };
      }

      for (var mi = 0; mi < baked.meshes.length; mi++) {
        var mp = baked.meshes[mi];
        if (!mp || !mp.positions || mp.positions.length < 9) continue;
        var posArr = mp.positions instanceof Float32Array ? mp.positions : new Float32Array(mp.positions);
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
        if (mp.normals && mp.normals.length === posArr.length) {
          var nArr = mp.normals instanceof Float32Array ? mp.normals : new Float32Array(mp.normals);
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(nArr, 3));
        }
        if (mp.uvs && mp.uvs.length > 0) {
          var uvArr = mp.uvs instanceof Float32Array ? mp.uvs : new Float32Array(mp.uvs);
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
        }
        var hasVCol = Boolean(mp.colors && mp.colors.length === posArr.length);
        if (hasVCol) {
          var cArr = mp.colors instanceof Float32Array ? mp.colors : new Float32Array(mp.colors);
          geo.setAttribute('color', new THREE.Float32BufferAttribute(cArr, 3));
        }
        if (mp.indices && mp.indices.length >= 3) {
          var idxArr = mp.indices instanceof Uint32Array ? mp.indices : new Uint32Array(mp.indices);
          geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
        }
        if (!mp.normals || mp.normals.length !== posArr.length) {
          geo.computeVertexNormals();
        }

        var hasTexSlot = mp.texIdx >= 0 && texBindings[mp.texIdx];
        var baseCol = new THREE.Color(typeof mp.colorHex === 'number' ? mp.colorHex : 0xffffff);
        var mat;
        if (mp.unlit) {
          var bOpts = {
            color: baseCol,
            side: mp.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
            vertexColors: hasVCol,
          };
          if (mp.transparent) {
            bOpts.transparent = true;
            bOpts.opacity = typeof mp.opacity === 'number' ? mp.opacity : 1;
            if (mp.alphaTest > 0.005) bOpts.alphaTest = mp.alphaTest;
            if (mp.depthWrite === false) bOpts.depthWrite = false;
          } else if (mp.alphaTest > 0.01) {
            bOpts.alphaTest = mp.alphaTest;
          } else if (mp.opacity < 0.98) {
            bOpts.transparent = true;
            bOpts.opacity = mp.opacity;
          }
          if (mp.polygonOffset) {
            bOpts.polygonOffset = true;
            bOpts.polygonOffsetFactor = -2;
            bOpts.polygonOffsetUnits = -2;
          }
          mat = new THREE.MeshBasicMaterial(bOpts);
        } else {
          var matOpts = {
            color: baseCol,
            roughness: typeof mp.roughness === 'number' ? clamp(mp.roughness, 0.32, 0.92) : 0.65,
            metalness: typeof mp.metalness === 'number' ? clamp(mp.metalness, 0, 0.72) : 0.08,
            side: mp.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
            vertexColors: hasVCol,
          };
          if (typeof mp.emissiveHex === 'number' && mp.emissiveHex !== 0 && mp.emissiveIntensity > 0) {
            matOpts.emissive = new THREE.Color(mp.emissiveHex);
            matOpts.emissiveIntensity = Math.min(1.0, mp.emissiveIntensity);
          } else if (!hasVCol && !hasTexSlot) {
            matOpts.emissive = baseCol.clone();
            matOpts.emissiveIntensity = 0.16;
          }
          if (mp.transparent) {
            matOpts.transparent = true;
            matOpts.opacity = typeof mp.opacity === 'number' ? mp.opacity : 1;
            if (mp.alphaTest > 0.005) matOpts.alphaTest = mp.alphaTest;
            if (mp.depthWrite === false) matOpts.depthWrite = false;
          } else if (mp.alphaTest > 0.01) {
            matOpts.alphaTest = mp.alphaTest;
          } else if (mp.opacity < 0.98) {
            matOpts.transparent = true;
            matOpts.opacity = mp.opacity;
          }
          if (mp.polygonOffset) {
            matOpts.polygonOffset = true;
            matOpts.polygonOffsetFactor = -2;
            matOpts.polygonOffsetUnits = -2;
          }
          mat = new THREE.MeshStandardMaterial(matOpts);
        }
        if (hasTexSlot) {
          texBindings[mp.texIdx].mats.push({ mat: mat, unlit: Boolean(mp.unlit), baseCol: baseCol });
        }
        var mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = !(mp.transparent && mp.depthWrite === false);
        mesh.receiveShadow = true;
        if (typeof mp.renderOrder === 'number' && mp.renderOrder !== 0) {
          mesh.renderOrder = mp.renderOrder;
        }
        holder.add(mesh);
        ownedDisposables.geos.push(geo);
        ownedDisposables.mats.push(mat);
      }

      var curGen = ++modelGen;
      for (var ti2 = 0; ti2 < rawTexs.length; ti2++) {
        (function (tIdx, dataUrl) {
          if (typeof dataUrl !== 'string' || dataUrl.indexOf('data:image/') !== 0) return;
          var bind = texBindings[tIdx];
          if (!bind || bind.mats.length === 0) return;
          var img = new Image();
          img.onload = function () {
            if (curGen !== modelGen) return;
            var w = img.naturalWidth || img.width || 256;
            var h = img.naturalHeight || img.height || 256;
            var sc = Math.min(1, 384 / Math.max(w, h));
            var tw = Math.max(8, Math.round(w * sc));
            var th = Math.max(8, Math.round(h * sc));
            var cv = makeCanvas(tw, th);
            cv.getContext('2d').drawImage(img, 0, 0, tw, th);
            var freshTex = new THREE.CanvasTexture(cv);
            freshTex.colorSpace = THREE.SRGBColorSpace;
            freshTex.flipY = false;
            freshTex.needsUpdate = true;
            ownedDisposables.texs.push(freshTex);
            for (var bm = 0; bm < bind.mats.length; bm++) {
              var entry = bind.mats[bm];
              entry.mat.map = freshTex;
              if (!entry.unlit) {
                entry.mat.emissiveMap = freshTex;
                entry.mat.emissive = entry.baseCol.clone();
                entry.mat.emissiveIntensity = 0.24;
              }
              entry.mat.needsUpdate = true;
            }
          };
          img.src = dataUrl;
        })(ti2, rawTexs[ti2]);
      }
    }

    function applyProcedural3D(spec) {
      clearModel();
      if (!spec || !Array.isArray(spec.primitives) || spec.primitives.length === 0) return;

      var charGrp = new THREE.Group();
      var minX = Infinity, minY = Infinity, minZ = Infinity;
      var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

      function makePrimGeo(shape) {
        if (shape === 'box' || shape === 'roundedBox') return new THREE.BoxGeometry(1, 1, 1);
        if (shape === 'cylinder') return new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
        if (shape === 'cone') return new THREE.ConeGeometry(0.5, 1, 18);
        if (shape === 'torus') return new THREE.TorusGeometry(0.5, 0.16, 12, 24);
        if (shape === 'capsule') return new THREE.CapsuleGeometry(0.35, 0.45, 6, 14);
        return new THREE.SphereGeometry(1, 18, 14);
      }

      for (var i = 0; i < spec.primitives.length; i++) {
        var pr = spec.primitives[i];
        if (!pr) continue;
        var pos = pr.pos || [0, 0, 0];
        var sc = pr.scale || [0.3, 0.3, 0.3];
        var rot = pr.rot || null;
        if (Array.isArray(pr.from) && pr.from.length === 3 && Array.isArray(pr.to) && pr.to.length === 3) {
          var dx = pr.to[0] - pr.from[0], dy = pr.to[1] - pr.from[1], dz = pr.to[2] - pr.from[2];
          var len = Math.max(0.02, Math.sqrt(dx * dx + dy * dy + dz * dz));
          var r = clamp(typeof pr.radius === 'number' ? pr.radius : 0.085, 0.015, 0.6);
          pos = [(pr.from[0] + pr.to[0]) * 0.5, (pr.from[1] + pr.to[1]) * 0.5, (pr.from[2] + pr.to[2]) * 0.5];
          rot = [Math.atan2(dz / len, dy / len), 0, -Math.asin(clamp(dx / len, -1, 1))];
          if (pr.shape === 'cylinder') sc = [r * 2, len, r * 2];
          else if (pr.shape === 'sphere' || pr.shape === 'ellipsoid') sc = [r, len * 0.5 + r * 0.65, r];
          else sc = [r / 0.35, (len + r * 1.3) / 1.15, r / 0.35];
        }
        var geo = makePrimGeo(pr.shape || 'sphere');
        var col = new THREE.Color(pr.color || '#ffffff');
        var mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: pr.emissive ? new THREE.Color(pr.emissive) : col.clone(),
          emissiveIntensity: pr.emissive ? 0.6 : 0.16,
          roughness: typeof pr.roughness === 'number' ? clamp(pr.roughness, 0.25, 0.95) : 0.62,
          metalness: 0.08,
        });
        var mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0);
        mesh.scale.set(
          clamp(Number(sc[0]) || 0.3, 0.01, 4),
          clamp(Number(sc[1]) || 0.3, 0.01, 4),
          clamp(Number(sc[2]) || 0.3, 0.01, 4)
        );
        if (rot) mesh.rotation.set(Number(rot[0]) || 0, Number(rot[1]) || 0, Number(rot[2]) || 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        charGrp.add(mesh);
        ownedDisposables.geos.push(geo);
        ownedDisposables.mats.push(mat);

        var ex = mesh.scale.x * (pr.shape === 'sphere' || pr.shape === 'ellipsoid' ? 1 : 0.5);
        var ey = mesh.scale.y * (pr.shape === 'sphere' || pr.shape === 'ellipsoid' ? 1 : 0.5);
        var ez = mesh.scale.z * (pr.shape === 'sphere' || pr.shape === 'ellipsoid' ? 1 : 0.5);
        if (mesh.position.x - ex < minX) minX = mesh.position.x - ex;
        if (mesh.position.x + ex > maxX) maxX = mesh.position.x + ex;
        if (mesh.position.y - ey < minY) minY = mesh.position.y - ey;
        if (mesh.position.y + ey > maxY) maxY = mesh.position.y + ey;
        if (mesh.position.z - ez < minZ) minZ = mesh.position.z - ez;
        if (mesh.position.z + ez > maxZ) maxZ = mesh.position.z + ez;
      }

      var sy = Math.max(0.1, maxY - minY);
      var sx = Math.max(0.1, maxX - minX);
      var sz = Math.max(0.1, maxZ - minZ);
      var normSc = 1.24 / Math.max(sy, sx * 0.85, sz * 0.85);
      var wrap = new THREE.Group();
      charGrp.position.set(-((minX + maxX) * 0.5), -minY, -((minZ + maxZ) * 0.5));
      wrap.add(charGrp);
      wrap.scale.setScalar(normSc);
      wrap.rotation.y = Math.PI; // Desktop +Z front -> Track -Z forward!
      wrap.position.set(0, 0.44, 0.10);
      holder.add(wrap);
    }

    return {
      group: grp,
      holder: holder,
      lastModelKey: '',
      clearModel: clearModel,
      applyModel: function (modelObj) {
        if (!modelObj || !modelObj.kind) {
          clearModel();
          return;
        }
        if (modelObj.kind === 'baked_3d') applyBaked3D(modelObj);
        else if (modelObj.kind === 'procedural_3d') applyProcedural3D(modelObj.procedural3d || modelObj);
      },
    };
  }

  /**
   * Paints a crisp 256x256 procedural custom cat coat texture (tabby stripes, calico patches,
   * tuxedo/bicolor markings, siamese points, or custom spots) for our Blender 3D Pixar cat!
   */
  function buildCustomCatCoatTexture(THREE, skin) {
    if (!skin) return null;
    var pat = String(skin.pattern || 'solid').toLowerCase();
    var hasSpots = Array.isArray(skin.spots) && skin.spots.length > 0;
    if (pat === 'solid' && !hasSpots && !skin.furSecondaryColor) return null;

    var cv = makeCanvas(256, 256);
    var ctx = cv.getContext('2d');
    var baseCol = skin.furColor || '#f0ebe2';
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, 256, 256);

    if (skin.furSecondaryColor) {
      var gr = ctx.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, baseCol);
      gr.addColorStop(0.68, baseCol);
      gr.addColorStop(1, skin.furSecondaryColor);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 256);
    }

    if (pat === 'tabby') {
      ctx.fillStyle = skin.stripeColor || '#5e3d20';
      ctx.globalAlpha = 0.52;
      for (var sy = 14; sy < 250; sy += 26) {
        ctx.beginPath();
        ctx.ellipse(128, sy, 118, 6.5, Math.sin(sy * 0.06) * 0.12, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (pat === 'calico') {
      var patchA = skin.calicoPatchColor || '#e87d2e';
      var patchB = skin.maskColor || '#262832';
      var patches = [
        [52, 60, 44, 34, patchA], [194, 72, 46, 36, patchB],
        [78, 178, 52, 38, patchB], [186, 188, 48, 34, patchA],
        [128, 36, 38, 24, patchA], [32, 148, 32, 28, patchA],
      ];
      ctx.globalAlpha = 0.88;
      for (var pi = 0; pi < patches.length; pi++) {
        var pt = patches[pi];
        ctx.fillStyle = pt[4];
        ctx.beginPath();
        ctx.ellipse(pt[0], pt[1], pt[2], pt[3], pi * 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (pat === 'tuxedo' || pat === 'bicolor') {
      ctx.fillStyle = skin.bellyBibColor || '#f7f8fc';
      ctx.beginPath();
      ctx.ellipse(128, 172, 74, 62, 0, 0, TAU);
      ctx.fill();
      if (skin.maskColor) {
        ctx.fillStyle = skin.maskColor;
        ctx.fillRect(0, 0, 256, 84);
      }
    } else if (pat === 'siamese' || pat === 'shaded') {
      var ptCol = skin.maskColor || skin.earOuterColor || '#4d372c';
      var rg = ctx.createRadialGradient(128, 118, 14, 128, 118, 112);
      rg.addColorStop(0, ptCol);
      rg.addColorStop(0.55, 'rgba(77,55,44,0.35)');
      rg.addColorStop(1, 'rgba(77,55,44,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 256, 256);
    }

    if (hasSpots) {
      for (var si = 0; si < skin.spots.length && si < 16; si++) {
        var sp = skin.spots[si];
        if (!sp || !sp.color) continue;
        ctx.globalAlpha = typeof sp.opacity === 'number' ? clamp(sp.opacity, 0.2, 1) : 0.85;
        ctx.fillStyle = sp.color;
        var sx = clamp(128 + (Number(sp.x) || 0) * 1.4, 24, 232);
        var sy2 = clamp(128 + (Number(sp.y) || 0) * 1.4, 24, 232);
        var rx = clamp(Math.abs(Number(sp.rx) || 16) * 1.3, 8, 52);
        var ry = clamp(Math.abs(Number(sp.ry) || 14) * 1.3, 8, 52);
        ctx.beginPath();
        ctx.ellipse(sx, sy2, rx, ry, (Number(sp.rotation) || 0) * Math.PI / 180, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    var coatTex = new THREE.CanvasTexture(cv);
    coatTex.colorSpace = THREE.SRGBColorSpace;
    coatTex.needsUpdate = true;
    return coatTex;
  }

  /* --------------------------------------------------- Hero Kart + Universal 3-Mode Driver Rig */

  function createRacerRig(THREE, kartSrc, kartGeo, racerSrc, racerGeo, tex) {
    var root = new THREE.Group();
    root.rotation.order = 'YXZ';

    var kartMats = [];
    var kartMatByName = {};
    if (kartSrc) {
      for (var i = 0; i < kartSrc.parts.length; i++) {
        var pt = kartSrc.parts[i];
        var col = makeSrgbColor(THREE, pt.c);
        var m;
        if (pt.mat === 'body') {
          m = new THREE.MeshPhysicalMaterial({
            color: col,
            metalness: 0.42,
            roughness: 0.22,
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            envMapIntensity: 0.78,
          });
        } else if (pt.mat === 'trim') {
          m = new THREE.MeshPhysicalMaterial({
            color: col,
            metalness: 0.48,
            roughness: 0.20,
            clearcoat: 0.95,
            clearcoatRoughness: 0.08,
            envMapIntensity: 0.82,
          });
        } else if (pt.mat === 'carbon') {
          m = new THREE.MeshPhysicalMaterial({
            color: 0x202530,
            map: tex.carbonTex,
            normalMap: tex.carbonNorm,
            normalScale: new THREE.Vector2(0.75, 0.75),
            metalness: 0.32,
            roughness: 0.36,
            clearcoat: 0.48,
            clearcoatRoughness: 0.22,
            envMapIntensity: 0.65,
          });
        } else if (pt.mat === 'chrome') {
          m = new THREE.MeshStandardMaterial({
            color: 0xd4dfee,
            metalness: 0.94,
            roughness: 0.12,
            envMapIntensity: 1.15,
          });
        } else if (pt.mat === 'glow_blue') {
          m = new THREE.MeshStandardMaterial({
            color: 0x24e8ff,
            emissive: new THREE.Color(0x18dcff),
            emissiveIntensity: 1.75,
            roughness: 0.10,
            metalness: 0.10,
            toneMapped: false,
          });
        } else if (pt.mat === 'tail_red') {
          m = new THREE.MeshStandardMaterial({
            color: 0xff1e22,
            emissive: new THREE.Color(0xff181c),
            emissiveIntensity: 1.55,
            roughness: 0.14,
            metalness: 0.15,
            toneMapped: false,
          });
        } else if (pt.mat === 'head_glow') {
          m = new THREE.MeshStandardMaterial({
            color: 0xfff8cc,
            emissive: new THREE.Color(0xfff4b4),
            emissiveIntensity: 2.1,
            roughness: 0.10,
            toneMapped: false,
          });
        } else if (pt.mat === 'glass') {
          m = new THREE.MeshPhysicalMaterial({
            color: 0x2494d8,
            metalness: 0.18,
            roughness: 0.06,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.80,
            envMapIntensity: 1.40,
          });
        } else if (pt.mat === 'tire') {
          m = new THREE.MeshStandardMaterial({
            color: 0x181a1f,
            roughness: 0.78,
            metalness: 0.06,
            envMapIntensity: 0.40,
          });
        } else {
          m = new THREE.MeshStandardMaterial({
            color: col,
            roughness: 0.66,
            metalness: 0.08,
          });
        }
        kartMats.push(m);
        kartMatByName[pt.mat] = m;
      }
      var kartMesh = new THREE.Mesh(kartGeo, kartMats);
      kartMesh.scale.set(1.06, 1.06, 1.06);
      kartMesh.position.y = 0.03;
      kartMesh.castShadow = true;
      kartMesh.receiveShadow = true;
      root.add(kartMesh);
    }

    var racerPivot = new THREE.Group();
    racerPivot.position.y = 0.03;
    root.add(racerPivot);

    var racerMats = [];
    var racerMatByName = {};
    if (racerSrc) {
      for (var j = 0; j < racerSrc.parts.length; j++) {
        var rpt = racerSrc.parts[j];
        var rcol = makeSrgbColor(THREE, rpt.c);
        var rm;
        if (rpt.mat === 'fur') {
          rm = new THREE.MeshPhysicalMaterial({
            color: rcol,
            roughness: 0.82,
            metalness: 0.0,
            sheen: 0.72,
            sheenRoughness: 0.52,
            sheenColor: new THREE.Color(0x6b7aa0),
            envMapIntensity: 0.38,
          });
        } else if (rpt.mat === 'ear_pink') {
          rm = new THREE.MeshPhysicalMaterial({
            color: rcol,
            roughness: 0.64,
            metalness: 0.0,
            sheen: 0.55,
            sheenColor: new THREE.Color(0xffccd6),
          });
        } else if (rpt.mat === 'gold') {
          rm = new THREE.MeshStandardMaterial({
            color: 0xffd038,
            metalness: 0.88,
            roughness: 0.18,
            envMapIntensity: 1.35,
          });
        } else if (rpt.mat === 'strap') {
          rm = new THREE.MeshStandardMaterial({
            color: 0x522e18,
            roughness: 0.54,
            metalness: 0.06,
          });
        } else if (rpt.mat === 'scarf' || rpt.mat === 'scarf_hi') {
          rm = new THREE.MeshPhysicalMaterial({
            color: rpt.mat === 'scarf_hi' ? 0xf82e2e : 0xe41c24,
            roughness: 0.56,
            metalness: 0.0,
            sheen: 0.68,
            sheenColor: new THREE.Color(0xff7a7e),
          });
        } else if (rpt.mat === 'eye') {
          rm = new THREE.MeshStandardMaterial({
            color: rcol,
            emissive: rcol.clone(),
            emissiveIntensity: 0.65,
            roughness: 0.08,
          });
        } else if (rpt.mat === 'glass') {
          rm = new THREE.MeshPhysicalMaterial({
            color: 0x38b8f5,
            metalness: 0.35,
            roughness: 0.06,
            clearcoat: 1.0,
            envMapIntensity: 1.55,
          });
        } else if (rpt.mat === 'glove') {
          rm = new THREE.MeshStandardMaterial({
            color: 0xf8f6f0,
            roughness: 0.48,
            metalness: 0.02,
          });
        } else if (rpt.mat === 'suit') {
          rm = new THREE.MeshStandardMaterial({
            color: 0x1a2030,
            roughness: 0.44,
            metalness: 0.22,
          });
        } else {
          rm = new THREE.MeshStandardMaterial({
            color: rcol,
            roughness: 0.50,
            metalness: 0.12,
          });
        }
        racerMats.push(rm);
        racerMatByName[rpt.mat] = rm;
      }
      var racerMesh = new THREE.Mesh(racerGeo, racerMats);
      racerMesh.scale.set(1.06, 1.06, 1.06);
      racerMesh.castShadow = true;
      racerMesh.receiveShadow = true;
      racerPivot.add(racerMesh);
    }

    // Mode 2, 3 & 4 Universal Custom Drivers (3D Human, 3D Volumetric Avatar, True 3D GLB / Procedural 3D Character!)
    var humanRig = buildHumanDriverRig(THREE);
    racerPivot.add(humanRig.group);
    var avatarRig = buildAvatarDriverRig(THREE);
    racerPivot.add(avatarRig.group);
    var customModelRig = buildCustomModelDriverRig(THREE);
    racerPivot.add(customModelRig.group);
    var headAccHolder = new THREE.Group();
    headAccHolder.position.set(0, 1.56, 0.05);
    headAccHolder.rotation.y = Math.PI;
    headAccHolder.visible = false;
    racerPivot.add(headAccHolder);

    // Crystal-Clear Iridescent 3D Energy Bubble Shield (golden kart stays razor-sharp inside!)
    var shieldGeo = new THREE.SphereGeometry(2.38, 24, 18);
    var shieldMat = new THREE.MeshPhysicalMaterial({
      color: 0x38e4ff,
      emissive: new THREE.Color(0x1498ff),
      emissiveIntensity: 0.38,
      roughness: 0.05,
      metalness: 0.10,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    var shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    var shieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.38, 0.045, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x6ef6ff, transparent: true, opacity: 0.72, toneMapped: false })
    );
    shieldRing.rotation.x = Math.PI * 0.5;
    shieldMesh.add(shieldRing);
    shieldMesh.position.set(0, 1.15, 0.12);
    shieldMesh.visible = false;
    root.add(shieldMesh);

    // Pulsing Crimson Lock-On Target Reticle Ring (when targeted by Homing Cat-Missile!)
    var lockRingGeo = new THREE.RingGeometry(0.62, 0.84, 24);
    var lockRingMat = new THREE.MeshBasicMaterial({
      color: 0xff2644,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
      depthTest: false,
      toneMapped: false,
    });
    var lockRingMesh = new THREE.Mesh(lockRingGeo, lockRingMat);
    lockRingMesh.position.set(0, 2.55, 0);
    lockRingMesh.visible = false;
    root.add(lockRingMesh);

    // Grounded elliptical soft contact shadow (expands & softens when airborne during jump! concept_03!)
    var shadowGeo = new THREE.PlaneGeometry(3.4, 4.8);
    shadowGeo.rotateX(-Math.PI * 0.5);
    var shadowMat = new THREE.MeshBasicMaterial({
      map: tex.shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    var shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.order = 'YXZ';

    return {
      root: root,
      racerPivot: racerPivot,
      procKartMesh: kartMesh || null,
      procCatMesh: racerMesh || null,
      catMesh: racerMesh || null,
      humanRig: humanRig,
      avatarRig: avatarRig,
      customModelRig: customModelRig,
      headAccHolder: headAccHolder,
      headAccOwned: [],
      goggleNodes: [],
      customCoatTex: null,
      shieldMesh: shieldMesh,
      shieldMat: shieldMat,
      lockRingMesh: lockRingMesh,
      shadowMesh: shadowMesh,
      shadowMat: shadowMat,
      kartMat: kartMatByName,
      racerMat: racerMatByName,
      kartVariants: {},
      activeKartId: 'box_rookie',
      wheels: null,
      wheelSpin: 0,
      catScarfTails: null,
      catScarfBaseRotY: 0,
      catScarfBaseRotZ: 0,
      glbKartApplied: false,
      glbDriverApplied: false,
      usingGlbKart: false,
      lastKartKey: '',
      lastDriverKey: '',
    };
  }

  function buildGlbKartVariant(THREE, glbSrc, kartId, tex) {
    if (!glbSrc) return null;
    var kartGlb = glbSrc.clone(true);
    kartGlb.scale.set(1.06, 1.06, 1.06);
    kartGlb.position.set(0, 0.0, 0);

    var kMats = {};
    var bodyMat = null;
    var trimMat = null;
    var baseBodyRgb = [0.78, 0.58, 0.35];
    var baseTrimRgb = [0.95, 0.75, 0.13];

    if (kartId === 'box_rookie') {
      baseBodyRgb = [0.784, 0.580, 0.345];
      baseTrimRgb = [0.949, 0.745, 0.133];
      kMats = {
        box_cardboard: new THREE.MeshStandardMaterial({
          color: 0xc89458,
          roughness: 0.86,
          metalness: 0.02,
          envMapIntensity: 0.45,
        }),
        box_cardboard_dark: new THREE.MeshStandardMaterial({
          color: 0x8c6032,
          roughness: 0.90,
          metalness: 0.02,
          envMapIntensity: 0.35,
        }),
        box_tape: new THREE.MeshStandardMaterial({
          color: 0xc2cbd4,
          metalness: 0.62,
          roughness: 0.30,
          envMapIntensity: 1.05,
        }),
        box_hazard: new THREE.MeshStandardMaterial({
          color: 0xf2be22,
          roughness: 0.42,
          metalness: 0.08,
          envMapIntensity: 0.65,
        }),
        box_ink: new THREE.MeshStandardMaterial({
          color: 0x1e1915,
          roughness: 0.82,
          metalness: 0.02,
        }),
        box_wood: new THREE.MeshStandardMaterial({
          color: 0x946030,
          roughness: 0.56,
          metalness: 0.05,
          envMapIntensity: 0.55,
        }),
        box_glass: new THREE.MeshPhysicalMaterial({
          color: 0xdcecf8,
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          side: THREE.DoubleSide,
          envMapIntensity: 1.35,
        }),
        box_tin: new THREE.MeshStandardMaterial({
          color: 0xc8d2dc,
          metalness: 0.86,
          roughness: 0.22,
          envMapIntensity: 1.30,
        }),
        box_ember: new THREE.MeshStandardMaterial({
          color: 0xffa638,
          emissive: new THREE.Color(0xff6b14),
          emissiveIntensity: 2.2,
          roughness: 0.14,
          toneMapped: false,
        }),
        box_hub_orange: new THREE.MeshPhysicalMaterial({
          color: 0xf26c18,
          metalness: 0.24,
          roughness: 0.26,
          clearcoat: 0.72,
          clearcoatRoughness: 0.12,
          envMapIntensity: 0.95,
        }),
        kart_tire: new THREE.MeshStandardMaterial({
          color: 0x181a20,
          roughness: 0.80,
          metalness: 0.04,
          envMapIntensity: 0.38,
        }),
        kart_seat: new THREE.MeshStandardMaterial({
          color: 0x262228,
          roughness: 0.64,
          metalness: 0.06,
        }),
        kart_chrome: new THREE.MeshStandardMaterial({
          color: 0xd8e0ea,
          metalness: 0.90,
          roughness: 0.16,
          envMapIntensity: 1.32,
        }),
      };
      bodyMat = kMats.box_cardboard;
      trimMat = kMats.box_hazard;
    } else if (kartId === 'mecha_reno') {
      baseBodyRgb = [0.165, 0.282, 0.659];
      baseTrimRgb = [0.690, 0.729, 0.784];
      kMats = {
        reno_blue: new THREE.MeshPhysicalMaterial({
          color: 0x2a48a8,
          metalness: 0.60,
          roughness: 0.22,
          clearcoat: 0.96,
          clearcoatRoughness: 0.07,
          envMapIntensity: 1.24,
        }),
        reno_silver: new THREE.MeshPhysicalMaterial({
          color: 0xb6c0ce,
          metalness: 0.80,
          roughness: 0.22,
          clearcoat: 0.65,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.30,
        }),
        reno_gold: new THREE.MeshStandardMaterial({
          color: 0xeab424,
          metalness: 0.74,
          roughness: 0.22,
          envMapIntensity: 1.18,
        }),
        reno_dark: new THREE.MeshStandardMaterial({
          color: 0x242934,
          metalness: 0.46,
          roughness: 0.42,
          envMapIntensity: 0.72,
        }),
        reno_chrome: new THREE.MeshStandardMaterial({
          color: 0xdce4f0,
          metalness: 0.94,
          roughness: 0.13,
          envMapIntensity: 1.44,
        }),
        reno_glow_cyan: new THREE.MeshStandardMaterial({
          color: 0x62f6ff,
          emissive: new THREE.Color(0x1ce6ff),
          emissiveIntensity: 2.35,
          roughness: 0.08,
          metalness: 0.06,
          toneMapped: false,
        }),
        reno_tail_red: new THREE.MeshStandardMaterial({
          color: 0xff261e,
          emissive: new THREE.Color(0xff1810),
          emissiveIntensity: 1.95,
          roughness: 0.12,
          toneMapped: false,
        }),
        reno_glass: new THREE.MeshPhysicalMaterial({
          color: 0x304a68,
          roughness: 0.08,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
          side: THREE.DoubleSide,
          envMapIntensity: 1.40,
        }),
        kart_tire: new THREE.MeshStandardMaterial({
          color: 0x16181e,
          roughness: 0.82,
          metalness: 0.04,
          envMapIntensity: 0.36,
        }),
        kart_rim: new THREE.MeshStandardMaterial({
          color: 0x6e788a,
          metalness: 0.84,
          roughness: 0.24,
          envMapIntensity: 1.22,
        }),
        kart_seat: new THREE.MeshStandardMaterial({
          color: 0x1e212a,
          roughness: 0.62,
          metalness: 0.08,
        }),
      };
      bodyMat = kMats.reno_blue;
      trimMat = kMats.reno_silver;
    } else {
      baseBodyRgb = [0.361, 0.141, 0.722];
      baseTrimRgb = [0.949, 0.722, 0.157];
      kMats = {
        apex_violet: new THREE.MeshPhysicalMaterial({
          color: 0x5c24b8,
          metalness: 0.64,
          roughness: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.34,
        }),
        apex_carbon: new THREE.MeshPhysicalMaterial({
          color: 0x20242e,
          map: tex.carbonTex,
          normalMap: tex.carbonNorm,
          normalScale: new THREE.Vector2(0.75, 0.75),
          metalness: 0.38,
          roughness: 0.32,
          clearcoat: 0.56,
          clearcoatRoughness: 0.18,
          envMapIntensity: 0.88,
        }),
        apex_gold: new THREE.MeshPhysicalMaterial({
          color: 0xf4bc28,
          metalness: 0.90,
          roughness: 0.16,
          clearcoat: 0.88,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.48,
        }),
        apex_glow_gold: new THREE.MeshStandardMaterial({
          color: 0xffe066,
          emissive: new THREE.Color(0xffb824),
          emissiveIntensity: 2.55,
          roughness: 0.08,
          toneMapped: false,
        }),
        apex_glow_cyan: new THREE.MeshStandardMaterial({
          color: 0x68f8ff,
          emissive: new THREE.Color(0x26ecff),
          emissiveIntensity: 2.35,
          roughness: 0.08,
          toneMapped: false,
        }),
        apex_tail_red: new THREE.MeshStandardMaterial({
          color: 0xff2228,
          emissive: new THREE.Color(0xff141c),
          emissiveIntensity: 2.1,
          roughness: 0.10,
          toneMapped: false,
        }),
        apex_glass: new THREE.MeshPhysicalMaterial({
          color: 0x1e2436,
          roughness: 0.06,
          metalness: 0.16,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.50,
          depthWrite: false,
          side: THREE.DoubleSide,
          envMapIntensity: 1.50,
        }),
        kart_chrome: new THREE.MeshStandardMaterial({
          color: 0xdce4f0,
          metalness: 0.94,
          roughness: 0.13,
          envMapIntensity: 1.44,
        }),
        kart_tire: new THREE.MeshStandardMaterial({
          color: 0x15171c,
          roughness: 0.74,
          metalness: 0.06,
          envMapIntensity: 0.42,
        }),
        kart_seat: new THREE.MeshStandardMaterial({
          color: 0x1b1d24,
          roughness: 0.60,
          metalness: 0.08,
        }),
      };
      bodyMat = kMats.apex_violet;
      trimMat = kMats.apex_gold;
    }

    var wheels = { fl: null, fr: null, rl: null, rr: null };
    kartGlb.traverse(function (node) {
      if (node.name === 'Wheel_FL') { wheels.fl = node; node.rotation.order = 'YXZ'; }
      else if (node.name === 'Wheel_FR') { wheels.fr = node; node.rotation.order = 'YXZ'; }
      else if (node.name === 'Wheel_RL') { wheels.rl = node; node.rotation.order = 'YXZ'; }
      else if (node.name === 'Wheel_RR') { wheels.rr = node; node.rotation.order = 'YXZ'; }
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        node.userData.sharedGlb = true;
        if (Array.isArray(node.material)) {
          node.material = node.material.map(function (m) {
            return (m && kMats[m.name]) ? kMats[m.name] : m;
          });
        } else if (node.material && kMats[node.material.name]) {
          node.material = kMats[node.material.name];
        }
      }
    });

    kartGlb.visible = false;
    return {
      id: kartId,
      group: kartGlb,
      wheels: wheels,
      bodyMat: bodyMat,
      trimMat: trimMat,
      baseBodyRgb: baseBodyRgb,
      baseTrimRgb: baseTrimRgb,
      mats: kMats,
    };
  }

  function selectRigKartVariant(rig, kartId) {
    if (!rig || !rig.kartVariants) return null;
    var resolved = rig.kartVariants[kartId]
      ? kartId
      : (rig.kartVariants.box_rookie ? 'box_rookie' : Object.keys(rig.kartVariants)[0]);
    if (!resolved) return null;
    var keys = Object.keys(rig.kartVariants);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      rig.kartVariants[k].group.visible = k === resolved;
    }
    var active = rig.kartVariants[resolved];
    rig.activeKartId = resolved;
    rig.wheels = active.wheels;
    rig.kartMat.body = active.bodyMat;
    rig.kartMat.trim = active.trimMat;
    rig.usingGlbKart = true;
    return active;
  }

  function upgradeRigWithGlb(THREE, rig, glbCache, tex) {
    if (!rig || !glbCache) return;

    if (!rig.glbKartApplied && (glbCache.kartBox || glbCache.kartReno || glbCache.kartApex)) {
      if (rig.procKartMesh) rig.procKartMesh.visible = false;
      var defs = [
        ['box_rookie', glbCache.kartBox],
        ['mecha_reno', glbCache.kartReno],
        ['apex_aurora', glbCache.kartApex],
      ];
      for (var di = 0; di < defs.length; di++) {
        var kid = defs[di][0];
        var src = defs[di][1];
        if (!src) continue;
        var variant = buildGlbKartVariant(THREE, src, kid, tex);
        if (variant) {
          rig.root.add(variant.group);
          rig.kartVariants[kid] = variant;
        }
      }
      selectRigKartVariant(rig, rig.activeKartId || 'box_rookie');
      rig.glbKartApplied = true;
      rig.lastKartKey = '';
    }

    if (glbCache.driverCat && !rig.glbDriverApplied) {
      if (rig.procCatMesh) rig.procCatMesh.visible = false;
      var drvGlb = glbCache.driverCat.clone(true);
      drvGlb.scale.set(1.06, 1.06, 1.06);
      drvGlb.position.set(0, -0.03, 0);

      var dMats = {
        cat_fur: new THREE.MeshPhysicalMaterial({
          color: 0x16181e,
          roughness: 0.80,
          metalness: 0.0,
          sheen: 0.62,
          sheenRoughness: 0.56,
          sheenColor: new THREE.Color(0x525d76),
          envMapIntensity: 0.34,
        }),
        cat_ear_pink: new THREE.MeshPhysicalMaterial({
          color: 0xf092a6,
          roughness: 0.62,
          metalness: 0.0,
          sheen: 0.45,
          sheenColor: new THREE.Color(0xffccd6),
        }),
        cat_eye_iris: new THREE.MeshStandardMaterial({
          color: 0x30d898,
          emissive: new THREE.Color(0x22b878),
          emissiveIntensity: 0.52,
          roughness: 0.08,
        }),
        cat_eye_pupil: new THREE.MeshStandardMaterial({
          color: 0x090b0f,
          roughness: 0.06,
          metalness: 0.06,
        }),
        cat_eye_glint: new THREE.MeshBasicMaterial({
          color: 0xffffff,
        }),
        cat_nose: new THREE.MeshStandardMaterial({
          color: 0xf48ca0,
          roughness: 0.36,
        }),
        cat_goggle_brass: new THREE.MeshStandardMaterial({
          color: 0xdca43c,
          metalness: 0.86,
          roughness: 0.22,
          envMapIntensity: 1.38,
        }),
        cat_goggle_glass: new THREE.MeshPhysicalMaterial({
          color: 0x3e2d20,
          metalness: 0.24,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.65,
        }),
        cat_goggle_strap: new THREE.MeshStandardMaterial({
          color: 0x5c361c,
          roughness: 0.58,
          metalness: 0.04,
        }),
        cat_scarf: new THREE.MeshPhysicalMaterial({
          color: 0xd61e24,
          roughness: 0.56,
          metalness: 0.0,
          sheen: 0.50,
          sheenRoughness: 0.56,
          sheenColor: new THREE.Color(0xff6b6b),
        }),
      };

      var scarfNode = null;
      var goggleNodes = [];
      drvGlb.traverse(function (node) {
        if (node.name === 'ScarfTails') scarfNode = node;
        if (node.name && node.name.indexOf('Goggles') === 0) goggleNodes.push(node);
        if (node.isMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          node.userData.sharedGlb = true;
          if (Array.isArray(node.material)) {
            node.material = node.material.map(function (m) {
              return (m && dMats[m.name]) ? dMats[m.name] : m;
            });
          } else if (node.material && dMats[node.material.name]) {
            node.material = dMats[node.material.name];
          }
        }
      });

      rig.racerPivot.add(drvGlb);
      rig.catMesh = drvGlb;
      rig.racerMat.fur = dMats.cat_fur;
      rig.racerMat.ear_pink = dMats.cat_ear_pink;
      rig.racerMat.eye = dMats.cat_eye_iris;
      rig.racerMat.nose = dMats.cat_nose;
      rig.racerMat.scarf = dMats.cat_scarf;
      rig.racerMat.scarf_hi = null;
      if (scarfNode) {
        rig.catScarfTails = scarfNode;
        rig.catScarfBaseRotY = scarfNode.rotation.y;
        rig.catScarfBaseRotZ = scarfNode.rotation.z;
      }
      rig.goggleNodes = goggleNodes;
      rig.glbDriverApplied = true;
      rig.lastDriverKey = '';
    }
  }

  /* --------------------------------------------------- 3D Item Mode Props & Boost Pads */

  function createBoostPadTexture(THREE) {
    var c = makeCanvas(256, 512);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 512);
    // Dark brushed metal pad rail frame
    ctx.fillStyle = 'rgba(10, 24, 52, 0.88)';
    roundRect2D(ctx, 14, 6, 228, 500, 22);
    ctx.fill();
    ctx.strokeStyle = '#3ef2ff';
    ctx.lineWidth = 8;
    ctx.stroke();

    // 4 Glowing Cyan-Gold Forward Chevron Arrows (Canvas UP = track forward!)
    for (var i = 0; i < 4; i++) {
      var cy = 78 + i * 114;
      var g = ctx.createLinearGradient(0, cy - 42, 0, cy + 44);
      g.addColorStop(0, '#fff8b0');
      g.addColorStop(0.45, '#3ef6ff');
      g.addColorStop(1, '#0888ff');
      poly2D(ctx, [
        [128, cy - 44],
        [218, cy + 16],
        [218, cy + 46],
        [128, cy - 12],
        [38,  cy + 46],
        [38,  cy + 16],
      ], g);
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }

  function createItemBoxTexture(THREE) {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#ff5cc8');
    g.addColorStop(0.35, '#ffd438');
    g.addColorStop(0.70, '#2ce8ff');
    g.addColorStop(1, '#7c5cff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.fillStyle = 'rgba(18, 22, 54, 0.28)';
    roundRect2D(ctx, 30, 30, 196, 196, 26);
    ctx.fill();
    drawPawPrint2D(ctx, 128, 128, 62, 'rgba(255, 255, 255, 0.96)');
    ctx.fillStyle = '#142048';
    ctx.font = '900 58px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 146);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  function createBananaMesh(THREE) {
    var grp = new THREE.Group();
    var peelMat = new THREE.MeshStandardMaterial({ color: 0xffd824, roughness: 0.42, metalness: 0.06 });
    var tipMat = new THREE.MeshStandardMaterial({ color: 0x4b2e12, roughness: 0.72 });
    var core = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), peelMat);
    core.position.y = 0.42; core.castShadow = true; grp.add(core);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.18, 8), tipMat);
    stem.position.y = 0.80; grp.add(stem);
    for (var i = 0; i < 3; i++) {
      var a = (i / 3) * TAU;
      var petal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.68), peelMat);
      petal.position.set(Math.sin(a) * 0.34, 0.16, Math.cos(a) * 0.34);
      petal.rotation.set(0.32, a, 0);
      petal.castShadow = true;
      grp.add(petal);
    }
    return grp;
  }

  function createMissileMesh(THREE) {
    var grp = new THREE.Group();
    var bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f8fc, roughness: 0.24, metalness: 0.38, clearcoat: 0.8 });
    var redMat = new THREE.MeshPhysicalMaterial({ color: 0xe8242c, roughness: 0.26, metalness: 0.32, clearcoat: 0.8 });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0xffb830, toneMapped: false });

    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.65, 14), bodyMat);
    body.rotation.x = Math.PI * 0.5; body.castShadow = true; grp.add(body);
    var nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 14), redMat);
    nose.rotation.x = -Math.PI * 0.5; nose.position.z = -1.10; grp.add(nose);
    // Cute Cat-Ear Stabilizer Fins on Missile!
    var earL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 6), redMat);
    earL.position.set(-0.22, 0.24, -0.45); earL.rotation.z = 0.45; grp.add(earL);
    var earR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 6), redMat);
    earR.position.set( 0.22, 0.24, -0.45); earR.rotation.z = -0.45; grp.add(earR);
    for (var fi = 0; fi < 4; fi++) {
      var fa = (fi / 4) * TAU;
      var fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.40), redMat);
      fin.position.set(Math.sin(fa) * 0.26, Math.cos(fa) * 0.26, 0.66);
      fin.rotation.z = -fa;
      grp.add(fin);
    }
    var jet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), glowMat);
    jet.position.z = 0.94; grp.add(jet);
    return grp;
  }

  function disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse(function (node) {
      var isShared = Boolean(node.userData && node.userData.sharedGlb);
      if (!isShared && node.geometry && typeof node.geometry.dispose === 'function') node.geometry.dispose();
      if (!isShared && node.material) {
        if (Array.isArray(node.material)) {
          for (var i = 0; i < node.material.length; i++) {
            if (node.material[i] && typeof node.material[i].dispose === 'function') node.material[i].dispose();
          }
        } else if (typeof node.material.dispose === 'function') {
          node.material.dispose();
        }
      }
    });
  }

  /* --------------------------------------------------- Pre-Allocated Dynamic VFX Pool */

  function createDynamicFxMesh(THREE, maxQuads, material) {
    var maxVerts = maxQuads * 6;
    var pos = new Float32Array(maxVerts * 3);
    var uv = new Float32Array(maxVerts * 2);
    var col = new Float32Array(maxVerts * 4);
    var geo = new THREE.BufferGeometry();
    var posAttr = new THREE.BufferAttribute(pos, 3);
    var uvAttr = new THREE.BufferAttribute(uv, 2);
    var colAttr = new THREE.BufferAttribute(col, 4);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    uvAttr.setUsage(THREE.DynamicDrawUsage);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('uv', uvAttr);
    geo.setAttribute('color', colAttr);
    geo.setDrawRange(0, 0);

    var mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;

    var count = 0;

    function reset() {
      count = 0;
    }

    function pushQuad(
      x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3,
      u0, v0, u1, v1, u2, v2, u3, v3,
      r0, g0, b0, a0, r1, g1, b1, a1, r2, g2, b2, a2, r3, g3, b3, a3
    ) {
      if (count + 6 > maxVerts) return;
      var p = count * 3, t = count * 2, c = count * 4;
      // Tri 1: 0, 1, 2
      pos[p] = x0; pos[p + 1] = y0; pos[p + 2] = z0;
      pos[p + 3] = x1; pos[p + 4] = y1; pos[p + 5] = z1;
      pos[p + 6] = x2; pos[p + 7] = y2; pos[p + 8] = z2;
      // Tri 2: 0, 2, 3
      pos[p + 9] = x0; pos[p + 10] = y0; pos[p + 11] = z0;
      pos[p + 12] = x2; pos[p + 13] = y2; pos[p + 14] = z2;
      pos[p + 15] = x3; pos[p + 16] = y3; pos[p + 17] = z3;

      uv[t] = u0; uv[t + 1] = v0;
      uv[t + 2] = u1; uv[t + 3] = v1;
      uv[t + 4] = u2; uv[t + 5] = v2;
      uv[t + 6] = u0; uv[t + 7] = v0;
      uv[t + 8] = u2; uv[t + 9] = v2;
      uv[t + 10] = u3; uv[t + 11] = v3;

      col[c] = r0; col[c + 1] = g0; col[c + 2] = b0; col[c + 3] = a0;
      col[c + 4] = r1; col[c + 5] = g1; col[c + 6] = b1; col[c + 7] = a1;
      col[c + 8] = r2; col[c + 9] = g2; col[c + 10] = b2; col[c + 11] = a2;
      col[c + 12] = r0; col[c + 13] = g0; col[c + 14] = b0; col[c + 15] = a0;
      col[c + 16] = r2; col[c + 17] = g2; col[c + 18] = b2; col[c + 19] = a2;
      col[c + 20] = r3; col[c + 21] = g3; col[c + 22] = b3; col[c + 23] = a3;

      count += 6;
    }

    function commit() {
      geo.setDrawRange(0, count);
      if (count > 0) {
        if (typeof posAttr.clearUpdateRanges === 'function' && typeof posAttr.addUpdateRange === 'function') {
          posAttr.clearUpdateRanges();
          posAttr.addUpdateRange(0, count * 3);
          uvAttr.clearUpdateRanges();
          uvAttr.addUpdateRange(0, count * 2);
          colAttr.clearUpdateRanges();
          colAttr.addUpdateRange(0, count * 4);
        } else if (posAttr.updateRange) {
          posAttr.updateRange.offset = 0;
          posAttr.updateRange.count = count * 3;
          uvAttr.updateRange.offset = 0;
          uvAttr.updateRange.count = count * 2;
          colAttr.updateRange.offset = 0;
          colAttr.updateRange.count = count * 4;
        }
        posAttr.needsUpdate = true;
        uvAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
      mesh.visible = count > 0;
    }

    return { mesh: mesh, reset: reset, pushQuad: pushQuad, commit: commit };
  }

  /* --------------------------------------------------- Radial Speed Blur + Chromatic ShaderPass */

  var SPEED_BLUR_SHADER = {
    uniforms: {
      tDiffuse: { value: null },
      uBlurAmount: { value: 0.0 },
    },
    vertexShader:
      'varying vec2 vUv;\n' +
      'void main(){\n' +
      '  vUv = uv;\n' +
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n' +
      '}\n',
    fragmentShader:
      'uniform sampler2D tDiffuse;\n' +
      'uniform float uBlurAmount;\n' +
      'varying vec2 vUv;\n' +
      'void main(){\n' +
      '  if (uBlurAmount < 0.0004) {\n' +
      '    gl_FragColor = texture2D(tDiffuse, vUv);\n' +
      '    return;\n' +
      '  }\n' +
      '  vec2 dir = vUv - vec2(0.5, 0.48);\n' +
      '  float dist = length(dir);\n' +
      '  float edgeMask = smoothstep(0.18, 0.72, dist);\n' +
      '  vec2 stepVec = dir * (edgeMask * uBlurAmount);\n' +
      '  vec3 acc = vec3(0.0);\n' +
      '  acc += texture2D(tDiffuse, vUv).rgb * 0.22;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 0.25).rgb * 0.18;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 0.55).rgb * 0.16;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 0.85).rgb * 0.14;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 1.15).rgb * 0.12;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 1.45).rgb * 0.10;\n' +
      '  acc += texture2D(tDiffuse, vUv - stepVec * 1.80).rgb * 0.08;\n' +
      '  // Subtle peripheral chromatic velocity fringe (center KuroCat & kart stay 100% razor-sharp!)\n' +
      '  vec2 caOff = dir * (smoothstep(0.32, 0.78, dist) * uBlurAmount * 0.36);\n' +
      '  float rCh = texture2D(tDiffuse, vUv + caOff).r;\n' +
      '  float bCh = texture2D(tDiffuse, vUv - caOff).b;\n' +
      '  acc.r = mix(acc.r, rCh, 0.32);\n' +
      '  acc.b = mix(acc.b, bCh, 0.32);\n' +
      '  gl_FragColor = vec4(acc, 1.0);\n' +
      '}\n',
  };

  /* --------------------------------------------------- Main Renderer Factory */

  function createRenderer(canvas, track) {
    var THREE = typeof window !== 'undefined' ? window.THREE : null;
    if (!THREE) return null;
    var POST = (typeof window !== 'undefined' && window.THREE_POST) || null;

    var useComposer = Boolean(POST && POST.EffectComposer && POST.RenderPass && POST.UnrealBloomPass && POST.ShaderPass && POST.OutputPass);
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !useComposer,
        powerPreference: 'high-performance',
      });
    } catch (_e) {
      return null;
    }

    // IMPORTANT: skill.js already scales canvas.width/height by DPR — keep pixelRatio strictly 1!
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap || THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    var initW = Math.max(320, canvas.width || 960);
    var initH = Math.max(240, canvas.height || 540);
    renderer.setSize(initW, initH, false);

    var maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 4);

    // Scene + Summer Sky Fallback + Crisp Clear Mediterranean Distance Haze
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x52a8f6);
    scene.fog = new THREE.FogExp2(0x8bc6f2, 0.00054);

    var camera = new THREE.PerspectiveCamera(61, initW / Math.max(1, initH), 0.4, 980);

    // Single-Active Sky Panorama + PMREM Environment (disposes previous sky on switch to prevent WebView2 GPU OOM!)
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var activeSkyEnv = null;
    var activeSkyKey = 'sky';
    var loadedSkyKey = '';
    var activeSunDir = [SUN_X, SUN_Y, SUN_Z];

    function applySkyImage(skyKey, img) {
      if (!img || activeSkyKey !== skyKey) return;
      var skyTex = new THREE.Texture(img);
      skyTex.colorSpace = THREE.SRGBColorSpace;
      skyTex.mapping = THREE.EquirectangularReflectionMapping;
      skyTex.wrapS = THREE.RepeatWrapping;
      skyTex.wrapT = THREE.ClampToEdgeWrapping;
      skyTex.needsUpdate = true;
      var envRT = pmrem.fromEquirectangular(skyTex);
      var prev = activeSkyEnv;
      activeSkyEnv = { skyTex: skyTex, envRT: envRT };
      loadedSkyKey = skyKey;
      scene.background = skyTex;
      scene.environment = envRT.texture;
      if (prev) {
        if (prev.skyTex) prev.skyTex.dispose();
        if (prev.envRT) prev.envRT.dispose();
      }
    }

    function requestSkyKey(skyKey, fallbackBgHex) {
      activeSkyKey = skyKey || 'sky';
      if (loadedSkyKey === activeSkyKey && activeSkyEnv) {
        scene.background = activeSkyEnv.skyTex;
        scene.environment = activeSkyEnv.envRT.texture;
        return;
      }
      if (typeof fallbackBgHex === 'number') {
        scene.background = new THREE.Color(fallbackBgHex);
      }
      var mapLib = (typeof window !== 'undefined' && window.CAT_GP_TEXTURES_MAPS) || {};
      var hdLib = (typeof window !== 'undefined' && window.CAT_GP_TEXTURES_HD) || {};
      var uri = mapLib[activeSkyKey] || hdLib[activeSkyKey];
      if (uri && typeof uri === 'string') {
        var keySnap = activeSkyKey;
        var img = new Image();
        img.onload = function () { applySkyImage(keySnap, img); };
        img.src = uri;
      }
    }

    function handleSkyImage(img) {
      applySkyImage('sky', img);
    }

    var tex = createTextureSuite(THREE, maxAniso, handleSkyImage);
    var boostPadTex = createBoostPadTexture(THREE);
    var itemBoxTex = createItemBoxTexture(THREE);

    // Lean 1024x1024 PCFShadowMap (4x lower GPU VRAM in KuroCat's shared single-renderer WebView2!)
    var hemiLight = new THREE.HemisphereLight(0x78b8fa, 0x624630, 0.46);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(0xffefc4, 3.15);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -78;
    sunLight.shadow.camera.right = 78;
    sunLight.shadow.camera.top = 78;
    sunLight.shadow.camera.bottom = -78;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    sunLight.shadow.bias = -0.00045;
    sunLight.shadow.normalBias = 0.045;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Dynamic Exhaust PointLight behind local kart (tints asphalt softly without bleaching kart!)
    var exhaustLight = new THREE.PointLight(0x1688ff, 0, 13, 1.8);
    scene.add(exhaustLight);

    // Lean Multi-Pass HDR Post-Processing (samples:0 avoids 4x MSAA VRAM boom in WebView2!)
    var composer = null;
    var bloomPass = null;
    var speedBlurPass = null;
    if (POST && POST.EffectComposer && POST.RenderPass && POST.UnrealBloomPass && POST.ShaderPass && POST.OutputPass) {
      var rtOpts = {
        type: THREE.HalfFloatType,
        samples: 0,
      };
      var hdrRT = new THREE.WebGLRenderTarget(initW, initH, rtOpts);
      composer = new POST.EffectComposer(renderer, hdrRT);
      composer.setPixelRatio(1);
      composer.setSize(initW, initH);

      var renderPass = new POST.RenderPass(scene, camera);
      bloomPass = new POST.UnrealBloomPass(
        new THREE.Vector2(Math.max(160, Math.round(initW * 0.5)), Math.max(120, Math.round(initH * 0.5))),
        0.17,
        0.24,
        1.38
      );
      speedBlurPass = new POST.ShaderPass(SPEED_BLUR_SHADER);
      var outputPass = new POST.OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(speedBlurPass);
      composer.addPass(outputPass);
    }

    // Decode Sculta 3D Assets (and immediately drop raw JSON mesh table to free V8 heap!)
    var meshLib = (typeof window !== 'undefined' && window.CAT_GP_MESHES) || {};
    var scultaStatic = {};
    var staticKeys = ['greenArch', 'factoryGate', 'ferrisWheel', 'chevronBarrier', 'crane', 'lamp', 'crates', 'tree'];
    for (var sk = 0; sk < staticKeys.length; sk++) {
      var key = staticKeys[sk];
      if (meshLib[key]) {
        scultaStatic[key] = {
          geo: decodeScultaGeometry(THREE, meshLib[key], false),
          mats: makeScultaStaticMaterials(THREE, meshLib[key]),
        };
      }
    }
    var kartSrc = meshLib.superkart || null;
    var racerSrc = meshLib.racer || null;
    if (typeof window !== 'undefined') window.CAT_GP_MESHES = null;

    // Multi-Map World Container + Boost Pads + Floating Item Boxes + Dynamic Hazards & Missiles!
    var currentWorldGroup = null;
    var currentWorldAnim = null;
    var currentWorldDispose = null;
    var currentMapId = '';
    var activeTrack = track;
    var glbCache = (typeof window !== 'undefined' && window.CatBoxGpGlb && window.CatBoxGpGlb.getCache)
      ? window.CatBoxGpGlb.getCache()
      : null;
    var boostPadGroup = new THREE.Group();
    scene.add(boostPadGroup);

    var shortcutGroup = new THREE.Group();
    scene.add(shortcutGroup);

    var flyJumpGroup = new THREE.Group();
    scene.add(flyJumpGroup);

    var flyAnimHooks = [];

    // Crisp Glowing Golden-Cyan "⚡ 近道 >>>" Arch Banner Canvas Texture
    var shortcutSignTex = (function () {
      var c = makeCanvas(512, 128);
      var g = c.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 512, 0);
      bg.addColorStop(0, '#0a1834');
      bg.addColorStop(0.5, '#192b58');
      bg.addColorStop(1, '#0a1834');
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 128);
      g.strokeStyle = '#ffcf40';
      g.lineWidth = 8;
      g.strokeRect(4, 4, 504, 120);
      g.fillStyle = '#38f0ff';
      for (var ci = 0; ci < 3; ci++) {
        var bx = 26 + ci * 28;
        g.beginPath();
        g.moveTo(bx, 30); g.lineTo(bx + 18, 64); g.lineTo(bx, 98);
        g.lineTo(bx + 12, 98); g.lineTo(bx + 30, 64); g.lineTo(bx + 12, 30);
        g.closePath(); g.fill();
        var rx = 472 - ci * 28;
        g.beginPath();
        g.moveTo(rx, 30); g.lineTo(rx - 18, 64); g.lineTo(rx, 98);
        g.lineTo(rx - 12, 98); g.lineTo(rx - 30, 64); g.lineTo(rx - 12, 30);
        g.closePath(); g.fill();
      }
      g.fillStyle = '#ffe574';
      g.font = '900 54px "Microsoft YaHei", "PingFang SC", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('⚡ 近道 SHORTCUT', 256, 66);
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();

    var boostPadMat = new THREE.MeshBasicMaterial({
      map: boostPadTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      toneMapped: false,
    });

    function clearOwnedGroup(grp) {
      while (grp.children.length > 0) {
        var child = grp.children[0];
        grp.remove(child);
        disposeObject3D(child);
      }
    }

    function rebuildShortcuts(trk) {
      clearOwnedGroup(shortcutGroup);
      if (!trk || !Array.isArray(trk.shortcuts) || trk.shortcuts.length === 0) return;

      var deckPalette = {
        stone: { deck: 0x3b445e, rail: 0xffc83d, under: 0x5d564c },
        wood: { deck: 0x61422a, rail: 0xffa826, under: 0x3d2818 },
        maple: { deck: 0x6e4a2e, rail: 0xffb830, under: 0x452d1c },
        palace: { deck: 0x5c3438, rail: 0xffcf40, under: 0x8a2422 },
      };

      for (var si = 0; si < trk.shortcuts.length; si++) {
        var sc = trk.shortcuts[si];
        var pts = sc.samples;
        if (!pts || pts.length < 3) continue;
        var pal = deckPalette[sc.style] || deckPalette.stone;

        // 1. Extrude solid 3D Shortcut Road Deck + Glowing Golden Side Curbs + Support Under-Slab
        var dPos = [], dNorm = [], dUv = [], dIdx = [];
        var cPos = [], cNorm = [], cUv = [], cIdx = [];
        var rPos = [], rNorm = [], rIdx = [];
        var deckLift = 0.06;
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          var hw = p.hw;
          var vCoord = p.s / 10.0;
          // Road ribbon
          dPos.push(
            p.x - p.rx * hw, p.y + deckLift, p.z - p.rz * hw,
            p.x + p.rx * hw, p.y + deckLift, p.z + p.rz * hw
          );
          dNorm.push(0, 1, 0, 0, 1, 0);
          dUv.push(0, vCoord, 1, vCoord);
          // Center scrolling cyan-gold chevron lane (narrower than deck)
          var cw = Math.min(2.4, hw * 0.55);
          cPos.push(
            p.x - p.rx * cw, p.y + deckLift + 0.04, p.z - p.rz * cw,
            p.x + p.rx * cw, p.y + deckLift + 0.04, p.z + p.rz * cw
          );
          cNorm.push(0, 1, 0, 0, 1, 0);
          cUv.push(0, p.s / 11.5, 1, p.s / 11.5);
          // Raised luminous golden-amber edge curbs on BOTH sides (skip first/last sample for smooth merge!)
          var curbIn = hw - 0.12;
          var curbOut = hw + 0.45;
          var curbH = (i === 0 || i === pts.length - 1) ? 0.08 : 0.62;
          rPos.push(
            p.x - p.rx * curbOut, p.y + curbH, p.z - p.rz * curbOut,
            p.x - p.rx * curbIn, p.y + curbH, p.z - p.rz * curbIn,
            p.x + p.rx * curbIn, p.y + curbH, p.z + p.rz * curbIn,
            p.x + p.rx * curbOut, p.y + curbH, p.z + p.rz * curbOut
          );
          rNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
          if (i < pts.length - 1) {
            var b2 = i * 2;
            dIdx.push(b2, b2 + 1, b2 + 3, b2, b2 + 3, b2 + 2);
            cIdx.push(b2, b2 + 1, b2 + 3, b2, b2 + 3, b2 + 2);
            var b4 = i * 4;
            rIdx.push(b4, b4 + 1, b4 + 5, b4, b4 + 5, b4 + 4);
            rIdx.push(b4 + 2, b4 + 3, b4 + 7, b4 + 2, b4 + 7, b4 + 6);
          }
        }

        var deckGeo = new THREE.BufferGeometry();
        deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
        deckGeo.setAttribute('normal', new THREE.Float32BufferAttribute(dNorm, 3));
        deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
        deckGeo.setIndex(dIdx);
        var deckMat = new THREE.MeshStandardMaterial({
          color: pal.deck,
          roughness: 0.52,
          metalness: 0.14,
          side: THREE.DoubleSide,
        });
        var deckMesh = new THREE.Mesh(deckGeo, deckMat);
        deckMesh.receiveShadow = true;
        shortcutGroup.add(deckMesh);

        var chevGeo = new THREE.BufferGeometry();
        chevGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
        chevGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cNorm, 3));
        chevGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
        chevGeo.setIndex(cIdx);
        var chevMesh = new THREE.Mesh(chevGeo, boostPadMat);
        chevMesh.renderOrder = 3;
        shortcutGroup.add(chevMesh);

        var railGeo = new THREE.BufferGeometry();
        railGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
        railGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rNorm, 3));
        railGeo.setIndex(rIdx);
        var railMat = new THREE.MeshStandardMaterial({
          color: pal.rail,
          emissive: pal.rail,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.35,
          side: THREE.DoubleSide,
        });
        shortcutGroup.add(new THREE.Mesh(railGeo, railMat));

        // 2. Support pillars beneath elevated shortcuts (e.g. Akina wooden mountain cliff shortcut!)
        var pillarMat = new THREE.MeshStandardMaterial({ color: pal.under, roughness: 0.78, metalness: 0.10 });
        for (var pi = 3; pi < pts.length - 3; pi += 4) {
          var pp = pts[pi];
          var dropH = Math.max(3.0, pp.y + 8.0);
          var pGeo = new THREE.BoxGeometry(pp.hw * 1.9, dropH, 1.35);
          var pMesh = new THREE.Mesh(pGeo, pillarMat);
          pMesh.position.set(pp.x, pp.y - dropH * 0.5 - 0.1, pp.z);
          pMesh.rotation.y = -pp.yaw;
          shortcutGroup.add(pMesh);
        }

        // 3. Iconic Glowing QQ-Speed Entry Archway (`⚡ 近道 SHORTCUT`) right at shortcut entrance!
        var ep = pts[Math.min(2, pts.length - 1)];
        var archGrp = new THREE.Group();
        archGrp.position.set(ep.x, ep.y, ep.z);
        archGrp.rotation.y = -ep.yaw;
        var spanW = ep.hw * 2 + 1.4;
        var archH = 6.2;
        var postMat = new THREE.MeshStandardMaterial({
          color: 0x1a2848,
          emissive: 0x18c8ff,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.55,
        });
        var neonMat = new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false });
        for (var ps = -1; ps <= 1; ps += 2) {
          var post = new THREE.Mesh(new THREE.BoxGeometry(0.75, archH, 0.75), postMat);
          post.position.set(ps * (spanW * 0.5), archH * 0.5, 0);
          archGrp.add(post);
          var strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, archH - 0.8, 0.82), neonMat);
          strip.position.set(ps * (spanW * 0.5), archH * 0.5, 0);
          archGrp.add(strip);
        }
        var signBoard = new THREE.Mesh(
          new THREE.BoxGeometry(spanW + 0.8, 1.75, 0.42),
          new THREE.MeshBasicMaterial({ map: shortcutSignTex, toneMapped: false })
        );
        signBoard.position.set(0, archH - 0.3, 0);
        archGrp.add(signBoard);
        shortcutGroup.add(archGrp);
      }
    }

    function rebuildFlyJumpLandmarks(trk) {
      clearOwnedGroup(flyJumpGroup);
      flyAnimHooks = [];
      if (!trk || !Array.isArray(trk.flyJumps) || trk.flyJumps.length === 0) return;
      var samples = trk.samples;
      if (!samples || !samples.length) return;
      var N = trk.sampleCount || samples.length;

      for (var fi = 0; fi < trk.flyJumps.length; fi++) {
        var fj = trk.flyJumps[fi];
        var tFr = samples[((fj.takeoffIndex % N) + N) % N];
        var pFr = samples[((fj.propIndex % N) + N) % N];
        if (!tFr || !pFr) continue;

        // 1. Glowing Golden-Cyan Takeoff Guide Pillars + Launch Lip Chevrons at the cliff crest!
        var lipGrp = new THREE.Group();
        lipGrp.position.set(tFr.x, tFr.y, tFr.z);
        lipGrp.rotation.y = -tFr.yaw;
        var lipBeaconMat = new THREE.MeshStandardMaterial({
          color: 0xffc830,
          emissive: 0xff9818,
          emissiveIntensity: 0.95,
          roughness: 0.3,
          metalness: 0.4,
        });
        var lipCyanMat = new THREE.MeshBasicMaterial({ color: 0x3ef0ff, toneMapped: false });
        for (var ls = -1; ls <= 1; ls += 2) {
          var pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.6, 8), lipBeaconMat);
          pillar.position.set(ls * (tFr.hw + 0.65), 2.3, 0);
          lipGrp.add(pillar);
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 8, 16), lipCyanMat);
          ring.position.set(ls * (tFr.hw + 0.65), 4.4, 0);
          ring.rotation.x = Math.PI * 0.5;
          lipGrp.add(ring);
        }
        // Bright glowing launch ramp apron pad right at the crest
        var lipPad = new THREE.Mesh(
          new THREE.PlaneGeometry(tFr.hw * 1.65, 8.5),
          boostPadMat
        );
        lipPad.rotation.x = -Math.PI * 0.5;
        lipPad.position.set(0, 0.14, 2.5);
        lipPad.renderOrder = 4;
        lipGrp.add(lipPad);
        flyJumpGroup.add(lipGrp);

        // 2. Signature 3D Set-Piece Positioned Cleanly Below the Airborne Jump Arc (`pFr`)!
        // Placed flanking & bridging underneath the chasm so jumping cars soar dramatically RIGHT OVER it!
        var baseY = Math.min(pFr.y, tFr.y - 4.2);
        var setGrp = new THREE.Group();
        setGrp.position.set(pFr.x, baseY, pFr.z);
        setGrp.rotation.y = -pFr.yaw;

        if (fj.kind === 'sailboat_arch') {
          // Sunken Golden Sunset Canal + Moored Tall-Mast Sailboat right beneath the elevated stone jump!
          var canal = new THREE.Mesh(
            new THREE.PlaneGeometry(54, 18),
            new THREE.MeshStandardMaterial({ color: 0x1680b8, emissive: 0x0c3d64, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.35 })
          );
          canal.rotation.x = -Math.PI * 0.5;
          canal.position.set(0, -1.6, 0);
          setGrp.add(canal);

          // Twin sailboats flanking & sailing under the jump trajectory (masts kept cleanly outside road width or below arc!)
          var woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.7 });
          var sailMat = new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd27a, emissiveIntensity: 0.28, roughness: 0.5, side: THREE.DoubleSide });
          var boatGroup = new THREE.Group();
          for (var bs = -1; bs <= 1; bs += 2) {
            var boat = new THREE.Group();
            boat.position.set(bs * (pFr.hw + 6.5), -1.1, bs * 2.5);
            boat.rotation.y = bs > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            var hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 10.5), woodMat);
            hull.position.y = 0.7;
            boat.add(hull);
            var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.2, 8), woodMat);
            mast.position.set(0, 5.2, 0);
            boat.add(mast);
            var sail = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2), sailMat);
            sail.position.set(0.3, 5.6, 0);
            sail.rotation.y = Math.PI * 0.44;
            boat.add(sail);
            boatGroup.add(boat);
          }
          setGrp.add(boatGroup);
          (function (bg) {
            flyAnimHooks.push(function (_dt, phase) {
              bg.position.y = Math.sin(phase * 0.9) * 0.26;
              bg.rotation.z = Math.sin(phase * 0.65) * 0.025;
            });
          })(boatGroup);
        } else if (fj.kind === 'ravine_bridge') {
          // Akina Mountain Ravine Red Timber Torii Gorge Framing the Cliff Drop!
          var redMat = new THREE.MeshStandardMaterial({ color: 0xd92e24, emissive: 0x6b1008, emissiveIntensity: 0.45, roughness: 0.48 });
          var darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x1d2332, roughness: 0.55 });
          var spanG = pFr.hw * 2 + 5.5;
          for (var ts = -1; ts <= 1; ts += 2) {
            var tCol = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 13.5, 10), redMat);
            tCol.position.set(ts * (spanG * 0.5), 3.8, 0);
            setGrp.add(tCol);
          }
          var topBeam = new THREE.Mesh(new THREE.BoxGeometry(spanG + 5.0, 1.1, 1.5), darkRoofMat);
          topBeam.position.set(0, 10.6, 0);
          setGrp.add(topBeam);
          var subBeam = new THREE.Mesh(new THREE.BoxGeometry(spanG + 2.4, 0.72, 0.9), redMat);
          subBeam.position.set(0, 9.2, 0);
          setGrp.add(subBeam);
          // Glowing waterfall stream ribbon pouring down the cliff chasm below
          var stream = new THREE.Mesh(
            new THREE.PlaneGeometry(46, 14),
            new THREE.MeshBasicMaterial({ color: 0x48d8ff, transparent: true, opacity: 0.58 })
          );
          stream.rotation.x = -Math.PI * 0.5;
          stream.position.set(0, -1.8, 0);
          setGrp.add(stream);
        } else if (fj.kind === 'neon_train') {
          // Moonlit Neon Express Mountain Railway Crossing Beneath the Valley Jump!
          var trackBeam = new THREE.Mesh(
            new THREE.BoxGeometry(66, 1.4, 5.2),
            new THREE.MeshStandardMaterial({ color: 0x2c3448, roughness: 0.55, metalness: 0.45 })
          );
          trackBeam.position.set(0, -4.0, 0);
          setGrp.add(trackBeam);

          var trainGrp = new THREE.Group();
          var bodyMat = new THREE.MeshStandardMaterial({ color: 0xeaf4ff, emissive: 0x2a66cc, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.55 });
          var winMat = new THREE.MeshBasicMaterial({ color: 0xffe478, toneMapped: false });
          var neonStripeMat = new THREE.MeshBasicMaterial({ color: 0x28f0ff, toneMapped: false });
          for (var tc = -1; tc <= 1; tc++) {
            var car = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.0, 3.2), bodyMat);
            car.position.set(tc * 14.5, -1.8, 0);
            trainGrp.add(car);
            var win = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.9, 3.3), winMat);
            win.position.set(tc * 14.5, -1.45, 0);
            trainGrp.add(win);
            var stripe = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.26, 3.32), neonStripeMat);
            stripe.position.set(tc * 14.5, -2.5, 0);
            trainGrp.add(stripe);
          }
          setGrp.add(trainGrp);
          (function (tg) {
            flyAnimHooks.push(function (_dt, phase) {
              tg.position.x = Math.sin(phase * 0.45) * 20.0;
            });
          })(trainGrp);
        } else if (fj.kind === 'watermill_barn') {
          // Crimson-Roofed Autumn Watermill Barn + Giant Spinning Wooden Waterwheel + Amber Stream!
          var creek = new THREE.Mesh(
            new THREE.PlaneGeometry(56, 15),
            new THREE.MeshStandardMaterial({ color: 0x2692a6, emissive: 0x164a56, emissiveIntensity: 0.3, roughness: 0.18 })
          );
          creek.rotation.x = -Math.PI * 0.5;
          creek.position.set(0, -1.5, 0);
          setGrp.add(creek);

          var wallMat = new THREE.MeshStandardMaterial({ color: 0xefe0c4, roughness: 0.78 });
          var roofMat = new THREE.MeshStandardMaterial({ color: 0xc23622, roughness: 0.62 });
          var oakMat = new THREE.MeshStandardMaterial({ color: 0x6b4222, roughness: 0.72 });
          var wheels = [];
          for (var ws = -1; ws <= 1; ws += 2) {
            var barn = new THREE.Group();
            barn.position.set(ws * (pFr.hw + 7.2), -1.3, 0);
            var body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 8.8), wallMat);
            body.position.y = 2.7;
            barn.add(body);
            var roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.6, 4), roofMat);
            roof.position.y = 7.2;
            roof.rotation.y = Math.PI * 0.25;
            barn.add(roof);
            // Spinning waterwheel on road-facing wall
            var wheel = new THREE.Group();
            wheel.position.set(-ws * 4.0, 2.5, 0);
            var rim = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.26, 8, 18), oakMat);
            rim.rotation.y = Math.PI * 0.5;
            wheel.add(rim);
            for (var sp = 0; sp < 6; sp++) {
              var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.8, 0.26), oakMat);
              spoke.rotation.x = (sp / 6) * Math.PI;
              wheel.add(spoke);
            }
            barn.add(wheel);
            wheels.push(wheel);
            setGrp.add(barn);
          }
          (function (wList) {
            flyAnimHooks.push(function (dt) {
              for (var wi = 0; wi < wList.length; wi++) {
                wList[wi].rotation.x = (wList[wi].rotation.x + dt * 1.45) % TAU;
              }
            });
          })(wheels);
        } else if (fj.kind === 'dragon_boat') {
          // Ornate Imperial Golden Cat Dragon Boat gliding across the Lotus Pond beneath the bridge jump!
          var hullMat = new THREE.MeshStandardMaterial({ color: 0xc6241c, roughness: 0.42, metalness: 0.2 });
          var goldMat = new THREE.MeshStandardMaterial({ color: 0xffca38, emissive: 0xc47e00, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.65 });
          var glowMat = new THREE.MeshBasicMaterial({ color: 0xff5436, toneMapped: false });
          var dbGrp = new THREE.Group();
          for (var ds = -1; ds <= 1; ds += 2) {
            var db = new THREE.Group();
            db.position.set(ds * (pFr.hw + 7.5), -1.6, ds * 1.5);
            db.rotation.y = ds > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            var hull2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 13.0), hullMat);
            hull2.position.y = 0.7;
            db.add(hull2);
            var prow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 6), goldMat);
            prow.position.set(0, 2.6, -6.6);
            prow.rotation.x = -0.5;
            db.add(prow);
            var canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 6.4), goldMat);
            canopy.position.set(0, 3.8, 0);
            db.add(canopy);
            for (var lp = -2; lp <= 2; lp += 2) {
              var lant = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), glowMat);
              lant.position.set(0, 3.1, lp * 1.4);
              db.add(lant);
            }
            dbGrp.add(db);
          }
          setGrp.add(dbGrp);
          (function (dg) {
            flyAnimHooks.push(function (_dt, phase) {
              dg.position.y = Math.sin(phase * 0.95) * 0.24;
            });
          })(dbGrp);
        } else if (fj.kind === 'jade_teahouse') {
          // Twin Jade-Tiled Chinese Flying-Eaves Teahouse Pavilions + Glowing Red Lantern Canopy!
          var jadeMat = new THREE.MeshStandardMaterial({ color: 0x1b7a5e, emissive: 0x0a382c, emissiveIntensity: 0.3, roughness: 0.36, metalness: 0.22 });
          var vermMat = new THREE.MeshStandardMaterial({ color: 0xbd241d, roughness: 0.55 });
          var lanMat = new THREE.MeshBasicMaterial({ color: 0xff5a2b, toneMapped: false });
          for (var js = -1; js <= 1; js += 2) {
            var pav = new THREE.Group();
            pav.position.set(js * (pFr.hw + 7.0), -1.0, 0);
            var baseP = new THREE.Mesh(new THREE.BoxGeometry(7.0, 4.6, 8.6), vermMat);
            baseP.position.y = 2.3;
            pav.add(baseP);
            var roof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.4, 4), jadeMat);
            roof1.position.y = 5.6;
            roof1.rotation.y = Math.PI * 0.25;
            pav.add(roof1);
            var roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.0, 4), jadeMat);
            roof2.position.y = 7.4;
            roof2.rotation.y = Math.PI * 0.25;
            pav.add(roof2);
            setGrp.add(pav);
          }
          // Glowing giant red lantern line suspended along outer jump chasm
          for (var li = -2; li <= 2; li++) {
            var bigLan = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), lanMat);
            bigLan.position.set(li * 4.4, 9.6, 0);
            setGrp.add(bigLan);
          }
        }

        flyJumpGroup.add(setGrp);
      }
    }

    function sampleTrackFrameLocal(trk, s) {
      var samples = trk && trk.samples;
      if (!samples || samples.length === 0) return null;
      var N = trk.sampleCount || samples.length;
      var len = trk.trackLength || (N * (trk.stepLen || 3.0));
      var step = trk.stepLen || (len / N);
      var norm = ((s % len) + len) % len;
      var fIdx = norm / step;
      var i0 = Math.floor(fIdx) % N;
      var i1 = (i0 + 1) % N;
      var t = fIdx - Math.floor(fIdx);
      var a = samples[i0], b = samples[i1];
      var tx = a.tx + (b.tx - a.tx) * t;
      var ty = a.ty + (b.ty - a.ty) * t;
      var tz = a.tz + (b.tz - a.tz) * t;
      var tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;
      var rx = a.rx + (b.rx - a.rx) * t;
      var rz = a.rz + (b.rz - a.rz) * t;
      var rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen; rz /= rLen;
      var ux = -rz * ty;
      var uy = rz * tx - rx * tz;
      var uz = rx * ty;
      var uLen = Math.hypot(ux, uy, uz) || 1;
      ux /= uLen; uy /= uLen; uz /= uLen;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        tx: tx, ty: ty, tz: tz,
        rx: rx, ry: 0, rz: rz,
        ux: ux, uy: uy, uz: uz,
        hw: a.hw + (b.hw - a.hw) * t,
        pipe: (a.pipe || 0) + ((b.pipe || 0) - (a.pipe || 0)) * t,
      };
    }

    function rebuildBoostPads(trk) {
      while (boostPadGroup.children.length > 0) {
        var c = boostPadGroup.children[0];
        boostPadGroup.remove(c);
        if (c.geometry) c.geometry.dispose();
      }
      if (!trk || !Array.isArray(trk.boostPads)) return;
      var hasSamples = Array.isArray(trk.samples) && trk.samples.length > 0;
      var padLift = 0.055;
      var basisMat = new THREE.Matrix4();
      var invBasisMat = new THREE.Matrix4();
      var vR = new THREE.Vector3();
      var vU = new THREE.Vector3();
      var vBack = new THREE.Vector3();
      var vOrigin = new THREE.Vector3();
      var vTmp = new THREE.Vector3();

      for (var bi = 0; bi < trk.boostPads.length; bi++) {
        var bp = trk.boostPads[bi];
        var padW = bp.width || 3.6;
        var padL = bp.length || 9.2;
        var halfW = padW * 0.5;
        var halfL = padL * 0.5;
        var padLat = typeof bp.lat === 'number' ? bp.lat : 0;

        if (hasSamples && typeof bp.s === 'number') {
          var f0 = sampleTrackFrameLocal(trk, bp.s - 2.0);
          var f1 = sampleTrackFrameLocal(trk, bp.s + 2.0);
          var fMid = sampleTrackFrameLocal(trk, bp.s);
          // True 3D forward tangent T = normalize(p1 - p0), Right R, Surface Normal U = normalize(R x T)
          var ftx = f1.x - f0.x, fty = f1.y - f0.y, ftz = f1.z - f0.z;
          var ftLen = Math.hypot(ftx, fty, ftz) || 1;
          ftx /= ftLen; fty /= ftLen; ftz /= ftLen;
          var frx = -ftz, frz = ftx;
          var frLen = Math.hypot(frx, frz) || 1;
          frx /= frLen; frz /= frLen;
          var fux = -frz * fty;
          var fuy = frz * ftx - frx * ftz;
          var fuz = frx * fty;
          var fuLen = Math.hypot(fux, fuy, fuz) || 1;
          fux /= fuLen; fuy /= fuLen; fuz /= fuLen;

          // Local +X = R, Local +Y = U, Local -Z = +T (so Local +Z = -T, right-handed det = +1!)
          vR.set(frx, 0, frz);
          vU.set(fux, fuy, fuz);
          vBack.set(-ftx, -fty, -ftz);
          basisMat.makeBasis(vR, vU, vBack);
          invBasisMat.copy(basisMat).transpose();

          var midPl = (fMid.pipe || 0) * (padLat * padLat) * 0.045;
          vOrigin.set(
            fMid.x + fMid.rx * padLat + fux * (midPl + padLift),
            fMid.y + fuy * (midPl + padLift),
            fMid.z + fMid.rz * padLat + fuz * (midPl + padLift)
          );

          // 6-segment spline-conforming strip in padMesh local space -> hugs slopes, crests & curves cleanly!
          var segs = 6;
          var positions = [];
          var normals = [];
          var uvs = [];
          var indices = [];
          for (var si = 0; si <= segs; si++) {
            var frac = si / segs; // 0 = rear (v=0), 1 = front (v=1 -> chevrons point & scroll forward!)
            var sFr = sampleTrackFrameLocal(trk, bp.s - halfL + frac * padL);
            for (var lr = 0; lr < 2; lr++) {
              var lat = padLat + (lr === 0 ? -halfW : halfW);
              var pl = (sFr.pipe || 0) * (lat * lat) * 0.045;
              vTmp.set(
                sFr.x + sFr.rx * lat + sFr.ux * (pl + padLift) - vOrigin.x,
                sFr.y + sFr.uy * (pl + padLift) - vOrigin.y,
                sFr.z + sFr.rz * lat + sFr.uz * (pl + padLift) - vOrigin.z
              ).applyMatrix4(invBasisMat);
              positions.push(vTmp.x, vTmp.y, vTmp.z);
              normals.push(0, 1, 0);
              uvs.push(lr, frac);
            }
            if (si < segs) {
              var base = si * 2;
              indices.push(base, base + 1, base + 3, base, base + 3, base + 2);
            }
          }
          var padGeo = new THREE.BufferGeometry();
          padGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
          padGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
          padGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
          padGeo.setIndex(indices);
          padGeo.computeBoundingSphere();

          var padMesh = new THREE.Mesh(padGeo, boostPadMat);
          padMesh.position.copy(vOrigin);
          padMesh.quaternion.setFromRotationMatrix(basisMat);
          padMesh.renderOrder = 3;
          boostPadGroup.add(padMesh);
        } else {
          var fbGeo = new THREE.PlaneGeometry(padW, padL);
          fbGeo.rotateX(-Math.PI * 0.5);
          var fbMesh = new THREE.Mesh(fbGeo, boostPadMat);
          fbMesh.position.set(bp.x, bp.y + padLift, bp.z);
          fbMesh.rotation.order = 'YXZ';
          fbMesh.rotation.set(bp.pitch || 0, -bp.yaw, 0);
          fbMesh.renderOrder = 3;
          boostPadGroup.add(fbMesh);
        }
      }
    }

    function applyWorldTheme(theme) {
      if (!theme) return;
      scene.backgroundIntensity = theme.bgIntensity !== undefined ? theme.bgIntensity : 0.98;
      scene.environmentIntensity = theme.envIntensity !== undefined ? theme.envIntensity : 0.48;
      scene.fog = new THREE.FogExp2(
        theme.fogHex !== undefined ? theme.fogHex : 0x8bc6f2,
        theme.fogDensity !== undefined ? theme.fogDensity : 0.00054
      );
      hemiLight.color.setHex(theme.hemiSky !== undefined ? theme.hemiSky : 0x78b8fa);
      hemiLight.groundColor.setHex(theme.hemiGround !== undefined ? theme.hemiGround : 0x624630);
      hemiLight.intensity = theme.hemiIntensity !== undefined ? theme.hemiIntensity : 0.46;
      sunLight.color.setHex(theme.sunHex !== undefined ? theme.sunHex : 0xffefc4);
      sunLight.intensity = theme.sunIntensity !== undefined ? theme.sunIntensity : 3.15;
      if (Array.isArray(theme.sunDir) && theme.sunDir.length === 3) {
        activeSunDir = [theme.sunDir[0], theme.sunDir[1], theme.sunDir[2]];
      } else {
        activeSunDir = [SUN_X, SUN_Y, SUN_Z];
      }
      renderer.toneMappingExposure = theme.exposure !== undefined ? theme.exposure : 0.95;
      if (bloomPass) {
        bloomPass.strength = theme.bloomStrength !== undefined ? theme.bloomStrength : 0.17;
        bloomPass.radius = theme.bloomRadius !== undefined ? theme.bloomRadius : 0.24;
        bloomPass.threshold = theme.bloomThreshold !== undefined ? theme.bloomThreshold : 1.38;
      }
      requestSkyKey(theme.skyKey || 'sky', theme.bgHex);
    }

    function setTrack(newTrack) {
      if (!newTrack) return;
      activeTrack = newTrack;
      if (currentWorldGroup) {
        scene.remove(currentWorldGroup);
        disposeObject3D(currentWorldGroup);
        if (currentWorldDispose) {
          try { currentWorldDispose(); } catch (_e) {}
          currentWorldDispose = null;
        }
        currentWorldGroup = null;
        currentWorldAnim = null;
      }
      var mapId = newTrack.mapId || (newTrack.map && newTrack.map.id) || 'old-pipe';
      currentMapId = mapId;
      var built = null;
      var wm = typeof window !== 'undefined' ? window.CatBoxGpWorldMaps : null;
      if (mapId !== 'old-pipe' && wm && typeof wm.buildMap === 'function') {
        built = wm.buildMap(THREE, scene, newTrack, tex, scultaStatic, maxAniso, INTERNALS);
      }
      if (!built) {
        built = buildWorldScene(THREE, scene, newTrack, tex, scultaStatic);
      }
      currentWorldGroup = built.group || null;
      currentWorldAnim = typeof built.animate === 'function' ? built.animate : null;
      currentWorldDispose = typeof built.dispose === 'function' ? built.dispose : null;
      applyWorldTheme(built.theme);
      rebuildBoostPads(newTrack);
      rebuildShortcuts(newTrack);
      rebuildFlyJumpLandmarks(newTrack);
    }

    setTrack(track);

    // Pre-Allocated Item Mode 3D Entity Pools (Mystery Boxes, Dropped Bananas, Homing Missiles!)
    var itemBoxGeo = new THREE.BoxGeometry(1.48, 1.48, 1.48);
    var itemBoxMat = new THREE.MeshPhysicalMaterial({
      map: itemBoxTex,
      emissiveMap: itemBoxTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.20,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.94,
    });
    var itemBoxMeshes = [];
    function ensureItemBoxPool(n) {
      while (itemBoxMeshes.length < n) {
        var bm = new THREE.Mesh(itemBoxGeo, itemBoxMat);
        bm.castShadow = true;
        bm.visible = false;
        scene.add(bm);
        itemBoxMeshes.push(bm);
      }
    }

    var bananaPool = [];
    function ensureBananaPool(n) {
      while (bananaPool.length < n) {
        var b = createBananaMesh(THREE);
        b.visible = false;
        scene.add(b);
        bananaPool.push(b);
      }
    }

    var missilePool = [];
    function ensureMissilePool(n) {
      while (missilePool.length < n) {
        var m = createMissileMesh(THREE);
        m.visible = false;
        scene.add(m);
        missilePool.push(m);
      }
    }

    // Decode Shared Hero Super-Kart & Racer Geometries (fallback when GLB not yet parsed)
    var kartGeo = kartSrc ? decodeScultaGeometry(THREE, kartSrc, true) : null;
    var racerGeo = racerSrc ? decodeScultaGeometry(THREE, racerSrc, false) : null;

    var racerRigs = [];
    function ensureRacerRigs(count) {
      while (racerRigs.length < count) {
        var rig = createRacerRig(THREE, kartSrc, kartGeo, racerSrc, racerGeo, tex);
        if (glbCache) upgradeRigWithGlb(THREE, rig, glbCache, tex);
        scene.add(rig.root);
        scene.add(rig.shadowMesh);
        racerRigs.push(rig);
      }
    }
    ensureRacerRigs(4);

    // Offline Zero-Fetch Blender GLB Async Parse: upgrades all karts/drivers & rebuilds City 11 once ready!
    if (typeof window !== 'undefined' && window.CatBoxGpGlb && typeof window.CatBoxGpGlb.loadAll === 'function') {
      window.CatBoxGpGlb.loadAll(THREE, POST, function (loadedCache) {
        glbCache = loadedCache;
        for (var gi = 0; gi < racerRigs.length; gi++) {
          upgradeRigWithGlb(THREE, racerRigs[gi], glbCache, tex);
        }
        if (currentMapId === 'city-11' && activeTrack) {
          setTrack(activeTrack);
        }
      });
    }

    // Dynamic VFX Meshes (zero per-frame allocations!)
    var skidMat = new THREE.MeshBasicMaterial({
      map: tex.skidTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    });
    var skidFx = createDynamicFxMesh(THREE, 900, skidMat);
    skidFx.mesh.renderOrder = 2;
    scene.add(skidFx.mesh);

    var smokeMat = new THREE.MeshBasicMaterial({
      map: tex.smokeTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    var smokeFx = createDynamicFxMesh(THREE, 128, smokeMat);
    smokeFx.mesh.renderOrder = 6;
    scene.add(smokeFx.mesh);

    var plasmaMat = new THREE.MeshBasicMaterial({
      map: tex.plasmaTex,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    var plasmaFx = createDynamicFxMesh(THREE, 512, plasmaMat);
    plasmaFx.mesh.renderOrder = 12;
    scene.add(plasmaFx.mesh);

    var sparkMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    var sparkFx = createDynamicFxMesh(THREE, 512, sparkMat);
    sparkFx.mesh.renderOrder = 14;
    scene.add(sparkFx.mesh);

    // Camera, Garage Showroom Orbit, Animation Phase & Reusable Scratch Math Objects
    var lastW = initW, lastH = initH;
    var cam = { x: 0, y: 8, z: 60, yaw: 0, roll: 0, fovDeg: 56, dist: 6.05, up: 2.54, swing: 0, smoothY: 0, ready: false, initPos: false, mode: 0 };
    var garageState = { active: false, yawOffset: 0.56, autoSpin: true };
    var speedBlurCurr = 0.0;
    var waterPhaseU = 0.0, waterPhaseV = 0.0;
    var boostPadPhase = 0.0;
    var jetPhase = 0.0;
    var itemSpinPhase = 0.0;

    var tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    var tmpKartMat = new THREE.Matrix4();
    var tmpVec = new THREE.Vector3();
    var tmpCamRight = new THREE.Vector3();
    var tmpCamUp = new THREE.Vector3();
    var shadowFrameTick = 0;

    // Reusable 4-float RGBA scratch buffers for ZERO per-frame VFX GC allocations!
    var _cOuterA = [0, 0, 0, 0];
    var _cOuterB = [0, 0, 0, 0];
    var _cCoreA = [0, 0, 0, 0];
    var _cCoreB = [0, 0, 0, 0];
    var _cSpA = [0, 0, 0, 0];
    var _cSpB = [0, 0, 0, 0];
    var _cBoltA = [0, 0, 0, 0];
    var _cBoltB = [0, 0, 0, 0];
    var _cMagA = [0.24, 1.18, 1.48, 0.90];
    var _cMagB = [1.38, 0.34, 1.42, 0.90];
    function setRgba(dst, r, g, b, a) {
      dst[0] = r; dst[1] = g; dst[2] = b; dst[3] = a;
      return dst;
    }

    function pushRibbonSegment(fx, p0x, p0y, p0z, p1x, p1y, p1z, ax, ay, az, w0, w1, v0, v1, cA, cB) {
      fx.pushQuad(
        p0x - ax * w0, p0y - ay * w0, p0z - az * w0,
        p0x + ax * w0, p0y + ay * w0, p0z + az * w0,
        p1x + ax * w1, p1y + ay * w1, p1z + az * w1,
        p1x - ax * w1, p1y - ay * w1, p1z - az * w1,
        0, v0, 1, v0, 1, v1, 0, v1,
        cA[0], cA[1], cA[2], cA[3],
        cA[0], cA[1], cA[2], cA[3],
        cB[0], cB[1], cB[2], cB[3],
        cB[0], cB[1], cB[2], cB[3]
      );
    }

    function render(state, localRacer, dt, fxPhase, kartLookup, shakeOffset) {
      var safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      var W = Math.max(320, canvas.width || 960);
      var H = Math.max(240, canvas.height || 540);
      if (W !== lastW || H !== lastH) {
        lastW = W;
        lastH = H;
        renderer.setSize(W, H, false);
        if (composer) composer.setSize(W, H);
        if (bloomPass) bloomPass.setSize(Math.max(160, Math.round(W * 0.5)), Math.max(120, Math.round(H * 0.5)));
        camera.aspect = W / Math.max(1, H);
        renderer.shadowMap.needsUpdate = true;
      }

      // Strict Phase Accumulation for Animated Water Ripples, Boost Pads, Item Cubes & Per-Map World Props!
      waterPhaseU = (waterPhaseU + safeDt * 0.28) % 1.0;
      waterPhaseV = (waterPhaseV + safeDt * 0.14) % 1.0;
      boostPadPhase = (boostPadPhase + safeDt * 2.6) % 1.0;
      tex.waterNormalTex.offset.set(waterPhaseU, waterPhaseV);
      tex.waterDiffTex.offset.set(waterPhaseU * 0.5, waterPhaseV * 0.5);
      boostPadTex.offset.set(0, -boostPadPhase);
      jetPhase = (jetPhase + safeDt * 18.0) % TAU;
      itemSpinPhase = (itemSpinPhase + safeDt * 2.4) % TAU;
      if (currentWorldAnim) currentWorldAnim(safeDt, fxPhase);
      for (var fah = 0; fah < flyAnimHooks.length; fah++) {
        flyAnimHooks[fah](safeDt, itemSpinPhase);
      }

      // 1. Dynamic Spring Chase Camera OR Interactive 3D Garage Turntable Showroom Camera!
      var isGarage = Boolean(garageState.active && state.phase === 'lobby');
      var isLobbyFly = state.phase === 'lobby' && !isGarage;
      var isSuper = localRacer.boostType === 'cww' || localRacer.boostType === 'wcw';
      var isN2o = localRacer.n2oTimer > 0 || (localRacer.padTimer || 0) > 0;
      var localWx = typeof localRacer.renderX === 'number' ? localRacer.renderX : localRacer.worldX;
      var localWy = typeof localRacer.renderY === 'number' ? localRacer.renderY : localRacer.worldY;
      var localWz = typeof localRacer.renderZ === 'number' ? localRacer.renderZ : localRacer.worldZ;
      var localYaw = typeof localRacer.renderYaw === 'number' ? localRacer.renderYaw : localRacer.worldYaw;
      var localDriftYaw = typeof localRacer.renderDriftYaw === 'number' ? localRacer.renderDriftYaw : localRacer.driftYaw;
      var localAirY = typeof localRacer.renderAirY === 'number'
        ? Math.max(0, localRacer.renderAirY)
        : (typeof localRacer.airY === 'number' ? Math.max(0, localRacer.airY) : 0);

      var fwdX, fwdZ, rightX, rightZ;
      var shx = shakeOffset ? shakeOffset.x : 0;
      var shy = shakeOffset ? shakeOffset.y : 0;

      if (isGarage) {
        // Interactive 3D Showroom: Hero Kart + Custom Driver framed cleanly on LEFT 58% of screen while Garage Panel sits on RIGHT!
        if (garageState.autoSpin) {
          garageState.yawOffset = (garageState.yawOffset + safeDt * 0.34) % TAU;
        }
        var gYaw = localYaw + garageState.yawOffset;
        var gDist = 6.2;
        var gCamX = localWx - Math.sin(gYaw) * gDist;
        var gCamZ = localWz + Math.cos(gYaw) * gDist;
        var gCamY = localWy + 2.35;
        // Shift lookAt slightly to camera-right so the 3D kart sits proudly left-of-center beside the Garage card!
        var gRightX = Math.cos(gYaw), gRightZ = Math.sin(gYaw);
        var gLookX = localWx + gRightX * 1.48;
        var gLookY = localWy + 1.18;
        var gLookZ = localWz + gRightZ * 1.48;
        cam.x = gCamX; cam.y = gCamY; cam.z = gCamZ; cam.initPos = true;
        camera.fov = 46;
        camera.aspect = W / Math.max(1, H);
        camera.updateProjectionMatrix();
        camera.position.set(gCamX, gCamY, gCamZ);
        camera.up.set(0, 1, 0);
        camera.lookAt(gLookX, gLookY, gLookZ);
        camera.updateMatrixWorld();
        fwdX = Math.sin(localYaw); fwdZ = -Math.cos(localYaw);
      } else {
        // Authentic QQ Speed PC Zero-Lag Heroic Chase Camera (frame-rate independent exponential damping!):
        var targetYaw = localYaw + localDriftYaw * 0.22;
        if (!cam.ready) {
          cam.yaw = targetYaw;
          cam.ready = true;
        } else {
          var dy = targetYaw - cam.yaw;
          while (dy > Math.PI) dy -= TAU;
          while (dy < -Math.PI) dy += TAU;
          cam.yaw += dy * (1 - Math.exp(-9.0 * safeDt));
        }

        var isMiniBoost = !isSuper && !isN2o && (localRacer.boostTimer > 0 || localRacer.miniTimer > 0);
        var targetFov = cam.mode === 2
          ? 50
          : cam.mode === 1
            ? (isSuper ? 72 : isN2o ? 67 : isMiniBoost ? 64 : 61)
            : (isSuper ? 67 : isN2o ? 62 : isMiniBoost ? 59 : 56);
        cam.fovDeg += (targetFov - cam.fovDeg) * (1 - Math.exp(-7.2 * safeDt));
        var targetRoll = cam.mode === 2 ? 0 : (localRacer.drifting ? -localDriftYaw * 0.095 : -(localRacer.steerVisual || 0) * 0.025);
        cam.roll += (targetRoll - cam.roll) * (1 - Math.exp(-7.4 * safeDt));

        fwdX = Math.sin(cam.yaw); fwdZ = -Math.cos(cam.yaw);
        rightX = Math.cos(cam.yaw); rightZ = Math.sin(cam.yaw);

        var goalX, goalY, goalZ, lookX, lookY, lookZ;
        if (cam.mode === 2 && !isLobbyFly) {
          // Mode 2: Front-3/4 Hero Cockpit View (zero velocity lag!)
          if (!cam.initPos) { cam.smoothY = localWy; cam.initPos = true; }
          else { cam.smoothY += (localWy - cam.smoothY) * (1 - Math.exp(-18.0 * safeDt)); }
          goalX = localWx + fwdX * 4.85 + rightX * 1.90;
          goalY = cam.smoothY + 2.02;
          goalZ = localWz + fwdZ * 4.85 + rightZ * 1.90;
          lookX = localWx;
          lookY = cam.smoothY + 1.16;
          lookZ = localWz;
          cam.x = goalX; cam.y = goalY; cam.z = goalZ;
        } else {
          var targetSwing = isLobbyFly ? 0 : (-localDriftYaw * (cam.mode === 1 ? 1.10 : 0.82));
          var targetDist = isLobbyFly
            ? 12.2
            : cam.mode === 1
              ? (isSuper ? 8.35 : isN2o ? 7.95 : isMiniBoost ? 7.72 : 7.50 + localAirY * 0.14 + Math.abs(localDriftYaw) * 0.36)
              : (isSuper ? 6.75 : isN2o ? 6.45 : isMiniBoost ? 6.22 : 6.05 + localAirY * 0.12 + Math.abs(localDriftYaw) * 0.30);
          var targetUp = isLobbyFly
            ? 5.6
            : cam.mode === 1
              ? (3.18 + localAirY * 0.09)
              : (2.54 + localAirY * 0.08);
          var lookAhead = isLobbyFly ? 18.0 : cam.mode === 1 ? 12.6 : 11.8;

          if (!cam.initPos) {
            cam.dist = targetDist;
            cam.up = targetUp;
            cam.swing = targetSwing;
            cam.smoothY = localWy;
            cam.initPos = true;
          } else {
            var rk = 1 - Math.exp(-8.2 * safeDt);
            cam.dist += (targetDist - cam.dist) * rk;
            cam.up += (targetUp - cam.up) * rk;
            cam.swing += (targetSwing - cam.swing) * (1 - Math.exp(-9.5 * safeDt));
            cam.smoothY += (localWy - cam.smoothY) * (1 - Math.exp(-18.0 * safeDt));
          }

          goalX = localWx - fwdX * cam.dist + rightX * cam.swing;
          goalY = cam.smoothY + cam.up;
          goalZ = localWz - fwdZ * cam.dist + rightZ * cam.swing;
          lookX = localWx + fwdX * lookAhead - rightX * (cam.swing * 0.22);
          lookY = cam.smoothY + (cam.mode === 1 ? 1.32 : 1.06) - localAirY * 0.08;
          lookZ = localWz + fwdZ * lookAhead - rightZ * (cam.swing * 0.22);
          cam.x = goalX; cam.y = goalY; cam.z = goalZ;
        }

        camera.fov = cam.fovDeg;
        camera.aspect = W / Math.max(1, H);
        camera.updateProjectionMatrix();
        camera.position.set(cam.x + shx, cam.y + shy, cam.z);
        camera.up.set(rightX * Math.sin(cam.roll), Math.cos(cam.roll), rightZ * Math.sin(cam.roll));
        camera.lookAt(lookX, lookY, lookZ);
        camera.updateMatrixWorld();
      }

      // Extract camera billboard axes for drift smoke puffs & star glints
      tmpCamRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      tmpCamUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

      // 2. Snap 1024x1024 Soft Sun Shadow Frustum at 30 Hz (every 2nd frame) to halve shadow-pass GPU cost!
      if (isGarage || shadowFrameTick === 0) {
        var anchorX = Math.round((localWx + (isGarage ? 0 : fwdX * 24.0)) * 0.5) * 2.0;
        var anchorY = Math.round(localWy * 0.5) * 2.0;
        var anchorZ = Math.round((localWz + (isGarage ? 0 : fwdZ * 24.0)) * 0.5) * 2.0;
        sunLight.target.position.set(anchorX, anchorY, anchorZ);
        sunLight.target.updateMatrixWorld();
        sunLight.position.set(
          anchorX + activeSunDir[0] * 115.0,
          anchorY + activeSunDir[1] * 115.0,
          anchorZ + activeSunDir[2] * 115.0
        );
        renderer.shadowMap.needsUpdate = true;
      }
      shadowFrameTick = (shadowFrameTick + 1) & 1;

      // 3. Radial Peripheral Speed Motion Blur Pass (ramps smoothly from 330 km/h -> 460 km/h CWW!)
      if (speedBlurPass) {
        var kmh = (localRacer.speed || 0) * 4.08;
        var targetBlur = (isLobbyFly || isGarage || cam.mode === 2) ? 0.0 : clamp((kmh - 330.0) / 130.0, 0.0, 1.0) * (isSuper ? 0.0155 : 0.0115);
        speedBlurCurr += (targetBlur - speedBlurCurr) * (1 - Math.exp(-7.5 * safeDt));
        speedBlurPass.uniforms.uBlurAmount.value = speedBlurCurr;
      }

      // 4. Update All 4 Sculpted S-Class Super-Karts, Universal 3-Mode Drivers, Shields & Contact Shadows!
      ensureRacerRigs(state.racers.length);
      for (var hIdx = state.racers.length; hIdx < racerRigs.length; hIdx++) {
        racerRigs[hIdx].root.visible = false;
        racerRigs[hIdx].shadowMesh.visible = false;
      }

      var exhaustLightActive = false;

      for (var ri = 0; ri < state.racers.length; ri++) {
        var r = state.racers[ri];
        var rig = racerRigs[ri];
        var hideRacer = (isLobbyFly && r.isLocal) || (isGarage && !r.isLocal);
        rig.root.visible = !hideRacer;
        rig.shadowMesh.visible = !hideRacer;
        if (hideRacer) continue;

        var spinExtra = (r.spinTimer || 0) > 0 ? (r.spinTimer * 11.5) : 0;
        var zapJitter = (r.zapTimer || 0) > 0 ? Math.sin(jetPhase * 2.4) * 0.14 : 0;
        var zapScale = (r.zapTimer || 0) > 0 ? 0.84 : 1.0;
        var boostSquat = isGarage ? 0 : (r.boostType === 'cww' || r.boostType === 'wcw') ? 0.045 : (r.n2oTimer > 0 || r.miniTimer > 0) ? 0.025 : 0;
        var rWx = typeof r.renderX === 'number' ? r.renderX : r.worldX;
        var rWy = typeof r.renderY === 'number' ? r.renderY : r.worldY;
        var rWz = typeof r.renderZ === 'number' ? r.renderZ : r.worldZ;
        var rYaw = typeof r.renderYaw === 'number' ? r.renderYaw : r.worldYaw;
        var rDriftYaw = typeof r.renderDriftYaw === 'number' ? r.renderDriftYaw : r.driftYaw;
        var rPitch = typeof r.renderPitch === 'number' ? r.renderPitch : r.worldPitch;
        var rRoll = typeof r.renderRoll === 'number' ? r.renderRoll : r.worldRoll;
        var totalYaw = rYaw + rDriftYaw + spinExtra;
        rig.root.position.set(rWx, rWy, rWz);
        rig.root.rotation.set(rPitch + boostSquat, -totalYaw, rRoll + zapJitter);
        rig.root.scale.set(zapScale, zapScale, zapScale);

        // Rider expressive cornering lean + wheel spin/countersteer + fluttering scarf!
        var leanRoll = isGarage ? 0 : (r.drifting ? r.driftDir * 0.11 : -(r.steerVisual || 0) * 0.04);
        rig.racerPivot.rotation.z = leanRoll;
        if (rig.wheels) {
          if (!isGarage) {
            rig.wheelSpin = (rig.wheelSpin - (r.speed || 0) * safeDt * 1.15) % TAU;
          }
          var steerAngle = isGarage ? 0.18 : (-(r.steerVisual || 0) * 0.34 + (r.drifting ? r.driftDir * 0.28 : 0));
          if (rig.wheels.fl) { rig.wheels.fl.rotation.x = rig.wheelSpin; rig.wheels.fl.rotation.y = steerAngle; }
          if (rig.wheels.fr) { rig.wheels.fr.rotation.x = rig.wheelSpin; rig.wheels.fr.rotation.y = steerAngle; }
          if (rig.wheels.rl) { rig.wheels.rl.rotation.x = rig.wheelSpin; }
          if (rig.wheels.rr) { rig.wheels.rr.rotation.x = rig.wheelSpin; }
        }
        if (rig.catScarfTails && rig.catMesh && rig.catMesh.visible) {
          var spdFactor = isGarage ? 0.35 : clamp((r.speed || 0) / 68.0, 0.25, 1.35);
          var windWave = Math.sin(jetPhase * 0.85 + ri * 1.3) * 0.14 * spdFactor;
          var driftTrail = isGarage ? 0.0 : clamp((r.driftYaw || 0) * 0.42, -0.45, 0.45);
          rig.catScarfTails.rotation.y = rig.catScarfBaseRotY + driftTrail + windWave;
          rig.catScarfTails.rotation.z = rig.catScarfBaseRotZ + Math.cos(jetPhase * 1.15 + ri) * 0.08 * spdFactor;
        }

        // Sync distinct 3D kart model variant + optional custom Garage paint!
        var targetKartId = (r.kartId && (r.kartId === 'box_rookie' || r.kartId === 'mecha_reno' || r.kartId === 'apex_aurora'))
          ? r.kartId
          : 'box_rookie';
        var kSpec = (kartLookup && (kartLookup[targetKartId] || kartLookup.box_rookie)) || { body: [0.784, 0.580, 0.345], trim: [0.949, 0.745, 0.133] };
        var bodyHex = r.customBodyHex || '';
        var trimHex = r.customTrimHex || '';
        var kartKey = targetKartId + '|' + bodyHex + '|' + trimHex;
        if (rig.lastKartKey !== kartKey) {
          rig.lastKartKey = kartKey;
          var activeVar = rig.glbKartApplied ? selectRigKartVariant(rig, targetKartId) : null;
          var bRgb = parseHexRgb01(bodyHex) || (activeVar ? activeVar.baseBodyRgb : kSpec.body);
          var tRgb = parseHexRgb01(trimHex) || (activeVar ? activeVar.baseTrimRgb : kSpec.trim);
          if (rig.kartMat.body) rig.kartMat.body.color.setRGB(bRgb[0], bRgb[1], bRgb[2], THREE.SRGBColorSpace);
          if (rig.kartMat.trim) rig.kartMat.trim.color.setRGB(tRgb[0], tRgb[1], tRgb[2], THREE.SRGBColorSpace);
          if (rig.racerMat.suit && !r.isLocal) {
            rig.racerMat.suit.color.setRGB(tRgb[0] * 0.45, tRgb[1] * 0.45, tRgb[2] * 0.45, THREE.SRGBColorSpace);
          }
        }

        // Sync Universal 4-Mode Cockpit Driver (`cat3d` | `glb3d` | `human3d` | `avatar3d`)!
        var drv = r.driver || null;
        var drvMode = (drv && drv.mode) || 'cat3d';
        var breedKey = (drv && drv.breed) || r.breed || 'black';
        var cmObj = drv && drv.customModel ? drv.customModel : null;
        var csObj = drv && drv.customSkin ? drv.customSkin : null;
        var htObj = drv && drv.headTopProcedural3d ? drv.headTopProcedural3d : null;
        var drvKey = drvMode + '|' + breedKey + '|' +
          ((drv && drv.furHex) || '') + '|' +
          ((drv && drv.eyeHex) || '') + '|' +
          ((drv && drv.scarfHex) || '') + '|' +
          ((drv && drv.humanStyle) || '') + '|' +
          ((drv && drv.hairHex) || '') + '|' +
          (cmObj ? (cmObj.key || cmObj.kind || 'm') : '') + '|' +
          (htObj && htObj.primitives ? ('ht:' + htObj.primitives.length + ':' + (drv.headTopScale || 1)) : '') + '|' +
          (csObj ? (csObj.id || '') + ':' + (csObj.pattern || '') + ':' + (csObj.furColor || '') + ':' + (csObj.earInnerColor || '') + ':' + (csObj.calicoPatchColor || '') : '') + '|' +
          ((drv && drv.avatarDataUrl) ? drv.avatarDataUrl.slice(0, 48) + ':' + drv.avatarDataUrl.length : '');

        if (rig.lastDriverKey !== drvKey) {
          rig.lastDriverKey = drvKey;
          var useGlbModel = Boolean(drvMode === 'glb3d' && cmObj && (cmObj.kind === 'baked_3d' || cmObj.kind === 'procedural_3d'));
          var useAvatar = !useGlbModel && drvMode === 'avatar3d' && drv && drv.avatarDataUrl;
          var useHuman = !useGlbModel && drvMode === 'human3d';
          var useCat = !useGlbModel && !useAvatar && !useHuman;
          if (rig.catMesh) rig.catMesh.visible = useCat;
          rig.customModelRig.group.visible = useGlbModel;
          rig.humanRig.group.visible = useHuman;
          rig.avatarRig.group.visible = Boolean(useAvatar);

          // Rebuild optional 3D Community HeadTop Accessory (e.g. Silk Top Hat on custom cats!)
          while (rig.headAccHolder.children.length > 0) rig.headAccHolder.remove(rig.headAccHolder.children[0]);
          for (var ha = 0; ha < rig.headAccOwned.length; ha++) rig.headAccOwned[ha].dispose();
          rig.headAccOwned = [];
          var showHeadAcc = Boolean(useCat && htObj && Array.isArray(htObj.primitives) && htObj.primitives.length > 0);
          rig.headAccHolder.visible = showHeadAcc;
          for (var gn = 0; gn < rig.goggleNodes.length; gn++) rig.goggleNodes[gn].visible = !showHeadAcc;
          if (showHeadAcc) {
            var hSc = clamp(Number(drv.headTopScale || 1) || 1, 0.65, 1.45) * 1.15;
            rig.headAccHolder.scale.setScalar(hSc);
            for (var hp = 0; hp < htObj.primitives.length; hp++) {
              var hpr = htObj.primitives[hp];
              if (!hpr) continue;
              var hShape = hpr.shape || 'sphere';
              var hGeo = hShape === 'box' || hShape === 'roundedBox' ? new THREE.BoxGeometry(1, 1, 1)
                : hShape === 'cylinder' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 16)
                : hShape === 'cone' ? new THREE.ConeGeometry(0.5, 1, 16)
                : hShape === 'torus' ? new THREE.TorusGeometry(0.5, 0.16, 10, 20)
                : hShape === 'capsule' ? new THREE.CapsuleGeometry(0.35, 0.45, 6, 12)
                : new THREE.SphereGeometry(1, 16, 12);
              var hMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color(hpr.color || '#18181b'),
                emissive: hpr.emissive ? new THREE.Color(hpr.emissive) : new THREE.Color(0x000000),
                emissiveIntensity: hpr.emissive ? 0.5 : 0,
                roughness: typeof hpr.roughness === 'number' ? clamp(hpr.roughness, 0.2, 0.95) : 0.65,
                metalness: 0.12,
              });
              var hMesh = new THREE.Mesh(hGeo, hMat);
              var hPos = hpr.pos || [0, 0, 0];
              var hSc3 = hpr.scale || [0.2, 0.2, 0.2];
              hMesh.position.set(Number(hPos[0]) || 0, Number(hPos[1]) || 0, Number(hPos[2]) || 0);
              hMesh.scale.set(Number(hSc3[0]) || 0.2, Number(hSc3[1]) || 0.2, Number(hSc3[2]) || 0.2);
              if (hpr.rot) hMesh.rotation.set(Number(hpr.rot[0]) || 0, Number(hpr.rot[1]) || 0, Number(hpr.rot[2]) || 0);
              hMesh.castShadow = true;
              rig.headAccHolder.add(hMesh);
              rig.headAccOwned.push(hGeo, hMat);
            }
          }

          if (useGlbModel) {
            var nextModelKey = cmObj.key || (cmObj.kind + ':' + (cmObj.meshes ? cmObj.meshes.length : 0));
            if (rig.customModelRig.lastModelKey !== nextModelKey) {
              rig.customModelRig.lastModelKey = nextModelKey;
              rig.customModelRig.applyModel(cmObj);
            }
          } else if (useAvatar) {
            rig.avatarRig.applyUrl(drv.avatarDataUrl);
            var aScarf = parseHexRgb01(drv.scarfHex);
            if (aScarf) rig.avatarRig.scarfMat.color.setRGB(aScarf[0], aScarf[1], aScarf[2], THREE.SRGBColorSpace);
          } else if (useHuman) {
            var isBoy = drv && drv.humanStyle === 'boy';
            rig.humanRig.girlExtras.visible = !isBoy;
            rig.humanRig.boyExtras.visible = isBoy;
            var hRgb = parseHexRgb01(drv && drv.hairHex) || (isBoy ? [0.18, 0.56, 0.96] : [0.98, 0.44, 0.68]);
            rig.humanRig.hairMat.color.setRGB(hRgb[0], hRgb[1], hRgb[2], THREE.SRGBColorSpace);
            var hScarf = parseHexRgb01(drv && drv.scarfHex);
            if (hScarf) rig.humanRig.scarfMat.color.setRGB(hScarf[0], hScarf[1], hScarf[2], THREE.SRGBColorSpace);
          } else {
            var catC = BREED_PALETTE[breedKey] || BREED_PALETTE.black;
            var fRgb = parseHexRgb01((drv && drv.furHex) || (csObj && csObj.furColor)) || catC.fur;
            var eRgb = parseHexRgb01((drv && drv.eyeHex) || (csObj && csObj.eyeColorTop)) || catC.eye;
            var sRgb = parseHexRgb01((drv && drv.scarfHex) || (csObj && csObj.accentColor));
            var earRgb = parseHexRgb01(csObj && csObj.earInnerColor) || catC.inner;
            var noseRgb = parseHexRgb01(csObj && csObj.noseColor);
            if (rig.racerMat.fur) {
              if (rig.customCoatTex) {
                rig.customCoatTex.dispose();
                rig.customCoatTex = null;
              }
              var coatTex = csObj ? buildCustomCatCoatTexture(THREE, csObj) : null;
              if (coatTex) {
                rig.customCoatTex = coatTex;
                rig.racerMat.fur.map = coatTex;
                rig.racerMat.fur.color.setHex(0xffffff);
              } else {
                rig.racerMat.fur.map = null;
                rig.racerMat.fur.color.setRGB(fRgb[0], fRgb[1], fRgb[2], THREE.SRGBColorSpace);
              }
              rig.racerMat.fur.needsUpdate = true;
              rig.racerMat.fur.sheenColor.setRGB(
                Math.min(1, fRgb[0] * 0.55 + 0.35),
                Math.min(1, fRgb[1] * 0.55 + 0.38),
                Math.min(1, fRgb[2] * 0.55 + 0.44),
                THREE.SRGBColorSpace
              );
            }
            if (rig.racerMat.ear_pink) rig.racerMat.ear_pink.color.setRGB(earRgb[0], earRgb[1], earRgb[2], THREE.SRGBColorSpace);
            if (noseRgb && rig.racerMat.nose) rig.racerMat.nose.color.setRGB(noseRgb[0], noseRgb[1], noseRgb[2], THREE.SRGBColorSpace);
            if (rig.racerMat.eye) {
              rig.racerMat.eye.color.setRGB(eRgb[0], eRgb[1], eRgb[2], THREE.SRGBColorSpace);
              rig.racerMat.eye.emissive.setRGB(eRgb[0], eRgb[1], eRgb[2], THREE.SRGBColorSpace);
            }
            if (sRgb && rig.racerMat.scarf) {
              rig.racerMat.scarf.color.setRGB(sRgb[0], sRgb[1], sRgb[2], THREE.SRGBColorSpace);
              if (rig.racerMat.scarf_hi) rig.racerMat.scarf_hi.color.setRGB(Math.min(1, sRgb[0] * 1.15), Math.min(1, sRgb[1] * 1.15), Math.min(1, sRgb[2] * 1.15), THREE.SRGBColorSpace);
            }
          }
        }

        // Subtle animated scarf wave / driving rhythm bounce for custom 3D / human / avatar riders!
        if (rig.customModelRig.group.visible) {
          var bounceAmp = isGarage ? 0.012 : (0.018 + Math.min(0.025, (r.speed || 0) * 0.00025));
          var flipYaw = (drv && drv.customModelFlipY) ? Math.PI : 0;
          rig.customModelRig.holder.position.y = Math.sin(jetPhase * 0.42 + ri) * bounceAmp;
          rig.customModelRig.holder.rotation.y = flipYaw + (isGarage ? 0 : clamp(-(r.steerVisual || 0) * 0.16, -0.22, 0.22));
        }
        if (rig.humanRig.group.visible) {
          var sw = Math.sin(jetPhase * 0.55 + ri) * 0.14;
          rig.humanRig.scarfTail.rotation.y = -0.32 + sw;
          rig.humanRig.scarfTail2.rotation.y = -0.46 + sw * 1.4;
        }
        if (rig.avatarRig.group.visible) {
          rig.avatarRig.scarfTail.rotation.y = -0.34 + Math.sin(jetPhase * 0.55 + ri) * 0.14;
          rig.avatarRig.bustGroup.position.y = 1.66 + Math.sin(jetPhase * 0.35 + ri) * 0.025;
        }

        // 3D Energy Bubble Shield & Homing Missile Lock-On Ring!
        var hasShield = (r.shieldTimer || 0) > 0;
        rig.shieldMesh.visible = hasShield;
        if (hasShield) {
          rig.shieldMesh.rotation.y = itemSpinPhase;
          rig.shieldMat.opacity = 0.14 + Math.sin(jetPhase * 0.6) * 0.035;
        }
        var isLocked = Boolean(r.lockedByMissile);
        rig.lockRingMesh.visible = isLocked;
        if (isLocked) {
          rig.lockRingMesh.lookAt(camera.position);
          var lSc = 0.88 + Math.sin(jetPhase * 1.8) * 0.22;
          rig.lockRingMesh.scale.set(lSc, lSc, 1);
        }

        // Dynamic HDR Cat-Paw Core Reactor & Taillight Glow (crisp luminous glow without washing out bodywork!)
        var isSupR = r.boostType === 'cww' || r.boostType === 'wcw';
        if (rig.kartMat.glow_blue) {
          if (isSupR) {
            rig.kartMat.glow_blue.color.setHex(0xffbe28);
            rig.kartMat.glow_blue.emissive.setHex(0xff9810);
            rig.kartMat.glow_blue.emissiveIntensity = 1.95;
          } else if (r.n2oTimer > 0 || (r.padTimer || 0) > 0) {
            rig.kartMat.glow_blue.color.setHex(0x28ecff);
            rig.kartMat.glow_blue.emissive.setHex(0x14d4ff);
            rig.kartMat.glow_blue.emissiveIntensity = 1.85;
          } else {
            rig.kartMat.glow_blue.color.setHex(0x20dcff);
            rig.kartMat.glow_blue.emissive.setHex(0x12c8f8);
            rig.kartMat.glow_blue.emissiveIntensity = 1.55;
          }
        }
        if (rig.kartMat.tail_red) {
          rig.kartMat.tail_red.emissiveIntensity = r.drifting ? 1.9 : 1.25;
        }

        // Grounded Contact Shadow pinned at rc.groundY + 0.045 (expands & softens smoothly on jump! exact concept_03!)
        var groundY = typeof r.renderGroundY === 'number' ? r.renderGroundY : (typeof r.groundY === 'number' ? r.groundY : rWy);
        var airY = typeof r.renderAirY === 'number'
          ? Math.max(0, r.renderAirY)
          : (typeof r.airY === 'number' ? Math.max(0, r.airY) : Math.max(0, rWy - groundY));
        var airNorm = Math.min(1.0, airY / 6.5);
        rig.shadowMesh.position.set(
          rWx - activeSunDir[0] * airY * 0.36,
          groundY + 0.045,
          rWz - activeSunDir[2] * airY * 0.36
        );
        rig.shadowMesh.rotation.set(0, -totalYaw, 0);
        rig.shadowMesh.scale.set(1.0 + airNorm * 0.38, 1.0, 1.0 + airNorm * 0.34);
        rig.shadowMat.opacity = 0.68 * (1.0 - airNorm * 0.50);

        // Attach Restrained Dynamic Exhaust PointLight behind & low near asphalt (colors road without bleaching kart!)
        if (r.isLocal && !isGarage) {
          exhaustLightActive = true;
          var bX = -Math.sin(totalYaw), bZ = Math.cos(totalYaw);
          exhaustLight.position.set(rWx + bX * 3.8, rWy + 0.55, rWz + bZ * 3.8);
          if (isSupR) {
            exhaustLight.color.setHex(0xff9414);
            exhaustLight.intensity = 2.6 + Math.sin(jetPhase) * 0.35;
          } else if (r.n2oTimer > 0 || (r.padTimer || 0) > 0) {
            exhaustLight.color.setHex(0x1688ff);
            exhaustLight.intensity = 2.1 + Math.sin(jetPhase) * 0.25;
          } else if (r.boostTimer > 0 || r.miniTimer > 0) {
            exhaustLight.color.setHex(0xff7c18);
            exhaustLight.intensity = 1.4;
          } else {
            exhaustLight.intensity = 0.0;
          }
        }
      }
      if (!exhaustLightActive) exhaustLight.intensity = 0;

      // 4B. Sync Floating Rotating 3D Item Boxes, Dropped Banana Peels & Homing Cat-Missiles!
      var boxes = state.itemBoxes || [];
      ensureItemBoxPool(boxes.length);
      for (var bi = 0; bi < itemBoxMeshes.length; bi++) {
        var bm = itemBoxMeshes[bi];
        if (bi < boxes.length && boxes[bi].active && !isGarage) {
          var bx = boxes[bi];
          bm.visible = true;
          bm.position.set(bx.x, bx.y + 1.25 + Math.sin(itemSpinPhase + bi * 0.7) * 0.24, bx.z);
          bm.rotation.set(itemSpinPhase * 0.65 + bi, itemSpinPhase + bi * 0.5, 0.38);
        } else {
          bm.visible = false;
        }
      }

      var hazards = state.hazards || [];
      ensureBananaPool(hazards.length);
      for (var hi = 0; hi < bananaPool.length; hi++) {
        var bn = bananaPool[hi];
        if (hi < hazards.length && !isGarage) {
          var hz = hazards[hi];
          bn.visible = true;
          bn.position.set(hz.x, hz.y + 0.03, hz.z);
          bn.rotation.y = hi * 1.1;
        } else {
          bn.visible = false;
        }
      }

      var projs = state.projectiles || [];
      ensureMissilePool(projs.length);
      for (var pi = 0; pi < missilePool.length; pi++) {
        var pm = missilePool[pi];
        if (pi < projs.length && !isGarage) {
          var pj = projs[pi];
          pm.visible = true;
          pm.position.set(pj.x, pj.y + 1.05, pj.z);
          pm.rotation.order = 'YXZ';
          pm.rotation.set(0, -pj.yaw, itemSpinPhase * 3.0);
        } else {
          pm.visible = false;
        }
      }

      // 5. Treaded Double Black Rubber Drift Skid Marks (concept_02 & concept_05!)
      skidFx.reset();
      var skids = state.skids;
      if (skids && skids.length > 0) {
        var maxSkids = Math.min(skids.length, 850);
        var startSkid = skids.length - maxSkids;
        for (var si = startSkid; si < skids.length; si++) {
          var sk = skids[si];
          var dx = sk.rx * 0.32, dz = sk.rz * 0.32;
          skidFx.pushQuad(
            sk.x0 - dx, sk.y0 + 0.025, sk.z0 - dz,
            sk.x0 + dx, sk.y0 + 0.025, sk.z0 + dz,
            sk.x1 + dx, sk.y1 + 0.025, sk.z1 + dz,
            sk.x1 - dx, sk.y1 + 0.025, sk.z1 - dz,
            0, 0, 1, 0, 1, 1, 0, 1,
            1, 1, 1, 0.78, 1, 1, 1, 0.78, 1, 1, 1, 0.78, 1, 1, 1, 0.78
          );
        }
      }
      skidFx.commit();

      // 6. Sunlit Tire Smoke Puffs + QUAD Volumetric Plasma Jets + Rainbow CWW + Lightning + Drift Sparks!
      smokeFx.reset();
      plasmaFx.reset();
      sparkFx.reset();

      for (var rf = 0; rf < state.racers.length; rf++) {
        var fr = state.racers[rf];
        if ((isLobbyFly && fr.isLocal) || (isGarage && !fr.isLocal)) continue;

        var fWx = typeof fr.renderX === 'number' ? fr.renderX : fr.worldX;
        var fWy = typeof fr.renderY === 'number' ? fr.renderY : fr.worldY;
        var fWz = typeof fr.renderZ === 'number' ? fr.renderZ : fr.worldZ;
        var fYaw = typeof fr.renderYaw === 'number' ? fr.renderYaw : fr.worldYaw;
        var fDriftYaw = typeof fr.renderDriftYaw === 'number' ? fr.renderDriftYaw : fr.driftYaw;
        var fPitch = typeof fr.renderPitch === 'number' ? fr.renderPitch : fr.worldPitch;
        var fRoll = typeof fr.renderRoll === 'number' ? fr.renderRoll : fr.worldRoll;
        var totalYawF = fYaw + fDriftYaw;
        tmpEuler.set(fPitch, -totalYawF, fRoll, 'YXZ');
        tmpKartMat.makeRotationFromEuler(tmpEuler);
        tmpKartMat.setPosition(fWx, fWy, fWz);
        var m = tmpKartMat.elements;
        var rxF = m[0], ryF = m[1], rzF = m[2];
        var uxF = m[4], uyF = m[5], uzF = m[6];
        var bxF = m[8], byF = m[9], bzF = m[10]; // +Z backward jet vector!

        var groundYF = typeof fr.renderGroundY === 'number' ? fr.renderGroundY : (typeof fr.groundY === 'number' ? fr.groundY : fWy);
        var airYF = typeof fr.renderAirY === 'number'
          ? Math.max(0, fr.renderAirY)
          : (typeof fr.airY === 'number' ? Math.max(0, fr.airY) : Math.max(0, fWy - groundYF));

        // Sunlit billowing tire smoke puffs during ground drift!
        if (fr.drifting && airYF < 0.35) {
          for (var sm = 0; sm < 6; sm++) {
            var smSide = sm % 2 === 0 ? -1.14 : 1.14;
            var age = (fxPhase * 2.4 + sm * 0.17) % 1.0;
            var smR = 0.32 + age * 0.78;
            var smA = (1.0 - age) * 0.38;
            var smX = fWx + rxF * (smSide - fr.driftDir * age * 0.72) + bxF * (1.22 + age * 2.5);
            var smY = groundYF + 0.28 + age * 0.92;
            var smZ = fWz + rzF * (smSide - fr.driftDir * age * 0.72) + bzF * (1.22 + age * 2.5);
            var rX = tmpCamRight.x * smR, rY = tmpCamRight.y * smR, rZ = tmpCamRight.z * smR;
            var uX = tmpCamUp.x * smR, uY = tmpCamUp.y * smR, uZ = tmpCamUp.z * smR;
            smokeFx.pushQuad(
              smX - rX - uX, smY - rY - uY, smZ - rZ - uZ,
              smX + rX - uX, smY + rY - uY, smZ + rZ - uZ,
              smX + rX + uX, smY + rY + uY, smZ + rZ + uZ,
              smX - rX + uX, smY - rY + uY, smZ - rZ + uZ,
              0, 0, 1, 0, 1, 1, 0, 1,
              0.96, 0.94, 0.89, smA, 0.96, 0.94, 0.89, smA, 0.96, 0.94, 0.89, smA, 0.96, 0.94, 0.89, smA
            );
          }
        }

        // QUAD VOLUMETRIC PLASMA JET PLUMES from ALL 4 Exhaust Nozzles — Zero-GC scratch colors!
        var boost = !isGarage && (fr.n2oTimer > 0 || fr.miniTimer > 0 || fr.boostTimer > 0 || (fr.padTimer || 0) > 0);
        var superBoost = fr.boostType === 'cww' || fr.boostType === 'wcw';
        var n2oActive = fr.n2oTimer > 0 || (fr.padTimer || 0) > 0;
        var driftFlame = !isGarage && fr.drifting && fr.speed > 26;
        var fastCruise = !boost && !driftFlame && (fr.speed > 18 || isGarage);
        var rigRef = racerRigs[rf];
        var nozzleList = (rigRef && rigRef.usingGlbKart)
          ? (NOZZLES_BY_KART[rigRef.activeKartId] || QUAD_NOZZLES_GLB)
          : QUAD_NOZZLES;

        if (boost || driftFlame || fastCruise) {
          var baseLen = superBoost ? 6.8 : n2oActive ? 4.4 : boost ? 3.2 : driftFlame ? 2.35 : 0.72;
          var segs = superBoost ? 6 : (boost || driftFlame) ? 5 : 2;
          for (var nIdx = 0; nIdx < nozzleList.length; nIdx++) {
            var noz = nozzleList[nIdx];
            tmpVec.set(noz.x, noz.y, noz.z).applyMatrix4(tmpKartMat);
            var nx0 = tmpVec.x, ny0 = tmpVec.y, nz0 = tmpVec.z;
            var jxF = rxF * noz.dx + uxF * noz.dy + bxF * noz.dz;
            var jyF = ryF * noz.dx + uyF * noz.dy + byF * noz.dz;
            var jzF = rzF * noz.dx + uzF * noz.dy + bzF * noz.dz;

            var flicker = 0.90 + 0.14 * Math.sin(jetPhase * 1.15 + nIdx * 1.9);
            var flameLen = baseLen * (noz.upper ? 1.06 : 0.94) * flicker;
            var wMult = noz.wScale || 1.0;
            var baseW = (superBoost ? (noz.upper ? 0.30 : 0.28) : n2oActive ? (noz.upper ? 0.28 : 0.25) : (boost || driftFlame) ? (noz.upper ? 0.24 : 0.21) : 0.12) * wMult;
            var startOff = 0.04;

            for (var fs = 0; fs < segs; fs++) {
              var t0 = fs / segs, t1 = (fs + 1) / segs;
              var prof0 = t0 < 0.22 ? (0.76 + (t0 / 0.22) * 0.26) : (1.02 * Math.pow(1.0 - (t0 - 0.22) / 0.78, 0.85));
              var prof1 = t1 < 0.22 ? (0.76 + (t1 / 0.22) * 0.26) : (1.02 * Math.pow(Math.max(0, 1.0 - (t1 - 0.22) / 0.78), 0.85));
              var w0 = baseW * prof0, w1 = baseW * prof1;
              var jitA = superBoost ? 0.08 : (n2oActive || driftFlame) ? 0.09 : boost ? 0.07 : 0.012;
              var jit0 = Math.sin(fxPhase * 9.2 + fs * 2.9 + nIdx * 1.8) * jitA * t0;
              var jit1 = Math.sin(fxPhase * 9.2 + (fs + 1) * 2.9 + nIdx * 1.8) * jitA * t1;
              var d0 = startOff + flameLen * t0, d1 = startOff + flameLen * t1;
              var p0x = nx0 + jxF * d0 + rxF * jit0, p0y = ny0 + jyF * d0 + ryF * jit0, p0z = nz0 + jzF * d0 + rzF * jit0;
              var p1x = nx0 + jxF * d1 + rxF * jit1, p1y = ny0 + jyF * d1 + ryF * jit1, p1z = nz0 + jzF * d1 + rzF * jit1;

              if (superBoost) {
                if (noz.upper) {
                  setRgba(_cOuterA, 1.34, 0.56 - t0 * 0.16, 0.06, 0.84 * (1.0 - t0 * 0.45));
                  setRgba(_cOuterB, 1.14, 0.36 - t1 * 0.12, 0.02, 0.84 * (1.0 - t1 * 0.94));
                  setRgba(_cCoreA,  1.48, 1.28, 0.68, 0.88 * (1.0 - t0 * 0.58));
                  setRgba(_cCoreB,  1.26, 0.92, 0.30, 0.88 * (1.0 - t1 * 0.96));
                } else {
                  setRgba(_cOuterA, 0.76 - t0 * 0.58, 0.28 + t0 * 0.60, 1.42, 0.84 * (1.0 - t0 * 0.45));
                  setRgba(_cOuterB, 0.16, 0.86, 1.44, 0.84 * (1.0 - t1 * 0.94));
                  setRgba(_cCoreA,  1.18, 1.32, 1.50, 0.88 * (1.0 - t0 * 0.58));
                  setRgba(_cCoreB,  0.64, 1.20, 1.46, 0.88 * (1.0 - t1 * 0.96));
                }
              } else if (n2oActive || driftFlame) {
                setRgba(_cOuterA, 0.06, 0.44, 1.44, 0.86 * (1.0 - t0 * 0.44));
                setRgba(_cOuterB, 0.02, 0.26, 1.18, 0.86 * (1.0 - t1 * 0.95));
                setRgba(_cCoreA,  0.76, 1.20, 1.56, 0.90 * (1.0 - t0 * 0.58));
                setRgba(_cCoreB,  0.24, 0.82, 1.42, 0.90 * (1.0 - t1 * 0.97));
              } else if (boost) {
                setRgba(_cOuterA, 1.30, 0.50, 0.06, 0.78 * (1.0 - t0 * 0.50));
                setRgba(_cOuterB, 1.08, 0.30, 0.02, 0.78 * (1.0 - t1 * 0.95));
                setRgba(_cCoreA,  1.46, 1.22, 0.52, 0.84 * (1.0 - t0 * 0.62));
                setRgba(_cCoreB,  1.20, 0.84, 0.22, 0.84 * (1.0 - t1 * 0.96));
              } else if (noz.sparkStyle === 'ember') {
                setRgba(_cOuterA, 1.24, 0.54, 0.10, 0.44 * (1.0 - t0 * 0.60));
                setRgba(_cOuterB, 0.96, 0.32, 0.04, 0.44 * (1.0 - t1));
                setRgba(_cCoreA,  1.46, 1.16, 0.56, 0.52 * (1.0 - t0 * 0.72));
                setRgba(_cCoreB,  1.20, 0.78, 0.22, 0.52 * (1.0 - t1));
              } else {
                setRgba(_cOuterA, 0.08, 0.52, 1.05, 0.34 * (1.0 - t0 * 0.65));
                setRgba(_cOuterB, 0.05, 0.36, 0.84, 0.34 * (1.0 - t1));
                setRgba(_cCoreA,  0.56, 0.92, 1.18, 0.38 * (1.0 - t0 * 0.75));
                setRgba(_cCoreB,  0.24, 0.72, 1.02, 0.38 * (1.0 - t1));
              }

              pushRibbonSegment(plasmaFx, p0x, p0y, p0z, p1x, p1y, p1z, rxF, ryF, rzF, w0, w1, t0, t1, _cOuterA, _cOuterB);
              pushRibbonSegment(plasmaFx, p0x, p0y, p0z, p1x, p1y, p1z, uxF, uyF, uzF, w0 * 0.84, w1 * 0.84, t0, t1, _cOuterA, _cOuterB);
              pushRibbonSegment(plasmaFx, p0x, p0y, p0z, p1x, p1y, p1z, rxF, ryF, rzF, w0 * 0.38, w1 * 0.38, t0, t1, _cCoreA, _cCoreB);
              pushRibbonSegment(plasmaFx, p0x, p0y, p0z, p1x, p1y, p1z, uxF, uyF, uzF, w0 * 0.34, w1 * 0.34, t0, t1, _cCoreA, _cCoreB);
            }

            if (boost || driftFlame) {
              var sparkCount = superBoost ? 5 : 2;
              for (var sp = 0; sp < sparkCount; sp++) {
                var sAge = (fxPhase * 3.5 + nIdx * 0.23 + sp * 0.31) % 1.0;
                var sDist = 0.55 + sAge * (flameLen * 0.92);
                var sLat = Math.sin(fxPhase * 8.6 + sp * 3.1 + nIdx * 2.2) * (0.18 + sAge * 0.36);
                var sUp = Math.cos(fxPhase * 7.2 + sp * 2.7 + nIdx) * (0.12 + sAge * 0.24);
                var spx = nx0 + jxF * sDist + rxF * sLat + uxF * sUp;
                var spy = ny0 + jyF * sDist + ryF * sLat + uyF * sUp;
                var spz = nz0 + jzF * sDist + rzF * sLat + uzF * sUp;
                var sFade = 1.0 - sAge;
                if (superBoost) {
                  setRgba(_cSpA, 1.50, 1.28, 0.56, sFade * 0.92);
                  setRgba(_cSpB, 1.50, 1.28, 0.56, 0);
                } else {
                  setRgba(_cSpA, 0.56, 1.12, 1.54, sFade * 0.86);
                  setRgba(_cSpB, 0.56, 1.12, 1.54, 0);
                }
                var sLen = superBoost ? 0.64 : 0.42, sW = superBoost ? 0.040 : 0.032;
                pushRibbonSegment(sparkFx, spx, spy, spz, spx + jxF * sLen, spy + jyF * sLen, spz + jzF * sLen, rxF, ryF, rzF, sW, sW * 0.15, 0, 1, _cSpA, _cSpB);
                if (superBoost && sp % 2 === 0) {
                  var gSz = 0.24 * sFade;
                  var gW0 = gSz * 0.14, gW1 = 0.004;
                  pushRibbonSegment(sparkFx, spx, spy, spz, spx + tmpCamRight.x * gSz, spy + tmpCamRight.y * gSz, spz + tmpCamRight.z * gSz, tmpCamUp.x, tmpCamUp.y, tmpCamUp.z, gW0, gW1, 0, 1, _cSpA, _cSpB);
                  pushRibbonSegment(sparkFx, spx, spy, spz, spx - tmpCamRight.x * gSz, spy - tmpCamRight.y * gSz, spz - tmpCamRight.z * gSz, tmpCamUp.x, tmpCamUp.y, tmpCamUp.z, gW0, gW1, 0, 1, _cSpA, _cSpB);
                  pushRibbonSegment(sparkFx, spx, spy, spz, spx + tmpCamUp.x * gSz, spy + tmpCamUp.y * gSz, spz + tmpCamUp.z * gSz, tmpCamRight.x, tmpCamRight.y, tmpCamRight.z, gW0, gW1, 0, 1, _cSpA, _cSpB);
                  pushRibbonSegment(sparkFx, spx, spy, spz, spx - tmpCamUp.x * gSz, spy - tmpCamUp.y * gSz, spz - tmpCamUp.z * gSz, tmpCamRight.x, tmpCamRight.y, tmpCamRight.z, gW0, gW1, 0, 1, _cSpA, _cSpB);
                }
              }
            }
          }

          if (superBoost) {
            for (var lb = 0; lb < 4; lb++) {
              if (lb % 2 === 0) {
                setRgba(_cBoltA, 1.42, 1.08, 0.28, 0.82);
                setRgba(_cBoltB, 1.42, 1.08, 0.28, 0);
              } else {
                setRgba(_cBoltA, 0.28, 0.98, 1.46, 0.82);
                setRgba(_cBoltB, 0.28, 0.98, 1.46, 0);
              }
              var bAng = fxPhase * 3.8 + lb * 1.57;
              tmpVec.set(Math.cos(bAng) * 1.52, 0.78 + Math.sin(bAng * 1.8) * 0.34, 0.55).applyMatrix4(tmpKartMat);
              var pSx = tmpVec.x, pSy = tmpVec.y, pSz = tmpVec.z;
              tmpVec.set(Math.cos(bAng) * 1.72 + (lb % 2 === 0 ? 0.36 : -0.36), 1.02, 1.65).applyMatrix4(tmpKartMat);
              var pMx = tmpVec.x, pMy = tmpVec.y, pMz = tmpVec.z;
              tmpVec.set(Math.cos(bAng) * 1.38, 0.62, 2.95).applyMatrix4(tmpKartMat);
              var pEx = tmpVec.x, pEy = tmpVec.y, pEz = tmpVec.z;
              pushRibbonSegment(sparkFx, pSx, pSy, pSz, pMx, pMy, pMz, 0, 1, 0, 0.052, 0.052, 0, 1, _cBoltA, _cBoltA);
              pushRibbonSegment(sparkFx, pMx, pMy, pMz, pEx, pEy, pEz, 0, 1, 0, 0.052, 0.022, 0, 1, _cBoltA, _cBoltB);
            }
          }
        }

        // Abundant Pixar Molten Orange-Gold & Tier-Accented Ground Drift Tire Sparks (Zero-GC!)
        if (fr.drifting && airYF < 0.35 && fr.speed > 18) {
          var tier = fr.driftTier || 1;
          var mR = tier === 3 ? 1.56 : tier === 2 ? 1.52 : 1.48;
          var mG = tier === 3 ? 1.18 : tier === 2 ? 0.88 : 0.96;
          var mB = tier === 3 ? 0.24 : tier === 2 ? 0.26 : 0.22;
          var mA = tier === 3 ? 0.96 : tier === 2 ? 0.94 : 0.92;
          var aR = tier === 3 ? 1.60 : tier === 2 ? 1.26 : 1.56;
          var aG = tier === 3 ? 1.40 : tier === 2 ? 0.56 : 0.68;
          var aB = tier === 3 ? 0.65 : tier === 2 ? 1.50 : 0.14;
          var aA = tier === 3 ? 0.96 : tier === 2 ? 0.88 : 0.92;
          var nSparks = tier === 3 ? 24 : tier === 2 ? 20 : 16;
          for (var dk = 0; dk < nSparks; dk++) {
            var wheelX = dk % 2 === 0 ? -0.94 : 0.94;
            var ageS = (fxPhase * 3.8 + dk * 0.193) % 1.0;
            var isAcc = (dk % 4 === 0);
            var cR = isAcc ? aR : mR, cG = isAcc ? aG : mG, cB = isAcc ? aB : mB, cA = isAcc ? aA : mA;
            var fadeS = (1.0 - ageS * 0.85);
            setRgba(_cSpA, cR, cG, cB, cA * fadeS);
            setRgba(_cSpB, cR, cG * 0.55, cB * 0.3, 0);
            tmpVec.set(wheelX, 0.14, 1.04).applyMatrix4(tmpKartMat);
            var spAng = dk * 2.39996 + fxPhase * 3.1;
            var spreadOut = 0.25 + Math.abs(Math.sin(spAng)) * 1.45;
            var travelBack = 0.12 + ageS * (1.85 + (dk % 3) * 0.65);
            var arcUp = 0.08 + Math.sin(ageS * Math.PI) * (0.38 + (dk % 4) * 0.18);
            var sx0 = tmpVec.x + bxF * travelBack - rxF * fr.driftDir * (ageS * spreadOut) + rxF * Math.cos(spAng) * 0.22;
            var sy0 = Math.max(groundYF + 0.06, tmpVec.y + arcUp);
            var sz0 = tmpVec.z + bzF * travelBack - rzF * fr.driftDir * (ageS * spreadOut) + rzF * Math.cos(spAng) * 0.22;
            var streakLen = 0.42 + (dk % 3) * 0.24;
            var sx1 = sx0 + bxF * streakLen - rxF * fr.driftDir * 0.28;
            var sy1 = sy0 + 0.10 + (dk % 3) * 0.06;
            var sz1 = sz0 + bzF * streakLen - rzF * fr.driftDir * 0.28;
            pushRibbonSegment(sparkFx, sx0, sy0, sz0, sx1, sy1, sz1, tmpCamUp.x, tmpCamUp.y, tmpCamUp.z, 0.044, 0.010, 0, 1, _cSpA, _cSpB);
          }
        }

        // 3D Magnetic Pull Beam (Item Mode Magnet!)
        if (!isGarage && (fr.magnetTimer || 0) > 0 && fr.magnetTargetSeat >= 0 && state.racers[fr.magnetTargetSeat]) {
          var tgt = state.racers[fr.magnetTargetSeat];
          var tWx = typeof tgt.renderX === 'number' ? tgt.renderX : tgt.worldX;
          var tWy = typeof tgt.renderY === 'number' ? tgt.renderY : tgt.worldY;
          var tWz = typeof tgt.renderZ === 'number' ? tgt.renderZ : tgt.worldZ;
          for (var ms = 0; ms < 5; ms++) {
            var mt0 = ms / 5, mt1 = (ms + 1) / 5;
            var mj0 = Math.sin(jetPhase * 2.1 + ms * 2.2) * 0.32 * Math.sin(mt0 * Math.PI);
            var mj1 = Math.sin(jetPhase * 2.1 + (ms + 1) * 2.2) * 0.32 * Math.sin(mt1 * Math.PI);
            var mx0 = fWx + (tWx - fWx) * mt0 + tmpCamRight.x * mj0;
            var my0 = fWy + 1.1 + (tWy - fWy) * mt0 + Math.sin(mt0 * Math.PI) * 0.5;
            var mz0 = fWz + (tWz - fWz) * mt0 + tmpCamRight.z * mj0;
            var mx1 = fWx + (tWx - fWx) * mt1 + tmpCamRight.x * mj1;
            var my1 = fWy + 1.1 + (tWy - fWy) * mt1 + Math.sin(mt1 * Math.PI) * 0.5;
            var mz1 = fWz + (tWz - fWz) * mt1 + tmpCamRight.z * mj1;
            pushRibbonSegment(sparkFx, mx0, my0, mz0, mx1, my1, mz1, tmpCamUp.x, tmpCamUp.y, tmpCamUp.z, 0.14, 0.14, 0, 1, _cMagA, _cMagB);
          }
        }
      }

      // 3D Sky Thunderbolt Strikes (Item Mode Lightning!)
      var lfx = state.lightningFx || [];
      for (var li = 0; li < lfx.length; li++) {
        var lf = lfx[li];
        var lAlpha = clamp(lf.timer * 1.4, 0.2, 0.96);
        setRgba(_cBoltA, 1.50, 1.32, 0.42, lAlpha);
        setRgba(_cBoltB, 0.75, 0.48, 1.50, lAlpha);
        var px = lf.x, py = lf.y + 18.0, pz = lf.z;
        for (var ls = 0; ls < 6; ls++) {
          var nx = lf.x + (ls < 5 ? Math.sin(jetPhase * 3.1 + ls * 4.3 + li) * 1.15 : 0);
          var ny = lf.y + 18.0 * (1.0 - (ls + 1) / 6);
          var nz = lf.z + (ls < 5 ? Math.cos(jetPhase * 2.7 + ls * 3.7 + li) * 1.15 : 0);
          pushRibbonSegment(sparkFx, px, py, pz, nx, ny, nz, tmpCamRight.x, tmpCamRight.y, tmpCamRight.z, 0.24, 0.16, 0, 1, _cBoltA, _cBoltB);
          px = nx; py = ny; pz = nz;
        }
      }

      smokeFx.commit();
      plasmaFx.commit();
      sparkFx.commit();

      // 7. Render Full HDR + Bloom + Speed Blur + ACES Filmic Frame!
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }

    return {
      render: render,
      setTrack: function (nextTrack) {
        setTrack(nextTrack);
        renderer.shadowMap.needsUpdate = true;
      },
      setBloomEnabled: function (on) {
        if (bloomPass) bloomPass.enabled = Boolean(on);
      },
      getMapId: function () { return currentMapId; },
      setGarageView: function (active, yawOffset) {
        garageState.active = Boolean(active);
        if (typeof yawOffset === 'number') {
          garageState.yawOffset = yawOffset;
          garageState.autoSpin = false;
        } else if (active) {
          garageState.autoSpin = true;
        }
      },
      nudgeGarageYaw: function (deltaYaw) {
        garageState.autoSpin = false;
        garageState.yawOffset = (garageState.yawOffset + deltaYaw) % TAU;
      },
      setCameraMode: function (m) { cam.mode = ((m | 0) % 3 + 3) % 3; cam.initPos = false; },
      cycleCameraMode: function () { cam.mode = (cam.mode + 1) % 3; cam.initPos = false; return cam.mode; },
      getCameraMode: function () { return cam.mode; },
      resetCamera: function () {
        cam.ready = false;
        cam.initPos = false;
        cam.roll = 0;
        speedBlurCurr = 0.0;
      },
    };
  }

  var INTERNALS = {
    TAU: TAU,
    clamp: clamp,
    srgbToLin: srgbToLin,
    makeSrgbColor: makeSrgbColor,
    makeCanvas: makeCanvas,
    poly2D: poly2D,
    ell2D: ell2D,
    roundRect2D: roundRect2D,
    drawPawPrint2D: drawPawPrint2D,
    drawSunburst2D: drawSunburst2D,
    tileImage2D: tileImage2D,
    buildSobelNormalTexture: buildSobelNormalTexture,
    updateSobelNormalTexture: updateSobelNormalTexture,
    configureColorTex: configureColorTex,
    createGeoBuilder: createGeoBuilder,
    pushTriBuilder: pushTriBuilder,
    pushQuadBuilder: pushQuadBuilder,
    pushOrientedBoxBuilder: pushOrientedBoxBuilder,
    finalizeBuilderMesh: finalizeBuilderMesh,
    appendGeoToBuilder: appendGeoToBuilder,
  };

  return {
    createRenderer: createRenderer,
    parseGlbBuffer: parseGlbBufferToBaked3D,
    _internals: INTERNALS,
  };
});
