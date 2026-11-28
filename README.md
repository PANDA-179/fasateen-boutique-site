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
- `assets/css/site.css` holds the styles. They are written for phones first; wide screens start at 900px.
- `assets/js/data.js` holds the gowns, the WhatsApp number and every English and Arabic text. Edit a name, a description or a line of copy here.
- `assets/js/site.js` runs the language switch, the gown cards and sheet, the fitting list and the booking form that writes the WhatsApp message.
- `assets/img` has each photo in two sizes: `-640.webp` and `-1200.webp`.

## Add a gown

1. Save its photos as `assets/img/dressNN-640.webp` and `dressNN-1200.webp`.
2. Add an entry to `DRESSES` in `data.js` with `cat: 'bridal'` or `'evening'`, its photo numbers, and the English and Arabic text.

The page sends nothing and stores nothing on a server. The language choice and the chosen gowns stay in the visitor's own browser.
