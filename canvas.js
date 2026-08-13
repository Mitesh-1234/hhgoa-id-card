const temImage = new Image();
if (typeof TEM111_DATA_URL !== 'undefined') {
  temImage.src = TEM111_DATA_URL;
} else {
  temImage.src = 'tem111.png';
  fetch('tem111.png')
    .then(res => res.blob())
    .then(blob => {
      const r = new FileReader();
      r.onload = () => { temImage.src = r.target.result; };
      r.readAsDataURL(blob);
    })
    .catch(() => {});
}

async function drawIDCard() {
  const W = 1535, H = 1024;
  const canvas = document.getElementById('out-canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (!temImage.complete || temImage.naturalWidth === 0) {
    await new Promise(resolve => {
      temImage.onload = resolve;
      temImage.onerror = resolve;
    });
  }

  const name   = document.getElementById('builder-name').value.trim();
  const role   = getRole();
  const org    = (document.getElementById('builder-org') ? document.getElementById('builder-org').value.trim() : '') || 'HH Goa Builder';
  const titleV = document.getElementById('builder-title').value.trim();

  document.getElementById('id-display').textContent = SESSION_ID;
  document.getElementById('id-badge').style.display = 'flex';

  ctx.drawImage(temImage, 0, 0, W, H);

  const photoCX = 355, photoCY = 493, photoR = 225;
  ctx.save();
  ctx.beginPath();
  ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2);
  ctx.clip();
  drawSmartPhoto(ctx, uploadedImage, photoCX - photoR, photoCY - photoR, photoR * 2, photoR * 2);
  ctx.restore();

  const textX = 760;
  ctx.save();
  ctx.textBaseline = 'top';

  ctx.font = '700 23px "Space Grotesk", sans-serif';
  ctx.fillStyle = '#1A3A20';
  ctx.fillText(name.toUpperCase(), textX, 312);
  ctx.fillText(role.toUpperCase(), textX, 405);
  ctx.fillText(org.toUpperCase(), textX, 495);

  ctx.font = '700 24px "Space Grotesk", monospace';
  ctx.fillStyle = '#B32A16';
  ctx.fillText(SESSION_ID, textX, 575);

  ctx.font = '700 23px "Space Grotesk", sans-serif';
  ctx.fillStyle = '#1A3A20';
  ctx.fillText('OCT 28 - 31, 2026', textX, 665);

  ctx.fillStyle = '#B32A16';
  ctx.fillText(titleV.toUpperCase(), textX, 745);

  ctx.restore();

  const boxX = 1065, boxY = 870, boxW = 340;
  drawBarcode(ctx, boxX + 15, boxY, boxW - 30, 70, SESSION_ID);

  try {
    lastDataURL = canvas.toDataURL('image/png');
  } catch (err) {
    showToast('Export failed. Please use a local web server.');
  }
}

async function drawPFPFrame() {
  const S = 1600;
  const canvas = document.getElementById('out-canvas');
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

  const FT = 110;

  ctx.fillStyle = '#14361E'; ctx.fillRect(0, 0, S, S);
  addNoise(ctx, 0, 0, S, S, 'rgba(255,243,220,', 3500, 0.015);

  ctx.save();
  ctx.beginPath(); ctx.rect(FT, FT, S - FT * 2, S - FT * 2); ctx.clip();
  drawSmartPhoto(ctx, uploadedImage, FT, FT, S - FT * 2, S - FT * 2);
  ctx.restore();

  ctx.fillStyle = '#1E4D2B';
  ctx.fillRect(0, 0, S, FT);
  ctx.fillRect(0, S - FT, S, FT);
  ctx.fillRect(0, 0, FT, S);
  ctx.fillRect(S - FT, 0, FT, S);

  drawFrameTiles(ctx, S, FT);

  ctx.fillStyle = '#E23B22';
  const RL = 8;
  [[0,0,S,RL],[0,FT-RL,S,RL],[0,S-FT,S,RL],[0,S-RL,S,RL],
   [0,0,RL,S],[FT-RL,0,RL,S],[S-FT,0,RL,S],[S-RL,0,RL,S]].forEach(r => ctx.fillRect(...r));

  [[0,0],[S-FT,0],[0,S-FT],[S-FT,S-FT]].forEach(([cx,cy]) => {
    ctx.fillStyle = '#F2B705'; ctx.fillRect(cx,cy,FT,FT);
    ctx.fillStyle = '#1E4D2B'; ctx.fillRect(cx+14,cy+14,FT-28,FT-28);
    ctx.fillStyle = '#F2B705'; ctx.fillRect(cx+24,cy+24,FT-48,FT-48);
    ctx.fillStyle = '#14361E'; ctx.fillRect(cx+36,cy+36,FT-72,FT-72);
  });

  ctx.save(); ctx.globalAlpha = 0.35;
  drawPalmSilhouette(ctx, FT + 20, FT - 5, 80, '#F2B705');
  drawPalmSilhouette(ctx, S - FT - 20, FT - 5, 80, '#F2B705');
  ctx.restore();

  ctx.save();
  ctx.font = 'normal 38px "Rozha One", serif'; ctx.fillStyle = '#FFF8ED';
  ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
  ctx.fillText('HACKER HOUSE  GOA', S / 2, FT / 2 + 13);
  ctx.restore();

  ctx.save();
  ctx.font = '700 20px "Space Grotesk"'; ctx.fillStyle = '#F2B705';
  ctx.textAlign = 'center';
  ctx.fillText('OCT 28-31  ·  GOA  ·  2026', S / 2, S - FT / 2 + 8);
  ctx.restore();

  ctx.save(); ctx.translate(FT / 2, S / 2); ctx.rotate(-Math.PI / 2);
  ctx.font = '700 20px "Space Grotesk"'; ctx.fillStyle = '#FFF8ED'; ctx.textAlign = 'center';
  ctx.fillText('#FrameInGoa', 0, 6); ctx.restore();

  ctx.save(); ctx.translate(S - FT / 2, S / 2); ctx.rotate(Math.PI / 2);
  ctx.font = '700 20px "Space Grotesk"'; ctx.fillStyle = '#FFF8ED'; ctx.textAlign = 'center';
  ctx.fillText('hhgoa.com', 0, 6); ctx.restore();

  drawWaves(ctx, 0, S - FT + 2, S, FT - 14, 'rgba(242,183,5,0.25)');

  ctx.save(); ctx.strokeStyle = 'rgba(255,243,220,0.3)'; ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const p = FT + (S - FT * 2) * (i / 8);
    ctx.beginPath(); ctx.moveTo(FT - 14, p); ctx.lineTo(FT, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S - FT, p); ctx.lineTo(S - FT + 14, p); ctx.stroke();
  }
  ctx.restore();

  lastDataURL = canvas.toDataURL('image/png');
}

