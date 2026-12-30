// No server: opens the visitor's own email app, or copies the text while no address is set.
import { feedbackEmail as email } from '../config';
import { lang, t } from './language';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
let status = '', error = false;
const draw = () => {
  $('#fb-send').textContent = t(email ? 'contact.send' : 'contact.copy');
  $('#fb-how').textContent = t(email ? 'contact.sendb' : 'contact.copyb');
  $('#fb-err').textContent = error ? t('contact.err') : '';
  $('#fb-status').textContent = status ? t(status) : '';
};
document.addEventListener('langchange', draw);
draw();
$('#feedback').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $<HTMLTextAreaElement>('#fb-msg').value.trim();
  error = !msg;
  status = '';
  $('#fb-msg').setAttribute('aria-invalid', String(error));
  if (error) { draw(); $('#fb-msg').focus(); return; }
  const kind = t('contact.' + $<HTMLInputElement>('[name=kind]:checked').value);
  const body = [`Hisaab: ${kind}`, $<HTMLInputElement>('#fb-where').value.trim(), `(${lang})`, '', msg].filter((x, i) => x || i === 3).join('\n');
  if (email) location.href = `mailto:${email}?subject=${encodeURIComponent('Hisaab: ' + kind)}&body=${encodeURIComponent(body)}`;
  else {
    try { await navigator.clipboard.writeText(body); status = 'contact.copied'; } catch { status = 'contact.copyfail'; }
  }
  draw();
});
