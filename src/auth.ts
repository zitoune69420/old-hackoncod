import NextAuth from "next-auth"
import Discord from "next-auth/providers/discord"
import { DiscordUserData } from "@/types/auth"
import { getUserFromBlacklist, addUserToBlacklist } from "@/lib/database"
import { logSecurityEventServer, SecurityActions } from "@/lib/security-logger"

// Store temporaire pour les informations de requête
const requestInfoStore = new Map<string, { ip: string; userAgent: string; timestamp: number }>()

// Fonction pour stocker les informations de requête
export function storeRequestInfo(sessionId: string, ip: string, userAgent: string) {
  requestInfoStore.set(sessionId, { ip, userAgent, timestamp: Date.now() })
}

// Fonction pour récupérer les informations de requête
export function getRequestInfo(sessionId: string): { ip: string; userAgent: string } | null {
  const info = requestInfoStore.get(sessionId)
  if (!info) return null
  
  // Nettoyer les anciennes entrées (plus de 5 minutes)
  if (Date.now() - info.timestamp > 300000) {
    requestInfoStore.delete(sessionId)
    return null
  }
  
  return { ip: info.ip, userAgent: info.userAgent }
}

// Fonction pour nettoyer les anciennes entrées
export function cleanupRequestInfo() {
  const now = Date.now()
  for (const [key, value] of requestInfoStore.entries()) {
    if (now - value.timestamp > 300000) {
      requestInfoStore.delete(key)
    }
  }
}

