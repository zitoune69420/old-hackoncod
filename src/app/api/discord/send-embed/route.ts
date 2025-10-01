import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';

interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  footer?: string;
  thumbnail?: string;
  image?: string;
  author?: {
    name?: string;
    icon_url?: string;
  };
  fields?: {
    name: string;
    value: string;
    inline?: boolean;
  }[];
}

interface RequestBody {
  content?: string;
  partner?: string;
  embed: DiscordEmbed;
}

// Configuration des webhooks par partenaire
const WEBHOOK_CONFIG = {
  infarcted: process.env.DISCORD_WEBHOOK_INFARCTED,
  amibot: process.env.DISCORD_WEBHOOK_AMIBOT,
  guysmodz: process.env.DISCORD_WEBHOOK_GUYZMODS,
  nolove: process.env.DISCORD_WEBHOOK_NOLOVE
};

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur a les permissions Partner ou Admin
    const [isAdmin, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    if (!isAdmin && !isPartner) {
      return NextResponse.json(
        { error: 'Partner or Admin access required' },
        { status: 403 }
      );
    }

    const body: RequestBody = await request.json();
    const { content, partner, embed } = body;

    // Déterminer le webhook à utiliser
    let webhookUrl: string | undefined;
    
    if (isAdmin && partner) {
      // Les admins peuvent choisir le partenaire
      webhookUrl = WEBHOOK_CONFIG[partner as keyof typeof WEBHOOK_CONFIG];
    } else if (isPartner) {
      // Les partenaires: switch sur l'ID Discord pour sélectionner le partenaire
      const userId = session.user.id as string;
      let partnerKey: keyof typeof WEBHOOK_CONFIG = 'infarcted';

      switch (userId) {
        case "1336827049997766740":
          partnerKey = 'infarcted';
          break;
        case "979889668818628608":
          partnerKey = 'amibot';
          break;
        case "1269665457364013181":
          partnerKey = 'guysmodz';
          break;
        case "1035716060143431741":
          partnerKey = 'nolove';
          break;
      }

      webhookUrl = WEBHOOK_CONFIG[partnerKey];
      (body as any).partner = partnerKey;
    }

    if (!webhookUrl) {
      return NextResponse.json(
        { error: 'No webhook configured for this partner' },
        { status: 400 }
      );
    }

    // Préparer le payload Discord (specifier un type sinon le type discord est error)
    const discordPayload: {
      content?: string;
      embeds?: DiscordEmbed[];
    } = {};

    if (content) {
      discordPayload.content = content;
    }

    if (embed && (embed.title || embed.description)) {
      discordPayload.embeds = [embed];
    }

    // Envoyer le message au webhook Discord
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(discordPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Discord webhook error:', errorText);
      return NextResponse.json(
        { error: 'Failed to send message to Discord', details: errorText },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Message sent successfully',
      partner: (body as any).partner || partner || 'default'
    });

  } catch (error) {
    console.error('Error sending Discord embed:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
