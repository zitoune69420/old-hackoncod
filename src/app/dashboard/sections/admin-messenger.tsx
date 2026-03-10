import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getAllSuggestions, getArchivedSuggestions } from '@/lib/database';
import { getTranslations } from '@/lib/i18n';
import { AdminMessengerClient } from './admin-messenger-client';

export default async function AdminMessenger() {
  const [session, isAdmin, t] = await Promise.all([auth(), hasRole(DISCORD_ROLES.ADMIN), getTranslations("adminMessenger")]) as [any, boolean, (key: string) => string];
  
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

  const [suggestions, archivedSuggestions] = await Promise.all([
    getAllSuggestions(false),
    getArchivedSuggestions()
  ]);
  
  return <AdminMessengerClient session={session} initialSuggestions={[...suggestions, ...archivedSuggestions]} />;
}

