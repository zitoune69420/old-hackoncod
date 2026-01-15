import NextAuth from "next-auth"
import Discord from "next-auth/providers/discord"
import { DiscordUserData } from "@/types/auth"
import { getUserFromBlacklist, addUserToBlacklist } from "@/lib/database"
import { logSecurityEventServer, SecurityActions } from "@/lib/security-logger"
import { isUserBannedInMemory, isUserBannedOnDiscord } from "@/lib/roles"
import { generateFingerprint } from "@/lib/fingerprint"

// Store temporaire pour les informations de requête
const requestInfoStore = new Map<string, { ip: string; userAgent: string; fingerprint?: string; timestamp: number }>()

// Fonction pour stocker les informations de requête
export function storeRequestInfo(sessionId: string, ip: string, userAgent: string, fingerprint?: string) {
  requestInfoStore.set(sessionId, { ip, userAgent, fingerprint, timestamp: Date.now() })
}

// Fonction pour récupérer les informations de requête
export function getRequestInfo(sessionId: string): { ip: string; userAgent: string; fingerprint?: string } | null {
  const info = requestInfoStore.get(sessionId)
  if (!info) return null
  
  // Nettoyer les anciennes entrées (plus de 5 minutes)
  if (Date.now() - info.timestamp > 300000) {
    requestInfoStore.delete(sessionId)
    return null
  }
  
  return { ip: info.ip, userAgent: info.userAgent, fingerprint: info.fingerprint }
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
        const fingerprint = requestInfo?.fingerprint; // Récupérer le fingerprint depuis le store
        
        // Vérification de blacklist - BLOQUAGE IMMÉDIAT
        try {
          if (profile.id) {
            // ===== POINT 5: Vérification ultra-rapide en mémoire d'abord =====
            if (isUserBannedInMemory(profile.id)) {
              token.blacklisted = true;
              return token;
            }
            
            const isBlacklisted = await getUserFromBlacklist(profile.id);
            if (isBlacklisted) {
              token.blacklisted = true;
              return token;
            }

            // Vérification du ban Discord sur le serveur principal
            // (utilise le cache et rate limiting automatiquement)
            const isBannedOnDiscord = await isUserBannedOnDiscord(profile.id as string);
            if (isBannedOnDiscord) {
              try {
                // Utiliser le fingerprint du store si disponible, sinon générer un simplifié
                let finalFingerprint = fingerprint;
                if (!finalFingerprint) {
                  // Fallback : générer un fingerprint simplifié avec ce qu'on a
                  const headersForFingerprint: Record<string, string> = {
                    'user-agent': userAgent,
                    'accept-language': 'unknown',
                    'accept-encoding': 'unknown',
                    'accept': 'unknown'
                  };
                  finalFingerprint = await generateFingerprint(headersForFingerprint);
                }
                
                console.log('Banning user from Discord:', {
                  userId: profile.id,
                  fingerprint: finalFingerprint,
                  ip: userIP
                });
                
                // Ajouter l'utilisateur à la blacklist s'il est banni sur Discord (avec fingerprint et IP)
                await addUserToBlacklist(
                  profile.id as string,
                  "User is banned on the main Discord guild",
                  "discord-ban-check",
                  finalFingerprint,
                  userIP
                );
                
                console.log('User successfully added to blacklist with fingerprint and IP');
                
              } catch (error) {
                // Si l'ajout à la blacklist échoue, on bloque quand même l'accès
                console.error('Failed to add Discord banned user to blacklist:', error);
              }

              // Bloquer l'accès même si l'ajout à la blacklist a échoué
              token.blacklisted = true;
              return token;
            }
          }
        } catch (error) {
        }
        
        // Sauvegarder le fingerprint/IP de l'utilisateur pour tracking (pour ban futur)
        try {
          const { saveUserFingerprint, saveUserIP } = await import('@/lib/database');
          if (fingerprint) {
            await saveUserFingerprint(profile.id as string, fingerprint);
          }
          if (userIP && userIP !== 'unknown') {
            await saveUserIP(profile.id as string, userIP);
          }
        } catch (error) {
          // Ignorer les erreurs silencieusement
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
                  const responseData = await webhookResponse.text();
                } else {
                  const errorText = await webhookResponse.text();
                }
              } catch (webhookError) {
              }
            }
          }
        } catch (error) {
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