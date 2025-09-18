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
import { BadgeInfo, Clapperboard, Code, Ellipsis, FileText, Joystick, Percent, Send, Settings, ShoppingCart, Star, Users, List, ShieldAlert } from "lucide-react";
import { NavMain } from "@/components/server/layout/nav-main"
import { NavSecondary } from "@/components/server/layout/nav-secondary"
import { NavUser } from "@/components/server/layout/nav-user"
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";

export async function AppSidebar({
    ...props
}: React.ComponentProps<typeof Sidebar>) {
    const session = await auth();
    
    // IDs des rôles spécifiques
    const ADMIN_ROLE_ID = '1182229673405599744';
    const VIP_ROLE_ID = '1410028698136084571';
    const PARTNER_ROLE_ID = '1315002620036775957';
    
    const [userIsAdmin, userIsVip, userIsPartner, userIsMember] = await Promise.all([
        hasRole(ADMIN_ROLE_ID),
        hasRole(VIP_ROLE_ID),
        hasRole(PARTNER_ROLE_ID),
        !!session?.user
    ]);
    
    console.log('Permissions:', { userIsAdmin, userIsVip, userIsPartner, userIsMember });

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
                    { title: "Partners", section: "partners-messages", requiredRole: "PARTNER" },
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
                {/* Sections de base - accessibles à tous */}
                <NavMain items={data.navMain} />
                <NavMain items={data.socials} />
                <NavMain 
                    items={data.navProducts} 
                    permissions={{
                        ADMIN: userIsAdmin
                    }}
                />
                
                {/* Section Exclusive - accessible aux VIP, Partners et Admins */}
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
                
                {/* Section Admin - accessible uniquement aux admins */}
                {userIsAdmin && <NavMain items={data.navAdmin} />}
            </SidebarContent>
            <SidebarFooter>
                <NavSecondary items={data.navSecondary} />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    )
}
