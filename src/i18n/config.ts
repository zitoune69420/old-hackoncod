import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';

export const locales = ['fr', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'fr';

export default getRequestConfig(async () => {
  // Récupérer la locale depuis les cookies ou les headers
  const cookieStore = await cookies();
  const headersList = await headers();
  
  // Vérifier d'abord le cookie, puis les headers Accept-Language
  let locale = cookieStore.get('locale')?.value as Locale | undefined;
  
  if (!locale || !locales.includes(locale)) {
    // Essayer de détecter depuis les headers
    const acceptLanguage = headersList.get('accept-language');
    if (acceptLanguage) {
      const preferredLang = acceptLanguage.split(',')[0].split('-')[0].toLowerCase();
      locale = locales.includes(preferredLang as Locale) ? (preferredLang as Locale) : defaultLocale;
    } else {
      locale = defaultLocale;
    }
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});

