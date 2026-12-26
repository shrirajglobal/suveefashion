import { createFileRoute } from "@tanstack/react-router";
import Blog from "@/pages/Blog";
import { fetchPostSummaries } from "@/lib/public-content";

export const Route = createFileRoute("/blog/")({
  staticData: { sitemap: true },
  loader: async () => ({ posts: await fetchPostSummaries() }),
  component: () => <Blog posts={Route.useLoaderData().posts} />,
});
