"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"
import { useSound } from "@/hooks/use-sound"
import { useRouter } from "next/navigation"
import { startTransition } from "react"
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
    const router = useRouter();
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
                                                                className="cursor-pointer"
                                                                isActive={isSubActive}
                                                                onClick={() => {
                                                                    playSound("click");
                                                                    startTransition(() => {
                                                                        router.replace(`/dashboard?section=${subItem.section}`, { scroll: false });
                                                                    });
                                                                }}
                                                            >
                                                                <span>{subItem.title}</span>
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
                                    isActive={isActive}
                                    onClick={() => {
                                        playSound("click");
                                        startTransition(() => {
                                            router.replace(`/dashboard?section=${item.section}`, { scroll: false });
                                        });
                                    }}
                                >
                                    {IconComponent && <IconComponent className="h-4 w-4" />}
                                    <span>{item.title}</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    )
}
