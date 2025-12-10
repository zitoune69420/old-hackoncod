"use client";

import { useContext, createContext, ReactNode, useMemo } from "react";

// Créer un contexte pour les messages
const MessagesContext = createContext<Record<string, any> | null>(null);

export function MessagesProvider({ 
  children, 
  messages 
}: { 
  children: ReactNode; 
  messages: Record<string, any> 
}) {
  return (
    <MessagesContext.Provider value={messages}>
      {children}
    </MessagesContext.Provider>
  );
}

// Hook pour utiliser les traductions côté client
export function useTranslations(namespace?: string) {
  const messages = useContext(MessagesContext);

  // Utiliser useMemo pour mémoriser la fonction de traduction
  return useMemo(() => {
    if (!messages) {
      console.warn('MessagesContext not found. Make sure MessagesProvider is set up.');
      return (key: string) => namespace ? `${namespace}.${key}` : key;
    }

    return (key: string) => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const keys = fullKey.split('.');
      let value: any = messages;
      
      for (const k of keys) {
        value = value?.[k];
        if (value === undefined) {
          return fullKey; // Retourner la clé si la traduction n'existe pas
        }
      }
      
      return typeof value === 'string' ? value : fullKey;
    };
  }, [messages, namespace]);
}

