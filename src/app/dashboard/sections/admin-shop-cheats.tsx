import { auth } from '@/auth';
import { getAllShopCheats, deleteShopCheat } from '@/lib/database-shop';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getTranslations } from '@/lib/i18n';
import { AdminShopCheatsClient } from './admin-shop-cheats-client';

export default async function AdminShopCheats() {
  const [session, [isAdmin, isPartner], t] = await Promise.all([
    auth(),
    Promise.all([hasRole(DISCORD_ROLES.ADMIN), hasRole(DISCORD_ROLES.PARTNER)]),
    getTranslations("adminShopCheats"),
  ]) as [any, [boolean, boolean], (key: string) => string];

  if (!session?.user || (!isAdmin && !isPartner)) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold">{t("accessDenied")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("accessDeniedDescription")}
          </p>
        </div>
      </div>
    );
  }

  const cheats = await getAllShopCheats();

  return <AdminShopCheatsClient session={session} initialCheats={cheats} />;
}

