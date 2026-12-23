#!/usr/bin/env python3
"""Run before every publish: python3 stamp.py   (needs node, to read the texts)
Builds the pages from _pages/ and i18n.js:
  /ru/, /lv/, /en/     one full page per language, so Google and AI assistants can read each one
  /, /about.html ...   send visitors to their language (link > last choice > browser > Russian)
  sitemap.xml, robots.txt
Also writes a content version (?v=...) on styles.css, i18n.js and app.js,
so a browser can never mix a new page with an old saved copy of the texts."""
import hashlib, html, json, pathlib, re, subprocess
here = pathlib.Path(__file__).resolve().parent
SITE = "https://speakingclub.lv"
LANGS = ("ru", "lv", "en")
PAGES = ("index", "about", "events", "faq")

T = json.loads(subprocess.run(["node", "-e", "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.I18N))",
                               str(here / "i18n.js")], check=True, capture_output=True, text=True).stdout)
app = (here / "app.js").read_text(encoding="utf-8")
WA = re.search(r'whatsapp: "(\d*)"', app)[1]
PHONE = re.search(r'phone: "([^"]*)"', app)[1]
VER = {n: hashlib.sha256((here / n).read_bytes()).hexdigest()[:8] for n in ("styles.css", "i18n.js", "app.js")}

for time in set(re.findall(r'time: "([^"]+)"', app)):   # the FAQ repeats the times from CONFIG.groups
    for l in LANGS:
        assert time in T[l]["a18"], "FAQ answer a18 (%s) does not mention %s" % (l, time)

HEAD = """<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{script}<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
{alternates}
<meta name="theme-color" content="#fbf7f0">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Speaking Club">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="{locale}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="https://speakingclub.lv/img/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speaking Club: English for kids and teens in Riga">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/unbounded@5/500.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/unbounded@5/700.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/400.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/600.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/800.css">
<link rel="stylesheet" href="/styles.css?v={css}">
<script>document.documentElement.classList.remove('no-js');if(/[?&]draft\\b/.test(location.search))document.documentElement.classList.add('draft')</script>{extra}"""

# keeps the real source of the visit (e.g. Instagram) when "/" has just passed the visitor on
UMAMI = """
<script>
(function(){var r="";try{r=sessionStorage.getItem("sc-ref")||"";sessionStorage.removeItem("sc-ref")}catch(e){}
window.scSend=function(type,p){if(r&&p){p.referrer=r;r=""}return p}})();
</script>
<script defer src="https://cloud.umami.is/script.js" data-website-id="18f2feef-60bf-485e-857f-d2669f78e7c9" data-domains="speakingclub.lv" data-before-send="scSend"></script>"""

GO = """<script>
(function(){var d=document,q=location.search,s="";
try{s=localStorage.getItem("sc-lang")||"";if(d.referrer&&d.referrer.indexOf(location.origin+"/")!==0)sessionStorage.setItem("sc-ref",d.referrer)}catch(e){}
var n=(navigator.language||"").slice(0,2),m=(q.match(/[?&]lang=(ru|lv|en)\\b/)||[])[1];
var l=m||(/^(ru|lv|en)$/.test(s)?s:n==="lv"||n==="en"?n:"ru");
q=q.replace(/([?&])lang=\\w*&?/,"$1").replace(/[?&]$/,"");
d.documentElement.style.visibility="hidden";
location.replace("/"+l+"/%s"+q+location.hash)})();
</script>
"""

def path(page): return "" if page == "index" else page + ".html"
def url(l, page): return "%s/%s/%s" % (SITE, l, path(page))

def business(l):
    data = {"@context": "https://schema.org", "@type": "LocalBusiness", "@id": SITE + "/#club", "name": "Speaking Club",
            "description": T[l]["seo"]["index"]["d"], "url": url(l, "index"), "telephone": PHONE.replace(" ", ""),
            "image": SITE + "/img/share.jpg", "priceRange": "€80–190 / month", "areaServed": "Riga",
            "founder": {"@type": "Person", "name": "Samuel Garas"}, "sameAs": ["https://instagram.com/speakingclub.lv"],
            "address": {"@type": "PostalAddress", "streetAddress": "Krišjāņa Barona iela 88", "postalCode": "LV-1001",
                        "addressLocality": "Riga", "addressCountry": "LV"},
            "geo": {"@type": "GeoCoordinates", "latitude": 56.95799, "longitude": 24.13665}}
    return '\n<script type="application/ld+json">\n%s\n</script>' % json.dumps(data, ensure_ascii=False)

def build(page, l, root=False):
    s = (here / "_pages" / (page + ".html")).read_text(encoding="utf-8")
    seo = {k: html.escape(v) for k, v in T[l]["seo"][page].items()}
    alternates = "\n".join('<link rel="alternate" hreflang="%s" href="%s">' % (h, url(x, page)) for h, x in
                           [(x, x) for x in LANGS] + [("x-default", "en")])
    head = HEAD.format(t=seo["t"], d=seo["d"], url=url(l, page), alternates=alternates, css=VER["styles.css"],
                       locale={"ru": "ru_RU", "lv": "lv_LV", "en": "en_GB"}[l], script=GO % path(page) if root else "",
                       extra=(business(l) if page == "index" else "") + ("" if root else UMAMI))
    lang = '<nav class="lang" id="lang" aria-label="Language">\n        %s\n      </nav>' % "".join(
        '<a data-l="%s" href="/%s/%s" hreflang="%s"%s>%s</a>' % (x, x, path(page), x, ' aria-current="true"' if x == l else "", x.upper()) for x in LANGS)
    s = s.replace("{{l}}", l).replace("{{head}}", head).replace("{{lang}}", lang)
    s = re.sub(r'(<[^>]* data-i="([^"]+)"[^>]*>)', lambda m: m[1] + T[l][m[2]], s)
    s = re.sub(r'(<[^>]* data-cfg="phone"[^>]*>)', lambda m: m[1] + PHONE, s)
    if WA: s = s.replace('href="#" data-wa', 'href="https://wa.me/%s" data-wa' % WA)
    for n in ("i18n.js", "app.js"): s = s.replace('src="/%s"' % n, 'src="/%s?v=%s"' % (n, VER[n]))
    if root: s = re.sub(r'href="(?:\./)?((?:(?:about|events|faq)\.html)?(?:#quiz)?)"', lambda m: 'href="/%s/%s"' % (l, m[1]), s)
    assert "{{" not in s, page
    return "<!-- built by stamp.py: edit _pages/ and i18n.js instead -->\n".join(s.split("\n", 1)[i] + ("\n" if i == 0 else "") for i in (0, 1))

for page in PAGES:
    for l in LANGS:
        (here / l).mkdir(exist_ok=True)
        (here / l / (page + ".html")).write_text(build(page, l), encoding="utf-8")
    (here / (page + ".html")).write_text(build(page, "en", root=True), encoding="utf-8")

(here / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "".join(
    "<url><loc>%s</loc>%s</url>\n" % (url(l, p), "".join('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (x, url(x, p)) for x in LANGS))
    for p in PAGES for l in LANGS) + "</urlset>\n", encoding="utf-8")
(here / "robots.txt").write_text("User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % SITE, encoding="utf-8")
print("built")
