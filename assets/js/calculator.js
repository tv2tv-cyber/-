/* 물량 · 자재비 참고 계산기
   면적 = 길이 × 폭
   체적 = 면적 × 두께(m)
   중량 = 체적 × 밀도 (다져진 아스콘 2.35 t/㎥ 기준, 범위 2.3 ~ 2.4 t/㎥) */
(() => {
  'use strict';
  const { $ } = window.Sky;
  const form = $('calc-form');
  if (!form) return;

  const DENSITY = 2.35, DENSITY_MIN = 2.3, DENSITY_MAX = 2.4, DUMP15 = 15, DUMP25 = 25;
  const el = {
    len: $('len'), wid: $('wid'),
    thickTop: $('thick-top'), mixTop: $('mix-top'), customTop: $('custom-top'), customTopWrap: $('custom-top-wrap'),
    thickBase: $('thick-base'), mixBase: $('mix-base'), customBase: $('custom-base'), customBaseWrap: $('custom-base-wrap'),
    error: $('calc-error'),
    area: $('res-area'), vol: $('res-vol'), ton: $('res-ton'), dump15: $('res-dump15'), dump25: $('res-dump25'),
    lineTop: $('res-line-top'), lineBase: $('res-line-base'), lineTotalCost: $('res-line-total-cost'), linePerM2: $('res-line-per-m2'),
  };

  const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : NaN; };
  const fmt = (n, digits = 0) => n.toLocaleString('ko-KR', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  const won = (n) => fmt(Math.round(n)) + '원';
  const manwon = (n) => { const m = n / 10000; return '약 ' + (m >= 100 ? fmt(Math.round(m)) : fmt(m, 1)) + '만원'; };

  function priceOf(mixSel, customInput) {
    if (mixSel.value === 'custom') return num(customInput.value);
    return num(mixSel.value);
  }

  function syncCustom() {
    if (el.customTopWrap) el.customTopWrap.hidden = el.mixTop.value !== 'custom';
    if (el.customBaseWrap) el.customBaseWrap.hidden = el.mixBase.value !== 'custom';
  }

  function layer(name, thickCm, pricePerTon) {
    if (thickCm <= 0) return null;
    const thickM = thickCm / 100;
    const vol = layer.area * thickM;
    const tBase = vol * DENSITY, tMin = vol * DENSITY_MIN, tMax = vol * DENSITY_MAX;
    return { name, thickCm, thickM, vol, tBase, tMin, tMax, cost: tBase * pricePerTon, pricePerTon };
  }

  function compute() {
    const len = num(el.len.value), wid = num(el.wid.value);
    const thickTop = num(el.thickTop.value) || 0;
    const thickBase = num(el.thickBase.value) || 0;
    const pTop = priceOf(el.mixTop, el.customTop);
    const pBase = priceOf(el.mixBase, el.customBase);

    let err = '';
    if (!(len > 0) || !(wid > 0)) err = '길이와 폭을 0보다 큰 숫자로 입력해 주세요.';
    else if (len > 200000 || wid > 5000) err = '길이·폭이 너무 큽니다. 단위가 m(미터)인지 확인해 주세요.';
    else if (thickTop < 0 || thickBase < 0) err = '두께는 0 이상이어야 합니다.';
    else if (thickTop === 0 && thickBase === 0) err = '표층 또는 기층 두께를 하나 이상 입력해 주세요.';
    else if (thickTop > 100 || thickBase > 100) err = '한 층 두께는 100cm 이하로 입력해 주세요.';
    else if (thickTop > 0 && !(pTop > 0)) err = '표층 배합 단가를 확인해 주세요.';
    else if (thickBase > 0 && !(pBase > 0)) err = '기층 배합 단가를 확인해 주세요.';

    el.error.textContent = err;
    if (el.error.textContent) el.error.hidden = false; else el.error.hidden = true;
    if (err) {
      [el.area, el.vol, el.ton, el.dump15, el.dump25].forEach((x) => { x.textContent = '—'; });
      el.lineTop.textContent = '—'; el.lineBase.textContent = '—';
      el.lineTotalCost.textContent = '—'; el.linePerM2.textContent = '—';
      return;
    }

    layer.area = len * wid;
    const area = layer.area;
    const top = layer('표층', thickTop, pTop);
    const base = layer('기층', thickBase, pBase);
    const layers = [top, base].filter(Boolean);
    const vol = layers.reduce((s, l) => s + l.vol, 0);
    const tBase = layers.reduce((s, l) => s + l.tBase, 0);
    const tMin = layers.reduce((s, l) => s + l.tMin, 0);
    const tMax = layers.reduce((s, l) => s + l.tMax, 0);
    const cost = layers.reduce((s, l) => s + l.cost, 0);

    const range = (a, b, unit) => (a === b ? '' : ' <small>(' + fmt(a, 0) + '~' + fmt(b, 0) + ' ' + unit + ')</small>');
    el.area.textContent = fmt(area, 1) + ' ㎡';
    el.vol.textContent = fmt(vol, 1) + ' ㎥';
    el.ton.innerHTML = fmt(tBase, 0) + ' t' + range(tMin, tMax, 't');
    const d15min = Math.ceil(tMin / DUMP15), d15max = Math.ceil(tMax / DUMP15);
    const d25min = Math.ceil(tMin / DUMP25), d25max = Math.ceil(tMax / DUMP25);
    el.dump15.innerHTML = Math.ceil(tBase / DUMP15) + ' 대' + (d15min === d15max ? '' : ' <small>(' + d15min + '~' + d15max + '대)</small>');
    el.dump25.innerHTML = Math.ceil(tBase / DUMP25) + ' 대' + (d25min === d25max ? '' : ' <small>(' + d25min + '~' + d25max + '대)</small>');

    const tonRange = (l) => (fmt(l.tMin, 0) === fmt(l.tMax, 0) ? fmt(l.tBase, 0) + 't' : fmt(l.tBase, 0) + 't (' + fmt(l.tMin, 0) + '~' + fmt(l.tMax, 0) + 't)');
    const lineText = (l) => l
      ? l.name + ' ' + fmt(l.thickCm, 1) + 'cm · ' + fmt(l.vol, 1) + '㎥ · ' + tonRange(l) + ' · 자재비 참고 ' + won(l.cost) + ' (' + manwon(l.cost) + ')'
      : '—';
    el.lineTop.textContent = lineText(top);
    el.lineBase.textContent = lineText(base);
    el.lineTotalCost.textContent = won(cost) + ' (' + manwon(cost) + ')';
    el.linePerM2.textContent = won(cost / area) + ' / ㎡';
  }

  syncCustom();
  el.mixTop.addEventListener('change', () => { syncCustom(); compute(); });
  el.mixBase.addEventListener('change', () => { syncCustom(); compute(); });
  form.addEventListener('input', compute);
  form.addEventListener('submit', (e) => { e.preventDefault(); compute(); });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.len.value = btn.dataset.len; el.wid.value = btn.dataset.wid;
      el.thickTop.value = btn.dataset.top; el.thickBase.value = btn.dataset.base || '0';
      compute();
      const out = $('calc-result');
      if (out) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  compute();
})();
