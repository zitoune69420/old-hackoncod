import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createSuggestion } from '@/lib/database';
import { sanitizeString, isValidUUID, addSecurityHeaders } from '@/lib/security-utils';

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
    const { cheatId, cheatName, game, reason, comment } = body;

    // Valider et sanitizer les entrées
    const sanitizedCheatId = cheatId ? String(cheatId).trim() : '';
    const sanitizedCheatName = sanitizeString(cheatName, 255);
    const sanitizedGame = sanitizeString(game, 255);
    const sanitizedReason = sanitizeString(reason, 255);
    const sanitizedComment = sanitizeString(comment, 1000);

    if (!sanitizedCheatId || sanitizedCheatId.length === 0) {
      const response = NextResponse.json(
        { error: 'Cheat ID is required' },
        { status: 400 }
      );
      return addSecurityHeaders(response);
    }

    // Valider que cheatId est un UUID valide
    if (!isValidUUID(sanitizedCheatId)) {
      const response = NextResponse.json(
        { error: 'Invalid cheat ID format' },
        { status: 400 }
      );
      return addSecurityHeaders(response);
    }

    if (!sanitizedReason || sanitizedReason.length === 0) {
      const response = NextResponse.json(
        { error: 'Reason is required' },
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

    // Construire le sujet du report pour la base de données (utiliser les valeurs sanitizées)
    const reportSubject = `Report: ${sanitizedCheatName || sanitizedCheatId} - ${sanitizedReason}${sanitizedComment ? ` - ${sanitizedComment}` : ''}`;

    // Sauvegarder le report en base de données comme suggestion de type "report"
    try {
      await createSuggestion({
        user_id: userInfo.id,
        subject: reportSubject,
        type: 'report',
        game: sanitizedGame || null
      });
    } catch (dbError) {
      // On continue même si la sauvegarde en DB échoue, pour ne pas casser le flux existant
    }

    // Build Discord embed fields for cheat report (utiliser les valeurs sanitizées)
    const reportFields: any[] = [
      {
        name: '🆔 Cheat ID',
        value: `\`\`\`\n${sanitizedCheatId}\n\`\`\``,
        inline: false,
      },
      {
        name: '📛 Cheat Name',
        value: `\`\`\`\n${sanitizedCheatName || 'N/A'}\n\`\`\``,
        inline: false,
      },
      {
        name: '🎮 Game',
        value: `\`\`\`\n${sanitizedGame || 'N/A'}\n\`\`\``,
        inline: false,
      },
      {
        name: '⚠️ Reason',
        value: `\`\`\`\n${sanitizedReason}\n\`\`\``,
        inline: false,
      },
    ];

    // Ajouter le commentaire si présent
    if (sanitizedComment && sanitizedComment.length > 0) {
      reportFields.push({
        name: '💬 Additional Details',
        value: `\`\`\`\n${sanitizedComment}\n\`\`\``,
        inline: false,
      });
    }

    // Ajouter les informations utilisateur
    reportFields.push(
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
    );

    // Build Discord embed for cheat report
    const reportEmbed: any = {
      title: '🚨 Cheat Report',
      description: `A cheat has been reported by a user.`,
      color: 0xFF0000, // Red color for reports
      author: {
        name: userInfo.name,
        ...(userInfo.image && { icon_url: userInfo.image }),
      },
      fields: reportFields,
      footer: {
        text: `Report sent on ${new Date().toLocaleDateString('en-US')}`,
      },
      timestamp: new Date().toISOString(),
    };

    // Send to Discord webhook
    const webhookUrl = process.env.DISCORD_WEBHOOK_SUGGESTIONS || process.env.DISCORD_WEBHOOK_DATA;
    
    if (!webhookUrl) {
      const response = NextResponse.json(
        { error: 'Webhook not configured' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }

    // Send cheat report message
    const reportPayload = {
      embeds: [reportEmbed],
    };

    const reportResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reportPayload),
    });

    if (!reportResponse.ok) {
      const errorText = await reportResponse.text();
      const response = NextResponse.json(
        { error: 'Failed to send report to Discord' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }

    const response = NextResponse.json({ 
      success: true, 
      message: 'Report sent successfully'
    });
    return addSecurityHeaders(response);

  } catch (error) {
    const response = NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
}

