import type { PublicCategory, PublicProduct } from "./public-catalogue";

interface PreloadedContent {
  categories: PublicCategory[];
  products: PublicProduct[];
  posts: Record<string, unknown>[];
}
declare global { interface Window { __SUVEE_PUBLIC__?: PreloadedContent } }
export const preloadedContent = () => typeof window === "undefined" ? undefined : window.__SUVEE_PUBLIC__;