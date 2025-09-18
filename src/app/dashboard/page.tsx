import { AppSidebar } from "@/components/server/layout/sidebar"
import { SiteHeader } from "@/components/server/layout/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import React from "react"

export default function Dashboard() {
    return (
        <>
            <div className="h-screen w-screen dark:bg-neutral-900 bg-neutral-50 fixed top-0 left-0 z-10"></div>
            <SidebarProvider>
                <AppSidebar variant="inset" />
                <SidebarInset className="z-30">
                    <SiteHeader />
                    <div className="flex flex-1 flex-col">
                        <div className="@container/main flex flex-1 flex-col gap-2">
                            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                            
                            </div>
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </>
    );
}