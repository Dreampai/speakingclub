# Speaking Club — website

Static one-page site (RU / LV / EN) for Speaking Club, an English speaking school in Riga.
Hosted on GitHub Pages — no build step, just `index.html`, `styles.css`, `i18n.js`, `app.js`.

## Edit
- **Contacts** (WhatsApp, phone, address): top of `app.js` → `CONFIG`. WhatsApp buttons stay hidden until a number is set.
- **Russian text**: directly in `index.html`.
- **Latvian / English text**: `i18n.js`, same `data-i` key as in the HTML.
- **Photos**: replace the illustrations (see HTML comments) with `<img>` or `background-image`, put files in `img/`.

## Draft mode
Open the site with `?draft` (e.g. `.../speakingclub/?draft`) to see yellow notes about content still to fill in,
plus the hidden Reviews section. Normal visitors don't see them.

When the real address, phone and reviews are in, remove the `noindex` meta tag in `index.html`.

## English first
Blocks marked `data-only="en"` in `index.html` (individual lessons, sibling discount, class languages, parent FAQs) only show in English until RU / LV texts are added.
