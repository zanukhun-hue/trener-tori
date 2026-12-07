const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('[data-scroll-hero]');
const progress = document.querySelector('.reading-progress');
const tabList = document.querySelector('.format-choices');
const tabs = [...tabList.querySelectorAll('button')];
const panels = new Map(tabs.map(tab => [tab.dataset.tab, document.getElementById(tab.dataset.tab)]));
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('site-menu');
const interest = document.getElementById('booking-interest');

function selectService(id) {
  if (!panels.has(id)) return;
  for (const tab of tabs) {
    const active = tab.dataset.tab === id;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels.get(tab.dataset.tab).hidden = !active;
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
  const movement = motion.matches ? 0 : Math.min(scroll, heroHeight) * .17;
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
tabList.addEventListener('click', measureLayout);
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
        ], { duration: 640, easing: 'cubic-bezier(.22, .72, .24, 1)' });
      }
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('[data-reveal]').forEach(element => reveal.observe(element));
}
