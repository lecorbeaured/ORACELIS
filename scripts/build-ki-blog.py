#!/usr/bin/env python3
"""Builds the 8 Nine Star Ki blog articles into blog/, using the existing article chrome.
Run from the repo root. Content lives in scripts/ki-blog/content_a.py and content_b.py."""
import json, re, sys, html, importlib.util, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://oracelis.app"
DATE = "2026-12-15"
DATE_HUMAN = "December 15, 2026"
OGIMG = BASE + "/nine-star-ki/og-ki.png"

def load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, "scripts", "ki-blog", name + ".py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

ARTICLES = load("content_a").A + load("content_b").B
SEO = json.load(open(os.path.join(ROOT, "scripts", "ki-blog", "seo.json")))
for _a in ARTICLES:
    _a["stitle"], _a["desc"] = SEO[_a["slug"]]
DATA = json.load(open(os.path.join(ROOT, "api", "_ki-data.json")))
TABLE = json.load(open(os.path.join(ROOT, "scripts", "ki-blog", "ki_table.json")))
SLUGS = {1: "1-white-water", 2: "2-black-earth", 3: "3-green-thunder", 4: "4-green-wind", 5: "5-yellow-earth", 6: "6-white-heaven", 7: "7-red-lake", 8: "8-white-mountain", 9: "9-purple-fire"}
T = {int(k): v for k, v in DATA["types"].items()}
YS = {int(k): v for k, v in DATA["yearStar"].items()}
esc = html.escape

# ---- chrome taken from an existing article so the blog stays consistent
src = open(os.path.join(ROOT, "blog", "personal-year-number-2027.html"), encoding="utf-8").read()
HEAD_PRE = src[: src.index("<title>")]
HEAD_POST = src[src.index('<script src="/js/consent.js">'): src.index("<main")]
FOOT = src[src.index("</main>") + len("</main>"):]

def link(n): return f'<a href="/nine-star-ki/{SLUGS[n]}/">{esc(T[n]["name"])}</a>'

# ---- generated blocks
def lookup():
    rows = {n: [] for n in range(1, 10)}
    for y, k in TABLE["table"]:
        if 1950 <= y <= 2010: rows[k].append(y)
    h = '<div class="table-wrap"><table><thead><tr><th>Ki number</th><th>Birth years (on or after Feb 4)</th></tr></thead><tbody>'
    for n in range(1, 10):
        h += f'<tr><td>{n} {link(n)}</td><td>{", ".join(map(str, rows[n]))}</td></tr>'
    return h + "</tbody></table></div>"

def compat():
    els = ["Water", "Wood", "Fire", "Earth", "Metal"]
    g, c = DATA["generates"], DATA["controls"]
    def rel(a, b):
        if a == b: return "Same"
        if g[b] == a: return "They support you"
        if g[a] == b: return "You support them"
        if c[b] == a: return "They pressure you"
        if c[a] == b: return "You pressure them"
        return "Neutral"
    nums = {e: ", ".join(str(n) for n in DATA["numbersByElement"][e]) for e in els}
    h = '<div class="table-wrap"><table><thead><tr><th>You \\ Other</th>' + "".join(f'<th>{e} ({nums[e]})</th>' for e in els) + '</tr></thead><tbody>'
    for a in els:
        h += f'<tr><td><strong>{a}</strong> ({nums[a]})</td>' + "".join(f'<td>{rel(a, b)}</td>' for b in els) + '</tr>'
    return h + "</tbody></table></div>"

def yearrel(n, star):
    mine = T[n]["element"]; ye = YS[star]["el"]; g, c = DATA["generates"], DATA["controls"]
    if mine == ye: k = "same"
    elif g[ye] == mine: k = "supports"
    elif g[mine] == ye: k = "drains"
    elif c[ye] == mine: k = "pressure"
    else: k = "mastery"
    return DATA["relation"][k]

