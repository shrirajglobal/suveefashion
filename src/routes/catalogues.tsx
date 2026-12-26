import { createFileRoute } from "@tanstack/react-router";
import Catalogues from "@/pages/Catalogues";
import { fetchCatalogueStart } from "@/lib/public-content";

export const Route = createFileRoute("/catalogues")({
  staticData: { sitemap: true },
  loader: () => fetchCatalogueStart(),
  component: () => <Catalogues initial={Route.useLoaderData()} />,
});
