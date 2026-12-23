# Speaking Club — website

Static site (RU / LV / EN) for Speaking Club, an English speaking club in Riga.
Live at https://speakingclub.lv (domain at NIC.LV, name in the `CNAME` file). Hosted on GitHub Pages.

## How it is built
Edit the sources, then run `python3 stamp.py` (needs node). Never edit the built pages: they are overwritten.
- **Sources**: `_pages/` (page layout, no texts), `i18n.js` (all texts), `app.js`, `styles.css`.
- **Built**: `ru/`, `lv/`, `en/` (one full page per language, so Google and AI assistants can read each one), the pages in the main folder (they only send visitors to their language), `sitemap.xml`, `robots.txt`.
- **Language choice on `/`**: `?lang=lv` in the link, then the visitor's last choice, then the browser language, otherwise Russian.

## Edit
- **Contacts** (WhatsApp, phone, address): top of `app.js` → `CONFIG`. WhatsApp buttons stay hidden until a number is set.
- **Menu, header and footer** are repeated in all four files in `_pages/`: change them in each one.
- **Texts**: `i18n.js`, under `ru`, `lv` or `en`, same `data-i` key as in `_pages/`.
- **Titles and descriptions shown in Google**: `seo` in `i18n.js`.
- **Photos**: replace the illustrations (see HTML comments) with `<img>` or `background-image`, put files in `img/`.

## Lesson clips
`img/clip-1.mp4` to `clip-4.mp4` (silent, about 1 MB each, with a `.jpg` still for each) are shown in "Inside a lesson". Keep new clips short and small, and strip location data from photos before adding them: this repository is public.

## Quiz
Questions, hope screens and the WhatsApp message: `i18n.js` → `quiz` (one block each for `lv`, `en`, `ru`; keep the same number and order of answers in all three) (`{n}` is the child's name, `*text*` is highlighted). Hope screens move on by themselves after a few seconds. The card has one fixed height so the page never jumps. Steps and logic: `app.js`.
Answers are not stored or sent anywhere; they only go into the WhatsApp message the parent sends.

## Groups and messages
Ages 9–12 go to Kids, 13–17 to Teens. Days and times are in `CONFIG.groups` at the top of `app.js`, and the FAQ answer `a18` in `i18n.js` repeats them (`stamp.py` stops if the times differ; check the days yourself).
The WhatsApp messages parents send are `wa.*` and `quiz.msg` in `i18n.js`.

## Draft mode
Open the site with `?draft` (e.g. `.../speakingclub/?draft`) to see yellow notes about content still to fill in.
Normal visitors don't see them.

## Picture for shared links

`img/share.jpg` (1200×630) is shown when a link is sent on WhatsApp and similar apps. Its full web address is in `stamp.py`, with the rest of the page head; change it there if the domain ever changes.

## Before publishing

Run `python3 stamp.py`. It builds the pages and marks the styles and texts with a version, so visitors never see a new page with old translations.

## Section colours

Add `c-sun`, `c-sky` or `c-violet` to a `<section>` to give it a full-width colour. Two neighbours should never share one.

## Visitor numbers

Umami (https://cloud.umami.is) counts visits on speakingclub.lv only, not local copies. The script tag is in `stamp.py`.
`app.js` also counts: `Quiz started`, `Quiz finished`, `WhatsApp tap`, `Instagram tap`, each with the site language. Names and quiz answers are never sent.
