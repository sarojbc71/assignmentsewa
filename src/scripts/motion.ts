import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/* ---------- FAQ accordion (GSAP; replaces the Webflow interaction) ---------- */
const BLUE = 'rgb(2, 113, 173)', INK = 'rgb(0, 24, 37)', GRAY = 'rgb(119, 119, 119)', LINE = 'rgba(0, 24, 37, 0.1)';

function initFaq() {
  const items = $$('.faqs-item');
  const dur = reduced ? 0 : 0.45;
  const parts = (item: HTMLElement) => ({
    answer: $('.faqs-answer-wrap', item),
    icon: $('.faqs-icon', item),
    heading: $('.faqs-heading', item),
    head: $('.faqs-heading-wrap', item),
  });

  function setOpen(item: HTMLElement, open: boolean, instant = false) {
    const { answer, icon, heading, head } = parts(item);
    const d = instant ? 0 : dur;
    item.dataset.open = open ? '1' : '0';
    head?.setAttribute('aria-expanded', String(open));
    if (answer) gsap.to(answer, { height: open ? 'auto' : 0, opacity: open ? 1 : 0, duration: d, ease: 'power3.out', overwrite: true });
    if (icon) gsap.to(icon, { rotation: open ? 45 : 0, duration: d, ease: 'power3.out', overwrite: true });
    if (heading) gsap.to(heading, { color: open ? INK : GRAY, duration: d, overwrite: true });
    gsap.to(item, { borderBottomColor: open ? BLUE : LINE, duration: d, overwrite: true });
  }

  for (const item of items) {
    const { head } = parts(item);
    if (head) {
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', 'false');
      head.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(item, item.dataset.open !== '1'); }
      });
    }
    item.addEventListener('click', () => setOpen(item, item.dataset.open !== '1'));
  }

  // The first question starts open, so visitors see how the list works.
  if (items[0]) setOpen(items[0], true, true);
}

/* ---------- Burger icon turns into a cross while the menu is open ---------- */
function initBurger() {
  const btn = $('.nav-burger');
  const first = $('.nav-burger-line.first');
  const last = $('.nav-burger-line.last');
  if (!btn || !first || !last) return;
  const d = reduced ? 0 : 0.25;
  const sync = () => {
    const open = btn.classList.contains('w--open');
    gsap.to(first, { y: open ? 4 : 0, rotation: open ? -45 : 0, duration: d, ease: 'power2.out', overwrite: true });
    gsap.to(last, { y: open ? -4 : 0, rotation: open ? 45 : 0, duration: d, ease: 'power2.out', overwrite: true });
  };
  new MutationObserver(sync).observe(btn, { attributes: true, attributeFilter: ['class'] });
}

initFaq();
initBurger();

/* ---------- Smooth scroll ---------- */
if (!reduced) {
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Headings: masked lines that rise ---------- */
function split(el: HTMLElement, animate?: (lines: HTMLElement[]) => gsap.core.Animation) {
  const s = SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
    onSplit: animate ? (self) => animate(self.lines as HTMLElement[]) : undefined,
  });
  el.style.visibility = 'visible';
  return s;
}

function init() {
  if (reduced) return;

  // Hero: no loader, the page simply settles in.
  const hero = $('.hero-section');
  if (hero) {
    const h1 = $('h1.heading01', hero);
    gsap.from($$('.p_small', hero).slice(0, 1), { y: 12, opacity: 0, duration: 0.8, ease: 'expo.out', delay: 0.05 });
    if (h1) split(h1, (lines) => gsap.from(lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 0.15 }));
    gsap.from($$('.content-wrap48 > *', hero), { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.12, delay: 0.55 });
    gsap.from($$('.hero-img-item', hero), { y: 28, opacity: 0, scale: 0.95, duration: 1.1, ease: 'expo.out', stagger: 0.12, delay: 0.35 });
  }

  // Section headings.
  for (const h of $$('h2.heading02, h2.heading03')) {
    split(h, (lines) =>
      gsap.from(lines, {
        yPercent: 105, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true },
      }),
    );
  }
  // Any other top-level heading (for example on the terms page).
  for (const h of $$('h1.heading01')) if (!hero?.contains(h)) split(h);

  // Cards and items rise in one after another.
  const groups: [string, string][] = [
    ['.service-block-grid', '.service-card'],
    ['.stats-grid-block', '.stats-grid-item'],
    ['.country-block', '.nation-item'],
    ['.why-us-block', '.why-us-card'],
    ['.pq-grid', '.pq-card'],
    ['.faqs-wrapper', '.faqs-item'],
  ];
  for (const [box, item] of groups) {
    const wrap = $(box);
    if (!wrap) continue;
    gsap.from($$(item, wrap), {
      y: 36, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: wrap, start: 'top 85%', once: true },
    });
  }

  // The line behind the process steps draws itself as the section scrolls through the screen.
  const line = $('.process-line-inner');
  const process = $('#process');
  if (line && process) {
    gsap.set(line, { transformOrigin: '0 50%', scaleX: 0 });
    ScrollTrigger.create({
      trigger: process, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => gsap.set(line, { scaleX: Math.min(1, Math.max(0, (self.progress - 0.325) / 0.25)) }),
    });
  }

  // Lazy images change the page height, so measure again once everything has loaded.
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

// Wait for the web fonts so the lines split where they will finally wrap.
(document.fonts?.ready ?? Promise.resolve()).then(init, init);
