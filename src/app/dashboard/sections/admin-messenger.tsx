import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getAllSuggestions, getArchivedSuggestions } from '@/lib/database';
import { AdminMessengerClient } from './admin-messenger-client';

export default async function AdminMessenger() {
  const session = await auth();
  const isAdmin = await hasRole(DISCORD_ROLES.ADMIN);
  
  if (!session?.user || !isAdmin) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold">Access Denied</h1>
          <p className="text-sm text-muted-foreground">
            You don&apos;t have permission to access this section.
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

