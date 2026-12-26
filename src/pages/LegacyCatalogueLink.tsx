import { Navigate, useLocation } from "react-router-dom";
import { usePublicContent } from "@/hooks/use-public-content";
import { resolveLegacyPath } from "@/lib/public-catalogue";
import NotFound from "./NotFound";

export default function LegacyCatalogueLink() {
  const location = useLocation();
  const { data, isLoading, isError } = usePublicContent();
  if (isLoading) return <div className="container py-12">Finding your catalogue...</div>;
  if (isError) return <div className="container py-12">Could not check this link. Please refresh the page.</div>;
  const value = location.pathname.split("/").filter(Boolean).slice(1).join("/");
  const target = resolveLegacyPath(value, data.products, data.categories);
  return target ? <Navigate to={target} replace /> : <NotFound />;
}