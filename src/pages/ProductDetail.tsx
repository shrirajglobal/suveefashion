import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePublicContent } from "@/hooks/use-public-content";
import { breadcrumbs, productPath, productSchema } from "@/lib/public-catalogue";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import NotFound from "./NotFound";

export default function ProductDetail() {
  const { slug } = useParams();
  const { data, isLoading, isError } = usePublicContent();
  const { user, buyerStatus, discountPercent } = useAuth();
  const product = data?.products.find(p => productPath(p).split("/").pop() === slug || p.id === slug?.slice(-36));
  const approved = !!user && buyerStatus === "approved";
  const price = useQuery({ queryKey: ["product-price", product?.id, user?.id, approved], enabled: approved && !!product, queryFn: async () => {
    const { data, error } = await supabase.from("products").select("wsp").eq("id", product!.id).single();
    if (error) throw error;
    return Number(data.wsp);
  } });
  if (isLoading) return <div className="container py-12">Loading product details...</div>;
  if (isError) return <div className="container py-12">Could not load product details. Please refresh the page.</div>;
  if (!product) return <NotFound />;
  if (`/product/${slug}` !== productPath(product)) return <Navigate to={productPath(product)} replace />;
  const trail = [{ name: "Home", path: "/" }, { name: "Catalogues", path: "/catalogues" }, { name: product.name, path: productPath(product) }];
  return <div className="container py-10 md:py-16">
    <SEOHead title={`${product.name} | Suvee Fashion`} description={`${product.name}. ${product.fabric || "Wholesale kurti"}. Sizes: ${product.sizes}. ${product.pcs_per_set} pieces per set. Minimum order 1 set. Ask Suvee Fashion for availability.`} ogImage={product.image_url || undefined} jsonLd={{ "@context": "https://schema.org", "@graph": [productSchema(product), breadcrumbs(trail)] }} />
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-sm text-muted-foreground"><Link to="/">Home</Link><span>/</span><Link to="/catalogues">Catalogues</Link><span>/</span><span>{product.name}</span></nav>
    <div className="grid gap-8 md:grid-cols-2">
      {product.image_url && <img src={product.image_url} alt={product.name} className="w-full rounded-lg object-contain max-h-[700px]" />}
      <div className="space-y-5"><h1 className="font-display text-2xl font-bold md:text-3xl">{product.name}</h1>
        {product.description && <p className="text-muted-foreground">{product.description}</p>}
        <dl className="space-y-3"><div><dt className="font-semibold">Fabric</dt><dd>{product.fabric || "Not specified"}</dd></div><div><dt className="font-semibold">Sizes</dt><dd>{product.sizes}</dd></div><div><dt className="font-semibold">Pieces per set</dt><dd>{product.pcs_per_set}</dd></div></dl>
        <p>Minimum order: 1 set. No single pieces.</p>
        {!user ? <Link to="/login" className="block text-primary underline">Login to see prices</Link> : !approved ? <p className="text-muted-foreground">Approval pending</p> : price.data ? <p className="font-semibold text-primary">₹{Math.round(price.data * (1 - discountPercent / 100))} per piece + 5% GST</p> : <p>{price.isError ? "Price unavailable. Please contact us." : "Loading price..."}</p>}
        <Button asChild className="w-full sm:w-auto"><a href={`https://wa.me/919831640808?text=${encodeURIComponent(`Hi Suvee Fashion! I'm interested in ${product.name}. Fabric: ${product.fabric || "Not specified"}. Sizes: ${product.sizes}. ${product.pcs_per_set} pcs/set. Please share availability.`)}`} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></Button>
        <p><Link to="/catalogues" className="text-primary underline">Browse all catalogues</Link></p>
      </div>
    </div>
  </div>;
}