import { writeFileSync } from "node:fs";
import { loadEnv } from "vite";
import { readPublicContent, sitemap } from "./public-search";
const data = await readPublicContent(loadEnv("production", process.cwd(), "VITE_"));
writeFileSync("public/data/search-content.json", JSON.stringify(data));
writeFileSync("public/sitemap.xml", sitemap(data));
console.log(`Public snapshot: ${data.categories.length} categories, ${data.products.length} products, ${data.posts.length} published posts; no price column requested.`);
