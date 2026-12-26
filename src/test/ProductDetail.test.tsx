import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ProductDetail from "@/pages/ProductDetail";

const state = vi.hoisted(() => ({ user: null as unknown, buyerStatus: null as string | null, discountPercent: 10, readPrice: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => state }));
vi.mock("@/lib/router-compat", () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => <a href={to} className={className}>{children}</a>,
  useLocation: () => ({ pathname: "/product/cotton-kurti--p" }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ single: state.readPrice }) }) }) } }));
const product = { id: "p", name: "Cotton Kurti", fabric: "Cotton", sizes: "M-XL", pcs_per_set: 3, description: null, image_url: null, category_id: null };
const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductDetail product={product} category={null} /></QueryClientProvider>);
afterEach(() => { cleanup(); state.readPrice.mockReset(); });
describe("product detail price visibility", () => {
  it("shows login to guests without requesting a price", () => {
    state.user = null; state.buyerStatus = null; show();
    expect(screen.getByRole("link", { name: "Login to see prices" })).toBeVisible();
    expect(state.readPrice).not.toHaveBeenCalled();
    expect(screen.queryByText(/₹/)).toBeNull();
  });
  it("keeps prices hidden for pending buyers", () => {
    state.user = { id: "buyer" }; state.buyerStatus = "pending"; show();
    expect(screen.getByText("Approval pending")).toBeVisible();
    expect(state.readPrice).not.toHaveBeenCalled();
    expect(screen.queryByText(/₹/)).toBeNull();
  });
  it("shows the discounted price and 5% GST label to approved buyers", async () => {
    state.user = { id: "buyer" }; state.buyerStatus = "approved";
    state.readPrice.mockResolvedValue({ data: { wsp: 310 }, error: null }); show();
    expect(await screen.findByText("₹279 per piece + 5% GST")).toBeVisible();
    expect(state.readPrice).toHaveBeenCalledOnce();
  });
});
