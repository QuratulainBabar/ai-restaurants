import { Settings as SettingsIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { GeneralSettings } from "@/components/settings/GeneralSettings";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { IntegrationSettings } from "@/components/settings/IntegrationSettings";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { AgentKnowledge } from "@/components/settings/AgentKnowledge";
import { UserManagement } from "@/components/settings/UserManagement";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { isManagement } = useAuth();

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
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-white/15 p-2 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <SettingsIcon className="h-5 w-5" aria-hidden />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Settings</h1>
            </div>
            <p className="max-w-xl text-sm text-white/75">Manage your preferences and integrations</p>
          </div>
        </div>
      </section>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="h-auto flex-wrap justify-start gap-1.5 w-full rounded-2xl border border-border/70 bg-card p-1.5 shadow-[0_1px_2px_rgba(15,40,35,0.04),0_10px_28px_-14px_rgba(15,40,35,0.1)]">
          {(
            [
              { value: "general", label: "General", show: true },
              { value: "notifications", label: "Notifications", show: true },
              { value: "users", label: "Users", show: isManagement },
              { value: "agent-knowledge", label: "Agent Knowledge", show: isManagement },
              { value: "integrations", label: "Integrations", show: true },
              { value: "security", label: "Security", show: isManagement },
            ] as const
          )
            .filter((t) => t.show)
            .map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-semibold data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700 data-[state=active]:shadow-sm"
                )}
              >
                {t.label}
              </TabsTrigger>
            ))}
        </TabsList>

        <TabsContent value="general" className="space-y-6 settings-panel">
          <GeneralSettings />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6 settings-panel">
          <NotificationSettings />
        </TabsContent>

        {isManagement && (
          <TabsContent value="users" className="space-y-6 settings-panel">
            <UserManagement />
          </TabsContent>
        )}

        {isManagement && (
          <TabsContent value="agent-knowledge" className="space-y-6 settings-panel">
            <AgentKnowledge />
          </TabsContent>
        )}

        <TabsContent value="integrations" className="space-y-6 settings-panel">
          <IntegrationSettings />
        </TabsContent>

        {isManagement && (
          <TabsContent value="security" className="space-y-6 settings-panel">
            <SecuritySettings />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
