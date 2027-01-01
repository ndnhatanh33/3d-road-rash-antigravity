import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createRoadTextures(theme = 'coastal') {
  const w = 1024;
  const h = 1024;
  const albedo = makeCanvas(w, h);
  const ctx = albedo.getContext('2d');

  const rough = makeCanvas(w, h);
  const rctx = rough.getContext('2d');

  // Base dark asphalt
  const baseColor = theme === 'neon' ? '#141923' : theme === 'canyon' ? '#231f1e' : '#1b1f27';
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  rctx.fillStyle = theme === 'neon' ? '#707070' : '#a8a8a8';
  rctx.fillRect(0, 0, w, h);

  // Subtle asphalt aggregate grain
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = 1 + Math.random() * 2;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.03 + Math.random() * 0.05})`;
    ctx.fillRect(x, y, s, s);

    if (i % 3 === 0) {
      const rv = 110 + Math.floor(Math.random() * 110);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, s + 1, s + 1);
    }
  }

  // Longitudinal tire wear tracks & wet specular streaks
  const laneCenters = [w * 0.18, w * 0.4, w * 0.6, w * 0.82];
  for (const cx of laneCenters) {
    const grad = ctx.createLinearGradient(cx - 55, 0, cx + 55, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 55, 0, 110, h);

    // Glossy tire polish in roughness map (darker = smoother/shinier)
    const rgrad = rctx.createLinearGradient(cx - 45, 0, cx + 45, 0);
    rgrad.addColorStop(0, 'rgba(60,60,60,0)');
    rgrad.addColorStop(0.5, theme === 'neon' ? 'rgba(20,20,20,0.85)' : 'rgba(55,55,55,0.65)');
    rgrad.addColorStop(1, 'rgba(60,60,60,0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(cx - 45, 0, 90, h);
  }

  // Outer shoulder red/white rumble strips
  const stripW = 28;
  const segH = 128;
  for (let y = 0; y < h; y += segH) {
    const isAccent = (y / segH) % 2 === 0;
    ctx.fillStyle = isAccent
      ? (theme === 'neon' ? '#06b6d4' : '#ef4444')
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

  // Dashed lane dividers (4 lanes total)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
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

  return { map, roughnessMap };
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

export function createSkyTexture(topHex, midHex, horizonHex) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.42, midHex);
  grad.addColorStop(0.62, horizonHex);
  grad.addColorStop(1.0, topHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Add subtle stars if dark sky
  if (topHex === '#030712' || topHex === '#0f172a') {
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 210;
      const a = 0.2 + Math.random() * 0.7;
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(x, y, 1.4, 1.4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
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
      const lit = Math.random() > 0.42;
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
