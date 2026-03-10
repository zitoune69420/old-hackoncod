import { Suspense } from "react";
import dynamic from "next/dynamic";
import Navigation from "@/components/server/layout/navigation";

export const revalidate = 3600;

const HomePageClient = dynamic(
  () => import("@/components/client/pages/home-page-client").then((m) => m.HomePageClient)
);

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div className="h-20" />}>
        <Navigation />
      </Suspense>
      <Suspense>
        <HomePageClient />
      </Suspense>
    </>
  );
}