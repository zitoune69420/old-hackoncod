import { auth } from '@/auth';
import { getAllShopServices } from '@/lib/database-shop';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { AdminShopServicesClient } from './admin-shop-services-client';

export default async function AdminShopServices() {
  const session = await auth();
  const isAdmin = await hasRole(DISCORD_ROLES.ADMIN);

  if (!session?.user || !isAdmin) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold">Accès refusé</h1>
          <p className="text-sm text-muted-foreground">
            Vous devez être administrateur pour accéder à cette page.
          </p>
        </div>
      </div>
    );
  }

  const services = await getAllShopServices();

  return <AdminShopServicesClient session={session} initialServices={services} />;
}

