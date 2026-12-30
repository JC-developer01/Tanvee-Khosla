// The example week, shared by the home page and the printable sheet.
import type { Key } from '../i18n';
import week from './sample-week.json';

type Row = [day: string, what: string, type: 'in' | 'out', amount: number, snack: boolean];
export const rows = (week as Row[]).map(([day, what, type, amount, snack]) => ({ day: `day.${day}` as Key, what: what as Key, type, amount, snack }));
const total = (keep: (r: (typeof rows)[number]) => boolean) => rows.filter(keep).reduce((n, r) => n + r.amount, 0);
export const sample = { in: total(r => r.type === 'in'), out: total(r => r.type === 'out'), snacks: total(r => r.snack) };
