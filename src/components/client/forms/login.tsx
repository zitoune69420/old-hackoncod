"use client";

import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import Image from "next/image";
import { DiscordLogo } from "@/components/client/layout/discord-logo";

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
      Log in with
      <DiscordLogo width={70} height={20} className="mt-0.5" />
    </Button>
  );
}