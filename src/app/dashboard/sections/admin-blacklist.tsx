import { auth } from '@/auth';
import { getSpecialUsers } from '@/lib/database';
import { hasRole } from '@/lib/roles';
import { getTranslations } from '@/lib/i18n';
import { AdminBlacklistClient } from './admin-blacklist-client';

const ADMIN_ROLE_ID = '1182229673405599744';

export default async function AdminBlacklist() {
  const session = await auth();
  const isAdmin = await hasRole(ADMIN_ROLE_ID);
  const t: (key: string) => string = await getTranslations("adminBlacklist");

  if (!session?.user || !isAdmin) {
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

  const specialUsers = await getSpecialUsers();

  return <AdminBlacklistClient session={session} initialUsers={specialUsers} />;
}
