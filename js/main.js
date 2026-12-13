const motion = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 700px)');
const progress = document.querySelector('.reading-progress');
const tabList = document.querySelector('.format-choices');
const tabs = [...tabList.querySelectorAll('button')];
const panels = new Map(tabs.map(tab => [tab.dataset.tab, document.getElementById(tab.dataset.tab)]));
const panelDeck = document.querySelector('.service-panels');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('site-menu');
const interest = document.getElementById('booking-interest');
const easing = 'cubic-bezier(.22, .72, .24, 1)';
let activeService = -1;
let slideAnimations = [];

function clearSlideMotion() {
  for (const animation of slideAnimations) animation.cancel();
  slideAnimations = [];
  for (const panel of panels.values()) panel.classList.remove('is-leaving');
}

function selectService(id) {
  const next = tabs.findIndex(tab => tab.dataset.tab === id);
  if (next < 0 || next === activeService) return;
  const previous = activeService;
  activeService = next;
  clearSlideMotion();

  for (const [index, tab] of tabs.entries()) {
    const active = index === next;
    const panel = panels.get(tab.dataset.tab);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panel.classList.toggle('is-current', active);
    panel.inert = !active;
    panel.setAttribute('aria-hidden', String(!active));
  }
  tabList.style.setProperty('--active-tab', next);
  if (previous < 0 || motion.matches || !Element.prototype.animate) return;

  const outgoing = panels.get(tabs[previous].dataset.tab);
  const incoming = panels.get(id);
  const direction = next > previous ? 1 : -1;
  outgoing.classList.add('is-leaving');
  const out = outgoing.animate([
    { opacity: 1, transform: 'translateX(0)' },
    { opacity: 0, transform: `translateX(${-direction * 36}px)` }
  ], { duration: 360, easing, fill: 'both' });
  out.onfinish = () => {
    outgoing.classList.remove('is-leaving');
    out.cancel();
  };
  slideAnimations.push(out, incoming.animate([
    { opacity: 0, transform: `translateX(${direction * 52}px)` },
    { opacity: 1, transform: 'translateX(0)' }
  ], { duration: 490, easing }));
  for (const [index, element] of [...incoming.querySelector('.service-copy').children].entries()) {
    slideAnimations.push(element.animate([
      { opacity: 0, transform: 'translateY(17px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 420, delay: 75 + index * 36, fill: 'backwards', easing }));
  }
}

tabList.setAttribute('role', 'tablist');
for (const tab of tabs) {
  const panel = panels.get(tab.dataset.tab);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
  tab.addEventListener('click', () => selectService(tab.dataset.tab));
}
const initialService = location.hash.slice(1);
selectService(panels.has(initialService) ? initialService : 'gym');
panelDeck.classList.add('is-ready');
tabList.hidden = false;
tabList.addEventListener('keydown', event => {
  const index = tabs.indexOf(event.target);
  if (index < 0) return;
  let next;
  switch (event.key) {
    case 'ArrowRight': next = (index + 1) % tabs.length; break;
    case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
    case 'Home': next = 0; break;
    case 'End': next = tabs.length - 1; break;
    default: return;
  }
  event.preventDefault();
  selectService(tabs[next].dataset.tab);
  tabs[next].focus();
});
for (const link of document.querySelectorAll('[data-service-link]')) {
  link.addEventListener('click', () => selectService(link.dataset.serviceLink));
}
addEventListener('hashchange', () => selectService(location.hash.slice(1)));

// Vertical gestures still scroll the page; a clear horizontal swipe
// on a service panel switches formats.
let swipeStart;
panelDeck.addEventListener('pointerdown', event => {
  swipeStart = undefined;
  if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('a, button')) return;
  swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
}, { passive: true });
panelDeck.addEventListener('pointercancel', () => { swipeStart = undefined; }, { passive: true });
panelDeck.addEventListener('pointerup', event => {
  if (event.pointerId !== swipeStart?.id) return;
  const x = event.clientX - swipeStart.x;
  const y = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(x) < 44 || Math.abs(x) < Math.abs(y) * 1.4) return;
  const next = tabs[activeService + (x < 0 ? 1 : -1)];
  if (next) selectService(next.dataset.tab);
}, { passive: true });

function setMenu(open) {
  menu.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
}
menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  setMenu(false);
  const target = document.querySelector(link.hash);
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});
document.addEventListener('click', event => {
  if (!menu.hidden && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false);
    menuToggle.focus();
  }
});

for (const link of document.querySelectorAll('a[href="#contact"]')) {
  link.addEventListener('click', () => {
    const selected = link.dataset.interest;
    interest.textContent = selected ? 'Выбранный формат — ' + selected : '';
    interest.hidden = !selected;
  });
}

// Warp two coordinates with smooth noise so the colour transitions drift independently.
const field = document.querySelector('.flow');
const toggle = document.querySelector('.flow-toggle');
const lattice = Float32Array.from({ length: 4096 }, () => Math.random() * 2 - 1);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const k = i + j * 64;
  return (1 - v) * ((1 - u) * lattice[k & 4095] + u * lattice[(k + 1) & 4095])
    + v * ((1 - u) * lattice[(k + 64) & 4095] + u * lattice[(k + 65) & 4095]);
}

