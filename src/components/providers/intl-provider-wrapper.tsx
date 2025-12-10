import { getMessages } from '@/lib/i18n';
import { MessagesProvider } from '@/hooks/use-translations';

export async function IntlProviderWrapper({ children }: { children: React.ReactNode }) {
  try {
    // Charger les messages
    const messages = await getMessages();

    return (
      <MessagesProvider messages={messages}>
        {children}
      </MessagesProvider>
    );
  } catch (error) {
    console.error('Error in IntlProviderWrapper:', error);
    // En cas d'erreur, retourner les enfants sans provider pour éviter de casser l'app
    return <>{children}</>;
  }
}

