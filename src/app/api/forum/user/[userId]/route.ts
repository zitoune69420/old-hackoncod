import { NextResponse } from "next/server";
import { DISCORD_ROLES } from "@/lib/config/roles";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  if (!userId) {
    return NextResponse.json(
      { error: "Missing userId" },
      { status: 400 }
    );
  }

  try {
    let username: string | null = null;
    const globalName: string | null = null;
    let avatarUrl: string | null = null;

    // Récupérer les rôles Discord dans le serveur (et les infos user) pour les badges + avatar
    let roles: string[] = [];
    if (process.env.DISCORD_BOT_TOKEN) {
      try {
        const res = await fetch(
          `https://discord.com/api/v10/guilds/${DISCORD_ROLES.GUILD_ID}/members/${userId}`,
          {
            headers: {
              Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN.trim()}`,
            },
            next: { revalidate: 60 },
          }
        );

        if (res.ok) {
          const member = await res.json();
          roles = Array.isArray(member.roles) ? member.roles : [];

          const discordUser = member.user ?? {};
          if (!username) {
            username =
              discordUser.global_name ||
              discordUser.username ||
              null;
          }
          if (!avatarUrl && discordUser.avatar) {
            const hash = String(discordUser.avatar);
            const ext = hash.startsWith("a_") ? "gif" : "png";
            avatarUrl = `https://cdn.discordapp.com/avatars/${userId}/${hash}.${ext}`;
          }
        }
      } catch {
        // En cas d'erreur on garde les rôles vides
      }
    }

    // Fallback: API publique pour récupérer au moins un username si on n'a rien
    if (!username) {
      try {
        const res = await fetch(
          `https://discord-lookup-api-beta-ten.vercel.app/v1/user/${userId}`,
          { next: { revalidate: 60 } }
        );

        if (res.ok) {
          const data = await res.json();
          username = data.username || data.global_name || null;

          if (!avatarUrl && data.avatar) {
            const hash = String(data.avatar);
            const ext = hash.startsWith("a_") ? "gif" : "png";
            avatarUrl = `https://cdn.discordapp.com/avatars/${userId}/${hash}.${ext}`;
          }
        }
      } catch {
        // Si l'API publique échoue, on continuera avec des valeurs par défaut
      }
    }

    const isAdmin = roles.includes(DISCORD_ROLES.ADMIN);
    const isPartner = roles.includes(DISCORD_ROLES.PARTNER);
    const isVip = roles.includes(DISCORD_ROLES.VIP);
    const isSemiVip = roles.includes(DISCORD_ROLES.SEMI_VIP);

    return NextResponse.json({
      id: userId,
      username: username || globalName || `user-${userId.slice(0, 8)}`,
      avatarUrl,
      isAdmin,
      isPartner,
      isVip,
      isSemiVip,
    }, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch {
    // En cas d'erreur générale, renvoyer un profil minimal mais ne pas casser l'UI
    return NextResponse.json({
      id: userId,
      username: `user-${userId.slice(0, 8)}`,
      avatarUrl: null,
      isAdmin: false,
      isPartner: false,
      isVip: false,
      isSemiVip: false,
    });
  }
}

