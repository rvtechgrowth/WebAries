/* =====================================================================
   WebAries Studio — admin panel
   Every editor is built from the SCHEMA below, so each section behaves the same way.
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- tiny DOM helper ---------- */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
const ICONS = {
  dash: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 4v3h6V4z',
  hero: 'M3 5h18v14H3zM10 9.5v5l4.5-2.5z',
  svc: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  work: 'M4 6h16v12H4zM4 10h16M9 6v4',
  web: 'M3 5h18v14H3zM3 9h18M7 7h.01M10 7h.01',
  results: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  quote: 'M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6',
  process: 'M4 6h10M4 12h16M4 18h7M17 4l3 2-3 2',
  contact: 'M6.6 3.5l2.6.4 1.1 4-2 1.4a12 12 0 0 0 6.4 6.4l1.4-2 4 1.1.4 2.6c-.2 1.3-1.3 2.2-2.6 2.1C10.7 19 5 13.3 4.5 6.1c-.1-1.3.8-2.4 2.1-2.6z',
  seo: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM20 20l-4.8-4.8',
  media: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15 9h.01',
  settings: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  copy: 'M8 8h12v12H8zM4 16V4h12', plus: 'M12 5v14M5 12h14', upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  lib: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5L20 7', alert: 'M12 8v5M12 16.5v.01',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
};
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${ICONS[n]}"/>`; return s; };
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item-' + Date.now().toString(36);
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

/* ---------- API ---------- */
async function api(path, opts = {}) {
  const headers = { 'x-requested-with': 'webaries-admin', ...(opts.headers || {}) };
  let body = opts.body;
  if (body && !(body instanceof FormData) && typeof body !== 'string') { body = JSON.stringify(body); headers['content-type'] = 'application/json'; }
  const r = await fetch('/api/admin' + path, { method: opts.method || 'GET', headers, body, credentials: 'same-origin' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && path !== '/login') { showLogin(); } throw new Error(d.error || `Request failed (${r.status})`); }
  return d;
}

/* ---------- state ---------- */
let content = null, saved = '', current = 'dashboard', me = {}, media = [];
const isDirty = () => content && JSON.stringify(content) !== saved;
function markDirty() {
  const d = isDirty();
  $('#save').disabled = !d; $('#discard').disabled = !d;
  const st = $('#save-state'); st.classList.toggle('dirty', d); st.textContent = d ? 'Unsaved changes' : 'All changes saved';
  updateCounts();
}
function toast(msg, bad = false) {
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('bad', bad); t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200);
}

/* =====================================================================
   SCHEMA
   ===================================================================== */
