// Shared by every page: language, menu, erase, printing, install, offline.
import { apply, setLang, store, t } from './language';
import * as DB from './db';
import './motion';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
apply();
document.documentElement.classList.remove('wait');

document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-set-lang]');
  if (b) setLang(b.dataset.setLang);
});

// The menu opens from the header, or from More in the phone tab bar.
const menus = [...document.querySelectorAll<HTMLElement>('[data-menu]')], nav = $('#nav');
let opener = menus[0];
const setMenu = (open: boolean) => {
  menus.forEach(m => m.setAttribute('aria-expanded', String(open)));
  nav.classList.toggle('open', open);
  document.documentElement.classList.toggle('menu-open', open);
};
menus.forEach(m => m.addEventListener('click', () => { opener = m; setMenu(!nav.classList.contains('open')); if (nav.classList.contains('open') && m.closest('.tabbar')) nav.querySelector<HTMLElement>('.sheet-first')?.focus(); }));
document.addEventListener('click', e => { if (nav.classList.contains('open') && !(e.target as Element).closest('#nav, [data-menu], [data-set-lang]')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); opener.focus(); }
});

const erase = document.querySelector<HTMLDialogElement>('#erase');
if (erase) {
  const status = document.querySelector('#erase-status');
  let done = '';
  const show = (key: string) => { done = key; if (status) status.textContent = key ? t(key) : ''; };
  document.addEventListener('langchange', () => show(done));
  $('[data-erase-open]').addEventListener('click', () => { show(''); erase.showModal(); });
  $('[data-erase-no]').addEventListener('click', () => erase.close());
  $('[data-erase-yes]').addEventListener('click', async () => {
    try {
      await DB.clear();
      store.clear();
      show('erase.done');
      document.dispatchEvent(new Event('erased'));
    } catch { show('app.nodb'); }
    erase.close();
  });
}

document.querySelector('#print')?.addEventListener('click', () => window.print());

const install = document.querySelector<HTMLElement>('#install-btn');
if (install) {
  // Chrome and Edge only, so TypeScript does not know this event.
  let prompt: (Event & { prompt(): Promise<unknown> }) | undefined;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e as typeof prompt; install.hidden = false; });
  install.addEventListener('click', async () => { await prompt?.prompt(); install.hidden = true; });
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${document.body.dataset.base}sw.js`).catch(err => console.warn('Offline use is not available:', err));
}
