import { describe, expect, it } from "vitest";
import { closestCategoryPath, isPublicCategory, listedCategories, productPath, productSchema, resolveLegacyPath, stripLeadingTitle, visibleProducts, type PublicCategory, type PublicProduct } from "@/lib/public-catalogue";

const categories: PublicCategory[] = [
  { id: "kurti", name: "Kurti", slug: "kurti", image_url: null },
  { id: "nighty", name: "Nighty", slug: "nighty", image_url: null },
];
const product: PublicProduct = { id: "a-unique-id", name: "Cotton A Line Kurti", fabric: "Cotton", sizes: "M-XXL", pcs_per_set: 3, description: null, image_url: null, category_id: "kurti" };
describe("public catalogue rules", () => {
  it("hides Nighty without modifying category data", () => {
    expect(categories.filter(isPublicCategory).map(c => c.name)).toEqual(["Kurti"]);
    expect(categories).toHaveLength(2);
  });
  it("hides products in the hidden category and keeps uncategorized products", () => {
    expect(visibleProducts([product, {...product, id: "hidden", category_id: "nighty"}, {...product, id: "unassigned", category_id: null}], categories).map(p => p.id)).toEqual(["a-unique-id", "unassigned"]);
  });
  it("matches old product ids and names to their current URL", () => {
    expect(resolveLegacyPath(product.id, [product], categories)).toBe(productPath(product));
    expect(resolveLegacyPath("cotton-a-line-kurti", [product], categories)).toBe(productPath(product));
  });
  it("matches a category and refuses to invent a match", () => {
    expect(resolveLegacyPath("kurti", [product], categories)).toBe("/category/kurti");
    expect(resolveLegacyPath("missing-design", [product], categories)).toBeNull();
    expect(resolveLegacyPath("nighty", [product], categories)).toBeNull();
  });
  it("publishes no price or invented ratings in product structured data", () => {
    const schema = productSchema({...product, wsp: 310} as PublicProduct);
    expect(schema).not.toHaveProperty("offers");
    expect(schema).not.toHaveProperty("aggregateRating");
    expect(JSON.stringify(schema)).not.toContain("310");
    expect(schema.additionalProperty.value).toBe(3);
  });
  it("hides a category with no products and shows it again once it has one", () => {
    const empty: PublicCategory = { id: "sets", name: "Kurti Pant Set", slug: "kurti-pant-set", image_url: null };
    expect(listedCategories([...categories, empty], [product]).map(c => c.slug)).toEqual(["kurti"]);
    expect(listedCategories([...categories, empty], [product, { ...product, id: "x", category_id: "sets" }]).map(c => c.slug)).toEqual(["kurti", "kurti-pant-set"]);
  });
  it("sends an old numbered product link to the matching design, else the closest category", () => {
    const sets: PublicCategory = { id: "sets", name: "Kurti Pant Set", slug: "kurti-pant-set", image_url: null };
    const setProduct = { ...product, id: "s1", name: "Capsule Rayon Fancy Kurti Pant Set", category_id: "sets" };
    const all = [...categories, sets];
    expect(resolveLegacyPath("capsule-rayon-fancy-kurti-pant-set-2", [product, setProduct], all)).toBe(productPath(setProduct));
    const other = { ...setProduct, name: "Printed Set" };
    expect(resolveLegacyPath("capsule-rayon-fancy-kurti-pant-set-2", [product, other], all)).toBeNull();
    expect(closestCategoryPath("capsule-rayon-fancy-kurti-pant-set-2", all, [product, other])).toBe("/category/kurti-pant-set");
    expect(closestCategoryPath("something-unrelated", all, [product, other, { ...other, id: "s2" }])).toBe("/category/kurti-pant-set");
  });
  it("drops a repeated article title so a post keeps one H1", () => {
    expect(stripLeadingTitle("# Title\n\nBody text\n## Part")).toBe("Body text\n## Part");
    expect(stripLeadingTitle("Body text\n# Later")).toBe("Body text\n# Later");
  });
});