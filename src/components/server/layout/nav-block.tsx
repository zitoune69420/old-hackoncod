import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"
import { 
    Code, 
    Joystick, 
    Ellipsis, 
    Clapperboard, 
    Star, 
    FileText, 
    ShoppingCart, 
    Users, 
    Percent, 
    Send, 
    List, 
    ShieldAlert, 
    Settings, 
    BadgeInfo 
} from "lucide-react"
import { auth } from "@/auth"
import Link from "next/link"
import { headers } from "next/headers"

const iconMap = {
    Code,
    Joystick,
    Ellipsis,
    Clapperboard,
    Star,
    FileText,
    ShoppingCart,
    Users,
    Percent,
    Send,
    List,
    ShieldAlert,
    Settings,
    BadgeInfo,
}

export async function NavBlock({
    items,
    title,
}: {
    items: {
        title: string
        section: string
        icon?: string
    }[]
    title: string
}) {
    const session = await auth();
    const headersList = await headers();
    const searchParams = new URLSearchParams(headersList.get('x-url') || '');
    const currentSection = searchParams.get('section') || '';
    
    const isAdmin = true;
    const isAuthorized = true;

    return (
        <SidebarGroup className="py-1">
            <SidebarGroupContent className="flex flex-col">
                <SidebarGroupLabel>{title}</SidebarGroupLabel>
                <SidebarMenu>
                    {items.map((item) => {
                        if (item.section === 'products-purchases' && !isAuthorized) {
                            return null;
                        }
                        
                        if (item.section === 'members-management' && !isAdmin) {
                            return null;
                        }
                        
                        if (item.section === 'products-sales' && !isAdmin) {
                            return null;
                        }
                        
                        const IconComponent = item.icon ? iconMap[item.icon as keyof typeof iconMap] : null;
                        
                        const isActive = currentSection === item.section;
                        
                        return (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton 
                                    className={`cursor-pointer ${isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : ''}`}
                                    tooltip={item.title}
                                    asChild
                                    isActive={isActive}
                                >
                                    <Link href={`/dashboard?section=${item.section}`}>
                                        {IconComponent && <IconComponent className="h-4 w-4" />}
                                        <span>{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    )
}
