import { createFileRoute } from "@tanstack/react-router";
import GetCatalogue from "@/pages/GetCatalogue";

export const Route = createFileRoute("/get-catalogue")({
  staticData: { sitemap: true },
  component: GetCatalogue,
});
