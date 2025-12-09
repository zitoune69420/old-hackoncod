"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

export const HeroSection = () => {
  const [imageHover, setImageHover] = useState(0);
  const title = "Why spend hundreds of hours getting better when you can do it in one click?".split(" ");

  // Utiliser des images placeholder ou des images existantes
  const heroImages = [
    {
      src: "/avatars/omega-avatar.png",
      alt: "Cheat Quality",
      label: "Premium Quality",
    },
    {
      src: "/avatars/zeus-avatar.png",
      alt: "Fast Delivery",
      label: "Fast Delivery",
    },
    {
      src: "/avatars/captaingreg-avatar.png",
      alt: "Secure Platform",
      label: "Secure Platform",
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 h-full flex items-center">
      <div className="relative w-full flex flex-col lg:flex-row justify-between items-center lg:items-end gap-8 lg:gap-12">
        {/* Left side - Title */}
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="group relative inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border/50 bg-background/80 backdrop-blur-sm hover:border-primary/50 transition-all duration-300 hover:scale-105 mb-8">
            <Sparkles className="h-4 w-4 text-primary animate-pulse" />
            <span className="text-sm font-medium">New Release Every Week!</span>
            <div className="absolute inset-0 rounded-full bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold flex flex-col leading-none mb-8">
        {title.map((word, index) => (
          <span 
            key={index}
                className="inline-block opacity-0 animate-fade-in-up"
                style={{
                  animationDelay: `${index * 50}ms`,
                  animationFillMode: 'forwards',
                }}
          >
            {word}
          </span>
        ))}
      </h1>
      
          <div className="flex flex-col sm:flex-row justify-center lg:justify-start items-center gap-4 mt-8">
            <Link href="/dashboard" className="group">
          <Button
                size="lg"
                className="group relative h-14 px-8 text-base rounded-full overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-primary/25"
          >
                <span className="relative z-10 flex items-center gap-2">
            Discover
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </Button>
        </Link>

            <Link href="#whyus" className="group">
              <Button
                variant="outline"
                size="lg"
                className="h-14 px-8 text-base rounded-full border-2 transition-all duration-300 hover:scale-105 hover:border-primary hover:bg-primary/5"
              >
            Learn More
          </Button>
        </Link>
          </div>
      </div>

        {/* Right side - Images */}
        <div className="flex gap-4 sm:gap-6 lg:gap-8 items-end">
          {heroImages.map((image, index) => (
            <div key={index} className="relative group">
              <Image
                src={image.src}
                alt={image.alt}
                width={500}
                height={500}
                className={`rounded-[32px] object-cover transition-all duration-300 cursor-pointer ${
                  imageHover === index + 1 || imageHover === 0
                    ? "w-[200px] sm:w-[250px] lg:w-[300px] h-[400px] sm:h-[450px] lg:h-[500px]"
                    : "w-[120px] sm:w-[150px] lg:w-[180px] h-[300px] sm:h-[350px] lg:h-[400px]"
                }`}
                onMouseEnter={() => setImageHover(index + 1)}
                onMouseLeave={() => setImageHover(0)}
              />
              <div
                className={`absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-background/90 via-background/50 to-transparent rounded-bl-[32px] rounded-br-[32px] transition-opacity duration-300 flex items-end p-4 sm:p-6 pointer-events-none ${
                  imageHover === index + 1 || imageHover === 0 ? "opacity-100" : "opacity-0"
                }`}
              >
                <h3 className="text-white dark:text-foreground font-medium text-lg sm:text-xl">
                  {image.label}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
