import { createFileRoute, notFound } from "@tanstack/react-router";
import BlogPost from "@/pages/BlogPost";
import NotFound from "@/pages/NotFound";
import { fetchPostPage } from "@/lib/public-content";

export const Route = createFileRoute("/blog/$slug")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    const page = await fetchPostPage(params.slug);
    if (!page) throw notFound();
    return page;
  },
  component: () => <BlogPost {...Route.useLoaderData()} />,
  notFoundComponent: NotFound,
});
