/* =====================================================================
   WebAries — scroll story and interactions
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DATA = window.__WA__ || { work: [], reels: [], services: [] };
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = matchMedia('(max-width: 760px)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

if (RM) root.classList.add('rm');
if ('scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
if (!hasGL) root.classList.add('no-webgl');
let worldP = null;
const world = () => (worldP ||= import('./world.js'));

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!RM && window.Lenis) lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .9, touchMultiplier: 1.4 });

/* ---------- one scroll loop drives every scrubbed section ---------- */
const scrubbers = [];
const scrub = (el, fn, onVis) => el && scrubbers.push({ el, fn, onVis, vis: null });
function progressOf(el) {
  const r = el.getBoundingClientRect(), span = r.height - innerHeight;
  return span > 1 ? clamp(-r.top / span) : r.top < 0 ? 1 : 0;
}
const near = (el, m = 0) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };

const nav = $('[data-nav]');
let lastY = scrollY, menuOpen = false;
function frame(t) {
  lenis?.raf(t);
  const y = scrollY;
  if (!menuOpen) {
    if (y > innerHeight * .9 && y > lastY + 6) nav.classList.add('is-hidden');
    else if (y < lastY - 6 || y < innerHeight * .9) nav.classList.remove('is-hidden');
  }
  lastY = y;
  for (const s of scrubbers) {
    const v = near(s.el, innerHeight * .5);
    if (v !== s.vis) { s.vis = v; s.onVis?.(v); }
    if (v) s.fn(progressOf(s.el), t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- entrance ---------- */
(document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => root.classList.add('is-in')));
setTimeout(() => root.classList.add('is-in'), 1500);

/* ---------- anchors + menu ---------- */
const menu = $('#menu'), menuBtn = $('.nav-menu');
function setMenu(open) {
  menuOpen = open; menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : ''; open ? lenis?.stop() : lenis?.start();
  if (open) nav.classList.remove('is-hidden');
}
menuBtn?.addEventListener('click', () => setMenu(!menuOpen));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href'); const el = id.length > 1 && $(id); if (!el) return;
  e.preventDefault(); if (menuOpen) setMenu(false);
  if (lenis) lenis.scrollTo(id === '#hero' ? 0 : el, { duration: 1.4 }); else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
});

/* ---------- lazy videos: load near view, play only while visible ---------- */
const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); }
  else if (!v.paused) v.pause();
}), { rootMargin: '150px 0px', threshold: .2 });
const watchVideos = (scope = document) => $$('video[data-src]:not(.reel-video)', scope).forEach((v) => io.observe(v));
watchVideos();

/* =====================================================================
   HERO — scroll walks into the studio
   ===================================================================== */
