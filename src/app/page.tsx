import { Suspense, lazy } from "react";
import Navigation from "@/components/server/layout/navigation";
import { Footer } from "@/components/client/blocks/footer";
import { LazySection } from "@/components/client/lazy-section";

// Lazy loading des sections
const HeroSection = lazy(() =>
  import("@/components/server/sections/hero-section").then((module) => ({
    default: module.HeroSection,
  }))
);
const WhyChooseUsSection = lazy(() =>
  import("@/components/server/sections/why-choose-us-section").then(
    (module) => ({ default: module.WhyChooseUsSection })
  )
);
const PerformanceSection = lazy(() =>
  import("@/components/server/sections/performance-section").then((module) => ({
    default: module.PerformanceSection,
  }))
);
const TestimonialsSection = lazy(() =>
  import("@/components/server/sections/testimonials-section").then(
    (module) => ({ default: module.TestimonialsSection })
  )
);

const Home = () => {
  return (
    <>
      <Navigation />
      <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-0 gap-8 sm:p-20 sm:pb-0 font-[family-name:var(--font-geist-sans)]">
        <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start">
          {/* Hero Section - Chargé immédiatement */}
          <Suspense
            fallback={
              <div className="h-96 animate-pulse bg-gray-200 rounded" />
            }
          >
            <HeroSection />
          </Suspense>

          {/* Why Choose Us - Lazy loading avec intersection observer */}
          <LazySection
            fallback={
              <div className="h-96 animate-pulse bg-gray-200 rounded" />
            }
            threshold={0.1}
            rootMargin="100px"
          >
            <WhyChooseUsSection />
          </LazySection>

          {/* Performance - Section full width */}
          <div className="w-full">
            <LazySection
              fallback={
                <div className="h-96 animate-pulse bg-gray-200 rounded w-full" />
              }
              threshold={0.1}
              rootMargin="100px"
            >
              <PerformanceSection />
            </LazySection>
          </div>

          {/* Testimonials - Lazy loading avec intersection observer */}
          <LazySection
            fallback={
              <div className="h-96 animate-pulse bg-gray-200 rounded" />
            }
            threshold={0.1}
            rootMargin="100px"
          >
            <TestimonialsSection />
          </LazySection>

          <Footer />
        </main>
      </div>
    </>
  );
};

export default Home;