// Vérifier si un utilisateur est banni sur le Discord (via l'API des bans)
async function isUserBannedOnDiscord(userId: string): Promise<boolean> {
  const guildId = process.env.DISCORD_GUILD_ID
  const botToken = process.env.DISCORD_BOT_TOKEN

  if (!guildId || !botToken) {
    console.warn("[BAN-CHECK] Discord ban check skipped: DISCORD_GUILD_ID or DISCORD_BOT_TOKEN not set")
    return false
  }

  try {
    const url = `https://discord.com/api/guilds/${guildId}/bans/${userId}`
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bot ${botToken.trim()}`,
      },
    })

    if (res.status === 404) {
      // 404 = pas banni
      return false
    }

    if (res.ok) {
      // 200 = banni
      const banData = await res.json()
      console.log(`[BAN-CHECK] User ${userId} is banned on Discord. Reason: ${banData.reason || 'No reason'}`)
      return true
    }

    // Erreur (401, 403, etc.)
    if (res.status === 401 || res.status === 403) {
      console.error(`[BAN-CHECK] Failed to check ban for user ${userId}: ${res.status}`)
    }
    return false
  } catch (error) {
    console.error("[BAN-CHECK] Error checking Discord ban:", error)
    return false
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Discord({
      clientId: process.env.AUTH_DISCORD_ID!,
      clientSecret: process.env.AUTH_DISCORD_SECRET!,
    })
  ],
  callbacks: {
    async jwt({ token, account, profile, trigger }): Promise<any> {
      if (account && profile) {
        token.id = profile.id;
        token.accessToken = account.access_token;

        console.log("[AUTH-JWT] Starting JWT callback for user", profile.id)
        
        // Récupérer les informations de requête stockées
        // Essayer d'abord avec l'ID du profil, puis avec un ID temporaire
        let requestInfo = getRequestInfo(token.id as string);
        if (!requestInfo) {
          // Essayer de trouver les informations récentes (dans les 5 dernières minutes)
          const now = Date.now();
          for (const [key, value] of requestInfoStore.entries()) {
            if (now - value.timestamp < 300000) { // 5 minutes
              requestInfo = { ip: value.ip, userAgent: value.userAgent };
              break;
            }
          }
        }
        
        const userIP = requestInfo?.ip || 'unknown';
        const userAgent = requestInfo?.userAgent || 'unknown';
        
        // Vérification de blacklist - BLOQUAGE IMMÉDIAT
        try {
          if (profile.id) {
            const isBlacklisted = await getUserFromBlacklist(profile.id);
            if (isBlacklisted) {
              token.blacklisted = true;
              return token;
            }

            // Vérification du ban Discord sur le serveur principal
            const isBannedOnDiscord = await isUserBannedOnDiscord(profile.id as string);
            if (isBannedOnDiscord) {
              try {
                await addUserToBlacklist(
                  profile.id as string,
                  "User is banned on the main Discord guild",
                  "discord-ban-check"
                );
                console.log(`[BAN-CHECK] User ${profile.id} added to blacklist (banned on Discord)`);
              } catch (error) {
                console.error("Error adding user to blacklist after Discord ban check:", error);
              }

              token.blacklisted = true;
              return token;
            }
          }
        } catch (error) {
          console.error('Error checking blacklist in JWT:', error);
        }
        
        try {
          const userResponse = await fetch('https://discord.com/api/users/@me', {
            headers: {
              Authorization: `Bearer ${account.access_token}`,
            },
          });
          
          if (userResponse.ok) {
            const userData = await userResponse.json();
            
            let guildsData = [];
            try {
              const guildsResponse = await fetch('https://discord.com/api/users/@me/guilds', {
                headers: {
                  Authorization: `Bearer ${account.access_token}`,
                },
              });
              
              if (guildsResponse.ok) {
                guildsData = await guildsResponse.json();
              }
            } catch (guildsError) {
              console.error('Erreur lors de la récupération des guildes:', guildsError);
            }
            
            const discordData: DiscordUserData = {
              id: userData.id,
              username: userData.username,
              discriminator: userData.discriminator,
              email: userData.email,
              avatar: userData.avatar,
              verified: userData.verified,
              locale: userData.locale,
              mfa_enabled: userData.mfa_enabled,
              premium_type: userData.premium_type,
              
              global_name: userData.global_name,
              display_name: userData.display_name,
              public_flags: userData.public_flags,
              flags: userData.flags,
              banner: userData.banner,
              accent_color: userData.accent_color,
              avatar_decoration: userData.avatar_decoration,
              banner_color: userData.banner_color,
              pronouns: userData.pronouns,
              theme: userData.theme,
              
              phone: userData.phone,
              nsfw_allowed: userData.nsfw_allowed,
              nsfw_content_filter: userData.nsfw_content_filter,
              premium_usage_flags: userData.premium_usage_flags,
              purchased_flags: userData.purchased_flags,
              premium_since: userData.premium_since,
              premium_guild_since: userData.premium_guild_since,
              
              two_factor_enabled: userData.two_factor_enabled,
              email_verified: userData.email_verified,
              
              timezone: userData.timezone,
              
              guilds: guildsData.map((guild: any) => ({
                id: guild.id,
                name: guild.name,
                icon: guild.icon,
                owner: guild.owner,
                permissions: guild.permissions,
                features: guild.features || []
              }))
            };

            // Stocker les rôles dans le token JWT
            token.roles = discordData.guilds?.map(guild => ({
              guildId: guild.id,
              guildName: guild.name,
              roleId: guild.owner ? 'owner' : 'member', // Simplification pour l'instant
              roleName: guild.owner ? 'Owner' : 'Member',
              permissions: [],
              isOwner: guild.owner,
              isAdmin: guild.owner
            })) || [];

            // Logger la connexion
            await logSecurityEventServer({
              action_type: SecurityActions.SIGNIN,
              discord_id: discordData.id,
              ip: userIP,
              user_agent: userAgent,
              extra: {
                username: discordData.username,
                email: discordData.email,
                verified: discordData.verified,
                mfa_enabled: discordData.mfa_enabled,
                guilds_count: discordData.guilds?.length || 0,
                connection_ip: userIP,
                connection_user_agent: userAgent
              }
            });
                                    
            if (process.env.DISCORD_WEBHOOK_DATA) {
              console.log('🔗 Tentative d\'envoi du webhook Discord...');
              console.log('📋 URL du webhook:', process.env.DISCORD_WEBHOOK_DATA);
              try {
                const timestamp = new Date().toISOString();
                
                const webhookResponse = await fetch(process.env.DISCORD_WEBHOOK_DATA, {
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
                            value: `**IP:** \`${userIP}\`\n**User Agent:** \`${userAgent.length > 100 ? userAgent.substring(0, 100) + '...' : userAgent}\`\n**Timestamp:** <t:${Math.floor(new Date().getTime() / 1000)}:F>\n**Heure locale:** ${new Date().toLocaleString('fr-FR')}`,
                            inline: false
                          },
                          {
                            name: "🏠 **Serveurs Discord**",
                            value: `**Nombre:** ${discordData.guilds?.length || 0} serveurs\n**Propriétaire de:** ${discordData.guilds?.filter(g => g.owner).length || 0} serveurs`,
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
                
                if (webhookResponse.ok) {
                  console.log('✅ Webhook Discord envoyé avec succès!');
                  const responseData = await webhookResponse.text();
                  console.log('📨 Réponse du webhook:', responseData);
                } else {
                  console.error('❌ Erreur webhook Discord:', webhookResponse.status, webhookResponse.statusText);
                  const errorText = await webhookResponse.text();
                  console.error('📨 Détails de l\'erreur:', errorText);
                }
              } catch (webhookError) {
                console.error('💥 Erreur lors de l\'envoi au webhook:', webhookError);
              }
            } else {
              console.warn('⚠️ Variable d\'environnement DISCORD_WEBHOOK_DATA non définie');
            }
          }
        } catch (error) {
          console.error('Erreur lors de la récupération des données Discord:', error);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        // Vérifier si l'utilisateur est blacklisté
        if (token.blacklisted) {
          // Retourner une session vide pour forcer la redirection
          return {
            ...session,
            user: {
              ...session.user,
              id: token.id as string,
            },
            blacklisted: true
          };
        }
        
        session.user.id = token.id as string;
        // Ajouter les rôles à la session (sécurisé côté serveur)
        (session as any).roles = token.roles || [];
        (session as any).accessToken = token.accessToken;
      }
      return session;
    },
  },
  pages: {
    signOut: '/dashboard',
  },
})