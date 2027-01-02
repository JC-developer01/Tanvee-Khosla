// After each build: checks the translations, then writes sw.js, which keeps the site working without internet.
import type { AstroIntegration } from 'astro';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

type Text = Record<string, string>;
const src = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

function checkText() {
  const load = (f: string): Text => JSON.parse(readFileSync(src(`i18n/${f}`), 'utf8'));
  const en = load('en.json');
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  const problems: string[] = [];
  for (const f of readdirSync(src('i18n')).filter(f => f.endsWith('.json'))) {
    const t = load(f);
    for (const k of new Set([...Object.keys(en), ...Object.keys(t)])) {
      if (!(k in t)) problems.push(`${f} is missing "${k}"`);
      else if (!(k in en)) problems.push(`${f} has unknown key "${k}"`);
      else if (holes(t[k]) !== holes(en[k])) problems.push(`${f} "${k}" has different {placeholders}`);
      else if (!t[k] !== !en[k]) problems.push(`"${k}" is filled in for one language only`);
    }
  }
  if (problems.length) throw new Error('Translations need fixing:\n- ' + problems.join('\n- '));
}

export default function offline(): AstroIntegration {
  return {
    name: 'hisaab-offline',
    hooks: {
      'astro:build:start': checkText,
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = readdirSync(out, { recursive: true, withFileTypes: true })
          .filter(e => e.isFile())
          .map(e => join(e.parentPath, e.name).slice(out.length).replaceAll('\\', '/').replace(/^\//, ''))
          .sort();
        const worker = readFileSync(src('sw.js'), 'utf8');
        const hash = createHash('sha256').update(worker);
        for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
        const version = hash.digest('hex').slice(0, 12);
        // Some hosts answer 404.html with an error status, which would stop the worker from installing.
        const keep = files.filter(f => f !== '404.html' && !/\.(txt|jpg)$/.test(f));
        writeFileSync(join(out, 'sw.js'), worker.replace('/*VERSION*/', version).replace('/*FILES*/[]', () => JSON.stringify(keep)));
        logger.info(`${keep.length} files available offline, version ${version}`);
      },
    },
  };
}
