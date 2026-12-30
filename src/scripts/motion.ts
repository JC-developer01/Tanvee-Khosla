// Decides whether things move: the device setting, or the Pause animations button.
import { store, t } from './language';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let choice = store.get('motion');
export const moving = () => (choice ? choice === 'on' : !calm.matches);

const button = document.querySelector<HTMLElement>('#motion')!;
function draw() {
  root.classList.toggle('still', !moving());
  root.classList.toggle('moving', moving());
  button.textContent = t(moving() ? 'motion.stop' : 'motion.go');
}
function change() { draw(); document.dispatchEvent(new Event('motionchange')); }
button.addEventListener('click', () => { choice = moving() ? 'off' : 'on'; store.set('motion', choice); change(); });
calm.addEventListener('change', change);
document.addEventListener('langchange', draw);
draw();

// Slide in on the way down; run looping scenes only while they are on screen.
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12%' });
document.querySelectorAll('[data-reveal]').forEach(el => seen.observe(el));
const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)));
document.querySelectorAll('[data-live]').forEach(el => live.observe(el));
