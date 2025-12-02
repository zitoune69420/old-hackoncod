"use client";

import { useEffect, useState } from "react";

export type ColorTheme = "blue" | "green" | "purple" | "red" | "orange" | "pink" | "cyan";

const COLOR_THEME_KEY = "color-theme";
const DEFAULT_COLOR_THEME: ColorTheme = "purple";

export function useColorTheme() {
  const [colorTheme, setColorThemeState] = useState<ColorTheme>(DEFAULT_COLOR_THEME);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(COLOR_THEME_KEY) as ColorTheme;
    if (saved && ["blue", "green", "purple", "red", "orange", "pink", "cyan"].includes(saved)) {
      setColorThemeState(saved);
      applyColorTheme(saved);
    } else {
      // Initialiser à "purple" dans localStorage si pas présent
      localStorage.setItem(COLOR_THEME_KEY, DEFAULT_COLOR_THEME);
      setColorThemeState(DEFAULT_COLOR_THEME);
      applyColorTheme(DEFAULT_COLOR_THEME);
    }
  }, []);

  const applyColorTheme = (theme: ColorTheme) => {
    const root = document.documentElement;
    // Retirer toutes les classes de thème coloré
    root.classList.remove("theme-blue", "theme-green", "theme-purple", "theme-red", "theme-orange", "theme-pink", "theme-cyan");
    // Ajouter la nouvelle classe de thème
    root.classList.add(`theme-${theme}`);
  };

  const setColorTheme = (theme: ColorTheme) => {
    setColorThemeState(theme);
    localStorage.setItem(COLOR_THEME_KEY, theme);
    applyColorTheme(theme);
  };

  return { colorTheme, setColorTheme, mounted };
}

