let currentFormat = 'B';
let uploadedImage = null;
let lastDataURL   = null;
let shareDownloadDone = false;
let photoPosX = 50;
let photoPosY = 50;
let photoZoom = 100;

function updatePhotoAlign() {
  const px = document.getElementById('photo-pos-x');
  const py = document.getElementById('photo-pos-y');
  const pz = document.getElementById('photo-zoom');
  if (px) photoPosX = parseInt(px.value, 10);
  if (py) photoPosY = parseInt(py.value, 10);
  if (pz) photoZoom = parseInt(pz.value, 10);
  if (document.getElementById('pos-x-val')) document.getElementById('pos-x-val').textContent = Math.round(photoPosX) + '%';
  if (document.getElementById('pos-y-val')) document.getElementById('pos-y-val').textContent = Math.round(photoPosY) + '%';
  if (document.getElementById('zoom-val')) document.getElementById('zoom-val').textContent = Math.round(photoZoom) + '%';
  renderCropCanvas();
  if (uploadedImage && lastDataURL) generateCard();
}

function updatePhotoAlignUI() {
  const px = document.getElementById('photo-pos-x');
  const py = document.getElementById('photo-pos-y');
  const pz = document.getElementById('photo-zoom');
  if (px) px.value = Math.round(photoPosX);
  if (py) py.value = Math.round(photoPosY);
  if (pz) pz.value = Math.round(photoZoom);
  if (document.getElementById('pos-x-val')) document.getElementById('pos-x-val').textContent = Math.round(photoPosX) + '%';
  if (document.getElementById('pos-y-val')) document.getElementById('pos-y-val').textContent = Math.round(photoPosY) + '%';
  if (document.getElementById('zoom-val')) document.getElementById('zoom-val').textContent = Math.round(photoZoom) + '%';
  renderCropCanvas();
  if (uploadedImage && lastDataURL) generateCard();
}

function resetPhotoAlign() {
  photoPosX = 50;
  photoPosY = 50;
  photoZoom = 100;
  updatePhotoAlignUI();
}

const SESSION_ID = (() => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `HHG26-${code}`;
})();

function handleRoleChange(sel) {
  const wrap = document.getElementById('custom-role-wrap');
  if (sel.value === '__other__') {
    wrap.classList.add('visible');
    document.getElementById('custom-role-input').focus();
  } else {
    wrap.classList.remove('visible');
  }
}

function getRole() {
  const sel = document.getElementById('builder-role');
  if (sel.value === '__other__') {
    return document.getElementById('custom-role-input').value.trim() || 'Builder';
  }
  return sel.value || 'Builder';
}

function setFormat(fmt) {
  currentFormat = fmt;
  document.getElementById('btn-a').classList.toggle('active', fmt === 'A');
  document.getElementById('btn-b').classList.toggle('active', fmt === 'B');
  document.getElementById('btn-a').setAttribute('aria-selected', String(fmt === 'A'));
  document.getElementById('btn-b').setAttribute('aria-selected', String(fmt === 'B'));
  document.getElementById('format-b-fields').style.display = fmt === 'B' ? 'flex' : 'none';
  document.getElementById('id-badge').style.display = fmt === 'B' ? 'flex' : 'none';
  document.getElementById('gen-btn').querySelector('.btn-text').textContent =
    fmt === 'B' ? 'Generate My Card' : 'Apply HH Goa Frame';
  if (uploadedImage && lastDataURL) generateCard();
}

const uploadZone = document.getElementById('upload-zone');
document.getElementById('photo-input').addEventListener('change', e => {
  if (e.target.files[0]) loadFile(e.target.files[0]);
});
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => {
  e.preventDefault(); uploadZone.classList.remove('drag-over');
  if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
});

function triggerFileInput(e) {
  if (e) e.stopPropagation();
  const input = document.getElementById('photo-input');
  if (input) {
    input.style.pointerEvents = 'auto';
    input.click();
    setTimeout(() => { if (uploadedImage) input.style.pointerEvents = 'none'; }, 1000);
  }
}

