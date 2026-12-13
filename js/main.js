const topic = document.querySelector('#topic');
const telegram = document.querySelector('#telegram');
const originalText = topic.textContent;
const contactUrl = telegram.href;

for (const link of document.querySelectorAll('a[href="#contact"]')) {
  link.addEventListener('click', () => {
    const subject = link.dataset.topic;
    topic.textContent = subject ? 'Поговорим о ' + subject + '?' : originalText;
    telegram.href = subject
      ? contactUrl + '?text=' + encodeURIComponent('Привет, Тори! Хочу узнать о ' + subject + '.')
      : contactUrl;
  });
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
// Warp two coordinates with smooth noise so the colour transitions drift independently.
const lattice = Float32Array.from({ length: 4096 }, () => Math.random() * 2 - 1);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const k = i + j * 64;
  return (1 - v) * ((1 - u) * lattice[k & 4095] + u * lattice[(k + 1) & 4095])
    + v * ((1 - u) * lattice[(k + 64) & 4095] + u * lattice[(k + 65) & 4095]);
}

function makePainter(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const width = canvas.width = 160;
  const height = canvas.height = 90;
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  return time => {
    let k = 0;
    for (let j = 0; j < height; j++) {
      const y = j / height;
      for (let i = 0; i < width; i++) {
        const x = i / width;
        const u = 2.8 * x, v = 2.4 * y;
        const dx = noise(u + time, v) + .25 * noise(2 * u, 2 * v - time);
        const dy = noise(u - time, v + 12) + .32 * noise(2 * u + time, 2 * v);
        const fold = noise(u + dx, v + dy + time);
        const distance = y + .7 * x - .94 + .34 * dy + .19 * fold;
        const light = 1 / (1 + 34 * distance * distance);
        const glow = Math.min(1, .2 + .75 * light + .25 * fold);
        data[k++] = 10 + glow * 9;
        data[k++] = 19 + glow * 41;
        data[k++] = 48 + glow * 155;
        data[k++] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  };
}

// The ink changes with reading position, without a permanent animation loop.
const about = document.querySelector('#about');
const paint = makePainter(about.querySelector('canvas'));
let pending = false;
function updateInk() {
  pending = false;
  const rect = about.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  paint(motion.matches ? 0 : (innerHeight - rect.top) / (innerHeight + rect.height));
}
function scheduleInk() {
  if (!pending) requestAnimationFrame(updateInk);
  pending = true;
}
addEventListener('scroll', scheduleInk, { passive: true });
addEventListener('resize', scheduleInk);
motion.addEventListener('change', scheduleInk);
scheduleInk();

if ('IntersectionObserver' in window && Element.prototype.animate) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (!motion.matches) entry.target.animate([
        { transform: 'translateY(16px)', opacity: .4 },
        { transform: 'none', opacity: 1 }
      ], { duration: 540, easing: 'cubic-bezier(.16,.76,.26,1)' });
    }
  });
  document.querySelectorAll('.lead, article, dt, footer h2').forEach(item => reveal.observe(item));
}
