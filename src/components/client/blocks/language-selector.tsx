"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { useSound } from "@/hooks/use-sound";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale } from "@/hooks/use-locale";
import { useTranslations } from "@/hooks/use-translations";
import { Languages } from "lucide-react";
import { toast } from "sonner";

export function LanguageSelector() {
  const playSound = useSound();
  const { locale, setLocale, isPending } = useLocale();
  const t = useTranslations("settings.language");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLanguageChange = (value: string) => {
    playSound("click");
    setLocale(value);
    toast.success(t("changed"));
    playSound("success");
  };

  if (!mounted) {
    return (
      <div className="space-y-2">
        <Label htmlFor="language">{t("title")}</Label>
        <div className="h-9 w-full rounded-md border bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="language">{t("title")}</Label>
      <Select value={locale} onValueChange={handleLanguageChange} disabled={isPending}>
        <SelectTrigger id="language" className="w-full">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4" />
            <SelectValue>
              {locale === "fr" ? t("french") : t("english")}
            </SelectValue>
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="fr">
            <div className="flex items-center gap-2">
              <span>🇫🇷</span>
              <span>{t("french")}</span>
            </div>
          </SelectItem>
          <SelectItem value="en">
            <div className="flex items-center gap-2">
              <span>🇬🇧</span>
              <span>{t("english")}</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

