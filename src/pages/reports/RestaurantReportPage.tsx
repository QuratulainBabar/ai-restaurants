import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Store, Loader2, DollarSign, ShoppingCart } from "lucide-react";
import { getApiBase } from "@/lib/apiBase";
import { getToken } from "@/lib/authStorage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatsCard } from "@/components/dashboard/StatsCard";

interface EarningStats {
  restaurants: {
    restaurant_id: string;
    restaurant_name: string;
    commission_rate: number;
    total_sales: number;
    order_count: number;
    admin_earning: number;
    restaurant_earning: number;
  }[];
}

const CARD_SHELL =
  "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden";

export default function RestaurantReportPage() {
  const [restaurantId, setRestaurantId] = useState("all");

  const { data, isLoading, error } = useQuery<EarningStats>({
    queryKey: ["restaurant-reports"],
    queryFn: async () => {
      const token = getToken();
      const res = await fetch(`${getApiBase()}/api/stats/earnings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch restaurant reports");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const restaurants = data?.restaurants || [];
  const filtered = useMemo(
    () =>
      restaurantId === "all"
        ? restaurants
        : restaurants.filter((r) => r.restaurant_id === restaurantId),
    [restaurants, restaurantId]
  );

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, curr) => {
          acc.sales += curr.total_sales;
          acc.orders += curr.order_count;
          return acc;
        },
        { sales: 0, orders: 0 }
      ),
    [filtered]
  );

  const fmtCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1400px] p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        <p className="font-bold">Error loading restaurant report</p>
        <p className="text-sm">{(error as Error).message}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 animate-fade-in pb-4">
      <section className="relative overflow-hidden rounded-2xl gradient-hero text-primary-foreground shadow-[0_20px_48px_-18px_rgba(249,115,22,0.45),0_8px_20px_-10px_rgba(31,41,55,0.5)] animate-rise">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 18%, rgba(249,115,22,0.35) 0, transparent 42%), radial-gradient(circle at 88% 12%, rgba(251,191,36,0.22) 0, transparent 38%), linear-gradient(135deg, transparent 38%, rgba(0,0,0,0.28) 100%)",
          }}
        />
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-white/15 p-2 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <Store className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Restaurant report</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">Sales and commission by restaurant</p>
          </div>
          <Select value={restaurantId} onValueChange={setRestaurantId}>
            <SelectTrigger className="w-full md:w-[280px] rounded-xl border-white/40 bg-white/10 text-white hover:bg-white/15 [&>span]:text-white [&>svg]:text-white/70">
              <SelectValue placeholder="Filter by restaurant" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Restaurants</SelectItem>
              {restaurants.map((r) => (
                <SelectItem key={r.restaurant_id} value={r.restaurant_id}>
                  {r.restaurant_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatsCard
          title="Total Sales"
          value={fmtCurrency(totals.sales)}
          icon={DollarSign}
          iconClassName="bg-orange-50 text-orange-700"
        />
        <StatsCard
          title="Total Orders"
          value={totals.orders}
          icon={ShoppingCart}
          iconClassName="bg-emerald-50 text-emerald-700"
        />
        <StatsCard
          title="Restaurants Included"
          value={filtered.length}
          icon={Store}
          iconClassName="bg-slate-100 text-slate-700"
        />
      </div>

      <Card className={CARD_SHELL}>
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-base font-bold tracking-tight">Restaurant report details</CardTitle>
          <p className="text-sm text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "restaurant" : "restaurants"}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border/60 text-muted-foreground">
                <tr>
                  <th className="px-6 py-4 pl-5 text-xs font-semibold uppercase tracking-[0.06em]">Restaurant</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Orders</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Sales</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Commission %</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Admin Earnings</th>
                  <th className="px-6 py-4 pr-5 text-right text-xs font-semibold uppercase tracking-[0.06em]">Restaurant Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map((row) => (
                  <tr key={row.restaurant_id} className="transition-colors hover:bg-muted/70">
                    <td className="px-6 py-4 pl-5 font-semibold text-foreground">{row.restaurant_name}</td>
                    <td className="px-6 py-4 text-right tabular-nums">{row.order_count}</td>
                    <td className="px-6 py-4 text-right tabular-nums">{fmtCurrency(row.total_sales)}</td>
                    <td className="px-6 py-4 text-right tabular-nums">{row.commission_rate}%</td>
                    <td className="px-6 py-4 text-right text-primary font-medium tabular-nums">{fmtCurrency(row.admin_earning)}</td>
                    <td className="px-6 py-4 pr-5 text-right text-status-available font-medium tabular-nums">
                      {fmtCurrency(row.restaurant_earning)}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                      No report data available for this restaurant.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
