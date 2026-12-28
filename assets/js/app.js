/* 스카이포장중기 · 아스콘포장.com — 정적 홈페이지 스크립트
   의존성 없는 순수 JS. data/equipment.json · data/photos.json 을 읽어
   보유장비 · 날짜별 시공사진 · 라이트박스 · 문자 문의 도우미를 동작시킨다. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const BATCH = 24;
  const UNDATED = '__undated__';

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const fmtDate = d => (d ? d.replace(/-/g, '.') : '날짜 미확인');

  const state = {
    equipment: [],
    photos: [],
    visibleList: [],
    dateFilter: '',
    limit: BATCH,
    context: [],
    current: 0,
    opener: null,
  };

  /* ---------- 공통: 토스트 · 해 · 모바일 메뉴 ---------- */
  const toastEl = $('toast');
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove('visible'), 4000);
  }

  const yearEl = $('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menu = document.querySelector('.menu-toggle');
  const nav = $('main-nav');
  function closeMenu() {
    if (!nav || !menu) return;
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    const icon = menu.querySelector('span');
    if (icon) icon.textContent = '☰';
  }
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
      const icon = menu.querySelector('span');
      if (icon) icon.textContent = open ? '×' : '☰';
    });
    $$('a', nav).forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); }
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.header')) closeMenu();
    });
  }

  /* ---------- 라이트박스 ---------- */
  const dialog = $('photo-dialog');
  const fullImg = $('photo-full');
  const photoLabel = $('photo-label');
  const photoCaption = $('photo-caption');
  const photoCount = $('photo-count');
  const photoOriginal = $('photo-original');
  const prevBtn = $('photo-prev');
  const nextBtn = $('photo-next');
  const dialogImage = $('dialog-image');

  function renderLightbox() {
    const item = state.context[state.current];
    if (!item) return;
    fullImg.src = item.full;
    fullImg.alt = item.alt || item.caption || '';
    photoLabel.textContent = item.label || '';
    photoCaption.textContent = item.caption || '';
    photoCount.textContent = (state.current + 1) + ' / ' + state.context.length;
    photoOriginal.href = item.full;
    const single = state.context.length < 2;
    prevBtn.disabled = single;
    nextBtn.disabled = single;
    // 옆 사진 미리 불러오기
    [1, -1].forEach(step => {
      if (single) return;
      const next = state.context[(state.current + step + state.context.length) % state.context.length];
      if (next && next !== item) { const pre = new Image(); pre.src = next.full; }
    });
  }

  function openLightbox(items, index, opener) {
    if (!items.length) return;
    state.context = items;
    state.current = Math.max(0, Math.min(index, items.length - 1));
    state.opener = opener || null;
    renderLightbox();
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
  }

  function stepPhoto(step) {
    const len = state.context.length;
    if (len < 2) return;
    state.current = (state.current + step + len) % len;
    renderLightbox();
  }

  if (dialog) {
    $('photo-close').addEventListener('click', () => dialog.close());
    prevBtn.addEventListener('click', () => stepPhoto(-1));
    nextBtn.addEventListener('click', () => stepPhoto(1));
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepPhoto(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepPhoto(-1); }
    });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      fullImg.removeAttribute('src');
      if (state.opener && typeof state.opener.focus === 'function') {
        state.opener.focus({ preventScroll: true });
      }
    });

    // 모바일 좌우 스와이프
    let startX = 0, startY = 0, tracking = false;
    dialogImage.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) { tracking = false; return; }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    dialogImage.addEventListener('touchend', e => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) stepPhoto(dx < 0 ? 1 : -1);
    }, { passive: true });
    dialogImage.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });
  }

  /* ---------- 보유장비 ---------- */
  function renderEquipment() {
    const grid = $('equipment-grid');
    const frag = document.createDocumentFragment();

    state.equipment.forEach(item => {
      const card = make('article', 'equipment-card');
      card.dataset.category = item.category;

      if (item.images && item.images.length) {
        item.images.forEach((im, idx) => {
          const btn = make('button', 'photo-open');
          btn.type = 'button';
          btn.dataset.eq = item.number;
          btn.dataset.img = String(idx);
          btn.setAttribute('aria-label', (im.alt || im.caption || item.name) + ' 사진 크게 보기');
          const img = document.createElement('img');
          img.src = im.thumb;
          img.alt = im.alt || im.caption || item.name;
          img.loading = 'lazy';
          img.decoding = 'async';
          img.width = im.w;
          img.height = im.h;
          const zoom = make('span', 'photo-zoom', '＋');
          zoom.setAttribute('aria-hidden', 'true');
          btn.append(img, zoom);

          if (idx === 0) {
            card.append(btn);
          } else {
            let strip = card.querySelector('.equipment-photo-strip');
            if (!strip) {
              strip = make('div', 'equipment-photo-strip');
              strip.setAttribute('role', 'group');
              strip.setAttribute('aria-label', item.name + ' 추가 사진');
              card.append(strip);
            }
            strip.append(btn);
          }
        });
      } else {
        const ph = make('div', 'equipment-placeholder');
        const sym = make('span', 'placeholder-symbol', '＋');
        sym.setAttribute('aria-hidden', 'true');
        ph.append(sym, make('span', null, '사진은 상담 시 안내해 드립니다'));
        card.append(ph);
      }

      const content = make('div', 'equipment-content');
      const title = make('div', 'equipment-title');
      title.append(make('h3', null, item.name), make('span', null, `${item.number} / ${item.category}`));
      content.append(title, make('p', null, item.description), make('small', null, item.note));
      const link = make('a', 'inline-link', `${item.name} 문의 ↗`);
      link.href = '#contact';
      link.dataset.service = '장비임대·배차 상담';
      link.dataset.equipment = item.name;
      content.append(link);
      card.append(content);
      frag.append(card);
    });

    grid.replaceChildren(frag);
  }

  const eqFilters = $('equipment-filters');
  if (eqFilters) {
    eqFilters.addEventListener('click', e => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      const category = btn.dataset.filter;
      $$('.filter', eqFilters).forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('.equipment-card', $('equipment-grid')).forEach(card => {
        card.hidden = category !== '전체' && card.dataset.category !== category;
      });
    });
  }

  const equipmentGrid = $('equipment-grid');
  if (equipmentGrid) {
    equipmentGrid.addEventListener('click', e => {
      const btn = e.target.closest('.photo-open');
      if (!btn) return;
      const item = state.equipment.find(x => x.number === btn.dataset.eq);
      if (!item || !item.images || !item.images.length) return;
      const list = item.images.map(im => ({
        full: im.full,
        caption: im.caption,
        alt: im.alt || im.caption,
        label: '보유장비 · ' + item.name,
      }));
      openLightbox(list, Number(btn.dataset.img), btn);
    });
  }

  /* ---------- 날짜별 시공사진 ---------- */
  function filteredPhotos() {
    if (!state.dateFilter) return state.photos;
    if (state.dateFilter === UNDATED) return state.photos.filter(p => !p.date);
    return state.photos.filter(p => p.date === state.dateFilter);
  }

  function filterLabel() {
    return state.dateFilter === UNDATED ? '날짜 미확인' : fmtDate(state.dateFilter);
  }

  function renderPhotos() {
    const list = filteredPhotos();
    state.visibleList = list;
    const limit = state.dateFilter ? list.length : Math.min(state.limit, list.length);
    const gallery = $('photo-gallery');
    const frag = document.createDocumentFragment();

    for (let i = 0; i < limit; i++) {
      const p = list[i];
      const fig = make('figure', 'site-photo');
      const btn = make('button', 'photo-open');
      btn.type = 'button';
      btn.dataset.idx = String(i);
      btn.setAttribute('aria-label', `${p.caption} 사진 크게 보기`);
      const img = document.createElement('img');
      img.src = p.thumb;
      img.alt = p.caption;
      img.loading = i < 6 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.width = p.w;
      img.height = p.h;
      const zoom = make('span', 'photo-zoom', '＋');
      zoom.setAttribute('aria-hidden', 'true');
      btn.append(img, zoom);
      const cap = make('figcaption');
      cap.append(make('span', 'photo-date', fmtDate(p.date)), document.createTextNode(p.caption));
      fig.append(btn, cap);
      frag.append(fig);
    }
    gallery.replaceChildren(frag);

    const countEl = $('photos-count');
    if (state.dateFilter) {
      countEl.textContent = `${filterLabel()} · ${list.length}장`;
    } else {
      countEl.textContent = limit < list.length
        ? `총 ${list.length}장 중 ${limit}장 표시`
        : `총 ${list.length}장`;
    }

    const moreWrap = $('photos-more-wrap');
    const more = $('photos-more');
    if (list.length > limit) {
      moreWrap.hidden = false;
      more.innerHTML = `더 보기 (${Math.min(BATCH, list.length - limit)}장) <span aria-hidden="true">↓</span>`;
    } else {
      moreWrap.hidden = true;
    }
  }

  function initPhotos(photos) {
    state.photos = photos;
    const sel = $('photo-date-filter');
    const counts = new Map();
    photos.forEach(p => {
      const key = p.date || '';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const first = sel.options[0];
    if (first) first.textContent = `전체 날짜 (${photos.length}장)`;
    counts.forEach((n, key) => {
      const opt = document.createElement('option');
      opt.value = key || UNDATED;
      opt.textContent = key ? `${fmtDate(key)} (${n}장)` : `날짜 미확인 (${n}장)`;
      sel.append(opt);
    });
    sel.addEventListener('change', () => {
      state.dateFilter = sel.value;
      state.limit = state.dateFilter ? Infinity : BATCH;
      renderPhotos();
    });
    $('photos-more').addEventListener('click', () => {
      const before = state.limit;
      state.limit += BATCH;
      renderPhotos();
      const buttons = $$('#photo-gallery .photo-open');
      const target = buttons[Math.min(before, buttons.length - 1)];
      if (target) target.focus({ preventScroll: true });
    });
    const gallery = $('photo-gallery');
    gallery.addEventListener('click', e => {
      const btn = e.target.closest('.photo-open');
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      const list = state.visibleList.map(p => ({
        full: p.full,
        caption: p.caption,
        alt: p.caption,
        label: fmtDate(p.date),
      }));
      openLightbox(list, idx, btn);
    });
    renderPhotos();
  }

  /* ---------- 상담 안내: 서비스 선택 연동 + 문자 문의 도우미 ---------- */
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-service]');
    if (!link) return;
    const sel = $('service');
    if (!sel) return;
    const wanted = link.dataset.service;
    if ([...sel.options].some(o => o.value === wanted)) sel.value = wanted;
    if (link.dataset.equipment) $('details').value = '필요 장비: ' + link.dataset.equipment;
    const result = $('inquiry-result');
    if (result) result.hidden = true;
  });

  function smsHref(body) {
    const sep = /iPad|iPhone|iPod/.test(navigator.userAgent) ? '&' : '?';
    return 'sms:01039226665' + sep + 'body=' + encodeURIComponent(body);
  }

  const inquiry = $('inquiry');
  if (inquiry) {
    inquiry.addEventListener('submit', e => {
      e.preventDefault();
      const lines = [
        '[스카이포장중기 문의]',
        '문의: ' + $('service').value,
        '현장 위치: ' + ($('location').value.trim() || '상담 시 안내'),
        '희망 작업일: ' + ($('date').value || '협의'),
        '현장 조건·요청 사항: ' + ($('details').value.trim() || '상담 시 협의'),
      ];
      const message = lines.join('\n');
      $('result-text').value = message;
      $('send-sms').href = smsHref(message);
      $('inquiry-result').hidden = false;
      $('result-text').focus({ preventScroll: true });
      $('inquiry-result').scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'center',
      });
      toast('문의 내용이 준비되었습니다. 아직 전송되지 않았습니다.');
    });
    inquiry.addEventListener('input', () => { $('inquiry-result').hidden = true; });
  }

  async function copyText(value, fallback) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      if (fallback) {
        fallback.focus();
        fallback.select();
        try { return document.execCommand('copy'); } catch { return false; }
      }
      const el = document.createElement('textarea');
      el.value = value;
      el.style.position = 'fixed';
      el.style.left = '-9999px';
      document.body.append(el);
      el.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      el.remove();
      return ok;
    }
  }

  const copyPhone = $('copy-phone');
  if (copyPhone) {
    copyPhone.addEventListener('click', async () => {
      toast(await copyText('010-3922-6665') ? '전화번호를 복사했습니다.' : '전화번호 010-3922-6665를 길게 눌러 복사해 주세요.');
    });
  }
  const copyInquiry = $('copy-inquiry');
  if (copyInquiry) {
    copyInquiry.addEventListener('click', async () => {
      toast(await copyText($('result-text').value, $('result-text')) ? '문의 내용을 복사했습니다.' : '문의 내용이 선택되었습니다. 직접 복사해 주세요.');
    });
  }

  /* ---------- 시작 ---------- */
  async function init() {
    try {
      const [eqRes, phRes] = await Promise.all([
        fetch('data/equipment.json', { cache: 'no-cache' }),
        fetch('data/photos.json', { cache: 'no-cache' }),
      ]);
      if (!eqRes.ok) throw new Error('equipment.json ' + eqRes.status);
      if (!phRes.ok) throw new Error('photos.json ' + phRes.status);
      const [eqJson, phJson] = await Promise.all([eqRes.json(), phRes.json()]);
      state.equipment = Array.isArray(eqJson) ? eqJson : (eqJson.items || []);
      const photos = Array.isArray(phJson) ? phJson : (phJson.photos || []);
      renderEquipment();
      initPhotos(photos);
    } catch (err) {
      console.error(err);
      const grid = $('equipment-grid');
      if (grid) grid.replaceChildren(make('p', 'loading-note', '보유장비를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.'));
      const count = $('photos-count');
      if (count) count.textContent = '시공사진을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
    }
  }

  init();
})();
