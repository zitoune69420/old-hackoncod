import { cookies, headers } from 'next/headers';
import { defaultLocale, locales, type Locale } from '@/i18n/config';

// Charger les messages de traduction
async function loadMessages(locale: Locale) {
  try {
    return (await import(`../../messages/${locale}.json`)).default;
  } catch (error) {
    console.error(`Failed to load messages for locale ${locale}:`, error);
    // Fallback sur la locale par défaut
    return (await import(`../../messages/${defaultLocale}.json`)).default;
  }
}

// Obtenir la locale depuis les cookies ou headers
export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const headersList = await headers();
  
  let locale = cookieStore.get('locale')?.value as Locale | undefined;
  
  if (!locale || !locales.includes(locale)) {
    const acceptLanguage = headersList.get('accept-language');
    if (acceptLanguage) {
      const preferredLang = acceptLanguage.split(',')[0].split('-')[0].toLowerCase();
      locale = locales.includes(preferredLang as Locale) ? (preferredLang as Locale) : defaultLocale;
    } else {
      locale = defaultLocale;
    }
  }

  return locale;
}

// Obtenir les messages de traduction
export async function getMessages() {
  const locale = await getLocale();
  return loadMessages(locale);
}

// Fonction helper pour obtenir une traduction (pour les composants serveur)
export async function getTranslation(key: string) {
  const messages = await getMessages();
  const keys = key.split('.');
  let value: any = messages;
  
  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) {
      return key; // Retourner la clé si la traduction n'existe pas
    }
  }
  
  return typeof value === 'string' ? value : key;
}

// Fonction helper pour obtenir plusieurs traductions
export async function getTranslations(namespace: string): Promise<(key: string) => string> {
  const messages = await getMessages();
  const namespaceKeys = namespace.split('.');
  let namespaceMessages: any = messages;
  
  for (const k of namespaceKeys) {
    namespaceMessages = namespaceMessages?.[k];
    if (namespaceMessages === undefined) {
      // Retourner une fonction qui retourne la clé si le namespace n'existe pas
      return (key: string) => `${namespace}.${key}`;
    }
  }
  
  return (key: string) => {
    const keys = key.split('.');
    let value: any = namespaceMessages;
    
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined) {
        return `${namespace}.${key}`; // Retourner le chemin complet si la traduction n'existe pas
      }
    }
    
    return typeof value === 'string' ? value : `${namespace}.${key}`;
  };
}

