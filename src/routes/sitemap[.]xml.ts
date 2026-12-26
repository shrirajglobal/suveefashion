import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";

import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { SITE_URL } from "@/lib/constants";
import { fetchSitemapContent } from "@/lib/public-content";

const BASE_URL = SITE_URL;

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // Public catalogue and blog pages; categories without products are left out.
        const content = await fetchSitemapContent();
        const add = (routeId: string, location: Parameters<typeof sitemapPathForLocation>[1]) => {
          const path = sitemapPathForLocation(router, location, routeId);
          if (path) entries.push({ path });
        };
        if (isSitemapRouteIncluded(router.routesById["/category/$slug"])) {
          for (const category of content.categories) {
            add("/category/$slug", router.buildLocation({ to: "/category/$slug", params: { slug: category.slug }, search: () => ({}), hash: "" }));
          }
        }
        if (isSitemapRouteIncluded(router.routesById["/product/$slug"])) {
          for (const path of content.productPaths) {
            add("/product/$slug", router.buildLocation({ to: "/product/$slug", params: { slug: path.slice("/product/".length) }, search: () => ({}), hash: "" }));
          }
        }
        if (isSitemapRouteIncluded(router.routesById["/blog/$slug"])) {
          for (const slug of content.postSlugs) {
            add("/blog/$slug", router.buildLocation({ to: "/blog/$slug", params: { slug }, search: () => ({}), hash: "" }));
          }
        }
        if (entries.length === 0) {
          return new Response("No pages are included in this sitemap.", { status: 404, headers: { "Cache-Control": "no-store" } });
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
