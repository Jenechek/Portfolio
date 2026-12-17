const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const header = document.querySelector('.header');
const compact = window.matchMedia('(max-width: 930px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');

if (header && menu && navigation) {
  function setMenu(open) {
    navigation.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
  navigation.addEventListener('click', () => setMenu(false));
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  compact.addEventListener('change', () => setMenu(false));
  window.addEventListener('pageshow', () => setMenu(false));

  // Keep the active item in sync after scrolling, anchor jumps and history navigation.
  const localLinks = [...document.querySelectorAll('nav a[href^="#"], .case-toc a')];
  const sections = localLinks.map(link => document.getElementById(link.hash.slice(1)));
  let active = -1;
  let scrollQueued = false;
  function updateSection() {
    scrollQueued = false;
    const line = header.offsetHeight + Math.min(innerHeight * .26, 210);
    let current = -1;
    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) current = index;
    });
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom && sections.at(-1)?.id === 'contacts') current = sections.length - 1;
    if (current === active) return;
    if (active >= 0) localLinks[active].removeAttribute('aria-current');
    if (current >= 0) localLinks[current].setAttribute('aria-current', 'location');
    active = current;
  }
  function queueSectionUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(updateSection);
  }
  window.addEventListener('scroll', queueSectionUpdate, { passive: true });
  window.addEventListener('resize', queueSectionUpdate);
  window.addEventListener('pageshow', queueSectionUpdate);
  queueSectionUpdate();
}

// Animate each block once. Text stays accessible when scripting or motion is disabled.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const appear = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (!target.matches(':focus-within, :target')) target.classList.add('entered');
      appear.unobserve(target);
    }
  });
  document.querySelectorAll([
    '.section-intro', '.case-feature', '.case-card', '.approach-lead', '.process article',
    '.timeline article', '.tools-title', '.tools-grid article', '.education', '.contact-top',
    '.case-body section', '.comparison', '.data-flow', '.next-case'
  ].join(',')).forEach(block => appear.observe(block));
}

// A ribbon of connected Bézier curves crosses the portrait below the face.
// Only the visible canvas is repainted. Movement eases toward the pointer.
function animateSignal(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const portrait = canvas.closest('.hero-art');
  const area = canvas.closest('section');
  const ambient = canvas.classList.contains('ambient');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let width = 0;
  let height = 0;
  let visible = true;
  let frame = 0;
  let lastTime = 0;
  let phase = 0;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let gradient;

  // Keep the brightest parts of the background ribbon in the outer margins.
  function drawBackground() {
    const lines = width < 600 ? 16 : 26;
    const drift = Math.sin(phase * .43) * .075;
    const lift = Math.cos(phase * .54) * .085;
    const pivot = .5 + Math.sin(phase * .33) * .07;
    context.strokeStyle = gradient;
    context.lineWidth = 1;
    for (let i = 0; i < lines; i++) {
      const t = i / (lines - 1);
      const bend = Math.sin(t * Math.PI + phase * .52) * .055;
      const waist = .46 + .08 * t + bend;
      context.beginPath();
      context.moveTo(-2, height * (.62 + .37 * t + drift));
      context.bezierCurveTo(
        width * .16, height * (1.12 - .55 * t + lift),
        width * (pivot - .21), height * (.08 + .58 * t + drift),
        width * pivot, height * waist
      );
      context.bezierCurveTo(
        width * (pivot + .21), height * (2 * waist - .08 - .58 * t - drift),
        width * .83, height * (.62 - .72 * t + lift),
        width + 2, height * (.08 + .36 * t - drift)
      );
      context.stroke();
    }
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    if (ambient) return drawBackground();
    const sway = Math.sin(phase * .82) * .032;
    const swell = Math.cos(phase * .65) * .045;
    const midpoint = .51 + .04 * Math.sin(phase * .52) + x * .04;
    const lines = width < 500 ? 23 : 32;
    const base = portrait ? .77 : .58;
    const spread = portrait ? 1 : 1.48;
    const offset = (value) => height * (base + value * spread + y * .025);
    context.strokeStyle = gradient;
    for (let n = 0; n < lines; n++) {
      const t = n / (lines - 1);
      const bend = Math.sin(t * Math.PI) * .06;
      const end = -.18 - t * .24 + sway;
      const crossing = .025 + t * .105 + sway * (1 - t);
      context.beginPath();
      context.moveTo(-2, offset(.09 + .24 * t));
      context.bezierCurveTo(
        width * .23, offset(-.31 + t * .2 + swell),
        width * .33, offset(.26 - t * .22 + bend),
        width * midpoint, offset(crossing)
      );
      context.bezierCurveTo(
        width * (midpoint + .21), offset(crossing - .27 + .34 * t - bend + swell),
        width * (.83 + x * .028), offset(.31 - t * .83 + sway),
        width * 1.04, offset(end)
      );
      context.globalAlpha = .28 + .36 * Math.pow(1 - t, 3) + .17 * Math.pow(t, 4);
      context.lineWidth = n === 0 || n === lines - 1 ? 1.4 : .85;
      context.stroke();
    }
    context.globalAlpha = 1;
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, ambient ? 1.5 : 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    gradient = context.createLinearGradient(0, 0, width, 0);
    if (ambient) {
      gradient.addColorStop(0, 'rgba(190,252,104,.34)');
      gradient.addColorStop(.18, 'rgba(164,237,103,.125)');
      gradient.addColorStop(.5, 'rgba(154,223,159,.046)');
      gradient.addColorStop(.82, 'rgba(111,225,199,.12)');
      gradient.addColorStop(1, 'rgba(149,252,179,.32)');
    } else {
      gradient.addColorStop(0, 'rgba(177,235,105,0)');
      gradient.addColorStop(.24, 'rgba(178,242,99,.63)');
      gradient.addColorStop(.52, 'rgba(204,255,140,.84)');
      gradient.addColorStop(.82, '#b8ff65');
      gradient.addColorStop(1, '#c6ff8c');
    }
    draw();
  }
  function tick(time) {
    frame = requestAnimationFrame(tick);
    if (time - lastTime < (ambient ? 32 : 15)) return;
    const elapsed = Math.min(time - lastTime, 60);
    lastTime = time;
    phase += elapsed * .001;
    const ease = 1 - Math.exp(-elapsed / 250);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      phase = x = y = 0;
      draw();
    } else if (visible && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  area?.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const bounds = area.getBoundingClientRect();
    targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    targetY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  });
  area?.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas);
  }
  resize();
  sync();
}
document.querySelectorAll('.signal, .ambient').forEach(animateSignal);
