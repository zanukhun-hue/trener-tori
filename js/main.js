const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('[data-scroll-hero]');
const progress = document.querySelector('.reading-progress');
const chapters = [...document.querySelectorAll('.chapter')];
const choices = [...document.querySelectorAll('.format-choices a')];
const scenes = [...document.querySelectorAll('[data-scene]')];

let frameId = 0;
let activeChapter = 'gym';
let chapterStarts = [];
let maxScroll = 0;
let heroHeight = 0;
let activationOffset = 0;

function showChapter(id) {
  if (id === activeChapter) return;
  activeChapter = id;
  for (const choice of choices) {
    if (choice.hash === '#' + id) choice.setAttribute('aria-current', 'location');
    else choice.removeAttribute('aria-current');
  }
  for (const scene of scenes) {
    scene.classList.toggle('is-active', scene.dataset.scene === id);
  }
}

function updateScroll() {
  frameId = 0;
  const scroll = Math.max(0, window.scrollY);
  const marker = scroll + activationOffset;
  let section = chapterStarts[0];
  for (const chapter of chapterStarts) {
    if (chapter.start > marker) break;
    section = chapter;
  }
  if (section) showChapter(section.id);
  progress.style.setProperty('--progress', maxScroll ? Math.min(1, scroll / maxScroll) : 0);
  const movement = motion.matches ? 0 : Math.min(scroll, heroHeight) * .17;
  hero.style.setProperty('--hero-y', movement + 'px');
}

function requestUpdate() {
  if (!frameId) frameId = requestAnimationFrame(updateScroll);
}

function measureLayout() {
  const scroll = window.scrollY;
  chapterStarts = chapters.map(chapter => ({
    id: chapter.id,
    start: chapter.getBoundingClientRect().top + scroll
  }));
  heroHeight = hero.offsetHeight;
  maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const rail = document.querySelector('.format-rail');
  const stickyRail = matchMedia('(max-width: 730px) and (min-height: 541px)').matches;
  activationOffset = stickyRail
    ? document.querySelector('.masthead').offsetHeight + rail.offsetHeight + 45
    : window.innerHeight * .42;
  requestUpdate();
}

addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', measureLayout, { passive: true });
motion.addEventListener('change', requestUpdate);
if ('ResizeObserver' in window) {
  new ResizeObserver(measureLayout).observe(document.body);
}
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
