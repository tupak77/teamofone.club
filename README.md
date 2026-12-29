# teamofone.club

Static landing page for Team of One. No build step: plain HTML, CSS and JS, deployed on Vercel.

- `index.html`: the home page (styles and script inline). The Whop plan ID appears in the buy links and in `mount()`.
- `v1.html`: the previous home page, kept as a backup. It uses `site.css` and `app.js`. To go back, copy it over `index.html` and remove its `noindex` tag.
- `terms.html`, `privacy.html`: legal pages, styled by `site.css`
- `fonts/`: self-hosted fonts and their licences
- `vercel.json`: clean URLs and headers
