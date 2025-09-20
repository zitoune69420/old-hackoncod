"use client";

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function LoginTracker() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.id) {
      // Récupérer les vraies données IP et User Agent
      const userAgent = navigator.userAgent;
      
      // Récupérer l'IP via un service externe (optionnel)
      fetch('https://api.ipify.org?format=json')
        .then(response => response.json())
        .then(data => {
          const clientIP = data.ip;
          
          // Envoyer les vraies données au webhook
          fetch('/api/auth/login-webhook', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              discordData: {
                id: session.user?.id,
                username: session.user?.name,
                email: session.user?.email,
                // Autres données si disponibles dans la session
              },
              clientIP: clientIP,
              userAgent: userAgent
            })
          }).catch(error => {
            console.error('Erreur lors de l\'envoi des données de connexion:', error);
          });
        })
        .catch(error => {
          console.error('Erreur lors de la récupération de l\'IP:', error);
          
          // Envoyer quand même avec IP inconnue
          fetch('/api/auth/login-webhook', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              discordData: {
                id: session.user?.id,
                username: session.user?.name,
                email: session.user?.email,
              },
              clientIP: 'Unknown',
              userAgent: userAgent
            })
          }).catch(webhookError => {
            console.error('Erreur lors de l\'envoi du webhook:', webhookError);
          });
        });
    }
  }, [session, status]);

  return null; // Ce composant ne rend rien
}
