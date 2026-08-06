import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getApiBase } from "@/lib/apiBase";
import { getToken } from "@/lib/authStorage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Wallet, 
  TrendingUp, 
  Store, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Loader2
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReChartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { cn } from "@/lib/utils";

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
  summary: {
    total_sales: number;
    total_orders: number;
    total_admin_earning: number;
    total_restaurant_earning: number;
  };
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val);
}

export default function Earnings() {
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>("all");

  const { data, isLoading, error } = useQuery<EarningStats>({
    queryKey: ["super-admin-earnings"],
    queryFn: async () => {
      const token = getToken();
      const res = await fetch(`${getApiBase()}/api/stats/earnings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch earnings");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const restaurants = data?.restaurants ?? [];
  const displayedRestaurants = useMemo(
    () =>
      selectedRestaurantId === "all"
        ? restaurants
        : restaurants.filter((r) => r.restaurant_id === selectedRestaurantId),
    [restaurants, selectedRestaurantId]
  );

  const selectedRestaurantName = useMemo(() => {
    if (selectedRestaurantId === "all") return "All Restaurants";
    return restaurants.find((r) => r.restaurant_id === selectedRestaurantId)?.restaurant_name || "Selected Restaurant";
  }, [restaurants, selectedRestaurantId]);

  const displayedSummary = useMemo(
    () =>
      displayedRestaurants.reduce(
        (acc, row) => {
          acc.total_sales += row.total_sales;
          acc.total_orders += row.order_count;
          acc.total_admin_earning += row.admin_earning;
          acc.total_restaurant_earning += row.restaurant_earning;
          return acc;
        },
        {
          total_sales: 0,
          total_orders: 0,
          total_admin_earning: 0,
          total_restaurant_earning: 0,
        }
      ),
    [displayedRestaurants]
  );

  const pieData = useMemo(
    () => [
      { name: "Admin (Commission)", value: displayedSummary.total_admin_earning, color: "hsl(var(--primary))" },
      {
        name: "Restaurants Share",
        value: displayedSummary.total_restaurant_earning,
        color: "hsl(var(--status-available))",
      },
    ],
    [displayedSummary.total_admin_earning, displayedSummary.total_restaurant_earning]
  );

  const chartData = useMemo(
    () =>
      displayedRestaurants.map((r) => ({
        name: r.restaurant_name,
        Sales: r.total_sales,
        Admin: r.admin_earning,
        Restaurant: r.restaurant_earning,
      })),
    [displayedRestaurants]
  );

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
        <p className="font-bold">Error loading earnings</p>
        <p className="text-sm">{(error as Error).message}</p>
      </div>
    );
  }

  const cardShell =
    "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden";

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
                <Wallet className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Platform Earnings</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">Global revenue and commission analytics</p>
          </div>
          <Select value={selectedRestaurantId} onValueChange={setSelectedRestaurantId}>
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

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Platform Sales" 
          value={formatCurrency(displayedSummary.total_sales)} 
          icon={TrendingUp} 
          trend="+12.5%" 
          isPositive={true}
          description="Gross sales across all locations"
          iconClassName="bg-orange-50 text-orange-700"
        />
        <StatCard 
          title="Admin Earnings" 
          value={formatCurrency(displayedSummary.total_admin_earning)} 
          icon={DollarSign} 
          trend="+8.2%" 
          isPositive={true}
          description="Total commissions collected"
          highlight
        />
        <StatCard 
          title="Restaurant Earnings" 
          value={formatCurrency(displayedSummary.total_restaurant_earning)} 
          icon={Store} 
          trend="+14.1%" 
          isPositive={true}
          description="Net revenue for restaurant partners"
          iconClassName="bg-emerald-50 text-emerald-700"
        />
        <StatCard 
          title="Total Orders" 
          value={displayedSummary.total_orders.toString()} 
          icon={BarChartIcon} 
          trend="+20.4%" 
          isPositive={true}
          description="Completed deliveries"
          iconClassName="bg-slate-100 text-slate-700"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className={cn(cardShell, "lg:col-span-2")}>
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-base font-bold tracking-tight flex items-center gap-2">
              <BarChartIcon className="h-5 w-5 text-primary" />
              {selectedRestaurantId === "all" ? "Restaurant-wise Revenue" : `${selectedRestaurantName} Revenue`}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(value) => `$${value}`} />
                  <ReChartsTooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: any) => formatCurrency(value)}
                  />
                  <Legend iconType="circle" />
                  <Bar dataKey="Admin" name="Admin Profit" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={20} />
                  <Bar dataKey="Restaurant" name="Restaurant Share" fill="hsl(var(--status-available))" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={cardShell}>
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-base font-bold tracking-tight flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-primary" />
              {selectedRestaurantId === "all" ? "Profit Split" : `${selectedRestaurantName} Profit Split`}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center pt-5">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ReChartsTooltip 
                     contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))' }}
                     formatter={(value: any) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full space-y-3 mt-4">
              {pieData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/50">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm font-medium">{item.name}</span>
                  </div>
                  <span className="text-sm font-bold">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className={cardShell}>
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-base font-bold tracking-tight">Detailed Restaurant Earnings</CardTitle>
          <p className="text-sm text-muted-foreground">
            {displayedRestaurants.length} {displayedRestaurants.length === 1 ? "restaurant" : "restaurants"}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border/60 text-muted-foreground">
                <tr>
                  <th className="px-6 py-4 pl-5 text-xs font-semibold uppercase tracking-[0.06em]">Restaurant</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em]">Commission</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Orders</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Total Sales</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Admin Profit</th>
                  <th className="px-6 py-4 pr-5 text-right text-xs font-semibold uppercase tracking-[0.06em]">Net Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {displayedRestaurants.map((r) => (
                  <tr key={r.restaurant_id} className="hover:bg-muted/70 transition-colors group">
                    <td className="px-6 py-4 pl-5 font-semibold text-foreground">{r.restaurant_name}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold">
                        {r.commission_rate}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-muted-foreground tabular-nums">{r.order_count}</td>
                    <td className="px-6 py-4 text-right font-medium tabular-nums">{formatCurrency(r.total_sales)}</td>
                    <td className="px-6 py-4 text-right text-primary font-bold tabular-nums">{formatCurrency(r.admin_earning)}</td>
                    <td className="px-6 py-4 pr-5 text-right text-status-available font-bold tabular-nums">{formatCurrency(r.restaurant_earning)}</td>
                  </tr>
                ))}
                {displayedRestaurants.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                      No earnings data found for the selected restaurant.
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

function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  isPositive, 
  description,
  highlight = false,
  iconClassName,
}: { 
  title: string; 
  value: string; 
  icon: any; 
  trend: string; 
  isPositive: boolean; 
  description: string;
  highlight?: boolean;
  iconClassName?: string;
}) {
  return (
    <Card className={cn(
      "rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 border-border/70",
      highlight
        ? "bg-primary text-primary-foreground shadow-[0_14px_36px_-14px_rgba(249,115,22,0.45)] border-transparent"
        : "shadow-[0_1px_2px_rgba(31,41,55,0.04),0_14px_36px_-14px_rgba(249,115,22,0.2)] hover:border-primary/35"
    )}>
      <CardContent className="p-5 relative">
        {!highlight && (
          <div
            className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rotate-12 rounded-3xl border-2 border-primary/15"
            aria-hidden
          />
        )}
        <div className="relative flex items-start justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <p className={cn("text-[11px] font-bold uppercase tracking-[0.1em]", highlight ? "text-primary-foreground/80" : "text-muted-foreground")}>
              {title}
            </p>
            <p className="text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn(
                "flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded-full",
                highlight 
                  ? "bg-white/20 text-white" 
                  : isPositive ? "bg-status-available/20 text-status-available" : "bg-destructive/20 text-destructive"
              )}>
                {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {trend}
              </span>
              <span className={cn("text-[10px]", highlight ? "text-primary-foreground/60" : "text-muted-foreground")}>
                vs last month
              </span>
            </div>
          </div>
          <div className={cn(
            "p-3 rounded-2xl shrink-0 shadow-sm",
            highlight ? "bg-white/20" : (iconClassName || "bg-primary/10 text-primary")
          )}>
            <Icon className={cn("h-5 w-5", highlight ? "text-white" : "")} />
          </div>
        </div>
        <p className={cn("relative mt-4 text-[10px] italic", highlight ? "text-primary-foreground/70" : "text-muted-foreground/80")}>
          {description}
        </p>
      </CardContent>
    </Card>
  );
}