def forecast_table():
    h = '<div class="table-wrap"><table><thead><tr><th>Your Ki number</th><th>2027 yearly star</th><th>Theme of your year</th></tr></thead><tbody>'
    for n in range(1, 10):
        s = TABLE["p27"][str(n)]
        h += f'<tr><td>{n} {link(n)}</td><td>{s} ({YS[s]["el"]})</td><td>{esc(YS[s]["title"])}</td></tr>'
    return h + "</tbody></table></div>"

def forecast27():
    h = ""
    for n in range(1, 10):
        s = TABLE["p27"][str(n)]; y = YS[s]
        h += f'<h3 id="ki-{n}">Ki {n} {esc(T[n]["name"])}: {esc(y["title"])}</h3>'
        h += f'<p>{esc(y["summary"])} {esc(yearrel(n, s))}</p>'
        h += '<p><strong>Opportunities:</strong> ' + esc("; ".join(x[0].lower() + x[1:] for x in y["opp"])) + '.</p>'
        h += '<p><strong>Watch for:</strong> ' + esc("; ".join(x[0].lower() + x[1:] for x in y["caution"])) + '.</p>'
        h += f'<p><strong>Advice:</strong> {esc(y["advice"])}</p>'
    return h

def career():
    h = ""
    for n in range(1, 10):
        t = T[n]
        h += f'<h3 id="ki-{n}">Ki {n} {esc(t["name"])}: {esc(t["tag"])}</h3>'
        h += f'<p><strong>Work:</strong> {esc(t["work"])}</p>'
        h += f'<p><strong>Money:</strong> {esc(t["money"])}</p>'
        h += '<p><strong>Strengths:</strong> ' + esc("; ".join(x[0].lower() + x[1:] for x in t["strengths"])) + '. <strong>Watch for:</strong> ' + esc("; ".join(x[0].lower() + x[1:] for x in t["challenges"])) + '.</p>'
        h += f'<p>Read the full {link(n)} profile.</p>'
    return h

BLOCKS = {"{{LOOKUP}}": lookup, "{{COMPAT}}": compat, "{{FORECAST_TABLE}}": forecast_table, "{{FORECAST27}}": forecast27, "{{CAREER}}": career}

