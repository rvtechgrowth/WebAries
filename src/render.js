// Server-side rendering of the public site (full HTML for search engines and social previews).
const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const abs = (base, u) => (!u ? '' : /^https?:\/\//.test(u) ? u : base.replace(/\/$/, '') + (u.startsWith('/') ? u : '/' + u));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
// headings: escaped text, *word* -> italic
const rich = (s) => e(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const plain = (s) => String(s ?? '').replace(/\*/g, '');

export const waLink = (site, text) => `https://wa.me/${encodeURIComponent(site.whatsapp)}?text=${encodeURIComponent(text || site.whatsappText || '')}`;

/* ---------- icons (one stroke family) ---------- */
const I = {
  arrow: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  wa: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z"/><path d="M9.2 8.8c.2 1.9 2 3.9 4 4.4l1.1-1.1 1.9.8-.4 1.6c-3.6.3-7-3.1-6.7-6.7l1.6-.4.8 1.9z"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5l2.6.4 1.1 4-2 1.4a12 12 0 0 0 6.4 6.4l1.4-2 4 1.1.4 2.6c-.2 1.3-1.3 2.2-2.6 2.1C10.7 19 5 13.3 4.5 6.1c-.1-1.3.8-2.4 2.1-2.6z"/></svg>',
  pin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  play: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  close: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  menu: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M4 15h16"/></svg>',
  down: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  cam: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="13" height="11" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
  ad: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l7 4.5v-13L7 10z"/><path d="M18 9.5a4 4 0 0 1 0 5"/></svg>',
  web: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18M6.5 6.8h.01M9 6.8h.01"/></svg>',
  ig: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".6"/></svg>',
  fb: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h2.5V4.5H14A4 4 0 0 0 10 8.5V11H7.5v3.5H10V21h3.5v-6.5H16l.5-3.5h-3V8.8c0-.5.2-.8.5-.8z"/></svg>',
  yt: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4.3-2.5z"/></svg>',
  in: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10.5V16M8 8v.01M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.3-2.6s2.2.9 2.2 2.6V16"/></svg>',
};

/* ---------- logo: the owner's own artwork, cut from its black ground ---------- */
const logo = (light = false) => `<img class="logo-mark" src="/img/logo-mark.webp" alt="" width="160" height="102"><img class="logo-word" src="/img/logo-word${light ? '-light' : ''}.webp" alt="WebAries" width="440" height="78">`;

/* ---------- statement: words light up on scroll; small icons follow reel / ad / site ---------- */
function statement(text) {
  const marks = [[/^reels?\b/i, I.cam], [/^ads?\b/i, I.ad], [/^(web)?sites?\b/i, I.web]];
  const used = new Set();
  return String(text || '').split(/\s+/).filter(Boolean).map((w) => {
    let ic = '';
    marks.forEach(([re, svg], i) => { if (!used.has(i) && re.test(w)) { used.add(i); ic = `<span class="say-ic say-ic-${i}" aria-hidden="true">${svg}</span>`; } });
    return ic ? `<span class="wi"><span class="w">${e(w)}</span>${ic}</span>` : `<span class="w">${e(w)}</span>`;
  }).join(' ');
}

/* ---------- media ---------- */
function media(m, { cls = '', alt = '', lazy = true, autoplay = false } = {}) {
  if (!m || !m.src) return `<div class="media-empty ${cls}" aria-hidden="true"></div>`;
  if (m.type === 'image') return `<img class="${cls}" src="${e(m.src)}" alt="${e(alt)}" ${lazy ? 'loading="lazy"' : ''} decoding="async">`;
  return `<video class="${cls}" ${lazy ? 'data-src' : 'src'}="${e(m.src)}" poster="${e(m.poster)}" muted loop playsinline preload="none" ${autoplay ? 'data-autoplay' : ''} aria-label="${e(alt)}"></video>`;
}

/* ---------- head / SEO ---------- */
// The site's address for canonical, share and sitemap links: the one set in the admin,
// or, while that is still localhost, the live Vercel address the site is served from.
function siteBase(c) {
  const set = (c.seo.baseUrl || '').replace(/\/$/, '');
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return live && (!set || /localhost|127\.0\.0\.1/.test(set)) ? `https://${live}` : set;
}

function head(c) {
  const s = c.seo, site = c.site, base = siteBase(c);
  const og = abs(base, s.ogImage);
  const socials = Object.values(site.socials || {}).filter(Boolean);
  const work = c.work.filter((w) => w.published);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': s.businessType || 'ProfessionalService', name: site.name, url: base, image: og, logo: abs(base, '/img/logo.png'),
      description: s.description, telephone: site.phone, priceRange: s.priceRange || undefined,
      address: { '@type': 'PostalAddress', addressLocality: site.city, addressRegion: site.region, addressCountry: 'IN' },
      areaServed: (s.areaServed || '').split(',').map((x) => x.trim()).filter(Boolean),
      sameAs: socials.length ? socials : undefined,
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: c.services.map((sv) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: sv.title, description: sv.text } })) },
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: base },
    ...work.filter((w) => w.media?.type === 'video' && w.media.src).map((w) => ({
      '@context': 'https://schema.org', '@type': 'VideoObject', name: `${w.title} — ${w.client}`, description: w.desc,
      thumbnailUrl: abs(base, w.media.poster), contentUrl: abs(base, w.media.src), uploadDate: `${w.year || new Date().getFullYear()}-01-01`,
    })),
  ];
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(s.title)}</title>
<meta name="description" content="${e(s.description)}">
${s.keywords ? `<meta name="keywords" content="${e(s.keywords)}">` : ''}
<meta name="robots" content="${s.index === false ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-video-preview:-1'}">
<link rel="canonical" href="${e(base.replace(/\/$/, '') + '/')}">
<meta name="theme-color" content="#F5F2EC">
<meta name="geo.region" content="IN-CH"><meta name="geo.placename" content="${e(site.city)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${e(site.name)}">
<meta property="og:title" content="${e(s.title)}"><meta property="og:description" content="${e(s.description)}">
<meta property="og:url" content="${e(base)}"><meta property="og:image" content="${e(og)}"><meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(s.title)}">
<meta name="twitter:description" content="${e(s.description)}"><meta name="twitter:image" content="${e(og)}">
${s.twitter ? `<meta name="twitter:site" content="${e(s.twitter)}">` : ''}
${s.gscVerification ? `<meta name="google-site-verification" content="${e(s.gscVerification)}">` : ''}
${s.bingVerification ? `<meta name="msvalidate.01" content="${e(s.bingVerification)}">` : ''}
<link rel="icon" href="/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/mona-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/img/logo-mark.webp" as="image">
<link rel="stylesheet" href="/fonts/mona.css">
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${json(ld)}</script>
${s.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${e(s.ga4)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${json(s.ga4)});</script>` : ''}`;
}

