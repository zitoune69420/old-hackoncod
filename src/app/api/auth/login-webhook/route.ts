import { NextRequest, NextResponse } from "next/server";
import { logSecurityEventServer, SecurityActions } from "@/lib/security-logger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { discordData, clientIP, userAgent } = body;

    if (!discordData) {
      return NextResponse.json({ error: 'Discord data is required' }, { status: 400 });
    }

    // Logger la connexion avec les vraies données
    await logSecurityEventServer({
      action_type: SecurityActions.SIGNIN,
      discord_id: discordData.id,
      extra: {
        username: discordData.username,
        email: discordData.email,
        verified: discordData.verified,
        mfa_enabled: discordData.mfa_enabled,
        guilds_count: discordData.guilds?.length || 0,
        client_ip: clientIP,
        user_agent: userAgent
      }
    });

    // Envoyer le webhook Discord avec les vraies données
    if (process.env.Discord_WEBHOOK_DATA) {
      try {
        const timestamp = new Date().toISOString();
        
        await fetch(process.env.Discord_WEBHOOK_DATA, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: `🔐 **Nouvelle connexion Discord détectée**`,
            embeds: [
              {
                title: `👤 ${discordData.username}#${discordData.discriminator}`,
                description: `**Compte Discord connecté avec succès**`,
                color: 0x5865F2,
                thumbnail: {
                  url: `https://cdn.discordapp.com/avatars/${discordData.id}/${discordData.avatar}.png`
                },
                image: discordData.banner ? {
                  url: `https://cdn.discordapp.com/banners/${discordData.id}/${discordData.banner}.png`
                } : undefined,
                fields: [
                  {
                    name: "📋 **Informations de base**",
                    value: `**ID:** \`${discordData.id}\`\n**Email:** ${discordData.email}\n**Locale:** ${discordData.locale}\n**Timezone:** ${discordData.timezone || 'N/A'}`,
                    inline: false
                  },
                  {
                    name: "🔐 **Sécurité**",
                    value: `**Vérifié:** ${discordData.verified ? '✅' : '❌'}\n**MFA:** ${discordData.mfa_enabled ? '✅' : '❌'}\n**2FA:** ${discordData.two_factor_enabled ? '✅' : '❌'}\n**Email vérifié:** ${discordData.email_verified ? '✅' : '❌'}`,
                    inline: true
                  },
                  {
                    name: "💎 **Premium & Compte**",
                    value: `**Premium:** ${discordData.premium_type > 0 ? `Type ${discordData.premium_type}` : 'Aucun'}\n**Depuis:** ${discordData.premium_since || 'N/A'}\n**Guild Premium:** ${discordData.premium_guild_since || 'N/A'}\n**Flags:** ${discordData.public_flags || 0}`,
                    inline: true
                  },
                  {
                    name: "🎨 **Personnalisation**",
                    value: `**Global Name:** ${discordData.global_name || 'N/A'}\n**Display Name:** ${discordData.display_name || 'N/A'}\n**Pronouns:** ${discordData.pronouns || 'N/A'}\n**Theme:** ${discordData.theme || 'N/A'}`,
                    inline: true
                  },
                  {
                    name: "🌐 **Réseau & Connexion**",
                    value: `**IP:** \`${clientIP || 'Unknown'}\`\n**User Agent:** \`${userAgent || 'Unknown'}\`\n**Timestamp:** <t:${Math.floor(new Date().getTime() / 1000)}:F>\n**Heure locale:** ${new Date().toLocaleString('fr-FR')}`,
                    inline: false
                  },
                  {
                    name: "🏠 **Serveurs Discord**",
                    value: `**Nombre:** ${discordData.guilds?.length || 0} serveurs\n**Propriétaire de:** ${discordData.guilds?.filter((g: any) => g.owner).length || 0} serveurs`,
                    inline: true
                  },
                  {
                    name: "📱 **Contact & Contenu**",
                    value: `**Téléphone:** ${discordData.phone || 'N/A'}\n**NSFW autorisé:** ${discordData.nsfw_allowed ? '✅' : '❌'}\n**Filtre contenu:** ${discordData.nsfw_content_filter || 'N/A'}\n**Banner:** ${discordData.banner ? '✅' : '❌'}`,
                    inline: true
                  }
                ],
                footer: {
                  text: `HackOnCod Security System • ${timestamp}`,
                  icon_url: "https://cdn.discordapp.com/emojis/1234567890.png"
                },
                timestamp: timestamp
              }
            ]
          })
        });
      } catch (webhookError) {
        console.error('Erreur lors de l\'envoi au webhook:', webhookError);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Login webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
