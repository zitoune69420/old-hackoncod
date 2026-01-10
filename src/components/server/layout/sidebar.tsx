import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"
import Link from "next/link";
import React from "react";
import { NavMain } from "@/components/server/layout/nav-main"
import { NavSecondary } from "@/components/server/layout/nav-secondary"
import { NavUser } from "@/components/server/layout/nav-user"
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";
import { getTranslations } from "@/lib/i18n";
import { getActiveTicketsCount, getUserTickets } from "@/lib/database-shop";
import { auth } from "@/auth";

export async function AppSidebar({
    ...props
}: React.ComponentProps<typeof Sidebar>) {
    
    const session = await auth();
    const userId = session?.user?.id;
    
    // Récupérer le nombre de tickets de manière sécurisée
    let activeTicketsCount = 0;
    if (userId) {
      try {
        activeTicketsCount = await getActiveTicketsCount(userId);
      } catch (error) {
        // En cas d'erreur (table inexistante, etc.), on continue avec 0
        console.error('Error loading tickets count:', error);
        activeTicketsCount = 0;
      }
    }
    
    const [userIsAdmin, userIsVip, userIsPartner, userIsSemiVip, t] = await Promise.all([
        hasRole(DISCORD_ROLES.ADMIN),
        hasRole(DISCORD_ROLES.VIP),
        hasRole(DISCORD_ROLES.PARTNER),
        hasRole(DISCORD_ROLES.SEMI_VIP),
        getTranslations("sidebar"),
    ]);

    // Récupérer les tickets pour l'utilisateur (ou tous pour admin/partenaire)
    let ticketItems: Array<{ title: string; section: string; badge?: number }> = [];
    let archivedTicketItems: Array<{ title: string; section: string; badge?: number }> = [];
    
    if (userId) {
      try {
        const isAdminOrPartner = userIsAdmin || userIsPartner;
        const userTickets = await getUserTickets(userId, isAdminOrPartner, false); // Tickets non archivés
        // Pour les admins, récupérer aussi les tickets archivés
        const allTicketsForAdmin = isAdminOrPartner ? await getUserTickets(userId, isAdminOrPartner, true) : [];
        const archivedTickets = isAdminOrPartner 
          ? allTicketsForAdmin.filter(ticket => ticket.order.archived === true)
          : [];
        
        // Fonction pour récupérer le username Discord depuis l'API
        const getDiscordUsername = async (discordUserId: string): Promise<string> => {
          try {
            const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${discordUserId}`);
            if (response.ok) {
              const data = await response.json();
              return data.username || 'utilisateur';
            }
          } catch (error) {
            console.error(`Error fetching Discord username for ${discordUserId}:`, error);
          }
          return 'utilisateur';
        };
        
        // Récupérer les usernames Discord pour chaque ticket
        const ticketUsernames: Record<string, string> = {};
        
        // Pour l'utilisateur actuel, utiliser le username depuis la session si disponible
        // Sinon, récupérer depuis l'API
        if (session?.user?.name) {
          // Essayer de récupérer le username depuis l'API pour être sûr
          ticketUsernames[userId] = await getDiscordUsername(userId);
        } else {
          ticketUsernames[userId] = await getDiscordUsername(userId);
        }
        
        // Récupérer les usernames pour les autres utilisateurs (pour admins/partenaires)
        const uniqueUserIds = new Set<string>();
        for (const ticket of [...userTickets, ...archivedTickets]) {
          if (ticket.order.user_id !== userId && !ticketUsernames[ticket.order.user_id]) {
            uniqueUserIds.add(ticket.order.user_id);
          }
        }
        
        // Récupérer les usernames en parallèle
        await Promise.all(
          Array.from(uniqueUserIds).map(async (uid) => {
            ticketUsernames[uid] = await getDiscordUsername(uid);
          })
        );
        
        // Transformer les tickets en items pour la navigation
        ticketItems = userTickets.map(ticket => {
          const ticketUsername = ticketUsernames[ticket.order.user_id] || 'utilisateur';
          const ticketNumber = ticket.order.ticket_number || 1;
          const ticketName = `ticket-${ticketUsername}-${ticketNumber}`;
          
          return {
            title: ticketName,
            section: `tickets-${ticket.order.id}`,
            badge: ticket.unread_count && ticket.unread_count > 0 ? ticket.unread_count : undefined
          };
        });
        
        // Transformer les tickets archivés en items pour la navigation (seulement pour admins)
        if (isAdminOrPartner) {
          archivedTicketItems = archivedTickets.map(ticket => {
            const ticketUsername = ticketUsernames[ticket.order.user_id] || 'utilisateur';
            const ticketNumber = ticket.order.ticket_number || 1;
            const ticketName = `ticket-${ticketUsername}-${ticketNumber}`;
            
            return {
              title: ticketName,
              section: `tickets-archived-${ticket.order.id}`,
              badge: undefined // Pas de badge pour les tickets archivés
            };
          });
        }
      } catch (error) {
        console.error('Error loading tickets:', error);
        ticketItems = [];
      }
    }
    
    const data = {
        navMain: [
            { 
                title: t("content"), 
                section: "downloads", 
                icon: "Folder",
                items: [
                    { title: t("cheats"), section: "cheats" },
                    { title: t("games"), section: "games" },
                    { title: t("misc"), section: "misc" },
                ]
            },
        ],
        socials: [
            { 
                title: t("community"), 
                section: "socials", 
                icon: "Users",
                items: [
                    { title: t("videos"), section: "videos" },
                    { title: t("reviews"), section: "reviews" },
                    { title: t("forum"), section: "forum" },
                ]
            },
        ],
        navProducts: [
            { 
                title: t("management"), 
                section: "products", 
                icon: "BarChart3",
                items: [
                    { title: t("purchases"), section: "products-purchases" },
                    { title: t("members"), section: "members-management", requiredRole: "ADMIN" },
                    { title: t("sales"), section: "products-sales", requiredRole: "ADMIN" },
                ]
            },
        ],
        navAdmin: [
            { 
                title: t("administration"), 
                section: "admin", 
                icon: "ShieldAlert",
                items: [
                    { title: t("cheats"), section: "admin-cheats" },
                    { title: t("games"), section: "admin-games" },
                    { title: t("videos"), section: "admin-videos" },
                    { title: t("reviews"), section: "admin-reviews" },
                    { title: t("files"), section: "admin-files" },
                    { title: t("logs"), section: "admin-logs" },
                    { title: t("blacklist"), section: "admin-blacklist" },
                    { title: t("messenger"), section: "admin-messenger" },
                ]
            },
            { 
                title: t("shopManagement"), 
                section: "admin-shop", 
                icon: "ShoppingBag",
                items: [
                    { title: t("shopCheats"), section: "admin-shop-cheats" },
                    { title: t("shopServices"), section: "admin-shop-services" },
                    { title: t("shopAccounts"), section: "admin-shop-accounts" },
                    { title: t("shopReviews"), section: "admin-shop-reviews" },
                ]
            },
        ],
        navShop: [
            { 
                title: t("shop"), 
                section: "shop", 
                icon: "ShoppingBag",
                items: [
                    { title: t("cheats"), section: "shop-cheats" },
                    { title: t("services"), section: "shop-services" },
                    { title: t("accounts"), section: "shop-accounts" },
                    { title: t("reviews"), section: "shop-reviews" },
                ]
            },
        ],
        navTickets: userId && (ticketItems.length > 0 || archivedTicketItems.length > 0 || (userIsAdmin || userIsPartner)) ? [
            {
                title: t("tickets"), 
                section: "tickets", 
                icon: "Ticket",
                items: [
                    // "Archives" en premier pour les admins/partenaires
                    ...((userIsAdmin || userIsPartner) ? [{
                        title: t("archivedTickets") || "Archives",
                        section: "tickets-archived",
                    }] : []),
                    // Puis les tickets individuels
                    ...ticketItems
                ]
            }
        ] : [],
        navSecondary: [
            { title: t("settings"), section: "settings", icon: "Settings" },
            { title: t("getHelp"), section: "help", icon: "BadgeInfo" },
        ],
        navPremium: [
            { 
                title: t("exclusive"), 
                section: "premium", 
                icon: "Crown",
                items: [
                    { title: t("vip"), section: "vip", requiredRole: "VIP" },
                    { title: t("semiVip"), section: "semi-vip", requiredRole: "SEMI_VIP" },
                    { title: t("partners"), section: "partners", requiredRole: "PARTNER" },
                ]
            },
        ],
    };

    return (
        <Sidebar collapsible="offcanvas" className="[&>*]:scrollbar-none" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:!p-1.5">
                            <Link href="/">
                                <span className="text-base font-semibold">Hack on COD</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent className="scrollbar-none overflow-y-auto">
                <NavMain items={data.navMain} />
                <NavMain items={data.socials} />
                {userId && <NavMain items={data.navShop} />}
                <NavMain 
                    items={data.navProducts} 
                    permissions={{
                        ADMIN: userIsAdmin
                    }}
                />
                
                {(userIsSemiVip || userIsVip || userIsPartner || userIsAdmin) && (
                    <NavMain 
                        items={data.navPremium} 
                        permissions={{
                            SEMI_VIP: userIsSemiVip || userIsVip || userIsPartner || userIsAdmin,
                            VIP: userIsVip || userIsPartner || userIsAdmin,
                            PARTNER: userIsPartner || userIsAdmin,
                            ADMIN: userIsAdmin
                        }}
                    />
                )}
                
                {userIsAdmin && <NavMain items={data.navAdmin} />}
                {userId && (ticketItems.length > 0 || (userIsAdmin || userIsPartner)) && <NavMain items={data.navTickets} />}
            </SidebarContent>
            <SidebarFooter>
                <NavSecondary items={data.navSecondary} />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    )
}
