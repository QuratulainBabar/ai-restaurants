import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Phone,
  Clock,
  User,
  Truck,
  Package,
  FilterX,
  Search,
  ClipboardList,
  ShoppingBag,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  formatCurrency,
  OrderStatus,
} from "@/lib/restaurant";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { cn } from "@/lib/utils";

const CARD_SHADOW =
  "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)]";

interface Order {
  id: string;
  restaurant_id?: string;
  order_number: string;
  tracking_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_notes: string | null;
  status: OrderStatus;
  source: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  discount_amount: number;
  total_amount: number;
  driver_id: string | null;
  call_id: string | null;
  created_at: string;
  ai_extracted_data: any;
}
interface OrderItem {
  id: string;
  order_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  notes: string | null;
}
interface Driver {
  id: string;
  full_name: string;
  phone: string;
  status: string;
}
interface RestaurantOption {
  id: string;
  name: string;
}
interface Props {
  /** Filter to a specific status, or array of statuses, or 'all' */
  status?: OrderStatus | OrderStatus[] | "all";
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

/** Card accent theme per status (left border, item strip, primary CTA). */
const ORDER_CARD_THEME: Record<
  OrderStatus,
  { border: string; strip: string; stripIcon: string; action: string }
> = {
  pending: {
    border: "border-l-orange-500",
    strip: "bg-orange-50 border-orange-100",
    stripIcon: "text-orange-500",
    action: "bg-orange-500 hover:bg-orange-600 text-white border-transparent",
  },
  confirmed: {
    border: "border-l-sky-500",
    strip: "bg-sky-50 border-sky-100",
    stripIcon: "text-sky-500",
    action: "bg-sky-500 hover:bg-sky-600 text-white border-transparent",
  },
  preparing: {
    border: "border-l-orange-400",
    strip: "bg-orange-50 border-orange-100",
    stripIcon: "text-orange-500",
    action: "bg-orange-500 hover:bg-orange-600 text-white border-transparent",
  },
  ready: {
    border: "border-l-violet-500",
    strip: "bg-violet-50 border-violet-100",
    stripIcon: "text-violet-500",
    action: "bg-violet-500 hover:bg-violet-600 text-white border-transparent",
  },
  assigned: {
    border: "border-l-indigo-500",
    strip: "bg-indigo-50 border-indigo-100",
    stripIcon: "text-indigo-500",
    action: "bg-indigo-500 hover:bg-indigo-600 text-white border-transparent",
  },
  out_for_delivery: {
    border: "border-l-cyan-500",
    strip: "bg-cyan-50 border-cyan-100",
    stripIcon: "text-cyan-500",
    action: "bg-cyan-500 hover:bg-cyan-600 text-white border-transparent",
  },
  delivered: {
    border: "border-l-emerald-500",
    strip: "bg-emerald-50 border-emerald-100",
    stripIcon: "text-emerald-500",
    action: "bg-emerald-500 hover:bg-emerald-600 text-white border-transparent",
  },
  cancelled: {
    border: "border-l-red-400",
    strip: "bg-red-50 border-red-100",
    stripIcon: "text-red-400",
    action: "bg-red-500 hover:bg-red-600 text-white border-transparent",
  },
};

export function OrdersListView({ status = "all", title, description, icon }: Props) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [restaurantFilter, setRestaurantFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [orderNoFilter, setOrderNoFilter] = useState("");

  const statuses: OrderStatus[] | null =
    status === "all" ? null : Array.isArray(status) ? status : [status];

  const load = async () => {
    let q = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (statuses) q = q.in("status", statuses);
    const [o, i, d, r] = await Promise.all([
      q,
      supabase.from("order_items").select("*"),
      supabase.from("drivers").select("id, full_name, phone, status").eq("is_active", true),
      supabase.from("restaurants").select("id, name").order("name"),
    ]);
    if (o.data) setOrders(o.data as any);
    if (i.data) setItems(i.data as any);
    if (d.data) setDrivers(d.data as any);
    if (r.data) setRestaurants(r.data as RestaurantOption[]);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(statuses)]);

  // Realtime
  useEffect(() => {
    const ch = supabase
      .channel("orders-rt-" + (statuses?.join(",") ?? "all"))
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(statuses)]);

