import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown, Loader2, Search, Store, Mail, User, Users, Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

type MemberRow = {
  id: string;
  restaurant_id: string;
  user_id: string;
  member_role: string;
  created_at: string;
};

type OwnerRow = MemberRow & {
  restaurant_name: string;
  owner_email: string;
  owner_full_name: string | null;
};

const AVATAR_TONES = [
  "bg-orange-100 text-orange-800",
  "bg-amber-100 text-amber-800",
  "bg-stone-200 text-stone-700",
  "bg-slate-200 text-slate-700",
  "bg-rose-100 text-rose-800",
  "bg-yellow-100 text-yellow-800",
];

function avatarTone(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i) * (i + 1)) % AVATAR_TONES.length;
  return AVATAR_TONES[hash];
}

const CARD_SHADOW =
  "rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)]";

async function loadOwners(): Promise<OwnerRow[]> {
  const { data: members, error: mErr } = await supabase
    .from("restaurant_members")
    .select("id, restaurant_id, user_id, member_role, created_at")
    .eq("member_role", "owner")
    .order("created_at", { ascending: false });
  if (mErr) throw mErr;
  const mrows = (members as MemberRow[]) ?? [];
  if (!mrows.length) return [];

  const restaurantIds = [...new Set(mrows.map((m) => m.restaurant_id))];
  const userIds = [...new Set(mrows.map((m) => m.user_id))];

  const [{ data: restaurants }, { data: profiles }] = await Promise.all([
    supabase.from("restaurants").select("id, name").in("id", restaurantIds),
    supabase.from("profiles").select("id, email, full_name").in("id", userIds),
  ]);

  const nameByRestaurant = Object.fromEntries(
    ((restaurants as { id: string; name: string }[]) ?? []).map((r) => [r.id, r.name])
  );
  const profileByUser = Object.fromEntries(
    ((profiles as { id: string; email: string; full_name: string | null }[]) ?? []).map((p) => [
      p.id,
      { email: p.email ?? "", full_name: p.full_name },
    ])
  );

  return mrows.map((m) => {
    const prof = profileByUser[m.user_id] ?? { email: "", full_name: null as string | null };
    return {
      ...m,
      restaurant_name: nameByRestaurant[m.restaurant_id] ?? "Unknown restaurant",
      owner_email: prof.email,
      owner_full_name: prof.full_name,
    };
  });
}

export default function RestaurantOwnersPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: rows = [], isLoading, error } = useQuery({
    queryKey: ["restaurant-owners"],
    queryFn: loadOwners,
    refetchInterval: 60000,
  });

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.trim().toLowerCase();
    return rows.filter(
      (r) =>
        r.restaurant_name.toLowerCase().includes(q) ||
        (r.owner_email && r.owner_email.toLowerCase().includes(q)) ||
        (r.owner_full_name && r.owner_full_name.toLowerCase().includes(q))
    );
  }, [rows, searchQuery]);

  const uniqueRestaurants = useMemo(
    () => new Set(rows.map((r) => r.restaurant_id)).size,
    [rows]
  );
  const uniqueOwners = useMemo(() => new Set(rows.map((r) => r.user_id)).size, [rows]);

  if (error) {
    return (
      <div className="mx-auto max-w-[1400px] p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        <p className="font-bold">Error loading restaurant owners</p>
        <p className="text-sm">{(error as Error).message}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 animate-fade-in pb-4">
      {/* Hero band — same language as Dashboard / Customers */}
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
              <div className="rounded-xl bg-white/15 p-2 ring-1 ring-white/20 backdrop-blur-sm">
                <Crown className="h-5 w-5 text-white" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Restaurant owners
              </h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">
              Profiles linked as owner on each restaurant
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className={CARD_SHADOW}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-8 w-16" />
                    </div>
                    <Skeleton className="h-10 w-10 rounded-2xl shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        ) : (
          <>
            <StatsCard
              title="Owner memberships"
              value={rows.length}
              icon={Crown}
              iconClassName="bg-orange-50 text-orange-700"
            />
            <StatsCard
              title="Restaurants"
              value={uniqueRestaurants}
              icon={Building2}
              iconClassName="bg-amber-50 text-amber-800"
            />
            <StatsCard
              title="Unique owners"
              value={uniqueOwners}
              icon={Users}
              iconClassName="bg-slate-100 text-slate-700"
            />
          </>
        )}
      </div>

      {/* Owners table */}
      <Card className={cn(CARD_SHADOW, "overflow-hidden")}>
        <CardHeader className="flex flex-col gap-4 space-y-0 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold tracking-tight">
              All owner memberships
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "record" : "records"}
              {searchQuery.trim() ? " matching your search" : ""}
            </p>
          </div>
          <div className="relative w-full sm:w-[300px]">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              placeholder="Search by restaurant, name, or email…"
              className="rounded-xl border-border/80 bg-muted/30 pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="m-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-12 text-center">
              <div className="mb-3 rounded-2xl bg-orange-50 p-3 text-orange-600">
                <Crown className="h-7 w-7" aria-hidden />
              </div>
              <p className="text-sm font-medium text-foreground">
                {rows.length === 0
                  ? "No restaurant owners found."
                  : "No rows match your search."}
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {rows.length === 0
                  ? "Owner memberships will appear here once restaurants are linked to owners."
                  : "Try a different restaurant name, owner name, or email."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/60">
                    <TableHead className="pl-5 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Restaurant
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Owner
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Email
                    </TableHead>
                    <TableHead className="pr-5 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Linked
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((row) => {
                    const displayName = row.owner_full_name || "—";
                    const initials = row.owner_full_name
                      ? row.owner_full_name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                      : "?";
                    return (
                      <TableRow
                        key={row.id}
                        className="border-border/50 transition-colors hover:bg-muted/70"
                      >
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                              <Store className="h-4 w-4" aria-hidden />
                            </div>
                            <span className="font-semibold text-foreground">
                              {row.restaurant_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 rounded-xl">
                              <AvatarFallback
                                className={cn(
                                  "rounded-xl text-xs font-bold",
                                  avatarTone(row.owner_full_name || row.owner_email || "?")
                                )}
                              >
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex items-center gap-2 min-w-0">
                              <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                              <span className="truncate font-medium text-foreground">
                                {displayName}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            <span className="truncate">{row.owner_email || "—"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="pr-5 text-sm text-muted-foreground tabular-nums">
                          {row.created_at
                            ? format(new Date(row.created_at), "MMM d, yyyy")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
