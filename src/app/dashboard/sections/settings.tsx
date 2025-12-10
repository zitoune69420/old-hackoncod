import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Palette, 
  Bell, 
  Shield, 
  Key, 
  User
} from "lucide-react";
import { getTranslations } from "@/lib/i18n";

// Import des composants client
import { 
  AppearanceSettings, 
  NotificationSettingsBlock, 
  AccountSettingsBlock
} from "./settings-client";

export async function Settings() {
  const session = await auth();
  const t = await getTranslations("settings");
  
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'), 
    hasRole('1410028698136084571'), 
    hasRole('1315002620036775957') 
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>

      {/* Settings Client Components */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Palette className="h-5 w-5" />
              {t("appearance.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("appearance.description")}
            </p>
          </div>
          <AppearanceSettings />
        </div>

        {/* Notifications Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Bell className="h-5 w-5" />
              {t("notifications.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("notifications.description")}
            </p>
          </div>
          <NotificationSettingsBlock />
        </div>

        {/* Account Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5" />
              {t("account.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("account.description")}
            </p>
          </div>
          <AccountSettingsBlock 
            user={session?.user} 
            initialUsername={session?.user?.name || ""}
            initialEmail={session?.user?.email || ""}
          />
        </div>

        {/* Permissions (replace Security block) */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {t("permissions.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("permissions.description")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Badge variant="destructive" className="flex items-center gap-1 text-white">
                <Shield className="h-3 w-3" />
                {t("permissions.administrator")}
              </Badge>
            )}
            {isVip && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Key className="h-3 w-3" />
                {t("permissions.vipMember")}
              </Badge>
            )}
            {isPartner && (
              <Badge variant="outline" className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {t("permissions.partner")}
              </Badge>
            )}
            {!isAdmin && !isVip && !isPartner && (
              <Badge variant="outline">
                {t("permissions.standardMember")}
              </Badge>
            )}
          </div>

          <Separator className="my-4" />

          <div className="space-y-2">
            <h4 className="text-sm font-medium">{t("permissions.availableFeatures")}</h4>
            <div className="grid gap-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span>{t("permissions.accessAllCheats")}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span>{t("permissions.downloadPremium")}</span>
              </div>
              {isVip && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-purple-500" />
                  <span>{t("permissions.exclusiveVip")}</span>
                </div>
              )}
              {isPartner && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-blue-500" />
                  <span>{t("permissions.partnerBenefits")}</span>
                </div>
              )}
              {isAdmin && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span>{t("permissions.adminPrivileges")}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}