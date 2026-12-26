import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import ProductDetail from "@/pages/ProductDetail";
import NotFound from "@/pages/NotFound";
import { fetchProductPage } from "@/lib/public-content";
import { productPath } from "@/lib/public-catalogue";

export const Route = createFileRoute("/product/$slug")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    const page = await fetchProductPage(params.slug);
    if (!page) throw notFound();
    const current = productPath(page.product).slice("/product/".length);
    if (current !== params.slug) throw redirect({ to: "/product/$slug", params: { slug: current }, statusCode: 301 });
    return page;
  },
  component: () => <ProductDetail {...Route.useLoaderData()} />,
  notFoundComponent: NotFound,
});