/* ---------- page ---------- */
export function renderHome(c) {
  const { site, hero, services, process, results, testimonials, contact } = c;
  const work = c.work.filter((w) => w.published);
  const reels = work.filter((w) => w.reel && w.media?.type === 'video');
  const sites = c.sites.filter((s) => s.published);
  const wa = waLink(site);
  const tel = `tel:${site.phone.replace(/[^+\d]/g, '')}`;
  const cats = ['All', ...new Set(work.map((w) => w.category))];
  const heroVideo = hero.video?.scrub || hero.video?.src;
  const socials = [['instagram', 'ig', 'Instagram'], ['facebook', 'fb', 'Facebook'], ['youtube', 'yt', 'YouTube'], ['linkedin', 'in', 'LinkedIn']].filter(([k]) => site.socials?.[k]);
  const links = `<a href="#services">Services</a><a href="#work">Work</a><a href="#process">Process</a><a href="#reels">Reels</a><a href="#sites">Websites</a>`;

  return `<!DOCTYPE html>
<html lang="en-IN" data-hero="${heroVideo ? 'video' : 'scene'}">
<head>
${head(c)}
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="nav" data-nav>
  <div class="nav-bar">
    <a class="brand" href="#hero" aria-label="${e(site.name)} home">${logo()}</a>
    <nav class="nav-links" aria-label="Main">${links}</nav>
    <div class="nav-end">
      <a class="nav-phone" href="${tel}">${I.phone}<span>${e(site.phone)}</span></a>
      <a class="btn btn-ink" href="${e(wa)}" target="_blank" rel="noopener">${I.wa}<span>${e(hero.primaryLabel)}</span></a>
      <button class="nav-menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu">${I.menu}</button>
    </div>
  </div>
</header>
<div class="menu" id="menu" hidden>
  <nav aria-label="Menu">${links}<a href="#contact">Contact</a></nav>
  <div class="menu-end">
    <a class="btn btn-ink btn-lg" href="${e(wa)}" target="_blank" rel="noopener">${I.wa}<span>${e(hero.primaryLabel)}</span></a>
    <a class="btn btn-glass btn-lg" href="${tel}">${I.phone}<span>${e(site.phone)}</span></a>
  </div>
</div>

<main id="main">

<!-- HERO: a window into the studio opens, the scroll walks in to the logo lit on the back wall -->
<section id="hero" class="hero" aria-label="Introduction">
  <div class="hero-pin">
    <div class="hero-light" aria-hidden="true"></div>
    <div class="hero-copy wrap" data-enter>
      <h1 class="hero-title">${rich(hero.title)}</h1>
      <p class="hero-sub">${e(hero.sub)}</p>
      <div class="hero-actions">
        <a class="btn btn-ink btn-lg" href="${e(wa)}" target="_blank" rel="noopener">${I.wa}<span>${e(hero.primaryLabel)}</span></a>
        <a class="btn btn-glass btn-lg" href="#work"><span>${e(hero.secondaryLabel)}</span>${I.arrow}</a>
      </div>
    </div>
    <div class="hero-window">
      ${heroVideo ? `<video class="hero-video" poster="${e(hero.video.poster)}"${hero.video.focus ? ` data-focus="${e(hero.video.focus)}"` : ''} muted playsinline preload="auto" aria-hidden="true">${
        hero.video.scrubMobile
          // desktop first: a browser that ignores media="" takes the desktop file; phones skip to the light portrait one
          ? `<source src="${e(heroVideo)}" type="video/mp4" media="not all and (orientation: portrait) and (max-width: 900px)"><source src="${e(hero.video.scrubMobile)}" type="video/mp4">`
          : `<source src="${e(heroVideo)}" type="video/mp4">`}</video>` : `<canvas class="hero-canvas" aria-hidden="true"></canvas><div class="hero-fallback" aria-hidden="true"></div>`}
      <div class="hero-shade" aria-hidden="true"></div>
      <p class="hero-hint" aria-hidden="true">${I.down}<span>Scroll to walk in</span></p>
      ${hero.beats.map((b, i) => `<div class="beat" data-beat="${i}"><p class="beat-title">${rich(b.title)}</p>${b.text ? `<p class="beat-text">${e(b.text)}</p>` : ''}</div>`).join('')}
      ${heroVideo ? '' /* the film ends on the logo itself, lit on the studio wall */ : `<div class="hero-sign"><img src="/img/logo-lockup.webp" alt="${e(site.name)}: ${e(site.tagline)}" width="960" height="627" loading="lazy" decoding="async"></div>`}
    </div>
  </div>
</section>

${hero.statement ? `<!-- STATEMENT: one sentence, lit word by word -->
<section class="say" aria-label="What WebAries does">
  <div class="panel night say-panel">
    <p class="say-text">${statement(hero.statement)}</p>
  </div>
</section>` : ''}

<!-- SERVICES: choose a service, the stage changes -->
<section id="services" class="svc">
  <div class="wrap">
    <div class="sec-head">
      <h2 class="sec-title">Four services, <em>one team</em>.</h2>
      <p class="sec-text">Pick a service to see the kind of work it makes. Every project can mix all four.</p>
    </div>
    <div class="svc-body">
      <div class="svc-tabs" role="tablist" aria-label="Services">
        ${services.map((s, i) => `<button class="svc-tab" role="tab" id="tab-${e(s.id)}" aria-controls="panel-${e(s.id)}" aria-selected="${i === 0}" data-svc="${i}"><span class="svc-name">${e(s.name)}</span><span class="svc-title">${e(s.title)}</span></button>`).join('')}
      </div>
      <div class="svc-stage" aria-hidden="true">
        <div class="stage-halo"></div>
        <div class="stage-frame">${services[0] ? media(services[0].options?.[0]?.media, { cls: 'stage-media', autoplay: true }) : ''}</div>
        <div class="stage-floor"></div>
      </div>
      <div class="svc-panels">
        ${services.map((s, i) => `<div class="svc-panel" role="tabpanel" id="panel-${e(s.id)}" aria-labelledby="tab-${e(s.id)}" ${i ? 'hidden' : ''}>
          <h3>${e(s.title)}</h3>
          <p>${e(s.text)}</p>
          <ul>${s.items.map((it) => `<li>${e(it)}</li>`).join('')}</ul>
          ${s.options?.length > 1 ? `<div class="svc-opts" role="group" aria-label="${e(s.name)} examples">${s.options.map((o, j) => `<button type="button" class="chip" aria-pressed="${j === 0}" data-opt="${j}">${e(o.label)}</button>`).join('')}</div>` : ''}
          <a class="link-arrow" href="${e(waLink(site, `Hi WebAries, I'd like help with ${s.title.toLowerCase()}.`))}" target="_blank" rel="noopener"><span>Ask about ${e(s.name.toLowerCase())}</span>${I.arrow}</a>
        </div>`).join('')}
      </div>
    </div>
  </div>
</section>

<!-- WORK: ride the tunnel -->
<section id="work" class="tunnel" aria-label="Work">
  <div class="tunnel-pin">
    <canvas class="tunnel-canvas" aria-hidden="true"></canvas>
    <div class="tunnel-head wrap">
      <h2 class="sec-title">The work, <em>in motion</em>.</h2>
      <p class="sec-text">Scroll to ride past our reels, ads and 3D shots. Click a frame to open it.</p>
    </div>
    <div class="tunnel-tabs" role="tablist" aria-label="Filter work">
      ${cats.map((k, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-cat="${e(k)}">${e(k)}</button>`).join('')}
    </div>
    <div class="tunnel-now wrap" aria-live="polite"><span class="tn-client"></span><span class="tn-title"></span></div>
  </div>
