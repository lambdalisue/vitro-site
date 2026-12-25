# vitro-site

The landing page and the documentation of [vitro](https://github.com/lambdalisue/vitro) at [vitro.lambdalisue.com](https://vitro.lambdalisue.com), built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

## Where the text lives

The documentation is not written here. `documents.mjs` lists the pages and, for each, the file of the vitro repository it comes from, or the section of its `README.md`. A build writes them to `src/content/docs/docs/`, which Git ignores, with links between documents led to their pages. To change a page, change its source in vitro. A source that was renamed or removed stops the build, and so does a link to a file that is not there.

Only the landing page (`src/pages/index.astro`) and the privacy page have text of their own. The landing page's table of what has been run comes from vitro's `README.md` too.

## Publishing

`.github/workflows/site.yml` publishes `main` to GitHub Pages with the documents of vitro's latest release, so what is not released yet is not described. It also runs every day, to pick up a new release; run it by hand to have one at once. When a release moved a document, the build fails until `documents.mjs` follows, and what is published stays as it was.

GitHub stops the daily run after 60 days without a commit here, and says so by mail.

## Development

Node.js 24 is enough.

```sh
npm ci
npm run dev      # follows changes to the documents as well
npm run ci       # what the workflow runs: tests, type check, build, link check
npm run preview  # serve dist/
```

The documents are read from a checkout of vitro beside this one, `../vitro`. `VITRO_SOURCE=<path>` names another, and `VITRO_RELEASE=<tag>` the release it holds.

## Visits

`src/components/Analytics.astro` holds the ID of the Google Tag Manager container, which the sites under lambdalisue.com share, and is part of every page. It loads nothing from the development server, or while the ID is empty. When what is measured changes, change `src/content/docs/privacy.md` with it.

## Pictures

The logo files in `src/assets/` are cut from vitro's `docs/images/`. `public/social.png` is `scripts/social.html` pictured at 1200x630.

The pictures in `src/assets/screen/` are `vitro screenshot` of a throwaway Windows guest, taken after the commands `src/components/Screen.astro` shows. Take them all again when those change: the positions are pixels of the picture. Give the guest a plain desktop first, since its own wallpaper is somebody's photograph and its taskbar shows the weather where you are.
