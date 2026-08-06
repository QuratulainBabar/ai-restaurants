import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layers, Plus, Save, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Cuisine = { id: string; name: string };
type Restaurant = { id: string; name: string };
type RestaurantCuisine = { restaurant_id: string; cuisine_id: string };

export default function Cuisines() {
  const { role } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [newCuisine, setNewCuisine] = useState("");
  const [savingCuisine, setSavingCuisine] = useState(false);
  const [editCuisineId, setEditCuisineId] = useState<string | null>(null);
  const [selectedRestaurantIds, setSelectedRestaurantIds] = useState<string[]>([]);
  const [savingLinks, setSavingLinks] = useState(false);

  const { data: cuisines = [], isLoading: cuisinesLoading, refetch: refetchCuisines } = useQuery({
    queryKey: ["cuisines"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cuisines").select("*").order("name", { ascending: true });
      if (error) throw error;
      return (data as Cuisine[]) ?? [];
    },
  });

  const { data: restaurants = [], isLoading: restaurantsLoading } = useQuery({
    queryKey: ["restaurants-basic"],
    queryFn: async () => {
      const { data, error } = await supabase.from("restaurants").select("id,name").order("name", { ascending: true });
      if (error) throw error;
      return (data as Restaurant[]) ?? [];
    },
  });

  const { data: links = [], isLoading: linksLoading, refetch: refetchLinks } = useQuery({
    queryKey: ["restaurant-cuisines"],
    queryFn: async () => {
      const { data, error } = await supabase.from("restaurant_cuisines").select("restaurant_id,cuisine_id");
      if (error) throw error;
      return (data as RestaurantCuisine[]) ?? [];
    },
  });

  const cuisineToRestaurantNames = useMemo(() => {
    const restaurantNameById = Object.fromEntries(restaurants.map((r) => [r.id, r.name]));
    const map: Record<string, string[]> = {};
    for (const link of links) {
      const n = restaurantNameById[link.restaurant_id];
      if (!n) continue;
      if (!map[link.cuisine_id]) map[link.cuisine_id] = [];
      map[link.cuisine_id].push(n);
    }
    return map;
  }, [links, restaurants]);

  const filteredCuisines = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cuisines;
    return cuisines.filter((c) => c.name.toLowerCase().includes(q));
  }, [cuisines, search]);

  if (role !== "super_admin") {
    return (
      <div className="p-8 text-center">
        <h1 className="text-xl font-semibold">Super admin only</h1>
        <p className="text-muted-foreground text-sm mt-2">You do not have permission to manage cuisines.</p>
      </div>
    );
  }

  const isLoading = cuisinesLoading || restaurantsLoading || linksLoading;

  async function addCuisine() {
    const name = newCuisine.trim().replace(/\s+/g, " ");
    if (!name) return;
    setSavingCuisine(true);
    try {
      const { error } = await supabase.from("cuisines").upsert({ name }, { onConflict: "name" });
      if (error) throw error;
      setNewCuisine("");
      await refetchCuisines();
      toast({ title: "Cuisine saved" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Could not save cuisine", description: e?.message ?? String(e) });
    } finally {
      setSavingCuisine(false);
    }
  }

  function openManageRestaurants(cuisineId: string) {
    const current = links.filter((l) => l.cuisine_id === cuisineId).map((l) => l.restaurant_id);
    setSelectedRestaurantIds(current);
    setEditCuisineId(cuisineId);
  }

  async function saveCuisineRestaurants() {
    if (!editCuisineId) return;
    setSavingLinks(true);
    try {
      const cuisineId = editCuisineId;
      const { error: delErr } = await supabase.from("restaurant_cuisines").delete().eq("cuisine_id", cuisineId);
      if (delErr) throw delErr;
      if (selectedRestaurantIds.length) {
        const payload = selectedRestaurantIds.map((restaurant_id) => ({ restaurant_id, cuisine_id: cuisineId }));
        const { error: insErr } = await supabase.from("restaurant_cuisines").insert(payload);
        if (insErr) throw insErr;
      }
      await refetchLinks();
      setEditCuisineId(null);
      setSelectedRestaurantIds([]);
      toast({ title: "Cuisine links updated" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Could not update links", description: e?.message ?? String(e) });
    } finally {
      setSavingLinks(false);
    }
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
                <Layers className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Cuisines</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">
              Manage cuisine types and link them with restaurants.
            </p>
          </div>
        </div>
      </section>

      <Card className="rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-base font-bold tracking-tight">Add Cuisine</CardTitle>
          <p className="text-sm text-muted-foreground">Create a new cuisine type for restaurants to use</p>
        </CardHeader>
        <CardContent className="flex gap-2 pt-5">
          <Input
            value={newCuisine}
            onChange={(e) => setNewCuisine(e.target.value)}
            placeholder="e.g. Italian"
            className="rounded-xl border-border/80 bg-muted/30"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void addCuisine();
              }
            }}
          />
          <Button className="rounded-xl shrink-0" onClick={() => void addCuisine()} disabled={savingCuisine}>
            <Plus className="h-4 w-4 mr-2" />
            {savingCuisine ? "Saving..." : "Add"}
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/70 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)] overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-base font-bold tracking-tight">All Cuisines</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {filteredCuisines.length} {filteredCuisines.length === 1 ? "cuisine" : "cuisines"}
                {search.trim() ? " matching your search" : ""}
              </p>
            </div>
            <div className="relative w-full sm:w-[260px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="rounded-xl border-border/80 bg-muted/30 pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search cuisines..."
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="text-muted-foreground text-sm p-6">Loading...</p>
          ) : filteredCuisines.length === 0 ? (
            <div className="m-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-12 text-center">
              <div className="mb-3 rounded-2xl bg-orange-50 p-3 text-orange-600">
                <Layers className="h-7 w-7" aria-hidden />
              </div>
              <p className="text-sm font-medium text-foreground">No cuisines found.</p>
              <p className="mt-1 text-xs text-muted-foreground">Add a cuisine above to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border/60">
                  <TableHead className="pl-5 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    Linked Restaurants
                  </TableHead>
                  <TableHead className="pr-5 text-right text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCuisines.map((c) => (
                  <TableRow key={c.id} className="border-border/50 transition-colors hover:bg-muted/70">
                    <TableCell className="pl-5 font-semibold">{c.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(cuisineToRestaurantNames[c.id] ?? []).slice(0, 5).map((name) => (
                          <Badge key={`${c.id}-${name}`} variant="secondary" className="rounded-md">
                            {name}
                          </Badge>
                        ))}
                        {(cuisineToRestaurantNames[c.id] ?? []).length > 5 && (
                          <Badge variant="outline" className="rounded-md">
                            +{(cuisineToRestaurantNames[c.id] ?? []).length - 5} more
                          </Badge>
                        )}
                        {(cuisineToRestaurantNames[c.id] ?? []).length === 0 && (
                          <span className="text-muted-foreground text-xs">Not linked</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-xl"
                        onClick={() => openManageRestaurants(c.id)}
                      >
                        Manage restaurants
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editCuisineId} onOpenChange={(open) => !open && setEditCuisineId(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold tracking-tight">Link Restaurants</DialogTitle>
          </DialogHeader>
          <div className="max-h-[50vh] overflow-y-auto space-y-2 py-4 pr-1">
            {restaurants.length > 0 && (
              <label className="flex items-center gap-2 rounded-xl border border-primary/20 bg-background p-2.5 cursor-pointer sticky top-0 z-[1] shadow-sm">
                <input
                  type="checkbox"
                  checked={restaurants.length > 0 && selectedRestaurantIds.length === restaurants.length}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate =
                        selectedRestaurantIds.length > 0 &&
                        selectedRestaurantIds.length < restaurants.length;
                    }
                  }}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedRestaurantIds(restaurants.map((r) => r.id));
                    } else {
                      setSelectedRestaurantIds([]);
                    }
                  }}
                />
                <span className="font-medium text-sm">Select All</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {selectedRestaurantIds.length}/{restaurants.length}
                </span>
              </label>
            )}
            {restaurants.map((r) => {
              const checked = selectedRestaurantIds.includes(r.id);
              return (
                <label
                  key={r.id}
                  className="flex items-center gap-2 rounded-xl border border-border/70 p-2.5 cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRestaurantIds((prev) => [...prev, r.id]);
                      } else {
                        setSelectedRestaurantIds((prev) => prev.filter((id) => id !== r.id));
                      }
                    }}
                  />
                  <span>{r.name}</span>
                </label>
              );
            })}
            {restaurants.length === 0 && <p className="text-muted-foreground text-sm">No restaurants available.</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setEditCuisineId(null)}>
              Cancel
            </Button>
            <Button className="rounded-xl" onClick={() => void saveCuisineRestaurants()} disabled={savingLinks}>
              <Save className="h-4 w-4 mr-2" />
              {savingLinks ? "Saving..." : "Save links"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
