// Every main page must link to all tools from its top menu, and tool pages must carry the "More from ORACELIS" cards.
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const tools = ['/planetary-hours', '/electional-astrology', '/nine-star-ki/'];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const pages = ['index.html', 'planetary-hours.html', 'electional-astrology.html', 'nine-star-ki/index.html', 'nine-star-ki/thanks/index.html',
  ...fs.readdirSync(path.join(root, 'nine-star-ki')).filter(d => /^\d-/.test(d)).map(d => `nine-star-ki/${d}/index.html`)];
let n = 0;
for (const p of pages) {
  const s = read(p);
  const head = s.slice(0, s.indexOf('<main') > 0 ? s.indexOf('<main') : s.indexOf('</header>') + 9);
  const navArea = s.slice(s.search(/<header|<nav[^>]*aria-label="Main"/));
  for (const t of tools) {
    assert.ok(new RegExp(`href="(https://oracelis\\.app)?${t.replace(/\//g, '\\/')}"`).test(navArea.slice(0, 1500)), `${p}: top menu is missing ${t}`);
    n++;
  }
  if (p !== 'index.html') assert.ok(s.includes('class="more"') && s.includes('More from ORACELIS'), `${p}: missing More from ORACELIS cards`);
}
const blogs = fs.readdirSync(path.join(root, 'blog')).filter(f => f.endsWith('.html'));
for (const f of blogs) {
  const s = read('blog/' + f), h = s.slice(s.indexOf('<header class="blog-nav"'), s.indexOf('</header>'));
  for (const t of tools) { assert.ok(h.includes(`href="${t}"`), `blog/${f}: header missing ${t}`); n++; }
}
console.log(`nav ok: ${pages.length} pages + ${blogs.length} blog posts, ${n} menu link checks`);
