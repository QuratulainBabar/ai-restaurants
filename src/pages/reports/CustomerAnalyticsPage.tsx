import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Loader2, Repeat, UserPlus, DollarSign, ShoppingBag } from "lucide-react";
import { getApiBase } from "@/lib/apiBase";
import { getToken } from "@/lib/authStorage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReportFilters } from "@/components/reports/ReportFilters";
import { useReportRestaurants } from "@/hooks/useReportRestaurants";
import { formatCurrency } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

type CustomerRow = {
  restaurant_id: string;
  restaurant_name: string;
  customer_phone: string;
  customer_name: string;
  customer_email: string | null;
  order_count: number;
  total_spent: number;
  avg_order_value: number;
  last_order_at: string;
  first_order_at: string;
  is_repeat: boolean;
};

type CustomerAnalyticsResponse = {
  customers: CustomerRow[];
  summary: {
    total_orders: number;
    total_revenue: number;
    avg_order_value: number;
    unique_customers: number;
    repeat_customers: number;
    new_customers_30d: number;
    repeat_rate_pct: number;
    orders_per_customer: number;
    period_days: number | null;
  };
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
}

const CARD_SHELL =
  "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden";

const heroSelect =
  "rounded-xl border-white/40 bg-white/10 text-white hover:bg-white/15 [&>span]:text-white [&>svg]:text-white/70";

