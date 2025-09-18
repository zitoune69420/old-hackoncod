"use client";

import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";

export default function Login() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <Button
      className="rounded-full"
      onClick={() => signIn("discord", { callbackUrl: "/dashboard" })}
    >
      Log in with Discord
    </Button>
  );
}