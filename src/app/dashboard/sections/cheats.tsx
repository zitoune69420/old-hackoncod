import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { getTranslations } from "@/lib/i18n";
import CheatsClient from "./cheats-client";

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

export async function Cheats() {
  const session = await auth();
  const t: (key: string) => string = await getTranslations("cheats");
  
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'), 
    hasRole('1410028698136084571'), 
    hasRole('1315002620036775957') 
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <CheatsClient 
        games={GAMES}
        userRoles={{
          isAdmin,
          isVip,
          isPartner
        }}
        session={session}
      />
    </div>
  );
}
