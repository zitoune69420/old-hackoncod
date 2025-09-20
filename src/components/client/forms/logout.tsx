"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface LogoutProps {
  session: any;
}

export default function Logout({ session }: LogoutProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !session) return null;

  const handleSignOut = async () => {
    try {
      const response = await fetch('/api/auth/signout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        window.location.href = '/dashboard';
      }
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <Button
      variant="secondary"
      className="rounded-full"
      onClick={handleSignOut}
    >
      Log out
    </Button>
  );
}