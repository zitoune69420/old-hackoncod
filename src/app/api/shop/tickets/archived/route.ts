import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserTickets } from "@/lib/database-shop";
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ tickets: [] }, { status: 401 });
    }

    const [userIsAdmin, userIsPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.PARTNER),
    ]);

    const isAdminOrPartner = userIsAdmin || userIsPartner;

    // Seuls les admins et partenaires peuvent voir les tickets archivés
    if (!isAdminOrPartner) {
      return NextResponse.json({ tickets: [] }, { status: 403 });
    }

    // Récupérer tous les tickets archivés
    const archivedTickets = await getUserTickets(userId, isAdminOrPartner, true);

    return NextResponse.json({ tickets: archivedTickets });
  } catch (error) {
    console.error('Error loading archived tickets:', error);
    return NextResponse.json({ tickets: [] }, { status: 500 });
  }
}
