# Speaking Club — website

Static site (RU / LV / EN) for Speaking Club, an English speaking school in Riga.
Hosted on GitHub Pages — no build step: `index.html` (main page), `about.html`, `events.html`, `faq.html`, `styles.css`, `i18n.js`, `app.js`.

## Edit
- **Contacts** (WhatsApp, phone, address): top of `app.js` → `CONFIG`. WhatsApp buttons stay hidden until a number is set.
- **Menu, header and footer** are repeated in all four pages: change them in each one.
- **Russian text**: directly in the HTML pages.
- **Latvian / English text**: `i18n.js`, same `data-i` key as in the HTML.
- **Photos**: replace the illustrations (see HTML comments) with `<img>` or `background-image`, put files in `img/`.

## Lesson clips
`img/clip-1.mp4` to `clip-4.mp4` (silent, about 1 MB each, with a `.jpg` still for each) are shown in "Inside a lesson". Keep new clips short and small, and strip location data from photos before adding them: this repository is public.

## Quiz (English)
Questions, hope screens and the WhatsApp message: `i18n.js` → `en.quiz` (`{n}` is the child's name, `*text*` is highlighted). Hope screens move on by themselves after a few seconds. The card has one fixed height so the page never jumps. Steps and logic: `app.js`.
Answers are not stored or sent anywhere; they only go into the WhatsApp message the parent sends.

## Age picker (RU / LV until the quiz is translated)
Ages 9–12 go to Kids, 13–17 to Teens. Days and times come from the schedule table in `index.html`, so edit them only there.
The WhatsApp messages parents send are `wa.msg` and `wa.slot` (`i18n.js`, all three languages).

## Draft mode
Open the site with `?draft` (e.g. `.../speakingclub/?draft`) to see yellow notes about content still to fill in.
Normal visitors don't see them.

The site is hidden from Google for now. When it is ready to be found, remove the `noindex` meta tag in all four pages.

## English first
Blocks marked `data-only="en"` (quiz, three membership tiers, individual lessons, lesson timeline, sibling discount, class languages, parent FAQs) only show in English until RU / LV texts are added.
Blocks marked `data-not="en"` (the age picker with group cards, the older FAQ questions) are the reverse: shown in RU / LV only.

## Picture for shared links

`img/share.jpg` (1200×630) is shown when a link is sent on WhatsApp and similar apps. Its full web address is written in the `og:image` line of all four pages: **change it there when the site moves to its own domain.**

## Before publishing

Run `python3 stamp.py`. It marks the styles and texts with a version, so visitors never see a new page with old translations.

## Section colours

Add `c-sun`, `c-sky`, `c-violet` or `c-blue` to a `<section>` to give it a full-width colour. Two neighbours should never share one.
