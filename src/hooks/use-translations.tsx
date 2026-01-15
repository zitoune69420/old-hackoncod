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
      console.warn('[useTranslations] Messages context is null or undefined');
      return (key: string) => namespace ? `${namespace}.${key}` : key;
    }

    return (key: string) => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const keys = fullKey.split('.');
      let value: any = messages;
      
      for (const k of keys) {
        if (value === null || value === undefined) {
          if (process.env.NODE_ENV === 'development') {
            console.warn(`[useTranslations] Translation not found: ${fullKey} (stopped at ${k})`, { 
              namespace, 
              key,
              currentPath: keys.slice(0, keys.indexOf(k)).join('.'),
              availableKeys: value && typeof value === 'object' ? Object.keys(value).slice(0, 10) : []
            });
          }
          return fullKey;
        }
        value = value[k];
      }
      
      if (value === undefined || value === null) {
        if (process.env.NODE_ENV === 'development') {
          console.warn(`[useTranslations] Translation not found: ${fullKey}`, { 
            namespace, 
            key,
            parentValue: messages && namespace ? messages[namespace.split('.')[0]]?.[namespace.split('.')[1]] : null
          });
        }
        return fullKey;
      }
      
      return typeof value === 'string' ? value : fullKey;
    };
  }, [messages, namespace]);
}