const hero = $('#hero');
if (hero) {
  const copy = $('.hero-copy', hero), win = $('.hero-window', hero), beats = $$('.beat', hero);
  const sign = $('.hero-sign', hero), hint = $('.hero-hint', hero);
  const vid = $('.hero-video', hero), canvas = $('.hero-canvas', hero);
  const band = (p, a, b, f = .04) => (p < a - f || p > b + f ? 0 : p < a ? (p - a + f) / f : p > b ? 1 - (p - b) / f : 1);
  const show = (el, o, dy, s = 1) => { el.style.opacity = o; el.style.visibility = o > .01 ? 'visible' : 'hidden'; el.style.transform = `translateY(${dy}px) scale(${s})`; };
  let studio = null, t0 = performance.now(), vCur = 0;

  // the window starts under the copy and opens to the full screen
  // data-focus: how far down the film (0-1) the closed strip is centred, so the logo on the wall shows whole
  const focus = Math.min(.8, Math.max(.2, parseFloat(vid?.dataset.focus) || .5));
  let geo = { t: 0, s: 24, b: 24, r: 32, shift: 0 };
  function measure() {
    const vh = innerHeight, vw = innerWidth;
    const bottom = copy.offsetTop + copy.offsetHeight;
    const side = vw < 760 ? 12 : Math.max(16, Math.min(36, vw * .022));
    // under the buttons; on short screens keep at least a 130px strip of film
    const t = Math.min(bottom + (vw < 760 ? 22 : 34), Math.max(vh * .7, vh - 130));
    const filmH = Math.max(vh, vw * (vid?.videoWidth ? vid.videoHeight / vid.videoWidth : 9 / 16)); // the film's height once it covers the screen
    geo = { t, s: side, b: side, r: vw < 760 ? 24 : 32, shift: (t + (vh - side)) / 2 - vh / 2 - (focus - .5) * filmH };
  }
  measure();
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  vid?.addEventListener('loadedmetadata', measure);

  if (vid) {
    vid.pause();
    const unlock = () => { vid.play().then(() => vid.pause()).catch(() => {}); removeEventListener('touchstart', unlock); };
    addEventListener('touchstart', unlock, { passive: true });
  } else if (canvas && hasGL) {
    world().then((m) => { studio = m.createStudio(canvas, DATA.work); t0 = performance.now(); })
      .catch(() => root.classList.add('no-webgl'));
  }

  scrub(hero, (p) => {
    const open = smooth(clamp(p / .12)), k = 1 - open;
    win.style.setProperty('--t', `${geo.t * k}px`);
    win.style.setProperty('--s', `${geo.s * k}px`);
    win.style.setProperty('--b', `${geo.b * k}px`);
    win.style.setProperty('--r', `${geo.r * k}px`);
    win.style.setProperty('--shift', `${geo.shift * k}px`);
    win.style.setProperty('--shade', String(clamp((p - .1) / .08) * (1 - clamp((p - .8) / .06))));
    const c = 1 - clamp(open * 2.2);
    copy.style.opacity = c; copy.style.visibility = c > .01 ? 'visible' : 'hidden'; copy.style.transform = `translateY(${open * -56}px)`;
    if (hint) hint.style.opacity = 1 - clamp(p / .06);
    beats.forEach((b, i) => { const o = band(p, .22 + i * .2, .33 + i * .2); show(b, o, (1 - o) * 22); });
    if (sign) { const o = band(p, .88, 1.3, .05); show(sign, o, (1 - o) * 30, .94 + o * .06); }
    if (vid && vid.duration) {
      const target = clamp((p - .1) / .86) * (vid.duration - .05);
      vCur = lerp(vCur, target, .12);
      if (!vid.seeking && Math.abs(vid.currentTime - vCur) > .016) vid.currentTime = vCur;
    }
    if (studio) { studio.setProgress(clamp((p - .1) / .9)); studio.setIntro(RM ? 1 : clamp((performance.now() - t0) / 2600)); }
  }, (v) => studio?.setVisible(v));
}

/* =====================================================================
   STATEMENT — words light up as the panel passes
   ===================================================================== */
const say = $('.say');
if (say) {
  const parts = $$('.w, .say-ic', say), n = parts.length;
  scrub(say, () => {
    const r = say.getBoundingClientRect();
    const q = clamp((innerHeight * .85 - r.top) / (r.height * .8)) * (n + 2);
    parts.forEach((el, i) => el.style.setProperty('--o', String(.2 + .8 * clamp(q - i))));
  });
}

/* =====================================================================
   SERVICES — choose a service, the stage changes
   ===================================================================== */
const svcSec = $('#services');
if (svcSec) {
  const tabs = $$('.svc-tab', svcSec), panels = $$('.svc-panel', svcSec), frameEl = $('.stage-frame', svcSec);
  const opts = (i) => DATA.services[i]?.options || [];
  let token = 0;
  function setStage(m) {
    if (!m || !m.src) return;
    const my = ++token;
    const el = m.type === 'image' ? new Image() : document.createElement('video');
    el.className = 'stage-media'; el.style.opacity = '0';
    if (m.type === 'image') { el.alt = ''; el.src = m.src; }
    else { el.muted = true; el.loop = true; el.playsInline = true; el.setAttribute('muted', ''); el.setAttribute('playsinline', ''); el.poster = m.poster || ''; el.src = m.src; }
    const done = () => {
      if (my !== token) return el.remove();
      frameEl.classList.toggle('is-wide', !!m.landscape);
      $$('.stage-media', frameEl).forEach((o) => o !== el && o.remove());
      el.style.opacity = '1'; if (el.play) el.play().catch(() => {});
    };
    frameEl.append(el);
    el.addEventListener(m.type === 'image' ? 'load' : 'loadeddata', done, { once: true });
  }
  function select(i, focus = false) {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    panels.forEach((p, j) => (p.hidden = i !== j));
    if (focus) tabs[i].focus();
    $$('.chip', panels[i]).forEach((c, j) => c.setAttribute('aria-pressed', String(j === 0)));
    setStage(opts(i)[0]?.media);
  }
  tabs.forEach((t, i) => {
    t.tabIndex = i ? -1 : 0;
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
    });
  });
  panels.forEach((p, i) => $$('.chip', p).forEach((c, j) => c.addEventListener('click', () => {
    $$('.chip', p).forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    setStage(opts(i)[j]?.media);
  })));
}

