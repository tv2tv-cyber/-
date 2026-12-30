(function () {
  var el = document.querySelector('[data-visit-count]');
  if (!el) return;
  var BASE = 'https://abacus.jasoncameron.dev';
  var NS = 'sky-paving-com';

  function kstDay() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2);
  }
  function toJson(r) { return r && r.ok ? r.json() : null; }
  function val(x) { return x && typeof x.value === 'number' ? x.value : null; }

  var day = kstDay();
  var dayKey = 'd' + day;
  var totalKey = 'total';
  var seen = false;
  try { seen = window.localStorage.getItem('sp-visit-' + day) === '1'; } catch (e) {}

  function show(dayCount, total) {
    if (dayCount === null) return;
    var text = '오늘 방문 ' + dayCount.toLocaleString('ko-KR') + '명';
    if (total !== null) text += ' · 전체 ' + total.toLocaleString('ko-KR') + '명';
    el.textContent = text;
    el.hidden = false;
  }

  if (!seen) {
    Promise.all([
      fetch(BASE + '/hit/' + NS + '/' + dayKey).then(toJson).catch(function () { return null; }),
      fetch(BASE + '/hit/' + NS + '/' + totalKey).then(toJson).catch(function () { return null; })
    ]).then(function (res) {
      if (val(res[0]) !== null) {
        try { window.localStorage.setItem('sp-visit-' + day, '1'); } catch (e) {}
      }
      show(val(res[0]), val(res[1]));
    });
  } else {
    Promise.all([
      fetch(BASE + '/get/' + NS + '/' + dayKey).then(toJson).catch(function () { return null; }),
      fetch(BASE + '/get/' + NS + '/' + totalKey).then(toJson).catch(function () { return null; })
    ]).then(function (res) {
      show(val(res[0]), val(res[1]));
    });
  }
})();