function makePainter(canvas, seed) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const width = canvas.width = seed ? 240 : 160;
  const height = canvas.height = seed ? 200 : 112;
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  return time => {
    let k = 0;
    for (let j = 0; j < height; j++) {
      const y = j / height;
      for (let i = 0; i < width; i++) {
        const x = i / width;
        const u = 2.8 * x + seed, v = 2.4 * y;
        const dx = noise(u + time, v) + .25 * noise(2 * u, 2 * v - time);
        const dy = noise(u - time, v + 12) + .32 * noise(2 * u + time, 2 * v);
        const fold = noise(u + dx, v + dy + time);
        const hue = noise(u + dy + 8, v - time);
        const distance = y + .7 * x - .94 + .34 * dy + .19 * fold;
        const light = 1 / (1 + 34 * distance * distance);
        const mask = seed ? 1 : Math.min(1, x * x * 1.65) * Math.max(0, 1 - y * y * 1.35);
        const glow = mask * (.19 + .81 * light) * (1 + .34 * fold);
        const green = Math.max(0, hue + .08);
        data[k++] = 9 + glow * (40 + 105 * green);
        data[k++] = 14 + glow * (148 + 70 * hue);
        data[k++] = 17 + glow * (156 - 75 * hue);
        data[k++] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  };
}
document.querySelectorAll('.frame canvas').forEach((canvas, index) => {
  makePainter(canvas, 13 * (index + 1))(0);
});
const paint = makePainter(field, 0);
let paused = false;
let timer;
let phase = 0;
function refreshFlow() {
  clearTimeout(timer);
  if (document.hidden) return;
  paint(phase);
  if (motion.matches || paused) return;
  phase += .003;
  timer = setTimeout(refreshFlow, 45);
}
toggle.hidden = false;
toggle.addEventListener('click', () => {
  paused = !paused;
  toggle.classList.toggle('paused', paused);
  toggle.setAttribute('aria-label', paused ? 'Включить движение фона' : 'Остановить фон');
  refreshFlow();
  requestUpdate();
});
motion.addEventListener('change', refreshFlow);
document.addEventListener('visibilitychange', refreshFlow);
refreshFlow();

let frameId = 0;
let maxScroll = 0;
function updateScroll() {
  frameId = 0;
  const scroll = Math.max(0, window.scrollY);
  if (paused && !motion.matches) return;
  field.style.transform = motion.matches ? '' : 'translateY(' + (-6 * scroll / Math.max(1, maxScroll)) + '%)';
  progress.style.setProperty('--progress', maxScroll ? Math.min(1, scroll / maxScroll) : 0);
}
function requestUpdate() {
  if (!frameId) frameId = requestAnimationFrame(updateScroll);
}
function measureLayout() {
  maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  requestUpdate();
}
addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', measureLayout, { passive: true });
motion.addEventListener('change', requestUpdate);
if ('ResizeObserver' in window) new ResizeObserver(measureLayout).observe(document.body);
measureLayout();

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!motion.matches) {
        entry.target.animate([
          { opacity: .35, transform: 'translate3d(0, 28px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ], { duration: 640, easing });
      }
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0 });
  document.querySelectorAll('[data-reveal]').forEach(element => reveal.observe(element));
}

const intro = document.querySelector('.intro');
const result = intro.querySelector('.result');
const count = result.querySelector('[data-count]');
const goal = Number(count.dataset.count);
let introObserver;
let resultObserver;
let introAnimations = [];
let countFrame = 0;

function finishCount() {
  cancelAnimationFrame(countFrame);
  countFrame = 0;
  count.textContent = goal;
  result.style.removeProperty('--result-progress');
}

if ('IntersectionObserver' in window && Element.prototype.animate && !motion.matches) {
  intro.classList.add('is-waiting');
  introObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    introObserver.disconnect();
    intro.classList.remove('is-waiting');
    const portrait = intro.querySelector('.frame--portrait');
    introAnimations.push(portrait.animate([
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0 0 0)' }
    ], { duration: 820, easing }));
    for (const [index, line] of [...intro.querySelectorAll('.intro-line > span')].entries()) {
      introAnimations.push(line.animate([
        { transform: 'translateY(110%)' },
        { transform: 'translateY(0)' }
      ], { duration: 700, delay: 95 + index * 110, fill: 'backwards', easing }));
    }
    for (const [index, item] of [...intro.querySelectorAll('.section-label, .intro-description')].entries()) {
      introAnimations.push(item.animate([
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 570, delay: index * 285, fill: 'backwards', easing }));
    }
  }, { threshold: 0 });
  introObserver.observe(intro);

  count.textContent = '0';
  result.style.setProperty('--result-progress', '0');
  resultObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .64)) return;
    resultObserver.disconnect();
    let start;
    function tick(now) {
      start ??= now;
      const progress = Math.min(1, (now - start) / 1350);
      const eased = 1 - (1 - progress) ** 2;
      count.textContent = Math.floor(goal * eased);
      result.style.setProperty('--result-progress', eased);
      if (progress === 1) finishCount();
      else countFrame = requestAnimationFrame(tick);
    }
    countFrame = requestAnimationFrame(tick);
  }, { threshold: .64 });
  resultObserver.observe(result);
}

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  clearSlideMotion();
  introObserver?.disconnect();
  resultObserver?.disconnect();
  intro.classList.remove('is-waiting');
  for (const animation of introAnimations) animation.cancel();
  finishCount();
});
