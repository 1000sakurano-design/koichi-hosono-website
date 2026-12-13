// Use a fixed, empty document for the Google tag. Form fields, outbound links,
// the parent URL and browser history are never copied into this document.
(() => {
  const titles = new Map([
    ['/', 'Home'], ['/profile', 'Profile'], ['/schedule', 'Schedule'],
    ['/works', 'Works'], ['/gallery', 'Gallery'], ['/lesson', 'Lesson'],
    ['/contact', 'Contact'], ['/privacy', 'Privacy'],
  ]);
  const sources = new Set(['https://www.google.com/', 'https://www.google.co.jp/',
    'https://www.bing.com/', 'https://search.yahoo.co.jp/']);
  const preferences = 'kh.analytics.v1';
  let measurementId;
  let previousPath;
  let referrer = '';

  function hasConsent() {
    try { return localStorage.getItem(preferences) === 'allow'; }
    catch { return false; }
  }
  function gtag() { window.dataLayer.push(arguments); }

  function start(id, context) {
    measurementId = id;
    window.dataLayer = [];
    window.gtag = gtag;
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('set', context);
    gtag('config', id, { ...context, send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
      cookie_domain: 'none', cookie_path: '/', cookie_expires: 60 * 60 * 24 * 90 });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }

  window.addEventListener('message', ({origin, source, data}) => {
    if (parent === window || origin !== location.origin || source !== parent || !hasConsent()) return;
    if (!data || !/^G-[A-Z0-9]+$/.test(data.id) || !titles.has(data.path)) return;
    if (location.search || location.hash || (measurementId && measurementId !== data.id)) return;
    const view = data.event === 'page_view';
    const lead = data.event === 'generate_lead' && data.path === '/contact';
    if ((!view && !lead) || (view && previousPath === data.path)) return;

    if (view) {
      const knownReferrer = sources.has(data.referrer) ||
        Array.from(titles.keys()).some(path => origin + path === data.referrer);
      referrer = previousPath ? origin + previousPath : knownReferrer ? data.referrer : '';
    }
    const context = {page_title: titles.get(data.path) + ' | Koichi Hosono',
      page_location: origin + data.path, page_referrer: referrer};
    if (!measurementId) start(data.id, context);
    gtag('set', context);
    gtag('event', data.event, {...context, send_to: measurementId});
    if (view) previousPath = data.path;
  });
})();
