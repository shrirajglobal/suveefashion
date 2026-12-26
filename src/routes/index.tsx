import { createFileRoute } from "@tanstack/react-router";
import Index from "@/pages/Index";
import { fetchHomeContent } from "@/lib/public-content";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: () => fetchHomeContent(),
  component: () => <Index initial={Route.useLoaderData()} />,
});
