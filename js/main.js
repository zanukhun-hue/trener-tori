const motion = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 700px)');
const hero = document.querySelector('[data-scroll-hero]');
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

let frameId = 0;
let maxScroll = 0;
let heroHeight = 0;
function updateScroll() {
  frameId = 0;
  const scroll = Math.max(0, window.scrollY);
  progress.style.setProperty('--progress', maxScroll ? Math.min(1, scroll / maxScroll) : 0);
  const movement = motion.matches || phone.matches ? 0 : Math.min(scroll, heroHeight) * .17;
  hero.style.setProperty('--hero-y', movement + 'px');
}
function requestUpdate() {
  if (!frameId) frameId = requestAnimationFrame(updateScroll);
}
function measureLayout() {
  heroHeight = hero.offsetHeight;
  maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  requestUpdate();
}
addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', measureLayout, { passive: true });
motion.addEventListener('change', requestUpdate);
if ('ResizeObserver' in window) new ResizeObserver(measureLayout).observe(document.body);
measureLayout();

// Animate only after entering the viewport. The default content stays visible.
const scrollAnimations = new Set();
if ('IntersectionObserver' in window && Element.prototype.animate) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (motion.matches) continue;

      const animation = entry.target.animate([
        { opacity: 0, transform: 'translate3d(0, 24px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
      ], { duration: 600, easing });
      scrollAnimations.add(animation);
      animation.onfinish = () => scrollAnimations.delete(animation);
    }
  }, { threshold: .08, rootMargin: '0px 0px -24px 0px' });

  document.querySelectorAll('[data-reveal], .section-top > p, .booking-banner p, .booking-banner > .action').forEach(element => reveal.observe(element));
}

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  clearSlideMotion();
  for (const animation of scrollAnimations) animation.cancel();
  scrollAnimations.clear();
});
