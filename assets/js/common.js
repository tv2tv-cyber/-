/* 스카이포장중기 · 아스콘포장.com v2 — 공통 스크립트
   의존성 없는 순수 JS. 라이트박스 · 토스트 · 연도 · 전화번호 복사 · 홈 최근 사진. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- 토스트 ---------- */
  let toastEl = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove('visible'), 3500);
  }

  /* ---------- 연도 ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- 전화번호 복사 ---------- */
  $$('[data-copy-phone]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const num = btn.getAttribute('data-copy-phone') || '010-3922-6665';
      try {
        await navigator.clipboard.writeText(num);
        toast('전화번호 ' + num + ' 를 복사했습니다.');
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = num; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast('전화번호를 복사했습니다.'); } catch (_) { toast('복사가 되지 않았습니다. 번호를 길게 눌러 복사해 주세요.'); }
        ta.remove();
      }
    });
  });

  /* ---------- 라이트박스 (공용) ---------- */
  let dialog, fullImg, photoLabel, photoCaption, photoCount, photoOriginal, prevBtn, nextBtn, dialogImage;
  const lb = { list: [], index: 0, opener: null };

  function ensureDialog() {
    if (dialog) return;
    dialog = document.createElement('dialog');
    dialog.id = 'photo-dialog';
    dialog.setAttribute('aria-label', '사진 크게 보기');
    dialog.innerHTML =
      '<div class="dialog-top">' +
        '<div class="dialog-meta"><span id="photo-label"></span><span id="photo-caption"></span></div>' +
        '<div class="dialog-actions"><span class="dialog-count" id="photo-count"></span>' +
        '<button type="button" id="photo-close" aria-label="사진 닫기">닫기 ×</button></div>' +
      '</div>' +
      '<div class="dialog-image" id="dialog-image">' +
        '<button type="button" id="photo-prev" aria-label="이전 사진">‹</button>' +
        '<img id="photo-full" alt="">' +
        '<button type="button" id="photo-next" aria-label="다음 사진">›</button>' +
      '</div>' +
      '<div class="dialog-bottom">' +
        '<a id="photo-original" target="_blank" rel="noopener">사진 새 창에서 열기 ↗</a>' +
        '<span class="dialog-hint">← → 이동 · ESC 닫기 · 좌우로 밀어 넘기기</span>' +
      '</div>';
    document.body.appendChild(dialog);
    fullImg = $('photo-full'); photoLabel = $('photo-label'); photoCaption = $('photo-caption');
    photoCount = $('photo-count'); photoOriginal = $('photo-original');
    prevBtn = $('photo-prev'); nextBtn = $('photo-next'); dialogImage = $('dialog-image');

    $('photo-close').addEventListener('click', () => dialog.close());
    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      fullImg.removeAttribute('src');
      if (lb.opener && typeof lb.opener.focus === 'function') lb.opener.focus({ preventScroll: true });
    });

    let startX = 0, startY = 0, tracking = false;
    dialogImage.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { tracking = false; return; }
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    dialogImage.addEventListener('touchend', (e) => {
      if (!tracking) return; tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX, dy = t.clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    dialogImage.addEventListener('touchcancel', () => { tracking = false; });
  }

  function render() {
    const item = lb.list[lb.index];
    if (!item) return;
    fullImg.src = item.full;
    fullImg.alt = item.alt || item.caption || '';
    photoLabel.textContent = item.label || '';
    photoCaption.textContent = item.caption || '';
    photoCount.textContent = (lb.index + 1) + ' / ' + lb.list.length;
    photoOriginal.href = item.full;
    const single = lb.list.length < 2;
    prevBtn.disabled = single; nextBtn.disabled = single;
    [1, -1].forEach((s) => {
      if (single) return;
      const next = lb.list[(lb.index + s + lb.list.length) % lb.list.length];
      if (next) { const pre = new Image(); pre.src = next.full; }
    });
  }
  function step(dir) {
    const len = lb.list.length;
    if (len < 2) return;
    lb.index = (lb.index + dir + len) % len;
    render();
  }
  function openLightbox(list, index, opener) {
    if (!list || !list.length) return;
    ensureDialog();
    lb.list = list; lb.index = Math.max(0, Math.min(index || 0, list.length - 1)); lb.opener = opener || null;
    render();
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
  }

  window.Sky = { $, $$, toast, openLightbox };

  /* ---------- 홈: 최근 시공사진 6장 ---------- */
  const homePhotos = $('home-photos');
  if (homePhotos && Array.isArray(window.SKY_PHOTOS)) {
    const list = window.SKY_PHOTOS.slice(0, 6);
    const frag = document.createDocumentFragment();
    list.forEach((p, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', (p.caption || '시공사진') + ' 크게 보기');
      const img = document.createElement('img');
      img.src = p.thumb; img.alt = p.caption || '시공사진'; img.loading = i > 2 ? 'lazy' : 'eager'; img.decoding = 'async';
      img.width = p.w; img.height = p.h;
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        openLightbox(window.SKY_PHOTOS.map((x) => ({ full: x.full, caption: x.caption, alt: x.caption, label: x.date ? x.date.replace(/-/g, '.') : '날짜 미확인' })), i, btn);
      });
      frag.appendChild(btn);
    });
    homePhotos.replaceChildren(frag);
  }
})();
