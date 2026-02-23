import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"
import React from "react";
import { NavMain } from "@/components/server/layout/nav-main"
import { NavSecondary } from "@/components/server/layout/nav-secondary"
import { NavUser } from "@/components/server/layout/nav-user"
import { getTranslations } from "@/lib/i18n";
import { auth } from "@/auth";
import { SidebarContentClient } from "@/components/client/layout/sidebar-content";
import { SidebarHeaderLink } from "@/components/client/layout/sidebar-header-link";

export async function AppSidebar({
    ...props
}: React.ComponentProps<typeof Sidebar>) {
    
    const session = await auth();
    const userId = session?.user?.id;
    
    // Charger uniquement les traductions pour la structure statique
    const t = await getTranslations("sidebar");
    
    // Structure statique de navigation - affichée immédiatement
    const staticData = {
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
                    { title: t("shopCheats"), section: "admin-shop-cheats", requiredRole: "PARTNER" },
                    { title: t("shopServices"), section: "admin-shop-services", requiredRole: "PARTNER" },
                    { title: t("shopAccounts"), section: "admin-shop-accounts", requiredRole: "PARTNER" },
                    { title: t("shopReviews"), section: "admin-shop-reviews", requiredRole: "PARTNER" },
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
        navTickets: [
            {
                title: t("tickets"), 
                section: "tickets", 
                icon: "Ticket",
                items: []
            }
        ],
        navSecondary: [
            { title: t("getHelp"), section: "help", icon: "BadgeInfo" },
            { title: t("discord"), section: "discord", icon: "Discord", href: "https://discord.gg/cod-fr" },
            { title: t("settings"), section: "settings", icon: "Settings" },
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
                            <SidebarHeaderLink href="/">
                                <span className="text-base font-semibold">Hack on COD</span>
                            </SidebarHeaderLink>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent className="scrollbar-none overflow-y-auto">
                {/* Structure statique affichée immédiatement */}
                <NavMain items={staticData.navMain} />
                <NavMain items={staticData.socials} />
                {userId && <NavMain items={staticData.navShop} />}
                
                {/* Contenu dynamique chargé de manière asynchrone */}
                <SidebarContentClient userId={userId || null} initialData={staticData} />
            </SidebarContent>
            <SidebarFooter>
                <NavSecondary items={staticData.navSecondary} />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    )
}
