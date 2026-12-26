import { createFileRoute, redirect } from "@tanstack/react-router";
import { resolveLegacyTarget } from "@/lib/public-content";

// Old /products/ links move permanently to the matching design, or to the closest category.
export const Route = createFileRoute("/products/$")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const target = await resolveLegacyTarget(params._splat ?? "");
    const slug = target.split("/").pop() ?? "";
    if (target.startsWith("/product/")) throw redirect({ to: "/product/$slug", params: { slug }, statusCode: 301 });
    if (target.startsWith("/category/")) throw redirect({ to: "/category/$slug", params: { slug }, statusCode: 301 });
    throw redirect({ to: "/catalogues", statusCode: 301 });
  },
});
