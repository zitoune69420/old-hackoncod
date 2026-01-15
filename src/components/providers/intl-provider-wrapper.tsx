import { getMessages } from '@/lib/i18n';
import { MessagesProvider } from '@/hooks/use-translations';

export async function IntlProviderWrapper({ children }: { children: React.ReactNode }) {
  try {
    // Charger les messages
    const messages = await getMessages();
    
    if (!messages) {
      console.error('[IntlProviderWrapper] Failed to load messages');
      return <>{children}</>;
    }

    // S'assurer que les messages sont bien sérialisables (deep clone pour éviter les problèmes de sérialisation)
    const serializedMessages = JSON.parse(JSON.stringify(messages));

    return (
      <MessagesProvider messages={serializedMessages}>
        {children}
      </MessagesProvider>
    );
  } catch (error) {
    // En cas d'erreur, retourner les enfants sans provider pour éviter de casser l'app
    console.error('[IntlProviderWrapper] Error loading messages:', error);
    return <>{children}</>;
  }
}

