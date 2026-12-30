// The diary itself.
import * as DB from './db';
import { chosen, lang, setLang, store, t } from './language';
import * as L from './logic';
import type { Entry, Period, Range } from './logic';

type Kind = Entry['type'];
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const field = (s: string) => $<HTMLInputElement>(s);

const CATS: Record<Kind, string[]> = {
  out: ['snacks', 'food', 'travel', 'study', 'bills', 'health', 'stock', 'clothes', 'fun', 'other'],
  in: ['pocket', 'wages', 'sales', 'gift', 'had', 'other'],
};
const ICON: Record<string, string> = {
  snacks: '<path d="M12 4 3 19h18z"/><path d="M9 14l1.500-2M13 16l1.500-2"/>',
  food: '<path d="M4 9h16l-1.500 11h-13z"/><path d="M8 9l3-5M16 9l-3-5M10 13v4M14 13v4"/>',
  travel: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M7 17v3M17 17v3M8 14h.01M16 14h.01"/>',
  study: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  bills: '<path d="M3 11l9-7 9 7M6 9v11h12V9M10 20v-6h4v6"/>',
  health: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  stock: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',
  clothes: '<path d="M8 4 3 8l2 4 2-1v9h10v-9l2 1 2-4-5-4c-1 2-7 2-8 0z"/>',
  fun: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
  other: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  pocket: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3M16 13.500h.01"/>',
  wages: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/><path d="M6 12h.01M18 12h.01"/>',
  sales: '<path d="M4 10l1-6h14l1 6M4 10c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M6 12v8h12v-8"/>',
  gift: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C7 9 7 4 9.500 4S12 9 12 9s0-5 2.500-5S17 9 12 9"/>',
  had: '<path d="M6 9h12l1 9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 9V6h8v3M8 6V4h8v2"/>',
};
const TIPS = ['snacks', 'travel', 'fun', 'clothes'];

let entries: Entry[] = [], period: Period = 'week', offset = 0;
let editing: Entry | null = null, type: Kind = 'out';
let undo: (() => void) | null = null, toastTimer: number | undefined;

