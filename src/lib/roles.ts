import { auth } from '@/auth';

const TARGET_GUILD_ID = '1182223934276513893';

export async function hasRole(roleId: string): Promise<boolean> {
  const session = await auth();
  
  if (!session?.user?.id || !process.env.DISCORD_BOT_TOKEN) {
    return false;
  }

  try {
    const response = await fetch(`https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${session.user.id}`, {
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      },
    });

    if (!response.ok) return false;

    const member = await response.json();
    return member.roles?.includes(roleId) || false;
  } catch (error) {
    console.error('Erreur lors de la récupération des rôles:', error);
    return false;
  }
}