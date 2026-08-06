import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UtensilsCrossed, Loader2, DollarSign, ShoppingCart } from "lucide-react";
import { getApiBase } from "@/lib/apiBase";
import { getToken } from "@/lib/authStorage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatsCard } from "@/components/dashboard/StatsCard";

interface EarningStats {
  restaurants: {
    restaurant_id: string;
    restaurant_name: string;
  }[];
}

interface ItemReportRow {
  restaurant_id: string;
  restaurant_name: string;
  menu_item_id: string | null;
  item_name: string;
  quantity_sold: number;
  order_count: number;
  revenue: number;
}

interface ItemReportResponse {
  items: ItemReportRow[];
}

const CARD_SHELL =
  "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden";

export default function ItemReportPage() {
  const [restaurantId, setRestaurantId] = useState("all");

  const { data: earningsMeta, isLoading: metaLoading, error: metaError } = useQuery<EarningStats>({
    queryKey: ["restaurant-reports"],
    queryFn: async () => {
      const token = getToken();
      const res = await fetch(`${getApiBase()}/api/stats/earnings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load restaurants for filter");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const {
    data: itemData,
    isLoading: itemsLoading,
    error: itemsError,
  } = useQuery<ItemReportResponse>({
    queryKey: ["item-reports", restaurantId],
    queryFn: async () => {
      const token = getToken();
      const params = new URLSearchParams();
      if (restaurantId !== "all") {
        params.set("restaurant_id", restaurantId);
      }
      const qs = params.toString();
      const url = `${getApiBase()}/api/stats/item-reports${qs ? `?${qs}` : ""}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch item reports");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const restaurants = earningsMeta?.restaurants || [];
  const itemRows = itemData?.items || [];
  const itemTotals = useMemo(
    () =>
      itemRows.reduce(
        (acc, row) => {
          acc.revenue += row.revenue;
          acc.units += row.quantity_sold;
          return acc;
        },
        { revenue: 0, units: 0 }
      ),
    [itemRows]
  );

  const showRestaurantCol = restaurantId === "all";
  const itemTableColSpan = showRestaurantCol ? 5 : 4;

  const fmtCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

  if (metaLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (metaError) {
    return (
      <div className="mx-auto max-w-[1400px] p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        <p className="font-bold">Error loading item report</p>
        <p className="text-sm">{(metaError as Error).message}</p>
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
                <UtensilsCrossed className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Item report</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">Menu item sales from completed deliveries</p>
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

      {itemsError ? (
        <div className="p-6 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
          <p className="font-bold">Error loading item data</p>
          <p className="text-sm">{(itemsError as Error).message}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <StatsCard
              title="Item revenue"
              value={itemsLoading ? "…" : fmtCurrency(itemTotals.revenue)}
              icon={DollarSign}
              iconClassName="bg-orange-50 text-orange-700"
            />
            <StatsCard
              title="Units sold"
              value={itemsLoading ? "…" : itemTotals.units}
              icon={ShoppingCart}
              iconClassName="bg-emerald-50 text-emerald-700"
            />
            <StatsCard
              title="SKU rows"
              value={itemsLoading ? "…" : itemRows.length}
              icon={UtensilsCrossed}
              iconClassName="bg-slate-100 text-slate-700"
            />
          </div>

          <Card className={CARD_SHELL}>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-base font-bold tracking-tight">Menu item report</CardTitle>
              <p className="text-sm text-muted-foreground font-normal">
                Line items from delivered and completed orders only.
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
                        Item
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Quantity</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Orders</th>
                      <th className="px-6 py-4 pr-5 text-right text-xs font-semibold uppercase tracking-[0.06em]">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {itemsLoading && (
                      <tr>
                        <td colSpan={itemTableColSpan} className="px-6 py-12 text-center text-muted-foreground">
                          <Loader2 className="h-6 w-6 animate-spin text-primary inline" />
                        </td>
                      </tr>
                    )}
                    {!itemsLoading &&
                      itemRows.map((row, idx) => (
                        <tr
                          key={`${row.restaurant_id}-${row.menu_item_id ?? "na"}-${row.item_name}-${idx}`}
                          className="transition-colors hover:bg-muted/70"
                        >
                          {showRestaurantCol && (
                            <td className="px-6 py-4 pl-5 font-medium text-foreground">{row.restaurant_name}</td>
                          )}
                          <td className={`px-6 py-4 ${!showRestaurantCol ? "pl-5" : ""}`}>
                            <span className="font-semibold text-foreground">{row.item_name}</span>
                            {row.menu_item_id && (
                              <span className="block text-xs text-muted-foreground font-mono truncate max-w-[220px]">
                                {row.menu_item_id}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right tabular-nums">{row.quantity_sold}</td>
                          <td className="px-6 py-4 text-right tabular-nums">{row.order_count}</td>
                          <td className="px-6 py-4 pr-5 text-right font-medium tabular-nums">{fmtCurrency(row.revenue)}</td>
                        </tr>
                      ))}
                    {!itemsLoading && itemRows.length === 0 && (
                      <tr>
                        <td colSpan={itemTableColSpan} className="px-6 py-8 text-center text-muted-foreground">
                          No item sales for the selected restaurant.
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