// Small helpers
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const icon = (c: string) => { const s = el('span', 'ico'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<svg viewBox="0 0 24 24">${ICON[c] || ICON.other}</svg>`; return s; };
const locale = () => lang + '-IN';
const month = () => lang === 'hi' ? 'long' : 'short'; // Hindi short months print as “दिस॰”
const rupees = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const day = (k: string, opt: Intl.DateTimeFormatOptions) => L.fromKey(k).toLocaleDateString(locale(), opt);

// Screens
const show = (id: string) => ['setup', 'example', 'diary'].forEach(s => { $('#' + s).hidden = s !== id; });
function start() {
  if (entries.length || store.get('started')) { show('diary'); render(); }
  else show(chosen ? 'example' : 'setup');
}
const begin = () => { store.set('started', '1'); show('diary'); render(); };
$('#setup-next').addEventListener('click', () => { setLang(lang); show('example'); $('#example h1').scrollIntoView({ block: 'center' }); });
$('#ex-skip').addEventListener('click', begin);
$('#ex-go').addEventListener('click', () => { begin(); openEntry('out'); });

function periodName(r: Range) {
  if (period === 'month') return day(r.start, { month: 'long', year: 'numeric' });
  if (period === 'day') return day(r.start, { weekday: 'long', day: 'numeric', month: 'long' });
  return `${day(r.start, { day: 'numeric', month: month() })} – ${day(r.end, { day: 'numeric', month: month() })}`;
}

function render() {
  const r = L.range(period, offset), list = L.within(entries, r), sums = L.totals(list), all = L.totals(entries);
  $('#left').textContent = rupees(all.left);
  $('#minus').hidden = all.left >= 0;
  document.querySelectorAll<HTMLElement>('[data-period]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.period === period)));
  $('#when').textContent = periodName(r);
  $<HTMLButtonElement>('#next').disabled = offset >= 0;
  $('#sum-in').textContent = rupees(sums.in);
  $('#sum-out').textContent = rupees(sums.out);

  const cats = L.byCategory(list);
  $('#where').hidden = !list.length;
  $('#bars-empty').hidden = cats.length > 0;
  $('#bars').replaceChildren(...cats.map(c => {
    const li = el('li'), bar = el('span', 'bar'), fill = el('i'), name = el('span', 'name');
    name.append(t('cat.' + c.category), el('small', '', t(c.count === 1 ? 'app.times_one' : 'app.times_other', { n: c.count })));
    bar.append(fill);
    fill.style.width = Math.max(1, c.total / cats[0].total * 100) + '%';
    li.append(icon(c.category), name, el('b', '', rupees(c.total)), bar);
    return li;
  }));

  renderReview(r, cats);

  $('#empty').hidden = list.length > 0;
  const box = $('#entries');
  box.replaceChildren();
  let last = '';
  L.newestFirst(list).forEach(e => {
    if (e.date !== last) { box.append(el('h4', 'dayline', day(e.date, { weekday: 'short', day: 'numeric', month: month() }))); last = e.date; }
    const b = el('button', 'line ' + e.type), what = el('span', 'what', e.note || t('cat.' + e.category));
    b.type = 'button';
    if (e.note) what.append(el('small', '', t('cat.' + e.category)));
    b.append(icon(e.category), what, el('span', 'sum', (e.type === 'in' ? '+' : '−') + rupees(e.amount)));
    b.append(el('span', 'vh', `${t(e.type === 'in' ? 'app.came' : 'app.went')}. ${t('app.edit')}`));
    b.addEventListener('click', () => openEntry(e.type, e));
    box.append(b);
  });
}

// Look back at the week: top three, one small change.
function renderReview(r: Range, cats: ReturnType<typeof L.byCategory>) {
  const box = $('#review-body');
  $('#review').hidden = period !== 'week' || !cats.length;
  if ($('#review').hidden) return;
  let picks: Record<string, string> = {};
  try { picks = JSON.parse(store.get('changes') ?? '{}') || {}; } catch { /* start fresh */ }
  const save = (v: string | null) => { if (v) picks[r.start] = v; else delete picks[r.start]; store.set('changes', JSON.stringify(picks)); render(); };
  box.replaceChildren();
  if (picks[r.start]) {
    const again = el('button', 'btn text', t('app.reset'));
    again.type = 'button';
    again.addEventListener('click', () => { save(null); $('#review button').focus(); });
    box.append(el('p', 'chosen', t('app.chosen', { change: t('tip.' + picks[r.start]) })), again);
    return;
  }
  const top = cats.slice(0, 3);
  const names = new Intl.ListFormat(locale(), { type: 'conjunction' }).format(top.map(c => t('cat.' + c.category)));
  const tips = el('div', 'tips');
  [...top.map(c => c.category).filter(c => TIPS.includes(c)), 'save', 'same'].forEach(k => {
    const b = el('button', '', t('tip.' + k));
    b.type = 'button';
    b.addEventListener('click', () => { save(k); $('#review button').focus(); });
    tips.append(b);
  });
  box.append(el('p', '', t('app.reviewb', { list: names })), tips);
}

document.querySelectorAll<HTMLElement>('[data-period]').forEach(b => b.addEventListener('click', () => { period = b.dataset.period as Period; offset = 0; render(); }));
$('#prev').addEventListener('click', () => { offset--; render(); });
$('#next').addEventListener('click', () => { offset++; render(); });

// Adding and editing
const dialog = $<HTMLDialogElement>('#entry'), form = $('#entry-form');
let errorKey = '';
const setError = (key: string) => {
  errorKey = key;
  $('#amount-err').textContent = key ? t(key) : '';
  $('#amount').setAttribute('aria-invalid', String(key === 'app.err'));
  $('#date').setAttribute('aria-invalid', String(key === 'app.errdate'));
};
function entryText() {
  $('#entry-h').textContent = t(type === 'in' ? 'app.in' : 'app.out');
  $('#cat-legend').textContent = t(type === 'in' ? 'app.catin' : 'app.catout');
  setError(errorKey);
}
function openEntry(kind: Kind, entry: Entry | null = null) {
  type = kind;
  editing = entry;
  errorKey = '';
  dialog.classList.toggle('in', kind === 'in');
  $('#cats').replaceChildren(...CATS[kind].map(c => {
    const label = el('label'), input = el('input'), name = el('span', '', t('cat.' + c));
    Object.assign(input, { type: 'radio', name: 'cat', value: c, checked: entry?.category === c });
    name.dataset.i18n = 'cat.' + c;
    label.append(input, icon(c), name);
    return label;
  }));
  const now = new Date();
  // Adding while looking at an earlier day: use that day.
  const shown = period === 'day' && offset < 0 ? L.range('day', offset).start : L.dateKey(now);
  field('#amount').value = entry ? String(entry.amount) : '';
  field('#note').value = entry?.note || '';
  field('#date').value = entry?.date || shown;
  field('#date').max = L.dateKey(now);
  field('#time').value = entry?.time || L.timeKey(now);
  $('#entry-delete').hidden = !entry;
  entryText();
  dialog.showModal();
  $('.entry-body').scrollTop = 0;
  $('#amount').focus();
}
$('#entry-close').addEventListener('click', () => dialog.close());
document.querySelectorAll<HTMLElement>('[data-add]').forEach(b => b.addEventListener('click', () => openEntry(b.dataset.add as Kind)));

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const broken = (err: unknown) => { console.error(err); $('#nodb').hidden = false; $('#nodb').scrollIntoView({ block: 'center' }); };

form.addEventListener('submit', async e => {
  e.preventDefault();
  const amount = L.parseAmount(field('#amount').value), date = field('#date').value;
  if (amount === null) { setError('app.err'); $('#amount').focus(); return; }
  if (!date || date > L.dateKey(new Date())) { setError('app.errdate'); $('#date').focus(); return; }
  const entry: Entry = {
    id: editing?.id || newId(), type, amount, date,
    category: form.querySelector<HTMLInputElement>('[name=cat]:checked')?.value || 'other',
    note: field('#note').value.trim(), time: field('#time').value || '00:00',
  };
  // Close first, so a double tap on Save cannot write the entry twice.
  dialog.close();
  try {
    await DB.put(entry);
    entries = entries.filter(x => x.id !== entry.id).concat(entry);
    // Show the entry straight away, even if it belongs to another period.
    const r = L.range(period, offset);
    if (date < r.start || date > r.end) { period = 'month'; offset = monthOffset(date); }
    render();
    toast(() => t('app.saved', { left: rupees(L.totals(entries).left) }));
    navigator.storage?.persist?.().catch(() => {});
  } catch (err) { broken(err); }
});
const monthOffset = (k: string) => { const n = new Date(), d = L.fromKey(k); return (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth(); };

$('#entry-delete').addEventListener('click', async () => {
  if (!editing) return;
  const gone = editing;
  dialog.close();
  try {
    await DB.remove(gone.id);
    entries = entries.filter(x => x.id !== gone.id);
    render();
    toast(() => t('app.deleted'), async () => {
      try { await DB.put(gone); entries.push(gone); render(); } catch (err) { broken(err); }
    });
  } catch (err) { broken(err); }
});

// Messages
let toastText: (() => string) | null = null;
function toast(text: () => string, onUndo: (() => void) | null = null) {
  const box = $('#toast'), b = $('#toast button');
  clearTimeout(toastTimer);
  toastText = text;
  undo = onUndo;
  box.hidden = false;
  $('#toast span').textContent = text();
  b.hidden = !onUndo;
  toastTimer = window.setTimeout(() => { box.hidden = true; toastText = null; }, onUndo ? 10000 : 4500);
}
$('#toast button').addEventListener('click', () => { $('#toast').hidden = true; undo?.(); undo = null; });

// Records
$('#download').addEventListener('click', () => {
  if (!entries.length) { toast(() => t('app.nodl')); return; }
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([L.csv(entries, t)], { type: 'text/csv;charset=utf-8' }));
  a.download = `hisaab-${L.dateKey(new Date())}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
});
document.addEventListener('erased', () => {
  entries = []; undo = null; period = 'week'; offset = 0;
  render();
  toast(() => t('erase.done'));
});

document.addEventListener('langchange', () => {
  if (!$('#diary').hidden) render();
  if (dialog.open) entryText();
  if (toastText) $('#toast span').textContent = toastText();
});
// Coming back later: the day may have changed, or another tab may have added entries.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || $('#diary').hidden) return;
  try { entries = await DB.all(); render(); } catch (err) { broken(err); }
});

DB.all().then(list => { entries = list; start(); }, err => { start(); broken(err); });
