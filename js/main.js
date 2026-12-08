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
const contactDialog = document.querySelector('.contact-dialog');
const easing = 'cubic-bezier(.22, .72, .24, 1)';
let activeService = -1;
let slideAnimations = [];
let pendingService;

function clearSlideMotion() {
  for (const animation of slideAnimations) animation.cancel();
  slideAnimations = [];
  for (const panel of panels.values()) panel.classList.remove('is-leaving');
}

function finishSlide() {
  clearSlideMotion();
  const next = pendingService;
  pendingService = undefined;
  if (next) selectService(next);
}

function selectService(id) {
  const next = tabs.findIndex(tab => tab.dataset.tab === id);
  if (next < 0) return;
  if (slideAnimations.length) {
    pendingService = id;
    return;
  }
  if (next === activeService) return;
  const previous = activeService;
  activeService = next;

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
  const timing = { duration: 540, easing };
  const out = outgoing.animate([
    { transform: 'translateX(0)' },
    { transform: `translateX(${-direction * 100}%)` }
  ], timing);
  slideAnimations.push(out, incoming.animate([
    { transform: `translateX(${direction * 100}%)` },
    { transform: 'translateX(0)' }
  ], timing));
  out.onfinish = finishSlide;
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
  if (!link || event.defaultPrevented) return;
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

const supportsContactDialog = typeof contactDialog.showModal === 'function';
let contactOpener;
if (supportsContactDialog) {
  const contacts = document.querySelectorAll('#contact .social a');
  contactDialog.querySelector('.dialog-links').append(...Array.from(contacts, link => link.cloneNode(true)));
  contactDialog.querySelector('.dialog-close').addEventListener('click', () => contactDialog.close());
  contactDialog.addEventListener('click', event => {
    if (event.target === contactDialog) contactDialog.close();
  });
  contactDialog.addEventListener('close', () => contactOpener?.focus({ preventScroll: true }));
}

for (const link of document.querySelectorAll('a[href="#contact"]')) {
  if (supportsContactDialog) link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const selected = link.dataset.interest;
    const message = selected ? 'Выбранный формат — ' + selected : '';
    interest.textContent = message;
    interest.hidden = !selected;
    if (!supportsContactDialog) return;

    event.preventDefault();
    contactOpener = menu.contains(link) ? menuToggle : link;
    setMenu(false);
    const dialogInterest = contactDialog.querySelector('.dialog-interest');
    dialogInterest.textContent = message;
    dialogInterest.hidden = !selected;
    contactDialog.showModal();
  });
}

let frameId = 0;
let maxScroll = 0;
let heroHeight = 0;
const lightContours = [
  '54% 46% 52% 48% / 48% 52% 48% 52%',
  '48% 52% 54% 46% / 55% 48% 52% 45%',
  '55% 45% 48% 52% / 46% 54% 46% 54%',
  '46% 54% 50% 50% / 54% 46% 54% 46%',
  '51% 49% 45% 55% / 53% 50% 50% 47%'
];
const lights = [
  { element: document.querySelector('.site-light-drop--blue'), start: { x: 77, y: 32, angle: -24, contourIndex: 0, width: 1, height: 1 } },
  { element: document.querySelector('.site-light-drop--teal'), start: { x: 22, y: 67, angle: 18, contourIndex: 3, width: 1, height: 1 } }
];
let lightRate = 1;
let lightScrollTimer;

function lightKeyframe({ x, y, angle, contourIndex, width, height }) {
  return {
    borderRadius: lightContours[contourIndex],
    transform: `translate3d(${x}vw, ${y}vh, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${width}, ${height})`
  };
}

function driftLight(light) {
  const from = light.destination ?? light.start;
  const nextX = 12 + Math.random() * 76;
  const width = .8 + Math.random() * .4;
  const contourStep = 1 + Math.floor(Math.random() * (lightContours.length - 1));
  const destination = {
    x: Math.abs(nextX - from.x) >= 20 ? nextX : (from.x < 50 ? from.x + 26 : from.x - 26),
    y: 16 + Math.random() * 67,
    angle: -38 + Math.random() * 76,
    width,
    height: 1.4 - width * .5 + Math.random() * .2,
    contourIndex: (from.contourIndex + contourStep) % lightContours.length
  };
  const distance = Math.hypot(destination.x - from.x, destination.y - from.y);
  const duration = 4200 + distance * 48 + Math.random() * 1200;
  const previous = light.animation;
  const animation = light.element.animate([lightKeyframe(from), lightKeyframe(destination)], {
    duration, easing: 'ease-in-out', fill: 'both'
  });
  animation.playbackRate = lightRate;
  light.destination = destination;
  light.animation = animation;
  animation.onfinish = () => driftLight(light);
  if (document.hidden) animation.pause();
  previous?.cancel();
}

function syncLights() {
  if (!Element.prototype.animate) return;
  for (const light of lights) {
    if (motion.matches) {
      if (light.animation) {
        light.animation.onfinish = null;
        light.animation.cancel();
      }
      light.animation = undefined;
      light.destination = undefined;
    } else if (document.hidden) {
      light.animation?.pause();
    } else if (!light.animation) {
      driftLight(light);
    } else if (light.animation.playState === 'paused') {
      light.animation.play();
    }
  }
}

function setLightRate(rate) {
  if (rate === lightRate) return;
  lightRate = rate;
  for (const { animation } of lights) {
    if (!animation) continue;
    if (animation.updatePlaybackRate) animation.updatePlaybackRate(rate);
    else animation.playbackRate = rate;
  }
}

function updateScroll() {
  frameId = 0;
  const scroll = Math.max(0, window.scrollY);
  const scrollProgress = maxScroll ? Math.min(1, scroll / maxScroll) : 0;
  progress.style.setProperty('--progress', scrollProgress);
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
addEventListener('scroll', () => {
  requestUpdate();
  if (motion.matches) return;
  setLightRate(1.75);
  clearTimeout(lightScrollTimer);
  lightScrollTimer = setTimeout(() => setLightRate(1), 270);
}, { passive: true });
addEventListener('resize', measureLayout, { passive: true });
motion.addEventListener('change', requestUpdate);
motion.addEventListener('change', syncLights);
document.addEventListener('visibilitychange', syncLights);
if ('ResizeObserver' in window) new ResizeObserver(measureLayout).observe(document.body);
measureLayout();
syncLights();

const result = document.querySelector('.result');
const count = result.querySelector('[data-count]');
const goal = Number(count.dataset.count);
let countFrame = 0;

function animateCount() {
  const start = performance.now();
  count.textContent = '0';
  function tick(now) {
    const progress = Math.min(1, Math.max(0, (now - start) / 1100));
    const eased = 1 - (1 - progress) ** 2;
    count.textContent = Math.floor(goal * eased);
    countFrame = progress < 1 ? requestAnimationFrame(tick) : 0;
  }
  countFrame = requestAnimationFrame(tick);
}

// Keep final states in the markup so the page works before any observer runs.
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (motion.matches) continue;

      entry.target.classList.add('is-revealing');
      if (entry.target === result) animateCount();
    }
  }, { threshold: .08, rootMargin: '0px 0px -24px 0px' });

  document.querySelectorAll('[data-reveal], .section-top > p, .booking-banner p, .booking-banner > .action').forEach(element => reveal.observe(element));
}

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  finishSlide();
  cancelAnimationFrame(countFrame);
  countFrame = 0;
  count.textContent = goal;
  document.querySelectorAll('.is-revealing').forEach(element => element.classList.remove('is-revealing'));
});
