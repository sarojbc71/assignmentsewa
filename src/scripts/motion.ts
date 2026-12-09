import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/* ---------- First FAQ opens once the page is ready ---------- */
// The accordion is driven by a Webflow interaction on click, so open it the same way a visitor would.
let faqDone = false;
function openFirstFaq() {
  if (faqDone) return;
  faqDone = true;
  const item = $('.faqs-item');
  if (!item) return;
  const answer = $('.faqs-answer-wrap', item);
  const isOpen = () => !!answer && answer.getBoundingClientRect().height > 2;
  if (isOpen()) return;
  item.click();
  // If the interaction was not ready yet and nothing opened, click once more.
  setTimeout(() => { if (!isOpen()) item.click(); }, 900);
}
const wf = ((window as any).Webflow ||= []);
wf.push(() => setTimeout(openFirstFaq, 400));
window.addEventListener('load', () => setTimeout(openFirstFaq, 1800));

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

  // Lazy images change the page height, so measure again once everything has loaded.
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

// Wait for the web fonts so the lines split where they will finally wrap.
(document.fonts?.ready ?? Promise.resolve()).then(init, init);
