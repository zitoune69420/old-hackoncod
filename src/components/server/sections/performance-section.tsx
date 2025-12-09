"use client";

import { useEffect, useRef, useState } from "react";
import { TrendingUp, Users, Zap, Gamepad2 } from "lucide-react";

export const PerformanceSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [counters, setCounters] = useState({ stat1: 0, stat2: 0, stat3: 0, stat4: 0 });
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;

    const animateCounter = (
      start: number,
      end: number,
      setter: (val: number) => void,
      suffix: string = ""
    ) => {
      let current = start;
      const increment = (end - start) / steps;
      const timer = setInterval(() => {
        current += increment;
        if (current >= end) {
          setter(end);
          clearInterval(timer);
        } else {
          setter(Math.floor(current));
        }
      }, interval);
    };

    animateCounter(0, 95, (val) => setCounters((c) => ({ ...c, stat1: val })));
    animateCounter(0, 8800, (val) => setCounters((c) => ({ ...c, stat2: val })));
    animateCounter(0, 10, (val) => setCounters((c) => ({ ...c, stat3: val })));
    animateCounter(0, 100, (val) => setCounters((c) => ({ ...c, stat4: val })));
  }, [isVisible]);

  const stats = [
    {
      id: "stat-1",
      value: `${counters.stat1}%`,
      label: "satisfaction rate since 2023",
      icon: TrendingUp,
      color: "text-green-500",
      bgGradient: "from-green-500/20 to-emerald-500/20",
    },
    {
      id: "stat-2",
      value: `${counters.stat2.toLocaleString()}+`,
      label: "satisfied members & customers",
      icon: Users,
      color: "text-blue-500",
      bgGradient: "from-blue-500/20 to-cyan-500/20",
    },
    {
      id: "stat-3",
      value: `${counters.stat3}x`,
      label: "quicker to get your cheats",
      icon: Zap,
      color: "text-yellow-500",
      bgGradient: "from-yellow-500/20 to-orange-500/20",
    },
    {
      id: "stat-4",
      value: `${counters.stat4}+`,
      label: "available cheats & hacks",
      icon: Gamepad2,
      color: "text-purple-500",
      bgGradient: "from-purple-500/20 to-pink-500/20",
    },
  ];

  return (
    <>
      <div className="flex flex-col w-full justify-end mt-[10em] mb-[4em]">
        <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
          <p className="mb-4 text-lg text-muted-foreground lg:text-base text-end font-medium">
          OUR PERFORMANCE
        </p>
          <h2 className="text-4xl font-bold lg:text-5xl text-end bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
          Does it work?
        </h2>
        </div>
      </div>
      <section
        ref={sectionRef}
        className="relative bg-gradient-to-br from-card/50 to-muted/30 backdrop-blur-sm border border-border/50 p-12 md:p-20 mb-32 rounded-[48px] w-full overflow-hidden"
      >
        {/* Animated background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        </div>

        <div className="relative w-full">
          <div className="flex flex-col gap-4 mb-14">
            <h2 className="text-2xl font-bold md:text-4xl">Platform performance insights</h2>
            <p className="text-muted-foreground">Ensuring stability and scalability for all users</p>
          </div>
          <div className="mt-14 grid gap-6 md:gap-8 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
              <div 
                key={stat.id} 
                  className={`group relative rounded-3xl border border-border/50 bg-background/50 backdrop-blur-sm p-8 transition-all duration-500 hover:scale-105 hover:border-primary/50 hover:shadow-xl ${
                    isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                  }`}
                  style={{
                    transitionDelay: `${index * 100}ms`,
                  }}
                >
                  {/* Gradient background */}
                  <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${stat.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10`} />
                  
                  {/* Icon */}
                  <div className="mb-6">
                    <div className="inline-flex items-center justify-center rounded-full bg-muted/50 p-3 group-hover:bg-primary/10 transition-colors duration-300">
                      <Icon className={`size-6 ${stat.color} transition-transform duration-300 group-hover:scale-110`} />
                    </div>
                  </div>
                  
                  {/* Value with animation */}
                  <div className="text-5xl md:text-6xl font-bold mb-3 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text group-hover:from-primary group-hover:to-primary/70 transition-all duration-300">
                    {stat.value}
                  </div>
                  <p className="text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                    {stat.label}
                  </p>
              </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
};