/* =====================================================================
   WORK TUNNEL
   ===================================================================== */
const tunnelSec = $('#work');
if (tunnelSec && hasGL) {
  const canvas = $('.tunnel-canvas', tunnelSec), head = $('.tunnel-head', tunnelSec);
  const tnClient = $('.tn-client', tunnelSec), tnTitle = $('.tn-title', tunnelSec), now = $('.tunnel-now', tunnelSec);
  let tunnel = null, starting = false, visible = false;
  const all = DATA.work;
  const current = (w) => {
    now.style.opacity = 0;
    setTimeout(() => { tnClient.textContent = w ? `${w.client} · ${w.kind}` : ''; tnTitle.textContent = w ? w.title : ''; now.style.opacity = 1; }, 180);
  };
  now.style.transition = 'opacity .25s';
  scrub(tunnelSec, (p) => {
    if (!tunnel && !starting) {
      starting = true;
      world().then((m) => { tunnel = m.createTunnel(canvas, all, { open: openCase, current }); tunnel.setVisible(visible); })
        .catch(() => root.classList.add('no-webgl'));
    }
    head.style.opacity = 1 - clamp((p - .015) / .04);
    tunnel?.setProgress(p);
  }, (v) => { visible = v; tunnel?.setVisible(v); });
  $$('.tunnel-tabs button', tunnelSec).forEach((b) => b.addEventListener('click', () => {
    $$('.tunnel-tabs button', tunnelSec).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    const k = b.dataset.cat;
    tunnel?.filter(k === 'All' ? all : all.filter((w) => w.category === k));
  }));
}

/* =====================================================================
   PROCESS — exploded layers
   ===================================================================== */
const proc = $('#process');
if (proc) {
  const obj = $('.ex-obj', proc), layers = $$('.ex-layer', proc), steps = $$('.ex-step', proc);
  const gap = MOBILE ? 30 : 74;
  scrub(proc, (p) => {
    const e = smooth(clamp((p - .04) / .7));
    layers.forEach((l, i) => (l.style.transform = `translateZ(${i * (6 + e * gap)}px)`));
    obj.style.transform = `rotateX(${58 - e * 4}deg) rotateZ(${-36 + e * 10}deg) translateY(${e * (MOBILE ? 0 : 70)}px)`;
    const k = Math.floor(clamp((p - .02) / .8) * steps.length + .0001) + 1;
    steps.forEach((s, i) => s.classList.toggle('on', i < k));
  });
}

/* =====================================================================
   WEBSITES — horizontal ride
   ===================================================================== */
const sitesSec = $('#sites');
if (sitesSec) {
  const track = $('.sites-track', sitesSec);
  scrub(sitesSec, (p) => {
    const max = Math.max(0, track.scrollWidth - innerWidth);
    track.style.transform = `translate3d(${-max * smooth(clamp((p - .05) / .9))}px,0,0)`;
  });
}

/* =====================================================================
   MODALS
   ===================================================================== */
