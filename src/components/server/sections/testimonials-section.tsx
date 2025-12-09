"use client";

import Image from "next/image";
import { testimonials } from "@/data/pages/home";
import { useEffect, useRef, useState } from "react";
import { Quote } from "lucide-react";

export const TestimonialsSection = () => {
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

  const featuredTestimonial = {
    text: "Honestly, this is the best server I've ever seen, and I'm not just saying that because I'm the proud founder — we truly deserve a big round of applause! :)",
    name: "Omega",
    role: "Founder",
    avatar: "/avatars/omega-avatar.png",
  };

  return (
    <section ref={sectionRef} className="justify-center mx-auto flex flex-col relative items-center pb-[10em]">
      <div className="w-full mt-[10em] mb-[5em]">
        <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <p className="mb-4 text-lg text-muted-foreground lg:text-base font-medium">
          OUR TESTIMONIALS
        </p>
          <h2 className="text-4xl font-bold lg:text-5xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
          What our members say?
        </h2>
        </div>
      </div>
      
      <div className="w-full max-w-7xl px-4">
        {/* Featured Testimonial */}
        <div className={`flex flex-col lg:flex-row justify-center gap-8 relative mx-auto mb-16 transition-all duration-1000 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
        }`}>
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-primary/10 rounded-3xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative rounded-3xl overflow-hidden">
            <Image
                src={featuredTestimonial.avatar}
                alt={`${featuredTestimonial.name} - ${featuredTestimonial.role}`}
                width={400}
                height={400}
                className="rounded-3xl object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
              priority
                sizes="(max-width: 768px) 100vw, 400px"
            />
            </div>
          </div>
          
          <div className="group relative rounded-3xl border border-border/50 bg-gradient-to-br from-card/80 to-muted/30 backdrop-blur-sm p-8 lg:p-12 w-full lg:w-auto flex-1 flex items-center hover:border-primary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/10">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl" />
            <div className="relative z-10">
              <Quote className="size-12 text-primary/30 mb-4" />
              <h3 className="text-2xl lg:text-4xl font-semibold mb-6 leading-tight">
                &quot;{featuredTestimonial.text}&quot;
              </h3>
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <p className="text-lg font-bold">{featuredTestimonial.name}</p>
                  <p className="text-muted-foreground">{featuredTestimonial.role}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Other Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className={`group relative rounded-3xl border border-border/50 bg-gradient-to-br from-card/80 to-muted/30 backdrop-blur-sm p-8 transition-all duration-500 hover:scale-105 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
              style={{
                transitionDelay: `${400 + index * 100}ms`,
              }}
            >
              {/* Gradient background on hover */}
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10" />
              
              <Quote className="size-8 text-primary/20 mb-4" />
              <p className="text-lg font-semibold mb-6 leading-relaxed group-hover:text-foreground transition-colors duration-300">
                &quot;{testimonial.text}&quot;
              </p>
              <div className="flex gap-4 items-center">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-primary/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <Image
                  src={testimonial.avatar}
                  alt={`${testimonial.name} - ${testimonial.role}`}
                    width={56}
                    height={56}
                    className="relative rounded-full border-2 border-border/50 group-hover:border-primary/50 transition-all duration-300"
                  loading="lazy"
                />
                </div>
                <div>
                  <p className="font-bold group-hover:text-primary transition-colors duration-300">
                    {testimonial.name}
                  </p>
                  <p className="text-sm text-muted-foreground group-hover:text-foreground/70 transition-colors duration-300">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
