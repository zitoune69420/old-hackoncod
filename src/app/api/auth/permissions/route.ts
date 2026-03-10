import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({
        isAdmin: false,
        isVip: false,
        isPartner: false,
        isSemiVip: false,
      });
    }

    const userId = session.user.id;
    
    // Vérifier si le bot token est configuré
    if (!process.env.DISCORD_BOT_TOKEN) {
      return NextResponse.json({
        isAdmin: false,
        isVip: false,
        isPartner: false,
        isSemiVip: false,
      });
    }

    const [userIsAdmin, userIsVip, userIsPartner, userIsSemiVip] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER),
      hasRole(DISCORD_ROLES.SEMI_VIP),
    ]);

    // La section admin ne doit être visible que pour les admins, pas pour les partenaires
    // Même si un partenaire a aussi le rôle admin, on ne veut pas qu'il voie la section admin
    const isAdminOnly = userIsAdmin && !userIsPartner;

    return NextResponse.json({
      isAdmin: isAdminOnly,
      isVip: userIsVip,
      isPartner: userIsPartner,
      isSemiVip: userIsSemiVip,
    }, {
      headers: {
        "Cache-Control": "private, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    return NextResponse.json({
      isAdmin: false,
      isVip: false,
      isPartner: false,
      isSemiVip: false,
    });
  }
}
