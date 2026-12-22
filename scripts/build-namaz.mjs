// Turns content/namaz-book.html into public/data/namaz.json for the phone app (the website renders the same HTML directly).
// Output: { title, sections: [{ id, t, lines: [{ k: 'ar' | 'ur', x }] }] }. Nothing is rewritten, only the tags are removed.
import fs from 'node:fs';
import path from 'node:path';

const html = fs.readFileSync('content/namaz-book.html', 'utf8');
const toc = JSON.parse(fs.readFileSync('content/namaz-toc.json', 'utf8'));
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const ARABIC_LETTERS = /[؀-ۿݐ-ݿࢠ-ࣿ]/g;
const URDU_ONLY = /[ٹڈڑںھہےۓگپچژکی]/; // letters Arabic does not use: a line holding them is Urdu

function linesOf(chunk) {
  const text = chunk
    .replace(/<\/(div|p|tr|li|h\d|section)>|<br\s*\/?>|<\/t[dh]>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decode(text).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const parts = html.split(/<h2 id="([^"]+)">([^<]*)<\/h2>/);
const sections = [];
for (let i = 1; i < parts.length; i += 3) {
  const id = parts[i];
  const title = decode(parts[i + 1]);
  const lines = linesOf(parts[i + 2]).map((x) => {
    const ar = (x.match(ARABIC_LETTERS) || []).length;
    const latinOrDigits = x.replace(ARABIC_LETTERS, '').replace(/[\s\d«»()،۔.:\-–—﴿﴾ﷺ٠-٩۰-۹]/g, '').length;
    return { k: ar > 6 && !URDU_ONLY.test(x) && latinOrDigits === 0 ? 'ar' : 'ur', x };
  });
  sections.push({ id, t: title, lines });
}
const out = { title: 'نماز کی کتاب', toc: toc.map((x) => x.id), sections };
fs.mkdirSync('public/data', { recursive: true });
fs.writeFileSync(path.join('public/data', 'namaz.json'), JSON.stringify(out));
console.log('namaz book:', sections.length, 'sections,', sections.reduce((n, s) => n + s.lines.length, 0), 'lines');
