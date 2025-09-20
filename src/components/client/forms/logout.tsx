"use client";

import { Button } from "@/components/ui/button";
import { signOut } from "@/auth";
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

  return (
    <Button
      variant="secondary"
      className="rounded-full"
      onClick={() => signOut()}
    >
      Log out
    </Button>
  );
}