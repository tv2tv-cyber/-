/* 보유장비 페이지 — 사진 크게 보기 + 분류 필터 */
(() => {
  'use strict';
  const items = (window.SKY_EQUIPMENT && window.SKY_EQUIPMENT.items) || [];
  const { $, $$, openLightbox } = window.Sky;

  const grid = $('equipment-list');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.eq-photo');
      if (!btn) return;
      const item = items.find((x) => x.number === btn.dataset.eq);
      if (!item || !item.images || !item.images.length) return;
      const list = item.images.map((im) => ({
        full: im.full, caption: im.caption, alt: im.alt || im.caption, label: '보유장비 · ' + item.name,
      }));
      openLightbox(list, Number(btn.dataset.img) || 0, btn);
    });
  }

  const filters = $('equipment-filters');
  if (filters) {
    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      const category = btn.dataset.filter;
      $$('.filter', filters).forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('.eq-card', grid).forEach((card) => {
        card.hidden = category !== '전체' && card.dataset.category !== category;
      });
    });
  }
})();