def idify(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
def strip_tags(s): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()

def render(i, a):
    secs = []
    for h2, body in a["sections"]:
        for k, f in BLOCKS.items(): body = body.replace(k, f())
        secs.append((h2, body.strip()))
    url = f"{BASE}/blog/{a['slug']}.html"
    words = len(strip_tags(" ".join(b for _, b in secs) + " " + a["quick"]).split())
    faq = a["faq"]
    # schema
    art = {"@type": "Article", "@id": url + "#article", "headline": a["title"], "description": a["desc"],
           "image": {"@type": "ImageObject", "url": OGIMG}, "datePublished": DATE, "dateModified": DATE, "inLanguage": "en",
           "author": {"@type": "Organization", "name": "ORACELIS", "url": BASE + "/"},
           "publisher": {"@type": "Organization", "name": "ORACELIS", "url": BASE + "/", "logo": {"@type": "ImageObject", "url": BASE + "/icon-512.png"}},
           "mainEntityOfPage": {"@type": "WebPage", "@id": url}, "about": {"@type": "Thing", "name": "Nine Star Ki"},
           "articleSection": a["kicker"], "wordCount": words,
           "speakable": {"@type": "SpeakableSpecification", "cssSelector": [".quick-answer", ".faq"]}}
    faqs = {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": ans}} for q, ans in faq]}
    bc = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
        {"@type": "ListItem", "position": 2, "name": "Blog", "item": BASE + "/blog/"},
        {"@type": "ListItem", "position": 3, "name": a["title"], "item": url}]}
    graph = json.dumps({"@context": "https://schema.org", "@graph": [art, faqs, bc]}, ensure_ascii=False)
    t_short = a["stitle"]
    head = f'''<title>{esc(t_short)}</title>
  <meta name="description" content="{esc(a['desc'])}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="ORACELIS">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{esc(a['title'])}">
  <meta property="og:description" content="{esc(a['desc'])}">
  <meta property="og:image" content="{OGIMG}">
  <meta property="og:image:alt" content="Nine Star Ki number nine in gold on a dark indigo background">
  <meta property="article:published_time" content="{DATE}">
  <meta property="article:modified_time" content="{DATE}">
  <meta property="article:section" content="{esc(a['kicker'])}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{esc(a['title'])}">
  <meta name="twitter:description" content="{esc(a['desc'])}">
  <meta name="twitter:image" content="{OGIMG}">
  <meta name="twitter:image:alt" content="Nine Star Ki number nine in gold on a dark indigo background">
  <meta name="theme-color" content="#0a0a12">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=20261018c">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=20261018c">
  <link rel="icon" href="/favicon.ico?v=20261018c" sizes="48x48">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=20261018c">
  <link rel="stylesheet" href="/css/styles.css?v=20261023a">
  <link rel="stylesheet" href="/blog.css?v=20261216a">
  <script type="application/ld+json">
  {graph}
  </script>
  '''
    nav = f'''<nav class="article-toc" aria-label="In this article"><strong>In this article</strong><ol>''' + "".join(f'<li><a href="#{idify(h)}">{esc(h)}</a></li>' for h, _ in secs) + '<li><a href="#faq">Frequently asked questions</a></li></ol></nav>'
    body = f'''<main class="container blog-article">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">✦</span><a href="/blog/">Blog</a><span aria-hidden="true">✦</span><span>{esc(a['kicker'])}</span>
    </nav>
    <p class="article-kicker">{esc(a['kicker'])}</p>
    <h1>{esc(a['title'])}</h1>
    <p class="article-meta">{a['minutes']} min read · By ORACELIS · Updated <time datetime="{DATE}">{DATE_HUMAN}</time></p>
    <div class="article-body">
      <section class="quick-answer" aria-labelledby="qa"><h2 id="qa">Quick answer</h2><p>{esc(a['quick'])}</p></section>
      {nav}
'''
    for h2, b in secs:
        body += f'      <h2 id="{idify(h2)}">{esc(h2)}</h2>\n      {b}\n'
    body += '      <section class="faq" id="faq" aria-labelledby="faqh"><h2 id="faqh">Frequently asked questions</h2>\n'
    for q, ans in faq:
        body += f'        <h3>{esc(q)}</h3>\n        <p>{esc(ans)}</p>\n'
    body += '      </section>\n'
    body += '''      <aside class="reading-cta">
        <h3>Stop guessing how you work best</h3>
        <p>Generic advice ignores how you are built, so the same habits keep failing and the same year-end regrets keep returning. Your Ki number gives you a specific starting point. Find it free in under a minute, read a full sample of the paid Deep Dive to judge the depth yourself, then choose the report that fits.</p>
        <p><a class="btn btn-primary" href="/nine-star-ki/">Find my Ki number free</a></p>
        <p><a href="/nine-star-ki/sample-deep-dive-8-white-mountain.pdf">Read a sample Deep Dive (PDF)</a> · <a href="/nine-star-ki/#report">See the reports</a></p>
      </aside>
'''
    rel = [x for x in ARTICLES if x["slug"] in a["related"]]
    body += '      <section class="related" aria-labelledby="relh"><h2 id="relh">Keep reading</h2><div class="related-grid">\n'
    for r in rel:
        body += f'        <a class="blog-card" href="{r["slug"]}.html"><span class="blog-card-kicker">{esc(r["kicker"])}</span><h3>{esc(r["title"])}</h3><span class="blog-card-read">Read →</span></a>\n'
    body += '      </div></section>\n'
    body += '      <p class="disclaimer">Nine Star Ki is a traditional symbolic system offered for reflection and entertainment. It is not scientific, and it is not medical, financial, legal, or psychological advice.</p>\n    </div>\n'
    prev_a = ARTICLES[i - 1] if i > 0 else None
    next_a = ARTICLES[i + 1] if i < len(ARTICLES) - 1 else None
    body += '    <nav class="article-pager" aria-label="More articles">\n'
    body += (f'      <a class="pager-card" href="{prev_a["slug"]}.html"><span>← Previous article</span><strong>{esc(prev_a["title"])}</strong></a>\n' if prev_a else '      <a class="pager-card" href="/blog/"><span>← Back</span><strong>All articles</strong></a>\n')
    body += (f'      <a class="pager-card pager-next" href="{next_a["slug"]}.html"><span>Next article →</span><strong>{esc(next_a["title"])}</strong></a>\n' if next_a else '      <a class="pager-card pager-next" href="/nine-star-ki/"><span>Next →</span><strong>Find your Nine Star Ki number</strong></a>\n')
    body += '    </nav>\n  </main>'
    return HEAD_PRE + head + HEAD_POST + body + FOOT

