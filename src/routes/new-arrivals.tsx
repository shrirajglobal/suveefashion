import { createFileRoute } from "@tanstack/react-router";
import NewArrivals from "@/pages/NewArrivals";
import { fetchNewArrivals } from "@/lib/public-content";

export const Route = createFileRoute("/new-arrivals")({
  staticData: { sitemap: true },
  loader: () => fetchNewArrivals(),
  component: () => <NewArrivals initial={Route.useLoaderData()} />,
});
