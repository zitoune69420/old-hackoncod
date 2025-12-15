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

    // Seuls les admins peuvent voir la liste complète des utilisateurs
    const isAdmin = await hasRole('1182229673405599744');
    
    if (!isAdmin) {
      return NextResponse.json({ error: "Seuls les administrateurs peuvent accéder à cette ressource" }, { status: 403 });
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
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch users:', error.message);
    }
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
