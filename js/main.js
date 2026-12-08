const masthead = document.querySelector('.masthead');
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-menu');
const mobileLayout = matchMedia('(max-width: 767px)');

function setMenu(open) {
  siteNav.hidden = mobileLayout.matches && !open;
  menuToggle.setAttribute('aria-expanded', String(open));
}

function syncMenuLayout() {
  if (mobileLayout.matches) {
    menuToggle.hidden = false;
    if (siteNav.contains(document.activeElement)) menuToggle.focus();
    setMenu(false);
    return;
  }

  setMenu(false);
  if (document.activeElement === menuToggle) siteNav.querySelector('a').focus();
  menuToggle.hidden = true;
}

menuToggle.addEventListener('click', () => setMenu(siteNav.hidden));
siteNav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!mobileLayout.matches || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const heading = document.getElementById(link.hash.slice(1))?.querySelector('h2');
  setMenu(false);
  requestAnimationFrame(() => heading?.focus({ preventScroll: true }));
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !mobileLayout.matches || siteNav.hidden) return;
  setMenu(false);
  menuToggle.focus();
});

masthead.classList.add('has-menu');
mobileLayout.addEventListener('change', syncMenuLayout);
syncMenuLayout();

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealing');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });

  for (const element of document.querySelectorAll('[data-reveal]')) reveal.observe(element);
}
