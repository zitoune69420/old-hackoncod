import { Suspense } from "react";
import Navigation from "@/components/server/layout/navigation";
import { HomePageClient } from "@/components/client/pages/home-page-client";

export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div className="h-20" />}>
        <Navigation />
      </Suspense>
      <HomePageClient />
    </>
  );
}