const mediaThumb = (m) => (m && (m.poster || (m.type === 'image' && m.src))) || '';
const SCHEMA = {
  hero: {
    group: 'Website', title: 'Hero', icon: 'hero', sub: 'The first screen people see, and the scroll story under it.',
    panels: [
      { title: 'Headline and buttons', base: 'hero', fields: [
        { k: 'title', label: 'Headline (the page H1)', type: 'textarea', rows: 2, max: 74, wide: true, hint: 'Say what you do and where, for example "Video, ads and websites for brands in *Chandigarh*." Google reads this first. Put *stars* around a word or two to set them in italics.' },
        { k: 'sub', label: 'Supporting line', type: 'textarea', rows: 3, max: 220, wide: true },
        { k: 'primaryLabel', label: 'WhatsApp button text', type: 'text' },
        { k: 'secondaryLabel', label: 'Second button text', type: 'text' },
      ] },
      { title: 'Big statement', base: 'hero', desc: 'The sentence that lights up word by word on the dark panel after the video. Small icons appear by themselves after the words reel, ad and site.', fields: [
        { k: 'statement', label: 'Statement', type: 'textarea', rows: 3, max: 140, wide: true },
      ] },
      { title: 'Scroll video', base: 'hero', desc: 'Upload a cinematic walk-in video (Google Flow, a drone shot or a studio walkthrough). As visitors scroll, the video plays forward and backward with their scroll. 8 to 15 seconds, landscape, no audio needed. Leave empty to show the animated 3D studio.', fields: [
        { k: 'video', label: 'Hero video', type: 'media', accept: 'video/*', kind: 'hero', wide: true },
      ] },
      { title: 'Scroll story lines', base: 'hero', desc: 'The big lines that appear one after another while visitors scroll through the hero.', fields: [
        { k: 'beats', type: 'list', wide: true, add: 'Add a line', titleOf: (b) => b.title, subOf: (b) => b.text, make: () => ({ title: 'New line.', text: '' }),
          fields: [{ k: 'title', label: 'Big line', type: 'text' }, { k: 'text', label: 'Small text', type: 'textarea', rows: 2 }] },
      ] },
    ],
  },
  services: {
    group: 'Website', title: 'Services', icon: 'svc', sub: 'The service stage: each service shows its own examples.', count: () => content.services.length,
    panels: [{ title: 'Services', base: null, fields: [
      { k: 'services', type: 'list', wide: true, add: 'Add a service', titleOf: (s) => s.title, subOf: (s) => (s.items || []).join(' · '), thumbOf: (s) => mediaThumb(s.options?.[0]?.media),
        make: () => ({ id: 'service-' + Date.now().toString(36), name: 'New', title: 'New service', text: '', items: [], options: [] }),
        fields: [
          { k: 'name', label: 'Short name (tab)', type: 'text' },
          { k: 'title', label: 'Full name', type: 'text' },
          { k: 'text', label: 'Description', type: 'textarea', rows: 3, wide: true },
          { k: 'items', label: 'What is included (one per line)', type: 'lines', wide: true },
          { k: 'options', label: 'Examples on the stage', type: 'list', wide: true, add: 'Add an example', titleOf: (o) => o.label, thumbOf: (o) => mediaThumb(o.media), make: () => ({ label: 'Example', media: null }),
            fields: [{ k: 'label', label: 'Button label', type: 'text' }, { k: 'media', label: 'Video or image', type: 'media', accept: 'video/*,image/*', wide: true }] },
        ] },
    ] }],
  },
  work: {
    group: 'Website', title: 'Work', icon: 'work', sub: 'Projects in the 3D tunnel and the case files. Turn on "Show in reels" to add one to the reels row.', count: () => content.work.length,
    panels: [{ title: 'Projects', base: null, desc: 'Drag order with the arrows: the first project is the first frame in the tunnel.', fields: [
      { k: 'work', type: 'list', wide: true, add: 'Add a project', titleOf: (w) => w.title, subOf: (w) => [w.client, w.kind, w.category].filter(Boolean).join(' · '), thumbOf: (w) => mediaThumb(w.media),
        badges: (w) => [!w.published && ['Hidden', 'warn'], w.reel && ['Reel', 'orange']].filter(Boolean),
        make: () => ({ id: 'project-' + Date.now().toString(36), title: 'New project', client: '', kind: '', category: 'Video', year: new Date().getFullYear(), media: null, desc: '', stats: [], reel: false, published: true }),
        fields: [
          { k: 'title', label: 'Project title', type: 'text' },
          { k: 'client', label: 'Client', type: 'text' },
          { k: 'kind', label: 'Format (e.g. 3D brand reel)', type: 'text' },
          { k: 'category', label: 'Tunnel tab', type: 'select', options: ['Video', 'Marketing', 'Web', 'Design'] },
          { k: 'year', label: 'Year', type: 'number' },
          { k: 'published', label: 'Show on the website', type: 'toggle' },
          { k: 'media', label: 'Video or image', type: 'media', accept: 'video/*,image/*', wide: true },
          { k: 'desc', label: 'Description (also used for Google video results)', type: 'textarea', rows: 3, wide: true },
          { k: 'reel', label: 'Show in reels row (vertical videos)', type: 'toggle' },
          { k: 'stats', label: 'Real numbers for this project (optional)', type: 'list', wide: true, add: 'Add a number', titleOf: (s) => `${s.value} ${s.label}`, make: () => ({ value: '', label: '' }),
            fields: [{ k: 'value', label: 'Number', type: 'text' }, { k: 'label', label: 'What it measures', type: 'text' }] },
        ] },
    ] }],
  },
  sites: {
    group: 'Website', title: 'Websites', icon: 'web', sub: 'Websites you built, shown in browser frames. Add a screenshot and a link for each real site.', count: () => content.sites.length,
    panels: [{ title: 'Websites', base: null, desc: 'Without a screenshot a site shows a styled concept frame. Replace these with your real client sites.', fields: [
      { k: 'sites', type: 'list', wide: true, add: 'Add a website', titleOf: (s) => s.name, subOf: (s) => [s.type, s.url].filter(Boolean).join(' · '), thumbOf: (s) => s.image,
        badges: (s) => [!s.published && ['Hidden', 'warn'], !s.image && ['Concept', 'warn']].filter(Boolean),
        make: () => ({ name: 'New website', type: 'Business site', url: '', image: '', theme: 'blue', head: '', published: true }),
        fields: [
          { k: 'name', label: 'Client / site name', type: 'text' },
          { k: 'type', label: 'Type', type: 'text' },
          { k: 'url', label: 'Live link', type: 'url', placeholder: 'https://' },
          { k: 'published', label: 'Show on the website', type: 'toggle' },
          { k: 'image', label: 'Screenshot (16:9, top of the homepage)', type: 'image', wide: true },
          { k: 'theme', label: 'Concept frame colour (when no screenshot)', type: 'select', options: ['blue', 'gold', 'lime', 'cream'] },
          { k: 'head', label: 'Concept frame headline', type: 'text' },
        ] },
    ] }],
  },
  results: {
    group: 'Proof', title: 'Results', icon: 'results', sub: 'Real numbers from client work. The section appears on the site once you add one.', count: () => content.results.length,
    panels: [{ title: 'Results', base: null, desc: 'Only add numbers you can show a client: views, leads, sales, followers, ad return.', fields: [
      { k: 'results', type: 'list', wide: true, add: 'Add a result', titleOf: (r) => `${r.value} ${r.label}`, subOf: (r) => r.client, make: () => ({ value: '', label: '', client: '' }),
        fields: [{ k: 'value', label: 'Number (e.g. 2.4M)', type: 'text' }, { k: 'label', label: 'What it is (e.g. reel views)', type: 'text' }, { k: 'client', label: 'Client', type: 'text' }] },
    ] }],
  },
  testimonials: {
    group: 'Proof', title: 'Testimonials', icon: 'quote', sub: 'What clients say, in their words. The section appears once you add one.', count: () => content.testimonials.length,
    panels: [{ title: 'Testimonials', base: null, fields: [
      { k: 'testimonials', type: 'list', wide: true, add: 'Add a testimonial', titleOf: (t) => t.name, subOf: (t) => t.quote, thumbOf: (t) => t.photo, make: () => ({ quote: '', name: '', role: '', company: '', photo: '' }),
        fields: [
          { k: 'quote', label: 'Quote', type: 'textarea', rows: 3, wide: true },
          { k: 'name', label: 'Name', type: 'text' }, { k: 'role', label: 'Role', type: 'text' },
          { k: 'company', label: 'Company', type: 'text' }, { k: 'photo', label: 'Photo (optional)', type: 'image' },
        ] },
    ] }],
  },
  process: {
    group: 'Website', title: 'Process', icon: 'process', sub: 'The exploded layers: how a launch is built.', count: () => content.process.length,
    panels: [{ title: 'Steps', base: null, desc: 'Five steps look best. The second layer plays your first reel.', fields: [
      { k: 'process', type: 'list', wide: true, add: 'Add a step', titleOf: (p) => p.title, subOf: (p) => p.text, make: () => ({ title: 'New step', text: '' }),
        fields: [{ k: 'title', label: 'Step', type: 'text' }, { k: 'text', label: 'Short text', type: 'text' }] },
    ] }],
  },
  contact: {
    group: 'Business', title: 'Contact & business', icon: 'contact', sub: 'Phone, WhatsApp, email, address and social links used across the site and in Google data.',
    panels: [
      { title: 'Business details', base: 'site', fields: [
        { k: 'name', label: 'Business name', type: 'text' },
        { k: 'tagline', label: 'Tagline', type: 'text' },
        { k: 'phone', label: 'Phone (as shown)', type: 'tel' },
        { k: 'whatsapp', label: 'WhatsApp number (digits with country code)', type: 'text', hint: 'Example: 917986049301' },
        { k: 'whatsappText', label: 'Pre-filled WhatsApp message', type: 'text', wide: true },
        { k: 'email', label: 'Email', type: 'email', placeholder: 'hello@yourdomain.com' },
        { k: 'hours', label: 'Working hours', type: 'text' },
        { k: 'city', label: 'City', type: 'text' },
        { k: 'region', label: 'Region', type: 'text' },
      ] },
      { title: 'Social links', base: 'site.socials', desc: 'Leave empty to hide. These also tell Google which profiles are yours.', fields: [
        { k: 'instagram', label: 'Instagram', type: 'url', placeholder: 'https://instagram.com/…' },
        { k: 'facebook', label: 'Facebook', type: 'url', placeholder: 'https://facebook.com/…' },
        { k: 'youtube', label: 'YouTube', type: 'url', placeholder: 'https://youtube.com/@…' },
        { k: 'linkedin', label: 'LinkedIn', type: 'url', placeholder: 'https://linkedin.com/company/…' },
      ] },
      { title: 'Closing section', base: 'contact', fields: [
        { k: 'title', label: 'Heading', type: 'text', wide: true },
        { k: 'text', label: 'Text', type: 'textarea', rows: 2, wide: true },
      ] },
    ],
  },
  seo: {
    group: 'Business', title: 'SEO', icon: 'seo', sub: 'How the site appears on Google and when shared on WhatsApp, Instagram and Facebook.', render: renderSEO,
  },
};
const PAGES = [
  { id: 'dashboard', title: 'Dashboard', icon: 'dash', group: null, sub: 'Overview of your website.' },
  ...Object.entries(SCHEMA).map(([id, s]) => ({ id, ...s })),
  { id: 'media', title: 'Media library', icon: 'media', group: 'Files', sub: 'Every image and video uploaded to the site.' },
  { id: 'settings', title: 'Settings', icon: 'settings', group: 'Files', sub: 'Password and content backups.' },
];

