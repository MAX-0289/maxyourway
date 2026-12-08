if (location.hash === '#ifbrand') location.replace('social.html#ifbrand');

const form = document.querySelector('#brief');
const formStatus = document.querySelector('#formStatus');
const serviceSelect = form ? form.querySelector('select[name="service"]') : null;
const serviceIndexMap = { photography: 0, films: 1, social: 2, licensing: 3 };

function syncRequestedService() {
  if (!serviceSelect) return;
  try {
    const key = (new URLSearchParams(location.search).get('service') || '').trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(serviceIndexMap, key)) {
      serviceSelect.selectedIndex = serviceIndexMap[key];
    }
  } catch {}
}
syncRequestedService();
window.addEventListener('popstate', syncRequestedService);

function briefText() {
  const data = new FormData(form);
  const intro = localized('MaxYourWay 团队好，以下是项目需求：', 'Hello MaxYourWay, here is the project brief:', 'MaxYourWay 團隊好，以下是項目需求：');
  const source = window.maxYourWayInquirySource;
  const discovery = form.elements.discovery?.selectedOptions[0];
  const notes = source ? source.notes(discovery) : '';
  const brief = `${intro}\n\n${data.get('name')}\n${data.get('service')}\n\n${data.get('details')}`;
  return notes ? `${brief}\n\n${notes}` : brief;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const subject = localized('MaxYourWay 项目咨询', 'MaxYourWay project inquiry', 'MaxYourWay 項目查詢');
  window.location.href = `mailto:max020819@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(briefText())}`;
  formStatus.textContent = localized('已请求打开邮件应用；如果没有弹出，请点击「复制需求」。', 'Email app requested. If it does not open, use Copy brief.', '已要求開啟電郵應用程式。如未開啟，請按「複製需求」。');
});

document.querySelector('#copyBrief').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  try {
    await navigator.clipboard.writeText(briefText());
    formStatus.textContent = localized('需求已复制，可粘贴到微信或邮件。', 'Brief copied. Paste it into WeChat or email.', '需求已複製，可貼上到微信或電郵。');
  } catch {
    formStatus.textContent = localized('请手动复制填写的内容。', 'Please copy your brief manually.', '請手動複製已填寫的內容。');
  }
});
