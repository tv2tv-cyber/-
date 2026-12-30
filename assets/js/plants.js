/* 아스콘 공장 찾기 — 검색 · 지역 필터 */
(() => {
  'use strict';
  const { $, $$ } = window.Sky;
  const rows = $$('#plant-tbody tr');
  if (!rows.length) return;
  const search = $('plant-search');
  const seg = $('plant-region');
  const countEl = $('plant-count');
  const empty = $('plant-empty');
  const state = { region: '전체', q: '' };

  function apply() {
    const q = state.q.trim().toLowerCase();
    let shown = 0;
    rows.forEach((tr) => {
      const okRegion = state.region === '전체' || tr.dataset.region === state.region;
      const okQ = !q || (tr.dataset.search || '').toLowerCase().includes(q);
      const on = okRegion && okQ;
      tr.hidden = !on;
      if (on) shown += 1;
    });
    countEl.textContent = '전체 ' + rows.length + '곳 중 ' + shown + '곳 표시';
    if (empty) empty.hidden = shown !== 0;
  }

  if (search) search.addEventListener('input', () => { state.q = search.value; apply(); });
  if (seg) {
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-region]');
      if (!btn) return;
      state.region = btn.dataset.region;
      $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      apply();
    });
  }
  /* 해시(#경기 / #인천)로 들어오면 그 지역만 */
  if (location.hash === '#경기' || location.hash === '#인천') {
    const target = decodeURIComponent(location.hash.slice(1));
    state.region = target;
    if (seg) $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === target)));
  }
  apply();
})();
