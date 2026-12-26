// Public catalogue and blog reads shared by page loaders and the sitemap.
// Never requests the price column; relies on the existing public read access only.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  closestCategoryPath, correctBusinessText, isPublicCategory, listedCategories, productPath, resolveLegacyPath,
  visibleProducts, type PublicCategory, type PublicProduct,
} from "@/lib/public-catalogue";

export const PRODUCT_COLUMNS = "id,name,description,fabric,sizes,pcs_per_set,category_id,image_url,is_featured,is_new_arrival,created_at,bundle_type,available_sizes,available_colours,additional_images,combo_description";
const CATEGORY_COLUMNS = "id,name,name_hi,name_bn,slug,image_url,display_order";
const POST_SUMMARY_COLUMNS = "id,title,title_hi,title_bn,slug,excerpt,excerpt_hi,excerpt_bn,cover_image_url,category,published_at,keywords";
const PAGE = 500;

export interface PostSummary {
  id: string; title: string; title_hi: string | null; title_bn: string | null; slug: string;
  excerpt: string | null; excerpt_hi: string | null; excerpt_bn: string | null;
  cover_image_url: string | null; category: string | null; published_at: string | null; keywords: string[] | null;
}
export interface FullPost extends PostSummary {
  content: string; content_hi: string | null; content_bn: string | null; meta_description: string | null;
  social_caption: string | null; social_caption_hi: string | null;
}

// The browser keeps the visitor's session; the server reads as an anonymous visitor.
function db() {
  if (typeof window !== "undefined") return supabase;
  return createClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
const corrected = <T extends object>(row: T): T =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === "string" ? correctBusinessText(value) : value])) as T;

async function allCategories(): Promise<PublicCategory[]> {
  const { data, error } = await db().from("categories").select(CATEGORY_COLUMNS).order("display_order").order("id");
  if (error) throw error;
  return data as PublicCategory[];
}
async function productIndex() {
  const rows: { id: string; name: string; category_id: string | null }[] = [];
  for (;;) {
    const { data, error } = await db().from("products").select("id,name,category_id").order("id").range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
async function productRows(filter: { categoryId?: string; newArrival?: boolean; limit?: number }) {
  const rows: PublicProduct[] = [];
  for (;;) {
    let query = db().from("products").select(PRODUCT_COLUMNS);
    if (filter.categoryId) query = query.eq("category_id", filter.categoryId);
    if (filter.newArrival) query = query.eq("is_new_arrival", true);
    const size = Math.min(PAGE, (filter.limit ?? Infinity) - rows.length);
    const { data, error } = await query.order("is_featured", { ascending: false }).order("is_new_arrival", { ascending: false })
      .order("created_at", { ascending: false }).order("id").range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...(data as unknown as PublicProduct[]));
    if (data.length < size || rows.length >= (filter.limit ?? Infinity)) return rows;
  }
}

/** Categories visitors may see: hidden ones and ones without products are left out. */
export async function fetchListedCategories() {
  const [categories, index] = await Promise.all([allCategories(), productIndex()]);
  return listedCategories(categories, visibleProducts(index, categories));
}
export async function fetchHomeContent() {
  const [categories, index, arrivals, posts] = await Promise.all([allCategories(), productIndex(), productRows({ newArrival: true, limit: 16 }), fetchPostSummaries(3)]);
  return { categories: listedCategories(categories, visibleProducts(index, categories)), newArrivals: visibleProducts(arrivals, categories).slice(0, 8), posts };
}
export async function fetchCatalogueStart() {
  const [categories, index, products] = await Promise.all([allCategories(), productIndex(), productRows({ limit: 36 })]);
  return { categories: listedCategories(categories, visibleProducts(index, categories)), products: visibleProducts(products, categories).slice(0, 24) };
}
export async function fetchNewArrivals() {
  // The first response carries the newest designs; the page loads the full list once it opens.
  const [categories, products] = await Promise.all([allCategories(), productRows({ newArrival: true, limit: 60 })]);
  return { products: visibleProducts(products, categories).slice(0, 48) };
}
export async function fetchCategoryPage(slug: string) {
  const { data, error } = await db().from("categories").select(CATEGORY_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data || !isPublicCategory(data)) return null;
  const products = await productRows({ categoryId: data.id });
  return products.length ? { category: data as PublicCategory, products } : null;
}
export async function fetchProductPage(slug: string) {
  const id = slug.slice(-36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const { data, error } = await db().from("products").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const product = data as unknown as PublicProduct;
  let category: PublicCategory | null = null;
  if (product.category_id) {
    const found = await db().from("categories").select(CATEGORY_COLUMNS).eq("id", product.category_id).maybeSingle();
    if (found.error) throw found.error;
    category = found.data as PublicCategory | null;
    if (category && !isPublicCategory(category)) return null;
  }
  return { product, category };
}
export async function fetchPostSummaries(limit?: number): Promise<PostSummary[]> {
  const rows: PostSummary[] = [];
  for (;;) {
    const size = Math.min(PAGE, (limit ?? Infinity) - rows.length);
    const { data, error } = await db().from("blog_posts").select(POST_SUMMARY_COLUMNS).eq("status", "published")
      .order("published_at", { ascending: false }).order("id").range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...data.map(corrected));
    if (data.length < size || rows.length >= (limit ?? Infinity)) return rows;
  }
}
export async function fetchPostPage(slug: string) {
  const { data, error } = await db().from("blog_posts").select(`${POST_SUMMARY_COLUMNS},content,content_hi,content_bn,meta_description,social_caption,social_caption_hi`)
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw error;
  if (!data) return null;
  let related: PostSummary[] = [];
  if (data.category) {
    const more = await db().from("blog_posts").select(POST_SUMMARY_COLUMNS).eq("status", "published").eq("category", data.category)
      .neq("id", data.id).order("published_at", { ascending: false }).limit(3);
    if (more.error) throw more.error;
    related = more.data.map(corrected);
  }
  return { post: corrected(data) as FullPost, related };
}
/** Where an old /products/ link should go: the matching design, else the closest category, else the catalogue. */
export async function resolveLegacyTarget(value: string) {
  const [categories, index] = await Promise.all([allCategories(), productIndex()]);
  const visible = visibleProducts(index, categories);
  return resolveLegacyPath(value, index, categories) ?? closestCategoryPath(value, categories, visible) ?? "/catalogues";
}
export async function fetchSitemapContent() {
  const [categories, index, posts] = await Promise.all([allCategories(), productIndex(), fetchPostSummaries()]);
  const products = visibleProducts(index, categories);
  return { categories: listedCategories(categories, products), productPaths: products.map(productPath), postSlugs: posts.map(p => p.slug) };
}
