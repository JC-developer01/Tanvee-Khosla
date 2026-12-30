// The playful parts of the home page.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { t } from './language';
import { moving } from './motion';

gsap.registerPlugin(ScrollTrigger);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

// 1. Tap a snack: it flies to the page and is written down.
const MAX = 20;
let eaten: { name: string; price: number }[] = [];
const total = () => eaten.reduce((n, s) => n + s.price, 0);
const shown = { n: 0 };
function text() {
  $('#count').textContent = t(eaten.length === 0 ? 'home.c0' : eaten.length === 1 ? 'home.c1' : 'home.cn', { n: eaten.length });
  document.querySelectorAll<HTMLElement>('[data-snack]').forEach(b =>
    b.setAttribute('aria-label', t('home.addsnack', { what: t(`sample.${b.dataset.snack}`), n: b.dataset.price! })));
}
function write(name: string, price: number, icon: SVGElement) {
  if (eaten.length >= MAX) return;
  eaten.push({ name, price });
  $('#tally').append(icon);
  $('#again').hidden = false;
  $('#stage').classList.add('played');
  text();
  if (!moving()) { shown.n = total(); $('#total').textContent = `₹${shown.n}`; return; }
  gsap.from(icon, { scale: 0, rotation: -60, duration: .5, ease: 'back.out(2.500)' });
  gsap.fromTo('#page-card', { rotation: -2.5 }, { rotation: 0, duration: .7, ease: 'elastic.out(1.2, .4)' });
  gsap.to(shown, { n: total(), duration: .5, overwrite: true, onUpdate: () => { $('#total').textContent = `₹${Math.round(shown.n)}`; } });
}
document.querySelectorAll<HTMLButtonElement>('[data-snack]').forEach(b => b.addEventListener('click', () => {
  const art = b.querySelector('svg')!, icon = art.cloneNode(true) as SVGElement;
  const add = () => write(b.dataset.snack!, Number(b.dataset.price), icon);
  if (!moving()) return add();
  const from = art.getBoundingClientRect(), to = $('#page-card').getBoundingClientRect();
  const fly = art.cloneNode(true) as SVGElement;
  fly.classList.add('flying');
  Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px` });
  document.body.append(fly);
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
  gsap.timeline({ onComplete: () => { fly.remove(); add(); } })
    .to(fly, { x, duration: .55, ease: 'power1.inOut' }, 0)
    .to(fly, { y: Math.min(0, y) - 70, duration: .22, ease: 'power2.out' }, 0)
    .to(fly, { y, duration: .33, ease: 'power2.in' }, .22)
    .to(fly, { rotation: 300, scale: .45, duration: .55, ease: 'none' }, 0);
  gsap.fromTo(b, { scale: .7 }, { scale: 1, duration: .6, ease: 'elastic.out(1.1, .45)' });
}));
$('#again').addEventListener('click', () => {
  eaten = [];
  gsap.killTweensOf(shown);
  shown.n = 0;
  $('#total').textContent = '₹0';
  $('#tally').replaceChildren();
  $('#again').hidden = true;
  text();
  $('[data-snack]').focus();
});
document.addEventListener('langchange', text);
text();

// 2. One samosa becomes a month of samosas as you scroll.
let scene: gsap.Context | null = null;
function setStory() {
  scene?.revert(); // puts every caption and samosa back
  const section = $('#pattern');
  section.classList.toggle('scrolly', moving());
  if (moving()) scene = gsap.context(play);
}
function play() {
  const section = $('#pattern');
  const cells = gsap.utils.toArray<SVGElement>('.cal .art'), days = gsap.utils.toArray<HTMLElement>('.cal em');
  const caps = gsap.utils.toArray<HTMLElement>('.captions p'), sum = { n: 20 };
  const draw = () => { $('#meter').textContent = `₹${Math.round(sum.n / 20) * 20}`; };
  gsap.set(caps.slice(1), { autoAlpha: 0, y: 30 });
  const story = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: .4 } });
  story
    .fromTo(cells[0], { scale: 3, xPercent: 95, yPercent: 95, rotation: -12 }, { scale: 1, xPercent: 0, yPercent: 0, rotation: 0, duration: 1, ease: 'power2.inOut' }, .3)
    .from(days, { opacity: 0, duration: .5 }, .9)
    .to(caps[0], { autoAlpha: 0, y: -30, duration: .25 }, 1.1)
    .to(caps[1], { autoAlpha: 1, y: 0, duration: .25 }, 1.3)
    .from(cells.slice(1, 7), { scale: 0, rotation: -90, duration: .4, stagger: .12, ease: 'back.out(2)' }, 1.3)
    .to(sum, { n: 140, duration: 1, onUpdate: draw }, 1.3)
    .to(caps[1], { autoAlpha: 0, y: -30, duration: .25 }, 2.7)
    .to(caps[2], { autoAlpha: 1, y: 0, duration: .25 }, 2.9)
    .from(cells.slice(7), { scale: 0, rotation: -90, duration: .4, stagger: .06, ease: 'back.out(2)' }, 2.9)
    .to(sum, { n: 600, duration: 1.7, onUpdate: draw }, 2.9)
    .from('.pend', { autoAlpha: 0, y: 30, duration: .4 }, 4.6)
    .to({}, { duration: .5 });
}
setStory();
document.addEventListener('motionchange', setStory);
document.addEventListener('langchange', () => ScrollTrigger.refresh());
document.fonts.ready.then(() => ScrollTrigger.refresh());

// 3. Dots under the swipe rows on phones: show how many cards there are and which one is in view.
document.querySelectorAll<HTMLElement>('[data-swipe]').forEach(row => {
  const cards = [...row.children] as HTMLElement[], dots = document.createElement('div');
  dots.className = 'swipe-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.append(...cards.map(() => document.createElement('i')));
  row.after(dots);
  const mark = () => {
    const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4;
    const now = end ? cards.length - 1 : cards.reduce((best, c, i) => Math.abs(c.offsetLeft - cards[0].offsetLeft - row.scrollLeft) < Math.abs(cards[best].offsetLeft - cards[0].offsetLeft - row.scrollLeft) ? i : best, 0);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === now));
  };
  row.addEventListener('scroll', mark, { passive: true });
  mark();
});
