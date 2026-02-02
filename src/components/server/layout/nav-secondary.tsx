"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"
import { useSound } from "@/hooks/use-sound"
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Settings, BadgeInfo } from "lucide-react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

const iconMap = {
    Settings,
    BadgeInfo,
}

export function NavSecondary({
    items,
    className,
    ...props
}: {
    items: {
        title: string
        section: string
        icon: string
        items?: {
            title: string
            section: string
        }[]
    }[]
    className?: string
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
    const playSound = useSound();
    const searchParams = useSearchParams();
    const currentSection = searchParams.get('section') || '';

    return (
        <SidebarGroup {...props} className={className}>
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map((item) => {
                        const IconComponent = iconMap[item.icon as keyof typeof iconMap];
                        const isActive = currentSection === item.section;
                        
                        if (item.items && item.items.length > 0) {
                            return (
                                <Collapsible
                                    key={item.title}
                                    asChild
                                    defaultOpen={true}
                                    className="group/collapsible"
                                >
                                    <SidebarMenuItem>
                                        <CollapsibleTrigger asChild>
                                            <SidebarMenuButton 
                                                tooltip={item.title}
                                                className="cursor-pointer"
                                                isActive={isActive}
                                                onClick={() => playSound("click")}
                                            >
                                                {IconComponent && <IconComponent className="h-4 w-4" />}
                                                <span>{item.title}</span>
                                                <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                            </SidebarMenuButton>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent>
                                            <SidebarMenuSub>
                                                {item.items.map((subItem) => {
                                                    const isSubActive = currentSection === subItem.section;
                                                    return (
                                                        <SidebarMenuSubItem key={subItem.title}>
                                                            <SidebarMenuSubButton 
                                                                asChild
                                                                className="cursor-pointer"
                                                                isActive={isSubActive}
                                                            >
                                                                <Link href={`/dashboard?section=${subItem.section}`} onClick={() => playSound("click")}>
                                                                    <span>{subItem.title}</span>
                                                                </Link>
                                                            </SidebarMenuSubButton>
                                                        </SidebarMenuSubItem>
                                                    );
                                                })}
                                            </SidebarMenuSub>
                                        </CollapsibleContent>
                                    </SidebarMenuItem>
                                </Collapsible>
                            );
                        }
                        
                        return (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton 
                                    className="cursor-pointer"
                                    asChild
                                    isActive={isActive}
                                >
                                    <Link href={`/dashboard?section=${item.section}`} onClick={() => playSound("click")}>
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
