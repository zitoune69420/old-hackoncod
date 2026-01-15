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

    const [userIsAdmin, userIsVip, userIsPartner, userIsSemiVip] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER),
      hasRole(DISCORD_ROLES.SEMI_VIP),
    ]);

    return NextResponse.json({
      isAdmin: userIsAdmin,
      isVip: userIsVip,
      isPartner: userIsPartner,
      isSemiVip: userIsSemiVip,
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
