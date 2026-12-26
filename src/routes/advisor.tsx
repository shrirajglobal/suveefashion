import { createFileRoute } from "@tanstack/react-router";
import Advisor from "@/pages/Advisor";

export const Route = createFileRoute("/advisor")({
  staticData: { sitemap: true },
  component: Advisor,
});
