import { describe, expect, it } from "vitest";
import { isPublicCategory, productPath, productSchema, resolveLegacyPath, visibleProducts, type PublicCategory, type PublicProduct } from "@/lib/public-catalogue";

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
});