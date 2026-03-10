import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { DISCORD_ROLES } from '@/lib/config/roles';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const guildId = DISCORD_ROLES.GUILD_ID;
    const botToken = process.env.DISCORD_BOT_TOKEN;

    if (!botToken) {
      // Retourner un tableau vide au lieu d'une erreur pour permettre l'affichage des utilisateurs de la DB
      return NextResponse.json({ bans: [] });
    }

    // Récupérer tous les bannis du serveur Discord avec pagination
    let allBans: any[] = [];
    let after: string | null = null;
    let hasMore = true;
    const limit = 1000;

    while (hasMore) {
      let url = `https://discord.com/api/guilds/${guildId}/bans?limit=${limit}`;
      if (after) {
        url += `&after=${after}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bot ${botToken.trim()}`,
        },
        next: { revalidate: 120 },
      });

      if (!response.ok) {
        if (response.status === 403 || response.status === 401) {
          return NextResponse.json(
            { error: 'Discord API authentication failed' },
            { status: 403 }
          );
        }
        // Si erreur et qu'on a déjà des résultats, retourner ce qu'on a
        if (allBans.length > 0) {
          break;
        }
        return NextResponse.json(
          { error: 'Failed to fetch Discord bans' },
          { status: response.status }
        );
      }

      const bans = await response.json();
      
      if (!Array.isArray(bans) || bans.length === 0) {
        hasMore = false;
        break;
      }

      allBans = [...allBans, ...bans];

      // Si on a moins de résultats que la limite, c'est qu'on a tout récupéré
      if (bans.length < limit) {
        hasMore = false;
      } else {
        // Utiliser le dernier ID comme cursor pour la pagination
        after = bans[bans.length - 1].user.id;
      }
    }

    const bans = allBans;

    // Formater les bannis au format SpecialUser
    const formattedBans = bans.map((ban: any) => ({
      discord_id: ban.user.id,
      status: 'black' as const,
      reason: ban.reason || null,
      added_by: null, // Discord ne fournit pas cette info directement
      created_at: null, // Discord ne fournit pas cette info directement
      updated_at: null,
      source: 'discord' as const, // Marqueur pour distinguer de la table retard
      discord_info: {
        id: ban.user.id,
        username: ban.user.username,
        discriminator: ban.user.discriminator || '0',
        global_name: ban.user.global_name || ban.user.username,
        avatar: ban.user.avatar ? {
          id: ban.user.avatar,
          link: `https://cdn.discordapp.com/avatars/${ban.user.id}/${ban.user.avatar}.${ban.user.avatar.startsWith('a_') ? 'gif' : 'png'}`,
          is_animated: ban.user.avatar.startsWith('a_')
        } : undefined,
        banner_color: null,
        accent_color: null,
        badges: [],
        created_at: null,
        raw: ban.user
      }
    }));

    return NextResponse.json({ bans: formattedBans });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Error fetching Discord bans:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch Discord bans' },
      { status: 500 }
    );
  }
}
