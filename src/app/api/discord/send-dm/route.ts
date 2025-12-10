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
  userId: string;
  content?: string;
  embed?: DiscordEmbed;
}

const DISCORD_API_BASE = 'https://discord.com/api/v10';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur est admin
    const isAdmin = await hasRole(DISCORD_ROLES.ADMIN);
    
    if (!isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const botToken = process.env.DISCORD_BOT_TOKEN;
    
    if (!botToken) {
      return NextResponse.json(
        { error: 'Discord bot token not configured' },
        { status: 500 }
      );
    }

    const body: RequestBody = await request.json();
    const { userId, content, embed } = body;

    if (!userId || !userId.trim()) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Valider le format du Discord ID
    const discordIdRegex = /^\d{17,19}$/;
    if (!discordIdRegex.test(userId.trim())) {
      return NextResponse.json(
        { error: 'Invalid Discord user ID format' },
        { status: 400 }
      );
    }

    const sanitizedUserId = userId.trim();

    // Étape 1: Créer un DM channel avec l'utilisateur
    const createDMResponse = await fetch(`${DISCORD_API_BASE}/users/@me/channels`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient_id: sanitizedUserId
      }),
    });

    if (!createDMResponse.ok) {
      const errorText = await createDMResponse.text();
      console.error('Discord API error creating DM channel:', errorText);
      return NextResponse.json(
        { error: 'Failed to create DM channel', details: errorText },
        { status: createDMResponse.status }
      );
    }

    const dmChannel = await createDMResponse.json();
    const channelId = dmChannel.id;

    // Étape 2: Préparer le payload du message
    const messagePayload: any = {};
    
    if (content) {
      messagePayload.content = content;
    }

    if (embed && (embed.title || embed.description)) {
      const clean: any = {};
      if (embed.title) clean.title = embed.title;
      if (embed.description) clean.description = embed.description;

      const c = (embed as any).color;
      if (typeof c === 'number') clean.color = c;
      else if (typeof c === 'string') {
        const hex = c.startsWith('#') ? c.slice(1) : c;
        const parsed = parseInt(hex, 16);
        if (!Number.isNaN(parsed)) clean.color = parsed;
      }

      if ((embed as any).thumbnail) clean.thumbnail = { url: (embed as any).thumbnail };
      if ((embed as any).image) clean.image = { url: (embed as any).image };
      if ((embed as any).footer) clean.footer = { text: (embed as any).footer };

      if ((embed as any).author?.name) {
        clean.author = {
          name: (embed as any).author.name,
          ...((embed as any).author.icon_url && { icon_url: (embed as any).author.icon_url })
        };
      }

      if (Array.isArray((embed as any).fields) && (embed as any).fields.length) {
        clean.fields = (embed as any).fields.filter((f: any) => f && f.name && f.value);
      }

      messagePayload.embeds = [clean];
    }

    // Vérifier qu'on a au moins un contenu ou un embed
    if (!messagePayload.content && !messagePayload.embeds) {
      return NextResponse.json(
        { error: 'Content or embed is required' },
        { status: 400 }
      );
    }

    // Étape 3: Envoyer le message dans le DM channel
    const sendMessageResponse = await fetch(`${DISCORD_API_BASE}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messagePayload),
    });

    if (!sendMessageResponse.ok) {
      const errorText = await sendMessageResponse.text();
      console.error('Discord API error sending message:', errorText);
      return NextResponse.json(
        { error: 'Failed to send message', details: errorText },
        { status: sendMessageResponse.status }
      );
    }

    const sentMessage = await sendMessageResponse.json();

    return NextResponse.json({ 
      success: true, 
      message: 'DM sent successfully',
      messageId: sentMessage.id,
      channelId: channelId
    });

  } catch (error) {
    console.error('Error sending Discord DM:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

