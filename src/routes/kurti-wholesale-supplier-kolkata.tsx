import { createFileRoute } from "@tanstack/react-router";
import KurtiWholesaleKolkata from "@/pages/KurtiWholesaleKolkata";

export const Route = createFileRoute("/kurti-wholesale-supplier-kolkata")({
  staticData: { sitemap: true },
  component: KurtiWholesaleKolkata,
});