/* ---------- path helpers ---------- */
const getPath = (p) => (p ? p.split('.').reduce((o, k) => o[k], content) : content);

/* =====================================================================
   FIELD RENDERERS
   ===================================================================== */
function field(def, obj, onChange) {
  const changed = () => { markDirty(); onChange?.(); };
  const label = (extra) => h('span', {}, def.label || '', extra || null);
  const wrap = (input, extra) => h('label', { class: 'fld' + (def.wide ? ' wide' : '') }, label(extra), input, def.hint ? h('small', { class: 'hint' }, def.hint) : null);
  const v = obj[def.k];
  switch (def.type) {
    case 'text': case 'url': case 'email': case 'tel': case 'number': {
      const counter = def.max ? h('small') : null;
      const upd = () => { if (counter) { const n = String(obj[def.k] || '').length; counter.textContent = `${n}/${def.max}`; counter.className = n > def.max ? 'warn' : ''; } };
      const inp = h('input', { type: def.type, value: v ?? '', placeholder: def.placeholder || '', oninput: (e) => { obj[def.k] = def.type === 'number' ? Number(e.target.value) : e.target.value; upd(); changed(); } });
      upd(); return wrap(inp, counter);
    }
    case 'textarea': {
      const counter = def.max ? h('small') : null;
      const upd = () => { if (counter) { const n = String(obj[def.k] || '').length; counter.textContent = `${n}/${def.max}`; counter.className = n > def.max ? 'warn' : ''; } };
      const ta = h('textarea', { rows: def.rows || 3, placeholder: def.placeholder || '', oninput: (e) => { obj[def.k] = e.target.value; upd(); changed(); } });
      ta.value = v ?? ''; upd(); return wrap(ta, counter);
    }
    case 'lines': {
      const ta = h('textarea', { rows: 4, oninput: (e) => { obj[def.k] = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean); changed(); } });
      ta.value = (v || []).join('\n'); return wrap(ta);
    }
    case 'select': {
      const sel = h('select', { onchange: (e) => { obj[def.k] = e.target.value; changed(); } }, def.options.map((o) => h('option', { value: o, selected: o === v }, o)));
      return wrap(sel);
    }
    case 'toggle': {
      return h('label', { class: 'toggle' + (def.wide ? ' wide' : '') },
        h('input', { type: 'checkbox', checked: !!v, onchange: (e) => { obj[def.k] = e.target.checked; changed(); } }), h('i'), h('span', {}, def.label));
    }
    case 'media': case 'image': return mediaField(def, obj, changed);
    case 'list': return listField(def, obj[def.k] ||= [], changed);
  }
  return h('div');
}

