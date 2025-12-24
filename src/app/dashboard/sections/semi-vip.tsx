import { hasRole } from "@/lib/roles";
import { getTranslations } from "@/lib/i18n";
import { SemiVipClient } from "./semi-vip-client";
import { DISCORD_ROLES } from "@/lib/config/roles";

export async function SemiVip() {  
  const t: (key: string) => string = await getTranslations("semiVip");
  const [isAdmin, isSemiVip, isVip, isPartner] = await Promise.all([
    hasRole(DISCORD_ROLES.ADMIN), 
    hasRole(DISCORD_ROLES.SEMI_VIP), 
    hasRole(DISCORD_ROLES.VIP), 
    hasRole(DISCORD_ROLES.PARTNER) 
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <SemiVipClient 
        userRoles={{
          isAdmin,
          isSemiVip,
          isVip,
          isPartner
        }}
      />
    </div>
  );
}

