import { getDiscussions } from '@/lib/database';
import { ForumClient } from './forum-client';
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";

export default async function Forum() {
  const [session, discussions, [isAdmin, isVip, isPartner]] = await Promise.all([
    auth(),
    getDiscussions(),
    Promise.all([
      hasRole("1182229673405599744"),
      hasRole("1410028698136084571"),
      hasRole("1315002620036775957"),
    ]),
  ]);

  return (
    <ForumClient
      discussions={discussions}
      user={session?.user}
      currentUserId={session?.user?.id ?? null}
      isAdmin={isAdmin}
      isVip={isVip}
      isPartner={isPartner}
    />
  );
}
