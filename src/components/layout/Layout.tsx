import { ReactNode } from "react";
import { useLocation } from "@/lib/router-compat";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import MobileCTABar from "./MobileCTABar";
import SEOHead from "../SEOHead";
import { PUBLIC_PAGES } from "@/lib/page-metadata";

// Public pages without their own page details, and account pages that search engines should skip.
const LAYOUT_HEAD_PAGES = ["/contact", "/catalogues", "/delivery", "/advisor"];
const ACCOUNT_PAGES = ["/login", "/register", "/cart", "/dashboard", "/admin"];

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isAdvisor = pathname.startsWith("/advisor");
  const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const layoutPage = LAYOUT_HEAD_PAGES.includes(path) ? PUBLIC_PAGES[path] : undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      {layoutPage && <SEOHead title={layoutPage.title} description={layoutPage.description} />}
      {ACCOUNT_PAGES.includes(path) && <SEOHead title="Suvee Fashion" noindex />}
      <main className={`flex-1 ${isAdvisor ? "" : "pb-16 md:pb-0"}`}>{children}</main>
      {!isAdvisor && <Footer />}
      {!isAdvisor && <WhatsAppButton />}
      {!isAdvisor && <MobileCTABar />}
    </div>
  );
}
