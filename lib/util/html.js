// lib/util/html.js
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

class Html { constructor(s) { this.s = s; } toString() { return this.s; } }

const ser = (v) => v == null || v === false
  ? ''
  : Array.isArray(v)
    ? v.map(ser).join('')
    : v instanceof Html
      ? v.s
      : esc(v);

export const html = (str, ...v) =>
  new Html(str.reduce((a, s, i) => a + s + (i < v.length ? ser(v[i]) : ''), ''));

export const raw = (s) => new Html(String(s));