function loadFile(file) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      uploadedImage = img;
      const cropWrap = document.getElementById('crop-preview-wrapper');
      if (cropWrap) cropWrap.style.display = 'block';
      const pInput = document.getElementById('photo-input');
      if (pInput) pInput.style.pointerEvents = 'none';
      document.getElementById('u-icon').style.display = 'none';
      document.getElementById('u-text').textContent = 'Photo ready';
      document.getElementById('u-sub').innerHTML = '<span class="u-change" onclick="triggerFileInput(event)">Tap to change photo</span>';
      document.getElementById('photo-align-controls').style.display = 'block';
      uploadZone.style.padding = '14px 10px';
      renderCropCanvas();
      setupCropCanvasEvents();
      if (lastDataURL) generateCard();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function renderCropCanvas() {
  if (!uploadedImage) return;
  const canvas = document.getElementById('crop-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.fillStyle = '#14361E';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  drawSmartPhoto(ctx, uploadedImage, 0, 0, size, size);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#F2B705';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

let isDraggingPhoto = false;
let dragStartX = 0, dragStartY = 0;
let initialPosX = 50, initialPosY = 50;

function setupCropCanvasEvents() {
  const canvas = document.getElementById('crop-canvas');
  if (!canvas || canvas.dataset.eventsSet) return;
  canvas.dataset.eventsSet = 'true';
  const getPos = e => (e.touches && e.touches.length ? e.touches[0] : e);
  const startDrag = e => {
    e.preventDefault();
    isDraggingPhoto = true;
    const pos = getPos(e);
    dragStartX = pos.clientX; dragStartY = pos.clientY;
    initialPosX = photoPosX; initialPosY = photoPosY;
    canvas.style.cursor = 'grabbing';
  };
  const moveDrag = e => {
    if (!isDraggingPhoto) return;
    e.preventDefault();
    const pos = getPos(e);
    const dx = pos.clientX - dragStartX;
    const dy = pos.clientY - dragStartY;
    const sens = 0.35 / (photoZoom / 100);
    photoPosX = Math.max(0, Math.min(100, initialPosX - dx * sens));
    photoPosY = Math.max(0, Math.min(100, initialPosY - dy * sens));
    updatePhotoAlignUI();
  };
  const endDrag = () => { isDraggingPhoto = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('mousedown', startDrag);
  window.addEventListener('mousemove', moveDrag);
  window.addEventListener('mouseup', endDrag);
  canvas.addEventListener('touchstart', startDrag, { passive: false });
  window.addEventListener('touchmove', moveDrag, { passive: false });
  window.addEventListener('touchend', endDrag);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    photoZoom = Math.max(100, Math.min(300, photoZoom + (e.deltaY < 0 ? 5 : -5)));
    updatePhotoAlignUI();
  }, { passive: false });
}

async function generateCard() {
  ['upload-zone','builder-name','builder-role','custom-role-input','builder-title'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.borderColor = '';
  });
  if (!uploadedImage) {
    showToast('Please upload a photo first!');
    const uz = document.getElementById('upload-zone');
    if (uz) uz.style.borderColor = 'var(--red)';
    return;
  }
  if (currentFormat === 'B') {
    const nameVal = document.getElementById('builder-name').value.trim();
    if (!nameVal) {
      showToast('Full Name is required!');
      const el = document.getElementById('builder-name');
      el.style.borderColor = 'var(--red)'; el.focus(); return;
    }
    const roleVal = getRole();
    if (!roleVal || roleVal === 'Pick your stack') {
      showToast('Stack / Role is required!');
      const el = document.getElementById('builder-role');
      el.style.borderColor = 'var(--red)'; el.focus(); return;
    }
    const titleVal = document.getElementById('builder-title').value.trim();
    if (!titleVal) {
      showToast('Builder Title is required!');
      const el = document.getElementById('builder-title');
      el.style.borderColor = 'var(--red)'; el.focus(); return;
    }
  }
  const btn = document.getElementById('gen-btn');
  btn.classList.add('loading');
  await new Promise(r => setTimeout(r, 60));
  try {
    currentFormat === 'B' ? await drawIDCard() : await drawPFPFrame();
    document.getElementById('prev-placeholder').style.display = 'none';
    document.getElementById('preview-section').classList.add('visible');
    if (window.innerWidth < 768)
      document.getElementById('preview-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) { console.error(e); showToast('Something went wrong, try again.'); }
  btn.classList.remove('loading');
}

function downloadCard() {
  if (!lastDataURL) return;
  const a = document.createElement('a');
  a.href = lastDataURL;
  a.download = `HHGoa2026_${currentFormat === 'B' ? 'IDCard' : 'PFPFrame'}_${SESSION_ID}.png`;
  a.click();
  showToast('Downloaded! Share with #FrameInGoa');
}

function shareToX() {
  if (!lastDataURL) return;
  const name  = document.getElementById('builder-name').value.trim();
  const role  = getRole();
  const title = document.getElementById('builder-title').value.trim();
  const caption = currentFormat === 'B' ? [
    `Just got my HH Goa 2026 Builder ID Card`,
    name  ? `Builder: ${name}` : '',
    role  ? `Stack: ${role}` : '',
    title ? `Title: ${title}` : '',
    ``,
    `Generate yours → https://hhgoa.com`,
    ``,
    `#FrameInGoa #HackerHouseGoa #BuildInGoa`,
  ].filter(Boolean).join('\n') : [
    `Got my HH Goa 2026 PFP frame`,
    `4 days · 500 builders · Goa, India · October 28-31`,
    ``,
    `Generate yours → https://hhgoa.com`,
    ``,
    `#FrameInGoa #HackerHouseGoa #BuildInGoa`,
  ].join('\n');

  const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`;

  const a = document.createElement('a');
  a.href = lastDataURL;
  a.download = `HHGoa2026_${currentFormat === 'B' ? 'IDCard' : 'PFPFrame'}_${SESSION_ID}.png`;
  a.click();

  showShareModal(tweetUrl);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

function showShareModal(tweetUrl) {
  const modal = document.getElementById('share-modal');
  if (!modal) return;
  const isFrame = currentFormat === 'A';
  const label = isFrame ? 'PFP Frame' : 'ID card';
  const titleEl = document.getElementById('share-modal-title');
  const itemEl  = document.getElementById('share-modal-item');
  if (titleEl) titleEl.textContent = `${label} downloaded!`;
  if (itemEl)  itemEl.textContent  = `downloaded ${label}`;
  const btn = document.getElementById('share-modal-tweet-btn');
  if (btn) btn.onclick = () => { window.open(tweetUrl, '_blank', 'noopener,noreferrer,width=600,height=500'); closeShareModal(); };
  modal.classList.add('visible');
}

function closeShareModal() {
  const modal = document.getElementById('share-modal');
  if (modal) modal.classList.remove('visible');
}
