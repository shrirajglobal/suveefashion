import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SITE_URL } from "@/lib/constants";

const DEFAULT_OG_IMAGE = `${SITE_URL}/pwa-icon-512.png`;

interface SEOHeadProps {
  title: string;
  description?: string;
  ogImage?: string;
  ogType?: string;
  canonical?: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
}

export default function SEOHead({
  title,
  description,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = "website",
  canonical,
  jsonLd,
  noindex = false,
}: SEOHeadProps) {
  const { pathname } = useLocation();
  const pageCanonical = canonical || `${SITE_URL}${pathname === "/" ? "" : pathname}`;
  useEffect(() => {
    // Set title
    document.title = title;

    // Helper to set/create meta tags
    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    if (description) {
      setMeta("name", "description", description);
      setMeta("property", "og:description", description);
      setMeta("name", "twitter:description", description);
    }

    setMeta("property", "og:title", title);
    setMeta("property", "og:type", ogType);
    setMeta("property", "og:url", pageCanonical);
    setMeta("name", "robots", noindex ? "noindex, follow" : "index, follow");
    setMeta("property", "og:image", ogImage);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:image", ogImage);

    // Canonical
    if (pageCanonical) {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
      }
      link.setAttribute("href", pageCanonical);
    }

    // JSON-LD
    const existingScript = document.getElementById("seo-jsonld");
    if (existingScript) existingScript.remove();
    if (!noindex) {
      const script = document.createElement("script");
      script.id = "seo-jsonld";
      script.type = "application/ld+json";
      const supplied = (jsonLd?.["@graph"] as Record<string, unknown>[] | undefined) || (jsonLd ? [jsonLd] : []);
      const organization = { "@type": "Organization", name: "Suvee Fashion", url: SITE_URL, logo: `${SITE_URL}/favicon.png` };
      script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [
        ...(!supplied.some(item => item["@type"] === "Organization") ? [organization] : []), ...supplied,
      ] });
      document.head.appendChild(script);
    }

    return () => {
      const jsonLdScript = document.getElementById("seo-jsonld");
      if (jsonLdScript) jsonLdScript.remove();
      // Reset og:image to default on unmount so stale per-page images
      // don't leak into the next route's social previews.
      const ogImg = document.querySelector('meta[property="og:image"]') as HTMLMetaElement | null;
      if (ogImg) ogImg.setAttribute("content", DEFAULT_OG_IMAGE);
    };
  }, [title, description, ogImage, ogType, pageCanonical, jsonLd, noindex]);

  return null;
}
