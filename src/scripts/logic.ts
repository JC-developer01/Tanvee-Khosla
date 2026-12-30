// Pure calculations: no screen, no storage. Tested by tests/logic.test.ts.
export interface Entry { id: string; type: 'in' | 'out'; amount: number; category: string; note: string; date: string; time: string }
export type Period = 'day' | 'week' | 'month';
export interface Range { start: string; end: string }

const pad = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const timeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Accepts 20, 45.50, 1,200, ₹20 and Hindi digits. Returns rupees, or null.
export function parseAmount(input: string): number | null {
  const s = String(input).replace(/[०-९]/g, c => String(c.charCodeAt(0) - 0x966)).replace(/[₹,\s]/g, '');
  if (!/^(\d{1,8}(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// Add in paise, so 0.1 + 0.2 stays 0.3.
const sum = (list: Entry[]) => list.reduce((p, e) => p + Math.round(e.amount * 100), 0) / 100;
export const totals = (list: Entry[]) => {
  const i = sum(list.filter(e => e.type === 'in')), o = sum(list.filter(e => e.type === 'out'));
  return { in: i, out: o, left: Math.round((i - o) * 100) / 100 };
};

// First and last day of a day, week (from Monday) or month. offset -1 is the one before.
export function range(kind: Period, offset: number, now = new Date()): Range {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  if (kind === 'month') return { start: dateKey(new Date(y, m + offset, 1)), end: dateKey(new Date(y, m + offset + 1, 0)) };
  if (kind === 'week') {
    const mon = d - (now.getDay() + 6) % 7 + offset * 7;
    return { start: dateKey(new Date(y, m, mon)), end: dateKey(new Date(y, m, mon + 6)) };
  }
  const k = dateKey(new Date(y, m, d + offset));
  return { start: k, end: k };
}
export const within = (list: Entry[], r: Range) => list.filter(e => e.date >= r.start && e.date <= r.end);

// Spending by category, biggest first.
export function byCategory(list: Entry[]) {
  const groups = new Map<string, Entry[]>();
  list.filter(e => e.type === 'out').forEach(e => groups.set(e.category, [...(groups.get(e.category) || []), e]));
  return [...groups].map(([category, es]) => ({ category, total: sum(es), count: es.length }))
    .sort((a, b) => b.total - a.total || b.count - a.count);
}

export const newestFirst = (list: Entry[]) => [...list].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.id.localeCompare(a.id));

export function csv(list: Entry[], t: (key: string) => string) {
  // A leading = + - @ would run as a formula in a spreadsheet, so make it plain text.
  const q = (v: string | number) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows: (string | number)[][] = [['date', 'time', 'type', 'category', 'amount', 'note'].map(k => t('csv.' + k))];
  newestFirst(list).reverse().forEach(e => rows.push([e.date, e.time, t(e.type === 'in' ? 'app.came' : 'app.went'), t('cat.' + e.category), e.amount, e.note]));
  return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
}
