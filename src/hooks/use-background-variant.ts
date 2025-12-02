"use client";

import { useEffect, useState } from "react";

export type BackgroundVariant = "default" | "dark" | "darker" | "darkest" | "amoled" | "light" | "lighter";

const BACKGROUND_VARIANT_KEY = "background-variant";
const DEFAULT_BACKGROUND_VARIANT: BackgroundVariant = "darker";

export function useBackgroundVariant() {
  const [backgroundVariant, setBackgroundVariantState] = useState<BackgroundVariant>(DEFAULT_BACKGROUND_VARIANT);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(BACKGROUND_VARIANT_KEY) as BackgroundVariant;
    const validVariants: BackgroundVariant[] = ["default", "dark", "darker", "darkest", "amoled", "light", "lighter"];
    if (saved && validVariants.includes(saved)) {
      setBackgroundVariantState(saved);
      applyBackgroundVariant(saved);
    } else {
      // Initialiser à "darker" dans localStorage si pas présent
      localStorage.setItem(BACKGROUND_VARIANT_KEY, DEFAULT_BACKGROUND_VARIANT);
      setBackgroundVariantState(DEFAULT_BACKGROUND_VARIANT);
      applyBackgroundVariant(DEFAULT_BACKGROUND_VARIANT);
    }
  }, []);

  const applyBackgroundVariant = (variant: BackgroundVariant) => {
    const root = document.documentElement;
    // Retirer toutes les classes de variante de fond
    root.classList.remove(
      "bg-variant-default",
      "bg-variant-dark",
      "bg-variant-darker",
      "bg-variant-darkest",
      "bg-variant-amoled",
      "bg-variant-light",
      "bg-variant-lighter"
    );
    // Ajouter la nouvelle classe de variante
    if (variant !== "default") {
      root.classList.add(`bg-variant-${variant}`);
    }
  };

  const setBackgroundVariant = (variant: BackgroundVariant) => {
    setBackgroundVariantState(variant);
    localStorage.setItem(BACKGROUND_VARIANT_KEY, variant);
    applyBackgroundVariant(variant);
  };

  return { backgroundVariant, setBackgroundVariant, mounted };
}

