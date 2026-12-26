# Architecture
- TanStack Start with file routes in src/routes; page components stay in src/pages and import navigation from src/lib/router-compat — public pages must be server-rendered with their own metadata, real 404s and 301 redirects.
- Public catalogue and blog reads go through src/lib/public-content.ts with the publishable key and never request price columns; fail on denied reads rather than widening permissions.
- The sitemap is the server route src/routes/sitemap[.]xml.ts built from route staticData.sitemap decisions plus live public reads; omit synthetic lastmod values.
