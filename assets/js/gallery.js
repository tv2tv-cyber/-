/* 시공사진 페이지 — data/photos.js(window.SKY_PHOTOS)를 읽어 날짜별로 묶어 표시 */
(() => {
  'use strict';
  const photos = window.SKY_PHOTOS || [];
  const { $, openLightbox } = window.Sky;
  const gallery = $('photo-gallery');
  if (!gallery) return;
  const select = $('photo-date-filter');
  const countEl = $('photos-count');
  const moreWrap = $('photos-more-wrap');
  const moreBtn = $('photos-more');
  const UNDATED = '__undated__';
  const BATCH = 30;
  const state = { date: '', limit: BATCH };

  const fmtDate = (d) => (d ? d.replace(/-/g, '.') : '날짜 미확인');

  /* 날짜 목록 (최신순, 날짜 미확인은 마지막) */
  const counts = new Map();
  photos.forEach((p) => { const k = p.date || ''; counts.set(k, (counts.get(k) || 0) + 1); });
  const dated = [...counts.keys()].filter((k) => k).sort().reverse();
  if (counts.has('')) {
    const opt = document.createElement('option');
    opt.value = UNDATED; opt.textContent = '날짜 미확인 (' + counts.get('') + '장)';
    select.appendChild(opt);
  }
  dated.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d; opt.textContent = fmtDate(d) + ' (' + counts.get(d) + '장)';
    select.appendChild(opt);
  });

  function filtered() {
    if (!state.date) return photos;
    if (state.date === UNDATED) return photos.filter((p) => !p.date);
    return photos.filter((p) => p.date === state.date);
  }

  function render() {
    const list = filtered();
    const visible = list.slice(0, state.limit);
    const frag = document.createDocumentFragment();
    let currentDate = null, groupEl = null, gridEl = null, groupCount = 0;

    visible.forEach((p, idx) => {
      const dateKey = p.date || '';
      if (dateKey !== currentDate) {
        currentDate = dateKey;
        groupEl = document.createElement('section');
        groupEl.className = 'date-group';
        const h = document.createElement('h2');
        const small = document.createElement('small');
        small.textContent = (counts.get(dateKey) || 0) + '장';
        h.append(document.createTextNode(fmtDate(dateKey)), small);
        gridEl = document.createElement('div');
        gridEl.className = 'gallery';
        groupEl.append(h, gridEl);
        frag.appendChild(groupEl);
        groupCount = 0;
      }
      groupCount += 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', (p.caption || '시공사진') + ' 크게 보기');
      const img = document.createElement('img');
      img.src = p.thumb; img.alt = p.caption || '시공사진';
      img.loading = idx < 10 ? 'eager' : 'lazy'; img.decoding = 'async';
      img.width = p.w; img.height = p.h;
      const cap = document.createElement('span');
      cap.className = 'cap'; cap.textContent = p.caption || '';
      btn.append(img, cap);
      btn.addEventListener('click', () => {
        const ctx = list.map((x) => ({ full: x.full, caption: x.caption, alt: x.caption, label: fmtDate(x.date) }));
        openLightbox(ctx, list.indexOf(p), btn);
      });
      gridEl.appendChild(btn);
    });

    gallery.replaceChildren(frag);
    countEl.textContent = '전체 ' + photos.length + '장 · 지금 ' + visible.length + '장 표시';
    moreWrap.hidden = visible.length >= list.length;
  }

  select.addEventListener('change', () => {
    state.date = select.value;
    state.limit = state.date ? photos.length : BATCH;
    render();
    const top = gallery.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  });

  moreBtn.addEventListener('click', () => {
    state.limit += BATCH;
    render();
  });

  render();
})();
