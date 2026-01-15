import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";
import { getTranslations } from "@/lib/i18n";
import { VipClient } from "./vip-client";

const GAMES = [
  "Call of Duty: Black Ops",
  "Call of Duty: Black Ops 2", 
  "Call of Duty: Black Ops 3",
  "Call of Duty: Black Ops 4",
  "Call of Duty: Black Ops Cold War",
  "Call of Duty: Ghosts",
  "Call of Duty: Infinite Warfare",
  "Call of Duty 4: Modern Warfare",
  "Call of Duty: Modern Warfare 2",
  "Call of Duty: Modern Warfare 3",
  "Call of Duty: World at War",
  "Call of Duty: World War 2",
];

export async function Vip() {  
  const t: (key: string) => string = await getTranslations("vip");
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole(DISCORD_ROLES.ADMIN), 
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

      <VipClient 
        userRoles={{
          isAdmin,
          isVip,
          isPartner
        }}
      />
    </div>
  );
}
