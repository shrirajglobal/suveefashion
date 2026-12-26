import { createFileRoute, notFound } from "@tanstack/react-router";
import CategoryDetail from "@/pages/CategoryDetail";
import NotFound from "@/pages/NotFound";
import { fetchCategoryPage } from "@/lib/public-content";

// A category with no products is not listed and answers as a missing page until products are added.
export const Route = createFileRoute("/category/$slug")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    const page = await fetchCategoryPage(params.slug);
    if (!page) throw notFound();
    return page;
  },
  component: () => <CategoryDetail {...Route.useLoaderData()} />,
  notFoundComponent: NotFound,
});
