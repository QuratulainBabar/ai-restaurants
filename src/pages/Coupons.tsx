import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogBody } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Pencil, Plus, Ticket, Trash2, Search, Calendar, Hash } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/restaurant";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useActiveRestaurant } from "@/hooks/useActiveRestaurant";
import { DealsImportButton } from "@/components/deals/DealsImportButton";
import { cn } from "@/lib/utils";

interface Discount { 
  id: string; 
  code: string; 
  description: string | null; 
  discount_type: string; 
  discount_value: number; 
  min_order_amount: number; 
  max_uses: number | null; 
  used_count: number; 
  starts_at: string | null; 
  ends_at: string | null; 
  is_active: boolean;
  restaurant_id: string;
}

export default function Coupons() {
  const { toast } = useToast();
  const { restaurantId, loading: activeRestaurantLoading } = useActiveRestaurant();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [discDialog, setDiscDialog] = useState(false);
  const [editDisc, setEditDisc] = useState<Discount | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const load = useCallback(async () => {
    if (!restaurantId) return;
    const { data, error } = await supabase
      .from("discounts")
      .select("*")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false });

    if (error) {
      toast({ variant: "destructive", title: "Failed to load", description: error.message });
      return;
    }
    setDiscounts(data as Discount[]);
  }, [restaurantId]);

  useEffect(() => {
    if (activeRestaurantLoading) return;
    if (!restaurantId) {
      setDiscounts([]);
      return;
    }
    void load();
  }, [restaurantId, activeRestaurantLoading, load]);

  const saveDiscount = async (form: Partial<Discount>) => {
    if (!restaurantId) return;
    const payload = {
      code: (form.code || "").toUpperCase(),
      description: form.description || null,
      discount_type: form.discount_type || "percentage",
      discount_value: Number(form.discount_value) || 0,
      min_order_amount: Number(form.min_order_amount) || 0,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
      is_active: form.is_active ?? true,
      restaurant_id: restaurantId,
    };

    const res = editDisc 
      ? await supabase.from("discounts").update(payload).eq("id", editDisc.id) 
      : await supabase.from("discounts").insert(payload);

    if (res.error) {
      toast({ variant: "destructive", title: "Failed to save", description: res.error.message });
    } else {
      toast({ title: "Discount code saved successfully" });
      setDiscDialog(false);
      setEditDisc(null);
      load();
    }
  };

  const deleteDiscount = async (id: string) => {
    if (!confirm("Are you sure you want to delete this coupon?")) return;
    const { error } = await supabase.from("discounts").delete().eq("id", id);
    if (error) {
      toast({ variant: "destructive", title: "Delete failed", description: error.message });
    } else {
      toast({ title: "Coupon deleted" });
      load();
    }
  };

  const filteredDiscounts = discounts.filter(d => 
    d.code.toLowerCase().includes(searchQuery.toLowerCase()) || 
    d.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (activeRestaurantLoading) {
    return <p className="text-muted-foreground p-8">Loading coupons...</p>;
  }

  if (!restaurantId) {
    return (
      <div className="mx-auto max-w-[1400px] rounded-2xl border border-dashed bg-muted/20 p-8 text-center text-muted-foreground m-6">
        <p className="font-medium text-foreground">No restaurant selected</p>
        <p className="text-sm mt-1">Select a restaurant to manage coupon codes.</p>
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
                <Ticket className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Coupon Codes</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">Manage promotional discounts and vouchers</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <DealsImportButton
              restaurantId={restaurantId}
              type="discounts"
              onImported={() => void load()}
              buttonClassName="rounded-xl border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            />
            <Dialog open={discDialog} onOpenChange={(o) => { setDiscDialog(o); if (!o) setEditDisc(null); }}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => setEditDisc(null)}
                  className="rounded-xl bg-white text-foreground hover:bg-white/90 shadow-sm"
                >
                  <Plus className="h-4 w-4 mr-1" /> New Coupon
                </Button>
              </DialogTrigger>
              <DiscountForm initial={editDisc} onSubmit={saveDiscount} />
            </Dialog>
          </div>
        </div>
      </section>

      <Card className={cardShell}>
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-bold tracking-tight">All coupons</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {filteredDiscounts.length} {filteredDiscounts.length === 1 ? "coupon" : "coupons"}
                {searchQuery.trim() ? " matching your search" : ""}
              </p>
            </div>
            <div className="relative w-full sm:w-[300px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search coupons..."
                className="rounded-xl border-border/80 bg-muted/30 pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border/60 text-muted-foreground">
                <tr>
                  <th className="px-6 py-4 pl-5 text-xs font-semibold uppercase tracking-[0.06em]">Code</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em]">Type</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Value</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.06em]">Min Order</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.06em]">Usage</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.06em]">Status</th>
                  <th className="px-6 py-4 pr-5 text-right text-xs font-semibold uppercase tracking-[0.06em]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredDiscounts.map((d) => (
                  <tr key={d.id} className="transition-colors hover:bg-muted/70 group">
                    <td className="px-6 py-4 pl-5">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-orange-50 p-2 text-orange-600">
                          <Ticket className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground tracking-wider font-mono">{d.code}</p>
                          {d.description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{d.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 capitalize">{d.discount_type}</td>
                    <td className="px-6 py-4 text-right font-bold">
                      {d.discount_type === "percentage" ? `${d.discount_value}%` : formatCurrency(d.discount_value)}
                    </td>
                    <td className="px-6 py-4 text-right text-muted-foreground">
                      {formatCurrency(d.min_order_amount)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-xs font-medium">
                        {d.used_count} {d.max_uses ? `/ ${d.max_uses}` : "uses"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {d.is_active ? (
                        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>
                      ) : (
                        <Badge variant="secondary" className="opacity-60">Disabled</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 pr-5 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors"
                          onClick={() => {
                            setEditDisc(d);
                            setDiscDialog(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
                          onClick={() => deleteDiscount(d.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDiscounts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                        <Ticket className="h-7 w-7" aria-hidden />
                      </div>
                      <p className="text-sm font-medium text-foreground">No coupons found</p>
                      <p className="mt-1 text-xs text-muted-foreground">Create your first discount code to boost sales.</p>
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

function DiscountForm({ initial, onSubmit }: { initial: Discount | null; onSubmit: (f: Partial<Discount>) => void }) {
  const [form, setForm] = useState<Partial<Discount>>(
    initial || { code: "", discount_type: "percentage", discount_value: 0, min_order_amount: 0, is_active: true }
  );

  useEffect(() => {
    setForm(initial || { code: "", discount_type: "percentage", discount_value: 0, min_order_amount: 0, is_active: true });
  }, [initial]);

  return (
    <DialogContent className="max-w-lg sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{initial ? "Edit Coupon" : "Create Coupon"}</DialogTitle>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="code" className="flex items-center gap-1.5">
            <Hash className="h-3.5 w-3.5" /> Coupon Code
          </Label>
          <Input 
            id="code" 
            placeholder="e.g. WELCOME50" 
            className="font-mono font-bold uppercase tracking-widest"
            value={form.code || ""} 
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} 
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="desc">Description (Optional)</Label>
          <Textarea 
            id="desc" 
            placeholder="e.g. 50% off on first order" 
            value={form.description || ""} 
            onChange={(e) => setForm({ ...form, description: e.target.value })} 
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Discount Type</Label>
            <Select value={form.discount_type || "percentage"} onValueChange={(v) => setForm({ ...form, discount_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Percentage (%)</SelectItem>
                <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Value</Label>
            <Input 
              type="number" 
              value={form.discount_value || ""} 
              onChange={(e) => setForm({ ...form, discount_value: parseFloat(e.target.value) || 0 })} 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Min. Order Amount</Label>
            <Input 
              type="number" 
              value={form.min_order_amount || ""} 
              onChange={(e) => setForm({ ...form, min_order_amount: parseFloat(e.target.value) || 0 })} 
            />
          </div>
          <div className="space-y-2">
            <Label>Max Uses (Optional)</Label>
            <Input 
              type="number" 
              placeholder="No limit"
              value={form.max_uses || ""} 
              onChange={(e) => setForm({ ...form, max_uses: parseInt(e.target.value) || null })} 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Starts At</Label>
            <Input 
              type="datetime-local" 
              value={form.starts_at ? form.starts_at.slice(0, 16) : ""} 
              onChange={(e) => setForm({ ...form, starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })} 
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Ends At</Label>
            <Input 
              type="datetime-local" 
              value={form.ends_at ? form.ends_at.slice(0, 16) : ""} 
              onChange={(e) => setForm({ ...form, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} 
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
          <Label htmlFor="active" className="cursor-pointer">Active and Redeemable</Label>
          <Switch 
            id="active" 
            checked={form.is_active ?? true} 
            onCheckedChange={(c) => setForm({ ...form, is_active: c })} 
          />
        </div>
      </DialogBody>
      <DialogFooter>
        <Button onClick={() => onSubmit(form)} className="w-full sm:w-auto">
          {initial ? "Save Changes" : "Create Coupon"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
