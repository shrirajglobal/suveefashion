import { useLocation } from "@/lib/router-compat";
import { SITE_URL } from "@/lib/constants";
import { PUBLIC_PAGES } from "@/lib/page-metadata";

const DEFAULT_OG_IMAGE = `${SITE_URL}/pwa-icon-512.png`;
const ORGANIZATION = { "@type": "Organization", name: "Suvee Fashion", url: SITE_URL, logo: `${SITE_URL}/favicon.png` };

interface SEOHeadProps {
  title: string;
  description?: string | undefined;
  ogImage?: string | undefined;
  ogType?: string | undefined;
  canonical?: string | undefined;
  jsonLd?: Record<string, unknown> | undefined;
  noindex?: boolean | undefined;
}

/** Page title, description, canonical, sharing tags and structured data, present in the first response. */
export default function SEOHead({ title, description, ogImage, ogType = "website", canonical, jsonLd, noindex = false }: SEOHeadProps) {
  const { pathname } = useLocation();
  const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const page = noindex ? undefined : PUBLIC_PAGES[path];
  const pageTitle = page?.title ?? title;
  const pageDescription = page?.description ?? description;
  const url = canonical || `${SITE_URL}${path === "/" ? "" : path}`;
  const image = ogImage || DEFAULT_OG_IMAGE;
  const supplied = (jsonLd?.["@graph"] as Record<string, unknown>[] | undefined) ?? (jsonLd ? [jsonLd] : []);
  const graph = JSON.stringify({ "@context": "https://schema.org", "@graph": [
    ...(supplied.some(item => item["@type"] === "Organization") ? [] : [ORGANIZATION]), ...supplied,
  ] }).replace(/</g, "\\u003c");

  return (
    <>
      <title>{pageTitle}</title>
      {pageDescription && <meta name="description" content={pageDescription} />}
      <meta name="robots" content={noindex ? "noindex, follow" : "index, follow"} />
      {!noindex && <link rel="canonical" href={url} />}
      {!noindex && <meta property="og:url" content={url} />}
      <meta property="og:title" content={pageTitle} />
      {pageDescription && <meta property="og:description" content={pageDescription} />}
      <meta property="og:type" content={ogType} />
      <meta property="og:image" content={image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      {pageDescription && <meta name="twitter:description" content={pageDescription} />}
      <meta name="twitter:image" content={image} />
      {!noindex && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph }} />}
    </>
  );
}