  const customerOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of orders) {
      const name = (o.customer_name || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!map.has(key)) map.set(key, name);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([key, name]) => ({ key, name }));
  }, [orders]);

  const restaurantMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of restaurants) map[r.id] = r.name;
    return map;
  }, [restaurants]);

  const hasActiveFilters =
    restaurantFilter !== "all" || customerFilter !== "all" || orderNoFilter.trim() !== "";

  const clearFilters = () => {
    setRestaurantFilter("all");
    setCustomerFilter("all");
    setOrderNoFilter("");
  };

  const filtered = orders.filter((o) => {
    if (restaurantFilter !== "all" && String(o.restaurant_id) !== restaurantFilter) return false;
    if (customerFilter !== "all" && (o.customer_name || "").trim().toLowerCase() !== customerFilter) {
      return false;
    }
    if (orderNoFilter.trim()) {
      const q = orderNoFilter.trim().toLowerCase();
      if (!o.order_number.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const updateStatus = async (id: string, next: OrderStatus, extra: Record<string, any> = {}) => {
    const { error } = await supabase.from("orders").update({ status: next, ...extra }).eq("id", id);
    if (error) toast({ variant: "destructive", title: "Failed", description: (error as any).message });
    else {
      toast({ title: `Order ${next.replace(/_/g, " ")}` });
      if (next === "confirmed" || next === "out_for_delivery") {
        supabase.functions.invoke("send-order-notification", { body: { order_id: id } }).catch(() => {});
      }
      load();
    }
  };

  const confirmOrder = (o: Order) =>
    updateStatus(o.id, "confirmed", { verified_at: new Date().toISOString() });

  const orderItems = (id: string) => items.filter((i) => i.order_id === id);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === "pending").length,
    [orders]
  );
  const activeCount = useMemo(
    () =>
      orders.filter((o) =>
        ["confirmed", "preparing", "ready", "assigned", "out_for_delivery"].includes(o.status)
      ).length,
    [orders]
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 animate-fade-in pb-4">
      {/* Hero — Dashboard language */}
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
              <div className="rounded-xl bg-white/15 p-2 text-white ring-1 ring-white/20 backdrop-blur-sm [&_svg]:h-5 [&_svg]:w-5">
                {icon ?? <ClipboardList className="h-5 w-5" aria-hidden />}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
            </div>
            {description && (
              <p className="max-w-xl text-sm text-white/75">{description}</p>
            )}
          </div>
          <p className="text-sm font-medium text-white/80 tabular-nums shrink-0">
            {filtered.length} {filtered.length === 1 ? "order" : "orders"}
            {hasActiveFilters ? " matching filters" : ""}
          </p>
        </div>
      </section>

      {/* Snapshot stats from loaded orders */}
      {status === "all" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatsCard
            title="Total shown"
            value={filtered.length}
            icon={ShoppingBag}
            iconClassName="bg-orange-50 text-orange-700"
          />
          <StatsCard
            title="New / pending"
            value={pendingCount}
            icon={Package}
            iconClassName="bg-amber-50 text-amber-800"
          />
          <StatsCard
            title="In progress"
            value={activeCount}
            icon={Truck}
            iconClassName="bg-slate-100 text-slate-700"
          />
        </div>
      )}

      {/* Filters */}
      <Card className={cn(CARD_SHADOW, "overflow-hidden")}>
        <CardHeader className="space-y-4 border-b border-border/60 pb-4">
          <div>
            <CardTitle className="text-base font-bold tracking-tight">Orders</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Filter by order number, customer, or restaurant
            </p>
          </div>
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Order no..."
                value={orderNoFilter}
                onChange={(e) => setOrderNoFilter(e.target.value)}
                className="h-9 rounded-xl border-border/80 bg-muted/30 pl-9 text-sm"
              />
            </div>

            <Select value={customerFilter} onValueChange={setCustomerFilter}>
              <SelectTrigger className="h-9 w-full rounded-xl border-border/80 bg-muted/30 text-sm">
                <SelectValue placeholder="Customer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Customers</SelectItem>
                {customerOptions.map((c) => (
                  <SelectItem key={c.key} value={c.key}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={restaurantFilter} onValueChange={setRestaurantFilter}>
              <SelectTrigger className="h-9 w-full rounded-xl border-border/80 bg-muted/30 text-sm">
                <SelectValue placeholder="Restaurant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Restaurants</SelectItem>
                {restaurants.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="h-9 w-full rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground sm:col-span-3 sm:w-auto sm:justify-self-start"
              >
                <FilterX className="mr-1 h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-3">
          {filtered.map((o) => {
            const its = orderItems(o.id);
            const driver = drivers.find((d) => d.id === o.driver_id);
            const theme = ORDER_CARD_THEME[o.status];
            const restaurantName = o.restaurant_id ? restaurantMap[o.restaurant_id] : null;
            const itemPreview = its
              .slice(0, 3)
              .map((i) => `${i.quantity}x ${i.item_name}`)
              .join(" • ");

            return (
              <Card
                key={o.id}
                className={cn(
                  "overflow-hidden rounded-2xl border-border/70 border-l-4 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_8px_24px_-12px_rgba(15,40,35,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                  theme.border,
                )}
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[15px] font-bold tracking-tight">
                          {o.order_number}
                        </span>
                        <Badge
                          className={cn("rounded-full font-medium", ORDER_STATUS_COLORS[o.status])}
                          variant="outline"
                        >
                          {ORDER_STATUS_LABELS[o.status]}
                        </Badge>
                        <Badge variant="secondary" className="rounded-full capitalize font-normal">
                          {o.source}
                        </Badge>
                        {restaurantName && (
                          <Badge
                            variant="outline"
                            className="rounded-full font-normal text-muted-foreground"
                          >
                            {restaurantName}
                          </Badge>
                        )}
                        {o.call_id && (
                          <Badge variant="outline" className="rounded-full">
                            <Phone className="mr-1 h-3 w-3" />
                            Call
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="font-medium">{o.customer_name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                          <span>{o.customer_phone}</span>
                        </div>
                        {driver && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Truck className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              Driver:{" "}
                              <span className="font-medium text-foreground">{driver.full_name}</span>
                            </span>
                          </div>
                        )}
                      </div>

                      <div
                        className={cn(
                          "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm",
                          theme.strip,
                        )}
                      >
                        <Package className={cn("mt-0.5 h-4 w-4 shrink-0", theme.stripIcon)} />
                        <p className="min-w-0 leading-relaxed">
                          <span className="font-semibold text-foreground">
                            {its.length} item{its.length !== 1 ? "s" : ""}
                          </span>
                          {its.length > 0 ? (
                            <span className="text-muted-foreground">
                              {" "}
                              • {itemPreview}
                              {its.length > 3 ? "…" : ""}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end sm:text-right">
                      <span className="text-xl font-extrabold tabular-nums tracking-tight">
                        {formatCurrency(o.total_amount)}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground sm:justify-end">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {new Date(o.created_at).toLocaleString()}
                      </span>
                      <div className="mt-1 flex flex-wrap gap-2 sm:justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl"
                          onClick={() => navigate(`/orders/${o.id}`)}
                        >
                          Details
                        </Button>
                        {o.status === "pending" && (
                          <Button
                            size="sm"
                            className={cn("rounded-xl", theme.action)}
                            onClick={() => confirmOrder(o)}
                          >
                            Confirm
                          </Button>
                        )}
                        {o.status === "confirmed" && (
                          <Button
                            size="sm"
                            className={cn("rounded-xl", theme.action)}
                            onClick={() => updateStatus(o.id, "preparing")}
                          >
                            Start prep
                          </Button>
                        )}
                        {o.status === "preparing" && (
                          <Button
                            size="sm"
                            className={cn("rounded-xl", theme.action)}
                            onClick={() => updateStatus(o.id, "ready")}
                          >
                            Ready
                          </Button>
                        )}
                        {o.status === "assigned" && (
                          <Button
                            size="sm"
                            className={cn("rounded-xl", theme.action)}
                            onClick={() => updateStatus(o.id, "out_for_delivery")}
                          >
                            Out for delivery
                          </Button>
                        )}
                        {o.status === "out_for_delivery" && (
                          <Button
                            size="sm"
                            className={cn("rounded-xl", theme.action)}
                            onClick={() =>
                              updateStatus(o.id, "delivered", {
                                delivered_at: new Date().toISOString(),
                              })
                            }
                          >
                            Delivered
                          </Button>
                        )}
                        {o.status !== "cancelled" && o.status !== "delivered" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => {
                              if (confirm("Cancel order?")) updateStatus(o.id, "cancelled");
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-14 text-center">
              <div className="mb-3 rounded-2xl bg-orange-50 p-3 text-orange-600">
                <ClipboardList className="h-7 w-7" aria-hidden />
              </div>
              <p className="text-sm font-medium text-foreground">
                {hasActiveFilters ? "No orders match these filters" : "No orders here"}
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {hasActiveFilters
                  ? "Clear filters or try a different order number, customer, or restaurant."
                  : "New orders will show up here as they come in."}
              </p>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 rounded-xl"
                  onClick={clearFilters}
                >
                  <FilterX className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
