import { createFileRoute, redirect } from "@tanstack/react-router";

// Old /s/ links move permanently to the catalogue.
export const Route = createFileRoute("/s/$")({
  staticData: { sitemap: false },
  loader: () => {
    throw redirect({ to: "/catalogues", statusCode: 301 });
  },
});
