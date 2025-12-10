"use client";

import { useState, useEffect, useCallback } from "react";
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

const LANGUAGE_DETECTION_KEY = "language-detection-shown";

export function LanguageDetectionDialog() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { setLocale } = useLocale();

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

  useEffect(() => {
    setMounted(true);
  }, []);

  const checkAndShowDialog = useCallback(() => {
    if (typeof window === "undefined") return;

    // Vérifier si on a déjà demandé (double vérification)
    const hasBeenShown = localStorage.getItem(LANGUAGE_DETECTION_KEY);
    if (hasBeenShown === "true") {
      return;
    }

    // Détecter si l'utilisateur est en France
    const isInFrance = detectIfInFrance();

    // Toujours afficher le dialog si l'utilisateur n'est pas en France
    if (!isInFrance) {
      // Délai pour s'assurer que tout est prêt
      setTimeout(() => {
        setOpen(true);
      }, 500);
    }
    // Si l'utilisateur est en France, on ne fait rien - pas de popup, pas de localStorage automatique
  }, []);


  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    // Vérifier si on a déjà demandé
    const hasBeenShown = localStorage.getItem(LANGUAGE_DETECTION_KEY);
    if (hasBeenShown === "true") {
      return;
    }

    // Attendre un peu que tout soit prêt, puis afficher
    const timeoutId = setTimeout(() => {
      checkAndShowDialog();
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [mounted, checkAndShowDialog]);

  // Mode test temporaire : forcer l'affichage
  useEffect(() => {
    if (mounted && typeof window !== "undefined") {
      localStorage.removeItem(LANGUAGE_DETECTION_KEY);
      setTimeout(() => setOpen(true), 1500);
    }
  }, [mounted]);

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

  // Ne pas rendre si pas monté
  if (!mounted) return null;

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      setOpen(newOpen);
      if (!newOpen) {
        // Si l'utilisateur ferme le dialog, marquer comme vu
        localStorage.setItem(LANGUAGE_DETECTION_KEY, "true");
      }
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Language Detection</DialogTitle>
          <DialogDescription>
            We detected that you are not in France. Would you like to use the site in English?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={handleNo}>
            No
          </Button>
          <Button onClick={handleYes}>
            Yes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

