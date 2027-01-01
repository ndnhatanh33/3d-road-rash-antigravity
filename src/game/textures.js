import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Convert a grayscale height canvas into a tangent-space Normal Map
function heightCanvasToNormalTexture(heightCanvas, strength = 2.2) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outCanvas = makeCanvas(w, h);
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);
      let nx = (hL - hR) * strength;
      let ny = (hU - hD) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRoadTextures(theme = 'coastal') {
  const w = 1024;
  const h = 1024;
  const albedo = makeCanvas(w, h);
  const ctx = albedo.getContext('2d');

  const rough = makeCanvas(w, h);
  const rctx = rough.getContext('2d');

  const height = makeCanvas(512, 512);
  const hctx = height.getContext('2d');

  // Base dark asphalt
  const baseColor = theme === 'neon' ? '#131720' : theme === 'canyon' ? '#24201f' : '#1b1f26';
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  rctx.fillStyle = theme === 'neon' ? '#606060' : '#9c9c9c';
  rctx.fillRect(0, 0, w, h);

  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 512, 512);

  // Fine aggregate grain for albedo, roughness, and height (normal map)
  for (let i = 0; i < 28000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = 1 + Math.random() * 2.2;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.035 + Math.random() * 0.055})`;
    ctx.fillRect(x, y, s, s);

    if (i % 2 === 0) {
      const hv = 85 + Math.floor(Math.random() * 90);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect((x / w) * 512, (y / h) * 512, 2, 2);
    }
    if (i % 3 === 0) {
      const rv = 95 + Math.floor(Math.random() * 115);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, s + 1, s + 1);
    }
  }

  // Longitudinal tire wear tracks & wet specular streaks
  const laneCenters = [w * 0.18, w * 0.39, w * 0.61, w * 0.82];
  for (const cx of laneCenters) {
    const grad = ctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 58, 0, 116, h);

    const rgrad = rctx.createLinearGradient(cx - 50, 0, cx + 50, 0);
    rgrad.addColorStop(0, 'rgba(60,60,60,0)');
    rgrad.addColorStop(0.5, theme === 'neon' ? 'rgba(14,14,14,0.9)' : 'rgba(42,42,42,0.7)');
    rgrad.addColorStop(1, 'rgba(60,60,60,0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(cx - 50, 0, 100, h);
  }

  // Subtle asphalt cracks / tar seams
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.45)';
  ctx.lineWidth = 2;
  for (let c = 0; c < 6; c++) {
    ctx.beginPath();
    let cx = 80 + Math.random() * (w - 160);
    let cy = Math.random() * h;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 40;
      cy += 20 + Math.random() * 40;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Outer shoulder red/white rumble strips
  const stripW = 26;
  const segH = 128;
  for (let y = 0; y < h; y += segH) {
    const isAccent = (y / segH) % 2 === 0;
    ctx.fillStyle = isAccent
      ? (theme === 'neon' ? '#06b6d4' : '#dc2626')
      : '#e2e8f0';
    ctx.fillRect(0, y, stripW, segH);
    ctx.fillRect(w - stripW, y, stripW, segH);
  }

  // Crisp edge lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(stripW + 10, 0, 10, h);
  ctx.fillRect(w - stripW - 20, 0, 10, h);

  // Center double yellow/cyan line
  ctx.fillStyle = theme === 'neon' ? '#38bdf8' : '#f59e0b';
  ctx.fillRect(w / 2 - 12, 0, 8, h);
  ctx.fillRect(w / 2 + 4, 0, 8, h);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  for (let y = 32; y < h; y += 256) {
    ctx.fillRect(w * 0.28 - 5, y, 10, 128);
    ctx.fillRect(w * 0.72 - 5, y, 10, 128);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  const normalMap = heightCanvasToNormalTexture(height, 2.5);
  normalMap.anisotropy = 8;

  return { map, roughnessMap, normalMap };
}

export function createTerrainTexture(theme = 'coastal') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = theme === 'canyon' ? '#6b2f16' : theme === 'neon' ? '#0b1120' : '#263829';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarbonTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const odd = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = odd ? '#27272a' : '#09090b';
      ctx.fillRect(x, y, 7, 7);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

// High-contrast Equirectangular Studio Environment Map for crisp IBL reflections in Garage
export function createStudioEnvTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e293b');
  grad.addColorStop(0.45, '#0f172a');
  grad.addColorStop(0.55, '#090d16');
  grad.addColorStop(1.0, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Studio softbox light strips for realistic clearcoat reflections on bike fairings
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(60, 22, 160, 18);
  ctx.fillRect(290, 26, 150, 16);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(30, 108, 110, 10);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(360, 108, 110, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Equirectangular Sky + Sun Glare Environment Map for Race IBL reflections
export function createSkyTexture(topHex, midHex, horizonHex) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.38, midHex);
  grad.addColorStop(0.52, horizonHex);
  grad.addColorStop(0.62, '#1e293b');
  grad.addColorStop(1.0, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Bright sun/horizon highlight band for metallic reflections
  const sunGrad = ctx.createRadialGradient(256, 128, 4, 256, 128, 70);
  sunGrad.addColorStop(0, 'rgba(255,255,240,0.95)');
  sunGrad.addColorStop(0.3, 'rgba(253,224,71,0.45)');
  sunGrad.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(180, 58, 152, 140);

  if (topHex === '#030712' || topHex === '#0f172a') {
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.65})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 105, 1.2, 1.2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingTexture(accentHex = '#38bdf8') {
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 500; y += 22) {
    for (let x = 14; x < 242; x += 28) {
      const lit = Math.random() > 0.4;
      if (lit) {
        const warm = Math.random() > 0.35;
        ctx.fillStyle = warm ? '#fde68a' : accentHex;
        ctx.globalAlpha = 0.45 + Math.random() * 0.55;
      } else {
        ctx.fillStyle = '#111827';
        ctx.globalAlpha = 1;
      }
      ctx.fillRect(x, y, 16, 12);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createHighwaySignTexture(label = 'PACIFIC COAST HWY 1') {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