export default function CustomerAnalyticsPage() {
  const { data: meta, isLoading: metaLoading, error: metaError } = useReportRestaurants();
  const restaurants = meta?.restaurants ?? [];
  const [restaurantId, setRestaurantId] = useState("all");
  const [periodDays, setPeriodDays] = useState("0");
  const [limit, setLimit] = useState("25");

  useEffect(() => {
    if (restaurants.length === 1) {
      setRestaurantId(restaurants[0].restaurant_id);
    }
  }, [restaurants]);

  const { data, isLoading, error } = useQuery<CustomerAnalyticsResponse>({
    queryKey: ["customer-analytics", restaurantId, periodDays, limit],
    queryFn: async () => {
      const token = getToken();
      const params = new URLSearchParams();
      if (restaurantId !== "all") params.set("restaurant_id", restaurantId);
      if (periodDays !== "0") params.set("days", periodDays);
      params.set("limit", limit);
      const res = await fetch(`${getApiBase()}/api/stats/customer-analytics?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch customer analytics");
      return res.json();
    },
    enabled: !metaLoading && restaurants.length > 0,
    refetchInterval: 30000,
  });

  const rows = data?.customers ?? [];
  const summary = data?.summary;
  const showRestaurantCol = restaurantId === "all";
  const colSpan = showRestaurantCol ? 8 : 7;

  if (metaLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (metaError || restaurants.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        <p className="font-bold">No restaurant access</p>
        <p className="text-sm">Link your account to a restaurant to view customer analytics.</p>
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
        <div className="relative flex flex-col gap-4 p-5 sm:p-7">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="shrink-0 rounded-xl bg-white/15 p-2 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <Users className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight whitespace-nowrap sm:text-3xl">
                Customer analytics
              </h1>
            </div>
            <p className="text-sm text-white/75 sm:whitespace-nowrap">
              Spend, repeat orders, and top customers by phone
            </p>
          </div>
          <ReportFilters
            restaurants={restaurants}
            restaurantId={restaurantId}
            onRestaurantChange={setRestaurantId}
            periodDays={periodDays}
            onPeriodChange={setPeriodDays}
            showPeriod
            extra={
              <Select value={limit} onValueChange={setLimit}>
                <SelectTrigger className={cn("w-full sm:w-[130px]", heroSelect)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">Top 25</SelectItem>
                  <SelectItem value="50">Top 50</SelectItem>
                  <SelectItem value="100">Top 100</SelectItem>
                </SelectContent>
              </Select>
            }
          />
        </div>
      </section>

      {error ? (
        <div className="p-6 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
          <p className="font-bold">Error loading analytics</p>
          <p className="text-sm">{(error as Error).message}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Unique customers" value={isLoading ? "…" : String(summary?.unique_customers ?? 0)} icon={Users} iconClassName="bg-orange-50 text-orange-700" />
            <StatCard label="Repeat customers" value={isLoading ? "…" : String(summary?.repeat_customers ?? 0)} icon={Repeat} iconClassName="bg-amber-50 text-amber-800" />
            <StatCard label="New (30 days)" value={isLoading ? "…" : String(summary?.new_customers_30d ?? 0)} icon={UserPlus} iconClassName="bg-emerald-50 text-emerald-700" />
            <StatCard label="Repeat rate" value={isLoading ? "…" : `${summary?.repeat_rate_pct ?? 0}%`} icon={Repeat} iconClassName="bg-rose-50 text-rose-700" />
            <StatCard label="Total revenue" value={isLoading ? "…" : formatCurrency(summary?.total_revenue ?? 0)} icon={DollarSign} iconClassName="bg-slate-100 text-slate-700" />
            <StatCard label="Avg order value" value={isLoading ? "…" : formatCurrency(summary?.avg_order_value ?? 0)} icon={ShoppingBag} iconClassName="bg-sky-50 text-sky-700" />
          </div>

          <Card className={CARD_SHELL}>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-base font-bold tracking-tight">Top customers</CardTitle>
              <p className="text-sm text-muted-foreground font-normal">
                Grouped by phone number · excludes cancelled orders
                {periodDays !== "0" ? ` · last ${periodDays} days` : ""}.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-border/60 text-muted-foreground">
                    <tr>
                      {showRestaurantCol && (
                        <th className="px-6 py-4 pl-5 text-xs font-semibold uppercase tracking-[0.06em]">Restaurant</th>
                      )}
                      <th className={`px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em] ${!showRestaurantCol ? "pl-5" : ""}`}>
                        Customer
                      </th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em]">Phone</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Orders</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Total spent</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Avg order</th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em]">First order</th>
                      <th className="px-6 py-4 pr-5 text-xs font-semibold uppercase tracking-[0.06em]">Last order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {isLoading && (
                      <tr>
                        <td colSpan={colSpan} className="px-6 py-12 text-center">
                          <Loader2 className="h-6 w-6 animate-spin text-primary inline" />
                        </td>
                      </tr>
                    )}
                    {!isLoading &&
                      rows.map((row) => (
                        <tr
                          key={`${row.restaurant_id}-${row.customer_phone}`}
                          className="transition-colors hover:bg-muted/70"
                        >
                          {showRestaurantCol && (
                            <td className="px-6 py-4 pl-5 font-medium">{row.restaurant_name}</td>
                          )}
                          <td className={`px-6 py-4 ${!showRestaurantCol ? "pl-5" : ""}`}>
                            <div className="font-semibold">{row.customer_name}</div>
                            {row.is_repeat && (
                              <Badge variant="outline" className="mt-1 text-[10px] rounded-md">
                                Repeat
                              </Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono text-xs">{row.customer_phone}</td>
                          <td className="px-6 py-4 text-right tabular-nums">{row.order_count}</td>
                          <td className="px-6 py-4 text-right font-medium tabular-nums">
                            {formatCurrency(row.total_spent)}
                          </td>
                          <td className="px-6 py-4 text-right tabular-nums">
                            {formatCurrency(row.avg_order_value)}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">{formatDate(row.first_order_at)}</td>
                          <td className="px-6 py-4 pr-5 text-muted-foreground">{formatDate(row.last_order_at)}</td>
                        </tr>
                      ))}
                    {!isLoading && rows.length === 0 && (
                      <tr>
                        <td colSpan={colSpan} className="px-6 py-8 text-center text-muted-foreground">
                          No customer data for this period.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
}) {
  return (
    <Card className="rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(31,41,55,0.04),0_14px_36px_-14px_rgba(249,115,22,0.2)] overflow-hidden hover:-translate-y-0.5 hover:border-primary/35 transition-all duration-200">
      <CardContent className="p-5 relative">
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rotate-12 rounded-3xl border-2 border-primary/15"
          aria-hidden
        />
        <div className="relative flex items-center justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground truncate">{label}</p>
            <p className="text-lg font-extrabold tracking-tight truncate">{value}</p>
          </div>
          <div className={cn("p-2.5 rounded-2xl shrink-0 shadow-sm", iconClassName || "bg-primary/10 text-primary")}>
            <Icon className="h-4 w-4" aria-hidden />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
