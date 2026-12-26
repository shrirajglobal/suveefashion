import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import ReactMarkdown from "react-markdown";
import { BUSINESS_ADDRESS, BUSINESS_HOURS, SITE_URL } from "../src/lib/constants";
import { PUBLIC_PAGES } from "../src/lib/page-metadata";
import { breadcrumbs, categoryPath, correctBusinessText, isPublicCategory, productPath, productSchema, visibleProducts, type PublicCategory, type PublicProduct } from "../src/lib/public-catalogue";

export interface PublicPost {
  id: string; slug: string; title: string; content: string; excerpt: string | null;
  meta_description: string | null; cover_image_url: string | null; published_at: string | null;
  title_hi?: string | null; title_bn?: string | null; content_hi?: string | null; content_bn?: string | null;
}
export interface SearchContent { categories: PublicCategory[]; products: PublicProduct[]; posts: PublicPost[] }
const MAX_PAGES = 5000;
export const escapeXml = (text: unknown) => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));

export async function readPublicContent(env: Record<string, string>): Promise<SearchContent> {
  const base = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error("Public search generation needs the existing publishable connection.");
  async function readAll(table: string, columns: string, extra: Record<string, string> = {}) {
    const rows: any[] = [];
    for (;;) {
      const params = new URLSearchParams({ select: columns, order: "id.asc", limit: "500", offset: String(rows.length), ...extra });
      const response = await fetch(`${base}/rest/v1/${table}?${params}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`Public ${table} read failed (${response.status}); access has not been widened.`);
      const page = await response.json();
      if (!Array.isArray(page)) throw new Error(`Invalid public ${table} response.`);
      if (!page.length) return rows;
      rows.push(...page);
      if (rows.length > MAX_PAGES) throw new Error("Public search page limit exceeded.");
    }
  }
  const [categories, products, posts] = await Promise.all([
    readAll("categories", "id,name,name_hi,name_bn,slug,image_url,display_order", { order: "display_order.asc,id.asc" }),
    readAll("products", "id,name,description,fabric,sizes,pcs_per_set,category_id,image_url,is_featured,is_new_arrival,created_at,bundle_type,available_sizes,available_colours,additional_images,combo_description", { order: "created_at.desc,id.asc" }),
    readAll("blog_posts", "id,slug,title,title_hi,title_bn,content,content_hi,content_bn,excerpt,meta_description,cover_image_url,published_at", { status: "eq.published", order: "published_at.desc,id.asc" }),
  ]);
  return { categories: categories.filter(isPublicCategory), products: visibleProducts(products, categories), posts: posts.map(p => Object.fromEntries(Object.entries(p).map(([k,v]) => [k, typeof v === "string" ? correctBusinessText(v) : v]))) as unknown as PublicPost[] };
}
export function pagePaths(data: SearchContent) {
  return [...Object.keys(PUBLIC_PAGES), ...data.categories.map(categoryPath), ...data.products.map(productPath), ...data.posts.map(p => `/blog/${p.slug}`)];
}
export function sitemap(data: SearchContent) {
  const paths = pagePaths(data);
  if (paths.length > MAX_PAGES) throw new Error("Public search page limit exceeded.");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${escapeXml(`${SITE_URL}${p === "/" ? "" : p}`)}</loc></url>`).join("\n")}\n</urlset>\n`;
}
const anchor = (path: string, title: string) => `<a href="${escapeXml(path)}">${escapeXml(title)}</a>`;
const productCard = (p: PublicProduct) => `<article>${p.image_url ? `<img src="${escapeXml(p.image_url)}" alt="${escapeXml(p.name)}" width="240" />` : ""}<h2>${anchor(productPath(p), p.name)}</h2><p>Fabric: ${escapeXml(p.fabric || "Not specified")}. Sizes: ${escapeXml(p.sizes)}. Pieces per set: ${p.pcs_per_set}.</p>${p.description ? `<p>${escapeXml(p.description)}</p>` : ""}<p>${anchor("/login", "Login to see prices")}</p>${anchor(`https://wa.me/919831640808?text=${encodeURIComponent(`Hi Suvee Fashion! I'm interested in ${p.name}. Please share availability.`)}`, "Ask on WhatsApp")}</article>`;
const org = { "@context": "https://schema.org", "@type": "Organization", name: "Suvee Fashion", url: SITE_URL, logo: `${SITE_URL}/favicon.png`, telephone: "+919831640808", address: { "@type": "PostalAddress", streetAddress: "20/21 Bhagwan Ganguly Lane, 5th Floor, Near M Bazar, Near Howrah Maidan Metro Station", addressLocality: "Howrah", postalCode: "711101", addressCountry: "IN" } };

export function renderSearchPage(template: string, path: string, data: SearchContent) {
  const product = data.products.find(p => productPath(p) === path);
  const category = data.categories.find(c => categoryPath(c) === path);
  const post = data.posts.find(p => `/blog/${p.slug}` === path);
  const metadata = PUBLIC_PAGES[path];
  if (!product && !category && !post && !metadata) return template;
  const title = product ? `${product.name} | Suvee Fashion` : category ? `${category.name} Wholesale Catalogue | Suvee Fashion` : post ? `${post.title} | Suvee Fashion Blog` : metadata.title;
  const description = product ? `${product.name}. ${product.fabric || "Wholesale kurti"}. Sizes: ${product.sizes}. ${product.pcs_per_set} pieces per set. Minimum order 1 set. Ask Suvee Fashion for availability.` : category ? `Browse ${category.name} wholesale designs from Suvee Fashion, Howrah. View fabrics, sizes, photos and pieces per set. MOQ 1 set. Approved buyer prices.` : post ? post.meta_description || post.excerpt || post.title : metadata.description;
  const heading = product?.name || category?.name || post?.title || metadata.heading;
  const canonical = `${SITE_URL}${path === "/" ? "" : path}`;
  const image = post?.cover_image_url || product?.image_url || `${SITE_URL}/pwa-icon-512.png`;
  let content = `<h1>${escapeXml(heading)}</h1><p>${escapeXml(description)}</p>`;
  const schemas: Record<string, unknown>[] = [org, breadcrumbs([{name: "Home", path: "/"}, ...(path !== "/" ? [{name: heading, path}] : [])])];
  if (product) { content += productCard(product); schemas.push(productSchema(product)); }
  if (category || path === "/catalogues" || path === "/new-arrivals" || path === "/") {
    if (!category) content += `<nav>${data.categories.map(c => anchor(categoryPath(c), c.name)).join(" · ")}</nav>`;
    const list = data.products.filter(p => category ? p.category_id === category.id : path === "/new-arrivals" || path === "/" ? p.is_new_arrival : true);
    content += list.slice(0, path === "/" ? 8 : 24).map(productCard).join("");
    if (category?.image_url) content += `<img src="${escapeXml(category.image_url)}" alt="${escapeXml(category.name)}" width="240" />`;
  }
  if (path === "/about") content += `<h2>Established March 2019</h2><p>Suvee Fashion is a Howrah-based wholesale-only kurti manufacturer with 7+ years of experience. We supply retailers, boutiques and home sellers across India. Sets usually contain 3 or 4 pieces. Minimum order is 1 set. No single pieces.</p>`;
  if (path === "/contact") content += `<h2>Opening Hours</h2><p>${escapeXml(BUSINESS_HOURS)}</p>`;
  if (path === "/") content += `<h2>What buyers say on Google</h2><blockquote>Fabric quality is impressive, finishing is excellent, and the pricing is also reasonable.</blockquote><p>Biplab Das</p><blockquote>Nice collection, very affordable price</blockquote><p>Suchismita Nath</p><blockquote>Highly recommended, I recently open a new shop on 20th Feb 2026</blockquote><p>Raj Kumar</p>${anchor("https://share.google/eY0h3fuAOBMvPACID", "Read all our Google reviews")}`;
  if (path === "/blog" || path === "/") content += data.posts.slice(0, path === "/" ? 3 : data.posts.length).map(p => `<article><h2>${anchor(`/blog/${p.slug}`, p.title)}</h2><p>${escapeXml(p.excerpt)}</p></article>`).join("");
  if (post) {
    content += renderToStaticMarkup(createElement(ReactMarkdown, null, post.content));
    schemas.push({ "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description, ...(post.cover_image_url ? {image: post.cover_image_url} : {}), ...(post.published_at ? {datePublished: post.published_at} : {}), author: { "@type": "Organization", name: "Suvee Fashion" }, publisher: { "@type": "Organization", name: "Suvee Fashion" }, mainEntityOfPage: canonical });
  }
  content = `<header>${anchor("/", "Suvee Fashion")}<nav>${anchor("/catalogues", "Catalogues")} · ${anchor("/about", "About Us")} · ${anchor("/contact", "Contact")} · ${anchor("/blog", "Blog")}</nav></header><main>${content}</main><footer><p>${escapeXml(BUSINESS_ADDRESS)}</p>${anchor("https://wa.me/919831640808", "WhatsApp +919831640808")}</footer>`;
  const head = `<title>${escapeXml(title)}</title><meta name="description" content="${escapeXml(description)}"/><link rel="canonical" href="${escapeXml(canonical)}"/><meta property="og:url" content="${escapeXml(canonical)}"/><meta property="og:title" content="${escapeXml(title)}"/><meta property="og:description" content="${escapeXml(description)}"/><meta property="og:type" content="${post ? "article" : "website"}"/><meta property="og:image" content="${escapeXml(image)}"/><meta name="twitter:title" content="${escapeXml(title)}"/><meta name="twitter:description" content="${escapeXml(description)}"/><meta name="twitter:image" content="${escapeXml(image)}"/><meta name="robots" content="index, follow"/><script id="seo-jsonld" type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": schemas }).replace(/</g, "\\u003c")}</script>`;
  const bootstrap = {
    categories: data.categories,
    products: product ? [product] : category ? data.products.filter(p => p.category_id === category.id) : path === "/" || path === "/new-arrivals" ? data.products.filter(p => p.is_new_arrival) : path === "/catalogues" ? data.products : [],
    posts: post ? [post] : path === "/blog" || path === "/" ? data.posts.map(({content, content_hi, content_bn, ...summary}) => summary).slice(0, path === "/" ? 3 : data.posts.length) : [],
  };
  const initialData = `<script>window.__SUVEE_PUBLIC__=${JSON.stringify(bootstrap).replace(/</g, "\\u003c")};</script>`;
  return template.replace(/<title>[\s\S]*?<\/title>|<link\b[^>]*rel=["']canonical["'][^>]*>|<meta\b[^>]*(?:name=["'](?:description|twitter:title|twitter:description|twitter:image|robots)["']|property=["']og:[^"']+["'])[^>]*>|<script\b[^>]*id=["']seo-jsonld["'][^>]*>[\s\S]*?<\/script>/gi, "")
    .replace("</head>", `${head}</head>`).replace('<div id="root"></div>', `<div id="root">${content}</div>${initialData}`);
}

export function publicSearchPlugin(mode: string): Plugin {
  let data: SearchContent;
  const snapshot = () => data ||= JSON.parse(readFileSync("public/data/search-content.json", "utf8"));
  return {
    name: "suvee-public-search", enforce: "post",
    async buildStart() {
      if (this.meta.watchMode || mode === "development") return;
      const { loadEnv } = await import("vite");
      data = await readPublicContent(loadEnv(mode, process.cwd(), "VITE_"));
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0]?.replace(/\/$/, "") || "/";
        if (path === "/sitemap.xml") {
          res.setHeader("Content-Type", "application/xml; charset=utf-8"); res.end(sitemap(snapshot())); return;
        }
        if (!pagePaths(snapshot()).includes(path)) return next();
        try {
          const html = await server.transformIndexHtml(path, readFileSync("index.html", "utf8"));
          res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(html);
        } catch (error) { next(error); }
      });
    },
    transformIndexHtml: { order: "post", handler(html, ctx) { return ctx.server ? renderSearchPage(html, ctx.path.replace(/\/$/, "") || "/", snapshot()) : html; } },
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") throw new Error("Search generation requires the page HTML.");
      const content = snapshot();
      const template = String(index.source);
      index.source = renderSearchPage(template, "/", content);
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap(content) });
      this.emitFile({ type: "asset", fileName: "data/search-content.json", source: JSON.stringify(content) });
      for (const route of pagePaths(content).filter(p => p !== "/")) {
        if (!/^\/[a-z0-9/-]+$/.test(route)) throw new Error("Unsafe public route in search generation.");
        this.emitFile({ type: "asset", fileName: `${route.slice(1)}/index.html`, source: renderSearchPage(template, route, content) });
      }
    },
  };
}