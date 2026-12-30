// The chosen language, and swapping the text on the page.
import { text, type Key, type Lang } from '../i18n';

export const store = {
  get(k: string) { try { return localStorage.getItem('hisaab.' + k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem('hisaab.' + k, v); } catch { /* private window */ } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('hisaab.')).forEach(k => localStorage.removeItem(k)); } catch { /* private window */ } },
};

const isLang = (l: string | null | undefined): l is Lang => l != null && Object.hasOwn(text, l);
const saved = store.get('lang');
const guess: Lang = navigator.languages.some(l => /^hi\b/i.test(l)) ? 'hi' : 'en';
export let lang: Lang = isLang(saved) ? saved : guess;
export let chosen = isLang(saved);

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const s = text[lang][key as Key] ?? text.en[key as Key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export function apply() {
  const each = (s: string, f: (el: HTMLElement) => void) => document.querySelectorAll<HTMLElement>(s).forEach(f);
  document.documentElement.lang = lang;
  each('[data-i18n]', el => { el.textContent = t(el.dataset.i18n!, el.dataset.i18nTitle ? { title: t(el.dataset.i18nTitle) } : {}); });
  each('[data-i18n-attr]', el => el.dataset.i18nAttr!.split(';').forEach(p => { const [a, k] = p.split(':'); el.setAttribute(a, t(k)); }));
  each('[data-lang-src]', el => { (el as HTMLImageElement).src = el.dataset.langSrc!.replace('{lang}', lang); });
  each('[data-set-lang]', b => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
}

export function setLang(next: string | undefined) {
  if (!isLang(next)) return;
  lang = next;
  chosen = true;
  store.set('lang', next);
  apply();
  document.dispatchEvent(new Event('langchange'));
}
