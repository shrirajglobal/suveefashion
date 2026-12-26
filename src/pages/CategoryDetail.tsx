import { Link, useParams } from "react-router-dom";
import { usePublicContent } from "@/hooks/use-public-content";
import { breadcrumbs, categoryPath, productPath } from "@/lib/public-catalogue";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import NotFound from "./NotFound";

export default function CategoryDetail() {
  const { slug } = useParams();
  const { data, isLoading, isError } = usePublicContent();
  if (isLoading) return <div className="container py-12">Loading category...</div>;
  if (isError) return <div className="container py-12">Could not load this category. Please refresh the page.</div>;
  const category = data?.categories.find(c => c.slug === slug);
  if (!category) return <NotFound />;
  const products = data.products.filter(p => p.category_id === category.id);
  return <div className="container py-10 md:py-16">
    <SEOHead title={`${category.name} Wholesale Catalogue | Suvee Fashion`} description={`Browse ${category.name} wholesale designs from Suvee Fashion, Howrah. View fabrics, sizes, photos and pieces per set. MOQ 1 set. Approved buyer prices.`} ogImage={category.image_url || undefined} jsonLd={breadcrumbs([{name: "Home", path: "/"}, {name: "Catalogues", path: "/catalogues"}, {name: category.name, path: categoryPath(category)}])} />
    <nav aria-label="Breadcrumb" className="mb-6 flex gap-2 text-sm text-muted-foreground"><Link to="/">Home</Link><span>/</span><Link to="/catalogues">Catalogues</Link><span>/</span><span>{category.name}</span></nav>
    <h1 className="font-display text-3xl font-bold">{category.name}</h1><p className="mt-3 text-muted-foreground">Wholesale {category.name} from Suvee Fashion. Minimum order: 1 set. No single pieces.</p>
    {category.image_url && <img src={category.image_url} alt={category.name} className="mt-5 h-48 rounded-lg object-contain" />}
    <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{products.map(p => <Card key={p.id} className="overflow-hidden"><Link to={productPath(p)}>{p.image_url && <img src={p.image_url} alt={p.name} className="aspect-[3/4] w-full object-cover" loading="lazy" />}</Link><CardContent className="space-y-2 p-4"><h2 className="font-display font-semibold"><Link to={productPath(p)}>{p.name}</Link></h2><p className="text-sm text-muted-foreground">{p.fabric || "Fabric not specified"}</p><p className="text-sm">Sizes: {p.sizes} · {p.pcs_per_set} pcs/set</p><Button asChild size="sm" className="w-full"><a href={`https://wa.me/919831640808?text=${encodeURIComponent(`Hi Suvee Fashion! I'm interested in ${p.name}. Please share details.`)}`} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></Button></CardContent></Card>)}</div>
    {!products.length && <p className="mt-8">No designs listed in this category at the moment. Ask us on WhatsApp for current availability.</p>}
  </div>;
}