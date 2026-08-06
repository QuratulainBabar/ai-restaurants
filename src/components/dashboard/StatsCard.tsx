import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: "increase" | "decrease";
  };
  icon: LucideIcon;
  iconClassName?: string;
}

export function StatsCard({ title, value, change, icon: Icon, iconClassName }: StatsCardProps) {
  return (
    <Card className="border-border/70 shadow-[0_1px_2px_rgba(31,41,55,0.04),0_14px_36px_-14px_rgba(249,115,22,0.2)] rounded-2xl overflow-hidden hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_16px_40px_-14px_rgba(249,115,22,0.28)] transition-all duration-200">
      <CardContent className="p-5 relative">
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rotate-12 rounded-3xl border-2 border-primary/15"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-2 -top-2 h-16 w-16 rotate-12 rounded-2xl border border-primary/10 bg-primary/[0.04]"
          aria-hidden
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{title}</p>
            <p className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">{value}</p>
            {change && (
              <p
                className={cn(
                  "text-sm font-medium",
                  change.type === "increase" ? "text-status-available" : "text-destructive"
                )}
              >
                {change.type === "increase" ? "+" : "-"}
                {Math.abs(change.value)}%{" "}
                <span className="text-muted-foreground font-normal">vs last week</span>
              </p>
            )}
          </div>
          <div
            className={cn(
              "p-3 rounded-2xl shrink-0 shadow-sm",
              iconClassName || "bg-primary/10 text-primary"
            )}
          >
            <Icon className="h-5 w-5" aria-hidden />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
