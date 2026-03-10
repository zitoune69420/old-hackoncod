import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getTranslations } from '@/lib/i18n';
import { AdminBlacklistClient } from './admin-blacklist-client';

const ADMIN_ROLE_ID = '1182229673405599744';

export default async function AdminBlacklist() {
  const [session, isAdmin, t] = await Promise.all([auth(), hasRole(ADMIN_ROLE_ID), getTranslations("adminBlacklist")]) as [any, boolean, (key: string) => string];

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

  return <AdminBlacklistClient session={session} />;
}
