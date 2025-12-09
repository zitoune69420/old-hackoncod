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

export async function AppSidebar({
    ...props
}: React.ComponentProps<typeof Sidebar>) {
    
    const [userIsAdmin, userIsVip, userIsPartner] = await Promise.all([
        hasRole(DISCORD_ROLES.ADMIN),
        hasRole(DISCORD_ROLES.VIP),
        hasRole(DISCORD_ROLES.PARTNER),
    ]);
    
    const data = {
        navMain: [
            { 
                title: "Content", 
                section: "downloads", 
                icon: "Folder",
                items: [
                    { title: "Cheats", section: "cheats" },
                    { title: "Games", section: "games" },
                    { title: "Misc.", section: "misc" },
                ]
            },
        ],
        socials: [
            { 
                title: "Community", 
                section: "socials", 
                icon: "Users",
                items: [
                    { title: "Videos", section: "videos" },
                    { title: "Reviews", section: "reviews" },
                    { title: "Forum", section: "forum" },
                ]
            },
        ],
        navProducts: [
            { 
                title: "Management", 
                section: "products", 
                icon: "BarChart3",
                items: [
                    { title: "Purchases", section: "products-purchases" },
                    { title: "Members", section: "members-management", requiredRole: "ADMIN" },
                    { title: "Sales", section: "products-sales", requiredRole: "ADMIN" },
                ]
            },
        ],
        navAdmin: [
            { 
                title: "Administration", 
                section: "admin", 
                icon: "ShieldAlert",
                items: [
                    { title: "Cheats", section: "admin-cheats" },
                    { title: "Games", section: "admin-games" },
                    { title: "Videos", section: "admin-videos" },
                    { title: "Reviews", section: "admin-reviews" },
                    { title: "Files", section: "admin-files" },
                    { title: "Logs", section: "admin-logs" },
                    { title: "Blacklist", section: "admin-blacklist" },
                    { title: "Messenger", section: "admin-messenger" },
                ]
            },
        ],
        navSecondary: [
            { title: "Settings", section: "settings", icon: "Settings" },
            { title: "Get Help", section: "help", icon: "BadgeInfo" },
        ],
        navPremium: [
            { 
                title: "Exclusive", 
                section: "premium", 
                icon: "Crown",
                items: [
                    { title: "V.I.P", section: "vip", requiredRole: "VIP" },
                    { title: "Partners", section: "partners", requiredRole: "PARTNER" },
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
                <NavMain 
                    items={data.navProducts} 
                    permissions={{
                        ADMIN: userIsAdmin
                    }}
                />
                
                {(userIsVip || userIsPartner || userIsAdmin) && (
                    <NavMain 
                        items={data.navPremium} 
                        permissions={{
                            VIP: userIsVip || userIsPartner || userIsAdmin,
                            PARTNER: userIsPartner || userIsAdmin,
                            ADMIN: userIsAdmin
                        }}
                    />
                )}
                
                {userIsAdmin && <NavMain items={data.navAdmin} />}
            </SidebarContent>
            <SidebarFooter>
                <NavSecondary items={data.navSecondary} />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    )
}
