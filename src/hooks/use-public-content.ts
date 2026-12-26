import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PublicCategory, PublicProduct } from "@/lib/public-catalogue";
import { isPublicCategory, visibleProducts } from "@/lib/public-catalogue";
import { preloadedContent } from "@/lib/search-bootstrap";

export function usePublicContent() {
  return useQuery({ queryKey: ["public-catalogue"], initialData: preloadedContent() ? { categories: preloadedContent()!.categories, products: preloadedContent()!.products } : undefined, queryFn: async () => {
    const [categoriesResult, products] = await Promise.all([
      supabase.from("categories").select("id,name,slug,image_url").order("display_order"),
      (async () => {
        const rows: PublicProduct[] = [];
        for (;;) {
          const { data, error } = await supabase.from("products").select("id,name,description,fabric,sizes,pcs_per_set,category_id,image_url,is_featured,is_new_arrival").order("id").range(rows.length, rows.length + 499);
          if (error) throw error;
          if (!data.length) return rows;
          rows.push(...data);
        }
      })(),
    ]);
    if (categoriesResult.error) throw categoriesResult.error;
    const categories = categoriesResult.data as PublicCategory[];
    return { categories: categories.filter(isPublicCategory), products: visibleProducts(products, categories) };
  } });
}