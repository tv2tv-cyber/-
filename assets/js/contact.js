/* 문의 페이지 — 문자 문의 내용 만들기 */
(() => {
  'use strict';
  const { $, toast } = window.Sky;
  const form = $('inquiry');
  if (!form) return;
  const resultBox = $('inquiry-result');
  const resultText = $('result-text');
  const sendLink = $('send-sms');
  const copyBtn = $('copy-inquiry');
  const PHONE = '01039226665';

  function build() {
    const kind = $('service').value;
    const location = $('location').value.trim();
    const size = $('size').value.trim();
    const date = $('date').value;
    const details = $('details').value.trim();
    const lines = ['[아스콘포장.com 문의] ' + kind];
    if (location) lines.push('현장 위치: ' + location);
    if (size) lines.push('현장 규모: ' + size);
    if (date) lines.push('희망 작업일: ' + date.replace(/-/g, '.'));
    if (details) lines.push('내용: ' + details);
    lines.push('(현장 사진을 함께 보내드립니다.)');
    return lines.join('\n');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = build();
    resultText.value = text;
    resultBox.hidden = false;
    sendLink.href = 'sms:' + PHONE + '?body=' + encodeURIComponent(text);
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(resultText.value);
      toast('문의 내용을 복사했습니다. 문자앱에 붙여넣어 주세요.');
    } catch (_) {
      resultText.select();
      try { document.execCommand('copy'); toast('문의 내용을 복사했습니다.'); } catch (__) { toast('복사가 되지 않았습니다. 내용을 길게 눌러 복사해 주세요.'); }
    }
  });

  sendLink.addEventListener('click', () => {
    toast('문자앱에서 사진을 첨부한 뒤 전송해 주세요.');
  });
})();