</section>

<section id="cases" class="cases">
  <div class="wrap">
    <div class="sec-head"><h2 class="sec-title">Case files</h2><p class="sec-text">Every project in the tunnel, with the client, the format and what we made.</p></div>
    <div class="case-grid">
      ${work.map((w) => `<button type="button" class="case-card${w.media?.landscape ? ' is-wide' : ''}" data-work="${e(w.id)}">
        <span class="case-media">${media(w.media, { alt: `${w.title} by WebAries for ${w.client}` })}</span>
        <span class="case-info"><span class="case-client">${e(w.client)} · ${e(w.kind)}</span><span class="case-name">${e(w.title)}</span></span>
      </button>`).join('')}
    </div>
  </div>
</section>

<!-- PROCESS: the layers of a launch -->
<section id="process" class="process">
  <div class="process-pin">
    <div class="wrap sec-head">
      <h2 class="sec-title">How a launch is built, <em>layer by layer</em>.</h2>
    </div>
    <div class="explode">
      <div class="ex-obj">
        ${process.map((p, i) => `<div class="ex-layer" style="--i:${i}"><div class="ex-face ex-f${i % 5}">${i === 1 && reels[0] ? media(reels[0].media, { cls: 'ex-video', autoplay: true }) : `<span>${e(p.title)}</span>`}</div></div>`).join('')}
      </div>
      <ol class="ex-steps">
        ${process.map((p, i) => `<li class="ex-step" style="--i:${i}"><span class="ex-n">${i + 1}</span><span class="ex-t">${e(p.title)}</span><span class="ex-d">${e(p.text)}</span></li>`).join('')}
      </ol>
    </div>
  </div>
