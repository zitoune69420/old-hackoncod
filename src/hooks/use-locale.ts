"use client";

import { useTransition, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const value = "; " + document.cookie;
  const parts = value.split("; " + name + "=");
  if (parts.length === 2) return parts.pop()?.split(";").shift() || null;
  return null;
}

export function useLocale() {
  const router = useRouter();
  const [locale, setLocaleState] = useState<string>('fr');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // Charger la locale depuis les cookies au montage
    const savedLocale = getCookie('locale');
    if (savedLocale && (savedLocale === 'fr' || savedLocale === 'en')) {
      setLocaleState(savedLocale);
    }
  }, []);

  const setLocale = async (newLocale: string) => {
    if (newLocale !== 'fr' && newLocale !== 'en') {
      console.error('Invalid locale:', newLocale);
      return;
    }

    // Définir le cookie pour la locale
    document.cookie = `locale=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    
    // Mettre à jour l'état local
    setLocaleState(newLocale);
    
    // Appeler une route API pour mettre à jour le cookie côté serveur
    try {
      await fetch('/api/locale', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ locale: newLocale }),
      });
    } catch (error) {
      console.error('Error setting locale:', error);
    }
    
    startTransition(() => {
      // Recharger la page pour appliquer la nouvelle locale
      router.refresh();
    });
  };

  return {
    locale,
    setLocale,
    isPending,
  };
}

