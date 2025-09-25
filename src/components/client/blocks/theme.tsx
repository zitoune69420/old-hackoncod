"use client";

import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { MoonIcon, SunIcon, Monitor } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface ThemeProps {
  variant?: "icon" | "icon-text" | "text";
  className?: string;
}

export default function Theme({ variant = "icon", className }: ThemeProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const getThemeIcon = () => {
    switch (theme) {
      case "dark":
        return <SunIcon className="h-4 w-4" />;
      case "light":
        return <MoonIcon className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const getThemeText = () => {
    switch (theme) {
      case "dark":
        return "Light";
      case "light":
        return "Dark";
      default:
        return "System";
    }
  };

  const cycleTheme = () => {
    switch (theme) {
      case "light":
        setTheme("dark");
        break;
      case "dark":
        setTheme("system");
        break;
      default:
        setTheme("light");
        break;
    }
  };

  return (
    <Button
      variant="ghost"
      className={cn(
        "rounded-full",
        variant === "icon" && "p-2",
        variant === "icon-text" && "gap-2",
        variant === "text" && "px-3",
        className
      )}
      onClick={cycleTheme}
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      {variant === "icon" && getThemeIcon()}
      {variant === "icon-text" && (
        <>
          {getThemeIcon()}
          {getThemeText()}
        </>
      )}
      {variant === "text" && getThemeText()}
    </Button>
  );
}