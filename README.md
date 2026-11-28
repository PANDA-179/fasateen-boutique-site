# Fasateen Boutique

The site for Fasateen Boutique: evening and bridal gowns, private fittings booked on WhatsApp.
Live at https://panda-179.github.io/fasateen-boutique-site/ (GitHub Pages, deploys on every push to `main`).

Plain HTML, CSS and JavaScript. Nothing to build or install.

## Run it

```
python -m http.server 5781
```

Then open http://localhost:5781.

## Where things are

- `index.html` is the whole page.
- `assets/css/site.css` holds the styles: two colours (near-black `#120d0e` and gold `#c9a25e`) on a paper ground. Phone layout starts below 820px.
- `assets/js/data.js` holds the gowns and the WhatsApp number. Edit a gown's name or description here.
- `assets/js/i18n.js` holds every Arabic and English line on the page, keyed by the element it fills.
- `assets/js/site.js` runs the language switch, the gold thread, the moving collection strip, the fitting room with each gown's photos and full-screen viewer, and the booking form that writes the WhatsApp message.
- `assets/img` has each photo in two sizes: `-640.webp` and `-1200.webp`.

## Add a gown

1. Save its photos as `assets/img/dressNN-640.webp` and `dressNN-1200.webp`.
2. Add an entry to `DRESSES` in `data.js` with `cat: 'bridal'` or `'evening'`, its photo numbers, and the English and Arabic text.

The page sends nothing and stores nothing on a server. Only the language choice is kept, in the visitor's own browser.
