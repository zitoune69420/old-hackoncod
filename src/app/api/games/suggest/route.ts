import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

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
    const { suggestion } = body;

    if (!suggestion || !suggestion.trim()) {
      return NextResponse.json(
        { error: 'Suggestion is required' },
        { status: 400 }
      );
    }

    // Get Discord user information
    const userInfo = {
      id: session.user.id,
      name: session.user.name || 'Unknown',
      image: session.user.image || null,
      email: session.user.email || null,
    };

    // Build Discord embed
    const embed: any = {
      title: '🎮 New game suggestion',
      description: `\`\`\`\n${suggestion}\n\`\`\``,
      color: 0x5865F2, // Discord blue color
      author: {
        name: userInfo.name,
        ...(userInfo.image && { icon_url: userInfo.image }),
      },
      fields: [
        {
          name: '👤 User',
          value: `<@${userInfo.id}> (${userInfo.name})`,
          inline: true,
        },
        {
          name: '🆔 Discord ID',
          value: userInfo.id,
          inline: true,
        },
      ],
      footer: {
        text: `Suggestion sent on ${new Date().toLocaleDateString('en-US')}`,
      },
      timestamp: new Date().toISOString(),
    };

    // Send to Discord webhook
    const webhookUrl = process.env.DISCORD_WEBHOOK_SUGGESTIONS || process.env.DISCORD_WEBHOOK_DATA;
    
    if (!webhookUrl) {
      console.error('DISCORD_WEBHOOK_SUGGESTIONS or DISCORD_WEBHOOK_DATA not configured');
      return NextResponse.json(
        { error: 'Webhook not configured' },
        { status: 500 }
      );
    }

    const discordPayload = {
      embeds: [embed],
    };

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
        { error: 'Failed to send suggestion to Discord', details: errorText },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Suggestion sent successfully'
    });

  } catch (error) {
    console.error('Error sending game suggestion:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