function drawSmartPhoto(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const zoomFactor = (typeof photoZoom !== 'undefined' ? photoZoom : 100) / 100;
  const scale = Math.max(w / iw, h / ih) * zoomFactor;
  const sw = w / scale, sh = h / scale;
  const posX = typeof photoPosX !== 'undefined' ? photoPosX / 100 : 0.5;
  const posY = typeof photoPosY !== 'undefined' ? photoPosY / 100 : 0.5;
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * posX));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * posY));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawPalmSilhouette(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + size * 0.1, y - size * 0.5, x, y - size);
  ctx.stroke();
  [[-0.7,0.45],[0.7,0.45],[-1.3,0.35],[1.3,0.35],[0,-0.1]].forEach(([a,l]) => {
    ctx.lineWidth = size * 0.04;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + Math.sin(a)*size*l*0.5, y-size-Math.cos(a)*size*l*0.2, x+Math.sin(a)*size*l, y-size-Math.cos(a)*size*l*0.4);
    ctx.stroke();
  });
  ctx.restore();
}

function drawWaves(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.fillStyle = color;
  const waveH = h * 0.4, waves = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h - waveH * 0.5);
  const step = w / waves;
  for (let i = 0; i < waves; i++) {
    const wx = x + i * step;
    ctx.quadraticCurveTo(wx + step * 0.25, y + h - waveH, wx + step * 0.5, y + h - waveH * 0.5);
    ctx.quadraticCurveTo(wx + step * 0.75, y + h, wx + step, y + h - waveH * 0.5);
  }
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawFrameTiles(ctx, S, FT) {
  const step = FT;
  const pats = ['#1E4D2B','#B32A16','#D19A04','#1E4D2B','#14361E'];
  for (let i = 0; i * step < S; i++) {
    if (i % 3 === 0) {
      ctx.fillStyle = pats[i % pats.length];
      ctx.globalAlpha = 0.25;
      ctx.fillRect(i * step, 0, step, FT);
      ctx.fillRect(i * step, S - FT, step, FT);
      ctx.globalAlpha = 1;
    }
  }
}

function drawBarcode(ctx, x, y, w, h, id) {
  ctx.save();
  const bars = 55;
  const step = w / bars;
  for (let i = 0; i < bars; i++) {
    ctx.fillStyle = `rgba(23,19,14,${0.65 + (i % 4 === 0 ? 0.3 : 0)})`;
    const bw = (i % 3 === 0 || i % 7 === 0) ? step * 0.7 : step * 0.32;
    ctx.fillRect(x + i * step, y, bw, h);
  }
  ctx.restore();
}

function addNoise(ctx, x, y, w, h, colorBase, count, maxAlpha) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `${colorBase}${(Math.random() * maxAlpha).toFixed(3)})`;
    ctx.fillRect(x + Math.random() * w, y + Math.random() * h, Math.random() * 1.8 + 0.4, Math.random() * 1.8 + 0.4);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', curY = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, curY); line = w; curY += lineH;
    } else { line = test; }
  }
  ctx.fillText(line, x, curY);
}
