import { AppSidebar } from "@/components/server/layout/sidebar"
import { SiteHeader } from "@/components/server/layout/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { SectionRouter } from "./components/section-router"
import React from "react"

interface DashboardProps {
  searchParams: Promise<{ section?: string; orderId?: string }>;
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function Dashboard({ searchParams }: DashboardProps) {
    const params = await searchParams;
    const section = params.section || 'home';
    
    return (
        <>
            <div className="h-screen w-screen bg-background fixed top-0 left-0 z-0 pointer-events-none"></div>
            <SidebarProvider>
                <AppSidebar variant="inset" />
                <SidebarInset className="relative z-10 bg-background-variant rounded-xl">
                    <SiteHeader />
                    <div className="flex flex-1 flex-col">
                        <div className="@container/main flex flex-1 flex-col gap-2">
                            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 md:px-6">
                                <SectionRouter section={section} searchParams={params} />
                            </div>  
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </>
    );
}