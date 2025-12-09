"use client";

import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Palette,
  Type,
  Layout,
  Box,
  Image as ImageIcon,
  Zap,
  Layers,
} from "lucide-react";

export const SpecsSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollByAmount = 400;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleScrollLeft = () =>
    scrollRef.current?.scrollBy({ left: -scrollByAmount, behavior: "smooth" });
  const handleScrollRight = () =>
    scrollRef.current?.scrollBy({ left: scrollByAmount, behavior: "smooth" });

  const specs = [
    {
      title: "Color Palette",
      description:
        "A carefully curated color system that adapts to light and dark modes, ensuring perfect contrast and readability in all conditions.",
      icon: Palette,
      gradient: "from-blue-500/20 to-cyan-500/20",
    },
    {
      title: "Typography",
      description:
        "Modern typography system with multiple font weights and sizes, optimized for readability and visual hierarchy.",
      icon: Type,
      gradient: "from-purple-500/20 to-pink-500/20",
    },
    {
      title: "Layout",
      description:
        "Responsive layout system that works seamlessly across all devices, from mobile phones to large desktop screens.",
      icon: Layout,
      gradient: "from-green-500/20 to-emerald-500/20",
    },
    {
      title: "Components",
      description:
        "A comprehensive library of reusable components built with accessibility and performance in mind.",
      icon: Box,
      gradient: "from-orange-500/20 to-yellow-500/20",
    },
    {
      title: "Icons",
      description:
        "Beautiful icon set that scales perfectly and maintains clarity at any size, with consistent styling.",
      icon: ImageIcon,
      gradient: "from-red-500/20 to-rose-500/20",
    },
    {
      title: "Animations",
      description:
        "Smooth, performant animations that enhance user experience without compromising on performance.",
      icon: Zap,
      gradient: "from-indigo-500/20 to-violet-500/20",
    },
    {
      title: "Design System",
      description:
        "Complete design system with tokens, guidelines, and best practices for building consistent interfaces.",
      icon: Layers,
      gradient: "from-teal-500/20 to-cyan-500/20",
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="specs"
      className="relative bg-muted/30 py-16 sm:py-24 lg:py-32"
    >
      <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8">
        <div
          className={`flex flex-col gap-4 transition-all duration-1000 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          }`}
        >
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-center lg:text-left">
            Platform Features
          </h2>
          <p className="text-muted-foreground text-center lg:text-left max-w-2xl">
            Discover the powerful features that make our platform the best choice
            for your needs
          </p>
        </div>

        <div
          ref={scrollRef}
          className="mt-8 sm:mt-12 lg:mt-16 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex gap-4 sm:gap-6 w-max">
            {specs.map((spec, index) => {
              const Icon = spec.icon;
              return (
                <div
                  key={index}
                  className={`shrink-0 w-[280px] sm:w-[300px] lg:w-[320px] bg-card border border-border/50 rounded-[20px] sm:rounded-[24px] lg:rounded-[28px] p-6 sm:p-7 lg:p-8 group hover:border-primary/50 transition-all duration-500 hover:scale-105 hover:shadow-xl ${
                    isVisible
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-10"
                  }`}
                  style={{
                    transitionDelay: `${index * 100}ms`,
                  }}
                >
                  <div className="relative">
                    {/* Gradient background on hover */}
                    <div
                      className={`absolute inset-0 rounded-[28px] bg-gradient-to-br ${spec.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10`}
                    />
                    
                    <div className="items-center gap-2">
                      <div className="mb-4">
                        <div className="inline-flex items-center justify-center rounded-full bg-muted/50 p-3 group-hover:bg-primary/10 transition-colors duration-300">
                          <Icon className="size-8 text-foreground group-hover:text-primary transition-colors duration-300" />
                        </div>
                      </div>
                      <p className="text-lg font-bold text-foreground mb-2">
                        {spec.title}
                      </p>
                      <p className="text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                        {spec.description}
                      </p>
                    </div>

                    <div className="flex items-end justify-end gap-2 mt-8">
                      <ChevronRight className="text-foreground size-10 rounded-full bg-muted group-hover:bg-primary/10 p-2 transition-colors duration-300" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3 mt-6 justify-end">
          <button
            onClick={handleScrollLeft}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors cursor-pointer border border-border/50 hover:border-primary/50"
          >
            <ChevronLeft className="text-foreground size-5" />
          </button>
          <button
            onClick={handleScrollRight}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors cursor-pointer border border-border/50 hover:border-primary/50"
          >
            <ChevronRight className="text-foreground size-5" />
          </button>
        </div>
      </div>
    </section>
  );
};

