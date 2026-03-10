"use client";

import { useTheme } from "next-themes";
import Image from "next/image";
import { useEffect, useState } from "react";

export function DiscordLogo({ 
  width, 
  height, 
  className,
  inverted = false 
}: { 
  width: number
  height: number
  className?: string
  inverted?: boolean
}) {
  const { theme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Retourner une valeur par défaut pendant le SSR (logo sombre pour fond clair par défaut)
    return (
      <Image 
        src="/discord-dark.svg" 
        alt="Discord" 
        width={width} 
        height={height} 
        className={className}
      />
    );
  }

  // Déterminer le thème actuel (theme peut être "system", "light", ou "dark")
  const currentTheme = theme === "system" ? systemTheme : theme;
  const isDark = currentTheme === "dark";

  // Sur un fond sombre, on veut un logo clair, et vice versa
  // Si inverted est true, on inverse cette logique
  const shouldUseLight = inverted ? !isDark : isDark;
  
  return (
    <Image 
      src={shouldUseLight ? "/discord-dark.svg" : "/discord-light.svg"} 
      alt="Discord" 
      width={width} 
      height={height} 
      className={className}
    />
  );
}