/* ---------- media field: drag-drop, upload with progress, library ---------- */
function mediaField(def, obj, changed) {
  const isStr = def.type === 'image';
  const accept = def.accept || 'image/*';
  const box = h('div', { class: 'media' });
  const outer = h('div', { class: 'fld' + (def.wide ? ' wide' : '') }, h('span', {}, def.label || ''), box);
  const val = () => (isStr ? (obj[def.k] ? { type: 'image', src: obj[def.k] } : null) : obj[def.k]);
  const set = (m) => { obj[def.k] = isStr ? (m ? m.src : '') : m; changed(); draw(); };

  function draw(progress) {
    const m = val();
    const prev = h('div', { class: 'media-prev' });
    if (m?.src) {
      if (m.type === 'video') { const vEl = h('video', { src: m.src, poster: m.poster || '', muted: true, loop: true, playsInline: true }); vEl.muted = true; prev.append(vEl); prev.onmouseenter = () => vEl.play().catch(() => {}); prev.onmouseleave = () => vEl.pause(); }
      else prev.append(h('img', { src: m.src, alt: '' }));
      prev.append(h('span', { class: 'badge' }, m.type === 'video' ? (m.landscape ? 'Video 16:9' : 'Video') : 'Image'));
    } else prev.append(icon(accept.startsWith('video') ? 'hero' : 'media'));
    const file = h('input', { type: 'file', accept, onchange: (e) => e.target.files[0] && upload(e.target.files[0]) });
    const info = h('div', { class: 'media-info' },
      h('div', { class: 'media-name' }, m?.src ? h('b', {}, m.src.split('/').pop()) : 'No file yet. Drop a file here or upload one.'),
      m?.scrub ? h('span', { class: 'badge ok' }, m.scrubMobile ? 'Scroll-ready desktop + phone versions made' : 'Scroll-ready version made') : null,
      progress != null ? h('div', { class: 'progress' }, h('b', { style: `width:${progress}%` })) : null,
      progress != null ? h('small', { class: 'hint' }, progress < 100 ? `Uploading ${progress}%` : 'Processing the video for the web. Large videos take a minute.') : null,
      h('div', { class: 'media-acts' },
        h('label', { class: 'btn btn-soft btn-sm' }, icon('upload'), 'Upload', file),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => pick(accept, (mm) => set(mm), def.kind) }, icon('lib'), 'Library'),
        m?.src ? h('button', { type: 'button', class: 'btn btn-danger btn-sm', onclick: () => set(null) }, 'Remove') : null));
    box.replaceChildren(prev, info);
  }
  function upload(f) {
    const kind = def.kind || (f.type.startsWith('video') ? 'video' : 'image');
    const fd = new FormData(); fd.append('file', f);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/admin/upload?kind=${kind}`); xhr.setRequestHeader('x-requested-with', 'webaries-admin');
    xhr.upload.onprogress = (e) => e.lengthComputable && draw(Math.round((e.loaded / e.total) * 100));
    xhr.onload = async () => {
      let d = {}; try { d = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status !== 200) { draw(); return toast(d.error || 'Upload failed.', true); }
      if (d.type === 'video') d.landscape = await isLandscape(d.src);
      set(d); toast('Uploaded. Press Save changes to publish it.'); media = [];
    };
    xhr.onerror = () => { draw(); toast('Upload failed. Is the server still running?', true); };
    xhr.send(fd); draw(0);
  }
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('drag'); });
  box.addEventListener('dragleave', () => box.classList.remove('drag'));
  box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('drag'); const f = e.dataTransfer.files[0]; if (f) upload(f); });
  draw(); return outer;
}
const isLandscape = (src) => new Promise((res) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.videoWidth > v.videoHeight); v.onerror = () => res(false); v.src = src; });

/* ---------- list field ---------- */
const openItems = new WeakSet();
function listField(def, arr, changed) {
  const box = h('div', { class: 'list' + (def.wide ? ' wide' : '') });
  const outer = def.label ? h('div', { class: 'sub wide' }, h('b', {}, def.label), box) : box;
  function draw() {
    box.replaceChildren();
    if (!arr.length) box.append(h('div', { class: 'empty' }, 'Nothing here yet.'));
    arr.forEach((it, i) => box.append(item(it, i)));
    box.append(h('div', { class: 'add-row' }, h('button', { type: 'button', class: 'btn btn-soft btn-sm', onclick: () => { const n = def.make(); arr.push(n); openItems.add(n); changed(); draw(); } }, icon('plus'), def.add || 'Add')));
  }
  function item(it, i) {
    const el = h('div', { class: 'item' + (openItems.has(it) ? ' open' : '') });
    const head = h('div', { class: 'item-head' });
    const drawHead = () => {
      const th = def.thumbOf?.(it);
      head.replaceChildren(...[
        def.thumbOf ? h('span', { class: 'item-thumb' }, th ? h('img', { src: th, alt: '' }) : null) : null,
        h('button', { type: 'button', class: 'item-title', 'aria-expanded': String(openItems.has(it)), onclick: toggle },
          h('b', {}, def.titleOf?.(it)?.trim() || 'Untitled'), def.subOf ? h('small', {}, def.subOf(it) || '') : null),
        h('div', { class: 'item-tools' },
          ...(def.badges?.(it) || []).map(([t, c]) => h('span', { class: 'badge ' + c }, t)),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: () => move(i, -1) }, icon('up')),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move down', disabled: i === arr.length - 1, onclick: () => move(i, 1) }, icon('down')),
          h('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Delete', onclick: () => { if (confirm(`Delete "${def.titleOf?.(it) || 'this item'}"? You can undo with Discard until you save.`)) { arr.splice(i, 1); changed(); draw(); } } }, icon('trash')),
          h('button', { type: 'button', class: 'icon-btn chev', 'aria-label': 'Open', onclick: toggle }, icon('down')))].filter(Boolean));
    };
    function toggle() { openItems.has(it) ? openItems.delete(it) : openItems.add(it); draw(); }
    drawHead(); el.append(head);
    if (openItems.has(it)) el.append(h('div', { class: 'item-body grid2' }, def.fields.map((f) => field(f, it, drawHead))));
    return el;
  }
  function move(i, d) { const [x] = arr.splice(i, 1); arr.splice(i + d, 0, x); changed(); draw(); }
  draw(); return outer;
}

/* ---------- library picker ---------- */
async function loadMedia(force) { if (force || !media.length) media = await api('/media'); return media; }
function pairPoster(list, f) {
  const base = f.name.replace(/(-web|-scrub)?\.(mp4|webm|mov)$/i, '');
  const find = (n) => list.find((x) => x.name === n)?.url || '';
  return { poster: find(base + '.jpg'), scrub: find(base + '-scrub.mp4'), scrubMobile: find(base + '-scrub-m.mp4') };
}
async function pick(accept, done, kind) {
  const list = await loadMedia(true);
  const wantV = accept.includes('video'), wantI = accept.includes('image');
  const items = list.filter((f) => !/-scrub(-m)?\.mp4$/.test(f.name) && ((f.type === 'video' && wantV) || (f.type === 'image' && wantI)));
  const pk = $('#picker'), grid = $('.picker-grid', pk);
  grid.replaceChildren(...(items.length ? items.map((f) => {
    const pp = f.type === 'video' ? pairPoster(list, f) : {};
    return h('button', { type: 'button', class: 'lib-item', onclick: async () => {
      let m = { type: f.type, src: f.url, poster: pp.poster || '' };
      if (f.type === 'video') { m.landscape = await isLandscape(f.url); if (kind === 'hero' && pp.scrub) { m.scrub = pp.scrub; if (pp.scrubMobile) m.scrubMobile = pp.scrubMobile; } }
      close(); done(m);
    } }, h('span', { class: 'lp' }, f.type === 'video' ? (pp.poster ? h('img', { src: pp.poster, alt: '' }) : h('video', { src: f.url, muted: true, preload: 'metadata' })) : h('img', { src: f.url, alt: '', loading: 'lazy' })),
    h('span', { class: 'li' }, h('b', {}, f.name), h('small', {}, `${f.type} · ${fmtSize(f.size)}`)));
  }) : [h('div', { class: 'empty' }, 'No files yet. Upload one first.')]));
  const close = () => { pk.hidden = true; document.removeEventListener('keydown', esc); };
  const esc = (e) => e.key === 'Escape' && close();
  $('[data-close]', pk).onclick = close; pk.onclick = (e) => e.target === pk && close();
  document.addEventListener('keydown', esc);
  pk.hidden = false; $('[data-close]', pk).focus();
}

/* =====================================================================
   PAGES
   ===================================================================== */
function panel(title, desc, ...kids) {
  return h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('div', {}, h('h2', {}, title), desc ? h('p', {}, desc) : null)), ...kids);
}
function renderSchema(s) {
  return s.panels.map((p) => panel(p.title, p.desc, h('div', { class: 'grid2' }, p.fields.map((f) => field(f, getPath(p.base))))));
}

function seoChecks() {
  const s = content.seo, site = content.site;
  return [
    [s.title.length >= 30 && s.title.length <= 65, 'Page title is 30 to 65 characters', 'seo'],
    [s.description.length >= 120 && s.description.length <= 165, 'Description is 120 to 165 characters', 'seo'],
    [/chandigarh/i.test(content.hero.title + s.title), 'City named in the headline or title', 'hero'],
    [!!s.baseUrl && !/localhost|127\.0\.0\.1/.test(s.baseUrl), 'Real domain set (for canonical link and sitemap)', 'seo'],
    [!!s.gscVerification, 'Google Search Console verified', 'seo'],
    [!!site.email, 'Business email added', 'contact'],
    [Object.values(site.socials || {}).some(Boolean), 'At least one social profile linked', 'contact'],
    [content.results.length > 0, 'Real results added', 'results'],
    [content.testimonials.length > 0, 'At least one testimonial added', 'testimonials'],
    [!!(content.hero.video?.src), 'Hero scroll video uploaded', 'hero'],
    [content.work.every((w) => (w.desc || '').length > 30), 'Every project has a description', 'work'],
  ];
}
const checkRow = ([ok, text, go], sub) => h(go ? 'button' : 'div', { type: go ? 'button' : null, class: 'check ' + (ok ? 'ok' : 'todo'), onclick: go ? () => (location.hash = go) : null },
  h('i', {}, icon(ok ? 'check' : 'alert')), h('span', {}, text, sub ? h('small', {}, sub) : null), go && !ok ? icon('ext') : null);

function renderDashboard() {
  const c = content, checks = seoChecks(), done = checks.filter((x) => x[0]).length;
  const stat = (n, label, go) => h('button', { type: 'button', class: 'stat', onclick: () => (location.hash = go) }, h('b', {}, String(n)), h('span', {}, label));
  return [
    me.readOnly ? panel('This is the live site: saving is off here', me.note) : null,
    h('div', { class: 'hello' }, h('div', {}, h('h2', {}, 'Your website, in one place.'), h('p', {}, 'Change the hero video, add projects and reels, update contact details and tune SEO. Press Save changes and the live site updates at once.')),
      h('div', { class: 'links' }, h('a', { class: 'btn btn-primary', href: '/', target: '_blank', rel: 'noopener' }, icon('ext'), 'Open website'), h('a', { class: 'btn btn-ghost', href: '#work' }, icon('plus'), 'Add a project'))),
    h('div', { class: 'stats' },
      stat(c.work.filter((w) => w.published).length, 'Projects live', 'work'), stat(c.work.filter((w) => w.reel && w.published).length, 'Reels', 'work'),
      stat(c.services.length, 'Services', 'services'), stat(c.sites.filter((s) => s.published).length, 'Websites shown', 'sites'),
      stat(c.results.length, 'Results', 'results'), stat(c.testimonials.length, 'Testimonials', 'testimonials')),
    panel(`Launch checklist · ${done}/${checks.length}`, 'Each open item makes the site stronger on Google or more convincing to clients. Click one to fix it.', h('div', { class: 'checks' }, checks.map((x) => checkRow(x)))),
    me.ffmpeg || me.readOnly ? null : panel('Video processing is off', 'ffmpeg was not found on this computer, so videos are stored exactly as uploaded. Install ffmpeg to get web-optimised videos, posters and the scroll-ready hero video.'),
  ];
}

function renderSEO() {
  const s = content.seo;
  const serp = h('div', { class: 'serp' }), share = h('div', { class: 'share' });
  const draw = () => {
    const host = (s.baseUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, '') || 'yourdomain.com';
    serp.replaceChildren(h('div', { class: 's-site' }, h('img', { src: '/img/favicon.png', alt: '' }), h('span', {}, content.site.name, h('small', {}, 'https://' + host))),
      h('div', { class: 's-title' }, s.title.length > 62 ? s.title.slice(0, 60) + '…' : s.title), h('div', { class: 's-desc' }, s.description.length > 160 ? s.description.slice(0, 158) + '…' : s.description));
    share.replaceChildren(h('div', { class: 'sh-img', style: `background-image:url("${s.ogImage}")` }), h('div', { class: 'sh-body' }, h('small', {}, host), h('b', {}, s.title), h('p', {}, s.description)));
  };
  draw();
  const F = (def) => field(def, s, draw);
  return [
    panel('Google result', 'This is roughly how your homepage appears in Google search.', serp, h('div', { class: 'grid2' },
      F({ k: 'title', label: 'Page title', type: 'text', max: 65, wide: true, hint: 'Brand, what you do, and the city. Around 50 to 60 characters.' }),
      F({ k: 'description', label: 'Meta description', type: 'textarea', rows: 3, max: 165, wide: true, hint: 'One or two sentences that make people click. 140 to 160 characters.' }),
      F({ k: 'keywords', label: 'Keywords (comma separated)', type: 'textarea', rows: 2, wide: true, hint: 'Google mostly ignores this tag, but other search engines still read it. Put your real keywords into the headline, services and project descriptions too.' }))),
    panel('Social share preview', 'Shown when your link is shared on WhatsApp, Facebook, LinkedIn or X.', share, h('div', { class: 'grid2' },
      F({ k: 'ogImage', label: 'Share image (1200 × 630)', type: 'image', wide: true }),
      F({ k: 'twitter', label: 'X / Twitter handle', type: 'text', placeholder: '@webaries' }))),
    panel('Domain and verification', 'Set your real domain before you go live, then verify it in Google Search Console and submit the sitemap.', h('div', { class: 'grid2' },
      F({ k: 'baseUrl', label: 'Website address', type: 'url', placeholder: 'https://webaries.in', hint: 'Used for the canonical link, sitemap and share previews.' }),
      F({ k: 'gscVerification', label: 'Google Search Console code', type: 'text', placeholder: 'content value of the meta tag', hint: 'Search Console → Add property → HTML tag → copy only the content="…" value.' }),
      F({ k: 'bingVerification', label: 'Bing Webmaster code', type: 'text' }),
      F({ k: 'ga4', label: 'Google Analytics 4 ID', type: 'text', placeholder: 'G-XXXXXXXXXX' }),
      F({ k: 'index', label: 'Let search engines index the site', type: 'toggle', wide: true })),
      h('div', { class: 'links' }, h('a', { class: 'btn btn-ghost btn-sm', href: '/sitemap.xml', target: '_blank' }, icon('ext'), 'sitemap.xml'), h('a', { class: 'btn btn-ghost btn-sm', href: '/robots.txt', target: '_blank' }, icon('ext'), 'robots.txt'))),
    panel('Local business data', 'Structured data Google uses for local search and the business panel.', h('div', { class: 'grid2' },
      F({ k: 'businessType', label: 'Business type (schema.org)', type: 'select', options: ['ProfessionalService', 'MarketingAgency', 'LocalBusiness', 'Organization'] }),
      F({ k: 'priceRange', label: 'Price range', type: 'text' }),
      F({ k: 'areaServed', label: 'Areas served (comma separated)', type: 'text', wide: true }))),
    panel('SEO checklist', null, h('div', { class: 'checks' }, seoChecks().map((x) => checkRow(x)))),
  ];
}

async function renderMediaPage() {
  const grid = h('div', { class: 'lib' });
  const file = h('input', { type: 'file', multiple: true, accept: 'image/*,video/*', hidden: true, onchange: (e) => uploadMany([...e.target.files]) });
  const drop = h('div', { class: 'drop', tabindex: '0', role: 'button', onclick: () => file.click(), onkeydown: (e) => (e.key === 'Enter' || e.key === ' ') && file.click() },
    icon('upload'), h('b', {}, 'Drop images or videos here, or click to choose'), h('small', {}, 'Videos are converted for the web with a poster image. Up to 600 MB per file.'), file);
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('drag'); uploadMany([...e.dataTransfer.files]); });
  async function uploadMany(files) {
    for (const f of files) {
      toast(`Uploading ${f.name}…`);
      const fd = new FormData(); fd.append('file', f);
      try { await api(`/upload?kind=${f.type.startsWith('video') ? 'video' : 'image'}`, { method: 'POST', body: fd }); } catch (err) { toast(err.message, true); }
    }
    toast('Upload finished.'); draw(true);
  }
  async function draw(force) {
    const list = await loadMedia(force);
    grid.replaceChildren(...list.map((f) => h('div', { class: 'lib-item' },
      h('span', { class: 'lp' }, f.type === 'video' ? h('video', { src: f.url, muted: true, preload: 'metadata', onmouseenter: (e) => e.target.play().catch(() => {}), onmouseleave: (e) => e.target.pause() }) : h('img', { src: f.url, alt: '', loading: 'lazy' })),
      h('span', { class: 'li' }, h('b', {}, f.name), h('small', {}, `${f.type} · ${fmtSize(f.size)}`)),
      h('span', { class: 'lt' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Copy link', onclick: () => navigator.clipboard.writeText(f.url).then(() => toast('Link copied.')) }, icon('copy')),
        h('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Delete file', onclick: async () => {
          const used = JSON.stringify(content).includes(f.url);
          if (!confirm(used ? `${f.name} is used on the website. Delete it anyway? This cannot be undone.` : `Delete ${f.name}? This cannot be undone.`)) return;
          try { await api('/media/' + encodeURIComponent(f.name), { method: 'DELETE' }); toast('File deleted.'); draw(true); } catch (err) { toast(err.message, true); }
        } }, icon('trash'))))));
  }
  draw(true);
  return [panel('Upload', null, drop), panel('All files', 'Hover a file to copy its link or delete it.', grid)];
}

function renderSettings() {
  const pw = { current: '', next: '', again: '' };
  const form = h('form', { class: 'grid2', onsubmit: async (e) => {
    e.preventDefault();
    if (pw.next !== pw.again) return toast('The two new passwords do not match.', true);
    try { await api('/password', { method: 'POST', body: { current: pw.current, next: pw.next } }); toast('Password changed.'); form.reset(); } catch (err) { toast(err.message, true); }
  } },
  ...[['current', 'Current password', 'current-password'], ['next', 'New password (8+ characters)', 'new-password'], ['again', 'New password again', 'new-password']].map(([k, l, ac]) =>
    h('label', { class: 'fld' }, h('span', {}, l), h('input', { type: 'password', autocomplete: ac, required: true, oninput: (e) => (pw[k] = e.target.value) }))),
  h('div', { class: 'wide' }, h('button', { class: 'btn btn-primary', type: 'submit' }, 'Change password')));
  const bl = h('div', { class: 'checks' }, 'Loading…');
  api('/backups').then((list) => bl.replaceChildren(...(list.length ? list.slice(0, 15).map((b) => {
    const m = b.name.match(/content-(\d{4})-(\d\d)-(\d\d)T(\d\d)-(\d\d)/);
    const when = m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00Z`).toLocaleString() : b.name;
    return h('div', { class: 'check ok' }, h('i', {}, icon('check')), h('span', {}, `Saved version from ${when}`, h('small', {}, fmtSize(b.size))),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: async () => {
        if (!confirm(`Restore the website content from ${when}? Your current content is backed up first.`)) return;
        try { content = await api(`/backups/${encodeURIComponent(b.name)}/restore`, { method: 'POST' }); saved = JSON.stringify(content); markDirty(); toast('Restored.'); route(); } catch (err) { toast(err.message, true); }
      } }, 'Restore'));
  }) : [h('div', { class: 'empty' }, 'Backups appear here after your first save.')])));
  return [panel('Change password', 'Use a long password you do not use anywhere else.', form), panel('Backups', 'Every save keeps the previous version. The last 30 are kept.', bl)];
}

