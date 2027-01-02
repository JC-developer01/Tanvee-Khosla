# Hisaab · हिसाब

A simple money diary in Hindi and English: a website that explains the idea, plus the app itself. Entries stay on the user's own device.

**Built with** Astro (static pages and components), TypeScript, GSAP (home page animation), plain CSS, IndexedDB for entries and a service worker for offline use.

## Run it

Needs Node 22.18 or newer.

    npm install        # once
    npm run dev        # work on it, with live updates
    npm run build      # check types and translations, then build into dist/
    npm run preview    # view the finished build, including offline use
    npm test           # check the calculations

## Put it online

There is no server and no database, so any static host works.

- **Render:** choose New > Blueprint and pick this repository. `render.yaml` holds all the settings, and each push to `main` updates the site.
- **Netlify or Vercel:** import the repository. Build command `npm run build`, output folder `dist`.
- **GitHub Pages:** publish the `dist` folder. If the address ends in a repository name, set `base` in `astro.config.mjs`.

## Where things are

| To change | Edit |
| --- | --- |
| Any wording | `src/i18n/en.json` and `src/i18n/hi.json` |
| Feedback email address | `src/config.ts`; until it is set, the form copies the message instead |
| Results of the pocket money test | `story.r1`, `story.r2`, `story.r3` in both language files; the section appears once they are filled in |
| Example week (printable sheet) | `src/data/sample-week.json` |
| Pages | `src/pages/` |
| Header, menu and footer | `src/layouts/Base.astro` |
| Shared pieces | `src/components/` |
| Colours and layout | `src/styles/`: `global.css` (basics and app), `site.css` (figures, page headers, motion), `home.css`, `phone.css` (phones only: tab bar, swipe rows) |
| Figures and snack drawings | `src/components/Figure.astro` and `Art.astro` |
| Home page animation | `src/scripts/home.ts`; `motion.ts` handles the Pause animations button |
| The diary app | `src/scripts/app.ts`; totals and dates are in `logic.ts`, storage in `db.ts` |
| Offline use | `src/sw.js` and `src/integrations/offline.ts` |

## Add a language

1. Copy `src/i18n/en.json` to, for example, `pa.json`, and have a native speaker translate it.
2. Add it to `src/i18n/index.ts` and add its button in `src/components/LangSwitch.astro`.
3. Add the matching Noto Sans font to `src/styles/fonts/` and `src/styles/global.css`.
4. Add `week-pa.jpg` and `add-pa.jpg` screenshots to `public/img/`.

## Before launch

- [ ] A native Hindi speaker checks every screen
- [ ] App name and domain confirmed, and `site` set in `astro.config.mjs`
- [ ] Feedback email set (use a shared address, not a personal one)
- [ ] Pocket money test results added
- [ ] Testing with users, supervised by a parent or teacher

Fonts: Noto Sans, SIL Open Font License (`src/styles/fonts/OFL-LICENSE.txt`).
