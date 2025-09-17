"use client";

import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function SessionInfo() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div>Chargement...</div>;
  }

  if (!session) {
    return (
      <div className="p-4 bg-gray-100 rounded-lg">
        <p>Non connecté</p>
        <Button asChild>
          <a href="/auth/login">Se connecter</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-green-100 rounded-lg">
      <h3 className="font-semibold text-green-800">Connecté !</h3>
      <p className="text-green-700">Email: {session.user?.email}</p>
      <p className="text-green-700">Nom: {session.user?.name}</p>
      <Button 
        onClick={() => signOut({ callbackUrl: "/" })}
        className="mt-2"
        variant="destructive"
      >
        Se déconnecter
      </Button>
    </div>
  );
}