/* =====================================================================
   SHELL
   ===================================================================== */
function buildNav() {
  const navEl = $('#side-nav'); navEl.replaceChildren();
  let g;
  for (const p of PAGES) {
    if (p.group !== g) { g = p.group; if (g) navEl.append(h('div', { class: 'side-group' }, g)); }
    navEl.append(h('a', { class: 'side-item', href: '#' + p.id, 'data-id': p.id }, icon(p.icon), h('span', {}, p.title), p.count ? h('span', { class: 'count' }) : null));
  }
  updateCounts();
}
function updateCounts() { if (!content) return; for (const p of PAGES) if (p.count) { const c = $(`.side-item[data-id="${p.id}"] .count`); if (c) c.textContent = p.count(); } }

async function route() {
  current = (location.hash.slice(1) || 'dashboard');
  const page = PAGES.find((p) => p.id === current) || PAGES[0];
  $$('.side-item').forEach((a) => a.toggleAttribute('aria-current', false) || (a.dataset.id === page.id && a.setAttribute('aria-current', 'page')));
  $('#page-title').textContent = page.title; $('#page-sub').textContent = page.sub || '';
  document.title = `${page.title} · WebAries Studio`;
  const view = $('#view');
  let kids;
  if (page.id === 'dashboard') kids = renderDashboard();
  else if (page.id === 'media') kids = await renderMediaPage();
  else if (page.id === 'settings') kids = renderSettings();
  else if (page.render) kids = page.render();
  else kids = renderSchema(page);
  view.replaceChildren(...kids.filter(Boolean));
  view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
  $('.side').classList.remove('open');
  window.scrollTo({ top: 0 });
}