</section>

${results.length || testimonials.length ? `<section id="results" class="results">
  <div class="wrap">
    <div class="sec-head"><h2 class="sec-title">Results our clients saw</h2></div>
    ${results.length ? `<div class="res-row">${results.map((r) => `<div class="res"><span class="res-v">${e(r.value)}</span><span class="res-l">${e(r.label)}</span>${r.client ? `<span class="res-c">${e(r.client)}</span>` : ''}</div>`).join('')}</div>` : ''}
    ${testimonials.length ? `<div class="quotes">${testimonials.map((t) => `<figure class="quote"><blockquote>${e(t.quote)}</blockquote><figcaption>${t.photo ? `<img src="${e(t.photo)}" alt="" loading="lazy">` : ''}<span><b>${e(t.name)}</b>${e([t.role, t.company].filter(Boolean).join(', '))}</span></figcaption></figure>`).join('')}</div>` : ''}
  </div>
</section>` : ''}

<!-- REELS: stories -->
<section id="reels" class="reels">
  <div class="panel night reels-panel">
    <div class="wrap sec-head">
      <h2 class="sec-title">Reels made <em>for the scroll</em>.</h2>
      <p class="sec-text">Tap a reel to watch it full screen, the way your customers will.</p>
    </div>
    <div class="reel-track">
      ${reels.map((w, i) => `<button type="button" class="reel" data-reel="${i}" aria-label="Play ${e(w.title)}">
        ${media({ ...w.media, type: 'image', src: w.media.poster }, { cls: 'reel-poster', alt: '' })}
        <video class="reel-video" data-src="${e(w.media.src)}" muted loop playsinline preload="none" aria-hidden="true"></video>
        <span class="reel-play">${I.play}</span>
        <span class="reel-cap"><b>${e(w.title)}</b><span>${e(w.client)}</span></span>
      </button>`).join('')}
    </div>
  </div>