def main():
    for i, a in enumerate(ARTICLES):
        out = render(i, a)
        if "—" in out or "–" in out: sys.exit("dash found in " + a["slug"])
        open(os.path.join(ROOT, "blog", a["slug"] + ".html"), "w", encoding="utf-8").write(out)
        print("wrote", a["slug"], len(out))

    # blog index: add a Nine Star Ki section before the existing grid
    p = os.path.join(ROOT, "blog", "index.html")
    ix = open(p, encoding="utf-8").read()
    ix = re.sub(r'\s*<section class="ki-guides".*?</section>', "", ix, flags=re.S)
    ix = re.sub(r'\s*<h2 class="blog-section-title">Numerology and astrology</h2>', "", ix)  # keep reruns idempotent
    cards = "".join(f'''
      <a class="blog-card" href="{a['slug']}.html"><span class="blog-card-kicker">{esc(a['kicker'])}</span><h2>{esc(a['title'])}</h2><p>{esc(a['desc'])}</p><span class="blog-card-read">Read →</span></a>''' for a in ARTICLES)
    sec = f'''
    <section class="ki-guides" aria-labelledby="kig"><h2 class="blog-section-title" id="kig">Nine Star Ki guides</h2>
    <p class="blog-section-lead">Find your number, learn your element, and plan your year. <a href="/nine-star-ki/">Open the free calculator</a>.</p>
    <div class="blog-grid">{cards}
    </div></section>
    <h2 class="blog-section-title">Numerology and astrology</h2>
'''
    ix = ix.replace('<div class="blog-grid">', sec + '    <div class="blog-grid">', 1)
    # collection schema
    ix = re.sub(r'\s*<script type="application/ld\+json" id="blog-ld">.*?</script>', "", ix, flags=re.S)
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "The Oracelis Journal", "url": BASE + "/blog/",
          "description": "Guides to Nine Star Ki, numerology, and astrology.",
          "hasPart": [{"@type": "Article", "headline": a["title"], "url": f"{BASE}/blog/{a['slug']}.html"} for a in ARTICLES]}
    ix = ix.replace('<script src="/js/consent.js">', f'<script type="application/ld+json" id="blog-ld">{json.dumps(ld, ensure_ascii=False)}</script>\n  <script src="/js/consent.js">', 1)
    ix = ix.replace('/blog.css?v=20261216a', '/blog.css?v=20261216a')
    open(p, "w", encoding="utf-8").write(ix)

    # sitemap
    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()
    for a in ARTICLES:
        loc = f"{BASE}/blog/{a['slug']}.html"
        if loc not in sm:
            sm = sm.replace("</urlset>", f"  <url><loc>{loc}</loc><lastmod>{DATE}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n</urlset>")
    sm = sm.replace("<loc>https://oracelis.app/blog/</loc>\n    <lastmod>2026-10-18</lastmod>", f"<loc>https://oracelis.app/blog/</loc>\n    <lastmod>{DATE}</lastmod>")
    open(sp, "w", encoding="utf-8").write(sm)

if __name__ == "__main__":
    main()
