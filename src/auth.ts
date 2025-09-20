import NextAuth from "next-auth"
import Discord from "next-auth/providers/discord"
import { DiscordUserData } from "@/types/auth"
import { getUserFromBlacklist } from "@/lib/database"
import { logSecurityEventServer, SecurityActions } from "@/lib/security-logger"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Discord({
      clientId: process.env.AUTH_DISCORD_ID!,
      clientSecret: process.env.AUTH_DISCORD_SECRET!,
    })
  ],
  callbacks: {
    async jwt({ token, account, profile }): Promise<any> {
      if (account && profile) {
        token.id = profile.id;
        token.accessToken = account.access_token;
        
        // Vérification de blacklist - BLOQUAGE IMMÉDIAT
        try {
          if (profile.id) {
            const isBlacklisted = await getUserFromBlacklist(profile.id);
            if (isBlacklisted) {
              // Marquer le token comme blacklisté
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

            // Appeler la route API pour logger et envoyer le webhook avec les vraies données
            try {
              await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/auth/login-webhook`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  discordData: discordData,
                  clientIP: 'Unknown', // Sera récupéré côté client
                  userAgent: 'NextAuth.js' // Sera récupéré côté client
                })
              });
            } catch (webhookError) {
              console.error('Erreur lors de l\'envoi du webhook de connexion:', webhookError);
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