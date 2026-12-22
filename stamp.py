#!/usr/bin/env python3
"""Run before every publish: python3 stamp.py
Writes a content version (?v=...) on styles.css, i18n.js and app.js in all pages,
so a browser can never mix a new page with an old saved copy of the texts."""
import hashlib, pathlib, re
here = pathlib.Path(__file__).parent
for page in sorted(here.glob("*.html")):
    text = page.read_text(encoding="utf-8")
    for name in ("styles.css", "i18n.js", "app.js"):
        v = hashlib.sha256((here / name).read_bytes()).hexdigest()[:8]
        text, n = re.subn(r'"%s(\?v=\w+)?"' % re.escape(name), '"%s?v=%s"' % (name, v), text)
        assert n == 1, (page.name, name, n)
    page.write_text(text, encoding="utf-8")
print("stamped")
