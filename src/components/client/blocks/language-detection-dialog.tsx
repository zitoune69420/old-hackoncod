"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/hooks/use-locale";
import { useTranslations } from "@/hooks/use-translations";

const LANGUAGE_DETECTION_KEY = "language-detection-shown";

export function LanguageDetectionDialog() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { setLocale } = useLocale();
  const t = useTranslations("languageDetection");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    // Vérifier si on a déjà demandé
    const hasBeenShown = localStorage.getItem(LANGUAGE_DETECTION_KEY);
    if (hasBeenShown === "true") {
      return;
    }

    // Détecter si l'utilisateur est en France
    const isInFrance = detectIfInFrance();

    // Si l'utilisateur n'est pas en France, afficher le dialog
    if (!isInFrance) {
      // Petit délai pour s'assurer que les traductions sont chargées
      setTimeout(() => {
        setOpen(true);
      }, 500);
    } else {
      // Marquer comme déjà demandé même si on ne montre pas le dialog
      localStorage.setItem(LANGUAGE_DETECTION_KEY, "true");
    }
  }, [mounted]);

  const detectIfInFrance = (): boolean => {
    // Vérifier la langue du navigateur
    const browserLang = navigator.language || (navigator as any).userLanguage;
    const langCode = browserLang.split("-")[0].toLowerCase();
    
    // Si la langue est français, on considère que l'utilisateur est en France
    if (langCode === "fr") {
      return true;
    }

    // Vérifier le fuseau horaire (optionnel, moins fiable)
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      // Fuseaux horaires français
      const franceTimezones = [
        "Europe/Paris",
        "Europe/Monaco",
        "Europe/Luxembourg",
        "Europe/Brussels",
      ];
      if (franceTimezones.includes(timezone)) {
        return true;
      }
    } catch (e) {
      // Ignorer les erreurs de timezone
    }

    return false;
  };

  const handleYes = async () => {
    // Changer la langue vers l'anglais
    await setLocale("en");
    localStorage.setItem(LANGUAGE_DETECTION_KEY, "true");
    setOpen(false);
  };

  const handleNo = () => {
    // Garder le français
    localStorage.setItem(LANGUAGE_DETECTION_KEY, "true");
    setOpen(false);
  };

  if (!mounted || !open) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={handleNo}>
            {t("no")}
          </Button>
          <Button onClick={handleYes}>
            {t("yes")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