</section>

<!-- WEBSITES -->
${sites.length ? `<section id="sites" class="sites">
  <div class="sites-pin">
    <div class="wrap sec-head">
      <h2 class="sec-title">Websites that feel <em>like the brand</em>.</h2>
      <p class="sec-text">Business sites, landing pages, stores and 3D experiences.</p>
    </div>
    <div class="sites-track">
      ${sites.map((s) => `<figure class="site-card">
        <div class="browser"><div class="b-bar"><i></i><i></i><i></i><span>${e(s.url ? s.url.replace(/^https?:\/\//, '') : s.name.toLowerCase().replace(/[^a-z]+/g, '') + '.in')}</span></div>
          <div class="b-view">${s.image ? `<img src="${e(s.image)}" alt="${e(s.name)} website by WebAries" loading="lazy">` : `<div class="mock t-${e(s.theme || 'blue')}"><div class="mock-orb"></div><div class="mock-nav"><b>${e(s.name)}</b><span>Work · About · Contact</span></div><p class="mock-h">${e(s.head)}</p><span class="mock-btn">Book now</span><div class="mock-row"><i></i><i></i><i></i></div></div>`}</div>
        </div>
        <div class="site-meta"><b>${e(s.name)}</b><span>${e(s.type)}</span>${s.url ? `<a href="${e(s.url)}" target="_blank" rel="noopener">Visit site</a>` : ''}</div>
      </figure>`).join('')}
    </div>
  </div>
</section>` : ''}

<!-- CONTACT: warm and cool light meet -->
<section id="contact" class="contact">
  <div class="panel contact-card">
    <div class="contact-in">
      <h2 class="contact-title">${rich(contact.title)}</h2>
      <p class="contact-text">${e(contact.text)}</p>
      <div class="contact-actions">
        <a class="btn btn-ink btn-xl" href="${e(wa)}" target="_blank" rel="noopener">${I.wa}<span>${e(hero.primaryLabel)}</span></a>
        <a class="btn btn-glass btn-xl" href="${tel}">${I.phone}<span>Call ${e(site.phone)}</span></a>
      </div>
    </div>
    <ul class="contact-facts">
      <li>${I.wa}<span><small>WhatsApp</small>${e(site.phone)}</span></li>
      <li>${I.pin}<span><small>Studio</small>${e(site.city)}, ${e(site.region)}</span></li>
      <li>${I.clock}<span><small>Hours</small>${e(site.hours)}</span></li>
      ${site.email ? `<li>${I.web}<span><small>Email</small><a href="mailto:${e(site.email)}">${e(site.email)}</a></span></li>` : ''}
    </ul>
  </div>
</section>

</main>

<footer class="footer">
  <div class="panel night foot-panel">
    <div class="wrap foot-grid">
      <div class="foot-brand"><img class="foot-logo" src="/img/logo-lockup-light.webp" alt="${e(site.name)}: ${e(site.tagline)}" width="720" height="470" loading="lazy"><p>A creative digital growth agency in ${e(site.city)}. Video, ads and websites from one team.</p></div>
      <nav class="foot-col" aria-label="Services"><b>Services</b>${services.map((s) => `<a href="#services">${e(s.title)}</a>`).join('')}</nav>
      <div class="foot-col"><b>Contact</b><a href="${e(wa)}" target="_blank" rel="noopener">WhatsApp</a><a href="${tel}">${e(site.phone)}</a>${site.email ? `<a href="mailto:${e(site.email)}">${e(site.email)}</a>` : ''}<span>${e(site.city)}</span></div>
      ${socials.length ? `<div class="foot-col"><b>Follow</b><div class="socials">${socials.map(([k, ic, label]) => `<a href="${e(site.socials[k])}" target="_blank" rel="noopener" aria-label="${label}">${I[ic]}</a>`).join('')}</div></div>` : ''}
    </div>
    <div class="wrap foot-legal"><span>© ${new Date().getFullYear()} ${e(site.name)}</span><span>${e(site.city)}, India</span></div>
  </div>
</footer>

<div class="modal case-modal" role="dialog" aria-modal="true" aria-labelledby="cm-title" hidden>
  <button class="modal-close" type="button" aria-label="Close">${I.close}</button>
  <div class="cm-media"></div>
  <div class="cm-body"><p class="cm-k"></p><h3 id="cm-title" class="cm-title"></h3><p class="cm-desc"></p><div class="cm-stats"></div>
    <a class="btn btn-light" href="${e(wa)}" target="_blank" rel="noopener">${I.wa}<span>Get one like this</span></a></div>
</div>
<div class="modal story" role="dialog" aria-modal="true" aria-label="Reel player" hidden>
  <div class="st-bg"></div>
  <button class="st-side st-prev" type="button" aria-label="Previous reel"></button>
  <div class="st-main">
    <div class="st-bars"></div>
    <div class="st-top"><span class="st-logo"><img src="/img/logo-mark.webp" alt="" width="160" height="102"></span><span><b>${e(site.name)}</b><small class="st-client"></small></span></div>
    <video class="st-video" playsinline muted></video>
    <div class="st-cap"><b></b><span></span></div>
    <button class="st-tap st-l" type="button" aria-label="Previous"></button><button class="st-tap st-r" type="button" aria-label="Next"></button>
  </div>
  <button class="st-side st-next" type="button" aria-label="Next reel"></button>
  <button class="modal-close" type="button" aria-label="Close">${I.close}</button>
</div>

<script>window.__WA__=${json({ work, reels: reels.map((w) => w.id), services: services.map((s) => ({ id: s.id, options: s.options })), site: { whatsapp: site.whatsapp } })};</script>
<script type="module" src="/js/site.js"></script>
</body>
</html>`;
}

export function renderSitemap(c) {
  const base = siteBase(c);
  const today = new Date().toISOString().slice(0, 10);
  const vids = c.work.filter((w) => w.published && w.media?.type === 'video' && w.media.src).map((w) => `
    <video:video><video:thumbnail_loc>${e(abs(base, w.media.poster))}</video:thumbnail_loc><video:title>${e(w.title)}</video:title><video:description>${e(w.desc)}</video:description><video:content_loc>${e(abs(base, w.media.src))}</video:content_loc></video:video>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url><loc>${e(base)}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${vids}
  </url>
</urlset>`;
}

export function renderRobots(c) {
  const base = siteBase(c);
  return c.seo.index === false ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
}

export { plain as plainText };
