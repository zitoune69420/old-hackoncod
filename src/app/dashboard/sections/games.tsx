import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { getTranslations } from "@/lib/i18n";
import { GamesClient } from "./games-client";

export async function Games() {
  const session = await auth();
  const t: (key: string) => string = await getTranslations("games");
  
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'),
    hasRole('1410028698136084571'),
    hasRole('1315002620036775957')
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>
      <GamesClient 
        userRoles={{ isAdmin, isVip, isPartner }}
        session={session}
      />
    </div>
  );
}
