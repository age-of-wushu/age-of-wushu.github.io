(function () {
  const items = (window.NEWS || []).slice().sort((a, b) => b.date.localeCompare(a.date));

  const I18N = {
    en: {
      title: 'Official News — Age of Wushu',
      eyebrow: 'Official News',
      pageTitle: 'Official News',
      tagline: 'A snapshot of the latest announcements, events and item updates.',
      subtitle: 'Posts from the global Age of Wushu website, shown exactly as published.',
      navNews: 'Back to changelog',
      navDiscord: 'Discord',
      sourcePrefix: 'Source: ',
      sourceNews: 'Global Age of Wushu news',
      sourceSuffix: ' on ageofwushu.com.',
      footerNote: 'Refreshed daily. Headlines are shown in their original language.',
      empty: 'No news posts available.',
      readOriginal: 'Read original',
      langLabel: '中文',
      langAria: 'Switch to Chinese',
      posts: 'posts'
    },
    zh: {
      title: '官方消息 — 九陰真經',
      eyebrow: '官方消息',
      pageTitle: '官方消息',
      tagline: '全球版九陰真經官網最新公告、活動與物品更新快照。',
      subtitle: '轉載自全球版官方網站，標題與內容保持原文。',
      navNews: '返回更新紀錄',
      navDiscord: 'Discord',
      sourcePrefix: '資料來源：',
      sourceNews: '全球版官方消息',
      sourceSuffix: '，來自 ageofwushu.com。',
      footerNote: '每日更新。標題維持原文呈現。',
      empty: '目前沒有官方消息。',
      readOriginal: '閱讀原文',
      langLabel: 'EN',
      langAria: 'Switch to English',
      posts: '則消息'
    }
  };

  const $ = (id) => document.getElementById(id);
  function setLabel(id, label) {
    const node = $(id);
    node.setAttribute('aria-label', label);
    node.setAttribute('title', label);
  }
  const escapeHtml = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function readStore(key, fallback) {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch (error) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* file:// may block storage */ }
  }

  let lang = readStore('9y-lang', 'en') === 'zh' ? 'zh' : 'en';
  let theme = readStore('9y-theme', 'dark') === 'light' ? 'light' : 'dark';

  function updateThemeButton() {
    const goingToLight = theme !== 'light';
    const label = lang === 'zh'
      ? (goingToLight ? '切換至淺色模式' : '切換至深色模式')
      : (goingToLight ? 'Switch to light mode' : 'Switch to dark mode');
    setLabel('themeToggle', label);
    $('themeToggle').textContent = goingToLight ? '☀' : '☾';
  }

  function initTheme() {
    document.documentElement.dataset.theme = theme;
    $('themeToggle').addEventListener('click', () => {
      theme = theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = theme;
      writeStore('9y-theme', theme);
      updateThemeButton();
    });
  }

  function dateText(date) {
    const [year, month, day] = date.split('-');
    if (lang === 'zh') return `${year}年${parseInt(month, 10)}月${parseInt(day, 10)}日`;
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${parseInt(day, 10)} ${names[parseInt(month, 10) - 1]} ${year}`;
  }

  function applyStaticText() {
    const t = I18N[lang];
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = t.title;
    $('eyebrow').textContent = t.eyebrow;
    $('pageTitle').textContent = t.pageTitle;
    $('subtitle').textContent = t.subtitle;
    $('tagline').textContent = t.tagline;
    setLabel('navNews', t.navNews);
    setLabel('navDiscord', t.navDiscord);
    $('sourcePrefix').textContent = t.sourcePrefix;
    $('sourceNews').textContent = t.sourceNews;
    $('sourceSuffix').textContent = t.sourceSuffix;
    $('footerNote').textContent = t.footerNote;
    $('emptyState').textContent = t.empty;
    $('langLabel').textContent = t.langLabel;
    setLabel('langToggle', t.langAria);
    updateThemeButton();
  }

  function cardHtml(item) {
    const t = I18N[lang];
    return `
      <article class="news-card">
        <time class="news-date" datetime="${escapeHtml(item.date)}">${escapeHtml(dateText(item.date))}</time>
        <h3><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a></h3>
        ${item.excerpt ? `<p class="news-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
        <a class="news-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.readOriginal)} <span aria-hidden="true">→</span></a>
      </article>`;
  }

  function render() {
    const list = $('newsList');
    $('emptyState').hidden = items.length > 0;
    if (!items.length) { list.innerHTML = ''; return; }

    const years = Array.from(new Set(items.map((item) => item.date.slice(0, 4)))).sort().reverse();
    let html = '';
    years.forEach((year) => {
      const yearItems = items.filter((item) => item.date.startsWith(year));
      html += `
        <section class="news-year">
          <div class="news-year-heading">
            <h2>${escapeHtml(year)}</h2>
            <span>${yearItems.length} ${escapeHtml(I18N[lang].posts)}</span>
          </div>
          <div class="news-grid">${yearItems.map(cardHtml).join('')}</div>
        </section>`;
    });
    list.innerHTML = html;
  }

  $('langToggle').addEventListener('click', () => {
    lang = lang === 'en' ? 'zh' : 'en';
    writeStore('9y-lang', lang);
    applyStaticText();
    render();
  });

  initTheme();
  applyStaticText();
  render();
})();
