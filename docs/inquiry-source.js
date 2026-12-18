(() => {
  const storageKey = 'maxyourway-inquiry-source';
  const paths = new Set([
    '/ifbrand-mfi.html',
    '/ifbrand-woodwork.html',
    '/ifbrand-wood-selection.html',
    '/ifbrand-assembly.html',
    '/ifbrand-leather.html',
    '/ifbrand-canton-fair.html',
    '/ifbrand-mfi-zh-hant.html',
    '/ifbrand-woodwork-zh-hant.html',
    '/ifbrand-wood-selection-zh-hant.html',
    '/ifbrand-assembly-zh-hant.html',
    '/ifbrand-leather-zh-hant.html',
    '/ifbrand-canton-fair-zh-hant.html',
    '/ifbrand-mfi-en.html',
    '/ifbrand-woodwork-en.html',
    '/ifbrand-wood-selection-en.html',
    '/ifbrand-assembly-en.html',
    '/ifbrand-leather-en.html',
    '/ifbrand-canton-fair-en.html',

    '/ifbrand.html','/ifbrand-zh-hant.html','/ifbrand-en.html',
    '/', '/index.html', '/services.html', '/event-photography.html',
    '/china-filming.html', '/china-filming-zh.html', '/china-filming-zh-hant.html',
    '/hotel-photography-en.html', '/hotel-photography-zh-hant.html',
    '/hotel-photography.html', '/social-content.html', '/brand-films.html',
  ]);
  const sourceSites = {
    'Google': ['google.com', 'google.com.hk', 'google.co.uk', 'google.com.tw', 'google.cn'],
    'Bing': ['bing.com'],
    '百度': ['baidu.com'],
    'ChatGPT': ['chatgpt.com', 'chat.openai.com'],
    'Copilot': ['copilot.com', 'copilot.microsoft.com'],
    'Gemini': ['gemini.google.com'],
    'Perplexity': ['perplexity.ai'],
    'Kimi': ['kimi.com', 'kimi.moonshot.cn'],
    'DeepSeek': ['chat.deepseek.com'],
    '腾讯元宝': ['yuanbao.tencent.com'],
    '豆包': ['doubao.com'],
    '小紅書': ['xiaohongshu.com', 'xhslink.com', 'xhslink.cn'],
    'Behance': ['behance.net'],
    'Instagram': ['instagram.com'],
    'Facebook': ['facebook.com'],
    'TikTok': ['tiktok.com'],
    '抖音': ['douyin.com'],
    'LinkedIn': ['linkedin.com'],
  };

  function classify(host) {
    // Some AI products share a domain with general search.
    if (host === 'gemini.google.com') return 'Gemini';
    for (const [source, domains] of Object.entries(sourceSites)) {
      if (domains.some(domain => host === domain || host.endsWith('.' + domain))) return source;
    }
    return 'external';
  }

  function getVisit() {
    const candidate = {page: location.pathname, source: 'unknown'};
    try {
      const referrer = document.referrer ? new URL(document.referrer) : null;
      const navigationType = performance.getEntriesByType('navigation')[0]?.type;
      const continuation = referrer?.origin === location.origin ||
        (!referrer && ['reload', 'back_forward'].includes(navigationType));
      if (continuation) {
        const previous = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
        const knownSource = previous && (
          Object.hasOwn(sourceSites, previous.source) || ['external', 'unknown'].includes(previous.source)
        );
        if (knownSource && paths.has(previous.page)) return previous;
      } else if (referrer) {
        candidate.source = classify(referrer.hostname.toLowerCase());
      }
      sessionStorage.setItem(storageKey, JSON.stringify(candidate));
    } catch {
      // Contact links still work when the browser blocks session storage.
    }
    return candidate;
  }

  const visit = getVisit();
  function notes(discovery) {
    const channels = {
      unknown: localized('未识别', 'Unknown', '未能識別'),
      external: localized('其他网站', 'Other website', '其他網站'),
    };
    const channel = Object.hasOwn(channels, visit.source) ? channels[visit.source] : visit.source;
    const page = localized('官网入口', 'Website entry page', '官網入口');
    const source = localized('来路（浏览器）', 'Source (browser)', '來路（瀏覽器）');
    const selfReport = localized('来路（客户填写）', 'Source (self-reported)', '來路（客戶填寫）');
    const fields = [`${page}: ${visit.page}`, `${source}: ${channel}`];
    if (discovery?.value) fields.push(`${selfReport}: ${discovery.textContent.trim()}`);
    return fields.join('\n');
  }

  const links = [...document.querySelectorAll('a[href^="mailto:max020819@gmail.com"], a[href^="https://wa.me/85365364953"]')]
    .map(anchor => ({anchor, original: anchor.href}));
  function decorateLinks() {
    for (const {anchor, original} of links) {
      const target = new URL(original);
      if (target.protocol === 'mailto:') {
        const subject = localized('MaxYourWay 项目咨询', 'MaxYourWay project inquiry', 'MaxYourWay 項目查詢');
        if (!target.searchParams.has('subject')) target.searchParams.set('subject', subject);
        const body = target.searchParams.get('body') || '';
        target.searchParams.set('body', body ? `${body}\n\n${notes()}` : `\n\n${notes()}`);
      } else {
        const intro = localized('你好，我想咨询拍摄项目。', 'Hi, I’d like to ask about a project.', '你好，我想查詢拍攝項目。');
        target.searchParams.set('text', `${target.searchParams.get('text') || intro}\n\n${notes()}`);
      }
      // mailto parameters use percent encoding for spaces.
      anchor.href = target.href.replaceAll('+', '%20');
    }
  }

  window.maxYourWayInquirySource = { notes };
  window.addEventListener('maxyourway:langchange', decorateLinks);
  decorateLinks();
})();
