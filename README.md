# Refocus — Next.js + Sanity

Rebuild of the Refocus The Brain Hub website on Next.js (App Router) with an embedded Sanity Studio.

- Site: `npm run dev` → http://localhost:3000
- Studio: http://localhost:3000/studio
- Build: `npm run build` (fails without `SANITY_API_READ_TOKEN`)

See `CLAUDE.md` for the architecture rules and `.env.example` for the environment variables.

## Deploying on Vercel

1. Import this repo as a new Vercel project (framework: Next.js).
2. Environment variables: `NEXT_PUBLIC_SANITY_PROJECT_ID=3wnr044z`, `NEXT_PUBLIC_SANITY_DATASET=production`, `SANITY_API_READ_TOKEN` (a **Viewer** token from sanity.io/manage → API → Tokens), `SANITY_REVALIDATE_SECRET` (any long random string), `NEXT_PUBLIC_SITE_URL`.
3. In sanity.io/manage → API → CORS origins, add the Vercel URL and `http://localhost:3000`, both **with credentials**, so the embedded Studio can sign in.
4. In sanity.io/manage → API → Webhooks, add `https://<your-domain>/api/revalidate` (create/update/delete, projection `{_type}`, secret = `SANITY_REVALIDATE_SECRET`).
