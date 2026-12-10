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

/* ---------- Text split into lines that rise ---------- */
// The text is split into lines only while it animates. As soon as the animation ends the split is
// reverted, so the element holds its original text again: screen readers and search engines read it
// as one sentence, not as a stack of separate lines.
function split(el: HTMLElement, animate: (lines: HTMLElement[]) => gsap.core.Animation) {
  SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
    onSplit: (self) => {
      const anim = animate(self.lines as HTMLElement[]);
      anim.eventCallback('onComplete', () => requestAnimationFrame(() => self.revert()));
      return anim;
    },
  });
  el.style.visibility = 'visible';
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

  // Everything below plays when it scrolls into view, once. It waits for the browser to report the
  // element on screen (IntersectionObserver), not for positions measured at load: lazy images below
  // the fold have no height yet then, which made every section look "in view" and play straight away.
  const EASE = 'power3.out';
  const shown = new WeakSet<Element>();
  const waiting = new Map<Element, () => void>();
  const io = (pct: number) =>
    new IntersectionObserver((entries, obs) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        obs.unobserve(e.target);
        shown.add(e.target);
        waiting.get(e.target)?.();
        waiting.delete(e.target);
      }
    }, { rootMargin: `0px 0px -${pct}% 0px` });
  const observers = new Map<number, IntersectionObserver>();
  // Play `anim` when `trigger` comes `pct`% above the bottom of the screen. If it was already shown
  // (a line re-split on resize), jump straight to the end.
  function onView(trigger: Element, anim: gsap.core.Animation, pct = 12) {
    if (shown.has(trigger)) { anim.progress(1); return anim; }
    anim.pause(0);
    waiting.set(trigger, () => anim.play());
    if (!observers.has(pct)) observers.set(pct, io(pct));
    observers.get(pct)!.observe(trigger);
    return anim;
  }
  const reveal = (targets: HTMLElement[], trigger: Element, vars: gsap.TweenVars = {}, pct = 12) =>
    targets.length &&
    onView(trigger, gsap.from(targets, {
      y: 20, opacity: 0, duration: 0.8, ease: EASE, stagger: 0.08, clearProps: 'opacity,transform',
      ...vars,
    }), pct);

  // Section headings: lines rise out of a mask.
  for (const h of $$('h2.heading02, h2.heading03')) {
    split(h, (lines) =>
      onView(h, gsap.from(lines, { yPercent: 100, duration: 0.9, ease: EASE, stagger: 0.07 })),
    );
  }
  // Any other top-level heading (for example on the terms page).
  for (const h of $$('h1.heading01')) if (!hero?.contains(h)) h.style.visibility = 'visible';

  // Cards and items, one after another. These containers are also skipped by the text reveal below.
  const groups: [string, string][] = [
    ['.service-block-grid', '.service-card'],
    ['.stats-grid-block', '.stats-grid-item'],
    ['.country-block', '.nation-item'],
    ['.why-us-block', '.why-us-card'],
    ['.process-grid-block', '.process-step-block'],
    ['.pq-grid', '.pq-card'],
    ['.faqs-wrapper', '.faqs-item'],
    ['.footer-link-group', '.footer-link-item'],
  ];
  const ITEMS = groups.map(([, item]) => item).concat('.reviews-slider', '.hero-section', '.legal-page-section', '.footer-top-block > .flex-col32').join(', ');
  for (const [box, item] of groups) {
    const wrap = $(box);
    if (wrap) reveal($$(item, wrap), wrap, { y: 24 }, 15);
  }
  // The testimonial slider moves its own slides, so it fades in as one piece.
  const slider = $('.reviews-slider');
  if (slider) reveal([slider], slider, { y: 24 });

  // Small labels above headings fade up just ahead of the heading.
  for (const label of $$('.p_small')) {
    if (label.closest(ITEMS) || !label.parentElement?.querySelector(':scope > h2, :scope > div > h2')) continue;
    reveal([label], label, { y: 10, duration: 0.7 });
  }

  // Intro paragraphs split into lines that drift up softly.
  for (const para of $$('section p')) {
    if (para.closest(ITEMS) || para.hidden) continue;
    split(para, (lines) =>
      onView(para, gsap.from(lines, { yPercent: 100, opacity: 0, duration: 0.8, ease: EASE, stagger: 0.06, delay: 0.1 }), 10),
    );
  }

  // Buttons under the text come in last.
  for (const btns of $$('section .btn-wrap')) {
    if (btns.closest(ITEMS)) continue;
    reveal($$(':scope > *', btns), btns, { y: 14, delay: 0.2 });
  }

  // Footer brand block.
  const brand = $('.footer-top-block > .flex-col32');
  if (brand) reveal([brand], brand, { y: 16 });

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