let openM = null, lastFocus = null;
function openModal(m) {
  lastFocus = document.activeElement; m.hidden = false; openM = m;
  document.body.style.overflow = 'hidden'; lenis?.stop();
  $('.modal-close', m).focus();
}
function closeModal() {
  if (!openM) return;
  $$('video', openM).forEach((v) => v.pause());
  openM.hidden = true; openM = null;
  document.body.style.overflow = ''; lenis?.start();
  lastFocus?.focus?.();
}
$$('.modal').forEach((m) => {
  $('.modal-close', m).addEventListener('click', closeModal);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.classList.contains('cm-media') || e.target.classList.contains('st-bg')) closeModal(); });
});
document.addEventListener('keydown', (e) => {
  if (!openM) return;
  if (e.key === 'Escape') return closeModal();
  if (openM === story && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return storyGo(si + (e.key === 'ArrowRight' ? 1 : -1));
  if (e.key === 'Tab') {
    const f = $$('button:not([hidden]), a[href], video[controls]', openM).filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- case file ---------- */
const caseM = $('.case-modal');
function openCase(w) {
  if (!w || !caseM) return;
  const m = w.media || {};
  $('.cm-media', caseM).innerHTML = m.type === 'image'
    ? `<img src="${m.src}" alt="${(w.title || '').replace(/"/g, '&quot;')}">`
    : `<video src="${m.src}" poster="${m.poster || ''}" muted loop playsinline autoplay></video>`;
  $('.cm-k', caseM).textContent = [w.client, w.kind, w.year].filter(Boolean).join(' · ');
  $('.cm-title', caseM).textContent = w.title;
  $('.cm-desc', caseM).textContent = w.desc || '';
  $('.cm-stats', caseM).innerHTML = (w.stats || []).map((s) => `<div><b>${s.value}</b><span>${s.label}</span></div>`).join('');
  openModal(caseM);
  $('.cm-media video', caseM)?.play().catch(() => {});
}
$$('[data-work]').forEach((b) => b.addEventListener('click', () => openCase(DATA.work.find((w) => w.id === b.dataset.work))));

/* ---------- reels: hover preview, tap for stories ---------- */
const reelItems = DATA.reels.map((id) => DATA.work.find((w) => w.id === id)).filter(Boolean);
$$('.reel').forEach((r) => {
  const v = $('.reel-video', r);
  if (FINE) {
    r.addEventListener('mouseenter', () => { if (!v.src) v.src = v.dataset.src; v.play().then(() => r.classList.add('playing')).catch(() => {}); });
    r.addEventListener('mouseleave', () => { v.pause(); r.classList.remove('playing'); });
  }
  r.addEventListener('click', () => openStory(Number(r.dataset.reel)));
});

const story = $('.story');
const sv = story && $('.st-video', story), bars = story && $('.st-bars', story);
let si = 0;
if (story) {
  bars.innerHTML = reelItems.map(() => '<i><b></b></i>').join('');
  sv.loop = false;
  sv.addEventListener('ended', () => storyGo(si + 1));
  $('.st-l', story).addEventListener('click', () => storyGo(si - 1));
  $('.st-r', story).addEventListener('click', () => storyGo(si + 1));
  $('.st-prev', story).addEventListener('click', () => storyGo(si - 1));
  $('.st-next', story).addEventListener('click', () => storyGo(si + 1));
  (function tick() {
    if (openM === story && sv.duration) { const b = bars.children[si]?.firstChild; if (b) b.style.width = `${(sv.currentTime / sv.duration) * 100}%`; }
    requestAnimationFrame(tick);
  })();
}
function storyGo(i) {
  const n = reelItems.length; if (!n) return;
  si = (i + n) % n;
  const w = reelItems[si], prev = reelItems[(si - 1 + n) % n], next = reelItems[(si + 1) % n];
  sv.poster = w.media.poster || ''; sv.src = w.media.src; sv.play().catch(() => {});
  $('.st-bg', story).style.backgroundImage = `url("${w.media.poster}")`;
  $('.st-prev', story).style.backgroundImage = `url("${prev.media.poster}")`;
  $('.st-next', story).style.backgroundImage = `url("${next.media.poster}")`;
  $('.st-client', story).textContent = w.client;
  $('.st-cap b', story).textContent = w.title;
  $('.st-cap span', story).textContent = w.kind;
  [...bars.children].forEach((b, j) => (b.firstChild.style.width = j < si ? '100%' : '0'));
}
function openStory(i) { if (!story || !reelItems.length) return; openModal(story); storyGo(i); }
