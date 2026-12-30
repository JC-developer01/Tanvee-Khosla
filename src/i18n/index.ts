import en from './en.json';
import hi from './hi.json';

export type Key = keyof typeof en;
export type Lang = 'en' | 'hi';
/** Every language must have every key: `npm run check` reports a missing one. */
export const text: Record<Lang, Record<Key, string>> = { en, hi };
export { en };

/** Attributes in English plus the note the browser needs to translate them: tr('alt:home.alt1') */
export function tr(spec: string): Record<string, string> {
  const pairs = spec.split(';').map(p => p.split(':') as [string, Key]);
  return { 'data-i18n-attr': spec, ...Object.fromEntries(pairs.map(([attr, key]) => [attr, en[key]])) };
}
