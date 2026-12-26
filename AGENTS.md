# Architecture
- Keep React Router for interactive pages; generate public-only initial HTML and the XML sitemap through the Vite public-search plugin so search readers receive content without changing account flows.
- Read build-time catalogue and blog data with the existing session-free publishable connection, never service credentials or price columns; fail generation on denied reads rather than widening permissions.
- Bound generated public pages below hosting output limits and omit synthetic lastmod values; refresh public snapshots from live public reads on production builds.
