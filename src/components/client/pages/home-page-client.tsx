"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Check, Shield, Clock, Lock, RefreshCw, Sparkles } from "lucide-react";
import { Rocket } from "lucide-react";
import { Headset } from "lucide-react";
import { Footer } from "@/components/client/blocks/footer";
import { motion, useInView, useAnimation, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";

export function HomePageClient() {
  const [imageHover, setImageHover] = useState(1);
  const [statsCounters, setStatsCounters] = useState({ stat1: 0, stat2: 0, stat3: 0, stat4: 0 });
  
  // Refs pour les animations au scroll
  const heroRef = useRef(null);
  const iphoneRef = useRef(null);
  const specsRef = useRef(null);
  const statsRef = useRef(null);
  
  // Ref pour l'audio du badge French Service
  const frenchMusicRef = useRef<HTMLAudioElement>(null);
  
  const heroInView = useInView(heroRef, { once: true, margin: "-100px" });
  const iphoneInView = useInView(iphoneRef, { once: true, margin: "-100px" });
  const specsInView = useInView(specsRef, { once: true, margin: "-100px" });
  const statsInView = useInView(statsRef, { once: true, margin: "-100px" });
  
  // Animation des compteurs de statistiques
  useEffect(() => {
    if (!statsInView) return;
    
    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;
    
    const animateCounter = (
      start: number,
      end: number,
      setter: (val: number) => void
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
    
    animateCounter(0, 8900, (val) => setStatsCounters((c) => ({ ...c, stat1: val })));
    animateCounter(0, 100, (val) => setStatsCounters((c) => ({ ...c, stat2: val })));
    animateCounter(0, 97.3, (val) => setStatsCounters((c) => ({ ...c, stat3: val })));
    animateCounter(0, 10, (val) => setStatsCounters((c) => ({ ...c, stat4: val })));
  }, [statsInView]);

  const specs = [
    {
      title: "Quality",
      description: "We are committed to providing a secure and reliable platform for our users using the latest technologies to ensure the safety of your cheats. It's our priority to verify the authenticity of the cheats we offer.",
      icon: Shield,
    },
    {
      title: "Reliability",
      description: "The quality of our cheats is our top priority. We only offer cheats that are of the highest quality and are updated regularly to ensure they are always up to date. You can contact us if you are not satisfied.",
      icon: Check,
    },
    {
      title: "Performance",
      description: "We understand that time is valuable. That's why we constantly search for new cheats and hacks to make sure our users have the fastest and most efficient experience possible to get the best results.",
      icon: Clock,
    },
    {
      title: "Security",
      description: "We are committed to providing a secure and reliable platform for our users using the latest technologies to ensure the safety of your cheats. It's our priority to verify the authenticity of the cheats we offer.",
      icon: Lock,
    },
    {
      title: "Fast",
      description: "We understand that time is valuable. That's why we constantly search for new cheats and hacks to make sure our users have the fastest and most efficient experience possible to get the best results.",
      icon: Rocket,
    },
    {
      title: "Support",
      description: "We are here to help you with any questions or issues you may have. We are available 24/7 to assist you.",
      icon: Headset,
    },
    {
      title: "Updates",
      description: "We are constantly updating our cheats to ensure they are always up to date and working properly. You can contact us if you have any requests or suggestions.",
      icon: RefreshCw,
    },
  ]

  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollByAmount = 400
  const handleScrollLeft = () => scrollRef.current?.scrollBy({ left: -scrollByAmount, behavior: "smooth" })
  const handleScrollRight = () => scrollRef.current?.scrollBy({ left: scrollByAmount, behavior: "smooth" })

  return (
    <div className="bg-white dark:bg-neutral-950 overflow-x-hidden">
      <section ref={heroRef} className="h-screen flex items-center bg-white dark:bg-neutral-950 relative" id="hero">
        <div className="max-w-[1200px] mx-auto w-full px-6" id="hero-content">
          <div className="relative w-full flex justify-between items-end">
            <div className="flex flex-col items-center gap-2">
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={heroInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -20, scale: 0.9 }}
                transition={{ delay: 0.1, duration: 0.6, ease: "easeOut" }}
              >
                <Badge 
                  variant="outline"
                  onMouseEnter={() => {
                    if (frenchMusicRef.current) {
                      frenchMusicRef.current.currentTime = 0;
                      frenchMusicRef.current.play().catch(() => {
                        // Ignorer les erreurs de lecture automatique (politique du navigateur)
                      });
                    }
                  }}
                  onMouseLeave={() => {
                    if (frenchMusicRef.current) {
                      frenchMusicRef.current.pause();
                      frenchMusicRef.current.currentTime = 0;
                    }
                  }}
                >
                  <audio ref={frenchMusicRef} src="/audio/french-music.mp3" preload="auto" />
                  <Image src="/france-flag.png" alt="French Flag" width={20} height={20} />
                  <span className="ml-2">French Service</span>
                </Badge>
              </motion.div>
              <motion.h1 
                className="text-[3rem] text-neutral-950 dark:text-neutral-100 font-bold flex flex-col leading-none"
                initial="hidden"
                animate={heroInView ? "visible" : "hidden"}
                variants={{
                  visible: {
                    transition: {
                      staggerChildren: 0.1,
                      delayChildren: 0.2,
                    }
                  }
                }}
              >
                {["Cheat,", "Win,", "Again."].map((word, index) => (
                  <motion.span
                    key={index}
                    variants={{
                      hidden: { opacity: 0, y: 50 },
                      visible: { 
                        opacity: 1, 
                        y: 0,
                        transition: {
                          type: "spring",
                          stiffness: 100,
                          damping: 12,
                        }
                      }
                    }}
                  >
                    {word}
                  </motion.span>
                ))}
              </motion.h1>
            </div>

            <div className="flex gap-8 items-center">
              <motion.div 
                className="relative group"
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={heroInView ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 50, scale: 0.9 }}
                transition={{ delay: 0.4, duration: 0.6, ease: "easeOut" }}
              >
                <Image
                  src="/images/blackops3demo.png"
                  alt="Black Ops 3 Demo"
                  width={1000}
                  height={1000}
                  className={`rounded-[24px] object-cover h-[380px] transition-all duration-300 cursor-pointer ${imageHover === 1 || imageHover === 0 ? "w-[380px]" : "w-[150px]"}`}
                  onMouseEnter={() => setImageHover(1)}
                  onMouseLeave={() => setImageHover(0)}
                />
                <AnimatePresence>
                  {(imageHover === 1 || imageHover === 0) && (
                    <motion.div 
                      className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-white/80 to-transparent rounded-bl-[24px] rounded-br-[24px] flex items-end p-6 pointer-events-none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-black font-medium text-xl">Black Ops 3</h3>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
              <motion.div 
                className="relative group"
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={heroInView ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 50, scale: 0.9 }}
                transition={{ delay: 0.6, duration: 0.6, ease: "easeOut" }}
              >
                <Image
                  src="/images/blackops4demo.png"
                  alt="Black Ops 4 Demo"
                  width={1000}
                  height={1000}
                  className={`rounded-[24px] object-cover w-[150px] h-[380px] transition-all duration-300 cursor-pointer ${imageHover === 2 ? "w-[380px]" : "w-[150px]"}`}
                  onMouseEnter={() => setImageHover(2)}
                  onMouseLeave={() => setImageHover(0)}
                />
                <AnimatePresence>
                  {imageHover === 2 && (
                    <motion.div 
                      className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-white/80 to-transparent rounded-bl-[24px] rounded-br-[24px] flex items-end p-6 pointer-events-none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-black font-medium text-xl">Black Ops 4</h3>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
              <motion.div 
                className="relative group"
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={heroInView ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 50, scale: 0.9 }}
                transition={{ delay: 0.8, duration: 0.6, ease: "easeOut" }}
              >
                <Image
                  src="/images/modernwarfare2demo.png"
                  alt="Modern Warfare 2 Demo"
                  width={1000}
                  height={1000}
                  className={`rounded-[24px] object-cover w-[150px] h-[380px] transition-all duration-300 cursor-pointer ${imageHover === 3 ? "w-[380px]" : "w-[150px]"}`}
                  onMouseEnter={() => setImageHover(3)}
                  onMouseLeave={() => setImageHover(0)}
                />
                <AnimatePresence>
                  {imageHover === 3 && (
                    <motion.div 
                      className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-white/80 to-transparent rounded-bl-[24px] rounded-br-[24px] flex items-end p-6 pointer-events-none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-black font-medium text-xl">Modern Warfare 2</h3>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </div>
      </section>
      
       {/* Flèche qui bounce - maintenant en position relative au conteneur principal */}
       <motion.div 
         className="relative -mt-20 mb-20 flex justify-center"
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         transition={{ delay: 1, duration: 0.5 }}
       >
         <motion.div
           animate={{ y: [0, 10, 0] }}
           transition={{ 
             duration: 1.5, 
             repeat: Infinity, 
             ease: "easeInOut" 
           }}
         >
           <ChevronDown className="text-neutral-400 dark:text-neutral-100 size-5" />
         </motion.div>
       </motion.div>

      <section ref={iphoneRef} id="iphone" className="relative bg-white dark:bg-neutral-950 py-12 sm:py-16 lg:py-20">
        <motion.div 
          className="absolute left-0 top-1/2 -translate-y-1/2"
          initial={{ opacity: 0, x: -100 }}
          animate={iphoneInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -100 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {/* Rectangle noir horizontal au-dessus de la vidéo */}
          <div className="absolute left-0 z-50 w-[150px] h-[24px] sm:h-[24px] lg:h-[24px] bg-black" />
          <Image
            src="/images/blackops3unlock.png"
            alt="Black Ops 3 Unlock"
            width={1000}
            height={1000}
            className="h-[240px] sm:h-[320px] lg:h-[480px] rounded-r-[16px] sm:rounded-r-[32px] lg:rounded-r-[56px] object-cover relative z-0"
          />
        </motion.div>
        <div className="max-w-screen mx-auto w-full min-h-[50vh] sm:min-h-[60vh] lg:min-h-[70vh] px-4 sm:px-6 lg:px-8 lg:-mr-[500px] flex items-center">
          <motion.div 
            className="ml-5 sm:ml-[160px] lg:ml-[480px] flex flex-col gap-6 text-center lg:text-left"
            initial={{ opacity: 0, x: 50 }}
            animate={iphoneInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
            transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}
          >
            <motion.h2 
              className="text-2xl sm:text-3xl lg:text-4xl font-bold dark:text-neutral-100 pl-6"
              initial={{ opacity: 0, y: 20 }}
              animate={iphoneInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              Unlock, Play, Repeat.
            </motion.h2>
            <motion.p 
              className="text-neutral-500 dark:text-neutral-400 max-w-full sm:max-w-[320px] lg:max-w-[420px] text-sm sm:text-base lg:text-base pl-6"
              initial={{ opacity: 0, y: 20 }}
              animate={iphoneInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ delay: 0.7, duration: 0.6 }}
            >
              Unlock the full potential of your favorite games with our cheat like camos, weapons, perks, and more.
            </motion.p>
          </motion.div>
        </div>
      </section>

      <section ref={specsRef} id="specs" className="py-24 sm:py-32 lg:py-32 mt-8 sm:mt-12 lg:mt-16 bg-background-variant">
        <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          <motion.div 
            className="flex flex-col gap-3"
            initial={{ opacity: 0, y: 30 }}
            animate={specsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold dark:text-neutral-100 text-center lg:text-left">Quality, Reliability, and Performance.</h2>
          </motion.div>

          <div ref={scrollRef} className="mt-6 sm:mt-8 lg:mt-12 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex gap-3 sm:gap-4 w-max">
              {specs.map((spec, index) => {
                const Icon = spec.icon;
                return (
                  <motion.div 
                    key={index} 
                    className="shrink-0 w-[240px] sm:w-[260px] lg:w-[280px] h-[380px] bg-white dark:bg-neutral-800 rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] p-5 sm:p-6 lg:p-6 flex flex-col relative cursor-pointer"
                    initial={{ opacity: 0, y: 50, scale: 0.9 }}
                    animate={specsInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 50, scale: 0.9 }}
                    transition={{ 
                      delay: index * 0.1, 
                      duration: 0.5,
                      type: "spring",
                      stiffness: 100,
                      damping: 15
                    }}
                    whileHover={{ 
                      transition: { type: "spring", stiffness: 300, damping: 20 }
                    }}
                  >
                    <motion.div 
                      className="flex-1 flex flex-col gap-2 pb-12"
                      whileHover={{ x: 5 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <motion.div
                        transition={{ duration: 0.5 }}
                      >
                        <Icon className="text-neutral-950 dark:text-neutral-100 size-7" />
                      </motion.div>
                      <p className="text-base font-bold text-neutral-700 dark:text-neutral-200 mt-3">{spec.title}</p>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-2 leading-relaxed">{spec.description}</p>
                    </motion.div>

                    <motion.div 
                      className="absolute bottom-5 right-5 sm:bottom-6 sm:right-6 lg:bottom-6 lg:right-6"
                      whileHover={{ x: 5 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <ChevronRight className="text-neutral-800 dark:text-neutral-100 size-9 rounded-full bg-neutral-100 dark:bg-neutral-800 p-2" />
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <motion.div 
            className="flex gap-3 mt-6"
            initial={{ opacity: 0 }}
            animate={specsInView ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            <div className="flex-1"></div>
            <motion.button 
              onClick={handleScrollLeft} 
              className="p-2 rounded-full bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
              whileTap={{ scale: 0.95 }}
            >
              <ChevronLeft className="text-neutral-800 dark:text-neutral-100 size-5" />
            </motion.button>
            <motion.button 
              onClick={handleScrollRight} 
              className="p-2 rounded-full bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
              whileTap={{ scale: 0.95 }}
            >
              <ChevronRight className="text-neutral-800 dark:text-neutral-100 size-5" />
            </motion.button>
          </motion.div>
        </div>
      </section>

       <section ref={statsRef} className="w-full bg-background py-32">
         <div className="mx-auto max-w-5xl px-6 text-center">
             {/* Titre */}
             <motion.h2 
               className="text-3xl font-bold text-foreground"
               initial={{ opacity: 0, y: 30 }}
               animate={statsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
               transition={{ duration: 0.6 }}
             >
             Trusted by cheaters worldwide
             </motion.h2>
 
             {/* Sous-titre */}
             <motion.p 
               className="mt-3 text-base text-muted-foreground"
               initial={{ opacity: 0, y: 20 }}
               animate={statsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
               transition={{ delay: 0.2, duration: 0.6 }}
             >
             We are trusted by people all over the world to provide them with the best cheats and hacks possible.
             </motion.p>
 
             {/* Statistiques */}
             <motion.div 
               className="mt-12 flex flex-row items-center justify-center overflow-hidden bg-background"
               initial={{ opacity: 0, y: 50 }}
               animate={statsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
               transition={{ delay: 0.4, duration: 0.6 }}
             >
                {/* Bloc 1 */}
                <motion.div 
                  className="flex flex-1 flex-col items-center justify-center border border-border rounded-l-[16px] px-5 py-8"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                  transition={{ delay: 0.6, duration: 0.5, type: "spring", stiffness: 100 }}
                  whileHover={{ y: -5 }}
                >
                    <motion.span 
                      className="text-3xl font-bold text-foreground"
                      key={statsCounters.stat1}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      {statsCounters.stat1.toLocaleString()}+
                    </motion.span>
                    <span className="mt-2 text-xs text-muted-foreground">
                    Members on the platform
                    </span>
                </motion.div>
    
                {/* Bloc 2 */}
                <motion.div 
                  className="flex flex-1 flex-col items-center justify-center border border-border px-5 py-8"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                  transition={{ delay: 0.7, duration: 0.5, type: "spring", stiffness: 100 }}
                  whileHover={{ y: -5 }}
                >
                    <motion.span 
                      className="text-3xl font-bold text-foreground"
                      key={statsCounters.stat2}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      {statsCounters.stat2}+
                    </motion.span>
                    <span className="mt-2 text-xs text-muted-foreground">
                    Cheats available
                    </span>
                </motion.div>
    
                {/* Bloc 3 */}
                <motion.div 
                  className="flex flex-1 flex-col items-center justify-center border border-border px-5 py-8"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                  transition={{ delay: 0.8, duration: 0.5, type: "spring", stiffness: 100 }}
                  whileHover={{ y: -5 }}
                >
                    <motion.span 
                      className="text-3xl font-bold text-foreground"
                      key={statsCounters.stat3}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      {statsCounters.stat3.toFixed(1)}%
                    </motion.span>
                    <span className="mt-2 text-xs text-muted-foreground">
                    Satisfaction rate
                    </span>
                </motion.div>
    
                {/* Bloc 4 */}
                <motion.div 
                  className="flex flex-1 flex-col items-center justify-center border border-border rounded-r-2xl px-5 py-8"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                  transition={{ delay: 0.9, duration: 0.5, type: "spring", stiffness: 100 }}
                  whileHover={{ y: -5 }}
                >
                    <motion.span 
                      className="text-3xl font-bold text-foreground"
                      key={statsCounters.stat4}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      {statsCounters.stat4}x
                    </motion.span>
                    <span className="mt-2 text-xs text-muted-foreground">
                    Faster for you
                    </span>
                </motion.div>
             </motion.div>
         </div>
         </section>
        <div className="px-12 pb-12">
          <Footer />
        </div>
    </div>
  );
}
