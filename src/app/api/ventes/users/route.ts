import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import db from "@/lib/database";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole('1182229673405599744'),
      hasRole('1410028698136084571'),
      hasRole('1315002620036775957')
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    // Récupérer les utilisateurs disponibles (membres manuels)
    const [users] = await db.execute(`
      SELECT 
        m.id,
        m.name,
        m.discord_id,
        m.discord_username,
        m.discord_global_name,
        m.discord_avatar
      FROM members m
      ORDER BY m.name ASC
    `) as [any[], any];

    const availableUsers = users.map(user => ({
      id: user.discord_id,
      name: user.name,
      discord_info: {
        id: user.discord_id,
        username: user.discord_username,
        global_name: user.discord_global_name,
        avatar: user.discord_avatar ? { link: user.discord_avatar } : undefined,
        discriminator: "0000",
        created_at: new Date().toISOString(),
        badges: [],
        raw: {}
      }
    }));

    return NextResponse.json(availableUsers);
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
