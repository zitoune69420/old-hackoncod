"use client";

import { Shield, Zap, Award } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export const WhyChooseUsSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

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

  const features = [
    {
      icon: Shield,
      title: "Security",
      description: "We are committed to providing a secure and reliable platform for our users using the latest technologies to ensure the safety of your cheats. It's our priority to verify the authenticity of the cheats we offer.",
      gradient: "from-blue-500/20 to-cyan-500/20",
      iconColor: "text-blue-500",
    },
    {
      icon: Award,
      title: "Quality",
      description: "The quality of our cheats is our top priority. We only offer cheats that are of the highest quality and are updated regularly to ensure they are always up to date. You can contact us if you are not satisfied.",
      gradient: "from-purple-500/20 to-pink-500/20",
      iconColor: "text-purple-500",
    },
    {
      icon: Zap,
      title: "Fast",
      description: "We understand that time is valuable. That's why we constantly search for new cheats and hacks to make sure our users have the fastest and most efficient experience possible to get the best results.",
      gradient: "from-orange-500/20 to-yellow-500/20",
      iconColor: "text-orange-500",
    }
  ];

  return (
    <section ref={sectionRef} id="whyus" className="pb-[10em]">
      <div className="container">
        <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <p className="mb-4 text-lg text-muted-foreground lg:text-base font-medium">
          OUR VALUES
        </p>
          <h2 className="text-4xl font-bold lg:text-5xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
          Why Choose Us?
        </h2>
        </div>
      </div>
      <div className="mt-14 lg:mt-20">
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
            <div 
              key={feature.title}
                className={`group relative rounded-3xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 transition-all duration-500 hover:scale-105 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 ${
                  isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              style={{
                  transitionDelay: `${index * 150}ms`,
              }}
            >
                {/* Gradient background on hover */}
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10`} />
                
                {/* Icon with animated background */}
                <div className="mb-8 relative">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <span className="relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-background to-muted border border-border/50 group-hover:border-primary/50 transition-all duration-500 group-hover:scale-110">
                    <Icon className={`size-7 ${feature.iconColor} transition-transform duration-500 group-hover:scale-110`} />
              </span>
                </div>
                
                <h3 className="mb-3 text-2xl font-bold group-hover:text-primary transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="leading-7 text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                {feature.description}
              </p>
                
                {/* Decorative element */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-b-3xl" />
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
