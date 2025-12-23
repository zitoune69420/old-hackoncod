import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

interface DeleteWithRollbackOptions<T> {
  item: T;
  itemId: string | number;
  onDelete: (id: string | number) => Promise<void>;
  onRestore?: (item: T) => void;
  successMessage?: string;
  cancelMessage?: string;
  countdownSeconds?: number;
}

export function useDeleteWithRollback<T>() {
  const deleteTimeouts = useRef<Map<string | number, NodeJS.Timeout>>(new Map());
  const deleteIntervals = useRef<Map<string | number, NodeJS.Timeout>>(new Map());
  const deletedItems = useRef<Map<string | number, T>>(new Map());

  const cancelDelete = useCallback((itemId: string | number, item: T, toastId: string | number, onRestore?: (item: T) => void, cancelMessage?: string) => {
    // Nettoyer les timeouts et intervals
    const timeout = deleteTimeouts.current.get(itemId);
    if (timeout) {
      clearTimeout(timeout);
      deleteTimeouts.current.delete(itemId);
    }
    const interval = deleteIntervals.current.get(itemId);
    if (interval) {
      clearInterval(interval);
      deleteIntervals.current.delete(itemId);
    }
    deletedItems.current.delete(itemId);
    
    // Restaurer l'élément si onRestore est fourni
    if (onRestore) {
      onRestore(item);
    }
    
    toast.dismiss(toastId);
    if (cancelMessage) {
      toast.success(cancelMessage);
    }
  }, []);

  const deleteWithRollback = useCallback(
    async ({
      item,
      itemId,
      onDelete,
      onRestore,
      successMessage = 'Élément supprimé',
      cancelMessage = 'Suppression annulée',
      countdownSeconds = 5,
    }: DeleteWithRollbackOptions<T>) => {
      // Sauvegarder l'élément pour pouvoir le restaurer
      deletedItems.current.set(itemId, item);

      // Créer le toast avec timer
      let remainingSeconds = countdownSeconds;
      const toastId = toast.loading(
        `Suppression dans ${remainingSeconds} secondes...`,
        {
          action: {
            label: 'Annuler',
            onClick: () => {
              cancelDelete(itemId, item, toastId, onRestore, cancelMessage);
            },
          },
        }
      );

      // Mettre à jour le timer toutes les secondes
      const intervalId = setInterval(() => {
        remainingSeconds--;
        if (remainingSeconds > 0) {
          toast.loading(
            `Suppression dans ${remainingSeconds} seconde${remainingSeconds > 1 ? 's' : ''}...`,
            {
              id: toastId,
              action: {
                label: 'Annuler',
                onClick: () => {
                  cancelDelete(itemId, item, toastId, onRestore, cancelMessage);
                },
              },
            }
          );
        } else {
          clearInterval(intervalId);
          deleteIntervals.current.delete(itemId);
        }
      }, 1000);

      deleteIntervals.current.set(itemId, intervalId);

      // Programmer la suppression après le délai
      const timeoutId = setTimeout(async () => {
        const interval = deleteIntervals.current.get(itemId);
        if (interval) {
          clearInterval(interval);
          deleteIntervals.current.delete(itemId);
        }
        try {
          await onDelete(itemId);
          deletedItems.current.delete(itemId);
          deleteTimeouts.current.delete(itemId);
          toast.dismiss(toastId);
          toast.success(successMessage);
        } catch (error) {
          // En cas d'erreur, restaurer l'élément
          deletedItems.current.delete(itemId);
          deleteTimeouts.current.delete(itemId);
          toast.dismiss(toastId);
          toast.error('Erreur lors de la suppression');
          
          if (onRestore) {
            onRestore(item);
          }
        }
      }, countdownSeconds * 1000);

      deleteTimeouts.current.set(itemId, timeoutId);
    },
    [cancelDelete]
  );

  return { deleteWithRollback };
}

