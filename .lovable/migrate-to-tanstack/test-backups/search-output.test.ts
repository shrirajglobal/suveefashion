import { describe, expect, it } from "vitest";
import { renderSearchPage, sitemap, type SearchContent } from "../../scripts/public-search";
import { productPath } from "@/lib/public-catalogue";
const data: SearchContent = { categories: [{ id: "c", name: "Kurti", slug: "kurti", image_url: null }], products: [{ id: "p", name: "Cotton Kurti", fabric: "Cotton", sizes: "M-XL", pcs_per_set: 4, image_url: null, description: null, category_id: "c" }], posts: [{ id: "b", slug: "fabric-guide", title: "Fabric guide", content: "## Cotton\nCotton fabric advice.", excerpt: "Fabric advice.", meta_description: null, cover_image_url: null, published_at: "2026-12-26" }] };
describe("search output safety", () => {
  it("includes public products, categories and published posts, not account pages", () => {
    const xml = sitemap(data);
    expect(xml).toContain(`https://www.suveewholesale.com${productPath(data.products[0])}`);
    expect(xml).toContain("/category/kurti");
    expect(xml).toContain("/blog/fabric-guide");
    for (const path of ["/login", "/register", "/admin", "/dashboard", "/cart"]) expect(xml).not.toContain(path);
    expect(xml).not.toContain("<lastmod>");
  });
  it("includes real catalogue content before JavaScript and no private prices", () => {
    const html = renderSearchPage('<html><head><title>Old</title></head><body><div id="root"></div></body></html>', "/catalogues", data);
    expect(html).toContain('<a href="/product/cotton-kurti--p">Cotton Kurti</a>');
    expect(html).toContain("Pieces per set: 4");
    expect(html).toContain('property="og:url" content="https://www.suveewholesale.com/catalogues"');
    expect(html).not.toContain('"wsp"');
  });
  it("escapes potentially executable data in generated markup and scripts", () => {
    const hostile: SearchContent = {...data, products: [{...data.products[0], name: '</script><img src=x onerror=alert(1)>'}]};
    const html = renderSearchPage('<html><head></head><body><div id="root"></div></body></html>', "/catalogues", hostile);
    expect(html).not.toContain("</script><img");
    expect(html).toContain("\\u003c/script>");
  });
});