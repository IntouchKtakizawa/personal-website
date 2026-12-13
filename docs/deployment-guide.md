# Deployment guide

The site deploys to Vercel as a static build. Nothing runs on a server: no
functions, no environment variables, no secrets.

## Settings (`vercel.json`)

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Install | `npm ci` |
| Build | `npm run build` (typecheck, client build, SSR build, prerender) |
| Output | `dist` |
| Caching | `/assets/*` immutable for one year (hashed); `/images/*` for one week |
| Headers | `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` |

Node 20 or newer is required (the toolchain targets current Node).

## Release flow

The v2 site on `main` stays live until v3 has been reviewed.

1. Work happens on `feat/portfolio-3-immersive`. The v2 site is tagged
   `v2-static` locally for comparison and rollback.
2. Check locally:
   ```sh
   npm ci
   npm run build
   npm test                 # unit + parity (parity needs the build and the v2-static tag)
   npx playwright install chromium webkit   # once
   npm run test:e2e
   npm run preview          # http://localhost:4173
   ```
3. Push the branch. Vercel builds a **preview deployment** for it automatically.
   Review that preview on a phone and a desktop.
4. Merge into `main` only after review. Vercel then deploys production.

## Rollback

- **Vercel:** promote the previous production deployment in the dashboard. It
  takes effect immediately and needs no rebuild.
- **Git:** `git revert` the merge commit on `main`. The v2 source is also
  preserved at the `v2-static` tag. That tag is local until someone pushes it.

## After a deploy

- Open `/`, `/?mode=brief` and `/?quality=static`.
- Check the social card with a link preview tool (the image is `/images/og.jpg`).
- If anything changed, update `sitemap.xml` `<lastmod>`.

## GitHub Pages mirror

The same commit is also published to
https://intouchktakizawa.github.io/personal-website/ by
`.github/workflows/pages.yml` (Pages source: GitHub Actions). That copy is
served from a subpath, so the workflow builds with
`BASE_PATH=/personal-website/`, and every file from `public/` is referenced
through `asset()` (`src/utils/asset.ts`), never with a bare leading `/`.
Canonical and Open Graph URLs still point to kentalabs.vercel.app.

To test the subpath build locally:

```bash
BASE_PATH=/personal-website/ npm run build
```

Then serve a folder that contains `dist` renamed to `personal-website/`,
and open `/personal-website/`.
