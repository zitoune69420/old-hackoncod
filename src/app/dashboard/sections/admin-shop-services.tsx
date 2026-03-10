import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { AdminShopServicesClient } from './admin-shop-services-client';

export default async function AdminShopServices() {
  const [session, [isAdmin, isPartner]] = await Promise.all([
    auth(),
    Promise.all([hasRole(DISCORD_ROLES.ADMIN), hasRole(DISCORD_ROLES.PARTNER)]),
  ]);

  if (!session?.user || (!isAdmin && !isPartner)) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold">Accès refusé</h1>
          <p className="text-sm text-muted-foreground">
            Vous devez être administrateur ou partenaire pour accéder à cette page.
          </p>
        </div>
      </div>
    );
  }

  return <AdminShopServicesClient session={session} />;
}

