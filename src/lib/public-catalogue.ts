import { SITE_URL } from "./constants";

export interface PublicCategory {
  id: string; name: string; slug: string; image_url: string | null;
  name_hi?: string | null; name_bn?: string | null;
}
export interface PublicProduct {
  id: string; name: string; description: string | null; fabric: string | null;
  sizes: string; pcs_per_set: number; category_id: string | null; image_url: string | null;
  is_featured?: boolean; is_new_arrival?: boolean; created_at?: string;
  bundle_type?: string | null; available_sizes?: string[] | null;
  available_colours?: string[] | null; additional_images?: string[] | null;
  combo_description?: string | null;
}
export const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const productPath = (p: Pick<PublicProduct, "id" | "name">) => `/product/${slugify(p.name)}--${p.id}`;
export const categoryPath = (c: Pick<PublicCategory, "slug">) => `/category/${c.slug}`;
export const isPublicCategory = (c: Pick<PublicCategory, "name" | "slug">) => c.slug.toLowerCase() !== "nighty" && c.name.toLowerCase() !== "nighty";
export function visibleProducts(products: PublicProduct[], categories: PublicCategory[]) {
  const hidden = new Set(categories.filter(c => !isPublicCategory(c)).map(c => c.id));
  return products.filter(p => !p.category_id || !hidden.has(p.category_id));
}
export function resolveLegacyPath(value: string, products: PublicProduct[], categories: PublicCategory[]) {
  const key = slugify(value);
  const visible = visibleProducts(products, categories);
  const product = visible.find(p => p.id === value || productPath(p).split("/").pop() === value || slugify(p.name) === key);
  if (product) return productPath(product);
  const category = categories.filter(isPublicCategory).find(c => c.id === value || c.slug === value || slugify(c.name) === key);
  return category ? categoryPath(category) : null;
}
export function productSchema(p: PublicProduct) {
  return { "@context": "https://schema.org", "@type": "Product", name: p.name,
    ...(p.description ? { description: p.description } : {}),
    ...(p.image_url ? { image: p.image_url } : {}),
    ...(p.fabric ? { material: p.fabric } : {}), size: p.sizes,
    url: `${SITE_URL}${productPath(p)}`, brand: { "@type": "Brand", name: "Suvee Fashion" },
    additionalProperty: { "@type": "PropertyValue", name: "Pieces per set", value: p.pcs_per_set } };
}
export function breadcrumbs(items: { name: string; path: string }[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({
    "@type": "ListItem", position: i + 1, name: item.name, item: `${SITE_URL}${item.path}`,
  })) };
}
// Correct public presentation only; stored blog data is deliberately left unchanged.
export function correctBusinessText(value: string) {
  return value.replace(/suveefashion\.lovable\.app/g, "www.suveewholesale.com")
    .replace(/Suvee Wholesale/g, "Suvee Fashion").replace(/850\+/g, "500+").replace(/৮৫০\+/g, "৫০০+")
    .replace(/over 8 years/g, "7+ years").replace(/since 2016/g, "since March 2019")
    .replace(/6 to 8 pieces|6–8 pieces/g, "usually 3 or 4 pieces")
    .replace(/20\/21 Bhawan Ganguly Lane, 5th Floor(?:, Howrah 711101)?/g, "20/21 Bhagwan Ganguly Lane, 5th Floor, Near M Bazar, Near Howrah Maidan Metro Station, Howrah 711101");
}