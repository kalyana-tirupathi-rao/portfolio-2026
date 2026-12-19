# ktrdata.in

Portfolio of Kalyana Tirupathi Rao, Azure Data Engineer. A static site built with [Eleventy](https://www.11ty.dev/) and deployed on Vercel. There is no client-side framework: the vanilla JavaScript only adds the interactions, and every piece of content can be read without it.

## Edit the content

All content is in `src/_data/`. Change a file, commit and push; the layout code never needs to change.

| File | What it holds |
| --- | --- |
| `site.json` | Name, role, employer, career start date, email, profile links, contact form endpoint, résumé PDF path |
| `projects.json` | Every project and its case study: problem, approach, result, limitations, demo, code, screenshot, chart |
| `experience.json` | `professional` jobs and `academic` internships, kept in separate lists |
| `skills.json` | Skill groups, and which jobs or projects are evidence for each skill |
| `certifications.json` | Credly badges and courses |
| `education.json`, `interests.json` | Degrees and research interests |
| `pipeline.json` | The text of the migration diagram in the hero |

Notes:

- **Experience duration** is worked out from `careerStart` in `site.json`, both at build time and again in the browser, so it never goes out of date.
- **A new project** goes in `projects.json` with a unique `slug`; its case-study page at `/projects/<slug>/` is created automatically. To show it as evidence for a skill, add it under `evidence` in `skills.json` too.
- **Screenshots** go in `src/assets/img/` as `<base>-<width>.webp` files, listed under the project's `image.widths`.
- **Résumé:** put the PDF in `src/assets/` and set `resumePdf` in `site.json`. The download button stays out while it is `null`.

## Commands

```sh
npm ci            # install
npm run serve     # local preview at http://localhost:8080
npm run build     # build into _site/
npm test          # build, then run the tests
npm run lint      # ESLint, plus HTML validation of _site/
```

## Contact form

The form posts to a Google Apps Script web app (`apps-script/Code.gs`), which emails each message to the script owner's Gmail with Reply-To set to the sender. Spam is filtered with a hidden honeypot field, a minimum fill time and rate limits, all without a third-party service, and no secrets are stored in this repository.

To deploy or update the script:

1. Paste `apps-script/Code.gs` into the Apps Script project and save.
2. Go to **Deploy → Manage deployments**, edit the existing deployment, choose **New version**, **Execute as: Me** and **Who has access: Anyone**.

Editing the existing deployment keeps the `/exec` URL in `site.json` the same. If the form cannot reach the script, visitors are shown the email address instead.

## Deploy

Vercel builds the site from `vercel.json` (`npm run build`, output `_site/`) on every push to `main`. The same file sets the security headers:

- a Content-Security-Policy that allows one inline script, the theme loader in `base.njk`, by its hash
- `nosniff`, a referrer policy, a permissions policy and frame blocking

If you change `src/_includes/partials/theme-init.js`, the tests print the new hash to put in `vercel.json`.
