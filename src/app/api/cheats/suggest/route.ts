import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createSuggestion } from '@/lib/database';
import { sanitizeString, addSecurityHeaders } from '@/lib/security-utils';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { suggestion, game, requestGameAddition } = body;

    // Sanitizer et valider les entrées
    const sanitizedSuggestion = sanitizeString(suggestion, 1000);
    const sanitizedGame = sanitizeString(game, 255);

    if (!sanitizedSuggestion || sanitizedSuggestion.length === 0) {
      const response = NextResponse.json(
        { error: 'Suggestion is required' },
        { status: 400 }
      );
      return addSecurityHeaders(response);
    }

    if (!sanitizedGame || sanitizedGame.length === 0) {
      const response = NextResponse.json(
        { error: 'Game is required' },
        { status: 400 }
      );
      return addSecurityHeaders(response);
    }

    // Get Discord user information
    const userInfo = {
      id: session.user.id,
      name: session.user.name || 'Unknown',
      image: session.user.image || null,
      email: session.user.email || null,
    };

    // Sauvegarder la suggestion en base de données
    try {
      await createSuggestion({
        user_id: userInfo.id,
        subject: sanitizedSuggestion,
        type: 'cheat',
        game: requestGameAddition ? sanitizedGame : null
      });
    } catch (dbError) {
      // On continue même si la sauvegarde en DB échoue, pour ne pas casser le flux existant
    }

    // Build Discord embed fields for cheat suggestion
    const cheatFields: any[] = [
      {
        name: '🎮 Game',
        value: `\`\`\`\n${sanitizedGame}\n\`\`\``,
        inline: false,
      },
      {
        name: '👤 User',
        value: `<@${userInfo.id}> (${userInfo.name})`,
        inline: true,
      },
      {
        name: '🆔 Discord ID',
        value: userInfo.id,
        inline: true,
      }
    ];

    // Build Discord embed for cheat suggestion
    const cheatEmbed: any = {
      title: '💻 New cheat suggestion',
      description: `\`\`\`\n${sanitizedSuggestion}\n\`\`\``,
      color: 0x5865F2, // Discord blue color
      author: {
        name: userInfo.name,
        ...(userInfo.image && { icon_url: userInfo.image }),
      },
      fields: cheatFields,
      footer: {
        text: `Suggestion sent on ${new Date().toLocaleDateString('en-US')}`,
      },
      timestamp: new Date().toISOString(),
    };

    // Send to Discord webhook
    const webhookUrl = process.env.DISCORD_WEBHOOK_SUGGESTIONS || process.env.DISCORD_WEBHOOK_DATA;
    
    if (!webhookUrl) {
      return NextResponse.json(
        { error: 'Webhook not configured' },
        { status: 500 }
      );
    }

    // Send cheat suggestion message
    const cheatPayload = {
      embeds: [cheatEmbed],
    };

    const cheatResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cheatPayload),
    });

    if (!cheatResponse.ok) {
      const response = NextResponse.json(
        { error: 'Failed to send suggestion to Discord' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }

    // Get the message ID from the response to link the second message
    let messageId: string | null = null;
    try {
      const cheatResponseData = await cheatResponse.json();
      messageId = cheatResponseData.id || null;
    } catch (e) {
      // Ignore parsing errors
    }

    // If game addition is requested, send a second linked message
    if (requestGameAddition) {
      const gameEmbed: any = {
        title: '🎮 Game addition request',
        description: `\`\`\`\n${sanitizedGame}\n\`\`\``,
        color: 0xFFA500, // Orange color for game requests
        author: {
          name: userInfo.name,
          ...(userInfo.image && { icon_url: userInfo.image }),
        },
        fields: [
          {
            name: '📝 Related to',
            value: 'Cheat suggestion above',
            inline: false,
          },
          {
            name: '👤 User',
            value: `<@${userInfo.id}> (${userInfo.name})`,
            inline: true,
          },
          {
            name: '🆔 Discord ID',
            value: userInfo.id,
            inline: true,
          }
        ],
        footer: {
          text: `Request sent on ${new Date().toLocaleDateString('en-US')}`,
        },
        timestamp: new Date().toISOString(),
      };

      const gamePayload: any = {
        embeds: [gameEmbed],
      };

      // Link to the first message if we have its ID
      if (messageId) {
        gamePayload.message_reference = {
          message_id: messageId,
        };
      } else {
        // If we don't have the message ID, add a reference in the content
        gamePayload.content = '🔗 **Related to cheat suggestion above**';
      }

      const gameResponse = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(gamePayload),
      });

      if (!gameResponse.ok) {
        const errorText = await gameResponse.text();
        // Don't fail the whole request if the second message fails
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Suggestion sent successfully'
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