async function save() {
  const btn = $('#save'); btn.disabled = true;
  try { content = await api('/content', { method: 'PUT', body: content }); saved = JSON.stringify(content); markDirty(); toast('Saved. Your website is updated.'); }
  catch (err) { toast(err.message, true); markDirty(); }
}

function showLogin() {
  $('#app').hidden = true; $('#login').hidden = false; $('#login input').focus();
  if (me && me.canSignIn === false) $('.login-err').textContent = 'Sign-in is not set up on this server yet. Add ADMIN_PASSWORD and SESSION_SECRET in Vercel, under Settings, Environment Variables, then redeploy.';
}
async function start() {
  content = await api('/content'); saved = JSON.stringify(content);
  $('#login').hidden = true; $('#app').hidden = false;
  buildNav(); markDirty(); route();
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('.login-err'); err.textContent = '';
  try { await api('/login', { method: 'POST', body: { password: e.target.password.value } }); e.target.reset(); await start(); }
  catch (x) { err.textContent = x.message; }
});
$('#save').addEventListener('click', save);
$('#discard').addEventListener('click', () => { if (!confirm('Throw away all unsaved changes?')) return; content = JSON.parse(saved); markDirty(); route(); toast('Changes discarded.'); });
$('#logout').addEventListener('click', async () => { if (isDirty() && !confirm('You have unsaved changes. Sign out anyway?')) return; await api('/logout', { method: 'POST' }).catch(() => {}); content = null; showLogin(); });
$('#top-menu').addEventListener('click', () => $('.side').classList.toggle('open'));
addEventListener('hashchange', route);
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (isDirty()) save(); } });
addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });

api('/me').then((m) => { me = m; return m.authed ? start() : showLogin(); }).catch(showLogin);
